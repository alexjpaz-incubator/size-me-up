// Draws the item and the things beside it, at true scale: one unit is one meter. That is what lets the
// same row stand on a real counter in AR.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { UNITS, arrange, footprint, formatLength } from './size.js';
import { resolveTheme, skinOf } from './themes.js';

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
  // A right hand, palm down, fingers pointing away. Plain gray on purpose: it stands for anyone's hand.
  hand(look) {
    const group = new THREE.Group();
    const skin = surface(look);
    const thick = 0.024;
    // The palm from above, with round corners, then given its thickness.
    const outline = new THREE.Shape();
    const [w, l, r] = [0.082, 0.105, 0.016];
    outline.moveTo(-w / 2 + r, -l / 2);
    outline.lineTo(w / 2 - r, -l / 2);
    outline.quadraticCurveTo(w / 2, -l / 2, w / 2, -l / 2 + r);
    outline.lineTo(w / 2, l / 2 - r);
    outline.quadraticCurveTo(w / 2, l / 2, w / 2 - r, l / 2);
    outline.lineTo(-w / 2 + r, l / 2);
    outline.quadraticCurveTo(-w / 2, l / 2, -w / 2, l / 2 - r);
    outline.lineTo(-w / 2, -l / 2 + r);
    outline.quadraticCurveTo(-w / 2, -l / 2, -w / 2 + r, -l / 2);
    const palm = new THREE.Mesh(
      new THREE.ExtrudeGeometry(outline, { depth: thick - 0.01, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 4 }),
      skin,
    );
    palm.rotation.x = -Math.PI / 2;
    palm.position.set(0.009, 0.005, 0.042);
    group.add(palm);
    const finger = (length, x, z, angle = 0, radius = 0.0095) => {
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length - radius * 2, 6, 14), skin);
      mesh.rotation.set(Math.PI / 2, 0, 0);
      mesh.scale.z = 0.02 / (radius * 2); // flatter than it is wide (z is up after the turn)
      const holder = new THREE.Group();
      mesh.position.z = -length / 2;
      holder.add(mesh);
      holder.position.set(x, 0.011, z);
      holder.rotation.y = angle;
      group.add(holder);
    };
    finger(0.072, -0.021, -0.008);
    finger(0.084, -0.001, -0.008);
    finger(0.076, 0.019, -0.008);
    finger(0.06, 0.039, -0.006);
    finger(0.07, -0.026, 0.07, 0.7, 0.011); // thumb
    group.position.z = 0.0025;
    const wrap = new THREE.Group();
    wrap.add(group);
    return wrap;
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

// A hand wrapped around an upright cylinder of this radius: the palm against its side, the fingers going
// one way around and the thumb the other. Built from short straight pieces that each lie against the side,
// so around a wide cylinder the hand opens out, as a real one does.
function buildGrip(radius, height, scale, look) {
  const group = new THREE.Group();
  const skin = surface(look);
  const around = Math.max(radius, 0.018);
  const breadth = 0.082 * scale;
  const thick = 0.022 * scale;
  const middle = Math.max(height / 2, breadth / 2 + 0.002);
  // A piece lying against the side at angle `a` around the cylinder, `r` from its middle line.
  const put = (mesh, a, r, y) => {
    const holder = new THREE.Group();
    holder.add(mesh);
    holder.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    holder.rotation.y = a;
    group.add(holder);
  };
  // Lays pieces end to end from angle `from`, turning `turn` (1 or -1). Returns the angle it ends at.
  const chain = (lengths, from, turn, r, y, make) => {
    let a = from;
    for (const length of lengths) {
      const step = Math.min(length / r, 1.1);
      put(make(length), a + (turn * step) / 2, r, y);
      a += turn * step;
    }
    return a;
  };
  const palmStart = Math.PI * 0.95;
  const slab = (length) => new THREE.Mesh(new THREE.BoxGeometry(length * 1.25, breadth, thick), skin);
  const palmEnd = chain(Array(8).fill((0.1 * scale) / 8), palmStart, -1, around + thick / 2, middle, slab);
  const bone = (r) => (length) => {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(length - r, 0.001), 6, 12), skin);
    mesh.rotation.z = Math.PI / 2;
    return mesh;
  };
  [0.072, 0.084, 0.076, 0.06].forEach((length, index) => {
    const r = 0.0095 * scale;
    const parts = [0.45, 0.3, 0.25].map((share) => share * length * scale);
    chain(parts, palmEnd, -1, around + r, middle + (1.5 - index) * 0.0205 * scale, bone(r));
  });
  const thumb = 0.011 * scale;
  chain([0.036 * scale, 0.03 * scale], palmStart, 1, around + thumb, middle + 0.02 * scale, bone(thumb));
  return group;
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

  function buildItem(item, unit) {
    const { w, d, h } = footprint(item);
    const tint = colors();
    const geometry = item.shape === 'cylinder'
      ? new THREE.CylinderGeometry(w / 2, w / 2, h, 64)
      : new THREE.BoxGeometry(w, h, d);
    const group = new THREE.Group();
    const solid = new THREE.Mesh(geometry, material(tint.item, { transparent: true, opacity: tint.opacity, depthWrite: false, emissive: tint.glow }));
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 30), new THREE.LineBasicMaterial({ color: tint.edge }));
    solid.position.y = h / 2;
    edges.position.y = h / 2;
    group.add(solid, edges);
    const size = (meters) => formatLength(meters, unit);
    const marks = item.shape === 'cylinder'
      ? [[`Across ${size(w)}`, 0, h, 0], [`H ${size(h)}`, -w / 2, h / 2, 0]]
      : [[`L ${size(w)}`, 0, 0, d / 2], [`W ${size(d)}`, -w / 2, h, 0], [`H ${size(h)}`, -w / 2, h / 2, d / 2]];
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
    const { skins = {}, style = 'real' } = next;
    lit = [];
    clear(row);
    clear(ground);
    // In the camera view the things can be left out, to hold a real one (or a real hand) beside the item.
    const things = inAR && ar.itemOnly ? [] : next.things;
    const size = arrange(item, things, placement, handPose);
    const list = [];
    const built = buildItem(item, unit);
    built.group.position.set(size.item.x, size.item.y, 0);
    row.add(built.group);
    for (const [text, x, y, z] of built.marks) {
      list.push({ text, kind: 'size', position: new THREE.Vector3(size.item.x + x, size.item.y + y, z) });
    }
    things.forEach((thing, index) => {
      const place = size.things[index];
      let group;
      let top = thing.h;
      if (place.pose === 'grip') {
        group = buildGrip(item.diameter / 2, item.height, thing.scale ?? 1, skinOf('hand', skins));
        top = Math.max(item.height, 0.09 * (thing.scale ?? 1));
      } else {
        group = BUILDERS[thing.id](skinOf(thing.id, skins));
        if (thing.scale) group.scale.setScalar(thing.scale);
      }
      restyle(group, style, thing.ink[night ? 1 : 0]);
      group.position.set(place.x, place.y, place.z);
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
