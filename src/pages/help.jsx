import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import SiteFooter from "../components/SiteFooter";
import "../css/help.css";

const topics = [
  {title:"Shopping and checkout",body:"Add products to your cart, review seller and variant details, then complete checkout. The final amount, including any payment-processing or delivery charges, is shown before you pay."},
  {title:"Orders from different stores",body:"One cart can contain products from several sellers. Each seller fulfils their own part of the order, so items may arrive separately and have separate order updates."},
  {title:"Cancellations and refunds",body:"Cancellation options depend on the order's fulfilment stage. Open the order in your account to see the available action. Approved refunds are processed through the payment provider or applicable refund channel; processing times can vary."},
  {title:"A wrong, damaged or missing item",body:"Open the relevant order and report the problem as soon as possible. For wrong or damaged items, include clear photos so the report can be reviewed. Lumora's current reporting window is described in the Terms of use."},
  {title:"Selling on Lumora",body:"Create your store, add payout details and submit products for review. Your estimated seller earnings and the progressive commission are shown before product submission. Keep product descriptions, stock and prices accurate."},
  {title:"Payments and account safety",body:"Checkout is processed by Paystack. Never share your card PIN, Mobile Money PIN or one-time passcode with a seller or anyone claiming to be Lumora support."}
];

export default function Help() {
  const { user, authLoading } = useAuth();
  const navigate = useNavigate();
  const goToAccount = () => user
    ? navigate("/dashboard")
    : navigate("/auth/login", { state: { from: { pathname: "/dashboard" } } });
  return <>
    <main className="lm-help">
      <div className="lm-help__hero">
        <span>HELP CENTRE</span>
        <h1>How can we help?</h1>
        <p>Clear answers for shopping, orders and selling on Lumora.</p>
        <Link to="/shop">Explore the marketplace ↗</Link>
      </div>
      <section className="lm-help__grid" aria-label="Help topics">
        {topics.map((topic,i)=><article className="lm-help__card" key={topic.title}>
          <span>{String(i+1).padStart(2,"0")}</span><h2>{topic.title}</h2><p>{topic.body}</p>
        </article>)}
      </section>
      <section className="lm-help__bottom">
        <div><h2>Need help with a specific order?</h2><p>Sign in, open the order and use the available order actions to request help or report an issue.</p></div>
        <button type="button" onClick={goToAccount} disabled={authLoading}>{user ? "Open your account ↗" : "Sign in to your account ↗"}</button>
      </section>
      <p className="lm-help__legal">For full details, read our <Link to="/terms">Terms of use</Link> and <Link to="/privacy">Privacy policy</Link>.</p>
    </main>
    <SiteFooter />
  </>;
}
