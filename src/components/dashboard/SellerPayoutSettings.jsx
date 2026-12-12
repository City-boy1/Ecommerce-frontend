import { useEffect, useState } from "react";
import { axiosPrivate } from "../../api/axios";
import { useNotify } from "../../hooks/useNotify";

export default function SellerPayoutSettings() {
  const notify = useNotify();
  const [saved, setSaved] = useState(null);
  const [method, setMethod] = useState("mobile_money");
  const [providerName, setProviderName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const { data } = await axiosPrivate.put("/users/me/payout-destination", {
        method, providerName, accountName, accountNumber
      });
      setSaved(data.destination);
      setAccountName("");
      setAccountNumber("");
      notify.success("Payout destination saved. Verification is still required.");
    } catch (error) {
      notify.error(error?.response?.data?.message || "Could not save payout destination.");
    } finally { setSaving(false); }
  }

  return (
    <section className="profile-card lm-payout-settings" aria-labelledby="lm-payout-title">
      <div className="profile-card-heading">
        <div>
          <span className="lm-payout-eyebrow">SELLER SETTLEMENT</span>
          <h2 id="lm-payout-title">Payout destination</h2>
          <p>Add the bank or Mobile Money account where you want future seller settlements sent.</p>
        </div>
      </div>
      {loading ? <p className="lm-payout-muted">Loading saved payout details…</p> : (
        <>
          {saved && (
            <div className="lm-payout-saved">
              <span className="lm-payout-saved__icon">✓</span>
              <div><strong>{saved.providerName}</strong><small>{saved.method === "bank" ? "Bank account" : "Mobile Money"} · •••• {saved.accountLast4}</small></div>
              <span className={`lm-payout-status is-${saved.status}`}>{saved.status === "verified" ? "Manually reviewed" : saved.status === "rejected" ? "Needs attention" : "Pending review"}</span>{saved.status === "verified" && <small className="lm-payout-review-note">Reviewed by LUMORA. Paystack account ownership verification is not yet connected.</small>}
            </div>
          )}
          <form className="lm-payout-form" onSubmit={submit}>
            <label>Payment method
              <select value={method} onChange={e => setMethod(e.target.value)}>
                <option value="mobile_money">Mobile Money</option>
                <option value="bank">Bank account</option>
              </select>
            </label>
            <label>{method === "bank" ? "Bank name" : "Mobile Money network"}
              <input value={providerName} onChange={e => setProviderName(e.target.value)} required maxLength={100} placeholder={method === "bank" ? "Enter your bank name" : "e.g. MTN, Telecel or AT"} />
            </label>
            <label>Account holder name
              <input value={accountName} onChange={e => setAccountName(e.target.value)} required maxLength={100} autoComplete="name" placeholder="Name registered to the account" />
            </label>
            <label>{method === "bank" ? "Account number" : "Mobile Money number"}
              <input value={accountNumber} onChange={e => setAccountNumber(e.target.value)} required maxLength={30} inputMode="numeric" autoComplete="off" placeholder={method === "bank" ? "Enter bank account number" : "+233…"} />
            </label>
            <div className="lm-payout-security"><span>🔒</span><p>Your full account details are encrypted before storage. Only the last four digits are displayed. Saving a destination does not trigger a payout.</p></div>
            <button className="profile-button profile-button-dark" type="submit" disabled={saving}>{saving ? "Saving securely…" : saved ? "Update payout destination" : "Save payout destination"}</button>
          </form>
        </>
      )}
    </section>
  );
}
