import { ResolvedSeoMetadata } from '../../shared/seoEngine';
import { INDIA_HQ_GEO } from '../../shared/geoOptimization';

function upsertMetaByName(name: string, content: string): void {
  let el = document.head.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMetaByName(name: string): void {
  document.head.querySelector(`meta[name="${name}"]`)?.remove();
}

function upsertMetaByProperty(property: string, content: string): void {
  let el = document.head.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('property', property);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertHreflangLink(hreflang: string, href: string): void {
  let link = document.head.querySelector(
    `link[rel="alternate"][hreflang="${hreflang}"]`
  ) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', hreflang);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function removeHreflangLink(hreflang: string): void {
  document.head.querySelector(`link[rel="alternate"][hreflang="${hreflang}"]`)?.remove();
}

function upsertStructuredData(nodes: Record<string, unknown>[]): void {
  const existing = document.getElementById('epr-seo-jsonld');
  if (!nodes || nodes.length === 0) {
    if (existing) existing.remove();
    return;
  }
  let script = existing as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'epr-seo-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(nodes.length === 1 ? nodes[0] : nodes);
}

export function applyResolvedSeoToDocument(meta: ResolvedSeoMetadata): void {
  if (typeof document === 'undefined') return;
  const isIndexable = meta.robots === 'index, follow';

  if (!document.documentElement.lang) {
    document.documentElement.lang = 'en-IN';
  }
  document.title = meta.seoTitle;
  upsertMetaByName('description', meta.metaDescription);
  upsertMetaByName('robots', meta.robots);
  upsertCanonicalLink(meta.canonicalUrl);

  if (isIndexable) {
    upsertMetaByName(
      'googlebot',
      'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1'
    );
    upsertMetaByName('geo.region', INDIA_HQ_GEO.countryCode);
    upsertMetaByName(
      'geo.placename',
      `${INDIA_HQ_GEO.addressLocality}, ${INDIA_HQ_GEO.addressRegion}, India`
    );
    upsertMetaByName('geo.position', `${INDIA_HQ_GEO.latitude};${INDIA_HQ_GEO.longitude}`);
    upsertMetaByName('ICBM', `${INDIA_HQ_GEO.latitude}, ${INDIA_HQ_GEO.longitude}`);
    upsertHreflangLink('en-IN', meta.canonicalUrl);
    upsertHreflangLink('x-default', meta.canonicalUrl);
  } else {
    removeMetaByName('googlebot');
    removeMetaByName('geo.region');
    removeMetaByName('geo.placename');
    removeMetaByName('geo.position');
    removeMetaByName('ICBM');
    removeHreflangLink('en-IN');
    removeHreflangLink('x-default');
  }

  upsertMetaByProperty('og:locale', 'en_IN');
  upsertMetaByProperty('og:title', meta.ogTitle);
  upsertMetaByProperty('og:description', meta.ogDescription);
  upsertMetaByProperty('og:type', meta.ogType);
  upsertMetaByProperty('og:url', meta.canonicalUrl);
  upsertMetaByProperty('og:site_name', meta.ogSiteName);
  upsertMetaByProperty('og:image', meta.ogImage);

  upsertMetaByName('twitter:card', meta.twitterCard);
  upsertMetaByName('twitter:title', meta.twitterTitle);
  upsertMetaByName('twitter:description', meta.twitterDescription);
  upsertMetaByName('twitter:image', meta.twitterImage);

  upsertStructuredData(meta.structuredData);
}
