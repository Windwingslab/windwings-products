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
  ins.run('tools', JSON.stringify(INITIAL_TOOLS), now);
  ins.run('assets', JSON.stringify(INITIAL_ASSETS), now);
  ins.run('legalDocs', JSON.stringify(INITIAL_LEGAL_DOCS), now);
  const insPost = sqlite.prepare(`
    INSERT INTO posts (id, category, issue_number, date, title, subtitle, tags_json, access_tier, cover_gradient, cover_image, prompt_code, style_ref_code, read_minutes, content_blocks_json, preview_block_count, status, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?)
  `);
  INITIAL_FULL_POSTS.forEach((p, i) => {
    insPost.run(p.id, p.category, p.issueNumber, p.date, p.title, p.subtitle, JSON.stringify(p.tags || []), p.accessTier, p.coverGradient || '', p.coverImage || '', p.promptCode || '', p.styleRefCode || '', p.readMinutes || 5, JSON.stringify(p.contentBlocks || []), p.previewBlockCount ?? 1, i, now, now);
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
          return { success: true, meta: info };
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

test('Cloudflare Worker + D1 + R2 全栈接口、单篇日更发布、防破解与加密视频测试', async (t) => {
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
    SMS_DRIVER: 'console',
    RISK_MAX_UNLOCKS_PER_HOUR: '15',
    RISK_MAX_UNLOCKS_PER_DAY: '40',
    VIDEO_TICKET_TTL_SEC: '300',
    REFUND_WINDOW_DAYS: '7',
  };
  const ctx = { waitUntil: () => {} };
  const call = (p, init = {}) => worker.fetch(new Request(`https://fengrenyuan.workers.dev${p}`, init), env, ctx);

  t.after(() => DB.close());

  // 1. 公开 CMS 零泄露
  const pubRes = await call('/api/public/cms');
  assert.equal(pubRes.status, 200);
  const pubText = await pubRes.text();
  assert.equal(pubText.includes('--sref 7020551024'), false);

  // 2. 管理员登录 + 单篇草稿/发布流转
  const loginRes = await call('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'CfAdminPassword!2026' }),
  });
  assert.equal(loginRes.status, 200);
  const adminCookie = extractCookie(loginRes);

  // 先保存草稿（访客不可见）
  const createDraft = await call('/api/admin/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      id: 'daily-test-01',
      category: 'daily_topic',
      issueNumber: 'HOT · 11.29',
      date: '2026-11-29',
      title: '今日独家热点选题测试',
      subtitle: '草稿阶段不应公开',
      accessTier: 'free',
      status: 'draft',
      contentBlocks: [{ type: 'paragraph', text: '草稿正文' }],
    }),
  });
  assert.equal(createDraft.status, 200);
  const pubWithDraft = await (await call('/api/public/cms')).json();
  assert.equal(pubWithDraft.posts.some((p) => p.id === 'daily-test-01'), false, '草稿不能出现在公开列表');

  // 单篇发布上线（访客 1 秒刷新立刻可见！）
  const publishOne = await call('/api/admin/posts/daily-test-01', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      id: 'daily-test-01',
      category: 'daily_topic',
      issueNumber: 'HOT · 11.29',
      date: '2026-11-29',
      title: '今日独家热点选题测试',
      subtitle: '已发布上线',
      accessTier: 'free',
      status: 'published',
      contentBlocks: [{ type: 'paragraph', text: '正式发布正文' }],
    }),
  });
  assert.equal(publishOne.status, 200);
  const pubLive = await (await call('/api/public/cms')).json();
  assert.equal(pubLive.posts.some((p) => p.id === 'daily-test-01'), true, '发布后公开列表应立刻可见');

  // 3. R2 视频上传 + Range 206 + 异站 Referer 拦截
  const presign = await (
    await call('/api/admin/media/presign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ kind: 'video', filename: 'cf-demo.mp4', mimeType: 'video/mp4', accessTier: 'pro' }),
    })
  ).json();
  const upRes = await call(presign.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'video/mp4', Cookie: adminCookie },
    body: Buffer.from('FAKE_R2_VIDEO_BYTES_ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
  });
  assert.equal(upRes.status, 200);
  const { asset } = await upRes.json();

  const okStream = await call(asset.previewUrl, {
    headers: { Range: 'bytes=0-9', Referer: 'https://fengrenyuan.workers.dev/' },
  });
  assert.equal(okStream.status, 206);
  assert.equal((await okStream.arrayBuffer()).byteLength, 10);

  const badRef = await call(asset.previewUrl, {
    headers: { Referer: 'https://evil-pirate.example/' },
  });
  assert.equal(badRef.status, 403);
});
