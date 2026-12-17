// Client-side preview mirrors the backend progressive marginal commission policy.
export function estimateSellerCommission(price) {
  const cents = Math.max(0, Math.round(Number(price || 0) * 100));
  const bands = [{ limit: 10000, rateBps: 1000 }, { limit: 50000, rateBps: 800 }, { limit: 200000, rateBps: 600 }, { limit: Infinity, rateBps: 500 }];
  let remaining = cents, previous = 0, fee = 0;
  for (const band of bands) {
    if (remaining <= 0) break;
    const slice = Math.min(remaining, band.limit - previous);
    fee += Math.round((slice * band.rateBps) / 10000);
    remaining -= slice;
    previous = band.limit;
  }
  return { fee: fee / 100, net: (cents - fee) / 100 };
}
