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
  return item.shape === 'cylinder'
    ? { w: item.diameter, d: item.diameter, h: item.height }
    : { w: item.length, d: item.width, h: item.height };
}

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

const inches = (l, w, h) => ({ shape: 'box', length: l * 0.0254, width: w * 0.0254, height: h * 0.0254 });
const round = (d, h) => ({ shape: 'cylinder', diameter: d * 0.0254, height: h * 0.0254 });

// Outside sizes of common containers. They vary by maker, so these are starting points.
export const PRESETS = [
  { id: 'meal-22', name: '22 oz meal prep container', item: inches(7.25, 4.75, 1.75) },
  { id: 'meal-28', name: '28 oz meal prep container', item: inches(8.75, 6, 1.5) },
  { id: 'meal-38', name: '38 oz meal prep container', item: inches(8.75, 6, 2.25) },
  { id: 'deli-8', name: '8 oz deli cup', item: round(4.5, 1.75) },
  { id: 'deli-16', name: '16 oz deli cup', item: round(4.5, 3) },
  { id: 'deli-32', name: '32 oz deli cup', item: round(4.5, 5.5) },
  { id: 'jar-pint', name: 'Pint jar', item: round(3.25, 5.25) },
  { id: 'jar-quart', name: 'Quart jar', item: round(3.75, 7) },
];

// Things most people can picture. `flat` ones lie on the counter, so they are compared by length, not height.
export const THINGS = [
  { id: 'can', name: 'Soda can', a: 'a soda can', w: 0.066, d: 0.066, h: 0.122 },
  { id: 'hand', name: 'Hand', a: 'a hand', w: 0.1, d: 0.189, h: 0.025, flat: true },
  { id: 'card', name: 'Bank card', a: 'a bank card', w: 0.0856, d: 0.054, h: 0.0008, flat: true },
  { id: 'phone', name: 'Phone', a: 'a phone', w: 0.072, d: 0.15, h: 0.008, flat: true },
  { id: 'plate', name: 'Dinner plate', a: 'a dinner plate', w: 0.267, d: 0.267, h: 0.025, flat: true },
  { id: 'paper', name: 'Letter paper', a: 'a sheet of letter paper', w: 0.2159, d: 0.2794, h: 0.0002, flat: true },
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

// "Half as tall as a soda can, and 3 times as wide."
export function compare(item, thing) {
  const size = footprint(item);
  const long = Math.max(size.w, size.d);
  const short = Math.min(size.w, size.d);
  const [first, second, firstWord, secondWord] = thing.flat
    ? [long / Math.max(thing.w, thing.d), short / Math.min(thing.w, thing.d), 'long', 'wide']
    : [size.h / thing.h, long / Math.max(thing.w, thing.d), 'tall', 'wide'];
  return `${capitalize(ratioWords(first))} as ${firstWord} as ${thing.a}, and ${ratioWords(second)} as ${secondWord}.`;
}

// Reads what a person typed; null when it isn't a size.
export function parseLength(text, unit) {
  const value = Number(String(text).trim().replace(',', '.'));
  if (!Number.isFinite(value) || value <= 0) return null;
  const meters = toMeters(value, unit);
  return meters > 3 ? null : meters;
}
