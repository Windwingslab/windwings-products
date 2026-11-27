import React, { useState } from 'react';
import { SiteCmsDatabase } from '../content/siteCmsData';
import {
  Wrench,
  Layers,
  ArrowUpRight,
  CheckCircle2,
  Sparkles,
  Copy,
  Check,
} from 'lucide-react';

interface ToolsPageProps {
  cms: SiteCmsDatabase;
}

export const ToolsPage: React.FC<ToolsPageProps> = ({ cms }) => {
  const [filter, setFilter] = useState<string>('ALL');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const categories = ['ALL', '199会员基础3件套', 'AI 效率工具', 'AE 视觉插件', '工作台系统'];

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
    <div className="shell-container pt-10 pb-20 space-y-16">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-6 pb-8 border-b border-[var(--line)]">
        <div className="space-y-3 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-raise border border-[var(--line-2)] font-mono text-[11px] text-brand">
            <Wrench className="w-3.5 h-3.5" />
            <span>WINDWINGS TOOLS & ASSETS // 产品工具与素材资产专区</span>
          </div>
          <h1 className="text-[32px] sm:text-[48px] font-medium tracking-[-0.03em] text-text leading-tight">
            自研效率工具插件 × 商业素材资产
          </h1>
          <p className="text-[15px] text-muted leading-relaxed">
            把风翮视觉实验室每天自用的 AI 提示词工作台、爆款选题 Agent 与 After Effects 视觉脚本插件直接交到你手里，点击即可直达。
          </p>
        </div>

        <a href="#/solo-company" className="btn-brand px-6 py-3 text-[13px]">
          <Sparkles className="w-4 h-4" />
          <span>199 元即刻解锁 3 款基础工具</span>
          <ArrowUpRight className="w-4 h-4" />
        </a>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-4 py-2 rounded-full text-[12px] font-mono border transition-colors ${
              filter === cat
                ? 'bg-brand text-ink border-brand font-medium'
                : 'bg-raise text-muted border-[var(--line)] hover:text-text'
            }`}
          >
            {cat === 'ALL' ? '全部工具插件' : cat}
          </button>
        ))}
      </div>

      {/* Tools Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredTools.map((tool, idx) => (
          <article
            key={tool.id}
            className={`rounded-[22px] p-6 sm:p-8 flex flex-col justify-between gap-6 ${
              tool.isBaseThree ? 'surface-card-featured' : 'surface-card'
            }`}
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--line)]">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-muted">
                    (0{idx + 1})
                  </span>
                  <span
                    className={`px-3 py-0.5 rounded-full font-mono text-[10px] ${
                      tool.isBaseThree
                        ? 'bg-brand text-ink font-medium'
                        : 'bg-ink text-steel border border-[var(--line-2)]'
                    }`}
                  >
                    {tool.badge}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-muted">
                  {tool.category}
                </span>
              </div>

              <div>
                <p className="font-mono text-[10px] tracking-[0.14em] text-steel uppercase">
                  {tool.englishName}
                </p>
                <h2 className="text-[22px] sm:text-[26px] font-medium text-text mt-1">
                  {tool.name}
                </h2>
                <p className="mt-2.5 text-[14px] text-text/85 leading-relaxed">
                  {tool.summary}
                </p>
              </div>

              <ul className="space-y-2 pt-2">
                {tool.features.map((feat, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-[13px] text-muted"
                  >
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-5 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-4">
              <span className="font-mono text-[11px] text-steel">
                权限：{tool.unlockLabel}
              </span>
              <a
                href={tool.directUrl}
                className="btn-brand px-5 py-2.5 text-[12px]"
              >
                <span>直达获取 / 解锁使用</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </article>
        ))}
      </section>

      {/* Assets Matrix */}
      <section className="pt-12 border-t border-[var(--line)] space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow-mono text-brand">
              HIGH-AESTHETIC ASSETS // 素材资产专区
            </p>
            <h2 className="mt-1 text-[26px] sm:text-[34px] font-medium text-text">
              纹理大师包 · 高审美风格码库 · 提示词词典
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-steel">
            <Layers className="w-4 h-4 text-brand" />
            商业实战沉淀资产
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {cms.assets.map((asset) => (
            <div
              key={asset.id}
              className="surface-card rounded-[20px] p-6 sm:p-7 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded bg-ink border border-[var(--line-2)] font-mono text-[11px] text-steel">
                    {asset.type}
                  </span>
                  <span className="font-mono text-[12px] text-brand font-medium">
                    {asset.priceLabel}
                  </span>
                </div>
                <h3 className="text-[20px] font-medium text-text">
                  {asset.name}
                </h3>
                <p className="text-[13.5px] text-muted leading-relaxed">
                  {asset.summary}
                </p>
                {asset.previewCode && (
                  <div className="p-3 rounded-xl bg-ink border border-[var(--line)] flex items-center justify-between gap-2">
                    <code className="font-mono text-[11px] text-steel truncate">
                      {asset.previewCode}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(asset.previewCode!)}
                      className="text-[11px] font-mono text-brand hover:underline shrink-0 inline-flex items-center gap-1"
                    >
                      {copiedCode === asset.previewCode ? (
                        <>
                          <Check className="w-3 h-3" />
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

              <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between">
                <span className="font-mono text-[11px] text-muted">
                  规格：{asset.spec}
                </span>
                <a
                  href={asset.directUrl}
                  className="text-[13px] font-medium text-brand hover:underline inline-flex items-center gap-1"
                >
                  解锁资产 <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
