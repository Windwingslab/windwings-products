import React, { useEffect, useState } from 'react';
import { SiteCmsDatabase, TIER_LABELS, TIER_RANK } from '../content/siteCmsData';
import { MemberUser, OrderRecord, ToolLicenseRecord, listOrders, logout, PLAN_NAMES, getAnonId, emitSession } from '../services/store';
import {
  ApiError,
  apiChangeUserPassword,
  apiClaimAsset,
  apiClaimCommunity,
  apiClaimToolLicense,
  apiFetchMe,
  apiLogoutUser,
  apiRedeemCode,
  apiRevokeUserSession,
  isBackendOnline,
  resolveMediaUrl,
  UserSessionItem,
} from '../services/api';
import { navigate } from '../services/route';
import {
  ArrowRight,
  LogOut,
  KeyRound,
  Lock,
  Unlock,
  Copy,
  Check,
  Download,
  Layers,
  Users,
  Laptop,
  Ticket,
  ShieldCheck,
  ExternalLink,
  Trash2,
} from 'lucide-react';

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: '待确认', cls: 'bg-[#FFFCC2] text-[#9A6B00]' },
  paid: { label: '已开通', cls: 'bg-[#D1F48C] text-[#273416]' },
  refunded: { label: '已退款', cls: 'bg-[#F4F4F4] text-[#64646b]' },
};

interface ClaimedAssetPayload {
  id: string;
  shortTitle: string;
  deliveryType: string;
  deliveryUrl: string;
  deliveryPasscode: string;
  deliveryNote: string;
}

interface ClaimedCommunityPayload {
  title: string;
  subtitle: string;
  wecomId: string;
  qrImage: string;
  instructions: string;
}

export const MemberPage: React.FC<{
  cms: SiteCmsDatabase;
  session: MemberUser | null;
  onAuthRefresh?: () => Promise<void>;
}> = ({ cms, session, onAuthRefresh }) => {
  const online = isBackendOnline();
  const [serverOrders, setServerOrders] = useState<OrderRecord[]>([]);
  const [licenses, setLicenses] = useState<ToolLicenseRecord[]>([]);
  const [userSessions, setUserSessions] = useState<UserSessionItem[]>([]);
  const [claimedAssetIds, setClaimedAssetIds] = useState<string[]>([]);
  const [claimedAssetsMap, setClaimedAssetsMap] = useState<Record<string, ClaimedAssetPayload>>({});
  const [communityCards, setCommunityCards] = useState<Record<'starter' | 'vip', ClaimedCommunityPayload | null>>({ starter: null, vip: null });

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [toast, setToast] = useState(() => {
    const saved = sessionStorage.getItem('fry_login_toast') || '';
    if (saved) sessionStorage.removeItem('fry_login_toast');
    return saved;
  });

  // Quick redeem in Member Center
  const [codeInput, setCodeInput] = useState('');
  const [codeBusy, setCodeBusy] = useState(false);

  // Change password state
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const loadMe = async () => {
    if (!online) return;
    try {
      const data = await apiFetchMe();
      setServerOrders((data.orders || []) as unknown as OrderRecord[]);
      setLicenses((data.licenses || []) as unknown as ToolLicenseRecord[]);
      setUserSessions(data.sessions || []);
      setClaimedAssetIds(data.claimedAssetIds || []);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    void loadMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, session?.id]);

  if (!session) {
    return (
      <div className="pt-[160px] pb-20 px-4 text-center space-y-4">
        <h1 className="text-[28px] font-black">请先登录</h1>
        <a href="#/login?next=/me" className="ploy-btn-primary">
          登录 / 注册
          <ArrowRight className="w-4 h-4" />
        </a>
      </div>
    );
  }

  const orders = online ? serverOrders : listOrders().filter((o) => o.userId === session.id).reverse();
  const tier = TIER_LABELS[session.tier];
  const expires = session.isLifetime ? '永久有效' : session.tierExpiresAt ? `有效期至 ${new Date(session.tierExpiresAt).toLocaleDateString('zh-CN')}` : null;

  const tools = cms.tools.map((t) => ({
    ...t,
    unlocked: TIER_RANK[session.tier] >= TIER_RANK[t.unlockTier],
    license: licenses.find((l) => l.tool_id === t.id),
  }));

  const assets = cms.assets.map((a) => ({
    ...a,
    unlocked: TIER_RANK[session.tier] >= TIER_RANK[a.unlockTier],
    claimedBefore: claimedAssetIds.includes(a.id),
    revealed: claimedAssetsMap[a.id],
  }));

  const copyText = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleClaimTool = async (toolId: string) => {
    if (!online) return alert('工具授权码发放需要连接加密后端服务后启用。');
    setClaimingId(`tool:${toolId}`);
    try {
      await apiClaimToolLicense(toolId, false);
      await loadMe();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CONSUMPTION_CONFIRM_REQUIRED') {
        if (confirm(err.message)) {
          await apiClaimToolLicense(toolId, true);
          await loadMe();
        }
      } else {
        alert(err instanceof Error ? err.message : '领取授权码失败');
      }
    } finally {
      setClaimingId(null);
    }
  };

  const handleClaimAsset = async (assetId: string) => {
    if (!online) return alert('素材交付领取需要连接加密后端服务。');
    setClaimingId(`asset:${assetId}`);
    try {
      const res = await apiClaimAsset(assetId, false);
      setClaimedAssetsMap((m) => ({ ...m, [assetId]: res.asset }));
      await loadMe();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CONSUMPTION_CONFIRM_REQUIRED') {
        if (confirm(err.message)) {
          const res = await apiClaimAsset(assetId, true);
          setClaimedAssetsMap((m) => ({ ...m, [assetId]: res.asset }));
          await loadMe();
        }
      } else {
        alert(err instanceof Error ? err.message : '领取素材失败');
      }
    } finally {
      setClaimingId(null);
    }
  };

  const handleClaimCommunity = async (groupTier: 'starter' | 'vip') => {
    if (!online) return alert('社群活码领取需要连接加密后端服务。');
    setClaimingId(`comm:${groupTier}`);
    try {
      const res = await apiClaimCommunity(groupTier, false);
      setCommunityCards((c) => ({ ...c, [groupTier]: res.community }));
      await loadMe();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CONSUMPTION_CONFIRM_REQUIRED') {
        if (confirm(err.message)) {
          const res = await apiClaimCommunity(groupTier, true);
          setCommunityCards((c) => ({ ...c, [groupTier]: res.community }));
          await loadMe();
        }
      } else {
        alert(err instanceof Error ? err.message : '获取社群入口失败');
      }
    } finally {
      setClaimingId(null);
    }
  };

  const handleQuickRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    if (!confirm('确认使用该兑换码开通会员？兑换即视为同意《用户协议》与《虚拟商品防白嫖与退款规则》。')) return;
    setCodeBusy(true);
    try {
      const res = await apiRedeemCode(codeInput.trim(), true, getAnonId());
      setCodeInput('');
      if (onAuthRefresh) await onAuthRefresh();
      await loadMe();
      emitSession();
      setToast(`兑换成功！已开通「${String((res.order as { planName?: string })?.planName || '会员权益')}」。`);
    } catch (err) {
      alert(err instanceof Error ? err.message : '兑换失败');
    } finally {
      setCodeBusy(false);
    }
  };

  return (
    <div className="pt-[120px] sm:pt-[140px] pb-14 px-4 sm:px-6">
      <div className="max-w-[1140px] mx-auto space-y-6">
        {toast && (
          <div className="rounded-2xl bg-[#D1F48C] border border-[#7CB518]/30 px-5 py-3 text-[13.5px] font-bold text-[#273416] flex items-center justify-between">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast('')} className="text-[12px] opacity-70 hover:opacity-100">✕</button>
          </div>
        )}

        {/* Top Identity Banner */}
        <section className="rounded-[28px] bg-[#18181b] text-white p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-white/55 text-[13px]">你好，{session.nickname}</p>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-[13px] border ${tier.colorClass}`}>{session.tier === 'free' ? '免费用户' : tier.label}</span>
              {expires && <span className="text-[13px] text-[#FFFA64] font-bold">{expires}</span>}
            </div>
            <p className="text-white/50 text-[12px] font-mono">
              {session.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')} · 单账号限 2 台设备同时在线
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {online && (
              <form onSubmit={handleQuickRedeem} className="flex items-center gap-1.5 bg-white/10 rounded-full p-1 pl-3">
                <Ticket className="w-3.5 h-3.5 text-[#FFFA64] shrink-0" />
                <input
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="输入兑换码秒开…"
                  className="bg-transparent text-[12.5px] font-mono text-white placeholder:text-white/45 outline-none w-36 sm:w-44"
                />
                <button type="submit" disabled={codeBusy} className="px-3 py-1.5 rounded-full bg-[#FFFA64] text-[#18181b] text-[12px] font-black">
                  {codeBusy ? '核销中' : '兑换'}
                </button>
              </form>
            )}
            <a href="#/pricing" className="ploy-btn-secondary !py-2.5 !px-5 !text-[13px]">
              {session.tier === 'free' ? '开通会员' : '补差价升级 / 续费'}
            </a>
            <button
              type="button"
              onClick={async () => {
                if (online) {
                  await apiLogoutUser().catch(() => {});
                  if (onAuthRefresh) await onAuthRefresh();
                } else {
                  logout();
                }
                navigate('/');
              }}
              className="px-4 py-2.5 rounded-full border border-white/20 text-[13px] font-bold inline-flex items-center gap-1.5 hover:bg-white/10"
            >
              <LogOut className="w-4 h-4" />
              退出
            </button>
          </div>
        </section>

        {/* Row 1: Tools Delivery + Orders */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 ploy-section-island p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[20px] font-black">我的自研工具与正版授权</h2>
              <span className="text-[11.5px] font-mono text-[#64646b]">联网核验 · 每码限绑 2 台电脑</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {tools.map((t) => (
                <div key={t.id} className={`rounded-2xl p-4 border space-y-3 ${t.unlocked ? 'border-black/10 bg-white' : 'border-dashed border-black/15 bg-[#F4F4F4]'}`}>
                  <div className="flex items-center gap-3">
                    <img src={resolveMediaUrl(t.coverImage)} alt="" className={`w-14 h-10 rounded-lg object-cover ${t.unlocked ? '' : 'grayscale opacity-60'}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-bold truncate flex items-center gap-1.5">
                        <span className="truncate">{t.shortTitle}</span>
                        {t.version && <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F4F4F4] text-[#64646b]">{t.version}</span>}
                      </div>
                      <div className="text-[11.5px] text-[#64646b] truncate">{t.unlocked ? '已具备使用权' : t.unlockLabel}</div>
                    </div>
                    {t.unlocked ? <Unlock className="w-4 h-4 text-[#7CB518] shrink-0" /> : <Lock className="w-4 h-4 text-[#64646b] shrink-0" />}
                  </div>

                  {t.unlocked && (
                    t.license ? (
                      <div className="space-y-2">
                        <div className="rounded-xl bg-[#F4F4F4] px-3 py-2 flex items-center justify-between gap-2">
                          <code className="font-mono text-[11px] font-bold truncate">{t.license.license_key}</code>
                          <button
                            type="button"
                            onClick={() => copyText(t.license!.license_key)}
                            className="text-[11px] font-bold text-[#18181b] inline-flex items-center gap-1 shrink-0"
                          >
                            {copiedKey === t.license.license_key ? <Check className="w-3.5 h-3.5 text-[#7CB518]" /> : <Copy className="w-3.5 h-3.5" />}
                            {copiedKey === t.license.license_key ? '已复制' : '复制'}
                          </button>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[#64646b]">
                          <span>
                            已绑设备：<strong className="text-[#18181b]">{t.license.devices?.length || 0} / {t.license.maxDevices || 2}</strong> 台
                          </span>
                          {t.license.downloadUrl ? (
                            <a
                              href={resolveMediaUrl(t.license.downloadUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-[#18181b] bg-[#FFFA64] px-2.5 py-1 rounded-full"
                            >
                              <Download className="w-3 h-3" /> 下载安装包
                            </a>
                          ) : (
                            <span className="text-[10.5px]">安装包请见社群置顶</span>
                          )}
                        </div>
                        {t.license.changelog && <p className="text-[11px] text-[#64646b] leading-relaxed">{t.license.changelog}</p>}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={claimingId === `tool:${t.id}`}
                        onClick={() => void handleClaimTool(t.id)}
                        className="w-full py-2 rounded-xl bg-[#18181b] text-white text-[12px] font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#FFFA64]" />
                        {claimingId === `tool:${t.id}` ? '生成中…' : '领取正版授权码与安装包'}
                      </button>
                    )
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="lg:col-span-5 ploy-section-island p-6 sm:p-8 space-y-4">
            <h2 className="text-[20px] font-black">我的订单</h2>
            {orders.length === 0 ? (
              <p className="text-[14px] text-[#64646b]">还没有订单。</p>
            ) : (
              <ul className="space-y-2.5">
                {orders.map((o) => (
                  <li key={o.id} className="rounded-2xl bg-[#F4F4F4] p-4 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[14px] font-bold truncate">{o.planName || PLAN_NAMES[o.planId]}</div>
                        <div className="text-[11.5px] font-mono text-[#64646b]">
                          {o.id} · {new Date(o.createdAt).toLocaleDateString('zh-CN')}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[15px] font-black tabular-nums">¥{o.amount}</div>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${STATUS[o.status].cls}`}>{STATUS[o.status].label}</span>
                      </div>
                    </div>
                    {o.paymentNote && <div className="text-[11.5px] text-[#18181b]/75">付款备注：{o.paymentNote}</div>}
                    {o.status === 'paid' && (
                      <div className="text-[11.5px] text-[#64646b] border-t border-black/[0.06] pt-2">
                        {o.consumedAt ? `数字权益已消费交付（累计解锁 ${o.consumptionCount || 1} 次）` : '当前处于 7 天零消费保护期（未解锁任何付费权益）'}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {orders.some((o) => o.status === 'pending') && (
              <p className="text-[12.5px] text-[#9A6B00] bg-[#FFFCC2] rounded-xl px-4 py-3">
                待确认订单：企业微信付款后把订单号发给风哥企微 {cms.site.footer.wechat}，核对后秒开。
              </p>
            )}
          </section>
        </div>

        {/* Row 2: Assets Vault Delivery + Tiered Community Access */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 ploy-section-island p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[20px] font-black inline-flex items-center gap-2">
                <Layers className="w-5 h-5" /> 我的高审美素材资产库
              </h2>
              <span className="text-[12px] text-[#64646b]">按会员档位一键领取</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {assets.map((a) => (
                <div key={a.id} className={`rounded-2xl p-4 border space-y-2.5 ${a.unlocked ? 'border-black/10 bg-white' : 'border-dashed border-black/15 bg-[#F4F4F4]'}`}>
                  <div className="flex items-center gap-3">
                    <img src={resolveMediaUrl(a.coverImage)} alt="" className={`w-14 h-10 rounded-lg object-cover ${a.unlocked ? '' : 'grayscale opacity-60'}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-bold truncate">{a.shortTitle}</div>
                      <div className="text-[11px] text-[#64646b] truncate">{a.type} · {a.priceLabel}</div>
                    </div>
                  </div>

                  {a.unlocked ? (
                    a.revealed ? (
                      <div className="rounded-xl bg-[#F4F4F4] p-3 space-y-1.5 text-[12px]">
                        {a.revealed.deliveryUrl ? (
                          <a
                            href={resolveMediaUrl(a.revealed.deliveryUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-black text-[#18181b] underline"
                          >
                            打开下载 / 模板入口 <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <div className="text-[#64646b]">已登记领取，请在风哥社群获取最新网盘链接。</div>
                        )}
                        {a.revealed.deliveryPasscode && (
                          <div className="flex items-center justify-between bg-white rounded-lg px-2.5 py-1.5 font-mono text-[11.5px]">
                            <span>提取码：{a.revealed.deliveryPasscode}</span>
                            <button type="button" onClick={() => copyText(a.revealed!.deliveryPasscode)} className="font-bold text-[#18181b]">
                              {copiedKey === a.revealed.deliveryPasscode ? '已复制' : '复制'}
                            </button>
                          </div>
                        )}
                        {a.revealed.deliveryNote && <p className="text-[11px] text-[#64646b]">{a.revealed.deliveryNote}</p>}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={claimingId === `asset:${a.id}`}
                        onClick={() => void handleClaimAsset(a.id)}
                        className="w-full py-2 rounded-xl bg-[#18181b] text-[#FFFA64] text-[12px] font-bold"
                      >
                        {claimingId === `asset:${a.id}` ? '获取中…' : a.claimedBefore ? '查看已领取入口' : '领取下载链接与提取码'}
                      </button>
                    )
                  ) : (
                    <a href="#/pricing" className="block w-full text-center py-2 rounded-xl border border-black/15 text-[12px] font-bold text-[#64646b] hover:text-[#18181b]">
                      升级至「{TIER_LABELS[a.unlockTier].label}」解锁
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Tiered Community Access */}
          <section className="lg:col-span-5 ploy-section-island p-6 sm:p-8 space-y-4">
            <h2 className="text-[20px] font-black inline-flex items-center gap-2">
              <Users className="w-5 h-5" /> 我的专属社群通道
            </h2>
            {(['starter', 'vip'] as const).map((groupTier) => {
              const unlocked = TIER_RANK[session.tier] >= TIER_RANK[groupTier];
              const card = communityCards[groupTier];
              const label = groupTier === 'vip' ? '风哥私域 · 黑金 VIP 闭门群' : '每日选题与高审美灵感社群';
              return (
                <div key={groupTier} className={`rounded-2xl p-4 border space-y-3 ${unlocked ? 'bg-white border-black/10' : 'bg-[#F4F4F4] border-dashed border-black/15'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[14.5px] font-black">{card?.title || label}</div>
                      <div className="text-[11.5px] text-[#64646b]">
                        {groupTier === 'vip' ? '黑金 VIP（¥3,980）专享' : '年费会员（¥268）及以上可进'}
                      </div>
                    </div>
                    {unlocked ? <Unlock className="w-4 h-4 text-[#7CB518]" /> : <Lock className="w-4 h-4 text-[#64646b]" />}
                  </div>

                  {unlocked ? (
                    card ? (
                      <div className="rounded-xl bg-[#F6F6F4] p-3.5 space-y-2.5 text-[12.5px]">
                        {card.qrImage && (
                          <img src={resolveMediaUrl(card.qrImage)} alt={card.title} className="w-40 h-40 object-contain rounded-xl bg-white border border-black/10 mx-auto" />
                        )}
                        <p className="text-[#18181b]/80 leading-relaxed">{card.instructions}</p>
                        <div className="flex items-center justify-between bg-white rounded-xl px-3 py-2 font-mono text-[12px]">
                          <span>企微：{card.wecomId}</span>
                          <button type="button" onClick={() => copyText(card.wecomId)} className="font-bold text-[#18181b]">
                            {copiedKey === card.wecomId ? '已复制' : '复制'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={claimingId === `comm:${groupTier}`}
                        onClick={() => void handleClaimCommunity(groupTier)}
                        className="w-full py-2.5 rounded-xl bg-[#18181b] text-[#FFFA64] text-[12.5px] font-black"
                      >
                        {claimingId === `comm:${groupTier}` ? '读取中…' : '领取入群二维码与企微方式'}
                      </button>
                    )
                  ) : (
                    <a href="#/pricing" className="block text-center py-2 rounded-xl border border-black/15 text-[12px] font-bold text-[#64646b]">
                      开通对应档位后领取 →
                    </a>
                  )}
                </div>
              );
            })}
          </section>
        </div>

        {/* Row 3: Active Devices (Max 2) & Change Password */}
        {online && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 ploy-section-island p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-black inline-flex items-center gap-2">
                  <Laptop className="w-5 h-5" /> 当前在线设备（{userSessions.length} / 2 台）
                </h2>
                <span className="text-[11.5px] text-[#64646b]">第 3 台设备登录将自动挤掉最早设备</span>
              </div>
              <ul className="space-y-2">
                {userSessions.map((s) => (
                  <li key={s.id} className="rounded-xl bg-[#F4F4F4] px-4 py-3 flex items-center justify-between gap-3 text-[13px]">
                    <div>
                      <div className="font-bold flex items-center gap-2">
                        {s.deviceLabel}
                        {s.isCurrent && <span className="px-2 py-0.5 rounded-full bg-[#D1F48C] text-[#273416] text-[10.5px]">当前设备</span>}
                      </div>
                      <div className="text-[11.5px] font-mono text-[#64646b]">
                        IP {s.ip} · 最近活跃 {new Date(s.lastSeenAt).toLocaleString('zh-CN', { hour12: false })}
                      </div>
                    </div>
                    {!s.isCurrent && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRevokeUserSession(s.id);
                          await loadMe();
                        }}
                        className="px-3 py-1 rounded-full border border-[#C0262D]/30 text-[#C0262D] text-[11.5px] font-bold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> 下线
                      </button>
                    )}
                  </li>
                ))}
                {!userSessions.length && <li className="text-[13px] text-[#64646b]">暂无设备会话记录。</li>}
              </ul>
            </section>

            <section className="lg:col-span-5 ploy-section-island p-6 sm:p-8 space-y-4">
              <h2 className="text-[18px] font-black inline-flex items-center gap-2">
                <ShieldCheck className="w-5 h-5" /> 修改登录密码
              </h2>
              <form
                className="space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setPwMsg(null);
                  try {
                    await apiChangeUserPassword(curPw, newPw);
                    setCurPw('');
                    setNewPw('');
                    setPwMsg({ ok: true, text: '密码已修改成功，其他设备已自动下线。' });
                    await loadMe();
                  } catch (err) {
                    setPwMsg({ ok: false, text: err instanceof Error ? err.message : '修改失败' });
                  }
                }}
              >
                <input
                  type="password"
                  value={curPw}
                  onChange={(e) => setCurPw(e.target.value)}
                  placeholder="当前密码"
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-[13.5px] outline-none focus:border-[#18181b]"
                />
                <input
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="新密码（至少 8 位字符）"
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-[13.5px] outline-none focus:border-[#18181b]"
                />
                {pwMsg && (
                  <p className={`text-[12.5px] font-bold px-3 py-2 rounded-xl ${pwMsg.ok ? 'bg-[#D1F48C] text-[#273416]' : 'bg-[#FFE3E3] text-[#C0262D]'}`}>
                    {pwMsg.text}
                  </p>
                )}
                <button type="submit" className="ploy-btn-primary !py-2.5 !px-5 !text-[13px]">
                  更新登录密码
                </button>
              </form>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
