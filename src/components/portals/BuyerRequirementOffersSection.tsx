import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Calendar,
  CheckCircle2,
  Filter,
  Lock,
  MapPin,
  XCircle,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { Button, ConfirmModal, EmptyState, formatINR, Modal, StatusBadge } from '../ui/DesignSystem';
import { RequirementOffer, formatTime } from '../../types';

export const BuyerRequirementOffersSection: React.FC<{
  filterRequirementId?: string;
  compact?: boolean;
}> = ({ filterRequirementId, compact = false }) => {
  const {
    requirements,
    requirementOffers,
    acceptRequirementOffer,
    rejectRequirementOffer,
    counterRequirementOffer,
    addToast,
  } = useMarketplace();

  const [reqFilter, setReqFilter] = useState<string>(filterRequirementId || 'ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [counterOffer, setCounterOffer] = useState<RequirementOffer | null>(null);
  const [counterRateInput, setCounterRateInput] = useState('');
  const [counterNoteInput, setCounterNoteInput] = useState('');
  const [counterError, setCounterError] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState(false);

  const [confirmAction, setConfirmAction] = useState<{
    offer: RequirementOffer;
    type: 'accept' | 'reject';
  } | null>(null);

  const requirementsById = useMemo(() => {
    const map = new Map(requirements.map((r) => [r.id, r]));
    return map;
  }, [requirements]);

  const scopedOffers = useMemo(() => {
    return requirementOffers.filter((offer) => {
      const effectiveReq = filterRequirementId || reqFilter;
      if (effectiveReq !== 'ALL' && offer.requirementId !== effectiveReq) return false;
      if (statusFilter === 'ALL') return true;
      if (statusFilter === 'ACTION_NEEDED') {
        return offer.status === 'Submitted' || offer.status === 'Countered by Seller';
      }
      return offer.status === statusFilter;
    });
  }, [requirementOffers, filterRequirementId, reqFilter, statusFilter]);

  const actionableCount = useMemo(
    () =>
      requirementOffers.filter(
        (o) =>
          (!filterRequirementId || o.requirementId === filterRequirementId) &&
          (o.status === 'Submitted' || o.status === 'Countered by Seller')
      ).length,
    [requirementOffers, filterRequirementId]
  );

  const openCounterModal = (offer: RequirementOffer) => {
    setCounterOffer(offer);
    setCounterRateInput(String(offer.rate));
    setCounterNoteInput('');
    setCounterError(null);
  };

  const handleSubmitCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counterOffer) return;
    const rateNum = Number(counterRateInput);
    if (!Number.isFinite(rateNum) || rateNum <= 0) {
      setCounterError('Please enter a valid counter rate greater than 0.');
      return;
    }
    if (rateNum === counterOffer.rate) {
      setCounterError('Counter rate must differ from the current rate. Use Accept to agree at this rate.');
      return;
    }
    setSubmittingAction(true);
    setCounterError(null);
    try {
      await counterRequirementOffer(counterOffer, rateNum, counterNoteInput.trim() || undefined);
      setCounterOffer(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send counter rate.';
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
      const msg = err instanceof Error ? err.message : 'Failed to update offer.';
      addToast({ type: 'error', title: 'Offer action failed', description: msg });
    } finally {
      setSubmittingAction(false);
      setConfirmAction(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={`font-display font-bold text-[#0A172A] ${compact ? 'text-base' : 'text-xl'}`}>
              Seller Offers on Your Requirements
            </h2>
            {actionableCount > 0 && (
              <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#B45309] text-[11px] font-semibold">
                {actionableCount} awaiting your response
              </span>
            )}
          </div>
          <p className="text-xs text-[#64748B] mt-0.5 flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-[#16A36A] shrink-0" />
            Private to your account — review seller quotes and Accept, Reject, or Counter Rate directly.
          </p>
        </div>

        {!filterRequirementId && requirementOffers.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-[#64748B] hidden sm:block" />
            <select
              value={reqFilter}
              onChange={(e) => setReqFilter(e.target.value)}
              className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-lg bg-white"
            >
              <option value="ALL">All Requirements</option>
              {requirements.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} · {r.categoryName}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-lg bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTION_NEEDED">Action Needed ({actionableCount})</option>
              <option value="Submitted">Submitted</option>
              <option value="Countered by Seller">Countered by Seller</option>
              <option value="Countered by Buyer">Countered by Buyer</option>
              <option value="Accepted">Accepted</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        )}
      </div>

      {scopedOffers.length === 0 ? (
        <EmptyState
          title="No Seller Offers Received Yet"
          description={
            filterRequirementId
              ? 'Matched sellers in this EPR category have been alerted. Offers submitted against this requirement will appear here.'
              : 'When sellers approved in your requirement’s EPR category submit offers, you can review and Accept, Reject, or Counter Rate here.'
          }
        />
      ) : (
        <div className="space-y-4">
          {scopedOffers.map((offer) => {
            const linkedReq = requirementsById.get(offer.requirementId);
            const canAct = offer.status === 'Submitted' || offer.status === 'Countered by Seller';
            const totalValue = offer.rate * offer.quantity;

            return (
              <div
                key={offer.id}
                className={`bg-white border rounded-lg p-5 space-y-4 ${
                  canAct ? 'border-[#93C5FD] shadow-[0_1px_3px_0_rgba(30,58,138,0.06)]' : 'border-[#E2E8F0]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1F5F9] pb-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#10233F]">{offer.id}</span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="font-mono text-[#1E3A8A]">{offer.requirementId}</span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#ECFDF5] border border-[#A7F3D0] text-[11px] font-semibold text-[#15803D]">
                        {offer.eprCategory}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0A172A]">
                      {offer.categoryName} · {offer.subcategory} ({offer.financialYear})
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#0A172A]">
                        <Building2 className="w-3.5 h-3.5 text-[#64748B]" />
                        {offer.sellerCompanyName}
                      </span>
                      {offer.sellerLocation && (
                        <span className="inline-flex items-center gap-1 text-[#64748B]">
                          <MapPin className="w-3.5 h-3.5" />
                          {offer.sellerLocation}
                        </span>
                      )}
                    </div>
                  </div>
                  <StatusBadge status={offer.status} />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                    <div className="text-[#64748B]">Offered Rate</div>
                    <div className="font-mono text-sm font-bold text-[#0A172A] mt-0.5 tabular-nums">
                      {formatINR(offer.rate)}/{offer.unit}
                    </div>
                    {offer.previousRate && offer.previousRate !== offer.rate && (
                      <div className="font-mono text-[11px] text-[#64748B] line-through">
                        Prev: {formatINR(offer.previousRate)}/{offer.unit}
                      </div>
                    )}
                    {linkedReq && (
                      <div className="text-[11px] text-[#64748B] mt-0.5">
                        Your Max: {formatINR(linkedReq.maxBuyingRate)}/{linkedReq.unit}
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
                    <div className="text-[#64748B]">Indicative Basic Value</div>
                    <div className="font-mono text-sm font-bold text-[#15803D] mt-0.5 tabular-nums">
                      {formatINR(totalValue)}
                    </div>
                  </div>

                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                    <div className="text-[#64748B] flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Valid Until
                    </div>
                    <div className="font-mono text-sm font-semibold text-[#0A172A] mt-0.5">
                      {offer.validityDate}
                    </div>
                  </div>
                </div>

                {offer.remarks && (
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-[#475569]">
                    <span className="font-semibold text-[#334155]">Seller Remarks: </span>
                    {offer.remarks}
                  </div>
                )}

                {offer.counterNote && (
                  <div className="p-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg text-xs text-[#92400E]">
                    <span className="font-semibold">
                      Latest {offer.counterBy === 'buyer' ? 'Buyer' : 'Seller'} Note:{' '}
                    </span>
                    {offer.counterNote}
                  </div>
                )}

                {Array.isArray(offer.history) && offer.history.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Negotiation History
                    </div>
                    <div className="space-y-1.5">
                      {offer.history.map((item, idx) => (
                        <div
                          key={`${offer.id}-h-${idx}`}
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

                {canAct && (
                  <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-end gap-2">
                    <Button
                      variant="emerald"
                      size="sm"
                      disabled={submittingAction}
                      onClick={() => setConfirmAction({ offer, type: 'accept' })}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Accept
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
                )}

                {offer.status === 'Countered by Buyer' && (
                  <div className="pt-2 border-t border-[#F1F5F9] text-xs font-medium text-[#1E3A8A]">
                    Counter rate of {formatINR(offer.rate)}/{offer.unit} sent to {offer.sellerCompanyName}. Awaiting seller response.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* COUNTER RATE MODAL */}
      <Modal
        open={counterOffer !== null}
        onClose={() => setCounterOffer(null)}
        title={`Counter Rate for ${counterOffer?.id || ''}`}
        subtitle="The seller will receive an instant dashboard and email alert with your counter rate."
        maxWidth="max-w-md"
      >
        {counterOffer && (
          <form className="space-y-4" onSubmit={handleSubmitCounter}>
            <div className="p-3 bg-[#F4F7FB] border border-[#E2E8F0] rounded-lg space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Seller</span>
                <span className="font-semibold text-[#0A172A]">{counterOffer.sellerCompanyName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Previous / Current Rate</span>
                <span className="font-mono font-bold text-[#0A172A]">
                  {formatINR(counterOffer.rate)}/{counterOffer.unit}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Offered Quantity</span>
                <span className="font-mono font-semibold text-[#0A172A]">
                  {counterOffer.quantity} {counterOffer.unit}
                </span>
              </div>
            </div>

            {counterError && (
              <div className="p-3 bg-[#FFE4E6] border border-[#FECDD3] rounded-lg text-xs text-[#BE123C]">
                {counterError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Your Counter Rate (INR / {counterOffer.unit}) *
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
                placeholder="Share budget rationale or settlement timeline..."
                className="w-full p-2.5 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <Button variant="secondary" onClick={() => setCounterOffer(null)}>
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
        title={confirmAction?.type === 'accept' ? 'Accept Seller Offer' : 'Reject Seller Offer'}
        description={
          confirmAction
            ? confirmAction.type === 'accept'
              ? `Confirm acceptance of ${confirmAction.offer.sellerCompanyName}'s offer of ${confirmAction.offer.quantity} ${confirmAction.offer.unit} at ${formatINR(confirmAction.offer.rate)}/${confirmAction.offer.unit} (valid until ${confirmAction.offer.validityDate})?`
              : `Reject offer ${confirmAction.offer.id} from ${confirmAction.offer.sellerCompanyName}?`
            : ''
        }
        confirmLabel={confirmAction?.type === 'accept' ? 'Accept Offer' : 'Reject Offer'}
        variant={confirmAction?.type === 'accept' ? 'emerald' : 'danger'}
      />
    </div>
  );
};
