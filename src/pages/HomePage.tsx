import React, { useEffect, useState } from 'react';
import {
  SiteCmsDatabase,
  ArticlePost,
  TIER_LABELS,
} from '../content/siteCmsData';
import { MembershipSection } from '../components/MembershipSection';
import {
  ArrowRight,
  ArrowUpRight,
  Copy,
  Check,
  PlayCircle,
  MousePointer,
  ChevronDown,
  BookOpen,
  Wrench,
  Flame,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';

interface HomePageProps {
  cms: SiteCmsDatabase;
  onSelectPost: (post: ArticlePost) => void;
}

const HERO_GALLERY_ITEMS = [
  {
    id: 'stage-en',
    badge: '演唱会级现场视觉',
    title: 'EN 大型开场影像 · 暗调粒子图腾',
    metric: '商业交付溢价 ¥30,000+',
    sref: '--sref 3910482910 --stylize 400',
    image: './visuals/en-cover.jpg',
    pillColor: 'bg-[#FFFA64] text-[#441F16]',
  },
  {
    id: 'stage-xuliang',
    badge: '巡演主视觉 & VJ',
    title: '徐良《友情出演》舞台大屏视觉',
    metric: 'AE-BeatSync 音画同步',
    sref: '--sref 7738291045 --ar 21:9',
    image: './visuals/xuliang-live.jpg',
    pillColor: 'bg-[#FFB8FC] text-[#9A0103]',
  },
  {
    id: 'luxury-glass',
    badge: '高客单品牌电商',
    title: '高奢琉璃焦散折射 · 静物主视觉',
    metric: '单套海报溢价 +300%',
    sref: '--sref 1094827561 --stylize 350',
    image:
      'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/a49eb3e1-demo-fluted-glass-challenger.webp',
    pillColor: 'bg-[#C3DBFF] text-[#0A0D27]',
  },
  {
    id: 'motion-3d',
    badge: '3D 空间动态阵列',
    title: 'AE 环形阵列 × 金属光影材质包',
    metric: '15 分钟自动化产线',
    sref: '--sref 5920184729 --v 6.1',
    image:
      'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/ai-demo-tessoro-spotify-discs-261027021139.webp',
    pillColor: 'bg-[#D1F48C] text-[#273416]',
  },
];

const GROWTH_LOOP_STEPS = [
  {
    num: '01',
    title: '第一周 · 审美觉醒与高价定位',
    shortLabel: '审美觉醒定高价',
    desc: '掌握赛事与演唱会级 70/20/5/5 审美控场体系，把普通执行升级为高客单方案。',
    tag: '《设计思维觉醒课》',
    color: 'bg-[#FFB8FC]',
    image: './visuals/en-cover.jpg',
    mockMetric: '客单价提升 300%',
  },
  {
    num: '02',
    title: '第二周 · 工具插件与素材提效',
    shortLabel: '自研工具提效 10x',
    desc: '用 PromptAtlas 管风格码，用 AE-BeatSync 自动卡点，15 分钟产出大片。',
    tag: '自研工具 + 纹理包',
    color: 'bg-[#C3DBFF]',
    image:
      'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/ai-demo-tessoro-spotify-bars-261027021139.webp',
    mockMetric: '耗时缩短 75%',
  },
  {
    num: '03',
    title: '第三周 · 每日热点选题拿流量',
    shortLabel: '每日选题拿流量',
    desc: '每天直接复用「今日热门选题灵感」与高审美风格码，吸引高预算甲方私信。',
    tag: '每日灵感 × 每日课',
    color: 'bg-[#D1F48C]',
    image: './visuals/xuliang-live.jpg',
    mockMetric: '点击率提升 2.4x',
  },
  {
    num: '04',
    title: '第四周 · 一人公司陪跑与分销',
    shortLabel: '私域成交与分销',
    desc: '风哥每日陪伴打卡监督、内部直播交流、项目合作派单，共享新品官方分销权。',
    tag: '3999/年 合伙人闭环',
    color: 'bg-[#FFFA64]',
    image:
      'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/ai-demo-tessoro-uber-hero-261027021936.webp',
    mockMetric: '卖时间 → 卖资产',
  },
];

const FAQ_ITEMS = [
  {
    q: '「个人风人院」主要帮我解决什么核心问题？',
    a: '核心解决一件事：用 AI 提升审美做高价、做溢价，做成你的一人公司。我们将《设计思维觉醒课》、《每日更新实操课》、自研 AI/AE 工具插件、商业纹理风格码资产与「每日热门选题灵感」整合为一套可直接变现的商业系统。',
  },
  {
    q: '《设计思维觉醒课》和《每日更新课》有什么区别？',
    a: '《设计思维觉醒课》是构建高客单价审美护城河与商业报价逻辑的核心体系课（解决“凭什么卖得贵”）；《每日更新实操课》则是不断连载的前沿工作流专栏（解决“最新最火的视觉效果怎么做”）。',
  },
  {
    q: '199 元、998 元/年、3999 元/年 三档会员怎么选？',
    a: '• 199 元会员：解锁 3 款基础工具（PromptAtlas / TopicAgent / AE-BeatSync）+ 每日社群热点选题与高审美风格码推送 + 部分课程权限。\n• 998 元/年（最受欢迎）：全栈订阅制，包含高级 AI 课程、《设计思维觉醒课》以及风人院所有课程（含全年每日更新课）权限全部打开。\n• 3999 元/年：一人公司高阶合伙人，含专属高级社群项目合作机会、风哥每天专属陪你打卡监督+定期内部直播、解锁全站所有功能，并享有所有新产品的第一体系体验、使用权及分销权。',
  },
  {
    q: '每天更新的「热门选题灵感」和「每日课程」从哪里发布？',
    a: '点击顶栏右上角「公众号后台」即可进入内置的公众号式图文管理系统，支持上传本地封面与配图、插入一键复制风格码卡，并一键同步至全网。',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ cms, onSelectPost }) => {
  const [activeHeroSlide, setActiveHeroSlide] = useState<number>(0);
  const [activeToolkitTab, setActiveToolkitTab] = useState<number>(0);
  const [activeLoopStep, setActiveLoopStep] = useState<number>(0);
  const [sliderPos, setSliderPos] = useState<number>(54);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const awakeningPosts = cms.posts.filter(
    (p) => p.category === 'awakening_course'
  );
  const dailyCoursePosts = cms.posts.filter(
    (p) => p.category === 'daily_course'
  );
  const dailyTopicPosts = cms.posts.filter((p) => p.category === 'daily_topic');

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveLoopStep((prev) => (prev + 1) % GROWTH_LOOP_STEPS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const handleCopy = (code: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const currentHeroArt = HERO_GALLERY_ITEMS[activeHeroSlide];

  return (
    <div className="space-y-12 sm:space-y-16 pb-10">
      {/* —— 1. HERO SECTION: 严格锁死两行对称标题 + 交互式高清视觉 Bento 舞台 —— */}
      <section className="relative pt-[118px] sm:pt-[142px] pb-4 px-4 sm:px-6">
        <div className="max-w-[1240px] mx-auto flex flex-col items-center text-center gap-6">
          {/* Top Status Pill */}
          <div className="ploy-hero-enter-1 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-black/[0.08] shadow-sm text-[13px] font-bold text-[#18181b]">
            <span className="w-2 h-2 rounded-full bg-[#7CB518] animate-ping" />
            <span>个人风人院 · 课程 × 工具 × 素材 × 每日选题灵感</span>
          </div>

          {/* Strictly Locked 2-Line Hero Title (Never breaks into 3 jagged lines!) */}
          <h1 className="ploy-hero-enter-2 ploy-display-hero text-[30px] sm:text-[50px] lg:text-[64px] tracking-[-0.035em] leading-[1.16]">
            <span className="block sm:whitespace-nowrap">
              用 AI 提升审美，做高价与溢价
            </span>
            <span className="block sm:whitespace-nowrap mt-1">
              把你的手艺
              <span className="inline-block relative align-middle w-[44px] h-[44px] sm:w-[68px] sm:h-[68px] lg:w-[78px] lg:h-[78px] mx-1.5 -mt-2">
                <img
                  src="https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/f7d53b84-pink-balloon-poster.webp"
                  alt="3D Balloon"
                  className="w-full h-full object-contain ploy-balloon-pop"
                />
              </span>
              做成一人公司
            </span>
          </h1>

          {/* Single crisp subtitle */}
          <p className="ploy-hero-enter-3 text-[15px] sm:text-[17.5px] text-[#18181b]/70 max-w-[640px] leading-[1.6]">
            集结《设计思维觉醒课》、每日连载实操课、自研 AI/AE 效率插件与今日热门选题灵感。
          </p>

          {/* Dual Pill CTAs */}
          <div className="ploy-hero-enter-3 flex flex-wrap items-center justify-center gap-3.5">
            <a
              href="#/solo-company"
              className="ploy-btn-primary !px-8 !py-4 !text-[15px]"
            >
              <span>立即开启一人公司</span>
              <span className="text-[#FFFA64] font-mono text-[13px]">
                ¥199起
              </span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="#/courses"
              className="ploy-btn-secondary !px-7 !py-4 !text-[15px]"
            >
              <span>进入独立课程专页</span>
            </a>
          </div>

          {/* —— HERO INTERACTIVE VISUAL BENTO STAGE (大幅增加首屏高清视觉比重) —— */}
          <div className="ploy-hero-enter-4 w-full mt-4 ploy-section-island p-3 sm:p-5 shadow-[0_24px_60px_-20px_rgba(20,22,28,0.14)] text-left">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Left 8 Cols: Active High-Res Visual Stage */}
              <div className="lg:col-span-8 relative rounded-[18px] overflow-hidden bg-[#18181b] aspect-[16/9.5] group">
                <img
                  key={currentHeroArt.image}
                  src={currentHeroArt.image}
                  alt={currentHeroArt.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                {/* Top Floating Badge */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                  <span
                    className={`px-3 py-1 rounded-full font-mono text-[11px] font-bold shadow-sm ${currentHeroArt.pillColor}`}
                  >
                    {currentHeroArt.badge}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-black/65 backdrop-blur-md text-white font-mono text-[11px] font-bold border border-white/15">
                    {currentHeroArt.metric}
                  </span>
                </div>

                {/* Bottom Visual Info & 1-Click Style Code Copy */}
                <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] text-[#FFFA64] uppercase">
                      WINDWINGS VISUAL SYSTEM // 实战样本
                    </p>
                    <h3 className="text-[20px] sm:text-[26px] font-bold text-white tracking-tight truncate">
                      {currentHeroArt.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(currentHeroArt.sref)}
                    className="px-4 py-2 rounded-full bg-white/95 hover:bg-[#FFFA64] text-[#18181b] font-mono text-[11.5px] font-bold inline-flex items-center gap-1.5 shadow-lg transition-transform hover:scale-105 shrink-0"
                  >
                    {copiedCode === currentHeroArt.sref ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#273416]" />
                        <span>已复制风格码</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>复制 {currentHeroArt.sref}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Right 4 Cols: 4 Visual Switcher Thumbnails */}
              <div className="lg:col-span-4 flex flex-col justify-between gap-2.5">
                {HERO_GALLERY_ITEMS.map((item, idx) => {
                  const active = activeHeroSlide === idx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveHeroSlide(idx)}
                      onClick={() => setActiveHeroSlide(idx)}
                      className={`w-full p-2.5 rounded-2xl border text-left flex items-center gap-3.5 transition-all ${
                        active
                          ? 'bg-[#18181b] text-white border-[#18181b] shadow-md scale-[1.01]'
                          : 'bg-[#F4F4F4] hover:bg-white text-[#18181b] border-black/[0.06]'
                      }`}
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-16 h-14 rounded-xl object-cover shrink-0 border border-white/10"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`font-mono text-[10px] font-bold ${
                              active ? 'text-[#FFFA64]' : 'text-[#64646b]'
                            }`}
                          >
                            0{idx + 1} · {item.badge}
                          </span>
                        </div>
                        <div className="text-[14px] font-bold truncate mt-0.5">
                          {item.title}
                        </div>
                        <div
                          className={`font-mono text-[10.5px] truncate mt-0.5 ${
                            active ? 'text-white/70' : 'text-[#64646b]'
                          }`}
                        >
                          {item.sref}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* —— 2. 四大核心板块视觉卡片矩阵 (Visual-First 4 Pillars: 课程 / 工具 / 素材 / 每日灵感钩子) —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1240px] mx-auto space-y-8">
          {/* Strictly Single-Line Section Heading */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-block px-3 py-1 rounded-full bg-white border border-black/10 font-mono text-[11px] font-bold text-[#18181b]">
                FOUR CORE PILLARS · 四大核心板块
              </span>
              <h2 className="ploy-section-title text-[28px] sm:text-[40px] sm:whitespace-nowrap">
                从审美觉醒到一人公司变现
              </h2>
            </div>
            <p className="text-[14.5px] text-[#64646b] max-w-md">
              下滑探索课程、自研工具、高审美素材资产与每日热点选题钩子。
            </p>
          </div>

          {/* 4 Visual-Rich Pillar Cards (70% Image, 1-line title, 1-line subtitle) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                num: '01',
                tag: '课程体系',
                pill: 'bg-[#FFB8FC] text-[#9A0103]',
                balloon:
                  'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/ab280c11-0666fd88-blue-balloon-poster.webp',
                image: './visuals/en-cover.jpg',
                title: '觉醒课 × 每日更新课',
                desc: '底层高价审美系统 + 每日实操连载',
                href: '#/courses',
              },
              {
                num: '02',
                tag: '产品工具',
                pill: 'bg-[#C3DBFF] text-[#0A0D27]',
                balloon:
                  'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/fe5eac94-dda2ec24-green-balloon-poster.webp',
                image:
                  'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/f949a695-demo-tessoro-color-panels.webp',
                title: '6 款自研 AI / AE 插件',
                desc: '199 会员直接解锁 3 款核心基础工具',
                href: '#/tools',
              },
              {
                num: '03',
                tag: '素材资产',
                pill: 'bg-[#D1F48C] text-[#273416]',
                balloon:
                  'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/1e89e19c-d3abd16c-yellow-balloon-poster.webp',
                image: './visuals/en-detail-2.jpg',
                title: '纹理大师包 & 风格码库',
                desc: '4K 商业材质肌理与实测 --sref 图鉴',
                href: '#/tools',
              },
              {
                num: '04',
                tag: '基础钩子',
                pill: 'bg-[#FFFA64] text-[#441F16]',
                balloon:
                  'https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/f7d53b84-pink-balloon-poster.webp',
                image: './visuals/xuliang-live.jpg',
                title: '每日热门选题 × 每日课',
                desc: '每天领走一条爆款选题与高审美提示词',
                href: '#/solo-company',
              },
            ].map((item) => (
              <a
                key={item.num}
                href={item.href}
                className="ploy-visual-card flex flex-col justify-between group"
              >
                {/* Top 16:10 Image Container */}
                <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover card-img-zoom"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20" />
                  <span
                    className={`absolute top-3.5 left-3.5 px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold ${item.pill}`}
                  >
                    {item.num} · {item.tag}
                  </span>
                  <img
                    src={item.balloon}
                    alt=""
                    className="absolute bottom-2.5 right-3 w-11 h-11 object-contain drop-shadow-md transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-12"
                  />
                </div>

                {/* Bottom Crisp 1-Line Title + 1-Line Subtitle */}
                <div className="p-5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-[18px] font-bold text-[#18181b] truncate">
                      {item.title}
                    </h3>
                    <p className="text-[13px] text-[#64646b] truncate mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                  <span className="card-arrow-badge w-9 h-9 rounded-full bg-[#F4F4F4] flex items-center justify-center shrink-0 text-[#18181b]">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* —— 3. 四合一胶囊交互工作台 (含可拖拽 A/B 视觉对比滑块 & 仿真光标动效) —— */}
      <section className="px-4 sm:px-6 py-4">
        <div className="max-w-[1240px] mx-auto flex flex-col items-center gap-7">
          <div className="text-center space-y-2">
            <h2 className="ploy-section-title text-[28px] sm:text-[42px] sm:whitespace-nowrap">
              四大核心模块，一站式工作台
            </h2>
            <p className="text-[15.5px] text-[#64646b]">
              切换下方胶囊，体验课程连载、工具自动触发、A/B 审美对比滑块与每日选题灵感。
            </p>
          </div>

          {/* Floating White Pill Tabs */}
          <div
            role="tablist"
            className="flex flex-wrap justify-center gap-1.5 rounded-full bg-white p-1.5 shadow-[0_6px_24px_-10px_rgba(20,22,28,0.2)] ring-1 ring-black/[0.05]"
          >
            {[
              { idx: 0, label: '01 · 课程专区预览', icon: BookOpen },
              { idx: 1, label: '02 · 自研工具直达', icon: Wrench },
              { idx: 2, label: '03 · 审美溢价拖拽对比', icon: SlidersHorizontal },
              { idx: 3, label: '04 · 每日灵感 × 每日课', icon: Flame },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeToolkitTab === tab.idx;
              return (
                <button
                  key={tab.idx}
                  type="button"
                  onClick={() => setActiveToolkitTab(tab.idx)}
                  className={`cursor-pointer whitespace-nowrap rounded-full px-5 py-2.5 text-[13.5px] font-bold transition-all inline-flex items-center gap-2 ${
                    active
                      ? 'bg-[#18181b] text-white shadow-sm scale-[1.02]'
                      : 'text-[#18181b]/70 hover:text-[#18181b] hover:bg-[#F4F4F4]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive Stage Island */}
          <div className="w-full ploy-section-island p-6 sm:p-10">
            {/* TAB 0: 课程体系（大图视觉卡展示《设计思维觉醒课》与《每日更新课》） */}
            {activeToolkitTab === 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-4 space-y-4">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#FFB8FC] text-[#9A0103] font-mono text-[11px] font-bold">
                    01 · 独立课程专区
                  </span>
                  <h3 className="text-[26px] sm:text-[32px] font-extrabold tracking-[-0.03em] text-[#18181b] leading-tight">
                    觉醒课 × 每日更新课
                  </h3>
                  <p className="text-[14.5px] text-[#64646b] leading-relaxed">
                    第一板块《设计思维觉醒课》重塑高价审美体系；第二板块《每日更新课》按日连载最新 AI 实操。
                  </p>
                  <div className="pt-2 flex flex-wrap gap-2.5">
                    <a href="#/courses" className="ploy-btn-primary">
                      <span>进入独立课程专页</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[awakeningPosts[0], dailyCoursePosts[0]].map(
                    (post, idx) =>
                      post && (
                        <div
                          key={post.id}
                          onClick={() => onSelectPost(post)}
                          className="ploy-visual-card cursor-pointer group bg-[#F4F4F4]"
                        >
                          <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                            <img
                              src={post.coverImage}
                              alt={post.title}
                              className="w-full h-full object-cover card-img-zoom"
                            />
                            <span
                              className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                                idx === 0
                                  ? 'bg-[#FFB8FC] text-[#9A0103]'
                                  : 'bg-[#D1F48C] text-[#273416]'
                              }`}
                            >
                              {idx === 0
                                ? '第一课程 · 设计思维觉醒'
                                : '第二课程 · 每日更新连载'}
                            </span>
                          </div>
                          <div className="p-4 bg-white flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-mono text-[10.5px] text-[#64646b]">
                                {post.issueNumber}
                              </div>
                              <h4 className="text-[16px] font-bold text-[#18181b] truncate mt-0.5">
                                {post.title}
                              </h4>
                            </div>
                            <PlayCircle className="w-5 h-5 text-[#18181b] shrink-0 group-hover:scale-110 transition-transform" />
                          </div>
                        </div>
                      )
                  )}
                </div>
              </div>
            )}

            {/* TAB 1: 自研工具插件（图文卡片 + 仿真光标点击动效） */}
            {activeToolkitTab === 1 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-4 space-y-4">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#C3DBFF] text-[#0A0D27] font-mono text-[11px] font-bold">
                    02 · 产品工具直达
                  </span>
                  <h3 className="text-[26px] sm:text-[32px] font-extrabold tracking-[-0.03em] text-[#18181b] leading-tight">
                    199 元解锁 3 款基础工具
                  </h3>
                  <p className="text-[14.5px] text-[#64646b] leading-relaxed">
                    PromptAtlas 提示词中枢、TopicAgent 爆款选题验证、AE-BeatSync 节拍同步插件一键直达。
                  </p>
                  <div className="pt-2">
                    <a href="#/tools" className="ploy-btn-primary">
                      <span>进入工具与素材专页</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4 relative">
                  {cms.tools.slice(0, 3).map((tool, idx) => (
                    <a
                      key={tool.id}
                      href="#/tools"
                      className={`ploy-visual-card block ${
                        idx === 0 ? 'anim-ploy-ring' : ''
                      }`}
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                        <img
                          src={tool.coverImage}
                          alt={tool.shortTitle}
                          className="w-full h-full object-cover card-img-zoom"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#C3DBFF] text-[#0A0D27] font-mono text-[10px] font-bold">
                          基础工具 #{idx + 1}
                        </span>
                      </div>
                      <div className="p-4">
                        <h4 className="text-[15.5px] font-bold text-[#18181b] truncate">
                          {tool.shortTitle}
                        </h4>
                        <p className="text-[12px] text-[#64646b] truncate mt-0.5">
                          {tool.summary}
                        </p>
                      </div>
                    </a>
                  ))}

                  {/* Ploy Animated Cursor */}
                  <div className="pointer-events-none absolute left-[22%] bottom-[14%] z-20 anim-ploy-cursor flex items-center gap-1.5">
                    <div className="w-7 h-7 rounded-full bg-[#18181b] text-[#FFFA64] flex items-center justify-center shadow-lg">
                      <MousePointer className="w-3.5 h-3.5" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#5B8DEF] text-white font-mono text-[10px] font-bold shadow-md">
                      点击直达工具
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: 可拖拽的 A/B 审美溢价对比滑块 (Interactive Before/After Visual Slider!) */}
            {activeToolkitTab === 2 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-4 space-y-4">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#D1F48C] text-[#273416] font-mono text-[11px] font-bold">
                    03 · 交互式视觉对比
                  </span>
                  <h3 className="text-[26px] sm:text-[32px] font-extrabold tracking-[-0.03em] text-[#18181b] leading-tight">
                    左右拖动滑块，看审美溢价差距
                  </h3>
                  <p className="text-[14.5px] text-[#64646b] leading-relaxed">
                    叠加《纹理大师套装》与风人院实测 <code className="font-mono text-[#18181b]">--sref</code> 风格码，把 300 元的平庸直出图变成 5,000 元的商业主视觉。
                  </p>
                  <div className="pt-2">
                    <a href="#/tools" className="ploy-btn-primary">
                      <span>获取纹理包与风格码库</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                {/* Right Interactive Before/After Image Slider */}
                <div className="lg:col-span-8 space-y-3">
                  <div className="relative rounded-[20px] overflow-hidden aspect-[16/9] select-none border border-black/10 shadow-md bg-[#18181b]">
                    {/* AFTER Image (Full width underneath: High-aesthetic Challenger) */}
                    <img
                      src="https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/a49eb3e1-demo-fluted-glass-challenger.webp"
                      alt="After High Aesthetic"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-[#FFFA64] text-[#18181b] font-mono text-[11px] font-bold shadow">
                      AFTER · 风人院风格码 + 纹理大师 (报价 ¥5,000)
                    </span>

                    {/* BEFORE Image (Clipped by sliderPos) */}
                    <div
                      style={{ width: `${sliderPos}%` }}
                      className="absolute inset-y-0 left-0 overflow-hidden"
                    >
                      <img
                        src="https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/048618bc-demo-fluted-glass-hero.webp"
                        alt="Before Standard Output"
                        className="w-full h-full object-cover filter saturate-50 contrast-90"
                        style={{ width: '100vw', maxWidth: '800px' }}
                      />
                      <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-black/70 text-white font-mono text-[11px] font-bold">
                        BEFORE · 普通直出 (报价 ¥300)
                      </span>
                    </div>

                    {/* Divider Handle */}
                    <div
                      style={{ left: `${sliderPos}%` }}
                      className="absolute inset-y-0 w-1 bg-white shadow-[0_0_12px_rgba(0,0,0,0.5)] -translate-x-1/2 pointer-events-none flex items-center justify-center"
                    >
                      <div className="w-9 h-9 rounded-full bg-[#FFFA64] border-2 border-[#18181b] text-[#18181b] flex items-center justify-center shadow-lg font-mono text-[11px] font-bold">
                        ⇄
                      </div>
                    </div>

                    {/* Range Input Overlay for Smooth Touch & Mouse Drag */}
                    <input
                      type="range"
                      min={10}
                      max={90}
                      value={sliderPos}
                      onChange={(e) => setSliderPos(Number(e.target.value))}
                      aria-label="左右拖动对比视觉效果"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: 每日灵感推送 × 每日课程合并钩子 */}
            {activeToolkitTab === 3 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-4 space-y-4">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#FFFA64] text-[#441F16] font-mono text-[11px] font-bold">
                    04 · 基础钩子引擎
                  </span>
                  <h3 className="text-[26px] sm:text-[32px] font-extrabold tracking-[-0.03em] text-[#18181b] leading-tight">
                    每日选题灵感 × 每日微课
                  </h3>
                  <p className="text-[14.5px] text-[#64646b] leading-relaxed">
                    将每日热点选题推送、高审美提示词风格码和每日实操课合二为一，每天来领走一条爆款钩子。
                  </p>
                  <div className="pt-2">
                    <a href="#/solo-company" className="ploy-btn-primary">
                      <span>进入今日热门选题专区</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[dailyTopicPosts[0], dailyCoursePosts[0]].map(
                    (post) =>
                      post && (
                        <div
                          key={post.id}
                          onClick={() => onSelectPost(post)}
                          className="ploy-visual-card cursor-pointer group"
                        >
                          <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                            <img
                              src={post.coverImage}
                              alt={post.title}
                              className="w-full h-full object-cover card-img-zoom"
                            />
                            <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#FFFA64] text-[#441F16] font-mono text-[10px] font-bold">
                              {post.issueNumber}
                            </span>
                          </div>
                          <div className="p-4 space-y-2.5">
                            <h4 className="text-[16px] font-bold text-[#18181b] truncate">
                              {post.title}
                            </h4>
                            {post.styleRefCode && (
                              <div className="flex items-center justify-between gap-2 bg-[#F4F4F4] px-3 py-1.5 rounded-full">
                                <code className="font-mono text-[11px] text-[#18181b] truncate">
                                  {post.styleRefCode}
                                </code>
                                <button
                                  type="button"
                                  onClick={(e) =>
                                    handleCopy(post.styleRefCode!, e)
                                  }
                                  className="text-[11px] font-mono font-bold text-[#5B8DEF] shrink-0"
                                >
                                  {copiedCode === post.styleRefCode
                                    ? '已复制'
                                    : '复制'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* —— 4. 一人公司四步复利飞轮 (带高清视觉大图切换 + 自动进度条) —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1240px] mx-auto ploy-section-island p-6 sm:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10">
            {/* Left 7 Cols: Visual Preview Card */}
            <div className="lg:col-span-7 space-y-4">
              <div className="relative rounded-[20px] overflow-hidden aspect-[16/9.5] bg-[#18181b] border border-black/10">
                <img
                  key={GROWTH_LOOP_STEPS[activeLoopStep].image}
                  src={GROWTH_LOOP_STEPS[activeLoopStep].image}
                  alt={GROWTH_LOOP_STEPS[activeLoopStep].title}
                  className="w-full h-full object-cover transition-all duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                  <span
                    className={`px-3 py-1 rounded-full font-mono text-[11px] font-bold text-[#18181b] ${GROWTH_LOOP_STEPS[activeLoopStep].color}`}
                  >
                    STEP {GROWTH_LOOP_STEPS[activeLoopStep].num} ·{' '}
                    {GROWTH_LOOP_STEPS[activeLoopStep].tag}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#D1F48C] text-[#273416] font-mono text-[11px] font-bold">
                    {GROWTH_LOOP_STEPS[activeLoopStep].mockMetric}
                  </span>
                </div>

                <div className="absolute bottom-5 left-5 right-5 text-white space-y-1">
                  <h3 className="text-[22px] sm:text-[26px] font-bold truncate">
                    {GROWTH_LOOP_STEPS[activeLoopStep].title}
                  </h3>
                  <p className="text-[14px] text-white/80 line-clamp-2">
                    {GROWTH_LOOP_STEPS[activeLoopStep].desc}
                  </p>
                </div>
              </div>

              {/* 4 Step Selector Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {GROWTH_LOOP_STEPS.map((step, idx) => {
                  const isCurrent = activeLoopStep === idx;
                  return (
                    <button
                      key={step.num}
                      type="button"
                      onClick={() => setActiveLoopStep(idx)}
                      className={`p-3 rounded-2xl text-left border transition-all ${
                        isCurrent
                          ? 'bg-[#18181b] text-white border-[#18181b] shadow-sm'
                          : 'bg-[#F4F4F4] text-[#18181b] border-black/[0.06] hover:bg-white'
                      }`}
                    >
                      <div
                        className={`font-mono text-[10px] font-bold ${
                          isCurrent ? 'text-[#FFFA64]' : 'text-[#64646b]'
                        }`}
                      >
                        STEP {step.num}
                      </div>
                      <div className="text-[13px] font-bold truncate mt-0.5">
                        {step.shortLabel}
                      </div>
                      <div className="mt-2 h-1 w-full rounded-full bg-white/20 overflow-hidden">
                        {isCurrent && (
                          <div className="h-full bg-[#FFFA64] anim-ploy-progress" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 5 Cols: Crisp Copy */}
            <div className="lg:col-span-5 space-y-5">
              <span className="inline-block px-3 py-1 rounded-full bg-[#FFFA64] text-[#441F16] font-mono text-[11px] font-bold">
                SOLO COMPANY FLYWHEEL · 增长飞轮
              </span>
              <h2 className="ploy-section-title text-[28px] sm:text-[38px]">
                四步跑通你的一人公司
              </h2>
              <p className="text-[15.5px] leading-[1.65] text-[#64646b]">
                停止手工作坊式的「卖时间」。在风人院，你学到的审美体系、领到的每日热点选题和自研工具，都会沉淀为能反复售卖的数字资产。
              </p>
              <a
                href="#/solo-company"
                className="ploy-btn-primary !px-6 !py-3.5"
              >
                <span>查看一人公司方案与三档会员</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* —— 5. PLOYBOOKS-STYLE VISUAL MARQUEE (每张滚动卡片均带高清视觉封面 + 单行标题!) —— */}
      <section className="py-6 flex flex-col gap-7">
        <div className="px-4 sm:px-6">
          <div className="max-w-[1240px] mx-auto flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#64646b]">
                DAILY STREAM // 每日灵感推送 × 每日课程连载
              </span>
              <h2 className="ploy-section-title text-[28px] sm:text-[40px] sm:whitespace-nowrap">
                每日热门选题 × 每日实操微课
              </h2>
            </div>
            <a
              href="#/courses"
              className="inline-flex items-center gap-1.5 text-[14.5px] font-bold text-[#18181b] border-b-2 border-[#18181b] pb-0.5"
            >
              <span>查看全部课程与日更专栏</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Horizontal Auto-Scrolling Visual Cards */}
        <div className="w-full overflow-hidden ploy-marquee-mask py-3">
          <div className="ploy-marquee-track gap-5 px-4">
            {[...cms.posts, ...cms.posts].map((post, idx) => {
              const tier = TIER_LABELS[post.accessTier];
              return (
                <article
                  key={`${post.id}-${idx}`}
                  onClick={() => onSelectPost(post)}
                  className="w-[310px] sm:w-[340px] shrink-0 ploy-visual-card cursor-pointer flex flex-col justify-between"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                    {post.coverImage && (
                      <img
                        src={post.coverImage}
                        alt={post.title}
                        className="w-full h-full object-cover card-img-zoom"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/95 text-[#18181b] font-mono text-[10px] font-bold">
                      {post.issueNumber}
                    </span>
                    <span
                      className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${tier.colorClass}`}
                    >
                      {tier.label}
                    </span>
                  </div>

                  <div className="p-5 space-y-2">
                    <h3 className="text-[17px] font-bold text-[#18181b] truncate">
                      {post.title}
                    </h3>
                    <p className="text-[13px] text-[#64646b] line-clamp-1">
                      {post.subtitle}
                    </p>
                    <div className="pt-2 border-t border-black/[0.06] flex items-center justify-between text-[11.5px] font-bold text-[#18181b]">
                      <span className="font-mono text-[#64646b]">
                        {post.date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        阅读全文 <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* —— 6. 「适合谁」板块（配视觉封面图 + 严格单行标题） —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1240px] mx-auto ploy-section-island p-6 sm:p-12 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-block px-3 py-1 rounded-full bg-[#FFB8FC] text-[#9A0103] font-mono text-[11px] font-bold">
                WHO IS THIS FOR · 适合谁加入
              </span>
              <h2 className="ploy-section-title text-[28px] sm:text-[40px] sm:whitespace-nowrap">
                用 AI 提升审美，做成一人公司
              </h2>
            </div>
            <p className="text-[14.5px] text-[#64646b] max-w-md">
              针对 4 类典型视觉创作者的痛点，提供可落地的商业升级路径。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {cms.valueProposition.personas.map((p, idx) => {
              const pillColors = [
                'bg-[#C3DBFF] text-[#0A0D27]',
                'bg-[#D1F48C] text-[#273416]',
                'bg-[#FFB8FC] text-[#9A0103]',
                'bg-[#FFFA64] text-[#441F16]',
              ];
              return (
                <div
                  key={p.id}
                  className="ploy-visual-card flex flex-col justify-between bg-[#F4F4F4]"
                >
                  <div>
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                      <img
                        src={p.coverImage}
                        alt={p.roleTitle}
                        className="w-full h-full object-cover card-img-zoom"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                      <span
                        className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                          pillColors[idx % pillColors.length]
                        }`}
                      >
                        画像 {p.index}
                      </span>
                      <span className="absolute bottom-2.5 left-3 right-3 text-white font-bold text-[16px] truncate">
                        {p.roleTitle}
                      </span>
                    </div>

                    <div className="p-5 space-y-3 bg-white">
                      <p className="text-[12.5px] text-[#64646b] line-clamp-2">
                        <strong className="text-[#18181b]">痛点：</strong>
                        {p.painPoint}
                      </p>
                      <div className="p-3 rounded-xl bg-[#F4F4F4] space-y-1">
                        <div className="text-[13.5px] font-bold text-[#18181b] truncate flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#7CB518] shrink-0" />
                          <span className="truncate">{p.outcomeTitle}</span>
                        </div>
                        <p className="text-[12px] text-[#64646b] line-clamp-2">
                          {p.outcomeDesc}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-white border-t border-black/[0.06] flex items-center justify-between text-[12px] font-bold">
                    <span className="text-[#64646b] truncate">
                      {p.recommendedPath}
                    </span>
                    <a
                      href="#/solo-company"
                      className="text-[#18181b] hover:underline shrink-0 ml-2"
                    >
                      去开启 →
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* —— 7. 三档会员价格与全权益对比表 —— */}
      <MembershipSection
        tiers={cms.membershipTiers}
        showComparisonTable={true}
      />

      {/* —— 8. 常见问题手风琴 (单行标题规范) —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1240px] mx-auto ploy-section-island px-6 py-12 sm:px-14 sm:py-16">
          <div className="max-w-4xl mx-auto space-y-8">
            <h2 className="ploy-section-title text-[28px] sm:text-[40px] sm:whitespace-nowrap">
              常见问题与会员权益解答
            </h2>

            <div className="divide-y divide-black/[0.08] border-y border-black/[0.08]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full py-5 sm:py-6 text-left flex items-center justify-between gap-4 cursor-pointer group"
                    >
                      <h3 className="text-[17px] sm:text-[20px] font-bold text-[#18181b] group-hover:opacity-75 transition-opacity">
                        {item.q}
                      </h3>
                      <span
                        className={`w-8 h-8 rounded-full bg-[#F4F4F4] flex items-center justify-center shrink-0 transition-transform duration-300 ${
                          isOpen ? 'rotate-180 bg-[#FFFA64]' : ''
                        }`}
                      >
                        <ChevronDown className="w-4 h-4 text-[#18181b]" />
                      </span>
                    </button>
                    {isOpen && (
                      <div className="pb-6 pr-6 text-[14.5px] leading-[1.75] text-[#64646b] whitespace-pre-line">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
