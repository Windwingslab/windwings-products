/**
 * Cloudflare Worker · 海外加速边缘节点（API 透明代理 + R2 短时效防盗链视频流分发）
 * 部署前先在 Cloudflare 控制台或 wrangler 设置：
 *   wrangler secret put CF_SIGNING_SECRET
 *   wrangler secret put ORIGIN_API_BASE
 */

async function verifySignature(key, uid, exp, sig, secret) {
  if (!key || !exp || !sig) return false;
  if (Number(exp) < Math.floor(Date.now() / 1000)) return false;
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(`${key}:${uid}:${exp}`));
  const expected = btoa(String.fromCharCode(...new Uint8Array(mac)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return expected === sig;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. 海外 R2 加密视频分发（验证 HMAC 签名 + 过期时间 + Referer 防盗链）
    if (url.pathname.startsWith('/media/')) {
      const key = decodeURIComponent(url.pathname.slice('/media/'.length));
      const uid = url.searchParams.get('uid') || 'anon';
      const exp = url.searchParams.get('exp');
      const sig = url.searchParams.get('sig');

      const ok = await verifySignature(key, uid, exp, sig, env.CF_SIGNING_SECRET || '');
      if (!ok) return new Response('Forbidden: invalid or expired media ticket', { status: 403 });

      const allowed = (env.ALLOWED_REFERERS || '').split(',').map((s) => s.trim()).filter(Boolean);
      const ref = request.headers.get('Referer');
      if (ref && allowed.length) {
        try {
          const origin = new URL(ref).origin;
          if (!allowed.includes(origin)) return new Response('Forbidden: hotlink blocked', { status: 403 });
        } catch {
          return new Response('Forbidden', { status: 403 });
        }
      }

      const rangeHeader = request.headers.get('Range');
      const object = await env.MEDIA_BUCKET.get(key, rangeHeader ? { range: request.headers } : undefined);
      if (!object) return new Response('Not Found', { status: 404 });

      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set('Accept-Ranges', 'bytes');
      headers.set('Cache-Control', 'private, no-store');
      headers.set('Content-Disposition', 'inline');

      if (object.range && 'offset' in object.range) {
        const start = object.range.offset;
        const end = start + object.range.length - 1;
        headers.set('Content-Range', `bytes ${start}-${end}/${object.size}`);
        headers.set('Content-Length', String(object.range.length));
        return new Response(object.body, { status: 206, headers });
      }
      headers.set('Content-Length', String(object.size));
      return new Response(object.body, { status: 200, headers });
    }

    // 2. 其他 /api/* 请求边缘透传到国内阿里云主后端（保留 Cookie）
    if (url.pathname.startsWith('/api/') && env.ORIGIN_API_BASE) {
      const target = new URL(url.pathname + url.search, env.ORIGIN_API_BASE);
      return fetch(new Request(target.toString(), request));
    }

    return new Response('Fengrenyuan Global Edge Ready', { status: 200 });
  },
};
