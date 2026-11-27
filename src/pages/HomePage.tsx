import React, { useState } from 'react';
import {
  ProductRecord,
  HERO_HEADLINE_OPTIONS,
  TRUST_SIGNALS,
  PRODUCT_EDITORIAL_MAP,
} from '../content/copyData';
import { ProductCard, formatCNY } from '../components/ProductCard';
import {
  ArrowUpRight,
  ArrowDown,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Image as ImageIcon,
} from 'lucide-react';

interface HomePageProps {
  products: ProductRecord[];
  headlineKey: 'A' | 'B';
  primaryCtaLabel: string;
  primaryCtaHash: string;
  reviewMode: boolean;
  showUnlisted: boolean;
  onToggleShowUnlisted: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  products,
  headlineKey,
  primaryCtaLabel,
  primaryCtaHash,
  reviewMode,
  showUnlisted,
  onToggleShowUnlisted,
}) => {
  const [selectedType, setSelectedType] = useState<string>('ALL');

  const headline = HERO_HEADLINE_OPTIONS[headlineKey];
  const featuredProduct =
    products.find((p) => p.featured && p.listed) || products[0];
  const featuredEditorial = featuredProduct
    ? PRODUCT_EDITORIAL_MAP[featuredProduct.slug]
    : undefined;

  const visibleProducts = products.filter((p) => {
    if (!showUnlisted && !p.listed) return false;
    if (selectedType !== 'ALL' && p.type !== selectedType) return false;
    return true;
  });

  const productTypes = ['ALL', '课程', '社群', '虚拟资料'];

  const scrollToProducts = () => {
    const el = document.getElementById('products-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-20 sm:space-y-28 pb-10">
      {/* —— (01) HERO SECTION —— */}
      <section className="shell-container pt-10 sm:pt-16">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--line)]">
          <p className="eyebrow-mono">
            (01) — WINDWINGS PERSONAL PRODUCT HUB // 首页 · 风人院
          </p>
          <p className="font-mono text-[11px] tracking-[0.1em] text-muted">
            CURATED BY JI PENG (季鹏 / 风翮) · BEIJING
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Giant Hero Statement (7 columns) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-raise border border-[var(--line-2)]">
              <span className="w-1.5 h-1.5 rounded-full bg-brand" />
              <span className="font-mono text-[10px] tracking-[0.12em] text-steel uppercase">
                AI WORKFLOW & SOLO BUSINESS SYSTEM FOR DESIGNERS
              </span>
            </div>

            <h1 className="hero-h1 text-text">
              <span className="block text-gradient-steel">{headline.title}</span>
            </h1>

            <p className="text-[18px] sm:text-[22px] text-muted leading-[1.45] max-w-2xl font-normal">
              {headline.subtitle}
            </p>

            {reviewMode && (
              <div className="pending-decision-box p-4 text-[12px] space-y-1.5">
                <div className="flex items-center gap-2 font-mono text-[10px] text-brand uppercase">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>[首屏待拍板项 · 文案初稿 v1]</span>
                </div>
                <p className="text-text/90">
                  1. 标题二选一：当前预览{' '}
                  <strong className="text-brand">
                    {headlineKey === 'A'
                      ? '方案 A「会做图，也要会赚钱。」'
                      : '方案 B「把你的审美，做成一人公司。」'}
                  </strong>
                  （可在顶部审阅栏一键切换对比）。
                </p>
                <p className="text-muted">
                  2. 唯一首要转化动作与首屏主推产品待定（目前 products.json 中 featured: true 为「风人院社群」）。
                </p>
              </div>
            )}

            <div className="pt-3 flex flex-wrap items-center gap-4">
              <a
                href={primaryCtaHash}
                className="btn-brand px-7 py-4 text-[14px] tracking-[0.04em]"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>

              <button
                type="button"
                onClick={scrollToProducts}
                className="btn-outline px-6 py-4 text-[14px]"
              >
                <span>看全部产品</span>
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Featured Course Pills */}
            <div className="pt-6 border-t border-[var(--line)] grid grid-cols-1 sm:grid-cols-3 gap-3">
              <a
                href="#/products/ai-advanced-image"
                className="surface-card rounded-xl p-3.5 group block"
              >
                <span className="font-mono text-[10px] text-brand block">
                  CORE 01 · 课程
                </span>
                <span className="text-[14px] font-medium text-text group-hover:text-brand transition-colors block mt-0.5">
                  AI 高级图像课 →
                </span>
                <span className="font-mono text-[11px] text-muted mt-1 block">
                  ¥399 <s className="text-muted/60">¥698</s>
                </span>
              </a>

              <a
                href="#/products/designer-ai-solo-company"
                className="surface-card rounded-xl p-3.5 group block"
              >
                <span className="font-mono text-[10px] text-brand block">
                  CORE 02 · 30天实战
                </span>
                <span className="text-[14px] font-medium text-text group-hover:text-brand transition-colors block mt-0.5">
                  设计师一人 AI 公司 →
                </span>
                <span className="font-mono text-[11px] text-muted mt-1 block">
                  ¥3,999
                </span>
              </a>

              <a
                href="#/products/fengrenyuan-community"
                className="surface-card rounded-xl p-3.5 group block"
              >
                <span className="font-mono text-[10px] text-steel block">
                  FEATURED · 社群
                </span>
                <span className="text-[14px] font-medium text-text group-hover:text-brand transition-colors block mt-0.5">
                  风人院社群 →
                </span>
                <span className="font-mono text-[11px] text-muted mt-1 block">
                  ¥184 <s className="text-muted/60">¥199</s>
                </span>
              </a>
            </div>
          </div>

          {/* Right Featured Spotlight Card (5 columns) */}
          {featuredProduct && (
            <div className="lg:col-span-5 surface-card-featured rounded-[22px] p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--line)]">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand text-ink font-mono text-[10px] font-medium tracking-[0.1em]">
                  <Sparkles className="w-3 h-3" />
                  FEATURED IN PRODUCTS.JSON
                </span>
                <span className="font-mono text-[11px] text-muted">
                  LAUNCH: {featuredProduct.launchDate}
                </span>
              </div>

              <div className="visual-placeholder rounded-xl p-5 aspect-[16/10] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] tracking-[0.14em] text-steel">
                    {featuredEditorial?.code}
                  </span>
                  {reviewMode && (
                    <span className="todo-pill">IMAGE: TODO</span>
                  )}
                </div>

                <div>
                  <p className="font-mono text-[10px] tracking-[0.16em] text-brand uppercase mb-1">
                    SPOTLIGHT // 首屏主推款
                  </p>
                  <h2 className="text-[24px] sm:text-[28px] font-medium tracking-[-0.02em] text-text">
                    {featuredProduct.name}
                  </h2>
                </div>

                <div className="text-[11px] font-mono text-muted flex items-center justify-between border-t border-[var(--line)] pt-2.5">
                  <span>TYPE: {featuredProduct.type}</span>
                  <span>CURRENCY: CNY</span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[14px] leading-[1.75] text-text/90">
                  {featuredEditorial?.draftOneLiner}
                </p>
                {reviewMode && featuredEditorial?.draftSummaryNote && (
                  <p className="text-[12px] text-steel/90 font-mono">
                    {featuredEditorial.draftSummaryNote}
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] text-muted block">
                    NOTION VERIFIED PRICE
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-[30px] font-medium tracking-[-0.03em] text-text">
                      ¥{formatCNY(featuredProduct.price.actual)}
                    </span>
                    {featuredProduct.price.list !== featuredProduct.price.actual && (
                      <span className="font-mono text-[13px] text-muted line-through">
                        ¥{formatCNY(featuredProduct.price.list)}
                      </span>
                    )}
                  </div>
                </div>

                <a
                  href={`#/products/${featuredProduct.slug}`}
                  className="btn-brand px-5 py-3 text-[13px]"
                >
                  <span>查看详情与大纲</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* —— (02) TRUST & CREDENTIALS SECTION (2-Column Editorial Grid) —— */}
      <section className="shell-container pt-12 border-t border-[var(--line)]">
        <div className="editorial-grid">
          {/* Left 260px Label Column */}
          <div className="space-y-3">
            <p className="eyebrow-mono">(02) — CREDENTIALS</p>
            <h2 className="text-[24px] font-medium tracking-[-0.02em] text-text">
              信任背书与实战履历
            </h2>
            <p className="text-[13px] text-muted leading-relaxed">
              所有方法均源自十年一线商业视觉交付与风翮设计实验室自用流水线。
            </p>
          </div>

          {/* Right Content Column */}
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {TRUST_SIGNALS.map((item) => (
                <div
                  key={item.id}
                  className="surface-card rounded-[16px] p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] tracking-[0.14em] text-muted">
                        ({item.index}) // {item.label}
                      </span>
                      {item.status === 'verified' ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-steel">
                          <CheckCircle2 className="w-3 h-3" />
                          VERIFIED
                        </span>
                      ) : (
                        reviewMode && (
                          <span className="todo-pill">待确认口径</span>
                        )
                      )}
                    </div>

                    <h3 className="mt-3 text-[22px] sm:text-[26px] font-medium tracking-[-0.02em] text-text">
                      {item.value}
                    </h3>

                    <p className="mt-2 text-[13px] leading-[1.7] text-muted">
                      {item.detail}
                    </p>
                  </div>

                  {reviewMode && item.pendingNote && (
                    <div className="pending-decision-box p-3 text-[11px] text-text/90">
                      <span className="text-brand font-mono font-medium">
                        [待确认]
                      </span>{' '}
                      {item.pendingNote}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Visual Case Study Slots (3-6 images placeholder from Copy v1) */}
            <div className="surface-card rounded-[18px] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--line)]">
                <div>
                  <span className="eyebrow-mono">
                    VISUAL PROOF // 代表视觉与商业案例快照
                  </span>
                  <h3 className="text-[17px] font-medium text-text mt-1">
                    赛事主视觉 · 现场视觉 · AI 视觉生产系统样本
                  </h3>
                </div>
                {reviewMode && (
                  <span className="todo-pill">
                    待补：案例图 3–6 张 + 每张一句话说明
                  </span>
                )}
              </div>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    code: 'CASE 01 // ESPORTS',
                    title: 'DOTA2 TI / CS:GO Major 赛事主视觉',
                    caption: '大型国际电竞赛事视觉体系与舞台包装经验（待补精选静帧）',
                  },
                  {
                    code: 'CASE 02 // LIVE CONCERT',
                    title: '大型演唱会与现场视觉（风翮主业）',
                    caption: '徐良《友情出演》VJ、EN 开场影像等商业现场交付（待补精选静帧）',
                  },
                  {
                    code: 'CASE 03 // AI SYSTEM',
                    title: 'Alpha 提示词与角色一致性商业产出',
                    caption: '跨 50+ 张保持角色与光影一致的 AI 工业化生产样本（待补精选静帧）',
                  },
                ].map((slot) => (
                  <div
                    key={slot.code}
                    className="visual-placeholder rounded-xl p-4 flex flex-col justify-between min-h-[160px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] tracking-[0.12em] text-brand">
                        {slot.code}
                      </span>
                      <ImageIcon className="w-4 h-4 text-muted" />
                    </div>
                    <div className="my-3">
                      <h4 className="text-[14px] font-medium text-text">
                        {slot.title}
                      </h4>
                      <p className="text-[12px] text-muted mt-1 leading-relaxed">
                        {slot.caption}
                      </p>
                    </div>
                    {reviewMode && (
                      <span className="font-mono text-[9px] text-steel uppercase">
                        [SLOT: AWAITING APPROVED IMAGE]
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* —— (03) PRODUCTS MATRIX SECTION (2-Column Editorial Grid) —— */}
      <section
        id="products-section"
        className="shell-container pt-12 border-t border-[var(--line)]"
      >
        <div className="editorial-grid">
          {/* Left 260px Filter & Status Column */}
          <div className="space-y-6">
            <div>
              <p className="eyebrow-mono">(03) — PRODUCTS</p>
              <h2 className="mt-2 text-[28px] font-medium tracking-[-0.03em] text-text leading-tight">
                拿去就能用的方法和工具
              </h2>
              <p className="mt-2 text-[13px] text-muted leading-relaxed">
                全部数据由根目录 <code className="text-steel">products.json</code>{' '}
                驱动，价格严格同步自 Notion 产品中心。
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="space-y-2">
              <span className="font-mono text-[10px] tracking-[0.12em] text-muted uppercase block">
                FILTER BY TYPE / 产品类型
              </span>
              <div className="flex flex-wrap editorial:flex-col gap-1.5">
                {productTypes.map((type) => {
                  const active = selectedType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setSelectedType(type)}
                      className={`px-3.5 py-2 rounded-lg text-left text-[12px] font-mono flex items-center justify-between transition-colors border ${
                        active
                          ? 'bg-brand text-ink font-medium border-brand'
                          : 'bg-raise text-muted border-[var(--line)] hover:text-text hover:border-[var(--line-2)]'
                      }`}
                    >
                      <span>{type === 'ALL' ? '全部类型 (ALL)' : type}</span>
                      <span className="text-[10px]">
                        {
                          products.filter(
                            (p) =>
                              (showUnlisted || p.listed) &&
                              (type === 'ALL' || p.type === type)
                          ).length
                        }
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Unlisted Toggle Card */}
            <div className="surface-card rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.1em] text-steel uppercase">
                  CATALOG VISIBILITY
                </span>
                <Layers className="w-3.5 h-3.5 text-steel" />
              </div>
              <p className="text-[12px] text-muted leading-relaxed">
                默认展示 <strong className="text-text">4 款已上架</strong>（
                <code>listed: true</code>）产品；另有 2 款候选（纹理大师套装、创意图形课）。
              </p>
              <button
                type="button"
                onClick={onToggleShowUnlisted}
                className="w-full py-2 px-3 rounded-lg bg-ink border border-[var(--line-2)] text-[11px] font-mono text-text hover:border-brand transition-colors"
              >
                {showUnlisted
                  ? '隐藏未上架候选 (仅看 listed: true)'
                  : '预览全部 6 款产品 (含 listed: false)'}
              </button>
            </div>
          </div>

          {/* Right Product Cards Grid */}
          <div className="space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {visibleProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={idx}
                  reviewMode={reviewMode}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* —— (04) VALUE SHIFT SECTION (Time vs Asset) —— */}
      <section className="shell-container pt-12 border-t border-[var(--line)]">
        <div className="editorial-grid">
          <div className="space-y-2">
            <p className="eyebrow-mono">(04) — PARADIGM SHIFT</p>
            <h2 className="text-[24px] font-medium tracking-[-0.02em] text-text">
              从卖时间，到卖系统资产
            </h2>
            <p className="text-[13px] text-muted leading-relaxed">
              把十年商业审美封装为可复用的 AI 流水线与一人公司 SOP。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="surface-card rounded-[18px] p-6 sm:p-7 border-dashed">
              <span className="font-mono text-[10px] tracking-[0.14em] text-muted uppercase">
                OLD MODE // 传统接单美工
              </span>
              <h3 className="mt-2 text-[20px] font-medium text-muted">
                手工作坊式的「时间换钱」
              </h3>
              <ul className="mt-4 space-y-2.5 text-[14px] text-muted">
                <li>• 每天画图剪片，一张图只能卖一次，停工即停收。</li>
                <li>• AI 提示词靠玄学抽卡，单张好看但无法批量保持角色一致。</li>
                <li>• 有审美没流量、有询盘不敢报价，缺乏私域成交闭环。</li>
              </ul>
            </div>

            <div className="surface-card-featured rounded-[18px] p-6 sm:p-7">
              <span className="font-mono text-[10px] tracking-[0.14em] text-brand uppercase">
                WINDWINGS SYSTEM // 设计师一人 AI 公司
              </span>
              <h3 className="mt-2 text-[20px] font-medium text-text">
                工业化视觉生产 + 商业资产复利
              </h3>
              <ul className="mt-4 space-y-2.5 text-[14px] text-text/90">
                <li>• 建立专属 Alpha 视觉 DNA 与提示词工厂，50+ 张图稳定商业交付。</li>
                <li>• 把技能拆解成数字资产（预设包、SOP、工作流、高客单服务）。</li>
                <li>• 倒三角选题获客 + 顾问式私域转化，做自己生意的导演。</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
