import { useCallback, useEffect, useState } from "react";
import { formatDate } from "../../utils/dateHelpers";
import { getPayoutDestinationsForReview, reviewPayoutDestination, reconcilePayoutRecipient } from "../../services/adminPayoutDestinationService";
import "../../css/adminPayoutDestinationReview.css";

const label = (value) => String(value || "").replaceAll("_", " ").replace(/\\b\\w/g, (c) => c.toUpperCase());

export default function AdminPayoutDestinationReview() {
  const [status, setStatus] = useState("pending_verification");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [review, setReview] = useState(null);
  const [reason, setReason] = useState("");
  const [reconcileNotice, setReconcileNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setData(await getPayoutDestinationsForReview({ status, page })); }
    catch (err) { setError(err?.response?.data?.message || "Could not load payout destinations."); }
    finally { setLoading(false); }
  }, [status, page]);
  useEffect(() => { load(); }, [load]);

  async function reconcile(row) {
    if (busy) return;
    setBusy(row.id);
    setReconcileNotice("");
    try {
      const result = await reconcilePayoutRecipient(row.id);
      setReconcileNotice(result.message || "Reconciliation completed.");
      await load();
    } catch (err) {
      setReconcileNotice(err?.response?.data?.message || "Could not reconcile recipient.");
    } finally {
      setBusy("");
    }
  }

  async function submitReview() {
    if (!review || busy || reason.trim().length < 5) return;
    setBusy(review.id); setNotice("");
    try {
      const result = await reviewPayoutDestination(review.id, { action: review.action, reason: reason.trim() });
      setNotice(result.message || "Review saved.");
      setReview(null); setReason("");
      await load();
    } catch (err) { setNotice(err?.response?.data?.message || "Review could not be saved."); }
    finally { setBusy(""); }
  }

  const rows = data?.destinations || [];
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 };

  return (
    <section className="lm-admin-payout-review">
      <header className="lm-admin-payout-review__head">
        <div><span className="lm-admin-payout-review__eyebrow">SELLER FINANCE CONTROLS</span><h2>Payout destination review</h2><p>Review submitted payout details. Full account numbers are never displayed in this workspace.</p></div>
        <button type="button" onClick={load} disabled={loading}>↻ Refresh</button>
      </header>
      <div className="lm-admin-payout-review__toolbar">
        <label htmlFor="lm-admin-destination-status">Review status</label>
        <select id="lm-admin-destination-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="pending_verification">Awaiting review</option><option value="manual_review_approved">Approved manually</option><option value="verified">Paystack verified</option><option value="manual_review_rejected">Rejected on review</option><option value="rejected">Rejected destination</option>
        </select>
        <span>{pagination.total || 0} records</span>
      </div>
      {notice && <p className="lm-admin-payout-review__notice" role="status">{notice}</p>}{reconcileNotice && <p className="lm-admin-payout-review__notice" role="status">{reconcileNotice}</p>}
      {loading ? <p className="lm-admin-payout-review__empty">Loading payout destinations…</p> : error ? <div className="lm-admin-payout-review__error" role="alert">{error}<button onClick={load}>Try again</button></div> : rows.length === 0 ? <p className="lm-admin-payout-review__empty">No payout destinations in this review queue.</p> : (
        <div className="lm-admin-payout-review__list">
          {rows.map((row) => <article className="lm-admin-payout-review__row" key={row.id}>
            <div className="lm-admin-payout-review__identity"><strong>{row.seller?.name || "Seller account"}</strong><small>{row.seller?.email || "Seller details unavailable"}</small></div>
            <div className="lm-admin-payout-review__destination"><strong>{row.providerName}</strong><small>{row.method === "bank" ? "Bank account" : "Mobile Money"} · ending {row.accountLast4}</small></div>
            <div className="lm-admin-payout-review__meta"><span className={`lm-admin-payout-review__status is-${row.status}`}>{label(row.status)}</span><small>Submitted {formatDate(row.submittedAt)}</small>{row.reviewedAt && <small>Reviewed {formatDate(row.reviewedAt)}</small>}</div>
            {row.reviewReason && <p className="lm-admin-payout-review__reason">{row.reviewReason}</p>}{["creating", "needs_review"].includes(row.recipientRegistrationStatus) && <div className="lm-admin-payout-review__actions"><small className="lm-admin-payout-review__manual">Recipient registration: {label(row.recipientRegistrationStatus)}</small><button type="button" disabled={!!busy} onClick={() => reconcile(row)}>{busy === row.id ? "Checking Paystack…" : "Reconcile recipient"}</button></div>}
            {["pending_verification", "verified"].includes(row.status) && row.recipientRegistrationStatus === "created" && row.manualReviewStatus !== "approved" && <div className="lm-admin-payout-review__actions"><button type="button" className="is-reject" onClick={() => { setReview({ id: row.id, action: "reject", title: "Reject destination" }); setReason(""); }}>Reject</button><button type="button" className="is-approve" onClick={() => { setReview({ id: row.id, action: "approve", title: "Approve after verification" }); setReason(""); }}>Approve after verification</button></div>}
            {row.manualReviewStatus === "approved" && <small className="lm-admin-payout-review__manual">Manual review approved · Not Paystack-verified</small>}{row.verificationMethod === "paystack_bank_resolve" && <small className="lm-admin-payout-review__manual">Paystack bank account resolved and recipient registered</small>}
          </article>)}
        </div>
      )}
      <footer className="lm-admin-payout-review__pager"><span>Page {pagination.page || page} of {pagination.pages || 1}</span><div><button disabled={loading || page <= 1} onClick={() => setPage((v) => v - 1)}>Previous</button><button disabled={loading || page >= (pagination.pages || 1)} onClick={() => setPage((v) => v + 1)}>Next</button></div></footer>
      <p className="lm-admin-payout-review__disclaimer">An approval here records a manual administrative review only. It does not confirm account ownership, create a Paystack recipient or authorise an automated transfer. Verify the seller and destination through your approved operational process before approving.</p>
      {review && <div className="lm-admin-payout-review__backdrop" role="presentation"><section className="lm-admin-payout-review__dialog" role="dialog" aria-modal="true" aria-labelledby="lm-admin-review-dialog-title"><h3 id="lm-admin-review-dialog-title">{review.title}</h3><p>Record the reason for this decision. For approval, state how the seller and destination were checked.</p><label htmlFor="lm-admin-review-reason">Review reason</label><textarea id="lm-admin-review-reason" rows="4" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Describe the verification performed or why this destination is rejected."/><div><button type="button" disabled={!!busy} onClick={() => setReview(null)}>Cancel</button><button type="button" disabled={!!busy || reason.trim().length < 5} onClick={submitReview}>{busy ? "Saving…" : "Confirm decision"}</button></div></section></div>}
    </section>
  );
}
