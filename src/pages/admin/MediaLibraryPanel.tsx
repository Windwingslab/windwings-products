import React, { useEffect, useState } from 'react';
import {
  apiAdminDeleteMedia,
  apiAdminListMedia,
  apiAdminUploadMediaFile,
  isBackendOnline,
  MediaAssetItem,
  resolveApiUrl,
} from '../../services/api';
import { AccessTier, TIER_LABELS } from '../../content/siteCmsData';
import { UploadCloud, Video, Image as ImageIcon, Trash2, Copy, Check, ShieldCheck, AlertCircle } from 'lucide-react';

export function probeVideoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.onloadedmetadata = () => {
      const sec = Math.round(v.duration || 0);
      URL.revokeObjectURL(url);
      resolve(sec);
    };
    v.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    v.src = url;
  });
}

function fmtSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function fmtDuration(sec: number) {
  if (!sec) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const MediaLibraryPanel: React.FC = () => {
  const online = isBackendOnline();
  const [items, setItems] = useState<MediaAssetItem[]>([]);
  const [driver, setDriver] = useState('local');
  const [accessTier, setAccessTier] = useState<AccessTier>('pro');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = async () => {
    if (!online) return;
    try {
      const res = await apiAdminListMedia();
      setItems(res.items);
      setDriver(res.storageDriver);
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : '加载媒体库失败' });
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  const handleUpload = async (file: File) => {
    if (!online) {
      setMsg({ ok: false, text: '当前为静态预览模式。请启动后端或配置阿里云/Cloudflare 后端 API 后上传视频。' });
      return;
    }
    const isVideo = file.type.startsWith('video/');
    setUploading(true);
    setProgress(0);
    setMsg(null);
    try {
      const durationSec = isVideo ? await probeVideoDuration(file) : 0;
      await apiAdminUploadMediaFile(
        file,
        { kind: isVideo ? 'video' : 'image', accessTier, durationSec },
        (pct) => setProgress(pct)
      );
      setMsg({ ok: true, text: `上传成功：${file.name}（已进入加密存储，播放自动签发 5 分钟短时效防盗链票据）` });
      await load();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : '上传失败' });
    } finally {
      setUploading(false);
    }
  };

  if (!online) {
    return (
      <div className="rounded-[20px] bg-white border border-black/[0.08] p-8 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFFCC2] text-[#8A4B00] text-[12px] font-bold">
          <AlertCircle className="w-4 h-4" />
          当前为 GitHub Pages 静态预览模式
        </div>
        <h2 className="text-[22px] font-black">加密视频与媒体库（需连接后端）</h2>
        <p className="text-[14px] text-[#64646b] leading-relaxed max-w-2xl">
          为了防止课程视频被抓包盗链，并且绕开浏览器缓存与 GitHub 100MB 体积限制，视频上传统一通过后端直传到
          <strong>阿里云 OSS（国内私有 Bucket）</strong> 或 <strong>Cloudflare R2（海外节点）</strong>，并在播放时动态下发 5 分钟防盗链签名地址。
        </p>
        <p className="text-[13px] text-[#64646b] bg-[#F4F4F4] rounded-xl p-4 font-mono">
          本地启动测试：npm run server（端口 8787） + npm run dev（端口 5175）<br />
          线上部署：阿里云 ECS 部署 docker-compose.yml 后，在后台「风控与安全」里填入你的 API 域名即可立即上传视频。
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-[20px] bg-white border border-black/[0.08] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-black">加密视频与媒体库</h2>
            <p className="text-[13px] text-[#64646b] mt-0.5">
              当前存储引擎：<strong className="font-mono text-[#18181b]">{driver}</strong> · 付费视频绝不暴露永久直链，每次播放签发 5 分钟防盗链链接 + 用户浮动水印。
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D1F48C] text-[#273416] text-[12px] font-bold">
            <ShieldCheck className="w-4 h-4" /> 私有加密流媒体已开启
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-[#F4F4F4] rounded-2xl p-4">
          <label className="md:col-span-4 space-y-1 text-[12px]">
            <span className="font-bold text-[#64646b]">默认访问权限等级</span>
            <select
              value={accessTier}
              onChange={(e) => setAccessTier(e.target.value as AccessTier)}
              className="w-full bg-white border border-black/15 rounded-xl px-3 py-2.5 text-[13px] font-bold"
            >
              <option value="free">免费公开试看</option>
              <option value="starter">年费会员（¥268）解锁</option>
              <option value="pro">全课通永久（¥698）解锁</option>
              <option value="vip">黑金 VIP（¥3980）专享</option>
            </select>
          </label>

          <div className="md:col-span-8">
            <label className="flex flex-col sm:flex-row items-center justify-center gap-3 border-2 border-dashed border-black/20 hover:border-[#18181b] bg-white rounded-2xl p-5 cursor-pointer transition-colors">
              <UploadCloud className="w-6 h-6 text-[#18181b]" />
              <div className="text-center sm:text-left">
                <div className="text-[14px] font-black">点击上传课程视频（MP4 / WebM / MOV）或高清配图</div>
                <div className="text-[12px] text-[#64646b]">支持大文件流式直传（单文件最高 2GB），自动检测视频时长</div>
              </div>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime,image/*"
                disabled={uploading}
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUpload(f);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        {uploading && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-[12px] font-mono font-bold">
              <span>正在流式上传加密媒体...</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#F4F4F4] overflow-hidden">
              <div className="h-full bg-[#18181b] transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {msg && (
          <div className={`px-4 py-2.5 rounded-xl text-[13px] font-bold ${msg.ok ? 'bg-[#D1F48C] text-[#273416]' : 'bg-[#FFE3E3] text-[#C0262D]'}`}>
            {msg.text}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {items.map((item) => {
          const tier = TIER_LABELS[(item.accessTier as AccessTier) || 'free'] || TIER_LABELS.free;
          const src = item.previewUrl ? resolveApiUrl(item.previewUrl) : '';
          return (
            <div key={item.id} className="rounded-[20px] bg-white border border-black/[0.08] overflow-hidden flex flex-col">
              <div className="relative aspect-[16/9] bg-[#18181b] flex items-center justify-center">
                {item.kind === 'video' ? (
                  src ? (
                    <video src={src} controls controlsList="nodownload" className="w-full h-full object-contain bg-black" />
                  ) : (
                    <Video className="w-10 h-10 text-white/40" />
                  )
                ) : src ? (
                  <img src={src} alt={item.filename} className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-10 h-10 text-white/40" />
                )}
                <span className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] border ${tier.colorClass}`}>
                  {tier.label}
                </span>
                <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/70 text-white font-mono text-[10.5px]">
                  {item.kind === 'video' ? `视频 ${fmtDuration(item.durationSec)}` : '图片'}
                </span>
              </div>

              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-[14px] font-black truncate" title={item.filename}>{item.filename}</div>
                  <div className="text-[11.5px] font-mono text-[#64646b] mt-0.5">
                    {fmtSize(item.bytes)} · {item.storageDriver} · {item.createdAt.slice(0, 10)}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/[0.06]">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(item.id);
                      setCopiedId(item.id);
                      setTimeout(() => setCopiedId(null), 1600);
                    }}
                    className="px-3 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#FFFA64] text-[11.5px] font-mono font-bold inline-flex items-center gap-1"
                  >
                    {copiedId === item.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedId === item.id ? '已复制 ID' : `ID: ${item.id.slice(0, 12)}…`}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm(`确定删除媒体「${item.filename}」？已绑定该视频的课程将无法播放。`)) return;
                      await apiAdminDeleteMedia(item.id);
                      await load();
                    }}
                    className="p-1.5 rounded-lg text-[#C0262D] hover:bg-[#FFE3E3]"
                    title="删除媒体"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {!items.length && (
          <div className="md:col-span-2 xl:col-span-3 rounded-[20px] bg-white border border-black/[0.08] p-10 text-center text-[#64646b] text-[14px]">
            媒体库暂无文件，点击上方区域即可上传第一条课程视频或高清配图。
          </div>
        )}
      </div>
    </div>
  );
};
