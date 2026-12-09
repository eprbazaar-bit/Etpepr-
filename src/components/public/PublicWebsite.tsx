import React, { useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Lock,
  Mail,
  MapPin,
  Menu,
  Minus,
  Phone,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  X,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { Button, EmptyState, EprRateTickerBar, ErrorAlertBanner, formatINR, LogoMark, StatusBadge } from '../ui/DesignSystem';
import { LanguageSelector } from '../ui/LanguageSelector';
import { PWAInstallButton } from '../ui/PWAInstall';
import { AudioExplainerPlayer } from './AudioExplainerPlayer';
import { CPCBComplianceSection } from './CPCBComplianceSection';
import { MarketOverview } from './MarketOverview';
import { LiveSellerOffersSection } from './LiveSellerOffersSection';
import { OfferDetailPage } from './OfferDetailPage';
import { FloatingBuySellBar } from './FloatingBuySellBar';
import { formatTime, PublicPage } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  CHATGPT_BRAND_URL,
  CORE_EPR_FAQS,
  LINKEDIN_COMPANY_URL,
  PAN_INDIA_INDUSTRIAL_REGIONS,
  YOUTUBE_CHANNEL_URL,
} from '../../../shared/geoOptimization';

export const PublicWebsite: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const {
    role,
    authUser,
    connectionError,
    permissionError,
    publicPage,
    activeCustomSlug,
    selectedCategoryId,
    categories,
    subcategories,
    marketRates,
    publishedRates,
    transactions,
    publicListings,
    publicSellerOffers,
    seoPages,
    audioExplainers,
    navigatePublic,
    navigateToOffer,
    returnToPortalDashboard,
    signInGoogleForRole,
    addToast,
  } = useMarketplace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroCardTab, setHeroCardTab] = useState<'rates' | 'auth'>('rates');
  const [heroAuthMode, setHeroAuthMode] = useState<'login' | 'signup'>('login');
  const [heroAuthRole, setHeroAuthRole] = useState<'buyer' | 'seller'>('buyer');
  const [heroAuthLoading, setHeroAuthLoading] = useState(false);
  const [heroAuthError, setHeroAuthError] = useState('');
  const [marketSearch, setMarketSearch] = useState('');
  const [marketCategoryFilter, setMarketCategoryFilter] = useState('ALL');
  const [marketFyFilter, setMarketFyFilter] = useState('ALL');
  const [rateBoardCategory, setRateBoardCategory] = useState('ALL');
  const [rateBoardFy, setRateBoardFy] = useState('FY 2025-26');
  const [contactForm, setContactForm] = useState({ name: '', company: '', email: '', role: 'Buyer', message: '' });
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const handleHeroGoogleAuth = async (target: 'buyer' | 'seller') => {
    setHeroAuthError('');
    setHeroAuthLoading(true);
    try {
      await signInGoogleForRole(target);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setHeroAuthError(msg);
      addToast({ type: 'error', title: 'Authentication Failed', description: msg });
    } finally {
      setHeroAuthLoading(false);
    }
  };

  const { t } = useLanguage();

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId) || categories[0];
  const selectedCatSubcategories = subcategories.filter((s) => s.categoryId === selectedCategory?.id);

  const navItems: { label: string; page: PublicPage }[] = [
    { label: t('nav.marketplace'), page: 'marketplace' },
    { label: t('nav.marketRates'), page: 'market-rates' },
    { label: t('nav.howItWorks'), page: 'how-it-works' },
    { label: t('nav.aboutUs'), page: 'about' },
    { label: t('nav.contact'), page: 'contact' },
  ];

  const filteredListings = publicListings.filter((l) => {
    if (marketCategoryFilter !== 'ALL' && l.categoryId !== marketCategoryFilter) return false;
    if (marketFyFilter !== 'ALL' && l.financialYear !== marketFyFilter) return false;
    if (
      marketSearch.trim() &&
      !l.categoryName.toLowerCase().includes(marketSearch.toLowerCase()) &&
      !l.subcategory.toLowerCase().includes(marketSearch.toLowerCase()) &&
      !l.id.toLowerCase().includes(marketSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const approvedRates = publishedRates
    .filter((r) => r.published)
    .sort((a, b) => a.categoryName.localeCompare(b.categoryName));

  const filteredRates = approvedRates.filter((r) => {
    if (rateBoardCategory !== 'ALL' && r.categoryId !== rateBoardCategory) return false;
    if (rateBoardFy !== 'ALL' && r.financialYear !== rateBoardFy) return false;
    return true;
  });

  const legalDocs: Record<string, { title: string; updated: string; sections: { heading: string; body: string }[] }> = {
    terms: {
      title: 'Terms and Conditions',
      updated: 'November 2026',
      sections: [
        {
          heading: '1. Platform Role & Scope',
          body: 'ETP – EPR Bazaar (operated by NYANVI ECOCLEAN PRIVATE LIMITED, CIN: U38220WB2024PTC274770) functions strictly as a private B2B managed marketplace facilitating discovery, rate matching, and structured commercial negotiations between registered EPR credit buyers and sellers in India. ETP – EPR Bazaar is not a government portal, statutory exchange, or regulatory authority.',
        },
        {
          heading: '2. Managed Intermediary & Confidentiality',
          body: 'All commercial negotiations, counteroffers, and order confirmations are coordinated independently by authorized ETP – EPR Bazaar facilitators. Buyers and sellers do not negotiate directly and do not receive counterparty private contact information prior to formal transaction documentation.',
        },
        {
          heading: '3. Verification & Commercial Responsibility',
          body: 'Participants must submit accurate corporate, GST, and EPR registration documentation. Final legal terms are subject to formal review by corporate legal counsel.',
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      updated: 'November 2026',
      sections: [
        {
          heading: '1. Information Collected',
          body: 'Nyanvi Ecoclean Private Limited collects corporate identity, GSTIN, CIN, EPR registration numbers, authorized representative emails (via Google Sign-In for Buyers and Sellers), mobile numbers, and transaction documentation stored securely with encrypted document storage and strict access controls.',
        },
        {
          heading: '2. Counterparty Anonymity',
          body: 'Buyer requirements and seller listings displayed in matching opportunities omit counterparty company names, emails, and phone numbers. Only authorized ETP – EPR Bazaar facilitators and administrators access full party profiles to coordinate negotiations.',
        },
      ],
    },
    refund: {
      title: 'Refund and Cancellation Policy',
      updated: 'November 2026',
      sections: [
        {
          heading: '1. Requirement & Listing Withdrawal',
          body: 'Buyers may withdraw unmatched requirements and Sellers may pause or withdraw unallocated listings at any time prior to formal offer acceptance.',
        },
        {
          heading: '2. Confirmed Orders & Settlement Coordination',
          body: 'Once both parties confirm an agreed rate through an ETP facilitator and an Order ID is generated, cancellations are governed by the executed commercial order sheet and advance payment terms.',
        },
      ],
    },
    disclaimer: {
      title: 'Platform Disclaimer',
      updated: 'November 2026',
      sections: [
        {
          heading: '1. Private Commercial Marketplace',
          body: 'ETP – EPR Bazaar is an independent private technology platform operated by NYANVI ECOCLEAN PRIVATE LIMITED. It does not claim affiliation with, endorsement by, or recommendation from the Central Pollution Control Board (CPCB) or any State Pollution Control Board.',
        },
        {
          heading: '2. Indicative vs. Actual Traded Rates',
          body: 'Seller asking rates and indicative market midpoints displayed on the Rate Board represent active participant listings and should not be construed as official regulatory benchmarks. Only completed orders are recorded as Actual Last Traded Rates.',
        },
      ],
    },
    'buyer-guidelines': {
      title: 'Buyer Guidelines',
      updated: 'November 2026',
      sections: [
        {
          heading: '1. Submitting Valid Requirements',
          body: 'Sign in using your corporate Google account, complete company verification (mandatory mobile number, GSTIN, and EPR registration), and submit your EPR category, financial year, required quantity, and maximum buying rate.',
        },
        {
          heading: '2. Responding to Facilitated Offers',
          body: 'When ETP Matching Engine identifies compatible seller inventory, an authorized facilitator shares an offer. You may accept, decline, or submit a counteroffer with a revised target rate.',
        },
      ],
    },
    'seller-guidelines': {
      title: 'Seller Guidelines',
      updated: 'November 2026',
      sections: [
        {
          heading: '1. Listing Certified Inventory',
          body: 'Recyclers and processors sign in with Google, upload valid facility and EPR registration details, and create listings specifying category, subcategory, financial year, available quantity, and expected selling rate.',
        },
        {
          heading: '2. Approval & Managed Negotiation',
          body: 'New listings undergo administrative verification before entering the active marketplace. Direct contact or off-platform solicitation of matched buyers violates marketplace terms.',
        },
      ],
    },
    grievance: {
      title: 'Grievance Redressal',
      updated: 'November 2026',
      sections: [
        {
          heading: '1. Grievance Officer Contact',
          body: 'For complaints regarding order coordination, payment reconciliation, or verification delays, contact NYANVI ECOCLEAN PRIVATE LIMITED at info@eprbazaar.com or +91 7439103014 (Monday–Friday, 10:00 AM to 6:00 PM IST).',
        },
        {
          heading: '2. Registered Office',
          body: '4th Floor, Saket Building, 44, Park St, Mullick Bazar, Park Street Area, Kolkata, West Bengal 700016, India.',
        },
      ],
    },
  };

  const getPublishedRateForCategory = (catId: string) =>
    approvedRates.find((r) => r.categoryId === catId && r.financialYear === 'FY 2025-26') ||
    approvedRates.find((r) => r.categoryId === catId);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB]">
      {/* Admin-Published EPR Rate Ticker (scrolls naturally on mobile so sticky chrome stays compact) */}
      <EprRateTickerBar
        rates={publishedRates}
        onRateClick={(rate) => navigatePublic('category-details', rate.categoryId)}
      />

      {/* Sticky 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3 lg:gap-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <LogoMark onClick={() => navigatePublic('home')} />
            <span className="h-6 w-px bg-[#E2E8F0] shrink-0" aria-hidden="true" />
            <LanguageSelector />
          </div>

          <nav className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-medium text-[#475569]">
            {navItems.map((item) => (
              <button
                key={item.page}
                type="button"
                onClick={() => navigatePublic(item.page)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  publicPage === item.page
                    ? 'text-[#0A172A] border-[#10233F] font-semibold'
                    : 'border-transparent hover:text-[#0A172A]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <a
              href="https://eprbazaar.com"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#16A36A] bg-[#F0FDF4] text-[#15803D] hover:bg-[#16A36A] hover:text-white font-semibold text-xs tracking-wide transition-colors"
            >
              <span>EPRBAZAAR.COM</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <PWAInstallButton variant="header" className="hidden sm:inline-flex" />
            {role !== 'public' ? (
              <Button variant="primary" size="md" onClick={returnToPortalDashboard} className="hidden sm:inline-flex">
                {t('nav.myDashboard')}
              </Button>
            ) : (
              <Button variant="primary" size="md" onClick={() => navigatePublic('login')} className="hidden sm:inline-flex">
                {t('nav.loginRegister')}
              </Button>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-[#E2E8F0] text-[#0A172A] active:bg-[#F1F5F9] cursor-pointer"
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-3 space-y-1 max-h-[calc(100dvh-3.75rem)] overflow-y-auto overscroll-contain shadow-lg">
            {navItems.map((item) => (
              <button
                key={item.page}
                type="button"
                onClick={() => {
                  navigatePublic(item.page);
                  setMobileMenuOpen(false);
                }}
                className={`w-full min-h-[44px] flex items-center justify-between text-left px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer ${
                  publicPage === item.page
                    ? 'bg-[#F4F7FB] text-[#0A172A] font-semibold'
                    : 'font-medium text-[#334155] hover:bg-[#F8FAFC]'
                }`}
              >
                <span>{item.label}</span>
                <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
              </button>
            ))}
            <div className="pt-3 mt-2 border-t border-[#E2E8F0] space-y-2.5 pb-1">
              <a
                href="https://eprbazaar.com"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#16A36A] bg-[#F0FDF4] text-[#15803D] hover:bg-[#16A36A] hover:text-white font-semibold text-sm tracking-wide transition-colors"
              >
                <span>EPRBAZAAR.COM</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>
              <PWAInstallButton variant="mobile-menu" />
              {role !== 'public' ? (
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => {
                    returnToPortalDashboard();
                    setMobileMenuOpen(false);
                  }}
                >
                  {t('nav.myDashboard')}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => {
                    navigatePublic('login');
                    setMobileMenuOpen(false);
                  }}
                >
                  {t('nav.loginRegister')}
                </Button>
              )}
            </div>
          </div>
        )}
      </header>

      {(connectionError || permissionError) && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <ErrorAlertBanner
            title={connectionError ? 'Service Connection Notice' : 'Data Retrieval Notice'}
            message={connectionError || permissionError || ''}
          />
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {children ? (
          children
        ) : publicPage === 'home' ? (
          <>
            {/* Hero Section */}
            <section className="bg-white border-b border-[#E2E8F0]">
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
                  <div className="lg:col-span-6 flex flex-col justify-center">
                    <div className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.08em] text-[#16A36A] mb-2.5 sm:mb-3">
                      {t('hero.eyebrow')}
                    </div>
                    <h1 className="font-display text-[28px] sm:text-4xl lg:text-[44px] font-bold text-[#0A172A] leading-[1.12] tracking-[-0.02em] text-balance">
                      {t('hero.title')}
                    </h1>
                    <p className="mt-3.5 sm:mt-4 text-sm sm:text-base text-[#475569] leading-relaxed max-w-xl">
                      {t('hero.subtitle')}
                    </p>

                    <div className="mt-6 sm:mt-7 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
                      <Button variant="primary" onClick={() => navigatePublic('buy-credits')} className="w-full sm:w-auto">
                        {t('hero.buyCta')}
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                      <Button variant="emerald" onClick={() => navigatePublic('sell-credits')} className="w-full sm:w-auto">
                        {t('hero.sellCta')}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => navigatePublic('marketplace')}
                        className="col-span-2 sm:col-span-1 w-full sm:w-auto"
                      >
                        {t('hero.exploreCta')}
                      </Button>
                    </div>

                    <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-[#E2E8F0] grid grid-cols-3 gap-3 sm:gap-4 max-w-lg">
                      <div>
                        <div className="font-mono text-sm sm:text-lg font-bold text-[#0A172A] tabular-nums">
                          {categories.length} {t('hero.statCategories')}
                        </div>
                        <div className="text-[11px] sm:text-xs text-[#64748B] leading-snug mt-0.5">{t('hero.statCategoriesDesc')}</div>
                      </div>
                      <div>
                        <div className="font-mono text-sm sm:text-lg font-bold text-[#16A36A] tabular-nums">{t('hero.statManaged')}</div>
                        <div className="text-[11px] sm:text-xs text-[#64748B] leading-snug mt-0.5">{t('hero.statManagedDesc')}</div>
                      </div>
                      <div>
                        <div className="font-mono text-sm sm:text-lg font-bold text-[#0A172A] tabular-nums">{t('hero.statZeroDirect')}</div>
                        <div className="text-[11px] sm:text-xs text-[#64748B] leading-snug mt-0.5">{t('hero.statZeroDirectDesc')}</div>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#F1F5F9] flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#334155]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#15803D]">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        {t('hero.cpcbAligned')}
                      </span>
                      <span aria-hidden="true" className="text-[#CBD5E1] hidden sm:inline">
                        ·
                      </span>
                      <a
                        href="#cpcb-compliance-status"
                        className="font-semibold text-[#0A172A] hover:text-[#16A36A] underline underline-offset-2 transition-colors whitespace-nowrap"
                      >
                        {t('hero.viewFramework')}
                      </a>
                    </div>
                  </div>

                  {/* Official Published EPR Reference Rates Snapshot + Quick Login / Sign Up */}
                  <div className="lg:col-span-6">
                    <div className="h-full bg-[#0A172A] text-white rounded-xl sm:rounded-lg border border-[#1E3A8A]/40 p-4 sm:p-6 flex flex-col justify-between shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 sm:pb-4 border-b border-white/10">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#94A3B8]">
                            {heroCardTab === 'rates' ? t('hero.officialDesk') : t('hero.portalAccess')}
                          </div>
                          <div className="text-sm font-semibold text-white mt-0.5">
                            {heroCardTab === 'rates'
                              ? t('hero.publishedRatesHeading')
                              : role !== 'public'
                              ? t('hero.activeSession')
                              : heroAuthMode === 'login'
                              ? t('hero.buyerSellerLogin')
                              : t('hero.createAccount')}
                          </div>
                        </div>

                        <div
                          className="inline-flex items-center rounded-lg bg-white/5 border border-white/10 p-1 text-xs"
                          role="tablist"
                          aria-label="Desk Schedule or Account Access"
                        >
                          <button
                            type="button"
                            role="tab"
                            aria-selected={heroCardTab === 'rates'}
                            onClick={() => setHeroCardTab('rates')}
                            className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                              heroCardTab === 'rates'
                                ? 'bg-white text-[#0A172A] font-semibold shadow-sm'
                                : 'text-[#CBD5E1] hover:text-white'
                            }`}
                          >
                            {t('hero.publishedRates')}
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={heroCardTab === 'auth'}
                            onClick={() => {
                              setHeroAuthError('');
                              setHeroCardTab('auth');
                            }}
                            className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                              heroCardTab === 'auth'
                                ? 'bg-[#16A36A] text-white font-semibold shadow-sm'
                                : 'text-[#4ADE80] hover:text-white'
                            }`}
                          >
                            {role !== 'public' ? t('nav.myDashboard') : t('hero.loginSignUp')}
                          </button>
                        </div>
                      </div>

                      {heroCardTab === 'rates' ? (
                        <>
                          {approvedRates.length === 0 ? (
                            <div className="my-8 sm:my-10 text-center space-y-2">
                              <div className="text-sm font-semibold text-white">{t('hero.noRatesYet')}</div>
                              <p className="text-xs text-[#94A3B8] max-w-sm mx-auto">
                                {t('hero.noRatesDesc')}
                              </p>
                            </div>
                          ) : (
                            <>
                              {/* Mobile Compact Touch List */}
                              <div className="sm:hidden my-2 divide-y divide-white/10">
                                {approvedRates.slice(0, 6).map((rate) => {
                                  const TrendIcon =
                                    rate.trend === 'Up'
                                      ? ArrowUpRight
                                      : rate.trend === 'Down'
                                      ? ArrowDownRight
                                      : Minus;
                                  const trendColor =
                                    rate.trend === 'Up'
                                      ? 'text-[#4ADE80]'
                                      : rate.trend === 'Down'
                                      ? 'text-[#FDA4AF]'
                                      : 'text-[#CBD5E1]';
                                  return (
                                    <button
                                      key={rate.id}
                                      type="button"
                                      onClick={() => navigatePublic('category-details', rate.categoryId)}
                                      className="w-full py-3 flex items-center justify-between gap-3 text-left active:bg-white/5 transition-colors cursor-pointer"
                                    >
                                      <div className="min-w-0">
                                        <div className="text-sm font-medium text-white truncate">{rate.categoryName}</div>
                                        <div className="text-[11px] font-mono text-[#94A3B8] mt-0.5">{rate.financialYear}</div>
                                      </div>
                                      <div className="text-right shrink-0">
                                        <div className="font-mono text-sm font-semibold text-[#4ADE80] tabular-nums">
                                          {formatINR(rate.rate)}/{rate.unit}
                                        </div>
                                        <div className={`inline-flex items-center justify-end gap-0.5 text-[11px] ${trendColor}`}>
                                          <TrendIcon className="w-3 h-3" />
                                          <span>{rate.trend || 'Stable'}</span>
                                        </div>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Tablet & Desktop Table */}
                              <div className="hidden sm:block my-4 overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                  <thead>
                                    <tr className="text-[10px] uppercase tracking-[0.06em] text-[#94A3B8] border-b border-white/10">
                                      <th className="py-2 pr-2 font-semibold">{t('hero.colCategory')}</th>
                                      <th className="py-2 px-2 font-semibold">{t('hero.colFy')}</th>
                                      <th className="py-2 px-2 font-semibold text-right">{t('hero.colPublishedRate')}</th>
                                      <th className="py-2 pl-2 font-semibold text-right">{t('hero.colTrend')}</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-white/10 text-xs font-mono tabular-nums">
                                    {approvedRates.slice(0, 6).map((rate) => {
                                      const TrendIcon =
                                        rate.trend === 'Up'
                                          ? ArrowUpRight
                                          : rate.trend === 'Down'
                                          ? ArrowDownRight
                                          : Minus;
                                      const trendColor =
                                        rate.trend === 'Up'
                                          ? 'text-[#4ADE80]'
                                          : rate.trend === 'Down'
                                          ? 'text-[#FDA4AF]'
                                          : 'text-[#CBD5E1]';
                                      return (
                                        <tr
                                          key={rate.id}
                                          onClick={() => navigatePublic('category-details', rate.categoryId)}
                                          className="hover:bg-white/5 cursor-pointer transition-colors"
                                        >
                                          <td className="py-2.5 pr-2 font-sans font-medium text-white">{rate.categoryName}</td>
                                          <td className="py-2.5 px-2 text-[#CBD5E1]">{rate.financialYear}</td>
                                          <td className="py-2.5 px-2 text-right font-semibold text-[#4ADE80]">
                                            {formatINR(rate.rate)}/{rate.unit}
                                          </td>
                                          <td className={`py-2.5 pl-2 text-right ${trendColor}`}>
                                            <span className="inline-flex items-center justify-end gap-1 font-sans text-[11px]">
                                              <TrendIcon className="w-3.5 h-3.5" />
                                              {rate.trend || 'Stable'}
                                            </span>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </>
                          )}

                          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                            <span>{t('hero.ratesFooterNote')}</span>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setHeroCardTab('auth')}
                                className="text-white hover:text-[#4ADE80] font-medium inline-flex items-center gap-1 py-1 cursor-pointer transition-colors"
                              >
                                {role !== 'public' ? t('hero.openDashboard') : t('hero.loginSignUp')}
                              </button>
                              <span aria-hidden="true" className="text-white/20">|</span>
                              <button
                                type="button"
                                onClick={() => navigatePublic('market-rates')}
                                className="text-[#4ADE80] hover:underline font-medium inline-flex items-center gap-1 py-1 cursor-pointer"
                              >
                                {t('hero.openRateBoard')} <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          {role !== 'public' ? (
                            <div className="my-6 space-y-4">
                              <div className="rounded-lg bg-white/5 border border-white/10 p-4 space-y-2">
                                <div className="text-xs uppercase tracking-wider text-[#4ADE80] font-semibold">
                                  {t('hero.activeSession')} · {role.toUpperCase()}
                                </div>
                                <div className="text-sm font-semibold text-white">
                                  {authUser?.displayName || authUser?.email || 'Verified Trading Account'}
                                </div>
                                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                                  {t('hero.signedInDesc')}
                                </p>
                              </div>
                              <Button
                                variant="emerald"
                                className="w-full"
                                onClick={returnToPortalDashboard}
                              >
                                {t('hero.openMyDashboard')}
                                <ArrowRight className="w-4 h-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="my-4 space-y-4">
                              {/* Login vs Sign Up Switcher */}
                              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-white/5 border border-white/10">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setHeroAuthMode('login');
                                    setHeroAuthError('');
                                  }}
                                  className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                    heroAuthMode === 'login'
                                      ? 'bg-white text-[#0A172A] shadow-sm'
                                      : 'text-[#CBD5E1] hover:text-white'
                                  }`}
                                >
                                  {t('hero.login')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setHeroAuthMode('signup');
                                    setHeroAuthError('');
                                  }}
                                  className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                    heroAuthMode === 'signup'
                                      ? 'bg-white text-[#0A172A] shadow-sm'
                                      : 'text-[#CBD5E1] hover:text-white'
                                  }`}
                                >
                                  {t('hero.signUp')}
                                </button>
                              </div>

                              {/* Role Choice: Buyer vs Seller */}
                              <div className="space-y-2">
                                <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#94A3B8]">
                                  {t('hero.selectAccountType')}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => setHeroAuthRole('buyer')}
                                    className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${
                                      heroAuthRole === 'buyer'
                                        ? 'border-[#4ADE80] bg-[#16A36A]/15 text-white'
                                        : 'border-white/10 bg-white/[0.03] text-[#CBD5E1] hover:border-white/25'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-xs font-semibold text-white">{t('hero.corporateBuyer')}</span>
                                      <span
                                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                          heroAuthRole === 'buyer' ? 'border-[#4ADE80]' : 'border-white/30'
                                        }`}
                                      >
                                        {heroAuthRole === 'buyer' && (
                                          <span className="w-2 h-2 rounded-full bg-[#4ADE80]" />
                                        )}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-[#94A3B8] mt-1">
                                      {t('hero.corporateBuyerDesc')}
                                    </div>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setHeroAuthRole('seller')}
                                    className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${
                                      heroAuthRole === 'seller'
                                        ? 'border-[#4ADE80] bg-[#16A36A]/15 text-white'
                                        : 'border-white/10 bg-white/[0.03] text-[#CBD5E1] hover:border-white/25'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-xs font-semibold text-white">{t('hero.authorizedSeller')}</span>
                                      <span
                                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                          heroAuthRole === 'seller' ? 'border-[#4ADE80]' : 'border-white/30'
                                        }`}
                                      >
                                        {heroAuthRole === 'seller' && (
                                          <span className="w-2 h-2 rounded-full bg-[#4ADE80]" />
                                        )}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-[#94A3B8] mt-1">
                                      {t('hero.authorizedSellerDesc')}
                                    </div>
                                  </button>
                                </div>
                              </div>

                              {heroAuthError && (
                                <div className="p-2.5 rounded-lg bg-[#BE123C]/20 border border-[#FDA4AF]/40 text-xs text-[#FECDD3]">
                                  {heroAuthError}
                                </div>
                              )}

                              <button
                                type="button"
                                disabled={heroAuthLoading}
                                onClick={() => handleHeroGoogleAuth(heroAuthRole)}
                                className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#0A172A] font-semibold text-sm flex items-center justify-center gap-2.5 shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
                              >
                                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                                  <path
                                    fill="#4285F4"
                                    d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65z"
                                  />
                                  <path
                                    fill="#34A853"
                                    d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.95H1.3v3.1A12 12 0 0 0 12 24z"
                                  />
                                  <path
                                    fill="#FBBC05"
                                    d="M5.3 14.3A7.2 7.2 0 0 1 4.92 12c0-.8.14-1.57.38-2.3V6.6H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.4l4-3.1z"
                                  />
                                  <path
                                    fill="#EA4335"
                                    d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.6l4 3.1c.94-2.84 3.58-4.95 6.7-4.95z"
                                  />
                                </svg>
                                <span>
                                  {heroAuthLoading
                                    ? t('hero.connectingGoogle')
                                    : heroAuthMode === 'login'
                                    ? heroAuthRole === 'buyer'
                                      ? t('hero.loginGoogleBuyer')
                                      : t('hero.loginGoogleSeller')
                                    : heroAuthRole === 'buyer'
                                    ? t('hero.signupGoogleBuyer')
                                    : t('hero.signupGoogleSeller')}
                                </span>
                              </button>

                              <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                                {heroAuthMode === 'login' ? t('hero.loginHint') : t('hero.signupHint')}
                              </p>
                            </div>
                          )}

                          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                            <button
                              type="button"
                              onClick={() => navigatePublic('login')}
                              className="text-[#CBD5E1] hover:text-white inline-flex items-center gap-1 py-1 cursor-pointer"
                            >
                              <Lock className="w-3 h-3" />
                              {t('hero.staffLogin')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setHeroCardTab('rates')}
                              className="text-[#4ADE80] hover:underline font-medium inline-flex items-center gap-1 py-1 cursor-pointer"
                            >
                              {t('hero.viewPublishedRates')} <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Market Overview Aggregate Trust Section */}
            <MarketOverview
              categories={categories}
              publicListings={publicListings}
              transactions={transactions}
              publishedRates={publishedRates}
              marketRates={marketRates}
              onOpenMarketplace={() => navigatePublic('marketplace')}
              onOpenRateBoard={() => navigatePublic('market-rates')}
              onSelectCategory={(catId) => navigatePublic('category-details', catId)}
            />

            {/* Live EPR Seller Offers Marketplace Section */}
            <LiveSellerOffersSection
              offers={publicSellerOffers}
              categories={categories}
              onViewOffer={(offerId) => navigateToOffer(offerId)}
              onSellerSignIn={() => navigatePublic('login')}
              onCopiedLink={() => addToast({ type: 'success', title: 'Offer link copied to clipboard' })}
            />

            {/* Homepage Audio Explanation Player */}
            <AudioExplainerPlayer
              explainers={audioExplainers}
              onLearnMore={() => navigatePublic('how-it-works')}
            />

            {/* EPR Category Section */}
            <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                    {t('categories.eyebrow')}
                  </div>
                  <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#0A172A] mt-1">
                    {t('categories.title')}
                  </h2>
                </div>
                <Button variant="secondary" size="sm" onClick={() => navigatePublic('market-rates')}>
                  {t('categories.viewRateBoard')}
                </Button>
              </div>

              {categories.length === 0 ? (
                <EmptyState
                  title="No EPR categories configured yet"
                  description="Supported EPR trading categories (Plastic Cat I–IV, E-Waste, Battery, Tyre, Used Oil) will appear here once published."
                  actionLabel={t('hero.login')}
                  onAction={() => navigatePublic('login')}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {categories.map((cat) => {
                    const rate = getPublishedRateForCategory(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => navigatePublic('category-details', cat.id)}
                        className="text-left bg-white border border-[#E2E8F0] rounded-lg p-5 hover:border-[#10233F] transition-colors flex flex-col justify-between cursor-pointer shadow-[0_1px_2px_0_rgba(16,35,63,0.04)]"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] font-mono">
                            <span>{cat.code}</span>
                            <span>{cat.unit}</span>
                          </div>
                          <h3 className="font-display text-base font-semibold text-[#0A172A] mt-2">{cat.name}</h3>
                          <p className="mt-1.5 text-xs text-[#475569] leading-relaxed line-clamp-2">
                            {cat.description || t('categories.defaultDesc')}
                          </p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2 text-xs">
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-[#64748B]">{t('categories.referenceRate')}</div>
                            <div className="font-mono font-semibold text-[#0A172A] tabular-nums mt-0.5">
                              {rate ? `${formatINR(rate.rate)}/${rate.unit}` : t('overview.uponEnquiry')}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] uppercase tracking-wider text-[#64748B]">{t('categories.year')}</div>
                            <div className="font-mono font-medium text-[#475569] tabular-nums mt-0.5">
                              {rate?.financialYear || 'FY 2025-26'}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* How It Works */}
            <section className="bg-white border-y border-[#E2E8F0]">
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
                <div className="max-w-2xl mb-10">
                  <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                    {t('how.eyebrow')}
                  </div>
                  <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#0A172A] mt-1">
                    {t('how.title')}
                  </h2>
                  <p className="mt-2 text-sm text-[#475569]">
                    {t('how.subtitle')}
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-[#F4F7FB] border border-[#E2E8F0] rounded-lg p-6">
                    <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
                      <h3 className="font-display text-lg font-semibold text-[#0A172A]">{t('how.forBuyers')}</h3>
                      <Button variant="primary" size="sm" onClick={() => navigatePublic('login')}>
                        {t('floating.startBuying')}
                      </Button>
                    </div>
                    <ol className="mt-4 space-y-3">
                      {[
                        t('how.buyerStep1'),
                        t('how.buyerStep2'),
                        t('how.buyerStep3'),
                        t('how.buyerStep4'),
                        t('how.buyerStep5'),
                      ].map((step, i) => (
                        <li key={i} className="flex items-start gap-3 text-sm text-[#334155]">
                          <span className="font-mono text-xs font-bold text-[#10233F] bg-white border border-[#CBD5E1] rounded w-6 h-6 flex items-center justify-center shrink-0 mt-0.5">
                            0{i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="bg-[#F4F7FB] border border-[#E2E8F0] rounded-lg p-6">
                    <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
                      <h3 className="font-display text-lg font-semibold text-[#0A172A]">{t('how.forSellers')}</h3>
                      <Button variant="emerald" size="sm" onClick={() => navigatePublic('login')}>
                        {t('floating.startSelling')}
                      </Button>
                    </div>
                    <ol className="mt-4 space-y-3">
                      {[
                        t('how.sellerStep1'),
                        t('how.sellerStep2'),
                        t('how.sellerStep3'),
                        t('how.sellerStep4'),
                        t('how.sellerStep5'),
                      ].map((step, i) => (
                        <li key={i} className="flex items-start gap-3 text-sm text-[#334155]">
                          <span className="font-mono text-xs font-bold text-[#15803D] bg-white border border-[#86EFAC] rounded w-6 h-6 flex items-center justify-center shrink-0 mt-0.5">
                            0{i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            </section>

            {/* Why EPR Bazaar */}
            <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
              <div className="mb-8">
                <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                  {t('why.eyebrow')}
                </div>
                <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#0A172A] mt-1">
                  {t('why.title')}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[
                  { icon: Building2, title: t('why.f1Title'), desc: t('why.f1Desc') },
                  { icon: SlidersHorizontal, title: t('why.f2Title'), desc: t('why.f2Desc') },
                  { icon: ShieldCheck, title: t('why.f3Title'), desc: t('why.f3Desc') },
                  { icon: CheckCircle2, title: t('why.f4Title'), desc: t('why.f4Desc') },
                  { icon: TrendingUp, title: t('why.f5Title'), desc: t('why.f5Desc') },
                  { icon: Lock, title: t('why.f6Title'), desc: t('why.f6Desc') },
                ].map((f, idx) => {
                  const Icon = f.icon;
                  return (
                    <div key={idx} className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                      <Icon className="w-5 h-5 text-[#10233F]" />
                      <h3 className="font-display text-base font-semibold text-[#0A172A] mt-3">{f.title}</h3>
                      <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">{f.desc}</p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* CPCB Compliance Status Section */}
            <CPCBComplianceSection
              onOpenBuyerGuidelines={() => navigatePublic('buyer-guidelines')}
              onOpenSellerGuidelines={() => navigatePublic('seller-guidelines')}
              onOpenDisclaimer={() => navigatePublic('disclaimer')}
            />

            {/* Pan-India EPR Trading Coverage & Key Questions */}
            <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
              <div>
                <div className="mb-6">
                  <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#0A172A]">
                    {t('section.panIndiaCoverage')}
                  </h2>
                  <p className="text-sm text-[#475569] mt-1 max-w-3xl">
                    {t('panIndia.subtitle')}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {PAN_INDIA_INDUSTRIAL_REGIONS.map((region) => (
                    <div
                      key={region.zone}
                      className="bg-white border border-[#E2E8F0] rounded-lg p-5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-[#10233F]">
                          <MapPin className="w-4 h-4 text-[#16A36A] shrink-0" />
                          <h3 className="font-display text-base font-semibold text-[#0A172A]">{region.zone}</h3>
                        </div>
                        <p className="mt-2 text-xs font-medium text-[#334155] leading-relaxed">{region.states}</p>
                        <p className="mt-2 text-xs text-[#64748B] leading-relaxed">
                          <span className="font-semibold text-[#475569]">{t('panIndia.keyHubs')}:</span> {region.keyHubs}
                        </p>
                      </div>
                      <p className="mt-3 pt-3 border-t border-[#F1F5F9] text-xs text-[#475569] leading-relaxed">
                        {region.focus}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
                  <div>
                    <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#0A172A]">
                      {t('section.faq')}
                    </h2>
                    <p className="text-sm text-[#475569] mt-1">
                      {t('faq.subtitle')}
                    </p>
                  </div>
                  <Button variant="secondary" onClick={() => navigatePublic('faq')}>
                    {t('faq.viewAll')} ({CORE_EPR_FAQS.length})
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { q: t('faq.q1'), a: t('faq.a1') },
                    { q: t('faq.q2'), a: t('faq.a2') },
                    { q: t('faq.q3'), a: t('faq.a3') },
                    { q: t('faq.q4'), a: t('faq.a4') },
                  ].map((item, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div key={idx} className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                          aria-expanded={isOpen}
                          className="w-full px-5 py-4 text-left font-display text-sm font-semibold text-[#0A172A] flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <span>{item.q}</span>
                          <span className="font-mono text-[#64748B] shrink-0">{isOpen ? '−' : '+'}</span>
                        </button>
                        {isOpen && (
                          <div className="px-5 pb-4 text-sm text-[#475569] border-t border-[#F1F5F9] pt-3 leading-relaxed">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Bottom CTA */}
            <section className="bg-[#10233F] text-white">
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div>
                  <h2 className="font-display text-2xl sm:text-[28px] font-bold">
                    {t('cta.title')}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#CBD5E1] max-w-xl">
                    {t('cta.subtitle')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 shrink-0">
                  <Button variant="emerald" onClick={() => navigatePublic('login')}>
                    {t('cta.accessPortal')}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => navigatePublic('contact')}
                    className="bg-white/10 text-white border-white/25 hover:bg-white/20"
                  >
                    {t('cta.speakDesk')}
                  </Button>
                </div>
              </div>
            </section>
          </>
        ) : publicPage === 'offer-details' ? (
          <OfferDetailPage />
        ) : publicPage === 'marketplace' ? (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                  {t('market.eyebrow')}
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A172A] mt-1">{t('market.title')}</h1>
                <p className="text-sm text-[#475569] mt-1">
                  {t('market.subtitle')}
                </p>
              </div>
              <Button variant="primary" onClick={() => navigatePublic('login')}>
                {t('market.submitReqBtn')}
              </Button>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-3" />
                <input
                  type="text"
                  value={marketSearch}
                  onChange={(e) => setMarketSearch(e.target.value)}
                  placeholder={t('market.searchPlaceholder')}
                  className="w-full h-10 pl-9 pr-3 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <select
                value={marketCategoryFilter}
                onChange={(e) => setMarketCategoryFilter(e.target.value)}
                className="h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                <option value="ALL">{t('market.allCategories')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <select
                value={marketFyFilter}
                onChange={(e) => setMarketFyFilter(e.target.value)}
                className="h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                <option value="ALL">{t('market.allYears')}</option>
                <option value="FY 2024-25">FY 2024-25</option>
                <option value="FY 2025-26">FY 2025-26</option>
                <option value="FY 2026-27">FY 2026-27</option>
              </select>
              <Button
                variant="secondary"
                onClick={() => {
                  setMarketSearch('');
                  setMarketCategoryFilter('ALL');
                  setMarketFyFilter('ALL');
                }}
              >
                {t('offers.resetFilters')}
              </Button>
            </div>

            {filteredListings.length === 0 ? (
              <EmptyState
                title="No seller listings available"
                description="Approved EPR credit listings from verified recyclers will appear here in real time."
                actionLabel={t('catDetail.listSellerCredits')}
                onAction={() => navigatePublic('login')}
              />
            ) : (
              <>
                {/* Mobile Card List */}
                <div className="md:hidden space-y-3">
                  {filteredListings.map((l) => (
                    <div key={l.id} className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3 shadow-[0_1px_2px_0_rgba(16,35,63,0.04)]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-mono text-[11px] font-semibold text-[#10233F]">{l.id}</div>
                          <div className="font-display text-base font-bold text-[#0A172A] mt-0.5">{l.categoryName}</div>
                          <div className="text-xs text-[#64748B]">{l.subcategory} · {l.financialYear}</div>
                        </div>
                        <StatusBadge status={l.status} />
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-[#F1F5F9]">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-[#64748B]">{t('market.askingRate')}</div>
                          <div className="font-mono text-base font-bold text-[#15803D] tabular-nums mt-0.5">
                            {formatINR(l.askingRate)}/{l.unit}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] uppercase tracking-wider text-[#64748B]">{t('offers.availableQty')}</div>
                          <div className="font-mono text-sm font-semibold text-[#0A172A] tabular-nums mt-0.5">
                            {l.remainingQty.toLocaleString('en-IN')} {l.unit}
                          </div>
                        </div>
                      </div>
                      <Button variant="emerald" className="w-full" onClick={() => navigatePublic('login')}>
                        {t('market.requestMatch')}
                      </Button>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                          <th className="py-3 px-4">{t('market.lotRef')}</th>
                          <th className="py-3 px-4">{t('hero.colCategory')}</th>
                          <th className="py-3 px-4">{t('market.subcategory')}</th>
                          <th className="py-3 px-4">{t('market.financialYear')}</th>
                          <th className="py-3 px-4 text-right">{t('offers.availableQty')}</th>
                          <th className="py-3 px-4 text-right">{t('market.askingRate')}</th>
                          <th className="py-3 px-4">{t('market.status')}</th>
                          <th className="py-3 px-4 text-right">{t('market.action')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9] text-sm">
                        {filteredListings.map((l) => (
                          <tr key={l.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-3 px-4 font-mono text-xs font-semibold text-[#10233F]">{l.id}</td>
                            <td className="py-3 px-4 font-medium text-[#0A172A]">{l.categoryName}</td>
                            <td className="py-3 px-4 text-[#475569]">{l.subcategory}</td>
                            <td className="py-3 px-4 font-mono text-xs text-[#475569]">{l.financialYear}</td>
                            <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                              {l.remainingQty.toLocaleString('en-IN')} {l.unit}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-semibold text-[#0A172A] tabular-nums">
                              {formatINR(l.askingRate)}/{l.unit}
                            </td>
                            <td className="py-3 px-4"><StatusBadge status={l.status} /></td>
                            <td className="py-3 px-4 text-right">
                              <Button variant="emerald" size="sm" onClick={() => navigatePublic('login')}>
                                {t('market.requestMatch')}
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </section>
        ) : publicPage === 'market-rates' ? (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                  {t('hero.officialDesk')}
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A172A] mt-1">
                  {t('rates.title')}
                </h1>
                <p className="text-xs sm:text-sm text-[#475569] mt-1">
                  {t('rates.subtitle')}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <select
                  value={rateBoardCategory}
                  onChange={(e) => setRateBoardCategory(e.target.value)}
                  className="h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  <option value="ALL">{t('offers.allCategories')}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <select
                  value={rateBoardFy}
                  onChange={(e) => setRateBoardFy(e.target.value)}
                  className="h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  <option value="ALL">{t('market.allYears')}</option>
                  <option value="FY 2024-25">FY 2024-25</option>
                  <option value="FY 2025-26">FY 2025-26</option>
                  <option value="FY 2026-27">FY 2026-27</option>
                </select>
              </div>
            </div>

            {filteredRates.length === 0 ? (
              <EmptyState
                title={t('hero.noRatesYet')}
                description={t('hero.noRatesDesc')}
              />
            ) : (
              <>
                {/* Mobile Rate Cards */}
                <div className="md:hidden space-y-3">
                  {filteredRates.map((r) => (
                    <div key={r.id} className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3 shadow-[0_1px_2px_0_rgba(16,35,63,0.04)]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-display text-base font-bold text-[#0A172A]">{r.categoryName}</div>
                          <div className="font-mono text-xs text-[#64748B] mt-0.5">
                            {r.financialYear} · {t('rates.unit')}: {r.unit} · {r.trend || 'Stable'}
                          </div>
                        </div>
                        <div className="px-2.5 py-1.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-right shrink-0">
                          <div className="font-mono text-sm font-bold text-[#15803D] tabular-nums">
                            {formatINR(r.rate)}/{r.unit}
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-[#475569] leading-relaxed">
                        {r.notes || 'Official reference quote'}
                      </div>
                      <div className="pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] text-[#64748B]">{formatTime(r.updatedAt)}</span>
                        <Button variant="secondary" size="sm" onClick={() => navigatePublic('login')}>
                          {t('rates.tradeCategory')}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                          <th className="py-3 px-4">{t('hero.colCategory')}</th>
                          <th className="py-3 px-4">{t('market.financialYear')}</th>
                          <th className="py-3 px-4">{t('rates.unit')}</th>
                          <th className="py-3 px-4 text-right text-[#10233F]">{t('hero.colPublishedRate')}</th>
                          <th className="py-3 px-4">{t('hero.colTrend')}</th>
                          <th className="py-3 px-4">{t('rates.deskNotes')}</th>
                          <th className="py-3 px-4">{t('rates.lastUpdated')}</th>
                          <th className="py-3 px-4 text-right">{t('market.action')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9] text-sm">
                        {filteredRates.map((r) => (
                          <tr key={r.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-3 px-4 font-semibold text-[#0A172A]">{r.categoryName}</td>
                            <td className="py-3 px-4 font-mono text-xs text-[#475569]">{r.financialYear}</td>
                            <td className="py-3 px-4 font-mono text-xs text-[#475569]">{r.unit}</td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-[#15803D] bg-[#F0FDF4] tabular-nums">
                              {formatINR(r.rate)}/{r.unit}
                            </td>
                            <td className="py-3 px-4 text-xs font-medium text-[#334155]">
                              {r.trend || 'Stable'}
                            </td>
                            <td className="py-3 px-4 text-xs text-[#64748B] max-w-xs truncate">
                              {r.notes || 'Official reference quote'}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-[#64748B]">{formatTime(r.updatedAt)}</td>
                            <td className="py-3 px-4 text-right">
                              <Button variant="secondary" size="sm" onClick={() => navigatePublic('login')}>
                                {t('rates.tradeCategory')}
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </section>
        ) : publicPage === 'category-details' && selectedCategory ? (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
            <button
              type="button"
              onClick={() => navigatePublic('home')}
              className="text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
            >
              ← {t('catDetail.back')}
            </button>
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="font-mono text-xs text-[#64748B]">{selectedCategory.code}</div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A172A] mt-1">
                    {selectedCategory.name}
                  </h1>
                  <p className="mt-2 text-sm text-[#475569] max-w-2xl">{selectedCategory.description}</p>
                </div>
                <div className="flex gap-3">
                  <Button variant="primary" onClick={() => navigatePublic('login')}>
                    {t('catDetail.submitBuyerReq')}
                  </Button>
                  <Button variant="emerald" onClick={() => navigatePublic('login')}>
                    {t('catDetail.listSellerCredits')}
                  </Button>
                </div>
              </div>

              {(() => {
                const r = getPublishedRateForCategory(selectedCategory.id);
                const catLots = publicListings.filter((l) => l.categoryId === selectedCategory.id);
                const availVol = catLots.reduce((s, l) => s + l.remainingQty, 0);
                return (
                  <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-[#E2E8F0]">
                    <div>
                      <div className="text-xs text-[#64748B]">{t('categories.referenceRate')}</div>
                      <div className="font-mono text-xl font-bold text-[#15803D] mt-1">
                        {r ? `${formatINR(r.rate)}/${r.unit}` : t('overview.uponEnquiry')}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#64748B]">{t('market.financialYear')}</div>
                      <div className="font-mono text-xl font-bold text-[#0A172A] mt-1">
                        {r?.financialYear || 'FY 2025-26'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#64748B]">{t('catDetail.marketTrend')}</div>
                      <div className="font-mono text-xl font-bold text-[#1E3A8A] mt-1">
                        {r?.trend || 'Stable'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#64748B]">{t('catDetail.availableInventory')}</div>
                      <div className="font-mono text-xl font-bold text-[#0A172A] mt-1">
                        {availVol.toLocaleString('en-IN')} {selectedCategory.unit}
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="mt-6 pt-6 border-t border-[#E2E8F0] grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#0A172A]">{t('catDetail.supportedSubs')}</h3>
                  {selectedCatSubcategories.length === 0 ? (
                    <p className="text-xs text-[#64748B] mt-2">No subcategories configured yet.</p>
                  ) : (
                    <ul className="mt-2 space-y-1.5 text-sm text-[#475569]">
                      {selectedCatSubcategories.map((sub) => (
                        <li key={sub.id} className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#16A36A]" />
                          <span>{sub.name}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#0A172A]">{t('catDetail.applicableFys')}</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(selectedCategory.financialYears || ['FY 2024-25', 'FY 2025-26', 'FY 2026-27']).map((fy) => (
                      <span
                        key={fy}
                        className="font-mono text-xs px-2.5 py-1 bg-[#F4F7FB] border border-[#CBD5E1] rounded text-[#0A172A]"
                      >
                        {fy}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : publicPage === 'how-it-works' || publicPage === 'buy-credits' || publicPage === 'sell-credits' ? (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-8">
              <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#16A36A]">
                {publicPage === 'buy-credits'
                  ? t('process.buyerInfo')
                  : publicPage === 'sell-credits'
                  ? t('process.sellerInfo')
                  : t('process.tradingProcess')}
              </div>
              <h1 className="font-display text-3xl font-bold text-[#0A172A] mt-1">
                {publicPage === 'buy-credits'
                  ? t('process.buyTitle')
                  : publicPage === 'sell-credits'
                  ? t('process.sellTitle')
                  : t('process.howTitle')}
              </h1>
              <p className="mt-3 text-sm text-[#475569] max-w-3xl leading-relaxed">
                {t('process.body')}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="primary" onClick={() => navigatePublic('login')}>
                  {publicPage === 'sell-credits' ? t('process.sellerGoogle') : t('process.buyerGoogle')}
                </Button>
                <Button variant="secondary" onClick={() => navigatePublic('market-rates')}>
                  {t('categories.viewRateBoard')}
                </Button>
              </div>
            </div>
          </section>
        ) : publicPage === 'about' ? (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-8">
              <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748B]">{t('about.eyebrow')}</div>
              <h1 className="font-display text-3xl font-bold text-[#0A172A] mt-1">{t('about.title')}</h1>
              <p className="mt-4 text-sm text-[#475569] leading-relaxed max-w-3xl">
                {t('about.body')}
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[#E2E8F0] text-sm">
                <div>
                  <div className="text-xs text-[#64748B]">{t('about.corporateEntity')}</div>
                  <div className="font-semibold text-[#0A172A] mt-0.5">NYANVI ECOCLEAN PRIVATE LIMITED</div>
                </div>
                <div>
                  <div className="text-xs text-[#64748B]">{t('about.cinLabel')}</div>
                  <div className="font-mono font-semibold text-[#0A172A] mt-0.5">U38220WB2024PTC274770</div>
                </div>
                <div>
                  <div className="text-xs text-[#64748B]">{t('footer.registeredOffice')}</div>
                  <div className="text-[#334155] mt-0.5">4th Floor, Saket Building, 44, Park St, Kolkata 700016</div>
                </div>
              </div>
            </div>
          </section>
        ) : publicPage === 'contact' ? (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-6">
                  <h1 className="font-display text-2xl font-bold text-[#0A172A]">{t('contact.title')}</h1>
                  <div className="mt-6 space-y-4 text-sm text-[#334155]">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">{t('contact.operator')}</div>
                      <div className="font-semibold text-[#0A172A] mt-0.5">NYANVI ECOCLEAN PRIVATE LIMITED</div>
                      <div className="font-mono text-xs text-[#64748B]">CIN: U38220WB2024PTC274770</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">{t('contact.address')}</div>
                      <div className="mt-0.5">
                        4th Floor, Saket Building, 44, Park St, Mullick Bazar, Park Street Area, Kolkata, West Bengal
                        700016, India.
                      </div>
                    </div>
                    <a
                      href="mailto:info@eprbazaar.com"
                      className="flex items-center gap-2 py-1 text-[#0A172A] hover:text-[#16A36A] transition-colors"
                    >
                      <Mail className="w-4 h-4 text-[#10233F] shrink-0" />
                      <span className="font-mono">info@eprbazaar.com</span>
                    </a>
                    <a
                      href="tel:+917439103014"
                      className="flex items-center gap-2 py-1 text-[#0A172A] hover:text-[#16A36A] transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[#10233F] shrink-0" />
                      <span className="font-mono">+91 7439103014</span>
                    </a>
                    <a
                      href={CHATGPT_BRAND_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 py-1 text-[#0A172A] hover:text-[#16A36A] transition-colors"
                    >
                      <ExternalLink className="w-4 h-4 text-[#10233F] shrink-0" />
                      <span className="font-medium">EPR Bazaar on ChatGPT</span>
                    </a>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-lg p-6">
                <h2 className="font-display text-lg font-semibold text-[#0A172A]">{t('contact.sendEnquiry')}</h2>
                {contactSubmitted ? (
                  <div className="mt-6 p-6 bg-[#DCFCE7] border border-[#86EFAC] rounded-lg">
                    <div className="font-semibold text-[#15803D]">{t('contact.enquiryLogged')}</div>
                    <p className="mt-1 text-sm text-[#166534]">
                      Thank you, {contactForm.name}. Please email info@eprbazaar.com or call +91 7439103014 for urgent desk
                      coordination.
                    </p>
                  </div>
                ) : (
                  <form
                    className="mt-4 space-y-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      setContactSubmitted(true);
                      addToast({ type: 'success', title: t('contact.enquiryLogged') });
                    }}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#334155] mb-1">{t('contact.fullName')} *</label>
                        <input
                          required
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#334155] mb-1">{t('contact.companyName')} *</label>
                        <input
                          required
                          value={contactForm.company}
                          onChange={(e) => setContactForm({ ...contactForm, company: e.target.value })}
                          className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#334155] mb-1">{t('contact.businessEmail')} *</label>
                        <input
                          required
                          type="email"
                          value={contactForm.email}
                          onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                          className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#334155] mb-1">{t('contact.accountType')}</label>
                        <select
                          value={contactForm.role}
                          onChange={(e) => setContactForm({ ...contactForm, role: e.target.value })}
                          className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                        >
                          <option>{t('hero.corporateBuyer')}</option>
                          <option>{t('hero.authorizedSeller')}</option>
                          <option>General / Partnership</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1">{t('contact.message')} *</label>
                      <textarea
                        required
                        rows={4}
                        value={contactForm.message}
                        onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                        className="w-full p-3 text-sm border border-[#CBD5E1] rounded-lg"
                      />
                    </div>
                    <Button type="submit" variant="primary">{t('contact.submitEnquiry')}</Button>
                  </form>
                )}
              </div>
            </div>
          </section>
        ) : publicPage === 'faq' ? (
          <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-4">
            <h1 className="font-display text-3xl font-bold text-[#0A172A]">{t('section.faq')}</h1>
            <p className="text-sm text-[#475569]">
              {t('faq.subtitle')}
            </p>
            {[
              { q: t('faq.q1'), a: t('faq.a1') },
              { q: t('faq.q2'), a: t('faq.a2') },
              { q: t('faq.q3'), a: t('faq.a3') },
              { q: t('faq.q4'), a: t('faq.a4') },
              ...CORE_EPR_FAQS.slice(4),
            ].map((item, idx) => (
              <div key={idx} className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
                  aria-expanded={openFaqIndex === idx}
                  className="w-full px-5 py-4 text-left font-display text-sm font-semibold text-[#0A172A] flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span>{item.q}</span>
                  <span className="font-mono text-[#64748B] shrink-0">{openFaqIndex === idx ? '−' : '+'}</span>
                </button>
                {openFaqIndex === idx && (
                  <div className="px-5 pb-4 text-sm text-[#475569] border-t border-[#F1F5F9] pt-3 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </section>
        ) : publicPage === 'custom-page' ? (
          <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
            {(() => {
              const matchedCustom = seoPages.find(
                (p) => p.published && p.slug.toLowerCase() === (activeCustomSlug || '').toLowerCase()
              );
              if (!matchedCustom) {
                return (
                  <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center space-y-4">
                    <div className="font-mono text-xs uppercase tracking-wider text-[#64748B]">Page Unavailable</div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A172A]">
                      The requested page could not be found
                    </h1>
                    <p className="text-sm text-[#475569] max-w-lg mx-auto">
                      This address may have been unpublished or moved. Return to the main EPR Bazaar marketplace to browse verified EPR credit categories and live rates.
                    </p>
                    <div className="pt-2 flex flex-wrap justify-center gap-3">
                      <Button variant="primary" onClick={() => navigatePublic('home')}>
                        Return to Homepage
                      </Button>
                      <Button variant="secondary" onClick={() => navigatePublic('marketplace')}>
                        Explore Marketplace
                      </Button>
                    </div>
                  </div>
                );
              }
              return (
                <article className="bg-white border border-[#E2E8F0] rounded-lg p-8 space-y-6">
                  <div className="border-b border-[#E2E8F0] pb-4 space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#16A36A]">
                      ETP – EPR Bazaar Resource
                    </div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A172A]">
                      {matchedCustom.pageTitle}
                    </h1>
                    {matchedCustom.updatedAt && (
                      <div className="font-mono text-xs text-[#64748B]">
                        Updated {formatTime(matchedCustom.updatedAt)}
                      </div>
                    )}
                  </div>
                  <div className="text-sm sm:text-base text-[#334155] leading-relaxed whitespace-pre-line">
                    {matchedCustom.contentSummary}
                  </div>
                  <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap gap-3">
                    <Button variant="primary" onClick={() => navigatePublic('marketplace')}>
                      Explore Marketplace
                    </Button>
                    <Button variant="emerald" onClick={() => navigatePublic('login')}>
                      Login / Register
                    </Button>
                  </div>
                </article>
              );
            })()}
          </section>
        ) : (
          <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
            {(() => {
              const doc = legalDocs[publicPage] || legalDocs.terms;
              return (
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 space-y-6">
                  <div className="border-b border-[#E2E8F0] pb-4">
                    <div className="text-xs font-mono text-[#64748B]">ETP – EPR Bazaar · Updated {doc.updated}</div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A172A] mt-1">{doc.title}</h1>
                  </div>
                  {doc.sections.map((s) => (
                    <div key={s.heading} className="space-y-1.5">
                      <h2 className="font-display text-base font-semibold text-[#0A172A]">{s.heading}</h2>
                      <p className="text-sm text-[#475569] leading-relaxed">{s.body}</p>
                    </div>
                  ))}
                  <div className="pt-4 border-t border-[#E2E8F0] text-xs text-[#64748B]">
                    NYANVI ECOCLEAN PRIVATE LIMITED · CIN: U38220WB2024PTC274770 · info@eprbazaar.com
                  </div>
                </div>
              );
            })()}
          </section>
        )}
      </main>

      {/* Footer */}
      <footer
        className={`bg-[#0A172A] text-[#CBD5E1] border-t border-[#1E293B] ${
          !children && publicPage !== 'offer-details' ? 'pb-16 sm:pb-0' : ''
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <LogoMark dark onClick={() => navigatePublic('home')} />
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {t('footer.tagline')}{' '}
              <span className="text-white font-medium">NYANVI ECOCLEAN PRIVATE LIMITED</span>.
            </p>
            <div className="font-mono text-[11px] text-[#94A3B8]">CIN: U38220WB2024PTC274770</div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-white mb-3">{t('footer.marketplace')}</div>
            <ul className="space-y-2 text-xs">
              {[
                [t('footer.linkExplore'), 'marketplace'],
                [t('footer.linkRates'), 'market-rates'],
                [t('footer.linkBuy'), 'buy-credits'],
                [t('footer.linkSell'), 'sell-credits'],
                [t('footer.linkHow'), 'how-it-works'],
              ].map(([label, pg]) => (
                <li key={pg}>
                  <button
                    type="button"
                    onClick={() => navigatePublic(pg as PublicPage)}
                    className="hover:text-white cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-white mb-3">{t('footer.legalGuidelines')}</div>
            <ul className="space-y-2 text-xs">
              {[
                [t('footer.linkTerms'), 'terms'],
                [t('footer.linkPrivacy'), 'privacy'],
                [t('footer.linkRefund'), 'refund'],
                [t('footer.linkDisclaimer'), 'disclaimer'],
                [t('footer.linkBuyerGuide'), 'buyer-guidelines'],
                [t('footer.linkSellerGuide'), 'seller-guidelines'],
                [t('footer.linkGrievance'), 'grievance'],
                [t('footer.linkFaq'), 'faq'],
              ].map(([label, pg]) => (
                <li key={pg}>
                  <button
                    type="button"
                    onClick={() => navigatePublic(pg as PublicPage)}
                    className="hover:text-white cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <div className="text-xs font-semibold uppercase tracking-wider text-white mb-3">{t('footer.registeredOffice')}</div>
            <p className="text-[#94A3B8] leading-relaxed">
              4th Floor, Saket Building, 44, Park St, Mullick Bazar, Park Street Area, Kolkata, West Bengal 700016, India.
            </p>
            <a href="mailto:info@eprbazaar.com" className="block font-mono text-white hover:text-[#4ADE80] pt-1">
              info@eprbazaar.com
            </a>
            <a href="tel:+917439103014" className="block font-mono text-white hover:text-[#4ADE80]">
              +91 7439103014
            </a>
            <div className="font-mono text-[#94A3B8]">https://etp.eprbazaar.com</div>
            <div className="pt-1.5 flex flex-wrap items-center gap-2">
              <a
                href="https://eprbazaar.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#16A36A] hover:bg-[#15803D] text-white font-semibold text-xs tracking-wide transition-colors shadow-sm"
              >
                <span>EPRBAZAAR.COM</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={LINKEDIN_COMPANY_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="EPR Bazaar on LinkedIn"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0A66C2] hover:bg-[#004182] text-white font-semibold text-xs tracking-wide transition-colors shadow-sm"
              >
                <svg className="w-3.5 h-3.5 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
                </svg>
                <span>LinkedIn</span>
              </a>
              <a
                href={YOUTUBE_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="EPR Bazaar on YouTube"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-xs tracking-wide transition-colors shadow-sm"
              >
                <svg className="w-3.5 h-3.5 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
                <span>YouTube</span>
              </a>
            </div>
            <a
              href={CHATGPT_BRAND_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-white hover:text-[#4ADE80] pt-1 transition-colors"
            >
              <span>EPR Bazaar on ChatGPT</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
            <PWAInstallButton variant="footer" />
          </div>
        </div>
        <div className="border-t border-white/10 py-4 px-4 sm:px-6 lg:px-8 max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
          <span>© 2026 NYANVI ECOCLEAN PRIVATE LIMITED. {t('footer.rights')}</span>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={CHATGPT_BRAND_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              ChatGPT
            </a>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              Sitemap
            </a>
            <span>{t('footer.privateNote')}</span>
          </div>
        </div>
      </footer>

      {!children && publicPage !== 'offer-details' && !mobileMenuOpen && (
        <FloatingBuySellBar
          role={role}
          publicPage={publicPage}
          onBuyClick={() => {
            if (role !== 'public') {
              returnToPortalDashboard();
            } else if (publicPage === 'buy-credits') {
              navigatePublic('login');
            } else {
              navigatePublic('buy-credits');
            }
          }}
          onSellClick={() => {
            if (role !== 'public') {
              returnToPortalDashboard();
            } else if (publicPage === 'sell-credits') {
              navigatePublic('login');
            } else {
              navigatePublic('sell-credits');
            }
          }}
        />
      )}
    </div>
  );
};
