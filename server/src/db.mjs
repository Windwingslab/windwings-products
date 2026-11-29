import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { normalizeTier, TIER_RANK } from './security.mjs';

function ensureColumns(db, table, columns) {
  const existing = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name));
  for (const [col, def] of columns) {
    if (!existing.has(col)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
    }
  }
}

export function openDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      series_id TEXT DEFAULT '',
      issue_number TEXT NOT NULL,
      date TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      tags_json TEXT NOT NULL DEFAULT '[]',
      access_tier TEXT NOT NULL DEFAULT 'free',
      cover_gradient TEXT NOT NULL DEFAULT '',
      cover_image TEXT DEFAULT '',
      cover_asset_id TEXT DEFAULT '',
      prompt_code TEXT DEFAULT '',
      style_ref_code TEXT DEFAULT '',
      video_asset_id TEXT DEFAULT '',
      video_url TEXT DEFAULT '',
      video_duration INTEGER DEFAULT 0,
      read_minutes INTEGER NOT NULL DEFAULT 5,
      content_blocks_json TEXT NOT NULL DEFAULT '[]',
      preview_block_count INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'published',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      bytes INTEGER NOT NULL DEFAULT 0,
      duration_sec INTEGER NOT NULL DEFAULT 0,
      storage_driver TEXT NOT NULL DEFAULT 'local',
      storage_key TEXT NOT NULL,
      public_url TEXT DEFAULT '',
      access_tier TEXT NOT NULL DEFAULT 'free',
      poster_url TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'ready',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'owner',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      phone TEXT UNIQUE NOT NULL,
      password_hash TEXT DEFAULT '',
      password_updated_at TEXT,
      nickname TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT '直接访问',
      tier TEXT NOT NULL DEFAULT 'free',
      tier_expires_at TEXT,
      is_lifetime INTEGER NOT NULL DEFAULT 0,
      is_frozen INTEGER NOT NULL DEFAULT 0,
      freeze_reason TEXT DEFAULT '',
      community_joined_at TEXT,
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS user_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_jti TEXT UNIQUE NOT NULL,
      device_label TEXT NOT NULL DEFAULT '未知设备',
      user_agent TEXT DEFAULT '',
      ip TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      revoked_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id, revoked_at, created_at);

    CREATE TABLE IF NOT EXISTS auth_rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL DEFAULT 0,
      reset_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sms_codes (
      id TEXT PRIMARY KEY,
      phone TEXT NOT NULL,
      code TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      ip TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      plan_id TEXT NOT NULL,
      plan_name TEXT NOT NULL,
      billing_type TEXT NOT NULL DEFAULT 'yearly',
      amount_cents INTEGER NOT NULL,
      original_amount_cents INTEGER DEFAULT 0,
      discount_cents INTEGER NOT NULL DEFAULT 0,
      upgrade_from_order_id TEXT DEFAULT '',
      redeem_code_id TEXT DEFAULT '',
      payment_note TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      channel TEXT NOT NULL DEFAULT 'wecom_manual',
      provider_txn_id TEXT DEFAULT '',
      agreed_terms_at TEXT NOT NULL,
      agreed_ip TEXT DEFAULT '',
      consumed_at TEXT,
      consumption_count INTEGER NOT NULL DEFAULT 0,
      refund_reason TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      paid_at TEXT,
      refunded_at TEXT
    );

    CREATE TABLE IF NOT EXISTS redeem_codes (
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
    );

    CREATE INDEX IF NOT EXISTS idx_redeem_codes_status ON redeem_codes(status, created_at);

    CREATE TABLE IF NOT EXISTS content_access_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      order_id TEXT DEFAULT '',
      resource_type TEXT NOT NULL,
      resource_id TEXT NOT NULL,
      resource_title TEXT NOT NULL DEFAULT '',
      ip TEXT DEFAULT '',
      user_agent TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_access_user_time ON content_access_logs(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_access_order ON content_access_logs(order_id);

    CREATE TABLE IF NOT EXISTS tool_licenses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      tool_id TEXT NOT NULL,
      tool_name TEXT NOT NULL DEFAULT '',
      license_key TEXT UNIQUE NOT NULL,
      max_devices INTEGER NOT NULL DEFAULT 2,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      expires_at TEXT
    );

    CREATE TABLE IF NOT EXISTS tool_license_devices (
      id TEXT PRIMARY KEY,
      license_id TEXT NOT NULL,
      machine_id TEXT NOT NULL,
      device_name TEXT NOT NULL DEFAULT '桌面设备',
      first_seen_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      revoked_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_license_devices ON tool_license_devices(license_id, revoked_at);

    CREATE TABLE IF NOT EXISTS learning_progress (
      user_id TEXT NOT NULL,
      post_id TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      video_position_sec INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, post_id)
    );

    CREATE TABLE IF NOT EXISTS risk_alerts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      phone TEXT DEFAULT '',
      alert_type TEXT NOT NULL,
      detail TEXT NOT NULL,
      ip TEXT DEFAULT '',
      resolved INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      path TEXT NOT NULL,
      anon_id TEXT NOT NULL,
      user_id TEXT,
      source TEXT NOT NULL DEFAULT '直接访问',
      ts TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_events_ts ON events(ts);

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT DEFAULT '',
      detail TEXT DEFAULT '',
      ip TEXT DEFAULT '',
      ts TEXT NOT NULL
    );
  `);

  // Safe idempotent column migrations for existing DB files
  ensureColumns(db, 'posts', [
    ['series_id', "TEXT DEFAULT ''"],
    ['cover_asset_id', "TEXT DEFAULT ''"],
  ]);
  ensureColumns(db, 'users', [
    ['password_hash', "TEXT DEFAULT ''"],
    ['password_updated_at', 'TEXT'],
    ['community_joined_at', 'TEXT'],
  ]);
  ensureColumns(db, 'orders', [
    ['discount_cents', 'INTEGER NOT NULL DEFAULT 0'],
    ['upgrade_from_order_id', "TEXT DEFAULT ''"],
    ['redeem_code_id', "TEXT DEFAULT ''"],
    ['payment_note', "TEXT DEFAULT ''"],
  ]);
  ensureColumns(db, 'tool_licenses', [['max_devices', 'INTEGER NOT NULL DEFAULT 2']]);

  return db;
}

export function rowToPost(row) {
  if (!row) return null;
  const category = row.category || 'daily_topic';
  const seriesId = row.series_id || (category === 'awakening_course' ? 'awakening' : '');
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
    coverImage: row.cover_image || undefined,
    coverAssetId: row.cover_asset_id || undefined,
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

export function upsertPost(db, post, sortOrder = 0) {
  const now = new Date().toISOString();
  const category = post.category || 'daily_topic';
  const seriesId = post.seriesId || (category === 'awakening_course' ? 'awakening' : '');
  const stmt = db.prepare(`
    INSERT INTO posts (
      id, category, series_id, issue_number, date, title, subtitle, tags_json, access_tier,
      cover_gradient, cover_image, cover_asset_id, prompt_code, style_ref_code, video_asset_id, video_url,
      video_duration, read_minutes, content_blocks_json, preview_block_count, status, sort_order,
      created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?
    )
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
  `);
  stmt.run(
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
    post.coverImage || '',
    post.coverAssetId || '',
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
  );
}

export function getSetting(db, key, fallback = null) {
  const row = db.prepare('SELECT value_json FROM site_settings WHERE key = ?').get(key);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value_json);
  } catch {
    return fallback;
  }
}

export function setSetting(db, key, value) {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json, updated_at=excluded.updated_at
  `).run(key, JSON.stringify(value), now);
}

export function computeEffectiveUser(row) {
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

export function userMeetsTier(user, requiredTier) {
  const req = normalizeTier(requiredTier);
  if (req === 'free') return true;
  if (!user || user.isFrozen) return false;
  return TIER_RANK[normalizeTier(user.tier)] >= TIER_RANK[req];
}

export function computeOrderRefundStatus(order, refundWindowDays = 7) {
  if (!order || order.status !== 'paid') {
    return { eligible: false, reason: '非已支付订单' };
  }
  if (order.consumed_at || Number(order.consumption_count || 0) > 0) {
    return {
      eligible: false,
      reason: `已消费交付（首次解锁于 ${order.consumed_at}，累计 ${order.consumption_count} 次），依据虚拟商品防白嫖规则不支持无理由退款`,
    };
  }
  const paidMs = new Date(order.paid_at || order.created_at).getTime();
  const ageDays = (Date.now() - paidMs) / (1000 * 60 * 60 * 24);
  if (ageDays > refundWindowDays) {
    return { eligible: false, reason: `已超过 ${refundWindowDays} 天未消费保护期` };
  }
  return { eligible: true, reason: `未消费且在 ${refundWindowDays} 天保护期内，可申请全额退款` };
}
