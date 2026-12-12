import { useEffect, useState } from "react";
import { axiosPrivate } from "../../api/axios";
import { useNotify } from "../../hooks/useNotify";
import "../../css/sellerPayoutVerification.css";

export default function SellerPayoutSettings() {
  const notify = useNotify();
  const [saved, setSaved] = useState(null);
  const [method, setMethod] = useState("mobile_money");
  const [providerName, setProviderName] = useState("");
  const [providers, setProviders] = useState([]);
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState("");

  async function loadDestination() {
    const { data } = await axiosPrivate.get("/users/me/payout-destination");
    setSaved(data.destination || null);
    if (data.destination) {
      setMethod(data.destination.method || "mobile_money");
      setProviderName(data.destination.providerName || "");
    }
  }

  useEffect(() => {
    let active = true;
    axiosPrivate.get("/users/me/payout-destination")
      .then(({ data }) => {
        if (!active) return;
        setSaved(data.destination || null);
        if (data.destination) {
          setMethod(data.destination.method || "mobile_money");
          setProviderName(data.destination.providerName || "");
        }
      })
      .catch(() => { if (active) notify.error("Could not load payout details."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    axiosPrivate.get("/users/me/payout-providers", { params: { method } })
      .then(({ data }) => { if (active) setProviders(data.providers || []); })
      .catch(() => { if (active) setProviders([]); });
    return () => { active = false; };
  }, [method]);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setVerificationMessage("");
    try {
      await axiosPrivate.put("/users/me/payout-destination", {
        method, providerName, accountName, accountNumber,
      });
      const { data } = await axiosPrivate.post("/users/me/payout-destination/verify");
      await loadDestination();
      setAccountName("");
      setAccountNumber("");
      setVerificationMessage(data.message || "Your account name matches the provider record.");
      notify.success("Payout account saved and verified.");
    } catch (error) {
      const data = error?.response?.data || {};
      setVerificationMessage(data.message || "We could not verify this account yet. Check the details and try again.");
      if (data.resolvedAccountName) {
        setVerificationMessage(`The provider returned “${data.resolvedAccountName}”. Please use this exact registered account name.`);
      }
      try { await loadDestination(); } catch { /* retain the current screen */ }
      notify.error(data.message || "Payout account verification could not be completed.");
    } finally {
      setSaving(false);
    }
  }

  const verified = saved?.status === "verified" &&
    saved?.ownershipMatchStatus === "matched" &&
    saved?.manualReviewStatus === "approved" &&
    saved?.recipientRegistrationStatus === "created";

  const statusText = verified ? "Verified · ready for settlements"
    : saved?.ownershipMatchStatus === "mismatch" ? "Name mismatch · action needed"
    : saved?.recipientRegistrationStatus === "needs_review" ? "Provider setup needs review"
    : saved?.status === "rejected" ? "Rejected · update details"
    : saved ? "Verification required" : "Not set up";

  return (
    <section className="profile-card lm-payout-settings" aria-labelledby="lm-payout-title">
      <div className="profile-card-heading"><div>
        <span className="lm-payout-eyebrow">SELLER SETTLEMENT</span>
        <h2 id="lm-payout-title">Where should we pay you?</h2>
        <p>Set this up before your first product goes live. We automatically check that the name you enter matches the name registered to the bank account or Mobile Money wallet. It only needs to be done once unless you change your account.</p>
      </div></div>
      {loading ? <p className="lm-payout-muted">Loading saved payout details…</p> : <>
        {saved && <div className="lm-payout-saved">
          <span className="lm-payout-saved__icon">{verified ? "✓" : "!"}</span>
          <div><strong>{saved.providerName}</strong><small>{saved.method === "bank" ? "Bank account" : "Mobile Money"} · •••• {saved.accountLast4}</small></div>
          <span className={`lm-payout-status ${verified ? "is-verified" : saved.status === "rejected" ? "is-rejected" : ""}`}>{statusText}</span>
        </div>}
        <form className="lm-payout-form" onSubmit={submit}>
          <label>Payment method<select value={method} onChange={e => { setMethod(e.target.value); setProviderName(""); }} disabled={saving}>
            <option value="mobile_money">Mobile Money</option><option value="bank">Bank account</option>
          </select></label>
          <label>{method === "bank" ? "Bank name" : "Mobile Money network"}
            {providers.length > 0 ? <select value={providerName} onChange={e => setProviderName(e.target.value)} required disabled={saving}>
              <option value="">Select {method === "bank" ? "your bank" : "your network"}</option>
              {providers.map(item => <option key={item.code} value={item.name}>{item.name}</option>)}
            </select> : <input value={providerName} onChange={e => setProviderName(e.target.value)} required maxLength={100} placeholder={method === "bank" ? "Choose your bank" : "e.g. MTN, Telecel or AT"} disabled={saving} />}
          </label>
          <label>Name registered to the account<input value={accountName} onChange={e => setAccountName(e.target.value)} required maxLength={100} autoComplete="name" placeholder="Enter the account holder's registered name" disabled={saving}/></label>
          <label>{method === "bank" ? "Bank account number" : "Mobile Money number"}<input value={accountNumber} onChange={e => setAccountNumber(e.target.value)} required maxLength={30} inputMode="numeric" autoComplete="off" placeholder={method === "bank" ? "Enter bank account number" : "0XXXXXXXXX or +233XXXXXXXXX"} disabled={saving}/></label>
          <div className="lm-payout-security"><span>🔒</span><p>Your full account details are encrypted. LUMORA checks the registered name with the provider and only displays the last four digits. No money is sent during verification.</p></div>
          <button className="profile-button profile-button-dark" type="submit" disabled={saving || !providerName.trim() || !accountName.trim() || !accountNumber.trim()}>{saving ? "Saving & checking account…" : saved ? "Save & verify account" : "Save & verify payout account"}</button>
        </form>
        {verificationMessage && <p className="lm-payout-verify-message" role="status">{verificationMessage}</p>}
        {saved?.verificationFailureReason && <p className="lm-payout-verify-message" role="alert">{saved.verificationFailureReason}</p>}
      </>}
    </section>
  );
}
