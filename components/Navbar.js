"use client";

import { usePathname } from "next/navigation";
import Brand from "./Brand";
import InstallAppButton from "./InstallAppButton";
import AppLink from "./AppLink";
import {
  CalculatorIcon,
  ChartIcon,
  HomeIcon,
  ProfileIcon,
  ReceiptIcon,
  WalletIcon,
} from "./Icons";

const links = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/app", label: "Business", Icon: ChartIcon },
  { href: "/calculator", label: "Calculator", Icon: CalculatorIcon },
  { href: "/records", label: "Records", Icon: ReceiptIcon },
  { href: "/expenses", label: "Expenses", Icon: WalletIcon },
  { href: "/profile", label: "Profile", Icon: ProfileIcon },
];

export default function Navbar() {
  const pathname = usePathname();

  if (pathname === "/" || pathname === "/login" || pathname.startsWith("/app")) {
    return null;
  }

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Primary navigation">
            {links.map(({ href, label }) => (
              <AppLink
                key={href}
                href={href}
                className={`nav-link ${isActive(href) ? "is-active" : ""}`}
                aria-current={isActive(href) ? "page" : undefined}
              >
                {label}
              </AppLink>
            ))}
          </nav>
          <div className="header-actions">
            <AppLink href="/login" className="btn btn-ghost header-signin">
              Sign in
            </AppLink>
            <InstallAppButton className="btn btn-primary header-cta" />
          </div>
        </div>
      </header>
      <nav className="app-bottom-nav" aria-label="Application navigation">
        {links.map(({ href, label, Icon }) => (
          <AppLink
            key={href}
            href={href}
            className={`app-bottom-link ${isActive(href) ? "is-active" : ""}`}
            aria-current={isActive(href) ? "page" : undefined}
          >
            <Icon />
            <span>{label}</span>
          </AppLink>
        ))}
      </nav>
    </>
  );
}
