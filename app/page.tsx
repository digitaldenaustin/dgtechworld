import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { products } from "@/lib/products";
const categories = ["Phones", "Gaming", "Cameras", "Laptops", "VR", "Wearables"];
const trust = ["Exact-item photos", "Tested before listing", "Honest cosmetic notes", "Inspect before you pay"];
export default function Home() {
const featured = products.slice(0, 4);
return (
<main className="bg-white text-slate-950">
<section className="border-b border-slate-200">
<div className="container py-14 md:py-20">
<p className="text-sm font-black uppercase tracking-[.2em] text-emerald-700">North Austin · Local pickup</p>
<h1 className="mt-4 max-w-3xl text-5xl font-black leading-[.95] tracking-tight md:text-7xl">Better used tech.<br />Priced to move.</h1>
<p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">Phones, consoles, cameras and more — photographed exactly as they are, tested before listing, and ready to inspect in person before you pay.</p>
<div className="mt-8 flex flex-wrap gap-3">
<Link href="/inventory" className="rounded-full bg-slate-950 px-7 py-3.5 font-black text-white transition hover:-translate-y-0.5 hover:bg-emerald-700">Shop inventory</Link>
<Link href="/sell" className="rounded-full border border-slate-300 bg-white px-7 py-3.5 font-black text-slate-950 transition hover:-translate-y-0.5 hover:border-slate-950">Sell your device</Link>
</div>
<ul className="mt-12 grid gap-x-8 gap-y-3 border-t border-slate-200 pt-6 sm:grid-cols-2 lg:grid-cols-4">
{trust.map((item) => (<li key={item} className="flex items-center gap-2.5 text-sm font-bold text-slate-700"><span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-600 text-[11px] font-black text-white">✓</span>{item}</li>))}
</ul>
</div>
</section>
<section className="container py-12 md:py-16">
<div className="flex flex-wrap items-end justify-between gap-4">
<div>
<p className="text-sm font-black uppercase tracking-[.2em] text-emerald-700">Shop by category</p>
<h2 className="mt-2 text-3xl font-black tracking-tight md:text-4xl">What are you hunting for?</h2>
</div>
<Link href="/inventory" className="font-black text-slate-950 underline decoration-emerald-500 decoration-2 underline-offset-4 transition hover:text-emerald-700">Browse all inventory →</Link>
</div>
<div className="mt-7 flex flex-wrap gap-2.5">
{categories.map((category) => (<Link key={category} href={`/inventory?category=${category}`} className="rounded-full border border-slate-300 bg-white px-5 py-2.5 font-bold text-slate-800 transition hover:-translate-y-0.5 hover:border-slate-950 hover:bg-slate-950 hover:text-white">{category}</Link>))}
</div>
</section>
<section className="container pb-16 md:pb-20">
<div className="flex flex-wrap items-end justify-between gap-4">
<div>
<p className="text-sm font-black uppercase tracking-[.2em] text-emerald-700">Fresh inventory</p>
<h2 className="mt-2 text-3xl font-black tracking-tight md:text-4xl">Available now in North Austin</h2>
</div>
<p className="text-sm font-bold text-slate-500">One of each — when it is gone, it is gone.</p>
</div>
<div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
{featured.map((product) => <ProductCard key={product.slug} product={product} />)}
</div>
</section>
<section className="container pb-16 md:pb-20">
<div className="grid items-center gap-8 rounded-3xl bg-slate-950 p-8 text-white md:grid-cols-[1fr_auto] md:p-12">
<div>
<p className="text-sm font-black uppercase tracking-[.2em] text-emerald-400">Selling?</p>
<h2 className="mt-3 text-3xl font-black tracking-tight md:text-4xl">Turn your old tech into cash, locally.</h2>
<p className="mt-3 max-w-xl leading-7 text-slate-300">Send a few photos, get a straight answer, and meet in North Austin. No shipping, no strangers at your door, no lowball games.</p>
</div>
<Link href="/sell" className="rounded-full bg-white px-7 py-3.5 text-center font-black text-slate-950 transition hover:-translate-y-0.5 hover:bg-emerald-400">Get an offer</Link>
</div>
</section>
</main>
);
}
