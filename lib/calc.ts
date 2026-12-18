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
  packagingCost:number;otherExpenses:number;costBasis:number}) =>
  s.salePrice - s.fees - s.shippingCost - s.packagingCost - s.otherExpenses - s.costBasis;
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
