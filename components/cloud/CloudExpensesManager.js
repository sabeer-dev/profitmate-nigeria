"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteExpense, saveExpense } from "@/app/actions/expenses";
import { formatNaira, toNumber } from "@/lib/format";
import { formatDate, todayInputValue } from "@/lib/cloud";
import {
  EditIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  WalletIcon,
} from "@/components/Icons";

const categories = [
  "Rent",
  "Transport",
  "Salaries",
  "Utilities",
  "Packaging",
  "Marketing",
  "Repairs",
  "Airtime & data",
  "Bank charges",
  "Other",
];

export default function CloudExpensesManager({ expenses, userId, canManage }) {
  const router = useRouter();
  const formRef = useRef(null);
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [notice, setNotice] = useState(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return expenses.filter((expense) => {
      if (categoryFilter !== "all" && expense.category !== categoryFilter) {
        return false;
      }
      if (!search) return true;
      return [expense.description, expense.category]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(search));
    });
  }, [expenses, query, categoryFilter]);

  const total = filtered.reduce(
    (sum, expense) => sum + toNumber(expense.amount),
    0,
  );
  const allTotal = expenses.reduce(
    (sum, expense) => sum + toNumber(expense.amount),
    0,
  );
  const categoriesInUse = Array.from(
    new Set(expenses.map((expense) => expense.category).filter(Boolean)),
  ).sort();
  const topCategory = categoriesInUse
    .map((category) => ({
      category,
      total: expenses
        .filter((expense) => expense.category === category)
        .reduce((sum, expense) => sum + toNumber(expense.amount), 0),
    }))
    .sort((a, b) => b.total - a.total)[0];

  function handleSubmit(event) {
    event.preventDefault();
    setNotice(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await saveExpense(null, formData);
      if (result?.error) {
        setNotice({ type: "error", message: result.error });
        return;
      }
      setEditing(null);
      formRef.current?.reset();
      setNotice({
        type: "success",
        message: result.message || "Expense saved.",
      });
      router.refresh();
    });
  }

  function handleDelete(expense) {
    const confirmed = window.confirm(
      `Delete "${expense.description}"? This cannot be undone.`,
    );
    if (!confirmed) return;

    startTransition(async () => {
      const result = await deleteExpense(expense.id);
      if (result?.error) {
        setNotice({ type: "error", message: result.error });
        return;
      }
      if (editing?.id === expense.id) setEditing(null);
      setNotice({ type: "success", message: result.message || "Expense deleted." });
      router.refresh();
    });
  }

  return (
    <div className="cloud-manager">
      <div className="cloud-section-head">
        <div>
          <span className="eyebrow"><WalletIcon /> Expenses</span>
          <h1>Business expenses</h1>
          <p>
            Track rent, transport, salaries and other running costs. These reduce
            your net profit in reports.
          </p>
        </div>
        <a href="#new-expense" className="btn btn-primary">
          <PlusIcon /> Add expense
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
          <span>Expenses shown</span>
          <strong>{formatNaira(total)}</strong>
        </div>
        <div className="cloud-stat-card">
          <span>All recorded</span>
          <strong>{formatNaira(allTotal)}</strong>
        </div>
        <div className="cloud-stat-card">
          <span>Records</span>
          <strong>{expenses.length}</strong>
        </div>
        <div className="cloud-stat-card">
          <span>Top category</span>
          <strong>{topCategory?.category || "—"}</strong>
          <small>{topCategory ? formatNaira(topCategory.total) : "No expenses yet"}</small>
        </div>
      </div>

      <div className="cloud-two-col">
        <section className="cloud-panel" id="new-expense">
          <form
            ref={formRef}
            className="cloud-form"
            onSubmit={handleSubmit}
            key={editing?.id || "new-expense"}
          >
            <div className="cloud-form-head">
              <div>
                <h2>{editing ? "Edit expense" : "Add an expense"}</h2>
                <p>
                  {editing
                    ? "Update the expense details below."
                    : "Record a cost that is not tied to a single sale."}
                </p>
              </div>
              {editing ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditing(null)}
                >
                  Cancel edit
                </button>
              ) : null}
            </div>

            <input type="hidden" name="id" value={editing?.id || ""} />

            <div className="field">
              <label htmlFor="expense-description">Description <span className="required-mark">*</span></label>
              <input
                id="expense-description"
                name="description"
                className="input"
                type="text"
                maxLength={200}
                placeholder="e.g. Shop rent for December"
                defaultValue={editing?.description || ""}
                required
              />
            </div>

            <div className="field-grid">
              <div className="field">
                <label htmlFor="expense-category">Category <span className="required-mark">*</span></label>
                <input
                  id="expense-category"
                  name="category"
                  className="input"
                  type="text"
                  list="expense-categories"
                  maxLength={60}
                  placeholder="e.g. Rent"
                  defaultValue={editing?.category || ""}
                  required
                />
                <datalist id="expense-categories">
                  {categories.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
              </div>
              <div className="field">
                <label htmlFor="expense-amount">Amount (₦) <span className="required-mark">*</span></label>
                <input
                  id="expense-amount"
                  name="amount"
                  className="input"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  defaultValue={editing?.amount ?? ""}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="expense-date">Date <span className="required-mark">*</span></label>
              <input
                id="expense-date"
                name="expense_date"
                className="input"
                type="date"
                defaultValue={editing?.expense_date || todayInputValue()}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Saving…" : editing ? "Save changes" : "Add expense"}
              {!pending ? <PlusIcon /> : null}
            </button>
          </form>
        </section>

        <section className="cloud-panel cloud-list-panel">
          <div className="cloud-list-toolbar">
            <div className="cloud-search">
              <SearchIcon />
              <input
                type="search"
                className="input"
                placeholder="Search expenses"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search expenses"
              />
            </div>
            <select
              className="input cloud-select"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {categoriesInUse.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="cloud-empty">
              <span className="cloud-empty-icon"><WalletIcon /></span>
              <h2>No expenses to show</h2>
              <p>
                {expenses.length === 0
                  ? "Add rent, transport or other business costs to see them here."
                  : "No expenses match this search or category."}
              </p>
            </div>
          ) : (
            <ul className="cloud-expense-list">
              {filtered.map((expense) => {
                const canEdit = canManage || expense.created_by === userId;
                return (
                  <li key={expense.id}>
                    <span className="cloud-activity-icon"><WalletIcon /></span>
                    <div className="cloud-expense-copy">
                      <strong>{expense.description}</strong>
                      <small>
                        {expense.category} · {formatDate(expense.expense_date)}
                      </small>
                    </div>
                    <span className="cloud-amount">{formatNaira(expense.amount)}</span>
                    {canEdit ? (
                      <div className="cloud-row-actions">
                        <button
                          type="button"
                          className="cloud-icon-action"
                          title="Edit expense"
                          aria-label={`Edit ${expense.description}`}
                          onClick={() => {
                            setEditing(expense);
                            document
                              .getElementById("new-expense")
                              ?.scrollIntoView({ behavior: "smooth", block: "start" });
                          }}
                        >
                          <EditIcon />
                        </button>
                        <button
                          type="button"
                          className="cloud-icon-action"
                          title="Delete expense"
                          aria-label={`Delete ${expense.description}`}
                          onClick={() => handleDelete(expense)}
                          disabled={pending}
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="cloud-table-note">
            Showing the latest 200 expenses. Reports combine these with sale
            expenses for a complete profit picture.
          </p>
        </section>
      </div>
    </div>
  );
}
