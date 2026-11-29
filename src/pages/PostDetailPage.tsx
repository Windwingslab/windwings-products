import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArticlePost, SiteCmsDatabase, TIER_LABELS } from '../content/siteCmsData';
import { MemberUser, userHasTier } from '../services/store';
import {
  ApiError,
  apiGetPostStatus,
  apiGetPublicPost,
  apiRefreshPostMedia,
  apiSaveProgress,
  apiTrackPromptCopy,
  apiUnlockPost,
  isBackendOnline,
  LearningProgressItem,
  resolveApiUrl,
  resolveMediaUrl,
} from '../services/api';
import { navigate } from '../services/route';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ListChecks,
  Lock,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Video,
} from 'lucide-react';

interface PostDetailPageProps {
  postId: string;
  cms: SiteCmsDatabase;
  session: MemberUser | null;
  progressMap: Record<string, LearningProgressItem>;
  onProgressUpdate: (item: LearningProgressItem) => void;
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
      className="pointer-events-none select-none absolute inset-0 overflow-hidden z-20 opacity-[0.14] transition-transform duration-1000"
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

const AutoRefreshVideoPlayer: React.FC<{
  src: string;
  poster?: string;
  caption?: string;
  watermark?: string;
  initialTimeSec?: number;
  onSavePosition?: (sec: number) => void;
  onRequestRefresh?: () => Promise<string | null>;
}> = ({ src, poster, caption, watermark, initialTimeSec = 0, onSavePosition, onRequestRefresh }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [activeSrc, setActiveSrc] = useState(src);
  const [retried, setRetried] = useState(false);
  const lastSavedRef = useRef(0);
  const restoredRef = useRef(false);

  useEffect(() => {
    setActiveSrc(src);
    setRetried(false);
  }, [src]);

  useEffect(() => {
    restoredRef.current = false;
  }, [src]);

  const handleError = async () => {
    if (retried || !onRequestRefresh) return;
    setRetried(true);
    const curTime = videoRef.current?.currentTime || 0;
    const wasPlaying = Boolean(videoRef.current && !videoRef.current.paused);
    const fresh = await onRequestRefresh();
    if (fresh && videoRef.current) {
      setActiveSrc(fresh);
      setTimeout(() => {
        if (!videoRef.current) return;
        try {
          videoRef.current.currentTime = curTime;
          if (wasPlaying) void videoRef.current.play().catch(() => {});
        } catch {
          /* ignore */
        }
      }, 200);
    }
  };

  return (
    <figure className="space-y-2">
      <div
        className="relative rounded-2xl overflow-hidden bg-black border border-black/15 select-none"
        onContextMenu={(e) => e.preventDefault()}
      >
        <video
          ref={videoRef}
          src={resolveApiUrl(activeSrc)}
          poster={poster ? resolveMediaUrl(poster) : undefined}
          controls
          playsInline
          controlsList="nodownload"
          disablePictureInPicture
          onContextMenu={(e) => e.preventDefault()}
          onLoadedMetadata={() => {
            if (!restoredRef.current && videoRef.current && initialTimeSec > 5 && initialTimeSec < (videoRef.current.duration || 99999) - 8) {
              restoredRef.current = true;
              try {
                videoRef.current.currentTime = initialTimeSec;
              } catch {
                /* ignore */
              }
            }
          }}
          onTimeUpdate={() => {
            if (!onSavePosition || !videoRef.current) return;
            const sec = Math.floor(videoRef.current.currentTime);
            if (Math.abs(sec - lastSavedRef.current) >= 15) {
              lastSavedRef.current = sec;
              onSavePosition(sec);
            }
          }}
          onPause={() => {
            if (!onSavePosition || !videoRef.current) return;
            const sec = Math.floor(videoRef.current.currentTime);
            lastSavedRef.current = sec;
            onSavePosition(sec);
          }}
          onError={() => void handleError()}
          className="w-full max-h-[520px] bg-black"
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
};

export const PostDetailPage: React.FC<PostDetailPageProps> = ({ postId, cms, session, progressMap, onProgressUpdate }) => {
  const online = isBackendOnline();
  const cmsPost = useMemo(() => cms.posts.find((p) => p.id === postId) || null, [cms.posts, postId]);
  const [fetchedPost, setFetchedPost] = useState<ArticlePost | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [unlockedPost, setUnlockedPost] = useState<ArticlePost | null>(null);
  const [watermark, setWatermark] = useState('');
  const [ticketTtlSec, setTicketTtlSec] = useState(900);
  const [loading, setLoading] = useState(false);
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [savingDone, setSavingDone] = useState(false);

  const basePost = cmsPost || fetchedPost;

  // Fallback single-post fetch when accessed directly via shared link
  useEffect(() => {
    setFetchedPost(null);
    setNotFound(false);
    if (cmsPost || !online) return;
    let active = true;
    apiGetPublicPost(postId)
      .then((res) => {
        if (active) setFetchedPost(res.post);
      })
      .catch(() => {
        if (active) setNotFound(true);
      });
    return () => {
      active = false;
    };
  }, [postId, cmsPost, online]);

  // Protected unlock workflow
  useEffect(() => {
    setUnlockedPost(null);
    setWatermark('');
    setNeedsConfirm(false);
    setErrorMsg('');
    if (!basePost || basePost.accessTier === 'free') return;
    if (!online || !session || !userHasTier(session, basePost.accessTier)) return;

    let active = true;
    setLoading(true);
    apiGetPostStatus(basePost.id)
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
        const res = await apiUnlockPost(basePost.id, true);
        if (active) {
          setUnlockedPost(res.post);
          setWatermark(res.watermark || '');
          if (res.ticketExpiresInSec) setTicketTtlSec(res.ticketExpiresInSec);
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
  }, [basePost?.id, session?.id, session?.tier, online]);

  // Periodic silent media ticket refresh for long videos (at 70% of TTL)
  useEffect(() => {
    if (!online || !basePost) return;
    const active = unlockedPost || basePost;
    if (!active.videoUrl && !active.contentBlocks.some((b) => b.type === 'video')) return;
    if (basePost.accessTier !== 'free' && !unlockedPost) return;

    const refreshMs = Math.max(120_000, Math.floor(ticketTtlSec * 700));
    const timer = setInterval(() => {
      void apiRefreshPostMedia(basePost.id)
        .then((res) => {
          setUnlockedPost((prev) => {
            const cur = prev || basePost;
            return {
              ...cur,
              videoUrl: res.videoUrl || cur.videoUrl,
              videoTicketExpiresAt: res.videoTicketExpiresAt || cur.videoTicketExpiresAt,
              contentBlocks: res.contentBlocks || cur.contentBlocks,
            };
          });
        })
        .catch(() => {});
    }, refreshMs);
    return () => clearInterval(timer);
  }, [online, basePost?.id, unlockedPost?.id, ticketTtlSec]);

  // Series / sibling lesson navigation
  const siblingPosts = useMemo(() => {
    if (!basePost) return [];
    if (basePost.seriesId) {
      return cms.posts.filter((p) => p.seriesId === basePost.seriesId);
    }
    return cms.posts.filter((p) => p.category === basePost.category);
  }, [cms.posts, basePost]);

  const seriesMeta = useMemo(() => {
    if (!basePost?.seriesId) return null;
    return cms.courseSeries.find((s) => s.id === basePost.seriesId) || null;
  }, [cms.courseSeries, basePost?.seriesId]);

  const currentIndex = siblingPosts.findIndex((p) => p.id === basePost?.id);
  const prevPost = currentIndex > 0 ? siblingPosts[currentIndex - 1] : null;
  const nextPost = currentIndex >= 0 && currentIndex < siblingPosts.length - 1 ? siblingPosts[currentIndex + 1] : null;

  if (notFound) {
    return (
      <div className="pt-[150px] pb-20 px-4 text-center space-y-4">
        <h1 className="text-[28px] font-black">未找到该课程或文章</h1>
        <p className="text-[14px] text-[#64646b]">内容可能已下线或链接有误。</p>
        <a href="#/courses" className="ploy-btn-primary">返回课程专区</a>
      </div>
    );
  }

  if (!basePost) {
    return (
      <div className="pt-[160px] pb-20 px-4 text-center text-[#64646b] font-bold">
        正在加载内容…
      </div>
    );
  }

  const activePost = unlockedPost || basePost;
  const tierInfo = TIER_LABELS[basePost.accessTier];
  const isPaid = basePost.accessTier !== 'free';
  const canRead = !isPaid || (online ? Boolean(unlockedPost) : (!basePost.locked && userHasTier(session, basePost.accessTier)));
  const myProgress = progressMap[basePost.id];
  const isCompleted = Boolean(myProgress?.completed);

  const handleConfirmUnlock = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiUnlockPost(basePost.id, true);
      setUnlockedPost(res.post);
      setWatermark(res.watermark || '');
      if (res.ticketExpiresInSec) setTicketTtlSec(res.ticketExpiresInSec);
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
      void apiTrackPromptCopy(basePost.id).catch(() => {});
    }
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleShareLink = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/post/${encodeURIComponent(basePost.id)}`;
    navigator.clipboard?.writeText(shareUrl);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  };

  const handleToggleCompleted = async () => {
    if (!session || !online) return;
    setSavingDone(true);
    try {
      const nextDone = !isCompleted;
      const res = await apiSaveProgress({ postId: basePost.id, completed: nextDone });
      onProgressUpdate({
        postId: basePost.id,
        completed: res.completed,
        videoPositionSec: res.videoPositionSec,
        updatedAt: new Date().toISOString(),
      });
    } catch {
      /* ignore */
    } finally {
      setSavingDone(false);
    }
  };

  const handleSaveVideoPos = (sec: number) => {
    if (!session || !online) return;
    void apiSaveProgress({ postId: basePost.id, videoPositionSec: sec })
      .then((res) => {
        onProgressUpdate({
          postId: basePost.id,
          completed: res.completed,
          videoPositionSec: res.videoPositionSec,
          updatedAt: new Date().toISOString(),
        });
      })
      .catch(() => {});
  };

  const backHref = basePost.category === 'daily_topic' ? '#/solo-company' : '#/courses';
  const backLabel = basePost.category === 'daily_topic' ? '返回一人公司选题' : '返回课程专区';

  return (
    <div className="pt-[110px] sm:pt-[132px] pb-16 px-4 sm:px-6">
      <div className="max-w-[1240px] mx-auto space-y-5">
        {/* Top Breadcrumb & Share Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a href={backHref} className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#64646b] hover:text-[#18181b]">
            <ArrowLeft className="w-4 h-4" />
            {backLabel}
          </a>
          <div className="flex items-center gap-2">
            {session && online && canRead && (
              <button
                type="button"
                disabled={savingDone}
                onClick={() => void handleToggleCompleted()}
                className={`px-3.5 py-2 rounded-full text-[12.5px] font-bold inline-flex items-center gap-1.5 border transition-colors ${
                  isCompleted ? 'bg-[#D1F48C] border-[#7CB518]/40 text-[#273416]' : 'bg-white border-black/15 text-[#18181b] hover:bg-[#F4F4F4]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {isCompleted ? '已学完本讲' : '标记已学完'}
              </button>
            )}
            <button
              type="button"
              onClick={handleShareLink}
              className="px-3.5 py-2 rounded-full bg-white border border-black/15 hover:bg-[#FFFA64] text-[12.5px] font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              {shareCopied ? <Check className="w-3.5 h-3.5 text-[#3E7B0F]" /> : <Share2 className="w-3.5 h-3.5" />}
              {shareCopied ? '已复制直达链接' : '复制分享链接'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Article & Video Reader */}
          <article
            className={`lg:col-span-8 relative rounded-[28px] bg-white border border-black/[0.08] shadow-[0_20px_50px_-28px_rgba(20,22,28,0.16)] overflow-hidden p-6 sm:p-10 space-y-6 ${
              isPaid && canRead ? 'select-none' : ''
            }`}
            onContextMenu={(e) => {
              if (isPaid && canRead) e.preventDefault();
            }}
          >
            {isPaid && canRead && watermark && <WatermarkOverlay text={watermark} />}

            {/* Header */}
            <header className="relative z-10 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {seriesMeta && (
                  <span className="px-3 py-1 rounded-full bg-[#18181b] text-[#FFFA64] text-[11px] font-bold">
                    {seriesMeta.title}
                  </span>
                )}
                <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F4F4F4] border border-black/10">
                  {activePost.issueNumber}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-mono border ${tierInfo.colorClass}`}>
                  {tierInfo.label}
                </span>
                {isPaid && canRead && (
                  <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-[#18181b] text-[#D1F48C] inline-flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> 加密正版授权
                  </span>
                )}
              </div>

              <h1 className="text-[26px] sm:text-[36px] font-black tracking-[-0.03em] text-[#18181b] leading-[1.2]">
                {activePost.title}
              </h1>

              <p className="text-[15.5px] sm:text-[17px] text-[#64646b] leading-relaxed">{activePost.subtitle}</p>

              <div className="flex flex-wrap items-center gap-3 text-[12px] font-mono text-[#64646b] pt-1">
                <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {activePost.date}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> 预计学习 {activePost.readMinutes} 分钟</span>
                {(activePost.hasVideo || activePost.videoUrl) && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 text-[#18181b] font-bold"><Video className="w-3.5 h-3.5" /> 含高清加密视频</span>
                  </>
                )}
              </div>

              {activePost.coverImage && (
                <img
                  src={resolveMediaUrl(activePost.coverImage)}
                  alt={activePost.title}
                  className="w-full max-h-[380px] object-cover rounded-2xl border border-black/10"
                />
              )}
            </header>

            {/* Primary Video Player */}
            {canRead && activePost.videoUrl && (
              <div className="relative z-10">
                <AutoRefreshVideoPlayer
                  src={activePost.videoUrl}
                  poster={activePost.coverImage}
                  caption="课程主视频 · 服务端动态防盗链签名流（支持自动续签与进度续播）"
                  watermark={watermark}
                  initialTimeSec={myProgress?.videoPositionSec || 0}
                  onSavePosition={handleSaveVideoPos}
                  onRequestRefresh={async () => {
                    try {
                      const res = await apiRefreshPostMedia(basePost.id);
                      return res.videoUrl || null;
                    } catch {
                      return null;
                    }
                  }}
                />
              </div>
            )}

            {/* Style Ref & Prompt Box */}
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
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#18181b] text-white font-mono text-[11px] font-semibold"
                    >
                      {copiedText === activePost.styleRefCode ? <Check className="w-3.5 h-3.5 text-[#D1F48C]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedText === activePost.styleRefCode ? '已复制风格码' : `复制 ${activePost.styleRefCode}`}</span>
                    </button>
                  )}
                </div>
                {activePost.promptCode && (
                  <div className="bg-white border border-black/10 rounded-xl p-3.5 flex items-start justify-between gap-3">
                    <code className="font-mono text-[12px] text-[#18181b] leading-relaxed break-all">{activePost.promptCode}</code>
                    <button
                      type="button"
                      onClick={() => handleCopy(activePost.promptCode!)}
                      className="px-3 py-1.5 rounded-lg bg-[#F4F4F4] hover:bg-[#18181b] hover:text-white text-[11px] font-mono font-semibold shrink-0 inline-flex items-center gap-1"
                    >
                      {copiedText === activePost.promptCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedText === activePost.promptCode ? '已复制' : '复制'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Content Blocks */}
            <div className="relative z-10 space-y-5 text-[16px] leading-[1.85] text-[#18181b]/85">
              {activePost.contentBlocks.map((block, idx) => {
                if (block.type === 'heading') {
                  return (
                    <h2 key={idx} className="text-[21px] sm:text-[23px] font-black text-[#18181b] pt-3 flex items-center gap-2.5">
                      <span className="w-2 h-6 rounded-full bg-[#FFFA64] border border-black/20 inline-block shrink-0" />
                      <span>{block.text}</span>
                    </h2>
                  );
                }
                if (block.type === 'quote') {
                  return (
                    <blockquote key={idx} className="p-5 rounded-2xl bg-[#FFFA64]/60 border border-black/10 text-[#18181b] font-semibold">
                      “{block.text}”
                    </blockquote>
                  );
                }
                if (block.type === 'bullet_list') {
                  return (
                    <ul key={idx} className="space-y-2.5 bg-[#F4F4F4] p-5 rounded-2xl border border-black/[0.06]">
                      {(block.items || []).map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="px-2 py-0.5 rounded-full bg-white border border-black/10 font-mono text-[11px] font-bold mt-0.5 shrink-0">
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
                    <div key={idx} className="bg-[#18181b] text-white rounded-2xl p-5 space-y-2.5 select-text">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] text-white/70 font-mono">{block.text || 'PROMPT // 提示词与风格码'}</span>
                        {block.code && (
                          <button
                            type="button"
                            onClick={() => handleCopy(block.code!)}
                            className="px-3 py-1 rounded-full bg-[#FFFA64] text-[#18181b] text-[11px] font-mono font-bold inline-flex items-center gap-1"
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
                      {block.caption && <figcaption className="text-center text-[12px] text-[#64646b] font-mono">{block.caption}</figcaption>}
                    </figure>
                  );
                }
                if (block.type === 'video' && block.videoUrl) {
                  return (
                    <AutoRefreshVideoPlayer
                      key={idx}
                      src={block.videoUrl}
                      poster={block.posterUrl}
                      caption={block.caption}
                      watermark={watermark}
                      onRequestRefresh={async () => {
                        try {
                          const res = await apiRefreshPostMedia(basePost.id);
                          return res.contentBlocks?.[idx]?.videoUrl || null;
                        } catch {
                          return null;
                        }
                      }}
                    />
                  );
                }
                return <p key={idx}>{block.text}</p>;
              })}
            </div>

            {/* Secondary Consumption Confirmation Gate */}
            {needsConfirm && !canRead && (
              <div className="relative z-10 rounded-[22px] border-2 border-[#18181b] bg-[#FFFCC2] p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#18181b] text-[#FFFA64] flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5" />
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="text-[18px] font-black text-[#18181b]">首次解锁付费内容 · 确认数字权益交付</h3>
                    <p className="text-[13.5px] text-[#441F16] leading-relaxed">
                      您的会员订单当前处于<strong>「零消费保护期」</strong>（7 天内未使用可全额退款）。点击确认后系统将解密下发完整课程正文、提示词与高清视频，并写入交付存证——<strong>订单将转为「已消费」，依据《虚拟商品退款规则》不再支持无理由退款</strong>。
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button type="button" disabled={loading} onClick={() => void handleConfirmUnlock()} className="ploy-btn-primary !py-3 !px-6">
                    {loading ? '正在解密下发…' : '我已知晓，确认解锁学习'}
                  </button>
                  <a href="#/refund" className="ploy-btn-secondary !py-3 !px-5">查看退款规则</a>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="relative z-10 rounded-2xl bg-[#FFE3E3] border border-[#C0262D]/30 p-4 text-[13.5px] font-bold text-[#C0262D]">
                {errorMsg}
              </div>
            )}

            {/* Paywall Card */}
            {!canRead && !needsConfirm && (
              <div className="relative z-10 rounded-[20px] border border-black/10 bg-[#F4F4F4] p-7 text-center space-y-3">
                <span className="inline-flex w-11 h-11 rounded-full bg-[#18181b] text-[#FFFA64] items-center justify-center">
                  <Lock className="w-4 h-4" />
                </span>
                <h3 className="text-[19px] font-black">余下内容受服务端加密保护，需「{tierInfo.label}」解锁</h3>
                <p className="text-[13.5px] text-[#64646b] max-w-lg mx-auto">
                  {loading
                    ? '正在向安全服务端校验会员权限…'
                    : session
                    ? `开通「${tierInfo.label}」后即可解锁完整正文${activePost.hasVideo ? '、加密高清视频' : ''}${activePost.hasProtectedPrompt ? '与高审美提示词/风格码' : ''}。`
                    : '登录并开通对应会员（或使用兑换码）后，服务端实时解密下发完整内容。'}
                </p>
                <a href={session ? '#/pricing' : `#/login?next=/post/${encodeURIComponent(basePost.id)}`} className="ploy-btn-primary">
                  {session ? '查看会员方案 / 补差价升级' : '登录 / 注册解锁'}
                </a>
              </div>
            )}

            {/* Prev / Next Lesson Footer */}
            <div className="relative z-10 pt-6 border-t border-black/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-3">
              {prevPost ? (
                <button
                  type="button"
                  onClick={() => navigate(`/post/${encodeURIComponent(prevPost.id)}`)}
                  className="rounded-2xl bg-[#F4F4F4] hover:bg-[#FFFA64] p-4 text-left transition-colors"
                >
                  <div className="text-[11px] font-mono text-[#64646b] inline-flex items-center gap-1"><ArrowLeft className="w-3 h-3" /> 上一讲</div>
                  <div className="text-[14.5px] font-black truncate mt-0.5">{prevPost.title}</div>
                </button>
              ) : (
                <div />
              )}
              {nextPost && (
                <button
                  type="button"
                  onClick={() => navigate(`/post/${encodeURIComponent(nextPost.id)}`)}
                  className="rounded-2xl bg-[#18181b] text-white hover:opacity-90 p-4 text-right transition-opacity"
                >
                  <div className="text-[11px] font-mono text-[#FFFA64] inline-flex items-center gap-1 justify-end">下一讲 <ArrowRight className="w-3 h-3" /></div>
                  <div className="text-[14.5px] font-black truncate mt-0.5">{nextPost.title}</div>
                </button>
              )}
            </div>
          </article>

          {/* Right Sticky Series Syllabus Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-[104px] space-y-4">
            <div className="rounded-[24px] bg-white border border-black/[0.08] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/[0.07]">
                <div>
                  <div className="text-[11px] font-mono font-bold text-[#64646b] inline-flex items-center gap-1">
                    <ListChecks className="w-3.5 h-3.5" />
                    {seriesMeta ? seriesMeta.badge : '同栏目连载目录'}
                  </div>
                  <h3 className="text-[17px] font-black mt-0.5">{seriesMeta ? seriesMeta.title : '课程章节目录'}</h3>
                </div>
                <span className="font-mono text-[11.5px] font-bold px-2.5 py-1 rounded-full bg-[#F4F4F4]">
                  共 {siblingPosts.length} 讲
                </span>
              </div>

              <ul className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
                {siblingPosts.map((item, idx) => {
                  const active = item.id === basePost.id;
                  const done = Boolean(progressMap[item.id]?.completed);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => navigate(`/post/${encodeURIComponent(item.id)}`)}
                        className={`w-full rounded-xl px-3.5 py-3 text-left flex items-start gap-2.5 transition-all ${
                          active ? 'bg-[#18181b] text-white' : 'bg-[#F8F8F7] hover:bg-[#F0F0EE] text-[#18181b]'
                        }`}
                      >
                        <span className={`font-mono text-[11px] font-bold mt-0.5 shrink-0 ${active ? 'text-[#FFFA64]' : 'text-[#64646b]'}`}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-bold truncate">{item.title}</div>
                          <div className={`text-[11px] mt-0.5 flex items-center gap-2 ${active ? 'text-white/65' : 'text-[#64646b]'}`}>
                            <span>{item.accessTier === 'free' ? '免费试看' : TIER_LABELS[item.accessTier].label}</span>
                            {item.hasVideo && <span>· 视频</span>}
                          </div>
                        </div>
                        {done ? (
                          <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${active ? 'text-[#D1F48C]' : 'text-[#7CB518]'}`} />
                        ) : item.accessTier !== 'free' && !userHasTier(session, item.accessTier) ? (
                          <Lock className={`w-3.5 h-3.5 shrink-0 mt-1 ${active ? 'text-white/50' : 'text-[#64646b]/60'}`} />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="rounded-[24px] bg-[#18181b] text-white p-5 space-y-3">
              <div className="text-[12px] font-bold text-[#FFFA64]">体系学完 · 一站跑通一人公司</div>
              <p className="text-[13px] text-white/70 leading-relaxed">
                开通 3年全课通（¥698）解锁全站体系课、AI 高级图像课与每日更新实操课，支持有效期内补差价升级黑金 VIP。
              </p>
              <a href="#/pricing" className="ploy-btn-secondary w-full !py-2.5 !text-[13px]">
                查看会员方案 →
              </a>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
