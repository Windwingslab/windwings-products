import React, { useMemo, useState } from 'react';
import {
  listUsers,
  listOrders,
  grantMembershipManually,
  revokeMembership,
  markOrderPaid,
  markOrderRefunded,
  PLAN_NAMES,
  PaidTier,
  toCsv,
  downloadFile,
} from '../../services/store';
import { TIER_LABELS } from '../../content/siteCmsData';
import { Search, Download } from 'lucide-react';

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString('zh-CN', { hour12: false }) : '—');

export const MembersPanel: React.FC = () => {
  const [q, setQ] = useState('');
  const [tierFilter, setTierFilter] = useState('all');
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const users = useMemo(() => {
    const orders = listOrders();
    return listUsers()
      .map((u) => {
        const expired = u.tierExpiresAt && new Date(u.tierExpiresAt) < new Date();
        const paid = orders.filter((o) => o.userId === u.id && o.status === 'paid');
        return { ...u, tier: expired ? ('free' as const) : u.tier, spent: paid.reduce((s, o) => s + o.amount, 0) };
      })
      .filter((u) => (tierFilter === 'all' ? true : u.tier === tierFilter))
      .filter((u) => !q || u.phone.includes(q) || u.nickname.includes(q))
      .reverse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, tierFilter, version]);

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
          <option value="tier199">199 会员</option>
          <option value="tier998">998 全课通</option>
          <option value="tier3999">3999 合伙人</option>
        </select>
        <span className="text-[13px] text-[#64646b]">共 {users.length} 人</span>
        <button
          type="button"
          onClick={() =>
            downloadFile(
              `会员-${new Date().toISOString().slice(0, 10)}.csv`,
              toCsv(users.map((u) => ({ 昵称: u.nickname, 手机号: u.phone, 档位: TIER_LABELS[u.tier].label, 到期: fmt(u.tierExpiresAt), 累计消费: u.spent, 来源: u.source, 注册时间: fmt(u.createdAt) })))
            )
          }
          className="ml-auto px-4 py-2 rounded-full bg-white border border-black/15 text-[13px] font-bold inline-flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" />
          导出 CSV
        </button>
      </div>

      <div className="rounded-2xl bg-white border border-black/[0.08] overflow-x-auto">
        <table className="w-full min-w-[860px] text-[13px]">
          <thead className="bg-[#F4F4F4] text-[12px] text-[#64646b]">
            <tr>
              <th className="text-left px-4 py-2.5">用户</th>
              <th className="text-left">档位</th>
              <th className="text-left">到期</th>
              <th className="text-right">累计消费</th>
              <th className="text-left pl-4">来源</th>
              <th className="text-left">注册时间</th>
              <th className="text-right pr-4">操作</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-black/[0.06]">
                <td className="px-4 py-2.5">
                  <div className="font-bold">{u.nickname}{u.isDemo && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-[#F4F4F4] text-[#64646b]">演示</span>}</div>
                  <div className="font-mono text-[11.5px] text-[#64646b]">{u.phone}</div>
                </td>
                <td><span className={`px-2 py-0.5 rounded-full text-[11px] border ${TIER_LABELS[u.tier].colorClass}`}>{TIER_LABELS[u.tier].label}</span></td>
                <td className="text-[12px]">{u.tierExpiresAt ? new Date(u.tierExpiresAt).toLocaleDateString('zh-CN') : '—'}</td>
                <td className="text-right font-bold tabular-nums">¥{u.spent}</td>
                <td className="pl-4">{u.source}</td>
                <td className="text-[12px]">{fmt(u.createdAt)}</td>
                <td className="text-right pr-4">
                  <select
                    value=""
                    onChange={(e) => {
                      const v = e.target.value;
                      if (!v) return;
                      if (v === 'revoke') {
                        if (confirm(`确定取消 ${u.nickname} 的会员？`)) revokeMembership(u.id);
                      } else if (confirm(`为 ${u.nickname} 开通 / 续费 ${PLAN_NAMES[v as PaidTier]} 一年？会生成一笔“手动开通”订单。`)) {
                        grantMembershipManually(u.id, v as PaidTier);
                      }
                      refresh();
                    }}
                    className="px-2 py-1 rounded-lg border border-black/15 text-[12px]"
                  >
                    <option value="">操作…</option>
                    <option value="tier199">开通 / 续费 199</option>
                    <option value="tier998">开通 / 续费 998</option>
                    <option value="tier3999">开通 / 续费 3999</option>
                    <option value="revoke">取消会员</option>
                  </select>
                </td>
              </tr>
            ))}
            {!users.length && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-[#64646b]">暂无用户。可以去前台注册一个测试账号，或在数据看板生成演示数据。</td></tr>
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
  const [status, setStatus] = useState('all');
  const [version, setVersion] = useState(0);
  const users = listUsers();

  const orders = useMemo(
    () => listOrders().filter((o) => status === 'all' || o.status === status).reverse(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [status, version]
  );
  const nameOf = (id: string) => users.find((u) => u.id === id);
  const total = orders.filter((o) => o.status === 'paid').reduce((s, o) => s + o.amount, 0);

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
              `订单-${new Date().toISOString().slice(0, 10)}.csv`,
              toCsv(orders.map((o) => ({ 订单号: o.id, 用户: nameOf(o.userId)?.nickname, 手机号: nameOf(o.userId)?.phone, 方案: PLAN_NAMES[o.planId], 金额: o.amount, 状态: STATUS[o.status].label, 渠道: o.channel, 创建: fmt(o.createdAt), 支付: fmt(o.paidAt) })))
            )
          }
          className="ml-auto px-4 py-2 rounded-full bg-white border border-black/15 text-[13px] font-bold inline-flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" />
          导出对账单
        </button>
      </div>

      <p className="text-[12.5px] text-[#64646b] bg-[#F4F4F4] rounded-xl px-4 py-3">
        过渡期收款走托管平台，没有自动回调：用户把订单号发到微信后，在托管平台核对到账，再在这里点「确认收款」，系统会自动为用户开通 1 年会员。
      </p>

      <div className="rounded-2xl bg-white border border-black/[0.08] overflow-x-auto">
        <table className="w-full min-w-[820px] text-[13px]">
          <thead className="bg-[#F4F4F4] text-[12px] text-[#64646b]">
            <tr>
              <th className="text-left px-4 py-2.5">订单号</th>
              <th className="text-left">用户</th>
              <th className="text-left">方案</th>
              <th className="text-right">金额</th>
              <th className="text-left pl-4">状态</th>
              <th className="text-left">渠道</th>
              <th className="text-left">创建时间</th>
              <th className="text-right pr-4">操作</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-black/[0.06]">
                <td className="px-4 py-2.5 font-mono text-[12px]">{o.id}</td>
                <td>
                  <div className="font-bold">{nameOf(o.userId)?.nickname || '—'}</div>
                  <div className="font-mono text-[11px] text-[#64646b]">{nameOf(o.userId)?.phone}</div>
                </td>
                <td>{PLAN_NAMES[o.planId]}</td>
                <td className="text-right font-bold tabular-nums">¥{o.amount}</td>
                <td className="pl-4"><span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${STATUS[o.status].cls}`}>{STATUS[o.status].label}</span></td>
                <td>{o.channel}</td>
                <td className="text-[12px]">{fmt(o.createdAt)}</td>
                <td className="text-right pr-4 space-x-1.5">
                  {o.status === 'pending' && (
                    <button type="button" onClick={() => { if (confirm(`确认已收到 ${o.id} 的 ¥${o.amount}？将为用户开通 1 年会员。`)) { markOrderPaid(o.id); setVersion((v) => v + 1); } }} className="px-2.5 py-1 rounded-full bg-[#18181b] text-white text-[12px] font-bold">
                      确认收款
                    </button>
                  )}
                  {o.status === 'paid' && (
                    <button type="button" onClick={() => { if (confirm(`将 ${o.id} 标记为已退款？（会员权益需另行在会员管理中取消）`)) { markOrderRefunded(o.id); setVersion((v) => v + 1); } }} className="px-2.5 py-1 rounded-full border border-black/15 text-[12px] font-bold">
                      标记退款
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {!orders.length && <tr><td colSpan={8} className="px-4 py-8 text-center text-[#64646b]">暂无订单</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};
