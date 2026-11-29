import React, { useState } from 'react';
import { SiteCmsDatabase, ArticlePost, TIER_LABELS } from '../content/siteCmsData';
import { resolveMediaUrl } from '../services/api';
import { Flame, Copy, Check, Calendar, ArrowUpRight, ArrowRight } from 'lucide-react';

interface SoloCompanyPageProps {
  cms: SiteCmsDatabase;
  onSelectPost: (post: ArticlePost) => void;
}

export const SoloCompanyPage: React.FC<SoloCompanyPageProps> = ({ cms, onSelectPost }) => {
  const [copied, setCopied] = useState<string | null>(null);
  const page = cms.site.pages.solo;
  const topics = cms.posts.filter((p) => p.category === 'daily_topic');
  const vipTier = cms.membershipTiers.find((t) => t.id === 'vip');

  const copy = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div className="pt-[120px] sm:pt-[140px] pb-10 px-4 sm:px-6 space-y-14">
      <section className="max-w-4xl mx-auto text-center space-y-4">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-black/10 text-[12px] font-bold shadow-sm">
          <Flame className="w-3.5 h-3.5 text-[#9A0103]" />
          {page.eyebrow}
        </span>
        <h1 className="ploy-display-hero text-[34px] sm:text-[56px] sm:whitespace-nowrap">{page.title}</h1>
        <p className="text-[16px] sm:text-[18px] text-[#64646b]">{page.subtitle}</p>
      </section>

      <section className="max-w-[1240px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
        {topics.map((topic) => {
          const tier = TIER_LABELS[topic.accessTier];
          return (
            <article key={topic.id} onClick={() => onSelectPost(topic)} className="ploy-visual-card cursor-pointer flex flex-col">
              <div className="relative aspect-[16/9] overflow-hidden bg-[#18181b]">
                {topic.coverImage && <img src={resolveMediaUrl(topic.coverImage)} alt={topic.title} loading="lazy" className="w-full h-full object-cover card-img-zoom" />}
                <span className="absolute top-4 left-4 px-3 py-0.5 rounded-full bg-[#FFFA64] text-[11px] font-bold">{topic.issueNumber}</span>
                <span className={`absolute top-4 right-4 px-2.5 py-0.5 rounded-full text-[11px] border ${tier.colorClass}`}>{tier.label}</span>
              </div>
              <div className="p-6 space-y-3 flex-1">
                <h3 className="text-[20px] font-black truncate">{topic.title}</h3>
                <p className="text-[14px] text-[#64646b]">{topic.subtitle}</p>
                {topic.styleRefCode && (
                  <div className="p-3 rounded-xl bg-[#F4F4F4] flex items-center justify-between gap-2">
                    <code className="font-mono text-[12px] truncate">{topic.styleRefCode}</code>
                    <button type="button" onClick={(e) => copy(topic.styleRefCode!, e)} className="px-3 py-1 rounded-full bg-[#18181b] text-white text-[11px] font-bold inline-flex items-center gap-1">
                      {copied === topic.styleRefCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copied === topic.styleRefCode ? '已复制' : '复制'}
                    </button>
                  </div>
                )}
              </div>
              <div className="px-6 py-4 border-t border-black/[0.06] flex items-center justify-between text-[12px]">
                <span className="inline-flex items-center gap-1 font-mono text-[#64646b]">
                  <Calendar className="w-3.5 h-3.5" />
                  {topic.date}
                </span>
                <span className="card-arrow-badge w-8 h-8 rounded-full bg-[#F4F4F4] flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
            </article>
          );
        })}
      </section>

      {vipTier && (
        <section className="max-w-[1240px] mx-auto rounded-[24px] bg-[#18181b] text-white p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FFFA64] text-[#18181b] text-[12px] font-bold">{vipTier.badge}</span>
            <h2 className="text-[28px] sm:text-[38px] font-black tracking-[-0.03em]">{vipTier.name}</h2>
            <p className="text-white/65">{vipTier.tagline}</p>
            <a href="#/pricing" className="ploy-btn-secondary !mt-4">
              查看方案 ¥{vipTier.price}
              {vipTier.period}
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
          <ul className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {vipTier.highlights.map((h, i) => (
              <li key={i} className="rounded-2xl bg-white/[0.06] border border-white/10 p-5 text-[14.5px] leading-relaxed">
                <span className="block text-[#FFFA64] font-mono text-[12px] font-bold mb-1">0{i + 1}</span>
                {h}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
