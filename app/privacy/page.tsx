import { StorefrontShell } from "@/components/StorefrontShell";
export const metadata = {
  title: "Privacy Policy",
  description: "How DigitalDen Austin uses contact and inquiry information submitted through dgtechworld.com.",
  alternates: { canonical: "/privacy" },
};
const sections: [string, string][] = [
  ["What we collect", "When you submit a website form (sell your tech, request a device, ask a question, or request pickup), we collect the information you provide: name, phone number, email address, device details, photos you upload, and your message. If you save a quote, we keep your email address with it to send the quote and, if you ask, one reminder. If you call, text, or email us, we receive the contact details and content you send."],
  ["How we use it", "We use inquiry information only to respond to you, evaluate a device you want to sell, arrange a possible pickup or sale, prevent fraud, and keep basic business records. We do not sell your personal information."],
  ["Who sees it", "Inquiries are stored in our website database (Supabase) and notifications may be delivered to our business email and private alert channel so we can respond. Service providers that host our website, database, and email process data only to provide those services. We do not publish your contact details."],
  ["Photos and device data", "Only upload photos of the device itself. Do not upload identity documents, passwords, one-time codes, serial numbers, or IMEIs unless we specifically ask in person for ownership verification. Before selling us a device, back up your data, sign out of your accounts, and erase personal data yourself."],
  ["Cookies and analytics", "Our website may use basic cookies or local storage needed for the site to function, such as language preference. We also record which site sent you here, that a quote was finished, and that a text, call, email or social button was tapped, so we can reply quickly and see what works. Those records do not include your name, phone number or email. We do not use your inquiry details for third-party advertising."],
  ["Retention and your choices", "We keep inquiry and transaction records as long as needed for business, tax, fraud-prevention, and legal purposes. To ask what contact information we hold about you, or to request correction or deletion where applicable, email digitaldenaustin@gmail.com or call (512) 593-7387."],
  ["Children", "Our services are intended for adults. We do not knowingly collect personal information from children under 13."],
  ["Contact", "DigitalDen Austin — (512) 593-7387 · digitaldenaustin@gmail.com · dgtechworld.com. We are a service-area business in the Austin, Texas area and do not list a public street address."],
  ["Changes", "This policy may be updated; the current version will be posted at dgtechworld.com/privacy."],
  ["Resumen en español", "Cuando envías un formulario en dgtechworld.com, recibimos tu nombre, teléfono, correo, datos del equipo y fotos que subas. Usamos esa información solo para responderte, evaluar tu equipo, coordinar una posible compra o venta y prevenir fraude. También registramos de qué sitio llegas y si terminas una estimación o tocas un botón de contacto, sin tu nombre, teléfono ni correo. No vendemos tus datos personales ni publicamos tu contacto. No subas documentos de identidad, contraseñas ni códigos. Para preguntas o solicitar corrección o eliminación, escribe a digitaldenaustin@gmail.com o llama al (512) 593-7387."],
];
export default function Page() {
  return (
    <StorefrontShell>
      <article className="container max-w-2xl mx-auto py-10 pb-40">
        <h1 className="font-bold text-3xl">Privacy Policy</h1>
        <p className="muted mt-2">DigitalDen Austin · dgtechworld.com · Last updated December 30, 2026</p>
        {sections.map(([title, body]) => (
          <section key={title} className="card p-5 mt-4">
            <h2 className="font-bold mb-2">{title}</h2>
            <p className="leading-7">{body}</p>
          </section>
        ))}
      </article>
    </StorefrontShell>
  );
}
