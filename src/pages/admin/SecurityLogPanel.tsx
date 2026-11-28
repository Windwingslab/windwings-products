import React, { useEffect, useState } from 'react';
import {
  apiAdminChangePassword,
  apiAdminFreezeMember,
  apiAdminGetSecurity,
  apiAdminResolveAlert,
  getApiBase,
  isBackendOnline,
  probeBackend,
  setApiBase,
} from '../../services/api';
import { ShieldAlert, ShieldCheck, KeyRound, Server, CheckCircle2, Ban } from 'lucide-react';

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString('zh-CN', { hour12: false }) : '—');

export const SecurityLogPanel: React.FC = () => {
  const online = isBackendOnline();
  const [alerts, setAlerts] = useState<Record<string, unknown>[]>([]);
  const [accessLogs, setAccessLogs] = useState<Record<string, unknown>[]>([]);
  const [auditLogs, setAuditLogs] = useState<Record<string, unknown>[]>([]);
  const [riskLimits, setRiskLimits] = useState<Record<string, number>>({});
  const [apiUrlInput, setApiUrlInput] = useState(() => getApiBase());
  const [apiMsg, setApiMsg] = useState('');

  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = async () => {
    if (!online) return;
    try {
      const data = await apiAdminGetSecurity();
      setAlerts(data.alerts || []);
      setAccessLogs(data.accessLogs || []);
      setAuditLogs(data.auditLogs || []);
      setRiskLimits(data.riskLimits || {});
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  return (
    <div className="space-y-6">
      {/* 后端 API 连接配置 + 管理员改密 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[20px] bg-white border border-black/[0.08] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Server className="w-5 h-5" />
            <h2 className="text-[18px] font-black">阿里云 / Cloudflare 后端连接</h2>
          </div>
          <p className="text-[13px] text-[#64646b]">
            状态：
            {online ? (
              <span className="ml-1 font-bold text-[#273416] bg-[#D1F48C] px-2.5 py-0.5 rounded-full">已连接真实加密后端</span>
            ) : (
              <span className="ml-1 font-bold text-[#8A4B00] bg-[#FFFCC2] px-2.5 py-0.5 rounded-full">静态预览模式（未连后端）</span>
            )}
          </p>
          <label className="block space-y-1 text-[12px]">
            <span className="font-bold text-[#64646b]">自定义后端 API 域名（同域部署时留空即可）</span>
            <div className="flex gap-2">
              <input
                type="text"
                value={apiUrlInput}
                onChange={(e) => setApiUrlInput(e.target.value)}
                placeholder="例如 https://api.fengrenyuan.cn"
                className="flex-1 rounded-xl border border-black/15 px-3 py-2 font-mono text-[13px]"
              />
              <button
                type="button"
                onClick={async () => {
                  setApiBase(apiUrlInput);
                  const h = await probeBackend(true);
                  setApiMsg(h.online ? '✓ 连接成功，请刷新页面载入实时后端数据。' : '未探测到 /api/health，请检查后端是否启动或 CORS 域名配置。');
                }}
                className="px-4 py-2 rounded-xl bg-[#18181b] text-white text-[13px] font-bold shrink-0"
              >
                保存并检测
              </button>
            </div>
          </label>
          {apiMsg && <p className="text-[12.5px] font-bold text-[#18181b] bg-[#F4F4F4] rounded-xl px-3 py-2">{apiMsg}</p>}
        </div>

        <div className="rounded-[20px] bg-white border border-black/[0.08] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5" />
            <h2 className="text-[18px] font-black">管理员登录口令安全</h2>
          </div>
          {online ? (
            <form
              className="space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                setPassMsg(null);
                try {
                  await apiAdminChangePassword(curPass, newPass);
                  setPassMsg({ ok: true, text: '管理员口令已加密更新（scrypt 不可逆哈希）。' });
                  setCurPass('');
                  setNewPass('');
                } catch (err) {
                  setPassMsg({ ok: false, text: err instanceof Error ? err.message : '修改失败' });
                }
              }}
            >
              <input
                type="password"
                value={curPass}
                onChange={(e) => setCurPass(e.target.value)}
                placeholder="输入当前口令"
                className="w-full rounded-xl border border-black/15 px-3 py-2 text-[13px]"
              />
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="输入新口令（至少 10 位）"
                className="w-full rounded-xl border border-black/15 px-3 py-2 text-[13px]"
              />
              {passMsg && (
                <p className={`text-[12.5px] font-bold px-3 py-2 rounded-xl ${passMsg.ok ? 'bg-[#D1F48C] text-[#273416]' : 'bg-[#FFE3E3] text-[#C0262D]'}`}>
                  {passMsg.text}
                </p>
              )}
              <button type="submit" className="ploy-btn-primary !py-2.5 !px-5 !text-[13px]">
                更新管理员口令
              </button>
            </form>
          ) : (
            <p className="text-[13px] text-[#64646b]">连接真实后端后可在此直接修改数据库中的管理员加密口令。</p>
          )}
        </div>
      </div>

      {/* 防护参数摘要 */}
      <div className="rounded-[20px] bg-[#18181b] text-white p-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <div className="text-[11.5px] text-white/55">反扒站小时上限</div>
          <div className="text-[24px] font-black mt-1">{riskLimits.maxUnlocksPerHour ?? 15} 篇/时</div>
        </div>
        <div>
          <div className="text-[11.5px] text-white/55">反扒站单日上限</div>
          <div className="text-[24px] font-black mt-1">{riskLimits.maxUnlocksPerDay ?? 40} 篇/天</div>
        </div>
        <div>
          <div className="text-[11.5px] text-white/55">加密视频签名寿命</div>
          <div className="text-[24px] font-black mt-1">{Math.round((riskLimits.videoTicketTtlSec ?? 300) / 60)} 分钟</div>
        </div>
        <div>
          <div className="text-[11.5px] text-white/55">零消费保护期</div>
          <div className="text-[24px] font-black mt-1">{riskLimits.refundWindowDays ?? 7} 天</div>
        </div>
      </div>

      {/* 反敌台高频风控告警 */}
      <div className="rounded-[20px] bg-white border border-black/[0.08] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[17px] font-black inline-flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#C0262D]" />
            反敌台 / 异常批量扒取风控告警（{alerts.filter((a) => !a.resolved).length} 条未处理）
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead className="bg-[#F4F4F4] text-[12px] text-[#64646b]">
              <tr>
                <th className="text-left px-3 py-2">时间</th>
                <th className="text-left">账号</th>
                <th className="text-left">告警详情</th>
                <th className="text-left">IP</th>
                <th className="text-right pr-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((a) => (
                <tr key={String(a.id)} className="border-t border-black/[0.06]">
                  <td className="px-3 py-2.5 text-[12px]">{fmt(String(a.created_at))}</td>
                  <td className="font-mono text-[12px]">{String(a.phone || a.user_id)}</td>
                  <td className="text-[12.5px]">{String(a.detail)}</td>
                  <td className="font-mono text-[12px] text-[#64646b]">{String(a.ip)}</td>
                  <td className="text-right pr-3 space-x-1.5">
                    {!a.resolved ? (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm('确认立即冻结该账号？冻结后该账号将无法解锁任何付费课程与视频。')) return;
                            await apiAdminFreezeMember(String(a.user_id), true, '异常批量扒取自动风控冻结');
                            await apiAdminResolveAlert(String(a.id));
                            await load();
                          }}
                          className="px-2.5 py-1 rounded-full bg-[#C0262D] text-white text-[11.5px] font-bold inline-flex items-center gap-1"
                        >
                          <Ban className="w-3 h-3" /> 冻结账号
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiAdminResolveAlert(String(a.id));
                            await load();
                          }}
                          className="px-2.5 py-1 rounded-full border border-black/15 text-[11.5px] font-bold"
                        >
                          忽略
                        </button>
                      </>
                    ) : (
                      <span className="text-[11.5px] text-[#3E7B0F] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> 已处理
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {!alerts.length && (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-[#64646b]">
                    <ShieldCheck className="w-4 h-4 inline mr-1.5 text-[#3E7B0F]" />
                    暂无异常扒站告警，系统运行安全。
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 防白嫖交付存证流水 */}
      <div className="rounded-[20px] bg-white border border-black/[0.08] p-6 space-y-4">
        <div>
          <h3 className="text-[17px] font-black">虚拟商品交付存证日志（防白嫖退款抗辩凭证）</h3>
          <p className="text-[12.5px] text-[#64646b] mt-0.5">
            每次解锁付费正文、播放加密视频、复制提示词或领取工具授权都会写入不可抵赖的时间戳与 IP 日志。如遇微信支付商户恶意投诉，可直接导出举证。
          </p>
        </div>
        <div className="overflow-x-auto max-h-[380px]">
          <table className="w-full min-w-[760px] text-[12.5px]">
            <thead className="bg-[#F4F4F4] text-[#64646b] sticky top-0">
              <tr>
                <th className="text-left px-3 py-2">时间</th>
                <th className="text-left">会员</th>
                <th className="text-left">关联订单</th>
                <th className="text-left">消费类型</th>
                <th className="text-left">内容 / 资源</th>
                <th className="text-left">IP</th>
              </tr>
            </thead>
            <tbody>
              {accessLogs.map((l) => (
                <tr key={String(l.id)} className="border-t border-black/[0.06]">
                  <td className="px-3 py-2 font-mono text-[11.5px]">{fmt(String(l.created_at))}</td>
                  <td>
                    <span className="font-bold">{String(l.nickname || '—')}</span>{' '}
                    <span className="font-mono text-[11px] text-[#64646b]">{String(l.phone || '')}</span>
                  </td>
                  <td className="font-mono text-[11.5px]">{String(l.order_id || '—')}</td>
                  <td>
                    <span className="px-2 py-0.5 rounded-full bg-[#F4F4F4] font-mono text-[11px]">{String(l.resource_type)}</span>
                  </td>
                  <td className="font-medium max-w-[260px] truncate">{String(l.resource_title || l.resource_id)}</td>
                  <td className="font-mono text-[11.5px] text-[#64646b]">{String(l.ip)}</td>
                </tr>
              ))}
              {!accessLogs.length && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-[#64646b]">暂无消费交付日志</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 管理审计日志 */}
      {auditLogs.length > 0 && (
        <div className="rounded-[20px] bg-white border border-black/[0.08] p-6 space-y-3">
          <h3 className="text-[16px] font-black">后台操作审计日志</h3>
          <ul className="divide-y divide-black/[0.06] text-[12.5px] max-h-[240px] overflow-y-auto">
            {auditLogs.slice(0, 30).map((log) => (
              <li key={String(log.id)} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <span className="font-mono font-bold mr-2">{String(log.action)}</span>
                  <span className="text-[#64646b]">{String(log.target)}</span>
                </span>
                <span className="font-mono text-[11px] text-[#64646b]">{String(log.ip)} · {fmt(String(log.ts))}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
