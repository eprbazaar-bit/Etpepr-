import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  APPROVED_EPR_CATEGORIES,
  PLATFORM_MARGIN_KG,
  PLATFORM_MARGIN_MT,
  calculateMarginRate,
  formatPortalRate,
  getSellerApprovedCategoryGroups,
  getVisibleRateForViewer,
  isRequirementOpenForMatching,
  normalizeApprovedEprCategories,
  resolveEprCategoryGroup,
  resolveRateBreakdown,
  sellerCanViewRequirement,
} from '../shared/platformMargin.ts';
import {
  buildOfferSeoMetadata,
  buildSocialShareLinks,
  getSellerOfferBaseRate,
  getSellerOfferDisplayRate,
} from '../shared/sellerOffers.ts';
import type { SellerOfferBase } from '../shared/sellerOffers.ts';
import { buildListingEmailContent } from '../server/emailTemplates.ts';

describe('Platform Margin Calculation & Formatting Rules', () => {
  it('adds +0.10 per KG so 1.20/kg becomes 1.30/kg for counterparties', () => {
    const breakdown = calculateMarginRate(1.2, 'KG');
    assert.equal(breakdown.base_rate, 1.2);
    assert.equal(breakdown.rate_unit, 'KG');
    assert.equal(breakdown.platform_margin, PLATFORM_MARGIN_KG);
    assert.equal(breakdown.display_rate, 1.3);
    assert.equal(formatPortalRate(breakdown.base_rate, 'KG'), '₹1.20/KG');
    assert.equal(formatPortalRate(breakdown.display_rate, 'KG'), '₹1.30/KG');
  });

  it('adds +100 per MT so 1200/MT becomes 1300/MT for counterparties', () => {
    const breakdown = calculateMarginRate(1200, 'MT');
    assert.equal(breakdown.base_rate, 1200);
    assert.equal(breakdown.rate_unit, 'MT');
    assert.equal(breakdown.platform_margin, PLATFORM_MARGIN_MT);
    assert.equal(breakdown.display_rate, 1300);
    assert.equal(formatPortalRate(breakdown.display_rate, 'MT'), '₹1,300/MT');

    const fractionalMt = calculateMarginRate(1200.5, 'MT');
    assert.equal(fractionalMt.display_rate, 1300.5);
    assert.equal(formatPortalRate(fractionalMt.display_rate, 'MT'), '₹1,300.50/MT');
  });

  it('applies the same +0.10/KG and +100/MT markup rule to rate counter-offers', () => {
    const counterKg = calculateMarginRate(1.15, 'KG');
    assert.equal(counterKg.base_rate, 1.15);
    assert.equal(counterKg.platform_margin, 0.1);
    assert.equal(counterKg.display_rate, 1.25);

    const counterMt = calculateMarginRate(1450, 'MT');
    assert.equal(counterMt.base_rate, 1450);
    assert.equal(counterMt.platform_margin, 100);
    assert.equal(counterMt.display_rate, 1550);
  });

  it('shows submitter their own base_rate and counterparty the adjusted display_rate', () => {
    const storedRecord = calculateMarginRate(1.2, 'KG');
    assert.equal(getVisibleRateForViewer(storedRecord, 1.2, 'KG', 'submitter'), 1.2);
    assert.equal(getVisibleRateForViewer(storedRecord, 1.2, 'KG', 'counterparty'), 1.3);
    assert.equal(getVisibleRateForViewer(storedRecord, 1.2, 'KG', 'admin'), 1.3);

    // Legacy record without explicit margin fields computes breakdown automatically
    const legacyResolved = resolveRateBreakdown({}, 1200, 'MT');
    assert.equal(legacyResolved.base_rate, 1200);
    assert.equal(legacyResolved.platform_margin, 100);
    assert.equal(legacyResolved.display_rate, 1300);
  });
});

describe('Category-Based Buyer Requirement & Seller Matching Rules', () => {
  it('supports all 9 canonical EPR categories', () => {
    assert.deepEqual([...APPROVED_EPR_CATEGORIES], [
      'Plastic',
      'E-Waste',
      'Battery',
      'Tyre',
      'Used Oil',
      'Paper',
      'Glass',
      'Metal',
      'ELV',
    ]);

    for (const category of APPROVED_EPR_CATEGORIES) {
      assert.equal(resolveEprCategoryGroup(category), category);
      const seller = { approvedEprCategories: [category] };
      const openReq = { status: 'Open', categoryName: `${category} EPR Credits` };
      assert.equal(sellerCanViewRequirement(seller, openReq), true);
    }
  });

  it('restricts visibility to matching approved categories and OPEN requirements only', () => {
    const seller = { approvedEprCategories: ['Plastic', 'Battery'] };

    // Matching open requirement is visible
    assert.equal(
      sellerCanViewRequirement(seller, { status: 'Open', categoryName: 'Plastic Packaging EPR' }),
      true
    );
    assert.equal(
      sellerCanViewRequirement(seller, { status: 'Active', categoryName: 'Battery Waste EPR' }),
      true
    );

    // Unapproved category is hidden
    assert.equal(
      sellerCanViewRequirement(seller, { status: 'Open', categoryName: 'E-Waste EPR' }),
      false
    );
    assert.equal(
      sellerCanViewRequirement(seller, { status: 'Open', categoryName: 'Tyre EPR' }),
      false
    );

    // Non-open statuses are hidden even if category matches
    for (const closedStatus of ['Draft', 'Pending Approval', 'Withdrawn', 'Order Confirmed', 'Rejected', 'Closed']) {
      assert.equal(isRequirementOpenForMatching(closedStatus), false);
      assert.equal(
        sellerCanViewRequirement(seller, { status: closedStatus, categoryName: 'Plastic Packaging EPR' }),
        false
      );
    }

    // Seller with no approved categories sees nothing
    assert.deepEqual(getSellerApprovedCategoryGroups({ dealingCategories: ['Plastic'] }), []);
    assert.equal(
      sellerCanViewRequirement({ dealingCategories: ['Plastic'] }, { status: 'Open', categoryName: 'Plastic' }),
      false
    );
  });

  it('normalizes legacy category labels into canonical approved EPR categories', () => {
    const normalized = normalizeApprovedEprCategories([
      'Plastic Packaging EPR',
      'End-of-Life Vehicle (ELV)',
      'Electronic Waste',
      'Used Lube Oil',
      'Plastic',
    ]);
    assert.deepEqual(normalized, ['Plastic', 'E-Waste', 'Used Oil', 'ELV']);
  });
});

describe('Counterparty Email & Public Offer Display Rates', () => {
  it('renders counterparty email alerts using formatted display_rate for KG and MT', () => {
    const kgRate = calculateMarginRate(1.2, 'KG');
    const kgEmail = buildListingEmailContent({
      notificationType: 'buyer_requirement',
      listingId: 'REQ-1001',
      category: 'Plastic EPR',
      subcategory: 'Category II',
      financialYear: 'FY 2025-26',
      quantity: 5000,
      unit: 'KG',
      ratePerUnit: kgRate.display_rate,
      location: 'Ahmedabad, Gujarat',
      timestampIso: '2026-11-28T10:00:00.000Z',
      appBaseUrl: 'https://etp.eprbazaar.com',
    });
    assert.match(kgEmail.html, /₹1\.30\/KG/);
    assert.match(kgEmail.text, /₹1\.30\/KG/);

    const mtRate = calculateMarginRate(1200, 'MT');
    const mtEmail = buildListingEmailContent({
      notificationType: 'seller_listing',
      listingId: 'LST-2002',
      category: 'Battery EPR',
      subcategory: 'Lead-Acid',
      financialYear: 'FY 2025-26',
      quantity: 50,
      unit: 'MT',
      ratePerUnit: mtRate.display_rate,
      location: 'Pune, Maharashtra',
      timestampIso: '2026-11-28T10:00:00.000Z',
      appBaseUrl: 'https://etp.eprbazaar.com',
    });
    assert.match(mtEmail.html, /₹1,300\/MT/);
    assert.match(mtEmail.text, /₹1,300\/MT/);
  });

  it('uses display_rate in public seller offer SEO metadata and social sharing while preserving seller base_rate', () => {
    const margin = calculateMarginRate(1.2, 'KG');
    const offer: SellerOfferBase = {
      id: 'OFF-PLASTIC-GUJ-261128-MRG01',
      sellerUid: 'seller-1',
      sellerCompanyId: 'CMP-S1',
      sellerCompanyName: 'EcoPoly Recyclers Pvt Ltd',
      sellerVerification: 'Verified',
      categoryId: 'cat-plastic',
      categoryName: 'Plastic EPR',
      materialName: 'Plastic Cat II Credits',
      categoryType: 'Category II',
      availableQty: 100,
      quantityUnit: 'MT',
      sellingRatePerKg: margin.base_rate,
      base_rate: margin.base_rate,
      rate_unit: margin.rate_unit,
      platform_margin: margin.platform_margin,
      display_rate: margin.display_rate,
      minOrderQty: 10,
      minOrderUnit: 'MT',
      state: 'Gujarat',
      city: 'Ahmedabad',
      validityDate: '2099-12-31',
      status: 'Active',
      createdAtIso: '2026-11-28T10:00:00.000Z',
      updatedAtIso: '2026-11-28T10:00:00.000Z',
    };

    assert.equal(getSellerOfferBaseRate(offer), 1.2);
    assert.equal(getSellerOfferDisplayRate(offer), 1.3);

    const seo = buildOfferSeoMetadata(offer, offer.id);
    assert.match(seo.seoTitle, /₹1\.30\/KG/);
    assert.match(seo.metaDescription, /₹1\.30\/KG/);
    assert.match(seo.ogTitle, /₹1\.30\/KG/);

    const share = buildSocialShareLinks(offer);
    assert.match(share.shareMessage, /₹1\.30\/KG/);
  });
});
