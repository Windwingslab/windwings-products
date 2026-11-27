import React, { useState } from 'react';
import {
  SiteCmsDatabase,
  ArticlePost,
  TIER_LABELS,
} from '../content/siteCmsData';
import { MembershipSection } from '../components/MembershipSection';
import {
  Flame,
  Copy,
  Check,
  Calendar,
  ArrowUpRight,
  Users,
  Video,
  Unlock,
  Share2,
  PenSquare,
} from 'lucide-react';

interface SoloCompanyPageProps {
  cms: SiteCmsDatabase;
  onSelectPost: (post: ArticlePost) => void;
}

export const SoloCompanyPage: React.FC<SoloCompanyPageProps> = ({
  cms,
  onSelectPost,
}) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const dailyTopicPosts = cms.posts.filter((p) => p.category === 'daily_topic');

  const handleCopy = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="pt-[118px] sm:pt-[138px] pb-16 space-y-12">
      {/* Locked 1-Line Hero Header */}
      <section className="px-4 sm:px-6 max-w-4xl mx-auto text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-black/10 text-[12px] font-bold text-[#18181b] shadow-sm">
          <Flame className="w-3.5 h-3.5 text-[#9A0103]" />
          <span>SOLUTIONS & PRICING · 一人公司与会员售卖专页</span>
        </div>

        <h1 className="ploy-display-hero text-[32px] sm:text-[52px] sm:whitespace-nowrap">
          今日热门选题灵感 × 三档会员方案
        </h1>

        <p className="text-[15.5px] sm:text-[17px] text-[#64646b] max-w-2xl mx-auto">
          第一板块每日更新热门视觉选题与高审美风格码；第二板块提供 199 / 998 / 3999 三档会员方案。
        </p>
      </section>

      {/* —— 第一板块：课程账号及今日热门选题灵感（带高清视觉封面大图） —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1240px] mx-auto ploy-section-island p-6 sm:p-10 space-y-7">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/[0.08] pb-5">
            <div className="space-y-1.5">
              <span className="inline-block px-3 py-1 rounded-full bg-[#FFFA64] text-[#441F16] font-mono text-[11px] font-bold">
                SECTION 01 · 每日热点话题区
              </span>
              <h2 className="ploy-section-title text-[26px] sm:text-[36px] sm:whitespace-nowrap">
                课程账号及今日热门选题灵感
              </h2>
            </div>

            <a href="#/admin" className="ploy-btn-secondary !py-2.5 !px-5 !text-[13px]">
              <PenSquare className="w-3.5 h-3.5" />
              <span>去公众号后台发布今日新选题</span>
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {dailyTopicPosts.map((topic) => {
              const tier = TIER_LABELS[topic.accessTier];
              return (
                <article
                  key={topic.id}
                  onClick={() => onSelectPost(topic)}
                  className="ploy-visual-card cursor-pointer flex flex-col justify-between group"
                >
                  <div>
                    <div className="relative aspect-[16/9] overflow-hidden bg-[#18181b]">
                      {topic.coverImage && (
                        <img
                          src={topic.coverImage}
                          alt={topic.title}
                          className="w-full h-full object-cover card-img-zoom"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
                      <span className="absolute top-3.5 left-3.5 px-3 py-0.5 rounded-full bg-[#FFFA64] text-[#441F16] font-mono text-[11px] font-bold">
                        {topic.issueNumber}
                      </span>
                      <span
                        className={`absolute top-3.5 right-3.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${tier.colorClass}`}
                      >
                        {tier.label}
                      </span>
                    </div>

                    <div className="p-6 space-y-3">
                      <h3 className="text-[20px] font-bold text-[#18181b] truncate">
                        {topic.title}
                      </h3>
                      <p className="text-[13.5px] text-[#64646b] line-clamp-2">
                        {topic.subtitle}
                      </p>

                      {topic.styleRefCode && (
                        <div className="p-3 rounded-xl bg-[#F4F4F4] flex items-center justify-between gap-2">
                          <code className="font-mono text-[11.5px] text-[#18181b] truncate">
                            🎨 风格码: {topic.styleRefCode}
                          </code>
                          <button
                            type="button"
                            onClick={(e) => handleCopy(topic.styleRefCode!, e)}
                            className="px-3 py-1 rounded-full bg-[#18181b] text-white font-mono text-[11px] font-bold shrink-0 inline-flex items-center gap-1"
                          >
                            {copiedCode === topic.styleRefCode ? (
                              <>
                                <Check className="w-3 h-3 text-[#D1F48C]" />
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
                  </div>

                  <div className="px-6 py-4 border-t border-black/[0.06] flex items-center justify-between text-[12px]">
                    <span className="inline-flex items-center gap-1 font-mono text-[#64646b]">
                      <Calendar className="w-3.5 h-3.5" />
                      {topic.date}
                    </span>
                    <span className="card-arrow-badge w-8 h-8 rounded-full bg-[#F4F4F4] flex items-center justify-center text-[#18181b]">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* —— 第二板块：产品售卖 · 三档会员体系 (199 / 998每年 / 3999每年 + 并排对比表) —— */}
      <MembershipSection
        tiers={cms.membershipTiers}
        showComparisonTable={true}
      />

      {/* —— 第三板块：3999 元/年 一人公司高阶合伙人四大特权 —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1240px] mx-auto ploy-section-island p-6 sm:p-10 space-y-7">
          <div className="space-y-1.5">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FFB8FC] text-[#9A0103] font-mono text-[11px] font-bold">
              TIER 03 EXCLUSIVE · 3999 元/年 四大特权
            </span>
            <h2 className="ploy-section-title text-[26px] sm:text-[36px] sm:whitespace-nowrap">
              风哥每日打卡陪跑 × 项目合作 × 新品分销权
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: Users,
                num: '01',
                pill: 'bg-[#C3DBFF] text-[#0A0D27]',
                title: '高阶社群 & 项目合作',
                desc: '对接风翮设计实验室外溢商业视觉需求与同行项目合作派单机会。',
              },
              {
                icon: Video,
                num: '02',
                pill: 'bg-[#D1F48C] text-[#273416]',
                title: '风哥每日打卡监督 & 直播',
                desc: '每天风哥专属陪你打卡成长、监督执行，并定期举办内部闭门直播交流。',
              },
              {
                icon: Unlock,
                num: '03',
                pill: 'bg-[#FFB8FC] text-[#9A0103]',
                title: '解锁全站所有课程与功能',
                desc: '全站所有体系课、每日更新课、全部自研工具插件与素材库 100% 全部敞开。',
              },
              {
                icon: Share2,
                num: '04',
                pill: 'bg-[#FFFA64] text-[#441F16]',
                title: '新品第一体系使用与分销权',
                desc: '享有风哥所有新产品的第一体系内测体验、永久使用权及官方分销权。',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.num}
                  className="bg-[#F4F4F4] hover:bg-white rounded-[20px] p-6 border border-black/[0.08] transition-all space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold ${item.pill}`}
                    >
                      特权 {item.num}
                    </span>
                    <Icon className="w-5 h-5 text-[#18181b]" />
                  </div>
                  <h3 className="text-[18px] font-bold text-[#18181b] truncate">
                    {item.title}
                  </h3>
                  <p className="text-[13px] text-[#64646b] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
