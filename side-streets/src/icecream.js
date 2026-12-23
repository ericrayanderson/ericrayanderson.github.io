import { v } from './math.js';
import { axis, shade } from './model.js';
import { landmark, rail } from './landmarks.js';

const cream = 0xfff1d7,
  white = 0xfaf5e7,
  ink = 0x242f39,
  brass = 0xd7ae62,
  leaf = 0x254d43,
  right = Math.PI / 2,
  gray = 0xabada0,
  frame = 0x36413b,
  dark = 0x233531;
const w = 18.312,
  d = 16.26,
  h = 8.345,
  yaw = -0.107;

// The river elevation has wide banks of steel casements. The much
// narrower double-hung sash windows face West Main Street.
function sash(m, x, y, width, height, bays, rows, trim = white) {
  const plane = (c, u, v, z, a, b) =>
    m.face(
      c,
      [u - a / 2, v - b / 2, z],
      [u + a / 2, v - b / 2, z],
      [u + a / 2, v + b / 2, z],
      [u - a / 2, v + b / 2, z]
    );
  m.box(trim, x, y, 0.062, width + 0.188, height + 0.18, 0.149);
  for (let j = 0; j < bays; j++) {
    const u = x + width * ((j + 0.5) / bays - 0.5);
    const a = width / bays - 0.046;
    plane(j % 2 ? 0x384550 : 0x41525a, u, y, 0.161, a, height);
    plane(j % 2 ? 0x73838a : 0x667780, u, y + height * 0.287, 0.174, a, height * 0.418);
    const bar = trim === frame ? 0x293131 : trim;
    plane(bar, u, y + 0.042, 0.196, a, 0.072);
    if (rows > 2) {
      for (const side of [-1, 1]) {
        plane(bar, u + side * a * 0.16, y, 0.191, 0.027, height);
        plane(bar, u, y + side * height * 0.249, 0.192, a, 0.023);
      }
    }
  }
  m.box(trim, x, y - height * 0.5 - 0.071, 0.101, width + 0.312, 0.112, 0.282);
}

function exterior(b) {
  b.detail((m, g, pt) => {
    const roof = 0x4e5455;
    const x = w / 2 + 0.461,
      front = 0.487,
      back = -d - 0.487;
    // Broad low hipped roof and shallow pediment facing the road.
    const l = [-2.98, 10.28, -d / 2],
      r = [3.06, 10.28, -d / 2];
    m.face(roof, [-x, h, front], [x, h, front], r, l);
    m.face(shade(roof, 0.91), [x, h, front], [x, h, back], r);
    m.face(roof, [x, h, back], [-x, h, back], l, r);
    m.face(shade(roof, 0.93), [-x, h, back], [-x, h, front], l);
    m.box(roof, 0.04, 10.292, -d / 2, 6.17, 0.084, 0.124);
    m.box(leaf, 0, h - 0.168, -d / 2, w + 0.536, 0.321, d + 0.6);
    m.box(dark, 0, h - 0.033, -d / 2, w + 0.965, 0.099, d + 1.036);
    m.box(frame, 0, h - 0.541, -d / 2, w + 0.337, 0.133, d + 0.435);
    m.box(cream, 0, h - 0.434, -d / 2, w + 0.319, 0.073, d + 0.357);
    for (const side of [-1, 1]) {
      m.face(gray, [side * 3.697, h - 0.041, 0.476], [0, h + 1.19, 0.476], [0, h - 0.041, 0.476]);
      m.face(roof, [side * 3.697, h, 0.486], [0, h + 1.19, 0.486], [0, h + 1.19, -4.979]);
      m.box(leaf, side * 1.854, h + 0.611, 0.479, 4.034, 0.237, 0.242, axis(0, 0, -side * 0.317));
      m.box(white, side * 1.854, h + 0.578, 0.612, 3.914, 0.077, 0.049, axis(0, 0, -side * 0.317));
      m.box(frame, side * (w / 2 - 0.148), h * 0.5, 0.081, 0.266, h, 0.245);
      m.box(leaf, side * (w / 2 - 0.148), 3.951, 0.171, 0.413, 0.369, 0.239);
      for (const rear of [-d + 0.148, -0.148])
        m.box(frame, side * (w / 2 + 0.022), h * 0.5, rear, 0.139, h, 0.296);
    }
    for (let i = 0; i < 21; i++) {
      const x = (i - 10) * 0.906;
      m.box(dark, x, h - 0.287, 0.264, 0.174, 0.346, 0.463);
      m.box(dark, w / 2 + 0.23, h - 0.287, -d / 2 + x * 0.861, 0.461, 0.346, 0.174);
    }
    for (const x of [0, -4.387, 4.387]) {
      m.box(frame, x, 6.13, 0.116, 0.163, 3.405, 0.207);
      m.box(leaf, x, 7.625, 0.184, 0.294, 0.183, 0.289);
      m.box(leaf, x, 4.613, 0.184, 0.343, 0.183, 0.283);
    }
    for (let j = 0; j < 19; j++) {
      const y = j * 0.176 + 4.392;
      m.box(shade(gray, 0.787), 0, y, 0.009, w, 0.021, 0.027);
    }
    for (const x of [-7.337, -5.491, -2.197, 2.197, 5.491, 7.337]) {
      sash(m, x, 6.026, 1.235, 2.108, 1, 4);
      m.box(frame, x, 7.253, 0.167, 1.626, 0.143, 0.265);
      for (const k of [-1, 1])
        m.box(leaf, x + k * 0.421, 7.466, 0.168, 0.936, 0.097, 0.275, axis(0, 0, -k * 0.386));
    }
    // Broken cornice, canvas valance, painted fascia and double scoop.
    m.box(leaf, 0, 3.956, 0.163, w, 0.86, 0.519);
    m.box(frame, 0, 4.394, 0.227, w + 0.131, 0.096, 0.584);
    m.box(cream, 0, 3.533, 0.267, w + 0.078, 0.081, 0.462);
    m.box(leaf, -4.903, 3.273, 0.892, 7.491, 0.109, 1.695, axis(0.343));
    m.box(dark, -4.903, 2.907, 1.654, 7.496, 0.201, 0.077);
    for (const x of [-8.54, -1.29]) m.rod(dark, [x, 2.395, 0.111], [x, 2.921, 1.637], 0.029);
    for (const x of [-7.82, 7.84]) {
      m.rod(ink, [x, 4.691, 0.163], [x, 4.691, 2.11], 0.039);
      m.rod(ink, [x, 5.512, 0.113], [x, 4.691, 1.498], 0.035);
    }
    const sx = -7.82;
    m.tube(brass, sx, 4.316, 1.727, 0.03, 0.734);
    m.tube(0xd49754, sx, 3.003, 1.727, 0.07, 1.039, 12, undefined, 5.172);
    m.blob(0xffe3a7, sx, 3.484, 1.727, 0.419, 0.397, 0.419, undefined, 1);
    m.blob(0xf59999, sx, 3.915, 1.727, 0.326, 0.31, 0.324, undefined, 1);
    for (let i = 0; i < 4; i++)
      m.ring(0xf7cc83, sx, 2.779 + i * 0.181, 1.727, 0.163 + i * 0.052, 0.014, axis(right), 12);
    m.box(frame, 7.84, 4.112, 1.309, 0.101, 0.983, 1.149);
    m.at(pt(w * 0.5, 0, -d * 0.5), yaw + right);
    for (let i = 0; i < 43; i++)
      m.box(shade(gray, 0.787), 0, 0.193 + i * 0.176, 0.013, d, 0.018, 0.028);
    for (const x of [-5.468, 0, 5.468]) sash(m, x, 6.164, 3.328, 1.981, 4, 4, frame);
    for (const x of [-3.752, -1.511, -0.286, 0.939, 4.682]) sash(m, x, 1.966, 0.951, 1.812, 1, 2);
    m.box(white, -2.642, 1.344, 0.088, 1.133, 2.694, 0.187);
    m.box(0x574c45, -2.642, 1.314, 0.191, 0.93, 2.62, 0.096);
    m.box(0x7f989e, -2.642, 1.716, 0.247, 0.697, 1.437, 0.055);
    m.box(ink, 0.557, 3.641, 0.11, 6.039, 0.923, 0.274);
    m.at(pt(0, 0, -d), yaw + Math.PI);
    for (let i = -2; i <= 2; i++) {
      sash(m, i * 3.342, 6.083, 1.472, 2.018, 2, 2);
      sash(m, i * 3.342, 1.831, 1.123, 1.624, 1, 2);
    }
  });
  b.sign('MYSTIC DRAWBRIDGE ICE CREAM', 0, 3.964, 0.431, 12.439, 0.682, {
    bg: '#254d43',
    color: '#f6e8c5',
  });
  b.sign('ICE CREAM', 7.78, 4.112, 1.309, 1.13, 0.951, {
    a: -right,
    small: 'DRAWBRIDGE',
    bg: '#f6efe1',
    color: '#284538',
    both: 0.122,
  });
  b.sign('MYSTIC DRAWBRIDGE ICE CREAM', w / 2 + 0.268, 3.641, -d * 0.5 - 0.557, 6.012, 0.91, {
    a: right,
    bg: '#2b3741',
    small: 'PASTRIES  •  SANDWICHES  •  COFFEE',
  });
}

// The timber deck around the corner is reached from the bridge sidewalk.
function deck(b) {
  const side = w / 2 + 1.524,
    mid = -7.966;
  b.box(0x947d66, side, -0.179, mid, 3.048, 0.358, 17.779);
  rail(b, side + 1.459, mid, 17.634, right, 0x948070, 1.08, 0, 0.132);
  rail(b, side, -16.769, 3.029, 0, 0x948070, 1.08, 0, 0.132);
  b.prop('bench', side + 0.756, 0, -9.306, -right);
  b.detail((m) => {
    for (let j = 0; j < 78; j++) m.box(0x5f5043, side, 0.005, 0.795 - j * 0.227, 3.046, 0.004, 0.017);
    for (let i = 0; i < 6; i++) {
      const z = 0.628 - 3.421 * i;
      m.tube(0x554d42, side + 1.45, -1.351, z, 0.154, 5.04);
      m.tube(0x2d3c41, side + 1.45, 1.217, z, 0.158, 0.205, 10, undefined, 0.3);
      m.tube(0x554d42, side - 1.609, -2.5, z, 0.197, 4.773);
    }
    m.box(0xab926e, side + 1.45, 1.102, mid, 0.173, 0.082, 17.698);
  });
}

function cafeSet(b, x, z, col) {
  b.prop('patio', x, 0, z);
  for (const k of [-1, 1]) b.prop('chair', x + k * 1.012, 0, z, -right * k, { color: col });
}

export function iceCream(s) {
  const b = landmark(s, v(3339.75, 1.32, -4313.31), yaw, 262);
  const { box, detail, sign, prop } = b;
  const center = b.pt(0, 0, -d / 2);
  (s.townBlocks ??= []).push([center.x, center.z, yaw, w, d]);
  s.buildings++;
  box(0x98755b, 0, -0.373, -d / 2, w, 0.746, d);
  box(gray, 0, 1.94, -d + 0.143, w, 3.88, 0.286);
  for (const k of [-1, 1]) box(gray, k * (w / 2 - 0.143), 1.94, -d / 2, 0.286, 3.88, d);
  box(gray, 0, (h + 3.7) / 2, -d / 2, w, h - 3.7, d);
  detail((m) => {
    m.box(cream, 0, 3.702, -d * 0.5, w - 0.39, 0.061, d - 0.39);
    for (let j = -1; j <= 1; j++) {
      m.box(ink, j * w * 0.272, 3.584, -d * 0.427, 0.096, 0.156, 2.671);
      m.box(0xffe7a3, j * w * 0.272, 3.48, -d * 0.427, 0.229, 0.088, 2.739);
    }
  });
  const span = w * 0.5 - 1.427,
    panes = 3;
  box(leaf, 0, 3.313, -0.095, w, 0.923, 0.272);
  for (const k of [-1, 1]) {
    box(leaf, k * (1.096 + span / 2), 0.273, -0.116, span + 0.136, 0.546, 0.263);
    box(leaf, k * 1.006, 1.479, -0.109, 0.201, 2.951, 0.296);
    for (let j = 0; j < panes; j++) {
      const x = k * (1.105 + ((j + 0.5) * span) / panes);
      prop('glass', x, 0.567, -0.132, 0, { dim: [span / panes - 0.219, 2.241, 0.049] });
      box(leaf, k * (1.105 + ((j + 1) * span) / panes), 1.452, -0.114, 0.147, 2.907, 0.305);
    }
  }
  box(leaf, 0, 2.743, -0.105, 1.889, 0.284, 0.269);
  s.iceCreamDoor = b.door(0, -0.128, 1.721, 0, 0x9e3826, 2.539);
  exterior(b);
  deck(b);
  prop('bench', -4.996, 0, 0.623);
  prop('pot', -7.397, 0, 0.551);
  prop('pot', -1.703, 0, 0.511);
  box(leaf, 0, 0.465, -7.324, 12.34, 0.928, 1.637);
  box(cream, 0, 0.991, -7.324, 12.567, 0.133, 1.818);
  box(leaf, 0, 0.603, -13.024, 16.744, 1.198, 1.68);
  for (const k of [-1, 1]) {
    cafeSet(b, k * 6.131, -2.903, k > 0 ? 0x5a8674 : 0xb35242);
    prop('stool', k * 4.512, 0, -5.569);
    prop('stool', k * 3.204, 0, -5.569);
    prop('pot', k * 8.165, 0, -4.627);
    prop('cooler', k * 7.265, 0, -11.459);
  }
  const flavors = [
    ['Strawberry', 0xf7939c],
    ['Vanilla', 0xffedba],
    ['Mint chip', 0x84cfa5],
    ['Chocolate', 0x965b39],
  ];
  s.cones = flavors.map(([flavor, color], i) =>
    prop('icecream', (i - 1.5) * 0.823, 1.062, -6.672, 0, { color, flavor, name: flavor + ' cone' })
  );
  sign('SMALL BATCH SCOOPS', 0, 2.421, -13.817, 8.04, 1.97, {
    bg: '#19443d',
    trim: '#ffd799',
    small: 'STRAWBERRY   •   VANILLA   •   MINT CHIP   •   CHOCOLATE',
  });
  sign('PICK A FLAVOR', 0, 0.562, -6.487, 4, 0.683, { bg: '#234d45', trim: '#e6d5ac' });
  detail((m) => {
    for (let i = 0; i < 14; i++) {
      const x = (i - 6.5) * 0.832;
      m.tube(0xa6b0aa, x, 1.063, -7.638, 0.339, 0.049, 15);
      m.blob(flavors[i % 4][1], x, 1.091, -7.638, 0.313, 0.143, 0.313, undefined, 1);
    }
    for (let i = -1; i <= 1; i++) {
      m.tube(ink, i * 3.73, 3.172, -6.694, 0.026, 0.972);
      m.tube(leaf, i * 3.73, 2.64, -6.694, 0.352, 0.381, 12, undefined, 0.26);
      m.blob(0xffcc77, i * 3.73, 2.42, -6.694, 0.239, 0.135, 0.239);
    }
    for (const k of [-1, 1])
      for (let i = 0; i < 4; i++) {
        m.tube(0xf4c88c, k * (4.34 + 0.678 * i), 1.593, -12.58, 0.246, 0.79, 9, undefined, 1.23);
        m.tube(0xbd6c48, k * (4.34 + 0.678 * i), 1.966, -12.58, 0.317, 0.057, 9);
      }
  });
}
