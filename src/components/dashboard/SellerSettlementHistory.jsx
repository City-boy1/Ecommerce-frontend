import { useCallback, useEffect, useState } from "react";
import { axiosPrivate } from "../../api/axios";
import { formatPrice } from "../../utils/productHelpers";
import "../../css/sellerSettlementHistory.css";

const money = (n) => formatPrice(Number(n) || 0);
const statusLabel = (value) => String(value || "unknown").replaceAll("_", " ").replace(/\\b\\w/g, (c) => c.toUpperCase());
const dateLabel = (value) => value ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";

function Metric({ label, value, note }) {
  return <article className="lm-settlement-metric"><span>{label}</span><strong>{money(value)}</strong><small>{note}</small></article>;
}

export default function SellerSettlementHistory() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { data: result } = await axiosPrivate.get("/seller/settlements", { params: { page, limit: 10, ...(status ? { status } : {}) } });
      setData(result);
    } catch (err) {
      setError(err?.response?.data?.message || "We couldn't load your settlement history.");
    } finally { setLoading(false); }
  }, [page, status]);
  useEffect(() => { load(); }, [load]);
  const summary = data?.summary || {};
  const rows = data?.settlements || [];
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 };

  return (
    <section className="profile-card lm-settlement-history" aria-labelledby="lm-settlement-title">
      <header className="lm-settlement-head">
        <div><span className="lm-payout-eyebrow">YOUR EARNINGS</span><h2 id="lm-settlement-title">Settlement history</h2><p>See your seller earnings and payout records. Commission is calculated progressively per product unit: 10% on the first GHS 100, 8% on the next GHS 400, 6% on the next GHS 1,500 and 5% above GHS 2,000.</p></div>
        <button type="button" className="lm-settlement-refresh" onClick={load} disabled={loading}>↻ Refresh</button>
      </header>
      {data?.promotion && <section className="lm-launch-promo" aria-label="Founding seller promotion">
        <div className="lm-launch-promo__copy"><span className="lm-payout-eyebrow">EARLY SELLER REWARD</span><h3>Founding Seller Boost</h3><p>{data.promotion.status === "exhausted" ? "You have completed all five qualifying orders in the launch offer." : "Enjoy up to GHS 42 in waived Lumora commission on each of your first five completed orders."}</p><small>Only the first 50 sellers who open a store qualify. Cancelled orders release their reserved place; the offer is counted when the buyer confirms receipt.</small></div>
        <div className="lm-launch-promo__progress"><strong>{data.promotion.completedOrders || 0}<span> / {data.promotion.maxOrders || 5}</span></strong><small>Completed qualifying orders</small><div className="lm-launch-promo__track"><span style={{ width: `${Math.min(100, ((data.promotion.completedOrders || 0) / (data.promotion.maxOrders || 5)) * 100)}%` }} /></div><small>{money(data.promotion.totalDiscount)} commission waived so far</small></div>
      </section>}
      <div className="lm-settlement-metrics">
        <Metric label="Eligible" value={summary.eligible?.net} note={`${summary.eligible?.count || 0} seller orders ready`} />
        <Metric label="Queued" value={summary.queued?.net} note={`${summary.queued?.count || 0} awaiting external payment`} />
        <Metric label="Paid" value={summary.paid?.net} note={`${summary.paid?.count || 0} recorded as paid`} />
      </div>
      <div className="lm-settlement-controls">
        <label htmlFor="lm-settlement-status">Filter by payout status</label>
        <select id="lm-settlement-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All settlements</option><option value="held">Held</option><option value="eligible">Eligible</option><option value="queued">Queued</option><option value="paid">Paid</option>
        </select>
      </div>
      {loading ? <div className="lm-settlement-empty">Loading your settlements…</div> : error ? <div className="lm-settlement-error" role="alert">{error}<button type="button" onClick={load}>Try again</button></div> : rows.length === 0 ? <div className="lm-settlement-empty"><strong>No settlements to show yet</strong><span>Your seller earnings and payout progress will appear here after an order is paid.</span></div> : (
        <div className="lm-settlement-list">
          {rows.map((row) => <article className="lm-settlement-row" key={row.id}>
            <div className="lm-settlement-row__top"><div><strong>Order {row.orderNumber}</strong><small>{dateLabel(row.createdAt)}</small></div><span className={`lm-settlement-pill is-${row.payoutStatus}`}>{statusLabel(row.payoutStatus)}</span></div>
            <div className="lm-settlement-breakdown">
              <div><span>Product subtotal</span><strong>{money(row.subtotal)}</strong></div>
              <div><span>LUMORA commission (progressive)</span><strong>−{money(row.commissionBeforePromo ?? row.platformFee)}</strong></div>
              {Number(row.launchPromoDiscount) > 0 && <div className="is-promo"><span>Founding seller commission waived</span><strong>+{money(row.launchPromoDiscount)}</strong></div>}
              {Number(row.refundedSellerAmount) > 0 && <div><span>Refund deduction</span><strong>−{money(row.refundedSellerAmount)}</strong></div>}
              <div className="is-net"><span>Your seller allocation</span><strong>{money(row.sellerNet)}</strong></div>
            </div>
            <div className="lm-settlement-row__foot">
              <span>Order: {statusLabel(row.orderStatus)} · Payment: {statusLabel(row.paymentStatus)}</span>
              {row.receivedBy === "system" && <span>Auto-accepted {dateLabel(row.autoReceivedAt || row.receivedAt)}</span>}
              {row.refundStatus && row.refundStatus !== "none" && <span>Refund: {statusLabel(row.refundStatus)} · {money(row.refundAmount)}</span>}
              {row.transferStatus && row.transferStatus !== "not_started" && <span>Paystack transfer: {statusLabel(row.transferStatus)}</span>}
              {row.payoutStatus === "paid" && <span>Paid {dateLabel(row.payoutPaidAt)}{row.transferReference ? ` · Ref ${row.transferReference}` : ""}</span>}
            </div>
          </article>)}
        </div>
      )}
      <footer className="lm-settlement-pagination"><span>{pagination.total || 0} settlement records</span><div><button type="button" disabled={loading || page <= 1} onClick={() => setPage((v) => Math.max(1, v - 1))}>Previous</button><span>Page {pagination.page || page} of {pagination.pages || 1}</span><button type="button" disabled={loading || page >= (pagination.pages || 1)} onClick={() => setPage((v) => v + 1)}>Next</button></div></footer>
      <p className="lm-settlement-disclaimer">A seller payout is marked paid only after Paystack confirms the transfer. Refunds are shown against the individual seller order.</p>
    </section>
  );
}
