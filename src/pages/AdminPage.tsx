import React, { useEffect, useState } from 'react';
import { SiteCmsDatabase, SiteContent, ArticlePost, INITIAL_CMS_DB, normalizeDb } from '../content/siteCmsData';
import { FieldEditor } from '../components/FieldEditor';
import { PostsEditor } from './admin/PostsEditor';
import { Dashboard } from './admin/Dashboard';
import { MembersPanel, OrdersPanel } from './admin/MembersPanel';
import { MediaLibraryPanel } from './admin/MediaLibraryPanel';
import { SecurityLogPanel } from './admin/SecurityLogPanel';
import { TodayStudioPanel } from './admin/TodayStudioPanel';
import { RedeemCodesPanel } from './admin/RedeemCodesPanel';
import { publishCms, contentSizeKb, PAT_KEY } from '../services/publish';
import {
  apiAdminGetCms,
  apiAdminLogin,
  apiAdminLogout,
  apiAdminMe,
  apiAdminSaveCms,
  apiAdminSaveSite,
  getApiBase,
  getCachedHealth,
  isBackendOnline,
  probeBackend,
  setApiBase,
} from '../services/api';
import { downloadFile } from '../services/store';
import type { BeforeInstallPromptEvent } from '../StudioApp';
import {
  Rocket,
  BarChart3,
  Users,
  Receipt,
  LayoutTemplate,
  FileText,
  Package,
  Film,
  ShieldAlert,
  UploadCloud,
  Eye,
  EyeOff,
  ExternalLink,
  LogOut,
  CheckCircle2,
  RefreshCw,
  Smartphone,
  Laptop,
  Download,
  X,
  Ticket,
} from 'lucide-react';

const LOCAL_PREVIEW_UNLOCK_KEY = 'fry_admin_local_preview';

type Tab = 'today' | 'posts' | 'media' | 'site' | 'catalog' | 'dashboard' | 'members' | 'orders' | 'redeem' | 'security' | 'publish';

const TABS: { id: Tab; label: string; icon: React.FC<{ className?: string }>; group: string }[] = [
  { id: 'today', label: '今日发布台', icon: Rocket, group: '实时更新' },
  { id: 'posts', label: '文章与视频课', icon: FileText, group: '实时更新' },
  { id: 'media', label: '视频与媒体库', icon: Film, group: '实时更新' },
  { id: 'site', label: '首页与站点文案', icon: LayoutTemplate, group: '站点配置' },
  { id: 'catalog', label: '档位·专栏·工具·收款码', icon: Package, group: '站点配置' },
  { id: 'dashboard', label: '数据看板', icon: BarChart3, group: '运营管理' },
  { id: 'members', label: '会员管理', icon: Users, group: '运营管理' },
  { id: 'orders', label: '订单与防白嫖', icon: Receipt, group: '运营管理' },
  { id: 'redeem', label: '兑换码与软件授权', icon: Ticket, group: '运营管理' },
  { id: 'security', label: '风控与安全', icon: ShieldAlert, group: '系统' },
  { id: 'publish', label: '全量发布与备份', icon: UploadCloud, group: '系统' },
];

const SECTIONS: { path: string; label: string; route: string }[] = [
  { path: 'home.hero', label: '首页 · 首屏', route: '/' },
  { path: 'home.pillars', label: '首页 · 四大板块', route: '/' },
  { path: 'home.workbench', label: '首页 · 工作台', route: '/' },
  { path: 'home.daily', label: '首页 · 每日更新', route: '/' },
  { path: 'home.personas', label: '首页 · 适合谁', route: '/' },
  { path: 'home.faq', label: '首页 · 常见问题', route: '/' },
  { path: 'closing', label: '全站 · 页尾收尾区', route: '/' },
  { path: 'pages.courses', label: '课程页', route: '/courses' },
  { path: 'pages.tools', label: '工具与素材页', route: '/tools' },
  { path: 'pages.solo', label: '一人公司页', route: '/solo-company' },
  { path: 'pages.pricing', label: '价格页（含对比表）', route: '/pricing' },
  { path: 'about', label: '关于页', route: '/about' },
  { path: 'footer', label: '页脚与联系方式', route: '/' },
  { path: 'brand', label: '品牌名', route: '/' },
];

function getAt(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], obj);
}
function setAt<T>(obj: T, path: string, value: unknown): T {
  const [head, ...rest] = path.split('.');
  const src = obj as Record<string, unknown>;
  return { ...src, [head]: rest.length ? setAt(src[head], rest.join('.'), value) : value } as T;
}

function getPublicSiteUrl(): string {
  if (typeof window === 'undefined') return './';
  const basePath = window.location.pathname.replace(/studio\.html$/, '').replace(/index\.html$/, '');
  return `${window.location.origin}${basePath.endsWith('/') ? basePath : `${basePath}/`}`;
}

interface AdminPageProps {
  standalone?: boolean;
  installPrompt?: BeforeInstallPromptEvent | null;
  isInstalled?: boolean;
  onInstallAccepted?: () => void;
  draft: SiteCmsDatabase;
  published: SiteCmsDatabase;
  onUpdateDraft: (db: SiteCmsDatabase) => void;
  onPublished: (db: SiteCmsDatabase) => void;
  onDiscardDraft: () => void;
  previewMode: boolean;
  onTogglePreview: () => void;
  onPreviewPost: (post: ArticlePost) => void;
}

export const AdminPage: React.FC<AdminPageProps> = (props) => {
  const [online, setOnline] = useState(() => isBackendOnline());
  const [checking, setChecking] = useState(true);
  const [adminUser, setAdminUser] = useState<{ username: string; role: string } | null>(null);
  const [localUnlocked, setLocalUnlocked] = useState(() => sessionStorage.getItem(LOCAL_PREVIEW_UNLOCK_KEY) === '1');
  const [username, setUsername] = useState('admin');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [apiInput, setApiInput] = useState(() => getApiBase());

  const loadFullServerCms = async () => {
    const fullCms = await apiAdminGetCms();
    const norm = normalizeDb(fullCms);
    props.onPublished(norm);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      const health = await probeBackend();
      if (!active) return;
      setOnline(health.online);
      if (health.online) {
        try {
          const me = await apiAdminMe();
          if (active) {
            setAdminUser(me.admin);
            await loadFullServerCms();
          }
        } catch {
          /* not logged in */
        }
      }
      if (active) setChecking(false);
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#F6F6F4] px-4 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#18181b] text-[#FFFA64] flex items-center justify-center text-[22px] font-black shadow-lg">
          风
        </div>
        <div className="text-[14px] font-bold text-[#64646b]">风人院 Studio 正在连接云端实时数据库…</div>
      </div>
    );
  }

  const isAuthed = online ? Boolean(adminUser) : localUnlocked;

  if (!isAuthed) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F6F6F4] px-4 py-12">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError('');
            if (online) {
              try {
                const res = await apiAdminLogin(username, pass);
                setAdminUser(res.admin);
                await loadFullServerCms();
              } catch (err) {
                setError(err instanceof Error ? err.message : '登录失败');
              }
            } else {
              sessionStorage.setItem(LOCAL_PREVIEW_UNLOCK_KEY, '1');
              setLocalUnlocked(true);
            }
          }}
          className="w-full max-w-md bg-white rounded-[28px] border border-black/10 p-8 space-y-5 shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#18181b] text-[#FFFA64] flex items-center justify-center text-[22px] font-black shadow-md">
                风
              </div>
              <div>
                <div className="text-[18px] font-black leading-tight">风人院 Studio</div>
                <div className="text-[11.5px] text-[#64646b] font-bold">内容管理与实时部署客户端</div>
              </div>
            </div>
            <span className={`px-3 py-1 rounded-full text-[11.5px] font-bold ${online ? 'bg-[#D1F48C] text-[#273416]' : 'bg-[#FFFCC2] text-[#8A4B00]'}`}>
              {online ? '🟢 加密后端已连接' : '🟡 静态预览模式'}
            </span>
          </div>

          <p className="text-[13px] text-[#64646b] leading-relaxed bg-[#F6F6F4] rounded-2xl px-3.5 py-2.5">
            {online
              ? '已直连云端实时数据库：登录后即可发布今日选题、每日实操课、视频课或修改价格，1 秒全网生效。'
              : '当前未连上云端 API，可在下方填入阿里云 / Cloudflare 后端地址，或先进入本地静态预览。'}
          </p>

          {online ? (
            <div className="space-y-3">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="管理员账号（默认 admin）"
                className="w-full rounded-xl border border-black/15 px-3.5 py-3 text-[14px] outline-none focus:border-[#18181b]"
              />
              <input
                type="password"
                value={pass}
                onChange={(e) => {
                  setPass(e.target.value);
                  setError('');
                }}
                placeholder="输入管理员口令"
                autoFocus
                className="w-full rounded-xl border border-black/15 px-3.5 py-3 text-[14px] outline-none focus:border-[#18181b]"
              />
            </div>
          ) : (
            <div className="space-y-2 bg-[#F4F4F4] rounded-2xl p-3.5 text-[12px]">
              <div className="font-bold text-[#18181b]">连接阿里云 / Cloudflare 云端后端 API</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={apiInput}
                  onChange={(e) => setApiInput(e.target.value)}
                  placeholder="https://fengrenyuan-api.windwings-fry.workers.dev"
                  className="flex-1 bg-white rounded-lg border border-black/15 px-2.5 py-1.5 font-mono text-[12px]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    setApiBase(apiInput);
                    const h = await probeBackend(true);
                    setOnline(h.online);
                    if (!h.online) setError('暂未连上该 API 地址，可先进入静态预览后台。');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#18181b] text-white font-bold"
                >
                  连接
                </button>
              </div>
            </div>
          )}

          {error && <p className="text-[13px] font-bold text-[#C0262D]">{error}</p>}

          <button type="submit" className="ploy-btn-primary w-full !py-3.5 !text-[14.5px]">
            {online ? '安全进入 Studio 发布台' : '进入静态预览后台'}
          </button>

          <div className="flex items-center justify-between pt-1 text-[12px] text-[#64646b]">
            <a href={getPublicSiteUrl()} target="_blank" rel="noreferrer" className="hover:text-[#18181b] inline-flex items-center gap-1 font-bold">
              访问风人院前台 <ExternalLink className="w-3 h-3" />
            </a>
            <span className="font-mono text-[11px] opacity-80">支持 Mac / iPhone 安装为 App</span>
          </div>
        </form>
      </div>
    );
  }

  return (
    <AdminShell
      {...props}
      online={online}
      adminName={adminUser?.username || '静态预览'}
      onRefreshFromCloud={loadFullServerCms}
      onLock={async () => {
        if (online) {
          await apiAdminLogout().catch(() => {});
          setAdminUser(null);
        } else {
          sessionStorage.removeItem(LOCAL_PREVIEW_UNLOCK_KEY);
          setLocalUnlocked(false);
        }
      }}
    />
  );
};

const AdminShell: React.FC<
  AdminPageProps & {
    online: boolean;
    adminName: string;
    onRefreshFromCloud: () => Promise<void>;
    onLock: () => void;
  }
> = ({
  standalone,
  installPrompt,
  isInstalled,
  onInstallAccepted,
  draft,
  published,
  onUpdateDraft,
  onPublished,
  onDiscardDraft,
  previewMode,
  onTogglePreview,
  onPreviewPost,
  online,
  adminName,
  onRefreshFromCloud,
  onLock,
}) => {
  const [tab, setTab] = useState<Tab>('today');
  const [section, setSection] = useState(SECTIONS[0].path);
  const [catalog, setCatalog] = useState<
    'membershipTiers' | 'courseSeries' | 'tools' | 'assets' | 'paymentConfig' | 'communityConfig' | 'legalDocs'
  >('membershipTiers');
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [saveToast, setSaveToast] = useState('');
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [focusPost, setFocusPost] = useState<{ id?: string; category?: 'daily_topic' | 'daily_course' | 'awakening_course' | 'membership' }>({});

  const dirty = JSON.stringify(draft) !== JSON.stringify(published);
  const groups = [...new Set(TABS.map((t) => t.group))];
  const current = SECTIONS.find((s) => s.path === section) || SECTIONS[0];
  const publicSiteUrl = getPublicSiteUrl();
  const health = getCachedHealth();

  const handleQuickServerSave = async () => {
    if (!online) {
      setTab('publish');
      return;
    }
    setSaving(true);
    setSaveToast('');
    try {
      await apiAdminSaveCms(draft);
      onPublished(draft);
      setSaveToast('已同步到云端加密数据库，全网 1 秒生效！');
      setTimeout(() => setSaveToast(''), 4000);
    } catch (err) {
      alert(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handlePullLatest = async () => {
    if (!online) return;
    setSyncing(true);
    try {
      await onRefreshFromCloud();
      setSaveToast('已从云端拉取最新线上数据');
      setTimeout(() => setSaveToast(''), 3000);
    } catch (err) {
      alert(err instanceof Error ? err.message : '拉取失败');
    } finally {
      setSyncing(false);
    }
  };

  const handleInstallClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') onInstallAccepted?.();
      return;
    }
    setShowInstallGuide(true);
  };

  return (
    <div className="min-h-screen bg-[#F6F6F4] flex flex-col">
      {/* Standalone Studio Top App Bar */}
      <header className="sticky top-0 z-40 bg-[#18181b] text-white border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-14 flex items-center gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-[#FFFA64] text-[#18181b] flex items-center justify-center text-[16px] font-black">
              风
            </div>
            <div className="leading-tight">
              <div className="text-[14px] font-black tracking-tight flex items-center gap-1.5">
                风人院 Studio
                <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono text-[#FFFA64]">
                  APP
                </span>
              </div>
              <div className="text-[10.5px] text-white/60 flex items-center gap-1">
                <span className={`w-1.5 h-1.5 rounded-full ${online ? 'bg-[#9AE637]' : 'bg-[#FF8A00]'}`} />
                {online ? `云端实时直连 · ${health?.region || 'Cloudflare'} · ${adminName}` : '静态预览模式'}
              </div>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            {online && (
              <button
                type="button"
                disabled={syncing}
                onClick={() => void handlePullLatest()}
                title="从云端同步最新数据（多设备切换时点一下）"
                className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[12px] font-bold inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span className="hidden md:inline">同步最新</span>
              </button>
            )}

            {!standalone && (
              <a
                href={`${publicSiteUrl}studio.html`}
                className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[12px] font-bold inline-flex items-center gap-1 text-[#FFFA64]"
              >
                <Laptop className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">独立客户端</span>
              </a>
            )}

            {!isInstalled && (
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                className="px-3 py-1.5 rounded-full bg-[#FFFA64] text-[#18181b] text-[12px] font-black inline-flex items-center gap-1.5 hover:opacity-90"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">安装为 App</span>
              </button>
            )}

            <a
              href={publicSiteUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[12px] font-bold inline-flex items-center gap-1"
            >
              <span>前台验收</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={onLock}
              title="退出登录"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 py-4 sm:py-5 px-3 sm:px-5">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[224px_1fr] gap-4 sm:gap-5">
          {/* Mobile Horizontal Quick Nav */}
          <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12.5px] font-bold ${
                    tab === t.id ? 'bg-[#18181b] text-[#FFFA64]' : 'bg-white border border-black/10 text-[#18181b]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:sticky lg:top-[74px] self-start rounded-[22px] bg-white border border-black/[0.08] p-3 space-y-4">
            {groups.map((g) => (
              <div key={g} className="space-y-1">
                <div className="px-2.5 text-[11px] font-bold text-[#64646b]">{g}</div>
                {TABS.filter((t) => t.group === g).map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-bold text-left transition-colors ${
                        tab === t.id ? 'bg-[#18181b] text-[#FFFA64]' : 'text-[#18181b] hover:bg-[#F4F4F4]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{t.label}</span>
                      {t.id === 'publish' && dirty && <span className="ml-auto w-2 h-2 rounded-full bg-[#FF8A00]" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </aside>

          <main className="min-w-0 space-y-4">
            {/* Sync / Dirty Banner (shown whenever there are unsaved batch changes or toast, or on non-today tabs) */}
            {(dirty || saveToast || tab !== 'today') && (
              <div className="rounded-[18px] bg-white border border-black/[0.08] px-4 py-2.5 flex flex-wrap items-center gap-2.5">
                <span className={`px-2.5 py-1 rounded-full text-[12px] font-bold ${dirty ? 'bg-[#FFE7C2] text-[#8A4B00]' : 'bg-[#D1F48C] text-[#273416]'}`}>
                  {dirty ? '有未同步的批量修改' : '云端与线上一致'}
                </span>
                {!standalone && (
                  <button type="button" onClick={onTogglePreview} className="px-3 py-1.5 rounded-full border border-black/15 text-[12px] font-bold inline-flex items-center gap-1.5">
                    {previewMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {previewMode ? '前台：草稿预览中' : '前台草稿预览'}
                  </button>
                )}
                {saveToast && (
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[#273416]">
                    <CheckCircle2 className="w-4 h-4 text-[#7CB518]" /> {saveToast}
                  </span>
                )}
                <div className="ml-auto flex gap-2">
                  {dirty && (
                    <button type="button" onClick={() => confirm('放弃所有未发布的修改，恢复为线上版本？') && onDiscardDraft()} className="px-3 py-1.5 rounded-full text-[12px] font-bold text-[#64646b] hover:bg-[#F4F4F4]">
                      放弃修改
                    </button>
                  )}
                  <button type="button" disabled={saving} onClick={() => void handleQuickServerSave()} className="ploy-btn-primary !py-2 !px-4 !text-[12.5px] disabled:opacity-50">
                    <UploadCloud className="w-4 h-4" />
                    {saving ? '部署同步中…' : online ? '一键实时部署全站修改' : '发布上线'}
                  </button>
                </div>
              </div>
            )}

            {tab === 'today' && (
              <TodayStudioPanel
                cms={draft}
                onUpdateCms={onUpdateDraft}
                onSyncPublished={onPublished}
                onPreviewPost={onPreviewPost}
                publicSiteUrl={publicSiteUrl}
                onEditInPostsEditor={(postId, category) => {
                  setFocusPost({ id: postId, category });
                  setTab('posts');
                }}
                onJumpTab={(nextTab) => setTab(nextTab)}
              />
            )}

            {tab === 'dashboard' && <Dashboard />}
            {tab === 'members' && <MembersPanel />}
            {tab === 'orders' && <OrdersPanel />}
            {tab === 'redeem' && <RedeemCodesPanel />}
            {tab === 'media' && <MediaLibraryPanel />}
            {tab === 'security' && <SecurityLogPanel />}

            {tab === 'site' && (
              <div className="grid grid-cols-1 xl:grid-cols-[220px_1fr] gap-4">
                <nav className="rounded-[18px] bg-white border border-black/[0.08] p-2 self-start space-y-0.5">
                  {SECTIONS.map((s) => (
                    <button
                      key={s.path}
                      type="button"
                      onClick={() => setSection(s.path)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-[13px] font-bold ${section === s.path ? 'bg-[#FFFA64]' : 'hover:bg-[#F4F4F4]'}`}
                    >
                      {s.label}
                    </button>
                  ))}
                </nav>
                <div className="rounded-[18px] bg-white border border-black/[0.08] p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[19px] font-black">{current.label}</h2>
                    <div className="flex items-center gap-2">
                      {online && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={async () => {
                            setSaving(true);
                            try {
                              await apiAdminSaveSite({ site: draft.site });
                              onPublished(draft);
                              setSaveToast('站点文案已秒级同步到线上！');
                              setTimeout(() => setSaveToast(''), 3500);
                            } finally {
                              setSaving(false);
                            }
                          }}
                          className="px-3.5 py-1.5 rounded-full bg-[#18181b] text-[#FFFA64] text-[12px] font-bold"
                        >
                          立即保存本页文案
                        </button>
                      )}
                      <a href={`${publicSiteUrl}#${current.route}`} target="_blank" rel="noreferrer" className="text-[12.5px] font-bold inline-flex items-center gap-1 text-[#5B8DEF]">
                        在前台查看 <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                  <p className="text-[12.5px] text-[#64646b] bg-[#F4F4F4] rounded-xl px-3 py-2">
                    改完首页 Slogan、简介或板块文字后，点击上方「立即保存本页文案」，访客刷新页面 1 秒内生效。
                  </p>
                  <FieldEditor
                    value={getAt(draft.site, section)}
                    path={section}
                    onChange={(v) => onUpdateDraft({ ...draft, site: setAt<SiteContent>(draft.site, section, v) })}
                  />
                </div>
              </div>
            )}

            {tab === 'posts' && (
              <PostsEditor
                cms={draft}
                onUpdateCms={onUpdateDraft}
                onSyncPublished={onPublished}
                onPreviewPost={onPreviewPost}
                focusPostId={focusPost.id}
                focusCategory={focusPost.category}
              />
            )}

            {tab === 'catalog' && (
              <div className="rounded-[18px] bg-white border border-black/[0.08] p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    {([
                      ['membershipTiers', '会员档位'],
                      ['courseSeries', '体系课专栏'],
                      ['tools', '工具与下载包'],
                      ['assets', '素材与提取码'],
                      ['paymentConfig', '企微与收款二维码'],
                      ['communityConfig', '分级社群活码'],
                      ['legalDocs', '协议与防白嫖条款'],
                    ] as const).map(([k, label]) => (
                      <button key={k} type="button" onClick={() => setCatalog(k)} className={`px-3.5 py-2 rounded-full text-[12.5px] font-bold ${catalog === k ? 'bg-[#18181b] text-[#FFFA64]' : 'bg-[#F4F4F4]'}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                  {online && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        try {
                          await apiAdminSaveSite({
                            membershipTiers: draft.membershipTiers,
                            courseSeries: draft.courseSeries,
                            tools: draft.tools,
                            assets: draft.assets,
                            paymentConfig: draft.paymentConfig,
                            communityConfig: draft.communityConfig,
                            legalDocs: draft.legalDocs,
                          });
                          onPublished(draft);
                          setSaveToast('配置已 1 秒同步到线上！');
                          setTimeout(() => setSaveToast(''), 3500);
                        } finally {
                          setSaving(false);
                        }
                      }}
                      className="px-4 py-2 rounded-full bg-[#18181b] text-[#FFFA64] text-[12.5px] font-black"
                    >
                      立即同步配置上线
                    </button>
                  )}
                </div>
                {catalog === 'membershipTiers' && (
                  <p className="text-[12.5px] text-[#64646b] bg-[#F4F4F4] rounded-xl px-3 py-2">
                    做促销活动时，在「划线原价」填 698、「现价」填 268、「活动角标」填 限时特惠，点右上角「立即同步价格与配置」即可秒级生效。
                  </p>
                )}
                <FieldEditor value={draft[catalog]} path={catalog} onChange={(v) => onUpdateDraft({ ...draft, [catalog]: v } as SiteCmsDatabase)} />
              </div>
            )}

            {tab === 'publish' && <PublishPanel online={online} draft={draft} dirty={dirty} onPublished={onPublished} onImport={onUpdateDraft} />}
          </main>
        </div>
      </div>

      {/* Install App Guide Modal (for Safari Mac / iPhone / Chrome) */}
      {showInstallGuide && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-[26px] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#18181b] text-[#FFFA64] flex items-center justify-center text-[18px] font-black">
                  风
                </div>
                <div>
                  <h3 className="text-[17px] font-black">把「风人院 Studio」安装成独立 App</h3>
                  <p className="text-[12px] text-[#64646b]">免下载安装包 · 像微信/Notion 一样有独立图标与窗口</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowInstallGuide(false)} className="p-1.5 rounded-full hover:bg-[#F4F4F4]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-[13px]">
              <div className="rounded-2xl bg-[#F6F6F4] p-3.5 space-y-1">
                <div className="font-black flex items-center gap-1.5">
                  <Laptop className="w-4 h-4" /> Mac 电脑（Chrome / Edge — 最推荐）
                </div>
                <p className="text-[#64646b] text-[12.5px]">
                  打开独立客户端网址后，点浏览器地址栏右侧的<strong>「安装应用」</strong>图标，或菜单栏「<strong>安装 风人院 Studio</strong>」，它就会变成一个独立桌面 App 并自动加入程序坞（Dock）。
                </p>
              </div>

              <div className="rounded-2xl bg-[#F6F6F4] p-3.5 space-y-1">
                <div className="font-black flex items-center gap-1.5">
                  <Laptop className="w-4 h-4" /> Mac 电脑（Safari 浏览器）
                </div>
                <p className="text-[#64646b] text-[12.5px]">
                  点击左上角 Safari 菜单栏「<strong>文件 → 添加到程序坞…</strong>」，直接变成原生独立窗口的 Mac App。
                </p>
              </div>

              <div className="rounded-2xl bg-[#F6F6F4] p-3.5 space-y-1">
                <div className="font-black flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4" /> iPhone / iPad（手机随时日更）
                </div>
                <p className="text-[#64646b] text-[12.5px]">
                  用 iPhone Safari 打开 <span className="font-mono text-[#18181b]">{publicSiteUrl}studio.html</span> → 点底部中间「<strong>分享 ⬆️</strong>」→ 选择「<strong>添加到主屏幕</strong>」，桌面上立刻出现「风人院 Studio」App 图标。
                </p>
              </div>
            </div>

            <button type="button" onClick={() => setShowInstallGuide(false)} className="ploy-btn-primary w-full !py-3">
              知道了
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const PublishPanel: React.FC<{
  online: boolean;
  draft: SiteCmsDatabase;
  dirty: boolean;
  onPublished: (db: SiteCmsDatabase) => void;
  onImport: (db: SiteCmsDatabase) => void;
}> = ({ online, draft, dirty, onPublished, onImport }) => {
  const [token, setToken] = useState(() => localStorage.getItem(PAT_KEY) || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const size = contentSizeKb(draft);

  const publish = async () => {
    setBusy(true);
    setMsg(null);
    try {
      if (online) {
        await apiAdminSaveCms(draft);
        onPublished(draft);
        setMsg({ ok: true, text: '已写入加密服务端数据库！所有访客刷新页面立即生效，付费内容仅对授权会员下发。' });
      } else {
        if (!token.trim()) return setMsg({ ok: false, text: '静态发布需要填写 GitHub Token（仅同步公开脱敏信息，付费正文不会上传到 GitHub）。' });
        localStorage.setItem(PAT_KEY, token.trim());
        const stamped = await publishCms(token.trim(), draft);
        onPublished(stamped);
        setMsg({ ok: true, text: '已发布脱敏公开内容至 GitHub Pages。约 1 分钟后生效。' });
      }
    } catch (e) {
      setMsg({ ok: false, text: `发布失败：${e instanceof Error ? e.message : String(e)}` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="rounded-[18px] bg-white border border-black/[0.08] p-6 space-y-4">
        <h2 className="text-[19px] font-black">{online ? '全量同步到云端加密数据库' : '发布公开内容（GitHub 静态过渡）'}</h2>
        <ul className="text-[13px] text-[#64646b] space-y-1.5 list-disc pl-5">
          {online ? (
            <>
              <li>直接写入云端 Cloudflare D1 / 阿里云数据库，1 秒全站生效。</li>
              <li>所有付费文章正文、提示词、风格码与视频 ID 均受服务端鉴权保护，访客无法抓包破解。</li>
            </>
          ) : (
            <>
              <li>为防止付费内容泄露，GitHub 静态发布会<strong>自动剥离所有付费正文与提示词</strong>，仅同步页面文案、档位价格与免费钩子。</li>
            </>
          )}
          <li>内容大小：<strong>{size} KB</strong> · 当前状态：{dirty ? '有未发布的修改' : '与线上一致'}</li>
        </ul>

        {!online && (
          <label className="block space-y-1.5">
            <span className="text-[12px] font-bold text-[#64646b]">GitHub Token（仅保存在本机）</span>
            <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" className="w-full rounded-xl border border-black/15 px-3 py-2.5 font-mono text-[13px]" />
          </label>
        )}

        {msg && <p className={`text-[13px] font-bold rounded-xl px-3 py-2 ${msg.ok ? 'bg-[#D1F48C] text-[#273416]' : 'bg-[#FFE3E3] text-[#C0262D]'}`}>{msg.text}</p>}

        <button type="button" disabled={busy} onClick={publish} className="ploy-btn-primary w-full !py-3.5 disabled:opacity-50">
          <UploadCloud className="w-4 h-4" />
          {busy ? '发布中…' : online ? '立即全量同步到云端数据库' : '发布公开脱敏内容'}
        </button>
      </div>

      <div className="rounded-[18px] bg-white border border-black/[0.08] p-6 space-y-4">
        <h2 className="text-[19px] font-black">备份与恢复</h2>
        <button
          type="button"
          onClick={() => downloadFile(`fengrenyuan-content-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(draft, null, 2), 'application/json')}
          className="ploy-btn-secondary w-full"
        >
          导出全部内容（JSON）
        </button>
        <label className="ploy-btn-secondary w-full cursor-pointer">
          从备份导入到草稿
          <input
            type="file"
            accept="application/json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                onImport(normalizeDb(JSON.parse(await f.text())));
                setMsg({ ok: true, text: '已导入到草稿，确认无误后再发布。' });
              } catch {
                setMsg({ ok: false, text: '文件格式不正确。' });
              }
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => confirm('把草稿恢复为系统默认内容？') && onImport(INITIAL_CMS_DB)}
          className="w-full py-3 rounded-full text-[13px] font-bold text-[#C0262D] hover:bg-[#FFE3E3]"
        >
          恢复系统默认内容
        </button>
      </div>
    </div>
  );
};
