import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthState } from "@/lib/auth";
import { validContact } from "@/lib/contactValidation";

export default async function Reply({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) notFound();
  const auth = await getAuthState();
  if (auth.mode !== "supabase")
    return <p>Sign in as an administrator to view this inquiry.</p>;
  const db = await createClient();
  if (!db) notFound();
  const [sale, pickup, request] = await Promise.all([
    db
      .from("sell_submissions")
      .select("customer_phone,customer_email,contact_consent,model")
      .eq("id", id)
      .maybeSingle(),
    db
      .from("pickup_requests")
      .select("customer_phone,customer_email,contact_consent,message")
      .eq("id", id)
      .maybeSingle(),
    db
      .from("device_requests")
      .select("contact,contact_consent,wanted")
      .eq("id", id)
      .maybeSingle(),
  ]);
  const customer = sale.data || pickup.data,
    contact = request.data?.contact || "";
  const phone =
    customer?.customer_phone || (!contact.includes("@") ? contact : "");
  const email =
    customer?.customer_email || (contact.includes("@") ? contact : "");
  const consent = customer?.contact_consent || request.data?.contact_consent;
  const subject =
    sale.data?.model ||
    pickup.data?.message?.split("|")[0] ||
    request.data?.wanted;
  const body = encodeURIComponent(
    "DigitalDen received your request (ref " +
      id.slice(0, 8) +
      "). We’ll review it and follow up. No appointment or price is confirmed. Never send deposits or verification codes.",
  );
  const number = phone.replace(/[^+0-9]/g, "");
  return (
    <div className="card grid gap-4 p-5 max-w-xl mx-auto break-words">
      <p className="eyebrow">Private · {id.slice(0, 8)}</p>
      <h1 className="text-xl font-bold">{subject || "Inquiry unavailable"}</h1>
      {consent ? (
        <>
          <p>
            Review the recipient and message before sending. Never follow
            payment links.
          </p>
          {validContact(null, phone) && (
            <>
              <p>{phone}</p>
              <a className="btn" href={"sms:" + number + "?&body=" + body}>
                Open text reply
              </a>
              <a className="btn-ghost" href={"tel:" + number}>
                Call
              </a>
            </>
          )}
          {validContact(email, null) && (
            <a
              className="btn-ghost"
              href={
                "mailto:" +
                encodeURIComponent(email).replace("%40", "@") +
                "?subject=DigitalDen%20request%20" +
                id.slice(0, 8)
              }
            >
              Reply by email
            </a>
          )}
        </>
      ) : (
        <p>No confirmed permission to contact this person.</p>
      )}
      <Link
        className="underline"
        href={request.data ? "/admin/tools" : "/admin/marketing#inquiry-" + id}
      >
        Back to inbox
      </Link>
    </div>
  );
}
