import React, { useState } from 'react';
import { MembershipTier } from '../content/siteCmsData';
import { ABOUT_COPY as LEGACY_ABOUT } from '../content/copyData';
import {
  CheckCircle2,
  Sparkles,
  ArrowUpRight,
  MessageSquare,
  Crown,
  ShieldCheck,
} from 'lucide-react';

interface MembershipSectionProps {
  tiers: MembershipTier[];
  sectionNumber?: string;
}

export const MembershipSection: React.FC<MembershipSectionProps> = ({
  tiers,
  sectionNumber = '(05)',
}) => {
  const [selectedTierForModal, setSelectedTierForModal] =
    useState<MembershipTier | null>(null);

  return (
    <section id="membership-pricing" className="shell-container pt-12">
      <div className="flex flex-wrap items-end justify-between gap-6 pb-8 border-b border-[var(--line)]">
        <div className="space-y-2 max-w-2xl">
          <p className="eyebrow-mono text-brand">
            {sectionNumber} — MEMBERSHIP & SOLO COMPANY PLANS // 产品售卖与会员体系
          </p>
          <h2 className="text-[28px] sm:text-[40px] font-medium tracking-[-0.03em] text-text leading-tight">
            选择适合你的「个人风人院」进阶档位
          </h2>
          <p className="text-[14px] sm:text-[15px] text-muted leading-relaxed">
            从每日热点选题与基础工具提效，到全站课程无限订阅，再到风哥每日打卡监督与新产品分销合伙。
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-raise border border-[var(--line-2)] text-[12px] text-steel font-mono">
          <ShieldCheck className="w-4 h-4 text-brand" />
          <span>3 档梯度覆盖 · 工具 + 课程 + 一人公司陪跑</span>
        </div>
      </div>

      {/* 3-Tier Pricing Grid */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {tiers.map((tier, idx) => {
          const isTopTier = tier.id === 'tier3999';
          return (
            <div
              key={tier.id}
              className={`rounded-[22px] p-6 sm:p-8 flex flex-col justify-between gap-8 relative ${
                tier.featured
                  ? 'surface-card-featured'
                  : isTopTier
                  ? 'cta-band'
                  : 'surface-card'
              }`}
            >
              <div className="space-y-5">
                {/* Top Badge */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[10px] tracking-[0.12em] uppercase px-2.5 py-1 rounded-full ${
                      tier.featured
                        ? 'bg-brand text-ink font-medium'
                        : isTopTier
                        ? 'bg-ink/80 text-brand border border-brand/50'
                        : 'bg-ink text-muted border border-[var(--line-2)]'
                    }`}
                  >
                    {tier.badge}
                  </span>
                  <span className="font-mono text-[11px] text-muted">
                    0{idx + 1}
                  </span>
                </div>

                {/* Title & Tagline */}
                <div>
                  <h3 className="text-[22px] sm:text-[25px] font-medium tracking-[-0.02em] text-text flex items-center gap-2">
                    {isTopTier && <Crown className="w-5 h-5 text-brand shrink-0" />}
                    <span>{tier.name}</span>
                  </h3>
                  <p className="mt-2 text-[13px] text-muted leading-relaxed">
                    {tier.tagline}
                  </p>
                </div>

                {/* Price Block */}
                <div className="pt-4 pb-5 border-y border-[var(--line)]">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[16px] font-mono text-brand">¥</span>
                    <span className="text-[42px] sm:text-[50px] font-medium tracking-[-0.04em] text-text leading-none">
                      {tier.price}
                    </span>
                    <span className="text-[14px] text-muted font-mono">
                      {tier.period}
                    </span>
                  </div>
                </div>

                {/* Highlights List */}
                <div className="space-y-3">
                  <span className="font-mono text-[10px] tracking-[0.12em] text-steel uppercase block">
                    INCLUDED BENEFITS // 核心权益
                  </span>
                  <ul className="space-y-3">
                    {tier.highlights.map((item, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-[13.5px] text-text/90 leading-relaxed"
                      >
                        <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-1" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Action CTA */}
              <div className="pt-4 border-t border-[var(--line)] space-y-2.5">
                {tier.purchaseUrl && tier.purchaseUrl !== 'TODO' ? (
                  <a
                    href={tier.purchaseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-brand w-full py-3.5 px-6 text-[13px]"
                  >
                    <span>{tier.ctaText}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedTierForModal(tier)}
                    className={`w-full py-3.5 px-6 rounded-full text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-all ${
                      tier.featured || isTopTier
                        ? 'bg-brand text-ink hover:bg-brand-hover'
                        : 'bg-ink text-text border border-[var(--line-2)] hover:border-brand hover:text-brand'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{tier.ctaText}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                )}
                <p className="text-center font-mono text-[10px] text-muted">
                  开通即刻拉群 & 解锁对应工具与课程权限
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Contact / Enrollment Modal when purchaseUrl is TODO */}
      {selectedTierForModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedTierForModal(null)}
        >
          <div
            className="w-full max-w-md surface-card-featured rounded-[22px] p-6 sm:p-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
              <span className="font-mono text-[11px] text-brand uppercase">
                ENROLLMENT // 开通会员通道
              </span>
              <button
                type="button"
                onClick={() => setSelectedTierForModal(null)}
                className="text-muted hover:text-text text-sm"
              >
                关闭 ✕
              </button>
            </div>

            <div>
              <h3 className="text-[22px] font-medium text-text">
                {selectedTierForModal.name}
              </h3>
              <p className="mt-1 text-[28px] font-medium text-brand">
                ¥{selectedTierForModal.price}{' '}
                <span className="text-[13px] text-muted font-mono">
                  {selectedTierForModal.period}
                </span>
              </p>
            </div>

            <div className="bg-ink/90 border border-[var(--line-2)] rounded-xl p-4 space-y-2.5 text-[13px]">
              <p className="text-text/90 leading-relaxed">
                请添加风哥官方微信备注{' '}
                <strong className="text-brand">
                  「{selectedTierForModal.price}会员」
                </strong>{' '}
                立即开通权限并进入对应社群（你也可以在顶部「内容后台」中直接配置收款/小鹅通直达链接）：
              </p>
              <div className="pt-2 flex items-center justify-between font-mono text-[13px] text-steel bg-raise p-3 rounded-lg">
                <span className="inline-flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-brand" />
                  微信号：{LEGACY_ABOUT.contact.wechat}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(LEGACY_ABOUT.contact.wechat);
                  }}
                  className="text-[11px] text-brand hover:underline"
                >
                  复制微信号
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedTierForModal(null)}
              className="btn-brand w-full py-3 text-[13px]"
            >
              我知道了
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
