// Finding a product's size by its name. Two sources, and each result says which it is:
//  - a short list kept here, of outside sizes that are close but not measured by us ("about");
//  - Open Food Facts, a free and open database of groceries. It knows how much a pack holds, not how big
//    it is, so that size is worked out from the amount ("estimated").
import { VOLUME_UNITS, shapeFor } from './size.js';

const INCH = 0.0254;
const round = (d, h, look) => ({ shape: 'cylinder', diameter: d * INCH, height: h * INCH, ...(look ? { look } : {}) });
const box = (l, w, h) => ({ shape: 'box', length: l * INCH, width: w * INCH, height: h * INCH });

// Outside sizes in inches. Heights of the Owala bottles are the maker's; the rest are typical figures.
export const PRODUCTS = [
  { name: 'Owala FreeSip 19 oz', item: round(2.9, 9.88, 'flask'), holds: [19, 'floz'] },
  { name: 'Owala FreeSip 24 oz', item: round(3.2, 10.68, 'flask'), holds: [24, 'floz'] },
  { name: 'Owala FreeSip 32 oz', item: round(3.6, 10.66, 'flask'), holds: [32, 'floz'] },
  { name: 'Owala FreeSip 40 oz', item: round(3.9, 11.64, 'flask'), holds: [40, 'floz'] },
  { name: 'Owala FreeSip Sway 30 oz', item: round(3.7, 10.9, 'tumbler'), holds: [30, 'floz'], words: 'swing tumbler' },
  { name: 'Stanley Quencher 40 oz', item: round(3.9, 12.3, 'tumbler'), holds: [40, 'floz'] },
  { name: 'Stanley Quencher 30 oz', item: round(3.9, 9.9, 'tumbler'), holds: [30, 'floz'] },
  { name: 'YETI Rambler 20 oz tumbler', item: round(3.5, 6.9, 'tumbler'), holds: [20, 'floz'] },
  { name: 'YETI Rambler 30 oz tumbler', item: round(4, 7.9, 'tumbler'), holds: [30, 'floz'] },
  { name: 'Hydro Flask 32 oz wide mouth', item: round(3.6, 9.4, 'flask'), holds: [32, 'floz'] },
  { name: 'Nalgene 32 oz wide mouth', item: round(3.5, 8.25, 'flask'), holds: [32, 'floz'] },
  { name: 'Fage Total yogurt 5.3 oz cup', item: round(3.7, 2.2, 'deli'), holds: [5.3, 'floz'], words: 'greek yoghurt' },
  { name: 'Fage Total yogurt 16 oz tub', item: round(4.6, 3.2, 'deli'), holds: [16, 'floz'], words: 'greek yoghurt' },
  { name: 'Fage Total yogurt 32 oz tub', item: round(4.6, 5.4, 'deli'), holds: [32, 'floz'], words: 'greek yoghurt' },
  { name: 'Chobani yogurt 5.3 oz cup', item: round(3, 3.2, 'cup'), holds: [5.3, 'floz'], words: 'greek yoghurt' },
  { name: 'Ice cream pint', item: round(3.9, 4.1, 'cup'), holds: [16, 'floz'], words: 'ben jerry haagen dazs' },
  { name: 'Soda can 12 oz', item: round(2.6, 4.83), holds: [12, 'floz'], words: 'coke pepsi seltzer beer la croix' },
  { name: 'Slim can 12 oz', item: round(2.25, 6.1), holds: [12, 'floz'], words: 'seltzer white claw michelob' },
  { name: 'Tall can 16 oz', item: round(2.6, 6.2), holds: [16, 'floz'], words: 'beer energy drink monster tallboy' },
  { name: 'Red Bull 8.4 oz can', item: round(2.1, 5.3), holds: [8.4, 'floz'], words: 'energy drink' },
  { name: 'Soda bottle 20 oz', item: round(2.9, 8.9, 'bottle'), holds: [20, 'floz'], words: 'coke pepsi sprite' },
  { name: 'Wine bottle 750 mL', item: round(3, 11.8, 'bottle'), holds: [750, 'ml'], unit: 'ml' },
  { name: 'Soup can 10.75 oz', item: round(2.6, 4), holds: [10.75, 'floz'], words: 'campbell condensed' },
  { name: 'Tuna can 5 oz', item: round(3.4, 1.5), holds: [5, 'floz'] },
  { name: 'Pringles can', item: round(3, 10.5), words: 'chips crisps' },
  { name: 'Half gallon carton', item: box(3.75, 3.75, 9.5), holds: [64, 'floz'], words: 'milk juice oat' },
  { name: 'Gallon milk jug', item: box(6, 6, 10), holds: [1, 'gal'], unit: 'gal' },
  { name: 'Cereal box, family size', item: box(9.5, 3, 12.5), words: 'cheerios' },
];

const fold = (text) => String(text ?? '').toLowerCase().normalize('NFD').replace(/[^a-z0-9. ]+/g, ' ');

// The list's products that have every word typed, best first. Nothing typed finds nothing.
export function findProducts(query, list = PRODUCTS) {
  const words = fold(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  return list
    .map((product) => {
      const name = fold(product.name);
      const all = `${name} ${fold(product.words)}`;
      if (!words.every((word) => all.includes(word))) return null;
      return { product, score: words.filter((word) => name.includes(word)).length };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .map(({ product }) => ({ id: 'found', name: product.name, item: { ...product.item }, sure: 'about', ...(product.holds ? { holds: product.holds } : {}), ...(product.unit ? { unit: product.unit } : {}) }));
}

// "5.3oz", "380 g", "6 x 125 g", "1,5 L", "170": what one pack holds, in cubic meters. A weight counts as
// that much water, which is near enough for food that is mostly water. Null when it can't be read.
const AMOUNTS = {
  ml: 1e-6, cl: 1e-5, dl: 1e-4, l: 1e-3, g: 1e-6, kg: 1e-3,
  oz: VOLUME_UNITS.floz.cubicMeters, floz: VOLUME_UNITS.floz.cubicMeters, lb: 16 * VOLUME_UNITS.floz.cubicMeters,
};
export function parseQuantity(text) {
  const one = String(text ?? '').toLowerCase().split(/[x×*]/).pop(); // "6 x 125 g": one of the six
  const found = /(\d+(?:[.,]\d+)?)\s*(fl\.?\s*oz|ml|cl|dl|l|kg|g|oz|lbs?)?\b/.exec(one);
  if (!found) return null;
  const unit = (found[2] ?? 'g').replace(/[. ]/g, '').replace(/^lbs$/, 'lb');
  const cubicMeters = Number(found[1].replace(',', '.')) * AMOUNTS[unit];
  return cubicMeters > 0 && cubicMeters <= 0.02 ? cubicMeters : null; // 20 L: past that it is not a pack
}

const DRINK = /water|soda|cola|juice|drink|beverage|milk|sauce|oil|ketchup|wine|beer|syrup|vinegar|tea|coffee|smoothie|kefir/;
const SPOON = /yog|skyr|cream|dip|hummus|pudding|cottage|quark|custard|ice-cream|dessert|spread|butter|jam|honey/;

// A product as Open Food Facts lists it, turned into a size. The outline is a guess from what kind of
// thing it is: a drink is a bottle, something spooned is a cup or a tub, anything else a box.
export function fromListing(listing) {
  const cubicMeters = parseQuantity(listing?.quantity);
  const title = String(listing?.product_name ?? '').trim();
  if (!cubicMeters || !title) return null;
  const brand = String([listing.brands].flat()[0] ?? '').replace(/^\w\w:/, '').split(',')[0].trim();
  const kind = fold(`${title} ${[listing.categories_tags].flat().join(' ')}`).replace(/ /g, '-');
  const start = SPOON.test(kind)
    ? { shape: 'cylinder', diameter: 1, height: 1, look: cubicMeters < 3e-4 ? 'cup' : 'deli' }
    : DRINK.test(kind)
      ? { shape: 'cylinder', diameter: 1, height: 1, look: 'bottle' }
      : box(3, 1, 4);
  // Dry goods in a box are mostly air: about half as heavy as water for their size.
  const item = shapeFor(start, start.shape === 'box' ? cubicMeters * 2 : cubicMeters);
  const starts = brand && !fold(title).includes(fold(brand));
  const amount = String(listing.quantity).trim();
  const name = `${starts ? `${brand[0].toUpperCase()}${brand.slice(1)} ` : ''}${title}`.slice(0, 40 - amount.length - 1).trim();
  return { id: 'found', name: `${name} ${amount}`, item, sure: 'estimated', amount };
}

export const SEARCH_URL = 'https://search.openfoodfacts.org/search';

// Asks Open Food Facts. Only the words typed are sent. Products with no readable amount are left out.
export async function lookUp(query, fetcher = fetch) {
  const url = `${SEARCH_URL}?${new URLSearchParams({ q: query, page_size: '30', fields: 'product_name,brands,quantity,categories_tags' })}`;
  const response = await fetcher(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error(`Open Food Facts answered ${response.status}`);
  const seen = new Set();
  return ((await response.json()).hits ?? []).map(fromListing).filter((one) => one && !seen.has(one.name) && seen.add(one.name)).slice(0, 12);
}

// What a result's small print says, so an estimate is never taken for a measurement.
export const sureWords = (found) => (found.sure === 'estimated'
  ? `Estimated from the amount (${found.amount}), not measured`
  : 'About this size');
