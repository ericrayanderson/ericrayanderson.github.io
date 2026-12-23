import { local, random, v } from './math.js';
import { axis, shade } from './model.js';
import { hydrangea, maple } from './plants.js';
import { landmark, rail, gable } from './landmarks.js';
import { sunshade, pier, skiff } from './shore.js';

// Local +Z looks across Beach Road. The 2023 survey (CT building 1549159)
// places the two ends of the front at slightly different setbacks. The
// lower terrace, screened porch and stairs are detailed from the drive.
const gray = 0xc1c7c5,
  white = 0xfffcf0,
  shadow = 0x75807e,
  iron = 0x27303a,
  roof = 0x4a4a47,
  blue = 0x193d80,
  slate = 0x3e5465,
  right = Math.PI / 2;
const yaw = 0.90575;
// The gabled end and the large decks face the parking lot. Rotate the
// doorway and swap width and depth to keep the same building corners.
const cornerYaw = -2.1776 + right;
const cedarYaw = 2.2985 - right;
const front = v(-80.95, 0, 455.79);
const at = local(front, yaw);

// Dimensions form the T-shaped footprint on the minimap as well.
export const casinoOutline = [
  [-16.8, 0],
  [-6.7, 0],
  [-6.7, -1.5],
  [7, -1.5],
  [7, -0.6],
  [16.8, -0.6],
  [16.8, -16.8],
  [15.2, -16.8],
  [15.2, -32.9],
  [7.9, -32.9],
  [7.9, -37.5],
  [-9.8, -37.5],
  [-9.8, -17.7],
  [-16.8, -17.7],
].map(([x, z]) => {
  const p = at(x, 0, z);
  return [p.x, p.z];
});
// The forecourt flares outward into Beach Road. Around the back it
// tapers along the pilings. Keep these aprons flush with the street so
// they also participate in surface grip and the map's pavement layer.
export function casinoPaving() {
  return [
    [
      [-26.91, 4.6],
      [-23.42, -7.28],
      [-20.05, -14.14],
      [-14.61, -14.54],
      [9, -11.41],
      [19.25, -13.8],
      [20.29, -2.18],
      [25.73, 8.55],
      [-2.8, 13.49],
      [-24.1, 15.66],
    ],
    [
      [-20.05, -14.14],
      [-15.97, -27.54],
      [-11.89, -38.413],
      [-9.865, -43.873],
      [-3.137, -52.79],
      [6.349, -60.84],
      [17.23, -53.19],
      [36.15, -51.42],
      [43.26, -47.12],
      [36.12, -31.93],
      [31.93, -20.99],
      [27.83, -14.35],
      [24.562, -2.7],
      [20.15, 1.98],
      [19.25, -13.8],
    ],
    [
      [-22.6, 23.88],
      [-2.82, 21.82],
      [12.8, 19.25],
      [18.394, 22.143],
      [18.485, 39.156],
      [-18.435, 40.491],
      [-23.225, 36.824],
    ],
    [
      [46.173, 15.971],
      [54.327, 16.664],
      [53.997, 27.154],
      [45.395, 25.678],
    ],
    [
      [18.16, 18.34],
      [29.14, 16.8],
      [29.07, 25.811],
      [18.28, 26.97],
    ],
  ].map((ring) => [
    ring.map(([x, z]) => {
      const p = at(x, 0, z);
      return [p.x, p.z];
    }),
  ]);
}
function opening(m, x, y, z, w = 2.12, h = 1.81) {
  m.box(shadow, x, y, z + 0.052, w + 0.13, h + 0.15, 0.153);
  m.box(white, x, y, z + 0.12, w + 0.052, h + 0.056, 0.117);
  m.box(slate, x, y, z + 0.188, w - 0.191, h - 0.163, 0.072);
  m.box(white, x, y, z + 0.238, 0.154, h, 0.064);
  m.box(white, x, y + 0.048, z + 0.242, w, 0.077, 0.063);
  m.box(white, x, y - h * 0.5, z + 0.178, w + 0.241, 0.126, 0.369);
  for (const k of [-1, 1]) {
    m.box(0x829298, x + k * w * 0.239, y + h * 0.241, z + 0.23, 0.032, h * 0.379, 0.025);
    m.box(0x829298, x + k * w * 0.239, y + h * 0.262, z + 0.23, w * 0.383, 0.032, 0.024);
  }
}
function endWall(b, k) {
  const x = k < 0 ? -11.75 : 11.9,
    z = k < 0 ? 0 : -0.6,
    w = k < 0 ? 10.1 : 9.8,
    d = k < 0 ? 17.7 : 16.2;
  b.box(gray, x, 2.02, z - d / 2, w, 4.38, d);
  b.detail((m, g, pt) => {
    const rnd = random(303 + k);
    m.box(0xd6d6c9, x, 0.447, z + 0.034, w, 0.887, 0.096);
    m.box(white, x, 0.951, z + 0.083, w + 0.093, 0.158, 0.175);
    for (let j = 0; j <= 35; j++) {
      const y = 1.091 + j * 0.193;
      const width = w * Math.min(1, (8.187 - y) / 4.05);
      if (width > 0.06) m.box(shade(gray, 0.78), x, y, z + 0.017, width, 0.024, 0.041);
    }
    for (const j of [-1, 1]) {
      const u = x + j * 2.131;
      m.box(white, x + j * (w / 2 - 0.082), 2.579, z + 0.069, 0.179, 3.241, 0.181);
      opening(m, u, 2.595, z);
      m.box(white, u, 1.528, z + 0.292, 2.294, 0.243, 0.437);
      for (let i = -4; i <= 4; i++) {
        const dx = u + 0.236 * i;
        m.blob(0x425c35, dx, 1.693, z + 0.346, 0.214, 0.127, 0.177);
        m.blob(
          rnd.pick([0xe06c66, 0xb13240, white]),
          dx + 0.036,
          1.798,
          z + 0.421,
          0.092,
          0.077,
          0.102
        );
      }
      m.tube(white, u, 3.976, z + 0.263, 0.243, 0.133, 10, undefined, 0.27);
      m.rod(white, [u, 3.98, z], [u, 4.063, z + 0.246], 0.043);
    }
    m.tube(white, x, 5.853, z + 0.079, 0.535, 0.103, 22, axis(right));
    m.tube(0xcccec5, x, 5.853, z + 0.144, 0.412, 0.046, 22, axis(right));
    for (let j = -3; j <= 3; j++)
      m.box(
        white,
        x,
        5.853 + j * 0.105,
        z + 0.175,
        Math.sqrt(0.1584 - j * j * 0.011) * 2,
        0.031,
        0.041
      );
    m.at(pt(x, 4.175, z - d * 0.5), yaw + right);
    gable(m, 0, 0, 0, d, w, 3.986, gray, roof, white);
    // Looking out toward the patio on the left, marina drive on the right.
    m.at(pt(x + (k * w) / 2, 0, z - d * 0.5), yaw + k * right);
    m.box(white, 0, 0.974, 0.032, d, 0.156, 0.185);
    for (let i = 0; i < 4; i++) opening(m, (i - 1.5) * 3.76, 2.52, 0, 2.327, 1.841);
    if (k < 0)
      for (let i = -1; i <= 1; i++) {
        m.box(blue, i * 3.76 + 1.88, 3.606, 0.836, 3.109, 0.117, 1.793, axis(0.355));
        m.box(blue, i * 3.76 + 1.88, 3.226, 1.68, 3.122, 0.217, 0.072);
      }
  });
}

function porch(b) {
  const { box, detail, sign } = b;
  // Deep central recess, open steps and five separate porch bays.
  box(0x969b96, 0.15, 2.02, -10.543, 13.71, 4.38, 13.613);
  box(0xd4d0bc, 0.15, 0.408, -2.488, 13.707, 1.168, 2.552);
  box(0x9f7458, 0.15, 1.001, -2.49, 13.717, 0.093, 2.582);
  box(white, 0.15, 4.112, -2.369, 13.81, 0.19, 2.982);
  for (let i = 0; i < 6; i++) {
    const y = 1.043 - (i + 1) * 0.158;
    box(0x93897c, 0.15, y * 0.5, -1.063 + i * 0.347, 3.79, y, 0.35);
    box(0xad896a, 0.15, y + 0.024, -1.045 + i * 0.347, 3.854, 0.05, 0.382);
  }
  for (const k of [-1, 1]) {
    rail(b, 0.15 + k * 4.394, -1.239, 4.765, 0, white, 0.924, 1.041, 0.157);
    const x = 0.15 + k * 1.853;
    box(null, x, 1.19, -0.101, 0.086, 1.003, 2.068);
    box(null, 0.15 + k * 1.99, 2.524, -1.241, 0.164, 2.947, 0.167);
    box(null, 0.15 + k * 4.422, 2.524, -1.241, 0.164, 2.947, 0.167);
    b.prop('pot', 0.15 + k * 2.217, 0.035, 0.477);
  }
  detail((m) => {
    for (let i = 0; i < 15; i++) m.box(0x78817e, 0.15, 1.192 + i * 0.197, -3.712, 13.73, 0.031, 0.064);
    for (const k of [-1, 1]) {
      for (const dx of [1.99, 4.422, 6.746]) {
        const x = 0.15 + k * dx;
        m.box(white, x, 2.566, -1.238, 0.158, 3.096, 0.157);
        m.box(white, x, 1.166, -1.238, 0.25, 0.262, 0.235);
        m.box(white, x, 3.868, -1.238, 0.267, 0.294, 0.26);
      }
      const x = 0.15 + k * 1.853;
      for (const [i, y] of [
        [-1.163, 1.01],
        [0.835, 0.107],
      ])
        m.tube(iron, x, y + 0.424, i, 0.042, 0.967);
      for (const h of [1.882, 1.321]) m.rod(iron, [x, h, -1.207], [x, h - 0.909, 0.879], 0.044);
      opening(m, 0.15 + k * 4.684, 2.641, -3.755, 3.231, 1.881);
      m.box(white, 0.15 + k * 0.794, 2.32, -3.629, 1.553, 2.552, 0.175);
      m.box(iron, 0.15 + k * 0.794, 2.294, -3.521, 1.38, 2.373, 0.089);
      m.box(slate, 0.15 + k * 0.794, 2.66, -3.462, 1.191, 1.422, 0.062);
      m.box(0xe5ba58, 0.15 + k * 0.284, 2.241, -3.389, 0.077, 0.414, 0.101);
      m.box(iron, 0.15 + k * 2.342, 2.55, -3.565, 0.263, 0.492, 0.271);
      m.box(0xffecb6, 0.15 + k * 2.342, 2.55, -3.41, 0.195, 0.379, 0.052);
    }
    m.box(white, 0.15, 4.033, -1.241, 13.832, 0.265, 0.272);
    m.box(blue, 0.15, 3.929, -0.788, 4.039, 0.104, 1.685, axis(0.239));
    m.box(blue, 0.15, 3.541, 0.034, 4.043, 0.44, 0.098);
    // A short nautical pennant off the porch.
    m.rod(white, [-4.255, 3.391, -1.236], [-4.255, 4.593, 0.697], 0.04);
    for (const [j, color] of [0xcb442b, white, 0x284e89].entries()) {
      const h = 4.543 - j * 0.239;
      m.face(
        color,
        [-4.255, h, 0.681],
        [-4.255, h - 0.239, 0.681],
        [-5.33, h - 0.378, 0.946],
        [-5.33, h - 0.139, 0.946]
      );
    }
    m.at(front, yaw);
    gable(m, 0.15, 4.185, -8.955, 22.93, 15.494, 4.017, gray, roof, white);
    m.box(white, -4.18, 7.238, -8.312, 0.768, 2.681, 0.776);
    m.box(0xdbd9cf, -4.18, 8.653, -8.312, 0.873, 0.173, 0.885);
  });
  sign('GROTON LONG POINT', 0.15, 3.542, 0.089, 3.981, 0.418, { bg: '#163774', color: '#ffffff' });
}

function waterside(s, b) {
  const { box, detail, pt } = b;
  box(gray, -0.95, 2.066, -27.26, 17.7, 4.369, 20.481);
  box(gray, 11.55, 2.068, -24.857, 7.3, 4.374, 16.095);
  detail((m, g, pt) => {
    m.at(pt(-0.95, 4.18, -25), yaw + right);
    gable(m, 0, 0, 0, 25, 17.703, 3.995, gray, roof, white);
    m.at(pt(11.55, 4.18, -24.721), yaw + right);
    gable(m, 0, 0, 0, 16.387, 7.3, 2.962, gray, roof, white);
    // Ballroom and the smaller side wing have different window spacing.
    for (const [x, z, a, n, d] of [
      [-0.95, -37.5, Math.PI, 4, 17.7],
      [-9.8, -27.6, -right, 5, 19.8],
      [15.2, -24.87, right, 4, 16.085],
      [11.55, -32.905, Math.PI, 2, 7.304],
    ]) {
      m.at(pt(x, 0, z), yaw + a);
      m.box(white, 0, 0.93, 0.062, d, 0.168, 0.176);
      for (let j = 0; j < n; j++) opening(m, d * ((j + 0.5) / n - 0.5), 2.586, 0, 2.397, 1.906);
      for (const k of [-1, 1]) m.box(white, k * (d * 0.5 - 0.094), 2.094, 0.046, 0.158, 4.24, 0.148);
    }
  });
  box(0x997959, -18.894, 0.41, -9.523, 4.208, 1.255, 12.835);
  rail(b, -20.955, -9.513, 12.823, right, white, 1.071, 1.038, 0.153);
  rail(b, -18.866, -15.884, 4.18, 0, white, 1.071, 1.038, 0.153);
  for (let i = 0; i < 6; i++) {
    const h = 1.038 * (1 - i / 6);
    box(0xb49475, -18.704, h / 2, -2.962 + i * 0.333, 2.145, h, 0.34);
  }
  rail(b, -20.383, -3.182, 1.136, 0, white, 1.071, 1.038, 0.153);
  const rnd = random(4157);
  for (const z of [-7.02, -12.363]) {
    sunshade(s, pt(-18.993, 1.04, z), yaw + right, rnd);
    b.prop('chair', -17.691, 1.04, z + 0.936, -right);
  }
  // The boardwalk and finger piers run along the water at the back.
  const shore = [
    [0.137, -58.932],
    [-6.249, -50.075],
    [-11.648, -41.134],
    [-16.585, -27.841],
    [-20.23, -17.971],
    [-24.26, -8.239],
    [-28.19, 1.803],
  ];
  for (let i = 1; i < shore.length; i++) {
    const [x, z] = shore[i - 1],
      [x1, z1] = shore[i];
    const a = yaw + Math.atan2(x - x1, z - z1);
    const span = Math.hypot(x1 - x, z1 - z);
    pier(s, pt(x, 0, z), a, span + 0.087, 1.34);
    if ([1, 3, 5].includes(i)) {
      const mooring = local(pt(x + (x1 - x) * 0.52, 0, z + (z1 - z) * 0.52), a - right);
      skiff(s, mooring(0, 0, -3.556), a - right);
    }
    box(0x928774, (x + x1) / 2, -0.343, (z + z1) / 2, 2.173, 0.754, span + 0.31, a - yaw);
    for (const t of [0.271, 0.798]) {
      pier(s, pt(x + (x1 - x) * t, 0, z + (z1 - z) * t), a - right, 4.547, 1.037);
    }
  }
  pier(s, pt(-10.32, 0, -26), yaw + right, 6.51, 1.369);
  detail((m) => {
    // Louvered service door and paired lamps facing the slips.
    m.at(pt(-13.51, 0, -17.71), yaw + Math.PI);
    m.box(white, 0, 1.383, 0.056, 2.157, 2.784, 0.139);
    m.box(0x6f8388, 0, 1.322, 0.155, 1.915, 2.653, 0.134);
    for (const k of [-1, 1]) {
      m.box(iron, k * 0.402, 1.858, 0.254, 0.638, 0.871, 0.096);
      m.box(white, k * 1.294, 2.205, 0.134, 0.267, 0.312, 0.263);
      m.box(white, k * 0.403, 1.866, 0.324, 0.676, 0.067, 0.056);
    }
    m.box(white, 0, 1.342, 0.231, 0.082, 2.701, 0.114);
  });
}

// The two balconies frame the view looking east at the crossing.
// Keep the original cottage shells and working doors underneath.
function beachRoad(s, b) {
  const { pt, detail, box, prop } = b;
  const wine = 0x6c3527;
  const corner = landmark(s, v(-41.6, 0.009, 455.4), cornerYaw, 168);
  const frontZ = 4.55; // half the long side of the original footprint
  for (const [y, w, d] of [
    [2.776, 9.884, 1.85],
    [5.542, 4.432, 1.369],
  ]) {
    const top = y + 0.089;
    corner.box(wine, 0, y, frontZ + d / 2, w, 0.177, d);
    rail(corner, 0, frontZ + d - 0.064, w - 0.085, 0, wine, 0.961, top, 0.148);
    for (const k of [-1, 1]) {
      const post = k * (w / 2 - 0.115);
      if (y > 5 || k > 0) rail(corner, post, frontZ + d / 2, d - 0.102, right, wine, 0.963, top, 0.146);
      corner.box(white, post, y - 1.381, frontZ + d - 0.18, 0.147, 2.736, 0.151);
    }
  }
  // The lower deck wraps around the side facing the Casino.
  corner.box(wine, -4.396, 2.776, 0, 1.093, 0.177, 9.1);
  rail(corner, -4.837, 0.832, 10.591, right, wine, 0.961, 2.865, 0.148);
  for (const z of [-4.369, -0.075, 4.277]) corner.box(white, -4.836, 1.358, z, 0.147, 2.717, 0.151);
  corner.detail((m) => {
    m.box(0x983d30, 0, 6.601, frontZ + 0.202, 1.809, 2.049, 0.166);
    for (const k of [-1, 1]) m.box(slate, 0.391 * k, 6.662, frontZ + 0.299, 0.626, 1.662, 0.079);
  });
  const side = landmark(s, v(-57.1, 0.009, 408.2), cedarYaw, 155);
  side.box(0x938374, 0, 0.282, 7.342, 9.538, 0.579, 2.194);
  side.box(0x635547, 0, 3.517, 7.335, 9.932, 0.18, 2.627, axis(0.117));
  for (const k of [-1, 1]) {
    rail(side, 2.927 * k, 8.328, 3.585, 0, white, 0.964, 0.57, 0.145);
    rail(side, 4.699 * k, 7.314, 2.161, right, white, 0.964, 0.57, 0.145);
    for (const u of [1.096, 4.673]) side.box(white, u * k, 1.913, 8.318, 0.172, 2.994, 0.17);
  }
  for (let j = 0; j < 3; j++) {
    const h = (3 - j) * 0.146;
    side.box(0xb6ab98, 0, h / 2, 8.576 + j * 0.296, 2.19, h, 0.305);
  }
  side.detail((m) => {
    // The shed dormer spans the roof above the porch on Beach Road.
    const cedar = 0x634333;
    m.box(cedar, 0, 6.557, 3.696, 7.617, 2.817, 3.918);
    m.box(roof, 0, 8.342, 3.483, 8.048, 0.192, 5.262, axis(0.163));
    m.box(white, 0, 7.872, 5.983, 8.106, 0.177, 0.213);
    for (const k of [-1, 1]) {
      const x = 3.809 * k;
      m.face(cedar, [x, 8.663, 0.762], [x, 7.887, 5.65], [x, 5.211, 5.65], [x, 5.211, 0.762]);
      m.box(white, 2.37 * k, 6.759, 5.718, 1.691, 1.554, 0.148);
      for (const i of [-1, 1]) {
        m.box(slate, 2.37 * k + i * 0.391, 6.753, 5.812, 0.695, 1.359, 0.068);
        m.box(white, 2.37 * k + i * 0.391, 6.759, 5.865, 0.696, 0.052, 0.038);
      }
      m.box(white, 3.767 * k, 6.782, 5.744, 0.133, 2.072, 0.169);
    }
    m.box(white, 0, 3.355, 8.635, 10.057, 0.184, 0.185);
    m.box(white, 0, 3.006, 8.275, 9.641, 0.17, 0.127);
    m.box(0x75523b, -3.517, 8.394, 0.513, 0.826, 2.572, 0.911);
    m.box(0x65412a, -3.517, 9.627, 0.513, 0.97, 0.184, 1.059);
    const rnd = random(41);
    for (const k of [-1, 1])
      for (let j = 0; j < 4; j++) hydrangea(m, (1.742 + j * 0.919) * k, 9.32, rnd, 0.865);
  });

  const verge = landmark(s, pt(35.137, 0.004, 18.755), yaw + 0.114, 117);
  verge.box(0x57672e, 0, 0.317, 0, 6.801, 0.655, 1.261);
  verge.detail((m) => {
    const rnd = random(998);
    for (let j = -3; j <= 3; j++) {
      m.blob(0x557338, j * 0.918, 0.526, 0.128, 0.84, 0.491, 0.656);
      for (let i = 0; i < 6; i++)
        m.blob(
          rnd.pick([0xcb6359, 0xfef1a6, 0xec8f4b]),
          j * 0.918 + rnd.range(-0.44, 0.44),
          rnd.range(0.661, 0.832),
          rnd.range(-0.553, -0.276),
          0.127,
          0.138,
          0.132
        );
    }
  });
  const driveway = pt(50.266, 0, 23.848);
  s.geo.parking.push([driveway.x, driveway.z, yaw - 0.14]);
  for (const [x, z, h] of [
    [32.418, 24.067, 5.468],
    [58.59, 23.94, 6.828],
    [27.571, 40.387, 6.958],
  ]) {
    const tree = landmark(s, pt(x, 0, z), yaw, 158);
    tree.box(null, 0, h * 0.257, 0, h * 0.078, h * 0.586, h * 0.078);
    tree.detail((m) => maple(m, h, 0x546839, random(Math.floor(x * 10)), true));
  }
  // The passage from the boat slips opens onto a bend in Beach Road.
  for (const x of [19.314, 21.411]) prop('barricade', x, 0.038, 8.967 - (x - 19.314) * 0.156, 0.156);
  prop('flag', 29.657, 0.019, 21.487, -0.46);
  const curb = landmark(s, pt(13.246, 0, 21.248), yaw + 0.179, 101);
  curb.box(0xb0a999, 0, 0.11, 0, 7.556, 0.225, 1.664);
  curb.box(0x515f33, 0, 0.482, 0, 7.116, 0.584, 1.334);
  curb.detail((m) => {
    const rnd = random(2854);
    for (let j = -3; j <= 3; j++) {
      const x = j * 1.019;
      m.blob(rnd.pick([0x50642e, 0x607738, 0x455e25]), x, 0.692, -0.102, 0.822, 0.632, 0.766);
      if (j % 2 === 0) hydrangea(m, x, -0.473, rnd, 0.788);
    }
  });
  detail((m) => {
    // Cast iron access cover on the approach, beside the yellow stripe.
    m.tube(0x393d3d, -11.413, 0.036, 17.478, 0.367, 0.011, 20);
    m.tube(0x545552, -11.413, 0.045, 17.478, 0.326, 0.008, 20);
    for (let i = -3; i <= 3; i++)
      m.box(0x373a39, -11.413 + 0.072 * i, 0.051, 17.478, 0.024, 0.006, 0.458 - 0.014 * i * i);
  });
  // West of the side street, a row of angled bays faces the lane to
  // the slips. The two outer bays are hatched for pedestrian access.
  const lane = landmark(s, pt(37.013, 0, -42.42), yaw - 1.975, 143);
  const pitch = 2.831;
  lane.detail((m) => {
    for (let j = 0; j <= 8; j++) m.box(white, (j - 0.5) * pitch, 0.036, 0, 0.094, 0.008, 5.261);
    for (const i of [0, 7]) {
      for (let j = -3; j <= 3; j++)
        m.box(white, i * pitch, 0.038, j * 0.605, 3.046, 0.008, 0.098, axis(0, 0.494));
    }
  });
  for (const j of [3, 4, 6]) {
    const p = lane.pt(j * pitch, 0, 0);
    s.geo.parking.push([p.x, p.z, lane.yaw + (j === 3 ? Math.PI : 0)]);
  }
  for (const j of [3, 6]) {
    const p = pt(-16.64 + (j + 0.5) * 2.829, 0, 36.15);
    s.geo.parking.push([p.x, p.z, yaw + (j === 3 ? Math.PI : 0)]);
  }
  const pole = pt(25.161, 0, 1.161);
  s.fix(v(pole.x, 4.65, pole.z), [0.284, 9.3, 0.284], yaw);
  s.art('utility', pole, yaw - right);
  const far = s.decor.find((d) => d.kind === 'utility' && d.p.distanceTo(pt(59.72, 0, 18.44)) < 0.72);
  for (const to of [pt(17.984, 0, 8.581), far?.p]) {
    if (!to) continue;
    const a = Math.atan2(pole.x - to.x, pole.z - to.z);
    s.art('lines', pole, a, { len: to.distanceTo(pole), dy: to.y - pole.y });
  }
  box(0x898471, 31.84, 0.113, 5.496, 8.847, 0.231, 2.519, 0.063);
  box(0x604c37, 31.84, 0.195, 5.496, 8.472, 0.169, 2.201, 0.063);
  box(null, 31.84, 0.496, 5.496, 7.946, 0.676, 1.824, 0.063);
  detail((m) => {
    const rnd = random(404);
    for (let j = -3; j <= 3; j++) {
      const x = 31.85 + j * 1.094,
        z = 5.487 - 0.069 * j;
      hydrangea(m, x, z, rnd, 0.856);
      m.blob(0x546d36, x + 0.239, 0.709, z - 0.4, 0.822, 0.66, 0.629);
    }
    // The short white rectangles and opposing triangles in Beach Road.
    for (const k of [-1, 1]) {
      m.at(pt(k < 0 ? 30.209 : 33.01, 0, k < 0 ? 14.65 : 10.415), yaw + (k < 0 ? 0.151 : 0.039));
      for (let j = 0; j < 7; j++) m.box(white, -k * (1.738 + j * 3.1), 0.039, 0, 0.234, 0.007, 1.84);
      m.box(white, 0, 0.039, 0, 0.218, 0.009, 1.918);
      for (const end of [-1, 1])
        m.box(white, 0.811 * k, 0.039, 0.439 * end, 1.994, 0.008, 0.212, axis(0, 0.494 * end * k));
    }
  });
}

function forecourt(s, b) {
  const { box, detail, pt, prop } = b;
  // Planting islands and painted parking along the two ends.
  box(null, -14.566, 1.017, 0.396, 0.103, 2.048, 0.102);
  detail((m) => {
    m.tube(iron, -14.566, 1.008, 0.396, 0.045, 2.039, 7);
    m.box(white, -14.566, 1.803, 0.423, 0.429, 0.658, 0.068);
    m.box(blue, -14.566, 1.803, 0.47, 0.375, 0.589, 0.05);
    m.ring(white, -14.612, 1.748, 0.501, 0.091, 0.013, axis(), 14);
    m.blob(white, -14.611, 1.988, 0.511, 0.039, 0.039, 0.014);
    m.box(white, -14.611, 1.877, 0.509, 0.028, 0.139, 0.016);
    m.box(white, -14.547, 1.816, 0.512, 0.159, 0.019, 0.016);
    m.box(white, -14.451, 1.762, 0.514, 0.023, 0.138, 0.017, axis(0, 0, 0.329));
    for (let i = 0; i < 8; i++)
      m.box(white, -16.376, 0.032, 1.192 + i * 0.698, 2.277, 0.009, 0.081, axis(0, -0.384));
    for (let i = 0; i <= 8; i++) m.box(white, -16.64 + 2.829 * i, 0.034, 36.15, 0.123, 0.011, 5.897);
    for (let i = 0; i <= 7; i++) m.box(white, -9.19 + 2.843 * i, 0.033, -40.675, 0.122, 0.011, 5.697);
    for (let i = 0; i <= 6; i++)
      m.box(white, -17.12 + 2.874 * i, 0.034, 27.571 - 0.331 * i, 0.123, 0.011, 5.894, axis(0, -0.115));
    for (let i = 0; i <= 4; i++) m.box(white, 14.437, 0.034, 26.824 + 2.873 * i, 5.852, 0.011, 0.125);
  });
  for (const [x, z, u] of [
    [-10.01, 26.87, Math.PI - 0.115],
    [14.49, 31.055, right],
    [-2.081, -40.65, Math.PI],
  ]) {
    const q = pt(x, 0, z);
    s.geo.parking.push([q.x, q.z, yaw + u]);
  }
  // The overhead line follows the curb between the two planted islands.
  const p0 = pt(-23.769, 0, 9.763),
    p1 = pt(17.984, 0, 8.581);
  const along = yaw - Math.PI / 2 + 0.0282;
  for (const p of [p0, p1]) {
    s.fix(v(p.x, 4.65, p.z), [0.29, 9.3, 0.29], along);
    s.art('utility', p, along);
  }
  s.art('lines', p0, along, { len: p0.distanceTo(p1), dy: 0 });
  const rnd = random(689);
  for (const k of [-1, 1]) {
    const center = k < 0 ? -25.897 : 15.512,
      depth = k < 0 ? 7.225 : 8.492;
    box(0xaaa596, center, 0.108, depth, 4.95, 0.224, 1.94);
    box(0x57483a, center, 0.218, depth, 4.62, 0.101, 1.623);
    for (let i = 0; i < 5; i++) {
      const x = center + (i - 2) * 0.897,
        z = depth;
      box(null, x, 0.435, z, 0.69, 0.53, 0.86);
      detail((m) => hydrangea(m, x, z, random(812 + i + 6 * k), k < 0 ? 1.234 : 0.854));
    }
  }
  detail((m) => {
    const rnd = random(3251);
    for (const k of [-1, 1])
      for (let i = 0; i < 4; i++) {
        m.box(white, k * (10.296 + i * 2.823), 0.043, 3.539, 0.104, 0.006, 5.738);
      }
    for (const x of [-23.459, -24.684, -25.989, -27.236]) {
      hydrangea(m, x, 2.011, rnd, 1.364);
      hydrangea(m, x, 3.182, rnd, 0.874);
    }
    m.box(white, -12.274, 0.045, 3.479, 2.189, 0.013, 2.104);
    m.box(0x2b6b9f, -12.274, 0.056, 3.479, 2.043, 0.013, 1.94);
    m.ring(white, -12.394, 0.069, 3.634, 0.414, 0.047, axis(right), 20);
    m.tube(white, -12.452, 0.069, 2.858, 0.144, 0.012, 12);
    m.box(white, -12.418, 0.069, 3.203, 0.108, 0.016, 0.493);
    m.box(white, -12.127, 0.069, 3.405, 0.666, 0.017, 0.087);
    m.box(white, -11.75, 0.069, 3.694, 0.101, 0.017, 0.655, axis(0, 0.351));
    m.box(white, -11.55, 0.069, 3.987, 0.269, 0.017, 0.083);
  });
  // Outside the Spa the bikes face in different directions along the racks.
  const colors = [0x2a86bc, 0xbb3424, 0xd7943b, 0x2a3839, 0x28a48f];
  for (const k of [-1, 1]) {
    box(null, k * 6.071, 0.381, 3.614, 6.25, 0.691, 0.201);
    detail((m) => {
      for (const h of [0.09, 0.722]) m.box(iron, k * 6.071, h, 3.614, 6.246, 0.056, 0.067);
      for (let i = -6; i <= 6; i++) m.tube(iron, k * 6.071 + i * 0.515, 0.385, 3.614, 0.026, 0.655, 5);
    });
    for (let i = 0; i < 5; i++) {
      const x = k * (3.689 + i * 1.194);
      const a = rnd.range(-0.376, 0.366) + (i % 3 ? 0 : Math.PI);
      prop('bicycle', x, 0.04, i === 2 ? 2.566 : 4.655, a, { color: colors[k > 0 ? 4 - i : i] });
    }
    for (let i = 0; i <= 3; i++) {
      prop('bollard', k * (2.853 + i * 2.736), 0.04, 6.279);
    }
  }
  // Target remains outside, with a wide, clear approach from Beach Road.
  s.stops.cash = pt(-12.157, 0.069, 6.796);
  const p = pt(15.61, 0, 3.498);
  s.geo.parking.push([p.x, p.z, yaw]);
  for (const x of [-3.518, 11.417]) {
    const q = s.net.nearest(pt(x, 0, 16.339), true);
    q.blue = true;
    q.side = Math.sign(Math.sin(q.edge.yaw - yaw));
    q.apron = x < 0 ? 6.723 : 6.332;
    s.crossings.push(q);
    if (x < 0) s.prop('crossing', local(v(q.x, 0, q.z), q.edge.yaw)(0, 0.023, 2.463), q.edge.yaw);
  }
  return pt(0.15, 0.07, 4.431);
}

// Cedar siding across the service lane, and the white gable with
// dark red shutters directly across Beach Road.
export const beachColors = new Map([
  ['-73.1,408', { color: 0xc7c5b5, accent: 0x707676, roof: 0x4b4a45 }],
  [
    '-57.1,408.2',
    {
      color: 0x604133,
      accent: 0xefe7d4,
      roof: 0x43413f,
      yaw: cedarYaw,
      w: 9.6,
      d: 12.5,
      across: true,
      h: 5.227,
      pitch: 3.773,
      shedDormer: true,
      porch: false,
      veranda: false,
      flower: false,
    },
  ],
  [
    '-41.6,455.4',
    {
      color: 0xf5efe1,
      accent: 0x8b352a,
      roof: 0x453b33,
      yaw: cornerYaw,
      w: 7.7,
      d: 9.1,
      across: false,
      porch: false,
      veranda: false,
      flower: false,
    },
  ],
  ['-26.1,448.4', { color: 0xd0d6d6, accent: 0x415166, roof: 0x4f535a }],
]);

export function casino(s) {
  const b = landmark(s, front, yaw, 243);
  for (const k of [-1, 1]) endWall(b, k);
  porch(b);
  waterside(s, b);
  beachRoad(s, b);
  s.buildings++;
  (s.townOutlines ??= []).push(casinoOutline);
  s.casino = b;
  return forecourt(s, b);
}
