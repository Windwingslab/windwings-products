import React from 'react';
import { SiteCmsDatabase, TIER_LABELS, TIER_RANK } from '../content/siteCmsData';
import { MemberUser, listOrders, logout, PLAN_NAMES } from '../services/store';
import { navigate } from '../services/route';
import { ArrowRight, LogOut, KeyRound, Lock, Unlock } from 'lucide-react';

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: '待确认', cls: 'bg-[#FFFCC2] text-[#9A6B00]' },
  paid: { label: '已开通', cls: 'bg-[#D1F48C] text-[#273416]' },
  refunded: { label: '已退款', cls: 'bg-[#F4F4F4] text-[#64646b]' },
};

export const MemberPage: React.FC<{ cms: SiteCmsDatabase; session: MemberUser | null }> = ({ cms, session }) => {
  if (!session) {
    return (
      <div className="pt-[160px] pb-20 px-4 text-center space-y-4">
        <h1 className="text-[28px] font-black">请先登录</h1>
        <a href="#/login?next=/me" className="ploy-btn-primary">
          登录 / 注册
          <ArrowRight className="w-4 h-4" />
        </a>
      </div>
    );
  }

  const orders = listOrders().filter((o) => o.userId === session.id).reverse();
  const tier = TIER_LABELS[session.tier];
  const expires = session.tierExpiresAt ? new Date(session.tierExpiresAt).toLocaleDateString('zh-CN') : null;
  const tools = cms.tools.map((t) => ({ ...t, unlocked: TIER_RANK[session.tier] >= TIER_RANK[t.unlockTier] }));

  return (
    <div className="pt-[120px] sm:pt-[140px] pb-10 px-4 sm:px-6">
      <div className="max-w-[1100px] mx-auto space-y-6">
        <section className="rounded-[28px] bg-[#18181b] text-white p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-white/50 text-[13px]">你好，{session.nickname}</p>
            <div className="flex items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-[13px] border ${tier.colorClass}`}>{session.tier === 'free' ? '免费用户' : tier.label}</span>
              {expires && <span className="text-[13px] text-white/60">有效期至 {expires}</span>}
            </div>
            <p className="text-white/50 text-[12px] font-mono">{session.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')}</p>
          </div>
          <div className="flex gap-2">
            <a href="#/pricing" className="ploy-btn-secondary">
              {session.tier === 'free' ? '开通会员' : '续费 / 升级'}
            </a>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="px-4 rounded-full border border-white/20 text-[13px] font-bold inline-flex items-center gap-1.5 hover:bg-white/10"
            >
              <LogOut className="w-4 h-4" />
              退出
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 ploy-section-island p-6 sm:p-8 space-y-4">
            <h2 className="text-[20px] font-black">我的工具</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {tools.map((t) => (
                <div key={t.id} className={`rounded-2xl p-4 border flex items-center gap-3 ${t.unlocked ? 'border-black/10 bg-white' : 'border-dashed border-black/15 bg-[#F4F4F4]'}`}>
                  <img src={t.coverImage} alt="" className={`w-14 h-10 rounded-lg object-cover ${t.unlocked ? '' : 'grayscale opacity-60'}`} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-bold truncate">{t.shortTitle}</div>
                    <div className="text-[11.5px] text-[#64646b] truncate">{t.unlocked ? '已解锁' : t.unlockLabel}</div>
                  </div>
                  {t.unlocked ? <Unlock className="w-4 h-4 text-[#7CB518]" /> : <Lock className="w-4 h-4 text-[#64646b]" />}
                </div>
              ))}
            </div>
            <p className="flex items-center gap-2 text-[12.5px] text-[#64646b] bg-[#F4F4F4] rounded-xl px-4 py-3">
              <KeyRound className="w-4 h-4" />
              工具授权码与下载地址将在系统 V1 上线后在这里发放。
            </p>
          </section>

          <section className="lg:col-span-5 ploy-section-island p-6 sm:p-8 space-y-4">
            <h2 className="text-[20px] font-black">我的订单</h2>
            {orders.length === 0 ? (
              <p className="text-[14px] text-[#64646b]">还没有订单。</p>
            ) : (
              <ul className="space-y-2.5">
                {orders.map((o) => (
                  <li key={o.id} className="rounded-2xl bg-[#F4F4F4] p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[14px] font-bold truncate">{PLAN_NAMES[o.planId]}</div>
                      <div className="text-[11.5px] font-mono text-[#64646b]">
                        {o.id} · {new Date(o.createdAt).toLocaleDateString('zh-CN')}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[15px] font-black tabular-nums">¥{o.amount}</div>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${STATUS[o.status].cls}`}>{STATUS[o.status].label}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {orders.some((o) => o.status === 'pending') && (
              <p className="text-[12.5px] text-[#9A6B00] bg-[#FFFCC2] rounded-xl px-4 py-3">
                待确认订单：付款后把订单号发给风哥微信 {cms.site.footer.wechat}，确认后开通。
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
