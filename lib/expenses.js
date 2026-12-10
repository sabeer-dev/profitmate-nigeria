export const EXPENSES_KEY = "business-record:expenses:v1";
export const EXPENSES_EVENT = "business-record:expenses-updated";

function isBrowser() {
  return typeof window !== "undefined";
}

function isValidExpense(expense) {
  return (
    expense &&
    typeof expense.id === "string" &&
    typeof expense.description === "string" &&
    typeof expense.category === "string" &&
    Number.isFinite(Number(expense.amount)) &&
    typeof expense.date === "string"
  );
}

function broadcast() {
  window.dispatchEvent(new CustomEvent(EXPENSES_EVENT));
}

function writeExpenses(expenses) {
  window.localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses));
  broadcast();
}

export function getExpenses() {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(EXPENSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidExpense)
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          (b.createdAt || "").localeCompare(a.createdAt || ""),
      );
  } catch {
    return [];
  }
}

export function saveExpense(expense) {
  if (!isBrowser()) throw new Error("Expense storage is only available in a browser.");
  const expenses = getExpenses();
  const index = expenses.findIndex((item) => item.id === expense.id);
  const saved = index === -1
    ? { ...expense, createdAt: new Date().toISOString() }
    : { ...expenses[index], ...expense };
  if (index === -1) {
    expenses.unshift(saved);
  } else {
    expenses[index] = saved;
  }
  writeExpenses(expenses);
  return saved;
}

export function deleteExpense(id) {
  if (!isBrowser()) throw new Error("Expense storage is only available in a browser.");
  const expenses = getExpenses();
  const next = expenses.filter((expense) => expense.id !== id);
  if (next.length === expenses.length) {
    throw new Error("The expense could not be found.");
  }
  writeExpenses(next);
  return next;
}

export function subscribeToExpenses(callback) {
  if (!isBrowser()) return () => {};
  const handleCustom = () => callback();
  const handleStorage = (event) => {
    if (event.key === EXPENSES_KEY || event.key === null) callback();
  };
  window.addEventListener(EXPENSES_EVENT, handleCustom);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(EXPENSES_EVENT, handleCustom);
    window.removeEventListener("storage", handleStorage);
  };
}
