"use client";

import { useFormStatus } from "react-dom";

export default function SubmitButton({
  children,
  pendingText = "Saving…",
  className = "btn btn-primary",
  disabled = false,
  ...props
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      className={className}
      disabled={pending || disabled}
      {...props}
    >
      {pending ? pendingText : children}
    </button>
  );
}
