// Road furniture along the connector and the secondary roads. Use the
// same centreline for direction signs, utility spans and the driving tour.
import { v, local, heading, distance, random } from './math.js';
import { site } from './elevation.js';
import { landmark } from './landmarks.js';
import { shoreDetail } from './shore.js';

const green = { bg: '#126244', trim: '#e8f6dd', color: '#ffffff', face: 'sans-serif' };
const white = { bg: '#fffef7', trim: '#1a1e21', color: '#15181b', face: 'sans-serif' };
const shield = 0x252724,
  aluminum = 0x8a9296;

function marker(s, p, yaw, title, entry) {
  const b = landmark(s, p, yaw, 165);
  const router = entry === 'EAST' || entry === 'WEST';
  const width = router ? 1.006 : 2.807,
    height = router ? 1.423 : entry ? 1.321 : 0.795;
  const top = 3.357;
  for (const x of router ? [0] : [-0.931, 0.931]) {
    b.box(aluminum, x, top * 0.5 - 0.057, 0, 0.092, top - 0.109, 0.085);
    b.box(0xa6a5a1, x, 0.145, 0, 0.252, 0.295, 0.227);
  }
  b.box(router ? shield : 0x174933, 0, top - height / 2, 0.094, width, height, 0.097);
  if (router) {
    b.sign(entry, 0, top - 0.232, 0.151, 0.941, 0.395, white);
    b.sign(title, 0, top - 0.925, 0.151, 0.954, 0.934, white);
  } else if (entry) {
    b.sign(title, 0, top - 0.335, 0.151, width - 0.054, 0.615, green);
    b.sign(entry, 0, top - 0.986, 0.151, width - 0.054, 0.615, green);
  } else b.sign(title, 0, top - 0.391, 0.151, width - 0.055, height - 0.061, green);
}

const guide = [
  [948, 'Noank   →', 'Mystic   →'],
  [1121, '215', 'EAST'],
  [1478, 'NOANK'],
  [1784, '215', 'WEST', true],
  [2530, '215', 'EAST'],
  [3160, 'Groton Long Point', '←   via Noank', true],
  [3480, '215', 'EAST'],
  [4260, '215', 'WEST', true],
  [4985, 'MYSTIC'],
  [5283, 'Downtown Mystic   ↑'],
  [5658, 'Groton   ←', 'Drawbridge   →'],
];

function wayfinding(s, reserved) {
  const home = s.cars.find((c) => c.role === 'own');
  const path = s.net.route(home.spawnPosition, v(3339, 0, -4312));
  let meters = 0,
    j = 0;
  for (let i = 1; i < path.length && j < guide.length; i++) {
    const from = path[i - 1],
      to = path[i];
    const span = distance(from, to);
    while (j < guide.length && guide[j][0] <= meters + span) {
      const [mark, title, sub, reverse] = guide[j++];
      const angle = heading(to.clone().sub(from)) + (reverse ? Math.PI : 0);
      const street = from.clone().lerp(to, (mark - meters) / span);
      const pt = local(street, angle);
      const shift = s.net.nearest(street, true).edge.width / 2 + (title === '215' ? 1.175 : 1.973);
      for (const dz of [0, 3, -3, 6, -6, 10, -10, 14, -14]) {
        const q = pt(shift, 0, dz);
        if (!s.isLand(q) || s.groundAt(q) === 'road') continue;
        const near = s.net.nearest(q);
        if (near.dist < near.edge.width / 2 + 1) continue;
        if (s.townOutlines.some((loop) => loop.some(([x, z]) => Math.hypot(x - q.x, z - q.z) < 2.07)))
          continue;
        const cell = s.region.at(q);
        if (cell?.trees.some(([x, z]) => Math.hypot(x - q.x, z - q.z) < 2.38)) continue;
        const p = site(q.x, 0.005, q.z);
        marker(s, p, angle, title, sub);
        reserved.push(p);
        break;
      }
    }
    meters += span;
  }
}

export function roadside(s) {
  const region = s.region;
  const posts = [],
    reserved = [];
  wayfinding(s, reserved);
  s.wayfinding = reserved;
  const rng = random(872);
  const clear = (p) => {
    if (!s.isLand(p) || s.groundAt(p) === 'road') return false;
    const q = s.net.nearest(p);
    if (q.dist < q.edge.width / 2 + 0.814 || reserved.some((k) => distance(k, p) < 2.451)) return false;
    const cell = region.at(p);
    if (!cell || cell.trees.some(([x, z]) => Math.abs(x - p.x) < 1.3 && Math.abs(z - p.z) < 1.3))
      return false;
    return true;
  };
  const previous = new Map();
  for (const [name, width, line] of region.data.roads) {
    if (width < 8.3) continue;
    let prev = previous.get(name);
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, w] = line[i];
      if ((x > 2920 && z < -3927) || name.endsWith('Main Street')) continue;
      const len = Math.hypot(u - x, w - z),
        yaw = Math.atan2(x - u, z - w);
      const pt = local(v(x, 0, z), yaw);
      const count = Math.max(1, Math.round(len / 38));
      for (let j = 0; j < count; j++) {
        const offset = (-j * len) / count;
        const side = ['Noank Road', 'New London Road', 'Groton Long Point Road'].includes(name)
          ? 1
          : -1;
        for (const advance of [0, 3.38, -4.14]) {
          const q = pt(side * (width * 0.5 + 1.477), 0, offset + advance);
          if (posts.some((k) => distance(k, q) < 23) || !clear(q)) continue;
          const p = site(q.x, 0, q.z);
          const cell = region.at(p);
          (cell.poles ??= []).push(p);
          const detail = (cell.lines ??= []);
          detail.push({ kind: 'utility', p, yaw });
          if (prev && distance(p, prev) < 81) {
            detail.push({
              kind: 'lines',
              p: prev,
              yaw: heading(p.clone().sub(prev)),
              len: distance(p, prev),
              dy: p.y - prev.y,
            });
          }
          posts.push(p);
          previous.set(name, p);
          prev = p;
          break;
        }
      }
    }
  }
  // A small number of individual, breakaway objects beside the drives.
  // Their dynamic bodies can be left wherever the player moves them.
  for (const [ring] of region.aprons) {
    if (rng() > 0.173) continue;
    const [a, b, c, d] = ring;
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    if ((x > 2920 && z < -3915) || s.net.nearest(v(x, 0, z)).edge.width < 8) continue;
    const angle = Math.atan2(x - (c[0] + d[0]) / 2, z - (c[1] + d[1]) / 2);
    const pt = local(v(x, 0, z), angle);
    const q = pt(-2.557, 0, -1.872);
    if (!clear(q) || posts.some((k) => distance(k, q) < 1.362)) continue;
    const p = site(q.x, 0.014, q.z);
    s.prop(rng() < 0.129 ? 'hydrant' : 'mailbox', p, angle);
    reserved.push(p);
  }
  for (const cell of region.cells.values()) {
    if (!cell.lines) continue;
    const group = landmark(s, v(cell.x, 0, cell.z), 0, 321);
    group.detail((m) => {
      const rnd = random(374280 + cell.i * 2197 + cell.j * 193);
      for (const e of cell.lines) shoreDetail(m, e, rnd, false);
    });
  }
}
