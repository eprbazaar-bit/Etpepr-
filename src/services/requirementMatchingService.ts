import {
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { apiFetchJson } from './apiClient';
import { createNotificationIfUnique } from './firestoreService';
import {
  BuyerRequirement,
  RequirementOffer,
  RequirementOfferHistoryItem,
  SellerAccount,
} from '../types';
import {
  normalizeCategoryList,
  resolveEprCategoryGroup,
} from '../../shared/eprCategories';

function makeOfferId(): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `ROF-${Date.now().toString().slice(-6)}-${rand}`;
}

function toTimestampMs(val: RequirementOffer['createdAt']): number {
  if (!val) return 0;
  if (typeof val === 'string') return Date.parse(val) || 0;
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().getTime();
  }
  return 0;
}

export function sortRequirementOffersNewestFirst(items: RequirementOffer[]): RequirementOffer[] {
  return [...items].sort((a, b) => toTimestampMs(b.updatedAt || b.createdAt) - toTimestampMs(a.updatedAt || a.createdAt));
}

export function sortRequirementsNewestFirst(items: BuyerRequirement[]): BuyerRequirement[] {
  return [...items].sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
}

export async function createRequirementOfferDoc(params: {
  requirement: BuyerRequirement;
  seller: SellerAccount;
  rate: number;
  quantity: number;
  validityDate: string;
  remarks?: string;
}): Promise<string> {
  const { requirement, seller, rate, quantity, validityDate, remarks } = params;
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error('Please enter a valid selling rate greater than 0.');
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error('Please enter a valid quantity greater than 0.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(validityDate.trim())) {
    throw new Error('Please choose a valid offer validity date (YYYY-MM-DD).');
  }
  if (requirement.buyerUid === seller.uid) {
    throw new Error('You cannot submit an offer against your own requirement.');
  }

  const id = makeOfferId();
  const eprCategory = resolveEprCategoryGroup(
    requirement.categoryId,
    requirement.categoryName,
    requirement.eprCategory
  );
  const sellerLocation = [seller.city, seller.state].filter(Boolean).join(', ');
  const cleanRemarks = (remarks || '').trim().slice(0, 1000);
  const nowIso = new Date().toISOString();

  const history: RequirementOfferHistoryItem[] = [
    {
      actor: 'seller',
      action: 'Submitted',
      rate,
      ...(cleanRemarks ? { note: cleanRemarks.slice(0, 300) } : {}),
      at: nowIso,
    },
  ];

  const payload = {
    id,
    requirementId: requirement.id,
    buyerUid: requirement.buyerUid,
    sellerUid: seller.uid,
    sellerCompanyName: seller.companyName.trim().slice(0, 180),
    ...(seller.companyId ? { sellerCompanyId: seller.companyId.slice(0, 64) } : {}),
    ...(sellerLocation ? { sellerLocation: sellerLocation.slice(0, 160) } : {}),
    categoryId: requirement.categoryId,
    categoryName: requirement.categoryName,
    eprCategory,
    subcategory: requirement.subcategory || 'Standard',
    financialYear: requirement.financialYear,
    unit: requirement.unit || 'MT',
    initialRate: rate,
    rate,
    quantity,
    validityDate: validityDate.trim(),
    ...(cleanRemarks ? { remarks: cleanRemarks } : {}),
    status: 'Submitted' as const,
    history,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'requirement_offers', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `requirement_offers/${id}`);
  }

  // Real-time in-app notification for the Buyer
  try {
    await createNotificationIfUnique(
      requirement.buyerUid,
      'buyer',
      'Offers',
      `New Seller Offer (${id}) for ${eprCategory}`,
      `A seller submitted an offer of INR ${rate.toLocaleString('en-IN')}/${requirement.unit} for ${quantity.toLocaleString('en-IN')} ${requirement.unit} (valid until ${validityDate.trim()}) on your requirement ${requirement.id}.`,
      `req_offer_${id}_buyer`
    );
  } catch {
    // Non-blocking notification write
  }

  return id;
}

export async function respondToRequirementOfferDoc(params: {
  offer: RequirementOffer;
  actor: 'buyer' | 'seller';
  action: 'accept' | 'reject' | 'counter';
  counterRate?: number;
  note?: string;
}): Promise<void> {
  const { offer, actor, action, counterRate, note } = params;
  const cleanNote = (note || '').trim().slice(0, 500);
  const nowIso = new Date().toISOString();
  const prevHistory = Array.isArray(offer.history) ? offer.history.slice(-28) : [];

  if (action === 'counter') {
    if (typeof counterRate !== 'number' || !Number.isFinite(counterRate) || counterRate <= 0) {
      throw new Error('Please enter a valid counter rate greater than 0.');
    }
    if (counterRate === offer.rate) {
      throw new Error('Counter rate must differ from the current rate.');
    }
    const nextStatus = actor === 'buyer' ? 'Countered by Buyer' : 'Countered by Seller';
    const nextHistory: RequirementOfferHistoryItem[] = [
      ...prevHistory,
      {
        actor,
        action: 'Counter Rate',
        rate: counterRate,
        previousRate: offer.rate,
        ...(cleanNote ? { note: cleanNote } : {}),
        at: nowIso,
      },
    ];

    try {
      await updateDoc(doc(db, 'requirement_offers', offer.id), {
        rate: counterRate,
        previousRate: offer.rate,
        counterRate,
        counterBy: actor,
        counterNote: cleanNote,
        status: nextStatus,
        history: nextHistory,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `requirement_offers/${offer.id}`);
    }

    const recipientUid = actor === 'buyer' ? offer.sellerUid : offer.buyerUid;
    const targetRole = actor === 'buyer' ? 'seller' : 'buyer';
    try {
      await createNotificationIfUnique(
        recipientUid,
        targetRole,
        'Negotiations',
        `Rate Counter Submitted (${offer.id})`,
        `${actor === 'buyer' ? 'Buyer' : 'Seller'} proposed INR ${counterRate.toLocaleString('en-IN')}/${offer.unit} (previous: INR ${offer.rate.toLocaleString('en-IN')}/${offer.unit}) for ${offer.eprCategory} requirement ${offer.requirementId}.`,
        `req_offer_counter_${offer.id}_${nextHistory.length}`
      );
    } catch {
      // Non-blocking
    }
    return;
  }

  const nextStatus = action === 'accept' ? 'Accepted' : 'Rejected';
  const nextHistory: RequirementOfferHistoryItem[] = [
    ...prevHistory,
    {
      actor,
      action: action === 'accept' ? 'Accepted' : 'Rejected',
      rate: offer.rate,
      ...(cleanNote ? { note: cleanNote } : {}),
      at: nowIso,
    },
  ];

  try {
    await updateDoc(doc(db, 'requirement_offers', offer.id), {
      status: nextStatus,
      counterNote: cleanNote,
      history: nextHistory,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `requirement_offers/${offer.id}`);
  }

  const recipientUid = actor === 'buyer' ? offer.sellerUid : offer.buyerUid;
  const targetRole = actor === 'buyer' ? 'seller' : 'buyer';
  try {
    await createNotificationIfUnique(
      recipientUid,
      targetRole,
      'Offers',
      `Offer ${nextStatus} (${offer.id})`,
      `${actor === 'buyer' ? 'Buyer' : 'Seller'} ${action === 'accept' ? 'accepted' : 'rejected'} offer ${offer.id} at INR ${offer.rate.toLocaleString('en-IN')}/${offer.unit} for ${offer.eprCategory}.`,
      `req_offer_${action}_${offer.id}_${nextHistory.length}`
    );
  } catch {
    // Non-blocking
  }
}

export async function updateSellerApprovedCategoriesDoc(
  sellerUid: string,
  categories: string[]
): Promise<string[]> {
  const normalized = normalizeCategoryList(categories);
  try {
    await updateDoc(doc(db, 'sellers', sellerUid), {
      approvedCategories: normalized,
      updatedAt: serverTimestamp(),
    });
    return normalized;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `sellers/${sellerUid}`);
  }
}

export async function registerNotificationRecipientApi(
  idToken: string,
  role: 'buyer' | 'seller'
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { ok, data } = await apiFetchJson<{ ok?: boolean; error?: string }>(
      '/api/notifications/register-recipient',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ role }),
      }
    );
    return { ok: ok && Boolean(data?.ok), error: data?.error };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function triggerMatchingEmailEventApi(
  idToken: string,
  payload: {
    eventType: 'requirement_created' | 'offer_submitted' | 'rate_countered';
    requirementId?: string;
    offerId?: string;
  }
): Promise<{
  ok: boolean;
  matchedCount?: number;
  dispatchedCount?: number;
  failedCount?: number;
  skippedCount?: number;
  provider?: string;
  providerConfigured?: boolean;
  error?: string;
}> {
  try {
    const { ok, data } = await apiFetchJson<{
      ok?: boolean;
      matchedCount?: number;
      dispatchedCount?: number;
      failedCount?: number;
      skippedCount?: number;
      provider?: string;
      providerConfigured?: boolean;
      error?: string;
    }>('/api/notifications/matching-event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(payload),
    });
    return {
      ok: ok && Boolean(data?.ok),
      matchedCount: data?.matchedCount,
      dispatchedCount: data?.dispatchedCount,
      failedCount: data?.failedCount,
      skippedCount: data?.skippedCount,
      provider: data?.provider,
      providerConfigured: data?.providerConfigured,
      error: data?.error,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
