import React, { useState } from 'react';
import { ABOUT_COPY } from '../content/copyData';
import {
  ArrowUpRight,
  UserCheck,
  AlertTriangle,
  Mail,
  MessageSquare,
  Building2,
} from 'lucide-react';

interface AboutPageProps {
  reviewMode: boolean;
}

export const AboutPage: React.FC<AboutPageProps> = ({ reviewMode }) => {
  const [selectedName, setSelectedName] = useState<string>('季鹏，也叫风翮');

  return (
    <div className="shell-container pt-10 pb-20 space-y-20">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--line)]">
        <p className="eyebrow-mono">(01) — ABOUT THE FOUNDER // 关于我</p>
        <p className="font-mono text-[11px] text-muted">
          季鹏 (JI PENG) · 风翮设计实验室主理人
        </p>
      </div>

      {/* Main Bio Editorial Grid */}
      <section className="editorial-grid">
        {/* Left 260px Portrait & Identity Column */}
        <div className="space-y-4">
          <div className="visual-placeholder rounded-[18px] p-5 aspect-[4/5] flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.12em] text-steel">
                PORTRAIT // 01
              </span>
              <span className="todo-pill">TODO · 肖像待补</span>
            </div>

            <div className="my-auto">
              <p className="font-mono text-[10px] tracking-[0.16em] text-brand uppercase mb-1">
                FOUNDER & VISUAL DIRECTOR
              </p>
              <h2 className="text-[24px] font-medium tracking-[-0.02em] text-text">
                季鹏 / 风翮
              </h2>
              <p className="font-mono text-[11px] text-muted mt-1">
                WINDWINGS DESIGN LAB
              </p>
            </div>

            <div className="text-[10px] font-mono text-muted border-t border-[var(--line)] pt-2.5">
              10+ YEARS VISUAL & STAGE DIRECTION
            </div>
          </div>

          <div className="surface-card rounded-xl p-4 space-y-2 text-[12px]">
            <div className="flex items-center gap-2 text-text font-medium">
              <UserCheck className="w-4 h-4 text-brand" />
              <span>已知核心身份</span>
            </div>
            <ul className="space-y-1 text-muted">
              <li>• 北京风翮文化传媒有限公司 主理人</li>
              <li>• 演唱会与大型现场视觉导演</li>
              <li>• 10 年商业视觉 / 国际电竞赛事主视觉</li>
              <li>• 「风人院」设计师 AI 商业系统发起人</li>
            </ul>
          </div>
        </div>

        {/* Right 230-word Editorial Bio Copy (from Copy v1) */}
        <div className="space-y-8">
          <div className="surface-card rounded-[22px] p-7 sm:p-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--line)]">
              <span className="eyebrow-mono">FOUNDER STATEMENT // 个人自述（文案初稿 v1）</span>
              {reviewMode && (
                <span className="todo-pill">约 230 字标准版</span>
              )}
            </div>

            <h1 className="text-[28px] sm:text-[38px] font-medium tracking-[-0.03em] text-text leading-tight">
              我是{selectedName}。
            </h1>

            {reviewMode && (
              <div className="pending-decision-box p-4 text-[12px] space-y-2">
                <div className="flex items-center gap-2 text-brand font-mono text-[10px]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{ABOUT_COPY.greetingPendingNote}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-muted">点击预览不同署名：</span>
                  {[
                    '季鹏，也叫风翮',
                    '季鹏（Windwings）',
                    '风翮（季鹏）',
                    '季风（季鹏）',
                  ].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedName(opt)}
                      className={`px-2.5 py-1 rounded-full text-[11px] border ${
                        selectedName === opt
                          ? 'bg-brand text-ink border-brand font-medium'
                          : 'bg-ink text-muted border-[var(--line-2)] hover:text-text'
                      }`}
                    >
                      我是{opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-5 text-[16px] sm:text-[18px] text-text/90 leading-[1.85] font-normal">
              {ABOUT_COPY.paragraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {reviewMode && (
              <div className="pt-4 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
                <span>【待补：头像 / 工作照；一句你最想对访客说的话（可选）】</span>
                <span className="todo-pill">ABOUT PORTRAIT & QUOTE: TODO</span>
              </div>
            )}
          </div>

          {/* Career Timeline */}
          <div className="space-y-4">
            <p className="eyebrow-mono">(02) — CAREER TRACK // 十年视觉履历</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ABOUT_COPY.timeline.map((step, idx) => (
                <div
                  key={idx}
                  className="surface-card rounded-[16px] p-6 space-y-2"
                >
                  <span className="font-mono text-[10px] tracking-[0.12em] text-brand">
                    {step.period}
                  </span>
                  <h3 className="text-[18px] font-medium text-text">
                    {step.org}
                  </h3>
                  <p className="text-[13px] text-steel font-medium">
                    {step.role}
                  </p>
                  <p className="text-[13px] text-muted leading-relaxed pt-1">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Dual-Site Architecture Explanation (Personal Site vs Company Site) */}
          <div className="surface-card-featured rounded-[20px] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.12em] text-brand uppercase">
                <Building2 className="w-3.5 h-3.5" />
                <span>WINDWINGS DUAL-SITE MATRIX // 双站定位说明</span>
              </div>
              <h3 className="text-[20px] font-medium text-text">
                需要演唱会视觉、舞台影像或商业品牌合作？
              </h3>
              <p className="text-[13px] text-muted leading-relaxed">
                本站（风人院）专注于设计师个人数字产品、AI 课程与方法论沉淀；商业视觉委托与大型演出案例请访问北京风翮文化传媒有限公司（风翮设计实验室）官方网站。
              </p>
            </div>

            <div className="flex flex-col gap-2.5 shrink-0">
              <a
                href={ABOUT_COPY.contact.companySite}
                target="_blank"
                rel="noreferrer"
                className="btn-brand px-5 py-3 text-[12px]"
              >
                <span>访问风翮公司官网</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
              <div className="flex items-center justify-center gap-4 text-[11px] font-mono text-muted">
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3 h-3 text-brand" />
                  {ABOUT_COPY.contact.email}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="w-3 h-3 text-brand" />
                  {ABOUT_COPY.contact.wechat}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
