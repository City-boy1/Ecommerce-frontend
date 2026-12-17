import { Link } from "react-router-dom";
import "../css/site-footer.css";
import SupportPhone from "./SupportPhone";

export default function SiteFooter() {
  return <footer className="lm-site-footer">
    <div className="lm-site-footer__inner">
      <div className="lm-site-footer__brand">
        <Link to="/" className="lm-site-footer__wordmark">LUMORA<span>.</span></Link>
        <p>A marketplace connecting shoppers with independent stores across Ghana.</p>
        <Link to="/shop" className="lm-site-footer__cta">Explore the marketplace ↗</Link>
        <div className="lm-site-footer__contact" aria-label="Lumora support contact">
          <a href="mailto:Kojokiani@gmail.com">Kojokiani@gmail.com</a>
          <SupportPhone />
          <span>Amasaman, Accra, Ghana</span>
        </div>
      </div>
      <nav className="lm-site-footer__group" aria-label="Discover">
        <h2>Discover</h2><Link to="/shop">Shop all</Link><Link to="/categories">Categories</Link><Link to="/shop?sort=newest">New arrivals</Link><Link to="/wishlist">Wishlist</Link>
      </nav>
      <nav className="lm-site-footer__group" aria-label="Marketplace">
        <h2>Marketplace</h2><Link to="/about">About Lumora</Link><Link to="/become-seller">Sell on Lumora</Link><Link to="/auth/login">My account</Link><Link to="/cart">Shopping bag</Link>
      </nav>
      <nav className="lm-site-footer__group" aria-label="Information">
        <h2>Information</h2><Link to="/terms">Terms of use</Link><Link to="/privacy">Privacy policy</Link><Link to="/help">Help centre</Link>
      </nav>
    </div>
    <div className="lm-site-footer__bottom"><span>© {new Date().getFullYear()} Lumora. All rights reserved.</span><span>Made for the Ghanaian marketplace.</span></div>
  </footer>;
}
