export const APPROVED_EPR_CATEGORIES = [
  'Plastic',
  'E-Waste',
  'Battery',
  'Tyre',
  'Used Oil',
  'Paper',
  'Glass',
  'Metal',
  'ELV',
] as const;

export type ApprovedEprCategory = (typeof APPROVED_EPR_CATEGORIES)[number];

export type RateUnit = 'KG' | 'MT';

export const PLATFORM_MARGIN_KG = 0.1;
export const PLATFORM_MARGIN_MT = 100;

export interface PlatformMarginRateBreakdown {
  base_rate: number;
  rate_unit: RateUnit;
  platform_margin: number;
  display_rate: number;
}

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function normalizeRateUnit(unit?: string | null): RateUnit {
  const normalized = (unit ?? '').trim().toUpperCase();
  if (
    normalized === 'KG' ||
    normalized === 'KGS' ||
    normalized === 'KILOGRAM' ||
    normalized === 'KILOGRAMS' ||
    normalized === 'PER KG' ||
    normalized === '/KG'
  ) {
    return 'KG';
  }
  return 'MT';
}

export function getPlatformMarginForUnit(unit?: string | null): number {
  return normalizeRateUnit(unit) === 'KG' ? PLATFORM_MARGIN_KG : PLATFORM_MARGIN_MT;
}

export function calculateMarginRate(
  baseRate: number,
  unit?: string | null
): PlatformMarginRateBreakdown {
  const rate_unit = normalizeRateUnit(unit);
  const safeBase = Number.isFinite(baseRate) && baseRate >= 0 ? roundCurrency(baseRate) : 0;
  const platform_margin = getPlatformMarginForUnit(rate_unit);
  const display_rate = roundCurrency(safeBase + platform_margin);
  return {
    base_rate: safeBase,
    rate_unit,
    platform_margin,
    display_rate,
  };
}

export function formatRateNumber(rate: number, unit?: string | null): string {
  const safe = Number.isFinite(rate) ? roundCurrency(rate) : 0;
  const normalizedUnit = normalizeRateUnit(unit);
  if (normalizedUnit === 'KG') {
    return safe.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  const hasDecimals = Math.abs(safe - Math.round(safe)) > 0.001;
  return safe.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

export function formatPortalRate(rate: number, unit?: string | null): string {
  const normalizedUnit = normalizeRateUnit(unit);
  return `₹${formatRateNumber(rate, normalizedUnit)}/${normalizedUnit}`;
}

export function formatPortalRateAmount(rate: number, unit?: string | null): string {
  return `₹${formatRateNumber(rate, unit)}`;
}

export function resolveRateBreakdown(
  record: {
    base_rate?: number | null;
    rate_unit?: string | null;
    platform_margin?: number | null;
    display_rate?: number | null;
  },
  fallbackBaseRate: number,
  fallbackUnit?: string | null
): PlatformMarginRateBreakdown {
  const rate_unit = normalizeRateUnit(record.rate_unit ?? fallbackUnit);
  const base_rate =
    typeof record.base_rate === 'number' && Number.isFinite(record.base_rate)
      ? roundCurrency(record.base_rate)
      : roundCurrency(fallbackBaseRate);
  const expectedMargin = getPlatformMarginForUnit(rate_unit);
  const platform_margin =
    typeof record.platform_margin === 'number' && Number.isFinite(record.platform_margin)
      ? roundCurrency(record.platform_margin)
      : expectedMargin;
  const display_rate =
    typeof record.display_rate === 'number' && Number.isFinite(record.display_rate)
      ? roundCurrency(record.display_rate)
      : roundCurrency(base_rate + platform_margin);

  return {
    base_rate,
    rate_unit,
    platform_margin,
    display_rate,
  };
}

export function getVisibleRateForViewer(
  record: {
    base_rate?: number | null;
    rate_unit?: string | null;
    platform_margin?: number | null;
    display_rate?: number | null;
  },
  fallbackBaseRate: number,
  fallbackUnit: string | null | undefined,
  viewerRole: 'submitter' | 'counterparty' | 'admin'
): number {
  const breakdown = resolveRateBreakdown(record, fallbackBaseRate, fallbackUnit);
  return viewerRole === 'submitter' ? breakdown.base_rate : breakdown.display_rate;
}

const CATEGORY_MATCHERS: Array<{ group: ApprovedEprCategory; patterns: RegExp[] }> = [
  { group: 'Plastic', patterns: [/\bplastic\b/i, /\bcat-plastic\b/i, /\bpolymer\b/i, /\bmlp\b/i] },
  { group: 'E-Waste', patterns: [/\be[\s-]?waste\b/i, /\belectronic\b/i, /\bcat-ewaste\b/i] },
  { group: 'Battery', patterns: [/\bbattery\b/i, /\bbatteries\b/i, /\bcat-battery\b/i] },
  { group: 'Tyre', patterns: [/\btyre\b/i, /\btire\b/i, /\bcat-tyre\b/i] },
  { group: 'Used Oil', patterns: [/\bused\s*oil\b/i, /\blube\s*oil\b/i, /\bcat-oil\b/i, /\boil\b/i] },
  { group: 'Paper', patterns: [/\bpaper\b/i, /\bcardboard\b/i, /\bcat-paper\b/i] },
  { group: 'Glass', patterns: [/\bglass\b/i, /\bcat-glass\b/i] },
  { group: 'Metal', patterns: [/\bmetal\b/i, /\bsteel\b/i, /\baluminium\b/i, /\baluminum\b/i, /\bcat-metal\b/i] },
  { group: 'ELV', patterns: [/\belv\b/i, /end[\s-]*of[\s-]*life[\s-]*vehicle/i, /\bcat-elv\b/i] },
];

export function resolveEprCategoryGroup(categoryNameOrId?: string | null): ApprovedEprCategory | null {
  const raw = (categoryNameOrId ?? '').trim();
  if (!raw) return null;

  const exact = APPROVED_EPR_CATEGORIES.find(
    (category) => category.toLowerCase() === raw.toLowerCase()
  );
  if (exact) return exact;

  for (const matcher of CATEGORY_MATCHERS) {
    if (matcher.patterns.some((pattern) => pattern.test(raw))) {
      return matcher.group;
    }
  }
  return null;
}

export function normalizeApprovedEprCategories(categories?: readonly string[] | null): ApprovedEprCategory[] {
  if (!Array.isArray(categories)) return [];
  const seen = new Set<ApprovedEprCategory>();
  for (const entry of categories) {
    const resolved = resolveEprCategoryGroup(entry);
    if (resolved) {
      seen.add(resolved);
    }
  }
  return APPROVED_EPR_CATEGORIES.filter((cat) => seen.has(cat));
}

export function getSellerApprovedCategoryGroups(
  seller: { approvedEprCategories?: string[] | null; dealingCategories?: string[] | null } | null | undefined
): ApprovedEprCategory[] {
  if (!seller) return [];
  if (Array.isArray(seller.approvedEprCategories)) {
    return normalizeApprovedEprCategories(seller.approvedEprCategories);
  }
  return [];
}

export function isRequirementOpenForMatching(status?: string | null): boolean {
  return status === 'Open' || status === 'Active' || status === 'Partially Matched';
}

export function sellerCanViewRequirement(
  seller: { approvedEprCategories?: string[] | null; dealingCategories?: string[] | null } | null | undefined,
  requirement: {
    status?: string | null;
    eprCategoryGroup?: string | null;
    categoryName?: string | null;
    categoryId?: string | null;
  }
): boolean {
  if (!isRequirementOpenForMatching(requirement.status)) return false;
  const approvedGroups = getSellerApprovedCategoryGroups(seller);
  if (approvedGroups.length === 0) return false;

  const reqGroup =
    resolveEprCategoryGroup(requirement.eprCategoryGroup) ??
    resolveEprCategoryGroup(requirement.categoryName) ??
    resolveEprCategoryGroup(requirement.categoryId);

  if (!reqGroup) return false;
  return approvedGroups.includes(reqGroup);
}
