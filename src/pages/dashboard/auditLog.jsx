import { useState } from "react";
import useAdminFetch from "../../hooks/useAdminFetch";
import { getAuditLog } from "../../services/adminService";
import { PageHeader, Tabs, EmptyState, RowSkeleton, ErrorState } from "../../components/dashboard/ui";
import "../../css/tokens.css";
import "../../css/shop.css";
import "../../css/dashboardUi.css";
import "../../css/adminOversight.css";
import "../../css/auditLog.css";

const ACTION_LABEL = {
  seller_suspended: "Suspended a seller",
  seller_reinstated: "Reinstated a seller",
  dispute_resolved: "Resolved a dispute",
  order_cancelled_by_admin: "Cancelled an order",
  product_approved: "Approved a product",
  product_rejected: "Rejected a product",
  category_created: "Created a category",
  category_updated: "Renamed a category",
  category_deleted: "Deleted a category",
    deletion_approved: "Closed an account",
  deletion_declined: "Declined an account deletion",
  refund_marked_for_review: "Flagged a payment for refund review",
  login_success: "Signed in", login_failed: "Failed sign-in attempt", account_created: "Created an account",
  password_changed: "Changed password", password_reset: "Reset password", profile_updated: "Updated account profile",
  store_created: "Created a store", store_updated: "Updated store details", payout_destination_deleted: "Removed payout destination",
  seller_product_created: "Created a product", seller_product_updated: "Updated a product", seller_product_deleted: "Deleted a product", review_created: "Received a product review", review_updated: "Updated a product review", review_deleted: "Deleted a product review",
  buyer_order_created: "Placed an order", buyer_order_cancelled: "Cancelled an order", buyer_order_cancel_requested: "Requested order cancellation", buyer_order_received: "Confirmed order received", buyer_problem_reported: "Reported an order problem",
  seller_order_status_updated: "Updated order fulfilment", seller_cancel_request_responded: "Answered cancellation request", seller_dispute_replied: "Replied to a dispute", seller_store_visibility_changed: "Changed store visibility", payment_confirmed: "Payment confirmed by Paystack", payment_failed: "Payment failed or was abandoned", buyer_order_auto_received: "Automatically confirmed delivery", checkout_expired: "Checkout expired and stock released", seller_cancel_request_auto_approved: "Auto-approved buyer cancellation", seller_order_auto_cancelled: "Auto-cancelled unconfirmed seller order", seller_payout_details_confirmed: "Confirmed payout details",
};

const OUTCOME_LABEL = {
  resolved_refund: "Refunded",
  resolved_no_action: "No action",
  closed: "Closed",
};

const when = (d) => new Date(d).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" });
const ACTION_TONE = (action = "") => /refund|deletion|suspend|reject|cancel|delete|fail|expired/i.test(action) ? "risk" : /approve|reinstate|resolve|create|update|confirm|received|paid/i.test(action) ? "positive" : "neutral";
const ACTION_ICON = (action = "") => /refund/i.test(action) ? "↩" : /suspend|reject|cancel|delete|fail|expired/i.test(action) ? "!" : /approve|reinstate|resolve|confirm|received|paid/i.test(action) ? "✓" : /create|update/i.test(action) ? "+" : "•";

export default function AuditLog() {
  const [area, setArea] = useState("");
  const [source, setSource] = useState("");
  const [severity, setSeverity] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAdminFetch(() => getAuditLog({ area, source, severity, from: fromDate, to: toDate, q: query, page }), [area, source, severity, fromDate, toDate, query, page]);

  const entries = data?.entries || [];
  const pages = data?.pages || 1;

  const changeArea = (v) => {
    setArea(v);
    setPage(1);
  };

  return (
    <div className="lm-d lm-audit-page">
      <PageHeader title="Audit log" subtitle="A read-only history of important admin, account, seller, order and payment events. Entries can't be edited or deleted." />
      <div className="lm-audit-tools">
        <form className="lm-audit-search" onSubmit={(event) => { event.preventDefault(); setQuery(searchInput.trim()); setPage(1); }}>
          <input aria-label="Search audit history" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search people, orders, products or actions" />
          <button className="lm-btn lm-btn--primary lm-btn--sm" type="submit">Search</button>
          {(query || searchInput || source || severity || fromDate || toDate) && <button className="lm-btn lm-btn--ghost lm-btn--sm" type="button" onClick={() => { setSearchInput(""); setQuery(""); setSource(""); setSeverity(""); setFromDate(""); setToDate(""); setPage(1); }}>Clear</button>}
        </form>
        <label className="lm-audit-source">Event source<select value={source} onChange={(event) => { setSource(event.target.value); setPage(1); }}><option value="">All sources</option><option value="admin">Admin</option><option value="user">User</option><option value="system">System</option><option value="security">Security</option></select></label>
        <label className="lm-audit-source">Severity<select value={severity} onChange={(event) => { setSeverity(event.target.value); setPage(1); }}><option value="">All levels</option><option value="info">Info</option><option value="warning">Warning</option><option value="critical">Critical</option></select></label>
        <label className="lm-audit-source">From<input type="date" value={fromDate} max={toDate || undefined} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} /></label>
        <label className="lm-audit-source">To<input type="date" value={toDate} min={fromDate || undefined} onChange={(event) => { setToDate(event.target.value); setPage(1); }} /></label>
      </div>
      {data && <p className="lm-audit-total">{Number(data.total || 0).toLocaleString("en-GH")} recorded events</p>}
      <div className="lm-audit-filters"><Tabs
        label="Filter by area"
        value={area}
        onChange={changeArea}
        tabs={[
          { value: "", label: "All" },
          { value: "sellers", label: "Sellers" },
          { value: "disputes", label: "Disputes" },
          { value: "orders", label: "Orders" },
          { value: "products", label: "Products" },
          { value: "categories", label: "Categories" },
          { value: "accounts", label: "Accounts" },
          { value: "stores", label: "Stores" },
          { value: "security", label: "Security" },
          { value: "finance", label: "Finance" },
          { value: "system", label: "System" },
        ]}
      /></div>

      {loading && !data && <RowSkeleton rows={5} height={64} />}
      {!loading && error && !data && <ErrorState onRetry={reload} />}
      {!loading && data && entries.length === 0 && (
        <EmptyState title="No matching events" text="Try another search or clear one of the filters. New important actions appear here as they happen." />
      )}

      {entries.length > 0 && (
        <section className="lm-d-card lm-audit-card">
          {entries.map((e) => (
            <div className="lm-ao-audit" key={e._id}>
              <span className={`lm-audit-mark lm-audit-mark--${ACTION_TONE(e.action)}`} aria-hidden="true">{ACTION_ICON(e.action)}</span>
              <div>
                <strong>{ACTION_LABEL[e.action] || e.action.replace(/_/g, " ")}</strong>
                {e.targetLabel && <> · {e.targetLabel}</>}
                {e.targetType && <small className="lm-audit-meta">{e.targetType.replace(/_/g, " ")}{e.targetId ? ` · ${e.targetId}` : ""}</small>}
                {e.meta?.outcome && <> · {OUTCOME_LABEL[e.meta.outcome] || e.meta.outcome}</>}
                {e.reason && <p className="lm-ao-audit__reason">{e.reason}</p>}
                {e.meta && Object.keys(e.meta).length > 0 && <small className="lm-audit-meta">{Object.entries(e.meta).filter(([, value]) => value !== undefined && value !== null).map(([key, value]) => `${key.replace(/([A-Z])/g, " $1")}: ${typeof value === "object" ? JSON.stringify(value) : String(value)}`).join(" · ")}</small>}
              </div>
              <div className="lm-ao-audit__who"><span className="lm-audit-actor-label">{String(e.source || "admin").toUpperCase()} · {String(e.actor?.role || "system").toUpperCase()}</span>
                {e.actor?.name || "System"}
                <small>{when(e.createdAt)}</small>
                {e.severity && e.severity !== "info" && <small className={`lm-audit-severity lm-audit-severity--${e.severity}`}>{e.severity}</small>}
              </div>
            </div>
          ))}
        </section>
      )}

      {pages > 1 && (
        <div className="lm-ao-pager">
          <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}