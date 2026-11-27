import React from 'react';
import {
  ArrowUpRight,
  Mail,
  MessageSquare,
  Sparkles,
  PenSquare,
} from 'lucide-react';
import { ABOUT_COPY } from '../content/copyData';

export const FooterCTA: React.FC = () => {
  return (
    <footer className="shell-container pt-10 pb-16">
      <div className="cta-band rounded-[24px] p-7 sm:p-12 lg:p-14 relative overflow-hidden">
        <div className="max-w-3xl relative z-10 space-y-4">
          <p className="eyebrow-mono text-steel">
            WINDWINGS · 个人风人院 // BUILD YOUR AI SOLO COMPANY
          </p>
          <h2 className="text-[32px] sm:text-[48px] lg:text-[58px] font-medium tracking-[-0.035em] leading-[1.06] text-text">
            用 AI 提升审美做高价、做溢价，做成你的一人公司。
          </h2>
          <p className="text-[16px] sm:text-[18px] text-text/85 leading-relaxed max-w-2xl">
            一张图只能卖一次工时，一套高审美工作流与商业系统能一直卖。从今天开始，在风人院搭起你的个人数字资产库。
          </p>

          <div className="pt-4 flex flex-wrap items-center gap-3.5">
            <a
              href="#/solo-company"
              className="btn-brand px-7 py-3.5 text-[14px]"
            >
              <Sparkles className="w-4 h-4" />
              <span>查看 199 / 998 / 3999 三档会员方案</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
            <a
              href="#/courses"
              className="btn-outline px-6 py-3.5 text-[14px]"
            >
              <span>浏览《设计思维觉醒课》与《每日更新课》</span>
            </a>
            <a
              href="#/admin"
              className="btn-outline px-5 py-3.5 text-[13px] text-steel"
            >
              <PenSquare className="w-3.5 h-3.5" />
              <span>进入公众号式内容后台</span>
            </a>
          </div>
        </div>

        {/* Contact & Matrix Footer */}
        <div className="mt-12 pt-8 border-t border-[var(--line)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-6 sm:gap-10">
            <a
              href={`mailto:${ABOUT_COPY.contact.email}`}
              className="inline-flex items-center gap-2.5 text-[14px] text-text hover:text-brand transition-colors"
            >
              <Mail className="w-4 h-4 text-brand" />
              <span className="font-mono text-[11px] text-muted uppercase">
                EMAIL
              </span>
              <span>{ABOUT_COPY.contact.email}</span>
            </a>

            <div className="inline-flex items-center gap-2.5 text-[14px] text-text">
              <MessageSquare className="w-4 h-4 text-brand" />
              <span className="font-mono text-[11px] text-muted uppercase">
                WECHAT
              </span>
              <span className="select-all">{ABOUT_COPY.contact.wechat}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[11px] font-mono text-muted">
            <a
              href="#/"
              className="hover:text-brand transition-colors"
            >
              首页 · 风人院
            </a>
            <a
              href="#/courses"
              className="hover:text-brand transition-colors"
            >
              课程专区
            </a>
            <a
              href="#/tools"
              className="hover:text-brand transition-colors"
            >
              产品工具 & 素材
            </a>
            <a
              href="#/solo-company"
              className="hover:text-brand transition-colors"
            >
              一人公司 & 会员售卖
            </a>
            <span>© {new Date().getFullYear()} WINDWINGS · 风翮 · 个人风人院</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
