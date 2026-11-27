import React from 'react';
import { ABOUT_COPY } from '../content/copyData';
import {
  ArrowRight,
  UserCheck,
  Mail,
  MessageSquare,
  Sparkles,
} from 'lucide-react';

interface AboutPageProps {
  reviewMode?: boolean;
}

export const AboutPage: React.FC<AboutPageProps> = () => {
  return (
    <div className="pt-[124px] sm:pt-[144px] pb-16 px-4 sm:px-6 space-y-10">
      {/* Ploy-Style Hero Header */}
      <section className="max-w-4xl mx-auto text-center space-y-5">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-black/10 text-[12px] font-semibold text-[#212121] shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-[#7CB518]" />
          <span>ABOUT THE FOUNDER // 关于季鹏（风翮）</span>
        </div>

        <h1 className="ploy-display-hero text-[42px] sm:text-[68px] lg:text-[82px]">
          把十年商业审美，做成能复用的系统
        </h1>

        <p className="text-[16px] sm:text-[18px] text-[#212121]/72 max-w-2xl mx-auto leading-[1.55]">
          北京风翮文化传媒有限公司（风翮设计实验室）主理人 ·「个人风人院」发起人。
        </p>
      </section>

      {/* Main Bio Island */}
      <section className="max-w-[1360px] mx-auto ploy-section-island p-6 sm:p-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 4 cols: Founder Card */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-[20px] p-6 bg-[#FFFA64] border border-black/10 aspect-[4/4.2] flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-white font-mono text-[11px] font-bold text-[#212121]">
                  FOUNDER // 01
                </span>
                <img
                  src="https://cdn.ploy.ai/d21bf4ad-2458-43ee-9561-54c28ab0e85f/user/ab280c11-0666fd88-blue-balloon-poster.webp"
                  alt="Balloon"
                  className="w-12 h-12 object-contain"
                />
              </div>

              <div className="my-auto">
                <p className="font-mono text-[11px] font-bold text-[#441F16] uppercase mb-1">
                  VISUAL DIRECTOR & AI ARCHITECT
                </p>
                <h2 className="text-[32px] font-extrabold tracking-[-0.03em] text-[#212121]">
                  季鹏 / 风翮
                </h2>
                <p className="font-mono text-[12px] font-semibold text-[#212121]/70 mt-1">
                  WINDWINGS DESIGN LAB
                </p>
              </div>

              <div className="text-[11px] font-mono font-bold text-[#212121] border-t border-black/15 pt-3">
                10+ YEARS VISUAL & STAGE DIRECTION
              </div>
            </div>

            <div className="bg-[#F4F4F4] rounded-[20px] p-5 border border-black/[0.07] space-y-2.5 text-[13.5px]">
              <div className="flex items-center gap-2 text-[#212121] font-bold">
                <UserCheck className="w-4 h-4 text-[#7CB518]" />
                <span>核心经历与身份</span>
              </div>
              <ul className="space-y-1.5 text-[#555555]">
                <li>• 北京风翮文化传媒有限公司 主理人</li>
                <li>• 大型演唱会与舞台现场视觉导演</li>
                <li>• 10 年商业视觉 / DOTA2 TI & CS:GO Major 主视觉</li>
                <li>• 「个人风人院」设计师一人公司体系发起人</li>
              </ul>
            </div>
          </div>

          {/* Right 8 cols: 230-word Bio & Career Track */}
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-[#F4F4F4] rounded-[20px] p-7 sm:p-10 border border-black/[0.07] space-y-5">
              <span className="inline-block px-3 py-1 rounded-full bg-[#C3DBFF] text-[#0A0D27] font-mono text-[11px] font-bold">
                FOUNDER STATEMENT // 个人自述
              </span>

              <h2 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.03em] text-[#212121]">
                我是季鹏，也叫风翮。
              </h2>

              <div className="space-y-4 text-[16.5px] sm:text-[18px] text-[#212121]/85 leading-[1.8]">
                {ABOUT_COPY.paragraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </div>

            {/* 4-Stage Career Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ABOUT_COPY.timeline.map((step, idx) => {
                const pills = [
                  'bg-[#C3DBFF] text-[#0A0D27]',
                  'bg-[#D1F48C] text-[#273416]',
                  'bg-[#FFB8FC] text-[#9A0103]',
                  'bg-[#FFFA64] text-[#441F16]',
                ];
                return (
                  <div
                    key={idx}
                    className="bg-[#F4F4F4] hover:bg-white rounded-[20px] p-6 border border-black/[0.07] transition-all space-y-2.5"
                  >
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                        pills[idx % pills.length]
                      }`}
                    >
                      {step.period}
                    </span>
                    <h3 className="text-[19px] font-bold text-[#212121]">
                      {step.org}
                    </h3>
                    <p className="text-[13.5px] font-semibold text-[#212121]/80">
                      {step.role}
                    </p>
                    <p className="text-[13.5px] text-[#555555] leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Conversion Bridge */}
            <div className="rounded-[20px] p-6 sm:p-8 bg-[#D1F48C]/50 border border-black/10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h3 className="text-[22px] font-bold text-[#212121]">
                  准备好和我一起搭建你的「一人公司」了吗？
                </h3>
                <p className="text-[14px] text-[#212121]/75 leading-relaxed">
                  从 199 元解锁 3 款自研基础工具与每日热点选题，到 998 元/年全课通订阅，再到 3999 元/年每日专属打卡陪跑与新品分销合伙。
                </p>
              </div>

              <div className="flex flex-col gap-2.5 shrink-0">
                <a href="#/solo-company" className="ploy-btn-primary">
                  <span>查看 199 / 998 / 3999 会员方案</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <div className="flex items-center justify-center gap-4 text-[12px] font-mono text-[#212121]/75">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    {ABOUT_COPY.contact.email}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" />
                    {ABOUT_COPY.contact.wechat}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
