import { redirect } from "next/navigation";
import BusinessForm from "@/components/onboarding/BusinessForm";
import { getAuthContext, getCurrentBusiness } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Set up your business",
  description: "Create your private Business Record Cloud workspace.",
};

export default async function OnboardingPage() {
  const { supabase, user, profile } = await getAuthContext();

  if (!user) {
    redirect("/login?next=%2Fonboarding");
  }

  const { business } = await getCurrentBusiness(supabase, user.id);
  if (business) {
    redirect("/app");
  }

  return (
    <section className="page-section">
      <div className="container">
        <BusinessForm userName={profile?.full_name || user.email || ""} />
      </div>
    </section>
  );
}
