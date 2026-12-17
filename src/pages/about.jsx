import { Link } from "react-router-dom";
import LegalPage from "../components/LegalPage";
import SupportPhone from "../components/SupportPhone";
import "../css/shop.css";

const steps = [
  { number: "01", title: "Discover", body: "Browse products and independent stores in one marketplace, with prices shown in Ghana cedis." },
  { number: "02", title: "Order", body: "Add items to your bag and check out. When an order includes more than one store, each seller fulfils their own items." },
  { number: "03", title: "Receive", body: "Follow order updates, receive your items and confirm delivery when everything is right." },
];

export default function About() {
  return <LegalPage eyebrow="The Lumora story" title="A better way to discover local stores" updated="17 December 2026">
    <div className="lm-about-hero">
      <p className="lm-about-hero__lead">Good finds. Independent sellers. One thoughtful marketplace.</p>
      <p>Lumora brings shoppers and independent stores together in one convenient online marketplace, built around a simpler way to discover products and shop from Ghanaian sellers.</p>
      <div className="lm-about-hero__actions"><Link to="/shop" className="lm-btn">Explore the marketplace</Link><Link to="/become-seller" className="lm-btn lm-btn--ghost">Become a seller</Link></div>
    </div>
    <section className="lm-about-section"><span className="lm-about-kicker">HOW IT WORKS</span><h2>From discovery to delivery</h2>
      <div className="lm-about-steps">{steps.map(step => <article className="lm-about-step" key={step.number}><span>{step.number}</span><h3>{step.title}</h3><p>{step.body}</p></article>)}</div>
    </section>
    <section className="lm-about-section lm-about-section--split"><div><span className="lm-about-kicker">FOR SHOPPERS</span><h2>Shop with more clarity</h2></div><div><p>Product pages provide the details sellers share about their items. Order updates help you follow what happens next. If something is wrong after delivery, use the order’s problem-reporting option within the stated reporting period so the marketplace team can review it.</p></div></section>
    <section className="lm-about-section lm-about-section--dark"><span className="lm-about-kicker">FOR INDEPENDENT SELLERS</span><h2>Your store. More room to grow.</h2><p>Set up your store, submit products for review and manage orders from your seller dashboard. Keep listings accurate, maintain stock information and communicate promptly with buyers.</p><Link to="/become-seller">Learn how to sell on Lumora ↗</Link></section>
    <section className="lm-about-contact"><div><span className="lm-about-kicker">HERE TO HELP</span><h2>Questions? Talk to us.</h2><p>Our support team is based in Amasaman, Accra, Ghana.</p></div><div className="lm-about-contact__details"><a href="mailto:Kojokiani@gmail.com">Kojokiani@gmail.com</a><SupportPhone /><span>Amasaman, Accra, Ghana</span></div></section>
  </LegalPage>;
}
