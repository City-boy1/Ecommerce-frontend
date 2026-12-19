import { useState } from "react";
import useAdminFetch from "../../hooks/useAdminFetch";
import { getSystemHealth, getIncidents, updateIncident } from "../../services/adminService";
import { PageHeader, StatCard, EmptyState, RowSkeleton, ErrorState } from "../../components/dashboard/ui";
import "../../css/tokens.css";
import "../../css/shop.css";
import "../../css/dashboardUi.css";
import "../../css/adminOversight.css";
import "../../css/incidents.css";
const when = (v) => v ? new Date(v).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" }) : "Not yet recorded";
const STATUS = { open: "Open", acknowledged: "Acknowledged", investigating: "Investigating", resolved: "Resolved" };
export default function Incidents() {
  const [status, setStatus] = useState("active");
  const [notes, setNotes] = useState({});
  const [saving, setSaving] = useState("");
  const [actionError, setActionError] = useState("");
  const fetcher = async () => {
    const [health, result] = await Promise.all([getSystemHealth(), getIncidents({ status })]);
    return { health, ...result };
  };
  const { data, loading, error, reload } = useAdminFetch(fetcher, [status], { interval: 30000 });
  const incidents = data?.incidents || [];
  const health = data?.health;
  const changeStatus = async (incident, nextStatus) => {
    const note = notes[incident._id] || "";
    if (nextStatus === "resolved" && note.trim().length < 8) { setActionError("Add a short resolution note (at least 8 characters) before resolving an incident."); return; }
    setSaving(incident._id); setActionError("");
    try { await updateIncident(incident._id, { status: nextStatus, note }); await reload(); }
    catch (e) { setActionError(e.response?.data?.message || "Could not update this incident. Please retry."); }
    finally { setSaving(""); }
  };
  return (
    <div className="lm-d lm-incidents-page">
      <PageHeader title="System health & incidents" subtitle="Live operational checks, actionable incidents and recovery history. Automatically refreshes every 30 seconds." actions={<button className="lm-btn lm-btn--ghost lm-btn--sm" onClick={reload}>Refresh</button>} />
      {health && <>
        <div className="lm-inc-healthline"><span className={`lm-inc-dot ${health.status === "operational" ? "is-ok" : "is-bad"}`} /><strong>{health.status === "operational" ? "Backend operational" : "Backend degraded"}</strong><span>Checked {when(health.checkedAt)}</span></div>
        <div className="lm-d-stats lm-inc-stats">
          <StatCard label="Open incidents" value={health.incidents?.open ?? "—"} hint="Needs attention" tone={health.incidents?.open ? "warning" : "success"} />
          <StatCard label="Critical incidents" value={health.incidents?.critical ?? "—"} hint="Highest priority" tone={health.incidents?.critical ? "danger" : "success"} />
          <StatCard label="Database" value={health.database?.connected ? "Connected" : "Unavailable"} hint={`State: ${health.database?.state || "unknown"}`} tone={health.database?.connected ? "success" : "danger"} />
          <StatCard label="Order jobs" value={health.jobs?.enabled ? (health.jobs?.running ? "Running" : "Enabled") : "Disabled"} hint={`Last success: ${when(health.jobs?.lastSuccessAt)}`} tone={health.jobs?.enabled ? "success" : "warning"} />
        </div>
        <section className="lm-inc-healthgrid">
          <div className="lm-d-card"><h3>Runtime</h3><p>Uptime: {Math.floor((health.uptimeSeconds || 0) / 3600)}h {Math.floor(((health.uptimeSeconds || 0) % 3600) / 60)}m</p><p>Memory: {Math.round((health.memory?.rssBytes || 0) / 1048576)} MB resident · {Math.round((health.memory?.heapUsedBytes || 0) / 1048576)} MB heap</p></div>
          <div className="lm-d-card"><h3>Alert delivery</h3><p>In-app admin alerts: enabled</p><p>Email alerts: <strong>{health.alerts?.emailConfigured ? "Configured" : "Needs configuration"}</strong></p>{!health.alerts?.emailConfigured && <small>Add ADMIN_ALERT_EMAIL to the backend service environment to receive email alerts. Multiple recipients can be comma-separated.</small>}</div>
        </section>
      </>}
      <section className="lm-inc-retention"><strong>Log retention policy</strong><p>New admin, security, warning, critical and financial audit events are retained for 5 years. Other new activity events are retained for 2 years. Resolved incidents are retained for 2 years after resolution. Existing historical audit entries without an expiry date are preserved and are not automatically deleted.</p></section>
      <div className="lm-inc-toolbar"><h2>Incident queue</h2><div className="lm-inc-filters"><button className={status === "active" ? "is-active" : ""} onClick={() => setStatus("active")}>Active</button><button className={status === "resolved" ? "is-active" : ""} onClick={() => setStatus("resolved")}>Resolved</button><button className={status === "" ? "is-active" : ""} onClick={() => setStatus("")}>All</button></div></div>
      {actionError && <p className="lm-inc-error" role="alert">{actionError}</p>}
      {loading && !data && <RowSkeleton rows={3} height={120} />}
      {!loading && error && !data && <ErrorState onRetry={reload} />}
      {!loading && data && incidents.length === 0 && <EmptyState title="No incidents in this view" text="When Lumora detects an important backend, database, security or background-job failure, it will appear here." />}
      <div className="lm-inc-list">{incidents.map((incident) => (
        <article className="lm-d-card lm-inc-card" key={incident._id}>
          <div className="lm-inc-cardhead"><div><span className={`lm-inc-severity is-${incident.severity}`}>{incident.severity}</span><span className="lm-inc-source">{incident.source}</span><h3>{incident.title}</h3></div><span className={`lm-inc-status is-${incident.status}`}>{STATUS[incident.status] || incident.status}</span></div>
          {incident.description && <p className="lm-inc-description">{incident.description}</p>}
          <div className="lm-inc-meta"><span>{incident.occurrences || 1} occurrence(s)</span><span>Assigned: {incident.assignedTo?.name || "Unassigned"}</span><span>First seen {when(incident.firstSeenAt)}</span><span>Last seen {when(incident.lastSeenAt)}</span></div>
          {incident.details && Object.keys(incident.details).length > 0 && <details className="lm-inc-details"><summary>Technical details</summary><pre>{JSON.stringify(incident.details, null, 2)}</pre></details>}
          {incident.resolutionNote && <p className="lm-inc-resolution"><strong>Resolution:</strong> {incident.resolutionNote}</p>}
          <div className="lm-inc-actions">
            {incident.status !== "resolved" ? <>
              {incident.status === "open" && <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={saving === incident._id} onClick={() => changeStatus(incident, "acknowledged")}>Acknowledge</button>}
              {incident.status !== "investigating" && <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={saving === incident._id} onClick={() => changeStatus(incident, "investigating")}>Investigate</button>}
              <input aria-label={`Resolution note for ${incident.title}`} value={notes[incident._id] || ""} onChange={(e) => setNotes((prev) => ({ ...prev, [incident._id]: e.target.value }))} placeholder="What fixed it? (required to resolve)" maxLength={1200} />
              <button className="lm-btn lm-btn--primary lm-btn--sm" disabled={saving === incident._id} onClick={() => changeStatus(incident, "resolved")}>{saving === incident._id ? "Saving…" : "Resolve"}</button>
            </> : <button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={saving === incident._id} onClick={() => changeStatus(incident, "open")}>Reopen incident</button>}
          </div>
        </article>
      ))}</div>
    </div>
  );
}
