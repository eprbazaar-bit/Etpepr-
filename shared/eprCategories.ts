export const APPROVED_EPR_CATEGORIES = [
  'Plastic',
  'E-Waste',
  'Battery',
  'Tyre',
  'Used Oil',
  'Non-Ferrous Metal',
  'Paper',
  'Glass',
  'Metal',
  'ELV',
] as const;

export type ApprovedEprCategory = (typeof APPROVED_EPR_CATEGORIES)[number];

export interface StandardEprCategoryDefinition {
  id: string;
  code: string;
  name: string;
  shortName: string;
  canonicalGroup: ApprovedEprCategory;
  unit: 'MT' | 'KL' | 'Units';
  financialYears: string[];
  description: string;
  defaultSubcategories: string[];
}

export const STANDARD_EPR_CATEGORY_CATALOG: StandardEprCategoryDefinition[] = [
  {
    id: 'cat_plastic',
    code: 'PLASTIC-EPR',
    name: 'Plastic',
    shortName: 'Plastic',
    canonicalGroup: 'Plastic',
    unit: 'MT',
    financialYears: ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'],
    description: 'Plastic Packaging EPR credits across Rigid, Flexible, MLP, and Compostable categories.',
    defaultSubcategories: [
      'Category I – Rigid Plastic',
      'Category II – Flexible Plastic',
      'Category III – Multi-layered Plastic (MLP)',
      'Category IV – Compostable Plastic',
    ],
  },
  {
    id: 'cat_ewaste',
    code: 'EWASTE-EPR',
    name: 'E-Waste',
    shortName: 'E-Waste',
    canonicalGroup: 'E-Waste',
    unit: 'MT',
    financialYears: ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'],
    description: 'Electronic & Electrical Equipment (EEE) EPR recycling certificates.',
    defaultSubcategories: ['IT & Telecom Equipment', 'Consumer Electricals & Electronics', 'Large Appliances', 'Solar PV & Lighting'],
  },
  {
    id: 'cat_battery',
    code: 'BATTERY-EPR',
    name: 'Battery',
    shortName: 'Battery',
    canonicalGroup: 'Battery',
    unit: 'MT',
    financialYears: ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'],
    description: 'Battery Waste Management Rules EPR credits for Portable, Automotive, EV, and Industrial batteries.',
    defaultSubcategories: ['Portable Batteries', 'Automotive Batteries', 'EV Batteries', 'Industrial Batteries'],
  },
  {
    id: 'cat_tyre',
    code: 'TYRE-EPR',
    name: 'Tyre',
    shortName: 'Tyre',
    canonicalGroup: 'Tyre',
    unit: 'MT',
    financialYears: ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'],
    description: 'Waste Tyre EPR certificates (Reclaimed Rubber, Crumb Rubber, Pyrolysis Oil & Char).',
    defaultSubcategories: ['Reclaimed Rubber', 'Crumb Rubber', 'Crumb Rubber Modified Bitumen', 'Recovered Carbon Black'],
  },
  {
    id: 'cat_used_oil',
    code: 'USEDOIL-EPR',
    name: 'Used Oil',
    shortName: 'Used Oil',
    canonicalGroup: 'Used Oil',
    unit: 'KL',
    financialYears: ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'],
    description: 'Used Oil Re-refining & Co-processing EPR credits under Hazardous Waste Rules.',
    defaultSubcategories: ['Re-refined Base Oil', 'Re-refined Lubricating Oil', 'Energy Recovery / Co-processing'],
  },
  {
    id: 'cat_non_ferrous_metal',
    code: 'NFMETAL-EPR',
    name: 'Non-Ferrous Metal',
    shortName: 'Non-Ferrous',
    canonicalGroup: 'Non-Ferrous Metal',
    unit: 'MT',
    financialYears: ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'],
    description: 'Non-ferrous metal scrap & EPR recovery credits (Aluminium, Copper, Zinc, Lead, Brass).',
    defaultSubcategories: ['Aluminium', 'Copper', 'Zinc', 'Lead & Brass'],
  },
  {
    id: 'cat_paper',
    code: 'PAPER-EPR',
    name: 'Paper',
    shortName: 'Paper',
    canonicalGroup: 'Paper',
    unit: 'MT',
    financialYears: ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'],
    description: 'Paper, cardboard, and kraft packaging EPR recycling credits.',
    defaultSubcategories: ['Corrugated Boxes / OCC', 'Kraft & Packaging Paper', 'Mixed Waste Paper'],
  },
  {
    id: 'cat_glass',
    code: 'GLASS-EPR',
    name: 'Glass',
    shortName: 'Glass',
    canonicalGroup: 'Glass',
    unit: 'MT',
    financialYears: ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'],
    description: 'Post-consumer glass bottle, jar, and cullet EPR recycling credits.',
    defaultSubcategories: ['Flint / Clear Glass', 'Amber Glass', 'Green & Mixed Cullet'],
  },
  {
    id: 'cat_metal',
    code: 'METAL-EPR',
    name: 'Metal',
    shortName: 'Metal',
    canonicalGroup: 'Metal',
    unit: 'MT',
    financialYears: ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'],
    description: 'Ferrous & metal packaging / industrial scrap EPR recovery credits.',
    defaultSubcategories: ['Ferrous / Steel Scrap', 'Tinplate & Metal Cans', 'Industrial Metal Packaging'],
  },
  {
    id: 'cat_elv',
    code: 'ELV-EPR',
    name: 'ELV',
    shortName: 'ELV',
    canonicalGroup: 'ELV',
    unit: 'MT',
    financialYears: ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'],
    description: 'End-of-Life Vehicles (ELV) steel & registered vehicle scrapping EPR credits.',
    defaultSubcategories: ['Passenger Vehicles (PV)', 'Commercial Vehicles (CV)', 'Two-Wheelers & Three-Wheelers'],
  },
];

export const STANDARD_EPR_CATEGORY_IDS = STANDARD_EPR_CATEGORY_CATALOG.map((c) => c.id);

export function normalizeEprCategory(raw?: string | null): ApprovedEprCategory | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (!cleaned) return null;

  if (cleaned === 'elv' || cleaned.includes('end of life vehicle') || cleaned.includes('cat elv')) {
    return 'ELV';
  }
  if (
    cleaned.includes('non ferrous') ||
    cleaned.includes('nonferrous') ||
    cleaned.includes('nfmetal') ||
    cleaned === 'non ferrous metal'
  ) {
    return 'Non-Ferrous Metal';
  }
  if (cleaned.includes('plastic')) return 'Plastic';
  if (cleaned.includes('e waste') || cleaned.includes('ewaste') || cleaned.includes('electronic')) {
    return 'E-Waste';
  }
  if (cleaned.includes('battery') || cleaned.includes('batteries')) return 'Battery';
  if (cleaned.includes('tyre') || cleaned.includes('tire')) return 'Tyre';
  if (cleaned.includes('used oil') || cleaned.includes('usedoil') || cleaned.includes('waste oil')) {
    return 'Used Oil';
  }
  if (cleaned.includes('paper') || cleaned.includes('cardboard')) return 'Paper';
  if (cleaned.includes('glass') || cleaned.includes('cullet')) return 'Glass';
  if (cleaned === 'metal' || cleaned.includes('cat metal') || cleaned.includes('metal epr') || cleaned.includes('ferrous')) {
    return 'Metal';
  }
  return null;
}

export function resolveEprCategoryGroup(
  categoryId?: string | null,
  categoryName?: string | null,
  explicitEprCategory?: string | null
): ApprovedEprCategory {
  return (
    normalizeEprCategory(explicitEprCategory) ||
    normalizeEprCategory(categoryName) ||
    normalizeEprCategory(categoryId) ||
    'Plastic'
  );
}

export function normalizeCategoryList(items?: string[] | null): ApprovedEprCategory[] {
  if (!Array.isArray(items)) return [];
  const set = new Set<ApprovedEprCategory>();
  for (const item of items) {
    const normalized = normalizeEprCategory(item);
    if (normalized) set.add(normalized);
  }
  return APPROVED_EPR_CATEGORIES.filter((c) => set.has(c));
}

export function getSellerEffectiveApprovedCategories(seller?: {
  approvedCategories?: string[];
  dealingCategories?: string[];
} | null): ApprovedEprCategory[] {
  if (!seller) return [];
  const fromApproved = normalizeCategoryList(seller.approvedCategories);
  if (fromApproved.length > 0) return fromApproved;
  return normalizeCategoryList(seller.dealingCategories);
}

export function doesSellerMatchRequirementCategory(
  seller: { approvedCategories?: string[]; dealingCategories?: string[] } | null | undefined,
  requirement: { categoryId?: string; categoryName?: string; eprCategory?: string }
): boolean {
  if (!seller) return false;
  const targetGroup = resolveEprCategoryGroup(
    requirement.categoryId,
    requirement.categoryName,
    requirement.eprCategory
  );
  const sellerApproved = getSellerEffectiveApprovedCategories(seller);
  if (sellerApproved.includes(targetGroup)) return true;

  const rawApproved = new Set(
    [...(seller.approvedCategories || []), ...(seller.dealingCategories || [])]
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean)
  );
  if (requirement.categoryId && rawApproved.has(requirement.categoryId.trim().toLowerCase())) {
    return true;
  }
  if (requirement.categoryName && rawApproved.has(requirement.categoryName.trim().toLowerCase())) {
    return true;
  }
  return false;
}

export function isRequirementOpenStatus(status?: string | null): boolean {
  return status === 'Open' || status === 'Active' || status === 'Partially Matched';
}
