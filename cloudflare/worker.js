/**
 * 风人院 · Cloudflare Workers + D1 + R2 全栈加密内容与会员 API
 * 与国内阿里云 Node 22 后端（server/src/server.mjs）100% 同接口、同表结构，支持随时无缝切换/双活。
 * 注：所有站点文案与付费课程正文均存储于 Cloudflare D1 数据库，源码中零付费内容。
 */

const TIER_RANK = { free: 0, starter: 1, pro: 2, vip: 3 };
const LEGACY_TIER_MAP = {
  free: 'free',
  starter: 'starter',
  pro: 'pro',
  vip: 'vip',
  tier199: 'starter',
  tier268: 'starter',
  tier998: 'pro',
  tier698: 'pro',
  tier3999: 'vip',
  tier3980: 'vip',
};

const ALLOWED_MEDIA_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const enc = new TextEncoder();
const dec = new TextDecoder();

function normalizeTier(tier) {
  return LEGACY_TIER_MAP[String(tier || 'free')] || 'free';
}

function randomHex(bytes = 8) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${randomHex(5)}`;
}

function randomOtp() {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

function b64urlEncodeBytes(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlEncodeStr(str) {
  return b64urlEncodeBytes(enc.encode(str));
}

function b64urlDecodeStr(str) {
  const pad = str.length % 4 ? '='.repeat(4 - (str.length % 4)) : '';
  const binary = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return dec.decode(bytes);
}

async function constantTimeEqualStr(a, b) {
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(String(a || ''))),
    crypto.subtle.digest('SHA-256', enc.encode(String(b || ''))),
  ]);
  if (typeof crypto.subtle.timingSafeEqual === 'function') {
    return crypto.subtle.timingSafeEqual(ha, hb);
  }
  const va = new Uint8Array(ha);
  const vb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
}

async function hashPassword(password) {
  const saltHex = randomHex(16);
  const key = await crypto.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(saltHex), iterations: 100000, hash: 'SHA-256' },
    key,
    256
  );
  const hashHex = Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
  return `pbkdf2$${saltHex}$${hashHex}`;
}

async function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('pbkdf2$')) return false;
  const [, saltHex, hashHex] = stored.split('$');
  if (!saltHex || !hashHex) return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(saltHex), iterations: 100000, hash: 'SHA-256' },
    key,
    256
  );
  const derivedHex = Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
  return constantTimeEqualStr(derivedHex, hashHex);
}

async function hmacSign(message, secret) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return b64urlEncodeBytes(new Uint8Array(mac));
}

async function signToken(payload, secret, ttlSec = 86400 * 7) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const body = b64urlEncodeStr(JSON.stringify({ ...payload, exp }));
  const sig = await hmacSign(body, secret);
  return `${body}.${sig}`;
}

async function verifyToken(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = await hmacSign(body, secret);
  if (!(await constantTimeEqualStr(sig, expected))) return null;
  try {
    const parsed = JSON.parse(b64urlDecodeStr(body));
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function signMediaUrl(assetId, userId, secret, ttlSec = 300) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const sig = await hmacSign(`${assetId}:${userId}:${exp}`, secret);
  return {
    url: `/api/media/stream/${encodeURIComponent(assetId)}?uid=${encodeURIComponent(userId)}&exp=${exp}&sig=${sig}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

async function verifyMediaParams({ assetId, uid: userId, exp, sig }, secret) {
  if (!assetId || !exp || !sig) return false;
  if (Number(exp) < Math.floor(Date.now() / 1000)) return false;
  const expected = await hmacSign(`${assetId}:${userId || 'anon'}:${exp}`, secret);
  return constantTimeEqualStr(sig, expected);
}

function parseCookies(request) {
  const header = request.headers.get('Cookie') || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function buildCookie(name, value, { maxAge, crossSite = false } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'Secure'];
  parts.push(crossSite ? 'SameSite=None' : 'SameSite=Lax');
  if (typeof maxAge === 'number') parts.push(`Max-Age=${maxAge}`);
  return parts.join('; ');
}

function maskPhone(phone = '') {
  return String(phone).replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
}

function getClientIp(request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() || 'unknown';
}

function parsePriceYuan(priceStr) {
  const n = Number(String(priceStr || '0').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

function rowToPost(row) {
  if (!row) return null;
  return {
    id: row.id,
    category: row.category,
    issueNumber: row.issue_number,
    date: row.date,
    title: row.title,
    subtitle: row.subtitle,
    tags: JSON.parse(row.tags_json || '[]'),
    accessTier: normalizeTier(row.access_tier),
    coverGradient: row.cover_gradient || '',
    coverImage: row.cover_image || undefined,
    promptCode: row.prompt_code || undefined,
    styleRefCode: row.style_ref_code || undefined,
    videoAssetId: row.video_asset_id || undefined,
    videoUrl: row.video_url || undefined,
    videoDuration: row.video_duration || undefined,
    readMinutes: row.read_minutes || 5,
    contentBlocks: JSON.parse(row.content_blocks_json || '[]'),
    previewBlockCount: row.preview_block_count ?? 1,
    status: row.status || 'published',
  };
}

function sanitizePostForPublic(post) {
  const tier = normalizeTier(post.accessTier);
  const allBlocks = Array.isArray(post.contentBlocks) ? post.contentBlocks : [];
  const hasVideo = Boolean(post.videoUrl || post.videoAssetId || allBlocks.some((b) => b.type === 'video'));
  if (tier === 'free') {
    return {
      ...post,
      accessTier: 'free',
      locked: false,
      hasVideo,
      hiddenBlockCount: 0,
      hasProtectedPrompt: Boolean(post.promptCode || post.styleRefCode),
    };
  }
  const previewCount = Math.max(0, Math.min(2, Number(post.previewBlockCount ?? 1)));
  const previewBlocks = allBlocks
    .slice(0, previewCount)
    .filter((b) => b.type !== 'prompt_box' && b.type !== 'video')
    .map((b) => ({
      type: b.type,
      text: b.text ? b.text.slice(0, 140) : undefined,
      items: b.items ? b.items.slice(0, 1) : undefined,
      caption: b.caption,
    }));

  return {
    id: post.id,
    category: post.category,
    issueNumber: post.issueNumber,
    date: post.date,
    title: post.title,
    subtitle: post.subtitle,
    tags: post.tags || [],
    accessTier: tier,
    coverGradient: post.coverGradient,
    coverImage: post.coverImage,
    readMinutes: post.readMinutes,
    videoDuration: post.videoDuration,
    promptCode: undefined,
    styleRefCode: undefined,
    videoUrl: undefined,
    videoAssetId: undefined,
    contentBlocks: previewBlocks,
    locked: true,
    hasVideo,
    hiddenBlockCount: Math.max(1, allBlocks.length - previewBlocks.length),
    hasProtectedPrompt: Boolean(post.promptCode || post.styleRefCode || allBlocks.some((b) => b.type === 'prompt_box')),
  };
}

function computeEffectiveUser(row) {
  if (!row) return null;
  let tier = normalizeTier(row.tier);
  const isLifetime = Boolean(row.is_lifetime);
  if (tier !== 'free' && !isLifetime && row.tier_expires_at && new Date(row.tier_expires_at) < new Date()) {
    tier = 'free';
  }
  return {
    id: row.id,
    phone: row.phone,
    nickname: row.nickname,
    source: row.source,
    tier,
    tierExpiresAt: isLifetime ? undefined : (row.tier_expires_at || undefined),
    isLifetime,
    isFrozen: Boolean(row.is_frozen),
    freezeReason: row.freeze_reason || '',
    createdAt: row.created_at,
  };
}

function userMeetsTier(user, requiredTier) {
  const req = normalizeTier(requiredTier);
  if (req === 'free') return true;
  if (!user || user.isFrozen) return false;
  return TIER_RANK[normalizeTier(user.tier)] >= TIER_RANK[req];
}

function computeOrderRefundStatus(order, refundWindowDays = 7) {
  if (!order || order.status !== 'paid') return { eligible: false, reason: '非已支付订单' };
  if (order.consumed_at || Number(order.consumption_count || 0) > 0) {
    return {
      eligible: false,
      reason: `已消费交付（首次解锁于 ${order.consumed_at}，累计 ${order.consumption_count} 次），依据虚拟商品防白嫖规则不支持无理由退款`,
    };
  }
  const paidMs = new Date(order.paid_at || order.created_at).getTime();
  if ((Date.now() - paidMs) / 86400000 > refundWindowDays) {
    return { eligible: false, reason: `已超过 ${refundWindowDays} 天未消费保护期` };
  }
  return { eligible: true, reason: `未消费且在 ${refundWindowDays} 天保护期内，可申请全额退款` };
}

async function getSetting(db, key, fallback = null) {
  const row = await db.prepare('SELECT value_json FROM site_settings WHERE key = ?').bind(key).first();
  if (!row) return fallback;
  try {
    return JSON.parse(row.value_json);
  } catch {
    return fallback;
  }
}

async function setSetting(db, key, value) {
  const now = new Date().toISOString();
  await db
    .prepare(
      'INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json, updated_at=excluded.updated_at'
    )
    .bind(key, JSON.stringify(value), now)
    .run();
}

async function upsertPost(db, post, sortOrder = 0) {
  const now = new Date().toISOString();
  await db
    .prepare(`
      INSERT INTO posts (
        id, category, issue_number, date, title, subtitle, tags_json, access_tier,
        cover_gradient, cover_image, prompt_code, style_ref_code, video_asset_id, video_url,
        video_duration, read_minutes, content_blocks_json, preview_block_count, status, sort_order,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        category=excluded.category,
        issue_number=excluded.issue_number,
        date=excluded.date,
        title=excluded.title,
        subtitle=excluded.subtitle,
        tags_json=excluded.tags_json,
        access_tier=excluded.access_tier,
        cover_gradient=excluded.cover_gradient,
        cover_image=excluded.cover_image,
        prompt_code=excluded.prompt_code,
        style_ref_code=excluded.style_ref_code,
        video_asset_id=excluded.video_asset_id,
        video_url=excluded.video_url,
        video_duration=excluded.video_duration,
        read_minutes=excluded.read_minutes,
        content_blocks_json=excluded.content_blocks_json,
        preview_block_count=excluded.preview_block_count,
        status=excluded.status,
        sort_order=excluded.sort_order,
        updated_at=excluded.updated_at
    `)
    .bind(
      post.id,
      post.category || 'daily_topic',
      post.issueNumber || '',
      post.date || now.slice(0, 10),
      post.title || '未命名文章',
      post.subtitle || '',
      JSON.stringify(post.tags || []),
      normalizeTier(post.accessTier),
      post.coverGradient || '',
      post.coverImage || '',
      post.promptCode || '',
      post.styleRefCode || '',
      post.videoAssetId || '',
      post.videoUrl || '',
      Number(post.videoDuration || 0),
      Number(post.readMinutes || 5),
      JSON.stringify(post.contentBlocks || []),
      Number(post.previewBlockCount ?? 1),
      post.status || 'published',
      sortOrder,
      now,
      now
    )
    .run();
}

async function ensureSeeded(env) {
  const existingAdmin = await env.DB.prepare('SELECT id FROM admins LIMIT 1').first();
  if (!existingAdmin) {
    const adminPass = env.ADMIN_PASSWORD || 'Fengrenyuan@2026';
    const hash = await hashPassword(adminPass);
    await env.DB.prepare('INSERT INTO admins (id, username, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(uid('adm'), env.ADMIN_USERNAME || 'admin', hash, 'owner', new Date().toISOString())
      .run();
  }
}

async function signPostMedia(env, post, userId, secret, ttlSec) {
  const out = { ...post };
  if (out.videoAssetId) {
    const asset = await env.DB.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").bind(out.videoAssetId).first();
    if (asset) {
      const ticket = await signMediaUrl(asset.id, userId, secret, ttlSec);
      out.videoUrl = ticket.url;
      out.videoTicketExpiresAt = ticket.expiresAt;
      if (!out.videoDuration && asset.duration_sec) out.videoDuration = asset.duration_sec;
    }
  }
  if (Array.isArray(out.contentBlocks)) {
    out.contentBlocks = await Promise.all(
      out.contentBlocks.map(async (b) => {
        if (b.type === 'video' && b.assetId) {
          const asset = await env.DB.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").bind(b.assetId).first();
          if (asset) {
            const ticket = await signMediaUrl(asset.id, userId, secret, ttlSec);
            return { ...b, videoUrl: ticket.url, ticketExpiresAt: ticket.expiresAt, posterUrl: b.posterUrl || asset.poster_url || undefined };
          }
        }
        return b;
      })
    );
  }
  return out;
}

function corsHeadersFor(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return {};
  const allowed = String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const reqOrigin = new URL(request.url).origin;
  if (origin === reqOrigin || allowed.includes(origin) || allowed.includes('*')) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      Vary: 'Origin',
    };
  }
  return {};
}

function jsonResp(data, status, corsHeaders, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders,
      ...extraHeaders,
    },
  });
}

async function readJson(request) {
  const txt = await request.text();
  if (!txt.trim()) return {};
  return JSON.parse(txt);
}

async function getAuthUser(request, env, secret) {
  const cookies = parseCookies(request);
  const authHeader = request.headers.get('Authorization') || '';
  const token = cookies.fry_user_session || (authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');
  const payload = await verifyToken(token, secret);
  if (!payload || payload.kind !== 'user') return null;
  const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(payload.sub).first();
  return computeEffectiveUser(row);
}

async function getAuthAdmin(request, env, secret) {
  const cookies = parseCookies(request);
  const authHeader = request.headers.get('Authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = cookies.fry_admin_session || bearer;
  const payload = await verifyToken(token, secret);
  if (!payload || payload.kind !== 'admin') return null;
  const row = await env.DB.prepare('SELECT id, username, role FROM admins WHERE id = ?').bind(payload.sub).first();
  return row || null;
}

async function grantUserMembership(env, userId, planId, billingType = 'yearly') {
  const tier = normalizeTier(planId);
  const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first();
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
  await env.DB.prepare('UPDATE users SET tier = ?, tier_expires_at = ?, is_lifetime = ? WHERE id = ?')
    .bind(nextTier, expiresAt, isLifetime ? 1 : 0, userId)
    .run();
  return computeEffectiveUser(await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first());
}

async function findActivePaidOrder(env, userId) {
  return env.DB.prepare("SELECT * FROM orders WHERE user_id = ? AND status = 'paid' ORDER BY COALESCE(paid_at, created_at) DESC LIMIT 1")
    .bind(userId)
    .first();
}

async function recordConsumption(env, { user, order, resourceType, resourceId, resourceTitle, request }) {
  const now = new Date().toISOString();
  const ip = getClientIp(request);
  const ua = String(request.headers.get('User-Agent') || '').slice(0, 240);
  await env.DB.prepare(
    'INSERT INTO content_access_logs (id, user_id, order_id, resource_type, resource_id, resource_title, ip, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(uid('acc'), user.id, order?.id || '', resourceType, resourceId, resourceTitle || '', ip, ua, now)
    .run();
  if (order) {
    await env.DB.prepare('UPDATE orders SET consumed_at = COALESCE(consumed_at, ?), consumption_count = consumption_count + 1 WHERE id = ?')
      .bind(now, order.id)
      .run();
  }
}

async function checkAntiScrapeLimit(env, user, resourceId, request, risk) {
  const already = await env.DB.prepare('SELECT id FROM content_access_logs WHERE user_id = ? AND resource_id = ? LIMIT 1')
    .bind(user.id, resourceId)
    .first();
  if (already) return { ok: true, alreadyUnlocked: true };

  const hourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
  const dayAgo = new Date(Date.now() - 86400 * 1000).toISOString();
  const hourRow = await env.DB.prepare('SELECT COUNT(DISTINCT resource_id) as c FROM content_access_logs WHERE user_id = ? AND created_at >= ?')
    .bind(user.id, hourAgo)
    .first();
  const dayRow = await env.DB.prepare('SELECT COUNT(DISTINCT resource_id) as c FROM content_access_logs WHERE user_id = ? AND created_at >= ?')
    .bind(user.id, dayAgo)
    .first();

  const hourCount = Number(hourRow?.c || 0);
  const dayCount = Number(dayRow?.c || 0);
  if (hourCount >= risk.maxUnlocksPerHour || dayCount >= risk.maxUnlocksPerDay) {
    await env.DB.prepare('INSERT INTO risk_alerts (id, user_id, phone, alert_type, detail, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(
        uid('rsk'),
        user.id,
        user.phone,
        'EXCESSIVE_CONTENT_UNLOCK',
        `疑似批量扒取：近1小时解锁 ${hourCount} 篇（上限 ${risk.maxUnlocksPerHour}），近24小时解锁 ${dayCount} 篇（上限 ${risk.maxUnlocksPerDay}）`,
        getClientIp(request),
        new Date().toISOString()
      )
      .run();
    return { ok: false, alreadyUnlocked: false };
  }
  return { ok: true, alreadyUnlocked: false };
}

async function computeMetrics(env, fromIso, toIso) {
  const from = new Date(fromIso);
  const to = new Date(toIso);
  const eventsRes = await env.DB.prepare('SELECT * FROM events WHERE ts >= ? AND ts <= ?')
    .bind(from.toISOString(), to.toISOString())
    .all();
  const usersRes = await env.DB.prepare('SELECT * FROM users').all();
  const ordersRes = await env.DB.prepare('SELECT * FROM orders').all();
  const events = eventsRes.results || [];
  const users = usersRes.results || [];
  const orders = ordersRes.results || [];
  const inRange = (iso) => Boolean(iso && new Date(iso) >= from && new Date(iso) <= to);

  const views = events.filter((e) => e.type === 'page_view');
  const visitorId = (e) => e.user_id || e.anon_id;
  const uvSet = new Set(views.map(visitorId));
  const paidOrders = orders.filter((o) => o.status !== 'pending' && inRange(o.paid_at));
  const refundOrders = orders.filter((o) => o.status === 'refunded' && inRange(o.paid_at));
  const payers = new Set(paidOrders.map((o) => o.user_id)).size;
  const gmv = Math.round(paidOrders.reduce((s, o) => s + Number(o.amount_cents || 0), 0) / 100);
  const refunds = Math.round(refundOrders.reduce((s, o) => s + Number(o.amount_cents || 0), 0) / 100);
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
    if (eff.tier !== 'free' && !eff.isFrozen && eff.tier in activeMembers) activeMembers[eff.tier] += 1;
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

export async function handleApiRequest(request, env, ctx) {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method;
  const cors = corsHeadersFor(request, env);

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  const secret = env.SESSION_SECRET;
  if (!secret) {
    return jsonResp({ error: '服务端缺少 SESSION_SECRET 密钥配置' }, 500, cors);
  }

  const risk = {
    maxUnlocksPerHour: Number(env.RISK_MAX_UNLOCKS_PER_HOUR || 15),
    maxUnlocksPerDay: Number(env.RISK_MAX_UNLOCKS_PER_DAY || 40),
    videoTicketTtlSec: Number(env.VIDEO_TICKET_TTL_SEC || 300),
    refundWindowDays: Number(env.REFUND_WINDOW_DAYS || 7),
  };

  const ip = getClientIp(request);
  const origin = request.headers.get('Origin');
  const crossSite = Boolean(origin && origin !== url.origin);

  const writeAudit = (adminId, action, target, detail) => {
    const p = env.DB.prepare('INSERT INTO audit_logs (id, admin_id, action, target, detail, ip, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(uid('aud'), adminId, action, String(target || ''), JSON.stringify(detail || {}), ip, new Date().toISOString())
      .run();
    if (ctx?.waitUntil) ctx.waitUntil(p);
    return p;
  };

  await ensureSeeded(env);

  // 1. Health
  if (method === 'GET' && pathname === '/api/health') {
    return jsonResp(
      {
        ok: true,
        mode: 'server',
        region: env.DEPLOY_REGION || 'global-cloudflare',
        storageDriver: env.MEDIA_BUCKET ? 'cloudflare-r2' : 'cloudflare-d1-media',
        paymentMode: env.PAYMENT_MODE || 'wecom_manual',
        smsDriver: env.SMS_DRIVER || 'console',
        riskLimits: risk,
      },
      200,
      cors
    );
  }

  // 2. Public CMS (Zero Paid Content Leakage)
  if (method === 'GET' && pathname === '/api/public/cms') {
    const rows = (await env.DB.prepare("SELECT * FROM posts WHERE status = 'published' ORDER BY sort_order ASC, date DESC, created_at DESC").all()).results || [];
    const posts = await Promise.all(
      rows.map(rowToPost).map(async (p) => {
        const s = sanitizePostForPublic(p);
        return s.accessTier === 'free' ? signPostMedia(env, s, 'public', secret, risk.videoTicketTtlSec) : s;
      })
    );
    return jsonResp(
      {
        schemaVersion: 5,
        updatedAt: new Date().toISOString().slice(0, 10),
        site: await getSetting(env.DB, 'site', {}),
        membershipTiers: await getSetting(env.DB, 'membershipTiers', []),
        tools: await getSetting(env.DB, 'tools', []),
        assets: await getSetting(env.DB, 'assets', []),
        legalDocs: await getSetting(env.DB, 'legalDocs', {}),
        posts,
      },
      200,
      cors
    );
  }

  // 3. User Auth
  if (method === 'POST' && pathname === '/api/auth/send-code') {
    const body = await readJson(request);
    const phone = String(body.phone || '').trim();
    if (!/^1\d{10}$/.test(phone)) return jsonResp({ error: '请输入有效的 11 位手机号' }, 400, cors);
    const code = randomOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    await env.DB.prepare('INSERT INTO sms_codes (id, phone, code, expires_at, ip, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(uid('sms'), phone, code, expiresAt, ip, new Date().toISOString())
      .run();
    const isConsoleSms = (env.SMS_DRIVER || 'console') === 'console';
    console.log(JSON.stringify({ event: 'sms_code_issued', phone: maskPhone(phone), driver: env.SMS_DRIVER || 'console' }));
    return jsonResp({ ok: true, expiresInSec: 300, devCode: isConsoleSms ? code : undefined }, 200, cors);
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJson(request);
    const phone = String(body.phone || '').trim();
    const code = String(body.code || '').trim();
    const nickname = String(body.nickname || '').trim().slice(0, 20);
    const source = String(body.source || '直接访问').slice(0, 40);
    if (!/^1\d{10}$/.test(phone)) return jsonResp({ error: '请输入有效的 11 位手机号' }, 400, cors);
    if (!body.agreeTerms) return jsonResp({ error: '请先同意用户服务协议与隐私政策' }, 400, cors);

    const sms = await env.DB.prepare('SELECT * FROM sms_codes WHERE phone = ? AND code = ? AND used = 0 ORDER BY created_at DESC LIMIT 1')
      .bind(phone, code)
      .first();
    if (!sms || new Date(sms.expires_at) < new Date()) return jsonResp({ error: '验证码无效或已过期' }, 401, cors);
    await env.DB.prepare('UPDATE sms_codes SET used = 1 WHERE id = ?').bind(sms.id).run();

    const now = new Date().toISOString();
    let row = await env.DB.prepare('SELECT * FROM users WHERE phone = ?').bind(phone).first();
    let isNew = false;
    if (!row) {
      isNew = true;
      const userId = uid('u');
      await env.DB.prepare('INSERT INTO users (id, phone, nickname, source, tier, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(userId, phone, nickname || `创作者${phone.slice(-4)}`, source, 'free', now, now)
        .run();
      row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first();
      await env.DB.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(uid('ev'), 'register', '/login', String(body.anonId || userId), userId, source, now)
        .run();
    } else {
      await env.DB.prepare('UPDATE users SET last_login_at = ?, nickname = COALESCE(NULLIF(?, ""), nickname) WHERE id = ?')
        .bind(now, nickname, row.id)
        .run();
      row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(row.id).first();
    }

    const user = computeEffectiveUser(row);
    if (user.isFrozen) return jsonResp({ error: `账号已被风控冻结：${user.freezeReason || '请联系客服核实'}` }, 403, cors);

    const token = await signToken({ kind: 'user', sub: user.id }, secret, 86400 * 30);
    return jsonResp(
      { user, isNew, ...(crossSite ? { token } : {}) },
      200,
      cors,
      { 'Set-Cookie': buildCookie('fry_user_session', token, { maxAge: 86400 * 30, crossSite }) }
    );
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    return jsonResp({ ok: true }, 200, cors, { 'Set-Cookie': buildCookie('fry_user_session', '', { maxAge: 0, crossSite }) });
  }

  if (method === 'GET' && pathname === '/api/auth/me') {
    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ user: null, orders: [], licenses: [] }, 200, cors);
    const orderRows = (await env.DB.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').bind(user.id).all()).results || [];
    const orders = orderRows.map((o) => ({
      id: o.id,
      userId: o.user_id,
      planId: normalizeTier(o.plan_id),
      planName: o.plan_name,
      billingType: o.billing_type,
      amount: Math.round(Number(o.amount_cents || 0) / 100),
      status: o.status,
      channel: o.channel,
      consumedAt: o.consumed_at || undefined,
      consumptionCount: o.consumption_count || 0,
      refundStatus: computeOrderRefundStatus(o, risk.refundWindowDays),
      createdAt: o.created_at,
      paidAt: o.paid_at || undefined,
    }));
    const licenses = (await env.DB.prepare('SELECT * FROM tool_licenses WHERE user_id = ? ORDER BY created_at DESC').bind(user.id).all()).results || [];
    return jsonResp({ user, orders, licenses }, 200, cors);
  }

  // 4. Protected Content Unlock & Anti-Freeload
  const postStatusMatch = pathname.match(/^\/api\/posts\/([^/]+)\/status$/);
  if (method === 'GET' && postStatusMatch) {
    const postId = decodeURIComponent(postStatusMatch[1]);
    const row = await env.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(postId).first();
    if (!row) return jsonResp({ error: '内容不存在' }, 404, cors);
    const post = rowToPost(row);
    if (post.accessTier === 'free') return jsonResp({ canRead: true, needsConsumptionConfirm: false, alreadyUnlocked: true }, 200, cors);
    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ canRead: false, reason: 'LOGIN_REQUIRED', requiredTier: post.accessTier }, 200, cors);
    if (user.isFrozen) return jsonResp({ canRead: false, reason: 'ACCOUNT_FROZEN', message: user.freezeReason }, 200, cors);
    if (!userMeetsTier(user, post.accessTier)) return jsonResp({ canRead: false, reason: 'TIER_REQUIRED', requiredTier: post.accessTier }, 200, cors);
    const already = Boolean(
      await env.DB.prepare('SELECT id FROM content_access_logs WHERE user_id = ? AND resource_id = ? LIMIT 1').bind(user.id, postId).first()
    );
    const latestOrder = await findActivePaidOrder(env, user.id);
    return jsonResp(
      { canRead: true, alreadyUnlocked: already, needsConsumptionConfirm: Boolean(!already && latestOrder && !latestOrder.consumed_at), orderId: latestOrder?.id },
      200,
      cors
    );
  }

  const postUnlockMatch = pathname.match(/^\/api\/posts\/([^/]+)\/unlock$/);
  if (method === 'POST' && postUnlockMatch) {
    const postId = decodeURIComponent(postUnlockMatch[1]);
    const row = await env.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(postId).first();
    if (!row) return jsonResp({ error: '内容不存在' }, 404, cors);
    const post = rowToPost(row);
    if (post.accessTier === 'free') {
      return jsonResp({ post: await signPostMedia(env, post, 'public', secret, risk.videoTicketTtlSec), watermark: '' }, 200, cors);
    }

    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ error: '请先登录后解锁付费内容', code: 'LOGIN_REQUIRED' }, 401, cors);
    if (user.isFrozen) return jsonResp({ error: `账号已触发安全风控冻结：${user.freezeReason || '请联系客服'}`, code: 'ACCOUNT_FROZEN' }, 403, cors);
    if (!userMeetsTier(user, post.accessTier)) {
      return jsonResp({ error: '当前会员等级不足，请升级后查看', code: 'TIER_REQUIRED', requiredTier: post.accessTier }, 403, cors);
    }

    const rate = await checkAntiScrapeLimit(env, user, postId, request, risk);
    if (!rate.ok) {
      return jsonResp({ error: '检测到异常高频解锁行为，系统已临时拦截并记录风控告警。', code: 'RATE_LIMITED' }, 429, cors);
    }

    const body = await readJson(request);
    const latestOrder = await findActivePaidOrder(env, user.id);
    if (!rate.alreadyUnlocked && latestOrder && !latestOrder.consumed_at && !body.confirmConsumption) {
      return jsonResp(
        {
          code: 'CONSUMPTION_CONFIRM_REQUIRED',
          orderId: latestOrder.id,
          message: '首次解锁付费内容前请确认：解锁即视为虚拟数字商品已交付消费，订单将转为【已消费】并按规则不再支持无理由退款。',
        },
        409,
        cors
      );
    }

    await recordConsumption(env, { user, order: latestOrder, resourceType: 'post', resourceId: post.id, resourceTitle: post.title, request });
    const unlocked = await signPostMedia(env, post, user.id, secret, risk.videoTicketTtlSec);
    return jsonResp(
      {
        post: { ...unlocked, locked: false },
        watermark: `${maskPhone(user.phone)} · ID:${user.id.slice(-6)} · 风人院正版`,
        ticketExpiresInSec: risk.videoTicketTtlSec,
      },
      200,
      cors
    );
  }

  const trackCopyMatch = pathname.match(/^\/api\/posts\/([^/]+)\/track-copy$/);
  if (method === 'POST' && trackCopyMatch) {
    const postId = decodeURIComponent(trackCopyMatch[1]);
    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ error: '未登录' }, 401, cors);
    const row = await env.DB.prepare('SELECT title FROM posts WHERE id = ?').bind(postId).first();
    const latestOrder = await findActivePaidOrder(env, user.id);
    await recordConsumption(env, { user, order: latestOrder, resourceType: 'prompt', resourceId: `${postId}:prompt`, resourceTitle: row?.title || postId, request });
    return jsonResp({ ok: true }, 200, cors);
  }

  // 5. Tool License Claim
  const toolClaimMatch = pathname.match(/^\/api\/tools\/([^/]+)\/claim$/);
  if (method === 'POST' && toolClaimMatch) {
    const toolId = decodeURIComponent(toolClaimMatch[1]);
    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ error: '请先登录' }, 401, cors);
    if (user.isFrozen) return jsonResp({ error: '账号已被冻结' }, 403, cors);
    const tools = await getSetting(env.DB, 'tools', []);
    const tool = tools.find((t) => t.id === toolId);
    if (!tool) return jsonResp({ error: '工具不存在' }, 404, cors);
    if (!userMeetsTier(user, tool.unlockTier)) return jsonResp({ error: '当前会员档位暂未解锁该工具', code: 'TIER_REQUIRED' }, 403, cors);

    const existing = await env.DB.prepare('SELECT * FROM tool_licenses WHERE user_id = ? AND tool_id = ?').bind(user.id, toolId).first();
    if (existing) return jsonResp({ license: existing }, 200, cors);

    const body = await readJson(request);
    const latestOrder = await findActivePaidOrder(env, user.id);
    if (latestOrder && !latestOrder.consumed_at && !body.confirmConsumption) {
      return jsonResp(
        { code: 'CONSUMPTION_CONFIRM_REQUIRED', orderId: latestOrder.id, message: '领取独立软件授权码后，您的订单将转为【已消费交付】，不再支持无理由退款。是否确认领取？' },
        409,
        cors
      );
    }

    const licenseKey = `FRY-${toolId.slice(0, 4).toUpperCase()}-${randomHex(6).toUpperCase()}`;
    const licId = uid('lic');
    await env.DB.prepare('INSERT INTO tool_licenses (id, user_id, tool_id, tool_name, license_key, status, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(licId, user.id, toolId, tool.shortTitle || tool.name, licenseKey, 'active', new Date().toISOString(), user.tierExpiresAt || null)
      .run();
    await recordConsumption(env, { user, order: latestOrder, resourceType: 'tool_license', resourceId: `tool:${toolId}`, resourceTitle: tool.shortTitle || tool.name, request });
    const license = await env.DB.prepare('SELECT * FROM tool_licenses WHERE id = ?').bind(licId).first();
    return jsonResp({ license }, 200, cors);
  }

  // 6. Protected R2 Media Streaming (Range 206 + Referer Anti-Hotlink + 5-min Signed Ticket)
  const streamMatch = pathname.match(/^\/api\/media\/stream\/([^/]+)$/);
  if (method === 'GET' && streamMatch) {
    const assetId = decodeURIComponent(streamMatch[1]);
    const exp = url.searchParams.get('exp');
    const userId = url.searchParams.get('uid') || 'anon';
    const sig = url.searchParams.get('sig');
    if (!(await verifyMediaParams({ assetId, uid: userId, exp, sig }, secret))) {
      return jsonResp({ error: '播放凭证无效或已过期，请刷新页面重新获取' }, 403, cors);
    }

    const referer = request.headers.get('Referer');
    if (referer) {
      try {
        const refOrigin = new URL(referer).origin;
        const allowed = String(env.ALLOWED_ORIGINS || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (refOrigin !== url.origin && !allowed.includes(refOrigin)) {
          return jsonResp({ error: '防盗链拦截：禁止外部站点引用视频资源' }, 403, cors);
        }
      } catch {
        return jsonResp({ error: '无效的来源请求' }, 403, cors);
      }
    }

    const asset = await env.DB.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").bind(assetId).first();
    if (!asset) return jsonResp({ error: '媒体资源不存在' }, 404, cors);

    const rangeHeader = request.headers.get('Range');
    if (env.MEDIA_BUCKET && asset.storage_driver === 'cloudflare-r2') {
      const object = await env.MEDIA_BUCKET.get(asset.storage_key, rangeHeader ? { range: request.headers } : undefined);
      if (!object) return jsonResp({ error: '存储对象不存在' }, 404, cors);

      const headers = new Headers(cors);
      object.writeHttpMetadata(headers);
      if (!headers.get('Content-Type')) headers.set('Content-Type', asset.mime_type || 'application/octet-stream');
      headers.set('Accept-Ranges', 'bytes');
      headers.set('Cache-Control', 'private, no-store, max-age=0');
      headers.set('Content-Disposition', 'inline');
      headers.set('X-Content-Type-Options', 'nosniff');

      if (rangeHeader && object.range && 'offset' in object.range) {
        const start = object.range.offset;
        const len = object.range.length ?? (object.size - start);
        const end = start + len - 1;
        headers.set('Content-Range', `bytes ${start}-${end}/${object.size}`);
        headers.set('Content-Length', String(len));
        return new Response(object.body, { status: 206, headers });
      }
      headers.set('Content-Length', String(object.size));
      return new Response(object.body, { status: 200, headers });
    }

    // D1 分片兜底存储（未开启 R2 前支持图片与短视频流式读取）
    const chunks = (await env.DB.prepare('SELECT data_b64 FROM media_blobs WHERE asset_id = ? ORDER BY chunk_idx ASC').bind(assetId).all()).results || [];
    if (!chunks.length) return jsonResp({ error: '存储对象不存在' }, 404, cors);
    const arrays = chunks.map((c) => {
      const bin = atob(c.data_b64);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return u8;
    });
    const total = arrays.reduce((s, a) => s + a.length, 0);
    const full = new Uint8Array(total);
    let offset = 0;
    for (const a of arrays) {
      full.set(a, offset);
      offset += a.length;
    }
    const headers = new Headers(cors);
    headers.set('Content-Type', asset.mime_type || 'application/octet-stream');
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Cache-Control', 'private, no-store, max-age=0');
    headers.set('Content-Disposition', 'inline');
    headers.set('X-Content-Type-Options', 'nosniff');
    if (rangeHeader) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
      if (m) {
        const start = m[1] ? Number(m[1]) : 0;
        const end = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
        if (start < total && start <= end) {
          const slice = full.subarray(start, end + 1);
          headers.set('Content-Range', `bytes ${start}-${end}/${total}`);
          headers.set('Content-Length', String(slice.length));
          return new Response(slice, { status: 206, headers });
        }
      }
    }
    headers.set('Content-Length', String(total));
    return new Response(full, { status: 200, headers });
  }

  // 7. Orders
  if (method === 'POST' && pathname === '/api/orders') {
    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ error: '请先登录后下单' }, 401, cors);
    const body = await readJson(request);
    if (!body.agreedTerms) return jsonResp({ error: '下单前必须勾选同意《虚拟商品防白嫖与退款规则》' }, 400, cors);
    const planId = normalizeTier(body.planId);
    const tiers = await getSetting(env.DB, 'membershipTiers', []);
    const tier = tiers.find((t) => normalizeTier(t.id) === planId);
    if (!tier) return jsonResp({ error: '无效的会员档位' }, 400, cors);

    const amountCents = parsePriceYuan(tier.price);
    const originalCents = parsePriceYuan(tier.originalPrice);
    if (amountCents <= 0) return jsonResp({ error: '方案价格配置异常' }, 400, cors);

    const orderId = `FRY${Date.now().toString().slice(-8)}${randomHex(2).toUpperCase()}`;
    const now = new Date().toISOString();
    const wecomContact = env.WECOM_CONTACT || 'windwingslab';
    const checkout = {
      channel: 'wecom_manual',
      wecomContact,
      wecomQrUrl: env.WECOM_QR_URL || '',
      instructions: `当前为企业微信收款通道：请复制订单号 ${orderId} 发给风哥企业微信（${wecomContact}），核对付款后立即为你开通对应会员权益。`,
    };

    await env.DB.prepare(`
      INSERT INTO orders (
        id, user_id, plan_id, plan_name, billing_type, amount_cents, original_amount_cents,
        status, channel, agreed_terms_at, agreed_ip, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
    `)
      .bind(orderId, user.id, planId, tier.name, tier.billingType || 'yearly', amountCents, originalCents, checkout.channel, now, ip, now)
      .run();

    const evPromise = env.DB.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(uid('ev'), 'checkout_start', '/pricing', String(body.anonId || user.id), user.id, user.source, now)
      .run();
    if (ctx?.waitUntil) ctx.waitUntil(evPromise);
    else await evPromise;

    return jsonResp(
      {
        order: { id: orderId, planId, planName: tier.name, amount: Math.round(amountCents / 100), status: 'pending', channel: checkout.channel, createdAt: now },
        checkout,
      },
      200,
      cors
    );
  }

  // 8. Events
  if (method === 'POST' && pathname === '/api/events') {
    const body = await readJson(request);
    const user = await getAuthUser(request, env, secret);
    const p = env.DB.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(
        uid('ev'),
        String(body.type || 'page_view').slice(0, 32),
        String(body.path || '/').split('?')[0].slice(0, 120),
        String(body.anonId || 'anon').slice(0, 64),
        user?.id || null,
        String(body.source || '直接访问').slice(0, 48),
        new Date().toISOString()
      )
      .run();
    if (ctx?.waitUntil) ctx.waitUntil(p);
    else await p;
    return jsonResp({ ok: true }, 200, cors);
  }

  // 9. Admin Auth
  if (method === 'POST' && pathname === '/api/admin/login') {
    const body = await readJson(request);
    const username = String(body.username || env.ADMIN_USERNAME || 'admin').trim();
    const password = String(body.password || '');
    const admin = await env.DB.prepare('SELECT * FROM admins WHERE username = ?').bind(username).first();
    if (!admin || !(await verifyPassword(password, admin.password_hash))) {
      return jsonResp({ error: '管理员账号或口令不正确' }, 401, cors);
    }
    const token = await signToken({ kind: 'admin', sub: admin.id, role: admin.role }, secret, 12 * 3600);
    await writeAudit(admin.id, 'admin_login', admin.username, { ok: true });
    return jsonResp(
      { admin: { id: admin.id, username: admin.username, role: admin.role }, ...(crossSite ? { token } : {}) },
      200,
      cors,
      { 'Set-Cookie': buildCookie('fry_admin_session', token, { maxAge: 12 * 3600, crossSite }) }
    );
  }

  if (method === 'POST' && pathname === '/api/admin/logout') {
    return jsonResp({ ok: true }, 200, cors, { 'Set-Cookie': buildCookie('fry_admin_session', '', { maxAge: 0, crossSite }) });
  }

  if (method === 'GET' && pathname === '/api/admin/me') {
    const admin = await getAuthAdmin(request, env, secret);
    if (!admin) return jsonResp({ error: '未登录管理后台' }, 401, cors);
    return jsonResp({ admin }, 200, cors);
  }

  // 10. All Other /api/admin/* Routes Require Admin Auth
  if (pathname.startsWith('/api/admin/')) {
    const admin = await getAuthAdmin(request, env, secret);
    if (!admin) return jsonResp({ error: '需要管理员登录权限' }, 401, cors);

    if (method === 'POST' && pathname === '/api/admin/password') {
      const body = await readJson(request);
      const row = await env.DB.prepare('SELECT * FROM admins WHERE id = ?').bind(admin.id).first();
      if (!(await verifyPassword(body.currentPassword || '', row.password_hash))) {
        return jsonResp({ error: '原口令不正确' }, 400, cors);
      }
      if (String(body.newPassword || '').length < 10) return jsonResp({ error: '新口令至少需要 10 位字符' }, 400, cors);
      await env.DB.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').bind(await hashPassword(body.newPassword), admin.id).run();
      await writeAudit(admin.id, 'change_password', admin.username, {});
      return jsonResp({ ok: true }, 200, cors);
    }

    if (method === 'GET' && pathname === '/api/admin/cms') {
      const rows = (await env.DB.prepare('SELECT * FROM posts ORDER BY sort_order ASC, date DESC, created_at DESC').all()).results || [];
      const posts = await Promise.all(rows.map(rowToPost).map((p) => signPostMedia(env, p, `admin:${admin.id}`, secret, 1800)));
      return jsonResp(
        {
          schemaVersion: 5,
          updatedAt: new Date().toISOString().slice(0, 10),
          site: await getSetting(env.DB, 'site', {}),
          membershipTiers: await getSetting(env.DB, 'membershipTiers', []),
          tools: await getSetting(env.DB, 'tools', []),
          assets: await getSetting(env.DB, 'assets', []),
          legalDocs: await getSetting(env.DB, 'legalDocs', {}),
          posts,
        },
        200,
        cors
      );
    }

    if (method === 'PUT' && pathname === '/api/admin/cms') {
      const body = await readJson(request);
      if (body.site) await setSetting(env.DB, 'site', body.site);
      if (Array.isArray(body.membershipTiers)) await setSetting(env.DB, 'membershipTiers', body.membershipTiers);
      if (Array.isArray(body.tools)) await setSetting(env.DB, 'tools', body.tools);
      if (Array.isArray(body.assets)) await setSetting(env.DB, 'assets', body.assets);
      if (body.legalDocs) await setSetting(env.DB, 'legalDocs', body.legalDocs);
      if (Array.isArray(body.posts)) {
        const incomingIds = new Set(body.posts.map((p) => p.id));
        const existing = (await env.DB.prepare('SELECT id FROM posts').all()).results || [];
        for (const row of existing) {
          if (!incomingIds.has(row.id)) await env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(row.id).run();
        }
        for (let i = 0; i < body.posts.length; i++) await upsertPost(env.DB, body.posts[i], i);
      }
      await writeAudit(admin.id, 'publish_cms', 'site_cms', { postCount: body.posts?.length });
      return jsonResp({ ok: true, updatedAt: new Date().toISOString() }, 200, cors);
    }

    if (method === 'PUT' && pathname === '/api/admin/site') {
      const body = await readJson(request);
      if (body.site) await setSetting(env.DB, 'site', body.site);
      if (Array.isArray(body.membershipTiers)) await setSetting(env.DB, 'membershipTiers', body.membershipTiers);
      if (Array.isArray(body.tools)) await setSetting(env.DB, 'tools', body.tools);
      if (Array.isArray(body.assets)) await setSetting(env.DB, 'assets', body.assets);
      if (body.legalDocs) await setSetting(env.DB, 'legalDocs', body.legalDocs);
      await writeAudit(admin.id, 'save_site', 'site_settings', { keys: Object.keys(body) });
      return jsonResp({ ok: true, updatedAt: new Date().toISOString() }, 200, cors);
    }

    if (method === 'POST' && pathname === '/api/admin/posts') {
      const body = await readJson(request);
      const post = { ...body, id: body.id || uid('post') };
      const minRow = await env.DB.prepare('SELECT MIN(sort_order) as m FROM posts').first();
      await upsertPost(env.DB, post, Number(minRow?.m ?? 0) - 1);
      const saved = await signPostMedia(env, rowToPost(await env.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(post.id).first()), `admin:${admin.id}`, secret, 1800);
      await writeAudit(admin.id, 'create_post', post.id, { title: saved.title, status: saved.status });
      return jsonResp({ ok: true, post: saved }, 200, cors);
    }

    const singlePostMatch = pathname.match(/^\/api\/admin\/posts\/([^/]+)$/);
    if (method === 'PUT' && singlePostMatch) {
      const postId = decodeURIComponent(singlePostMatch[1]);
      const body = await readJson(request);
      const existing = await env.DB.prepare('SELECT sort_order FROM posts WHERE id = ?').bind(postId).first();
      const minRow = await env.DB.prepare('SELECT MIN(sort_order) as m FROM posts').first();
      await upsertPost(env.DB, { ...body, id: postId }, existing ? existing.sort_order : Number(minRow?.m ?? 0) - 1);
      const saved = await signPostMedia(env, rowToPost(await env.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(postId).first()), `admin:${admin.id}`, secret, 1800);
      await writeAudit(admin.id, 'update_post', postId, { title: saved.title, status: saved.status });
      return jsonResp({ ok: true, post: saved }, 200, cors);
    }

    if (method === 'DELETE' && singlePostMatch) {
      const postId = decodeURIComponent(singlePostMatch[1]);
      await env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(postId).run();
      await writeAudit(admin.id, 'delete_post', postId, {});
      return jsonResp({ ok: true }, 200, cors);
    }

    // Media library (R2 streaming — never buffers large videos in RAM)
    if (method === 'GET' && pathname === '/api/admin/media') {
      const rows = (await env.DB.prepare('SELECT * FROM media_assets ORDER BY created_at DESC').all()).results || [];
      const items = await Promise.all(
        rows.map(async (a) => ({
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
          previewUrl: a.status === 'ready' ? (await signMediaUrl(a.id, `admin:${admin.id}`, secret, 1800)).url : '',
        }))
      );
      return jsonResp({ items, storageDriver: env.MEDIA_BUCKET ? 'cloudflare-r2' : 'cloudflare-d1-media' }, 200, cors);
    }

    if (method === 'POST' && pathname === '/api/admin/media/presign') {
      const body = await readJson(request);
      const kind = body.kind === 'video' ? 'video' : 'image';
      const mimeType = String(body.mimeType || '').toLowerCase();
      if (!ALLOWED_MEDIA_MIMES.has(mimeType)) {
        return jsonResp({ error: `不支持的媒体格式：${mimeType}` }, 400, cors);
      }
      const maxFallbackBytes = 12 * 1024 * 1024;
      if (!env.MEDIA_BUCKET && Number(body.bytes || 0) > maxFallbackBytes) {
        return jsonResp(
          { error: '当前账号尚未在 Cloudflare 控制台开启 R2 大文件对象存储，临时媒体库单文件限 12MB；开启 R2（10GB 免费额度）或接入阿里云 OSS 后即可直传 2GB 课程大视频。' },
          413,
          cors
        );
      }
      const assetId = uid(kind === 'video' ? 'vid' : 'img');
      const filename = String(body.filename || `${assetId}.${kind === 'video' ? 'mp4' : 'jpg'}`);
      const extMatch = filename.match(/\.[a-zA-Z0-9]+$/);
      const ext = extMatch ? extMatch[0] : kind === 'video' ? '.mp4' : '.jpg';
      const ym = new Date().toISOString().slice(0, 7);
      const storageKey = `${kind}s/${ym}/${assetId}${ext}`;
      const accessTier = normalizeTier(body.accessTier || (kind === 'video' ? 'pro' : 'free'));
      const driverName = env.MEDIA_BUCKET ? 'cloudflare-r2' : 'cloudflare-d1-media';

      await env.DB.prepare(`
        INSERT INTO media_assets (
          id, kind, filename, mime_type, bytes, duration_sec, storage_driver, storage_key,
          access_tier, poster_url, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'uploading', ?)
      `)
        .bind(assetId, kind, filename, mimeType, Number(body.bytes || 0), Number(body.durationSec || 0), driverName, storageKey, accessTier, String(body.posterUrl || ''), new Date().toISOString())
        .run();

      await writeAudit(admin.id, 'media_presign', assetId, { kind, filename, driver: driverName });
      return jsonResp(
        { assetId, driver: 'local', method: 'PUT', uploadUrl: `/api/admin/media/upload/${assetId}`, storageKey, headers: { 'Content-Type': mimeType } },
        200,
        cors
      );
    }

    const uploadMatch = pathname.match(/^\/api\/admin\/media\/upload\/([^/]+)$/);
    if (method === 'PUT' && uploadMatch) {
      const assetId = decodeURIComponent(uploadMatch[1]);
      const asset = await env.DB.prepare('SELECT * FROM media_assets WHERE id = ?').bind(assetId).first();
      if (!asset) return jsonResp({ error: '上传任务不存在' }, 404, cors);
      let finalBytes = 0;
      if (env.MEDIA_BUCKET && asset.storage_driver === 'cloudflare-r2') {
        const uploadedObj = await env.MEDIA_BUCKET.put(asset.storage_key, request.body, {
          httpMetadata: { contentType: asset.mime_type },
        });
        finalBytes = uploadedObj?.size ?? asset.bytes ?? 0;
      } else {
        const buf = new Uint8Array(await request.arrayBuffer());
        if (buf.length > 12 * 1024 * 1024) {
          return jsonResp({ error: '未开启 R2 对象存储前单文件上限 12MB，开启 R2 后支持 2GB 视频。' }, 413, cors);
        }
        finalBytes = buf.length;
        const CHUNK = 512 * 1024;
        await env.DB.prepare('DELETE FROM media_blobs WHERE asset_id = ?').bind(assetId).run();
        for (let idx = 0, off = 0; off < buf.length; idx++, off += CHUNK) {
          const slice = buf.subarray(off, Math.min(off + CHUNK, buf.length));
          let bin = '';
          for (let i = 0; i < slice.length; i++) bin += String.fromCharCode(slice[i]);
          await env.DB.prepare('INSERT INTO media_blobs (asset_id, chunk_idx, data_b64) VALUES (?, ?, ?)').bind(assetId, idx, btoa(bin)).run();
        }
      }
      await env.DB.prepare("UPDATE media_assets SET status = 'ready', bytes = ? WHERE id = ?").bind(finalBytes, assetId).run();
      const preview = await signMediaUrl(assetId, `admin:${admin.id}`, secret, 1800);
      await writeAudit(admin.id, 'media_uploaded', assetId, { bytes: finalBytes });
      return jsonResp(
        {
          ok: true,
          asset: { id: assetId, kind: asset.kind, filename: asset.filename, bytes: finalBytes, durationSec: asset.duration_sec, accessTier: asset.access_tier, previewUrl: preview.url },
        },
        200,
        cors
      );
    }

    const delMediaMatch = pathname.match(/^\/api\/admin\/media\/([^/]+)$/);
    if (method === 'DELETE' && delMediaMatch) {
      const assetId = decodeURIComponent(delMediaMatch[1]);
      const asset = await env.DB.prepare('SELECT * FROM media_assets WHERE id = ?').bind(assetId).first();
      if (asset) {
        if (env.MEDIA_BUCKET && asset.storage_driver === 'cloudflare-r2') {
          await env.MEDIA_BUCKET.delete(asset.storage_key);
        } else {
          await env.DB.prepare('DELETE FROM media_blobs WHERE asset_id = ?').bind(assetId).run();
        }
        await env.DB.prepare('DELETE FROM media_assets WHERE id = ?').bind(assetId).run();
        await writeAudit(admin.id, 'media_delete', assetId, { filename: asset.filename });
      }
      return jsonResp({ ok: true }, 200, cors);
    }

    // Metrics
    if (method === 'GET' && pathname === '/api/admin/metrics') {
      const now = new Date();
      const defaultFrom = new Date(now.getTime() - 29 * 86400 * 1000).toISOString();
      const from = url.searchParams.get('from') || defaultFrom;
      const to = url.searchParams.get('to') || now.toISOString();
      const span = new Date(to).getTime() - new Date(from).getTime();
      const prevFrom = new Date(new Date(from).getTime() - span - 1).toISOString();
      const prevTo = new Date(new Date(from).getTime() - 1).toISOString();
      return jsonResp({ cur: await computeMetrics(env, from, to), prev: await computeMetrics(env, prevFrom, prevTo) }, 200, cors);
    }

    // Members
    if (method === 'GET' && pathname === '/api/admin/members') {
      const users = (await env.DB.prepare('SELECT * FROM users ORDER BY created_at DESC').all()).results || [];
      const paidRows = (await env.DB.prepare("SELECT user_id, SUM(amount_cents) as total FROM orders WHERE status = 'paid' GROUP BY user_id").all()).results || [];
      const accRows = (await env.DB.prepare('SELECT user_id, COUNT(*) as cnt, MAX(created_at) as last_at FROM content_access_logs GROUP BY user_id').all()).results || [];
      const spentMap = new Map(paidRows.map((r) => [r.user_id, Math.round(Number(r.total || 0) / 100)]));
      const accMap = new Map(accRows.map((r) => [r.user_id, { count: Number(r.cnt || 0), lastAt: r.last_at }]));
      return jsonResp(
        {
          members: users.map((u) => {
            const eff = computeEffectiveUser(u);
            const acc = accMap.get(u.id) || { count: 0, lastAt: null };
            return { ...eff, spent: spentMap.get(u.id) || 0, unlockCount: acc.count, lastAccessAt: acc.lastAt };
          }),
        },
        200,
        cors
      );
    }

    const grantMatch = pathname.match(/^\/api\/admin\/members\/([^/]+)\/grant$/);
    if (method === 'POST' && grantMatch) {
      const userId = decodeURIComponent(grantMatch[1]);
      const body = await readJson(request);
      const planId = normalizeTier(body.planId);
      const tiers = await getSetting(env.DB, 'membershipTiers', []);
      const tier = tiers.find((t) => normalizeTier(t.id) === planId);
      if (!tier) return jsonResp({ error: '无效档位' }, 400, cors);
      const amountCents = body.amount != null ? Math.round(Number(body.amount) * 100) : parsePriceYuan(tier.price);
      const billingType = body.billingType || tier.billingType || 'yearly';
      const orderId = `FRY${Date.now().toString().slice(-8)}ADM`;
      const now = new Date().toISOString();
      await env.DB.prepare(`
        INSERT INTO orders (id, user_id, plan_id, plan_name, billing_type, amount_cents, status, channel, agreed_terms_at, agreed_ip, created_at, paid_at)
        VALUES (?, ?, ?, ?, ?, ?, 'paid', 'admin_grant', ?, ?, ?, ?)
      `)
        .bind(orderId, userId, planId, tier.name, billingType, amountCents, now, ip, now, now)
        .run();
      const user = await grantUserMembership(env, userId, planId, billingType);
      await writeAudit(admin.id, 'grant_member', userId, { planId, billingType, orderId });
      return jsonResp({ ok: true, user }, 200, cors);
    }

    const revokeMatch = pathname.match(/^\/api\/admin\/members\/([^/]+)\/revoke$/);
    if (method === 'POST' && revokeMatch) {
      const userId = decodeURIComponent(revokeMatch[1]);
      await env.DB.prepare("UPDATE users SET tier = 'free', tier_expires_at = NULL, is_lifetime = 0 WHERE id = ?").bind(userId).run();
      await writeAudit(admin.id, 'revoke_member', userId, {});
      return jsonResp({ ok: true }, 200, cors);
    }

    const freezeMatch = pathname.match(/^\/api\/admin\/members\/([^/]+)\/freeze$/);
    if (method === 'POST' && freezeMatch) {
      const userId = decodeURIComponent(freezeMatch[1]);
      const body = await readJson(request);
      const freeze = body.freeze ? 1 : 0;
      const reason = String(body.reason || (freeze ? '异常扒取/违约风控冻结' : ''));
      await env.DB.prepare('UPDATE users SET is_frozen = ?, freeze_reason = ? WHERE id = ?').bind(freeze, reason, userId).run();
      await writeAudit(admin.id, freeze ? 'freeze_member' : 'unfreeze_member', userId, { reason });
      return jsonResp({ ok: true }, 200, cors);
    }

    // Orders
    if (method === 'GET' && pathname === '/api/admin/orders') {
      const rows = (
        await env.DB.prepare(
          'SELECT o.*, u.nickname as user_nickname, u.phone as user_phone FROM orders o LEFT JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC'
        ).all()
      ).results || [];
      const orders = await Promise.all(
        rows.map(async (o) => {
          const logs = (
            await env.DB.prepare('SELECT resource_type, resource_id, resource_title, ip, created_at FROM content_access_logs WHERE order_id = ? ORDER BY created_at DESC LIMIT 20')
              .bind(o.id)
              .all()
          ).results || [];
          return {
            id: o.id,
            userId: o.user_id,
            userNickname: o.user_nickname || '—',
            userPhone: o.user_phone || '',
            planId: normalizeTier(o.plan_id),
            planName: o.plan_name,
            billingType: o.billing_type,
            amount: Math.round(Number(o.amount_cents || 0) / 100),
            status: o.status,
            channel: o.channel,
            agreedTermsAt: o.agreed_terms_at,
            agreedIp: o.agreed_ip,
            consumedAt: o.consumed_at || undefined,
            consumptionCount: o.consumption_count || 0,
            refundStatus: computeOrderRefundStatus(o, risk.refundWindowDays),
            accessLogs: logs,
            createdAt: o.created_at,
            paidAt: o.paid_at || undefined,
            refundedAt: o.refunded_at || undefined,
          };
        })
      );
      return jsonResp({ orders }, 200, cors);
    }

    const confirmOrderMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/confirm$/);
    if (method === 'POST' && confirmOrderMatch) {
      const orderId = decodeURIComponent(confirmOrderMatch[1]);
      const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
      if (!order) return jsonResp({ error: '订单不存在' }, 404, cors);
      if (order.status === 'paid') return jsonResp({ ok: true }, 200, cors);
      const now = new Date().toISOString();
      await env.DB.prepare("UPDATE orders SET status = 'paid', paid_at = ? WHERE id = ?").bind(now, orderId).run();
      await grantUserMembership(env, order.user_id, order.plan_id, order.billing_type);
      await env.DB.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(uid('ev'), 'paid', '/pricing', 'admin', order.user_id, '后台核销', now)
        .run();
      await writeAudit(admin.id, 'confirm_order', orderId, { amountCents: order.amount_cents });
      return jsonResp({ ok: true }, 200, cors);
    }

    const refundOrderMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/refund$/);
    if (method === 'POST' && refundOrderMatch) {
      const orderId = decodeURIComponent(refundOrderMatch[1]);
      const body = await readJson(request);
      const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
      if (!order) return jsonResp({ error: '订单不存在' }, 404, cors);
      const refundCheck = computeOrderRefundStatus(order, risk.refundWindowDays);
      if (!refundCheck.eligible && !body.force) {
        return jsonResp(
          { code: 'CONSUMED_ORDER_BLOCKED', error: `防白嫖拦截：${refundCheck.reason}。如确需人工特批退款，请勾选强制特批。`, refundStatus: refundCheck },
          409,
          cors
        );
      }
      const now = new Date().toISOString();
      await env.DB.prepare("UPDATE orders SET status = 'refunded', refunded_at = ?, refund_reason = ? WHERE id = ?")
        .bind(now, String(body.reason || (body.force ? '管理员特批退款' : '未消费全额退款')), orderId)
        .run();
      await env.DB.prepare("UPDATE users SET tier = 'free', tier_expires_at = NULL, is_lifetime = 0 WHERE id = ?").bind(order.user_id).run();
      await writeAudit(admin.id, 'refund_order', orderId, { force: Boolean(body.force), consumedAt: order.consumed_at });
      return jsonResp({ ok: true }, 200, cors);
    }

    // Security & Audit
    if (method === 'GET' && pathname === '/api/admin/security') {
      const alerts = (await env.DB.prepare('SELECT * FROM risk_alerts ORDER BY created_at DESC LIMIT 100').all()).results || [];
      const accessLogs = (
        await env.DB.prepare(
          'SELECT l.*, u.nickname, u.phone FROM content_access_logs l LEFT JOIN users u ON u.id = l.user_id ORDER BY l.created_at DESC LIMIT 150'
        ).all()
      ).results || [];
      const auditLogs = (await env.DB.prepare('SELECT * FROM audit_logs ORDER BY ts DESC LIMIT 100').all()).results || [];
      return jsonResp({ alerts, accessLogs, auditLogs, riskLimits: risk }, 200, cors);
    }

    const resolveAlertMatch = pathname.match(/^\/api\/admin\/security\/alerts\/([^/]+)\/resolve$/);
    if (method === 'POST' && resolveAlertMatch) {
      await env.DB.prepare('UPDATE risk_alerts SET resolved = 1 WHERE id = ?').bind(decodeURIComponent(resolveAlertMatch[1])).run();
      return jsonResp({ ok: true }, 200, cors);
    }

    return jsonResp({ error: '未找到后台接口' }, 404, cors);
  }

  return jsonResp({ error: '未找到接口' }, 404, cors);
}

export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url);
      if (url.pathname.startsWith('/api/')) {
        return await handleApiRequest(request, env, ctx);
      }
      if (env.ASSETS) {
        return await env.ASSETS.fetch(request);
      }
      return new Response('Fengrenyuan Cloud API Ready', { status: 200 });
    } catch (error) {
      console.error(JSON.stringify({ message: 'worker_unhandled_error', error: error instanceof Error ? error.message : String(error), url: request.url }));
      return jsonResp({ error: '服务端内部错误' }, 500, corsHeadersFor(request, env));
    }
  },
};
