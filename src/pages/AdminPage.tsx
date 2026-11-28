import React, { useState } from 'react';
import { SiteCmsDatabase, SiteContent, ArticlePost, INITIAL_CMS_DB } from '../content/siteCmsData';
import { FieldEditor } from '../components/FieldEditor';
import { PostsEditor } from './admin/PostsEditor';
import { Dashboard } from './admin/Dashboard';
import { MembersPanel, OrdersPanel } from './admin/MembersPanel';
import { publishCms, contentSizeKb, PAT_KEY } from '../services/publish';
import { downloadFile } from '../services/store';
import {
  BarChart3,
  Users,
  Receipt,
  LayoutTemplate,
  FileText,
  Package,
  UploadCloud,
  Eye,
  EyeOff,
  Lock,
  ExternalLink,
  LogOut,
} from 'lucide-react';

const PASS_HASH = 'c56e1ef86d4eb9da125ada4eba2c945339e28035b42d283539c29de6498092b1';
const UNLOCK_KEY = 'fry_admin_unlocked';

async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

type Tab = 'dashboard' | 'members' | 'orders' | 'site' | 'posts' | 'catalog' | 'publish';

const TABS: { id: Tab; label: string; icon: React.FC<{ className?: string }>; group: string }[] = [
  { id: 'dashboard', label: '数据看板', icon: BarChart3, group: '运营' },
  { id: 'members', label: '会员管理', icon: Users, group: '运营' },
  { id: 'orders', label: '订单', icon: Receipt, group: '运营' },
  { id: 'site', label: '站点内容', icon: LayoutTemplate, group: '内容' },
  { id: 'posts', label: '文章与课程', icon: FileText, group: '内容' },
  { id: 'catalog', label: '工具·素材·会员档位', icon: Package, group: '内容' },
  { id: 'publish', label: '发布与备份', icon: UploadCloud, group: '系统' },
];

const SECTIONS: { path: string; label: string; route: string }[] = [
  { path: 'home.hero', label: '首页 · 首屏', route: '/' },
  { path: 'home.pillars', label: '首页 · 四大板块', route: '/' },
  { path: 'home.workbench', label: '首页 · 工作台', route: '/' },
  { path: 'home.daily', label: '首页 · 每日更新', route: '/' },
  { path: 'home.personas', label: '首页 · 适合谁', route: '/' },
  { path: 'home.pricingTeaser', label: '首页 · 价格入口', route: '/' },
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
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem(UNLOCK_KEY) === '1');
  const [pass, setPass] = useState('');
  const [passError, setPassError] = useState(false);

  if (!unlocked) {
    return (
      <div className="pt-[160px] pb-20 px-4 flex justify-center">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if ((await sha256(pass)) === PASS_HASH) {
              sessionStorage.setItem(UNLOCK_KEY, '1');
              setUnlocked(true);
            } else setPassError(true);
          }}
          className="w-full max-w-sm bg-white rounded-[24px] border border-black/10 p-8 space-y-4 shadow-xl"
        >
          <span className="inline-flex w-11 h-11 rounded-full bg-[#18181b] text-[#FFFA64] items-center justify-center">
            <Lock className="w-5 h-5" />
          </span>
          <h1 className="text-[22px] font-black">风人院 · 管理后台</h1>
          <input
            type="password"
            value={pass}
            onChange={(e) => { setPass(e.target.value); setPassError(false); }}
            placeholder="输入管理口令"
            autoFocus
            className="w-full rounded-xl border border-black/15 px-3 py-3 outline-none focus:border-[#18181b]"
          />
          {passError && <p className="text-[13px] font-bold text-[#C0262D]">口令不正确</p>}
          <button type="submit" className="ploy-btn-primary w-full !py-3.5">进入后台</button>
        </form>
      </div>
    );
  }
  return <AdminShell {...props} onLock={() => { sessionStorage.removeItem(UNLOCK_KEY); setUnlocked(false); }} />;
};

const AdminShell: React.FC<AdminPageProps & { onLock: () => void }> = ({
  draft,
  published,
  onUpdateDraft,
  onPublished,
  onDiscardDraft,
  previewMode,
  onTogglePreview,
  onPreviewPost,
  onLock,
}) => {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [section, setSection] = useState(SECTIONS[0].path);
  const [catalog, setCatalog] = useState<'membershipTiers' | 'tools' | 'assets'>('membershipTiers');
  const dirty = JSON.stringify(draft) !== JSON.stringify(published);

  const groups = [...new Set(TABS.map((t) => t.group))];
  const current = SECTIONS.find((s) => s.path === section)!;

  return (
    <div className="pt-[96px] sm:pt-[104px] pb-16 px-3 sm:px-6">
      <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-5">
        {/* 侧栏 */}
        <aside className="lg:sticky lg:top-[96px] self-start rounded-[22px] bg-white border border-black/[0.08] p-3 space-y-4">
          <div className="px-2 pt-1">
            <div className="text-[15px] font-black">风人院后台</div>
            <div className="text-[11.5px] text-[#64646b]">V0.9 · 体验版</div>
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
            锁定后台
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
            <div className="ml-auto flex gap-2">
              {dirty && (
                <button type="button" onClick={() => confirm('放弃所有未发布的修改，恢复为线上版本？') && onDiscardDraft()} className="px-3 py-1.5 rounded-full text-[12.5px] font-bold text-[#64646b] hover:bg-[#F4F4F4]">
                  放弃修改
                </button>
              )}
              <button type="button" onClick={() => setTab('publish')} className="ploy-btn-primary !py-2 !px-4 !text-[13px]">
                <UploadCloud className="w-4 h-4" />
                发布上线
              </button>
            </div>
          </div>

          {tab === 'dashboard' && <Dashboard />}
          {tab === 'members' && <MembersPanel />}
          {tab === 'orders' && <OrdersPanel />}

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
                  <a href={`#${current.route}`} target="_blank" rel="noreferrer" className="text-[12.5px] font-bold inline-flex items-center gap-1 text-[#5B8DEF]">
                    在前台查看 <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <p className="text-[12.5px] text-[#64646b] bg-[#F4F4F4] rounded-xl px-3 py-2">
                  修改会自动保存为草稿。打开顶部「前台显示草稿预览」可以在本机先看效果，确认后点「发布上线」。
                </p>
                <FieldEditor
                  value={getAt(draft.site, section)}
                  path={section}
                  onChange={(v) => onUpdateDraft({ ...draft, site: setAt<SiteContent>(draft.site, section, v) })}
                />
              </div>
            </div>
          )}

          {tab === 'posts' && <PostsEditor cms={draft} onUpdateCms={onUpdateDraft} onPreviewPost={onPreviewPost} />}

          {tab === 'catalog' && (
            <div className="rounded-[18px] bg-white border border-black/[0.08] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap gap-2">
                {([
                  ['membershipTiers', '会员档位（价格 / 权益 / 购买链接）'],
                  ['tools', '工具'],
                  ['assets', '素材'],
                ] as const).map(([k, label]) => (
                  <button key={k} type="button" onClick={() => setCatalog(k)} className={`px-4 py-2 rounded-full text-[13px] font-bold ${catalog === k ? 'bg-[#18181b] text-white' : 'bg-[#F4F4F4]'}`}>
                    {label}
                  </button>
                ))}
              </div>
              {catalog === 'membershipTiers' && (
                <p className="text-[12.5px] text-[#64646b] bg-[#F4F4F4] rounded-xl px-3 py-2">
                  「购买链接」填托管平台（小鹅通 / 知识星球）的商品链接；留 TODO 时，用户下单后会提示加微信人工开通。
                </p>
              )}
              <FieldEditor value={draft[catalog]} path={catalog} onChange={(v) => onUpdateDraft({ ...draft, [catalog]: v } as SiteCmsDatabase)} />
            </div>
          )}

          {tab === 'publish' && <PublishPanel draft={draft} dirty={dirty} onPublished={onPublished} onImport={onUpdateDraft} />}
        </main>
      </div>
    </div>
  );
};

const PublishPanel: React.FC<{ draft: SiteCmsDatabase; dirty: boolean; onPublished: (db: SiteCmsDatabase) => void; onImport: (db: SiteCmsDatabase) => void }> = ({
  draft,
  dirty,
  onPublished,
  onImport,
}) => {
  const [token, setToken] = useState(() => localStorage.getItem(PAT_KEY) || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const size = contentSizeKb(draft);

  const publish = async () => {
    if (!token.trim()) return setMsg({ ok: false, text: '请先填写 GitHub Token。' });
    setBusy(true);
    setMsg(null);
    try {
      localStorage.setItem(PAT_KEY, token.trim());
      const stamped = await publishCms(token.trim(), draft);
      onPublished(stamped);
      setMsg({ ok: true, text: '已发布。约 1 分钟后，所有访客刷新页面即可看到新内容。' });
    } catch (e) {
      setMsg({ ok: false, text: `发布失败：${e instanceof Error ? e.message : String(e)}。请确认 Token 对 windwings-products 仓库有 Contents 读写权限。` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="rounded-[18px] bg-white border border-black/[0.08] p-6 space-y-4">
        <h2 className="text-[19px] font-black">发布上线</h2>
        <ul className="text-[13px] text-[#64646b] space-y-1.5 list-disc pl-5">
          <li>发布会把全部内容（站点文案、文章、工具、档位）写入线上，所有访客可见。</li>
          <li>内容大小：<strong className={size > 800 ? 'text-[#C0262D]' : 'text-[#18181b]'}>{size} KB</strong>{size > 800 && '（偏大，多半是上传的图片太多，会拖慢打开速度）'}</li>
          <li>当前状态：{dirty ? '有未发布的修改' : '与线上一致'}</li>
        </ul>
        <label className="block space-y-1.5">
          <span className="text-[12px] font-bold text-[#64646b]">GitHub Token（仅保存在本机）</span>
          <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" className="w-full rounded-xl border border-black/15 px-3 py-2.5 font-mono text-[13px]" />
          <span className="block text-[11.5px] text-[#64646b]">
            在 GitHub 新建 Fine-grained Token：仓库选 Windwingslab/windwings-products，权限 Contents 设为 Read and write。
          </span>
        </label>
        {msg && <p className={`text-[13px] font-bold rounded-xl px-3 py-2 ${msg.ok ? 'bg-[#D1F48C] text-[#273416]' : 'bg-[#FFE3E3] text-[#C0262D]'}`}>{msg.text}</p>}
        <button type="button" disabled={busy} onClick={publish} className="ploy-btn-primary w-full !py-3.5 disabled:opacity-50">
          <UploadCloud className="w-4 h-4" />
          {busy ? '发布中…' : '发布到线上'}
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
                onImport(JSON.parse(await f.text()));
                setMsg({ ok: true, text: '已导入到草稿，确认无误后再发布。' });
              } catch {
                setMsg({ ok: false, text: '文件格式不正确。' });
              }
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => confirm('把草稿恢复为系统默认内容？（不影响线上，直到你再次发布）') && onImport(INITIAL_CMS_DB)}
          className="w-full py-3 rounded-full text-[13px] font-bold text-[#C0262D] hover:bg-[#FFE3E3]"
        >
          恢复系统默认内容
        </button>
      </div>
    </div>
  );
};
