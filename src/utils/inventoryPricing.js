export function usesVariantPricing({ categoryHasVariants, hasVariants }) {
  return Boolean(categoryHasVariants || hasVariants === "yes");
}

export function isValidNonNegativeAmount(value) {
  if (value === null || value === undefined || String(value).trim() === "") return false;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0;
}
