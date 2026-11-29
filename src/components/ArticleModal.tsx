import React, { useEffect, useState } from 'react';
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
  ShieldAlert,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { MemberUser, userHasTier } from '../services/store';
import {
  ApiError,
  apiGetPostStatus,
  apiTrackPromptCopy,
  apiUnlockPost,
  isBackendOnline,
  resolveApiUrl,
  resolveMediaUrl,
} from '../services/api';

interface ArticleModalProps {
  post: ArticlePost | null;
  onClose: () => void;
  session: MemberUser | null;
  isAdminPreview?: boolean;
}

const WatermarkOverlay: React.FC<{ text: string }> = ({ text }) => {
  const [shift, setShift] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setShift((s) => (s + 1) % 3), 8000);
    return () => clearInterval(timer);
  }, []);
  if (!text) return null;
  const offsets = ['translate(0px, 0px)', 'translate(22px, 14px)', 'translate(-18px, 24px)'];
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden z-20 opacity-[0.16] transition-transform duration-1000"
      style={{ transform: offsets[shift] }}
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-12 p-8 -rotate-12 scale-125">
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={i} className="font-mono text-[11px] font-bold text-[#18181b] whitespace-nowrap drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
            {text}
          </span>
        ))}
      </div>
    </div>
  );
};

const ProtectedVideoPlayer: React.FC<{
  src: string;
  poster?: string;
  caption?: string;
  watermark?: string;
}> = ({ src, poster, caption, watermark }) => (
  <figure className="space-y-2">
    <div
      className="relative rounded-2xl overflow-hidden bg-black border border-black/15 select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      <video
        src={resolveApiUrl(src)}
        poster={poster}
        controls
        playsInline
        controlsList="nodownload noplaybackrate"
        disablePictureInPicture
        onContextMenu={(e) => e.preventDefault()}
        className="w-full max-h-[440px] bg-black"
      />
      {watermark && (
        <div className="pointer-events-none select-none absolute top-4 right-4 z-20 px-2.5 py-1 rounded-md bg-black/45 text-white/75 font-mono text-[10.5px]">
          {watermark}
        </div>
      )}
    </div>
    {caption && (
      <figcaption className="text-center text-[12px] text-[#555555] font-mono flex items-center justify-center gap-1.5">
        <Video className="w-3.5 h-3.5" />
        <span>{caption}</span>
      </figcaption>
    )}
  </figure>
);

export const ArticleModal: React.FC<ArticleModalProps> = ({ post, onClose, session, isAdminPreview = false }) => {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [unlockedPost, setUnlockedPost] = useState<ArticlePost | null>(null);
  const [watermark, setWatermark] = useState('');
  const [loading, setLoading] = useState(false);
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const online = isBackendOnline();

  useEffect(() => {
    setUnlockedPost(null);
    setWatermark('');
    setNeedsConfirm(false);
    setErrorMsg('');
    if (!post || isAdminPreview || post.accessTier === 'free') return;
    if (!online || !session || !userHasTier(session, post.accessTier)) return;

    let active = true;
    setLoading(true);
    apiGetPostStatus(post.id)
      .then(async (status) => {
        if (!active) return;
        if (!status.canRead) {
          setErrorMsg(status.message || '当前账号无权查看该内容');
          return;
        }
        if (status.needsConsumptionConfirm) {
          setNeedsConfirm(true);
          return;
        }
        const res = await apiUnlockPost(post.id, true);
        if (active) {
          setUnlockedPost(res.post);
          setWatermark(res.watermark || '');
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.code === 'CONSUMPTION_CONFIRM_REQUIRED') {
          setNeedsConfirm(true);
        } else {
          setErrorMsg(err instanceof Error ? err.message : '加载加密内容失败');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [post?.id, session?.id, session?.tier, online, isAdminPreview]);

  if (!post) return null;

  const activePost = unlockedPost || post;
  const tierInfo = TIER_LABELS[post.accessTier];
  const isPaid = post.accessTier !== 'free';
  const localCanRead = isAdminPreview || !isPaid || (online ? Boolean(unlockedPost) : (!post.locked && userHasTier(session, post.accessTier)));
  const canRead = localCanRead;

  const handleConfirmUnlock = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiUnlockPost(post.id, true);
      setUnlockedPost(res.post);
      setWatermark(res.watermark || '');
      setNeedsConfirm(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '解锁失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedText(text);
    if (online && isPaid && session) {
      void apiTrackPromptCopy(post.id).catch(() => {});
    }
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
              {activePost.issueNumber}
            </span>
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-mono border ${tierInfo.colorClass}`}>
              {tierInfo.label}
            </span>
            {isPaid && canRead && !isAdminPreview && (
              <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-[#18181b] text-[#D1F48C] inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> 加密正版授权
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white border border-black/15 flex items-center justify-center text-[#212121] hover:bg-[#212121] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Reader Body */}
        <div
          className={`relative p-6 sm:p-10 overflow-y-auto space-y-6 ${isPaid && canRead && !isAdminPreview ? 'select-none' : ''}`}
          onContextMenu={(e) => {
            if (isPaid && canRead && !isAdminPreview) e.preventDefault();
          }}
        >
          {isPaid && canRead && watermark && <WatermarkOverlay text={watermark} />}

          {/* Header Banner */}
          <div className="relative z-10 rounded-[20px] p-6 sm:p-8 bg-[#F4F4F4] border border-black/[0.07]">
            {activePost.coverImage && (
              <img
                src={resolveMediaUrl(activePost.coverImage)}
                alt={activePost.title}
                className="w-full max-h-64 object-cover rounded-xl mb-5 border border-black/10"
              />
            )}
            <div className="flex flex-wrap items-center gap-3 text-[12px] font-mono text-[#555555] mb-3">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {activePost.date}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                预计学习 {activePost.readMinutes} 分钟
              </span>
              {(activePost.hasVideo || activePost.videoUrl) && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-[#18181b] font-bold">
                    <Video className="w-3.5 h-3.5" /> 含高清加密视频
                  </span>
                </>
              )}
            </div>
            <h1 className="text-[24px] sm:text-[32px] font-bold tracking-[-0.03em] text-[#212121] leading-snug">
              {activePost.title}
            </h1>
            <p className="mt-3 text-[15px] sm:text-[16px] text-[#555555] leading-relaxed">
              {activePost.subtitle}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {activePost.tags.map((tag) => (
                <span key={tag} className="px-3 py-1 rounded-full text-[11px] font-semibold bg-white text-[#212121] border border-black/10">
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* 课程主视频播放器（仅授权后展示） */}
          {canRead && activePost.videoUrl && (
            <div className="relative z-10">
              <ProtectedVideoPlayer
                src={activePost.videoUrl}
                poster={activePost.coverImage}
                caption="课程主视频 · 5 分钟防盗链签名流媒体（禁止下载与传播）"
                watermark={watermark}
              />
            </div>
          )}

          {/* Style Reference & Prompt Copy Card */}
          {canRead && (activePost.styleRefCode || activePost.promptCode) && (
            <div className="relative z-10 rounded-[18px] p-5 bg-[#E7F1FF] border border-[#5B8DEF]/30 space-y-3 select-text">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#0A0D27] uppercase">
                  <Sparkles className="w-4 h-4 text-[#5B8DEF]" />
                  随文附赠 · 高审美提示词 & 风格码（点击一键复制）
                </span>
                {activePost.styleRefCode && (
                  <button
                    type="button"
                    onClick={() => handleCopy(activePost.styleRefCode!)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#212121] text-white font-mono text-[11px] font-semibold hover:scale-105 transition-transform"
                  >
                    {copiedText === activePost.styleRefCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#D1F48C]" />
                        <span>已复制风格码</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>复制 {activePost.styleRefCode}</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {activePost.promptCode && (
                <div className="bg-white border border-black/10 rounded-xl p-3.5 flex items-start justify-between gap-3">
                  <code className="font-mono text-[12px] text-[#212121] leading-relaxed break-all">
                    {activePost.promptCode}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(activePost.promptCode!)}
                    className="px-3 py-1.5 rounded-lg bg-[#F4F4F4] hover:bg-[#212121] hover:text-white text-[11px] font-mono font-semibold text-[#212121] shrink-0 inline-flex items-center gap-1 transition-colors"
                  >
                    {copiedText === activePost.promptCode ? (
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
          <div className="relative z-10 space-y-5 text-[15.5px] leading-[1.8] text-[#212121]/85">
            {activePost.contentBlocks.map((block, idx) => {
              if (block.type === 'heading') {
                return (
                  <h2 key={idx} className="text-[20px] sm:text-[22px] font-bold text-[#212121] pt-3 flex items-center gap-2.5">
                    <span className="w-2 h-6 rounded-full bg-[#FFFA64] border border-black/20 inline-block" />
                    <span>{block.text}</span>
                  </h2>
                );
              }
              if (block.type === 'quote') {
                return (
                  <blockquote key={idx} className="p-5 rounded-2xl bg-[#FFFA64]/60 border border-black/10 text-[#212121] font-semibold">
                    “{block.text}”
                  </blockquote>
                );
              }
              if (block.type === 'bullet_list') {
                return (
                  <ul key={idx} className="space-y-2.5 bg-[#F4F4F4] p-5 rounded-2xl border border-black/[0.06]">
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
                  <div key={idx} className="bg-[#212121] text-white rounded-2xl p-5 space-y-2.5 select-text">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] text-white/70 font-mono">{block.text || 'PROMPT // 提示词与风格码'}</span>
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
                    <img src={resolveMediaUrl(block.imageUrl)} alt={block.caption || activePost.title} className="w-full rounded-2xl border border-black/10" />
                    {block.caption && <figcaption className="text-center text-[12px] text-[#555555] font-mono">{block.caption}</figcaption>}
                  </figure>
                );
              }
              if (block.type === 'video' && block.videoUrl) {
                return (
                  <ProtectedVideoPlayer
                    key={idx}
                    src={block.videoUrl}
                    poster={block.posterUrl}
                    caption={block.caption}
                    watermark={watermark}
                  />
                );
              }
              return <p key={idx}>{block.text}</p>;
            })}
          </div>

          {/* 首次消费二次确认闸门（防白嫖核心交互） */}
          {needsConfirm && !canRead && (
            <div className="relative z-10 rounded-[22px] border-2 border-[#18181b] bg-[#FFFCC2] p-6 space-y-4">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-full bg-[#18181b] text-[#FFFA64] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-[18px] font-black text-[#18181b]">首次解锁付费内容 · 确认数字权益交付</h3>
                  <p className="text-[13.5px] text-[#441F16] leading-relaxed">
                    您的会员订单当前处于<strong>「零消费保护期」</strong>（7 天内未使用可全额退款）。点击下方确认按钮后，系统将解密下发完整课程正文、提示词与加密视频，并写入交付存证日志——<strong>订单将转为「已消费」，依据《虚拟商品退款规则》不再支持无理由退款</strong>。
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleConfirmUnlock()}
                  className="ploy-btn-primary !py-3 !px-6"
                >
                  {loading ? '正在解密下发…' : '我已知晓，确认解锁学习'}
                </button>
                <a href="#/refund" onClick={onClose} className="ploy-btn-secondary !py-3 !px-5">
                  查看退款规则
                </a>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="relative z-10 rounded-2xl bg-[#FFE3E3] border border-[#C0262D]/30 p-4 text-[13.5px] font-bold text-[#C0262D]">
              {errorMsg}
            </div>
          )}

          {/* 付费墙拦截卡片 */}
          {!canRead && !needsConfirm && (
            <div className="relative z-10 rounded-[20px] border border-black/10 bg-[#F4F4F4] p-6 text-center space-y-3">
              <span className="inline-flex w-10 h-10 rounded-full bg-[#18181b] text-[#FFFA64] items-center justify-center">
                <Lock className="w-4 h-4" />
              </span>
              <h3 className="text-[18px] font-black">
                余下内容受服务端加密保护，需「{tierInfo.label}」解锁
              </h3>
              <p className="text-[13.5px] text-[#64646b] max-w-lg mx-auto">
                {loading
                  ? '正在向安全服务端校验会员权限…'
                  : !online && session && userHasTier(session, post.accessTier)
                  ? '当前为静态预览站点，为防内容被破解扒取，付费正文与加密视频仅在阿里云/Cloudflare 后端服务在线时实时校验下发。'
                  : session
                  ? `开通「${tierInfo.label}」后即可解锁完整正文${activePost.hasVideo ? '、加密高清视频' : ''}${activePost.hasProtectedPrompt ? '与随文高审美提示词/风格码' : ''}。`
                  : '登录并开通对应会员后，服务端校验权限实时解密下发完整内容。'}
              </p>
              <a href={session ? '#/pricing' : '#/login?next=/pricing'} onClick={onClose} className="ploy-btn-primary">
                {session ? '查看会员方案' : '登录 / 注册解锁'}
              </a>
            </div>
          )}
        </div>

        {/* Bottom Bar */}
        <div className="px-6 py-4 border-t border-black/[0.08] bg-[#F4F4F4] flex flex-wrap items-center justify-between gap-4">
          <span className="text-[13px] font-medium text-[#555555]">
            所有付费内容均采用服务端鉴权 + 浮动水印防盗版保护
          </span>
          <a href="#/pricing" onClick={onClose} className="ploy-btn-primary !py-2.5 !px-5 !text-[13px]">
            <span>查看会员方案</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
