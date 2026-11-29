import React, { useState } from 'react';
import { SiteCmsDatabase, ArticlePost, TIER_LABELS } from '../content/siteCmsData';
import { LearningProgressItem, resolveMediaUrl } from '../services/api';
import {
  BookOpen,
  PlayCircle,
  Sparkles,
  Calendar,
  Clock,
  ArrowRight,
  ArrowUpRight,
  Copy,
  Check,
  Search,
  Video,
  CheckCircle2,
} from 'lucide-react';

interface CoursesPageProps {
  cms: SiteCmsDatabase;
  onSelectPost: (post: ArticlePost) => void;
  progressMap?: Record<string, LearningProgressItem>;
}

const SERIES_ACCENT: Record<string, string> = {
  pink: 'bg-[#FFB8FC] text-[#9A0103]',
  blue: 'bg-[#C3DBFF] text-[#0A0D27]',
  green: 'bg-[#D1F48C] text-[#273416]',
  yellow: 'bg-[#FFFA64] text-[#441F16]',
};

export const CoursesPage: React.FC<CoursesPageProps> = ({ cms, onSelectPost, progressMap = {} }) => {
  const [selectedTag, setSelectedTag] = useState<string>('全部');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const dailyCourses = cms.posts.filter((p) => p.category === 'daily_course');
  const seriesList = cms.courseSeries?.length
    ? cms.courseSeries
    : [{ id: 'awakening', title: '《设计思维觉醒课》', badge: 'COURSE 01 · 核心体系课', subtitle: '', defaultTier: 'pro' as const, accent: 'pink' as const }];

  const allDailyTags = ['全部', ...Array.from(new Set(dailyCourses.flatMap((p) => p.tags)))];

  const filteredDailyCourses = dailyCourses.filter((post) => {
    const matchTag = selectedTag === '全部' || post.tags.includes(selectedTag);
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
    <div className="pt-[118px] sm:pt-[138px] pb-16 px-4 sm:px-6 space-y-12">
      {/* Locked 1-Line Hero Header */}
      <section className="max-w-4xl mx-auto text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-black/10 text-[12px] font-bold text-[#18181b] shadow-sm">
          <BookOpen className="w-3.5 h-3.5 text-[#5B8DEF]" />
          <span>{cms.site.pages.courses.eyebrow}</span>
        </div>

        <h1 className="ploy-display-hero text-[32px] sm:text-[52px] sm:whitespace-nowrap">
          {cms.site.pages.courses.title}
        </h1>

        <p className="text-[15.5px] sm:text-[17px] text-[#64646b] max-w-2xl mx-auto">
          {cms.site.pages.courses.subtitle}
        </p>

        <div className="pt-1 flex flex-wrap justify-center gap-3">
          <a href="#/pricing" className="ploy-btn-primary">
            <Sparkles className="w-4 h-4 text-[#FFFA64]" />
            <span>查看会员方案</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </section>

      {/* —— 多专栏体系课（Studio 动态维护：设计思维觉醒课、AI 高级图像课等） —— */}
      {seriesList.map((series, sIdx) => {
        const lessons = cms.posts.filter(
          (p) => p.seriesId === series.id || (!p.seriesId && series.id === 'awakening' && p.category === 'awakening_course')
        );
        const completedCount = lessons.filter((l) => progressMap[l.id]?.completed).length;
        return (
          <section key={series.id} className="max-w-[1240px] mx-auto ploy-section-island p-6 sm:p-10 space-y-7">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/[0.08] pb-5">
              <div className="space-y-1.5">
                <span className={`inline-block px-3 py-1 rounded-full font-mono text-[11px] font-bold ${SERIES_ACCENT[series.accent || (sIdx % 2 === 0 ? 'pink' : 'blue')]}`}>
                  {series.badge}
                </span>
                <h2 className="ploy-section-title text-[26px] sm:text-[36px] sm:whitespace-nowrap">
                  {series.title}
                </h2>
                {series.subtitle && <p className="text-[14px] text-[#64646b]">{series.subtitle}</p>}
              </div>
              <div className="flex items-center gap-2.5">
                {completedCount > 0 && (
                  <span className="px-3 py-1 rounded-full bg-[#D1F48C] text-[#273416] font-mono text-[11.5px] font-bold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> 已学 {completedCount}/{lessons.length} 讲
                  </span>
                )}
                <span className="font-mono text-[12px] font-bold text-[#64646b]">
                  共 {lessons.length} 讲 · 点击进入独立学习页
                </span>
              </div>
            </div>

            {lessons.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {lessons.map((course, idx) => {
                  const tier = TIER_LABELS[course.accessTier];
                  const done = Boolean(progressMap[course.id]?.completed);
                  return (
                    <article
                      key={course.id}
                      onClick={() => onSelectPost(course)}
                      className="ploy-visual-card cursor-pointer flex flex-col justify-between group"
                    >
                      <div>
                        <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                          {course.coverImage && (
                            <img
                              src={resolveMediaUrl(course.coverImage)}
                              alt={course.title}
                              className="w-full h-full object-cover card-img-zoom"
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20" />
                          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/95 text-[#18181b] font-mono text-[10px] font-bold">
                            {String(idx + 1).padStart(2, '0')} · {course.issueNumber.split('·')[1]?.trim() || '体系课'}
                          </span>
                          <span className={`absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-mono border ${tier.colorClass}`}>
                            {tier.label}
                          </span>
                          {course.hasVideo && (
                            <span className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full bg-black/75 text-[#FFFA64] text-[10px] font-bold inline-flex items-center gap-1">
                              <Video className="w-3 h-3" /> 加密视频
                            </span>
                          )}
                          {done && (
                            <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-full bg-[#D1F48C] text-[#273416] text-[10px] font-bold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> 已学
                            </span>
                          )}
                        </div>

                        <div className="p-5 space-y-2">
                          <h3 className="text-[17px] font-bold text-[#18181b] truncate">{course.title}</h3>
                          <p className="text-[13px] text-[#64646b] line-clamp-2 leading-relaxed">{course.subtitle}</p>
                        </div>
                      </div>

                      <div className="px-5 py-3.5 border-t border-black/[0.06] flex items-center justify-between text-[12px]">
                        <span className="inline-flex items-center gap-1 text-[#64646b] font-mono">
                          <Clock className="w-3.5 h-3.5" />
                          {course.readMinutes} 分钟
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-[#18181b]">
                          <PlayCircle className="w-4 h-4" />
                          <span>立即学习</span>
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl bg-[#F6F6F4] border border-dashed border-black/15 p-8 text-center text-[13.5px] text-[#64646b]">
                本专栏章节持续更新录制中，在风人院 Studio 发布章节并归属到此专栏后将自动展示。
              </div>
            )}
          </section>
        );
      })}

      {/* —— 《每日更新实操课》（高清视觉卡片流 + 标签筛选） —— */}
      <section className="max-w-[1240px] mx-auto ploy-section-island p-6 sm:p-10 space-y-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-black/[0.08] pb-5">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D1F48C] text-[#273416] font-mono text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-[#273416] animate-ping" />
              DAILY LAB · 每日连载更新
            </span>
            <h2 className="ploy-section-title text-[26px] sm:text-[36px] sm:whitespace-nowrap">
              《每日更新实操课》
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64646b] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索每日更新课..."
                className="bg-[#F4F4F4] border border-black/10 rounded-full pl-9 pr-4 py-2 text-[13px] text-[#18181b] focus:outline-none focus:border-[#18181b] w-56"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allDailyTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`px-4 py-1.5 rounded-full text-[13px] font-bold transition-all ${
                selectedTag === tag ? 'bg-[#18181b] text-white' : 'bg-[#F4F4F4] text-[#64646b] hover:text-[#18181b]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredDailyCourses.map((lesson) => {
            const tier = TIER_LABELS[lesson.accessTier];
            const done = Boolean(progressMap[lesson.id]?.completed);
            return (
              <article
                key={lesson.id}
                onClick={() => onSelectPost(lesson)}
                className="ploy-visual-card cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#18181b]">
                    {lesson.coverImage && (
                      <img
                        src={resolveMediaUrl(lesson.coverImage)}
                        alt={lesson.title}
                        className="w-full h-full object-cover card-img-zoom"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20" />
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/95 text-[#18181b] font-mono text-[10px] font-bold">
                      {lesson.issueNumber}
                    </span>
                    <span className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${tier.colorClass}`}>
                      {tier.label}
                    </span>
                    {lesson.hasVideo && (
                      <span className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full bg-black/75 text-[#FFFA64] text-[10px] font-bold inline-flex items-center gap-1">
                        <Video className="w-3 h-3" /> 加密视频
                      </span>
                    )}
                    {done && (
                      <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-full bg-[#D1F48C] text-[#273416] text-[10px] font-bold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> 已学
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-2.5">
                    <h3 className="text-[18px] font-bold text-[#18181b] truncate">{lesson.title}</h3>
                    <p className="text-[13px] text-[#64646b] line-clamp-2">{lesson.subtitle}</p>

                    {lesson.styleRefCode && (
                      <div className="p-2.5 rounded-xl bg-[#F4F4F4] flex items-center justify-between gap-2">
                        <code className="font-mono text-[11px] text-[#18181b] truncate">{lesson.styleRefCode}</code>
                        <button
                          type="button"
                          onClick={(e) => handleCopy(lesson.styleRefCode!, e)}
                          className="px-2.5 py-0.5 rounded-full bg-[#18181b] text-white font-mono text-[10px] font-bold shrink-0 inline-flex items-center gap-1"
                        >
                          {copiedCode === lesson.styleRefCode ? (
                            <>
                              <Check className="w-3 h-3 text-[#D1F48C]" />
                              <span>已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>复制</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-black/[0.06] flex items-center justify-between text-[12px]">
                  <span className="inline-flex items-center gap-1 text-[#64646b] font-mono">
                    <Calendar className="w-3.5 h-3.5" />
                    {lesson.date}
                  </span>
                  <span className="card-arrow-badge w-8 h-8 rounded-full bg-[#F4F4F4] flex items-center justify-center text-[#18181b]">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
