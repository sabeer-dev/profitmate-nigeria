import SavedCalculations from "@/components/SavedCalculations";

export const metadata = {
  title: "Saved Calculations",
  description:
    "View, search, inspect and delete the profit calculations you have saved in your browser with ProfitMate Nigeria.",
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
