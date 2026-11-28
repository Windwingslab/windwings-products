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

test('风人院全栈安全、防破解、防白嫖与视频加密流媒体测试', async (t) => {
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

  // 2. 未鉴权访问管理接口全部 401
  for (const route of ['/api/admin/cms', '/api/admin/members', '/api/admin/orders', '/api/admin/security']) {
    const r = await fetch(`${base}${route}`);
    assert.equal(r.status, 401, `${route} 必须拦截未登录请求`);
  }

  // 3. 管理员登录 & 上传加密课程视频
  const adminLoginRes = await fetch(`${base}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'TestAdminPassword!2026' }),
  });
  assert.equal(adminLoginRes.status, 200);
  const adminCookie = cookieHeaderFrom(adminLoginRes);

  const presignRes = await fetch(`${base}/api/admin/media/presign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ kind: 'video', filename: 'lesson02.mp4', mimeType: 'video/mp4', accessTier: 'pro', durationSec: 120 }),
  });
  assert.equal(presignRes.status, 200);
  const presign = await presignRes.json();
  assert.ok(presign.assetId);

  const fakeMp4 = Buffer.from('00000018667479706d703432000000006d70343269736f6dFAKEVIDEOSTREAMDATA1234567890', 'utf8');
  const uploadRes = await fetch(`${base}${presign.uploadUrl}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'video/mp4', Cookie: adminCookie },
    body: fakeMp4,
  });
  assert.equal(uploadRes.status, 200);

  // 把视频绑定到付费课 awakening-02
  const adminCms = await (await fetch(`${base}/api/admin/cms`, { headers: { Cookie: adminCookie } })).json();
  adminCms.posts = adminCms.posts.map((p) =>
    p.id === 'awakening-02' ? { ...p, videoAssetId: presign.assetId, videoDuration: 120 } : p
  );
  const saveCmsRes = await fetch(`${base}/api/admin/cms`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify(adminCms),
  });
  assert.equal(saveCmsRes.status, 200);

  // 再次确认公开接口仍不泄露视频直链
  const pubAfterVideo = await (await fetch(`${base}/api/public/cms`)).json();
  const paidAfter = pubAfterVideo.posts.find((p) => p.id === 'awakening-02');
  assert.equal(paidAfter.hasVideo, true);
  assert.equal(paidAfter.videoUrl, undefined);
  assert.equal(paidAfter.videoAssetId, undefined);

  // 4. 新用户注册 + 强制勾选防白嫖协议 + 付费前拦截
  const smsRes = await fetch(`${base}/api/auth/send-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '13800138000' }),
  });
  const smsData = await smsRes.json();
  assert.equal(smsRes.status, 200);
  assert.ok(smsData.devCode);

  const userLoginRes = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '13800138000', code: smsData.devCode, nickname: '测试学员', agreeTerms: true }),
  });
  assert.equal(userLoginRes.status, 200);
  const userCookie = cookieHeaderFrom(userLoginRes);

  // 免费用户尝试解锁付费课 -> 403
  const denyUnlock = await fetch(`${base}/api/posts/awakening-02/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({ confirmConsumption: true }),
  });
  assert.equal(denyUnlock.status, 403);

  // 未勾选协议不能下单 -> 400
  const badOrderRes = await fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({ planId: 'pro', agreedTerms: false }),
  });
  assert.equal(badOrderRes.status, 400);

  // 正常下单 698 永久会员
  const orderRes = await fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({ planId: 'pro', agreedTerms: true }),
  });
  assert.equal(orderRes.status, 200);
  const { order } = await orderRes.json();
  assert.equal(order.amount, 698);

  // 管理员核销收款
  const confirmRes = await fetch(`${base}/api/admin/orders/${order.id}/confirm`, {
    method: 'POST',
    headers: { Cookie: adminCookie },
  });
  assert.equal(confirmRes.status, 200);

  // 5. 防白嫖核心：首次解锁前必须经过二次确认 (409)，确认后记录消费并禁止无理由退款
  const needConfirmRes = await fetch(`${base}/api/posts/awakening-02/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({ confirmConsumption: false }),
  });
  assert.equal(needConfirmRes.status, 409);
  const needConfirmBody = await needConfirmRes.json();
  assert.equal(needConfirmBody.code, 'CONSUMPTION_CONFIRM_REQUIRED');

  // 确认消费解锁 -> 200，获得正文 + 提示词 + 动态水印 + 5分钟加密视频链接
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

  // 6. 视频 Range 流式播放 + 防盗链 Referer 拦截 + 防篡改签名拦截
  const streamOk = await fetch(`${base}${unlocked.post.videoUrl}`, {
    headers: { Range: 'bytes=0-15', Referer: 'http://localhost:5175/' },
  });
  assert.equal(streamOk.status, 206);
  const sliceBuf = Buffer.from(await streamOk.arrayBuffer());
  assert.equal(sliceBuf.length, 16);

  const streamTampered = await fetch(`${base}${unlocked.post.videoUrl}BAD`);
  assert.equal(streamTampered.status, 403, '篡改视频签名必须拦截');

  const streamHotlink = await fetch(`${base}${unlocked.post.videoUrl}`, {
    headers: { Referer: 'https://pirate-site.example/steal' },
  });
  assert.equal(streamHotlink.status, 403, '异站盗链 Referer 必须拦截');

  // 7. 已消费订单触发防白嫖退款拦截 (409)
  const refundBlocked = await fetch(`${base}/api/admin/orders/${order.id}/refund`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ force: false }),
  });
  assert.equal(refundBlocked.status, 409);
  const refundBlockedBody = await refundBlocked.json();
  assert.equal(refundBlockedBody.code, 'CONSUMED_ORDER_BLOCKED');

  // 8. 防敌台爬虫频控测试（配置 maxUnlocksPerHour = 2）
  const unlock2 = await fetch(`${base}/api/posts/awakening-03/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({ confirmConsumption: true }),
  });
  assert.equal(unlock2.status, 200);

  // 第 3 篇不同付费课触发 429 防爬告警
  const unlock3 = await fetch(`${base}/api/posts/awakening-04/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({ confirmConsumption: true }),
  });
  assert.equal(unlock3.status, 429);

  const secRes = await (await fetch(`${base}/api/admin/security`, { headers: { Cookie: adminCookie } })).json();
  assert.ok(secRes.alerts.length >= 1, '风控后台应记录高频解锁告警');
  assert.ok(secRes.accessLogs.length >= 2, '风控后台应留存消费交付存证日志');

  // 冻结账号后立即无法再解锁
  const meData = await (await fetch(`${base}/api/auth/me`, { headers: { Cookie: userCookie } })).json();
  await fetch(`${base}/api/admin/members/${meData.user.id}/freeze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ freeze: true, reason: '测试风控冻结' }),
  });
  const frozenUnlock = await fetch(`${base}/api/posts/awakening-02/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({ confirmConsumption: true }),
  });
  assert.equal(frozenUnlock.status, 403);
});
