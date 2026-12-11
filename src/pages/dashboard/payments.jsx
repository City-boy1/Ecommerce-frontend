import { useState } from "react";
import useAdminFetch from "../../hooks/useAdminFetch";
import { getPaymentOversight } from "../../services/adminService";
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
  const { data, loading, error, reload } = useAdminFetch(
    () => getPaymentOversight({ status, refundStatus, search, page }),
    [status, refundStatus, search, page],
    { interval: 45000 }
  );
  const summary = data?.summary || {};
  const rows = data?.transactions || [];
  const payout = summary.payouts || {};
  const sellerBalance = ["eligible", "held", "queued", "paid"].reduce(
    (total, key) => total + Number(payout[key]?.amount || 0), 0
  );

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
              <thead><tr><th>Order / buyer</th><th>Amount</th><th>Payment</th><th>Refund</th><th>Method</th><th>Reference</th><th>Date</th></tr></thead>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data?.pages > 1 && (
          <div className="lm-ao-pager">
            <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <span>Page {page} of {data.pages}</span>
            <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        )}
      </section>
    </div>
  );
}
