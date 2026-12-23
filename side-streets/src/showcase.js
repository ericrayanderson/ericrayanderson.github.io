// Shop windows are cutouts drawn into the building's existing glass batch.
// No transparent geometry, texture downloads or per-item draw calls.
import { shade } from './model.js';

const dyes = [0xe5d8b8, 0xd88f85, 0x527185, 0xe1b668, 0x728d89, 0x324764, 0x9c4e49, 0xd0dce2];
const bronze = 0x9a7758,
  wrought = 0x343533;
const shelf = 0x926a4e;

export function showcase(m, x, width, top, type, rnd) {
  const W = width - 0.3;
  const upper = top - 0.7;
  if (W < 0.34 || upper < 1.138) return;
  const patch = (c, u, y, w, h, z = 0.252) => {
    const l = x + u - w * 0.5,
      r = x + u + w * 0.5;
    m.pane(c, [l, y, z], [r, y, z], [r, y + h, z], [l, y + h, z]);
  };
  // Tapered panels for sleeves, shades, ceramic glazes and picture mounts.
  const taper = (c, u, y, a, b, h, delta = 0, z = 0.261) => {
    m.pane(
      c,
      [x + u - a / 2, y, z],
      [x + u + a / 2, y, z],
      [x + u + delta + b / 2, y + h, z],
      [x + u + delta - b / 2, y + h, z]
    );
  };
  const shadeLight = (u, drop) => {
    patch(bronze, u, upper - drop, 0.018, drop);
    taper(0xf4d998, u, upper - drop - 0.097, 0.216, 0.092, 0.099);
    patch(0xffefb4, u, upper - drop - 0.117, 0.192, 0.027, 0.271);
  };
  // A dark sill and the warm shop lights make the depth legible from the car.
  patch(0x59483f, 0, 0.615, W, 0.126, 0.246);
  if (W > 2.42) {
    for (const k of [-1, 1]) shadeLight(k * W * 0.256, rnd.range(0.093, 0.288));
  } else shadeLight(0, 0.173);
  if (type === 'glasses') {
    const n = Math.max(1, Math.floor(W / 0.634));
    for (let i = 0; i < n; i++) {
      const u = W * ((i + 0.5) / n - 0.5),
        w = Math.min(0.506, (W / n) * 0.85);
      const rows = upper > 2.04 ? 4 : 3;
      patch(0x9b9482, u, 0.705, w, 0.239 * rows + 0.132, 0.25);
      for (let j = 0; j < rows; j++) {
        const y = 0.812 + j * 0.239;
        const color = rnd.pick([0x394551, 0x553d33, 0x4d625c, 0x2c2725, 0x523343]);
        patch(bronze, u, y + 0.074, w * 0.84, 0.021);
        for (const k of [-1, 1]) {
          taper(color, u + k * w * 0.216, y, w * 0.225, w * 0.342, 0.092);
          taper(shade(color, 1.97), u + k * w * 0.216, y + 0.08, w * 0.32, w * 0.34, 0.03);
        }
      }
    }
    return;
  }
  if (type === 'clothes' && W > 1.01 && rnd() < 0.347) {
    // Folded sweatshirts on display tables between the hanging racks.
    for (let k of [-1, 1]) patch(bronze, k * W * 0.345, 0.694, 0.046, 0.353);
    patch(shelf, 0, 0.986, W * 0.81, 0.113);
    for (let k = -1; k <= 1; k++) {
      const n = rnd() < 0.43 ? 3 : 5;
      for (let j = 0; j < n; j++) {
        const c = shade(rnd.pick(dyes), 0.73);
        const w = Math.min(W * 0.211, 0.562);
        const u = W * k * 0.25 + rnd.range(-0.025, 0.025);
        patch(c, u, 1.102 + 0.085 * j, w, 0.079, 0.264);
        patch(shade(c, 1.41), u, 1.167 + 0.085 * j, w, 0.015, 0.269);
      }
    }
    return;
  }
  if (type === 'clothes' && upper > 1.805) {
    const n = Math.min(5, Math.max(1, Math.floor(W / 0.61)));
    const dw = Math.min(W / n, 0.828);
    const hang = Math.min(upper - 0.376, 2.149);
    patch(bronze, 0, hang, W, 0.032, 0.249);
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * dw;
      const dy = Math.min(0.95, (hang - 0.784) * 0.74);
      const dress = rnd() < 0.35;
      const color = shade(rnd.pick(dyes), 0.744);
      const ww = Math.min(dw * 0.607, 0.457);
      patch(bronze, u, hang - 0.161, 0.012, 0.166);
      taper(0xc19764, u, hang - 0.158, ww * 1.023, 0.055, 0.109);
      taper(color, u, hang - dy * 0.504, ww * 0.846, ww, dy * 0.389, 0, 0.267);
      taper(color, u, hang - dy, ww * (dress ? 1.201 : 0.896), ww * 0.846, dy * 0.497, 0, 0.267);
      for (const side of [-1, 1]) {
        taper(
          shade(color, 0.835),
          u + ww * 0.626 * side,
          hang - dy * 0.438,
          ww * 0.291,
          ww * 0.193,
          dy * 0.296,
          -ww * 0.212 * side,
          0.269
        );
      }
      taper(0x493e36, u, hang - dy * 0.234, 0, ww * 0.382, dy * 0.135, 0, 0.274);
      if (!dress && rnd() < 0.4)
        for (let k = 0; k < 3; k++)
          patch(0xe6dfc5, u, hang - dy * (0.581 + k * 0.15), ww * 0.876, 0.031, 0.275);
    }
    return;
  }
  if (type === 'gallery' && W > 1.057) {
    const w = Math.min(0.8, W * 0.425, (upper - 1.04) * 0.856);
    for (const k of [-1, 1]) {
      const u = W * k * 0.238,
        y = 0.75 + rnd() * 0.101;
      patch(0x5c4033, u, y, w, w * 0.991, 0.25);
      patch(0xd0c3a7, u, y + 0.043, w - 0.089, w * 0.884, 0.254);
      patch(k === 1 ? 0x587381 : 0x879793, u, y + w * 0.149, w * 0.721, w * 0.684, 0.258);
      patch(0x33465b, u, y + w * 0.149, w * 0.721, w * 0.205, 0.262);
      taper(0xe8dbb8, u, y + w * 0.355, w * 0.453, 0, w * 0.382, w * 0.098, 0.266);
      patch(wrought, u + w * 0.097, y + w * 0.319, 0.014, w * 0.424, 0.269);
      taper(0x874a42, u, y + w * 0.256, w * 0.432, w * 0.521, w * 0.076, 0, 0.271);
    }
    return;
  }
  if (type === 'cafe') {
    const n = Math.max(1, Math.floor(W / 0.635));
    patch(shelf, 0, 0.924, W, 0.107);
    patch(shade(shelf, 0.67), 0, 0.7, W, 0.23);
    for (let i = 0; i < n; i++) {
      const u = W * ((i + 0.5) / n - 0.5);
      taper(0xc7c1ae, u, 1.035, 0.101, 0.14, 0.132);
      patch(0x6a6553, u, 1.163, 0.126, 0.016, 0.266);
      patch(0x929b7f, u - 0.122, 1.023, 0.066, 0.197);
      patch(0xe0c79a, u - 0.122, 1.212, 0.034, 0.11);
    }
    return;
  }
  const levels = upper > 2.06 && type === 'sweets' ? 3 : upper > 1.69 ? 2 : 1;
  for (let j = 0; j < levels; j++) {
    const y = 0.72 + j * 0.389;
    const n = Math.min(7, Math.max(1, Math.floor(W / (type === 'sweets' ? 0.336 : 0.427))));
    patch(shelf, 0, y - 0.048, W, 0.049);
    for (let i = 0; i < n; i++) {
      const c = shade(rnd.pick(dyes), 0.722),
        u = W * ((i + 0.5) / n - 0.5);
      const a = Math.min((W / n) * 0.691, 0.259),
        b = rnd.range(0.13, 0.232);
      if (type === 'sweets') {
        patch(c, u, y, a, b);
        patch(0xf2d8a9, u, y + b * 0.29, a * 0.966, b * 0.242, 0.265);
        taper(bronze, u, y + b, a * 1.09, a * 0.65, 0.069);
      } else {
        taper(c, u, y, a * 0.678, a, b * 0.73);
        taper(c, u, y + b * 0.73, a, a * 0.66, b * 0.355);
        patch(shade(c, 1.25), u, y + b * 1.083, a * 0.699, 0.03);
      }
    }
  }
}
