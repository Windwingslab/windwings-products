import http from 'node:http';
import { URL } from 'node:url';
import crypto from 'node:crypto';
import { loadConfig } from './config.mjs';
import {
  openDatabase,
  rowToPost,
  upsertPost,
  getSetting,
  setSetting,
  computeEffectiveUser,
  userMeetsTier,
  computeOrderRefundStatus,
} from './db.mjs';
import {
  seedIfEmpty,
  INITIAL_COURSE_SERIES,
  INITIAL_PAYMENT_CONFIG,
  INITIAL_COMMUNITY_CONFIG,
} from './seed.mjs';
import { createStorage } from './storage.mjs';
import { createPaymentGateway } from './payments.mjs';
import {
  uid,
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  verifyMediaParams,
  parseCookies,
  buildCookie,
  maskPhone,
  getClientIp,
  normalizeTier,
  TIER_RANK,
  SlidingRateLimiter,
  sanitizePostForPublic,
} from './security.mjs';

const MAX_ACTIVE_DEVICES = 2;

const ALLOWED_MEDIA_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/zip',
  'application/octet-stream',
]);

function randomCodePart(len = 4) {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const buf = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += alphabet[buf[i] % alphabet.length];
  return out;
}

function randomTempPassword() {
  return `Fry${randomCodePart(4).toLowerCase()}${randomCodePart(4)}`;
}

function parseDeviceLabel(ua = '') {
  const s = String(ua || '');
  const isWechat = /MicroMessenger/i.test(s);
  let os = '桌面端';
  if (/iPhone/i.test(s)) os = 'iPhone';
  else if (/iPad/i.test(s)) os = 'iPad';
  else if (/Android/i.test(s)) os = 'Android';
  else if (/Macintosh|Mac OS/i.test(s)) os = 'Mac';
  else if (/Windows/i.test(s)) os = 'Windows';
  const app = isWechat ? '微信' : /Edg\//i.test(s) ? 'Edge' : /Chrome\//i.test(s) ? 'Chrome' : /Safari/i.test(s) ? 'Safari' : '浏览器';
  return `${os} · ${app}`;
}

function extractAssetIdFromLegacyUrl(url = '') {
  const m = String(url || '').match(/\/api\/media\/(?:stream|public)\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}

function healPublicImageUrl(url = '', explicitAssetId = '') {
  const assetId = explicitAssetId || extractAssetIdFromLegacyUrl(url);
  if (assetId && assetId.startsWith('img_')) {
    return `/api/media/public/${encodeURIComponent(assetId)}`;
  }
  return url || undefined;
}

function sanitizeToolsForPublic(tools = []) {
  return (tools || []).map((t) => ({
    ...t,
    coverImage: healPublicImageUrl(t.coverImage || ''),
    downloadUrl: undefined,
    downloadAssetId: undefined,
  }));
}

function sanitizeAssetsForPublic(assets = []) {
  return (assets || []).map((a) => ({
    ...a,
    coverImage: healPublicImageUrl(a.coverImage || ''),
    deliveryUrl: undefined,
    deliveryPasscode: undefined,
  }));
}

function sanitizePaymentConfigForPublic(cfg, config) {
  const merged = { ...INITIAL_PAYMENT_CONFIG, ...(cfg || {}) };
  return {
    wecomContact: merged.wecomContact || config.wecomContact || 'windwingslab',
    wecomQrImage: healPublicImageUrl(merged.wecomQrImage || config.wecomQrUrl || '') || '',
    payQrImage: healPublicImageUrl(merged.payQrImage || '') || '',
    instructions: merged.instructions || INITIAL_PAYMENT_CONFIG.instructions,
  };
}

async function readJsonBody(req, maxBytes = 10 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error('请求体过大'), { status: 413 });
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error('JSON 格式错误'), { status: 400 });
  }
}

function sendJson(res, status, data, extraHeaders = {}) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(payload);
}

function parsePriceYuan(priceStr) {
  const n = Number(String(priceStr || '0').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function createAppServer(configOverrides = {}) {
  const config = loadConfig(configOverrides);
  const db = openDatabase(config.dbPath);
  seedIfEmpty(db, config);
  const storage = createStorage(config);
  const payments = createPaymentGateway(config);
  const limiter = new SlidingRateLimiter();

  function applyCors(req, res) {
    const origin = req.headers.origin;
    if (!origin) return;
    const isDevLocal = config.nodeEnv !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    if (isDevLocal || config.allowedOrigins.includes(origin) || config.allowedOrigins.includes('*')) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Vary', 'Origin');
    }
  }

  function createUserSession(userId, req) {
    const jti = uid('ses');
    const now = new Date().toISOString();
    const ua = String(req.headers['user-agent'] || '').slice(0, 240);
    const deviceLabel = parseDeviceLabel(ua);
    const ip = getClientIp(req);

    db.prepare(
      'INSERT INTO user_sessions (id, user_id, token_jti, device_label, user_agent, ip, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(jti, userId, jti, deviceLabel, ua, ip, now, now);

    const activeRows = db
      .prepare('SELECT id FROM user_sessions WHERE user_id = ? AND revoked_at IS NULL ORDER BY created_at DESC')
      .all(userId);
    let evictedCount = 0;
    if (activeRows.length > MAX_ACTIVE_DEVICES) {
      for (const s of activeRows.slice(MAX_ACTIVE_DEVICES)) {
        db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE id = ?').run(now, s.id);
        evictedCount += 1;
      }
    }
    return { jti, deviceLabel, evictedCount, activeCount: Math.min(activeRows.length, MAX_ACTIVE_DEVICES) };
  }

  function getAuthContext(req) {
    const cookies = parseCookies(req);
    const authHeader = req.headers.authorization || '';
    const token = cookies.fry_user_session || (authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');
    const payload = verifyToken(token, config.sessionSecret);
    if (!payload || payload.kind !== 'user') return { user: null, jti: null, evicted: false };
    if (payload.jti) {
      const ses = db.prepare('SELECT id, revoked_at FROM user_sessions WHERE token_jti = ?').get(payload.jti);
      if (!ses || ses.revoked_at) return { user: null, jti: payload.jti, evicted: true };
      db.prepare('UPDATE user_sessions SET last_seen_at = ? WHERE id = ?').run(new Date().toISOString(), ses.id);
    }
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    return { user: computeEffectiveUser(row), jti: payload.jti || null, evicted: false };
  }

  function getAuthUser(req) {
    return getAuthContext(req).user;
  }

  function getAuthAdmin(req) {
    const cookies = parseCookies(req);
    const authHeader = req.headers.authorization || '';
    const token = cookies.fry_admin_session || (authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');
    const payload = verifyToken(token, config.sessionSecret);
    if (!payload || payload.kind !== 'admin') return null;
    const row = db.prepare('SELECT id, username, role FROM admins WHERE id = ?').get(payload.sub);
    return row || null;
  }

  function writeAudit(adminId, action, target, detail, ip) {
    db.prepare('INSERT INTO audit_logs (id, admin_id, action, target, detail, ip, ts) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      uid('aud'),
      adminId,
      action,
      String(target || ''),
      typeof detail === 'string' ? detail : JSON.stringify(detail || {}),
      ip,
      new Date().toISOString()
    );
  }

  function grantUserMembership(userId, planId, billingType = 'yearly') {
    const tier = normalizeTier(planId);
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!row) return null;
    const current = computeEffectiveUser(row);
    const isLifetime = billingType === 'lifetime' || current.isLifetime;
    const nextTier = TIER_RANK[tier] >= TIER_RANK[current.tier] ? tier : current.tier;
    let expiresAt = null;
    if (!isLifetime) {
      const years = billingType === '3year' ? 3 : 1;
      const base =
        current.tier === tier && current.tierExpiresAt && new Date(current.tierExpiresAt) > new Date()
          ? new Date(current.tierExpiresAt)
          : new Date();
      base.setFullYear(base.getFullYear() + years);
      expiresAt = base.toISOString();
    }
    db.prepare('UPDATE users SET tier = ?, tier_expires_at = ?, is_lifetime = ? WHERE id = ?').run(
      nextTier,
      expiresAt,
      isLifetime ? 1 : 0,
      userId
    );
    return computeEffectiveUser(db.prepare('SELECT * FROM users WHERE id = ?').get(userId));
  }

  function computeUpgradeQuote(user, targetPlanId) {
    const planId = normalizeTier(targetPlanId);
    const tiers = getSetting(db, 'membershipTiers', []);
    const targetTier = tiers.find((t) => normalizeTier(t.id) === planId);
    if (!targetTier) return null;
    const listCents = parsePriceYuan(targetTier.price);
    const originalCents = parsePriceYuan(targetTier.originalPrice);

    let creditCents = 0;
    let upgradeFromOrderId = '';
    let isUpgrade = false;

    if (user && !user.isFrozen && user.tier !== 'free' && TIER_RANK[planId] > TIER_RANK[user.tier]) {
      const currentTierCfg = tiers.find((t) => normalizeTier(t.id) === user.tier);
      const currentTierListCents = currentTierCfg ? parsePriceYuan(currentTierCfg.price) : 0;
      const latestPaid = db
        .prepare("SELECT id, amount_cents, plan_id FROM orders WHERE user_id = ? AND status = 'paid' ORDER BY COALESCE(paid_at, created_at) DESC LIMIT 1")
        .get(user.id);
      if (latestPaid) {
        const paidSumRow = db
          .prepare("SELECT SUM(amount_cents) as total FROM orders WHERE user_id = ? AND status = 'paid' AND COALESCE(paid_at, created_at) >= ?")
          .get(user.id, new Date(Date.now() - 3 * 365 * 86400 * 1000).toISOString());
        const paidTotal = Number(paidSumRow?.total || latestPaid.amount_cents || 0);
        creditCents = Math.min(paidTotal, currentTierListCents || paidTotal, Math.max(0, listCents - 100));
        if (creditCents > 0) {
          isUpgrade = true;
          upgradeFromOrderId = latestPaid.id;
        }
      }
    }

    const payableCents = Math.max(100, listCents - creditCents);
    return {
      planId,
      planName: targetTier.name,
      billingType: targetTier.billingType || (planId === 'pro' ? '3year' : 'yearly'),
      listCents,
      originalCents,
      creditCents,
      payableCents,
      listAmount: Math.round(listCents / 100),
      creditAmount: Math.round(creditCents / 100),
      payableAmount: Math.round(payableCents / 100),
      isUpgrade,
      upgradeFromOrderId,
    };
  }

  function findActivePaidOrder(userId) {
    return db
      .prepare("SELECT * FROM orders WHERE user_id = ? AND status = 'paid' ORDER BY COALESCE(paid_at, created_at) DESC LIMIT 1")
      .get(userId);
  }

  function recordConsumption({ user, order, resourceType, resourceId, resourceTitle, req }) {
    const now = new Date().toISOString();
    const ip = getClientIp(req);
    const ua = String(req.headers['user-agent'] || '').slice(0, 240);
    db.prepare(
      'INSERT INTO content_access_logs (id, user_id, order_id, resource_type, resource_id, resource_title, ip, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(uid('acc'), user.id, order?.id || '', resourceType, resourceId, resourceTitle || '', ip, ua, now);

    if (order) {
      db.prepare('UPDATE orders SET consumed_at = COALESCE(consumed_at, ?), consumption_count = consumption_count + 1 WHERE id = ?').run(now, order.id);
    }
  }

  function checkAntiScrapeLimit(user, resourceId, req) {
    const already = db.prepare('SELECT id FROM content_access_logs WHERE user_id = ? AND resource_id = ? LIMIT 1').get(user.id, resourceId);
    if (already) return { ok: true, alreadyUnlocked: true };

    const hourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
    const dayAgo = new Date(Date.now() - 86400 * 1000).toISOString();
    const hourCount = db.prepare('SELECT COUNT(DISTINCT resource_id) as c FROM content_access_logs WHERE user_id = ? AND created_at >= ?').get(user.id, hourAgo).c;
    const dayCount = db.prepare('SELECT COUNT(DISTINCT resource_id) as c FROM content_access_logs WHERE user_id = ? AND created_at >= ?').get(user.id, dayAgo).c;

    if (hourCount >= config.risk.maxUnlocksPerHour || dayCount >= config.risk.maxUnlocksPerDay) {
      const ip = getClientIp(req);
      db.prepare('INSERT INTO risk_alerts (id, user_id, phone, alert_type, detail, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
        uid('rsk'),
        user.id,
        user.phone,
        'EXCESSIVE_CONTENT_UNLOCK',
        `疑似批量扒取：近1小时解锁 ${hourCount} 篇（上限 ${config.risk.maxUnlocksPerHour}），近24小时解锁 ${dayCount} 篇（上限 ${config.risk.maxUnlocksPerDay}）`,
        ip,
        new Date().toISOString()
      );
      return { ok: false, alreadyUnlocked: false };
    }
    return { ok: true, alreadyUnlocked: false };
  }

  function signPostMedia(post, userId) {
    const out = { ...post };
    if (out.coverAssetId || out.coverImage) {
      out.coverImage = healPublicImageUrl(out.coverImage || '', out.coverAssetId || '');
    }
    if (out.videoAssetId) {
      const asset = db.prepare('SELECT * FROM media_assets WHERE id = ? AND status = ?').get(out.videoAssetId, 'ready');
      if (asset) {
        const ticket = storage.createSignedPlaybackUrl(asset, { userId });
        out.videoUrl = ticket.url;
        out.videoTicketExpiresAt = ticket.expiresAt;
        if (!out.videoDuration && asset.duration_sec) out.videoDuration = asset.duration_sec;
      }
    }
    if (Array.isArray(out.contentBlocks)) {
      out.contentBlocks = out.contentBlocks.map((b) => {
        if (b.type === 'video' && b.assetId) {
          const asset = db.prepare('SELECT * FROM media_assets WHERE id = ? AND status = ?').get(b.assetId, 'ready');
          if (asset) {
            const ticket = storage.createSignedPlaybackUrl(asset, { userId });
            return { ...b, videoUrl: ticket.url, ticketExpiresAt: ticket.expiresAt, posterUrl: b.posterUrl || asset.poster_url || undefined };
          }
        }
        if (b.type === 'image') {
          const aid = b.assetId || extractAssetIdFromLegacyUrl(b.imageUrl || '');
          if (aid) {
            const asset = db.prepare('SELECT * FROM media_assets WHERE id = ? AND status = ?').get(aid, 'ready');
            if (asset) {
              if (normalizeTier(asset.access_tier) === 'free') {
                return { ...b, assetId: aid, imageUrl: `/api/media/public/${encodeURIComponent(aid)}` };
              }
              const ticket = storage.createSignedPlaybackUrl(asset, { userId });
              return { ...b, assetId: aid, imageUrl: ticket.url, ticketExpiresAt: ticket.expiresAt };
            }
          }
        }
        return b;
      });
    }
    return out;
  }

  function normalizePostBeforeSave(post) {
    const coverAssetId = post.coverAssetId || extractAssetIdFromLegacyUrl(post.coverImage || '') || '';
    const coverImage = healPublicImageUrl(post.coverImage || '', coverAssetId) || '';
    const contentBlocks = (post.contentBlocks || []).map((b) => {
      if (b.type === 'image') {
        const aid = b.assetId || extractAssetIdFromLegacyUrl(b.imageUrl || '');
        if (aid && aid.startsWith('img_')) {
          return { ...b, assetId: aid, imageUrl: `/api/media/public/${encodeURIComponent(aid)}` };
        }
      }
      return b;
    });
    return { ...post, coverAssetId, coverImage, contentBlocks };
  }

  function computeMetrics(fromIso, toIso) {
    const from = new Date(fromIso);
    const to = new Date(toIso);
    const events = db.prepare('SELECT * FROM events WHERE ts >= ? AND ts <= ?').all(from.toISOString(), to.toISOString());
    const users = db.prepare('SELECT * FROM users').all();
    const orders = db.prepare('SELECT * FROM orders').all();
    const inRange = (iso) => Boolean(iso && new Date(iso) >= from && new Date(iso) <= to);

    const views = events.filter((e) => e.type === 'page_view');
    const visitorId = (e) => e.user_id || e.anon_id;
    const uvSet = new Set(views.map(visitorId));
    const paidOrders = orders.filter((o) => o.status !== 'pending' && inRange(o.paid_at));
    const refundOrders = orders.filter((o) => o.status === 'refunded' && inRange(o.paid_at));
    const payers = new Set(paidOrders.map((o) => o.user_id)).size;
    const gmv = Math.round(paidOrders.reduce((s, o) => s + o.amount_cents, 0) / 100);
    const refunds = Math.round(refundOrders.reduce((s, o) => s + o.amount_cents, 0) / 100);
    const registrations = users.filter((u) => inRange(u.created_at)).length;
    const uv = uvSet.size;
    const net = gmv - refunds;
    const distinct = (type) => new Set(events.filter((e) => e.type === type).map(visitorId)).size;

    const daily = [];
    const cursor = new Date(from);
    cursor.setHours(0, 0, 0, 0);
    while (cursor <= to && daily.length < 92) {
      const key = cursor.toISOString().slice(0, 10);
      const dayViews = views.filter((e) => String(e.ts).slice(0, 10) === key);
      daily.push({
        date: key,
        pv: dayViews.length,
        uv: new Set(dayViews.map(visitorId)).size,
        paid: paidOrders.filter((o) => String(o.paid_at || '').slice(0, 10) === key).length,
      });
      cursor.setDate(cursor.getDate() + 1);
    }

    const sourceMap = new Map();
    views.forEach((e) => {
      const s = sourceMap.get(e.source) || { uv: new Set(), reg: 0, pay: new Set() };
      s.uv.add(visitorId(e));
      sourceMap.set(e.source, s);
    });
    users.filter((u) => inRange(u.created_at)).forEach((u) => {
      const s = sourceMap.get(u.source) || { uv: new Set(), reg: 0, pay: new Set() };
      s.reg += 1;
      sourceMap.set(u.source, s);
    });
    paidOrders.forEach((o) => {
      const u = users.find((x) => x.id === o.user_id);
      const key = u?.source || '未知';
      const s = sourceMap.get(key) || { uv: new Set(), reg: 0, pay: new Set() };
      s.pay.add(o.user_id);
      sourceMap.set(key, s);
    });

    const pageMap = new Map();
    views.forEach((e) => pageMap.set(e.path, (pageMap.get(e.path) || 0) + 1));

    const activeMembers = { starter: 0, pro: 0, vip: 0 };
    users.forEach((u) => {
      const eff = computeEffectiveUser(u);
      if (eff.tier !== 'free' && !eff.isFrozen && eff.tier in activeMembers) {
        activeMembers[eff.tier] += 1;
      }
    });

    return {
      pv: views.length,
      uv,
      registrations,
      payers,
      gmv,
      refunds,
      net,
      arppu: payers ? Math.round(net / payers) : 0,
      regRate: uv ? registrations / uv : 0,
      payRate: uv ? payers / uv : 0,
      funnel: [
        { label: '访问', value: uv },
        { label: '查看价格', value: distinct('view_pricing') },
        { label: '点击开通', value: distinct('click_cta') },
        { label: '完成注册', value: registrations },
        { label: '发起支付', value: distinct('checkout_start') },
        { label: '支付成功', value: payers },
      ],
      daily,
      sources: [...sourceMap.entries()]
        .map(([source, s]) => ({ source, uv: s.uv.size, registrations: s.reg, payers: s.pay.size }))
        .sort((a, b) => b.uv - a.uv),
      topPages: [...pageMap.entries()]
        .map(([p, pv]) => ({ path: p, pv }))
        .sort((a, b) => b.pv - a.pv)
        .slice(0, 8),
      activeMembers,
    };
  }

  async function handleRequest(req, res) {
    applyCors(req, res);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const parsed = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = parsed.pathname;
    const method = req.method || 'GET';
    const ip = getClientIp(req);

    try {
      // —— 1. Health ——
      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, {
          ok: true,
          mode: 'server',
          region: config.region,
          storageDriver: storage.driver,
          paymentMode: payments.mode,
          smsDriver: config.smsDriver,
          authMode: 'password',
          maxActiveDevices: MAX_ACTIVE_DEVICES,
          riskLimits: config.risk,
        });
      }

      // —— 2. Public CMS ——
      if (method === 'GET' && pathname === '/api/public/cms') {
        const posts = db
          .prepare("SELECT * FROM posts WHERE status = 'published' ORDER BY sort_order ASC, date DESC, created_at DESC")
          .all()
          .map(rowToPost)
          .map((p) => {
            const sanitized = sanitizePostForPublic(p);
            return sanitized.accessTier === 'free' ? signPostMedia(sanitized, 'public') : sanitized;
          });

        return sendJson(res, 200, {
          schemaVersion: 6,
          updatedAt: new Date().toISOString().slice(0, 10),
          site: getSetting(db, 'site'),
          membershipTiers: getSetting(db, 'membershipTiers', []),
          courseSeries: getSetting(db, 'courseSeries', INITIAL_COURSE_SERIES),
          paymentConfig: sanitizePaymentConfigForPublic(getSetting(db, 'paymentConfig', INITIAL_PAYMENT_CONFIG), config),
          tools: sanitizeToolsForPublic(getSetting(db, 'tools', [])),
          assets: sanitizeAssetsForPublic(getSetting(db, 'assets', [])),
          legalDocs: getSetting(db, 'legalDocs'),
          posts,
        });
      }

      const singlePublicPostMatch = pathname.match(/^\/api\/posts\/([^/]+)$/);
      if (method === 'GET' && singlePublicPostMatch) {
        const postId = decodeURIComponent(singlePublicPostMatch[1]);
        const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
        if (!row) return sendJson(res, 404, { error: '内容不存在' });
        if (row.status === 'draft' && !getAuthAdmin(req)) return sendJson(res, 404, { error: '内容尚未发布' });
        const post = rowToPost(row);
        const s = sanitizePostForPublic(post);
        const out = s.accessTier === 'free' ? signPostMedia(s, 'public') : s;
        return sendJson(res, 200, { post: out });
      }

      // —— 3. User Auth (Phone + Password + 2-Device Limit) ——
      if (method === 'POST' && pathname === '/api/auth/send-code') {
        if (config.smsDriver === 'console' || config.smsDriver === 'disabled') {
          return sendJson(res, 503, { error: '当前站点采用手机号 + 密码注册登录，短信验证码通道待国内短信资质审核通过后开启。' });
        }
        return sendJson(res, 503, { error: '短信通道尚未完成配置，请使用密码登录。' });
      }

      if (method === 'POST' && pathname === '/api/auth/register') {
        const rl = limiter.check(`reg:${ip}`, 10, 15 * 60 * 1000);
        if (!rl.allowed) return sendJson(res, 429, { error: `注册尝试过多，请 ${rl.retryAfterSec} 秒后再试` });

        const body = await readJsonBody(req);
        const phone = String(body.phone || '').trim();
        const password = String(body.password || '');
        const nickname = String(body.nickname || '').trim().slice(0, 20);
        const source = String(body.source || '直接访问').slice(0, 40);
        if (!/^1\d{10}$/.test(phone)) return sendJson(res, 400, { error: '请输入有效的 11 位手机号' });
        if (password.length < 8 || password.length > 64) return sendJson(res, 400, { error: '密码长度需为 8–64 位字符' });
        if (!body.agreeTerms) return sendJson(res, 400, { error: '请先同意用户服务协议、隐私政策与退款规则' });

        const existing = db.prepare('SELECT id FROM users WHERE phone = ?').get(phone);
        if (existing) return sendJson(res, 409, { error: '该手机号已注册，请直接切换到登录。', code: 'PHONE_EXISTS' });

        const now = new Date().toISOString();
        const userId = uid('u');
        db.prepare(
          'INSERT INTO users (id, phone, password_hash, password_updated_at, nickname, source, tier, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(userId, phone, hashPassword(password), now, nickname || `创作者${phone.slice(-4)}`, source, 'free', now, now);
        db.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
          uid('ev'),
          'register',
          '/login',
          String(body.anonId || userId),
          userId,
          source,
          now
        );

        const user = computeEffectiveUser(db.prepare('SELECT * FROM users WHERE id = ?').get(userId));
        const ses = createUserSession(user.id, req);
        const token = signToken({ kind: 'user', sub: user.id, jti: ses.jti }, config.sessionSecret, 86400 * 30);
        const cookie = buildCookie('fry_user_session', token, { maxAge: 86400 * 30, secure: config.cookieSecure });
        return sendJson(res, 200, { user, isNew: true, activeDeviceCount: ses.activeCount, evictedOldDevice: false }, { 'Set-Cookie': cookie });
      }

      if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJsonBody(req);
        const phone = String(body.phone || '').trim();
        const password = String(body.password || '');
        if (!/^1\d{10}$/.test(phone)) return sendJson(res, 400, { error: '请输入有效的 11 位手机号' });

        const rl = limiter.check(`login:${phone}:${ip}`, 8, 15 * 60 * 1000);
        if (!rl.allowed) return sendJson(res, 429, { error: `登录尝试过多，请 ${rl.retryAfterSec} 秒后再试` });
        if (!password) return sendJson(res, 400, { error: '请输入登录密码' });

        const row = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
        if (!row) return sendJson(res, 401, { error: '手机号或密码不正确' });
        if (!row.password_hash) {
          return sendJson(res, 403, { error: '该老账号尚未设置登录密码，请联系风哥企业微信一键重置临时密码。', code: 'PASSWORD_NOT_SET' });
        }
        if (!verifyPassword(password, row.password_hash)) return sendJson(res, 401, { error: '手机号或密码不正确' });

        const user = computeEffectiveUser(row);
        if (user.isFrozen) return sendJson(res, 403, { error: `账号已被风控冻结：${user.freezeReason || '请联系客服核实'}` });

        db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(new Date().toISOString(), user.id);
        const ses = createUserSession(user.id, req);
        const token = signToken({ kind: 'user', sub: user.id, jti: ses.jti }, config.sessionSecret, 86400 * 30);
        const cookie = buildCookie('fry_user_session', token, { maxAge: 86400 * 30, secure: config.cookieSecure });
        return sendJson(
          res,
          200,
          { user, isNew: false, activeDeviceCount: ses.activeCount, evictedOldDevice: ses.evictedCount > 0 },
          { 'Set-Cookie': cookie }
        );
      }

      if (method === 'POST' && pathname === '/api/auth/logout') {
        const auth = getAuthContext(req);
        if (auth.jti) {
          db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE token_jti = ?').run(new Date().toISOString(), auth.jti);
        }
        const cookie = buildCookie('fry_user_session', '', { maxAge: 0, secure: config.cookieSecure });
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookie });
      }

      if (method === 'POST' && pathname === '/api/auth/change-password') {
        const auth = getAuthContext(req);
        if (!auth.user) return sendJson(res, 401, { error: '请先登录' });
        const body = await readJsonBody(req);
        const currentPassword = String(body.currentPassword || '');
        const newPassword = String(body.newPassword || '');
        if (newPassword.length < 8 || newPassword.length > 64) return sendJson(res, 400, { error: '新密码长度需为 8–64 位字符' });
        const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(auth.user.id);
        if (row?.password_hash && !verifyPassword(currentPassword, row.password_hash)) {
          return sendJson(res, 400, { error: '当前密码不正确' });
        }
        const now = new Date().toISOString();
        db.prepare('UPDATE users SET password_hash = ?, password_updated_at = ? WHERE id = ?').run(hashPassword(newPassword), now, auth.user.id);
        if (auth.jti) {
          db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND token_jti != ? AND revoked_at IS NULL').run(now, auth.user.id, auth.jti);
        }
        return sendJson(res, 200, { ok: true });
      }

      if (method === 'GET' && pathname === '/api/auth/sessions') {
        const auth = getAuthContext(req);
        if (!auth.user) return sendJson(res, 401, { error: '请先登录' });
        const rows = db
          .prepare('SELECT id, device_label, ip, created_at, last_seen_at FROM user_sessions WHERE user_id = ? AND revoked_at IS NULL ORDER BY created_at DESC')
          .all(auth.user.id);
        return sendJson(res, 200, {
          maxDevices: MAX_ACTIVE_DEVICES,
          sessions: rows.map((r) => ({ id: r.id, deviceLabel: r.device_label, ip: r.ip, createdAt: r.created_at, lastSeenAt: r.last_seen_at, isCurrent: r.id === auth.jti })),
        });
      }

      const delSessionMatch = pathname.match(/^\/api\/auth\/sessions\/([^/]+)$/);
      if (method === 'DELETE' && delSessionMatch) {
        const auth = getAuthContext(req);
        if (!auth.user) return sendJson(res, 401, { error: '请先登录' });
        db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE id = ? AND user_id = ?').run(new Date().toISOString(), decodeURIComponent(delSessionMatch[1]), auth.user.id);
        return sendJson(res, 200, { ok: true });
      }

      if (method === 'GET' && pathname === '/api/auth/me') {
        const auth = getAuthContext(req);
        const user = auth.user;
        if (!user) return sendJson(res, 200, { user: null, evicted: auth.evicted, orders: [], licenses: [], sessions: [], claimedAssetIds: [], progress: [] });

        const orders = db
          .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
          .all(user.id)
          .map((o) => ({
            id: o.id,
            userId: o.user_id,
            planId: normalizeTier(o.plan_id),
            planName: o.plan_name,
            billingType: o.billing_type,
            amount: Math.round(o.amount_cents / 100),
            discountAmount: Math.round(Number(o.discount_cents || 0) / 100),
            paymentNote: o.payment_note || '',
            status: o.status,
            channel: o.channel,
            consumedAt: o.consumed_at || undefined,
            consumptionCount: o.consumption_count || 0,
            refundStatus: computeOrderRefundStatus(o, config.risk.refundWindowDays),
            createdAt: o.created_at,
            paidAt: o.paid_at || undefined,
          }));

        const tools = getSetting(db, 'tools', []);
        const licenses = db
          .prepare('SELECT * FROM tool_licenses WHERE user_id = ? ORDER BY created_at DESC')
          .all(user.id)
          .map((l) => {
            const devices = db
              .prepare('SELECT id, machine_id, device_name, first_seen_at, last_seen_at FROM tool_license_devices WHERE license_id = ? AND revoked_at IS NULL ORDER BY last_seen_at DESC')
              .all(l.id);
            const toolMeta = tools.find((t) => t.id === l.tool_id);
            let downloadUrl = toolMeta?.downloadUrl || '';
            if (!downloadUrl && toolMeta?.downloadAssetId) {
              const mAsset = db.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").get(toolMeta.downloadAssetId);
              if (mAsset) downloadUrl = storage.createSignedPlaybackUrl(mAsset, { userId: user.id, ttlSec: 1800 }).url;
            }
            return {
              ...l,
              maxDevices: Number(l.max_devices || toolMeta?.maxDevices || 2),
              version: toolMeta?.version || 'v1.0',
              changelog: toolMeta?.changelog || '',
              downloadUrl,
              devices,
            };
          });

        const sessions = db
          .prepare('SELECT id, device_label, ip, created_at, last_seen_at FROM user_sessions WHERE user_id = ? AND revoked_at IS NULL ORDER BY created_at DESC')
          .all(user.id)
          .map((s) => ({ id: s.id, deviceLabel: s.device_label, ip: s.ip, createdAt: s.created_at, lastSeenAt: s.last_seen_at, isCurrent: s.id === auth.jti }));

        const claimedAssetIds = db
          .prepare("SELECT DISTINCT resource_id FROM content_access_logs WHERE user_id = ? AND resource_type = 'asset'")
          .all(user.id)
          .map((r) => String(r.resource_id).replace(/^asset:/, ''));

        const progress = db
          .prepare('SELECT post_id, completed, video_position_sec, updated_at FROM learning_progress WHERE user_id = ?')
          .all(user.id)
          .map((p) => ({ postId: p.post_id, completed: Boolean(p.completed), videoPositionSec: Number(p.video_position_sec || 0), updatedAt: p.updated_at }));

        return sendJson(res, 200, { user, evicted: false, orders, licenses, sessions, claimedAssetIds, progress });
      }

      // —— 4. Protected Content Unlock, Media Auto-Refresh & Learning Progress ——
      const postStatusMatch = pathname.match(/^\/api\/posts\/([^/]+)\/status$/);
      if (method === 'GET' && postStatusMatch) {
        const postId = decodeURIComponent(postStatusMatch[1]);
        const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
        if (!row) return sendJson(res, 404, { error: '内容不存在' });
        const post = rowToPost(row);
        if (post.accessTier === 'free') return sendJson(res, 200, { canRead: true, needsConsumptionConfirm: false, alreadyUnlocked: true });
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 200, { canRead: false, reason: 'LOGIN_REQUIRED', requiredTier: post.accessTier });
        if (user.isFrozen) return sendJson(res, 200, { canRead: false, reason: 'ACCOUNT_FROZEN', message: user.freezeReason });
        if (!userMeetsTier(user, post.accessTier)) return sendJson(res, 200, { canRead: false, reason: 'TIER_REQUIRED', requiredTier: post.accessTier });
        const already = Boolean(db.prepare('SELECT id FROM content_access_logs WHERE user_id = ? AND resource_id = ? LIMIT 1').get(user.id, postId));
        const latestOrder = findActivePaidOrder(user.id);
        return sendJson(res, 200, {
          canRead: true,
          alreadyUnlocked: already,
          needsConsumptionConfirm: Boolean(!already && latestOrder && !latestOrder.consumed_at),
          orderId: latestOrder?.id,
        });
      }

      const postUnlockMatch = pathname.match(/^\/api\/posts\/([^/]+)\/unlock$/);
      if (method === 'POST' && postUnlockMatch) {
        const postId = decodeURIComponent(postUnlockMatch[1]);
        const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
        if (!row) return sendJson(res, 404, { error: '内容不存在' });
        const post = rowToPost(row);
        if (post.accessTier === 'free') {
          return sendJson(res, 200, { post: signPostMedia(post, 'public'), watermark: '', ticketExpiresInSec: config.risk.videoTicketTtlSec });
        }

        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录后解锁付费内容', code: 'LOGIN_REQUIRED' });
        if (user.isFrozen) return sendJson(res, 403, { error: `账号已触发安全风控冻结：${user.freezeReason || '请联系客服'}`, code: 'ACCOUNT_FROZEN' });
        if (!userMeetsTier(user, post.accessTier)) {
          return sendJson(res, 403, { error: '当前会员等级不足，请升级后查看', code: 'TIER_REQUIRED', requiredTier: post.accessTier });
        }

        const rate = checkAntiScrapeLimit(user, postId, req);
        if (!rate.ok) {
          return sendJson(res, 429, { error: '检测到异常高频解锁行为，系统已临时拦截并记录风控告警。', code: 'RATE_LIMITED' });
        }

        const body = await readJsonBody(req);
        const latestOrder = findActivePaidOrder(user.id);
        if (!rate.alreadyUnlocked && latestOrder && !latestOrder.consumed_at && !body.confirmConsumption) {
          return sendJson(res, 409, {
            code: 'CONSUMPTION_CONFIRM_REQUIRED',
            orderId: latestOrder.id,
            message: '首次解锁付费内容前请确认：解锁即视为虚拟数字商品已交付消费，订单将转为【已消费】并按规则不再支持无理由退款。',
          });
        }

        recordConsumption({ user, order: latestOrder, resourceType: 'post', resourceId: post.id, resourceTitle: post.title, req });
        const unlocked = signPostMedia(post, user.id);
        return sendJson(res, 200, {
          post: { ...unlocked, locked: false },
          watermark: `${maskPhone(user.phone)} · ID:${user.id.slice(-6)} · 风人院正版`,
          ticketExpiresInSec: config.risk.videoTicketTtlSec,
        });
      }

      const postRefreshMatch = pathname.match(/^\/api\/posts\/([^/]+)\/refresh-media$/);
      if (method === 'POST' && postRefreshMatch) {
        const postId = decodeURIComponent(postRefreshMatch[1]);
        const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
        if (!row) return sendJson(res, 404, { error: '内容不存在' });
        const post = rowToPost(row);
        if (post.accessTier === 'free') {
          const signed = signPostMedia(post, 'public');
          return sendJson(res, 200, { videoUrl: signed.videoUrl, videoTicketExpiresAt: signed.videoTicketExpiresAt, contentBlocks: signed.contentBlocks, ticketExpiresInSec: config.risk.videoTicketTtlSec });
        }
        const user = getAuthUser(req);
        if (!user || user.isFrozen || !userMeetsTier(user, post.accessTier)) return sendJson(res, 403, { error: '无权刷新播放票据' });
        const already = db.prepare('SELECT id FROM content_access_logs WHERE user_id = ? AND resource_id = ? LIMIT 1').get(user.id, postId);
        if (!already) return sendJson(res, 403, { error: '请先解锁该课程' });
        const signed = signPostMedia(post, user.id);
        return sendJson(res, 200, { videoUrl: signed.videoUrl, videoTicketExpiresAt: signed.videoTicketExpiresAt, contentBlocks: signed.contentBlocks, ticketExpiresInSec: config.risk.videoTicketTtlSec });
      }

      const trackCopyMatch = pathname.match(/^\/api\/posts\/([^/]+)\/track-copy$/);
      if (method === 'POST' && trackCopyMatch) {
        const postId = decodeURIComponent(trackCopyMatch[1]);
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '未登录' });
        const row = db.prepare('SELECT title FROM posts WHERE id = ?').get(postId);
        const latestOrder = findActivePaidOrder(user.id);
        recordConsumption({ user, order: latestOrder, resourceType: 'prompt', resourceId: `${postId}:prompt`, resourceTitle: row?.title || postId, req });
        return sendJson(res, 200, { ok: true });
      }

      if (method === 'GET' && pathname === '/api/progress') {
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 200, { items: [] });
        const rows = db.prepare('SELECT post_id, completed, video_position_sec, updated_at FROM learning_progress WHERE user_id = ?').all(user.id);
        return sendJson(res, 200, {
          items: rows.map((r) => ({ postId: r.post_id, completed: Boolean(r.completed), videoPositionSec: Number(r.video_position_sec || 0), updatedAt: r.updated_at })),
        });
      }

      if (method === 'PUT' && pathname === '/api/progress') {
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录' });
        const body = await readJsonBody(req);
        const postId = String(body.postId || '').trim();
        if (!postId) return sendJson(res, 400, { error: '缺少 postId' });
        const existing = db.prepare('SELECT completed, video_position_sec FROM learning_progress WHERE user_id = ? AND post_id = ?').get(user.id, postId);
        const completed = body.completed !== undefined ? (body.completed ? 1 : 0) : Number(existing?.completed || 0);
        const videoPos = body.videoPositionSec !== undefined ? Math.max(0, Math.round(Number(body.videoPositionSec) || 0)) : Number(existing?.video_position_sec || 0);
        db.prepare(
          `INSERT INTO learning_progress (user_id, post_id, completed, video_position_sec, updated_at) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(user_id, post_id) DO UPDATE SET completed=excluded.completed, video_position_sec=excluded.video_position_sec, updated_at=excluded.updated_at`
        ).run(user.id, postId, completed, videoPos, new Date().toISOString());
        return sendJson(res, 200, { ok: true, postId, completed: Boolean(completed), videoPositionSec: videoPos });
      }

      // —— 5. Digital Delivery: Tool Licenses, Verify API, Assets & Community ——
      const toolClaimMatch = pathname.match(/^\/api\/tools\/([^/]+)\/claim$/);
      if (method === 'POST' && toolClaimMatch) {
        const toolId = decodeURIComponent(toolClaimMatch[1]);
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录' });
        if (user.isFrozen) return sendJson(res, 403, { error: '账号已被冻结' });
        const tools = getSetting(db, 'tools', []);
        const tool = tools.find((t) => t.id === toolId);
        if (!tool) return sendJson(res, 404, { error: '工具不存在' });
        if (!userMeetsTier(user, tool.unlockTier)) return sendJson(res, 403, { error: '当前会员档位暂未解锁该工具', code: 'TIER_REQUIRED' });

        let license = db.prepare('SELECT * FROM tool_licenses WHERE user_id = ? AND tool_id = ?').get(user.id, toolId);
        if (!license) {
          const body = await readJsonBody(req);
          const latestOrder = findActivePaidOrder(user.id);
          if (latestOrder && !latestOrder.consumed_at && !body.confirmConsumption) {
            return sendJson(res, 409, {
              code: 'CONSUMPTION_CONFIRM_REQUIRED',
              orderId: latestOrder.id,
              message: '领取独立软件授权码后，您的订单将转为【已消费交付】，不再支持无理由退款。是否确认领取？',
            });
          }

          const licenseKey = `FRY-${toolId.slice(0, 4).toUpperCase()}-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
          const licId = uid('lic');
          db.prepare(
            'INSERT INTO tool_licenses (id, user_id, tool_id, tool_name, license_key, max_devices, status, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
          ).run(licId, user.id, toolId, tool.shortTitle || tool.name, licenseKey, Number(tool.maxDevices || 2), 'active', new Date().toISOString(), user.tierExpiresAt || null);
          recordConsumption({ user, order: latestOrder, resourceType: 'tool_license', resourceId: `tool:${toolId}`, resourceTitle: tool.shortTitle || tool.name, req });
          license = db.prepare('SELECT * FROM tool_licenses WHERE id = ?').get(licId);
        }

        let downloadUrl = tool.downloadUrl || '';
        if (!downloadUrl && tool.downloadAssetId) {
          const mAsset = db.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").get(tool.downloadAssetId);
          if (mAsset) downloadUrl = storage.createSignedPlaybackUrl(mAsset, { userId: user.id, ttlSec: 1800 }).url;
        }
        return sendJson(res, 200, { license, download: { url: downloadUrl, version: tool.version || 'v1.0', changelog: tool.changelog || '' } });
      }

      if (method === 'POST' && pathname === '/api/licenses/verify') {
        const body = await readJsonBody(req);
        const licenseKey = String(body.licenseKey || '').trim().toUpperCase();
        const toolId = String(body.toolId || '').trim();
        const machineId = String(body.machineId || '').trim().slice(0, 128);
        const deviceName = String(body.deviceName || '桌面设备').trim().slice(0, 64);

        if (!licenseKey) return sendJson(res, 400, { valid: false, code: 'KEY_REQUIRED', error: '缺少授权码' });
        const lic = db.prepare('SELECT * FROM tool_licenses WHERE license_key = ?').get(licenseKey);
        if (!lic) return sendJson(res, 403, { valid: false, code: 'INVALID_KEY', error: '授权码不存在' });
        if (lic.status !== 'active') return sendJson(res, 403, { valid: false, code: 'REVOKED', error: '该授权码已被停用' });
        if (toolId && lic.tool_id !== toolId) return sendJson(res, 403, { valid: false, code: 'TOOL_MISMATCH', error: '授权码与当前软件不匹配' });

        const user = computeEffectiveUser(db.prepare('SELECT * FROM users WHERE id = ?').get(lic.user_id));
        if (!user || user.isFrozen) return sendJson(res, 403, { valid: false, code: 'ACCOUNT_FROZEN', error: '关联会员账号已被冻结' });
        if (lic.expires_at && new Date(lic.expires_at) < new Date()) {
          return sendJson(res, 403, { valid: false, code: 'EXPIRED', error: '授权已过期，请在风人院续费' });
        }

        const maxDevices = Number(lic.max_devices || 2);
        let activeDevices = db
          .prepare('SELECT * FROM tool_license_devices WHERE license_id = ? AND revoked_at IS NULL ORDER BY first_seen_at ASC')
          .all(lic.id);

        if (machineId) {
          const now = new Date().toISOString();
          const found = activeDevices.find((d) => d.machine_id === machineId);
          if (found) {
            db.prepare('UPDATE tool_license_devices SET last_seen_at = ?, device_name = ? WHERE id = ?').run(now, deviceName || found.device_name, found.id);
          } else {
            if (activeDevices.length >= maxDevices) {
              return sendJson(res, 403, {
                valid: false,
                code: 'DEVICE_LIMIT_EXCEEDED',
                error: `该授权码最多绑定 ${maxDevices} 台设备，当前已满。如需换机请联系风哥在后台解绑旧设备。`,
                boundDevices: activeDevices.length,
                maxDevices,
              });
            }
            db.prepare(
              'INSERT INTO tool_license_devices (id, license_id, machine_id, device_name, first_seen_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)'
            ).run(uid('dev'), lic.id, machineId, deviceName, now, now);
            activeDevices = [...activeDevices, { machine_id: machineId, device_name: deviceName }];
          }
        }

        return sendJson(res, 200, {
          valid: true,
          toolId: lic.tool_id,
          toolName: lic.tool_name,
          userNickname: user.nickname,
          tier: user.tier,
          expiresAt: lic.expires_at || user.tierExpiresAt || null,
          boundDevices: activeDevices.length,
          maxDevices,
        });
      }

      const assetClaimMatch = pathname.match(/^\/api\/assets\/([^/]+)\/claim$/);
      if (method === 'POST' && assetClaimMatch) {
        const assetId = decodeURIComponent(assetClaimMatch[1]);
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录' });
        if (user.isFrozen) return sendJson(res, 403, { error: '账号已被冻结' });
        const assets = getSetting(db, 'assets', []);
        const asset = assets.find((a) => a.id === assetId);
        if (!asset) return sendJson(res, 404, { error: '素材资产不存在' });
        if (!userMeetsTier(user, asset.unlockTier)) return sendJson(res, 403, { error: '当前会员档位暂未解锁该素材资产', code: 'TIER_REQUIRED' });

        const body = await readJsonBody(req);
        const latestOrder = findActivePaidOrder(user.id);
        if (latestOrder && !latestOrder.consumed_at && !body.confirmConsumption) {
          return sendJson(res, 409, {
            code: 'CONSUMPTION_CONFIRM_REQUIRED',
            orderId: latestOrder.id,
            message: '领取高审美素材包/模板入口后，您的订单将转为【已消费交付】，不再支持无理由退款。是否确认领取？',
          });
        }

        recordConsumption({ user, order: latestOrder, resourceType: 'asset', resourceId: `asset:${asset.id}`, resourceTitle: asset.shortTitle || asset.name, req });
        let deliveryUrl = asset.deliveryUrl || '';
        if (asset.deliveryType === 'oss_file' && deliveryUrl && !/^https?:\/\//i.test(deliveryUrl)) {
          const mAsset = db.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").get(deliveryUrl);
          if (mAsset) deliveryUrl = storage.createSignedPlaybackUrl(mAsset, { userId: user.id, ttlSec: 1800 }).url;
        }
        return sendJson(res, 200, {
          asset: {
            id: asset.id,
            shortTitle: asset.shortTitle,
            deliveryType: asset.deliveryType || 'netdisk',
            deliveryUrl,
            deliveryPasscode: asset.deliveryPasscode || '',
            deliveryNote: asset.deliveryNote || '',
          },
        });
      }

      if (method === 'POST' && pathname === '/api/community/claim') {
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录' });
        if (user.isFrozen) return sendJson(res, 403, { error: '账号已被冻结' });
        const body = await readJsonBody(req);
        const tier = body.tier === 'vip' ? 'vip' : 'starter';
        if (!userMeetsTier(user, tier)) {
          return sendJson(res, 403, { error: tier === 'vip' ? '仅黑金 VIP 会员可领取私域闭门群入口' : '需年费会员及以上方可领取社群入口', code: 'TIER_REQUIRED' });
        }
        const latestOrder = findActivePaidOrder(user.id);
        if (latestOrder && !latestOrder.consumed_at && !body.confirmConsumption) {
          return sendJson(res, 409, {
            code: 'CONSUMPTION_CONFIRM_REQUIRED',
            orderId: latestOrder.id,
            message: '领取专属社群入群方式后，您的订单将转为【已消费交付】，不再支持无理由退款。是否确认领取？',
          });
        }
        const commCfg = getSetting(db, 'communityConfig', INITIAL_COMMUNITY_CONFIG);
        const target = { ...(INITIAL_COMMUNITY_CONFIG[tier] || {}), ...(commCfg?.[tier] || {}) };
        db.prepare('UPDATE users SET community_joined_at = COALESCE(community_joined_at, ?) WHERE id = ?').run(new Date().toISOString(), user.id);
        recordConsumption({ user, order: latestOrder, resourceType: 'community', resourceId: `community:${tier}`, resourceTitle: target.title || tier, req });
        return sendJson(res, 200, { community: { ...target, qrImage: healPublicImageUrl(target.qrImage || '') || '' } });
      }

      // —— 6. Media: Public Permanent Images + Protected Signed Streams ——
      const publicMediaMatch = pathname.match(/^\/api\/media\/public\/([^/]+)$/);
      if (method === 'GET' && publicMediaMatch) {
        const assetId = decodeURIComponent(publicMediaMatch[1]);
        const asset = db.prepare('SELECT * FROM media_assets WHERE id = ? AND status = ?').get(assetId, 'ready');
        if (!asset) return sendJson(res, 404, { error: '媒体资源不存在' });
        if (asset.kind !== 'image' || normalizeTier(asset.access_tier) !== 'free') {
          return sendJson(res, 403, { error: '该资源受权限保护，禁止公开直访' });
        }
        if (asset.storage_driver !== 'local') {
          const ticket = storage.createSignedPlaybackUrl(asset, { userId: 'public', ttlSec: 3600 });
          res.writeHead(302, { Location: ticket.url, 'Cache-Control': 'public, max-age=600' });
          res.end();
          return;
        }
        return storage.streamLocalFile(req, res, asset);
      }

      const ticketMatch = pathname.match(/^\/api\/media\/([^/]+)\/ticket$/);
      if (method === 'POST' && ticketMatch) {
        const assetId = decodeURIComponent(ticketMatch[1]);
        const asset = db.prepare('SELECT * FROM media_assets WHERE id = ? AND status = ?').get(assetId, 'ready');
        if (!asset) return sendJson(res, 404, { error: '媒体资源不存在' });
        const admin = getAuthAdmin(req);
        if (admin) return sendJson(res, 200, storage.createSignedPlaybackUrl(asset, { userId: `admin:${admin.id}` }));
        if (normalizeTier(asset.access_tier) === 'free') return sendJson(res, 200, storage.createSignedPlaybackUrl(asset, { userId: 'public' }));
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录' });
        if (!userMeetsTier(user, asset.access_tier)) return sendJson(res, 403, { error: '会员权限不足' });
        const latestOrder = findActivePaidOrder(user.id);
        recordConsumption({ user, order: latestOrder, resourceType: asset.kind === 'video' ? 'video' : 'asset', resourceId: `media:${asset.id}`, resourceTitle: asset.filename, req });
        return sendJson(res, 200, storage.createSignedPlaybackUrl(asset, { userId: user.id }));
      }

      const streamMatch = pathname.match(/^\/api\/media\/stream\/([^/]+)$/);
      if (method === 'GET' && streamMatch) {
        const assetId = decodeURIComponent(streamMatch[1]);
        const exp = parsed.searchParams.get('exp');
        const userId = parsed.searchParams.get('uid') || 'anon';
        const sig = parsed.searchParams.get('sig');
        if (!verifyMediaParams({ assetId, uid: userId, exp, sig }, config.sessionSecret)) {
          return sendJson(res, 403, { error: '播放凭证无效或已过期，请刷新页面重新获取' });
        }

        const referer = req.headers.referer;
        if (referer) {
          try {
            const refOrigin = new URL(referer).origin;
            const hostOrigin = `http://${req.headers.host}`;
            const httpsHostOrigin = `https://${req.headers.host}`;
            const allowed =
              refOrigin === hostOrigin ||
              refOrigin === httpsHostOrigin ||
              config.allowedOrigins.includes(refOrigin) ||
              (config.nodeEnv !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(refOrigin));
            if (!allowed) return sendJson(res, 403, { error: '防盗链拦截：禁止外部站点引用视频资源' });
          } catch {
            return sendJson(res, 403, { error: '无效的来源请求' });
          }
        }

        const asset = db.prepare('SELECT * FROM media_assets WHERE id = ? AND status = ?').get(assetId, 'ready');
        if (!asset) return sendJson(res, 404, { error: '媒体资源不存在' });
        return storage.streamLocalFile(req, res, asset);
      }

      // —— 7. Orders, Upgrade Quote, Redeem Codes & WeChat Pay Webhook ——
      if (method === 'GET' && pathname === '/api/orders/upgrade-quote') {
        const user = getAuthUser(req);
        const quote = computeUpgradeQuote(user, parsed.searchParams.get('planId') || 'pro');
        if (!quote) return sendJson(res, 400, { error: '无效的会员档位' });
        return sendJson(res, 200, { quote });
      }

      if (method === 'POST' && pathname === '/api/orders') {
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录后下单' });
        const body = await readJsonBody(req);
        if (!body.agreedTerms) return sendJson(res, 400, { error: '下单前必须勾选同意《虚拟商品防白嫖与退款规则》' });

        const quote = computeUpgradeQuote(user, body.planId);
        if (!quote || quote.payableCents <= 0) return sendJson(res, 400, { error: '无效的会员档位或价格配置异常' });

        const orderId = `FRY${Date.now().toString().slice(-8)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
        const now = new Date().toISOString();
        const paymentNote = String(body.paymentNote || '').trim().slice(0, 120);
        const payCfg = sanitizePaymentConfigForPublic(getSetting(db, 'paymentConfig', INITIAL_PAYMENT_CONFIG), config);
        const checkout = await payments.createCheckoutPayload({
          orderId,
          description: `风人院-${quote.planName}`,
          amountCents: quote.payableCents,
        });
        if (checkout.channel === 'wecom_manual') {
          checkout.wecomContact = payCfg.wecomContact;
          checkout.wecomQrUrl = payCfg.wecomQrImage;
          checkout.payQrUrl = payCfg.payQrImage;
          checkout.instructions = payCfg.instructions.replace(/\{orderId\}/g, orderId);
        }

        db.prepare(`
          INSERT INTO orders (
            id, user_id, plan_id, plan_name, billing_type, amount_cents, original_amount_cents,
            discount_cents, upgrade_from_order_id, payment_note,
            status, channel, agreed_terms_at, agreed_ip, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
        `).run(
          orderId,
          user.id,
          quote.planId,
          quote.isUpgrade ? `${quote.planName}（补差价升级）` : quote.planName,
          quote.billingType,
          quote.payableCents,
          quote.originalCents,
          quote.creditCents,
          quote.upgradeFromOrderId,
          paymentNote,
          checkout.channel,
          now,
          ip,
          now
        );

        db.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
          uid('ev'),
          'checkout_start',
          '/pricing',
          String(body.anonId || user.id),
          user.id,
          user.source,
          now
        );

        return sendJson(res, 200, {
          order: {
            id: orderId,
            planId: quote.planId,
            planName: quote.isUpgrade ? `${quote.planName}（补差价升级）` : quote.planName,
            amount: quote.payableAmount,
            discountAmount: quote.creditAmount,
            isUpgrade: quote.isUpgrade,
            paymentNote,
            status: 'pending',
            channel: checkout.channel,
            createdAt: now,
          },
          checkout,
        });
      }

      const orderNoteMatch = pathname.match(/^\/api\/orders\/([^/]+)\/payment-note$/);
      if (method === 'POST' && orderNoteMatch) {
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录' });
        const orderId = decodeURIComponent(orderNoteMatch[1]);
        const body = await readJsonBody(req);
        const note = String(body.paymentNote || '').trim().slice(0, 120);
        if (!note) return sendJson(res, 400, { error: '请填写你的微信号或付款备注' });
        const order = db.prepare("SELECT id FROM orders WHERE id = ? AND user_id = ? AND status = 'pending'").get(orderId, user.id);
        if (!order) return sendJson(res, 404, { error: '未找到可备注的待确认订单' });
        db.prepare('UPDATE orders SET payment_note = ? WHERE id = ?').run(note, orderId);
        return sendJson(res, 200, { ok: true, paymentNote: note });
      }

      if (method === 'POST' && pathname === '/api/redeem') {
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录后兑换激活码' });
        if (user.isFrozen) return sendJson(res, 403, { error: '账号已被冻结，无法兑换' });

        const rl = limiter.check(`redeem:${user.id}:${ip}`, 10, 15 * 60 * 1000);
        if (!rl.allowed) return sendJson(res, 429, { error: `兑换尝试过于频繁，请 ${rl.retryAfterSec} 秒后再试` });

        const body = await readJsonBody(req);
        if (!body.agreedTerms) return sendJson(res, 400, { error: '兑换前请勾选同意《虚拟商品防白嫖与退款规则》' });
        const codeStr = String(body.code || '').trim().toUpperCase();
        if (!codeStr) return sendJson(res, 400, { error: '请输入兑换码' });

        const rc = db.prepare('SELECT * FROM redeem_codes WHERE code = ?').get(codeStr);
        if (!rc) return sendJson(res, 404, { error: '兑换码无效，请核对后重试' });
        if (rc.status !== 'unused') return sendJson(res, 409, { error: rc.status === 'used' ? '该兑换码已被使用' : '该兑换码已作废' });
        if (rc.expires_at && new Date(rc.expires_at) < new Date()) return sendJson(res, 410, { error: '该兑换码已过期' });

        const now = new Date().toISOString();
        const orderId = `FRY${Date.now().toString().slice(-8)}RDM`;
        const resUpdate = db
          .prepare("UPDATE redeem_codes SET status = 'used', used_by_user_id = ?, order_id = ?, used_at = ? WHERE id = ? AND status = 'unused'")
          .run(user.id, orderId, now, rc.id);
        if (Number(resUpdate.changes) !== 1) return sendJson(res, 409, { error: '该兑换码刚刚已被使用' });

        const tiers = getSetting(db, 'membershipTiers', []);
        const planId = normalizeTier(rc.plan_id);
        const tier = tiers.find((t) => normalizeTier(t.id) === planId);
        const amountCents = tier ? parsePriceYuan(tier.price) : 0;
        const planName = tier?.name || planId;

        db.prepare(`
          INSERT INTO orders (
            id, user_id, plan_id, plan_name, billing_type, amount_cents, original_amount_cents,
            redeem_code_id, payment_note, status, channel, agreed_terms_at, agreed_ip, created_at, paid_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', 'redeem_code', ?, ?, ?, ?)
        `).run(orderId, user.id, planId, planName, rc.billing_type || 'yearly', amountCents, amountCents, rc.id, `兑换码:${rc.channel_tag}`, now, ip, now, now);

        const updatedUser = grantUserMembership(user.id, planId, rc.billing_type || 'yearly');
        db.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
          uid('ev'),
          'paid',
          '/pricing',
          String(body.anonId || user.id),
          user.id,
          `兑换码:${rc.channel_tag}`,
          now
        );
        return sendJson(res, 200, {
          ok: true,
          user: updatedUser,
          order: { id: orderId, planId, planName, amount: Math.round(amountCents / 100), status: 'paid', channel: 'redeem_code', paidAt: now },
        });
      }

      if (method === 'POST' && pathname === '/api/payments/wechat/notify') {
        const body = await readJsonBody(req);
        try {
          const tx = payments.decryptWebhook(body);
          if (tx.trade_state === 'SUCCESS' && tx.out_trade_no) {
            const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(tx.out_trade_no);
            if (order && order.status === 'pending' && Number(tx.amount?.total) === order.amount_cents) {
              const now = new Date().toISOString();
              db.prepare("UPDATE orders SET status = 'paid', paid_at = ?, provider_txn_id = ? WHERE id = ?").run(now, tx.transaction_id || '', order.id);
              grantUserMembership(order.user_id, order.plan_id, order.billing_type);
              db.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
                uid('ev'),
                'paid',
                '/pricing',
                order.user_id,
                order.user_id,
                '微信支付',
                now
              );
            }
          }
          return sendJson(res, 200, { code: 'SUCCESS', message: '成功' });
        } catch (err) {
          return sendJson(res, 400, { code: 'FAIL', message: err.message });
        }
      }

      // —— 8. Events ——
      if (method === 'POST' && pathname === '/api/events') {
        const body = await readJsonBody(req);
        const user = getAuthUser(req);
        db.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
          uid('ev'),
          String(body.type || 'page_view').slice(0, 32),
          String(body.path || '/').split('?')[0].slice(0, 120),
          String(body.anonId || 'anon').slice(0, 64),
          user?.id || null,
          String(body.source || '直接访问').slice(0, 48),
          new Date().toISOString()
        );
        return sendJson(res, 200, { ok: true });
      }

      // —— 9. Admin Auth ——
      if (method === 'POST' && pathname === '/api/admin/login') {
        const rl = limiter.check(`admin_login:${ip}`, 8, 15 * 60 * 1000);
        if (!rl.allowed) return sendJson(res, 429, { error: `登录尝试过多，请 ${rl.retryAfterSec} 秒后重试` });

        const body = await readJsonBody(req);
        const username = String(body.username || config.adminUsername).trim();
        const password = String(body.password || '');
        const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
        if (!admin || !verifyPassword(password, admin.password_hash)) {
          return sendJson(res, 401, { error: '管理员账号或口令不正确' });
        }
        const token = signToken({ kind: 'admin', sub: admin.id, role: admin.role }, config.sessionSecret, 12 * 3600);
        const cookie = buildCookie('fry_admin_session', token, { maxAge: 12 * 3600, secure: config.cookieSecure });
        writeAudit(admin.id, 'admin_login', admin.username, { ok: true }, ip);
        return sendJson(res, 200, { admin: { id: admin.id, username: admin.username, role: admin.role } }, { 'Set-Cookie': cookie });
      }

      if (method === 'POST' && pathname === '/api/admin/logout') {
        const cookie = buildCookie('fry_admin_session', '', { maxAge: 0, secure: config.cookieSecure });
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookie });
      }

      if (method === 'GET' && pathname === '/api/admin/me') {
        const admin = getAuthAdmin(req);
        if (!admin) return sendJson(res, 401, { error: '未登录管理后台' });
        return sendJson(res, 200, { admin });
      }

      // —— 10. Protected /api/admin/* Routes ——
      if (pathname.startsWith('/api/admin/')) {
        const admin = getAuthAdmin(req);
        if (!admin) return sendJson(res, 401, { error: '需要管理员登录权限' });

        if (method === 'POST' && pathname === '/api/admin/password') {
          const body = await readJsonBody(req);
          const row = db.prepare('SELECT * FROM admins WHERE id = ?').get(admin.id);
          if (!verifyPassword(body.currentPassword || '', row.password_hash)) return sendJson(res, 400, { error: '原口令不正确' });
          if (String(body.newPassword || '').length < 10) return sendJson(res, 400, { error: '新口令至少需要 10 位字符' });
          db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hashPassword(body.newPassword), admin.id);
          writeAudit(admin.id, 'change_password', admin.username, {}, ip);
          return sendJson(res, 200, { ok: true });
        }

        if (method === 'GET' && pathname === '/api/admin/cms') {
          const posts = db
            .prepare('SELECT * FROM posts ORDER BY sort_order ASC, date DESC, created_at DESC')
            .all()
            .map(rowToPost)
            .map((p) => signPostMedia(p, `admin:${admin.id}`));
          return sendJson(res, 200, {
            schemaVersion: 6,
            updatedAt: new Date().toISOString().slice(0, 10),
            site: getSetting(db, 'site'),
            membershipTiers: getSetting(db, 'membershipTiers', []),
            courseSeries: getSetting(db, 'courseSeries', INITIAL_COURSE_SERIES),
            paymentConfig: getSetting(db, 'paymentConfig', INITIAL_PAYMENT_CONFIG),
            communityConfig: getSetting(db, 'communityConfig', INITIAL_COMMUNITY_CONFIG),
            tools: getSetting(db, 'tools', []),
            assets: getSetting(db, 'assets', []),
            legalDocs: getSetting(db, 'legalDocs'),
            posts,
          });
        }

        if (method === 'PUT' && pathname === '/api/admin/cms') {
          const body = await readJsonBody(req, 25 * 1024 * 1024);
          if (body.site) setSetting(db, 'site', body.site);
          if (Array.isArray(body.membershipTiers)) setSetting(db, 'membershipTiers', body.membershipTiers);
          if (Array.isArray(body.courseSeries)) setSetting(db, 'courseSeries', body.courseSeries);
          if (body.paymentConfig) setSetting(db, 'paymentConfig', body.paymentConfig);
          if (body.communityConfig) setSetting(db, 'communityConfig', body.communityConfig);
          if (Array.isArray(body.tools)) setSetting(db, 'tools', body.tools);
          if (Array.isArray(body.assets)) setSetting(db, 'assets', body.assets);
          if (body.legalDocs) setSetting(db, 'legalDocs', body.legalDocs);
          if (Array.isArray(body.posts)) {
            const incomingIds = new Set(body.posts.map((p) => p.id));
            for (const row of db.prepare('SELECT id FROM posts').all()) {
              if (!incomingIds.has(row.id)) db.prepare('DELETE FROM posts WHERE id = ?').run(row.id);
            }
            body.posts.forEach((p, idx) => upsertPost(db, normalizePostBeforeSave(p), idx));
          }
          writeAudit(admin.id, 'publish_cms', 'site_cms', { postCount: body.posts?.length }, ip);
          return sendJson(res, 200, { ok: true, updatedAt: new Date().toISOString() });
        }

        if (method === 'PUT' && pathname === '/api/admin/site') {
          const body = await readJsonBody(req, 10 * 1024 * 1024);
          if (body.site) setSetting(db, 'site', body.site);
          if (Array.isArray(body.membershipTiers)) setSetting(db, 'membershipTiers', body.membershipTiers);
          if (Array.isArray(body.courseSeries)) setSetting(db, 'courseSeries', body.courseSeries);
          if (body.paymentConfig) setSetting(db, 'paymentConfig', body.paymentConfig);
          if (body.communityConfig) setSetting(db, 'communityConfig', body.communityConfig);
          if (Array.isArray(body.tools)) setSetting(db, 'tools', body.tools);
          if (Array.isArray(body.assets)) setSetting(db, 'assets', body.assets);
          if (body.legalDocs) setSetting(db, 'legalDocs', body.legalDocs);
          writeAudit(admin.id, 'save_site', 'site_settings', { keys: Object.keys(body) }, ip);
          return sendJson(res, 200, { ok: true, updatedAt: new Date().toISOString() });
        }

        if (method === 'POST' && pathname === '/api/admin/posts') {
          const body = await readJsonBody(req, 10 * 1024 * 1024);
          const post = normalizePostBeforeSave({ ...body, id: body.id || uid('post') });
          const minOrder = db.prepare('SELECT MIN(sort_order) as m FROM posts').get()?.m ?? 0;
          upsertPost(db, post, minOrder - 1);
          const saved = signPostMedia(rowToPost(db.prepare('SELECT * FROM posts WHERE id = ?').get(post.id)), `admin:${admin.id}`);
          writeAudit(admin.id, 'create_post', post.id, { title: post.title, status: post.status }, ip);
          return sendJson(res, 200, { ok: true, post: saved });
        }

        const singlePostMatch = pathname.match(/^\/api\/admin\/posts\/([^/]+)$/);
        if (method === 'PUT' && singlePostMatch) {
          const postId = decodeURIComponent(singlePostMatch[1]);
          const body = await readJsonBody(req, 10 * 1024 * 1024);
          const existing = db.prepare('SELECT sort_order FROM posts WHERE id = ?').get(postId);
          const minOrder = db.prepare('SELECT MIN(sort_order) as m FROM posts').get()?.m ?? 0;
          upsertPost(db, normalizePostBeforeSave({ ...body, id: postId }), existing ? existing.sort_order : minOrder - 1);
          const saved = signPostMedia(rowToPost(db.prepare('SELECT * FROM posts WHERE id = ?').get(postId)), `admin:${admin.id}`);
          writeAudit(admin.id, 'update_post', postId, { title: saved.title, status: saved.status }, ip);
          return sendJson(res, 200, { ok: true, post: saved });
        }

        if (method === 'DELETE' && singlePostMatch) {
          const postId = decodeURIComponent(singlePostMatch[1]);
          db.prepare('DELETE FROM posts WHERE id = ?').run(postId);
          writeAudit(admin.id, 'delete_post', postId, {}, ip);
          return sendJson(res, 200, { ok: true });
        }

        // Media library
        if (method === 'GET' && pathname === '/api/admin/media') {
          const rows = db.prepare('SELECT * FROM media_assets ORDER BY created_at DESC').all();
          const items = rows.map((a) => {
            const isPublicImg = a.kind === 'image' && normalizeTier(a.access_tier) === 'free';
            const publicUrl = a.status === 'ready' && isPublicImg ? `/api/media/public/${encodeURIComponent(a.id)}` : '';
            const previewUrl =
              a.status === 'ready'
                ? isPublicImg
                  ? publicUrl
                  : storage.createSignedPlaybackUrl(a, { userId: `admin:${admin.id}`, ttlSec: 1800 }).url
                : '';
            return {
              id: a.id,
              kind: a.kind,
              filename: a.filename,
              mimeType: a.mime_type,
              bytes: a.bytes,
              durationSec: a.duration_sec,
              storageDriver: a.storage_driver,
              accessTier: normalizeTier(a.access_tier),
              posterUrl: a.poster_url || undefined,
              status: a.status,
              createdAt: a.created_at,
              publicUrl,
              previewUrl,
            };
          });
          return sendJson(res, 200, { items, storageDriver: storage.driver });
        }

        if (method === 'POST' && pathname === '/api/admin/media/presign') {
          const body = await readJsonBody(req);
          const kind = body.kind === 'video' ? 'video' : body.kind === 'file' ? 'file' : 'image';
          const mimeType = String(body.mimeType || '').toLowerCase();
          if (!ALLOWED_MEDIA_MIMES.has(mimeType)) return sendJson(res, 400, { error: `不支持的媒体格式：${mimeType}` });
          const assetId = uid(kind === 'video' ? 'vid' : kind === 'file' ? 'pkg' : 'img');
          const filename = String(body.filename || `${assetId}.${kind === 'video' ? 'mp4' : kind === 'file' ? 'zip' : 'jpg'}`);
          const accessTier = normalizeTier(body.accessTier || (kind === 'video' ? 'pro' : 'free'));
          const plan = storage.createUploadPlan({ assetId, kind, filename, mimeType });
          db.prepare(`
            INSERT INTO media_assets (
              id, kind, filename, mime_type, bytes, duration_sec, storage_driver, storage_key,
              access_tier, poster_url, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'uploading', ?)
          `).run(assetId, kind, filename, mimeType, Number(body.bytes || 0), Number(body.durationSec || 0), plan.driver, plan.storageKey, accessTier, String(body.posterUrl || ''), new Date().toISOString());
          writeAudit(admin.id, 'media_presign', assetId, { kind, filename, driver: plan.driver }, ip);
          return sendJson(res, 200, { assetId, ...plan });
        }

        const uploadMatch = pathname.match(/^\/api\/admin\/media\/upload\/([^/]+)$/);
        if (method === 'PUT' && uploadMatch) {
          const assetId = decodeURIComponent(uploadMatch[1]);
          const asset = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
          if (!asset) return sendJson(res, 404, { error: '上传任务不存在' });
          const saved = await storage.saveLocalStream(req, asset.storage_key);
          const isPublicImg = asset.kind === 'image' && normalizeTier(asset.access_tier) === 'free';
          const publicUrl = isPublicImg ? `/api/media/public/${encodeURIComponent(assetId)}` : '';
          db.prepare("UPDATE media_assets SET status = 'ready', bytes = ?, public_url = ? WHERE id = ?").run(saved.bytes, publicUrl, assetId);
          const updated = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
          const preview = isPublicImg ? { url: publicUrl } : storage.createSignedPlaybackUrl(updated, { userId: `admin:${admin.id}`, ttlSec: 1800 });
          writeAudit(admin.id, 'media_uploaded', assetId, { bytes: saved.bytes }, ip);
          return sendJson(res, 200, {
            ok: true,
            asset: { id: updated.id, kind: updated.kind, filename: updated.filename, bytes: updated.bytes, durationSec: updated.duration_sec, accessTier: updated.access_tier, publicUrl, previewUrl: preview.url },
          });
        }

        const completeMatch = pathname.match(/^\/api\/admin\/media\/([^/]+)\/complete$/);
        if (method === 'POST' && completeMatch) {
          const assetId = decodeURIComponent(completeMatch[1]);
          const body = await readJsonBody(req);
          const asset = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
          if (!asset) return sendJson(res, 404, { error: '媒体不存在' });
          const isPublicImg = asset.kind === 'image' && normalizeTier(asset.access_tier) === 'free';
          const publicUrl = isPublicImg ? `/api/media/public/${encodeURIComponent(assetId)}` : '';
          db.prepare("UPDATE media_assets SET status = 'ready', bytes = COALESCE(?, bytes), duration_sec = COALESCE(?, duration_sec), public_url = ? WHERE id = ?").run(
            body.bytes ?? null,
            body.durationSec ?? null,
            publicUrl,
            assetId
          );
          const updated = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
          const preview = isPublicImg ? { url: publicUrl } : storage.createSignedPlaybackUrl(updated, { userId: `admin:${admin.id}`, ttlSec: 1800 });
          return sendJson(res, 200, { ok: true, asset: { ...updated, publicUrl, previewUrl: preview.url } });
        }

        const delMediaMatch = pathname.match(/^\/api\/admin\/media\/([^/]+)$/);
        if (method === 'DELETE' && delMediaMatch) {
          const assetId = decodeURIComponent(delMediaMatch[1]);
          const asset = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
          if (asset) {
            if (asset.storage_driver === 'local') storage.deleteLocalAsset(asset.storage_key);
            db.prepare('DELETE FROM media_assets WHERE id = ?').run(assetId);
            writeAudit(admin.id, 'media_delete', assetId, { filename: asset.filename }, ip);
          }
          return sendJson(res, 200, { ok: true });
        }

        // Metrics
        if (method === 'GET' && pathname === '/api/admin/metrics') {
          const now = new Date();
          const defaultFrom = new Date(now.getTime() - 29 * 86400 * 1000).toISOString();
          const from = parsed.searchParams.get('from') || defaultFrom;
          const to = parsed.searchParams.get('to') || now.toISOString();
          const span = new Date(to).getTime() - new Date(from).getTime();
          const prevFrom = new Date(new Date(from).getTime() - span - 1).toISOString();
          const prevTo = new Date(new Date(from).getTime() - 1).toISOString();
          return sendJson(res, 200, { cur: computeMetrics(from, to), prev: computeMetrics(prevFrom, prevTo) });
        }

        // Members
        if (method === 'GET' && pathname === '/api/admin/members') {
          const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
          const paidByUser = db.prepare("SELECT user_id, SUM(amount_cents) as total FROM orders WHERE status = 'paid' GROUP BY user_id").all();
          const accessByUser = db.prepare('SELECT user_id, COUNT(*) as cnt, MAX(created_at) as last_at FROM content_access_logs GROUP BY user_id').all();
          const sesByUser = db.prepare('SELECT user_id, COUNT(*) as cnt FROM user_sessions WHERE revoked_at IS NULL GROUP BY user_id').all();
          const spentMap = new Map(paidByUser.map((r) => [r.user_id, Math.round((r.total || 0) / 100)]));
          const accMap = new Map(accessByUser.map((r) => [r.user_id, { count: r.cnt, lastAt: r.last_at }]));
          const sesMap = new Map(sesByUser.map((r) => [r.user_id, r.cnt]));
          return sendJson(res, 200, {
            members: users.map((u) => {
              const eff = computeEffectiveUser(u);
              const acc = accMap.get(u.id) || { count: 0, lastAt: null };
              return { ...eff, spent: spentMap.get(u.id) || 0, unlockCount: acc.count, lastAccessAt: acc.lastAt, activeSessions: sesMap.get(u.id) || 0 };
            }),
          });
        }

        const grantMatch = pathname.match(/^\/api\/admin\/members\/([^/]+)\/grant$/);
        if (method === 'POST' && grantMatch) {
          const userId = decodeURIComponent(grantMatch[1]);
          const body = await readJsonBody(req);
          const planId = normalizeTier(body.planId);
          const tiers = getSetting(db, 'membershipTiers', []);
          const tier = tiers.find((t) => normalizeTier(t.id) === planId);
          if (!tier) return sendJson(res, 400, { error: '无效档位' });
          const amountCents = body.amount != null ? Math.round(Number(body.amount) * 100) : parsePriceYuan(tier.price);
          const billingType = body.billingType || tier.billingType || 'yearly';
          const orderId = `FRY${Date.now().toString().slice(-8)}ADM`;
          const now = new Date().toISOString();
          db.prepare(`
            INSERT INTO orders (id, user_id, plan_id, plan_name, billing_type, amount_cents, status, channel, agreed_terms_at, agreed_ip, created_at, paid_at)
            VALUES (?, ?, ?, ?, ?, ?, 'paid', 'admin_grant', ?, ?, ?, ?)
          `).run(orderId, userId, planId, tier.name, billingType, amountCents, now, ip, now, now);
          const user = grantUserMembership(userId, planId, billingType);
          writeAudit(admin.id, 'grant_member', userId, { planId, billingType, orderId }, ip);
          return sendJson(res, 200, { ok: true, user });
        }

        const revokeMatch = pathname.match(/^\/api\/admin\/members\/([^/]+)\/revoke$/);
        if (method === 'POST' && revokeMatch) {
          const userId = decodeURIComponent(revokeMatch[1]);
          db.prepare("UPDATE users SET tier = 'free', tier_expires_at = NULL, is_lifetime = 0 WHERE id = ?").run(userId);
          writeAudit(admin.id, 'revoke_member', userId, {}, ip);
          return sendJson(res, 200, { ok: true });
        }

        const freezeMatch = pathname.match(/^\/api\/admin\/members\/([^/]+)\/freeze$/);
        if (method === 'POST' && freezeMatch) {
          const userId = decodeURIComponent(freezeMatch[1]);
          const body = await readJsonBody(req);
          const freeze = body.freeze ? 1 : 0;
          const reason = String(body.reason || (freeze ? '异常扒取/违约风控冻结' : ''));
          db.prepare('UPDATE users SET is_frozen = ?, freeze_reason = ? WHERE id = ?').run(freeze, reason, userId);
          if (freeze) db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(new Date().toISOString(), userId);
          writeAudit(admin.id, freeze ? 'freeze_member' : 'unfreeze_member', userId, { reason }, ip);
          return sendJson(res, 200, { ok: true });
        }

        const resetPwMatch = pathname.match(/^\/api\/admin\/members\/([^/]+)\/reset-password$/);
        if (method === 'POST' && resetPwMatch) {
          const userId = decodeURIComponent(resetPwMatch[1]);
          const body = await readJsonBody(req);
          const tempPassword = String(body.newPassword || '').trim() || randomTempPassword();
          if (tempPassword.length < 8) return sendJson(res, 400, { error: '新密码至少 8 位' });
          const now = new Date().toISOString();
          db.prepare('UPDATE users SET password_hash = ?, password_updated_at = ? WHERE id = ?').run(hashPassword(tempPassword), now, userId);
          db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(now, userId);
          writeAudit(admin.id, 'reset_member_password', userId, {}, ip);
          return sendJson(res, 200, { ok: true, tempPassword });
        }

        const kickSesMatch = pathname.match(/^\/api\/admin\/members\/([^/]+)\/kick-sessions$/);
        if (method === 'POST' && kickSesMatch) {
          const userId = decodeURIComponent(kickSesMatch[1]);
          db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(new Date().toISOString(), userId);
          writeAudit(admin.id, 'kick_member_sessions', userId, {}, ip);
          return sendJson(res, 200, { ok: true });
        }

        const markCommMatch = pathname.match(/^\/api\/admin\/members\/([^/]+)\/mark-community$/);
        if (method === 'POST' && markCommMatch) {
          const userId = decodeURIComponent(markCommMatch[1]);
          const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
          if (!userRow) return sendJson(res, 404, { error: '用户不存在' });
          const user = computeEffectiveUser(userRow);
          db.prepare('UPDATE users SET community_joined_at = ? WHERE id = ?').run(new Date().toISOString(), userId);
          const latestOrder = findActivePaidOrder(userId);
          recordConsumption({ user, order: latestOrder, resourceType: 'community', resourceId: 'community:admin_verified', resourceTitle: '管理员核销已加入专属社群', req });
          writeAudit(admin.id, 'mark_community_joined', userId, { orderId: latestOrder?.id || '' }, ip);
          return sendJson(res, 200, { ok: true });
        }

        // Redeem Codes Management
        if (method === 'GET' && pathname === '/api/admin/redeem-codes') {
          const codes = db
            .prepare('SELECT r.*, u.nickname as used_nickname, u.phone as used_phone FROM redeem_codes r LEFT JOIN users u ON u.id = r.used_by_user_id ORDER BY r.created_at DESC LIMIT 300')
            .all();
          return sendJson(res, 200, { codes });
        }

        if (method === 'POST' && pathname === '/api/admin/redeem-codes') {
          const body = await readJsonBody(req);
          const planId = normalizeTier(body.planId || 'starter');
          if (planId === 'free') return sendJson(res, 400, { error: '请选择有效付费档位' });
          const billingType = body.billingType || (planId === 'pro' ? '3year' : 'yearly');
          const count = Math.max(1, Math.min(100, Number(body.count || 1)));
          const channelTag = String(body.channelTag || '私域').trim().slice(0, 24);
          const batchNote = String(body.batchNote || '').trim().slice(0, 80);
          const expiresDays = Number(body.expiresDays || 0);
          const expiresAt = expiresDays > 0 ? new Date(Date.now() + expiresDays * 86400 * 1000).toISOString() : null;
          const now = new Date().toISOString();
          const prefix = planId === 'vip' ? 'VIP' : planId === 'pro' ? 'PRO' : 'STR';
          const created = [];
          const stmt = db.prepare(
            'INSERT INTO redeem_codes (id, code, plan_id, billing_type, channel_tag, batch_note, status, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
          );
          for (let i = 0; i < count; i++) {
            const id = uid('rdm');
            const code = `FRY-${prefix}-${randomCodePart(4)}-${randomCodePart(4)}`;
            stmt.run(id, code, planId, billingType, channelTag, batchNote, 'unused', expiresAt, now);
            created.push({ id, code, plan_id: planId, billing_type: billingType, channel_tag: channelTag, batch_note: batchNote, status: 'unused', expires_at: expiresAt, created_at: now });
          }
          writeAudit(admin.id, 'create_redeem_codes', planId, { count, channelTag }, ip);
          return sendJson(res, 200, { ok: true, codes: created });
        }

        const voidCodeMatch = pathname.match(/^\/api\/admin\/redeem-codes\/([^/]+)\/void$/);
        if (method === 'POST' && voidCodeMatch) {
          const codeId = decodeURIComponent(voidCodeMatch[1]);
          db.prepare("UPDATE redeem_codes SET status = 'void' WHERE id = ? AND status = 'unused'").run(codeId);
          writeAudit(admin.id, 'void_redeem_code', codeId, {}, ip);
          return sendJson(res, 200, { ok: true });
        }

        // Licenses Management
        if (method === 'GET' && pathname === '/api/admin/licenses') {
          const rows = db
            .prepare('SELECT l.*, u.nickname as user_nickname, u.phone as user_phone FROM tool_licenses l LEFT JOIN users u ON u.id = l.user_id ORDER BY l.created_at DESC LIMIT 200')
            .all();
          const licenses = rows.map((l) => ({
            ...l,
            devices: db.prepare('SELECT id, machine_id, device_name, first_seen_at, last_seen_at FROM tool_license_devices WHERE license_id = ? AND revoked_at IS NULL').all(l.id),
          }));
          return sendJson(res, 200, { licenses });
        }

        const unbindLicMatch = pathname.match(/^\/api\/admin\/licenses\/([^/]+)\/unbind$/);
        if (method === 'POST' && unbindLicMatch) {
          const licId = decodeURIComponent(unbindLicMatch[1]);
          const body = await readJsonBody(req);
          const now = new Date().toISOString();
          if (body.machineId) {
            db.prepare('UPDATE tool_license_devices SET revoked_at = ? WHERE license_id = ? AND machine_id = ? AND revoked_at IS NULL').run(now, licId, String(body.machineId));
          } else {
            db.prepare('UPDATE tool_license_devices SET revoked_at = ? WHERE license_id = ? AND revoked_at IS NULL').run(now, licId);
          }
          writeAudit(admin.id, 'unbind_license_device', licId, { machineId: body.machineId || 'ALL' }, ip);
          return sendJson(res, 200, { ok: true });
        }

        const statusLicMatch = pathname.match(/^\/api\/admin\/licenses\/([^/]+)\/status$/);
        if (method === 'POST' && statusLicMatch) {
          const licId = decodeURIComponent(statusLicMatch[1]);
          const body = await readJsonBody(req);
          const nextStatus = body.status === 'revoked' ? 'revoked' : 'active';
          db.prepare('UPDATE tool_licenses SET status = ? WHERE id = ?').run(nextStatus, licId);
          writeAudit(admin.id, 'update_license_status', licId, { status: nextStatus }, ip);
          return sendJson(res, 200, { ok: true });
        }

        // Orders
        if (method === 'GET' && pathname === '/api/admin/orders') {
          const rows = db
            .prepare('SELECT o.*, u.nickname as user_nickname, u.phone as user_phone FROM orders o LEFT JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC')
            .all();
          const orders = rows.map((o) => {
            const logs = db
              .prepare('SELECT resource_type, resource_id, resource_title, ip, created_at FROM content_access_logs WHERE order_id = ? ORDER BY created_at DESC LIMIT 20')
              .all(o.id);
            return {
              id: o.id,
              userId: o.user_id,
              userNickname: o.user_nickname || '—',
              userPhone: o.user_phone || '',
              planId: normalizeTier(o.plan_id),
              planName: o.plan_name,
              billingType: o.billing_type,
              amount: Math.round(o.amount_cents / 100),
              discountAmount: Math.round(Number(o.discount_cents || 0) / 100),
              paymentNote: o.payment_note || '',
              status: o.status,
              channel: o.channel,
              agreedTermsAt: o.agreed_terms_at,
              agreedIp: o.agreed_ip,
              consumedAt: o.consumed_at || undefined,
              consumptionCount: o.consumption_count || 0,
              refundStatus: computeOrderRefundStatus(o, config.risk.refundWindowDays),
              accessLogs: logs,
              createdAt: o.created_at,
              paidAt: o.paid_at || undefined,
              refundedAt: o.refunded_at || undefined,
            };
          });
          return sendJson(res, 200, { orders });
        }

        const confirmOrderMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/confirm$/);
        if (method === 'POST' && confirmOrderMatch) {
          const orderId = decodeURIComponent(confirmOrderMatch[1]);
          const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
          if (!order) return sendJson(res, 404, { error: '订单不存在' });
          if (order.status === 'paid') return sendJson(res, 200, { ok: true });
          const now = new Date().toISOString();
          db.prepare("UPDATE orders SET status = 'paid', paid_at = ? WHERE id = ?").run(now, orderId);
          grantUserMembership(order.user_id, order.plan_id, order.billing_type);
          db.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
            uid('ev'),
            'paid',
            '/pricing',
            'admin',
            order.user_id,
            '后台核销',
            now
          );
          writeAudit(admin.id, 'confirm_order', orderId, { amountCents: order.amount_cents }, ip);
          return sendJson(res, 200, { ok: true });
        }

        const refundOrderMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/refund$/);
        if (method === 'POST' && refundOrderMatch) {
          const orderId = decodeURIComponent(refundOrderMatch[1]);
          const body = await readJsonBody(req);
          const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
          if (!order) return sendJson(res, 404, { error: '订单不存在' });
          const refundCheck = computeOrderRefundStatus(order, config.risk.refundWindowDays);
          if (!refundCheck.eligible && !body.force) {
            return sendJson(res, 409, {
              code: 'CONSUMED_ORDER_BLOCKED',
              error: `防白嫖拦截：${refundCheck.reason}。如确需人工特批退款，请勾选强制特批。`,
              refundStatus: refundCheck,
            });
          }
          const now = new Date().toISOString();
          db.prepare("UPDATE orders SET status = 'refunded', refunded_at = ?, refund_reason = ? WHERE id = ?").run(
            now,
            String(body.reason || (body.force ? '管理员特批退款' : '未消费全额退款')),
            orderId
          );
          db.prepare("UPDATE users SET tier = 'free', tier_expires_at = NULL, is_lifetime = 0 WHERE id = ?").run(order.user_id);
          writeAudit(admin.id, 'refund_order', orderId, { force: Boolean(body.force), consumedAt: order.consumed_at }, ip);
          return sendJson(res, 200, { ok: true });
        }

        // Security
        if (method === 'GET' && pathname === '/api/admin/security') {
          const alerts = db.prepare('SELECT * FROM risk_alerts ORDER BY created_at DESC LIMIT 100').all();
          const accessLogs = db
            .prepare('SELECT l.*, u.nickname, u.phone FROM content_access_logs l LEFT JOIN users u ON u.id = l.user_id ORDER BY l.created_at DESC LIMIT 150')
            .all();
          const auditLogs = db.prepare('SELECT * FROM audit_logs ORDER BY ts DESC LIMIT 100').all();
          return sendJson(res, 200, { alerts, accessLogs, auditLogs, riskLimits: config.risk });
        }

        const resolveAlertMatch = pathname.match(/^\/api\/admin\/security\/alerts\/([^/]+)\/resolve$/);
        if (method === 'POST' && resolveAlertMatch) {
          db.prepare('UPDATE risk_alerts SET resolved = 1 WHERE id = ?').run(decodeURIComponent(resolveAlertMatch[1]));
          return sendJson(res, 200, { ok: true });
        }

        return sendJson(res, 404, { error: '未找到后台接口' });
      }

      return sendJson(res, 404, { error: '未找到接口' });
    } catch (err) {
      const status = err?.status || 500;
      console.error(`[API ERROR] ${method} ${pathname}:`, err);
      return sendJson(res, status, { error: err?.message || '服务端异常' });
    }
  }

  const server = http.createServer((req, res) => {
    handleRequest(req, res).catch((err) => {
      console.error('[UNHANDLED]', err);
      if (!res.headersSent) sendJson(res, 500, { error: '服务端内部错误' });
    });
  });

  return { server, db, config };
}
