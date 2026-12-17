import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useFetch } from "../../hooks/useFetch";
import { getSummary } from "../../services/dashboardService";
import { PageHeader, StatusBadge, RowSkeleton, ErrorState } from "../../components/dashboard/ui";
import { ChartCard, TrendChart, BarsChart } from "../../components/dashboard/charts";
import Icon from "../../components/Icons";
import { deriveOrderStatus, STATUS_LABEL } from "../../utils/orderStatus";
import { formatDate, greeting } from "../../utils/dateHelpers";
import { formatPrice } from "../../utils/productHelpers";
import "../../css/tokens.css";
import "../../css/shop.css";
import "../../css/dashboardUi.css";

const n = (v) => Number(v) || 0;
const shortDay = (d) => new Date(d).toLocaleDateString("en-GH", { day: "numeric", month: "short" });
const compactMoney = (v) => (v >= 1000 ? `GH₵${(v / 1000).toFixed(1)}k` : String(v));
const byDay = (rows = [], key) => rows.map((r) => ({ ...r, day: shortDay(r.date), [key]: n(r[key]) }));
const byStatus = (rows = []) => rows.map((r) => ({ label: STATUS_LABEL[r.status] || r.status, status: r.status, count: n(r.count) }));

function Metric({ label, value, hint, to, icon, tone = "ink" }) {
  const inner = (
    <>
      <span className={`lm-d-metric__icon lm-d-metric__icon--${tone}`}><Icon name={icon} size={19} /></span>
      <span className="lm-d-metric__copy">
        <span className="lm-d-metric__label">{label}</span>
        <strong className="lm-d-metric__value">{value}</strong>
        {hint && <small className="lm-d-metric__hint">{hint}</small>}
      </span>
      {to && <span className="lm-d-metric__arrow" aria-hidden="true">↗</span>}
    </>
  );
  return to ? <Link className="lm-d-metric lm-d-metric--link" to={to}>{inner}</Link> : <div className="lm-d-metric">{inner}</div>;
}

function QueueItem({ title, description, value, to, tone = "blue", icon }) {
  return (
    <Link to={to} className="lm-d-queue">
      <span className={`lm-d-queue__icon lm-d-queue__icon--${tone}`}><Icon name={icon} size={18} /></span>
      <span className="lm-d-queue__copy"><strong>{title}</strong><small>{description}</small></span>
      <strong className="lm-d-queue__count">{n(value)}</strong>
      <span className="lm-d-queue__arrow" aria-hidden="true">→</span>
    </Link>
  );
}

function BuyerView({ data }) {
  const { count: cartCount } = useCart();
  const { count: wishCount } = useWishlist();
  const s = data.stats || {};
  const recent = data.recentOrders || [];
  const active = data.activeDeliveries || [];
  return (
    <>
      <div className="lm-d-welcome">
        <div><span className="lm-d-eyebrow">YOUR LUMORA</span><h2>Your shopping, at a glance.</h2><p>Follow deliveries, revisit purchases and keep the things you love close.</p></div>
        <Link to="/shop" className="lm-d-primary">Explore the marketplace <span>→</span></Link>
      </div>
      <div className="lm-d-metrics lm-d-metrics--buyer">
        <Metric label="Active orders" value={n(s.activeOrders)} hint="Currently being fulfilled" to="/dashboard/orders" icon="clipboard" tone="blue" />
        <Metric label="Delivered" value={n(s.delivered)} hint="Successfully received" to="/dashboard/orders" icon="approval" tone="green" />
        <Metric label="Wishlist" value={wishCount} hint="Saved for later" to="/wishlist" icon="tag" tone="rose" />
        <Metric label="Shopping cart" value={cartCount ?? 0} hint="Items ready for checkout" to="/cart" icon="cart" tone="amber" />
      </div>
      <ChartCard title="Your spending" subtitle="A six-month view of completed, non-cancelled purchases" data={data.spendingByMonth} xKey="month" yKey="total" xLabel="Month" yLabel="Spent" valueFormat={formatPrice} empty="Your spending overview will appear after your first purchase.">
        <TrendChart data={data.spendingByMonth} xKey="month" yKey="total" valueFormat={formatPrice} yTickFormat={compactMoney} color="#4d79b8" />
      </ChartCard>
      <div className="lm-d-grid2">
        <section className="lm-d-card">
          <div className="lm-d-card__head"><div><h2>On the move</h2><p>Updates from your sellers</p></div><Link to="/dashboard/orders">Track orders</Link></div>
          {active.length === 0 ? <p className="lm-d-muted">No active deliveries right now. Your next order will show here.</p> : active.map((a, i) => (
            <Link key={i} to="/dashboard/orders" className="lm-d-row"><span>{a.store || "Seller"}<small>{a.orderNumber}</small></span><StatusBadge status={a.status} /></Link>
          ))}
        </section>
        <section className="lm-d-card">
          <div className="lm-d-card__head"><div><h2>Recent orders</h2><p>Your latest purchases</p></div><Link to="/dashboard/orders">View all</Link></div>
          {recent.length === 0 ? <div className="lm-d-empty lm-d-empty--compact"><h3>Your order history starts here</h3><p>When you buy something, you’ll find its updates here.</p><Link to="/shop" className="lm-d-textlink">Browse products →</Link></div> : recent.map((o) => (
            <Link key={o._id} to="/dashboard/orders" className="lm-d-row"><span>{o.orderNumber}<small>{formatDate(o.createdAt)} · {formatPrice(o.payment?.amount ?? o.grandTotal)}</small></span><StatusBadge status={o.status || deriveOrderStatus(o.subOrders)} /></Link>
          ))}
        </section>
      </div>
    </>
  );
}

function SellerView({ data }) {
  const s = data.stats || {};
  const low = data.lowStock || [];
  const sales = data.recentSales || [];
  const salesByDay = byDay(data.salesByDay, "revenue");
  const statuses = byStatus(data.ordersByStatus);
  const top = (data.topProducts || []).map((p) => ({ label: p.title, units: n(p.units), status: "approved" }));
  return (
    <>
      <div className="lm-d-welcome lm-d-welcome--seller">
        <div><span className="lm-d-eyebrow">SELLER STUDIO</span><h2>Your store, moving forward.</h2><p>Stay on top of incoming orders, stock levels and product performance.</p></div>
        <Link to="/dashboard/inventory" className="lm-d-primary">Manage inventory <span>→</span></Link>
      </div>
      <div className="lm-d-metrics">
        <Metric label="New orders" value={n(s.newOrders)} hint="Waiting for confirmation" to="/dashboard/sales" icon="clipboard" tone="blue" />
        <Metric label="To ship" value={n(s.toShip)} hint="Confirmed or packed" to="/dashboard/sales" icon="store" tone="violet" />
        <Metric label="Sales this month" value={formatPrice(s.revenueMonth)} hint="Non-cancelled order value" to="/dashboard/finances" icon="wallet" tone="green" />
        <Metric label="Ready to pay" value={formatPrice(s.readyPayout)} hint="Eligible or queued" to="/dashboard/finances" icon="walletCards" tone="blue" />
        <Metric label="Paid out" value={formatPrice(s.paidOut)} hint="Successfully settled" to="/dashboard/finances" icon="approval" tone="green" />
        <Metric label="Payouts on hold" value={formatPrice(s.heldPayout)} hint="Held pending fulfilment" to="/dashboard/finances" icon="shield" tone="amber" />
        <Metric label="Low stock" value={n(s.lowStock)} hint="Variants with 5 or fewer left" to="/dashboard/inventory" icon="inventory" tone="amber" />
        <Metric label="Awaiting review" value={n(s.pendingReview)} hint="Products with the admin" to="/dashboard/inventory" icon="approval" tone="rose" />
      </div>
      {n(s.rejected) > 0 && <div className="lm-d-alert lm-d-alert--warn"><span className="lm-d-alert__symbol">!</span><span>{s.rejected} {s.rejected === 1 ? "product needs" : "products need"} changes before it can be listed.</span><Link to="/dashboard/inventory">Review feedback →</Link></div>}
      <ChartCard title="Sales activity" subtitle="Daily sales over the last 14 days" data={salesByDay} xKey="day" yKey="revenue" xLabel="Day" yLabel="Sales" valueFormat={formatPrice} empty="Your sales trend will appear as soon as orders come in.">
        <TrendChart data={salesByDay} xKey="day" yKey="revenue" valueFormat={formatPrice} yTickFormat={compactMoney} color="#2e9871" />
      </ChartCard>
      <div className="lm-d-grid2">
        <ChartCard title="Order pipeline" subtitle="All orders by current status" data={statuses} xKey="label" yKey="count" xLabel="Status" yLabel="Orders" valueLabel="orders" empty="Your order pipeline will appear here.">
          <BarsChart data={statuses} xKey="label" yKey="count" horizontal valueLabel="orders" />
        </ChartCard>
        <ChartCard title="Products customers choose" subtitle="Top units sold in the last 30 days" data={top} xKey="label" yKey="units" xLabel="Product" yLabel="Units" valueLabel="sold" empty="Products with sales will appear here.">
          <BarsChart data={top} xKey="label" yKey="units" horizontal valueLabel="sold" />
        </ChartCard>
      </div>
      <div className="lm-d-grid2">
        <section className="lm-d-card"><div className="lm-d-card__head"><div><h2>Latest sales</h2><p>Recent customer orders</p></div><Link to="/dashboard/sales">All orders</Link></div>
          {sales.length === 0 ? <p className="lm-d-muted">No orders yet. New sales will appear here.</p> : sales.map((o) => <Link key={o._id} to="/dashboard/sales" className="lm-d-row"><span>{o.orderNumber}<small>{o.buyerName || "Buyer"} · {formatPrice(o.subtotal)}</small></span><StatusBadge status={o.status} /></Link>)}
        </section>
        <section className="lm-d-card"><div className="lm-d-card__head"><div><h2>Stock to watch</h2><p>Restock before items sell out</p></div><Link to="/dashboard/inventory">Inventory</Link></div>
          {low.length === 0 ? <p className="lm-d-muted">Your approved products are not running low.</p> : low.map((p, i) => <Link key={`${p._id}-${i}`} to="/dashboard/inventory" className="lm-d-row"><span>{p.title}<small>{[p.color, p.size].filter(Boolean).join(" · ") || "Standard"}</small></span><span className="lm-d-stock">{p.stock} left</span></Link>)}
        </section>
      </div>
    </>
  );
}

function AdminView({ data }) {
  const s = data.stats || {};
  const pending = data.pending || [];
  const ordersByDay = byDay(data.ordersByDay, "orders");
  const products = byStatus(data.productsByStatus);
  return (
    <>
      <div className="lm-d-welcome lm-d-welcome--admin">
        <div><span className="lm-d-eyebrow">MARKETPLACE CONTROL</span><h2>The marketplace, in focus.</h2><p>Monitor the money flow, resolve exceptions and keep the marketplace healthy.</p></div>
        <Link to="/dashboard/payments" className="lm-d-primary">Open transactions <span>→</span></Link>
      </div>
      <div className="lm-d-metrics lm-d-metrics--admin">
        <Metric label="Paid order value" value={formatPrice(s.paidVolume)} hint={`${n(s.paidOrders)} paid orders`} to="/dashboard/payments" icon="wallet" tone="green" />
        <Metric label="Awaiting approval" value={n(s.pendingProducts)} hint="Products to review" to="/dashboard/products" icon="approval" tone="amber" />
        <Metric label="Payout queue" value={n(s.pendingPayouts)} hint="Eligible or queued" to="/dashboard/payments" icon="walletCards" tone="blue" />
        <Metric label="Open disputes" value={n(s.openDisputes)} hint="Needs a decision" to="/dashboard/disputes" icon="shield" tone="rose" />
        <Metric label="Refund attention" value={n(s.refundsNeedingAttention)} hint="Failed or needs review" to="/dashboard/payments" icon="history" tone="red" />
        <Metric label="New users · 7 days" value={n(s.newUsers7d)} hint={`${n(s.activeStores)} active stores`} to="/dashboard/users" icon="users" tone="violet" />
      </div>
      <div className="lm-d-ops">
        <div className="lm-d-section-heading"><div><span className="lm-d-eyebrow">ACTION CENTRE</span><h2>What needs attention</h2></div><span>Live operational queues</span></div>
        <div className="lm-d-queue-grid">
          <QueueItem title="Product approvals" description="Review seller submissions" value={s.pendingProducts} to="/dashboard/products" tone="amber" icon="approval" />
          <QueueItem title="Seller payouts" description={`${n(s.heldPayouts)} currently held`} value={s.pendingPayouts} to="/dashboard/payments" tone="blue" icon="walletCards" />
          <QueueItem title="Dispute resolution" description="Open or being resolved" value={s.openDisputes} to="/dashboard/disputes" tone="rose" icon="shield" />
          <QueueItem title="Refund exceptions" description="Needs attention or retry" value={s.refundsNeedingAttention} to="/dashboard/payments" tone="red" icon="history" />
          <QueueItem title="Payout setup checks" description="Seller destination needs review" value={s.payoutSetupNeeded} to="/dashboard/sellers" tone="violet" icon="users" />
          <QueueItem title="Suspended stores" description={`${n(s.activeStores)} active stores`} value={s.suspendedStores} to="/dashboard/sellers" tone="slate" icon="store" />
        </div>
      </div>
      <div className="lm-d-grid2">
        <ChartCard title="Order activity" subtitle="Marketplace orders over the last 14 days" data={ordersByDay} xKey="day" yKey="orders" xLabel="Day" yLabel="Orders" valueLabel="orders" empty="No orders recorded in this period.">
          <TrendChart data={ordersByDay} xKey="day" yKey="orders" valueLabel="orders" yTickFormat={compactMoney} color="#8067bd" />
        </ChartCard>
        <ChartCard title="Product catalogue" subtitle={`${n(s.totalProducts)} products in the database`} data={products} xKey="label" yKey="count" xLabel="Review status" yLabel="Products" valueLabel="products" empty="No products have been submitted yet.">
          <BarsChart data={products} xKey="label" yKey="count" horizontal valueLabel="products" />
        </ChartCard>
      </div>
      <section className="lm-d-card"><div className="lm-d-card__head"><div><h2>Waiting for review</h2><p>Newest product submissions</p></div><Link to="/dashboard/products">Open approvals</Link></div>
        {pending.length === 0 ? <p className="lm-d-muted">Nothing to review. You're all caught up.</p> : pending.map((p) => <Link key={p._id} to="/dashboard/products" className="lm-d-row"><span>{p.title}<small>{p.seller ? `by ${p.seller} · ` : ""}{formatDate(p.createdAt)}</small></span><StatusBadge status="pending" /></Link>)}
      </section>
    </>
  );
}

export default function Overview() {
  const { user } = useAuth();
  const role = user?.role;
  const { data, loading, error, reload } = useFetch(getSummary, [role], { interval: 30000 });
  const name = user?.name || user?.firstName || user?.username || "";
  const subtitle = { buyer: "A clear view of your orders and shopping.", seller: "A clear view of your store and daily operations.", admin: "A clear view of marketplace performance and exceptions." }[role] || "";
  return (
    <div className={`lm-d lm-d--${role || "buyer"}`}>
      <PageHeader title={`${greeting()}${name ? `, ${name}` : ""}`} subtitle={subtitle} />
      {loading && <RowSkeleton rows={3} height={110} />}
      {!loading && error && <ErrorState onRetry={reload} />}
      {!loading && !error && data && (role === "seller" ? <SellerView data={data} /> : role === "admin" ? <AdminView data={data} /> : <BuyerView data={data} />)}
    </div>
  );
}
