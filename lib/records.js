const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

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

export function recordTypeLabel(value) {
  return value === "income" ? "Income" : "Expense";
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

export function sumRecords(records, type) {
  return records.reduce((total, record) => {
    if (record.record_type !== type) return total;
    const amount = Number(record.amount);
    return Number.isFinite(amount) ? total + amount : total;
  }, 0);
}
