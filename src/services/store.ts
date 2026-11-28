/**
 * 会员 / 订单 / 埋点 数据服务（V0.9 本地适配器）
 *
 * 当前所有数据存放在当前浏览器 localStorage，仅用于把产品流程和后台界面跑通。
 * V1 后端上线后，保持本文件导出的函数签名不变，把实现替换为调用后端 API 即可。
 */
import { AccessTier, TIER_RANK } from '../content/siteCmsData';

export type PaidTier = Exclude<AccessTier, 'free'>;

export interface MemberUser {
  id: string;
  phone: string;
  nickname: string;
  createdAt: string;
  source: string;
  tier: AccessTier;
  tierExpiresAt?: string;
  isDemo?: boolean;
}

export interface OrderRecord {
  id: string;
  userId: string;
  planId: PaidTier;
  amount: number;
  status: 'pending' | 'paid' | 'refunded';
  channel: string;
  createdAt: string;
  paidAt?: string;
  isDemo?: boolean;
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
  users: 'fry_users',
  orders: 'fry_orders',
  events: 'fry_events',
  session: 'fry_session',
  anon: 'fry_anon',
  source: 'fry_source',
};

export const PLAN_PRICES: Record<PaidTier, number> = { tier199: 199, tier998: 998, tier3999: 3999 };
export const PLAN_NAMES: Record<PaidTier, string> = { tier199: '199 基础会员', tier998: '998 全课通', tier3999: '3999 合伙人' };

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

function emitSession() {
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

// —— 埋点 ——
export function track(type: EventType, path: string = window.location.hash.replace(/^#/, '') || '/') {
  const events = read<TrackEvent[]>(K.events, []);
  events.push({
    id: uid('ev'),
    type,
    path: path.split('?')[0],
    anonId: getAnonId(),
    userId: getSession()?.id,
    source: getSource(),
    ts: new Date().toISOString(),
  });
  write(K.events, events.slice(-8000));
}

// —— 会话与账号 ——
export function listUsers(): MemberUser[] {
  return read<MemberUser[]>(K.users, []);
}
function saveUsers(users: MemberUser[]) {
  write(K.users, users);
}

export function getSession(): MemberUser | null {
  const id = localStorage.getItem(K.session);
  if (!id) return null;
  const user = listUsers().find((u) => u.id === id) || null;
  return user ? withExpiry(user) : null;
}

function withExpiry(user: MemberUser): MemberUser {
  if (user.tier !== 'free' && user.tierExpiresAt && new Date(user.tierExpiresAt) < new Date()) {
    return { ...user, tier: 'free' };
  }
  return user;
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
  if (required === 'free') return true;
  if (!user) return false;
  return TIER_RANK[withExpiry(user).tier] >= TIER_RANK[required];
}

// —— 订单 ——
export function listOrders(): OrderRecord[] {
  return read<OrderRecord[]>(K.orders, []);
}
function saveOrders(orders: OrderRecord[]) {
  write(K.orders, orders);
}

export function createOrder(planId: PaidTier, channel = '托管平台'): OrderRecord {
  const user = getSession();
  if (!user) throw new Error('请先登录');
  const order: OrderRecord = {
    id: `FRY${Date.now().toString().slice(-8)}`,
    userId: user.id,
    planId,
    amount: PLAN_PRICES[planId],
    status: 'pending',
    channel,
    createdAt: new Date().toISOString(),
  };
  saveOrders([...listOrders(), order]);
  track('checkout_start');
  return order;
}

function grantTier(userId: string, tier: PaidTier) {
  const users = listUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return;
  const current = withExpiry(users[idx]);
  const base =
    current.tier === tier && current.tierExpiresAt && new Date(current.tierExpiresAt) > new Date()
      ? new Date(current.tierExpiresAt)
      : new Date();
  base.setFullYear(base.getFullYear() + 1);
  const newTier = TIER_RANK[tier] >= TIER_RANK[current.tier] ? tier : current.tier;
  users[idx] = { ...users[idx], tier: newTier, tierExpiresAt: base.toISOString() };
  saveUsers(users);
  emitSession();
}

/** 后台：标记订单已支付并开通 1 年会员 */
export function markOrderPaid(orderId: string) {
  const orders = listOrders();
  const order = orders.find((o) => o.id === orderId);
  if (!order || order.status === 'paid') return;
  order.status = 'paid';
  order.paidAt = new Date().toISOString();
  saveOrders(orders);
  grantTier(order.userId, order.planId);
  const events = read<TrackEvent[]>(K.events, []);
  events.push({ id: uid('ev'), type: 'paid', path: '/pricing', anonId: 'admin', userId: order.userId, source: '后台', ts: order.paidAt });
  write(K.events, events.slice(-8000));
}

export function markOrderRefunded(orderId: string) {
  const orders = listOrders();
  const order = orders.find((o) => o.id === orderId);
  if (!order) return;
  order.status = 'refunded';
  saveOrders(orders);
}

/** 后台：手动开通（线下收款时使用），会生成一笔“手动开通”订单便于对账 */
export function grantMembershipManually(userId: string, tier: PaidTier) {
  const order: OrderRecord = {
    id: `FRY${Date.now().toString().slice(-8)}`,
    userId,
    planId: tier,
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
  users[idx] = { ...users[idx], tier: 'free', tierExpiresAt: undefined };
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

  // daily series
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

  // sources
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
  const activeMembers: Record<PaidTier, number> = { tier199: 0, tier998: 0, tier3999: 0 };
  users.forEach((u) => {
    if (u.tier !== 'free' && u.tierExpiresAt && new Date(u.tierExpiresAt) > now) activeMembers[u.tier as PaidTier] += 1;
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

// —— 演示数据（仅用于预览后台界面，可一键清除） ——
export function seedDemoData() {
  const sources = ['小红书', '抖音', '公众号', '直接访问', 'B站'];
  const paths = ['/', '/courses', '/tools', '/pricing', '/solo-company', '/about'];
  const tiers: PaidTier[] = ['tier199', 'tier998', 'tier3999'];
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
          const tier = tiers[Math.random() < 0.6 ? 0 : Math.random() < 0.8 ? 1 : 2];
          events.push({ id: uid('ev'), type: 'checkout_start', path: '/pricing', anonId, source, ts: ts.toISOString(), isDemo: true });
          const paid = Math.random() < 0.7;
          const expires = new Date(ts);
          expires.setFullYear(expires.getFullYear() + 1);
          orders.push({
            id: `DEMO${uid('').slice(-8).toUpperCase()}`,
            userId: user.id,
            planId: tier,
            amount: PLAN_PRICES[tier],
            status: paid ? 'paid' : 'pending',
            channel: '托管平台',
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
