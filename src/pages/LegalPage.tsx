import React from 'react';
import { SiteCmsDatabase } from '../content/siteCmsData';
import { ShieldCheck } from 'lucide-react';

interface LegalPageProps {
  cms: SiteCmsDatabase;
  docKey: 'terms' | 'privacy' | 'refund';
}

const TABS: { key: 'terms' | 'privacy' | 'refund'; label: string; href: string }[] = [
  { key: 'refund', label: '防白嫖与退款规则', href: '#/refund' },
  { key: 'terms', label: '用户服务协议', href: '#/terms' },
  { key: 'privacy', label: '隐私政策', href: '#/privacy' },
];

export const LegalPage: React.FC<LegalPageProps> = ({ cms, docKey }) => {
  const doc = cms.legalDocs[docKey] || cms.legalDocs.refund;

  return (
    <div className="pt-[120px] sm:pt-[140px] pb-16 px-4 sm:px-6">
      <div className="max-w-[900px] mx-auto space-y-6">
        <div className="flex flex-wrap justify-center gap-2">
          {TABS.map((t) => (
            <a
              key={t.key}
              href={t.href}
              className={`px-4 py-2 rounded-full text-[13.5px] font-bold transition-colors ${
                docKey === t.key ? 'bg-[#18181b] text-white' : 'bg-white border border-black/10 text-[#64646b] hover:text-[#18181b]'
              }`}
            >
              {t.label}
            </a>
          ))}
        </div>

        <article className="ploy-section-island p-6 sm:p-12 space-y-8">
          <div className="border-b border-black/[0.08] pb-6 space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFA64] text-[#441F16] text-[12px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              生效日期：{doc.updatedAt}
            </span>
            <h1 className="text-[28px] sm:text-[38px] font-black tracking-[-0.03em]">{doc.title}</h1>
          </div>

          <div className="space-y-6">
            {doc.sections.map((s, idx) => (
              <section key={idx} className="space-y-2">
                <h2 className="text-[18px] sm:text-[20px] font-black text-[#18181b]">{s.heading}</h2>
                <p className="text-[15px] leading-[1.85] text-[#4a4a52] whitespace-pre-line">{s.body}</p>
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
};
