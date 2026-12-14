"use client";

import { usePathname } from "next/navigation";
import AppLink from "./AppLink";
import Brand from "./Brand";
import {
  ArrowRightIcon,
  CalculatorIcon,
  ProfileIcon,
  ReceiptIcon,
  LockIcon,
  WalletIcon,
} from "./Icons";
import InstallAppButton from "./InstallAppButton";

export default function Footer() {
  const pathname = usePathname();
  const year = new Date().getFullYear();

  if (pathname === "/" || pathname === "/login" || pathname.startsWith("/app")) {
    return null;
  }

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand />
            <p>
              Calculate profits, keep sales records and track business expenses.
              Your local records stay on this device.
            </p>
            <span className="footer-privacy">
              <LockIcon />
              Your calculations stay on your device.
            </span>
          </div>

          <div className="footer-column">
            <h2>Explore</h2>
            <AppLink href="/">Home</AppLink>
            <AppLink href="/calculator">
              <CalculatorIcon />
              Profit calculator
            </AppLink>
            <AppLink href="/records">
              <ReceiptIcon />
              Business records
            </AppLink>
            <AppLink href="/expenses">
              <WalletIcon />
              Expenses
            </AppLink>
            <AppLink href="/profile">
              <ProfileIcon />
              Profile &amp; settings
            </AppLink>
          </div>

          <div className="footer-column">
            <h2>Get started</h2>
            <p className="footer-note">
              Enter your buying price, selling price, quantity and extra costs.
              Business Record does the rest.
            </p>
            <AppLink href="/calculator" className="footer-cta">
              Calculate my profit
              <ArrowRightIcon />
            </AppLink>
            <InstallAppButton className="btn btn-ghost footer-install" />
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {year} Business Record. All rights reserved.</p>
          <p>Built for Nigerian traders, artisans and shop owners.</p>
        </div>
      </div>
    </footer>
  );
}
