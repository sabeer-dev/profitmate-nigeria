"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  deleteExpense,
  getExpenses,
  saveExpense,
  subscribeToExpenses,
} from "@/lib/expenses";
import { formatDate, formatNaira, roundMoney } from "@/lib/format";
import Toast from "./Toast";
import { CloseIcon, EditIcon, PlusIcon, TrashIcon, WalletIcon } from "./Icons";

const CATEGORIES = [
  "Transport",
  "Packaging",
  "Rent",
  "Utilities",
  "Supplies",
  "Marketing",
  "Staff",
  "Other",
];

function todayInputValue() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

function emptyForm() {
  return { description: "", category: "Other", amount: "", date: "" };
}

export default function ExpensesManager() {
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [toast, setToast] = useState(null);

  const refresh = useCallback(() => setExpenses(getExpenses()), []);

  useEffect(() => {
    refresh();
    return subscribeToExpenses(refresh);
  }, [refresh]);

  useEffect(() => {
    setForm((previous) =>
      previous.date ? previous : { ...previous, date: todayInputValue() },
    );
    setSelectedMonth((previous) =>
      previous || new Date().toISOString().slice(0, 7),
    );
  }, []);

  const monthlyExpenses = useMemo(
    () => expenses.filter((expense) => expense.date.slice(0, 7) === selectedMonth),
    [expenses, selectedMonth],
  );
  const monthlyTotal = monthlyExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0,
  );
  const categoryTotals = useMemo(
    () =>
      monthlyExpenses.reduce((totals, expense) => {
        totals[expense.category] =
          (totals[expense.category] || 0) + Number(expense.amount);
        return totals;
      }, {}),
    [monthlyExpenses],
  );

  function showToast(type, title, message) {
    setToast({ id: `${Date.now()}-${Math.random()}`, type, title, message });
  }

  function updateField(event) {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const description = form.description.trim().replace(/\s+/g, " ");
    const amount = Number(String(form.amount).replace(/,/g, ""));
    if (!description || description.length > 120) {
      showToast("error", "Add a description", "Use a description of 1–120 characters.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000_000) {
      showToast("error", "Check the amount", "Enter an expense amount greater than zero.");
      return;
    }
    const parsedDate = new Date(`${form.date}T00:00:00Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(form.date) ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== form.date
    ) {
      showToast("error", "Check the date", "Choose a valid expense date.");
      return;
    }

    try {
      const roundedAmount = roundMoney(amount);
      if (roundedAmount <= 0) {
        showToast("error", "Check the amount", "Enter an amount of at least one kobo.");
        return;
      }
      const saved = saveExpense({
        id: editingId || `expense-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        description,
        category: CATEGORIES.includes(form.category) ? form.category : "Other",
        amount: roundedAmount,
        date: form.date,
      });
      setExpenses(getExpenses());
      setForm({ ...emptyForm(), date: todayInputValue() });
      setEditingId(null);
      setSelectedMonth(saved.date.slice(0, 7));
      showToast(
        "success",
        editingId ? "Expense updated on this device" : "Expense saved on this device",
        `${saved.description} · ${formatNaira(saved.amount)}. It has not been synced to a server.`,
      );
    } catch (error) {
      console.error("Could not save local expense.", error);
      showToast(
        "error",
        "Could not save expense",
        "Browser storage is unavailable or full. Please try again.",
      );
    }
  }

  function startEdit(expense) {
    setEditingId(expense.id);
    setForm({
      description: expense.description,
      category: expense.category,
      amount: String(expense.amount),
      date: expense.date,
    });
    document.getElementById("expense-description")?.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleDelete(expense) {
    if (!window.confirm(`Delete "${expense.description}" expense? This cannot be undone.`)) {
      return;
    }
    try {
      setExpenses(deleteExpense(expense.id));
      if (editingId === expense.id) {
        setEditingId(null);
        setForm({ ...emptyForm(), date: todayInputValue() });
      }
      showToast("success", "Expense deleted", "The expense was removed from this device.");
    } catch (error) {
      console.error("Could not delete local expense.", error);
      showToast("error", "Could not delete expense", "Please refresh and try again.");
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm());
  }

  const byCategory = Object.entries(categoryTotals).sort(
    ([, first], [, second]) => second - first,
  );

  return (
    <div className="expenses-page">
      <header className="subpage-head">
        <div className="subpage-copy">
          <span className="eyebrow"><WalletIcon /> Expense tracker</span>
          <h1>Business expenses</h1>
          <p>
            Record and review business costs stored on this device. Expenses
            added here are separate from costs already included in calculator records.
          </p>
        </div>
      </header>

      <div className="expense-layout">
        <form className="panel expense-form" onSubmit={handleSubmit}>
          <div className="panel-head">
            <span className="panel-icon"><PlusIcon /></span>
            <div>
              <h2>{editingId ? "Edit expense" : "Add an expense"}</h2>
              <p>Changes are saved locally in this browser.</p>
            </div>
          </div>
          <div className="field-grid">
            <div className="field field-full">
              <label htmlFor="expense-description">Description</label>
              <input
                id="expense-description"
                name="description"
                className="input"
                maxLength={120}
                placeholder="e.g. Delivery to market"
                value={form.description}
                onChange={updateField}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="expense-category">Category</label>
              <select
                id="expense-category"
                name="category"
                className="input"
                value={form.category}
                onChange={updateField}
              >
                {CATEGORIES.map((category) => (
                  <option value={category} key={category}>{category}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="expense-amount">Amount</label>
              <div className="input-wrap">
                <span className="input-prefix" aria-hidden="true">₦</span>
                <input
                  id="expense-amount"
                  name="amount"
                  className="input input-has-prefix"
                  type="number"
                  min="0.01"
                  max="1000000000000"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={updateField}
                  required
                />
              </div>
            </div>
            <div className="field field-full">
              <label htmlFor="expense-date">Date</label>
              <input
                id="expense-date"
                name="date"
                className="input"
                type="date"
                value={form.date}
                onChange={updateField}
                required
              />
            </div>
          </div>
          <div className="expense-form-actions">
            <button type="submit" className="btn btn-primary">
              {editingId ? <EditIcon /> : <PlusIcon />}
              {editingId ? "Update expense" : "Save expense"}
            </button>
            {editingId ? (
              <button type="button" className="btn btn-ghost" onClick={cancelEdit}>
                <CloseIcon /> Cancel
              </button>
            ) : null}
          </div>
          <p className="local-data-note">
            These expenses are saved on this device only, not to Supabase or another server.
          </p>
        </form>

        <section className="dashboard-card expense-summary-card">
          <div className="dashboard-section-head">
            <div>
              <h2>Monthly summary</h2>
              <p>Totals from your separate expense entries.</p>
            </div>
            <WalletIcon />
          </div>
          <label className="month-picker-label" htmlFor="expense-month">Choose month</label>
          <input
            id="expense-month"
            className="input"
            type="month"
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
          />
          <strong className="expense-month-total">{formatNaira(monthlyTotal)}</strong>
          <span className="expense-month-caption">
            {monthlyExpenses.length} {monthlyExpenses.length === 1 ? "expense" : "expenses"} in this month
          </span>
          {byCategory.length ? (
            <ul className="category-summary">
              {byCategory.map(([category, amount]) => (
                <li key={category}>
                  <span>{category}</span>
                  <strong>{formatNaira(amount)}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dashboard-empty-hint">No expenses recorded for this month.</p>
          )}
        </section>
      </div>

      <section className="expense-list-section">
        <div className="dashboard-section-head">
          <div>
            <h2>Expense history</h2>
            <p>Review and update expenses saved on this device.</p>
          </div>
        </div>
        {expenses.length ? (
          <div className="expense-list">
            {expenses.map((expense) => (
              <article className="expense-row" key={expense.id}>
                <span className="expense-row-icon"><WalletIcon /></span>
                <div className="expense-row-copy">
                  <strong>{expense.description}</strong>
                  <span>{expense.category} · {formatDate(`${expense.date}T00:00:00`)}</span>
                </div>
                <strong className="expense-row-amount">{formatNaira(expense.amount)}</strong>
                <div className="expense-row-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Edit ${expense.description}`}
                    onClick={() => startEdit(expense)}
                  ><EditIcon /></button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    aria-label={`Delete ${expense.description}`}
                    onClick={() => handleDelete(expense)}
                  ><TrashIcon /></button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty expense-empty">
            <span className="empty-icon"><WalletIcon /></span>
            <h2>No expenses yet</h2>
            <p>Add your first business expense above to start a monthly summary.</p>
          </div>
        )}
      </section>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
