"use client";
import {useState} from "react";
import type {Inquiry} from "@/lib/types";
import {replyDraft} from "@/lib/operations";

export function FollowUp({item,onSave}:{item:Inquiry;onSave:(s:string)=>Promise<string|null>}) {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const choices=item.kind==="sell"
    ?["new","reviewing","contacted","offered","accepted","pickup_scheduled","confirmed","no_show","completed","cancelled","declined","closed"]
    :["new","contacted","pickup_scheduled","confirmed","no_show","completed","cancelled"];
  const draft=replyDraft(item);
  return <div className="w-full">
    <select className="input" aria-label="Inquiry status" disabled={busy} value={item.status}
      onChange={async event=>{
        const status=event.target.value;
        setBusy(true);setError("");
        try {setError(await onSave(status)??"");}
        catch {setError("Could not confirm the update. Refresh before retrying.");}
        finally {setBusy(false);}
      }}>
      {[...new Set([...choices,item.status])].map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}
    </select>
    {error&&<p role="alert">Status unchanged. {error}</p>}
    {draft&&<details className="my-2">
      <summary className="cursor-pointer font-semibold">Review reply draft</summary>
      <textarea key={draft} className="input mt-2" aria-label="Suggested reply" rows={4} defaultValue={draft}/>
      <p className="muted">Copy and review before sending. Nothing is sent here.</p>
    </details>}
  </div>;
}
