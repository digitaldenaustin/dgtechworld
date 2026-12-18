"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut, Expand, ImageOff } from "lucide-react";
import { clampIndex, nextIndex, prevIndex, clampZoom, swipeDirection } from "@/lib/gallery";

/* Premium exact-item gallery. Images are signed URLs served directly
   (original resolution on zoom; no optimizer cache, expiry/RLS intact).
   Primary is object-contain in a fixed aspect box: no crop, no shift. */
export function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [aspect, setAspect] = useState(4/3);
  const touch = useRef<{ x: number; y: number; t: number; dist: number; lastTap: number }>(
    { x: 0, y: 0, t: 0, dist: 0, lastTap: 0 });
  const drag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const n = images.length;
  const go = useCallback((i: number) => { setIndex(clampIndex(i, n)); setZoom(1); setPan({ x: 0, y: 0 }); }, [n]);
  const next = useCallback(() => go(nextIndex(index, n)), [go, index, n]);
  const prev = useCallback(() => go(prevIndex(index, n)), [go, index, n]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "+" || e.key === "=") setZoom(z => clampZoom(z + 0.5));
      if (e.key === "-") setZoom(z => clampZoom(z - 0.5));
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, next, prev]);

  if (!n) return (
    <div className="faint grid aspect-[4/3] place-items-center rounded-[20px] bg-[var(--surface-2)]">
      <span className="grid justify-items-center gap-2 text-sm font-medium">
        <ImageOff size={28} strokeWidth={1.6} />Photos coming soon</span></div>);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = touch.current;
    if (e.touches.length === 2) {
      t.dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY);
    } else { t.x = e.touches[0].clientX; t.y = e.touches[0].clientY; t.t = Date.now(); }
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && touch.current.dist > 0) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY);
      setZoom(z => clampZoom(z * (d / touch.current.dist)));
      touch.current.dist = d;
    }
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const t = touch.current, c = e.changedTouches[0];
    if (!c) return;
    const now = Date.now();
    if (now - t.lastTap < 300 && Math.abs(c.clientX - t.x) < 24) {
      setZoom(z => (z > 1 ? 1 : 2.5)); if (zoom > 1) setPan({ x: 0, y: 0 });
      t.lastTap = 0; return;
    }
    t.lastTap = now;
    if (zoom === 1) {
      const dir = swipeDirection(c.clientX - t.x, c.clientY - t.y);
      if (dir === "next") next(); else if (dir === "prev") prev();
    }
  };

  const img = (cls: string, style?: React.CSSProperties) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={images[index]} alt={`${title} photo ${index + 1} of ${n}`}
      className={cls} style={style} draggable={false}
      onLoad={e=>{const i=e.currentTarget; if(i.naturalWidth&&i.naturalHeight)
        setAspect(Math.min(1.6,Math.max(0.72,i.naturalWidth/i.naturalHeight)));}}
      loading={index === 0 ? "eager" : "lazy"} decoding="async" />);

  return (
    <div>
      <div style={{aspectRatio:String(aspect)}} className="relative max-h-[72dvh] min-h-[320px] w-full select-none overflow-hidden rounded-[20px] bg-[#eef0f3] dark:bg-[var(--surface-2)]"
        onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
        <button type="button"
          className="absolute inset-0 cursor-zoom-in" onClick={() => setOpen(true)} aria-label="Open fullscreen photo">
          {img("absolute inset-0 h-full w-full object-contain")}
        </button>
        {n > 1 && <>
          <button type="button" aria-label="Previous photo" onClick={prev}
            className="absolute left-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white"><ChevronLeft /></button>
          <button type="button" aria-label="Next photo" onClick={next}
            className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white"><ChevronRight /></button>
        </>}
        <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">
          {index + 1} / {n}</span>
        <span className="absolute bottom-2 left-2 grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white"><Expand size={17} /></span>
      </div>
      {n > 1 && <div className="mt-3 flex gap-2.5 overflow-x-auto pb-2" role="tablist" aria-label="Product photos">
        {images.map((src, i) => (
          <button key={src + i} type="button" role="tab" aria-selected={i === index}
            aria-label={`Photo ${i + 1}`} onClick={() => go(i)}
            className={`h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-xl bg-[var(--surface-2)] ring-2 ${i === index ? "ring-[var(--brand)]" : "ring-transparent opacity-75"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" />
          </button>))}
      </div>}

      {open && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/95" role="dialog"
          aria-modal="true" aria-label={`${title} photos`}
          onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
          onWheel={e => setZoom(z => clampZoom(z + (e.deltaY < 0 ? 0.25 : -0.25)))}
          onMouseDown={e => { drag.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y }; }}
          onMouseMove={e => { if (drag.current && zoom > 1)
            setPan({ x: drag.current.panX + e.clientX - drag.current.x,
                     y: drag.current.panY + e.clientY - drag.current.y }); }}
          onMouseUp={() => { drag.current = null; }}
          onDoubleClick={() => { setZoom(z => (z > 1 ? 1 : 2.5)); setPan({ x: 0, y: 0 }); }}>
          {img("max-h-[92dvh] max-w-[96vw] object-contain transition-transform duration-150",
            { transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`,
              cursor: zoom > 1 ? "grab" : "zoom-in" })}
          <span className="absolute left-4 top-4 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold text-white">
            {index + 1} / {n}</span>
          <button type="button" aria-label="Close" onClick={() => setOpen(false)}
            className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white"><X /></button>
          {n > 1 && <>
            <button type="button" aria-label="Previous photo" onClick={prev}
              className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white"><ChevronLeft /></button>
            <button type="button" aria-label="Next photo" onClick={next}
              className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white"><ChevronRight /></button>
          </>}
          <div className="absolute bottom-5 flex gap-2">
            <button type="button" aria-label="Zoom out" onClick={() => setZoom(z => clampZoom(z - 0.5))}
              className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white"><ZoomOut /></button>
            <button type="button" aria-label="Zoom in" onClick={() => setZoom(z => clampZoom(z + 0.5))}
              className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white"><ZoomIn /></button>
          </div>
        </div>)}
    </div>);
}
