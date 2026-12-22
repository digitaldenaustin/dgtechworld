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
  [{id:"r1",customerName:"A",contact:"buyer@example.org",wanted:"iPhone 16",category:"Phones",maxPrice:700,consent:true,notifyRestock:true,notifyPriceDrop:false,status:"open"}],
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

// Phase 5 sourcing
import { evaluateDeal, parseDealImport, compStats, suggestedResale,
  matchSearch, ebayReadiness } from "../lib/phase5.ts";
const d1=evaluateDeal({id:"1",title:"PS5 Pro",platform:"Facebook Marketplace",
  askingPrice:650,status:"new",expectedResale:850,targetProfit:100,expenses:15});
assert.equal(d1.maxBuyPrice,735); assert.equal(d1.verdict,"strong");
assert.equal(evaluateDeal({id:"2",title:"X",platform:"OfferUp",askingPrice:10,status:"new"}).verdict,"needs-resale");
const parsed=parseDealImport("PS5 Pro 2TB | $650 | https://example.com/a\nAirPods Max $175","OfferUp");
assert.equal(parsed.length,2); assert.equal(parsed[0].askingPrice,650);
assert.equal(parsed[0].title,"PS5 Pro 2TB"); assert.equal(parsed[1].askingPrice,175);
const comps=[700,750,800,900].map((price,i)=>({id:String(i),item:"PS5 Pro",source:"eBay sold",price,compDate:"2026-12-17"}));
assert.equal(compStats(comps).median,775);
assert.equal(suggestedResale(comps,"PS5 Pro"),775);
assert.equal(suggestedResale(comps.slice(0,2),"PS5 Pro"),null);
assert.ok(matchSearch({id:"s",name:"PS5",platform:"Facebook Marketplace",keywords:"ps5 pro",maxPrice:700,radiusMiles:60,active:true},
  {id:"1",title:"PS5 Pro 2TB",platform:"Facebook Marketplace",askingPrice:650,status:"new"}));
assert.equal(ebayReadiness({}).ready,false);
assert.equal(ebayReadiness({EBAY_CLIENT_ID:"x",EBAY_CLIENT_SECRET:"y"}).ready,true);
console.log("test-phase5: all assertions passed");

// Phase 5 intelligence expansion
import { dealEconomics, dealScore, findDuplicateDeals, priceDrop, recordPrice,
  compStatsByKind, dealToInventoryDraft } from "../lib/phase5.ts";
const dd={id:"d1",title:"PS5 Pro 2TB",platform:"Facebook Marketplace",askingPrice:650,
  status:"new",expectedResale:900,targetProfit:100,expenses:15,url:"https://x/item/1?a=1",seller:"Sam"};
const ec=dealEconomics(dd); assert.equal(ec.quickSale,810); assert.equal(ec.maxBuy,695);
assert.equal(ec.netQuick,145);
assert.ok(dealScore(dd).score>=55);
assert.equal(findDuplicateDeals([dd,{...dd,id:"d2",url:"https://x/item/1"}]).length,1);
const dropped=recordPrice(dd,600,"2026-12-17"); assert.equal(priceDrop(dropped).drop,50);
const byKind=compStatsByKind([...comps,{id:"9",item:"PS5 Pro",source:"FB",price:950,compDate:"2026-12-17",kind:"asking"}]);
assert.equal(byKind.sold.median,775); assert.equal(byKind.asking.median,950);
const draft=dealToInventoryDraft(dd,"new-id");
assert.equal(draft.status,"draft"); assert.equal(draft.isPublished,false);
assert.equal(draft.purchaseCost,650); assert.equal(draft.availabilityVerified,false);
console.log("test-phase5-intelligence: all assertions passed");
// Premium gallery helpers
import { clampIndex, nextIndex, prevIndex, clampZoom, moveItem, makeCover,
  swipeDirection } from "../lib/gallery.ts";
assert.equal(nextIndex(9,10),0); assert.equal(prevIndex(0,10),9);
assert.equal(clampIndex(99,10),9); assert.equal(clampZoom(9),4); assert.equal(clampZoom(0),1);
assert.deepEqual(makeCover(["a","b","c"],2),["c","a","b"]);
assert.deepEqual(moveItem(["a","b","c"],0,2),["b","c","a"]);
assert.equal(swipeDirection(-80,5),"next"); assert.equal(swipeDirection(80,5),"prev");
assert.equal(swipeDirection(-20,80),null);
console.log("test-gallery: all assertions passed");

// Phase 6: rule-based assistance, today center, notifications, lifecycle
import { extractDeal, evaluateExtracted, missingInfo, generateCopy,
  priceRecommendation, todaySummary, buildNotifications, DEFAULT_PREFS,
  runLifecycleTest, aiReadiness, platformFromUrl } from "../lib/phase6.ts";
const ex = extractDeal("PS5 Pro 2TB like new $650 Round Rock https://www.facebook.com/marketplace/item/999");
assert.equal(ex.askingPrice, 650); assert.equal(ex.storage, "2TB");
assert.equal(ex.condition, "Like New"); assert.equal(ex.location, "Round Rock");
assert.equal(ex.platform, "Facebook Marketplace"); assert.equal(ex.category, "Gaming");
assert.equal(platformFromUrl("https://offerup.com/item/1"), "OfferUp");
assert.equal(evaluateExtracted(ex, []).evaluation.verdict, "needs-resale");
const prod = { id:"p1", slug:"ps5", title:"PS5 Pro 2TB", shortTitle:"PS5 Pro",
  category:"Gaming", brand:"Sony", model:"PS5 Pro", storage:"2TB",
  condition:"Good", status:"available", isPublished:true, summary:"",
  highlights:[], included:["2 controllers"], notes:[], images:["a.jpg"],
  purchaseCost:null, costVerified:false, availabilityVerified:true,
  price:900, listingDate:"2026-11-20" };
assert.ok(missingInfo(prod).includes("purchase cost"));
const copy = generateCopy(prod);
assert.match(copy.listingEn, /Cash only/); assert.match(copy.listingEs, /Solo efectivo/);
const rec = priceRecommendation(prod, [], [], new Date("2026-12-17T12:00:00Z"));
assert.equal(rec.action, "review-drop"); assert.ok(rec.suggested < 900);
const today = todaySummary({ products:[prod], deals:[], sales:[
  {id:"s1",productTitle:"X",saleDate:"2026-12-17",platform:"local",salePrice:399,
   fees:0,shippingCost:0,packagingCost:0,otherExpenses:0,costBasis:260}],
  inquiries:[{id:"i1",kind:"pickup",name:"A",subject:"PS5",status:"new"}],
  listings:[], comps:[] }, new Date("2026-12-17T12:00:00Z"));
assert.equal(today.todayProfit, 139); assert.equal(today.capitalTied, 0);
assert.ok(today.actions.length >= 2);
const notes = buildNotifications({ products:[prod], deals:[], sales:[],
  inquiries:[], listings:[], comps:[] }, DEFAULT_PREFS,
  new Date("2026-12-17T12:00:00Z"));
assert.ok(notes.some(n => n.kind === "missing-cost"));
assert.equal(buildNotifications({products:[],deals:[],sales:[],inquiries:[],
  listings:[],comps:[]}, {...DEFAULT_PREFS, frequency:"off"}).length, 0);
assert.equal(aiReadiness({}).enabled, false);
const life = runLifecycleTest();
assert.equal(life.netProfit, 185); assert.equal(life.steps.length, 10);
assert.ok(life.cleanupCount >= 2);
console.log("test-phase6: all assertions passed");

// Phase 7 fixes: calendar weekday, draft persistence mapping, Instagram deferred
import { contentCalendar30, chicagoDateString, draftToRow, rowToDraft,
  parseStoredDrafts, mergeDrafts, CONTENT_PLATFORMS } from "../lib/phase7.ts";
import { MARKETING_PLATFORMS, metricsByPlatform } from "../lib/phase4.ts";
assert.equal(contentCalendar30([], "2026-12-18")[0].weekday, "Friday");
assert.equal(contentCalendar30([], "2026-12-18")[0].date, "2026-12-18");
assert.equal(contentCalendar30([], "2026-12-21")[0].weekday, "Monday");
/* 2026-12-18T02:00Z is still Thu Dec 17 in Chicago — date+weekday must agree */
assert.equal(chicagoDateString(new Date("2026-12-18T02:00:00Z")), "2026-12-17");
const cal0 = contentCalendar30([], new Date("2026-12-18T02:00:00Z"))[0];
assert.equal(cal0.date, "2026-12-17"); assert.equal(cal0.weekday, "Thursday");
for (const d of contentCalendar30([], "2026-12-18"))
  assert.equal(d.weekday, new Date(d.date + "T12:00:00Z")
    .toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }));
const d7 = { id: "draft-x", productId: "123e4567-e89b-12d3-a456-426614174000",
  platform: "Facebook Page", format: "reel", language: "es", caption: "Hola",
  assetName: "x.mp4", status: "scheduled", scheduledFor: "2026-12-20T18:30",
  priceAtCreation: 750, createdAt: "2026-12-17T00:00:00.000Z" };
const row7 = draftToRow(d7);
assert.equal(row7.price_at_creation_cents, 75000);
assert.equal(row7.product_id, d7.productId);
assert.equal(draftToRow({ ...d7, productId: "local-id" }).product_id, null);
const back7 = rowToDraft(row7);
assert.equal(back7.status, "scheduled"); assert.equal(back7.priceAtCreation, 750);
assert.equal(back7.language, "es"); assert.ok(back7.scheduledFor);
assert.deepEqual(parseStoredDrafts("not json"), []);
assert.equal(parseStoredDrafts(JSON.stringify([d7]))[0].status, "scheduled");
assert.equal(mergeDrafts([back7], [{ ...d7, status: "approved" }])[0].status, "approved");
assert.ok(!CONTENT_PLATFORMS.includes("Instagram"));
assert.ok(!MARKETING_PLATFORMS.includes("Instagram"));
assert.ok(metricsByPlatform([{ id: "a", date: "2026-12-17", platform: "Instagram",
  amount: 10, impressions: 100, clicks: 5, qualifiedInquiries: 1,
  salesAttributed: 0, revenueAttributed: 0 }]).some(x => x.platform === "Instagram"));
console.log("test-phase7-fixes: all assertions passed");

import {tripEstimate} from "../lib/trip.ts";
const wanted={wanted:"iPhone 16 Pro 256 GB",contact:"buyer@example.org",consent:true,notifyRestock:true,maxPrice:500};
const device={title:"iPhone 16 Pro",storage:"256GB",price:500,status:"available",isPublished:true};
const alternatives=[{title:"iPhone 15 Pro"},{price:501},{price:null},{storage:"128GB"},{status:"pending"},{stock:0},{isTestData:true},{isPublished:false}];
const match=matchRequests([wanted],[device,...alternatives.map(x=>({...device,...x}))])[0];
assert.deepEqual(match.matches,[device]);
assert.equal(match.notifyReady,true);
assert.equal(matchRequests([{...wanted,consent:false}],[device])[0].notifyReady,false);
assert.equal(matchRequests([{...wanted,status:"closed"}],[device]).length,0);
assert.deepEqual(tripEstimate(600,425,100,0.35,15,3,150),{travel:35,margin:125,hourly:41.67,ceiling:400});
assert.equal(tripEstimate(600,425,100,0.35,15,0,150),null);
console.log("Trip estimates and device matching passed");
assert.equal(matchRequests([{...wanted,contact:undefined}],[device])[0].notifyReady,false);

import {ledger,austinDate,demandRanking,isOpenInquiry,replyDraft} from "../lib/operations.ts";
import {channel,channelCounts} from "../lib/acquisition.ts";
const booked={id:"real",saleDate:"2026-12-19",salePrice:499.99,costBasis:350,fees:4.99,shippingCost:0,tax:0,packagingCost:0,otherExpenses:0};
const books=ledger({products:[{id:"unknown",costVerified:false}],sales:[booked,{...booked,id:"bad",productId:"unknown"},{...booked,id:"test",isTestData:true}],
  ads:[{date:"2026-12-01",amount:10}],expenses:[{date:"2026-12-18",amount:15},{date:"2026-11-14",amount:1}]});
assert.deepEqual(books.period("2026-12"),{net:120,overhead:25,count:1,excluded:1});
assert.equal(books.period().net,119);
assert.equal(austinDate(new Date("2026-12-01T03:59:59Z")),"2026-11-30");
for(const status of ["completed","closed","cancelled","no_show","declined"]){
  assert(!isOpenInquiry({status}));assert.equal(replyDraft({status}),"");
}
const ranks=demandRanking([{...wanted,status:"open"},{...wanted,status:"open"},{...wanted,status:"closed"}],
  [{title:"iPhone 16 Pro 256GB",status:"watching"},{title:"iPhone 16 Pro 256GB",status:"passed"}]);
assert.equal(ranks[0].count,1);assert.equal(ranks[0].candidates.length,1);
assert.equal(channel("facebook-marketplace"),"marketplace");
assert.equal(channel("private@example.org"),undefined);
assert.deepEqual(channelCounts([{kind:"sell",message:"[source:instagram]"},{kind:"pickup",message:"[source:instagram]"}]).get("instagram"),{buyer:1,seller:1});
console.log("Ledger, local date, demand, follow-up and attribution tests passed");

import {turnoverPlan} from "../lib/trip.ts";
import {validContact} from "../lib/contactValidation.ts";
assert.deepEqual(turnoverPlan(4000,150,500,3000,30),{sales:27,slots:6,batches:5,daysPerBatch:6});
assert.equal(turnoverPlan(4000,150,500,499,30).batches,null);
assert.equal(turnoverPlan(0,150,500,0,30).sales,0);
assert.equal(turnoverPlan(4000,0,500,3000,30),null);
assert(validContact("test@example.com",""));
assert(validContact(null,"(512) 555-0100"));
assert(!validContact("test@example.com","bad"));
assert(!validContact(null,""));
console.log("Turnover and contact checks passed");
