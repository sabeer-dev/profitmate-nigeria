"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteRecord, updateRecord } from "@/app/actions/records";
import { formatNaira } from "@/lib/format";
import {
  formatRecordDate,
  recordTypeLabel,
} from "@/lib/records";
import {
  EditIcon,
  SaveIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/Icons";

const initialState = { status: "idle", message: "" };

function EditRecordForm({ record, onDone }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    updateRecord,
    initialState,
  );

  useEffect(() => {
    if (state.status === "success") {
      router.refresh();
      onDone();
    }
  }, [state, router, onDone]);

  return (
    <form action={formAction} className="record-edit-form">
      <input type="hidden" name="id" value={record.id} />

      {state.status === "error" ? (
        <div className="simple-alert simple-alert-error" role="alert">
          {state.message}
        </div>
      ) : null}

      <div className="field-grid">
        <div className="field field-full">
          <label htmlFor={`title-${record.id}`}>Title</label>
          <input
            id={`title-${record.id}`}
            name="title"
            className="input"
            type="text"
            defaultValue={record.title}
            maxLength={160}
            required
          />
        </div>

        <div className="field">
          <label htmlFor={`type-${record.id}`}>Type</label>
          <select
            id={`type-${record.id}`}
            name="type"
            className="input"
            defaultValue={record.record_type}
          >
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor={`amount-${record.id}`}>Amount (₦)</label>
          <div className="input-wrap">
            <span className="input-prefix" aria-hidden="true">
              ₦
            </span>
            <input
              id={`amount-${record.id}`}
              name="amount"
              className="input input-has-prefix"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              defaultValue={record.amount}
              required
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor={`date-${record.id}`}>Date</label>
          <input
            id={`date-${record.id}`}
            name="date"
            className="input"
            type="date"
            defaultValue={record.record_date}
            required
          />
        </div>

        <div className="field field-full">
          <label htmlFor={`description-${record.id}`}>
            Description <span className="field-optional">(optional)</span>
          </label>
          <textarea
            id={`description-${record.id}`}
            name="description"
            className="input textarea"
            rows={3}
            maxLength={1000}
            defaultValue={record.description || ""}
          />
        </div>
      </div>

      <div className="record-edit-actions">
        <button type="submit" className="btn btn-primary btn-small" disabled={isPending}>
          <SaveIcon />
          {isPending ? "Saving…" : "Save changes"}
        </button>
        <button type="button" className="btn btn-ghost btn-small" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function DeleteRecordButton({ record }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    deleteRecord,
    initialState,
  );

  useEffect(() => {
    if (state.status === "success") {
      router.refresh();
    }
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
      <button
        type="submit"
        className="btn btn-danger-ghost btn-small"
        disabled={isPending}
      >
        <TrashIcon />
        {isPending ? "Deleting…" : "Delete"}
      </button>
      {state.status === "error" ? (
        <span className="record-action-error" role="alert">
          {state.message}
        </span>
      ) : null}
    </form>
  );
}

function RecordCard({ record, onEdit }) {
  return (
    <article className="record-card">
      <div className="record-card-main">
        <div className="record-card-top">
          <span
            className={`record-type ${
              record.record_type === "income" ? "is-income" : "is-expense"
            }`}
          >
            {recordTypeLabel(record.record_type)}
          </span>
          <span className="record-date">{formatRecordDate(record.record_date)}</span>
        </div>

        <h2>{record.title}</h2>
        {record.description ? <p>{record.description}</p> : null}
      </div>

      <div className="record-card-side">
        <strong
          className={`record-amount ${
            record.record_type === "income" ? "is-income" : "is-expense"
          }`}
        >
          {record.record_type === "income" ? "+" : "−"}
          {formatNaira(record.amount)}
        </strong>

        <div className="record-actions">
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={onEdit}
          >
            <EditIcon />
            Edit
          </button>
          <DeleteRecordButton record={record} />
        </div>
      </div>
    </article>
  );
}

export default function RecordsManager({ records }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [editingId, setEditingId] = useState(null);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return records.filter((record) => {
      if (type !== "all" && record.record_type !== type) return false;
      if (!search) return true;

      return (
        record.title.toLowerCase().includes(search) ||
        (record.description || "").toLowerCase().includes(search)
      );
    });
  }, [records, query, type]);

  return (
    <section className="simple-panel records-panel">
      <div className="records-toolbar">
        <div className="search-wrap">
          <SearchIcon />
          <input
            type="search"
            className="input search-input"
            placeholder="Search by title or description"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search records"
          />
        </div>

        <div className="filter-pills" aria-label="Filter by type">
          {[
            ["all", "All"],
            ["income", "Income"],
            ["expense", "Expense"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`filter-pill ${type === value ? "is-active" : ""}`}
              onClick={() => setType(value)}
              aria-pressed={type === value}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <p className="results-count">
        {filtered.length} {filtered.length === 1 ? "record" : "records"}
      </p>

      {filtered.length === 0 ? (
        <div className="simple-empty">
          <span className="simple-empty-icon">
            <SearchIcon />
          </span>
          <h2>{records.length === 0 ? "No records yet" : "No matching records"}</h2>
          <p>
            {records.length === 0
              ? "Add your first income or expense to get started."
              : "Try a different search or filter."}
          </p>
          {records.length > 0 ? (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setQuery("");
                setType("all");
              }}
            >
              Clear search and filter
            </button>
          ) : null}
        </div>
      ) : (
        <div className="record-list">
          {filtered.map((record) => (
            <div key={record.id}>
              {editingId === record.id ? (
                <div className="record-card record-card-editing">
                  <EditRecordForm
                    record={record}
                    onDone={() => setEditingId(null)}
                  />
                </div>
              ) : (
                <RecordCard
                  record={record}
                  onEdit={() => setEditingId(record.id)}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
