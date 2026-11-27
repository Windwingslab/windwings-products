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
  ArrowRight,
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
    <div className="pt-[124px] sm:pt-[144px] pb-16 space-y-12">
      {/* Ploy-Style Page Header */}
      <section className="px-4 sm:px-6 max-w-5xl mx-auto text-center space-y-5">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-black/10 text-[12px] font-semibold text-[#212121] shadow-sm">
          <Flame className="w-3.5 h-3.5 text-[#9A0103]" />
          <span>SOLUTIONS & PRICING // 一人公司解决方案 & 产品售卖</span>
        </div>

        <h1 className="ploy-display-hero text-[42px] sm:text-[68px] lg:text-[82px]">
          今日热门选题灵感 × 三档会员方案
        </h1>

        <p className="text-[16px] sm:text-[18px] text-[#212121]/72 max-w-2xl mx-auto leading-[1.55]">
          第一板块为「课程账号及今日热门选题灵感」每日更新话题区；第二板块为 199 元、998 元/年、3999 元/年三档会员与一人公司产品售卖专区。
        </p>
      </section>

      {/* —— 第一板块：课程账号及今日热门选题灵感（每日热点话题板块区域） —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1360px] mx-auto ploy-section-island p-6 sm:p-12 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/[0.08] pb-6">
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-[#FFFA64] text-[#441F16] font-mono text-[11px] font-bold">
                SECTION 01 // 每日更新热点话题区
              </span>
              <h2 className="ploy-section-title text-[28px] sm:text-[40px]">
                课程账号矩阵 & 今日热门选题灵感
              </h2>
              <p className="text-[15px] text-[#212121]/70">
                每天在这里更新当天的热点选题拆解、前三秒黄金钩子，以及每天推送的高审美提示词及 Midjourney 风格码。
              </p>
            </div>

            <a href="#/admin" className="ploy-btn-secondary !py-2.5 !px-5 !text-[13px]">
              <PenSquare className="w-3.5 h-3.5" />
              <span>去公众号后台发布今日新选题</span>
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 4 cols: 倒三角选题方法论 */}
            <div className="lg:col-span-4 bg-[#F4F4F4] rounded-[20px] p-6 border border-black/[0.07] space-y-4">
              <span className="px-3 py-1 rounded-full bg-white border border-black/10 font-mono text-[11px] font-bold text-[#212121] inline-block">
                风人院 · 倒三角获客选题模型
              </span>
              <h3 className="text-[20px] font-bold text-[#212121]">
                用高审美视觉内容吸引高预算客户
              </h3>
              <div className="space-y-3 text-[13.5px]">
                <div className="bg-white rounded-xl p-4 border border-black/[0.06]">
                  <span className="px-2 py-0.5 rounded bg-[#FFB8FC] text-[#9A0103] font-mono text-[10px] font-bold">
                    01 · 流量型选题
                  </span>
                  <p className="text-[#212121]/80 mt-1.5">
                    普通图 vs AI 审美系统前后强烈反差，3 秒锁住划屏停留。
                  </p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-black/[0.06]">
                  <span className="px-2 py-0.5 rounded bg-[#C3DBFF] text-[#0A0D27] font-mono text-[10px] font-bold">
                    02 · 信任型选题
                  </span>
                  <p className="text-[#212121]/80 mt-1.5">
                    拆解 50 张角色一致性与光影控制工作流，建立导演级专业度。
                  </p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-black/[0.06]">
                  <span className="px-2 py-0.5 rounded bg-[#D1F48C] text-[#273416] font-mono text-[10px] font-bold">
                    03 · 成交型选题
                  </span>
                  <p className="text-[#212121]/80 mt-1.5">
                    直击品牌发布会、舞台视觉与电商高溢价提案，精准收询盘。
                  </p>
                </div>
              </div>
            </div>

            {/* Right 8 cols: 今日热门选题灵感每日更新流 */}
            <div className="lg:col-span-8 space-y-4">
              {dailyTopicPosts.map((topic) => {
                const tier = TIER_LABELS[topic.accessTier];
                return (
                  <article
                    key={topic.id}
                    onClick={() => onSelectPost(topic)}
                    className="bg-[#F4F4F4] hover:bg-white rounded-[20px] p-6 sm:p-7 border border-black/[0.08] space-y-4 cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_16px_36px_-14px_rgba(20,22,28,0.14)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="px-3 py-0.5 rounded-full bg-[#FFFA64] text-[#441F16] font-mono text-[11px] font-bold">
                          {topic.issueNumber}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[12px] text-[#555555]">
                          <Calendar className="w-3.5 h-3.5" />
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
                      <h3 className="text-[21px] sm:text-[24px] font-bold tracking-[-0.025em] text-[#212121]">
                        {topic.title}
                      </h3>
                      <p className="mt-2 text-[14.5px] text-[#555555] leading-relaxed">
                        {topic.subtitle}
                      </p>
                    </div>

                    {(topic.styleRefCode || topic.promptCode) && (
                      <div className="p-4 rounded-2xl bg-white border border-black/[0.08] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-[#0A0D27] bg-[#C3DBFF] px-2.5 py-0.5 rounded-full">
                            🎨 今日推送 · 高审美提示词 & 风格码
                          </span>
                          {topic.styleRefCode && (
                            <button
                              type="button"
                              onClick={(e) => handleCopy(topic.styleRefCode!, e)}
                              className="px-3.5 py-1 rounded-full bg-[#212121] text-white font-mono text-[11px] font-semibold inline-flex items-center gap-1.5"
                            >
                              {copiedCode === topic.styleRefCode ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#D1F48C]" />
                                  <span>已复制风格码</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>复制 {topic.styleRefCode}</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                        {topic.promptCode && (
                          <p className="font-mono text-[12px] text-[#555555] line-clamp-2">
                            {topic.promptCode}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="pt-2 flex items-center justify-between text-[13px]">
                      <div className="flex flex-wrap gap-1.5">
                        {topic.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-0.5 rounded-full bg-white border border-black/10 text-[#212121] font-mono text-[11px]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <span className="font-bold text-[#212121] inline-flex items-center gap-1">
                        点开看完整拆解与话术 <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* —— 第二板块：产品售卖 · 三档会员体系 (199 / 998每年 / 3999每年 + 并排对比表) —— */}
      <MembershipSection
        tiers={cms.membershipTiers}
        showComparisonTable={true}
      />

      {/* —— 第三板块：3999 元/年 一人公司高阶合伙人四大特权详解 —— */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1360px] mx-auto ploy-section-island p-6 sm:p-12 space-y-8">
          <div className="max-w-3xl space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FFB8FC] text-[#9A0103] font-mono text-[11px] font-bold">
              TIER 03 EXCLUSIVE // 3999 元/年 一人公司合伙人四大特权
            </span>
            <h2 className="ploy-section-title text-[28px] sm:text-[40px]">
              风哥每天专属陪你打卡监督 + 项目合作 + 新品第一体系分销权
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: Users,
                num: '01',
                pill: 'bg-[#C3DBFF] text-[#0A0D27]',
                title: '专属高级社群 & 项目合作机会',
                desc: '加入高阶核心圈，对接风翮设计实验室外溢商业视觉项目与同行派单合作机会。',
              },
              {
                icon: Video,
                num: '02',
                pill: 'bg-[#D1F48C] text-[#273416]',
                title: '风哥每日打卡监督 & 内部直播',
                desc: '每天有风哥专属陪你一起打卡成长、监督执行，并定期举办内部直播互相交流复盘。',
              },
              {
                icon: Unlock,
                num: '03',
                pill: 'bg-[#FFB8FC] text-[#9A0103]',
                title: '解锁所有网站功能与资产',
                desc: '全站所有体系课、每日更新课、全部自研 AI/AE 工具插件与商业素材资产库 100% 全部解锁。',
              },
              {
                icon: Share2,
                num: '04',
                pill: 'bg-[#FFFA64] text-[#441F16]',
                title: '所有新产品第一体系体验与分销权',
                desc: '享有风哥所有新产品的第一体系体验、永久使用权及官方分销佣金合伙权。',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.num}
                  className="bg-[#F4F4F4] rounded-[20px] p-6 border border-black/[0.08] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold ${item.pill}`}
                    >
                      特权 {item.num}
                    </span>
                    <Icon className="w-5 h-5 text-[#212121]" />
                  </div>
                  <h3 className="text-[18px] font-bold text-[#212121]">
                    {item.title}
                  </h3>
                  <p className="text-[13.5px] text-[#555555] leading-relaxed">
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
