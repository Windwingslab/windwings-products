import React, { useEffect, useMemo, useState } from 'react';
import {
  listUsers,
  listOrders,
  grantMembershipManually,
  revokeMembership,
  markOrderPaid,
  markOrderRefunded,
  PLAN_NAMES,
  PaidTier,
  MemberUser,
  OrderRecord,
  toCsv,
  downloadFile,
  emitSession,
} from '../../services/store';
import {
  apiAdminConfirmOrder,
  apiAdminFreezeMember,
  apiAdminGetMembers,
  apiAdminGetOrders,
  apiAdminGrantMember,
  apiAdminKickMemberSessions,
  apiAdminMarkCommunity,
  apiAdminRefundOrder,
  apiAdminResetMemberPassword,
  apiAdminRevokeMember,
  ApiError,
  isBackendOnline,
} from '../../services/api';
import { TIER_LABELS } from '../../content/siteCmsData';
import { Search, Download, ShieldAlert, ShieldCheck, ChevronDown, Copy, Check } from 'lucide-react';

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString('zh-CN', { hour12: false }) : '—');

type EnrichedMember = MemberUser & { spent: number; unlockCount?: number; lastAccessAt?: string; activeSessions?: number };

export const MembersPanel: React.FC = () => {
  const online = isBackendOnline();
  const [q, setQ] = useState('');
  const [tierFilter, setTierFilter] = useState('all');
  const [version, setVersion] = useState(0);
  const [serverMembers, setServerMembers] = useState<EnrichedMember[]>([]);
  const [resetBanner, setResetBanner] = useState<{ nickname: string; phone: string; tempPassword: string } | null>(null);
  const [copiedPw, setCopiedPw] = useState(false);
  const refresh = () => setVersion((v) => v + 1);

  useEffect(() => {
    if (!online) return;
    apiAdminGetMembers()
      .then((res) => setServerMembers((res.members || []) as unknown as EnrichedMember[]))
      .catch(() => setServerMembers([]));
  }, [online, version]);

  const users = useMemo<EnrichedMember[]>(() => {
    const base: EnrichedMember[] = online
      ? serverMembers
      : listUsers()
          .map((u) => {
            const expired = !u.isLifetime && u.tierExpiresAt && new Date(u.tierExpiresAt) < new Date();
            const paid = listOrders().filter((o) => o.userId === u.id && o.status === 'paid');
            return { ...u, tier: expired ? ('free' as const) : u.tier, spent: paid.reduce((s, o) => s + o.amount, 0) };
          })
          .reverse();
    return base
      .filter((u) => (tierFilter === 'all' ? true : u.tier === tierFilter))
      .filter((u) => !q || u.phone.includes(q) || u.nickname.includes(q));
  }, [online, serverMembers, q, tierFilter, version]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64646b]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索手机号 / 昵称" className="pl-9 pr-3 py-2 rounded-full border border-black/15 text-[13px] w-60" />
        </div>
        <select value={tierFilter} onChange={(e) => setTierFilter(e.target.value)} className="px-3 py-2 rounded-full border border-black/15 text-[13px]">
          <option value="all">全部档位</option>
          <option value="free">免费用户</option>
          <option value="starter">年费会员（¥268）</option>
          <option value="pro">3年全课通（¥698）</option>
          <option value="vip">黑金 VIP（¥3980）</option>
        </select>
        <span className="text-[13px] text-[#64646b]">共 {users.length} 人</span>
        <button
          type="button"
          onClick={() =>
            downloadFile(
              `会员-${new Date().toISOString().slice(0, 10)}.csv`,
              toCsv(
                users.map((u) => ({
                  昵称: u.nickname,
                  手机号: u.phone,
                  档位: TIER_LABELS[u.tier].label,
                  有效期: u.isLifetime ? '永久' : fmt(u.tierExpiresAt),
                  状态: u.isFrozen ? '已冻结' : '正常',
                  累计消费: u.spent,
                  内容解锁次数: u.unlockCount ?? 0,
                  来源: u.source,
                  注册时间: fmt(u.createdAt),
                }))
              )
            )
          }
          className="ml-auto px-4 py-2 rounded-full bg-white border border-black/15 text-[13px] font-bold inline-flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" />
          导出 CSV
        </button>
      </div>

      {resetBanner && (
        <div className="rounded-2xl bg-[#FFFCC2] border border-[#E9DC4A] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#441F16]">
          <div>
            已为 <strong>{resetBanner.nickname}</strong>（{resetBanner.phone}）重置临时密码并踢下旧设备：
            <code className="ml-2 px-2.5 py-1 rounded-lg bg-white font-mono font-black text-[#18181b]">{resetBanner.tempPassword}</code>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(`风人院临时登录密码：${resetBanner.tempPassword}（登录后请在会员中心修改密码）`);
                setCopiedPw(true);
                setTimeout(() => setCopiedPw(false), 1800);
              }}
              className="px-3 py-1 rounded-full bg-[#18181b] text-[#FFFA64] text-[12px] font-bold inline-flex items-center gap-1"
            >
              {copiedPw ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedPw ? '已复制发给学员' : '复制临时密码'}
            </button>
            <button type="button" onClick={() => setResetBanner(null)} className="text-[12px] font-bold opacity-70 hover:opacity-100">
              关闭
            </button>
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-white border border-black/[0.08] overflow-x-auto">
        <table className="w-full min-w-[980px] text-[13px]">
          <thead className="bg-[#F4F4F4] text-[12px] text-[#64646b]">
            <tr>
              <th className="text-left px-4 py-2.5">用户</th>
              <th className="text-left">档位</th>
              <th className="text-left">有效期</th>
              <th className="text-right">累计消费</th>
              <th className="text-right">解锁 / 在线设备</th>
              <th className="text-left pl-4">来源 / 入群</th>
              <th className="text-left">注册时间</th>
              <th className="text-right pr-4">操作</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-black/[0.06]">
                <td className="px-4 py-2.5">
                  <div className="font-bold flex items-center gap-1.5">
                    {u.nickname}
                    {u.isFrozen && <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FFE3E3] text-[#C0262D]">已冻结</span>}
                    {u.isDemo && <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F4F4F4] text-[#64646b]">演示</span>}
                  </div>
                  <div className="font-mono text-[11.5px] text-[#64646b]">{u.phone}</div>
                </td>
                <td><span className={`px-2 py-0.5 rounded-full text-[11px] border ${TIER_LABELS[u.tier].colorClass}`}>{TIER_LABELS[u.tier].label}</span></td>
                <td className="text-[12px] font-bold">{u.isLifetime ? '永久有效' : u.tierExpiresAt ? new Date(u.tierExpiresAt).toLocaleDateString('zh-CN') : '—'}</td>
                <td className="text-right font-bold tabular-nums">¥{u.spent}</td>
                <td className="text-right font-mono tabular-nums text-[12px]">
                  {u.unlockCount ?? 0} 次 · {u.activeSessions ?? 0}/2 台
                </td>
                <td className="pl-4 text-[12px]">
                  <div>{u.source}</div>
                  {u.communityJoinedAt && <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-[#D1F48C] text-[#273416] font-bold">已入群核销</span>}
                </td>
                <td className="text-[12px]">{fmt(u.createdAt)}</td>
                <td className="text-right pr-4">
                  <select
                    value=""
                    onChange={async (e) => {
                      const v = e.target.value;
                      if (!v) return;
                      if (v === 'revoke') {
                        if (confirm(`确定取消 ${u.nickname} 的会员？`)) {
                          if (online) await apiAdminRevokeMember(u.id);
                          else revokeMembership(u.id);
                        }
                      } else if (v === 'freeze' || v === 'unfreeze') {
                        const freeze = v === 'freeze';
                        if (online && confirm(freeze ? `确定风控冻结 ${u.nickname}？（封禁敌台/盗版账号）` : `确定解除 ${u.nickname} 的冻结？`)) {
                          await apiAdminFreezeMember(u.id, freeze, freeze ? '管理员手动风控冻结' : '');
                        }
                      } else if (v === 'reset_pw') {
                        if (online && confirm(`确定为 ${u.nickname} 生成新的临时登录密码，并强制下线其全部设备？`)) {
                          const res = await apiAdminResetMemberPassword(u.id);
                          setResetBanner({ nickname: u.nickname, phone: u.phone, tempPassword: res.tempPassword });
                        }
                      } else if (v === 'kick') {
                        if (online && confirm(`确定强制下线 ${u.nickname} 的全部在线设备？`)) {
                          await apiAdminKickMemberSessions(u.id);
                        }
                      } else if (v === 'mark_community') {
                        if (online && confirm(`标记 ${u.nickname} 已加入企微社群？（同时将最新已付订单锁定为已消费，防止白嫖退全款）`)) {
                          await apiAdminMarkCommunity(u.id);
                        }
                      } else if (confirm(`为 ${u.nickname} 开通 ${PLAN_NAMES[v as PaidTier]}？`)) {
                        if (online) await apiAdminGrantMember(u.id, v, v === 'pro' ? '3year' : 'yearly');
                        else grantMembershipManually(u.id, v as PaidTier);
                      }
                      refresh();
                    }}
                    className="px-2 py-1 rounded-lg border border-black/15 text-[12px]"
                  >
                    <option value="">操作…</option>
                    <option value="starter">开通 年费会员 (¥268)</option>
                    <option value="pro">开通 3年全课通 (¥698)</option>
                    <option value="vip">开通 黑金 VIP (¥3980)</option>
                    {online && <option value="reset_pw">重置临时密码</option>}
                    {online && <option value="kick">强制踢下全部设备</option>}
                    {online && <option value="mark_community">标记已入群（锁防白嫖）</option>}
                    <option value="revoke">取消会员权限</option>
                    {online && <option value={u.isFrozen ? 'unfreeze' : 'freeze'}>{u.isFrozen ? '解除账号冻结' : '风控冻结该账号'}</option>}
                  </select>
                </td>
              </tr>
            ))}
            {!users.length && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-[#64646b]">暂无用户。</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: '待确认', cls: 'bg-[#FFFCC2] text-[#9A6B00]' },
  paid: { label: '已支付', cls: 'bg-[#D1F48C] text-[#273416]' },
  refunded: { label: '已退款', cls: 'bg-[#F4F4F4] text-[#64646b]' },
};

export const OrdersPanel: React.FC = () => {
  const online = isBackendOnline();
  const [status, setStatus] = useState('all');
  const [version, setVersion] = useState(0);
  const [serverOrders, setServerOrders] = useState<OrderRecord[]>([]);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  useEffect(() => {
    if (!online) return;
    apiAdminGetOrders()
      .then((res) => setServerOrders((res.orders || []) as unknown as OrderRecord[]))
      .catch(() => setServerOrders([]));
  }, [online, version]);

  const localUsers = listUsers();
  const orders = useMemo(() => {
    const src = online ? serverOrders : listOrders().slice().reverse();
    return src.filter((o) => status === 'all' || o.status === status);
  }, [online, serverOrders, status, version]);

  const nameOf = (o: OrderRecord) => ({
    nickname: o.userNickname || localUsers.find((u) => u.id === o.userId)?.nickname || '—',
    phone: o.userPhone || localUsers.find((u) => u.id === o.userId)?.phone || '',
  });
  const total = orders.filter((o) => o.status === 'paid').reduce((s, o) => s + o.amount, 0);

  const handleRefund = async (o: OrderRecord) => {
    if (!online) {
      if (confirm(`将 ${o.id} 标记为已退款？`)) {
        markOrderRefunded(o.id);
        setVersion((v) => v + 1);
      }
      return;
    }
    try {
      await apiAdminRefundOrder(o.id, false, '未消费全额退款');
      setVersion((v) => v + 1);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CONSUMED_ORDER_BLOCKED') {
        const forceOk = confirm(`${err.message}\n\n是否仍要以管理员身份【强制特批退款】？（防白嫖规则默认禁止退）`);
        if (forceOk) {
          await apiAdminRefundOrder(o.id, true, '管理员特批退款');
          setVersion((v) => v + 1);
        }
      } else {
        alert(err instanceof Error ? err.message : '退款操作失败');
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {['all', 'pending', 'paid', 'refunded'].map((s) => (
          <button key={s} type="button" onClick={() => setStatus(s)} className={`px-4 py-2 rounded-full text-[13px] font-bold ${status === s ? 'bg-[#18181b] text-white' : 'bg-white border border-black/10'}`}>
            {s === 'all' ? '全部' : STATUS[s].label}
          </button>
        ))}
        <span className="text-[13px] text-[#64646b]">{orders.length} 笔 · 已支付合计 ¥{total.toLocaleString()}</span>
        <button
          type="button"
          onClick={() =>
            downloadFile(
              `订单与防白嫖存证-${new Date().toISOString().slice(0, 10)}.csv`,
              toCsv(
                orders.map((o) => ({
                  订单号: o.id,
                  用户: nameOf(o).nickname,
                  手机号: nameOf(o).phone,
                  方案: o.planName || PLAN_NAMES[o.planId],
                  金额: o.amount,
                  状态: STATUS[o.status].label,
                  防白嫖核销状态: o.consumedAt ? `已消费(${o.consumptionCount || 1}次)` : '未消费',
                  首次消费时间: fmt(o.consumedAt),
                  渠道: o.channel,
                  创建时间: fmt(o.createdAt),
                  支付时间: fmt(o.paidAt),
                }))
              )
            )
          }
          className="ml-auto px-4 py-2 rounded-full bg-white border border-black/15 text-[13px] font-bold inline-flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" />
          导出对账与举证 CSV
        </button>
      </div>

      <p className="text-[12.5px] text-[#64646b] bg-[#F4F4F4] rounded-xl px-4 py-3">
        收款通道：短期通过企业微信收款后，在这里点「确认收款」自动开通会员；接入微信支付商户号后由回调自动入账。已消费订单将显示<strong>红色防白嫖锁</strong>并附带完整消费存证。
      </p>

      <div className="rounded-2xl bg-white border border-black/[0.08] overflow-x-auto">
        <table className="w-full min-w-[940px] text-[13px]">
          <thead className="bg-[#F4F4F4] text-[12px] text-[#64646b]">
            <tr>
              <th className="text-left px-4 py-2.5">订单号</th>
              <th className="text-left">用户</th>
              <th className="text-left">方案</th>
              <th className="text-right">金额</th>
              <th className="text-left pl-4">状态</th>
              <th className="text-left">防白嫖消费核销</th>
              <th className="text-left">创建时间</th>
              <th className="text-right pr-4">操作</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => {
              const u = nameOf(o);
              const consumed = Boolean(o.consumedAt || (o.consumptionCount && o.consumptionCount > 0));
              const open = expandedOrder === o.id;
              return (
                <React.Fragment key={o.id}>
                  <tr className="border-t border-black/[0.06]">
                    <td className="px-4 py-2.5 font-mono text-[12px]">{o.id}</td>
                    <td>
                      <div className="font-bold">{u.nickname}</div>
                      <div className="font-mono text-[11px] text-[#64646b]">{u.phone}</div>
                    </td>
                    <td>
                      <div>{o.planName || PLAN_NAMES[o.planId]}</div>
                      {o.paymentNote && <div className="text-[11px] font-bold text-[#5B8DEF] mt-0.5">付款备注：{o.paymentNote}</div>}
                    </td>
                    <td className="text-right font-bold tabular-nums">
                      <div>¥{o.amount}</div>
                      {o.discountAmount ? <div className="text-[10.5px] text-[#3E7B0F]">已抵扣 ¥{o.discountAmount}</div> : null}
                    </td>
                    <td className="pl-4"><span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${STATUS[o.status].cls}`}>{STATUS[o.status].label}</span></td>
                    <td>
                      {o.status === 'paid' ? (
                        consumed ? (
                          <button
                            type="button"
                            onClick={() => setExpandedOrder(open ? null : o.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFE3E3] text-[#C0262D] text-[11px] font-bold"
                          >
                            <ShieldAlert className="w-3 h-3" />
                            已消费 {o.consumptionCount || 1} 次（禁退）
                            <ChevronDown className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D1F48C] text-[#273416] text-[11px] font-bold">
                            <ShieldCheck className="w-3 h-3" />
                            未消费（7天内可退）
                          </span>
                        )
                      ) : (
                        <span className="text-[12px] text-[#64646b]">—</span>
                      )}
                    </td>
                    <td className="text-[12px]">{fmt(o.createdAt)}</td>
                    <td className="text-right pr-4 space-x-1.5">
                      {o.status === 'pending' && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm(`确认已收到 ${o.id} 的 ¥${o.amount}？将立即开通会员。`)) return;
                            if (online) {
                              await apiAdminConfirmOrder(o.id);
                              emitSession();
                            } else markOrderPaid(o.id);
                            setVersion((v) => v + 1);
                          }}
                          className="px-2.5 py-1 rounded-full bg-[#18181b] text-white text-[12px] font-bold"
                        >
                          确认收款
                        </button>
                      )}
                      {o.status === 'paid' && (
                        <button
                          type="button"
                          onClick={() => void handleRefund(o)}
                          className={`px-2.5 py-1 rounded-full border text-[12px] font-bold ${
                            consumed ? 'border-[#C0262D]/40 text-[#C0262D]' : 'border-black/15'
                          }`}
                        >
                          {consumed ? '防白嫖锁定' : '标记退款'}
                        </button>
                      )}
                    </td>
                  </tr>
                  {open && (
                    <tr className="bg-[#FAFAFA]">
                      <td colSpan={8} className="px-5 py-3 text-[12px] space-y-1.5">
                        <div className="font-bold text-[#18181b]">
                          抗辩举证摘要：用户于 {fmt(o.agreedTermsAt)}（IP: {o.agreedIp || '—'}）勾选同意防白嫖退款条款，并于 {fmt(o.consumedAt)} 首次确认解锁消费：
                        </div>
                        <ul className="space-y-1 font-mono text-[11.5px] text-[#64646b]">
                          {(o.accessLogs || []).map((log, i) => (
                            <li key={i}>
                              · [{fmt(log.created_at)}] {log.resource_type} · {log.resource_title || log.resource_id} · IP {log.ip}
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
            {!orders.length && <tr><td colSpan={8} className="px-4 py-8 text-center text-[#64646b]">暂无订单</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};
