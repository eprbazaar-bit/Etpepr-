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
import { PWAInstallButton } from '../ui/PWAInstall';
import { AudioExplainerPlayer } from './AudioExplainerPlayer';
import { CPCBComplianceSection } from './CPCBComplianceSection';
import { MarketOverview } from './MarketOverview';
import { LiveSellerOffersSection } from './LiveSellerOffersSection';
import { OfferDetailPage } from './OfferDetailPage';
import { FloatingBuySellBar } from './FloatingBuySellBar';
import { formatTime, PublicPage } from '../../types';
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
  const [contactForm, setContactForm] = useState({ name: '', company: '', email: '', phone: '', role: 'Buyer', message: '' });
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

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId) || categories[0];
  const selectedCatSubcategories = subcategories.filter((s) => s.categoryId === selectedCategory?.id);

  const navItems: { label: string; page: PublicPage }[] = [
    { label: 'Marketplace', page: 'marketplace' },
    { label: 'Market Rates', page: 'market-rates' },
    { label: 'How It Works', page: 'how-it-works' },
    { label: 'About Us', page: 'about' },
    { label: 'Contact', page: 'contact' },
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
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 lg:gap-8">
          <LogoMark onClick={() => navigatePublic('home')} />

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#475569]">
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
                My Dashboard
              </Button>
            ) : (
              <Button variant="primary" size="md" onClick={() => navigatePublic('login')} className="hidden sm:inline-flex">
                Login / Register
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
                  My Dashboard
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
                  Login / Register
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
                      Managed B2B EPR Credit Exchange · India
                    </div>
                    <h1 className="font-display text-[28px] sm:text-4xl lg:text-[44px] font-bold text-[#0A172A] leading-[1.12] tracking-[-0.02em] text-balance">
                      India&apos;s EPR Credit Trading Marketplace
                    </h1>
                    <p className="mt-3.5 sm:mt-4 text-sm sm:text-base text-[#475569] leading-relaxed max-w-xl">
                      Connect with EPR Credit Buyers and Sellers. Submit Your Quantity and Expected Rate. Let EPR Bazaar
                      Manage the Negotiations.
                    </p>

                    <div className="mt-6 sm:mt-7 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
                      <Button variant="primary" onClick={() => navigatePublic('buy-credits')} className="w-full sm:w-auto">
                        Buy EPR Credits
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                      <Button variant="emerald" onClick={() => navigatePublic('sell-credits')} className="w-full sm:w-auto">
                        Sell EPR Credits
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => navigatePublic('marketplace')}
                        className="col-span-2 sm:col-span-1 w-full sm:w-auto"
                      >
                        Explore Marketplace
                      </Button>
                    </div>

                    <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-[#E2E8F0] grid grid-cols-3 gap-3 sm:gap-4 max-w-lg">
                      <div>
                        <div className="font-mono text-sm sm:text-lg font-bold text-[#0A172A] tabular-nums">
                          {categories.length} Categories
                        </div>
                        <div className="text-[11px] sm:text-xs text-[#64748B] leading-snug mt-0.5">Active EPR credit classes</div>
                      </div>
                      <div>
                        <div className="font-mono text-sm sm:text-lg font-bold text-[#16A36A] tabular-nums">100% Managed</div>
                        <div className="text-[11px] sm:text-xs text-[#64748B] leading-snug mt-0.5">Confidential facilitator desk</div>
                      </div>
                      <div>
                        <div className="font-mono text-sm sm:text-lg font-bold text-[#0A172A] tabular-nums">Zero Direct</div>
                        <div className="text-[11px] sm:text-xs text-[#64748B] leading-snug mt-0.5">Counterparty privacy protected</div>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#F1F5F9] flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#334155]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#15803D]">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        CPCB Compliance Status: Aligned with Current EPR Guidelines
                      </span>
                      <span aria-hidden="true" className="text-[#CBD5E1] hidden sm:inline">
                        ·
                      </span>
                      <a
                        href="#cpcb-compliance-status"
                        className="font-semibold text-[#0A172A] hover:text-[#16A36A] underline underline-offset-2 transition-colors whitespace-nowrap"
                      >
                        View Framework Details
                      </a>
                    </div>
                  </div>

                  {/* Official Published EPR Reference Rates Snapshot + Quick Login / Sign Up */}
                  <div className="lg:col-span-6">
                    <div className="h-full bg-[#0A172A] text-white rounded-xl sm:rounded-lg border border-[#1E3A8A]/40 p-4 sm:p-6 flex flex-col justify-between shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 sm:pb-4 border-b border-white/10">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#94A3B8]">
                            {heroCardTab === 'rates' ? 'Official Desk Schedule' : 'Trading Portal Access'}
                          </div>
                          <div className="text-sm font-semibold text-white mt-0.5">
                            {heroCardTab === 'rates'
                              ? 'Published EPR Reference Rates'
                              : role !== 'public'
                              ? 'Active Trading Session'
                              : heroAuthMode === 'login'
                              ? 'Buyer & Seller Login'
                              : 'Create Corporate Trading Account'}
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
                            Published Rates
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
                            {role !== 'public' ? 'My Account' : 'Login / Sign Up'}
                          </button>
                        </div>
                      </div>

                      {heroCardTab === 'rates' ? (
                        <>
                          {approvedRates.length === 0 ? (
                            <div className="my-8 sm:my-10 text-center space-y-2">
                              <div className="text-sm font-semibold text-white">No reference rates published yet</div>
                              <p className="text-xs text-[#94A3B8] max-w-sm mx-auto">
                                Approved category reference rates appear here automatically once published by EPR Bazaar.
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
                                      <th className="py-2 pr-2 font-semibold">Category</th>
                                      <th className="py-2 px-2 font-semibold">FY</th>
                                      <th className="py-2 px-2 font-semibold text-right">Published Rate</th>
                                      <th className="py-2 pl-2 font-semibold text-right">Trend</th>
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
                            <span>Reference rates updated and approved by EPR Bazaar desk</span>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setHeroCardTab('auth')}
                                className="text-white hover:text-[#4ADE80] font-medium inline-flex items-center gap-1 py-1 cursor-pointer transition-colors"
                              >
                                {role !== 'public' ? 'Open Dashboard' : 'Login / Sign Up'}
                              </button>
                              <span aria-hidden="true" className="text-white/20">|</span>
                              <button
                                type="button"
                                onClick={() => navigatePublic('market-rates')}
                                className="text-[#4ADE80] hover:underline font-medium inline-flex items-center gap-1 py-1 cursor-pointer"
                              >
                                Open Rate Board <ChevronRight className="w-3.5 h-3.5" />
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
                                  Signed In · {role.toUpperCase()} Portal
                                </div>
                                <div className="text-sm font-semibold text-white">
                                  {authUser?.displayName || authUser?.email || 'Verified Trading Account'}
                                </div>
                                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                                  Continue directly to your trading dashboard to submit requirements, publish selling rates, or manage active enquiries.
                                </p>
                              </div>
                              <Button
                                variant="emerald"
                                className="w-full"
                                onClick={returnToPortalDashboard}
                              >
                                Open My Dashboard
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
                                  Login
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
                                  Sign Up
                                </button>
                              </div>

                              {/* Role Choice: Buyer vs Seller */}
                              <div className="space-y-2">
                                <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#94A3B8]">
                                  Select Account Type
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
                                      <span className="text-xs font-semibold text-white">Corporate Buyer</span>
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
                                      PIBOs &amp; Brand Owners buying EPR credits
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
                                      <span className="text-xs font-semibold text-white">Authorized Seller</span>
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
                                      CPCB/SPCB Recyclers listing selling rates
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
                                    ? 'Connecting to Google...'
                                    : heroAuthMode === 'login'
                                    ? `Login with Google as ${heroAuthRole === 'buyer' ? 'Buyer' : 'Seller'}`
                                    : `Sign Up with Google as ${heroAuthRole === 'buyer' ? 'Buyer' : 'Seller'}`}
                                </span>
                              </button>

                              <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                                {heroAuthMode === 'login'
                                  ? 'Instant Google Sign-In for registered Buyers and Sellers. First-time corporate users complete GSTIN & EPR onboarding automatically.'
                                  : 'New corporate buyers and authorized recyclers authenticate with Google and complete a 1-minute GSTIN, mobile & EPR registration profile.'}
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
                              Facilitator / Admin Login
                            </button>
                            <button
                              type="button"
                              onClick={() => setHeroCardTab('rates')}
                              className="text-[#4ADE80] hover:underline font-medium inline-flex items-center gap-1 py-1 cursor-pointer"
                            >
                              View Published Rates <ChevronRight className="w-3.5 h-3.5" />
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
                    Supported Environmental Credits
                  </div>
                  <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#0A172A] mt-1">
                    EPR Credit Categories
                  </h2>
                </div>
                <Button variant="secondary" size="sm" onClick={() => navigatePublic('market-rates')}>
                  View Rate Board
                </Button>
              </div>

              {categories.length === 0 ? (
                <EmptyState
                  title="No EPR categories configured yet"
                  description="Supported EPR trading categories (Plastic Cat I–IV, E-Waste, Battery, Tyre, Used Oil) will appear here once published."
                  actionLabel="Sign In"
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
                            {cat.description || 'Managed B2B EPR credit trading category.'}
                          </p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2 text-xs">
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-[#64748B]">Reference Rate</div>
                            <div className="font-mono font-semibold text-[#0A172A] tabular-nums mt-0.5">
                              {rate ? `${formatINR(rate.rate)}/${rate.unit}` : 'Upon Enquiry'}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] uppercase tracking-wider text-[#64748B]">Year</div>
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
                    Structured B2B Workflow
                  </div>
                  <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#0A172A] mt-1">
                    How ETP – EPR Bazaar Works
                  </h2>
                  <p className="mt-2 text-sm text-[#475569]">
                    Buyers and sellers submit quantities and target rates independently. ETP matches compatible orders and
                    manages every negotiation privately.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-[#F4F7FB] border border-[#E2E8F0] rounded-lg p-6">
                    <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
                      <h3 className="font-display text-lg font-semibold text-[#0A172A]">For EPR Credit Buyers</h3>
                      <Button variant="primary" size="sm" onClick={() => navigatePublic('login')}>
                        Start Buying
                      </Button>
                    </div>
                    <ol className="mt-4 space-y-3">
                      {[
                        'Register corporate account via Google Sign-In and complete KYC verification.',
                        'Submit required EPR category, financial year, quantity, and maximum buying rate.',
                        'Receive automatic matching opportunity alerts when compatible inventory is found.',
                        'Review facilitated offers and submit counteroffers through EPR Bazaar.',
                        'Complete order confirmation, invoicing, and credit transfer tracking.',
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
                      <h3 className="font-display text-lg font-semibold text-[#0A172A]">For EPR Credit Sellers</h3>
                      <Button variant="emerald" size="sm" onClick={() => navigatePublic('login')}>
                        Start Selling
                      </Button>
                    </div>
                    <ol className="mt-4 space-y-3">
                      {[
                        'Register recycler/processor account via Google Sign-In and verify EPR registration.',
                        'Submit available credit quantity, certificate reference, and expected selling rate.',
                        'Get notified when ETP matches your listing against verified buyer enquiries.',
                        'Review facilitated offers or propose revised pricing via EPR Bazaar.',
                        'Complete credit transfer verification and payment settlement tracking.',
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
                  Platform Capabilities
                </div>
                <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#0A172A] mt-1">
                  Why Institutional Participants Choose EPR Bazaar
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[
                  {
                    icon: Building2,
                    title: 'Buyer & Seller Connections',
                    desc: 'Verified B2B network connecting PIBOs, producers, brand owners, and registered waste processors across India.',
                  },
                  {
                    icon: SlidersHorizontal,
                    title: 'Automated Rate Matching',
                    desc: 'ETP Matching Engine evaluates category, subcategory, financial year, quantity, and bid-ask rate alignment.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Managed Negotiations',
                    desc: 'Dedicated facilitators communicate separately with buyers and sellers, keeping private contacts confidential.',
                  },
                  {
                    icon: CheckCircle2,
                    title: 'Transparent Facilitated Offers',
                    desc: 'Structured offers and counteroffers with clear GST breakdown, validity periods, and timestamped history.',
                  },
                  {
                    icon: TrendingUp,
                    title: 'Multiple EPR Categories',
                    desc: 'Unified trading desk covering Plastic Cat I–IV, E-Waste, Battery, Tyre, and Used Oil EPR credits.',
                  },
                  {
                    icon: Lock,
                    title: 'End-to-End Transaction Tracking',
                    desc: 'Structured order milestones from deal confirmation and invoicing through credit transfer verification.',
                  },
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <div key={f.title} className="bg-white border border-[#E2E8F0] rounded-lg p-5">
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
                    Pan-India EPR Credit Trading Coverage
                  </h2>
                  <p className="text-sm text-[#475569] mt-1 max-w-3xl">
                    Connecting corporate PIBOs and CPCB/SPCB-authorized recyclers across all 28 Indian States and 8 Union Territories with managed trade facilitation from our Kolkata headquarters.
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
                          <span className="font-semibold text-[#475569]">Key Hubs:</span> {region.keyHubs}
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
                      Frequently Asked Questions
                    </h2>
                    <p className="text-sm text-[#475569] mt-1">
                      Direct answers on EPR credit categories, CPCB compliance workflows, and managed settlements across India.
                    </p>
                  </div>
                  <Button variant="secondary" onClick={() => navigatePublic('faq')}>
                    View All {CORE_EPR_FAQS.length} Questions
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {CORE_EPR_FAQS.slice(0, 4).map((item, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div key={item.q} className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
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
                    Start Your EPR Credit Trading Journey
                  </h2>
                  <p className="mt-1.5 text-sm text-[#CBD5E1] max-w-xl">
                    Submit a buyer requirement or list available EPR inventory today. Our facilitation desk coordinates the
                    entire transaction lifecycle.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 shrink-0">
                  <Button variant="emerald" onClick={() => navigatePublic('login')}>
                    Access Trading Portal
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => navigatePublic('contact')}
                    className="bg-white/10 text-white border-white/25 hover:bg-white/20"
                  >
                    Speak with Facilitation Desk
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
                  Anonymized Inventory Explorer
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A172A] mt-1">EPR Marketplace</h1>
                <p className="text-sm text-[#475569] mt-1">
                  Browse verified available EPR credit lots. Seller identities are kept strictly confidential.
                </p>
              </div>
              <Button variant="primary" onClick={() => navigatePublic('login')}>
                Submit Requirement to Match
              </Button>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-3" />
                <input
                  type="text"
                  value={marketSearch}
                  onChange={(e) => setMarketSearch(e.target.value)}
                  placeholder="Search listing ID or category..."
                  className="w-full h-10 pl-9 pr-3 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <select
                value={marketCategoryFilter}
                onChange={(e) => setMarketCategoryFilter(e.target.value)}
                className="h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                <option value="ALL">All EPR Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <select
                value={marketFyFilter}
                onChange={(e) => setMarketFyFilter(e.target.value)}
                className="h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                <option value="ALL">All Financial Years</option>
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
                Reset Filters
              </Button>
            </div>

            {filteredListings.length === 0 ? (
              <EmptyState
                title="No seller listings available"
                description="Approved EPR credit listings from verified recyclers will appear here in real time."
                actionLabel="List EPR Credits"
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
                          <div className="text-[10px] uppercase tracking-wider text-[#64748B]">Asking Rate</div>
                          <div className="font-mono text-base font-bold text-[#15803D] tabular-nums mt-0.5">
                            {formatINR(l.askingRate)}/{l.unit}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] uppercase tracking-wider text-[#64748B]">Available Qty</div>
                          <div className="font-mono text-sm font-semibold text-[#0A172A] tabular-nums mt-0.5">
                            {l.remainingQty.toLocaleString('en-IN')} {l.unit}
                          </div>
                        </div>
                      </div>
                      <Button variant="emerald" className="w-full" onClick={() => navigatePublic('login')}>
                        Request Match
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
                          <th className="py-3 px-4">Lot Reference</th>
                          <th className="py-3 px-4">EPR Category</th>
                          <th className="py-3 px-4">Subcategory</th>
                          <th className="py-3 px-4">Financial Year</th>
                          <th className="py-3 px-4 text-right">Available Qty</th>
                          <th className="py-3 px-4 text-right">Asking Rate</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Action</th>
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
                                Request Match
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
                  Official Desk Schedule
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A172A] mt-1">
                  Published EPR Market Rates
                </h1>
                <p className="text-xs sm:text-sm text-[#475569] mt-1">
                  Indicative category-wise EPR credit rates published and updated by the EPR Bazaar trading desk.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <select
                  value={rateBoardCategory}
                  onChange={(e) => setRateBoardCategory(e.target.value)}
                  className="h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  <option value="ALL">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <select
                  value={rateBoardFy}
                  onChange={(e) => setRateBoardFy(e.target.value)}
                  className="h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  <option value="ALL">All Financial Years</option>
                  <option value="FY 2024-25">FY 2024-25</option>
                  <option value="FY 2025-26">FY 2025-26</option>
                  <option value="FY 2026-27">FY 2026-27</option>
                </select>
              </div>
            </div>

            {filteredRates.length === 0 ? (
              <EmptyState
                title="No official EPR rates published for this filter"
                description="Approved category reference rates appear here as soon as they are published by EPR Bazaar."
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
                            {r.financialYear} · Unit: {r.unit} · {r.trend || 'Stable'}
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
                        <span className="font-mono text-[11px] text-[#64748B]">Updated {formatTime(r.updatedAt)}</span>
                        <Button variant="secondary" size="sm" onClick={() => navigatePublic('login')}>
                          Trade Category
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
                          <th className="py-3 px-4">EPR Category</th>
                          <th className="py-3 px-4">Financial Year</th>
                          <th className="py-3 px-4">Unit</th>
                          <th className="py-3 px-4 text-right text-[#10233F]">Published Rate</th>
                          <th className="py-3 px-4">Trend</th>
                          <th className="py-3 px-4">Desk Notes</th>
                          <th className="py-3 px-4">Last Updated</th>
                          <th className="py-3 px-4 text-right">Action</th>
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
                                Trade Category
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
              ← Back to All Categories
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
                    Submit Buyer Requirement
                  </Button>
                  <Button variant="emerald" onClick={() => navigatePublic('login')}>
                    List Seller Credits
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
                      <div className="text-xs text-[#64748B]">Published Reference Rate</div>
                      <div className="font-mono text-xl font-bold text-[#15803D] mt-1">
                        {r ? `${formatINR(r.rate)}/${r.unit}` : 'Upon Enquiry'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#64748B]">Financial Year</div>
                      <div className="font-mono text-xl font-bold text-[#0A172A] mt-1">
                        {r?.financialYear || 'FY 2025-26'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#64748B]">Market Trend</div>
                      <div className="font-mono text-xl font-bold text-[#1E3A8A] mt-1">
                        {r?.trend || 'Stable'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#64748B]">Available Inventory</div>
                      <div className="font-mono text-xl font-bold text-[#0A172A] mt-1">
                        {availVol.toLocaleString('en-IN')} {selectedCategory.unit}
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="mt-6 pt-6 border-t border-[#E2E8F0] grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#0A172A]">Supported Subcategories</h3>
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
                  <h3 className="font-display text-sm font-semibold text-[#0A172A]">Applicable Financial Years</h3>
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
                  ? 'Buyer Information'
                  : publicPage === 'sell-credits'
                  ? 'Seller Information'
                  : 'Trading Process'}
              </div>
              <h1 className="font-display text-3xl font-bold text-[#0A172A] mt-1">
                {publicPage === 'buy-credits'
                  ? 'Buy EPR Credits Through Managed Matching'
                  : publicPage === 'sell-credits'
                  ? 'Sell EPR Credits to Verified Corporate Buyers'
                  : 'How ETP – EPR Bazaar Coordinates Every Transaction'}
              </h1>
              <p className="mt-3 text-sm text-[#475569] max-w-3xl leading-relaxed">
                ETP – EPR Bazaar eliminates fragmented broker outreach. Buyers submit exact category, financial year,
                tonnage, and maximum buying rate. Sellers list verified inventory and asking rates. ETP matches
                compatible requirements automatically and assigns a dedicated facilitator to manage offers,
                counteroffers, invoicing, and transfer verification.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="primary" onClick={() => navigatePublic('login')}>
                  {publicPage === 'sell-credits' ? 'Seller Google Sign-In' : 'Buyer Google Sign-In'}
                </Button>
                <Button variant="secondary" onClick={() => navigatePublic('market-rates')}>
                  View Market Rate Board
                </Button>
              </div>
            </div>
          </section>
        ) : publicPage === 'about' ? (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-8">
              <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748B]">About the Company</div>
              <h1 className="font-display text-3xl font-bold text-[#0A172A] mt-1">About ETP – EPR Bazaar</h1>
              <p className="mt-4 text-sm text-[#475569] leading-relaxed max-w-3xl">
                ETP – EPR Bazaar is a private B2B environmental credit trading marketplace operated by{' '}
                <strong className="text-[#0A172A]">NYANVI ECOCLEAN PRIVATE LIMITED</strong> (CIN:
                U38220WB2024PTC274770), headquartered in Kolkata, West Bengal.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[#E2E8F0] text-sm">
                <div>
                  <div className="text-xs text-[#64748B]">Corporate Entity</div>
                  <div className="font-semibold text-[#0A172A] mt-0.5">NYANVI ECOCLEAN PRIVATE LIMITED</div>
                </div>
                <div>
                  <div className="text-xs text-[#64748B]">Corporate Identity Number</div>
                  <div className="font-mono font-semibold text-[#0A172A] mt-0.5">U38220WB2024PTC274770</div>
                </div>
                <div>
                  <div className="text-xs text-[#64748B]">Registered Office</div>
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
                  <h1 className="font-display text-2xl font-bold text-[#0A172A]">Contact EPR Bazaar</h1>
                  <div className="mt-6 space-y-4 text-sm text-[#334155]">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Operator</div>
                      <div className="font-semibold text-[#0A172A] mt-0.5">NYANVI ECOCLEAN PRIVATE LIMITED</div>
                      <div className="font-mono text-xs text-[#64748B]">CIN: U38220WB2024PTC274770</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Address</div>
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
                <h2 className="font-display text-lg font-semibold text-[#0A172A]">Send an Enquiry</h2>
                {contactSubmitted ? (
                  <div className="mt-6 p-6 bg-[#DCFCE7] border border-[#86EFAC] rounded-lg">
                    <div className="font-semibold text-[#15803D]">Enquiry Logged</div>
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
                      addToast({ type: 'success', title: 'Enquiry noted' });
                    }}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#334155] mb-1">Full Name *</label>
                        <input
                          required
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#334155] mb-1">Company Name *</label>
                        <input
                          required
                          value={contactForm.company}
                          onChange={(e) => setContactForm({ ...contactForm, company: e.target.value })}
                          className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#334155] mb-1">Business Email *</label>
                        <input
                          required
                          type="email"
                          value={contactForm.email}
                          onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                          className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#334155] mb-1">Account Type</label>
                        <select
                          value={contactForm.role}
                          onChange={(e) => setContactForm({ ...contactForm, role: e.target.value })}
                          className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                        >
                          <option>Buyer (PIBO / Producer)</option>
                          <option>Seller (Authorized Recycler)</option>
                          <option>General / Partnership</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1">Message *</label>
                      <textarea
                        required
                        rows={4}
                        value={contactForm.message}
                        onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                        className="w-full p-3 text-sm border border-[#CBD5E1] rounded-lg"
                      />
                    </div>
                    <Button type="submit" variant="primary">Submit Enquiry</Button>
                  </form>
                )}
              </div>
            </div>
          </section>
        ) : publicPage === 'faq' ? (
          <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-4">
            <h1 className="font-display text-3xl font-bold text-[#0A172A]">Frequently Asked Questions</h1>
            <p className="text-sm text-[#475569]">
              Authoritative answers about trading Plastic, E-Waste, Battery, Tyre, Used Oil, Paper, Glass, Metal, and ELV EPR credits across India on ETP – EPR Bazaar.
            </p>
            {CORE_EPR_FAQS.map((item, idx) => (
              <div key={item.q} className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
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
              Private B2B EPR Credit Trading Marketplace operated by{' '}
              <span className="text-white font-medium">NYANVI ECOCLEAN PRIVATE LIMITED</span>.
            </p>
            <div className="font-mono text-[11px] text-[#94A3B8]">CIN: U38220WB2024PTC274770</div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Marketplace</div>
            <ul className="space-y-2 text-xs">
              {[
                ['Explore Marketplace', 'marketplace'],
                ['Live Market Rates', 'market-rates'],
                ['Buy EPR Credits', 'buy-credits'],
                ['Sell EPR Credits', 'sell-credits'],
                ['How ETP Works', 'how-it-works'],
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
            <div className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Legal & Guidelines</div>
            <ul className="space-y-2 text-xs">
              {[
                ['Terms and Conditions', 'terms'],
                ['Privacy Policy', 'privacy'],
                ['Refund & Cancellation', 'refund'],
                ['Disclaimer', 'disclaimer'],
                ['Buyer Guidelines', 'buyer-guidelines'],
                ['Seller Guidelines', 'seller-guidelines'],
                ['Grievance Redressal', 'grievance'],
                ['FAQ', 'faq'],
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
            <div className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Registered Office</div>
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
          <span>© 2026 NYANVI ECOCLEAN PRIVATE LIMITED. All rights reserved.</span>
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
            <span>Private Managed B2B Marketplace · Not a Government Exchange</span>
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
