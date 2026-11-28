import React, { useState } from 'react';
import { Menu, X, ArrowRight, UserRound } from 'lucide-react';
import { MemberUser } from '../services/store';

interface HeaderProps {
  currentPath: string;
  brandName: string;
  brandTagline: string;
  session: MemberUser | null;
}

const NAV = [
  { path: '/', label: '首页' },
  { path: '/courses', label: '课程' },
  { path: '/tools', label: '工具与素材' },
  { path: '/solo-company', label: '一人公司' },
  { path: '/pricing', label: '价格' },
  { path: '/about', label: '关于' },
];

export const Header: React.FC<HeaderProps> = ({ currentPath, brandName, brandTagline, session }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isActive = (p: string) => (p === '/' ? currentPath === '/' || currentPath === '' : currentPath.startsWith(p));

  return (
    <header className="fixed top-4 sm:top-5 left-0 right-0 z-40 flex justify-center pointer-events-none px-4 sm:px-6">
      <div className="w-full max-w-[1280px] flex items-center justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-6 bg-white/95 backdrop-blur-md pl-4 pr-5 h-12 rounded-full shadow-[0_6px_24px_-10px_rgba(20,22,28,0.18)] ring-1 ring-black/[0.06]">
          <a href="#/" className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#FFFA64] text-[#18181b] text-[13px] font-black border border-black/10">
              风
            </span>
            <span className="text-[17px] font-black tracking-[-0.02em] text-[#18181b]">{brandName}</span>
            <span className="hidden sm:inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#F4F4F4] text-[#64646b]">
              {brandTagline}
            </span>
          </a>

          <nav className="hidden editorial:flex items-center gap-5 group/nav">
            {NAV.map((item) => (
              <a
                key={item.path}
                href={`#${item.path}`}
                className={`text-[14.5px] font-bold transition-colors duration-200 group-hover/nav:text-[#18181b]/30 hover:!text-[#18181b] ${
                  isActive(item.path) ? 'text-[#18181b]' : 'text-[#18181b]/60'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="editorial:hidden p-1 -mr-1 text-[#18181b]"
            aria-label="打开菜单"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {session ? (
            <a href="#/me" className="ploy-btn-secondary !py-2.5 !px-4 !text-[13.5px]">
              <UserRound className="w-4 h-4" />
              <span className="max-w-[96px] truncate">{session.nickname}</span>
            </a>
          ) : (
            <>
              <a href="#/login" className="hidden sm:inline-flex ploy-btn-secondary !py-2.5 !px-4 !text-[13.5px]">
                登录
              </a>
              <a href="#/login" className="ploy-btn-primary !py-2.5 !px-5 !text-[13.5px]">
                <span>免费注册</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </>
          )}
        </div>
      </div>

      {mobileOpen && (
        <div className="pointer-events-auto editorial:hidden fixed top-20 left-4 right-4 bg-white rounded-[24px] p-4 shadow-[0_20px_48px_-12px_rgba(20,22,28,0.28)] ring-1 ring-black/[0.08] grid grid-cols-2 gap-2 z-50">
          {NAV.map((item) => (
            <a
              key={item.path}
              href={`#${item.path}`}
              onClick={() => setMobileOpen(false)}
              className={`px-4 py-3 rounded-xl text-[15px] font-bold ${
                isActive(item.path) ? 'bg-[#FFFA64] text-[#18181b]' : 'text-[#18181b]/75 bg-[#F4F4F4]'
              }`}
            >
              {item.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
};
