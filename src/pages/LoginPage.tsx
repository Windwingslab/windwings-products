import React, { useState } from 'react';
import { emitSession, getAnonId, getSource, loginWithPhone } from '../services/store';
import { apiLoginUser, apiRegisterUser, isBackendOnline } from '../services/api';
import { getHashQuery, navigate } from '../services/route';
import { Orb } from '../components/Orb';
import { ArrowRight, Smartphone, Lock, ShieldCheck, AlertTriangle, UserPlus, LogIn } from 'lucide-react';

export const LoginPage: React.FC<{ brandName: string; wechat?: string; onAuthRefresh?: () => Promise<void> }> = ({
  brandName,
  wechat = 'windwingslab',
  onAuthRefresh,
}) => {
  const online = isBackendOnline();
  const query = getHashQuery();
  const next = query.get('next') || '/me';
  const plan = query.get('plan');
  const evicted = query.get('evicted') === '1';

  const [mode, setMode] = useState<'login' | 'register'>(() => (query.get('mode') === 'register' ? 'register' : 'login'));
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(evicted ? '您的账号已在其他设备登录（最多同时支持 2 台设备在线），当前设备已安全下线，请重新登录。' : '');

  const phoneOk = /^1\d{10}$/.test(phone);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!phoneOk) return setError('请输入有效的 11 位手机号');
    if (password.length < 8) return setError('密码长度至少需要 8 位字符');

    if (mode === 'register') {
      if (password !== confirmPassword) return setError('两次输入的密码不一致');
      if (!agree) return setError('注册前请先阅读并同意用户服务协议、隐私政策与退款规则');
    }

    setBusy(true);
    try {
      if (online) {
        if (mode === 'register') {
          await apiRegisterUser({
            phone,
            password,
            nickname,
            source: getSource(),
            anonId: getAnonId(),
            agreeTerms: true,
          });
        } else {
          const res = await apiLoginUser({
            phone,
            password,
            source: getSource(),
            anonId: getAnonId(),
          });
          if (res.evictedOldDevice) {
            sessionStorage.setItem('fry_login_toast', '已登录成功，您最早登录的第 3 台设备已自动下线（单账号限 2 台设备同时在线）。');
          }
        }
        if (onAuthRefresh) await onAuthRefresh();
        emitSession();
      } else {
        loginWithPhone(phone, nickname);
      }
      navigate(plan ? `${next}?plan=${plan}` : next);
    } catch (err) {
      setError(err instanceof Error ? err.message : mode === 'register' ? '注册失败' : '登录失败');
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
              <li>· 免费阅读公开课程与每日热点选题</li>
              <li>· 开通或输入兑换码，1 秒解锁全站加密图文与视频课</li>
              <li>· 会员中心一键领取工具授权码、素材资产与社群活码</li>
              <li>· 单账号支持 2 台本人设备同时在线（电脑 + 手机）</li>
            </ul>
          </div>
        </div>

        <form onSubmit={submit} className="p-8 sm:p-10 space-y-5">
          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#F4F4F4]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2.5 rounded-xl text-[13.5px] font-black inline-flex items-center justify-center gap-1.5 transition-all ${
                mode === 'login' ? 'bg-[#18181b] text-[#FFFA64] shadow-sm' : 'text-[#64646b] hover:text-[#18181b]'
              }`}
            >
              <LogIn className="w-4 h-4" />
              密码登录
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2.5 rounded-xl text-[13.5px] font-black inline-flex items-center justify-center gap-1.5 transition-all ${
                mode === 'register' ? 'bg-[#18181b] text-[#FFFA64] shadow-sm' : 'text-[#64646b] hover:text-[#18181b]'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              新用户注册
            </button>
          </div>

          {notice && (
            <div className="rounded-xl bg-[#FFFCC2] border border-[#E9DC4A] px-3.5 py-2.5 text-[12.5px] font-bold text-[#441F16] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#8A4B00]" />
              <span>{notice}</span>
            </div>
          )}

          <div>
            <h2 className="text-[22px] font-black">{mode === 'login' ? '欢迎回到风人院' : '创建你的创作者账号'}</h2>
            <p className="text-[13px] text-[#64646b] mt-1">
              {mode === 'login' ? '使用注册手机号与密码登录，支持自动跨设备同步学习进度' : '使用 11 位手机号设置 8 位以上安全密码，注册后立即可用'}
            </p>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[12px] font-bold text-[#64646b]">手机号</span>
            <div className="flex items-center gap-2 rounded-xl border border-black/15 px-3 focus-within:border-[#18181b]">
              <Smartphone className="w-4 h-4 text-[#64646b]" />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                inputMode="numeric"
                autoComplete="username"
                placeholder="11 位手机号"
                className="flex-1 py-3 text-[15px] outline-none bg-transparent"
              />
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[12px] font-bold text-[#64646b]">登录密码</span>
            <div className="flex items-center gap-2 rounded-xl border border-black/15 px-3 focus-within:border-[#18181b]">
              <Lock className="w-4 h-4 text-[#64646b]" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder={mode === 'login' ? '输入登录密码' : '设置 8 位以上安全密码（建议字母+数字）'}
                className="flex-1 py-3 text-[15px] outline-none bg-transparent"
              />
            </div>
          </label>

          {mode === 'register' && (
            <>
              <label className="block space-y-1.5">
                <span className="text-[12px] font-bold text-[#64646b]">确认密码</span>
                <div className="flex items-center gap-2 rounded-xl border border-black/15 px-3 focus-within:border-[#18181b]">
                  <Lock className="w-4 h-4 text-[#64646b]" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="再次输入密码确认"
                    className="flex-1 py-3 text-[15px] outline-none bg-transparent"
                  />
                </div>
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

              <label className="flex items-start gap-2 text-[12.5px] text-[#64646b] cursor-pointer">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 accent-[#18181b]" />
                <span>
                  我已阅读并同意{' '}
                  <a href="#/terms" className="text-[#18181b] font-bold underline">《用户服务协议》</a>、
                  <a href="#/privacy" className="text-[#18181b] font-bold underline">《隐私政策》</a> 与{' '}
                  <a href="#/refund" className="text-[#18181b] font-bold underline">《虚拟商品防白嫖与退款规则》</a>
                </span>
              </label>
            </>
          )}

          {error && <p className="text-[13px] font-bold text-[#C0262D] bg-[#FFE3E3] rounded-xl px-3.5 py-2.5">{error}</p>}

          <button type="submit" disabled={busy} className="ploy-btn-primary w-full !py-4 disabled:opacity-50">
            {busy ? (mode === 'register' ? '正在创建账号…' : '登录中…') : mode === 'register' ? '注册并进入风人院' : '安全登录'}
            <ArrowRight className="w-4 h-4" />
          </button>

          {mode === 'login' && (
            <div className="flex items-center justify-between text-[12px] text-[#64646b] pt-1">
              <span>忘记密码？联系风哥企微 <strong className="font-mono text-[#18181b]">{wechat}</strong> 秒重置</span>
              <button type="button" onClick={() => setMode('register')} className="font-bold text-[#18181b] underline">
                去注册 →
              </button>
            </div>
          )}

          <p className="flex items-center gap-1.5 text-[11.5px] text-[#64646b]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#7CB518]" />
            {online ? '服务端 PBKDF2 不可逆密码加密 · 单账号限 2 台设备同时在线防共享。' : '当前为静态预览模式，数据仅保存在本机。'}
          </p>
        </form>
      </div>
    </div>
  );
};
