import * as T from 'three';
import { shoreDetail } from './shore.js';
import { cedarDetail } from './cedar.js';
import { v, roads, random, local, distance } from './math.js';
import { Model, axis, signboard, shade } from './model.js';

const tan = 0xe6d4b3,
  ink = 0x272e3e,
  ivory = 0xffebc1,
  slate = 0x4e5761;
const quarter = Math.PI / 2;
function tree(m, h, shade0, rnd) {
  const bark = rnd.pick([0x665048, 0x64443a, 0x46393b]);
  m.tube(bark, 0, h * 0.28, 0, h * 0.063, h * 0.56, 7, undefined, 0.62);
  for (let j = 0; j < 4; j++) {
    const angle = j * 1.57 + rnd() * 0.29,
      dx = Math.cos(angle),
      dz = Math.sin(angle);
    const leaf = shade(shade0, rnd.range(0.81, 1.17));
    m.rod(bark, [0, h * 0.29, 0], [dx * h * 0.22, h * 0.63, dz * h * 0.22], h * 0.038, 5, 0.36);
    m.rod(bark, [0.2 * dx * h, 0.01, 0.14 * dz * h], [0, 0.46, 0], 0.06, 5, 3.5);
    m.blob(
      leaf,
      dx * h * 0.18,
      h * rnd.range(0.56, 0.79),
      dz * h * 0.18,
      h * 0.238,
      h * rnd.range(0.19, 0.3),
      h * 0.22,
      axis(0, angle, 0.38)
    );
    m.blob(
      shade(leaf, 1.24),
      dx * h * 0.27,
      h * rnd.range(0.57, 0.71),
      dz * h * 0.27,
      h * 0.13,
      h * 0.135,
      h * 0.15,
      axis(0, angle, 0.45)
    );
  }
  m.blob(shade(shade0, 1.16), 0, h * 0.81, 0, h * 0.3, h * 0.31, h * 0.3, axis(rnd(), rnd(), 0), 1);
}
function roof(m, { w, h, d, color }) {
  const r = Math.atan2(h, d * 0.5),
    s = Math.hypot(h, d * 0.5);
  for (let side of [-1, 1]) {
    const q = axis(side * r);
    m.box(color, 0, h * 0.5, side * d * 0.25, w, 0.23, s, q);
    m.box(shade(color, 0.64), 0, 0, side * d * 0.505, w, 0.13, 0.14);
    const x = side * (w / 2 - 0.4);
    m.face(shade(color, 1.3), [x, 0, side * d * 0.5], [x, 0, -side * d * 0.5], [x, h, 0]);
    for (let i = 1; i <= 4; i++)
      m.box(shade(color, 0.75), 0, h * 0.2 * i + 0.115, side * d * (0.5 - 0.1 * i), w, 0.04, 0.09, q);
  }
  m.box(shade(color, 1.15), 0, h + 0.06, 0, w, 0.22, 0.32);
}
function paintCourt(m) {
  const line = 0xf3e6c4;
  for (let d of [-1, 1]) {
    m.box(line, d * 7.67, 0.006, 0, 0.11, 0.012, 26);
    m.box(line, 0, 0.006, d * 12.9, 15.45, 0.012, 0.11);
    m.box(0x99584b, 0, 0.001, d * 10.25, 4.82, 0.006, 5.22);
    m.box(line, 0, 0.007, d * 7.64, 4.82, 0.01, 0.08);
    for (let f of [-1, 1]) m.box(line, f * 2.41, 0.01, d * 10.25, 0.09, 0.01, 5.28);
    m.ring(line, 0, 0.011, d * 7.64, 1.85, 0.042, axis(quarter), 32);
    for (let i = -14; i <= 14; i++) {
      const a = (i * Math.PI) / 29;
      m.box(
        line,
        6.7 * Math.sin(a),
        0.011,
        d * (11.46 - 6.7 * Math.cos(a)),
        0.74,
        0.012,
        0.095,
        axis(0, -a * d, 0)
      );
    }
  }
  m.box(line, 0, 0.012, 0, 15.34, 0.014, 0.1);
  m.ring(line, 0, 0.012, 0, 1.92, 0.047, axis(quarter), 32);
}
function tower(m) {
  const iron = 0x44515a,
    cream = 0xd8d0ac;
  m.tube(iron, 0, 9, 0, 0.69, 18, 10);
  for (let i = 0; i < 4; i++) {
    const a = quarter * i;
    const at = (x, y, z) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
    for (let j = 0; j < 3; j++) {
      const y = j * 5.06;
      m.rod(iron, at(-4.2, y, 4.2), at(4.2, y + 5.06, 4.2), 0.072);
      m.rod(iron, at(4.2, y, 4.2), at(-4.2, y + 5.06, 4.2), 0.072);
      m.rod(iron, at(-4.2, y + 5.06, 4.2), at(4.2, y + 5.06, 4.2), 0.14);
    }
  }
  m.tube(iron, 0, 15.8, 0, 4.3, 2.6, 24, undefined, 1.46);
  m.tube(cream, 0, 20.4, 0, 6.22, 6.65, 32);
  m.tube(0x687b78, 0, 24.79, 0, 6.62, 2.24, 32, undefined, 0.065);
  m.tube(iron, 0, 26.25, 0, 0.16, 1, 8);
  m.tube(0xe76336, 0, 26.76, 0, 0.22, 0.29, 8);
  m.tube(iron, 0, 17.1, 0, 6.87, 0.17, 32);
  for (let i = 0; i < 32; i++) {
    const t = (i * Math.PI) / 16;
    m.tube(iron, Math.sin(t) * 6.8, 17.65, Math.cos(t) * 6.8, 0.04, 1.02, 6);
  }
  for (let y of [17.6, 18.16]) m.ring(iron, 0, y, 0, 6.8, 0.046, axis(quarter), 32);
  for (let y of [18.5, 22.4]) m.tube(0xaf5036, 0, y, 0, 6.25, 0.23, 32);
  for (let i of [-1, 1]) m.rod(iron, [4.2 + i * 0.32, 0, 4.51], [4.2 + i * 0.32, 17.12, 4.51], 0.06);
  for (let i = 1; i < 43; i++) m.box(iron, 4.2, 0.396 * i, 4.51, 0.64, 0.06, 0.06);
}
function applyDetail(m, scene, entry, rnd) {
  let { kind, p, yaw, d, color, h } = entry;
  const pt = local(p, yaw);
  m.at(p, yaw);
  switch (kind) {
    default:
      cedarDetail(m, entry, rnd, false);
      shoreDetail(m, entry, rnd, false);
      break;
    case 'box':
      m.box(color, 0, 0, 0, ...d);
      break;
    case 'roof':
      roof(m, entry);
      break;
    case 'tree':
      tree(m, h, entry.shade, rnd);
      break;
    case 'shrub': {
      m.blob(0x4c6b42, 0, -0.1, 0, 0.95, 0.65, 0.79, axis(0.19, 0.1, 0.31));
      for (let x of [-0.45, 0.16, 0.69]) {
        m.blob(rnd.pick([0x829043, 0x678240]), x, 0.031, 0.025, 0.58, 0.53, 0.65);
        m.blob(rnd.pick([0xe78970, 0xeec344, 0xe75949]), x, 0.17, 0.52, 0.094);
      }
      break;
    }
    case 'window': {
      if (entry.high) {
        m.box(0x354953, 0, 0, 0, 2.35, 1.45, 0.08);
        m.box(tan, 0, 0, 0.061, 0.055, 1.45, 0.056);
        m.box(tan, 0, 0, 0.066, 2.35, 0.055, 0.056);
      }
      for (let side of [-1, 1]) {
        m.box(tan, 0, side * 0.751, 0.015, 2.57, 0.09, 0.2);
        if (entry.shutters) {
          m.box(entry.accent, side * 1.495, 0, 0.046, 0.42, 1.61, 0.09);
          for (let i = -2; i <= 2; i++)
            m.box(shade(entry.accent, 0.56), side * 1.495, i * 0.26, 0.095, 0.345, 0.06, 0.045);
        }
      }
      break;
    }
    case 'block': {
      for (let i = 0; i < 180; i++) {
        const x = rnd.range(-25, 25),
          z = rnd.range(-25, 25),
          b = rnd.range(0.066, 0.26);
        m.face(
          rnd.pick([0x8c9947, 0xaba359, 0x738049]),
          [x, 0.001, z],
          [x + b, 0.001, z + b],
          [x + b, 0.057, z]
        );
      }
      break;
    }
    case 'intersection': {
      for (let dir of [0, quarter, -quarter, Math.PI]) {
        const pt = local(p, dir);
        if (Math.max(Math.abs(pt(0, 0, 20).x), Math.abs(pt(0, 0, 20).z)) > 152) continue;
        m.at(p, dir);
        for (let i = -5; i <= 5; i++) m.box(0xc8bca2, i, 0.009, 7.8, 0.53, 0.009, 1.96);
        m.box(0xe0d0b9, 3.1, 0.009, 9.61, 5.35, 0.01, 0.26);
        for (let j of [-1, 1]) {
          m.box(0xe6b75a, 0.132 * j, 0.009, 22.16, 0.09, 0.01, 23.63);
          m.box(0xd8ceb9, 5.86 * j, 0.009, 22.03, 0.083, 0.009, 23.92);
          for (let i = 0; i < 2; i++) {
            m.box(0x544f50, j * 5.86, 0.021, 14.64 + i * 13.5, 0.74, 0.025, 0.61);
            for (let n = -2; n <= 2; n++)
              m.box(ink, j * 5.86 + n * 0.12, 0.037, 14.64 + i * 13.5, 0.062, 0.012, 0.54);
          }
        }
      }
      m.tube(0x595457, 4.78, 0.008, -4.94, 0.48, 0.024, 12);
      m.tube(0x3f4043, 4.78, 0.009, -4.94, 0.41, 0.026, 12);
      break;
    }
    case 'lamp': {
      m.tube(slate, 0, 3.1, 0, 0.11, 6.2, 7, undefined, 0.62);
      m.tube(ink, 0, 0.24, 0, 0.19, 0.48, 8, undefined, 0.78);
      m.rod(slate, [0, 5.83, 0], [0, 6.52, 1.37], 0.075);
      m.box(ink, 0, 6.5, 1.52, 0.48, 0.145, 0.89);
      m.box(0xffeba1, 0, 6.38, 1.52, 0.4, 0.085, 0.63);
      break;
    }
    case 'pole': {
      m.tube(0x543c36, 0, 4.4, 0, 0.21, 8.83, 8, undefined, 0.7);
      for (let y of [6.72, 8.28]) {
        m.box(0x644737, 0, y, 0, 3.25, 0.19, 0.16);
        for (let x of [-1.32, -0.83, 0.83, 1.32]) m.tube(ink, x, y + 0.145, 0, 0.096, 0.22, 6);
      }
      m.tube(0x838483, 0.36, 5.97, 0, 0.32, 1.23, 8);
      m.tube(ink, 0.36, 6.58, 0, 0.35, 0.08, 8);
      if (entry.wired)
        for (let x of [-1.32, 0.83, 1.32]) {
          const at = (t) => [x, (x === 0.83 ? 7 : 8.51) - Math.sin(t * Math.PI) * 1.85, 68 * t];
          for (let i = 0; i < 7; i++) m.rod(0x1b2031, at(i / 7), at((i + 1) / 7), 0.027, 3);
        }
      break;
    }
    case 'rim': {
      m.ring(0xe34a23, 0, 0, 0, 0.24, 0.021, axis(quarter), 24);
      m.box(0xe34a23, 0, -0.018, -0.31, 0.15, 0.052, 0.18);
      for (let i = 0; i < 10; i++) {
        const t = (i * Math.PI) / 5;
        for (let dir of [-0.62, 0.62]) {
          m.rod(
            tan,
            [0.23 * Math.cos(t), 0, 0.23 * Math.sin(t)],
            [0.155 * Math.cos(t + dir), -0.35, 0.155 * Math.sin(t + dir)],
            0.009,
            3
          );
        }
      }
      m.ring(tan, 0, -0.35, 0, 0.155, 0.008, axis(quarter), 10);
      break;
    }
    case 'court':
      paintCourt(m);
      break;
    case 'tower': {
      tower(m);
      for (let side of [-1, 1])
        signboard(
          scene,
          'BRIAR GLEN',
          pt(0, 20.54, side * 6.255),
          side > 0 ? 0 : Math.PI,
          8.4,
          2.71,
          0x523c36,
          null
        );
      break;
    }
    case 'ramp': {
      m.at(p, entry.q);
      const [w, h, d] = entry.size;
      m.box(0x605965, 0, 0, 0, w, h, d);
      for (let side of [-1, 1]) {
        m.box(0xe4ae46, side * (w / 2 - 0.23), h / 2, 0, 0.17, 0.014, d);
        for (let i = -1; i <= 1; i++)
          m.box(
            ivory,
            side * 0.72,
            h / 2 + 0.02,
            i * 1.45,
            1.79,
            0.023,
            0.18,
            axis(0, -side * 0.52, 0)
          );
      }
      break;
    }
    case 'sign': {
      m.box(color, 0, 0, 0, 17.42, 1.76, 0.32);
      for (let d of [-1, 1]) m.box(ivory, 0, d * 0.84, 0.167, 17.42, 0.065, 0.07);
      signboard(scene, entry.title, pt(0, 0, 0.175), yaw, 13.7, 1.61, ivory, color);
      break;
    }
    case 'hill': {
      m.blob(0x78647a, 0, -8, 0, rnd.range(50, 96), h * 1.88, rnd.range(32, 52), axis(0, 0, 0.22), 1);
      for (let x = -16; x < 16; x += 5) {
        let y = rnd.range(9, 27);
        m.box(rnd.pick([0x816b69, 0x62586a, 0x9d7e77]), x, y * 0.5, -21, 7, y, 7);
      }
    }
  }
}
function distantTown(m, e) {
  const { kind, p, d, w, h, color, yaw } = e;
  m.at(p, yaw);
  switch (kind) {
    default:
      cedarDetail(m, e, null, true);
      shoreDetail(m, e, null, true);
      break;
    case 'box':
      if (
        (d[1] > 0.76 && d[0] > 0.24 && d[2] > 0.08) ||
        (d[2] > 3.7 && d[1] > 0.11) ||
        (d[0] > 15 && d[2] > 2)
      )
        m.box(color, 0, 0, 0, ...d);
      break;
    case 'roof': {
      const a = Math.atan2(h, d * 0.5),
        s = Math.hypot(h, d * 0.5);
      for (let side of [-1, 1]) {
        m.box(color, 0, h * 0.5, side * d * 0.25, w, 0.231, s, axis(side * a));
        const x = side * (w / 2 - 0.42);
        m.face(color, [x, 0, side * d * 0.5], [x, 0, -side * d * 0.5], [x, h, 0]);
      }
      break;
    }
    case 'window':
      if (e.high) m.box(0x3c4f5d, 0, 0, 0, 2.36, 1.46, 0.08);
      break;
    case 'tree':
      m.box(0x514445, 0, h * 0.32, 0, h * 0.095, h * 0.64, h * 0.095);
      m.blob(e.shade, 0, h * 0.7, 0, h * 0.432, h * 0.41, h * 0.419);
      break;
    case 'shrub':
      m.blob(0x658048, 0, 0, 0, 1.1, 0.776, 0.78);
      break;
    case 'sign':
      m.box(color, 0, 0, 0, 17.42, 1.76, 0.31);
      break;
    case 'lamp':
      m.box(slate, 0, 3, 0, 0.137, 6.2, 0.137);
      break;
    case 'pole':
      m.box(0x533b33, 0, 4.41, 0, 0.238, 8.82, 0.238);
      break;
    case 'intersection':
      for (let dir of [0, quarter, -quarter, Math.PI]) {
        const pt = local(p, dir);
        if (Math.max(Math.abs(pt(0, 0, 20).x), Math.abs(pt(0, 0, 20).z)) > 152) continue;
        m.at(p, dir).box(0xe6b75a, 0, 0.008, 22.08, 0.286, 0.008, 23.8);
      }
      break;
  }
}
// The individual planks on a pier, trees in a yard and details of the
// cedar house should consume geometry only when that patch is close.
// A per-patch seed keeps every garden identical after a return trip.
function coastalPatches(sim, scene, material) {
  const cells = new Map();
  const span = 34;
  for (const entry of sim.decor) {
    const i = Math.floor(entry.p.x / span),
      j = Math.floor(entry.p.z / span);
    const key = i * 1000 + j;
    let cell = cells.get(key);
    if (!cell) {
      cell = { center: v((i + 0.5) * span, 0, (j + 0.5) * span), seed: 10000019 + key, entries: [] };
      cells.set(key, cell);
    }
    cell.entries.push(entry);
  }
  function build(cell, far) {
    const m = new Model(),
      rng = random(cell.seed);
    const group = new T.Group();
    for (const e of cell.entries) {
      if (far) distantTown(m, e);
      else applyDetail(m, group, e, rng);
    }
    if (m.p.length) {
      const body = m.build(group, material, 0, 0, 0, !far);
      body.receiveShadow = true;
    }
    scene.add(group);
    return group;
  }
  function evict(cell, key) {
    const group = cell[key];
    scene.remove(group);
    group.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      if (o.material !== material) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    cell[key] = null;
  }
  let last;
  return (p, limit) => {
    if (last && last.limit === limit && distance(last, p) < 2.36) return;
    last = { x: p.x, z: p.z, limit };
    for (const cell of cells.values()) {
      const d = distance(cell.center, p);
      const close = d < limit || (cell.near?.visible && d < limit + 8);
      if (close) cell.near ??= build(cell, false);
      else if (d < 235) cell.far ??= build(cell, true);
      if (cell.near) {
        if (d > limit + 48) evict(cell, 'near');
        else cell.near.visible = close;
      }
      if (cell.far) {
        if (d > 290) evict(cell, 'far');
        else cell.far.visible = !close && d < 235;
      }
    }
  };
}

export function landscape(sim, scene, material) {
  if (sim.geo) return coastalPatches(sim, scene, material);
  const rnd = random(4919);
  const patches = new Map();
  for (let e of sim.decor) {
    const size = 34;
    const key = ['tower', 'hill'].includes(e.kind)
      ? 'background'
      : Math.floor(e.p.x / size) + ',' + Math.floor(e.p.z / size);
    if (!patches.has(key)) patches.set(key, { near: new Model(), far: new Model() });
    const patch = patches.get(key);
    applyDetail(patch.near, scene, e, rnd);
    if (key !== 'background') distantTown(patch.far, e);
  }
  let chunks = [];
  for (let [key, { near, far }] of patches) {
    if (!near.p.length) continue;
    const model = near.build(scene, material);
    if (key === 'background') continue;
    if (far.p.length) {
      model.lod = far.build(scene, material, 0, 0, 0, false);
      model.lod.receiveShadow = true;
    }
    const [x, z] = key.split(',').map(Number);
    model.center = v(x * 34 + 17, 1, z * 34 + 17);
    chunks.push(model);
  }
  const ground = new Model();
  ground.box(0x85914d, 0, -0.065, 0, 390, 0.126, 390);
  for (let t of roads) {
    ground.box(0x555565, t, -0.038, 0, 13, 0.081, 316);
    ground.box(0x555565, 0, -0.039, t, 316, 0.079, 13);
  }
  let surface = ground.build(scene, material, 0, 0, 0, false);
  surface.receiveShadow = true;
  return (p, limit) => {
    for (const chunk of chunks) {
      const d = distance(p, chunk.center);
      chunk.visible = d < limit;
      if (chunk.lod) chunk.lod.visible = !chunk.visible && d < 176;
    }
  };
}
