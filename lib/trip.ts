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
