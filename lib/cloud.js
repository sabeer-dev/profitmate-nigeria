/** Shared helpers for the cloud business workspace. */

export function todayInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateOnly(value) {
  if (!value) return null;
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

export function formatDate(value) {
  const date = parseDateOnly(value);
  if (!date) return "—";
  return date.toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatQuantity(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "0";
  return new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 3,
  }).format(number);
}

export function getMonthRange(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return {
    start: todayInputValue(start),
    end: todayInputValue(end),
    label: start.toLocaleDateString("en-NG", {
      month: "long",
      year: "numeric",
    }),
  };
}

export function lastNDays(count = 7, endDate = new Date()) {
  const days = [];
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = new Date(
      endDate.getFullYear(),
      endDate.getMonth(),
      endDate.getDate() - index,
    );
    days.push({
      date: todayInputValue(date),
      label: date.toLocaleDateString("en-NG", {
        weekday: "short",
      }),
      fullLabel: date.toLocaleDateString("en-NG", {
        day: "2-digit",
        month: "short",
      }),
    });
  }
  return days;
}

export function sumBy(rows, selector) {
  return (rows || []).reduce((total, row) => {
    const value = Number(selector(row));
    return total + (Number.isFinite(value) ? value : 0);
  }, 0);
}

export function percentChange(current, previous) {
  if (!previous) return current > 0 ? 100 : 0;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function paymentMethodLabel(value) {
  return (
    {
      cash: "Cash",
      transfer: "Bank transfer",
      pos: "POS",
      credit: "Credit",
      other: "Other",
    }[value] || "Other"
  );
}

export function statusLabel(value) {
  return (
    {
      completed: "Completed",
      refunded: "Refunded",
      cancelled: "Cancelled",
      received: "Received",
      pending: "Pending",
    }[value] || value || "—"
  );
}

export function friendlyDbError(error) {
  if (!error) return "Something went wrong. Please try again.";
  if (typeof error === "string") return error;

  const message = String(error.message || "");

  if (error.code === "23505" || /duplicate key/i.test(message)) {
    if (/sku/i.test(message)) return "That SKU is already used by another product.";
    return "That record already exists.";
  }
  if (error.code === "42501" || /row-level security|permission denied/i.test(message)) {
    return "You do not have permission to do that.";
  }
  if (error.code === "PGRST116" || /no rows/i.test(message)) {
    return "That record was not found, or you no longer have access to it.";
  }
  if (/JWT|not authenticated|auth/i.test(message) && !message.includes(" ")) {
    return "Your session has expired. Please sign in again.";
  }
  return message || "Something went wrong. Please try again.";
}

export function initials(value) {
  const text = String(value || "").trim();
  if (!text) return "BR";
  const parts = text.split(/\s+/).slice(0, 2);
  return parts.map((part) => part.charAt(0).toUpperCase()).join("");
}

export function clampPercentage(value, max = 100) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(max, number));
}
