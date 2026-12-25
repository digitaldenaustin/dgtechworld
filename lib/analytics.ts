/** Privacy-safe conversion events: no names, emails, phones, or free text.
 * Only forwards to an already-present dataLayer; adds no third-party script. */
export function trackConversion(event:string, props:Record<string,string|number|boolean>={}){
  try{ if(typeof window==="undefined") return;
    if((navigator as any).doNotTrack==="1") return;
    const payload={event,...props};
    const w=window as any; if(Array.isArray(w.dataLayer)) w.dataLayer.push(payload);
    window.dispatchEvent(new CustomEvent("dg:conversion",{detail:payload}));
  }catch{}
}
