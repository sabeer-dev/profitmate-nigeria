"use client";

import { useActionState, useEffect, useState } from "react";
import { createRecord } from "@/app/actions/records";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from "@/lib/records";
import { CheckIcon, SaveIcon } from "@/components/Icons";

const initialState = { status: "idle", message: "" };

export default function RecordForm({ today }) {
  const [state, formAction, isPending] = useActionState(
    createRecord,
    initialState,
  );
  const [formVersion, setFormVersion] = useState(0);
  const [type, setType] = useState("income");

  useEffect(() => {
    if (state.status === "success") {
      setFormVersion((version) => version + 1);
      setType("income");
    }
  }, [state]);

  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <form key={formVersion} action={formAction} className="record-form">
      {state.status === "success" ? (
        <div className="simple-alert simple-alert-success" role="status">
          <CheckIcon />
          {state.message}
        </div>
      ) : null}

      {state.status === "error" ? (
        <div className="simple-alert simple-alert-error" role="alert">
          {state.message}
        </div>
      ) : null}

      <div className="field-grid">
        <div className="field">
          <label htmlFor="type">Type</label>
          <select
            id="type"
            name="type"
            className="input"
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="amount">Amount (₦)</label>
          <div className="input-wrap">
            <span className="input-prefix" aria-hidden="true">
              ₦
            </span>
            <input
              id="amount"
              name="amount"
              className="input input-has-prefix"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              required
            />
          </div>
        </div>

        <div className="field field-full">
          <label htmlFor="title">Description / Title</label>
          <input
            id="title"
            name="title"
            className="input"
            type="text"
            placeholder="e.g. Sold 2 bags of rice"
            maxLength={160}
            required
            autoComplete="off"
          />
        </div>

        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" name="category" className="input" defaultValue="">
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="date">Transaction date</label>
          <input
            id="date"
            name="date"
            className="input"
            type="date"
            defaultValue={today}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="payment_method">Payment method</label>
          <select
            id="payment_method"
            name="payment_method"
            className="input"
            defaultValue=""
          >
            <option value="">Select method</option>
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </select>
        </div>

        <div className="field field-full">
          <label htmlFor="notes">
            Notes <span className="field-optional">(optional)</span>
          </label>
          <textarea
            id="notes"
            name="notes"
            className="input textarea"
            rows={4}
            maxLength={1000}
            placeholder="Add any extra detail about this transaction"
          />
        </div>
      </div>

      <div className="form-footer">
        <button type="submit" className="btn btn-primary btn-lg" disabled={isPending}>
          <SaveIcon />
          {isPending ? "Saving…" : "Save Record"}
        </button>
      </div>
    </form>
  );
}
