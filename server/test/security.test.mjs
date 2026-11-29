import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createAppServer } from '../src/server.mjs';

function cookieHeaderFrom(res, prev = '') {
  const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const jar = new Map();
  if (prev) {
    for (const part of prev.split(';')) {
      const idx = part.indexOf('=');
      if (idx > 0) jar.set(part.slice(0, idx).trim(), part.slice(idx + 1).trim());
    }
  }
  for (const sc of setCookies) {
    const first = sc.split(';')[0];
    const idx = first.indexOf('=');
    if (idx > 0) jar.set(first.slice(0, idx).trim(), first.slice(idx + 1).trim());
  }
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
}

test('风人院阿里云后端：全栈安全、密码登录、2设备防共享、防破解、防白嫖、补差价、兑换码与软件验真测试', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fry-test-'));
  const { server, db } = createAppServer({
    nodeEnv: 'test',
    dbPath: path.join(tmpDir, 'test.db'),
    dataDir: tmpDir,
    uploadDir: path.join(tmpDir, 'uploads'),
    sessionSecret: 'test-secret-key-at-least-32-chars-long-001',
    adminUsername: 'admin',
    adminPassword: 'TestAdminPassword!2026',
    maxUnlocksPerHour: 2,
    maxUnlocksPerDay: 5,
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // 1. 公开接口零泄露测试
  const pubRes = await fetch(`${base}/api/public/cms`);
  assert.equal(pubRes.status, 200);
  const pubText = await pubRes.text();
  assert.equal(pubText.includes('--sref 7020551024'), false, '公开 CMS 绝对不能包含付费风格码');
  assert.equal(pubText.includes('五段式结构化槽位'), false, '公开 CMS 绝对不能包含付费正文');
  const pubData = JSON.parse(pubText);
  const paidPost = pubData.posts.find((p) => p.id === 'awakening-02');
  assert.equal(paidPost.locked, true);
  assert.equal(paidPost.promptCode, undefined);
  assert.equal(paidPost.videoUrl, undefined);
  assert.ok(paidPost.contentBlocks.length <= 1);
  assert.equal(pubData.communityConfig, undefined);

  // 2. 调试验证码接口必须关闭 (503) 且不泄露 devCode
  const smsRes = await fetch(`${base}/api/auth/send-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '13800138000' }),
  });
  assert.equal(smsRes.status, 503);
  assert.equal((await smsRes.json()).devCode, undefined);

  // 3. 未鉴权访问管理接口全部 401
  for (const route of ['/api/admin/cms', '/api/admin/members', '/api/admin/orders', '/api/admin/security', '/api/admin/redeem-codes', '/api/admin/licenses']) {
    const r = await fetch(`${base}${route}`);
    assert.equal(r.status, 401, `${route} 必须拦截未登录请求`);
  }

  // 4. 管理员登录 & 上传公开图片（永久 URL）+ 加密课程视频
  const adminLoginRes = await fetch(`${base}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'TestAdminPassword!2026' }),
  });
  assert.equal(adminLoginRes.status, 200);
  const adminCookie = cookieHeaderFrom(adminLoginRes);

  const imgPresign = await (
    await fetch(`${base}/api/admin/media/presign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ kind: 'image', filename: 'cover.png', mimeType: 'image/png', accessTier: 'free' }),
    })
  ).json();
  const imgUp = await (
    await fetch(`${base}${imgPresign.uploadUrl}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'image/png', Cookie: adminCookie },
      body: Buffer.from('FAKE_PNG_DATA'),
    })
  ).json();
  assert.ok(imgUp.asset.publicUrl.startsWith('/api/media/public/'));
  assert.equal((await fetch(`${base}${imgUp.asset.publicUrl}`)).status, 200);

  const presignRes = await fetch(`${base}/api/admin/media/presign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ kind: 'video', filename: 'lesson02.mp4', mimeType: 'video/mp4', accessTier: 'pro', durationSec: 120 }),
  });
  assert.equal(presignRes.status, 200);
  const presign = await presignRes.json();

  const fakeMp4 = Buffer.from('00000018667479706d703432000000006d70343269736f6dFAKEVIDEOSTREAMDATA1234567890', 'utf8');
  const uploadRes = await fetch(`${base}${presign.uploadUrl}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'video/mp4', Cookie: adminCookie },
    body: fakeMp4,
  });
  assert.equal(uploadRes.status, 200);

  // 付费视频禁止通过 /api/media/public 访问
  assert.equal((await fetch(`${base}/api/media/public/${presign.assetId}`)).status, 403);

  // 把视频绑定到付费课 awakening-02
  const adminCms = await (await fetch(`${base}/api/admin/cms`, { headers: { Cookie: adminCookie } })).json();
  adminCms.posts = adminCms.posts.map((p) =>
    p.id === 'awakening-02' ? { ...p, videoAssetId: presign.assetId, videoDuration: 120 } : p
  );
  assert.equal(
    (
      await fetch(`${base}/api/admin/cms`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify(adminCms),
      })
    ).status,
    200
  );

  // 5. 新用户密码注册 + 2 台设备互踢 + 付费前拦截
  const userRegRes = await fetch(`${base}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mac Chrome' },
    body: JSON.stringify({ phone: '13800138000', password: 'UserPass!2026', nickname: '测试学员', agreeTerms: true }),
  });
  assert.equal(userRegRes.status, 200);
  const userCookie1 = cookieHeaderFrom(userRegRes);

  const login2 = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'iPhone Safari' },
    body: JSON.stringify({ phone: '13800138000', password: 'UserPass!2026' }),
  });
  assert.equal(login2.status, 200);

  const login3 = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Windows Edge' },
    body: JSON.stringify({ phone: '13800138000', password: 'UserPass!2026' }),
  });
  assert.equal(login3.status, 200);
  assert.equal((await login3.json()).evictedOldDevice, true);
  const userCookie = cookieHeaderFrom(login3);

  const me1 = await (await fetch(`${base}/api/auth/me`, { headers: { Cookie: userCookie1 } })).json();
  assert.equal(me1.evicted, true);

  // 免费用户尝试解锁付费课 -> 403
  assert.equal(
    (
      await fetch(`${base}/api/posts/awakening-02/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userCookie },
        body: JSON.stringify({ confirmConsumption: true }),
      })
    ).status,
    403
  );

  // 未勾选协议不能下单 -> 400
  assert.equal(
    (
      await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userCookie },
        body: JSON.stringify({ planId: 'pro', agreedTerms: false }),
      })
    ).status,
    400
  );

  // 正常下单 698 三年全课通
  const orderRes = await fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({ planId: 'pro', agreedTerms: true }),
  });
  assert.equal(orderRes.status, 200);
  const { order } = await orderRes.json();
  assert.equal(order.amount, 698);

  // 管理员核销收款
  assert.equal((await fetch(`${base}/api/admin/orders/${order.id}/confirm`, { method: 'POST', headers: { Cookie: adminCookie } })).status, 200);

  // 6. 防白嫖核心：首次解锁前必须经过二次确认 (409)
  const needConfirmRes = await fetch(`${base}/api/posts/awakening-02/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({ confirmConsumption: false }),
  });
  assert.equal(needConfirmRes.status, 409);
  assert.equal((await needConfirmRes.json()).code, 'CONSUMPTION_CONFIRM_REQUIRED');

  // 确认消费解锁 -> 200
  const unlockOkRes = await fetch(`${base}/api/posts/awakening-02/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({ confirmConsumption: true }),
  });
  assert.equal(unlockOkRes.status, 200);
  const unlocked = await unlockOkRes.json();
  assert.equal(unlocked.post.styleRefCode, '--sref 7020551024 --stylize 280');
  assert.ok(unlocked.watermark.includes('138****8000'));
  assert.ok(unlocked.post.videoUrl.includes('/api/media/stream/'));

  // 长视频票据静默续签
  const refreshRes = await fetch(`${base}/api/posts/awakening-02/refresh-media`, {
    method: 'POST',
    headers: { Cookie: userCookie },
  });
  assert.equal(refreshRes.status, 200);
  assert.ok((await refreshRes.json()).videoUrl.includes('/api/media/stream/'));

  // 7. 视频 Range 流式播放 + 防盗链 Referer 拦截 + 防篡改签名拦截
  const streamOk = await fetch(`${base}${unlocked.post.videoUrl}`, {
    headers: { Range: 'bytes=0-15', Referer: 'http://localhost:5175/' },
  });
  assert.equal(streamOk.status, 206);
  assert.equal((await streamOk.arrayBuffer()).byteLength, 16);
  assert.equal((await fetch(`${base}${unlocked.post.videoUrl}BAD`)).status, 403);
  assert.equal((await fetch(`${base}${unlocked.post.videoUrl}`, { headers: { Referer: 'https://pirate-site.example/steal' } })).status, 403);

  // 8. 已消费订单触发防白嫖退款拦截 (409)
  const refundBlocked = await fetch(`${base}/api/admin/orders/${order.id}/refund`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ force: false }),
  });
  assert.equal(refundBlocked.status, 409);
  assert.equal((await refundBlocked.json()).code, 'CONSUMED_ORDER_BLOCKED');

  // 9. 防敌台爬虫频控测试（配置 maxUnlocksPerHour = 2）
  assert.equal(
    (
      await fetch(`${base}/api/posts/awakening-03/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userCookie },
        body: JSON.stringify({ confirmConsumption: true }),
      })
    ).status,
    200
  );
  assert.equal(
    (
      await fetch(`${base}/api/posts/awakening-04/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userCookie },
        body: JSON.stringify({ confirmConsumption: true }),
      })
    ).status,
    429
  );

  // 10. 管理员重置临时密码并自动踢下旧会话
  const meData = await (await fetch(`${base}/api/auth/me`, { headers: { Cookie: userCookie } })).json();
  const resetRes = await (
    await fetch(`${base}/api/admin/members/${meData.user.id}/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({}),
    })
  ).json();
  assert.ok(resetRes.tempPassword.length >= 8);
  const afterResetLogin = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '13800138000', password: resetRes.tempPassword }),
  });
  assert.equal(afterResetLogin.status, 200);
});
