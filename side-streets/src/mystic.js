import { bankSquare } from './square.js';
import { iceCream } from './icecream.js';
import { historicDistrict } from './downtown.js';
import { v, local } from './math.js';
import { site } from './elevation.js';
import { axis } from './model.js';
import { landmark } from './landmarks.js';
import { samplePath } from './streets.js';
import { highStreet } from './highstreet.js';
import { riverside } from './riverside.js';

const ink = 0x20262b,
  brass = 0xd7ae62,
  right = Math.PI / 2;

// Place hardware relative to the actual traffic lanes as they turn.
// Distances increase east on Main and north on Water Street.
function street(s, water = false) {
  const edges = s.net.edges.filter((e) =>
    water
      ? e.name === 'Water Street'
      : e.width > 10 && (e.name === 'West Main Street' || e.name === 'East Main Street')
  );
  const axis = (p) => (water ? -p.z : p.x);
  return (u, side = 0) => {
    const edge = edges.find((e) => (axis(e.a) - u) * (axis(e.b) - u) <= 0);
    const { a, b, dx, dz } = edge;
    const diff = axis(b) - axis(a),
      t = (u - axis(a)) / diff;
    const yaw = Math.atan2(-dz / diff, dx / diff);
    const anchor = local(v(a.x + dx * t, 0, a.z + dz * t), yaw);
    const p = anchor(0, 0, side);
    return { p: site(p.x, side === 0 ? 0 : 0.139, p.z), yaw, edge, anchor };
  };
}
function townLight(s, p, a, side) {
  const b = landmark(s, p, a, 167);
  const paint = 0x24493e;
  b.box(null, 0, 2.937, 0, 0.158, 5.874, 0.155);
  b.box(null, 0, 0.403, 0, 0.369, 0.805, 0.369);
  b.detail((m) => {
    m.tube(paint, 0, 2.899, 0, 0.123, 5.798, 9, undefined, 0.658);
    m.tube(paint, 0, 0.392, 0, 0.239, 0.784, 8, undefined, 0.684);
    for (const [y, r, h] of [
      [0.107, 0.315, 0.177],
      [0.613, 0.19, 0.383],
      [0.893, 0.138, 0.199],
      [5.633, 0.12, 0.163],
    ])
      m.tube(paint, 0, y, 0, r, h, 9);
    m.blob(brass, 0, 5.967, 0, 0.103, 0.18, 0.103);
    const pts = [
      [0, 5.44, 0],
      [0, 5.544, -side * 0.712],
      [0, 5.739, -side * 1.307],
      [0, 5.741, -side * 1.644],
      [0, 5.559, -side * 1.771],
      [0, 5.337, -side * 1.771],
    ];
    for (let i = 1; i < pts.length; i++) m.rod(paint, pts[i - 1], pts[i], 0.055);
    m.rod(paint, [0, 5.02, 0], pts[1], 0.036);
    m.tube(paint, 0, 5.241, -side * 1.771, 0.175, 0.277, 8);
    m.tube(paint, 0, 5.043, -side * 1.771, 0.424, 0.237, 12, undefined, 0.318);
    m.tube(brass, 0, 4.924, -side * 1.771, 0.432, 0.046, 12);
    m.blob(0xffe6b3, 0, 4.876, -side * 1.771, 0.238, 0.164, 0.238);
  });
}

function crossing(s, along, u, signs = true) {
  const { p, edge } = along(u);
  s.crossings.push({ x: p.x, z: p.z, edge });
  if (!signs) return;
  for (const k of [-1, 1]) {
    const at = along(u - k * 1.92, k * 5.954);
    const b = landmark(s, at.p, at.yaw - k * right, 158);
    b.box(null, 0, 1.61, 0, 0.094, 3.22, 0.094);
    const amber = 0xf5d823;
    b.detail((m) => {
      m.box(ink, 0, 0.224, 0, 0.104, 0.636, 0.114);
      m.box(amber, 0, 1.69, 0, 0.089, 2.773, 0.084);
      m.box(ink, 0, 2.065, 0, 0.759, 0.428, 0.125);
      m.box(amber, 0, 2.065, 0.066, 0.723, 0.389, 0.018);
      m.box(ink, 0.061, 2.056, 0.086, 0.392, 0.079, 0.018, axis(0, 0, 0.36));
      m.face(ink, [-0.283, 1.946, 0.108], [-0.124, 2.159, 0.108], [-0.039, 1.923, 0.108]);
      m.box(ink, 0, 2.997, 0, 0.944, 0.944, 0.133, axis(0, 0, Math.PI / 4));
      m.box(amber, 0, 2.997, 0.063, 0.896, 0.896, 0.043, axis(0, 0, Math.PI / 4));
      // Head, torso and four limbs on the pedestrian warning diamond.
      m.tube(ink, -0.067, 3.282, 0.102, 0.082, 0.028, 9, axis(right));
      const limb = (a, b, x, y, r) => m.rod(ink, [a, b, 0.114], [x, y, 0.114], r, 6);
      limb(0.028, 2.939, -0.02, 3.156, 0.071);
      limb(0, 3.141, -0.119, 3.039, 0.039);
      limb(-0.119, 3.039, -0.222, 3.031, 0.036);
      limb(0.009, 3.159, 0.144, 3.061, 0.037);
      limb(0.144, 3.061, 0.149, 2.944, 0.033);
      limb(0.011, 2.984, -0.148, 2.687, 0.047);
      limb(0.019, 2.97, 0.229, 2.7, 0.046);
    });
  }
}

function shopBanner(s, main) {
  const { p, yaw } = main(3197.2);
  const b = landmark(s, p, yaw - right, 177);
  for (const k of [-1, 1]) b.box(0x29423b, k * 5.959, 3.459, 0, 0.122, 6.92, 0.122);
  b.detail((m) => {
    for (const k of [-1, 1]) {
      m.rod(ink, [k * 5.959, 6.798, 0], [k * 4.961, 6.468, 0], 0.026, 5);
      m.rod(ink, [k * 5.959, 5.692, 0], [k * 4.961, 5.401, 0], 0.025, 5);
      m.blob(brass, k * 5.959, 6.95, 0, 0.106);
    }
    m.box(0xf8f1df, 0, 5.945, 0, 9.945, 1.114, 0.049);
  });
  b.sign('MYSTIC  OUTDOOR  ART  FESTIVAL', 0, 5.945, 0.041, 9.916, 1.092, {
    both: 0.082,
    small: 'HISTORIC DOWNTOWN MYSTIC',
    face: 'sans-serif',
    color: '#a42c31',
    trim: '#2b5479',
    bg: '#fff5e3',
  });
}
function parking(s, along, k, slots) {
  for (const u of slots) {
    const { p, yaw } = along(Math.abs(u), k * 4.128);
    // An occupied bay contains a normal, driveable rigid body.
    // Negative entries leave a space free at the curb.
    if (u > 0) s.geo.parking.push([p.x, p.z, yaw - k * right]);
    (s.parkingMarks ??= []).push([p.x, p.z, yaw, k]);
  }
}
function signs(s, main, water) {
  const { p, yaw } = main(3131.8, 5.987);
  const b = landmark(s, p, yaw - right, 160);
  b.box(0x657471, 0, 1.517, 0, 0.093, 3.044, 0.093);
  b.box(0x597371, 0, 2.561, 0, 1.889, 1.227, 0.072);
  const paint = { bg: '#126449', color: '#f7f5df', trim: '#f6fbf3', face: 'sans-serif' };
  b.sign('↑   STONINGTON', 0, 2.953, 0.049, 1.869, 0.399, paint);
  b.sign('NOANK    →', 0, 2.555, 0.049, 1.869, 0.391, paint);
  b.sign('GROTON LONG POINT   →', 0, 2.159, 0.049, 1.869, 0.392, paint);
  for (const [fn, u, k, title] of [
    [main, 3150, -1, 'Water St'],
    [main, 3194.7, -1, 'Pearl St'],
    [main, 3263.3, -1, 'Gravel St'],
    [main, 3278.9, 1, 'Steamboat Wharf'],
    [main, 3434.7, 1, 'Cottrell St'],
    [main, 3454.94, -1, 'Holmes St'],
    [water, 4272.8, 1, 'W Main St'],
  ]) {
    const { p, yaw } = fn(u, (fn(u).edge.width / 2 + 0.672) * k);
    const tag = landmark(s, p, yaw + right, 124);
    tag.box(0x3d554d, 0, 1.369, 0, 0.091, 2.742, 0.082);
    tag.box(0x1f5147, 0, 2.662, 0, 1.864, 0.382, 0.087);
    tag.sign(title, 0, 2.661, 0.061, 1.832, 0.374, { ...paint, both: 0.122 });
  }
  const way = main(3166.4, -5.993);
  const jct = landmark(s, way.p, way.yaw + right, 132);
  jct.box(0x95958b, 0, 1.743, 0, 0.085, 3.489, 0.074);
  jct.box(ink, 0, 2.804, 0, 0.767, 1.361, 0.086);
  const white = { bg: '#fffef5', color: '#151f22', face: 'sans-serif' };
  jct.sign('JCT', 0, 3.292, 0.057, 0.722, 0.321, white);
  jct.sign('215', 0, 2.742, 0.057, 0.722, 0.693, white);
  jct.sign('←', 0, 2.273, 0.057, 0.722, 0.246, white);
  shopBanner(s, main);
}
function mainStreet(s) {
  const main = street(s),
    water = street(s, true);
  for (const x of [3014, 3108, 3150.4, 3191.8, 3277.7, 3339.4, 3422.7, 3450.2])
    crossing(s, main, x, x >= 3108 && x !== 3450.2);
  for (const z of [4073, 4136, 4210, 4276]) crossing(s, water, z, false);
  for (const [fn, k, places] of [
    [
      main,
      -1,
      [
        3011, 3044, 3081, 3104, 3132, 3153, 3177, 3215, 3243, 3260, 3288.8, 3327.1, 3431.6, 3450, 3478,
        3503, 3535,
      ],
    ],
    [
      main,
      1,
      [
        3004, 3032, 3062, 3097, 3119, 3146, 3170, 3186, 3217, 3244, 3267, 3293, 3322, 3431, 3463.5,
        3496, 3523, 3549,
      ],
    ],
    [water, -1, [3972, 4006, 4037, 4068, 4091, 4129, 4161, 4192, 4222, 4254, 4265]],
    [water, 1, [3957, 3993, 4024, 4054, 4085, 4118, 4150, 4183, 4214, 4241, 4267]],
  ]) {
    for (const u of places) {
      const { p, yaw } = fn(u, k * (fn(u).edge.width / 2 + 0.617));
      townLight(s, p, yaw, k);
    }
  }
  for (const [k, spots] of [
    [
      -1,
      [
        3057, 3064, 3071, -3078, 3085, 3092, 3128.2, 3135.9, 3170, 3177.2, 3206, 3213, 3220, -3227,
        3234, 3241, 3248, 3255, -3286.9, 3294, 3301.1, 3308.2, 3315.3, -3322.4, 3477, -3484, 3491,
      ],
    ],
    [
      1,
      [
        3051, -3059, 3074, 3081, 3088, 3206.7, -3213.8, 3221, 3228.2, 3235.4, 3243, 3250.2, -3257.4,
        3296.3, -3303.5, 3310.7, -3317.9, 3474, 3482, 3490, 3498,
      ],
    ],
  ])
    parking(s, main, k, spots);
  parking(s, water, 1, [4006, 4013, -4020]);
  signs(s, main, water);
  bankSquare(s, main, water);
  for (const [kind, u, k, color] of [
    ['bin', 3128, -1],
    ['hydrant', 3154, -1],
    ['bin', 3171.8, 1],
    ['hydrant', 3183, 1, 0xe8a53d],
    ['bin', 3196, -1],
    ['bench', 3201, -1],
    ['hydrant', 3210, 1],
    ['bin', 3221, -1],
    ['bench', 3232, 1],
    ['bin', 3237, 1],
    ['bench', 3250, -1],
    ['hydrant', 3265, 1],
    ['bin', 3272.9, -1],
    ['bench', 3298, -1],
    ['bin', 3302.8, 1],
    ['hydrant', 3315.7, 1],
    ['bin', 3324.9, -1],
    ['bin', 3326, -1],
    ['bench', 3427.8, -1],
    ['hydrant', 3443.3, -1],
    ['bin', 3452.4, -1],
    ['bench', 3479, 1],
  ]) {
    const { p, yaw } = main(u, k * 5.987);
    s.prop(kind, p, yaw + (k > 0 ? Math.PI : 0), color ? { color } : undefined);
  }
  // Strollers turn at the end of each block. They never need to walk
  // through shop glazing, or stand between a rising bridge and the gates.
  s.promenades = [];
  for (const [fn, k, lo, hi, x] of [
    [main, -1, 3124, 3145, 7.08],
    [main, -1, 3198, 3234, 6.807],
    [main, -1, 3238, 3260, 6.92],
    [main, 1, 3231, 3254, 6.966],
    [main, -1, 3291, 3325, 6.807],
    [main, 1, 3293, 3323, 6.76],
    [main, -1, 3291, 3325, 7.65],
    [main, -1, 3198, 3234, 7.65],
    [main, -1, 3419, 3447, 7.154],
    [main, 1, 3462, 3486, 6.918],
    [water, 1, 4144, 4186, 5.22],
    [water, -1, 4207, 4246, 5.08],
  ]) {
    const track = [];
    for (let u = lo; u <= hi; u += 3) {
      const a = fn(u, k * x);
      track.push(a.p.clone().setY(0));
    }
    const path = samplePath(track, () => 0);
    s.promenades.push(path.concat(path.slice(1, -1).reverse()));
  }
}
export function downtown(s) {
  iceCream(s);
  historicDistrict(s);
  highStreet(s);
  mainStreet(s);
  riverside(s);
}
