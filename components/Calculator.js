"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AppLink from "./AppLink";
import { calculationSignature, computeTotals } from "@/lib/calculation";
import { formatNaira, formatPercent } from "@/lib/format";
import {
  addCalculation,
  getCalculations,
  updateCalculation,
} from "@/lib/storage";
import Toast from "./Toast";
import {
  AlertIcon,
  CalculatorIcon,
  CheckIcon,
  InfoIcon,
  LockIcon,
  ResetIcon,
  SaveIcon,
  TrendDownIcon,
  TrendUpIcon,
} from "./Icons";

const EMPTY_FORM = {
  businessName: "",
  productName: "",
  buyingPrice: "",
  sellingPrice: "",
  quantity: "",
  additionalExpenses: "",
};

const FIELD_ORDER = [
  "productName",
  "buyingPrice",
  "sellingPrice",
  "quantity",
  "additionalExpenses",
];

const AMOUNT_FIELDS = ["buyingPrice", "sellingPrice", "additionalExpenses"];

function parseInput(raw) {
  const text = String(raw ?? "").replace(/,/g, "").trim();
  if (text === "") return { value: 0, valid: true, empty: true };
  const value = Number(text);
  if (!Number.isFinite(value)) return { value: 0, valid: false, empty: false };
  return { value, valid: value >= 0, empty: false };
}

export default function Calculator() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const savingRef = useRef(false);
  const productRef = useRef(null);

  const closeToast = useCallback(() => setToast(null), []);

  const showToast = useCallback((type, title, message) => {
    setToast({
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      type,
      title,
      message,
    });
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("edit");
    if (!id) return;

    const record = getCalculations().find((item) => item.id === id);
    if (!record) {
      showToast(
        "error",
        "Calculation not found",
        "This saved calculation may have been deleted. You can start a new one instead.",
      );
      return;
    }

    setForm({
      businessName: record.businessName || "",
      productName: record.productName,
      buyingPrice: String(record.buyingPrice),
      sellingPrice: String(record.sellingPrice),
      quantity: String(record.quantity),
      additionalExpenses: String(record.additionalExpenses),
    });
    setEditingId(record.id);
  }, [showToast]);

  const parsed = useMemo(
    () => ({
      buyingPrice: parseInput(form.buyingPrice),
      sellingPrice: parseInput(form.sellingPrice),
      quantity: parseInput(form.quantity),
      additionalExpenses: parseInput(form.additionalExpenses),
    }),
    [form],
  );

  const totals = useMemo(
    () =>
      computeTotals({
        buyingPrice: parsed.buyingPrice.value,
        sellingPrice: parsed.sellingPrice.value,
        quantity: parsed.quantity.value,
        additionalExpenses: parsed.additionalExpenses.value,
      }),
    [parsed],
  );

  const quantityEntered = parsed.quantity.valid && parsed.quantity.value > 0;
  const profitTone =
    totals.netProfit > 0
      ? "profit-positive"
      : totals.netProfit < 0
        ? "profit-negative"
        : "profit-neutral";
  const profitLabel =
    totals.netProfit > 0
      ? "Net profit"
      : totals.netProfit < 0
        ? "Net loss"
        : "Break-even";

  function updateField(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => {
      if (!previous[name]) return previous;
      const next = { ...previous };
      delete next[name];
      return next;
    });
    setLastSaved(null);
  }

  function errorFor(name) {
    if (errors[name]) return errors[name];
    const field = parsed[name];
    if (field && !field.valid) {
      return name === "quantity"
        ? "Enter a quantity of 0 or more."
        : "Enter a valid amount of 0 or more.";
    }
    return "";
  }

  function validate() {
    const nextErrors = {};
    if (!form.productName.trim()) {
      nextErrors.productName =
        "Enter a product name so you can find this calculation later.";
    }

    AMOUNT_FIELDS.forEach((field) => {
      if (!parsed[field].valid) {
        nextErrors[field] = "Enter a valid amount of 0 or more.";
      }
    });

    if (!parsed.quantity.valid) {
      nextErrors.quantity = "Enter a valid quantity of 0 or more.";
    } else if (parsed.quantity.value <= 0) {
      nextErrors.quantity = "Quantity sold must be greater than 0.";
    }

    return nextErrors;
  }

  function focusFirstError(nextErrors) {
    const firstField = FIELD_ORDER.find((field) => nextErrors[field]);
    if (!firstField) return;
    window.requestAnimationFrame(() => {
      document.getElementById(`field-${firstField}`)?.focus();
    });
  }

  function handleSave() {
    if (savingRef.current) return;

    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      focusFirstError(nextErrors);
      showToast(
        "error",
        "Check your numbers",
        "Fix the highlighted fields, then save again.",
      );
      return;
    }

    savingRef.current = true;
    setSaving(true);

    try {
      const record = {
        id:
          editingId ||
          (typeof crypto !== "undefined" &&
          typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `calc-${Date.now()}-${Math.random().toString(16).slice(2)}`),
        businessName: form.businessName.trim().replace(/\s+/g, " "),
        productName: form.productName.trim().replace(/\s+/g, " "),
        buyingPrice: totals.buyingPrice,
        sellingPrice: totals.sellingPrice,
        quantity: totals.quantity,
        additionalExpenses: totals.additionalExpenses,
        totalRevenue: totals.totalRevenue,
        totalProductCost: totals.totalProductCost,
        totalExpenses: totals.totalExpenses,
        netProfit: totals.netProfit,
        profitMargin: totals.profitMargin,
        profitPerItem: totals.profitPerItem,
        createdAt: new Date().toISOString(),
      };

      const signature = calculationSignature(record);
      const now = Date.now();
      const duplicate = editingId
        ? null
        : getCalculations().find((item) => {
            const age = now - new Date(item.createdAt).getTime();
            return (
              age >= 0 &&
              age < 60_000 &&
              calculationSignature(item) === signature
            );
          });

      if (duplicate) {
        setLastSaved(duplicate);
        showToast(
          "info",
          "Already saved",
          "This exact calculation was saved a moment ago. Find it in Saved Calculations.",
        );
        return;
      }

      let savedRecord;
      if (editingId) {
        savedRecord = updateCalculation(record);
        setEditingId(null);
        const url = new URL(window.location.href);
        url.searchParams.delete("edit");
        window.history.replaceState(window.history.state, "", url);
        showToast(
          "success",
          "Calculation updated",
          `"${record.productName}" has been updated in your saved calculations.`,
        );
      } else {
        savedRecord = addCalculation(record);
        showToast(
          "success",
          "Calculation saved",
          `"${record.productName}" has been added to your saved calculations.`,
        );
      }
      setLastSaved(savedRecord);
    } catch {
      showToast(
        "error",
        "Could not save",
        "Your browser storage may be unavailable or full. Please try again.",
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function handleReset() {
    setForm(EMPTY_FORM);
    setErrors({});
    setLastSaved(null);
    setEditingId(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has("edit")) {
      url.searchParams.delete("edit");
      window.history.replaceState(window.history.state, "", url);
    }
    showToast(
      "info",
      "Calculator cleared",
      "All fields have been reset. Start with a fresh calculation.",
    );
    productRef.current?.focus();
  }

  function handleSubmit(event) {
    event.preventDefault();
    handleSave();
  }

  return (
    <div className="calculator-layout">
      <form className="panel form-panel" onSubmit={handleSubmit} noValidate>
        <div className="panel-head">
          <span className="panel-icon">
            <CalculatorIcon />
          </span>
          <div>
            <h2>{editingId ? "Edit calculation" : "Your numbers"}</h2>
            <p>
              {editingId
                ? "Update your figures, then save the changes."
                : "Fill in the fields below. Results update as you type."}
            </p>
          </div>
        </div>

        <div className="field-grid">
          <div className="field field-full">
            <label htmlFor="field-businessName">Business name</label>
            <input
              id="field-businessName"
              name="businessName"
              className="input"
              type="text"
              maxLength={80}
              autoComplete="organization"
              placeholder="e.g. Ada's Market"
              value={form.businessName}
              onChange={updateField}
              aria-describedby="businessName-hint"
            />
            <p className="field-hint" id="businessName-hint">
              Optional. Add a business name to help organize your history.
            </p>
          </div>

          <div
            className={`field field-full ${errorFor("productName") ? "has-error" : ""}`}
          >
            <label htmlFor="field-productName">
              Product name <span className="required-mark">*</span>
            </label>
            <input
              ref={productRef}
              id="field-productName"
              name="productName"
              className="input"
              type="text"
              maxLength={80}
              autoComplete="off"
              placeholder="e.g. Bag of rice"
              value={form.productName}
              onChange={updateField}
              aria-invalid={Boolean(errorFor("productName"))}
              aria-describedby="productName-hint productName-error"
            />
            <p className="field-hint" id="productName-hint">
              This name helps you find the calculation in your history.
            </p>
            {errorFor("productName") ? (
              <p className="field-error" id="productName-error">
                <AlertIcon />
                {errorFor("productName")}
              </p>
            ) : null}
          </div>

          <div
            className={`field ${errorFor("buyingPrice") ? "has-error" : ""}`}
          >
            <label htmlFor="field-buyingPrice">
              Buying price per item <span className="required-mark">*</span>
            </label>
            <div className="input-wrap">
              <span className="input-prefix" aria-hidden="true">
                ₦
              </span>
              <input
                id="field-buyingPrice"
                name="buyingPrice"
                className="input input-has-prefix"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="0.00"
                value={form.buyingPrice}
                onChange={updateField}
                aria-invalid={Boolean(errorFor("buyingPrice"))}
                aria-describedby="buyingPrice-hint buyingPrice-error"
              />
            </div>
            <p className="field-hint" id="buyingPrice-hint">
              What you pay per item.
            </p>
            {errorFor("buyingPrice") ? (
              <p className="field-error" id="buyingPrice-error">
                <AlertIcon />
                {errorFor("buyingPrice")}
              </p>
            ) : null}
          </div>

          <div
            className={`field ${errorFor("sellingPrice") ? "has-error" : ""}`}
          >
            <label htmlFor="field-sellingPrice">
              Selling price per item <span className="required-mark">*</span>
            </label>
            <div className="input-wrap">
              <span className="input-prefix" aria-hidden="true">
                ₦
              </span>
              <input
                id="field-sellingPrice"
                name="sellingPrice"
                className="input input-has-prefix"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="0.00"
                value={form.sellingPrice}
                onChange={updateField}
                aria-invalid={Boolean(errorFor("sellingPrice"))}
                aria-describedby="sellingPrice-hint sellingPrice-error"
              />
            </div>
            <p className="field-hint" id="sellingPrice-hint">
              What your customer pays per item.
            </p>
            {errorFor("sellingPrice") ? (
              <p className="field-error" id="sellingPrice-error">
                <AlertIcon />
                {errorFor("sellingPrice")}
              </p>
            ) : null}
          </div>

          <div className={`field ${errorFor("quantity") ? "has-error" : ""}`}>
            <label htmlFor="field-quantity">
              Quantity sold <span className="required-mark">*</span>
            </label>
            <div className="input-wrap">
              <input
                id="field-quantity"
                name="quantity"
                className="input input-has-suffix"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                placeholder="0"
                value={form.quantity}
                onChange={updateField}
                aria-invalid={Boolean(errorFor("quantity"))}
                aria-describedby="quantity-hint quantity-error"
              />
              <span className="input-suffix" aria-hidden="true">
                items
              </span>
            </div>
            <p className="field-hint" id="quantity-hint">
              Number of items sold.
            </p>
            {errorFor("quantity") ? (
              <p className="field-error" id="quantity-error">
                <AlertIcon />
                {errorFor("quantity")}
              </p>
            ) : null}
          </div>

          <div
            className={`field ${errorFor("additionalExpenses") ? "has-error" : ""}`}
          >
            <label htmlFor="field-additionalExpenses">
              Additional expenses
            </label>
            <div className="input-wrap">
              <span className="input-prefix" aria-hidden="true">
                ₦
              </span>
              <input
                id="field-additionalExpenses"
                name="additionalExpenses"
                className="input input-has-prefix"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="0.00"
                value={form.additionalExpenses}
                onChange={updateField}
                aria-invalid={Boolean(errorFor("additionalExpenses"))}
                aria-describedby="additionalExpenses-hint additionalExpenses-error"
              />
            </div>
            <p className="field-hint" id="additionalExpenses-hint">
              Transport, packaging and other costs (optional).
            </p>
            {errorFor("additionalExpenses") ? (
              <p className="field-error" id="additionalExpenses-error">
                <AlertIcon />
                {errorFor("additionalExpenses")}
              </p>
            ) : null}
          </div>
        </div>

        <div className="form-footer">
          <p>
            <InfoIcon />
            Nothing is saved until you press Save Calculation.
          </p>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={handleReset}
          >
            <ResetIcon />
            Clear All
          </button>
        </div>
      </form>

      <aside className="results-panel" aria-label="Calculation results">
        <div className="results-top">
          <div>
            <span className="results-kicker">Live results</span>
            <h2>Your profit summary</h2>
          </div>
          <span className="live-pill">
            <span className="live-dot" />
            Auto
          </span>
        </div>

        <div className="profit-display">
          <span className="profit-label">{profitLabel}</span>
          <strong className={`profit-amount ${profitTone}`} aria-live="polite">
            {formatNaira(totals.netProfit)}
          </strong>
          <div className="profit-chips">
            <span className="chip">
              {formatPercent(totals.profitMargin)} margin
            </span>
            <span className="chip">
              {quantityEntered
                ? `${formatNaira(totals.profitPerItem)} / item`
                : "Profit per item —"}
            </span>
          </div>
        </div>

        <dl className="breakdown-list">
          <div className="breakdown-row">
            <dt>Total revenue</dt>
            <dd>{formatNaira(totals.totalRevenue)}</dd>
          </div>
          <div className="breakdown-row">
            <dt>Total product cost</dt>
            <dd>{formatNaira(totals.totalProductCost)}</dd>
          </div>
          <div className="breakdown-row">
            <dt>Additional expenses</dt>
            <dd>{formatNaira(totals.additionalExpenses)}</dd>
          </div>
          <div className="breakdown-row breakdown-total">
            <dt>Total expenses</dt>
            <dd>{formatNaira(totals.totalExpenses)}</dd>
          </div>
        </dl>

        {totals.netProfit < 0 ? (
          <p className="result-insight result-insight-loss">
            <TrendDownIcon />
            This sale is running at a loss. Review your selling price or costs.
          </p>
        ) : totals.netProfit > 0 ? (
          <p className="result-insight">
            <TrendUpIcon />
            Profitable sale. You keep {formatNaira(totals.netProfit)} after costs.
          </p>
        ) : (
          <p className="result-insight">
            <CalculatorIcon />
            Break-even. Enter your figures to see your real profit.
          </p>
        )}

        <button
          type="button"
          className="results-save"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? (
            <>
              <span className="btn-spinner" aria-hidden="true" />
              Saving…
            </>
          ) : (
            <>
              <SaveIcon />
              {editingId ? "Update Calculation" : "Save Calculation"}
            </>
          )}
        </button>

        {lastSaved ? (
          <div className="saved-inline" role="status">
            <CheckIcon />
            <span>
              Saved to history.{" "}
              <AppLink href="/records">View saved calculations</AppLink>
            </span>
          </div>
        ) : (
          <p className="results-note">
            <LockIcon />
            Saved in this browser only. Not sent to a server.
          </p>
        )}
      </aside>

      <Toast toast={toast} onClose={closeToast} />
    </div>
  );
}
