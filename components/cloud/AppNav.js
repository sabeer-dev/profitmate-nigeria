"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HomeIcon,
  ReceiptIcon,
  WalletIcon,
  ShieldIcon,
} from "@/components/Icons";
import {
  BoxIcon,
  ReportIcon,
  SettingsIcon,
  TruckIcon,
} from "@/components/cloud/CloudIcons";

const links = [
  { href: "/app", label: "Overview", Icon: HomeIcon },
  { href: "/app/products", label: "Products", Icon: BoxIcon },
  { href: "/app/sales", label: "Sales", Icon: ReceiptIcon },
  { href: "/app/purchases", label: "Purchases", Icon: TruckIcon },
  { href: "/app/expenses", label: "Expenses", Icon: WalletIcon },
  { href: "/app/reports", label: "Reports", Icon: ReportIcon },
  { href: "/app/settings", label: "Settings", Icon: SettingsIcon },
];

export default function AppNav({ isAdmin = false }) {
  const pathname = usePathname();
  const navigation = isAdmin
    ? [...links, { href: "/app/admin", label: "Admin", Icon: ShieldIcon }]
    : links;

  return (
    <nav className="cloud-nav" aria-label="Business workspace navigation">
      {navigation.map(({ href, label, Icon }) => {
        const active =
          href === "/app"
            ? pathname === "/app"
            : pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            className={`cloud-nav-link ${active ? "is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
