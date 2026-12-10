import Link from "next/link";

export default function Brand({ href = "/", className = "" }) {
  return (
    <Link href={href} className={`brand ${className}`.trim()}>
      <span className="brand-mark" aria-hidden="true">
        ₦
      </span>
      <span className="brand-copy">
        <span className="brand-name">ProfitMate</span>
        <span className="brand-sub">Nigeria</span>
      </span>
    </Link>
  );
}
