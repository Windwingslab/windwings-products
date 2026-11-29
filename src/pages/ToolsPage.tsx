import React, { useState } from 'react';
import { SiteCmsDatabase } from '../content/siteCmsData';
import { resolveMediaUrl } from '../services/api';
import {
  Wrench,
  Layers,
  ArrowUpRight,
  Check,
  Sparkles,
} from 'lucide-react';

interface ToolsPageProps {
  cms: SiteCmsDatabase;
}

export const ToolsPage: React.FC<ToolsPageProps> = ({ cms }) => {
  const [filter, setFilter] = useState<string>('ALL');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const categories = [
    'ALL',
    '年费会员基础3件套',
    'AI 效率工具',
    'AE 视觉插件',
    '工作台系统',
  ];

  const filteredTools = cms.tools.filter((tool) => {
    if (filter === 'ALL') return true;
    if (filter === '年费会员基础3件套') return Boolean(tool.isBaseThree);
    return tool.category === filter;
  });

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="pt-[118px] sm:pt-[138px] pb-16 px-4 sm:px-6 space-y-12">
      {/* Locked 1-Line Hero Header */}
      <section className="max-w-4xl mx-auto text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-black/10 text-[12px] font-bold text-[#18181b] shadow-sm">
          <Wrench className="w-3.5 h-3.5 text-[#7CB518]" />
          <span>{cms.site.pages.tools.eyebrow}</span>
        </div>

        <h1 className="ploy-display-hero text-[32px] sm:text-[52px] sm:whitespace-nowrap">
          {cms.site.pages.tools.title}
        </h1>

        <p className="text-[15.5px] sm:text-[17px] text-[#64646b] max-w-2xl mx-auto">
          {cms.site.pages.tools.subtitle}
        </p>

        {/* Pill Filter Bar */}
        <div className="pt-2 flex flex-wrap justify-center">
          <div className="flex flex-wrap justify-center gap-1.5 rounded-full bg-white p-1.5 shadow-[0_6px_24px_-10px_rgba(20,22,28,0.18)] ring-1 ring-black/[0.05]">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-4 py-2 rounded-full text-[13px] font-bold transition-all ${
                  filter === cat
                    ? 'bg-[#18181b] text-white'
                    : 'text-[#18181b]/70 hover:text-[#18181b] hover:bg-[#F4F4F4]'
                }`}
              >
                {cat === 'ALL' ? '全部工具插件' : cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* —— 第一板块：产品工具与插件直达（16:10 高清视觉封面 + 单行标题） —— */}
      <section className="max-w-[1240px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTools.map((tool, idx) => {
          const pastelPills = [
            'bg-[#C3DBFF] text-[#0A0D27]',
            'bg-[#D1F48C] text-[#273416]',
            'bg-[#FFFA64] text-[#441F16]',
            'bg-[#FFB8FC] text-[#9A0103]',
          ];
          return (
            <article
              key={tool.id}
              className="ploy-visual-card flex flex-col justify-between group"
            >
              <div>
                {/* 16:10 High-Res Visual Header */}
                <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                  <img
                    src={resolveMediaUrl(tool.coverImage)}
                    alt={tool.shortTitle}
                    className="w-full h-full object-cover card-img-zoom"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20" />
                  <span
                    className={`absolute top-3.5 left-3.5 px-3 py-0.5 rounded-full font-mono text-[10.5px] font-bold ${
                      pastelPills[idx % pastelPills.length]
                    }`}
                  >
                    {tool.badge}
                  </span>
                  <span className="absolute top-3.5 right-3.5 px-2.5 py-0.5 rounded-full bg-black/65 text-white font-mono text-[10px] font-bold">
                    {tool.category}
                  </span>
                </div>

                {/* Single-line Title & Crisp Features */}
                <div className="p-6 space-y-3">
                  <div>
                    <p className="font-mono text-[10.5px] font-bold text-[#64646b] uppercase">
                      {tool.englishName}
                    </p>
                    <h2 className="text-[20px] font-bold text-[#18181b] truncate mt-0.5">
                      {tool.shortTitle}
                    </h2>
                    <p className="mt-1.5 text-[13.5px] text-[#64646b] line-clamp-2 leading-relaxed">
                      {tool.summary}
                    </p>
                  </div>

                  <ul className="space-y-1.5 pt-2 border-t border-black/[0.06]">
                    {tool.features.slice(0, 2).map((feat, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-2 text-[12.5px] text-[#18181b]/80 truncate"
                      >
                        <Check className="w-3.5 h-3.5 text-[#7CB518] shrink-0" />
                        <span className="truncate">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-black/[0.06] flex items-center justify-between gap-3 bg-[#F4F4F4]/50">
                <span className="font-mono text-[11px] font-bold text-[#64646b]">
                  {tool.unlockLabel}
                </span>
                <a
                  href={tool.directUrl}
                  className="card-arrow-badge w-9 h-9 rounded-full bg-white border border-black/10 flex items-center justify-center text-[#18181b]"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </article>
          );
        })}
      </section>

      {/* —— 第二板块：高审美素材资产专区（4 张视觉卡片） —— */}
      <section className="max-w-[1240px] mx-auto ploy-section-island p-6 sm:p-10 space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/[0.08] pb-5">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFA64] text-[#441F16] font-mono text-[11px] font-bold">
              <Layers className="w-3.5 h-3.5" />
              HIGH-AESTHETIC ASSETS · 素材资产库
            </span>
            <h2 className="ploy-section-title text-[26px] sm:text-[36px] sm:whitespace-nowrap">
              纹理大师包 · 高审美风格码图鉴
            </h2>
          </div>
          <a href="#/pricing" className="ploy-btn-secondary !py-2.5 !px-5 !text-[13px]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>开通会员打包解锁全部资产</span>
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {cms.assets.map((asset) => (
            <div
              key={asset.id}
              className="ploy-visual-card flex flex-col justify-between group"
            >
              <div>
                <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                  <img
                    src={resolveMediaUrl(asset.coverImage)}
                    alt={asset.shortTitle}
                    className="w-full h-full object-cover card-img-zoom"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/95 font-mono text-[10px] font-bold text-[#18181b]">
                    {asset.type}
                  </span>
                </div>

                <div className="p-5 space-y-2.5">
                  <h3 className="text-[17px] font-bold text-[#18181b] truncate">
                    {asset.shortTitle}
                  </h3>
                  <p className="text-[12.5px] text-[#64646b] line-clamp-2 leading-relaxed">
                    {asset.summary}
                  </p>
                  {asset.previewCode && (
                    <div className="p-2.5 rounded-xl bg-[#F4F4F4] flex items-center justify-between gap-2">
                      <code className="font-mono text-[10.5px] text-[#18181b] truncate">
                        {asset.previewCode}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(asset.previewCode!)}
                        className="px-2.5 py-0.5 rounded-full bg-[#18181b] text-white text-[10px] font-mono font-bold shrink-0"
                      >
                        {copiedCode === asset.previewCode ? '已复制' : '复制'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-black/[0.06] flex items-center justify-between text-[11.5px] font-bold">
                <span className="text-[#273416] bg-[#D1F48C] px-2.5 py-0.5 rounded-full font-mono">
                  {asset.priceLabel}
                </span>
                <a
                  href={asset.directUrl}
                  className="text-[#18181b] hover:underline"
                >
                  获取 →
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
