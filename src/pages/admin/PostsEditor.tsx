import React, { useEffect, useState } from 'react';
import {
  SiteCmsDatabase,
  ArticlePost,
  AccessTier,
  TIER_LABELS,
} from '../../content/siteCmsData';
import {
  apiAdminDeletePost,
  apiAdminListMedia,
  apiAdminSaveSite,
  apiAdminUpdatePost,
  apiAdminUploadMediaFile,
  isBackendOnline,
  MediaAssetItem,
  resolveApiUrl,
} from '../../services/api';
import { probeVideoDuration } from './MediaLibraryPanel';
import {
  Plus,
  Trash2,
  Eye,
  FileText,
  Heading,
  Quote,
  Terminal,
  List,
  Image as ImageIcon,
  Video,
  ArrowUp,
  ArrowDown,
  Lock,
  UploadCloud,
  Send,
  Save,
  FolderOpen,
  X,
} from 'lucide-react';

interface PostsEditorProps {
  cms: SiteCmsDatabase;
  onUpdateCms: (next: SiteCmsDatabase) => void;
  onSyncPublished?: (next: SiteCmsDatabase) => void;
  onPreviewPost: (post: ArticlePost) => void;
  focusPostId?: string;
  focusCategory?: 'daily_topic' | 'daily_course' | 'awakening_course' | 'membership';
}

/** Compress an uploaded image file into a clean data URL fallback for offline static mode */
export async function compressImageFile(file: File, maxWidth = 1200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('解析图片失败'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const PostsEditor: React.FC<PostsEditorProps> = ({
  cms,
  onUpdateCms,
  onSyncPublished,
  onPreviewPost,
  focusPostId,
  focusCategory,
}) => {
  const online = isBackendOnline();
  const [activeTab, setActiveTab] = useState<'daily_topic' | 'daily_course' | 'awakening_course' | 'membership'>(
    focusCategory || 'daily_topic'
  );

  const filteredPosts = cms.posts.filter((p) => (activeTab === 'membership' ? false : p.category === activeTab));
  const [selectedPostId, setSelectedPostId] = useState<string>(focusPostId || filteredPosts[0]?.id || cms.posts[0]?.id || '');

  useEffect(() => {
    if (focusCategory) setActiveTab(focusCategory);
    if (focusPostId) setSelectedPostId(focusPostId);
  }, [focusPostId, focusCategory]);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [savingPost, setSavingPost] = useState(false);

  // 媒体库弹窗选择器状态
  const [pickerState, setPickerState] = useState<{
    open: boolean;
    kind: 'video' | 'image';
    onPick: (asset: MediaAssetItem) => void;
  } | null>(null);
  const [pickerItems, setPickerItems] = useState<MediaAssetItem[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);

  const currentPost = cms.posts.find((p) => p.id === selectedPostId) || filteredPosts[0];

  const showMessage = (text: string, isError = false) => {
    setToast({ text, isError });
    setTimeout(() => setToast(null), 5000);
  };

  const openMediaPicker = async (kind: 'video' | 'image', onPick: (asset: MediaAssetItem) => void) => {
    if (!online) {
      showMessage('连接加密后端后可直接从云端媒体库点选已上传的视频和图片。', true);
      return;
    }
    setPickerState({ open: true, kind, onPick });
    setPickerLoading(true);
    try {
      const res = await apiAdminListMedia();
      setPickerItems((res.items || []).filter((i) => i.kind === kind && i.status === 'ready'));
    } catch (err) {
      showMessage(err instanceof Error ? err.message : '读取媒体库失败', true);
      setPickerState(null);
    } finally {
      setPickerLoading(false);
    }
  };

  const handleSwitchCategory = (cat: 'daily_topic' | 'daily_course' | 'awakening_course' | 'membership') => {
    setActiveTab(cat);
    if (cat !== 'membership') {
      const first = cms.posts.find((p) => p.category === cat);
      if (first) setSelectedPostId(first.id);
    }
  };

  const handleCreatePost = () => {
    const category = activeTab === 'membership' ? 'daily_topic' : activeTab;
    const today = new Date().toISOString().slice(0, 10);
    const count = cms.posts.filter((p) => p.category === category).length + 1;

    const categoryMeta = {
      daily_topic: {
        issuePrefix: `HOT TOPIC · ${today.slice(5).replace('-', '.')}`,
        defaultTitle: '【今日热门选题】输入今日热点视觉话题标题',
        defaultTag: '今日热点选题',
      },
      daily_course: {
        issuePrefix: `DAILY · ${today.slice(5).replace('-', '.')}`,
        defaultTitle: '【每日更新课】输入今日实操课标题',
        defaultTag: '每日更新课',
      },
      awakening_course: {
        issuePrefix: `MODULE 0${count} · 觉醒课`,
        defaultTitle: `《设计思维觉醒课》第 ${count} 讲：输入章节标题`,
        defaultTag: '设计思维觉醒课',
      },
    }[category];

    const newPost: ArticlePost = {
      id: `${category}-${Date.now().toString(36)}`,
      category,
      issueNumber: categoryMeta.issuePrefix,
      date: today,
      title: categoryMeta.defaultTitle,
      subtitle: '在这里填写一句话核心摘要或痛点钩子，吸引访客点开阅读。',
      tags: [categoryMeta.defaultTag, '高审美风格码'],
      accessTier: category === 'awakening_course' ? 'pro' : 'free',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #FF5900 100%)',
      promptCode: '',
      styleRefCode: '',
      readMinutes: 8,
      previewBlockCount: 1,
      status: 'draft',
      contentBlocks: [
        { type: 'heading', text: '一、核心拆解要点' },
        {
          type: 'paragraph',
          text: '在这里输入正文段落内容。可以使用上方工具栏随时插入小标题、金句、提示词复制框、图片或加密课程视频。',
        },
      ],
    };

    onUpdateCms({ ...cms, updatedAt: today, posts: [newPost, ...cms.posts] });
    setActiveTab(category);
    setSelectedPostId(newPost.id);
    showMessage('已新建草稿（访客暂不可见），写完点「发布上线本篇」即可 1 秒全网同步！');
  };

  const handleUpdateCurrentPost = (patch: Partial<ArticlePost>) => {
    if (!currentPost) return;
    const nextPosts = cms.posts.map((p) => (p.id === currentPost.id ? { ...p, ...patch } : p));
    onUpdateCms({ ...cms, updatedAt: new Date().toISOString().slice(0, 10), posts: nextPosts });
  };

  /** 单篇立即保存为草稿或直接发布上线（访客刷新 1 秒看到） */
  const handleSaveSinglePost = async (targetStatus: 'draft' | 'published') => {
    if (!currentPost) return;
    const updatedPost: ArticlePost = { ...currentPost, status: targetStatus };
    const nextPosts = cms.posts.map((p) => (p.id === currentPost.id ? updatedPost : p));
    const nextDb: SiteCmsDatabase = { ...cms, updatedAt: new Date().toISOString().slice(0, 10), posts: nextPosts };
    onUpdateCms(nextDb);

    if (!online) {
      showMessage(targetStatus === 'published' ? '已更新本地草稿。连接云端后端后点此按钮即可 1 秒全网发布！' : '已存为本地草稿。');
      return;
    }

    setSavingPost(true);
    try {
      const res = await apiAdminUpdatePost(updatedPost.id, updatedPost);
      const syncedPosts = nextPosts.map((p) => (p.id === updatedPost.id ? { ...updatedPost, ...res.post } : p));
      const syncedDb = { ...nextDb, posts: syncedPosts };
      onUpdateCms(syncedDb);
      if (onSyncPublished) onSyncPublished(syncedDb);
      showMessage(
        targetStatus === 'published'
          ? `✓ 《${updatedPost.title}》已实时发布上线！别人刷新网站 1 秒就能看到。`
          : `✓ 《${updatedPost.title}》已保存为云端草稿（访客不可见）。`
      );
    } catch (err) {
      showMessage(err instanceof Error ? err.message : '保存失败', true);
    } finally {
      setSavingPost(false);
    }
  };

  const handleSaveTiersDirect = async () => {
    if (!online) {
      showMessage('已修改本地草稿。连接云端后端后点击即可立即全网生效。');
      return;
    }
    setSavingPost(true);
    try {
      await apiAdminSaveSite({ membershipTiers: cms.membershipTiers });
      if (onSyncPublished) onSyncPublished(cms);
      showMessage('✓ 会员价格与活动划线价已实时更新上线！');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : '保存失败', true);
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeleteCurrentPost = async () => {
    if (!currentPost) return;
    if (!window.confirm(`确定要删除《${currentPost.title}》吗？`)) return;
    const deletedId = currentPost.id;
    const nextPosts = cms.posts.filter((p) => p.id !== deletedId);
    const nextDb = { ...cms, posts: nextPosts };
    onUpdateCms(nextDb);
    const remaining = nextPosts.filter((p) => p.category === currentPost.category);
    setSelectedPostId(remaining[0]?.id || nextPosts[0]?.id || '');

    if (online) {
      try {
        await apiAdminDeletePost(deletedId);
        if (onSyncPublished) onSyncPublished(nextDb);
        showMessage('✓ 已从云端数据库删除该篇内容。');
      } catch (err) {
        showMessage(err instanceof Error ? err.message : '删除失败', true);
      }
    } else {
      showMessage('已删除该篇内容。');
    }
  };

  const handleAddBlock = (type: ArticlePost['contentBlocks'][number]['type']) => {
    if (!currentPost) return;
    const newBlock: ArticlePost['contentBlocks'][number] =
      type === 'heading'
        ? { type: 'heading', text: '新章节小标题' }
        : type === 'quote'
        ? { type: 'quote', text: '在这里输入高亮金句或核心结论。' }
        : type === 'prompt_box'
        ? { type: 'prompt_box', text: '今日配套高审美提示词 / 风格码：', code: 'Cinematic dark visual, volumetric ember light --ar 16:9' }
        : type === 'bullet_list'
        ? { type: 'bullet_list', items: ['要点 1：输入具体执行步骤', '要点 2：输入具体执行步骤'] }
        : type === 'image'
        ? { type: 'image', imageUrl: '', caption: '配图说明（可上传本地图片或从媒体库选择）' }
        : type === 'video'
        ? { type: 'video', assetId: '', videoUrl: '', caption: '课程实操视频（加密防盗链播放）' }
        : { type: 'paragraph', text: '在这里输入正文内容...' };

    handleUpdateCurrentPost({ contentBlocks: [...currentPost.contentBlocks, newBlock] });
  };

  const handleUpdateBlock = (index: number, patch: Partial<ArticlePost['contentBlocks'][number]>) => {
    if (!currentPost) return;
    handleUpdateCurrentPost({ contentBlocks: currentPost.contentBlocks.map((b, i) => (i === index ? { ...b, ...patch } : b)) });
  };

  const handleMoveBlock = (index: number, direction: -1 | 1) => {
    if (!currentPost) return;
    const target = index + direction;
    if (target < 0 || target >= currentPost.contentBlocks.length) return;
    const nextBlocks = [...currentPost.contentBlocks];
    const [removed] = nextBlocks.splice(index, 1);
    nextBlocks.splice(target, 0, removed);
    handleUpdateCurrentPost({ contentBlocks: nextBlocks });
  };

  const handleRemoveBlock = (index: number) => {
    if (!currentPost) return;
    handleUpdateCurrentPost({ contentBlocks: currentPost.contentBlocks.filter((_, i) => i !== index) });
  };

  const uploadImageSmart = async (file: File): Promise<{ url: string; assetId?: string }> => {
    if (online) {
      const uploaded = await apiAdminUploadMediaFile(file, { kind: 'image', accessTier: 'free' });
      return { url: uploaded.publicUrl || uploaded.previewUrl, assetId: uploaded.assetId };
    }
    return { url: await compressImageFile(file) };
  };

  const uploadVideoForPost = async (file: File, targetBlockIndex?: number) => {
    if (!currentPost) return;
    if (!online) {
      const localUrl = URL.createObjectURL(file);
      const durationSec = await probeVideoDuration(file);
      if (targetBlockIndex !== undefined) handleUpdateBlock(targetBlockIndex, { videoUrl: localUrl, durationSec });
      else handleUpdateCurrentPost({ videoUrl: localUrl, videoDuration: durationSec, hasVideo: true });
      showMessage('当前为静态预览模式：已加载本地临时视频预览。正式上传加密视频请连接云端后端。', true);
      return;
    }

    setUploadPct(1);
    try {
      const durationSec = await probeVideoDuration(file);
      const uploaded = await apiAdminUploadMediaFile(
        file,
        { kind: 'video', accessTier: currentPost.accessTier, durationSec },
        (pct) => setUploadPct(pct)
      );
      if (targetBlockIndex !== undefined) {
        handleUpdateBlock(targetBlockIndex, { assetId: uploaded.assetId, videoUrl: uploaded.previewUrl, durationSec: uploaded.durationSec });
      } else {
        handleUpdateCurrentPost({
          videoAssetId: uploaded.assetId,
          videoUrl: uploaded.previewUrl,
          videoDuration: uploaded.durationSec,
          hasVideo: true,
        });
      }
      showMessage(`✓ 加密视频上传成功（${file.name}），别忘了点击右上角「发布上线本篇」同步给访客！`);
    } catch (err) {
      showMessage(err instanceof Error ? err.message : '视频上传失败', true);
    } finally {
      setUploadPct(null);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`p-4 rounded-xl border text-[13px] font-bold flex items-center justify-between ${
            toast.isError ? 'bg-[#FFFCC2] border-[#E9DC4A] text-[#441F16]' : 'bg-[#D1F48C] border-[#7CB518]/30 text-[#273416]'
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="text-xs opacity-70 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* —— LEFT COLUMN: Category & Post List —— */}
        <aside className="lg:col-span-3 surface-card rounded-[20px] p-4 space-y-4">
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] tracking-[0.12em] text-muted uppercase block px-1">1. 选择发布栏目</span>
            {[
              { id: 'daily_topic' as const, label: '🔥 今日热门选题灵感', count: cms.posts.filter((p) => p.category === 'daily_topic').length },
              { id: 'daily_course' as const, label: '📅 每日更新实操课', count: cms.posts.filter((p) => p.category === 'daily_course').length },
              { id: 'awakening_course' as const, label: '🧠 设计思维觉醒课', count: cms.posts.filter((p) => p.category === 'awakening_course').length },
              { id: 'membership' as const, label: '💎 会员价格与活动配置', count: cms.membershipTiers.length },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSwitchCategory(tab.id)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-left text-[13px] flex items-center justify-between transition-colors ${
                  activeTab === tab.id ? 'bg-[#18181b] text-white font-bold' : 'bg-[#F4F4F4] text-[#18181b]/80 hover:bg-[#EAEAEA]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] opacity-80">{tab.count}</span>
              </button>
            ))}
          </div>

          {activeTab !== 'membership' && (
            <>
              <div className="pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={handleCreatePost}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#FFFA64] border border-black/15 text-[#18181b] hover:bg-[#18181b] hover:text-white font-bold text-[13px] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>新建图文 / 视频课程</span>
                </button>
              </div>

              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                <span className="font-mono text-[10px] tracking-[0.12em] text-muted uppercase block px-1">
                  2. 内容列表 ({filteredPosts.length})
                </span>
                {filteredPosts.map((post) => {
                  const active = currentPost?.id === post.id;
                  const isDraft = post.status === 'draft';
                  return (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => setSelectedPostId(post.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all space-y-1 ${
                        active ? 'bg-[#FFFCC2] border-[#18181b] text-[#18181b]' : 'bg-[#F4F4F4] border-transparent text-[#64646b] hover:text-[#18181b]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="font-bold text-[#18181b]">{post.date}</span>
                        <div className="flex items-center gap-1">
                          {isDraft && <span className="px-1.5 py-0.5 rounded bg-black/10 text-[#18181b] font-bold">草稿</span>}
                          <span>{TIER_LABELS[post.accessTier].label}</span>
                        </div>
                      </div>
                      <p className="text-[13px] font-bold text-[#18181b] line-clamp-2 leading-snug">{post.title}</p>
                      {(post.hasVideo || post.videoAssetId || post.videoUrl) && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#5B8DEF]">
                          <Video className="w-3 h-3" /> 含加密视频
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </aside>

        {/* —— CENTER COLUMN: Editor —— */}
        <section className="lg:col-span-6 surface-card rounded-[20px] p-5 sm:p-7 space-y-6">
          {activeTab === 'membership' ? (
            <div className="space-y-6">
              <div className="border-b border-[var(--line)] pb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] text-[#5B8DEF] font-bold uppercase">
                    MEMBERSHIP PRICING & PROMO CONFIG // 随时做限时特惠
                  </span>
                  <h2 className="text-[20px] font-black text-[#18181b] mt-1">编辑三档会员价格、活动原价与权益</h2>
                </div>
                <button type="button" disabled={savingPost} onClick={() => void handleSaveTiersDirect()} className="ploy-btn-primary !py-2.5 !px-5 !text-[13px]">
                  <Send className="w-3.5 h-3.5" />
                  {savingPost ? '保存中…' : '立即上线新价格'}
                </button>
              </div>

              {cms.membershipTiers.map((tier, tIdx) => (
                <div key={tier.id} className="p-5 rounded-2xl bg-[#F4F4F4] border border-black/10 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#18181b] text-[#FFFA64]">
                      档位 0{tIdx + 1} · {tier.id}
                    </span>
                    <div className="flex items-baseline gap-2 font-mono">
                      {tier.originalPrice && <span className="text-[12px] line-through text-[#64646b]">¥{tier.originalPrice}</span>}
                      <span className="text-[15px] font-black text-[#18181b]">
                        ¥{tier.price} {tier.period}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1 text-[12px]">
                      <span className="text-[#64646b] font-bold">档位名称</span>
                      <input
                        type="text"
                        value={tier.name}
                        onChange={(e) => {
                          const nextTiers = cms.membershipTiers.map((t, i) => (i === tIdx ? { ...t, name: e.target.value } : t));
                          onUpdateCms({ ...cms, membershipTiers: nextTiers });
                        }}
                        className="w-full bg-white border border-black/15 rounded-lg px-3 py-2"
                      />
                    </label>
                    <label className="space-y-1 text-[12px]">
                      <span className="text-[#64646b] font-bold">活动角标</span>
                      <input
                        type="text"
                        value={tier.promoBadge || ''}
                        onChange={(e) => {
                          const nextTiers = cms.membershipTiers.map((t, i) => (i === tIdx ? { ...t, promoBadge: e.target.value } : t));
                          onUpdateCms({ ...cms, membershipTiers: nextTiers });
                        }}
                        className="w-full bg-white border border-black/15 rounded-lg px-3 py-2"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <label className="space-y-1 text-[12px]">
                      <span className="text-[#64646b] font-bold">现价 (元)</span>
                      <input
                        type="text"
                        value={tier.price}
                        onChange={(e) => {
                          const nextTiers = cms.membershipTiers.map((t, i) => (i === tIdx ? { ...t, price: e.target.value } : t));
                          onUpdateCms({ ...cms, membershipTiers: nextTiers });
                        }}
                        className="w-full bg-white border border-black/15 rounded-lg px-3 py-2 font-mono font-bold"
                      />
                    </label>
                    <label className="space-y-1 text-[12px]">
                      <span className="text-[#64646b] font-bold">划线原价</span>
                      <input
                        type="text"
                        value={tier.originalPrice || ''}
                        onChange={(e) => {
                          const nextTiers = cms.membershipTiers.map((t, i) => (i === tIdx ? { ...t, originalPrice: e.target.value } : t));
                          onUpdateCms({ ...cms, membershipTiers: nextTiers });
                        }}
                        placeholder="如 698"
                        className="w-full bg-white border border-black/15 rounded-lg px-3 py-2 font-mono"
                      />
                    </label>
                    <label className="space-y-1 text-[12px]">
                      <span className="text-[#64646b] font-bold">展示周期</span>
                      <input
                        type="text"
                        value={tier.period}
                        onChange={(e) => {
                          const nextTiers = cms.membershipTiers.map((t, i) => (i === tIdx ? { ...t, period: e.target.value } : t));
                          onUpdateCms({ ...cms, membershipTiers: nextTiers });
                        }}
                        className="w-full bg-white border border-black/15 rounded-lg px-3 py-2"
                      />
                    </label>
                    <label className="space-y-1 text-[12px]">
                      <span className="text-[#64646b] font-bold">到期逻辑</span>
                      <select
                        value={tier.billingType}
                        onChange={(e) => {
                          const nextTiers = cms.membershipTiers.map((t, i) =>
                            i === tIdx ? { ...t, billingType: e.target.value as 'yearly' | '3year' | 'lifetime' } : t
                          );
                          onUpdateCms({ ...cms, membershipTiers: nextTiers });
                        }}
                        className="w-full bg-white border border-black/15 rounded-lg px-2 py-2"
                      >
                        <option value="yearly">按年 (1年)</option>
                        <option value="3year">3年课程权限</option>
                        <option value="lifetime">永久有效</option>
                      </select>
                    </label>
                  </div>

                  <label className="block space-y-1 text-[12px]">
                    <span className="text-[#64646b] font-bold">权益列表（每行一条）</span>
                    <textarea
                      rows={4}
                      value={tier.highlights.join('\n')}
                      onChange={(e) => {
                        const nextTiers = cms.membershipTiers.map((t, i) =>
                          i === tIdx ? { ...t, highlights: e.target.value.split('\n').filter((line) => line.trim() !== '') } : t
                        );
                        onUpdateCms({ ...cms, membershipTiers: nextTiers });
                      }}
                      className="w-full bg-white border border-black/15 rounded-lg p-3 leading-relaxed"
                    />
                  </label>
                </div>
              ))}
            </div>
          ) : currentPost ? (
            <div className="space-y-5">
              {/* Top Bar with Single-Post Draft / Publish Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--line)]">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#18181b]" />
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${currentPost.status === 'draft' ? 'bg-[#FFE7C2] text-[#8A4B00]' : 'bg-[#D1F48C] text-[#273416]'}`}>
                    {currentPost.status === 'draft' ? '草稿（未公开）' : '已发布上线'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingPost}
                    onClick={() => void handleSaveSinglePost('draft')}
                    className="px-3 py-1.5 rounded-full bg-[#F4F4F4] border border-black/15 text-[#18181b] text-[12px] font-bold inline-flex items-center gap-1 hover:bg-[#EAEAEA]"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>存草稿</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingPost}
                    onClick={() => void handleSaveSinglePost('published')}
                    className="px-3.5 py-1.5 rounded-full bg-[#18181b] text-[#FFFA64] text-[12px] font-black inline-flex items-center gap-1.5 hover:scale-[1.02] transition-transform disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{savingPost ? '同步中…' : '发布上线本篇'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPreviewPost(currentPost)}
                    className="px-3 py-1.5 rounded-full bg-white border border-black/15 text-[#18181b] text-[12px] font-bold inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>预览</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteCurrentPost()}
                    className="p-1.5 rounded-full bg-[#F4F4F4] text-[#64646b] hover:text-[#C0262D]"
                    title="删除本篇内容"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Meta Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[12px]">
                <label className="space-y-1">
                  <span className="text-[#64646b] font-bold">期数编号</span>
                  <input
                    type="text"
                    value={currentPost.issueNumber}
                    onChange={(e) => handleUpdateCurrentPost({ issueNumber: e.target.value })}
                    className="w-full bg-[#F4F4F4] border border-black/15 rounded-lg px-3 py-2 font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#64646b] font-bold">发布日期</span>
                  <input
                    type="date"
                    value={currentPost.date}
                    onChange={(e) => handleUpdateCurrentPost({ date: e.target.value })}
                    className="w-full bg-[#F4F4F4] border border-black/15 rounded-lg px-3 py-2 font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#64646b] font-bold">会员解密等级</span>
                  <select
                    value={currentPost.accessTier}
                    onChange={(e) => handleUpdateCurrentPost({ accessTier: e.target.value as AccessTier })}
                    className="w-full bg-[#F4F4F4] border border-black/15 rounded-lg px-3 py-2 font-bold"
                  >
                    <option value="free">免费公开钩子</option>
                    <option value="starter">年费会员（¥268）解锁</option>
                    <option value="pro">3年全课通（¥698）解锁</option>
                    <option value="vip">黑金 VIP（¥3980）专享</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[#64646b] font-bold">未付费试看段数</span>
                  <select
                    value={currentPost.previewBlockCount ?? 1}
                    onChange={(e) => handleUpdateCurrentPost({ previewBlockCount: Number(e.target.value) })}
                    className="w-full bg-[#F4F4F4] border border-black/15 rounded-lg px-3 py-2 font-mono"
                  >
                    <option value={0}>0 段（全锁定）</option>
                    <option value={1}>1 段（推荐）</option>
                    <option value={2}>2 段试读</option>
                  </select>
                </label>
                {currentPost.category === 'awakening_course' && cms.courseSeries?.length > 0 && (
                  <label className="sm:col-span-2 lg:col-span-4 space-y-1">
                    <span className="text-[#64646b] font-bold">所属体系课专栏</span>
                    <select
                      value={currentPost.seriesId || cms.courseSeries[0]?.id || 'awakening'}
                      onChange={(e) => handleUpdateCurrentPost({ seriesId: e.target.value })}
                      className="w-full bg-[#F4F4F4] border border-black/15 rounded-lg px-3 py-2 font-bold"
                    >
                      {cms.courseSeries.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}（{s.badge}）
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              {currentPost.accessTier !== 'free' && (
                <div className="rounded-xl bg-[#E7F1FF] border border-[#5B8DEF]/30 px-4 py-2.5 text-[12px] text-[#0A0D27] flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0 text-[#5B8DEF]" />
                  <span>服务端强加密已生效：非付费访客抓包与源码中最多只能看到前 {currentPost.previewBlockCount ?? 1} 段试读，其余正文、提示词与视频直链均不返回。</span>
                </div>
              )}

              {/* Title & Subtitle */}
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-[12px] font-bold text-[#64646b]">文章 / 课程主标题</span>
                  <input
                    type="text"
                    value={currentPost.title}
                    onChange={(e) => handleUpdateCurrentPost({ title: e.target.value })}
                    className="w-full bg-[#F4F4F4] border border-black/15 focus:border-[#18181b] rounded-xl px-4 py-3 text-[17px] font-bold focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[12px] font-bold text-[#64646b]">副标题 / 核心导语</span>
                  <textarea
                    rows={2}
                    value={currentPost.subtitle}
                    onChange={(e) => handleUpdateCurrentPost({ subtitle: e.target.value })}
                    className="w-full bg-[#F4F4F4] border border-black/15 focus:border-[#18181b] rounded-xl p-3 text-[13.5px] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
                  <label className="space-y-1">
                    <span className="text-[#64646b] font-bold">分类标签（逗号分隔）</span>
                    <input
                      type="text"
                      value={currentPost.tags.join(', ')}
                      onChange={(e) =>
                        handleUpdateCurrentPost({
                          tags: e.target.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
                        })
                      }
                      className="w-full bg-[#F4F4F4] border border-black/15 rounded-lg px-3 py-2"
                    />
                  </label>
                  <div className="space-y-1">
                    <span className="text-[#64646b] font-bold block">封面配图（直传对象存储或从媒体库点选）</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const uploaded = await uploadImageSmart(file);
                            handleUpdateCurrentPost({ coverImage: uploaded.url, coverAssetId: uploaded.assetId });
                            showMessage('✓ 封面图已上传（永久防裂图地址）！');
                          } catch (err) {
                            showMessage(String(err), true);
                          }
                        }}
                        className="text-[11px] max-w-[175px] file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#18181b] file:text-white file:font-bold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void openMediaPicker('image', (asset) =>
                            handleUpdateCurrentPost({ coverImage: asset.publicUrl || asset.previewUrl, coverAssetId: asset.id })
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#F4F4F4] border border-black/10 text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <FolderOpen className="w-3.5 h-3.5" /> 选图
                      </button>
                      {currentPost.coverImage && (
                        <button type="button" onClick={() => handleUpdateCurrentPost({ coverImage: undefined })} className="text-[11px] text-[#C0262D] font-bold">
                          清除
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* —— 课程主视频上传区 —— */}
              <div className="p-4 rounded-2xl bg-[#18181b] text-white space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#FFFA64] inline-flex items-center gap-1.5">
                    <Video className="w-4 h-4" />
                    课程主视频（直传 MP4 / WebM / MOV 或从媒体库点选）
                  </span>
                  {(currentPost.videoAssetId || currentPost.videoUrl) && (
                    <button
                      type="button"
                      onClick={() => handleUpdateCurrentPost({ videoAssetId: undefined, videoUrl: undefined, videoDuration: undefined, hasVideo: false })}
                      className="text-[11px] text-[#FFB8FC] hover:underline"
                    >
                      移除主视频
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="px-4 py-2 rounded-full bg-[#FFFA64] text-[#18181b] text-[12.5px] font-black cursor-pointer inline-flex items-center gap-1.5 hover:scale-[1.02] transition-transform">
                    <UploadCloud className="w-4 h-4" />
                    <span>{uploadPct !== null ? `上传中 ${uploadPct}%` : '上传新视频'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      className="hidden"
                      disabled={uploadPct !== null}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadVideoForPost(f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      void openMediaPicker('video', (asset) =>
                        handleUpdateCurrentPost({
                          videoAssetId: asset.id,
                          videoUrl: asset.previewUrl,
                          videoDuration: asset.durationSec,
                          hasVideo: true,
                        })
                      )
                    }
                    className="px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-[12px] font-bold inline-flex items-center gap-1.5"
                  >
                    <FolderOpen className="w-3.5 h-3.5" /> 从媒体库选择
                  </button>
                  {currentPost.videoAssetId && (
                    <span className="font-mono text-[11px] text-white/60">已绑定：{currentPost.videoAssetId}</span>
                  )}
                </div>

                {uploadPct !== null && (
                  <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                    <div className="h-full bg-[#D1F48C] transition-all" style={{ width: `${uploadPct}%` }} />
                  </div>
                )}

                {currentPost.videoUrl && (
                  <video src={resolveApiUrl(currentPost.videoUrl)} controls controlsList="nodownload" className="w-full max-h-56 rounded-xl bg-black border border-white/15" />
                )}
              </div>

              {/* Prompt & StyleRef Box */}
              <div className="p-4 rounded-xl bg-[#FFFCC2]/60 border border-black/10 space-y-3">
                <span className="font-mono text-[11px] font-bold text-[#441F16] uppercase block">
                  🎨 随文附赠：高审美提示词 & Midjourney 风格码（付费文章由服务端校验后下发）
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
                  <label className="space-y-1 sm:col-span-1">
                    <span className="text-[#64646b] font-bold">风格码 (--sref)</span>
                    <input
                      type="text"
                      value={currentPost.styleRefCode || ''}
                      onChange={(e) => handleUpdateCurrentPost({ styleRefCode: e.target.value })}
                      placeholder="--sref 5920184729"
                      className="w-full bg-white border border-black/15 rounded-lg px-3 py-2 font-mono"
                    />
                  </label>
                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-[#64646b] font-bold">完整高审美提示词</span>
                    <input
                      type="text"
                      value={currentPost.promptCode || ''}
                      onChange={(e) => handleUpdateCurrentPost({ promptCode: e.target.value })}
                      placeholder="Editorial dark visual..."
                      className="w-full bg-white border border-black/15 rounded-lg px-3 py-2 font-mono"
                    />
                  </label>
                </div>
              </div>

              {/* Content Blocks Toolbar */}
              <div className="space-y-3">
                <span className="font-mono text-[11px] font-bold text-[#5B8DEF] uppercase block">
                  正文图文与视频积木（点击添加，写完点顶部「发布上线本篇」）
                </span>

                <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-[#F4F4F4] border border-black/10">
                  {[
                    { type: 'heading' as const, label: '+ 小标题', Icon: Heading },
                    { type: 'paragraph' as const, label: '+ 正文段落', Icon: FileText },
                    { type: 'quote' as const, label: '+ 金句框', Icon: Quote },
                    { type: 'bullet_list' as const, label: '+ 步骤列表', Icon: List },
                    { type: 'prompt_box' as const, label: '+ 提示词卡', Icon: Terminal },
                    { type: 'image' as const, label: '+ 图片', Icon: ImageIcon },
                    { type: 'video' as const, label: '+ 加密视频', Icon: Video },
                  ].map(({ type, label, Icon }) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleAddBlock(type)}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#FFFA64] border border-black/10 text-[12px] font-bold text-[#18181b] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {currentPost.contentBlocks.map((block, bIdx) => (
                    <div key={bIdx} className="p-4 rounded-xl bg-[#F4F4F4] border border-black/10 space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#64646b]">
                        <span className="font-bold text-[#18181b] uppercase">
                          区块 #{bIdx + 1} · {block.type}
                          {currentPost.accessTier !== 'free' && bIdx < (currentPost.previewBlockCount ?? 1) && (
                            <span className="ml-2 px-2 py-0.5 rounded-full bg-[#D1F48C] text-[#273416] text-[10px]">免费试读区</span>
                          )}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => handleMoveBlock(bIdx, -1)} className="p-1 hover:text-[#18181b]" title="上移">
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => handleMoveBlock(bIdx, 1)} className="p-1 hover:text-[#18181b]" title="下移">
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => handleRemoveBlock(bIdx)} className="p-1 hover:text-[#C0262D]" title="删除">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {block.type === 'bullet_list' ? (
                        <textarea
                          rows={3}
                          value={(block.items || []).join('\n')}
                          onChange={(e) => handleUpdateBlock(bIdx, { items: e.target.value.split('\n') })}
                          placeholder="每行输入一个步骤或要点..."
                          className="w-full bg-white border border-black/15 rounded-lg p-2.5 text-[13px]"
                        />
                      ) : block.type === 'prompt_box' ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={block.text || ''}
                            onChange={(e) => handleUpdateBlock(bIdx, { text: e.target.value })}
                            placeholder="提示词卡说明标题"
                            className="w-full bg-white border border-black/15 rounded-lg px-3 py-1.5 text-[12px]"
                          />
                          <textarea
                            rows={2}
                            value={block.code || ''}
                            onChange={(e) => handleUpdateBlock(bIdx, { code: e.target.value })}
                            placeholder="输入提示词或风格码..."
                            className="w-full bg-white border border-black/15 rounded-lg p-2.5 text-[12px] font-mono"
                          />
                        </div>
                      ) : block.type === 'image' ? (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const uploaded = await uploadImageSmart(file);
                                handleUpdateBlock(bIdx, { imageUrl: uploaded.url, assetId: uploaded.assetId });
                              }}
                              className="text-[11px] file:mr-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:bg-[#18181b] file:text-white"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                void openMediaPicker('image', (asset) =>
                                  handleUpdateBlock(bIdx, { imageUrl: asset.publicUrl || asset.previewUrl, assetId: asset.id })
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-white border border-black/15 text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <FolderOpen className="w-3.5 h-3.5" /> 媒体库
                            </button>
                            <input
                              type="text"
                              value={block.imageUrl || ''}
                              onChange={(e) => handleUpdateBlock(bIdx, { imageUrl: e.target.value })}
                              placeholder="或粘贴图片 URL..."
                              className="flex-1 bg-white border border-black/15 rounded-lg px-3 py-1.5 text-[12px]"
                            />
                          </div>
                          {block.imageUrl && (
                            <img src={block.imageUrl.startsWith('/api/') ? resolveApiUrl(block.imageUrl) : block.imageUrl} alt="预览" className="max-h-40 rounded-lg border border-black/10" />
                          )}
                          <input
                            type="text"
                            value={block.caption || ''}
                            onChange={(e) => handleUpdateBlock(bIdx, { caption: e.target.value })}
                            placeholder="图注说明（可留空）"
                            className="w-full bg-white border border-black/15 rounded-lg px-3 py-1.5 text-[12px]"
                          />
                        </div>
                      ) : block.type === 'video' ? (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="px-3 py-1.5 rounded-lg bg-[#18181b] text-[#FFFA64] text-[12px] font-bold cursor-pointer inline-flex items-center gap-1.5">
                              <UploadCloud className="w-3.5 h-3.5" />
                              <span>上传段落视频</span>
                              <input
                                type="file"
                                accept="video/mp4,video/webm,video/quicktime"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void uploadVideoForPost(f, bIdx);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                void openMediaPicker('video', (asset) =>
                                  handleUpdateBlock(bIdx, { assetId: asset.id, videoUrl: asset.previewUrl, durationSec: asset.durationSec })
                                )
                              }
                              className="px-3 py-1.5 rounded-lg bg-white border border-black/15 text-[12px] font-bold inline-flex items-center gap-1"
                            >
                              <FolderOpen className="w-3.5 h-3.5" /> 从媒体库选
                            </button>
                            {block.assetId && <span className="font-mono text-[11px] text-[#64646b]">{block.assetId}</span>}
                          </div>
                          {block.videoUrl && <video src={resolveApiUrl(block.videoUrl)} controls controlsList="nodownload" className="w-full max-h-48 rounded-lg bg-black" />}
                          <input
                            type="text"
                            value={block.caption || ''}
                            onChange={(e) => handleUpdateBlock(bIdx, { caption: e.target.value })}
                            placeholder="视频章节标题 / 说明"
                            className="w-full bg-white border border-black/15 rounded-lg px-3 py-1.5 text-[12px]"
                          />
                        </div>
                      ) : (
                        <textarea
                          rows={block.type === 'heading' ? 1 : 3}
                          value={block.text || ''}
                          onChange={(e) => handleUpdateBlock(bIdx, { text: e.target.value })}
                          className={`w-full bg-white border border-black/15 rounded-lg p-2.5 ${block.type === 'heading' ? 'text-[15px] font-bold' : 'text-[13.5px]'}`}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* —— RIGHT COLUMN: Live Mobile Card Preview —— */}
        <aside className="lg:col-span-3 space-y-5">
          {currentPost && activeTab !== 'membership' && (
            <div className="surface-card rounded-[20px] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
                <span className="font-mono text-[10px] tracking-[0.12em] font-bold text-[#18181b] uppercase">手机卡片实时预览</span>
                <button type="button" onClick={() => onPreviewPost(currentPost)} className="text-[11px] font-bold text-[#5B8DEF] hover:underline">
                  点开正文 →
                </button>
              </div>

              <div onClick={() => onPreviewPost(currentPost)} className="rounded-xl overflow-hidden border border-black/10 bg-white cursor-pointer">
                <div className="relative aspect-[16/10] bg-[#18181b]">
                  {currentPost.coverImage && (
                    <img
                      src={currentPost.coverImage.startsWith('/api/') ? resolveApiUrl(currentPost.coverImage) : currentPost.coverImage}
                      alt={currentPost.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] border ${TIER_LABELS[currentPost.accessTier].colorClass}`}>
                    {TIER_LABELS[currentPost.accessTier].label}
                  </span>
                </div>
                <div className="p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono text-[#64646b]">
                    <span>{currentPost.issueNumber}</span>
                    <span>{currentPost.date}</span>
                  </div>
                  <h4 className="text-[14.5px] font-black text-[#18181b] leading-snug">{currentPost.title}</h4>
                  <p className="text-[12px] text-[#64646b] line-clamp-2">{currentPost.subtitle}</p>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* 媒体库一键选择弹窗 */}
      {pickerState?.open && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPickerState(null)}>
          <div className="w-full max-w-2xl bg-white rounded-[24px] p-6 shadow-2xl space-y-4 max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-black">从云端媒体库选择{pickerState.kind === 'video' ? '加密视频' : '图片'}</h3>
              <button type="button" onClick={() => setPickerState(null)} className="p-1.5 rounded-full hover:bg-[#F4F4F4]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-3">
              {pickerLoading && <div className="col-span-full py-10 text-center text-[#64646b]">正在读取云端媒体库…</div>}
              {!pickerLoading &&
                pickerItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      pickerState.onPick(item);
                      setPickerState(null);
                      showMessage(`已选中：${item.filename}`);
                    }}
                    className="rounded-xl border border-black/10 hover:border-[#18181b] overflow-hidden text-left bg-[#F4F4F4] transition-all"
                  >
                    <div className="aspect-[16/10] bg-[#18181b] flex items-center justify-center overflow-hidden">
                      {item.kind === 'image' ? (
                        <img src={resolveApiUrl(item.previewUrl)} alt={item.filename} className="w-full h-full object-cover" />
                      ) : (
                        <Video className="w-8 h-8 text-[#FFFA64]" />
                      )}
                    </div>
                    <div className="p-2.5">
                      <div className="text-[12px] font-bold truncate">{item.filename}</div>
                      <div className="text-[10.5px] font-mono text-[#64646b]">{item.createdAt.slice(0, 10)}</div>
                    </div>
                  </button>
                ))}
              {!pickerLoading && pickerItems.length === 0 && (
                <div className="col-span-full py-10 text-center text-[13px] text-[#64646b]">
                  媒体库还没有已上传的{pickerState.kind === 'video' ? '视频' : '图片'}，可直接使用左侧「上传」按钮直接上传。
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
