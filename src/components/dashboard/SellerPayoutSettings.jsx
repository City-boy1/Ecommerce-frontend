import { useEffect, useState } from "react";
import { axiosPrivate } from "../../api/axios";
import { useNotify } from "../../hooks/useNotify";
import "../../css/sellerPayoutVerification.css";

export default function SellerPayoutSettings() {
  const notify = useNotify();
  const [saved, setSaved] = useState(null);
  const [method, setMethod] = useState("mobile_money");
  const [providerName, setProviderName] = useState("");
  const [providerChoice, setProviderChoice] = useState("");
  const [otherProvider, setOtherProvider] = useState("");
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
          const networks = ["MTN", "Telecel", "AT"];
          setProviderChoice(networks.includes(destination.providerName) ? destination.providerName : "Other");
          setOtherProvider(networks.includes(destination.providerName) ? "" : destination.providerName);
          setAccountName(destination.enteredAccountName || "");
        }
      })
      .catch(() => { if (active) notify.error("Could not load payout details."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function save(event) {
    event.preventDefault();
    if (busy || !confirmResponsibility || (saved && saved.canEdit === false)) return;
    const selectedProvider = method === "mobile_money" ? (providerChoice === "Other" ? otherProvider.trim() : providerChoice) : providerName.trim();
    if (!selectedProvider) { setMessage("Choose your Mobile Money network."); return; }
    setBusy(true);
    setMessage("");
    try {
      const { data } = await axiosPrivate.put("/users/me/payout-destination", {
        method, providerName: selectedProvider, accountName, accountNumber,
        confirmResponsibility: true,
      });
      setSaved(data.destination || null);
      setProviderName(selectedProvider);
      setProviderChoice(["MTN", "Telecel", "AT"].includes(selectedProvider) ? selectedProvider : "Other");
      setOtherProvider(["MTN", "Telecel", "AT"].includes(selectedProvider) ? "" : selectedProvider);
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
  const canKeepNumber = saved && method === saved.method && (method === "mobile_money" ? (providerChoice === "Other" ? otherProvider === saved.providerName : providerChoice === saved.providerName) : providerName === saved.providerName);
  const canEdit = !saved || saved.canEdit !== false;
  const nextEditableAt = saved?.nextEditableAt ? new Date(saved.nextEditableAt).toLocaleString() : "";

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
          <label>Payment method<select value={method} onChange={e => { setMethod(e.target.value); setProviderName(""); setProviderChoice(""); setOtherProvider(""); setConfirmResponsibility(false); }} disabled={busy || !canEdit}>
            <option value="mobile_money">Mobile Money</option><option value="bank">Bank account</option>
          </select></label>
          {method === "bank" ? (
            <label>Bank name<input value={providerName} onChange={e => setProviderName(e.target.value)} required maxLength={100} placeholder="e.g. GCB Bank" disabled={busy || !canEdit}/></label>
          ) : (
            <label>Mobile Money network
              <select value={providerChoice} onChange={e => { setProviderChoice(e.target.value); setConfirmResponsibility(false); }} required disabled={busy || !canEdit}>
                <option value="">Choose network</option><option value="MTN">MTN</option><option value="Telecel">Telecel</option><option value="AT">AT</option><option value="Other">Other</option>
              </select>
            </label>
          )}
          {method === "mobile_money" && providerChoice === "Other" && <label>Network name<input value={otherProvider} onChange={e => setOtherProvider(e.target.value)} required maxLength={100} placeholder="Enter network name" disabled={busy || !canEdit}/></label>}
          <label>Account holder's full name<input value={accountName} onChange={e => setAccountName(e.target.value)} required maxLength={100} autoComplete="name" placeholder="Name registered to the account" disabled={busy || !canEdit}/></label>
          <label>{method === "bank" ? "Bank account number" : "Mobile Money number"}
            <input value={accountNumber} onChange={e => setAccountNumber(e.target.value)} required={!canKeepNumber} maxLength={30} inputMode="numeric" autoComplete="off" placeholder={method === "bank" ? "Enter bank account number" : "e.g. 024XXXXXXX"} disabled={busy || !canEdit}/>
          </label>
          {canKeepNumber && <p className="lm-payout-muted">Leave the account number blank to keep the saved number. Enter a new number to change it.</p>}
          {saved && !canEdit && <p className="lm-payout-edit-lock" role="status">For security, payout details are locked for seven days after each update. You can make your next change on <strong>{nextEditableAt}</strong>.</p>}
          <label className="lm-payout-responsibility">
            <input type="checkbox" checked={confirmResponsibility} onChange={e => setConfirmResponsibility(e.target.checked)} disabled={busy}/>
            <span>I confirm that the account holder's name, bank or network, and account number are correct. LUMORA will pay the details I provide, and I accept responsibility for errors in them.</span>
          </label>
          <div className="lm-payout-security"><span>🔒</span><p>Your payout details are stored securely and shown to admins only for processing your payments.</p></div>
          <button className="profile-button profile-button-dark" type="submit" disabled={busy || !canEdit || !(method === "mobile_money" ? (providerChoice === "Other" ? otherProvider.trim() : providerChoice) : providerName.trim()) || !accountName.trim() || (!accountNumber.trim() && !canKeepNumber) || !confirmResponsibility}>
            {busy ? "Saving…" : confirmed ? "Save payout details" : "Confirm payout details"}
          </button>
        </form>
        {message && <p className="lm-payout-verify-message" role="status">{message}</p>}
      </>}
    </section>
  );
}
