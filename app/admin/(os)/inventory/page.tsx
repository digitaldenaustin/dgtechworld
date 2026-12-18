"use client";
import { useMemo, useState } from "react";
import { useAdminData, uid, syncProduct, syncSale } from "@/lib/store";
import { CATEGORIES, STATUSES, type Product } from "@/lib/types";
import { formatPrice, slugify } from "@/lib/format";
import { money, agingBucket, ebayProfit, maxBuy, localProfit } from "@/lib/calc";
import { generateListing, PLATFORMS } from "@/lib/listing";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";

const PRESETS: Record<string,Partial<Product>> = {
  Phones:{condition:"Good",carrierLock:"Factory unlocked — No SIM Restrictions",included:["Phone only"]},
  Gaming:{condition:"Good",included:["Console","Controller","HDMI cable","Power cable"]},
  Laptops:{condition:"Good",included:["Laptop","Charger"]},
  Cameras:{condition:"Good",included:["Camera body","Battery"]},
};
const blank = (): Product => ({ id:uid(), slug:"", title:"", shortTitle:"", category:"Phones",
  brand:"", condition:"Good", status:"testing", isPublished:false, summary:"",
  highlights:[], included:[], notes:["Cash only","Local pickup in North Austin"],
  images:[], price:null, purchaseCost:null,
  listingDate:new Date().toISOString().slice(0,10),
  createdAt:new Date().toISOString() });

export default function InventoryAdmin() {
  const { data, update, ready, source } = useAdminData();
  const [form,setForm]=useState<Product>(blank());
  const [editing,setEditing]=useState<string|null>(null);
  const [search,setSearch]=useState(""); const [cat,setCat]=useState("");
  const [status,setStatus]=useState(""); const [sort,setSort]=useState("new");
  const [view,setView]=useState<"cards"|"table">("cards");
  const [platform,setPlatform]=useState(PLATFORMS[0]);
  const [listing,setListing]=useState(""); const [msg,setMsg]=useState("");
  const [calc,setCalc]=useState({sale:750,cost:670,ship:25,target:100,expenses:15});
  const list = useMemo(()=>{ let l=data.products.filter(p=>
    (!cat||p.category===cat)&&(!status||p.status===status)&&
    (!search||`${p.title} ${p.brand} ${p.category} ${p.slug}`.toLowerCase().includes(search.toLowerCase())));
    if(sort==="price-asc")l=[...l].sort((a,b)=>(a.price??1e9)-(b.price??1e9));
    if(sort==="price-desc")l=[...l].sort((a,b)=>(b.price??-1)-(a.price??-1));
    if(sort==="aging")l=[...l].sort((a,b)=>(agingBucket(b.listingDate,b.createdAt).days??0)-(agingBucket(a.listingDate,a.createdAt).days??0));
    return l; },[data,search,cat,status,sort]);
  if (!ready) return <p className="font-bold">Loading inventory…</p>;
  const set=(k:keyof Product,v:unknown)=>setForm(f=>({...f,[k]:v}));
  const num=(v:string)=>v===""?null:Number(v);

  async function save(e:React.FormEvent){ e.preventDefault(); setMsg("");
    const p={...form, slug:form.slug||slugify(form.title),
      shortTitle:form.shortTitle||form.title};
    if(!p.title){setMsg("Title is required.");return;}
    const dupSlug=data.products.find(x=>x.slug===p.slug&&x.id!==p.id);
    if(dupSlug){setMsg(`Duplicate slug “${p.slug}” already used by ${dupSlug.title}. Change the title/slug.`);return;}
    if(p.serialImeiPrivate){
      const dup=data.products.find(x=>x.serialImeiPrivate===p.serialImeiPrivate&&x.id!==p.id);
      if(dup && !confirm(`Warning: serial/IMEI already on “${dup.title}”. Save anyway?`))return;
    }
    const products=editing?data.products.map(x=>x.id===p.id?p:x):[p,...data.products];
    let purchases=data.purchases;
    if(!editing&&p.purchaseCost!=null) purchases=[{id:uid(),productId:p.id,
      productTitle:p.title,date:p.purchaseDate||new Date().toISOString().slice(0,10),
      cost:p.purchaseCost,source:p.purchaseSource,isTestData:p.isTestData},...purchases];
    update({...data,products,purchases});
    const err=await syncProduct(p);
    setMsg(err?`Saved locally; Supabase sync failed: ${err}`
      :`Saved “${p.title}”${source==="supabase"?" to Supabase":" locally (dev mode)"}.`);
    setForm(blank()); setEditing(null);
  }
  async function togglePublish(p:Product){
    const next={...p,isPublished:!p.isPublished,
      status:!p.isPublished&&p.status==="testing"?"available" as const:p.status};
    update({...data,products:data.products.map(x=>x.id===p.id?next:x)});
    const err=await syncProduct(next);
    setMsg(err?`Supabase sync failed: ${err}`
      :next.isPublished?`“${p.shortTitle}” prepared/published to storefront catalog.`
      :`“${p.shortTitle}” unpublished — removed from storefront catalog.`);
  }
  async function markSold(p:Product){
    const priceStr=prompt(`Sale price for ${p.title}?`,String(p.price??""));
    if(priceStr==null)return;
    const salePrice=Number(priceStr); if(!salePrice){setMsg("Enter a valid sale price.");return;}
    const platformStr=prompt("Platform (local/Facebook/OfferUp/eBay)?","local")||"local";
    const costBasis=(p.purchaseCost??0)+(p.repairCost??0)+(p.transportCost??0)+(p.advertisingCost??0);
    const sale={id:uid(),productId:p.id,productTitle:p.title,
      saleDate:new Date().toISOString().slice(0,10),platform:platformStr,salePrice,
      fees:0,shippingCost:0,packagingCost:0,otherExpenses:0,costBasis,isTestData:p.isTestData};
    const sold={...p,status:"sold" as const,isPublished:false,
      soldDate:sale.saleDate};
    update({...data,sales:[sale,...data.sales],
      products:data.products.map(x=>x.id===p.id?sold:x)});
    const err=await syncSale(sale,sold);
    setMsg(err?`Sale recorded locally; Supabase sync failed: ${err}`
      :`Sold “${p.shortTitle}” for ${money(salePrice)}. Net profit ${money(salePrice-costBasis)}. Availability updated.`);
  }
  async function onPhotos(files:FileList|null){
    if(!files)return;
    const urls:string[]=[];
    for(const file of Array.from(files)){
      if(supabaseConfigured()){
        const sb=createClient();
        if(sb){ const path=`${form.slug||slugify(form.title||"product")}/${Date.now()}-${file.name}`;
          const {error}=await sb.storage.from("product-images").upload(path,file);
          if(!error){urls.push(sb.storage.from("product-images").getPublicUrl(path).data.publicUrl);continue;}
          setMsg(`Photo upload failed: ${error.message}`); }
      }
      urls.push(await new Promise<string>(res=>{const r=new FileReader();
        r.onload=()=>res(String(r.result));r.readAsDataURL(file);}));
    }
    set("images",[...form.images,...urls]);
  }
  const ebay=ebayProfit(calc.sale,calc.cost,calc.ship);
  return (<div className="grid gap-6">
    <div><h1 className="text-3xl font-black">Inventory</h1>
      <p className="text-sm font-bold text-slate-500">{source==="supabase"
        ?"Supabase connected — changes sync to the products table."
        :"Local dev mode — data in this browser only, seed/test items labeled."}</p></div>
    {msg&&<p className="rounded-xl bg-blue-50 p-3 font-bold text-blue-800 dark:bg-slate-800 dark:text-blue-200">{msg}</p>}

    <form onSubmit={save} className="card grid gap-3 p-5 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-xl font-black">{editing?"Edit product":"Quick-add product"}</h2>
      <div className="flex flex-wrap gap-2">{Object.keys(PRESETS).map(c=>(
        <button type="button" key={c} className="btn-ghost"
          onClick={()=>setForm(f=>({...f,category:c,...PRESETS[c]}))}>{c} preset</button>))}</div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="grid gap-1 sm:col-span-2"><span className="label">Title *</span>
          <input required className="input" value={form.title}
            onChange={e=>set("title",e.target.value)} placeholder="Apple iPhone 15 Pro Max 256GB — Factory Unlocked"/></label>
        <label className="grid gap-1"><span className="label">Category</span>
          <select className="input" value={form.category} onChange={e=>set("category",e.target.value)}>
            {CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label>
        <label className="grid gap-1"><span className="label">Brand</span>
          <input className="input" value={form.brand} onChange={e=>set("brand",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Storage</span>
          <input className="input" value={form.storage??""} onChange={e=>set("storage",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Condition</span>
          <select className="input" value={form.condition} onChange={e=>set("condition",e.target.value)}>
            {["Excellent","Good","Fair","Defective / parts"].map(c=><option key={c}>{c}</option>)}</select></label>
        <label className="grid gap-1"><span className="label">Status</span>
          <select className="input" value={form.status} onChange={e=>set("status",e.target.value)}>
            {STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
        <label className="grid gap-1"><span className="label">Purchase cost $ (private)</span>
          <input type="number" min="0" className="input" value={form.purchaseCost??""}
            onChange={e=>set("purchaseCost",num(e.target.value))}/></label>
        <label className="grid gap-1"><span className="label">List price $</span>
          <input type="number" min="0" className="input" value={form.price??""}
            onChange={e=>set("price",num(e.target.value))}/></label>
        <label className="grid gap-1"><span className="label">Minimum price $ (private)</span>
          <input type="number" min="0" className="input" value={form.minimumPrice??""}
            onChange={e=>set("minimumPrice",num(e.target.value))}/></label>
        <label className="grid gap-1"><span className="label">Battery health</span>
          <input className="input" value={form.batteryHealth??""} placeholder="89%"
            onChange={e=>set("batteryHealth",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Carrier lock</span>
          <input className="input" value={form.carrierLock??""}
            onChange={e=>set("carrierLock",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Serial / IMEI (private)</span>
          <input className="input" value={form.serialImeiPrivate??""}
            onChange={e=>set("serialImeiPrivate",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Purchase date</span>
          <input type="date" className="input" value={form.purchaseDate??""}
            onChange={e=>set("purchaseDate",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Listing date</span>
          <input type="date" className="input" value={form.listingDate??""}
            onChange={e=>set("listingDate",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Photos (phone upload)</span>
          <input type="file" accept="image/*" multiple className="input"
            onChange={e=>onPhotos(e.target.files)}/></label>
      </div>
      {form.images.length>0&&<div className="flex gap-2 overflow-x-auto">
        {form.images.map((src,i)=>(<img key={i} src={src} alt="" className="h-20 w-20 rounded-xl object-cover"/>))}</div>}
      <label className="grid gap-1"><span className="label">Summary (public)</span>
        <textarea rows={2} className="input" value={form.summary}
          onChange={e=>set("summary",e.target.value)}/></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1"><span className="label">Included (comma separated)</span>
          <input className="input" value={form.included.join(", ")}
            onChange={e=>set("included",e.target.value.split(",").map(s=>s.trim()).filter(Boolean))}/></label>
        <label className="grid gap-1"><span className="label">Defects (public, honest)</span>
          <input className="input" value={form.defects??""}
            onChange={e=>set("defects",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Testing notes</span>
          <input className="input" value={form.testingNotes??""}
            onChange={e=>set("testingNotes",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Private notes</span>
          <input className="input" value={form.privateNotes??""}
            onChange={e=>set("privateNotes",e.target.value)}/></label>
      </div>
      <label className="flex items-center gap-2 font-bold">
        <input type="checkbox" checked={form.isPublished}
          onChange={e=>set("isPublished",e.target.checked)}/>
        Publish to storefront (available/pending only)</label>
      {form.price!=null&&form.purchaseCost!=null&&
        <p className="font-bold">Expected local profit: {money(localProfit(form.price,form.purchaseCost))}
          {" "}({form.price?Math.round(localProfit(form.price,form.purchaseCost)/form.price*100):0}% margin)</p>}
      <div className="flex gap-2">
        <button className="btn">{editing?"Save changes":"Add product"}</button>
        {editing&&<button type="button" className="btn-ghost"
          onClick={()=>{setForm(blank());setEditing(null);}}>Cancel edit</button>}
      </div>
    </form>

    <div className="card grid gap-3 p-4 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-[1fr_auto_auto_auto_auto]">
      <input className="input" placeholder="Search inventory…" value={search}
        onChange={e=>setSearch(e.target.value)}/>
      <select className="input" value={cat} onChange={e=>setCat(e.target.value)}>
        <option value="">All categories</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
      <select className="input" value={status} onChange={e=>setStatus(e.target.value)}>
        <option value="">All statuses</option>{STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select>
      <select className="input" value={sort} onChange={e=>setSort(e.target.value)}>
        <option value="new">Newest</option><option value="price-asc">Price ↑</option>
        <option value="price-desc">Price ↓</option><option value="aging">Oldest listing</option></select>
      <div className="flex gap-1">
        {(["cards","table"] as const).map(v=>(
          <button key={v} onClick={()=>setView(v)}
            className={view===v?"btn":"btn-ghost"}>{v}</button>))}
      </div>
    </div>

    {view==="cards"?(
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map(p=>{const a=agingBucket(p.listingDate,p.createdAt);return (
        <div key={p.id} className="card grid gap-2 p-4 dark:border-slate-800 dark:bg-slate-900">
          {p.images[0]&&<img src={p.images[0]} alt={p.title} className="h-40 w-full rounded-2xl object-cover"/>}
          <div className="flex flex-wrap gap-1 text-xs font-black uppercase">
            <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800">{p.status}</span>
            <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800">{p.isPublished?"Published":"Unpublished"}</span>
            {p.isTestData&&<span className="rounded-full bg-amber-100 px-2 py-1 text-amber-800">Test/seed</span>}
            {(a.days??0)>=7&&<span className="rounded-full bg-red-100 px-2 py-1 text-red-700">{a.label}</span>}
          </div>
          <b>{p.title}</b>
          <div className="text-sm text-slate-500">{p.category} · {p.condition} · {a.label}: {a.action}</div>
          <div className="font-black">{formatPrice(p.price)}
            {p.purchaseCost!=null&&p.price!=null&&
              <span className="ml-2 text-sm text-emerald-600">profit {money(p.price-p.purchaseCost)}</span>}</div>
          <div className="flex flex-wrap gap-1">
            <button className="btn-ghost" onClick={()=>{setForm(p);setEditing(p.id);window.scrollTo({top:0,behavior:"smooth"});}}>Edit</button>
            <button className="btn-ghost" onClick={()=>togglePublish(p)}>{p.isPublished?"Unpublish":"Publish"}</button>
            <button className="btn-ghost" onClick={()=>{setListing(generateListing(p,platform));}}>Listing</button>
            {p.status!=="sold"&&<button className="btn" onClick={()=>markSold(p)}>Mark sold</button>}
          </div>
        </div>);})}
      </div>):(
      <div className="card overflow-x-auto dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead><tr className="border-b dark:border-slate-800">
            {["Product","Status","Price","Cost","Profit","Aging","Actions"].map(h=>
              <th key={h} className="p-3">{h}</th>)}</tr></thead>
          <tbody>{list.map(p=>{const a=agingBucket(p.listingDate,p.createdAt);return (
            <tr key={p.id} className="border-b dark:border-slate-800">
              <td className="p-3"><b>{p.shortTitle}</b>{p.isTestData?" (test)":""}</td>
              <td className="p-3">{p.status}{p.isPublished?" · published":""}</td>
              <td className="p-3">{formatPrice(p.price)}</td>
              <td className="p-3">{p.purchaseCost==null?"—":money(p.purchaseCost)}</td>
              <td className="p-3">{p.price!=null&&p.purchaseCost!=null?money(p.price-p.purchaseCost):"—"}</td>
              <td className="p-3">{a.label}</td>
              <td className="p-3"><div className="flex gap-1">
                <button className="btn-ghost" onClick={()=>{setForm(p);setEditing(p.id);}}>Edit</button>
                {p.status!=="sold"&&<button className="btn" onClick={()=>markSold(p)}>Sold</button>}
              </div></td></tr>);})}</tbody>
        </table>
      </div>)}

    <div className="grid gap-4 lg:grid-cols-2">
      <div className="card grid gap-3 p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-black">Listing generator</h2>
        <select className="input" value={platform} onChange={e=>setPlatform(e.target.value)}>
          {PLATFORMS.map(p=><option key={p}>{p}</option>)}</select>
        <p className="text-sm text-slate-500">Pick “Listing” on a product, then copy. Duplicate check:
          one draft per product+platform in the database (unique constraint).</p>
        <textarea rows={10} className="input" value={listing} readOnly
          placeholder="Generated listing appears here…"/>
        <button className="btn justify-center" disabled={!listing}
          onClick={async()=>{await navigator.clipboard.writeText(listing);setMsg("Listing copied to clipboard.");}}>
          Copy listing</button>
      </div>
      <div className="card grid gap-3 p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-black">Profit calculator</h2>
        <div className="grid grid-cols-2 gap-3">
          {([["sale","Sale price $"],["cost","Purchase cost $"],["ship","Shipping $"],
             ["target","Target profit $"],["expenses","Other expenses $"]] as const).map(([k,label])=>(
            <label key={k} className="grid gap-1"><span className="label">{label}</span>
              <input type="number" className="input" value={calc[k]}
                onChange={e=>setCalc({...calc,[k]:Number(e.target.value)})}/></label>))}
        </div>
        <ul className="grid gap-1 font-bold">
          <li>Local profit: {money(localProfit(calc.sale,calc.cost,calc.expenses))}</li>
          <li>eBay est. profit (13.6% + $0.40, 8.25% tax basis): {money(ebay.profit)}
            {" "}(fee {money(ebay.fee)}, payout {money(ebay.payout)})</li>
          <li>Max buy @ target profit: {money(maxBuy(calc.sale,calc.target,calc.expenses))}</li>
        </ul>
      </div>
    </div>
  </div>);
}
