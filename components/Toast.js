"use client";

import { useEffect } from "react";
import { AlertIcon, CheckIcon, CloseIcon, InfoIcon } from "./Icons";

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => onClose(), 4500);
    return () => window.clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const Icon =
    toast.type === "success"
      ? CheckIcon
      : toast.type === "error"
        ? AlertIcon
        : InfoIcon;

  return (
    <div
      className={`toast toast-${toast.type || "info"}`}
      role="status"
      aria-live="polite"
    >
      <span className="toast-icon">
        <Icon />
      </span>
      <div className="toast-copy">
        <strong>{toast.title}</strong>
        {toast.message ? <p>{toast.message}</p> : null}
      </div>
      <button
        type="button"
        className="toast-close"
        aria-label="Dismiss notification"
        onClick={onClose}
      >
        <CloseIcon />
      </button>
    </div>
  );
}
