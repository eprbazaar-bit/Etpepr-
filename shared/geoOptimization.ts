import { APPROVED_EPR_CATEGORIES, formatPortalRate, resolveRateBreakdown } from './platformMargin.ts';
import type { SellerOfferBase } from './sellerOffers.ts';

function getTodayIstIsoDate(now: Date = new Date()): string {
  const istMs = now.getTime() + 330 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

function isOfferVisibleForGeo(offer: SellerOfferBase, now: Date = new Date()): boolean {
  if (offer.status !== 'Active') return false;
  const validStr = (offer.validityDate || '').trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(validStr)) return false;
  return validStr >= getTodayIstIsoDate(now);
}

function buildOfferCanonicalUrlForGeo(offerId: string, origin: string): string {
  return `${origin.replace(/\/+$/, '')}/offer/${encodeURIComponent(offerId.trim())}`;
}

function formatOfferQuantityForGeo(qty: number, unit: 'KG' | 'MT'): string {
  const formatted = Number.isInteger(qty)
    ? qty.toLocaleString('en-IN')
    : qty.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  return `${formatted} ${unit}`;
}

function formatOfferRatePerKgForGeo(offer: SellerOfferBase): string {
  const displayRate = resolveRateBreakdown(offer, offer.sellingRatePerKg, 'KG').display_rate;
  return formatPortalRate(displayRate, 'KG');
}

function formatValidityDateForGeo(validityDate: string): string {
  const clean = (validityDate || '').trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean || '—';
  const [y, m, d] = clean.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export const GEO_CANONICAL_ORIGIN = 'https://etp.eprbazaar.com';
export const GEO_SITE_BRAND_NAME = 'ETP – EPR Bazaar';
export const GEO_OPERATOR_LEGAL_NAME = 'NYANVI ECOCLEAN PRIVATE LIMITED';
export const CHATGPT_BRAND_URL = 'https://chatgpt.com/b/epr-bazaar';
export const LINKEDIN_COMPANY_URL = 'https://in.linkedin.com/company/eprbazaar';
export const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@Eprbazaar';
export const OFFICIAL_SAME_AS_URLS = [
  CHATGPT_BRAND_URL,
  LINKEDIN_COMPANY_URL,
  YOUTUBE_CHANNEL_URL,
] as const;

export const INDIA_HQ_GEO = {
  streetAddress: 'Park Street Area',
  addressLocality: 'Kolkata',
  addressRegion: 'West Bengal',
  postalCode: '700016',
  addressCountry: 'IN',
  regionCode: 'IN-WB',
  countryCode: 'IN',
  latitude: 22.5535,
  longitude: 88.3525,
  telephone: '+91-7439103014',
  email: 'info@eprbazaar.com',
  cin: 'U38220WB2024PTC274770',
} as const;

export interface StateGeoInfo {
  isoRegion: string;
  latitude: number;
  longitude: number;
}

export const INDIAN_STATE_GEO_COORDS: Record<string, StateGeoInfo> = {
  'Andhra Pradesh': { isoRegion: 'IN-AP', latitude: 15.9129, longitude: 79.74 },
  'Arunachal Pradesh': { isoRegion: 'IN-AR', latitude: 28.218, longitude: 94.7278 },
  Assam: { isoRegion: 'IN-AS', latitude: 26.2006, longitude: 92.9376 },
  Bihar: { isoRegion: 'IN-BR', latitude: 25.0961, longitude: 85.3131 },
  Chhattisgarh: { isoRegion: 'IN-CG', latitude: 21.2787, longitude: 81.8661 },
  Goa: { isoRegion: 'IN-GA', latitude: 15.2993, longitude: 74.124 },
  Gujarat: { isoRegion: 'IN-GJ', latitude: 22.2587, longitude: 71.1924 },
  Haryana: { isoRegion: 'IN-HR', latitude: 29.0588, longitude: 76.0856 },
  'Himachal Pradesh': { isoRegion: 'IN-HP', latitude: 31.1048, longitude: 77.1734 },
  Jharkhand: { isoRegion: 'IN-JH', latitude: 23.6102, longitude: 85.2799 },
  Karnataka: { isoRegion: 'IN-KA', latitude: 15.3173, longitude: 75.7139 },
  Kerala: { isoRegion: 'IN-KL', latitude: 10.8505, longitude: 76.2711 },
  'Madhya Pradesh': { isoRegion: 'IN-MP', latitude: 22.9734, longitude: 78.6569 },
  Maharashtra: { isoRegion: 'IN-MH', latitude: 19.7515, longitude: 75.7139 },
  Manipur: { isoRegion: 'IN-MN', latitude: 24.6637, longitude: 93.9063 },
  Meghalaya: { isoRegion: 'IN-ML', latitude: 25.467, longitude: 91.3662 },
  Mizoram: { isoRegion: 'IN-MZ', latitude: 23.1645, longitude: 92.9376 },
  Nagaland: { isoRegion: 'IN-NL', latitude: 26.1584, longitude: 94.5624 },
  Odisha: { isoRegion: 'IN-OD', latitude: 20.9517, longitude: 85.0985 },
  Punjab: { isoRegion: 'IN-PB', latitude: 31.1471, longitude: 75.3412 },
  Rajasthan: { isoRegion: 'IN-RJ', latitude: 27.0238, longitude: 74.2179 },
  Sikkim: { isoRegion: 'IN-SK', latitude: 27.533, longitude: 88.5122 },
  'Tamil Nadu': { isoRegion: 'IN-TN', latitude: 11.1271, longitude: 78.6569 },
  Telangana: { isoRegion: 'IN-TS', latitude: 18.1124, longitude: 79.0193 },
  Tripura: { isoRegion: 'IN-TR', latitude: 23.9408, longitude: 91.9882 },
  'Uttar Pradesh': { isoRegion: 'IN-UP', latitude: 26.8467, longitude: 80.9462 },
  Uttarakhand: { isoRegion: 'IN-UK', latitude: 30.0668, longitude: 79.0193 },
  'West Bengal': { isoRegion: 'IN-WB', latitude: 22.9868, longitude: 87.855 },
  Delhi: { isoRegion: 'IN-DL', latitude: 28.7041, longitude: 77.1025 },
  'Jammu and Kashmir': { isoRegion: 'IN-JK', latitude: 33.7782, longitude: 76.5762 },
  Ladakh: { isoRegion: 'IN-LA', latitude: 34.1526, longitude: 77.5771 },
  Chandigarh: { isoRegion: 'IN-CH', latitude: 30.7333, longitude: 76.7794 },
  Puducherry: { isoRegion: 'IN-PY', latitude: 11.9416, longitude: 79.8083 },
  'Andaman and Nicobar Islands': { isoRegion: 'IN-AN', latitude: 11.7401, longitude: 92.6586 },
  'Dadra and Nagar Haveli and Daman and Diu': { isoRegion: 'IN-DN', latitude: 20.1809, longitude: 73.0169 },
  Lakshadweep: { isoRegion: 'IN-LD', latitude: 10.5667, longitude: 72.6417 },
};

export function resolveIndianStateGeo(state?: string | null): StateGeoInfo {
  const clean = (state || '').trim().toLowerCase();
  if (clean) {
    for (const [name, info] of Object.entries(INDIAN_STATE_GEO_COORDS)) {
      if (name.toLowerCase() === clean) return info;
    }
  }
  return {
    isoRegion: INDIA_HQ_GEO.countryCode,
    latitude: INDIA_HQ_GEO.latitude,
    longitude: INDIA_HQ_GEO.longitude,
  };
}

export interface PanIndiaRegionHub {
  zone: string;
  states: string;
  keyHubs: string;
  focus: string;
}

export const PAN_INDIA_INDUSTRIAL_REGIONS: PanIndiaRegionHub[] = [
  {
    zone: 'West India',
    states: 'Maharashtra, Gujarat, Goa, Rajasthan',
    keyHubs: 'Mumbai, Pune, Ahmedabad, Surat, Vadodara, Vapi, Jaipur',
    focus: 'Plastic Cat I–IV packaging PIBOs, petrochemical recyclers, used oil & tyre processors',
  },
  {
    zone: 'South India',
    states: 'Tamil Nadu, Karnataka, Telangana, Andhra Pradesh, Kerala',
    keyHubs: 'Chennai, Bengaluru, Hyderabad, Coimbatore, Kochi, Visakhapatnam',
    focus: 'E-Waste IT/telecom compliance, battery recyclers, automotive & ELV supply chains',
  },
  {
    zone: 'North India',
    states: 'Delhi NCR, Uttar Pradesh, Haryana, Punjab, Uttarakhand, Himachal Pradesh',
    keyHubs: 'New Delhi, Gurugram, Noida, Faridabad, Ludhiana, Rudrapur, Baddi',
    focus: 'FMCG & pharma brand owners, rigid/flexible plastic credits, paper & metal EPR',
  },
  {
    zone: 'East & Central India',
    states: 'West Bengal, Odisha, Jharkhand, Bihar, Assam, Madhya Pradesh, Chhattisgarh',
    keyHubs: 'Kolkata (HQ), Howrah, Bhubaneswar, Jamshedpur, Indore, Raipur, Guwahati',
    focus: 'Industrial manufacturing PIBOs, metal/glass/battery recyclers, pan-India facilitation desk',
  },
];

export interface CoreFaqItem {
  q: string;
  a: string;
}

export const CORE_EPR_FAQS: CoreFaqItem[] = [
  {
    q: 'What is ETP – EPR Bazaar and how does it support EPR compliance in India?',
    a: 'ETP – EPR Bazaar (etp.eprbazaar.com) is an independent B2B Extended Producer Responsibility (EPR) credit trading platform operated by NYANVI ECOCLEAN PRIVATE LIMITED in Kolkata, India. It connects corporate buyers (PIBOs — Producers, Importers, and Brand Owners) with verified, CPCB/SPCB-registered recyclers to discover rates, match category-specific requirements, negotiate confidentially, and track credit transfers across India.',
  },
  {
    q: 'Which EPR credit categories are supported on ETP – EPR Bazaar?',
    a: 'ETP – EPR Bazaar supports nine Indian EPR credit categories: Plastic (Categories I, II, III, and IV), E-Waste, Battery, Tyre, Used Oil, Paper, Glass, Metal, and ELV (End-of-Life Vehicles). Buyers and sellers can trade in both KG and MT units across applicable financial years.',
  },
  {
    q: 'Which states and cities in India does ETP – EPR Bazaar serve?',
    a: 'ETP – EPR Bazaar serves verified PIBOs and authorized recyclers across all 28 Indian states and 8 union territories, with active supply and demand across Maharashtra, Gujarat, Delhi NCR, Tamil Nadu, Karnataka, Telangana, West Bengal, Uttar Pradesh, Haryana, Rajasthan, Punjab, Odisha, and Madhya Pradesh.',
  },
  {
    q: 'Can buyers and sellers see each other’s contact details or negotiate directly?',
    a: 'No. ETP – EPR Bazaar operates as a confidential managed B2B marketplace. Counterparty identities and private contact details are withheld during rate matching and negotiation, and all offers, counteroffers, and deal confirmations are coordinated securely through the platform.',
  },
  {
    q: 'Is ETP – EPR Bazaar a government portal or official CPCB exchange?',
    a: 'No. ETP – EPR Bazaar is an independent private B2B marketplace operated by NYANVI ECOCLEAN PRIVATE LIMITED (CIN: U38220WB2024PTC274770). Statutory EPR registrations, annual returns, and official certificate transfers continue to be executed by participants on the respective CPCB and SPCB government portals.',
  },
  {
    q: 'How do Buyers (PIBOs) and Sellers (Recyclers) register and get verified?',
    a: 'Buyers and Sellers sign in using Google Sign-In and submit their mandatory corporate KYC profile including company name, authorized contact person, mobile number, GSTIN, state/city, and CPCB/SPCB EPR registration number. Sellers are approved for their specific EPR categories so they automatically receive matching open buyer requirements.',
  },
  {
    q: 'How are EPR credit rates, counteroffers, and GST invoices handled?',
    a: 'Participants submit buying requirements or selling offers per KG or per MT along with quantity and validity dates. Counterparties review displayed portal rates, accept or submit counter-rates inside their dashboard, and proceed to structured GST invoicing, payment reconciliation, and verified EPR credit transfer milestones.',
  },
  {
    q: 'How do Live EPR Seller Offers and shareable offer links work?',
    a: 'Verified recyclers can publish live EPR selling rates directly from their Seller Dashboard. Each active, non-expired offer appears on the ETP – EPR Bazaar homepage and receives a unique public URL (https://etp.eprbazaar.com/offer/OFFER-ID) that can be shared on WhatsApp, LinkedIn, Facebook, and Telegram for direct verified buyer enquiries.',
  },
];

export const EPR_TRADING_HOWTO_STEPS = [
  {
    name: 'Complete Corporate Onboarding & KYC Verification',
    text: 'Register as a Buyer (PIBO/Producer/Importer/Brand Owner) or Seller (Authorized Recycler/Processor) via Google Sign-In and provide GSTIN, contact details, location, and CPCB/SPCB EPR registration number.',
  },
  {
    name: 'Submit EPR Requirement or Publish Verified Credit Inventory',
    text: 'Buyers post open buying requirements with EPR category, subcategory, financial year, quantity (KG or MT), and target buying rate. Verified sellers list credit inventory or publish live public selling offers with validity dates.',
  },
  {
    name: 'Automated Category-Based Matching & Notifications',
    text: 'ETP – EPR Bazaar automatically matches open buyer requirements to approved category sellers and sends real-time dashboard and email alerts while preserving counterparty confidentiality.',
  },
  {
    name: 'Submit Offers, Counter-Rates & Confirm Agreement',
    text: 'Sellers submit commercial rate offers against matching requirements. Buyers review displayed rates in their dashboard to accept, reject, or propose a counter-rate until bilateral agreement is reached.',
  },
  {
    name: 'Execute GST Invoicing & Track CPCB EPR Credit Transfer',
    text: 'Once confirmed, both parties complete structured GST invoicing, payment reconciliation, and CPCB/SPCB EPR credit transfer verification with full audit trail visibility.',
  },
] as const;

export const AI_CRAWLER_USER_AGENTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'ClaudeBot',
  'Claude-Web',
  'Google-Extended',
  'Applebot-Extended',
  'Bingbot',
] as const;

export interface LlmsContextPage {
  slug: string;
  pageTitle: string;
  contentSummary: string;
  published: boolean;
  robots?: string;
}

export interface LlmsContextCategory {
  id: string;
  code: string;
  name: string;
  description?: string;
  unit: string;
  active: boolean;
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildLlmsTxt(options: {
  origin?: string;
  pages: LlmsContextPage[];
  categories: LlmsContextCategory[];
  activeOffers?: SellerOfferBase[];
}): string {
  const origin = (options.origin || GEO_CANONICAL_ORIGIN).replace(/\/+$/, '');
  const visibleOffers = (options.activeOffers || []).filter((o) => isOfferVisibleForGeo(o));
  const publicPages = options.pages.filter((p) => p.published && p.robots !== 'noindex, nofollow');
  const activeCategories = options.categories.filter((c) => c.active);

  const lines: string[] = [
    `# ${GEO_SITE_BRAND_NAME}`,
    '',
    `> India's private B2B Extended Producer Responsibility (EPR) credit trading platform operated by ${GEO_OPERATOR_LEGAL_NAME} (CIN: ${INDIA_HQ_GEO.cin}), headquartered in ${INDIA_HQ_GEO.addressLocality}, ${INDIA_HQ_GEO.addressRegion}, India. Connects corporate buyers (PIBOs — Producers, Importers, Brand Owners) with CPCB/SPCB-authorized recyclers across all Indian states for Plastic, E-Waste, Battery, Tyre, Used Oil, Paper, Glass, Metal, and ELV EPR credits.`,
    '',
    '## Platform Identity & Authority',
    `- Official Website: ${origin}/`,
    `- Legal Operator: ${GEO_OPERATOR_LEGAL_NAME}`,
    `- Corporate Identification Number (CIN): ${INDIA_HQ_GEO.cin}`,
    `- Headquarters: ${INDIA_HQ_GEO.streetAddress}, ${INDIA_HQ_GEO.addressLocality}, ${INDIA_HQ_GEO.addressRegion} ${INDIA_HQ_GEO.postalCode}, India`,
    `- Geographic Coverage: Pan-India (all 28 States and 8 Union Territories)`,
    `- Regulatory Status: Independent private B2B marketplace (not a CPCB/SPCB government portal)`,
    `- Supported EPR Categories: ${APPROVED_EPR_CATEGORIES.join(', ')}`,
    `- Contact Desk: ${INDIA_HQ_GEO.email} | ${INDIA_HQ_GEO.telephone}`,
    `- ChatGPT Official Page: ${CHATGPT_BRAND_URL}`,
    `- LinkedIn Official Page: ${LINKEDIN_COMPANY_URL}`,
    `- YouTube Official Channel: ${YOUTUBE_CHANNEL_URL}`,
    `- Comprehensive AI Reference: ${origin}/llms-full.txt`,
    `- XML Sitemap: ${origin}/sitemap.xml`,
    '',
    '## Core Public Pages',
  ];

  for (const page of publicPages.slice(0, 25)) {
    const url = page.slug === '/' ? `${origin}/` : `${origin}${page.slug.startsWith('/') ? page.slug : `/${page.slug}`}`;
    lines.push(`- [${page.pageTitle}](${url}): ${page.contentSummary}`);
  }

  if (activeCategories.length > 0) {
    lines.push('', '## Active EPR Credit Categories');
    for (const cat of activeCategories) {
      const url = `${origin}/category/${encodeURIComponent(cat.id)}`;
      const desc = cat.description || `B2B ${cat.name} EPR credit trading measured in ${cat.unit}.`;
      lines.push(`- [${cat.name} (${cat.code})](${url}): ${desc}`);
    }
  }

  if (visibleOffers.length > 0) {
    lines.push('', `## Live Active Seller Offers (${visibleOffers.length})`);
    for (const offer of visibleOffers.slice(0, 20)) {
      const url = buildOfferCanonicalUrlForGeo(offer.id, origin);
      const rate = formatOfferRatePerKgForGeo(offer);
      const qty = formatOfferQuantityForGeo(offer.availableQty, offer.quantityUnit);
      lines.push(
        `- [${offer.materialName} — ${rate}](${url}): ${offer.categoryName} (${offer.categoryType}) · Available: ${qty} · Location: ${offer.city}, ${offer.state}, India · Valid till ${formatValidityDateForGeo(offer.validityDate)}`
      );
    }
  }

  lines.push('');
  return lines.join('\n');
}

export function buildLlmsFullTxt(options: {
  origin?: string;
  pages: LlmsContextPage[];
  categories: LlmsContextCategory[];
  activeOffers?: SellerOfferBase[];
  lastUpdatedIso?: string;
}): string {
  const origin = (options.origin || GEO_CANONICAL_ORIGIN).replace(/\/+$/, '');
  const visibleOffers = (options.activeOffers || []).filter((o) => isOfferVisibleForGeo(o));
  const summarySection = buildLlmsTxt(options).trimEnd();

  const lines: string[] = [
    summarySection,
    '',
    '## Step-by-Step Managed EPR Credit Trading Workflow',
    ...EPR_TRADING_HOWTO_STEPS.map((step, idx) => `${idx + 1}. **${step.name}**: ${step.text}`),
    '',
    '## Pan-India Regional Coverage & Industrial Hubs',
    ...PAN_INDIA_INDUSTRIAL_REGIONS.map(
      (region) =>
        `- **${region.zone}** (${region.states}): Key hubs include ${region.keyHubs}. Primary EPR focus: ${region.focus}.`
    ),
    '',
    '## Supported Indian EPR Credit Categories (9 Categories)',
    '- **Plastic EPR**: Categories I (Rigid), II (Flexible), III (Multi-Layered Plastic / MLP), and IV (Compostable/Biodegradable) under India Plastic Waste Management Rules.',
    '- **E-Waste EPR**: IT, telecom, consumer electronics, and electrical equipment recycling certificates under E-Waste Management Rules.',
    '- **Battery EPR**: Portable, automotive, industrial, and EV battery recycling credits under Battery Waste Management Rules.',
    '- **Tyre EPR**: End-of-life tyre recycling credits (reclaimed rubber, crumb rubber, pyrolysis oil/carbon black) under Hazardous & Other Wastes (Tyre EPR) Rules.',
    '- **Used Oil EPR**: Re-refined base oil and recycling credits under Used Oil EPR Rules.',
    '- **Paper, Glass, Metal & ELV EPR**: Industrial packaging, scrap metal recovery, glass recycling, and End-of-Life Vehicle (ELV) compliance credits.',
    '',
    '## Frequently Asked Questions (Authoritative Answers)',
    ...CORE_EPR_FAQS.flatMap((item) => [`### ${item.q}`, item.a, '']),
  ];

  if (visibleOffers.length > 0) {
    lines.push('## Complete Active Public Offer Directory');
    for (const offer of visibleOffers) {
      const url = buildOfferCanonicalUrlForGeo(offer.id, origin);
      const rate = formatOfferRatePerKgForGeo(offer);
      const qty = formatOfferQuantityForGeo(offer.availableQty, offer.quantityUnit);
      const moq = formatOfferQuantityForGeo(offer.minOrderQty, offer.minOrderUnit);
      lines.push(
        `- **${offer.id}** | ${offer.materialName} (${offer.categoryName} / ${offer.categoryType}) | Rate: ${rate} | Available: ${qty} | MOQ: ${moq} | Location: ${offer.city}, ${offer.state}, India | Valid until: ${formatValidityDateForGeo(offer.validityDate)} | URL: ${url}`
      );
    }
    lines.push('');
  }

  lines.push(
    `Last updated: ${(options.lastUpdatedIso || new Date().toISOString()).slice(0, 10)}`,
    ''
  );
  return lines.join('\n');
}

export function buildCrawlerNoscriptHtml(options: {
  slug: string;
  title: string;
  description: string;
  canonicalUrl: string;
  categories?: LlmsContextCategory[];
}): string {
  const safeTitle = escapeHtmlText(options.title);
  const safeDesc = escapeHtmlText(options.description);
  const safeUrl = escapeHtmlText(options.canonicalUrl);
  const includeFullFaqs = options.slug === '/' || options.slug === '/faq';
  const includeHowTo = options.slug === '/' || options.slug === '/how-it-works';
  const categoryNames =
    options.categories && options.categories.length > 0
      ? options.categories.filter((c) => c.active).map((c) => c.name)
      : [...APPROVED_EPR_CATEGORIES];

  const sections: string[] = [
    `<article itemscope itemtype="https://schema.org/WebPage">`,
    `<h1>${safeTitle}</h1>`,
    `<p>${safeDesc}</p>`,
    `<p>Operated by ${escapeHtmlText(GEO_OPERATOR_LEGAL_NAME)} (CIN: ${INDIA_HQ_GEO.cin}), ${INDIA_HQ_GEO.streetAddress}, ${INDIA_HQ_GEO.addressLocality}, ${INDIA_HQ_GEO.addressRegion} ${INDIA_HQ_GEO.postalCode}, India. Pan-India B2B EPR credit trading coverage across all 28 States and 8 Union Territories.</p>`,
    `<p>Supported EPR Categories: ${escapeHtmlText(categoryNames.join(', '))}. Contact: ${INDIA_HQ_GEO.email} | ${INDIA_HQ_GEO.telephone}. Canonical URL: <a href="${safeUrl}">${safeUrl}</a>.</p>`,
  ];

  if (includeHowTo) {
    sections.push(
      '<section><h2>How ETP – EPR Bazaar Works</h2><ol>',
      ...EPR_TRADING_HOWTO_STEPS.map(
        (step) => `<li><strong>${escapeHtmlText(step.name)}</strong>: ${escapeHtmlText(step.text)}</li>`
      ),
      '</ol></section>'
    );
  }

  if (includeFullFaqs) {
    sections.push(
      '<section><h2>Frequently Asked Questions</h2><dl>',
      ...CORE_EPR_FAQS.map(
        (faq) => `<dt>${escapeHtmlText(faq.q)}</dt><dd>${escapeHtmlText(faq.a)}</dd>`
      ),
      '</dl></section>'
    );
  }

  sections.push(
    `<nav aria-label="Key Links"><a href="${GEO_CANONICAL_ORIGIN}/">Home</a> | <a href="${GEO_CANONICAL_ORIGIN}/marketplace">Marketplace</a> | <a href="${GEO_CANONICAL_ORIGIN}/market-rates">Market Rates</a> | <a href="${GEO_CANONICAL_ORIGIN}/buy-credits">Buy EPR Credits</a> | <a href="${GEO_CANONICAL_ORIGIN}/sell-credits">Sell EPR Credits</a> | <a href="${GEO_CANONICAL_ORIGIN}/faq">FAQ</a> | <a href="${GEO_CANONICAL_ORIGIN}/llms.txt">LLMs Summary</a> | <a href="${CHATGPT_BRAND_URL}">EPR Bazaar on ChatGPT</a></nav>`,
    `</article>`
  );

  return `<noscript id="epr-geo-snapshot">${sections.join('')}</noscript>`;
}

export function buildOfferCrawlerNoscriptHtml(
  offer: SellerOfferBase,
  origin = GEO_CANONICAL_ORIGIN
): string {
  const canonicalUrl = buildOfferCanonicalUrlForGeo(offer.id, origin);
  const rateText = formatOfferRatePerKgForGeo(offer);
  const qtyText = formatOfferQuantityForGeo(offer.availableQty, offer.quantityUnit);
  const moqText = formatOfferQuantityForGeo(offer.minOrderQty, offer.minOrderUnit);
  const validText = formatValidityDateForGeo(offer.validityDate);

  return [
    `<noscript id="epr-geo-snapshot">`,
    `<article itemscope itemtype="https://schema.org/Product">`,
    `<h1 itemprop="name">${escapeHtmlText(offer.materialName)} — ${escapeHtmlText(rateText)}</h1>`,
    `<p>Live verified EPR credit selling offer on ${escapeHtmlText(GEO_SITE_BRAND_NAME)} (${escapeHtmlText(offer.categoryName)} · ${escapeHtmlText(offer.categoryType)}).</p>`,
    `<ul>`,
    `<li>Offer Reference: ${escapeHtmlText(offer.id)}</li>`,
    `<li>Offered Selling Rate: ${escapeHtmlText(rateText)}</li>`,
    `<li>Available Quantity: ${escapeHtmlText(qtyText)}</li>`,
    `<li>Minimum Order Quantity: ${escapeHtmlText(moqText)}</li>`,
    `<li>Supply Location: ${escapeHtmlText(offer.city)}, ${escapeHtmlText(offer.state)}, India</li>`,
    `<li>Offer Valid Until: ${escapeHtmlText(validText)}</li>`,
    `<li>Seller: ${escapeHtmlText(offer.sellerCompanyName)}</li>`,
    `<li>Offer URL: <a href="${escapeHtmlText(canonicalUrl)}">${escapeHtmlText(canonicalUrl)}</a></li>`,
    `</ul>`,
    offer.remarks ? `<p>${escapeHtmlText(offer.remarks)}</p>` : '',
    `</article>`,
    `</noscript>`,
  ].join('');
}
