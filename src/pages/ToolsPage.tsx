import React, { useState } from 'react';
import { SiteCmsDatabase } from '../content/siteCmsData';
import {
  Wrench,
  Layers,
  ArrowRight,
  Check,
  Sparkles,
  Copy,
} from 'lucide-react';

interface ToolsPageProps {
  cms: SiteCmsDatabase;
}

export const ToolsPage: React.FC<ToolsPageProps> = ({ cms }) => {
  const [filter, setFilter] = useState<string>('ALL');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const categories = [
    'ALL',
    '199会员基础3件套',
    'AI 效率工具',
    'AE 视觉插件',
    '工作台系统',
  ];

  const filteredTools = cms.tools.filter((tool) => {
    if (filter === 'ALL') return true;
    if (filter === '199会员基础3件套') return Boolean(tool.isBaseThree);
    return tool.category === filter;
  });

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="pt-[124px] sm:pt-[144px] pb-16 px-4 sm:px-6 space-y-10">
      {/* Ploy-Style Hero Header */}
      <section className="max-w-5xl mx-auto text-center space-y-5">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-black/10 text-[12px] font-semibold text-[#212121] shadow-sm">
          <Wrench className="w-3.5 h-3.5 text-[#7CB518]" />
          <span>TOOLS & ASSETS // 产品工具插件与素材资产专页</span>
        </div>

        <h1 className="ploy-display-hero text-[42px] sm:text-[68px] lg:text-[82px]">
          自研效率工具插件 × 高审美素材库
        </h1>

        <p className="text-[16px] sm:text-[18px] text-[#212121]/72 max-w-2xl mx-auto leading-[1.55]">
          点击一下即可直达我们发布的 AI 提示词管理中枢、爆款选题验证 Agent 与 After Effects 视觉脚本插件；199 元会员直接解锁 3 款核心基础工具。
        </p>

        {/* Floating Pill Filter Bar */}
        <div className="pt-2 flex flex-wrap justify-center gap-1.5">
          <div className="flex flex-wrap justify-center gap-1.5 rounded-full bg-white p-1.5 shadow-[0_6px_24px_-10px_rgba(20,22,28,0.18)] ring-1 ring-black/[0.05]">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-4 py-2 rounded-full text-[13.5px] font-semibold transition-all ${
                  filter === cat
                    ? 'bg-[#212121] text-white'
                    : 'text-[#212121]/70 hover:text-[#212121] hover:bg-[#F4F4F4]'
                }`}
              >
                {cat === 'ALL' ? '全部工具插件' : cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* —— 第一板块：产品工具与插件直达 —— */}
      <section className="max-w-[1360px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTools.map((tool, idx) => {
          const pastelHeaders = [
            'bg-[#C3DBFF]',
            'bg-[#D1F48C]',
            'bg-[#FFFA64]',
            'bg-[#FFB8FC]',
          ];
          return (
            <article
              key={tool.id}
              className="bg-white rounded-[20px] border border-black/[0.08] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_38px_-14px_rgba(20,22,28,0.14)]"
            >
              <div className="space-y-4">
                <div
                  className={`rounded-2xl p-4 ${
                    pastelHeaders[idx % pastelHeaders.length]
                  } flex items-center justify-between gap-2`}
                >
                  <span className="font-mono text-[11px] font-bold text-[#212121]">
                    {tool.badge}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/80 text-[#212121] font-mono text-[10px] font-bold">
                    {tool.category}
                  </span>
                </div>

                <div>
                  <p className="font-mono text-[11px] font-bold text-[#555555] uppercase">
                    {tool.englishName}
                  </p>
                  <h2 className="text-[22px] font-bold tracking-[-0.03em] text-[#212121] mt-1">
                    {tool.name}
                  </h2>
                  <p className="mt-2 text-[14px] text-[#555555] leading-relaxed">
                    {tool.summary}
                  </p>
                </div>

                <ul className="space-y-2 pt-2 border-t border-black/[0.07]">
                  {tool.features.map((feat, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-[13px] text-[#212121]/80"
                    >
                      <span className="w-4 h-4 rounded-full bg-[#D1F48C] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3 text-[#273416]" />
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-black/[0.08] flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] font-semibold text-[#555555]">
                  {tool.unlockLabel}
                </span>
                <a
                  href={tool.directUrl}
                  className="ploy-btn-primary !py-2.5 !px-5 !text-[13px] shrink-0"
                >
                  <span>直达解锁</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          );
        })}
      </section>

      {/* —— 第二板块：高审美素材资产专区 —— */}
      <section className="max-w-[1360px] mx-auto ploy-section-island p-6 sm:p-12 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/[0.08] pb-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFA64] text-[#441F16] font-mono text-[11px] font-bold">
              <Layers className="w-3.5 h-3.5" />
              HIGH-AESTHETIC ASSETS // 素材资产库
            </span>
            <h2 className="ploy-section-title text-[28px] sm:text-[40px]">
              纹理大师包 · 高审美风格码图鉴 · 光影提示词库
            </h2>
          </div>
          <a href="#/solo-company" className="ploy-btn-secondary !py-2.5 !px-5 !text-[13px]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>开通会员打包解锁全部资产</span>
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {cms.assets.map((asset) => (
            <div
              key={asset.id}
              className="bg-[#F4F4F4] hover:bg-white rounded-[20px] p-6 sm:p-7 border border-black/[0.08] flex flex-col justify-between gap-5 transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-0.5 rounded-full bg-white border border-black/10 font-mono text-[11px] font-bold text-[#212121]">
                    {asset.type}
                  </span>
                  <span className="px-3 py-0.5 rounded-full bg-[#D1F48C] text-[#273416] font-mono text-[11px] font-bold">
                    {asset.priceLabel}
                  </span>
                </div>
                <h3 className="text-[21px] font-bold tracking-[-0.025em] text-[#212121]">
                  {asset.name}
                </h3>
                <p className="text-[14px] text-[#555555] leading-relaxed">
                  {asset.summary}
                </p>
                {asset.previewCode && (
                  <div className="p-3.5 rounded-xl bg-white border border-black/[0.08] flex items-center justify-between gap-2">
                    <code className="font-mono text-[11.5px] text-[#212121] truncate">
                      {asset.previewCode}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(asset.previewCode!)}
                      className="px-3 py-1 rounded-full bg-[#212121] text-white text-[11px] font-mono font-semibold shrink-0 inline-flex items-center gap-1"
                    >
                      {copiedCode === asset.previewCode ? (
                        <>
                          <Check className="w-3 h-3 text-[#D1F48C]" />
                          <span>已复制</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>复制样本</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-black/[0.08] flex items-center justify-between text-[13px]">
                <span className="font-mono text-[#555555]">{asset.spec}</span>
                <a
                  href={asset.directUrl}
                  className="font-bold text-[#212121] hover:underline inline-flex items-center gap-1"
                >
                  获取该资产 <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
