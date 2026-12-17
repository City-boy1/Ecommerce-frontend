import { Link, useParams } from "react-router-dom";
import { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { getOrder, initializePayment } from "../services/orderService";
import { PageHeader, StatusBadge, OrderTimeline, EmptyState, RowSkeleton, ErrorState } from "../components/dashboard/ui";
import DeliveryConfirm from "../components/dashboard/DeliveryConfirm";
import { deriveOrderStatus } from "../utils/orderStatus";
import { formatDate } from "../utils/dateHelpers";
import { formatPrice, getImageUrl } from "../utils/productHelpers";
import "../css/tokens.css";
import "../css/shop.css";
import "../css/dashboardUi.css";
import "../css/orderDetail.css";

const METHOD_LABEL = { mobile_money: "Mobile Money", card: "Card" };
const PAYMENT_LABEL = { paid: "Paid", pending: "Pending", failed: "Failed", refunded: "Refunded" };

// getOrder may return { order } or the order itself, so accept both
const load = (id) => getOrder(id).then((d) => d?.order || d);

export default function OrderDetail() {
  const { id } = useParams();
  const [retryingPayment, setRetryingPayment] = useState(false);
  const [paymentRetryMessage, setPaymentRetryMessage] = useState("");
  const { data: order, loading, error, reload } = useFetch(() => load(id), [id], { interval: 45000 });

  if (loading && !order) {
    return (
      <div className="lm-d lm-od">
        <RowSkeleton rows={3} height={140} />
      </div>
    );
  }

  if (error && !order) {
    const notFound = error?.response?.status === 404;
    return (
      <div className="lm-d lm-od">
        {notFound ? (
          <EmptyState
            title="Order not found"
            text="This order doesn't exist, or it belongs to another account."
            action={<Link to="/dashboard/orders" className="lm-btn">Go to my orders</Link>}
          />
        ) : (
          <ErrorState onRetry={reload} />
        )}
      </div>
    );
  }

  if (!order) return null;

  const subs = order.subOrders || [];
  const status = order.status || deriveOrderStatus(subs);
  const addr = order.address || {};
  const pay = order.payment || {};
  const continuePayment = async () => {
    if (retryingPayment) return;
    setRetryingPayment(true); setPaymentRetryMessage("");
    try {
      const result = await initializePayment(id);
      if (result.paymentStatus === "paid") { await reload(); setPaymentRetryMessage("Payment confirmed by Paystack."); }
      else if (result.authorizationUrl) window.location.assign(result.authorizationUrl);
      else setPaymentRetryMessage("Paystack has not returned a payment link yet. Please try again shortly.");
    } catch (err) { setPaymentRetryMessage(err?.response?.data?.message || "We couldn't continue payment. If you may already have paid, contact support before trying again."); }
    finally { setRetryingPayment(false); }
  };

  return (
    <div className="lm-d lm-od">
      <p className="lm-od__back">
        <Link to="/dashboard/orders">← Back to my orders</Link>
      </p>

      <PageHeader title={`Order ${order.orderNumber}`} subtitle={`Placed on ${formatDate(order.createdAt)}`} actions={pay.status === "pending" ? <button className="lm-btn lm-btn--sm" disabled={retryingPayment} onClick={continuePayment}>{retryingPayment ? "Connecting…" : "Continue payment"}</button> : null} />
      {paymentRetryMessage && <p className="lm-order__meta" role="status">{paymentRetryMessage}</p>}
      {pay.status === "pending" && <p className="lm-order__meta">Payment is not confirmed yet. Sellers will only process this order after Paystack confirms payment.</p>}

      <section className="lm-d-card lm-od__summary" aria-label="Order summary">
        <div className="lm-od__summary-status">
          <span className="lm-od__label">Order status</span>
          <StatusBadge status={status} />
        </div>
        <div className="lm-od__summary-total">
          <span className="lm-od__label">Order total</span>
          <strong>{formatPrice(order.payment?.amount ?? order.grandTotal)}</strong>
        </div>
        <div className="lm-od__summary-sellers">
          <span className="lm-od__label">Fulfilled by</span>
          <strong>{subs.length} {subs.length === 1 ? "seller" : "sellers"}</strong>
        </div>
      </section>

      {subs.map((so) => (
        <section key={so._id} className="lm-d-card lm-sub">
          <div className="lm-sub__top">
            <span className="lm-sub__store">{so.store?.name || "Seller"}</span>
            <StatusBadge status={so.status} />
          </div>

          <OrderTimeline status={so.status} timeline={so.timeline} />

          <div className="lm-items">
            {(so.items || []).map((it, i) => (
              <div key={i} className="lm-item">
                <img src={getImageUrl(it.image, 480)} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
                <div>
                  {it.product ? <Link to={`/products/${it.product}`}>{it.title}</Link> : it.title}
                  <small>{[...Object.entries(it.attributes || {}).map(([key, value]) => key.replace(/_/g, " ") + ": " + value), it.color, it.size].filter(Boolean).join(" · ") || "Standard"} · Qty {it.quantity}</small>
                </div>
                <strong>{formatPrice(it.lineTotal ?? it.unitPrice * it.quantity)}</strong>
              </div>
            ))}
          </div>

          <div className="lm-od__row">
            <span>Items from this seller</span>
            <strong>{formatPrice(so.subtotal)}</strong>
          </div>

          {so.status === "confirmed" && so.cancelRequest?.status === "pending" && (
            <p className="lm-order__meta">
              You asked to cancel this. The seller has until {formatDate(so.cancelRequest.autoApproveAt)} to answer.
            </p>
          )}
          {so.status === "confirmed" && so.cancelRequest?.status === "refused" && (
            <p className="lm-order__meta">The seller refused your cancellation request: {so.cancelRequest.respondNote}</p>
          )}
          {so.status === "cancelled" && (
            <p className="lm-order__meta">
              Cancelled by {so.cancelledBy?.name || (so.cancelledByRole ? so.cancelledByRole[0].toUpperCase() + so.cancelledByRole.slice(1) : "Unknown")}{so.cancelledBy?.email ? ` (${so.cancelledBy.email})` : ""}{so.cancelledAt ? ` · ${formatDate(so.cancelledAt)}` : ""}{so.cancellationReason ? ` · Reason: ${so.cancellationReason}` : ""}
            </p>
          )}

          <div className="lm-sub__actions">
            {["placed", "confirmed"].includes(so.status) && (
              <Link to={`/dashboard/orders?order=${order._id}`} className="lm-btn lm-btn--ghost lm-btn--sm">
                Cancel or manage in my orders
              </Link>
            )}
            {so.status === "delivered" &&
              (so.items || []).filter((it) => it.product).map((it) => (
                <Link key={it.product} to={`/products/${it.product}#reviews`} className="lm-btn lm-btn--ghost lm-btn--sm">
                  {subs.length === 1 && (so.items || []).length === 1 ? "Review your purchase" : `Review: ${it.title}`}
                </Link>
              ))}
          </div>

          <div className="lm-od__row">
            <span>Seller settlement</span>
            <strong>{so.payoutStatus === "test_completed" ? "Test transfer completed (no real money)" : so.payoutStatus === "paid" ? "Paid" : so.payoutStatus === "cancelled" ? "Cancelled · refund completed" : so.payoutStatus === "eligible" ? "Eligible after receipt confirmation" : so.payoutStatus === "held" ? "On hold" : "Not yet eligible"}</strong>
          </div>
          {so.dispute?.resolution && <p className="lm-order__meta">Dispute decision: {String(so.dispute.resolution.outcome || so.dispute.status).replace(/_/g, " ")} {Number(so.dispute.resolution.refundAmount || 0) > 0 ? "· Refund " + formatPrice(so.dispute.resolution.refundAmount) : ""} {so.dispute.resolution.returnRequired ? "· Product return: " + String(so.dispute.resolution.returnDirection || "").replace(/_/g, " ") : ""} {so.dispute.resolution.returnNote || ""}</p>}
          {(so.refundRecords || []).length > 0 && (
            <div className="lm-od__refund-seller">
              <strong>Refund for this seller</strong>
              {(so.refundRecords || []).map((refund) => (
                <div className="lm-od__row" key={refund.reference}>
                  <span>{formatPrice(refund.buyerRefundAmount)} · {String(refund.status || "pending").replace(/_/g, " ")}</span>
                  <small>{refund.status === "processed" ? "Money returned and confirmed." : refund.status === "failed" ? "Refund could not be completed. LUMORA will follow up." : refund.status === "needs_attention" ? "LUMORA is checking the provider response. The amount is reserved and will not be sent twice." : "Your refund is being processed to your original payment method. You do not need to place another request."}</small>
                </div>
              ))}
            </div>
          )}
          {so.status === "cancelled" && !(so.refundRecords || []).length && pay.status === "paid" && (
            <p className="lm-order__meta">This seller order was cancelled. LUMORA is automatically returning this seller portion to your original payment method. Other seller orders in this purchase continue normally.</p>
          )}
          <DeliveryConfirm orderId={order._id} subOrder={so} onChanged={reload} />
        </section>
      ))}

      {(order.refunds || []).length > 0 && (
        <section className="lm-d-card lm-od__info-card lm-od__refunds" aria-label="Refund history">
          <div className="lm-od__card-head"><h3>Refund updates</h3><span>{order.refunds.length} {order.refunds.length === 1 ? "record" : "records"}</span></div>
          <div className="lm-od__refund-body">
            <div className="lm-od__row"><span>Total refunded</span><strong>{formatPrice(pay.refundedAmount || 0)}</strong></div>
            {(order.refunds || []).map((refund) => (
              <article className="lm-od__refund-row" key={refund.reference}>
                <div><strong>{formatPrice(refund.amount)}</strong><span className={`lm-od__refund-state lm-od__refund-state--${refund.status}`}>{String(refund.status || "pending").replace(/_/g, " ")}</span></div>
                <p>{refund.reason || "Refund update"}</p>
                {refund.initiatedAt && <small>Requested {formatDate(refund.initiatedAt)}</small>}
                {refund.processedAt && <small>Confirmed by Paystack {formatDate(refund.processedAt)}</small>}
                {(refund.sellerAllocations || []).map((allocation, index) => (
                  <small key={index}>{allocation.storeName}: {formatPrice(allocation.amount)} of product value</small>
                ))}
                {Number(refund.deliveryAmount || 0) > 0 && <small>Delivery refund: {formatPrice(refund.deliveryAmount)}</small>}
              </article>
            ))}
            <p className="lm-order__meta">A refund is complete only when Paystack confirms it. Pending or processing refunds are not yet counted as money returned.</p>
          </div>
        </section>
      )}
      <div className="lm-od__grid">
        <section className="lm-d-card lm-od__info-card lm-od__delivery">
          <div className="lm-od__card-head"><h3>Delivery details</h3><span>Shipping address</span></div>
          <p>
            <strong>{addr.fullName}</strong>
            <br />
            {[addr.line1, addr.city, addr.region].filter(Boolean).join(", ")}
            {order.phone && (
              <>
                <br />
                {order.phone}
              </>
            )}
          </p>
          {addr.notes && <p className="lm-order__meta">Note: {addr.notes}</p>}
        </section>

        <section className="lm-d-card lm-od__info-card lm-od__payment">
          <div className="lm-od__card-head"><h3>Payment details</h3><span>Checkout summary</span></div>
          <div className="lm-od__row">
            <span>Method</span>
            <strong>
              {METHOD_LABEL[pay.method] || pay.method || "-"}
              {pay.network ? ` · ${pay.network}` : ""}
              {pay.momoLast4 ? ` ····${pay.momoLast4}` : ""}
            </strong>
          </div>
          <div className="lm-od__row">
            <span>Status</span>
            <strong><span className={`lm-od__payment-state lm-od__payment-state--${pay.status || "unknown"}`}>{PAYMENT_LABEL[pay.status] || pay.status || "Unknown"}</span></strong>
          </div>
          {pay.paidAt && (
            <div className="lm-od__row">
              <span>Paid on</span>
              <strong>{formatDate(pay.paidAt)}</strong>
            </div>
          )}
          {pay.reference && (
            <div className="lm-od__row">
              <span>Reference</span>
              <strong className="lm-od__reference">{pay.reference}</strong>
            </div>
          )}
          {pay.provider === "simulated" && <p className="lm-order__meta">Test mode: no real money was charged.</p>}

          <hr className="lm-od__hr" />
          <div className="lm-od__row">
            <span>Items</span>
            <strong>{formatPrice(order.itemsTotal)}</strong>
          </div>
          <div className="lm-od__row">
            <span>Delivery</span>
            <strong>{order.deliveryFee ? formatPrice(order.deliveryFee) : "Confirmed on order"}</strong>
          </div>
          <div className="lm-od__row">
            <span>Paystack processing fee</span>
            <strong>{formatPrice(order.payment?.processingFee || 0)}</strong>
          </div>
          <div className="lm-od__row lm-od__row--total">
            <span>Total</span>
            <strong>{formatPrice(order.payment?.amount ?? order.grandTotal)}</strong>
          </div>
        </section>
      </div>
    </div>
  );
}