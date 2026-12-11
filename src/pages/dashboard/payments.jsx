import { useState } from "react";
import { Link } from "react-router-dom";
import useAdminFetch from "../../hooks/useAdminFetch";
import { useNotify } from "../../hooks/useNotify";
import { getPaymentOversight } from "../../services/adminService";
import { PageHeader, Tabs, EmptyState, RowSkeleton, ErrorState } from "../../components/dashboard/ui";
import { formatPrice } from "../../utils/productHelpers";
import { formatDate } from "../../utils/dateHelpers";
import "../../css/tokens.css";
import "../../css/shop.css";
import "../../css/dashboardUi.css";
import "../../css/adminOversight.css";
import "../../css/paymentOversight.css";

const PAYMENT_TABS = [
  { value: "", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];
const REFUND_TABS = [
  { value: "", label: "All refunds" },
  { value: "pending_review", label: "Needs review" },
  { value: "processing", label: "Processing" },
  { value: "refunded", label: "Refunded" },
  { value: "failed", label: "Failed" },
];
const money = (n) => formatPrice(Number(n) || 0);
const label = (s) => String(s || "unknown").replaceAll("_", " ").replace(/\b\w/g, (m) => m.toUpperCase());

function Metric({ title, value, note, tone = "" }) {
  return (
    <article className={`lm-pay-metric ${tone ? `is-${tone}` : ""}`}>
      <span>{title}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </article>
  );
}

export default function Payments() {
  const notify = useNotify();
  const [status, setStatus] = useState("");
  const [refundStatus, setRefundStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAdminFetch(
    () => getPaymentOversight({ status, refundStatus, search, page }),
    [status, refundStatus, search, page],
    { interval: 45000 }
  );
  const summary = data?.summary || {};
  const rows = data?.transactions || [];
  const payout = summary.payouts || {};

  const updateSearch = (value) => {
    setSearchInput(value);
    const timer = window.setTimeout(() => {
      setSearch(value.trim());
      setPage(1);
    }, 350);
    // Debounce without introducing a second hook or leaking timers.
    if (Payments.searchTimer) window.clearTimeout(Payments.searchTimer);
    Payments.searchTimer = timer;
  };

  return (
    <div className="lm-d lm-payments">
      <PageHeader
        title="Payments & settlements"
        subtitle="Monitor Paystack charges, refunds requiring review and seller balances. This page is read-only; it does not send refunds or payouts."
        actions={<button className="lm-btn lm-btn--ghost lm-btn--sm" onClick={reload}>Refresh</button>}
      />

      <div className="lm-pay-notice">
        <strong>Seller payouts are not automated.</strong>
        <span>“Eligible” means the order meets LUMORA's recorded receipt rule. It is not a Paystack transfer or proof that funds are held in escrow.</span>
      </div>

      <section className="lm-pay-metrics" aria-label="Payment summary">
        <Metric title="Confirmed payments" value={money(summary.paid?.amount)} note={`${summary.paid?.count || 0} orders`} tone="success" />
        <Metric title="Awaiting payment" value={money(summary.pending?.amount)} note={`${summary.pending?.count || 0} orders`} tone="warning" />
        <Metric title="Failed payments" value={summary.failedCount || 0} note="Orders not confirmed" />
        <Metric title="Refund review" value={money(summary.refundReview?.amount)} note={`${summary.refundReview?.count || 0} orders need attention`} tone="danger" />
      </section>

      <section className="lm-pay-payouts">
        <div><span>Seller balances recorded</span><strong>{money((payout.eligible?.amount || 0) + (payout.held?.amount || 0) + (payout.queued?.amount || 0))}</strong></div>
        <div><span>Eligible after receipt</span><strong>{money(payout.eligible?.amount)}</strong><small>{payout.eligible?.count || 0} seller orders</small></div>
        <div><span>Held</span><strong>{money(payout.held?.amount)}</strong><small>{payout.held?.count || 0} seller orders</small></div>
        <div><span>Marked paid</span><strong>{money(payout.paid?.amount)}</strong><small>Recorded state only</small></div>
      </section>

      <div className="lm-pay-toolbar">
        <input className="lm-input" type="search" value={searchInput} onChange={(e) => updateSearch(e.target.value)} placeholder="Search order number or Paystack reference" aria-label="Search payments" />
        <button className="lm-btn lm-btn--ghost lm-btn--sm" onClick={() => { setSearchInput(""); setSearch(""); setPage(1); }}>Clear search</button>
      </div>

      <Tabs tabs={PAYMENT_TABS} value={status} onChange={(v) => { setStatus(v); setPage(1); }} label="Filter payments" />
      <Tabs tabs={REFUND_TABS} value={refundStatus} onChange={(v) => { setRefundStatus(v); setPage(1); }} label="Filter refund status" />

      {loading && !data && <RowSkeleton rows={4} height={78} />}
      {!loading && error && !data && <ErrorState onRetry={reload} text="We couldn't load payment records." />}
      {!loading && data && rows.length === 0 && <EmptyState title="No payment records" text="Try another status or search term." />}

      {rows.length > 0 && (
        <div className="lm-ao-tablewrap">
          <table className="lm-ao-table lm-pay-table">
            <thead><tr><th>Order / buyer</th><th>Amount</th><th>Payment</th><th>Refund</th><th>Method</th><th>Reference</th><th>Date</th><th /></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row._id}>
                  <td><strong>{row.orderNumber}</strong><span className="lm-ao-sub">{row.buyer?.name || "Buyer"} · {row.buyer?.email || "No email"}</span></td>
                  <td><strong>{money(row.grandTotal)}</strong></td>
                  <td><span className={`lm-ao-badge lm-pay-state--${row.payment.status}`}>{label(row.payment.status)}</span></td>
                  <td><span className={`lm-ao-badge lm-pay-state--${row.payment.refundStatus}`}>{label(row.payment.refundStatus)}</span></td>
                  <td>{label(row.payment.method || row.payment.channel || "—")}</td>
                  <td className="lm-pay-ref">{row.payment.reference || "—"}</td>
                  <td>{row.payment.paidAt ? formatDate(row.payment.paidAt) : formatDate(row.createdAt)}</td>
                  <td><Link className="lm-pay-link" to={`/orders/${row._id}`}>View order</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data?.pages > 1 && (
        <div className="lm-ao-pager">
          <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span>Page {page} of {data.pages} · {data.total} records</span>
          <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
