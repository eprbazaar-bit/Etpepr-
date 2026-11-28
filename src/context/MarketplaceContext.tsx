import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
  sendPasswordResetEmail,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  firebaseConfigError,
  firebaseConfigured,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../firebase';
import {
  AdminAccount,
  AdminTab,
  AuditLogEntry,
  AuthorizedFacilitator,
  BuyerAccount,
  BuyerRequirement,
  BuyerTab,
  DocumentRecord,
  EPRCategory,
  EPRSubcategory,
  EmailDeliveryLog,
  FacilitatorAccount,
  FacilitatorTab,
  InvoiceRecord,
  MarketRateRecord,
  MarketplaceOffer,
  MarketplaceOrder,
  MatchOpportunity,
  NegotiationEntry,
  NotificationItem,
  OfferEnquiryRecord,
  OrderStatus,
  PaymentRecord,
  PlatformSettingsRecord,
  PublicPage,
  PublishedEprRate,
  RequirementOffer,
  SellerAccount,
  SellerListing,
  SellerOfferRecord,
  SellerTab,
  SeoChangeLog,
  SeoPageRecord,
  SeoSettingsRecord,
  SiteAudioExplainerRecord,
  ToastMessage,
  TransactionRecord,
  UserRecord,
  UserRole,
} from '../types';
import {
  adminUpdateSellerApprovedCategoriesDoc,
  completeCompanyOnboarding,
  confirmMatchAndCreateOrderDoc,
  createBuyerRequirementDoc,
  createNotificationIfUnique,
  createRequirementOfferDoc,
  createSellerListingDoc,
  deletePublishedRateDoc,
  dispatchCategoryEmailNotificationsApi,
  facilitatorSendOfferDoc,
  recomputeMarketRate,
  respondToOfferDoc,
  respondToRequirementOfferDoc,
  retryFailedEmailsApi,
  runMatchingForListing,
  runMatchingForRequirement,
  saveCategoryWithSubcategories,
  savePublishedRateDoc,
  sendTestEmailApi,
  togglePublishedRateStatusDoc,
  updateOrderStatusDoc,
  uploadProtectedDocument,
  writeAuditLog,
} from '../services/firestoreService';
import {
  deleteSeoPageDoc,
  regenerateSitemapApi,
  requestSeoSuggestionApi,
  saveSeoPageDoc,
  seedInitialSeoPagesIfEmpty,
  syncSeoSettingsSummaryDoc,
  toggleSeoPagePublishDoc,
  toSeoPageInput,
  writeSeoLogDoc,
} from '../services/seoService';
import { applyResolvedSeoToDocument } from '../seo/headManager';
import { auditSeoPages, normalizeSlug, resolveMetadataForPath } from '../../shared/seoEngine';
import {
  base64ToBlob,
  generateAudioNarrationApi,
  persistAudioBlob,
  saveSiteAudioExplainerDoc,
  toggleSiteAudioPublishDoc,
} from '../services/audioExplainerService';
import { AudioLanguage, AudioTtsModel, AudioVoiceName, DEFAULT_AUDIO_METADATA } from '../../shared/audioExplainer';
import {
  buildOfferSeoMetadata,
  SellerOfferFormInput,
} from '../../shared/sellerOffers';
import {
  calculateMarginRate,
  normalizeApprovedEprCategories,
  RateUnit,
  sellerCanViewRequirement,
} from '../../shared/platformMargin';
import {
  createOfferEnquiryDoc,
  createSellerOfferDoc,
  setSellerOfferStatusDoc,
  sortEnquiriesNewestFirst,
  sortOffersNewestFirst,
  toSellerOfferBase,
  updateOfferEnquiryStatusDoc,
  updateSellerOfferDoc,
} from '../services/sellerOfferService';

const BOOTSTRAPPED_ADMIN_EMAIL = 'ajaykumartiwari609@gmail.com';

interface MarketplaceContextValue {
  firebaseReady: boolean;
  connectionError: string | null;
  permissionError: string | null;
  authLoading: boolean;
  dataLoading: boolean;
  authUser: FirebaseUser | null;
  userRecord: UserRecord | null;
  pendingOnboardingRole: 'buyer' | 'seller' | null;
  role: UserRole;
  publicPage: PublicPage;
  activeCustomSlug: string;
  selectedCategoryId: string;
  selectedPublicOfferId: string | null;
  viewingPublicOfferWhileSignedIn: boolean;
  buyerTab: BuyerTab;
  sellerTab: SellerTab;
  facilitatorTab: FacilitatorTab;
  adminTab: AdminTab;
  selectedRequirementId: string | null;
  selectedListingId: string | null;
  selectedMatchId: string | null;
  selectedOfferId: string | null;
  selectedOrderId: string | null;
  currentBuyer: BuyerAccount | null;
  currentSeller: SellerAccount | null;
  currentFacilitator: FacilitatorAccount | null;
  currentAdmin: AdminAccount | null;
  categories: EPRCategory[];
  subcategories: EPRSubcategory[];
  marketRates: MarketRateRecord[];
  publishedRates: PublishedEprRate[];
  transactions: TransactionRecord[];
  buyers: BuyerAccount[];
  sellers: SellerAccount[];
  facilitators: FacilitatorAccount[];
  authorizedFacilitators: AuthorizedFacilitator[];
  admins: AdminAccount[];
  requirements: BuyerRequirement[];
  openMatchedRequirements: BuyerRequirement[];
  requirementOffers: RequirementOffer[];
  listings: SellerListing[];
  publicListings: SellerListing[];
  publicSellerOffers: SellerOfferRecord[];
  sellerOffers: SellerOfferRecord[];
  offerEnquiries: OfferEnquiryRecord[];
  matches: MatchOpportunity[];
  offers: MarketplaceOffer[];
  negotiations: NegotiationEntry[];
  orders: MarketplaceOrder[];
  payments: PaymentRecord[];
  invoices: InvoiceRecord[];
  documents: DocumentRecord[];
  notifications: NotificationItem[];
  emailDeliveryLogs: EmailDeliveryLog[];
  auditLogs: AuditLogEntry[];
  platformSettings: PlatformSettingsRecord;
  seoPages: SeoPageRecord[];
  seoSettings: SeoSettingsRecord | null;
  seoLogs: SeoChangeLog[];
  audioExplainers: SiteAudioExplainerRecord[];
  toasts: ToastMessage[];
  navigatePublic: (page: PublicPage, categoryId?: string, customSlug?: string) => void;
  navigateToOffer: (offerId: string) => void;
  returnToPortalDashboard: () => void;
  startBuyerAuthForOffer: (offerId: string) => void;
  setBuyerTab: (tab: BuyerTab, id?: string) => void;
  setSellerTab: (tab: SellerTab, id?: string) => void;
  setFacilitatorTab: (tab: FacilitatorTab, id?: string) => void;
  setAdminTab: (tab: AdminTab) => void;
  signInGoogleForRole: (targetRole: 'buyer' | 'seller' | 'facilitator' | 'admin') => Promise<void>;
  signInStaffEmailPassword: (email: string, password: string, expectedRole: 'facilitator' | 'admin') => Promise<void>;
  sendFacilitatorPasswordReset: (email: string) => Promise<void>;
  submitOnboardingProfile: (data: {
    companyName: string;
    contactPerson: string;
    mobile: string;
    gstin: string;
    cin?: string;
    eprRegNo: string;
    city: string;
    state: string;
    recyclerType?: string;
    dealingCategories?: string[];
  }) => Promise<void>;
  logout: () => Promise<void>;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  submitBuyerRequirement: (
    params: {
      category: EPRCategory;
      subcategory: string;
      financialYear: string;
      requiredQty: number;
      maxBuyingRate: number;
      unit?: RateUnit;
      requiredDate?: string;
      additionalNotes?: string;
    },
    asDraft?: boolean
  ) => Promise<string>;
  withdrawRequirement: (id: string) => Promise<void>;
  submitSellerListing: (
    params: {
      category: EPRCategory;
      subcategory: string;
      financialYear: string;
      listedQty: number;
      askingRate: number;
      unit?: RateUnit;
      certificateRef?: string;
      additionalInfo?: string;
    },
    asDraft?: boolean
  ) => Promise<string>;
  updateListingStatus: (id: string, status: SellerListing['status']) => Promise<void>;
  editListing: (
    id: string,
    qty: number,
    askingRate: number,
    additionalInfo: string,
    unit?: RateUnit
  ) => Promise<void>;
  submitRequirementOffer: (params: {
    requirement: BuyerRequirement;
    rate: number;
    quantity: number;
    unit: RateUnit;
    validityDate: string;
    notes?: string;
  }) => Promise<string>;
  respondToRequirementOffer: (params: {
    offer: RequirementOffer;
    action: 'accept' | 'reject' | 'counter';
    counterRate?: number;
    counterUnit?: RateUnit;
    counterNote?: string;
  }) => Promise<void>;
  submitSellerRateOffer: (
    input: SellerOfferFormInput,
    asDraft?: boolean
  ) => Promise<{ id: string; status: SellerOfferRecord['status'] }>;
  editSellerRateOffer: (
    offerId: string,
    input: SellerOfferFormInput,
    targetStatus: SellerOfferRecord['status']
  ) => Promise<void>;
  updateSellerRateOfferStatus: (
    offer: SellerOfferRecord,
    nextStatus: SellerOfferRecord['status']
  ) => Promise<void>;
  submitOfferEnquiry: (params: {
    offer: SellerOfferRecord;
    requestedQty: number;
    requestedUnit: 'KG' | 'MT';
    proposedRatePerKg: number;
    message: string;
  }) => Promise<string>;
  updateOfferEnquiryStatus: (
    enquiry: OfferEnquiryRecord,
    status: OfferEnquiryRecord['status'],
    sellerResponseNote?: string
  ) => Promise<void>;
  respondToOffer: (
    offer: MarketplaceOffer,
    action: 'accept' | 'reject' | 'counter',
    counterRate?: number,
    counterQty?: number,
    message?: string
  ) => Promise<void>;
  facilitatorSendOffer: (
    match: MatchOpportunity,
    targetParty: 'buyer' | 'seller',
    rate: number,
    qty: number,
    expiryDate: string,
    message: string
  ) => Promise<void>;
  facilitatorAddNote: (match: MatchOpportunity, note: string) => Promise<void>;
  facilitatorConfirmAgreement: (match: MatchOpportunity, agreedRate: number) => Promise<void>;
  updateOrderStatus: (
    order: MarketplaceOrder,
    orderStatus: OrderStatus,
    paymentStatus?: MarketplaceOrder['paymentStatus'],
    transferStatus?: MarketplaceOrder['transferStatus']
  ) => Promise<void>;
  adminApproveListing: (listing: SellerListing, decision: 'Active' | 'Rejected') => Promise<void>;
  adminApproveRequirement: (req: BuyerRequirement, decision: 'Active' | 'Rejected') => Promise<void>;
  adminVerifyUser: (type: 'buyer' | 'seller', uid: string, verification: 'Verified' | 'Action Required') => Promise<void>;
  adminUpdateSellerApprovedCategories: (sellerUid: string, approvedCategories: string[]) => Promise<void>;
  adminSaveCategory: (params: {
    id?: string;
    code: string;
    name: string;
    shortName: string;
    description: string;
    unit: 'MT' | 'KL' | 'Units';
    financialYears: string[];
    subcategories: string[];
    active: boolean;
  }) => Promise<void>;
  adminToggleCategory: (cat: EPRCategory) => Promise<void>;
  adminSavePublishedRate: (params: {
    id?: string;
    categoryId: string;
    categoryName: string;
    financialYear: string;
    unit: 'MT' | 'KL' | 'Units';
    rate: number;
    trend?: 'Up' | 'Down' | 'Stable';
    published: boolean;
    notes?: string;
  }) => Promise<void>;
  adminTogglePublishedRate: (rateItem: PublishedEprRate) => Promise<void>;
  adminDeletePublishedRate: (rateItem: PublishedEprRate) => Promise<void>;
  adminCreateStaffRecord: (params: {
    roleType: 'facilitator' | 'admin';
    uid?: string;
    name: string;
    email: string;
    employeeId?: string;
    department?: string;
    roleTitle?: string;
  }) => Promise<void>;
  adminToggleFacilitatorStatus: (params: {
    email: string;
    uid?: string;
    currentStatus: 'Active' | 'Inactive';
  }) => Promise<void>;
  adminDeleteAuthorizedFacilitator: (email: string, uid?: string) => Promise<void>;
  adminSavePlatformSettings: (settings: Omit<PlatformSettingsRecord, 'id' | 'updatedAt'>) => Promise<void>;
  recordPayment: (params: {
    order: MarketplaceOrder;
    partyType: 'Buyer Receivable' | 'Seller Payable';
    amount: number;
    paymentType: 'Advance' | 'Balance' | 'Settlement';
    paymentMethod: 'NEFT' | 'RTGS' | 'IMPS';
    referenceNumber: string;
    paymentDate: string;
  }) => Promise<void>;
  uploadDocumentFile: (
    category: DocumentRecord['category'],
    file: File,
    relatedId?: string
  ) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  retryFailedEmails: (notificationId?: string) => Promise<void>;
  sendTestEmail: (to?: string) => Promise<boolean>;
  adminSeedSeoPages: (forceSyncMissing?: boolean) => Promise<void>;
  adminSaveSeoPage: (params: {
    id?: string;
    slug: string;
    pageType: 'core' | 'legal' | 'custom';
    pageTitle: string;
    contentSummary: string;
    seoTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
    robots?: 'index, follow' | 'noindex, nofollow';
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
    twitterCard?: 'summary_large_image' | 'summary';
    published: boolean;
    isSystemPage?: boolean;
    aiDraftSeoTitle?: string;
    aiDraftMetaDescription?: string;
    aiDraftApproved?: boolean;
  }) => Promise<void>;
  adminToggleSeoPagePublish: (page: SeoPageRecord) => Promise<void>;
  adminDeleteSeoPage: (page: SeoPageRecord) => Promise<void>;
  adminRegenerateSitemap: () => Promise<void>;
  adminRequestSeoSuggestion: (input: {
    pageTitle: string;
    slug: string;
    contentSummary: string;
    existingTitles: string[];
  }) => Promise<{
    aiDraftSeoTitle?: string;
    aiDraftMetaDescription?: string;
    usedAi?: boolean;
    error?: string;
  }>;
  adminSaveAudioScript: (params: {
    language: AudioLanguage;
    title: string;
    narrationScript: string;
    voiceName: AudioVoiceName;
  }) => Promise<void>;
  adminGenerateAudioExplainer: (params: {
    language: AudioLanguage;
    title: string;
    narrationScript: string;
    voiceName: AudioVoiceName;
    model: AudioTtsModel;
  }) => Promise<void>;
  adminUploadAudioExplainer: (params: {
    language: AudioLanguage;
    file: File;
    title: string;
    narrationScript: string;
  }) => Promise<void>;
  adminToggleAudioExplainerPublish: (
    record: SiteAudioExplainerRecord,
    publish: boolean
  ) => Promise<void>;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

const DEFAULT_SETTINGS: PlatformSettingsRecord = {
  id: 'default',
  defaultBrokeragePercent: 2.5,
  gstPercent: 18,
  matchingRateTolerancePercent: 10,
};

const PUBLIC_PAGE_SLUGS: PublicPage[] = [
  'home',
  'marketplace',
  'market-rates',
  'category-details',
  'how-it-works',
  'buy-credits',
  'sell-credits',
  'about',
  'contact',
  'faq',
  'terms',
  'privacy',
  'refund',
  'disclaimer',
  'buyer-guidelines',
  'seller-guidelines',
  'grievance',
  'login',
  'login-error',
  'access-denied',
  'profile-completion',
  'password-reset',
];

function resolveRouteFromLocation(): {
  page: PublicPage;
  categoryId?: string;
  offerId?: string;
  customSlug: string;
} {
  if (typeof window === 'undefined') return { page: 'home', customSlug: '/' };
  const params = new URLSearchParams(window.location.search);
  const queryPage = params.get('page') as PublicPage | null;
  if (queryPage && PUBLIC_PAGE_SLUGS.includes(queryPage)) {
    return { page: queryPage, customSlug: queryPage === 'home' ? '/' : `/${queryPage}` };
  }
  const cleanPathname = normalizeSlug(window.location.pathname);
  if (cleanPathname === '/') {
    return { page: 'home', customSlug: '/' };
  }
  const offerMatch = window.location.pathname.match(/^\/offer\/([^/]+)\/?$/i);
  if (offerMatch) {
    let decodedOfferId = offerMatch[1];
    try {
      decodedOfferId = decodeURIComponent(offerMatch[1]);
    } catch {
      decodedOfferId = offerMatch[1];
    }
    return {
      page: 'offer-details',
      offerId: decodedOfferId.trim(),
      customSlug: `/offer/${encodeURIComponent(decodedOfferId.trim())}`,
    };
  }
  if (cleanPathname.startsWith('/category/')) {
    const catId = decodeURIComponent(cleanPathname.slice('/category/'.length));
    return { page: 'category-details', categoryId: catId, customSlug: cleanPathname };
  }
  const rawSlug = cleanPathname.replace(/^\//, '') as PublicPage;
  if (PUBLIC_PAGE_SLUGS.includes(rawSlug)) {
    return { page: rawSlug, customSlug: cleanPathname };
  }
  return { page: 'custom-page', customSlug: cleanPathname };
}

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(firebaseConfigError);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [userRecord, setUserRecord] = useState<UserRecord | null>(null);
  const [pendingOnboardingRole, setPendingOnboardingRole] = useState<'buyer' | 'seller' | null>(null);
  const pendingAuthIntentRef = useRef<'buyer' | 'seller' | 'facilitator' | 'admin' | null>(null);

  const initialSearchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const initialListingParam = initialSearchParams?.get('listing') || null;
  const initialRoute = resolveRouteFromLocation();

  const [role, setRole] = useState<UserRole>('public');
  const [publicPage, setPublicPage] = useState<PublicPage>(() => initialRoute.page);
  const [activeCustomSlug, setActiveCustomSlug] = useState<string>(() => initialRoute.customSlug);
  const [pendingListingDeepLink, setPendingListingDeepLink] = useState<string | null>(initialListingParam);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => initialRoute.categoryId || '');
  const [selectedPublicOfferId, setSelectedPublicOfferId] = useState<string | null>(
    () => initialRoute.offerId || null
  );
  const [pendingOfferDeepLink, setPendingOfferDeepLink] = useState<string | null>(
    () => (initialRoute.page === 'offer-details' && initialRoute.offerId ? initialRoute.offerId : null)
  );
  const [viewingPublicOfferWhileSignedIn, setViewingPublicOfferWhileSignedIn] = useState<boolean>(
    () => initialRoute.page === 'offer-details' && Boolean(initialRoute.offerId)
  );
  const [buyerTab, setBuyerTabState] = useState<BuyerTab>('overview');
  const [sellerTab, setSellerTabState] = useState<SellerTab>('overview');
  const [facilitatorTab, setFacilitatorTabState] = useState<FacilitatorTab>('overview');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');

  const [selectedRequirementId, setSelectedRequirementId] = useState<string | null>(null);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const [currentBuyer, setCurrentBuyer] = useState<BuyerAccount | null>(null);
  const [currentSeller, setCurrentSeller] = useState<SellerAccount | null>(null);
  const [currentFacilitator, setCurrentFacilitator] = useState<FacilitatorAccount | null>(null);
  const [currentAdmin, setCurrentAdmin] = useState<AdminAccount | null>(null);

  const [categories, setCategories] = useState<EPRCategory[]>([]);
  const [subcategories, setSubcategories] = useState<EPRSubcategory[]>([]);
  const [marketRates, setMarketRates] = useState<MarketRateRecord[]>([]);
  const [publishedRates, setPublishedRates] = useState<PublishedEprRate[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [buyers, setBuyers] = useState<BuyerAccount[]>([]);
  const [sellers, setSellers] = useState<SellerAccount[]>([]);
  const [facilitators, setFacilitators] = useState<FacilitatorAccount[]>([]);
  const [authorizedFacilitators, setAuthorizedFacilitators] = useState<AuthorizedFacilitator[]>([]);
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [requirements, setRequirements] = useState<BuyerRequirement[]>([]);
  const [allOpenRequirements, setAllOpenRequirements] = useState<BuyerRequirement[]>([]);
  const [requirementOffers, setRequirementOffers] = useState<RequirementOffer[]>([]);
  const [listings, setListings] = useState<SellerListing[]>([]);
  const [publicListings, setPublicListings] = useState<SellerListing[]>([]);
  const [publicSellerOffers, setPublicSellerOffers] = useState<SellerOfferRecord[]>([]);
  const [sellerOffers, setSellerOffers] = useState<SellerOfferRecord[]>([]);
  const [offerEnquiries, setOfferEnquiries] = useState<OfferEnquiryRecord[]>([]);
  const [matches, setMatches] = useState<MatchOpportunity[]>([]);
  const [offers, setOffers] = useState<MarketplaceOffer[]>([]);

  const openMatchedRequirements = useMemo(
    () => allOpenRequirements.filter((req) => sellerCanViewRequirement(currentSeller, req)),
    [allOpenRequirements, currentSeller]
  );
  const [negotiations, setNegotiations] = useState<NegotiationEntry[]>([]);
  const [orders, setOrders] = useState<MarketplaceOrder[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [emailDeliveryLogs, setEmailDeliveryLogs] = useState<EmailDeliveryLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettingsRecord>(DEFAULT_SETTINGS);
  const [seoPages, setSeoPages] = useState<SeoPageRecord[]>([]);
  const [seoSettings, setSeoSettings] = useState<SeoSettingsRecord | null>(null);
  const [seoLogs, setSeoLogs] = useState<SeoChangeLog[]>([]);
  const [audioExplainers, setAudioExplainers] = useState<SiteAudioExplainerRecord[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const navigatePublic = (page: PublicPage, categoryId?: string, customSlug?: string) => {
    setViewingPublicOfferWhileSignedIn(false);
    if (role !== 'public' && page !== 'login') {
      setRole('public');
    }
    setPublicPage(page);
    if (categoryId) setSelectedCategoryId(categoryId);
    if (page !== 'offer-details') {
      setSelectedPublicOfferId(null);
    }

    let nextPath = page === 'home' ? '/' : `/${page}`;
    if (page === 'category-details' && (categoryId || selectedCategoryId)) {
      nextPath = `/category/${encodeURIComponent(categoryId || selectedCategoryId)}`;
    } else if (page === 'custom-page' && customSlug) {
      nextPath = normalizeSlug(customSlug);
    }
    setActiveCustomSlug(nextPath);

    if (typeof window !== 'undefined') {
      if (window.location.pathname !== nextPath || window.location.search) {
        window.history.pushState({ publicPage: page, categoryId, customSlug: nextPath }, '', nextPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateToOffer = (offerId: string) => {
    const cleanId = offerId.trim();
    if (!cleanId) return;
    const nextPath = `/offer/${encodeURIComponent(cleanId)}`;
    setSelectedPublicOfferId(cleanId);
    setPublicPage('offer-details');
    setActiveCustomSlug(nextPath);
    if (role !== 'public') {
      setViewingPublicOfferWhileSignedIn(true);
    }
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== nextPath || window.location.search) {
        window.history.pushState({ publicPage: 'offer-details', offerId: cleanId }, '', nextPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const returnToPortalDashboard = () => {
    setViewingPublicOfferWhileSignedIn(false);
    setPendingOfferDeepLink(null);
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/offer/')) {
      window.history.pushState({}, '', '/');
    }
  };

  const startBuyerAuthForOffer = (offerId: string) => {
    const cleanId = offerId.trim();
    if (cleanId) {
      setPendingOfferDeepLink(cleanId);
      setSelectedPublicOfferId(cleanId);
    }
    setPendingOnboardingRole('buyer');
    setViewingPublicOfferWhileSignedIn(false);
    setPublicPage('login');
    setActiveCustomSlug('/login');
    if (typeof window !== 'undefined') {
      window.history.pushState({ publicPage: 'login', offerId: cleanId }, '', '/login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const next = resolveRouteFromLocation();
      setPublicPage(next.page);
      setActiveCustomSlug(next.customSlug);
      if (next.categoryId) setSelectedCategoryId(next.categoryId);
      if (next.page === 'offer-details' && next.offerId) {
        setSelectedPublicOfferId(next.offerId);
        setViewingPublicOfferWhileSignedIn(true);
      } else {
        setSelectedPublicOfferId(null);
        setViewingPublicOfferWhileSignedIn(false);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const showingOfferPage =
      publicPage === 'offer-details' &&
      Boolean(selectedPublicOfferId) &&
      (role === 'public' || viewingPublicOfferWhileSignedIn);

    if (showingOfferPage && selectedPublicOfferId) {
      const matched =
        publicSellerOffers.find((o) => o.id === selectedPublicOfferId) ||
        sellerOffers.find((o) => o.id === selectedPublicOfferId) ||
        null;
      const offerSeo = buildOfferSeoMetadata(
        matched ? toSellerOfferBase(matched) : null,
        selectedPublicOfferId
      );
      applyResolvedSeoToDocument({
        pageTitle: offerSeo.pageTitle,
        seoTitle: offerSeo.seoTitle,
        metaDescription: offerSeo.metaDescription,
        canonicalUrl: offerSeo.canonicalUrl,
        robots: offerSeo.robots,
        ogTitle: offerSeo.ogTitle,
        ogDescription: offerSeo.ogDescription,
        ogImage: offerSeo.ogImage,
        ogType: offerSeo.ogType,
        ogSiteName: offerSeo.ogSiteName,
        twitterCard: offerSeo.twitterCard,
        twitterTitle: offerSeo.twitterTitle,
        twitterDescription: offerSeo.twitterDescription,
        twitterImage: offerSeo.twitterImage,
        structuredData: offerSeo.structuredData,
      });
      return;
    }

    let routePath = '/';
    if (role === 'buyer') routePath = '/buyer';
    else if (role === 'seller') routePath = '/seller';
    else if (role === 'facilitator') routePath = '/facilitator';
    else if (role === 'admin') routePath = '/admin';
    else if (publicPage === 'home') routePath = '/';
    else if (publicPage === 'category-details' && selectedCategoryId) {
      routePath = `/category/${encodeURIComponent(selectedCategoryId)}`;
    } else if (publicPage === 'custom-page') {
      routePath = activeCustomSlug || '/';
    } else {
      routePath = `/${publicPage}`;
    }

    const resolved = resolveMetadataForPath(
      routePath,
      seoPages.map(toSeoPageInput),
      categories.map((c) => ({
        id: c.id,
        code: c.code,
        name: c.name,
        shortName: c.shortName,
        description: c.description,
        unit: c.unit,
        active: c.active,
      }))
    );
    applyResolvedSeoToDocument(resolved);
  }, [
    publicPage,
    activeCustomSlug,
    selectedCategoryId,
    selectedPublicOfferId,
    viewingPublicOfferWhileSignedIn,
    role,
    seoPages,
    categories,
    publicSellerOffers,
    sellerOffers,
  ]);

  const setBuyerTab = (tab: BuyerTab, id?: string) => {
    setBuyerTabState(tab);
    if (id) {
      if (tab === 'requirement-details') setSelectedRequirementId(id);
      if (tab === 'offer-details') setSelectedOfferId(id);
      if (tab === 'order-details') setSelectedOrderId(id);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setSellerTab = (tab: SellerTab, id?: string) => {
    setSellerTabState(tab);
    if (id) {
      if (tab === 'listing-details') setSelectedListingId(id);
      if (tab === 'offer-details') setSelectedOfferId(id);
      if (tab === 'order-details') setSelectedOrderId(id);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setFacilitatorTab = (tab: FacilitatorTab, id?: string) => {
    setFacilitatorTabState(tab);
    if (id && tab === 'match-details') setSelectedMatchId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 1. Boot Connection Test
  useEffect(() => {
    let mounted = true;
    (async () => {
      const res = await testFirestoreConnection();
      if (!mounted) return;
      if (!res.ok) {
        setConnectionError(res.error || 'Unable to connect to the trading platform.');
      } else {
        setConnectionError(null);
        setFirebaseReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // 2. Public Real-Time Listeners (categories, subcategories, market_rates, published_rates, transactions, anonymized active listings)
  useEffect(() => {
    if (!firebaseReady || !db) return;
    const unsubs: Unsubscribe[] = [];

    const onErr = (_path: string) => (err: unknown) => {
      setPermissionError('Unable to load marketplace data right now. Please refresh the page.');
      try {
        handleFirestoreError(err, OperationType.LIST, _path);
      } catch {
        // already logged internally
      }
    };

    if (role !== 'admin') {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'categories'), where('active', '==', true)),
          (snap) => {
            const list = snap.docs.map((d) => d.data() as EPRCategory);
            setCategories(list);
            if (list.length > 0 && !selectedCategoryId) {
              setSelectedCategoryId(list[0].id);
            }
          },
          onErr('categories')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'subcategories'), where('active', '==', true)),
          (snap) => setSubcategories(snap.docs.map((d) => d.data() as EPRSubcategory)),
          onErr('subcategories')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'published_rates'), where('published', '==', true)),
          (snap) => setPublishedRates(snap.docs.map((d) => d.data() as PublishedEprRate)),
          onErr('published_rates')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'seo_pages'), where('published', '==', true)),
          (snap) => setSeoPages(snap.docs.map((d) => d.data() as SeoPageRecord)),
          onErr('seo_pages')
        )
      );

      unsubs.push(
        onSnapshot(
          doc(db, 'seo_settings', 'default'),
          (snap) => {
            if (snap.exists()) setSeoSettings(snap.data() as SeoSettingsRecord);
          },
          onErr('seo_settings/default')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'site_audio_explainers'), where('published', '==', true)),
          (snap) => setAudioExplainers(snap.docs.map((d) => d.data() as SiteAudioExplainerRecord)),
          onErr('site_audio_explainers')
        )
      );
    }

    unsubs.push(
      onSnapshot(
        collection(db, 'market_rates'),
        (snap) => setMarketRates(snap.docs.map((d) => d.data() as MarketRateRecord)),
        onErr('market_rates')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'transactions'),
        (snap) => setTransactions(snap.docs.map((d) => d.data() as TransactionRecord)),
        onErr('transactions')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'seller_listings'), where('status', 'in', ['Active', 'Partially Allocated'])),
        (snap) => setPublicListings(snap.docs.map((d) => d.data() as SellerListing)),
        onErr('seller_listings')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'seller_offers'), where('status', '==', 'Active')),
        (snap) => setPublicSellerOffers(sortOffersNewestFirst(snap.docs.map((d) => d.data() as SellerOfferRecord))),
        onErr('seller_offers')
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [firebaseReady, role]);

  const resolveOrBootstrapFacilitator = async (
    fbUser: FirebaseUser
  ): Promise<{ status: 'active'; facilitator: FacilitatorAccount } | { status: 'inactive' } | { status: 'none' }> => {
    const emailLower = (fbUser.email || '').trim().toLowerCase();
    const [facSnap, authFacSnap] = await Promise.all([
      getDoc(doc(db, 'facilitators', fbUser.uid)),
      emailLower ? getDoc(doc(db, 'authorized_facilitators', emailLower)) : Promise.resolve(null),
    ]);

    const authFac = authFacSnap?.exists() ? (authFacSnap.data() as AuthorizedFacilitator) : null;
    if (authFac && authFac.status !== 'Active') {
      return { status: 'inactive' };
    }

    if (facSnap.exists()) {
      const fac = facSnap.data() as FacilitatorAccount;
      if (fac.status !== 'Active') {
        return { status: 'inactive' };
      }
      if (authFac && authFac.linkedUid !== fbUser.uid) {
        await updateDoc(doc(db, 'authorized_facilitators', emailLower), {
          linkedUid: fbUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
      return { status: 'active', facilitator: fac };
    }

    if (authFac && authFac.status === 'Active') {
      const newFac: FacilitatorAccount = {
        uid: fbUser.uid,
        employeeId: authFac.employeeId || `EMP-${Date.now().toString().slice(-4)}`,
        name: authFac.name || fbUser.displayName || 'EPR Bazaar Facilitator',
        email: emailLower,
        department: authFac.department || 'Trading Desk',
        status: 'Active',
      };
      await setDoc(doc(db, 'facilitators', fbUser.uid), {
        ...newFac,
        createdAt: serverTimestamp(),
      });
      if (authFac.linkedUid !== fbUser.uid) {
        await updateDoc(doc(db, 'authorized_facilitators', emailLower), {
          linkedUid: fbUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
      return { status: 'active', facilitator: newFac };
    }

    return { status: 'none' };
  };

  // 3. Auth State Listener
  useEffect(() => {
    if (!firebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setAuthUser(fbUser);
      setPermissionError(null);
      if (!fbUser) {
        setUserRecord(null);
        setCurrentBuyer(null);
        setCurrentSeller(null);
        setCurrentFacilitator(null);
        setCurrentAdmin(null);
        setRole('public');
        setAuthLoading(false);
        return;
      }

      if (!fbUser.emailVerified) {
        setPermissionError(
          'Your account email address is not verified yet. Please verify your email address before signing in.'
        );
        setRole('public');
        setAuthLoading(false);
        return;
      }

      try {
        const intent = pendingAuthIntentRef.current;

        // Check admin record or bootstrapped admin email (unless explicitly signing into facilitator login with dual role)
        const adminDoc = await getDoc(doc(db, 'admins', fbUser.uid));
        const isAdminUser =
          adminDoc.exists() || (fbUser.email === BOOTSTRAPPED_ADMIN_EMAIL && fbUser.emailVerified);

        if (isAdminUser && intent !== 'facilitator') {
          const adm: AdminAccount = adminDoc.exists()
            ? (adminDoc.data() as AdminAccount)
            : {
                uid: fbUser.uid,
                name: fbUser.displayName || 'Platform Administrator',
                email: fbUser.email || BOOTSTRAPPED_ADMIN_EMAIL,
                roleTitle: 'Super Administrator',
                status: 'Active',
              };
          setCurrentAdmin(adm);
          setRole('admin');
          setAuthLoading(false);
          return;
        }

        // Check facilitator record or authorised Google email allowlist
        if (intent !== 'buyer' && intent !== 'seller' && intent !== 'admin') {
          const facResult = await resolveOrBootstrapFacilitator(fbUser);
          if (facResult.status === 'inactive') {
            setPublicPage('access-denied');
            setRole('public');
            setAuthLoading(false);
            return;
          }
          if (facResult.status === 'active') {
            setCurrentFacilitator(facResult.facilitator);
            setRole('facilitator');
            setAuthLoading(false);
            return;
          }
        }

        if (intent === 'facilitator' || intent === 'admin') {
          setRole('public');
          setAuthLoading(false);
          return;
        }

        // Check user record (buyer or seller)
        const userSnap = await getDoc(doc(db, 'users', fbUser.uid));
        if (!userSnap.exists()) {
          // Signed in via Google for first time -> require profile completion
          setUserRecord(null);
          setRole('public');
          setPublicPage('profile-completion');
          setAuthLoading(false);
          return;
        }

        const uRec = userSnap.data() as UserRecord;
        setUserRecord(uRec);
        if (!uRec.profileCompleted) {
          setPendingOnboardingRole(uRec.role === 'seller' ? 'seller' : 'buyer');
          setRole('public');
          setPublicPage('profile-completion');
          setAuthLoading(false);
          return;
        }

        if (uRec.role === 'buyer') {
          const bSnap = await getDoc(doc(db, 'buyers', fbUser.uid));
          setCurrentBuyer(bSnap.exists() ? (bSnap.data() as BuyerAccount) : null);
          setRole('buyer');
        } else if (uRec.role === 'seller') {
          const sSnap = await getDoc(doc(db, 'sellers', fbUser.uid));
          setCurrentSeller(sSnap.exists() ? (sSnap.data() as SellerAccount) : null);
          setRole('seller');
        } else {
          setPublicPage('access-denied');
          setRole('public');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setPermissionError(msg);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsub();
  }, []);

  // 4. Role-Specific Real-Time Firestore Listeners (Only active when authenticated & role resolved!)
  useEffect(() => {
    if (!firebaseReady || !db || !authUser || role === 'public') return;
    setDataLoading(true);
    const uid = authUser.uid;
    const unsubs: Unsubscribe[] = [];

    const onErr = (path: string) => (err: unknown) => {
      setPermissionError('Unable to sync your account data right now. Please refresh or contact support.');
      setDataLoading(false);
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch {
        // logged
      }
    };

    const done = () => setDataLoading(false);

    if (role === 'buyer') {
      unsubs.push(
        onSnapshot(doc(db, 'buyers', uid), (s) => {
          if (s.exists()) setCurrentBuyer(s.data() as BuyerAccount);
          done();
        }, onErr(`buyers/${uid}`))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'buyer_requirements'), where('buyerUid', '==', uid)), (s) => {
          setRequirements(s.docs.map((d) => d.data() as BuyerRequirement));
        }, onErr('buyer_requirements'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'matches'), where('buyerUid', '==', uid)), (s) => {
          setMatches(s.docs.map((d) => d.data() as MatchOpportunity));
        }, onErr('matches'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'offers'), where('partyUid', '==', uid)), (s) => {
          setOffers(s.docs.map((d) => d.data() as MarketplaceOffer));
        }, onErr('offers'))
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'negotiations'), where('buyerUid', '==', uid), where('visibleToBuyer', '==', true)),
          (s) => setNegotiations(s.docs.map((d) => d.data() as NegotiationEntry)),
          onErr('negotiations')
        )
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'orders'), where('buyerUid', '==', uid)), (s) => {
          setOrders(s.docs.map((d) => d.data() as MarketplaceOrder));
        }, onErr('orders'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'payments'), where('buyerUid', '==', uid)), (s) => {
          setPayments(s.docs.map((d) => d.data() as PaymentRecord));
        }, onErr('payments'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'invoices'), where('buyerUid', '==', uid)), (s) => {
          setInvoices(s.docs.map((d) => d.data() as InvoiceRecord));
        }, onErr('invoices'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'documents'), where('ownerUid', '==', uid)), (s) => {
          setDocuments(s.docs.map((d) => d.data() as DocumentRecord));
        }, onErr('documents'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'notifications'), where('recipientUid', '==', uid)), (s) => {
          setNotifications(s.docs.map((d) => d.data() as NotificationItem));
        }, onErr('notifications'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'offer_enquiries'), where('buyerUid', '==', uid)), (s) => {
          setOfferEnquiries(sortEnquiriesNewestFirst(s.docs.map((d) => d.data() as OfferEnquiryRecord)));
        }, onErr('offer_enquiries'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'requirement_offers'), where('buyerUid', '==', uid)), (s) => {
          const rows = s.docs.map((d) => d.data() as RequirementOffer);
          setRequirementOffers(sortOffersNewestFirst(rows as unknown as SellerOfferRecord[]) as unknown as RequirementOffer[]);
        }, onErr('requirement_offers'))
      );
    } else if (role === 'seller') {
      unsubs.push(
        onSnapshot(doc(db, 'sellers', uid), (s) => {
          if (s.exists()) setCurrentSeller(s.data() as SellerAccount);
          done();
        }, onErr(`sellers/${uid}`))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'seller_listings'), where('sellerUid', '==', uid)), (s) => {
          setListings(s.docs.map((d) => d.data() as SellerListing));
        }, onErr('seller_listings'))
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'buyer_requirements'), where('status', 'in', ['Open', 'Active', 'Partially Matched'])),
          (s) => {
            setAllOpenRequirements(s.docs.map((d) => d.data() as BuyerRequirement));
          },
          onErr('buyer_requirements')
        )
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'requirement_offers'), where('sellerUid', '==', uid)), (s) => {
          const rows = s.docs.map((d) => d.data() as RequirementOffer);
          setRequirementOffers(sortOffersNewestFirst(rows as unknown as SellerOfferRecord[]) as unknown as RequirementOffer[]);
        }, onErr('requirement_offers'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'matches'), where('sellerUid', '==', uid)), (s) => {
          setMatches(s.docs.map((d) => d.data() as MatchOpportunity));
        }, onErr('matches'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'offers'), where('partyUid', '==', uid)), (s) => {
          setOffers(s.docs.map((d) => d.data() as MarketplaceOffer));
        }, onErr('offers'))
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'negotiations'), where('sellerUid', '==', uid), where('visibleToSeller', '==', true)),
          (s) => setNegotiations(s.docs.map((d) => d.data() as NegotiationEntry)),
          onErr('negotiations')
        )
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'orders'), where('sellerUid', '==', uid)), (s) => {
          setOrders(s.docs.map((d) => d.data() as MarketplaceOrder));
        }, onErr('orders'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'payments'), where('sellerUid', '==', uid)), (s) => {
          setPayments(s.docs.map((d) => d.data() as PaymentRecord));
        }, onErr('payments'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'invoices'), where('sellerUid', '==', uid)), (s) => {
          setInvoices(s.docs.map((d) => d.data() as InvoiceRecord));
        }, onErr('invoices'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'documents'), where('ownerUid', '==', uid)), (s) => {
          setDocuments(s.docs.map((d) => d.data() as DocumentRecord));
        }, onErr('documents'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'notifications'), where('recipientUid', '==', uid)), (s) => {
          setNotifications(s.docs.map((d) => d.data() as NotificationItem));
        }, onErr('notifications'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'seller_offers'), where('sellerUid', '==', uid)), (s) => {
          setSellerOffers(sortOffersNewestFirst(s.docs.map((d) => d.data() as SellerOfferRecord)));
        }, onErr('seller_offers'))
      );
      unsubs.push(
        onSnapshot(query(collection(db, 'offer_enquiries'), where('sellerUid', '==', uid)), (s) => {
          setOfferEnquiries(sortEnquiriesNewestFirst(s.docs.map((d) => d.data() as OfferEnquiryRecord)));
        }, onErr('offer_enquiries'))
      );
    } else if (role === 'facilitator' || role === 'admin') {
      unsubs.push(onSnapshot(collection(db, 'buyers'), (s) => { setBuyers(s.docs.map((d) => d.data() as BuyerAccount)); done(); }, onErr('buyers')));
      unsubs.push(onSnapshot(collection(db, 'sellers'), (s) => setSellers(s.docs.map((d) => d.data() as SellerAccount)), onErr('sellers')));
      unsubs.push(onSnapshot(collection(db, 'buyer_requirements'), (s) => setRequirements(s.docs.map((d) => d.data() as BuyerRequirement)), onErr('buyer_requirements')));
      unsubs.push(onSnapshot(collection(db, 'requirement_offers'), (s) => {
        const rows = s.docs.map((d) => d.data() as RequirementOffer);
        setRequirementOffers(sortOffersNewestFirst(rows as unknown as SellerOfferRecord[]) as unknown as RequirementOffer[]);
      }, onErr('requirement_offers')));
      unsubs.push(onSnapshot(collection(db, 'seller_listings'), (s) => setListings(s.docs.map((d) => d.data() as SellerListing)), onErr('seller_listings')));
      unsubs.push(onSnapshot(collection(db, 'seller_offers'), (s) => setSellerOffers(sortOffersNewestFirst(s.docs.map((d) => d.data() as SellerOfferRecord))), onErr('seller_offers')));
      unsubs.push(onSnapshot(collection(db, 'offer_enquiries'), (s) => setOfferEnquiries(sortEnquiriesNewestFirst(s.docs.map((d) => d.data() as OfferEnquiryRecord))), onErr('offer_enquiries')));
      unsubs.push(onSnapshot(collection(db, 'matches'), (s) => setMatches(s.docs.map((d) => d.data() as MatchOpportunity)), onErr('matches')));
      unsubs.push(onSnapshot(collection(db, 'offers'), (s) => setOffers(s.docs.map((d) => d.data() as MarketplaceOffer)), onErr('offers')));
      unsubs.push(onSnapshot(collection(db, 'negotiations'), (s) => setNegotiations(s.docs.map((d) => d.data() as NegotiationEntry)), onErr('negotiations')));
      unsubs.push(onSnapshot(collection(db, 'orders'), (s) => setOrders(s.docs.map((d) => d.data() as MarketplaceOrder)), onErr('orders')));
      unsubs.push(onSnapshot(collection(db, 'payments'), (s) => setPayments(s.docs.map((d) => d.data() as PaymentRecord)), onErr('payments')));
      unsubs.push(onSnapshot(collection(db, 'invoices'), (s) => setInvoices(s.docs.map((d) => d.data() as InvoiceRecord)), onErr('invoices')));
      unsubs.push(onSnapshot(collection(db, 'documents'), (s) => setDocuments(s.docs.map((d) => d.data() as DocumentRecord)), onErr('documents')));
      unsubs.push(onSnapshot(query(collection(db, 'notifications'), where('recipientUid', '==', uid)), (s) => setNotifications(s.docs.map((d) => d.data() as NotificationItem)), onErr('notifications')));
      unsubs.push(onSnapshot(collection(db, 'email_delivery_logs'), (s) => setEmailDeliveryLogs(s.docs.map((d) => d.data() as EmailDeliveryLog)), onErr('email_delivery_logs')));

      if (role === 'admin') {
        unsubs.push(onSnapshot(collection(db, 'categories'), (s) => setCategories(s.docs.map((d) => d.data() as EPRCategory)), onErr('categories')));
        unsubs.push(onSnapshot(collection(db, 'subcategories'), (s) => setSubcategories(s.docs.map((d) => d.data() as EPRSubcategory)), onErr('subcategories')));
        unsubs.push(onSnapshot(collection(db, 'published_rates'), (s) => setPublishedRates(s.docs.map((d) => d.data() as PublishedEprRate)), onErr('published_rates')));
        unsubs.push(onSnapshot(collection(db, 'facilitators'), (s) => setFacilitators(s.docs.map((d) => d.data() as FacilitatorAccount)), onErr('facilitators')));
        unsubs.push(onSnapshot(collection(db, 'authorized_facilitators'), (s) => setAuthorizedFacilitators(s.docs.map((d) => d.data() as AuthorizedFacilitator)), onErr('authorized_facilitators')));
        unsubs.push(onSnapshot(collection(db, 'admins'), (s) => setAdmins(s.docs.map((d) => d.data() as AdminAccount)), onErr('admins')));
        unsubs.push(onSnapshot(collection(db, 'audit_logs'), (s) => setAuditLogs(s.docs.map((d) => d.data() as AuditLogEntry)), onErr('audit_logs')));
        unsubs.push(
          onSnapshot(doc(db, 'platform_settings', 'default'), (s) => {
            if (s.exists()) setPlatformSettings(s.data() as PlatformSettingsRecord);
          }, onErr('platform_settings/default'))
        );
        unsubs.push(
          onSnapshot(collection(db, 'seo_pages'), (s) => {
            setSeoPages(s.docs.map((d) => d.data() as SeoPageRecord));
          }, onErr('seo_pages'))
        );
        unsubs.push(
          onSnapshot(doc(db, 'seo_settings', 'default'), (s) => {
            if (s.exists()) setSeoSettings(s.data() as SeoSettingsRecord);
          }, onErr('seo_settings/default'))
        );
        unsubs.push(
          onSnapshot(collection(db, 'seo_logs'), (s) => {
            setSeoLogs(s.docs.map((d) => d.data() as SeoChangeLog));
          }, onErr('seo_logs'))
        );
        unsubs.push(
          onSnapshot(collection(db, 'site_audio_explainers'), (s) => {
            setAudioExplainers(s.docs.map((d) => d.data() as SiteAudioExplainerRecord));
          }, onErr('site_audio_explainers'))
        );
      }
    }

    return () => unsubs.forEach((u) => u());
  }, [firebaseReady, authUser, role]);

  // Handle post-login deep link (?listing=...)
  useEffect(() => {
    if (!pendingListingDeepLink || role === 'public') return;
    const refId = pendingListingDeepLink;
    if (role === 'buyer') {
      if (refId.startsWith('REQ-')) {
        setBuyerTabState('requirement-details');
        setSelectedRequirementId(refId);
      } else {
        setBuyerTabState('notifications');
      }
      setPendingListingDeepLink(null);
    } else if (role === 'seller') {
      if (refId.startsWith('LST-')) {
        setSellerTabState('listing-details');
        setSelectedListingId(refId);
      } else {
        setSellerTabState('notifications');
      }
      setPendingListingDeepLink(null);
    } else if (role === 'facilitator') {
      setFacilitatorTabState(refId.startsWith('REQ-') ? 'buyer-requirements' : 'seller-listings');
      setPendingListingDeepLink(null);
    } else if (role === 'admin') {
      setAdminTab(refId.startsWith('REQ-') ? 'requirement-approval' : 'listing-approval');
      setPendingListingDeepLink(null);
    }
  }, [pendingListingDeepLink, role]);

  // Handle post-login return to shared offer link (/offer/:offerId)
  useEffect(() => {
    if (!pendingOfferDeepLink || role === 'public') return;
    const offerId = pendingOfferDeepLink;
    const nextPath = `/offer/${encodeURIComponent(offerId)}`;
    setSelectedPublicOfferId(offerId);
    setPublicPage('offer-details');
    setActiveCustomSlug(nextPath);
    setViewingPublicOfferWhileSignedIn(true);
    setPendingOfferDeepLink(null);
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.replaceState({ publicPage: 'offer-details', offerId }, '', nextPath);
    }
  }, [pendingOfferDeepLink, role]);

  const signInGoogleForRole = async (targetRole: 'buyer' | 'seller' | 'facilitator' | 'admin') => {
    if (!auth) throw new Error('Authentication service is unavailable right now. Please refresh.');
    if (targetRole === 'buyer' || targetRole === 'seller') {
      setPendingOnboardingRole(targetRole);
    }
    pendingAuthIntentRef.current = targetRole;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        await signOut(auth);
        throw new Error('Your Google account email is not verified.');
      }

      if (targetRole === 'admin') {
        const admDoc = await getDoc(doc(db, 'admins', cred.user.uid));
        if (!admDoc.exists() && cred.user.email !== BOOTSTRAPPED_ADMIN_EMAIL) {
          await signOut(auth);
          setPublicPage('access-denied');
          throw new Error('This Google account is not authorised for Admin access.');
        }
      } else if (targetRole === 'facilitator') {
        const facResult = await resolveOrBootstrapFacilitator(cred.user);
        if (facResult.status !== 'active') {
          await signOut(auth);
          setPublicPage('access-denied');
          throw new Error(
            facResult.status === 'inactive'
              ? 'This facilitator account has been deactivated by an administrator.'
              : 'This Google account is not authorised for Portal Facilitator access. Please contact your administrator.'
          );
        }
        setCurrentFacilitator(facResult.facilitator);
        setRole('facilitator');
        await writeAuditLog(
          cred.user.uid,
          cred.user.email || '',
          'Facilitator',
          'Facilitator Google Sign-In',
          facResult.facilitator.employeeId,
          `Signed in with authorised Google account ${cred.user.email}`
        );
        addToast({ type: 'success', title: `Welcome, ${facResult.facilitator.name}` });
      }
    } finally {
      pendingAuthIntentRef.current = null;
    }
  };

  const signInStaffEmailPassword = async (
    email: string,
    password: string,
    expectedRole: 'facilitator' | 'admin'
  ) => {
    if (!auth) throw new Error('Authentication service is unavailable right now. Please refresh.');
    pendingAuthIntentRef.current = expectedRole;
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        await signOut(auth);
        throw new Error(
          'This staff account email is not verified yet. Please verify the email before signing in.'
        );
      }
      if (expectedRole === 'facilitator') {
        const facResult = await resolveOrBootstrapFacilitator(cred.user);
        if (facResult.status !== 'active') {
          await signOut(auth);
          setPublicPage('access-denied');
          throw new Error('No active facilitator record found for this account.');
        }
        setCurrentFacilitator(facResult.facilitator);
        setRole('facilitator');
      } else {
        const admSnap = await getDoc(doc(db, 'admins', cred.user.uid));
        if (!admSnap.exists() && cred.user.email !== BOOTSTRAPPED_ADMIN_EMAIL) {
          await signOut(auth);
          setPublicPage('access-denied');
          throw new Error('No active administrator record found for this account.');
        }
      }
    } finally {
      pendingAuthIntentRef.current = null;
    }
  };

  const sendFacilitatorPasswordReset = async (email: string) => {
    if (!auth) throw new Error('Authentication service is unavailable right now. Please refresh.');
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Please enter a valid authorised email address.');
    }
    await sendPasswordResetEmail(auth, cleanEmail);
    addToast({ type: 'success', title: 'Password reset instructions sent to your email' });
  };

  const submitOnboardingProfile = async (data: {
    companyName: string;
    contactPerson: string;
    mobile: string;
    gstin: string;
    cin?: string;
    eprRegNo: string;
    city: string;
    state: string;
    recyclerType?: string;
    dealingCategories?: string[];
  }) => {
    if (!authUser) throw new Error('Authenticated session required.');
    const chosenRole = pendingOnboardingRole || 'buyer';
    await completeCompanyOnboarding({
      uid: authUser.uid,
      email: authUser.email || '',
      displayName: authUser.displayName || data.contactPerson,
      role: chosenRole,
      ...data,
    });
    await writeAuditLog(
      authUser.uid,
      authUser.email || '',
      chosenRole,
      'Completed Onboarding Profile',
      data.companyName,
      `Registered ${chosenRole} account with GSTIN ${data.gstin}`
    );
    setRole(chosenRole);
    addToast({ type: 'success', title: 'Company profile completed' });
  };

  const logout = async () => {
    if (auth) await signOut(auth);
    setRole('public');
    setPublicPage('home');
    setPendingOnboardingRole(null);
    setBuyers([]);
    setSellers([]);
    setFacilitators([]);
    setAuthorizedFacilitators([]);
    setAdmins([]);
    setRequirements([]);
    setAllOpenRequirements([]);
    setRequirementOffers([]);
    setListings([]);
    setSellerOffers([]);
    setOfferEnquiries([]);
    setViewingPublicOfferWhileSignedIn(false);
    setPendingOfferDeepLink(null);
    setMatches([]);
    setOffers([]);
    setNegotiations([]);
    setOrders([]);
    setPayments([]);
    setInvoices([]);
    setDocuments([]);
    setNotifications([]);
    setEmailDeliveryLogs([]);
    setAuditLogs([]);
    setSeoLogs([]);
    addToast({ type: 'info', title: 'Signed out' });
  };

  const triggerListingEmailDispatch = async (
    listingId: string,
    notificationType: 'buyer_requirement' | 'seller_listing'
  ) => {
    if (!authUser) return;
    try {
      const idToken = await authUser.getIdToken();
      const emailRes = await dispatchCategoryEmailNotificationsApi(idToken, listingId, notificationType);
      if (emailRes.ok) {
        if ((emailRes.dispatchedCount || 0) > 0) {
          addToast({
            type: 'success',
            title: `Email alerts sent to ${emailRes.dispatchedCount} matched ${
              notificationType === 'buyer_requirement' ? 'seller(s)' : 'buyer(s)'
            }`,
          });
        } else if ((emailRes.failedCount || 0) > 0) {
          addToast({
            type: 'warning',
            title: `${emailRes.failedCount} email alert(s) failed & logged for retry`,
            description: emailRes.providerConfigured === false
              ? 'Email delivery is currently pending activation.'
              : undefined,
          });
        }
      } else if (emailRes.error && !emailRes.serviceUnavailable) {
        addToast({
          type: 'warning',
          title: 'Email notification dispatch skipped',
          description: emailRes.error,
        });
      }
    } catch {
      // Do not block Firestore listing save if notification endpoint is unavailable
    }
  };

  const submitBuyerRequirement = async (
    params: {
      category: EPRCategory;
      subcategory: string;
      financialYear: string;
      requiredQty: number;
      maxBuyingRate: number;
      unit?: RateUnit;
      requiredDate?: string;
      additionalNotes?: string;
    },
    asDraft = false
  ) => {
    if (!authUser) throw new Error('Authentication required');
    const id = await createBuyerRequirementDoc(
      {
        buyerUid: authUser.uid,
        ...params,
        asDraft,
      },
      platformSettings.matchingRateTolerancePercent
    );
    await writeAuditLog(
      authUser.uid,
      authUser.email || '',
      'Buyer',
      asDraft ? 'Saved Requirement Draft' : 'Submitted Requirement',
      id,
      `${params.requiredQty} ${params.unit ?? params.category.unit} ${params.category.name}`
    );
    addToast({
      type: 'success',
      title: asDraft ? `Draft ${id} saved` : `Requirement ${id} published`,
    });
    if (!asDraft) {
      await triggerListingEmailDispatch(id, 'buyer_requirement');
    }
    return id;
  };

  const withdrawRequirement = async (id: string) => {
    try {
      await updateDoc(doc(db, 'buyer_requirements', id), {
        status: 'Withdrawn',
        updatedAt: serverTimestamp(),
      });
      addToast({ type: 'warning', title: `Requirement ${id} withdrawn` });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `buyer_requirements/${id}`);
    }
  };

  const submitSellerListing = async (
    params: {
      category: EPRCategory;
      subcategory: string;
      financialYear: string;
      listedQty: number;
      askingRate: number;
      unit?: RateUnit;
      certificateRef?: string;
      additionalInfo?: string;
    },
    asDraft = false
  ) => {
    if (!authUser) throw new Error('Authentication required');
    const isVerifiedSeller = currentSeller?.verification === 'Verified';
    const { id, status } = await createSellerListingDoc(
      {
        sellerUid: authUser.uid,
        ...params,
        asDraft,
        isVerifiedSeller,
      },
      platformSettings.matchingRateTolerancePercent
    );
    await writeAuditLog(
      authUser.uid,
      authUser.email || '',
      'Seller',
      asDraft ? 'Saved Listing Draft' : status === 'Active' ? 'Published Active Listing' : 'Submitted Listing for Approval',
      id,
      `${params.listedQty} ${params.unit ?? params.category.unit} ${params.category.name}`
    );
    addToast({
      type: 'success',
      title: asDraft
        ? `Draft ${id} saved`
        : status === 'Active'
          ? `Listing ${id} published live`
          : `Listing ${id} submitted for Admin approval`,
    });
    if (!asDraft && status === 'Active') {
      await triggerListingEmailDispatch(id, 'seller_listing');
    }
    return id;
  };

  const updateListingStatus = async (id: string, status: SellerListing['status']) => {
    try {
      await updateDoc(doc(db, 'seller_listings', id), {
        status,
        updatedAt: serverTimestamp(),
      });
      if (role === 'admin' || role === 'facilitator') {
        const targetListing = listings.find((l) => l.id === id);
        const cat = categories.find((c) => c.id === targetListing?.categoryId);
        if (cat && targetListing) {
          await recomputeMarketRate(cat, targetListing.financialYear);
        }
      }
      addToast({ type: 'info', title: `Listing ${id} updated to ${status}` });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `seller_listings/${id}`);
    }
  };

  const editListing = async (
    id: string,
    qty: number,
    askingRate: number,
    additionalInfo: string,
    unit?: RateUnit
  ) => {
    const existing = listings.find((l) => l.id === id);
    if (!existing) return;
    const effectiveUnit = unit ?? existing.rate_unit ?? existing.unit;
    const margin = calculateMarginRate(askingRate, effectiveUnit);
    try {
      await updateDoc(doc(db, 'seller_listings', id), {
        listedQty: qty,
        remainingQty: Math.max(0, qty - existing.allocatedQty),
        unit: unit ?? existing.unit,
        askingRate: margin.base_rate,
        base_rate: margin.base_rate,
        rate_unit: margin.rate_unit,
        platform_margin: margin.platform_margin,
        display_rate: margin.display_rate,
        additionalInfo: additionalInfo.slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
      if (role === 'admin' || role === 'facilitator') {
        const cat = categories.find((c) => c.id === existing.categoryId);
        if (cat) await recomputeMarketRate(cat, existing.financialYear);
      }
      addToast({ type: 'success', title: `Listing ${id} updated` });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `seller_listings/${id}`);
    }
  };

  const submitRequirementOffer = async (params: {
    requirement: BuyerRequirement;
    rate: number;
    quantity: number;
    unit: RateUnit;
    validityDate: string;
    notes?: string;
  }): Promise<string> => {
    if (!authUser || role !== 'seller') {
      throw new Error('Seller authentication required to submit an offer.');
    }
    const id = await createRequirementOfferDoc({
      requirement: params.requirement,
      sellerUid: authUser.uid,
      sellerEmail: authUser.email || '',
      rate: params.rate,
      quantity: params.quantity,
      unit: params.unit,
      validityDate: params.validityDate,
      notes: params.notes,
    });
    addToast({
      type: 'success',
      title: `Offer ${id} submitted to buyer`,
      description: 'The buyer has been notified in their dashboard.',
    });
    return id;
  };

  const respondToRequirementOffer = async (params: {
    offer: RequirementOffer;
    action: 'accept' | 'reject' | 'counter';
    counterRate?: number;
    counterUnit?: RateUnit;
    counterNote?: string;
  }): Promise<void> => {
    if (!authUser || (role !== 'buyer' && role !== 'seller')) {
      throw new Error('Buyer or Seller authentication required.');
    }
    await respondToRequirementOfferDoc({
      offer: params.offer,
      actorUid: authUser.uid,
      actorEmail: authUser.email || '',
      actorRole: role,
      action: params.action,
      counterRate: params.counterRate,
      counterUnit: params.counterUnit,
      counterNote: params.counterNote,
    });
    addToast({
      type: params.action === 'accept' ? 'success' : params.action === 'reject' ? 'warning' : 'info',
      title:
        params.action === 'accept'
          ? `Offer ${params.offer.id} accepted`
          : params.action === 'reject'
            ? `Offer ${params.offer.id} rejected`
            : `Counter rate sent on offer ${params.offer.id}`,
    });
  };

  const submitSellerRateOffer = async (
    input: SellerOfferFormInput,
    asDraft = false
  ): Promise<{ id: string; status: SellerOfferRecord['status'] }> => {
    if (!authUser) throw new Error('Seller authentication required.');
    const result = await createSellerOfferDoc({
      sellerUid: authUser.uid,
      sellerEmail: authUser.email || '',
      sellerAccount: currentSeller,
      input,
      asDraft,
    });
    addToast({
      type: 'success',
      title: asDraft
        ? `Offer ${result.id} saved as draft`
        : result.status === 'Active'
          ? `Offer ${result.id} is now live on EPR Bazaar`
          : `Offer ${result.id} submitted for Admin approval`,
    });
    return result;
  };

  const editSellerRateOffer = async (
    offerId: string,
    input: SellerOfferFormInput,
    targetStatus: SellerOfferRecord['status']
  ): Promise<void> => {
    if (!authUser) throw new Error('Seller authentication required.');
    await updateSellerOfferDoc({
      offerId,
      sellerUid: authUser.uid,
      sellerEmail: authUser.email || '',
      sellerAccount: currentSeller,
      input,
      targetStatus,
    });
    addToast({ type: 'success', title: `Selling offer ${offerId} updated` });
  };

  const updateSellerRateOfferStatus = async (
    offer: SellerOfferRecord,
    nextStatus: SellerOfferRecord['status']
  ): Promise<void> => {
    if (!authUser) throw new Error('Authentication required.');
    const actorRole: 'Seller' | 'Admin' | 'Facilitator' =
      role === 'admin' ? 'Admin' : role === 'facilitator' ? 'Facilitator' : 'Seller';
    await setSellerOfferStatusDoc({
      offer,
      nextStatus,
      actorUid: authUser.uid,
      actorEmail: authUser.email || '',
      actorRole,
    });
    addToast({
      type: nextStatus === 'Active' ? 'success' : nextStatus === 'Rejected' || nextStatus === 'Deactivated' ? 'warning' : 'info',
      title: `Offer ${offer.id} marked ${nextStatus}`,
    });
  };

  const submitOfferEnquiry = async (params: {
    offer: SellerOfferRecord;
    requestedQty: number;
    requestedUnit: 'KG' | 'MT';
    proposedRatePerKg: number;
    message: string;
  }): Promise<string> => {
    if (!authUser) throw new Error('Please sign in as a buyer to submit an enquiry.');
    if (role !== 'buyer') {
      throw new Error('Only registered Buyer accounts can submit enquiries on seller offers.');
    }
    const enquiryId = await createOfferEnquiryDoc({
      offer: params.offer,
      buyerUid: authUser.uid,
      buyerEmail: authUser.email || '',
      buyerAccount: currentBuyer,
      requestedQty: params.requestedQty,
      requestedUnit: params.requestedUnit,
      proposedRatePerKg: params.proposedRatePerKg,
      message: params.message,
    });
    addToast({
      type: 'success',
      title: `Enquiry ${enquiryId} sent to seller`,
      description: 'The seller has been notified inside their dashboard.',
    });
    return enquiryId;
  };

  const updateOfferEnquiryStatus = async (
    enquiry: OfferEnquiryRecord,
    status: OfferEnquiryRecord['status'],
    sellerResponseNote?: string
  ): Promise<void> => {
    if (!authUser) throw new Error('Authentication required.');
    const actorRole: 'Seller' | 'Admin' | 'Facilitator' =
      role === 'admin' ? 'Admin' : role === 'facilitator' ? 'Facilitator' : 'Seller';
    await updateOfferEnquiryStatusDoc({
      enquiry,
      status,
      sellerResponseNote,
      actorUid: authUser.uid,
      actorEmail: authUser.email || '',
      actorRole,
    });
    addToast({ type: 'success', title: `Enquiry ${enquiry.id} updated to ${status}` });
  };

  const respondToOffer = async (
    offer: MarketplaceOffer,
    action: 'accept' | 'reject' | 'counter',
    counterRate?: number,
    counterQty?: number,
    message?: string
  ) => {
    if (!authUser) return;
    const match = matches.find((m) => m.id === offer.matchId);
    if (!match) return;
    await respondToOfferDoc({
      offer,
      match,
      actorUid: authUser.uid,
      action,
      counterRate,
      counterQty,
      message,
    });
    if (match.assignedFacilitatorUid) {
      await createNotificationIfUnique(
        match.assignedFacilitatorUid,
        'facilitator',
        'Offers',
        `Offer ${offer.id} ${action.toUpperCase()}`,
        `${offer.targetParty} responded to offer ${offer.id} on match ${match.id}.`,
        `offer_resp_${offer.id}_${action}_${Date.now()}`
      );
    }
    addToast({ type: 'success', title: `Offer ${offer.id} response recorded` });
  };

  const facilitatorSendOffer = async (
    match: MatchOpportunity,
    targetParty: 'buyer' | 'seller',
    rate: number,
    qty: number,
    expiryDate: string,
    message: string
  ) => {
    if (!authUser) return;
    const offerId = await facilitatorSendOfferDoc({
      match,
      facilitatorUid: authUser.uid,
      targetParty,
      rate,
      quantity: qty,
      expiryDate,
      message,
      gstPercent: platformSettings.gstPercent,
    });
    await writeAuditLog(
      authUser.uid,
      authUser.email || '',
      'Facilitator',
      'Issued Offer',
      offerId,
      `Sent to ${targetParty} @ ₹${rate}/${match.unit}`
    );
    addToast({ type: 'success', title: `Offer ${offerId} sent to ${targetParty}` });
  };

  const facilitatorAddNote = async (match: MatchOpportunity, note: string) => {
    if (!authUser) return;
    const negId = `NEG-${Date.now()}`;
    try {
      await setDoc(doc(db, 'negotiations', negId), {
        id: negId,
        matchId: match.id,
        buyerUid: match.buyerUid,
        sellerUid: match.sellerUid,
        actor: 'Facilitator',
        actorUid: authUser.uid,
        actionType: 'Facilitator Note',
        message: note.slice(0, 1000),
        visibleToBuyer: false,
        visibleToSeller: false,
        createdAt: serverTimestamp(),
      });
      addToast({ type: 'info', title: 'Facilitator note recorded' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `negotiations/${negId}`);
    }
  };

  const facilitatorConfirmAgreement = async (match: MatchOpportunity, agreedRate: number) => {
    if (!authUser) return;
    const orderId = await confirmMatchAndCreateOrderDoc({
      match,
      facilitatorUid: authUser.uid,
      agreedRate,
      settings: platformSettings,
    });
    await writeAuditLog(
      authUser.uid,
      authUser.email || '',
      'Facilitator',
      'Confirmed Deal & Created Order',
      orderId,
      `Match ${match.id} agreed @ ₹${agreedRate}`
    );
    addToast({ type: 'success', title: `Order ${orderId} created` });
  };

  const updateOrderStatus = async (
    order: MarketplaceOrder,
    orderStatus: OrderStatus,
    paymentStatus?: MarketplaceOrder['paymentStatus'],
    transferStatus?: MarketplaceOrder['transferStatus']
  ) => {
    const cat = categories.find((c) => c.id === order.categoryId);
    await updateOrderStatusDoc({
      order,
      orderStatus,
      paymentStatus,
      transferStatus,
      category: cat,
    });
    addToast({ type: 'success', title: `Order ${order.id} updated to ${orderStatus}` });
  };

  const adminApproveListing = async (listing: SellerListing, decision: 'Active' | 'Rejected') => {
    if (!authUser) return;
    try {
      await updateDoc(doc(db, 'seller_listings', listing.id), {
        status: decision,
        updatedAt: serverTimestamp(),
      });
      const cat = categories.find((c) => c.id === listing.categoryId);
      if (cat) await recomputeMarketRate(cat, listing.financialYear);
      if (decision === 'Active') {
        await runMatchingForListing({ ...listing, status: 'Active' }, platformSettings.matchingRateTolerancePercent);
        await triggerListingEmailDispatch(listing.id, 'seller_listing');
      }
      await writeAuditLog(
        authUser.uid,
        authUser.email || '',
        'Admin',
        `Listing ${decision}`,
        listing.id,
        `${listing.categoryName} (${listing.listedQty} ${listing.unit})`
      );
      addToast({ type: decision === 'Active' ? 'success' : 'warning', title: `Listing ${listing.id} marked ${decision}` });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `seller_listings/${listing.id}`);
    }
  };

  const adminApproveRequirement = async (req: BuyerRequirement, decision: 'Active' | 'Rejected') => {
    if (!authUser) return;
    try {
      await updateDoc(doc(db, 'buyer_requirements', req.id), {
        status: decision,
        updatedAt: serverTimestamp(),
      });
      if (decision === 'Active') {
        await runMatchingForRequirement({ ...req, status: 'Active' }, platformSettings.matchingRateTolerancePercent);
        await triggerListingEmailDispatch(req.id, 'buyer_requirement');
      }
      await writeAuditLog(
        authUser.uid,
        authUser.email || '',
        'Admin',
        `Requirement ${decision}`,
        req.id,
        `${req.categoryName} (${req.requiredQty} ${req.unit})`
      );
      addToast({ type: decision === 'Active' ? 'success' : 'warning', title: `Requirement ${req.id} marked ${decision}` });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `buyer_requirements/${req.id}`);
    }
  };

  const adminVerifyUser = async (type: 'buyer' | 'seller', uid: string, verification: 'Verified' | 'Action Required') => {
    if (!authUser) return;
    const col = type === 'buyer' ? 'buyers' : 'sellers';
    try {
      const updates: Record<string, unknown> = {
        verification,
        updatedAt: serverTimestamp(),
      };
      if (type === 'seller' && verification === 'Verified') {
        const targetSeller = sellers.find((s) => s.uid === uid);
        if (
          targetSeller &&
          (!targetSeller.approvedEprCategories || targetSeller.approvedEprCategories.length === 0) &&
          targetSeller.dealingCategories &&
          targetSeller.dealingCategories.length > 0
        ) {
          const inferred = normalizeApprovedEprCategories(targetSeller.dealingCategories);
          if (inferred.length > 0) {
            updates.approvedEprCategories = inferred;
          }
        }
      }
      await updateDoc(doc(db, col, uid), updates);
      await writeAuditLog(authUser.uid, authUser.email || '', 'Admin', `KYC ${verification}`, uid, `Updated ${type}`);
      addToast({ type: 'success', title: `Participant ${uid} marked ${verification}` });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${col}/${uid}`);
    }
  };

  const adminUpdateSellerApprovedCategories = async (sellerUid: string, approvedCategories: string[]) => {
    if (!authUser) throw new Error('Administrator sign-in required.');
    const normalized = await adminUpdateSellerApprovedCategoriesDoc({
      sellerUid,
      approvedCategories,
      adminUid: authUser.uid,
      adminEmail: authUser.email || '',
    });
    addToast({
      type: 'success',
      title: `Updated approved EPR categories (${normalized.length})`,
    });
  };

  const adminSaveCategory = async (params: {
    id?: string;
    code: string;
    name: string;
    shortName: string;
    description: string;
    unit: 'MT' | 'KL' | 'Units';
    financialYears: string[];
    subcategories: string[];
    active: boolean;
  }) => {
    await saveCategoryWithSubcategories(params);
    if (authUser) {
      try {
        const idToken = await authUser.getIdToken();
        await regenerateSitemapApi(idToken);
      } catch {
        // Sitemap cache refresh is best-effort after category mutation
      }
    }
    addToast({ type: 'success', title: `Category ${params.name} saved` });
  };

  const adminToggleCategory = async (cat: EPRCategory) => {
    try {
      await updateDoc(doc(db, 'categories', cat.id), { active: !cat.active });
      if (authUser) {
        try {
          const idToken = await authUser.getIdToken();
          await regenerateSitemapApi(idToken);
        } catch {
          // Best-effort sitemap refresh
        }
      }
      addToast({ type: 'info', title: `${cat.name} ${cat.active ? 'disabled' : 'enabled'}` });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `categories/${cat.id}`);
    }
  };

  const adminSavePublishedRate = async (params: {
    id?: string;
    categoryId: string;
    categoryName: string;
    financialYear: string;
    unit: 'MT' | 'KL' | 'Units';
    rate: number;
    trend?: 'Up' | 'Down' | 'Stable';
    published: boolean;
    notes?: string;
  }) => {
    if (!authUser) throw new Error('Authentication required.');
    await savePublishedRateDoc({
      ...params,
      updatedByUid: authUser.uid,
    });
    await writeAuditLog(
      authUser.uid,
      authUser.email || '',
      'Admin',
      params.id ? 'Updated EPR Rate' : 'Added EPR Rate',
      params.categoryName,
      `₹${params.rate}/${params.unit} (${params.financialYear}) · ${params.published ? 'Published' : 'Draft'}`
    );
    addToast({
      type: 'success',
      title: `${params.categoryName} rate ${params.published ? 'published' : 'saved as draft'}`,
    });
  };

  const adminTogglePublishedRate = async (rateItem: PublishedEprRate) => {
    if (!authUser) return;
    await togglePublishedRateStatusDoc({
      id: rateItem.id,
      published: !rateItem.published,
      updatedByUid: authUser.uid,
    });
    await writeAuditLog(
      authUser.uid,
      authUser.email || '',
      'Admin',
      !rateItem.published ? 'Published EPR Rate' : 'Unpublished EPR Rate',
      rateItem.categoryName,
      `${rateItem.financialYear} · ₹${rateItem.rate}/${rateItem.unit}`
    );
    addToast({
      type: 'info',
      title: `${rateItem.categoryName} rate ${!rateItem.published ? 'published to ticker' : 'unpublished'}`,
    });
  };

  const adminDeletePublishedRate = async (rateItem: PublishedEprRate) => {
    if (!authUser) return;
    await deletePublishedRateDoc(rateItem.id);
    await writeAuditLog(
      authUser.uid,
      authUser.email || '',
      'Admin',
      'Removed EPR Rate',
      rateItem.categoryName,
      `${rateItem.financialYear} · ₹${rateItem.rate}/${rateItem.unit}`
    );
    addToast({
      type: 'warning',
      title: `Removed rate for ${rateItem.categoryName} (${rateItem.financialYear})`,
    });
  };

  const adminCreateStaffRecord = async (params: {
    roleType: 'facilitator' | 'admin';
    uid?: string;
    name: string;
    email: string;
    employeeId?: string;
    department?: string;
    roleTitle?: string;
  }) => {
    if (!authUser) return;
    const cleanEmail = params.email.trim().toLowerCase();
    if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(cleanEmail)) {
      throw new Error('Please enter a valid authorised email address.');
    }
    const cleanUid = (params.uid || '').trim();
    if (cleanUid && !/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) {
      throw new Error('Staff Account ID must contain only letters, numbers, hyphens, or underscores.');
    }

    if (params.roleType === 'facilitator') {
      const empId = (params.employeeId || '').trim() || `EMP-${Date.now().toString().slice(-4)}`;
      const dept = (params.department || '').trim() || 'Trading Desk';
      const allowRef = doc(db, 'authorized_facilitators', cleanEmail);
      const existingAllow = await getDoc(allowRef);
      const linkedUid = cleanUid || (existingAllow.exists() ? (existingAllow.data() as AuthorizedFacilitator).linkedUid : undefined);

      try {
        if (existingAllow.exists()) {
          await updateDoc(allowRef, {
            name: params.name.trim(),
            employeeId: empId,
            department: dept,
            status: 'Active',
            ...(linkedUid ? { linkedUid } : {}),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(allowRef, {
            email: cleanEmail,
            name: params.name.trim(),
            employeeId: empId,
            department: dept,
            status: 'Active',
            ...(linkedUid ? { linkedUid } : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (linkedUid) {
          await setDoc(doc(db, 'facilitators', linkedUid), {
            uid: linkedUid,
            employeeId: empId,
            name: params.name.trim(),
            email: cleanEmail,
            department: dept,
            status: 'Active',
            createdAt: serverTimestamp(),
          });
        }

        await writeAuditLog(
          authUser.uid,
          authUser.email || '',
          'Admin',
          'Authorised Facilitator',
          cleanEmail,
          `Provisioned facilitator Google & portal access (${empId})`
        );
        addToast({ type: 'success', title: `Facilitator access authorised for ${cleanEmail}` });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `authorized_facilitators/${cleanEmail}`);
      }
      return;
    }

    if (!cleanUid) {
      throw new Error('Staff Account ID is required when provisioning an administrator record.');
    }
    try {
      await setDoc(doc(db, 'admins', cleanUid), {
        uid: cleanUid,
        name: params.name.trim(),
        email: cleanEmail,
        roleTitle: params.roleTitle || 'Operations Admin',
        status: 'Active',
        createdAt: serverTimestamp(),
      });
      await writeAuditLog(authUser.uid, authUser.email || '', 'Admin', 'Created admin', cleanUid, cleanEmail);
      addToast({ type: 'success', title: 'Administrator access activated' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `admins/${cleanUid}`);
    }
  };

  const adminToggleFacilitatorStatus = async (params: {
    email: string;
    uid?: string;
    currentStatus: 'Active' | 'Inactive';
  }) => {
    if (!authUser) return;
    const cleanEmail = params.email.trim().toLowerCase();
    const nextStatus: 'Active' | 'Inactive' = params.currentStatus === 'Active' ? 'Inactive' : 'Active';
    try {
      const allowRef = doc(db, 'authorized_facilitators', cleanEmail);
      const allowSnap = await getDoc(allowRef);
      let linkedUid = params.uid;
      if (allowSnap.exists()) {
        const allowData = allowSnap.data() as AuthorizedFacilitator;
        linkedUid = linkedUid || allowData.linkedUid;
        await updateDoc(allowRef, {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      }
      if (linkedUid) {
        const facRef = doc(db, 'facilitators', linkedUid);
        const facSnap = await getDoc(facRef);
        if (facSnap.exists()) {
          await updateDoc(facRef, { status: nextStatus });
        }
      }
      await writeAuditLog(
        authUser.uid,
        authUser.email || '',
        'Admin',
        `${nextStatus === 'Active' ? 'Activated' : 'Deactivated'} Facilitator`,
        cleanEmail,
        `Facilitator status changed to ${nextStatus}`
      );
      addToast({ type: 'info', title: `${cleanEmail} marked ${nextStatus}` });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `authorized_facilitators/${cleanEmail}`);
    }
  };

  const adminDeleteAuthorizedFacilitator = async (email: string, uid?: string) => {
    if (!authUser) return;
    const cleanEmail = email.trim().toLowerCase();
    try {
      const allowRef = doc(db, 'authorized_facilitators', cleanEmail);
      const allowSnap = await getDoc(allowRef);
      const linkedUid = uid || (allowSnap.exists() ? (allowSnap.data() as AuthorizedFacilitator).linkedUid : undefined);
      if (allowSnap.exists()) {
        await deleteDoc(allowRef);
      }
      if (linkedUid) {
        const facRef = doc(db, 'facilitators', linkedUid);
        const facSnap = await getDoc(facRef);
        if (facSnap.exists()) {
          await deleteDoc(facRef);
        }
      }
      await writeAuditLog(
        authUser.uid,
        authUser.email || '',
        'Admin',
        'Removed Facilitator Access',
        cleanEmail,
        'Revoked portal and Google facilitator access'
      );
      addToast({ type: 'warning', title: `Removed facilitator access for ${cleanEmail}` });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `authorized_facilitators/${cleanEmail}`);
    }
  };

  const adminSavePlatformSettings = async (settings: Omit<PlatformSettingsRecord, 'id' | 'updatedAt'>) => {
    try {
      await setDoc(doc(db, 'platform_settings', 'default'), {
        id: 'default',
        ...settings,
        updatedAt: serverTimestamp(),
      });
      addToast({ type: 'success', title: 'Platform settings saved' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'platform_settings/default');
    }
  };

  const recordPayment = async (params: {
    order: MarketplaceOrder;
    partyType: 'Buyer Receivable' | 'Seller Payable';
    amount: number;
    paymentType: 'Advance' | 'Balance' | 'Settlement';
    paymentMethod: 'NEFT' | 'RTGS' | 'IMPS';
    referenceNumber: string;
    paymentDate: string;
  }) => {
    const id = `PAY-${Date.now().toString().slice(-6)}`;
    try {
      await setDoc(doc(db, 'payments', id), {
        id,
        orderId: params.order.id,
        buyerUid: params.order.buyerUid,
        sellerUid: params.order.sellerUid,
        partyType: params.partyType,
        amount: params.amount,
        paymentType: params.paymentType,
        paymentDate: params.paymentDate,
        paymentMethod: params.paymentMethod,
        referenceNumber: params.referenceNumber,
        status: 'Verified',
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'orders', params.order.id), {
        paymentStatus: params.paymentType === 'Balance' ? 'Fully Paid' : 'Advance Paid',
        orderStatus: params.paymentType === 'Balance' ? 'Payment Completed' : 'Advance Received',
        updatedAt: serverTimestamp(),
      });
      addToast({ type: 'success', title: `Payment ${id} recorded` });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `payments/${id}`);
    }
  };

  const uploadDocumentFile = async (
    category: DocumentRecord['category'],
    file: File,
    relatedId?: string
  ) => {
    if (!authUser) throw new Error('Authentication required');
    const ownerRole: 'buyer' | 'seller' | 'admin' =
      role === 'seller' ? 'seller' : role === 'admin' ? 'admin' : 'buyer';
    await uploadProtectedDocument({
      ownerUid: authUser.uid,
      ownerRole,
      category,
      file,
      relatedId,
    });
    addToast({ type: 'success', title: `Uploaded ${file.name}` });
  };

  const markNotificationRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
    }
  };

  const markAllNotificationsRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    await Promise.all(unread.map((n) => updateDoc(doc(db, 'notifications', n.id), { read: true })));
    addToast({ type: 'info', title: 'All notifications marked read' });
  };

  const retryFailedEmails = async (notificationId?: string) => {
    if (!authUser) return;
    const idToken = await authUser.getIdToken();
    const res = await retryFailedEmailsApi(idToken, notificationId);
    if (!res.ok) {
      addToast({ type: 'error', title: 'Retry failed', description: res.error || 'Unable to retry email delivery' });
      return;
    }
    addToast({
      type: (res.sentCount || 0) > 0 ? 'success' : (res.failedCount || 0) > 0 ? 'warning' : 'info',
      title: `Retried ${res.retriedCount || 0} email(s): ${res.sentCount || 0} sent, ${res.failedCount || 0} failed`,
    });
  };

  const sendTestEmail = async (to?: string): Promise<boolean> => {
    if (!authUser) return false;
    const idToken = await authUser.getIdToken();
    const res = await sendTestEmailApi(idToken, to);
    if (!res.ok) {
      addToast({
        type: 'error',
        title: 'Test email failed',
        description: res.error || 'Unable to send test email.',
      });
      return false;
    }
    addToast({
      type: 'success',
      title: `Test email sent to ${res.to || to || authUser.email}`,
      description: res.provider ? `Delivered via ${res.provider.toUpperCase()} (${res.from || ''})` : undefined,
    });
    return true;
  };

  const refreshSitemapIndex = async (
    nextPages: SeoPageRecord[],
    nextCats: EPRCategory[] = categories
  ) => {
    if (!authUser) return;
    await syncSeoSettingsSummaryDoc({
      pages: nextPages,
      categories: nextCats,
      actorUid: authUser.uid,
    });
    const idToken = await authUser.getIdToken();
    await regenerateSitemapApi(idToken);
  };

  const adminSeedSeoPages = async (forceSyncMissing = false) => {
    if (!authUser) return;
    const { seededCount } = await seedInitialSeoPagesIfEmpty({
      actorUid: authUser.uid,
      actorEmail: authUser.email || '',
      categories,
      forceSyncMissing,
    });
    const idToken = await authUser.getIdToken();
    await regenerateSitemapApi(idToken);
    addToast({
      type: 'success',
      title: seededCount > 0 ? `Synchronized ${seededCount} public SEO page(s)` : 'All default pages are already synchronized',
    });
  };

  const adminSaveSeoPage = async (params: {
    id?: string;
    slug: string;
    pageType: 'core' | 'legal' | 'custom';
    pageTitle: string;
    contentSummary: string;
    seoTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
    robots?: 'index, follow' | 'noindex, nofollow';
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
    twitterCard?: 'summary_large_image' | 'summary';
    published: boolean;
    isSystemPage?: boolean;
    aiDraftSeoTitle?: string;
    aiDraftMetaDescription?: string;
    aiDraftApproved?: boolean;
  }) => {
    if (!authUser) throw new Error('Administrator authentication required.');
    const { id, isNew } = await saveSeoPageDoc({
      ...params,
      actorUid: authUser.uid,
      actorEmail: authUser.email || '',
    });
    const simulatedUpdated: SeoPageRecord = {
      id,
      slug: normalizeSlug(params.slug),
      pageType: params.pageType,
      pageTitle: params.pageTitle,
      contentSummary: params.contentSummary,
      seoTitle: params.seoTitle || '',
      metaDescription: params.metaDescription || '',
      canonicalUrl: params.canonicalUrl || '',
      robots: params.published ? params.robots || 'index, follow' : 'noindex, nofollow',
      ogTitle: params.ogTitle || params.seoTitle || '',
      ogDescription: params.ogDescription || params.metaDescription || '',
      ogImage: params.ogImage || '',
      twitterCard: params.twitterCard || 'summary_large_image',
      published: params.published,
      isSystemPage: Boolean(params.isSystemPage),
      updatedByUid: authUser.uid,
    };
    const nextPages = isNew
      ? [...seoPages, simulatedUpdated]
      : seoPages.map((p) => (p.id === id ? { ...p, ...simulatedUpdated } : p));
    await refreshSitemapIndex(nextPages);
    addToast({
      type: 'success',
      title: isNew ? `Published SEO page ${simulatedUpdated.slug}` : `Updated SEO settings for ${simulatedUpdated.slug}`,
    });
  };

  const adminToggleSeoPagePublish = async (page: SeoPageRecord) => {
    if (!authUser) return;
    const nextPublished = !page.published;
    await toggleSeoPagePublishDoc({
      page,
      published: nextPublished,
      actorUid: authUser.uid,
      actorEmail: authUser.email || '',
    });
    const nextPages = seoPages.map((p) =>
      p.id === page.id
        ? {
            ...p,
            published: nextPublished,
            robots: (nextPublished ? 'index, follow' : 'noindex, nofollow') as 'index, follow' | 'noindex, nofollow',
          }
        : p
    );
    await refreshSitemapIndex(nextPages);
    addToast({
      type: nextPublished ? 'success' : 'warning',
      title: `${page.slug} ${nextPublished ? 'published to sitemap' : 'unpublished (excluded from search indexing)'}`,
    });
  };

  const adminDeleteSeoPage = async (page: SeoPageRecord) => {
    if (!authUser) return;
    await deleteSeoPageDoc({
      page,
      actorUid: authUser.uid,
      actorEmail: authUser.email || '',
    });
    const nextPages = seoPages.filter((p) => p.id !== page.id);
    await refreshSitemapIndex(nextPages);
    addToast({
      type: 'warning',
      title: `Deleted custom page ${page.slug} and updated sitemap`,
    });
  };

  const adminRegenerateSitemap = async () => {
    if (!authUser) return;
    await syncSeoSettingsSummaryDoc({
      pages: seoPages,
      categories,
      actorUid: authUser.uid,
    });
    const audit = auditSeoPages(
      seoPages.map(toSeoPageInput),
      categories.map((c) => ({
        id: c.id,
        code: c.code,
        name: c.name,
        shortName: c.shortName,
        description: c.description,
        unit: c.unit,
        active: c.active,
      }))
    );
    await writeSeoLogDoc({
      action: 'Sitemap Regenerated',
      pageId: 'sitemap-index',
      slug: '/sitemap.xml',
      details: `Manual sitemap regeneration completed (${audit.totalUrlsInSitemap} indexable URLs · ${audit.sitemapStatus}).`,
      actorUid: authUser.uid,
      actorEmail: authUser.email || '',
    });
    const idToken = await authUser.getIdToken();
    const res = await regenerateSitemapApi(idToken);
    if (!res.ok && res.error) {
      addToast({ type: 'warning', title: 'Sitemap metadata updated', description: res.error });
      return;
    }
    addToast({
      type: 'success',
      title: `Sitemap regenerated (${audit.totalUrlsInSitemap} URLs indexed)`,
    });
  };

  const adminRequestSeoSuggestion = async (input: {
    pageTitle: string;
    slug: string;
    contentSummary: string;
    existingTitles: string[];
  }) => {
    if (!authUser) {
      return { error: 'Administrator sign-in required.' };
    }
    const idToken = await authUser.getIdToken();
    const res = await requestSeoSuggestionApi(idToken, input);
    if (res.ok && authUser) {
      await writeSeoLogDoc({
        action: 'Draft Generated',
        pageId: normalizeSlug(input.slug),
        slug: normalizeSlug(input.slug),
        details: 'Generated unapproved SEO title & description suggestion for Admin review.',
        actorUid: authUser.uid,
        actorEmail: authUser.email || '',
      });
    }
    return res;
  };

  const adminSaveAudioScript = async (params: {
    language: AudioLanguage;
    title: string;
    narrationScript: string;
    voiceName: AudioVoiceName;
  }) => {
    if (!authUser) throw new Error('Administrator sign-in required.');
    await saveSiteAudioExplainerDoc({
      language: params.language,
      title: params.title,
      narrationScript: params.narrationScript,
      voiceName: params.voiceName,
      actorUid: authUser.uid,
      actorEmail: authUser.email || '',
    });
    await writeAuditLog(
      authUser.uid,
      authUser.email || '',
      'Admin',
      'Updated Audio Narration Script',
      params.language,
      `Saved ${DEFAULT_AUDIO_METADATA[params.language].languageLabel} narration script (${params.narrationScript.trim().length} chars)`
    );
    addToast({
      type: 'success',
      title: `${DEFAULT_AUDIO_METADATA[params.language].languageLabel} script saved`,
    });
  };

  const adminGenerateAudioExplainer = async (params: {
    language: AudioLanguage;
    title: string;
    narrationScript: string;
    voiceName: AudioVoiceName;
    model: AudioTtsModel;
  }) => {
    if (!authUser) throw new Error('Administrator sign-in required.');
    const idToken = await authUser.getIdToken();
    const generated = await generateAudioNarrationApi(idToken, {
      language: params.language,
      script: params.narrationScript,
      voiceName: params.voiceName,
      model: params.model,
    });
    if (!generated.audioBase64) {
      throw new Error('Generated audio response was empty.');
    }

    const wavBlob = base64ToBlob(generated.audioBase64, 'audio/wav');
    const persisted = await persistAudioBlob({
      idToken,
      language: params.language,
      blob: wavBlob,
      mimeType: 'audio/wav',
      fileName: `epr-bazaar-${params.language}-ai.wav`,
      durationSeconds: generated.durationSeconds,
      existingBase64: generated.audioBase64,
    });

    await saveSiteAudioExplainerDoc({
      language: params.language,
      title: params.title,
      narrationScript: params.narrationScript,
      audioUrl: persisted.audioUrl,
      storagePath: persisted.storagePath,
      storageProvider: persisted.storageProvider,
      mimeType: persisted.mimeType,
      fileName: persisted.fileName,
      fileSizeBytes: persisted.fileSizeBytes,
      durationSeconds: persisted.durationSeconds,
      sourceType: 'ai-generated',
      modelUsed: generated.modelUsed || params.model,
      voiceName: generated.voiceName || params.voiceName,
      actorUid: authUser.uid,
      actorEmail: authUser.email || '',
    });

    await writeAuditLog(
      authUser.uid,
      authUser.email || '',
      'Admin',
      'Generated AI Voice Narration',
      params.language,
      `Generated ${DEFAULT_AUDIO_METADATA[params.language].languageLabel} audio via ${generated.modelUsed || params.model} (${generated.voiceName || params.voiceName})`
    );
    addToast({
      type: 'success',
      title: `${DEFAULT_AUDIO_METADATA[params.language].languageLabel} voice narration generated`,
      description: generated.fallbackUsed
        ? `Generated with fallback engine (${generated.modelUsed}). Preview and publish when ready.`
        : 'Audio saved to persistent storage. Preview and publish when ready.',
    });
  };

  const adminUploadAudioExplainer = async (params: {
    language: AudioLanguage;
    file: File;
    title: string;
    narrationScript: string;
  }) => {
    if (!authUser) throw new Error('Administrator sign-in required.');
    const idToken = await authUser.getIdToken();
    const inferredMime =
      params.file.type ||
      (params.file.name.toLowerCase().endsWith('.mp3') ? 'audio/mpeg' : 'audio/wav');

    const persisted = await persistAudioBlob({
      idToken,
      language: params.language,
      blob: params.file,
      mimeType: inferredMime,
      fileName: params.file.name,
    });

    await saveSiteAudioExplainerDoc({
      language: params.language,
      title: params.title,
      narrationScript: params.narrationScript,
      audioUrl: persisted.audioUrl,
      storagePath: persisted.storagePath,
      storageProvider: persisted.storageProvider,
      mimeType: persisted.mimeType,
      fileName: persisted.fileName,
      fileSizeBytes: persisted.fileSizeBytes,
      durationSeconds: persisted.durationSeconds,
      sourceType: 'uploaded',
      modelUsed: 'manual-upload',
      voiceName: 'Studio Recording',
      actorUid: authUser.uid,
      actorEmail: authUser.email || '',
    });

    await writeAuditLog(
      authUser.uid,
      authUser.email || '',
      'Admin',
      'Uploaded Audio Narration',
      params.language,
      `Uploaded ${params.file.name} (${persisted.mimeType})`
    );
    addToast({
      type: 'success',
      title: `${DEFAULT_AUDIO_METADATA[params.language].languageLabel} audio uploaded`,
      description: 'Stored permanently. Preview and publish when ready.',
    });
  };

  const adminToggleAudioExplainerPublish = async (
    record: SiteAudioExplainerRecord,
    publish: boolean
  ) => {
    if (!authUser) throw new Error('Administrator sign-in required.');
    await toggleSiteAudioPublishDoc({
      record,
      publish,
      actorUid: authUser.uid,
      actorEmail: authUser.email || '',
    });
    await writeAuditLog(
      authUser.uid,
      authUser.email || '',
      'Admin',
      publish ? 'Published Audio Narration' : 'Unpublished Audio Narration',
      record.language,
      `${record.languageLabel} homepage audio explanation ${publish ? 'published' : 'unpublished'}`
    );
    addToast({
      type: publish ? 'success' : 'info',
      title: publish
        ? `${record.languageLabel} audio published to homepage`
        : `${record.languageLabel} audio unpublished from homepage`,
    });
  };

  return (
    <MarketplaceContext.Provider
      value={{
        firebaseReady,
        connectionError,
        permissionError,
        authLoading,
        dataLoading,
        authUser,
        userRecord,
        pendingOnboardingRole,
        role,
        publicPage,
        activeCustomSlug,
        selectedCategoryId,
        selectedPublicOfferId,
        viewingPublicOfferWhileSignedIn,
        buyerTab,
        sellerTab,
        facilitatorTab,
        adminTab,
        selectedRequirementId,
        selectedListingId,
        selectedMatchId,
        selectedOfferId,
        selectedOrderId,
        currentBuyer,
        currentSeller,
        currentFacilitator,
        currentAdmin,
        categories,
        subcategories,
        marketRates,
        publishedRates,
        transactions,
        buyers,
        sellers,
        facilitators,
        authorizedFacilitators,
        admins,
        requirements,
        openMatchedRequirements,
        requirementOffers,
        listings,
        publicListings,
        publicSellerOffers,
        sellerOffers,
        offerEnquiries,
        matches,
        offers,
        negotiations,
        orders,
        payments,
        invoices,
        documents,
        notifications,
        emailDeliveryLogs,
        auditLogs,
        platformSettings,
        seoPages,
        seoSettings,
        seoLogs,
        audioExplainers,
        toasts,
        navigatePublic,
        navigateToOffer,
        returnToPortalDashboard,
        startBuyerAuthForOffer,
        setBuyerTab,
        setSellerTab,
        setFacilitatorTab,
        setAdminTab,
        signInGoogleForRole,
        signInStaffEmailPassword,
        sendFacilitatorPasswordReset,
        submitOnboardingProfile,
        logout,
        addToast,
        dismissToast,
        submitBuyerRequirement,
        withdrawRequirement,
        submitSellerListing,
        updateListingStatus,
        editListing,
        submitRequirementOffer,
        respondToRequirementOffer,
        submitSellerRateOffer,
        editSellerRateOffer,
        updateSellerRateOfferStatus,
        submitOfferEnquiry,
        updateOfferEnquiryStatus,
        respondToOffer,
        facilitatorSendOffer,
        facilitatorAddNote,
        facilitatorConfirmAgreement,
        updateOrderStatus,
        adminApproveListing,
        adminApproveRequirement,
        adminVerifyUser,
        adminUpdateSellerApprovedCategories,
        adminSaveCategory,
        adminToggleCategory,
        adminSavePublishedRate,
        adminTogglePublishedRate,
        adminDeletePublishedRate,
        adminCreateStaffRecord,
        adminToggleFacilitatorStatus,
        adminDeleteAuthorizedFacilitator,
        adminSavePlatformSettings,
        recordPayment,
        uploadDocumentFile,
        markNotificationRead,
        markAllNotificationsRead,
        retryFailedEmails,
        sendTestEmail,
        adminSeedSeoPages,
        adminSaveSeoPage,
        adminToggleSeoPagePublish,
        adminDeleteSeoPage,
        adminRegenerateSitemap,
        adminRequestSeoSuggestion,
        adminSaveAudioScript,
        adminGenerateAudioExplainer,
        adminUploadAudioExplainer,
        adminToggleAudioExplainerPublish,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
};

export const useMarketplace = () => {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used within MarketplaceProvider');
  return ctx;
};
