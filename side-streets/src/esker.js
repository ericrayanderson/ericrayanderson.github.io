import R from '@dimforge/rapier3d-compat';
import { v, random } from './math.js';
import { site } from './elevation.js';
import { seasideGrass, hydrangea } from './plants.js';
import { axis } from './model.js';
import { landmark, rail, gable, roadsideSign, grade } from './landmarks.js';
import { mooredSailboat, sunshade } from './shore.js';

const white = 0xfffae8,
  pine = 0xc69260,
  black = 0x252d34,
  blue = 0x20445a,
  cedar = 0x879ca1,
  roof = 0x48515a,
  green = 0x417673,
  right = Math.PI / 2;

function tableForFour(place, x, z, patio) {
  place.prop(patio ? 'patio' : 'table', x, 0, z);
  const color = patio ? 0x975935 : 0x2e6065;
  for (const k of [-1, 1]) {
    if (patio) place.prop('chair', x + 1.044 * k, 0, z, -right * k, { color });
    place.prop(
      'chair',
      x - (patio ? 0 : 0.385),
      0,
      z + (patio ? 1.05 : 0.84) * k,
      k === 1 ? Math.PI : 0,
      { color }
    );
    if (!patio) place.prop('chair', x + 0.385, 0, z + 0.859 * k, k === 1 ? Math.PI : 0, { color });
  }
}

// The restaurant stands on the water side of the road. Local -X looks out
// across Palmer Cove, +X faces the parking area, +Z faces the road.
function fisherman(s) {
  const f = landmark(s, v(688.9, 1.27, -580.2), 0.4515);
  const { box, prop, door, detail, sign } = f;
  box(0x8a8377, -0.43, -0.79, 0, 32, 1.534, 18.83);
  box(0xc79568, 3, -0.051, 0, 24.9, 0.102, 18.8);
  box(0xc3aa8e, -12.92, -0.056, 0, 7.04, 0.112, 18.82);
  box(white, 3, 3.93, 0, 25, 0.24, 18.77);

  // Windward windows, rear wall and roadside facade. The glass has its
  // own breakable physics body, separate from the lintels and sills.
  for (const side of [-1, 1]) {
    const z = 9.24 * side;
    box(cedar, 3, 3.32, z, 24.92, 1.02, 0.246);
    box(white, 3, 2.81, z, 24.98, 0.14, 0.322);
    for (let i = 0; i <= 8; i++) box(white, -9.31 + i * 3.08, 1.4, z, 0.218, 2.8, 0.296);
    for (let i = 0; i < 8; i++) {
      const x = -7.77 + 3.08 * i;
      if (i === 4 && side === 1) {
        for (const k of [-1, 1]) box(blue, x + k * 1.143, 1.4, z, 0.572, 2.8, 0.244);
        box(blue, x, 2.681, z, 1.716, 0.238, 0.244);
        door(x, z, 1.621, 0, 0x9a4a33);
        continue;
      }
      if (side === -1 && i > 2) box(cedar, x, 1.403, z, 2.91, 2.81, 0.251);
      else {
        box(cedar, x, 0.345, z, 2.923, 0.69, 0.257);
        box(white, x, 0.741, z, 2.93, 0.101, 0.34);
        prop('glass', x, 0.8, z, 0, { dim: [2.86, 1.92, 0.048] });
      }
    }
  }
  for (const x of [-9.31, 15.33]) {
    box(cedar, x, 3.327, 0, 0.247, 1.05, 18.54);
    box(white, x, 2.81, 0, 0.328, 0.134, 18.55);
    for (let i = -3; i <= 3; i++) {
      const z = i * 2.63;
      if (i === 0) {
        for (const k of [-1, 1]) box(blue, x, 1.4, k * 1.073, 0.252, 2.8, 0.4);
        box(blue, x, 2.68, 0, 0.252, 0.236, 1.792);
        // Both swing away from the path from the lot through to the terrace.
        door(x, 0, 1.659, right, x > 0 ? 0x9a4a33 : green);
      } else {
        box(cedar, x, 0.35, z, 0.25, 0.7, 2.63);
        box(white, x, 0.744, z, 0.337, 0.102, 2.63);
        prop('glass', x, 0.8, z, right, { dim: [2.45, 1.92, 0.048] });
      }
      if (i < 3) box(white, x, 1.41, z + 1.315, 0.282, 2.82, 0.173);
    }
  }
  // A shallow ramp from the lot, plus a separate street-side entrance.
  box(0xccc0a9, 16.115, -0.163, 0, 1.4, 0.326, 3.53);
  box(0xd0c4af, 18.36, -0.181, 0, 3.1, 0.14, 3.54, axis(0, 0, -0.072));
  for (let i = 0; i < 3; i++) box(0xb8ab98, 4.55, -0.3 - 0.146 * i, 9.88 + i * 0.71, 3.94, 0.6, 0.74);

  rail(f, -16.33, 0, 18.7, right, black);
  for (const k of [-1, 1]) rail(f, -12.853, 9.31 * k, 6.98, 0, black);
  for (const z of [-6.57, -2.21, 2.21, 6.57]) {
    tableForFour(f, -13.38, z, true);
    tableForFour(f, -5.75, z, false);
    if (z > 0) tableForFour(f, 0.39, z, false);
  }
  tableForFour(f, 10.78, 5.64, false);
  for (const z of [-7.8, -4.3, 4.3, 7.8]) prop('pot', -15.79, 0, z);
  for (const k of [-1, 1]) prop('pot', 16, 0, k * 1.34);
  prop('soda', -13.23, 0.765, 2.02);
  prop('soda', 0.19, 0.84, 2.44);
  prop('cooler', -9.98, 0, 7.73, -0.19);
  // Service counter, high stools and shelves.
  box(0x594032, 6, 0.543, -3.56, 14, 1.086, 1.18);
  box(0x996346, 6, 1.141, -3.56, 14.36, 0.112, 1.34);
  box(0x69432c, 6, 0.54, -8.41, 15, 1.081, 1.34);
  for (let j = 0; j <= 6; j++) prop('stool', 0.47 + j * 1.8, 0, -2.15);
  for (let j = 0; j < 4; j++) prop('soda', 0.76 + j * 2.782, 1.2, -3.31);
  prop('bin', 13.8, 0, -6.87);
  sign('THE FISHERMAN', 3, 3.378, 9.443, 10.28, 0.826, { bg: '#14384a', trim: '#eddbaf' });
  sign('THE FISHERMAN', 15.509, 4.796, 0, 9.18, 1.51, {
    bg: '#14384a',
    trim: '#eacb8b',
    small: 'R E S T A U R A N T    •    B A R',
    a: right,
  });
  sign('FRESH CATCH', 6, 2.28, -8.88, 4.65, 1.83, {
    small: 'OYSTERS   •   LOBSTER   •   CLAMS',
    bg: '#254b48',
    trim: '#ebd9b3',
  });
  detail((m) => {
    gable(m, 3, 4.03, 0, 25, 18.98, 3.325, cedar, roof);
    for (const k of [-1, 1]) {
      m.box(blue, 3, 3.864, k * 9.389, 25, 0.216, 0.258);
      for (let j = 0; j < 8; j++) {
        const x = -7.77 + j * 3.08;
        if (k === 1 && j === 4) continue;
        for (let a = 0; a < 3; a++)
          m.box(0x708b92, x, 0.075 + a * 0.205, k * 9.376, 2.84, 0.032, 0.048);
      }
      for (let j = 0; j < 4; j++) {
        const x = -8.1 + j * 7.36;
        m.box(black, x, 2.86, k * 9.63, 0.124, 0.052, 0.53);
        m.tube(black, x, 2.83, k * 9.843, 0.216, 0.137, 10, undefined, 0.47);
        m.blob(0xffcd76, x, 2.75, k * 9.843, 0.147, 0.108, 0.147);
      }
      for (let j = 0; j < 3; j++)
        m.box(white, 15.515, 6.056 + j * 0.226, 0, 0.164, 0.125, 2.52 - 0.49 * j);
      for (let j = 0; j < 2; j++)
        m.box(pine, 6 + k * 5.013, 1.683 + j * 0.785, -8.665, 4.98, 0.095, 0.758);
    }
    // An open, striped entry canopy on wood brackets.
    for (let j = -7; j <= 7; j++) {
      m.box(j % 2 ? blue : white, 16.473, 3.071, j * 0.373, 2.57, 0.078, 0.376, axis(0, 0, -0.228));
      m.box(j % 2 ? blue : white, 17.705, 2.681, j * 0.373, 0.075, 0.244, 0.376);
    }
    for (const k of [-1, 1]) m.rod(black, [15.43, 1.799, k * 2.63], [17.66, 2.775, k * 2.63], 0.047);
    const rng = random(314);
    for (let i = 0; i < 33; i++) {
      if (i > 9 && i < 23) continue;
      for (let j = 0; j < 2; j++) {
        const x = -0.64 + i * 0.414,
          y = 1.932 + j * 0.785;
        const c = rng.pick([blue, green, 0x8b391e, 0xc69343, 0x54632a]);
        m.tube(c, x, y, -8.466, 0.094, 0.393, 7);
        m.tube(c, x, y + 0.236, -8.466, 0.04, 0.141, 7);
      }
    }
    for (let i = 0; i < 8; i++) {
      const x = -7.6 + i * 2.85;
      for (const z of [-3.77, 4.08]) {
        m.tube(black, x, 3.46, z, 0.022, 0.723, 5);
        m.tube(blue, x, 3.07, z, 0.35, 0.319, 10, undefined, 0.28);
        m.blob(0xffcf75, x, 2.92, z, 0.24, 0.137, 0.24);
      }
    }
    // Paver joints and festoon lights along the waterside terrace.
    for (let j = -16; j <= 16; j++) m.box(0xa48c76, -12.91, 0.002, j * 0.56, 6.98, 0.006, 0.02);
    for (let j = 0; j < 10; j++) m.box(0xa48c76, -16.211 + j * 0.727, 0.002, 0, 0.023, 0.006, 18.39);
    for (const z of [-9, -4.5, 0, 4.5, 9]) {
      m.tube(black, -16.296, 1.526, z, 0.045, 3.052, 6);
      for (let i = 0; i < 9; i++) {
        const at = (j) => [
          -16.296 + 0.781 * j,
          3.04 + 0.046 * j - 0.417 * Math.sin((Math.PI * j) / 9),
          z,
        ];
        m.rod(black, at(i), at(i + 1), 0.018, 4);
        if (i) m.blob(0xffdb90, ...at(i), 0.07, 0.113, 0.07);
      }
    }
  });
  roadsideSign(
    s,
    site(715.65, 0, -575.2),
    -1.03,
    'THE FISHERMAN',
    'R E S T A U R A N T    •    B A R',
    5.08,
    1.58,
    '#17394c'
  );
  // A little activity on the water beyond the west windows.
  const rnd = random(317);
  for (const [x, z] of [
    [630, -609],
    [608, -585],
    [642, -643],
    [566, -588],
    [582, -630],
  ]) {
    mooredSailboat(s, v(x, 0, z), rnd.range(-0.46, 0.52), rnd);
  }
}
export function eskerPoint(s) {
  fisherman(s);
  beach(s);
  // Offset lots leave a clear line to the two Palmer Cove entrances.
  parking(s, 717.2, -607.4, 0.464, 6, [0, 2, 5]);
  parking(s, 715.7, -529.8, 3.59, 5, [0, 3, 4]);
}

// White paint and timber parking stops follow the slope of each lot.
function parking(s, x, z, yaw, count, cars) {
  const lot = landmark(s, site(x, 0, z), yaw, 100);
  const w = 3.14;
  const at = (i) => w * (i - (count - 1) * 0.5);
  for (const i of cars) {
    const p = lot.pt(at(i), 0, 0);
    s.geo.parking.push([p.x, p.z, yaw + (i % 2 === 0 ? Math.PI : 0)]);
  }
  for (let i = 0; i < count; i++) {
    const x = at(i);
    lot.box(0xccbca4, x, grade(lot, x, -2.54) + 0.056, -2.54, 1.88, 0.133, 0.183);
  }
  lot.detail((m) => {
    const corner = (x, z) => [x, grade(lot, x, z) + 0.036, z];
    for (let i = 0; i <= count; i++) {
      const x = at(i - 0.5);
      m.face(
        white,
        corner(x - 0.053, 2.85),
        corner(x + 0.053, 2.85),
        corner(x + 0.053, -2.7),
        corner(x - 0.053, -2.7)
      );
    }
  });
}

function court(s, x, z, yaw) {
  const c = landmark(s, site(x, 0, z), yaw, 158);
  const gold = 0xffc92c,
    cord = 0x504742;
  for (const k of [-1, 1]) {
    const j = k * 4.72;
    c.box(white, j, 1.342, 0, 0.103, 3.021, 0.103);
    c.box(0x216390, j, 0.756, 0, 0.254, 1.74, 0.254);
  }
  // The top tape is at 2.43 m. A throw below it rebounds off the net.
  s.fix(c.pt(0, 1.933, 0), [9.4, 1, 0.024], c.yaw).setRestitution(0.05);
  c.detail((m) => {
    const corner = (x, z) => [x, grade(c, x, z) + 0.022, z];
    for (const k of [-1, 1]) {
      const z = k * 8,
        x = k * 4;
      m.face(
        blue,
        corner(-4, z + 0.04),
        corner(4, z + 0.04),
        corner(4, z - 0.04),
        corner(-4, z - 0.04)
      );
      m.face(
        blue,
        corner(x - 0.041, 8),
        corner(x + 0.041, 8),
        corner(x + 0.041, -8),
        corner(x - 0.041, -8)
      );
    }
    for (let i = 0; i <= 57; i++) m.box(cord, (i / 57 - 0.5) * 8.79, 1.93, 0, 0.012, 1, 0.012);
    for (let j = 0; j <= 7; j++)
      m.box(j % 7 === 0 ? gold : cord, 0, 1.43 + j / 7, 0, 9.391, j % 7 === 0 ? 0.077 : 0.013, 0.016);
    for (const k of [-1, 1]) m.box(gold, k * 4.393, 1.93, 0, 0.055, 1, 0.03);
  });
  c.prop('volleyball', 0.4, grade(c, 0.4, 4.91), 4.91);
}

function guardChair(s, x, z) {
  const c = landmark(s, site(x, 0, z), 1.07, 176);
  c.box(white, 0, 1.486, 0, 1.53, 0.149, 1.39);
  c.box(0xe8553e, 0, 1.057, -0.66, 1.38, 0.668, 0.11);
  c.box(white, 0, 1.904, -0.64, 1.53, 0.808, 0.13);
  for (const k of [-1, 1]) {
    for (const l of [-1, 1]) c.box(white, 0.682 * k, 0.991, 0.573 * l, 0.11, 2.43, 0.12);
    c.box(white, k * 0.704, 2.09, 0, 0.163, 0.13, 1.37);
    c.box(white, k * 0.451, 0.798, 1.046, 0.104, 1.95, 0.115, axis(-0.516));
  }
  for (let j = 0; j < 5; j++) c.box(white, 0, 0.286 * (j + 1), 1.502 - 0.165 * j, 0.91, 0.065, 0.167);
  c.detail((m) => {
    m.tube(white, 0, 2.514, -0.695, 0.031, 1.736, 7);
    for (let i = 0; i < 12; i++) {
      const edge = (j) => [
        1.37 * Math.sin((j * Math.PI) / 6),
        2.957,
        1.37 * Math.cos((j * Math.PI) / 6) - 0.695,
      ];
      m.face(i % 2 ? white : 0xe94a36, edge(i), edge(i + 1), [0, 3.426, -0.695]);
    }
    m.ring(0xed5b2c, 0, 1.131, -0.783, 0.291, 0.088);
    for (const k of [-1, 1])
      for (const j of [-1, 1])
        m.box(
          white,
          j * 0.205,
          1.131 + k * 0.205,
          -0.785,
          0.119,
          0.18,
          0.184,
          axis(0, 0, -k * j * 0.785)
        );
  });
  c.sign('GUARD', 0, 1.897, -0.72, 1.41, 0.51, { a: Math.PI, bg: '#cd3927', face: 'sans-serif' });
}

function parkHouse(s) {
  // A covered passage to the sand between two cedar changing rooms.
  const h = landmark(s, v(750, 1.37, -551.6), -2.098);
  const { box, detail, sign } = h;
  box(0xbeb6a7, 0, -0.314, 0, 19.45, 0.628, 7.78);
  box(white, 0, 2.923, 0, 19.13, 0.204, 7.31);
  for (const k of [-1, 1]) {
    box(0xb6a286, k * 5.596, 1.419, 0, 7.735, 2.842, 6.89);
    for (const j of [-1, 1]) {
      for (const x of [1.77, 9.37]) box(white, k * x, 1.429, j * 3.463, 0.198, 2.858, 0.199);
      for (const x of [3.62, 7.54]) {
        const u = k * x;
        detail((m) => {
          m.box(white, u, 1.138, j * 3.467, 1.474, 2.29, 0.113);
          m.box(green, u, 1.106, j * 3.531, 1.265, 2.212, 0.089);
          for (let i = 0; i < 4; i++) m.box(blue, u, 1.853 - i * 0.117, j * 3.581, 0.819, 0.065, 0.045);
          m.blob(0xe6b04d, u + 0.41, 1.013, j * 3.634, 0.068);
        });
      }
    }
  }
  // Two shallow treads on the seaward side.
  for (let i = 0; i < 2; i++)
    box(0xaaa596, 0, -0.382 - i * 0.125, -4.149 - i * 0.517, 3.97, 0.51, 0.531);
  detail((m) => {
    gable(m, 0, 3.049, 0, 19.256, 7.413, 1.96, 0xb4a68f, 0x485153);
    for (const k of [-1, 1]) {
      for (let j = 0; j <= 28; j++) {
        const x = k * (1.92 + j * 0.26);
        m.box(0x9e8a70, x, 1.38, 0, 0.026, 2.79, 6.93);
      }
      m.box(green, 0, 2.91, k * 3.727, 19.242, 0.31, 0.102);
    }
    m.box(blue, 0, 3.017, 3.91, 7.831, 0.857, 0.131);
  });
  sign('ESKER POINT BEACH', 0, 3.017, 3.991, 7.8, 0.825, { trim: '#f3df9e', bg: '#214a55' });
  h.prop('bench', -5.84, 0, 3.889);
  h.prop('bench', 5.84, 0, 3.889);
  h.prop('bin', 8.42, 0, -3.79);
  h.prop('cooler', 2.638, 0, -3.819, 0.071);
}

function beach(s) {
  const rnd = random(795);
  roadsideSign(
    s,
    site(713.45, 0, -554),
    -1.593,
    'ESKER POINT BEACH',
    'T O W N   O F   G R O T O N',
    5.87,
    1.634,
    '#185459',
    '#e9dfb5'
  );
  parkHouse(s);
  landscaping(s);
  court(s, 788, -545, -0.47);
  court(s, 776.5, -524, -0.47);
  guardChair(s, 794, -509);
  for (const [x, z] of [
    [806, -545],
    [803, -531],
    [790, -516],
    [809, -559],
    [796, -564],
    [781, -500],
    [777, -489],
    [793, -484],
    [787, -458],
    [780, -474],
  ]) {
    sunshade(s, site(x, 0, z), rnd.range(0.75, 1.71), rnd);
  }
  for (const [x, z] of [
    [753, -508],
    [762, -495],
    [752, -520],
    [768, -477],
    [767, -467],
  ]) {
    const picnic = landmark(s, site(x, 0, z), rnd.range(-0.64, 0.16), 75);
    picnic.prop('table', 0, 0, 0);
    for (const k of [-1, 1]) picnic.prop('bench', 0, grade(picnic, 0, k * 0.92), k * 0.92);
    if (x % 2) picnic.prop('cooler', 1.69, grade(picnic, 1.69, 0), 0, 0.14);
  }
  s.prop('flag', site(740.91, 0, -539.8), 0.3);
  for (const [x, z] of [
    [866, -507],
    [892, -453],
    [861, -401],
    [898, -554],
    [922, -414],
  ]) {
    if (!s.isLand(v(x, 0, z)))
      s.art('sailing', v(x, 0, z), rnd() * 6.28, { color: rnd.pick([0xbf4c3b, 0x51779a, 0xd2a54d]) });
  }
}

function landscaping(s) {
  const rnd = random(414);
  for (const [x, z] of [
    [750, -512],
    [760, -516],
    [755, -501],
    [746, -517],
    [742, -509],
    [764, -488],
    [744, -533],
    [736, -550],
    [768, -573],
    [766, -568],
    [687, -611],
    [722, -618],
    [695, -615],
    [710, -592],
  ]) {
    const p = site(x, 0, z),
      h = rnd.range(7.2, 11.6);
    s.art('tree', p, rnd() * 6.28, { h, shade: rnd.pick([0x587139, 0x597933, 0x456a33, 0x3b6541]) });
    s.shape(site(x, h * 0.292, z), R.ColliderDesc.cylinder(h * 0.292, h * 0.045));
  }
  const grove = landmark(s, site(743, 0, -537), 0, 148);
  grove.detail((m) => {
    const r = random(73);
    for (const [x, z, n, xStep, zStep] of [
      [741, -535, 7, 1.37, -0.21],
      [750, -533, 9, 1.1, -0.47],
      [752, -524, 6, 1, 0.24],
      [760, -562, 9, 1.46, -0.47],
      [760, -542, 4, 0.68, 0.42],
      [764.1, -548.5, 4, 0.68, 0.42],
      [766, -487, 11, 0.22, 1.29],
      [701, -549, 7, 1.46, -0.51],
      [697, -546, 6, 1.23, -0.51],
      [683, -565, 6, 1.39, -0.69],
      [691, -568, 4, 1.13, -0.53],
    ]) {
      for (let j = 0; j < n; j++) {
        m.at(
          site(x + j * xStep + r.range(-0.5, 0.5), 0, z + j * zStep + r.range(-0.5, 0.5)),
          r() * 6.28
        );
        if (x === 683 || x === 691 || j % 5 === 3) hydrangea(m, 0, 0, r, r.range(0.8, 1.19));
        else seasideGrass(m, r.range(0.45, 0.774), r, false);
      }
    }
  });
  // Walkway from the changing rooms, cut in short sections to follow the hill.
  const path = landmark(s, site(750, 0, -551.6), -2.098, 127);
  for (let i = 0; i < 21; i++) {
    const z = -5.54 - i * 0.729;
    path.box(i % 2 ? 0xc19268 : 0xcfa47f, 0, grade(path, 0, z) - 0.053, z, 2.75, 0.193, 0.722);
  }
  // Post-and-rope barrier at the edge of the sand.
  const fence = landmark(s, site(766, 0, -540), -0.47, 140);
  for (const [lo, hi] of [
    [-26, -5],
    [1, 14],
  ]) {
    const count = Math.ceil((hi - lo) / 2.74);
    for (let i = 0; i <= count; i++) {
      const z = lo + ((hi - lo) * i) / count;
      fence.box(0xa07b56, 0, grade(fence, 0, z) + 0.426, z, 0.147, 1.052, 0.147);
    }
    for (let i = 0; i < count; i++) {
      const a = lo + ((hi - lo) * i) / count,
        b = lo + ((hi - lo) * (i + 1)) / count;
      const t = (z) => [0, grade(fence, 0, z) + 0.801, z];
      const mid = t((a + b) * 0.5);
      mid[1] -= 0.132;
      fence.box(null, 0, mid[1] + 0.051, mid[2], 0.054, 0.167, b - a);
      fence.detail((m) => {
        m.rod(0xe2c898, t(a), mid, 0.031, 5);
        m.rod(0xe2c898, mid, t(b), 0.031, 5);
      });
    }
  }
}
