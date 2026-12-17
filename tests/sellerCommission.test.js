import test from "node:test";
import assert from "node:assert/strict";
import { estimateSellerCommission } from "../src/utils/sellerCommission.js";

test("uses marginal progressive commission bands for seller preview", () => {
  assert.deepEqual(estimateSellerCommission(100), { fee: 10, net: 90 });
  assert.deepEqual(estimateSellerCommission(500), { fee: 42, net: 458 });
  assert.deepEqual(estimateSellerCommission(2000), { fee: 132, net: 1868 });
  assert.deepEqual(estimateSellerCommission(2500), { fee: 157, net: 2343 });
  assert.deepEqual(estimateSellerCommission(3000), { fee: 182, net: 2818 });
});
