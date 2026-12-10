import SavedCalculations from "@/components/SavedCalculations";

export const metadata = {
  title: "Business Records",
  description:
    "Search, date-filter, review, edit and delete profit calculations saved on this device.",
};

export default function RecordsPage() {
  return (
    <section className="page-section">
      <div className="container">
        <SavedCalculations />
      </div>
    </section>
  );
}
