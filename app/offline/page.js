import AppLink from "@/components/AppLink";

export const metadata = {
  title: "Offline",
  description: "You are offline. Reconnect to load any uncached pages.",
};

export default function OfflinePage() {
  return (
    <section className="page-section">
      <div className="container offline-page">
        <span className="eyebrow">Offline mode</span>
        <h1>You’re offline</h1>
        <p>
          Previously opened pages and records saved on this device may still be
          available. New information is not being sent to a server.
        </p>
        <AppLink href="/" className="btn btn-primary">
          Open Home
        </AppLink>
      </div>
    </section>
  );
}
