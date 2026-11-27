import React from 'react';
import {
  ArrowUpRight,
  PenSquare,
  Sparkles,
  BookOpen,
  Wrench,
  Flame,
  User,
} from 'lucide-react';

interface HeaderProps {
  currentPath: string;
}

export const Header: React.FC<HeaderProps> = ({ currentPath }) => {
  const navItems = [
    { path: '/', label: '首页 · 风人院', icon: null },
    { path: '/courses', label: '课程专区', icon: BookOpen },
    { path: '/tools', label: '产品工具 & 素材', icon: Wrench },
    { path: '/solo-company', label: '一人公司 & 会员售卖', icon: Flame },
    { path: '/about', label: '关于季鹏', icon: User },
  ];

  const isActive = (itemPath: string) => {
    if (itemPath === '/') return currentPath === '/' || currentPath === '';
    return currentPath.startsWith(itemPath);
  };

  return (
    <header className="site-header">
      <div className="shell-container h-full flex items-center justify-between gap-3">
        {/* Left Brand Wordmark */}
        <a
          href="#/"
          className="flex items-center gap-2.5 group focus:outline-none shrink-0"
          aria-label="风翮 WINDWINGS 个人风人院首页"
        >
          <span className="inline-block w-2 h-2 rounded-full bg-brand group-hover:scale-125 transition-transform" />
          <div className="flex items-baseline gap-2">
            <span className="text-[16px] sm:text-[17px] font-medium tracking-[-0.03em] text-text">
              风翮 WINDWINGS
            </span>
            <span className="hidden sm:inline-block font-mono text-[10px] tracking-[0.14em] text-brand uppercase border-l border-[var(--line-2)] pl-2">
              个人风人院
            </span>
          </div>
        </a>

        {/* Center Navigation (Desktop) */}
        <nav className="hidden editorial:flex items-center gap-6 text-[12px] tracking-[0.04em] text-muted">
          {navItems.map((item, idx) => {
            const active = isActive(item.path);
            return (
              <a
                key={item.path}
                href={`#${item.path}`}
                className={`py-2 transition-colors hover:text-text relative flex items-center gap-1.5 ${
                  active ? 'text-text font-medium' : ''
                }`}
              >
                <span className="font-mono text-[10px] text-muted">
                  0{idx + 1}
                </span>
                <span>{item.label}</span>
                {active && (
                  <span className="absolute bottom-0 left-0 w-full h-[2px] bg-brand" />
                )}
              </a>
            );
          })}
        </nav>

        {/* Right Actions: WeChat-Style Admin CMS + Membership CTA */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <a
            href="#/admin"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[11px] border transition-colors ${
              currentPath.startsWith('/admin')
                ? 'bg-brand text-ink border-brand font-medium'
                : 'bg-raise border-[var(--line-2)] text-steel hover:border-brand hover:text-text'
            }`}
          >
            <PenSquare className="w-3.5 h-3.5" />
            <span>内容后台</span>
          </a>

          <a
            href="#/solo-company"
            className="btn-brand px-3.5 py-1.5 text-[11px] tracking-[0.04em]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>加入会员 ¥199起</span>
            <ArrowUpRight className="w-3.5 h-3.5 hidden sm:inline" />
          </a>
        </div>
      </div>

      {/* Mobile Sub-nav (< 900px) */}
      <div className="editorial:hidden border-t border-[var(--line)] bg-ink/95 px-4 py-2 flex items-center gap-4 overflow-x-auto no-scrollbar text-[11px] text-muted whitespace-nowrap">
        {navItems.map((item) => {
          const active = isActive(item.path);
          return (
            <a
              key={item.path}
              href={`#${item.path}`}
              className={
                active
                  ? 'text-brand font-medium border-b border-brand pb-0.5'
                  : 'hover:text-text'
              }
            >
              {item.label}
            </a>
          );
        })}
        <a
          href="#/admin"
          className={
            currentPath.startsWith('/admin')
              ? 'text-brand font-medium ml-auto'
              : 'text-steel font-mono ml-auto'
          }
        >
          ✍️ 发文后台
        </a>
      </div>
    </header>
  );
};
