/**
 * 会员 / 订单 / 埋点 数据服务（支持后端 API 实时同步 + 静态预览本地兜底）
 */
import { AccessTier, TIER_RANK, normalizeTierId } from '../content/siteCmsData';
import { apiPostEvent, isBackendOnline } from './api';

export type PaidTier = Exclude<AccessTier, 'free'>;

export interface MemberUser {
  id: string;
  phone: string;
  nickname: string;
  createdAt: string;
  source: string;
  tier: AccessTier;
  tierExpiresAt?: string;
  isLifetime?: boolean;
  isFrozen?: boolean;
  freezeReason?: string;
  hasPassword?: boolean;
  communityJoinedAt?: string;
  isDemo?: boolean;
}

export interface OrderAccessLog {
  resource_type: string;
  resource_id: string;
  resource_title: string;
  ip: string;
  created_at: string;
}

export interface OrderRecord {
  id: string;
  userId: string;
  userNickname?: string;
  userPhone?: string;
  planId: PaidTier;
  planName?: string;
  billingType?: 'yearly' | '3year' | 'lifetime';
  amount: number;
  discountAmount?: number;
  paymentNote?: string;
  status: 'pending' | 'paid' | 'refunded';
  channel: string;
  agreedTermsAt?: string;
  agreedIp?: string;
  consumedAt?: string;
  consumptionCount?: number;
  refundStatus?: { eligible: boolean; reason: string };
  accessLogs?: OrderAccessLog[];
  createdAt: string;
  paidAt?: string;
  refundedAt?: string;
  isDemo?: boolean;
}

export interface ToolLicenseDevice {
  id: string;
  machine_id: string;
  device_name: string;
  first_seen_at: string;
  last_seen_at: string;
}

export interface ToolLicenseRecord {
  id: string;
  user_id: string;
  tool_id: string;
  tool_name: string;
  license_key: string;
  maxDevices?: number;
  version?: string;
  changelog?: string;
  downloadUrl?: string;
  devices?: ToolLicenseDevice[];
  status: string;
  created_at: string;
  expires_at?: string;
}

export type EventType = 'page_view' | 'view_pricing' | 'click_cta' | 'register' | 'checkout_start' | 'paid';

export interface TrackEvent {
  id: string;
  type: EventType;
  path: string;
  anonId: string;
  userId?: string;
  source: string;
  ts: string;
  isDemo?: boolean;
}

const K = {
  users: 'fry_users_v2',
  orders: 'fry_orders_v2',
  events: 'fry_events_v2',
  session: 'fry_session_v2',
  anon: 'fry_anon',
  source: 'fry_source',
};

export const PLAN_PRICES: Record<PaidTier, number> = { starter: 268, pro: 698, vip: 3980 };
export const PLAN_NAMES: Record<PaidTier, string> = {
  starter: '年费创作者会员',
  pro: '3年全课通会员',
  vip: '风哥私域 · 黑金 VIP',
};

const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function emitSession() {
  window.dispatchEvent(new Event('fry-session'));
}

// —— 访客识别与来源归因 ——
export function getAnonId(): string {
  let id = localStorage.getItem(K.anon);
  if (!id) {
    id = uid('anon');
    localStorage.setItem(K.anon, id);
  }
  return id;
}

export function getSource(): string {
  const cached = sessionStorage.getItem(K.source);
  if (cached) return cached;
  const query = new URLSearchParams(window.location.search || window.location.hash.split('?')[1] || '');
  let source = query.get('utm_source') || '';
  if (!source && document.referrer) {
    try {
      const host = new URL(document.referrer).hostname;
      if (host && host !== window.location.hostname) source = host;
    } catch {
      /* ignore */
    }
  }
  source = source || '直接访问';
  sessionStorage.setItem(K.source, source);
  return source;
}

// —— 埋点（后端在线时实时写入数据库，离线时写入本地） ——
export function track(type: EventType, path: string = window.location.hash.replace(/^#/, '') || '/') {
  const cleanPath = path.split('?')[0];
  if (isBackendOnline()) {
    void apiPostEvent({ type, path: cleanPath, anonId: getAnonId(), source: getSource() });
    return;
  }
  const events = read<TrackEvent[]>(K.events, []);
  events.push({
    id: uid('ev'),
    type,
    path: cleanPath,
    anonId: getAnonId(),
    userId: getSession()?.id,
    source: getSource(),
    ts: new Date().toISOString(),
  });
  write(K.events, events.slice(-8000));
}

// —— 离线演示兜底会话与账号 ——
export function listUsers(): MemberUser[] {
  return read<MemberUser[]>(K.users, []).map((u) => ({ ...u, tier: normalizeTierId(u.tier) }));
}
function saveUsers(users: MemberUser[]) {
  write(K.users, users);
}

function withExpiry(user: MemberUser): MemberUser {
  if (user.isFrozen) return { ...user, tier: 'free' };
  if (user.tier !== 'free' && !user.isLifetime && user.tierExpiresAt && new Date(user.tierExpiresAt) < new Date()) {
    return { ...user, tier: 'free' };
  }
  return user;
}

export function getSession(): MemberUser | null {
  const id = localStorage.getItem(K.session);
  if (!id) return null;
  const user = listUsers().find((u) => u.id === id) || null;
  return user ? withExpiry(user) : null;
}

export function loginWithPhone(phone: string, nickname?: string): { user: MemberUser; isNew: boolean } {
  const users = listUsers();
  let user = users.find((u) => u.phone === phone);
  const isNew = !user;
  if (!user) {
    user = {
      id: uid('u'),
      phone,
      nickname: nickname?.trim() || `创作者${phone.slice(-4)}`,
      createdAt: new Date().toISOString(),
      source: getSource(),
      tier: 'free',
    };
    users.push(user);
    saveUsers(users);
  }
  localStorage.setItem(K.session, user.id);
  if (isNew) track('register');
  emitSession();
  return { user, isNew };
}

export function logout() {
  localStorage.removeItem(K.session);
  emitSession();
}

export function userHasTier(user: MemberUser | null, required: AccessTier): boolean {
  const req = normalizeTierId(required);
  if (req === 'free') return true;
  if (!user || user.isFrozen) return false;
  return TIER_RANK[normalizeTierId(withExpiry(user).tier)] >= TIER_RANK[req];
}

// —— 订单（静态预览模式兜底） ——
export function listOrders(): OrderRecord[] {
  return read<OrderRecord[]>(K.orders, []).map((o) => ({
    ...o,
    planId: (normalizeTierId(o.planId) === 'free' ? 'starter' : normalizeTierId(o.planId)) as PaidTier,
  }));
}
function saveOrders(orders: OrderRecord[]) {
  write(K.orders, orders);
}

export function createOrder(planId: PaidTier, amount?: number, channel = '企业微信', billingType: 'yearly' | '3year' | 'lifetime' = 'yearly'): OrderRecord {
  const user = getSession();
  if (!user) throw new Error('请先登录');
  const now = new Date().toISOString();
  const order: OrderRecord = {
    id: `FRY${Date.now().toString().slice(-8)}`,
    userId: user.id,
    planId,
    planName: PLAN_NAMES[planId],
    billingType,
    amount: amount ?? PLAN_PRICES[planId],
    status: 'pending',
    channel,
    agreedTermsAt: now,
    createdAt: now,
  };
  saveOrders([...listOrders(), order]);
  track('checkout_start');
  return order;
}

function grantTier(userId: string, tier: PaidTier, billingType: 'yearly' | '3year' | 'lifetime' = 'yearly') {
  const users = listUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return;
  const current = withExpiry(users[idx]);
  const isLifetime = billingType === 'lifetime' || Boolean(current.isLifetime);
  let tierExpiresAt: string | undefined;
  if (!isLifetime) {
    const years = billingType === '3year' ? 3 : 1;
    const base =
      current.tier === tier && current.tierExpiresAt && new Date(current.tierExpiresAt) > new Date()
        ? new Date(current.tierExpiresAt)
        : new Date();
    base.setFullYear(base.getFullYear() + years);
    tierExpiresAt = base.toISOString();
  }
  const newTier = TIER_RANK[tier] >= TIER_RANK[current.tier] ? tier : current.tier;
  users[idx] = { ...users[idx], tier: newTier, tierExpiresAt, isLifetime };
  saveUsers(users);
  emitSession();
}

export function markOrderPaid(orderId: string) {
  const orders = listOrders();
  const order = orders.find((o) => o.id === orderId);
  if (!order || order.status === 'paid') return;
  order.status = 'paid';
  order.paidAt = new Date().toISOString();
  saveOrders(orders);
  grantTier(order.userId, order.planId, order.billingType || (order.planId === 'pro' ? '3year' : 'yearly'));
  const events = read<TrackEvent[]>(K.events, []);
  events.push({ id: uid('ev'), type: 'paid', path: '/pricing', anonId: 'admin', userId: order.userId, source: '后台', ts: order.paidAt });
  write(K.events, events.slice(-8000));
}

export function markOrderRefunded(orderId: string) {
  const orders = listOrders();
  const order = orders.find((o) => o.id === orderId);
  if (!order) return;
  order.status = 'refunded';
  order.refundedAt = new Date().toISOString();
  saveOrders(orders);
}

export function grantMembershipManually(userId: string, tier: PaidTier) {
  const billingType = tier === 'pro' ? '3year' : 'yearly';
  const order: OrderRecord = {
    id: `FRY${Date.now().toString().slice(-8)}`,
    userId,
    planId: tier,
    planName: PLAN_NAMES[tier],
    billingType,
    amount: PLAN_PRICES[tier],
    status: 'pending',
    channel: '手动开通',
    createdAt: new Date().toISOString(),
  };
  saveOrders([...listOrders(), order]);
  markOrderPaid(order.id);
}

export function revokeMembership(userId: string) {
  const users = listUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return;
  users[idx] = { ...users[idx], tier: 'free', tierExpiresAt: undefined, isLifetime: false };
  saveUsers(users);
  emitSession();
}

// —— 统计 ——
export interface MetricsResult {
  pv: number;
  uv: number;
  registrations: number;
  payers: number;
  gmv: number;
  refunds: number;
  net: number;
  arppu: number;
  regRate: number;
  payRate: number;
  funnel: { label: string; value: number }[];
  daily: { date: string; pv: number; uv: number; paid: number }[];
  sources: { source: string; uv: number; registrations: number; payers: number }[];
  topPages: { path: string; pv: number }[];
  activeMembers: Record<PaidTier, number>;
}

const dayKey = (d: Date) => d.toISOString().slice(0, 10);

export function computeMetrics(from: Date, to: Date): MetricsResult {
  const events = read<TrackEvent[]>(K.events, []).filter((e) => {
    const t = new Date(e.ts);
    return t >= from && t <= to;
  });
  const orders = listOrders();
  const users = listUsers();
  const inRange = (iso?: string) => !!iso && new Date(iso) >= from && new Date(iso) <= to;

  const views = events.filter((e) => e.type === 'page_view');
  const visitorId = (e: TrackEvent) => e.userId || e.anonId;
  const uvSet = new Set(views.map(visitorId));
  const paidOrders = orders.filter((o) => o.status !== 'pending' && inRange(o.paidAt));
  const refundOrders = orders.filter((o) => o.status === 'refunded' && inRange(o.paidAt));
  const payers = new Set(paidOrders.map((o) => o.userId)).size;
  const gmv = paidOrders.reduce((s, o) => s + o.amount, 0);
  const refunds = refundOrders.reduce((s, o) => s + o.amount, 0);
  const registrations = users.filter((u) => inRange(u.createdAt)).length;
  const uv = uvSet.size;
  const net = gmv - refunds;

  const distinct = (type: EventType) => new Set(events.filter((e) => e.type === type).map(visitorId)).size;

  const daily: MetricsResult['daily'] = [];
  const cursor = new Date(from);
  cursor.setHours(0, 0, 0, 0);
  while (cursor <= to && daily.length < 92) {
    const key = dayKey(cursor);
    const dayViews = views.filter((e) => e.ts.slice(0, 10) === key);
    daily.push({
      date: key,
      pv: dayViews.length,
      uv: new Set(dayViews.map(visitorId)).size,
      paid: paidOrders.filter((o) => o.paidAt?.slice(0, 10) === key).length,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  const sourceMap = new Map<string, { uv: Set<string>; reg: number; pay: Set<string> }>();
  views.forEach((e) => {
    const s = sourceMap.get(e.source) || { uv: new Set(), reg: 0, pay: new Set() };
    s.uv.add(visitorId(e));
    sourceMap.set(e.source, s);
  });
  users.filter((u) => inRange(u.createdAt)).forEach((u) => {
    const s = sourceMap.get(u.source) || { uv: new Set(), reg: 0, pay: new Set() };
    s.reg += 1;
    sourceMap.set(u.source, s);
  });
  paidOrders.forEach((o) => {
    const u = users.find((x) => x.id === o.userId);
    const key = u?.source || '未知';
    const s = sourceMap.get(key) || { uv: new Set(), reg: 0, pay: new Set() };
    s.pay.add(o.userId);
    sourceMap.set(key, s);
  });

  const pageMap = new Map<string, number>();
  views.forEach((e) => pageMap.set(e.path, (pageMap.get(e.path) || 0) + 1));

  const now = new Date();
  const activeMembers: Record<PaidTier, number> = { starter: 0, pro: 0, vip: 0 };
  users.forEach((u) => {
    const active = u.tier !== 'free' && (u.isLifetime || (u.tierExpiresAt && new Date(u.tierExpiresAt) > now));
    if (active && u.tier in activeMembers) activeMembers[u.tier as PaidTier] += 1;
  });

  return {
    pv: views.length,
    uv,
    registrations,
    payers,
    gmv,
    refunds,
    net,
    arppu: payers ? Math.round(net / payers) : 0,
    regRate: uv ? registrations / uv : 0,
    payRate: uv ? payers / uv : 0,
    funnel: [
      { label: '访问', value: uv },
      { label: '查看价格', value: distinct('view_pricing') },
      { label: '点击开通', value: distinct('click_cta') },
      { label: '完成注册', value: registrations },
      { label: '发起支付', value: distinct('checkout_start') },
      { label: '支付成功', value: payers },
    ],
    daily,
    sources: [...sourceMap.entries()]
      .map(([source, s]) => ({ source, uv: s.uv.size, registrations: s.reg, payers: s.pay.size }))
      .sort((a, b) => b.uv - a.uv),
    topPages: [...pageMap.entries()].map(([path, pv]) => ({ path, pv })).sort((a, b) => b.pv - a.pv).slice(0, 8),
    activeMembers,
  };
}

export function seedDemoData() {
  const sources = ['小红书', '抖音', '公众号', '直接访问', 'B站'];
  const paths = ['/', '/courses', '/tools', '/pricing', '/solo-company', '/about'];
  const tiers: PaidTier[] = ['starter', 'pro', 'vip'];
  const events = read<TrackEvent[]>(K.events, []);
  const users = listUsers();
  const orders = listOrders();
  const rand = (n: number) => Math.floor(Math.random() * n);

  for (let d = 29; d >= 0; d--) {
    const day = new Date();
    day.setDate(day.getDate() - d);
    const visitors = 20 + rand(40);
    for (let v = 0; v < visitors; v++) {
      const anonId = `demo_${d}_${v}`;
      const source = sources[rand(sources.length)];
      const views = 1 + rand(4);
      for (let p = 0; p < views; p++) {
        const ts = new Date(day);
        ts.setHours(8 + rand(14), rand(60));
        const path = paths[rand(paths.length)];
        events.push({ id: uid('ev'), type: 'page_view', path, anonId, source, ts: ts.toISOString(), isDemo: true });
        if (path === '/pricing') events.push({ id: uid('ev'), type: 'view_pricing', path, anonId, source, ts: ts.toISOString(), isDemo: true });
      }
      if (Math.random() < 0.12) {
        const ts = new Date(day);
        ts.setHours(12 + rand(10));
        events.push({ id: uid('ev'), type: 'click_cta', path: '/pricing', anonId, source, ts: ts.toISOString(), isDemo: true });
        const user: MemberUser = {
          id: uid('u'),
          phone: `1${String(3000000000 + rand(699999999))}`,
          nickname: `演示用户${users.length + 1}`,
          createdAt: ts.toISOString(),
          source,
          tier: 'free',
          isDemo: true,
        };
        users.push(user);
        if (Math.random() < 0.35) {
          const tier = tiers[Math.random() < 0.55 ? 0 : Math.random() < 0.85 ? 1 : 2];
          events.push({ id: uid('ev'), type: 'checkout_start', path: '/pricing', anonId, source, ts: ts.toISOString(), isDemo: true });
          const paid = Math.random() < 0.7;
          const expires = new Date(ts);
          expires.setFullYear(expires.getFullYear() + (tier === 'pro' ? 3 : 1));
          orders.push({
            id: `DEMO${uid('').slice(-8).toUpperCase()}`,
            userId: user.id,
            planId: tier,
            planName: PLAN_NAMES[tier],
            billingType: tier === 'pro' ? '3year' : 'yearly',
            amount: PLAN_PRICES[tier],
            status: paid ? 'paid' : 'pending',
            channel: '企业微信',
            createdAt: ts.toISOString(),
            paidAt: paid ? ts.toISOString() : undefined,
            isDemo: true,
          });
          if (paid) {
            user.tier = tier;
            user.tierExpiresAt = expires.toISOString();
          }
        }
      }
    }
  }
  write(K.events, events.slice(-8000));
  saveUsers(users);
  saveOrders(orders);
}

export function clearDemoData() {
  write(K.events, read<TrackEvent[]>(K.events, []).filter((e) => !e.isDemo));
  saveUsers(listUsers().filter((u) => !u.isDemo));
  saveOrders(listOrders().filter((o) => !o.isDemo));
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return '\uFEFF' + [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
}

export function downloadFile(name: string, content: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
