import { useEffect, useRef, useState } from "react";
import { PageHeader, Tabs, EmptyState, RowSkeleton, ErrorState } from "../../components/dashboard/ui";
import useAdminFetch from "../../hooks/useAdminFetch";
import { useNotify } from "../../hooks/useNotify";
import { getDisputes, resolveDispute, resolveDisputeSplit } from "../../services/adminService";
import { formatShort } from "../../utils/dateHelpers";
import { formatPrice, getImageUrl } from "../../utils/productHelpers";
import { DISPUTE_STATUS_LABEL, DISPUTE_TABS, REASON_LABEL } from "../../utils/disputeLabels";
import apiMessage from "../../utils/apiMessage";
import "../../css/tokens.css";
import "../../css/dashboardUi.css";
import "../../css/adminOversight.css";

// resolving_refund keeps an interrupted Paystack refund visible and resumable.

// The three ways an admin can close a dispute (Part 3 §6.4).
const OUTCOMES = [
  { value: "resolved_refund", title: "Refund buyer", text: "Return the selected amount. The remaining seller balance stays available for a separate payout decision." },
  { value: "resolved_split", title: "Split between buyer and seller", text: "Refund the buyer's share, apply the saved progressive commission to the seller's remaining share and pay the seller the balance." },
  { value: "resolved_no_action", title: "Release seller payment", text: "The claim is not supported. Release the seller balance when payout conditions are met." },
  { value: "closed", title: "Close without a decision", text: "Close without a refund; any eligible seller balance can continue." },
];

function ResolveDialog({ dispute, onClose, onDone }) {
  const notify = useNotify();
  const [status, setStatus] = useState(dispute.status === "resolving_refund" || (dispute.status === "resolved_refund" && dispute.subOrder?.refundStatus === "failed") ? "resolved_refund" : dispute.status === "resolving_split" ? "resolved_split" : "");
  const [note, setNote] = useState("");
  const [refundAmount, setRefundAmount] = useState(String(dispute.resolution?.refundAmount || dispute.subOrder?.refundableAmount || ""));
  const [splitMode, setSplitMode] = useState(dispute.resolution?.splitMode || "equal");
  const [buyerSharePercent, setBuyerSharePercent] = useState(String(dispute.resolution?.buyerSharePercent || 50));
  const [returnRequired, setReturnRequired] = useState(!!dispute.resolution?.returnRequired);
  const [returnDirection, setReturnDirection] = useState(dispute.resolution?.returnDirection || "buyer_to_seller");
  const [returnNote, setReturnNote] = useState(dispute.resolution?.returnNote || "");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const boxRef = useRef(null);
  const isResumingRefund = dispute.status === "resolving_refund" || (dispute.status === "resolved_refund" && dispute.subOrder?.refundStatus === "failed");
  const isResumingSplit = dispute.status === "resolving_split";
  const remaining = Number(dispute.subOrder?.refundableAmount || 0);
  const ratio = splitMode === "equal" ? 50 : Number(buyerSharePercent);
  const selectedRefund = splitMode === "amount" ? Number(refundAmount) : Math.round(remaining * 100 * ratio / 100) / 100;
  const sellerGrossShare = Math.max(0, Math.round((remaining - selectedRefund) * 100) / 100);
  const platformCommission = Math.round(sellerGrossShare * 15) / 100;
  const sellerNetPayout = Math.round((sellerGrossShare - platformCommission) * 100) / 100;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    setTimeout(() => boxRef.current?.querySelector("input")?.focus(), 0);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const chooseOutcome = (value) => {
    setStatus(value);
    if (value === "resolved_refund" || value === "resolved_split") setRefundAmount(String(dispute.resolution?.refundAmount || dispute.subOrder?.refundableAmount || ""));
  };

  const submit = async () => {
    if (isResumingSplit) return;
    if (!status) return setErr("Choose an outcome.");
    if ((status === "resolved_refund" || status === "resolved_split") && !isResumingRefund && splitMode === "ratio" && (!Number.isFinite(ratio) || ratio <= 0 || ratio >= 100)) return setErr("Enter a buyer share between 1% and 99%.");
    if ((status === "resolved_refund" || status === "resolved_split") && !isResumingRefund && (!Number.isFinite(selectedRefund) || selectedRefund <= 0 || selectedRefund > remaining)) return setErr("The selected buyer refund must be within the remaining seller balance.");
    if (note.trim().length < 3) return setErr("Add a short note. Both sides will see it.");
    setErr("");
    setBusy(true);
    try {
      const payload = { adminNote: note.trim(), splitMode, buyerSharePercent: splitMode === "ratio" ? ratio : splitMode === "equal" ? 50 : null, buyerShareAmount: selectedRefund, refundAmount: status === "resolved_refund" ? (isResumingRefund ? Number(dispute.resolution?.refundAmount || refundAmount) : selectedRefund) : 0, returnRequired, returnDirection: returnRequired ? returnDirection : "none", returnNote: returnNote.trim() };
      if (status === "resolved_split") {
        await resolveDisputeSplit(dispute._id, payload);
        notify.success("Split saved. The seller's payout remains held until Paystack confirms the buyer refund; then payout follows your configured mode.");
      } else {
        await resolveDispute(dispute._id, { ...payload, status });
        notify.success(status === "resolved_refund" ? "Buyer refund submitted. The remaining seller balance stays held until Paystack confirms it." : "Dispute decision saved. Check Payments for the seller's eligible balance.");
      }
      onDone();
    } catch (e) {
      setErr(apiMessage(e, "We couldn't save that decision."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lm-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="lm-modal" role="dialog" aria-modal="true" aria-labelledby="lm-rd-title" ref={boxRef}>
        <h2 id="lm-rd-title">Resolve dispute</h2>
        <p>
          {dispute.order?.orderNumber || "Order"} · {dispute.store?.name || "Store"}
        </p>

        <div role="radiogroup" aria-label="Outcome">
          {OUTCOMES.map((o) => (
            <label className="lm-ao-radio" key={o.value}>
              <input type="radio" name="outcome" value={o.value} checked={status === o.value} disabled={isResumingRefund || isResumingSplit} onChange={() => chooseOutcome(o.value)} />
              <div>
                <strong>{o.title}</strong>
                <span>{o.text}</span>
              </div>
            </label>
          ))}
        </div>

        {(status === "resolved_refund" || status === "resolved_split") && (
          <div className="lm-d-field">
            <label htmlFor="lm-rd-split">How should this seller order be split?</label>
            <select id="lm-rd-split" className="lm-input" value={splitMode} disabled={isResumingRefund || isResumingSplit} onChange={(e) => setSplitMode(e.target.value)}>
              <option value="equal">Equal split — 50% buyer / 50% seller</option>
              <option value="ratio">Custom buyer share percentage</option>
              <option value="amount">Enter exact buyer refund</option>
            </select>
            {splitMode === "ratio" && (
              <>
                <label htmlFor="lm-rd-ratio">Buyer share (%)</label>
                <input id="lm-rd-ratio" className="lm-input" type="number" min="1" max="99" step="1" value={buyerSharePercent} disabled={isResumingRefund || isResumingSplit} onChange={(e) => setBuyerSharePercent(e.target.value)} />
              </>
            )}
            {splitMode === "amount" && (
              <>
                <label htmlFor="lm-rd-refund">Refund amount to buyer (GHS)</label>
                <input id="lm-rd-refund" className="lm-input" type="number" min="0.01" max={isResumingRefund ? dispute.resolution?.refundAmount : (dispute.subOrder?.refundableAmount || 0)} step="0.01" value={refundAmount} disabled={isResumingRefund || isResumingSplit} onChange={(e) => setRefundAmount(e.target.value)} />
              </>
            )}
            {status === "resolved_split" ? <small>Buyer refund: {formatPrice(selectedRefund)} · Seller gross share: {formatPrice(sellerGrossShare)} · LUMORA progressive commission: {formatPrice(platformCommission)} · Seller net payout: {formatPrice(sellerNetPayout)}.</small> : <small>{isResumingRefund ? "The retry uses the previously approved refund: " + formatPrice(dispute.resolution?.refundAmount || 0) + "." : "Remaining seller-order value: " + formatPrice(remaining) + ". The exact refund amount is used."}</small>}
            <small>{isResumingSplit ? dispute.subOrder?.refundStatus === "failed" ? "Paystack refund failed. In STARTER_PIN mode, record the external buyer refund in Payments; the seller payout stays locked until then." : "The split is awaiting Paystack's refund confirmation. The seller payout is locked until that succeeds." : status === "resolved_split" ? "After Paystack confirms the refund, REGISTERED_AUTO sends the seller's net automatically. STARTER_PIN requires the admin to send the MoMo/bank payout and record its transaction reference." : "The remaining seller balance stays held until the buyer refund is confirmed."}</small>
          </div>
        )}
        <label className="lm-ao-radio"><input type="checkbox" checked={returnRequired} disabled={isResumingRefund || isResumingSplit} onChange={(e) => setReturnRequired(e.target.checked)} /><div><strong>Product must be returned</strong><span>Record the agreed return arrangement for both parties.</span></div></label>
        {returnRequired && (
          <div className="lm-d-field">
            <label htmlFor="lm-rd-return">Return direction</label>
            <select id="lm-rd-return" className="lm-input" value={returnDirection} onChange={(e) => setReturnDirection(e.target.value)}><option value="buyer_to_seller">Buyer returns product to seller</option><option value="seller_to_buyer">Seller returns product to buyer</option></select>
            <label htmlFor="lm-rd-return-note">Return instructions</label>
            <textarea id="lm-rd-return-note" className="lm-input" rows={2} maxLength={500} value={returnNote} onChange={(e) => setReturnNote(e.target.value)} placeholder="Who arranges delivery, where it goes, and agreed conditions." />
          </div>
        )}
        <div className="lm-d-field">
          <label htmlFor="lm-rd-note">Note to the buyer and seller</label>
          <textarea id="lm-rd-note" className="lm-input" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        {err && <div className="lm-err" role="alert">{err}</div>}

        <div className="lm-modal__actions">
          <button className="lm-btn lm-btn--ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="lm-btn" onClick={submit} disabled={busy || isResumingSplit}>{isResumingSplit ? (dispute.subOrder?.refundStatus === "failed" ? "Manual refund needed in Payments" : "Waiting for Paystack refund…") : busy ? (isResumingRefund ? "Resuming refund…" : "Submitting decision…") : isResumingRefund ? "Continue refund resolution" : "Save decision"}</button>
        </div>
      </div>
    </div>
  );
}

export default function Disputes() {
  const [status, setStatus] = useState("open");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null);

  const { data, loading, error, reload } = useAdminFetch(
    () => getDisputes({ status: status === "all" ? "" : status, page }),
    [status, page],
    { interval: 60000 }
  );

  const disputes = data?.disputes || [];
  const pages = data?.pages || 1;

  return (
    <div>
      <PageHeader title="Disputes" subtitle="Problems buyers reported on delivered orders." />

      <div className="lm-ao-toolbar">
        <Tabs tabs={DISPUTE_TABS} value={status} onChange={(v) => { setStatus(v); setPage(1); }} label="Filter disputes by status" />
      </div>

      {loading && <RowSkeleton rows={3} height={130} />}
      {!loading && error && <ErrorState onRetry={reload} text="We couldn't load the disputes. Please try again." />}

      {!loading && !error && disputes.length === 0 && (
        <EmptyState
          title={status === "open" ? "No open disputes" : "Nothing here"}
          text={status === "open" ? "When a buyer reports a problem, it will show up here." : "No disputes match this filter."}
        />
      )}

      {!loading && !error && disputes.length > 0 && (
        <div className="lm-ao-dlist">
          {disputes.map((d) => (
            <article className="lm-ao-dcard" key={d._id}>
              <div className="lm-ao-dhead">
                <h3>{d.order?.orderNumber || "Order"} · {d.store?.name || "Store"}</h3>
                <div className="lm-ao-dbadges">
                  <span className="lm-ao-badge">{REASON_LABEL[d.reason] || d.reason}</span>
                  <span className={`lm-ao-badge lm-ao-badge--${d.status}`}>{DISPUTE_STATUS_LABEL[d.status] || d.status}</span>
                </div>
              </div>
              <p className="lm-ao-dmeta">
                Reported by {d.buyer?.name || "buyer"} on {formatShort(d.createdAt)}
                {d.subOrder?.subtotal != null ? ` · ${formatPrice(d.subOrder.subtotal)}` : ""}
              </p>

              {d.message && <blockquote className="lm-ao-quote">{d.message}</blockquote>}

              {d.sellerReply?.message ? (
                <>
                  <span className="lm-ao-quotelabel">
                    Seller's side{d.sellerReply.repliedAt ? ` · ${formatShort(d.sellerReply.repliedAt)}` : ""}
                  </span>
                  <blockquote className="lm-ao-quote lm-ao-quote--seller">{d.sellerReply.message}</blockquote>
                </>
              ) : (
                d.status === "open" && <p className="lm-ao-note">The seller hasn't replied yet.</p>
              )}

              {d.images?.length > 0 && (
                <div className="lm-ao-imgs">
                  {d.images.map((src, i) => (
                    <a key={i} href={getImageUrl(src)} target="_blank" rel="noreferrer">
                      <img src={getImageUrl(src, 800)} alt={`Evidence ${i + 1}`} loading="lazy" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
                    </a>
                  ))}
                </div>
              )}

              {d.status !== "open" && d.adminNote && (
                <p className="lm-ao-note">
                  <strong>Decision:</strong> {d.adminNote}
                  {d.resolvedAt ? ` (${formatShort(d.resolvedAt)})` : ""}
                </p>
              )}

              {d.resolution?.outcome && <p className="lm-ao-note">Outcome: {d.resolution.outcome.replace(/_/g, " ")}{Number(d.resolution.refundAmount || 0) > 0 ? ` · Buyer refund ${formatPrice(d.resolution.refundAmount)}` : ""}{Number(d.resolution.sellerNetPayout || 0) > 0 ? ` · Seller net ${formatPrice(d.resolution.sellerNetPayout)} after progressive commission` : ""}{d.resolution.returnRequired ? ` · Return: ${d.resolution.returnDirection.replace(/_/g, " ")}` : " · No product return recorded"}{d.resolution.returnNote ? ` · ${d.resolution.returnNote}` : ""}</p>}
              {(d.status === "open" || d.status === "resolving_refund" || d.status === "resolving_split" || (d.status === "resolved_refund" && d.subOrder?.refundStatus === "failed")) && (
                <div className="lm-ao-dfoot">
                  <button className="lm-btn lm-btn--sm" onClick={() => setTarget(d)}>{d.status === "resolving_split" ? "View split progress" : (d.status === "resolving_refund" || d.status === "resolved_refund") ? "Retry refund" : "Resolve"}</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {pages > 1 && !loading && !error && (
        <div className="lm-ao-pager">
          <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}

      {target && (
        <ResolveDialog
          dispute={target}
          onClose={() => setTarget(null)}
          onDone={() => {
            setTarget(null);
            reload();
          }}
        />
      )}
    </div>
  );
}