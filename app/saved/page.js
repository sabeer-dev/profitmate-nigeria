import SavedCalculations from "@/components/SavedCalculations";

export const metadata = {
  title: "Saved Calculations",
  description:
    "View, search, inspect and manage the profit calculations you have saved on this device.",
};

export default function SavedPage() {
  return (
    <section className="page-section">
      <div className="container">
        <SavedCalculations />
      </div>
    </section>
  );
}
