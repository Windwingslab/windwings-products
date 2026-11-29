import React, { useEffect, useState } from 'react';
import { MembershipTier, PaymentConfig, SiteContent, TIER_RANK } from '../content/siteCmsData';
import { MemberUser, OrderRecord, createOrder, track, PaidTier, getAnonId, emitSession } from '../services/store';
import {
  apiCreateOrder,
  apiGetUpgradeQuote,
  apiRedeemCode,
  apiUpdateOrderPaymentNote,
  isBackendOnline,
  resolveMediaUrl,
  UpgradeQuote,
} from '../services/api';
import { Check, Minus, ArrowRight, MessageSquare, X, ShieldCheck, Copy, Ticket, Sparkles, CheckCircle2 } from 'lucide-react';

interface MembershipSectionProps {
  tiers: MembershipTier[];
  session: MemberUser | null;
  wechat: string;
  paymentConfig?: PaymentConfig;
  comparison?: SiteContent['pages']['pricing']['comparison'];
  autoPlanId?: string | null;
  onAuthRefresh?: () => Promise<void>;
}

const ACCENT: Record<string, { pill: string; head: string; border: string; cardBg: string; isDark?: boolean }> = {
  starter: { pill: 'bg-[#C3DBFF] text-[#0A0D27]', head: 'bg-[#E7F1FF]', border: 'border-black/[0.08]', cardBg: 'bg-white' },
  pro: { pill: 'bg-[#D1F48C] text-[#273416]', head: 'bg-[#EEFAD2]', border: 'border-[#18181b] ring-2 ring-[#18181b]', cardBg: 'bg-white' },
  vip: { pill: 'bg-[#FFFA64] text-[#441F16]', head: 'bg-[#18181b]', border: 'border-[#18181b]', cardBg: 'bg-white', isDark: true },
};

export const MembershipSection: React.FC<MembershipSectionProps> = ({
  tiers,
  session,
  wechat,
  paymentConfig,
  comparison,
  autoPlanId,
  onAuthRefresh,
}) => {
  const [confirmTier, setConfirmTier] = useState<MembershipTier | null>(null);
  const [quote, setQuote] = useState<UpgradeQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [agreedRefund, setAgreedRefund] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createErr, setCreateErr] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [paymentNoteInput, setPaymentNoteInput] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [pending, setPending] = useState<{
    tier: MembershipTier;
    order: OrderRecord;
    instructions: string;
    wecomContact?: string;
    wecomQrUrl?: string;
    payQrUrl?: string;
    codeUrl?: string;
  } | null>(null);

  // Redeem code state
  const [redeemCode, setRedeemCode] = useState('');
  const [redeemAgreed, setRedeemAgreed] = useState(false);
  const [redeemBusy, setRedeemBusy] = useState(false);
  const [redeemMsg, setRedeemMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const openCheckout = async (tier: MembershipTier) => {
    track('click_cta');
    if (!session) {
      window.location.hash = `#/login?next=/pricing&plan=${tier.id}`;
      return;
    }
    setAgreedRefund(false);
    setCreateErr('');
    setQuote(null);
    setConfirmTier(tier);
    if (isBackendOnline()) {
      setQuoteLoading(true);
      try {
        const res = await apiGetUpgradeQuote(tier.id);
        setQuote(res.quote);
      } catch {
        setQuote(null);
      } finally {
        setQuoteLoading(false);
      }
    }
  };

  const submitOrder = async () => {
    if (!confirmTier) return;
    if (!agreedRefund) {
      setCreateErr('请先阅读并勾选同意《虚拟商品防白嫖与退款规则》');
      return;
    }
    setCreating(true);
    setCreateErr('');
    try {
      if (isBackendOnline()) {
        const res = await apiCreateOrder(confirmTier.id, true, getAnonId());
        setPaymentNoteInput('');
        setNoteSaved(false);
        setPending({
          tier: confirmTier,
          order: res.order as unknown as OrderRecord,
          instructions: res.checkout.instructions,
          wecomContact: res.checkout.wecomContact || paymentConfig?.wecomContact || wechat,
          wecomQrUrl: res.checkout.wecomQrUrl || paymentConfig?.wecomQrImage,
          payQrUrl: res.checkout.payQrUrl || paymentConfig?.payQrImage,
          codeUrl: res.checkout.codeUrl,
        });
      } else {
        const amount = Number(String(confirmTier.price).replace(/[^\d.]/g, '')) || 0;
        const order = createOrder(confirmTier.id as PaidTier, amount, '企业微信', confirmTier.billingType);
        setPending({
          tier: confirmTier,
          order,
          instructions: `当前为企业微信收款通道：请复制订单号 ${order.id} 发给风哥企业微信（${wechat}），核对付款后立即为你开通对应会员权益。`,
          wecomContact: wechat,
        });
      }
      setConfirmTier(null);
    } catch (err) {
      setCreateErr(err instanceof Error ? err.message : '创建订单失败');
    } finally {
      setCreating(false);
    }
  };

  const submitPaymentNote = async () => {
    if (!pending || !paymentNoteInput.trim()) return;
    if (!isBackendOnline()) {
      setNoteSaved(true);
      return;
    }
    setNoteSaving(true);
    try {
      await apiUpdateOrderPaymentNote(pending.order.id, paymentNoteInput.trim());
      setNoteSaved(true);
    } catch (err) {
      alert(err instanceof Error ? err.message : '提交备注失败');
    } finally {
      setNoteSaving(false);
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setRedeemMsg(null);
    if (!session) {
      window.location.hash = '#/login?next=/pricing';
      return;
    }
    if (!redeemCode.trim()) return setRedeemMsg({ ok: false, text: '请输入 16 位兑换码（如 FRY-PRO-XXXX-XXXX）' });
    if (!redeemAgreed) return setRedeemMsg({ ok: false, text: '兑换前请先勾选同意《虚拟商品防白嫖与退款规则》' });
    if (!isBackendOnline()) return setRedeemMsg({ ok: false, text: '兑换码核销需要连接线上加密后端。' });

    setRedeemBusy(true);
    try {
      const res = await apiRedeemCode(redeemCode.trim(), true, getAnonId());
      if (onAuthRefresh) await onAuthRefresh();
      emitSession();
      setRedeemCode('');
      setRedeemMsg({ ok: true, text: `兑换成功！已为你开通「${String((res.order as { planName?: string })?.planName || '会员权益')}」，立即前往会员中心或课程区学习。` });
    } catch (err) {
      setRedeemMsg({ ok: false, text: err instanceof Error ? err.message : '兑换失败' });
    } finally {
      setRedeemBusy(false);
    }
  };

  useEffect(() => {
    if (!autoPlanId || !session) return;
    const tier = tiers.find((t) => t.id === autoPlanId);
    if (tier) void openCheckout(tier);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlanId, session?.id]);

  return (
    <section className="px-4 sm:px-6">
      <div className="max-w-[1240px] mx-auto space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {tiers.map((tier) => {
            const a = ACCENT[tier.id] || ACCENT.starter;
            const isUpgradeEligible = Boolean(session && session.tier !== 'free' && TIER_RANK[tier.id] > TIER_RANK[session.tier]);
            const isCurrentTier = Boolean(session && session.tier === tier.id);
            return (
              <div
                key={tier.id}
                className={`${a.cardBg} rounded-[24px] border ${a.border} p-6 sm:p-7 flex flex-col justify-between gap-7 relative transition-transform duration-300 hover:-translate-y-1`}
              >
                {(tier.promoBadge || isUpgradeEligible) && (
                  <span className="absolute -top-3 left-7 px-3 py-1 rounded-full bg-[#18181b] text-[#FFFA64] text-[11px] font-bold">
                    {isUpgradeEligible ? '支持有效期内补差价升级' : tier.promoBadge}
                  </span>
                )}
                <div className="space-y-5">
                  <div className={`rounded-2xl p-5 ${a.head} space-y-1.5`}>
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold ${a.pill}`}>{tier.badge}</span>
                    <h3 className={`text-[22px] font-black tracking-[-0.02em] truncate ${a.isDark ? 'text-white' : 'text-[#18181b]'}`}>
                      {tier.name}
                    </h3>
                    <p className={`text-[13.5px] line-clamp-2 ${a.isDark ? 'text-white/70' : 'text-[#18181b]/70'}`}>{tier.tagline}</p>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-2 px-1">
                    <div className="flex items-baseline gap-0.5">
                      <span className="text-[18px] font-bold">¥</span>
                      <span className="text-[50px] font-black leading-none tracking-[-0.04em] text-[#18181b] tabular-nums">{tier.price}</span>
                    </div>
                    <span className="text-[14px] font-bold text-[#64646b]">{tier.period}</span>
                    {tier.originalPrice && (
                      <span className="ml-auto text-[15px] font-mono font-bold text-[#64646b]/70 line-through">
                        原价 ¥{tier.originalPrice}
                      </span>
                    )}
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
                  onClick={() => void openCheckout(tier)}
                  className={tier.featured || tier.id === 'vip' ? 'ploy-btn-primary w-full !py-4' : 'ploy-btn-secondary w-full !py-4'}
                >
                  <span>{isUpgradeEligible ? '补差价升级此档位' : isCurrentTier ? '续费当前会员' : tier.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        {/* 兑换码 / 激活码 1 秒自助开通区 */}
        <form onSubmit={handleRedeem} className="rounded-[24px] bg-[#18181b] text-white p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#FFFA64] text-[11.5px] font-bold">
                <Ticket className="w-3.5 h-3.5" />
                小红书 / 微店 / 企微私域成交专属通道
              </span>
              <h3 className="text-[20px] sm:text-[24px] font-black">已有兑换码？输入激活码 1 秒自助开通会员</h3>
            </div>
            {!session && (
              <a href="#/login?next=/pricing" className="px-4 py-2 rounded-full bg-[#FFFA64] text-[#18181b] text-[13px] font-black">
                先登录后兑换 →
              </a>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={redeemCode}
              onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
              placeholder="输入兑换码，例如 FRY-PRO-7K9M-2B4X"
              className="flex-1 rounded-2xl bg-white/10 border border-white/20 px-4 py-3.5 font-mono text-[14.5px] text-white placeholder:text-white/40 outline-none focus:border-[#FFFA64]"
            />
            <button type="submit" disabled={redeemBusy} className="px-7 py-3.5 rounded-2xl bg-[#FFFA64] text-[#18181b] font-black text-[14.5px] hover:opacity-90 disabled:opacity-50 shrink-0 inline-flex items-center justify-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              {redeemBusy ? '核销开通中…' : '立即兑换开通'}
            </button>
          </div>

          <label className="flex items-start gap-2 text-[12.5px] text-white/70 cursor-pointer">
            <input type="checkbox" checked={redeemAgreed} onChange={(e) => setRedeemAgreed(e.target.checked)} className="mt-0.5 accent-[#FFFA64]" />
            <span>
              我已阅读并同意 <a href="#/terms" className="text-white underline">《用户协议》</a> 与{' '}
              <a href="#/refund" className="text-white underline">《虚拟商品防白嫖与退款规则》</a>（激活后单账号限 2 台设备同时在线）
            </span>
          </label>

          {redeemMsg && (
            <div className={`rounded-xl px-4 py-3 text-[13px] font-bold flex items-center justify-between gap-3 ${redeemMsg.ok ? 'bg-[#D1F48C] text-[#273416]' : 'bg-[#FFE3E3] text-[#C0262D]'}`}>
              <span>{redeemMsg.text}</span>
              {redeemMsg.ok && (
                <a href="#/me" className="px-3 py-1 rounded-full bg-[#18181b] text-[#FFFA64] text-[12px] shrink-0">
                  前往会员中心 →
                </a>
              )}
            </div>
          )}
        </form>

        {/* 防白嫖与消费说明条 */}
        <div className="rounded-[20px] bg-white border border-black/[0.08] p-5 flex flex-wrap items-center justify-between gap-4 text-[13.5px]">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#7CB518] shrink-0 mt-0.5" />
            <p className="text-[#18181b]/80">
              <strong>虚拟商品透明保障：</strong>付款后 7 天内保持「零消费」（未解锁付费图文/视频/提示词/工具授权/素材/未入群）可全额退；首次解锁付费内容前有二次确认，确认消费交付后不支持无理由退款。
            </p>
          </div>
          <a href="#/refund" className="font-bold text-[#18181b] underline underline-offset-4 shrink-0">
            阅读完整退款规则 →
          </a>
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
                    {[row.starter, row.pro, row.vip].map((v, c) => (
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

      {/* 下单前防白嫖规则确认 + 补差价升级弹窗 */}
      {confirmTier && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setConfirmTier(null)}>
          <div className="w-full max-w-md bg-white rounded-[24px] p-7 shadow-2xl space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-[#E7F1FF] text-[#0A0D27] text-[12px] font-bold">
                {quote?.isUpgrade ? '有效期内补差价升级' : '确认开通方案'}
              </span>
              <button type="button" onClick={() => setConfirmTier(null)} aria-label="关闭">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <h3 className="text-[22px] font-black">{confirmTier.name}</h3>
              {quoteLoading ? (
                <div className="text-[13px] text-[#64646b] mt-2">正在核算当前会员升级差价…</div>
              ) : quote?.isUpgrade ? (
                <div className="mt-2 space-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[36px] font-black tabular-nums text-[#18181b]">¥{quote.payableAmount}</span>
                    <span className="text-[13px] font-bold text-[#3E7B0F] bg-[#D1F48C] px-2.5 py-0.5 rounded-full">
                      已自动抵扣 ¥{quote.creditAmount}
                    </span>
                  </div>
                  <div className="text-[12px] text-[#64646b]">
                    目标档位原价 ¥{quote.listAmount}，自动抵扣当前有效期内已付金额，本次仅需补差价 ¥{quote.payableAmount}。
                  </div>
                </div>
              ) : (
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-[36px] font-black tabular-nums">¥{confirmTier.price}</span>
                  <span className="text-[14px] font-bold text-[#64646b]">{confirmTier.period}</span>
                  {confirmTier.originalPrice && (
                    <span className="text-[13px] font-mono text-[#64646b] line-through">原价 ¥{confirmTier.originalPrice}</span>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-[#FFFCC2]/70 border border-[#E9DC4A] p-4 text-[12.5px] leading-relaxed text-[#441F16] space-y-1.5">
              <div className="font-black">虚拟数字商品交付与防白嫖提醒：</div>
              <p>· 本会员为数字化虚拟商品，付款后 7 天内保持「零消费」可全额退；</p>
              <p>· 首次点击解锁付费图文、加密视频、提示词、工具授权、素材或社群入群码后即视为已交付消费，不再支持无理由退款；</p>
              <p>· 账号仅限本人使用（最多 2 台设备同时在线、软件授权码限绑 2 台电脑），严禁转售与爬虫扒站。</p>
            </div>

            <label className="flex items-start gap-2.5 text-[13px] cursor-pointer">
              <input
                type="checkbox"
                checked={agreedRefund}
                onChange={(e) => {
                  setAgreedRefund(e.target.checked);
                  setCreateErr('');
                }}
                className="mt-1 w-4 h-4 accent-[#18181b]"
              />
              <span>
                我已阅读并同意{' '}
                <a href="#/terms" onClick={() => setConfirmTier(null)} className="font-bold underline">《用户协议》</a> 与{' '}
                <a href="#/refund" onClick={() => setConfirmTier(null)} className="font-bold underline">《虚拟商品防白嫖与退款规则》</a>
              </span>
            </label>

            {createErr && <p className="text-[13px] font-bold text-[#C0262D]">{createErr}</p>}

            <button type="button" disabled={creating || quoteLoading} onClick={() => void submitOrder()} className="ploy-btn-primary w-full !py-3.5 disabled:opacity-50">
              {creating
                ? '正在创建订单…'
                : quote?.isUpgrade
                ? `确认补差价并生成订单 ¥${quote.payableAmount}`
                : `确认并生成订单 ¥${confirmTier.price}`}
            </button>
          </div>
        </div>
      )}

      {/* 订单已创建 / 企微收款二维码与付款备注核对弹窗 */}
      {pending && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onClick={() => setPending(null)}>
          <div className="w-full max-w-lg bg-white rounded-[24px] p-6 sm:p-7 shadow-2xl space-y-5 my-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-[#FFFA64] text-[12px] font-bold">订单已创建 · 待核对收款</span>
              <button type="button" onClick={() => setPending(null)} aria-label="关闭">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <h3 className="text-[20px] font-black">{pending.order.planName || pending.tier.name}</h3>
              <p className="text-[32px] font-black tabular-nums">
                ¥{pending.order.amount} <span className="text-[14px] font-medium text-[#64646b]">{pending.tier.period}</span>
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="font-mono text-[12px] text-[#64646b]">订单号：{pending.order.id}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(pending.order.id);
                    setCopiedId(true);
                    setTimeout(() => setCopiedId(false), 1800);
                  }}
                  className="px-2.5 py-0.5 rounded-full bg-[#F4F4F4] text-[11px] font-bold inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> {copiedId ? '已复制' : '复制单号'}
                </button>
              </div>
            </div>

            {/* 企微名片二维码 & 收款码展示 */}
            {(pending.payQrUrl || pending.wecomQrUrl) && (
              <div className="grid grid-cols-2 gap-3">
                {pending.payQrUrl && (
                  <div className="rounded-2xl border border-black/10 p-3 text-center space-y-1.5 bg-[#FAFAFA]">
                    <img src={resolveMediaUrl(pending.payQrUrl)} alt="收款码" className="w-full aspect-square object-contain rounded-xl bg-white" />
                    <div className="text-[11.5px] font-black">① 微信扫码付款 ¥{pending.order.amount}</div>
                  </div>
                )}
                {pending.wecomQrUrl && (
                  <div className="rounded-2xl border border-black/10 p-3 text-center space-y-1.5 bg-[#FAFAFA]">
                    <img src={resolveMediaUrl(pending.wecomQrUrl)} alt="风哥企业微信" className="w-full aspect-square object-contain rounded-xl bg-white" />
                    <div className="text-[11.5px] font-black">② 添加风哥企微核销</div>
                  </div>
                )}
              </div>
            )}

            <div className="bg-[#F4F4F4] rounded-2xl p-4 space-y-3 text-[13px] leading-relaxed">
              <p>{pending.instructions}</p>
              <div className="bg-white rounded-xl p-3 flex items-center justify-between font-mono text-[12.5px]">
                <span className="inline-flex items-center gap-2 font-bold">
                  <MessageSquare className="w-4 h-4 text-[#5B8DEF]" />
                  企业微信：{pending.wecomContact || wechat}
                </span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(pending.wecomContact || wechat)}
                  className="px-3 py-1 rounded-full bg-[#18181b] text-white text-[11px] font-bold"
                >
                  复制企微号
                </button>
              </div>
            </div>

            {/* 提交付款备注便于鹏哥在后台一眼核对 */}
            <div className="rounded-2xl border border-black/10 p-4 space-y-2.5 bg-[#FAFAFA]">
              <div className="text-[12.5px] font-black">已付款？填写你的微信昵称 / 转账尾号（加快秒开通）</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={paymentNoteInput}
                  onChange={(e) => setPaymentNoteInput(e.target.value)}
                  placeholder="例如：微信昵称 小明 / 已转 698"
                  className="flex-1 rounded-xl border border-black/15 bg-white px-3 py-2 text-[13px] outline-none focus:border-[#18181b]"
                />
                <button
                  type="button"
                  disabled={noteSaving || !paymentNoteInput.trim()}
                  onClick={() => void submitPaymentNote()}
                  className="px-4 py-2 rounded-xl bg-[#18181b] text-[#FFFA64] text-[12.5px] font-bold disabled:opacity-40 shrink-0"
                >
                  {noteSaving ? '提交中…' : '提交备注'}
                </button>
              </div>
              {noteSaved && (
                <div className="text-[12px] font-bold text-[#3E7B0F] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 已提交给风哥后台核对，确认收款后将自动点亮会员权益。
                </div>
              )}
            </div>

            <a href="#/me" onClick={() => setPending(null)} className="ploy-btn-primary w-full !py-3.5">
              前往会员中心查看订单与进度
            </a>
          </div>
        </div>
      )}
    </section>
  );
};
