"use client";
import {austinDate} from "@/lib/operations";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Pencil, HandCoins, Globe, FileText, X, ImagePlus, Download, LayoutGrid, List, Package } from "lucide-react";
import { useAdminData, uid, syncProduct, syncVisibility, publishBlockers, syncSale, syncPurchase } from "@/lib/store";
import { CATEGORIES, STATUSES, type Product } from "@/lib/types";
import { formatPrice, slugify, statusLabel, sourceLabel } from "@/lib/format";
import { money, productAging, ebayProfit, maxBuy, localProfit, dealAnalysis } from "@/lib/calc";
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
  brand:"", condition:"Good", status:"testing", isPublished:false, availabilityVerified:false, summary:"",
  highlights:[], included:[], notes:["Cash only","Austin-area pickup — exact location shared once a pickup is arranged"],
  images:[], price:null, purchaseCost:null,
  listingDate:austinDate(),
  createdAt:new Date().toISOString() });

export default function InventoryAdmin() {
  const { data, update, ready, source } = useAdminData();
  const [form,setForm]=useState<Product>(blank());
  const [editing,setEditing]=useState<string|null>(null);
  const [search,setSearch]=useState(""); const [cat,setCat]=useState("");
  const [status,setStatus]=useState(""); const [sort,setSort]=useState("new");
  const [view,setView]=useState<"cards"|"table">("cards");
  const [platform,setPlatform]=useState(PLATFORMS[0]);
  const [saving,setSaving]=useState(false);
  const [uploading,setUploading]=useState(false);
  const [listing,setListing]=useState(""); const [msg,setMsg]=useState(""); const [publishedSlug,setPublishedSlug]=useState("");
  const [calc,setCalc]=useState({sale:750,cost:670,ship:25,target:100,expenses:15,repairs:0,accessories:0,transport:0,advertising:0,fees:0});
  const [showForm,setShowForm]=useState(false);
  const [showListing,setShowListing]=useState(false);
  // Deep links: #quick-add opens the add sheet, #listing-generator the listing sheet,
  // ?status=pending_verification pre-filters (dashboard alert).
  useEffect(()=>{ const open=()=>{ if(location.hash==="#quick-add")setShowForm(true);
      if(location.hash==="#listing-generator")setShowListing(true); };
    open(); addEventListener("hashchange",open);
    const q=new URLSearchParams(location.search).get("status"); if(q)setStatus(q);
    return ()=>removeEventListener("hashchange",open); },[]);
  const openAdd=()=>{ setPublishedSlug(""); setForm(blank()); setEditing(null); setShowForm(true); };
  const openEdit=(prod:Product)=>{ setForm(prod); setEditing(prod.id); setShowForm(true); };
  const openListing=(prod?:Product)=>{ if(prod)setListing(generateListing(prod,platform));
    setShowListing(true); };
  const list = useMemo(()=>{ let l=data.products.filter(p=>
    (!cat||p.category===cat)&&(!status||p.status===status)&&
    (!search||`${p.title} ${p.brand} ${p.category} ${p.slug}`.toLowerCase().includes(search.toLowerCase())));
    if(sort==="price-asc")l=[...l].sort((a,b)=>(a.price??1e9)-(b.price??1e9));
    if(sort==="price-desc")l=[...l].sort((a,b)=>(b.price??-1)-(a.price??-1));
    if(sort==="aging")l=[...l].sort((a,b)=>(productAging(b).days??0)-(productAging(a).days??0));
    return l; },[data,search,cat,status,sort]);
  if (!ready) return <p className="font-bold">Loading inventory…</p>;
  const set=(k:keyof Product,v:unknown)=>setForm(f=>({...f,[k]:v}));
  const num=(v:string)=>v===""?null:Number(v);

  async function save(e:React.FormEvent){ e.preventDefault(); if(uploading||saving)return; setMsg(""); const publish=((e.nativeEvent as SubmitEvent).submitter as HTMLElement|null)?.dataset.publish==="true";
    const p={...form, slug:form.slug||slugify(form.title),
      shortTitle:form.shortTitle||form.title,status:publish&&(form.status==="draft"||form.status==="testing"||form.status==="pending_verification")?"available":form.status,isPublished:publish&&form.status!=="sold",availabilityVerified:!!form.availabilityVerified};
    if(!p.title){setMsg("Title is required.");return;} if(p.isPublished){const b=publishBlockers(p); if(b.length){setMsg(`Cannot publish yet: ${b.join(", ")}. Fix that, or use Save Draft.`);return;}}
    const dupWarnings=findDuplicates(p,data.products);
    const hardDup=dupWarnings.some(w=>w.startsWith("Slug")||w.startsWith("Serial"));
    if(dupWarnings.length && !confirm(`Duplicate warning:\n${dupWarnings.join("\n")}\n\nSave anyway?`))return;
    if(hardDup) setMsg("Saved with a duplicate warning — check the slug/serial is unique.");
    setSaving(true);
    try {
      const res=await syncProduct(p);
      if(res.error){
        if(res.id&&!editing){setEditing(res.id);setForm({...p,id:res.id});}
        setMsg("Save incomplete. Check inventory before retrying. "+res.error);
        return;
      }
      const saved={...p,id:res.id||p.id};
      const products=editing?data.products.map(x=>x.id===p.id?saved:x):[saved,...data.products];
      let purchases=data.purchases;
      let purchaseErr:string|null=null;
      if(!editing&&p.purchaseCost!=null){
        const purchase={id:uid(),productId:saved.id,productTitle:p.title,date:p.purchaseDate||austinDate(),
          cost:p.purchaseCost,source:p.purchaseSource,supplier:p.supplier,isTestData:p.isTestData};
        const pr=await syncPurchase(purchase);
        purchaseErr=pr.error;
        if(!pr.error)purchases=[{...purchase,id:pr.id||purchase.id},...purchases];
      }
      update({...data,products,purchases});
      setMsg(purchaseErr?"Product saved. Purchase unconfirmed. Check Sales before retrying.":"Saved “"+p.title+"”.");
      setShowForm(false);
      setPublishedSlug(p.isPublished?p.slug:""); setForm(blank()); setEditing(null);
    } catch {setMsg("Save unconfirmed. Refresh inventory before retrying.");}
    finally {setSaving(false);}
  }
  async function togglePublish(p:Product){
    if(!p.isPublished){
      const blockers=publishBlockers({...p,availabilityVerified:true,status:(p.status==="draft"||p.status==="testing"||p.status==="pending_verification")?"available":p.status});
      if(blockers.length){setMsg(`Cannot publish yet: ${blockers.join(", ")}.`);return;}}
    const next={...p,isPublished:!p.isPublished,
      availabilityVerified:!p.isPublished?true:p.availabilityVerified, status:!p.isPublished&&(p.status==="draft"||p.status==="testing"||p.status==="pending_verification")?"available" as const:p.status};
    const res=await syncVisibility(p,next);
    if(!res.error) update({...data,products:data.products.map(x=>x.id===p.id?next:x)});
    setMsg(res.error?`Change failed. ${res.error}`
      :next.isPublished?`“${p.shortTitle}” is now live on the storefront.`
      :`“${p.shortTitle}” removed from the storefront.`); setPublishedSlug(!res.error&&next.isPublished?next.slug:"");
  }
  async function markSold(p:Product){
    const priceStr=prompt(`Sale price for ${p.title}?`,String(p.price??""));
    if(priceStr==null)return;
    const salePrice=Number(priceStr); if(!salePrice){setMsg("Enter a valid sale price.");return;}
    const platformStr=prompt("Platform (local/Facebook/OfferUp/eBay)?","local")||"local";
    let purchaseCost=p.purchaseCost;
    if(purchaseCost==null){ const c=prompt(`Purchase cost for ${p.title}? (required for true net profit; leave blank to record sale with incomplete financials)`,"");
      purchaseCost=c?.trim()?Number(c):null;
      if(purchaseCost!=null&&(!Number.isFinite(purchaseCost)||purchaseCost<0)){setMsg("Check purchase cost.");return;} }
    const costBasis=(purchaseCost??0)+(p.repairCost??0)+(p.accessoriesCost??0)+(p.transportCost??0)+(p.advertisingCost??0);
    const sale={id:uid(),productId:p.id,productTitle:p.title,
      saleDate:austinDate(),platform:platformStr,salePrice,
      fees:0,shippingCost:0,packagingCost:0,otherExpenses:0,costBasis,isTestData:p.isTestData};
    const sold={...p,purchaseCost,costVerified:p.purchaseCost==null?purchaseCost!=null:p.costVerified,
      status:"sold" as const,isPublished:false,soldDate:sale.saleDate};
    const res=await syncSale(sale,sold);
    if(res.error){setMsg("Sale unconfirmed. Refresh before retrying. "+res.error);return;}
    update({...data,sales:[{...sale,id:res.id??sale.id},...data.sales],
      products:data.products.map(x=>x.id===p.id?sold:x)});
    setMsg("Sold "+p.title+" for "+money(salePrice)+(sold.costVerified?" · Contribution "+money(salePrice-costBasis):" · Verify costs before counting profit")+". Close external listings manually.");
  }
  async function onPhotos(files:FileList|null){
    if(!files||uploading)return;
    setUploading(true);try{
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
          setMsg("Photo upload failed. Please retry.");continue; }
        setMsg("Storage unavailable. Retry the upload.");continue;
      }
      const local=await new Promise<string>(res=>{const r=new FileReader();
        r.onload=()=>res(String(r.result));r.readAsDataURL(file);});
      urls.push(local); paths.push(local);
    }
    setForm(f=>({...f,images:[...f.images,...urls],
      imagePaths:[...(f.imagePaths??f.images),...paths]}));
    } catch {setMsg("Could not load photos. Retry the upload.");} finally {setUploading(false);}
  }
  const ebay=ebayProfit(calc.sale,calc.cost,calc.ship);
  const deal=dealAnalysis({purchasePrice:calc.cost,expectedResalePrice:calc.sale,
    repairs:calc.repairs,accessories:calc.accessories,transport:calc.transport,
    advertising:calc.advertising,fees:calc.fees,shipping:calc.ship,
    otherExpenses:calc.expenses,targetProfit:calc.target});
  return (<div className="grid gap-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-[28px] font-bold tracking-tight md:text-[32px]">Inventory</h1>
        <p className="faint text-sm font-medium">{data.products.length} item{data.products.length===1?"":"s"} · {data.products.filter(p=>p.isPublished).length} live on storefront</p></div>
      <div className="flex gap-2">
        <button className="btn-ghost btn-sm" onClick={()=>downloadCsv("inventory.csv",
          data.products.map(p=>({title:p.title,slug:p.slug,status:p.status,published:p.isPublished,
            price:p.price??"",cost:p.purchaseCost??"",listing_date:p.listingDate??""})))}>
          <Download size={15}/>Export</button>
        <button className="btn btn-sm" onClick={openAdd}><Plus size={16}/>Add product</button>
      </div>
    </div>
    {msg&&<p role="status" className="rounded-2xl bg-[var(--brand-soft)] p-4 text-sm font-medium text-[var(--brand)]">{msg}{publishedSlug&&<> <a className="underline" href={`/products/${publishedSlug}`} target="_blank" rel="noreferrer">View on Website</a></>}</p>}

    {showForm&&(<>
    <div className="sheet-backdrop" onClick={()=>setShowForm(false)}/>
    <form id="quick-add" onSubmit={save} className="sheet grid gap-4" role="dialog" aria-modal="true"
      aria-label={editing?"Edit product":"Add product"}>
      <div className="sheet-grab"/>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">{editing?"Edit product":"Add product"}</h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={()=>setShowForm(false)}><X size={20}/></button>
      </div>
      <div className="flex flex-wrap gap-2">{Object.keys(PRESETS).map(c=>(
        <button type="button" key={c} className="btn-ghost"
          onClick={()=>setForm(f=>({...f,category:c,...PRESETS[c]}))}>{c}</button>))}</div>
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
          <select className="input" disabled={form.status==="sold"} value={form.status} onChange={e=>set("status",e.target.value)}>
            {STATUSES.filter(s=>s!=="sold"||form.status==="sold").map(s=><option key={s} value={s}>{statusLabel(s)}</option>)}</select></label>
        <label className="grid gap-1"><span className="label">Purchase cost $ (private)</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" className="input" value={form.purchaseCost??""}
            onChange={e=>setForm(f=>({...f,purchaseCost:num(e.target.value),costVerified:false}))}/></label>
        {form.purchaseCost!=null&&<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!form.costVerified} onChange={e=>set("costVerified",e.target.checked)}/>I verified the purchase cost</label>}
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
            disabled={uploading||saving} onChange={e=>onPhotos(e.target.files)}/>
          <span className="faint flex items-center gap-1.5 text-xs"><ImagePlus size={14}/>First photo is the cover — use ←/→ or Make cover to reorder (saved as cover + order). Photos stay private until published.</span></label>
      </div>
      {form.images.length>0&&<div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
        {form.images.map((src,i)=>(
          <span key={i} className="relative min-w-0">
            <img src={src} alt="" className="aspect-square w-full rounded-xl object-cover"/>
            {i===0&&<span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">COVER</span>}
            <span className="mt-1 flex flex-wrap gap-1">
              {i>0&&<button type="button" aria-label="Move photo left" className="min-h-8 flex-1 rounded-lg bg-black/70 px-2 text-xs font-semibold text-white"
                onClick={()=>setForm(f=>{const imgs=[...f.images];const paths=[...(f.imagePaths??f.images)];
                  [imgs[i-1],imgs[i]]=[imgs[i],imgs[i-1]];[paths[i-1],paths[i]]=[paths[i],paths[i-1]];
                  return {...f,images:imgs,imagePaths:paths};})}>←</button>}
              {i<form.images.length-1&&<button type="button" aria-label="Move photo right" className="min-h-8 flex-1 rounded-lg bg-black/70 px-2 text-xs font-semibold text-white"
                onClick={()=>setForm(f=>{const imgs=[...f.images];const paths=[...(f.imagePaths??f.images)];
                  [imgs[i+1],imgs[i]]=[imgs[i],imgs[i+1]];[paths[i+1],paths[i]]=[paths[i],paths[i+1]];
                  return {...f,images:imgs,imagePaths:paths};})}>→</button>}
              {i>0&&<button type="button" className="min-h-8 w-full whitespace-nowrap rounded-lg bg-black/70 px-2 text-xs font-semibold text-white"
                onClick={()=>setForm(f=>{const imgs=[...f.images];const paths=[...(f.imagePaths??f.images)];
                  const [im]=imgs.splice(i,1);imgs.unshift(im);const [pa]=paths.splice(i,1);paths.unshift(pa);
                  return {...f,images:imgs,imagePaths:paths};})}>Make cover</button>}
            </span>
            <button type="button" aria-label="Remove photo"
              className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-red-600 text-sm font-semibold text-white"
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
            onClick={()=>openListing({...form,slug:form.slug||slugify(form.title)})}>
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
          <input type="checkbox" checked={!!form.availabilityVerified}
            onChange={e=>set("availabilityVerified",e.target.checked)}/>
          I confirm this item is available / in stock</label>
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
          {" "}({form.price?Math.round(localProfit(form.price,form.purchaseCost,(form.repairCost??0)+(form.accessoriesCost??0)+(form.transportCost??0)+(form.advertisingCost??0))/form.price*100):0}% margin)</p>}
      {msg&&<p role="status" className="text-sm font-semibold">{msg}</p>}
      <div className="sticky bottom-0 -mx-1 grid grid-cols-2 [&_button]:!px-1 sm:flex gap-2 bg-[var(--surface)] px-1 pb-1 pt-3">
        <button type="submit" disabled={uploading||saving} data-publish="false" className="btn-ghost flex-1" style={{minHeight:52}}>Save Draft</button><button type="submit" disabled={uploading||saving} data-publish="true" className="btn flex-1" style={{minHeight:52}}>{"Save & Publish"}</button>
        <button type="button" className="btn-ghost max-sm:!hidden" onClick={()=>setShowForm(false)}>Cancel</button>
      </div>
    </form></>)}

    <div className="grid gap-2.5">
      <label className="relative block">
        <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-3)]"/>
        <input className="input !pl-11" placeholder="Search inventory…" value={search}
          onChange={e=>setSearch(e.target.value)} aria-label="Search inventory"/>
      </label>
      <div className="grid grid-cols-[1fr_1fr_auto] gap-2.5">
        <select className="input" value={status} onChange={e=>setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          {STATUSES.map(s=><option key={s} value={s}>{statusLabel(s)}</option>)}</select>
        <select className="input" value={cat} onChange={e=>setCat(e.target.value)} aria-label="Category">
          <option value="">All categories</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
        <div className="flex overflow-hidden rounded-xl border border-[var(--line-strong)]" role="group" aria-label="View">
          <button onClick={()=>setView("cards")} aria-pressed={view==="cards"} aria-label="Card view"
            className={`grid w-11 place-items-center ${view==="cards"?"bg-[var(--brand-soft)] text-[var(--brand)]":"bg-[var(--surface)] text-[var(--text-3)]"}`}>
            <LayoutGrid size={18}/></button>
          <button onClick={()=>setView("table")} aria-pressed={view==="table"} aria-label="Table view"
            className={`grid w-11 place-items-center ${view==="table"?"bg-[var(--brand-soft)] text-[var(--brand)]":"bg-[var(--surface)] text-[var(--text-3)]"}`}>
            <List size={18}/></button>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="faint text-sm font-medium">{list.length} of {data.products.length} items</span>
        <select className="input !min-h-[38px] w-auto !py-1.5 text-sm" value={sort}
          onChange={e=>setSort(e.target.value)} aria-label="Sort">
          <option value="new">Newest</option><option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option><option value="aging">Oldest listing</option></select>
      </div>
    </div>

    {list.length===0
      ? <div className="card grid justify-items-center gap-3 px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--surface-2)] text-[var(--text-3)]">
            <Package size={26} strokeWidth={1.7}/></span>
          <h2 className="text-lg font-semibold tracking-tight">
            {data.products.length?"Nothing matches":"No inventory yet"}</h2>
          <p className="muted max-w-sm text-sm">
            {data.products.length?"Try a different search or filter.":"Add your first product — photos, cost and price take under a minute."}</p>
          <button className="btn mt-1" onClick={openAdd}><Plus size={16}/>Add product</button>
        </div>
      : view==="cards"?(
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map(p=>{const a=productAging(p);
          const basis=(p.purchaseCost??0)+(p.repairCost??0)+(p.accessoriesCost??0)+(p.transportCost??0)+(p.advertisingCost??0);
          const expected=p.price!=null&&p.purchaseCost!=null?p.price-basis:null;
          return (
        <article key={p.id} className="card flex flex-col gap-3 p-4">
          <div className="flex gap-3.5">
            {p.images[0]
              ? <img src={p.images[0]} alt="" className="h-[72px] w-[72px] shrink-0 rounded-[14px] bg-[var(--surface-2)] object-cover"/>
              : <span className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-[14px] bg-[var(--surface-2)] text-[var(--text-3)]">
                  <Package size={26} strokeWidth={1.6}/></span>}
            <div className="min-w-0 flex-1">
              <b className="line-clamp-2 leading-snug tracking-tight">{p.title}</b>
              <div className="faint mt-0.5 truncate text-[13px]">{p.category} · {p.condition}{p.source?` · ${sourceLabel(p.source)}`:""}</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className={`chip ${p.status==="available"?"chip-success":p.status==="pending_verification"?"chip-warning":p.status==="sold"?"chip-brand":""}`}>
                  {statusLabel(p.status)}</span>
                {p.isPublished&&<span className="chip chip-success">Live</span>}
                {p.isTestData&&<span className="chip chip-warning">Test item</span>}
                {(!p.costVerified||!p.availabilityVerified)&&p.status!=="pending_verification"&&
                  <span className="chip chip-warning">{!p.costVerified?"Cost unknown — financials incomplete":"Availability unverified"}</span>}
              </div>
            </div>
          </div>
          <dl className="grid grid-cols-4 gap-2 rounded-2xl bg-[var(--surface-2)] px-3.5 py-3 text-center">
            <div><dt className="faint text-[11px] font-semibold uppercase tracking-wide">Asking</dt>
              <dd className="mt-0.5 font-bold tracking-tight">{formatPrice(p.price)}</dd></div>
            <div><dt className="faint text-[11px] font-semibold uppercase tracking-wide">Cost</dt>
              <dd className="mt-0.5 font-semibold">{p.purchaseCost==null?"Unknown":money(p.purchaseCost)}</dd></div>
            <div><dt className="faint text-[11px] font-semibold uppercase tracking-wide">Profit</dt>
              <dd className="mt-0.5 font-semibold" style={expected!=null?{color:expected<0?"var(--danger)":"var(--success)"}:undefined}>
                {expected==null?"—":money(expected)}</dd></div>
            <div><dt className="faint text-[11px] font-semibold uppercase tracking-wide">Age</dt>
              <dd className="mt-0.5 font-semibold" style={(a.days??0)>=14?{color:"var(--danger)"}:(a.days??0)>=7?{color:"var(--warning)"}:undefined}>
                {a.days==null?"—":`${a.days}d`}</dd></div>
          </dl>
          <div className="mt-auto grid grid-cols-2 gap-1.5">
            <button className="btn-ghost btn-sm !px-2" onClick={()=>openEdit(p)}><Pencil size={15}/>Edit</button><button className="btn btn-ghost btn-sm text-red-600" onClick={async()=>{if(!confirm("Delete this product? This removes the product and its cross-posting tasks."))return;const {error}=await createClient()!.from("products").delete().eq("id",p.id);if(error){alert(error.message);return;}location.reload();}}>Delete</button>
            <button className="btn-ghost btn-sm !px-2" onClick={()=>togglePublish(p)}>
              <Globe size={15}/>{p.isPublished?"Unpublish":"Verify & Publish"}</button>
            {p.isPublished?<a className="btn-ghost btn-sm !px-2 text-center" href={`/products/${p.slug}`} target="_blank" rel="noreferrer">View on Website</a>:<button className="btn-ghost btn-sm !px-2" onClick={()=>openListing(p)}><FileText size={15}/>Listing</button>}
            {p.status!=="sold"
              ? <button className="btn btn-sm !px-2" onClick={()=>markSold(p)}><HandCoins size={15}/>Sell</button>
              : <span className="chip chip-brand justify-center !py-2">Sold</span>}
          </div>
          <label className="grid gap-1"><span className="sr-only">Change status for {p.title}</span>
            <select className="input !min-h-[40px] !py-2 text-sm" disabled={p.status==="sold"} value={p.status} onChange={async e=>{
              if(e.target.value==="sold"){await markSold(p);return;}
              const next={...p,status:e.target.value as Product["status"],
                isPublished:p.isPublished && ["available","pending"].includes(e.target.value)};
              const res=await syncVisibility(p,next);
    if(!res.error) update({...data,products:data.products.map(x=>x.id===p.id?next:x)});
              setMsg(res.error?`Change failed. ${res.error}`
                :`“${p.shortTitle}” is now ${statusLabel(next.status)}.`);}}>
              {STATUSES.map(s=><option key={s} value={s}>{statusLabel(s)}</option>)}</select></label>
        </article>);})}
      </div>):(
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead><tr className="border-b border-[var(--line)] border-[var(--line)] text-[var(--text-3)]">
            {["Product","Status","Asking","Cost","Expected profit","Age",""].map(h=>
              <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{list.map(p=>{const a=productAging(p);return (
            <tr key={p.id} className="border-b border-[var(--line)] border-[var(--line)] last:border-0">
              <td className="px-4 py-3"><span className="flex items-center gap-3">
                {p.images[0]
                  ? <img src={p.images[0]} alt="" className="h-10 w-10 rounded-[10px] object-cover"/>
                  : <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-[var(--surface-2)] text-[var(--text-3)]"><Package size={17}/></span>}
                <b className="tracking-tight">{p.shortTitle}</b>{p.isTestData&&<span className="chip chip-warning">Test</span>}</span></td>
              <td className="px-4 py-3">{statusLabel(p.status)}{p.isPublished?" · Live":""}</td>
              <td className="px-4 py-3 font-semibold">{formatPrice(p.price)}</td>
              <td className="px-4 py-3">{p.purchaseCost==null?"Unknown":money(p.purchaseCost)}</td>
              <td className="px-4 py-3">{p.price!=null&&p.purchaseCost!=null?money(p.price-p.purchaseCost):"—"}</td>
              <td className="px-4 py-3">{a.days==null?"—":`${a.days} days`}</td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1.5">
                <button className="btn-ghost btn-sm" onClick={()=>openEdit(p)}>Edit</button><button className="btn btn-ghost btn-sm text-red-600" onClick={async()=>{if(!confirm("Delete this product? This removes the product and its cross-posting tasks."))return;const {error}=await createClient()!.from("products").delete().eq("id",p.id);if(error){alert(error.message);return;}location.reload();}}>Delete</button>
                {p.status!=="sold"&&<button className="btn btn-sm" onClick={()=>markSold(p)}>Sell</button>}
              </div></td></tr>);})}</tbody>
        </table>
      </div>)}

    {showListing&&(<>
    <div className="sheet-backdrop" onClick={()=>setShowListing(false)}/>
    <div id="listing-generator" className="sheet grid gap-4" role="dialog" aria-modal="true" aria-label="Listing generator">
      <div className="sheet-grab"/>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">Marketplace listing</h2>
        <button className="icon-btn" aria-label="Close" onClick={()=>setShowListing(false)}><X size={20}/></button>
      </div>
      <label className="grid gap-1.5"><span className="label">Platform</span>
        <select className="input" value={platform} onChange={e=>setPlatform(e.target.value)}>
          {PLATFORMS.map(p=><option key={p}>{p}</option>)}</select></label>
      <textarea rows={12} className="input" value={listing} readOnly
        placeholder="Tap “Listing” on a product to generate copy-ready text here."/>
      <button className="btn w-full" style={{minHeight:52}} disabled={!listing}
        onClick={async()=>{await navigator.clipboard.writeText(listing);setMsg("Listing copied — paste it into the marketplace app.");}}>
        Copy listing</button>
    </div></>)}

    <details className="card group">
      <summary className="cursor-pointer list-none px-5 py-4 font-semibold tracking-tight">
        Deal calculator — should I buy it?</summary>
      <div className="grid gap-4 px-5 pb-5">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {([["cost","Purchase price $"],["sale","Expected resale $"],["target","Target profit $"],
             ["repairs","Repairs $"],["accessories","Accessories $"],["transport","Transport $"],
             ["advertising","Advertising $"],["fees","Marketplace fees $"],["ship","Shipping $"],
             ["expenses","Other expenses $"]] as const).map(([k,label])=>(
            <label key={k} className="grid gap-1"><span className="label">{label}</span>
              <input type="number" inputMode="decimal" min="0" className="input" value={calc[k]}
                onChange={e=>setCalc({...calc,[k]:Number(e.target.value)})}/></label>))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {([["Estimated profit",money(deal.estimatedProfit)],
             ["ROI",deal.roiPercent==null?"—":`${deal.roiPercent.toFixed(1)}%`],
             ["Minimum selling price",money(deal.minimumSellingPrice)],
             ["Max buy @ target profit",money(deal.maxBuyPrice)],
             ["Total cost (buy + expenses)",money(deal.totalCost)],
             ["Expenses",money(deal.totalExpenses)],
             ["Breakeven price",money(deal.breakevenPrice)],
             ["Recommended list price",money(deal.recommendedPrice)]] as const).map(([label,value])=>(
            <div key={label} className="rounded-2xl bg-[var(--surface-2)] p-3.5">
              <div className="text-[13px] font-semibold text-[var(--text-3)]">{label}</div>
              <div className="mt-0.5 text-lg font-bold tracking-tight">{value}</div></div>))}
        </div>
        <p className="font-medium">
          Verdict: <b>{deal.verdict==="strong"?"Strong deal":deal.verdict==="ok"?"Meets target profit":
            deal.verdict==="thin"?"Thin margin — negotiate or pass":"Pass at this price"}</b>
          {" "}· Local cash profit {money(localProfit(calc.sale,calc.cost,deal.totalExpenses))}
          {" "}· eBay est. {money(ebay.profit)} (fee {money(ebay.fee)}, payout {money(ebay.payout)})
          {" "}· Max buy check {money(maxBuy(calc.sale,calc.target,deal.totalExpenses))}</p>
        <p className="text-sm text-[var(--text-3)]">Advisory only — verify condition, locks, battery and
          completed-sale prices in person before buying. Nothing is purchased or messaged automatically.</p>
      </div>
    </details>
  </div>);
}
