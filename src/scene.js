// Draws the item and the things beside it, at true scale: one unit is one meter. That is what lets the
// same row stand on a real counter in AR.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { UNITS, arrange, footprint, formatLength } from './size.js';

const COLORS = {
  light: { bg: 0xf6f4ef, grid: 0xd9d4c8, gridBold: 0xb5b0a4, item: 0x3b4cc0, edge: 0x1f2a7a, glow: 0x000000, opacity: 0.55 },
  dark: { bg: 0x0e1117, grid: 0x1f2633, gridBold: 0x364258, item: 0x7d8cff, edge: 0xd5dbff, glow: 0x1c2470, opacity: 0.5 },
};

// A color given as [day, night] is picked by the theme; night ones are lighter so they stand off the dark floor.
let night = false;
const material = (color, more = {}) => new THREE.MeshStandardMaterial({
  color: Array.isArray(color) ? color[night ? 1 : 0] : color, roughness: 0.7, ...more,
});
const SKIN = [0xcfc8bd, 0xe6d3bd];

// Each builder returns a group that sits on y = 0, centered, at the size given in THINGS.
const BUILDERS = {
  can() {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.104, 40), material([0xc8372d, 0xf0503f], { roughness: 0.35, metalness: 0.3 }));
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
  hand() {
    const group = new THREE.Group();
    const skin = material(SKIN);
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
  card() {
    const group = new THREE.Group();
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.0856, 0.0008, 0.054), material([0x2f6f8f, 0x35b8c6]));
    card.position.y = 0.0004;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.0002, 0.009), material(0xe3c46a, { metalness: 0.6, roughness: 0.3 }));
    stripe.position.set(-0.026, 0.0009, -0.004);
    group.add(card, stripe);
    return group;
  },
  phone() {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.008, 0.15), material([0x2a2d33, 0x5a6178], { roughness: 0.4 }));
    body.position.y = 0.004;
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.0004, 0.144), material([0x0c0d10, 0x171a24], { roughness: 0.15 }));
    screen.position.y = 0.0082;
    group.add(body, screen);
    return group;
  },
  plate() {
    const profile = [[0, 0], [0.085, 0], [0.095, 0.006], [0.1335, 0.025], [0.1335, 0.022], [0.092, 0.009], [0, 0.006]];
    const mesh = new THREE.Mesh(
      new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 64),
      material([0xf2f0ea, 0xf6eef4], { roughness: 0.3, side: THREE.DoubleSide }),
    );
    return new THREE.Group().add(mesh);
  },
  paper() {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.2159, 0.0004, 0.2794), material([0xffffff, 0xeef4ff], { roughness: 0.9 }));
    sheet.position.y = 0.0002;
    return new THREE.Group().add(sheet);
  },
};

// A hand wrapped around an upright cylinder of this radius: the palm against its side, the fingers going
// one way around and the thumb the other. Built from short straight pieces that each lie against the side,
// so around a wide cylinder the hand opens out, as a real one does.
function buildGrip(radius, height, scale) {
  const group = new THREE.Group();
  const skin = material(SKIN);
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
  let lit = []; // the materials of the highlighted thing
  let was = '';
  let fading = 0;
  let insets = { right: 0, bottom: 0, top: 0 }; // parts of the picture that controls cover, in CSS pixels

  const colors = () => (night ? COLORS.dark : COLORS.light);

  function clear(group) {
    group.traverse((node) => {
      node.geometry?.dispose();
      node.material?.dispose();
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
    const { item, things, unit, placement = 'beside', handPose = 'auto', labels: showLabels = true, refit = true, highlight = '' } = next;
    lit = [];
    clear(row);
    clear(ground);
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
        group = buildGrip(item.diameter / 2, item.height, thing.scale ?? 1);
        top = Math.max(item.height, 0.09 * (thing.scale ?? 1));
      } else {
        group = BUILDERS[thing.id]();
        if (thing.scale) group.scale.setScalar(thing.scale);
      }
      group.position.set(place.x, place.y, place.z);
      row.add(group);
      if (thing.id === highlight) {
        // Its own color, glowing, and a ring on the counter around it (around the item, when it is held).
        const ink = new THREE.Color(thing.ink[night ? 1 : 0]);
        group.traverse((node) => {
          if (!node.material) return;
          node.material.emissive = ink;
          lit.push(node.material);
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
    if (!inAR) buildGround(size, unit);
    scene.background = inAR ? null : new THREE.Color(colors().bg);
    setLabels(showLabels ? list : []);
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

  function setNight(value) {
    if (night === value) return;
    night = value;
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

  // overlay: the element shown on top of the camera. onPlaced(true|false), onEnd() tell the page what to show.
  async function startAR(overlay, { onPlaced, onEnd }) {
    const session = await navigator.xr.requestSession('immersive-ar', {
      requiredFeatures: ['hit-test'],
      optionalFeatures: ['dom-overlay'],
      domOverlay: { root: overlay },
    });
    inAR = true;
    const saved = { position: camera.position.clone(), quaternion: camera.quaternion.clone() };
    ground.visible = false;
    row.visible = false;
    scene.background = null;
    placeLabels();

    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.045, 0.055, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x5ee08a }),
    );
    reticle.matrixAutoUpdate = false;
    reticle.visible = false;
    scene.add(reticle);

    renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(session);
    const viewer = await session.requestReferenceSpace('viewer');
    const hits = await session.requestHitTestSource({ space: viewer });

    const place = () => {
      if (!reticle.visible) return;
      reticle.matrix.decompose(row.position, row.quaternion, new THREE.Vector3());
      // Turn the row to face the person, keeping it flat on the surface.
      const eye = renderer.xr.getCamera().getWorldPosition(new THREE.Vector3());
      row.rotation.set(0, Math.atan2(eye.x - row.position.x, eye.z - row.position.z), 0);
      row.visible = true;
      onPlaced(true);
    };
    session.addEventListener('select', place);

    session.addEventListener('end', () => {
      inAR = false;
      hits.cancel?.();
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
      onEnd();
      resize();
      if (state) update(state);
    });

    renderer.setAnimationLoop((time, frame) => {
      if (frame) {
        const hit = frame.getHitTestResults(hits)[0];
        const pose = hit?.getPose(renderer.xr.getReferenceSpace());
        reticle.visible = Boolean(pose);
        if (pose) reticle.matrix.fromArray(pose.transform.matrix);
      }
      renderer.render(scene, camera);
    });
    onPlaced(false);
    return session;
  }

  return { update, setInsets, setNight, arSupported, startAR, draw };
}
