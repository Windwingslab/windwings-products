import React, { useState } from 'react';
import { PenSquare, Menu, X, ArrowUpRight } from 'lucide-react';

interface HeaderProps {
  currentPath: string;
}

/**
 * Replicates Ploy.ai's signature Floating Split-Pill Navigation:
 * - Fixed top-5 floating white capsule on left with sibling-dimming hover effect
 * - Product -> Solutions -> Resources -> Pricing flow
 * - Floating action capsules on right with cubic-bezier(.32,.72,0,1) scale physics
 */
export const Header: React.FC<HeaderProps> = ({ currentPath }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { path: '/', label: '全景首页' },
    { path: '/courses', label: '产品与课程' },
    { path: '/tools', label: '工具与资源' },
    { path: '/solo-company', label: '解决方案 & 价格' },
    { path: '/about', label: '关于风哥' },
  ];

  const isActive = (itemPath: string) => {
    if (itemPath === '/') return currentPath === '/' || currentPath === '';
    return currentPath.startsWith(itemPath);
  };

  return (
    <header className="fixed top-4 sm:top-6 left-0 right-0 z-40 flex justify-center pointer-events-none px-4 sm:px-6">
      <div className="w-full max-w-[1360px] flex items-center justify-between gap-4">
        {/* Left Floating White Pill (Ploy Signature) */}
        <div className="pointer-events-auto flex items-center gap-7 bg-white/95 backdrop-blur-md px-5 sm:px-6 h-12 rounded-[44px] shadow-[0_6px_24px_-10px_rgba(20,22,28,0.18)] ring-1 ring-black/[0.06]">
          <a
            href="#/"
            className="flex items-center gap-2 font-heading font-extrabold text-[19px] tracking-[-0.03em] text-[#212121] shrink-0"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#FFFA64] text-[#212121] text-[12px] font-mono font-bold border border-black/10">
              风
            </span>
            <span>风人院</span>
            <span className="hidden sm:inline-block text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#F4F4F4] text-[#555555]">
              WINDWINGS
            </span>
          </a>

          {/* Desktop Navigation with Ploy's Sibling-Dimming Hover Effect */}
          <nav className="hidden editorial:flex items-center gap-6 group/nav">
            {navItems.map((item) => {
              const active = isActive(item.path);
              return (
                <a
                  key={item.path}
                  href={`#${item.path}`}
                  className={`text-[15px] font-semibold transition-colors duration-200 group-hover/nav:text-[#212121]/30 hover:!text-[#212121] ${
                    active ? 'text-[#212121]' : 'text-[#212121]/70'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Mobile Hamburger Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="editorial:hidden p-1.5 -mr-1 text-[#212121] hover:opacity-70"
            aria-label="打开导航菜单"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Right Floating Action Pills */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          <a
            href="#/admin"
            className={`ploy-btn-secondary !py-2.5 !px-4 !text-[13.5px] ${
              currentPath.startsWith('/admin')
                ? '!bg-[#FFFA64] !border-[#212121]'
                : ''
            }`}
          >
            <PenSquare className="w-3.5 h-3.5" />
            <span>公众号后台</span>
          </a>

          <a
            href="#/solo-company"
            className="ploy-btn-primary !py-2.5 !px-5 !text-[13.5px]"
          >
            <span>立即加入</span>
            <span className="hidden sm:inline text-[#FFFA64] font-mono text-[12px]">
              ¥199起
            </span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Mobile Dropdown Popover */}
      {mobileOpen && (
        <div className="pointer-events-auto editorial:hidden fixed top-20 left-4 right-4 bg-white rounded-[24px] p-5 shadow-[0_20px_48px_-12px_rgba(20,22,28,0.28)] ring-1 ring-black/[0.08] space-y-2 z-50">
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <a
                key={item.path}
                href={`#${item.path}`}
                onClick={() => setMobileOpen(false)}
                className={`block px-4 py-3 rounded-xl text-[16px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#FFFA64] text-[#212121]'
                    : 'text-[#212121]/75 hover:bg-[#F4F4F4]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <div className="pt-2 border-t border-black/10 flex items-center gap-2">
            <a
              href="#/admin"
              onClick={() => setMobileOpen(false)}
              className="flex-1 text-center py-3 rounded-full bg-[#F4F4F4] text-[#212121] font-semibold text-[14px]"
            >
              ✍️ 公众号式发文后台
            </a>
            <a
              href="#/solo-company"
              onClick={() => setMobileOpen(false)}
              className="flex-1 text-center py-3 rounded-full bg-[#212121] text-white font-semibold text-[14px]"
            >
              三档会员方案 →
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
