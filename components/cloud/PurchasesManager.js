"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPurchase, deletePurchase } from "@/app/actions/purchases";
import { formatNaira, toNumber } from "@/lib/format";
import {
  formatDate,
  statusLabel,
  todayInputValue,
} from "@/lib/cloud";
import {
  ArrowRightIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  CheckIcon,
} from "@/components/Icons";
import { BoxIcon, TruckIcon } from "@/components/cloud/CloudIcons";

function newLine() {
  return {
    key: `purchase-line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    productId: "",
    quantity: "1",
    unitCost: "",
  };
}

function itemCount(purchase) {
  if (Array.isArray(purchase.purchase_items)) {
    if (purchase.purchase_items[0]?.count !== undefined) {
      return Number(purchase.purchase_items[0].count) || 0;
    }
    return purchase.purchase_items.length;
  }
  return 0;
}

export default function PurchasesManager({ purchases, products, canManage }) {
  const router = useRouter();
  const formRef = useRef(null);
  const [lines, setLines] = useState([
    { key: "purchase-line-initial", productId: "", quantity: "1", unitCost: "" },
  ]);
  const [notice, setNotice] = useState(null);
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 5500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const productMap = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  const totalCost = lines.reduce((total, line) => {
    return total + toNumber(line.quantity) * toNumber(line.unitCost);
  }, 0);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return purchases;
    return purchases.filter((purchase) =>
      [purchase.supplier_name, purchase.reference, purchase.notes]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(search)),
    );
  }, [purchases, query]);

  function updateLine(key, patch) {
    setLines((current) =>
      current.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
  }

  function chooseProduct(key, productId) {
    const product = productMap.get(productId);
    updateLine(key, {
      productId,
      unitCost: product ? String(product.buying_price ?? "") : "",
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    setNotice(null);

    const formData = new FormData(event.currentTarget);
    const payloadItems = lines
      .filter((line) => line.productId)
      .map((line) => ({
        product_id: line.productId,
        quantity: toNumber(line.quantity),
        unit_cost: toNumber(line.unitCost),
      }));

    if (payloadItems.length === 0) {
      setNotice({ type: "error", message: "Choose at least one product for this purchase." });
      return;
    }
    if (payloadItems.some((item) => item.quantity <= 0)) {
      setNotice({ type: "error", message: "Each purchase quantity must be greater than zero." });
      return;
    }

    const payload = {
      supplier_name: String(formData.get("supplier_name") || "").trim(),
      reference: String(formData.get("reference") || "").trim(),
      purchase_date: String(formData.get("purchase_date") || todayInputValue()),
      notes: String(formData.get("notes") || "").trim(),
      items: payloadItems,
    };

    startTransition(async () => {
      const result = await createPurchase(payload);
      if (result?.error) {
        setNotice({ type: "error", message: result.error });
        return;
      }

      formRef.current?.reset();
      setLines([newLine()]);
      setNotice({
        type: "success",
        message: result.message || "Purchase recorded and stock updated.",
      });
      router.refresh();
    });
  }

  function handleDelete(purchase) {
    const confirmed = window.confirm(
      `Delete this purchase${purchase.supplier_name ? ` from ${purchase.supplier_name}` : ""}? Stock will be reduced and the purchase removed. If the stock was already sold, deletion will be blocked.`,
    );
    if (!confirmed) return;

    startTransition(async () => {
      const result = await deletePurchase(purchase.id);
      if (result?.error) {
        setNotice({ type: "error", message: result.error });
        return;
      }
      setNotice({ type: "success", message: result.message || "Purchase deleted." });
      router.refresh();
    });
  }

  return (
    <div className="cloud-manager">
      <div className="cloud-section-head">
        <div>
          <span className="eyebrow"><TruckIcon /> Purchases</span>
          <h1>Purchases</h1>
          <p>
            Record stock bought from suppliers. Purchases increase stock and
            update each product&apos;s latest buying price.
          </p>
        </div>
        <a href="#new-purchase" className="btn btn-primary">
          <PlusIcon /> New purchase
        </a>
      </div>

      {notice ? (
        <p
          className={`cloud-alert cloud-alert-${notice.type}`}
          role={notice.type === "error" ? "alert" : "status"}
        >
          {notice.message}
        </p>
      ) : null}

      {products.length === 0 ? (
        <section className="cloud-panel cloud-start-panel">
          <div className="cloud-start-icon"><BoxIcon /></div>
          <div>
            <h2>Add products before recording purchases</h2>
            <p>
              A purchase adds stock to an existing product and can update its
              buying price.
            </p>
          </div>
          <Link href="/app/products#new-product" className="btn btn-primary">
            Add a product <ArrowRightIcon />
          </Link>
        </section>
      ) : null}

      {canManage ? (
        <section className="cloud-panel" id="new-purchase">
          <form ref={formRef} className="cloud-form" onSubmit={handleSubmit}>
            <div className="cloud-form-head">
              <div>
                <h2>Record a purchase</h2>
                <p>
                  Enter the supplier and the stock you received. Buying prices
                  are prefilled from your catalogue.
                </p>
              </div>
              <span className="cloud-form-total">
                Purchase total <strong>{formatNaira(totalCost)}</strong>
              </span>
            </div>

            <div className="field-grid">
              <div className="field">
                <label htmlFor="purchase-supplier">Supplier name (optional)</label>
                <input
                  id="purchase-supplier"
                  name="supplier_name"
                  className="input"
                  type="text"
                  maxLength={120}
                  placeholder="e.g. Kano Wholesale Market"
                />
              </div>
              <div className="field">
                <label htmlFor="purchase-date">Purchase date <span className="required-mark">*</span></label>
                <input
                  id="purchase-date"
                  name="purchase_date"
                  className="input"
                  type="date"
                  defaultValue={todayInputValue()}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="purchase-reference">Supplier invoice / reference (optional)</label>
              <input
                id="purchase-reference"
                name="reference"
                className="input"
                type="text"
                maxLength={80}
                placeholder="e.g. INV-2026-001"
              />
            </div>

            <div className="cloud-line-items">
              <div className="cloud-line-head">
                <strong>Items received</strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setLines((current) => [...current, newLine()])}
                  disabled={products.length === 0}
                >
                  <PlusIcon /> Add item
                </button>
              </div>

              {lines.map((line, index) => {
                const product = productMap.get(line.productId);
                return (
                  <div className="cloud-line" key={line.key}>
                    <div className="field cloud-line-product">
                      <label htmlFor={`purchase-product-${line.key}`}>Product</label>
                      <select
                        id={`purchase-product-${line.key}`}
                        className="input"
                        value={line.productId}
                        onChange={(event) =>
                          chooseProduct(line.key, event.target.value)
                        }
                        required
                      >
                        <option value="">Choose a product</option>
                        {products.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.name} — {option.unit}
                          </option>
                        ))}
                      </select>
                      {product ? (
                        <small className="field-help">
                          Stock now: {Number(product.stock_quantity)} {product.unit}
                        </small>
                      ) : null}
                    </div>

                    <div className="field">
                      <label htmlFor={`purchase-qty-${line.key}`}>Qty</label>
                      <input
                        id={`purchase-qty-${line.key}`}
                        className="input"
                        type="number"
                        min="0.001"
                        step="0.001"
                        value={line.quantity}
                        onChange={(event) =>
                          updateLine(line.key, { quantity: event.target.value })
                        }
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor={`purchase-cost-${line.key}`}>Unit cost (₦)</label>
                      <input
                        id={`purchase-cost-${line.key}`}
                        className="input"
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.unitCost}
                        onChange={(event) =>
                          updateLine(line.key, { unitCost: event.target.value })
                        }
                        required
                      />
                    </div>

                    <div className="cloud-line-total">
                      <span>Line total</span>
                      <strong>
                        {formatNaira(toNumber(line.quantity) * toNumber(line.unitCost))}
                      </strong>
                    </div>

                    <button
                      type="button"
                      className="cloud-icon-action"
                      onClick={() =>
                        setLines((current) =>
                          current.length === 1
                            ? current
                            : current.filter((row) => row.key !== line.key),
                        )
                      }
                      disabled={lines.length === 1}
                      aria-label={`Remove item ${index + 1}`}
                      title="Remove item"
                    >
                      <TrashIcon />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="field">
              <label htmlFor="purchase-notes">Notes (optional)</label>
              <input
                id="purchase-notes"
                name="notes"
                className="input"
                type="text"
                maxLength={500}
                placeholder="e.g. Balance paid next week"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={pending || products.length === 0}
            >
              {pending ? "Recording purchase…" : "Save purchase"}
              {!pending ? <CheckIcon /> : null}
            </button>
          </form>
        </section>
      ) : (
        <p className="cloud-note cloud-note-panel">
          You have view-only access. Ask the owner or a manager to record
          purchases.
        </p>
      )}

      <section className="cloud-panel cloud-list-panel">
        <div className="cloud-panel-head">
          <div>
            <h2>Purchase history</h2>
            <p>{filtered.length} of {purchases.length} recent purchases shown</p>
          </div>
        </div>

        <div className="cloud-list-toolbar">
          <div className="cloud-search">
            <SearchIcon />
            <input
              type="search"
              className="input"
              placeholder="Search supplier or reference"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search purchases"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="cloud-empty">
            <span className="cloud-empty-icon"><TruckIcon /></span>
            <h2>No purchases to show</h2>
            <p>
              {purchases.length === 0
                ? "Record stock bought from a supplier and it will appear here."
                : "No purchases match this search."}
            </p>
          </div>
        ) : (
          <div className="cloud-table-wrap">
            <table className="cloud-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Supplier</th>
                  <th>Reference</th>
                  <th className="is-numeric">Items</th>
                  <th className="is-numeric">Total cost</th>
                  <th>Status</th>
                  <th className="is-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((purchase) => (
                  <tr key={purchase.id}>
                    <td>{formatDate(purchase.purchase_date)}</td>
                    <td>
                      <div className="cloud-table-main">
                        <strong>{purchase.supplier_name || "Supplier"}</strong>
                        {purchase.notes ? <small>{purchase.notes}</small> : null}
                      </div>
                    </td>
                    <td>{purchase.reference || "—"}</td>
                    <td className="is-numeric">{itemCount(purchase)}</td>
                    <td className="is-numeric">{formatNaira(purchase.total_cost)}</td>
                    <td>
                      <span className={`cloud-badge cloud-badge-${purchase.status}`}>
                        {statusLabel(purchase.status)}
                      </span>
                    </td>
                    <td className="is-actions">
                      <div className="cloud-row-actions">
                        <Link
                          href={`/app/purchases/${purchase.id}`}
                          className="cloud-text-link"
                        >
                          View
                        </Link>
                        {canManage ? (
                          <button
                            type="button"
                            className="cloud-icon-action"
                            title="Delete purchase"
                            aria-label="Delete purchase"
                            onClick={() => handleDelete(purchase)}
                            disabled={pending}
                          >
                            <TrashIcon />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="cloud-table-note">
          Showing the latest 100 purchases. Deleting a purchase reverses its stock
          only when the stock is still available.
        </p>
      </section>
    </div>
  );
}
