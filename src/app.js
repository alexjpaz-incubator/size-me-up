import { createScene } from './scene.js';
import { EFFECTS, HAND_MODELS, SKINS, effectOf, STYLES, THEMES, handModelOf, resolveTheme, skinOf } from './themes.js';
import { thingIcon } from './icons.js';
import { findProducts, lookUp, sureWords } from './products.js';
import { COMPARISONS, SCENES, comparisonAt, sceneParts } from './size.js';
import {
  HAND_LENGTH, PRESETS, THINGS, UNITS, VOLUME_UNITS, arrange, cleanPresets, describeParts, formatLength, formatSize,
  LOOKS, fromMeters, fromVolume, isFlat, lookOf, suggestName,
  capacity, fillOf, formed, keepVolume, parseLength, parseVolume, scaleToVolume, shapeFor, sizedThing, sliderRange, toMeters, volume,
} from './size.js';

const $ = (id) => document.getElementById(id);
const all = (selector) => document.querySelectorAll(selector);
const STORE = 'size-me-up';
const CSS_KEYS = Object.keys(THEMES.find((one) => one.css).css);

// The picture on a sheet, { url, aspect }: kept apart from the rest, since it is big.
const PICTURE = 'size-me-up-picture';
let picture = null;
let removedPicture = null;
try {
  const saved = JSON.parse(localStorage.getItem(PICTURE));
  if (typeof saved?.url === 'string' && saved.url.startsWith('data:image/') && saved.aspect > 0) picture = saved;
} catch { /* none kept */ }
function keepPicture() {
  try {
    if (picture) localStorage.setItem(PICTURE, JSON.stringify(picture));
    else localStorage.removeItem(PICTURE);
    return true;
  } catch {
    return false; // no room, or storage is off: it still shows until the page is closed
  }
}

const FIELDS = {
  box: [['length', 'Length'], ['width', 'Width'], ['height', 'Height']],
  cylinder: [['diameter', 'Across'], ['height', 'Height']],
};

const initial = {
  unit: 'in',
  preset: PRESETS[0].id,
  item: { ...PRESETS[0].item },
  // What the other shape was last set to, so switching back and forth loses nothing.
  other: { ...PRESETS.find((preset) => preset.id === 'deli-16').item },
  things: ['can'],
  several: false, // more than one thing compared at once: off keeps the picture to the item and one thing
  hand: HAND_LENGTH,
  volumeUnit: 'floz',
  // Set when the person typed what it holds: the sizes then change to keep holding that much (cubic meters).
  holds: null,
  // A product found by searching: one more size, first in the list, until the next one is found.
  found: null,
  placement: 'beside',
  labels: true,
  words: true,
  theme: 'auto', // a theme's id from themes.js
  effect: 'none', // specks drifting through the picture: an effect's id from themes.js
  style: 'real', // how the things are drawn: a style's id from themes.js
  skins: {}, // thing id to skin id, for the ones the person changed
  handModel: HAND_MODELS[0].id, // the hand's shape: an id from themes.js
  pinch: 'top', // or 'side': where the hand pinches a sheet it holds up
  handPose: 'auto', // or 'grip', 'palm': how the hand holds the item when things are inside
  thingsBefore: null, // what was compared before a preset brought its own things
  presets: null, // the person's own list of common sizes; null means the built-in one
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    if (saved?.item?.shape in FIELDS && saved.unit in UNITS) {
      const loaded = { ...initial, ...saved, presets: cleanPresets(saved.presets), found: cleanFound(saved.found) };
      if (!loaded.several) loaded.things = loaded.things.slice(0, 1);
      return loaded;
    }
  } catch { /* nothing saved, or storage is off */ }
  return structuredClone(initial);
}

const state = load();
// A link can carry a hand length in millimeters (?hand=200), to set it without typing. It is used once,
// kept with the rest of the settings, and taken out of the address.
{
  const link = new URL(location.href);
  const millimeters = Number(link.searchParams.get('hand'));
  if (link.searchParams.has('hand')) {
    if (millimeters >= 100 && millimeters <= 300) state.hand = millimeters / 1000;
    link.searchParams.delete('hand');
    history.replaceState(null, '', link);
  }
}
const save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch { /* private mode: it just won't be remembered */ }
};

const scene = createScene($('view'), $('labels'));

// The thing whose name was tapped in the words: its model lights up. Not kept between visits.
let highlight = '';

const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
const theme = () => resolveTheme(state.theme, prefersDark.matches);
const isNight = () => theme().night;
function applyTheme() {
  const now = theme();
  const root = document.documentElement;
  root.dataset.theme = now.night ? 'dark' : 'light';
  // A named theme lays its own colors over the light or dark base; Light, Dark and Auto use the base as it is.
  for (const key of CSS_KEYS) {
    if (now.css) root.style.setProperty(`--${key}`, now.css[key]);
    else root.style.removeProperty(`--${key}`);
  }
  const bg = now.css?.bg ?? (now.night ? '#0e1117' : '#f6f4ef');
  for (const meta of all('meta[name="theme-color"]')) meta.content = bg;
  try {
    // For the first paint next time, before this script runs.
    localStorage.setItem(`${STORE}-paint`, JSON.stringify({ night: now.night, css: now.css }));
  } catch { /* storage is off */ }
  scene.setTheme(now);
}
prefersDark.addEventListener('change', () => {
  applyTheme();
  show({ refit: false });
});

const things = () => THINGS.filter((thing) => state.things.includes(thing.id)).map((thing) => sizedThing(thing, state.hand));

// Draws the picture and every readout from `state`. refit: false leaves the camera alone.
// One thing shown by itself while its look is chosen in Settings: its id, or ''. Never saved.
let solo = '';
// The item with nothing beside it, while sizes are looked through one at a time. Never saved.
let itemOnly = false;

function show({ refit = true } = {}) {
  const beside = itemOnly ? [] : things();
  const alone = solo ? sizedThing(THINGS.find((thing) => thing.id === solo), state.hand) : null;
  $('top').classList.toggle('solo', Boolean(alone));
  if (!state.things.includes(highlight)) highlight = '';
  scene.update({ item: state.item, things: beside, unit: state.unit, placement: state.placement, handPose: state.handPose, pinch: state.pinch, labels: state.labels, refit, highlight,
    skins: state.skins, style: state.style, handModel: state.handModel, picture, solo: alone, effect: state.effect });
  const poses = arrange(state.item, beside, state.placement, state.handPose, undefined, state.pinch).things;
  $('compare').replaceChildren(...(state.words ? beside : []).map((thing, index) => {
    const line = document.createElement('li');
    line.append(...describeParts(state.item, thing, state.placement, poses[index].pose).map((part) => {
      if (part.kind === 'amount') return Object.assign(document.createElement('b'), { className: 'amount', textContent: part.text });
      if (part.kind !== 'thing') return part.text;
      // The name is a button in the thing's own color: it lights up the model, and again to let go.
      const name = Object.assign(document.createElement('button'), { type: 'button', className: 'thing', textContent: part.text });
      name.style.setProperty('--ink', thing.ink[isNight() ? 1 : 0]);
      name.setAttribute('aria-pressed', String(highlight === thing.id));
      name.addEventListener('click', () => {
        highlight = highlight === thing.id ? '' : thing.id;
        show({ refit: false });
      });
      return name;
    }));
    return line;
  }));
  $('grid-note').textContent = `Each square is ${UNITS[state.unit].gridLabel}.`;
  // A found product's size is never a measurement of ours: say so for as long as it shows.
  $('found-note').hidden = state.preset !== 'found' || !state.found;
  if (state.found) $('found-note').textContent = `${state.found.name}: ${sureWords(state.found).toLowerCase()}.`;
  // A size picked from the list holds what its name says. The shape is its outside, which as a plain box
  // or cylinder would hold more, so the note says which number is which.
  const named = state.holds === null ? sizes().find((preset) => preset.id === state.preset)?.holds : null;
  const outside = fromVolume(volume(state.item), state.volumeUnit);
  const holds = named ? fromVolume(named[0] * VOLUME_UNITS[named[1]].cubicMeters, state.volumeUnit) : fromVolume(state.holds ?? capacity(state.item), state.volumeUnit);
  $('holds-note').hidden = !named || holds === outside;
  $('holds-note').textContent = `The picture shows the outside of the container. It holds ${holds} ${VOLUME_UNITS[state.volumeUnit].label}; a plain shape that size, filled to the brim, would hold ${outside}.`;
  if (document.activeElement !== $('holds')) $('holds').value = holds;
  $('size-h').textContent = isFlat(state.item) ? 'The sheet' : 'The item';
  drawLooks();
  $('holds-part').hidden = isFlat(state.item);
  $('picture-part').hidden = !isFlat(state.item);
  $('picture-choose').textContent = picture ? 'Choose another picture' : 'Choose a picture';
  $('picture-remove').hidden = !picture;
  $('picture-undo').hidden = !removedPicture;
  $('open-size').textContent = isFlat(state.item) ? (picture ? 'Change picture' : 'Add a picture') : `Holds ${holds} ${VOLUME_UNITS[state.volumeUnit].label}`;
  $('open-things').setAttribute('aria-label', beside.length ? `Compare, ${beside.length} chosen` : 'Compare');
  $('things-count').textContent = beside.length;
  $('things-count').hidden = beside.length < 2;
  $('hand-row').hidden = !state.things.includes('hand');
  $('pose-row').hidden = !state.things.includes('hand') || state.placement !== 'inside';
  const sheet = isFlat(state.item);
  $('pinch-seg').hidden = !sheet;
  $('pose-seg').hidden = sheet;
  $('pose-note').textContent = sheet ? 'The hand holds the sheet up between forefinger and thumb.'
    : state.item.shape === 'box' ? 'A box always rides on the palm.'
      : 'Auto grips a cylinder the hand can get around, and carries a wide or short one on the palm.';
  // Nothing goes inside a sheet: its second choice is to be held up.
  document.querySelector('[data-placement="inside"]').textContent = sheet ? 'Held up' : 'Inside it';
  const held = sheet ? (state.things.includes('hand') ? 'The hand holds the sheet up. The rest stay on the counter.' : 'Add the hand under "Compare with" to have it hold the sheet up.')
    : 'The things stand inside the item, to show what fits. The hand holds the item.';
  $('placement-note').textContent = state.placement === 'inside' ? held : 'The things stand in a row next to the item.';
  save();
}

// Sets one size from a slider or a field, moving the others when the volume is being kept.
function setSize(key, meters) {
  state.item[key] = meters;
  state.preset = '';
  if (state.holds !== null) {
    const kept = keepVolume(state.item, key, state.holds / fillOf(state.item));
    // Keep it something that can be drawn and typed back in.
    if (Object.values(kept).every((value) => typeof value !== 'number' || (value >= 0.002 && value <= 3))) state.item = kept;
  }
}

// Brings the sliders, their readouts and the exact fields in line with the item. `skip` is the control in use.
function syncSizes(skip) {
  for (const [key] of fieldsOf(state.item)) {
    const slider = $(`s-${key}`);
    const range = sliderRange(state.unit, state.item[key]);
    if (slider !== skip) Object.assign(slider, { min: range.min, max: range.max, step: range.step, value: range.value });
    $(`o-${key}`).textContent = formatLength(state.item[key], state.unit);
    slider.parentElement.hidden = key === 'height' && isFlat(state.item); // a sheet has no height to slide
    const field = $(`f-${key}`);
    if (field !== skip && field !== document.activeElement) field.value = fromMeters(state.item[key], state.unit);
  }
  for (const chip of all('[data-preset]')) chip.setAttribute('aria-pressed', String(chip.dataset.preset === state.preset));
  $('preset-name').placeholder = suggestName(state.item, state.volumeUnit);
}

function drawSizes() {
  const unit = UNITS[state.unit];
  const rows = fieldsOf(state.item);
  $('sliders').replaceChildren(...rows.map(([key, label]) => {
    const wrap = document.createElement('label');
    wrap.className = 'slide';
    const name = document.createElement('span');
    name.textContent = label;
    const slider = document.createElement('input');
    Object.assign(slider, { type: 'range', id: `s-${key}` });
    const readout = document.createElement('output');
    readout.id = `o-${key}`;
    slider.addEventListener('input', () => {
      setSize(key, toMeters(Number(slider.value), state.unit));
      syncSizes(slider);
      show({ refit: false }); // the camera stays put, so the item is seen growing
    });
    slider.addEventListener('change', () => {
      syncSizes();
      show();
    });
    wrap.append(name, slider, readout);
    return wrap;
  }));
  $('fields').replaceChildren(...rows.map(([key, label]) => {
    const wrap = document.createElement('label');
    wrap.className = 'field';
    const input = document.createElement('input');
    Object.assign(input, { type: 'number', inputMode: 'decimal', min: unit.step, step: unit.step, id: `f-${key}` });
    input.addEventListener('input', () => {
      const meters = parseLength(input.value, state.unit);
      input.setAttribute('aria-invalid', String(meters === null));
      if (meters === null) return;
      setSize(key, meters);
      syncSizes(input);
      show();
    });
    const name = document.createElement('span');
    name.textContent = `${label} (${unit.label})`;
    wrap.append(name, input);
    return wrap;
  }));
  syncSizes();
}

// A burrito lies down, so what a cylinder calls its height is the burrito's length.
const fieldsOf = (item) => (lookOf(item) === 'burrito' ? [['diameter', 'Across'], ['height', 'Length']] : FIELDS[item.shape]);

// The looks the item's shape can take, as chips. Drawn again when the shape changes.
let looksFor = '';
function drawLooks() {
  if (looksFor !== state.item.shape) {
    looksFor = state.item.shape;
    $('looks').replaceChildren(...LOOKS[state.item.shape].map((look) => {
      const button = chip(look.name, { look: look.id });
      button.addEventListener('click', () => {
        const was = lookOf(state.item);
        state.item = { ...state.item, look: look.id };
        state.preset = '';
        if ((was === 'burrito') !== (look.id === 'burrito')) drawSizes(); // its sliders change names
        drawControls();
        show();
      });
      return button;
    }));
  }
  for (const button of all('[data-look]')) button.setAttribute('aria-pressed', String(button.dataset.look === lookOf(state.item)));
}

function drawControls() {
  const pressed = (selector, key, value) => {
    for (const button of all(selector)) button.setAttribute('aria-pressed', String(button.dataset[key] === value));
  };
  $('shape-menu').value = `${state.item.shape}:${lookOf(state.item)}`;
  pressed('[data-unit]', 'unit', state.unit);
  pressed('[data-placement]', 'placement', state.placement);
  pressed('[data-pose]', 'pose', state.handPose);
  pressed('[data-pinch]', 'pinch', state.pinch);
  pressed('[data-theme-choice]', 'themeChoice', THEMES.some((one) => one.id === state.theme) ? state.theme : 'auto');
  pressed('[data-style]', 'style', state.style);
  pressed('[data-effect]', 'effect', effectOf(state.effect).id);
  pressed('[data-hand-model]', 'handModel', handModelOf(state.handModel).id);
  for (const button of all('[data-skin]')) {
    button.setAttribute('aria-pressed', String(skinOf(button.dataset.skinOf, state.skins).id === button.dataset.skin));
  }
  for (const chip of all('[data-thing]')) chip.setAttribute('aria-pressed', String(state.things.includes(chip.dataset.thing)));
  $('volume-unit').value = state.volumeUnit;
  $('keep').checked = state.holds !== null;
  $('show-labels').checked = state.labels;
  drawScenes();
  $('several').checked = state.several;
  $('show-compare').checked = state.words;
  $('hand').value = fromMeters(state.hand, state.unit);
  $('hand').step = UNITS[state.unit].step;
  $('hand-label').textContent = `Your hand, wrist to fingertip (${UNITS[state.unit].label})`;
  drawPresets();
  drawSizes();
}

const chip = (text, data) => {
  const button = document.createElement('button');
  Object.assign(button, { type: 'button', className: 'chip', textContent: text });
  Object.assign(button.dataset, data);
  return button;
};

// --- Common sizes: the built-in list until the person changes it, then their own ---

const presets = () => state.presets ?? PRESETS;
const sizes = () => (state.found ? [state.found, ...presets()] : presets());
let removed = null; // the size last deleted, and where it was, for Undo

function usePreset(preset) {
  if (preset.item.shape !== state.item.shape) state.other = state.item;
  state.item = { ...preset.item };
  state.preset = preset.id;
  state.holds = null;
  // A bin is told in gallons; a cup picked after it goes back to fluid ounces.
  if (preset.unit in VOLUME_UNITS) state.volumeUnit = preset.unit;
  else if (state.volumeUnit === 'gal' || state.volumeUnit === 'l') state.volumeUnit = 'floz';
  // A preset can bring its own company: a sticker is shown with a bank card alone, right beside it.
  // What was there before comes back with the next preset that brings none.
  if (preset.with) {
    // Going from one sheet to another keeps what is there, a hand added to hold it included.
    if (!state.thingsBefore) {
      state.thingsBefore = state.things;
      state.things = [...preset.with];
    }
  } else if (state.thingsBefore) {
    state.things = state.thingsBefore;
    state.thingsBefore = null;
  }
  drawControls();
  show();
}

function drawPresets() {
  // More opens the sizes view: the item by itself, one size at a time. Editing the list is in there.
  const more = sizesTray();
  const edit = chip('More', {});
  edit.setAttribute('aria-label', 'More sizes');
  edit.classList.add('edit');
  edit.setAttribute('aria-expanded', String(!more.hidden));
  edit.dataset.open = more.id;
  edit.addEventListener('click', () => openPanel(more.id));
  $('presets').replaceChildren(...sizes().map((preset) => {
    const button = chip(preset.name.replace(' container', ''), { preset: preset.id });
    button.setAttribute('aria-pressed', String(preset.id === state.preset));
    button.addEventListener('click', () => {
      usePreset(preset);
      button.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    });
    return button;
  }));
  // Find looks a product up by name; what it found is the first size after it.
  const find = chip('Find', {});
  find.setAttribute('aria-label', 'Find a product');
  find.classList.add('edit');
  find.dataset.open = 'panel-find';
  find.setAttribute('aria-expanded', String(!$('panel-find').hidden));
  find.addEventListener('click', () => {
    openPanel('panel-find');
    if (!$('panel-find').hidden) $('find').focus();
  });
  $('presets').prepend(edit, find); // first, so they are in view without scrolling
  afterPresets?.();

  $('preset-name').placeholder = suggestName(state.item, state.volumeUnit);
  $('preset-list').replaceChildren(...presets().map((preset) => {
    const row = document.createElement('li');
    const name = Object.assign(document.createElement('input'), { type: 'text', value: preset.name, maxLength: 40 });
    name.setAttribute('aria-label', `Name of ${preset.name}`);
    name.addEventListener('change', () => change((list) => {
      list.find((one) => one.id === preset.id).name = name.value.trim() || suggestName(preset.item, state.volumeUnit);
    }));
    const size = Object.assign(document.createElement('span'), { className: 'small', textContent: formatSize(preset.item, state.unit) });
    const act = (text, label, run) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', className: 'quiet', textContent: text });
      button.setAttribute('aria-label', `${label} ${preset.name}`);
      button.addEventListener('click', run);
      return button;
    };
    const buttons = document.createElement('div');
    buttons.className = 'acts';
    buttons.append(
      act('Show', 'Show', () => usePreset(preset)),
      act('Set to current', 'Set to the current size:', () => change((list) => {
        list.find((one) => one.id === preset.id).item = { ...state.item };
        state.preset = preset.id;
      })),
      act('Delete', 'Delete', () => change((list) => {
        const at = list.findIndex((one) => one.id === preset.id);
        removed = { preset: list[at], at };
        list.splice(at, 1);
      }, true)),
    );
    row.append(name, size, buttons);
    return row;
  }));
  $('preset-undo').hidden = removed === null;
  if (removed) $('preset-undone').textContent = `Deleted ${removed.preset.name}.`;
  $('preset-reset').hidden = state.presets === null;
}

// Changes the person's list (a copy of the built-in one, the first time) and redraws it.
function change(run, keepRemoved = false) {
  const list = structuredClone(presets());
  if (!keepRemoved) removed = null;
  run(list);
  state.presets = list;
  drawPresets();
  measure();
  save();
}

$('preset-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = $('preset-name').value.trim() || suggestName(state.item, state.volumeUnit);
  const id = `mine-${Date.now().toString(36)}`;
  change((list) => list.unshift({ id, name: name.slice(0, 40), item: { ...state.item } }));
  state.preset = id;
  $('preset-name').value = '';
  drawPresets();
  save();
});
$('preset-undo-button').addEventListener('click', () => {
  const { preset, at } = removed;
  change((list) => list.splice(at, 0, preset));
});
$('preset-reset').addEventListener('click', () => {
  state.presets = null;
  removed = null;
  drawPresets();
  measure();
  save();
});

$('things').append(...THINGS.map((thing) => {
  const button = chip('', { thing: thing.id });
  button.classList.add('thing-pick');
  button.append(thingIcon(thing.id, 28) ?? '', Object.assign(document.createElement('span'), { textContent: thing.name }));
  button.addEventListener('click', () => {
    if (!isFlat(state.item)) state.thingsBefore = null; // their own choice now: nothing to bring back
    const chosen = state.things.includes(thing.id);
    // One thing at a time unless "Several at once" is on: a tap swaps it for the one there.
    state.things = chosen ? state.things.filter((id) => id !== thing.id) : [...(state.several ? state.things : []), thing.id];
    drawControls();
    show();
  });
  return button;
}));

// The shape menu names every shape the item can be, so what is drawn is what is named: a burrito is
// never a "cylinder".
$('shape-menu').addEventListener('change', () => {
  const [shape, look] = $('shape-menu').value.split(':');
  if (shape !== state.item.shape) {
    [state.item, state.other] = [state.other, state.item];
    // The size set aside is of the other shape, unless a saved state says otherwise.
    if (state.item.shape !== shape) state.item = { ...PRESETS.find((preset) => preset.item.shape === shape).item };
  }
  const named = sizes().find((preset) => preset.id === state.preset)?.holds;
  const held = state.holds ?? (named ? named[0] * VOLUME_UNITS[named[1]].cubicMeters : capacity(state.item));
  state.item = { ...state.item, look };
  // Keeping an amount, or turning into a deli cup or takeout box: the shape that amount really comes in.
  if (state.holds !== null || formed(look)) state.item = shapeFor(state.item, held);
  state.preset = '';
  drawSizes();
  drawControls();
  show();
});

const choose = (selector, key, stateKey) => {
  for (const button of all(selector)) {
    button.addEventListener('click', () => {
      state[stateKey] = button.dataset[key];
      drawControls();
      show();
    });
  }
};
choose('[data-unit]', 'unit', 'unit');
choose('[data-placement]', 'placement', 'placement');
choose('[data-pose]', 'pose', 'handPose');
choose('[data-pinch]', 'pinch', 'pinch');
// --- Looks: the theme, how the things are drawn, and each thing's skin ---

const hex = (number) => `#${number.toString(16).padStart(6, '0')}`;

$('themes').append(...THEMES.map((one) => {
  const button = chip(one.name, { themeChoice: one.id });
  const dot = document.createElement('i');
  dot.className = 'dot';
  dot.style.background = `linear-gradient(135deg, ${one.swatch[0]} 50%, ${one.swatch[1]} 50%)`;
  button.prepend(dot);
  button.addEventListener('click', () => {
    state.theme = one.id;
    applyTheme();
    drawControls();
    show({ refit: false });
  });
  return button;
}));

$('styles').append(...STYLES.map((one) => {
  const button = Object.assign(document.createElement('button'), { type: 'button', textContent: one.name });
  button.dataset.style = one.id;
  button.addEventListener('click', () => {
    state.style = one.id;
    drawControls();
    show({ refit: false });
  });
  return button;
}));

$('effects').append(...EFFECTS.map((one) => {
  const button = chip(one.name, { effect: one.id });
  button.addEventListener('click', () => {
    state.effect = one.id;
    drawControls();
    show({ refit: false });
  });
  return button;
}));

$('skins').append(...THINGS.map((thing) => {
  const row = document.createElement('div');
  row.className = 'skin-row';
  const name = Object.assign(document.createElement('span'), { textContent: thing.name });
  const strip = document.createElement('div');
  strip.className = 'strip';
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', `${thing.name} skin`);
  strip.append(...SKINS[thing.id].map((skin) => {
    const button = chip(skin.name, { skin: skin.id, skinOf: thing.id });
    const dot = document.createElement('i');
    dot.className = 'dot';
    dot.style.background = skin.dot ?? (skin.pattern ? 'repeating-linear-gradient(45deg, #fff 0 3px, #8fb4e8 3px 6px)' : hex(skin.body[0]));
    button.prepend(dot);
    button.addEventListener('click', () => {
      state.skins = { ...state.skins, [thing.id]: skin.id };
      // Choosing a skin is a wish to see it: put the thing on the screen if it wasn't.
      if (!state.things.includes(thing.id)) state.things = [...state.things, thing.id];
      drawControls();
      show({ refit: true });
    });
    return button;
  }));
  row.append(name, strip);
  if (thing.id === 'hand') {
    // The hand also comes in shapes; any skin goes on any shape.
    const shapes = document.createElement('div');
    shapes.className = 'strip';
    shapes.setAttribute('role', 'group');
    shapes.setAttribute('aria-label', 'Hand shape');
    shapes.append(...HAND_MODELS.map((model) => {
      const button = chip(model.name, { handModel: model.id });
      button.addEventListener('click', () => {
        state.handModel = model.id;
        if (!state.things.includes('hand')) state.things = [...state.things, 'hand'];
        drawControls();
        show({ refit: true });
      });
      return button;
    }));
    name.textContent = 'Hand shape';
    row.replaceChildren(name, shapes, Object.assign(document.createElement('span'), { textContent: 'Hand skin' }), strip);
  }
  return row;
}));

const toggle = (id, stateKey) => $(id).addEventListener('change', () => {
  state[stateKey] = $(id).checked;
  show({ refit: false });
});
toggle('show-labels', 'labels');
$('several').addEventListener('change', () => {
  state.several = $('several').checked;
  if (!state.several) state.things = state.things.slice(0, 1);
  drawControls();
  show();
});
toggle('show-compare', 'words');

$('volume-unit').append(...Object.entries(VOLUME_UNITS).map(([key, unit]) => new Option(unit.label, key)));

// "22oz" in the field, or 22 with the unit beside it: the shape keeps its proportions and resizes to hold that.
function readHolds() {
  const read = parseVolume($('holds').value, state.volumeUnit);
  $('holds').setAttribute('aria-invalid', String(read === null));
  if (read === null) return;
  state.volumeUnit = read.unit;
  state.holds = read.cubicMeters;
  state.item = shapeFor(state.item, read.cubicMeters);
  state.preset = '';
  drawControls();
  show();
}
// A bare amount the person typed, and what it came to, so a unit picked right after applies to it.
let typed = null;
$('holds').addEventListener('input', () => {
  readHolds();
  const text = $('holds').value.trim();
  typed = /^[\d.,]+$/.test(text) ? { text, holds: state.holds } : null;
});
$('holds').addEventListener('blur', () => {
  $('holds').setAttribute('aria-invalid', 'false');
  show({ refit: false }); // back to a plain number, such as 22 for "22oz"
});
$('holds').addEventListener('keydown', (event) => event.key === 'Enter' && $('holds').blur());
$('volume-unit').addEventListener('change', () => {
  // With an amount just typed, the new unit applies to it: 22, then mL, means 22 mL. Otherwise it only converts.
  state.volumeUnit = $('volume-unit').value;
  if (typed && typed.holds === state.holds) {
    $('holds').value = typed.text;
    readHolds();
    typed = { ...typed, holds: state.holds };
  }
  show({ refit: false });
});
$('keep').addEventListener('change', () => {
  const named = sizes().find((preset) => preset.id === state.preset)?.holds;
  state.holds = !$('keep').checked ? null : named ? named[0] * VOLUME_UNITS[named[1]].cubicMeters : capacity(state.item);
  show({ refit: false });
});

$('hand').addEventListener('input', () => {
  // "20 cm" or "7.9 in" is read in the unit it names, whatever the switch says.
  const [, number, word] = /^(.*?)\s*(cm|in|inch|inches|")?\s*$/i.exec($('hand').value);
  const meters = parseLength(number, !word ? state.unit : word.toLowerCase() === 'cm' ? 'cm' : 'in');
  const fine = meters !== null && meters >= 0.1 && meters <= 0.3;
  $('hand').setAttribute('aria-invalid', String(!fine));
  if (!fine) return;
  state.hand = meters;
  show();
});

// --- Comparisons and scenes: one button steps through each, and says which one is showing ---

let saying = 0;
function say(text) {
  $('say').textContent = text;
  $('say').hidden = false;
  clearTimeout(saying);
  saying = setTimeout(() => { $('say').hidden = true; }, 2500);
}
function useComparison(one, title = one.name) {
  state.things = [...one.things];
  state.several = false;
  state.placement = one.placement;
  state.handPose = one.handPose ?? 'auto';
  state.thingsBefore = null;
  drawSizes();
  drawControls();
  show();
  say(title);
}
// Both lists are in the Scenes panel, opened from the top: whole pictures first, then ways to see this size.
$('comparisons').append(...COMPARISONS.map((one) => {
  const button = chip('', { comparison: one.id });
  button.classList.add('with-icon');
  button.append(thingIcon(one.things[0], 20) ?? '', one.name);
  button.addEventListener('click', () => useComparison(one));
  return button;
}));
let sceneNow = ''; // the scene last picked, until something about the picture changes
$('scenes').append(...SCENES.map((scene) => {
  const button = chip('', { scene: scene.id });
  button.classList.add('with-icon');
  button.append(thingIcon(sceneParts(scene).comparison.things[0], 20) ?? '', scene.name);
  button.addEventListener('click', () => {
    const { item, preset, comparison } = sceneParts(scene);
    if (item.shape !== state.item.shape) state.other = state.item;
    state.item = item;
    state.preset = presets().some((one) => one.id === preset) ? preset : '';
    state.holds = null;
    useComparison(comparison, scene.name);
    sceneNow = `${scene.id}|${JSON.stringify([state.item, state.things, state.placement, state.handPose])}`;
    drawScenes();
  });
  return button;
}));
// The drawer shows one area at a time: whole ready-made pictures, or ways to see the size on screen.
const AREA_NOTES = { scenes: 'A whole picture: a size and something to compare it with.', comparisons: 'The size on screen, compared another way.' };
function showArea(area) {
  for (const button of all('[data-area]')) button.setAttribute('aria-pressed', String(button.dataset.area === area));
  $('scenes').hidden = area !== 'scenes';
  $('comparisons').hidden = area !== 'comparisons';
  $('area-note').textContent = AREA_NOTES[area];
  measure();
}
for (const button of all('[data-area]')) button.addEventListener('click', () => showArea(button.dataset.area));
$('area-note').textContent = AREA_NOTES.scenes;

function drawScenes() {
  const at = COMPARISONS[comparisonAt(state)]?.id;
  for (const button of all('[data-comparison]')) button.setAttribute('aria-pressed', String(button.dataset.comparison === at));
  const [id, was] = sceneNow.split('|');
  const still = was === JSON.stringify([state.item, state.things, state.placement, state.handPose]);
  for (const button of all('[data-scene]')) button.setAttribute('aria-pressed', String(still && button.dataset.scene === id));
}

// --- Find: a product by its name, from the list kept here or, when asked, from Open Food Facts ---

// What was saved of a found product, checked like any saved size.
function cleanFound(saved) {
  const [clean] = cleanPresets(saved ? [{ ...saved, id: 'found' }] : null) ?? [];
  if (!clean) return null;
  return { ...clean, sure: saved.sure === 'estimated' ? 'estimated' : 'about', ...(saved.sure === 'estimated' ? { amount: String(saved.amount ?? '').slice(0, 20) } : {}) };
}
function useFound(found) {
  state.found = found;
  usePreset(found);
  drawSizes();
  openPanel('');
  $('presets').scrollTo({ left: 0, behavior: 'smooth' });
  say(found.name);
}
function foundRow(found) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'found';
  const name = Object.assign(document.createElement('strong'), { textContent: found.name });
  const size = Object.assign(document.createElement('span'), { textContent: `${formatSize(found.item, state.unit)}. ${sureWords(found)}.` });
  row.append(name, size);
  row.addEventListener('click', () => useFound(found));
  return row;
}
let asking = 0; // counts lookups, so a slow answer to an older question is dropped
function drawFound() {
  const query = $('find').value.trim();
  const here = findProducts(query);
  asking += 1;
  $('find-here').replaceChildren(...here.map(foundRow));
  $('find-online').replaceChildren();
  $('find-ask').hidden = query.length < 2;
  $('find-ask').disabled = false;
  $('find-ask').textContent = 'Look in Open Food Facts';
  $('find-note').textContent = !query
    ? 'Type a product, like "owala" or "fage yogurt".'
    : here.length ? 'Sizes here are close, not measured: check the maker for a tight fit.' : 'Not in the list kept here. Groceries can be looked up online.';
}
$('find').addEventListener('input', drawFound);
$('find-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!$('find-ask').hidden) $('find-ask').click();
});
$('find-ask').addEventListener('click', async () => {
  const query = $('find').value.trim();
  const mine = asking += 1;
  $('find-ask').disabled = true;
  $('find-ask').textContent = 'Looking';
  let found = null;
  try { found = await lookUp(query); } catch { /* said below */ }
  if (mine !== asking) return;
  $('find-ask').disabled = false;
  $('find-ask').textContent = 'Look in Open Food Facts';
  $('find-online').replaceChildren(...(found ?? []).map(foundRow));
  $('find-note').textContent = !found
    ? 'Could not reach Open Food Facts. Try again in a bit.'
    : found.length
      ? 'From Open Food Facts, which lists what a pack holds, not how big it is. These sizes are estimates from the amount.'
      : 'Open Food Facts has nothing with an amount for that. Try fewer words, or type what it holds instead.';
});
drawFound();

// --- Panels: one at a time, opened from the dock, closed by Done, Escape or a touch on the picture ---

function openPanel(id) {
  const wasOpen = !settingsPanel().hidden;
  for (const panel of all('.panel')) panel.hidden = panel.id !== id || !panel.hidden;
  settingsOpened(wasOpen);
  for (const button of all('[data-open]')) button.setAttribute('aria-expanded', String(!$(button.dataset.open).hidden));
}
for (const button of all('[data-open]')) button.addEventListener('click', () => openPanel(button.dataset.open));
for (const button of all('[data-close]')) button.addEventListener('click', () => openPanel(''));
$('view').addEventListener('pointerdown', () => keepsOpen() || openPanel(''));
document.addEventListener('keydown', (event) => event.key === 'Escape' && openPanel(''));

// --- Settings: a tray where the controls were. Pick what to change, then swipe the picture through it ---

const settingsPanel = () => $('swipe-tray') ?? $('panel-view');
// The picture is swiped while the tray is open: a touch on it closes nothing.
const keepsOpen = () => document.body.classList.contains('tray-open');
// Every set of choices that changes a look, as its name and its buttons.
const choiceGroups = () => [
  // The third is the thing a choice is about, shown by itself while choosing; '' means the whole picture.
  ['Theme', [...all('#themes [data-theme-choice]')], ''],
  ['Drawn as', [...all('#styles [data-style]')], ''],
  ['Effect', [...all('#effects [data-effect]')], ''],
  ['Hand shape', [...all('[data-hand-model]')], 'hand'],
  ...THINGS.map((thing) => [`${thing.name} skin`, [...all(`[data-skin-of="${thing.id}"]`)], thing.id]),
];
const isPressed = (button) => button.getAttribute('aria-pressed') === 'true';
let looksBefore = null; // what was chosen when Settings opened, for Undo
function undoLooks() {
  const things = [...state.things];
  for (const button of looksBefore ?? []) if (button && !isPressed(button)) button.click();
  state.things = things; // choosing a skin shows its thing; undoing should not
  drawControls();
  show();
}
function settingsOpened(wasOpen) {
  const open = !settingsPanel().hidden;
  if (open && !wasOpen) looksBefore = choiceGroups().map(([, buttons]) => buttons.find(isPressed));
  document.body.classList.toggle('tray-open', Boolean(openTray()));
  afterSettings?.(open);
  afterSizes?.(!sizesTray().hidden);
  measure();
}
let afterSettings = null;
let afterSizes = null;
const sizesTray = () => $('sizes-tray') ?? $('panel-presets');
const openTray = () => [$('swipe-tray'), $('sizes-tray'), $('panel-scenes')].find((tray) => tray && !tray.hidden);
let afterPresets = null;
const quiet = (text) => Object.assign(document.createElement('button'), { type: 'button', className: 'quiet', textContent: text });

{
  // Settings: pick what to change, then swipe the picture (or use the arrows) to step through every choice.
  const tray = Object.assign(document.createElement('section'), { id: 'swipe-tray', className: 'panel', hidden: true });
  tray.setAttribute('aria-label', 'Settings');
  const name = Object.assign(document.createElement('p'), { id: 'swipe-name', className: 'tray-name' });
  name.setAttribute('role', 'status');
  const count = Object.assign(document.createElement('p'), { className: 'small tray-count', id: 'swipe-count' });
  const strip = Object.assign(document.createElement('div'), { className: 'strip' });
  const bar = Object.assign(document.createElement('div'), { className: 'panel-top' });
  const [undo, moreButton, done] = [quiet('Undo'), quiet('More settings'), quiet('✓ Apply')];
  bar.append(undo, moreButton, done);
  tray.append(name, count, strip, bar);
  const [prev, next] = ['Previous', 'Next'].map((label, index) => {
    const arrow = Object.assign(document.createElement('button'), { type: 'button', className: 'swipe-arrow', textContent: index ? '›' : '‹', hidden: true });
    arrow.setAttribute('aria-label', label);
    arrow.dataset.side = index ? 'right' : 'left';
    return arrow;
  });
  document.querySelector('main').append(tray, prev, next);
  document.querySelector('.tools [data-open="panel-view"]').dataset.open = 'swipe-tray';
  let at = 0;
  const draw = () => {
    const [group, buttons] = choiceGroups()[at];
    const index = Math.max(0, buttons.findIndex(isPressed));
    name.textContent = buttons[index].textContent;
    count.textContent = `${group}, ${index + 1} of ${buttons.length}. Swipe the picture for the next.`;
    for (const one of strip.children) one.setAttribute('aria-pressed', String(Number(one.dataset.group) === at));
  };
  // Shows only the thing whose look is being chosen, so nothing else is in the way.
  const focus = () => {
    const next = tray.hidden ? '' : choiceGroups()[at][2];
    if (next === solo) return;
    solo = next;
    show();
  };
  const step = (by) => {
    const [, buttons] = choiceGroups()[at];
    const index = Math.max(0, buttons.findIndex(isPressed));
    const things = [...state.things];
    buttons[(index + by + buttons.length) % buttons.length].click();
    // Trying on a look never changes what is compared: the thing is shown by itself only while choosing.
    state.things = things;
    drawControls();
    show();
    draw();
  };
  strip.append(...choiceGroups().map(([group], index) => {
    const button = chip(group, { group: index });
    button.addEventListener('click', () => { at = index; focus(); draw(); });
    return button;
  }));
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  undo.addEventListener('click', () => { undoLooks(); draw(); });
  done.addEventListener('click', () => openPanel(''));
  moreButton.addEventListener('click', () => openPanel('panel-view'));
  afterSettings = (open) => {
    prev.hidden = !open;
    next.hidden = !open;
    focus();
    if (open) draw();
  };
  // A sideways swipe on the picture steps; it does not turn the picture while this is open.
  let from = null;
  const main = document.querySelector('main');
  main.addEventListener('pointerdown', (event) => {
    if (event.target !== $('view') || tray.hidden) return;
    event.stopPropagation();
    from = event.clientX;
  }, true);
  window.addEventListener('pointerup', (event) => {
    if (from === null) return;
    const moved = event.clientX - from;
    from = null;
    if (Math.abs(moved) > 40) step(moved < 0 ? 1 : -1);
  });
}

{
  // A new size is made right in the controls: a name, Save, and the sliders, the picture in full view.
  const dock = $('dock');
  const row = Object.assign(document.createElement('form'), { id: 'new-size', className: 'row naming-only' });
  const field = Object.assign(document.createElement('label'), { className: 'field' });
  const input = Object.assign(document.createElement('input'), { type: 'text', maxLength: 40, autocomplete: 'off', enterKeyHint: 'done' });
  field.append(Object.assign(document.createElement('span'), { textContent: 'New size: set it below, then name it' }), input);
  row.append(field, Object.assign(document.createElement('button'), { type: 'submit', className: 'main add', textContent: 'Save' }));
  const bar = Object.assign(document.createElement('div'), { className: 'row naming-only' });
  const cancel = quiet('Cancel');
  bar.append(cancel);
  dock.prepend(row);
  dock.append(bar);
  let was = null;
  const hint = () => { input.placeholder = suggestName(state.item, state.volumeUnit); };
  const close = () => { dock.classList.remove('naming'); was = null; measure(); };
  const add = chip('New', {});
  add.classList.add('edit');
  add.addEventListener('click', () => {
    was = { item: { ...state.item }, preset: state.preset };
    input.value = '';
    hint();
    openPanel('');
    dock.classList.add('naming');
    measure();
  });
  dock.addEventListener('input', hint);
  dock.addEventListener('click', () => setTimeout(hint));
  row.addEventListener('submit', (event) => {
    event.preventDefault();
    $('preset-name').value = input.value;
    $('preset-form').requestSubmit();
    close();
  });
  cancel.addEventListener('click', () => {
    Object.assign(state, was);
    close();
    drawControls();
    show();
  });
  afterPresets = () => $('presets').children[0].after(add);

  // More sizes: the item by itself, and a swipe on the picture (or the arrows) goes to the next size.
  const tray = Object.assign(document.createElement('section'), { id: 'sizes-tray', className: 'panel tray', hidden: true });
  tray.setAttribute('aria-label', 'Sizes');
  const name = Object.assign(document.createElement('p'), { id: 'sizes-name', className: 'tray-name' });
  name.setAttribute('role', 'status');
  const count = Object.assign(document.createElement('p'), { className: 'small tray-count', id: 'sizes-count' });
  const top = Object.assign(document.createElement('div'), { className: 'panel-top' });
  const [fresh, edit, done] = [quiet('New'), quiet('Edit'), quiet('✓ Apply')];
  top.append(fresh, edit, done);
  tray.append(name, count, top);
  const [prev, next] = ['Previous size', 'Next size'].map((label, index) => {
    const arrow = Object.assign(document.createElement('button'), { type: 'button', className: 'swipe-arrow', textContent: index ? '›' : '‹', hidden: true });
    arrow.setAttribute('aria-label', label);
    arrow.dataset.side = index ? 'right' : 'left';
    return arrow;
  });
  document.querySelector('main').append(tray, prev, next);
  const draw = () => {
    const list = presets();
    const index = list.findIndex((preset) => preset.id === state.preset);
    name.textContent = index < 0 ? 'Your own size' : list[index].name;
    count.textContent = `${index < 0 ? `${list.length} sizes` : `Size ${index + 1} of ${list.length}`}. Swipe the picture for the next.`;
  };
  const step = (by) => {
    const list = presets();
    if (!list.length) return;
    const index = list.findIndex((preset) => preset.id === state.preset);
    usePreset(list[index < 0 ? (by > 0 ? 0 : list.length - 1) : (index + by + list.length) % list.length]);
    draw();
  };
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  done.addEventListener('click', () => openPanel(''));
  edit.addEventListener('click', () => openPanel('panel-presets'));
  fresh.addEventListener('click', () => add.click());
  afterSizes = (open) => {
    prev.hidden = !open;
    next.hidden = !open;
    if (open) draw();
    if (itemOnly === open) return;
    itemOnly = open;
    show();
  };
  let from = null;
  document.querySelector('main').addEventListener('pointerdown', (event) => {
    if (event.target !== $('view') || tray.hidden) return;
    event.stopPropagation();
    from = event.clientX;
  }, true);
  window.addEventListener('pointerup', (event) => {
    if (from === null) return;
    const moved = event.clientX - from;
    from = null;
    if (Math.abs(moved) > 40) step(moved < 0 ? 1 : -1);
  });
  drawPresets(); // the More chip now opens this view
}

// --- Layout: tell the picture which part of it the controls cover ---

const sideways = window.matchMedia('(orientation: landscape) and (max-height: 560px)');
function measure() {
  const real = $('dock').getBoundingClientRect();
  document.documentElement.style.setProperty('--dock', `${Math.round(real.height)}px`);
  // A settings tray stands where the controls were: the picture makes room for it instead.
  const dock = !sideways.matches && openTray() ? openTray().getBoundingClientRect() : real;
  const top = Math.round($('top').getBoundingClientRect().bottom);
  scene.setInsets(sideways.matches
    ? { right: Math.round(dock.width), bottom: 0, top: Math.min(top, 60) }
    : { right: 0, bottom: Math.round(dock.height), top: Math.min(top, 200) });
}
new ResizeObserver(measure).observe($('dock'));
new ResizeObserver(measure).observe($('top'));
sideways.addEventListener('change', measure);
window.addEventListener('resize', measure);

// --- AR ---

let ar = null; // the camera view while it is open: { session, move, turn, show }
const arShows = { itemOnly: false, sizes: true };
const AR_HINTS = {
  looking: 'Point the camera at the counter and move the phone slowly, until the item appears.',
  aiming: 'It follows the middle of the screen. Tap to set it down.',
  placed: 'Walk around it to see it from every side. Move picks it up again.',
};
const AR_ERRORS = {
  NotAllowedError: 'The camera view was not allowed. Allow the camera for this page, then try again.',
  SecurityError: 'The camera view was not allowed. Allow the camera for this page, then try again.',
  NotSupportedError: 'This phone could not start the camera view. It needs Google Play Services for AR, up to date.',
};

function drawAR() {
  $('ar-things').setAttribute('aria-pressed', String(!arShows.itemOnly));
  $('ar-things').hidden = !state.things.length;
  $('ar-sizes').setAttribute('aria-pressed', String(arShows.sizes));
  $('ar-sizes').hidden = !state.labels;
}

$('ar-done').addEventListener('click', () => ar?.session.end());
$('ar-move').addEventListener('click', () => ar?.move());
$('ar-left').addEventListener('click', () => ar?.turn(-15));
$('ar-right').addEventListener('click', () => ar?.turn(15));
$('ar-things').addEventListener('click', () => {
  arShows.itemOnly = !arShows.itemOnly;
  ar?.show(arShows);
  drawAR();
});
$('ar-sizes').addEventListener('click', () => {
  arShows.sizes = !arShows.sizes;
  ar?.show(arShows);
  drawAR();
});
// A tap on a button over the camera must not also set the item down.
$('ar-overlay').addEventListener('beforexrselect', (event) => {
  if (event.target.closest('button')) event.preventDefault();
});

$('ar').addEventListener('click', async () => {
  openPanel('');
  $('ar-note').hidden = true;
  try {
    $('ar-overlay').hidden = false;
    $('ar-size').textContent = FIELDS[state.item.shape]
      .map(([key]) => formatLength(state.item[key], state.unit)).join(' × ');
    drawAR();
    ar = await scene.startAR($('ar-overlay'), {
      onState(stage) {
        $('ar-hint').textContent = AR_HINTS[stage];
        $('ar-tools').hidden = stage === 'looking';
        $('ar-move').hidden = stage !== 'placed';
      },
      onEnd() {
        ar = null;
        $('ar-overlay').hidden = true;
      },
    });
    ar.show(arShows);
  } catch (error) {
    $('ar-overlay').hidden = true;
    $('ar-note').hidden = false;
    $('ar-note').textContent = AR_ERRORS[error?.name]
      ?? `The camera view could not start (${error?.name || 'unknown reason'}). Try again, or reload the page.`;
    openPanel('panel-view');
  }
});

scene.arSupported().then((supported) => {
  $('ar').hidden = !supported;
  $('ar-note').hidden = supported;
});

const offline = () => { $('offline').hidden = navigator.onLine; };
window.addEventListener('online', offline);
window.addEventListener('offline', offline);
offline();

// --- A picture on the sheet ---

// Made small enough to keep: at most 1024 across, as a JPEG on white.
async function readPicture(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#ffffff';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return { url: canvas.toDataURL('image/jpeg', 0.85), aspect: canvas.width / canvas.height };
}
$('picture-file').addEventListener('change', async () => {
  const [file] = $('picture-file').files;
  $('picture-file').value = ''; // so the same file can be chosen again
  if (!file) return;
  try {
    picture = await readPicture(file);
    removedPicture = null;
    $('picture-note').textContent = keepPicture() ? '' : 'There was no room to keep this picture. It will show until you close the app.';
  } catch {
    $('picture-note').textContent = 'That file could not be read as a picture.';
  }
  show({ refit: false });
});
$('picture-remove').addEventListener('click', () => {
  removedPicture = picture;
  picture = null;
  keepPicture();
  $('picture-note').textContent = '';
  show({ refit: false });
});
$('picture-undo-button').addEventListener('click', () => {
  picture = removedPicture;
  removedPicture = null;
  keepPicture();
  show({ refit: false });
});

// --- Installing: the browser says when it is ready to; the button then asks it to ---

let installOffer = null;
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function drawInstall() {
  $('install').hidden = !installOffer;
  $('install-note').hidden = Boolean(installOffer);
  if (installed()) $('install-note').textContent = 'Size Me Up is installed.';
}
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault(); // keep the offer for the button, in place of the browser's own banner
  installOffer = event;
  drawInstall();
});
window.addEventListener('appinstalled', () => {
  installOffer = null;
  $('install-note').textContent = 'Size Me Up is installed.';
  drawInstall();
});
$('install').addEventListener('click', async () => {
  const offer = installOffer;
  if (!offer) return;
  offer.prompt();
  await offer.userChoice;
  installOffer = null; // an offer can be used once; the browser sends another if they said no
  drawInstall();
});
drawInstall();

// --- New versions: an installed app has no reload button, so it looks for one itself ---

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js');
  let front = performance.now(); // when the page was last opened or brought back
  let waiting = 0;
  let asked = false; // the person pressed "Check for an update"
  // Asks for the app's two files again. The service worker answers from its copy and tells us if the
  // one from the network is newer.
  const look = () => Promise.all(['./', 'app.js'].map((path) => fetch(path).catch(() => null)));
  // Everything on screen is saved as it changes, so loading again loses nothing. It is done at once only
  // while nobody is in the middle of something: just opened, just back, or not looking.
  const idle = () => document.hidden || asked || performance.now() - front < 8000;
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data?.type !== 'newer') return;
    clearTimeout(waiting);
    waiting = setTimeout(() => {
      if (idle()) location.reload();
      else $('update-ready').hidden = false;
    }, 400); // both files arrive close together: one reload for the two
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!$('update-ready').hidden) location.reload();
      return;
    }
    front = performance.now();
    look();
  });
  $('update-ready').addEventListener('click', () => location.reload());
  $('update-check').hidden = false;
  $('update-check').addEventListener('click', async () => {
    asked = true;
    $('update-note').textContent = 'Looking for a newer version.';
    await look();
    // A newer one reloads the page within a moment; still here after that means there is none.
    setTimeout(() => { asked = false; $('update-note').textContent = navigator.onLine ? 'This is the newest version.' : 'No connection. Try again when you are online.'; }, 2500);
  });
}

applyTheme();
drawControls();
measure();
show();
