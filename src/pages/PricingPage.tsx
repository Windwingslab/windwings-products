import React, { useEffect, useState } from 'react';
import { SiteCmsDatabase } from '../content/siteCmsData';
import { MembershipSection } from '../components/MembershipSection';
import { MemberUser, track } from '../services/store';
import { getHashQuery } from '../services/route';
import { ChevronDown } from 'lucide-react';

export const PricingPage: React.FC<{
  cms: SiteCmsDatabase;
  session: MemberUser | null;
  onAuthRefresh?: () => Promise<void>;
}> = ({ cms, session, onAuthRefresh }) => {
  const page = cms.site.pages.pricing;
  const [open, setOpen] = useState<number | null>(null);
  const autoPlan = getHashQuery().get('plan');

  useEffect(() => {
    track('view_pricing', '/pricing');
  }, []);

  return (
    <div className="pt-[120px] sm:pt-[140px] pb-10 space-y-12">
      <section className="px-4 sm:px-6 max-w-4xl mx-auto text-center space-y-4">
        <span className="inline-block px-4 py-1.5 rounded-full bg-white border border-black/10 text-[12px] font-bold shadow-sm">{page.eyebrow}</span>
        <h1 className="ploy-display-hero text-[34px] sm:text-[56px] sm:whitespace-nowrap">{page.title}</h1>
        <p className="text-[16px] sm:text-[18px] text-[#64646b]">{page.subtitle}</p>
      </section>

      <MembershipSection
        tiers={cms.membershipTiers}
        session={session}
        wechat={cms.site.footer.wechat}
        paymentConfig={cms.paymentConfig}
        comparison={page.comparison}
        autoPlanId={autoPlan}
        onAuthRefresh={onAuthRefresh}
      />

      <section className="px-4 sm:px-6">
        <div className="max-w-[1000px] mx-auto ploy-section-island px-6 py-8 sm:px-10">
          <h2 className="ploy-section-title text-[24px] sm:text-[30px] mb-4">价格问题</h2>
          <div className="divide-y divide-black/[0.08]">
            {page.faq.map((f, i) => (
              <div key={i}>
                <button type="button" onClick={() => setOpen(open === i ? null : i)} className="w-full py-4 flex justify-between items-center text-left gap-4">
                  <span className="text-[16px] font-bold">{f.q}</span>
                  <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${open === i ? 'rotate-180' : ''}`} />
                </button>
                {open === i && <p className="pb-4 text-[14.5px] text-[#64646b] leading-relaxed">{f.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
