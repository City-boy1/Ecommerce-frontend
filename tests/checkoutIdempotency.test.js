import test from "node:test";
import assert from "node:assert/strict";
import {
  getOrCreateCheckoutAttempt,
  attachCheckoutOrder,
  clearCheckoutAttempt,
  clearCheckoutAttemptForOrder,
} from "../src/utils/checkoutIdempotency.js";

function memoryStorage() {
  const values = new Map();
  return {
    get length() { return values.size; },
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    key(index) { return [...values.keys()][index] ?? null; },
  };
}

test("checkout idempotency survives a page refresh for the same buyer and cart", () => {
  const storage = memoryStorage();
  const cart = [{ productId: "p1", variantId: "v1", quantity: 2 }];
  const first = getOrCreateCheckoutAttempt("buyer-1", cart, storage);
  const afterRefresh = getOrCreateCheckoutAttempt("buyer-1", [...cart], storage);
  assert.equal(afterRefresh.key, first.key);
  assert.equal(afterRefresh.storageKey, first.storageKey);
});

test("different buyers or changed cart contents get separate attempts", () => {
  const storage = memoryStorage();
  const cart = [{ productId: "p1", variantId: "v1", quantity: 1 }];
  const first = getOrCreateCheckoutAttempt("buyer-1", cart, storage);
  const otherBuyer = getOrCreateCheckoutAttempt("buyer-2", cart, storage);
  const changedCart = getOrCreateCheckoutAttempt("buyer-1", [{ ...cart[0], quantity: 2 }], storage);
  assert.notEqual(otherBuyer.key, first.key);
  assert.notEqual(changedCart.key, first.key);
});

test("a completed or expired order can release its stored attempt", () => {
  const storage = memoryStorage();
  const attempt = getOrCreateCheckoutAttempt("buyer-1", [{ productId: "p1", quantity: 1 }], storage);
  attachCheckoutOrder(attempt, "order-123", storage);
  clearCheckoutAttemptForOrder("order-123", storage);
  const fresh = getOrCreateCheckoutAttempt("buyer-1", [{ productId: "p1", quantity: 1 }], storage);
  assert.notEqual(fresh.key, attempt.key);
});

test("clearing one attempt does not clear a different cart attempt", () => {
  const storage = memoryStorage();
  const first = getOrCreateCheckoutAttempt("buyer-1", [{ productId: "p1", quantity: 1 }], storage);
  const second = getOrCreateCheckoutAttempt("buyer-1", [{ productId: "p2", quantity: 1 }], storage);
  clearCheckoutAttempt(first, storage);
  assert.equal(getOrCreateCheckoutAttempt("buyer-1", [{ productId: "p2", quantity: 1 }], storage).key, second.key);
});
