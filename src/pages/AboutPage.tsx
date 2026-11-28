import React from 'react';
import { SiteContent } from '../content/siteCmsData';
import { ArrowRight, Mail, MessageSquare } from 'lucide-react';
import { Orb } from '../components/Orb';

export const AboutPage: React.FC<{ site: SiteContent }> = ({ site }) => {
  const a = site.about;
  const pills = ['bg-[#C3DBFF] text-[#0A0D27]', 'bg-[#D1F48C] text-[#273416]', 'bg-[#FFB8FC] text-[#9A0103]', 'bg-[#FFFA64] text-[#441F16]'];
  return (
    <div className="pt-[120px] sm:pt-[140px] pb-10 px-4 sm:px-6 space-y-12">
      <section className="max-w-4xl mx-auto text-center space-y-4">
        <span className="inline-block px-4 py-1.5 rounded-full bg-white border border-black/10 text-[12px] font-bold shadow-sm">{a.eyebrow}</span>
        <h1 className="ploy-display-hero text-[34px] sm:text-[56px] sm:whitespace-nowrap">{a.title}</h1>
        <p className="text-[16px] sm:text-[18px] text-[#64646b]">{a.subtitle}</p>
      </section>

      <section className="max-w-[1240px] mx-auto ploy-section-island p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-4">
          <div className="relative rounded-[22px] bg-[#FFFA64] p-6 aspect-[4/4.4] flex flex-col justify-end overflow-hidden">
            <Orb color="blue" size={64} className="absolute top-6 right-6" />
            <Orb color="pink" size={32} className="absolute top-24 right-24" delay={1} />
            <p className="text-[12px] font-bold text-[#441F16]">{a.role}</p>
            <h2 className="text-[34px] font-black tracking-[-0.03em]">{a.name}</h2>
          </div>
          <ul className="rounded-[20px] bg-[#F4F4F4] p-5 space-y-2 text-[14px]">
            {a.highlights.map((h, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-[#7CB518] font-black">·</span>
                {h}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-[20px] bg-[#F4F4F4] p-7 sm:p-10 space-y-4">
            <h2 className="text-[26px] sm:text-[32px] font-black tracking-[-0.03em]">{a.statementTitle}</h2>
            <div className="space-y-3.5 text-[16px] sm:text-[17px] leading-[1.85] text-[#18181b]/85">
              {a.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {a.timeline.map((t, i) => (
              <div key={i} className="rounded-[20px] border border-black/[0.08] bg-white p-6 space-y-2 transition-transform hover:-translate-y-1">
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${pills[i % 4]}`}>{t.period}</span>
                <h3 className="text-[18px] font-black">{t.org}</h3>
                <p className="text-[13.5px] font-bold text-[#18181b]/75">{t.role}</p>
                <p className="text-[13.5px] text-[#64646b]">{t.desc}</p>
              </div>
            ))}
          </div>
          <div className="rounded-[20px] bg-[#D1F48C]/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-4 text-[13px] font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-4 h-4" />
                {site.footer.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4" />
                {site.footer.wechat}
              </span>
            </div>
            <a href="#/pricing" className="ploy-btn-primary shrink-0">
              查看会员方案
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
