import ExpensesManager from "@/components/ExpensesManager";

export const metadata = {
  title: "Expenses",
  description: "Track business expenses saved locally on this device.",
};

export default function ExpensesPage() {
  return (
    <section className="page-section">
      <div className="container">
        <ExpensesManager />
      </div>
    </section>
  );
}
