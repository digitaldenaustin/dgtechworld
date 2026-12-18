import Image from "next/image";
import Link from "next/link";
import { ImageOff } from "lucide-react";
import { formatPrice, type Product } from "@/lib/products";
export function ProductCard({ product }: { product: Product }) {
  const pending = product.status === "pending";
  return (
    <Link href={`/products/${product.slug}`}
      className="card group flex h-full flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lg)]">
      <div className="relative bg-[var(--surface-2)]">
        {product.images[0]
          ? <Image src={product.images[0]} alt={product.title} width={900} height={675}
              className="aspect-[4/3] h-auto w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
          : <div className="faint grid aspect-[4/3] place-items-center">
              <span className="grid justify-items-center gap-2 text-sm font-medium">
                <ImageOff size={26} strokeWidth={1.6} />Photo coming soon</span></div>}
        <span className={`chip absolute left-3 top-3 ${pending ? "chip-warning" : "chip-success"}`}
          style={{ background: "color-mix(in srgb, var(--surface) 90%, transparent)" }}>
          {pending ? "Sale Pending" : "Available"}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="text-[12.5px] font-semibold uppercase tracking-[.07em] text-[var(--text-3)]">
          {product.category} · {product.condition}</div>
        <h3 className="mt-1.5 text-[17px] font-semibold leading-snug tracking-tight">{product.title}</h3>
        {product.summary && <p className="muted mt-1.5 line-clamp-2 text-sm leading-6">{product.summary}</p>}
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <span className="text-[22px] font-bold tracking-tight">{formatPrice(product.price)}</span>
          <span className="text-sm font-semibold text-[var(--brand)]">Details</span>
        </div>
      </div>
    </Link>);
}
