// Exact-cents profit tests. Run: node scripts/test-profit.mjs
// Node 24 strips TS types from lib/calc.ts on import.
import assert from "node:assert";
import { saleNetProfitCents, productCostBasisCents, profitSummaries, ebayProfit,
  productAging } from "../lib/calc.ts";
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
// 8) Aging uses original_listing_date over import/entry dates.
//    Fixed "today" 2026-12-17 (noon America/Chicago).
const agingNow = new Date("2026-12-17T18:00:00Z");
const imported = { listingDate: "2026-12-17", createdAt: "2026-12-17T20:43:00Z",
  purchaseDate: "2026-12-17" };
// Xebec Tri-Screen: originally listed 2026-10-11 -> 67d, 30+ alert
const xebec = productAging({ ...imported, originalListingDate: "2026-10-11" }, agingNow);
assert.equal(xebec.days, 67);
assert.match(xebec.label, /67d/);
assert.match(xebec.label, /30\+/);
// Meta Ray-Ban Display: originally listed 2026-12-03 -> 14d
const rayban = productAging({ ...imported, originalListingDate: "2026-12-03" }, agingNow);
assert.equal(rayban.days, 14);
assert.match(rayban.label, /14\+/);
// Star Fox Switch 2: originally listed 2026-12-12 -> 5d
const starfox = productAging({ ...imported, originalListingDate: "2026-12-12" }, agingNow);
assert.equal(starfox.days, 5);
assert.match(starfox.label, /3\+/);
// Fallbacks when no original listing date: listing date, then created_at,
// then purchase_date; no dates at all -> null age.
assert.equal(productAging({ listingDate: "2026-12-08",
  createdAt: "2026-12-17T20:43:00Z" }, agingNow).days, 9);
assert.equal(productAging({ createdAt: "2026-12-10T15:00:00Z",
  purchaseDate: "2026-12-01" }, agingNow).days, 7);
assert.equal(productAging({ purchaseDate: "2026-12-01" }, agingNow).days, 16);
assert.equal(productAging({}, agingNow).days, null);
console.log("test-profit: all assertions passed");

// 9) Deal calculator (Phase 3)
import { dealAnalysis } from "../lib/calc.ts";
const deal = dealAnalysis({ purchasePrice:500, expectedResalePrice:750,
  repairs:25, accessories:15, transport:10, advertising:10, targetProfit:100 });
assert.equal(deal.totalExpenses, 60);
assert.equal(deal.totalCost, 560);
assert.equal(deal.estimatedProfit, 190);
assert.ok(Math.abs(deal.roiPercent - 190/560*100) < 0.01);
assert.equal(deal.breakevenPrice, 560);
assert.equal(deal.minimumSellingPrice, 660);
assert.equal(deal.maxBuyPrice, 590); // 750 - 100 target - 60 expenses
assert.equal(deal.recommendedPrice, 750);
assert.equal(deal.verdict, "strong");
// Thin / pass deals and max-buy guardrail
assert.equal(dealAnalysis({purchasePrice:700,expectedResalePrice:750,otherExpenses:15}).verdict,"thin");
assert.equal(dealAnalysis({purchasePrice:800,expectedResalePrice:750}).verdict,"pass");
assert.equal(dealAnalysis({purchasePrice:0,expectedResalePrice:0}).roiPercent,null);
// Recommended price never below minimum selling price
const low = dealAnalysis({purchasePrice:640,expectedResalePrice:653,targetProfit:100});
assert.equal(low.recommendedPrice, 740);
console.log("test-deal: all assertions passed");

// 10) Phase 4: simulator, metrics, diagnostics, matching, captions
import { budgetSimulation, campaignMetrics, diagnoseListings, matchRequests,
  socialCaption, LANDING_PAGES } from "../lib/phase4.ts";
const sim = budgetSimulation(100, { avgProfitPerSale:100, inquiryToSaleRate:0.2,
  clickToInquiryRate:0.05, costPerClick:1.5 });
assert.equal(sim.breakEvenSales, 1);
assert.ok(Math.abs(sim.clicks - 66.67) < 0.1);
assert.ok(sim.netProfit < 0); // assumptions => below break-even, no guarantee
const cm = campaignMetrics([{amount:50,impressions:1000,clicks:50,qualifiedInquiries:5,salesAttributed:1,revenueAttributed:300}]);
assert.equal(cm.costPerInquiry, 10); assert.equal(cm.cpa, 50); assert.equal(cm.roi, 5);
const diag = diagnoseListings(
  [{id:"1",productId:"p1",channel:"Facebook Marketplace",status:"active",views:200,inquiries:0,listedDate:"2026-12-01"}],
  [{id:"p1",title:"PS5 Pro"}], [], new Date("2026-12-17T12:00:00Z"));
assert.equal(diag[0].issue, "High views, no inquiries");
const matched = matchRequests(
  [{id:"r1",customerName:"A",wanted:"iPhone 16",category:"Phones",maxPrice:700,consent:true,notifyRestock:true,notifyPriceDrop:false,status:"open"}],
  [{id:"p2",title:"iPhone 16 Pro",brand:"Apple",category:"Phones",price:650,isPublished:true,status:"available"}]);
assert.equal(matched[0].matches.length, 1); assert.equal(matched[0].notifyReady, true);
assert.match(socialCaption({title:"iPhone 16",price:650,condition:"Good",carrierLock:"Factory unlocked — No SIM Restrictions"},"es","post"), /Sin restricciones de SIM/);
assert.equal(new Set(LANDING_PAGES.map(p=>p.slug)).size, LANDING_PAGES.length);
console.log("test-phase4: all assertions passed");

// 10) Public image delivery: signed Supabase URLs bypass Next optimizer
// (host not in remotePatterns -> blank cards; optimizer cache could outlive
// signature/unpublish). Unsignable private paths are dropped, never leaked.
import { shouldUnoptimizeImage, resolveImageUrls } from "../lib/supabase/images.ts";
assert.equal(shouldUnoptimizeImage(
  "https://bxjrsaeklxcxgetyyfdc.supabase.co/storage/v1/object/sign/product-images/x.jpg?token=abc"), true);
assert.equal(shouldUnoptimizeImage("https://images.unsplash.com/photo-1"), false);
assert.equal(shouldUnoptimizeImage("/images/marketing/hero.webp"), false);
assert.equal(shouldUnoptimizeImage("data:image/png;base64,xx"), false);
const fakeSb = { storage: { from: () => ({ createSignedUrls: async (paths) => ({
  data: paths.map(p => p === "pub/1.jpg"
    ? { path: p, signedUrl: "https://x.supabase.co/storage/v1/object/sign/product-images/pub/1.jpg?token=t" }
    : { path: p, signedUrl: null }) }) }) } };
assert.deepEqual(await resolveImageUrls(fakeSb, ["pub/1.jpg", "draft/secret.jpg", "/local.jpg"]),
  ["https://x.supabase.co/storage/v1/object/sign/product-images/pub/1.jpg?token=t", "/local.jpg"]);
assert.deepEqual(await resolveImageUrls(null, ["draft/secret.jpg", "/local.jpg"]), ["/local.jpg"]);
console.log("image delivery: all assertions passed");
