import React, { useEffect, useState } from 'react';
import { SiteCmsDatabase, SiteContent, ArticlePost, INITIAL_CMS_DB, normalizeDb } from '../content/siteCmsData';
import { FieldEditor } from '../components/FieldEditor';
import { PostsEditor } from './admin/PostsEditor';
import { Dashboard } from './admin/Dashboard';
import { MembersPanel, OrdersPanel } from './admin/MembersPanel';
import { MediaLibraryPanel } from './admin/MediaLibraryPanel';
import { SecurityLogPanel } from './admin/SecurityLogPanel';
import { publishCms, contentSizeKb, PAT_KEY } from '../services/publish';
import {
  apiAdminGetCms,
  apiAdminLogin,
  apiAdminLogout,
  apiAdminMe,
  apiAdminSaveCms,
  apiAdminSaveSite,
  getApiBase,
  isBackendOnline,
  probeBackend,
  setApiBase,
} from '../services/api';
import { downloadFile } from '../services/store';
import {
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
  Lock,
  ExternalLink,
  LogOut,
  CheckCircle2,
} from 'lucide-react';

const LOCAL_PREVIEW_UNLOCK_KEY = 'fry_admin_local_preview';

type Tab = 'dashboard' | 'members' | 'orders' | 'site' | 'posts' | 'media' | 'catalog' | 'security' | 'publish';

const TABS: { id: Tab; label: string; icon: React.FC<{ className?: string }>; group: string }[] = [
  { id: 'dashboard', label: '数据看板', icon: BarChart3, group: '运营' },
  { id: 'members', label: '会员管理', icon: Users, group: '运营' },
  { id: 'orders', label: '订单与防白嫖', icon: Receipt, group: '运营' },
  { id: 'site', label: '站点内容', icon: LayoutTemplate, group: '内容' },
  { id: 'posts', label: '文章与视频课', icon: FileText, group: '内容' },
  { id: 'media', label: '视频与媒体库', icon: Film, group: '内容' },
  { id: 'catalog', label: '工具·素材·会员档位', icon: Package, group: '内容' },
  { id: 'security', label: '风控与安全', icon: ShieldAlert, group: '系统' },
  { id: 'publish', label: '发布与备份', icon: UploadCloud, group: '系统' },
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

interface AdminPageProps {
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
      <div className="pt-[160px] pb-20 px-4 text-center text-[14px] font-bold text-[#64646b]">
        正在检测安全后端状态…
      </div>
    );
  }

  const isAuthed = online ? Boolean(adminUser) : localUnlocked;

  if (!isAuthed) {
    return (
      <div className="pt-[140px] pb-20 px-4 flex justify-center">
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
              // 静态预览模式仅解锁本地演示界面，不暴露任何付费数据
              sessionStorage.setItem(LOCAL_PREVIEW_UNLOCK_KEY, '1');
              setLocalUnlocked(true);
            }
          }}
          className="w-full max-w-md bg-white rounded-[24px] border border-black/10 p-8 space-y-4 shadow-xl"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex w-11 h-11 rounded-full bg-[#18181b] text-[#FFFA64] items-center justify-center">
              <Lock className="w-5 h-5" />
            </span>
            <span className={`px-3 py-1 rounded-full text-[11.5px] font-bold ${online ? 'bg-[#D1F48C] text-[#273416]' : 'bg-[#FFFCC2] text-[#8A4B00]'}`}>
              {online ? '🟢 加密后端已连接' : '🟡 静态预览模式'}
            </span>
          </div>

          <div>
            <h1 className="text-[22px] font-black">风人院 · 管理后台</h1>
            <p className="text-[13px] text-[#64646b] mt-1">
              {online
                ? '使用服务端 HttpOnly 加密会话验证（scrypt 密码哈希 + 防爆破限流）。'
                : '当前页面运行在 GitHub Pages 静态预览模式，付费课程正文已从前端彻底剥离。连接你的阿里云后端 API 后即可使用真实账号登录。'}
            </p>
          </div>

          {online ? (
            <>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="管理员账号（默认 admin）"
                className="w-full rounded-xl border border-black/15 px-3 py-3 outline-none focus:border-[#18181b]"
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
                className="w-full rounded-xl border border-black/15 px-3 py-3 outline-none focus:border-[#18181b]"
              />
            </>
          ) : (
            <div className="space-y-2 bg-[#F4F4F4] rounded-2xl p-3.5 text-[12px]">
              <div className="font-bold text-[#18181b]">可选：连接已部署的阿里云 / Cloudflare 后端 API</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={apiInput}
                  onChange={(e) => setApiInput(e.target.value)}
                  placeholder="https://api.your-domain.cn"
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

          <button type="submit" className="ploy-btn-primary w-full !py-3.5">
            {online ? '安全登录后台' : '进入静态预览后台'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <AdminShell
      {...props}
      online={online}
      adminName={adminUser?.username || '静态预览'}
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

const AdminShell: React.FC<AdminPageProps & { online: boolean; adminName: string; onLock: () => void }> = ({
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
  onLock,
}) => {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [section, setSection] = useState(SECTIONS[0].path);
  const [catalog, setCatalog] = useState<'membershipTiers' | 'tools' | 'assets' | 'legalDocs'>('membershipTiers');
  const [saving, setSaving] = useState(false);
  const [saveToast, setSaveToast] = useState('');
  const dirty = JSON.stringify(draft) !== JSON.stringify(published);

  const groups = [...new Set(TABS.map((t) => t.group))];
  const current = SECTIONS.find((s) => s.path === section) || SECTIONS[0];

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
      setSaveToast('已保存到加密数据库，全站立即生效！');
      setTimeout(() => setSaveToast(''), 4000);
    } catch (err) {
      alert(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pt-[88px] sm:pt-[104px] pb-16 px-3 sm:px-6">
      <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-[230px_1fr] gap-4 sm:gap-5">
        {/* 手机端横向快捷导航（外出用手机也能日更与核销订单） */}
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

        {/* 桌面侧栏 */}
        <aside className="hidden lg:block lg:sticky lg:top-[96px] self-start rounded-[22px] bg-white border border-black/[0.08] p-3 space-y-4">
          <div className="px-2 pt-1">
            <div className="text-[15px] font-black">风人院后台</div>
            <div className="text-[11.5px] text-[#64646b] flex items-center gap-1.5 mt-0.5">
              <span className={`w-2 h-2 rounded-full ${online ? 'bg-[#7CB518]' : 'bg-[#FF8A00]'}`} />
              {online ? `V1 加密后端 · ${adminName}` : '静态预览模式'}
            </div>
          </div>
          {groups.map((g) => (
            <div key={g} className="space-y-1">
              <div className="px-2 text-[11px] font-bold text-[#64646b]">{g}</div>
              {TABS.filter((t) => t.group === g).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-bold text-left ${tab === t.id ? 'bg-[#18181b] text-white' : 'hover:bg-[#F4F4F4]'}`}
                  >
                    <Icon className="w-4 h-4" />
                    {t.label}
                    {t.id === 'publish' && dirty && <span className="ml-auto w-2 h-2 rounded-full bg-[#FF8A00]" />}
                  </button>
                );
              })}
            </div>
          ))}
          <button type="button" onClick={onLock} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[12.5px] text-[#64646b] hover:bg-[#F4F4F4]">
            <LogOut className="w-4 h-4" />
            退出后台
          </button>
        </aside>

        <main className="min-w-0 space-y-4">
          {/* 顶部状态条 */}
          <div className="rounded-[18px] bg-white border border-black/[0.08] px-4 py-3 flex flex-wrap items-center gap-3">
            <span className={`px-2.5 py-1 rounded-full text-[12px] font-bold ${dirty ? 'bg-[#FFE7C2] text-[#8A4B00]' : 'bg-[#D1F48C] text-[#273416]'}`}>
              {dirty ? '有未发布的修改' : '内容与线上一致'}
            </span>
            <button type="button" onClick={onTogglePreview} className="px-3 py-1.5 rounded-full border border-black/15 text-[12.5px] font-bold inline-flex items-center gap-1.5">
              {previewMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {previewMode ? '前台：正在显示草稿（本机）' : '前台显示草稿预览'}
            </button>
            {saveToast && (
              <span className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[#273416]">
                <CheckCircle2 className="w-4 h-4 text-[#7CB518]" /> {saveToast}
              </span>
            )}
            <div className="ml-auto flex gap-2">
              {dirty && (
                <button type="button" onClick={() => confirm('放弃所有未发布的修改，恢复为线上版本？') && onDiscardDraft()} className="px-3 py-1.5 rounded-full text-[12.5px] font-bold text-[#64646b] hover:bg-[#F4F4F4]">
                  放弃修改
                </button>
              )}
              <button type="button" disabled={saving} onClick={() => void handleQuickServerSave()} className="ploy-btn-primary !py-2 !px-4 !text-[13px] disabled:opacity-50">
                <UploadCloud className="w-4 h-4" />
                {saving ? '保存中…' : online ? '一键发布到数据库' : '发布上线'}
              </button>
            </div>
          </div>

          {tab === 'dashboard' && <Dashboard />}
          {tab === 'members' && <MembersPanel />}
          {tab === 'orders' && <OrdersPanel />}
          {tab === 'media' && <MediaLibraryPanel />}
          {tab === 'security' && <SecurityLogPanel />}

          {tab === 'site' && (
            <div className="grid grid-cols-1 xl:grid-cols-[230px_1fr] gap-4">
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
                    <a href={`#${current.route}`} target="_blank" rel="noreferrer" className="text-[12.5px] font-bold inline-flex items-center gap-1 text-[#5B8DEF]">
                      在前台查看 <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
                <p className="text-[12.5px] text-[#64646b] bg-[#F4F4F4] rounded-xl px-3 py-2">
                  修改会自动保存为草稿。打开顶部「前台显示草稿预览」可先核对版式，确认后点右上角发布按钮立即生效。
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
            <PostsEditor cms={draft} onUpdateCms={onUpdateDraft} onSyncPublished={onPublished} onPreviewPost={onPreviewPost} />
          )}

          {tab === 'catalog' && (
            <div className="rounded-[18px] bg-white border border-black/[0.08] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap gap-2">
                {([
                  ['membershipTiers', '会员档位（含活动划线价）'],
                  ['tools', '工具'],
                  ['assets', '素材'],
                  ['legalDocs', '协议与防白嫖退款条款'],
                ] as const).map(([k, label]) => (
                  <button key={k} type="button" onClick={() => setCatalog(k)} className={`px-4 py-2 rounded-full text-[13px] font-bold ${catalog === k ? 'bg-[#18181b] text-white' : 'bg-[#F4F4F4]'}`}>
                    {label}
                  </button>
                ))}
              </div>
              {catalog === 'membershipTiers' && (
                <p className="text-[12.5px] text-[#64646b] bg-[#F4F4F4] rounded-xl px-3 py-2">
                  做促销活动时，在「划线原价」填 698、「现价」填 268、「活动角标」填 限时特惠，前台价格页会自动展示活动锚定效果。
                </p>
              )}
              <FieldEditor value={draft[catalog]} path={catalog} onChange={(v) => onUpdateDraft({ ...draft, [catalog]: v } as SiteCmsDatabase)} />
            </div>
          )}

          {tab === 'publish' && <PublishPanel online={online} draft={draft} dirty={dirty} onPublished={onPublished} onImport={onUpdateDraft} />}
        </main>
      </div>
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
        <h2 className="text-[19px] font-black">{online ? '发布到加密后端数据库' : '发布公开内容（GitHub 静态过渡）'}</h2>
        <ul className="text-[13px] text-[#64646b] space-y-1.5 list-disc pl-5">
          {online ? (
            <>
              <li>直接写入阿里云后端 SQLite / PostgreSQL 数据库，毫秒级全站生效。</li>
              <li>所有付费文章正文、提示词、风格码与视频 ID 均受服务端鉴权保护，访客无法抓包破解。</li>
            </>
          ) : (
            <>
              <li>为防止付费内容泄露，GitHub 静态发布会<strong>自动剥离所有付费正文与提示词</strong>，仅同步页面文案、档位价格与免费钩子。</li>
              <li>完整加密付费墙与视频上传请在阿里云部署 `server/` 后启用。</li>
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
          {busy ? '发布中…' : online ? '立即发布到加密数据库' : '发布公开脱敏内容'}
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
