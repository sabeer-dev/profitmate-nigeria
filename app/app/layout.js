import Brand from "@/components/Brand";
import SimpleNav from "@/components/SimpleNav";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }) {
  const { user, profile } = await requireUser("/app");
  const displayName = profile?.full_name || user.email || "My account";
  const initial = displayName.trim().charAt(0).toUpperCase() || "B";

  return (
    <div className="simple-app">
      <header className="simple-header">
        <div className="simple-header-inner">
          <Brand href="/app" />

          <div className="simple-account">
            <span className="simple-avatar" aria-hidden="true">
              {initial}
            </span>
            <span className="simple-account-copy">
              <strong>{displayName}</strong>
              <small>{user.email}</small>
            </span>
          </div>

          <form action="/auth/signout" method="post" className="simple-signout">
            <button type="submit" className="btn btn-ghost btn-small">
              Sign Out
            </button>
          </form>
        </div>

        <SimpleNav />
      </header>

      <section className="simple-main">{children}</section>
    </div>
  );
}
