import { CATEGORY_IMAGES } from "./categoryImages";
/** Owner-supplied Daylight illustrative category imagery (not inventory). */
export interface CategoryTile { key:string; labelKey:string; img:string; alt:string; altEs:string; }
export const CATEGORY_TILES: CategoryTile[]=[
 {key:"Phones",labelKey:"Smartphones",alt:"Premium smartphones (illustrative image)",altEs:"Teléfonos premium (imagen ilustrativa)",img:CATEGORY_IMAGES.Phones},
 {key:"Gaming",labelKey:"GamingConsoles",alt:"Gaming console and controller (illustrative image)",altEs:"Consola y control (imagen ilustrativa)",img:CATEGORY_IMAGES.Gaming},
 {key:"Computers",labelKey:"LaptopsComputers",alt:"Premium laptop (illustrative image)",altEs:"Laptop premium (imagen ilustrativa)",img:CATEGORY_IMAGES.Computers},
 {key:"Cameras",labelKey:"CamerasDrones",alt:"Mirrorless camera (illustrative image)",altEs:"Cámara sin espejo (imagen ilustrativa)",img:CATEGORY_IMAGES.Cameras},
 {key:"Tablets",labelKey:"Tablets",alt:"Tablet and stylus (illustrative image)",altEs:"Tableta y lápiz (imagen ilustrativa)",img:CATEGORY_IMAGES.Tablets},
 {key:"Wearables",labelKey:"Smartwatches",alt:"Titanium smartwatch (illustrative image)",altEs:"Reloj inteligente de titanio (imagen ilustrativa)",img:CATEGORY_IMAGES.Wearables},
 {key:"Audio",labelKey:"AudioAccessories",alt:"Premium headphones (illustrative image)",altEs:"Audífonos premium (imagen ilustrativa)",img:CATEGORY_IMAGES.Audio},
 {key:"VR",labelKey:"VrGlasses",alt:"VR headset and smart glasses (illustrative image)",altEs:"Casco VR y gafas inteligentes (imagen ilustrativa)",img:CATEGORY_IMAGES.VR},
];
export const HERO_IMG="/images/marketing/hero.webp";
export const HERO_TILES=[HERO_IMG];
