"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  clearCalculations,
  getCalculations,
  removeCalculation,
  subscribeToCalculations,
} from "@/lib/storage";
import {
  formatDateTime,
  formatNaira,
  formatNumber,
  formatPercent,
  toNumber,
} from "@/lib/format";
import Toast from "./Toast";
import {
  AlertIcon,
  ArrowRightIcon,
  CalculatorIcon,
  ClockIcon,
  CloseIcon,
  HistoryIcon,
  LockIcon,
  PercentIcon,
  SearchIcon,
  TrashIcon,
} from "./Icons";

function profitMeta(netProfit) {
  const value = toNumber(netProfit);
  if (value > 0) {
    return {
      label: "Net profit",
      tone: "text-positive",
      pill: "pill-green",
    };
  }
  if (value < 0) {
    return {
      label: "Net loss",
      tone: "text-negative",
      pill: "pill-red",
    };
  }
  return {
    label: "Break-even",
    tone: "text-neutral",
    pill: "pill-neutral",
  };
}

function DetailRow({ label, value, emphasis = false }) {
  return (
    <div className={`detail-row ${emphasis ? "detail-row-emphasis" : ""}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default function SavedCalculations() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);

  const closeToast = useCallback(() => setToast(null), []);
  const showToast = useCallback((type, title, message) => {
    setToast({
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      type,
      title,
      message,
    });
  }, []);

  const refresh = useCallback(() => {
    setRecords(getCalculations());
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    return subscribeToCalculations(refresh);
  }, [refresh]);

  const modalOpen = Boolean(selected || confirm);

  useEffect(() => {
    if (!modalOpen) return undefined;

    const handleKey = (event) => {
      if (event.key === "Escape") {
        setConfirm(null);
        setSelected(null);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [modalOpen]);

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!normalizedQuery) return records;
    return records.filter((record) =>
      record.productName.toLowerCase().includes(normalizedQuery),
    );
  }, [records, normalizedQuery]);

  const summary = useMemo(
    () =>
      records.reduce(
        (totals, record) => ({
          revenue: totals.revenue + toNumber(record.totalRevenue),
          profit: totals.profit + toNumber(record.netProfit),
        }),
        { revenue: 0, profit: 0 },
      ),
    [records],
  );

  function handleConfirm() {
    if (!confirm) return;

    try {
      if (confirm.mode === "clear") {
        clearCalculations();
        setRecords([]);
        setSelected(null);
        showToast(
          "success",
          "History cleared",
          "All saved calculations have been removed from this browser.",
        );
      } else if (confirm.mode === "delete" && confirm.record) {
        const next = removeCalculation(confirm.record.id);
        setRecords(next);
        setSelected(null);
        showToast(
          "success",
          "Calculation deleted",
          `"${confirm.record.productName}" has been removed from your history.`,
        );
      }
    } catch {
      showToast(
        "error",
        "Could not update history",
        "Your browser storage may be unavailable. Please try again.",
      );
    } finally {
      setConfirm(null);
    }
  }

  function requestDelete(record) {
    setSelected(null);
    setConfirm({ mode: "delete", record });
  }

  function requestClearAll() {
    setConfirm({ mode: "clear" });
  }

  const selectedProfit = selected ? profitMeta(selected.netProfit) : null;
  const summaryTone =
    summary.profit > 0
      ? "text-positive"
      : summary.profit < 0
        ? "text-negative"
        : "text-neutral";

  return (
    <>
      <div className="subpage-head">
        <div className="subpage-copy">
          <span className="eyebrow">
            <HistoryIcon />
            Your history
          </span>
          <h1>Saved Calculations</h1>
          <p>
            View, search and manage the calculations you have saved. Everything
            stays in this browser — no account needed.
          </p>
        </div>

        {records.length > 0 ? (
          <div className="subpage-actions">
            <button
              type="button"
              className="btn btn-danger-ghost btn-small"
              onClick={requestClearAll}
            >
              <TrashIcon />
              Clear all
            </button>
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="saved-grid" aria-busy="true" aria-label="Loading saved calculations">
          <div className="saved-skeleton" />
          <div className="saved-skeleton" />
        </div>
      ) : records.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">
            <CalculatorIcon />
          </span>
          <h2>No saved calculations yet</h2>
          <p>
            Run your first calculation and press Save Calculation. It will show
            up here, ready whenever you need it.
          </p>
          <Link href="/calculator" className="btn btn-primary">
            Go to the calculator
            <ArrowRightIcon />
          </Link>
          <span className="empty-note">
            <LockIcon />
            Saved data stays on this device.
          </span>
        </div>
      ) : (
        <>
          <div className="history-stats">
            <div className="stat-card">
              <span>Calculations saved</span>
              <strong>{records.length}</strong>
            </div>
            <div className="stat-card">
              <span>Combined revenue</span>
              <strong>{formatNaira(summary.revenue)}</strong>
            </div>
            <div className="stat-card">
              <span>Combined net profit</span>
              <strong className={summaryTone}>{formatNaira(summary.profit)}</strong>
            </div>
          </div>

          <div className="history-toolbar">
            <div className="search-box">
              <SearchIcon />
              <input
                type="search"
                className="search-input"
                placeholder="Search by product name…"
                aria-label="Search saved calculations by product name"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query ? (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  <CloseIcon />
                </button>
              ) : null}
            </div>
            <p className="search-count" aria-live="polite">
              {normalizedQuery
                ? `${filtered.length} of ${records.length} shown`
                : `${records.length} ${
                    records.length === 1 ? "calculation" : "calculations"
                  }`}
            </p>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state empty-state-search">
              <span className="empty-icon">
                <SearchIcon />
              </span>
              <h2>No results for “{query.trim()}”</h2>
              <p>
                Try a different product name, or clear the search to see all of
                your saved calculations.
              </p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setQuery("")}
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="saved-grid">
              {filtered.map((record) => {
                const meta = profitMeta(record.netProfit);
                const initial =
                  record.productName.trim().charAt(0).toUpperCase() || "₦";

                return (
                  <article className="saved-card" key={record.id}>
                    <div className="saved-card-top">
                      <div className="saved-title">
                        <span className="saved-avatar" aria-hidden="true">
                          {initial}
                        </span>
                        <div className="saved-title-copy">
                          <h3 title={record.productName}>
                            {record.productName}
                          </h3>
                          <p className="saved-date">
                            <ClockIcon />
                            <time dateTime={record.createdAt}>
                              {formatDateTime(record.createdAt)}
                            </time>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        aria-label={`Delete ${record.productName}`}
                        title="Delete calculation"
                        onClick={() =>
                          setConfirm({ mode: "delete", record })
                        }
                      >
                        <TrashIcon />
                      </button>
                    </div>

                    <div className="saved-profit">
                      <div>
                        <span className="saved-profit-label">
                          {meta.label}
                        </span>
                        <strong className={meta.tone}>
                          {formatNaira(record.netProfit)}
                        </strong>
                      </div>
                      <span className={`pill ${meta.pill}`}>
                        <PercentIcon />
                        {formatPercent(record.profitMargin)} margin
                      </span>
                    </div>

                    <div className="saved-meta">
                      <div>
                        <span>Revenue</span>
                        <strong>{formatNaira(record.totalRevenue)}</strong>
                      </div>
                      <div>
                        <span>Expenses</span>
                        <strong>{formatNaira(record.totalExpenses)}</strong>
                      </div>
                      <div>
                        <span>Qty sold</span>
                        <strong>
                          {formatNumber(record.quantity)}{" "}
                          {toNumber(record.quantity) === 1 ? "item" : "items"}
                        </strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="saved-view"
                      onClick={() => setSelected(record)}
                    >
                      View details
                      <ArrowRightIcon />
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {selected ? (
        <div
          className="modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <div
            className="modal detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-title"
          >
            <div className="modal-head">
              <div>
                <span className="modal-kicker">Saved calculation</span>
                <h2 id="detail-title">{selected.productName}</h2>
                <p className="modal-date">
                  <ClockIcon />
                  <time dateTime={selected.createdAt}>
                    {formatDateTime(selected.createdAt)}
                  </time>
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close calculation details"
                onClick={() => setSelected(null)}
                autoFocus
              >
                <CloseIcon />
              </button>
            </div>

            <div className="detail-hero">
              <div>
                <span>{selectedProfit.label}</span>
                <strong className={selectedProfit.tone}>
                  {formatNaira(selected.netProfit)}
                </strong>
              </div>
              <span className={`pill ${selectedProfit.pill}`}>
                <PercentIcon />
                {formatPercent(selected.profitMargin)} margin
              </span>
            </div>

            <div className="detail-section">
              <h3>Inputs</h3>
              <dl className="detail-list">
                <DetailRow
                  label="Buying price per item"
                  value={formatNaira(selected.buyingPrice)}
                />
                <DetailRow
                  label="Selling price per item"
                  value={formatNaira(selected.sellingPrice)}
                />
                <DetailRow
                  label="Quantity sold"
                  value={`${formatNumber(selected.quantity)} ${
                    toNumber(selected.quantity) === 1 ? "item" : "items"
                  }`}
                />
                <DetailRow
                  label="Additional expenses"
                  value={formatNaira(selected.additionalExpenses)}
                />
              </dl>
            </div>

            <div className="detail-section">
              <h3>Results</h3>
              <dl className="detail-list">
                <DetailRow
                  label="Total revenue"
                  value={formatNaira(selected.totalRevenue)}
                />
                <DetailRow
                  label="Total product cost"
                  value={formatNaira(selected.totalProductCost)}
                />
                <DetailRow
                  label="Total expenses"
                  value={formatNaira(selected.totalExpenses)}
                  emphasis
                />
                <DetailRow
                  label="Net profit / loss"
                  value={formatNaira(selected.netProfit)}
                  emphasis
                />
                <DetailRow
                  label="Profit margin"
                  value={formatPercent(selected.profitMargin)}
                />
                <DetailRow
                  label="Profit per item"
                  value={formatNaira(selected.profitPerItem)}
                />
              </dl>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-danger-ghost"
                onClick={() => requestDelete(selected)}
              >
                <TrashIcon />
                Delete calculation
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSelected(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {confirm ? (
        <div
          className="modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setConfirm(null);
          }}
        >
          <div
            className="modal confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
          >
            <span className="confirm-icon">
              <AlertIcon />
            </span>
            <h2 id="confirm-title">
              {confirm.mode === "clear"
                ? "Clear all saved calculations?"
                : "Delete this calculation?"}
            </h2>
            <p>
              {confirm.mode === "clear"
                ? `This will permanently remove all ${records.length} saved ${
                    records.length === 1 ? "calculation" : "calculations"
                  } from this browser. This action cannot be undone.`
                : `"${confirm.record?.productName}" will be permanently removed from this browser. This action cannot be undone.`}
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setConfirm(null)}
                autoFocus
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirm}
              >
                <TrashIcon />
                {confirm.mode === "clear" ? "Yes, clear all" : "Yes, delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <Toast toast={toast} onClose={closeToast} />
    </>
  );
}
