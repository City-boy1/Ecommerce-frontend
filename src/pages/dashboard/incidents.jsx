import { useState } from "react";
import useAdminFetch from "../../hooks/useAdminFetch";
import { getSystemHealth, getIncidents, updateIncident, sendTestIncidentEmail } from "../../services/adminService";
import { PageHeader, EmptyState, RowSkeleton, ErrorState } from "../../components/dashboard/ui";
import "../../css/tokens.css";
import "../../css/shop.css";
import "../../css/dashboardUi.css";
import "../../css/adminOversight.css";
import "../../css/incidents.css";

const when = (v) => v ? new Date(v).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" }) : "—";
const STATUS = { open: "Open", acknowledged: "Acknowledged", investigating: "Investigating", resolved: "Resolved" };

export default function Incidents() {
  const [status, setStatus] = useState("active");
  const [notes, setNotes] = useState({});
  const [saving, setSaving] = useState("");
  const [actionError, setActionError] = useState("");
  const [testingEmail, setTestingEmail] = useState(false);
  const [emailMessage, setEmailMessage] = useState("");
  const fetcher = async () => {
    const [health, result] = await Promise.all([getSystemHealth(), getIncidents({ status })]);
    return { health, ...result };
  };
  // No background polling: admins refresh when needed; the monitor runs independently.
  const { data, loading, error, reload } = useAdminFetch(fetcher, [status]);
  const incidents = data?.incidents || [];
  const health = data?.health;

  const testEmail = async () => {
    setTestingEmail(true);
    setEmailMessage("");
    setActionError("");
    try {
      const result = await sendTestIncidentEmail();
      setEmailMessage(result.message || "Test email accepted. Check your inbox and spam folder.");
    } catch (e) {
      setActionError(e.response?.data?.message || "Could not send the test email. Check Render logs and email settings.");
    } finally { setTestingEmail(false); }
  };

  const changeStatus = async (incident, nextStatus) => {
    const note = notes[incident._id] || "";
    if (nextStatus === "resolved" && note.trim().length < 8) {
      setActionError("Add a short resolution note (at least 8 characters).");
      return;
    }
    setSaving(incident._id);
    setActionError("");
    try {
      await updateIncident(incident._id, { status: nextStatus, note });
      await reload();
    } catch (e) {
      setActionError(e.response?.data?.message || "Could not update this incident. Please retry.");
    } finally { setSaving(""); }
  };

  return (
    <div className="lm-d lm-incidents-page">
      <PageHeader title="Incidents" subtitle="Review and resolve detected issues." actions={<div className="lm-inc-page-actions"><button className="lm-btn lm-btn--ghost lm-btn--sm" onClick={testEmail} disabled={testingEmail}>{testingEmail ? "Sending…" : "Test email alerts"}</button><button className="lm-btn lm-btn--ghost lm-btn--sm" onClick={reload} disabled={loading}>Refresh</button></div>} />
      {health && <div className="lm-inc-healthline" aria-live="polite">
        <span className={`lm-inc-dot ${health.status === "operational" ? "is-ok" : "is-bad"}`} />
        <strong>{health.status === "operational" ? "API operational" : "API degraded"}</strong>
        <span className="lm-inc-health-item">Database: {health.database?.connected ? "Connected" : "Unavailable"}</span>
        <span className="lm-inc-health-item">Jobs: {health.jobs?.enabled ? "Enabled" : "Disabled"}</span>
        <small className="lm-inc-checked">Checked {when(health.checkedAt)}</small>
      </div>}
      <p className="lm-inc-note">For a complete outage, use an independent uptime alert.</p>
      <details className="lm-inc-help"><summary>How to read and handle an incident</summary><div className="lm-inc-helpbody">
        <p><strong>Critical:</strong> investigate promptly. <strong>Warning:</strong> review and act when needed.</p>
        <p><strong>Acknowledge</strong> means you have taken ownership. <strong>Investigate</strong> means you are checking the cause. Resolve only after the issue is fixed, and add a short note.</p>
        <p><strong>Technical details</strong> are clues, not the full server log. Open Render → your backend service → Logs and inspect the matching time and request ID.</p>
        <p>For payment, refund or payout alerts, verify the transaction with Paystack before changing any financial status.</p>
      </div></details>
      <div className="lm-inc-toolbar">
        <h2>Incident queue</h2>
        <div className="lm-inc-filters" aria-label="Filter incidents">
          {["active", "resolved", ""].map((value) => <button key={value || "all"} className={status === value ? "is-active" : ""} onClick={() => setStatus(value)}>{value === "active" ? "Active" : value === "resolved" ? "Resolved" : "All"}</button>)}
        </div>
      </div>
      {actionError && <p className="lm-inc-error" role="alert">{actionError}</p>}
      {emailMessage && <p className="lm-inc-success" role="status">{emailMessage}</p>}
      {loading && !data && <RowSkeleton rows={2} height={110} />}
      {!loading && error && !data && <><ErrorState onRetry={reload} /><p className="lm-inc-note">The dashboard cannot retrieve incidents while the backend is unavailable.</p></>}
      {!loading && data && incidents.length === 0 && <EmptyState title="No incidents" text="Detected issues will appear here." />}
      <div className="lm-inc-list">{incidents.map((incident) => (
        <article className="lm-d-card lm-inc-card" key={incident._id}>
          <div className="lm-inc-cardhead">
            <div className="lm-inc-heading">
              <div className="lm-inc-tags">
                <span className={`lm-inc-severity is-${incident.severity}`}>{incident.severity}</span>
                <span className="lm-inc-source">{incident.source}</span>
              </div>
              <h3>{incident.title}</h3>
            </div>
            <span className={`lm-inc-status is-${incident.status}`}>{STATUS[incident.status] || incident.status}</span>
          </div>
          {incident.description && <p className="lm-inc-description">{incident.description}</p>}
          <div className="lm-inc-meta">
            <span>{incident.occurrences || 1} occurrence(s)</span>
            <span>Last seen {when(incident.lastSeenAt)}</span>
            {incident.assignedTo?.name && <span>Assigned to {incident.assignedTo.name}</span>}
          </div>
          {incident.events?.length > 0 && <details className="lm-inc-details"><summary>Activity and request IDs ({incident.events.length})</summary><div className="lm-inc-eventlist">{[...incident.events].reverse().slice(0, 5).map((event, index) => <div className="lm-inc-event" key={`${event.at || "event"}-${index}`}><time>{when(event.at)}</time><p>{event.message || "Incident event recorded."}</p>{event.requestId && <code>Request ID: {event.requestId}</code>}</div>)}</div></details>}
          {incident.details && Object.keys(incident.details).length > 0 && <details className="lm-inc-details"><summary>Technical details</summary><p className="lm-inc-detail-hint">Structured diagnostic data. Match its timestamp or request ID with Render logs if more detail is needed.</p><pre>{JSON.stringify(incident.details, null, 2)}</pre></details>}
          {incident.resolutionNote && <p className="lm-inc-resolution"><strong>Resolution:</strong> {incident.resolutionNote}</p>}
          <div className="lm-inc-actions">
            {incident.status !== "resolved" ? <>
              {incident.status === "open" && <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={saving === incident._id} onClick={() => changeStatus(incident, "acknowledged")}>Acknowledge</button>}
              {incident.status !== "investigating" && <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={saving === incident._id} onClick={() => changeStatus(incident, "investigating")}>Investigate</button>}
              <input aria-label={`Resolution note for ${incident.title}`} value={notes[incident._id] || ""} onChange={(e) => setNotes((prev) => ({ ...prev, [incident._id]: e.target.value }))} placeholder="Resolution note (required)" maxLength={1200} />
              <button className="lm-btn lm-btn--primary lm-btn--sm" disabled={saving === incident._id} onClick={() => changeStatus(incident, "resolved")}>{saving === incident._id ? "Saving…" : "Resolve"}</button>
            </> : <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={saving === incident._id} onClick={() => changeStatus(incident, "open")}>Reopen</button>}
          </div>
        </article>
      ))}</div>
    </div>
  );
}
