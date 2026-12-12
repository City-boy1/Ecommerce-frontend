import "../../css/tokens.css";
import "../../css/profile.css";
import "../../css/sellerPayoutSettings.css";
import SellerPayoutSettings from "../../components/dashboard/SellerPayoutSettings";
import SellerSettlementHistory from "../../components/dashboard/SellerSettlementHistory";

export default function SellerFinances() {
  return (
    <main className="seller-profile">
      <header className="profile-page-header">
        <div>
          <span className="profile-eyebrow">SELLER WORKSPACE</span>
          <h1>Earnings & payouts</h1>
          <p>Set up where LUMORA pays you, then follow your earnings and payout progress.</p>
        </div>
      </header>
      <div className="profile-form">
        <SellerPayoutSettings />
        <SellerSettlementHistory />
      </div>
    </main>
  );
}
