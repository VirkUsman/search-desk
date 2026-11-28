import type { Product } from './types.js';

interface TypeDef {
  type: string;
  category: string;
  nouns: string[];
  modifiers: string[];
  tags: string[];
  features: string[];
  price: [number, number];
}

const TYPES: TypeDef[] = [
  { type: 'headphones', category: 'audio', nouns: ['Headphones', 'Over-Ear Headphones'], modifiers: ['Wireless', 'Wired', 'Noise Cancelling'], tags: ['audio', 'music'], features: ['Padded ear cups for long listening', 'Folds flat for a bag', 'Clear mids and a tight low end', 'Cable and charging lead included'], price: [30, 320] },
  { type: 'earbuds', category: 'audio', nouns: ['Earbuds', 'Earphones'], modifiers: ['Wireless', 'Wired', 'Sport'], tags: ['audio', 'music'], features: ['Three sizes of silicone tips', 'Charging case holds three extra charges', 'Sweat resistant for workouts', 'Fits in a coin pocket'], price: [15, 220] },
  { type: 'speaker', category: 'audio', nouns: ['Bluetooth Speaker', 'Portable Speaker'], modifiers: ['Waterproof', 'Mini', 'Party'], tags: ['audio', 'music'], features: ['Pairs with two phones at once', 'Strap for a bike or a tent pole', 'Twelve hours on one charge', 'Floats in a pool'], price: [20, 280] },
  { type: 'laptop', category: 'computers', nouns: ['Laptop', 'Notebook'], modifiers: ['Gaming', 'Ultralight', 'Business'], tags: ['computer', 'portable'], features: ['Backlit keyboard', 'Fast solid state storage', 'Fanless design for quiet work', 'Charges over USB-C'], price: [450, 2400] },
  { type: 'monitor', category: 'computers', nouns: ['Monitor', 'Display'], modifiers: ['Curved', '4K', 'Ultrawide'], tags: ['computer', 'screen'], features: ['Height adjustable stand', 'Low blue light mode', 'Two HDMI inputs and one DisplayPort', 'Wall mount ready'], price: [120, 900] },
  { type: 'keyboard', category: 'computers', nouns: ['Keyboard'], modifiers: ['Mechanical', 'Wireless', 'Compact'], tags: ['computer', 'typing'], features: ['Hot swappable switches', 'Quiet keys for shared offices', 'Battery lasts three months', 'Detachable cable'], price: [25, 220] },
  { type: 'mouse', category: 'computers', nouns: ['Mouse'], modifiers: ['Wireless', 'Ergonomic', 'Gaming'], tags: ['computer', 'pointer'], features: ['Silent click buttons', 'Adjustable sensitivity up to 8000 dpi', 'Sculpted for the right hand', 'Rechargeable over USB-C'], price: [12, 140] },
  { type: 'backpack', category: 'bags', nouns: ['Backpack', 'Rucksack'], modifiers: ['Hiking', 'Laptop', 'Waterproof', 'Commuter'], tags: ['bag', 'carry'], features: ['Padded back panel', 'Side pockets for a bottle', 'Rain cover tucked in the base', 'Chest strap that clips on and off'], price: [25, 260] },
  { type: 'running-shoes', category: 'footwear', nouns: ['Running Shoes', 'Running Trainers'], modifiers: ['Trail', 'Road', 'Lightweight'], tags: ['shoes', 'running'], features: ['Cushioned midsole', 'Breathable mesh upper', 'Grippy outsole for wet roads', 'Reflective heel tab'], price: [45, 240] },
  { type: 'sneakers', category: 'footwear', nouns: ['Sneakers', 'Trainers'], modifiers: ['Leather', 'Canvas', 'Retro'], tags: ['shoes', 'casual'], features: ['Flat laces in three lengths', 'Padded collar', 'Rubber cupsole', 'Wipes clean with a damp cloth'], price: [40, 190] },
  { type: 'boots', category: 'footwear', nouns: ['Boots', 'Walking Boots'], modifiers: ['Hiking', 'Waterproof', 'Leather'], tags: ['shoes', 'outdoor'], features: ['Stiff sole for rough ground', 'Gusseted tongue keeps stones out', 'Can be resoled', 'Padded ankle'], price: [70, 340] },
  { type: 'coffee-maker', category: 'kitchen', nouns: ['Coffee Maker', 'Drip Coffee Machine'], modifiers: ['Programmable', 'Thermal', 'Single-Serve'], tags: ['coffee', 'appliance'], features: ['Brews ten cups', 'Keep warm plate that switches off by itself', 'Reusable filter basket', 'Water window with markings'], price: [25, 260] },
  { type: 'espresso-machine', category: 'kitchen', nouns: ['Espresso Machine'], modifiers: ['Semi-Automatic', 'Compact', 'Automatic'], tags: ['coffee', 'appliance'], features: ['Fifteen bar pump', 'Steam wand for milk', 'Removable water tank', 'Cup warmer on top'], price: [90, 1400] },
  { type: 'blender', category: 'kitchen', nouns: ['Blender'], modifiers: ['Personal', 'High-Speed', 'Glass'], tags: ['appliance', 'smoothie'], features: ['Crushes ice without stalling', 'Jar goes in the dishwasher', 'Pulse button', 'Travel lid for a smoothie on the go'], price: [20, 380] },
  { type: 'kettle', category: 'kitchen', nouns: ['Electric Kettle'], modifiers: ['Gooseneck', 'Glass', 'Stainless Steel'], tags: ['tea', 'appliance'], features: ['Boils a litre in about three minutes', 'Auto shut off', 'Temperature presets for tea and coffee', 'Cordless base'], price: [18, 150] },
  { type: 'water-bottle', category: 'outdoors', nouns: ['Water Bottle', 'Insulated Bottle'], modifiers: ['Stainless Steel', 'Sport', 'Kids'], tags: ['bottle', 'hydration'], features: ['Keeps drinks cold for a day', 'Fits a car cup holder', 'Leak proof lid', 'Wide mouth for ice'], price: [10, 60] },
  { type: 'tent', category: 'outdoors', nouns: ['Tent'], modifiers: ['2-Person', '4-Person', 'Backpacking'], tags: ['camping', 'shelter'], features: ['Pitches in ten minutes', 'Taped seams', 'Two doors and two vestibules', 'Packs into a shoulder bag'], price: [60, 520] },
  { type: 'sleeping-bag', category: 'outdoors', nouns: ['Sleeping Bag'], modifiers: ['Winter', 'Lightweight', 'Down'], tags: ['camping', 'sleep'], features: ['Comfort rating printed on the hood', 'Zip draught tube', 'Compression sack included', 'Washable shell'], price: [35, 380] },
  { type: 'desk-lamp', category: 'home-office', nouns: ['Desk Lamp', 'LED Lamp'], modifiers: ['Adjustable', 'Rechargeable', 'Clamp'], tags: ['lighting', 'desk'], features: ['Three colour temperatures', 'Touch dimmer', 'Arm holds any angle', 'Usb port for a phone'], price: [14, 120] },
  { type: 'office-chair', category: 'home-office', nouns: ['Office Chair', 'Desk Chair'], modifiers: ['Ergonomic', 'Mesh', 'Executive'], tags: ['furniture', 'seating'], features: ['Lumbar support that slides', 'Armrests that fold up', 'Tilt lock', 'Five year frame warranty'], price: [90, 700] },
  { type: 'standing-desk', category: 'home-office', nouns: ['Standing Desk', 'Sit-Stand Desk'], modifiers: ['Electric', 'Compact', 'Bamboo'], tags: ['furniture', 'desk'], features: ['Four memory heights', 'Cable tray under the top', 'Stops when it meets something', 'Frame ships in two boxes'], price: [160, 780] },
  { type: 'yoga-mat', category: 'fitness', nouns: ['Yoga Mat'], modifiers: ['Non-Slip', 'Thick', 'Travel'], tags: ['yoga', 'exercise'], features: ['Grip stays when hands are wet', 'Rolls up with a strap', 'Closed cell surface wipes clean', 'Alignment lines printed on'], price: [12, 110] },
  { type: 'dumbbells', category: 'fitness', nouns: ['Dumbbell Set', 'Adjustable Dumbbells'], modifiers: ['Rubber', 'Hex', 'Neoprene'], tags: ['weights', 'exercise'], features: ['Knurled handles', 'Sold as a pair', 'Rack not included', 'Weights marked on both ends'], price: [20, 420] },
  { type: 'jacket', category: 'apparel', nouns: ['Rain Jacket', 'Shell Jacket'], modifiers: ['Waterproof', 'Lightweight', 'Packable'], tags: ['clothing', 'rain'], features: ['Taped seams', 'Hood with a stiffened peak', 'Pit zips for airflow', 'Stuffs into its own pocket'], price: [40, 420] },
];

const BRANDS = ['Aurora', 'Kestrel', 'Northfield', 'Pinewood', 'Halcyon', 'Lumen', 'Brightwater', 'Tamarack', 'Ridgeline', 'Oakhaven', 'Copperleaf', 'Marlow'];
const MODELS = ['Pulse', 'Nova', 'Drift', 'Summit', 'Echo', 'Atlas', 'Ember', 'Vista', 'Orbit', 'Cascade', 'Harbor', 'Zephyr', 'Basalt', 'Mica', 'Tundra', 'Willow', 'Flint', 'Glide', 'Prism', 'Quarry'];
const COLORS = ['black', 'white', 'grey', 'navy', 'red', 'green', 'blue', 'silver'];

const PER_TYPE = 20;

/** Small seeded generator so the catalogue is the same on every machine. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)] as T;
}

export function generateCatalogue(seed = 42): Product[] {
  const rng = mulberry32(seed);
  const products: Product[] = [];
  let n = 1;
  for (const def of TYPES) {
    const used = new Set<string>();
    for (let i = 0; i < PER_TYPE; i++) {
      let brand = pick(rng, BRANDS);
      let model = pick(rng, MODELS);
      let modifier = pick(rng, def.modifiers);
      let noun = pick(rng, def.nouns);
      // No two products of one type share a title.
      let title = `${brand} ${model} ${modifier} ${noun}`;
      while (used.has(title)) {
        brand = pick(rng, BRANDS);
        model = pick(rng, MODELS);
        modifier = pick(rng, def.modifiers);
        noun = pick(rng, def.nouns);
        title = `${brand} ${model} ${modifier} ${noun}`;
      }
      used.add(title);
      const color = pick(rng, COLORS);
      const f1 = pick(rng, def.features);
      let f2 = pick(rng, def.features);
      while (f2 === f1) f2 = pick(rng, def.features);
      const [lo, hi] = def.price;
      const price = Math.round((lo + (hi - lo) * rng() ** 1.6) * 100) / 100;
      // Sales are skewed: most items sell a few, a few sell a lot.
      const sold = Math.floor(rng() ** 4 * 900);
      products.push({
        sku: `SD-${String(n++).padStart(4, '0')}`,
        title,
        brand,
        type: def.type,
        category: def.category,
        modifier,
        color,
        price,
        rating: Math.round((3 + rng() * 2) * 10) / 10,
        rating_count: Math.floor(rng() ** 3 * 2400),
        sold_30d: sold,
        in_stock: rng() > 0.2,
        description: `${f1}. ${f2}. Available in ${color}.`,
        tags: def.tags,
      });
    }
  }
  return products;
}

export const CATALOGUE_TYPES = TYPES.map((t) => t.type);
