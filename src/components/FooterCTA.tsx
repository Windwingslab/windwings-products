import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, PenSquare, Mail, MessageSquare } from 'lucide-react';
import { ABOUT_COPY } from '../content/copyData';

/**
 * Replicates Ploy.ai's signature Closing Sequence:
 * 1. Giant Yellow Closing CTA Panel (#FFFA64) with floating 3D yellow balloon & scroll-fill headline reveal
 * 2. "Don't know where to start? Ask..." prompt with pink underline
 * 3. Rounded [20px] Charcoal Footer (#212121)
 */
export const FooterCTA: React.FC = () => {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const [fillProgress, setFillProgress] = useState(100);

  useEffect(() => {
    const handleScroll = () => {
      if (!headingRef.current) return;
      const rect = headingRef.current.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      // Start filling when top enters 85% of viewport, finish at 45%
      const start = vh * 0.88;
      const end = vh * 0.42;
      const raw = ((start - rect.top) / (start - end)) * 100;
      setFillProgress(Math.max(15, Math.min(100, raw)));
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="px-4 sm:px-6 pb-6 space-y-6">
      {/* 1. Giant Ploy Yellow Closing CTA Island */}
      <section className="max-w-[1360px] mx-auto rounded-[20px] bg-[#FFFA64] px-6 py-14 sm:px-16 sm:py-24 relative overflow-hidden border border-black/[0.06]">
        <div className="max-w-4xl mx-auto flex flex-col items-center text-center gap-7">
          {/* Floating 3D Yellow Balloon from Ploy */}
          <div className="w-36 sm:w-48 aspect-square -mb-3 ploy-balloon-pop pointer-events-none">
            <img
              src="https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/d3abd16c-yellow-balloon-poster.webp"
              alt="Windwings AI Solo Company"
              className="w-full h-full object-contain"
              loading="lazy"
            />
          </div>

          {/* Scroll-Fill Giant Display Headline (Strictly Single/Two-Line Balanced) */}
          <h2
            ref={headingRef}
            style={{
              backgroundImage: `linear-gradient(90deg, #18181b 0%, #18181b ${fillProgress}%, rgba(24,24,27,0.22) ${fillProgress}%)`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
            className="ploy-display-hero text-[32px] sm:text-[54px] lg:text-[66px] sm:whitespace-nowrap"
          >
            让你的审美体系，比你更努力地赚钱
          </h2>

          <p className="text-[16px] sm:text-[19px] text-[#212121]/75 max-w-2xl leading-[1.55]">
            用 AI 提升审美做高价、做溢价，做成你的一人公司。从今天的一条热门选题、一节实操日更课或一款自研插件开始。
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
            <a href="#/solo-company" className="ploy-btn-primary !px-8 !py-4 !text-[16px]">
              <span>查看 199 / 998 / 3999 会员方案</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <a href="#/courses" className="ploy-btn-secondary !px-7 !py-4 !text-[16px]">
              <span>试学《设计思维觉醒课》</span>
            </a>
          </div>
        </div>
      </section>

      {/* 2. Ploy "Ask Ploy" Style Prompt Bar */}
      <section className="py-6 text-center">
        <p className="text-[17px] text-[#212121]/72">
          不知道从哪一步开始？{' '}
          <a
            href="#/solo-company"
            className="font-semibold text-[#212121] underline decoration-[#FFB8FC] decoration-[3px] underline-offset-4 hover:decoration-[#212121] transition-colors"
          >
            先去领走今日免费热门选题与高审美风格码 →
          </a>
        </p>
      </section>

      {/* 3. Ploy Rounded [20px] Charcoal Dark Footer Island */}
      <footer className="max-w-[1360px] mx-auto rounded-[20px] bg-[#212121] text-white p-8 sm:p-12 lg:p-14 overflow-hidden relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#FFFA64] text-[#212121] font-mono font-bold text-sm">
                风
              </span>
              <span className="font-heading font-extrabold text-[22px] tracking-tight">
                个人风人院 · WINDWINGS
              </span>
            </div>
            <p className="text-[14px] text-white/65 leading-relaxed max-w-md">
              由季鹏（风翮）主理。用 AI 提升审美做高价、做溢价，做成你的一人公司——集结设计思维觉醒课、每日更新实操课、自研工具插件与每日热门选题灵感。
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-5 text-[13px] text-white/80">
              <a
                href={`mailto:${ABOUT_COPY.contact.email}`}
                className="inline-flex items-center gap-2 hover:text-[#FFFA64] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#FFFA64]" />
                <span>{ABOUT_COPY.contact.email}</span>
              </a>
              <span className="inline-flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#D1F48C]" />
                <span>微信：{ABOUT_COPY.contact.wechat}</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-[14px]">
            <div className="space-y-3">
              <span className="font-mono text-[11px] uppercase tracking-wider text-white/45 block">
                产品与课程 (Product)
              </span>
              <ul className="space-y-2 text-white/80">
                <li>
                  <a href="#/courses" className="hover:text-[#FFFA64]">
                    《设计思维觉醒课》
                  </a>
                </li>
                <li>
                  <a href="#/courses" className="hover:text-[#FFFA64]">
                    《每日更新实操课》
                  </a>
                </li>
                <li>
                  <a href="#/tools" className="hover:text-[#FFFA64]">
                    PromptAtlas 提示词中枢
                  </a>
                </li>
                <li>
                  <a href="#/tools" className="hover:text-[#FFFA64]">
                    AE-BeatSync 节拍插件
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <span className="font-mono text-[11px] uppercase tracking-wider text-white/45 block">
                解决方案与资源 (Resources)
              </span>
              <ul className="space-y-2 text-white/80">
                <li>
                  <a href="#/solo-company" className="hover:text-[#FFFA64]">
                    今日热门选题灵感
                  </a>
                </li>
                <li>
                  <a href="#/tools" className="hover:text-[#FFFA64]">
                    高审美 --sref 风格码库
                  </a>
                </li>
                <li>
                  <a href="#/tools" className="hover:text-[#FFFA64]">
                    纹理大师套装
                  </a>
                </li>
                <li>
                  <a href="#/about" className="hover:text-[#FFFA64]">
                    关于季鹏（风翮）
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <span className="font-mono text-[11px] uppercase tracking-wider text-white/45 block">
                会员与管理 (Pricing & CMS)
              </span>
              <ul className="space-y-2 text-white/80">
                <li>
                  <a href="#/solo-company" className="hover:text-[#FFFA64]">
                    ¥199 基础创作者会员
                  </a>
                </li>
                <li>
                  <a href="#/solo-company" className="hover:text-[#FFFA64]">
                    ¥998/年 全课通会员
                  </a>
                </li>
                <li>
                  <a href="#/solo-company" className="hover:text-[#FFFA64]">
                    ¥3999/年 一人公司合伙人
                  </a>
                </li>
                <li>
                  <a
                    href="#/admin"
                    className="inline-flex items-center gap-1.5 text-[#D1F48C] hover:underline"
                  >
                    <PenSquare className="w-3.5 h-3.5" />
                    <span>公众号式内容后台</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-wrap items-center justify-between gap-4 text-[12px] text-white/45 font-mono">
          <span>© {new Date().getFullYear()} FENGRENYUAN · 个人风人院 (WINDWINGS)</span>
          <span>DESIGNED WITH PLOY MOTION SYSTEM · SHIP YOUR SOLO COMPANY</span>
        </div>
      </footer>
    </div>
  );
};
