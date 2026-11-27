import React, { useState } from 'react';
import {
  SiteCmsDatabase,
  ArticlePost,
  TIER_LABELS,
} from '../content/siteCmsData';
import {
  BookOpen,
  PlayCircle,
  Sparkles,
  Calendar,
  Clock,
  ArrowRight,
  Copy,
  Check,
  Search,
} from 'lucide-react';

interface CoursesPageProps {
  cms: SiteCmsDatabase;
  onSelectPost: (post: ArticlePost) => void;
}

export const CoursesPage: React.FC<CoursesPageProps> = ({
  cms,
  onSelectPost,
}) => {
  const [selectedTag, setSelectedTag] = useState<string>('全部');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const awakeningCourses = cms.posts.filter(
    (p) => p.category === 'awakening_course'
  );
  const dailyCourses = cms.posts.filter((p) => p.category === 'daily_course');

  const allDailyTags = [
    '全部',
    ...Array.from(new Set(dailyCourses.flatMap((p) => p.tags))),
  ];

  const filteredDailyCourses = dailyCourses.filter((post) => {
    const matchTag =
      selectedTag === '全部' || post.tags.includes(selectedTag);
    const matchSearch =
      !searchQuery.trim() ||
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.subtitle.toLowerCase().includes(searchQuery.toLowerCase());
    return matchTag && matchSearch;
  });

  const handleCopy = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="pt-[124px] sm:pt-[144px] pb-16 px-4 sm:px-6 space-y-10">
      {/* Ploy-Style Hero Header */}
      <section className="max-w-5xl mx-auto text-center space-y-5">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-black/10 text-[12px] font-semibold text-[#212121] shadow-sm">
          <BookOpen className="w-3.5 h-3.5 text-[#5B8DEF]" />
          <span>PRODUCT & CURRICULUM // 独立课程展示专页</span>
        </div>

        <h1 className="ploy-display-hero text-[42px] sm:text-[68px] lg:text-[82px]">
          设计思维觉醒 × 每日更新实操课
        </h1>

        <p className="text-[16px] sm:text-[18px] text-[#212121]/72 max-w-2xl mx-auto leading-[1.55]">
          第一课程为《设计思维觉醒课》核心体系模块；第二课程为持续连载、不断更新的《每日更新课》。开通 998 元/年全课通会员即可解锁全站所有课程。
        </p>

        <div className="pt-1 flex flex-wrap justify-center gap-3">
          <a href="#/solo-company" className="ploy-btn-primary">
            <Sparkles className="w-4 h-4 text-[#FFFA64]" />
            <span>开通 998/年 全课通会员</span>
            <ArrowRight className="w-4 h-4" />
          </a>
          <a href="#/admin" className="ploy-btn-secondary">
            <span>✍️ 去公众号后台更新每日课程</span>
          </a>
        </div>
      </section>

      {/* —— 第一课程板块：《设计思维觉醒课》（核心体系课） —— */}
      <section className="max-w-[1360px] mx-auto ploy-section-island p-6 sm:p-12 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/[0.08] pb-6">
          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FFB8FC] text-[#9A0103] font-mono text-[11px] font-bold">
              COURSE 01 // 核心体系课
            </span>
            <h2 className="ploy-section-title text-[28px] sm:text-[40px]">
              第一课程：《设计思维觉醒课》
            </h2>
            <p className="text-[15px] text-[#212121]/70">
              从底层重塑你的高客单价审美控场力、Alpha 提示词架构与三档锚定报价逻辑。
            </p>
          </div>
          <span className="font-mono text-[12px] font-semibold text-[#555555]">
            共 {awakeningCourses.length} 大核心觉醒模块 · 点击卡片直接研读
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {awakeningCourses.map((course, idx) => {
            const tier = TIER_LABELS[course.accessTier];
            const headerColors = [
              'bg-[#FFB8FC]/55',
              'bg-[#C3DBFF]/65',
              'bg-[#D1F48C]/65',
              'bg-[#FFFA64]/75',
            ];
            return (
              <article
                key={course.id}
                onClick={() => onSelectPost(course)}
                className="bg-[#F4F4F4] hover:bg-white rounded-[20px] p-6 sm:p-7 border border-black/[0.08] flex flex-col justify-between gap-6 cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_16px_36px_-14px_rgba(20,22,28,0.14)] group"
              >
                <div className="space-y-4">
                  <div
                    className={`rounded-2xl p-4 ${
                      headerColors[idx % headerColors.length]
                    } flex items-center justify-between gap-2`}
                  >
                    <span className="font-mono text-[11px] font-bold text-[#212121]">
                      0{idx + 1} · {course.issueNumber}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${tier.colorClass}`}
                    >
                      {tier.label}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-[20px] sm:text-[23px] font-bold tracking-[-0.025em] text-[#212121] leading-snug">
                      {course.title}
                    </h3>
                    <p className="mt-2 text-[14px] text-[#555555] leading-relaxed">
                      {course.subtitle}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {course.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-full bg-white border border-black/10 text-[11px] font-semibold text-[#212121]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-black/[0.08] flex items-center justify-between text-[13px]">
                  <span className="inline-flex items-center gap-1.5 text-[#555555] font-mono">
                    <Clock className="w-3.5 h-3.5" />
                    约 {course.readMinutes} 分钟
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#212121] group-hover:translate-x-1 transition-transform">
                    <PlayCircle className="w-4 h-4" />
                    <span>开始学习章节 →</span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* —— 第二课程板块：《每日更新实操课》（持续连载，不断更新） —— */}
      <section className="max-w-[1360px] mx-auto ploy-section-island p-6 sm:p-12 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-black/[0.08] pb-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D1F48C] text-[#273416] font-mono text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-[#273416] animate-ping" />
              COURSE 02 // DAILY UPDATED STREAM
            </span>
            <h2 className="ploy-section-title text-[28px] sm:text-[40px]">
              第二课程：《每日更新实操课》（持续连载）
            </h2>
            <p className="text-[15px] text-[#212121]/70">
              所有每天新更新的 AI 视觉实操、图生视频工作流、材质光影控制与随课风格码都汇集在此。
            </p>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#555555] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索每日更新课标题或关键词..."
              className="bg-[#F4F4F4] border border-black/15 rounded-full pl-10 pr-5 py-2.5 text-[13px] text-[#212121] placeholder:text-[#555555] focus:outline-none focus:border-[#212121] w-full sm:w-72"
            />
          </div>
        </div>

        {/* Filter Tags */}
        <div className="flex flex-wrap items-center gap-2">
          {allDailyTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`px-4 py-2 rounded-full text-[13px] font-semibold transition-all ${
                selectedTag === tag
                  ? 'bg-[#212121] text-white shadow-sm'
                  : 'bg-[#F4F4F4] text-[#212121]/70 hover:text-[#212121]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Daily Lessons List */}
        <div className="space-y-4">
          {filteredDailyCourses.map((lesson) => {
            const tier = TIER_LABELS[lesson.accessTier];
            return (
              <article
                key={lesson.id}
                onClick={() => onSelectPost(lesson)}
                className="bg-[#F4F4F4] hover:bg-white rounded-[20px] p-6 sm:p-7 border border-black/[0.08] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-12px_rgba(20,22,28,0.12)] cursor-pointer group"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-3 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="px-3 py-0.5 rounded-full bg-white border border-black/10 font-mono text-[11px] font-bold text-[#212121]">
                        {lesson.issueNumber}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[12px] text-[#555555]">
                        <Calendar className="w-3.5 h-3.5" />
                        {lesson.date}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${tier.colorClass}`}
                      >
                        {tier.label}
                      </span>
                    </div>

                    <h3 className="text-[20px] sm:text-[24px] font-bold tracking-[-0.025em] text-[#212121]">
                      {lesson.title}
                    </h3>

                    <p className="text-[14.5px] text-[#555555] leading-relaxed">
                      {lesson.subtitle}
                    </p>

                    {lesson.styleRefCode && (
                      <div className="pt-1 flex flex-wrap items-center gap-3">
                        <span className="font-mono text-[11.5px] font-semibold text-[#0A0D27] bg-[#C3DBFF]/60 px-3 py-1 rounded-full">
                          随课风格码: {lesson.styleRefCode}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleCopy(lesson.styleRefCode!, e)}
                          className="text-[12px] font-mono font-bold text-[#212121] hover:underline inline-flex items-center gap-1"
                        >
                          {copiedCode === lesson.styleRefCode ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#7CB518]" />
                              <span>已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>复制风格码</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-black/[0.08]">
                    <span className="font-mono text-[12px] text-[#555555]">
                      约 {lesson.readMinutes} 分钟实操
                    </span>
                    <span className="ploy-btn-primary !py-2.5 !px-5 !text-[13px]">
                      <PlayCircle className="w-4 h-4" />
                      <span>阅读课程图文</span>
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
