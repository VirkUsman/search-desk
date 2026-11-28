import type { Product } from '../src/types.js';

/**
 * Hand written judgments. Each query carries a rule that grades any product
 * 0 to 3, written by the author from what the query is plausibly asking for:
 *   3 exactly what was asked, 2 a good answer, 1 related, 0 not an answer.
 * An out of stock product is graded one lower than the rule says, because
 * showing something nobody can buy is worse than showing the same thing in stock.
 */
export interface Judgment {
  q: string;
  /** Why the grades are what they are, in one line. */
  note: string;
  grade: (p: Product) => number;
}

const is = (p: Product, type: string, modifier?: string): boolean =>
  p.type === type && (modifier === undefined || p.modifier === modifier);

export const JUDGMENTS: Judgment[] = [
  { q: 'wireless headphones', note: 'wireless over-ear first, noise cancelling next, wired and wireless earbuds are only related', grade: (p) => (is(p, 'headphones', 'Wireless') ? 3 : is(p, 'headphones', 'Noise Cancelling') ? 2 : is(p, 'headphones') || is(p, 'earbuds', 'Wireless') ? 1 : 0) },
  { q: 'headphones', note: 'any over-ear pair; earbuds are related', grade: (p) => (is(p, 'headphones') ? 3 : is(p, 'earbuds') ? 1 : 0) },
  { q: 'earphones', note: 'earbuds are the same thing; over-ear pairs are related', grade: (p) => (is(p, 'earbuds') ? 3 : is(p, 'headphones') ? 1 : 0) },
  { q: 'noise cancelling headphones', note: 'the modifier is the point', grade: (p) => (is(p, 'headphones', 'Noise Cancelling') ? 3 : is(p, 'headphones') ? 1 : 0) },
  { q: 'running shoes', note: 'the running type; casual sneakers are only related', grade: (p) => (is(p, 'running-shoes') ? 3 : is(p, 'sneakers') ? 1 : 0) },
  { q: 'trail running shoes', note: 'trail first, other running shoes are a good second', grade: (p) => (is(p, 'running-shoes', 'Trail') ? 3 : is(p, 'running-shoes') ? 2 : 0) },
  { q: 'trainers', note: 'British usage covers both casual and running pairs', grade: (p) => (is(p, 'sneakers') ? 3 : is(p, 'running-shoes') ? 2 : 0) },
  { q: 'leather sneakers', note: 'leather casual pairs first, other sneakers and leather boots related', grade: (p) => (is(p, 'sneakers', 'Leather') ? 3 : is(p, 'sneakers') ? 1 : is(p, 'boots', 'Leather') ? 1 : 0) },
  { q: 'hiking boots', note: 'hiking boots first, other boots next', grade: (p) => (is(p, 'boots', 'Hiking') ? 3 : is(p, 'boots') ? 2 : 0) },
  { q: 'waterproof jacket', note: 'waterproof shell first, any jacket next', grade: (p) => (is(p, 'jacket', 'Waterproof') ? 3 : is(p, 'jacket') ? 2 : 0) },
  { q: 'raincoat', note: 'every rain or shell jacket is a raincoat; the waterproof ones most of all', grade: (p) => (is(p, 'jacket', 'Waterproof') ? 3 : is(p, 'jacket') ? 2 : 0) },
  { q: 'laptop', note: 'laptops only', grade: (p) => (is(p, 'laptop') ? 3 : 0) },
  { q: 'notebook computer', note: 'a laptop by another name', grade: (p) => (is(p, 'laptop') ? 3 : 0) },
  { q: 'gaming laptop', note: 'gaming laptops first, other laptops related', grade: (p) => (is(p, 'laptop', 'Gaming') ? 3 : is(p, 'laptop') ? 1 : 0) },
  { q: 'ultrawide monitor', note: 'ultrawide first, other monitors related', grade: (p) => (is(p, 'monitor', 'Ultrawide') ? 3 : is(p, 'monitor') ? 1 : 0) },
  { q: 'mechanical keyboard', note: 'mechanical first, other keyboards related', grade: (p) => (is(p, 'keyboard', 'Mechanical') ? 3 : is(p, 'keyboard') ? 1 : 0) },
  { q: 'wireless mouse', note: 'wireless mice first; a wireless keyboard is not an answer', grade: (p) => (is(p, 'mouse', 'Wireless') ? 3 : is(p, 'mouse') ? 1 : 0) },
  { q: 'ergonomic mouse', note: 'ergonomic mice first; an ergonomic chair is not an answer', grade: (p) => (is(p, 'mouse', 'Ergonomic') ? 3 : is(p, 'mouse') ? 1 : 0) },
  { q: 'ergonomic office chair', note: 'ergonomic chairs first, other chairs next', grade: (p) => (is(p, 'office-chair', 'Ergonomic') ? 3 : is(p, 'office-chair') ? 2 : 0) },
  { q: 'standing desk', note: 'sit-stand desks, all of them', grade: (p) => (is(p, 'standing-desk') ? 3 : 0) },
  { q: 'desk lamp', note: 'desk lamps; the LED lamp variant is the same product', grade: (p) => (is(p, 'desk-lamp') ? 3 : 0) },
  { q: 'led lamp', note: 'the same lamps', grade: (p) => (is(p, 'desk-lamp') ? 3 : 0) },
  { q: 'backpack', note: 'every backpack', grade: (p) => (is(p, 'backpack') ? 3 : 0) },
  { q: 'rucksack', note: 'a backpack by another name', grade: (p) => (is(p, 'backpack') ? 3 : 0) },
  { q: 'black backpack', note: 'black first, other colours related', grade: (p) => (is(p, 'backpack') && p.color === 'black' ? 3 : is(p, 'backpack') ? 1 : 0) },
  { q: 'hiking backpack', note: 'hiking packs first; hiking boots are not an answer', grade: (p) => (is(p, 'backpack', 'Hiking') ? 3 : is(p, 'backpack') ? 1 : 0) },
  { q: 'waterproof bluetooth speaker', note: 'waterproof speakers first, other speakers related', grade: (p) => (is(p, 'speaker', 'Waterproof') ? 3 : is(p, 'speaker') ? 1 : 0) },
  { q: 'espresso machine', note: 'espresso machines; a drip coffee maker is related', grade: (p) => (is(p, 'espresso-machine') ? 3 : is(p, 'coffee-maker') ? 1 : 0) },
  { q: 'coffee maker', note: 'drip makers; an espresso machine is related', grade: (p) => (is(p, 'coffee-maker') ? 3 : is(p, 'espresso-machine') ? 1 : 0) },
  { q: 'electric kettle', note: 'kettles', grade: (p) => (is(p, 'kettle') ? 3 : 0) },
  { q: 'glass blender', note: 'glass jar first; a glass kettle is not an answer', grade: (p) => (is(p, 'blender', 'Glass') ? 3 : is(p, 'blender') ? 1 : 0) },
  { q: 'insulated water bottle', note: 'titled insulated first, other bottles next', grade: (p) => (is(p, 'water-bottle') ? (/insulated/i.test(p.title) ? 3 : 2) : 0) },
  { q: 'yoga mat', note: 'yoga mats', grade: (p) => (is(p, 'yoga-mat') ? 3 : 0) },
  { q: 'adjustable dumbbells', note: 'titled adjustable first, any dumbbell set next', grade: (p) => (is(p, 'dumbbells') ? (/adjustable/i.test(p.title) ? 3 : 2) : 0) },
  { q: '2 person tent', note: 'two person tents first, other tents related', grade: (p) => (is(p, 'tent', '2-Person') ? 3 : is(p, 'tent') ? 1 : 0) },
  { q: 'winter sleeping bag', note: 'winter bags first, other bags related', grade: (p) => (is(p, 'sleeping-bag', 'Winter') ? 3 : is(p, 'sleeping-bag') ? 1 : 0) },
  { q: 'aurora laptop', note: 'the brand and the type together', grade: (p) => (p.brand === 'Aurora' && is(p, 'laptop') ? 3 : is(p, 'laptop') ? 1 : 0) },
  { q: 'kestrel tent', note: 'the brand and the type together', grade: (p) => (p.brand === 'Kestrel' && is(p, 'tent') ? 3 : is(p, 'tent') ? 1 : 0) },
  { q: 'headphnes', note: 'typo for headphones', grade: (p) => (is(p, 'headphones') ? 3 : 0) },
  { q: 'kettel', note: 'typo for kettle', grade: (p) => (is(p, 'kettle') ? 3 : 0) },
  { q: 'backpak', note: 'typo for backpack', grade: (p) => (is(p, 'backpack') ? 3 : 0) },
  { q: 'sneekers', note: 'typo for sneakers', grade: (p) => (is(p, 'sneakers') ? 3 : 0) },
  { q: 'keybord', note: 'typo for keyboard', grade: (p) => (is(p, 'keyboard') ? 3 : 0) },
];

/** The stock rule: the same product out of stock is worth one grade less. */
export function gradeOf(j: Judgment, p: Product): number {
  const g = j.grade(p);
  return g > 0 && !p.in_stock ? g - 1 : g;
}
