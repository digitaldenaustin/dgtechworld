import type {AdminData} from "./store";
import type {Inquiry, Sale} from "./types";
import {saleNetProfit} from "./calc.ts";
import type {DeviceRequest} from "./phase4";
import type {SourcingDeal} from "./phase5";

export const austinDate=(now=new Date())=>new Intl.DateTimeFormat("en-CA",{
  timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"
}).format(now);
const cents=(amount:number)=>Math.round(amount*100);
export function ledger(data:Pick<AdminData,"products"|"sales"|"ads"|"expenses">){
  const products=new Map(data.products.map(p=>[p.id,p]));
  const tests=new Set(data.sales.filter(s=>s.isTestData||products.get(s.productId??"")?.isTestData).map(s=>s.id));
  const sales=data.sales.filter(s=>!tests.has(s.id));
  const confirmed=(s:Sale)=>{
    const p=products.get(s.productId??"");
    return Number.isFinite(s.costBasis) && s.costBasis>=0 &&
      (p ? !!p.costVerified && p.purchaseCost!=null && cents(s.costBasis)>=cents(p.purchaseCost) : s.costBasis>0);
  };
  const known=sales.filter(confirmed);
  const expenses=data.expenses.filter(e=>!e.isTestData&&!tests.has(e.saleId??"")&&!products.get(e.productId??"")?.isTestData);
  const ads=data.ads.filter(a=>!a.isTestData);
  const period=(month="")=>{
    const rows=known.filter(s=>s.saleDate.startsWith(month));
    const contribution=rows.reduce((a,s)=>a+cents(saleNetProfit(s)),0);
    const overhead=[...expenses,...ads].reduce((a,x)=>a+(x.date.startsWith(month)?cents(x.amount):0),0);
    const excluded=sales.filter(s=>s.saleDate.startsWith(month)).length-rows.length;
    return {net:(contribution-overhead)/100,overhead:overhead/100,excluded,count:rows.length};
  };
  const months=[...new Set([...sales.map(s=>s.saleDate),...[...expenses,...ads].map(e=>e.date)]
    .filter(Boolean).map(date=>date.slice(0,7)))].sort().slice(-6);
  return {sales,known,confirmed,expenses,ads,period,months};
}

export const isOpenInquiry=(i:Inquiry)=>!["closed","done","spam","completed","cancelled","declined","no_show"].includes(i.status);
export function replyDraft(i:Inquiry){
  if(!isOpenInquiry(i))return "";
  if(["confirmed","pickup_scheduled"].includes(i.status))
    return "Hi, this is DigitalDen. Can you confirm the pickup time before heading out? Please wait for our reply before traveling.";
  return i.kind==="sell"
    ?"Thanks for contacting DigitalDen. Can you confirm any defects, included accessories and a convenient time for inspection? Final offers depend on inspection."
    :"Thanks for contacting DigitalDen. What time works for local pickup? You can inspect before paying. Cash only, first come, first served. No holds.";
}
export function demandRanking(requests:DeviceRequest[],deals:SourcingDeal[]){
  const groups=new Map<string,{name:string;budgets:number[];buyers:Set<string>}>();
  const normalize=(v:string)=>v.trim().toLowerCase().replace(/(\d)\s+(gb|tb)\b/g,"$1$2").replace(/\s+/g," ");
  for(const r of requests){
    if(!r.consent||!r.contact?.trim()||r.status!=="open"||!r.wanted.trim())continue;
    const key=normalize(r.wanted);
    const group=groups.get(key)??{name:r.wanted,budgets:[],buyers:new Set<string>()};
    const id=normalize(r.contact);
    if(group.buyers.has(id))continue;
    group.buyers.add(id);
    if(r.maxPrice!=null&&r.maxPrice>0)group.budgets.push(r.maxPrice);
    groups.set(key,group);
  }
  return Array.from(groups,([key,g])=>{
    const terms=key.split(/[^a-z0-9]+/).filter(Boolean);
    const candidates=deals.filter(d=>{
      const title=normalize(d.title).split(/[^a-z0-9]+/);
      return !["passed","expired","bought"].includes(d.status)&&terms.length>0&&terms.every(t=>title.includes(t));
    });
    return {name:g.name,count:g.buyers.size,budget:g.budgets.length?Math.max(...g.budgets):null,candidates};
  }).sort((a,b)=>b.count-a.count);
}
