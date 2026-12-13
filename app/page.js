import HomeDashboard from "@/components/HomeDashboard";
import CloudPromo from "@/components/cloud/CloudPromo";

export const metadata = {
  title: "Home",
  description:
    "See your real saved sales, business expenses, net profit and recent activity.",
};

export default function HomePage() {
  return (
    <>
      <CloudPromo />
      <HomeDashboard />
    </>
  );
}
