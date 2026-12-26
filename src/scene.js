// Draws the item and the things beside it, at true scale: one unit is one meter. That is what lets the
// same row stand on a real counter in AR.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { UNITS, arrange, coverCrop, footprint, formatLength, isFlat, lookOf } from './size.js';
import { handModelOf, resolveTheme, skinOf } from './themes.js';
import { buildGripHand, buildHand, buildPinchHand } from './hands.js';

// The picture's colors come from the theme (themes.js); `night` picks the lighter of a [day, night] pair.
let palette = resolveTheme('light').scene;
let night = false;
const pick = (color) => (Array.isArray(color) ? color[night ? 1 : 0] : color);
const material = (color, more = {}) => new THREE.MeshStandardMaterial({ color: pick(color), roughness: 0.7, ...more });
// A skin's main surface: shiny when it says metal, as rough as it says, patterned when it names a pattern.
const surface = (skin, more = {}) => material(skin.body, {
  ...(skin.metal ? { metalness: 0.7, roughness: 0.3 } : {}),
  ...(skin.rough ? { roughness: skin.rough } : {}),
  ...more,
});

// Patterns are drawn once on a small canvas and wrapped onto the model.
const drawn = new Map();
function pattern(name) {
  if (drawn.has(name)) return drawn.get(name);
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = name === 'stripes' ? [256, 128] : [256, 320];
  const pen = canvas.getContext('2d');
  const { width, height } = canvas;
  pen.fillStyle = '#ffffff';
  pen.fillRect(0, 0, width, height);
  if (name === 'stripes') {
    // Slanted bands around a can.
    ['#e23d6d', '#ffb22e', '#2aa5a0'].forEach((color, index) => {
      pen.fillStyle = color;
      for (let x = -height + index * 28; x < width + height; x += 84) {
        pen.beginPath();
        pen.moveTo(x, height); pen.lineTo(x + 20, height); pen.lineTo(x + 20 + height, 0); pen.lineTo(x + height, 0);
        pen.fill();
      }
    });
  } else if (name === 'lined' || name === 'grid') {
    pen.strokeStyle = '#8fb4e8';
    pen.lineWidth = 1.5;
    for (let y = 40; y < height; y += name === 'grid' ? 16 : 14) { pen.beginPath(); pen.moveTo(0, y); pen.lineTo(width, y); pen.stroke(); }
    if (name === 'grid') for (let x = 16; x < width; x += 16) { pen.beginPath(); pen.moveTo(x, 0); pen.lineTo(x, height); pen.stroke(); }
    if (name === 'lined') { pen.strokeStyle = '#e88f8f'; pen.beginPath(); pen.moveTo(34, 0); pen.lineTo(34, height); pen.stroke(); }
  } else if (name === 'tortilla') {
    // Flour tortilla off the griddle: pale, with toasted patches. The same patches every time.
    pen.fillStyle = '#ecd3a4';
    pen.fillRect(0, 0, width, height);
    for (let spot = 0; spot < 46; spot += 1) {
      const [x, y, r] = [(spot * 97) % width, (spot * 61) % height, 5 + ((spot * 13) % 12)];
      pen.fillStyle = `rgba(150, 96, 44, ${0.18 + ((spot * 7) % 10) / 28})`;
      pen.beginPath();
      pen.ellipse(x, y, r, r * 0.7, spot, 0, Math.PI * 2);
      pen.fill();
    }
  } else if (name === 'apps') {
    // A home screen: a soft sky and rows of rounded squares. No real app's icon.
    const sky = pen.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#4e6bff'); sky.addColorStop(1, '#c04be0');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, width, height);
    const tiles = ['#ffd45e', '#5ee08a', '#ff7a6b', '#7fd3ff', '#ffffff', '#ffb0e0'];
    for (let rowAt = 0; rowAt < 4; rowAt += 1) {
      for (let column = 0; column < 4; column += 1) {
        pen.fillStyle = tiles[(rowAt * 3 + column) % tiles.length];
        pen.beginPath();
        pen.roundRect(22 + column * 56, 40 + rowAt * 62, 40, 40, 10);
        pen.fill();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.userData.shared = true; // kept between redraws: clear() must not throw it away
  drawn.set(name, texture);
  return texture;
}

// Each builder returns a group that sits on y = 0, centered, at the size given in THINGS.
const BUILDERS = {
  can(skin) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.033, 0.033, 0.104, 40),
      surface(skin, { roughness: 0.35, metalness: skin.metal ? 0.7 : 0.3, ...(skin.pattern ? { map: pattern(skin.pattern) } : {}) }),
    );
    body.position.y = 0.008 + 0.052;
    const metal = material([0xc9ccd1, 0xdfe3ea], { roughness: 0.35, metalness: 0.6 });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.033, 0.01, 40), metal);
    top.position.y = 0.117;
    const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.026, 0.008, 40), metal);
    bottom.position.y = 0.004;
    group.add(body, top, bottom);
    return group;
  },
  card(skin) {
    const group = new THREE.Group();
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.0856, 0.0008, 0.054), surface(skin));
    card.position.y = 0.0004;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.0002, 0.009), material(skin.id === 'gold' ? 0xf4f1e6 : 0xe3c46a, { metalness: 0.6, roughness: 0.3 }));
    stripe.position.set(-0.026, 0.0009, -0.004);
    group.add(card, stripe);
    return group;
  },
  // Rolled and tucked, lying on its seam: about 6 1/2 in long.
  burrito(skin) {
    const group = new THREE.Group();
    const [radius, length] = [0.034, 0.165];
    const roll = (r, more) => {
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, length - radius * 2, 12, 28), more);
      mesh.rotation.z = Math.PI / 2;
      return mesh;
    };
    const body = roll(radius, surface(skin, { roughness: skin.metal ? 0.45 : 0.9, ...(skin.pattern ? { map: pattern(skin.pattern) } : {}) }));
    const holder = new THREE.Group().add(body);
    if (skin.foil === 'half') {
      // Foil over one end, to hold it by.
      const foil = roll(radius + 0.0012, material([0xcfd3d8, 0xe2e6ec], { metalness: 0.7, roughness: 0.45 }));
      foil.scale.y = 0.55; // the capsule's own long way, before it is laid down
      foil.position.x = length * 0.225 + 0.0006;
      holder.add(foil);
    }
    holder.scale.set(1, 0.91, 1.03); // it settles a little under its own weight
    holder.position.y = radius * 0.91;
    group.add(holder);
    return group;
  },
  phone(skin) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.008, 0.15), surface(skin, { roughness: 0.4 }));
    body.position.y = 0.004;
    // Only the face that looks up carries the picture; the thin sides stay dark.
    const glass = material(skin.screen, { roughness: 0.15, ...(skin.pattern ? { map: pattern(skin.pattern), emissive: 0x222222 } : {}) });
    const side = material(0x0c0d10);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.0004, 0.144), [side, side, glass, side, side, side]);
    screen.position.y = 0.0082;
    group.add(body, screen);
    return group;
  },
  plate(skin) {
    const profile = [[0, 0], [0.085, 0], [0.095, 0.006], [0.1335, 0.025], [0.1335, 0.022], [0.092, 0.009], [0, 0.006]];
    const group = new THREE.Group();
    group.add(new THREE.Mesh(
      new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 64),
      surface(skin, { roughness: skin.rough ?? 0.3, side: THREE.DoubleSide }),
    ));
    if (skin.rim) {
      // A painted band just inside the edge, following the slope of the rim.
      const band = [[0.118, 0.0195], [0.129, 0.0245]];
      group.add(new THREE.Mesh(
        new THREE.LatheGeometry(band.map(([x, y]) => new THREE.Vector2(x, y + 0.0004)), 64),
        material(skin.rim, { roughness: 0.3, side: THREE.DoubleSide }),
      ));
    }
    return group;
  },
  paper(skin) {
    const top = surface(skin, { roughness: 0.9, ...(skin.pattern ? { map: pattern(skin.pattern) } : {}) });
    const edge = surface(skin, { roughness: 0.9 });
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.2159, 0.0004, 0.2794), [edge, edge, top, edge, edge, edge]);
    sheet.position.y = 0.0002;
    return new THREE.Group().add(sheet);
  },
  // A carry-on bag, 22 x 14 x 9 in with its wheels and grip: the size most airlines allow.
  bag(skin) {
    const group = new THREE.Group();
    const shell = surface(skin, { roughness: 0.55 });
    const trim = material([0x1c1d21, 0x2c2e35], { roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.356, 0.5, 0.229), shell);
    body.position.y = 0.03 + 0.25;
    group.add(body);
    // Ribs down the front and back, so it reads as a hard case.
    for (const x of [-0.11, 0, 0.11]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.44, 0.235), shell);
      rib.position.set(x, 0.03 + 0.25, 0);
      group.add(rib);
    }
    for (const x of [-0.15, 0.15]) {
      for (const z of [-0.085, 0.085]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.018, 20), trim);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, 0.02, z);
        group.add(wheel);
      }
    }
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.03), trim);
    grip.position.y = 0.559 - 0.006;
    group.add(grip);
    for (const x of [-0.06, 0.06]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.024, 0.02), trim);
      post.position.set(x, 0.53 + 0.011, 0);
      group.add(post);
    }
    return group;
  },
};

// Redraws a built thing in another style: clay (one matte color), glass (see-through) or lines (edges only).
function restyle(group, style, ink) {
  if (style === 'real') return;
  const color = new THREE.Color(ink);
  const meshes = [];
  group.traverse((node) => node.isMesh && meshes.push(node));
  for (const mesh of meshes) {
    for (const old of [mesh.material].flat()) old.dispose();
    if (style === 'lines') {
      const lines = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), new THREE.LineBasicMaterial({ color }));
      mesh.add(lines);
      mesh.material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.08, depthWrite: false });
    } else if (style === 'glass') {
      mesh.material = new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.4, roughness: 0.15, depthWrite: false, side: THREE.DoubleSide });
    } else {
      mesh.material = new THREE.MeshStandardMaterial({ color: color.clone().lerp(new THREE.Color(night ? 0xffffff : 0xf2ede4), 0.55), roughness: 1 });
    }
  }
}

// The item's shape, centered on the origin, w across, d deep and h tall on the outside whatever its look.
function itemGeometry(item, look, w, d, h) {
  if (look === 'burrito') {
    // Rolled, lying along the counter, its ends tucked round.
    const radius = Math.min(d, w) / 2;
    return new THREE.CapsuleGeometry(radius, Math.max(w - radius * 2, 0.0001), 12, 40).rotateZ(Math.PI / 2);
  }
  if (look === 'deli') {
    // A deli cup: narrower at the foot, with a rim the lid snaps onto.
    const rim = Math.min(h * 0.12, 0.008);
    const cup = new THREE.CylinderGeometry(w / 2 * 0.965, w / 2 * 0.78, h - rim, 64).translate(0, -rim / 2, 0);
    const lip = new THREE.CylinderGeometry(w / 2, w / 2, rim, 64).translate(0, h / 2 - rim / 2, 0);
    return mergeGeometries([cup, lip]);
  }
  if (look === 'bottle') {
    // A bottle, turned on a lathe: straight sides, a shoulder, a neck and a cap. Centered like the rest.
    const r = w / 2;
    const profile = [[0, 0], [r * 0.9, 0], [r, h * 0.03], [r, h * 0.62], [r * 0.93, h * 0.7], [r * 0.62, h * 0.8], [r * 0.4, h * 0.86], [r * 0.38, h * 0.92], [r * 0.46, h * 0.925], [r * 0.46, h * 0.99], [r * 0.42, h], [0, h]];
    return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y - h / 2)), 64);
  }
  if (look === 'flask' || look === 'tumbler') {
    // Insulated, turned on a lathe: a band where the lid screws on, a domed lid, and a spout standing up at
    // one side of it. A bottle's sides run straight to a rounded foot; a tumbler's lean in below the middle
    // to a foot narrow enough for a cup holder. Neither has a soda bottle's shoulder and neck.
    const r = w / 2;
    const foot = look === 'tumbler' ? 0.74 : 1;
    const body = look === 'tumbler'
      ? [[0, 0], [r * foot * 0.9, 0], [r * foot, h * 0.025], [r * 0.8, h * 0.3], [r * 0.93, h * 0.5], [r, h * 0.62], [r, h * 0.78]]
      : [[0, 0], [r * 0.86, 0], [r * 0.97, h * 0.012], [r, h * 0.035], [r, h * 0.78]];
    const lid = [[r * 0.95, h * 0.785], [r * 0.95, h * 0.8], [r, h * 0.805], [r, h * 0.87], [r * 0.93, h * 0.91], [r * 0.7, h * 0.94], [0, h * 0.95]];
    const turned = new THREE.LatheGeometry([...body, ...lid].map(([x, y]) => new THREE.Vector2(x, y - h / 2)), 64);
    const spout = new THREE.CylinderGeometry(r * 0.3, r * 0.42, h * 0.1, 32).translate(r * 0.42, h / 2 - h * 0.05, 0);
    return mergeGeometries([turned, spout]);
  }
  if (look === 'cup') {
    // A drinking cup: wide at the mouth, narrow at the foot, a rolled rim.
    const rim = Math.min(h * 0.05, 0.005);
    const body = new THREE.CylinderGeometry(w / 2 * 0.97, w / 2 * 0.68, h - rim, 64).translate(0, -rim / 2, 0);
    const lip = new THREE.CylinderGeometry(w / 2, w / 2 * 0.985, rim, 64).translate(0, h / 2 - rim / 2, 0);
    return mergeGeometries([body, lip]);
  }
  if (look === 'takeout' && !isFlat(item)) {
    // A takeout box: round corners, sides leaning in toward the foot, and a lid's rim on top.
    const rim = Math.min(h * 0.14, 0.008);
    const tub = (width, depth, tall, foot) => {
      const r = Math.min(width, depth) * 0.16;
      const outline = new THREE.Shape();
      outline.moveTo(-width / 2 + r, -depth / 2);
      outline.lineTo(width / 2 - r, -depth / 2);
      outline.quadraticCurveTo(width / 2, -depth / 2, width / 2, -depth / 2 + r);
      outline.lineTo(width / 2, depth / 2 - r);
      outline.quadraticCurveTo(width / 2, depth / 2, width / 2 - r, depth / 2);
      outline.lineTo(-width / 2 + r, depth / 2);
      outline.quadraticCurveTo(-width / 2, depth / 2, -width / 2, depth / 2 - r);
      outline.lineTo(-width / 2, -depth / 2 + r);
      outline.quadraticCurveTo(-width / 2, -depth / 2, -width / 2 + r, -depth / 2);
      const made = new THREE.ExtrudeGeometry(outline, { depth: tall, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2);
      // Lean the sides in: full size at the top, `foot` of it at the bottom.
      const at = made.attributes.position;
      for (let index = 0; index < at.count; index += 1) {
        const grow = foot + (1 - foot) * (at.getY(index) / tall);
        at.setXYZ(index, at.getX(index) * grow, at.getY(index), at.getZ(index) * grow);
      }
      made.computeVertexNormals();
      return made;
    };
    const body = tub(w * 0.965, d * 0.965, h - rim, 0.86).translate(0, -h / 2, 0);
    const lip = tub(w, d, rim, 1).translate(0, h / 2 - rim, 0);
    return mergeGeometries([body, lip]);
  }
  return item.shape === 'cylinder' ? new THREE.CylinderGeometry(w / 2, w / 2, h, 64) : new THREE.BoxGeometry(w, h, d);
}

export function createScene(canvas, labelLayer) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.xr.enabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.005, 50);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a80, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(0.4, 1, 0.6);
  scene.add(sun);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI / 2 - 0.02; // never look up from under the counter
  controls.addEventListener('change', () => draw());

  const row = new THREE.Group(); // the item and the things; in AR this is what gets placed
  const ground = new THREE.Group();
  scene.add(row, ground);

  let labels = [];
  let state = null;
  let inAR = false;
  const ar = { itemOnly: false, sizes: true }; // what the camera view shows; set from its buttons
  let lit = []; // the materials of the highlighted thing
  let was = '';
  let fading = 0;
  let insets = { right: 0, bottom: 0, top: 0 }; // parts of the picture that controls cover, in CSS pixels

  const colors = () => palette;

  function clear(group) {
    group.traverse((node) => {
      node.geometry?.dispose();
      for (const one of [node.material].flat()) {
        if (one?.map?.userData.once) one.map.dispose(); // shared pattern textures are kept
        one?.dispose();
      }
    });
    group.clear();
  }

  // One picture at a time is kept as a texture; a new one replaces it.
  let kept = null;
  function pictureTexture(url, crop) {
    if (kept?.url !== url) {
      kept?.texture.dispose();
      const texture = new THREE.TextureLoader().load(url, () => draw());
      texture.colorSpace = THREE.SRGBColorSpace;
      kept = { url, texture };
    }
    kept.texture.repeat.set(...crop.repeat);
    kept.texture.offset.set(...crop.offset);
    return kept.texture;
  }

  function buildItem(item, unit, picture) {
    const { w, d, h } = footprint(item);
    const tint = colors();
    const look = lookOf(item);
    const geometry = itemGeometry(item, look, w, d, h);
    const group = new THREE.Group();
    const plain = material(tint.item, { transparent: true, opacity: isFlat(item) ? 0.9 : tint.opacity, depthWrite: false, emissive: tint.glow });
    let faces = plain;
    if (isFlat(item) && picture) {
      // Their picture on both faces, covering the sheet without stretching.
      const crop = coverCrop(picture.aspect, w / d);
      const front = new THREE.MeshBasicMaterial({ map: pictureTexture(picture.url, crop) });
      faces = [plain, plain, front, front, plain, plain];
    }
    const solid = new THREE.Mesh(geometry, faces);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 30), new THREE.LineBasicMaterial({ color: tint.edge }));
    solid.position.y = h / 2;
    edges.position.y = h / 2;
    group.add(solid, edges);
    const size = (meters) => formatLength(meters, unit);
    const marks = look === 'burrito' ? [[`L ${size(w)}`, 0, h, 0], [`Across ${size(d)}`, -w / 2, h / 2, 0]]
      : item.shape === 'cylinder' ? [[`Across ${size(w)}`, 0, h, 0], [`H ${size(h)}`, -w / 2, h / 2, 0]]
      : [[`L ${size(w)}`, 0, 0, d / 2], [`W ${size(d)}`, -w / 2, h, 0], ...(isFlat(item) ? [] : [[`H ${size(h)}`, -w / 2, h / 2, d / 2]])];
    return { group, marks };
  }

  function buildGround(size, unit) {
    const { grid: step, gridBold } = UNITS[unit];
    const tint = colors();
    const half = (length) => Math.ceil((length / 2 + step * 2) / step);
    const nx = half(size.width);
    const nz = half(size.depth);
    const thin = [];
    const bold = [];
    for (let i = -nx; i <= nx; i += 1) (i % gridBold ? thin : bold).push(i * step, 0, -nz * step, i * step, 0, nz * step);
    for (let i = -nz; i <= nz; i += 1) (i % gridBold ? thin : bold).push(-nx * step, 0, i * step, nx * step, 0, i * step);
    const lines = (points, color) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color }));
    };
    ground.add(lines(thin, tint.grid), lines(bold, tint.gridBold));
  }

  // A soft dark patch under the row, so it looks set down on the real surface and not floating over it.
  let shade = null;
  function buildShadow(size) {
    if (!shade) {
      const patch = document.createElement('canvas');
      patch.width = patch.height = 128;
      const pen = patch.getContext('2d');
      const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
      fade.addColorStop(0, '#000000aa');
      fade.addColorStop(0.55, '#00000066');
      fade.addColorStop(1, '#00000000');
      pen.fillStyle = fade;
      pen.fillRect(0, 0, 128, 128);
      shade = new THREE.CanvasTexture(patch);
    }
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(size.width * 1.5 + 0.03, size.depth * 1.5 + 0.03).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
    );
    shadow.position.y = 0.0004;
    shadow.renderOrder = -1;
    return shadow;
  }

  // A label that lives in the scene, for the camera view: it stays the same size on screen from any distance.
  function buildSign({ text, position, kind }) {
    const board = document.createElement('canvas');
    const pen = board.getContext('2d');
    const font = '600 44px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    pen.font = font;
    board.width = Math.ceil(pen.measureText(text).width) + 48;
    board.height = 72;
    pen.font = font; // a resized canvas forgets it
    pen.fillStyle = kind === 'size' ? '#191b22e6' : '#ffffffe6';
    pen.beginPath();
    pen.roundRect(0, 0, board.width, board.height, 36);
    pen.fill();
    pen.fillStyle = kind === 'size' ? '#ffffff' : '#191b22';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(text, board.width / 2, board.height / 2 + 2);
    const map = new THREE.CanvasTexture(board);
    map.colorSpace = THREE.SRGBColorSpace;
    map.userData.once = true;
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map, sizeAttenuation: false, depthTest: false, transparent: true }));
    const tall = 0.042; // as tall as this many meters seen from one meter away
    sign.scale.set((tall * board.width) / board.height, tall, 1);
    sign.position.copy(position);
    sign.renderOrder = 10;
    return sign;
  }

  // Far enough back that everything fits in the part of the picture the controls leave free.
  function fit(size) {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    const radius = Math.hypot(size.width, size.height, size.depth) / 2;
    const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const freeUp = Math.max(0.2, (height - insets.bottom - insets.top) / height);
    const freeAcross = Math.max(0.2, (width - insets.right) / height);
    const angle = Math.atan(tangent * Math.min(freeUp, freeAcross));
    const distance = (radius / Math.sin(angle)) * 1.08;
    const target = new THREE.Vector3(0, size.height / 2, 0);
    const from = new THREE.Vector3(0.45, 0.95, 1).normalize().multiplyScalar(distance);
    camera.position.copy(target).add(from);
    controls.target.copy(target);
    controls.minDistance = distance * 0.3;
    controls.maxDistance = distance * 3;
    controls.update();
  }

  function setLabels(list) {
    labelLayer.replaceChildren();
    labels = list.map(({ text, position, kind }) => {
      const element = document.createElement('span');
      element.className = `label ${kind}`;
      element.textContent = text;
      labelLayer.append(element);
      return { element, position };
    });
  }

  function placeLabels() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const point = new THREE.Vector3();
    for (const { element, position } of labels) {
      point.copy(position).applyMatrix4(row.matrixWorld).project(camera);
      element.hidden = inAR || point.z > 1;
      element.style.transform = `translate(-50%, -50%) translate(${((point.x + 1) / 2) * width}px, ${((1 - point.y) / 2) * height}px)`;
    }
  }

  function draw() {
    if (inAR) return; // the AR loop draws
    renderer.render(scene, camera);
    placeLabels();
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height || inAR) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Draw the middle of the scene in the middle of the free part, not under the controls.
    camera.setViewOffset(width, height, insets.right / 2, (insets.bottom - insets.top) / 2, width, height);
    camera.updateProjectionMatrix();
    if (state) fit(state.size);
    draw();
  }

  // What to draw: { item, things (already sized), unit, placement, labels, refit }.
  // refit: false keeps the camera where it is, so a slider shows the item itself growing.
  function update(next) {
    const { item, unit, placement = 'beside', handPose = 'auto', labels: showLabels = true, refit = true, highlight = '' } = next;
    const { skins = {}, style = 'real', pinch = 'top' } = next;
    const handModel = handModelOf(next.handModel).id;
    lit = [];
    clear(row);
    clear(ground);
    // In the camera view the things can be left out, to hold a real one (or a real hand) beside the item.
    // `solo` is one thing to show by itself, while its look is being chosen: no item, nothing else.
    const solo = !inAR && next.solo ? next.solo : null;
    const things = solo ? [solo] : inAR && ar.itemOnly ? [] : next.things;
    const size = solo
      ? { item: { x: 0, y: 0 }, things: [{ x: 0, y: 0, z: 0, pose: 'flat' }], width: solo.w, depth: solo.d, height: solo.h }
      : arrange(item, things, placement, handPose, undefined, pinch);
    const list = [];
    if (!solo) {
      const built = buildItem(item, unit, next.picture);
      built.group.position.set(size.item.x, size.item.y, 0);
      const depth = footprint(item).d;
      if (size.item.upright) {
        // A held sheet stands on its near edge: what was its width now goes up.
        built.group.rotation.x = Math.PI / 2; // its top face toward us, its far edge up
        built.group.position.y = size.item.y + depth / 2;
      }
      row.add(built.group);
      for (const [text, x, y, z] of built.marks) {
        const position = size.item.upright
          ? new THREE.Vector3(size.item.x + x, size.item.y + depth / 2 - z, y)
          : new THREE.Vector3(size.item.x + x, size.item.y + y, z);
        list.push({ text, kind: 'size', position });
      }
    }
    things.forEach((thing, index) => {
      const place = size.things[index];
      let group;
      let top = thing.h;
      if (place.pose === 'grip') {
        group = buildGripHand(handModel, item.diameter / 2, item.height, thing.scale ?? 1, skinOf('hand', skins), night);
        top = Math.max(item.height, 0.09 * (thing.scale ?? 1));
      } else if (place.pose.startsWith('pinch')) {
        // Turned so the forefinger is on the side we look from; for a side pinch the hand comes in level.
        const hand = buildPinchHand(handModel, skinOf('hand', skins), night);
        if (place.pose === 'pinch-side') hand.rotation.z = -Math.PI / 2;
        group = new THREE.Group().add(hand);
        group.rotation.y = Math.PI;
        if (thing.scale) group.scale.setScalar(thing.scale);
      } else {
        group = thing.id === 'hand' ? buildHand(handModel, skinOf('hand', skins), night) : BUILDERS[thing.id](skinOf(thing.id, skins));
        if (place.pose === 'palm') {
          // Something rests on it: turned over about its length, palm up, so the nails face the counter.
          const hand = group;
          hand.rotation.z = Math.PI;
          hand.position.y = thing.h / (thing.scale ?? 1);
          group = new THREE.Group().add(hand);
        }
        if (thing.scale) group.scale.setScalar(thing.scale);
      }
      restyle(group, style, thing.ink[night ? 1 : 0]);
      // Turned over, the palm's middle is on the other side of the hand's own middle.
      group.position.set(place.pose === 'palm' ? -place.x : place.x, place.y, place.z);
      row.add(group);
      if (thing.id === highlight) {
        // Its own color, glowing, and a ring on the counter around it (around the item, when it is held).
        const ink = new THREE.Color(thing.ink[night ? 1 : 0]);
        group.traverse((node) => {
          for (const one of [node.material].flat()) {
            if (!one?.emissive) continue; // lines have no glow of their own; the ring marks them
            one.emissive = ink;
            lit.push(one);
          }
        });
        const held = place.pose === 'grip';
        const reach = (held ? item.diameter / 2 + 0.035 * (thing.scale ?? 1) : Math.hypot(thing.w, thing.d) / 2) + 0.008;
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(reach, reach + 0.005, 64).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: ink }),
        );
        ring.position.set(place.x, 0.0006, place.z);
        row.add(ring);
      }
      const beside = place.pose === 'flat' && placement !== 'inside';
      if (beside) list.push({ text: thing.name, kind: 'name', position: new THREE.Vector3(place.x, place.y + top, place.z) });
    });
    if (inAR) {
      row.add(buildShadow(size));
      if (showLabels && ar.sizes) for (const one of list) row.add(buildSign(one));
    } else {
      buildGround(size, unit);
    }
    scene.background = inAR ? null : new THREE.Color(colors().bg);
    setLabels(showLabels && !inAR ? list : []);
    state = { ...next, size };
    if (refit && !inAR) fit(size);
    setEffect(next.effect ?? 'none');
    row.updateMatrixWorld(true);
    glow(highlight && highlight !== was ? 1 : 0.4);
    was = highlight;
    draw();
  }

  // A newly chosen thing flashes, then settles to a steady glow.
  function glow(strength) {
    cancelAnimationFrame(fading);
    for (const one of lit) one.emissiveIntensity = strength;
    if (strength <= 0.4 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const one of lit) one.emissiveIntensity = 0.4;
      return;
    }
    fading = requestAnimationFrame(() => {
      glow(Math.max(0.4, strength - 0.05));
      draw();
    });
  }

  // theme: one from themes.js, already settled (never Auto).
  // --- Effects: specks that drift through the picture (stars, dust, snow, fireflies) ---

  const EFFECT = {
    stars: { count: 320, size: 4.5, far: true },
    dust: { count: 220, size: 3.5 },
    snow: { count: 240, size: 5.5 },
    fireflies: { count: 40, size: 10 },
  };
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let motes = null; // { name, radius, tint, points, base, phase, bg, ink }
  let ticking = 0;
  let lastTick = 0;
  let speck = null;
  function speckTexture() {
    if (speck) return speck;
    const dot = document.createElement('canvas');
    dot.width = 64;
    dot.height = 64;
    const pen = dot.getContext('2d');
    const soft = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    soft.addColorStop(0, '#ffffff');
    soft.addColorStop(0.35, '#ffffffcc');
    soft.addColorStop(1, '#ffffff00');
    pen.fillStyle = soft;
    pen.fillRect(0, 0, 64, 64);
    speck = new THREE.CanvasTexture(dot);
    return speck;
  }
  function dropMotes() {
    if (!motes) return;
    scene.remove(motes.points);
    motes.points.geometry.dispose();
    motes.points.material.dispose();
    motes = null;
  }
  // Builds the specks for the picture as it now is, or leaves them when nothing about them changed.
  function setEffect(name) {
    const kind = inAR ? null : EFFECT[name];
    const radius = Math.max(0.05, controls.getDistance() * 0.45);
    const tint = `${colors().bg}/${colors().edge}/${night}`;
    if (!kind) { dropMotes(); return; }
    if (motes && motes.name === name && motes.tint === tint && Math.abs(motes.radius / radius - 1) < 0.25) { wake(); return; }
    dropMotes();
    const base = new Float32Array(kind.count * 3);
    const phase = new Float32Array(kind.count);
    for (let index = 0; index < kind.count; index += 1) {
      phase[index] = Math.random() * Math.PI * 2;
      // Stars keep a little more distance, all around and above; the rest drift close about the things.
      const reach = radius * (kind.far ? 1.3 : 1);
      base.set([(Math.random() * 2 - 1) * reach, (Math.random() * 1.7 - 0.3) * reach, (Math.random() * 2 - 1) * reach], index * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(kind.count * 3), 3));
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({
      size: kind.size * Math.min(window.devicePixelRatio || 1, 2), sizeAttenuation: false, map: speckTexture(), transparent: true, depthWrite: false, vertexColors: true,
    }));
    points.frustumCulled = false;
    const bg = new THREE.Color(colors().bg);
    const edge = new THREE.Color(colors().edge);
    // On a dark page the specks are light; on a light one they take the theme's own color, so they show.
    const ink = {
      stars: night ? new THREE.Color(0xffffff) : edge,
      dust: night ? new THREE.Color(0xfff2d0) : bg.clone().lerp(edge, 0.75),
      snow: night ? new THREE.Color(0xffffff) : bg.clone().lerp(edge, 0.5),
      fireflies: night ? new THREE.Color(0xfff07a) : new THREE.Color(0xd99a00),
    }[name];
    motes = { name, radius, tint, points, base, phase, bg, ink };
    scene.add(points);
    moveMotes(performance.now() / 1000);
    wake();
  }
  function moveMotes(t) {
    const { name, radius: r, points, base, phase, bg, ink } = motes;
    const at = points.geometry.attributes.position;
    const tone = points.geometry.attributes.color;
    const wrap = (value, span) => ((value % span) + span) % span;
    const mixed = new THREE.Color();
    for (let index = 0; index < phase.length; index += 1) {
      const [x, y, z, p] = [base[index * 3], base[index * 3 + 1], base[index * 3 + 2], phase[index]];
      let bright = 1;
      if (name === 'stars') {
        bright = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (0.6 + (p % 1)) + p));
      } else if (name === 'dust') {
        at.setXYZ(index, x + Math.sin(t * 0.11 + p) * r * 0.06, wrap(y + t * r * 0.012 * (0.5 + (p % 1)), r * 1.4), z + Math.cos(t * 0.09 + p) * r * 0.06);
        bright = 0.62 + 0.36 * Math.sin(t * 0.5 + p);
      } else if (name === 'snow') {
        at.setXYZ(index, x + Math.sin(t * 0.6 + p) * r * 0.04, wrap(y - t * r * 0.11 * (0.6 + (p % 1) * 0.6), r * 1.4), z);
        bright = 0.9;
      } else {
        at.setXYZ(index, x + Math.sin(t * 0.31 + p) * r * 0.22, Math.abs(y) * 0.6 + r * 0.1 + Math.sin(t * 0.47 + p * 2) * r * 0.1, z + Math.cos(t * 0.27 + p) * r * 0.22);
        bright = Math.max(0, Math.sin(t * 1.3 + p * 3)) ** 2;
      }
      mixed.copy(bg).lerp(ink, bright);
      tone.setXYZ(index, mixed.r, mixed.g, mixed.b);
    }
    at.needsUpdate = true;
    tone.needsUpdate = true;
  }
  // The specks move about 30 times a second, and only while there are some, the page is in view and
  // the person has not asked for less motion.
  function tick(time) {
    ticking = 0;
    if (!motes || inAR || document.hidden || still.matches) return;
    if (time - lastTick >= 32) {
      lastTick = time;
      moveMotes(time / 1000);
      draw();
    }
    ticking = requestAnimationFrame(tick);
  }
  function wake() {
    if (!ticking && motes && !still.matches) ticking = requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', wake);

  function setTheme(theme) {
    if (palette === theme.scene && night === theme.night) return;
    palette = theme.scene;
    night = theme.night;
    if (state) update({ ...state, refit: false });
  }

  function setInsets(next) {
    if (['right', 'bottom', 'top'].every((side) => next[side] === insets[side])) return;
    insets = next;
    resize();
  }

  new ResizeObserver(resize).observe(canvas);

  // --- AR: put the row on a real surface, through the phone's camera. Needs WebXR (Chrome on Android). ---

  async function arSupported() {
    try {
      return Boolean(await navigator.xr?.isSessionSupported('immersive-ar'));
    } catch {
      return false;
    }
  }

  // overlay: the element shown on top of the camera.
  // onState('looking' | 'aiming' | 'placed') and onEnd() tell the page what to show.
  // 'looking': no surface found yet. 'aiming': the row follows the middle of the screen over a surface.
  // 'placed': the row stays where it was set down.
  // Returns { session, move(), turn(degrees), show({ itemOnly, sizes }) }.
  async function startAR(overlay, { onState, onEnd }) {
    const session = await navigator.xr.requestSession('immersive-ar', {
      requiredFeatures: ['hit-test'],
      optionalFeatures: ['dom-overlay'],
      domOverlay: { root: overlay },
    });
    // three.js also sets the lens of this camera to the phone's while the session runs.
    const saved = { position: camera.position.clone(), quaternion: camera.quaternion.clone(), fov: camera.fov, zoom: camera.zoom, near: camera.near, far: camera.far };
    const redraw = () => { if (state) update({ ...state, refit: false }); };
    let hits = null;
    let stage = '';
    let turned = 0; // radians, on top of facing the person
    const tell = (next) => {
      if (next !== stage) onState(stage = next);
    };

    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.045, 0.055, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x5ee08a, transparent: true, opacity: 0.9 }),
    );
    reticle.matrixAutoUpdate = false;
    reticle.visible = false;
    scene.add(reticle);

    const leave = () => {
      if (!reticle.parent) return;
      inAR = false;
      hits?.cancel?.();
      renderer.setAnimationLoop(null);
      scene.remove(reticle);
      reticle.geometry.dispose();
      reticle.material.dispose();
      row.position.set(0, 0, 0);
      row.rotation.set(0, 0, 0);
      row.visible = true;
      ground.visible = true;
      camera.position.copy(saved.position);
      camera.quaternion.copy(saved.quaternion);
      Object.assign(camera, { fov: saved.fov, zoom: saved.zoom, near: saved.near, far: saved.far });
      onEnd();
      resize();
      if (state) update({ ...state, refit: true }); // with the things again, if they were left out
    };
    try {
      renderer.xr.setReferenceSpaceType('local');
      await renderer.xr.setSession(session);
      // After three.js's own listener, which hands the picture back to the page first.
      session.addEventListener('end', leave);
      hits = await session.requestHitTestSource({ space: await session.requestReferenceSpace('viewer') });
    } catch (error) {
      await session.end().catch(() => {});
      leave(); // if it ended before the listener was there
      throw error;
    }

    inAR = true;
    ground.visible = false;
    row.visible = false;
    redraw(); // without the grid and the page's labels, with the shadow and the signs

    // A tap sets the row down. After that taps do nothing, so a stray one can't shift it: Move picks it up again.
    session.addEventListener('select', () => {
      if (stage !== 'aiming') return;
      reticle.visible = false;
      tell('placed');
    });

    const spot = new THREE.Vector3();
    const tilt = new THREE.Quaternion();
    const up = new THREE.Vector3();
    const eye = new THREE.Vector3();
    renderer.setAnimationLoop((time, frame) => {
      if (frame && stage !== 'placed') {
        // The first surface that is close to level: a counter or a floor, not a wall.
        let level = null;
        for (const hit of frame.getHitTestResults(hits)) {
          const pose = hit.getPose(renderer.xr.getReferenceSpace());
          if (!pose) continue;
          reticle.matrix.fromArray(pose.transform.matrix);
          reticle.matrix.decompose(spot, tilt, up);
          if (up.set(0, 1, 0).applyQuaternion(tilt).y > 0.85) {
            level = pose;
            break;
          }
        }
        reticle.visible = Boolean(level);
        if (level) {
          renderer.xr.getCamera().getWorldPosition(eye);
          row.position.copy(spot);
          row.rotation.set(0, Math.atan2(eye.x - spot.x, eye.z - spot.z) + turned, 0);
          row.visible = true;
          tell('aiming');
        } else if (stage !== 'aiming') {
          tell('looking'); // once found, a lost surface leaves the row where it last was
        }
      }
      renderer.render(scene, camera);
    });
    tell('looking');

    return {
      session,
      move() {
        if (stage === 'placed') tell('aiming');
      },
      turn(degrees) {
        const by = THREE.MathUtils.degToRad(degrees);
        turned += by;
        row.rotation.y += by;
      },
      show(next) {
        Object.assign(ar, next);
        redraw();
      },
    };
  }

  return { update, setInsets, setTheme, arSupported, startAR, draw };
}
