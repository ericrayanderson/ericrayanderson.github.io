import * as T from 'three';
import { v, distance, vec } from './math.js';
import { Model, axis, shade, labelTexture } from './model.js';
const black = 0x20232f,
  iron = 0x646877,
  wood = 0xa36243,
  pine = 0xcd9263,
  white = 0xf6ebd1;
const rx = axis(Math.PI / 2),
  ry = axis(0, Math.PI / 2),
  rz = axis(0, 0, Math.PI / 2);
export function propModel(obj) {
  const m = new Model();
  const [w, h, d] = obj.dim || [];
  const b = (...args) => m.box(...args);
  const t = (...args) => m.tube(...args);
  switch (obj.kind) {
    case 'bollard':
      t(black, 0, -0.504, 0, 0.142, 0.038, 8);
      t(0xf7ac19, 0, 0, 0, 0.049, 1.036, 8);
      for (let i = 0; i < 2; i++) t(white, 0, 0.37 - i * 0.197, 0, 0.051, 0.087, 8);
      break;
    case 'bicycle': {
      const color = obj.color || 0xae402e;
      for (const k of [-1, 1]) {
        const z = 0.54 * k;
        m.ring(black, 0, -0.204, z, 0.309, 0.031, ry, 18);
        m.ring(0xb3b3ad, 0, -0.204, z, 0.279, 0.014, ry, 18);
        t(iron, 0, -0.204, z, 0.034, 0.138, 7, rz);
        for (let j = 0; j < 6; j++) {
          const y = Math.sin(j * 0.524) * 0.282,
            dz = Math.cos(j * 0.524) * 0.282;
          m.rod(0xa8aaa7, [0, -0.204 - y, z - dz], [0, -0.204 + y, z + dz], 0.005, 3);
        }
        m.rod(color, [0.062 * k, -0.204, -0.54], [0.03 * k, 0.238, -0.434], 0.022);
        m.rod(color, [0.06 * k, -0.204, 0.54], [0.027 * k, 0.25, 0.183], 0.018);
        m.rod(color, [0.06 * k, -0.204, 0.54], [0.033 * k, -0.22, 0.096], 0.017);
        b(black, 0.139 * k, -0.224 + 0.135 * k, 0.096, 0.128, 0.035, 0.071);
        m.rod(iron, [0.044 * k, -0.222, 0.096], [0.09 * k, -0.224 + 0.135 * k, 0.096], 0.015);
        b(black, 0.248 * k, 0.474, -0.427, 0.123, 0.043, 0.044);
      }
      m.rod(color, [0, -0.223, 0.096], [0, 0.223, -0.432], 0.036);
      m.rod(color, [0, 0.236, 0.182], [0, 0.248, -0.437], 0.028);
      m.rod(color, [0, -0.223, 0.096], [0, 0.325, 0.211], 0.027);
      m.rod(iron, [0, 0.15, -0.471], [0, 0.471, -0.394], 0.023);
      m.rod(iron, [0, -0.106, 0.087], [-0.174, -0.531, 0.125], 0.018);
      t(iron, 0, 0.471, -0.413, 0.018, 0.574, 6, rz);
      t(black, 0.044, -0.214, 0.096, 0.092, 0.04, 10, rz);
      m.blob(0x502921, 0, 0.36, 0.219, 0.101, 0.051, 0.17, undefined, 1);
      b(0xe53e35, 0, 0.305, 0.341, 0.059, 0.037, 0.041);
      break;
    }
    case 'icecream':
      t(0xe5a159, 0, -0.051, 0, 0.034, 0.19, 12, undefined, 2.18);
      for (let i = 0; i < 4; i++)
        m.ring(0xffc17c, 0, -0.115 + i * 0.039, 0, 0.041 + i * 0.008, 0.0035, rx, 12);
      m.blob(obj.color, 0, 0.066, 0, 0.079, 0.084, 0.079, undefined, 2);
      for (let i = 0; i < 7; i++)
        m.blob(obj.color, 0.057 * Math.sin(i * 0.898), 0.047, 0.057 * Math.cos(i * 0.898), 0.026);
      break;
    case 'volleyball':
      m.blob(0xfffbeb, 0, 0, 0, 0.105, 0.105, 0.105, undefined, 2);
      for (const side of [-1, 1]) {
        m.ring(0xf7b52e, 0, side * 0.041, 0, 0.091, 0.012, rx, 22);
        m.ring(0x244fa5, 0, side * 0.063, 0, 0.077, 0.012, rx, 22);
        m.ring(0x28549a, side * 0.024, 0, 0, 0.1, 0.004, ry, 22);
      }
      break;
    case 'ball':
      m.blob(0xe55d21, 0, 0, 0, 0.122, 0.122, 0.122, undefined, 2);
      for (let q of [undefined, rx, ry]) m.ring(0x351d19, 0, 0, 0, 0.121, 0.0043, q, 24);
      for (let side of [-1, 1]) m.ring(0x351d19, 0, side * 0.075, 0, 0.0965, 0.0032, rx, 20);
      break;
    case 'parcel':
      b(0xd99b59, 0, 0, 0, w, h, d);
      b(0xefbe7b, 0, 0, 0, 0.089, h + 0.005, d + 0.005);
      b(white, 0.091, h / 2 + 0.004, 0.035, 0.21, 0.006, 0.135);
      for (let i = 0; i < 5; i++)
        b(black, 0.065 + 0.017 * i, h / 2 + 0.008, 0.063, 0.008, 0.003, 0.052);
      for (let side of [-1, 1]) {
        b(0xad6640, 0.122, 0, side * (d / 2 + 0.006), 0.122, 0.11, 0.011);
        b(black, 0, 0.01, side * (d / 2 + 0.004), 0.001, 0.13, 0.011);
      }
      break;
    case 'case':
      b(0x352f31, 0, 0, 0, w, h, d);
      b(0x917244, 0, 0, 0, w + 0.012, 0.019, d + 0.012);
      b(black, 0, 0.009, d / 2 + 0.04, 0.19, 0.024, 0.032);
      for (let side of [-1, 1]) {
        b(0xb49761, side * 0.19, 0, 0.222, 0.043, 0.071, 0.022);
        b(iron, side * 0.086, 0.009, 0.24, 0.018, 0.025, 0.054);
        b(0x716155, side * 0.23, 0.127, 0, 0.04, 0.011, d);
      }
      break;
    case 'crate':
      b(0x9b6545, 0, 0, 0, 0.88, 0.88, 0.88);
      for (let side of [-1, 1]) {
        for (let e of [-1, 1]) {
          b(pine, e * 0.409, side * 0.41, 0, 0.112, 0.1, 0.95);
          b(pine, e * 0.426, 0, side * 0.42, 0.085, 0.95, 0.095);
          b(pine, 0, e * 0.414, side * 0.433, 0.95, 0.103, 0.085);
        }
        b(0xc49060, 0, 0, side * 0.452, 0.121, 1.11, 0.042, axis(0, 0, 0.785));
        b(0xb88059, side * 0.449, 0, 0, 0.046, 1.09, 0.14, axis(0.785));
        b(0xc38b56, 0, side * 0.452, 0, 0.84, 0.047, 0.11);
      }
      break;
    case 'bin':
      b(0x24574a, 0, -0.478, 0, 0.59, 0.082, 0.67);
      for (let side of [-1, 1]) {
        b(0x24574a, 0.282 * side, 0.006, 0, 0.036, 0.89, 0.666);
        b(0x285849, 0, 0.006, 0.32 * side, 0.532, 0.89, 0.037);
        b(0x224d40, 0.291 * side, 0.398, 0, 0.052, 0.077, 0.671);
        b(0x224d40, 0, 0.398, side * 0.318, 0.57, 0.077, 0.051);
      }
      b(white, 0, 0.107, 0.342, 0.2, 0.24, 0.007);
      b(0x326d56, 0, 0.11, 0.35, 0.13, 0.041, 0.024, axis(0, 0, 0.6));
      break;
    case 'lid':
      b(0x487c5c, 0, 0, 0, 0.65, 0.07, 0.742);
      b(0x225042, 0, 0.04, 0.024, 0.37, 0.033, 0.61);
      b(0x21483e, 0, 0, -0.364, 0.521, 0.083, 0.102);
      b(black, 0, 0, 0.372, 0.279, 0.024, 0.031);
      break;
    case 'caster':
      t(black, 0, 0, 0, 0.109, 0.078, 12, rz);
      t(iron, 0, 0, 0, 0.048, 0.082, 8, rz);
      break;
    case 'soda':
      t(0xb12e21, 0, 0, 0, 0.046, 0.18);
      t(0xffcf4e, 0, 0.008, 0, 0.0465, 0.067);
      for (let side of [-1, 1]) t(0xbec7bd, 0, 0.088 * side, 0, 0.042, 0.013);
      break;
    case 'can':
      t(0xb2c8c6, 0, 0, 0, 0.144, 0.355);
      t(0xd55139, 0, 0, 0, 0.147, 0.234);
      for (let side of [-1, 1]) t(iron, 0, side * 0.171, 0, 0.15, 0.024);
      m.ring(iron, 0, 0.034, -0.033, 0.154, 0.009, axis(0.32));
      break;
    case 'pot':
      t(0xb6593d, 0, -0.087, 0, 0.142, 0.34, 9, undefined, 1.36);
      t(0xe48a5a, 0, 0.045, 0, 0.212, 0.074);
      t(0x5d422f, 0, 0.081, 0, 0.183, 0.025);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        m.blob(
          i % 2 ? 0x408050 : 0x728e45,
          0.113 * Math.sin(a),
          0.162,
          0.113 * Math.cos(a),
          0.088,
          0.18,
          0.073,
          axis(0, a, 0.61)
        );
      }
      break;
    case 'cone':
      b(0xfb6327, 0, -0.301, 0, 0.42, 0.077, 0.42);
      t(0xf9611f, 0, 0.018, 0, 0.178, 0.618, 10, undefined, 0.19);
      t(white, 0, 0.071, 0, 0.11, 0.113, 10, undefined, 0.75);
      t(black, 0, 0.325, 0, 0.023, 0.008, 9);
      break;
    case 'cooler':
      b(0xe45339, 0, -0.032, 0, 0.626, 0.369, 0.38);
      b(white, 0, 0.153, 0, 0.65, 0.112, 0.4);
      b(0xecdcb4, 0, 0.037, 0.192, 0.19, 0.07, 0.012);
      for (let side of [-1, 1]) b(black, side * 0.319, 0.015, 0, 0.043, 0.074, 0.192);
      break;
    case 'chair':
      if (obj.color) {
        b(obj.color, 0, -0.027, 0, 0.526, 0.067, 0.54);
        b(obj.color, 0, 0.224, -0.228, 0.516, 0.497, 0.051);
        for (let k of [-1, 1]) {
          b(black, k * 0.244, 0.232, -0.234, 0.031, 0.51, 0.039);
          b(black, k * 0.259, 0.166, 0, 0.035, 0.044, 0.51);
          for (let j of [-1, 1]) b(black, k * 0.237, -0.157, j * 0.222, 0.035, 0.654, 0.037);
        }
        break;
      }
      b(0xac6c44, 0, -0.028, 0, 0.53, 0.09, 0.54);
      for (let x of [-0.217, 0.217])
        for (let z of [-0.209, 0.209])
          b(0x744737, x, z < 0 ? 0 : -0.266, z, 0.071, z < 0 ? 0.98 : 0.427, 0.074);
      for (let y of [0.115, 0.272, 0.419]) b(wood, 0, y, -0.225, 0.49, 0.112, 0.051);
      break;
    case 'stool':
      t(0xb64937, 0, 0.205, 0, 0.24, 0.105);
      t(iron, 0, -0.029, 0, 0.033, 0.37);
      t(iron, 0, -0.226, 0, 0.209, 0.063);
      break;
    case 'table':
    case 'bench': {
      const carmine = obj.kind === 'bench';
      b(carmine ? 0x895337 : 0xbf8a61, 0, h / 2 - 0.055, 0, w, 0.11, d);
      for (let s of [-1, 1]) {
        if (carmine) b(0xc48956, 0, h / 2 + 0.008, s * 0.15, w, 0.037, 0.236);
        for (let z of [-1, 1])
          b(
            carmine ? slateColor : wood,
            s * (w / 2 - 0.11),
            -0.05,
            z * (d / 2 - 0.11),
            0.1,
            h - 0.1,
            0.1
          );
      }
      break;
    }
    case 'tv':
      b(0x2d3035, 0, 0.016, 0, 1.064, 0.789, 0.611);
      b(0x151a21, 0, -0.388, 0, 1.024, 0.076, 0.563);
      b(0x101216, -0.066, 0.022, 0.307, 0.849, 0.672, 0.044);
      b(0x29363d, -0.066, 0.023, 0.331, 0.797, 0.616, 0.011);
      for (let i = 0; i < 13; i++) b(0x15171d, 0.438, 0.291 - i * 0.021, 0.315, 0.118, 0.01, 0.027);
      for (let y of [-0.075, -0.183]) t(iron, 0.441, y, 0.334, 0.042, 0.045, 9, rx);
      b(0x90a881, 0.446, -0.294, 0.322, 0.04, 0.024, 0.011);
      break;
    case 'cushion': {
      const fabric = obj.color ?? 0xd5b07f;
      m.blob(fabric, 0, 0, 0, w * 0.565, h * 0.54, d * 0.55, axis(0.018, 0.01, 0), 1);
      b(fabric, 0, 0, 0, w * 0.912, h * 0.727, d * 0.901);
      b(shade(fabric, 0.84), 0, 0, 0, w * 0.925, 0.013, d * 0.919);
      break;
    }
    case 'sofa':
      b(obj.color ? shade(obj.color, 0.79) : 0x7e4741, 0, -0.237, 0, 2.15, 0.33, 0.85);
      for (let s of [-1, 1]) {
        b(obj.color || 0xb36c54, s * 0.484, -0.042, 0.072, 0.93, 0.201, 0.68);
        b(
          obj.color ? shade(obj.color, 0.96) : 0x9a5b4e,
          s * 0.49,
          0.23,
          -0.317,
          0.974,
          0.46,
          0.185,
          axis(-0.107)
        );
        b(obj.color ? shade(obj.color, 0.93) : 0xa26152, s * 0.988, 0.008, 0, 0.177, 0.367, 0.85);
      }
      break;
    case 'tire':
      m.ring(0x272831, 0, 0, 0, 0.259, 0.091, rx, 16);
      t(iron, 0, 0, 0, 0.208, 0.217, 12);
      for (let s of [-1, 1]) m.ring(black, 0, s * 0.076, 0, 0.273, 0.063, rx, 16);
      break;
    case 'barrel':
      t(0xc8523b, 0, 0, 0, 0.331, 0.962, 12);
      for (let y of [-0.458, -0.16, 0.16, 0.458]) t(0x773434, 0, y, 0, 0.348, 0.048, 12);
      t(iron, 0.181, 0.482, 0, 0.053, 0.028);
      break;
    case 'plank':
      b(pine, 0, 0, 0, w, h, d);
      break;
    case 'mailbox':
      b(pine, 0, -0.119, 0, 0.117, 1.045, 0.117);
      b(wood, 0, 0.244, 0.067, 0.124, 0.112, 0.72);
      b(0x2d404e, 0, 0.424, 0, 0.386, 0.263, 0.574);
      t(0x3e5060, 0, 0.449, 0, 0.194, 0.578, 10, rx);
      b(0x243042, 0, 0.413, 0.296, 0.35, 0.199, 0.035);
      b(0xded5bb, 0, 0.483, 0.322, 0.108, 0.037, 0.019);
      b(0xed4235, 0.204, 0.53, 0.068, 0.021, 0.274, 0.022);
      b(0xef4236, 0.204, 0.651, 0.145, 0.031, 0.092, 0.153);
      break;
    case 'barricade': {
      const yellow = 0xe8b52e;
      b(0xd6a025, 0, -0.381, 0, 1.91, 0.149, 0.585);
      b(yellow, 0, -0.245, 0, 1.898, 0.142, 0.554);
      b(yellow, 0, 0.196, 0, 1.853, 0.519, 0.273);
      for (const k of [-1, 1]) {
        b(yellow, 0, -0.111, 0.207 * k, 1.871, 0.221, 0.074, axis(k * 0.813));
        b(0xebe3b7, 0.663 * k, 0.251, 0, 0.204, 0.094, 0.287);
        b(0x685236, 0.343 * k, -0.394, 0, 0.267, 0.113, 0.591);
      }
      t(0xb2851f, 0, 0.459, 0, 0.092, 0.019);
      break;
    }
    case 'crossing':
      b(0x30342d, 0, -0.599, 0, 0.411, 0.071, 0.453);
      b(0xd8dc3c, 0, 0.002, 0, 0.326, 1.26, 0.085);
      b(white, 0, 0.076, 0, 0.267, 0.818, 0.092);
      for (let k of [-1, 1]) {
        const z = k * 0.054;
        b(0x2c3a37, 0, 0.112, z, 0.056, 0.168, 0.018, axis(0, 0, -0.21));
        m.blob(0x26312f, 0.037, 0.239, z, 0.044, 0.044, 0.015);
        for (let sign of [-1, 1]) {
          b(0x273232, sign * 0.045, -0.045, z, 0.033, 0.182, 0.013, axis(0, 0, sign * 0.472));
          b(0x283131, sign * 0.061, 0.11, z, 0.028, 0.132, 0.013, axis(0, 0, sign * 0.846));
        }
        b(0xc03b2b, 0, 0.38, z, 0.184, 0.072, 0.018);
      }
      break;
    case 'flag': {
      t(white, 0, 0, 0, 0.058, 5.805, 7, undefined, 0.63);
      t(iron, 0, -2.701, 0, 0.084, 0.413, 8);
      m.blob(0xd7ac55, 0, 2.901, 0, 0.086);
      // A segmented cloth with a blue canton. The same breeze moves all
      // the vertices at a given point on either face, including the stars.
      const red = 0xb3333e,
        blue = 0x213659;
      const point = (x, y, z = 0) => [0.042 + x, 2.805 - y * 0.079 - 0.112 * x, z];
      for (let row = 0; row < 13; row++)
        for (let i = 0; i < 20; i++) {
          const c = row < 7 && i < 8 ? blue : row % 2 ? white : red;
          const lo = 0.097 * i,
            hi = lo + 0.097;
          m.face(c, point(lo, row), point(lo, row + 1), point(hi, row + 1), point(hi, row));
        }
      for (let row = 0; row < 9; row++)
        for (let j = 0; j < 6 - (row % 2); j++) {
          const x = 0.067 + 0.063 * (row % 2) + j * 0.128,
            y = 0.445 + row * 0.759;
          for (let z of [-0.0035, 0.0035])
            m.face(
              white,
              point(x - 0.017, y, z),
              point(x, y - 0.236, z),
              point(x + 0.017, y, z),
              point(x, y + 0.236, z)
            );
        }
      break;
    }
    case 'sign':
      if (obj.streetName) {
        b(0x737a7c, 0, 1.509, -0.068, 0.063, 0.497, 0.062);
        b(white, 0, 1.724, 0, 1.946, 0.31, 0.074);
        b(0x196548, 0, 1.724, 0, 1.916, 0.281, 0.081);
      }
      t(0x737a7c, 0, -0.217, 0, 0.045, 2.52, 6);
      t(white, 0, 1.065, 0, 0.44, 0.072, 8, axis(Math.PI / 2, Math.PI / 8));
      t(0xcf3832, 0, 1.065, 0.031, 0.404, 0.036, 8, axis(Math.PI / 2, Math.PI / 8));
      // Hand-built stencil avoids one text texture draw per sign.
      for (const [j, glyph] of [
        '111100111001111',
        '111010010010010',
        '111101101101111',
        '111101111100100',
      ].entries()) {
        for (let i = 0; i < 15; i++)
          if (glyph[i] === '1')
            b(
              white,
              (j - 1.5) * 0.143 + ((i % 3) - 1) * 0.035,
              1.065 + (0.076 - Math.floor(i / 3) * 0.038),
              0.055,
              0.036,
              0.04,
              0.012
            );
      }
      break;
    case 'hydrant':
      t(obj.color ?? 0xc13e2c, 0, -0.034, 0, 0.166, 0.769);
      for (const y of [-0.384, 0.241])
        t(obj.color ? shade(obj.color, 0.79) : 0xa33329, 0, y, 0, 0.213, 0.1);
      t(obj.color ?? 0xdc4531, 0, 0.08, 0, 0.118, 0.604, 8, rz);
      m.blob(obj.color ? 0x868a85 : 0xd64833, 0, 0.283, 0, 0.202, 0.172, 0.202, undefined, 1);
      t(iron, 0, 0.437, 0, 0.064, 0.071, 6);
      break;
    case 'fence':
      if (obj.color) {
        for (const y of [-0.294, 0.272]) b(0xd6d0b9, 0, y, -0.031, 3, 0.087, 0.067);
        for (let i = 0; i < 14; i++) {
          const x = (i - 6.5) * 0.216,
            ht = 0.81 + (0.151 * Math.abs(x)) / 1.41;
          b(obj.color, x, ht / 2 - h / 2, 0.033, 0.145, ht, 0.062);
          b(obj.color, x, ht - h / 2, 0.034, 0.105, 0.105, 0.061, axis(0, 0, 0.785));
        }
        break;
      }
      for (let y of [-0.361, 0.326]) b(0x996748, 0, y, -0.033, 3, 0.113, 0.074);
      for (let i = 0; i < 14; i++) {
        let x = i * 0.212 - 1.378;
        b(i % 3 ? 0xc69565 : 0xb9885c, x, -0.021, 0.032, 0.185, 1.134, 0.068);
        b(0xd9ac74, x, 0.543, 0.032, 0.135, 0.135, 0.065, axis(0, 0, 0.785));
      }
      break;
    case 'patio':
      t(0xb3c8c5, 0, 0.35, 0, 0.688, 0.045, 24);
      m.ring(iron, 0, 0.35, 0, 0.68, 0.023, rx, 24);
      t(iron, 0, 0.012, 0, 0.053, 0.643, 8);
      for (let k of [-1, 1])
        for (let [x, z] of [
          [k * 0.42, 0],
          [0, k * 0.42],
        ]) {
          m.rod(iron, [x, -0.37, z], [x, -0.021, z], 0.031, 6);
          m.rod(iron, [x, -0.02, z], [0, 0.218, 0], 0.033, 6);
        }
      t(iron, 0, 0.373, 0, 0.049, 0.017, 8);
      break;
    case 'glass': {
      b(0x74a8b8, 0, 0, 0, w, h, d);
      if (obj.plain) break;
      b(0xd7eee1, 0, 0, 0, 0.05, h, d + 0.024);
      b(0xd7eee1, 0, 0, 0, w, 0.047, d + 0.026);
      break;
    }
    case 'pump':
      b(0xe45734, 0, -0.519, 0, 1, 0.99, 0.74);
      b(0xe4d7b5, 0, 0.428, 0, 1.06, 1.074, 0.78);
      b(0xd6442b, 0, 0.94, 0, 1.1, 0.21, 0.79);
      for (let s of [-1, 1]) {
        b(black, 0, 0.49, s * 0.399, 0.837, 0.409, 0.034);
        b(0x91c39c, 0, 0.535, s * 0.42, 0.623, 0.14, 0.016);
        for (let x of [-0.21, 0, 0.21])
          b(x > 0 ? 0x619b36 : 0xe3b743, x, 0.13, s * 0.402, 0.145, 0.13, 0.026);
        m.ring(black, s * 0.49, -0.209, 0, 0.29, 0.031, ry, 12);
      }
      break;
  }
  return m;
}
const slateColor = 0x45414c;
function makeDoorModel(o) {
  const m = new Model(),
    w = o.width,
    h = o.height;
  if (o.wreath) {
    m.ring(0x37583a, 0, 0.407, 0.132, 0.204, 0.061, undefined, 16);
    m.box(0xcb3e2d, 0, 0.211, 0.173, 0.12, 0.127, 0.076);
  }
  if (o.kind === 'slider') {
    for (const side of [-1, 1]) {
      m.box(0x4a3932, side * (w / 2 - 0.031), 0, 0, 0.062, h, 0.089);
      m.box(0x4a3932, 0, side * (h / 2 - 0.038), 0, w, 0.076, 0.081);
      m.box(0x3c3430, w / 2 - 0.131, -0.08, side * 0.109, 0.037, 0.312, 0.043);
      for (const k of [-1, 1])
        m.box(0x54433c, w / 2 - 0.081, k * 0.145 - 0.08, side * 0.085, 0.133, 0.03, 0.067);
    }
  } else if (o.kind === 'fridge') {
    m.box(0xe8e6d9, 0, 0, 0, w, h, 0.141);
    m.box(0x63686f, 0, 0.432, 0.075, w, 0.031, 0.021);
    m.box(0x85888c, 0.53, 0.074, 0.127, 0.052, 0.52, 0.088);
    m.box(0x85888c, 0.53, 0.687, 0.128, 0.052, 0.338, 0.081);
    m.box(0x2e8283, -0.386, 0.768, 0.084, 0.243, 0.065, 0.019);
    m.box(0xe8bc69, 0.014, -0.048, 0.082, 0.23, 0.346, 0.018, axis(0, 0, 0.11));
    m.tube(0xc04b3b, -0.014, 0.092, 0.092, 0.044, 0.021, 8, rx);
  } else if (o.garage) {
    m.box(o.color || 0xd3cabb, 0, 0, 0, w, h, 0.12);
    for (let i = 0; i < 7; i++)
      m.box(o.color ? shade(o.color, 0.78) : 0x9b9184, 0, h * (i / 7 - 0.48), 0, w, 0.035, 0.149);
    for (let side of [-1, 1]) {
      m.box(black, 0, -h * 0.31, side * 0.078, 0.51, 0.063, 0.043);
      for (let i = -2; i <= 2; i++)
        m.box(0x344b58, i * w * 0.181, h * 0.295, side * 0.069, w * 0.138, h * 0.138, 0.028);
    }
  } else {
    m.box(o.color || 0x336454, 0, 0, 0, w, h, 0.132);
    for (let side of [-1, 1]) {
      for (let j of [-1, 1])
        for (let k of [-1, 1]) {
          m.box(
            shade(o.color || 0x336454, 0.7),
            j * 0.239 * w,
            0.217 * h * k,
            side * 0.073,
            w * 0.39,
            0.93,
            0.031
          );
          m.box(o.color || 0x336454, j * 0.239 * w, 0.217 * h * k, side * 0.089, w * 0.33, 0.82, 0.022);
        }
      m.tube(0xf5c56c, w * 0.386, -0.13, side * 0.124, 0.067, 0.11, 8, rx);
    }
  }
  return m;
}
// A little local forecast on the upstairs set. Only redraw while it can be
// seen. The screen travels with the cabinet if you knock it off the stand.
function forecast(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 240;
  const ctx = canvas.getContext('2d'),
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const panel = new T.Mesh(
    new T.PlaneGeometry(0.781, 0.601).translate(-0.066, 0.023, 0.339),
    new T.MeshBasicMaterial({ map })
  );
  panel.matrixAutoUpdate = false;
  scene.add(panel);
  let last = -1;
  function update(set, time, viewer) {
    panel.visible = !!(set.on && !set.removed && distance(set.cache, viewer) < 26);
    if (!panel.visible) return;
    panel.matrix.copy(set.pose);
    panel.matrixWorldNeedsUpdate = true;
    if (time - last < 0.14) return;
    last = time;
    const grad = ctx.createLinearGradient(0, 0, 0, 240);
    grad.addColorStop(0, '#28588d');
    grad.addColorStop(1, '#121849');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 320, 240);
    ctx.fillStyle = '#ffa742';
    ctx.fillRect(0, 54, 320, 4);
    const stamp = (x, y, text, n, c) => {
      ctx.font = 'italic 900 ' + n + 'px "Barlow Condensed", sans-serif';
      ctx.fillStyle = '#0f1931';
      ctx.fillText(text, x + 2, y + 2);
      ctx.fillStyle = c;
      ctx.fillText(text, x, y);
    };
    stamp(14, 41, 'SOUND WEATHER', 35, '#fff');
    stamp(278, 43, '8', 45, '#ffb453');
    ctx.fillStyle = '#f9c752';
    ctx.beginPath();
    ctx.arc(82, 121, 33, 0, 6.284);
    ctx.fill();
    for (let j = 0; j < 12; j++) {
      ctx.save();
      ctx.translate(82, 121);
      ctx.rotate(time * 0.14 + (Math.PI * j) / 6);
      ctx.fillRect(-2, -49, 4, 11);
      ctx.restore();
    }
    stamp(154, 154, '78°', 85, '#fff');
    stamp(25, 196, 'SOUTHWEST   8 KT', 28, '#ffd989');
    ctx.fillStyle = '#139292';
    ctx.fillRect(0, 207, 320, 33);
    stamp(37, 232, 'GROTON LONG POINT', 24, '#fff');
    ctx.fillStyle = '#16134730';
    for (let row = 0; row < 240; row += 3) ctx.fillRect(0, row, 320, 1);
    map.needsUpdate = true;
  }
  return update;
}

export function furniture(scene, sim, material, glass) {
  const television = sim.tv ? forecast(scene) : null;
  const pools = new Map();
  const wind = { value: 0 };
  const cloth = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  cloth.onBeforeCompile = (shader) => {
    shader.uniforms.clock = wind;
    shader.vertexShader =
      'uniform float clock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      if(position.y>1.51 && position.x>.04){
        float wave=position.x*4.5-clock*3.2+position.y*.7;
        transformed.z+=position.x*(sin(wave)*.115+.042*sin(wave*1.64));
        transformed.y+=position.x*.042*sin(wave*.8);
      }`
      );
  };
  // Both faces follow the same rigid body as the stop sign, even after an
  // impact. Reuse the lettering whenever another road meets the same street.
  const labels = new Map(),
    signs = [],
    plane = new T.PlaneGeometry(1.908, 0.274);
  function streetSign(obj) {
    if (!labels.has(obj.streetName)) {
      const map = labelTexture(obj.streetName.toUpperCase(), white, 0x14573f, 6.96, 512);
      labels.set(obj.streetName, new T.MeshBasicMaterial({ map }));
    }
    const sign = new T.Group();
    sign.matrixAutoUpdate = false;
    for (const side of [-1, 1]) {
      const face = new T.Mesh(plane, labels.get(obj.streetName));
      face.position.set(0, 1.724, side * 0.044);
      if (side < 0) face.rotation.y = Math.PI;
      sign.add(face);
    }
    scene.add(sign);
    signs.push(sign);
    return sign;
  }
  let revision = -1;
  function refresh() {
    revision = sim.revision ?? 0;
    for (const { list } of pools.values()) list.length = 0;
    for (const obj of [...sim.objects, ...sim.doors, ...(sim.parts || [])]) {
      const key = [
        obj.kind,
        obj.dim,
        obj.width,
        obj.height,
        obj.color,
        obj.plain,
        !!obj.streetName,
        !!obj.wreath,
      ].join('/');
      if (!pools.has(key)) {
        const max = obj.flagScale
          ? 271
          : obj.sportsBall
            ? 33
            : obj.kind === 'fence' || obj.type === 'door'
              ? 110
              : obj.kind === 'sign' || obj.kind === 'flag'
                ? 100
                : 63;
        pools.set(key, { list: [], batch: null, max });
      }
      pools.get(key).list.push(obj);
      if (!obj.pose) {
        obj.pose = new T.Matrix4();
        obj.stationary = false;
        obj.cache = vec(obj.home);
      }
    }
    for (const pool of pools.values()) {
      const { list, batch } = pool;
      if (!list.length || (batch && batch.instanceMatrix.count >= list.length)) continue;
      const o = list[0];
      const geometry =
        batch?.geometry || (o.type === 'door' ? makeDoorModel(o) : propModel(o)).geometry();
      if (batch) {
        scene.remove(batch);
        batch.dispose();
      }
      const max = Math.max(4, 2 ** Math.ceil(Math.log2(list.length)));
      const mesh = new T.InstancedMesh(
        geometry,
        o.kind === 'glass' ? glass : o.kind === 'flag' ? cloth : material,
        max
      );
      mesh.castShadow = o.kind !== 'glass';
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      pool.batch = mesh;
      scene.add(mesh);
    }
  }
  refresh();
  const scale = v(),
    rot = new T.Quaternion();
  return function sync(p, frustum, economy) {
    wind.value = sim.time;
    if ((sim.revision ?? 0) !== revision) refresh();
    const sphere = new T.Sphere();
    for (const sign of signs) sign.visible = false;
    for (let { list, batch, max } of pools.values()) {
      let count = 0;
      for (let obj of list) {
        if (obj.removed || obj.stowed) continue;
        if (
          !obj.moved &&
          (Math.abs(obj.home.x - p.x) > max + 2 || Math.abs(obj.home.z - p.z) > max + 2)
        )
          continue;
        if (!obj.stationary || obj.garage || (!obj.body.isSleeping() && !obj.attached)) {
          obj.cache.copy(obj.body.translation());
          rot.copy(obj.body.rotation());
          scale.set(1, obj.garage ? Math.max(0.024, 1 - obj.fraction) : 1, 1);
          if (obj.flagScale) scale.setScalar(obj.flagScale);
          obj.pose.compose(obj.cache, rot, scale);
          obj.stationary = true;
        }
        const d = distance(obj.cache, p);
        if (d > max || (economy && d > 39 && max < 85 && obj.kind !== 'glass')) continue;
        if (d > 16) {
          sphere.set(obj.cache, obj.flagScale ? obj.dim[1] * 0.69 : obj.garage ? 4 : 2.15);
          if (!frustum.intersectsSphere(sphere)) continue;
        }
        if (obj.streetName && d < 45) {
          const sign = (obj.sign ??= streetSign(obj));
          sign.visible = true;
          sign.matrix.copy(obj.pose);
          sign.matrixWorldNeedsUpdate = true;
        }
        batch.setMatrixAt(count++, obj.pose);
      }
      batch.count = count;
      batch.visible = count > 0;
      if (count) batch.instanceMatrix.needsUpdate = true;
    }
    television?.(sim.tv, sim.time, p);
  };
}
