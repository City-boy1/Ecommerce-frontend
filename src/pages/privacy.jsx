import { Link } from "react-router-dom";
import LegalPage from "../components/LegalPage";

const UPDATED = "17 December 2026";

export default function Privacy() {
  return (
    <LegalPage eyebrow="Legal" title="Privacy policy" updated={UPDATED}>
      <p className="lm-legal__note">
        This page explains what personal information Lumora collects, why, who can see it, and the choices you have.
        It goes with our <Link to="/terms">Terms of use</Link>.
      </p>

      <h2>1. What we collect</h2>
      <ul>
        <li><strong>Account details:</strong> your name, email address and password. We never store your password itself, only a protected version of it.</li>
        <li><strong>Profile details you choose to add:</strong> phone number, address, delivery instructions, short bio and profile photo.</li>
        <li><strong>Orders:</strong> what you bought, from whom, the delivery name, address and phone number you gave at checkout, and the status of each order.</li>
        <li><strong>Payment records:</strong> transaction reference, amount, currency, payment status, payment channel and relevant provider response details. Paystack processes card or Mobile Money checkout. Lumora does not ask you to give your card PIN, Mobile Money PIN or one-time passcode to a seller.</li>
        <li><strong>If you sell:</strong> your store name, description, logo, address, products, and payout destination details you submit (such as account name, account number and selected bank or Mobile Money network).</li>
        <li><strong>Problem reports and reviews:</strong> your messages and any photos you upload as proof.</li>
        <li><strong>Settings and activity:</strong> notification preferences, and the notifications we send you.</li>
      </ul>

      <h2>2. Why we use it</h2>
      <ul>
        <li>To run your account, process and deliver orders, and show you order updates.</li>
        <li>To let sellers fulfil orders, and to let our team review products, stores and problem reports.</li>
        <li>To send you messages about your account, such as password resets and order updates.</li>
        <li>To keep the marketplace safe, for example by spotting abuse and suspending bad actors.</li>
      </ul>

      <h2>3. Who can see it</h2>
      <ul>
        <li><strong>Sellers</strong> see the name, phone number and delivery address on the orders they must fulfil, and nothing from your other orders.</li>
        <li><strong>Other shoppers</strong> see your first name and last initial on reviews you write. Your email and phone are never shown.</li>
        <li><strong>Lumora's team</strong> can see account, order and report details when needed to review products, handle problem reports and keep the site safe. Admin actions are recorded.</li>
        <li><strong>Service providers</strong> help operate the marketplace, including hosting and database providers, image storage, email delivery and Paystack payment processing. They receive information needed for their services under their own terms and security practices.</li>
        <li>We don't sell your personal information.</li>
      </ul>

      <h2>4. Cookies and browser storage</h2>
      <ul>
        <li>A secure sign-in cookie keeps you logged in. It isn't readable by scripts on the page.</li>
        <li>Your cart (when signed out) and your wishlist are kept in your browser's storage on your device.</li>
        <li>We don't use advertising cookies.</li>
      </ul>

      <h2>5. How long we keep it</h2>
      <p>We retain personal information for as long as it is needed to operate your account, fulfil orders, administer seller settlements, handle refunds and disputes, prevent abuse, maintain financial and audit records, and meet legal obligations. Retention periods depend on the type of record and the reason it is held. Closing an account does not automatically erase order, payment or dispute records that must be retained for these purposes.</p>

      <h2>6. Your choices</h2>
      <ul>
        <li>Update your name, phone, address and photo any time on your <Link to="/dashboard/profile">Profile</Link>.</li>
        <li>Choose which notifications you get, and change your password, in <Link to="/dashboard/settings">Settings</Link>.</li>
        <li>Ask us to close your account in Settings. We review each request.</li>
        <li>You may request access to or correction of your personal data, request deletion where applicable, or object to or restrict processing where the law gives you that right. You may also complain to Ghana’s Data Protection Commission. Contact Lumora at <a href="mailto:Kojokiani@gmail.com">Kojokiani@gmail.com</a> or <a href="tel:+233551680999">055 168 0999</a>, Amasaman, Accra, Ghana. Lumora is the marketplace name; its legal entity identity and Data Protection Commission registration details must be confirmed and published.</li>
      </ul>

      <h2>7. Keeping your information safe</h2>
      <p>
        We protect accounts with hashed passwords, short-lived sign-in tokens, limits on repeated attempts, and
        checks on every request. No online service is perfectly secure, so please use a strong password you don't
        use anywhere else, and tell us straight away if you think your account was accessed by someone else.
      </p>

      <h2>8. Changes</h2>
      <p>We may update this policy. When we do, we will change the date at the top.</p>

      <h2>9. Contact and privacy requests</h2>
      <p>For privacy questions or requests, contact Lumora at <a href="mailto:Kojokiani@gmail.com">Kojokiani@gmail.com</a> or call <a href="tel:+233551680999">055 168 0999</a>. Write to Amasaman, Accra, Ghana. Lumora is the marketplace name; its legal entity name and legal status have not been supplied.</p>

      <h2>10. Data protection registration</h2>
      <p>Ghana’s Data Protection Commission states that organisations processing personal data must register as required under the Data Protection Act, 2012 (Act 843). Lumora’s registration status and certificate details have not been provided, so this policy does not claim that Lumora is registered. Registration and required internal privacy arrangements must be confirmed before processing personal data for live customers.</p>
    </LegalPage>
  );
}
