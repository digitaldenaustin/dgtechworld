/** Central geographic branding for DigitalDen.
 *  One service area, no storefront address: exact pickup locations stay
 *  private until a transaction is arranged. Nothing here should imply
 *  multiple physical stores or delivery. */
export const BRAND_NAME = "DigitalDen";
export const FACEBOOK_USERNAME = "@ShopDigitalDen"; // preferred, subject to availability/approval
export const CATALOG_NAME = "DigitalDen Inventory";
export const AD_ACCOUNT_NAME = "DigitalDen Ads";
export const ADMIN_NAME = "DigitalDen OS";
export const WEBSITE = "dgtechworld.com";
export const SERVICE_PHRASE = "Serving Austin and surrounding communities";
export const SERVICE_RADIUS = "within a 60-mile radius of Austin";
export const SERVICE_PHRASE_WITH_RADIUS =
  "Serving Austin and surrounding communities within 60 miles.";
export const HERO_HEADLINE = "Buy smarter. Sell easier.";
export const HERO_TAGLINE =
  "Quality electronics. Competitive prices. Local transactions.";

/** Communities served, in the owner's order. Used in full once on the
 *  homepage/footer service-area copy and in structured data; metadata
 *  mentions only a few representative places to avoid keyword stuffing. */
export const SERVICE_AREAS = [
  "Austin", "Round Rock", "Pflugerville", "Cedar Park", "Georgetown",
  "Leander", "Hutto", "Taylor", "Manor", "Elgin", "Bastrop", "Buda",
  "Kyle", "San Marcos", "Killeen", "Fort Hood", "Temple", "Harker Heights",
  "Belton", "Jarrell", "Liberty Hill", "Burnet", "Marble Falls",
  "Dripping Springs",
] as const;

export const SERVICE_AREA_LIST =
  `${SERVICE_AREAS.slice(0, -1).join(", ")} and ${SERVICE_AREAS[SERVICE_AREAS.length - 1]}`;

/** Short, natural form for titles/metadata (no city-list stuffing). */
export const SERVICE_AREA_SHORT =
  "Austin, Round Rock, Pflugerville, Cedar Park, Georgetown and surrounding communities";

export const PICKUP_NOTE =
  "Austin-area pickup — exact location shared once a pickup is arranged.";
export const PICKUP_NOTE_SHORT = "Austin-area pickup";export const CONTACT={phoneDisplay:"(512) 593-7387",phoneE164:"+15125937387",tel:"tel:+15125937387",email:"digitaldenaustin@gmail.com",mailto:"mailto:digitaldenaustin@gmail.com"} as const;export const smsLink=(body?:string)=>`sms:${CONTACT.phoneE164}${body?`?&body=${encodeURIComponent(body)}`:""}`;export const productSms=(title:string,slug?:string,lang:"en"|"es"="en")=>smsLink(lang==="es"?`Hola, me interesa ${title}${slug?` (https://dgtechworld.com/products/${slug})`:""}. ¿Sigue disponible?`:`Hi, I'm interested in ${title}${slug?` (https://dgtechworld.com/products/${slug})`:""}. Is it still available?`);
