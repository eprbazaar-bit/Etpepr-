import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApiApp } from '../server.ts';
import {
  injectOfferSeoIntoHtml,
  injectSeoIntoHtml,
  loadSeoCatalogSnapshot,
} from '../server/seoRoutes.ts';
import type { SeoDataStore } from '../server/seoRoutes.ts';
import type { OfferReadStore } from '../server/offerService.ts';
import { CANONICAL_ORIGIN, DEFAULT_PUBLIC_SEO_PAGES } from '../shared/seoEngine.ts';
import type { CategorySeoInput } from '../shared/seoEngine.ts';
import type { SellerOfferBase } from '../shared/sellerOffers.ts';
import {
  CHATGPT_BRAND_URL,
  CORE_EPR_FAQS,
  INDIA_HQ_GEO,
  resolveIndianStateGeo,
} from '../shared/geoOptimization.ts';

function getFutureDateIso(daysAhead = 30): string {
  const dt = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

function getPastDateIso(daysBehind = 10): string {
  const dt = new Date(Date.now() - daysBehind * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

const SAMPLE_CATEGORIES: CategorySeoInput[] = [
  {
    id: 'plastic-epr',
    code: 'PLASTIC',
    name: 'Plastic EPR Credits',
    shortName: 'Plastic',
    description: 'Cat I–IV plastic waste recycling certificates across India.',
    unit: 'MT',
    active: true,
    updatedAtIso: '2026-04-01T00:00:00.000Z',
  },
  {
    id: 'ewaste-epr',
    code: 'EWASTE',
    name: 'E-Waste EPR Credits',
    shortName: 'E-Waste',
    description: 'CPCB-authorized electronic waste EPR recycling credits.',
    unit: 'MT',
    active: true,
    updatedAtIso: '2026-04-01T00:00:00.000Z',
  },
];

const ACTIVE_GUJARAT_OFFER: SellerOfferBase = {
  id: 'OFFER-GEO-2026-001',
  sellerUid: 'seller-uid-geo-1',
  sellerCompanyId: 'SLR-GEO-1',
  sellerCompanyName: 'GreenCycle Polymers Pvt Ltd',
  sellerVerification: 'Verified',
  categoryId: 'plastic-epr',
  categoryName: 'Plastic EPR Credits',
  materialName: 'Cat II Flexible Plastic Credits',
  categoryType: 'Recycling',
  availableQty: 25000,
  quantityUnit: 'KG',
  sellingRatePerKg: 7.5,
  base_rate: 7.5,
  rate_unit: 'KG',
  platform_margin: 0.1,
  display_rate: 7.6,
  minOrderQty: 2000,
  minOrderUnit: 'KG',
  state: 'Gujarat',
  city: 'Ahmedabad',
  validityDate: getFutureDateIso(45),
  remarks: 'Immediate CPCB portal credit transfer from Ahmedabad facility.',
  status: 'Active',
};

const EXPIRED_OFFER: SellerOfferBase = {
  ...ACTIVE_GUJARAT_OFFER,
  id: 'OFFER-GEO-EXPIRED-002',
  materialName: 'Expired Rigid Plastic Credits',
  validityDate: getPastDateIso(15),
  status: 'Active',
};

const DEACTIVATED_OFFER: SellerOfferBase = {
  ...ACTIVE_GUJARAT_OFFER,
  id: 'OFFER-GEO-INACTIVE-003',
  materialName: 'Deactivated Tyre Credits',
  status: 'Deactivated',
};

const SAMPLE_HTML_SHELL = `<!doctype html>
<html lang="en-IN">
  <head>
    <meta charset="UTF-8" />
    <title>Placeholder</title>
    <meta name="description" content="Placeholder" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="https://etp.eprbazaar.com/" />
  </head>
  <body>
    <div id="root">Loading EPR Bazaar...</div>
  </body>
</html>`;

function createMockSeoStore(): SeoDataStore {
  return {
    listSeoPages: async () => DEFAULT_PUBLIC_SEO_PAGES,
    listActiveCategories: async () => SAMPLE_CATEGORIES,
    getLastUpdatedIso: async () => '2026-04-15T00:00:00.000Z',
    isAdminUser: async () => false,
  };
}

function createMockOfferStore(): OfferReadStore {
  const all = [ACTIVE_GUJARAT_OFFER, EXPIRED_OFFER, DEACTIVATED_OFFER];
  return {
    listPublicActiveOffers: async () => all,
    getOfferById: async (id: string) => all.find((o) => o.id === id) || null,
  };
}

async function startTestServer() {
  const app = createApiApp({
    getSeoStore: createMockSeoStore,
    getOfferStore: createMockOfferStore,
  });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

test('GEO HTTP endpoints: /llms.txt, /.well-known/llms.txt, and /llms-full.txt expose structured India EPR context and display_rate only', async () => {
  const srv = await startTestServer();
  try {
    const [llmsRes, wellKnownRes, llmsFullRes] = await Promise.all([
      fetch(`${srv.baseUrl}/llms.txt`),
      fetch(`${srv.baseUrl}/.well-known/llms.txt`),
      fetch(`${srv.baseUrl}/llms-full.txt`),
    ]);

    assert.equal(llmsRes.status, 200);
    assert.equal(wellKnownRes.status, 200);
    assert.equal(llmsFullRes.status, 200);

    assert.match(llmsRes.headers.get('content-type') || '', /text\/plain/i);
    assert.match(llmsFullRes.headers.get('content-type') || '', /text\/plain/i);

    const llmsText = await llmsRes.text();
    const wellKnownText = await wellKnownRes.text();
    const llmsFullText = await llmsFullRes.text();

    assert.equal(llmsText, wellKnownText);
    assert.ok(llmsText.includes('# ETP – EPR Bazaar'));
    assert.ok(llmsText.includes('NYANVI ECOCLEAN PRIVATE LIMITED'));
    assert.ok(llmsText.includes(INDIA_HQ_GEO.cin));
    assert.ok(llmsText.includes(`${CANONICAL_ORIGIN}/llms-full.txt`));
    assert.ok(llmsText.includes(CHATGPT_BRAND_URL));
    assert.ok(llmsText.includes('Plastic, E-Waste, Battery, Tyre, Used Oil, Paper, Glass, Metal, ELV'));

    // Live active offer uses display_rate (7.60/KG), never base_rate (7.50) or margin internals
    assert.ok(llmsText.includes('Cat II Flexible Plastic Credits'));
    assert.ok(llmsText.includes('7.60/KG'));
    assert.ok(llmsText.includes(`${CANONICAL_ORIGIN}/offer/OFFER-GEO-2026-001`));
    assert.ok(!llmsText.includes('7.50/KG'), 'must not leak seller base_rate');
    assert.ok(!llmsText.includes('platform_margin'), 'must not leak margin metadata');
    assert.ok(!llmsText.includes('seller-uid-geo-1'), 'must not leak private seller UID');

    // Expired and deactivated offers must be excluded
    assert.ok(!llmsText.includes('OFFER-GEO-EXPIRED-002'));
    assert.ok(!llmsText.includes('OFFER-GEO-INACTIVE-003'));

    // Full version includes HowTo steps, Pan-India hubs, and authoritative FAQs
    assert.ok(llmsFullText.includes('## Step-by-Step Managed EPR Credit Trading Workflow'));
    assert.ok(llmsFullText.includes('## Pan-India Regional Coverage & Industrial Hubs'));
    assert.ok(llmsFullText.includes('## Frequently Asked Questions (Authoritative Answers)'));
    assert.ok(llmsFullText.includes(CORE_EPR_FAQS[0].q));
    assert.ok(llmsFullText.includes('## Complete Active Public Offer Directory'));
    assert.ok(llmsFullText.includes('OFFER-GEO-2026-001'));
  } finally {
    await srv.close();
  }
});

test('robots.txt explicitly welcomes major AI search crawlers while keeping private portals disallowed', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/robots.txt`);
    assert.equal(res.status, 200);
    const body = await res.text();

    for (const bot of [
      'GPTBot',
      'OAI-SearchBot',
      'ChatGPT-User',
      'PerplexityBot',
      'ClaudeBot',
      'Google-Extended',
      'Applebot-Extended',
    ]) {
      assert.ok(body.includes(`User-agent: ${bot}`), `robots.txt should include ${bot}`);
    }

    assert.ok(body.includes('Allow: /llms.txt'));
    assert.ok(body.includes('Allow: /llms-full.txt'));
    assert.ok(body.includes('Disallow: /api/'));
    assert.ok(body.includes('Disallow: /admin'));
    assert.ok(body.includes('Disallow: /buyer'));
    assert.ok(body.includes('Disallow: /seller'));
    assert.ok(body.includes('Disallow: /facilitator'));
    assert.ok(body.includes('Disallow: /login'));
  } finally {
    await srv.close();
  }
});

test('injectSeoIntoHtml emits India geo meta tags, hreflang, rich JSON-LD entity graph, and noscript snapshot on public routes only', async () => {
  const snapshot = await loadSeoCatalogSnapshot({ customStore: createMockSeoStore() });

  // Homepage
  const homeHtml = injectSeoIntoHtml(SAMPLE_HTML_SHELL, '/', snapshot);
  assert.ok(homeHtml.includes('<meta name="robots" content="index, follow" />'));
  assert.ok(
    homeHtml.includes(
      '<meta name="googlebot" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />'
    )
  );
  assert.ok(homeHtml.includes('<meta name="geo.region" content="IN" />'));
  assert.ok(homeHtml.includes('<meta name="geo.placename" content="Kolkata, West Bengal, India" />'));
  assert.ok(homeHtml.includes(`<meta name="geo.position" content="${INDIA_HQ_GEO.latitude};${INDIA_HQ_GEO.longitude}" />`));
  assert.ok(homeHtml.includes(`<meta name="ICBM" content="${INDIA_HQ_GEO.latitude}, ${INDIA_HQ_GEO.longitude}" />`));
  assert.ok(homeHtml.includes('<meta property="og:locale" content="en_IN" />'));
  assert.ok(homeHtml.includes('<link rel="alternate" hreflang="en-IN" href="https://etp.eprbazaar.com/" />'));
  assert.ok(homeHtml.includes('<link rel="alternate" hreflang="x-default" href="https://etp.eprbazaar.com/" />'));
  assert.ok(homeHtml.includes('<link rel="alternate" type="text/plain" title="LLMs Context" href="https://etp.eprbazaar.com/llms.txt" />'));
  assert.ok(homeHtml.includes('<noscript id="epr-geo-snapshot">'));

  // Parse JSON-LD on homepage
  const jsonLdMatch = homeHtml.match(/<script id="epr-seo-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jsonLdMatch, 'homepage JSON-LD script must exist');
  const homeGraph = JSON.parse(jsonLdMatch[1]) as Array<Record<string, unknown>>;
  const orgNode = homeGraph.find((n) => n['@type'] === 'Organization');
  const faqNode = homeGraph.find((n) => n['@type'] === 'FAQPage');
  assert.ok(orgNode, 'Organization schema node must exist');
  assert.ok(Array.isArray(orgNode.sameAs) && orgNode.sameAs.includes(CHATGPT_BRAND_URL));
  assert.equal((orgNode.geo as Record<string, unknown>)['@type'], 'GeoCoordinates');
  assert.equal((orgNode.areaServed as Record<string, unknown>).name, 'India');
  assert.ok(homeHtml.includes(CHATGPT_BRAND_URL));
  assert.ok(faqNode, 'FAQPage schema node must exist on homepage');
  assert.equal((faqNode.mainEntity as unknown[]).length, CORE_EPR_FAQS.length);

  // /how-it-works includes HowTo schema
  const howItWorksHtml = injectSeoIntoHtml(SAMPLE_HTML_SHELL, '/how-it-works', snapshot);
  const howMatch = howItWorksHtml.match(/<script id="epr-seo-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(howMatch);
  const howGraph = JSON.parse(howMatch[1]) as Array<Record<string, unknown>>;
  assert.ok(howGraph.some((n) => n['@type'] === 'HowTo'));

  // /market-rates includes Dataset schema with India spatialCoverage
  const ratesHtml = injectSeoIntoHtml(SAMPLE_HTML_SHELL, '/market-rates', snapshot);
  const ratesMatch = ratesHtml.match(/<script id="epr-seo-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ratesMatch);
  const ratesGraph = JSON.parse(ratesMatch[1]) as Array<Record<string, unknown>>;
  const datasetNode = ratesGraph.find((n) => n['@type'] === 'Dataset');
  assert.ok(datasetNode);
  assert.equal((datasetNode.spatialCoverage as Record<string, unknown>).name, 'India');

  // Restricted route (/login and /admin) must NOT emit noscript snapshot, googlebot max-snippet, hreflang, or JSON-LD
  for (const restrictedPath of ['/login', '/admin']) {
    const restrictedHtml = injectSeoIntoHtml(SAMPLE_HTML_SHELL, restrictedPath, snapshot);
    assert.ok(restrictedHtml.includes('<meta name="robots" content="noindex, nofollow" />'));
    assert.ok(!restrictedHtml.includes('epr-seo-jsonld'));
    assert.ok(!restrictedHtml.includes('epr-geo-snapshot'));
    assert.ok(!restrictedHtml.includes('name="googlebot"'));
    assert.ok(!restrictedHtml.includes('hreflang="en-IN"'));
  }
});

test('injectOfferSeoIntoHtml emits state-specific geo tags, Offer GeoCoordinates, and display_rate noscript snapshot', () => {
  const gujaratGeo = resolveIndianStateGeo('Gujarat');
  const html = injectOfferSeoIntoHtml(SAMPLE_HTML_SHELL, ACTIVE_GUJARAT_OFFER, ACTIVE_GUJARAT_OFFER.id, {
    canonicalOrigin: CANONICAL_ORIGIN,
  });

  assert.ok(html.includes(`<meta name="geo.region" content="${gujaratGeo.isoRegion}" />`));
  assert.ok(html.includes('<meta name="geo.placename" content="Ahmedabad, Gujarat, India" />'));
  assert.ok(html.includes(`<meta name="geo.position" content="${gujaratGeo.latitude};${gujaratGeo.longitude}" />`));
  assert.ok(html.includes('<link rel="alternate" hreflang="en-IN" href="https://etp.eprbazaar.com/offer/OFFER-GEO-2026-001" />'));
  assert.ok(html.includes('<noscript id="epr-geo-snapshot">'));
  assert.ok(html.includes('7.60/KG'));
  assert.ok(!html.includes('7.50/KG'), 'offer noscript snapshot must use display_rate');

  const jsonLdMatch = html.match(/<script id="epr-seo-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jsonLdMatch);
  const nodes = JSON.parse(jsonLdMatch[1]) as Array<Record<string, unknown>>;
  assert.equal(nodes.length, 2);
  const productNode = nodes[0];
  const offersNode = productNode.offers as Record<string, unknown>;
  assert.equal((offersNode.areaServed as Record<string, unknown>).name, 'India');
  const place = offersNode.availableAtOrFrom as Record<string, unknown>;
  assert.equal((place.geo as Record<string, unknown>).latitude, gujaratGeo.latitude);
  assert.equal((place.address as Record<string, unknown>).addressRegion, 'Gujarat');

  // Expired offer must be noindex with no geo snapshot
  const expiredHtml = injectOfferSeoIntoHtml(SAMPLE_HTML_SHELL, EXPIRED_OFFER, EXPIRED_OFFER.id, {
    canonicalOrigin: CANONICAL_ORIGIN,
  });
  assert.ok(expiredHtml.includes('<meta name="robots" content="noindex, nofollow" />'));
  assert.ok(!expiredHtml.includes('epr-geo-snapshot'));
});
