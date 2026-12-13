"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  adjustProductStock,
  saveProduct,
  setProductActive,
} from "@/app/actions/products";
import { formatNaira } from "@/lib/format";
import { formatQuantity } from "@/lib/cloud";
import {
  PlusIcon,
  SearchIcon,
  EditIcon,
  TrashIcon,
  CheckIcon,
} from "@/components/Icons";
import { BoxIcon as CloudBoxIcon } from "@/components/cloud/CloudIcons";

const emptyProduct = {
  id: "",
  name: "",
  sku: "",
  category: "",
  unit: "pcs",
  buying_price: "",
  selling_price: "",
  stock_quantity: "",
  reorder_level: "",
};

function ProductForm({ product, onSaved, onCancel, disabled }) {
  const formRef = useRef(null);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const value = product || emptyProduct;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await saveProduct(null, formData);
      if (result?.error) {
        setError(result.error);
        return;
      }
      formRef.current?.reset();
      onSaved(result?.message || "Product saved.");
      router.refresh();
    });
  }

  return (
    <form
      ref={formRef}
      className="cloud-form"
      onSubmit={handleSubmit}
      key={value.id || "new"}
    >
      <div className="cloud-form-head">
        <div>
          <h2>{value.id ? "Edit product" : "Add a product"}</h2>
          <p>
            {value.id
              ? "Update the details below. Stock history stays intact."
              : "Products you sell, with their buying and selling prices."}
          </p>
        </div>
        {value.id ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
            Cancel edit
          </button>
        ) : null}
      </div>

      <input type="hidden" name="id" value={value.id} />

      <div className="field">
        <label htmlFor="product-name">Product name <span className="required-mark">*</span></label>
        <input
          id="product-name"
          name="name"
          className="input"
          type="text"
          maxLength={160}
          placeholder="e.g. Bag of rice (50kg)"
          defaultValue={value.name}
          required
        />
      </div>

      <div className="field-grid">
        <div className="field">
          <label htmlFor="product-sku">SKU / code</label>
          <input
            id="product-sku"
            name="sku"
            className="input"
            type="text"
            maxLength={60}
            placeholder="Optional"
            defaultValue={value.sku || ""}
          />
        </div>
        <div className="field">
          <label htmlFor="product-category">Category</label>
          <input
            id="product-category"
            name="category"
            className="input"
            type="text"
            maxLength={80}
            placeholder="e.g. Foodstuff"
            defaultValue={value.category || ""}
          />
        </div>
      </div>

      <div className="field-grid">
        <div className="field">
          <label htmlFor="product-unit">Unit <span className="required-mark">*</span></label>
          <input
            id="product-unit"
            name="unit"
            className="input"
            type="text"
            maxLength={20}
            placeholder="pcs, bag, kg"
            defaultValue={value.unit || "pcs"}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="product-reorder">Reorder level</label>
          <input
            id="product-reorder"
            name="reorder_level"
            className="input"
            type="number"
            min="0"
            step="0.001"
            placeholder="e.g. 5"
            defaultValue={value.reorder_level ?? ""}
          />
        </div>
      </div>

      <div className="field-grid">
        <div className="field">
          <label htmlFor="product-buying">Buying price (₦)</label>
          <input
            id="product-buying"
            name="buying_price"
            className="input"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            defaultValue={value.buying_price ?? ""}
          />
        </div>
        <div className="field">
          <label htmlFor="product-selling">Selling price (₦)</label>
          <input
            id="product-selling"
            name="selling_price"
            className="input"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            defaultValue={value.selling_price ?? ""}
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="product-stock">Opening stock quantity</label>
        <input
          id="product-stock"
          name="stock_quantity"
          className="input"
          type="number"
          min="0"
          step="0.001"
          placeholder="0"
          defaultValue={value.stock_quantity ?? ""}
          disabled={Boolean(value.id)}
        />
        <small className="field-help">
          {value.id
            ? "Use Adjust stock in the product list to correct stock and keep an audit trail."
            : "Use purchases to add stock later; line items keep their own cost."}
        </small>
      </div>

      {error ? (
        <p className="cloud-alert cloud-alert-error" role="alert">{error}</p>
      ) : null}

      <button type="submit" className="btn btn-primary" disabled={pending || disabled}>
        {pending ? "Saving…" : value.id ? "Save changes" : "Add product"}
        {!pending ? <PlusIcon /> : null}
      </button>
    </form>
  );
}

export default function ProductsManager({ products, canManage }) {
  const router = useRouter();
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("active");
  const [notice, setNotice] = useState(null);
  const [adjusting, setAdjusting] = useState(null);
  const [adjustValue, setAdjustValue] = useState("");
  const [adjustNotes, setAdjustNotes] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return products.filter((product) => {
      if (status === "active" && !product.is_active) return false;
      if (status === "archived" && product.is_active) return false;
      if (!search) return true;
      return [product.name, product.sku, product.category, product.unit]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(search));
    });
  }, [products, query, status]);

  const activeCount = products.filter((product) => product.is_active).length;
  const archivedCount = products.length - activeCount;
  const outOfStock = products.filter(
    (product) => product.is_active && Number(product.stock_quantity) <= 0,
  ).length;
  const stockValue = products
    .filter((product) => product.is_active)
    .reduce(
      (total, product) =>
        total +
        Number(product.stock_quantity || 0) * Number(product.buying_price || 0),
      0,
    );

  function handleArchive(product) {
    if (!canManage) return;
    const action = product.is_active ? "Archive" : "Restore";
    const confirmed = window.confirm(
      product.is_active
        ? `Archive ${product.name}? Its sales and purchase history will be kept.`
        : `Restore ${product.name} to the active product list?`,
    );
    if (!confirmed) return;

    startTransition(async () => {
      const result = await setProductActive(product.id, !product.is_active);
      if (result?.error) {
        setNotice({ type: "error", message: result.error });
        return;
      }
      setNotice({ type: "success", message: `${action}d ${product.name}.` });
      router.refresh();
    });
  }

  function openAdjust(product) {
    setAdjusting(product);
    setAdjustValue(String(product.stock_quantity ?? ""));
    setAdjustNotes("");
  }

  function handleAdjust(event) {
    event.preventDefault();
    if (!adjusting) return;

    startTransition(async () => {
      const result = await adjustProductStock({
        productId: adjusting.id,
        newQuantity: adjustValue,
        notes: adjustNotes,
      });

      if (result?.error) {
        setNotice({ type: "error", message: result.error });
        return;
      }

      setNotice({
        type: "success",
        message: `Stock for ${adjusting.name} is now ${formatQuantity(adjustValue)}.`,
      });
      setAdjusting(null);
      router.refresh();
    });
  }

  return (
    <div className="cloud-manager">
      <div className="cloud-section-head">
        <div>
          <span className="eyebrow"><CloudBoxIcon /> Products &amp; inventory</span>
          <h1>Products</h1>
          <p>
            Keep buying prices, selling prices and stock levels in one place.
            Sales and purchases update stock automatically.
          </p>
        </div>
        <a href="#new-product" className="btn btn-primary">
          <PlusIcon /> New product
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

      <div className="cloud-stats cloud-stats-compact">
        <div className="cloud-stat-card">
          <span>Active products</span>
          <strong>{formatQuantity(activeCount)}</strong>
        </div>
        <div className="cloud-stat-card">
          <span>Archived</span>
          <strong>{formatQuantity(archivedCount)}</strong>
        </div>
        <div className={`cloud-stat-card ${outOfStock ? "is-warning" : ""}`}>
          <span>Out of stock</span>
          <strong>{formatQuantity(outOfStock)}</strong>
        </div>
        <div className="cloud-stat-card">
          <span>Stock value (cost)</span>
          <strong>{formatNaira(stockValue)}</strong>
        </div>
      </div>

      <div className="cloud-two-col">
        <section className="cloud-panel" id="new-product">
          <ProductForm
            product={editing}
            onSaved={(message) => {
              setEditing(null);
              setNotice({ type: "success", message });
            }}
            onCancel={() => setEditing(null)}
            disabled={!canManage}
          />
          {!canManage ? (
            <p className="cloud-note">
              You have view-only access. Ask the owner or a manager to change
              products.
            </p>
          ) : null}
        </section>

        <section className="cloud-panel cloud-list-panel">
          <div className="cloud-list-toolbar">
            <div className="cloud-search">
              <SearchIcon />
              <input
                type="search"
                className="input"
                placeholder="Search name, SKU or category"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search products"
              />
            </div>
            <select
              className="input cloud-select"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              aria-label="Filter products by status"
            >
              <option value="active">Active</option>
              <option value="archived">Archived</option>
              <option value="all">All products</option>
            </select>
          </div>

          {adjusting ? (
            <form className="cloud-adjust-card" onSubmit={handleAdjust}>
              <div>
                <strong>Adjust stock: {adjusting.name}</strong>
                <p>
                  Current stock: {formatQuantity(adjusting.stock_quantity)}{" "}
                  {adjusting.unit}. This creates an inventory adjustment, not a
                  purchase or sale.
                </p>
              </div>
              <div className="cloud-adjust-inputs">
                <input
                  className="input"
                  type="number"
                  min="0"
                  step="0.001"
                  value={adjustValue}
                  onChange={(event) => setAdjustValue(event.target.value)}
                  aria-label="New stock quantity"
                  required
                />
                <input
                  className="input"
                  type="text"
                  maxLength={300}
                  placeholder="Reason (optional)"
                  value={adjustNotes}
                  onChange={(event) => setAdjustNotes(event.target.value)}
                  aria-label="Stock adjustment reason"
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
                  Save
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setAdjusting(null)}
                  disabled={pending}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : null}

          {filtered.length === 0 ? (
            <div className="cloud-empty">
              <span className="cloud-empty-icon"><CloudBoxIcon /></span>
              <h2>No products to show</h2>
              <p>
                {products.length === 0
                  ? "Add your first product so you can start recording purchases and sales."
                  : "No products match this search or filter."}
              </p>
              {products.length === 0 && canManage ? (
                <a href="#new-product" className="btn btn-primary btn-sm">
                  Add a product
                </a>
              ) : null}
            </div>
          ) : (
            <div className="cloud-table-wrap">
              <table className="cloud-table cloud-products-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="is-numeric">Buy</th>
                    <th className="is-numeric">Sell</th>
                    <th className="is-numeric">Stock</th>
                    <th>Status</th>
                    <th className="is-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((product) => {
                    const stock = Number(product.stock_quantity || 0);
                    const reorder = Number(product.reorder_level || 0);
                    const low = product.is_active && stock <= reorder;
                    return (
                      <tr key={product.id}>
                        <td>
                          <div className="cloud-table-main">
                            <strong>{product.name}</strong>
                            <small>
                              {[product.sku, product.category, product.unit]
                                .filter(Boolean)
                                .join(" · ")}
                            </small>
                          </div>
                        </td>
                        <td className="is-numeric">{formatNaira(product.buying_price)}</td>
                        <td className="is-numeric">{formatNaira(product.selling_price)}</td>
                        <td className={`is-numeric ${low ? "is-warning-text" : ""}`}>
                          {formatQuantity(stock)} {product.unit}
                          {low ? <small className="cloud-inline-warning">Low</small> : null}
                        </td>
                        <td>
                          <span className={`cloud-badge ${product.is_active ? "cloud-badge-active" : ""}`}>
                            {product.is_active ? "Active" : "Archived"}
                          </span>
                        </td>
                        <td className="is-actions">
                          {canManage ? (
                            <div className="cloud-row-actions">
                              <button
                                type="button"
                                className="cloud-icon-action"
                                title="Edit product"
                                aria-label={`Edit ${product.name}`}
                                onClick={() => {
                                  setEditing(product);
                                  document.getElementById("new-product")?.scrollIntoView({ behavior: "smooth", block: "start" });
                                }}
                              >
                                <EditIcon />
                              </button>
                              <button
                                type="button"
                                className="cloud-icon-action"
                                title="Adjust stock"
                                aria-label={`Adjust stock for ${product.name}`}
                                onClick={() => openAdjust(product)}
                              >
                                <CloudBoxIcon />
                              </button>
                              <button
                                type="button"
                                className="cloud-icon-action"
                                title={product.is_active ? "Archive product" : "Restore product"}
                                aria-label={product.is_active ? `Archive ${product.name}` : `Restore ${product.name}`}
                                onClick={() => handleArchive(product)}
                                disabled={pending}
                              >
                                {product.is_active ? <TrashIcon /> : <CheckIcon />}
                              </button>
                            </div>
                          ) : (
                            <span className="cloud-muted">View only</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="cloud-table-note">
            Buying price is used for profit calculations. Stock is reduced by
            sales and increased by purchases.
          </p>
        </section>
      </div>
    </div>
  );
}
