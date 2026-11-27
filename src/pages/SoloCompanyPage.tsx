import React, { useState } from 'react';
import {
  SiteCmsDatabase,
  ArticlePost,
  TIER_LABELS,
} from '../content/siteCmsData';
import { MembershipSection } from '../components/MembershipSection';
import {
  Flame,
  Sparkles,
  Copy,
  Check,
  Calendar,
  ArrowUpRight,
  Users,
  Video,
  Unlock,
  Share2,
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
    <div className="space-y-16 pb-20">
      {/* —— 第一板块：课程账号矩阵 & 今日热门选题灵感（每日热点话题板块） —— */}
      <section className="shell-container pt-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-6 pb-8 border-b border-[var(--line)]">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-raise border border-brand/50 font-mono text-[11px] text-brand">
              <Flame className="w-3.5 h-3.5" />
              <span>SOLO COMPANY HUB // 一人公司 & 今日热门选题灵感</span>
            </div>
            <h1 className="text-[32px] sm:text-[48px] font-medium tracking-[-0.03em] text-text leading-tight">
              今日热门选题灵感 × 会员产品售卖
            </h1>
            <p className="text-[15px] text-muted leading-relaxed">
              第一板块每日更新当天最具转化潜力的热门视觉选题、爆款钩子与高审美风格码；第二板块为你提供从 199 元入门到 3999 元/年风哥专属陪跑的完整一人公司阶梯。
            </p>
          </div>

          <a href="#/admin" className="btn-outline px-5 py-2.5 text-[12px]">
            <span>✍️ 去后台发布今日新选题</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>

        {/* Account Positioning & Daily Topic Board Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4 cols: 课程账号定位与倒三角选题法则 */}
          <div className="lg:col-span-4 surface-card rounded-[20px] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <span className="font-mono text-[10px] tracking-[0.14em] text-brand uppercase">
                ACCOUNT MATRIX // 课程账号与选题指南
              </span>
              <Sparkles className="w-4 h-4 text-brand" />
            </div>

            <div>
              <h2 className="text-[20px] font-medium text-text">
                风翮 · 一人公司内容获客引擎
              </h2>
              <p className="mt-2 text-[13px] text-muted leading-relaxed">
                做一人公司，最怕闷头做图没人看。我们每天为你筛选经过流量验证的「倒三角选题」：
              </p>
            </div>

            <div className="space-y-2.5 text-[13px]">
              <div className="p-3.5 rounded-xl bg-ink border border-[var(--line)]">
                <span className="font-mono text-[10px] text-brand block">
                  01 · 流量型选题（破圈吸睛）
                </span>
                <p className="text-text/90 mt-1">
                  用强烈的前后审美反差、大片级 AI 舞台/电影感视觉在 3 秒内锁住停留。
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-ink border border-[var(--line)]">
                <span className="font-mono text-[10px] text-steel block">
                  02 · 信任型选题（展示系统）
                </span>
                <p className="text-text/90 mt-1">
                  公开你的 Alpha 提示词架构、角色一致性控制与工作流，建立专业权威。
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-ink border border-[var(--line)]">
                <span className="font-mono text-[10px] text-brand block">
                  03 · 成交型选题（高客单询盘）
                </span>
                <p className="text-text/90 mt-1">
                  直击品牌主视觉、演出大屏与商业提案痛点，吸引高预算甲方主动私信。
                </p>
              </div>
            </div>
          </div>

          {/* Right 8 cols: 今日热门选题灵感每日更新流 */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[22px] font-medium text-text flex items-center gap-2">
                <Flame className="w-5 h-5 text-brand" />
                <span>今日热门选题灵感（每日热点话题区）</span>
              </h2>
              <span className="font-mono text-[11px] text-muted">
                共 {dailyTopicPosts.length} 期热点话题 · 点击展开完整拆解
              </span>
            </div>

            {dailyTopicPosts.map((topic) => {
              const tier = TIER_LABELS[topic.accessTier];
              return (
                <article
                  key={topic.id}
                  onClick={() => onSelectPost(topic)}
                  className="surface-card-featured rounded-[20px] p-6 sm:p-7 space-y-4 cursor-pointer hover:border-brand transition-all group"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2.5 py-0.5 rounded bg-brand text-ink font-mono text-[10px] font-medium">
                        {topic.issueNumber}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted">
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
                    <h3 className="text-[20px] sm:text-[23px] font-medium text-text group-hover:text-brand transition-colors">
                      {topic.title}
                    </h3>
                    <p className="mt-2 text-[14px] text-text/85 leading-relaxed">
                      {topic.subtitle}
                    </p>
                  </div>

                  {(topic.styleRefCode || topic.promptCode) && (
                    <div className="p-4 rounded-xl bg-ink/90 border border-[var(--line)] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-brand">
                          🎨 今日配套高审美提示词 & 风格码
                        </span>
                        {topic.styleRefCode && (
                          <button
                            type="button"
                            onClick={(e) => handleCopy(topic.styleRefCode!, e)}
                            className="px-3 py-1 rounded-full bg-brand text-ink font-mono text-[10px] font-medium inline-flex items-center gap-1"
                          >
                            {copiedCode === topic.styleRefCode ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>已复制风格码</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>复制 {topic.styleRefCode}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                      {topic.promptCode && (
                        <p className="font-mono text-[11.5px] text-steel line-clamp-2">
                          {topic.promptCode}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="pt-2 flex items-center justify-between text-[12px]">
                    <div className="flex flex-wrap gap-1.5">
                      {topic.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded bg-ink text-muted font-mono text-[10px]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                    <span className="text-brand font-medium">
                      点击查看选题拆解与话术 →
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* —— 第二板块：产品售卖 · 三档会员体系 (199 / 998每年 / 3999每年) —— */}
      <MembershipSection
        tiers={cms.membershipTiers}
        sectionNumber="(02)"
      />

      {/* —— 3999 元/年 一人公司高阶权益深度拆解 —— */}
      <section className="shell-container pt-8">
        <div className="cta-band rounded-[24px] p-6 sm:p-10 space-y-8">
          <div className="max-w-3xl space-y-2">
            <span className="font-mono text-[11px] tracking-[0.14em] text-brand uppercase">
              TIER 03 DEEP DIVE // 3999 元/年 一人公司合伙人四大核心特权
            </span>
            <h2 className="text-[26px] sm:text-[36px] font-medium text-text">
              不仅学完所有课，更由风哥每天陪你把「一人公司」真正跑通
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: Users,
                num: '01',
                title: '专属高阶社群 & 项目合作机会',
                desc: '进入高净值核心圈层，对接风翮设计实验室外溢商业视觉需求与同行项目合作派单机会。',
              },
              {
                icon: Video,
                num: '02',
                title: '风哥每日打卡监督 & 内部直播',
                desc: '拒绝买了课不看。每天有风哥专属陪你一起打卡成长、督促产出，并定期举办内部闭门直播互相交流诊断。',
              },
              {
                icon: Unlock,
                num: '03',
                title: '解锁全站所有课程与工具功能',
                desc: '设计思维觉醒课、AI 高级图像课、全年每日更新课、全部自研 AI/AE 工具插件与素材库 100% 全部敞开。',
              },
              {
                icon: Share2,
                num: '04',
                title: '所有新产品第一体系体验与分销权',
                desc: '风哥后续研发的所有新软件、新插件、新课程，你均享有第一体系内测体验、永久使用权及官方分销佣金权。',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.num}
                  className="bg-ink/85 border border-white/15 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-brand">
                      PRIVILEGE {item.num}
                    </span>
                    <Icon className="w-4 h-4 text-brand" />
                  </div>
                  <h3 className="text-[17px] font-medium text-text">
                    {item.title}
                  </h3>
                  <p className="text-[13px] text-text/80 leading-relaxed">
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
