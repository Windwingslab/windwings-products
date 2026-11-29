import crypto from 'node:crypto';

export const TIER_RANK = {
  free: 0,
  starter: 1,
  pro: 2,
  vip: 3,
};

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

export function normalizeTier(tier) {
  return LEGACY_TIER_MAP[String(tier || 'free')] || 'free';
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(5).toString('hex')}`;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored) return false;
  if (stored.startsWith('scrypt$')) {
    const [, salt, hashHex] = stored.split('$');
    if (!salt || !hashHex) return false;
    const derived = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  if (stored.startsWith('pbkdf2$')) {
    const [, salt, hashHex] = stored.split('$');
    if (!salt || !hashHex) return false;
    const derived = crypto.pbkdf2Sync(String(password), salt, 100000, 32, 'sha256');
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  return false;
}

function b64urlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function b64urlDecode(str) {
  return Buffer.from(str, 'base64url').toString('utf8');
}

export function signToken(payload, secret, ttlSec = 86400 * 7) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const body = b64urlEncode(JSON.stringify({ ...payload, exp }));
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(b64urlDecode(body));
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function signMediaParams({ assetId, uid: userId, exp }, secret) {
  const msg = `${assetId}:${userId}:${exp}`;
  return crypto.createHmac('sha256', secret).update(msg).digest('base64url');
}

export function verifyMediaParams({ assetId, uid: userId, exp, sig }, secret) {
  if (!assetId || !exp || !sig) return false;
  if (Number(exp) < Math.floor(Date.now() / 1000)) return false;
  const expected = signMediaParams({ assetId, uid: userId || 'anon', exp }, secret);
  const a = Buffer.from(String(sig));
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

export function buildCookie(name, value, { maxAge, secure = false, httpOnly = true, sameSite = 'Lax', path = '/' } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${path}`, `SameSite=${sameSite}`];
  if (httpOnly) parts.push('HttpOnly');
  if (secure) parts.push('Secure');
  if (typeof maxAge === 'number') parts.push(`Max-Age=${maxAge}`);
  return parts.join('; ');
}

export function maskPhone(phone = '') {
  return String(phone).replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
}

export function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  return req.socket?.remoteAddress || 'unknown';
}

export class SlidingRateLimiter {
  constructor() {
    this.buckets = new Map();
  }
  check(key, maxHits, windowMs) {
    const now = Date.now();
    const cutoff = now - windowMs;
    const arr = (this.buckets.get(key) || []).filter((t) => t > cutoff);
    if (arr.length >= maxHits) {
      this.buckets.set(key, arr);
      return { allowed: false, remaining: 0, retryAfterSec: Math.ceil((arr[0] + windowMs - now) / 1000) };
    }
    arr.push(now);
    this.buckets.set(key, arr);
    return { allowed: true, remaining: maxHits - arr.length, retryAfterSec: 0 };
  }
}

/**
 * 严格脱敏付费内容：公开接口绝对不返回付费正文、提示词、风格码或视频直链
 */
export function sanitizePostForPublic(post) {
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
    // 严格剥离付费正文、提示词、风格码和视频链接！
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
