import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import worker from '../worker.js';
import {
  INITIAL_SITE_CONTENT,
  INITIAL_TIERS,
  INITIAL_COURSE_SERIES,
  INITIAL_PAYMENT_CONFIG,
  INITIAL_COMMUNITY_CONFIG,
  INITIAL_TOOLS,
  INITIAL_ASSETS,
  INITIAL_LEGAL_DOCS,
  INITIAL_FULL_POSTS,
} from '../../server/src/seed-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaSql = fs.readFileSync(path.resolve(__dirname, '../schema.sql'), 'utf8');

/** Lightweight in-memory D1 + R2 shim backed by real SQLite to verify Worker parity locally */
function createMockD1() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(schemaSql);
  const now = new Date().toISOString();
  const ins = sqlite.prepare('INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?)');
  ins.run('site', JSON.stringify(INITIAL_SITE_CONTENT), now);
  ins.run('membershipTiers', JSON.stringify(INITIAL_TIERS), now);
  ins.run('courseSeries', JSON.stringify(INITIAL_COURSE_SERIES), now);
  ins.run('paymentConfig', JSON.stringify(INITIAL_PAYMENT_CONFIG), now);
  ins.run('communityConfig', JSON.stringify(INITIAL_COMMUNITY_CONFIG), now);
  ins.run(
    'tools',
    JSON.stringify(INITIAL_TOOLS.map((t) => ({ ...t, downloadUrl: `https://dl.secret.example/${t.id}.zip` }))),
    now
  );
  ins.run(
    'assets',
    JSON.stringify(
      INITIAL_ASSETS.map((a) => ({
        ...a,
        deliveryUrl: `https://pan.secret.example/${a.id}`,
        deliveryPasscode: 'WIND88',
      }))
    ),
    now
  );
  ins.run('legalDocs', JSON.stringify(INITIAL_LEGAL_DOCS), now);
  const insPost = sqlite.prepare(`
    INSERT INTO posts (id, category, series_id, issue_number, date, title, subtitle, tags_json, access_tier, cover_gradient, cover_image, prompt_code, style_ref_code, read_minutes, content_blocks_json, preview_block_count, status, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?)
  `);
  INITIAL_FULL_POSTS.forEach((p, i) => {
    insPost.run(
      p.id,
      p.category,
      p.category === 'awakening_course' ? 'awakening' : '',
      p.issueNumber,
      p.date,
      p.title,
      p.subtitle,
      JSON.stringify(p.tags || []),
      p.accessTier,
      p.coverGradient || '',
      p.coverImage || '',
      p.promptCode || '',
      p.styleRefCode || '',
      p.readMinutes || 5,
      JSON.stringify(p.contentBlocks || []),
      p.previewBlockCount ?? 1,
      i,
      now,
      now
    );
  });
  return {
    close: () => sqlite.close(),
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...params) {
          args = params;
          return stmt;
        },
        async first() {
          const row = sqlite.prepare(sql).get(...args);
          return row === undefined ? null : row;
        },
        async all() {
          return { results: sqlite.prepare(sql).all(...args) };
        },
        async run() {
          const info = sqlite.prepare(sql).run(...args);
          return { success: true, meta: { changes: Number(info.changes ?? 0) } };
        },
      };
      return stmt;
    },
  };
}

function createMockR2() {
  const store = new Map();
  return {
    async put(key, body, opts = {}) {
      const buf = body instanceof ReadableStream ? Buffer.from(await new Response(body).arrayBuffer()) : Buffer.from(body || '');
      store.set(key, { buf, httpMetadata: opts.httpMetadata || {} });
      return { key, size: buf.length };
    },
    async get(key, opts = {}) {
      const entry = store.get(key);
      if (!entry) return null;
      let start = 0;
      let end = entry.buf.length - 1;
      let ranged = false;
      const rangeHeader = opts.range instanceof Headers ? opts.range.get('Range') : null;
      if (rangeHeader) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
        if (m) {
          start = m[1] ? Number(m[1]) : 0;
          end = m[2] ? Math.min(Number(m[2]), entry.buf.length - 1) : entry.buf.length - 1;
          ranged = true;
        }
      }
      const slice = entry.buf.subarray(start, end + 1);
      return {
        size: entry.buf.length,
        range: ranged ? { offset: start, length: slice.length } : undefined,
        body: slice,
        writeHttpMetadata(headers) {
          if (entry.httpMetadata.contentType) headers.set('Content-Type', entry.httpMetadata.contentType);
        },
      };
    },
    async delete(key) {
      store.delete(key);
    },
  };
}

function extractCookie(res, prev = '') {
  const raw = res.headers.get('Set-Cookie');
  const jar = new Map();
  if (prev) {
    for (const part of prev.split(';')) {
      const idx = part.indexOf('=');
      if (idx > 0) jar.set(part.slice(0, idx).trim(), part.slice(idx + 1).trim());
    }
  }
  if (raw) {
    const first = raw.split(';')[0];
    const idx = first.indexOf('=');
    if (idx > 0) jar.set(first.slice(0, idx).trim(), first.slice(idx + 1).trim());
  }
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
}

test('Cloudflare Worker + D1 + OSS/R2 商业化全链路安全、密码登录、2设备互踢、兑换码、补差价与软件验真测试', async (t) => {
  const DB = createMockD1();
  const MEDIA_BUCKET = createMockR2();
  const env = {
    DB,
    MEDIA_BUCKET,
    SESSION_SECRET: 'cf-worker-test-secret-key-at-least-32-chars',
    ADMIN_USERNAME: 'admin',
    ADMIN_PASSWORD: 'CfAdminPassword!2026',
    ALLOWED_ORIGINS: 'https://windwingslab.github.io',
    PAYMENT_MODE: 'wecom_manual',
    WECOM_CONTACT: 'windwingslab',
    SMS_DRIVER: 'disabled',
    RISK_MAX_UNLOCKS_PER_HOUR: '15',
    RISK_MAX_UNLOCKS_PER_DAY: '40',
    VIDEO_TICKET_TTL_SEC: '900',
    REFUND_WINDOW_DAYS: '7',
  };
  const ctx = { waitUntil: () => {} };
  const call = (p, init = {}) => worker.fetch(new Request(`https://fengrenyuan.workers.dev${p}`, init), env, ctx);

  t.after(() => DB.close());

  // 1. 公开 CMS 零泄露（付费提示词、工具下载地址、素材网盘提取码、社群配置均不泄露）
  const pubRes = await call('/api/public/cms');
  assert.equal(pubRes.status, 200);
  const pubText = await pubRes.text();
  assert.equal(pubText.includes('--sref 7020551024'), false);
  assert.equal(pubText.includes('dl.secret.example'), false, '公开接口不得泄露工具下载链接');
  assert.equal(pubText.includes('pan.secret.example'), false, '公开接口不得泄露素材网盘链接');
  assert.equal(pubText.includes('WIND88'), false, '公开接口不得泄露网盘提取码');
  const pubJson = JSON.parse(pubText);
  assert.equal(pubJson.communityConfig, undefined, '公开接口不得泄露社群配置');
  assert.ok(pubJson.courseSeries.length >= 2);

  // 2. 彻底关闭调试短信漏洞
  const smsBlocked = await call('/api/auth/send-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '13900139000' }),
  });
  assert.equal(smsBlocked.status, 503);
  assert.equal((await smsBlocked.json()).devCode, undefined);

  // 3. 管理员登录 + 永久公开封面图上传（不过期） + R2 加密视频上传 & Referer 拦截
  const adminLoginRes = await call('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'CfAdminPassword!2026' }),
  });
  assert.equal(adminLoginRes.status, 200);
  const adminCookie = extractCookie(adminLoginRes);

  const imgPresign = await (
    await call('/api/admin/media/presign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ kind: 'image', filename: 'cover.jpg', mimeType: 'image/jpeg', accessTier: 'free' }),
    })
  ).json();
  const imgUp = await (
    await call(imgPresign.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'image/jpeg', Cookie: adminCookie },
      body: Buffer.from('FAKE_JPEG_BYTES_12345'),
    })
  ).json();
  assert.ok(imgUp.asset.publicUrl.startsWith('/api/media/public/'), '免费公开图片必须返回永久 publicUrl');
  const pubImgResp = await call(imgUp.asset.publicUrl);
  assert.equal(pubImgResp.status, 200);

  const vidPresign = await (
    await call('/api/admin/media/presign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ kind: 'video', filename: 'cf-demo.mp4', mimeType: 'video/mp4', accessTier: 'pro' }),
    })
  ).json();
  const vidUp = await (
    await call(vidPresign.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'video/mp4', Cookie: adminCookie },
      body: Buffer.from('FAKE_R2_VIDEO_BYTES_ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
    })
  ).json();
  // 付费视频禁止走 /api/media/public 绕过
  const pirateVid = await call(`/api/media/public/${vidPresign.assetId}`);
  assert.equal(pirateVid.status, 403);

  const okStream = await call(vidUp.asset.previewUrl, {
    headers: { Range: 'bytes=0-9', Referer: 'https://fengrenyuan.workers.dev/' },
  });
  assert.equal(okStream.status, 206);
  const badRef = await call(vidUp.asset.previewUrl, { headers: { Referer: 'https://evil-pirate.example/' } });
  assert.equal(badRef.status, 403);

  // 4. 阿里云 OSS 预签名直传能力验证（仅当配置 OSS 环境变量时自动切换）
  const ossEnv = { ...env, OSS_ACCESS_KEY_ID: 'LTAI_TEST', OSS_ACCESS_KEY_SECRET: 'SECRET_TEST_12345', OSS_BUCKET: 'fry-media-bj', OSS_ENDPOINT: 'oss-cn-beijing.aliyuncs.com' };
  const ossPresign = await (
    await worker.fetch(
      new Request('https://fengrenyuan.workers.dev/api/admin/media/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ kind: 'video', filename: 'big-course.mp4', mimeType: 'video/mp4', accessTier: 'pro' }),
      }),
      ossEnv,
      ctx
    )
  ).json();
  assert.equal(ossPresign.driver, 'aliyun-oss');
  assert.ok(ossPresign.uploadUrl.startsWith('https://fry-media-bj.oss-cn-beijing.aliyuncs.com/'));
  assert.ok(ossPresign.uploadUrl.includes('Signature='));

  // 5. 手机号 + 密码注册登录 + 2 台设备同时在线互踢
  const regRes = await call('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/120' },
    body: JSON.stringify({ phone: '13900139001', password: 'MySecretPassword99', nickname: '测试学员', agreeTerms: true }),
  });
  assert.equal(regRes.status, 200);
  const cookieDev1 = extractCookie(regRes);

  const loginDev2 = await call('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) MicroMessenger' },
    body: JSON.stringify({ phone: '13900139001', password: 'MySecretPassword99' }),
  });
  assert.equal(loginDev2.status, 200);
  const cookieDev2 = extractCookie(loginDev2);
  assert.equal((await loginDev2.json()).evictedOldDevice, false);

  // 第 3 台设备登录 -> 自动挤掉第 1 台设备
  const loginDev3 = await call('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) Edg/120' },
    body: JSON.stringify({ phone: '13900139001', password: 'MySecretPassword99' }),
  });
  assert.equal(loginDev3.status, 200);
  const dev3Body = await loginDev3.json();
  assert.equal(dev3Body.evictedOldDevice, true);
  const cookieDev3 = extractCookie(loginDev3);

  const meDev1 = await (await call('/api/auth/me', { headers: { Cookie: cookieDev1 } })).json();
  assert.equal(meDev1.user, null);
  assert.equal(meDev1.evicted, true, '第 1 台设备应被自动踢下线');

  const meDev2 = await (await call('/api/auth/me', { headers: { Cookie: cookieDev2 } })).json();
  assert.ok(meDev2.user, '第 2 台设备应仍在线');

  // 6. 兑换码批量生成 + 原子一次性核销（开通 starter ¥268）
  const genRes = await (
    await call('/api/admin/redeem-codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ planId: 'starter', count: 2, channelTag: '小红书' }),
    })
  ).json();
  assert.equal(genRes.codes.length, 2);
  const code1 = genRes.codes[0].code;

  const redeemOk = await call('/api/redeem', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieDev3 },
    body: JSON.stringify({ code: code1, agreedTerms: true }),
  });
  assert.equal(redeemOk.status, 200);
  assert.equal((await redeemOk.json()).user.tier, 'starter');

  // 同一兑换码重复兑换 -> 409
  const redeemDup = await call('/api/redeem', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieDev3 },
    body: JSON.stringify({ code: code1, agreedTerms: true }),
  });
  assert.equal(redeemDup.status, 409);

  // 7. 有效期内自动补差价升级（starter ¥268 -> pro ¥698，实付应为 ¥430）
  const quoteRes = await (await call('/api/orders/upgrade-quote?planId=pro', { headers: { Cookie: cookieDev3 } })).json();
  assert.equal(quoteRes.quote.isUpgrade, true);
  assert.equal(quoteRes.quote.creditAmount, 268);
  assert.equal(quoteRes.quote.payableAmount, 430);

  const upOrderRes = await (
    await call('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieDev3 },
      body: JSON.stringify({ planId: 'pro', agreedTerms: true }),
    })
  ).json();
  assert.equal(upOrderRes.order.amount, 430);
  const noteRes = await call(`/api/orders/${upOrderRes.order.id}/payment-note`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieDev3 },
    body: JSON.stringify({ paymentNote: '微信昵称-测试小明 已转430' }),
  });
  assert.equal(noteRes.status, 200);

  // 管理员确认升级订单
  const confirmUp = await call(`/api/admin/orders/${upOrderRes.order.id}/confirm`, { method: 'POST', headers: { Cookie: adminCookie } });
  assert.equal(confirmUp.status, 200);

  // 8. 工具授权领取 + 桌面软件联网验真（限绑 2 台机器 + 后台解绑）
  const claim409 = await call('/api/tools/prompt-atlas/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieDev3 },
    body: JSON.stringify({ confirmConsumption: false }),
  });
  assert.equal(claim409.status, 409, '首次领取工具前需防白嫖二次确认');

  const claimOk = await (
    await call('/api/tools/prompt-atlas/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieDev3 },
      body: JSON.stringify({ confirmConsumption: true }),
    })
  ).json();
  const licKey = claimOk.license.license_key;
  assert.equal(claimOk.download.url, 'https://dl.secret.example/prompt-atlas.zip');

  const v1 = await call('/api/licenses/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ licenseKey: licKey, toolId: 'prompt-atlas', machineId: 'MAC-01', deviceName: 'MacBook Pro' }),
  });
  assert.equal(v1.status, 200);
  const v2 = await call('/api/licenses/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ licenseKey: licKey, toolId: 'prompt-atlas', machineId: 'WIN-02', deviceName: 'Workstation' }),
  });
  assert.equal(v2.status, 200);
  const v3 = await call('/api/licenses/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ licenseKey: licKey, toolId: 'prompt-atlas', machineId: 'MAC-03', deviceName: 'Third Mac' }),
  });
  assert.equal(v3.status, 403);
  assert.equal((await v3.json()).code, 'DEVICE_LIMIT_EXCEEDED');

  // 后台解绑 MAC-01 后第 3 台机器可正常激活
  const unbind = await call(`/api/admin/licenses/${claimOk.license.id}/unbind`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ machineId: 'MAC-01' }),
  });
  assert.equal(unbind.status, 200);
  const v3After = await call('/api/licenses/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ licenseKey: licKey, toolId: 'prompt-atlas', machineId: 'MAC-03', deviceName: 'Third Mac' }),
  });
  assert.equal(v3After.status, 200);

  // 9. 素材领取、社群活码领取、学习进度保存、单篇公开元数据
  const assetOk = await (
    await call('/api/assets/texture-master-pack/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieDev3 },
      body: JSON.stringify({ confirmConsumption: true }),
    })
  ).json();
  assert.equal(assetOk.asset.deliveryPasscode, 'WIND88');

  const commOk = await (
    await call('/api/community/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieDev3 },
      body: JSON.stringify({ tier: 'starter', confirmConsumption: true }),
    })
  ).json();
  assert.equal(commOk.community.wecomId, 'windwingslab');

  const progSave = await call('/api/progress', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: cookieDev3 },
    body: JSON.stringify({ postId: 'awakening-02', completed: true, videoPositionSec: 345 }),
  });
  assert.equal(progSave.status, 200);
  const progList = await (await call('/api/progress', { headers: { Cookie: cookieDev3 } })).json();
  assert.equal(progList.items[0].videoPositionSec, 345);

  const singlePost = await (await call('/api/posts/awakening-02')).json();
  assert.equal(singlePost.post.locked, true);
  assert.equal(singlePost.post.seriesId, 'awakening');
});
