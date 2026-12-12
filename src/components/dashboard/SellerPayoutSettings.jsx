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
  const [resolvedName, setResolvedName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function loadDestination() {
    const { data } = await axiosPrivate.get("/users/me/payout-destination");
    setSaved(data.destination || null);
    if (data.destination) {
      setMethod(data.destination.method || "mobile_money");
      setProviderName(data.destination.providerName || "");
      setAccountName(data.destination.enteredAccountName || "");
      setResolvedName(data.destination.providerResolvedAccountName || "");
    }
  }

  useEffect(() => {
    let active = true;
    axiosPrivate.get("/users/me/payout-destination")
      .then(({ data }) => {
        if (!active) return;
        const destination = data.destination || null;
        setSaved(destination);
        if (destination) {
          setMethod(destination.method || "mobile_money");
          setProviderName(destination.providerName || "");
          setAccountName(destination.enteredAccountName || "");
          setResolvedName(destination.providerResolvedAccountName || "");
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

  async function verify(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    setResolvedName("");
    try {
      await axiosPrivate.put("/users/me/payout-destination", { method, providerName, accountName, accountNumber });
      const { data } = await axiosPrivate.post("/users/me/payout-destination/verify");
      setResolvedName(data.resolvedAccountName || "");
      setMessage(data.message || "Check the registered account name below.");
      await loadDestination();
      notify.success("Account details checked. Please confirm the registered name.");
    } catch (error) {
      const data = error?.response?.data || {};
      setResolvedName(data.resolvedAccountName || "");
      setMessage(data.message || "We could not verify these details. Please check and try again.");
      try { await loadDestination(); } catch { /* keep current form values */ }
      notify.error(data.message || "Account verification failed.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmAccount() {
    if (busy) return;
    setBusy(true);
    try {
      const { data } = await axiosPrivate.post("/users/me/payout-destination/confirm", { confirm: true });
      await loadDestination();
      setAccountNumber("");
      setMessage(data.message || "Your payout account is ready.");
      setResolvedName("");
      notify.success("Payout account confirmed and saved.");
    } catch (error) {
      const data = error?.response?.data || {};
      setMessage(data.message || "We could not complete payout setup.");
      notify.error(data.message || "Payout setup could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  const verified = saved?.status === "verified" && saved?.ownershipMatchStatus === "matched" &&
    saved?.manualReviewStatus === "approved" && saved?.recipientRegistrationStatus === "created";
  const needsConfirmation = !!resolvedName && saved?.ownershipMatchStatus === "matched" && !verified;

  return (
    <section className="profile-card lm-payout-settings" aria-labelledby="lm-payout-title">
      <div className="profile-card-heading"><div>
        <span className="lm-payout-eyebrow">SELLER SETTLEMENT</span>
        <h2 id="lm-payout-title">Payout account</h2>
        <p>Set this up before publishing your first product. Enter the name and number registered to your bank account or Mobile Money wallet. We check the name with the provider, then ask you to confirm it.</p>
      </div></div>
      {loading ? <p className="lm-payout-muted">Loading payout details…</p> : <>
        {saved && <div className="lm-payout-saved">
          <span className="lm-payout-saved__icon">{verified ? "✓" : "!"}</span>
          <div><strong>{saved.providerName}</strong><small>{saved.method === "bank" ? "Bank account" : "Mobile Money"} · •••• {saved.accountLast4}</small></div>
          <span className={`lm-payout-status ${verified ? "is-verified" : ""}`}>{verified ? "Verified · ready for payouts" : saved.ownershipMatchStatus === "mismatch" ? "Name does not match" : "Verification needed"}</span>
        </div>}
        <form className="lm-payout-form" onSubmit={verify}>
          <label>Account type<select value={method} onChange={e => { setMethod(e.target.value); setProviderName(""); setResolvedName(""); }} disabled={busy}>
            <option value="mobile_money">Mobile Money</option><option value="bank">Bank account</option>
          </select></label>
          <label>{method === "bank" ? "Bank" : "Mobile Money network"}
            {providers.length > 0 ? <select value={providerName} onChange={e => setProviderName(e.target.value)} required disabled={busy}>
              <option value="">Select {method === "bank" ? "your bank" : "your network"}</option>
              {providers.map(item => <option key={item.code} value={item.name}>{item.name}</option>)}
            </select> : <input value={providerName} onChange={e => setProviderName(e.target.value)} required maxLength={100} placeholder="Choose your provider" disabled={busy}/>}
          </label>
          <label>Name on the account<input value={accountName} onChange={e => { setAccountName(e.target.value); setResolvedName(""); }} required maxLength={100} autoComplete="name" placeholder="Enter the registered account name" disabled={busy}/></label>
          <label>{method === "bank" ? "Bank account number" : "SIM / Mobile Money number"}<input value={accountNumber} onChange={e => { setAccountNumber(e.target.value); setResolvedName(""); }} required maxLength={30} inputMode="numeric" autoComplete="off" placeholder={method === "bank" ? "Enter bank account number" : "0XXXXXXXXX or +233XXXXXXXXX"} disabled={busy}/></label>
          <div className="lm-payout-security"><span>🔒</span><p>Your account details are encrypted. LUMORA checks the registered account name and shows only the last four digits in your dashboard. No money is sent during this check.</p></div>
          <button className="profile-button profile-button-dark" type="submit" disabled={busy || verified || !providerName.trim() || !accountName.trim() || !accountNumber.trim()}>{busy ? "Checking account…" : "Check account name"}</button>
        </form>
        {resolvedName && <div className="lm-payout-name-confirm"><span>NAME RETURNED BY YOUR PROVIDER</span><strong>{resolvedName}</strong><p>Does this exactly match the name on the account you want LUMORA to pay?</p><button className="profile-button profile-button-dark" type="button" disabled={busy || !needsConfirmation} onClick={confirmAccount}>{busy ? "Saving…" : "Yes, this is the correct account"}</button></div>}
        {message && <p className="lm-payout-verify-message" role="status">{message}</p>}
        {saved?.verificationFailureReason && <p className="lm-payout-verify-message" role="alert">{saved.verificationFailureReason}</p>}
      </>}
    </section>
  );
}
