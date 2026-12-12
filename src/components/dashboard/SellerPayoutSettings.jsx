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
  const [resolved, setResolved] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [confirming, setConfirming] = useState(false);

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
        if (!active || !data.destination) return;
        setSaved(data.destination);
        setMethod(data.destination.method || "mobile_money");
        setProviderName(data.destination.providerName || "");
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
    event?.preventDefault?.();
    if (saving) return;
    setSaving(true); setResolved(null);
    try {
      const { data } = await axiosPrivate.put("/users/me/payout-destination", { method, providerName, accountName, accountNumber });
      setSaved(data.destination || null); setAccountName(""); setAccountNumber("");
      await loadDestination();
      notify.success("Payout destination saved securely. Your saved account is now shown below.");
    } catch (error) {
      const status = error?.response?.status;
      const message = error?.response?.data?.message;
      notify.error(status === 503 ? (message || "Secure payout storage is not configured on the server. Contact LUMORA support.") : message || "Could not save payout destination. Check the provider and account details.");
    } finally { setSaving(false); }
  }

  async function verifyBank() {
    if (verifying) return;
    setVerifying(true); setResolved(null);
    try {
      const { data } = await axiosPrivate.post("/users/me/payout-destination/verify");
      setResolved(data);
    } catch (error) {
      notify.error(error?.response?.data?.message || "Paystack could not resolve this bank account.");
    } finally { setVerifying(false); }
  }

  async function registerMobileMoney() {
    if (verifying) return;
    setVerifying(true);
    try {
      const { data } = await axiosPrivate.post("/users/me/payout-destination/register-mobile-money");
      await loadDestination();
      notify.success(data.message || "Paystack recipient registered; review is still required.");
    } catch (error) {
      notify.error(error?.response?.data?.message || "Could not register Mobile Money recipient.");
    } finally { setVerifying(false); }
  }

  async function confirmBank() {
    if (confirming) return;
    setConfirming(true);
    try {
      const { data } = await axiosPrivate.post("/users/me/payout-destination/confirm", { confirm: true });
      setResolved(null); await loadDestination();
      notify.success(data.message || "Paystack recipient registered.");
    } catch (error) {
      notify.error(error?.response?.data?.message || "Recipient registration could not be completed.");
    } finally { setConfirming(false); }
  }

  const statusText = saved?.verificationMethod === "paystack_bank_resolve" ? "Paystack bank details matched" :
    saved?.manualReviewStatus === "approved" ? "Manually reviewed · not Paystack-verified" :
    saved?.status === "rejected" ? "Needs attention" :
    saved?.recipientRegistrationStatus === "created" ? "Paystack recipient registered · review required" : "Verification required";

  return (
    <section className="profile-card lm-payout-settings" aria-labelledby="lm-payout-title">
      <div className="profile-card-heading"><div>
        <span className="lm-payout-eyebrow">SELLER SETTLEMENT</span>
        <h2 id="lm-payout-title">Payout destination</h2>
        <p>Add the bank or Mobile Money account where future seller settlements may be sent. This does not enable transfers.</p>
      </div></div>
      {loading ? <p className="lm-payout-muted">Loading saved payout details…</p> : <>
        {saved && <div className="lm-payout-saved">
          <span className="lm-payout-saved__icon">✓</span>
          <div><strong>{saved.providerName}</strong><small>{saved.method === "bank" ? "Bank account" : "Mobile Money"} · •••• {saved.accountLast4}</small></div>
          <span className={`lm-payout-status is-${saved.status}`}>{statusText}</span>
        </div>}
        <div className="lm-payout-form">
          <label>Payment method<select value={method} onChange={e => { setMethod(e.target.value); setProviderName(""); setResolved(null); }}>
            <option value="mobile_money">Mobile Money</option><option value="bank">Bank account</option>
          </select></label>
          <label>{method === "bank" ? "Bank name" : "Mobile Money network"}
            {providers.length > 0 ? <select value={providerName} onChange={e => setProviderName(e.target.value)} required>
              <option value="">Select {method === "bank" ? "your bank" : "your network"}</option>{providers.map(item => <option key={item.code} value={item.name}>{item.name}</option>)}
            </select> : <input value={providerName} onChange={e => setProviderName(e.target.value)} required maxLength={100} placeholder={method === "bank" ? "Paystack bank name" : "e.g. MTN, Telecel or AT"} />}
          </label>
          <label>Account holder name<input value={accountName} onChange={e => setAccountName(e.target.value)} required maxLength={100} autoComplete="name" placeholder="Name registered to the account"/></label>
          <label>{method === "bank" ? "Account number" : "Mobile Money number"}<input value={accountNumber} onChange={e => setAccountNumber(e.target.value)} required maxLength={30} inputMode="numeric" autoComplete="off" placeholder={method === "bank" ? "Enter bank account number" : "+233…"} /></label>
          <div className="lm-payout-security"><span>🔒</span><p>Your full account details are encrypted before storage. Only the last four digits are displayed. Saving a destination never triggers a payout.</p></div>
          <button className="profile-button profile-button-dark" type="button" onClick={() => submit()} disabled={saving}>{saving ? "Saving securely…" : saved ? "Save / update destination" : "Save payout destination"}</button>
        </div>
        {saved?.method === "bank" && saved.status !== "rejected" && <div className="lm-payout-verify">
          <div><strong>Verify your bank account with Paystack</strong><p>Paystack will retrieve the registered account name. You must confirm that the returned details belong to you before a recipient is created.</p></div>
          <button type="button" onClick={verifyBank} disabled={verifying}>{verifying ? "Checking with Paystack…" : "Verify bank account"}</button>
          {resolved && <div className="lm-payout-resolved" role="status"><span>Paystack account name</span><strong>{resolved.resolvedAccountName}</strong><small>Account ending {resolved.accountLast4}</small><p>Only continue if this is your bank account and the name is correct.</p><button type="button" onClick={confirmBank} disabled={confirming}>{confirming ? "Registering recipient…" : "Yes, this is my account"}</button><button type="button" className="lm-payout-cancel" onClick={() => setResolved(null)} disabled={confirming}>Cancel</button></div>}
        </div>}
        {saved?.method === "mobile_money" && <div className="lm-payout-verify"><div><strong>Register your Mobile Money recipient with Paystack</strong><p>Registration prepares the recipient record only. It does not prove the number belongs to you. LUMORA manual review is still required and transfers remain disabled.</p></div><button type="button" onClick={registerMobileMoney} disabled={verifying || saved.recipientRegistrationStatus === "created" || saved.recipientRegistrationStatus === "needs_review" || saved.status === "rejected"}>{saved.recipientRegistrationStatus === "created" ? "Recipient registered" : saved.recipientRegistrationStatus === "needs_review" ? "Under support review" : verifying ? "Registering…" : "Register with Paystack"}</button></div>}
      </>}
    </section>
  );
}
