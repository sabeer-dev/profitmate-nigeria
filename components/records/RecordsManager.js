"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteRecord, updateRecord } from "@/app/actions/records";
import { formatNaira } from "@/lib/format";
import {
  DEBT_IN_CATEGORIES,
  DEBT_OUT_CATEGORIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  formatRecordDate,
  getTotals,
  recordTypeLabel,
  recordsToCsv,
} from "@/lib/records";
import {
  EditIcon,
  SaveIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/Icons";

const initialState = { status: "idle", message: "" };
const PAGE_SIZE = 10;

function typeTone(type) {
  if (type === "income") return "is-income";
  if (type === "expense") return "is-expense";
  return type === "debt_in" ? "is-debt-in" : "is-debt-out";
}

function amountSign(type) {
  return type === "income" || type === "debt_in" ? "+" : "-";
}

function EditRecordForm({ record, onDone, categories: categoryRows = [] }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(updateRecord, initialState);
  const [type, setType] = useState(record.record_type);
  const isDebt = type === "debt_in" || type === "debt_out";
  const savedCategories = categoryRows
    .filter((category) => category.type === type)
    .map((category) => category.name);
  const fallbackCategories = {
    income: INCOME_CATEGORIES,
    expense: EXPENSE_CATEGORIES,
    debt_in: DEBT_IN_CATEGORIES,
    debt_out: DEBT_OUT_CATEGORIES,
  };
  const categories = savedCategories.length
    ? savedCategories
    : fallbackCategories[type];

  useEffect(() => {
    if (state.status === "success") {
      router.refresh();
      onDone();
    }
  }, [state, router, onDone]);

  return (
    <form action={formAction} className="record-edit-form">
      <input type="hidden" name="id" value={record.id} />
      {isDebt ? (
        <input type="hidden" name="status" value={record.status || "pending"} />
      ) : null}

      {state.status === "error" ? (
        <div className="simple-alert simple-alert-error" role="alert">{state.message}</div>
      ) : null}

      <div className="field-grid">
        <div className="field field-full">
          <label htmlFor={`title-${record.id}`}>Description</label>
          <input id={`title-${record.id}`} name="title" className="input" type="text" defaultValue={record.title} maxLength={160} required />
        </div>

        <div className="field">
          <label htmlFor={`type-${record.id}`}>Type</label>
          <select id={`type-${record.id}`} name="type" className="input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
            <option value="debt_in">Debt In</option>
            <option value="debt_out">Debt Out</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor={`amount-${record.id}`}>Amount (₦)</label>
          <div className="input-wrap">
            <span className="input-prefix" aria-hidden="true">₦</span>
            <input id={`amount-${record.id}`} name="amount" className="input input-has-prefix" type="number" inputMode="decimal" step="0.01" min="0.01" defaultValue={record.amount} required />
          </div>
        </div>

        {isDebt ? (
          <div className="field field-full">
            <label htmlFor={`person-${record.id}`}>
              Person / business <span className="field-optional">(optional)</span>
            </label>
            <input
              id={`person-${record.id}`}
              name="person_name"
              className="input"
              type="text"
              defaultValue={record.person_name || ""}
              maxLength={120}
            />
          </div>
        ) : null}

        <div className="field">
          <label htmlFor={`category-${record.id}`}>Category</label>
          <select id={`category-${record.id}`} name="category" className="input" defaultValue={record.category || ""}>
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor={`date-${record.id}`}>Transaction date</label>
          <input id={`date-${record.id}`} name="date" className="input" type="date" defaultValue={record.record_date} required />
        </div>

        <div className="field">
          <label htmlFor={`payment-${record.id}`}>Payment method</label>
          <select id={`payment-${record.id}`} name="payment_method" className="input" defaultValue={record.payment_method || ""}>
            <option value="">Select method</option>
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>{method}</option>
            ))}
          </select>
        </div>

        <div className="field field-full">
          <label htmlFor={`notes-${record.id}`}>Notes <span className="field-optional">(optional)</span></label>
          <textarea id={`notes-${record.id}`} name="notes" className="input textarea" rows={3} maxLength={1000} defaultValue={record.notes || record.description || ""} />
        </div>
      </div>

      <div className="record-edit-actions">
        <button type="submit" className="btn btn-primary btn-small" disabled={isPending}>
          <SaveIcon />{isPending ? "Saving…" : "Save changes"}
        </button>
        <button type="button" className="btn btn-ghost btn-small" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

function DeleteRecordButton({ record }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(deleteRecord, initialState);

  useEffect(() => {
    if (state.status === "success") router.refresh();
  }, [state, router]);

  return (
    <form
      action={formAction}
      className="record-delete-form"
      onSubmit={(event) => {
        if (!window.confirm(`Delete "${record.title}"? This cannot be undone.`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={record.id} />
      <input type="hidden" name="type" value={record.record_type} />
      <button type="submit" className="btn btn-danger-ghost btn-small" disabled={isPending}>
        <TrashIcon />{isPending ? "Deleting…" : "Delete"}
      </button>
      {state.status === "error" ? <span className="record-action-error" role="alert">{state.message}</span> : null}
    </form>
  );
}

export default function RecordsManager({ records, categories: categoryRows = [] }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [page, setPage] = useState(1);

  const categories = useMemo(() => {
    const values = new Set(categoryRows.map((category) => category.name));
    records.forEach((record) => {
      if (record.category) values.add(record.category);
    });
    return Array.from(values).sort();
  }, [records, categoryRows]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return records.filter((record) => {
      if (type !== "all" && record.record_type !== type) return false;
      if (category !== "all" && (record.category || "") !== category) return false;
      if (from && record.record_date < from) return false;
      if (to && record.record_date > to) return false;
      if (!search) return true;
      const haystack = [record.title, record.description, record.notes, record.category, record.payment_method].filter(Boolean).join(" ").toLowerCase();
      return haystack.includes(search);
    });
  }, [records, query, type, category, from, to]);

  useEffect(() => { setPage(1); }, [query, type, category, from, to]);

  const totals = getTotals(filtered);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function exportCsv() {
    const blob = new Blob([recordsToCsv(filtered)], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `business-records-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    window.print();
  }

  return (
    <section className="simple-panel records-panel">
      <div className="records-toolbar records-toolbar-rich">
        <div className="search-wrap">
          <SearchIcon />
          <input type="search" className="input search-input" placeholder="Search records" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search records" />
        </div>

        <div className="filter-pills" aria-label="Filter by type">
          {[
              ["all", "All"],
              ["income", "Income"],
              ["expense", "Expense"],
              ["debt_in", "Debt In"],
              ["debt_out", "Debt Out"],
            ].map(([value, label]) => (
            <button key={value} type="button" className={`filter-pill ${type === value ? "is-active" : ""}`} onClick={() => setType(value)} aria-pressed={type === value}>{label}</button>
          ))}
        </div>
      </div>

      <div className="records-filters">
        <label className="filter-field">
          <span>Category</span>
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All categories</option>
            {categories.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span>From</span>
          <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="filter-field">
          <span>To</span>
          <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <div className="filter-actions">
          <button type="button" className="btn btn-ghost btn-small" onClick={exportCsv}>Export Excel (CSV)</button>
          <button type="button" className="btn btn-ghost btn-small" onClick={exportPdf}>Export PDF</button>
        </div>
      </div>

      <div className="records-summary-strip">
        <span><strong>{filtered.length}</strong> records</span>
        <span>Income: <strong className="is-income-text">{formatNaira(totals.income)}</strong></span>
        <span>Expenses: <strong className="is-expense-text">{formatNaira(totals.expenses)}</strong></span>
        <span>Profit: <strong className={totals.profit < 0 ? "is-expense-text" : "is-income-text"}>{formatNaira(totals.profit)}</strong></span>
        <span>Debt In: <strong className="is-debt-in-text">{formatNaira(totals.debtIn)}</strong></span>
        <span>Debt Out: <strong className="is-debt-out-text">{formatNaira(totals.debtOut)}</strong></span>
      </div>

      {pageRows.length === 0 ? (
        <div className="simple-empty">
          <span className="simple-empty-icon"><SearchIcon /></span>
          <h2>{records.length === 0 ? "No records yet" : "No matching records"}</h2>
          <p>{records.length === 0 ? "Add your first income or expense to get started." : "Try a different search or filter."}</p>
          {records.length > 0 ? (
            <button type="button" className="btn btn-ghost" onClick={() => { setQuery(""); setType("all"); setCategory("all"); setFrom(""); setTo(""); }}>Clear filters</button>
          ) : null}
        </div>
      ) : (
        <div className="record-list">
          {pageRows.map((record) => (
            <div key={record.id}>
              {editingId === record.id ? (
                <div className="record-card record-card-editing">
                  <EditRecordForm
                    record={record}
                    categories={categoryRows}
                    onDone={() => setEditingId(null)}
                  />
                </div>
              ) : (
                <article className="record-card">
                  <div className="record-card-main">
                    <div className="record-card-top">
                      <span className={`record-type ${typeTone(record.record_type)}`}>{recordTypeLabel(record.record_type)}</span>
                      <span className="record-date">{formatRecordDate(record.record_date)}</span>
                      {record.person_name ? <span className="record-meta-pill">{record.person_name}</span> : null}
                      {record.category ? <span className="record-meta-pill">{record.category}</span> : null}
                      {record.payment_method ? <span className="record-meta-pill">{record.payment_method}</span> : null}
                    </div>
                    <h2>{record.title}</h2>
                    {record.description ? <p>{record.description}</p> : null}
                    {record.notes ? <p className="record-notes">{record.notes}</p> : null}
                  </div>
                  <div className="record-card-side">
                    <strong className={`record-amount ${typeTone(record.record_type)}`}>
                      {amountSign(record.record_type)}{formatNaira(record.amount)}
                    </strong>
                    <div className="record-actions">
                      <button type="button" className="btn btn-ghost btn-small" onClick={() => setEditingId(record.id)}><EditIcon />Edit</button>
                      <DeleteRecordButton record={record} />
                    </div>
                  </div>
                </article>
              )}
            </div>
          ))}
        </div>
      )}

      {filtered.length > PAGE_SIZE ? (
        <div className="pagination">
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage === 1}>Previous</button>
          <span>Page {safePage} of {totalPages}</span>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage === totalPages}>Next</button>
        </div>
      ) : null}
    </section>
  );
}
