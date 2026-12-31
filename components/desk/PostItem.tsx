"use client";
import { useEffect, useState } from "react";
import { crosspostCaption } from "@/lib/crosspost";
import { channelName, isLive, isPosted, PLACES, publishItem, setPosted } from "@/lib/desk";
import { drawCard, fetchPhoto } from "@/lib/priceTag";
import { dollarsToCents } from "@/lib/store";
import type { Product } from "@/lib/types";
import { Modal, Problem, useDesk } from "./Desk";

const HINT: Record<string, string> = { instagram_post: "Post and story, with your price on the photo.", facebook_page_post: "Post and story, with your price on the photo.", facebook_marketplace: "Plain photos and the text, ready to paste.", offerup: "Plain photos and the text, ready to paste." };
const social = (c: string) => c.startsWith("instagram") || c.startsWith("facebook_page");

export function PostItem({ p, close, fresh }: { p: Product; close: () => void; fresh?: boolean }) {
  const { desk, reload, say } = useDesk();
  const [place, setPlace] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const now = desk.products.find((x) => x.id === p.id) ?? p, live = isLive(now);
  const act = async (f: () => Promise<string>, done: string) => {
    setBusy(true);
    const e = await f();
    await reload();
    setBusy(false); setError(e);
    if (!e) { say(done); setPlace(""); }
  };
  if (place) return <Kit key={place} p={now} place={place} back={() => setPlace("")} busy={busy} error={error} done={() => void act(() => setPosted(now, place), `Saved. It’s on ${channelName(place)}.`)} />;
  return (
    <Modal title={fresh ? "It’s on your website" : "Post everywhere"} close={close} busy={busy}>
      <p className="font-semibold">{now.title}</p>
      <ul>
        <li className="flex items-center justify-between gap-3 border-b border-[var(--line)] py-3"><span><b className="block">Website</b><span className="muted text-sm">{live ? "Buyers can see it now." : "Not showing yet."}</span></span>
          {live ? <a className="chip chip-success" href={`/products/${now.slug}`} target="_blank" rel="noreferrer">View</a> : <button className="btn btn-sm" disabled={busy} onClick={() => void act(() => publishItem(now), "It’s on your website.")}>Put it on</button>}</li>
        {PLACES.map((c) => <li key={c} className="flex items-center justify-between gap-3 border-b border-[var(--line)] py-3"><span><b className="block">{channelName(c).replace(" post", "")}</b><span className="muted text-sm">{HINT[c]}</span></span>
          <span className="flex shrink-0 items-center gap-2">{isPosted(desk, now, c) && <span className="chip chip-success">Posted</span>}<button className="btn-ghost btn-sm" disabled={!live} onClick={() => { setError(""); setPlace(c); }}>{isPosted(desk, now, c) ? "Again" : "Get ready"}</button></span></li>)}
      </ul>
      <Problem>{error}</Problem>
      <p className="muted text-sm">For now you press Post in each app. Instagram and Facebook can post by themselves once your Meta account is connected.</p>
      <button className="btn" onClick={close}>Done</button>
    </Modal>
  );
}

function Kit({ p, place, back, done, busy, error }: { p: Product; place: string; back: () => void; done: () => void; busy: boolean; error: string }) {
  const { say } = useDesk();
  const cents = dollarsToCents(p.price) ?? 0, tagged = social(place);
  const [caption, setCaption] = useState(() => (tagged ? [crosspostCaption(p, "en"), crosspostCaption(p, "es")].join("\n\n") : crosspostCaption(p, "en")));
  const [files, setFiles] = useState<{ post: File[]; story: File[] }>(), [shots, setShots] = useState<string[]>([]), [bad, setBad] = useState(false);
  const first = p.images[0], rest = p.images.join("\n");
  useEffect(() => {
    let on = true;
    const made: string[] = [];
    void (async () => {
      try {
        const name = p.slug.slice(0, 50), list = rest.split("\n").filter(Boolean);
        const cards = tagged ? await Promise.all([drawCard("post", first, p.title, cents), drawCard("story", first, p.title, cents)]) : [];
        const plain = await Promise.all(list.slice(tagged ? 1 : 0, 10).map(fetchPhoto));
        if (!on) return;
        const f = (b: Blob, n: string) => new File([b], `${name}-${n}.jpg`, { type: "image/jpeg" });
        made.push(...(tagged ? cards : plain.slice(0, 4)).map((b) => URL.createObjectURL(b)));
        setShots([...made]);
        setFiles({ post: [...(tagged ? [f(cards[0], "post")] : []), ...plain.map((b, i) => f(b, String(i + 1)))], story: tagged ? [f(cards[1], "story")] : [] });
      } catch { if (on) setBad(true); }
    })();
    return () => { on = false; made.forEach((u) => URL.revokeObjectURL(u)); };
  }, [p.slug, p.title, first, rest, cents, tagged]);
  const copy = async () => { try { await navigator.clipboard.writeText(caption); say("Text copied."); } catch { say("Select the text and copy it."); } };
  const share = async (list: File[]) => {
    void copy();
    if (navigator.canShare?.({ files: list })) { try { await navigator.share({ files: list }); } catch { /* closed by the owner */ } return; }
    for (const f of list) { const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
    say("Photos saved and text copied.");
  };
  return (
    <Modal title={channelName(place).replace(" post", "")} close={back} busy={busy}>
      {bad ? <Problem>The photos didn’t load. Close this and try again.</Problem> : !shots.length ? <p className="muted" role="status">Getting your photos ready…</p> :
        <div className={`grid gap-3 ${tagged ? "grid-cols-2" : "grid-cols-4"}`}>{shots.map((u, i) => (
          <figure key={u} className="grid content-start gap-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser */}
            <img src={u} alt={tagged ? (i ? "Story with price" : "Post with price") : `Photo ${i + 1}`} className={`w-full rounded-xl object-contain ${tagged ? "max-h-72 bg-[var(--surface-2)]" : "aspect-square !object-cover"}`} />
            {tagged && <figcaption className="muted text-center text-sm">{i ? "Story" : "Post"}</figcaption>}
          </figure>))}</div>}
      <Field2 caption={caption} set={setCaption} />
      <Problem>{error}</Problem>
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="btn" disabled={!files} onClick={() => files && void share(files.post)}>{tagged ? "Share the post" : "Share the photos"}</button>
        {tagged && <button className="btn-ghost" disabled={!files} onClick={() => files && void share(files.story)}>Share the story</button>}
        <button className="btn-ghost" onClick={() => void copy()}>Copy text</button>
        <button className="btn-ghost" disabled={busy} onClick={done}>{busy ? "Saving…" : "I posted it"}</button>
      </div>
      <p className="muted text-sm">Sharing also copies the text, so you can paste it in the app.</p>
    </Modal>
  );
}
const Field2 = ({ caption, set }: { caption: string; set: (v: string) => void }) => <label className="grid gap-1.5"><span className="label">Text</span><textarea className="input" rows={6} value={caption} onChange={(e) => set(e.target.value)} /></label>;
