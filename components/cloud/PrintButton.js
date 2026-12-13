"use client";

export default function PrintButton({
  children = "Print",
  className = "btn btn-ghost",
}) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      {children}
    </button>
  );
}
