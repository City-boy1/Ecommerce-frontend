import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getAdminUser } from "../../services/adminUsersService";
import { PageHeader, RowSkeleton, ErrorState, EmptyState } from "../../components/dashboard/ui";
import "../../css/tokens.css";
import "../../css/dashboardUi.css";
import "../../css/adminOversight.css";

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
  return <div>
    <PageHeader title={user.name} subtitle={`${user.role.toUpperCase()} · Joined ${date(user.createdAt)}`} />
    <p><Link to="/dashboard/users">← Back to users</Link></p>
    <section className="lm-pay-activity" style={{ marginBottom: 18 }}>
      <h2>Account details</h2>
      <div className="lm-pay-stage-list">
        <div><strong>Email</strong><p>{user.email}</p></div><div><strong>Phone</strong><p>{user.phone || "Not provided"}</p></div>
        <div><strong>Role</strong><p>{user.role}</p></div><div><strong>Last profile update</strong><p>{date(user.updatedAt)}</p></div>
        <div><strong>Address</strong><p>{[user.address?.addressLine, user.address?.apartment, user.address?.city, user.address?.region].filter(Boolean).join(", ") || "Not provided"}</p></div>
        {user.bio && <div><strong>About</strong><p>{user.bio}</p></div>}
      </div>
    </section>
    {store && <section className="lm-pay-activity" style={{ marginBottom: 18 }}><h2>Shop</h2><p><strong>{store.name}</strong> · {store.status}</p><p>{store.description || "No description"}</p><p>{store.address || "No shop address"}</p></section>}
    {payoutDestination && <section className="lm-pay-activity" style={{ marginBottom: 18 }}><h2>Payout destination</h2><p>{payoutDestination.providerName} · {payoutDestination.method === "bank" ? "Bank" : "Mobile Money"} · •••• {payoutDestination.accountLast4}</p><p>Status: {payoutDestination.status} · Name check: {payoutDestination.ownershipMatchStatus}</p><p>Only masked account details are shown here.</p></section>}
    {user.role !== "admin" && <section className="lm-pay-activity" style={{ marginBottom: 18 }}><h2>Buyer purchases</h2>{purchases.length ? <div className="lm-ao-tablewrap"><table className="lm-ao-table"><thead><tr><th>Order</th><th>Total</th><th>Payment</th><th>Date</th></tr></thead><tbody>{purchases.map((o) => <tr key={o.id}><td>{o.orderNumber}</td><td>{cash(o.total)}</td><td>{o.paymentStatus}</td><td>{date(o.createdAt)}</td></tr>)}</tbody></table></div> : <p>No purchases recorded.</p>}</section>}
    {user.role === "seller" && <section className="lm-pay-activity"><h2>Seller orders & payouts</h2>{sales.length ? <div className="lm-ao-tablewrap"><table className="lm-ao-table"><thead><tr><th>Order</th><th>Shop</th><th>Seller amount</th><th>Order status</th><th>Payout</th><th>Paid</th></tr></thead><tbody>{sales.map((s) => <tr key={s.id}><td>{s.orderNumber || "—"}</td><td>{s.store}</td><td>{cash(s.sellerAmount)}</td><td>{s.orderStatus}</td><td>{s.payoutStatus} · {s.transferStatus}</td><td>{date(s.paidAt)}</td></tr>)}</tbody></table></div> : <p>No seller orders recorded.</p>}</section>}
  </div>;
}
