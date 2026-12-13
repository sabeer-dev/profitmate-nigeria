import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatNaira, toNumber } from "@/lib/format";
import { formatDate, formatDateTime, initials } from "@/lib/cloud";
import AdminUserRoleButton from "@/components/cloud/AdminUserRoleButton";
import {
  ChartIcon,
  ReceiptIcon,
  ShieldIcon,
  TrendUpIcon,
  WalletIcon,
} from "@/components/Icons";
import { BoxIcon, TruckIcon } from "@/components/cloud/CloudIcons";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Platform administration",
  description: "Review users, businesses and platform activity.",
};

export default async function AdminPage() {
  const { user } = await requireAdmin();
  const admin = createAdminClient();

  const [usersResult, profilesResult, businessesResult, statsResult] =
    await Promise.all([
      admin.auth.admin.listUsers({ page: 1, perPage: 200 }),
      admin
        .from("profiles")
        .select("id,full_name,phone,role,created_at")
        .order("created_at", { ascending: true }),
      admin
        .from("businesses")
        .select("id,name,owner_id,phone,email,created_at")
        .order("created_at", { ascending: false }),
      admin.rpc("get_admin_stats"),
    ]);

  const users = usersResult.data?.users || [];
  const profiles = profilesResult.data || [];
  const businesses = businessesResult.data || [];
  const stats = statsResult.data || {};
  const profileMap = new Map(profiles.map((profile) => [profile.id, profile]));
  const userMap = new Map(users.map((account) => [account.id, account]));

  const businessesByOwner = businesses.reduce((result, business) => {
    result[business.owner_id] = (result[business.owner_id] || 0) + 1;
    return result;
  }, {});

  const loadError = [
    usersResult.error,
    profilesResult.error,
    businessesResult.error,
    statsResult.error,
  ].find(Boolean);

  return (
    <div className="cloud-manager">
      <div className="cloud-section-head">
        <div>
          <span className="eyebrow"><ShieldIcon /> Platform admin</span>
          <h1>Administration</h1>
          <p>
            Review the people and businesses on this installation. This area is
            restricted to platform administrators.
          </p>
        </div>
      </div>

      {loadError ? (
        <p className="cloud-alert cloud-alert-error" role="alert">
          Some admin data could not be loaded: {loadError.message}
        </p>
      ) : null}

      <div className="cloud-stats cloud-stats-compact cloud-admin-stats">
        <div className="cloud-stat-card">
          <span><ShieldIcon /> Users</span>
          <strong>{stats.users ?? users.length}</strong>
          <small>{profiles.filter((profile) => profile.role === "admin").length} admin{profiles.filter((profile) => profile.role === "admin").length === 1 ? "" : "s"}</small>
        </div>
        <div className="cloud-stat-card">
          <span><BoxIcon /> Businesses</span>
          <strong>{stats.businesses ?? businesses.length}</strong>
          <small>{stats.products ?? 0} products</small>
        </div>
        <div className="cloud-stat-card">
          <span><ReceiptIcon /> Sales</span>
          <strong>{stats.sales ?? 0}</strong>
          <small>{formatNaira(stats.revenue ?? 0)} revenue</small>
        </div>
        <div className="cloud-stat-card">
          <span><WalletIcon /> Expenses</span>
          <strong>{stats.expenses ?? 0}</strong>
          <small>{formatNaira(stats.expense_total ?? 0)} recorded</small>
        </div>
      </div>

      <div className="cloud-admin-highlight">
        <div>
          <TrendUpIcon />
          <span>Net profit across recorded sales</span>
          <strong>{formatNaira(stats.net_profit ?? 0)}</strong>
        </div>
        <div>
          <ChartIcon />
          <span>Recorded revenue</span>
          <strong>{formatNaira(stats.revenue ?? 0)}</strong>
        </div>
        <div>
          <TruckIcon />
          <span>Platform status</span>
          <strong>Active</strong>
        </div>
      </div>

      <section className="cloud-panel">
        <div className="cloud-panel-head">
          <div>
            <h2>Users</h2>
            <p>{users.length} account{users.length === 1 ? "" : "s"} listed</p>
          </div>
        </div>

        <div className="cloud-table-wrap">
          <table className="cloud-table cloud-admin-table">
            <thead>
              <tr>
                <th>Account</th>
                <th>Role</th>
                <th className="is-numeric">Businesses</th>
                <th>Joined</th>
                <th>Last sign-in</th>
                <th className="is-actions">Access</th>
              </tr>
            </thead>
            <tbody>
              {users.map((account) => {
                const profile = profileMap.get(account.id);
                const display =
                  profile?.full_name ||
                  account.user_metadata?.full_name ||
                  account.email ||
                  "Account";
                const isSelf = account.id === user.id;
                return (
                  <tr key={account.id}>
                    <td>
                      <div className="cloud-admin-user">
                        <span className="cloud-avatar">{initials(display)}</span>
                        <div className="cloud-table-main">
                          <strong>{display}{isSelf ? " (you)" : ""}</strong>
                          <small>{account.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`cloud-badge ${profile?.role === "admin" ? "cloud-badge-admin" : ""}`}>
                        {profile?.role === "admin" ? "Admin" : "User"}
                      </span>
                    </td>
                    <td className="is-numeric">{businessesByOwner[account.id] || 0}</td>
                    <td>{formatDate(account.created_at)}</td>
                    <td>{account.last_sign_in_at ? formatDateTime(account.last_sign_in_at) : "Never"}</td>
                    <td className="is-actions">
                      <AdminUserRoleButton
                        userId={account.id}
                        role={profile?.role === "admin" ? "admin" : "user"}
                        isSelf={isSelf}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="cloud-panel">
        <div className="cloud-panel-head">
          <div>
            <h2>Businesses</h2>
            <p>{businesses.length} workspace{businesses.length === 1 ? "" : "s"} on this installation</p>
          </div>
        </div>

        {businesses.length === 0 ? (
          <div className="cloud-empty cloud-empty-compact">
            <p>No business workspaces have been created yet.</p>
          </div>
        ) : (
          <div className="cloud-table-wrap">
            <table className="cloud-table">
              <thead>
                <tr>
                  <th>Business</th>
                  <th>Owner</th>
                  <th>Contact</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {businesses.map((business) => {
                  const ownerProfile = profileMap.get(business.owner_id);
                  const ownerAccount = userMap.get(business.owner_id);
                  return (
                    <tr key={business.id}>
                      <td>
                        <div className="cloud-table-main">
                          <strong>{business.name}</strong>
                          <small>{business.id.slice(0, 8)}…</small>
                        </div>
                      </td>
                      <td>
                        <div className="cloud-table-main">
                          <strong>{ownerProfile?.full_name || "—"}</strong>
                          <small>{ownerAccount?.email || "—"}</small>
                        </div>
                      </td>
                      <td>
                        <div className="cloud-table-main">
                          <strong>{business.phone || "—"}</strong>
                          <small>{business.email || "—"}</small>
                        </div>
                      </td>
                      <td>{formatDate(business.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="cloud-footnote">
        Admin access is enforced on the server and by database row-level
        security. The service-role key is only used inside this protected server
        page and is never sent to the browser.
      </p>
    </div>
  );
}
