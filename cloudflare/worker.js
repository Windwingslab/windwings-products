/**
 * 风人院 · Cloudflare Workers + D1 + 阿里云 OSS / R2 全栈加密内容与会员 API
 * 与国内阿里云 Node 22 后端（server/src/server.mjs）100% 同接口、同表结构，支持随时无缝切换/双活。
 * 注：所有站点文案与付费课程正文均存储于数据库，源码中零付费内容。
 */

const TIER_RANK = { free: 0, starter: 1, pro: 2, vip: 3 };
const MAX_ACTIVE_DEVICES = 2;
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
  'application/zip',
  'application/octet-stream',
]);

const DEFAULT_COURSE_SERIES = [
  {
    id: 'awakening',
    title: '《设计思维觉醒课》',
    badge: 'COURSE 01 · 核心体系课',
    subtitle: '从执行美工升级为视觉导演：底层审美框架、色彩光影体系与高溢价报价逻辑。',
    defaultTier: 'pro',
    accent: 'pink',
  },
  {
    id: 'ai-advanced',
    title: '《AI 高级图像课》',
    badge: 'COURSE 02 · 商业交付体系',
    subtitle: '把 AI 从抽卡变成稳定商业产线：一致性控制、材质光影精修与成片交付工作流。',
    defaultTier: 'pro',
    accent: 'blue',
  },
];

const DEFAULT_PAYMENT_CONFIG = {
  wecomContact: 'windwingslab',
  wecomQrImage: '',
  payQrImage: '',
  instructions: '请扫码付款或添加风哥企业微信（windwingslab），复制订单号并填写你的微信号备注提交，核对付款后立即开通对应会员权益。',
};

const DEFAULT_COMMUNITY_CONFIG = {
  starter: {
    title: '每日选题与高审美灵感社群',
    subtitle: '年费会员（¥268）及以上专享 · 每日热点选题资讯与风格码交流',
    wecomId: 'windwingslab',
    qrImage: '',
    instructions: '扫码添加风哥企业微信或备注「风人院年费 + 注册手机号」，核验后拉入每日选题与风格码交流群。',
  },
  vip: {
    title: '风哥私域 · 黑金 VIP 闭门群',
    subtitle: '黑金 VIP（¥3,980）专享 · 亲自监督打卡、自媒体陪跑、商业项目资源与独立软件优先体验',
    wecomId: 'windwingslab',
    qrImage: '',
    instructions: '添加风哥专属企业微信并备注「黑金 VIP + 注册手机号」，1 对 1 建档拉入闭门群并对接独立软件与项目资源。',
  },
};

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

function randomCodePart(len = 4) {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  let out = '';
  for (let i = 0; i < len; i++) out += alphabet[arr[i] % alphabet.length];
  return out;
}

function randomTempPassword() {
  return `Fry${randomCodePart(4).toLowerCase()}${randomCodePart(4)}`;
}

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${randomHex(5)}`;
}

function b64EncodeBytes(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function b64urlEncodeBytes(bytes) {
  return b64EncodeBytes(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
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

async function hmacSha1Base64(message, secret) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return b64EncodeBytes(new Uint8Array(mac));
}

function hasAliyunOss(env) {
  return Boolean(env.OSS_ACCESS_KEY_ID && env.OSS_ACCESS_KEY_SECRET && env.OSS_BUCKET);
}

async function signAliyunOssUrl(env, { method, objectKey, contentType = '', expiresSec = 900 }) {
  const expires = Math.floor(Date.now() / 1000) + expiresSec;
  const canonicalResource = `/${env.OSS_BUCKET}/${objectKey}`;
  const stringToSign = [method, '', contentType, String(expires), canonicalResource].join('\n');
  const signature = await hmacSha1Base64(stringToSign, env.OSS_ACCESS_KEY_SECRET);
  const endpoint = env.OSS_ENDPOINT || 'oss-cn-beijing.aliyuncs.com';
  const host = env.OSS_CDN_DOMAIN || `${env.OSS_BUCKET}.${endpoint}`;
  const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/');
  const params = new URLSearchParams({
    OSSAccessKeyId: env.OSS_ACCESS_KEY_ID,
    Expires: String(expires),
    Signature: signature,
  });
  return `https://${host}/${encodedKey}?${params.toString()}`;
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

async function signMediaUrl(assetId, userId, secret, ttlSec = 900) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const sig = await hmacSign(`${assetId}:${userId}:${exp}`, secret);
  return {
    url: `/api/media/stream/${encodeURIComponent(assetId)}?uid=${encodeURIComponent(userId)}&exp=${exp}&sig=${sig}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

async function signPlaybackForAsset(env, asset, userId, secret, ttlSec = 900) {
  if (asset.storage_driver === 'aliyun-oss' && hasAliyunOss(env)) {
    const exp = Math.floor(Date.now() / 1000) + ttlSec;
    const url = await signAliyunOssUrl(env, { method: 'GET', objectKey: asset.storage_key, expiresSec: ttlSec });
    return { url, expiresAt: new Date(exp * 1000).toISOString() };
  }
  return signMediaUrl(asset.id, userId, secret, ttlSec);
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

function parseDeviceLabel(ua = '') {
  const s = String(ua || '');
  const isWechat = /MicroMessenger/i.test(s);
  let os = '桌面端';
  if (/iPhone/i.test(s)) os = 'iPhone';
  else if (/iPad/i.test(s)) os = 'iPad';
  else if (/Android/i.test(s)) os = 'Android';
  else if (/Macintosh|Mac OS/i.test(s)) os = 'Mac';
  else if (/Windows/i.test(s)) os = 'Windows';
  const app = isWechat ? '微信' : /Edg\//i.test(s) ? 'Edge' : /Chrome\//i.test(s) ? 'Chrome' : /Safari\//i.test(s) ? 'Safari' : '浏览器';
  return `${os} · ${app}`;
}

function parsePriceYuan(priceStr) {
  const n = Number(String(priceStr || '0').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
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

function rowToPost(row) {
  if (!row) return null;
  const category = row.category || 'daily_topic';
  const seriesId = row.series_id || (category === 'awakening_course' ? 'awakening' : '');
  const coverAssetId = row.cover_asset_id || extractAssetIdFromLegacyUrl(row.cover_image || '') || '';
  const healedCover = healPublicImageUrl(row.cover_image || '', coverAssetId);
  return {
    id: row.id,
    category,
    seriesId: seriesId || undefined,
    issueNumber: row.issue_number,
    date: row.date,
    title: row.title,
    subtitle: row.subtitle,
    tags: JSON.parse(row.tags_json || '[]'),
    accessTier: normalizeTier(row.access_tier),
    coverGradient: row.cover_gradient || '',
    coverImage: healedCover,
    coverAssetId: coverAssetId || undefined,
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
    seriesId: post.seriesId,
    issueNumber: post.issueNumber,
    date: post.date,
    title: post.title,
    subtitle: post.subtitle,
    tags: post.tags || [],
    accessTier: tier,
    coverGradient: post.coverGradient,
    coverImage: post.coverImage,
    coverAssetId: post.coverAssetId,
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

function sanitizePaymentConfigForPublic(cfg, env) {
  const merged = { ...DEFAULT_PAYMENT_CONFIG, ...(cfg || {}) };
  return {
    wecomContact: merged.wecomContact || env.WECOM_CONTACT || 'windwingslab',
    wecomQrImage: healPublicImageUrl(merged.wecomQrImage || env.WECOM_QR_URL || '') || '',
    payQrImage: healPublicImageUrl(merged.payQrImage || '') || '',
    instructions: merged.instructions || DEFAULT_PAYMENT_CONFIG.instructions,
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
    hasPassword: Boolean(row.password_hash),
    communityJoinedAt: row.community_joined_at || undefined,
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
  const category = post.category || 'daily_topic';
  const seriesId = post.seriesId || (category === 'awakening_course' ? 'awakening' : '');
  const coverAssetId = post.coverAssetId || extractAssetIdFromLegacyUrl(post.coverImage || '') || '';
  const normalizedCover = healPublicImageUrl(post.coverImage || '', coverAssetId) || '';
  const normalizedBlocks = (post.contentBlocks || []).map((b) => {
    if (b.type === 'image') {
      const aid = b.assetId || extractAssetIdFromLegacyUrl(b.imageUrl || '');
      if (aid && aid.startsWith('img_')) {
        return { ...b, assetId: aid, imageUrl: `/api/media/public/${encodeURIComponent(aid)}` };
      }
    }
    return b;
  });
  await db
    .prepare(`
      INSERT INTO posts (
        id, category, series_id, issue_number, date, title, subtitle, tags_json, access_tier,
        cover_gradient, cover_image, cover_asset_id, prompt_code, style_ref_code, video_asset_id, video_url,
        video_duration, read_minutes, content_blocks_json, preview_block_count, status, sort_order,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        category=excluded.category,
        series_id=excluded.series_id,
        issue_number=excluded.issue_number,
        date=excluded.date,
        title=excluded.title,
        subtitle=excluded.subtitle,
        tags_json=excluded.tags_json,
        access_tier=excluded.access_tier,
        cover_gradient=excluded.cover_gradient,
        cover_image=excluded.cover_image,
        cover_asset_id=excluded.cover_asset_id,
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
      category,
      seriesId,
      post.issueNumber || '',
      post.date || now.slice(0, 10),
      post.title || '未命名文章',
      post.subtitle || '',
      JSON.stringify(post.tags || []),
      normalizeTier(post.accessTier),
      post.coverGradient || '',
      normalizedCover,
      coverAssetId,
      post.promptCode || '',
      post.styleRefCode || '',
      post.videoAssetId || '',
      post.videoUrl || '',
      Number(post.videoDuration || 0),
      Number(post.readMinutes || 5),
      JSON.stringify(normalizedBlocks),
      Number(post.previewBlockCount ?? 1),
      post.status || 'published',
      sortOrder,
      now,
      now
    )
    .run();
}

const migratedDatabases = new WeakSet();

async function ensureColumnsD1(db, table, columns) {
  const res = await db.prepare(`PRAGMA table_info(${table})`).all();
  const existing = new Set((res.results || []).map((c) => c.name));
  for (const [col, def] of columns) {
    if (!existing.has(col)) {
      await db.prepare(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`).run();
    }
  }
}

async function ensureSeeded(env) {
  if (!migratedDatabases.has(env.DB)) {
    const ddlStatements = [
      `CREATE TABLE IF NOT EXISTS user_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token_jti TEXT UNIQUE NOT NULL,
        device_label TEXT NOT NULL DEFAULT '未知设备',
        user_agent TEXT DEFAULT '',
        ip TEXT DEFAULT '',
        created_at TEXT NOT NULL,
        last_seen_at TEXT NOT NULL,
        revoked_at TEXT
      )`,
      `CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id, revoked_at, created_at)`,
      `CREATE TABLE IF NOT EXISTS auth_rate_limits (
        key TEXT PRIMARY KEY,
        count INTEGER NOT NULL DEFAULT 0,
        reset_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS redeem_codes (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        plan_id TEXT NOT NULL,
        billing_type TEXT NOT NULL DEFAULT 'yearly',
        channel_tag TEXT NOT NULL DEFAULT '私域',
        batch_note TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'unused',
        used_by_user_id TEXT DEFAULT '',
        order_id TEXT DEFAULT '',
        expires_at TEXT,
        created_at TEXT NOT NULL,
        used_at TEXT
      )`,
      `CREATE INDEX IF NOT EXISTS idx_redeem_codes_status ON redeem_codes(status, created_at)`,
      `CREATE TABLE IF NOT EXISTS tool_license_devices (
        id TEXT PRIMARY KEY,
        license_id TEXT NOT NULL,
        machine_id TEXT NOT NULL,
        device_name TEXT NOT NULL DEFAULT '桌面设备',
        first_seen_at TEXT NOT NULL,
        last_seen_at TEXT NOT NULL,
        revoked_at TEXT
      )`,
      `CREATE INDEX IF NOT EXISTS idx_license_devices ON tool_license_devices(license_id, revoked_at)`,
      `CREATE TABLE IF NOT EXISTS learning_progress (
        user_id TEXT NOT NULL,
        post_id TEXT NOT NULL,
        completed INTEGER NOT NULL DEFAULT 0,
        video_position_sec INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (user_id, post_id)
      )`,
    ];
    for (const sql of ddlStatements) {
      await env.DB.prepare(sql).run();
    }
    await ensureColumnsD1(env.DB, 'posts', [
      ['series_id', "TEXT DEFAULT ''"],
      ['cover_asset_id', "TEXT DEFAULT ''"],
    ]);
    await ensureColumnsD1(env.DB, 'users', [
      ['password_hash', "TEXT DEFAULT ''"],
      ['password_updated_at', 'TEXT'],
      ['community_joined_at', 'TEXT'],
    ]);
    await ensureColumnsD1(env.DB, 'orders', [
      ['discount_cents', 'INTEGER NOT NULL DEFAULT 0'],
      ['upgrade_from_order_id', "TEXT DEFAULT ''"],
      ['redeem_code_id', "TEXT DEFAULT ''"],
      ['payment_note', "TEXT DEFAULT ''"],
    ]);
    await ensureColumnsD1(env.DB, 'tool_licenses', [['max_devices', 'INTEGER NOT NULL DEFAULT 2']]);

    const existingSeries = await getSetting(env.DB, 'courseSeries', null);
    if (!existingSeries) await setSetting(env.DB, 'courseSeries', DEFAULT_COURSE_SERIES);
    const existingPayCfg = await getSetting(env.DB, 'paymentConfig', null);
    if (!existingPayCfg) {
      await setSetting(env.DB, 'paymentConfig', {
        ...DEFAULT_PAYMENT_CONFIG,
        wecomContact: env.WECOM_CONTACT || DEFAULT_PAYMENT_CONFIG.wecomContact,
        wecomQrImage: env.WECOM_QR_URL || '',
      });
    }
    const existingComm = await getSetting(env.DB, 'communityConfig', null);
    if (!existingComm) await setSetting(env.DB, 'communityConfig', DEFAULT_COMMUNITY_CONFIG);

    migratedDatabases.add(env.DB);
  }

  const existingAdmin = await env.DB.prepare('SELECT id FROM admins LIMIT 1').first();
  if (!existingAdmin) {
    const adminPass = env.ADMIN_PASSWORD || 'Fengrenyuan@2026';
    const hash = await hashPassword(adminPass);
    await env.DB.prepare('INSERT INTO admins (id, username, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(uid('adm'), env.ADMIN_USERNAME || 'admin', hash, 'owner', new Date().toISOString())
      .run();
  }
}

async function checkRateLimitD1(db, key, limit, windowMs) {
  const now = Date.now();
  const row = await db.prepare('SELECT count, reset_at FROM auth_rate_limits WHERE key = ?').bind(key).first();
  if (!row || new Date(row.reset_at).getTime() <= now) {
    const resetAt = new Date(now + windowMs).toISOString();
    await db
      .prepare('INSERT INTO auth_rate_limits (key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at')
      .bind(key, resetAt)
      .run();
    return { allowed: true, retryAfterSec: 0 };
  }
  if (Number(row.count) >= limit) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((new Date(row.reset_at).getTime() - now) / 1000)) };
  }
  await db.prepare('UPDATE auth_rate_limits SET count = count + 1 WHERE key = ?').bind(key).run();
  return { allowed: true, retryAfterSec: 0 };
}

async function signPostMedia(env, post, userId, secret, ttlSec) {
  const out = { ...post };
  if (out.coverAssetId || out.coverImage) {
    out.coverImage = healPublicImageUrl(out.coverImage || '', out.coverAssetId || '');
  }
  if (out.videoAssetId) {
    const asset = await env.DB.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").bind(out.videoAssetId).first();
    if (asset) {
      const ticket = await signPlaybackForAsset(env, asset, userId, secret, ttlSec);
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
            const ticket = await signPlaybackForAsset(env, asset, userId, secret, ttlSec);
            return { ...b, videoUrl: ticket.url, ticketExpiresAt: ticket.expiresAt, posterUrl: b.posterUrl || asset.poster_url || undefined };
          }
        }
        if (b.type === 'image') {
          const aid = b.assetId || extractAssetIdFromLegacyUrl(b.imageUrl || '');
          if (aid) {
            const asset = await env.DB.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").bind(aid).first();
            if (asset) {
              if (normalizeTier(asset.access_tier) === 'free') {
                return { ...b, assetId: aid, imageUrl: `/api/media/public/${encodeURIComponent(aid)}` };
              }
              const ticket = await signPlaybackForAsset(env, asset, userId, secret, ttlSec);
              return { ...b, assetId: aid, imageUrl: ticket.url, ticketExpiresAt: ticket.expiresAt };
            }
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

async function createUserSession(env, userId, request) {
  const jti = uid('ses');
  const now = new Date().toISOString();
  const ua = String(request.headers.get('User-Agent') || '').slice(0, 240);
  const deviceLabel = parseDeviceLabel(ua);
  const ip = getClientIp(request);

  await env.DB.prepare(
    'INSERT INTO user_sessions (id, user_id, token_jti, device_label, user_agent, ip, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(jti, userId, jti, deviceLabel, ua, ip, now, now)
    .run();

  const activeRows = (
    await env.DB.prepare('SELECT id FROM user_sessions WHERE user_id = ? AND revoked_at IS NULL ORDER BY created_at DESC').bind(userId).all()
  ).results || [];

  let evictedCount = 0;
  if (activeRows.length > MAX_ACTIVE_DEVICES) {
    const toRevoke = activeRows.slice(MAX_ACTIVE_DEVICES);
    for (const s of toRevoke) {
      await env.DB.prepare('UPDATE user_sessions SET revoked_at = ? WHERE id = ?').bind(now, s.id).run();
      evictedCount += 1;
    }
  }
  return { jti, deviceLabel, evictedCount, activeCount: Math.min(activeRows.length, MAX_ACTIVE_DEVICES) };
}

async function getAuthContext(request, env, secret) {
  const cookies = parseCookies(request);
  const authHeader = request.headers.get('Authorization') || '';
  const token = cookies.fry_user_session || (authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');
  const payload = await verifyToken(token, secret);
  if (!payload || payload.kind !== 'user') return { user: null, jti: null, evicted: false };
  if (payload.jti) {
    const ses = await env.DB.prepare('SELECT id, revoked_at FROM user_sessions WHERE token_jti = ?').bind(payload.jti).first();
    if (!ses || ses.revoked_at) {
      return { user: null, jti: payload.jti, evicted: true };
    }
    await env.DB.prepare('UPDATE user_sessions SET last_seen_at = ? WHERE id = ?').bind(new Date().toISOString(), ses.id).run();
  }
  const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(payload.sub).first();
  return { user: computeEffectiveUser(row), jti: payload.jti || null, evicted: false };
}

async function getAuthUser(request, env, secret) {
  const ctx = await getAuthContext(request, env, secret);
  return ctx.user;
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

async function computeUpgradeQuote(env, user, targetPlanId) {
  const planId = normalizeTier(targetPlanId);
  const tiers = await getSetting(env.DB, 'membershipTiers', []);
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
    const latestPaid = await env.DB.prepare(
      "SELECT id, amount_cents, plan_id FROM orders WHERE user_id = ? AND status = 'paid' ORDER BY COALESCE(paid_at, created_at) DESC LIMIT 1"
    )
      .bind(user.id)
      .first();
    if (latestPaid) {
      const paidSumRow = await env.DB.prepare(
        "SELECT SUM(amount_cents) as total FROM orders WHERE user_id = ? AND status = 'paid' AND COALESCE(paid_at, created_at) >= ?"
      )
        .bind(user.id, new Date(Date.now() - 3 * 365 * 86400 * 1000).toISOString())
        .first();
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

async function serveMediaAssetBytes(env, asset, request, cors, cacheControl) {
  const rangeHeader = request.headers.get('Range');
  if (asset.storage_driver === 'aliyun-oss' && hasAliyunOss(env)) {
    const signedUrl = await signAliyunOssUrl(env, { method: 'GET', objectKey: asset.storage_key, expiresSec: 3600 });
    return new Response(null, {
      status: 302,
      headers: { ...cors, Location: signedUrl, 'Cache-Control': cacheControl },
    });
  }
  if (env.MEDIA_BUCKET && asset.storage_driver === 'cloudflare-r2') {
    const object = await env.MEDIA_BUCKET.get(asset.storage_key, rangeHeader ? { range: request.headers } : undefined);
    if (!object) return jsonResp({ error: '存储对象不存在' }, 404, cors);

    const headers = new Headers(cors);
    object.writeHttpMetadata(headers);
    if (!headers.get('Content-Type')) headers.set('Content-Type', asset.mime_type || 'application/octet-stream');
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Cache-Control', cacheControl);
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

  const chunks = (await env.DB.prepare('SELECT data_b64 FROM media_blobs WHERE asset_id = ? ORDER BY chunk_idx ASC').bind(asset.id).all()).results || [];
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
  headers.set('Cache-Control', cacheControl);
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
    videoTicketTtlSec: Number(env.VIDEO_TICKET_TTL_SEC || 900),
    refundWindowDays: Number(env.REFUND_WINDOW_DAYS || 7),
  };

  const ip = getClientIp(request);
  const origin = request.headers.get('Origin');
  const crossSite = Boolean(origin && origin !== url.origin);
  const activeStorageDriver = hasAliyunOss(env) ? 'aliyun-oss' : env.MEDIA_BUCKET ? 'cloudflare-r2' : 'cloudflare-d1-media';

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
        storageDriver: activeStorageDriver,
        paymentMode: env.PAYMENT_MODE || 'wecom_manual',
        smsDriver: env.SMS_DRIVER || 'disabled',
        authMode: 'password',
        maxActiveDevices: MAX_ACTIVE_DEVICES,
        riskLimits: risk,
      },
      200,
      cors
    );
  }

  // 2. Public CMS (Zero Paid Content / Download Link / Community Leakage)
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
        schemaVersion: 6,
        updatedAt: new Date().toISOString().slice(0, 10),
        site: await getSetting(env.DB, 'site', {}),
        membershipTiers: await getSetting(env.DB, 'membershipTiers', []),
        courseSeries: await getSetting(env.DB, 'courseSeries', DEFAULT_COURSE_SERIES),
        paymentConfig: sanitizePaymentConfigForPublic(await getSetting(env.DB, 'paymentConfig', DEFAULT_PAYMENT_CONFIG), env),
        tools: sanitizeToolsForPublic(await getSetting(env.DB, 'tools', [])),
        assets: sanitizeAssetsForPublic(await getSetting(env.DB, 'assets', [])),
        legalDocs: await getSetting(env.DB, 'legalDocs', {}),
        posts,
      },
      200,
      cors
    );
  }

  // 2.5 Single Post Public Metadata (for #/post/:id direct sharing)
  const singlePublicPostMatch = pathname.match(/^\/api\/posts\/([^/]+)$/);
  if (method === 'GET' && singlePublicPostMatch) {
    const postId = decodeURIComponent(singlePublicPostMatch[1]);
    const row = await env.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(postId).first();
    if (!row) return jsonResp({ error: '内容不存在' }, 404, cors);
    if (row.status === 'draft') {
      const admin = await getAuthAdmin(request, env, secret);
      if (!admin) return jsonResp({ error: '内容尚未发布' }, 404, cors);
    }
    const post = rowToPost(row);
    const s = sanitizePostForPublic(post);
    const out = s.accessTier === 'free' ? await signPostMedia(env, s, 'public', secret, risk.videoTicketTtlSec) : s;
    return jsonResp({ post: out }, 200, cors);
  }

  // 3. User Auth (Phone + Password + 2-Device Concurrent Session Limit)
  if (method === 'POST' && pathname === '/api/auth/send-code') {
    const driver = env.SMS_DRIVER || 'console';
    if (driver === 'console' || driver === 'disabled') {
      return jsonResp({ error: '当前站点采用手机号 + 密码注册登录，短信验证码通道待国内短信资质审核通过后开启。' }, 503, cors);
    }
    const body = await readJson(request);
    const phone = String(body.phone || '').trim();
    if (!/^1\d{10}$/.test(phone)) return jsonResp({ error: '请输入有效的 11 位手机号' }, 400, cors);
    const rl = await checkRateLimitD1(env.DB, `sms:${phone}`, 5, 3600 * 1000);
    if (!rl.allowed) return jsonResp({ error: `请求过于频繁，请 ${rl.retryAfterSec} 秒后再试` }, 429, cors);
    return jsonResp({ error: '短信通道尚未完成配置，请使用密码登录。' }, 503, cors);
  }

  if (method === 'POST' && pathname === '/api/auth/register') {
    const rl = await checkRateLimitD1(env.DB, `reg:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResp({ error: `注册尝试过多，请 ${rl.retryAfterSec} 秒后再试` }, 429, cors);

    const body = await readJson(request);
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    const nickname = String(body.nickname || '').trim().slice(0, 20);
    const source = String(body.source || '直接访问').slice(0, 40);

    if (!/^1\d{10}$/.test(phone)) return jsonResp({ error: '请输入有效的 11 位手机号' }, 400, cors);
    if (password.length < 8 || password.length > 64) return jsonResp({ error: '密码长度需为 8–64 位字符' }, 400, cors);
    if (!body.agreeTerms) return jsonResp({ error: '请先同意用户服务协议、隐私政策与退款规则' }, 400, cors);

    const existing = await env.DB.prepare('SELECT id FROM users WHERE phone = ?').bind(phone).first();
    if (existing) return jsonResp({ error: '该手机号已注册，请直接切换到登录。', code: 'PHONE_EXISTS' }, 409, cors);

    const now = new Date().toISOString();
    const userId = uid('u');
    const pwHash = await hashPassword(password);
    await env.DB.prepare(
      'INSERT INTO users (id, phone, password_hash, password_updated_at, nickname, source, tier, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(userId, phone, pwHash, now, nickname || `创作者${phone.slice(-4)}`, source, 'free', now, now)
      .run();

    const evP = env.DB.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(uid('ev'), 'register', '/login', String(body.anonId || userId), userId, source, now)
      .run();
    if (ctx?.waitUntil) ctx.waitUntil(evP);
    else await evP;

    const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first();
    const user = computeEffectiveUser(row);
    const ses = await createUserSession(env, user.id, request);
    const token = await signToken({ kind: 'user', sub: user.id, jti: ses.jti }, secret, 86400 * 30);

    return jsonResp(
      { user, isNew: true, activeDeviceCount: ses.activeCount, evictedOldDevice: false, ...(crossSite ? { token } : {}) },
      200,
      cors,
      { 'Set-Cookie': buildCookie('fry_user_session', token, { maxAge: 86400 * 30, crossSite }) }
    );
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJson(request);
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    if (!/^1\d{10}$/.test(phone)) return jsonResp({ error: '请输入有效的 11 位手机号' }, 400, cors);

    const rl = await checkRateLimitD1(env.DB, `login:${phone}:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResp({ error: `登录尝试过多，请 ${rl.retryAfterSec} 秒后再试` }, 429, cors);

    if (!password) return jsonResp({ error: '请输入登录密码' }, 400, cors);

    const row = await env.DB.prepare('SELECT * FROM users WHERE phone = ?').bind(phone).first();
    if (!row) return jsonResp({ error: '手机号或密码不正确' }, 401, cors);
    if (!row.password_hash) {
      return jsonResp(
        { error: '该老账号尚未设置登录密码，请联系风哥企业微信一键重置临时密码。', code: 'PASSWORD_NOT_SET' },
        403,
        cors
      );
    }
    const okPw = await verifyPassword(password, row.password_hash);
    if (!okPw) return jsonResp({ error: '手机号或密码不正确' }, 401, cors);

    const user = computeEffectiveUser(row);
    if (user.isFrozen) return jsonResp({ error: `账号已被风控冻结：${user.freezeReason || '请联系客服核实'}` }, 403, cors);

    const now = new Date().toISOString();
    await env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(now, user.id).run();
    const ses = await createUserSession(env, user.id, request);
    const token = await signToken({ kind: 'user', sub: user.id, jti: ses.jti }, secret, 86400 * 30);

    return jsonResp(
      {
        user,
        isNew: false,
        activeDeviceCount: ses.activeCount,
        evictedOldDevice: ses.evictedCount > 0,
        ...(crossSite ? { token } : {}),
      },
      200,
      cors,
      { 'Set-Cookie': buildCookie('fry_user_session', token, { maxAge: 86400 * 30, crossSite }) }
    );
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    const auth = await getAuthContext(request, env, secret);
    if (auth.jti) {
      await env.DB.prepare('UPDATE user_sessions SET revoked_at = ? WHERE token_jti = ?').bind(new Date().toISOString(), auth.jti).run();
    }
    return jsonResp({ ok: true }, 200, cors, { 'Set-Cookie': buildCookie('fry_user_session', '', { maxAge: 0, crossSite }) });
  }

  if (method === 'POST' && pathname === '/api/auth/change-password') {
    const auth = await getAuthContext(request, env, secret);
    if (!auth.user) return jsonResp({ error: '请先登录' }, 401, cors);
    const body = await readJson(request);
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    if (newPassword.length < 8 || newPassword.length > 64) return jsonResp({ error: '新密码长度需为 8–64 位字符' }, 400, cors);

    const row = await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(auth.user.id).first();
    if (row?.password_hash && !(await verifyPassword(currentPassword, row.password_hash))) {
      return jsonResp({ error: '当前密码不正确' }, 400, cors);
    }
    const now = new Date().toISOString();
    await env.DB.prepare('UPDATE users SET password_hash = ?, password_updated_at = ? WHERE id = ?')
      .bind(await hashPassword(newPassword), now, auth.user.id)
      .run();
    if (auth.jti) {
      await env.DB.prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND token_jti != ? AND revoked_at IS NULL')
        .bind(now, auth.user.id, auth.jti)
        .run();
    }
    return jsonResp({ ok: true }, 200, cors);
  }

  if (method === 'GET' && pathname === '/api/auth/sessions') {
    const auth = await getAuthContext(request, env, secret);
    if (!auth.user) return jsonResp({ error: '请先登录' }, 401, cors);
    const rows = (
      await env.DB.prepare(
        'SELECT id, device_label, ip, created_at, last_seen_at FROM user_sessions WHERE user_id = ? AND revoked_at IS NULL ORDER BY created_at DESC'
      )
        .bind(auth.user.id)
        .all()
    ).results || [];
    return jsonResp(
      {
        maxDevices: MAX_ACTIVE_DEVICES,
        sessions: rows.map((r) => ({
          id: r.id,
          deviceLabel: r.device_label,
          ip: r.ip,
          createdAt: r.created_at,
          lastSeenAt: r.last_seen_at,
          isCurrent: r.id === auth.jti,
        })),
      },
      200,
      cors
    );
  }

  const delSessionMatch = pathname.match(/^\/api\/auth\/sessions\/([^/]+)$/);
  if (method === 'DELETE' && delSessionMatch) {
    const auth = await getAuthContext(request, env, secret);
    if (!auth.user) return jsonResp({ error: '请先登录' }, 401, cors);
    const sid = decodeURIComponent(delSessionMatch[1]);
    await env.DB.prepare('UPDATE user_sessions SET revoked_at = ? WHERE id = ? AND user_id = ?')
      .bind(new Date().toISOString(), sid, auth.user.id)
      .run();
    return jsonResp({ ok: true }, 200, cors);
  }

  if (method === 'GET' && pathname === '/api/auth/me') {
    const auth = await getAuthContext(request, env, secret);
    const user = auth.user;
    if (!user) return jsonResp({ user: null, evicted: auth.evicted, orders: [], licenses: [], sessions: [], claimedAssetIds: [], progress: [] }, 200, cors);

    const orderRows = (await env.DB.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').bind(user.id).all()).results || [];
    const orders = orderRows.map((o) => ({
      id: o.id,
      userId: o.user_id,
      planId: normalizeTier(o.plan_id),
      planName: o.plan_name,
      billingType: o.billing_type,
      amount: Math.round(Number(o.amount_cents || 0) / 100),
      discountAmount: Math.round(Number(o.discount_cents || 0) / 100),
      paymentNote: o.payment_note || '',
      status: o.status,
      channel: o.channel,
      consumedAt: o.consumed_at || undefined,
      consumptionCount: o.consumption_count || 0,
      refundStatus: computeOrderRefundStatus(o, risk.refundWindowDays),
      createdAt: o.created_at,
      paidAt: o.paid_at || undefined,
    }));

    const licRows = (await env.DB.prepare('SELECT * FROM tool_licenses WHERE user_id = ? ORDER BY created_at DESC').bind(user.id).all()).results || [];
    const tools = await getSetting(env.DB, 'tools', []);
    const licenses = await Promise.all(
      licRows.map(async (l) => {
        const devRows = (
          await env.DB.prepare(
            'SELECT id, machine_id, device_name, first_seen_at, last_seen_at FROM tool_license_devices WHERE license_id = ? AND revoked_at IS NULL ORDER BY last_seen_at DESC'
          )
            .bind(l.id)
            .all()
        ).results || [];
        const toolMeta = tools.find((t) => t.id === l.tool_id);
        let downloadUrl = toolMeta?.downloadUrl || '';
        if (!downloadUrl && toolMeta?.downloadAssetId) {
          const mAsset = await env.DB.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").bind(toolMeta.downloadAssetId).first();
          if (mAsset) {
            const ticket = await signPlaybackForAsset(env, mAsset, user.id, secret, 1800);
            downloadUrl = ticket.url;
          }
        }
        return {
          ...l,
          maxDevices: Number(l.max_devices || toolMeta?.maxDevices || 2),
          version: toolMeta?.version || 'v1.0',
          changelog: toolMeta?.changelog || '',
          downloadUrl,
          devices: devRows,
        };
      })
    );

    const sessionRows = (
      await env.DB.prepare(
        'SELECT id, device_label, ip, created_at, last_seen_at FROM user_sessions WHERE user_id = ? AND revoked_at IS NULL ORDER BY created_at DESC'
      )
        .bind(user.id)
        .all()
    ).results || [];

    const claimedAssetRows = (
      await env.DB.prepare("SELECT DISTINCT resource_id FROM content_access_logs WHERE user_id = ? AND resource_type = 'asset'")
        .bind(user.id)
        .all()
    ).results || [];

    const progressRows = (
      await env.DB.prepare('SELECT post_id, completed, video_position_sec, updated_at FROM learning_progress WHERE user_id = ?').bind(user.id).all()
    ).results || [];

    return jsonResp(
      {
        user,
        evicted: false,
        orders,
        licenses,
        sessions: sessionRows.map((s) => ({
          id: s.id,
          deviceLabel: s.device_label,
          ip: s.ip,
          createdAt: s.created_at,
          lastSeenAt: s.last_seen_at,
          isCurrent: s.id === auth.jti,
        })),
        claimedAssetIds: claimedAssetRows.map((r) => String(r.resource_id).replace(/^asset:/, '')),
        progress: progressRows.map((p) => ({
          postId: p.post_id,
          completed: Boolean(p.completed),
          videoPositionSec: Number(p.video_position_sec || 0),
          updatedAt: p.updated_at,
        })),
      },
      200,
      cors
    );
  }

  // 4. Protected Content Unlock, Media Auto-Refresh & Learning Progress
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
      return jsonResp({ post: await signPostMedia(env, post, 'public', secret, risk.videoTicketTtlSec), watermark: '', ticketExpiresInSec: risk.videoTicketTtlSec }, 200, cors);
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

  // Silent media ticket refresh for long-form video playback (prevents 403 seek errors)
  const postRefreshMatch = pathname.match(/^\/api\/posts\/([^/]+)\/refresh-media$/);
  if (method === 'POST' && postRefreshMatch) {
    const postId = decodeURIComponent(postRefreshMatch[1]);
    const row = await env.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(postId).first();
    if (!row) return jsonResp({ error: '内容不存在' }, 404, cors);
    const post = rowToPost(row);
    if (post.accessTier === 'free') {
      const signed = await signPostMedia(env, post, 'public', secret, risk.videoTicketTtlSec);
      return jsonResp({ videoUrl: signed.videoUrl, videoTicketExpiresAt: signed.videoTicketExpiresAt, contentBlocks: signed.contentBlocks, ticketExpiresInSec: risk.videoTicketTtlSec }, 200, cors);
    }
    const user = await getAuthUser(request, env, secret);
    if (!user || user.isFrozen || !userMeetsTier(user, post.accessTier)) {
      return jsonResp({ error: '无权刷新播放票据' }, 403, cors);
    }
    const already = await env.DB.prepare('SELECT id FROM content_access_logs WHERE user_id = ? AND resource_id = ? LIMIT 1').bind(user.id, postId).first();
    if (!already) return jsonResp({ error: '请先解锁该课程' }, 403, cors);
    const signed = await signPostMedia(env, post, user.id, secret, risk.videoTicketTtlSec);
    return jsonResp({ videoUrl: signed.videoUrl, videoTicketExpiresAt: signed.videoTicketExpiresAt, contentBlocks: signed.contentBlocks, ticketExpiresInSec: risk.videoTicketTtlSec }, 200, cors);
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

  if (method === 'GET' && pathname === '/api/progress') {
    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ items: [] }, 200, cors);
    const rows = (await env.DB.prepare('SELECT post_id, completed, video_position_sec, updated_at FROM learning_progress WHERE user_id = ?').bind(user.id).all()).results || [];
    return jsonResp(
      {
        items: rows.map((r) => ({
          postId: r.post_id,
          completed: Boolean(r.completed),
          videoPositionSec: Number(r.video_position_sec || 0),
          updatedAt: r.updated_at,
        })),
      },
      200,
      cors
    );
  }

  if (method === 'PUT' && pathname === '/api/progress') {
    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ error: '请先登录' }, 401, cors);
    const body = await readJson(request);
    const postId = String(body.postId || '').trim();
    if (!postId) return jsonResp({ error: '缺少 postId' }, 400, cors);
    const existing = await env.DB.prepare('SELECT completed, video_position_sec FROM learning_progress WHERE user_id = ? AND post_id = ?')
      .bind(user.id, postId)
      .first();
    const completed = body.completed !== undefined ? (body.completed ? 1 : 0) : Number(existing?.completed || 0);
    const videoPos = body.videoPositionSec !== undefined ? Math.max(0, Math.round(Number(body.videoPositionSec) || 0)) : Number(existing?.video_position_sec || 0);
    const now = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO learning_progress (user_id, post_id, completed, video_position_sec, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, post_id) DO UPDATE SET completed=excluded.completed, video_position_sec=excluded.video_position_sec, updated_at=excluded.updated_at`
    )
      .bind(user.id, postId, completed, videoPos, now)
      .run();
    return jsonResp({ ok: true, postId, completed: Boolean(completed), videoPositionSec: videoPos }, 200, cors);
  }

  // 5. Digital Delivery: Tool Licenses, Desktop Verify API, Assets & Community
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

    let license = await env.DB.prepare('SELECT * FROM tool_licenses WHERE user_id = ? AND tool_id = ?').bind(user.id, toolId).first();
    if (!license) {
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
      const maxDevices = Number(tool.maxDevices || 2);
      await env.DB.prepare(
        'INSERT INTO tool_licenses (id, user_id, tool_id, tool_name, license_key, max_devices, status, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(licId, user.id, toolId, tool.shortTitle || tool.name, licenseKey, maxDevices, 'active', new Date().toISOString(), user.tierExpiresAt || null)
        .run();
      await recordConsumption(env, { user, order: latestOrder, resourceType: 'tool_license', resourceId: `tool:${toolId}`, resourceTitle: tool.shortTitle || tool.name, request });
      license = await env.DB.prepare('SELECT * FROM tool_licenses WHERE id = ?').bind(licId).first();
    }

    let downloadUrl = tool.downloadUrl || '';
    if (!downloadUrl && tool.downloadAssetId) {
      const mAsset = await env.DB.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").bind(tool.downloadAssetId).first();
      if (mAsset) {
        const ticket = await signPlaybackForAsset(env, mAsset, user.id, secret, 1800);
        downloadUrl = ticket.url;
      }
    }
    return jsonResp({ license, download: { url: downloadUrl, version: tool.version || 'v1.0', changelog: tool.changelog || '' } }, 200, cors);
  }

  // Public online license verification endpoint for PromptAtlas / TopicAgent / AE plugins
  if (method === 'POST' && pathname === '/api/licenses/verify') {
    const body = await readJson(request);
    const licenseKey = String(body.licenseKey || '').trim().toUpperCase();
    const toolId = String(body.toolId || '').trim();
    const machineId = String(body.machineId || '').trim().slice(0, 128);
    const deviceName = String(body.deviceName || '桌面设备').trim().slice(0, 64);

    if (!licenseKey) return jsonResp({ valid: false, code: 'KEY_REQUIRED', error: '缺少授权码' }, 400, cors);
    const lic = await env.DB.prepare('SELECT * FROM tool_licenses WHERE license_key = ?').bind(licenseKey).first();
    if (!lic) return jsonResp({ valid: false, code: 'INVALID_KEY', error: '授权码不存在' }, 403, cors);
    if (lic.status !== 'active') return jsonResp({ valid: false, code: 'REVOKED', error: '该授权码已被停用' }, 403, cors);
    if (toolId && lic.tool_id !== toolId) return jsonResp({ valid: false, code: 'TOOL_MISMATCH', error: '授权码与当前软件不匹配' }, 403, cors);

    const userRow = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(lic.user_id).first();
    const user = computeEffectiveUser(userRow);
    if (!user || user.isFrozen) return jsonResp({ valid: false, code: 'ACCOUNT_FROZEN', error: '关联会员账号已被冻结' }, 403, cors);
    if (lic.expires_at && new Date(lic.expires_at) < new Date()) {
      return jsonResp({ valid: false, code: 'EXPIRED', error: '授权已过期，请在风人院续费' }, 403, cors);
    }

    const maxDevices = Number(lic.max_devices || 2);
    let activeDevices = (
      await env.DB.prepare('SELECT * FROM tool_license_devices WHERE license_id = ? AND revoked_at IS NULL ORDER BY first_seen_at ASC')
        .bind(lic.id)
        .all()
    ).results || [];

    if (machineId) {
      const now = new Date().toISOString();
      const found = activeDevices.find((d) => d.machine_id === machineId);
      if (found) {
        await env.DB.prepare('UPDATE tool_license_devices SET last_seen_at = ?, device_name = ? WHERE id = ?').bind(now, deviceName || found.device_name, found.id).run();
      } else {
        if (activeDevices.length >= maxDevices) {
          return jsonResp(
            {
              valid: false,
              code: 'DEVICE_LIMIT_EXCEEDED',
              error: `该授权码最多绑定 ${maxDevices} 台设备，当前已满。如需换机请联系风哥在后台解绑旧设备。`,
              boundDevices: activeDevices.length,
              maxDevices,
            },
            403,
            cors
          );
        }
        await env.DB.prepare(
          'INSERT INTO tool_license_devices (id, license_id, machine_id, device_name, first_seen_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)'
        )
          .bind(uid('dev'), lic.id, machineId, deviceName, now, now)
          .run();
        activeDevices = [...activeDevices, { machine_id: machineId, device_name: deviceName }];
      }
    }

    return jsonResp(
      {
        valid: true,
        toolId: lic.tool_id,
        toolName: lic.tool_name,
        userNickname: user.nickname,
        tier: user.tier,
        expiresAt: lic.expires_at || user.tierExpiresAt || null,
        boundDevices: activeDevices.length,
        maxDevices,
      },
      200,
      cors
    );
  }

  // Asset delivery claim (anti-freeload tracked)
  const assetClaimMatch = pathname.match(/^\/api\/assets\/([^/]+)\/claim$/);
  if (method === 'POST' && assetClaimMatch) {
    const assetId = decodeURIComponent(assetClaimMatch[1]);
    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ error: '请先登录' }, 401, cors);
    if (user.isFrozen) return jsonResp({ error: '账号已被冻结' }, 403, cors);

    const assets = await getSetting(env.DB, 'assets', []);
    const asset = assets.find((a) => a.id === assetId);
    if (!asset) return jsonResp({ error: '素材资产不存在' }, 404, cors);
    if (!userMeetsTier(user, asset.unlockTier)) {
      return jsonResp({ error: '当前会员档位暂未解锁该素材资产', code: 'TIER_REQUIRED', requiredTier: asset.unlockTier }, 403, cors);
    }

    const body = await readJson(request);
    const latestOrder = await findActivePaidOrder(env, user.id);
    if (latestOrder && !latestOrder.consumed_at && !body.confirmConsumption) {
      return jsonResp(
        {
          code: 'CONSUMPTION_CONFIRM_REQUIRED',
          orderId: latestOrder.id,
          message: '领取高审美素材包/模板入口后，您的订单将转为【已消费交付】，不再支持无理由退款。是否确认领取？',
        },
        409,
        cors
      );
    }

    await recordConsumption(env, { user, order: latestOrder, resourceType: 'asset', resourceId: `asset:${asset.id}`, resourceTitle: asset.shortTitle || asset.name, request });
    let deliveryUrl = asset.deliveryUrl || '';
    if (asset.deliveryType === 'oss_file' && deliveryUrl && !/^https?:\/\//i.test(deliveryUrl)) {
      const mAsset = await env.DB.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").bind(deliveryUrl).first();
      if (mAsset) {
        const ticket = await signPlaybackForAsset(env, mAsset, user.id, secret, 1800);
        deliveryUrl = ticket.url;
      }
    }
    return jsonResp(
      {
        asset: {
          id: asset.id,
          shortTitle: asset.shortTitle,
          deliveryType: asset.deliveryType || 'netdisk',
          deliveryUrl,
          deliveryPasscode: asset.deliveryPasscode || '',
          deliveryNote: asset.deliveryNote || '',
        },
      },
      200,
      cors
    );
  }

  // Community QR & onboarding claim (anti-freeload tracked)
  if (method === 'POST' && pathname === '/api/community/claim') {
    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ error: '请先登录' }, 401, cors);
    if (user.isFrozen) return jsonResp({ error: '账号已被冻结' }, 403, cors);

    const body = await readJson(request);
    const tier = body.tier === 'vip' ? 'vip' : 'starter';
    if (!userMeetsTier(user, tier)) {
      return jsonResp({ error: tier === 'vip' ? '仅黑金 VIP 会员可领取私域闭门群入口' : '需年费会员及以上方可领取社群入口', code: 'TIER_REQUIRED' }, 403, cors);
    }

    const latestOrder = await findActivePaidOrder(env, user.id);
    if (latestOrder && !latestOrder.consumed_at && !body.confirmConsumption) {
      return jsonResp(
        {
          code: 'CONSUMPTION_CONFIRM_REQUIRED',
          orderId: latestOrder.id,
          message: '领取专属社群入群方式后，您的订单将转为【已消费交付】，不再支持无理由退款。是否确认领取？',
        },
        409,
        cors
      );
    }

    const commCfg = await getSetting(env.DB, 'communityConfig', DEFAULT_COMMUNITY_CONFIG);
    const target = { ...(DEFAULT_COMMUNITY_CONFIG[tier] || {}), ...(commCfg?.[tier] || {}) };
    const now = new Date().toISOString();
    await env.DB.prepare('UPDATE users SET community_joined_at = COALESCE(community_joined_at, ?) WHERE id = ?').bind(now, user.id).run();
    await recordConsumption(env, { user, order: latestOrder, resourceType: 'community', resourceId: `community:${tier}`, resourceTitle: target.title || tier, request });

    return jsonResp(
      {
        community: {
          ...target,
          qrImage: healPublicImageUrl(target.qrImage || '') || '',
        },
      },
      200,
      cors
    );
  }

  // 6. Media Serving: Public Permanent Images & Protected Signed Streams
  const publicMediaMatch = pathname.match(/^\/api\/media\/public\/([^/]+)$/);
  if (method === 'GET' && publicMediaMatch) {
    const assetId = decodeURIComponent(publicMediaMatch[1]);
    const asset = await env.DB.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").bind(assetId).first();
    if (!asset) return jsonResp({ error: '媒体资源不存在' }, 404, cors);
    if (asset.kind !== 'image' || normalizeTier(asset.access_tier) !== 'free') {
      return jsonResp({ error: '该资源受权限保护，禁止公开直访' }, 403, cors);
    }
    return serveMediaAssetBytes(env, asset, request, cors, 'public, max-age=86400');
  }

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
    return serveMediaAssetBytes(env, asset, request, cors, 'private, no-store, max-age=0');
  }

  // 7. Orders, Upgrade Quote & Redeem Codes
  if (method === 'GET' && pathname === '/api/orders/upgrade-quote') {
    const user = await getAuthUser(request, env, secret);
    const planId = url.searchParams.get('planId') || 'pro';
    const quote = await computeUpgradeQuote(env, user, planId);
    if (!quote) return jsonResp({ error: '无效的会员档位' }, 400, cors);
    return jsonResp({ quote }, 200, cors);
  }

  if (method === 'POST' && pathname === '/api/orders') {
    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ error: '请先登录后下单' }, 401, cors);
    const body = await readJson(request);
    if (!body.agreedTerms) return jsonResp({ error: '下单前必须勾选同意《虚拟商品防白嫖与退款规则》' }, 400, cors);

    const quote = await computeUpgradeQuote(env, user, body.planId);
    if (!quote || quote.payableCents <= 0) return jsonResp({ error: '无效的会员档位或价格配置异常' }, 400, cors);

    const orderId = `FRY${Date.now().toString().slice(-8)}${randomHex(2).toUpperCase()}`;
    const now = new Date().toISOString();
    const payCfg = sanitizePaymentConfigForPublic(await getSetting(env.DB, 'paymentConfig', DEFAULT_PAYMENT_CONFIG), env);
    const paymentNote = String(body.paymentNote || '').trim().slice(0, 120);
    const checkout = {
      channel: 'wecom_manual',
      wecomContact: payCfg.wecomContact,
      wecomQrUrl: payCfg.wecomQrImage,
      payQrUrl: payCfg.payQrImage,
      instructions: payCfg.instructions.replace(/\{orderId\}/g, orderId),
    };

    await env.DB.prepare(`
      INSERT INTO orders (
        id, user_id, plan_id, plan_name, billing_type, amount_cents, original_amount_cents,
        discount_cents, upgrade_from_order_id, payment_note,
        status, channel, agreed_terms_at, agreed_ip, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
    `)
      .bind(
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
      )
      .run();

    const evPromise = env.DB.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(uid('ev'), 'checkout_start', '/pricing', String(body.anonId || user.id), user.id, user.source, now)
      .run();
    if (ctx?.waitUntil) ctx.waitUntil(evPromise);
    else await evPromise;

    return jsonResp(
      {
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
      },
      200,
      cors
    );
  }

  const orderNoteMatch = pathname.match(/^\/api\/orders\/([^/]+)\/payment-note$/);
  if (method === 'POST' && orderNoteMatch) {
    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ error: '请先登录' }, 401, cors);
    const orderId = decodeURIComponent(orderNoteMatch[1]);
    const body = await readJson(request);
    const note = String(body.paymentNote || '').trim().slice(0, 120);
    if (!note) return jsonResp({ error: '请填写你的微信号或付款备注' }, 400, cors);
    const order = await env.DB.prepare("SELECT id FROM orders WHERE id = ? AND user_id = ? AND status = 'pending'").bind(orderId, user.id).first();
    if (!order) return jsonResp({ error: '未找到可备注的待确认订单' }, 404, cors);
    await env.DB.prepare('UPDATE orders SET payment_note = ? WHERE id = ?').bind(note, orderId).run();
    return jsonResp({ ok: true, paymentNote: note }, 200, cors);
  }

  // Self-service Redeem Code Activation (atomic single-use + anti-freeload order creation)
  if (method === 'POST' && pathname === '/api/redeem') {
    const user = await getAuthUser(request, env, secret);
    if (!user) return jsonResp({ error: '请先登录后兑换激活码' }, 401, cors);
    if (user.isFrozen) return jsonResp({ error: '账号已被冻结，无法兑换' }, 403, cors);

    const rl = await checkRateLimitD1(env.DB, `redeem:${user.id}:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResp({ error: `兑换尝试过于频繁，请 ${rl.retryAfterSec} 秒后再试` }, 429, cors);

    const body = await readJson(request);
    if (!body.agreedTerms) return jsonResp({ error: '兑换前请勾选同意《虚拟商品防白嫖与退款规则》' }, 400, cors);
    const codeStr = String(body.code || '').trim().toUpperCase();
    if (!codeStr) return jsonResp({ error: '请输入兑换码' }, 400, cors);

    const rc = await env.DB.prepare('SELECT * FROM redeem_codes WHERE code = ?').bind(codeStr).first();
    if (!rc) return jsonResp({ error: '兑换码无效，请核对后重试' }, 404, cors);
    if (rc.status !== 'unused') return jsonResp({ error: rc.status === 'used' ? '该兑换码已被使用' : '该兑换码已作废' }, 409, cors);
    if (rc.expires_at && new Date(rc.expires_at) < new Date()) return jsonResp({ error: '该兑换码已过期' }, 410, cors);

    const now = new Date().toISOString();
    const orderId = `FRY${Date.now().toString().slice(-8)}RDM`;
    const claimRes = await env.DB.prepare(
      "UPDATE redeem_codes SET status = 'used', used_by_user_id = ?, order_id = ?, used_at = ? WHERE id = ? AND status = 'unused'"
    )
      .bind(user.id, orderId, now, rc.id)
      .run();
    const changed = Number(claimRes?.meta?.changes ?? 1);
    if (changed !== 1) return jsonResp({ error: '该兑换码刚刚已被使用' }, 409, cors);

    const tiers = await getSetting(env.DB, 'membershipTiers', []);
    const planId = normalizeTier(rc.plan_id);
    const tier = tiers.find((t) => normalizeTier(t.id) === planId);
    const amountCents = tier ? parsePriceYuan(tier.price) : 0;
    const planName = tier?.name || planId;

    await env.DB.prepare(`
      INSERT INTO orders (
        id, user_id, plan_id, plan_name, billing_type, amount_cents, original_amount_cents,
        redeem_code_id, payment_note, status, channel, agreed_terms_at, agreed_ip, created_at, paid_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', 'redeem_code', ?, ?, ?, ?)
    `)
      .bind(orderId, user.id, planId, planName, rc.billing_type || 'yearly', amountCents, amountCents, rc.id, `兑换码:${rc.channel_tag}`, now, ip, now, now)
      .run();

    const updatedUser = await grantUserMembership(env, user.id, planId, rc.billing_type || 'yearly');
    await env.DB.prepare('INSERT INTO events (id, type, path, anon_id, user_id, source, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(uid('ev'), 'paid', '/pricing', String(body.anonId || user.id), user.id, `兑换码:${rc.channel_tag}`, now)
      .run();

    return jsonResp(
      {
        ok: true,
        user: updatedUser,
        order: { id: orderId, planId, planName, amount: Math.round(amountCents / 100), status: 'paid', channel: 'redeem_code', paidAt: now },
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
    const rl = await checkRateLimitD1(env.DB, `admin_login:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.allowed) return jsonResp({ error: `尝试次数过多，请 ${rl.retryAfterSec} 秒后再试` }, 429, cors);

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
          schemaVersion: 6,
          updatedAt: new Date().toISOString().slice(0, 10),
          site: await getSetting(env.DB, 'site', {}),
          membershipTiers: await getSetting(env.DB, 'membershipTiers', []),
          courseSeries: await getSetting(env.DB, 'courseSeries', DEFAULT_COURSE_SERIES),
          paymentConfig: await getSetting(env.DB, 'paymentConfig', DEFAULT_PAYMENT_CONFIG),
          communityConfig: await getSetting(env.DB, 'communityConfig', DEFAULT_COMMUNITY_CONFIG),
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
      if (Array.isArray(body.courseSeries)) await setSetting(env.DB, 'courseSeries', body.courseSeries);
      if (body.paymentConfig) await setSetting(env.DB, 'paymentConfig', body.paymentConfig);
      if (body.communityConfig) await setSetting(env.DB, 'communityConfig', body.communityConfig);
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
      if (Array.isArray(body.courseSeries)) await setSetting(env.DB, 'courseSeries', body.courseSeries);
      if (body.paymentConfig) await setSetting(env.DB, 'paymentConfig', body.paymentConfig);
      if (body.communityConfig) await setSetting(env.DB, 'communityConfig', body.communityConfig);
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

    // Media library (Aliyun OSS Direct Upload > R2 > D1 Fallback)
    if (method === 'GET' && pathname === '/api/admin/media') {
      const rows = (await env.DB.prepare('SELECT * FROM media_assets ORDER BY created_at DESC').all()).results || [];
      const items = await Promise.all(
        rows.map(async (a) => {
          const isPublicImg = a.kind === 'image' && normalizeTier(a.access_tier) === 'free';
          const publicUrl = a.status === 'ready' && isPublicImg ? `/api/media/public/${encodeURIComponent(a.id)}` : '';
          const previewUrl =
            a.status === 'ready'
              ? isPublicImg
                ? publicUrl
                : (await signPlaybackForAsset(env, a, `admin:${admin.id}`, secret, 1800)).url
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
        })
      );
      return jsonResp({ items, storageDriver: activeStorageDriver }, 200, cors);
    }

    if (method === 'POST' && pathname === '/api/admin/media/presign') {
      const body = await readJson(request);
      const kind = body.kind === 'video' ? 'video' : body.kind === 'file' ? 'file' : 'image';
      const mimeType = String(body.mimeType || '').toLowerCase();
      if (!ALLOWED_MEDIA_MIMES.has(mimeType)) {
        return jsonResp({ error: `不支持的媒体格式：${mimeType}` }, 400, cors);
      }
      const maxFallbackBytes = 12 * 1024 * 1024;
      if (activeStorageDriver === 'cloudflare-d1-media' && Number(body.bytes || 0) > maxFallbackBytes) {
        return jsonResp(
          { error: '尚未配置阿里云 OSS（或 R2），当前临时存储单文件限 12MB；配置阿里云 OSS 后即可浏览器直传 2GB 高清大视频并国内秒开。' },
          413,
          cors
        );
      }
      const assetId = uid(kind === 'video' ? 'vid' : kind === 'file' ? 'pkg' : 'img');
      const filename = String(body.filename || `${assetId}.${kind === 'video' ? 'mp4' : kind === 'file' ? 'zip' : 'jpg'}`);
      const extMatch = filename.match(/\.[a-zA-Z0-9]+$/);
      const ext = extMatch ? extMatch[0] : kind === 'video' ? '.mp4' : kind === 'file' ? '.zip' : '.jpg';
      const ym = new Date().toISOString().slice(0, 7);
      const storageKey = `${kind}s/${ym}/${assetId}${ext}`;
      const accessTier = normalizeTier(body.accessTier || (kind === 'video' ? 'pro' : 'free'));

      await env.DB.prepare(`
        INSERT INTO media_assets (
          id, kind, filename, mime_type, bytes, duration_sec, storage_driver, storage_key,
          access_tier, poster_url, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'uploading', ?)
      `)
        .bind(assetId, kind, filename, mimeType, Number(body.bytes || 0), Number(body.durationSec || 0), activeStorageDriver, storageKey, accessTier, String(body.posterUrl || ''), new Date().toISOString())
        .run();

      await writeAudit(admin.id, 'media_presign', assetId, { kind, filename, driver: activeStorageDriver });

      if (activeStorageDriver === 'aliyun-oss') {
        const uploadUrl = await signAliyunOssUrl(env, { method: 'PUT', objectKey: storageKey, contentType: mimeType, expiresSec: 1800 });
        return jsonResp(
          { assetId, driver: 'aliyun-oss', method: 'PUT', uploadUrl, storageKey, headers: { 'Content-Type': mimeType } },
          200,
          cors
        );
      }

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
          return jsonResp({ error: '未配置阿里云 OSS / R2 前单文件上限 12MB，配置后支持 2GB 视频。' }, 413, cors);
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
      const isPublicImg = asset.kind === 'image' && normalizeTier(asset.access_tier) === 'free';
      const publicUrl = isPublicImg ? `/api/media/public/${encodeURIComponent(assetId)}` : '';
      await env.DB.prepare("UPDATE media_assets SET status = 'ready', bytes = ?, public_url = ? WHERE id = ?").bind(finalBytes, publicUrl, assetId).run();
      const preview = isPublicImg ? { url: publicUrl } : await signMediaUrl(assetId, `admin:${admin.id}`, secret, 1800);
      await writeAudit(admin.id, 'media_uploaded', assetId, { bytes: finalBytes });
      return jsonResp(
        {
          ok: true,
          asset: { id: assetId, kind: asset.kind, filename: asset.filename, bytes: finalBytes, durationSec: asset.duration_sec, accessTier: asset.access_tier, publicUrl, previewUrl: preview.url },
        },
        200,
        cors
      );
    }

    const completeMediaMatch = pathname.match(/^\/api\/admin\/media\/([^/]+)\/complete$/);
    if (method === 'POST' && completeMediaMatch) {
      const assetId = decodeURIComponent(completeMediaMatch[1]);
      const body = await readJson(request);
      const asset = await env.DB.prepare('SELECT * FROM media_assets WHERE id = ?').bind(assetId).first();
      if (!asset) return jsonResp({ error: '媒体不存在' }, 404, cors);
      const isPublicImg = asset.kind === 'image' && normalizeTier(asset.access_tier) === 'free';
      const publicUrl = isPublicImg ? `/api/media/public/${encodeURIComponent(assetId)}` : '';
      await env.DB.prepare("UPDATE media_assets SET status = 'ready', bytes = COALESCE(?, bytes), duration_sec = COALESCE(?, duration_sec), public_url = ? WHERE id = ?")
        .bind(body.bytes ?? null, body.durationSec ?? null, publicUrl, assetId)
        .run();
      const updated = await env.DB.prepare('SELECT * FROM media_assets WHERE id = ?').bind(assetId).first();
      const preview = isPublicImg ? { url: publicUrl } : await signPlaybackForAsset(env, updated, `admin:${admin.id}`, secret, 1800);
      await writeAudit(admin.id, 'media_complete', assetId, { bytes: updated.bytes, driver: updated.storage_driver });
      return jsonResp({ ok: true, asset: { ...updated, publicUrl, previewUrl: preview.url } }, 200, cors);
    }

    const delMediaMatch = pathname.match(/^\/api\/admin\/media\/([^/]+)$/);
    if (method === 'DELETE' && delMediaMatch) {
      const assetId = decodeURIComponent(delMediaMatch[1]);
      const asset = await env.DB.prepare('SELECT * FROM media_assets WHERE id = ?').bind(assetId).first();
      if (asset) {
        if (env.MEDIA_BUCKET && asset.storage_driver === 'cloudflare-r2') {
          await env.MEDIA_BUCKET.delete(asset.storage_key);
        } else if (asset.storage_driver === 'cloudflare-d1-media') {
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
      const sesRows = (await env.DB.prepare('SELECT user_id, COUNT(*) as cnt FROM user_sessions WHERE revoked_at IS NULL GROUP BY user_id').all()).results || [];
      const spentMap = new Map(paidRows.map((r) => [r.user_id, Math.round(Number(r.total || 0) / 100)]));
      const accMap = new Map(accRows.map((r) => [r.user_id, { count: Number(r.cnt || 0), lastAt: r.last_at }]));
      const sesMap = new Map(sesRows.map((r) => [r.user_id, Number(r.cnt || 0)]));
      return jsonResp(
        {
          members: users.map((u) => {
            const eff = computeEffectiveUser(u);
            const acc = accMap.get(u.id) || { count: 0, lastAt: null };
            return { ...eff, spent: spentMap.get(u.id) || 0, unlockCount: acc.count, lastAccessAt: acc.lastAt, activeSessions: sesMap.get(u.id) || 0 };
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
      if (freeze) {
        await env.DB.prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').bind(new Date().toISOString(), userId).run();
      }
      await writeAudit(admin.id, freeze ? 'freeze_member' : 'unfreeze_member', userId, { reason });
      return jsonResp({ ok: true }, 200, cors);
    }

    const resetPwMatch = pathname.match(/^\/api\/admin\/members\/([^/]+)\/reset-password$/);
    if (method === 'POST' && resetPwMatch) {
      const userId = decodeURIComponent(resetPwMatch[1]);
      const body = await readJson(request);
      const tempPassword = String(body.newPassword || '').trim() || randomTempPassword();
      if (tempPassword.length < 8) return jsonResp({ error: '新密码至少 8 位' }, 400, cors);
      const now = new Date().toISOString();
      await env.DB.prepare('UPDATE users SET password_hash = ?, password_updated_at = ? WHERE id = ?')
        .bind(await hashPassword(tempPassword), now, userId)
        .run();
      await env.DB.prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').bind(now, userId).run();
      await writeAudit(admin.id, 'reset_member_password', userId, {});
      return jsonResp({ ok: true, tempPassword }, 200, cors);
    }

    const kickSesMatch = pathname.match(/^\/api\/admin\/members\/([^/]+)\/kick-sessions$/);
    if (method === 'POST' && kickSesMatch) {
      const userId = decodeURIComponent(kickSesMatch[1]);
      await env.DB.prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').bind(new Date().toISOString(), userId).run();
      await writeAudit(admin.id, 'kick_member_sessions', userId, {});
      return jsonResp({ ok: true }, 200, cors);
    }

    const markCommMatch = pathname.match(/^\/api\/admin\/members\/([^/]+)\/mark-community$/);
    if (method === 'POST' && markCommMatch) {
      const userId = decodeURIComponent(markCommMatch[1]);
      const userRow = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first();
      if (!userRow) return jsonResp({ error: '用户不存在' }, 404, cors);
      const user = computeEffectiveUser(userRow);
      const now = new Date().toISOString();
      await env.DB.prepare('UPDATE users SET community_joined_at = ? WHERE id = ?').bind(now, userId).run();
      const latestOrder = await findActivePaidOrder(env, userId);
      await recordConsumption(env, { user, order: latestOrder, resourceType: 'community', resourceId: 'community:admin_verified', resourceTitle: '管理员核销已加入专属社群', request });
      await writeAudit(admin.id, 'mark_community_joined', userId, { orderId: latestOrder?.id || '' });
      return jsonResp({ ok: true }, 200, cors);
    }

    // Redeem Codes Management
    if (method === 'GET' && pathname === '/api/admin/redeem-codes') {
      const rows = (
        await env.DB.prepare(
          'SELECT r.*, u.nickname as used_nickname, u.phone as used_phone FROM redeem_codes r LEFT JOIN users u ON u.id = r.used_by_user_id ORDER BY r.created_at DESC LIMIT 300'
        ).all()
      ).results || [];
      return jsonResp({ codes: rows }, 200, cors);
    }

    if (method === 'POST' && pathname === '/api/admin/redeem-codes') {
      const body = await readJson(request);
      const planId = normalizeTier(body.planId || 'starter');
      if (planId === 'free') return jsonResp({ error: '请选择有效付费档位' }, 400, cors);
      const billingType = body.billingType || (planId === 'pro' ? '3year' : 'yearly');
      const count = Math.max(1, Math.min(100, Number(body.count || 1)));
      const channelTag = String(body.channelTag || '私域').trim().slice(0, 24);
      const batchNote = String(body.batchNote || '').trim().slice(0, 80);
      const expiresDays = Number(body.expiresDays || 0);
      const expiresAt = expiresDays > 0 ? new Date(Date.now() + expiresDays * 86400 * 1000).toISOString() : null;
      const now = new Date().toISOString();
      const prefix = planId === 'vip' ? 'VIP' : planId === 'pro' ? 'PRO' : 'STR';
      const created = [];
      for (let i = 0; i < count; i++) {
        const id = uid('rdm');
        const code = `FRY-${prefix}-${randomCodePart(4)}-${randomCodePart(4)}`;
        await env.DB.prepare(
          'INSERT INTO redeem_codes (id, code, plan_id, billing_type, channel_tag, batch_note, status, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )
          .bind(id, code, planId, billingType, channelTag, batchNote, 'unused', expiresAt, now)
          .run();
        created.push({ id, code, plan_id: planId, billing_type: billingType, channel_tag: channelTag, batch_note: batchNote, status: 'unused', expires_at: expiresAt, created_at: now });
      }
      await writeAudit(admin.id, 'create_redeem_codes', planId, { count, channelTag });
      return jsonResp({ ok: true, codes: created }, 200, cors);
    }

    const voidCodeMatch = pathname.match(/^\/api\/admin\/redeem-codes\/([^/]+)\/void$/);
    if (method === 'POST' && voidCodeMatch) {
      const codeId = decodeURIComponent(voidCodeMatch[1]);
      await env.DB.prepare("UPDATE redeem_codes SET status = 'void' WHERE id = ? AND status = 'unused'").bind(codeId).run();
      await writeAudit(admin.id, 'void_redeem_code', codeId, {});
      return jsonResp({ ok: true }, 200, cors);
    }

    // Tool Licenses & Device Unbind Management
    if (method === 'GET' && pathname === '/api/admin/licenses') {
      const rows = (
        await env.DB.prepare(
          'SELECT l.*, u.nickname as user_nickname, u.phone as user_phone FROM tool_licenses l LEFT JOIN users u ON u.id = l.user_id ORDER BY l.created_at DESC LIMIT 200'
        ).all()
      ).results || [];
      const licenses = await Promise.all(
        rows.map(async (l) => {
          const devices = (
            await env.DB.prepare('SELECT id, machine_id, device_name, first_seen_at, last_seen_at FROM tool_license_devices WHERE license_id = ? AND revoked_at IS NULL')
              .bind(l.id)
              .all()
          ).results || [];
          return { ...l, devices };
        })
      );
      return jsonResp({ licenses }, 200, cors);
    }

    const unbindLicMatch = pathname.match(/^\/api\/admin\/licenses\/([^/]+)\/unbind$/);
    if (method === 'POST' && unbindLicMatch) {
      const licId = decodeURIComponent(unbindLicMatch[1]);
      const body = await readJson(request);
      const now = new Date().toISOString();
      if (body.machineId) {
        await env.DB.prepare('UPDATE tool_license_devices SET revoked_at = ? WHERE license_id = ? AND machine_id = ? AND revoked_at IS NULL')
          .bind(now, licId, String(body.machineId))
          .run();
      } else {
        await env.DB.prepare('UPDATE tool_license_devices SET revoked_at = ? WHERE license_id = ? AND revoked_at IS NULL').bind(now, licId).run();
      }
      await writeAudit(admin.id, 'unbind_license_device', licId, { machineId: body.machineId || 'ALL' });
      return jsonResp({ ok: true }, 200, cors);
    }

    const statusLicMatch = pathname.match(/^\/api\/admin\/licenses\/([^/]+)\/status$/);
    if (method === 'POST' && statusLicMatch) {
      const licId = decodeURIComponent(statusLicMatch[1]);
      const body = await readJson(request);
      const nextStatus = body.status === 'revoked' ? 'revoked' : 'active';
      await env.DB.prepare('UPDATE tool_licenses SET status = ? WHERE id = ?').bind(nextStatus, licId).run();
      await writeAudit(admin.id, 'update_license_status', licId, { status: nextStatus });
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
            discountAmount: Math.round(Number(o.discount_cents || 0) / 100),
            paymentNote: o.payment_note || '',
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
      return new Response(
        JSON.stringify({ ok: true, service: '风人院加密后端 API', health: '/api/health' }),
        { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } }
      );
    } catch (err) {
      console.error(JSON.stringify({ event: 'worker_unhandled_error', message: err?.message || String(err) }));
      return new Response(JSON.stringify({ error: err?.message || '服务端异常' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeadersFor(request, env) },
      });
    }
  },
};
