import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESETS, THINGS, isFlat, compare, flOz, footprint, formatLength, formatVolume, fromMeters, layout, parseLength,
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

test('a volume is read however it is typed', async () => {
  const { parseVolume, VOLUME_UNITS } = await import('../src/size.js');
  const oz = VOLUME_UNITS.floz.cubicMeters;
  for (const text of ['22oz', '22 oz', '22 fl oz', '22 fl. oz.', '22 FL OZ', ' 22 ounces ']) {
    const read = parseVolume(text, 'ml');
    assert.equal(read.unit, 'floz', text);
    close(read.cubicMeters, 22 * oz);
  }
  close(parseVolume('650ml').cubicMeters, 0.00065);
  close(parseVolume('1,5 L').cubicMeters, 0.0015);
  close(parseVolume('2 cups').cubicMeters, 16 * oz);
  close(parseVolume('1 qt').cubicMeters, 32 * oz);
  assert.deepEqual(parseVolume('500', 'ml'), { cubicMeters: 500e-6, unit: 'ml' });
  close(parseVolume('.5', 'l').cubicMeters, 0.0005);
  for (const bad of ['', 'oz', '22 bananas', '0', '-3 oz', '500 L', '1.2.3']) assert.equal(parseVolume(bad), null, bad);
});

test('a shape can be sized by what it holds', async () => {
  const { fromVolume, keepVolume, scaleToVolume, VOLUME_UNITS } = await import('../src/size.js');
  const target = 22 * VOLUME_UNITS.floz.cubicMeters;
  const cup = { shape: 'cylinder', diameter: 0.1143, height: 0.0762 };
  const sized = scaleToVolume(cup, target);
  close(volume(sized), target);
  close(sized.diameter / sized.height, cup.diameter / cup.height);
  assert.equal(fromVolume(volume(sized), 'floz'), 22);
  assert.equal(fromVolume(volume(sized), 'ml'), 651);
  assert.equal(fromVolume(volume(sized), 'l'), 0.65);

  const narrower = keepVolume({ ...sized, diameter: 0.08 }, 'diameter', target);
  close(volume(narrower), target);
  assert.equal(narrower.diameter, 0.08);
  const shorter = keepVolume({ ...sized, height: 0.05 }, 'height', target);
  close(volume(shorter), target);
  assert.equal(shorter.height, 0.05);

  const box = scaleToVolume({ shape: 'box', length: 0.2, width: 0.1, height: 0.05 }, target);
  close(volume(box), target);
  const longer = keepVolume({ ...box, length: 0.25 }, 'length', target);
  close(volume(longer), target);
  assert.equal(longer.width, box.width);
  const taller = keepVolume({ ...box, height: 0.08 }, 'height', target);
  close(volume(taller), target);
  close(taller.length / taller.width, 2);
});

test('inside: what fits and what does not', async () => {
  const { misfit, fitWords } = await import('../src/size.js');
  const [can, , card, phone, plate] = THINGS;
  const tub = { shape: 'box', length: 0.2, width: 0.1, height: 0.13 };
  assert.equal(misfit(tub, can), '');
  assert.equal(misfit(tub, phone), '');
  assert.equal(misfit(tub, plate), 'wide');
  assert.equal(misfit({ ...tub, height: 0.05 }, can), 'tall');
  const cup = { shape: 'cylinder', diameter: 0.1, height: 0.13 };
  assert.equal(misfit(cup, can), '');
  assert.equal(misfit(cup, card), 'wide'); // its corners stick out of a 10 cm circle
  assert.equal(misfit({ ...cup, diameter: 0.11 }, card), '');
  assert.equal(fitWords(tub, can), 'A soda can fits inside.');
  assert.equal(fitWords(tub, plate), 'A dinner plate is too wide to fit inside.');
});

test('inside: the hand grips a cylinder it can hold, and carries the rest on its palm', async () => {
  const { arrange, describe } = await import('../src/size.js');
  const [can, hand] = THINGS;
  const cup = { shape: 'cylinder', diameter: 0.08, height: 0.1 };
  const held = arrange(cup, [can, hand], 'inside');
  assert.equal(held.things[1].pose, 'grip');
  assert.equal(held.item.y, 0);
  assert.equal(held.things[0].x, 0);
  assert.ok(held.width > cup.diameter);
  assert.match(describe(cup, hand, 'inside', 'grip'), /^Held\. .* as long as a hand, /);

  const box = { shape: 'box', length: 0.2, width: 0.12, height: 0.05 };
  const carried = arrange(box, [can, hand], 'inside');
  assert.equal(carried.things[1].pose, 'palm');
  assert.equal(carried.item.y, hand.h);
  assert.equal(carried.things[0].y, hand.h);
  close(carried.height, hand.h + can.h);
  assert.equal(arrange({ ...cup, diameter: 0.2 }, [hand], 'inside').things[0].pose, 'palm');
  // A puck 3 3/8 in across and 3/4 in tall is narrow enough to grip, but too short: it lies on the palm.
  assert.equal(arrange({ shape: 'cylinder', diameter: 0.0857, height: 0.019 }, [hand], 'inside').things[0].pose, 'palm');
  assert.equal(arrange({ ...cup, height: 0.06 }, [hand], 'inside').things[0].pose, 'grip');
  // The person can overrule it either way, for a cylinder. A box has nothing to wrap around.
  const puck = { shape: 'cylinder', diameter: 0.0857, height: 0.019 };
  assert.equal(arrange(puck, [hand], 'inside', 'grip').things[0].pose, 'grip');
  assert.equal(arrange(cup, [hand], 'inside', 'palm').things[0].pose, 'palm');
  assert.equal(arrange(cup, [hand], 'inside', 'palm').item.y, hand.h);
  assert.equal(arrange(box, [hand], 'inside', 'grip').things[0].pose, 'palm');
  assert.equal(arrange(cup, [hand], 'beside', 'grip').things[0].pose, 'flat');

  const row = arrange(box, [can, hand]);
  assert.deepEqual(row.things.map((t) => t.pose), ['flat', 'flat']);
  close(row.width, 0.2 + can.w + hand.w + 0.06);
  assert.equal(describe(box, can, 'beside'), compare(box, can));
  assert.equal(describe(box, can, 'inside'), 'A soda can is too tall to fit inside.');
});

test('sliders cover common sizes and stretch for big ones', async () => {
  const { sliderRange } = await import('../src/size.js');
  assert.deepEqual(sliderRange('in', 0.1905), { min: 0.5, max: 16, step: 0.125, value: 7.5 });
  assert.equal(sliderRange('in', 0.508).max, 25);
  assert.deepEqual(sliderRange('cm', 0.123), { min: 1, max: 40, step: 0.5, value: 12.5 });
  assert.equal(sliderRange('in', 0.001).value, 0.5);
});

test('the words come in pieces that can be colored and tapped', async () => {
  const { compareParts, describeParts } = await import('../src/size.js');
  const [can, hand] = THINGS;
  const item = { shape: 'box', length: 0.132, width: 0.066, height: 0.061 };
  const parts = compareParts(item, can);
  assert.deepEqual(parts.filter((part) => part.kind === 'amount').map((part) => part.text), ['Half', '2 times']);
  assert.deepEqual(parts.find((part) => part.kind === 'thing'), { text: 'a soda can', kind: 'thing', id: 'can' });
  assert.equal(parts.map((part) => part.text).join(''), compare(item, can));
  const inside = describeParts(item, can, 'inside', 'flat');
  assert.deepEqual(inside[0], { text: 'A soda can', kind: 'thing', id: 'can' });
  assert.equal(inside.find((part) => part.kind === 'amount').text, 'too tall');
  assert.equal(describeParts(item, hand, 'inside', 'palm').filter((part) => part.kind === 'thing').length, 1);
  for (const thing of THINGS) assert.match(thing.ink.join(), /^#[0-9a-f]{6},#[0-9a-f]{6}$/);
});

test('the person\'s own sizes are named, listed and checked', async () => {
  const { cleanPresets, formatSize, suggestName } = await import('../src/size.js');
  const cup = { shape: 'cylinder', diameter: 0.1143, height: 0.0762 };
  assert.equal(suggestName(cup), 'Cylinder, 26.4 fl oz');
  assert.equal(suggestName(PRESETS[0].item, 'ml'), 'Takeout box, 612 mL'); // what it holds, not the space its outside takes
  assert.equal(formatSize(PRESETS[0].item, 'in'), '7 1/4 × 4 3/4 × 1 3/4 in');
  assert.equal(formatSize(cup, 'cm'), '11.4 × 7.6 cm');
  assert.equal(cleanPresets(undefined), null);
  assert.equal(cleanPresets('x'), null);
  assert.deepEqual(cleanPresets([]), []);
  assert.deepEqual(cleanPresets(PRESETS), PRESETS);
  const mixed = cleanPresets([
    { id: 'a', name: '  My jar  ', item: { ...cup, extra: 1 } },
    { id: 'b', name: '', item: cup },
    { id: 'c', name: 'Broken', item: { shape: 'box', length: 0.1, width: -1, height: 0.1 } },
    { id: 'd', name: 'No shape', item: { length: 0.1 } },
    { name: 'No id', item: cup },
    null,
  ]);
  assert.deepEqual(mixed, [{ id: 'a', name: 'My jar', item: cup }, { id: 'b', name: 'Cylinder, 26.4 fl oz', item: cup }]);
});

test('paper presets lie flat, bring a bank card, and are compared by length and width', async () => {
  const { cleanPresets, formatSize, suggestName } = await import('../src/size.js');
  const sticker = PRESETS.find((preset) => preset.id === 'sticker-2');
  assert.ok(isFlat(sticker.item));
  assert.deepEqual(sticker.with, ['card']);
  assert.ok(!isFlat(PRESETS[0].item));
  assert.ok(!isFlat({ shape: 'cylinder', diameter: 0.05, height: 0.001 }));
  const card = THINGS.find((thing) => thing.id === 'card');
  assert.equal(compare(sticker.item, card), 'Two thirds as long as a bank card, and about as wide.');
  const can = THINGS.find((thing) => thing.id === 'can');
  assert.match(compare(sticker.item, can), /as long as a soda can/);
  assert.equal(formatSize(sticker.item, 'in'), '2 × 2 in');
  assert.equal(suggestName(sticker.item), 'Sheet, 2 × 2 in');
  // A saved list keeps the company, and drops names of things that don't exist.
  assert.deepEqual(cleanPresets([{ ...sticker, with: ['card', 'nope'] }])[0].with, ['card']);
});

test('a sheet held up is pinched at the top edge or the side, and the rest stay beside it', async () => {
  const { arrange, describe, sizedThing } = await import('../src/size.js');
  const sticker = PRESETS.find((preset) => preset.id === 'sticker-2').item;
  const hand = sizedThing(THINGS.find((thing) => thing.id === 'hand'));
  const card = THINGS.find((thing) => thing.id === 'card');
  const top = arrange(sticker, [hand, card], 'inside', 'auto', undefined, 'top');
  assert.equal(top.item.upright, true);
  assert.equal(top.things[0].pose, 'pinch-top');
  assert.equal(top.things[0].x, top.item.x);
  assert.ok(top.things[0].y > top.item.y + sticker.width / 2 && top.things[0].y < top.item.y + sticker.width);
  assert.equal(top.things[1].pose, 'flat');
  assert.ok(top.things[1].x - card.w / 2 > top.item.x + sticker.length / 2);
  const side = arrange(sticker, [hand, card], 'inside', 'auto', undefined, 'side');
  assert.equal(side.things[0].pose, 'pinch-side');
  assert.ok(side.things[0].x < side.item.x && side.things[0].x > side.item.x - sticker.length / 2);
  assert.match(describe(sticker, hand, 'inside', 'pinch-top'), /^Pinched\. /);
  assert.equal(describe(sticker, card, 'inside', 'flat'), 'Two thirds as long as a bank card, and about as wide.');
  // Without a hand there is nobody to hold it: it lies beside, as before.
  assert.deepEqual(arrange(sticker, [card], 'inside'), arrange(sticker, [card], 'beside'));
  // A container is untouched by any of this.
  assert.equal(arrange(PRESETS[0].item, [hand], 'inside').things[0].pose, 'palm');
});

test('a picture covers the sheet without stretching, keeping its middle', async () => {
  const { coverCrop } = await import('../src/size.js');
  assert.deepEqual(coverCrop(1, 1), { repeat: [1, 1], offset: [0, 0] });
  assert.deepEqual(coverCrop(2, 1), { repeat: [0.5, 1], offset: [0.25, 0] }); // wide picture, square sheet
  assert.deepEqual(coverCrop(1, 2), { repeat: [1, 0.5], offset: [0, 0.25] }); // square picture, wide sheet
});

test('the burrito is a thing to compare with, lying down', () => {
  const burrito = THINGS.find((thing) => thing.id === 'burrito');
  assert.ok(burrito.flat);
  assert.equal(compare(PRESETS[0].item, burrito), 'About as long as a burrito, and 1.5 times as wide.');
});

test('an item keeps its look through resizing, and a burrito lies down', async () => {
  const { LOOKS, lookOf, scaleToVolume, keepVolume, cleanPresets, arrange, sizedThing } = await import('../src/size.js');
  const cup = PRESETS.find((preset) => preset.id === 'deli-16').item;
  assert.equal(lookOf(cup), 'deli');
  assert.equal(lookOf({ ...cup, look: 'takeout' }), 'plain'); // not a look a cylinder has
  assert.equal(lookOf({ shape: 'box', length: 1, width: 1, height: 1 }), 'plain');
  assert.equal(scaleToVolume(cup, 0.001).look, 'deli');
  assert.ok(Number.isFinite(scaleToVolume(cup, 0.001).diameter));
  assert.equal(keepVolume(cup, 'height', 0.001).look, 'deli');
  assert.deepEqual(cleanPresets(PRESETS), PRESETS);
  for (const shape of ['box', 'cylinder']) assert.equal(LOOKS[shape][0].id, 'plain');
  const burrito = PRESETS.find((preset) => preset.id === 'burrito').item;
  assert.deepEqual(footprint(burrito), { w: burrito.height, d: burrito.diameter, h: burrito.diameter });
  // Too long a thing to wrap a hand around the way a cup is: it rides on the palm.
  const hand = sizedThing(THINGS.find((thing) => thing.id === 'hand'));
  assert.equal(arrange(burrito, [hand], 'inside', 'grip').things[0].pose, 'palm');
});

test('comparisons and scenes name real things and can be told apart', async () => {
  const { COMPARISONS, SCENES, arrange, comparisonAt, sceneParts, sizedThing, THINGS } = await import('../src/size.js');
  const ids = THINGS.map((thing) => thing.id);
  COMPARISONS.forEach((one, index) => {
    assert.ok(one.things.length <= 1 && one.things.every((id) => ids.includes(id)), one.id);
    assert.equal(comparisonAt({ ...one, things: [...one.things].reverse() }), index);
  });
  assert.equal(comparisonAt({ things: ['can', 'hand'], placement: 'beside' }), -1);
  for (const scene of SCENES) {
    const { item, comparison } = sceneParts(scene);
    assert.ok(item.height > 0 && comparison, scene.id);
  }
  // A business card in a hand is pinched; a soda can is gripped; the container sits on the plate.
  const pose = (id) => {
    const { item, comparison } = sceneParts(SCENES.find((scene) => scene.id === id));
    const things = comparison.things.map((thing) => sizedThing(THINGS.find((one) => one.id === thing)));
    return arrange(item, things, comparison.placement, comparison.handPose).things[0].pose;
  };
  assert.match(pose('card-in-hand'), /^pinch/);
  assert.equal(pose('can-in-hand'), 'grip');
});

test('a sheet placed "inside" one flat thing lies on top of it', async () => {
  const { PRESETS, arrange, describe, sizedThing, THINGS } = await import('../src/size.js');
  const sticker = PRESETS.find((preset) => preset.id === 'sticker-2').item;
  const paper = sizedThing(THINGS.find((thing) => thing.id === 'paper'));
  const can = sizedThing(THINGS.find((thing) => thing.id === 'can'));
  const on = arrange(sticker, [paper], 'inside');
  assert.equal(on.item.x, on.things[0].x);
  assert.ok(on.item.y >= paper.h && on.width === paper.w);
  assert.match(describe(sticker, paper, 'inside', on.things[0].pose), /^Set on it\. /);
  // A can is nothing to lie on: the two stay side by side.
  assert.notEqual(arrange(sticker, [can], 'inside').things[0].x, 0);
});

test('large things: gallons are read, and a bin holds about what its name says', async () => {
  const { PRESETS, VOLUME_UNITS, cleanPresets, parseVolume, volume } = await import('../src/size.js');
  const gal = VOLUME_UNITS.gal.cubicMeters;
  assert.ok(Math.abs(parseVolume('22 gallons').cubicMeters / gal - 22) < 1e-9);
  assert.equal(parseVolume('5gal').unit, 'gal');
  for (const [id, holds] of [['bucket-5', 5], ['bin-22', 22], ['tote-27', 27]]) {
    const preset = PRESETS.find((one) => one.id === id);
    assert.ok(Math.abs(volume(preset.item) / gal / holds - 1) < 0.1, id);
    assert.deepEqual(preset.with, ['bag']);
  }
  // A saved copy of the list keeps the gallons.
  assert.equal(cleanPresets(PRESETS).find((one) => one.id === 'bin-22').unit, 'gal');
});

test('a size named by what it holds says so, and its outside is never smaller than that', async () => {
  const { PRESETS, VOLUME_UNITS, cleanPresets, volume } = await import('../src/size.js');
  for (const preset of PRESETS) {
    const told = /^(\d+) (oz|gallon)/.exec(preset.name);
    if (!told) continue;
    assert.equal(preset.holds[0], Number(told[1]), preset.id);
    assert.equal(preset.holds[1], told[2] === 'oz' ? 'floz' : 'gal', preset.id);
    assert.ok(volume(preset.item) >= preset.holds[0] * VOLUME_UNITS[preset.holds[1]].cubicMeters * 0.99, preset.id);
  }
  assert.deepEqual(cleanPresets(PRESETS).find((one) => one.id === 'meal-22').holds, [22, 'floz']);
});

test('an amount gives a deli cup or a takeout box the proportions they are sold in', async () => {
  const { PRESETS, VOLUME_UNITS, capacity, shapeFor } = await import('../src/size.js');
  const oz = VOLUME_UNITS.floz.cubicMeters;
  const inch = 0.0254;
  const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not within ${by} of ${b}`);
  // A tall, thin cup typed as 12 oz comes back as a deli cup: one lid width, about 2 1/4 in high.
  const thin = { shape: 'cylinder', diameter: 2.125 * inch, height: 6.125 * inch, look: 'deli' };
  const cup = shapeFor(thin, 12 * oz);
  near(cup.diameter, 4.5 * inch, 1e-9);
  near(cup.height, 2.27 * inch, 0.05 * inch);
  near(capacity(cup), 12 * oz, 1e-9);
  // The common sizes come out close to the real ones in the list.
  for (const [id, amount] of [['deli-16', 16], ['deli-32', 32], ['meal-22', 22], ['meal-28', 28], ['meal-38', 38]]) {
    const real = PRESETS.find((preset) => preset.id === id).item;
    const made = shapeFor(real, amount * oz);
    for (const key of Object.keys(real)) if (typeof real[key] === 'number') near(made[key], real[key], 0.6 * inch);
    near(capacity(made), amount * oz, 1e-9);
  }
  // Past what is sold the whole shape grows, and still holds the amount; a jar keeps its own proportions.
  const huge = shapeFor(thin, 128 * oz);
  assert.ok(huge.diameter > 4.5 * inch && huge.height / huge.diameter < 1.5);
  near(capacity(huge), 128 * oz, 1e-9);
  const jar = shapeFor({ shape: 'cylinder', diameter: 0.08, height: 0.16 }, 20 * oz);
  near(jar.height / jar.diameter, 2, 1e-9);
});

test('a bottle and a cup keep their outline at any amount', async () => {
  const { LOOKS, PRESETS, VOLUME_UNITS, capacity, shapeFor, suggestName } = await import('../src/size.js');
  const oz = VOLUME_UNITS.floz.cubicMeters;
  assert.ok(['bottle', 'cup', 'tumbler', 'flask'].every((id) => LOOKS.cylinder.some((look) => look.id === id)));
  for (const [look, ratio] of [['bottle', 8.1 / 2.6], ['cup', 4.75 / 3.5], ['flask', 10.7 / 3.2], ['tumbler', 10.9 / 3.7]]) {
    // From any shape at all, even a flat disc.
    for (const amount of [4, 16, 64]) {
      const made = shapeFor({ shape: 'cylinder', diameter: 0.2, height: 0.02, look }, amount * oz);
      assert.ok(Math.abs(made.height / made.diameter - ratio) < 1e-9, `${look} ${amount}`);
      assert.ok(Math.abs(capacity(made) / oz - amount) < 1e-9);
      assert.equal(made.look, look);
    }
  }
  // The listed ones hold about what they say.
  for (const id of ['bottle-500', 'bottle-2l', 'cup-12', 'cup-16', 'flask-24', 'tumbler-30', 'tumbler-40']) {
    const preset = PRESETS.find((one) => one.id === id);
    const told = preset.holds[0] * VOLUME_UNITS[preset.holds[1]].cubicMeters;
    assert.ok(Math.abs(capacity(preset.item) / told - 1) < 0.12, `${id} ${capacity(preset.item) / told}`);
  }
  assert.match(suggestName(PRESETS.find((one) => one.id === 'cup-16').item), /^Cup, /);
});
