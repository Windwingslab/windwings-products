import React, { useEffect, useMemo, useState } from 'react';
import { computeMetrics, seedDemoData, clearDemoData, PLAN_NAMES, PaidTier, MetricsResult } from '../../services/store';
import { apiAdminGetMetrics, isBackendOnline } from '../../services/api';
import { Info, TrendingUp, TrendingDown, ShieldCheck } from 'lucide-react';

type Preset = 'today' | 'yesterday' | '7d' | '30d' | 'month' | 'custom';

const PRESETS: { id: Preset; label: string }[] = [
  { id: 'today', label: '今日' },
  { id: 'yesterday', label: '昨日' },
  { id: '7d', label: '近 7 天' },
  { id: '30d', label: '近 30 天' },
  { id: 'month', label: '本月' },
  { id: 'custom', label: '自定义' },
];

function rangeFor(p: Preset, customFrom: string, customTo: string): [Date, Date] {
  const now = new Date();
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const end = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  switch (p) {
    case 'today':
      return [start(now), end(now)];
    case 'yesterday': {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      return [start(y), end(y)];
    }
    case '7d': {
      const s = new Date(now);
      s.setDate(s.getDate() - 6);
      return [start(s), end(now)];
    }
    case '30d': {
      const s = new Date(now);
      s.setDate(s.getDate() - 29);
      return [start(s), end(now)];
    }
    case 'month':
      return [new Date(now.getFullYear(), now.getMonth(), 1), end(now)];
    case 'custom':
      return [customFrom ? start(new Date(customFrom)) : start(now), customTo ? end(new Date(customTo)) : end(now)];
  }
}

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const yuan = (v: number) => `¥${v.toLocaleString('zh-CN')}`;

export const Dashboard: React.FC = () => {
  const online = isBackendOnline();
  const [preset, setPreset] = useState<Preset>('30d');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [version, setVersion] = useState(0);
  const [serverData, setServerData] = useState<{ cur: MetricsResult; prev: MetricsResult } | null>(null);

  useEffect(() => {
    if (!online) return;
    const [s, e] = rangeFor(preset, from, to);
    apiAdminGetMetrics(s.toISOString(), e.toISOString())
      .then((res) => setServerData(res as unknown as { cur: MetricsResult; prev: MetricsResult }))
      .catch(() => setServerData(null));
  }, [online, preset, from, to, version]);

  const localData = useMemo(() => {
    const [s, e] = rangeFor(preset, from, to);
    const span = e.getTime() - s.getTime();
    const ps = new Date(s.getTime() - span - 1);
    const pe = new Date(s.getTime() - 1);
    return { cur: computeMetrics(s, e), prev: computeMetrics(ps, pe) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, from, to, version]);

  const { cur, prev } = online && serverData ? serverData : localData;

  const kpis = [
    { label: '浏览量 PV', value: cur.pv.toLocaleString(), now: cur.pv, before: prev.pv },
    { label: '访客数 UV', value: cur.uv.toLocaleString(), now: cur.uv, before: prev.uv },
    { label: '新注册', value: cur.registrations.toLocaleString(), now: cur.registrations, before: prev.registrations },
    { label: '付费人数', value: cur.payers.toLocaleString(), now: cur.payers, before: prev.payers },
    { label: '注册转化率', value: pct(cur.regRate), now: cur.regRate, before: prev.regRate },
    { label: '付费转化率', value: pct(cur.payRate), now: cur.payRate, before: prev.payRate },
    { label: 'GMV', value: yuan(cur.gmv), now: cur.gmv, before: prev.gmv },
    { label: 'ARPPU', value: yuan(cur.arppu), now: cur.arppu, before: prev.arppu },
  ];
  const maxPv = Math.max(1, ...cur.daily.map((d) => d.pv));
  const funnelMax = Math.max(1, cur.funnel[0]?.value || 1);

  return (
    <div className="space-y-6">
      {online ? (
        <div className="flex items-center gap-3 rounded-2xl bg-[#D1F48C]/60 border border-[#7CB518]/30 px-4 py-3 text-[13px] font-bold text-[#273416]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>已接入实时服务端数据库：以下 PV / UV / 注册 / 付费 / GMV 均为全站多端真实统计。</span>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl bg-[#FFFCC2] border border-[#E9DC4A] p-4 text-[13px] leading-relaxed">
          <Info className="w-4 h-4 mt-0.5 shrink-0" />
          <div className="flex-1">
            <strong>静态预览模式（本机数据）。</strong>接入阿里云后端后会自动切换为全站真实访客与成交数据。
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => { seedDemoData(); setVersion((v) => v + 1); }} className="px-3 py-1 rounded-full bg-[#18181b] text-white text-[12px] font-bold">
                生成 30 天演示数据
              </button>
              <button type="button" onClick={() => { clearDemoData(); setVersion((v) => v + 1); }} className="px-3 py-1 rounded-full bg-white border border-black/15 text-[12px] font-bold">
                清除演示数据
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPreset(p.id)}
            className={`px-4 py-2 rounded-full text-[13px] font-bold ${preset === p.id ? 'bg-[#18181b] text-white' : 'bg-white border border-black/10'}`}
          >
            {p.label}
          </button>
        ))}
        {preset === 'custom' && (
          <div className="flex items-center gap-2 text-[13px]">
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-xl border border-black/15 px-2 py-1.5" />
            <span>至</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-xl border border-black/15 px-2 py-1.5" />
          </div>
        )}
        <span className="text-[12px] text-[#64646b] ml-auto">对比：上一个等长周期</span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((k) => {
          const diff = k.before ? (k.now - k.before) / k.before : k.now ? 1 : 0;
          const up = diff >= 0;
          return (
            <div key={k.label} className="rounded-2xl bg-white border border-black/[0.08] p-4">
              <div className="text-[12px] font-bold text-[#64646b]">{k.label}</div>
              <div className="text-[26px] font-black tabular-nums mt-1">{k.value}</div>
              <div className={`text-[12px] font-bold inline-flex items-center gap-1 ${up ? 'text-[#3E7B0F]' : 'text-[#C0262D]'}`}>
                {up ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                {k.before || k.now ? `${up ? '+' : ''}${(diff * 100).toFixed(0)}%` : '—'}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-2xl bg-white border border-black/[0.08] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[15px] font-black">每日趋势</h3>
            <div className="flex gap-3 text-[11.5px] font-bold">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#C3DBFF]" />PV</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#18181b]" />UV</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#7CB518]" />付费</span>
            </div>
          </div>
          <div className="h-48 flex items-end gap-[3px]">
            {cur.daily.map((d) => (
              <div key={d.date} className="flex-1 h-full flex flex-col justify-end items-center relative group" title={`${d.date}  PV ${d.pv} · UV ${d.uv} · 付费 ${d.paid}`}>
                {d.paid > 0 && <span className="absolute w-1.5 h-1.5 rounded-full bg-[#7CB518]" style={{ bottom: `calc(${(d.pv / maxPv) * 100}% + 4px)` }} />}
                <div className="w-full rounded-t bg-[#C3DBFF] relative" style={{ height: `${(d.pv / maxPv) * 100}%` }}>
                  <div className="absolute bottom-0 left-0 right-0 rounded-t bg-[#18181b]" style={{ height: d.pv ? `${(d.uv / d.pv) * 100}%` : 0 }} />
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[11px] text-[#64646b] mt-2 font-mono">
            <span>{cur.daily[0]?.date}</span>
            <span>{cur.daily[cur.daily.length - 1]?.date}</span>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-white border border-black/[0.08] p-5 space-y-3">
          <h3 className="text-[15px] font-black">转化漏斗</h3>
          {cur.funnel.map((f, i) => (
            <div key={f.label}>
              <div className="flex justify-between text-[12.5px] font-bold">
                <span>{f.label}</span>
                <span className="tabular-nums">
                  {f.value}
                  {i > 0 && cur.funnel[i - 1].value ? <span className="text-[#64646b] font-medium"> · {pct(f.value / cur.funnel[i - 1].value)}</span> : null}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#F4F4F4] mt-1 overflow-hidden">
                <div className="h-full rounded-full bg-[#18181b]" style={{ width: `${(f.value / funnelMax) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-black/[0.08] p-5">
          <h3 className="text-[15px] font-black mb-3">来源渠道</h3>
          <table className="w-full text-[13px]">
            <thead className="text-[#64646b] text-[11.5px]">
              <tr><th className="text-left py-1">渠道</th><th className="text-right">UV</th><th className="text-right">注册</th><th className="text-right">付费</th></tr>
            </thead>
            <tbody>
              {cur.sources.slice(0, 8).map((s) => (
                <tr key={s.source} className="border-t border-black/[0.06]">
                  <td className="py-1.5 font-bold truncate max-w-[120px]">{s.source}</td>
                  <td className="text-right tabular-nums">{s.uv}</td>
                  <td className="text-right tabular-nums">{s.registrations}</td>
                  <td className="text-right tabular-nums">{s.payers}</td>
                </tr>
              ))}
              {!cur.sources.length && <tr><td colSpan={4} className="py-3 text-[#64646b]">暂无数据</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="rounded-2xl bg-white border border-black/[0.08] p-5">
          <h3 className="text-[15px] font-black mb-3">热门页面</h3>
          <ul className="space-y-1.5 text-[13px]">
            {cur.topPages.map((p) => (
              <li key={p.path} className="flex justify-between border-b border-black/[0.06] pb-1.5">
                <span className="font-mono truncate">{p.path}</span>
                <span className="font-bold tabular-nums">{p.pv}</span>
              </li>
            ))}
            {!cur.topPages.length && <li className="text-[#64646b]">暂无数据</li>}
          </ul>
        </div>
        <div className="rounded-2xl bg-white border border-black/[0.08] p-5">
          <h3 className="text-[15px] font-black mb-3">当前有效会员</h3>
          <ul className="space-y-2">
            {(['starter', 'pro', 'vip'] as PaidTier[]).map((t) => (
              <li key={t} className="flex justify-between items-center rounded-xl bg-[#F4F4F4] px-3 py-2.5">
                <span className="text-[13px] font-bold">{PLAN_NAMES[t]}</span>
                <span className="text-[18px] font-black tabular-nums">{cur.activeMembers[t] || 0}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 text-[12px] text-[#64646b]">
            净收入 {yuan(cur.net)} · 退款 {yuan(cur.refunds)}
          </div>
        </div>
      </div>
    </div>
  );
};
