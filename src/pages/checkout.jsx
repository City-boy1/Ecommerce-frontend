import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { axiosPrivate } from "../api/axios";
import { resolveCart, placeOrder, initializePayment } from "../services/orderService";
import { formatPrice, getImageUrl } from "../utils/productHelpers";
import { getOrCreateCheckoutAttempt, attachCheckoutOrder, clearCheckoutAttempt } from "../utils/checkoutIdempotency";
import StoreIdentity from "../components/shop/StoreIdentity";
import ProductImage from "../components/shop/ProductImage";
import "../css/tokens.css";
import "../css/shop.css";
import "../css/checkout.css";

const REGIONS = [
  "Greater Accra", "Ashanti", "Central", "Eastern", "Western", "Western North", "Volta", "Oti",
  "Northern", "Savannah", "North East", "Upper East", "Upper West", "Bono", "Bono East", "Ahafo",
];
const PHONE_RE = /^(\+233|0)\d{9}$/;

function CheckoutIcon({ name, size = 19 }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  const paths = {
    shield: <><path d="M12 3 20 6v5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-3Z" /><path d="m8.5 12 2.2 2.2 4.8-4.8" /></>,
    wallet: <><rect x="3" y="6" width="18" height="14" rx="2.5" /><path d="M3 9V6a2 2 0 0 1 2-2h13" /><path d="M16 13h5" /><circle cx="16" cy="13" r=".7" /></>,
    card: <><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M3 9h18M7 15h3" /></>
  };
  return <svg {...common}>{paths[name] || paths.shield}</svg>;
}

function FieldBox({ errors, name, label, hint, children }) {
  return (
    <div className={`lm-field ${errors[name] ? "has-error" : ""}`}>
      <label htmlFor={name}>{label}</label>
      {children}
      {errors[name] ? <div className="lm-err" role="alert">{errors[name]}</div> : hint ? <div className="lm-hint">{hint}</div> : null}
    </div>
  );
}

export default function Checkout() {
  const navigate = useNavigate();
  const { lines, ready: cartReady, syncCart } = useCart();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading");
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [profileSaveWarning, setProfileSaveWarning] = useState("");
  const [saveForNextTime, setSaveForNextTime] = useState(Boolean(user));
  const [errors, setErrors] = useState({});
  const idempotencyAttempt = useRef(null);

  // Prefilled from the buyer's saved profile (name, phone, address, delivery instructions).
  const [form, setForm] = useState(() => {
    const saved = user?.address && typeof user.address === "object" ? user.address : {};
    return {
      fullName: user?.name || "",
      phone: user?.phone || "",
      region: REGIONS.includes(saved.region) ? saved.region : "Greater Accra",
      city: saved.city || "",
      address: [saved.addressLine, saved.apartment].filter(Boolean).join(", "),
      notes: user?.deliveryInstructions || "",
      method: "mobile_money",
    };
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    if (!cartReady) return;
    if (!lines || lines.length === 0) {
      setStatus("empty");
      return;
    }
    let cancelled = false;
    resolveCart(lines)
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setStatus("ready");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
    }, [cartReady, lines]);

  if (status === "loading") {
    return <div className="lm-page"><div className="lm-wrap"><div className="lm-two"><div className="lm-skel" style={{ height: 420 }} /><div className="lm-skel" style={{ height: 300 }} /></div></div></div>;
  }
  if (status === "empty" || status === "error") {
    return (
      <div className="lm-page"><div className="lm-wrap">
        <div className="lm-empty">
          <h3>{status === "empty" ? "Your cart is empty" : "We couldn't load checkout"}</h3>
          <p>{status === "empty" ? "Add something before checking out." : "Please go back to your cart and try again."}</p>
          <Link to={status === "empty" ? "/shop" : "/cart"} className="lm-btn">{status === "empty" ? "Go to shop" : "Back to cart"}</Link>
        </div>
      </div></div>
    );
  }

  const resolvedLines = data.groups.flatMap((group) => group.lines || []);
  const hasUnavailable = resolvedLines.some((line) => line.unavailable);
  const hasPriceChanges = resolvedLines.some((line) =>
    line.priceAtSelection != null && Math.round(line.priceAtSelection * 100) !== Math.round(line.unitPrice * 100)
  );
  const groups = data.groups.map((g) => ({ ...g, lines: (g.lines || []).filter((l) => !l.unavailable) })).filter((g) => g.lines.length);
  const subtotal = groups.reduce((s, g) => s + g.lines.reduce((t, l) => t + l.unitPrice * l.quantity, 0), 0);
  const delivery = typeof data.deliveryFee === "number" ? data.deliveryFee : null;
  const baseTotal = subtotal + (delivery || 0);
  const baseCents = Math.round(baseTotal * 100);
  const processingFee = baseCents > 0 ? Math.ceil((baseCents * 195) / 9805) / 100 : 0;
  const total = baseTotal + processingFee;

  const validate = () => {
    const e = {};
    if (form.fullName.trim().length < 2) e.fullName = "Enter your full name";
    if (!PHONE_RE.test(form.phone.replace(/\s/g, ""))) e.phone = "Enter a valid Ghana number, e.g. 024 123 4567";
    if (!form.city.trim()) e.city = "Enter your town or city";
    if (form.address.trim().length < 5) e.address = "Enter a delivery address";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError("");
    setProfileSaveWarning("");
    if (!validate()) {
      document.querySelector(".has-error input, .has-error select")?.focus();
      return;
    }
    setSubmitting(true);
    try {
      if (user && saveForNextTime) {
        try {
          await axiosPrivate.patch("/users/me", {
            name: form.fullName.trim(),
            phone: form.phone.replace(/\s/g, ""),
            address: { addressLine: form.address.trim(), apartment: "", city: form.city.trim(), region: form.region },
            deliveryInstructions: form.notes.trim(),
          });
        } catch {
          setProfileSaveWarning("Your order can continue, but we couldn't update your saved delivery details.");
        }
      }
      // CartContext saves are queued; flush them before the API reads the DB cart.
      await syncCart();
      const attempt = getOrCreateCheckoutAttempt(user?._id || user?.id, lines);
      idempotencyAttempt.current = attempt;
      const order = await placeOrder({
        idempotencyKey: attempt.key,
        address: { fullName: form.fullName.trim(), region: form.region, city: form.city.trim(), line1: form.address.trim(), notes: form.notes.trim() },
        phone: form.phone.replace(/\s/g, ""),
        payment: { method: form.method },
      });
      const orderId = order._id || order.id;
      attachCheckoutOrder(attempt, orderId);
      let authorizationUrl = order.authorizationUrl || "";
      if (!authorizationUrl && orderId) {
        const payment = await initializePayment(orderId);
        if (payment.paymentStatus === "paid") {
          clearCheckoutAttempt(attempt);
          navigate(`/orders/${orderId}/confirmation`, { replace: true });
          return;
        }
        authorizationUrl = payment.authorizationUrl || "";
      }
      if (!authorizationUrl) {
        throw new Error("Your order was saved, but Paystack has not returned a checkout link. Please try again.");
      }
      window.location.assign(authorizationUrl);
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || "We couldn't start payment. Your order is saved if it was already created. Please try again.";
      if (err?.response?.status === 409 && /checkout has already ended/i.test(message) && idempotencyAttempt.current) {
        clearCheckoutAttempt(idempotencyAttempt.current);
        idempotencyAttempt.current = null;
        setServerError("Your previous checkout expired. Your cart is still here; click Pay again to start a fresh checkout.");
      } else {
        setServerError(message);
      }
      setSubmitting(false);
    }
  };


  return (
    <div className="lm-page lm-checkout-page">
      <div className="lm-wrap lm-checkout-wrap">
        <div className="lm-checkout-top">
          <div className="lm-steps"><Link to="/cart" style={{ color: "inherit" }}>Cart</Link><i /><b>Checkout</b><i /><span>Confirmation</span></div>
          <h1 className="lm-h1">Complete your order</h1>
        </div>

        <form className="lm-two lm-checkout-grid" onSubmit={submit} noValidate>
          <div className="lm-stack">
            <section className="lm-panel">
              <div className="lm-panel__head"><span className="lm-checkout-step">01</span><h2>Delivery address</h2></div>
              <div className="lm-panel__body lm-form">
                <div className="lm-form-2">
                  <FieldBox errors={errors} name="fullName" label="Full name">
                    <input id="fullName" className="lm-input" value={form.fullName} onChange={set("fullName")} autoComplete="name" />
                  </FieldBox>
                  <FieldBox errors={errors} name="phone" label="Phone number" hint="The rider will call this number">
                    <input id="phone" className="lm-input" value={form.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" placeholder="024 123 4567" />
                  </FieldBox>
                </div>
                <div className="lm-form-2">
                  <FieldBox errors={errors} name="region" label="Region">
                    <select id="region" className="lm-select" value={form.region} onChange={set("region")}>
                      {REGIONS.map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </FieldBox>
                  <FieldBox errors={errors} name="city" label="Town / city">
                    <input id="city" className="lm-input" value={form.city} onChange={set("city")} autoComplete="address-level2" />
                  </FieldBox>
                </div>
                <FieldBox errors={errors} name="address" label="Address" hint="Street, house number or GhanaPost GPS code">
                  <input id="address" className="lm-input" value={form.address} onChange={set("address")} autoComplete="street-address" />
                </FieldBox>
                <FieldBox errors={errors} name="notes" label="Delivery instructions (optional)">
                  <input id="notes" className="lm-input" value={form.notes} onChange={set("notes")} placeholder="Landmark or directions for the rider" />
                </FieldBox>
              </div>
              {user && <label className="lm-checkout-save"><input type="checkbox" checked={saveForNextTime} onChange={(e) => setSaveForNextTime(e.target.checked)} /><span><strong>Save these details for next time</strong><small>Use this delivery information automatically on your next order.</small></span></label>}
            </section>

            <section className="lm-panel">
              <div className="lm-panel__head"><span className="lm-checkout-step">02</span><h2>Payment method</h2></div>
              <div className="lm-panel__body lm-form">
                <div className="lm-checkout-provider"><span className="lm-checkout-provider__icon"><CheckoutIcon name="shield" size={17} /></span><span>Secure payment by Paystack</span></div>
                <div className="lm-pay" role="radiogroup" aria-label="Payment method">
                  <label>
                    <input type="radio" name="method" checked={form.method === "mobile_money"} onChange={() => setForm((f) => ({ ...f, method: "mobile_money" }))} />
                    <span className="lm-pay__copy"><span className="lm-pay__icon"><CheckoutIcon name="wallet" /></span><span>Mobile Money<small>MTN, Telecel or AirtelTigo</small></span></span>
                  </label>
                  <label>
                    <input type="radio" name="method" checked={form.method === "card"} onChange={() => setForm((f) => ({ ...f, method: "card" }))} />
                    <span className="lm-pay__copy"><span className="lm-pay__icon"><CheckoutIcon name="card" /></span><span>Card<small>Visa or Mastercard</small></span></span>
                  </label>
                </div>
              </div>
            </section>
          </div>

          <aside className="lm-panel lm-summary" aria-label="Order summary">
            <div className="lm-panel__head"><h2>Order summary</h2><span className="lm-summary-count">{groups.reduce((n, g) => n + g.lines.reduce((q, l) => q + l.quantity, 0), 0)} items</span></div>
            <div className="lm-panel__body">
              {(hasUnavailable || hasPriceChanges) && (
                <div className="lm-alert lm-alert--warn" role="alert" style={{ marginBottom: 14 }}>
                  {hasUnavailable
                    ? "Some cart items are no longer available. Return to your cart to remove them."
                    : "A product price changed. Return to your cart to review and accept the updated price before paying."}
                  {" "}<Link to="/cart">Review cart</Link>
                </div>
              )}
              {groups.map((g, gi) => (
                <div key={g.store?._id || gi}>
                  <div className="lm-group-title"><StoreIdentity store={g.store} className="lm-checkout-store-mark" /><span>{g.store?.name || "Independent seller"}</span></div>
                  {g.lines.map((l) => (
                    <div key={`${l.productId}|${l.color}|${l.size}`} className="lm-mini-item">
                      <ProductImage src={l.image ? getImageUrl(l.image, 160) : ""} alt={l.title} className="lm-checkout-product-image" />
                      <div>{l.title}<small>{[l.color, l.size].filter(Boolean).join(" · ")} · Qty {l.quantity}</small></div>
                      <strong>{formatPrice(l.unitPrice * l.quantity)}</strong>
                    </div>
                  ))}
                </div>
              ))}
              <div style={{ marginTop: 14 }}>
                <div className="lm-sum-row"><span>Items</span><span>{formatPrice(subtotal)}</span></div>
                <div className="lm-sum-row"><span>Delivery</span><span>{delivery == null ? "Confirmed on order" : delivery === 0 ? "Free" : formatPrice(delivery)}</span></div>
                <div className="lm-sum-row"><span>Payment processing</span><span>{formatPrice(processingFee)}</span></div>
                <div className="lm-sum-total"><span>Total</span><span>{formatPrice(total)}</span></div>
                <p className="lm-checkout-fee-note">Paystack processing fees are non-refundable.</p>
              </div>
              {groups.length > 1 && <div className="lm-alert lm-alert--info" style={{ marginTop: 14, fontSize: 13 }}>Ships separately from {groups.length} sellers.</div>}
              {profileSaveWarning && <div className="lm-alert lm-alert--info" role="status" style={{ marginTop: 14 }}>{profileSaveWarning}</div>}
              {serverError && <div className="lm-alert lm-alert--danger" role="alert" style={{ marginTop: 14 }}>{serverError}</div>}
              <button type="submit" className="lm-btn lm-btn--block" style={{ marginTop: 18 }} disabled={submitting || hasUnavailable || hasPriceChanges || groups.length === 0}>
                {submitting ? "Placing order…" : `Pay ${formatPrice(total)}`}
              </button>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}