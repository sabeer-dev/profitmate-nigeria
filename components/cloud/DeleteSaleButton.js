"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteSale } from "@/app/actions/sales";
import { TrashIcon } from "@/components/Icons";

export default function DeleteSaleButton({ saleId, customerName = "" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    const confirmed = window.confirm(
      `Delete the sale${customerName ? ` for ${customerName}` : ""}? Stock will be restored and the sale will be removed.`,
    );
    if (!confirmed) return;

    setError("");
    startTransition(async () => {
      const result = await deleteSale(saleId);
      if (result?.error) {
        setError(result.error);
        return;
      }
      router.push("/app/sales");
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
        <TrashIcon /> {pending ? "Deleting…" : "Delete sale"}
      </button>
      {error ? (
        <p className="cloud-alert cloud-alert-error" role="alert">{error}</p>
      ) : null}
    </div>
  );
}
