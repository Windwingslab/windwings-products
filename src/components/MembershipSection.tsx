import React, { useState } from 'react';
import { MembershipTier } from '../content/siteCmsData';
import { ABOUT_COPY as LEGACY_ABOUT } from '../content/copyData';
import {
  Check,
  Minus,
  ArrowRight,
  MessageSquare,
  Sparkles,
} from 'lucide-react';

interface MembershipSectionProps {
  tiers: MembershipTier[];
  showComparisonTable?: boolean;
}

const COMPARISON_ROWS = [
  {
    feature: '价格与计费周期',
    t199: '¥199 / 会员',
    t998: '¥998 / 年',
    t3999: '¥3,999 / 年',
  },
  {
    feature: '解锁 3 个自研基础工具 (PromptAtlas / TopicAgent / AE-BeatSync)',
    t199: true,
    t998: true,
    t3999: true,
  },
  {
    feature: '每日社群热点选题资讯推送',
    t199: true,
    t998: true,
    t3999: true,
  },
  {
    feature: '每天推送高审美提示词及 Midjourney 风格码 (--sref)',
    t199: true,
    t998: true,
    t3999: true,
  },
  {
    feature: '《设计思维觉醒课》完整核心体系课程',
    t199: '部分试听章节',
    t998: '全部解锁',
    t3999: '全部解锁',
  },
  {
    feature: '《AI 高级图像课》13 大核心与工作室模块',
    t199: '部分试听章节',
    t998: '全部解锁',
    t3999: '全部解锁',
  },
  {
    feature: '《每日更新实操课》全年连载权限',
    t199: '公开钩子课',
    t998: '全部打开 (无限看)',
    t3999: '全部打开 (无限看)',
  },
  {
    feature: '解锁全站所有高阶工具插件与全部素材资产库',
    t199: false,
    t998: '部分素材包',
    t3999: '100% 全部解锁',
  },
  {
    feature: '加入专属高级社群 + 真实商业项目合作与派单机会',
    t199: false,
    t998: false,
    t3999: true,
  },
  {
    feature: '风哥每日专属陪伴打卡成长、监督执行 + 定期内部直播交流',
    t199: false,
    t998: false,
    t3999: true,
  },
  {
    feature: '风哥所有新产品的第一体系体验、永久使用权及官方分销权',
    t199: false,
    t998: false,
    t3999: true,
  },
];

export const MembershipSection: React.FC<MembershipSectionProps> = ({
  tiers,
  showComparisonTable = true,
}) => {
  const [selectedTierForModal, setSelectedTierForModal] =
    useState<MembershipTier | null>(null);

  const tierAccentMap: Record<
    string,
    { pillBg: string; pillText: string; cardBorder: string; headerBg: string }
  > = {
    tier199: {
      pillBg: 'bg-[#C3DBFF]',
      pillText: 'text-[#0A0D27]',
      cardBorder: 'border-black/[0.08]',
      headerBg: 'bg-[#E7F1FF]/60',
    },
    tier998: {
      pillBg: 'bg-[#D1F48C]',
      pillText: 'text-[#273416]',
      cardBorder: 'border-[#212121] ring-2 ring-[#212121]',
      headerBg: 'bg-[#D1F48C]/40',
    },
    tier3999: {
      pillBg: 'bg-[#FFFA64]',
      pillText: 'text-[#441F16]',
      cardBorder: 'border-black/[0.12]',
      headerBg: 'bg-[#FFFA64]/55',
    },
  };

  return (
    <section id="membership-pricing" className="px-4 sm:px-6 py-10">
      <div className="max-w-[1240px] mx-auto space-y-12">
        {/* Section Heading (Ploy Pricing Style) */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white border border-black/10 text-[12px] font-semibold text-[#212121] shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#7CB518]" />
            PRICING & MEMBERSHIP · 产品售卖与三档会员
          </span>
          <h2 className="ploy-section-title text-[36px] sm:text-[52px]">
            为你的「一人公司」选择增长档位
          </h2>
          <p className="text-[17px] text-[#212121]/70 leading-[1.55]">
            从 199 元解锁 3 款自研基础工具与每日社群选题风格码，到 998 元/年全站课程全部打开，再到 3999 元/年风哥每日专属打卡陪跑与新品分销合伙。
          </p>
        </div>

        {/* 3-Tier Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {tiers.map((tier) => {
            const style = tierAccentMap[tier.id] || tierAccentMap.tier199;
            return (
              <div
                key={tier.id}
                className={`bg-white rounded-[20px] border ${style.cardBorder} p-7 sm:p-8 flex flex-col justify-between gap-8 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_20px_40px_-15px_rgba(20,22,28,0.12)] relative`}
              >
                {tier.featured && (
                  <div className="absolute -top-3.5 left-7 px-3.5 py-1 rounded-full bg-[#212121] text-[#FFFA64] text-[11px] font-mono font-bold tracking-wider uppercase shadow-sm">
                    MOST POPULAR · 最受欢迎全课通
                  </div>
                )}

                <div className="space-y-6">
                  {/* Top Pill & Name */}
                  <div className={`rounded-2xl p-5 ${style.headerBg} space-y-2`}>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold ${style.pillBg} ${style.pillText}`}
                    >
                      {tier.badge}
                    </span>
                    <h3 className="text-[24px] font-bold tracking-[-0.03em] text-[#212121]">
                      {tier.name}
                    </h3>
                    <p className="text-[13.5px] text-[#212121]/75 leading-relaxed">
                      {tier.tagline}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="flex items-baseline gap-1.5 px-1">
                    <span className="text-[20px] font-bold text-[#212121]">¥</span>
                    <span className="font-heading font-extrabold text-[56px] leading-none tracking-[-0.03em] text-[#212121]">
                      {tier.price}
                    </span>
                    <span className="text-[14px] font-semibold text-[#555555]">
                      {tier.period}
                    </span>
                  </div>

                  {/* Features */}
                  <div className="space-y-3 pt-2 border-t border-black/[0.08]">
                    <span className="text-[12px] font-semibold text-[#555555] block">
                      包含核心权益：
                    </span>
                    <ul className="space-y-3">
                      {tier.highlights.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-[14px] text-[#212121]/85 leading-snug"
                        >
                          <span className="w-5 h-5 rounded-full bg-[#F4F4F4] flex items-center justify-center shrink-0 mt-0.5">
                            <Check className="w-3.5 h-3.5 text-[#212121]" />
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* CTA Button */}
                <div className="pt-4 border-t border-black/[0.08]">
                  {tier.purchaseUrl && tier.purchaseUrl !== 'TODO' ? (
                    <a
                      href={tier.purchaseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={
                        tier.featured
                          ? 'ploy-btn-primary w-full !py-4'
                          : 'ploy-btn-secondary w-full !py-4 !bg-[#F4F4F4] hover:!bg-[#212121] hover:!text-white'
                      }
                    >
                      <span>{tier.ctaText}</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedTierForModal(tier)}
                      className={
                        tier.featured || tier.id === 'tier3999'
                          ? 'ploy-btn-primary w-full !py-4'
                          : 'ploy-btn-secondary w-full !py-4'
                      }
                    >
                      <span>{tier.ctaText}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Ploy-Style "Every plan, side by side" Comparison Table */}
        {showComparisonTable && (
          <div className="ploy-section-island p-6 sm:p-10 lg:p-12 space-y-8 overflow-x-auto">
            <div className="max-w-2xl space-y-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                COMPARE PLANS // 全权益对比
              </span>
              <h3 className="text-[28px] sm:text-[36px] font-semibold tracking-[-0.035em] text-[#212121]">
                三档会员方案，逐项并排对比
              </h3>
            </div>

            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-[#212121]/15 text-[14px] font-bold text-[#212121]">
                  <th className="py-4 pr-4 w-[38%]">权益与功能模块</th>
                  <th className="py-4 px-4 w-[20%]">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#C3DBFF] text-[#0A0D27] text-[12px]">
                      199 元会员
                    </span>
                  </th>
                  <th className="py-4 px-4 w-[21%]">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#D1F48C] text-[#273416] text-[12px]">
                      998 元/年 全课通
                    </span>
                  </th>
                  <th className="py-4 pl-4 w-[21%]">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFFA64] text-[#441F16] text-[12px]">
                      3999 元/年 一人公司
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.07] text-[14px]">
                {COMPARISON_ROWS.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F4F4F4]/60 transition-colors">
                    <td className="py-4 pr-4 font-medium text-[#212121]">
                      {row.feature}
                    </td>
                    {[row.t199, row.t998, row.t3999].map((val, cIdx) => (
                      <td key={cIdx} className="py-4 px-4">
                        {val === true ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#273416]">
                            <span className="w-5 h-5 rounded-full bg-[#D1F48C] flex items-center justify-center">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                            <span>包含</span>
                          </span>
                        ) : val === false ? (
                          <span className="inline-flex items-center gap-1 text-[#212121]/35">
                            <Minus className="w-4 h-4" />
                            <span>未包含</span>
                          </span>
                        ) : (
                          <span className="font-semibold text-[#212121]">
                            {val}
                          </span>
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

      {/* Modal when purchaseUrl is TODO */}
      {selectedTierForModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedTierForModal(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-[24px] p-7 sm:p-8 shadow-2xl border border-black/10 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-black/10 pb-4">
              <span className="px-3 py-1 rounded-full bg-[#FFFA64] text-[#212121] font-mono text-[11px] font-bold">
                立即开通会员
              </span>
              <button
                type="button"
                onClick={() => setSelectedTierForModal(null)}
                className="text-[#555555] hover:text-[#212121] font-semibold text-sm"
              >
                关闭 ✕
              </button>
            </div>

            <div>
              <h3 className="text-[22px] font-bold text-[#212121]">
                {selectedTierForModal.name}
              </h3>
              <p className="mt-1 font-heading font-extrabold text-[36px] text-[#212121]">
                ¥{selectedTierForModal.price}{' '}
                <span className="text-[14px] font-sans font-normal text-[#555555]">
                  {selectedTierForModal.period}
                </span>
              </p>
            </div>

            <div className="bg-[#F4F4F4] rounded-2xl p-4 space-y-3 text-[13.5px]">
              <p className="text-[#212121]/85 leading-relaxed">
                请添加风哥微信并备注{' '}
                <strong className="px-1.5 py-0.5 rounded bg-[#FFFA64] text-[#212121]">
                  {selectedTierForModal.price}会员
                </strong>{' '}
                ，即刻为你开通权限并拉入对应专属社群（你也可以在顶部「公众号后台」直接填入收款链接）：
              </p>
              <div className="bg-white border border-black/10 rounded-xl p-3 flex items-center justify-between font-mono text-[13px]">
                <span className="inline-flex items-center gap-2 font-semibold text-[#212121]">
                  <MessageSquare className="w-4 h-4 text-[#5B8DEF]" />
                  微信：{LEGACY_ABOUT.contact.wechat}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    navigator.clipboard?.writeText(LEGACY_ABOUT.contact.wechat)
                  }
                  className="px-3 py-1 rounded-full bg-[#212121] text-white text-[11px] font-semibold"
                >
                  复制微信号
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedTierForModal(null)}
              className="ploy-btn-primary w-full !py-3.5"
            >
              好的，已复制微信
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
