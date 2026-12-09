import React from 'react';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import { Button } from '../ui/DesignSystem';
import { useLanguage } from '../../i18n/LanguageContext';

interface CPCBComplianceSectionProps {
  onOpenBuyerGuidelines: () => void;
  onOpenSellerGuidelines: () => void;
  onOpenDisclaimer: () => void;
}

const CPCB_FRAMEWORKS = [
  {
    stream: 'Plastic Waste',
    regulation: 'Plastic Waste Management (PWM) Rules, 2016 & Amendments',
    scope: 'Categories I, II, III & IV (Rigid, Flexible, MLP, Compostable)',
  },
  {
    stream: 'E-Waste',
    regulation: 'E-Waste (Management) Rules, 2022',
    scope: 'Registered recyclers & PIBOs across notified electrical/electronic codes',
  },
  {
    stream: 'Battery Waste',
    regulation: 'Battery Waste Management Rules, 2022',
    scope: 'Portable, Automotive, Industrial & EV battery EPR obligations',
  },
  {
    stream: 'Waste Tyre',
    regulation: 'Hazardous & Other Wastes (Management) Amendment Rules, 2022',
    scope: 'Authorized waste tyre recyclers, producers & importers',
  },
  {
    stream: 'Used Oil',
    regulation: 'Hazardous & Other Wastes (Second Amendment) Rules, 2023',
    scope: 'Registered re-refiners, processors & bulk oil producers/importers',
  },
] as const;

export const CPCBComplianceSection: React.FC<CPCBComplianceSectionProps> = ({
  onOpenBuyerGuidelines,
  onOpenSellerGuidelines,
  onOpenDisclaimer,
}) => {
  const { t } = useLanguage();

  const compliancePillars = [
    { index: '01.', title: t('cpcb.p1Title'), description: t('cpcb.p1Desc') },
    { index: '02.', title: t('cpcb.p2Title'), description: t('cpcb.p2Desc') },
    { index: '03.', title: t('cpcb.p3Title'), description: t('cpcb.p3Desc') },
    { index: '04.', title: t('cpcb.p4Title'), description: t('cpcb.p4Desc') },
  ];

  return (
    <section
      id="cpcb-compliance-status"
      aria-labelledby="cpcb-compliance-heading"
      className="bg-white border-t border-[#E2E8F0] scroll-mt-24"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 sm:pb-6 border-b border-[#E2E8F0]">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#15803D]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t('cpcb.badge')}</span>
              <span aria-hidden="true" className="text-[#94A3B8]">
                ·
              </span>
              <span className="font-mono text-[#0A172A] tabular-nums">FY 2025–26</span>
            </div>
            <h2
              id="cpcb-compliance-heading"
              className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#0A172A] mt-1.5 text-balance"
            >
              {t('cpcb.title')}
            </h2>
            <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
              {t('cpcb.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
            <Button variant="secondary" size="sm" onClick={onOpenBuyerGuidelines} className="w-full sm:w-auto">
              {t('cpcb.buyerGuidelines')}
            </Button>
            <Button variant="secondary" size="sm" onClick={onOpenSellerGuidelines} className="w-full sm:w-auto">
              {t('cpcb.sellerGuidelines')}
            </Button>
          </div>
        </div>

        {/* Single-Elevation Two-Column Institutional Compliance Grid */}
        <div className="mt-6 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden shadow-[0_1px_2px_0_rgba(16,35,63,0.04)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
            {/* Left Column: 4 Numbered Compliance Standards */}
            <div className="lg:col-span-7 p-4 sm:p-6 lg:p-8">
              <div className="text-xs font-semibold text-[#64748B] pb-4 border-b border-[#F1F5F9]">
                {t('cpcb.standardsHeading')}
              </div>
              <ol className="divide-y divide-[#F1F5F9]">
                {compliancePillars.map((pillar) => (
                  <li key={pillar.index} className="py-4 first:pt-4 last:pb-0">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-xs font-semibold text-[#16A36A] tabular-nums shrink-0">
                        {pillar.index}
                      </span>
                      <div>
                        <h3 className="font-display text-sm sm:text-base font-semibold text-[#0A172A]">
                          {pillar.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#475569] mt-1 leading-relaxed">
                          {pillar.description}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Right Column: Supported CPCB EPR Regulatory Frameworks */}
            <div className="lg:col-span-5 bg-[#F8FAFC] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
                  <h3 className="font-display text-sm font-semibold text-[#0A172A]">
                    {t('cpcb.frameworksHeading')}
                  </h3>
                  <span className="font-mono text-xs font-semibold text-[#15803D] tabular-nums shrink-0">
                    {t('cpcb.streamsCount')}
                  </span>
                </div>

                <ul className="divide-y divide-[#E2E8F0]">
                  {CPCB_FRAMEWORKS.map((item) => (
                    <li key={item.stream} className="py-3.5 first:pt-4">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-sm font-semibold text-[#0A172A]">{item.stream}</span>
                        <span className="text-xs font-semibold text-[#15803D] shrink-0">
                          {t('cpcb.aligned')}
                        </span>
                      </div>
                      <div className="text-xs text-[#334155] mt-0.5">{item.regulation}</div>
                      <div className="text-[11px] text-[#64748B] mt-0.5">{item.scope}</div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs text-[#475569]">
                <span>{t('cpcb.operatedBy')}</span>
                <button
                  type="button"
                  onClick={onOpenDisclaimer}
                  className="font-semibold text-[#0A172A] hover:text-[#16A36A] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('cpcb.regulatoryDisclaimer')}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
