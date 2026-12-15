const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
});

const monthFormatter = new Intl.DateTimeFormat("en-NG", {
  month: "short",
  year: "numeric",
});

export const INCOME_CATEGORIES = [
  "Sales",
  "Service",
  "Delivery",
  "Commission",
  "Refund received",
  "Other income",
];

export const EXPENSE_CATEGORIES = [
  "Goods purchase",
  "Rent",
  "Transport",
  "Utilities",
  "Salary",
  "Marketing",
  "Maintenance",
  "Supplies",
  "Other expense",
];

export const DEBT_IN_CATEGORIES = [
  "Loan received",
  "Repayment received",
  "Customer debt",
  "Other debt in",
];

export const DEBT_OUT_CATEGORIES = [
  "Loan to pay",
  "Supplier credit",
  "Repayment made",
  "Other debt out",
];

export const PAYMENT_METHODS = [
  "Cash",
  "Bank transfer",
  "POS",
  "Card",
  "Mobile money",
  "Other",
];

export function todayInLagos() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function formatRecordDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return dateFormatter.format(date);
}

export function formatShortDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return shortDateFormatter.format(date);
}

export function formatMonth(value) {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return monthFormatter.format(date);
}

export function recordTypeLabel(value) {
  if (value === "income") return "Income";
  if (value === "expense") return "Expense";
  if (value === "debt_in") return "Debt In";
  if (value === "debt_out") return "Debt Out";
  return "Record";
}

export function isDebt(value) {
  return value === "debt_in" || value === "debt_out";
}

export function friendlyRecordError(error) {
  if (!error) return "Something went wrong. Please try again.";

  if (error.code === "23514" || error.code === "22P02") {
    return "Check the record details and try again.";
  }

  if (error.code === "42501") {
    return "You do not have permission to change this record.";
  }

  return error.message || "Could not save the record. Please try again.";
}

export function toAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

export function sumRecords(records, type) {
  return records.reduce((total, record) => {
    if (type && record.record_type !== type) return total;
    return total + toAmount(record.amount);
  }, 0);
}

export function getTotals(records) {
  const income = sumRecords(records, "income");
  const expenses = sumRecords(records, "expense");
  const debtIn = sumRecords(records, "debt_in");
  const debtOut = sumRecords(records, "debt_out");
  return {
    income,
    expenses,
    profit: income - expenses,
    debtIn,
    debtOut,
    netDebt: debtIn - debtOut,
    count: records.length,
    debtCount: records.filter((record) => isDebt(record.record_type)).length,
  };
}

export function inDateRange(recordDate, from, to) {
  if (!recordDate) return false;
  if (from && recordDate < from) return false;
  if (to && recordDate > to) return false;
  return true;
}

export function filterRecords(records, { query = "", type = "all", from = "", to = "", category = "all" } = {}) {
  const search = query.trim().toLowerCase();

  return records.filter((record) => {
    if (type !== "all" && record.record_type !== type) return false;
    if (category !== "all" && (record.category || "") !== category) return false;
    if ((from || to) && !inDateRange(record.record_date, from, to)) return false;
    if (!search) return true;

    const haystack = [
      record.title,
      record.description,
      record.notes,
      record.category,
      record.payment_method,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(search);
  });
}

export function startOfWeek(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  const day = date.getDay(); // 0 Sun
  const diff = (day + 6) % 7; // Monday start
  date.setDate(date.getDate() - diff);
  return date.toISOString().slice(0, 10);
}

export function addDays(dateString, days) {
  const date = new Date(`${dateString}T12:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function groupByDay(records, days = 7, endDate = todayInLagos()) {
  const start = addDays(endDate, -(days - 1));
  const map = new Map();

  for (let i = 0; i < days; i += 1) {
    const date = addDays(start, i);
    map.set(date, { date, income: 0, expenses: 0, profit: 0 });
  }

  records.forEach((record) => {
    const entry = map.get(record.record_date);
    if (!entry) return;
    const amount = toAmount(record.amount);
    if (record.record_type === "income") entry.income += amount;
    if (record.record_type === "expense") entry.expenses += amount;
    entry.profit = entry.income - entry.expenses;
  });

  return Array.from(map.values());
}

export function groupByMonth(records, months = 6, endDate = todayInLagos()) {
  const end = new Date(`${endDate}T12:00:00`);
  const result = [];
  const keys = [];

  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    keys.push(key);
    result.push({
      key,
      label: d.toLocaleString("en-NG", { month: "short" }),
      income: 0,
      expenses: 0,
      profit: 0,
    });
  }

  const map = new Map(result.map((entry) => [entry.key, entry]));

  records.forEach((record) => {
    if (!record.record_date) return;
    const key = record.record_date.slice(0, 7);
    const entry = map.get(key);
    if (!entry) return;
    const amount = toAmount(record.amount);
    if (record.record_type === "income") entry.income += amount;
    if (record.record_type === "expense") entry.expenses += amount;
    entry.profit = entry.income - entry.expenses;
  });

  return result;
}

export function summarizePeriod(records, from, to) {
  const rows = records.filter((record) => inDateRange(record.record_date, from, to));
  return getTotals(rows);
}

export function csvEscape(value) {
  const string = String(value ?? "");
  if (/[",\n]/.test(string)) {
    return `"${string.replace(/"/g, '""')}"`;
  }
  return string;
}

export function recordsToCsv(records) {
  const header = [
    "Date",
    "Type",
    "Title",
    "Category",
    "Amount",
    "Payment method",
    "Description",
    "Notes",
  ];

  const lines = records.map((record) => [
    record.record_date || "",
    recordTypeLabel(record.record_type),
    record.title || "",
    record.category || "",
    toAmount(record.amount).toFixed(2),
    record.payment_method || "",
    record.description || "",
    record.notes || "",
  ]);

  return [header, ...lines].map((row) => row.map(csvEscape).join(",")).join("\n");
}
