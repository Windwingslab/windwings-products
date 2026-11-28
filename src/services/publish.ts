import { SiteCmsDatabase } from '../content/siteCmsData';

const OWNER = 'Windwingslab';
const REPO = 'windwings-products';
export const PAT_KEY = 'fry_github_pat';

function toBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function putFile(token: string, path: string, branch: string, content: string, message: string) {
  const url = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}`;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  let sha: string | undefined;
  const existing = await fetch(`${url}?ref=${branch}`, { headers, cache: 'no-store' });
  if (existing.ok) sha = (await existing.json()).sha;
  const res = await fetch(url, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content, branch, ...(sha ? { sha } : {}) }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`${branch}: ${err.message || `HTTP ${res.status}`}`);
  }
}

/**
 * 发布内容：
 * 1) 写入 gh-pages/cms-data.json —— 线上立即生效（约 1 分钟 CDN 刷新）
 * 2) 写入 main/public/cms-data.json —— 保证下次重新部署代码时内容不会被覆盖
 */
export async function publishCms(token: string, db: SiteCmsDatabase) {
  const stamped: SiteCmsDatabase = { ...db, updatedAt: new Date().toISOString().slice(0, 10) };
  const content = toBase64Utf8(JSON.stringify(stamped, null, 2));
  const message = `cms: publish content ${new Date().toISOString()}`;
  await putFile(token, 'cms-data.json', 'gh-pages', content, message);
  await putFile(token, 'public/cms-data.json', 'main', content, message);
  return stamped;
}

export function contentSizeKb(db: SiteCmsDatabase): number {
  return Math.round(new Blob([JSON.stringify(db)]).size / 1024);
}
