import { v, local, random } from './math.js';
import { site, elevation } from './elevation.js';
import { axis, shade } from './model.js';
import { landmark, rail } from './landmarks.js';
import { launch } from './launch.js';
import { pier, mooredSailboat } from './shore.js';
import { hydrangea, maple } from './plants.js';

const stone = 0x978d80,
  oak = 0x928069,
  white = 0xf9f7ee,
  iron = 0x354143,
  black = 0x262f35,
  rope = 0xcab695,
  right = Math.PI / 2;

export function garden(s, x, z, h) {
  (s.treeCrowns ??= []).push([x, z, h]);
  const b = landmark(s, site(x, 0.022, z), 0, 184);
  b.box(null, 0, h * 0.257, 0, h * 0.078, h * 0.594, h * 0.078);
  b.detail((m) => {
    const rnd = random(Math.round(x * 7 - z));
    maple(m, h, rnd.pick([0x7c9943, 0x698544, 0x547338]), rnd, true);
  });
}
export function planter(s, x, z, l, yaw, bloom = false) {
  const b = landmark(s, site(x, 0.018, z), yaw, 109);
  b.box(0x968a79, 0, 0.119, 0, l, 0.364, 1.159);
  b.box(0x4f6835, 0, 0.482, 0, l - 0.281, 0.512, 0.967);
  b.detail((m) => {
    const rnd = random(Math.round(13 * x - z));
    m.box(0x58472d, 0, 0.299, 0, l - 0.156, 0.064, 1.044);
    const n = Math.floor(l / 1.018);
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5) / n - 0.5) * (l - 0.392);
      if (bloom) hydrangea(m, u, 0, rnd, 0.875);
      else m.blob(rnd.pick([0x486229, 0x536634, 0x65803f]), u, 0.663, 0, 0.728, 0.342, 0.638);
    }
  });
}

// The small park on the Stonington side separates the bridge from Holmes
// Street. The ship's anchor leans out of the low stone planting bed.
function flagPark(s) {
  const b = landmark(s, site(3447.7, 0, -4307.846), -0.025, 183);
  b.box(0xa6947c, 0, -0.071, 0, 15.916, 0.351, 16.227);
  b.box(stone, 0, 0.201, 0, 5.214, 0.459, 3.479);
  b.box(0x685445, 0, 0.414, 0, 4.911, 0.187, 3.152);
  b.box(null, 0, 1.561, -0.087, 3.691, 2.389, 0.51);
  b.detail((m) => {
    const rnd = random(51619);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        x = 2.363 * Math.cos(a),
        z = 1.324 * Math.sin(a);
      hydrangea(m, x, z, rnd, 0.866, i % 3 === 1);
    }
    // The stock, shank, ring and both flukes are separate pieces.
    m.tube(0x493a31, 0, 1.061, -0.238, 0.164, 1.387);
    m.rod(black, [-1.862, 0.726, 0.223], [1.267, 2.796, -0.347], 0.157, 9);
    m.rod(0x655147, [2.482, 1.037, -0.611], [0.161, 4.512, -0.184], 0.26, 8);
    m.rod(black, [1.559, 3.116, -0.628], [0.956, 2.421, -0.169], 0.203, 7);
    m.ring(black, 1.463, 2.954, -0.458, 0.35, 0.083, axis(0, 0.347), 16);
    for (const k of [-1, 1]) {
      const tip = [-1.388 - 0.884 * k, 1.204 + 1.13 * k, 0.264 + k * 0.382];
      m.rod(black, [-1.861, 0.719, 0.217], tip, 0.13, 8);
      m.tube(black, ...tip, 0.287, 0.615, 4, axis(0.34, -0.07, -0.728), 0.029);
    }
  });
  const pole = site(3449.23, 0.148, -4300.034);
  const scale = 3.138;
  s.prop('flag', pole.clone().add(v(0, 0.747, 0)), -1.022, {
    dim: [0.111 * scale, 5.81 * scale, 0.111 * scale],
    flagScale: scale,
    limit: 29400,
    mass: 493,
    name: 'Mystic flagpole',
  });
  const foot = landmark(s, pole, 0, 129);
  foot.box(white, 0, 0.366, 0, 1.048, 0.744, 1.061);
  foot.detail((m) => {
    m.tube(white, 0, 1.071, 0, 0.44, 0.779, 10, undefined, 0.534);
    for (const k of [-1, 1])
      m.box(black, k * 0.219, 0.534, 0.537, 0.263, 0.174, 0.063, axis(0, 0, -k * 0.667));
  });
  for (const [x, z, w, a, bloom] of [
    [3424, -4303.81, 11.766, -0.118, false],
    [3435.2, -4302.633, 7.903, -0.109, true],
    [3445, -4301.869, 6.297, -0.042, false],
    [3453, -4309.367, 10.821, 1.215, true],
    [3450.377, -4315.344, 5.63, -0.174, false],
    [3437.32, -4311.786, 10.518, 1.423, false],
  ])
    planter(s, x, z, w, a, bloom);
  for (const q of [
    [3422.3, -4305.18, 8.37],
    [3435.7, -4305.68, 10.3],
    [3450.79, -4313.17, 8.77],
    [3442.61, -4325.63, 5.8],
    [3426, -4274, 6.82],
    [3471.14, -4301.51, 6.62],
  ])
    garden(s, ...q);
  const p = landmark(s, site(3438.913, 0, -4305.866), -1.174, 131);
  p.box(white, 0, 2.119, 0, 0.181, 4.423, 0.172);
  p.box(white, 1.151, 3.931, 0, 2.411, 0.166, 0.147);
  p.box(0x542f20, 1.373, 2.641, 0, 1.582, 1.969, 0.202);
  p.detail((m) => {
    m.blob(white, 0, 4.429, 0, 0.146);
    m.rod(white, [0, 3.31, 0], [0.91, 3.936, 0], 0.059, 5);
    m.tube(0xa37b45, 1.378, 1.552, 0, 0.649, 0.462, 4, axis(0, 0.792), 1.53);
    for (const x of [0.812, 1.912]) m.box(black, x, 3.711, 0, 0.038, 0.401, 0.038);
  });
  p.sign('S&P', 1.361, 2.641, 0.11, 1.517, 1.851, {
    both: 0.22,
    small: 'OYSTER CO.',
    color: '#f5f0e7',
    bg: '#102536',
    trim: '#eed8a3',
  });
}

// S&P Oyster's dining terrace follows the diagonal river wall. Benches,
// chairs, glasses and tables all use the same physics as the Point.
function oyster(s) {
  const b = landmark(s, site(3421, 0, -4313.6), -0.477, 199);
  b.box(0xa49379, 0, -0.083, -0.213, 18.933, 0.469, 13.147);
  rail(b, -9.337, -0.201, 13.154, right, iron, 1.169, 0.154);
  rail(b, 9.417, 1.599, 9.428, right, iron, 1.169, 0.154);
  rail(b, 0, 6.237, 18.81, 0, iron, 1.169, 0.154);
  b.detail((m) => {
    for (let j = -8; j <= 8; j++) m.box(0x846f59, j * 1.094, 0.157, -0.214, 0.027, 0.008, 13.042);
    const rng = random(173);
    for (let i = -9; i <= 9; i++) {
      const u = i * 0.974;
      for (const [x, z] of [
        [u, 5.905],
        [-8.973, 0.111 + u * 0.642],
      ]) {
        m.box(0x867862, x, 0.426, z, 0.994, 0.477, 0.832);
        m.blob(0x44612e, x, 0.81, z, 0.739, 0.421, 0.669);
        for (let j = 0; j < 6; j++)
          m.blob(
            rng.pick([0xe44037, 0xf5c254, 0xcf658e, 0xfbebce]),
            x + rng.range(-0.437, 0.431),
            rng.range(1.067, 1.361),
            z + rng.range(-0.367, 0.37),
            0.177,
            0.132,
            0.161
          );
      }
    }
    for (const x of [-9.384, -4.693, 0, 4.692, 9.393]) {
      m.tube(iron, x, 1.807, 6.217, 0.049, 3.341, 6);
      m.blob(0xffe6ac, x, 3.558, 6.218, 0.137, 0.169, 0.138);
      if (x < 9) {
        const line = (i) => [x + i * 0.5865, 3.488 - 0.432 * Math.sin((Math.PI * i) / 8), 6.216];
        for (let j = 0; j < 8; j++) {
          m.rod(black, line(j), line(j + 1), 0.019, 4);
          if (j % 2) m.blob(0xffe5a1, ...line(j), 0.065, 0.102, 0.065);
        }
      }
    }
  });
  for (let i = -1; i <= 1; i++)
    for (const k of [-1, 1]) {
      const x = -0.516 + i * 5.327,
        z = 0.349 + k * 2.934;
      b.prop('patio', x, 0.157, z);
      for (const j of [-1, 1])
        b.prop('chair', x + j * 1.011, 0.157, z, -j * right, { color: 0x435059 });
      if (i === 0 && k === -1) continue;
      const pole = z + k * 0.996;
      b.box(null, x, 2.612, pole, 3.152, 0.327, 3.152);
      b.box(null, x, 1.567, pole, 0.073, 2.691, 0.073);
      b.detail((m) => {
        const z = pole;
        m.tube(0x504333, x, 1.59, z, 0.042, 2.833, 7);
        m.tube(iron, x, 0.214, z, 0.217, 0.121, 10);
        for (let t = 0; t < 8; t++) {
          const point = (a, y) => [
            x + 1.952 * Math.cos((a * Math.PI) / 4),
            y,
            z + 1.952 * Math.sin((a * Math.PI) / 4),
          ];
          const cloth = t % 2 === 0 ? 0x29282b : 0x343336;
          m.face(cloth, point(t, 2.575), [x, 3.103, z], point(t + 1, 2.575));
          m.face(cloth, point(t, 2.576), point(t + 1, 2.576), point(t + 1, 2.414), point(t, 2.414));
        }
        m.blob(0xbaa16a, x, 3.138, z, 0.077);
      });
    }
}

export function riverside(s) {
  oyster(s);
  const berth = local(v(3423.55, 0, -4320.55), -0.475);
  launch(s, berth(-14.004, 0, -17.048), Math.PI - 0.475, true);
  launch(s, berth(-14.187, 0, 8.356), -0.475, false);
  flagPark(s);
  docks(s);
}

// Keep the timber walk just above the terrain. Follow the grade at each
// change in direction so wheels and feet meet the same planks we draw.
function quay(s, points, k, width = 3.514) {
  for (let j = 1; j < points.length; j++) {
    const [x, z, open = false] = points[j - 1];
    const [u, w] = points[j],
      dx = u - x,
      dz = w - z;
    const angle = Math.atan2(-dz, dx),
      len = Math.hypot(dx, dz);
    const left = site(x, 0.135, z);
    const b = landmark(s, left, angle, 215);
    const edge = k * (width / 2 - 0.138);
    const n = Math.ceil(len / 8);
    const rise = (x) => {
      const p = b.pt(x, 0, 0);
      return elevation(p.x, p.z) - left.y + 0.135;
    };
    for (let i = 0; i < n; i++) {
      const lo = (len * i) / n,
        hi = (len * (i + 1)) / n;
      const low = rise(lo),
        high = rise(hi);
      const ax = axis(0, 0, Math.atan2(high - low, hi - lo));
      b.box(
        0x746657,
        (lo + hi) / 2,
        (low + high) / 2 - 0.124,
        0,
        Math.hypot(hi - lo, high - low) + 0.153,
        0.246,
        width,
        ax,
        'wood'
      );
      b.box(
        0x68594e,
        (lo + hi) / 2,
        (low + high) / 2 - 1.354,
        edge * 0.847,
        hi - lo + 0.132,
        2.471,
        0.411,
        ax
      );
      if (!open) b.box(null, (lo + hi) / 2, (low + high) / 2 + 0.452, edge, hi - lo, 0.883, 0.129, ax);
    }
    const count = Math.ceil(len / 4.136);
    for (let i = 0; i <= count; i++) {
      const t = (len * i) / count;
      if (open && i && i < count) continue;
      b.box(null, t, rise(t) - 0.462, edge, 0.266, 3.134, 0.266);
    }
    b.detail((m) => {
      const rnd = random(Math.floor(x * 3 - z * 9));
      const planks = Math.ceil(len / 0.271);
      for (let i = 0; i < planks; i++) {
        const a = (i * len) / planks - 0.008,
          c = ((i + 1) * len) / planks - 0.015;
        const y = rise(a) + 0.009,
          y1 = rise(c) + 0.009;
        const half = width * 0.503;
        m.face(
          shade(oak, rnd.range(0.941, 1.266)),
          [a, y, half],
          [c, y1, half],
          [c, y1, -half],
          [a, y, -half]
        );
      }
      for (let i = 0; i <= count; i++) {
        const t = (len * i) / count,
          y = rise(t);
        if (open && i && i < count) continue;
        m.tube(0x604f40, t, y - 0.617, edge, 0.17, 3.469, 8);
        m.tube(0xb7b29f, t, y + 1.158, edge, 0.19, 0.09, 8);
        if (!i || open) continue;
        const t0 = t - len / count;
        const y0 = rise(t0);
        const post = (f) => [
          t0 + (t - t0) * f,
          y0 + (y - y0) * f + 0.89 - 0.226 * Math.sin(f * Math.PI),
          edge,
        ];
        for (let l = 0; l < 4; l++) m.rod(rope, post(l * 0.25), post((l + 1) * 0.25), 0.041, 5);
      }
    });
    if (len > 15 && !open) {
      b.prop('bench', len * 0.659, rise(len * 0.659), -edge * 0.687, k < 0 ? Math.PI : 0);
      s.art(
        'life',
        b.pt(len / count, 0.698 + rise(len / count), edge - 0.17 * k),
        angle + (k === 1 ? Math.PI : 0)
      );
    }
  }
}

// A sloping gangway connects each raised public walk to lower floats.
function gangway(s, x, z, yaw, len, reach = 6.414) {
  const b = landmark(s, site(x, 0.13, z), yaw, 164);
  (s.gangways ??= []).push({ p: b.p, yaw, len, reach });
  const h = b.p.y - 0.106;
  // Meet the sloping board with a level, walkable landing. A raised
  // pitch at the first plank is enough to catch the player's foot.
  b.box(oak, 0, -0.109, 0.676, 2.543, 0.214, 1.363, 0, 'wood');
  const tilt = axis(-Math.atan2(h, reach));
  b.box(oak, 0, -h / 2 - 0.107, -reach / 2, 2.452, 0.211, Math.hypot(h, reach) + 0.051, tilt, 'wood');
  for (const k of [-1, 1])
    b.box(null, k * 1.193, -h / 2 + 0.507, -reach / 2, 0.083, 0.977, Math.hypot(h, reach), tilt);
  b.detail((m) => {
    for (const k of [-1, 1]) {
      for (let j = 0; j <= 4; j++) {
        m.tube(iron, k * 1.193, 0.486 - (h * j) / 4, (-reach * j) / 4, 0.049, 1.019, 7);
      }
      for (const y of [0.455, 0.991]) m.rod(iron, [k * 1.193, y, 0], [k * 1.193, y - h, -reach], 0.034);
    }
    for (let j = 0; j < 23; j++)
      m.box(0xb6a588, 0, 0.013 - (h * j) / 23, (-reach * j) / 23, 2.353, 0.027, 0.049, tilt);
  });
  const p = b.pt(0, -b.p.y, -reach + 0.061);
  pier(s, p, yaw, len, 2.37);
  return local(p, yaw);
}

function docks(s) {
  const rng = random(9812077);
  // The wharf at the red brick block and the opposite river walk.
  quay(
    s,
    [
      [3340.8, -4296.17],
      [3337.61, -4281.81, true],
      [3336.19, -4276.87],
      [3311.9, -4239.31],
      [3290.94, -4205.83],
      [3285.33, -4193.94],
    ],
    -1,
    3.026
  );
  quay(
    s,
    [
      [3395, -4289.44],
      [3390.54, -4271.76, true],
      [3388.94, -4266.02],
      [3386.77, -4258.39],
      [3379.57, -4244.1],
      [3360.1, -4210.28],
      [3349.21, -4191.54],
      [3337.53, -4170.68],
    ],
    1,
    4.34
  );
  quay(
    s,
    [
      [3409.81, -4304.68],
      [3405.819, -4308.697],
      [3422.861, -4341.957],
      [3439.12, -4372.561],
      [3450.483, -4392.95],
    ],
    -1,
    2.427
  );
  quay(
    s,
    [
      [3295.2, -4377.55],
      [3310.4, -4374.31],
      [3306.13, -4345.12],
    ],
    -1,
    2.827
  );
  const dock = gangway(s, 3338.151, -4279.211, -1.294, 11.78);
  mooredSailboat(s, dock(-3.333, 0, -6.102), -1.248, rng);
  mooredSailboat(s, dock(3.365, 0, -6.132), -1.287, rng);
  const east = gangway(s, 3387.731, -4269.31, 1.862, 10.123);
  mooredSailboat(s, east(-3.074, 0, -5.72), 1.88, rng);
  mooredSailboat(s, east(3.097, 0, -5.41), 1.846, rng);
  // The boats off Gravel Street are parallel to one another and clear
  // of the span. Long fingers also run up the east bank of the river.
  gangway(s, 3327.15, -4340.887, -0.173, 10.36, 5.75);
  for (const [x, z, yaw, width] of [
    [3310, -4360, -1.42, 16.2],
    [3329.6, -4410.42, -1.51, 16.8],
    [3331.9, -4440.8, -1.46, 17.29],
    [3331, -4472.64, -1.47, 14.6],
    [3330.2, -4505.5, -1.44, 16.3],
    [3173, -4018.1, -1.934, 16.4],
    [3168.4, -4005.81, -1.931, 15.2],
    [3162.7, -3994.51, -1.875, 18.34],
    [3247.8, -4180.4, -1.164, 14.831],
    [3248.03, -4174, -1.17, 11.25],
  ]) {
    const start = v(x, 0, z);
    pier(s, start, yaw, width, 1.341);
    const pt = local(start, yaw);
    mooredSailboat(s, pt(2.689, 0, -width + 3.749), yaw + 0.029, rng);
  }
  const pt = gangway(s, 3502.91, -4434.787, 0.621, 21.91, 4.78);
  {
    const p = pt(0, 0, -21.062),
      yaw = -0.535;
    const row = local(p, yaw);
    pier(s, p, yaw, 63.57, 2.091);
    for (const k of [-1, 1])
      for (let i = 0; i < 5; i++) {
        mooredSailboat(s, row(k * 3.201, 0, -10.259 - i * 11.307), yaw, rng);
      }
  }
  const rock = landmark(s, site(3374.3, 0, -4208.2), -0.524, 212);
  rock.box(0xbcb3a2, 0, -0.04, 0, 8.645, 0.262, 10.573);
  rock.box(0x8a5c41, 0, 0.311, 0, 7.216, 0.518, 8.639);
  rock.detail((m) => {
    for (const k of [-1, 1])
      for (let j = -1; j <= 1; j++) m.box(white, k * 3.414, 1.986, j * 3.963, 0.273, 2.816, 0.276);
    m.box(white, 0, 3.423, 0, 7.654, 0.293, 8.929);
    for (const k of [-1, 1])
      m.box(0x47535b, k * 1.99, 4.061, 0, 4.196, 0.207, 9.144, axis(0, 0, -k * 0.311));
  });
  rock.box(null, 0, 3.428, 0, 7.509, 0.286, 8.953);
  for (const k of [-1, 1])
    for (let j = -1; j <= 1; j++) rock.box(null, k * 3.414, 1.986, j * 3.963, 0.273, 2.816, 0.276);
  for (const q of [
    [3382, -4233.7, 8.41],
    [3382.4, -4221.52, 7.19],
    [3366.9, -4193.29, 9.52],
    [3357.3, -4184.3, 7.63],
    [3387.4, -4239.8, 9.76],
    [3321.64, -4339.12, 7.07],
    [3309, -4394.3, 8.447],
    [3448.3, -4388.12, 8.33],
    [3412.3, -4268.08, 6.8],
  ])
    garden(s, ...q);
}
