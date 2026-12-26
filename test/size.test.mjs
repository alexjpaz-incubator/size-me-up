import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESETS, THINGS, compare, flOz, footprint, formatLength, formatVolume, fromMeters, layout, parseLength,
  ratioWords, sizedThing, toMeters, volume,
} from '../src/size.js';

const close = (a, b, by = 1e-9) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);

test('inches and centimeters convert both ways', () => {
  close(toMeters(10, 'in'), 0.254);
  close(toMeters(10, 'cm'), 0.1);
  assert.equal(fromMeters(0.254, 'in'), 10);
  assert.equal(fromMeters(0.1905, 'in'), 7.5);
  assert.equal(fromMeters(0.1234, 'cm'), 12.3);
});

test('lengths read the way a tape measure does', () => {
  assert.equal(formatLength(0.1905, 'in'), '7 1/2 in');
  assert.equal(formatLength(0.0254, 'in'), '1 in');
  assert.equal(formatLength(0.0127, 'in'), '1/2 in');
  assert.equal(formatLength(0, 'in'), '0 in');
  assert.equal(formatLength(0.19, 'cm'), '19 cm');
  assert.equal(formatLength(0.1234, 'cm'), '12.3 cm');
});

test('a soda can holds about what it says', () => {
  const can = { shape: 'cylinder', diameter: 0.066, height: 0.122 };
  const oz = flOz(volume(can));
  assert.ok(oz > 12 && oz < 15, String(oz));
});

test('a box is length times width times height', () => {
  const box = { shape: 'box', length: 0.1, width: 0.1, height: 0.1 };
  close(volume(box), 0.001);
  assert.equal(formatVolume(volume(box)), '34 fl oz (1 L)');
  assert.equal(formatVolume(0.0005), '17 fl oz (500 mL)');
  assert.deepEqual(footprint({ shape: 'cylinder', diameter: 0.1, height: 0.2 }), { w: 0.1, d: 0.1, h: 0.2 });
});

test('every preset is big enough to hold what its name says', () => {
  for (const preset of PRESETS) {
    const named = /^(\d+) oz/.exec(preset.name);
    if (named) assert.ok(flOz(volume(preset.item)) >= Number(named[1]), preset.name);
  }
});

test('the row is centered, in order, and nothing overlaps', () => {
  const item = { shape: 'box', length: 0.2, width: 0.1, height: 0.05 };
  const things = THINGS.slice(0, 3);
  const row = layout(item, things, 0.03);
  close(row.xs[0] - 0.1, -row.width / 2);
  const widths = [0.2, ...things.map((t) => t.w)];
  for (let i = 1; i < row.xs.length; i += 1) {
    close(row.xs[i] - widths[i] / 2 - (row.xs[i - 1] + widths[i - 1] / 2), 0.03);
  }
  close(row.xs.at(-1) + widths.at(-1) / 2, row.width / 2);
  assert.equal(row.height, 0.122);
  assert.equal(layout(item, []).width, 0.2);
});

test('ratios become plain words', () => {
  assert.equal(ratioWords(1), 'about');
  assert.equal(ratioWords(0.5), 'half');
  assert.equal(ratioWords(0.3), 'a third');
  assert.equal(ratioWords(0.7), 'two thirds');
  assert.equal(ratioWords(0.1), 'much less than a quarter');
  assert.equal(ratioWords(1.2), '1.5 times');
  assert.equal(ratioWords(2.1), '2 times');
  assert.equal(ratioWords(12.3), '12 times');
});

test('an upright thing is compared by height, a flat one by length', () => {
  const item = { shape: 'box', length: 0.132, width: 0.066, height: 0.061 };
  const [can, hand] = THINGS;
  assert.equal(compare(item, can), 'Half as tall as a soda can, and 2 times as wide.');
  assert.equal(compare(item, hand), 'Two thirds as long as a hand, and two thirds as wide.');
});

test('only the hand changes size', () => {
  const [can, hand] = THINGS;
  assert.equal(sizedThing(can, 0.2), can);
  close(sizedThing(hand, 0.2).d, 0.2);
  close(sizedThing(hand, 0.2).w / sizedThing(hand, 0.2).d, hand.w / hand.d);
});

test('what a person types is read, or refused', () => {
  close(parseLength('7.5', 'in'), 0.1905);
  close(parseLength(' 19,5 ', 'cm'), 0.195);
  for (const bad of ['', 'abc', '0', '-2', '999']) assert.equal(parseLength(bad, 'in'), null);
});
