// The hand, in six shapes, each lying flat or wrapped around a cylinder. Any skin from themes.js goes on
// any shape. Sizes are those of an average adult hand (189 mm from wrist to fingertip); the caller scales
// the flat hand, and passes the scale to the gripping one.
import * as THREE from 'three';

// Finger lengths, where each starts across the knuckles, and how thick it is. Index finger first.
const FINGERS = [[0.072, -0.03, 0.0088], [0.084, -0.01, 0.0092], [0.076, 0.01, 0.0088], [0.06, 0.03, 0.0078]];
const SPREAD = [-0.16, -0.05, 0.06, 0.2]; // how far each finger turns outward, in radians
const BONES = [0.45, 0.31, 0.26]; // the share of a finger's length in each of its three bones
const UP = new THREE.Vector3(0, 1, 0);

// --- Patterns, drawn once ---

const drawn = new Map();
function pattern(name) {
  if (drawn.has(name)) return drawn.get(name);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const pen = canvas.getContext('2d');
  const fill = (color) => { pen.fillStyle = color; pen.fillRect(0, 0, 128, 128); };
  let repeat = [1, 1];
  if (name === 'wood' || name === 'walnut') {
    const [base, grain] = name === 'wood' ? ['#d2a76f', '120,78,36'] : ['#6b452b', '40,22,10'];
    fill(base);
    // The same grain every time: a fixed list of wobbling lines, not a random one.
    for (let line = 0; line < 46; line += 1) {
      const x = (line * 37) % 128;
      pen.strokeStyle = `rgba(${grain},${0.14 + ((line * 7) % 10) / 40})`;
      pen.lineWidth = 1 + (line % 3) * 0.7;
      pen.beginPath();
      pen.moveTo(x, 0);
      pen.bezierCurveTo(x + 9, 43, x - 9, 85, x + 4, 128);
      pen.stroke();
    }
  } else if (name === 'quilt') {
    fill('#d9483b');
    pen.strokeStyle = '#ffd9d2';
    pen.lineWidth = 3;
    for (let at = -128; at < 256; at += 32) {
      pen.beginPath(); pen.moveTo(at, 0); pen.lineTo(at + 128, 128); pen.stroke();
      pen.beginPath(); pen.moveTo(at + 128, 0); pen.lineTo(at, 128); pen.stroke();
    }
    repeat = [3, 3];
  } else if (name === 'stripes') {
    fill('#f4f1ea');
    pen.fillStyle = '#2f5d9f';
    pen.fillRect(0, 0, 128, 64);
    repeat = [1, 7];
  } else if (name === 'dots') {
    fill('#2f8a57');
    pen.fillStyle = '#f4f1ea';
    for (const [x, y] of [[32, 32], [96, 96]]) { pen.beginPath(); pen.arc(x, y, 14, 0, Math.PI * 2); pen.fill(); }
    repeat = [3, 3];
  } else if (name === 'knit') {
    fill('#8f97a3');
    pen.strokeStyle = '#c9cfd8';
    pen.lineWidth = 5;
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 4; column += 1) {
        const [x, y] = [column * 32, row * 32];
        pen.beginPath(); pen.moveTo(x + 4, y + 4); pen.lineTo(x + 16, y + 28); pen.lineTo(x + 28, y + 4); pen.stroke();
      }
    }
    repeat = [3, 4];
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.userData.shared = true; // kept between redraws
  drawn.set(name, texture);
  return texture;
}

// The three surfaces of a hand: the hand itself, its joints and cuff, and its nails.
function surfaces(look, night) {
  const pick = (pair) => pair[night ? 1 : 0];
  const body = new THREE.Color(pick(look.body));
  const main = new THREE.MeshStandardMaterial({
    color: look.pattern ? 0xffffff : body,
    roughness: look.rough ?? (look.metal ? 0.3 : 0.7),
    metalness: look.metal ? 0.8 : 0,
    ...(look.pattern ? { map: pattern(look.pattern) } : {}),
  });
  const joint = new THREE.MeshStandardMaterial(look.glow
    ? { color: pick(look.glow), emissive: pick(look.glow), emissiveIntensity: 0.7, roughness: 0.4 }
    : { color: look.joint ? pick(look.joint) : body.clone().multiplyScalar(0.8), roughness: 0.6, metalness: look.metal ? 0.8 : 0 });
  const nail = new THREE.MeshStandardMaterial({ color: body.clone().lerp(new THREE.Color(0xffffff), 0.45), roughness: 0.3 });
  return { main, joint, nail };
}

// The palm seen from above: narrower at the wrist than across the knuckles, with round corners.
function palmOutline(wrist, knuckle, length, round) {
  const shape = new THREE.Shape();
  const [w, k, l] = [wrist / 2, knuckle / 2, length / 2];
  shape.moveTo(-w + round, -l);
  shape.lineTo(w - round, -l);
  shape.quadraticCurveTo(w, -l, w + 0.002, -l + round);
  shape.lineTo(k, l - round);
  shape.quadraticCurveTo(k, l, k - round, l);
  shape.lineTo(-k + round, l);
  shape.quadraticCurveTo(-k, l, -k, l - round);
  shape.lineTo(-w - 0.002, -l + round);
  shape.quadraticCurveTo(-w, -l, -w + round, -l);
  return shape;
}

// An outline given thickness, lying on the counter.
function slab(shape, thick, bevel, material) {
  const options = bevel
    ? { depth: thick - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5 }
    : { depth: thick, bevelEnabled: false };
  const geometry = new THREE.ExtrudeGeometry(shape, options);
  // An outline's pattern is laid out in meters; this makes one tile about 4 cm, as on the round parts.
  const uv = geometry.attributes.uv;
  for (let index = 0; index < uv.count; index += 1) uv.setXY(index, uv.getX(index) * 8, uv.getY(index) * 8);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = bevel;
  return mesh;
}

// What every pose is put together with: the hand's surfaces, a group, and ways to lay bones into it.
function rig(look, night) {
  const { main, joint, nail } = surfaces(look, night);
  const group = new THREE.Group();
  const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); group.add(mesh); return mesh; };
  const laid = (mesh, from, direction, length) => {
    mesh.quaternion.setFromUnitVectors(UP, direction);
    mesh.position.copy(from).addScaledVector(direction, length / 2);
    group.add(mesh);
  };
  // One bone of this kind, standing along y: 'round' and 'joint' are capsules, 'box' a block, 'bone' a thin
  // rod, 'strip' a band of card, 'mitt' a mitten's pocket (as wide as four fingers) or its thumb.
  const piece = (kind, r, length, wide = 1) => {
    if (kind === 'box') return new THREE.Mesh(new THREE.BoxGeometry(r * 2, length * 0.92, r * 1.7), main);
    if (kind === 'strip') return new THREE.Mesh(new THREE.BoxGeometry(r * 2.15, length * 1.06, 0.003), main);
    if (kind === 'bone') return new THREE.Mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.3, length, 10), main);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(length - r * 1.2, 0.001), 8, 16), main);
    mesh.scale.x = wide;
    return mesh;
  };
  const ball = (kind, r, at) => {
    if (kind === 'bone') add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.58, 14, 10), joint), at.x, at.y, at.z);
    if (kind === 'joint') add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.08, 16, 12), joint), at.x, at.y, at.z);
  };
  // Bones end to end from `start`, turned `yaw` outward and bending down a little more at each joint.
  // Returns where the last one ends.
  const run = (start, yaw, lengths, bends, radius, kind, wide = 1) => {
    const at = start.clone();
    let pitch = 0;
    lengths.forEach((length, index) => {
      pitch += bends[index];
      const direction = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      const r = radius * (1 - index * 0.09);
      laid(piece(kind, r, length, wide), at, direction, length);
      ball(kind, r, at);
      at.addScaledVector(direction, length);
      if ((kind === 'round' || kind === 'joint') && index === lengths.length - 1) {
        // The nail, on the back of the last bone.
        const back = new THREE.Vector3(Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch));
        const tip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.75, 12, 8), nail);
        tip.scale.set(1, 0.35, 1.3);
        tip.quaternion.setFromUnitVectors(UP, back).multiply(new THREE.Quaternion().setFromAxisAngle(UP, -yaw));
        tip.position.copy(at).addScaledVector(direction, -length * 0.42).addScaledVector(back, r * 0.82);
        group.add(tip);
      }
    });
    if (kind === 'bone') add(new THREE.Mesh(new THREE.SphereGeometry(radius * 0.4, 12, 8), joint), at.x, at.y, at.z);
    return at;
  };
  // Bones through these points, one after the other: for a thumb that has somewhere to be.
  const through = (points, radius, kind) => {
    for (let index = 0; index + 1 < points.length; index += 1) {
      const direction = points[index + 1].clone().sub(points[index]);
      const length = direction.length();
      const r = radius * (1 - index * 0.08);
      laid(piece(kind === 'strip' ? 'round' : kind, kind === 'strip' ? r * 0.5 : r, length), points[index], direction.normalize(), length);
      ball(kind, r, points[index]);
    }
    if (kind === 'bone') ball(kind, radius * 0.7, points.at(-1));
  };
  return { main, joint, nail, group, add, laid, run, through };
}

// Which kind of bone a shape is made of, given its skin: a wooden or metal jointed hand shows its joints.
const jointed = (look) => look.pattern === 'wood' || look.pattern === 'walnut' || look.metal;
const kindOf = (model, look) => ({ blocky: 'box', bones: 'bone', mitten: 'mitt', cutout: 'strip' })[model] ?? (model === 'jointed' && jointed(look) ? 'joint' : 'round');

// A flat hand, palm down, fingers pointing away (toward -z), the middle of its palm near the origin.
export function buildHand(model, look, night) {
  const { main, joint, group, add, laid, run } = rig(look, night);
  const fingers = (kind, bends, height, knuckles) => FINGERS.forEach(([length, x, r], index) => {
    if (knuckles) add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.2, 16, 12), kind === 'joint' ? joint : main), x, height + 0.001, 0.003);
    run(new THREE.Vector3(x, height, 0.003), kind === 'box' ? 0 : SPREAD[index], BONES.map((share) => share * length), bends, r, kind);
  });
  const cuff = (width) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 24), joint);
    mesh.rotation.x = Math.PI / 2;
    mesh.scale.set(width / 0.024, 1, 1);
    add(mesh, 0, 0.012, 0.106);
  };

  if (model === 'jointed') {
    // Three bones a finger, knuckles, nails, a relaxed curl and spread. A wooden one shows its ball joints.
    const kind = kindOf(model, look);
    add(slab(palmOutline(0.066, 0.086, 0.1, 0.02), 0.026, 0.008, main), 0, 0.008, 0.05);
    const mound = add(new THREE.Mesh(new THREE.SphereGeometry(0.022, 20, 14), main), -0.028, 0.013, 0.07);
    mound.scale.set(0.9, 0.5, 1.4);
    fingers(kind, [0.03, 0.09, 0.1], 0.018, true);
    run(new THREE.Vector3(-0.036, 0.014, 0.072), -0.95, [0.036, 0.03], [0, 0.06], 0.0105, kind);
  } else if (model === 'mitten') {
    // The four fingers as one rounded pocket, and a thumb.
    const shape = new THREE.Shape();
    const [half, length, round] = [0.043, 0.185, 0.04];
    shape.moveTo(-0.033, -length / 2);
    shape.lineTo(0.033, -length / 2);
    shape.quadraticCurveTo(0.04, -length / 2, 0.041, -length / 2 + 0.02);
    shape.lineTo(half, length / 2 - round);
    shape.quadraticCurveTo(half, length / 2, 0, length / 2);
    shape.quadraticCurveTo(-half, length / 2, -half, length / 2 - round);
    shape.lineTo(-0.041, -length / 2 + 0.02);
    shape.quadraticCurveTo(-0.04, -length / 2, -0.033, -length / 2);
    add(slab(shape, 0.028, 0.011, main), 0, 0.011, 0.0075);
    run(new THREE.Vector3(-0.034, 0.014, 0.07), -0.95, [0.04, 0.03], [0, 0.05], 0.0135, 'mitt');
    cuff(0.074);
  } else if (model === 'blocky') {
    add(new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.022, 0.096), main), 0, 0.011, 0.052);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.02, 0.014), joint), 0, 0.01, 0.107);
    fingers('box', [0, 0, 0], 0.011, false);
    run(new THREE.Vector3(-0.034, 0.011, 0.082), -0.9, [0.036, 0.03], [0, 0], 0.0105, 'box');
  } else if (model === 'cutout') {
    // Cut from card: one thin layer.
    const thin = 0.003;
    const piece = (shape, x, z, turn) => {
      const holder = new THREE.Group();
      holder.add(slab(shape, thin, 0, main));
      holder.position.set(x, 0, z);
      holder.rotation.y = turn;
      group.add(holder);
    };
    const strip = (length, width) => {
      const shape = new THREE.Shape();
      const r = width / 2;
      shape.moveTo(-r, 0);
      shape.lineTo(r, 0);
      shape.lineTo(r, length - r);
      shape.absarc(0, length - r, r, 0, Math.PI, false);
      shape.lineTo(-r, 0);
      return shape;
    };
    piece(palmOutline(0.07, 0.086, 0.105, 0.02), 0, 0.05, 0);
    FINGERS.forEach(([length, x, r], index) => piece(strip(length + 0.006, r * 2.15), x, 0.004, -SPREAD[index] * 0.9));
    piece(strip(0.07, 0.024), -0.03, 0.08, 0.9);
  } else if (model === 'bones') {
    const wrist = new THREE.Vector3(0, 0.012, 0.1);
    const reach = (to, radius) => {
      const direction = to.clone().sub(wrist);
      const length = direction.length();
      laid(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 10), main), wrist, direction.normalize(), length);
    };
    FINGERS.forEach(([, x, r]) => reach(new THREE.Vector3(x, 0.014, 0.003), r * 0.3));
    fingers('bone', [0.03, 0.09, 0.1], 0.014, false);
    const thumb = new THREE.Vector3(-0.034, 0.014, 0.072);
    reach(thumb, 0.003);
    run(thumb, -0.95, [0.036, 0.03], [0, 0.06], 0.0105, 'bone');
    add(new THREE.Mesh(new THREE.SphereGeometry(0.008, 16, 12), joint), wrist.x, wrist.y, wrist.z);
  } else {
    // 'paddle': the first hand, flat fingers on a flat palm.
    add(slab(palmOutline(0.082, 0.082, 0.105, 0.016), 0.024, 0.005, main), 0, 0.005, 0.0475);
    const finger = (length, x, z, turn, radius) => {
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length - radius * 2, 6, 14), main);
      mesh.rotation.x = Math.PI / 2;
      mesh.scale.z = 0.02 / (radius * 2);
      mesh.position.z = -length / 2;
      const holder = new THREE.Group();
      holder.add(mesh);
      holder.position.set(x, 0.011, z);
      holder.rotation.y = turn;
      group.add(holder);
    };
    FINGERS.forEach(([length, x], index) => finger(length, x, index === 3 ? 0 : -0.002, 0, 0.0095));
    finger(0.07, -0.035, 0.076, 0.7, 0.011);
  }
  // Every shape is built with its knuckles on z = 0; the scene expects the palm's middle 4.5 cm in front.
  group.position.set(0.009, 0, -0.003);
  return new THREE.Group().add(group);
}

// The same hand wrapped around an upright cylinder of this radius: the palm against its side, the fingers
// going one way around and the thumb the other. Built from short straight pieces that each lie against
// the side, so around a wide cylinder the hand opens out, as a real one does.
export function buildGripHand(model, radius, height, scale, look, night) {
  const { main, joint, nail } = surfaces(look, night);
  const group = new THREE.Group();
  const around = Math.max(radius, 0.018);
  const breadth = 0.082 * scale;
  const flat = model === 'cutout';
  const bony = model === 'bones';
  const thick = (flat ? 0.003 : bony ? 0.006 : 0.022) * scale;
  const middle = Math.max(height / 2, breadth / 2 + 0.002);
  // A piece lying against the side at angle `a` around the cylinder, `r` from its middle line.
  const put = (piece, a, r, y) => {
    const holder = new THREE.Group();
    holder.add(piece);
    holder.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    holder.rotation.y = a;
    group.add(holder);
  };
  // Lays pieces end to end from angle `from`, turning `turn` (1 or -1). Returns the angle it ends at.
  const chain = (lengths, from, turn, r, y, make) => {
    let a = from;
    lengths.forEach((length, index) => {
      const step = Math.min(length / r, 1.1);
      put(make(length, turn, index === lengths.length - 1), a + (turn * step) / 2, r, y);
      a += turn * step;
    });
    return a;
  };
  const rows = FINGERS.map((_, index) => middle + (1.5 - index) * 0.0205 * scale);
  const rod = (r) => (length) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, length * 1.05, 8), main);
    mesh.rotation.z = Math.PI / 2;
    return mesh;
  };
  const palmStart = Math.PI * 0.95;
  let palmEnd;
  if (bony) {
    // The long bones of the palm, one behind each finger.
    for (const y of rows) palmEnd = chain(Array(6).fill((0.1 * scale) / 6), palmStart, -1, around + 0.004 * scale, y, rod(0.0028 * scale));
  } else {
    const count = model === 'blocky' ? 3 : 8;
    const piece = (length) => new THREE.Mesh(new THREE.BoxGeometry(length * (model === 'blocky' ? 0.97 : 1.25), breadth, thick), main);
    palmEnd = chain(Array(count).fill((0.1 * scale) / count), palmStart, -1, around + thick / 2, middle, piece);
  }

  // One bone of a finger or thumb, `r` thick, lying along the side.
  const bone = (r) => (length, turn, last) => {
    const piece = new THREE.Group();
    let mesh;
    if (flat) mesh = new THREE.Mesh(new THREE.BoxGeometry(length * 1.12, r * 2.1, thick), main);
    else if (model === 'blocky') mesh = new THREE.Mesh(new THREE.BoxGeometry(length * 0.9, r * 1.9, r * 1.7), main);
    else if (bony) mesh = rod(r * 0.3)(length);
    else {
      mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(length - r, 0.001), 6, 12), main);
      mesh.rotation.z = Math.PI / 2;
    }
    piece.add(mesh);
    if (bony || kindOf(model, look) === 'joint') {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(bony ? r * 0.58 : r * 1.08, 14, 10), joint);
      ball.position.x = (-turn * length) / 2; // where this bone starts
      piece.add(ball);
    }
    if (last && (model === 'jointed' || model === 'paddle') && !look.metal) {
      const tip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.75, 12, 8), nail);
      tip.scale.set(1.3, 1, 0.35);
      tip.position.set(turn * length * 0.1, 0, r * 0.82);
      piece.add(tip);
    }
    return piece;
  };

  if (model === 'mitten') {
    // The pocket: one wide band where four fingers would be, closed with a round end.
    const band = (length, turn, last) => {
      const piece = new THREE.Group();
      piece.add(new THREE.Mesh(new THREE.BoxGeometry(length * 1.2, breadth, thick), main));
      if (last) {
        const end = new THREE.Mesh(new THREE.CylinderGeometry(breadth / 2, breadth / 2, thick, 24, 1, false, 0, Math.PI), main);
        end.rotation.set(Math.PI / 2, 0, turn > 0 ? -Math.PI / 2 : Math.PI / 2);
        end.scale.x = 0.5;
        end.position.x = (turn * length) / 2;
        piece.add(end);
      }
      return piece;
    };
    chain(Array(4).fill(0.02 * scale), palmEnd, -1, around + thick / 2, middle, band);
  } else {
    FINGERS.forEach(([length, , r], index) => {
      const radius = r * scale;
      chain(BONES.map((share) => share * length * scale), palmEnd, -1, around + (flat ? thick / 2 : bony ? 0.004 * scale : radius), rows[index], bone(radius));
    });
  }
  const thumb = 0.011 * scale;
  chain([0.036 * scale, 0.03 * scale], palmStart, 1, around + (flat ? thick / 2 : bony ? 0.004 * scale : thumb), middle + 0.02 * scale, bone(thumb));
  return group;
}

// How far each finger bends at its three joints when the forefinger and thumb pinch a sheet.
const PINCH = [[0.5, 0.8, 0.4], [0.95, 1.3, 0.9], [1.0, 1.35, 0.9], [1.05, 1.4, 0.9]];

// A hand pinching a sheet between forefinger and thumb. The pinch is at the origin and the sheet stands in
// the plane z = 0: the forefinger comes down on its far side (-z), the thumb on the wrist's side (+z).
// The palm is level above it, the wrist toward +z.
export function buildPinchHand(model, look, night) {
  const { main, joint, group, add, laid, run, through } = rig(look, night);
  const kind = kindOf(model, look);
  const lengths = (length) => BONES.map((share) => share * length);
  let tip;
  if (model === 'mitten') {
    // The pocket curls as one, and its tip is the forefinger's.
    tip = run(new THREE.Vector3(0, 0.014, 0.003), 0, lengths(0.08), PINCH[0], 0.0125, 'mitt', 3.3);
    tip.x = -0.022;
    add(slab(palmOutline(0.07, 0.084, 0.1, 0.02), 0.028, 0.011, main), 0, 0.011, 0.05);
    const cuff = add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 24), joint), 0, 0.014, 0.106);
    cuff.rotation.x = Math.PI / 2;
    cuff.scale.set(0.074 / 0.024, 1, 1.1);
  } else {
    const height = model === 'cutout' ? 0.0015 : model === 'blocky' ? 0.011 : 0.016;
    FINGERS.forEach(([length, x, r], index) => {
      const start = new THREE.Vector3(x, height, 0.003);
      if (kind === 'round' || kind === 'joint') add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.2, 16, 12), kind === 'joint' ? joint : main), x, height + 0.001, 0.003);
      const end = run(start, 0, lengths(length), PINCH[index], r, kind);
      if (index === 0) tip = end;
    });
    if (model === 'blocky') {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.022, 0.096), main), 0, 0.011, 0.052);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.02, 0.014), joint), 0, 0.01, 0.107);
    } else if (model === 'cutout') {
      add(slab(palmOutline(0.07, 0.086, 0.105, 0.02), 0.003, 0, main), 0, 0, 0.05);
    } else if (model === 'bones') {
      const wrist = new THREE.Vector3(0, 0.014, 0.1);
      for (const [, x, r] of FINGERS) {
        const direction = new THREE.Vector3(x, 0.016, 0.003).sub(wrist);
        const length = direction.length();
        laid(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.3, length, 10), main), wrist, direction.normalize(), length);
      }
      add(new THREE.Mesh(new THREE.SphereGeometry(0.008, 16, 12), joint), wrist.x, wrist.y, wrist.z);
    } else {
      add(slab(palmOutline(0.066, 0.086, 0.1, 0.02), 0.026, 0.008, main), 0, 0.008, 0.05);
      const mound = add(new THREE.Mesh(new THREE.SphereGeometry(0.022, 20, 14), main), -0.028, 0.011, 0.07);
      mound.scale.set(0.9, 0.5, 1.4);
    }
  }
  // The thumb leaves the side of the palm, bows outward at its knuckle and meets the forefinger's tip
  // from the other side of the sheet.
  const pad = model === 'cutout' ? 0.004 : 0.0125;
  const target = tip.clone().add(new THREE.Vector3(0.002, 0.004, pad));
  const base = new THREE.Vector3(model === 'mitten' ? -0.038 : -0.036, 0.008, 0.06);
  const knuckle = base.clone().lerp(target, 0.45).add(new THREE.Vector3(-0.022, -0.006, 0));
  const middle = knuckle.clone().lerp(target, 0.55).add(new THREE.Vector3(-0.004, 0, 0));
  through([base, knuckle, middle, target], model === 'mitten' ? 0.0135 : 0.0112, kind === 'mitt' ? 'round' : kind);
  if (model === 'bones') through([new THREE.Vector3(0, 0.014, 0.1), base], 0.01, 'bone');
  // The sheet goes between the two tips.
  group.position.set(-tip.x, -tip.y, -(tip.z + pad * 0.53));
  return new THREE.Group().add(group);
}
