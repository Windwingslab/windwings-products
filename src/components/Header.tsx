import React from 'react';
import { ArrowUpRight, SlidersHorizontal, Eye, EyeOff } from 'lucide-react';

interface HeaderProps {
  currentPath: string;
  reviewMode: boolean;
  onToggleReviewMode: () => void;
  primaryCtaLabel: string;
  primaryCtaHash: string;
}

export const Header: React.FC<HeaderProps> = ({
  currentPath,
  reviewMode,
  onToggleReviewMode,
  primaryCtaLabel,
  primaryCtaHash,
}) => {
  const isHome = currentPath === '/' || currentPath === '';
  const isAbout = currentPath === '/about';
  const isProduct = currentPath.startsWith('/products/');

  return (
    <header className="site-header">
      <div className="shell-container h-full flex items-center justify-between gap-4">
        {/* Left Brand Wordmark: Always 风翮 / windwings */}
        <a
          href="#/"
          className="flex items-center gap-3 group focus:outline-none"
          aria-label="风翮 WINDWINGS 个人产品站首页"
        >
          <span className="inline-block w-2 h-2 rounded-full bg-brand group-hover:scale-125 transition-transform" />
          <div className="flex items-baseline gap-2.5">
            <span className="text-[17px] font-medium tracking-[-0.03em] text-text">
              风翮 WINDWINGS
            </span>
            <span className="hidden sm:inline-block font-mono text-[10px] tracking-[0.14em] text-muted uppercase border-l border-[var(--line-2)] pl-2.5">
              风人院 · PRODUCTS
            </span>
          </div>
        </a>

        {/* Center Navigation */}
        <nav className="hidden editorial:flex items-center gap-8 text-[12px] tracking-[0.06em] text-muted">
          <a
            href="#/"
            className={`py-2 transition-colors hover:text-text relative ${
              isHome ? 'text-text font-medium' : ''
            }`}
          >
            (01) 首页 · 风人院
            {isHome && (
              <span className="absolute bottom-0 left-0 w-full h-[1px] bg-brand" />
            )}
          </a>
          <a
            href="#/?section=products"
            className={`py-2 transition-colors hover:text-text relative ${
              isProduct ? 'text-text font-medium' : ''
            }`}
          >
            (02) 产品与课程
            {isProduct && (
              <span className="absolute bottom-0 left-0 w-full h-[1px] bg-brand" />
            )}
          </a>
          <a
            href="#/about"
            className={`py-2 transition-colors hover:text-text relative ${
              isAbout ? 'text-text font-medium' : ''
            }`}
          >
            (03) 关于季鹏
            {isAbout && (
              <span className="absolute bottom-0 left-0 w-full h-[1px] bg-brand" />
            )}
          </a>
          <a
            href="https://windwingslab.github.io/windwings-website/"
            target="_blank"
            rel="noreferrer"
            className="py-2 inline-flex items-center gap-1 text-muted hover:text-steel transition-colors"
          >
            公司官网
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </nav>

        {/* Right Actions: Review Mode Switch + Orange Capsule CTA */}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          <button
            type="button"
            onClick={onToggleReviewMode}
            title="切换鹏哥拍板审阅模式（查看待确认项与 A/B 文案切换）"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[10px] tracking-[0.08em] border transition-colors ${
              reviewMode
                ? 'bg-deep border-brand/60 text-text'
                : 'bg-raise border-[var(--line-2)] text-muted hover:text-text'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3 text-brand" />
            <span className="hidden md:inline">审阅模式</span>
            {reviewMode ? (
              <Eye className="w-3 h-3 text-brand" />
            ) : (
              <EyeOff className="w-3 h-3 text-muted" />
            )}
          </button>

          <a
            href={primaryCtaHash}
            className="btn-brand px-3.5 py-1.5 text-[11px] tracking-[0.06em]"
          >
            <span>{primaryCtaLabel}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Mobile Sub-nav (< 900px) */}
      <div className="editorial:hidden border-t border-[var(--line)] bg-ink/95 px-5 py-2 flex items-center justify-between text-[11px] text-muted">
        <div className="flex items-center gap-5">
          <a href="#/" className={isHome ? 'text-brand font-medium' : 'hover:text-text'}>
            首页
          </a>
          <a
            href="#/?section=products"
            className={isProduct ? 'text-brand font-medium' : 'hover:text-text'}
          >
            产品中心
          </a>
          <a href="#/about" className={isAbout ? 'text-brand font-medium' : 'hover:text-text'}>
            关于我
          </a>
        </div>
        <a
          href="https://windwingslab.github.io/windwings-website/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-steel font-mono text-[10px]"
        >
          WINDWINGS 官网 <ArrowUpRight className="w-3 h-3" />
        </a>
      </div>
    </header>
  );
};
