"use client";

import Link from "next/link";
import { usePwa } from "./PwaProvider";

export default function AppLink({ href, children, ...props }) {
  const { online } = usePwa();
  if (online !== true) {
    const [path, query] = href.split("?");
    const basePath = process.env.NEXT_PUBLIC_APP_BASE_PATH || "";
    const trailingSlash =
      process.env.NEXT_PUBLIC_APP_TRAILING_SLASH === "true";
    const routePath =
      trailingSlash && path !== "/" && !path.endsWith("/") ? `${path}/` : path;
    const offlineHref = `${basePath}${routePath}${query ? `?${query}` : ""}`;
    return (
      <a href={offlineHref} {...props}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} prefetch={false} {...props}>
      {children}
    </Link>
  );
}
