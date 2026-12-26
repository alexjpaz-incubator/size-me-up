import { createScene } from './scene.js';
import {
  HAND_LENGTH, PRESETS, THINGS, UNITS, VOLUME_UNITS, compare, formatLength, fromMeters, fromVolume, keepVolume,
  parseLength, parseVolume, scaleToVolume, sizedThing, volume,
} from './size.js';

const $ = (id) => document.getElementById(id);
const STORE = 'size-me-up';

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
  things: ['can', 'hand'],
  hand: HAND_LENGTH,
  volumeUnit: 'floz',
  // Set when the person typed what it holds: the sizes then change to keep holding that much (cubic meters).
  holds: null,
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    if (saved?.item?.shape in FIELDS && saved.unit in UNITS) return { ...initial, ...saved };
  } catch { /* nothing saved, or storage is off */ }
  return structuredClone(initial);
}

const state = load();
const save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch { /* private mode: it just won't be remembered */ }
};

const scene = createScene($('view'), $('labels'));

function things() {
  return THINGS.filter((thing) => state.things.includes(thing.id)).map((thing) => sizedThing(thing, state.hand));
}

function show() {
  const beside = things();
  scene.update(state.item, beside, state.unit);
  $('grid-note').textContent = `Each square is ${UNITS[state.unit].gridLabel}.`;
  if (document.activeElement !== $('holds')) $('holds').value = fromVolume(state.holds ?? volume(state.item), state.volumeUnit);
  $('keep-row').hidden = state.holds === null;
  $('compare').replaceChildren(...beside.map((thing) => {
    const line = document.createElement('li');
    line.textContent = compare(state.item, thing);
    return line;
  }));
  $('compare-empty').hidden = beside.length > 0;
  $('hand-row').hidden = !state.things.includes('hand');
  save();
}

function drawFields() {
  const unit = UNITS[state.unit];
  $('fields').replaceChildren(...FIELDS[state.item.shape].map(([key, label]) => {
    const wrap = document.createElement('label');
    wrap.className = 'field';
    const input = document.createElement('input');
    Object.assign(input, { type: 'number', inputMode: 'decimal', min: unit.step, step: unit.step, id: `f-${key}` });
    input.value = fromMeters(state.item[key], state.unit);
    input.addEventListener('input', () => {
      const meters = parseLength(input.value, state.unit);
      input.setAttribute('aria-invalid', String(meters === null));
      if (meters === null) return;
      state.item[key] = meters;
      state.preset = '';
      $('preset').value = '';
      if (state.holds !== null) {
        const kept = keepVolume(state.item, key, state.holds);
        // Keep it something that can be drawn and typed back in.
        if (Object.values(kept).every((value) => typeof value !== 'number' || (value >= 0.002 && value <= 3))) {
          state.item = kept;
          for (const [other] of FIELDS[kept.shape]) {
            if (other !== key) $(`f-${other}`).value = fromMeters(kept[other], state.unit);
          }
        }
      }
      show();
    });
    const name = document.createElement('span');
    name.textContent = `${label} (${unit.label})`;
    wrap.append(name, input);
    return wrap;
  }));
}

function drawControls() {
  for (const button of document.querySelectorAll('[data-shape]')) {
    button.setAttribute('aria-pressed', String(button.dataset.shape === state.item.shape));
  }
  for (const button of document.querySelectorAll('[data-unit]')) {
    button.setAttribute('aria-pressed', String(button.dataset.unit === state.unit));
  }
  for (const chip of document.querySelectorAll('[data-thing]')) {
    chip.setAttribute('aria-pressed', String(state.things.includes(chip.dataset.thing)));
  }
  $('preset').value = state.preset;
  $('volume-unit').value = state.volumeUnit;
  $('keep').checked = state.holds !== null;
  $('hand').value = fromMeters(state.hand, state.unit);
  $('hand').step = UNITS[state.unit].step;
  $('hand-label').textContent = `Your hand, wrist to fingertip (${UNITS[state.unit].label})`;
  drawFields();
}

$('preset').append(...PRESETS.map((preset) => new Option(preset.name, preset.id)));
$('preset').addEventListener('change', () => {
  const preset = PRESETS.find((one) => one.id === $('preset').value);
  if (!preset) return;
  if (preset.item.shape !== state.item.shape) state.other = state.item;
  state.item = { ...preset.item };
  state.preset = preset.id;
  state.holds = null;
  drawControls();
  show();
});

$('things').append(...THINGS.map((thing) => {
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'chip';
  chip.dataset.thing = thing.id;
  chip.textContent = thing.name;
  chip.addEventListener('click', () => {
    state.things = state.things.includes(thing.id)
      ? state.things.filter((id) => id !== thing.id)
      : [...state.things, thing.id];
    drawControls();
    show();
  });
  return chip;
}));

for (const button of document.querySelectorAll('[data-shape]')) {
  button.addEventListener('click', () => {
    if (button.dataset.shape === state.item.shape) return;
    [state.item, state.other] = [state.other, state.item];
    if (state.holds !== null) state.item = scaleToVolume(state.item, state.holds);
    state.preset = '';
    drawControls();
    show();
  });
}

for (const button of document.querySelectorAll('[data-unit]')) {
  button.addEventListener('click', () => {
    state.unit = button.dataset.unit;
    drawControls();
    show();
  });
}

$('volume-unit').append(...Object.entries(VOLUME_UNITS).map(([key, unit]) => new Option(unit.label, key)));

// "22oz" in the field, or 22 with the unit beside it: the shape keeps its proportions and resizes to hold that.
function readHolds() {
  const read = parseVolume($('holds').value, state.volumeUnit);
  $('holds').setAttribute('aria-invalid', String(read === null));
  if (read === null) return;
  state.volumeUnit = read.unit;
  state.holds = read.cubicMeters;
  state.item = scaleToVolume(state.item, read.cubicMeters);
  state.preset = '';
  drawControls();
  show();
}
$('holds').addEventListener('input', readHolds);
$('holds').addEventListener('blur', () => {
  $('holds').setAttribute('aria-invalid', 'false');
  show(); // back to a plain number, such as 22 for "22oz"
});
$('volume-unit').addEventListener('change', () => {
  // With an amount just typed, the new unit applies to it: 22, then mL, means 22 mL. Otherwise it only converts.
  state.volumeUnit = $('volume-unit').value;
  if (typed && typed.holds === state.holds) {
    $('holds').value = typed.text;
    readHolds();
    typed = { ...typed, holds: state.holds };
  }
  show();
});
// A bare amount the person typed, and what it came to, so a unit picked right after applies to it.
let typed = null;
$('holds').addEventListener('input', () => {
  const text = $('holds').value.trim();
  typed = /^[\d.,]+$/.test(text) ? { text, holds: state.holds } : null;
});
$('keep').addEventListener('change', () => {
  state.holds = $('keep').checked ? volume(state.item) : null;
  show();
});

$('hand').addEventListener('input', () => {
  const meters = parseLength($('hand').value, state.unit);
  const fine = meters !== null && meters >= 0.1 && meters <= 0.3;
  $('hand').setAttribute('aria-invalid', String(!fine));
  if (!fine) return;
  state.hand = meters;
  show();
});

// --- AR ---

let session = null;
$('ar-done').addEventListener('click', () => session?.end());
// A tap on a button over the camera must not also place the item.
$('ar-overlay').addEventListener('beforexrselect', (event) => {
  if (event.target.closest('button')) event.preventDefault();
});

$('ar').addEventListener('click', async () => {
  $('ar-note').hidden = true;
  try {
    $('ar-overlay').hidden = false;
    $('ar-size').textContent = FIELDS[state.item.shape]
      .map(([key]) => formatLength(state.item[key], state.unit)).join(' × ');
    session = await scene.startAR($('ar-overlay'), {
      onPlaced(placed) {
        $('ar-hint').textContent = placed
          ? 'Tap another spot to move it. Walk around it to see it from every side.'
          : 'Point the camera at the counter and move the phone slowly. Tap when the green ring is where you want it.';
      },
      onEnd() {
        session = null;
        $('ar-overlay').hidden = true;
      },
    });
  } catch {
    $('ar-overlay').hidden = true;
    $('ar-note').hidden = false;
    $('ar-note').textContent = 'The camera view could not start. Allow the camera for this page, then try again.';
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

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');

drawControls();
show();
