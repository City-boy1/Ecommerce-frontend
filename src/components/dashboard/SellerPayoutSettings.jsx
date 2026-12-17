import { useEffect, useState } from "react";
import { axiosPrivate } from "../../api/axios";
import { useNotify } from "../../hooks/useNotify";
import "../../css/sellerPayoutVerification.css";

export default function SellerPayoutSettings() {
  const notify = useNotify();
  const [saved, setSaved] = useState(null);
  const [payoutMode, setPayoutMode] = useState("STARTER_PIN");
  const [method, setMethod] = useState("mobile_money");
  const [providerName, setProviderName] = useState("");
  const [providerCode, setProviderCode] = useState("");
  const [providerOptions, setProviderOptions] = useState([]);
  const [providersLoading, setProvidersLoading] = useState(false);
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
        setPayoutMode(data.payoutMode || "STARTER_PIN");
        const destination = data.destination || null;
        setSaved(destination);
        if (destination) {
          setMethod(destination.method || "mobile_money");
          setProviderName(destination.providerName || "");
          setProviderCode(destination.providerCode || "");
          setAccountName(destination.enteredAccountName || "");
        }
      })
      .catch(() => { if (active) notify.error("Could not load payout details."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setProvidersLoading(true);
    axiosPrivate.get("/users/me/payout-providers", { params: { method } })
      .then(({ data }) => { if (active) setProviderOptions(data.providers || []); })
      .catch((error) => { if (active) setMessage(error?.response?.data?.message || "Could not load payout providers."); })
      .finally(() => { if (active) setProvidersLoading(false); });
    return () => { active = false; };
  }, [method]);

  async function save(event) {
    event.preventDefault();
    if (busy || !confirmResponsibility || (saved && saved.canEdit === false)) return;
    const selectedProvider = providerName.trim();
    if (!selectedProvider) { setMessage(method === "bank" ? "Choose a bank." : "Choose a Mobile Money network."); return; }
    if (!providerCode) { setMessage("Choose a payout provider from the list."); return; }
    setBusy(true);
    setMessage("");
    try {
      const { data } = await axiosPrivate.put("/users/me/payout-destination", {
        method, providerName: selectedProvider, providerCode, accountName, accountNumber,
        confirmResponsibility: true,
      });
      setSaved(data.destination || null);
      setPayoutMode(data.payoutMode || payoutMode);
      setProviderName(selectedProvider);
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
  const canKeepNumber = saved && method === saved.method && providerName === saved.providerName && providerCode === saved.providerCode;
  const canEdit = !saved || saved.canEdit !== false;
  const nextEditableAt = saved?.nextEditableAt ? new Date(saved.nextEditableAt).toLocaleString() : "";

  return (
    <section className="profile-card lm-payout-settings" aria-labelledby="lm-payout-title">
      <div className="profile-card-heading"><div>
        <span className="lm-payout-eyebrow">SELLER SETTLEMENT</span>
        <h2 id="lm-payout-title">Where you receive payments</h2>
        <p>Enter the bank account or Mobile Money details where LUMORA should send your earnings.</p>
        <p className="lm-payout-muted">
          {payoutMode === "STARTER_PIN"
            ? "Current payout setup: manual bank or Mobile Money payments after delivery and buyer receipt confirmation. Paystack Starter does not send seller transfers, so carefully confirm every detail; LUMORA uses the details you attest to."
            : "Current payout setup: Paystack registered-business transfers after delivery and buyer receipt confirmation. Bank account names are checked before the destination is accepted."}
        </p>
      </div></div>
      {loading ? <p className="lm-payout-muted">Loading payout details…</p> : <>
        {saved && <div className="lm-payout-saved">
          <span className="lm-payout-saved__icon">{confirmed ? "✓" : "!"}</span>
          <div><strong>{saved.method === "mobile_money" ? ({ MTN: "MTN Mobile Money", Telecel: "Telecel Cash", AT: "AT Money" }[saved.providerName] || saved.providerName) : saved.providerName}</strong><small>{saved.method === "bank" ? "Bank account" : "Mobile Money"} · •••• {saved.accountLast4}</small></div>
          <span className={`lm-payout-status ${confirmed ? "is-verified" : ""}`}>{confirmed ? "Details confirmed" : "Setup required"}</span>
        </div>}
        <form className="lm-payout-form" onSubmit={save}>
          <label>Payment method<select value={method} onChange={e => { setMethod(e.target.value); setProviderName(""); setProviderCode(""); setConfirmResponsibility(false); }} disabled={busy || !canEdit}>
            <option value="mobile_money">Mobile Money</option><option value="bank">Bank account</option>
          </select></label>
          <label>{method === "bank" ? "Bank" : "Mobile Money network"}
            <select value={providerName} onChange={e => { const selected = providerOptions.find(option => option.name === e.target.value); setProviderName(selected?.name || ""); setProviderCode(selected?.code || ""); setConfirmResponsibility(false); }} required disabled={busy || !canEdit || providersLoading}>
              <option value="">{providersLoading ? "Loading options..." : method === "bank" ? "Choose your bank" : "Choose your network"}</option>
              {providerOptions.map(option => <option key={option.name + "-" + option.code} value={option.name}>{option.label || option.name}</option>)}
            </select>
          </label>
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
          <button className="profile-button profile-button-dark" type="submit" disabled={busy || !canEdit || !providerName.trim() || !providerCode || !accountName.trim() || (!accountNumber.trim() && !canKeepNumber) || !confirmResponsibility}>
            {busy ? "Saving…" : confirmed ? "Save payout details" : "Confirm payout details"}
          </button>
        </form>
        {message && <p className="lm-payout-verify-message" role="status">{message}</p>}
      </>}
    </section>
  );
}
