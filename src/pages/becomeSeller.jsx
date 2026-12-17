import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotify } from "../hooks/useNotify";
import { applyAsSeller } from "../services/accountService";
import "../css/tokens.css";
import "../css/becomeSeller.css";

const DRAFT_KEY = "lumora:sellerDraft";
const STEPS = ["Overview", "Your store", "Agreement", "Review"];
const EMPTY = { name: "", description: "", address: "", agreeTerms: false, agreeAccuracy: false, confirm: false };

const COMMITMENTS = [
  "Sell only genuine products that I am legally allowed to sell in Ghana.",
  "Describe products honestly, with accurate photos, prices and stock levels.",
  "Confirm, pack and ship orders promptly, and keep buyers updated.",
  "Handle cancellations and returns fairly, following Lumora's marketplace rules.",
  "Not sell counterfeit, stolen, illegal or prohibited items.",
];

function readDraft() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "{}");
    return {
      ...EMPTY,
      name: typeof saved.name === "string" ? saved.name : "",
      description: typeof saved.description === "string" ? saved.description : "",
      address: typeof saved.address === "string" ? saved.address : "",
    };
  } catch {
    return EMPTY;
  }
}

function validate(step, f) {
  const e = {};
  if (step === 1) {
    if (f.name.trim().length < 3) e.name = "Store name must be at least 3 characters.";
    else if (f.name.trim().length > 60) e.name = "Store name must be 60 characters or fewer.";
    // Description is optional here; it can be added later on the My store page.
    if (f.description.trim().length > 500) e.description = "Keep the description under 500 characters.";
    if (f.address.trim().length < 5) e.address = "Enter the town or area where you operate from.";
  }
  if (step === 2) {
    if (!f.agreeTerms) e.agreeTerms = "You need to accept the seller commitments to continue.";
    if (!f.agreeAccuracy) e.agreeAccuracy = "Please confirm your details are accurate.";
  }
  if (step === 3 && !f.confirm) e.confirm = "Tick the box to confirm you want to open a store.";
  return e;
}

function Stepper({ step }) {
  return (
    <ol className="bs-stepper" aria-label="Progress">
      {STEPS.map((label, i) => (
        <li key={label} className={i === step ? "is-current" : i < step ? "is-done" : ""} aria-current={i === step ? "step" : undefined}>
          <span className="bs-dot">{i < step ? "✓" : i + 1}</span>
          <span className="bs-step-label">{label}</span>
        </li>
      ))}
    </ol>
  );
}

function Field({ id, label, hint, error, children }) {
  return (
    <div className={`bs-field ${error ? "has-error" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <small>{hint}</small>}
      {error && <small className="bs-error" role="alert">{error}</small>}
    </div>
  );
}

function Check({ id, checked, onChange, error, children }) {
  return (
    <div className={`bs-check ${error ? "has-error" : ""}`}>
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <label htmlFor={id}>{children}</label>
      {error && <small className="bs-error" role="alert">{error}</small>}
    </div>
  );
}

export default function BecomeSeller() {
  const { user } = useAuth();
  const notify = useNotify();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(readDraft);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState("");
  const [result, setResult] = useState(null); // set when the store was created

  // Keep the draft (without the confirmation ticks) so a refresh doesn't lose their work.
  useEffect(() => {
    if (result) return;
    try {
      const rest = { ...form };
      delete rest.agreeTerms;
      delete rest.agreeAccuracy;
      delete rest.confirm;
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(rest));
    } catch {
      /* storage unavailable: fine */
    }
  }, [form, result]);

  useEffect(() => {
    window.scrollTo?.({ top: 0 });
  }, [step]);

  // Existing sellers already have a store. Admins can't sell. (Not while showing the success screen.)
  if (!result && user?.role === "seller") return <Navigate to="/dashboard/store" replace />;
  if (user?.role === "admin") return <Navigate to="/dashboard" replace />;

  const set = (key) => (e) => {
    const value = e?.target ? e.target.value : e;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  function next() {
    const e = validate(step, form);
    setErrors(e);
    if (Object.keys(e).length === 0) setStep((s) => s + 1);
  }

  async function submit() {
    const e = validate(3, form);
    setErrors(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    setServerError("");
    try {
      const data = await applyAsSeller({
        name: form.name.trim(),
        description: form.description.trim(),
        address: form.address.trim(),
        acceptedTerms: true,
      });
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore */
      }
      setResult(data);
      notify.success("Your store is open.");
    } catch (err) {
      const msg = err?.response?.data?.message || "We couldn't open your store. Please try again.";
      setServerError(msg);
      notify.error(msg);
    } finally {
      setBusy(false);
    }
  }

  /* ---------- Success ---------- */
  if (result) {
    const storeName = result.store?.name || form.name;
    return (
      <main className="bs-page">
        <div className="bs-wrap bs-done">
          <span className="bs-tick" aria-hidden="true">✓</span>
          <span className="bs-eyebrow">WELCOME, SELLER</span>
          <h1>{storeName} is open.</h1>
          <p className="bs-lead">
            Your account is now a seller account. You'll find your store tools in your dashboard, and you
            can still shop with the same login.
          </p>

          {result.launchPromotion?.enrolled && <section className="bs-launch-offer bs-launch-offer--success">
            <span>FOUNDING SELLER BOOST</span>
            <strong>Your launch reward is reserved.</strong>
            <p>Receive up to GHS 42 in waived Lumora commission on each of your first five completed orders.</p>
            <small>Counted when each buyer confirms receipt. Cancelled orders do not use a reward.</small>
          </section>}

          <ol className="bs-next">
            <li><strong>Secure your payouts</strong><span>Add and confirm your bank or Mobile Money details. Products cannot go live until payout details are set.</span></li>
            <li><strong>Finish your store and list a product</strong><span>Add your logo, product photos, accurate details, price and stock. Every product is reviewed before it goes live.</span></li>
            <li><strong>Fulfil orders and receive earnings</strong><span>Track orders in your dashboard. Earnings stay protected until the order is completed.</span></li>
          </ol>

          {/* Full page load so the app picks up the new role and token. */}
          <div className="bs-actions">
            <button type="button" className="bs-btn" onClick={() => window.location.assign("/dashboard/store")}>
              Finish my store
            </button>
            
          </div>
        </div>
      </main>
    );
  }

  /* ---------- Wizard ---------- */
  return (
    <main className="bs-page">
      <div className="bs-shell">
        <aside className="bs-aside" aria-label="Seller onboarding information">
          <Link to="/" className="bs-brand">LUMORA<span>.</span></Link>
          <div className="bs-aside-copy">
            <span className="bs-aside-kicker">YOUR BUSINESS, YOUR WAY</span>
            <h2>Turn what you love into a store people trust.</h2>
            <p>Set up once. Manage your products, orders and earnings from one simple place.</p>
          </div>
          <div className="bs-benefits">
            <div><span className="bs-benefit-icon">01</span><span><strong>A store that feels like yours</strong><small>Your name, your products, your story.</small></span></div>
            <div><span className="bs-benefit-icon">02</span><span><strong>Clear order management</strong><small>Keep track of every order in your dashboard.</small></span></div>
            <div><span className="bs-benefit-icon">03</span><span><strong>Carefully protected payouts</strong><small>Your payout details are confirmed before products can go live.</small></span></div>
          </div>
          <section className="bs-launch-offer">
            <span>LIMITED LAUNCH OFFER</span>
            <strong>Keep more from your first sales.</strong>
            <p>The first 50 sellers who open a store can receive up to GHS 42 in waived Lumora commission on each of their first five completed orders.</p>
            <small>Places are limited. Your eligibility is confirmed when your store opens.</small>
            <small>After the offer, commission is progressive per unit: 10% on the first GHS 100, 8% on the next GHS 400, 6% on the next GHS 1,500 and 5% above GHS 2,000. No monthly seller subscription.</small>
          </section>
          <p className="bs-aside-foot">No application fee. Keep shopping with the same account. Lumora will never ask you to share your Mobile Money PIN or banking password.</p>
        </aside>
        <div className="bs-wrap">
          <span className="bs-eyebrow">SELL ON LUMORA</span>
        <Stepper step={step} />

        {step === 0 && (
          <section>
            <h1>Open your store on Lumora</h1>
            <p className="bs-lead">
              A quick setup to open your store. Your buyer account stays the same, and you can finish payout setup from your seller dashboard before listing products.
            </p>

            <h2 className="bs-h2">What you'll need</h2>
            <ul className="bs-list">
              <li>A store name</li>
              <li>The town or area you operate from</li>
              <li>A few minutes to read the seller commitments</li>
            </ul>

            <h2 className="bs-h2">How it works</h2>
            <ul className="bs-list">
              <li>You keep your buyer account: shop, save favourites and track your own orders.</li>
              <li>You finish your store (logo and description) from your dashboard whenever you like.</li>
              <li>You confirm your payout destination before a product can be approved for sale.</li>
              <li>Every product is reviewed, and order earnings are held until the order is completed.</li>
              <li>You confirm, pack and ship orders from your dashboard.</li>
            </ul>

            <div className="bs-actions">
              <button type="button" className="bs-btn" onClick={next}>Start my application</button>
              <Link to="/" className="bs-link">Not now</Link>
            </div>
          </section>
        )}

        {step === 1 && (
          <section>
            <h1>Tell us about your store</h1>
            <p className="bs-lead">Buyers will see this on your public store page. You can change it later.</p>

            <Field id="bs-name" label="Store name" error={errors.name} hint="Example: Adwoa's Kente House">
              <input id="bs-name" value={form.name} onChange={set("name")} maxLength={60} autoComplete="organization" />
            </Field>

            <Field id="bs-addr" label="Where are you based?" error={errors.address} hint="Town or area, for example: Osu, Accra">
              <input id="bs-addr" value={form.address} onChange={set("address")} autoComplete="street-address" />
            </Field>

            <Field
              id="bs-desc"
              label="Describe your store (optional)"
              error={errors.description}
              hint={`${form.description.trim().length}/500 characters. You can add this later from My store.`}
            >
              <textarea id="bs-desc" rows={4} value={form.description} onChange={set("description")} maxLength={500} />
            </Field>

            <div className="bs-actions">
              <button type="button" className="bs-btn" onClick={next}>Continue</button>
              <button type="button" className="bs-link" onClick={() => setStep(0)}>Back</button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section>
            <h1>Seller commitments</h1>
            <p className="bs-lead">Lumora only works when buyers can trust sellers. As a seller, you agree to:</p>

            <ul className="bs-commit">
              {COMMITMENTS.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>

            <Check id="bs-terms" checked={form.agreeTerms} onChange={set("agreeTerms")} error={errors.agreeTerms}>
              I have read and agree to these seller commitments.
            </Check>
            <Check id="bs-acc" checked={form.agreeAccuracy} onChange={set("agreeAccuracy")} error={errors.agreeAccuracy}>
              The information I gave about my store is accurate.
            </Check>

            <div className="bs-actions">
              <button type="button" className="bs-btn" onClick={next}>Continue</button>
              <button type="button" className="bs-link" onClick={() => setStep(1)}>Back</button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section>
            <h1>Review and confirm</h1>
            <p className="bs-lead">Check your details. Opening a store upgrades your account to a seller account.</p>

            <dl className="bs-review">
              <div><dt>Store name</dt><dd>{form.name}</dd><button type="button" onClick={() => setStep(1)}>Edit</button></div>
              <div><dt>Based in</dt><dd>{form.address}</dd><button type="button" onClick={() => setStep(1)}>Edit</button></div>
              <div><dt>Description</dt><dd>{form.description.trim() || "Not added yet"}</dd><button type="button" onClick={() => setStep(1)}>Edit</button></div>
              <div><dt>Seller commitments</dt><dd>Accepted</dd><button type="button" onClick={() => setStep(2)}>View</button></div>
            </dl>

            <Check id="bs-confirm" checked={form.confirm} onChange={set("confirm")} error={errors.confirm}>
              I understand that this will upgrade my account to a seller account and open my store.
            </Check>

            {serverError && <p className="bs-server-error" role="alert">{serverError}</p>}

            <div className="bs-actions">
              <button type="button" className="bs-btn" onClick={submit} disabled={busy}>
                {busy ? "Opening your store…" : "Open my store"}
              </button>
              <button type="button" className="bs-link" onClick={() => setStep(2)} disabled={busy}>Back</button>
            </div>
          </section>
        )}
      </div>
      </div>
    </main>
  );
}