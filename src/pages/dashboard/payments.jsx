import { useState } from "react";
import { Link } from "react-router-dom";
import useAdminFetch from "../../hooks/useAdminFetch";
import { getPaymentOversight, getSellerPayouts, queueSellerPayout, recordSellerPayoutPaid, initiateOrderRefund, getRefundBanks, retryOrderRefund, returnSellerPayoutToEligible, reconcileSellerTransfer, getPayoutReadiness, initiateSellerPayout, retrySellerTransfer } from "../../services/adminService";
import { PageHeader, EmptyState, RowSkeleton, ErrorState } from "../../components/dashboard/ui";
import { formatPrice } from "../../utils/productHelpers";
import { formatDate } from "../../utils/dateHelpers";
import "../../css/tokens.css";
import "../../css/shop.css";
import "../../css/dashboardUi.css";
import "../../css/adminOversight.css";
import "../../css/paymentOversight.css";

const money = (n) => formatPrice(Number(n) || 0);
const label = (s) => String(s || "unknown").replaceAll("_", " ").replace(/\b\w/g, (m) => m.toUpperCase());

function SummaryItem({ title, value, detail, tone = "" }) {
  return (
    <div className={`lm-pay-summary__item ${tone ? `is-${tone}` : ""}`}>
      <span>{title}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

function PayoutStage({ title, amount, count, detail, tone = "" }) {
  return (
    <div className={`lm-pay-stage ${tone ? `is-${tone}` : ""}`}>
      <span className="lm-pay-stage__dot" />
      <div className="lm-pay-stage__copy">
        <strong>{title}</strong>
        <small>{detail}</small>
      </div>
      <div className="lm-pay-stage__value">
        <strong>{money(amount)}</strong>
        <small>{count || 0} seller orders</small>
      </div>
    </div>
  );
}

export default function Payments() {
  const [status, setStatus] = useState("");
  const [refundStatus, setRefundStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [payoutStatus, setPayoutStatus] = useState("eligible");
  const [payoutPage, setPayoutPage] = useState(1);
  const [transferRefs, setTransferRefs] = useState({});
  const [payoutBusy, setPayoutBusy] = useState("");
  const [payoutMessage, setPayoutMessage] = useState("");
  const [refundOrder, setRefundOrder] = useState(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundNote, setRefundNote] = useState("");
  const [refundBusy, setRefundBusy] = useState("");
  const [refundMessage, setRefundMessage] = useState("");
  const [retryRefundItem, setRetryRefundItem] = useState(null);
  const [refundBanks, setRefundBanks] = useState([]);
  const [refundBankLoading, setRefundBankLoading] = useState(false);
  const [refundAccountNumber, setRefundAccountNumber] = useState("");
  const [refundBankId, setRefundBankId] = useState("");
  const [retryRefundBusy, setRetryRefundBusy] = useState(false);
  const { data, loading, error, reload } = useAdminFetch(
    () => getPaymentOversight({ status, refundStatus, search, page }),
    [status, refundStatus, search, page],
    { interval: 45000 }
  );
  const payoutData = useAdminFetch(() => getSellerPayouts({ status: payoutStatus, page: payoutPage }), [payoutStatus, payoutPage], { interval: 45000 });
  const readinessData = useAdminFetch(getPayoutReadiness, [], { interval: 45000 });
  const readiness = readinessData.data;
  const summary = data?.summary || {};
  const rows = data?.transactions || [];
  const payout = summary.payouts || {};
  const sellerBalance = ["eligible", "held", "queued", "paid"].reduce(
    (total, key) => total + Number(payout[key]?.amount || 0), 0
  );

  const handleQueuePayout = async (id) => { setPayoutBusy(id); setPayoutMessage(""); try { await queueSellerPayout(id); setPayoutMessage("Payout added to the settlement queue."); payoutData.reload(); reload(); } catch (err) { setPayoutMessage(err?.response?.data?.message || "Could not queue this payout."); } finally { setPayoutBusy(""); } };
  const handleMarkPaid = async (row) => { const transferReference = String(transferRefs[row._id] || "").trim(); if (transferReference.length < 4) { setPayoutMessage("Enter the actual bank or transfer reference first."); return; } setPayoutBusy(row._id); setPayoutMessage(""); try { await recordSellerPayoutPaid(row._id, { transferReference }); setPayoutMessage("External payout recorded."); payoutData.reload(); reload(); } catch (err) { setPayoutMessage(err?.response?.data?.message || "Could not record this payout."); } finally { setPayoutBusy(""); } };

  const handleInitiatePayout = async (row) => {
    if (!readiness?.canAttemptTransfers || payoutBusy) return;
    const mode = readiness.keyMode === "test" ? "TEST MODE — no real money will move." : "LIVE MODE — this sends real money.";
    const confirmed = window.confirm(`Send ${money(row.sellerAmount)} to ${row.seller.name} for ${row.orderNumber}?\\n\\n${mode}\\n\\nConfirm the seller, amount and payout destination before continuing.`);
    if (!confirmed) return;
    setPayoutBusy(row._id);
    setPayoutMessage("");
    try {
      const result = await initiateSellerPayout(row._id);
      setPayoutMessage(result.message || "Paystack transfer submitted. Check its status before taking another action.");
      payoutData.reload();
      reload();
      readinessData.reload();
    } catch (err) {
      setPayoutMessage(err?.response?.data?.message || "Could not initiate this payout.");
      payoutData.reload();
      readinessData.reload();
    } finally {
      setPayoutBusy("");
    }
  };

  const handleRetryTransfer = async (row) => {
    if (payoutBusy) return;
    const confirmed = window.confirm(`Paystack previously confirmed this transfer failed. Retry ${money(row.sellerAmount)} to ${row.seller.name} using the same transfer reference?`);
    if (!confirmed) return;
    setPayoutBusy(row._id);
    setPayoutMessage("");
    try {
      const result = await retrySellerTransfer(row._id);
      setPayoutMessage(result.message || "Transfer retry submitted.");
      payoutData.reload();
      reload();
    } catch (err) {
      setPayoutMessage(err?.response?.data?.message || "Could not retry this transfer.");
      payoutData.reload();
    } finally {
      setPayoutBusy("");
    }
  };

  const handleReconcileTransfer = async (row) => {
    if (payoutBusy) return;
    setPayoutBusy(row._id);
    setPayoutMessage("");
    try {
      const result = await reconcileSellerTransfer(row._id);
      setPayoutMessage(result.message || "Paystack transfer status refreshed.");
      payoutData.reload();
      reload();
    } catch (err) {
      setPayoutMessage(err?.response?.data?.message || "Could not reconcile this transfer.");
    } finally {
      setPayoutBusy("");
    }
  };

  const handleReturnPayout = async (row) => {
    const confirmed = window.confirm("Only continue if no bank or Mobile Money transfer has actually been sent. Return this payout to Eligible?");
    if (!confirmed) return;
    setPayoutBusy(row._id);
    setPayoutMessage("");
    try {
      await returnSellerPayoutToEligible(row._id);
      setPayoutMessage("Unsent payout returned to Eligible.");
      payoutData.reload();
      reload();
    } catch (err) {
      setPayoutMessage(err?.response?.data?.message || "Could not return this payout.");
    } finally {
      setPayoutBusy("");
    }
  };

  const handleRefund = async () => {
    if (!refundOrder || refundBusy) return;
    const amount = Number(refundAmount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > refundOrder.payment.refundableAmount) { setRefundMessage("Enter an amount within the remaining refundable balance."); return; }
    if (refundReason.trim().length < 3) { setRefundMessage("Please provide a reason for the refund."); return; }
    setRefundBusy(refundOrder._id); setRefundMessage("");
    try {
      await initiateOrderRefund(refundOrder._id, { amount, reason: refundReason.trim(), adminNote: refundNote.trim() });
      setRefundMessage("Refund request sent to Paystack. The status will update when Paystack confirms it.");
      setRefundOrder(null); setRefundAmount(""); setRefundReason(""); setRefundNote("");
      reload();
    } catch (err) { setRefundMessage(err?.response?.data?.message || "Could not submit the refund request."); }
    finally { setRefundBusy(""); }
  };

  const openRefundRetry = async (row, refund) => {
    setRetryRefundItem({ order: row, refund }); setRefundAccountNumber(""); setRefundBankId(""); setRefundMessage(""); setRefundBankLoading(true);
    try { const result = await getRefundBanks(); setRefundBanks(result.banks || []); }
    catch (err) { setRefundMessage(err?.response?.data?.message || "Could not load Ghana bank options."); }
    finally { setRefundBankLoading(false); }
  };

  const submitRefundRetry = async () => {
    if (!retryRefundItem || retryRefundBusy) return;
    setRetryRefundBusy(true); setRefundMessage("");
    try {
      await retryOrderRefund(retryRefundItem.order._id, retryRefundItem.refund.reference, { accountNumber: refundAccountNumber, bankId: refundBankId });
      setRefundMessage("Refund retry submitted to Paystack."); setRetryRefundItem(null); reload();
    } catch (err) { setRefundMessage(err?.response?.data?.message || "Could not retry this refund."); }
    finally { setRetryRefundBusy(false); }
  };

  const updateSearch = (value) => {
    setSearchInput(value);
    setSearch(value.trim());
    setPage(1);
  };

  return (
    <div className="lm-d lm-payments">
      <PageHeader
        title="Payments & settlements"
        subtitle="A clear view of money collected, seller balances and payment activity."
        actions={<button className="lm-btn lm-btn--ghost lm-btn--sm" onClick={reload}>Refresh data</button>}
      />

      <section className="lm-pay-readiness" aria-label="Paystack test readiness">
        <div className="lm-pay-section-head">
          <div>
            <span className="lm-pay-eyebrow">Pre-live checks</span>
            <h2>Paystack transfer readiness</h2>
            <p>Live status from LUMORA's backend configuration. This panel does not expose secret keys.</p>
          </div>
          <button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" onClick={readinessData.reload}>Refresh checks</button>
        </div>
        {readinessData.loading && !readiness && <p className="lm-pay-disclaimer">Checking payment configuration…</p>}
        {readinessData.error && !readiness && <p className="lm-pay-disclaimer">Readiness check unavailable. Try refreshing.</p>}
        {readiness && <>
          <div className="lm-pay-readiness__grid">
            <div><span>Paystack key mode</span><strong>{label(readiness.keyMode)}</strong></div>
            <div><span>Requested transfer mode</span><strong>{label(readiness.requestedMode)}</strong></div>
            <div><span>Approved seller recipients</span><strong>{readiness.approvedRecipients}</strong></div>
            <div><span>Eligible seller orders</span><strong>{readiness.eligibleSellerOrders}</strong></div>
            <div><span>Transfers processing</span><strong>{readiness.transfersProcessing}</strong></div>
            <div><span>Transfers needing review</span><strong>{readiness.transfersNeedingReview}</strong></div>
          </div>
          <div className="lm-pay-readiness__checks">
            <span className={readiness.sellerPayoutEncryptionConfigured ? "is-ok" : "is-warn"}>{readiness.sellerPayoutEncryptionConfigured ? "✓" : "!"} Seller payout secure storage {readiness.sellerPayoutEncryptionConfigured ? "configured" : "missing or invalid — check Render environment"}</span>
            <span className={readiness.modeMatches ? "is-ok" : "is-warn"}>{readiness.modeMatches ? "✓" : "!"} Paystack key and selected mode {readiness.modeMatches ? "match" : "do not match"}</span>
            <span className={readiness.businessRegistered ? "is-ok" : "is-warn"}>{readiness.businessRegistered ? "✓ Paystack business registration confirmed" : "! Paystack business registration not confirmed"}</span>
            <span className={readiness.emailConfigured ? "is-ok" : "is-warn"}>{readiness.emailConfigured ? "✓ Email provider configured" : "! Email provider not configured — in-app notifications still work"}</span>
            <span className={readiness.canAttemptTransfers ? "is-ok" : "is-warn"}>{readiness.canAttemptTransfers ? "✓ Transfers enabled in this mode" : "! Automated transfers are locked"}</span>
          </div>
          <p className="lm-pay-disclaimer">{readiness.note}</p>
        </>}
      </section>

      <section className="lm-pay-summary" aria-label="Payment overview">
        <SummaryItem title="Gross captured" value={money(summary.paid?.amount)} detail={`${summary.paid?.count || 0} successful orders`} tone="success" />
        <SummaryItem title="Awaiting payment" value={money(summary.pending?.amount)} detail={`${summary.pending?.count || 0} orders pending`} tone="warning" />
        <SummaryItem title="Refunds needing review" value={money(summary.refundReview?.amount)} detail={`${summary.refundReview?.count || 0} orders to review`} tone="danger" />
        <SummaryItem title="Failed payments" value={summary.failedCount || 0} detail="Not counted as captured" />
      </section>

      <section className="lm-pay-pipeline" aria-labelledby="lm-pay-pipeline-title">
        <div className="lm-pay-section-head">
          <div>
            <span className="lm-pay-eyebrow">Seller finance</span>
            <h2 id="lm-pay-pipeline-title">Payout pipeline</h2>
            <p>Track each seller balance from delivery confirmation to payout recording.</p>
          </div>
          <div className="lm-pay-pipeline-total">
            <span>Balances tracked</span>
            <strong>{money(sellerBalance)}</strong>
          </div>
        </div>

        <div className="lm-pay-flowline" aria-label="Payout stages">
          <span>Buyer payment</span><i /><span>Receipt confirmed</span><i /><span>Seller eligible</span><i /><span>Payout recorded</span>
        </div>

        <div className="lm-pay-stage-list">
          <PayoutStage title="Held" amount={payout.held?.amount} count={payout.held?.count} detail="Waiting for the receipt rule" tone="warning" />
          <PayoutStage title="Eligible" amount={payout.eligible?.amount} count={payout.eligible?.count} detail="Receipt rule met; transfer not sent" tone="success" />
          <PayoutStage title="Queued" amount={payout.queued?.amount} count={payout.queued?.count} detail="Recorded as queued for payout" />
          <PayoutStage title="Paid" amount={payout.paid?.amount} count={payout.paid?.count} detail="Payout status recorded" />
        </div>
        <p className="lm-pay-disclaimer">
          <strong>Important:</strong> This is an internal tracking view. LUMORA does not yet send seller transfers automatically, and these balances do not mean Paystack is holding funds in escrow.
        </p>
      </section>

      <section className="lm-pay-activity lm-pay-settlements">
        <div className="lm-pay-activity__head"><div><span className="lm-pay-eyebrow">Seller settlement</span><h2>Settlement queue</h2><p>Review each seller\'s 85% payable amount. Record payment only after the external transfer is complete.</p></div>
        <label><span>Settlement stage</span><select className="lm-select" value={payoutStatus} onChange={(e) => { setPayoutStatus(e.target.value); setPayoutPage(1); }}><option value="eligible">Eligible</option><option value="queued">Queued</option><option value="held">Held</option><option value="paid">Paid</option><option value="test_completed">Test completed</option></select></label></div>
        {payoutMessage && <p role="status" className="lm-pay-disclaimer">{payoutMessage}</p>}
        {payoutData.loading && !payoutData.data && <RowSkeleton rows={3} height={68} />}{payoutData.error && !payoutData.data && <ErrorState onRetry={payoutData.reload} text="We couldn\'t load seller settlements." />}
        {payoutData.data?.payouts?.length > 0 && <div className="lm-ao-tablewrap"><table className="lm-ao-table"><thead><tr><th>Seller / order</th><th>Product subtotal</th><th>LUMORA fee</th><th>Refunded from seller</th><th>Net seller amount</th><th>Payment / delivery</th><th>Action</th></tr></thead><tbody>
        {payoutData.data.payouts.map((row) => <tr key={row._id}><td><strong>{row.seller.name}</strong><span className="lm-ao-sub">{row.store} · {row.orderNumber}</span></td><td>{money(row.subtotal)}{Number(row.refundedSubtotal || 0) > 0 && <span className="lm-ao-sub">Refunded product value: {money(row.refundedSubtotal)}</span>}</td>
        <td>{money(row.platformFee)}{Number(row.refundedPlatformFee || 0) > 0 && <span className="lm-ao-sub">Fee reversed: {money(row.refundedPlatformFee)}</span>}</td>
        <td>{money(row.refundedSellerAmount || 0)}</td>
        <td><strong>{money(row.sellerAmount)}</strong></td>
        <td><span className="lm-ao-sub">{label(row.paymentStatus)} · {label(row.orderStatus)}</span>{row.hasOpenDispute && <span className="lm-ao-sub">Open dispute — blocked</span>}{row.paidAt && <span className="lm-ao-sub">Paid {formatDate(row.paidAt)}</span>}</td>
        <td>{payoutStatus === "eligible" ? row.transferStatus === "failed" ? <button className="lm-btn lm-btn--primary lm-btn--sm" disabled={!!payoutBusy || !readiness?.canAttemptTransfers || row.hasOpenDispute} onClick={() => handleRetryTransfer(row)}>{payoutBusy === row._id ? "Checking…" : "Retry failed transfer"}</button> : readiness?.canAttemptTransfers && row.transferStatus === "not_started" ? <button className="lm-btn lm-btn--primary lm-btn--sm" disabled={!!payoutBusy || row.hasOpenDispute || row.paymentStatus !== "paid"} onClick={() => handleInitiatePayout(row)}>{payoutBusy === row._id ? "Submitting…" : "Send with Paystack"}</button> : row.transferStatus === "needs_review" || row.transferStatus === "processing" || row.transferStatus === "initiating" || row.transferStatus === "awaiting_approval" ? <div className="lm-pay-settle-action"><strong>{label(row.transferStatus)}</strong><button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" disabled={!!payoutBusy} onClick={() => handleReconcileTransfer(row)}>{payoutBusy === row._id ? "Checking…" : "Reconcile"}</button></div> : <button className="lm-btn lm-btn--primary lm-btn--sm" disabled={!!payoutBusy || row.hasOpenDispute || row.paymentStatus !== "paid"} onClick={() => handleQueuePayout(row._id)}>{payoutBusy === row._id ? "Working…" : "Queue for manual payment"}</button> : payoutStatus === "queued" ? row.transferReference ? <div className="lm-pay-settle-action"><div><strong>{label(row.transferStatus || "initiating")}</strong><small className="lm-ao-sub">{row.transferReference}</small>{row.transferFailureReason && <small className="lm-ao-sub">{row.transferFailureReason}</small>}</div>{["initiating", "processing", "awaiting_approval", "needs_review"].includes(row.transferStatus) && <button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" disabled={!!payoutBusy} onClick={() => handleReconcileTransfer(row)}>{payoutBusy === row._id ? "Checking…" : "Reconcile"}</button>}</div> : <div className="lm-pay-settle-action"><input className="lm-input" value={transferRefs[row._id] || ""} onChange={(e) => setTransferRefs((v) => ({ ...v, [row._id]: e.target.value }))} placeholder="Actual transfer reference" aria-label="Actual transfer reference" /><button className="lm-btn lm-btn--primary lm-btn--sm" disabled={!!payoutBusy || row.hasOpenDispute} onClick={() => handleMarkPaid(row)}>{payoutBusy === row._id ? "Saving…" : "Record paid"}</button><button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" disabled={!!payoutBusy} onClick={() => handleReturnPayout(row)}>Return to eligible</button></div> : <div><strong>{label(row.transferStatus || "not_started")}</strong>{row.transferReference && <small className="lm-ao-sub">{row.transferReference}</small>}</div>}</td></tr>)}</tbody></table></div>}
        {!payoutData.loading && payoutData.data?.payouts?.length === 0 && <EmptyState title="No seller payouts here" text="There are no seller orders at this settlement stage." />}
        {payoutData.data?.pages > 1 && <div className="lm-pay-controls" aria-label="Settlement pages"><button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" disabled={payoutPage <= 1} onClick={() => setPayoutPage((p) => Math.max(1, p - 1))}>Previous</button><span>Page {payoutData.data.page} of {payoutData.data.pages}</span><button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" disabled={payoutPage >= payoutData.data.pages} onClick={() => setPayoutPage((p) => Math.min(payoutData.data.pages, p + 1))}>Next</button></div>}
        <p className="lm-pay-disclaimer">Transfer status is separate from seller eligibility. A Paystack transfer is marked Paid only after Paystack confirms success; uncertain transfers must be reconciled before any retry.</p></section>
      <section className="lm-pay-activity">
        <div className="lm-pay-activity__head">
          <div>
            <span className="lm-pay-eyebrow">Payment activity</span>
            <h2>Transactions</h2>
            <p>Search and review buyer payments and refund states.</p>
          </div>
          <span className="lm-pay-record-count">{data?.total || 0} records</span>
        </div>

        <div className="lm-pay-controls">
          <input className="lm-input" type="search" value={searchInput} onChange={(e) => updateSearch(e.target.value)} placeholder="Search order number or Paystack reference" aria-label="Search payments" />
          <label>
            <span>Payment status</span>
            <select className="lm-select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All payments</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
              <option value="refunded">Refunded</option>
            </select>
          </label>
          <label>
            <span>Refund status</span>
            <select className="lm-select" value={refundStatus} onChange={(e) => { setRefundStatus(e.target.value); setPage(1); }}>
              <option value="">All refunds</option>
              <option value="pending_review">Needs review</option>
              <option value="processing">Processing</option>
              <option value="needs_attention">Needs attention</option>
              <option value="partially_refunded">Partially refunded</option>
              <option value="refunded">Refunded</option>
              <option value="failed">Failed</option>
            </select>
          </label>
          {(status || refundStatus || search) && <button className="lm-btn lm-btn--ghost lm-btn--sm" onClick={() => { setStatus(""); setRefundStatus(""); updateSearch(""); }}>Clear filters</button>}
        </div>

        {loading && !data && <RowSkeleton rows={4} height={78} />}
        {!loading && error && !data && <ErrorState onRetry={reload} text="We couldn't load payment records." />}
        {!loading && data && rows.length === 0 && <EmptyState title="No payment records" text="Try another status or search term." />}

        {rows.length > 0 && (
          <div className="lm-ao-tablewrap">
            <table className="lm-ao-table lm-pay-table">
              <thead><tr><th>Order / buyer</th><th>Amount</th><th>Payment</th><th>Refund</th><th>Method</th><th>Reference</th><th>Date</th><th>Action</th></tr></thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row._id}>
                    <td><strong>{row.orderNumber}</strong><span className="lm-ao-sub">{row.buyer?.name || "Buyer"} · {row.buyer?.email || "No email"}</span>
                      {(row.sellerBreakdown || []).map((seller, index) => <span className="lm-ao-sub lm-pay-seller-breakdown" key={index}>{seller.store}: {money(seller.subtotal)} · Fee {money(seller.platformFee)} · Seller net {money(seller.sellerNetAfterRefunds ?? seller.sellerAmount)}{Number(seller.refundedSellerAmount || 0) > 0 ? ` · Seller refund ${money(seller.refundedSellerAmount)}` : ""}</span>)}
                    </td>
                    <td><strong>{money(row.grandTotal)}</strong></td>
                    <td><span className={`lm-ao-badge lm-pay-state--${row.payment.status}`}>{label(row.payment.status)}</span></td>
                    <td><span className={`lm-ao-badge lm-pay-state--${row.payment.refundStatus}`}>{label(row.payment.refundStatus)}</span>
                      {Number(row.payment.refundedAmount || 0) > 0 && <span className="lm-ao-sub">Refunded {money(row.payment.refundedAmount)}</span>}
                      {(row.payment.refunds || []).map((refund) => (
                        <span className="lm-ao-sub" key={refund.reference}>
                          {money(refund.amount)} · {label(refund.status)}{refund.reference ? ` · ${refund.reference}` : ""}
                          {(refund.sellerAllocations || []).map((allocation, index) => (
                            <small key={index} className="lm-pay-refund-allocation">
                              {allocation.storeName}: {money(allocation.amount)} total
                              (seller {money(allocation.sellerAmount)}, LUMORA fee {money(allocation.platformFee)})
                            </small>
                          ))}
                          {Number(refund.deliveryAmount || 0) > 0 && <small className="lm-pay-refund-allocation">Delivery: {money(refund.deliveryAmount)}</small>}
                          {refund.status === "needs_attention" && refund.paystackRefundId && <button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" onClick={() => openRefundRetry(row, refund)}>Retry with bank details</button>}
                        </span>
                      ))}
                    </td>
                    <td>{label(row.payment.method || row.payment.channel || "—")}</td>
                    <td className="lm-pay-ref">{row.payment.reference || "—"}</td>
                    <td>{row.payment.paidAt ? formatDate(row.payment.paidAt) : formatDate(row.createdAt)}</td>
                    <td><div className="lm-pay-row-actions"><Link className="lm-btn lm-btn--ghost lm-btn--sm" to={`/dashboard/payments/${row._id}`}>View details</Link>{row.payment.status === "paid" && row.payment.refundableAmount > 0 && <button className="lm-btn lm-btn--ghost lm-btn--sm" onClick={() => { setRefundOrder(row); setRefundAmount(String(row.payment.refundableAmount)); setRefundReason(""); setRefundNote(""); setRefundMessage(""); }}>Refund</button>}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {refundMessage && <p className="lm-pay-disclaimer" role="status">{refundMessage}</p>}
        {data?.pages > 1 && (
          <div className="lm-ao-pager">
            <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <span>Page {page} of {data.pages}</span>
            <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        )}
      </section>
      {retryRefundItem && <div className="lm-refund-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !retryRefundBusy) setRetryRefundItem(null); }}>
        <section className="lm-refund-dialog" role="dialog" aria-modal="true" aria-labelledby="lm-refund-retry-title">
          <div className="lm-refund-dialog__head"><div><span className="lm-pay-eyebrow">Paystack refund retry</span><h2 id="lm-refund-retry-title">Bank details required</h2><p>{retryRefundItem.order.orderNumber} · {money(retryRefundItem.refund.amount)}</p></div><button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" disabled={retryRefundBusy} onClick={() => setRetryRefundItem(null)}>Close</button></div>
          <div className="lm-refund-dialog__body">
            <p className="lm-pay-disclaimer">Paystack needs the customer's bank account details to retry this refund. Use details supplied and verified by the buyer; do not guess or reuse seller payout details.</p>
            <label>Bank<select className="lm-input" value={refundBankId} onChange={(e) => setRefundBankId(e.target.value)} disabled={refundBankLoading}><option value="">{refundBankLoading ? "Loading banks…" : "Choose a bank"}</option>{refundBanks.map((bank) => <option key={bank.id} value={bank.id}>{bank.name}</option>)}</select></label>
            <label>Customer bank account number<input className="lm-input" inputMode="numeric" autoComplete="off" value={refundAccountNumber} onChange={(e) => setRefundAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 20))} placeholder="Enter account number" /></label>
            {refundMessage && <p role="alert" className="lm-refund-error">{refundMessage}</p>}
          </div>
          <div className="lm-refund-dialog__actions"><button className="lm-btn lm-btn--ghost" disabled={retryRefundBusy} onClick={() => setRetryRefundItem(null)}>Cancel</button><button className="lm-btn lm-btn--primary" disabled={retryRefundBusy || refundBankLoading || !refundBankId || refundAccountNumber.length < 6} onClick={submitRefundRetry}>{retryRefundBusy ? "Submitting…" : "Retry refund"}</button></div>
        </section>
      </div>}
      {refundOrder && <div className="lm-refund-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !refundBusy) setRefundOrder(null); }}>
        <section className="lm-refund-dialog" role="dialog" aria-modal="true" aria-labelledby="lm-refund-title">
          <div className="lm-refund-dialog__head"><div><span className="lm-pay-eyebrow">Paystack refund</span><h2 id="lm-refund-title">Refund {refundOrder.orderNumber}</h2><p>Refund the buyer from the original Paystack transaction.</p></div><button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" disabled={!!refundBusy} onClick={() => setRefundOrder(null)}>Close</button></div>
          <div className="lm-refund-dialog__body">
            <div className="lm-refund-balance"><span>Remaining refundable balance</span><strong>{money(refundOrder.payment.refundableAmount)}</strong></div>
            <label>Refund amount (GHS)<input className="lm-input" type="number" min="0.01" max={refundOrder.payment.refundableAmount} step="0.01" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} /></label>
            <label>Reason for buyer<textarea className="lm-input" rows="3" maxLength="300" value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Explain why this refund is being issued." /></label>
            <label>Internal admin note (optional)<textarea className="lm-input" rows="2" maxLength="500" value={refundNote} onChange={(e) => setRefundNote(e.target.value)} placeholder="Internal reference or context." /></label>
            <p className="lm-pay-disclaimer">This sends a real refund request to Paystack. The order is not marked refunded until Paystack confirms processing. Seller payouts for this order remain blocked during refund review.</p>
            {refundMessage && <p role="alert" className="lm-refund-error">{refundMessage}</p>}
          </div>
          <div className="lm-refund-dialog__actions"><button className="lm-btn lm-btn--ghost" disabled={!!refundBusy} onClick={() => setRefundOrder(null)}>Cancel</button><button className="lm-btn lm-btn--primary" disabled={!!refundBusy || !refundAmount || Number(refundAmount) <= 0 || refundReason.trim().length < 3} onClick={handleRefund}>{refundBusy ? "Submitting…" : "Send refund to Paystack"}</button></div>
        </section>
      </div>}
    </div>
  );
}
