import React, { useState } from 'react';
import { ArticlePost, TIER_LABELS } from '../content/siteCmsData';
import {
  X,
  Copy,
  Check,
  Clock,
  Calendar,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';

interface ArticleModalProps {
  post: ArticlePost | null;
  onClose: () => void;
}

export const ArticleModal: React.FC<ArticleModalProps> = ({ post, onClose }) => {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  if (!post) return null;

  const tierInfo = TIER_LABELS[post.accessTier];

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-raise border border-[var(--line-2)] rounded-[22px] overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Bar */}
        <div className="px-6 py-4 border-b border-[var(--line)] flex items-center justify-between gap-4 bg-ink/80">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] tracking-[0.12em] text-brand">
              {post.issueNumber}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${tierInfo.colorClass}`}
            >
              {tierInfo.label}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[var(--line-2)] flex items-center justify-center text-muted hover:text-brand hover:border-brand transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Article Content (WeChat Official Account Article Layout) */}
        <div className="p-6 sm:p-10 overflow-y-auto space-y-6">
          {/* Cover Header */}
          <div
            className="rounded-2xl p-6 sm:p-8 border border-[var(--line)] relative overflow-hidden"
            style={{ background: post.coverGradient }}
          >
            {post.coverImage && (
              <img
                src={post.coverImage}
                alt={post.title}
                className="w-full max-h-64 object-cover rounded-xl mb-5 border border-white/10"
              />
            )}
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-text/80 mb-3">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {post.date}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                预计阅读 {post.readMinutes} 分钟
              </span>
            </div>
            <h1 className="text-[22px] sm:text-[30px] font-medium tracking-[-0.02em] text-text leading-snug">
              {post.title}
            </h1>
            <p className="mt-2.5 text-[14px] sm:text-[15px] text-text/85 leading-relaxed">
              {post.subtitle}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-0.5 rounded-full text-[11px] bg-black/35 text-text/90 border border-white/15"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Style Reference & Prompt Quick Copy Bar */}
          {(post.styleRefCode || post.promptCode) && (
            <div className="surface-card-featured rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-brand uppercase">
                  <Sparkles className="w-3.5 h-3.5" />
                  今日高审美提示词 & 风格码（点击一键复制）
                </span>
                {post.styleRefCode && (
                  <button
                    type="button"
                    onClick={() => handleCopy(post.styleRefCode!)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand text-ink font-mono text-[11px] font-medium"
                  >
                    {copiedText === post.styleRefCode ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>已复制风格码</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>复制 {post.styleRefCode}</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {post.promptCode && (
                <div className="bg-ink/90 border border-[var(--line)] rounded-lg p-3.5 flex items-start justify-between gap-3">
                  <code className="font-mono text-[12px] text-steel leading-relaxed break-all">
                    {post.promptCode}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(post.promptCode!)}
                    className="px-2.5 py-1.5 rounded bg-raise border border-[var(--line-2)] text-[11px] font-mono text-text hover:border-brand shrink-0 inline-flex items-center gap-1"
                  >
                    {copiedText === post.promptCode ? (
                      <>
                        <Check className="w-3 h-3 text-brand" />
                        <span>已复制</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>复制词条</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Rich Content Blocks */}
          <div className="space-y-5 text-[15px] leading-[1.85] text-text/90">
            {post.contentBlocks.map((block, idx) => {
              if (block.type === 'heading') {
                return (
                  <h2
                    key={idx}
                    className="text-[19px] sm:text-[21px] font-medium text-text pt-3 border-l-2 border-brand pl-3"
                  >
                    {block.text}
                  </h2>
                );
              }
              if (block.type === 'quote') {
                return (
                  <blockquote
                    key={idx}
                    className="p-4 sm:p-5 rounded-xl bg-deep/70 border border-brand/30 text-text font-medium"
                  >
                    “{block.text}”
                  </blockquote>
                );
              }
              if (block.type === 'bullet_list') {
                return (
                  <ul
                    key={idx}
                    className="space-y-2.5 bg-ink/60 p-5 rounded-xl border border-[var(--line)]"
                  >
                    {(block.items || []).map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="text-brand font-mono text-[12px] mt-1">
                          0{i + 1}
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                );
              }
              if (block.type === 'prompt_box') {
                return (
                  <div
                    key={idx}
                    className="bg-ink border border-[var(--line-2)] rounded-xl p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] text-muted font-mono">
                        {block.text || 'PROMPT // 提示词与风格码'}
                      </span>
                      {block.code && (
                        <button
                          type="button"
                          onClick={() => handleCopy(block.code!)}
                          className="text-[11px] font-mono text-brand hover:underline inline-flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          {copiedText === block.code ? '已复制' : '一键复制'}
                        </button>
                      )}
                    </div>
                    <pre className="font-mono text-[12px] text-steel whitespace-pre-wrap break-words bg-raise p-3 rounded-lg">
                      {block.code}
                    </pre>
                  </div>
                );
              }
              if (block.type === 'image' && block.imageUrl) {
                return (
                  <figure key={idx} className="space-y-2">
                    <img
                      src={block.imageUrl}
                      alt={block.caption || post.title}
                      className="w-full rounded-xl border border-[var(--line)]"
                    />
                    {block.caption && (
                      <figcaption className="text-center text-[12px] text-muted font-mono">
                        {block.caption}
                      </figcaption>
                    )}
                  </figure>
                );
              }
              return <p key={idx}>{block.text}</p>;
            })}
          </div>
        </div>

        {/* Bottom Conversion Bar */}
        <div className="px-6 py-4 border-t border-[var(--line)] bg-ink flex flex-wrap items-center justify-between gap-4">
          <div className="text-[12px] text-muted">
            想要解锁全站课程、每日热点选题、高审美风格码与自研工具？
          </div>
          <div className="flex items-center gap-3">
            <a
              href="#/solo-company"
              onClick={onClose}
              className="btn-brand px-5 py-2 text-[12px]"
            >
              <span>查看 199 / 998 / 3999 三档会员权益</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
