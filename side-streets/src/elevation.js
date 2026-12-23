import grid from './survey.json' with { type: 'json' };
import { clamp, v, rotate, up } from './math.js';

const { x: left, z: top, step, width: w, height: h } = grid;
// The two byte planes in survey.json share a centimetre datum. Decode
// once into a typed array. No terrain image or network request is needed.
const cm = new Uint16Array(w * h);
{
  const data = atob(grid.packed);
  if (data.length !== cm.length * 2) throw new Error('Incomplete terrain survey');
  for (let i = 0; i < cm.length; i++)
    cm[i] = data.charCodeAt(i) + (data.charCodeAt(i + cm.length) << 8);
}
// Keep the same diagonal for sampling, rendering and physical contact.
// z increases southward, as in the road graph.
export function elevation(x, z) {
  const tx = clamp((x - left) / step, 0, w - 1),
    tz = clamp((z - top) / step, 0, h - 1);
  const i = Math.min(w - 2, Math.floor(tx)),
    j = Math.min(h - 2, Math.floor(tz));
  const k = i + w * j,
    u = tx - i,
    r = tz - j;
  if (u + r <= 1) return 0.01 * (cm[k] * (1 - u - r) + cm[k + 1] * u + cm[k + w] * r);
  return 0.01 * (cm[k + w + 1] * (u + r - 1) + cm[k + 1] * (1 - r) + cm[k + w] * (1 - u));
}

export const site = (x, y, z) => v(x, y + elevation(x, z), z);
export const lift = (p) => {
  p.y += elevation(p.x, p.z);
  return p;
};

// Average over the wheelbase so a car resting across a survey-cell
// boundary follows both sides of the slope. Only used for initial poses
// and clearance tests. Once awake, the four suspension rays take over.
export function roadRotation(p, yaw) {
  const r = 1.42;
  const normal = v(
    elevation(p.x - r, p.z) - elevation(p.x + r, p.z),
    2 * r,
    elevation(p.x, p.z - r) - elevation(p.x, p.z + r)
  ).normalize();
  return rotate(0).setFromUnitVectors(up, normal).multiply(rotate(yaw));
}

// Clip a horizontal polygon along one grid line, keeping the layer's
// original local height for the road paint, shoreline apron and materials.
function split(poly, axis, cut) {
  const lo = [],
    hi = [];
  let prev = poly.at(-1),
    a = prev[axis] - cut;
  if (axis === 1) a = prev[0] + prev[2] - cut;
  for (const p of poly) {
    const b = (axis === 1 ? p[0] + p[2] : p[axis]) - cut;
    if (a * b < 0) {
      const t = a / (a - b);
      const q = [
        prev[0] + t * (p[0] - prev[0]),
        prev[1] + t * (p[1] - prev[1]),
        prev[2] + t * (p[2] - prev[2]),
      ];
      if (axis !== 1) q[axis] = cut;
      lo.push(q);
      hi.push(q);
    }
    if (b <= 0) lo.push(p);
    if (b >= 0) hi.push(p);
    a = b;
    prev = p;
  }
  return [lo, hi];
}

// A road triangle can span several blocks. Split it at changes of grade
// so painted surfaces cannot cut through the ground or float above it.
export function drape({ xyz, index, colors }) {
  const vertices = [],
    layer = [],
    faces = [],
    rgb = [];
  function emit(poly, paint) {
    if (poly.length < 3) return;
    const k = layer.length;
    for (const [x, y, z] of poly) {
      vertices.push(x, y + elevation(x, z), z);
      layer.push(y);
      if (colors) rgb.push(colors[paint], colors[paint + 1], colors[paint + 2]);
    }
    for (let j = 2; j < poly.length; j++) faces.push(k, k + j - 1, k + j);
  }
  function partition(poly, paint) {
    if (poly.length < 3) return;
    let x0 = Infinity,
      x1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity;
    for (const [x, , z] of poly) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
    const i = Math.floor((x0 - left + 0.000001) / step),
      j = Math.floor((z0 - top + 0.000001) / step);
    const nx = Math.ceil((x1 - left - 0.000001) / step) - i,
      nz = Math.ceil((z1 - top - 0.000001) / step) - j;
    if (nx > 1 || nz > 1) {
      const axis = nx > nz ? 0 : 2;
      const cut = axis === 0 ? left + (i + (nx >> 1)) * step : top + (j + (nz >> 1)) * step;
      for (const part of split(poly, axis, cut)) partition(part, paint);
      return;
    }
    const k = i + j * w;
    const diagonal = left + top + step * (i + j + 1);
    if (
      x0 + z0 >= diagonal ||
      x1 + z1 <= diagonal ||
      i < 0 ||
      j < 0 ||
      i >= w - 1 ||
      j >= h - 1 ||
      cm[k] + cm[k + w + 1] === cm[k + w] + cm[k + 1]
    ) {
      emit(poly, paint);
    } else {
      for (const part of split(poly, 1, diagonal)) emit(part, paint);
    }
  }
  const p = (i) => [xyz[3 * i], xyz[3 * i + 1], xyz[3 * i + 2]];
  for (let j = 0; j < index.length; j += 3) {
    partition([p(index[j]), p(index[j + 1]), p(index[j + 2])], index[j] * 3);
  }
  return {
    xyz: new Float32Array(vertices),
    layer: new Float32Array(layer),
    index: new Uint32Array(faces),
    colors: colors ? new Float32Array(rgb) : null,
  };
}
