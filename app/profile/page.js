import ProfileSettings from "@/components/ProfileSettings";

export const metadata = {
  title: "Profile & Settings",
  description: "Manage your device-local Business Record profile and settings.",
};

export default function ProfilePage() {
  return (
    <section className="page-section">
      <div className="container">
        <ProfileSettings />
      </div>
    </section>
  );
}
