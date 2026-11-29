import React, { useState } from 'react';
import { ArrowUp, ArrowDown, Trash2, Plus, ChevronDown, ChevronRight } from 'lucide-react';
import { compressImageFile } from '../pages/admin/PostsEditor';
import { apiAdminUploadMediaFile, isBackendOnline, resolveApiUrl } from '../services/api';

/** 字段中文名 */
const LABELS: Record<string, string> = {
  brand: '品牌', name: '名称', tagline: '副名 / 标语', home: '首页', hero: '首屏', eyebrow: '小标签', title: '标题',
  subtitle: '副标题', chips: '胶囊按钮', emoji: '图标', label: '文字', href: '链接', primaryCta: '主按钮',
  secondaryCta: '次按钮', gallery: '视觉展台', badge: '角标', image: '图片', sref: '风格码', pillars: '四大板块',
  items: '条目', tag: '标签', desc: '描述', workbench: '工作台', sliderBefore: '对比滑块 · 左侧文字',
  sliderAfter: '对比滑块 · 右侧文字', sliderImage: '对比滑块 · 图片', daily: '每日更新区', linkLabel: '链接文字',
  personas: '适合谁', pain: '痛点', outcome: '收获', path: '推荐方案', faq: '常见问题',
  q: '问题', a: '回答', closing: '页尾收尾区', promptText: '引导语', promptLink: '引导链接', pages: '其他页面',
  courses: '课程页', tools: '工具页', solo: '一人公司页', pricing: '价格页', comparison: '权益对比表',
  feature: '权益', starter: '年费档 (¥268)', pro: '3年全课通 (¥698)', vip: '黑金 VIP (¥3980)', about: '关于页', role: '身份',
  statementTitle: '自述标题', paragraphs: '自述段落', highlights: '要点', timeline: '履历', period: '周期展示文案',
  org: '机构', footer: '页脚', description: '简介', email: '邮箱', wechat: '微信 / 企业微信', copyright: '版权文字',
  id: 'ID（系统标识，不可改）', shortTitle: '卡片标题（单行）', englishName: '英文名', category: '分类', summary: '简介',
  coverImage: '封面图', features: '功能点', unlockTier: '解锁等级', unlockLabel: '解锁说明', directUrl: '直达链接',
  isBaseThree: '属于基础 3 款工具', type: '类型', spec: '规格', priceLabel: '价格说明', previewCode: '预览代码',
  price: '现价（元，活动期可随时改）', originalPrice: '划线原价（做活动锚定用，如 698，可留空）', promoBadge: '活动角标（如 限时特惠）',
  billingType: '计费类型（yearly 1年 / 3year 3年 / lifetime 永久）', featured: '标记为“主推方案”', ctaText: '按钮文字',
  purchaseUrl: '外部收款链接（留 TODO 则走微信支付/企业微信）',
  terms: '用户服务协议', privacy: '隐私政策', refund: '虚拟商品防白嫖与退款规则',
  updatedAt: '更新日期', sections: '条款章节', heading: '章节标题', body: '正文内容',
  version: '版本号（如 v1.0）', changelog: '更新日志', downloadUrl: '安装包下载链接（会员中心专属）',
  downloadAssetId: '或 OSS 媒体资产 ID', maxDevices: '最多绑定设备数（默认 2）',
  deliveryType: '交付方式（netdisk 网盘 / notion 模板 / oss_file 私有包）',
  deliveryUrl: '会员专属下载 / Notion 链接（公开页绝不泄露）',
  deliveryPasscode: '网盘提取码（选填）', deliveryNote: '领取使用说明',
  wecomContact: '风哥企业微信号', wecomQrImage: '风哥企微名片二维码', payQrImage: '微信/支付宝收款二维码',
  instructions: '下单付款指引文案（支持 {orderId} 自动替换单号）', wecomId: '社群对接企微号',
  qrImage: '社群活码 / 企微二维码', defaultTier: '默认解锁档位', accent: '专栏色系（pink / blue / green / yellow）',
};

const ENUMS: Record<string, { value: string; label: string }[]> = {
  unlockTier: [
    { value: 'free', label: 'free（免费公开）' },
    { value: 'starter', label: 'starter（年费会员）' },
    { value: 'pro', label: 'pro（3年全课通）' },
    { value: 'vip', label: 'vip（黑金 VIP）' },
  ],
  defaultTier: [
    { value: 'free', label: 'free（免费公开）' },
    { value: 'starter', label: 'starter（年费会员）' },
    { value: 'pro', label: 'pro（3年全课通）' },
    { value: 'vip', label: 'vip（黑金 VIP）' },
  ],
  accent: [
    { value: 'pink', label: 'pink（粉色角标）' },
    { value: 'blue', label: 'blue（蓝色角标）' },
    { value: 'green', label: 'green（绿色角标）' },
    { value: 'yellow', label: 'yellow（黄色角标）' },
  ],
  deliveryType: [
    { value: 'netdisk', label: 'netdisk（夸克/百度网盘+提取码）' },
    { value: 'notion', label: 'notion（Notion 模板复制链接）' },
    { value: 'oss_file', label: 'oss_file（阿里云 OSS 私有直链）' },
  ],
  billingType: [
    { value: 'yearly', label: 'yearly（按年订阅 · 1年有效期）' },
    { value: '3year', label: '3year（3年全课通 · 3年有效期）' },
    { value: 'lifetime', label: 'lifetime（一次买断 · 永久有效）' },
  ],
  category: [
    { value: 'AI 效率工具', label: 'AI 效率工具' },
    { value: 'AE 视觉插件', label: 'AE 视觉插件' },
    { value: '工作台系统', label: '工作台系统' },
  ],
  type: [
    { value: '纹理素材', label: '纹理素材' },
    { value: '风格码库', label: '风格码库' },
    { value: '提示词库', label: '提示词库' },
    { value: 'Notion 模板', label: 'Notion 模板' },
  ],
};

/** 字数上限（超出时提示，防止标题断行） */
const LIMITS: Record<string, number> = {
  'home.hero.title': 12,
  'home.hero.subtitle': 22,
  'home.hero.eyebrow': 24,
  'closing.title': 14,
};
function limitFor(path: string, key: string): number | undefined {
  if (LIMITS[path]) return LIMITS[path];
  if (key === 'title' || key === 'shortTitle') return 18;
  return undefined;
}

const isImageKey = (k: string) =>
  k === 'image' || k === 'coverImage' || k === 'sliderImage' || k === 'qrImage' || k === 'wecomQrImage' || k === 'payQrImage' || k.endsWith('Image');

const inputCls =
  'w-full bg-white border border-black/15 rounded-xl px-3 py-2 text-[13.5px] text-[#18181b] focus:outline-none focus:border-[#18181b]';

function labelOf(key: string) {
  return LABELS[key] || key;
}

function blankLike(sample: unknown): unknown {
  if (typeof sample === 'string') return '';
  if (typeof sample === 'number') return 0;
  if (typeof sample === 'boolean') return false;
  if (Array.isArray(sample)) return [];
  if (sample && typeof sample === 'object') {
    return Object.fromEntries(Object.entries(sample).map(([k, v]) => [k, k === 'id' ? `item-${Date.now().toString(36)}` : blankLike(v)]));
  }
  return '';
}

const ImageField: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex gap-3 items-start">
      <div className="w-28 aspect-[16/10] rounded-lg overflow-hidden bg-[#F4F4F4] border border-black/10 shrink-0">
        {value ? <img src={value.startsWith('/api/') ? resolveApiUrl(value) : value} alt="" className="w-full h-full object-cover" /> : null}
      </div>
      <div className="flex-1 space-y-2">
        <input className={inputCls} value={value.startsWith('data:') ? '（已上传本地图片）' : value} onChange={(e) => onChange(e.target.value)} placeholder="图片链接，或点下方上传" />
        <div className="flex items-center gap-2">
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (isBackendOnline()) {
                setBusy(true);
                try {
                  const res = await apiAdminUploadMediaFile(f, { kind: 'image', accessTier: 'free' });
                  onChange(res.publicUrl || res.previewUrl);
                } catch {
                  onChange(await compressImageFile(f, 1400));
                } finally {
                  setBusy(false);
                }
              } else {
                onChange(await compressImageFile(f, 1400));
              }
            }}
            className="text-[12px] file:mr-2 file:py-1 file:px-3 file:rounded-full file:border-0 file:bg-[#18181b] file:text-white file:text-[12px]"
          />
          {busy && <span className="text-[11.5px] font-bold text-[#5B8DEF]">上传云端中…</span>}
        </div>
      </div>
    </div>
  );
};

const StringField: React.FC<{ k: string; path: string; value: string; onChange: (v: string) => void }> = ({ k, path, value, onChange }) => {
  const limit = limitFor(path, k);
  const over = limit !== undefined && value.length > limit;
  const long = value.length > 40 || k === 'a' || k === 'desc' || k === 'summary' || k === 'description' || k === 'body';
  if (k === 'id') return <input className={`${inputCls} bg-[#F4F4F4]`} value={value} readOnly />;
  if (ENUMS[k]) {
    return (
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        {ENUMS[k].map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }
  return (
    <div className="space-y-1">
      {long ? (
        <textarea rows={k === 'body' ? 5 : 3} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
      {limit !== undefined && (
        <div className={`text-[11px] font-mono ${over ? 'text-[#C0262D] font-bold' : 'text-[#64646b]'}`}>
          {value.length}/{limit} 字{over ? ' · 超出建议长度，前台可能会断行' : ''}
        </div>
      )}
    </div>
  );
};

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="block space-y-1.5">
    <span className="text-[12px] font-bold text-[#64646b]">{label}</span>
    {children}
  </label>
);

function move<T>(arr: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

const ListControls: React.FC<{ onUp: () => void; onDown: () => void; onRemove: () => void }> = ({ onUp, onDown, onRemove }) => (
  <div className="flex items-center gap-1 shrink-0">
    <button type="button" onClick={onUp} className="p-1.5 rounded-lg hover:bg-[#F4F4F4]" title="上移">
      <ArrowUp className="w-3.5 h-3.5" />
    </button>
    <button type="button" onClick={onDown} className="p-1.5 rounded-lg hover:bg-[#F4F4F4]" title="下移">
      <ArrowDown className="w-3.5 h-3.5" />
    </button>
    <button type="button" onClick={onRemove} className="p-1.5 rounded-lg hover:bg-[#FFE3E3] text-[#C0262D]" title="删除">
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  </div>
);

const ObjectItem: React.FC<{ value: Record<string, unknown>; path: string; index: number; onChange: (v: unknown) => void; controls: React.ReactNode }> = ({
  value,
  path,
  index,
  onChange,
  controls,
}) => {
  const [open, setOpen] = useState(false);
  const preview = Object.entries(value).find(([k, v]) => typeof v === 'string' && k !== 'id' && !isImageKey(k) && v)?.[1] as string | undefined;
  return (
    <div className="rounded-2xl border border-black/10 bg-white">
      <div className="flex items-center gap-2 px-3 py-2">
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex-1 flex items-center gap-2 text-left min-w-0">
          {open ? <ChevronDown className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
          <span className="font-mono text-[11px] text-[#64646b]">#{index + 1}</span>
          <span className="text-[13.5px] font-bold truncate">{preview || '（未填写）'}</span>
        </button>
        {controls}
      </div>
      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-black/[0.06]">
          <FieldEditor value={value} path={path} onChange={onChange} />
        </div>
      )}
    </div>
  );
};

export const FieldEditor: React.FC<{ value: unknown; onChange: (v: unknown) => void; path?: string; fieldKey?: string }> = ({
  value,
  onChange,
  path = '',
  fieldKey = '',
}) => {
  if (typeof value === 'string') {
    return isImageKey(fieldKey) ? (
      <ImageField value={value} onChange={onChange} />
    ) : (
      <StringField k={fieldKey} path={path} value={value} onChange={onChange} />
    );
  }
  if (typeof value === 'number') {
    return <input type="number" className={inputCls} value={value} onChange={(e) => onChange(Number(e.target.value))} />;
  }
  if (typeof value === 'boolean') {
    return (
      <input type="checkbox" className="w-5 h-5 accent-[#18181b]" checked={value} onChange={(e) => onChange(e.target.checked)} />
    );
  }
  if (Array.isArray(value)) {
    const sample = value[0];
    const isObj = sample && typeof sample === 'object';
    return (
      <div className="space-y-2">
        {value.map((item, i) => {
          const controls = (
            <ListControls
              onUp={() => onChange(move(value, i, -1))}
              onDown={() => onChange(move(value, i, 1))}
              onRemove={() => onChange(value.filter((_, j) => j !== i))}
            />
          );
          const setItem = (v: unknown) => onChange(value.map((x, j) => (j === i ? v : x)));
          return isObj ? (
            <ObjectItem key={i} value={item as Record<string, unknown>} path={path} index={i} onChange={setItem} controls={controls} />
          ) : (
            <div key={i} className="flex items-start gap-2">
              <div className="flex-1">
                <FieldEditor value={item} path={path} fieldKey={fieldKey} onChange={setItem} />
              </div>
              {controls}
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => onChange([...value, sample !== undefined ? blankLike(sample) : ''])}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F4F4] hover:bg-[#FFFA64] text-[12.5px] font-bold"
        >
          <Plus className="w-3.5 h-3.5" />
          添加一项
        </button>
      </div>
    );
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return (
      <div className="space-y-4">
        {Object.entries(obj).map(([k, v]) => {
          const childPath = path ? `${path}.${k}` : k;
          const setChild = (nv: unknown) => onChange({ ...obj, [k]: nv });
          const nested = (v && typeof v === 'object' && !Array.isArray(v)) || (Array.isArray(v) && v.length > 0 && typeof v[0] === 'object');
          if (nested) {
            return (
              <fieldset key={k} className="rounded-2xl border border-black/10 bg-[#FAFAFA] p-4 space-y-3">
                <legend className="px-2 text-[13px] font-black">{labelOf(k)}</legend>
                <FieldEditor value={v} path={childPath} fieldKey={k} onChange={setChild} />
              </fieldset>
            );
          }
          return (
            <Row key={k} label={labelOf(k)}>
              <FieldEditor value={v} path={childPath} fieldKey={k} onChange={setChild} />
            </Row>
          );
        })}
      </div>
    );
  }
  return null;
};
