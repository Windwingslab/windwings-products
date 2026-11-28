-- 风人院 Cloudflare D1 数据库结构（与阿里云 Node 22 server/src/db.mjs 100% 一致，支持无缝互迁）

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  issue_number TEXT NOT NULL,
  date TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  access_tier TEXT NOT NULL DEFAULT 'free',
  cover_gradient TEXT NOT NULL DEFAULT '',
  cover_image TEXT DEFAULT '',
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
  storage_driver TEXT NOT NULL DEFAULT 'cloudflare-r2',
  storage_key TEXT NOT NULL,
  public_url TEXT DEFAULT '',
  access_tier TEXT NOT NULL DEFAULT 'free',
  poster_url TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ready',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS media_blobs (
  asset_id TEXT NOT NULL,
  chunk_idx INTEGER NOT NULL,
  data_b64 TEXT NOT NULL,
  PRIMARY KEY (asset_id, chunk_idx)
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
  nickname TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '直接访问',
  tier TEXT NOT NULL DEFAULT 'free',
  tier_expires_at TEXT,
  is_lifetime INTEGER NOT NULL DEFAULT 0,
  is_frozen INTEGER NOT NULL DEFAULT 0,
  freeze_reason TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  last_login_at TEXT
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
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL,
  expires_at TEXT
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
