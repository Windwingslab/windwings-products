import React, { useEffect, useState } from 'react';
import {
  SiteCmsDatabase,
  ArticlePost,
  TIER_LABELS,
} from '../content/siteCmsData';
import { MembershipSection } from '../components/MembershipSection';
import {
  ArrowRight,
  Copy,
  Check,
  PlayCircle,
  Sparkles,
  MousePointer,
  ChevronDown,
  BookOpen,
  Wrench,
  Layers,
  Flame,
  CheckCircle2,
} from 'lucide-react';

interface HomePageProps {
  cms: SiteCmsDatabase;
  onSelectPost: (post: ArticlePost) => void;
}

const GROWTH_LOOP_STEPS = [
  {
    num: '01',
    title: '第一周 · 审美觉醒与高溢价定位',
    desc: '通过《设计思维觉醒课》打破低价接单美工认知，掌握赛事/演唱会级 70/20/5/5 审美控场体系与黄金圈高客单定位。',
    tag: '《设计思维觉醒课》',
    color: 'bg-[#FFB8FC]',
    mockTitle: '个人商业定位白皮书 · 溢价诊断',
    mockMetric: '客单价目标提升 300%',
    mockDetail: '从「按张报价 300 元」切换为「品牌 AI 视觉系统包 ¥9,800」',
  },
  {
    num: '02',
    title: '第二周 · 工具插件与素材资产提效',
    desc: '用 PromptAtlas 管理专属视觉 DNA，用 AE-BeatSync 自动卡点，叠加《纹理大师套装》与实测 --sref 风格码，15 分钟产出大片。',
    tag: '自研工具 + 素材资产',
    color: 'bg-[#C3DBFF]',
    mockTitle: 'PromptAtlas × AE-BeatSync 自动化流水线',
    mockMetric: '单次交付耗时缩短 75%',
    mockDetail: '50 张跨场景角色一致性商业视觉 + 自动音画同步短片',
  },
  {
    num: '03',
    title: '第三周 · 每日热点选题钩子拿精准流量',
    desc: '每天直接来风人院复用「今日热门选题灵感」与 TopicAgent 倒三角选题库，搭配高审美封面吸引高预算甲方主动私信。',
    tag: '每日灵感 × 每日课钩子',
    color: 'bg-[#D1F48C]',
    mockTitle: '今日热门选题灵感 #11.28 · 倒三角漏斗',
    mockMetric: '封面点击率提升 2.4x',
    mockDetail: '流量型破圈 → 信任型秀系统 → 成交型收高客单询盘',
  },
  {
    num: '04',
    title: '第四周 · 一人公司私域成交与产品分销复利',
    desc: '在 3999/年高阶社群由风哥每日陪伴打卡监督、参与内部直播复盘、对接项目合作，并享有风哥全部新品的第一体系分销权。',
    tag: '3999/年 合伙人闭环',
    color: 'bg-[#FFFA64]',
    mockTitle: '一人公司商业复利看板 · 打卡 & 分销',
    mockMetric: '卖时间 → 卖系统资产',
    mockDetail: '高客单商业交付 + 虚拟资产售卖 + 风人院新品官方分销权',
  },
];

const FAQ_ITEMS = [
  {
    q: '「个人风人院」主要帮我解决什么核心问题？',
    a: '一句话：用 AI 提升审美做高价、做溢价，做成你的一人公司。我们不只教你写几个提示词，而是把底层《设计思维觉醒课》、紧跟前沿的《每日更新实操课》、自研 AI/AE 工具插件、商业纹理风格码资产，以及每天更新的「热门选题灵感」整合成一套能直接拿去赚钱的商业系统。',
  },
  {
    q: '《设计思维觉醒课》和《每日更新课》有什么区别？',
    a: '《设计思维觉醒课》是构建高客单价审美护城河与商业报价逻辑的核心体系课（解决“凭什么卖得贵”）；《每日更新实操课》则是不断连载的前沿工作流与技法专栏（解决“今天最新最火的视觉效果怎么做”）。两者在独立课程专区页完整呈现。',
  },
  {
    q: '199 元、998 元/年、3999 元/年 三档会员怎么选？',
    a: '• 199 元会员：适合入门体验，直接解锁 3 个核心基础工具（PromptAtlas / TopicAgent / AE-BeatSync），并享受每日社群热点选题资讯、每日高审美提示词与风格码推送及部分课程权限。\n• 998 元/年（最受欢迎）：全栈订阅制，包含高级 AI 课程、《设计思维觉醒课》以及风人院所有课程（含全年不断更新的每日课）权限全部打开。\n• 3999 元/年：一人公司高阶合伙人，含专属高级社群项目合作机会、风哥每天专属陪你打卡成长与监督+定期内部直播、解锁全站所有功能，并享有风哥所有新产品的第一体系体验、使用权及分销权。',
  },
  {
    q: '每天更新的「热门选题灵感」和「每日课程」从哪里发布和管理？',
    a: '网站内置了像微信公众号后台一样的图文管理系统（点击顶栏右上角「公众号后台」即可进入）。支持左侧切换栏目、中间可视化排版与上传本地配图、一键插入提示词复制卡，右侧实时预览并一键发布同步到全网。',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ cms, onSelectPost }) => {
  const [activeToolkitTab, setActiveToolkitTab] = useState<number>(0);
  const [activeLoopStep, setActiveLoopStep] = useState<number>(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const awakeningPosts = cms.posts.filter(
    (p) => p.category === 'awakening_course'
  );
  const dailyCoursePosts = cms.posts.filter(
    (p) => p.category === 'daily_course'
  );
  const dailyTopicPosts = cms.posts.filter((p) => p.category === 'daily_topic');

  // Auto-advance the 4-step Growth Loop every 4.5s just like Ploy.ai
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

  const marqueeItems = [
    '10年一线商业视觉导演',
    'DOTA2 TI 国际邀请赛主视觉',
    'CS:GO Major 赛事主视觉',
    'CCTV6 电影频道栏目包装',
    'PromptAtlas 提示词中枢',
    'TopicAgent 爆款选题验证',
    'AE-BeatSync 智能节拍插件',
    'DeepDive 视觉深度拆解台',
    'HUD Studio 科技界面生成',
    '大型演唱会与舞台现场视觉',
  ];

  return (
    <div className="space-y-8 sm:space-y-12 pb-10">
      {/* —— 1. PLOY-STYLE HERO SECTION (Giant Display Title + Inline 3D Popping Balloon) —— */}
      <section className="relative pt-[130px] sm:pt-[156px] pb-10 sm:pb-14 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex flex-col items-center text-center gap-6 sm:gap-7">
          <div className="ploy-hero-enter-1 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-black/[0.08] shadow-sm text-[13px] font-semibold text-[#212121]">
            <span className="w-2 h-2 rounded-full bg-[#7CB518] animate-ping" />
            <span>个人风人院 · 每日热点选题 + 每日更新课 + 自研工具直达</span>
          </div>

          <h1 className="ploy-hero-enter-2 ploy-display-hero text-[44px] sm:text-[74px] lg:text-[98px] max-w-[1040px] text-balance">
            用 AI 提升审美做高价、做溢价，做成你的{' '}
            <span className="inline-block relative align-middle w-[54px] h-[54px] sm:w-[88px] sm:h-[88px] lg:w-[108px] lg:h-[108px] mx-1">
              <img
                src="https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/f7d53b84-pink-balloon-poster.webp"
                alt="3D Balloon"
                className="w-full h-full object-contain ploy-balloon-pop"
              />
            </span>{' '}
            一人公司
          </h1>

          <p className="ploy-hero-enter-3 text-[16px] sm:text-[19px] leading-[1.55] text-[#212121]/72 max-w-[680px]">
            {cms.hero.subtitle}
          </p>

          <div className="ploy-hero-enter-3 pt-1 flex flex-wrap items-center justify-center gap-3.5">
            <a
              href="#/solo-company"
              className="ploy-btn-primary !px-8 !py-4 !text-[16px]"
            >
              <span>立即开启一人公司</span>
              <span className="text-[#FFFA64] font-mono text-[13px]">
                ¥199起
              </span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="#/courses"
              className="ploy-btn-secondary !px-7 !py-4 !text-[16px]"
            >
              <span>进入独立课程专页</span>
            </a>
          </div>
        </div>
      </section>

      {/* —— 2. PLOY-STYLE INFINITE LOGO & CREDENTIAL MARQUEE —— */}
      <section className="py-6 flex flex-col items-center gap-5 overflow-hidden">
        <p className="text-[13px] font-semibold uppercase tracking-wider text-[#212121]/50">
          十年商业视觉沉淀 × 自研 AI 工具与一人公司方法论生态
        </p>
        <div className="w-full max-w-[1360px] overflow-hidden ploy-marquee-mask">
          <div className="ploy-marquee-track gap-4">
            {[...marqueeItems, ...marqueeItems].map((item, idx) => (
              <div
                key={idx}
                className="px-5 py-2.5 rounded-full bg-white border border-black/[0.07] shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] text-[14px] font-semibold text-[#212121]/80 whitespace-nowrap flex items-center gap-2"
              >
                <span className="w-2 h-2 rounded-full bg-[#FFFA64] border border-black/20" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* —— 3. PLOY-STYLE 3-CARD BENEFITS GRID (3D Blue / Green / Yellow Balloons) —— */}
      <section className="px-4 sm:px-6 py-10 flex justify-center">
        <div className="w-full max-w-[1180px] flex flex-col gap-10">
          <div className="flex flex-col items-center gap-3.5 text-center max-w-[720px] mx-auto">
            <h2 className="ploy-section-title text-[34px] sm:text-[48px]">
              从审美觉醒到商业变现，全链路跑通
            </h2>
            <p className="text-[16px] sm:text-[17px] leading-[1.55] text-[#212121]/72 max-w-[600px]">
              下滑即可浏览风人院四大核心引擎：体系与日更课程、自研效率工具、高审美素材资产，以及每日灵感钩子。
            </p>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <li className="ploy-benefit-card p-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <img
                  src="https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/ab280c11-0666fd88-blue-balloon-poster.webp"
                  alt="课程体系"
                  className="w-16 h-16 object-contain"
                />
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#C3DBFF] text-[#0A0D27] font-mono text-[11px] font-bold">
                    01 · 课程体系
                  </span>
                  <h3 className="text-[22px] font-bold tracking-[-0.03em] text-[#212121]">
                    设计思维觉醒 × 每日更新课
                  </h3>
                  <p className="text-[14.5px] text-[#212121]/72 leading-relaxed">
                    第一部分《设计思维觉醒课》打通高客单价审美与报价逻辑；第二部分《每日更新课》持续连载最新 AI 视觉工作流。
                  </p>
                </div>
              </div>
              <a
                href="#/courses"
                className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#212121] hover:gap-2.5 transition-all"
              >
                <span>进入独立课程专页</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </li>

            <li className="ploy-benefit-card p-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <img
                  src="https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/fe5eac94-dda2ec24-green-balloon-poster.webp"
                  alt="产品工具与素材"
                  className="w-16 h-16 object-contain"
                />
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#D1F48C] text-[#273416] font-mono text-[11px] font-bold">
                    02 & 03 · 产品工具 + 素材资产
                  </span>
                  <h3 className="text-[22px] font-bold tracking-[-0.03em] text-[#212121]">
                    自研工具插件 × 商业纹理风格码
                  </h3>
                  <p className="text-[14.5px] text-[#212121]/72 leading-relaxed">
                    PromptAtlas、TopicAgent、AE-BeatSync 等自研工具一键直达；搭配《纹理大师套装》与高审美 --sref 风格码库。
                  </p>
                </div>
              </div>
              <a
                href="#/tools"
                className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#212121] hover:gap-2.5 transition-all"
              >
                <span>直达工具与素材中心</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </li>

            <li className="ploy-benefit-card p-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <img
                  src="https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/1e89e19c-d3abd16c-yellow-balloon-poster.webp"
                  alt="每日灵感与一人公司"
                  className="w-16 h-16 object-contain"
                />
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFFA64] text-[#441F16] font-mono text-[11px] font-bold">
                    04 · 基础钩子 & 一人公司
                  </span>
                  <h3 className="text-[22px] font-bold tracking-[-0.03em] text-[#212121]">
                    每日热门选题灵感 × 每日微课
                  </h3>
                  <p className="text-[14.5px] text-[#212121]/72 leading-relaxed">
                    把每日热点选题推送、高审美提示词风格码和每日课程合并为一体，配合 199 / 998 / 3999 三档会员实现商业闭环。
                  </p>
                </div>
              </div>
              <a
                href="#/solo-company"
                className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#212121] hover:gap-2.5 transition-all"
              >
                <span>查看今日选题与会员方案</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </li>
          </ul>
        </div>
      </section>

      {/* —— 4. PLOY-STYLE INTERACTIVE 4-TAB TOOLKIT WITH LIVE ANIMATED UI DEMOS —— */}
      <section className="px-4 sm:px-6 py-10 flex justify-center">
        <div className="max-w-[1180px] w-full flex flex-col items-center gap-8">
          <div className="flex flex-col items-center gap-3.5 text-center max-w-[760px] mx-auto">
            <h2 className="ploy-section-title text-[34px] sm:text-[48px]">
              课程、工具、素材、每日灵感，一站式工作台
            </h2>
            <p className="text-[16px] sm:text-[17px] leading-[1.55] text-[#212121]/72">
              点击下方胶囊标签，预览风人院四大核心模块的实时交互动效与内容结构。
            </p>
          </div>

          {/* Floating White Pill Tablist (Exact Ploy Styling) */}
          <div
            role="tablist"
            className="flex flex-wrap justify-center gap-1.5 rounded-full bg-white p-1.5 shadow-[0_6px_24px_-10px_rgba(20,22,28,0.22)] ring-1 ring-black/[0.05]"
          >
            {[
              { idx: 0, label: '01 · 课程体系', icon: BookOpen },
              { idx: 1, label: '02 · 产品工具插件', icon: Wrench },
              { idx: 2, label: '03 · 素材资产库', icon: Layers },
              { idx: 3, label: '04 · 每日灵感 × 每日课钩子', icon: Flame },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeToolkitTab === tab.idx;
              return (
                <button
                  key={tab.idx}
                  type="button"
                  onClick={() => setActiveToolkitTab(tab.idx)}
                  className={`cursor-pointer whitespace-nowrap rounded-full px-5 py-2.5 text-[14px] font-semibold transition-all inline-flex items-center gap-2 ${
                    active
                      ? 'bg-[#212121] text-white shadow-sm'
                      : 'text-[#212121]/70 hover:text-[#212121] hover:bg-[#F4F4F4]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive Animated Stage Island */}
          <div className="w-full ploy-section-island p-6 sm:p-10 lg:p-12 shadow-[0_18px_45px_-20px_rgba(20,22,28,0.12)]">
            {/* TAB 0: 课程体系 (设计思维觉醒课 + 每日更新课 + Live Progress Animation) */}
            {activeToolkitTab === 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-5">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#FFB8FC] text-[#9A0103] font-mono text-[11px] font-bold">
                    PILLAR 01 // 独立课程展示专区
                  </span>
                  <h3 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.035em] text-[#212121] leading-tight">
                    设计思维觉醒课 + 每日更新实操课
                  </h3>
                  <p className="text-[15.5px] text-[#212121]/72 leading-relaxed">
                    点击进入独立课程页面：第一板块完整呈现《设计思维觉醒课》四大溢价模块；第二板块按日连载《每日更新课》，998 元/年会员全部敞开无限学习。
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <a href="#/courses" className="ploy-btn-primary">
                      <span>进入独立课程专页</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onSelectPost(awakeningPosts[0])}
                      className="ploy-btn-secondary"
                    >
                      <PlayCircle className="w-4 h-4" />
                      <span>免费试读第一讲</span>
                    </button>
                  </div>
                </div>

                {/* Right Live Animated Course Console (Ploy mk-web-progress & mk-vis-row) */}
                <div className="lg:col-span-7 bg-[#F4F4F4] rounded-[18px] p-5 sm:p-6 border border-black/[0.07] space-y-4">
                  <div className="bg-white rounded-xl p-4 border border-black/[0.06] space-y-2.5">
                    <div className="flex items-center justify-between text-[12px] font-semibold">
                      <span className="text-[#212121] flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#7CB518]" />
                        正在同步：风人院双引擎课程库
                      </span>
                      <span className="font-mono text-[#5B8DEF]">
                        每日持续连载更新中
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F4F4F4] overflow-hidden">
                      <div className="h-full bg-[#212121] rounded-full anim-ploy-progress" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Left sub-column: 设计思维觉醒课 */}
                    <div className="bg-white rounded-xl p-4 border border-black/[0.06] space-y-2.5">
                      <span className="px-2 py-0.5 rounded bg-[#FFB8FC] text-[#9A0103] font-mono text-[10px] font-bold">
                        第一课程 · 设计思维觉醒课
                      </span>
                      {awakeningPosts.slice(0, 3).map((post, i) => (
                        <div
                          key={post.id}
                          onClick={() => onSelectPost(post)}
                          className={`p-3 rounded-lg bg-[#F4F4F4] hover:bg-[#FFFA64]/50 cursor-pointer transition-colors anim-ploy-row-${
                            (i % 3) + 1
                          }`}
                        >
                          <div className="font-mono text-[10px] text-[#555555]">
                            {post.issueNumber}
                          </div>
                          <div className="text-[13px] font-semibold text-[#212121] line-clamp-1 mt-0.5">
                            {post.title}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Right sub-column: 每日更新课 */}
                    <div className="bg-white rounded-xl p-4 border border-black/[0.06] space-y-2.5">
                      <span className="px-2 py-0.5 rounded bg-[#D1F48C] text-[#273416] font-mono text-[10px] font-bold">
                        第二课程 · 每日更新实操课
                      </span>
                      {dailyCoursePosts.slice(0, 3).map((post, i) => (
                        <div
                          key={post.id}
                          onClick={() => onSelectPost(post)}
                          className={`p-3 rounded-lg bg-[#F4F4F4] hover:bg-[#D1F48C]/40 cursor-pointer transition-colors anim-ploy-row-${
                            (i % 3) + 1
                          }`}
                        >
                          <div className="font-mono text-[10px] text-[#555555]">
                            {post.date} · {post.issueNumber}
                          </div>
                          <div className="text-[13px] font-semibold text-[#212121] line-clamp-1 mt-0.5">
                            {post.title}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 1: 产品工具插件 (Ploy Animated Cursor + Blue Ring Simulation) */}
            {activeToolkitTab === 1 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-5">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#C3DBFF] text-[#0A0D27] font-mono text-[11px] font-bold">
                    PILLAR 02 // 自研效率工具与插件直达
                  </span>
                  <h3 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.035em] text-[#212121] leading-tight">
                    把 3 天的机械执行，压缩成 15 分钟的自动化产线
                  </h3>
                  <p className="text-[15.5px] text-[#212121]/72 leading-relaxed">
                    199 元会员即可解锁 <strong>PromptAtlas 提示词中枢</strong>、
                    <strong>TopicAgent 选题验证</strong>与{' '}
                    <strong>AE-BeatSync 节拍插件</strong> 3 款基础利器；3999 元会员解锁全部高阶工作台与新品分销权。
                  </p>
                  <div className="pt-2">
                    <a href="#/tools" className="ploy-btn-primary">
                      <span>查看全部 6 款自研工具插件</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                {/* Right Live Animated Cursor Demo (Ploy gt-paid-cursor & gt-paid-ring) */}
                <div className="lg:col-span-7 bg-[#F4F4F4] rounded-[18px] p-5 sm:p-7 border border-black/[0.07] relative overflow-hidden">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {cms.tools.slice(0, 3).map((tool, idx) => (
                      <div
                        key={tool.id}
                        className={`bg-white rounded-2xl p-4 border border-black/[0.07] flex flex-col justify-between gap-4 ${
                          idx === 0 ? 'anim-ploy-ring' : ''
                        }`}
                      >
                        <div className="space-y-2">
                          <span className="inline-block px-2 py-0.5 rounded-full bg-[#C3DBFF] text-[#0A0D27] font-mono text-[10px] font-bold">
                            199解锁 · 基础 #{idx + 1}
                          </span>
                          <h4 className="text-[16px] font-bold text-[#212121] leading-snug">
                            {tool.name}
                          </h4>
                          <p className="text-[12px] text-[#555555] line-clamp-3">
                            {tool.summary}
                          </p>
                        </div>
                        <a
                          href="#/tools"
                          className="w-full py-2 rounded-full bg-[#212121] text-white text-center text-[12px] font-semibold"
                        >
                          一键直达 →
                        </a>
                      </div>
                    ))}
                  </div>

                  {/* Animated Simulated Cursor from Ploy */}
                  <div className="pointer-events-none absolute left-[24%] bottom-[22%] z-20 anim-ploy-cursor flex items-center gap-1.5">
                    <div className="w-7 h-7 rounded-full bg-[#212121] text-[#FFFA64] flex items-center justify-center shadow-lg">
                      <MousePointer className="w-3.5 h-3.5" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#5B8DEF] text-white font-mono text-[10px] font-bold shadow-md">
                      199会员一键解锁
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: 素材资产库 (Ploy A/B Visual Comparison Winner Demo) */}
            {activeToolkitTab === 2 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-5">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#D1F48C] text-[#273416] font-mono text-[11px] font-bold">
                    PILLAR 03 // 高审美素材资产库
                  </span>
                  <h3 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.035em] text-[#212121] leading-tight">
                    告别塑料 AI 感，一秒注入大师级材质与光影
                  </h3>
                  <p className="text-[15.5px] text-[#212121]/72 leading-relaxed">
                    收录《纹理大师套装》、每日更新的高审美 Midjourney 风格码（--sref）图鉴、电影感光影 JSON 词典与一人公司 Notion 商业管理系统。
                  </p>
                  <div className="pt-2">
                    <a href="#/tools" className="ploy-btn-primary">
                      <span>浏览全部素材资产</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                {/* Right Live A/B Visual Quality Demo (Ploy A/B Test Style) */}
                <div className="lg:col-span-7 bg-[#F4F4F4] rounded-[18px] p-5 sm:p-6 border border-black/[0.07] space-y-4">
                  <div className="flex items-center justify-between bg-white px-4 py-3 rounded-xl border border-black/[0.06]">
                    <span className="text-[13px] font-bold text-[#212121]">
                      商业提案溢价对比测试 (A/B Visual Benchmark)
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#D1F48C] text-[#273416] font-mono text-[11px] font-bold">
                      B 方案胜出 · 溢价 +300%
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-white/70 rounded-xl p-4 border border-black/[0.06] space-y-3 opacity-75">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded bg-black/10 text-[#555555] font-mono text-[10px] font-bold">
                          A · 普通直出 (无资产加持)
                        </span>
                        <span className="font-mono text-[11px] text-[#555555]">
                          报价 ¥300/张
                        </span>
                      </div>
                      <div className="h-28 rounded-lg bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center text-[12px] text-[#555555] font-mono">
                        塑料高饱和 · 缺乏肌理与光影层次
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-4 border-2 border-[#212121] space-y-3 anim-ploy-ring">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded bg-[#FFFA64] text-[#212121] font-mono text-[10px] font-bold">
                          B · 风人院风格码 + 纹理大师包
                        </span>
                        <span className="font-mono text-[11px] font-bold text-[#273416]">
                          WINNER · 高客单交付
                        </span>
                      </div>
                      <div className="h-28 rounded-lg bg-[#212121] text-white p-3.5 flex flex-col justify-between">
                        <span className="font-mono text-[10px] text-[#FFFA64]">
                          --sref 5920184729 + 4K 胶片金属肌理
                        </span>
                        <span className="text-[13px] font-semibold">
                          电影级暗调轮廓光 + 真实焦散折射质感
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: 每日灵感 × 每日课合并钩子 (Ploy GSC Keyword Table Style) */}
            {activeToolkitTab === 3 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-5">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#FFFA64] text-[#441F16] font-mono text-[11px] font-bold">
                    PILLAR 04 // 每日灵感推送 × 每日课程基础钩子
                  </span>
                  <h3 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.035em] text-[#212121] leading-tight">
                    每天一条热门选题 + 一组高审美风格码 + 一节实操课
                  </h3>
                  <p className="text-[15.5px] text-[#212121]/72 leading-relaxed">
                    将「每日灵感推送」和「每日课程」合二为一。不知今天发什么内容获客？直接复制今日热点选题与配套提示词风格码，立刻产出高转化作品。
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <a href="#/solo-company" className="ploy-btn-primary">
                      <span>进入今日热门选题专区</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                    <a href="#/admin" className="ploy-btn-secondary">
                      <span>✍️ 公众号后台更新今日灵感</span>
                    </a>
                  </div>
                </div>

                {/* Right Live Animated Topic & Style-Code Table */}
                <div className="lg:col-span-7 bg-[#F4F4F4] rounded-[18px] p-5 sm:p-6 border border-black/[0.07] space-y-3">
                  <div className="flex items-center justify-between px-2 pb-1 text-[11px] font-mono font-bold text-[#555555] uppercase">
                    <span>今日热门选题与配套日更课</span>
                    <span>高审美风格码 (一键复制)</span>
                  </div>

                  {[...dailyTopicPosts, ...dailyCoursePosts.slice(0, 2)].map(
                    (post, idx) => (
                      <div
                        key={post.id}
                        onClick={() => onSelectPost(post)}
                        className={`bg-white rounded-xl p-4 border border-black/[0.06] hover:border-[#212121] cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 anim-ploy-row-${
                          (idx % 3) + 1
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                                post.category === 'daily_topic'
                                  ? 'bg-[#FFFA64] text-[#441F16]'
                                  : 'bg-[#C3DBFF] text-[#0A0D27]'
                              }`}
                            >
                              {post.category === 'daily_topic'
                                ? '🔥 今日热点选题'
                                : '📅 配套每日课'}
                            </span>
                            <span className="font-mono text-[11px] text-[#555555]">
                              {post.date}
                            </span>
                          </div>
                          <h4 className="text-[14.5px] font-bold text-[#212121] truncate">
                            {post.title}
                          </h4>
                        </div>

                        {post.styleRefCode && (
                          <button
                            type="button"
                            onClick={(e) => handleCopy(post.styleRefCode!, e)}
                            className="px-3.5 py-1.5 rounded-full bg-[#F4F4F4] hover:bg-[#212121] hover:text-white text-[#212121] font-mono text-[11px] font-semibold shrink-0 inline-flex items-center gap-1.5 transition-colors"
                          >
                            {copiedCode === post.styleRefCode ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#7CB518]" />
                                <span>已复制</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>{post.styleRefCode}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* —— 5. PLOY-STYLE GROWTH LOOP ("Each campaign improves the next" -> 一人公司四步复利飞轮) —— */}
      <section className="px-4 sm:px-6 py-6 flex justify-center">
        <div className="w-full max-w-[1360px] ploy-section-island px-6 py-12 sm:px-16 sm:py-20">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12">
            {/* Left 7 Cols: Interactive Animated Step Stage */}
            <div className="lg:col-span-7 bg-[#F4F4F4] rounded-[20px] p-6 sm:p-8 border border-black/[0.07] space-y-5">
              {/* Active Step Visual Card */}
              <div className="bg-white rounded-2xl p-6 border border-black/[0.08] shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`px-3 py-1 rounded-full font-mono text-[11px] font-bold text-[#212121] ${GROWTH_LOOP_STEPS[activeLoopStep].color}`}
                  >
                    STEP {GROWTH_LOOP_STEPS[activeLoopStep].num} ·{' '}
                    {GROWTH_LOOP_STEPS[activeLoopStep].tag}
                  </span>
                  <span className="font-mono text-[12px] font-bold text-[#273416] bg-[#D1F48C] px-3 py-0.5 rounded-full">
                    {GROWTH_LOOP_STEPS[activeLoopStep].mockMetric}
                  </span>
                </div>

                <div>
                  <div className="font-mono text-[11px] text-[#555555]">
                    {GROWTH_LOOP_STEPS[activeLoopStep].mockTitle}
                  </div>
                  <h4 className="text-[22px] sm:text-[26px] font-bold text-[#212121] mt-1">
                    {GROWTH_LOOP_STEPS[activeLoopStep].title}
                  </h4>
                  <p className="text-[14.5px] text-[#212121]/75 mt-2 leading-relaxed">
                    {GROWTH_LOOP_STEPS[activeLoopStep].desc}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F4F4F4] font-mono text-[12px] text-[#212121] flex items-center justify-between">
                  <span>🎯 核心产出：{GROWTH_LOOP_STEPS[activeLoopStep].mockDetail}</span>
                </div>
              </div>

              {/* 4 Clickable Step Bars with Animated Progress */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {GROWTH_LOOP_STEPS.map((step, idx) => {
                  const isCurrent = activeLoopStep === idx;
                  return (
                    <button
                      key={step.num}
                      type="button"
                      onClick={() => setActiveLoopStep(idx)}
                      className={`p-3 rounded-xl text-left border transition-all ${
                        isCurrent
                          ? 'bg-white border-[#212121] shadow-sm'
                          : 'bg-white/50 border-black/[0.06] opacity-70 hover:opacity-100'
                      }`}
                    >
                      <div className="font-mono text-[10px] font-bold text-[#555555]">
                        STEP {step.num}
                      </div>
                      <div className="text-[12.5px] font-bold text-[#212121] truncate mt-0.5">
                        {step.title.split('·')[1] || step.title}
                      </div>
                      <div className="mt-2 h-1 w-full rounded-full bg-[#F4F4F4] overflow-hidden">
                        {isCurrent && (
                          <div className="h-full bg-[#212121] anim-ploy-progress" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 5 Cols: Copy */}
            <div className="lg:col-span-5 space-y-5">
              <span className="inline-block px-3 py-1 rounded-full bg-[#FFFA64] text-[#441F16] font-mono text-[11px] font-bold">
                SOLO COMPANY FLYWHEEL // 一人公司增长飞轮
              </span>
              <h2 className="ploy-section-title text-[34px] sm:text-[46px]">
                每一次作品产出，都在为你沉淀复利资产
              </h2>
              <p className="text-[16.5px] leading-[1.6] text-[#212121]/72">
                停止手工作坊式的「卖时间」。在风人院，你用 AI 学到的审美体系、领到的每日热点选题和自研工具，都会变成能反复售卖的数字产品与高客单服务。
              </p>
              <a
                href="#/solo-company"
                className="inline-flex items-center gap-1.5 border-b-2 border-[#212121] pb-1 text-[15px] font-bold text-[#212121] hover:gap-2.5 transition-all"
              >
                <span>查看一人公司完整方案与三档会员</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* —— 6. PLOYBOOKS-STYLE HORIZONTAL MARQUEE OF DAILY LESSONS & HOT TOPICS —— */}
      <section className="py-12 flex flex-col gap-8">
        <div className="px-4 sm:px-6 flex justify-center">
          <div className="max-w-[1180px] w-full flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                DAILY STREAM // 每日灵感推送 × 每日课程连载
              </span>
              <h2 className="ploy-section-title text-[34px] sm:text-[46px]">
                每天打开风人院，都有新选题与新课
              </h2>
            </div>
            <a
              href="#/courses"
              className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#212121] border-b-2 border-[#212121]/30 hover:border-[#212121] pb-1 transition-colors"
            >
              <span>浏览全部课程与日更专栏</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Horizontal Auto-Scrolling PloyBooks-Style Cards */}
        <div className="w-full overflow-hidden ploy-marquee-mask py-2">
          <div className="ploy-marquee-track gap-5 px-4">
            {[...cms.posts, ...cms.posts].map((post, idx) => {
              const cardColors = [
                'bg-[#E7F1FF]',
                'bg-[#D1F48C]/60',
                'bg-[#FFB8FC]/55',
                'bg-[#FFFA64]/75',
              ];
              const topBg = cardColors[idx % cardColors.length];
              const tier = TIER_LABELS[post.accessTier];
              return (
                <article
                  key={`${post.id}-${idx}`}
                  onClick={() => onSelectPost(post)}
                  className="w-[330px] sm:w-[370px] shrink-0 bg-white rounded-[20px] border border-black/[0.08] p-6 flex flex-col justify-between gap-5 cursor-pointer hover:-translate-y-1.5 hover:shadow-[0_18px_36px_-14px_rgba(20,22,28,0.16)] transition-all"
                >
                  <div className="space-y-4">
                    <div
                      className={`rounded-2xl p-4 ${topBg} flex items-center justify-between`}
                    >
                      <span className="font-mono text-[11px] font-bold text-[#212121]">
                        {post.issueNumber}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${tier.colorClass}`}
                      >
                        {tier.label}
                      </span>
                    </div>

                    <h3 className="text-[18px] font-bold tracking-[-0.02em] text-[#212121] line-clamp-2 leading-snug">
                      {post.title}
                    </h3>

                    <p className="text-[13.5px] text-[#555555] line-clamp-2 leading-relaxed">
                      {post.subtitle}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-black/[0.07] flex items-center justify-between text-[12px]">
                    <span className="font-mono text-[#555555]">{post.date}</span>
                    <span className="font-bold text-[#212121] inline-flex items-center gap-1">
                      点击阅读图文 <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* —— 7. "适合谁" SECTION ("用 AI 提升审美做高价、做溢价，做成你的一人公司") —— */}
      <section className="px-4 sm:px-6 py-6 flex justify-center">
        <div className="w-full max-w-[1360px] ploy-section-island px-6 py-14 sm:px-16 sm:py-20">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#FFB8FC] text-[#9A0103] font-mono text-[11px] font-bold uppercase">
                WHO IS THIS FOR // 适合谁加入风人院
              </span>
              <h2 className="ploy-section-title text-[34px] sm:text-[50px]">
                {cms.valueProposition.coreSlogan}
              </h2>
              <p className="text-[16.5px] text-[#212121]/72 leading-relaxed">
                无论你正在经历低价改稿内卷、AI 出图随机抽卡，还是想从零搭建一人公司，这里都有经过验证的升级路径。
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                    className="bg-[#F4F4F4] hover:bg-white rounded-[20px] p-7 border border-black/[0.08] transition-all duration-200 hover:shadow-[0_14px_32px_-12px_rgba(20,22,28,0.12)] flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span
                          className={`px-3 py-1 rounded-full font-mono text-[11px] font-bold ${
                            pillColors[idx % pillColors.length]
                          }`}
                        >
                          画像 {p.index} · {p.recommendedPath}
                        </span>
                      </div>

                      <h3 className="text-[22px] font-bold tracking-[-0.03em] text-[#212121]">
                        {p.roleTitle}
                      </h3>

                      <div className="p-3.5 rounded-xl bg-white border border-black/[0.06] text-[13.5px] text-[#555555]">
                        <strong className="text-[#212121]">当前痛点：</strong>
                        {p.painPoint}
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <div className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#212121]">
                          <CheckCircle2 className="w-4 h-4 text-[#7CB518]" />
                          <span>蜕变目标：{p.outcomeTitle}</span>
                        </div>
                        <p className="text-[14px] text-[#212121]/75 leading-relaxed">
                          {p.outcomeDesc}
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-black/[0.07] flex items-center justify-between text-[13px] font-bold">
                      <span className="text-[#555555]">
                        推荐方案：{p.recommendedPath}
                      </span>
                      <a
                        href="#/solo-company"
                        className="text-[#212121] hover:underline inline-flex items-center gap-1"
                      >
                        立即加入 <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* —— 8. 3-TIER MEMBERSHIP PRICING & SIDE-BY-SIDE COMPARISON —— */}
      <MembershipSection
        tiers={cms.membershipTiers}
        showComparisonTable={true}
      />

      {/* —— 9. PLOY-STYLE FAQ ACCORDION ISLAND —— */}
      <section className="px-4 sm:px-6 py-6 flex justify-center">
        <div className="w-full max-w-[1360px] ploy-section-island px-6 py-14 sm:px-20 sm:py-20">
          <div className="max-w-5xl mx-auto space-y-10">
            <h2 className="ploy-section-title text-[36px] sm:text-[54px]">
              常见问题解答
            </h2>

            <div className="divide-y divide-black/[0.09] border-y border-black/[0.09]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenFaqIndex(isOpen ? null : idx)
                      }
                      className="w-full py-6 sm:py-7 text-left flex items-center justify-between gap-6 cursor-pointer group"
                    >
                      <h3 className="text-[20px] sm:text-[24px] font-semibold tracking-[-0.03em] text-[#212121] group-hover:opacity-75 transition-opacity">
                        {item.q}
                      </h3>
                      <span
                        className={`w-9 h-9 rounded-full bg-[#F4F4F4] flex items-center justify-center shrink-0 transition-transform duration-300 ${
                          isOpen ? 'rotate-180 bg-[#FFFA64]' : ''
                        }`}
                      >
                        <ChevronDown className="w-5 h-5 text-[#212121]" />
                      </span>
                    </button>
                    {isOpen && (
                      <div className="pb-7 pr-8 text-[15.5px] leading-[1.75] text-[#212121]/75 whitespace-pre-line">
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
