/** Illustrative marketing imagery (NOT inventory photos, not a claim of
 *  availability of any specific model). Original AI-generated
 *  photorealistic studio assets (public/images/marketing/*.webp,
 *  1600x1200, WebP q80), visually inspected 2026-12-17: current flagship
 *  designs, charcoal studio, no hands/desks/clutter/logos/text.
 *  Provenance: docs/IMAGE_CREDITS.md. Product listings always use
 *  photographs of the individual device being sold. */
export interface CategoryTile { key:string; labelKey:string; img:string; alt:string; }
export const CATEGORY_TILES: CategoryTile[]=[
 {key:"Phones",labelKey:"Smartphones",alt:"Flagship smartphones (illustrative image)",img:"/images/marketing/category-smartphones.webp"},
 {key:"Gaming",labelKey:"GamingConsoles",alt:"Flagship gaming consoles (illustrative image)",img:"/images/marketing/category-gaming.webp"},
 {key:"Computers",labelKey:"LaptopsComputers",alt:"Premium laptop (illustrative image)",img:"/images/marketing/category-laptops.webp"},
 {key:"Cameras",labelKey:"CamerasDrones",alt:"Mirrorless camera and drone (illustrative image)",img:"/images/marketing/category-cameras.webp"},
 {key:"Tablets",labelKey:"Tablets",alt:"Tablet with keyboard and stylus (illustrative image)",img:"/images/marketing/category-tablets.webp"},
 {key:"Wearables",labelKey:"Smartwatches",alt:"Titanium smartwatch with orange band (illustrative image)",img:"/images/marketing/category-smartwatches.webp"},
 {key:"Audio",labelKey:"AudioAccessories",alt:"Premium over-ear headphones and earbuds (illustrative image)",img:"/images/marketing/category-audio.webp"},
 {key:"VR",labelKey:"VrGlasses",alt:"VR headset and smart glasses (illustrative image)",img:"/images/marketing/category-vr.webp"},
];
/** Single dedicated hero image: flagship phone, Space Black laptop,
 *  console, titanium watch (orange band), VR headset and premium
 *  over-ear headphones in one charcoal studio composition with
 *  reflective surface (1600x1000). */
export const HERO_IMG="/images/marketing/hero.webp";
export const HERO_TILES=[HERO_IMG];
