import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAdminUsers } from "../../services/adminUsersService";
import { PageHeader, EmptyState, RowSkeleton, ErrorState } from "../../components/dashboard/ui";
import "../../css/tokens.css";
import "../../css/dashboardUi.css";
import "../../css/adminOversight.css";

const moneyRole = (role) => role ? role[0].toUpperCase() + role.slice(1) : "User";

export default function Users() {
  const navigate = useNavigate();
  const [role, setRole] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getAdminUsers({ role, search, page })
      .then((result) => { if (active) setData(result); })
      .catch((e) => { if (active) setError(e?.response?.data?.message || "We couldn't load users. Please try again."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [role, search, page, attempt]);

  const counts = data?.counts || {};
  const users = data?.users || [];
  return <div className="lm-d lm-users">
    <PageHeader title="Users" subtitle="Manage everyone using LUMORA — buyers, sellers and administrators." />
    <section className="lm-users-overview" aria-label="User account totals">
      {["buyer", "seller", "admin"].map((key) => <div className={`lm-users-role lm-users-role--${key}`} key={key}>
        <span className="lm-users-role__icon" aria-hidden="true">{key === "buyer" ? "♙" : key === "seller" ? "▣" : "⚙"}</span>
        <span className="lm-users-role__label">{moneyRole(key)} accounts</span>
        <strong>{counts[key] || 0}</strong>
        <small>{key === "buyer" ? "Customer accounts" : key === "seller" ? "Marketplace merchants" : "Platform administrators"}</small>
      </div>)}
    </section>
    <div className="lm-users-directory-head"><div><span className="lm-users-kicker">ACCOUNT DIRECTORY</span><h2>All platform users</h2><p>Find an account, check its status or open its full profile.</p></div><span className="lm-users-total">{data?.total || 0} matching accounts</span></div>
    <div className="lm-ao-toolbar lm-users-toolbar">
      <input className="lm-input lm-ao-search" type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search name, email or phone" aria-label="Search users" />
      <select className="lm-select" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filter by user type">
        <option value="">All users</option><option value="buyer">Buyers</option><option value="seller">Sellers</option><option value="admin">Admins</option>
      </select>
    </div>
    {loading && <RowSkeleton rows={5} height={58} />}
    {!loading && error && <ErrorState text={error} onRetry={() => setAttempt((value) => value + 1)} />}
    {!loading && !error && users.length === 0 && <EmptyState title="No users found" text="Try another search or user type." />}
    {!loading && !error && users.length > 0 && <>
      <div className="lm-ao-tablewrap lm-users-table"><table className="lm-ao-table">
        <thead><tr><th>User</th><th>Type</th><th>Shop</th><th>Orders</th><th>Joined</th><th>Status</th></tr></thead>
        <tbody>{users.map((user) => <tr key={user._id} onClick={() => navigate(`/dashboard/users/${user._id}`)} style={{ cursor: "pointer" }}>
          <td><strong>{user.name}</strong><span className="lm-ao-sub">{user.email}{user.phone ? ` · ${user.phone}` : ""}</span></td>
          <td><span className={`lm-users-role-pill lm-users-role-pill--${user.role || "buyer"}`}>{user.role === "seller" ? "▣ " : user.role === "admin" ? "⚙ " : "♙ "}{moneyRole(user.role)}</span></td><td>{user.store?.name || (user.role === "seller" ? "Shop not created" : "—")}{user.store?.status === "suspended" && <span className="lm-ao-sub">Shop suspended</span>}</td>
          <td>{user.orderCount || 0}</td><td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}</td>
          <td><span className={`lm-ao-badge lm-ao-badge--${user.accountStatus || "active"}`}>{user.accountStatus === "suspended" ? "● " : "● "}{user.accountStatus || "Active"}</span></td>
        </tr>)}</tbody>
      </table></div>
      {(data?.pages || 1) > 1 && <div className="lm-ao-pager"><button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button><span>Page {page} of {data.pages}</span><button className="lm-btn lm-btn--ghost lm-btn--sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next</button></div>}
    </>}
  </div>;
}
