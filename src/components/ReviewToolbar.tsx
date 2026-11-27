import React from 'react';
import {
  HERO_HEADLINE_OPTIONS,
  HERO_CTA_OPTIONS,
} from '../content/copyData';
import { CheckCircle2, AlertCircle, Layers } from 'lucide-react';

interface ReviewToolbarProps {
  reviewMode: boolean;
  headlineKey: 'A' | 'B';
  onChangeHeadlineKey: (key: 'A' | 'B') => void;
  ctaKey: keyof typeof HERO_CTA_OPTIONS;
  onChangeCtaKey: (key: keyof typeof HERO_CTA_OPTIONS) => void;
  showUnlisted: boolean;
  onToggleShowUnlisted: () => void;
  totalProductsCount: number;
  listedProductsCount: number;
}

export const ReviewToolbar: React.FC<ReviewToolbarProps> = ({
  reviewMode,
  headlineKey,
  onChangeHeadlineKey,
  ctaKey,
  onChangeCtaKey,
  showUnlisted,
  onToggleShowUnlisted,
  totalProductsCount,
  listedProductsCount,
}) => {
  if (!reviewMode) return null;

  return (
    <div className="border-b border-brand/30 bg-deep/90 backdrop-blur-md text-[12px]">
      <div className="shell-container py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-brand text-ink font-mono text-[10px] font-medium tracking-[0.1em]">
            <AlertCircle className="w-3 h-3" />
            OWNER REVIEW DOCK
          </span>
          <span className="text-muted text-[11px]">
            交接包待拍板项实时预览（关闭右上角「审阅模式」即切换为纯净访客视图）
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Headline A / B switcher */}
          <div className="flex items-center gap-1.5 bg-ink/80 border border-[var(--line-2)] rounded-full p-0.5">
            <span className="font-mono text-[10px] text-muted pl-2.5 pr-1">
              首屏标题:
            </span>
            {(['A', 'B'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => onChangeHeadlineKey(key)}
                className={`px-2.5 py-1 rounded-full text-[11px] transition-colors ${
                  headlineKey === key
                    ? 'bg-brand text-ink font-medium'
                    : 'text-muted hover:text-text'
                }`}
              >
                {HERO_HEADLINE_OPTIONS[key].label}
              </button>
            ))}
          </div>

          {/* Primary CTA switcher */}
          <div className="flex items-center gap-1.5 bg-ink/80 border border-[var(--line-2)] rounded-full p-0.5">
            <span className="font-mono text-[10px] text-muted pl-2.5 pr-1">
              唯一主转化:
            </span>
            {(Object.keys(HERO_CTA_OPTIONS) as Array<keyof typeof HERO_CTA_OPTIONS>).map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChangeCtaKey(key)}
                  className={`px-2.5 py-1 rounded-full text-[11px] transition-colors ${
                    ctaKey === key
                      ? 'bg-steel text-ink font-medium'
                      : 'text-muted hover:text-text'
                  }`}
                >
                  {HERO_CTA_OPTIONS[key].label}
                </button>
              )
            )}
          </div>

          {/* Listed / Unlisted filter toggle */}
          <button
            type="button"
            onClick={onToggleShowUnlisted}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] border transition-colors ${
              showUnlisted
                ? 'bg-raise border-steel text-steel'
                : 'bg-ink/80 border-[var(--line-2)] text-muted hover:text-text'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>
              {showUnlisted
                ? `显示全部 ${totalProductsCount} 款（含 2 款未上架）`
                : `仅显示已上架 (${listedProductsCount}/${totalProductsCount})`}
            </span>
            {showUnlisted && <CheckCircle2 className="w-3.5 h-3.5 text-steel" />}
          </button>
        </div>
      </div>
    </div>
  );
};
