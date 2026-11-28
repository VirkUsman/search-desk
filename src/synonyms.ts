// Applied at search time only, so changing this list never needs a reindex.
// Solr style rules: "a, b" is two way, "a => b" rewrites a to b.
export const SYNONYMS: string[] = [
  'sneakers, trainers, kicks',
  'earbuds, earphones',
  'laptop, notebook',
  'led lamp, desk lamp',
  'backpack, rucksack',
  'monitor, display, screen',
  'tv, television',
  'mouse, mice',
  'espresso machine, espresso maker',
  'coffee maker, coffee machine',
  'kettle, electric kettle',
  'sleeping bag, sleepingbag',
  'rain jacket, raincoat, shell jacket',
  'standing desk, sit stand desk',
  'dumbbells, dumbbell',
  'speaker, bluetooth speaker',
];
