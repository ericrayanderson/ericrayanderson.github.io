// The cedar octagon. Local +z looks down the driveway, toward the road.
// State aerial footprints give the footprint and roof tiers. The arrangement
// inside is an original, playable interpretation of the reference photos.
import R from '@dimforge/rapier3d-compat';
import { site as v } from './elevation.js';
import { local, rotate, random } from './math.js';
import { maple, spruce, hydrangea, grass } from './plants.js';
import { axis, shade } from './model.js';

const turn = Math.PI / 4,
  A = 6.63,
  W = 2 * A * Math.tan(turn / 2),
  floor = 0.207,
  deck = 3.18,
  eaves = 6.04;
const cedar = 0xdb9757,
  trim = 0x975a31,
  honey = 0xefb471,
  dark = 0x47362c,
  roof = 0x564841;
const homeYaw = -Math.PI / 2 + 0.055;
const glassInk = 0x384954;
function at(s, p, yaw) {
  const pt = local(p, yaw);
  const block = (color, x, y, z, w, h, d, solid = true) => {
    if (w <= 0.001 || h <= 0.001 || d <= 0.001) return;
    if (solid) s.block(pt(x, y, z), [w, h, d], color, yaw);
    else s.art('box', pt(x, y, z), yaw, { d: [w, h, d], color });
  };
  const prop = (kind, x, y, z, a = 0, ex) => s.prop(kind, pt(x, y, z), a + yaw, ex);
  return { pt, block, prop, yaw };
}
function octagon(radius, h) {
  const r = radius / Math.cos(turn / 2);
  return Array.from({ length: 8 }, (_, i) => {
    const angle = (i - 0.5) * turn;
    return [r * Math.sin(angle), h, r * Math.cos(angle)];
  });
}
function slope(s, frame, x, z, w, len, from, to, steps) {
  const { pt, block, yaw } = frame;
  const rise = to - from,
    t = Math.atan2(rise, len);
  const mid = pt(x, (from + to) * 0.5 - 0.095, z);
  s.fix(mid, [w, 0.185, Math.hypot(len, rise)], yaw, 'stone', rotate(yaw).multiply(axis(t)));
  if (steps)
    for (let i = 0; i < steps; i++) {
      const f = (i + 0.5) / steps;
      block(
        i % 2 ? 0xae794b : 0xb68254,
        x,
        from + rise * f - 0.036,
        z + len * (0.5 - f),
        w,
        0.092,
        len / steps + 0.01,
        false
      );
    }
  else
    s.art('box', mid, rotate(yaw).multiply(axis(t)), {
      color: 0x999184,
      d: [w, 0.185, Math.hypot(len, rise)],
    });
}
function facade(s, frame, i, upper) {
  const { pt, block, prop, yaw } = frame;
  const entry = !upper && i === 1,
    garage = !upper && i === 7;
  const balcony = upper && [2, 3, 4].includes(i);
  const garden = !upper && i === 3;
  const y = upper ? deck : floor,
    top = upper ? eaves : deck;
  const wallZ = entry ? -1.42 : garden ? -1.12 : 0;
  const sideDoor = (balcony && i !== 2) || garden;
  const door = entry || sideDoor;
  const bay = upper && [0, 1, 7].includes(i);
  const w = garage
    ? 3.48
    : sideDoor
      ? 3.879
      : door
        ? 1.31
        : balcony
          ? 3.66
          : bay
            ? 2.32
            : upper
              ? 2.38
              : 1.97;
  const low = y + (garage || door ? 0 : balcony ? 0.12 : upper ? 0.79 : 0.89);
  const high = y + (garage ? 2.54 : door ? 2.36 : 2.31);
  const ox = entry ? -0.18 : 0;
  // A complete opening, including its lintel, sill and side rails.
  for (const sign of [-1, 1]) {
    const a = ox + (sign * w) / 2,
      b = (sign * W) / 2;
    block(cedar, (a + b) / 2, (top + y) / 2, wallZ, Math.abs(b - a) + 0.055, top - y, 0.188);
    if (wallZ !== 0) block(cedar, b, (top + y) / 2, wallZ / 2, 0.125, top - y, -wallZ + 0.05);
    block(dark, a, (high + low) / 2, wallZ + 0.102, 0.092, high - low + 0.105, 0.11, false);
  }
  block(cedar, ox, (low + y) / 2, wallZ, w, low - y, 0.188);
  block(cedar, ox, (top + high) / 2, wallZ, w, top - high, 0.188);
  block(trim, ox, high + 0.038, wallZ + 0.119, w + 0.16, 0.088, 0.129, false);
  if (sideDoor) {
    // Each glazed slider has its own track, just inside the fixed panes.
    const wing = w / 3;
    for (const side of [-1, 1]) {
      prop('glass', wing * side, low + 0.026, wallZ, 0, {
        dim: [wing - 0.052, high - low - 0.069, 0.049],
        plain: true,
      });
      block(dark, side * wing * 0.5, (low + high) / 2, wallZ, 0.055, high - low, 0.1);
    }
    for (const edge of [low + 0.018, high - 0.013])
      block(dark, 0, edge, wallZ - 0.057, w, 0.037, 0.249, false);
    const slider = s.door(
      pt(0, low + 0.021, wallZ - 0.151),
      yaw,
      wing + 0.048,
      false,
      high - low - 0.073,
      'slider'
    );
    if (upper && i === 3) s.deckDoor = slider;
    if (garden) {
      s.gardenDoor = slider;
      block(0xb4804c, 0, y - 0.058, 0.692, W + 0.02, 0.114, 1.46);
      slope(s, frame, 0, 1.884, 3.875, 0.968, 0, y, 2);
      block(0x855137, 0, y + 0.01, -1.931, 2.02, 0.018, 0.838, false);
    }
  } else if (garage || door) {
    const obj = s.door(pt(ox, low + 0.028, wallZ), yaw, w - 0.104, garage, high - low - 0.082);
    obj.color = garage ? 0x795136 : 0x825238;
    if (garage) s.homeGarage = obj;
    if (entry) {
      s.homeDoor = obj;
      obj.wreath = true;
    }
  } else {
    if (bay) {
      for (let sign of [-1, 1]) {
        prop('glass', sign * w * 0.226, low + 0.016, 0.371, 0, {
          dim: [w * 0.438, high - low - 0.047, 0.053],
        });
        prop('glass', sign * w * 0.473, low + 0.016, 0.18, sign * 1.242, {
          dim: [0.356, high - low - 0.047, 0.043],
        });
        block(dark, sign * w * 0.45, (high + low) / 2, 0.412, 0.074, high - low, 0.095);
        block(dark, sign * w * 0.216, (high + low) / 2, 0.412, 0.042, high - low, 0.072, false);
        block(dark, sign * w * 0.37, low - 0.195, 0.303, 0.06, 0.355, 0.093, false);
        s.art('box', pt(sign * w * 0.371, low - 0.234, 0.297), rotate(yaw).multiply(axis(-0.723)), {
          color: dark,
          d: [0.057, 0.067, 0.637],
        });
      }
      block(honey, 0, low - 0.027, 0.288, w + 0.163, 0.124, 0.611);
      block(trim, 0, high + 0.009, 0.266, w + 0.214, 0.106, 0.627);
      block(dark, 0, (high + low) / 2, 0.415, 0.073, high - low, 0.087);
    } else prop('glass', ox, low + 0.02, wallZ, 0, { dim: [w - 0.04, high - low - 0.047, 0.053] });
    block(dark, ox, low - 0.014, wallZ + 0.108, w + 0.21, 0.079, 0.25, false);
    if (!balcony && !bay) {
      for (const side of [-1, 1]) {
        const a = side * w * 0.225;
        block(0x374247, a, (high + low) / 2, 0.09, 0.062, high - low, 0.109, false);
        if (upper) {
          block(0x443632, side * w * 0.37, low + 0.098, 0.254, w * 0.49, 0.061, 0.39, false);
          block(0x524138, side * w * 0.58, (low + high) / 2, 0.32, 0.052, high - low, 0.068, false);
        }
      }
    }
  }
  // Vertical cedar boards, including the recessed entrance soffit.
  s.art('cladding', pt(0, y, wallZ + 0.099), yaw, {
    w: W,
    ox,
    cut: w,
    base: low - y,
    head: high - y,
    h: top - y,
  });
  if (!garage) {
    const edge = wallZ - 0.103,
      edgeColor = upper ? 0xf9f3df : 0xab7950;
    for (const k of [-1, 1])
      block(
        edgeColor,
        ox + k * (w * 0.5 + 0.048),
        (low + high) * 0.5,
        edge,
        0.098,
        high - low + 0.142,
        0.064,
        false
      );
    block(edgeColor, ox, high + 0.05, edge, w + 0.17, 0.112, 0.07, false);
    if (low > y + 0.1) block(edgeColor, ox, low - 0.021, edge, w + 0.2, 0.08, 0.165, false);
    if (upper && [3, 4, 5, 6].includes(i)) {
      // Stack soft pleats either side of the glass, clear of its track.
      for (const k of [-1, 1])
        for (let j = 0; j < 10; j++) {
          const x = k * (w * 0.5 + 0.209 - 0.052 * j);
          block(
            j % 2 ? 0xd9ceb6 : 0xfff7e7,
            x,
            y + 1.196,
            edge - 0.209 - 0.04 * (j % 2),
            0.066,
            2.33,
            0.064,
            false
          );
          if (j % 2 === 0) block(0x9d7952, x, y + 2.388, edge - 0.216, 0.032, 0.088, 0.024, false);
        }
      block(honey, 0, y + 2.418, edge - 0.21, w + 0.674, 0.054, 0.059, false);
    }
    if (upper && i === 6) {
      // Framed harbour print and the narrow shelf by the windows.
      const x = -1.985;
      block(dark, x, y + 1.918, -0.138, 0.85, 0.627, 0.062, false);
      block(0xf0ddbb, x, y + 1.918, -0.177, 0.757, 0.535, 0.026, false);
      block(0x719eaa, x, y + 1.94, -0.196, 0.662, 0.337, 0.025, false);
      block(0x366580, x, y + 1.838, -0.212, 0.662, 0.129, 0.023, false);
      block(0x9b542f, x + 0.047, y + 1.884, -0.223, 0.297, 0.047, 0.022, false);
      for (let j = 0; j < 7; j++)
        block(
          0xfff1d5,
          x + 0.091 - j * 0.009,
          y + 1.924 + j * 0.027,
          -0.223,
          0.147 - 0.018 * j,
          0.028,
          0.021,
          false
        );
      block(trim, x, y + 1.493, -0.246, 1.064, 0.078, 0.288);
      block(dark, x - 0.268, y + 1.576, -0.247, 0.282, 0.073, 0.174, false);
      block(0xf8e9bc, x - 0.239, y + 1.649, -0.253, 0.275, 0.066, 0.165, false);
    }
  }
  if (entry) {
    block(0x916039, 0, y - 0.054, 0.52, W + 0.02, 0.116, 1.14);
    for (const side of [-1, 1]) {
      block(trim, side * 2.59, y + 0.467, 0.47, 0.13, 0.934, 1.23, false);
      block(trim, side * 2.58, y + 0.92, 0.4, 0.17, 0.087, 1.36);
      block(0x5b3831, side * 1.48, y + 1.51, wallZ + 0.125, 0.35, 0.39, 0.12, false);
      block(0xffe4a1, side * 1.48, y + 1.51, wallZ + 0.185, 0.204, 0.26, 0.089, false);
    }
    block(trim, 1.36, y + 0.91, 1.062, 2.58, 0.08, 0.12);
    for (let j = 0; j < 13; j++)
      block(trim, 0.17 + j * 0.204, y + 0.45, 1.063, 0.048, 0.92, 0.04, false);
    slope(s, frame, -1.18, 1.56, 2.31, 1.04, 0, y, 3);
    for (const x of [-2.35, 0.012]) {
      block(trim, x, 0.494, 2.021, 0.109, 0.98, 0.115);
      s.art('box', pt(x, 1.052, 1.571), rotate(yaw).multiply(axis(0.189)), {
        color: trim,
        d: [0.105, 0.09, 1.067],
      });
    }
    s.art('parasol', pt(1.32, y, 0.18), yaw);
    s.art('entryDetail', pt(0, y, wallZ + 0.132), yaw);
    s.fix(pt(1.32, y + 1.38, 0.18), [0.19, 2.76, 0.19], yaw);
    prop('pot', -2.12, y, 0.58);
    prop('pot', 2.12, y, 0.68);
  }
  if (garage) slope(s, frame, 0, 1.06, 4.28, 2.18, 0, floor, 0);
}
// Raised wood deck wrapping the water-facing corner.
function balcony(s, center) {
  for (let i = 2; i <= 4; i++) {
    const { block, prop } = at(s, center, homeYaw + turn * i);
    const outer = A + 2.19,
      width = outer * Math.tan(turn / 2) * 2;

    block(trim, 0, deck - 0.096, outer, width + 0.07, 0.225, 0.174);
    block(trim, 0, deck + 1.02, outer, width + 0.09, 0.112, 0.129);
    for (let side of [-1, 1]) {
      block(trim, side * (width / 2 - 0.046), deck / 2, outer - 0.016, 0.142, deck, 0.147);
      block(trim, side * (width / 2 - 0.06), deck + 0.51, outer, 0.123, 1.03, 0.134);
    }
    const cut = A * Math.tan(turn / 2),
      end = width * 0.5;
    plate(
      s,
      at(s, center, homeYaw + turn * i),
      [
        [-cut, A],
        [cut, A],
        [end, outer],
        [-end, outer],
      ],
      deck,
      0xb27d51,
      0.17
    );
    for (let j = 0; j < 15; j++) {
      const dz = A + 0.073 + 0.145 * j;
      block(0x845d3e, 0, deck + 0.002, dz, dz * Math.tan(turn / 2) * 2, 0.004, 0.011, false);
    }
    s.fix(
      local(center, homeYaw + turn * i)(0, deck + 0.5, outer),
      [width, 0.978, 0.05],
      homeYaw + turn * i
    );
    for (let k = 0; k < 37; k++)
      block(0x3d3833, ((k - 18) * width) / 38, deck + 0.504, outer, 0.031, 0.96, 0.039, false);
    if (i !== 3) {
      const sign = i === 2 ? -1 : 1;
      const edge = sign * (W / 2 + 0.41);
      s.fix(
        local(center, homeYaw + turn * i)(edge, deck + 0.52, A + 1.02),
        [0.09, 1.03, 2.21],
        homeYaw + turn * i
      );
      block(trim, edge, deck + 1.022, A + 1.02, 0.115, 0.096, 2.21, false);
      block(trim, edge, deck + 0.045, A + 1.02, 0.122, 0.089, 2.21, false);
      for (let k = 0; k < 11; k++)
        block(0x353639, edge, deck + 0.52, A + 0.077 + k * 0.191, 0.037, 0.917, 0.028, false);
      block(trim, sign * (W / 2 + 0.48), 1.52, A + 1.88, 0.133, 3.04, 0.141);
    }
    if (i === 2) {
      prop('patio', 0.02, deck, A + 1.05);
      prop('chair', -1.38, deck, A + 0.98, Math.PI / 2, { color: 0xae9f88 });
      prop('chair', 1.38, deck, A + 0.98, -Math.PI / 2, { color: 0xae9f88 });
      prop('soda', 0.09, deck + 0.753, A + 0.75);
    }
  }
}

function downstairs(s, frame) {
  const { pt, block, prop, yaw } = frame;
  const y = floor;
  // The garage has a deep level bay and a workbench, reachable on foot.
  const bay = at(s, pt(0, 0, 0), yaw - turn);
  for (const side of [-1, 1]) bay.block(0xd7c9af, side * 1.99, y + 1.36, A - 2.615, 0.154, 2.72, 5.26);
  bay.block(0xcdbd9b, 0, y + 1.37, 1.37, 4.12, 2.74, 0.141);
  bay.block(0x8c6848, -1.585, y + 0.45, 1.883, 0.598, 0.92, 0.821);
  bay.prop('can', -1.59, y + 0.92, 1.81);
  bay.prop('tire', 1.499, y, 1.94);
  bay.prop('plank', -1.647, y, 3.82, Math.PI / 2);
  // Kitchenette and an open refrigerator. A door motor operates the lid
  // independently of the cans on the shelves.
  block(0x9d7656, -6.03, y + 0.48, -0.91, 1.01, 0.96, 3.42);
  block(0xf1e1c0, -6.01, y + 1.015, -0.91, 1.15, 0.12, 3.52);
  const fc = at(s, pt(-4.1, 0, -4.0), yaw + turn);
  fc.block(0x9aa9a5, 0, y + 1.12, -0.58, 1.38, 2.24, 0.084);
  for (const side of [-1, 1]) fc.block(0xc5c8bf, side * 0.64, y + 1.12, -0.06, 0.095, 2.24, 1.11);
  for (const h of [0.045, 0.56, 1.08, 1.6, 2.187])
    fc.block(0xe0dec8, 0, y + h, -0.08, 1.35, 0.077, 1.05);
  s.fridge = s.door(fc.pt(0, y + 0.026, 0.552), fc.yaw, 1.33, false, 2.149, 'fridge');
  fc.prop('soda', -0.19, y + 1.12, 0.1);
  fc.prop('soda', 0.18, y + 0.6, 0.11);
  prop('table', -3.57, y, -2.04);
  prop('chair', -2.43, y, -2.11, -Math.PI / 2);
  prop('chair', -4.65, y, -2.06, Math.PI / 2);
  prop('soda', -3.75, y + 0.82, -2.22);
  prop('pot', -3.334, y + 0.82, -1.864);
  // Stacked laundry by the garden entrance.
  const laundry = at(s, pt(1.4, 0, -5.991), yaw);
  laundry.block(0xeeeae2, 0, y + 1.073, 0, 1.055, 2.146, 1.016);
  laundry.block(0xe6ded1, -0.61, y + 1.411, -0.016, 0.135, 2.818, 1.208);
  s.art('laundry', laundry.pt(0, y, 0.514), yaw);
  block(0xede1bf, 2.5, y + 1.38, -2.97, 0.155, 2.76, 4.68);
  block(0xede1bf, 2.77, y + 1.38, 1.48, 0.18, 2.76, 2.52);
  prop('sofa', 4.31, y, 0.34, Math.PI / 2);
  prop('stool', 4.89, y, -1.43);
  prop('ball', 3.4, y, -1.82);
}
// Convex plates preserve the clipped corners without covering the stairwell.
function plate(s, frame, outline, y, color, h = 0.15) {
  const coords = [];
  for (const [x, z] of outline) for (const dy of [0, -h]) coords.push(x, dy, z);
  s.shape(frame.pt(0, y, 0), R.ColliderDesc.convexHull(new Float32Array(coords)), frame.yaw);
  s.art('plate', frame.pt(0, y, 0), frame.yaw, { outline, h, color });
}
function upstairs(s, frame) {
  const { pt, block, prop, yaw } = frame;
  const half = W / 2;
  const hull = octagon(A, 0).map(([x, , z]) => [x, z]);
  plate(s, frame, hull, floor, 0xb2a38e, floor);
  for (const side of [-1, 1]) {
    const x = side === -1 ? 0.61 : 2.3;
    const end = half * side;
    const outline = [
      [x, -A],
      [end, -A],
      [A * side, -half],
      [A * side, half],
      [end, A],
      [x, A],
    ];
    plate(s, frame, outline, deck, 0x9a6949);
  }
  block(0x9a6949, 1.455, deck - 0.075, 4.56, 1.69, 0.15, 4.14);
  block(0x9a6949, 1.455, deck - 0.075, -4.65, 1.69, 0.15, 3.96);
  slope(s, frame, 1.455, -0.037, 1.69, 5.39, floor, deck, 17);
  for (let x of [0.59, 2.32]) {
    block(0xead5b1, x, 1.59, -0.04, 0.115, 2.75, 5.36);
    block(0x73482c, x, deck + 0.93, -0.055, 0.108, 0.111, 5.35);
    for (let i = -10; i <= 10; i++)
      block(0x513727, x, deck + 0.45, -0.07 + 0.257 * i, 0.044, 0.9, 0.043, false);
  }
  block(0x73482c, 1.45, deck + 0.93, 2.53, 1.82, 0.108, 0.106);
  // An open sitting area, a bedroom and tall doors to the deck.
  prop('sofa', -2.32, deck, -1.18, 0, { color: 0xe6dcc9 });
  prop('cushion', -3.045, deck + 0.541, -1.103, -0.095);
  prop('table', -2.28, deck, 0.54);
  prop('chair', -4.06, deck, 0.9, Math.PI / 2);
  prop('pot', -5.7, deck, -1.87);
  prop('soda', -2.27, deck + 0.82, 0.65);
  block(0x667c74, -2.21, deck + 0.012, 0.425, 4.8, 0.022, 4.4, false);
  block(0x5a4031, -2.52, deck + 0.35, 4.46, 2.24, 0.67, 0.7);
  s.tv = prop('tv', -2.51, deck + 0.725, 4.457, Math.PI, { on: false });
  block(0x8d725a, -2.51, deck + 0.694, 4.466, 2.337, 0.059, 0.782);
  for (let k of [-1, 0, 1]) {
    block(0x89664b, -2.51 + k * 0.71, deck + 0.372, 4.097, 0.654, 0.513, 0.043, false);
    block(0x362b27, -2.51 + k * 0.71, deck + 0.518, 4.064, 0.187, 0.037, 0.039, false);
  }
  block(0xbaa98b, 2.97, deck + 1.39, 1.39, 1.24, 2.78, 0.14);
  block(0x64332c, 4.51, deck + 0.231, -0.21, 1.91, 0.46, 2.43);
  block(0xf3e5cb, 4.51, deck + 0.54, -0.21, 1.91, 0.24, 2.43);
  block(0x243047, 4.51, deck + 0.676, 0.087, 1.94, 0.085, 1.94, false);
  for (const x of [4.06, 4.98])
    prop('cushion', x, deck + 0.723, -1.109, 0, { dim: [0.794, 0.174, 0.467], color: 0xfef5d9 });
  for (let j = 0; j < 9; j++)
    block(0xced3cb, 3.582 + j * 0.232, deck + 0.722, 0.086, 0.024, 0.008, 1.94, false);
  for (let j = 0; j < 9; j++)
    block(0xb7c7c6, 4.51, deck + 0.72, -0.83 + j * 0.22, 1.93, 0.009, 0.034, false);
  // Rafters and skylights sit under the conical roof.
  for (let i = 0; i < 8; i++) {
    const r = at(s, pt(0, 0, 0), yaw + (i + 0.5) * turn);
    const rotation = rotate(r.yaw).multiply(axis(0.28));
    s.art('box', r.pt(0, 6.51, 4.953), rotation, { color: trim, d: [0.156, 0.237, 5.295] });
  }
  s.art('lanternRoof', pt(0, 0, 0), yaw);
  const roofHull = [...octagon(A + 0.43, eaves - 0.04), ...octagon(2.32, 7.55)];
  // Solid sloping panels leave the vault open when seen from below.
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8,
      verts = [];
    for (let id of [i, j, i + 8, j + 8]) {
      const [x, y, z] = roofHull[id];
      verts.push(x, y, z, x, y - 0.116, z);
    }
    s.shape(pt(0, 0, 0), R.ColliderDesc.convexHull(new Float32Array(verts)), yaw);
  }
  s.shape(pt(0, 8, 0), R.ColliderDesc.cylinder(0.54, 2.45), yaw);
}
export function cedarHome(s) {
  const [x, z] = s.geo.home,
    center = v(x, 0, z);
  const frame = at(s, center, homeYaw);
  s.homePoint = center;
  s.homeYaw = homeYaw;
  for (let i = 0; i < 8; i++) {
    const yaw = homeYaw + i * turn;
    const f = at(s, local(center, yaw)(0, 0, A), yaw);
    facade(s, f, i, false);
    facade(s, f, i, true);
    f.block(trim, -W * 0.5, 3.08, 0, 0.117, 5.8, 0.176, false);
    f.block(honey, 0, eaves - 0.06, 0.29, W + 0.33, 0.124, 0.593, false);
  }
  upstairs(s, frame);
  balcony(s, center);
  downstairs(s, frame);
  // Align the coupe with the driveway, leaving a clear sightline to the porch.
  s.spawn = v(217.3, 1, -598.37);
  s.spawnYaw = -1.39;
  s.spawnPitch = 0.063;
  s.car(v(223.91, 0.72, -602.5), 1.87, 0x089d9f, 'own');
  s.parcel = s.prop('parcel', v(218.53, 0.01, -599.33), -0.32, { mission: 'parcel' });
  s.prop('ball', v(220.62, 0, -597.06));
  s.prop('bin', v(232.42, 0, -610.0), 1.86);
  s.prop('cooler', v(231.13, 0, -596.15), -0.31);
  s.prop('cone', v(234.05, 0, -609.82));
  s.prop('mailbox', v(199.63, 0, -592.01), -1.01);
  s.prop('bench', v(263.14, 0, -599.37), -1.61);
  s.prop('chair', v(264.12, 0, -601.72), -0.84);
  s.prop('pot', v(237.39, 0.01, -599.38));
  const stones = [
    [201.9, -610, 286, -622],
    [204, -593.94, 213, -595.87],
    [213, -595.87, 216.2, -596.23],
    [217.8, -581.6, 285.9, -593.3],
    [205, -603, 212, -605],
    [212, -605, 216, -605.3],
    [200, -591.67, 217.65, -582.04],
  ];
  for (const [a, b, c, d] of stones) {
    const pt = v((a + c) * 0.5, 0.393, (b + d) * 0.5),
      len = Math.hypot(a - c, b - d),
      yaw = Math.atan2(b - d, c - a);
    s.fix(pt, [len, 0.791, 0.61], yaw);
    s.art('fieldstone', pt, yaw, { len });
  }
  const rnd = random(452);
  for (const [x, z, h] of [
    [237.65, -603.24, 5.17],
    [238.69, -600.02, 2.533],
    [256, -615, 9.38],
    [228.26, -611.45, 6.24],
    [273, -593.33, 7.21],
    [265, -614, 7.5],
    [216, -609, 5.44],
  ]) {
    s.art('pine', v(x, 0, z), rnd() * 6.28, { h, shade: rnd.pick([0x274f35, 0x396541, 0x315944]) });
    s.shape(v(x, h * 0.365, z), R.ColliderDesc.cylinder(h * 0.365, h * 0.049));
  }
  for (let [x, z, size] of [
    [237.86, -598.12, 0.72],
    [235, -599.77, 0.66],
    [242.26, -596.07, 0.795],
    [246.35, -594.35, 0.92],
    [253.6, -593.48, 0.89],
    [254, -610.06, 0.99],
    [242, -611.87, 0.793],
    [207, -594.27, 1.25],
    [209, -602.83, 1.039],
    [223, -594.01, 0.92],
    [227.92, -593, 1.209],
    [210.24, -611.6, 1.441],
    [249, -614.43, 1.529],
    [250.52, -615.61, 1.799],
    [269.83, -615.91, 1.516],
  ]) {
    s.art('garden', v(x, 0, z), rnd() * 6.28, { r: size });
    s.shape(v(x, 0.338 * size, z), R.ColliderDesc.ball(0.583 * size));
  }
  // Low woodland understorey behind the walls.
  for (const [a, b, c, d] of [
    [205, -611, 277, -622],
    [231, -591, 268, -597],
    [277, -618, 280, -597],
  ]) {
    const n = Math.floor(Math.hypot(c - a, d - b) / 1.73);
    for (let i = 0; i < n; i++) {
      const p = v(a + ((c - a) * i) / n, 0, b + ((d - b) * i) / n),
        h = rnd.range(1.11, 2.388);
      if (s.groundAt(p) === 'road' || p.distanceTo(center) < 10.24) continue;
      s.art('garden', p, rnd() * 6.28, { r: h, bush: true });
      s.shape(p.clone().setY(p.y + h * 0.352), R.ColliderDesc.ball(0.61 * h));
    }
  }
  for (const [x, z, r] of [
    [211, -595.6, 1.56],
    [210, -601.98, 1.4],
    [204.97, -600.42, 1.26],
    [205, -594.01, 1.46],
    [208, -594.62, 1.11],
    [215.2, -595.77, 1.296],
    [235, -597, 0.89],
    [241.42, -595.47, 1.146],
    [245.7, -593.8, 1.117],
    [237.38, -596.91, 0.831],
    [235.8, -599.32, 0.826],
    [256.45, -597.68, 0.875],
    [257.12, -608.01, 1.013],
    [254.93, -606.31, 0.7],
    [253, -595, 1],
    [258, -599, 0.9],
    [227, -591, 0.75],
    [266, -608, 1],
  ]) {
    s.art('grassClump', v(x, 0, z), rnd() * 6.28, { r });
  }
  for (let [x, z, h] of [
    [212, -605.3, 12.6],
    [222, -592, 9.9],
    [208, -613, 13],
    [230, -616, 12],
    [231, -590.1, 10.9],
    [248.3, -591.5, 7.9],
    [257, -617, 11.7],
    [272, -610, 9.3],
    [215.6, -595.84, 11.62],
    [203.76, -604.2, 12.58],
    [238, -617, 13.8],
    [245, -619.2, 12.64],
    [262, -618.93, 14.12],
    [279.41, -600.1, 12.95],
    [270.48, -593.2, 11.72],
    [283, -612, 13.42],
  ]) {
    s.fix(v(x, h * 0.254, z), [h * 0.041, h * 0.53, h * 0.041]);
    s.art('oak', v(x, 0, z), rnd() * 6.28, {
      h,
      shade: rnd.pick([0x4b713c, 0x5f7c3a, 0x365f45, 0x527a32]),
    });
  }
  for (let [x, z, r] of [
    [265, -604, 1.63],
    [259, -605, 1.39],
    [256, -599, 0.54],
    [257, -611, 1.12],
    [277, -603, 0.98],
  ]) {
    s.art('granite', v(x, 0, z), rnd() * 6.28, { r });
    s.shape(v(x, -0.45 * r, z), R.ColliderDesc.ball(0.87 * r));
  }
}

export function cedarDetail(m, e, rnd, far) {
  m.at(e.p, e.yaw);
  switch (e.kind) {
    case 'oak':
      if (far) {
        m.box(0x584636, 0, e.h * 0.269, 0, e.h * 0.07, e.h * 0.542, e.h * 0.07);
        m.blob(e.shade, 0, e.h * 0.725, 0, e.h * 0.493, e.h * 0.342, e.h * 0.469);
      } else maple(m, e.h, e.shade, rnd, true);
      break;
    case 'pine':
      spruce(m, e.h, e.shade, rnd, far);
      break;
    case 'garden':
      if (far) m.blob(0x51733b, 0, e.r * 0.491, 0, e.r, e.r * 0.64, e.r);
      else hydrangea(m, 0, 0, rnd, e.r, !e.bush);
      break;
    case 'laundry':
      if (far) return;
      for (const y of [0.518, 1.566]) {
        m.box(0xe1e0d6, 0, y, 0.026, 0.998, 0.981, 0.058);
        m.box(0xc5c6bd, 0, y + 0.352, 0.092, 0.978, 0.159, 0.078);
        m.tube(0x868a8b, 0, y - 0.063, 0.08, 0.322, 0.073, 18, axis(Math.PI / 2));
        m.tube(0x374656, 0, y - 0.063, 0.124, 0.259, 0.025, 18, axis(Math.PI / 2));
        m.tube(0xf8f4dd, 0.311, y + 0.352, 0.153, 0.061, 0.067, 8, axis(Math.PI / 2));
        m.box(dark, -0.266, y + 0.352, 0.14, 0.321, 0.068, 0.047);
      }
      break;
    case 'entryDetail':
      if (!far) {
        m.tube(0xeeead8, 2.254, 1.515, 0.278, 0.169, 1.864, 8, undefined, 0.141);
        m.tube(0x805c3d, 2.254, 0.498, 0.274, 0.025, 1.004, 6);
      }
      break;
    case 'cladding': {
      if (far) return;
      const { w, ox, cut, h, head, base } = e;
      // Pale plaster on the inside, cedar outside, with the same open reveal.
      const inside = (x0, x1, y0, y1) => {
        if (x1 <= x0 || y0 >= y1) return;
        m.face(0xf6ebd8, [x0, y0, -0.197], [x0, y1, -0.197], [x1, y1, -0.197], [x1, y0, -0.197]);
        if (y0 === 0) m.box(0xf3dfbb, (x0 + x1) / 2, 0.072, -0.218, x1 - x0, 0.144, 0.05);
      };
      inside(-w * 0.5, ox - cut * 0.5, 0, h);
      inside(ox + cut * 0.5, w * 0.5, 0, h);
      inside(ox - cut * 0.5, ox + cut * 0.5, 0, base);
      inside(ox - cut * 0.5, ox + cut * 0.5, head, h);
      for (let i = 0; i < 36; i++) {
        const x = w * ((i + 0.5) / 36 - 0.5),
          inside = Math.abs(x - ox) < cut * 0.5;
        const c = shade(cedar, rnd.range(0.814, 1.06));
        if (!inside) m.box(c, x, h * 0.5, 0, 0.122, h, 0.014);
        else {
          if (base > 0.01) m.box(c, x, base / 2, 0, 0.122, base, 0.017);
          m.box(c, x, (head + h) / 2, 0, 0.122, h - head, 0.017);
        }
      }
      break;
    }
    case 'plate': {
      const top = e.outline.map(([x, z]) => [x, 0, z]);
      const bottom = e.outline.map(([x, z]) => [x, -e.h, z]);
      m.face(e.color, ...top);
      m.face(0xefe0c4, ...bottom);
      top.forEach((p, i) => m.face(trim, p, top.at(i - 1), bottom.at(i - 1), bottom[i]));
      break;
    }
    case 'lanternRoof': {
      const tier = (r1, y1, r2, y2, c) => {
        const a = octagon(r1, y1),
          b = octagon(r2, y2);
        for (let i = 0; i < 8; i++) {
          const j = (i + 1) % 8;
          m.face(shade(c, 1 - 0.016 * (i % 3)), a[i], a[j], b[j], b[i]);
          if (!far) m.rod(dark, a[i], b[i], 0.032, 4);
        }
      };
      tier(7.21, 5.934, 7.21, 6.111, honey);
      if (far) tier(7.21, 6.111, 2.33, 7.55, roof);
      else {
        // On four facets the roof and ceiling share a skylight opening.
        const slope = (7.55 - 6.111) / (7.21 - 2.33);
        const height = (z) => 7.55 - slope * (z - 2.33);
        const span = (z) => z * Math.tan(turn / 2);
        for (let i = 0; i < 8; i++) {
          m.at(e.p, e.yaw + i * turn);
          function panel(a, b, side = 0) {
            for (const layer of [0, 0.156]) {
              const row = (z) => [
                [side === 1 ? 0.527 : -span(z), height(z) - layer, z],
                [side === -1 ? -0.527 : span(z), height(z) - layer, z],
              ];
              const [p, q] = row(a),
                [r, t] = row(b);
              m.face(layer ? 0xfffaeb : roof, p, r, t, q);
            }
          }
          if (i % 2) panel(2.33, 7.21);
          else {
            panel(2.33, 3.63);
            panel(3.63, 5.15, -1);
            panel(3.63, 5.15, 1);
            panel(5.15, 7.21);
            const q = axis(Math.atan(slope));
            for (let k of [-1, 1]) {
              m.box(0xebdfcb, 0.539 * k, height(4.39) - 0.079, 4.39, 0.085, 0.25, 1.72, q);
              const z = 4.39 + 0.778 * k;
              m.box(0xe4d9c6, 0, height(z) - 0.079, z, 1.152, 0.25, 0.096, q);
            }
            m.box(0x6f5841, 0, height(4.39), 4.39, 0.038, 0.051, 1.61, q);
          }
          m.rod(dark, [-span(7.21), 6.11, 7.21], [-span(2.33), 7.55, 2.33], 0.031, 4);
        }
        m.at(e.p, e.yaw);
      }
      tier(2.33, 7.221, 2.33, 8.49, 0x9b6031);
      tier(2.331, 7.188, 2.331, 7.301, trim);
      tier(2.67, 8.414, 2.67, 8.55, honey);
      tier(2.67, 8.55, 0.25, 9.18, roof);
      if (!far) tier(2.61, 8.431, 0.22, 9.053, 0xfaefd6);
      m.tube(dark, 0, 9.167, 0, 0.5, 0.05, 8);
      m.box(0xaa7350, 0.07, 9.19, 0.27, 1.08, 0.87, 0.63);
      for (const x of [-0.162, 0.231]) {
        m.tube(0x49454c, x, 9.73, 0.268, 0.104, 0.34, 9);
        m.tube(0x313238, x, 9.92, 0.268, 0.167, 0.075, 10);
      }
      for (let i = 0; i < 8; i += 2) {
        const yaw = i * turn + e.yaw;
        m.at(e.p, yaw);
        m.box(glassInk, 0, 7.96, 2.35, 0.91, 0.39, 0.053);
        m.box(dark, 0, 8.19, 2.42, 1.03, 0.11, 0.28, axis(0.31));
      }
      break;
    }
    case 'fieldstone': {
      if (far) {
        m.box(0x8d8b7b, 0, 0, 0, e.len, 0.77, 0.6);
        return;
      }
      m.box(0x534b42, 0, -0.045, 0, e.len, 0.698, 0.46);
      for (let layer = 0; layer < 4; layer++) {
        let x = -e.len / 2;
        while (x < e.len / 2) {
          const len = rnd.range(0.33, 0.82);
          m.blob(
            rnd.pick([0x73756b, 0x948f82, 0x827975, 0xb0aa96, 0x68675d]),
            x + len * 0.5,
            -0.32 + layer * 0.217,
            rnd.range(-0.04, 0.04),
            len * 0.745,
            0.191,
            0.425,
            axis(0, rnd.range(-0.14, 0.14), rnd.range(-0.07, 0.07))
          );
          x += len;
        }
      }
      break;
    }
    case 'parasol':
      m.tube(dark, 0, 1.5, 0, 0.04, 3, 6);
      m.tube(0xb32f2f, 0, 1.87, 0, 0.274, 1.8, 10, undefined, 0.11);
      m.tube(0xe45845, 0, 1.16, 0, 0.295, 0.17, 10, undefined, 0.86);
      m.tube(0xcd8440, 0, 2.956, 0, 0.072, 0.155, 7);
      break;
    case 'granite':
      m.blob(0x9e9d96, 0, -e.r * 0.205, 0, e.r, 0.62 * e.r, 0.82 * e.r, axis(0.21, 0.28, 0.17), 1);
      break;
    case 'grassClump':
      grass(m, e.r, rnd, far);
      break;
  }
}
