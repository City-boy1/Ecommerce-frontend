import test from "node:test";
import assert from "node:assert/strict";
import { isValidNonNegativeAmount, usesVariantPricing } from "../src/utils/inventoryPricing.js";

test("structured categories always validate the visible variant prices", () => {
  assert.equal(usesVariantPricing({ categoryHasVariants: true, hasVariants: "no" }), true);
});

test("ordinary categories respect the seller variant choice", () => {
  assert.equal(usesVariantPricing({ categoryHasVariants: false, hasVariants: "yes" }), true);
  assert.equal(usesVariantPricing({ categoryHasVariants: false, hasVariants: "no" }), false);
});

test("accepts valid non-negative prices including decimals and zero", () => {
  for (const value of ["100", "100.50", "0", "0.01", 25, 25.75]) {
    assert.equal(isValidNonNegativeAmount(value), true, String(value));
  }
});

test("rejects blank, negative, infinite and non-numeric prices", () => {
  for (const value of ["", "   ", "-0.01", "abc", "Infinity", "NaN", null, undefined]) {
    assert.equal(isValidNonNegativeAmount(value), false, String(value));
  }
});
