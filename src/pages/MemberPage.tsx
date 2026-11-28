import React, { useEffect, useState } from 'react';
import { SiteCmsDatabase, TIER_LABELS, TIER_RANK } from '../content/siteCmsData';
import { MemberUser, OrderRecord, ToolLicenseRecord, listOrders, logout, PLAN_NAMES } from '../services/store';
import { ApiError, apiClaimToolLicense, apiFetchMe, apiLogoutUser, isBackendOnline } from '../services/api';
import { navigate } from '../services/route';
import { ArrowRight, LogOut, KeyRound, Lock, Unlock, Copy, Check } from 'lucide-react';

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: '待确认', cls: 'bg-[#FFFCC2] text-[#9A6B00]' },
  paid: { label: '已开通', cls: 'bg-[#D1F48C] text-[#273416]' },
  refunded: { label: '已退款', cls: 'bg-[#F4F4F4] text-[#64646b]' },
};

export const MemberPage: React.FC<{
  cms: SiteCmsDatabase;
  session: MemberUser | null;
  onAuthRefresh?: () => Promise<void>;
}> = ({ cms, session, onAuthRefresh }) => {
  const online = isBackendOnline();
  const [serverOrders, setServerOrders] = useState<OrderRecord[]>([]);
  const [licenses, setLicenses] = useState<ToolLicenseRecord[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const loadMe = async () => {
    if (!online) return;
    try {
      const data = await apiFetchMe();
      setServerOrders((data.orders || []) as unknown as OrderRecord[]);
      setLicenses((data.licenses || []) as unknown as ToolLicenseRecord[]);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    void loadMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, session?.id]);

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

  const orders = online ? serverOrders : listOrders().filter((o) => o.userId === session.id).reverse();
  const tier = TIER_LABELS[session.tier];
  const expires = session.isLifetime ? '永久有效' : session.tierExpiresAt ? `有效期至 ${new Date(session.tierExpiresAt).toLocaleDateString('zh-CN')}` : null;
  const tools = cms.tools.map((t) => ({
    ...t,
    unlocked: TIER_RANK[session.tier] >= TIER_RANK[t.unlockTier],
    license: licenses.find((l) => l.tool_id === t.id),
  }));

  const handleClaim = async (toolId: string) => {
    if (!online) {
      alert('工具授权码发放需要连接加密后端服务后启用。');
      return;
    }
    setClaimingId(toolId);
    try {
      await apiClaimToolLicense(toolId, false);
      await loadMe();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CONSUMPTION_CONFIRM_REQUIRED') {
        if (confirm(err.message)) {
          await apiClaimToolLicense(toolId, true);
          await loadMe();
        }
      } else {
        alert(err instanceof Error ? err.message : '领取授权码失败');
      }
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div className="pt-[120px] sm:pt-[140px] pb-10 px-4 sm:px-6">
      <div className="max-w-[1100px] mx-auto space-y-6">
        <section className="rounded-[28px] bg-[#18181b] text-white p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-white/50 text-[13px]">你好，{session.nickname}</p>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-[13px] border ${tier.colorClass}`}>{session.tier === 'free' ? '免费用户' : tier.label}</span>
              {expires && <span className="text-[13px] text-white/75 font-bold">{expires}</span>}
            </div>
            <p className="text-white/50 text-[12px] font-mono">{session.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')}</p>
          </div>
          <div className="flex gap-2">
            <a href="#/pricing" className="ploy-btn-secondary">
              {session.tier === 'free' ? '开通会员' : '升级 / 续费'}
            </a>
            <button
              type="button"
              onClick={async () => {
                if (online) {
                  await apiLogoutUser().catch(() => {});
                  if (onAuthRefresh) await onAuthRefresh();
                } else {
                  logout();
                }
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
            <h2 className="text-[20px] font-black">我的工具与独立软件授权</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {tools.map((t) => (
                <div key={t.id} className={`rounded-2xl p-4 border space-y-2.5 ${t.unlocked ? 'border-black/10 bg-white' : 'border-dashed border-black/15 bg-[#F4F4F4]'}`}>
                  <div className="flex items-center gap-3">
                    <img src={t.coverImage} alt="" className={`w-14 h-10 rounded-lg object-cover ${t.unlocked ? '' : 'grayscale opacity-60'}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-bold truncate">{t.shortTitle}</div>
                      <div className="text-[11.5px] text-[#64646b] truncate">{t.unlocked ? '已具备使用权' : t.unlockLabel}</div>
                    </div>
                    {t.unlocked ? <Unlock className="w-4 h-4 text-[#7CB518]" /> : <Lock className="w-4 h-4 text-[#64646b]" />}
                  </div>

                  {t.unlocked && (
                    t.license ? (
                      <div className="rounded-xl bg-[#F4F4F4] px-3 py-2 flex items-center justify-between gap-2">
                        <code className="font-mono text-[11px] font-bold truncate">{t.license.license_key}</code>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(t.license!.license_key);
                            setCopiedKey(t.license!.license_key);
                            setTimeout(() => setCopiedKey(null), 1600);
                          }}
                          className="text-[11px] font-bold text-[#18181b] inline-flex items-center gap-1 shrink-0"
                        >
                          {copiedKey === t.license.license_key ? <Check className="w-3.5 h-3.5 text-[#7CB518]" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedKey === t.license.license_key ? '已复制' : '复制授权码'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={claimingId === t.id}
                        onClick={() => void handleClaim(t.id)}
                        className="w-full py-2 rounded-xl bg-[#18181b] text-white text-[12px] font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#FFFA64]" />
                        {claimingId === t.id ? '生成中…' : '领取正版授权码'}
                      </button>
                    )
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="lg:col-span-5 ploy-section-island p-6 sm:p-8 space-y-4">
            <h2 className="text-[20px] font-black">我的订单</h2>
            {orders.length === 0 ? (
              <p className="text-[14px] text-[#64646b]">还没有订单。</p>
            ) : (
              <ul className="space-y-2.5">
                {orders.map((o) => (
                  <li key={o.id} className="rounded-2xl bg-[#F4F4F4] p-4 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[14px] font-bold truncate">{o.planName || PLAN_NAMES[o.planId]}</div>
                        <div className="text-[11.5px] font-mono text-[#64646b]">
                          {o.id} · {new Date(o.createdAt).toLocaleDateString('zh-CN')}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[15px] font-black tabular-nums">¥{o.amount}</div>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${STATUS[o.status].cls}`}>{STATUS[o.status].label}</span>
                      </div>
                    </div>
                    {o.status === 'paid' && (
                      <div className="text-[11.5px] text-[#64646b] border-t border-black/[0.06] pt-2">
                        {o.consumedAt
                          ? `数字权益已消费交付（累计解锁 ${o.consumptionCount || 1} 次）`
                          : '当前处于 7 天零消费保护期（未解锁任何付费权益）'}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {orders.some((o) => o.status === 'pending') && (
              <p className="text-[12.5px] text-[#9A6B00] bg-[#FFFCC2] rounded-xl px-4 py-3">
                待确认订单：企业微信付款后把订单号发给风哥企微 {cms.site.footer.wechat}，核对后秒开。
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
