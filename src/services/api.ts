/**
 * 风人院后端 API 客户端
 * - 本地开发（localhost/127.0.0.1）或阿里云同域部署：默认使用同域 /api
 * - GitHub Pages（windwingslab.github.io）：默认自动直连已部署的 Cloudflare D1 实时后端
 * - 后台「风控与安全」支持随时自定义切换阿里云 / Cloudflare API 域名
 */
import { ArticlePost, SiteCmsDatabase } from '../content/siteCmsData';

export const API_BASE_STORAGE_KEY = 'fry_api_base';
const DEFAULT_CLOUD_API_BASE = 'https://fengrenyuan-api.windwings-fry.workers.dev';
const USER_BEARER_KEY = 'fry_user_bearer';
const ADMIN_BEARER_KEY = 'fry_admin_bearer';

export interface BackendHealth {
  online: boolean;
  base: string;
  region?: string;
  storageDriver?: string;
  paymentMode?: string;
  smsDriver?: string;
  riskLimits?: {
    maxUnlocksPerHour: number;
    maxUnlocksPerDay: number;
    videoTicketTtlSec: number;
    refundWindowDays: number;
  };
}

let cachedHealth: BackendHealth | null = null;

export function getApiBase(): string {
  const custom = typeof window !== 'undefined' ? localStorage.getItem(API_BASE_STORAGE_KEY) : '';
  const envBase = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE || '';
  if (custom) return custom.replace(/\/$/, '');
  if (envBase) return envBase.replace(/\/$/, '');
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')) {
    return DEFAULT_CLOUD_API_BASE;
  }
  return '';
}

function isCrossOriginApi(): boolean {
  const base = getApiBase();
  if (!base || typeof window === 'undefined') return false;
  try {
    return new URL(base).origin !== window.location.origin;
  } catch {
    return false;
  }
}

export function setApiBase(base: string) {
  const cleaned = base.trim().replace(/\/$/, '');
  if (cleaned) localStorage.setItem(API_BASE_STORAGE_KEY, cleaned);
  else localStorage.removeItem(API_BASE_STORAGE_KEY);
  cachedHealth = null;
}

export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const base = getApiBase();
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function probeBackend(force = false): Promise<BackendHealth> {
  if (cachedHealth && !force) return cachedHealth;
  const base = getApiBase();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(`${base}/api/health`, {
      credentials: 'include',
      cache: 'no-store',
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) throw new Error('Not JSON');
    const data = await res.json();
    if (!data?.ok) throw new Error('Not OK');
    const next: BackendHealth = { online: true, base, ...data };
    cachedHealth = next;
    return next;
  } catch {
    const fallback: BackendHealth = { online: false, base };
    cachedHealth = fallback;
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}

export function isBackendOnline(): boolean {
  return Boolean(cachedHealth?.online);
}

export function getCachedHealth(): BackendHealth | null {
  return cachedHealth;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  data?: Record<string, unknown>;
  constructor(message: string, status: number, code?: string, data?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

function authHeaderFor(path: string): Record<string, string> {
  if (!isCrossOriginApi() || typeof window === 'undefined') return {};
  const isAdmin = path.startsWith('/api/admin');
  const token = sessionStorage.getItem(isAdmin ? ADMIN_BEARER_KEY : USER_BEARER_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function reqJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = resolveApiUrl(path);
  const headers: Record<string, string> = {
    ...authHeaderFor(path),
    ...(init.body && typeof init.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
    ...(init.headers as Record<string, string> | undefined),
  };
  const res = await fetch(url, { ...init, headers, credentials: 'include', cache: 'no-store' });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || `HTTP ${res.status}` };
  }
  if (!res.ok) {
    throw new ApiError(String(data.error || data.message || `请求失败 (${res.status})`), res.status, data.code as string | undefined, data);
  }
  return data as T;
}

// —— Public CMS ——
export const apiFetchPublicCms = () => reqJson<SiteCmsDatabase>('/api/public/cms');

// —— User Auth ——
export const apiSendSmsCode = (phone: string) =>
  reqJson<{ ok: boolean; expiresInSec: number; devCode?: string }>('/api/auth/send-code', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });

export const apiLoginUser = async (payload: { phone: string; code: string; nickname?: string; source?: string; anonId?: string; agreeTerms: boolean }) => {
  const res = await reqJson<{ user: Record<string, unknown>; isNew: boolean; token?: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (res.token && isCrossOriginApi()) sessionStorage.setItem(USER_BEARER_KEY, res.token);
  return res;
};

export const apiLogoutUser = async () => {
  sessionStorage.removeItem(USER_BEARER_KEY);
  return reqJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
};

export const apiFetchMe = () =>
  reqJson<{
    user: Record<string, unknown> | null;
    orders: Record<string, unknown>[];
    licenses: Record<string, unknown>[];
  }>('/api/auth/me');

// —— Protected Content Unlock & Anti-Freeload ——
export const apiGetPostStatus = (postId: string) =>
  reqJson<{
    canRead: boolean;
    reason?: string;
    message?: string;
    requiredTier?: string;
    alreadyUnlocked?: boolean;
    needsConsumptionConfirm?: boolean;
    orderId?: string;
  }>(`/api/posts/${encodeURIComponent(postId)}/status`);

export const apiUnlockPost = (postId: string, confirmConsumption: boolean) =>
  reqJson<{ post: ArticlePost; watermark: string; ticketExpiresInSec?: number }>(`/api/posts/${encodeURIComponent(postId)}/unlock`, {
    method: 'POST',
    body: JSON.stringify({ confirmConsumption }),
  });

export const apiTrackPromptCopy = (postId: string) =>
  reqJson<{ ok: boolean }>(`/api/posts/${encodeURIComponent(postId)}/track-copy`, { method: 'POST' });

export const apiClaimToolLicense = (toolId: string, confirmConsumption: boolean) =>
  reqJson<{ license: Record<string, unknown> }>(`/api/tools/${encodeURIComponent(toolId)}/claim`, {
    method: 'POST',
    body: JSON.stringify({ confirmConsumption }),
  });

// —— Orders ——
export const apiCreateOrder = (planId: string, agreedTerms: boolean, anonId: string) =>
  reqJson<{
    order: Record<string, unknown>;
    checkout: { channel: string; codeUrl?: string; wecomContact?: string; wecomQrUrl?: string; instructions: string };
  }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ planId, agreedTerms, anonId }),
  });

// —— Analytics ——
export const apiPostEvent = (payload: { type: string; path: string; anonId: string; source: string }) =>
  reqJson<{ ok: boolean }>('/api/events', { method: 'POST', body: JSON.stringify(payload) }).catch(() => ({ ok: false }));

// —— Admin Auth ——
export const apiAdminLogin = async (username: string, password: string) => {
  const res = await reqJson<{ admin: { id: string; username: string; role: string }; token?: string }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  if (res.token && isCrossOriginApi()) sessionStorage.setItem(ADMIN_BEARER_KEY, res.token);
  return res;
};

export const apiAdminLogout = async () => {
  sessionStorage.removeItem(ADMIN_BEARER_KEY);
  return reqJson<{ ok: boolean }>('/api/admin/logout', { method: 'POST' });
};

export const apiAdminMe = () => reqJson<{ admin: { id: string; username: string; role: string } }>('/api/admin/me');

export const apiAdminChangePassword = (currentPassword: string, newPassword: string) =>
  reqJson<{ ok: boolean }>('/api/admin/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });

// —— Admin CMS ——
export const apiAdminGetCms = () => reqJson<SiteCmsDatabase>('/api/admin/cms');

export const apiAdminSaveCms = (db: SiteCmsDatabase) =>
  reqJson<{ ok: boolean; updatedAt: string }>('/api/admin/cms', { method: 'PUT', body: JSON.stringify(db) });

export const apiAdminSaveSite = (payload: Partial<Pick<SiteCmsDatabase, 'site' | 'membershipTiers' | 'tools' | 'assets' | 'legalDocs'>>) =>
  reqJson<{ ok: boolean; updatedAt: string }>('/api/admin/site', { method: 'PUT', body: JSON.stringify(payload) });

export const apiAdminCreatePost = (post: ArticlePost) =>
  reqJson<{ ok: boolean; post: ArticlePost }>('/api/admin/posts', { method: 'POST', body: JSON.stringify(post) });

export const apiAdminUpdatePost = (postId: string, post: ArticlePost) =>
  reqJson<{ ok: boolean; post: ArticlePost }>(`/api/admin/posts/${encodeURIComponent(postId)}`, {
    method: 'PUT',
    body: JSON.stringify(post),
  });

export const apiAdminDeletePost = (postId: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' });

// —— Admin Media & Streaming Upload ——
export interface MediaAssetItem {
  id: string;
  kind: 'image' | 'video';
  filename: string;
  mimeType: string;
  bytes: number;
  durationSec: number;
  storageDriver: string;
  accessTier: string;
  posterUrl?: string;
  status: string;
  createdAt: string;
  previewUrl: string;
}

export const apiAdminListMedia = () => reqJson<{ items: MediaAssetItem[]; storageDriver: string }>('/api/admin/media');

export const apiAdminDeleteMedia = (id: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/media/${encodeURIComponent(id)}`, { method: 'DELETE' });

export async function apiAdminUploadMediaFile(
  file: File,
  opts: { kind: 'image' | 'video'; accessTier?: string; durationSec?: number; posterUrl?: string },
  onProgress?: (pct: number) => void
): Promise<{ assetId: string; previewUrl: string; durationSec: number; bytes: number }> {
  const presign = await reqJson<{
    assetId: string;
    driver: string;
    method: string;
    uploadUrl: string;
    headers?: Record<string, string>;
  }>('/api/admin/media/presign', {
    method: 'POST',
    body: JSON.stringify({
      kind: opts.kind,
      filename: file.name,
      mimeType: file.type || (opts.kind === 'video' ? 'video/mp4' : 'image/jpeg'),
      bytes: file.size,
      durationSec: opts.durationSec || 0,
      accessTier: opts.accessTier || (opts.kind === 'video' ? 'pro' : 'free'),
      posterUrl: opts.posterUrl || '',
    }),
  });

  const targetUrl = presign.driver === 'local' ? resolveApiUrl(presign.uploadUrl) : presign.uploadUrl;

  const uploadResponse = await new Promise<Record<string, unknown>>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(presign.method || 'PUT', targetUrl, true);
    if (presign.driver === 'local') {
      xhr.withCredentials = true;
      const bearer = isCrossOriginApi() ? sessionStorage.getItem(ADMIN_BEARER_KEY) : null;
      if (bearer) xhr.setRequestHeader('Authorization', `Bearer ${bearer}`);
    }
    xhr.setRequestHeader('Content-Type', file.type || (opts.kind === 'video' ? 'video/mp4' : 'image/jpeg'));
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(xhr.responseText ? JSON.parse(xhr.responseText) : {});
        } catch {
          resolve({});
        }
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          reject(new Error(err.error || `上传失败 (HTTP ${xhr.status})`));
        } catch {
          reject(new Error(`上传失败 (HTTP ${xhr.status})`));
        }
      }
    };
    xhr.onerror = () => reject(new Error('网络中断，上传失败'));
    xhr.send(file);
  });

  if (presign.driver !== 'local') {
    const completed = await reqJson<{ asset: { previewUrl: string } }>(`/api/admin/media/${presign.assetId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ bytes: file.size, durationSec: opts.durationSec || 0 }),
    });
    return {
      assetId: presign.assetId,
      previewUrl: completed.asset.previewUrl,
      durationSec: opts.durationSec || 0,
      bytes: file.size,
    };
  }

  const asset = (uploadResponse.asset || {}) as { previewUrl?: string };
  return {
    assetId: presign.assetId,
    previewUrl: asset.previewUrl || '',
    durationSec: opts.durationSec || 0,
    bytes: file.size,
  };
}

// —— Admin Operations ——
export const apiAdminGetMetrics = (fromIso: string, toIso: string) =>
  reqJson<{ cur: Record<string, unknown>; prev: Record<string, unknown> }>(
    `/api/admin/metrics?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}`
  );

export const apiAdminGetMembers = () => reqJson<{ members: Record<string, unknown>[] }>('/api/admin/members');

export const apiAdminGrantMember = (userId: string, planId: string, billingType?: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/members/${encodeURIComponent(userId)}/grant`, {
    method: 'POST',
    body: JSON.stringify({ planId, billingType }),
  });

export const apiAdminRevokeMember = (userId: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/members/${encodeURIComponent(userId)}/revoke`, { method: 'POST' });

export const apiAdminFreezeMember = (userId: string, freeze: boolean, reason?: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/members/${encodeURIComponent(userId)}/freeze`, {
    method: 'POST',
    body: JSON.stringify({ freeze, reason }),
  });

export const apiAdminGetOrders = () => reqJson<{ orders: Record<string, unknown>[] }>('/api/admin/orders');

export const apiAdminConfirmOrder = (orderId: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/orders/${encodeURIComponent(orderId)}/confirm`, { method: 'POST' });

export const apiAdminRefundOrder = (orderId: string, force = false, reason = '') =>
  reqJson<{ ok: boolean }>(`/api/admin/orders/${encodeURIComponent(orderId)}/refund`, {
    method: 'POST',
    body: JSON.stringify({ force, reason }),
  });

export const apiAdminGetSecurity = () =>
  reqJson<{
    alerts: Record<string, unknown>[];
    accessLogs: Record<string, unknown>[];
    auditLogs: Record<string, unknown>[];
    riskLimits: Record<string, number>;
  }>('/api/admin/security');

export const apiAdminResolveAlert = (alertId: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/security/alerts/${encodeURIComponent(alertId)}/resolve`, { method: 'POST' });
