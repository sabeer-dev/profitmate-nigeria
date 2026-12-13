import Link from "next/link";
import { requireBusiness } from "@/lib/auth";
import AppNav from "@/components/cloud/AppNav";
import { initials } from "@/lib/cloud";
import { ArrowRightIcon, SettingsIcon } from "@/components/cloud/CloudIcons";

export const dynamic = "force-dynamic";

const roleLabel = {
  owner: "Owner",
  manager: "Manager",
  staff: "Staff",
};

export default async function CloudAppLayout({ children }) {
  const { user, profile, business, role } = await requireBusiness();
  const displayName = profile?.full_name || user.email || "Account";

  return (
    <section className="page-section cloud-page">
      <div className="container">
        <header className="cloud-topbar">
          <div className="cloud-business">
            <span className="cloud-business-mark" aria-hidden="true">
              {initials(business.name)}
            </span>
            <div className="cloud-business-copy">
              <p className="cloud-kicker">Business workspace</p>
              <h1>{business.name}</h1>
              <p className="cloud-business-meta">
                <span className={`cloud-badge cloud-badge-${role}`}>
                  {roleLabel[role] || "Member"}
                </span>
                <span>{business.address || "Cloud records"}</span>
              </p>
            </div>
          </div>

          <div className="cloud-topbar-actions">
            <Link href="/app/settings" className="cloud-user">
              <span className="cloud-avatar" aria-hidden="true">
                {initials(displayName)}
              </span>
              <span className="cloud-user-copy">
                <strong>{displayName}</strong>
                <small>{user.email}</small>
              </span>
            </Link>
            <Link
              href="/app/settings"
              className="btn btn-ghost cloud-icon-btn"
              aria-label="Workspace settings"
              title="Workspace settings"
            >
              <SettingsIcon />
            </Link>
            <form action="/auth/signout" method="post">
              <button type="submit" className="btn btn-ghost cloud-signout">
                Sign out
              </button>
            </form>
          </div>
        </header>

        <AppNav isAdmin={profile?.role === "admin"} />

        <div className="cloud-content">{children}</div>

        <div className="cloud-back-home">
          <Link href="/">
            Back to Business Record home <ArrowRightIcon />
          </Link>
        </div>
      </div>
    </section>
  );
}
