/* Premium gallery pure helpers (unit-tested). Signed URLs are used as-is:
   the original signed URL is the high-res source; no optimizer/cache. */
export const clampIndex=(i:number,n:number)=>n<=0?0:Math.min(n-1,Math.max(0,i));
export const nextIndex=(i:number,n:number)=>n<=0?0:(i+1)%n;
export const prevIndex=(i:number,n:number)=>n<=0?0:(i-1+n)%n;
export const clampZoom=(z:number)=>Math.min(4,Math.max(1,z));
export function moveItem<T>(arr:T[],from:number,to:number):T[]{
  if(from<0||from>=arr.length||to<0||to>=arr.length||from===to) return arr;
  const next=[...arr]; const [item]=next.splice(from,1); next.splice(to,0,item);
  return next;
}
export const makeCover=<T,>(arr:T[],i:number)=>moveItem(arr,i,0);
/** Swipe decision: horizontal drag beyond threshold, mostly horizontal. */
export function swipeDirection(dx:number,dy:number,threshold=48):"next"|"prev"|null{
  if(Math.abs(dx)<threshold||Math.abs(dx)<Math.abs(dy)*1.5) return null;
  return dx<0?"next":"prev";
}
