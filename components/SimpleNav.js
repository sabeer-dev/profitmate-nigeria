"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, PlusIcon, ReceiptIcon } from "@/components/Icons";

function AnalyticsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 20h16" />
      <path d="M7 16V9" />
      <path d="M12 16V5" />
      <path d="M17 16v-7" />
    </svg>
  );
}

const links = [
  { href: "/app", label: "Dashboard", Icon: HomeIcon },
  { href: "/app/add", label: "Add Record", Icon: PlusIcon },
  { href: "/app/records", label: "My Records", Icon: ReceiptIcon },
  { href: "/app/analytics", label: "Analytics", Icon: AnalyticsIcon },
];

function SignOutIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H10" />
      <path d="M14 8l4 4-4 4M9 12h9" />
    </svg>
  );
}

function isActive(pathname, href) {
  return href === "/app" ? pathname === "/app" : pathname.startsWith(href);
}

export default function SimpleNav() {
  const pathname = usePathname();

  return (
    <>
      <nav className="simple-nav" aria-label="Main navigation">
        {links.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={`simple-nav-link ${isActive(pathname, href) ? "is-active" : ""}`}
            aria-current={isActive(pathname, href) ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>

      <nav className="simple-mobile-nav" aria-label="Mobile navigation">
        {links.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className={`simple-mobile-link ${isActive(pathname, href) ? "is-active" : ""}`}
            aria-current={isActive(pathname, href) ? "page" : undefined}
          >
            <Icon />
            <span>{label}</span>
          </Link>
        ))}
        <form action="/auth/signout" method="post" className="simple-mobile-signout">
          <button type="submit" className="simple-mobile-link">
            <SignOutIcon />
            <span>Sign Out</span>
          </button>
        </form>
      </nav>
    </>
  );
}
