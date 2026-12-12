import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getAdminUser } from "../../services/adminUsersService";
import { PageHeader, RowSkeleton, ErrorState, EmptyState } from "../../components/dashboard/ui";
import "../../css/tokens.css";
import "../../css/dashboardUi.css";
import "../../css/adminOversight.css";
import "../../css/userDetail.css";

const cash = (amount) => new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS" }).format(Number(amount || 0));
const date = (value) => value ? new Date(value).toLocaleString() : "—";

export default function UserDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    getAdminUser(id).then((result) => { if (active) setData(result); })
      .catch((e) => { if (active) setError(e?.response?.data?.message || "We couldn't load this profile."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, attempt]);
  if (loading) return <RowSkeleton rows={5} height={70} />;
  if (error) return <ErrorState text={error} onRetry={() => setAttempt((value) => value + 1)} />;
  if (!data?.user) return <EmptyState title="User not found" text="This account may have been deleted." />;
  const { user, store, purchases = [], sales = [], payoutDestination } = data;
  const address = [user.address?.addressLine, user.address?.apartment, user.address?.city, user.address?.region].filter(Boolean).join(", ");
  const stateLabel = (value) => String(value || "Not recorded").replaceAll("_", " ");
  return <div className="lm-user-detail">
    <p className="lm-user-detail__back"><Link to="/dashboard/users">← Back to users</Link></p>
    <PageHeader title={user.name} subtitle={`${user.role.toUpperCase()} · Joined ${date(user.createdAt)}`} />
    <div className="lm-user-detail__summary">
      <section className="lm-user-detail__card lm-user-detail__profile">
        <div className="lm-user-detail__avatar">{user.avatar ? <img src={user.avatar} alt="" /> : <span>{user.name?.slice(0, 1)?.toUpperCase() || "U"}</span>}</div>
        <div className="lm-user-detail__profile-main">
          <h2>{user.name}</h2><span className="lm-ao-badge">{user.role}</span>
          <p>{user.email}</p><p>{user.phone || "Phone not provided"}</p>
        </div>
        <div className="lm-user-detail__profile-meta"><span>Last updated</span><strong>{date(user.updatedAt)}</strong><span>Seller since</span><strong>{user.sellerSince ? date(user.sellerSince) : "—"}</strong></div>
      </section>
      <section className="lm-user-detail__card">
        <h2>Profile information</h2>
        <div className="lm-user-detail__fields">
          <div><span>Account type</span><strong>{user.role}</strong></div>
          <div><span>Joined</span><strong>{date(user.createdAt)}</strong></div>
          <div><span>Address</span><strong>{address || "Not provided"}</strong></div>
          <div><span>Seller terms accepted</span><strong>{date(user.sellerTermsAcceptedAt)}</strong></div>
          {user.bio && <div className="lm-user-detail__wide"><span>About</span><strong>{user.bio}</strong></div>}
        </div>
      </section>
    </div>

    {store && <section className="lm-user-detail__card">
      <div className="lm-user-detail__section-head"><div><h2>Shop information</h2><p>Seller's public shop and moderation status.</p></div><span className={`lm-ao-badge lm-ao-badge--${store.status === "suspended" ? "suspended" : "active"}`}>{stateLabel(store.status)}</span></div>
      <div className="lm-user-detail__shop">
        {store.logo ? <img src={store.logo} alt="" /> : <div className="lm-user-detail__shop-placeholder">{store.name?.slice(0,1)?.toUpperCase()}</div>}
        <div><strong>{store.name}</strong><p>{store.description || "No shop description provided."}</p><p>{store.address || "No shop address provided."}</p><span>Created {date(store.createdAt)}</span></div>
      </div>
      {store.status === "suspended" && <p className="lm-user-detail__warning">Suspended {date(store.suspendedAt)} · {store.suspensionReason || "No reason recorded."}</p>}
    </section>}

    {user.role === "seller" && <section className="lm-user-detail__card">
      <div className="lm-user-detail__section-head"><div><h2>Payout destination</h2><p>Only masked account information is available on this page.</p></div><span className={`lm-ao-badge lm-ao-badge--${payoutDestination?.status === "verified" ? "active" : "open"}`}>{stateLabel(payoutDestination?.status || "not set")}</span></div>
      {payoutDestination ? <>
        <div className="lm-user-detail__fields">
          <div><span>Provider</span><strong>{payoutDestination.providerName}</strong></div>
          <div><span>Method</span><strong>{payoutDestination.method === "bank" ? "Bank account" : "Mobile Money"}</strong></div>
          <div><span>Account ending</span><strong>•••• {payoutDestination.accountLast4}</strong></div>
          <div><span>Ownership check</span><strong>{stateLabel(payoutDestination.ownershipMatchStatus)}</strong></div>
          <div><span>Recipient registration</span><strong>{stateLabel(payoutDestination.recipientRegistrationStatus)}</strong></div>
          <div><span>Admin review</span><strong>{stateLabel(payoutDestination.manualReviewStatus)}</strong></div>
          <div><span>Provider verified</span><strong>{date(payoutDestination.providerVerifiedAt)}</strong></div>
          <div><span>Last updated by seller</span><strong>{date(payoutDestination.updatedBySellerAt)}</strong></div>
          <div><span>Verification method</span><strong>{stateLabel(payoutDestination.verificationMethod)}</strong></div>
        </div>
        {(payoutDestination.reviewReason || payoutDestination.verificationFailureReason) && <p className="lm-user-detail__warning">{payoutDestination.reviewReason || payoutDestination.verificationFailureReason}</p>}
      </> : <p className="lm-user-detail__empty">This seller has not added a payout destination.</p>}
    </section>}

    {user.role !== "admin" && <section className="lm-user-detail__card">
      <div className="lm-user-detail__section-head"><div><h2>Purchase history</h2><p>Most recent 20 orders placed by this account.</p></div><span className="lm-user-detail__count">{purchases.length}</span></div>
      {purchases.length ? <div className="lm-ao-tablewrap"><table className="lm-ao-table lm-user-detail__table"><thead><tr><th>Order</th><th>Total</th><th>Payment</th><th>Method</th><th>Paid</th><th>Placed</th></tr></thead><tbody>{purchases.map((o) => <tr key={o.id}><td>{o.orderNumber || "—"}</td><td>{cash(o.total)}</td><td>{stateLabel(o.paymentStatus)}</td><td>{stateLabel(o.paymentMethod)}</td><td>{date(o.paidAt)}</td><td>{date(o.createdAt)}</td></tr>)}</tbody></table></div> : <p className="lm-user-detail__empty">No purchases recorded.</p>}
    </section>}

    {user.role === "seller" && <section className="lm-user-detail__card">
      <div className="lm-user-detail__section-head"><div><h2>Sales & payout history</h2><p>Most recent 20 seller orders and their settlement state.</p></div><span className="lm-user-detail__count">{sales.length}</span></div>
      {sales.length ? <div className="lm-ao-tablewrap"><table className="lm-ao-table lm-user-detail__table"><thead><tr><th>Order</th><th>Items</th><th>Subtotal</th><th>Platform fee</th><th>Seller net</th><th>Refunded</th><th>Order status</th><th>Payout</th><th>Transfer</th><th>Paid</th></tr></thead><tbody>{sales.map((s) => <tr key={s.id}><td>{s.orderNumber || "—"}</td><td>{(s.items || []).map((item) => `${item.title} × ${item.quantity}`).join(", ") || "—"}</td><td>{cash(s.subtotal)}</td><td>{cash(s.platformFee)}</td><td>{cash(s.sellerAmount)}</td><td>{cash(s.refundedSellerAmount)}</td><td>{stateLabel(s.orderStatus)}</td><td>{stateLabel(s.payoutStatus)}</td><td title={s.transferFailureReason || s.transferReference}>{stateLabel(s.transferStatus)}</td><td>{date(s.paidAt)}</td></tr>)}</tbody></table></div> : <p className="lm-user-detail__empty">No seller orders recorded.</p>}
    </section>}
  </div>;
}
