export const STORAGE_KEY = "profitmate:ng:calculations:v1";
export const STORAGE_EVENT = "profitmate:updated";

function isBrowser() {
  return typeof window !== "undefined";
}

function isValidRecord(record) {
  return (
    record &&
    typeof record === "object" &&
    typeof record.id === "string" &&
    typeof record.productName === "string" &&
    typeof record.createdAt === "string"
  );
}

function broadcast() {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent(STORAGE_EVENT));
}

/**
 * Read saved calculations. Corrupted or unavailable storage safely returns
 * an empty list instead of crashing the page.
 */
export function getCalculations() {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidRecord)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } catch {
    return [];
  }
}

/** Persist the list. Throws if the browser refuses the write (e.g. quota). */
function writeCalculations(records) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  broadcast();
}

/** Add one record to the top of the history. Throws on storage failure. */
export function addCalculation(record) {
  if (!isBrowser()) throw new Error("Storage is only available in the browser.");
  const existing = getCalculations();
  const next = [record, ...existing];
  writeCalculations(next);
  return record;
}

/** Update an existing saved calculation without changing its original date. */
export function updateCalculation(record) {
  if (!isBrowser()) throw new Error("Storage is only available in the browser.");
  const existing = getCalculations();
  let updatedRecord = null;
  const next = existing.map((item) => {
    if (item.id !== record.id) return item;
    updatedRecord = { ...item, ...record, createdAt: item.createdAt };
    return updatedRecord;
  });

  if (!updatedRecord) {
    throw new Error("The saved calculation could not be found.");
  }

  writeCalculations(next);
  return updatedRecord;
}

/** Delete a single record by id. */
export function removeCalculation(id) {
  if (!isBrowser()) return [];
  const next = getCalculations().filter((record) => record.id !== id);
  writeCalculations(next);
  return next;
}

/** Remove every saved calculation. */
export function clearCalculations() {
  if (!isBrowser()) return;
  window.localStorage.removeItem(STORAGE_KEY);
  broadcast();
}

/**
 * Subscribe to changes made from this tab or any other tab.
 * Returns an unsubscribe function.
 */
export function subscribeToCalculations(callback) {
  if (!isBrowser()) return () => {};

  const handleCustom = () => callback();
  const handleStorage = (event) => {
    if (event.key === STORAGE_KEY || event.key === null) callback();
  };

  window.addEventListener(STORAGE_EVENT, handleCustom);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(STORAGE_EVENT, handleCustom);
    window.removeEventListener("storage", handleStorage);
  };
}
