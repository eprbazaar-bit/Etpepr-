import { Timestamp } from 'firebase/firestore';

export type UserRole = 'public' | 'buyer' | 'seller' | 'facilitator' | 'admin';

export type PublicPage =
  | 'home'
  | 'marketplace'
  | 'market-rates'
  | 'category-details'
  | 'how-it-works'
  | 'buy-credits'
  | 'sell-credits'
  | 'about'
  | 'contact'
  | 'faq'
  | 'terms'
  | 'privacy'
  | 'refund'
  | 'disclaimer'
  | 'buyer-guidelines'
  | 'seller-guidelines'
  | 'grievance'
  | 'login'
  | 'login-error'
  | 'access-denied'
  | 'profile-completion'
  | 'password-reset'
  | 'blog'
  | 'blog-post'
  | 'offer-details'
  | 'custom-page';

export type BuyerTab =
  | 'overview'
  | 'company-profile'
  | 'verification'
  | 'submit-requirement'
  | 'my-requirements'
  | 'requirement-details'
  | 'matching-opportunities'
  | 'offers-received'
  | 'offer-details'
  | 'negotiation-history'
  | 'my-orders'
  | 'order-details'
  | 'payments'
  | 'documents'
  | 'notifications'
  | 'settings';

export type SellerTab =
  | 'overview'
  | 'company-profile'
  | 'verification'
  | 'create-listing'
  | 'my-listings'
  | 'listing-details'
  | 'submit-selling-offer'
  | 'my-selling-offers'
  | 'matching-opportunities'
  | 'offers-received'
  | 'offer-details'
  | 'negotiation-history'
  | 'my-orders'
  | 'order-details'
  | 'payments'
  | 'documents'
  | 'notifications'
  | 'settings';

export type FacilitatorTab =
  | 'overview'
  | 'buyers'
  | 'sellers'
  | 'buyer-requirements'
  | 'seller-listings'
  | 'matching-opportunities'
  | 'match-details'
  | 'negotiations'
  | 'offers'
  | 'orders'
  | 'payments'
  | 'transaction-tracking'
  | 'notifications'
  | 'profile';

export type AdminTab =
  | 'overview'
  | 'buyers'
  | 'sellers'
  | 'facilitators'
  | 'admin-users'
  | 'categories'
  | 'listing-approval'
  | 'requirement-approval'
  | 'inventory'
  | 'rate-board'
  | 'matching-engine'
  | 'negotiations'
  | 'orders'
  | 'payments'
  | 'gst-invoices'
  | 'brokerage'
  | 'documents'
  | 'reports'
  | 'audit-logs'
  | 'notifications'
  | 'seo'
  | 'ai-seo'
  | 'audio-management'
  | 'settings'
  | 'permissions';

export type FirestoreTime = Timestamp | string | null | undefined;

export function formatTime(val: FirestoreTime): string {
  if (!val) return '—';
  if (typeof val === 'string') return val;
  if (typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return '—';
}

export interface UserRecord {
  uid: string;
  email: string;
  displayName?: string;
  role: Exclude<UserRole, 'public'>;
  companyId?: string;
  profileCompleted: boolean;
  status: 'Active' | 'Suspended' | 'Pending';
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface CompanyRecord {
  id: string;
  ownerUid: string;
  companyName: string;
  gstin: string;
  cin?: string;
  eprRegNo: string;
  city: string;
  state: string;
  createdAt?: FirestoreTime;
}

export interface EPRCategory {
  id: string;
  code: string;
  name: string;
  shortName?: string;
  description?: string;
  unit: 'MT' | 'KL' | 'Units';
  financialYears?: string[];
  active: boolean;
  createdAt?: FirestoreTime;
}

export interface EPRSubcategory {
  id: string;
  categoryId: string;
  name: string;
  active: boolean;
  createdAt?: FirestoreTime;
}

export interface MarketRateRecord {
  id: string;
  categoryId: string;
  categoryName: string;
  financialYear: string;
  unit: string;
  lowestAskingRate?: number;
  highestAskingRate?: number;
  indicativeRate?: number;
  lastTradedRate?: number;
  availableQty: number;
  updatedAt?: FirestoreTime;
}

export interface PublishedEprRate {
  id: string;
  categoryId: string;
  categoryName: string;
  financialYear: string;
  unit: 'MT' | 'KL' | 'Units';
  rate: number;
  trend?: 'Up' | 'Down' | 'Stable';
  published: boolean;
  notes?: string;
  updatedByUid: string;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface BuyerAccount {
  uid: string;
  companyId: string;
  companyName: string;
  contactPerson: string;
  email: string;
  mobile: string;
  gstin: string;
  cin?: string;
  eprRegNo: string;
  city?: string;
  state?: string;
  dealingCategories?: string[];
  emailNotificationsEnabled?: boolean;
  verification: 'Verified' | 'Pending Review' | 'Action Required';
  status: 'Active' | 'Suspended' | 'Pending';
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface SellerAccount {
  uid: string;
  companyId: string;
  companyName: string;
  contactPerson: string;
  email: string;
  mobile: string;
  gstin: string;
  cin?: string;
  eprRegNo: string;
  recyclerType: string;
  city?: string;
  state?: string;
  dealingCategories?: string[];
  approvedEprCategories?: string[];
  emailNotificationsEnabled?: boolean;
  verification: 'Verified' | 'Pending Review' | 'Action Required';
  status: 'Active' | 'Suspended' | 'Pending';
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface FacilitatorAccount {
  uid: string;
  employeeId: string;
  name: string;
  email: string;
  phone?: string;
  department?: string;
  status: 'Active' | 'Inactive';
  createdAt?: FirestoreTime;
}

export interface AuthorizedFacilitator {
  email: string;
  name: string;
  employeeId: string;
  department?: string;
  status: 'Active' | 'Inactive';
  linkedUid?: string;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface AdminAccount {
  uid: string;
  name: string;
  email: string;
  roleTitle: string;
  status: 'Active' | 'Inactive';
  createdAt?: FirestoreTime;
}

export type RequirementStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Open'
  | 'Active'
  | 'Partially Matched'
  | 'Matched'
  | 'Order Confirmed'
  | 'Rejected'
  | 'Withdrawn';

export interface BuyerRequirement {
  id: string;
  buyerUid: string;
  categoryId: string;
  categoryName: string;
  eprCategoryGroup?: string;
  subcategory: string;
  financialYear: string;
  requiredQty: number;
  matchedQty: number;
  remainingQty: number;
  unit: string;
  maxBuyingRate: number;
  base_rate?: number;
  rate_unit?: 'KG' | 'MT';
  platform_margin?: number;
  display_rate?: number;
  requiredDate?: string;
  additionalNotes?: string;
  status: RequirementStatus;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export type ListingStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Active'
  | 'Paused'
  | 'Partially Allocated'
  | 'Allocated'
  | 'Rejected'
  | 'Withdrawn';

export interface SellerListing {
  id: string;
  sellerUid: string;
  categoryId: string;
  categoryName: string;
  subcategory: string;
  financialYear: string;
  listedQty: number;
  allocatedQty: number;
  remainingQty: number;
  unit: string;
  askingRate: number;
  base_rate?: number;
  rate_unit?: 'KG' | 'MT';
  platform_margin?: number;
  display_rate?: number;
  certificateRef?: string;
  additionalInfo?: string;
  status: ListingStatus;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export type MatchStatus =
  | 'New Match'
  | 'Under Facilitator Review'
  | 'Offer Shared'
  | 'Negotiation In Progress'
  | 'Agreed'
  | 'Order Created'
  | 'Closed';

export interface MatchOpportunity {
  id: string;
  matchKey: string;
  requirementId: string;
  listingId: string;
  buyerUid: string;
  sellerUid: string;
  categoryId: string;
  categoryName: string;
  subcategory: string;
  financialYear: string;
  matchingQty: number;
  unit: string;
  buyerTargetRate: number;
  sellerAskingRate: number;
  indicativeRate: number;
  status: MatchStatus;
  assignedFacilitatorUid?: string;
  buyerAgreed: boolean;
  sellerAgreed: boolean;
  finalAgreedRate?: number;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface NegotiationEntry {
  id: string;
  matchId: string;
  buyerUid: string;
  sellerUid: string;
  actor: 'Buyer' | 'Seller' | 'Facilitator';
  actorUid: string;
  actionType: 'Offer Sent' | 'Counteroffer' | 'Accepted' | 'Rejected' | 'Facilitator Note';
  rate?: number;
  base_rate?: number;
  rate_unit?: 'KG' | 'MT';
  platform_margin?: number;
  display_rate?: number;
  quantity?: number;
  message: string;
  visibleToBuyer: boolean;
  visibleToSeller: boolean;
  createdAt?: FirestoreTime;
}

export type OfferStatus = 'Pending Response' | 'Accepted' | 'Rejected' | 'Countered' | 'Expired';

export interface MarketplaceOffer {
  id: string;
  matchId: string;
  targetParty: 'buyer' | 'seller';
  partyUid: string;
  categoryName: string;
  subcategory: string;
  financialYear: string;
  quantity: number;
  unit: string;
  offeredRate: number;
  base_rate?: number;
  rate_unit?: 'KG' | 'MT';
  platform_margin?: number;
  display_rate?: number;
  gstPercent: number;
  expiryDate: string;
  facilitatorMessage: string;
  status: OfferStatus;
  createdByUid: string;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export type RequirementOfferStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Countered';

export interface RequirementOffer {
  id: string;
  requirementId: string;
  buyerUid: string;
  sellerUid: string;
  categoryId: string;
  categoryName: string;
  eprCategoryGroup: string;
  subcategory: string;
  financialYear: string;
  quantity: number;
  unit: 'KG' | 'MT';
  base_rate: number;
  rate_unit: 'KG' | 'MT';
  platform_margin: number;
  display_rate: number;
  validityDate: string;
  notes?: string;
  status: RequirementOfferStatus;
  counter_base_rate?: number;
  counter_rate_unit?: 'KG' | 'MT';
  counter_platform_margin?: number;
  counter_display_rate?: number;
  counter_note?: string;
  counter_by?: 'buyer' | 'seller';
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export type OrderStatus =
  | 'Deal Confirmed'
  | 'Payment Pending'
  | 'Advance Received'
  | 'Payment Completed'
  | 'EPR Credit Transfer Pending'
  | 'Transfer Verification Pending'
  | 'Transaction Completed';

export interface MarketplaceOrder {
  id: string;
  matchId: string;
  buyerUid: string;
  sellerUid: string;
  categoryId: string;
  categoryName: string;
  subcategory: string;
  financialYear: string;
  quantity: number;
  unit: string;
  agreedRate: number;
  basicAmount: number;
  gstAmount: number;
  totalAmount: number;
  brokerageAmount: number;
  paymentStatus: 'Unpaid' | 'Advance Paid' | 'Fully Paid';
  transferStatus: 'Not Started' | 'Pending Transfer' | 'Verification Pending' | 'Transferred';
  orderStatus: OrderStatus;
  invoiceNumber: string;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  buyerUid: string;
  sellerUid: string;
  partyType: 'Buyer Receivable' | 'Seller Payable';
  amount: number;
  paymentType: 'Advance' | 'Balance' | 'Settlement';
  paymentDate: string;
  paymentMethod: 'NEFT' | 'RTGS' | 'IMPS';
  referenceNumber: string;
  status: 'Verified' | 'Pending Verification' | 'Scheduled';
  createdAt?: FirestoreTime;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  orderId: string;
  buyerUid: string;
  sellerUid: string;
  basicAmount: number;
  gstAmount: number;
  totalAmount: number;
  storageUrl?: string;
  createdAt?: FirestoreTime;
}

export interface TransactionRecord {
  id: string;
  orderId: string;
  categoryId: string;
  categoryName: string;
  financialYear: string;
  quantity: number;
  unit: string;
  tradedRate: number;
  totalValue: number;
  completedAt?: FirestoreTime;
}

export interface DocumentRecord {
  id: string;
  ownerUid: string;
  ownerRole: 'buyer' | 'seller' | 'admin';
  category:
    | 'Company Registration'
    | 'GST Certificates'
    | 'EPR Registration Details'
    | 'EPR Certificates'
    | 'Supporting Documents'
    | 'Invoices'
    | 'Payment Proofs';
  fileName: string;
  storagePath: string;
  downloadUrl: string;
  contentType?: string;
  fileSizeBytes: number;
  verificationStatus: 'Verified' | 'Pending Review' | 'Rejected';
  relatedId?: string;
  createdAt?: FirestoreTime;
}

export interface NotificationItem {
  id: string;
  notificationId?: string;
  recipientUid: string;
  targetRole: Exclude<UserRole, 'public'>;
  category:
    | 'Requirement Updates'
    | 'Listing Updates'
    | 'Matching Notifications'
    | 'Offers'
    | 'Negotiations'
    | 'Orders'
    | 'Payments'
    | 'Documents'
    | 'Account Updates';
  title: string;
  message: string;
  dedupeKey: string;
  listingId?: string;
  categoryId?: string;
  categoryName?: string;
  notificationType?: 'buyer_requirement' | 'seller_listing';
  emailStatus?: 'pending' | 'sent' | 'failed';
  sentAt?: FirestoreTime;
  errorMessage?: string;
  read: boolean;
  createdAt?: FirestoreTime;
}

export interface EmailDeliveryLog {
  notificationId: string;
  listingId: string;
  recipientUserId: string;
  recipientEmail: string;
  recipientRole: 'buyer' | 'seller';
  categoryId: string;
  category: string;
  notificationType: 'buyer_requirement' | 'seller_listing';
  subject: string;
  status: 'pending' | 'sent' | 'failed';
  attemptCount: number;
  provider: 'resend' | 'sendgrid' | 'smtp' | 'none';
  providerMessageId?: string;
  providerResponse?: string;
  errorMessage?: string;
  createdAt?: FirestoreTime;
  sentAt?: FirestoreTime;
  lastAttemptAt?: FirestoreTime;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorEmail: string;
  role: string;
  action: string;
  target: string;
  details: string;
  createdAt?: FirestoreTime;
}

export interface PlatformSettingsRecord {
  id: string;
  defaultBrokeragePercent: number;
  gstPercent: number;
  matchingRateTolerancePercent: number;
  updatedAt?: FirestoreTime;
}

export interface SeoPageRecord {
  id: string;
  slug: string;
  pageType: 'core' | 'legal' | 'custom';
  pageTitle: string;
  contentSummary: string;
  h1Heading?: string;
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  imageAltText?: string;
  bodyContent?: string;
  seoScore?: number;
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  robots: 'index, follow' | 'noindex, nofollow';
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterCard: 'summary_large_image' | 'summary';
  published: boolean;
  isSystemPage: boolean;
  aiDraftSeoTitle?: string;
  aiDraftMetaDescription?: string;
  aiDraftApproved?: boolean;
  updatedByUid: string;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface SeoSettingsRecord {
  id: string;
  canonicalDomain: string;
  sitemapStatus: 'Healthy' | 'Needs Attention';
  totalUrls: number;
  lastRegeneratedByUid: string;
  lastRegeneratedAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface SeoChangeLog {
  id: string;
  action:
    | 'Seeded'
    | 'Published'
    | 'Edited'
    | 'Unpublished'
    | 'Deleted'
    | 'Sitemap Regenerated'
    | 'Draft Generated'
    | 'AI Approved'
    | 'AI Rolled Back';
  pageId: string;
  slug: string;
  details: string;
  actorUid: string;
  actorEmail: string;
  createdAt?: FirestoreTime;
}

export interface AiSeoSettingsRecord {
  id: string;
  aiEnabled: boolean;
  model: 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';
  dailyLimit: number;
  dailyRequestsUsed: number;
  totalRequestsUsed: number;
  lastUsageDate: string;
  autoWorkflowEnabled: boolean;
  analysisFrequency: 'manual' | 'on_publish' | 'daily' | 'weekly';
  autoQueuePendingCount: number;
  lastFullAnalysisAt?: FirestoreTime;
  updatedByUid: string;
  updatedAt?: FirestoreTime;
}

export interface SeoAiRecommendation {
  id: string;
  pageId: string;
  slug: string;
  pageTitle: string;
  overallScore: number;
  categoryScores: {
    seoTitle: number;
    metaDescription: number;
    h1Heading: number;
    contentQuality: number;
    keywordRelevance: number;
    internalLinking: number;
    imageAltText: number;
    canonicalUrl: number;
    technicalSeo: number;
    structuredData: number;
  };
  issuesFound: string[];
  priorityRecommendations: string[];
  suggestedImprovements: string[];
  primaryKeyword: string;
  secondaryKeywords: string[];
  h1Suggestion: string;
  seoTitleDraft: string;
  metaDescriptionDraft: string;
  ogTitleDraft: string;
  ogDescriptionDraft: string;
  imageAltText: string;
  missingTopics: string[];
  headingSuggestions: string[];
  readabilityNotes: string;
  keywordOveruseWarnings: string[];
  duplicateContentRisk: string;
  recommendedInternalLinks: string[];
  contentStructure: string[];
  improvedContentDraft: string;
  previousSnapshot?: {
    seoTitle: string;
    metaDescription: string;
    ogTitle: string;
    ogDescription: string;
    contentSummary: string;
    h1Heading: string;
    primaryKeyword: string;
    imageAltText: string;
  };
  status: 'Pending Review' | 'Approved' | 'Rejected' | 'Rolled Back';
  usedGemini: boolean;
  modelUsed: string;
  reviewedByUid?: string;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface SeoKeywordRecord {
  id: string;
  topic: string;
  keyword: string;
  searchIntent: 'Transactional' | 'Commercial' | 'Informational' | 'Navigational';
  relatedKeywords: string[];
  suggestedPage: string;
  contentOpportunity: string;
  competitionNote: string;
  isAiEstimate: boolean;
  status: 'Suggested' | 'Approved' | 'Assigned' | 'Archived';
  usedGemini: boolean;
  createdByUid: string;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface SeoBlogRecord {
  id: string;
  slug: string;
  topic: string;
  title: string;
  introduction: string;
  headings: string[];
  articleBody: string;
  conclusion: string;
  metaTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  suggestedInternalLinks: string[];
  featuredImagePrompt: string;
  factChecked: boolean;
  factCheckNotes?: string;
  published: boolean;
  status: 'Draft' | 'Approved' | 'Published' | 'Rejected';
  usedGemini: boolean;
  updatedByUid: string;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface SeoFaqRecord {
  id: string;
  pageSlug: string;
  question: string;
  answer: string;
  approved: boolean;
  displayOrder: number;
  usedGemini: boolean;
  updatedByUid: string;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface SeoInternalLinkRecord {
  id: string;
  sourceSlug: string;
  targetSlug: string;
  anchorText: string;
  relevanceReason: string;
  status: 'Suggested' | 'Approved' | 'Rejected';
  usedGemini: boolean;
  updatedByUid: string;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface SeoAiLogRecord {
  id: string;
  module:
    | 'meta_content'
    | 'keyword_research'
    | 'blog_generator'
    | 'faq_generator'
    | 'internal_links'
    | 'scoring'
    | 'workflow'
    | 'settings';
  action: string;
  targetSlug: string;
  model: string;
  usedGemini: boolean;
  status: 'Success' | 'Fallback' | 'Error' | 'Approved' | 'Rejected' | 'Rolled Back';
  details: string;
  actorUid: string;
  actorEmail: string;
  createdAt?: FirestoreTime;
}

export interface SiteAudioExplainerRecord {
  id: 'en' | 'hi';
  language: 'en' | 'hi';
  languageLabel: string;
  title: string;
  narrationScript: string;
  audioUrl: string;
  storagePath: string;
  storageProvider: 'firebase-storage' | 'server-storage' | 'none';
  mimeType: 'audio/wav' | 'audio/mpeg' | 'audio/mp3' | '';
  fileName: string;
  fileSizeBytes: number;
  durationSeconds: number;
  sourceType: 'ai-generated' | 'uploaded' | 'none';
  modelUsed: string;
  voiceName: string;
  published: boolean;
  updatedByUid: string;
  updatedByEmail: string;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface SellerOfferRecord {
  id: string;
  sellerUid: string;
  sellerCompanyId: string;
  sellerCompanyName: string;
  sellerVerification: 'Verified' | 'Pending Review' | 'Action Required';
  categoryId: string;
  categoryName: string;
  materialName: string;
  categoryType: string;
  availableQty: number;
  quantityUnit: 'KG' | 'MT';
  sellingRatePerKg: number;
  base_rate?: number;
  rate_unit?: 'KG' | 'MT';
  platform_margin?: number;
  display_rate?: number;
  minOrderQty: number;
  minOrderUnit: 'KG' | 'MT';
  state: string;
  city: string;
  validityDate: string;
  remarks?: string;
  status: 'Draft' | 'Pending Approval' | 'Active' | 'Deactivated' | 'Rejected';
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface OfferEnquiryRecord {
  id: string;
  offerId: string;
  sellerUid: string;
  buyerUid: string;
  buyerCompanyName: string;
  buyerContactPerson: string;
  buyerCity: string;
  buyerState: string;
  offerMaterialName: string;
  offerCategoryName: string;
  requestedQty: number;
  requestedUnit: 'KG' | 'MT';
  proposedRatePerKg: number;
  base_rate?: number;
  rate_unit?: 'KG' | 'MT';
  platform_margin?: number;
  display_rate?: number;
  message: string;
  status: 'New' | 'Reviewed' | 'Responded' | 'Closed';
  sellerResponseNote?: string;
  createdAt?: FirestoreTime;
  updatedAt?: FirestoreTime;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
}
