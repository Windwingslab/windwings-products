import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { signMediaParams } from './security.mjs';

function hmacSha256(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function sanitizeFilename(name = 'file') {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._\-\u4e00-\u9fa5]/g, '_');
  return base.slice(0, 120) || 'asset';
}

/**
 * 阿里云 OSS 标准签名 URL（PUT 上传或 GET 短时效防盗链播放）
 */
function signAliyunOssUrl(oss, { method, objectKey, contentType = '', expiresSec = 300 }) {
  const expires = Math.floor(Date.now() / 1000) + expiresSec;
  const canonicalResource = `/${oss.bucket}/${objectKey}`;
  const stringToSign = [method, '', contentType, String(expires), canonicalResource].join('\n');
  const signature = crypto
    .createHmac('sha1', oss.accessKeySecret)
    .update(stringToSign)
    .digest('base64');

  const host = oss.cdnDomain || `${oss.bucket}.${oss.endpoint}`;
  const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/');
  const params = new URLSearchParams({
    OSSAccessKeyId: oss.accessKeyId,
    Expires: String(expires),
    Signature: signature,
  });
  return `https://${host}/${encodedKey}?${params.toString()}`;
}

/**
 * Cloudflare R2 (S3v4) 预签名 URL（海外视频直传 / 短时效播放）
 */
function signR2S3Url(r2, { method, objectKey, expiresSec = 300 }) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const region = 'auto';
  const service = 's3';
  const host = `${r2.accountId}.r2.cloudflarestorage.com`;
  const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/');
  const canonicalUri = `/${r2.bucket}/${encodedKey}`;
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;

  const queryParams = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Credential', `${r2.accessKeyId}/${credentialScope}`],
    ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(expiresSec)],
    ['X-Amz-SignedHeaders', 'host'],
  ];
  const canonicalQuery = queryParams
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQuery,
    `host:${host}\n`,
    'host',
    'UNSIGNED-PAYLOAD',
  ].join('\n');

  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${r2.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  return `https://${host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

export function createStorage(config) {
  fs.mkdirSync(config.uploadDir, { recursive: true });

  return {
    driver: config.storageDriver,

    buildStorageKey(assetId, kind, filename) {
      const safe = sanitizeFilename(filename);
      const ext = path.extname(safe) || (kind === 'video' ? '.mp4' : '.jpg');
      const ym = new Date().toISOString().slice(0, 7);
      return `${kind}s/${ym}/${assetId}${ext}`;
    },

    createUploadPlan({ assetId, kind, filename, mimeType }) {
      const storageKey = this.buildStorageKey(assetId, kind, filename);

      if (config.storageDriver === 'aliyun-oss' && config.aliyunOss.accessKeyId && config.aliyunOss.bucket) {
        const uploadUrl = signAliyunOssUrl(config.aliyunOss, {
          method: 'PUT',
          objectKey: storageKey,
          contentType: mimeType,
          expiresSec: 1800,
        });
        return { driver: 'aliyun-oss', method: 'PUT', uploadUrl, storageKey, headers: { 'Content-Type': mimeType } };
      }

      if (config.storageDriver === 'cloudflare-r2' && config.cloudflareR2.accountId && config.cloudflareR2.bucket) {
        const uploadUrl = signR2S3Url(config.cloudflareR2, {
          method: 'PUT',
          objectKey: storageKey,
          expiresSec: 1800,
        });
        return { driver: 'cloudflare-r2', method: 'PUT', uploadUrl, storageKey, headers: { 'Content-Type': mimeType } };
      }

      // 默认：阿里云 ECS / 本地流式直传接口
      return {
        driver: 'local',
        method: 'PUT',
        uploadUrl: `/api/admin/media/upload/${assetId}`,
        storageKey,
        headers: { 'Content-Type': mimeType },
      };
    },

    resolveLocalPath(storageKey) {
      const full = path.resolve(config.uploadDir, storageKey);
      if (!full.startsWith(path.resolve(config.uploadDir))) {
        throw new Error('Invalid storage key path');
      }
      return full;
    },

    async saveLocalStream(req, storageKey, maxBytes = 2 * 1024 * 1024 * 1024) {
      const dest = this.resolveLocalPath(storageKey);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      let written = 0;
      const ws = fs.createWriteStream(dest);
      return new Promise((resolve, reject) => {
        req.on('data', (chunk) => {
          written += chunk.length;
          if (written > maxBytes) {
            ws.destroy();
            fs.rmSync(dest, { force: true });
            reject(new Error('文件体积超出单文件上传限制'));
            req.destroy();
          }
        });
        req.on('error', (err) => {
          ws.destroy();
          fs.rmSync(dest, { force: true });
          reject(err);
        });
        ws.on('error', reject);
        ws.on('finish', () => resolve({ bytes: written, fullPath: dest }));
        req.pipe(ws);
      });
    },

    deleteLocalAsset(storageKey) {
      try {
        const p = this.resolveLocalPath(storageKey);
        if (fs.existsSync(p)) fs.unlinkSync(p);
      } catch {
        /* ignore */
      }
    },

    /**
     * 为已鉴权用户生成短时效（默认 5 分钟）加密播放/访问地址
     */
    createSignedPlaybackUrl(asset, { userId = 'anon', ttlSec = config.risk.videoTicketTtlSec } = {}) {
      const exp = Math.floor(Date.now() / 1000) + ttlSec;

      if (asset.storage_driver === 'aliyun-oss' && config.aliyunOss.accessKeyId && config.aliyunOss.bucket) {
        return {
          url: signAliyunOssUrl(config.aliyunOss, {
            method: 'GET',
            objectKey: asset.storage_key,
            expiresSec: ttlSec,
          }),
          expiresAt: new Date(exp * 1000).toISOString(),
        };
      }

      if (asset.storage_driver === 'cloudflare-r2' && config.cloudflareR2.bucket) {
        if (config.cloudflareR2.workerBaseUrl && config.cloudflareR2.signingSecret) {
          const sig = signMediaParams({ assetId: asset.storage_key, uid: userId, exp }, config.cloudflareR2.signingSecret);
          const base = config.cloudflareR2.workerBaseUrl.replace(/\/$/, '');
          return {
            url: `${base}/media/${encodeURIComponent(asset.storage_key)}?uid=${encodeURIComponent(userId)}&exp=${exp}&sig=${sig}`,
            expiresAt: new Date(exp * 1000).toISOString(),
          };
        }
        if (config.cloudflareR2.accountId && config.cloudflareR2.accessKeyId) {
          return {
            url: signR2S3Url(config.cloudflareR2, {
              method: 'GET',
              objectKey: asset.storage_key,
              expiresSec: ttlSec,
            }),
            expiresAt: new Date(exp * 1000).toISOString(),
          };
        }
      }

      const sig = signMediaParams({ assetId: asset.id, uid: userId, exp }, config.sessionSecret);
      return {
        url: `/api/media/stream/${asset.id}?uid=${encodeURIComponent(userId)}&exp=${exp}&sig=${sig}`,
        expiresAt: new Date(exp * 1000).toISOString(),
      };
    },

    /**
     * 支持 HTTP Range (206 Partial Content) 的流式视频/媒体分发（带防缓存与内联播放头）
     */
    streamLocalFile(req, res, asset) {
      const fullPath = this.resolveLocalPath(asset.storage_key);
      if (!fs.existsSync(fullPath)) {
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: '媒体文件不存在' }));
        return;
      }
      const stat = fs.statSync(fullPath);
      const total = stat.size;
      const range = req.headers.range;
      const baseHeaders = {
        'Content-Type': asset.mime_type || 'application/octet-stream',
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'private, no-store, max-age=0',
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
      };

      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (!match) {
          res.writeHead(416, { 'Content-Range': `bytes */${total}` });
          res.end();
          return;
        }
        const start = match[1] ? Number(match[1]) : 0;
        const end = match[2] ? Math.min(Number(match[2]), total - 1) : Math.min(start + 2 * 1024 * 1024 - 1, total - 1);
        if (start >= total || start > end) {
          res.writeHead(416, { 'Content-Range': `bytes */${total}` });
          res.end();
          return;
        }
        res.writeHead(206, {
          ...baseHeaders,
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Content-Length': String(end - start + 1),
        });
        fs.createReadStream(fullPath, { start, end }).pipe(res);
      } else {
        res.writeHead(200, {
          ...baseHeaders,
          'Content-Length': String(total),
        });
        fs.createReadStream(fullPath).pipe(res);
      }
    },
  };
}
