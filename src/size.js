// Sizes, units and words. No drawing here, so it can be tested without a browser.
// Every length is in meters.

export const UNITS = {
  in: { meters: 0.0254, label: 'in', step: 0.25, grid: 0.0254, gridBold: 12, gridLabel: '1 in' },
  cm: { meters: 0.01, label: 'cm', step: 0.5, grid: 0.01, gridBold: 10, gridLabel: '1 cm' },
};

const FL_OZ = 2.95735295625e-5; // one US fluid ounce in cubic meters

export const toMeters = (value, unit) => value * UNITS[unit].meters;

// A number for an input field: quarter inches, or half centimeters at the finest.
export function fromMeters(meters, unit) {
  const value = meters / UNITS[unit].meters;
  return unit === 'in' ? Math.round(value * 8) / 8 : Math.round(value * 10) / 10;
}

const FRACTIONS = ['', '1/8', '1/4', '3/8', '1/2', '5/8', '3/4', '7/8'];

// "7 1/2 in" or "19 cm".
export function formatLength(meters, unit) {
  if (unit === 'cm') {
    const cm = Math.round(meters * 1000) / 10;
    return `${cm} cm`;
  }
  const eighths = Math.round((meters / 0.0254) * 8);
  const whole = Math.floor(eighths / 8);
  const part = FRACTIONS[eighths % 8];
  return `${[whole || !part ? whole : '', part].filter((x) => x !== '').join(' ')} in`;
}

// An item is { shape: 'box', length, width, height } or { shape: 'cylinder', diameter, height }.
export function footprint(item) {
  // A burrito lies down: its "height" is its length along the counter.
  if (lookOf(item) === 'burrito') return { w: item.height, d: item.diameter, h: item.diameter };
  return item.shape === 'cylinder'
    ? { w: item.diameter, d: item.diameter, h: item.height }
    : { w: item.length, d: item.width, h: item.height };
}

// How the item is drawn, by shape. It keeps its outside size whatever it looks like. The first is plain.
export const LOOKS = {
  box: [{ id: 'plain', name: 'Plain box' }, { id: 'takeout', name: 'Takeout box' }],
  cylinder: [{ id: 'plain', name: 'Plain cylinder' }, { id: 'deli', name: 'Deli cup' }, { id: 'bottle', name: 'Bottle' }, { id: 'flask', name: 'Insulated bottle' }, { id: 'tumbler', name: 'Tumbler' }, { id: 'cup', name: 'Cup' }, { id: 'burrito', name: 'Burrito' }],
};
// An item's look, or plain when it names none or one its shape does not have.
export const lookOf = (item) => (LOOKS[item.shape]?.some((look) => look.id === item.look) ? item.look : 'plain');

export function volume(item) {
  return item.shape === 'cylinder'
    ? Math.PI * (item.diameter / 2) ** 2 * item.height
    : item.length * item.width * item.height;
}

export const flOz = (cubicMeters) => cubicMeters / FL_OZ;
export const milliliters = (cubicMeters) => cubicMeters * 1e6;

// "Holds up to 58 fl oz (1.7 L)": the shape with straight, paper-thin walls, filled to the brim.
export function formatVolume(cubicMeters) {
  const oz = flOz(cubicMeters);
  const ml = milliliters(cubicMeters);
  const ounces = oz >= 10 ? Math.round(oz) : Math.round(oz * 10) / 10;
  const metric = ml >= 1000 ? `${Math.round(ml / 100) / 10} L` : `${Math.round(ml)} mL`;
  return `${ounces} fl oz (${metric})`;
}

const PAPER = 0.0003; // the thickness of a sheet of card or a sticker
const inches = (l, w, h) => ({ shape: 'box', length: l * 0.0254, width: w * 0.0254, height: h * 0.0254, look: 'takeout' });
const sheet = (l, w) => ({ shape: 'box', length: l * 0.0254, width: w * 0.0254, height: PAPER });
const bare = (l, w, h) => ({ shape: 'box', length: l * 0.0254, width: w * 0.0254, height: h * 0.0254 });
const round = (d, h, look) => ({ shape: 'cylinder', diameter: d * 0.0254, height: h * 0.0254, ...(look ? { look } : {}) });

// Outside sizes of common containers. They vary by maker, so these are starting points. `holds` is what
// the maker says it holds: less than a plain box or cylinder of the outside size, since a real one
// tapers, has walls and a rim, and is not filled to the brim.
export const PRESETS = [
  { id: 'meal-22', name: '22 oz meal prep container', item: inches(7.25, 4.75, 1.75), holds: [22, 'floz'] },
  { id: 'meal-28', name: '28 oz meal prep container', item: inches(8.75, 6, 1.5), holds: [28, 'floz'] },
  { id: 'meal-38', name: '38 oz meal prep container', item: inches(8.75, 6, 2.25), holds: [38, 'floz'] },
  { id: 'deli-8', name: '8 oz deli cup', item: round(4.5, 1.75, 'deli'), holds: [8, 'floz'] },
  { id: 'deli-16', name: '16 oz deli cup', item: round(4.5, 3, 'deli'), holds: [16, 'floz'] },
  { id: 'deli-32', name: '32 oz deli cup', item: round(4.5, 5.5, 'deli'), holds: [32, 'floz'] },
  { id: 'jar-pint', name: 'Pint jar', item: round(3.25, 5.25), holds: [16, 'floz'] },
  { id: 'jar-quart', name: 'Quart jar', item: round(3.75, 7), holds: [32, 'floz'] },
  { id: 'bottle-500', name: 'Water bottle, 16.9 oz', item: round(2.6, 8.1, 'bottle'), holds: [16.9, 'floz'] },
  { id: 'bottle-2l', name: '2 liter bottle', item: round(4.3, 12.3, 'bottle'), holds: [2, 'l'], unit: 'l' },
  { id: 'flask-24', name: '24 oz insulated bottle', item: round(3.2, 10.7, 'flask'), holds: [24, 'floz'] },
  { id: 'tumbler-30', name: '30 oz tumbler', item: round(3.7, 10.9, 'tumbler'), holds: [30, 'floz'] },
  { id: 'tumbler-40', name: '40 oz tumbler', item: round(3.9, 12.3, 'tumbler'), holds: [40, 'floz'] },
  { id: 'cup-12', name: '12 oz cup', item: round(3.2, 4.3, 'cup'), holds: [12, 'floz'] },
  { id: 'cup-16', name: '16 oz cup', item: round(3.5, 4.75, 'cup'), holds: [16, 'floz'] },
  { id: 'burrito', name: 'Burrito', item: round(2.75, 6.5, 'burrito') },
  // Large things hold gallons and come with a carry-on bag: a soda can beside a bin tells little.
  { id: 'bucket-5', name: '5 gallon bucket', item: round(10.9, 13.4), holds: [5, 'gal'], with: ['bag'], unit: 'gal' },
  { id: 'bin-22', name: '22 gallon bin', item: bare(26, 15.5, 12.6), holds: [22, 'gal'], with: ['bag'], unit: 'gal' },
  { id: 'tote-27', name: '27 gallon tote', item: bare(28, 17, 13.1), holds: [27, 'gal'], with: ['bag'], unit: 'gal' },
  // Paper things lie flat. `with` names the things to show beside one when it is picked: a bank card,
  // since nearly everyone knows its size.
  { id: 'sticker-2', name: 'Sticker, 2 × 2 in', item: sheet(2, 2), with: ['card'] },
  { id: 'sticky-3', name: 'Sticky note, 3 × 3 in', item: sheet(3, 3), with: ['card'] },
  { id: 'business-card', name: 'Business card', item: sheet(3.5, 2), with: ['card'] },
  { id: 'index-3x5', name: 'Index card, 3 × 5 in', item: sheet(5, 3), with: ['card'] },
  { id: 'photo-4x6', name: 'Photo, 4 × 6 in', item: sheet(6, 4), with: ['card'] },
  { id: 'half-letter', name: 'Half letter, 5 1/2 × 8 1/2 in', item: sheet(8.5, 5.5), with: ['card'] },
];

// An item this thin is a sheet: it is sized by length and width alone, and compared by them.
export const isFlat = (item) => item.shape === 'box' && item.height < 0.003;

// `ink` is the color of its name in the words, by day and by night; its model lights up in the same color.
// Things most people can picture. `flat` ones lie on the counter, so they are compared by length, not height.
export const THINGS = [
  { id: 'can', name: 'Soda can', a: 'a soda can', w: 0.066, d: 0.066, h: 0.122, ink: ['#b3261e', '#ff8a7a'] },
  { id: 'hand', name: 'Hand', a: 'a hand', w: 0.1, d: 0.189, h: 0.025, flat: true, ink: ['#8a5a2b', '#f0c594'] },
  { id: 'card', name: 'Bank card', a: 'a bank card', w: 0.0856, d: 0.054, h: 0.0008, flat: true, ink: ['#136f84', '#5fd4e0'] },
  { id: 'phone', name: 'Phone', a: 'a phone', w: 0.072, d: 0.15, h: 0.008, flat: true, ink: ['#5b45c9', '#c3b0ff'] },
  { id: 'plate', name: 'Dinner plate', a: 'a dinner plate', w: 0.267, d: 0.267, h: 0.025, flat: true, ink: ['#7a4a6b', '#f3b6dc'] },
  { id: 'paper', name: 'Letter paper', a: 'a sheet of letter paper', w: 0.2159, d: 0.2794, h: 0.0002, flat: true, ink: ['#2a6a3c', '#a5e3b0'] },
  { id: 'burrito', name: 'Burrito', a: 'a burrito', w: 0.165, d: 0.07, h: 0.062, flat: true, ink: ['#8a4b14', '#f2b56b'] },
  { id: 'bag', name: 'Carry-on bag', a: 'a carry-on bag', w: 0.356, d: 0.229, h: 0.559, ink: ['#2f5d50', '#8fd6bf'] },
];

export const HAND_LENGTH = 0.189; // an average adult hand, wrist crease to fingertip

// The hand grows and shrinks with its length; everything else has one size.
export function sizedThing(thing, handLength = HAND_LENGTH) {
  if (thing.id !== 'hand') return thing;
  const scale = handLength / HAND_LENGTH;
  return { ...thing, w: thing.w * scale, d: thing.d * scale, h: thing.h * scale, scale };
}

// Where each one stands in a row, left to right, the item first. x is its center; the row is centered on 0.
export function layout(item, things, gap = 0.03) {
  const widths = [footprint(item).w, ...things.map((thing) => thing.w)];
  const total = widths.reduce((sum, w) => sum + w, 0) + gap * (widths.length - 1);
  let left = -total / 2;
  const xs = widths.map((w) => {
    const x = left + w / 2;
    left += w + gap;
    return x;
  });
  const sizes = [footprint(item), ...things];
  return {
    xs,
    width: total,
    depth: Math.max(...sizes.map((s) => s.d)),
    height: Math.max(...sizes.map((s) => s.h)),
  };
}

const PARTS = [[0.25, 'a quarter'], [1 / 3, 'a third'], [0.5, 'half'], [2 / 3, 'two thirds'], [0.75, 'three quarters']];

// How one length compares to another, ready for "… as tall": "about", "half", "2 times", "1.5 times".
export function ratioWords(ratio) {
  if (ratio >= 0.9 && ratio < 1.15) return 'about';
  if (ratio >= 1.15) {
    const times = ratio >= 10 ? Math.round(ratio) : Math.max(1.5, Math.round(ratio * 2) / 2);
    return `${times} times`;
  }
  if (ratio < 0.19) return 'much less than a quarter';
  return PARTS.reduce((best, part) => (Math.abs(part[0] - ratio) < Math.abs(best[0] - ratio) ? part : best))[1];
}

const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

// The same sentences in pieces, so the page can color them: { text, kind } where kind is 'thing' (the
// thing's name, with its id), 'amount' ("3 times", "half", "about") or nothing for the plain words.
export function compareParts(item, thing) {
  const size = footprint(item);
  const long = Math.max(size.w, size.d);
  const short = Math.min(size.w, size.d);
  // A sheet has no height worth comparing: beside something upright, its length goes against that height.
  const [first, second, firstWord, secondWord] = thing.flat
    ? [long / Math.max(thing.w, thing.d), short / Math.min(thing.w, thing.d), 'long', 'wide']
    : isFlat(item) ? [long / thing.h, short / Math.max(thing.w, thing.d), 'long', 'wide']
    : [size.h / thing.h, long / Math.max(thing.w, thing.d), 'tall', 'wide'];
  return [
    { text: capitalize(ratioWords(first)), kind: 'amount' },
    { text: ` as ${firstWord} as ` },
    { text: thing.a, kind: 'thing', id: thing.id },
    { text: ', and ' },
    { text: ratioWords(second), kind: 'amount' },
    { text: ` as ${secondWord}.` },
  ];
}

const join = (parts) => parts.map((part) => part.text).join('');

// "Half as tall as a soda can, and 3 times as wide."
export const compare = (item, thing) => join(compareParts(item, thing));

// Reads what a person typed; null when it isn't a size.
export function parseLength(text, unit) {
  const value = Number(String(text).trim().replace(',', '.'));
  if (!Number.isFinite(value) || value <= 0) return null;
  const meters = toMeters(value, unit);
  return meters > 3 ? null : meters;
}

// --- Sizing by what it holds ---

export const VOLUME_UNITS = {
  floz: { cubicMeters: FL_OZ, label: 'fl oz' },
  ml: { cubicMeters: 1e-6, label: 'mL' },
  l: { cubicMeters: 1e-3, label: 'L' },
  cup: { cubicMeters: FL_OZ * 8, label: 'cups' },
  qt: { cubicMeters: FL_OZ * 32, label: 'quarts' },
  gal: { cubicMeters: FL_OZ * 128, label: 'gal' },
};

const VOLUME_WORDS = {
  floz: ['oz', 'floz', 'ounce', 'ounces', 'fluidounce', 'fluidounces'],
  ml: ['ml', 'milliliter', 'milliliters', 'millilitre', 'millilitres', 'cc'],
  l: ['l', 'liter', 'liters', 'litre', 'litres'],
  cup: ['c', 'cup', 'cups'],
  qt: ['qt', 'qts', 'quart', 'quarts'],
  gal: ['gal', 'gals', 'gallon', 'gallons'],
};

// Reads "22oz", "22 fl. oz", "650 ml", "1,5 L" or a bare "22" (then in `unit`).
// Returns { cubicMeters, unit }, or null when it isn't a volume.
export function parseVolume(text, unit = 'floz') {
  const found = /^\s*(\d*[.,]?\d+)\s*([a-z. ]*)$/i.exec(String(text));
  if (!found) return null;
  const amount = Number(found[1].replace(',', '.'));
  const word = found[2].toLowerCase().replace(/[. ]/g, '');
  const named = word ? Object.keys(VOLUME_WORDS).find((key) => VOLUME_WORDS[key].includes(word)) : unit;
  if (!named || !(amount > 0)) return null;
  const cubicMeters = amount * VOLUME_UNITS[named].cubicMeters;
  return cubicMeters > 0.2 ? null : { cubicMeters, unit: named }; // 200 L: past that it is no container
}

// A number for the "Holds" field.
export function fromVolume(cubicMeters, unit) {
  const amount = cubicMeters / VOLUME_UNITS[unit].cubicMeters;
  const places = amount >= 100 ? 0 : amount >= 10 ? 1 : 2;
  return Number(amount.toFixed(places));
}

// The same shape and proportions, grown or shrunk until it holds this much.
// A takeout box or a deli cup holds less than a plain shape of its outside size: it tapers, has walls and
// a rim. These shares come from the common sizes above (a 16 oz deli cup, a 22 oz meal prep container).
const FILL = { deli: 0.6, takeout: 0.62, bottle: 0.72, cup: 0.63, tumbler: 0.5, flask: 0.5 };
// The looks that come in set proportions, so an amount gives the shape and not only its scale.
export const formed = (look) => look in FILL;
export const fillOf = (item) => FILL[lookOf(item)] ?? 1;
// What the item holds, as opposed to volume(), the space its outside takes.
export const capacity = (item) => volume(item) * fillOf(item);

// The item resized to hold an amount. A deli cup and a takeout box take the proportions such containers
// really come in, whatever was there before: deli cups share one lid, about 4 1/2 in across, and differ
// in height; meal prep boxes come in two footprints and differ in depth. Past the sizes that are sold,
// the whole shape grows or shrinks. Anything else keeps its own proportions.
export function shapeFor(item, cubicMeters) {
  const inch = 0.0254;
  const look = lookOf(item);
  const outside = cubicMeters / fillOf(item);
  // A base of fixed outline whose height takes up the amount, kept between a least and a most.
  const stand = (flat, area, least, most) => {
    const height = outside / area;
    const within = Math.min(most, Math.max(least, height));
    const grown = Math.cbrt(height / within); // 1 inside the range
    return Object.fromEntries(Object.entries({ ...flat, height: within }).map(([key, value]) => [key, typeof value === 'number' ? value * grown : value]));
  };
  if (look === 'deli') {
    const across = 4.5 * inch;
    return stand({ shape: 'cylinder', diameter: across, look }, Math.PI * (across / 2) ** 2, 1 * inch, 6.5 * inch);
  }
  if (look === 'takeout') {
    const [large, small] = [[8.75, 6], [7.25, 4.75]].map(([length, width]) => ({ shape: 'box', length: length * inch, width: width * inch, look }));
    const big = outside >= large.length * large.width * 1.45 * inch;
    return big ? stand(large, large.length * large.width, 1.45 * inch, 3 * inch) : stand(small, small.length * small.width, 1 * inch, 2.4 * inch);
  }
  // A bottle and a cup each keep one outline at every size: a half liter water bottle's, a party cup's.
  if (look === 'bottle') return scaleToVolume({ shape: 'cylinder', diameter: 2.6 * inch, height: 8.1 * inch, look }, outside);
  // Insulated ones have double walls and a wide lid, so they hold half their outside. A bottle of that
  // kind is straight and slim; a tumbler is wider up top and narrows to a foot that fits a cup holder.
  if (look === 'flask') return scaleToVolume({ shape: 'cylinder', diameter: 3.2 * inch, height: 10.7 * inch, look }, outside);
  if (look === 'tumbler') return scaleToVolume({ shape: 'cylinder', diameter: 3.7 * inch, height: 10.9 * inch, look }, outside);
  if (look === 'cup') return scaleToVolume({ shape: 'cylinder', diameter: 3.5 * inch, height: 4.75 * inch, look }, outside);
  return scaleToVolume(item, cubicMeters);
}

export function scaleToVolume(item, cubicMeters) {
  const factor = Math.cbrt(cubicMeters / volume(item));
  const scaled = { shape: item.shape };
  for (const key of Object.keys(item)) scaled[key] = typeof item[key] === 'number' ? item[key] * factor : item[key];
  return scaled;
}

// After the person changed `key`, change the rest so it still holds the same. A new width or length
// changes the height; a new height changes how wide it is, keeping the outline's proportions.
export function keepVolume(item, key, cubicMeters) {
  if (item.shape === 'cylinder') {
    return key === 'height'
      ? { ...item, diameter: 2 * Math.sqrt(cubicMeters / (Math.PI * item.height)) }
      : { ...item, height: cubicMeters / (Math.PI * (item.diameter / 2) ** 2) };
  }
  if (key !== 'height') return { ...item, height: cubicMeters / (item.length * item.width) };
  const factor = Math.sqrt(cubicMeters / volume(item));
  return { ...item, length: item.length * factor, width: item.width * factor };
}

// --- Beside or inside ---


// Whether a thing fits inside the item standing as drawn, turned any way on the floor. Returns '' when it
// fits, or what stops it: 'tall' or 'wide'.
export function misfit(item, thing) {
  const size = footprint(item);
  if (thing.h > size.h + 1e-9) return 'tall';
  const round = thing.id === 'can' || thing.id === 'plate';
  if (item.shape === 'cylinder') {
    const across = round ? thing.w : Math.hypot(thing.w, thing.d);
    return across > size.w + 1e-9 ? 'wide' : '';
  }
  const [long, short] = [Math.max(size.w, size.d), Math.min(size.w, size.d)];
  const fits = Math.max(thing.w, thing.d) <= long + 1e-9 && Math.min(thing.w, thing.d) <= short + 1e-9;
  return fits ? '' : 'wide';
}

export function fitParts(item, thing) {
  const why = misfit(item, thing);
  const name = { text: capitalize(thing.a), kind: 'thing', id: thing.id };
  return why
    ? [name, { text: ' is ' }, { text: `too ${why}`, kind: 'amount' }, { text: ' to fit inside.' }]
    : [name, { text: ' ' }, { text: 'fits', kind: 'amount' }, { text: ' inside.' }];
}

// "A soda can fits inside." or "A soda can is too tall to fit inside."
export const fitWords = (item, thing) => join(fitParts(item, thing));

export const GRIP_MAX = 0.11; // the widest cylinder a hand is drawn wrapped around
export const GRIP_MIN_HEIGHT = 0.06; // and the shortest: a lid or a puck lies on the palm instead

// Where everything goes. `placement` is 'beside' (a row, the item first) or 'inside' (the things stand in
// the item; the hand wraps around a cylinder it can grip, and otherwise lies under the item, palm up).
// Returns the item's and each thing's place, each thing's pose, and the size of the whole.
// `handPose` is 'auto', or the person's own choice of 'grip' or 'palm'. Only a cylinder can be gripped.
// What a sheet lies on when it is placed "inside": a card or a phone stays beside it, to compare edges.
const lowThing = (thing) => thing.id === 'paper' || thing.id === 'plate';

export function arrange(item, things, placement = 'beside', handPose = 'auto', gap = 0.03, pinch = 'top') {
  const size = footprint(item);
  const holder = things.find((thing) => thing.id === 'hand');
  if (placement === 'inside' && isFlat(item) && holder) {
    // A sheet is held up, standing, pinched at its top edge or its side. The rest stay on the counter beside it.
    const scale = holder.scale ?? 1;
    const others = things.filter((thing) => thing.id !== 'hand');
    const row = layout(item, others, gap);
    const places = new Map(others.map((thing, index) => [thing.id, { x: row.xs[index + 1], y: 0, z: 0, pose: 'flat' }]));
    const lift = 0.02;
    const side = pinch === 'side';
    const bite = Math.min(0.016 * scale, (side ? size.w : size.d) * 0.4); // how far in from the edge the pinch is
    places.set('hand', side
      ? { x: row.xs[0] - size.w / 2 + bite, y: lift + size.d / 2, z: 0, pose: 'pinch-side' }
      : { x: row.xs[0], y: lift + size.d - bite, z: 0, pose: 'pinch-top' });
    return {
      item: { x: row.xs[0], y: lift, upright: true },
      things: things.map((thing) => places.get(thing.id)),
      width: row.width + (side ? 0.1 * scale : 0),
      depth: Math.max(row.depth, 0.14 * scale),
      height: side ? Math.max(lift + size.d, lift + size.d / 2 + 0.06 * scale) : lift + size.d + 0.06 * scale,
    };
  }
  if (placement === 'inside' && isFlat(item)) {
    // A sheet with letter paper or a plate lies on top of it.
    const under = things.length === 1 && lowThing(things[0]) ? things[0] : null;
    if (!under) return arrange(item, things, 'beside', handPose, gap);
    return {
      item: { x: 0, y: under.id === 'plate' ? under.h * 0.5 : under.h + 0.0005 },
      things: [{ x: 0, y: 0, z: 0, pose: 'under' }],
      width: Math.max(size.w, under.w), depth: Math.max(size.d, under.d), height: under.h + size.h,
    };
  }
  if (placement !== 'inside') {
    const row = layout(item, things, gap);
    return {
      item: { x: row.xs[0], y: 0 },
      things: things.map((thing, index) => ({ x: row.xs[index + 1], y: 0, z: 0, pose: 'flat' })),
      width: row.width, depth: row.depth, height: row.height,
    };
  }
  const hand = things.find((thing) => thing.id === 'hand');
  const scale = hand?.scale ?? 1;
  const grippable = item.diameter <= GRIP_MAX * scale && item.height >= GRIP_MIN_HEIGHT * scale;
  const grip = Boolean(hand) && item.shape === 'cylinder' && lookOf(item) !== 'burrito' && handPose !== 'palm' && (handPose === 'grip' || grippable);
  const lift = hand && !grip ? hand.h : 0;
  const others = things.filter((thing) => thing.id !== 'hand');
  const total = others.reduce((sum, thing) => sum + thing.w, 0) + 0.01 * Math.max(0, others.length - 1);
  let left = -total / 2;
  const places = new Map(others.map((thing) => {
    const x = left + thing.w / 2;
    left += thing.w + 0.01;
    return [thing.id, { x, y: lift, z: 0, pose: 'flat' }];
  }));
  if (hand) {
    // Palm up, with the middle of the palm under the middle of the item.
    places.set('hand', grip ? { x: 0, y: 0, z: 0, pose: 'grip' } : { x: -0.009 * scale, y: 0, z: -0.0445 * scale, pose: 'palm' });
  }
  const reach = grip ? 0.07 * scale : 0;
  return {
    item: { x: 0, y: lift },
    things: things.map((thing) => places.get(thing.id)),
    width: Math.max(size.w + reach, total, hand && !grip ? hand.w : 0),
    // The palm is off the hand's middle, so the fingers reach further back than half its length.
    depth: Math.max(size.d + reach, ...others.map((thing) => thing.d), hand && !grip ? hand.d * 1.5 : 0),
    height: lift + Math.max(size.h, ...others.map((thing) => thing.h), grip ? 0.09 * scale : 0),
  };
}

// The line over the picture for one thing, in pieces.
export function describeParts(item, thing, placement, pose) {
  if (placement !== 'inside') return compareParts(item, thing);
  // Nothing fits inside a sheet: held up, it is still compared by its length and width.
  if (isFlat(item)) return [...(pose?.startsWith('pinch') ? [{ text: 'Pinched. ' }] : pose === 'under' ? [{ text: 'Set on it. ' }] : []), ...compareParts(item, thing)];
  if (thing.id !== 'hand') {
    const fit = fitParts(item, thing);
    // A plate or a sheet too big to go inside lies under the item, so the words say that.
    return thing.flat && fit.length > 3 ? [{ text: 'Set on it. ' }, ...compareParts(item, thing)] : fit;
  }
  // "In a hand. …" would name the hand twice; the sentence's own "a hand" is the one to tap.
  return [{ text: pose === 'grip' ? 'Held. ' : 'On the palm. ' }, ...compareParts(item, thing)];
}

export const describe = (item, thing, placement, pose) => join(describeParts(item, thing, placement, pose));

// Slider ends for a length, in the unit's own numbers. They widen when the size is already past them.
export function sliderRange(unit, meters) {
  const [min, max, step] = unit === 'in' ? [0.5, 16, 0.125] : [1, 40, 0.5];
  const value = meters / UNITS[unit].meters;
  return { min, max: Math.max(max, Math.ceil(value * 1.25)), step, value: Math.max(min, Math.round(value / step) * step) };
}

// --- The person's own list of common sizes ---

// A name to offer for a size being saved: "Cylinder, 22 fl oz".
export function suggestName(item, volumeUnit = 'floz') {
  if (isFlat(item)) return `Sheet, ${formatLength(item.length, 'in').replace(' in', '')} × ${formatLength(item.width, 'in')}`;
  const shape = { takeout: 'Takeout box', deli: 'Deli cup', burrito: 'Burrito', bottle: 'Bottle', cup: 'Cup', tumbler: 'Tumbler', flask: 'Insulated bottle' }[lookOf(item)] ?? (item.shape === 'cylinder' ? 'Cylinder' : 'Box');
  return `${shape}, ${fromVolume(capacity(item), volumeUnit)} ${VOLUME_UNITS[volumeUnit].label}`;
}

const sound = (value) => typeof value === 'number' && value > 0 && value <= 3;

// A saved list, checked: anything that could not be drawn is dropped. Null when there is no usable list,
// which means the built-in one.
export function cleanPresets(saved) {
  if (!Array.isArray(saved)) return null;
  return saved.flatMap((preset) => {
    const item = preset?.item;
    const keys = item?.shape === 'cylinder' ? ['diameter', 'height'] : item?.shape === 'box' ? ['length', 'width', 'height'] : null;
    if (!keys || !keys.every((key) => sound(item[key])) || typeof preset.id !== 'string') return [];
    const name = String(preset.name ?? '').trim().slice(0, 40);
    const beside = Array.isArray(preset.with) ? preset.with.filter((id) => THINGS.some((thing) => thing.id === id)) : [];
    return [{
      id: preset.id,
      name: name || suggestName(item),
      item: Object.fromEntries([['shape', item.shape], ...keys.map((key) => [key, item[key]]), ...(lookOf(item) !== 'plain' ? [['look', item.look]] : [])]),
      ...(beside.length ? { with: beside } : {}),
      ...(preset.unit in VOLUME_UNITS ? { unit: preset.unit } : {}),
      ...(Array.isArray(preset.holds) && preset.holds[0] > 0 && preset.holds[1] in VOLUME_UNITS ? { holds: [preset.holds[0], preset.holds[1]] } : {}),
    }];
  });
}

// "7 1/4 × 4 3/4 × 1 3/4 in", for a row in the list.
export function formatSize(item, unit) {
  const keys = item.shape === 'cylinder' ? ['diameter', 'height'] : isFlat(item) ? ['length', 'width'] : ['length', 'width', 'height'];
  const label = ` ${UNITS[unit].label}`;
  return keys.map((key) => formatLength(item[key], unit).replace(label, '')).join(' × ') + label;
}

// How a picture of this shape (width over height) covers a sheet of that shape without stretching: the
// share of the picture shown each way, and where that share starts. The middle is kept.
export function coverCrop(pictureAspect, sheetAspect) {
  const across = Math.min(1, sheetAspect / pictureAspect);
  const up = Math.min(1, pictureAspect / sheetAspect);
  return { repeat: [across, up], offset: [(1 - across) / 2, (1 - up) / 2] };
}

// --- Comparisons and scenes: ready-made ways to look at a size ---

// What stands with the item and how, one tap each, and one thing each so the picture stays clear. A sheet "gripped" is pinched; a wide or long thing
// rides on the palm (see arrange).
export const COMPARISONS = [
  { id: 'can', name: 'Beside a soda can', things: ['can'], placement: 'beside' },
  { id: 'hand', name: 'Beside a hand', things: ['hand'], placement: 'beside' },
  { id: 'grip', name: 'Held in a hand', things: ['hand'], placement: 'inside', handPose: 'grip' },
  { id: 'palm', name: 'Resting on a palm', things: ['hand'], placement: 'inside', handPose: 'palm' },
  { id: 'plate', name: 'On a dinner plate', things: ['plate'], placement: 'inside' },
  { id: 'paper', name: 'On letter paper', things: ['paper'], placement: 'inside' },
  { id: 'card', name: 'Beside a bank card', things: ['card'], placement: 'beside' },
  { id: 'phone', name: 'Beside a phone', things: ['phone'], placement: 'beside' },
  { id: 'alone', name: 'By itself', things: [], placement: 'beside' },
];
// Which comparison a state shows, or -1 when it is one of the person's own making.
export const comparisonAt = ({ things, placement, handPose = 'auto' }) => COMPARISONS.findIndex((one) =>
  one.placement === placement && (one.handPose ?? 'auto') === handPose
  && one.things.length === things.length && one.things.every((id) => things.includes(id)));

// A whole picture at once: a size (a built-in one by id, or its own item) and a comparison.
export const SCENES = [
  { id: 'card-in-hand', name: 'Hand holding a business card', preset: 'business-card', compare: 'grip' },
  { id: 'can-in-hand', name: 'Hand gripping a soda can', item: { shape: 'cylinder', diameter: 0.066, height: 0.122 }, compare: 'grip' },
  { id: 'meal-on-plate', name: 'Meal prep container on a plate', preset: 'meal-22', compare: 'plate' },
  { id: 'deli-by-can', name: 'Deli cup beside a soda can', preset: 'deli-16', compare: 'can' },
  { id: 'burrito-in-hand', name: 'Burrito in a hand', preset: 'burrito', compare: 'grip' },
  { id: 'sticker-on-paper', name: 'Sticker on letter paper', preset: 'sticker-2', compare: 'paper' },
];
// A scene spelled out: its item, the preset it came from ('' for none) and its comparison.
export function sceneParts(scene) {
  const preset = PRESETS.find((one) => one.id === scene.preset);
  return { item: { ...(preset?.item ?? scene.item) }, preset: preset?.id ?? '', comparison: COMPARISONS.find((one) => one.id === scene.compare) };
}
