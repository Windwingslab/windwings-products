import React, { useState } from 'react';
import { emitSession, getAnonId, getSource, loginWithPhone } from '../services/store';
import { apiLoginUser, apiSendSmsCode, isBackendOnline } from '../services/api';
import { getHashQuery, navigate } from '../services/route';
import { Orb } from '../components/Orb';
import { ArrowRight, Smartphone, MessageCircle, ShieldCheck } from 'lucide-react';

const DEMO_CODE = '000000';

export const LoginPage: React.FC<{ brandName: string; onAuthRefresh?: () => Promise<void> }> = ({ brandName, onAuthRefresh }) => {
  const online = isBackendOnline();
  const query = getHashQuery();
  const next = query.get('next') || '/me';
  const plan = query.get('plan');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [devHint, setDevHint] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const phoneOk = /^1\d{10}$/.test(phone);

  const handleSendCode = async () => {
    setError('');
    if (!phoneOk) return;
    if (online) {
      try {
        const res = await apiSendSmsCode(phone);
        setCodeSent(true);
        setDevHint(res.devCode ? `当前为后端调试短信模式，验证码：${res.devCode}` : '验证码已发送至您的手机，5 分钟内有效。');
      } catch (err) {
        setError(err instanceof Error ? err.message : '发送验证码失败');
      }
    } else {
      setCodeSent(true);
      setDevHint(`当前为静态预览模式，请输入测试验证码 ${DEMO_CODE}。`);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!phoneOk) return setError('请输入 11 位手机号');
    if (!agree) return setError('请先阅读并同意用户服务协议、隐私政策与退款规则');
    setBusy(true);
    try {
      if (online) {
        await apiLoginUser({
          phone,
          code,
          nickname,
          source: getSource(),
          anonId: getAnonId(),
          agreeTerms: true,
        });
        if (onAuthRefresh) await onAuthRefresh();
        emitSession();
      } else {
        if (code !== DEMO_CODE) {
          setBusy(false);
          return setError(`静态预览模式验证码为 ${DEMO_CODE}`);
        }
        loginWithPhone(phone, nickname);
      }
      navigate(plan ? `${next}?plan=${plan}` : next);
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pt-[120px] sm:pt-[140px] pb-10 px-4 sm:px-6">
      <div className="max-w-[1000px] mx-auto grid grid-cols-1 md:grid-cols-2 rounded-[28px] overflow-hidden bg-white border border-black/[0.08] shadow-[0_24px_60px_-24px_rgba(20,22,28,0.2)]">
        <div className="relative bg-[#FFFA64] p-8 sm:p-10 flex flex-col justify-between min-h-[280px] overflow-hidden">
          <Orb color="pink" size={90} className="absolute -right-4 top-10" />
          <Orb color="blue" size={46} className="absolute right-24 top-40" delay={0.8} />
          <Orb color="green" size={28} className="absolute right-10 bottom-24" delay={1.5} />
          <span className="text-[13px] font-bold">{brandName} · 会员中心</span>
          <div className="relative space-y-3">
            <h1 className="text-[34px] sm:text-[42px] font-black tracking-[-0.03em] leading-[1.1]">
              注册即领
              <br />
              今日选题与风格码
            </h1>
            <ul className="space-y-1.5 text-[14px] font-medium text-[#18181b]/75">
              <li>· 免费阅读公开课程与每日选题</li>
              <li>· 开通会员后服务端自动解密图文与高清视频</li>
              <li>· 会员中心一键领取自研工具正版授权码</li>
            </ul>
          </div>
        </div>

        <form onSubmit={submit} className="p-8 sm:p-10 space-y-5">
          <div>
            <h2 className="text-[24px] font-black">手机号登录 / 注册</h2>
            <p className="text-[13.5px] text-[#64646b] mt-1">未注册的手机号将自动创建账号</p>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[12px] font-bold text-[#64646b]">手机号</span>
            <div className="flex items-center gap-2 rounded-xl border border-black/15 px-3 focus-within:border-[#18181b]">
              <Smartphone className="w-4 h-4 text-[#64646b]" />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                inputMode="numeric"
                placeholder="11 位手机号"
                className="flex-1 py-3 text-[15px] outline-none bg-transparent"
              />
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[12px] font-bold text-[#64646b]">验证码</span>
            <div className="flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                placeholder="6 位验证码"
                className="flex-1 rounded-xl border border-black/15 px-3 py-3 text-[15px] outline-none focus:border-[#18181b]"
              />
              <button
                type="button"
                disabled={!phoneOk}
                onClick={() => void handleSendCode()}
                className="px-4 rounded-xl bg-[#F4F4F4] text-[13px] font-bold disabled:opacity-40"
              >
                {codeSent ? '重新获取' : '获取验证码'}
              </button>
            </div>
            {codeSent && devHint && (
              <p className="text-[12px] text-[#9A6B00] bg-[#FFFCC2] rounded-lg px-3 py-2 font-bold">
                {devHint}
              </p>
            )}
          </label>

          <label className="block space-y-1.5">
            <span className="text-[12px] font-bold text-[#64646b]">昵称（选填）</span>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value.slice(0, 20))}
              placeholder="怎么称呼你"
              className="w-full rounded-xl border border-black/15 px-3 py-3 text-[15px] outline-none focus:border-[#18181b]"
            />
          </label>

          <label className="flex items-start gap-2 text-[12.5px] text-[#64646b]">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 accent-[#18181b]" />
            <span>
              我已阅读并同意{' '}
              <a href="#/terms" className="text-[#18181b] font-bold underline">《用户服务协议》</a>、
              <a href="#/privacy" className="text-[#18181b] font-bold underline">《隐私政策》</a> 与{' '}
              <a href="#/refund" className="text-[#18181b] font-bold underline">《退款规则》</a>
            </span>
          </label>

          {error && <p className="text-[13px] font-bold text-[#C0262D]">{error}</p>}

          <button type="submit" disabled={busy} className="ploy-btn-primary w-full !py-4 disabled:opacity-50">
            {busy ? '登录中…' : '登录 / 注册'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <button type="button" disabled className="w-full py-3 rounded-full border border-black/10 text-[14px] font-bold text-[#64646b] inline-flex items-center justify-center gap-2 cursor-not-allowed">
            <MessageCircle className="w-4 h-4 text-[#07C160]" />
            微信扫码登录（接入微信开放平台后开放）
          </button>

          <p className="flex items-center gap-1.5 text-[11.5px] text-[#64646b]">
            <ShieldCheck className="w-3.5 h-3.5" />
            {online ? '已连接加密服务端（HttpOnly 加密会话保护）。' : '当前为静态预览模式，数据仅保存在本机。'}
          </p>
        </form>
      </div>
    </div>
  );
};
