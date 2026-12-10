import Link from "next/link";
import {
  ArrowRightIcon,
  CalculatorIcon,
  CheckIcon,
  HistoryIcon,
  LockIcon,
  PercentIcon,
  SaveIcon,
  ShieldIcon,
  SparklesIcon,
  TrendUpIcon,
  WalletIcon,
} from "@/components/Icons";

const features = [
  {
    Icon: CalculatorIcon,
    title: "Accurate every time",
    description:
      "Automatic formulas calculate your revenue, total expenses, net profit or loss, profit margin and profit per item.",
  },
  {
    Icon: WalletIcon,
    title: "Built for Naira",
    description:
      "Every amount is displayed in Nigerian Naira with familiar comma grouping, so your figures always read clearly.",
  },
  {
    Icon: SaveIcon,
    title: "Save and revisit",
    description:
      "Save any calculation and return to it later. Your history stays available after you refresh or reopen the site.",
  },
  {
    Icon: ShieldIcon,
    title: "Private by design",
    description:
      "No account, no sign-up and no cloud upload. Your calculations are stored only in your own browser.",
  },
];

const steps = [
  {
    number: "01",
    title: "Enter your numbers",
    description:
      "Add the product name, buying price, selling price, quantity sold and any extra expenses such as transport or packaging.",
  },
  {
    number: "02",
    title: "Get instant results",
    description:
      "ProfitMate works out total revenue, total expenses, net profit or loss, margin and profit per item as you type.",
  },
  {
    number: "03",
    title: "Save and compare",
    description:
      "Save the calculation, then find it anytime under Saved Calculations. Search your history by product name.",
  },
];

export default function HomePage() {
  return (
    <div className="home">
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <SparklesIcon />
              Built for Nigerian businesses
            </span>

            <h1>
              Calculate Your Business <span className="accent">Profit</span> in
              Seconds
            </h1>

            <p className="hero-description">
              Stop guessing whether a sale made you money. Enter your costs and
              selling price to see your real profit, total expenses and margin —
              in Naira, in seconds.
            </p>

            <div className="hero-actions">
              <Link href="/calculator" className="btn btn-primary btn-lg">
                Start Calculating
                <ArrowRightIcon />
              </Link>
              <Link href="/saved" className="btn btn-ghost btn-lg">
                <HistoryIcon />
                View Saved Calculations
              </Link>
            </div>

            <ul className="hero-points">
              <li>
                <CheckIcon />
                No sign-up
              </li>
              <li>
                <CheckIcon />
                100% free
              </li>
              <li>
                <CheckIcon />
                Saved in your browser
              </li>
            </ul>

            <p className="hero-audience">
              For traders, shop owners, online sellers, artisans and food
              vendors across Nigeria.
            </p>
          </div>

          <div className="hero-visual" aria-label="Example profit calculation">
            <div className="hero-glow" aria-hidden="true" />

            <div className="preview-card">
              <div className="preview-head">
                <div>
                  <span className="preview-label">Example calculation</span>
                  <h2>Bulk bag of rice</h2>
                </div>
                <span className="pill pill-green">
                  <TrendUpIcon />
                  Profitable
                </span>
              </div>

              <div className="preview-profit">
                <span>Net profit</span>
                <strong>₦86,000.00</strong>
                <div className="preview-meta">
                  <span>
                    <PercentIcon />
                    19.1% margin
                  </span>
                  <span>20 bags sold</span>
                </div>
              </div>

              <div className="preview-rows">
                <div>
                  <span>Total revenue</span>
                  <strong>₦450,000.00</strong>
                </div>
                <div>
                  <span>Total expenses</span>
                  <strong>₦364,000.00</strong>
                </div>
                <div>
                  <span>Profit per item</span>
                  <strong className="text-positive">₦4,300.00</strong>
                </div>
              </div>

              <div className="preview-footer">
                <span className="preview-saved">
                  <CheckIcon />
                  Ready to save
                </span>
                <span>Auto-calculated</span>
              </div>
            </div>

            <div className="float-badge float-badge-one" aria-hidden="true">
              <span className="float-icon">
                <PercentIcon />
              </span>
              <div>
                <strong>19.1%</strong>
                <span>Profit margin</span>
              </div>
            </div>

            <div className="float-badge float-badge-two" aria-hidden="true">
              <span className="float-icon float-icon-green">
                <LockIcon />
              </span>
              <div>
                <strong>Private</strong>
                <span>Stored on your device</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section features-section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Why ProfitMate</span>
            <h2 className="section-title">
              The simple way to know your numbers
            </h2>
            <p className="section-sub">
              Built for business owners who want clarity without spreadsheets,
              accounting software or complicated formulas.
            </p>
          </div>

          <div className="feature-grid">
            {features.map(({ Icon, title, description }) => (
              <article className="feature-card" key={title}>
                <span className="feature-icon">
                  <Icon />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section steps-section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">How it works</span>
            <h2 className="section-title">From cost price to profit in 3 steps</h2>
            <p className="section-sub">
              No sign-up and no learning curve. Just your real business numbers.
            </p>
          </div>

          <div className="steps-grid">
            {steps.map((step) => (
              <article className="step-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>

          <div className="formula-strip" aria-label="Profit formula">
            <span>Total revenue</span>
            <span className="formula-symbol">−</span>
            <span>Total expenses</span>
            <span className="formula-symbol">=</span>
            <strong>Net profit</strong>
          </div>
        </div>
      </section>

      <section className="section cta-section">
        <div className="container">
          <div className="cta-band">
            <div className="cta-copy">
              <span className="cta-eyebrow">
                <SparklesIcon />
                Ready when you are
              </span>
              <h2>Ready to see your real profit?</h2>
              <p>
                It takes less than a minute. Enter your figures, get your
                result, and save it for later — free and private.
              </p>
              <div className="cta-actions">
                <Link href="/calculator" className="btn btn-white btn-lg">
                  Open the Calculator
                  <ArrowRightIcon />
                </Link>
                <Link href="/saved" className="cta-link">
                  View saved calculations
                  <ArrowRightIcon />
                </Link>
              </div>
            </div>

            <div className="cta-illustration" aria-hidden="true">
              <div className="cta-coin cta-coin-one">₦</div>
              <div className="cta-coin cta-coin-two">₦</div>
              <div className="cta-card">
                <span>Net profit</span>
                <strong>₦86,000.00</strong>
                <div className="cta-meter">
                  <span />
                </div>
                <small>19.1% margin</small>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
