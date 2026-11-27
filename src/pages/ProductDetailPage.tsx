import React from 'react';
import {
  ProductRecord,
  PRODUCT_EDITORIAL_MAP,
} from '../content/copyData';
import { formatCNY } from '../components/ProductCard';
import {
  ArrowLeft,
  ArrowUpRight,
  Lock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Calendar,
  FileText,
  Gift,
  Users,
} from 'lucide-react';

interface ProductDetailPageProps {
  slug: string;
  products: ProductRecord[];
  reviewMode: boolean;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  slug,
  products,
  reviewMode,
}) => {
  const productIndex = products.findIndex((p) => p.slug === slug);
  const product = products[productIndex];

  if (!product) {
    return (
      <div className="shell-container py-20">
        <div className="surface-card rounded-[20px] p-10 text-center space-y-4">
          <p className="eyebrow-mono text-brand">404 // PRODUCT NOT FOUND</p>
          <h1 className="text-[28px] font-medium text-text">
            未找到对应的产品（{slug}）
          </h1>
          <p className="text-muted text-[14px]">
            请检查链接或返回首页查看全部产品。
          </p>
          <div className="pt-2">
            <a href="#/" className="btn-brand px-6 py-3 text-[13px]">
              返回首页
            </a>
          </div>
        </div>
      </div>
    );
  }

  const editorial = PRODUCT_EDITORIAL_MAP[product.slug];
  const isTodoSummary = !product.summary || product.summary === 'TODO';
  const isTodoLink = !product.link || product.link === 'TODO';
  const isTodoImage = !product.image || product.image === 'TODO';
  const isTodoStatus = !product.status || product.status === 'TODO';
  const isTodoLaunchDate = !product.launchDate || product.launchDate === 'TODO';

  // Hard rule: 设计师变现课定价与实际价同为 3999，不显示划线
  const showStrikethrough =
    product.price.list !== product.price.actual &&
    Number(product.price.list) > Number(product.price.actual);

  const prevProduct =
    productIndex > 0 ? products[productIndex - 1] : products[products.length - 1];
  const nextProduct =
    productIndex < products.length - 1 ? products[productIndex + 1] : products[0];

  return (
    <div className="shell-container pt-8 pb-20 space-y-16">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <a
          href="#/"
          className="inline-flex items-center gap-2 text-[13px] text-muted hover:text-brand transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回产品中心（风人院首页）</span>
        </a>

        <div className="flex items-center gap-3 font-mono text-[11px] text-muted">
          <span>{editorial?.code || product.id}</span>
          <span>•</span>
          <span>NOTION SOURCE SYNCED</span>
        </div>
      </div>

      {/* Product Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Info & Title (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-raise border border-[var(--line-2)] text-text">
              {product.type}
            </span>
            {product.featured && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-mono bg-brand text-ink font-medium">
                <Sparkles className="w-3 h-3" />
                FEATURED · 首屏主推
              </span>
            )}
            {!product.listed && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-mid-warm/50 text-steel border border-steel/40">
                UNLISTED · 未上架候选 (listed: false)
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted">
              <Calendar className="w-3.5 h-3.5" />
              {isTodoLaunchDate ? '上线日期: TODO' : `上线日期: ${product.launchDate}`}
            </span>
            {isTodoStatus ? (
              reviewMode && <span className="todo-pill">STATUS: TODO</span>
            ) : (
              <span className="font-mono text-[11px] text-steel">
                状态: {product.status}
              </span>
            )}
          </div>

          <h1 className="text-[32px] sm:text-[46px] lg:text-[54px] font-medium tracking-[-0.03em] leading-[1.08] text-text">
            {product.name}
          </h1>

          {/* Summary / One-liner */}
          <div className="space-y-2">
            <p className="text-[18px] sm:text-[21px] text-text/90 leading-[1.5]">
              {!isTodoSummary
                ? product.summary
                : editorial?.draftOneLiner || '产品简介待补。'}
            </p>
            {isTodoSummary && reviewMode && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="todo-pill">products.json summary: TODO</span>
                <span className="text-[12px] text-muted">
                  当前展示《网站文案初稿 v1》对应核心一句话定位
                </span>
              </div>
            )}
          </div>

          {/* Visual Cover Frame */}
          <div className="visual-placeholder rounded-[18px] p-6 sm:p-8 aspect-[16/9] flex flex-col justify-between">
            {!isTodoImage ? (
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-full object-cover rounded-xl"
              />
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] tracking-[0.14em] text-steel">
                    {editorial?.englishLabel || 'WINDWINGS PRODUCT MODULE'}
                  </span>
                  <span className="todo-pill">IMAGE: TODO · 主图待补</span>
                </div>

                <div className="my-auto max-w-lg">
                  <p className="font-mono text-[11px] tracking-[0.16em] text-brand uppercase mb-2">
                    WINDWINGS DESIGN LAB // CURRICULUM & ASSET
                  </p>
                  <p className="text-[22px] sm:text-[28px] font-medium tracking-[-0.02em] text-text leading-snug">
                    {editorial?.draftOneLiner || product.name}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-muted border-t border-[var(--line)] pt-3">
                  <span>CURATOR: 季鹏 (WINDWINGS)</span>
                  <span>SLUG: /products/{product.slug}</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Purchase & Spec Box (5 cols) */}
        <div className="lg:col-span-5 surface-card-featured rounded-[20px] p-6 sm:p-8 space-y-6 lg:sticky lg:top-[84px]">
          <div className="flex items-center justify-between pb-4 border-b border-[var(--line)]">
            <span className="eyebrow-mono">ENROLLMENT & PRICING // 购买信息</span>
            <span className="font-mono text-[11px] text-steel">CNY · 人民币</span>
          </div>

          <div>
            <span className="font-mono text-[11px] text-muted block">
              OFFICIAL PRICE（取自 Notion 产品中心）
            </span>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="text-[40px] sm:text-[48px] font-medium tracking-[-0.035em] text-text">
                ¥{formatCNY(product.price.actual)}
              </span>
              {showStrikethrough && (
                <span className="font-mono text-[16px] text-muted line-through">
                  原价 ¥{formatCNY(product.price.list)}
                </span>
              )}
            </div>
          </div>

          {/* Primary Purchase Button */}
          <div className="space-y-3">
            {isTodoLink ? (
              <button
                type="button"
                disabled
                className="btn-brand w-full py-4 px-6 text-[14px]"
              >
                <Lock className="w-4 h-4" />
                <span>TODO 链接待补（{editorial?.ctaTextDraft || '暂未开放跳转'}）</span>
              </button>
            ) : (
              <a
                href={product.link}
                target="_blank"
                rel="noreferrer"
                className="btn-brand w-full py-4 px-6 text-[14px]"
              >
                <span>{editorial?.ctaTextDraft || '立即购买'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}

            <p className="text-[12px] text-muted text-center">
              {isTodoLink
                ? '当前 products.json 中 link 字段为 TODO，补充收款/小鹅通/Notion 交付链接后自动激活按钮。'
                : '点击将跳转至官方授权交付通道。'}
            </p>
          </div>

          {/* Product Meta Table */}
          <div className="pt-4 border-t border-[var(--line)] space-y-2.5 text-[13px]">
            <div className="flex items-center justify-between py-1 border-b border-[var(--line)]">
              <span className="text-muted">产品类型</span>
              <span className="text-text font-medium">{product.type}</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-[var(--line)]">
              <span className="text-muted">上架状态 (listed)</span>
              <span className="font-mono text-[12px] text-text">
                {product.listed ? 'true (已上架)' : 'false (未上架候选)'}
              </span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-[var(--line)]">
              <span className="text-muted">上线日期 (launchDate)</span>
              <span className="font-mono text-[12px] text-text">
                {product.launchDate}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-muted">Notion 原始页面</span>
              <a
                href={product.notionUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-steel hover:underline"
              >
                查看 Notion 源记录 <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* —— (01) PAIN POINTS / 痛点诊断 —— */}
      {editorial?.painPoints && editorial.painPoints.length > 0 && (
        <section className="pt-12 border-t border-[var(--line)] editorial-grid">
          <div>
            <p className="eyebrow-mono">(01) — PAIN POINTS</p>
            <h2 className="mt-2 text-[24px] font-medium tracking-[-0.02em] text-text">
              你可能正在经历这些卡点
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {editorial.painPoints.map((point, idx) => (
              <div
                key={idx}
                className="surface-card rounded-[14px] p-5 flex items-start gap-3.5"
              >
                <span className="font-mono text-[12px] text-brand mt-0.5">
                  0{idx + 1}
                </span>
                <p className="text-[15px] text-text/90 leading-relaxed">{point}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* —— (02) SYSTEM SOLUTIONS / 方案与路径 —— */}
      {editorial?.solutions && editorial.solutions.length > 0 && (
        <section className="pt-12 border-t border-[var(--line)] editorial-grid">
          <div>
            <p className="eyebrow-mono">(02) — METHODOLOGY</p>
            <h2 className="mt-2 text-[24px] font-medium tracking-[-0.02em] text-text">
              核心方案与执行路径
            </h2>
            {editorial.solutionIntro && (
              <p className="mt-2 text-[13px] text-muted leading-relaxed">
                {editorial.solutionIntro}
              </p>
            )}
          </div>

          <div className="space-y-4">
            {editorial.solutions.map((sol, idx) => (
              <div
                key={idx}
                className="surface-card rounded-[16px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <h3 className="text-[18px] font-medium text-text">
                    {sol.title}
                  </h3>
                  <p className="text-[14px] text-muted leading-relaxed">
                    {sol.desc}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-brand shrink-0">
                  STEP 0{idx + 1} →
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* —— (03) DELIVERABLES & BONUSES / 你会得到 —— */}
      {(editorial?.deliverables || editorial?.bonuses) && (
        <section className="pt-12 border-t border-[var(--line)] editorial-grid">
          <div>
            <p className="eyebrow-mono">(03) — DELIVERABLES</p>
            <h2 className="mt-2 text-[24px] font-medium tracking-[-0.02em] text-text">
              你会得到什么
            </h2>
          </div>

          <div className="space-y-6">
            {editorial.deliverables?.map((group, gIdx) => (
              <div key={gIdx} className="surface-card rounded-[18px] p-6 sm:p-7">
                <div className="flex items-center gap-2 pb-4 border-b border-[var(--line)]">
                  <FileText className="w-4 h-4 text-brand" />
                  <h3 className="text-[18px] font-medium text-text">
                    {group.groupTitle}
                  </h3>
                </div>
                <ul className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {group.items.map((item, iIdx) => (
                    <li
                      key={iIdx}
                      className="flex items-start gap-2.5 text-[14px] text-text/90 leading-relaxed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-1" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {editorial.bonuses && editorial.bonuses.length > 0 && (
              <div className="surface-card-featured rounded-[18px] p-6 sm:p-7">
                <div className="flex items-center gap-2 pb-4 border-b border-[var(--line)]">
                  <Gift className="w-4 h-4 text-brand" />
                  <h3 className="text-[18px] font-medium text-text">
                    随课附赠资产与权益
                  </h3>
                </div>
                <ul className="mt-4 space-y-2.5">
                  {editorial.bonuses.map((bonus, bIdx) => (
                    <li
                      key={bIdx}
                      className="text-[14px] text-text/90 leading-relaxed"
                    >
                      • {bonus}
                    </li>
                  ))}
                </ul>
                {editorial.deliveryNote && (
                  <p className="mt-4 font-mono text-[12px] text-steel">
                    {editorial.deliveryNote}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* —— (04) WHO IT'S FOR & REVIEWS / 适合谁与真实评价占位 —— */}
      <section className="pt-12 border-t border-[var(--line)] editorial-grid">
        <div>
          <p className="eyebrow-mono">(04) — AUDIENCE & PROOF</p>
          <h2 className="mt-2 text-[24px] font-medium tracking-[-0.02em] text-text">
            适合人群与学员反馈
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="surface-card rounded-[18px] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-brand" />
              <h3 className="text-[17px] font-medium text-text">适合谁加入</h3>
            </div>
            <ul className="space-y-2.5 text-[14px] text-text/90">
              {(editorial?.audiences || ['视觉设计师与 AI 创作者']).map(
                (aud, idx) => (
                  <li key={idx} className="leading-relaxed">
                    • {aud}
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="surface-card rounded-[18px] p-6 flex flex-col justify-between gap-4 border-dashed">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.12em] text-steel uppercase">
                  STUDENT REVIEWS // 真实评价
                </span>
                <span className="todo-pill">TODO · 待补真实评价</span>
              </div>
              <h3 className="mt-2 text-[17px] font-medium text-text">
                学员实战反馈（严守红线：不杜撰评价）
              </h3>
              <p className="mt-2 text-[13px] text-muted leading-relaxed">
                依据交接规范，此处预留至少 2 条真实学员评价槽位（名字/昵称 + 一句话反馈 + 截图授权），待鹏哥提供授权素材后填入。
              </p>
            </div>
            <div className="font-mono text-[10px] text-muted">
              STATUS: AWAITING AUTHORIZED TESTIMONIALS
            </div>
          </div>
        </div>
      </section>

      {/* —— (05) OWNER PENDING DECISIONS (Visible in Review Mode) —— */}
      {reviewMode && editorial?.pendingDecisions && (
        <section className="pt-12 border-t border-[var(--line)] editorial-grid">
          <div>
            <p className="eyebrow-mono text-brand">(05) — OWNER CHECKLIST</p>
            <h2 className="mt-2 text-[22px] font-medium text-text">
              本产品待鹏哥拍板项
            </h2>
            <p className="mt-1 text-[12px] text-muted">
              仅在「审阅模式」下展示，拍板后可立即写入 products.json 与正式文案。
            </p>
          </div>

          <div className="pending-decision-box p-6 space-y-3">
            {editorial.pendingDecisions.map((item, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 text-[13px] text-text/95 leading-relaxed"
              >
                <AlertTriangle className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Prev / Next Product Navigation */}
      <section className="pt-12 border-t border-[var(--line)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <a
          href={`#/products/${prevProduct.slug}`}
          className="surface-card rounded-xl p-4 flex-1 hover:border-brand transition-colors"
        >
          <span className="font-mono text-[10px] text-muted block">
            ← PREV PRODUCT
          </span>
          <span className="text-[15px] font-medium text-text mt-1 block">
            {prevProduct.name}
          </span>
        </a>

        <a
          href={`#/products/${nextProduct.slug}`}
          className="surface-card rounded-xl p-4 flex-1 text-right hover:border-brand transition-colors"
        >
          <span className="font-mono text-[10px] text-muted block">
            NEXT PRODUCT →
          </span>
          <span className="text-[15px] font-medium text-text mt-1 block">
            {nextProduct.name}
          </span>
        </a>
      </section>
    </div>
  );
};
