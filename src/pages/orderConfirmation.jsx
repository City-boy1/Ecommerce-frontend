import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { getOrder, verifyOrderPayment, initializePayment } from "../services/orderService";
import { useCart } from "../context/CartContext";
import { clearCheckoutAttemptForOrder } from "../utils/checkoutIdempotency";
import { formatPrice, getImageUrl } from "../utils/productHelpers";
import "../css/tokens.css";
import "../css/shop.css";
import "../css/checkout.css";

const STATUS_LABEL = { placed: "Order placed", confirmed: "Confirmed", packed: "Packed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
const STATUS_CLASS = { delivered: "lm-badge--ok", cancelled: "lm-badge--danger", placed: "lm-badge--warn" };

export default function OrderConfirmation() {
  const { id } = useParams();
  const { refreshCart } = useCart();
  const [searchParams] = useSearchParams();
  const reference = searchParams.get("reference") || "";
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState("loading");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [retryingPayment, setRetryingPayment] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let current = await getOrder(id);
        if (cancelled) return;
        setOrder(current);
        if (["paid", "cancelled"].includes(current.payment?.status)) clearCheckoutAttemptForOrder(id);
        if (current.payment?.status === "paid") await refreshCart().catch(() => {});

        if (reference && current.payment?.status !== "paid") {
          try {
            const verified = await verifyOrderPayment(id, reference);
            if (cancelled) return;
            if (verified.paymentStatus === "paid") {
              current = await getOrder(id);
              setOrder(current);
              clearCheckoutAttemptForOrder(id);
              await refreshCart().catch(() => {});
              setPaymentMessage("Payment confirmed by Paystack.");
            }
          } catch (error) {
            if (cancelled) return;
            setPaymentMessage(error?.response?.data?.message || "Payment is not confirmed yet. You can return to this page after completing payment.");
          }
        }
        if (!cancelled) setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    let attempts = 0;
    const poll = setInterval(async () => {
      if (cancelled || attempts >= 12) { clearInterval(poll); return; }
      attempts += 1;
      try {
        const latest = await getOrder(id);
        if (cancelled) return;
        setOrder(latest);
        if (latest.payment?.status === "paid") {
          clearCheckoutAttemptForOrder(id);
          setPaymentMessage("Payment confirmed by Paystack.");
          await refreshCart().catch(() => {});
          clearInterval(poll);
        }
      } catch { /* keep the last known order state; the buyer can refresh */ }
    }, 5000);
    return () => { cancelled = true; clearInterval(poll); };
  }, [id, reference, refreshCart]);

  const retryPayment = async () => {
    if (retryingPayment) return;
    setRetryingPayment(true);
    setPaymentMessage("");
    try {
      const result = await initializePayment(id);
      if (result.paymentStatus === "paid") {
        clearCheckoutAttemptForOrder(id);
        const latest = await getOrder(id);
        setOrder(latest);
        await refreshCart().catch(() => {});
        setPaymentMessage("Payment confirmed by Paystack.");
      } else if (result.authorizationUrl) {
        window.location.assign(result.authorizationUrl);
      } else {
        setPaymentMessage("Paystack has not returned a payment link yet. Please try again shortly.");
      }
    } catch (error) {
      setPaymentMessage(error?.response?.data?.message || "We couldn't restart payment. Please contact support if you may already have paid.");
    } finally {
      setRetryingPayment(false);
    }
  };

  if (status === "loading") return <div className="lm-page"><div className="lm-wrap"><div className="lm-confirm"><div className="lm-skel" style={{ height: 360 }} /></div></div></div>;
  if (status === "error") {
    return (
      <div className="lm-page"><div className="lm-wrap"><div className="lm-empty">
        <h3>We couldn't find that order</h3>
        <p>Check My orders to see all your purchases.</p>
        <Link to="/dashboard/orders" className="lm-btn">My orders</Link>
      </div></div></div>
    );
  }

  const subOrders = order.subOrders || [];
  const addr = order.address || {};
  const pay = order.payment || {};
  const isPaid = pay.status === "paid";
  const isExpired = pay.status === "cancelled";

  return (
    <div className="lm-page">
      <div className="lm-wrap">
        <div className="lm-confirm">
          <div className="lm-confirm__hero">
            <div className="lm-tick" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </div>
            <h1 className="lm-h1">{isPaid ? "Payment confirmed" : isExpired ? "Payment session expired" : "Order awaiting payment"}</h1>
            <p className="lm-sub">{isPaid ? "Paystack has verified your payment. Each seller will process their part of the order." : isExpired ? "This checkout expired before payment was confirmed. Your reserved stock has been released. Return to your cart to place a fresh order." : "Your order has been saved, but the payment is not confirmed yet. Sellers should not process it until payment is verified."}</p>
            {paymentMessage && <p className="lm-secure" role="status">{paymentMessage}</p>}
            {!isPaid && !isExpired && <button type="button" className="lm-btn lm-btn--sm" onClick={retryPayment} disabled={retryingPayment}>{retryingPayment ? "Connecting to Paystack…" : "Continue to payment"}</button>}
            {isExpired && <Link to="/cart" className="lm-btn lm-btn--sm">Return to cart</Link>}
            <span className="lm-confirm__no">{order.orderNumber}</span>
          </div>

          <div className="lm-stack">
            {subOrders.map((so) => (
              <section key={so._id} className="lm-panel">
                <div className="lm-panel__head lm-storebar">
                  <span className="lm-storebar__logo">
                    {so.store?.logo ? <img src={getImageUrl(so.store.logo)} alt="" /> : (so.store?.name || "S").slice(0, 1).toUpperCase()}
                  </span>
                  <h2>Shipped by {so.store?.name || "seller"}</h2>
                  <span className={`lm-badge ${STATUS_CLASS[so.status] || ""}`} style={{ marginLeft: "auto" }}>{STATUS_LABEL[so.status] || so.status}</span>
                </div>
                <div className="lm-panel__body">
                  {so.items.map((it, i) => (
                    <div key={i} className="lm-mini-item">
                      <img src={getImageUrl(it.image)} alt="" />
                      <div>{it.title}<small>{[it.color, it.size].filter(Boolean).join(" · ")} · Qty {it.quantity}</small></div>
                      <strong>{formatPrice(it.lineTotal ?? it.unitPrice * it.quantity)}</strong>
                    </div>
                  ))}
                  <div className="lm-sum-row" style={{ marginTop: 8 }}><span>Seller subtotal</span><span>{formatPrice(so.subtotal)}</span></div>
                </div>
              </section>
            ))}

            <div className="lm-form-2">
              <section className="lm-panel"><div className="lm-panel__head"><h2>Delivering to</h2></div>
                <div className="lm-panel__body" style={{ fontSize: 14, lineHeight: 1.6 }}>
                  <strong>{addr.fullName}</strong><br />{addr.line1}<br />{[addr.city, addr.region].filter(Boolean).join(", ")}<br />{order.phone}
                </div>
              </section>
              <section className="lm-panel"><div className="lm-panel__head"><h2>Payment</h2></div>
                <div className="lm-panel__body">
                  <div className="lm-sum-row"><span>Items</span><span>{formatPrice(order.itemsTotal)}</span></div>
                  <div className="lm-sum-row"><span>Delivery</span><span>{order.deliveryFee ? formatPrice(order.deliveryFee) : "Free"}</span></div>
                  <div className="lm-sum-row"><span>Paystack processing fee</span><span>{formatPrice(pay.processingFee || 0)}</span></div>
                  <div className="lm-sum-total"><span>Total</span><span>{formatPrice(order.payment?.amount ?? order.grandTotal)}</span></div>
                  <p className="lm-secure" style={{ textAlign: "left" }}>
                    {(pay.method || "").replace("_", " ")} · {isPaid ? "Paid" : "Awaiting payment"}
                  </p>
                </div>
              </section>
            </div>
          </div>

          <div className="lm-actions">
            <Link to={isExpired ? "/cart" : "/dashboard/orders"} className="lm-btn">{isPaid ? "Track my order" : isExpired ? "Back to cart" : "View order status"}</Link>
            <Link to="/shop" className="lm-btn lm-btn--ghost">Continue shopping</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
