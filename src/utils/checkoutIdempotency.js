const PREFIX = "lumora:checkout:v1:";

function cartFingerprint(lines = []) {
  const normalized = (Array.isArray(lines) ? lines : [])
    .map((line) => [
      String(line?.productId || ""),
      String(line?.variantId || ""),
      String(line?.color || ""),
      String(line?.size || ""),
      String(Math.max(0, Number(line?.quantity) || 0)),
    ].join(":"))
    .sort()
    .join("|");

  let first = 2166136261;
  let second = 2246822519;
  for (let i = 0; i < normalized.length; i += 1) {
    const code = normalized.charCodeAt(i);
    first = Math.imul(first ^ code, 16777619);
    second = Math.imul(second ^ code, 3266489917);
  }
  return `${normalized.length.toString(36)}-${(first >>> 0).toString(36)}${(second >>> 0).toString(36)}`;
}

function browserStorage() {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function newKey() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");
    }
  } catch { /* use the non-cryptographic fallback only when Web Crypto is unavailable */ }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function getOrCreateCheckoutAttempt(userId, lines, storage = browserStorage()) {
  const storageKey = PREFIX + encodeURIComponent(String(userId || "anonymous")) + ":" + cartFingerprint(lines);
  if (storage) {
    try {
      const saved = JSON.parse(storage.getItem(storageKey) || "null");
      if (saved && typeof saved.key === "string" && saved.key.length >= 8 && saved.key.length <= 100) {
        return { ...saved, storageKey };
      }
    } catch { /* replace malformed or inaccessible saved state with a fresh attempt */ }
  }

  const attempt = { key: newKey(), orderId: "", storageKey };
  try { storage?.setItem(storageKey, JSON.stringify({ key: attempt.key, orderId: "" })); } catch { /* checkout still works for this visit */ }
  return attempt;
}

export function attachCheckoutOrder(attempt, orderId, storage = browserStorage()) {
  if (!attempt?.storageKey || !orderId) return;
  const updated = { key: attempt.key, orderId: String(orderId) };
  try { storage?.setItem(attempt.storageKey, JSON.stringify(updated)); } catch { /* best effort */ }
  attempt.orderId = updated.orderId;
}

export function clearCheckoutAttempt(attempt, storage = browserStorage()) {
  if (!attempt?.storageKey) return;
  try { storage?.removeItem(attempt.storageKey); } catch { /* best effort */ }
}

export function clearCheckoutAttemptForOrder(orderId, storage = browserStorage()) {
  if (!orderId || !storage) return;
  const target = String(orderId);
  const remove = [];
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      try {
        const value = JSON.parse(storage.getItem(key) || "null");
        if (String(value?.orderId || "") === target) remove.push(key);
      } catch { /* ignore malformed entries */ }
    }
    remove.forEach((key) => storage.removeItem(key));
  } catch { /* best effort */ }
}
