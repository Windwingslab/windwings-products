/**
 * 风人院后端 API 客户端
 * - 本地开发（localhost/127.0.0.1）或同域部署（自有域名 / 阿里云）：默认使用同域 /api（纯 HttpOnly Cookie）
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
  authMode?: string;
  maxActiveDevices?: number;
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
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  const base = getApiBase();
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

/** 解析前台任意图片或媒体地址：/api/... 自动拼接后端域名，静态相对路径保持原样 */
export function resolveMediaUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('/api/')) return resolveApiUrl(url);
  return url;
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
  const token = isAdmin
    ? sessionStorage.getItem(ADMIN_BEARER_KEY)
    : localStorage.getItem(USER_BEARER_KEY) || sessionStorage.getItem(USER_BEARER_KEY);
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

// —— Public CMS & Single Post ——
export const apiFetchPublicCms = () => reqJson<SiteCmsDatabase>('/api/public/cms');
export const apiGetPublicPost = (postId: string) => reqJson<{ post: ArticlePost }>(`/api/posts/${encodeURIComponent(postId)}`);

// —— User Auth (Phone + Password + 2-Device Session Limit) ——
export const apiSendSmsCode = (phone: string) =>
  reqJson<{ ok: boolean; expiresInSec: number; devCode?: string }>('/api/auth/send-code', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });

export const apiRegisterUser = async (payload: {
  phone: string;
  password: string;
  nickname?: string;
  source?: string;
  anonId?: string;
  agreeTerms: boolean;
}) => {
  const res = await reqJson<{ user: Record<string, unknown>; isNew: boolean; activeDeviceCount?: number; token?: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (res.token && isCrossOriginApi()) localStorage.setItem(USER_BEARER_KEY, res.token);
  return res;
};

export const apiLoginUser = async (payload: { phone: string; password: string; source?: string; anonId?: string }) => {
  const res = await reqJson<{
    user: Record<string, unknown>;
    isNew: boolean;
    activeDeviceCount?: number;
    evictedOldDevice?: boolean;
    token?: string;
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (res.token && isCrossOriginApi()) localStorage.setItem(USER_BEARER_KEY, res.token);
  return res;
};

export const apiLogoutUser = async () => {
  localStorage.removeItem(USER_BEARER_KEY);
  sessionStorage.removeItem(USER_BEARER_KEY);
  return reqJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
};

export const apiChangeUserPassword = (currentPassword: string, newPassword: string) =>
  reqJson<{ ok: boolean }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });

export interface UserSessionItem {
  id: string;
  deviceLabel: string;
  ip: string;
  createdAt: string;
  lastSeenAt: string;
  isCurrent: boolean;
}

export interface LearningProgressItem {
  postId: string;
  completed: boolean;
  videoPositionSec: number;
  updatedAt: string;
}

export const apiGetUserSessions = () => reqJson<{ maxDevices: number; sessions: UserSessionItem[] }>('/api/auth/sessions');
export const apiRevokeUserSession = (id: string) => reqJson<{ ok: boolean }>(`/api/auth/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const apiFetchMe = async () => {
  const res = await reqJson<{
    user: Record<string, unknown> | null;
    evicted?: boolean;
    orders: Record<string, unknown>[];
    licenses: Record<string, unknown>[];
    sessions?: UserSessionItem[];
    claimedAssetIds?: string[];
    progress?: LearningProgressItem[];
  }>('/api/auth/me');
  if (res.evicted) {
    localStorage.removeItem(USER_BEARER_KEY);
    sessionStorage.removeItem(USER_BEARER_KEY);
  }
  return res;
};

// —— Protected Content Unlock, Media Auto-Refresh & Progress ——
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

export const apiRefreshPostMedia = (postId: string) =>
  reqJson<{ videoUrl?: string; videoTicketExpiresAt?: string; contentBlocks?: ArticlePost['contentBlocks']; ticketExpiresInSec?: number }>(
    `/api/posts/${encodeURIComponent(postId)}/refresh-media`,
    { method: 'POST' }
  );

export const apiTrackPromptCopy = (postId: string) =>
  reqJson<{ ok: boolean }>(`/api/posts/${encodeURIComponent(postId)}/track-copy`, { method: 'POST' });

export const apiGetProgress = () => reqJson<{ items: LearningProgressItem[] }>('/api/progress');
export const apiSaveProgress = (payload: { postId: string; completed?: boolean; videoPositionSec?: number }) =>
  reqJson<{ ok: boolean; postId: string; completed: boolean; videoPositionSec: number }>('/api/progress', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

// —— Digital Delivery: Tools, Assets & Community ——
export const apiClaimToolLicense = (toolId: string, confirmConsumption: boolean) =>
  reqJson<{
    license: Record<string, unknown>;
    download?: { url: string; version: string; changelog: string };
  }>(`/api/tools/${encodeURIComponent(toolId)}/claim`, {
    method: 'POST',
    body: JSON.stringify({ confirmConsumption }),
  });

export const apiClaimAsset = (assetId: string, confirmConsumption: boolean) =>
  reqJson<{
    asset: {
      id: string;
      shortTitle: string;
      deliveryType: string;
      deliveryUrl: string;
      deliveryPasscode: string;
      deliveryNote: string;
    };
  }>(`/api/assets/${encodeURIComponent(assetId)}/claim`, {
    method: 'POST',
    body: JSON.stringify({ confirmConsumption }),
  });

export const apiClaimCommunity = (tier: 'starter' | 'vip', confirmConsumption: boolean) =>
  reqJson<{
    community: {
      title: string;
      subtitle: string;
      wecomId: string;
      qrImage: string;
      instructions: string;
    };
  }>('/api/community/claim', {
    method: 'POST',
    body: JSON.stringify({ tier, confirmConsumption }),
  });

// —— Orders, Upgrade Quote & Redeem Codes ——
export interface UpgradeQuote {
  planId: string;
  planName: string;
  billingType: string;
  listAmount: number;
  creditAmount: number;
  payableAmount: number;
  isUpgrade: boolean;
  upgradeFromOrderId: string;
}

export const apiGetUpgradeQuote = (planId: string) =>
  reqJson<{ quote: UpgradeQuote }>(`/api/orders/upgrade-quote?planId=${encodeURIComponent(planId)}`);

export const apiCreateOrder = (planId: string, agreedTerms: boolean, anonId: string, paymentNote = '') =>
  reqJson<{
    order: Record<string, unknown>;
    checkout: {
      channel: string;
      codeUrl?: string;
      wecomContact?: string;
      wecomQrUrl?: string;
      payQrUrl?: string;
      instructions: string;
    };
  }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ planId, agreedTerms, anonId, paymentNote }),
  });

export const apiUpdateOrderPaymentNote = (orderId: string, paymentNote: string) =>
  reqJson<{ ok: boolean; paymentNote: string }>(`/api/orders/${encodeURIComponent(orderId)}/payment-note`, {
    method: 'POST',
    body: JSON.stringify({ paymentNote }),
  });

export const apiRedeemCode = (code: string, agreedTerms: boolean, anonId: string) =>
  reqJson<{ ok: boolean; user: Record<string, unknown>; order: Record<string, unknown> }>('/api/redeem', {
    method: 'POST',
    body: JSON.stringify({ code, agreedTerms, anonId }),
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

export const apiAdminSaveSite = (
  payload: Partial<Pick<SiteCmsDatabase, 'site' | 'membershipTiers' | 'courseSeries' | 'paymentConfig' | 'communityConfig' | 'tools' | 'assets' | 'legalDocs'>>
) => reqJson<{ ok: boolean; updatedAt: string }>('/api/admin/site', { method: 'PUT', body: JSON.stringify(payload) });

export const apiAdminCreatePost = (post: ArticlePost) =>
  reqJson<{ ok: boolean; post: ArticlePost }>('/api/admin/posts', { method: 'POST', body: JSON.stringify(post) });

export const apiAdminUpdatePost = (postId: string, post: ArticlePost) =>
  reqJson<{ ok: boolean; post: ArticlePost }>(`/api/admin/posts/${encodeURIComponent(postId)}`, {
    method: 'PUT',
    body: JSON.stringify(post),
  });

export const apiAdminDeletePost = (postId: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' });

// —— Admin Media & Streaming Upload (Aliyun OSS Direct / R2 / Local) ——
export interface MediaAssetItem {
  id: string;
  kind: 'image' | 'video' | 'file';
  filename: string;
  mimeType: string;
  bytes: number;
  durationSec: number;
  storageDriver: string;
  accessTier: string;
  posterUrl?: string;
  status: string;
  createdAt: string;
  publicUrl?: string;
  previewUrl: string;
}

export const apiAdminListMedia = () => reqJson<{ items: MediaAssetItem[]; storageDriver: string }>('/api/admin/media');

export const apiAdminDeleteMedia = (id: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/media/${encodeURIComponent(id)}`, { method: 'DELETE' });

export async function apiAdminUploadMediaFile(
  file: File,
  opts: { kind: 'image' | 'video' | 'file'; accessTier?: string; durationSec?: number; posterUrl?: string },
  onProgress?: (pct: number) => void
): Promise<{ assetId: string; publicUrl: string; previewUrl: string; durationSec: number; bytes: number }> {
  const fallbackMime = opts.kind === 'video' ? 'video/mp4' : opts.kind === 'file' ? 'application/zip' : 'image/jpeg';
  const mimeType = file.type || fallbackMime;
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
      mimeType,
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
    xhr.setRequestHeader('Content-Type', mimeType);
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
    xhr.onerror = () => reject(new Error('网络中断或跨域 CORS 未放行，上传失败'));
    xhr.send(file);
  });

  if (presign.driver !== 'local') {
    const completed = await reqJson<{ asset: { publicUrl?: string; previewUrl: string } }>(`/api/admin/media/${presign.assetId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ bytes: file.size, durationSec: opts.durationSec || 0 }),
    });
    return {
      assetId: presign.assetId,
      publicUrl: completed.asset.publicUrl || '',
      previewUrl: completed.asset.previewUrl || completed.asset.publicUrl || '',
      durationSec: opts.durationSec || 0,
      bytes: file.size,
    };
  }

  const asset = (uploadResponse.asset || {}) as { publicUrl?: string; previewUrl?: string };
  return {
    assetId: presign.assetId,
    publicUrl: asset.publicUrl || '',
    previewUrl: asset.previewUrl || asset.publicUrl || '',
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

export const apiAdminResetMemberPassword = (userId: string, newPassword?: string) =>
  reqJson<{ ok: boolean; tempPassword: string }>(`/api/admin/members/${encodeURIComponent(userId)}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ newPassword: newPassword || '' }),
  });

export const apiAdminKickMemberSessions = (userId: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/members/${encodeURIComponent(userId)}/kick-sessions`, { method: 'POST' });

export const apiAdminMarkCommunity = (userId: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/members/${encodeURIComponent(userId)}/mark-community`, { method: 'POST' });

export const apiAdminGetOrders = () => reqJson<{ orders: Record<string, unknown>[] }>('/api/admin/orders');

export const apiAdminConfirmOrder = (orderId: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/orders/${encodeURIComponent(orderId)}/confirm`, { method: 'POST' });

export const apiAdminRefundOrder = (orderId: string, force = false, reason = '') =>
  reqJson<{ ok: boolean }>(`/api/admin/orders/${encodeURIComponent(orderId)}/refund`, {
    method: 'POST',
    body: JSON.stringify({ force, reason }),
  });

export interface RedeemCodeRow {
  id: string;
  code: string;
  plan_id: string;
  billing_type: string;
  channel_tag: string;
  batch_note: string;
  status: 'unused' | 'used' | 'void';
  used_by_user_id?: string;
  used_nickname?: string;
  used_phone?: string;
  order_id?: string;
  expires_at?: string;
  created_at: string;
  used_at?: string;
}

export const apiAdminListRedeemCodes = () => reqJson<{ codes: RedeemCodeRow[] }>('/api/admin/redeem-codes');

export const apiAdminCreateRedeemCodes = (payload: {
  planId: string;
  billingType?: string;
  count: number;
  channelTag: string;
  batchNote?: string;
  expiresDays?: number;
}) =>
  reqJson<{ ok: boolean; codes: RedeemCodeRow[] }>('/api/admin/redeem-codes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const apiAdminVoidRedeemCode = (id: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/redeem-codes/${encodeURIComponent(id)}/void`, { method: 'POST' });

export interface AdminLicenseRow {
  id: string;
  user_id: string;
  user_nickname?: string;
  user_phone?: string;
  tool_id: string;
  tool_name: string;
  license_key: string;
  max_devices: number;
  status: string;
  created_at: string;
  expires_at?: string;
  devices: { id: string; machine_id: string; device_name: string; first_seen_at: string; last_seen_at: string }[];
}

export const apiAdminListLicenses = () => reqJson<{ licenses: AdminLicenseRow[] }>('/api/admin/licenses');

export const apiAdminUnbindLicense = (licenseId: string, machineId?: string) =>
  reqJson<{ ok: boolean }>(`/api/admin/licenses/${encodeURIComponent(licenseId)}/unbind`, {
    method: 'POST',
    body: JSON.stringify({ machineId: machineId || '' }),
  });

export const apiAdminSetLicenseStatus = (licenseId: string, status: 'active' | 'revoked') =>
  reqJson<{ ok: boolean }>(`/api/admin/licenses/${encodeURIComponent(licenseId)}/status`, {
    method: 'POST',
    body: JSON.stringify({ status }),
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
