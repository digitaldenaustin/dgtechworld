/* Draws the price tag on the owner's own photos, in the browser. */
export type Kind = "post" | "story";
const SIZE = { post: [1080, 1350], story: [1080, 1920] } as const;
const FONT = '-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Roboto,Arial,sans-serif';
const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => ok(i);
    i.onerror = () => no(Error("photo"));
    i.src = src;
  });
function tag(g: CanvasRenderingContext2D, x: number, y: number, price: string, z: number) {
  g.font = `800 ${z}px ${FONT}`;
  const w = g.measureText(price).width + z * 0.8;
  g.save();
  g.shadowColor = "#0008"; g.shadowBlur = 36; g.fillStyle = "#f59e0b";
  g.beginPath(); g.roundRect(x, y, w, z * 1.5, z * 0.34); g.fill();
  g.restore();
  g.fillStyle = "#101828"; g.fillText(price, x + z * 0.4, y + z * 1.1);
}
function wrap(g: CanvasRenderingContext2D, t: string, max: number): [string[], number] {
  for (let z = 84; ; z -= 4) {
    g.font = `700 ${z}px ${FONT}`;
    const out = [""];
    for (const w of t.split(/\s+/)) {
      const a = out[out.length - 1], b = a ? a + " " + w : w;
      if (a && g.measureText(b).width > max) out.push(w); else out[out.length - 1] = b;
    }
    if ((out.length <= 2 && out.every((x) => g.measureText(x).width <= max)) || z < 40) return [out.slice(0, 2), z];
  }
}
export async function drawCard(kind: Kind, src: string, title: string, cents: number, drop = false): Promise<Blob> {
  const [w, h] = SIZE[kind], c = document.createElement("canvas"), m = await load(src);
  c.width = w; c.height = h;
  const g = c.getContext("2d")!, price = "$" + (cents / 100).toLocaleString("en-US");
  const cover = (y: number, hh: number) => {
    const z = Math.max(w / m.width, hh / m.height);
    g.save(); g.beginPath(); g.rect(0, y, w, hh); g.clip();
    g.drawImage(m, (w - m.width * z) / 2, y + (hh - m.height * z) / 2, m.width * z, m.height * z);
    g.restore();
  };
  g.fillStyle = "#101828"; g.fillRect(0, 0, w, h);
  if (kind === "post") { cover(0, h); tag(g, 54, h - 204, price, 100); }
  else {
    cover(600, 960);
    g.fillStyle = "#f59e0b"; g.font = `700 45px ${FONT}`;
    g.fillText(drop ? "PRICE DROP  /  BAJÓ DE PRECIO" : "AVAILABLE NOW  /  DISPONIBLE", 72, 320);
    const [lines, z] = wrap(g, title, w - 144);
    g.fillStyle = "#fff"; g.font = `700 ${z}px ${FONT}`;
    lines.forEach((l, i) => g.fillText(l, 72, 350 + z + i * z * 1.16));
    tag(g, 72, 1344, price, 114);
    g.fillStyle = "#fff"; g.font = `700 72px ${FONT}`; g.fillText("dgtechworld.com", 72, 1668);
  }
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(Error("photo"))), "image/jpeg", 0.9));
}
/** Smaller copy of a photo. Redrawing it also removes the hidden location data. */
export async function shrink(file: Blob): Promise<Blob> {
  const b = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = document.createElement("canvas");
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height);
  b.close();
  return new Promise((ok, no) => c.toBlob((x) => (x ? ok(x) : no(Error("photo"))), "image/jpeg", 0.86));
}
export const fetchPhoto = async (src: string) => (await fetch(src)).blob();
