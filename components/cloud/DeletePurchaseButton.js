"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deletePurchase } from "@/app/actions/purchases";
import { TrashIcon } from "@/components/Icons";

export default function DeletePurchaseButton({ purchaseId, supplierName = "" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    const confirmed = window.confirm(
      `Delete this purchase${supplierName ? ` from ${supplierName}` : ""}? Stock will be reversed and the purchase removed.`,
    );
    if (!confirmed) return;

    setError("");
    startTransition(async () => {
      const result = await deletePurchase(purchaseId);
      if (result?.error) {
        setError(result.error);
        return;
      }
      router.push("/app/purchases");
      router.refresh();
    });
  }

  return (
    <div className="cloud-delete-wrap">
      <button
        type="button"
        className="btn btn-danger-ghost"
        onClick={handleDelete}
        disabled={pending}
      >
        <TrashIcon /> {pending ? "Deleting…" : "Delete purchase"}
      </button>
      {error ? (
        <p className="cloud-alert cloud-alert-error" role="alert">{error}</p>
      ) : null}
    </div>
  );
}
