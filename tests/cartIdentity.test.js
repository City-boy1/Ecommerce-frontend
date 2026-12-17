import test from "node:test";
import assert from "node:assert/strict";
import { keyOf } from "../src/utils/localCart.js";

test("variant IDs keep otherwise identical product variants separate", () => {
  assert.notEqual(
    keyOf({ productId: "product-1", variantId: "variant-red" }),
    keyOf({ productId: "product-1", variantId: "variant-blue" })
  );
});

test("the same variant has the same identity regardless of display attributes", () => {
  assert.equal(
    keyOf({ productId: "product-1", variantId: "variant-1", color: "Red", size: "M" }),
    keyOf({ productId: "product-1", variantId: "variant-1", color: "", size: "" })
  );
});

test("legacy cart lines retain color and size identity when no variant ID exists", () => {
  assert.equal(keyOf({ productId: "product-1", color: "Red", size: "M" }), "product-1|Red|M");
});
