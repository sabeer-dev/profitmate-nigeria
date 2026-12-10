"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Brand from "./Brand";
import {
  ArrowRightIcon,
  CalculatorIcon,
  CloseIcon,
  HistoryIcon,
  HomeIcon,
  MenuIcon,
} from "./Icons";

const links = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/calculator", label: "Calculator", Icon: CalculatorIcon },
  { href: "/saved", label: "Saved Calculations", Icon: HistoryIcon },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open]);

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Brand />

        <nav className="desktop-nav" aria-label="Primary navigation">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`nav-link ${isActive(href) ? "is-active" : ""}`}
              aria-current={isActive(href) ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <Link href="/calculator" className="btn btn-primary header-cta">
            Start Calculating
            <ArrowRightIcon />
          </Link>
          <button
            type="button"
            className={`menu-toggle ${open ? "is-open" : ""}`}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      <div
        id="mobile-navigation"
        className={`mobile-menu ${open ? "open" : ""}`}
        aria-label="Mobile navigation"
      >
        <nav className="mobile-nav">
          {links.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className={`mobile-link ${isActive(href) ? "is-active" : ""}`}
              aria-current={isActive(href) ? "page" : undefined}
            >
              <Icon />
              {label}
            </Link>
          ))}
        </nav>
        <Link href="/calculator" className="btn btn-primary mobile-cta">
          Start Calculating
          <ArrowRightIcon />
        </Link>
      </div>
    </header>
  );
}
