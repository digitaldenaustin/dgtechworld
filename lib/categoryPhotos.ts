/** Illustrative marketing photography (NOT inventory photos, not a claim
 *  of availability of any specific model). Photorealistic flagship-style
 *  studio photos from Unsplash (Unsplash License: commercial use, no
 *  attribution required; provenance in docs/IMAGE_CREDITS.md). Visually
 *  inspected 2026-12-17: no hands, no cartoons, no watermarks, no
 *  lifestyle clutter. next/image serves AVIF/WebP responsive srcset. */
export interface CategoryTile { key:string; labelKey:string; img:string; alt:string; }
const u=(id:string,w=900)=>`https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
export const CATEGORY_TILES: CategoryTile[]=[
 {key:"Phones",labelKey:"Smartphones",alt:"Flagship smartphone studio photography",img:u("photo-1607936854279-55e8a4c64888")},
 {key:"Gaming",labelKey:"GamingConsoles",alt:"PlayStation 5 console studio photography",img:u("photo-1606813907291-d86efa9b94db")},
 {key:"Computers",labelKey:"LaptopsComputers",alt:"MacBook Pro studio photography",img:u("photo-1541807084-5c52b6b3adef")},
 {key:"Cameras",labelKey:"CamerasDrones",alt:"Sony mirrorless camera studio photography",img:u("photo-1516035069371-29a1b244cc32")},
 {key:"Tablets",labelKey:"Tablets",alt:"iPad Pro with stylus photography",img:u("photo-1544244015-0df4b3ffc6b0")},
 {key:"Wearables",labelKey:"Smartwatches",alt:"Apple Watch studio photography",img:u("photo-1624096104992-9b4fa3a279dd")},
 {key:"Audio",labelKey:"AudioAccessories",alt:"Premium wireless earbuds studio photography",img:u("photo-1572569511254-d8f925fe2cbb")},
 {key:"VR",labelKey:"VrGlasses",alt:"Meta Quest VR headset photography",img:u("photo-1622979135225-d2ba269cf1ac")},
];
/** Cohesive hero collage: flagship phone, MacBook Pro, PS5, Watch, Quest
 *  in one consistent charcoal-graded grid. Illustrative only. */
export const HERO_TILES=[
 u("photo-1607936854279-55e8a4c64888",900),
 u("photo-1541807084-5c52b6b3adef",900),
 u("photo-1606813907291-d86efa9b94db",900),
 u("photo-1624096104992-9b4fa3a279dd",900),
 u("photo-1622979135225-d2ba269cf1ac",900),
];
export const HERO_IMG=HERO_TILES[0];
