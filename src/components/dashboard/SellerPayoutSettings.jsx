import { useEffect, useState } from "react";
import { axiosPrivate } from "../../api/axios";
import { useNotify } from "../../hooks/useNotify";
import "../../css/sellerPayoutVerification.css";

export default function SellerPayoutSettings() {
  const notify = useNotify();
  const [saved, setSaved] = useState(null);
  const [method, setMethod] = useState("mobile_money");
  const [providerName, setProviderName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [confirmResponsibility, setConfirmResponsibility] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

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
        }
      })
      .catch(() => { if (active) notify.error("Could not load payout details."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function save(event) {
    event.preventDefault();
    if (busy || !confirmResponsibility) return;
    setBusy(true);
    setMessage("");
    try {
      const { data } = await axiosPrivate.put("/users/me/payout-destination", {
        method, providerName, accountName, accountNumber,
        confirmResponsibility: true,
      });
      setSaved(data.destination || null);
      setAccountNumber("");
      setConfirmResponsibility(false);
      setMessage(data.message || "Payout details saved.");
      notify.success("Payout details saved and confirmed.");
    } catch (error) {
      const msg = error?.response?.data?.message || "Could not save payout details.";
      setMessage(msg);
      notify.error(msg);
    } finally { setBusy(false); }
  }

  const confirmed = saved?.status === "confirmed" && !!saved?.sellerConfirmedAt;
  const canKeepNumber = saved && method === saved.method && providerName === saved.providerName;

  return (
    <section className="profile-card lm-payout-settings" aria-labelledby="lm-payout-title">
      <div className="profile-card-heading"><div>
        <span className="lm-payout-eyebrow">SELLER SETTLEMENT</span>
        <h2 id="lm-payout-title">Where you receive payments</h2>
        <p>Enter the bank account or Mobile Money details where LUMORA should send your earnings.</p>
      </div></div>
      {loading ? <p className="lm-payout-muted">Loading payout details…</p> : <>
        {saved && <div className="lm-payout-saved">
          <span className="lm-payout-saved__icon">{confirmed ? "✓" : "!"}</span>
          <div><strong>{saved.providerName}</strong><small>{saved.method === "bank" ? "Bank account" : "Mobile Money"} · •••• {saved.accountLast4}</small></div>
          <span className={`lm-payout-status ${confirmed ? "is-verified" : ""}`}>{confirmed ? "Details confirmed" : "Setup required"}</span>
        </div>}
        <form className="lm-payout-form" onSubmit={save}>
          <label>Payment method<select value={method} onChange={e => { setMethod(e.target.value); setConfirmResponsibility(false); }} disabled={busy}>
            <option value="mobile_money">Mobile Money</option><option value="bank">Bank account</option>
          </select></label>
          <label>{method === "bank" ? "Bank name" : "Mobile Money network"}
            <input value={providerName} onChange={e => setProviderName(e.target.value)} required maxLength={100} placeholder={method === "bank" ? "e.g. GCB Bank" : "e.g. MTN, Telecel, AT"} disabled={busy}/>
          </label>
          <label>Account holder's full name<input value={accountName} onChange={e => setAccountName(e.target.value)} required maxLength={100} autoComplete="name" placeholder="Name registered to the account" disabled={busy}/></label>
          <label>{method === "bank" ? "Bank account number" : "Mobile Money number"}
            <input value={accountNumber} onChange={e => setAccountNumber(e.target.value)} required={!canKeepNumber} maxLength={30} inputMode="numeric" autoComplete="off" placeholder={method === "bank" ? "Enter bank account number" : "e.g. 024XXXXXXX"} disabled={busy}/>
          </label>
          {canKeepNumber && <p className="lm-payout-muted">Leave the account number blank to keep the saved number. Enter a new number to change it.</p>}
          <label className="lm-payout-responsibility">
            <input type="checkbox" checked={confirmResponsibility} onChange={e => setConfirmResponsibility(e.target.checked)} disabled={busy}/>
            <span>I confirm that the account holder's name, bank or network, and account number are correct. LUMORA will pay the details I provide, and I accept responsibility for errors in them.</span>
          </label>
          <div className="lm-payout-security"><span>🔒</span><p>Your payout details are stored securely and shown to admins only for processing your payments.</p></div>
          <button className="profile-button profile-button-dark" type="submit" disabled={busy || !providerName.trim() || !accountName.trim() || (!accountNumber.trim() && !canKeepNumber) || !confirmResponsibility}>
            {busy ? "Saving…" : confirmed ? "Save payout details" : "Confirm payout details"}
          </button>
        </form>
        {message && <p className="lm-payout-verify-message" role="status">{message}</p>}
      </>}
    </section>
  );
}
