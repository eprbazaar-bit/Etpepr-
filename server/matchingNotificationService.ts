import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { EmailSender } from './emailService.ts';
import { isValidEmailAddress } from './emailService.ts';
import {
  buildRateCounterEmail,
  buildRequirementCreatedSellerEmail,
  buildSellerOfferSubmittedBuyerEmail,
} from './emailTemplates.ts';
import { getAdminDb, getFirebaseAdminState } from './firebaseAdmin.ts';
import {
  doesSellerMatchRequirementCategory,
  getSellerEffectiveApprovedCategories,
  isRequirementOpenStatus,
  resolveEprCategoryGroup,
} from '../shared/eprCategories.ts';
import { resolveRateBreakdown } from '../shared/platformMargin.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DIRECTORY_PATH = path.join(__dirname, 'data', 'notification-directory.json');

export type MatchingNotificationEventType =
  | 'requirement_created'
  | 'offer_submitted'
  | 'rate_countered';

export interface VerifiedRecipientRecord {
  uid: string;
  email: string;
  role: 'buyer' | 'seller';
  companyName?: string;
  approvedCategories: string[];
  dealingCategories: string[];
  emailNotificationsEnabled: boolean;
  status: string;
  updatedAt: string;
}

export interface RequirementSnapshot {
  id: string;
  buyerUid: string;
  categoryId: string;
  categoryName: string;
  eprCategory?: string;
  subcategory: string;
  financialYear: string;
  requiredQty: number;
  unit: string;
  maxBuyingRate: number;
  requiredDate?: string;
  status: string;
}

export interface RequirementOfferSnapshot {
  id: string;
  requirementId: string;
  buyerUid: string;
  sellerUid: string;
  sellerCompanyName: string;
  categoryId: string;
  categoryName: string;
  eprCategory: string;
  subcategory: string;
  financialYear: string;
  unit: string;
  rate: number;
  previousRate?: number;
  counterRate?: number;
  counterBy?: 'buyer' | 'seller';
  counterNote?: string;
  quantity: number;
  validityDate: string;
  remarks?: string;
  status: string;
}

export interface MatchingNotificationStore {
  getRequirement: (requirementId: string, bearerToken?: string) => Promise<RequirementSnapshot | null>;
  getRequirementOffer: (offerId: string, bearerToken?: string) => Promise<RequirementOfferSnapshot | null>;
  getBuyerProfile: (uid: string, bearerToken?: string) => Promise<VerifiedRecipientRecord | null>;
  getSellerProfile: (uid: string, bearerToken?: string) => Promise<VerifiedRecipientRecord | null>;
  listAllSellers: () => Promise<VerifiedRecipientRecord[]>;
  upsertDirectoryRecipient: (record: VerifiedRecipientRecord) => Promise<void>;
  getDirectoryRecipient: (uid: string) => Promise<VerifiedRecipientRecord | null>;
}

interface FirestoreRestValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  arrayValue?: { values?: FirestoreRestValue[] };
  mapValue?: { fields?: Record<string, FirestoreRestValue> };
}

function decodeFirestoreValue(val: FirestoreRestValue | undefined): unknown {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue?.values || []).map((v) => decodeFirestoreValue(v));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue?.fields || {})) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreDoc(fields: Record<string, FirestoreRestValue> | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

function readDirectoryFile(filePath: string): Record<string, VerifiedRecipientRecord> {
  try {
    if (!fs.existsSync(filePath)) return {};
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Record<string, VerifiedRecipientRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeDirectoryFile(filePath: string, data: Record<string, VerifiedRecipientRecord>): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { encoding: 'utf-8', mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

function extractStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
}

function toRequirementSnapshot(id: string, data: Record<string, unknown>): RequirementSnapshot | null {
  const buyerUid = String(data.buyerUid || '').trim();
  const categoryId = String(data.categoryId || '').trim();
  if (!buyerUid || !categoryId) return null;
  const unit = String(data.unit || 'MT');
  const rawMaxRate = Number(data.maxBuyingRate || 0);
  const displayMaxRate = resolveRateBreakdown(
    {
      base_rate: typeof data.base_rate === 'number' ? data.base_rate : undefined,
      display_rate: typeof data.display_rate === 'number' ? data.display_rate : undefined,
      platform_margin: typeof data.platform_margin === 'number' ? data.platform_margin : undefined,
      rate_unit: typeof data.rate_unit === 'string' ? data.rate_unit : unit,
    },
    rawMaxRate,
    unit
  ).display_rate;
  return {
    id: String(data.id || id),
    buyerUid,
    categoryId,
    categoryName: String(data.categoryName || categoryId),
    eprCategory: typeof data.eprCategory === 'string' ? data.eprCategory : undefined,
    subcategory: String(data.subcategory || 'Standard'),
    financialYear: String(data.financialYear || ''),
    requiredQty: Number(data.requiredQty || 0),
    unit,
    maxBuyingRate: displayMaxRate,
    requiredDate: typeof data.requiredDate === 'string' ? data.requiredDate : undefined,
    status: String(data.status || 'Open'),
  };
}

function toRequirementOfferSnapshot(id: string, data: Record<string, unknown>): RequirementOfferSnapshot | null {
  const requirementId = String(data.requirementId || '').trim();
  const buyerUid = String(data.buyerUid || '').trim();
  const sellerUid = String(data.sellerUid || '').trim();
  if (!requirementId || !buyerUid || !sellerUid) return null;
  const unit = String(data.unit || 'MT');
  const rawRate = Number(data.rate ?? data.base_rate ?? 0);
  const displayRate = resolveRateBreakdown(
    {
      base_rate: typeof data.base_rate === 'number' ? data.base_rate : undefined,
      display_rate: typeof data.display_rate === 'number' ? data.display_rate : undefined,
      platform_margin: typeof data.platform_margin === 'number' ? data.platform_margin : undefined,
      rate_unit: typeof data.rate_unit === 'string' ? data.rate_unit : unit,
    },
    rawRate,
    unit
  ).display_rate;
  const counterRateRaw =
    data.counter_display_rate !== undefined
      ? Number(data.counter_display_rate)
      : data.counterRate !== undefined
        ? resolveRateBreakdown({}, Number(data.counterRate), unit).display_rate
        : undefined;
  return {
    id: String(data.id || id),
    requirementId,
    buyerUid,
    sellerUid,
    sellerCompanyName: String(data.sellerCompanyName || 'Verified Seller'),
    categoryId: String(data.categoryId || ''),
    categoryName: String(data.categoryName || ''),
    eprCategory: resolveEprCategoryGroup(
      String(data.categoryId || ''),
      String(data.categoryName || ''),
      typeof data.eprCategory === 'string' ? data.eprCategory : undefined
    ),
    subcategory: String(data.subcategory || 'Standard'),
    financialYear: String(data.financialYear || ''),
    unit,
    rate: displayRate,
    previousRate:
      data.previousRate !== undefined
        ? resolveRateBreakdown({}, Number(data.previousRate), unit).display_rate
        : displayRate,
    counterRate: counterRateRaw,
    counterBy:
      data.counter_by === 'buyer' || data.counter_by === 'seller'
        ? data.counter_by
        : data.counterBy === 'buyer' || data.counterBy === 'seller'
          ? data.counterBy
          : undefined,
    counterNote:
      typeof data.counter_note === 'string'
        ? data.counter_note
        : typeof data.counterNote === 'string'
          ? data.counterNote
          : undefined,
    quantity: Number(data.quantity || 0),
    validityDate: String(data.validityDate || ''),
    remarks: typeof data.remarks === 'string' ? data.remarks : undefined,
    status: String(data.status || 'Submitted'),
  };
}

function toRecipientRecord(
  uid: string,
  role: 'buyer' | 'seller',
  data: Record<string, unknown>
): VerifiedRecipientRecord | null {
  const email = String(data.email || '').trim().toLowerCase();
  if (!isValidEmailAddress(email)) return null;
  return {
    uid,
    email,
    role,
    companyName: typeof data.companyName === 'string' ? data.companyName : undefined,
    approvedCategories: extractStringArray(data.approvedCategories),
    dealingCategories: extractStringArray(data.dealingCategories),
    emailNotificationsEnabled: data.emailNotificationsEnabled !== false,
    status: String(data.status || 'Active'),
    updatedAt: new Date().toISOString(),
  };
}

async function fetchFirestoreDocWithBearer(
  collectionName: string,
  docId: string,
  bearerToken: string | undefined
): Promise<Record<string, unknown> | null> {
  if (!bearerToken) return null;
  const state = getFirebaseAdminState();
  if (!state.projectId) return null;
  const dbId = state.databaseId || '(default)';
  const safeCol = encodeURIComponent(collectionName);
  const safeDoc = encodeURIComponent(docId);
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(state.projectId)}/databases/${encodeURIComponent(dbId)}/documents/${safeCol}/${safeDoc}`;
  try {
    const resp = await fetch(url, {
      headers: {
        Authorization: `Bearer ${bearerToken}`,
      },
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as { fields?: Record<string, FirestoreRestValue> };
    return decodeFirestoreDoc(json.fields);
  } catch {
    return null;
  }
}

export function createHybridMatchingStore(directoryFilePath = DEFAULT_DIRECTORY_PATH): MatchingNotificationStore {
  async function readDoc(
    collectionName: string,
    docId: string,
    bearerToken?: string
  ): Promise<Record<string, unknown> | null> {
    if (getFirebaseAdminState().initialized) {
      try {
        const snap = await getAdminDb().collection(collectionName).doc(docId).get();
        if (snap.exists) {
          return (snap.data() || {}) as Record<string, unknown>;
        }
      } catch {
        // Fallback to caller-authenticated Firestore REST read below
      }
    }
    return fetchFirestoreDocWithBearer(collectionName, docId, bearerToken);
  }

  return {
    async getRequirement(requirementId, bearerToken) {
      const data = await readDoc('buyer_requirements', requirementId, bearerToken);
      return data ? toRequirementSnapshot(requirementId, data) : null;
    },
    async getRequirementOffer(offerId, bearerToken) {
      const data = await readDoc('requirement_offers', offerId, bearerToken);
      return data ? toRequirementOfferSnapshot(offerId, data) : null;
    },
    async getBuyerProfile(uid, bearerToken) {
      const data = await readDoc('buyers', uid, bearerToken);
      if (data) return toRecipientRecord(uid, 'buyer', data);
      const directory = readDirectoryFile(directoryFilePath);
      const cached = directory[uid];
      return cached && cached.role === 'buyer' ? cached : null;
    },
    async getSellerProfile(uid, bearerToken) {
      const data = await readDoc('sellers', uid, bearerToken);
      if (data) return toRecipientRecord(uid, 'seller', data);
      const directory = readDirectoryFile(directoryFilePath);
      const cached = directory[uid];
      return cached && cached.role === 'seller' ? cached : null;
    },
    async listAllSellers() {
      const byUid = new Map<string, VerifiedRecipientRecord>();
      const directory = readDirectoryFile(directoryFilePath);
      for (const rec of Object.values(directory)) {
        if (rec && rec.role === 'seller') {
          byUid.set(rec.uid, rec);
        }
      }
      if (getFirebaseAdminState().initialized) {
        try {
          const snap = await getAdminDb().collection('sellers').get();
          for (const d of snap.docs) {
            const parsed = toRecipientRecord(d.id, 'seller', d.data() as Record<string, unknown>);
            if (parsed) byUid.set(parsed.uid, parsed);
          }
        } catch {
          // Use verified server-private directory when Admin IAM is unavailable
        }
      }
      return Array.from(byUid.values());
    },
    async upsertDirectoryRecipient(record) {
      const directory = readDirectoryFile(directoryFilePath);
      directory[record.uid] = {
        ...record,
        updatedAt: new Date().toISOString(),
      };
      writeDirectoryFile(directoryFilePath, directory);
    },
    async getDirectoryRecipient(uid) {
      const directory = readDirectoryFile(directoryFilePath);
      return directory[uid] || null;
    },
  };
}

export async function registerVerifiedRecipient(
  store: MatchingNotificationStore,
  params: {
    uid: string;
    tokenEmail?: string;
    role: 'buyer' | 'seller';
    bearerToken?: string;
  }
): Promise<{ ok: boolean; registeredRole: 'buyer' | 'seller'; categoryCount: number }> {
  const profile =
    params.role === 'seller'
      ? await store.getSellerProfile(params.uid, params.bearerToken)
      : await store.getBuyerProfile(params.uid, params.bearerToken);

  const verifiedEmail = (params.tokenEmail || profile?.email || '').trim().toLowerCase();
  if (!isValidEmailAddress(verifiedEmail)) {
    const err = new Error('Verified account email is required to register notifications.') as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const record: VerifiedRecipientRecord = {
    uid: params.uid,
    email: verifiedEmail,
    role: params.role,
    companyName: profile?.companyName,
    approvedCategories:
      params.role === 'seller'
        ? getSellerEffectiveApprovedCategories({
            approvedCategories: profile?.approvedCategories,
            dealingCategories: profile?.dealingCategories,
          })
        : [],
    dealingCategories: profile?.dealingCategories || [],
    emailNotificationsEnabled: profile?.emailNotificationsEnabled ?? true,
    status: profile?.status || 'Active',
    updatedAt: new Date().toISOString(),
  };

  await store.upsertDirectoryRecipient(record);
  return {
    ok: true,
    registeredRole: params.role,
    categoryCount: record.approvedCategories.length,
  };
}

export interface MatchingEventDispatchResult {
  eventType: MatchingNotificationEventType;
  matchedCount: number;
  dispatchedCount: number;
  failedCount: number;
  skippedCount: number;
}

export async function dispatchMatchingNotificationEvent(
  store: MatchingNotificationStore,
  sender: EmailSender,
  params: {
    eventType: MatchingNotificationEventType;
    requirementId?: string;
    offerId?: string;
    callerUid: string;
    callerEmail?: string;
    bearerToken?: string;
    appBaseUrl: string;
  }
): Promise<MatchingEventDispatchResult> {
  const nowIso = new Date().toISOString();

  if (params.eventType === 'requirement_created') {
    const reqId = (params.requirementId || '').trim();
    if (!reqId) {
      const err = new Error('requirementId is required.') as Error & { statusCode?: number };
      err.statusCode = 400;
      throw err;
    }
    const req = await store.getRequirement(reqId, params.bearerToken);
    if (!req) {
      const err = new Error(`Buyer requirement ${reqId} not found.`) as Error & { statusCode?: number };
      err.statusCode = 404;
      throw err;
    }
    if (req.buyerUid !== params.callerUid) {
      const err = new Error('Not authorized to dispatch alerts for this buyer requirement.') as Error & {
        statusCode?: number;
      };
      err.statusCode = 403;
      throw err;
    }
    if (!isRequirementOpenStatus(req.status)) {
      return {
        eventType: 'requirement_created',
        matchedCount: 0,
        dispatchedCount: 0,
        failedCount: 0,
        skippedCount: 0,
      };
    }

    const eprCategory = resolveEprCategoryGroup(req.categoryId, req.categoryName, req.eprCategory);
    const allSellers = await store.listAllSellers();
    const seenEmails = new Set<string>();
    const matchedSellers: VerifiedRecipientRecord[] = [];

    for (const seller of allSellers) {
      if (seller.uid === params.callerUid) continue;
      if (seller.status !== 'Active') continue;
      if (seller.emailNotificationsEnabled === false) continue;
      if (!isValidEmailAddress(seller.email)) continue;
      if (!doesSellerMatchRequirementCategory(seller, { ...req, eprCategory })) continue;
      const emailKey = seller.email.trim().toLowerCase();
      if (seenEmails.has(emailKey)) continue;
      seenEmails.add(emailKey);
      matchedSellers.push(seller);
    }

    const template = buildRequirementCreatedSellerEmail({
      requirementId: req.id,
      eprCategory,
      categoryName: req.categoryName,
      subcategory: req.subcategory,
      financialYear: req.financialYear,
      requiredQty: req.requiredQty,
      unit: req.unit,
      maxBuyingRate: req.maxBuyingRate,
      requiredDate: req.requiredDate,
      timestampIso: nowIso,
      appBaseUrl: params.appBaseUrl,
    });

    let dispatchedCount = 0;
    let failedCount = 0;
    for (const seller of matchedSellers) {
      const sendRes = await sender.sendEmail({
        to: seller.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
      if (sendRes.ok) dispatchedCount += 1;
      else failedCount += 1;
    }

    return {
      eventType: 'requirement_created',
      matchedCount: matchedSellers.length,
      dispatchedCount,
      failedCount,
      skippedCount: 0,
    };
  }

  const offerId = (params.offerId || '').trim();
  if (!offerId) {
    const err = new Error('offerId is required.') as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  const offer = await store.getRequirementOffer(offerId, params.bearerToken);
  if (!offer) {
    const err = new Error(`Requirement offer ${offerId} not found.`) as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }

  if (params.eventType === 'offer_submitted') {
    if (offer.sellerUid !== params.callerUid) {
      const err = new Error('Only the submitting seller can trigger offer notification.') as Error & {
        statusCode?: number;
      };
      err.statusCode = 403;
      throw err;
    }

    const buyer =
      (await store.getBuyerProfile(offer.buyerUid)) || (await store.getDirectoryRecipient(offer.buyerUid));
    if (!buyer || !isValidEmailAddress(buyer.email) || buyer.emailNotificationsEnabled === false) {
      return {
        eventType: 'offer_submitted',
        matchedCount: 0,
        dispatchedCount: 0,
        failedCount: 0,
        skippedCount: 1,
      };
    }

    const template = buildSellerOfferSubmittedBuyerEmail({
      offerId: offer.id,
      requirementId: offer.requirementId,
      eprCategory: offer.eprCategory,
      categoryName: offer.categoryName,
      subcategory: offer.subcategory,
      financialYear: offer.financialYear,
      sellerCompanyName: offer.sellerCompanyName,
      rate: offer.rate,
      quantity: offer.quantity,
      unit: offer.unit,
      validityDate: offer.validityDate,
      remarks: offer.remarks,
      timestampIso: nowIso,
      appBaseUrl: params.appBaseUrl,
    });

    const sendRes = await sender.sendEmail({
      to: buyer.email,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });

    return {
      eventType: 'offer_submitted',
      matchedCount: 1,
      dispatchedCount: sendRes.ok ? 1 : 0,
      failedCount: sendRes.ok ? 0 : 1,
      skippedCount: 0,
    };
  }

  // rate_countered
  const isBuyerCaller = offer.buyerUid === params.callerUid;
  const isSellerCaller = offer.sellerUid === params.callerUid;
  if (!isBuyerCaller && !isSellerCaller) {
    const err = new Error('Only the buyer or seller on this offer can dispatch a counter-rate notification.') as Error & {
      statusCode?: number;
    };
    err.statusCode = 403;
    throw err;
  }

  const counterBy: 'buyer' | 'seller' = isBuyerCaller ? 'buyer' : 'seller';
  const previousRate = offer.previousRate;
  const counterRate = offer.counterRate ?? offer.rate;
  if (!previousRate || previousRate <= 0 || !counterRate || counterRate <= 0) {
    const err = new Error('Offer does not have valid previousRate and counterRate values.') as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const counterpartyUid = counterBy === 'buyer' ? offer.sellerUid : offer.buyerUid;
  const counterparty =
    counterBy === 'buyer'
      ? (await store.getSellerProfile(counterpartyUid)) || (await store.getDirectoryRecipient(counterpartyUid))
      : (await store.getBuyerProfile(counterpartyUid)) || (await store.getDirectoryRecipient(counterpartyUid));

  if (!counterparty || !isValidEmailAddress(counterparty.email) || counterparty.emailNotificationsEnabled === false) {
    return {
      eventType: 'rate_countered',
      matchedCount: 0,
      dispatchedCount: 0,
      failedCount: 0,
      skippedCount: 1,
    };
  }

  const template = buildRateCounterEmail({
    offerId: offer.id,
    requirementId: offer.requirementId,
    eprCategory: offer.eprCategory,
    categoryName: offer.categoryName,
    subcategory: offer.subcategory,
    financialYear: offer.financialYear,
    quantity: offer.quantity,
    unit: offer.unit,
    previousRate,
    counterRate,
    counterBy,
    counterNote: offer.counterNote,
    validityDate: offer.validityDate,
    timestampIso: nowIso,
    appBaseUrl: params.appBaseUrl,
  });

  const sendRes = await sender.sendEmail({
    to: counterparty.email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });

  return {
    eventType: 'rate_countered',
    matchedCount: 1,
    dispatchedCount: sendRes.ok ? 1 : 0,
    failedCount: sendRes.ok ? 0 : 1,
    skippedCount: 0,
  };
}
