// Looks: the color themes for the page and the picture, the skins of the things, and the model styles.
// No drawing here, so the lists can be tested.

// A theme's `css` sets the page's colors; `scene` the picture's. `night` says whether it is a dark theme,
// which picks the lighter of each thing's two colors. Auto follows the phone between Light and Dark.
const LIGHT = {
  css: null, // the stylesheet's own
  scene: { bg: 0xf6f4ef, grid: 0xd9d4c8, gridBold: 0xb5b0a4, item: 0x3b4cc0, edge: 0x1f2a7a, glow: 0x000000, opacity: 0.55 },
  swatch: ['#f6f4ef', '#3b4cc0'],
};
const DARK = {
  css: null,
  scene: { bg: 0x0e1117, grid: 0x1f2633, gridBold: 0x364258, item: 0x7d8cff, edge: 0xd5dbff, glow: 0x1c2470, opacity: 0.5 },
  swatch: ['#0e1117', '#9aa8ff'],
};

export const THEMES = [
  { id: 'auto', name: 'Auto', swatch: ['#f6f4ef', '#0e1117'] },
  { id: 'light', name: 'Light', night: false, ...LIGHT },
  { id: 'dark', name: 'Dark', night: true, ...DARK },
  {
    id: 'neon', name: 'Neon', night: true, swatch: ['#07060d', '#ff3df2'],
    css: {
      bg: '#07060d', surface: '#12101f', tint: '#261b44', text: '#f3f0ff', muted: '#a8a1c9', line: '#2b2547', 'line-strong': '#756ca8',
      accent: '#ff5cf4', 'accent-ink': '#1f001c', warn: '#ffd166', bad: '#ff8f8f', glass: '#12101fe6',
    },
    scene: { bg: 0x07060d, grid: 0x1c1742, gridBold: 0x1f7f99, item: 0x00f0ff, edge: 0xa6fdff, glow: 0x006a80, opacity: 0.35 },
  },
  {
    id: 'pastel', name: 'Pastel', night: false, swatch: ['#fdf6f0', '#b9a4f0'],
    css: {
      bg: '#fdf6f0', surface: '#ffffff', tint: '#f1e4f6', text: '#3d3550', muted: '#766d8a', line: '#eedfe6', 'line-strong': '#a394b0',
      accent: '#6f52c4', 'accent-ink': '#ffffff', warn: '#8a5200', bad: '#b3261e', glass: '#ffffffeb',
    },
    scene: { bg: 0xfdf6f0, grid: 0xf3e1ea, gridBold: 0xdcc4de, item: 0xb9a4f0, edge: 0x6f52c4, glow: 0x000000, opacity: 0.6 },
  },
  // Pastels: soft paper, one gentle color each.
  {
    id: 'peach', name: 'Peach', night: false, swatch: ['#fff4ec', '#ffb38a'],
    css: {
      bg: '#fff4ec', surface: '#ffffff', tint: '#ffe3d0', text: '#4a3328', muted: '#7d5f51', line: '#f6dccb', 'line-strong': '#b3907e',
      accent: '#a94c18', 'accent-ink': '#ffffff', warn: '#8a5200', bad: '#b3261e', glass: '#ffffffeb',
    },
    scene: { bg: 0xfff4ec, grid: 0xf6dfd0, gridBold: 0xe6bfa8, item: 0xffb38a, edge: 0xa94c18, glow: 0x000000, opacity: 0.6 },
  },
  {
    id: 'mint', name: 'Mint', night: false, swatch: ['#f0faf4', '#8fdcb8'],
    css: {
      bg: '#f0faf4', surface: '#ffffff', tint: '#d9f2e3', text: '#25423a', muted: '#547266', line: '#d5eadd', 'line-strong': '#86a898',
      accent: '#1c7354', 'accent-ink': '#ffffff', warn: '#8a5200', bad: '#b3261e', glass: '#ffffffeb',
    },
    scene: { bg: 0xf0faf4, grid: 0xdcefe4, gridBold: 0xb7d9c6, item: 0x8fdcb8, edge: 0x1c7354, glow: 0x000000, opacity: 0.6 },
  },
  {
    id: 'sky', name: 'Sky', night: false, swatch: ['#f0f7fd', '#9cc8f5'],
    css: {
      bg: '#f0f7fd', surface: '#ffffff', tint: '#d9eafa', text: '#263a52', muted: '#566b84', line: '#d6e4f2', 'line-strong': '#8aa2bd',
      accent: '#2567ad', 'accent-ink': '#ffffff', warn: '#8a5200', bad: '#b3261e', glass: '#ffffffeb',
    },
    scene: { bg: 0xf0f7fd, grid: 0xdbe8f4, gridBold: 0xb5cde6, item: 0x9cc8f5, edge: 0x2567ad, glow: 0x000000, opacity: 0.6 },
  },
  {
    id: 'lilac', name: 'Lilac', night: false, swatch: ['#f7f2fd', '#cdb4f5'],
    css: {
      bg: '#f7f2fd', surface: '#ffffff', tint: '#e8dcf8', text: '#3b2f52', muted: '#6b5f84', line: '#e4d9f1', 'line-strong': '#a091ba',
      accent: '#7446ba', 'accent-ink': '#ffffff', warn: '#8a5200', bad: '#b3261e', glass: '#ffffffeb',
    },
    scene: { bg: 0xf7f2fd, grid: 0xe9dff3, gridBold: 0xcfbfe6, item: 0xcdb4f5, edge: 0x7446ba, glow: 0x000000, opacity: 0.6 },
  },
  {
    id: 'butter', name: 'Butter', night: false, swatch: ['#fffbe8', '#f5dc7a'],
    css: {
      bg: '#fffbe8', surface: '#ffffff', tint: '#fbf0bf', text: '#453c1c', muted: '#6f6438', line: '#f0e6b8', 'line-strong': '#a89a5c',
      accent: '#7d6000', 'accent-ink': '#ffffff', warn: '#8a5200', bad: '#b3261e', glass: '#ffffffeb',
    },
    scene: { bg: 0xfffbe8, grid: 0xf3eabf, gridBold: 0xddd08e, item: 0xf5dc7a, edge: 0x7d6000, glow: 0x000000, opacity: 0.6 },
  },
  {
    id: 'blush', name: 'Blush', night: false, swatch: ['#fff1f4', '#f7a8c0'],
    css: {
      bg: '#fff1f4', surface: '#ffffff', tint: '#ffdbe4', text: '#4d2a36', muted: '#805967', line: '#f6d6de', 'line-strong': '#b88a98',
      accent: '#b03463', 'accent-ink': '#ffffff', warn: '#8a5200', bad: '#b3261e', glass: '#ffffffeb',
    },
    scene: { bg: 0xfff1f4, grid: 0xf6dce3, gridBold: 0xe8b9c7, item: 0xf7a8c0, edge: 0xb03463, glow: 0x000000, opacity: 0.6 },
  },
  {
    id: 'blueprint', name: 'Blueprint', night: true, swatch: ['#0f3572', '#ffe27a'],
    css: {
      bg: '#0f3572', surface: '#16438a', tint: '#2255a8', text: '#eef5ff', muted: '#bccfee', line: '#2c5cab', 'line-strong': '#8eaee2',
      accent: '#ffe27a', 'accent-ink': '#2a2200', warn: '#ffd166', bad: '#ffc2bd', glass: '#16438ae6',
    },
    scene: { bg: 0x0f3572, grid: 0x24509a, gridBold: 0x6f97d8, item: 0xffffff, edge: 0xffffff, glow: 0x000000, opacity: 0.16 },
  },
  {
    id: 'sunset', name: 'Sunset', night: true, swatch: ['#1d0f1e', '#ff9f5a'],
    css: {
      bg: '#1d0f1e', surface: '#2a1629', tint: '#47223c', text: '#ffeede', muted: '#cfa9ad', line: '#46263f', 'line-strong': '#9a6f81',
      accent: '#ff9f5a', 'accent-ink': '#2a1000', warn: '#ffd166', bad: '#ffb0a8', glass: '#2a1629e6',
    },
    scene: { bg: 0x1d0f1e, grid: 0x3a1d35, gridBold: 0x6b3550, item: 0xff8a4c, edge: 0xffd1a8, glow: 0x5a1f00, opacity: 0.5 },
  },
  // Sunset's family: a deep sky in one hue, a glow in another.
  {
    id: 'dawn', name: 'Dawn', night: true, swatch: ['#1e1016', '#ff668c'],
    css: {
      bg: '#1e1016', surface: '#2b171f', tint: '#482332', text: '#ffe5ec', muted: '#d2acb6', line: '#462533', 'line-strong': '#9f7586',
      accent: '#ff668c', 'accent-ink': '#240009', warn: '#ffd166', bad: '#ffb0a8', glass: '#2b171fe6',
    },
    scene: { bg: 0x1e1016, grid: 0x3a1d29, gridBold: 0x6a344b, item: 0xff527d, edge: 0xffadc2, glow: 0x5c0017, opacity: 0.5 },
  },
  {
    id: 'dusk', name: 'Dusk', night: true, swatch: ['#16101e', '#d966ff'],
    css: {
      bg: '#16101e', surface: '#1f172b', tint: '#322348', text: '#f9e5ff', muted: '#c9acd2', line: '#332546', 'line-strong': '#86759f',
      accent: '#d966ff', 'accent-ink': '#1b0024', warn: '#ffd166', bad: '#ffb0a8', glass: '#1f172be6',
    },
    scene: { bg: 0x16101e, grid: 0x291d3a, gridBold: 0x4b346a, item: 0xd452ff, edge: 0xebadff, glow: 0x45005c, opacity: 0.5 },
  },
  {
    id: 'twilight', name: 'Twilight', night: true, swatch: ['#10111e', '#ff66cc'],
    css: {
      bg: '#10111e', surface: '#17192b', tint: '#232648', text: '#ffe5f6', muted: '#d2acc6', line: '#252846', 'line-strong': '#75789f',
      accent: '#ff66cc', 'accent-ink': '#240018', warn: '#ffd166', bad: '#ffb0a8', glass: '#17192be6',
    },
    scene: { bg: 0x10111e, grid: 0x1d1f3a, gridBold: 0x34396a, item: 0xff52c5, edge: 0xffade4, glow: 0x5c003d, opacity: 0.5 },
  },
  {
    id: 'ember', name: 'Ember', night: true, swatch: ['#1e1210', '#ff7a66'],
    css: {
      bg: '#1e1210', surface: '#2b1a17', tint: '#482823', text: '#ffe9e5', muted: '#d2b1ac', line: '#462a25', 'line-strong': '#9f7a75',
      accent: '#ff7a66', 'accent-ink': '#240500', warn: '#ffd166', bad: '#ffb0a8', glass: '#2b1a17e6',
    },
    scene: { bg: 0x1e1210, grid: 0x3a211d, gridBold: 0x6a3b34, item: 0xff6952, edge: 0xffb8ad, glow: 0x5c0c00, opacity: 0.5 },
  },
  {
    id: 'golden', name: 'Golden hour', night: true, swatch: ['#1e1610', '#ffd666'],
    css: {
      bg: '#1e1610', surface: '#2b2017', tint: '#483423', text: '#fff8e5', muted: '#d2c8ac', line: '#463425', 'line-strong': '#9f8875',
      accent: '#ffd666', 'accent-ink': '#241a00', warn: '#ffd166', bad: '#ffb0a8', glass: '#2b2017e6',
    },
    scene: { bg: 0x1e1610, grid: 0x3a2a1d, gridBold: 0x6a4d34, item: 0xffd152, edge: 0xffe9ad, glow: 0x5c4300, opacity: 0.5 },
  },
  {
    id: 'aurora', name: 'Aurora', night: true, swatch: ['#101c1e', '#66ffb3'],
    css: {
      bg: '#101c1e', surface: '#17282b', tint: '#234248', text: '#e5fff2', muted: '#acd2bf', line: '#254046', 'line-strong': '#75989f',
      accent: '#66ffb3', 'accent-ink': '#002412', warn: '#ffd166', bad: '#ffb0a8', glass: '#17282be6',
    },
    scene: { bg: 0x101c1e, grid: 0x1d353a, gridBold: 0x34616a, item: 0x52ffa8, edge: 0xadffd6, glow: 0x005c2e, opacity: 0.5 },
  },
  {
    id: 'lagoon', name: 'Lagoon', night: true, swatch: ['#10161e', '#66f2ff'],
    css: {
      bg: '#10161e', surface: '#171f2b', tint: '#233248', text: '#e5fdff', muted: '#accfd2', line: '#253346', 'line-strong': '#75869f',
      accent: '#66f2ff', 'accent-ink': '#002124', warn: '#ffd166', bad: '#ffb0a8', glass: '#171f2be6',
    },
    scene: { bg: 0x10161e, grid: 0x1d293a, gridBold: 0x344b6a, item: 0x52f1ff, edge: 0xadf8ff, glow: 0x00545c, opacity: 0.5 },
  },
  {
    id: 'afterglow', name: 'Afterglow', night: true, swatch: ['#13101e', '#ff9466'],
    css: {
      bg: '#13101e', surface: '#1c172b', tint: '#2c2348', text: '#ffede5', muted: '#d2b8ac', line: '#2e2546', 'line-strong': '#7f759f',
      accent: '#ff9466', 'accent-ink': '#240b00', warn: '#ffd166', bad: '#ffb0a8', glass: '#1c172be6',
    },
    scene: { bg: 0x13101e, grid: 0x241d3a, gridBold: 0x42346a, item: 0xff8652, edge: 0xffc6ad, glow: 0x5c1c00, opacity: 0.5 },
  },
];

// The theme to draw with. `prefersDark` settles Auto.
export function resolveTheme(id, prefersDark) {
  const found = THEMES.find((theme) => theme.id === id) ?? THEMES[0];
  return found.id === 'auto' ? THEMES.find((theme) => theme.id === (prefersDark ? 'dark' : 'light')) : found;
}

// Specks that drift through the picture. The first is none.
export const EFFECTS = [
  { id: 'none', name: 'None' },
  { id: 'stars', name: 'Stars' },
  { id: 'dust', name: 'Dust' },
  { id: 'snow', name: 'Snow' },
  { id: 'fireflies', name: 'Fireflies' },
];
export const effectOf = (id) => EFFECTS.find((effect) => effect.id === id) ?? EFFECTS[0];

// How the things are drawn. Each keeps its true size; only the surface changes.
export const STYLES = [
  { id: 'real', name: 'Real' },
  { id: 'clay', name: 'Clay' }, // one matte color each, no shine or pattern
  { id: 'glass', name: 'Glass' }, // see-through, in the thing's own color
  { id: 'lines', name: 'Lines' }, // edges only, like a drawing
];

// Skins by thing. The first is the one it starts with. A color pair is [day, night]. `pattern` names a
// drawn texture in scene.js.
export const SKINS = {
  can: [
    { id: 'red', name: 'Red', body: [0xc8372d, 0xf0503f] },
    { id: 'blue', name: 'Blue', body: [0x1f5fbf, 0x4a8cff] },
    { id: 'green', name: 'Green', body: [0x2e8b3d, 0x4fd067] },
    { id: 'silver', name: 'Silver', body: [0xc9ccd1, 0xdfe3ea], metal: true },
    { id: 'stripes', name: 'Stripes', body: [0xffffff, 0xffffff], pattern: 'stripes' },
  ],
  // The hand's skins go on any of its shapes (HAND_MODELS). `joint` colors its joints and cuff, `glow`
  // lights them, `dot` is the CSS for a patterned skin's swatch. Patterns here are drawn in hands.js.
  hand: [
    { id: 'plain', name: 'Plain', body: [0xcfc8bd, 0xe6d3bd] },
    { id: 'tone-1', name: 'Tone 1', body: [0xf6d7c0, 0xf6d7c0] },
    { id: 'tone-2', name: 'Tone 2', body: [0xe9bd9b, 0xe9bd9b] },
    { id: 'tone-3', name: 'Tone 3', body: [0xd39d75, 0xd39d75] },
    { id: 'tone-4', name: 'Tone 4', body: [0xb07a52, 0xb47e56] },
    { id: 'tone-5', name: 'Tone 5', body: [0x8a5a3a, 0x966442] },
    { id: 'tone-6', name: 'Tone 6', body: [0x5c3a26, 0x6e4731] },
    { id: 'glove', name: 'Yellow glove', body: [0xf2c230, 0xffd84a], rough: 0.35 },
    { id: 'glove-blue', name: 'Blue glove', body: [0x3f7fd6, 0x5c9bf0], rough: 0.35 },
    { id: 'glove-pink', name: 'Pink glove', body: [0xf07aa6, 0xff94bb], rough: 0.35 },
    { id: 'glove-green', name: 'Green glove', body: [0x3fae7a, 0x58cf95], rough: 0.35 },
    { id: 'glove-black', name: 'Black glove', body: [0x26282d, 0x4a4e58], rough: 0.3 },
    { id: 'robot', name: 'Steel robot', body: [0x8d98a8, 0xaab6c8], metal: true, glow: [0x2fb8ff, 0x5cd0ff] },
    { id: 'robot-copper', name: 'Copper robot', body: [0xb8724a, 0xd08a60], metal: true, glow: [0x4fe0a0, 0x6ff0b8] },
    { id: 'robot-black', name: 'Black robot', body: [0x30343c, 0x525866], metal: true, glow: [0xff4a3d, 0xff6a5e] },
    { id: 'robot-white', name: 'White robot', body: [0xe9edf2, 0xf2f5f9], rough: 0.25, joint: [0x30343c, 0x525866], glow: [0xffa51f, 0xffb84a] },
    { id: 'robot-gold', name: 'Gold robot', body: [0xc9a13a, 0xe6c05a], metal: true, joint: [0x6b5320, 0x8a6c2a] },
    { id: 'wood', name: 'Wood', body: [0xd2a76f, 0xd2a76f], pattern: 'wood', joint: [0x9a6a3a, 0x9a6a3a], dot: 'linear-gradient(90deg, #d2a76f 40%, #b98a52 40% 55%, #d2a76f 55%)' },
    { id: 'walnut', name: 'Walnut', body: [0x6b452b, 0x6b452b], pattern: 'walnut', joint: [0x3d2616, 0x3d2616], dot: 'linear-gradient(90deg, #6b452b 40%, #4a2d1a 40% 55%, #6b452b 55%)' },
    { id: 'mitt-quilt', name: 'Oven mitt', body: [0xd9483b, 0xd9483b], pattern: 'quilt', rough: 0.95, joint: [0xf4e6d8, 0xf4e6d8], dot: 'repeating-linear-gradient(45deg, #d9483b 0 4px, #ffd9d2 4px 5px)' },
    { id: 'mitt-stripes', name: 'Striped mitten', body: [0x2f5d9f, 0x2f5d9f], pattern: 'stripes', rough: 0.95, joint: [0x2f5d9f, 0x2f5d9f], dot: 'repeating-linear-gradient(0deg, #f4f1ea 0 3px, #2f5d9f 3px 6px)' },
    { id: 'mitt-dots', name: 'Dotted mitten', body: [0x2f8a57, 0x2f8a57], pattern: 'dots', rough: 0.95, joint: [0xf4f1ea, 0xf4f1ea], dot: 'radial-gradient(circle, #f4f1ea 30%, #2f8a57 32%)' },
    { id: 'mitt-knit', name: 'Knitted mitten', body: [0x8f97a3, 0x8f97a3], pattern: 'knit', rough: 1, joint: [0x5f6772, 0x5f6772], dot: 'repeating-linear-gradient(60deg, #8f97a3 0 3px, #c9cfd8 3px 5px)' },
    { id: 'mitt-wool', name: 'Red wool mitten', body: [0xb5303a, 0xcf4852], rough: 1, joint: [0xf4f1ea, 0xf4f1ea] },
  ],
  burrito: [
    { id: 'tortilla', name: 'Tortilla', body: [0xffffff, 0xffffff], pattern: 'tortilla', dot: 'radial-gradient(circle at 35% 40%, #b98a52 18%, #ecd3a4 20%)' },
    { id: 'foil-half', name: 'Half in foil', body: [0xffffff, 0xffffff], pattern: 'tortilla', foil: 'half', dot: 'linear-gradient(90deg, #ecd3a4 50%, #cfd3d8 50%)' },
    { id: 'foil', name: 'In foil', body: [0xcfd3d8, 0xe2e6ec], metal: true, foil: 'all' },
    { id: 'spinach', name: 'Spinach wrap', body: [0x8fae5c, 0xa5c470], rough: 0.9 },
    { id: 'tomato', name: 'Tomato wrap', body: [0xd98a5a, 0xe89c6c], rough: 0.9 },
  ],
  card: [
    { id: 'teal', name: 'Teal', body: [0x2f6f8f, 0x35b8c6] },
    { id: 'black', name: 'Black', body: [0x1c1d22, 0x3a3d48] },
    { id: 'gold', name: 'Gold', body: [0xc9a13a, 0xe6c05a], metal: true },
    { id: 'rose', name: 'Rose', body: [0xc75a7c, 0xf08aa8] },
  ],
  phone: [
    { id: 'dark', name: 'Dark', body: [0x2a2d33, 0x5a6178], screen: [0x0c0d10, 0x171a24] },
    { id: 'silver', name: 'Silver', body: [0xd5d8de, 0xe4e7ed], screen: [0x0c0d10, 0x171a24], metal: true },
    { id: 'on', name: 'Screen on', body: [0x2a2d33, 0x5a6178], screen: [0xffffff, 0xffffff], pattern: 'apps' },
  ],
  plate: [
    { id: 'white', name: 'White', body: [0xf2f0ea, 0xf6eef4] },
    { id: 'rim', name: 'Blue rim', body: [0xf2f0ea, 0xf6eef4], rim: [0x2c56b8, 0x4f7fe6] },
    { id: 'clay', name: 'Terracotta', body: [0xb8623c, 0xd07a50], rough: 0.9 },
    { id: 'slate', name: 'Slate', body: [0x3c4148, 0x596069], rough: 0.8 },
  ],
  paper: [
    { id: 'blank', name: 'Blank', body: [0xffffff, 0xeef4ff] },
    { id: 'lined', name: 'Lined', body: [0xffffff, 0xffffff], pattern: 'lined' },
    { id: 'grid', name: 'Grid', body: [0xffffff, 0xffffff], pattern: 'grid' },
    { id: 'kraft', name: 'Kraft', body: [0xc9a57a, 0xd8b68c] },
  ],
  bag: [
    { id: 'green', name: 'Green', body: [0x2f5d50, 0x3f7a69] },
    { id: 'black', name: 'Black', body: [0x23252b, 0x3a3d46] },
    { id: 'navy', name: 'Navy', body: [0x27375f, 0x3c5290] },
    { id: 'red', name: 'Red', body: [0x9c2f2f, 0xc24a4a] },
    { id: 'silver', name: 'Silver', body: [0xb9bec6, 0xd5d9e0], metal: true },
  ],
};

// The chosen skin of a thing, or its first when the choice is missing or no longer exists.
export const skinOf = (thingId, chosen) => SKINS[thingId].find((skin) => skin.id === chosen?.[thingId]) ?? SKINS[thingId][0];

// The shapes the hand comes in (hands.js builds them). The first is the one it starts with.
export const HAND_MODELS = [
  { id: 'jointed', name: 'Jointed' },
  { id: 'paddle', name: 'Simple' },
  { id: 'mitten', name: 'Mitten' },
  { id: 'blocky', name: 'Blocky' },
  { id: 'cutout', name: 'Paper' },
  { id: 'bones', name: 'Bones' },
];
export const handModelOf = (id) => HAND_MODELS.find((model) => model.id === id) ?? HAND_MODELS[0];
