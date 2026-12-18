/** Illustrative marketing photography (NOT inventory photos).
 *  Photorealistic studio/lifestyle photos from Unsplash (Unsplash License:
 *  free to use, no permission/attribution required; credit retained in
 *  docs/IMAGE_CREDITS.md). Served from images.unsplash.com with width
 *  params; next/image adds responsive srcset + AVIF/WebP. */
export interface CategoryTile {
  key: string; labelKey: string; img: string; alt: string;
}
const u = (id:string,w=900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
export const CATEGORY_TILES: CategoryTile[] = [
  { key:"Phones", labelKey:"Smartphones", alt:"Smartphone product photography",
    img:u("photo-1511707171634-5f897ff02aa9") },
  { key:"Gaming", labelKey:"GamingConsoles", alt:"PlayStation console and controller photography",
    img:u("photo-1606144042614-b2417e99c4e3") },
  { key:"Computers", labelKey:"LaptopsComputers", alt:"MacBook laptop photography",
    img:u("photo-1496181133206-80ce9b88a853") },
  { key:"Cameras", labelKey:"CamerasDrones", alt:"Mirrorless camera product photography",
    img:u("photo-1502920917128-1aa500764cbd") },
  { key:"Tablets", labelKey:"Tablets", alt:"Tablet product photography",
    img:u("photo-1544244015-0df4b3ffc6b0") },
  { key:"Wearables", labelKey:"Smartwatches", alt:"Smartwatch product photography",
    img:u("photo-1546868871-7041f2a55e12") },
  { key:"Audio", labelKey:"AudioAccessories", alt:"Headphones product photography",
    img:u("photo-1583394838336-acd977736f90") },
  { key:"VR", labelKey:"VrGlasses", alt:"VR headset product photography",
    img:u("photo-1622979135225-d2ba269cf1ac") },
];
/** Cohesive hero: smartphone, laptop, headphones and smartwatch in one
 *  clean studio composition. Illustrative only. */
export const HERO_IMG = u("photo-1498049794561-7780e7231661",1600);
