import AppLink from "@/components/AppLink";
import Calculator from "@/components/Calculator";
import {
  ArrowRightIcon,
  CalculatorIcon,
  HistoryIcon,
  ShieldIcon,
} from "@/components/Icons";

export const metadata = {
  title: "Profit Calculator",
  description:
    "Calculate total revenue, total expenses, net profit or loss, profit margin and profit per item in Nigerian Naira. Save your result to your business records.",
};

export default function CalculatorPage() {
  return (
    <section className="page-section">
      <div className="container">
        <div className="subpage-head">
          <div className="subpage-copy">
            <span className="eyebrow">
              <CalculatorIcon />
              Profit calculator
            </span>
            <h1>Calculate your business profit</h1>
            <p>
              Add your business name if you like, then enter your buying price,
              selling price, quantity and extra costs. Business Record works out the
              rest instantly.
            </p>
          </div>

          <div className="subpage-actions">
            <span className="head-badge">
              <ShieldIcon />
              Private &amp; free
            </span>
            <AppLink href="/records" className="btn btn-ghost btn-small">
              <HistoryIcon />
              Saved calculations
            </AppLink>
          </div>
        </div>

        <Calculator />

        <div className="calculator-notes">
          <div className="notes-head">
            <h2>How your result is calculated</h2>
            <p>Every figure uses the numbers you enter — no hidden assumptions.</p>
          </div>
          <div className="notes-grid">
            <div className="note-card">
              <span className="note-number">01</span>
              <h3>Total revenue</h3>
              <p>Selling price × quantity sold</p>
            </div>
            <div className="note-card">
              <span className="note-number">02</span>
              <h3>Total expenses</h3>
              <p>(Buying price × quantity) + additional expenses</p>
            </div>
            <div className="note-card">
              <span className="note-number">03</span>
              <h3>Net profit</h3>
              <p>Total revenue − total expenses</p>
            </div>
            <div className="note-card">
              <span className="note-number">04</span>
              <h3>Profit margin</h3>
              <p>Net profit ÷ total revenue × 100</p>
            </div>
          </div>
          <p className="notes-link">
            Have an older calculation?{" "}
            <AppLink href="/records">
              Open your saved history
              <ArrowRightIcon />
            </AppLink>
          </p>
        </div>
      </div>
    </section>
  );
}
