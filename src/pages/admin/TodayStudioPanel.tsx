import React, { useMemo, useState } from 'react';
import {
  AccessTier,
  ArticlePost,
  ContentBlock,
  SiteCmsDatabase,
  TIER_LABELS,
} from '../../content/siteCmsData';
import {
  apiAdminCreatePost,
  apiAdminDeletePost,
  apiAdminListMedia,
  apiAdminUpdatePost,
  apiAdminUploadMediaFile,
  isBackendOnline,
  MediaAssetItem,
  resolveApiUrl,
} from '../../services/api';
import { compressImageFile } from './PostsEditor';
import { probeVideoDuration } from './MediaLibraryPanel';
import {
  Rocket,
  Save,
  Flame,
  Calendar,
  Brain,
  Sparkles,
  Image as ImageIcon,
  Video,
  FolderOpen,
  ExternalLink,
  CheckCircle2,
  Eye,
  Edit3,
  Trash2,
  Send,
  Archive,
  Search,
  Lock,
  X,
  SlidersHorizontal,
  DollarSign,
} from 'lucide-react';

type PostCategory = 'daily_topic' | 'daily_course' | 'awakening_course';

interface TodayStudioPanelProps {
  cms: SiteCmsDatabase;
  onUpdateCms: (next: SiteCmsDatabase) => void;
  onSyncPublished: (next: SiteCmsDatabase) => void;
  onPreviewPost: (post: ArticlePost) => void;
  onEditInPostsEditor: (postId: string, category: PostCategory) => void;
  onJumpTab: (tab: 'site' | 'catalog' | 'media' | 'orders' | 'posts') => void;
  publicSiteUrl: string;
}

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function defaultIssueNumber(cat: PostCategory, today: string, existingCount: number): string {
  const mmdd = today.slice(5).replace('-', '.');
  if (cat === 'daily_topic') return `HOT TOPIC · ${mmdd}`;
  if (cat === 'daily_course') return `DAILY · ${mmdd}`;
  return `MODULE 0${existingCount + 1} · 觉醒课`;
}

function parseQuickBodyToBlocks(raw: string): ContentBlock[] {
  const trimmed = raw.trim();
  if (!trimmed) {
    return [{ type: 'paragraph', text: '正文内容持续更新中，点击右侧精修可添加图文与视频积木。' }];
  }
  const chunks = trimmed.split(/\n{2,}/).map((c) => c.trim()).filter(Boolean);
  const blocks: ContentBlock[] = [];

  for (const chunk of chunks) {
    const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 1 && lines[0].startsWith('#')) {
      blocks.push({ type: 'heading', text: lines[0].replace(/^#+\s*/, '') });
    } else if (lines.every((l) => l.startsWith('>'))) {
      blocks.push({ type: 'quote', text: lines.map((l) => l.replace(/^>\s*/, '')).join('\n') });
    } else if (lines.every((l) => /^[-•*]\s+/.test(l))) {
      blocks.push({
        type: 'bullet_list',
        items: lines.map((l) => l.replace(/^[-•*]\s+/, '')),
      });
    } else {
      // Allow single-line heading at top of chunk followed by body lines
      if (lines.length > 1 && lines[0].startsWith('#')) {
        blocks.push({ type: 'heading', text: lines[0].replace(/^#+\s*/, '') });
        const rest = lines.slice(1);
        if (rest.every((l) => /^[-•*]\s+/.test(l))) {
          blocks.push({ type: 'bullet_list', items: rest.map((l) => l.replace(/^[-•*]\s+/, '')) });
        } else {
          blocks.push({ type: 'paragraph', text: rest.join('\n') });
        }
      } else {
        blocks.push({ type: 'paragraph', text: lines.join('\n') });
      }
    }
  }
  return blocks;
}

const CAT_INFO: Record<PostCategory, { label: string; short: string; route: string; defaultTier: AccessTier; defaultTag: string }> = {
  daily_topic: {
    label: '今日热门选题灵感',
    short: '今日选题',
    route: '#/solo-company',
    defaultTier: 'free',
    defaultTag: '今日热点选题',
  },
  daily_course: {
    label: '每日更新实操课',
    short: '每日实操课',
    route: '#/courses',
    defaultTier: 'starter',
    defaultTag: '每日更新课',
  },
  awakening_course: {
    label: '设计思维觉醒课',
    short: '觉醒体系课',
    route: '#/courses',
    defaultTier: 'pro',
    defaultTag: '设计思维觉醒课',
  },
};

export const TodayStudioPanel: React.FC<TodayStudioPanelProps> = ({
  cms,
  onUpdateCms,
  onSyncPublished,
  onPreviewPost,
  onEditInPostsEditor,
  onJumpTab,
  publicSiteUrl,
}) => {
  const online = isBackendOnline();
  const today = useMemo(() => getLocalTodayIso(), []);

  // Composer state
  const [category, setCategory] = useState<PostCategory>('daily_topic');
  const [seriesId, setSeriesId] = useState<string>('');
  const [accessTier, setAccessTier] = useState<AccessTier>('free');
  const [issueNumber, setIssueNumber] = useState(() =>
    defaultIssueNumber('daily_topic', today, cms.posts.filter((p) => p.category === 'daily_topic').length)
  );
  const [date, setDate] = useState(today);
  const [previewBlockCount, setPreviewBlockCount] = useState(1);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [tagsText, setTagsText] = useState('今日热点选题, 风格码');
  const [bodyText, setBodyText] = useState('');
  const [styleRefCode, setStyleRefCode] = useState('');
  const [promptCode, setPromptCode] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [coverAssetId, setCoverAssetId] = useState('');
  const [videoAssetId, setVideoAssetId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoDuration, setVideoDuration] = useState(0);

  // Busy & feedback states
  const [submitting, setSubmitting] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ post: ArticlePost; isDraft: boolean } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Queue filter state
  const [queueFilter, setQueueFilter] = useState<'all' | 'today' | 'draft' | 'published'>('all');
  const [queueQuery, setQueueQuery] = useState('');

  // Cloud Media Picker modal
  const [picker, setPicker] = useState<{ open: boolean; kind: 'image' | 'video' } | null>(null);
  const [pickerItems, setPickerItems] = useState<MediaAssetItem[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);

  const stats = useMemo(() => {
    const publishedPosts = cms.posts.filter((p) => p.status !== 'draft');
    const draftPosts = cms.posts.filter((p) => p.status === 'draft');
    const todayPublished = publishedPosts.filter((p) => p.date === today);
    return {
      todayPublished: todayPublished.length,
      totalPublished: publishedPosts.length,
      drafts: draftPosts.length,
    };
  }, [cms.posts, today]);

  const queuePosts = useMemo(() => {
    const q = queueQuery.trim().toLowerCase();
    return [...cms.posts]
      .filter((p) => {
        if (queueFilter === 'today') return p.date === today;
        if (queueFilter === 'draft') return p.status === 'draft';
        if (queueFilter === 'published') return p.status !== 'draft';
        return true;
      })
      .filter((p) => {
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.issueNumber.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [cms.posts, queueFilter, queueQuery, today]);

  const selectPreset = (cat: PostCategory) => {
    setCategory(cat);
    const info = CAT_INFO[cat];
    setAccessTier(info.defaultTier);
    setSeriesId(cat === 'awakening_course' ? cms.courseSeries?.[0]?.id || 'awakening' : '');
    setIssueNumber(defaultIssueNumber(cat, date || today, cms.posts.filter((p) => p.category === cat).length));
    setTagsText(info.defaultTag);
    setErrorMsg('');
  };

  const openCloudPicker = async (kind: 'image' | 'video') => {
    if (!online) {
      setErrorMsg('当前未连接实时云端后端，请先确认顶部状态为「云端实时直连」。');
      return;
    }
    setPicker({ open: true, kind });
    setPickerLoading(true);
    try {
      const res = await apiAdminListMedia();
      setPickerItems((res.items || []).filter((i) => i.kind === kind && i.status === 'ready'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '读取云端媒体库失败');
      setPicker(null);
    } finally {
      setPickerLoading(false);
    }
  };

  const handleUploadCover = async (file: File) => {
    setErrorMsg('');
    try {
      if (online) {
        setUploadPct(1);
        const res = await apiAdminUploadMediaFile(file, { kind: 'image', accessTier: 'free' }, (p) => setUploadPct(p));
        setUploadPct(null);
        setCoverAssetId(res.assetId);
        setCoverImage(res.publicUrl || res.previewUrl);
      } else {
        const dataUrl = await compressImageFile(file, 1080);
        setCoverAssetId('');
        setCoverImage(dataUrl);
      }
    } catch (err) {
      setUploadPct(null);
      setErrorMsg(err instanceof Error ? err.message : '封面上传失败');
    }
  };

  const handleUploadVideo = async (file: File) => {
    setErrorMsg('');
    if (!online) {
      setErrorMsg('上传课程视频需要连接云端实时后端。');
      return;
    }
    try {
      setUploadPct(1);
      const durationSec = await probeVideoDuration(file);
      const res = await apiAdminUploadMediaFile(
        file,
        { kind: 'video', accessTier, durationSec },
        (p) => setUploadPct(p)
      );
      setUploadPct(null);
      setVideoAssetId(res.assetId);
      setVideoUrl(res.previewUrl);
      setVideoDuration(durationSec);
    } catch (err) {
      setUploadPct(null);
      setErrorMsg(err instanceof Error ? err.message : '视频上传失败（若文件大于 12MB，请先在 Cloudflare 控制台开启 R2 后通知绑定）');
    }
  };

  const handleSubmit = async (status: 'published' | 'draft') => {
    setErrorMsg('');
    if (!title.trim()) {
      setErrorMsg('请先填写标题再发布。');
      return;
    }

    const blocks = parseQuickBodyToBlocks(bodyText);
    if (promptCode.trim()) {
      blocks.push({
        type: 'prompt_box',
        code: styleRefCode.trim() ? `${promptCode.trim()} ${styleRefCode.trim()}` : promptCode.trim(),
        caption: '随文高审美提示词（由服务端权限校验后下发）',
      });
    }

    const tags = tagsText
      .split(/[,，]/)
      .map((t) => t.trim())
      .filter(Boolean);

    const newPost: ArticlePost = {
      id: `${category}-${Date.now().toString(36)}`,
      category,
      seriesId: category === 'awakening_course' ? seriesId || cms.courseSeries?.[0]?.id || 'awakening' : undefined,
      issueNumber: issueNumber.trim() || defaultIssueNumber(category, date, cms.posts.length),
      date: date || today,
      title: title.trim(),
      subtitle: subtitle.trim() || `${CAT_INFO[category].label} · ${date || today} 更新`,
      tags: tags.length ? tags : [CAT_INFO[category].defaultTag],
      accessTier,
      coverGradient: 'from-[#1C1D24] via-[#131419] to-[#0C0D12]',
      coverImage: coverImage || undefined,
      coverAssetId: coverAssetId || undefined,
      styleRefCode: styleRefCode.trim() || undefined,
      promptCode: promptCode.trim() || undefined,
      videoAssetId: videoAssetId || undefined,
      videoUrl: videoUrl || undefined,
      videoDuration: videoDuration || undefined,
      hasVideo: Boolean(videoAssetId || videoUrl),
      readMinutes: Math.max(2, Math.ceil(bodyText.length / 260)),
      previewBlockCount,
      status,
      contentBlocks: blocks,
    };

    setSubmitting(true);
    try {
      if (online) {
        await apiAdminCreatePost(newPost);
      }
      const nextCms: SiteCmsDatabase = {
        ...cms,
        updatedAt: today,
        posts: [newPost, ...cms.posts],
      };
      onUpdateCms(nextCms);
      if (online) onSyncPublished(nextCms);

      setReceipt({ post: newPost, isDraft: status === 'draft' });
      // Reset fields for the next piece of today's content
      setTitle('');
      setSubtitle('');
      setBodyText('');
      setStyleRefCode('');
      setPromptCode('');
      setCoverImage('');
      setCoverAssetId('');
      setVideoAssetId('');
      setVideoUrl('');
      setVideoDuration(0);
      setIssueNumber(defaultIssueNumber(category, date || today, nextCms.posts.filter((p) => p.category === category).length));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '部署失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (post: ArticlePost) => {
    const nextStatus: 'published' | 'draft' = post.status === 'draft' ? 'published' : 'draft';
    const updated: ArticlePost = { ...post, status: nextStatus };
    setTogglingId(post.id);
    try {
      if (online) await apiAdminUpdatePost(post.id, updated);
      const nextCms: SiteCmsDatabase = {
        ...cms,
        updatedAt: today,
        posts: cms.posts.map((p) => (p.id === post.id ? updated : p)),
      };
      onUpdateCms(nextCms);
      if (online) onSyncPublished(nextCms);
    } catch (err) {
      alert(err instanceof Error ? err.message : '切换状态失败');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeletePost = async (post: ArticlePost) => {
    if (!confirm(`确定删除《${post.title}》？删除后线上前台也会立即移除。`)) return;
    try {
      if (online) await apiAdminDeletePost(post.id);
      const nextCms: SiteCmsDatabase = {
        ...cms,
        posts: cms.posts.filter((p) => p.id !== post.id),
      };
      onUpdateCms(nextCms);
      if (online) onSyncPublished(nextCms);
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败');
    }
  };

  return (
    <div className="space-y-4">
      {/* Row 1: Today Live Pulse & 4 Quick Shortcuts */}
      <div className="rounded-[22px] bg-[#18181b] text-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-[#FFFA64] text-[11.5px] font-bold">
              <span className="w-2 h-2 rounded-full bg-[#9AE637] animate-pulse" />
              {today} · 实时部署台
            </div>
            <h1 className="text-[22px] sm:text-[26px] font-black tracking-tight mt-2">
              今天要更新什么？写完点一下，1 秒全网生效
            </h1>
            <p className="text-[13px] text-white/65 mt-1">
              直接写入云端加密数据库，访客刷新网页立即看到，无需重新打包或提交代码。
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-2xl bg-white/[0.07] border border-white/10 px-3.5 py-2.5 text-center min-w-[82px]">
              <div className="text-[20px] font-black text-[#FFFA64] tabular-nums">{stats.todayPublished}</div>
              <div className="text-[11px] text-white/65">今日已上线</div>
            </div>
            <div className="rounded-2xl bg-white/[0.07] border border-white/10 px-3.5 py-2.5 text-center min-w-[82px]">
              <div className="text-[20px] font-black text-[#D1F48C] tabular-nums">{stats.totalPublished}</div>
              <div className="text-[11px] text-white/65">全站已发布</div>
            </div>
            <div className="rounded-2xl bg-white/[0.07] border border-white/10 px-3.5 py-2.5 text-center min-w-[82px]">
              <div className="text-[20px] font-black text-white tabular-nums">{stats.drafts}</div>
              <div className="text-[11px] text-white/65">草稿箱</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mt-5">
          <button
            type="button"
            onClick={() => selectPreset('daily_topic')}
            className={`flex items-center gap-2.5 px-3.5 py-3 rounded-2xl text-left transition-all ${
              category === 'daily_topic'
                ? 'bg-[#FFFA64] text-[#18181b] font-black'
                : 'bg-white/[0.08] hover:bg-white/[0.14] text-white font-bold'
            }`}
          >
            <Flame className="w-4 h-4 shrink-0" />
            <div>
              <div className="text-[13px] leading-tight">发今日热门选题</div>
              <div className={`text-[11px] mt-0.5 ${category === 'daily_topic' ? 'text-[#18181b]/70' : 'text-white/55'}`}>
                默认免费钩子 · 引流拉新
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => selectPreset('daily_course')}
            className={`flex items-center gap-2.5 px-3.5 py-3 rounded-2xl text-left transition-all ${
              category === 'daily_course'
                ? 'bg-[#FFFA64] text-[#18181b] font-black'
                : 'bg-white/[0.08] hover:bg-white/[0.14] text-white font-bold'
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <div>
              <div className="text-[13px] leading-tight">发今日实操微课</div>
              <div className={`text-[11px] mt-0.5 ${category === 'daily_course' ? 'text-[#18181b]/70' : 'text-white/55'}`}>
                图文 / 提示词 / 加密视频
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => selectPreset('awakening_course')}
            className={`flex items-center gap-2.5 px-3.5 py-3 rounded-2xl text-left transition-all ${
              category === 'awakening_course'
                ? 'bg-[#FFFA64] text-[#18181b] font-black'
                : 'bg-white/[0.08] hover:bg-white/[0.14] text-white font-bold'
            }`}
          >
            <Brain className="w-4 h-4 shrink-0" />
            <div>
              <div className="text-[13px] leading-tight">发觉醒体系新章节</div>
              <div className={`text-[11px] mt-0.5 ${category === 'awakening_course' ? 'text-[#18181b]/70' : 'text-white/55'}`}>
                默认 ¥698 三年全课通解锁
              </div>
            </div>
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onJumpTab('site')}
              className="flex flex-col justify-center px-3 py-2.5 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] text-white text-left"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#FFFA64] mb-1" />
              <div className="text-[12px] font-bold leading-tight">改首页文案</div>
            </button>
            <button
              type="button"
              onClick={() => onJumpTab('catalog')}
              className="flex flex-col justify-center px-3 py-2.5 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] text-white text-left"
            >
              <DollarSign className="w-3.5 h-3.5 text-[#D1F48C] mb-1" />
              <div className="text-[12px] font-bold leading-tight">调会员活动价</div>
            </button>
          </div>
        </div>
      </div>

      {/* Live Deployment Receipt Banner */}
      {receipt && (
        <div className="rounded-[18px] bg-[#D1F48C] border border-[#7CB518]/40 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[#273416]">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-[#4D7C0F]" />
            <div className="text-[13.5px] font-bold">
              {receipt.isDraft
                ? `已存入云端草稿箱：《${receipt.post.title}》（访客暂不可见，随时可一键上线）`
                : `已实时部署上线：《${receipt.post.title}》！访客刷新网站 1 秒内即可看到`}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!receipt.isDraft && (
              <a
                href={`${publicSiteUrl}${CAT_INFO[receipt.post.category as PostCategory]?.route || '#/'}`}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-1.5 rounded-full bg-[#18181b] text-[#FFFA64] text-[12px] font-black inline-flex items-center gap-1"
              >
                打开前台验收 <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onEditInPostsEditor(receipt.post.id, receipt.post.category as PostCategory)}
              className="px-3 py-1.5 rounded-full bg-white text-[#18181b] text-[12px] font-bold border border-black/10"
            >
              去积木编辑器精修
            </button>
            <button type="button" onClick={() => setReceipt(null)} className="p-1 text-[#273416]/70 hover:text-[#273416]">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Row 2: 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left: Quick Today Live Composer */}
        <section className="xl:col-span-7 rounded-[22px] bg-white border border-black/[0.08] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/[0.07]">
            <div>
              <h2 className="text-[17px] font-black flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#18181b]" />
                极速发布：{CAT_INFO[category].label}
              </h2>
              <p className="text-[12px] text-[#64646b] mt-0.5">
                适合每天快速发图文、风格码或视频课；需要多段复杂排版可发布后点「精修」。
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#F4F4F4] text-[11.5px] font-mono font-bold text-[#18181b]">
              {issueNumber}
            </span>
          </div>

          {/* Access Tier Pills */}
          <div className="space-y-1.5">
            <div className="text-[12px] font-bold text-[#64646b]">解锁门槛（服务端强加密防扒）</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {([
                ['free', '免费公开钩子', '所有人可见'],
                ['starter', '¥268 年费解锁', '年费及以上'],
                ['pro', '¥698 三年全课通', '3年课权及以上'],
                ['vip', '¥3980 黑金 VIP', '私域专享'],
              ] as const).map(([tier, label, sub]) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setAccessTier(tier)}
                  className={`px-3 py-2 rounded-xl border text-left transition-all ${
                    accessTier === tier
                      ? 'bg-[#18181b] text-white border-[#18181b]'
                      : 'bg-[#F8F8F7] text-[#18181b] border-black/10 hover:border-black/30'
                  }`}
                >
                  <div className="text-[12.5px] font-black">{label}</div>
                  <div className={`text-[10.5px] ${accessTier === tier ? 'text-[#FFFA64]' : 'text-[#64646b]'}`}>{sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Meta row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
            {category === 'awakening_course' && cms.courseSeries?.length > 0 && (
              <label className="sm:col-span-3 space-y-1">
                <span className="font-bold text-[#64646b]">归属体系课专栏（可在「档位·专栏·工具·收款码」增删专栏）</span>
                <select
                  value={seriesId || cms.courseSeries[0]?.id || 'awakening'}
                  onChange={(e) => setSeriesId(e.target.value)}
                  className="w-full bg-[#F6F6F4] border border-black/15 rounded-xl px-3 py-2 text-[12.5px] font-bold"
                >
                  {cms.courseSeries.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}（{s.badge}）
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="space-y-1">
              <span className="font-bold text-[#64646b]">期数编号</span>
              <input
                type="text"
                value={issueNumber}
                onChange={(e) => setIssueNumber(e.target.value)}
                className="w-full bg-[#F6F6F4] border border-black/15 rounded-xl px-3 py-2 font-mono text-[12.5px]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#64646b]">发布日期</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-[#F6F6F4] border border-black/15 rounded-xl px-3 py-2 font-mono text-[12.5px]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#64646b]">未付费试看段数</span>
              <select
                value={previewBlockCount}
                onChange={(e) => setPreviewBlockCount(Number(e.target.value))}
                className="w-full bg-[#F6F6F4] border border-black/15 rounded-xl px-3 py-2 text-[12.5px] font-bold"
              >
                <option value={0}>0 段（完全锁定）</option>
                <option value={1}>1 段试读（推荐）</option>
                <option value={2}>2 段试读</option>
              </select>
            </label>
          </div>

          {/* Title & Subtitle */}
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-[12px] font-bold text-[#64646b]">标题 *</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  category === 'daily_topic'
                    ? '例如：2026 演唱会视觉拆解：为什么甲方愿为这套粒子开场付 8 万？'
                    : category === 'daily_course'
                      ? '例如：用 Midjourney --sref 3 分钟统一整套商单光影质感'
                      : '例如：《设计思维觉醒课》第 5 讲：把 AI 工作流打包成可报价产品'
                }
                className="w-full bg-[#F6F6F4] border border-black/15 rounded-xl px-3.5 py-2.5 text-[15px] font-black outline-none focus:border-[#18181b] focus:bg-white"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="sm:col-span-2 block space-y-1">
                <span className="text-[12px] font-bold text-[#64646b]">一句话核心摘要 / 钩子</span>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="展示在列表卡片上，一句话让人想点开"
                  className="w-full bg-[#F6F6F4] border border-black/15 rounded-xl px-3.5 py-2 text-[13px] outline-none focus:border-[#18181b] focus:bg-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-bold text-[#64646b]">标签（逗号分隔）</span>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="w-full bg-[#F6F6F4] border border-black/15 rounded-xl px-3 py-2 text-[12.5px]"
                />
              </label>
            </div>
          </div>

          {/* Quick Body Composer */}
          <label className="block space-y-1">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-bold text-[#64646b]">正文内容（支持空行自动分段）</span>
              <span className="text-[11px] text-[#64646b]">`# 小标题` · `&gt; 金句` · `- 列表`</span>
            </div>
            <textarea
              rows={7}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder={`# 今日核心拆解\n直接把你今天要发的干货、方法论或选题脚本粘贴在这里。\n\n> 审美不是天赋，是可复用的参考系和参数标准。\n\n- 第一步：先锁定商业场景与光影主轴\n- 第二步：用风格码保证 10 张图一致输出`}
              className="w-full bg-[#F6F6F4] border border-black/15 rounded-xl p-3.5 text-[13.5px] leading-relaxed outline-none focus:border-[#18181b] focus:bg-white"
            />
          </label>

          {/* Media Upload Row (Cover + Video) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Cover Image */}
            <div className="rounded-2xl bg-[#F6F6F4] border border-black/10 p-3 space-y-2">
              <div className="flex items-center justify-between text-[12px] font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" /> 封面配图
                </span>
                {coverImage && (
                  <button type="button" onClick={() => setCoverImage('')} className="text-[11px] text-[#C0262D]">
                    移除
                  </button>
                )}
              </div>
              {coverImage ? (
                <img
                  src={resolveApiUrl(coverImage)}
                  alt="封面预览"
                  className="w-full h-24 object-cover rounded-xl border border-black/10"
                />
              ) : (
                <div className="flex items-center gap-2">
                  <label className="flex-1 text-center py-2 px-2.5 rounded-xl bg-white border border-black/15 text-[12px] font-bold cursor-pointer hover:bg-[#EAEAEA]">
                    上传图片
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadCover(f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void openCloudPicker('image')}
                    className="py-2 px-2.5 rounded-xl bg-white border border-black/15 text-[12px] font-bold inline-flex items-center gap-1 hover:bg-[#EAEAEA]"
                  >
                    <FolderOpen className="w-3.5 h-3.5" /> 媒体库
                  </button>
                </div>
              )}
            </div>

            {/* Course Video */}
            <div className="rounded-2xl bg-[#18181b] text-white p-3 space-y-2">
              <div className="flex items-center justify-between text-[12px] font-bold">
                <span className="inline-flex items-center gap-1.5 text-[#FFFA64]">
                  <Video className="w-3.5 h-3.5" /> 加密课程视频（可选）
                </span>
                {(videoAssetId || videoUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      setVideoAssetId('');
                      setVideoUrl('');
                      setVideoDuration(0);
                    }}
                    className="text-[11px] text-[#FFB8FC]"
                  >
                    移除
                  </button>
                )}
              </div>
              {videoAssetId || videoUrl ? (
                <div className="rounded-xl bg-white/10 px-3 py-2 text-[11.5px] flex items-center justify-between">
                  <span className="truncate font-mono text-[#D1F48C]">已绑定：{videoAssetId || '外部视频'}</span>
                  {videoDuration > 0 && <span className="shrink-0 ml-2 text-white/70">{Math.ceil(videoDuration / 60)} 分钟</span>}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <label className="flex-1 text-center py-2 px-2.5 rounded-xl bg-[#FFFA64] text-[#18181b] text-[12px] font-black cursor-pointer hover:opacity-90">
                    上传视频
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadVideo(f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void openCloudPicker('video')}
                    className="py-2 px-2.5 rounded-xl bg-white/15 text-white text-[12px] font-bold inline-flex items-center gap-1 hover:bg-white/25"
                  >
                    <FolderOpen className="w-3.5 h-3.5" /> 媒体库
                  </button>
                </div>
              )}
            </div>
          </div>

          {uploadPct !== null && (
            <div className="rounded-xl bg-[#18181b] text-white px-4 py-2.5 space-y-1.5">
              <div className="flex justify-between text-[12px] font-bold">
                <span>正在上传到加密云端存储…</span>
                <span className="font-mono text-[#FFFA64]">{uploadPct}%</span>
              </div>
              <div className="h-1.5 bg-white/15 rounded-full overflow-hidden">
                <div className="h-full bg-[#FFFA64] transition-all" style={{ width: `${uploadPct}%` }} />
              </div>
            </div>
          )}

          {/* Optional Style Code & Prompt */}
          <div className="rounded-2xl bg-[#FFFDF0] border border-[#E5D36A]/50 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[11.5px] font-bold text-[#6E5900]">
              <span>随文附赠：Midjourney 风格码 & 提示词（可选）</span>
              {accessTier !== 'free' && (
                <span className="inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" /> 仅付费会员可见
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={styleRefCode}
                onChange={(e) => setStyleRefCode(e.target.value)}
                placeholder="--sref 5920184729"
                className="bg-white border border-black/15 rounded-xl px-3 py-2 font-mono text-[12px]"
              />
              <input
                type="text"
                value={promptCode}
                onChange={(e) => setPromptCode(e.target.value)}
                placeholder="输入完整高审美 Prompt（访客解锁后可一键复制）"
                className="sm:col-span-2 bg-white border border-black/15 rounded-xl px-3 py-2 font-mono text-[12px]"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-[#FFE3E3] text-[#C0262D] px-3.5 py-2.5 text-[12.5px] font-bold">
              {errorMsg}
            </div>
          )}

          {/* Deploy Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit('draft')}
              className="px-4 py-3 rounded-full bg-[#F4F4F4] border border-black/15 text-[#18181b] text-[13px] font-bold inline-flex items-center gap-1.5 hover:bg-[#EAEAEA] disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              先存草稿（不公开）
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit('published')}
              className="flex-1 sm:flex-none px-6 py-3 rounded-full bg-[#18181b] text-[#FFFA64] text-[14px] font-black inline-flex items-center justify-center gap-2 hover:scale-[1.01] transition-transform shadow-lg disabled:opacity-50"
            >
              <Rocket className="w-4 h-4" />
              {submitting ? '正在实时部署到云端…' : '立即实时部署上线（1秒全网生效）'}
            </button>
          </div>
        </section>

        {/* Right: Live Content Queue & One-Click Online/Offline */}
        <aside className="xl:col-span-5 rounded-[22px] bg-white border border-black/[0.08] p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-black">线上内容与草稿队列</h2>
              <p className="text-[11.5px] text-[#64646b]">可随时一键上线草稿、撤回下线或进入精修</p>
            </div>
            <button
              type="button"
              onClick={() => onJumpTab('posts')}
              className="text-[12px] font-bold text-[#5B8DEF] hover:underline"
            >
              全部积木编辑 →
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              ['all', `全部 (${cms.posts.length})`],
              ['today', `今日 (${cms.posts.filter((p) => p.date === today).length})`],
              ['published', `已上线 (${stats.totalPublished})`],
              ['draft', `草稿 (${stats.drafts})`],
            ] as const).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setQueueFilter(k)}
                className={`px-3 py-1 rounded-full text-[11.5px] font-bold ${
                  queueFilter === k ? 'bg-[#18181b] text-white' : 'bg-[#F4F4F4] text-[#64646b] hover:text-[#18181b]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64646b]" />
            <input
              type="text"
              value={queueQuery}
              onChange={(e) => setQueueQuery(e.target.value)}
              placeholder="搜索标题、期数或标签…"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#F6F6F4] border border-black/10 text-[12.5px] outline-none focus:border-[#18181b]"
            />
          </div>

          <div className="space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
            {queuePosts.map((post) => {
              const isDraft = post.status === 'draft';
              const catMeta = CAT_INFO[post.category as PostCategory] || CAT_INFO.daily_topic;
              const tierMeta = TIER_LABELS[post.accessTier];
              const busy = togglingId === post.id;
              return (
                <div
                  key={post.id}
                  className={`rounded-2xl border p-3.5 space-y-2 transition-colors ${
                    isDraft ? 'bg-[#FFFDF5] border-[#E5B85C]/40' : 'bg-[#FBFBFA] border-black/[0.08]'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        isDraft ? 'bg-[#FFE7C2] text-[#8A4B00]' : 'bg-[#D1F48C] text-[#273416]'
                      }`}
                    >
                      {isDraft ? '草稿' : '已上线'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-black/[0.06] font-bold text-[#18181b]">{catMeta.short}</span>
                    <span className={`px-2 py-0.5 rounded-full border ${tierMeta.colorClass}`}>{tierMeta.label}</span>
                    {(post.videoAssetId || post.videoUrl || post.hasVideo) && (
                      <span className="px-2 py-0.5 rounded-full bg-[#18181b] text-[#FFFA64] font-bold">视频</span>
                    )}
                    <span className="ml-auto font-mono text-[#64646b]">{post.date}</span>
                  </div>

                  <div>
                    <div className="text-[13.5px] font-black text-[#18181b] line-clamp-1">{post.title}</div>
                    <div className="text-[11.5px] text-[#64646b] line-clamp-1 mt-0.5">{post.subtitle}</div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleStatus(post)}
                      className={`px-2.5 py-1 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1 ${
                        isDraft
                          ? 'bg-[#18181b] text-[#FFFA64]'
                          : 'bg-white border border-black/15 text-[#64646b] hover:text-[#18181b]'
                      }`}
                    >
                      {isDraft ? <Send className="w-3 h-3" /> : <Archive className="w-3 h-3" />}
                      {busy ? '同步中…' : isDraft ? '立即上线' : '撤回草稿'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditInPostsEditor(post.id, (post.category as PostCategory) || 'daily_topic')}
                      className="px-2.5 py-1 rounded-full bg-white border border-black/15 text-[#18181b] text-[11.5px] font-bold inline-flex items-center gap-1 hover:bg-[#F4F4F4]"
                    >
                      <Edit3 className="w-3 h-3" /> 精修
                    </button>

                    <button
                      type="button"
                      onClick={() => onPreviewPost(post)}
                      className="px-2.5 py-1 rounded-full bg-white border border-black/15 text-[#18181b] text-[11.5px] font-bold inline-flex items-center gap-1 hover:bg-[#F4F4F4]"
                    >
                      <Eye className="w-3 h-3" /> 预览
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDeletePost(post)}
                      className="ml-auto p-1.5 rounded-full text-[#64646b] hover:text-[#C0262D] hover:bg-[#FFE3E3]"
                      title="删除"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}

            {queuePosts.length === 0 && (
              <div className="text-center py-10 text-[13px] text-[#64646b]">
                {queueFilter === 'today' ? '今天还没有发布内容，直接在左侧写第一篇吧！' : '当前筛选下暂无内容。'}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Cloud Media Picker Modal */}
      {picker?.open && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-[24px] p-5 space-y-4 shadow-2xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-black">
                从云端媒体库选择{picker.kind === 'video' ? '课程视频' : '封面图片'}
              </h3>
              <button type="button" onClick={() => setPicker(null)} className="p-1.5 rounded-full hover:bg-[#F4F4F4]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2">
              {pickerLoading ? (
                <div className="py-12 text-center text-[13px] text-[#64646b]">正在读取云端媒体库…</div>
              ) : pickerItems.length === 0 ? (
                <div className="py-12 text-center text-[13px] text-[#64646b]">
                  媒体库暂无{picker.kind === 'video' ? '视频' : '图片'}，你可以直接点击「上传」按钮新增。
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {pickerItems.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => {
                        if (picker.kind === 'image') {
                          setCoverAssetId(asset.id);
                          setCoverImage(asset.publicUrl || asset.previewUrl);
                        } else {
                          setVideoAssetId(asset.id);
                          setVideoUrl(asset.previewUrl);
                          setVideoDuration(asset.durationSec || 0);
                        }
                        setPicker(null);
                      }}
                      className="flex items-center gap-3 p-3 rounded-2xl border border-black/10 hover:border-[#18181b] hover:bg-[#F8F8F7] text-left"
                    >
                      {asset.kind === 'image' ? (
                        <img
                          src={resolveApiUrl(asset.previewUrl)}
                          alt={asset.filename}
                          className="w-14 h-14 rounded-xl object-cover shrink-0 border border-black/10"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-[#18181b] text-[#FFFA64] flex items-center justify-center shrink-0">
                          <Video className="w-6 h-6" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold truncate">{asset.filename}</div>
                        <div className="text-[11px] font-mono text-[#64646b] mt-0.5">
                          {(asset.bytes / (1024 * 1024)).toFixed(2)} MB
                          {asset.durationSec ? ` · ${Math.ceil(asset.durationSec / 60)} 分钟` : ''}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
