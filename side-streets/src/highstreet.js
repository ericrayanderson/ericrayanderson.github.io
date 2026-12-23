import R from '@dimforge/rapier3d-compat';
import { v, random, distance } from './math.js';
import { elevation } from './elevation.js';
import { shade } from './model.js';
import { landmark } from './landmarks.js';

// A steep bank drops from High Street to the sidewalk on West Main.
// The general-height survey is too coarse to resolve the masonry ledge.
export const ledge = 5.524,
  churchBase = 11.292;
const corners = [
  [3021.7, -4214.3],
  [3036.9, -4225.66],
  [3051.34, -4233.18],
  [3055.7, -4226.37],
  [3048.71, -4205.745],
  [3022.07, -4205.745],
];
const mortar = 0x605c54,
  iron = 0x262929;

function masonry(m, width, y, rnd) {
  const blocks = [0x77716b, 0x8d8679, 0x998e7d, 0x716c66, 0x978d80, 0x918579, 0x7f7a73];
  const n = Math.ceil(width / 0.79);
  m.box(0x948c7a, 0, -0.044, 0, width + 0.046, 0.144, 0.449);
  for (let row = 0; row < Math.ceil(-y / 0.373); row++) {
    const h = -0.111 - row * 0.373;
    let a = -width * 0.5;
    while (a < width * 0.5 - 0.088) {
      const w = Math.min(width * 0.5 - a, 0.406 + rnd() * 0.771),
        r = a + w;
      const c = rnd.pick(blocks),
        z = 0.026 + rnd() * 0.063;
      const b = h - 0.364;
      const cut = Math.min(w * 0.159, rnd() * 0.109);
      m.face(c, [a + 0.02, b, z], [r - cut, b, z], [r - 0.022, h - 0.019, z], [a + cut, h - 0.017, z]);
      if (row % 2 === 0)
        m.face(
          shade(c, 0.711),
          [a + 0.02, b, z],
          [r - cut, b, z],
          [r - cut, b - 0.022, 0],
          [a + 0.02, b - 0.022, 0]
        );
      a = r;
    }
  }
  for (let j = 0; j <= n; j += 2) m.tube(iron, (j / n - 0.5) * width, 0.429, -0.098, 0.042, 0.879, 7);
  for (const y of [0.815, 0.222]) m.box(iron, 0, y, -0.099, width, 0.054, 0.057);
}

function terrace(s, outline, center, border, grass = 0x75894a) {
  const top = outline.map(([x, z]) => v(x, center.y, z));
  const place = landmark(s, center, 0, 216);
  const base = top.map((p) => p.clone().setY(center.y - 5.15));
  const hull = [...top, ...base].flatMap((p) => p.clone().sub(center).toArray());
  s.region.shape(center, R.ColliderDesc.convexHull(Float32Array.from(hull)));
  for (const [j, a] of top.entries()) {
    const k = (j + 1) % top.length,
      b = top[k];
    const mid = b.clone().lerp(a, 0.5);
    const yaw = Math.atan2(b.z - a.z, a.x - b.x);
    const width = distance(a, b);
    const front = border.includes(j);
    if (front) s.region.fix(mid.clone().add(v(0, 0.415, 0)), [width, 0.83, 0.109], yaw, 'metal');
    place.detail((m) => {
      const convert = (p) => p.clone().sub(center).toArray();
      m.face(grass, [0, 0, 0], convert(b), convert(a));
      m.face(mortar, convert(a), convert(b), convert(base[k]), convert(base[j]));
      m.at(mid, yaw);
      if (front)
        masonry(
          m,
          width,
          Math.min(elevation(a.x, a.z), elevation(b.x, b.z)) - center.y - 0.5,
          random(201 + j)
        );
      else m.box(0x687445, 0, -0.103, 0, width, 0.223, 0.3);
    });
  }
  return place;
}
export function highStreet(s) {
  const place = terrace(s, corners, v(3036, ledge, -4218), [0, 1, 5]);
  // The portico and front steps are supported by a second retaining
  // wall on the other side of High Street, below the clock tower.
  const bank = [
    [2991, -4242.1],
    [3006, -4240.65],
    [3010.35, -4235.69],
    [3011.6, -4226.76],
    [3009.94, -4223.97],
    [3005.06, -4221.4],
    [2991, -4221.41],
  ];
  const h = terrace(s, bank, v(3002, churchBase, -4231), [1, 2, 3, 4, 5], 0x888c57);
  for (const [x, z, w] of [
    [3007.11, -4224.72, 1.32],
    [3004.211, -4222.914, 1.089],
  ]) {
    const p = v(x, churchBase + 0.317, z);
    s.region.shape(p, R.ColliderDesc.ball(w * 0.58));
    h.detail((m) => {
      m.at(p, 0);
      m.blob(0x455c28, 0, 0.2, 0, w, 0.756, w, undefined, 1);
      m.blob(0x61803e, -0.21, 0.42, 0, w * 0.74, 0.607, w * 0.88, undefined, 1);
    });
  }
  // The arborvitae and deciduous tree above the retaining wall.
  for (const [x, z, h] of [
    [3032.95, -4221.51, 4.25],
    [3036.2, -4223.2, 4.8],
    [3040, -4222.83, 4.45],
    [3048.49, -4228.07, 9.65],
  ]) {
    const p = v(x, ledge, z);
    const big = h > 8;
    s.region.shape(
      p.clone().add(v(0, h * 0.306, 0)),
      R.ColliderDesc.cylinder(h * 0.306, big ? 0.238 : 0.554)
    );
    place.detail((m) => {
      m.at(p, 0);
      m.tube(0x594835, 0, 0.32 * h, 0, 0.228, h * 0.64, 7, undefined, 0.59);
      if (big) {
        for (const [dx, dz, dy] of [
          [0.3, 1.4, 7.6],
          [-1, 0, 6.883],
          [1.7, -0.81, 6.12],
          [0, -1.4, 8.9],
        ]) {
          m.rod(0x594835, [0, 3.49, 0], [dx, dy, dz], 0.176, 6, 0.36);
          m.blob(dy > 7 ? 0x63863c : 0x57783a, dx, dy, dz, 2.71, 2.431, 2.511, undefined, 1);
        }
      } else {
        for (let i = 0; i < 3; i++)
          m.tube(
            [0x384a24, 0x455d27, 0x546f2e][i],
            0,
            h * (0.389 + 0.165 * i),
            0,
            0.794 - i * 0.126,
            h * 0.575,
            8,
            undefined,
            0.08
          );
      }
    });
  }
}

// Low granite courses opposite the tall wall by the church. Follow
// the sidewalk grade and leave gaps for the steps and driveways.
export function hillFront(s, main) {
  const left = landmark(s, v(3046, 0, -4247), 0, 195);
  for (const [from, to] of [
    [3028.8, 3054.6],
    [3056.12, 3061.319],
    [3064.31, 3067.14],
  ]) {
    const rnd = random(475622);
    const n = Math.ceil((to - from) / 1.585);
    for (let i = 0; i < n; i++) {
      const a = main(from + ((to - from) * i) / n, -7.726).p;
      const b = main(from + ((to - from) * (i + 1)) / n, -7.726).p;
      const center = a.clone().lerp(b, 0.5),
        w = distance(a, b);
      const yaw = Math.atan2(a.z - b.z, b.x - a.x);
      s.region.fix(center.clone().add(v(0, 0.123, 0)), [w, 0.74, 0.466], yaw);
      const stone = rnd.pick([0x908976, 0x8a796a, 0x7d6e62, 0x69625b]);
      left.detail((m) => {
        m.at(center, yaw);
        m.box(0x625554, 0, 0.034, 0, w + 0.026, 0.75, 0.452);
        for (const k of [-1, 1]) m.box(stone, k * w * 0.249, 0.251, 0.238, w * 0.476, 0.282, 0.081);
        m.box(0xaba595, 0, 0.447, 0, w - 0.016, 0.162, 0.583);
      });
    }
  }
  // Service lines crossing High Street. Leave the Main Street lamps
  // clear of the next pair of tall utility poles.
  const line = [
    [2992.7, -4251.84],
    [3006.602, -4244.318],
    [3031.34, -4240.87],
    [3049.8, -4250.81],
  ];
  const posts = line.map(([x, z]) => v(x, elevation(x, z), z));
  for (const [j, p] of posts.entries()) {
    const other = posts[j + 1] ?? posts[j - 1];
    const a = Math.atan2(p.x - other.x, p.z - other.z);
    s.region.shape(p.clone().add(v(0, 4.666, 0)), R.ColliderDesc.cylinder(4.668, 0.168));
    s.art('utility', p, a);
    if (j + 1 < posts.length) s.art('lines', p, a, { len: distance(p, other), dy: other.y - p.y });
  }
}
