import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(__dirname, '..');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadEnvFile(path.join(SERVER_ROOT, '.env'));

function getOrCreateSecret(dataDir) {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 24) {
    return process.env.SESSION_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('生产环境必须配置至少 24 位的 SESSION_SECRET 环境变量');
  }
  fs.mkdirSync(dataDir, { recursive: true });
  const secretFile = path.join(dataDir, '.session_secret');
  if (fs.existsSync(secretFile)) {
    return fs.readFileSync(secretFile, 'utf8').trim();
  }
  const secret = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(secretFile, secret, { mode: 0o600 });
  return secret;
}

export function loadConfig(overrides = {}) {
  const dataDir = overrides.dataDir || process.env.DATA_DIR || path.join(SERVER_ROOT, 'data');
  const uploadDir = overrides.uploadDir || process.env.UPLOAD_DIR || path.join(SERVER_ROOT, 'uploads');
  const dbPath = overrides.dbPath || process.env.DB_PATH || path.join(dataDir, 'fengrenyuan.db');
  const sessionSecret = overrides.sessionSecret || getOrCreateSecret(dataDir);

  return {
    nodeEnv: overrides.nodeEnv || process.env.NODE_ENV || 'development',
    port: Number(overrides.port ?? process.env.PORT ?? 8787),
    host: overrides.host || process.env.HOST || '0.0.0.0',
    region: overrides.region || process.env.DEPLOY_REGION || 'cn-aliyun',
    dataDir,
    uploadDir,
    dbPath,
    sessionSecret,
    cookieSecure: (overrides.cookieSecure ?? process.env.COOKIE_SECURE) === 'true' || process.env.NODE_ENV === 'production',
    adminUsername: overrides.adminUsername || process.env.ADMIN_USERNAME || 'admin',
    adminPassword: overrides.adminPassword || process.env.ADMIN_PASSWORD || 'Fengrenyuan@2026',
    allowedOrigins: (overrides.allowedOrigins || process.env.ALLOWED_ORIGINS || 'http://localhost:5175,http://127.0.0.1:5175,https://windwingslab.github.io')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    storageDriver: overrides.storageDriver || process.env.STORAGE_DRIVER || 'local',
    aliyunOss: {
      accessKeyId: process.env.OSS_ACCESS_KEY_ID || '',
      accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || '',
      bucket: process.env.OSS_BUCKET || '',
      endpoint: process.env.OSS_ENDPOINT || 'oss-cn-beijing.aliyuncs.com',
      cdnDomain: process.env.OSS_CDN_DOMAIN || '',
    },
    cloudflareR2: {
      accountId: process.env.R2_ACCOUNT_ID || '',
      accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
      bucket: process.env.R2_BUCKET || '',
      workerBaseUrl: process.env.CF_MEDIA_BASE_URL || '',
      signingSecret: process.env.CF_SIGNING_SECRET || '',
    },
    paymentMode: overrides.paymentMode || process.env.PAYMENT_MODE || 'wecom_manual',
    wecomContact: process.env.WECOM_CONTACT || 'windwingslab',
    wecomQrUrl: process.env.WECOM_QR_URL || '',
    wechatPay: {
      appId: process.env.WECHAT_APPID || '',
      mchId: process.env.WECHAT_MCHID || '',
      apiV3Key: process.env.WECHAT_APIV3_KEY || '',
      certSerial: process.env.WECHAT_CERT_SERIAL || '',
      privateKeyPath: process.env.WECHAT_PRIVATE_KEY_PATH || '',
      notifyUrl: process.env.WECHAT_NOTIFY_URL || '',
    },
    smsDriver: overrides.smsDriver || process.env.SMS_DRIVER || 'disabled',
    aliyunSms: {
      accessKeyId: process.env.ALIYUN_SMS_ACCESS_KEY_ID || '',
      accessKeySecret: process.env.ALIYUN_SMS_ACCESS_KEY_SECRET || '',
      signName: process.env.ALIYUN_SMS_SIGN_NAME || '风人院',
      templateCode: process.env.ALIYUN_SMS_TEMPLATE_CODE || '',
    },
    risk: {
      maxUnlocksPerHour: Number(overrides.maxUnlocksPerHour ?? process.env.RISK_MAX_UNLOCKS_PER_HOUR ?? 15),
      maxUnlocksPerDay: Number(overrides.maxUnlocksPerDay ?? process.env.RISK_MAX_UNLOCKS_PER_DAY ?? 40),
      videoTicketTtlSec: Number(overrides.videoTicketTtlSec ?? process.env.VIDEO_TICKET_TTL_SEC ?? 900),
      refundWindowDays: Number(overrides.refundWindowDays ?? process.env.REFUND_WINDOW_DAYS ?? 7),
    },
  };
}
