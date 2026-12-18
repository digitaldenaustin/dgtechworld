"use client";
import { useMemo, useState } from "react";
import { useAdminData, uid, syncProduct, syncSale, syncPurchase } from "@/lib/store";
import { CATEGORIES, STATUSES, type Product } from "@/lib/types";
import { formatPrice, slugify } from "@/lib/format";
import { money, agingBucket, ebayProfit, maxBuy, localProfit } from "@/lib/calc";
import { generateListing, generateDescription, PLATFORMS } from "@/lib/listing";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import { findDuplicates } from "@/lib/duplicates";
import { downloadCsv } from "@/lib/csv";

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
    const dupWarnings=findDuplicates(p,data.products);
    const hardDup=dupWarnings.some(w=>w.startsWith("Slug")||w.startsWith("Serial"));
    if(dupWarnings.length && !confirm(`Duplicate warning:\n${dupWarnings.join("\n")}\n\nSave anyway?`))return;
    if(hardDup) setMsg("Saved with duplicate warning — slug/serial uniqueness is also enforced in the database.");
    const products=editing?data.products.map(x=>x.id===p.id?p:x):[p,...data.products];
    let purchases=data.purchases;
    if(!editing&&p.purchaseCost!=null) purchases=[{id:uid(),productId:p.id,
      productTitle:p.title,date:p.purchaseDate||new Date().toISOString().slice(0,10),
      cost:p.purchaseCost,source:p.purchaseSource,isTestData:p.isTestData},...purchases];
    update({...data,products,purchases});
    const res=await syncProduct(p);
    if(res.id && res.id!==p.id){
      const adopted={...p,id:res.id};
      update({...data,
        products:products.map(x=>x.id===p.id?adopted:x),
        purchases:purchases.map(x=>x.productId===p.id?{...x,productId:res.id}:x)});
    }
    let purchaseErr:string|null=null;
    if(!editing&&p.purchaseCost!=null){
      const pr=await syncPurchase({id:uid(),productId:res.id||p.id,
        productTitle:p.title,date:p.purchaseDate||new Date().toISOString().slice(0,10),
        cost:p.purchaseCost,source:p.purchaseSource,supplier:p.supplier,
        isTestData:p.isTestData});
      purchaseErr=pr.error;
    }
    const err=res.error||purchaseErr;
    setMsg(err?`Saved locally; Supabase sync failed: ${err}`
      :`Saved “${p.title}”${source==="supabase"?" to Supabase":" locally (dev mode)"}.`);
    setForm(blank()); setEditing(null);
  }
  async function togglePublish(p:Product){
    if(p.isTestData&&!p.isPublished){
      setMsg("TEST records can never be published to the storefront.");return;}
    const next={...p,isPublished:!p.isPublished,
      status:!p.isPublished&&p.status==="testing"?"available" as const:p.status};
    update({...data,products:data.products.map(x=>x.id===p.id?next:x)});
    const res=await syncProduct(next);
    setMsg(res.error?`Supabase sync failed: ${res.error}`
      :next.isPublished?`“${p.shortTitle}” prepared/published to storefront catalog.`
      :`“${p.shortTitle}” unpublished — removed from storefront catalog.`);
  }
  async function markSold(p:Product){
    const priceStr=prompt(`Sale price for ${p.title}?`,String(p.price??""));
    if(priceStr==null)return;
    const salePrice=Number(priceStr); if(!salePrice){setMsg("Enter a valid sale price.");return;}
    const platformStr=prompt("Platform (local/Facebook/OfferUp/eBay)?","local")||"local";
    const costBasis=(p.purchaseCost??0)+(p.repairCost??0)+(p.accessoriesCost??0)+(p.transportCost??0)+(p.advertisingCost??0);
    const sale={id:uid(),productId:p.id,productTitle:p.title,
      saleDate:new Date().toISOString().slice(0,10),platform:platformStr,salePrice,
      fees:0,shippingCost:0,packagingCost:0,otherExpenses:0,costBasis,isTestData:p.isTestData};
    const sold={...p,status:"sold" as const,isPublished:false,
      soldDate:sale.saleDate};
    update({...data,sales:[sale,...data.sales],
      products:data.products.map(x=>x.id===p.id?sold:x)});
    const res=await syncSale(sale,sold);
    setMsg(res.error?`Sale recorded locally; Supabase sync failed: ${res.error}`
      :`Sold “${p.shortTitle}” for ${money(salePrice)}. Net profit ${money(salePrice-costBasis)}. Availability updated.`);
  }
  async function onPhotos(files:FileList|null){
    if(!files)return;
    const urls:string[]=[];
    const paths:string[]=[];
    for(const file of Array.from(files)){
      if(supabaseConfigured()){
        const sb=createClient();
        if(sb){ const path=`${form.slug||slugify(form.title||"product")}/${Date.now()}-${file.name}`;
          const {error}=await sb.storage.from("product-images").upload(path,file);
          if(!error){
            // Private bucket: keep the storage PATH as the record; preview
            // via a short-lived signed URL (drafts stay non-public).
            paths.push(path);
            const {data:signed}=await sb.storage.from("product-images")
              .createSignedUrl(path,3600);
            urls.push(signed?.signedUrl??path);continue;}
          setMsg(`Photo upload failed: ${error.message}`); }
      }
      const local=await new Promise<string>(res=>{const r=new FileReader();
        r.onload=()=>res(String(r.result));r.readAsDataURL(file);});
      urls.push(local); paths.push(local);
    }
    setForm(f=>({...f,images:[...f.images,...urls],
      imagePaths:[...(f.imagePaths??f.images),...paths]}));
  }
  const ebay=ebayProfit(calc.sale,calc.cost,calc.ship);
  return (<div className="grid gap-6">
    <div><h1 className="text-3xl font-black">Inventory</h1>
      <p className="text-sm font-bold text-slate-500">{source==="supabase"
        ?"Supabase connected — changes sync to the products table."
        :"Local dev mode — data in this browser only, seed/test items labeled."}</p></div>
    <div><button className="btn-ghost" onClick={()=>downloadCsv("inventory.csv",
      data.products.map(p=>({title:p.title,slug:p.slug,status:p.status,published:p.isPublished,
        price:p.price??"",cost:p.purchaseCost??"",listing_date:p.listingDate??""})))}>Export inventory CSV</button></div>
    {msg&&<p className="rounded-xl bg-blue-50 p-3 font-bold text-blue-800 dark:bg-slate-800 dark:text-blue-200">{msg}</p>}

    <form id="quick-add" onSubmit={save} className="card grid gap-3 p-5 scroll-mt-24 dark:border-slate-800 dark:bg-slate-900">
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
        <label className="grid gap-1"><span className="label">Model</span>
          <input className="input" value={form.model??""} onChange={e=>set("model",e.target.value)}
            placeholder="iPhone 15 Pro Max / PS5 Slim Disc"/></label>
        <label className="grid gap-1"><span className="label">Storage / capacity</span>
          <input className="input" value={form.storage??""} onChange={e=>set("storage",e.target.value)}
            placeholder="256GB / 1TB"/></label>
        <label className="grid gap-1"><span className="label">Color</span>
          <input className="input" value={form.color??""} onChange={e=>set("color",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Condition</span>
          <select className="input" value={form.condition} onChange={e=>set("condition",e.target.value)}>
            {["Excellent","Good","Fair","Defective / parts"].map(c=><option key={c}>{c}</option>)}</select></label>
        <label className="grid gap-1"><span className="label">Status</span>
          <select className="input" value={form.status} onChange={e=>set("status",e.target.value)}>
            {STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
        <label className="grid gap-1"><span className="label">Purchase cost $ (private)</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="input" value={form.purchaseCost??""}
            onChange={e=>set("purchaseCost",num(e.target.value))}/></label>
        <label className="grid gap-1"><span className="label">List price $</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="input" value={form.price??""}
            onChange={e=>set("price",num(e.target.value))}/></label>
        <label className="grid gap-1"><span className="label">Minimum price $ (private)</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="input" value={form.minimumPrice??""}
            onChange={e=>set("minimumPrice",num(e.target.value))}/></label>
        <label className="grid gap-1"><span className="label">Compare-at price $ (optional)</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="input" value={form.compareAtPrice??""}
            onChange={e=>set("compareAtPrice",num(e.target.value))}/></label>
        <label className="grid gap-1"><span className="label">Expected sale price $ (private)</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="input" value={form.expectedPrice??""}
            onChange={e=>set("expectedPrice",num(e.target.value))}/></label>
        <label className="grid gap-1"><span className="label">Purchase source (private)</span>
          <input className="input" value={form.purchaseSource??""}
            onChange={e=>set("purchaseSource",e.target.value)} placeholder="Facebook Marketplace, walk-in…"/></label>
        <label className="grid gap-1"><span className="label">Supplier (private)</span>
          <input className="input" value={form.supplier??""}
            onChange={e=>set("supplier",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Repair cost $ (private)</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="input" value={form.repairCost??""}
            onChange={e=>set("repairCost",num(e.target.value)??0)}/></label>
        <label className="grid gap-1"><span className="label">Accessories cost $ (private)</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="input" value={form.accessoriesCost??""}
            onChange={e=>set("accessoriesCost",num(e.target.value)??0)}/></label>
        <label className="grid gap-1"><span className="label">Transport cost $ (private)</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="input" value={form.transportCost??""}
            onChange={e=>set("transportCost",num(e.target.value)??0)}/></label>
        <label className="grid gap-1"><span className="label">Advertising cost $ (private)</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="input" value={form.advertisingCost??""}
            onChange={e=>set("advertisingCost",num(e.target.value)??0)}/></label>
        <label className="grid gap-1"><span className="label">Battery health</span>
          <input className="input" value={form.batteryHealth??""} placeholder="89%"
            onChange={e=>set("batteryHealth",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Carrier lock</span>
          <input className="input" value={form.carrierLock??""}
            onChange={e=>set("carrierLock",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Activation lock (iCloud/FRP)</span>
          <input className="input" value={form.activationLock??""} placeholder="Off / removed"
            onChange={e=>set("activationLock",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Accessories</span>
          <input className="input" value={form.accessories??""}
            onChange={e=>set("accessories",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Stock quantity</span>
          <input type="number" min="0" inputMode="numeric" className="input" value={form.stock??1}
            onChange={e=>set("stock",Number(e.target.value)||0)}/></label>
        <label className="grid gap-1"><span className="label">Serial / IMEI (private)</span>
          <input className="input" value={form.serialImeiPrivate??""}
            onChange={e=>set("serialImeiPrivate",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Purchase date</span>
          <input type="date" className="input" value={form.purchaseDate??""}
            onChange={e=>set("purchaseDate",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Listing date</span>
          <input type="date" className="input" value={form.listingDate??""}
            onChange={e=>set("listingDate",e.target.value)}/></label>
        <label className="grid gap-1"><span className="label">Photos (tap to add from phone — multiple OK)</span>
          <input type="file" accept="image/*" multiple className="input"
            onChange={e=>onPhotos(e.target.files)}/>
          <span className="text-xs text-slate-500">First photo is the cover. Uploads go to private Supabase Storage; only published products' photos get signed public links.</span></label>
      </div>
      {form.images.length>0&&<div className="flex gap-2 overflow-x-auto pb-1">
        {form.images.map((src,i)=>(
          <span key={i} className="relative shrink-0">
            <img src={src} alt="" className="h-20 w-20 rounded-xl object-cover"/>
            {i===0&&<span className="absolute left-1 top-1 rounded bg-black/70 px-1 text-[10px] font-black text-white">COVER</span>}
            <button type="button" aria-label="Remove photo"
              className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-red-600 text-xs font-black text-white"
              onClick={()=>setForm(f=>({...f,
                images:f.images.filter((_,j)=>j!==i),
                imagePaths:(f.imagePaths??f.images).filter((_,j)=>j!==i)}))}>×</button>
          </span>))}</div>}
      <label className="grid gap-1"><span className="label">Summary (public)</span>
        <textarea rows={2} className="input" value={form.summary}
          onChange={e=>set("summary",e.target.value)}/></label>
      <div className="grid gap-1">
        <span className="label">Description (public, auto-generatable)</span>
        <textarea rows={3} className="input" value={form.description??""}
          onChange={e=>set("description",e.target.value)}
          placeholder="Tap “Generate description” to build this from the fields above, then edit."/>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost"
            onClick={()=>{const d=generateDescription(form);
              setForm(f=>({...f,description:d,summary:f.summary||d}));}}>
            Generate description</button>
          <button type="button" className="btn-ghost"
            onClick={()=>setListing(generateListing(
              {...form,slug:form.slug||slugify(form.title)},platform))}>
            Preview marketplace listing</button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1"><span className="label">Specifications (one per line, Key: Value)</span>
          <textarea rows={3} className="input"
            value={Object.entries(form.specs??{}).map(([k,v])=>`${k}: ${v}`).join("\n")}
            placeholder={"Display: 6.7-inch OLED\nChip: A17 Pro\nCamera: 48MP"}
            onChange={e=>set("specs",Object.fromEntries(
              e.target.value.split("\n").map(l=>l.split(":"))
                .filter(a=>a.length>=2&&a[0].trim())
                .map(a=>[a[0].trim(),a.slice(1).join(":").trim()])) )}/></label>
        <label className="grid gap-1"><span className="label">Highlights (comma separated)</span>
          <textarea rows={3} className="input" value={form.highlights.join(", ")}
            onChange={e=>set("highlights",e.target.value.split(",").map(x=>x.trim()).filter(Boolean))}/></label>
      </div>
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
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <label className="flex items-center gap-2 font-bold">
          <input type="checkbox" checked={form.isPublished}
            onChange={e=>set("isPublished",e.target.checked)}/>
          Publish to storefront (available/pending only)</label>
        <label className="flex items-center gap-2 font-bold">
          <input type="checkbox" checked={form.boxIncluded??false}
            onChange={e=>set("boxIncluded",e.target.checked)}/>
          Original box included</label>
        <label className="flex items-center gap-2 font-bold">
          <input type="checkbox" checked={form.featured??false}
            onChange={e=>set("featured",e.target.checked)}/>
          Featured</label>
      </div>
      {findDuplicates({...form,slug:form.slug||slugify(form.title)},data.products).map(w=>(
        <p key={w} className="rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-800">⚠ {w}</p>))}
      {form.price!=null&&form.purchaseCost!=null&&
        <p className="font-bold">Expected local profit: {money(form.price-form.purchaseCost-(form.repairCost??0)-(form.accessoriesCost??0)-(form.transportCost??0)-(form.advertisingCost??0))}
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
            {(!p.costVerified||!p.availabilityVerified)&&<span className="rounded-full bg-amber-100 px-2 py-1 text-amber-800">Unverified{p.source?` · ${p.source}`:""}</span>}
            {(a.days??0)>=7&&<span className="rounded-full bg-red-100 px-2 py-1 text-red-700">{a.label}</span>}
          </div>
          <b>{p.title}</b>
          <div className="text-sm text-slate-500">{p.category} · {p.condition} · {a.label}: {a.action}</div>
          <div className="font-black">{formatPrice(p.price)}
            {p.purchaseCost!=null&&p.price!=null&&
              <span className="ml-2 text-sm text-emerald-600">profit {money(p.price-p.purchaseCost)}</span>}</div>
          <label className="grid gap-1"><span className="label">Status (tap to update)</span>
            <select className="input" value={p.status} onChange={async e=>{
              const next={...p,status:e.target.value as Product["status"],
                isPublished:e.target.value==="sold"?false:p.isPublished};
              update({...data,products:data.products.map(x=>x.id===p.id?next:x)});
              const res=await syncProduct(next);
              setMsg(res.error?`Status saved locally; sync failed: ${res.error}`:`“${p.shortTitle}” → ${next.status}.`);}}>
              {STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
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
      <div id="listing-generator" className="card grid gap-3 p-5 scroll-mt-24 dark:border-slate-800 dark:bg-slate-900">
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
