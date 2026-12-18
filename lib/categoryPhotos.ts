/** Illustrative marketing photography (NOT inventory photos).
 *  Provenance/credits: docs/IMAGE_CREDITS.md. URLs preflight-verified
 *  2026-12-17 with cross-origin referer. */
export interface CategoryTile {
  key: string;        // inventory ?category= value
  labelKey: string;   // i18n categories key
  img: string;
  alt: string;
}
export const CATEGORY_TILES: CategoryTile[] = [
  { key:"Phones", labelKey:"Smartphones", alt:"Smartphone product photography",
    img:"https://cdn.prod.website-files.com/60624e1feee646ed15f36e58/62b0c66f6212d23d2c76ca88_lucas-hoang-S_mbwy4gxOk-unsplash-p-3200.jpg" },
  { key:"Gaming", labelKey:"GamingConsoles", alt:"Game controller product photography",
    img:"https://gaming-forest.com/wp-content/uploads/2022/08/kamil-s-RDcJK13fu-k-unsplash.jpg" },
  { key:"Computers", labelKey:"LaptopsComputers", alt:"Laptop product photography",
    img:"https://it4students9421.live-website.com/wp-content/uploads/2026/03/Laptop.png" },
  { key:"Cameras", labelKey:"CamerasDrones", alt:"Camera product photography",
    img:"https://adventurousmiriam.com/wp-content/uploads/2019/03/ben-sauer-213442-unsplash-scaled-2048x1366.jpg" },
  { key:"Tablets", labelKey:"Tablets", alt:"Tablet product photography",
    img:"https://i.blogs.es/3c37e3/daniel-korpai-ddeoxavdeik-unsplash/1366_2000.webp" },
  { key:"Wearables", labelKey:"Smartwatches", alt:"Smartwatch product photography",
    img:"https://technologycurated.com/wp-content/uploads/2025/05/luke-chesser-jpy2rphfl8e-unsplash-180305-full.webp" },
  { key:"Audio", labelKey:"AudioAccessories", alt:"Headphones product photography",
    img:"https://images.squarespace-cdn.com/content/v1/553e7b36e4b0dba62911d4cd/1543787335391-GXEI8H63OP85KERMB6FA/malte-wingen-381971-unsplash.jpg?format=1000w" },
  { key:"VR", labelKey:"VrGlasses", alt:"VR headset product photography",
    img:"https://e-pec.co.jp/images/blog/2022/07/vinicius-amnx-amano-MvJezf8FT4o-unsplash-scaled-e1657001347956.jpg" },
];
export const HERO_IMG =
  "https://servyron.com/assets/hero-background-DYd8VT5L.jpg";
