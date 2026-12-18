export const localProfit = (sale:number, cost:number, expenses=0) => sale - cost - expenses;
export function ebayProfit(sale:number, cost:number, shippingCost=25, feeRate=0.136,
    fixedFee=0.40, taxRate=0.0825, other=0) {
  const tax = sale * taxRate;
  const fee = (sale + tax) * feeRate + fixedFee;
  const payout = sale - fee - shippingCost;
  const profit = payout - cost - other;
  return { tax, fee, payout, profit, margin: sale ? profit/sale*100 : 0 };
}
export const maxBuy = (quickSale:number, targetProfit:number, expenses=0) =>
  quickSale - targetProfit - expenses;
export function breakevenEbay(cost:number, shippingCost=25, feeRate=0.136, taxRate=0.0825) {
  let lo=0, hi=100000;
  for (let i=0;i<60;i++){ const mid=(lo+hi)/2;
    if (ebayProfit(mid,cost,shippingCost,feeRate,0.40,taxRate).profit<0) lo=mid; else hi=mid; }
  return hi;
}
export const saleNetProfit = (s:{salePrice:number;fees:number;shippingCost:number;
  tax?:number;packagingCost:number;otherExpenses:number;costBasis:number}) =>
  s.salePrice - s.fees - s.shippingCost - (s.tax??0) - s.packagingCost
  - s.otherExpenses - s.costBasis;
export function agingBucket(listingDate?:string, createdAt?:string) {
  const d = listingDate || createdAt; if (!d) return {days:null as number|null, label:"No listing date", action:"Set listing date"};
  const days = Math.floor((Date.now()-new Date(d).getTime())/86400000);
  if (days>=30) return {days,label:"30+ days",action:"Holding justification or wholesale exit"};
  if (days>=21) return {days,label:"21+ days",action:"Consider wholesale exit"};
  if (days>=14) return {days,label:"14+ days",action:"Alternative channel or price review"};
  if (days>=7) return {days,label:"7+ days",action:"Pricing & visibility review"};
  if (days>=3) return {days,label:"3+ days",action:"Listing quality review"};
  return {days,label:"Fresh",action:"Monitor inquiries"};
}
export const money = (n:number) => new Intl.NumberFormat("en-US",
  {style:"currency",currency:"USD",maximumFractionDigits:0}).format(n);

// ---------------------------------------------------------------------------
// Phase 2: exact integer-cents profit. Convention (no double counting):
//  * sales.net_profit_cents (DB generated) = sale - cost - fees - shipping
//    - tax - packaging - other. cost_cents is the FULL cost basis:
//    purchase + repairs + accessories + transport + product advertising.
//  * expenses / ad_spend rows are operating costs NOT already captured in a
//    sale row or product cost basis; period summaries subtract them once.
// ---------------------------------------------------------------------------
export interface SaleCents { salePriceCents:number; costCents:number; feesCents?:number;
  shippingCents?:number; taxCents?:number; packagingCents?:number; otherCents?:number }
export const saleNetProfitCents = (s:SaleCents) => s.salePriceCents - s.costCents
  - (s.feesCents??0) - (s.shippingCents??0) - (s.taxCents??0)
  - (s.packagingCents??0) - (s.otherCents??0);
export const productCostBasisCents = (p:{purchaseCostCents?:number|null;
  repairCostCents?:number; accessoriesCostCents?:number; transportCostCents?:number;
  advertisingCostCents?:number}) => (p.purchaseCostCents??0) + (p.repairCostCents??0)
  + (p.accessoriesCostCents??0) + (p.transportCostCents??0) + (p.advertisingCostCents??0);

export interface PeriodSummary { label:string; revenue:number; salesNet:number;
  expenses:number; adSpend:number; net:number; salesCount:number }
/** Daily (today), weekly (last 7d), monthly (calendar month) + all-time.
 *  Amounts in dollars (UI types); dates ISO yyyy-mm-dd. */
export function profitSummaries(
  sales:{saleDate:string;salePrice:number;fees:number;shippingCost:number;tax?:number;
    packagingCost:number;otherExpenses:number;costBasis:number}[],
  expenses:{date:string;amount:number}[], ads:{date:string;amount:number}[],
  now = new Date()): PeriodSummary[] {
  const day = now.toISOString().slice(0,10);
  const weekStart = new Date(now.getTime()-6*86400000).toISOString().slice(0,10);
  const month = day.slice(0,7);
  const mk = (label:string, inPeriod:(d:string)=>boolean): PeriodSummary => {
    const ss = sales.filter(s=>inPeriod(s.saleDate));
    const revenue = ss.reduce((a,s)=>a+s.salePrice,0);
    const salesNet = ss.reduce((a,s)=>a+saleNetProfit(s),0);
    const ex = expenses.filter(e=>inPeriod(e.date)).reduce((a,e)=>a+e.amount,0);
    const ad = ads.filter(e=>inPeriod(e.date)).reduce((a,e)=>a+e.amount,0);
    return { label, revenue, salesNet, expenses:ex, adSpend:ad,
      net: salesNet-ex-ad, salesCount:ss.length };
  };
  return [ mk("Today", d=>d===day), mk("Last 7 days", d=>d>=weekStart&&d<=day),
    mk("This month", d=>d.startsWith(month)), mk("All time", ()=>true) ];
}
