import Link from "next/link";
import Brand from "./Brand";
import {
  ArrowRightIcon,
  CalculatorIcon,
  HistoryIcon,
  LockIcon,
} from "./Icons";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand />
            <p>
              Know your costs. Calculate your profit. A simple, private profit
              calculator built for Nigerian businesses.
            </p>
            <span className="footer-privacy">
              <LockIcon />
              Your calculations stay on your device.
            </span>
          </div>

          <div className="footer-column">
            <h3>Explore</h3>
            <Link href="/">Home</Link>
            <Link href="/calculator">
              <CalculatorIcon />
              Profit calculator
            </Link>
            <Link href="/saved">
              <HistoryIcon />
              Saved calculations
            </Link>
          </div>

          <div className="footer-column">
            <h3>Get started</h3>
            <p className="footer-note">
              Enter your buying price, selling price, quantity and extra costs.
              ProfitMate does the rest.
            </p>
            <Link href="/calculator" className="footer-cta">
              Calculate my profit
              <ArrowRightIcon />
            </Link>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {year} ProfitMate Nigeria. All rights reserved.</p>
          <p>Built for Nigerian traders, artisans and shop owners.</p>
        </div>
      </div>
    </footer>
  );
}
