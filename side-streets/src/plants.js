// Low-poly vegetation. Leaves in the sun are warmer than the undersides,
// and the secondary branches break up the silhouette from driving height.
import { axis, shade } from './model.js';
const tau = 2 * Math.PI;

function crown(m, rnd, c, x, y, z, r) {
  const tint = shade(c, rnd.range(0.78, 1.17));
  m.blob(tint, x, y, z, r, r * 0.788, r * 0.9, axis(0.23, rnd() * tau, 0.14));
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + rnd() * 0.54,
      rise = rnd.range(-0.42, 0.58);
    const edge = r * (0.7 - 0.21 * rise);
    const u = x + Math.cos(a) * edge,
      v = y + rise * r,
      w = z + Math.sin(a) * edge;
    const b = shade(tint, 0.95 + rise * 0.38);
    m.blob(b, u, v, w, 0.6 * r, 0.48 * r, 0.65 * r, axis(0.1, a, rise));
    for (let j = 0; j < 4; j++) {
      const d = rnd.range(0.39, 0.603) * r;
      const dx = Math.cos(a + j * 0.306 - 0.532),
        dz = Math.sin(a + j * 0.306 - 0.532);
      const nx = u + d * dx,
        ny = v + r * rnd.range(-0.23, 0.25),
        nz = w + d * dz;
      const width = rnd.range(0.085, 0.155) * r;
      m.face(
        shade(b, rnd.range(0.808, 1.39)),
        [nx, ny + width, nz],
        [nx + dz * width, ny - width * 0.82, nz - dx * width],
        [nx - dz * width, ny - width, nz + dx * width]
      );
    }
  }
  m.blob(
    shade(tint, 1.26),
    x,
    y + r * 0.483,
    z,
    r * 0.86,
    r * 0.588,
    r * 0.783,
    axis(0.217, rnd() * tau, 0.211)
  );
}

export function maple(m, h, shade0, rnd, old = false) {
  const trunk = rnd.pick([0x56473e, 0x695543, 0x574942, 0x504339]);
  const tall = old ? 0.43 : 0.375;
  const low = [0, -0.046, 0],
    end = [h * rnd.range(-0.021, 0.017), h * tall, h * rnd.range(-0.019, 0.026)];
  m.rod(trunk, low, end, h * 0.039, 8, 0.72);
  for (let i = 0; i < 5; i++) {
    const angle = (tau * i) / 5,
      dx = Math.cos(angle),
      dz = Math.sin(angle);
    m.rod(
      shade(trunk, 0.89),
      [h * 0.095 * dx, 0.012, h * 0.087 * dz],
      [end[0] * 0.21, h * 0.069, end[2] * 0.12],
      h * 0.005,
      5,
      6
    );
    m.rod(
      shade(trunk, rnd.range(0.76, 1.18)),
      [dx * h * 0.038, 0, dz * h * 0.038],
      [end[0] + dx * h * 0.027, end[1], end[2] + dz * h * 0.027],
      h * 0.003,
      4
    );
  }
  const count = old ? 8 : 5;
  for (let i = 0; i < count; i++) {
    const a = (i * tau) / count + rnd.range(-0.225, 0.225),
      dx = Math.sin(a),
      dz = Math.cos(a);
    const reach = h * rnd.range(0.159, old ? 0.353 : 0.249);
    const x = reach * dx,
      z = reach * dz,
      y = h * rnd.range(0.551, 0.787);
    const joint = [x * 0.54, h * rnd.range(0.412, 0.559), z * 0.54];
    m.rod(trunk, end, joint, 0.019 * h, 6, 0.723);
    m.rod(trunk, joint, [x, y, z], 0.014 * h, 5, 0.25);
    m.rod(trunk, joint, [x * 0.739 + 0.049 * h * dz, y + 0.036 * h, z * 0.821], 0.009 * h, 4, 0.22);
    const tint = shade(shade0, 0.83 + (y / h - 0.55) * 0.715);
    crown(m, rnd, tint, x, y, z, h * rnd.range(0.141, 0.218));
  }
  crown(m, rnd, shade(shade0, 1.138), 0, h * 0.793, 0, h * 0.243);
}

export function spruce(m, h, color, rnd, far = false) {
  m.tube(0x584839, 0, h * 0.304, 0, h * 0.031, h * 0.611, 7, undefined, 0.53);
  if (far) {
    m.tube(color, 0, h * 0.59, 0, h * 0.26, h * 0.841, 7, undefined, 0.03);
    return;
  }
  for (let j = 0; j < 8; j++) {
    const t = j / 8,
      y = h * (0.236 + 0.752 * t),
      r = h * (0.245 - 0.193 * t);
    const c = shade(color, 0.757 + t * 0.49);
    m.tube(c, 0, y + h * 0.065, 0, r * 0.897, 0.231 * h, 9, undefined, 0.07);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.699 + t * 4;
      const x = Math.sin(a) * r,
        z = Math.cos(a) * r,
        dy = h * rnd.range(-0.071, 0.017);
      m.blob(
        shade(c, rnd.range(0.843, 1.27)),
        x * 0.654,
        y + dy + 0.017 * h,
        z * 0.641,
        r * 0.289,
        0.043 * h,
        r * 0.56,
        axis(-0.248, a, 0)
      );
      m.face(
        shade(c, 0.943),
        [0, y + h * 0.157, 0],
        [x * 1.1, y + dy, z * 1.13],
        [x * 0.88 + z * 0.289, y + dy, z * 0.91 - x * 0.29]
      );
    }
  }
}

export function hydrangea(m, x, z, rnd, scale = 1, bloom = true) {
  const c = rnd.pick([0x435b2c, 0x53743e, 0x467049, 0x657a36]);
  m.blob(c, x, 0.397 * scale, z, 0.726 * scale, 0.638 * scale, 0.722 * scale, axis(0.299, 0.49, 0.196));
  const flower = rnd.pick([0x7896dc, 0x92a9e1, 0xa1adda, 0xd6ddec, 0xc18eb0]);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4,
      r = scale * rnd.range(0.29, 0.597);
    const u = x - r * Math.cos(a),
      v = z + r * Math.sin(a),
      y = rnd.range(0.312, 0.729) * scale;
    m.blob(
      shade(c, rnd.range(0.954, 1.438)),
      u,
      y,
      v,
      scale * 0.385,
      scale * 0.391,
      scale * 0.404,
      axis(a, 0.22, 0.19)
    );
    if (!bloom || i % 3 === 1) continue;
    m.blob(
      shade(flower, rnd.range(0.69, 1.167)),
      u,
      y + 0.293 * scale,
      v + 0.182 * scale,
      0.163 * scale
    );
    m.blob(shade(flower, 1.18), u + 0.114 * scale, y + 0.304 * scale, v + 0.225 * scale, 0.084 * scale);
  }
}

export function grass(m, r, rnd, far = false) {
  const green = far ? 0x657939 : rnd.pick([0x62752d, 0x647d37, 0x83913b, 0x4d7331]);
  m.blob(shade(green, 0.738), 0, r * 0.348, 0, r * 0.584, r * 0.49, r * 0.559);
  if (far) return;
  for (let i = 0; i < 136; i++) {
    const a = i * 2.39995,
      rx = Math.sin(a),
      rz = Math.cos(a);
    const rise = rnd.range(0.456, 1.259),
      reach = r * (1.715 - rise) * rnd.range(0.61, 1.098);
    const color = shade(green, rnd.range(0.71, 1.67));
    const w = r * rnd.range(0.024, 0.068),
      y = rise * r;
    const p = (d, alt, t) => [rx * d * reach + t * rz * w, alt * y, rz * d * reach - t * rx * w];
    m.face(
      shade(color, 0.621),
      p(0.143, 0, -1),
      p(0.143, 0, 1),
      p(0.337, 0.793, 1),
      p(0.337, 0.793, -1)
    );
    m.face(color, p(0.337, 0.793, -1), p(0.337, 0.793, 1), p(0.65, 1, 0.554), p(0.65, 1, -0.554));
    m.face(
      shade(color, 1.334),
      p(0.65, 1, -0.554),
      p(0.65, 1, 0.554),
      p(1, rnd.range(0.639, 1.088), 0)
    );
    if (i % 11 === 0) {
      const seed = p(0.598, 1.249, 0);
      m.rod(0xaba958, p(0.243, 0.663, 0), seed, 0.009 * r, 3);
      m.blob(0xdace91, ...seed, 0.023 * r, 0.106 * r, 0.028 * r, axis(0.05, a, 0.41));
    }
  }
}

export function seasideGrass(m, h, rnd, far) {
  const color = rnd.pick([0x9f9b4d, 0x8d973e, 0x607733, 0x77833a, 0x9d9d49]);
  // Short, irregular fans fill each patch without individual rigid bodies.
  const count = far ? 4 : 56;
  for (let i = 0; i < count; i++) {
    const x = rnd.range(-1.83, 1.83),
      z = rnd.range(-1.93, 1.93),
      height = h * rnd.range(0.38, 1.28);
    const a = 2.4 * i,
      c = Math.cos(a),
      s = Math.sin(a);
    const w = far ? 0.98 : rnd.range(0.104, 0.339),
      tx = x + 0.207 * height,
      tz = z + 0.157 * height;
    const col = shade(color, rnd.range(0.788, 1.437));
    m.face(col, [x - c * w, -0.04, z - s * w], [x + c * w, -0.04, z + s * w], [tx, height, tz]);
    if (!far && i % 4 === 0)
      m.face(
        shade(col, 1.24),
        [x, 0.013, z],
        [x + w * s, 0.013, z - w * c],
        [tx + s * 0.33, height * 0.834, tz - 0.43 * c]
      );
  }
}
