import React from 'react';
import { ProductRecord, PRODUCT_EDITORIAL_MAP } from '../content/copyData';
import { ArrowUpRight, Lock, Sparkles, Calendar, ExternalLink } from 'lucide-react';

interface ProductCardProps {
  product: ProductRecord;
  index: number;
  reviewMode: boolean;
}

export function formatCNY(val: string): string {
  const num = Number(val);
  if (Number.isNaN(num)) return val;
  return num.toLocaleString('zh-CN');
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  index,
  reviewMode,
}) => {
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

  const displayIndex = String(index + 1).padStart(2, '0');

  return (
    <article
      className={`rounded-[18px] p-6 sm:p-7 flex flex-col justify-between gap-6 ${
        product.featured ? 'surface-card-featured' : 'surface-card'
      }`}
    >
      <div>
        {/* Card Header Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--line)]">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[11px] tracking-[0.12em] text-muted">
              ({displayIndex})
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-ink border border-[var(--line-2)] text-text">
              {product.type}
            </span>
            {product.featured && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono tracking-[0.08em] bg-brand text-ink font-medium">
                <Sparkles className="w-3 h-3" />
                FEATURED · 首屏主推
              </span>
            )}
            {!product.listed && (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono tracking-[0.08em] bg-mid-warm/40 text-steel border border-steel/30">
                UNLISTED · 未上架候选
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isTodoStatus ? (
              reviewMode && <span className="todo-pill">STATUS: TODO</span>
            ) : (
              <span className="font-mono text-[11px] text-steel">{product.status}</span>
            )}
            <span className="font-mono text-[10px] tracking-[0.1em] text-muted">
              {editorial?.code || `ID: ${product.id}`}
            </span>
          </div>
        </div>

        {/* Cover Image / Visual Frame */}
        <a
          href={`#/products/${product.slug}`}
          className="block mt-5 rounded-xl overflow-hidden relative aspect-[16/9] visual-placeholder group"
        >
          {!isTodoImage ? (
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full p-5 flex flex-col justify-between relative">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.14em] text-muted uppercase">
                  {editorial?.englishLabel || 'WINDWINGS DIGITAL ASSET'}
                </span>
                {reviewMode && (
                  <span className="todo-pill">IMAGE: TODO · 主图待补</span>
                )}
              </div>

              <div className="my-auto">
                <p className="font-mono text-[10px] tracking-[0.16em] text-brand uppercase mb-1.5">
                  WINDWINGS SYSTEM // {displayIndex}
                </p>
                <h4 className="text-[20px] sm:text-[24px] font-medium tracking-[-0.02em] text-text leading-snug">
                  {product.name}
                </h4>
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono text-muted border-t border-[var(--line)] pt-2.5">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3 h-3 text-muted" />
                  {isTodoLaunchDate
                    ? reviewMode
                      ? 'LAUNCH DATE: TODO'
                      : 'SYSTEM MODULE'
                    : `LAUNCHED ${product.launchDate}`}
                </span>
                <span className="text-text group-hover:text-brand transition-colors inline-flex items-center gap-1">
                  INSPECT MODULE <ArrowUpRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          )}
        </a>

        {/* Title & Summary */}
        <div className="mt-5">
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-[21px] sm:text-[24px] font-medium tracking-[-0.02em] text-text leading-tight">
              <a
                href={`#/products/${product.slug}`}
                className="hover:text-brand transition-colors"
              >
                {product.name}
              </a>
            </h3>
          </div>

          <div className="mt-3 text-[14px] leading-[1.75] text-muted">
            {!isTodoSummary ? (
              <p>{product.summary}</p>
            ) : (
              <div className="space-y-2">
                <p className="text-text/90">
                  {editorial?.draftOneLiner || '产品简介待从 Notion 产品中心补充。'}
                </p>
                {reviewMode && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="todo-pill">products.json summary: TODO</span>
                    <span className="text-[11px] text-muted">
                      （上方展示《文案初稿 v1》一句话定位预览）
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Price & CTA Footer */}
      <div className="pt-5 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="block font-mono text-[10px] tracking-[0.12em] text-muted uppercase">
            PRICING / 价格（CNY）
          </span>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="text-[28px] sm:text-[32px] font-medium tracking-[-0.03em] text-text">
              ¥{formatCNY(product.price.actual)}
            </span>
            {showStrikethrough && (
              <span className="font-mono text-[13px] text-muted line-through">
                ¥{formatCNY(product.price.list)}
              </span>
            )}
          </div>
          {reviewMode && (
            <div className="mt-1 flex items-center gap-2">
              <a
                href={product.notionUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[10px] text-steel hover:underline"
              >
                Notion 数据源 <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={`#/products/${product.slug}`}
            className="btn-outline px-4 py-2.5 text-[12px] font-medium"
          >
            <span>了解详情</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>

          {isTodoLink ? (
            <button
              type="button"
              disabled
              title="products.json 中 link 字段为 TODO，待补充购买链接后启用"
              className="btn-brand px-4 py-2.5 text-[12px]"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>TODO 链接待补</span>
            </button>
          ) : (
            <a
              href={product.link}
              target="_blank"
              rel="noreferrer"
              className="btn-brand px-5 py-2.5 text-[12px]"
            >
              <span>{editorial?.ctaTextDraft || '立即购买'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
};
