import * as T from 'three';
import { v, up, rotate } from './math.js';

const unitBox = new T.BoxGeometry();
const poly = new T.IcosahedronGeometry(1, 0);
const poly2 = new T.IcosahedronGeometry(1, 1);
const round = new T.SphereGeometry(1, 12, 8);
const tubes = new Map(),
  rings = new Map();
const tint = new T.Color(),
  normal = new T.Matrix3(),
  tmp = v(),
  scale = v();
const q0 = new T.Quaternion(),
  temp = new T.Matrix4();
export const axis = (x = 0, y = 0, z = 0) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
export const shade = (color, factor) => new T.Color(color).multiplyScalar(factor).getHex();
export const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  if (parent) parent.add(g);
  return g;
};
export function mesh(parent, shape, mat, x = 0, y = 0, z = 0, shadows = true) {
  const m = new T.Mesh(shape, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = shadows;
  parent.add(m);
  return m;
}
// Static geometry is baked into small spatial batches. The same builder makes
// local-space models for dynamic rigid bodies and repeated instances.
// WebGL 2 converts these normalized integer attributes during the
// vertex fetch. Keep positions in meters at full floating point precision.
export function packed(values, size = 3, signed = false) {
  const ArrayType = signed ? Int16Array : Uint16Array;
  const scale = signed ? 32767 : 65535;
  const out = new ArrayType(values.length);
  for (let i = 0; i < out.length; i++) {
    const value = signed ? Math.max(-1, values[i]) : Math.max(0, values[i]);
    out[i] = Math.round(Math.min(value, 1) * scale);
  }
  return new T.BufferAttribute(out, size, true);
}
export class Model {
  constructor() {
    this.p = [];
    this.c = [];
    this.n = [];
    this.i = [];
    this.frame = new T.Matrix4();
  }
  at(p = v(), yaw = 0) {
    this.frame.compose(p, typeof yaw === 'number' ? rotate(yaw) : yaw, v(1, 1, 1));
    return this;
  }
  add(geometry, col, pos, size, q = q0) {
    temp.compose(pos, q, size).premultiply(this.frame);
    normal.getNormalMatrix(temp);
    const { position, normal: nn } = geometry.attributes;
    const start = this.p.length / 3;
    tint.set(col);
    for (let i = 0; i < position.count; i++) {
      tmp.fromBufferAttribute(position, i).applyMatrix4(temp);
      this.p.push(tmp.x, tmp.y, tmp.z);
      tmp.fromBufferAttribute(nn, i).applyMatrix3(normal).normalize();
      this.n.push(tmp.x, tmp.y, tmp.z);
      this.c.push(tint.r, tint.g, tint.b);
    }
    if (geometry.index) {
      for (let i = 0; i < geometry.index.count; i++) this.i.push(start + geometry.index.array[i]);
    } else {
      for (let i = 0; i < position.count; i++) this.i.push(start + i);
    }
    return this;
  }
  box(col, x, y, z, w, h, d, q) {
    return this.add(unitBox, col, v(x, y, z), scale.set(w, h, d), q);
  }
  blob(col, x, y, z, rx, ry = rx, rz = rx, q, detail = 0) {
    return this.add(
      detail === 2 ? round : detail ? poly2 : poly,
      col,
      v(x, y, z),
      scale.set(rx, ry, rz),
      q
    );
  }
  tube(col, x, y, z, r, h, segments = 10, q, top = 1) {
    const key = segments + '-' + top;
    if (!tubes.has(key)) tubes.set(key, new T.CylinderGeometry(top, 1, 1, segments));
    return this.add(tubes.get(key), col, v(x, y, z), scale.set(r, h, r), q);
  }
  rod(col, a, b, r, segments = 6, top = 1) {
    const from = v(...a),
      to = v(...b),
      delta = to.clone().sub(from);
    const q = new T.Quaternion().setFromUnitVectors(up, delta.normalize());
    return this.tube(
      col,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      from.distanceTo(to),
      segments,
      q,
      top
    );
  }
  ring(col, x, y, z, r, t, q, sides = 20) {
    const key = sides + '-' + (t / r).toFixed(4);
    if (!rings.has(key)) rings.set(key, new T.TorusGeometry(1, t / r, 6, sides));
    return this.add(rings.get(key), col, v(x, y, z), scale.setScalar(r), q);
  }
  face(col, ...points) {
    const start = this.p.length / 3,
      a = v(...points[0]),
      b = v(...points[1]),
      c = v(...points[2]);
    const n = b.sub(a).cross(c.sub(a)).normalize().transformDirection(this.frame);
    tint.set(col);
    for (let point of points) {
      tmp.set(...point).applyMatrix4(this.frame);
      this.p.push(tmp.x, tmp.y, tmp.z);
      this.n.push(n.x, n.y, n.z);
      this.c.push(tint.r, tint.g, tint.b);
    }
    for (let i = 2; i < points.length; i++) this.i.push(start, start + i - 1, start + i);
    return this;
  }
  // The alpha channel describes glass coverage in the town shader. Only
  // meshes with windows need it. Opaque batches keep their three floats.
  pane(col, ...points) {
    const start = this.p.length / 3;
    (this.windows ??= []).push([start, points.length]);
    return this.face(col, ...points);
  }
  geometry() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    geo.setAttribute('normal', packed(this.n, 3, true));
    if (this.windows) {
      const rgba = new Float32Array((this.c.length / 3) * 4);
      for (let i = 0, j = 0; i < this.c.length;) {
        rgba[j++] = this.c[i++];
        rgba[j++] = this.c[i++];
        rgba[j++] = this.c[i++];
        rgba[j++] = 1;
      }
      for (const [start, n] of this.windows)
        for (let j = start; j < start + n; j++) rgba[j * 4 + 3] = 0.74;
      geo.setAttribute('color', packed(rgba, 4));
    } else geo.setAttribute('color', packed(this.c));
    geo.setIndex(this.i);
    geo.computeBoundingSphere();
    return geo;
  }
  build(parent, mat, x = 0, y = 0, z = 0, shadow = true) {
    return mesh(parent, this.geometry(), mat, x, y, z, shadow);
  }
}
export function labelTexture(title, color, background, aspect = 5, detail = 768) {
  const c = document.createElement('canvas');
  c.width = detail;
  c.height = Math.round(detail / aspect);
  const ctx = c.getContext('2d');
  if (background != null) {
    ctx.fillStyle = new T.Color(background).getStyle();
    ctx.fillRect(0, 0, c.width, c.height);
  }
  ctx.fillStyle = new T.Color(color).getStyle();
  ctx.font = 'italic 900 ' + Math.round(c.height * 0.82) + 'px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, c.width * 0.5, c.height * 0.46, c.width * 0.94);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function signboard(scene, title, p, yaw, w, h, color, bg) {
  const map = labelTexture(title, color, bg, w / h);
  const m = mesh(
    scene,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: bg == null, depthWrite: bg != null }),
    p.x,
    p.y,
    p.z,
    false
  );
  m.rotation.y = yaw;
  return m;
}
