import Link from "next/link";
import { requireBusiness } from "@/lib/auth";
import { formatDateTime, initials } from "@/lib/cloud";
import {
  AccountSettingsForm,
  BusinessSettingsForm,
  PasswordForm,
} from "@/components/cloud/SettingsForms";
import {
  ArrowRightIcon,
  LockIcon,
  ShieldIcon,
  WalletIcon,
} from "@/components/Icons";
import { BoxIcon, SettingsIcon } from "@/components/cloud/CloudIcons";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Workspace settings",
  description: "Manage your business profile, account and password.",
};

const roleLabels = {
  owner: "Owner",
  manager: "Manager",
  staff: "Staff",
};

export default async function SettingsPage() {
  const { supabase, user, profile, business, role } = await requireBusiness();
  const canEditBusiness = role === "owner" || role === "manager";

  const { data: members } = await supabase
    .from("business_members")
    .select("user_id,role,created_at")
    .eq("business_id", business.id)
    .order("created_at", { ascending: true });

  const memberRows = members || [];
  const memberIds = memberRows.map((member) => member.user_id);
  const { data: memberProfiles } = memberIds.length
    ? await supabase.from("profiles").select("id,full_name").in("id", memberIds)
    : { data: [] };
  const memberProfileMap = new Map(
    (memberProfiles || []).map((memberProfile) => [
      memberProfile.id,
      memberProfile,
    ]),
  );

  return (
    <div className="cloud-manager">
      <div className="cloud-section-head">
        <div>
          <span className="eyebrow"><SettingsIcon /> Settings</span>
          <h1>Workspace settings</h1>
          <p>
            Update your business details, account information and password.
            Changes are saved securely to your cloud workspace.
          </p>
        </div>
        <div className="cloud-head-actions">
          {profile?.role === "admin" ? (
            <Link href="/app/admin" className="btn btn-ghost">
              <ShieldIcon /> Admin
            </Link>
          ) : null}
          <form action="/auth/signout" method="post">
            <button type="submit" className="btn btn-ghost">Sign out</button>
          </form>
        </div>
      </div>

      <div className="cloud-two-col">
        <section className="cloud-panel">
          <div className="cloud-panel-head">
            <div>
              <h2>Business profile</h2>
              <p>This name appears throughout your workspace.</p>
            </div>
          </div>
          <BusinessSettingsForm business={business} canEdit={canEditBusiness} />
          <dl className="cloud-detail-list cloud-settings-meta">
            <div>
              <dt>Your role</dt>
              <dd><span className={`cloud-badge cloud-badge-${role}`}>{roleLabels[role] || role}</span></dd>
            </div>
            <div>
              <dt>Workspace created</dt>
              <dd>{formatDateTime(business.created_at)}</dd>
            </div>
          </dl>
        </section>

        <section className="cloud-panel">
          <div className="cloud-panel-head">
            <div>
              <h2>Your account</h2>
              <p>Your personal profile inside this workspace.</p>
            </div>
          </div>
          <AccountSettingsForm profile={profile} email={user.email} />
        </section>
      </div>

      <div className="cloud-two-col">
        <section className="cloud-panel">
          <div className="cloud-panel-head">
            <div>
              <h2>Team members</h2>
              <p>{memberRows.length} member{memberRows.length === 1 ? "" : "s"} in this business</p>
            </div>
          </div>

          <ul className="cloud-member-list">
            {memberRows.map((member) => {
              const memberProfile = memberProfileMap.get(member.user_id);
              const display = memberProfile?.full_name || (member.user_id === user.id ? user.email : "Team member");
              return (
                <li key={member.user_id}>
                  <span className="cloud-avatar">{initials(display)}</span>
                  <div>
                    <strong>
                      {display}
                      {member.user_id === user.id ? <small> (you)</small> : null}
                    </strong>
                    <small>Joined {formatDateTime(member.created_at)}</small>
                  </div>
                  <span className={`cloud-badge cloud-badge-${member.role}`}>
                    {roleLabels[member.role] || member.role}
                  </span>
                </li>
              );
            })}
          </ul>

          <p className="cloud-note">
            Team invitations are managed by the workspace owner. Staff can view
            products and record sales; managers can also manage purchases,
            products and settings.
          </p>
        </section>

        <section className="cloud-panel">
          <div className="cloud-panel-head">
            <div>
              <h2>Password &amp; security</h2>
              <p>Set a new password for email sign-in.</p>
            </div>
          </div>
          <PasswordForm />
          <div className="cloud-security-note">
            <LockIcon />
            <p>
              Use a unique password with at least 8 characters. If you signed up
              with Google, you can set a password here as an alternative sign-in
              method.
            </p>
          </div>
        </section>
      </div>

      <section className="cloud-panel cloud-local-data">
        <div className="cloud-panel-head">
          <div>
            <h2>Your local Business Record data</h2>
            <p>Online and offline records are kept separate for your safety.</p>
          </div>
        </div>
        <div className="cloud-local-grid">
          <div>
            <span className="cloud-local-icon"><WalletIcon /></span>
            <div>
              <strong>On-device calculator records</strong>
              <p>
                Your existing saved calculations and local expenses remain on
                this device under the original storage key. Signing in does not
                delete or overwrite them.
              </p>
              <div className="cloud-inline-links">
                <Link href="/records">Local records <ArrowRightIcon /></Link>
                <Link href="/expenses">Local expenses <ArrowRightIcon /></Link>
                <Link href="/calculator">Calculator <ArrowRightIcon /></Link>
              </div>
            </div>
          </div>
          <div>
            <span className="cloud-local-icon"><BoxIcon /></span>
            <div>
              <strong>Cloud business records</strong>
              <p>
                The products, purchases, sales and expenses you create under
                <strong> Business</strong> are stored in your private Supabase
                workspace and protected by row-level security.
              </p>
              <div className="cloud-inline-links">
                <Link href="/app/products">Cloud products <ArrowRightIcon /></Link>
                <Link href="/app/reports">Profit report <ArrowRightIcon /></Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
