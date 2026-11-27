import React from 'react';
import { ArrowUpRight, Mail, MessageSquare } from 'lucide-react';
import { ABOUT_COPY } from '../content/copyData';

interface FooterCTAProps {
  primaryCtaLabel: string;
  primaryCtaHash: string;
  reviewMode: boolean;
}

export const FooterCTA: React.FC<FooterCTAProps> = ({
  primaryCtaLabel,
  primaryCtaHash,
  reviewMode,
}) => {
  return (
    <footer className="shell-container pt-12 pb-16">
      <div className="cta-band rounded-[24px] p-7 sm:p-12 lg:p-14 relative overflow-hidden">
        <div className="max-w-3xl relative z-10">
          <p className="eyebrow-mono text-steel">
            (05) — CALL TO ACTION // BUILD YOUR SYSTEM
          </p>
          <h2 className="mt-4 text-[36px] sm:text-[54px] lg:text-[68px] font-medium tracking-[-0.035em] leading-[1.04] text-text">
            别再只卖时间。
          </h2>
          <p className="mt-4 text-[17px] sm:text-[20px] text-text/90 leading-relaxed max-w-2xl">
            一张图只能卖一次，一套系统能一直卖。从今天开始搭。
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={primaryCtaHash}
              className="btn-brand px-7 py-3.5 text-[14px] tracking-[0.04em]"
            >
              <span>{primaryCtaLabel}</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
            <a
              href="#/about"
              className="btn-outline px-6 py-3.5 text-[14px]"
            >
              <span>了解季鹏（风翮）的十年视觉方法论</span>
            </a>
          </div>

          {reviewMode && (
            <div className="mt-6 pending-decision-box p-3.5 text-[12px] text-text/90">
              <span className="font-mono text-[10px] text-brand uppercase tracking-wider block mb-1">
                [待拍板 · 页尾转化与订阅方式]
              </span>
              按钮默认同步首屏主转化动作；下方已接入交接包确认的官方邮箱与微信号，公众号二维码待补入后可在此展开。
            </div>
          )}
        </div>

        {/* Contact & Dual-site Matrix */}
        <div className="mt-12 pt-8 border-t border-[var(--line)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-6 sm:gap-10">
            <a
              href={`mailto:${ABOUT_COPY.contact.email}`}
              className="inline-flex items-center gap-2.5 text-[14px] text-text hover:text-brand transition-colors"
            >
              <Mail className="w-4 h-4 text-brand" />
              <span className="font-mono text-[11px] text-muted uppercase">EMAIL</span>
              <span>{ABOUT_COPY.contact.email}</span>
            </a>

            <div className="inline-flex items-center gap-2.5 text-[14px] text-text">
              <MessageSquare className="w-4 h-4 text-brand" />
              <span className="font-mono text-[11px] text-muted uppercase">WECHAT</span>
              <span className="select-all">{ABOUT_COPY.contact.wechat}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[11px] font-mono text-muted">
            <a
              href={ABOUT_COPY.contact.companySite}
              target="_blank"
              rel="noreferrer"
              className="hover:text-brand transition-colors inline-flex items-center gap-1"
            >
              风翮设计实验室 · 公司官网 (WINDWINGS STUDIO)
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            <span>© {new Date().getFullYear()} WINDWINGS · 风翮</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
