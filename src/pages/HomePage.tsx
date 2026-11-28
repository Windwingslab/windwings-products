import React, { useState } from 'react';
import { SiteCmsDatabase, ArticlePost, TIER_LABELS } from '../content/siteCmsData';
import { Orb } from '../components/Orb';
import { ArrowRight, ArrowUpRight, Copy, Check, ChevronDown, PlayCircle } from 'lucide-react';

interface HomePageProps {
  cms: SiteCmsDatabase;
  onSelectPost: (post: ArticlePost) => void;
}

const PILL = ['bg-[#FFB8FC] text-[#9A0103]', 'bg-[#C3DBFF] text-[#0A0D27]', 'bg-[#D1F48C] text-[#273416]', 'bg-[#FFFA64] text-[#441F16]'];

const SectionHead: React.FC<{ eyebrow: string; title: string; subtitle?: string; action?: React.ReactNode }> = ({ eyebrow, title, subtitle, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
    <div className="space-y-2 min-w-0">
      <span className="inline-block px-3 py-1 rounded-full bg-white border border-black/10 text-[12px] font-bold">{eyebrow}</span>
      <h2 className="ploy-section-title text-[26px] sm:text-[40px] sm:whitespace-nowrap">{title}</h2>
      {subtitle && <p className="text-[15px] text-[#64646b]">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export const HomePage: React.FC<HomePageProps> = ({ cms, onSelectPost }) => {
  const { hero, pillars, workbench, daily, personas, pricingTeaser, faq } = cms.site.home;
  const [slide, setSlide] = useState(0);
  const [tab, setTab] = useState(0);
  const [slider, setSlider] = useState(52);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (text: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    navigator.clipboard?.writeText(text);
    setCopied(text);
    setTimeout(() => setCopied(null), 1800);
  };

  const art = hero.gallery[slide] || hero.gallery[0];
  const awakening = cms.posts.filter((p) => p.category === 'awakening_course');
  const dailyCourses = cms.posts.filter((p) => p.category === 'daily_course');
  const topics = cms.posts.filter((p) => p.category === 'daily_topic');

  const tabPosts: ArticlePost[][] = [
    [awakening[0], dailyCourses[0]].filter(Boolean),
    [],
    [],
    [topics[0], dailyCourses[0]].filter(Boolean),
  ];

  return (
    <div className="space-y-20 sm:space-y-28 pb-6">
      {/* —— 首屏 —— */}
      <section className="relative pt-[120px] sm:pt-[150px] px-4 sm:px-6 overflow-hidden">
        <Orb color="pink" size={72} className="absolute top-[150px] left-[6%] hidden md:inline-block" />
        <Orb color="blue" size={44} className="absolute top-[250px] right-[9%] hidden md:inline-block" delay={0.8} />
        <Orb color="yellow" size={28} className="absolute top-[130px] right-[22%] hidden md:inline-block" delay={1.6} />

        <div className="relative max-w-[1240px] mx-auto flex flex-col items-center text-center">
          <span className="ploy-hero-enter-1 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-black/[0.08] shadow-sm text-[13px] font-bold">
            <span className="w-2 h-2 rounded-full bg-[#7CB518]" />
            {hero.eyebrow}
          </span>

          <h1 className="ploy-hero-enter-2 ploy-display-hero mt-6 text-[36px] sm:text-[64px] lg:text-[76px] sm:whitespace-nowrap">{hero.title}</h1>

          <p className="ploy-hero-enter-3 mt-4 text-[16px] sm:text-[20px] font-medium text-[#18181b]/65 sm:whitespace-nowrap">{hero.subtitle}</p>

          <div className="ploy-hero-enter-3 mt-7 flex flex-wrap justify-center gap-2.5">
            {hero.chips.map((chip, i) => (
              <a
                key={chip.label + i}
                href={chip.href}
                className={`chip-pop inline-flex items-center gap-2 pl-2 pr-4 py-2 rounded-full border border-black/[0.08] bg-white text-[14px] font-bold hover:-translate-y-0.5 hover:shadow-md transition-all`}
                style={{ animationDelay: `${0.35 + i * 0.07}s` }}
              >
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-[14px] ${PILL[i % 4]}`}>{chip.emoji}</span>
                {chip.label}
              </a>
            ))}
          </div>

          <div className="ploy-hero-enter-4 mt-8 flex flex-wrap justify-center gap-3">
            <a href={hero.primaryCta.href} className="ploy-btn-primary !px-8 !py-4 !text-[15px]">
              <span>{hero.primaryCta.label}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <a href={hero.secondaryCta.href} className="ploy-btn-secondary !px-7 !py-4 !text-[15px]">
              {hero.secondaryCta.label}
            </a>
          </div>

          {/* 视觉展台 */}
          {art && (
            <div className="ploy-hero-enter-4 w-full mt-14 ploy-section-island p-3 sm:p-4 shadow-[0_24px_60px_-24px_rgba(20,22,28,0.18)] text-left">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div className="lg:col-span-8 relative rounded-[18px] overflow-hidden bg-[#18181b] aspect-[16/9] group">
                  <img key={art.image} src={art.image} alt={art.title} className="w-full h-full object-cover fade-in transition-transform duration-700 group-hover:scale-[1.04]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/95 text-[12px] font-bold">{art.badge}</span>
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
                    <h3 className="text-[20px] sm:text-[26px] font-black text-white truncate">{art.title}</h3>
                    {art.sref && (
                      <button type="button" onClick={() => copy(art.sref)} className="shrink-0 px-3.5 py-2 rounded-full bg-white/95 hover:bg-[#FFFA64] text-[12px] font-mono font-bold inline-flex items-center gap-1.5">
                        {copied === art.sref ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied === art.sref ? '已复制' : art.sref}
                      </button>
                    )}
                  </div>
                </div>
                <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-2.5">
                  {hero.gallery.map((g, i) => (
                    <button
                      key={g.title + i}
                      type="button"
                      onMouseEnter={() => setSlide(i)}
                      onClick={() => setSlide(i)}
                      className={`p-2 rounded-2xl text-left flex items-center gap-3 border transition-all ${
                        slide === i ? 'bg-[#18181b] text-white border-[#18181b]' : 'bg-[#F4F4F4] hover:bg-white border-transparent'
                      }`}
                    >
                      <img src={g.image} alt="" className="w-16 h-12 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className={`text-[11px] font-bold ${slide === i ? 'text-[#FFFA64]' : 'text-[#64646b]'}`}>{g.badge}</div>
                        <div className="text-[13.5px] font-bold truncate">{g.title}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* —— 四大板块 —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1240px] mx-auto space-y-8">
          <SectionHead eyebrow={pillars.eyebrow} title={pillars.title} subtitle={pillars.subtitle} />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {pillars.items.map((item, i) => (
              <a key={item.title + i} href={item.href} className="ploy-visual-card reveal-card group" style={{ animationDelay: `${i * 0.08}s` }}>
                <div className="relative aspect-[16/11] overflow-hidden bg-[#18181b]">
                  <img src={item.image} alt={item.title} loading="lazy" className="w-full h-full object-cover card-img-zoom" />
                  <span className={`absolute top-3.5 left-3.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${PILL[i % 4]}`}>
                    0{i + 1} · {item.tag}
                  </span>
                </div>
                <div className="p-5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-[18px] font-black truncate">{item.title}</h3>
                    <p className="text-[13px] text-[#64646b] truncate mt-0.5">{item.desc}</p>
                  </div>
                  <span className="card-arrow-badge w-9 h-9 rounded-full bg-[#F4F4F4] flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* —— 工作台 —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1240px] mx-auto flex flex-col items-center gap-7">
          <div className="text-center space-y-2">
            <h2 className="ploy-section-title text-[26px] sm:text-[40px] sm:whitespace-nowrap">{workbench.title}</h2>
            <p className="text-[15px] text-[#64646b]">{workbench.subtitle}</p>
          </div>
          <div role="tablist" className="relative flex flex-wrap justify-center gap-1 rounded-full bg-white p-1.5 shadow-[0_6px_24px_-10px_rgba(20,22,28,0.2)] ring-1 ring-black/[0.05]">
            {pillars.items.map((item, i) => (
              <button
                key={item.tag + i}
                type="button"
                role="tab"
                aria-selected={tab === i}
                onClick={() => setTab(i)}
                className={`rounded-full px-5 py-2.5 text-[14px] font-bold transition-all ${tab === i ? 'bg-[#18181b] text-white' : 'text-[#18181b]/60 hover:text-[#18181b]'}`}
              >
                {item.tag}
              </button>
            ))}
          </div>

          <div key={tab} className="w-full ploy-section-island p-6 sm:p-10 fade-in">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-4 space-y-4">
                <span className={`inline-block px-3 py-1 rounded-full text-[12px] font-bold ${PILL[tab % 4]}`}>0{tab + 1} · {pillars.items[tab]?.tag}</span>
                <h3 className="text-[26px] sm:text-[32px] font-black tracking-[-0.03em]">{pillars.items[tab]?.title}</h3>
                <p className="text-[15px] text-[#64646b]">{pillars.items[tab]?.desc}</p>
                <a href={pillars.items[tab]?.href} className="ploy-btn-primary">
                  <span>进入专区</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              <div className="lg:col-span-8">
                {tab === 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {cms.tools.filter((t) => t.isBaseThree).slice(0, 3).map((tool) => (
                      <a key={tool.id} href="#/tools" className="ploy-visual-card group">
                        <div className="aspect-[16/11] overflow-hidden bg-[#18181b]">
                          <img src={tool.coverImage} alt={tool.shortTitle} loading="lazy" className="w-full h-full object-cover card-img-zoom" />
                        </div>
                        <div className="p-4">
                          <div className="text-[11px] font-bold text-[#5B8DEF]">{tool.badge}</div>
                          <h4 className="text-[15px] font-black truncate mt-0.5">{tool.shortTitle}</h4>
                        </div>
                      </a>
                    ))}
                  </div>
                )}

                {tab === 2 && (
                  <div className="relative rounded-[20px] overflow-hidden aspect-[16/9] select-none bg-[#18181b]">
                    <img src={workbench.sliderImage} alt="" className="absolute inset-0 w-full h-full object-cover" />
                    <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - slider}% 0 0)` }}>
                      <img src={workbench.sliderImage} alt="" className="absolute inset-0 w-full h-full object-cover grayscale contrast-75 brightness-110 blur-[1px]" />
                    </div>
                    <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-black/70 text-white text-[12px] font-bold">{workbench.sliderBefore}</span>
                    <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-[#FFFA64] text-[12px] font-bold">{workbench.sliderAfter}</span>
                    <div className="absolute inset-y-0 w-[3px] bg-white -translate-x-1/2 pointer-events-none flex items-center justify-center" style={{ left: `${slider}%` }}>
                      <span className="w-10 h-10 rounded-full bg-[#FFFA64] border-2 border-[#18181b] flex items-center justify-center font-bold shadow-lg">⇄</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={slider}
                      onChange={(e) => setSlider(Number(e.target.value))}
                      aria-label="拖动对比"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                    />
                  </div>
                )}

                {(tab === 0 || tab === 3) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {tabPosts[tab].map((post) => (
                      <button key={post.id} type="button" onClick={() => onSelectPost(post)} className="ploy-visual-card text-left group">
                        <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                          {post.coverImage && <img src={post.coverImage} alt={post.title} loading="lazy" className="w-full h-full object-cover card-img-zoom" />}
                          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/95 text-[11px] font-bold">{post.issueNumber}</span>
                        </div>
                        <div className="p-4 flex items-center justify-between gap-2">
                          <h4 className="text-[15.5px] font-black truncate">{post.title}</h4>
                          <PlayCircle className="w-5 h-5 shrink-0" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* —— 每日更新跑马灯 —— */}
      <section className="space-y-8">
        <div className="px-4 sm:px-6">
          <div className="max-w-[1240px] mx-auto">
            <SectionHead
              eyebrow={daily.eyebrow}
              title={daily.title}
              action={
                <a href="#/courses" className="inline-flex items-center gap-1.5 text-[14.5px] font-bold border-b-2 border-[#18181b] pb-0.5 shrink-0">
                  {daily.linkLabel}
                  <ArrowRight className="w-4 h-4" />
                </a>
              }
            />
          </div>
        </div>
        <div className="w-full overflow-hidden ploy-marquee-mask py-3">
          <div className="ploy-marquee-track gap-5 px-4">
            {[...cms.posts, ...cms.posts].map((post, idx) => {
              const tier = TIER_LABELS[post.accessTier];
              return (
                <button
                  key={`${post.id}-${idx}`}
                  type="button"
                  onClick={() => onSelectPost(post)}
                  className="w-[300px] sm:w-[330px] shrink-0 ploy-visual-card text-left"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                    {post.coverImage && <img src={post.coverImage} alt="" loading="lazy" className="w-full h-full object-cover card-img-zoom" />}
                    <span className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[11px] border ${tier.colorClass}`}>{tier.label}</span>
                  </div>
                  <div className="p-5">
                    <div className="text-[11px] font-mono text-[#64646b]">{post.issueNumber}</div>
                    <h3 className="text-[16.5px] font-black truncate mt-1">{post.title}</h3>
                    <p className="text-[13px] text-[#64646b] truncate mt-1">{post.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* —— 适合谁 —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1240px] mx-auto space-y-8">
          <SectionHead eyebrow={personas.eyebrow} title={personas.title} subtitle={personas.subtitle} />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {personas.items.map((p, i) => (
              <div key={p.title + i} className="ploy-visual-card flex flex-col">
                <div className="relative aspect-[16/11] overflow-hidden bg-[#18181b]">
                  <img src={p.image} alt={p.title} loading="lazy" className="w-full h-full object-cover card-img-zoom" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <h3 className="absolute bottom-3 left-4 right-4 text-white text-[16.5px] font-black truncate">{p.title}</h3>
                </div>
                <div className="p-5 space-y-3 flex-1 flex flex-col">
                  <p className="text-[13.5px] text-[#64646b]">{p.pain}</p>
                  <p className="text-[14px] font-bold flex-1">→ {p.outcome}</p>
                  <a href="#/pricing" className={`self-start px-3 py-1 rounded-full text-[12px] font-bold ${PILL[i % 4]}`}>{p.path}</a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* —— 价格入口 —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1240px] mx-auto space-y-8">
          <SectionHead
            eyebrow={pricingTeaser.eyebrow}
            title={pricingTeaser.title}
            subtitle={pricingTeaser.subtitle}
            action={
              <a href="#/pricing" className="ploy-btn-secondary shrink-0">
                {pricingTeaser.linkLabel}
                <ArrowRight className="w-4 h-4" />
              </a>
            }
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {cms.membershipTiers.map((t, i) => (
              <a
                key={t.id}
                href="#/pricing"
                className={`rounded-[24px] p-6 border transition-all hover:-translate-y-1 ${t.featured ? 'bg-[#18181b] text-white border-[#18181b]' : 'bg-white border-black/[0.08]'}`}
              >
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${[PILL[1], PILL[2], PILL[3]][i % 3]}`}>{t.badge}</span>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-[44px] font-black tracking-[-0.04em] tabular-nums">¥{t.price}</span>
                  <span className={`text-[13px] font-bold ${t.featured ? 'text-white/60' : 'text-[#64646b]'}`}>{t.period}</span>
                </div>
                <div className="text-[17px] font-black mt-1">{t.name}</div>
                <p className={`text-[13.5px] mt-1 ${t.featured ? 'text-white/70' : 'text-[#64646b]'}`}>{t.tagline}</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* —— FAQ —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1000px] mx-auto ploy-section-island px-6 py-10 sm:px-12 sm:py-14 space-y-6">
          <h2 className="ploy-section-title text-[26px] sm:text-[36px]">{faq.title}</h2>
          <div className="divide-y divide-black/[0.08] border-y border-black/[0.08]">
            {faq.items.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={idx}>
                  <button type="button" onClick={() => setOpenFaq(open ? null : idx)} className="w-full py-5 flex items-center justify-between gap-4 text-left">
                    <h3 className="text-[16.5px] sm:text-[19px] font-bold">{item.q}</h3>
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${open ? 'rotate-180 bg-[#FFFA64]' : 'bg-[#F4F4F4]'}`}>
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </button>
                  <div className={`grid transition-all duration-300 ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                    <div className="overflow-hidden">
                      <p className="pb-5 pr-8 text-[14.5px] leading-[1.75] text-[#64646b] whitespace-pre-line">{item.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
