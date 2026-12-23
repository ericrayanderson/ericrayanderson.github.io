import { v, local, roads, rotate } from './math.js';
import R from '@dimforge/rapier3d-compat';
import { Quaternion } from 'three';
export const places = {
  home: { label: 'Home', x: 20, z: -14 },
  shop: { label: 'Lucky Mart', x: 15, z: 13 },
  court: { label: 'Pinewood Park', x: -22, z: -21 },
  garage: { label: 'Torres Auto', x: 101, z: -13 },
  lot: { label: 'Rail Yard', x: 103, z: 99 },
  tower: { label: 'Water Tower', x: -32, z: 33 },
  diner: { label: 'Sunnyside', x: -94, z: 17 },
  office: { label: 'Depot', x: -100, z: 92 },
};
const walls = [0xa8c5bb, 0xe4c3a3, 0xaab8ce, 0xeddaab, 0xc6c8bb, 0xd19b88, 0xafb9a0, 0xc1b8a7];
const trim = 0xf6edda;
const roofColors = [0x474252, 0x77554e, 0x4a5960, 0x70414a, 0x4c4b47];
const black = 0x343644;
const concrete = 0xb5b0a7;
function tree(s, p, h = 6) {
  s.fix(p.clone().add(v(0, h * 0.31, 0)), [h * 0.095, h * 0.62, h * 0.095]);
  for (let i of [-1, 1])
    s.shape(p.clone().add(v(i * h * 0.087, h * 0.701, 0)), R.ColliderDesc.ball(h * 0.269), 0, 0.41);
  s.art('tree', p, s.rand() * 6.28, {
    h,
    shade: s.rand.pick([0x4f763f, 0x677947, 0x466945, 0x7e8838, 0xa27532]),
  });
}
function localBuild(s, base, yaw) {
  const pt = local(base, yaw);
  const box = (c, x, y, z, w, h, d, solid = false) =>
    solid
      ? s.block(pt(x, y, z), [w, h, d], c, yaw)
      : s.art('box', pt(x, y, z), yaw, { d: [w, h, d], color: c });
  const wall = (...a) => box(...a, true);
  const prop = (kind, x, z, y = 0, a = 0, ex) => s.prop(kind, pt(x, y, z), yaw + a, ex);
  const art = (type, x, y, z, options = {}) => {
    if (type === 'roof') {
      const { w, h, d } = options,
        pts = [];
      for (const side of [-1, 1])
        pts.push(w * 0.5 * side, 0, -d * 0.5, w * 0.5 * side, 0, d * 0.5, w * 0.5 * side, h, 0);
      // A roof is a prism, so a ball can roll down either slope.
      s.shape(pt(x, y + 0.09, z), R.ColliderDesc.convexHull(new Float32Array(pts)), yaw);
    }
    s.art(type, pt(x, y, z), yaw, options);
  };
  return { pt, box, wall, prop, art };
}
function home(s, center, a, idx, our) {
  const { pt, box, wall, prop, art } = localBuild(s, center, a);
  const cl = our ? 0x9cbeb8 : s.rand.pick(walls);
  const roof = s.rand.pick(roofColors);
  const accent = s.rand.pick([0x384e51, 0xa74639, 0x536577, 0x794a3d, 0x424352]);
  const plus = idx % 3 === 2;
  // Ground floor shell. Wall segments leave physical openings for windows,
  // a front door, a garage shutter and an interior passage.
  wall(0xafada5, 0, 0.035, -5.35, 20, 0.07, 10.7);
  wall(cl, 0, 1.67, -10.6, 20, 3.2, 0.2);
  for (let side of [-1, 1]) wall(cl, side * 9.9, 1.67, -5.35, 0.2, 3.2, 10.7);
  wall(cl, 3.18, 1.67, -2.8, 0.18, 3.2, 5.6);
  wall(cl, 3.18, 1.67, -9.12, 0.18, 3.2, 3.1);
  wall(cl, -7.5, 1.67, -6.35, 5, 3.2, 0.16);
  wall(cl, 0.22, 1.67, -6.35, 5.9, 3.2, 0.16);
  const openings = [
    [-6.6, 2.35],
    [-2.15, 1.58],
    [1.17, 2.35],
    [6.45, 5.6],
  ];
  let edge = -10;
  for (const [x, w] of openings) {
    const left = x - w / 2,
      right = x + w / 2;
    wall(cl, (left + edge) / 2, 1.67, 0, left - edge, 3.2, 0.2);
    edge = right;
    const door = w !== 2.35;
    const bottom = door ? 0.075 : 0.93;
    const top = door ? 2.68 : 2.43;
    wall(cl, x, (3.27 + top) / 2, 0, w, 3.27 - top, 0.2);
    if (!door) {
      wall(cl, x, (bottom + 0.07) / 2, 0, w, bottom - 0.07, 0.2);
      prop('glass', x, 0, 0.94);
      art('window', x, 1.68, 0.105, { accent, shutters: true });
    } else {
      const dr = s.door(
        pt(x, w > 3 ? 0.07 : 0.116, 0),
        a,
        w - (w > 3 ? 0.07 : 0.166),
        w > 3,
        w > 3 ? 2.55 : 2.49
      );
      dr.color = accent;
      if (our) s[dr.garage ? 'homeGarage' : 'homeDoor'] = dr;
    }
    for (let side of [-1, 1])
      box(trim, x + side * (w / 2 + 0.056), (bottom + top) / 2, 0.109, 0.112, top - bottom, 0.09);
    box(trim, x, top + 0.04, 0.11, w + 0.24, 0.13, 0.11);
  }
  wall(cl, 9.625, 1.67, 0, 0.75, 3.2, 0.2);
  wall(trim, 0, 3.32, -5.35, 20.5, 0.14, 11.24);
  if (plus) {
    wall(cl, -3.4, 4.64, -5.35, 13.15, 2.54, 10.72);
    for (let x of [-7.7, -3.6, 0.62])
      art('window', x, 4.72, 0.08, { accent, shutters: true, high: true });
    art('roof', -3.4, 5.95, -5.35, { color: roof, w: 14, h: 2.3, d: 11.65 });
    art('roof', 6.32, 3.37, -5.35, { color: roof, w: 7.7, h: 1.6, d: 11.6 });
  } else {
    art('roof', 0, 3.37, -5.35, { color: roof, w: 21, h: 2.75, d: 11.7 });
  }
  wall(0x945f53, -7.55, plus ? 6.82 : 4.71, -6.7, 0.86, 3.65, 0.93);
  box(black, -7.55, plus ? 8.65 : 6.54, -6.7, 0.98, 0.18, 1.08);
  // Porch, exterior details and front walk.
  wall(0xc6b8a7, -2.15, 0.057, 0.91, 4.15, 0.115, 2.2);
  wall(roof, -2.15, 2.96, 0.86, 4.55, 0.23, 2.66);
  for (let d of [-1, 1]) wall(trim, -2.15 + d * 1.91, 1.5, 1.83, 0.16, 2.88, 0.16);
  box(0x725343, -2.15, 0.126, 0.59, 1.54, 0.02, 0.76);
  box(0xffcf6e, -3.35, 2.2, 0.16, 0.16, 0.27, 0.18);
  box(0x6b625c, -3.35, 2.42, 0.16, 0.24, 0.15, 0.21);
  for (let i = 1; i <= 11; i++) {
    const y = 0.26 * i;
    for (const [x, w] of [
      [-8.95, 2],
      [-4.55, 1.3],
      [2.96, 1.13],
      [9.63, 0.62],
    ])
      box(cl, x, y, 0.106, w, 0.035, 0.05);
  }
  wall(0xc7bdaf, -2.15, 0.013, 5.68, 1.66, 0.028, 7.41);
  wall(0xb1aaa0, 6.45, 0.016, 4.6, 6.15, 0.03, 9.2);
  for (let z of [2.9, 6.1, 9.08]) box(0x7c7976, 6.45, 0.036, z, 6.14, 0.014, 0.04);
  // Furniture can move and be taken outside. The kitchen counter is anchored.
  wall(0x95694e, -4.35, 0.58, -9.83, 8.3, 1, 0.99);
  box(0xe9dbc8, -4.35, 1.136, -9.83, 8.46, 0.12, 1.07);
  // Open-sided refrigerator with physical shelves and a pull-out door.
  wall(0x9eacb0, 1.55, 1.16, -10.33, 1.32, 2.2, 0.11);
  for (let side of [-1, 1]) wall(0xbfc9c6, 1.55 + side * 0.61, 1.16, -9.79, 0.1, 2.2, 1.13);
  for (let y of [0.13, 0.59, 1.14, 1.63, 2.217]) wall(0xe9eae4, 1.55, y, -9.77, 1.18, 0.085, 1.06);
  const fridge = s.door(pt(1.55, 0.102, -9.116), a, 1.305, false, 2.114, 'fridge');
  prop('soda', 1.28, -9.51, 1.19);
  prop('soda', 1.74, -9.53, 0.64);
  if (our) s.fridge = fridge;
  prop('sofa', -6.55, -5, 0.076);
  prop('table', -6.45, -3.04, 0.076);
  prop('chair', -7.9, -3, 0.076, Math.PI / 2);
  prop('can', 5, -8, 0.076);
  prop('tire', 8.7, -6.9, 0.076);
  prop('crate', 5, -6.65, 0.076);
  prop('pot', -3.5, 0.74, 0.125);
  prop('bin', 9.62, 7.55);
  prop('mailbox', 1.12, 8.72);
  tree(s, pt(-7.6, 0, 4.75), 5.2 + s.rand() * 2.4);
  for (let x of [-8.69, -7.1, -5.4, 1.43]) {
    s.fix(pt(x, 0.46, 0.85), [1.49, 0.85, 1.21], a);
    art('shrub', x, 0.54, 0.85, { w: 1 });
  }
  if (our) {
    s.car(pt(6.45, 0.66, 6.42), Math.PI, 0x089d9f, 'own');
    s.parcel = prop('parcel', 2.94, 4.85, 0, 0, { mission: 'parcel' });
    prop('ball', 1.43, 5.58);
    prop('cone', 3.57, 7.81);
    prop('cooler', 0.05, 2.95);
  } else if (idx % 7 === 0)
    s.car(pt(6.45, 0.66, 5.56), a, s.rand.pick([0xcd493a, 0xe2b451, 0x50677a]), 'parked');
  if (idx % 4 === 2) prop('ball', -0.45, 5.9);
}
function homes(s, c) {
  for (let side of [-1, 1]) {
    const yaw = side === 1 ? 0 : Math.PI;
    for (let x of [-14.75, 14.75]) {
      const center = v(c.x + x, 0, c.z + 16 * side);
      const our = center.x === 19.25 && center.z === -18;
      home(s, center, yaw, ++s.buildings, our);
    }
    for (let j = 0; j < 6; j++) s.prop('fence', v(c.x, 0, c.z + side * (4.6 + j * 3)), Math.PI / 2);
    for (let x of [-24.91, 24.91])
      for (let j = 0; j < 2; j++)
        s.prop('fence', v(c.x + x, 0, c.z + side * (1.72 + 3 * j)), Math.PI / 2);
  }
}
function hoop(s, p, a) {
  const { wall, pt, box } = localBuild(s, p, a);
  wall(black, 0, 1.72, 0, 0.14, 3.44, 0.14);
  wall(black, 0, 3.31, 0.55, 0.14, 0.14, 1.1);
  wall(0xeee4cd, 0, 3.47, 1.1, 1.84, 1.05, 0.09);
  for (let i of [-1, 1]) {
    box(0xb94a2d, i * 0.31, 3.295, 1.153, 0.042, 0.46, 0.015);
    box(0xb94a2d, 0, 3.295 + i * 0.23, 1.153, 0.65, 0.04, 0.015);
  }
  const center = pt(0, 3.05, 1.53);
  s.hoops.push(center);
  s.art('rim', center, a);
  for (let i = 0; i < 16; i++) {
    const t = (i * Math.PI) / 8;
    s.fix(pt(0.24 * Math.sin(t), 3.05, 1.53 + 0.24 * Math.cos(t)), [0.1, 0.032, 0.032], a + t);
  }
}
export function park(s, c, water) {
  const { wall, pt, prop, art } = localBuild(s, c, 0);
  if (water) {
    art('tower', 0, 0, 0);
    s.shape(pt(0, 8.6, 0), R.ColliderDesc.cylinder(8.6, 0.69));
    s.shape(pt(0, 20.35, 0), R.ColliderDesc.cylinder(3.28, 6.21));
    s.shape(pt(0, 17.1, 0), R.ColliderDesc.cylinder(0.085, 6.87));
    s.shape(pt(0, 24.77, 0), R.ColliderDesc.cone(1.19, 6.62));
    for (let d of [-4.2, 4.2]) {
      s.fix(pt(d, 5.06, 0), [0.26, 0.26, 8.4]);
      s.fix(pt(0, 5.06, d), [8.4, 0.26, 0.26]);
    }
    for (let x of [-4.2, 4.2]) for (let z of [-4.2, 4.2]) wall(0x475663, x, 8, z, 0.42, 16, 0.42);
    wall(0x786753, -15, 0.09, 0, 3, 0.18, 49);
    for (let x of [-8, 8]) prop('bench', x, -7, 0, Math.PI / 2);
    prop('ball', 3, 10);
    prop('cooler', 6, -6);
  } else {
    const center = pt(9, 0, 2);
    s.block(center.clone().add(v(0, 0.012, 0)), [17, 0.046, 28], 0x4f8b87);
    art('court', 9, 0.04, 2);
    for (let side of [-1, 1]) hoop(s, pt(9, 0, 2 + side * 13), side > 0 ? Math.PI : 0);
    prop('ball', 10, 9, 0.036);
    prop('ball', 6, -5, 0.036);
    prop('ball', 14, 12, 0.036);
    prop('bench', -2, 4, 0, 1.57);
    // A broad low skate ramp with the same slope in the renderer and physics.
    ramp(s, pt(-12, 0, 5), 0, 6, 7, 1.7);
    ramp(s, pt(-12, 0, -2), Math.PI, 6, 7, 1.7);
  }
  for (let i = -2; i <= 2; i++)
    for (let side of [-1, 1]) {
      tree(s, pt(-4 + i * 8, 0, side * 21), 6 + s.rand() * 2.9);
      if (i % 2 === 0) prop('bench', i * 8, side * 18);
    }
  for (let z of [-13, 0, 12]) tree(s, pt(-21, 0, z), 8);
  prop('bin', 19, 17);
}
function ramp(s, p, a, w, d, h) {
  const q = rotate(a).multiply(new Quaternion().setFromAxisAngle(v(1, 0, 0), Math.atan2(h, d)));
  const size = [w, 0.28, Math.hypot(d, h)],
    center = p.clone().add(v(0, h * 0.5 - 0.14, 0));
  s.fix(center, size, a, 'stone', q);
  s.art('ramp', center, a, { q, size });
}
export function business(s, c, kind, orientation) {
  const yaw = orientation ?? (c.z > 0 ? Math.PI : 0);
  const { pt, wall, prop, box, art } = localBuild(s, c, yaw);
  const depot = kind === 'depot',
    garage = kind === 'garage',
    diner = kind === 'diner';
  let colors = { market: 0x3c9a8a, garage: 0xce5736, depot: 0x315467, diner: 0x952c4b };
  const accent = colors[kind],
    wallColor = s.geo && diner ? 0xb8b7ac : diner ? 0xefbd8e : 0xd6c5a9;
  if (s.geo) {
    if (garage) s.stops.repo = pt(0, 0.055, 5.65);
    if (diner) s.stops.cash = pt(0, 0.055, 7.6);
    if (kind === 'market') s.stops.parcel = pt(0, 0.055, 7.35);
  }
  const [, , , width, depth] = s.geo?.sites[kind] || [0, 0, 0, 50, 50];
  s.block(pt(0, 0.005, 0), [width, 0.08, depth], 0x858080, yaw);
  const name = {
    market: 'LUCKY  MART',
    garage: 'TORRES   AUTO',
    depot: 'BELL   STORAGE',
    diner: 'SUNNYSIDE',
  }[kind];
  for (let i = -3; i <= 3; i++) box(0xf6e4bf, 5 * i, 0.053, 6.2, 0.12, 0.014, 5.9);
  for (let x of [-14.8, 14.8]) wall(wallColor, x, 2.6, -9, 0.37, 5.15, 16);
  wall(wallColor, 0, 2.6, -16.85, 30, 5.1, 0.37);
  wall(0x55505a, 0, 5.18, -9, 30.5, 0.29, 16.6);
  wall(wallColor, 0, 4.09, -1, 30, 1.96, 0.32);
  wall(accent, 0, 3.63, -0.05, 30.65, 0.35, 2.64);
  art('sign', 0, 4.67, -0.8, { title: name, color: accent });
  const mechanical = garage || depot;
  if (mechanical) {
    for (let x of [-13.8, -5, 5, 13.8]) wall(wallColor, x, 1.57, -1, 2.38, 3.14, 0.32);
    for (let x of [-9.4, 0, 9.4]) {
      let w = x === 0 ? 7.53 : 6.34;
      let door = s.door(pt(x, 0.044, -1), yaw, w, true, 3.06);
      if (x === 0) door.open = true;
    }
    if (depot) {
      s.cashcase = prop('case', 2, -9, 0.045, 0, { mission: 'case' });
      s.repo = s.car(pt(-8, 0.71, 10), yaw, 0xc94133, 'repo');
    }
    for (let j = 0; j < 4; j++) {
      prop('crate', j * 1.36 - 2.8, -13, 0.045);
      prop('tire', 11.4, -11 + j * 0.96, 0.05);
    }
    prop('barrel', -11, -13, 0.05);
    prop('plank', 5, -11, 0.05, 0.6);
    prop('can', 8, -4, 0.05);
    prop('cone', -5, 1, 0.05);
    prop('cone', 5, 1, 0.05);
  } else {
    wall(wallColor, -8, 1.55, -1, 1.42, 3.1, 0.31);
    wall(wallColor, 8, 1.55, -1, 1.42, 3.1, 0.31);
    for (let side of [-1, 1]) {
      for (let x of [2.13, 4.67, 5.88 + 4.2, 12.62]) {
        wall(wallColor, x * side, 0.44, -1, 2.48, 0.8, 0.3);
        prop('glass', x * side, -1, 0.84, 0, { dim: [2.44, 2.24, 0.064] });
      }
      for (let x of [0.88, 3.4, 5.96, 8.8, 11.36, 13.91, 14.7])
        wall(accent, x * side, 1.57, -1, x > 14 ? 1.44 : 0.14, 3.05, 0.24);
      for (let z of [-6, -10, -14]) {
        prop('table', side * 9, z, 0.046);
        prop('chair', side * 10.4, z, 0.05, side * -1.57);
        prop('chair', side * 7.6, z, 0.05, side * 1.57);
      }
    }
    wall(accent, 0, 2.94, -1, 1.8, 0.28, 0.22);
    s.door(pt(0, 0.05, -1), yaw, 1.44, false, 2.68).color = accent;
    wall(accent, 0, 0.65, -12, 9, 1.2, 1.3);
    prop('can', 0, -12, 1.26);
  }
  for (let x of [-17, 17]) {
    prop('bin', x, -1, 0.05);
    tree(s, pt(x, 0, -16), 8);
  }
  if (kind === 'market') {
    for (let x of [-5, 5]) {
      prop('pump', x, 14, 0.05);
      wall(black, x, 0.05 + 2, 13.3, 0.22, 4, 0.22);
    }
    wall(accent, 0, 4.26, 14, 17, 0.53, 6);
    box(0xffe7a2, 0, 3.94, 14, 16.7, 0.1, 5.8);
    s.car(pt(-10, 0.74, 5.8), yaw, 0xd1c295);
  }
}
export function yard(s, c) {
  const { pt, wall, box, prop } = localBuild(s, c, 0);
  s.block(pt(0, 0.002, 0), [50, 0.075, 50], 0x91877e);
  for (let side of [-1, 1]) {
    ramp(s, pt(0, 0, side * 9), side === 1 ? 0 : Math.PI, 7.4, 9, 2);
    for (let x of [12, 16, 20]) {
      wall(side > 0 ? 0x974435 : 0x3d6973, x * side, 1.77, side * 8, 3.4, 3.45, 11.5);
      for (let j = 0; j < 17; j++)
        box(0x333b42, x * side + side * 1.72, 1.77, side * 8 - 5.4 + j * 0.67, 0.07, 3.34, 0.11);
    }
    for (let i = 0; i < 7; i++) prop('barrel', side * 6, -12 + i * 3, 0.05);
  }
  for (let i = 0; i < 6; i++) {
    prop('crate', -8 + i * 1.09, -21, 0.05);
    prop('cone', -19 + 6 * i, 19, 0.05);
    if (i % 2) prop('crate', -8 + i * 1.09, -21, 0.99);
  }
}
export function buildTown(s) {
  s.fix(v(0, -0.36, 0), [410, 0.72, 410], 0, 'ground');
  s.buildings = 0;
  for (let x of [-102, -34, 34, 102])
    for (let z of [-102, -34, 34, 102]) {
      const c = v(x, 0, z);
      s.art('block', c);
      for (let a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const pt = local(c, a);
        s.block(pt(0, 0.045, 26.36), [55, 0.09, 2.23], concrete, a);
        s.block(pt(0, 0.064, 27.42), [55, 0.128, 0.19], 0xcac2b7, a);
        for (let i = -12; i <= 12; i++)
          s.art('box', pt(i * 2.15, 0.096, 26.32), a, { d: [0.018, 0.009, 1.98], color: 0x827f7b });
        if (a === 0 || a === Math.PI) s.prop('sign', pt(-24.2, 0, 24.76), a);
        if (a === Math.PI / 2) s.prop('hydrant', pt(20.5, 0, 24.7), a);
        s.fix(pt(21.3, 3.1, 26.97), [0.19, 6.2, 0.19], a);
        s.art('lamp', pt(21.3, 0.1, 26.97), a);
      }
      if (x === -34 && Math.abs(z) === 34) park(s, c, z > 0);
      else if (x === 34 && z === 34) business(s, c, 'market');
      else if (x === 102 && z === -34) business(s, c, 'garage');
      else if (x === -102 && z === 34) business(s, c, 'diner');
      else if (x === -102 && z === 102) business(s, c, 'depot');
      else if (x === 102 && z === 102) yard(s, c);
      else homes(s, c);
    }
  for (let x of roads)
    for (let z of roads) {
      s.art('intersection', v(x, 0, z));
      s.fix(v(x + 7.8, 4.4, z + 7.8), [0.3, 8.8, 0.3]);
      for (let h of [6.81, 8.37]) s.fix(v(x + 7.8, h, z + 7.8), [3.25, 0.19, 0.16]);
      s.art('pole', v(x + 7.8, 0.09, z + 7.8), 0, { wired: z < 136 });
    }
  for (let a of [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5]) {
    const pt = local(v(), a);
    s.block(pt(0, 1, 158), [318, 2, 0.6], 0x9c9280, a);
    for (let i = -6; i <= 6; i++) {
      tree(s, pt(23 * i, 0, 152), s.rand.range(6, 10));
      s.art('hill', pt(36 * i, 0, s.rand.range(187, 238)), a, { h: s.rand.range(10, 32) });
    }
  }
}
