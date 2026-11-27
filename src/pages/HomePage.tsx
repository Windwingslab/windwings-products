import React, { useState } from 'react';
import {
  SiteCmsDatabase,
  ArticlePost,
  TIER_LABELS,
} from '../content/siteCmsData';
import { MembershipSection } from '../components/MembershipSection';
import {
  ArrowUpRight,
  BookOpen,
  Wrench,
  Layers,
  Flame,
  Sparkles,
  Copy,
  Check,
  PlayCircle,
  CheckCircle2,
  Compass,
} from 'lucide-react';

interface HomePageProps {
  cms: SiteCmsDatabase;
  onSelectPost: (post: ArticlePost) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ cms, onSelectPost }) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const awakeningPosts = cms.posts.filter(
    (p) => p.category === 'awakening_course'
  );
  const dailyCoursePosts = cms.posts.filter(
    (p) => p.category === 'daily_course'
  );
  const dailyTopicPosts = cms.posts.filter((p) => p.category === 'daily_topic');

  const handleCopy = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-20 sm:space-y-28 pb-12">
      {/* —— 0. HERO BANNER (参考 super-i 结构：顶部巨型主张 + 动态更新状态看板 + 四大板块锚点) —— */}
      <section className="shell-container pt-8 sm:pt-14">
        <div className="cta-band rounded-[26px] p-6 sm:p-10 lg:p-14 relative overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-white/10">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ink/80 border border-brand/50 font-mono text-[11px] text-brand">
              <Sparkles className="w-3.5 h-3.5" />
              {cms.hero.eyebrow}
            </span>
            <span className="font-mono text-[11px] text-steel">
              LAST UPDATED: {cms.updatedAt} · 每日持续连载中
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-8 space-y-5">
              <h1 className="text-[32px] sm:text-[48px] lg:text-[62px] font-medium tracking-[-0.035em] leading-[1.08] text-text">
                <span className="block">{cms.hero.title}</span>
                <span className="block text-gradient-peach mt-1">
                  {cms.hero.highlightLine}
                </span>
              </h1>

              <p className="text-[15px] sm:text-[18px] text-text/85 leading-[1.65] max-w-2xl">
                {cms.hero.subtitle}
              </p>

              {/* CTA Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <a
                  href="#/solo-company"
                  className="btn-brand px-7 py-3.5 text-[14px]"
                >
                  <span>加入风人院会员（¥199 起）</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
                <a
                  href="#/courses"
                  className="btn-outline px-6 py-3.5 text-[14px] bg-ink/60"
                >
                  <BookOpen className="w-4 h-4 text-brand" />
                  <span>进入课程专区</span>
                </a>
                <a
                  href="#/tools"
                  className="btn-outline px-5 py-3.5 text-[14px] bg-ink/60"
                >
                  <Wrench className="w-4 h-4 text-steel" />
                  <span>自研工具插件</span>
                </a>
              </div>
            </div>

            {/* Right Live Update Dashboard (参考 super-i 顶部更新看板) */}
            <div className="lg:col-span-4 bg-ink/85 border border-[var(--line-2)] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                <span className="font-mono text-[10px] tracking-[0.14em] text-brand uppercase">
                  LIVE ECOSYSTEM // 风人院实时动态
                </span>
                <span className="w-2 h-2 rounded-full bg-brand animate-pulse" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-raise rounded-xl p-3.5 border border-[var(--line)]">
                  <span className="font-mono text-[10px] text-muted block">
                    核心+每日连载课
                  </span>
                  <span className="text-[22px] font-medium text-text mt-0.5 block">
                    {cms.posts.filter((p) => p.category !== 'daily_topic').length}{' '}
                    <small className="text-[12px] text-brand font-mono">
                      讲+日更
                    </small>
                  </span>
                </div>
                <div className="bg-raise rounded-xl p-3.5 border border-[var(--line)]">
                  <span className="font-mono text-[10px] text-muted block">
                    自研工具与插件
                  </span>
                  <span className="text-[22px] font-medium text-text mt-0.5 block">
                    {cms.tools.length}{' '}
                    <small className="text-[12px] text-steel font-mono">
                      款直达
                    </small>
                  </span>
                </div>
                <div className="bg-raise rounded-xl p-3.5 border border-[var(--line)]">
                  <span className="font-mono text-[10px] text-muted block">
                    高审美提示词/风格码
                  </span>
                  <span className="text-[20px] font-medium text-text mt-0.5 block">
                    {cms.hero.stats.dailyPromptsCount}
                  </span>
                </div>
                <div className="bg-raise rounded-xl p-3.5 border border-[var(--line)]">
                  <span className="font-mono text-[10px] text-muted block">
                    社群实战创作者
                  </span>
                  <span className="text-[20px] font-medium text-text mt-0.5 block">
                    {cms.hero.stats.communityMembers}
                  </span>
                </div>
              </div>

              <p className="text-[12px] text-muted leading-relaxed pt-1">
                💡 会员社群每日同步：今日热门选题资讯 + 高审美提示词风格码 + 每日实操微课。
              </p>
            </div>
          </div>

          {/* 4-Pillar Quick Jump Bar */}
          <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                num: '01',
                title: '核心与每日课程',
                desc: '设计思维觉醒 + 每日更新课',
                href: '#pillar-courses',
              },
              {
                num: '02',
                title: '自研产品工具',
                desc: 'AI 提示词中枢 + AE 插件直达',
                href: '#pillar-tools',
              },
              {
                num: '03',
                title: '高审美素材资产',
                desc: '纹理大师包 + 风格码图鉴',
                href: '#pillar-assets',
              },
              {
                num: '04',
                title: '每日灵感 × 每日课',
                desc: '今日热点选题 + 风格码钩子',
                href: '#pillar-daily-hook',
              },
            ].map((nav) => (
              <a
                key={nav.num}
                href={nav.href}
                className="bg-ink/70 hover:bg-ink border border-white/10 hover:border-brand/60 rounded-xl p-3.5 transition-all group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-brand">
                    PILLAR {nav.num}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-muted group-hover:text-brand" />
                </div>
                <div className="text-[14px] font-medium text-text mt-1">
                  {nav.title}
                </div>
                <div className="text-[11px] text-muted mt-0.5">{nav.desc}</div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* —— 第一板块：课程体系 (COURSES: 设计思维觉醒课 + 每日更新课 -> 跳独立课程页 #/courses) —— */}
      <section id="pillar-courses" className="shell-container pt-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--line)]">
          <div>
            <p className="eyebrow-mono text-brand">
              (01) — CURRICULUM SYSTEM // 第一板块：课程体系
            </p>
            <h2 className="mt-2 text-[28px] sm:text-[36px] font-medium tracking-[-0.03em] text-text">
              设计思维觉醒课 × 每日更新实操课
            </h2>
            <p className="mt-1 text-[14px] text-muted">
              底层审美溢价认知 + 每天紧跟前沿的一线 AI 视觉工作流连载。点击进入独立课程中心。
            </p>
          </div>
          <a
            href="#/courses"
            className="btn-brand px-5 py-2.5 text-[12px]"
          >
            <span>进入独立课程专区页</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Course Pillar A: 设计思维觉醒课 */}
          <div className="surface-card-featured rounded-[22px] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-brand text-ink font-mono text-[10px] font-medium">
                  核心课程 01 // 底层破局
                </span>
                <span className="font-mono text-[11px] text-steel">
                  998/年 全通会员免费学
                </span>
              </div>
              <h3 className="text-[24px] sm:text-[28px] font-medium tracking-[-0.02em] text-text">
                《设计思维觉醒课》
              </h3>
              <p className="text-[14px] text-text/85 leading-relaxed">
                打破纯执行美工思维，把风翮十年赛事主视觉与大型演唱会现场的「审美控场力」拆解为可复制的高客单价溢价体系。
              </p>

              {/* Module Preview List */}
              <div className="pt-2 space-y-2.5">
                {awakeningPosts.slice(0, 3).map((post) => (
                  <div
                    key={post.id}
                    onClick={() => onSelectPost(post)}
                    className="p-3.5 rounded-xl bg-ink/80 border border-[var(--line)] hover:border-brand cursor-pointer transition-colors flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] text-brand block">
                        {post.issueNumber}
                      </span>
                      <p className="text-[13.5px] font-medium text-text truncate group-hover:text-brand transition-colors">
                        {post.title}
                      </p>
                    </div>
                    <PlayCircle className="w-4 h-4 text-muted group-hover:text-brand shrink-0" />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between">
              <span className="font-mono text-[11px] text-muted">
                共 {awakeningPosts.length} 大核心觉醒模块（含 AI 高级图像体系）
              </span>
              <a
                href="#/courses"
                className="text-[13px] font-medium text-brand hover:underline inline-flex items-center gap-1"
              >
                进入课程专页查看全部 <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Course Pillar B: 每日更新的课程 */}
          <div className="surface-card rounded-[22px] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-ink border border-steel/40 text-steel font-mono text-[10px] font-medium">
                  核心课程 02 // 持续连载
                </span>
                <span className="font-mono text-[11px] text-brand">
                  ● 每日持续更新
                </span>
              </div>
              <h3 className="text-[24px] sm:text-[28px] font-medium tracking-[-0.02em] text-text">
                《风人院 · 每日更新实操课》
              </h3>
              <p className="text-[14px] text-muted leading-relaxed">
                AI 工具与视觉玩法每周都在变。这里汇聚所有按日连载的实操微课、光影控制技巧、图生视频工作流与商业案例拆解。
              </p>

              <div className="pt-2 space-y-2.5">
                {dailyCoursePosts.slice(0, 3).map((post) => (
                  <div
                    key={post.id}
                    onClick={() => onSelectPost(post)}
                    className="p-3.5 rounded-xl bg-ink/80 border border-[var(--line)] hover:border-brand cursor-pointer transition-colors flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-steel">
                          {post.date}
                        </span>
                        <span className="font-mono text-[10px] text-brand">
                          {post.issueNumber}
                        </span>
                      </div>
                      <p className="text-[13.5px] font-medium text-text truncate group-hover:text-brand transition-colors mt-0.5">
                        {post.title}
                      </p>
                    </div>
                    <PlayCircle className="w-4 h-4 text-muted group-hover:text-brand shrink-0" />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between">
              <span className="font-mono text-[11px] text-muted">
                全部历史连载与今日新课均在课程专页展示
              </span>
              <a
                href="#/courses"
                className="text-[13px] font-medium text-brand hover:underline inline-flex items-center gap-1"
              >
                查看全部日更课 <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* —— 第二板块：产品工具 (TOOLS & PLUGINS: 点击直达) —— */}
      <section
        id="pillar-tools"
        className="shell-container pt-12 border-t border-[var(--line)]"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--line)]">
          <div>
            <p className="eyebrow-mono text-brand">
              (02) — WINDWINGS TOOLS & PLUGINS // 第二板块：自研产品工具
            </p>
            <h2 className="mt-2 text-[28px] sm:text-[36px] font-medium tracking-[-0.03em] text-text">
              我们做的效率工具与 AE 视觉插件
            </h2>
            <p className="mt-1 text-[14px] text-muted">
              199 元会员即可直接解锁 3 款核心基础工具，3999 元会员解锁全部自研工具与新品第一体系使用权及分销权。
            </p>
          </div>
          <a href="#/tools" className="btn-outline px-5 py-2.5 text-[12px]">
            <span>查看全部工具与插件专页</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {cms.tools.map((tool) => (
            <div
              key={tool.id}
              className={`rounded-[18px] p-6 flex flex-col justify-between gap-5 ${
                tool.isBaseThree ? 'surface-card-featured' : 'surface-card'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] ${
                      tool.isBaseThree
                        ? 'bg-brand text-ink font-medium'
                        : 'bg-ink text-steel border border-[var(--line-2)]'
                    }`}
                  >
                    {tool.badge}
                  </span>
                  <span className="font-mono text-[10px] text-muted">
                    {tool.category}
                  </span>
                </div>

                <div>
                  <p className="font-mono text-[10px] tracking-[0.12em] text-muted uppercase">
                    {tool.englishName}
                  </p>
                  <h3 className="text-[19px] font-medium text-text mt-0.5">
                    {tool.name}
                  </h3>
                </div>

                <p className="text-[13px] text-muted leading-relaxed">
                  {tool.summary}
                </p>
              </div>

              <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-steel">
                  {tool.unlockLabel}
                </span>
                <a
                  href="#/tools"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-brand hover:underline"
                >
                  <span>直达工具</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* —— 第三板块：素材资产 (ASSETS: 纹理大师套装 / 风格码库 / 提示词库 / Notion 模板) —— */}
      <section
        id="pillar-assets"
        className="shell-container pt-12 border-t border-[var(--line)]"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--line)]">
          <div>
            <p className="eyebrow-mono text-brand">
              (03) — HIGH-AESTHETIC ASSETS // 第三板块：素材资产库
            </p>
            <h2 className="mt-2 text-[28px] sm:text-[36px] font-medium tracking-[-0.03em] text-text">
              拉开画面溢价差距的高审美素材资产
            </h2>
            <p className="mt-1 text-[14px] text-muted">
              商业级纹理大师包、实测 Midjourney 风格码图鉴、电影感光影 JSON 词典与一人公司 Notion 操作系统。
            </p>
          </div>
          <a href="#/tools" className="btn-outline px-5 py-2.5 text-[12px]">
            <Layers className="w-3.5 h-3.5 text-brand" />
            <span>进入素材资产库</span>
          </a>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {cms.assets.map((asset) => (
            <div
              key={asset.id}
              className="surface-card rounded-[18px] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded bg-ink border border-[var(--line-2)] font-mono text-[10px] text-steel">
                    {asset.type}
                  </span>
                  <span className="font-mono text-[10px] text-brand">
                    {asset.priceLabel}
                  </span>
                </div>
                <h3 className="text-[17px] font-medium text-text leading-snug">
                  {asset.name}
                </h3>
                <p className="text-[12.5px] text-muted leading-relaxed">
                  {asset.summary}
                </p>
                {asset.previewCode && (
                  <div className="p-2.5 rounded-lg bg-ink border border-[var(--line)] font-mono text-[10px] text-steel truncate">
                    {asset.previewCode}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[var(--line)] flex items-center justify-between text-[11px]">
                <span className="text-muted font-mono">{asset.spec}</span>
                <a
                  href="#/tools"
                  className="text-brand font-medium hover:underline inline-flex items-center gap-0.5"
                >
                  获取 <ArrowUpRight className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* —— 第四板块：每日灵感推送 × 每日课程（合并为一个整体的「基础钩子」专区） —— */}
      <section
        id="pillar-daily-hook"
        className="shell-container pt-12 border-t border-[var(--line)]"
      >
        <div className="surface-card-featured rounded-[24px] p-6 sm:p-10 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--line)]">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand text-ink font-mono text-[10px] font-medium">
                <Flame className="w-3.5 h-3.5" />
                (04) — DAILY INSPIRATION & DAILY LESSON // 基础钩子引擎
              </div>
              <h2 className="text-[26px] sm:text-[36px] font-medium tracking-[-0.03em] text-text">
                每日热门选题灵感 × 每日高审美风格码 × 每日实操课
              </h2>
              <p className="text-[14px] text-text/85 leading-relaxed">
                把「今天拍什么能火」和「今天怎么用 AI 做出高审美画面」合二为一。每天来风人院领走一条热点选题、一组实测风格码和一节 10 分钟实操课。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="#/solo-company"
                className="btn-brand px-5 py-2.5 text-[12px]"
              >
                <span>进入「一人公司」话题与会员专区</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Left: 今日热门选题灵感 & 风格码; Right: 每日更新实操课 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 cols: 今日热门选题灵感 */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] tracking-[0.12em] text-brand uppercase">
                  🔥 今日热门选题灵感 & 每日提示词推送
                </span>
                <a
                  href="#/solo-company"
                  className="font-mono text-[11px] text-steel hover:underline"
                >
                  更多历史热点选题 →
                </a>
              </div>

              {dailyTopicPosts.map((topic) => {
                const tier = TIER_LABELS[topic.accessTier];
                return (
                  <div
                    key={topic.id}
                    onClick={() => onSelectPost(topic)}
                    className="bg-ink/90 border border-[var(--line-2)] hover:border-brand rounded-2xl p-5 sm:p-6 space-y-4 cursor-pointer transition-all group"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-brand">
                          {topic.issueNumber}
                        </span>
                        <span className="font-mono text-[10px] text-muted">
                          {topic.date}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${tier.colorClass}`}
                      >
                        {tier.label}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-[18px] sm:text-[20px] font-medium text-text group-hover:text-brand transition-colors">
                        {topic.title}
                      </h3>
                      <p className="mt-1.5 text-[13px] text-muted leading-relaxed">
                        {topic.subtitle}
                      </p>
                    </div>

                    {topic.styleRefCode && (
                      <div className="p-3 rounded-xl bg-raise border border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                        <div className="font-mono text-[11px] text-steel truncate max-w-md">
                          <span className="text-brand mr-2">[今日风格码]</span>
                          {topic.styleRefCode}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleCopy(topic.styleRefCode!, e)}
                          className="px-3 py-1 rounded-full bg-brand/20 text-brand border border-brand/40 font-mono text-[10px] hover:bg-brand hover:text-ink transition-colors inline-flex items-center gap-1"
                        >
                          {copiedCode === topic.styleRefCode ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>一键复制风格码</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right 5 cols: 每日课程连载流 */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] tracking-[0.12em] text-steel uppercase">
                  📅 配套每日更新实操课
                </span>
                <a
                  href="#/courses"
                  className="font-mono text-[11px] text-brand hover:underline"
                >
                  全部每日课 →
                </a>
              </div>

              <div className="space-y-3.5">
                {dailyCoursePosts.map((lesson) => {
                  const tier = TIER_LABELS[lesson.accessTier];
                  return (
                    <div
                      key={lesson.id}
                      onClick={() => onSelectPost(lesson)}
                      className="bg-ink/85 border border-[var(--line)] hover:border-brand rounded-2xl p-5 space-y-2.5 cursor-pointer transition-all group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-steel">
                          {lesson.issueNumber} · {lesson.date}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-mono border ${tier.colorClass}`}
                        >
                          {tier.label}
                        </span>
                      </div>
                      <h4 className="text-[15.5px] font-medium text-text group-hover:text-brand transition-colors leading-snug">
                        {lesson.title}
                      </h4>
                      <p className="text-[12.5px] text-muted line-clamp-2">
                        {lesson.subtitle}
                      </p>
                      <div className="pt-1 flex items-center justify-between text-[11px] font-mono text-brand">
                        <span>点击阅读完整图文与提示词</span>
                        <span>→</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* —— 第五板块：产品售卖 / 三档会员梯度 (199 / 998每年 / 3999每年) —— */}
      <MembershipSection
        tiers={cms.membershipTiers}
        sectionNumber="(05)"
      />

      {/* —— 第六板块（最下方）：适合谁（参考 super-i「成为 AI 视觉规划师」结构） —— */}
      <section className="shell-container pt-12 border-t border-[var(--line)]">
        <div className="space-y-3 max-w-3xl">
          <p className="eyebrow-mono text-brand">
            (06) — WHO IS THIS FOR // 适合谁加入
          </p>
          <h2 className="text-[28px] sm:text-[42px] font-medium tracking-[-0.03em] text-text leading-tight">
            {cms.valueProposition.coreSlogan}
          </h2>
          <p className="text-[15px] text-muted leading-relaxed">
            不管你现在是接单美工、视觉设计师还是独立创作者，风人院帮你把「单次审美劳力」升级为「高溢价一人公司系统」。
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {cms.valueProposition.personas.map((p) => (
            <div
              key={p.id}
              className="surface-card rounded-[20px] p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                  <span className="font-mono text-[11px] tracking-[0.12em] text-brand">
                    PERSONA {p.index}
                  </span>
                  <Compass className="w-4 h-4 text-steel" />
                </div>

                <div>
                  <h3 className="text-[20px] sm:text-[22px] font-medium text-text">
                    {p.roleTitle}
                  </h3>
                  <p className="mt-2 text-[13px] text-muted bg-ink/70 p-3 rounded-lg border border-[var(--line)]">
                    <strong className="text-text/80">当前卡点：</strong>
                    {p.painPoint}
                  </p>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="inline-flex items-center gap-1.5 text-[14px] font-medium text-brand">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>风人院帮你实现：{p.outcomeTitle}</span>
                  </div>
                  <p className="text-[13.5px] text-text/90 leading-relaxed">
                    {p.outcomeDesc}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between gap-2 text-[12px]">
                <span className="font-mono text-steel">
                  推荐路径：{p.recommendedPath}
                </span>
                <a
                  href="#/solo-company"
                  className="text-brand font-medium hover:underline shrink-0"
                >
                  去开启 →
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
