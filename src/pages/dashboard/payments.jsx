import { useState } from "react";
import { Link } from "react-router-dom";
import useAdminFetch from "../../hooks/useAdminFetch";
import { getPaymentOversight, getSellerPayouts, getPayoutReadiness, recordSellerPayoutPaid, recordManualRefundPaid, initiateOrderRefund, getRefundBanks, retryOrderRefund, reconcileOrderRefund, initiateSellerPayout, retrySellerPayout, reconcileSellerPayout, finalizeSellerPayout } from "../../services/adminService";
import { PageHeader, EmptyState, RowSkeleton, ErrorState } from "../../components/dashboard/ui";
import { formatPrice } from "../../utils/productHelpers";
import { formatDate } from "../../utils/dateHelpers";
import "../../css/tokens.css";
import "../../css/shop.css";
import "../../css/dashboardUi.css";
import "../../css/adminOversight.css";
import "../../css/paymentOversight.css";

// Payment actions announce submission, reconciliation, approval and terminal status.

const money = (n) => formatPrice(Number(n) || 0);
const label = (s) => String(s || "unknown").replaceAll("_", " ").replace(/\b\w/g, (m) => m.toUpperCase());

function SummaryItem({ title, value, detail, tone = "" }) {
  const symbols = { "Gross captured": "↗", "Awaiting payment": "◷", "Refunds needing review": "↩", "Failed payments": "!" };
  return (
    <div className={`lm-pay-summary__item ${tone ? `is-${tone}` : ""}`}>
      <span className="lm-pay-summary__icon" aria-hidden="true">{symbols[title] || "•"}</span>
      <div className="lm-pay-summary__copy"><span>{title}</span><strong>{value}</strong><small>{detail}</small></div>
    </div>
  );
}


export default function Payments() {
  const [status, setStatus] = useState("");
  const [refundStatus, setRefundStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [payoutStatus, setPayoutStatus] = useState("");
  const [payoutPage, setPayoutPage] = useState(1);
  const [payoutBusy, setPayoutBusy] = useState("");
  const [transferOtps, setTransferOtps] = useState({});
  const [manualPayoutReferences, setManualPayoutReferences] = useState({});
  const [manualRefundReferences, setManualRefundReferences] = useState({});
  const [payoutMessage, setPayoutMessage] = useState("");
  const [refundOrder, setRefundOrder] = useState(null);
  const [refundSubOrder, setRefundSubOrder] = useState(null);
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
  const payoutReadiness = useAdminFetch(() => getPayoutReadiness(), [], { interval: 45000 });
  const summary = data?.summary || {};
  const rows = data?.transactions || [];

  const handleSellerPayout = async (row) => {
    if (payoutBusy) return;
    const retry = row.transferStatus === "failed";
    const reconcile = ["initiating", "processing", "needs_review", "awaiting_approval"].includes(row.transferStatus);
    if (!reconcile && !window.confirm(`Send ${money(row.sellerAmount)} to ${row.seller.name} at ${row.payoutDestination?.providerName} ${row.payoutDestination?.maskedAccountNumber}? LUMORA will confirm the Paystack result before marking it paid.`)) return;
    setPayoutBusy(row._id); setPayoutMessage(reconcile ? "Checking the existing Paystack transfer… please wait." : retry ? "Verifying the previous failed transfer before retrying… please wait." : "Payout request started. Sending the seller transfer request to Paystack…");
    try {
      const result = reconcile ? await reconcileSellerPayout(row._id) : retry ? await retrySellerPayout(row._id) : await initiateSellerPayout(row._id);
      const status = result.payout?.payoutTransferStatus || result.payout?.status || result.payout?.payoutStatus || "processing";
      setPayoutMessage(result.message || `Seller payout status: ${label(status)}.`);
      payoutData.reload(); reload();
    } catch (err) {
      setPayoutMessage(err?.response?.data?.message || "Could not complete this seller payout.");
      payoutData.reload();
    } finally { setPayoutBusy(""); }
  };
  const handleRecordManualPayout = async (row) => {
    const transferReference = String(manualPayoutReferences[row._id] || "").trim();
    if (transferReference.length < 4) { setPayoutMessage("Enter the MoMo or bank transaction reference after sending the payment."); return; }
    if (payoutBusy) return;
    if (!window.confirm(`Confirm that you have already sent ${money(row.sellerAmount)} to ${row.seller.name} using your MoMo or bank app. This records the external payment; it does not send money.`)) return;
    setPayoutBusy(row._id); setPayoutMessage("Recording the manual seller payment…");
    try {
      await recordSellerPayoutPaid(row._id, { transferReference, note: "Manual Starter-mode MoMo/bank payout recorded by admin." });
      setManualPayoutReferences((value) => ({ ...value, [row._id]: "" }));
      setPayoutMessage("Manual seller payout recorded. The seller has been notified.");
      payoutData.reload(); reload();
    } catch (err) { setPayoutMessage(err?.response?.data?.message || "Could not record this manual seller payout."); }
    finally { setPayoutBusy(""); }
  };

  const handleFinalizeSellerPayout = async (row) => {
    const otp = String(transferOtps[row._id] || "").trim();
    if (!/^\d{6}$/.test(otp)) { setPayoutMessage("Enter the six-digit Paystack approval code."); return; }
    if (payoutBusy) return;
    setPayoutBusy(row._id); setPayoutMessage("Submitting the Paystack approval code… checking the transfer result.");
    try {
      const result = await finalizeSellerPayout(row._id, otp);
      setPayoutMessage(result.message || "Paystack approval submitted. Refresh the payout status for confirmation.");
      setTransferOtps((value) => ({ ...value, [row._id]: "" }));
      payoutData.reload(); reload();
    } catch (err) { setPayoutMessage(err?.response?.data?.message || "Could not finalize this Paystack transfer."); }
    finally { setPayoutBusy(""); }
  };

  const handleReconcileRefund = async (row, refund) => {
    if (refundBusy) return;
    setRefundBusy(refund.reference); setRefundMessage("Checking this refund against Paystack…");
    try {
      const result = await reconcileOrderRefund(row._id, refund.reference);
      setRefundMessage("Refund synchronized with Paystack: " + label(result.refund?.status || "updated") + ".");
      reload(); payoutData.reload();
    } catch (err) {
      setRefundMessage(err?.response?.data?.message || "Could not reconcile this refund with Paystack.");
    } finally { setRefundBusy(""); }
  };
  const handleRefund = async () => {
    if (!refundOrder || refundBusy) return;
    const amount = Number(refundAmount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > Number(refundSubOrder?.refundableAmount || 0)) { setRefundMessage("Enter an amount within this seller order remaining refundable balance."); return; }
    if (refundReason.trim().length < 3) { setRefundMessage("Please provide a reason for the refund."); return; }
    setRefundBusy(refundOrder._id); setRefundMessage("Refund request started. Submitting the seller-specific refund to Paystack…");
    try {
      await initiateOrderRefund(refundOrder._id, { subOrderId: refundSubOrder?.subOrderId, amount, reason: refundReason.trim(), adminNote: refundNote.trim() });
      setRefundMessage("Refund request sent to Paystack. The status will update when Paystack confirms it.");
      setRefundOrder(null); setRefundSubOrder(null); setRefundAmount(""); setRefundReason(""); setRefundNote("");
      reload();
    } catch (err) { setRefundMessage(err?.response?.data?.message || "Could not submit the refund request."); }
    finally { setRefundBusy(""); }
  };

  const openRefundRetry = async (row, refund) => {
    setRetryRefundItem({ order: row, refund }); setRefundAccountNumber(""); setRefundBankId(""); setRefundMessage("Loading Paystack bank options…"); setRefundBankLoading(true);
    try { const result = await getRefundBanks(); setRefundBanks(result.banks || []); }
    catch (err) { setRefundMessage(err?.response?.data?.message || "Could not load Ghana bank options."); }
    finally { setRefundBankLoading(false); }
  };

  const submitRefundRetry = async () => {
    if (!retryRefundItem || retryRefundBusy) return;
    setRetryRefundBusy(true); setRefundMessage("Refund retry started. Submitting the retry details to Paystack…");
    try {
      await retryOrderRefund(retryRefundItem.order._id, retryRefundItem.refund.reference, { accountNumber: refundAccountNumber, bankId: refundBankId });
      setRefundMessage("Refund retry submitted to Paystack."); setRetryRefundItem(null); reload();
    } catch (err) { setRefundMessage(err?.response?.data?.message || "Could not retry this refund."); }
    finally { setRetryRefundBusy(false); }
  };

  const handleRecordManualRefund = async (row, refund) => {
    const manualReference = String(manualRefundReferences[refund.reference] || "").trim();
    if (manualReference.length < 4) { setRefundMessage("Enter the MoMo or bank reference after refunding the buyer."); return; }
    if (refundBusy) return;
    if (!window.confirm(`Confirm that you have already refunded ${money(refund.amount)} to the buyer outside Paystack. This records the external refund; it does not send money.`)) return;
    setRefundBusy(refund.reference); setRefundMessage("Recording the external buyer refund…");
    try {
      await recordManualRefundPaid(row._id, refund.reference, { manualReference, note: "Manual Starter-mode refund sent from external MoMo/bank wallet." });
      setManualRefundReferences((value) => ({ ...value, [refund.reference]: "" }));
      setRefundMessage("Manual refund recorded and applied to the order ledger.");
      reload();
    } catch (err) { setRefundMessage(err?.response?.data?.message || "Could not record the manual refund."); }
    finally { setRefundBusy(""); }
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

      <section className="lm-pay-summary" aria-label="Payment overview">
        <SummaryItem title="Gross captured" value={money(summary.paid?.amount)} detail={`${summary.paid?.count || 0} successful orders`} tone="success" />
        <SummaryItem title="Awaiting payment" value={money(summary.pending?.amount)} detail={`${summary.pending?.count || 0} orders pending`} tone="warning" />
        <SummaryItem title="Refunds needing review" value={money(summary.refundReview?.amount)} detail={`${summary.refundReview?.count || 0} orders to review`} tone="danger" />
        <SummaryItem title="Failed payments" value={summary.failedCount || 0} detail="Not counted as captured" />
      </section>

      <section className="lm-pay-activity lm-pay-settlements">
        <div className="lm-pay-activity__head"><div><span className="lm-pay-eyebrow">SETTLEMENT OPERATIONS</span><h2>Seller payouts</h2><p>Review eligibility, destination details and transfer confirmation before releasing seller funds.</p></div>
          <label><span>Status</span><select className="lm-select" value={payoutStatus} onChange={e => { setPayoutStatus(e.target.value); setPayoutPage(1); }}><option value="">All payouts</option><option value="eligible">Ready to pay</option><option value="queued">Awaiting record</option><option value="held">On hold</option><option value="cancelled">Cancelled / refunded</option><option value="paid">Paid</option></select></label>
        </div>
        {payoutMessage && <p role="status" className="lm-pay-disclaimer">{payoutMessage}</p>}
        {payoutData.loading && !payoutData.data && <RowSkeleton rows={3} height={68} />}{payoutData.error && !payoutData.data && <ErrorState onRetry={payoutData.reload} text="We couldn’t load seller payouts." /> }
        {payoutData.data?.payouts?.length > 0 && <div className="lm-ao-tablewrap"><table className="lm-ao-table"><thead><tr><th>Seller / order</th><th>Pay to</th><th>Seller earns</th><th>Order status</th><th>Action</th></tr></thead><tbody>
          {payoutData.data.payouts.map(row => <tr key={row._id}>
            <td><strong>{row.seller.name}</strong><span className="lm-ao-sub">{row.store} · {row.orderNumber}</span><span className="lm-ao-sub">{row.seller.email}</span></td>
            <td>{row.payoutDestination?.confirmed ? <><strong>{row.payoutDestination.accountName}</strong><span className="lm-ao-sub">{row.payoutDestination.providerName} · {row.payoutDestination.method === "bank" ? "Bank" : "Mobile Money"}</span><strong>{row.payoutDestination.maskedAccountNumber}</strong></> : <span className="lm-ao-sub">Seller has not confirmed payout details</span>}</td>
            <td><strong>{money(row.sellerAmount)}</strong>{Number(row.refundedSellerAmount || 0) > 0 && <span className="lm-ao-sub">Refund deductions: {money(row.refundedSellerAmount)}</span>}</td>
            <td><span className="lm-ao-sub">{label(row.paymentStatus)} · {label(row.orderStatus)}</span>{row.hasOpenDispute && <span className="lm-ao-sub">Open dispute — on hold</span>}{row.paidAt && <span className="lm-ao-sub">Paid {formatDate(row.paidAt)}</span>}</td>
            <td>{row.payoutStatus === "paid" || row.payoutStatus === "test_completed" ? <strong>{label(row.payoutStatus)}</strong> : row.transferStatus === "awaiting_approval" ? <div className="lm-pay-settle-action"><input className="lm-input" inputMode="numeric" maxLength={6} value={transferOtps[row._id] || ""} onChange={(e) => setTransferOtps((value) => ({ ...value, [row._id]: e.target.value.replace(/[^0-9]/g, "").slice(0, 6) }))} placeholder="6-digit Paystack code" aria-label="Paystack transfer approval code" /><button className="lm-btn lm-btn--primary lm-btn--sm" disabled={!!payoutBusy || (transferOtps[row._id] || "").length !== 6} onClick={() => handleFinalizeSellerPayout(row)}>{payoutBusy === row._id ? "Confirming..." : "Confirm transfer"}</button></div> : ["initiating", "processing", "needs_review"].includes(row.transferStatus) ? <div className="lm-pay-settle-action"><span className="lm-ao-sub">{label(row.transferStatus)}</span><button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={!!payoutBusy} onClick={() => handleSellerPayout(row)}>{payoutBusy === row._id ? "Checking..." : "Refresh status"}</button></div> : row.payoutStatus === "eligible" && row.payoutDestination?.confirmed && !row.hasOpenDispute && payoutReadiness.data?.payoutMode === "STARTER_PIN" ? <div className="lm-pay-settle-action"><input className="lm-input" value={manualPayoutReferences[row._id] || ""} onChange={(e) => setManualPayoutReferences((value) => ({ ...value, [row._id]: e.target.value.slice(0, 120) }))} placeholder="MoMo / bank transaction reference" aria-label="Manual seller payout reference" /><button className="lm-btn lm-btn--primary lm-btn--sm" disabled={!!payoutBusy || (manualPayoutReferences[row._id] || "").trim().length < 4} onClick={() => handleRecordManualPayout(row)}>{payoutBusy === row._id ? "Recording..." : "Record paid"}</button></div> : row.payoutStatus === "eligible" && row.payoutDestination?.confirmed && !row.hasOpenDispute && payoutReadiness.data?.payoutMode === "REGISTERED_AUTO" ? <span className="lm-pay-status">Auto payout: {row.transferStatus === "success" ? "Paid" : row.transferStatus === "awaiting_approval" ? "Paystack approval required" : row.transferStatus === "failed" ? "Automatic retry queued" : "Queued"}</span> : <span className="lm-ao-sub">{row.hasOpenDispute ? "Dispute - on hold" : row.sellerRefundStatus && row.sellerRefundStatus !== "none" ? "Refund: " + label(row.sellerRefundStatus) + " · " + money(row.sellerRefundAmount) : row.transferFailureReason || label(row.payoutStatus)}</span>}</td>
          </tr>)}
        </tbody></table></div>}
        {!payoutData.loading && payoutData.data?.payouts?.length === 0 && <EmptyState title="No payouts here" text="There are no seller payouts at this stage." /> }
        {payoutData.data?.pages > 1 && <div className="lm-pay-controls"><button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" disabled={payoutPage <= 1} onClick={() => setPayoutPage(p => Math.max(1,p-1))}>Previous</button><span>Page {payoutData.data.page} of {payoutData.data.pages}</span><button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" disabled={payoutPage >= payoutData.data.pages} onClick={() => setPayoutPage(p => Math.min(payoutData.data.pages,p+1))}>Next</button></div>}
        <p className="lm-pay-disclaimer">Only confirmed buyer receipts with no open dispute or pending seller refund can be paid. In STARTER_PIN mode, send the payout from your MoMo/bank app first, then record its reference here. In REGISTERED_AUTO mode, LUMORA sends and verifies the Paystack balance transfer.</p>
      </section>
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
                      {(row.sellerBreakdown || []).map((seller) => <span className="lm-ao-sub lm-pay-seller-breakdown" key={seller.subOrderId}>
{seller.store}: Gross {money(seller.subtotal)} · Fee {money(seller.platformFee)} · Seller net {money(seller.sellerNetAfterRefunds ?? seller.sellerAmount)}
{Number(seller.refundedSubtotal || 0) > 0 ? " · Refunded " + money(seller.refundedSubtotal) : ""}
{seller.cancelledByRole ? " · Cancelled by " + (seller.cancelledBy?.name || seller.cancelledByRole) + (seller.cancelledBy?.email ? " (" + seller.cancelledBy.email + ")" : "") + (seller.cancellationReason ? " · Reason: " + seller.cancellationReason : "") : ""}
{seller.payoutStatus === "cancelled" ? " · Payout closed — refund completed" : ""}
{Number(seller.reservedRefundAmount || 0) > 0 ? " · Pending " + money(seller.reservedRefundAmount) : ""}
{seller.orderStatus === "cancelled" && Number(seller.refundableAmount || 0) > 0 && <button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" onClick={() => { setRefundOrder(row); setRefundSubOrder(seller); setRefundAmount(Number(seller.refundableAmount).toFixed(2)); setRefundReason("Seller order cancelled"); setRefundNote(""); setRefundMessage(""); }}>Refund this seller ({money(seller.refundableAmount)})</button>}
</span>)}</td>
                    <td><strong>{money(row.grandTotal)}</strong></td>
                    <td><span className={`lm-ao-badge lm-pay-state--${row.payment.status}`}>{label(row.payment.status)}</span></td>
                    <td><span className={`lm-ao-badge lm-pay-state--${row.payment.refundStatus}`}>{label(row.payment.refundStatus)}</span>
                      {Number(row.payment.refundedAmount || 0) > 0 && <span className="lm-ao-sub">Refunded {money(row.payment.refundedAmount)}</span>}
                      {(row.payment.refunds || []).map((refund) => (
                        <span className="lm-ao-sub" key={refund.reference}>
                          {money(refund.amount)} · {label(refund.status)}{refund.provider === "manual" ? " · Manual refund" : ""}{refund.reference ? ` · ${refund.reference}` : ""}{refund.manualReference ? ` · External ref ${refund.manualReference}` : ""}
                          {(refund.sellerAllocations || []).map((allocation, index) => (
                            <small key={index} className="lm-pay-refund-allocation">
                              {allocation.storeName}: {money(allocation.amount)} total
                              (seller {money(allocation.sellerAmount)}, LUMORA fee {money(allocation.platformFee)})
                            </small>
                          ))}
                          {Number(refund.deliveryAmount || 0) > 0 && <small className="lm-pay-refund-allocation">Delivery: {money(refund.deliveryAmount)}</small>}{Number(refund.processingFeeAmount || 0) > 0 && <small className="lm-pay-refund-allocation">Processing fee refunded: {money(refund.processingFeeAmount)} (seller deduction)</small>}
                          {! ["processed", "failed"].includes(refund.status) && <button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" disabled={refundBusy === refund.reference} onClick={() => handleReconcileRefund(row, refund)}>{refundBusy === refund.reference ? "Checking Paystack…" : "Sync with Paystack"}</button>}
                          {refund.status === "needs_attention" && refund.paystackRefundId && <button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" disabled={refundBankLoading || !!refundBusy || retryRefundBusy} onClick={() => openRefundRetry(row, refund)}>{refundBankLoading ? "Loading banks…" : "Retry with bank details"}</button>}
                          {refund.status === "failed" && refund.provider !== "manual" && !(row.refunds || []).some((item) => item.replacesReference === refund.reference) && payoutReadiness.data?.payoutMode === "STARTER_PIN" && <div className="lm-pay-settle-action"><input className="lm-input" value={manualRefundReferences[refund.reference] || ""} onChange={(e) => setManualRefundReferences((value) => ({ ...value, [refund.reference]: e.target.value.slice(0, 120) }))} placeholder="External MoMo / bank refund reference" aria-label="Manual buyer refund reference" /><button type="button" className="lm-btn lm-btn--primary lm-btn--sm" disabled={!!refundBusy || (manualRefundReferences[refund.reference] || "").trim().length < 4} onClick={() => handleRecordManualRefund(row, refund)}>{refundBusy === refund.reference ? "Recording…" : "Record manual refund"}</button><small>Only use after you have sent the buyer the refund externally. Paystack processing fees are not refundable.</small></div>}
                        </span>
                      ))}
                    </td>
                    <td>{label(row.payment.method || row.payment.channel || "—")}</td>
                    <td className="lm-pay-ref">{row.payment.reference || "—"}</td>
                    <td>{row.payment.paidAt ? formatDate(row.payment.paidAt) : formatDate(row.createdAt)}</td>
                    <td><div className="lm-pay-row-actions"><Link className="lm-btn lm-btn--ghost lm-btn--sm" to={`/dashboard/payments/${row._id}`}>View details</Link></div></td>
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
          <div className="lm-refund-dialog__head"><div><span className="lm-pay-eyebrow">SELLER ORDER REFUND</span><h2 id="lm-refund-title">Refund {refundSubOrder?.store || refundOrder.orderNumber}</h2><p>{refundOrder.orderNumber} · Cancelled seller portion only.</p></div><button type="button" className="lm-btn lm-btn--ghost lm-btn--sm" disabled={!!refundBusy} onClick={() => setRefundOrder(null)}>Close</button></div>
          <div className="lm-refund-dialog__body">
            <div className="lm-refund-balance"><span>Remaining buyer refund for this seller</span><strong>{money(refundSubOrder?.refundableAmount || 0)}</strong></div>
            <div className="lm-refund-breakdown">
              <p><span>Original gross amount</span><strong>{money(refundSubOrder?.subtotal || 0)}</strong></p>
              <p><span>Already refunded</span><strong>{money(refundSubOrder?.refundedSubtotal || 0)}</strong></p>
              <p><span>Refund currently processing</span><strong>{money(refundSubOrder?.reservedRefundAmount || 0)}</strong></p>
              <p><span>LUMORA fee (accounting)</span><strong>{money(refundSubOrder?.platformFee || 0)}</strong></p>
              <p><span>Seller net before refund</span><strong>{money(refundSubOrder?.sellerAmount || 0)}</strong></p>
            </div>
            <label>Refund amount (GHS)<input className="lm-input" type="number" min="0.01" max={refundSubOrder?.refundableAmount || 0} step="0.01" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} /></label>
            <label>Reason for buyer<textarea className="lm-input" rows="3" maxLength="300" value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Explain why this refund is being issued." /></label>
            <label>Internal admin note (optional)<textarea className="lm-input" rows="2" maxLength="500" value={refundNote} onChange={(e) => setRefundNote(e.target.value)} placeholder="Internal reference or context." /></label>
            <p className="lm-pay-disclaimer">This sends a real refund request to Paystack. The order is not marked refunded until Paystack confirms processing. Only this cancelled seller portion is adjusted; other sellers continue normally.</p>
            {refundMessage && <p role="alert" className="lm-refund-error">{refundMessage}</p>}
          </div>
          <div className="lm-refund-dialog__actions"><button className="lm-btn lm-btn--ghost" disabled={!!refundBusy} onClick={() => setRefundOrder(null)}>Cancel</button><button className="lm-btn lm-btn--primary" disabled={!!refundBusy || !refundAmount || Number(refundAmount) <= 0 || refundReason.trim().length < 3} onClick={handleRefund}>{refundBusy ? "Submitting…" : "Send refund to Paystack"}</button></div>
        </section>
      </div>}
    </div>
  );
}
