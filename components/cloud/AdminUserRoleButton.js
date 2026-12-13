"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setUserRole } from "@/app/actions/admin";
import { ShieldIcon } from "@/components/Icons";

export default function AdminUserRoleButton({ userId, role, isSelf }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isAdmin = role === "admin";

  function handleClick() {
    const nextRole = isAdmin ? "user" : "admin";
    const confirmed = window.confirm(
      isAdmin
        ? "Remove administrator access from this account?"
        : "Give this account platform administrator access? Admins can see all businesses and users.",
    );
    if (!confirmed) return;

    startTransition(async () => {
      const result = await setUserRole(userId, nextRole);
      if (result?.error) {
        window.alert(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      className={isAdmin ? "btn btn-ghost btn-sm" : "btn btn-primary btn-sm"}
      onClick={handleClick}
      disabled={pending || (isSelf && isAdmin)}
      title={isSelf && isAdmin ? "You cannot remove your own admin access" : undefined}
    >
      <ShieldIcon />
      {pending
        ? "Saving…"
        : isAdmin
          ? "Remove admin"
          : "Make admin"}
    </button>
  );
}
