import React, { useEffect, useState } from 'react';
import {
  AdminLicenseRow,
  apiAdminCreateRedeemCodes,
  apiAdminListLicenses,
  apiAdminListRedeemCodes,
  apiAdminSetLicenseStatus,
  apiAdminUnbindLicense,
  apiAdminVoidRedeemCode,
  getApiBase,
  isBackendOnline,
  RedeemCodeRow,
} from '../../services/api';
import { downloadFile, PLAN_NAMES, PaidTier, toCsv } from '../../services/store';
import { Ticket, KeyRound, Plus, Copy, Check, Download, Ban, Unlink, Code2 } from 'lucide-react';

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString('zh-CN', { hour12: false }) : '—');

export const RedeemCodesPanel: React.FC = () => {
  const online = isBackendOnline();
  const [subTab, setSubTab] = useState<'codes' | 'licenses'>('codes');

  // Redeem codes state
  const [codes, setCodes] = useState<RedeemCodeRow[]>([]);
  const [filter, setFilter] = useState<'all' | 'unused' | 'used' | 'void'>('all');
  const [planId, setPlanId] = useState<PaidTier>('pro');
  const [count, setCount] = useState(5);
  const [channelTag, setChannelTag] = useState('小红书');
  const [batchNote, setBatchNote] = useState('');
  const [expiresDays, setExpiresDays] = useState(90);
  const [creating, setCreating] = useState(false);
  const [justCreated, setJustCreated] = useState<RedeemCodeRow[]>([]);
  const [copiedBatch, setCopiedBatch] = useState(false);

  // Licenses state
  const [licenses, setLicenses] = useState<AdminLicenseRow[]>([]);
  const [showApiDoc, setShowApiDoc] = useState(false);

  const loadCodes = async () => {
    if (!online) return;
    try {
      const res = await apiAdminListRedeemCodes();
      setCodes(res.codes || []);
    } catch {
      setCodes([]);
    }
  };

  const loadLicenses = async () => {
    if (!online) return;
    try {
      const res = await apiAdminListLicenses();
      setLicenses(res.licenses || []);
    } catch {
      setLicenses([]);
    }
  };

  useEffect(() => {
    void loadCodes();
    void loadLicenses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  if (!online) {
    return (
      <div className="rounded-[20px] bg-white border border-black/[0.08] p-8 text-[14px] text-[#64646b]">
        请先连接线上加密后端，再管理兑换码与软件授权设备绑定。
      </div>
    );
  }

  const filteredCodes = codes.filter((c) => (filter === 'all' ? true : c.status === filter));
  const apiOrigin = getApiBase() || (typeof window !== 'undefined' ? window.location.origin : 'https://你的域名');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await apiAdminCreateRedeemCodes({
        planId,
        billingType: planId === 'pro' ? '3year' : 'yearly',
        count,
        channelTag,
        batchNote,
        expiresDays,
      });
      setJustCreated(res.codes || []);
      setBatchNote('');
      await loadCodes();
    } catch (err) {
      alert(err instanceof Error ? err.message : '生成失败');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubTab('codes')}
          className={`px-4 py-2 rounded-full text-[13px] font-bold inline-flex items-center gap-1.5 ${
            subTab === 'codes' ? 'bg-[#18181b] text-[#FFFA64]' : 'bg-white border border-black/10'
          }`}
        >
          <Ticket className="w-4 h-4" />
          兑换码 / 激活码管理（{codes.filter((c) => c.status === 'unused').length} 待用）
        </button>
        <button
          type="button"
          onClick={() => setSubTab('licenses')}
          className={`px-4 py-2 rounded-full text-[13px] font-bold inline-flex items-center gap-1.5 ${
            subTab === 'licenses' ? 'bg-[#18181b] text-[#FFFA64]' : 'bg-white border border-black/10'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          独立软件授权与设备解绑（{licenses.length}）
        </button>
      </div>

      {subTab === 'codes' && (
        <div className="space-y-5">
          {/* Batch Generator Card */}
          <form onSubmit={handleGenerate} className="rounded-[20px] bg-white border border-black/[0.08] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[18px] font-black">批量生成一次性会员兑换码</h2>
                <p className="text-[12.5px] text-[#64646b]">
                  适合小红书店铺、微店、抖音或私域微信转账后直接发码给学员，学员登录后输码 1 秒自助开通并自动写入防白嫖订单。
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-[12.5px]">
              <label className="space-y-1">
                <span className="font-bold text-[#64646b]">对应会员档位</span>
                <select value={planId} onChange={(e) => setPlanId(e.target.value as PaidTier)} className="w-full rounded-xl border border-black/15 px-3 py-2 font-bold">
                  <option value="starter">年费会员（¥268 / 1年）</option>
                  <option value="pro">3年全课通（¥698 / 3年）</option>
                  <option value="vip">黑金 VIP（¥3,980 / 1年）</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#64646b]">生成数量（1–100）</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={count}
                  onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                  className="w-full rounded-xl border border-black/15 px-3 py-2 font-mono font-bold"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#64646b]">售卖渠道标签</span>
                <input
                  type="text"
                  value={channelTag}
                  onChange={(e) => setChannelTag(e.target.value)}
                  placeholder="小红书 / 微店 / 企微私域"
                  className="w-full rounded-xl border border-black/15 px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#64646b]">兑换有效期（天，0=长期）</span>
                <input
                  type="number"
                  min={0}
                  value={expiresDays}
                  onChange={(e) => setExpiresDays(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-black/15 px-3 py-2 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#64646b]">批次备注（选填）</span>
                <input
                  type="text"
                  value={batchNote}
                  onChange={(e) => setBatchNote(e.target.value)}
                  placeholder="如：双12小红书早鸟"
                  className="w-full rounded-xl border border-black/15 px-3 py-2"
                />
              </label>
            </div>

            <button type="submit" disabled={creating} className="ploy-btn-primary !py-2.5 !px-5 !text-[13px] disabled:opacity-50">
              <Plus className="w-4 h-4" />
              {creating ? '生成中…' : `生成 ${count} 张兑换码`}
            </button>

            {justCreated.length > 0 && (
              <div className="rounded-2xl bg-[#D1F48C]/50 border border-[#7CB518]/40 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-black text-[#273416]">刚生成的 {justCreated.length} 张新兑换码：</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(justCreated.map((c) => c.code).join('\n'));
                      setCopiedBatch(true);
                      setTimeout(() => setCopiedBatch(false), 1800);
                    }}
                    className="px-3 py-1 rounded-full bg-[#18181b] text-[#FFFA64] text-[12px] font-bold inline-flex items-center gap-1"
                  >
                    {copiedBatch ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedBatch ? '已全部复制' : '一键复制全部'}
                  </button>
                </div>
                <pre className="bg-white rounded-xl p-3 font-mono text-[12px] overflow-x-auto border border-black/10">
                  {justCreated.map((c) => c.code).join('\n')}
                </pre>
              </div>
            )}
          </form>

          {/* Code Inventory Table */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'unused', 'used', 'void'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilter(s)}
                  className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold ${filter === s ? 'bg-[#18181b] text-white' : 'bg-white border border-black/10'}`}
                >
                  {s === 'all' ? '全部' : s === 'unused' ? '未使用' : s === 'used' ? '已核销' : '已作废'}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    `兑换码-${new Date().toISOString().slice(0, 10)}.csv`,
                    toCsv(
                      filteredCodes.map((c) => ({
                        兑换码: c.code,
                        档位: PLAN_NAMES[c.plan_id as PaidTier] || c.plan_id,
                        渠道: c.channel_tag,
                        备注: c.batch_note,
                        状态: c.status,
                        核销用户: c.used_nickname || '',
                        核销手机号: c.used_phone || '',
                        核销时间: fmt(c.used_at),
                        创建时间: fmt(c.created_at),
                      }))
                    )
                  )
                }
                className="ml-auto px-4 py-1.5 rounded-full bg-white border border-black/15 text-[12.5px] font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> 导出 CSV
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-black/[0.08] overflow-x-auto">
              <table className="w-full min-w-[820px] text-[12.5px]">
                <thead className="bg-[#F4F4F4] text-[#64646b]">
                  <tr>
                    <th className="text-left px-4 py-2.5">兑换码</th>
                    <th className="text-left">档位</th>
                    <th className="text-left">渠道 / 备注</th>
                    <th className="text-left">状态</th>
                    <th className="text-left">核销人</th>
                    <th className="text-left">创建时间</th>
                    <th className="text-right pr-4">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCodes.map((c) => (
                    <tr key={c.id} className="border-t border-black/[0.06]">
                      <td className="px-4 py-2.5 font-mono font-bold">{c.code}</td>
                      <td>{PLAN_NAMES[c.plan_id as PaidTier] || c.plan_id}</td>
                      <td>
                        <span className="px-2 py-0.5 rounded-full bg-[#F4F4F4] text-[11px] font-bold mr-1.5">{c.channel_tag}</span>
                        <span className="text-[#64646b]">{c.batch_note}</span>
                      </td>
                      <td>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            c.status === 'unused'
                              ? 'bg-[#D1F48C] text-[#273416]'
                              : c.status === 'used'
                              ? 'bg-[#C3DBFF] text-[#0A0D27]'
                              : 'bg-[#F4F4F4] text-[#64646b]'
                          }`}
                        >
                          {c.status === 'unused' ? '待使用' : c.status === 'used' ? '已核销' : '已作废'}
                        </span>
                      </td>
                      <td>
                        {c.used_phone ? (
                          <span className="font-mono text-[11.5px]">
                            {c.used_nickname} ({c.used_phone})
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="text-[11.5px] text-[#64646b]">{fmt(c.created_at)}</td>
                      <td className="text-right pr-4 space-x-1.5">
                        {c.status === 'unused' && (
                          <>
                            <button
                              type="button"
                              onClick={() => navigator.clipboard?.writeText(c.code)}
                              className="px-2.5 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#FFFA64] text-[11.5px] font-bold"
                            >
                              复制
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!confirm(`确定作废兑换码 ${c.code}？作废后将无法兑换。`)) return;
                                await apiAdminVoidRedeemCode(c.id);
                                await loadCodes();
                              }}
                              className="px-2.5 py-1 rounded-full border border-[#C0262D]/30 text-[#C0262D] text-[11.5px] font-bold inline-flex items-center gap-1"
                            >
                              <Ban className="w-3 h-3" /> 作废
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!filteredCodes.length && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-[#64646b]">暂无兑换码记录。</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'licenses' && (
        <div className="space-y-4">
          <div className="rounded-[20px] bg-[#18181b] text-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[17px] font-black">独立软件联网验真 API（PromptAtlas / TopicAgent / AE 插件通用）</h2>
                <p className="text-[12.5px] text-white/65">
                  每个授权码默认限绑 2 台机器，自动校验会员有效期与风控冻结状态。学员换电脑时可在下方一键解绑旧机器。
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowApiDoc((v) => !v)}
                className="px-3.5 py-1.5 rounded-full bg-[#FFFA64] text-[#18181b] text-[12px] font-black inline-flex items-center gap-1.5"
              >
                <Code2 className="w-3.5 h-3.5" />
                {showApiDoc ? '收起接入示例' : '查看桌面端/插件接入代码'}
              </button>
            </div>
            {showApiDoc && (
              <pre className="rounded-xl bg-black/50 p-4 font-mono text-[11.5px] text-[#D1F48C] overflow-x-auto leading-relaxed">
{`POST ${apiOrigin}/api/licenses/verify
Content-Type: application/json

{
  "licenseKey": "FRY-PROM-XXXXXXXXXXXX",
  "toolId": "prompt-atlas",
  "machineId": "SHA256_HARDWARE_UUID",
  "deviceName": "MacBook Pro"
}

// 返回 200: { "valid": true, "tier": "pro", "expiresAt": "...", "boundDevices": 1, "maxDevices": 2 }
// 返回 403: { "valid": false, "code": "DEVICE_LIMIT_EXCEEDED" | "EXPIRED" | "REVOKED" | "ACCOUNT_FROZEN" }`}
              </pre>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-black/[0.08] overflow-x-auto">
            <table className="w-full min-w-[880px] text-[12.5px]">
              <thead className="bg-[#F4F4F4] text-[#64646b]">
                <tr>
                  <th className="text-left px-4 py-2.5">授权码</th>
                  <th className="text-left">软件</th>
                  <th className="text-left">持有会员</th>
                  <th className="text-left">已绑设备</th>
                  <th className="text-left">状态</th>
                  <th className="text-right pr-4">操作</th>
                </tr>
              </thead>
              <tbody>
                {licenses.map((l) => (
                  <tr key={l.id} className="border-t border-black/[0.06]">
                    <td className="px-4 py-3 font-mono font-bold">{l.license_key}</td>
                    <td className="font-bold">{l.tool_name}</td>
                    <td>
                      <div>{l.user_nickname || '—'}</div>
                      <div className="font-mono text-[11px] text-[#64646b]">{l.user_phone}</div>
                    </td>
                    <td>
                      <div className="font-mono text-[11.5px] font-bold">
                        {l.devices.length} / {l.max_devices || 2} 台
                      </div>
                      {l.devices.map((d) => (
                        <div key={d.id} className="text-[11px] text-[#64646b] flex items-center gap-1.5 mt-0.5">
                          <span className="truncate max-w-[160px]">{d.device_name} ({d.machine_id.slice(0, 8)})</span>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiAdminUnbindLicense(l.id, d.machine_id);
                              await loadLicenses();
                            }}
                            className="text-[#C0262D] underline"
                          >
                            解绑
                          </button>
                        </div>
                      ))}
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${l.status === 'active' ? 'bg-[#D1F48C] text-[#273416]' : 'bg-[#FFE3E3] text-[#C0262D]'}`}>
                        {l.status === 'active' ? '正常' : '已停用'}
                      </span>
                    </td>
                    <td className="text-right pr-4 space-x-1.5">
                      {l.devices.length > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm(`解绑 ${l.license_key} 的全部设备？`)) return;
                            await apiAdminUnbindLicense(l.id);
                            await loadLicenses();
                          }}
                          className="px-2.5 py-1 rounded-full bg-[#F4F4F4] text-[11.5px] font-bold inline-flex items-center gap-1"
                        >
                          <Unlink className="w-3 h-3" /> 全部解绑
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          const next = l.status === 'active' ? 'revoked' : 'active';
                          await apiAdminSetLicenseStatus(l.id, next);
                          await loadLicenses();
                        }}
                        className="px-2.5 py-1 rounded-full border border-black/15 text-[11.5px] font-bold"
                      >
                        {l.status === 'active' ? '停用' : '恢复'}
                      </button>
                    </td>
                  </tr>
                ))}
                {!licenses.length && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#64646b]">暂无已发放的独立软件授权码。</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
