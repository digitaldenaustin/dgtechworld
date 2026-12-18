// Exact-cents profit tests. Run: node scripts/test-profit.mjs
// Node 24 strips TS types from lib/calc.ts on import.
import assert from "node:assert";
import { saleNetProfitCents, productCostBasisCents, profitSummaries, ebayProfit }
  from "../lib/calc.ts";
import { toCsv } from "../lib/csv.ts";
import { findDuplicates } from "../lib/duplicates.ts";

// 1) Local cash: $399 sale, $260 purchase -> $139.00
assert.equal(saleNetProfitCents({ salePriceCents: 39900, costCents: 26000 }), 13900);
// 2) eBay: $750 sale, $670 cost, fees $112.?? -> use explicit cents:
//    fee 13.6% of (750+61.88 tax)+0.40 = 11081c approx; shipping 2500, packaging 300
assert.equal(saleNetProfitCents({ salePriceCents: 75000, costCents: 67000,
  feesCents: 11082, shippingCents: 2500, packagingCents: 300 }), -5882);
const eb = ebayProfit(750, 670, 25);
assert.ok(Math.abs(eb.profit - (-55.82)) < 0.05, `ebayProfit ${eb.profit}`);
// 3) Repair + accessory + transport + advertising in cost basis:
//    purchase 50000 + repair 7500 + accessories 2999 + transport 1500 + ads 2000
const basis = productCostBasisCents({ purchaseCostCents: 50000, repairCostCents: 7500,
  accessoriesCostCents: 2999, transportCostCents: 1500, advertisingCostCents: 2000 });
assert.equal(basis, 63999);
assert.equal(saleNetProfitCents({ salePriceCents: 75000, costCents: basis,
  otherCents: 1000 }), 10001);
// 4) Tax + fees + shipping + packaging + other all subtracted
assert.equal(saleNetProfitCents({ salePriceCents: 100000, costCents: 60000,
  feesCents: 5000, shippingCents: 2000, taxCents: 8250, packagingCents: 500,
  otherCents: 1250 }), 23000);
// 5) Period summaries subtract expenses + ad spend once
const now = new Date("2026-12-17T12:00:00Z");
const sales = [{ saleDate: "2026-12-17", salePrice: 399, fees: 0, shippingCost: 0,
  packagingCost: 0, otherExpenses: 0, costBasis: 260 },
  { saleDate: "2026-12-01", salePrice: 100, fees: 10, shippingCost: 0,
  packagingCost: 0, otherExpenses: 0, costBasis: 50 }];
const sums = profitSummaries(sales,
  [{ date: "2026-12-17", amount: 15 }], [{ date: "2026-12-16", amount: 20 }], now);
assert.equal(sums[0].net, 139 - 15);            // today
assert.equal(sums[1].net, 139 - 15 - 20);       // last 7 days
assert.equal(sums[2].net, 139 + 40 - 15 - 20);  // month
assert.equal(sums[3].salesCount, 2);            // all time
// 6) CSV quoting
assert.equal(toCsv([{ a: 'x,"y"', b: 1 }]), 'a,b\n"x,""y""",1\n');
// 7) Duplicates
const existing = [{ id: "1", slug: "iphone-15", title: "iPhone 15", storage: "256GB",
  serialImeiPrivate: "123", status: "available" }];
assert.ok(findDuplicates({ id: "2", slug: "iphone-15", title: "Other", status: "testing" }, existing).length);
assert.ok(findDuplicates({ id: "2", slug: "x", title: "iPhone 15", storage: "256GB", status: "testing" }, existing).length);
assert.equal(findDuplicates({ id: "1", slug: "iphone-15", title: "iPhone 15", status: "available" }, existing).length, 0);
console.log("test-profit: all assertions passed");
