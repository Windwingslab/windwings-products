import React, { useState } from 'react';
import { ArticlePost, TIER_LABELS } from '../content/siteCmsData';
import {
  X,
  Copy,
  Check,
  Clock,
  Calendar,
  Sparkles,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { MemberUser, userHasTier } from '../services/store';

interface ArticleModalProps {
  post: ArticlePost | null;
  onClose: () => void;
  session: MemberUser | null;
}

export const ArticleModal: React.FC<ArticleModalProps> = ({ post, onClose, session }) => {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  if (!post) return null;

  const tierInfo = TIER_LABELS[post.accessTier];
  const canRead = userHasTier(session, post.accessTier);

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white border border-black/10 rounded-[24px] shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Bar */}
        <div className="px-6 py-4 border-b border-black/[0.08] flex items-center justify-between gap-4 bg-[#F4F4F4]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold tracking-wider text-[#212121] px-2.5 py-1 rounded-full bg-white border border-black/10">
              {post.issueNumber}
            </span>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-mono border ${tierInfo.colorClass}`}
            >
              {tierInfo.label}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white border border-black/15 flex items-center justify-center text-[#212121] hover:bg-[#212121] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable WeChat Article Reader Body */}
        <div className="p-6 sm:p-10 overflow-y-auto space-y-6">
          {/* Header Banner */}
          <div className="rounded-[20px] p-6 sm:p-8 bg-[#F4F4F4] border border-black/[0.07]">
            {post.coverImage && (
              <img
                src={post.coverImage}
                alt={post.title}
                className="w-full max-h-64 object-cover rounded-xl mb-5 border border-black/10"
              />
            )}
            <div className="flex flex-wrap items-center gap-3 text-[12px] font-mono text-[#555555] mb-3">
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
            <h1 className="text-[24px] sm:text-[32px] font-bold tracking-[-0.03em] text-[#212121] leading-snug">
              {post.title}
            </h1>
            <p className="mt-3 text-[15px] sm:text-[16px] text-[#555555] leading-relaxed">
              {post.subtitle}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold bg-white text-[#212121] border border-black/10"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Style Reference & Prompt Copy Card */}
          {canRead && (post.styleRefCode || post.promptCode) && (
            <div className="rounded-[18px] p-5 bg-[#E7F1FF] border border-[#5B8DEF]/30 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#0A0D27] uppercase">
                  <Sparkles className="w-4 h-4 text-[#5B8DEF]" />
                  随文附赠 · 高审美提示词 & 风格码（点击一键复制）
                </span>
                {post.styleRefCode && (
                  <button
                    type="button"
                    onClick={() => handleCopy(post.styleRefCode!)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#212121] text-white font-mono text-[11px] font-semibold hover:scale-105 transition-transform"
                  >
                    {copiedText === post.styleRefCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#D1F48C]" />
                        <span>已复制风格码</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>复制 {post.styleRefCode}</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {post.promptCode && (
                <div className="bg-white border border-black/10 rounded-xl p-3.5 flex items-start justify-between gap-3">
                  <code className="font-mono text-[12px] text-[#212121] leading-relaxed break-all">
                    {post.promptCode}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(post.promptCode!)}
                    className="px-3 py-1.5 rounded-lg bg-[#F4F4F4] hover:bg-[#212121] hover:text-white text-[11px] font-mono font-semibold text-[#212121] shrink-0 inline-flex items-center gap-1 transition-colors"
                  >
                    {copiedText === post.promptCode ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>已复制</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>复制提示词</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Content Blocks */}
          <div className="space-y-5 text-[15.5px] leading-[1.8] text-[#212121]/85">
            {(canRead ? post.contentBlocks : post.contentBlocks.slice(0, 2)).map((block, idx) => {
              if (block.type === 'heading') {
                return (
                  <h2
                    key={idx}
                    className="text-[20px] sm:text-[22px] font-bold text-[#212121] pt-3 flex items-center gap-2.5"
                  >
                    <span className="w-2 h-6 rounded-full bg-[#FFFA64] border border-black/20 inline-block" />
                    <span>{block.text}</span>
                  </h2>
                );
              }
              if (block.type === 'quote') {
                return (
                  <blockquote
                    key={idx}
                    className="p-5 rounded-2xl bg-[#FFFA64]/60 border border-black/10 text-[#212121] font-semibold"
                  >
                    “{block.text}”
                  </blockquote>
                );
              }
              if (block.type === 'bullet_list') {
                return (
                  <ul
                    key={idx}
                    className="space-y-2.5 bg-[#F4F4F4] p-5 rounded-2xl border border-black/[0.06]"
                  >
                    {(block.items || []).map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="px-2 py-0.5 rounded-full bg-white border border-black/10 font-mono text-[11px] font-bold text-[#212121] mt-0.5">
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
                    className="bg-[#212121] text-white rounded-2xl p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] text-white/70 font-mono">
                        {block.text || 'PROMPT // 提示词与风格码'}
                      </span>
                      {block.code && (
                        <button
                          type="button"
                          onClick={() => handleCopy(block.code!)}
                          className="px-3 py-1 rounded-full bg-[#FFFA64] text-[#212121] text-[11px] font-mono font-bold inline-flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          {copiedText === block.code ? '已复制' : '一键复制'}
                        </button>
                      )}
                    </div>
                    <pre className="font-mono text-[12.5px] text-[#D1F48C] whitespace-pre-wrap break-words bg-white/10 p-3.5 rounded-xl">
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
                      className="w-full rounded-2xl border border-black/10"
                    />
                    {block.caption && (
                      <figcaption className="text-center text-[12px] text-[#555555] font-mono">
                        {block.caption}
                      </figcaption>
                    )}
                  </figure>
                );
              }
              return <p key={idx}>{block.text}</p>;
            })}
          </div>

          {!canRead && (
            <div className="relative -mt-16 pt-16 bg-gradient-to-b from-transparent via-white/90 to-white">
              <div className="rounded-[20px] border border-black/10 bg-[#F4F4F4] p-6 text-center space-y-3">
                <span className="inline-flex w-10 h-10 rounded-full bg-[#18181b] text-[#FFFA64] items-center justify-center">
                  <Lock className="w-4 h-4" />
                </span>
                <h3 className="text-[18px] font-black">余下内容需要「{tierInfo.label}」</h3>
                <p className="text-[13.5px] text-[#64646b]">
                  {session ? '开通对应会员后即可阅读全文，并获取随文提示词与风格码。' : '登录并开通会员后即可阅读全文。'}
                </p>
                <a href={session ? '#/pricing' : '#/login?next=/pricing'} onClick={onClose} className="ploy-btn-primary">
                  {session ? '查看会员方案' : '登录 / 注册'}
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Bar */}
        <div className="px-6 py-4 border-t border-black/[0.08] bg-[#F4F4F4] flex flex-wrap items-center justify-between gap-4">
          <span className="text-[13px] font-medium text-[#555555]">
            解锁全站课程、每日热点选题、高审美风格码与自研工具插件
          </span>
          <a
            href="#/solo-company"
            onClick={onClose}
            className="ploy-btn-primary !py-2.5 !px-5 !text-[13px]"
          >
            <span>查看 199 / 998 / 3999 三档会员</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
