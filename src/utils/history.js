const STORAGE_KEY = "uzbek-voice-history";
const MAX_ITEMS = 50;

export function loadHistory() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

export function saveHistory(items) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    // Saqlash xatosi bo'lsa jim o'tkazib yuboramiz.
  }
}

export function addHistoryEntry(entry, previous = []) {
  const next = [entry, ...previous].slice(0, MAX_ITEMS);
  saveHistory(next);
  return next;
}

export function clearHistory() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    // Hech narsa qilmaymiz.
  }
}

export { MAX_ITEMS };
