import Image from "next/image";
import Link from "next/link";
import { formatPrice, type Product } from "@/lib/products";
export function ProductCard({ product }: { product: Product }) {
return (
<Link href={`/product/${product.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-950 transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_20px_45px_-20px_rgba(15,23,42,.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600">
<div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
<Image src={product.images[0]} alt={product.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.04]" />
<span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-black text-slate-900 shadow-sm">{product.condition}</span>
</div>
<div className="flex flex-1 flex-col p-5">
<p className="text-xs font-black uppercase tracking-[.16em] text-emerald-700">{product.category}</p>
<h3 className="mt-1.5 text-lg font-black leading-snug tracking-tight">{product.title}</h3>
<p className="mt-1.5 line-clamp-2 text-sm leading-6 text-slate-600">{product.summary}</p>
<div className="mt-auto flex items-end justify-between gap-3 pt-5">
<div>
<p className="text-[11px] font-black uppercase tracking-[.14em] text-slate-400">Local price</p>
<p className={product.price ? "text-3xl font-black leading-none tracking-tight" : "text-xl font-black leading-tight tracking-tight"}>{formatPrice(product.price)}</p>
</div>
<span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-950 font-black text-white transition group-hover:bg-emerald-600">→</span>
</div>
<p className="mt-3 border-t border-slate-100 pt-3 text-xs font-bold text-slate-500">✓ Tested · North Austin pickup</p>
</div>
</Link>
);
}
