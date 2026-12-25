import type {Inquiry} from "./types";
export const channels=["facebook","instagram","marketplace","offerup","group","referral","google"] as const;
const key="dd-inquiry-channel";
export function channel(raw:string|null){
  const source=raw?.toLowerCase().replace(/^facebook-page$/,"facebook").replace(/^facebook-marketplace$/,"marketplace");
  return channels.find(c=>c===source);
}
// Only store a known channel within this browser tab, never arbitrary URL values.
export function currentChannel(){
  const url=new URLSearchParams(window.location.search);
  const latest=channel(url.get("utm_source"));
  try{
    if(latest)sessionStorage.setItem(key,latest);
    else if(url.has("utm_source"))sessionStorage.removeItem(key);
    return latest||channel(sessionStorage.getItem(key));
  }catch{return latest;}
}
export function sourceLabel(){
  const value=currentChannel();
  return value?"[source:"+value+"]":"";
}
export function channelCounts(rows:Inquiry[]){
  return rows.reduce((counts,i)=>{
    const name=channel(i.message?.match(/\[source:([a-z]+)\]/)?.[1]??null)??"unattributed";
    const totals=counts.get(name)??{buyer:0,seller:0};
    totals[i.kind==="sell"?"seller":"buyer"]++;
    counts.set(name,totals);
    return counts;
  },new Map<string,{buyer:number;seller:number}>());
}
