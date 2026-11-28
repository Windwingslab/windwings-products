import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Mail, MessageSquare } from 'lucide-react';
import { SiteContent } from '../content/siteCmsData';
import { Orb } from './Orb';

export const FooterCTA: React.FC<{ site: SiteContent }> = ({ site }) => {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const [fill, setFill] = useState(100);
  const { closing, footer, brand } = site;

  useEffect(() => {
    const onScroll = () => {
      if (!headingRef.current) return;
      const rect = headingRef.current.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const raw = ((vh * 0.9 - rect.top) / (vh * 0.45)) * 100;
      setFill(Math.max(12, Math.min(100, raw)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const columns = [
    { title: '产品', links: [['课程专区', '#/courses'], ['工具与素材', '#/tools'], ['每日选题', '#/solo-company']] },
    { title: '会员与规则', links: [['会员方案', '#/pricing'], ['我的会员', '#/me'], ['防白嫖退款规则', '#/refund']] },
    { title: '关于与协议', links: [['关于风哥', '#/about'], ['用户协议', '#/terms'], ['隐私政策', '#/privacy'], ['风翮公司官网', 'https://windwingslab.github.io/windwings-website/']] },
  ];

  return (
    <div className="px-4 sm:px-6 pb-6 pt-10 space-y-6">
      <section className="max-w-[1280px] mx-auto rounded-[24px] bg-[#FFFA64] px-6 py-14 sm:px-16 sm:py-20 relative overflow-hidden border border-black/[0.06]">
        <Orb color="pink" size={88} className="absolute -top-4 left-[8%] hidden sm:inline-block" />
        <Orb color="blue" size={56} className="absolute bottom-10 right-[10%] hidden sm:inline-block" delay={1.2} />
        <Orb color="green" size={36} className="absolute top-12 right-[22%]" delay={0.6} />
        <div className="relative max-w-3xl mx-auto flex flex-col items-center text-center gap-5">
          <h2
            ref={headingRef}
            style={{
              backgroundImage: `linear-gradient(90deg, #18181b 0%, #18181b ${fill}%, rgba(24,24,27,0.2) ${fill}%)`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
            className="ploy-display-hero text-[34px] sm:text-[60px] text-balance"
          >
            {closing.title}
          </h2>
          <p className="text-[16px] sm:text-[18px] text-[#18181b]/70">{closing.subtitle}</p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <a href={closing.primaryCta.href} className="ploy-btn-primary !px-8 !py-4">
              <span>{closing.primaryCta.label}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <a href={closing.secondaryCta.href} className="ploy-btn-secondary !px-7 !py-4">
              {closing.secondaryCta.label}
            </a>
          </div>
        </div>
      </section>

      <p className="text-center text-[16px] text-[#18181b]/65">
        {closing.promptText}{' '}
        <a
          href={closing.promptLink.href}
          className="font-bold text-[#18181b] underline decoration-[#FFB8FC] decoration-[3px] underline-offset-4 hover:decoration-[#18181b]"
        >
          {closing.promptLink.label}
        </a>
      </p>

      <footer className="max-w-[1280px] mx-auto rounded-[24px] bg-[#18181b] text-white p-8 sm:p-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FFFA64] text-[#18181b] font-black">风</span>
              <span className="text-[22px] font-black tracking-tight">{brand.name}</span>
            </div>
            <p className="text-[14px] text-white/60 leading-relaxed max-w-md">{footer.description}</p>
            <div className="flex flex-wrap gap-5 text-[13px] text-white/80">
              <a href={`mailto:${footer.email}`} className="inline-flex items-center gap-2 hover:text-[#FFFA64]">
                <Mail className="w-4 h-4 text-[#FFFA64]" />
                {footer.email}
              </a>
              <span className="inline-flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#D1F48C]" />
                企业微信：{footer.wechat}
              </span>
            </div>
          </div>
          <div className="lg:col-span-7 grid grid-cols-3 gap-6 text-[14px]">
            {columns.map((col) => (
              <div key={col.title} className="space-y-3">
                <span className="text-[12px] font-bold text-white/40 block">{col.title}</span>
                <ul className="space-y-2 text-white/80">
                  {col.links.map(([label, href]) => (
                    <li key={label}>
                      <a
                        href={href}
                        target={href.startsWith('http') ? '_blank' : undefined}
                        rel="noreferrer"
                        className="hover:text-[#FFFA64]"
                      >
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="pt-6 flex flex-wrap items-center justify-between gap-2 text-[12px] text-white/40">
          <span>© {new Date().getFullYear()} {footer.copyright}</span>
          <span>国内阿里云加密服务 · 海外 Cloudflare 加速</span>
        </div>
      </footer>
    </div>
  );
};
