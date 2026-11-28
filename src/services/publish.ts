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

/**
 * 静态发布安全脱敏：绝不把付费文章正文、提示词、风格码和视频链接推到公开 GitHub 仓库
 */
function sanitizeForStaticPublish(db: SiteCmsDatabase): SiteCmsDatabase {
  return {
    ...db,
    posts: db.posts.map((p) => {
      if (p.accessTier === 'free') return p;
      const previewCount = Math.max(0, Math.min(2, p.previewBlockCount ?? 1));
      const previewBlocks = p.contentBlocks
        .slice(0, previewCount)
        .filter((b) => b.type !== 'prompt_box' && b.type !== 'video');
      return {
        ...p,
        promptCode: undefined,
        styleRefCode: undefined,
        videoUrl: undefined,
        videoAssetId: undefined,
        locked: true,
        hiddenBlockCount: Math.max(1, p.contentBlocks.length - previewBlocks.length),
        hasProtectedPrompt: Boolean(p.promptCode || p.styleRefCode || p.contentBlocks.some((b) => b.type === 'prompt_box')),
        hasVideo: Boolean(p.hasVideo || p.videoUrl || p.videoAssetId || p.contentBlocks.some((b) => b.type === 'video')),
        contentBlocks: previewBlocks,
      };
    }),
  };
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

export async function publishCms(token: string, db: SiteCmsDatabase) {
  const stamped: SiteCmsDatabase = sanitizeForStaticPublish({ ...db, updatedAt: new Date().toISOString().slice(0, 10) });
  const content = toBase64Utf8(JSON.stringify(stamped, null, 2));
  const message = `cms: publish sanitized public content ${new Date().toISOString()}`;
  await putFile(token, 'cms-data.json', 'gh-pages', content, message);
  await putFile(token, 'public/cms-data.json', 'main', content, message);
  return stamped;
}

export function contentSizeKb(db: SiteCmsDatabase): number {
  return Math.round(new Blob([JSON.stringify(db)]).size / 1024);
}
