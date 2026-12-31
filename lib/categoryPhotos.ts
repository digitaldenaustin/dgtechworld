/** Owner-supplied Daylight illustrative category imagery (not inventory). */
export interface CategoryTile { key:string; labelKey:string; img:string; alt:string; altEs:string; }
export const CATEGORY_TILES: CategoryTile[]=[
 {key:"Phones",labelKey:"Smartphones",alt:"Premium smartphones (illustrative image)",altEs:"Teléfonos premium (imagen ilustrativa)",img:"/images/home/phones.webp"},
 {key:"Gaming",labelKey:"GamingConsoles",alt:"Gaming console and controller (illustrative image)",altEs:"Consola y control (imagen ilustrativa)",img:"/images/home/gaming.webp"},
 {key:"Computers",labelKey:"LaptopsComputers",alt:"Premium laptop (illustrative image)",altEs:"Laptop premium (imagen ilustrativa)",img:"/images/home/computers.webp"},
 {key:"Cameras",labelKey:"CamerasDrones",alt:"Mirrorless camera (illustrative image)",altEs:"Cámara sin espejo (imagen ilustrativa)",img:"/images/home/cameras.webp"},
 {key:"Tablets",labelKey:"Tablets",alt:"Tablet and stylus (illustrative image)",altEs:"Tableta y lápiz (imagen ilustrativa)",img:"/images/home/tablets.webp"},
 {key:"Wearables",labelKey:"Smartwatches",alt:"Titanium smartwatch (illustrative image)",altEs:"Reloj inteligente de titanio (imagen ilustrativa)",img:"/images/home/wearables.webp"},
 {key:"Audio",labelKey:"AudioAccessories",alt:"Premium headphones (illustrative image)",altEs:"Audífonos premium (imagen ilustrativa)",img:"/images/home/audio.webp"},
 {key:"VR",labelKey:"VrGlasses",alt:"VR headset and smart glasses (illustrative image)",altEs:"Casco VR y gafas inteligentes (imagen ilustrativa)",img:"/images/home/vr.webp"},
];
export const HERO_IMG="/images/marketing/hero.webp";
export const HERO_TILES=[HERO_IMG];
