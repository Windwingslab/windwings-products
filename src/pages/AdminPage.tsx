import React, { useState } from 'react';
import {
  SiteCmsDatabase,
  ArticlePost,
  AccessTier,
  TIER_LABELS,
} from '../content/siteCmsData';
import {
  Plus,
  Trash2,
  Save,
  Eye,
  UploadCloud,
  FileText,
  Heading,
  Quote,
  Terminal,
  List,
  Image as ImageIcon,
  CheckCircle2,
  RotateCcw,
  Download,
  Sparkles,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';

interface AdminPageProps {
  cms: SiteCmsDatabase;
  onUpdateCms: (next: SiteCmsDatabase) => void;
  onResetCms: () => void;
  onPreviewPost: (post: ArticlePost) => void;
}

const GITHUB_OWNER = 'Windwingslab';
const GITHUB_REPO = 'windwings-products';
const PAT_STORAGE_KEY = 'windwings_products_pat';

/** Compress an uploaded image file into a clean data URL so it can be embedded in posts */
async function compressImageFile(file: File, maxWidth = 1200): Promise<string> {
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

export const AdminPage: React.FC<AdminPageProps> = ({
  cms,
  onUpdateCms,
  onResetCms,
  onPreviewPost,
}) => {
  const [activeTab, setActiveTab] = useState<
    'daily_topic' | 'daily_course' | 'awakening_course' | 'membership'
  >('daily_topic');

  const filteredPosts = cms.posts.filter((p) =>
    activeTab === 'membership' ? false : p.category === activeTab
  );

  const [selectedPostId, setSelectedPostId] = useState<string>(
    filteredPosts[0]?.id || cms.posts[0]?.id || ''
  );

  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(
    null
  );
  const [pat, setPat] = useState<string>(
    () => sessionStorage.getItem(PAT_STORAGE_KEY) || ''
  );
  const [publishing, setPublishing] = useState<boolean>(false);

  const currentPost =
    cms.posts.find((p) => p.id === selectedPostId) || filteredPosts[0];

  const showMessage = (text: string, isError = false) => {
    setToast({ text, isError });
    setTimeout(() => setToast(null), 5000);
  };

  const handleSwitchCategory = (
    cat: 'daily_topic' | 'daily_course' | 'awakening_course' | 'membership'
  ) => {
    setActiveTab(cat);
    if (cat !== 'membership') {
      const first = cms.posts.find((p) => p.category === cat);
      if (first) setSelectedPostId(first.id);
    }
  };

  const handleCreatePost = () => {
    const category =
      activeTab === 'membership' ? 'daily_topic' : activeTab;
    const today = new Date().toISOString().slice(0, 10);
    const count = cms.posts.filter((p) => p.category === category).length + 1;

    const categoryMeta = {
      daily_topic: {
        issuePrefix: `HOT TOPIC // ${today.slice(5).replace('-', '.')} 今日选题`,
        defaultTitle: `【今日热门选题灵感】输入今日热点视觉话题标题`,
        defaultTag: '今日热点选题',
      },
      daily_course: {
        issuePrefix: `DAILY LESSON #0${40 + count}`,
        defaultTitle: `【每日更新课 ${today.slice(5).replace('-', '.')}】输入今日实操课标题`,
        defaultTag: '每日更新课',
      },
      awakening_course: {
        issuePrefix: `MODULE 0${count} // 觉醒课`,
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
      accessTier: category === 'awakening_course' ? 'tier998' : 'free',
      coverGradient: 'linear-gradient(135deg, #26110A 0%, #FF5900 100%)',
      promptCode:
        'Editorial dark minimalist visual, deep charcoal background (#171819), vibrant ember accent (#FF5900) --ar 16:9 --stylize 350',
      styleRefCode: '--sref 5920184729 --stylize 350',
      readMinutes: 8,
      contentBlocks: [
        {
          type: 'heading',
          text: '一、核心拆解要点',
        },
        {
          type: 'paragraph',
          text: '在这里输入正文段落内容。你可以使用上方工具栏随时插入小标题、高亮金句、提示词复制框或上传配图。',
        },
      ],
    };

    const nextDb: SiteCmsDatabase = {
      ...cms,
      updatedAt: today,
      posts: [newPost, ...cms.posts],
    };
    onUpdateCms(nextDb);
    setActiveTab(category);
    setSelectedPostId(newPost.id);
    showMessage('已新建图文草稿，右侧可实时编辑并预览！');
  };

  const handleUpdateCurrentPost = (patch: Partial<ArticlePost>) => {
    if (!currentPost) return;
    const nextPosts = cms.posts.map((p) =>
      p.id === currentPost.id ? { ...p, ...patch } : p
    );
    onUpdateCms({
      ...cms,
      updatedAt: new Date().toISOString().slice(0, 10),
      posts: nextPosts,
    });
  };

  const handleDeleteCurrentPost = () => {
    if (!currentPost) return;
    if (!window.confirm(`确定要删除《${currentPost.title}》吗？`)) return;
    const nextPosts = cms.posts.filter((p) => p.id !== currentPost.id);
    onUpdateCms({ ...cms, posts: nextPosts });
    const remaining = nextPosts.filter((p) => p.category === currentPost.category);
    setSelectedPostId(remaining[0]?.id || nextPosts[0]?.id || '');
    showMessage('已删除该篇图文。');
  };

  const handleAddBlock = (
    type: ArticlePost['contentBlocks'][number]['type']
  ) => {
    if (!currentPost) return;
    const newBlock: ArticlePost['contentBlocks'][number] =
      type === 'heading'
        ? { type: 'heading', text: '新章节小标题' }
        : type === 'quote'
        ? { type: 'quote', text: '在这里输入高亮金句或核心结论。' }
        : type === 'prompt_box'
        ? {
            type: 'prompt_box',
            text: '今日配套高审美提示词 / 风格码：',
            code: 'Cinematic dark visual, volumetric ember light --ar 16:9 --sref 3910482910',
          }
        : type === 'bullet_list'
        ? {
            type: 'bullet_list',
            items: ['要点 1：输入具体执行步骤', '要点 2：输入具体执行步骤'],
          }
        : type === 'image'
        ? {
            type: 'image',
            imageUrl: '',
            caption: '配图说明（可上传本地图片或粘贴图片链接）',
          }
        : { type: 'paragraph', text: '在这里输入正文内容...' };

    handleUpdateCurrentPost({
      contentBlocks: [...currentPost.contentBlocks, newBlock],
    });
  };

  const handleUpdateBlock = (
    index: number,
    patch: Partial<ArticlePost['contentBlocks'][number]>
  ) => {
    if (!currentPost) return;
    const nextBlocks = currentPost.contentBlocks.map((b, i) =>
      i === index ? { ...b, ...patch } : b
    );
    handleUpdateCurrentPost({ contentBlocks: nextBlocks });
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
    const nextBlocks = currentPost.contentBlocks.filter((_, i) => i !== index);
    handleUpdateCurrentPost({ contentBlocks: nextBlocks });
  };

  /** Publish cms-data.json directly to GitHub Pages (gh-pages branch) via GitHub REST API */
  const handlePublishToGitHub = async () => {
    const token = pat.trim();
    if (!token) {
      showMessage(
        '请先在右侧填入 GitHub Token（支持 Fine-grained PAT），或先点击「本地保存并生效」在本机预览。',
        true
      );
      return;
    }
    setPublishing(true);
    try {
      sessionStorage.setItem(PAT_STORAGE_KEY, token);
      const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/cms-data.json`;
      const headers: Record<string, string> = {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
      };

      // Check existing sha on gh-pages
      let existingSha: string | undefined;
      const getRes = await fetch(`${apiUrl}?ref=gh-pages`, {
        headers,
        cache: 'no-store',
      });
      if (getRes.ok) {
        const data = await getRes.json();
        existingSha = data.sha;
      }

      const jsonStr = JSON.stringify(cms, null, 2);
      const utf8Bytes = new TextEncoder().encode(jsonStr);
      let binary = '';
      for (let i = 0; i < utf8Bytes.length; i++) {
        binary += String.fromCharCode(utf8Bytes[i]);
      }
      const base64Content = btoa(binary);

      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `cms: update daily content (${cms.updatedAt})`,
          content: base64Content,
          branch: 'gh-pages',
          ...(existingSha ? { sha: existingSha } : {}),
        }),
      });

      if (!putRes.ok) {
        const errJson = await putRes.json().catch(() => ({}));
        throw new Error(
          errJson.message || `GitHub HTTP ${putRes.status}`
        );
      }

      showMessage(
        '🎉 已成功发布到 GitHub 线上仓库！约 30~60 秒后全网访客刷新即可看到最新图文。'
      );
    } catch (err) {
      showMessage(
        `发布失败：${
          err instanceof Error ? err.message : String(err)
        }（请确认 Token 勾选了 windwings-products 仓库的 Contents: Read and write 权限）`,
        true
      );
    } finally {
      setPublishing(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(cms, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `windwings-cms-${cms.updatedAt}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="shell-container pt-[116px] sm:pt-[132px] pb-20 space-y-6">
      {/* Top Studio Header */}
      <div className="ploy-section-island p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFFA64] text-[#212121] font-mono text-[11px] font-bold uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>WECHAT-STYLE CMS STUDIO // 个人风人院 · 公众号式图文管理后台</span>
          </div>
          <h1 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.03em] text-[#212121]">
            每日选题灵感 · 每日更新课 · 觉醒课 · 会员配置
          </h1>
          <p className="text-[13.5px] text-[#555555]">
            像发公众号一样简单：左侧选栏目、中间写图文传配图、右侧一键预览并同步至线上官网。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onUpdateCms(cms);
              showMessage('已保存至本地浏览器，前台所有页面已实时同步更新！');
            }}
            className="btn-brand px-4 py-2 text-[12px]"
          >
            <Save className="w-3.5 h-3.5" />
            <span>保存并更新前台</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="btn-outline px-3.5 py-2 text-[12px]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出备份</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (
                window.confirm('确定恢复为系统初始演示数据吗？你本地新增的草稿将被重置。')
              ) {
                onResetCms();
                showMessage('已恢复初始默认内容。');
              }
            }}
            className="btn-outline px-3.5 py-2 text-[12px] text-muted"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重置默认</span>
          </button>
        </div>
      </div>

      {/* Toast Message */}
      {toast && (
        <div
          className={`p-4 rounded-xl border text-[13px] flex items-center justify-between ${
            toast.isError
              ? 'bg-deep border-brand text-text'
              : 'bg-raise border-steel text-text'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs text-muted hover:text-text"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main 3-Column WeChat MP Style Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* —— LEFT COLUMN (3 cols): Category Switcher & Article List —— */}
        <aside className="lg:col-span-3 surface-card rounded-[20px] p-4 space-y-4">
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] tracking-[0.12em] text-muted uppercase block px-1">
              1. 选择发布栏目
            </span>
            {[
              {
                id: 'daily_topic' as const,
                label: '🔥 今日热门选题灵感',
                count: cms.posts.filter((p) => p.category === 'daily_topic')
                  .length,
              },
              {
                id: 'daily_course' as const,
                label: '📅 每日更新实操课',
                count: cms.posts.filter((p) => p.category === 'daily_course')
                  .length,
              },
              {
                id: 'awakening_course' as const,
                label: '🧠 设计思维觉醒课',
                count: cms.posts.filter(
                  (p) => p.category === 'awakening_course'
                ).length,
              },
              {
                id: 'membership' as const,
                label: '💎 三档会员价格与链接',
                count: cms.membershipTiers.length,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSwitchCategory(tab.id)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-left text-[13px] flex items-center justify-between transition-colors ${
                  activeTab === tab.id
                    ? 'bg-brand text-ink font-medium'
                    : 'bg-ink/70 text-text/85 hover:bg-ink'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] opacity-80">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {activeTab !== 'membership' && (
            <>
              <div className="pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={handleCreatePost}
                  className="w-full py-2.5 px-4 rounded-xl bg-brand/15 border border-brand/50 text-brand hover:bg-brand hover:text-ink font-medium text-[13px] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>新建今日图文 / 课程</span>
                </button>
              </div>

              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                <span className="font-mono text-[10px] tracking-[0.12em] text-muted uppercase block px-1">
                  2. 已发布 / 草稿列表 ({filteredPosts.length})
                </span>
                {filteredPosts.map((post) => {
                  const active = currentPost?.id === post.id;
                  return (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => setSelectedPostId(post.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all space-y-1 ${
                        active
                          ? 'bg-deep border-brand text-text'
                          : 'bg-ink/60 border-[var(--line)] text-muted hover:text-text'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-brand">{post.date}</span>
                        <span>{TIER_LABELS[post.accessTier].label}</span>
                      </div>
                      <p className="text-[13px] font-medium text-text line-clamp-2 leading-snug">
                        {post.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </aside>

        {/* —— CENTER COLUMN (6 cols): WeChat Official Account Style Rich Editor —— */}
        <section className="lg:col-span-6 surface-card rounded-[20px] p-5 sm:p-7 space-y-6">
          {activeTab === 'membership' ? (
            <div className="space-y-6">
              <div className="border-b border-[var(--line)] pb-4">
                <span className="font-mono text-[10px] text-brand uppercase">
                  MEMBERSHIP PRICING CONFIG // 三档会员售卖配置
                </span>
                <h2 className="text-[20px] font-medium text-text mt-1">
                  编辑 199 / 998 / 3999 三档会员价格、购买链接与权益
                </h2>
              </div>

              {cms.membershipTiers.map((tier, tIdx) => (
                <div
                  key={tier.id}
                  className="p-5 rounded-2xl bg-ink/80 border border-[var(--line-2)] space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-brand">
                      档位 0{tIdx + 1} · {tier.id}
                    </span>
                    <span className="font-mono text-[12px] text-steel">
                      ¥{tier.price} {tier.period}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1 text-[12px]">
                      <span className="text-muted">档位名称</span>
                      <input
                        type="text"
                        value={tier.name}
                        onChange={(e) => {
                          const nextTiers = cms.membershipTiers.map((t, i) =>
                            i === tIdx ? { ...t, name: e.target.value } : t
                          );
                          onUpdateCms({ ...cms, membershipTiers: nextTiers });
                        }}
                        className="w-full bg-raise border border-[var(--line-2)] rounded-lg px-3 py-2 text-text"
                      />
                    </label>

                    <label className="space-y-1 text-[12px]">
                      <span className="text-muted">价格数字 (元)</span>
                      <input
                        type="text"
                        value={tier.price}
                        onChange={(e) => {
                          const nextTiers = cms.membershipTiers.map((t, i) =>
                            i === tIdx ? { ...t, price: e.target.value } : t
                          );
                          onUpdateCms({ ...cms, membershipTiers: nextTiers });
                        }}
                        className="w-full bg-raise border border-[var(--line-2)] rounded-lg px-3 py-2 text-text font-mono"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1 text-[12px]">
                    <span className="text-muted">
                      购买跳转链接（填小鹅通/知识星球/收款链接；留 TODO 则点击弹出加微信窗口）
                    </span>
                    <input
                      type="text"
                      value={tier.purchaseUrl}
                      onChange={(e) => {
                        const nextTiers = cms.membershipTiers.map((t, i) =>
                          i === tIdx
                            ? { ...t, purchaseUrl: e.target.value }
                            : t
                        );
                        onUpdateCms({ ...cms, membershipTiers: nextTiers });
                      }}
                      placeholder="https://... 或 TODO"
                      className="w-full bg-raise border border-[var(--line-2)] rounded-lg px-3 py-2 text-steel font-mono"
                    />
                  </label>

                  <label className="block space-y-1 text-[12px]">
                    <span className="text-muted">
                      权益列表（每行一条核心权益）
                    </span>
                    <textarea
                      rows={4}
                      value={tier.highlights.join('\n')}
                      onChange={(e) => {
                        const nextTiers = cms.membershipTiers.map((t, i) =>
                          i === tIdx
                            ? {
                                ...t,
                                highlights: e.target.value
                                  .split('\n')
                                  .filter((line) => line.trim() !== ''),
                              }
                            : t
                        );
                        onUpdateCms({ ...cms, membershipTiers: nextTiers });
                      }}
                      className="w-full bg-raise border border-[var(--line-2)] rounded-lg p-3 text-text leading-relaxed"
                    />
                  </label>
                </div>
              ))}
            </div>
          ) : currentPost ? (
            <div className="space-y-5">
              {/* Editor Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--line)]">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-brand" />
                  <span className="font-mono text-[11px] text-steel">
                    正在编辑：{currentPost.issueNumber}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPreviewPost(currentPost)}
                    className="px-3 py-1.5 rounded-full bg-ink border border-brand/50 text-brand text-[12px] inline-flex items-center gap-1.5 hover:bg-brand hover:text-ink transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>全屏预览文章效果</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteCurrentPost}
                    className="p-1.5 rounded-full bg-ink border border-[var(--line)] text-muted hover:text-brand"
                    title="删除本篇图文"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Meta Fields: Issue, Date, Access Tier */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
                <label className="space-y-1">
                  <span className="text-muted">期数 / 编号标识</span>
                  <input
                    type="text"
                    value={currentPost.issueNumber}
                    onChange={(e) =>
                      handleUpdateCurrentPost({ issueNumber: e.target.value })
                    }
                    className="w-full bg-ink border border-[var(--line-2)] rounded-lg px-3 py-2 text-text font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-muted">发布日期</span>
                  <input
                    type="date"
                    value={currentPost.date}
                    onChange={(e) =>
                      handleUpdateCurrentPost({ date: e.target.value })
                    }
                    className="w-full bg-ink border border-[var(--line-2)] rounded-lg px-3 py-2 text-text font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-muted">会员可见等级</span>
                  <select
                    value={currentPost.accessTier}
                    onChange={(e) =>
                      handleUpdateCurrentPost({
                        accessTier: e.target.value as AccessTier,
                      })
                    }
                    className="w-full bg-ink border border-[var(--line-2)] rounded-lg px-3 py-2 text-text"
                  >
                    <option value="free">免费公开钩子</option>
                    <option value="tier199">¥199 会员解锁</option>
                    <option value="tier998">¥998/年 全课通</option>
                    <option value="tier3999">¥3999/年 一人公司专享</option>
                  </select>
                </label>
              </div>

              {/* Big WeChat-Style Title & Subtitle */}
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-[12px] text-muted">
                    文章 / 课程主标题（像公众号标题一样直接有力）
                  </span>
                  <input
                    type="text"
                    value={currentPost.title}
                    onChange={(e) =>
                      handleUpdateCurrentPost({ title: e.target.value })
                    }
                    placeholder="请输入标题..."
                    className="w-full bg-ink border border-[var(--line-2)] focus:border-brand rounded-xl px-4 py-3 text-[17px] font-medium text-text focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[12px] text-muted">
                    一句话副标题 / 摘要导语
                  </span>
                  <textarea
                    rows={2}
                    value={currentPost.subtitle}
                    onChange={(e) =>
                      handleUpdateCurrentPost({ subtitle: e.target.value })
                    }
                    className="w-full bg-ink border border-[var(--line-2)] focus:border-brand rounded-xl p-3 text-[13.5px] text-text/90 focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
                  <label className="space-y-1">
                    <span className="text-muted">
                      分类标签（用逗号分隔，如：今日热点选题, 高审美风格码）
                    </span>
                    <input
                      type="text"
                      value={currentPost.tags.join(', ')}
                      onChange={(e) =>
                        handleUpdateCurrentPost({
                          tags: e.target.value
                            .split(/[,，]/)
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full bg-ink border border-[var(--line-2)] rounded-lg px-3 py-2 text-text"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-muted">
                      封面配图（点击上传本地图，自动压缩免图床）
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const dataUrl = await compressImageFile(file);
                            handleUpdateCurrentPost({ coverImage: dataUrl });
                            showMessage('封面图已上传并自动优化！');
                          } catch (err) {
                            showMessage(String(err), true);
                          }
                        }}
                        className="text-[11px] text-muted file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:bg-brand file:text-ink file:font-medium"
                      />
                      {currentPost.coverImage && (
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateCurrentPost({ coverImage: undefined })
                          }
                          className="text-[11px] text-brand hover:underline shrink-0"
                        >
                          清除封面
                        </button>
                      )}
                    </div>
                  </label>
                </div>
              </div>

              {/* Daily Style Reference Code & Prompt Box */}
              <div className="p-4 rounded-xl bg-deep/60 border border-brand/30 space-y-3">
                <span className="font-mono text-[11px] text-brand uppercase block">
                  🎨 随文附赠：今日高审美提示词 & Midjourney 风格码（前台自动生成一键复制卡）
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
                  <label className="space-y-1 sm:col-span-1">
                    <span className="text-muted">风格码 (--sref)</span>
                    <input
                      type="text"
                      value={currentPost.styleRefCode || ''}
                      onChange={(e) =>
                        handleUpdateCurrentPost({
                          styleRefCode: e.target.value,
                        })
                      }
                      placeholder="--sref 5920184729"
                      className="w-full bg-ink border border-[var(--line-2)] rounded-lg px-3 py-2 text-steel font-mono"
                    />
                  </label>
                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-muted">完整高审美提示词 (Prompt)</span>
                    <input
                      type="text"
                      value={currentPost.promptCode || ''}
                      onChange={(e) =>
                        handleUpdateCurrentPost({ promptCode: e.target.value })
                      }
                      placeholder="Editorial dark visual..."
                      className="w-full bg-ink border border-[var(--line-2)] rounded-lg px-3 py-2 text-steel font-mono"
                    />
                  </label>
                </div>
              </div>

              {/* WeChat-Style Content Block Toolbar */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-steel uppercase">
                    正文图文排版积木（点击下方按钮插入段落或图片）
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-ink border border-[var(--line-2)]">
                  <button
                    type="button"
                    onClick={() => handleAddBlock('heading')}
                    className="px-3 py-1.5 rounded-lg bg-raise hover:border-brand border border-[var(--line)] text-[12px] text-text inline-flex items-center gap-1.5"
                  >
                    <Heading className="w-3.5 h-3.5 text-brand" />
                    <span>+ 小标题</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddBlock('paragraph')}
                    className="px-3 py-1.5 rounded-lg bg-raise hover:border-brand border border-[var(--line)] text-[12px] text-text inline-flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 text-steel" />
                    <span>+ 正文段落</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddBlock('quote')}
                    className="px-3 py-1.5 rounded-lg bg-raise hover:border-brand border border-[var(--line)] text-[12px] text-text inline-flex items-center gap-1.5"
                  >
                    <Quote className="w-3.5 h-3.5 text-brand" />
                    <span>+ 金句高亮框</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddBlock('bullet_list')}
                    className="px-3 py-1.5 rounded-lg bg-raise hover:border-brand border border-[var(--line)] text-[12px] text-text inline-flex items-center gap-1.5"
                  >
                    <List className="w-3.5 h-3.5 text-steel" />
                    <span>+ 步骤列表</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddBlock('prompt_box')}
                    className="px-3 py-1.5 rounded-lg bg-raise hover:border-brand border border-[var(--line)] text-[12px] text-text inline-flex items-center gap-1.5"
                  >
                    <Terminal className="w-3.5 h-3.5 text-brand" />
                    <span>+ 提示词代码卡</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddBlock('image')}
                    className="px-3 py-1.5 rounded-lg bg-raise hover:border-brand border border-[var(--line)] text-[12px] text-text inline-flex items-center gap-1.5"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-brand" />
                    <span>+ 插入图片</span>
                  </button>
                </div>

                {/* Blocks Editor List */}
                <div className="space-y-3">
                  {currentPost.contentBlocks.map((block, bIdx) => (
                    <div
                      key={bIdx}
                      className="p-4 rounded-xl bg-ink/80 border border-[var(--line)] space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-muted">
                        <span className="text-brand uppercase">
                          区块 #{bIdx + 1} · {block.type}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleMoveBlock(bIdx, -1)}
                            className="p-1 hover:text-text"
                            title="上移"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveBlock(bIdx, 1)}
                            className="p-1 hover:text-text"
                            title="下移"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveBlock(bIdx)}
                            className="p-1 hover:text-brand"
                            title="删除该区块"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {block.type === 'bullet_list' ? (
                        <textarea
                          rows={3}
                          value={(block.items || []).join('\n')}
                          onChange={(e) =>
                            handleUpdateBlock(bIdx, {
                              items: e.target.value.split('\n'),
                            })
                          }
                          placeholder="每行输入一个步骤或要点..."
                          className="w-full bg-raise border border-[var(--line-2)] rounded-lg p-2.5 text-[13px] text-text"
                        />
                      ) : block.type === 'prompt_box' ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={block.text || ''}
                            onChange={(e) =>
                              handleUpdateBlock(bIdx, { text: e.target.value })
                            }
                            placeholder="提示词卡说明标题"
                            className="w-full bg-raise border border-[var(--line-2)] rounded-lg px-3 py-1.5 text-[12px] text-text"
                          />
                          <textarea
                            rows={2}
                            value={block.code || ''}
                            onChange={(e) =>
                              handleUpdateBlock(bIdx, { code: e.target.value })
                            }
                            placeholder="输入提示词或风格码..."
                            className="w-full bg-raise border border-[var(--line-2)] rounded-lg p-2.5 text-[12px] font-mono text-steel"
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
                                const dataUrl = await compressImageFile(file);
                                handleUpdateBlock(bIdx, { imageUrl: dataUrl });
                              }}
                              className="text-[11px] text-muted file:mr-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:bg-brand file:text-ink"
                            />
                            <input
                              type="text"
                              value={block.imageUrl || ''}
                              onChange={(e) =>
                                handleUpdateBlock(bIdx, {
                                  imageUrl: e.target.value,
                                })
                              }
                              placeholder="或直接粘贴外部图片 URL..."
                              className="flex-1 bg-raise border border-[var(--line-2)] rounded-lg px-3 py-1.5 text-[12px] text-text"
                            />
                          </div>
                          {block.imageUrl && (
                            <img
                              src={block.imageUrl}
                              alt="预览"
                              className="max-h-40 rounded-lg border border-[var(--line)]"
                            />
                          )}
                          <input
                            type="text"
                            value={block.caption || ''}
                            onChange={(e) =>
                              handleUpdateBlock(bIdx, {
                                caption: e.target.value,
                              })
                            }
                            placeholder="图片下方图注说明（可留空）"
                            className="w-full bg-raise border border-[var(--line-2)] rounded-lg px-3 py-1.5 text-[12px] text-muted"
                          />
                        </div>
                      ) : (
                        <textarea
                          rows={block.type === 'heading' ? 1 : 3}
                          value={block.text || ''}
                          onChange={(e) =>
                            handleUpdateBlock(bIdx, { text: e.target.value })
                          }
                          className={`w-full bg-raise border border-[var(--line-2)] rounded-lg p-2.5 text-text ${
                            block.type === 'heading'
                              ? 'text-[15px] font-medium'
                              : 'text-[13.5px]'
                          }`}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* —— RIGHT COLUMN (3 cols): Live Phone Preview & 1-Click GitHub Publisher —— */}
        <aside className="lg:col-span-3 space-y-5">
          {/* Card 1: Mobile Live Card Preview */}
          {currentPost && activeTab !== 'membership' && (
            <div className="surface-card rounded-[20px] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
                <span className="font-mono text-[10px] tracking-[0.12em] text-brand uppercase">
                  LIVE CARD PREVIEW // 手机卡片实时预览
                </span>
                <button
                  type="button"
                  onClick={() => onPreviewPost(currentPost)}
                  className="text-[11px] text-steel hover:underline"
                >
                  点开正文 →
                </button>
              </div>

              <div
                onClick={() => onPreviewPost(currentPost)}
                className="rounded-xl p-4 border border-[var(--line-2)] cursor-pointer space-y-2.5"
                style={{ background: currentPost.coverGradient }}
              >
                {currentPost.coverImage && (
                  <img
                    src={currentPost.coverImage}
                    alt={currentPost.title}
                    className="w-full h-32 object-cover rounded-lg"
                  />
                )}
                <div className="flex items-center justify-between text-[10px] font-mono text-text/80">
                  <span>{currentPost.issueNumber}</span>
                  <span>{currentPost.date}</span>
                </div>
                <h4 className="text-[15px] font-medium text-text leading-snug">
                  {currentPost.title}
                </h4>
                <p className="text-[12px] text-text/80 line-clamp-2">
                  {currentPost.subtitle}
                </p>
                {currentPost.styleRefCode && (
                  <div className="p-2 rounded bg-black/45 font-mono text-[10px] text-steel truncate">
                    {currentPost.styleRefCode}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Card 2: 1-Click GitHub Online Sync */}
          <div className="surface-card-featured rounded-[20px] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <span className="font-mono text-[10px] tracking-[0.12em] text-brand uppercase">
                CLOUD PUBLISH // 同步到线上官网
              </span>
              <UploadCloud className="w-4 h-4 text-brand" />
            </div>

            <p className="text-[12px] text-text/85 leading-relaxed">
              • <strong>本机即时预览</strong>：你在这里做的任何修改都会自动保存在当前浏览器，切回首页或课程页即可立刻看到效果。
              <br />• <strong>全网同步发布</strong>：填入 GitHub Token（勾选{' '}
              <code>windwings-products</code> 仓库的{' '}
              <code>Contents: Read and write</code>），点击下方按钮即可一键发布到全网！
            </p>

            <label className="block space-y-1 text-[12px]">
              <span className="text-muted font-mono">
                GitHub Personal Access Token
              </span>
              <input
                type="password"
                value={pat}
                onChange={(e) => setPat(e.target.value)}
                placeholder="github_pat_... 或 gho_..."
                className="w-full bg-ink border border-[var(--line-2)] rounded-lg px-3 py-2 text-text font-mono text-[12px]"
              />
            </label>

            <button
              type="button"
              disabled={publishing}
              onClick={handlePublishToGitHub}
              className="btn-brand w-full py-3 px-4 text-[12.5px]"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {publishing ? '正在推送至线上官网...' : '一键发布到线上 GitHub Pages'}
              </span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
