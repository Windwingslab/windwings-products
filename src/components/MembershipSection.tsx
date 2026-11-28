import React, { useEffect, useState } from 'react';
import { MembershipTier, SiteContent } from '../content/siteCmsData';
import { MemberUser, OrderRecord, createOrder, track, PaidTier } from '../services/store';
import { Check, Minus, ArrowRight, MessageSquare, X } from 'lucide-react';

interface MembershipSectionProps {
  tiers: MembershipTier[];
  session: MemberUser | null;
  wechat: string;
  comparison?: SiteContent['pages']['pricing']['comparison'];
  autoPlanId?: string | null;
}

const ACCENT: Record<string, { pill: string; head: string; border: string }> = {
  tier199: { pill: 'bg-[#C3DBFF] text-[#0A0D27]', head: 'bg-[#E7F1FF]', border: 'border-black/[0.08]' },
  tier998: { pill: 'bg-[#D1F48C] text-[#273416]', head: 'bg-[#EEFAD2]', border: 'border-[#18181b] ring-2 ring-[#18181b]' },
  tier3999: { pill: 'bg-[#FFFA64] text-[#441F16]', head: 'bg-[#FFFCC2]', border: 'border-black/[0.12]' },
};

export const MembershipSection: React.FC<MembershipSectionProps> = ({ tiers, session, wechat, comparison, autoPlanId }) => {
  const [pending, setPending] = useState<{ tier: MembershipTier; order: OrderRecord } | null>(null);

  const startCheckout = (tier: MembershipTier) => {
    track('click_cta');
    if (!session) {
      window.location.hash = `#/login?next=/pricing&plan=${tier.id}`;
      return;
    }
    const order = createOrder(tier.id as PaidTier);
    if (tier.purchaseUrl && tier.purchaseUrl !== 'TODO') window.open(tier.purchaseUrl, '_blank', 'noreferrer');
    setPending({ tier, order });
  };

  useEffect(() => {
    if (!autoPlanId || !session) return;
    const tier = tiers.find((t) => t.id === autoPlanId);
    if (tier) startCheckout(tier);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlanId, session?.id]);

  return (
    <section className="px-4 sm:px-6">
      <div className="max-w-[1240px] mx-auto space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {tiers.map((tier) => {
            const a = ACCENT[tier.id] || ACCENT.tier199;
            return (
              <div
                key={tier.id}
                className={`bg-white rounded-[24px] border ${a.border} p-6 sm:p-7 flex flex-col justify-between gap-7 relative transition-transform duration-300 hover:-translate-y-1`}
              >
                {tier.featured && (
                  <span className="absolute -top-3 left-7 px-3 py-1 rounded-full bg-[#18181b] text-[#FFFA64] text-[11px] font-bold">
                    最受欢迎
                  </span>
                )}
                <div className="space-y-5">
                  <div className={`rounded-2xl p-5 ${a.head} space-y-1.5`}>
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold ${a.pill}`}>{tier.badge}</span>
                    <h3 className="text-[22px] font-black tracking-[-0.02em] text-[#18181b] truncate">{tier.name}</h3>
                    <p className="text-[13.5px] text-[#18181b]/70 truncate">{tier.tagline}</p>
                  </div>
                  <div className="flex items-baseline gap-1 px-1">
                    <span className="text-[18px] font-bold">¥</span>
                    <span className="text-[52px] font-black leading-none tracking-[-0.04em] text-[#18181b] tabular-nums">{tier.price}</span>
                    <span className="text-[14px] font-bold text-[#64646b] ml-1">{tier.period}</span>
                  </div>
                  <ul className="space-y-3 pt-4 border-t border-black/[0.07]">
                    {tier.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-[14px] text-[#18181b]/85 leading-snug">
                        <span className="w-5 h-5 rounded-full bg-[#F4F4F4] flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => startCheckout(tier)}
                  className={tier.featured || tier.id === 'tier3999' ? 'ploy-btn-primary w-full !py-4' : 'ploy-btn-secondary w-full !py-4'}
                >
                  <span>{tier.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        {comparison && comparison.length > 0 && (
          <div className="ploy-section-island p-6 sm:p-10 overflow-x-auto">
            <h3 className="ploy-section-title text-[26px] sm:text-[32px] mb-6">权益对比</h3>
            <table className="w-full min-w-[640px] text-left border-collapse text-[14px]">
              <thead>
                <tr className="border-b-2 border-[#18181b]/15 font-bold">
                  <th className="py-3 pr-4 w-[40%]">权益</th>
                  {tiers.map((t) => (
                    <th key={t.id} className="py-3 px-3">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[12px] ${ACCENT[t.id]?.pill}`}>{t.name}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.07]">
                {comparison.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F4F4F4]/60">
                    <td className="py-3.5 pr-4 font-medium">{row.feature}</td>
                    {[row.t199, row.t998, row.t3999].map((v, c) => (
                      <td key={c} className="py-3.5 px-3">
                        {v === '✓' ? (
                          <span className="inline-flex w-6 h-6 rounded-full bg-[#D1F48C] items-center justify-center">
                            <Check className="w-3.5 h-3.5 text-[#273416]" />
                          </span>
                        ) : v === '—' || v === '-' ? (
                          <Minus className="w-4 h-4 text-[#18181b]/30" />
                        ) : (
                          <span className="font-bold">{v}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pending && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPending(null)}>
          <div className="w-full max-w-md bg-white rounded-[24px] p-7 shadow-2xl space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-[#FFFA64] text-[12px] font-bold">订单已创建</span>
              <button type="button" onClick={() => setPending(null)} aria-label="关闭">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <h3 className="text-[22px] font-black">{pending.tier.name}</h3>
              <p className="text-[32px] font-black tabular-nums">
                ¥{pending.tier.price} <span className="text-[14px] font-medium text-[#64646b]">{pending.tier.period}</span>
              </p>
              <p className="font-mono text-[12px] text-[#64646b] mt-1">订单号：{pending.order.id}</p>
            </div>
            <div className="bg-[#F4F4F4] rounded-2xl p-4 space-y-3 text-[13.5px] leading-relaxed">
              <p>
                {pending.tier.purchaseUrl && pending.tier.purchaseUrl !== 'TODO'
                  ? '已在新窗口打开付款页。付款完成后，'
                  : '目前为人工开通：'}
                请把<strong>订单号</strong>发给风哥微信，确认后为你开通会员。
              </p>
              <div className="bg-white rounded-xl p-3 flex items-center justify-between font-mono text-[13px]">
                <span className="inline-flex items-center gap-2 font-bold">
                  <MessageSquare className="w-4 h-4 text-[#5B8DEF]" />
                  {wechat}
                </span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(`${wechat}`)}
                  className="px-3 py-1 rounded-full bg-[#18181b] text-white text-[11px] font-bold"
                >
                  复制微信号
                </button>
              </div>
            </div>
            <a href="#/me" onClick={() => setPending(null)} className="ploy-btn-primary w-full !py-3.5">
              查看我的订单
            </a>
          </div>
        </div>
      )}
    </section>
  );
};
