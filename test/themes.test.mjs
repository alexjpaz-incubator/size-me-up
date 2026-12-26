import test from 'node:test';
import assert from 'node:assert/strict';
import { EFFECTS, effectOf, HAND_MODELS, SKINS, STYLES, THEMES, handModelOf, resolveTheme, skinOf } from '../src/themes.js';
import { THINGS } from '../src/size.js';

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('every theme can be read: text, muted text and buttons all reach 4.5 to 1', () => {
  for (const theme of THEMES.filter((one) => one.css)) {
    const c = theme.css;
    for (const key of ['bg', 'surface', 'tint', 'text', 'muted', 'line', 'line-strong', 'accent', 'accent-ink', 'warn', 'bad', 'glass']) {
      assert.match(c[key], /^#[0-9a-f]{6}([0-9a-f]{2})?$/, `${theme.id} ${key}`);
    }
    assert.ok(contrast(c.text, c.bg) >= 7, `${theme.id} text on bg`);
    assert.ok(contrast(c.text, c.tint) >= 4.5, `${theme.id} text on tint`);
    assert.ok(contrast(c.muted, c.bg) >= 4.5, `${theme.id} muted on bg ${contrast(c.muted, c.bg)}`);
    assert.ok(contrast(c.muted, c.surface) >= 4.5, `${theme.id} muted on surface ${contrast(c.muted, c.surface)}`);
    assert.ok(contrast(c.accent, c['accent-ink']) >= 4.5, `${theme.id} button ${contrast(c.accent, c['accent-ink'])}`);
    assert.ok(contrast(c.accent, c.surface) >= 4.5, `${theme.id} link ${contrast(c.accent, c.surface)}`);
  }
});

test('every theme but Auto can draw the picture', () => {
  for (const theme of THEMES.filter((one) => one.id !== 'auto')) {
    assert.equal(typeof theme.night, 'boolean', theme.id);
    for (const key of ['bg', 'grid', 'gridBold', 'item', 'edge', 'glow', 'opacity']) assert.equal(typeof theme.scene[key], 'number', `${theme.id} ${key}`);
  }
  assert.equal(new Set(THEMES.map((theme) => theme.id)).size, THEMES.length);
});

test('Auto follows the phone, and an unknown theme falls back to it', () => {
  assert.equal(resolveTheme('auto', true).id, 'dark');
  assert.equal(resolveTheme('auto', false).id, 'light');
  assert.equal(resolveTheme('neon', false).id, 'neon');
  assert.equal(resolveTheme('gone', true).id, 'dark');
});

test('every thing has skins, and a missing choice gives the first', () => {
  for (const thing of THINGS) {
    const skins = SKINS[thing.id];
    assert.ok(skins.length >= 3, thing.id);
    assert.equal(new Set(skins.map((skin) => skin.id)).size, skins.length);
    for (const skin of skins) assert.equal(skin.body.length, 2, `${thing.id} ${skin.id}`);
    assert.equal(skinOf(thing.id, {}), skins[0]);
    assert.equal(skinOf(thing.id, undefined), skins[0]);
    assert.equal(skinOf(thing.id, { [thing.id]: skins[1].id }), skins[1]);
    assert.equal(skinOf(thing.id, { [thing.id]: 'gone' }), skins[0]);
  }
  assert.deepEqual(Object.keys(SKINS).sort(), THINGS.map((thing) => thing.id).sort());
  assert.equal(STYLES[0].id, 'real');
});

test('the hand comes in shapes, and a missing choice gives the first', () => {
  assert.ok(HAND_MODELS.length >= 6);
  assert.equal(new Set(HAND_MODELS.map((model) => model.id)).size, HAND_MODELS.length);
  assert.equal(handModelOf('bones').id, 'bones');
  assert.equal(handModelOf('gone'), HAND_MODELS[0]);
  assert.equal(handModelOf(undefined), HAND_MODELS[0]);
});

test('hand skins keep the ids people already chose, and patterned ones have a swatch', () => {
  const ids = SKINS.hand.map((skin) => skin.id);
  for (const kept of ['plain', 'tone-1', 'tone-5', 'glove', 'robot']) assert.ok(ids.includes(kept), kept);
  for (const skin of SKINS.hand) if (skin.pattern) assert.ok(skin.dot, skin.id);
});

test('there is a family of pastel themes, and effects start at none', () => {
  for (const id of ['sunset', 'dawn', 'dusk', 'twilight', 'ember', 'golden', 'aurora', 'lagoon', 'afterglow']) assert.equal(resolveTheme(id, false).night, true);
  for (const id of ['pastel', 'peach', 'mint', 'sky', 'lilac', 'butter', 'blush']) assert.equal(resolveTheme(id, true).id, id);
  assert.equal(EFFECTS[0].id, 'none');
  assert.equal(effectOf('stars').id, 'stars');
  assert.equal(effectOf('gone'), EFFECTS[0]);
});

test('every thing to compare with has its own picture', async () => {
  const { THINGS } = await import('../src/size.js');
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../src/icons.js', import.meta.url), 'utf8');
  for (const thing of THINGS) assert.match(source, new RegExp(`\\n  ${thing.id}: [\'\`]<`), thing.id);
});
