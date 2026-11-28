import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Filter,
  IndianRupee,
  Package,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { Button, ConfirmModal, EmptyState, formatINR, Modal, StatusBadge } from '../ui/DesignSystem';
import { BuyerRequirement, RequirementOffer, formatTime } from '../../types';
import {
  getSellerEffectiveApprovedCategories,
  resolveEprCategoryGroup,
} from '../../../shared/eprCategories';

function defaultValidityDate(daysAhead = 15): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function todayDateIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const SellerOpenRequirementsSection: React.FC<{
  onManageCategories: () => void;
}> = ({ onManageCategories }) => {
  const {
    currentSeller,
    matchingOpenRequirements,
    requirementOffers,
    submitRequirementOffer,
    acceptRequirementOffer,
    rejectRequirementOffer,
    counterRequirementOffer,
    addToast,
  } = useMarketplace();

  const approvedCategories = useMemo(
    () => getSellerEffectiveApprovedCategories(currentSeller),
    [currentSeller]
  );

  const [activeSubView, setActiveSubView] = useState<'open' | 'my-offers'>('open');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [offerStatusFilter, setOfferStatusFilter] = useState<string>('ALL');

  // Submit Offer Modal state
  const [offerTargetReq, setOfferTargetReq] = useState<BuyerRequirement | null>(null);
  const [offerRate, setOfferRate] = useState('');
  const [offerQty, setOfferQty] = useState('');
  const [offerValidity, setOfferValidity] = useState(defaultValidityDate(15));
  const [offerRemarks, setOfferRemarks] = useState('');
  const [offerError, setOfferError] = useState<string | null>(null);
  const [submittingOffer, setSubmittingOffer] = useState(false);

  // Counter-rate modal state (when responding to buyer counter)
  const [counterTargetOffer, setCounterTargetOffer] = useState<RequirementOffer | null>(null);
  const [counterRateInput, setCounterRateInput] = useState('');
  const [counterNoteInput, setCounterNoteInput] = useState('');
  const [counterError, setCounterError] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState(false);

  // Accept / Reject confirmation modal
  const [confirmAction, setConfirmAction] = useState<{
    offer: RequirementOffer;
    type: 'accept' | 'reject';
  } | null>(null);

  const pendingCounterCount = useMemo(
    () => requirementOffers.filter((o) => o.status === 'Countered by Buyer').length,
    [requirementOffers]
  );

  const offersByRequirementId = useMemo(() => {
    const map = new Map<string, RequirementOffer[]>();
    for (const offer of requirementOffers) {
      const existing = map.get(offer.requirementId) || [];
      existing.push(offer);
      map.set(offer.requirementId, existing);
    }
    return map;
  }, [requirementOffers]);

  const filteredRequirements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matchingOpenRequirements.filter((req) => {
      const canonical = resolveEprCategoryGroup(req.categoryId, req.categoryName, req.eprCategory);
      if (categoryFilter !== 'ALL' && canonical !== categoryFilter) return false;
      if (!q) return true;
      return (
        req.id.toLowerCase().includes(q) ||
        req.categoryName.toLowerCase().includes(q) ||
        canonical.toLowerCase().includes(q) ||
        req.subcategory.toLowerCase().includes(q) ||
        req.financialYear.toLowerCase().includes(q) ||
        (req.additionalNotes || '').toLowerCase().includes(q)
      );
    });
  }, [matchingOpenRequirements, categoryFilter, searchQuery]);

  const filteredMyOffers = useMemo(() => {
    return requirementOffers.filter((offer) => {
      if (offerStatusFilter === 'ALL') return true;
      if (offerStatusFilter === 'ACTION_NEEDED') return offer.status === 'Countered by Buyer';
      return offer.status === offerStatusFilter;
    });
  }, [requirementOffers, offerStatusFilter]);

  const openSubmitOfferModal = (req: BuyerRequirement) => {
    setOfferTargetReq(req);
    setOfferRate(req.maxBuyingRate > 0 ? String(req.maxBuyingRate) : '');
    setOfferQty(String(req.remainingQty > 0 ? req.remainingQty : req.requiredQty));
    setOfferValidity(defaultValidityDate(15));
    setOfferRemarks('');
    setOfferError(null);
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerTargetReq) return;
    const rateNum = Number(offerRate);
    const qtyNum = Number(offerQty);
    if (!Number.isFinite(rateNum) || rateNum <= 0) {
      setOfferError('Please enter a valid selling rate greater than 0.');
      return;
    }
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setOfferError('Please enter a valid offer quantity greater than 0.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(offerValidity) || offerValidity < todayDateIso()) {
      setOfferError('Please select a valid offer validity date (today or later).');
      return;
    }

    setSubmittingOffer(true);
    setOfferError(null);
    try {
      await submitRequirementOffer({
        requirement: offerTargetReq,
        rate: rateNum,
        quantity: qtyNum,
        validityDate: offerValidity,
        remarks: offerRemarks.trim() || undefined,
      });
      setOfferTargetReq(null);
      setActiveSubView('my-offers');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit offer.';
      setOfferError(msg);
      addToast({ type: 'error', title: 'Offer submission failed', description: msg });
    } finally {
      setSubmittingOffer(false);
    }
  };

  const openCounterModal = (offer: RequirementOffer) => {
    setCounterTargetOffer(offer);
    setCounterRateInput(String(offer.rate));
    setCounterNoteInput('');
    setCounterError(null);
  };

  const handleSubmitCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counterTargetOffer) return;
    const rateNum = Number(counterRateInput);
    if (!Number.isFinite(rateNum) || rateNum <= 0) {
      setCounterError('Please enter a valid counter rate greater than 0.');
      return;
    }
    if (rateNum === counterTargetOffer.rate) {
      setCounterError('Counter rate must differ from the current rate. Use Accept to agree at the current rate.');
      return;
    }
    setSubmittingAction(true);
    setCounterError(null);
    try {
      await counterRequirementOffer(counterTargetOffer, rateNum, counterNoteInput.trim() || undefined);
      setCounterTargetOffer(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit counter rate.';
      setCounterError(msg);
      addToast({ type: 'error', title: 'Counter rate failed', description: msg });
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleConfirmDecision = async () => {
    if (!confirmAction) return;
    setSubmittingAction(true);
    try {
      if (confirmAction.type === 'accept') {
        await acceptRequirementOffer(confirmAction.offer);
      } else {
        await rejectRequirementOffer(confirmAction.offer);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Action failed.';
      addToast({ type: 'error', title: 'Could not update offer', description: msg });
    } finally {
      setSubmittingAction(false);
      setConfirmAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Approved Categories Strip */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0A172A]">Open Buyer Requirements &amp; Offers</h1>
          <p className="text-xs text-[#64748B] mt-1">
            Live buyer requirements matched to your approved EPR categories. Your submitted offers remain strictly private between you and the buyer.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={onManageCategories}>
          <SlidersHorizontal className="w-3.5 h-3.5" /> Manage Approved Categories
        </Button>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A36A]" />
            Approved EPR Categories ({approvedCategories.length})
          </div>
          {approvedCategories.length === 0 ? (
            <p className="text-xs text-[#B45309]">
              No approved EPR categories configured on your seller profile yet. Select your categories to view matching open buyer requirements and receive email alerts.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {approvedCategories.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center px-2.5 py-0.5 rounded bg-[#ECFDF5] border border-[#A7F3D0] text-[11px] font-semibold text-[#15803D]"
                >
                  {cat}
                </span>
              ))}
            </div>
          )}
        </div>
        {approvedCategories.length === 0 && (
          <Button variant="emerald" size="sm" onClick={onManageCategories} className="shrink-0">
            Configure Categories
          </Button>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] pb-3">
        <button
          type="button"
          onClick={() => setActiveSubView('open')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeSubView === 'open'
              ? 'bg-[#10233F] text-white'
              : 'bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          Open Buyer Requirements
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
              activeSubView === 'open' ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#334155]'
            }`}
          >
            {matchingOpenRequirements.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubView('my-offers')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeSubView === 'my-offers'
              ? 'bg-[#10233F] text-white'
              : 'bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          My Submitted Offers
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
              activeSubView === 'my-offers' ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#334155]'
            }`}
          >
            {requirementOffers.length}
          </span>
          {pendingCounterCount > 0 && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FEF3C7] text-[#B45309]">
              {pendingCounterCount} Counter
            </span>
          )}
        </button>
      </div>

      {/* VIEW 1: MATCHING OPEN BUYER REQUIREMENTS */}
      {activeSubView === 'open' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-3 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Requirement ID, category, subcategory, or FY..."
                className="w-full h-9 pl-9 pr-3 text-xs border border-[#CBD5E1] rounded-lg bg-white"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-lg bg-white min-w-[170px]"
              >
                <option value="ALL">All Approved Categories</option>
                {approvedCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {approvedCategories.length === 0 ? (
            <EmptyState
              title="Set Your Approved EPR Categories"
              description="Add the EPR categories your facility is authorised to supply so matching OPEN buyer requirements appear here automatically."
              actionLabel="Update Approved Categories"
              onAction={onManageCategories}
            />
          ) : filteredRequirements.length === 0 ? (
            <EmptyState
              title="No Open Buyer Requirements Right Now"
              description="There are currently no open buyer requirements matching your selected approved EPR categories. You will be alerted by email as soon as a matching requirement is posted."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredRequirements.map((req) => {
                const canonical = resolveEprCategoryGroup(req.categoryId, req.categoryName, req.eprCategory);
                const myOffersForReq = offersByRequirementId.get(req.id) || [];
                const latestMyOffer = myOffersForReq[0];

                return (
                  <div
                    key={req.id}
                    className="bg-white border border-[#E2E8F0] rounded-lg p-5 flex flex-col justify-between gap-4 hover:border-[#94A3B8] transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#1E3A8A]">{req.id}</span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#ECFDF5] border border-[#A7F3D0] text-[11px] font-semibold text-[#15803D]">
                              {canonical}
                            </span>
                          </div>
                          <h3 className="font-display text-base font-bold text-[#0A172A] mt-1">
                            {req.categoryName}
                          </h3>
                          <p className="text-xs text-[#64748B]">
                            {req.subcategory} · {req.financialYear}
                          </p>
                        </div>
                        <StatusBadge status={req.status} />
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 text-xs">
                        <div className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                          <div className="text-[11px] text-[#64748B] flex items-center gap-1">
                            <Package className="w-3 h-3" /> Quantity
                          </div>
                          <div className="font-mono font-bold text-[#0A172A] mt-0.5 tabular-nums">
                            {req.remainingQty > 0 ? req.remainingQty : req.requiredQty} {req.unit}
                          </div>
                        </div>
                        <div className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                          <div className="text-[11px] text-[#64748B] flex items-center gap-1">
                            <IndianRupee className="w-3 h-3" /> Max Rate
                          </div>
                          <div className="font-mono font-bold text-[#0A172A] mt-0.5 tabular-nums">
                            {formatINR(req.maxBuyingRate)}/{req.unit}
                          </div>
                        </div>
                        <div className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                          <div className="text-[11px] text-[#64748B] flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> Required By
                          </div>
                          <div className="font-mono font-semibold text-[#0A172A] mt-0.5">
                            {req.requiredDate || 'Flexible'}
                          </div>
                        </div>
                      </div>

                      {req.additionalNotes && (
                        <div className="p-2.5 bg-[#F4F7FB] border border-[#E2E8F0] rounded text-xs text-[#475569]">
                          <span className="font-semibold text-[#334155]">Buyer Notes: </span>
                          {req.additionalNotes}
                        </div>
                      )}

                      {latestMyOffer && (
                        <div className="p-2.5 bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="text-[#1E3A8A]">
                            Your offer <span className="font-mono font-semibold">{latestMyOffer.id}</span>:{' '}
                            <span className="font-mono font-bold">
                              {formatINR(latestMyOffer.rate)}/{latestMyOffer.unit}
                            </span>{' '}
                            for {latestMyOffer.quantity} {latestMyOffer.unit}
                          </div>
                          <StatusBadge status={latestMyOffer.status} />
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[#64748B] flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Posted {formatTime(req.createdAt)}
                      </span>
                      <div className="flex items-center gap-2">
                        {latestMyOffer && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setActiveSubView('my-offers')}
                          >
                            View My Offer
                          </Button>
                        )}
                        <Button
                          variant="emerald"
                          size="sm"
                          onClick={() => openSubmitOfferModal(req)}
                        >
                          <Send className="w-3.5 h-3.5" />
                          {latestMyOffer ? 'Submit New Offer' : 'Submit Offer'}
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: MY SUBMITTED OFFERS (STRICT SELLER ISOLATION) */}
      {activeSubView === 'my-offers' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E2E8F0] rounded-lg p-3">
            <div className="text-xs text-[#475569]">
              Showing only offers submitted by your seller account. Other sellers&apos; offers are never visible.
            </div>
            <select
              value={offerStatusFilter}
              onChange={(e) => setOfferStatusFilter(e.target.value)}
              className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-lg bg-white"
            >
              <option value="ALL">All Statuses ({requirementOffers.length})</option>
              <option value="ACTION_NEEDED">Buyer Countered ({pendingCounterCount})</option>
              <option value="Submitted">Submitted</option>
              <option value="Countered by Seller">Countered by Seller</option>
              <option value="Accepted">Accepted</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {filteredMyOffers.length === 0 ? (
            <EmptyState
              title="No Submitted Offers Yet"
              description="Submit your selling rate, quantity, and validity date against any matching open buyer requirement to begin."
              actionLabel="Browse Open Requirements"
              onAction={() => setActiveSubView('open')}
            />
          ) : (
            <div className="space-y-4">
              {filteredMyOffers.map((offer) => {
                const canRespondToCounter = offer.status === 'Countered by Buyer';
                const totalValue = offer.rate * offer.quantity;
                return (
                  <div
                    key={offer.id}
                    className={`bg-white border rounded-lg p-5 space-y-4 ${
                      canRespondToCounter ? 'border-[#F59E0B] ring-1 ring-[#FEF3C7]' : 'border-[#E2E8F0]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1F5F9] pb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-[#10233F]">{offer.id}</span>
                          <span className="text-[#CBD5E1]">·</span>
                          <span className="font-mono text-[#1E3A8A]">Requirement {offer.requirementId}</span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#ECFDF5] border border-[#A7F3D0] text-[11px] font-semibold text-[#15803D]">
                            {offer.eprCategory}
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-[#0A172A] mt-1">
                          {offer.categoryName} · {offer.subcategory} ({offer.financialYear})
                        </h3>
                      </div>
                      <StatusBadge status={offer.status} />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                        <div className="text-[#64748B]">Current Rate</div>
                        <div className="font-mono text-sm font-bold text-[#0A172A] mt-0.5 tabular-nums">
                          {formatINR(offer.rate)}/{offer.unit}
                        </div>
                        {offer.previousRate && offer.previousRate !== offer.rate && (
                          <div className="font-mono text-[11px] text-[#64748B] line-through">
                            Prev: {formatINR(offer.previousRate)}/{offer.unit}
                          </div>
                        )}
                      </div>
                      <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                        <div className="text-[#64748B]">Offered Quantity</div>
                        <div className="font-mono text-sm font-bold text-[#0A172A] mt-0.5 tabular-nums">
                          {offer.quantity} {offer.unit}
                        </div>
                      </div>
                      <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                        <div className="text-[#64748B]">Est. Value (excl. GST)</div>
                        <div className="font-mono text-sm font-bold text-[#15803D] mt-0.5 tabular-nums">
                          {formatINR(totalValue)}
                        </div>
                      </div>
                      <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                        <div className="text-[#64748B]">Offer Valid Until</div>
                        <div className="font-mono text-sm font-semibold text-[#0A172A] mt-0.5">
                          {offer.validityDate}
                        </div>
                      </div>
                    </div>

                    {offer.counterNote && (
                      <div className="p-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg text-xs text-[#92400E]">
                        <span className="font-semibold">
                          Latest {offer.counterBy === 'buyer' ? 'Buyer' : 'Seller'} Note:{' '}
                        </span>
                        {offer.counterNote}
                      </div>
                    )}

                    {offer.remarks && !offer.counterNote && (
                      <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-[#475569]">
                        <span className="font-semibold text-[#334155]">Offer Remarks: </span>
                        {offer.remarks}
                      </div>
                    )}

                    {Array.isArray(offer.history) && offer.history.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Rate Negotiation Timeline
                        </div>
                        <div className="space-y-1.5">
                          {offer.history.map((item, idx) => (
                            <div
                              key={`${offer.id}-hist-${idx}`}
                              className="px-3 py-2 bg-[#F4F7FB] border border-[#E2E8F0] rounded text-xs flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold capitalize text-[#0A172A]">{item.actor}</span>
                                <span className="text-[#64748B]">·</span>
                                <span className="font-medium text-[#1E3A8A]">{item.action}</span>
                                {item.previousRate && item.previousRate !== item.rate ? (
                                  <span className="font-mono text-[#334155]">
                                    {formatINR(item.previousRate)} → <strong>{formatINR(item.rate)}/{offer.unit}</strong>
                                  </span>
                                ) : (
                                  <span className="font-mono font-semibold text-[#334155]">
                                    {formatINR(item.rate)}/{offer.unit}
                                  </span>
                                )}
                                {item.note && <span className="text-[#475569]">— {item.note}</span>}
                              </div>
                              <span className="font-mono text-[11px] text-[#64748B]">{formatTime(item.at)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {canRespondToCounter && (
                      <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs font-semibold text-[#B45309]">
                          Buyer countered at {formatINR(offer.rate)}/{offer.unit}. Choose your response:
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant="emerald"
                            size="sm"
                            disabled={submittingAction}
                            onClick={() => setConfirmAction({ offer, type: 'accept' })}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Accept Rate
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={submittingAction}
                            onClick={() => openCounterModal(offer)}
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" /> Counter Rate
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={submittingAction}
                            onClick={() => setConfirmAction({ offer, type: 'reject' })}
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </Button>
                        </div>
                      </div>
                    )}

                    {offer.status === 'Countered by Seller' && (
                      <div className="pt-2 border-t border-[#F1F5F9] text-xs text-[#1E3A8A] font-medium">
                        Awaiting buyer response to your counter rate of {formatINR(offer.rate)}/{offer.unit}.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUBMIT OFFER MODAL */}
      <Modal
        open={offerTargetReq !== null}
        onClose={() => setOfferTargetReq(null)}
        title={`Submit Offer for ${offerTargetReq?.id || ''}`}
        subtitle={
          offerTargetReq
            ? `${offerTargetReq.categoryName} · ${offerTargetReq.subcategory} (${offerTargetReq.financialYear})`
            : ''
        }
        maxWidth="max-w-lg"
      >
        {offerTargetReq && (
          <form className="space-y-4" onSubmit={handleSubmitOffer}>
            <div className="p-3 bg-[#F4F7FB] border border-[#E2E8F0] rounded-lg grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[#64748B]">Buyer Requested Qty</div>
                <div className="font-mono font-bold text-[#0A172A] mt-0.5">
                  {offerTargetReq.remainingQty > 0 ? offerTargetReq.remainingQty : offerTargetReq.requiredQty}{' '}
                  {offerTargetReq.unit}
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Buyer Max Buying Rate</div>
                <div className="font-mono font-bold text-[#0A172A] mt-0.5">
                  {formatINR(offerTargetReq.maxBuyingRate)}/{offerTargetReq.unit}
                </div>
              </div>
            </div>

            {offerError && (
              <div className="p-3 bg-[#FFE4E6] border border-[#FECDD3] rounded-lg text-xs text-[#BE123C]">
                {offerError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Offered Rate (INR / {offerTargetReq.unit}) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  step="any"
                  value={offerRate}
                  onChange={(e) => setOfferRate(e.target.value)}
                  placeholder="Enter rate in INR"
                  className="w-full h-10 px-3 text-sm font-mono border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Offered Quantity ({offerTargetReq.unit}) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  step="any"
                  value={offerQty}
                  onChange={(e) => setOfferQty(e.target.value)}
                  placeholder="Enter available quantity"
                  className="w-full h-10 px-3 text-sm font-mono border border-[#CBD5E1] rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Offer Validity Date *
              </label>
              <input
                type="date"
                required
                min={todayDateIso()}
                value={offerValidity}
                onChange={(e) => setOfferValidity(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono border border-[#CBD5E1] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Remarks / Transfer Readiness (Optional)
              </label>
              <textarea
                rows={3}
                value={offerRemarks}
                onChange={(e) => setOfferRemarks(e.target.value)}
                placeholder="Mention CPCB portal readiness, lot details, or payment terms..."
                className="w-full p-2.5 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <Button variant="secondary" onClick={() => setOfferTargetReq(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="emerald" disabled={submittingOffer}>
                {submittingOffer ? 'Submitting Offer...' : 'Submit Offer to Buyer'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* COUNTER RATE MODAL */}
      <Modal
        open={counterTargetOffer !== null}
        onClose={() => setCounterTargetOffer(null)}
        title={`Submit Counter Rate (${counterTargetOffer?.id || ''})`}
        subtitle="The buyer will be notified immediately via dashboard and email."
        maxWidth="max-w-md"
      >
        {counterTargetOffer && (
          <form className="space-y-4" onSubmit={handleSubmitCounter}>
            <div className="p-3 bg-[#F4F7FB] border border-[#E2E8F0] rounded-lg flex items-center justify-between text-xs">
              <span className="text-[#64748B]">Buyer&apos;s Counter Rate (Previous)</span>
              <span className="font-mono font-bold text-[#0A172A]">
                {formatINR(counterTargetOffer.rate)}/{counterTargetOffer.unit}
              </span>
            </div>

            {counterError && (
              <div className="p-3 bg-[#FFE4E6] border border-[#FECDD3] rounded-lg text-xs text-[#BE123C]">
                {counterError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Your Counter Rate (INR / {counterTargetOffer.unit}) *
              </label>
              <input
                type="number"
                required
                min={1}
                step="any"
                value={counterRateInput}
                onChange={(e) => setCounterRateInput(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono border border-[#CBD5E1] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Counter Note (Optional)
              </label>
              <textarea
                rows={2}
                value={counterNoteInput}
                onChange={(e) => setCounterNoteInput(e.target.value)}
                placeholder="Share rationale or delivery conditions..."
                className="w-full p-2.5 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <Button variant="secondary" onClick={() => setCounterTargetOffer(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={submittingAction}>
                {submittingAction ? 'Sending...' : 'Send Counter Rate'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => void handleConfirmDecision()}
        title={confirmAction?.type === 'accept' ? 'Accept Buyer Counter Rate' : 'Reject Buyer Counter Rate'}
        description={
          confirmAction
            ? confirmAction.type === 'accept'
              ? `Accept the buyer's counter rate of ${formatINR(confirmAction.offer.rate)}/${confirmAction.offer.unit} for ${confirmAction.offer.quantity} ${confirmAction.offer.unit} (${confirmAction.offer.requirementId})?`
              : `Reject offer ${confirmAction.offer.id} for requirement ${confirmAction.offer.requirementId}? This action closes negotiation on this offer.`
            : ''
        }
        confirmLabel={confirmAction?.type === 'accept' ? 'Accept Rate' : 'Reject Offer'}
        variant={confirmAction?.type === 'accept' ? 'emerald' : 'danger'}
      />
    </div>
  );
};
