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
  ArrowUpRight,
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
    <div className="shell-container pt-10 pb-20 space-y-16">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-6 pb-8 border-b border-[var(--line)]">
        <div className="space-y-3 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-raise border border-[var(--line-2)] font-mono text-[11px] text-brand">
            <BookOpen className="w-3.5 h-3.5" />
            <span>WINDWINGS CURRICULUM CENTER // 独立课程展示专区</span>
          </div>
          <h1 className="text-[32px] sm:text-[48px] font-medium tracking-[-0.03em] text-text leading-tight">
            设计思维觉醒 × 每日更新实操课
          </h1>
          <p className="text-[15px] text-muted leading-relaxed">
            第一部分为《设计思维觉醒课》核心体系模块；第二部分为不断连载的《每日更新课》。开通 998 元/年会员即可解锁全站所有课程权限。
          </p>
        </div>

        <a href="#/solo-company" className="btn-brand px-6 py-3 text-[13px]">
          <Sparkles className="w-4 h-4" />
          <span>开通 998/年 全课通会员</span>
          <ArrowUpRight className="w-4 h-4" />
        </a>
      </div>

      {/* —— 第一课程板块：设计思维觉醒课（核心体系课） —— */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow-mono text-brand">
              COURSE 01 // CORE CURRICULUM
            </p>
            <h2 className="mt-1 text-[26px] sm:text-[34px] font-medium tracking-[-0.025em] text-text">
              第一课程：《设计思维觉醒课》
            </h2>
            <p className="mt-1 text-[14px] text-muted">
              从底层重塑你的高客单价审美系统、Alpha 提示词架构与顾问式报价逻辑。
            </p>
          </div>
          <span className="font-mono text-[12px] text-steel">
            共 {awakeningCourses.length} 讲核心体系章节 · 点击卡片即可在线研读
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {awakeningCourses.map((course, idx) => {
            const tier = TIER_LABELS[course.accessTier];
            return (
              <article
                key={course.id}
                onClick={() => onSelectPost(course)}
                className="surface-card-featured rounded-[20px] p-6 sm:p-7 flex flex-col justify-between gap-6 cursor-pointer hover:border-brand transition-all group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--line)]">
                    <span className="font-mono text-[11px] tracking-[0.12em] text-brand">
                      0{idx + 1} · {course.issueNumber}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${tier.colorClass}`}
                    >
                      {tier.label}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-[20px] sm:text-[22px] font-medium text-text group-hover:text-brand transition-colors leading-snug">
                      {course.title}
                    </h3>
                    <p className="mt-2 text-[13.5px] text-text/80 leading-relaxed">
                      {course.subtitle}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {course.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded bg-ink/80 border border-[var(--line)] text-[11px] text-muted font-mono"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between text-[12px]">
                  <span className="inline-flex items-center gap-1.5 text-muted font-mono">
                    <Clock className="w-3.5 h-3.5" />
                    学习时长约 {course.readMinutes} 分钟
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-brand font-medium">
                    <PlayCircle className="w-4 h-4" />
                    <span>开始学习章节</span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* —— 第二课程板块：每日更新的课程（所有连载内容全部展示在这里，不断更新） —— */}
      <section className="pt-12 border-t border-[var(--line)] space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] text-brand uppercase">
              <span className="w-2 h-2 rounded-full bg-brand animate-ping" />
              <span>COURSE 02 // DAILY UPDATED STREAM</span>
            </div>
            <h2 className="mt-1 text-[26px] sm:text-[34px] font-medium tracking-[-0.025em] text-text">
              第二课程：《每日更新实操课》（持续连载）
            </h2>
            <p className="mt-1 text-[14px] text-muted">
              所有的每日新课、前沿 AI 视觉技法与配套提示词都汇总在此，通过公众号式后台每日更新。
            </p>
          </div>

          {/* Search & Tag Filter */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索每日课程关键词..."
                className="bg-raise border border-[var(--line-2)] rounded-full pl-9 pr-4 py-1.5 text-[12px] text-text placeholder:text-muted focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        {/* Tag Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {allDailyTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-mono border transition-colors ${
                selectedTag === tag
                  ? 'bg-brand text-ink border-brand font-medium'
                  : 'bg-raise text-muted border-[var(--line)] hover:text-text'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Daily Courses Feed */}
        <div className="space-y-4">
          {filteredDailyCourses.map((lesson) => {
            const tier = TIER_LABELS[lesson.accessTier];
            return (
              <article
                key={lesson.id}
                onClick={() => onSelectPost(lesson)}
                className="surface-card rounded-[20px] p-6 sm:p-7 hover:border-brand transition-all cursor-pointer group"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-3 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="px-2.5 py-0.5 rounded bg-ink border border-[var(--line-2)] font-mono text-[11px] text-brand">
                        {lesson.issueNumber}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted">
                        <Calendar className="w-3.5 h-3.5" />
                        {lesson.date}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${tier.colorClass}`}
                      >
                        {tier.label}
                      </span>
                    </div>

                    <h3 className="text-[20px] sm:text-[23px] font-medium text-text group-hover:text-brand transition-colors">
                      {lesson.title}
                    </h3>

                    <p className="text-[14px] text-muted leading-relaxed">
                      {lesson.subtitle}
                    </p>

                    {lesson.styleRefCode && (
                      <div className="pt-1 flex flex-wrap items-center gap-3">
                        <span className="font-mono text-[11px] text-steel bg-ink px-3 py-1 rounded-lg border border-[var(--line)]">
                          随课风格码: {lesson.styleRefCode}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleCopy(lesson.styleRefCode!, e)}
                          className="text-[11px] font-mono text-brand hover:underline inline-flex items-center gap-1"
                        >
                          {copiedCode === lesson.styleRefCode ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>复制风格码</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-[var(--line)]">
                    <span className="font-mono text-[11px] text-muted">
                      约 {lesson.readMinutes} 分钟实操
                    </span>
                    <span className="btn-brand px-5 py-2.5 text-[12px]">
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
