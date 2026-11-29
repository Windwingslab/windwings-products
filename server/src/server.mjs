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
import { seedIfEmpty } from './seed.mjs';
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

const ALLOWED_MEDIA_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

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

  function getAuthUser(req) {
    const cookies = parseCookies(req);
    const token = cookies.fry_user_session;
    const payload = verifyToken(token, config.sessionSecret);
    if (!payload || payload.kind !== 'user') return null;
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    return computeEffectiveUser(row);
  }

  function getAuthAdmin(req) {
    const cookies = parseCookies(req);
    const token = cookies.fry_admin_session;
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
    let nextTier = TIER_RANK[tier] >= TIER_RANK[current.tier] ? tier : current.tier;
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
      db.prepare(
        'UPDATE orders SET consumed_at = COALESCE(consumed_at, ?), consumption_count = consumption_count + 1 WHERE id = ?'
      ).run(now, order.id);
    }
  }

  function checkAntiScrapeLimit(user, resourceId, req) {
    const already = db
      .prepare('SELECT id FROM content_access_logs WHERE user_id = ? AND resource_id = ? LIMIT 1')
      .get(user.id, resourceId);
    if (already) return { ok: true, alreadyUnlocked: true };

    const hourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
    const dayAgo = new Date(Date.now() - 86400 * 1000).toISOString();
    const hourCount = db
      .prepare('SELECT COUNT(DISTINCT resource_id) as c FROM content_access_logs WHERE user_id = ? AND created_at >= ?')
      .get(user.id, hourAgo).c;
    const dayCount = db
      .prepare('SELECT COUNT(DISTINCT resource_id) as c FROM content_access_logs WHERE user_id = ? AND created_at >= ?')
      .get(user.id, dayAgo).c;

    if (hourCount >= config.risk.maxUnlocksPerHour || dayCount >= config.risk.maxUnlocksPerDay) {
      const ip = getClientIp(req);
      db.prepare(
        'INSERT INTO risk_alerts (id, user_id, phone, alert_type, detail, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(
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
        return b;
      });
    }
    return out;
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
      const dayViews = views.filter((e) => e.ts.slice(0, 10) === key);
      daily.push({
        date: key,
        pv: dayViews.length,
        uv: new Set(dayViews.map(visitorId)).size,
        paid: paidOrders.filter((o) => o.paid_at?.slice(0, 10) === key).length,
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
          riskLimits: config.risk,
        });
      }

      // —— 2. Public CMS (Strictly Sanitized — Zero Paid Leakage) ——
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
          schemaVersion: 5,
          updatedAt: new Date().toISOString().slice(0, 10),
          site: getSetting(db, 'site'),
          membershipTiers: getSetting(db, 'membershipTiers', []),
          tools: getSetting(db, 'tools', []),
          assets: getSetting(db, 'assets', []),
          legalDocs: getSetting(db, 'legalDocs'),
          posts,
        });
      }

      // —— 3. User Auth (SMS OTP + HttpOnly Cookie) ——
      if (method === 'POST' && pathname === '/api/auth/send-code') {
        const body = await readJsonBody(req);
        const phone = String(body.phone || '').trim();
        if (!/^1\d{10}$/.test(phone)) return sendJson(res, 400, { error: '请输入有效的 11 位手机号' });
        const rl = limiter.check(`sms:${phone}`, 5, 3600 * 1000);
        if (!rl.allowed) return sendJson(res, 429, { error: `验证码请求过于频繁，请 ${rl.retryAfterSec} 秒后再试` });

        const code = config.smsDriver === 'console' && config.nodeEnv !== 'production'
          ? String(Math.floor(100000 + Math.random() * 900000))
          : String(Math.floor(100000 + Math.random() * 900000));
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
        db.prepare('INSERT INTO sms_codes (id, phone, code, expires_at, ip, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
          uid('sms'),
          phone,
          code,
          expiresAt,
          ip,
          new Date().toISOString()
        );
        if (config.smsDriver === 'console') {
          console.log(`[SMS-DEV] phone=${phone} code=${code}`);
        }
        return sendJson(res, 200, {
          ok: true,
          expiresInSec: 300,
          devCode: config.smsDriver === 'console' && config.nodeEnv !== 'production' ? code : undefined,
        });
      }

      if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJsonBody(req);
        const phone = String(body.phone || '').trim();
        const code = String(body.code || '').trim();
        const nickname = String(body.nickname || '').trim().slice(0, 20);
        const source = String(body.source || '直接访问').slice(0, 40);
        if (!/^1\d{10}$/.test(phone)) return sendJson(res, 400, { error: '请输入有效的 11 位手机号' });
        if (!body.agreeTerms) return sendJson(res, 400, { error: '请先同意用户服务协议与隐私政策' });

        const sms = db
          .prepare('SELECT * FROM sms_codes WHERE phone = ? AND code = ? AND used = 0 ORDER BY created_at DESC LIMIT 1')
          .get(phone, code);
        if (!sms || new Date(sms.expires_at) < new Date()) {
          return sendJson(res, 401, { error: '验证码无效或已过期' });
        }
        db.prepare('UPDATE sms_codes SET used = 1 WHERE id = ?').run(sms.id);

        const now = new Date().toISOString();
        let row = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
        let isNew = false;
        if (!row) {
          isNew = true;
          const userId = uid('u');
          db.prepare(
            'INSERT INTO users (id, phone, nickname, source, tier, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
          ).run(userId, phone, nickname || `创作者${phone.slice(-4)}`, source, 'free', now, now);
          row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
          db.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
            uid('ev'),
            'register',
            '/login',
            String(body.anonId || userId),
            userId,
            source,
            now
          );
        } else {
          db.prepare('UPDATE users SET last_login_at = ?, nickname = COALESCE(NULLIF(?, ""), nickname) WHERE id = ?').run(
            now,
            nickname,
            row.id
          );
          row = db.prepare('SELECT * FROM users WHERE id = ?').get(row.id);
        }

        const user = computeEffectiveUser(row);
        if (user.isFrozen) return sendJson(res, 403, { error: `账号已被风控冻结：${user.freezeReason || '请联系客服核实'}` });

        const token = signToken({ kind: 'user', sub: user.id }, config.sessionSecret, 86400 * 30);
        const cookie = buildCookie('fry_user_session', token, { maxAge: 86400 * 30, secure: config.cookieSecure });
        return sendJson(res, 200, { user, isNew }, { 'Set-Cookie': cookie });
      }

      if (method === 'POST' && pathname === '/api/auth/logout') {
        const cookie = buildCookie('fry_user_session', '', { maxAge: 0, secure: config.cookieSecure });
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookie });
      }

      if (method === 'GET' && pathname === '/api/auth/me') {
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 200, { user: null, orders: [], licenses: [] });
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
            status: o.status,
            channel: o.channel,
            consumedAt: o.consumed_at || undefined,
            consumptionCount: o.consumption_count || 0,
            refundStatus: computeOrderRefundStatus(o, config.risk.refundWindowDays),
            createdAt: o.created_at,
            paidAt: o.paid_at || undefined,
          }));
        const licenses = db.prepare('SELECT * FROM tool_licenses WHERE user_id = ? ORDER BY created_at DESC').all(user.id);
        return sendJson(res, 200, { user, orders, licenses });
      }

      // —— 4. Protected Content Unlock & Anti-Freeload Consumption Gate ——
      const postStatusMatch = pathname.match(/^\/api\/posts\/([^/]+)\/status$/);
      if (method === 'GET' && postStatusMatch) {
        const postId = decodeURIComponent(postStatusMatch[1]);
        const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
        if (!row) return sendJson(res, 404, { error: '内容不存在' });
        const post = rowToPost(row);
        if (post.accessTier === 'free') {
          return sendJson(res, 200, { canRead: true, needsConsumptionConfirm: false, alreadyUnlocked: true });
        }
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 200, { canRead: false, reason: 'LOGIN_REQUIRED', requiredTier: post.accessTier });
        if (user.isFrozen) return sendJson(res, 200, { canRead: false, reason: 'ACCOUNT_FROZEN', message: user.freezeReason });
        if (!userMeetsTier(user, post.accessTier)) {
          return sendJson(res, 200, { canRead: false, reason: 'TIER_REQUIRED', requiredTier: post.accessTier });
        }
        const already = Boolean(
          db.prepare('SELECT id FROM content_access_logs WHERE user_id = ? AND resource_id = ? LIMIT 1').get(user.id, postId)
        );
        const latestOrder = findActivePaidOrder(user.id);
        const needsConsumptionConfirm = Boolean(!already && latestOrder && !latestOrder.consumed_at);
        return sendJson(res, 200, {
          canRead: true,
          alreadyUnlocked: already,
          needsConsumptionConfirm,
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
          return sendJson(res, 200, { post: signPostMedia(post, 'public'), watermark: '' });
        }

        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录后解锁付费内容', code: 'LOGIN_REQUIRED' });
        if (user.isFrozen) {
          return sendJson(res, 403, { error: `账号已触发安全风控冻结：${user.freezeReason || '请联系客服'}`, code: 'ACCOUNT_FROZEN' });
        }
        if (!userMeetsTier(user, post.accessTier)) {
          return sendJson(res, 403, { error: '当前会员等级不足，请升级后查看', code: 'TIER_REQUIRED', requiredTier: post.accessTier });
        }

        const rate = checkAntiScrapeLimit(user, postId, req);
        if (!rate.ok) {
          return sendJson(res, 429, {
            error: '检测到异常高频解锁行为，系统已临时拦截并记录风控告警。如为本人正常学习请联系客服。',
            code: 'RATE_LIMITED',
          });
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

        recordConsumption({
          user,
          order: latestOrder,
          resourceType: 'post',
          resourceId: post.id,
          resourceTitle: post.title,
          req,
        });

        const unlocked = signPostMedia(post, user.id);
        return sendJson(res, 200, {
          post: { ...unlocked, locked: false },
          watermark: `${maskPhone(user.phone)} · ID:${user.id.slice(-6)} · 风人院正版`,
          ticketExpiresInSec: config.risk.videoTicketTtlSec,
        });
      }

      const trackCopyMatch = pathname.match(/^\/api\/posts\/([^/]+)\/track-copy$/);
      if (method === 'POST' && trackCopyMatch) {
        const postId = decodeURIComponent(trackCopyMatch[1]);
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '未登录' });
        const row = db.prepare('SELECT title FROM posts WHERE id = ?').get(postId);
        const latestOrder = findActivePaidOrder(user.id);
        recordConsumption({
          user,
          order: latestOrder,
          resourceType: 'prompt',
          resourceId: `${postId}:prompt`,
          resourceTitle: row?.title || postId,
          req,
        });
        return sendJson(res, 200, { ok: true });
      }

      // —— 5. Tool License Claim (Anti-Freeload Tracked) ——
      const toolClaimMatch = pathname.match(/^\/api\/tools\/([^/]+)\/claim$/);
      if (method === 'POST' && toolClaimMatch) {
        const toolId = decodeURIComponent(toolClaimMatch[1]);
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录' });
        if (user.isFrozen) return sendJson(res, 403, { error: '账号已被冻结' });
        const tools = getSetting(db, 'tools', []);
        const tool = tools.find((t) => t.id === toolId);
        if (!tool) return sendJson(res, 404, { error: '工具不存在' });
        if (!userMeetsTier(user, tool.unlockTier)) {
          return sendJson(res, 403, { error: '当前会员档位暂未解锁该工具', code: 'TIER_REQUIRED' });
        }

        const existing = db.prepare('SELECT * FROM tool_licenses WHERE user_id = ? AND tool_id = ?').get(user.id, toolId);
        if (existing) return sendJson(res, 200, { license: existing });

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
        const now = new Date().toISOString();
        const licId = uid('lic');
        db.prepare(
          'INSERT INTO tool_licenses (id, user_id, tool_id, tool_name, license_key, status, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(licId, user.id, toolId, tool.shortTitle || tool.name, licenseKey, 'active', now, user.tierExpiresAt || null);

        recordConsumption({
          user,
          order: latestOrder,
          resourceType: 'tool_license',
          resourceId: `tool:${toolId}`,
          resourceTitle: tool.shortTitle || tool.name,
          req,
        });

        const license = db.prepare('SELECT * FROM tool_licenses WHERE id = ?').get(licId);
        return sendJson(res, 200, { license });
      }

      // —— 6. Protected Media Ticket & Anti-Hotlink Stream ——
      const ticketMatch = pathname.match(/^\/api\/media\/([^/]+)\/ticket$/);
      if (method === 'POST' && ticketMatch) {
        const assetId = decodeURIComponent(ticketMatch[1]);
        const asset = db.prepare('SELECT * FROM media_assets WHERE id = ? AND status = ?').get(assetId, 'ready');
        if (!asset) return sendJson(res, 404, { error: '媒体资源不存在' });

        const admin = getAuthAdmin(req);
        if (admin) {
          const ticket = storage.createSignedPlaybackUrl(asset, { userId: `admin:${admin.id}` });
          return sendJson(res, 200, ticket);
        }

        if (normalizeTier(asset.access_tier) === 'free') {
          const ticket = storage.createSignedPlaybackUrl(asset, { userId: 'public' });
          return sendJson(res, 200, ticket);
        }

        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录' });
        if (!userMeetsTier(user, asset.access_tier)) return sendJson(res, 403, { error: '会员权限不足' });

        const latestOrder = findActivePaidOrder(user.id);
        recordConsumption({
          user,
          order: latestOrder,
          resourceType: asset.kind === 'video' ? 'video' : 'asset',
          resourceId: `media:${asset.id}`,
          resourceTitle: asset.filename,
          req,
        });
        const ticket = storage.createSignedPlaybackUrl(asset, { userId: user.id });
        return sendJson(res, 200, ticket);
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

      // —— 7. Orders & WeChat Pay / WeCom Checkout ——
      if (method === 'POST' && pathname === '/api/orders') {
        const user = getAuthUser(req);
        if (!user) return sendJson(res, 401, { error: '请先登录后下单' });
        const body = await readJsonBody(req);
        if (!body.agreedTerms) {
          return sendJson(res, 400, { error: '下单前必须勾选同意《虚拟商品防白嫖与退款规则》' });
        }
        const planId = normalizeTier(body.planId);
        const tiers = getSetting(db, 'membershipTiers', []);
        const tier = tiers.find((t) => normalizeTier(t.id) === planId);
        if (!tier) return sendJson(res, 400, { error: '无效的会员档位' });

        const amountCents = parsePriceYuan(tier.price);
        const originalCents = parsePriceYuan(tier.originalPrice);
        if (amountCents <= 0) return sendJson(res, 400, { error: '方案价格配置异常' });

        const orderId = `FRY${Date.now().toString().slice(-8)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
        const now = new Date().toISOString();
        const checkout = await payments.createCheckoutPayload({
          orderId,
          description: `风人院-${tier.name}`,
          amountCents,
        });

        db.prepare(`
          INSERT INTO orders (
            id, user_id, plan_id, plan_name, billing_type, amount_cents, original_amount_cents,
            status, channel, agreed_terms_at, agreed_ip, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          orderId,
          user.id,
          planId,
          tier.name,
          tier.billingType || 'yearly',
          amountCents,
          originalCents,
          'pending',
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
            planId,
            planName: tier.name,
            amount: Math.round(amountCents / 100),
            status: 'pending',
            channel: checkout.channel,
            createdAt: now,
          },
          checkout,
        });
      }

      // 微信支付 v3 异步回调（幂等入账 + 自动开通会员）
      if (method === 'POST' && pathname === '/api/payments/wechat/notify') {
        const body = await readJsonBody(req);
        try {
          const tx = payments.decryptWebhook(body);
          if (tx.trade_state === 'SUCCESS' && tx.out_trade_no) {
            const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(tx.out_trade_no);
            if (order && order.status === 'pending' && Number(tx.amount?.total) === order.amount_cents) {
              const now = new Date().toISOString();
              db.prepare("UPDATE orders SET status = 'paid', paid_at = ?, provider_txn_id = ? WHERE id = ?").run(
                now,
                tx.transaction_id || '',
                order.id
              );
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

      // —— 8. Public Analytics Event Ingestion ——
      if (method === 'POST' && pathname === '/api/events') {
        const body = await readJsonBody(req);
        const type = String(body.type || 'page_view').slice(0, 32);
        const eventPath = String(body.path || '/').split('?')[0].slice(0, 120);
        const anonId = String(body.anonId || 'anon').slice(0, 64);
        const source = String(body.source || '直接访问').slice(0, 48);
        const user = getAuthUser(req);
        db.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
          uid('ev'),
          type,
          eventPath,
          anonId,
          user?.id || null,
          source,
          new Date().toISOString()
        );
        return sendJson(res, 200, { ok: true });
      }

      // —— 9. Admin Authentication ——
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

      // —— 10. All Other /api/admin/* Routes Require Admin Auth ——
      if (pathname.startsWith('/api/admin/')) {
        const admin = getAuthAdmin(req);
        if (!admin) return sendJson(res, 401, { error: '需要管理员登录权限' });

        if (method === 'POST' && pathname === '/api/admin/password') {
          const body = await readJsonBody(req);
          const row = db.prepare('SELECT * FROM admins WHERE id = ?').get(admin.id);
          if (!verifyPassword(body.currentPassword || '', row.password_hash)) {
            return sendJson(res, 400, { error: '原口令不正确' });
          }
          if (String(body.newPassword || '').length < 10) {
            return sendJson(res, 400, { error: '新口令至少需要 10 位字符' });
          }
          db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hashPassword(body.newPassword), admin.id);
          writeAudit(admin.id, 'change_password', admin.username, {}, ip);
          return sendJson(res, 200, { ok: true });
        }

        // Full unsanitized CMS for editing
        if (method === 'GET' && pathname === '/api/admin/cms') {
          const posts = db
            .prepare('SELECT * FROM posts ORDER BY sort_order ASC, date DESC, created_at DESC')
            .all()
            .map(rowToPost)
            .map((p) => signPostMedia(p, `admin:${admin.id}`));
          return sendJson(res, 200, {
            schemaVersion: 5,
            updatedAt: new Date().toISOString().slice(0, 10),
            site: getSetting(db, 'site'),
            membershipTiers: getSetting(db, 'membershipTiers', []),
            tools: getSetting(db, 'tools', []),
            assets: getSetting(db, 'assets', []),
            legalDocs: getSetting(db, 'legalDocs'),
            posts,
          });
        }

        // Bulk save CMS (site, tiers, tools, assets, legalDocs, posts)
        if (method === 'PUT' && pathname === '/api/admin/cms') {
          const body = await readJsonBody(req, 25 * 1024 * 1024);
          if (body.site) setSetting(db, 'site', body.site);
          if (Array.isArray(body.membershipTiers)) setSetting(db, 'membershipTiers', body.membershipTiers);
          if (Array.isArray(body.tools)) setSetting(db, 'tools', body.tools);
          if (Array.isArray(body.assets)) setSetting(db, 'assets', body.assets);
          if (body.legalDocs) setSetting(db, 'legalDocs', body.legalDocs);
          if (Array.isArray(body.posts)) {
            const incomingIds = new Set(body.posts.map((p) => p.id));
            const existing = db.prepare('SELECT id FROM posts').all();
            for (const row of existing) {
              if (!incomingIds.has(row.id)) db.prepare('DELETE FROM posts WHERE id = ?').run(row.id);
            }
            body.posts.forEach((p, idx) => upsertPost(db, p, idx));
          }
          writeAudit(admin.id, 'publish_cms', 'site_cms', { postCount: body.posts?.length }, ip);
          return sendJson(res, 200, { ok: true, updatedAt: new Date().toISOString() });
        }

        // Single-section site/catalog save (faster & safer than full overwrite)
        if (method === 'PUT' && pathname === '/api/admin/site') {
          const body = await readJsonBody(req, 10 * 1024 * 1024);
          if (body.site) setSetting(db, 'site', body.site);
          if (Array.isArray(body.membershipTiers)) setSetting(db, 'membershipTiers', body.membershipTiers);
          if (Array.isArray(body.tools)) setSetting(db, 'tools', body.tools);
          if (Array.isArray(body.assets)) setSetting(db, 'assets', body.assets);
          if (body.legalDocs) setSetting(db, 'legalDocs', body.legalDocs);
          writeAudit(admin.id, 'save_site', 'site_settings', { keys: Object.keys(body) }, ip);
          return sendJson(res, 200, { ok: true, updatedAt: new Date().toISOString() });
        }

        // Single-post create / update / delete (for fast daily publishing with draft/published status)
        if (method === 'POST' && pathname === '/api/admin/posts') {
          const body = await readJsonBody(req, 10 * 1024 * 1024);
          const post = { ...body, id: body.id || uid('post') };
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
          upsertPost(db, { ...body, id: postId }, existing ? existing.sort_order : minOrder - 1);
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

        // Media library list
        if (method === 'GET' && pathname === '/api/admin/media') {
          const rows = db.prepare('SELECT * FROM media_assets ORDER BY created_at DESC').all();
          const items = rows.map((a) => ({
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
            previewUrl: a.status === 'ready' ? storage.createSignedPlaybackUrl(a, { userId: `admin:${admin.id}`, ttlSec: 1800 }).url : '',
          }));
          return sendJson(res, 200, { items, storageDriver: storage.driver });
        }

        // Presign video/image upload
        if (method === 'POST' && pathname === '/api/admin/media/presign') {
          const body = await readJsonBody(req);
          const kind = body.kind === 'video' ? 'video' : 'image';
          const mimeType = String(body.mimeType || '').toLowerCase();
          if (!ALLOWED_MEDIA_MIMES.has(mimeType)) {
            return sendJson(res, 400, { error: `不支持的媒体格式：${mimeType}（支持 MP4/WebM/MOV/JPG/PNG/WebP）` });
          }
          const assetId = uid(kind === 'video' ? 'vid' : 'img');
          const filename = String(body.filename || `${assetId}.${kind === 'video' ? 'mp4' : 'jpg'}`);
          const accessTier = normalizeTier(body.accessTier || (kind === 'video' ? 'pro' : 'free'));
          const plan = storage.createUploadPlan({ assetId, kind, filename, mimeType });
          const now = new Date().toISOString();

          db.prepare(`
            INSERT INTO media_assets (
              id, kind, filename, mime_type, bytes, duration_sec, storage_driver, storage_key,
              access_tier, poster_url, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            assetId,
            kind,
            filename,
            mimeType,
            Number(body.bytes || 0),
            Number(body.durationSec || 0),
            plan.driver,
            plan.storageKey,
            accessTier,
            String(body.posterUrl || ''),
            'uploading',
            now
          );
          writeAudit(admin.id, 'media_presign', assetId, { kind, filename, driver: plan.driver }, ip);
          return sendJson(res, 200, { assetId, ...plan });
        }

        // Local direct streaming upload (PUT /api/admin/media/upload/:id)
        const uploadMatch = pathname.match(/^\/api\/admin\/media\/upload\/([^/]+)$/);
        if (method === 'PUT' && uploadMatch) {
          const assetId = decodeURIComponent(uploadMatch[1]);
          const asset = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
          if (!asset) return sendJson(res, 404, { error: '上传任务不存在' });
          const saved = await storage.saveLocalStream(req, asset.storage_key);
          db.prepare("UPDATE media_assets SET status = 'ready', bytes = ? WHERE id = ?").run(saved.bytes, assetId);
          const updated = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
          const preview = storage.createSignedPlaybackUrl(updated, { userId: `admin:${admin.id}`, ttlSec: 1800 });
          writeAudit(admin.id, 'media_uploaded', assetId, { bytes: saved.bytes }, ip);
          return sendJson(res, 200, {
            ok: true,
            asset: {
              id: updated.id,
              kind: updated.kind,
              filename: updated.filename,
              bytes: updated.bytes,
              durationSec: updated.duration_sec,
              accessTier: updated.access_tier,
              previewUrl: preview.url,
            },
          });
        }

        const completeMatch = pathname.match(/^\/api\/admin\/media\/([^/]+)\/complete$/);
        if (method === 'POST' && completeMatch) {
          const assetId = decodeURIComponent(completeMatch[1]);
          const body = await readJsonBody(req);
          db.prepare("UPDATE media_assets SET status = 'ready', bytes = COALESCE(?, bytes), duration_sec = COALESCE(?, duration_sec) WHERE id = ?").run(
            body.bytes ?? null,
            body.durationSec ?? null,
            assetId
          );
          const updated = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
          if (!updated) return sendJson(res, 404, { error: '媒体不存在' });
          const preview = storage.createSignedPlaybackUrl(updated, { userId: `admin:${admin.id}`, ttlSec: 1800 });
          return sendJson(res, 200, { ok: true, asset: { ...updated, previewUrl: preview.url } });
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

        // Analytics Metrics
        if (method === 'GET' && pathname === '/api/admin/metrics') {
          const now = new Date();
          const defaultFrom = new Date(now.getTime() - 29 * 86400 * 1000).toISOString();
          const from = parsed.searchParams.get('from') || defaultFrom;
          const to = parsed.searchParams.get('to') || now.toISOString();
          const span = new Date(to).getTime() - new Date(from).getTime();
          const prevFrom = new Date(new Date(from).getTime() - span - 1).toISOString();
          const prevTo = new Date(new Date(from).getTime() - 1).toISOString();
          return sendJson(res, 200, {
            cur: computeMetrics(from, to),
            prev: computeMetrics(prevFrom, prevTo),
          });
        }

        // Members Management
        if (method === 'GET' && pathname === '/api/admin/members') {
          const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
          const paidByUser = db
            .prepare("SELECT user_id, SUM(amount_cents) as total FROM orders WHERE status = 'paid' GROUP BY user_id")
            .all();
          const accessByUser = db
            .prepare('SELECT user_id, COUNT(*) as cnt, MAX(created_at) as last_at FROM content_access_logs GROUP BY user_id')
            .all();
          const spentMap = new Map(paidByUser.map((r) => [r.user_id, Math.round((r.total || 0) / 100)]));
          const accMap = new Map(accessByUser.map((r) => [r.user_id, { count: r.cnt, lastAt: r.last_at }]));
          return sendJson(res, 200, {
            members: users.map((u) => {
              const eff = computeEffectiveUser(u);
              const acc = accMap.get(u.id) || { count: 0, lastAt: null };
              return { ...eff, spent: spentMap.get(u.id) || 0, unlockCount: acc.count, lastAccessAt: acc.lastAt };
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
            INSERT INTO orders (
              id, user_id, plan_id, plan_name, billing_type, amount_cents, status, channel,
              agreed_terms_at, agreed_ip, created_at, paid_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'paid', 'admin_grant', ?, ?, ?, ?)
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
          writeAudit(admin.id, freeze ? 'freeze_member' : 'unfreeze_member', userId, { reason }, ip);
          return sendJson(res, 200, { ok: true });
        }

        // Orders & Anti-Freeload Proof
        if (method === 'GET' && pathname === '/api/admin/orders') {
          const rows = db
            .prepare(`
              SELECT o.*, u.nickname as user_nickname, u.phone as user_phone
              FROM orders o LEFT JOIN users u ON u.id = o.user_id
              ORDER BY o.created_at DESC
            `)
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

        // Security, Anti-Freeload Access Logs & Risk Alerts
        if (method === 'GET' && pathname === '/api/admin/security') {
          const alerts = db.prepare('SELECT * FROM risk_alerts ORDER BY created_at DESC LIMIT 100').all();
          const accessLogs = db
            .prepare(`
              SELECT l.*, u.nickname, u.phone
              FROM content_access_logs l LEFT JOIN users u ON u.id = l.user_id
              ORDER BY l.created_at DESC LIMIT 150
            `)
            .all();
          const auditLogs = db.prepare('SELECT * FROM audit_logs ORDER BY ts DESC LIMIT 100').all();
          return sendJson(res, 200, { alerts, accessLogs, auditLogs, riskLimits: config.risk });
        }

        const resolveAlertMatch = pathname.match(/^\/api\/admin\/security\/alerts\/([^/]+)\/resolve$/);
        if (method === 'POST' && resolveAlertMatch) {
          const alertId = decodeURIComponent(resolveAlertMatch[1]);
          db.prepare('UPDATE risk_alerts SET resolved = 1 WHERE id = ?').run(alertId);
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
