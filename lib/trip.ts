// Dollar inputs, round each expense once to cents. Never record estimates as sales.
export function tripEstimate(resale:number, ask:number, miles:number, rate:number,
  extras:number, hours:number, target:number) {
  if (![resale,ask,miles,rate,extras,hours,target].every(x=>Number.isFinite(x)&&x>=0)
      || !hours || !resale) return null;
  const cents=(x:number)=>Math.round(x*100);
  const travel=cents(miles*rate);
  const available=cents(resale)-travel-cents(extras);
  const margin=available-cents(ask);
  return {travel:travel/100, margin:margin/100, hourly:Math.round(margin/hours)/100,
    ceiling:(available-cents(target))/100};
}

export function turnoverPlan(gap:number,margin:number,cost:number,capital:number,days:number){
  if(![gap,margin,cost,capital,days].every(Number.isFinite)||gap<0||margin<0.01||cost<0.01||capital<0||days<1)return null;
  const cents=(v:number)=>Math.round(v*100);
  const sales=Math.ceil(cents(gap)/cents(margin));
  const slots=Math.floor(cents(capital)/cents(cost));
  const batches=sales===0?0:slots?Math.ceil(sales/slots):null;
  return {sales,slots,batches,daysPerBatch:batches?Math.floor(days*10/batches)/10:null};
}
