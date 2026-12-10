import AppLink from "./AppLink";

export default function Brand({ href = "/", className = "" }) {
  return (
    <AppLink href={href} className={`brand ${className}`.trim()}>
      <span className="brand-mark" aria-hidden="true">
        B
      </span>
      <span className="brand-copy">
        <span className="brand-name">Business Record</span>
        <span className="brand-sub">Nigeria</span>
      </span>
    </AppLink>
  );
}
