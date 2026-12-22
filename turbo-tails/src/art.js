import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export const V = T.Vector3;
export const group = (parent, x = 0, y = 0, z = 0) => {
  let g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
};
const materials = new Map();
export function mesh(p, geo, c, x = 0, y = 0, z = 0) {
  if (c.isMaterial) {
    let m = new T.Mesh(geo, c);
    p.add(m);
    m.position.set(x, y, z);
    return m;
  }
  if (!materials.has(c))
    materials.set(
      c,
      new T.MeshStandardMaterial({
        color: c,
        roughness: 0.75,
        flatShading: true,
      }),
    );
  let m = new T.Mesh(geo, materials.get(c));
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
export const box = (p, c, x, y, z, w, h, d, r = 0) =>
  mesh(
    p,
    r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
  );
export function ball(p, c, x, y, z, w, h, d, n = 12) {
  let m = mesh(p, new T.SphereGeometry(1, n, Math.ceil(n * 0.7)), c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export const cyl = (p, c, x, y, z, a, b, h, n = 12) =>
  mesh(p, new T.CylinderGeometry(a, b, h, n), c, x, y, z);
export function rod(p, c, a, b, r, s = r, n = 10) {
  let v = new V(...b).sub(new V(...a)),
    m = cyl(p, c, 0, 0, 0, s, r, v.length(), n);
  m.position.set(...a).addScaledVector(v, 0.5);
  m.quaternion.setFromUnitVectors(new V(0, 1, 0), v.normalize());
  return m;
}
export function batch(g, bake = false) {
  g.updateWorldMatrix(true, true);
  let inv = g.matrixWorld.clone().invert(),
    parts = new Map(),
    light = new V(-5, 9, 5).normalize(),
    normal = new V(),
    edge = new V(),
    origin = new V();
  g.traverse((o) => {
    if (!o.isMesh || o.material.map || o.material.transparent) return;
    let a = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    a.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    a.deleteAttribute("uv");
    let col = new Float32Array(a.attributes.position.count * 3);
    for (let i = 0; i < col.length; i += 3) o.material.color.toArray(col, i);
    a.setAttribute("color", new T.BufferAttribute(col, 3));
    let key = "dynamic";
    if (bake) {
      let pos = a.attributes.position;
      for (let i = 0; i < pos.count; i += 3) {
        origin.fromBufferAttribute(pos, i);
        normal
          .fromBufferAttribute(pos, i + 1)
          .sub(origin)
          .cross(edge.fromBufferAttribute(pos, i + 2).sub(origin))
          .normalize();
        let strength = Math.max(0, light.dot(normal)) * 0.73;
        for (let j = i * 3; j < i * 3 + 9; j += 3) {
          col[j] *= 0.54 + strength;
          col[j + 1] *= 0.48 + 0.05 * normal.y + strength * 0.88;
          col[j + 2] *= 0.47 + 0.04 * normal.y + strength * 0.67;
        }
      }
      a.deleteAttribute("normal");
      key = Math.floor(origin.x / 36) + ":" + Math.floor(origin.z / 36);
    }
    if (!parts.has(key)) parts.set(key, []);
    parts.get(key).push(a);
    o.visible = false;
  });
  g.traverse((o) => {
    if (!o.visible) o.userData.remove = true;
  });
  let clean = (o) => {
    for (let child of [...o.children])
      if (child.userData.remove) o.remove(child);
      else clean(child);
  };
  clean(g);
  let mat = bake
    ? new T.MeshBasicMaterial({ vertexColors: true })
    : new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  for (let chunk of parts.values()) mesh(g, mergeGeometries(chunk), mat);
}
export function decal(
  p,
  text,
  x,
  y,
  z,
  size,
  rot = 0,
  ink = "#12203b",
  bg = "white",
) {
  let a = document.createElement("canvas");
  a.width = a.height = 256;
  let c = a.getContext("2d");
  c.fillStyle = bg;
  c.beginPath();
  c.arc(128, 128, 124, 0, 7);
  c.fill();
  c.fillStyle = ink;
  c.font = "italic 900 143px Arial";
  c.textAlign = "center";
  c.fillText(text, 120, 177);
  let map = new T.CanvasTexture(a);
  map.colorSpace = T.SRGBColorSpace;
  let m = mesh(
    p,
    new T.PlaneGeometry(size, size),
    new T.MeshBasicMaterial({ map, transparent: true }),
    x,
    y,
    z,
  );
  m.rotation.x = rot;
  return m;
}
const black = 0x15172a,
  steel = 0x526381,
  white = 0xfff9df,
  yellow = 0xffb719;
export const paints = [
  0x00c7c8, 0xf64b68, 0x9e65ff, 0xffb000, 0x5cd641, 0x387cff,
];
export function kart(p, id) {
  let g = group(p),
    body = group(g),
    c = paints[id],
    fur = [0xff6414, 0xb79c89, 0x595678, 0xffb543, 0xe2e7f6, 0xbd6543][id];
  box(body, black, 0, 0.31, 0, 1.6, 0.27, 2.36, 0.11);
  box(body, c, 0, 0.51, 0.03, 1.48, 0.42, 2.12, 0.16);
  box(body, black, 0, 0.86, -0.48, 0.96, 1, 0.36, 0.16);
  box(body, black, 0, 0.31, 1.17, 1.96, 0.24, 0.4, 0.1);
  box(body, c, 0, 0.46, 1.17, 1.87, 0.19, 0.35, 0.07);
  box(body, white, 0, 0.37, 1.365, 1.64, 0.045, 0.025);
  let hood = group(body, 0, 0.7, 0.91);
  hood.rotation.x = 0.55;
  box(hood, c, 0, 0, 0, 0.97, 0.27, 0.94, 0.13);
  box(hood, yellow, 0, 0.137, 0, 0.21, 0.01, 0.9);
  decal(hood, id ? "0" + id : "07", 0, 0.15, 0, 0.63, -Math.PI / 2);
  box(body, c, 0, 1.07, -1.16, 1.86, 0.13, 0.38, 0.055);
  box(body, white, 0, 1.07, -1.355, 1.54, 0.055, 0.015);
  const frontWheels = [];
  for (let s of [-1, 1]) {
    box(body, c, s * 0.8, 0.54, 0, 0.45, 0.42, 0.75, 0.11);
    box(body, yellow, s * 1.026, 0.54, 0, 0.02, 0.12, 0.64);
    box(body, steel, s * 0.52, 0.78, -1.13, 0.08, 0.6, 0.12);
    box(body, c, s * 0.91, 1.08, -1.14, 0.09, 0.28, 0.48, 0.04);
    box(body, 0xff3030, s * 0.49, 0.51, -1.065, 0.32, 0.13, 0.07, 0.03);
    for (let [z, r] of [
      [-0.84, 0.41],
      [0.85, 0.355],
    ]) {
      // Keep the player's front tires on separate pivots. The rear wheels
      // and rivals still share one draw call with the body.
      let tire = body,
        x = s * 0.92,
        y = r;
      if (id === 0 && z > 0) {
        tire = group(g, x, y, z);
        frontWheels.push(tire);
        x = y = z = 0;
      }
      for (let [off, rad, w, color] of [
        [0, r, 0.48, black],
        [0.224, r * 0.9, 0.066, 0x26263d],
        [0.256, r * 0.64, 0.052, steel],
        [0.29, r * 0.54, 0.04, yellow],
        [0.319, r * 0.33, 0.025, black],
        [0.34, r * 0.16, 0.04, 0xbbcee4],
      ])
        cyl(tire, color, x + s * off, y, z, rad, rad, w, 20).rotation.z = 1.571;
      for (let i = 0; i < 12; i++) {
        let a = (i * Math.PI) / 6;
        box(
          tire,
          0x212238,
          x,
          y + Math.cos(a) * r,
          z + Math.sin(a) * r,
          0.43,
          0.018,
          0.052,
        ).rotation.x = a;
      }
    }
    for (let [z, r, l, col] of [
      [-1.26, 0.145, 0.46, steel],
      [-1.5, 0.16, 0.09, 0xc1c6d5],
      [-1.55, 0.117, 0.02, black],
    ])
      cyl(body, col, s * 0.32, 0.32, z, r, r, l).rotation.x = 1.57;
    rod(body, c, [s * 0.32, 1.12, 0], [s * 0.36, 0.98, 0.54], 0.14);
    ball(body, white, s * 0.35, 1.02, 0.56, 0.16, 0.16, 0.16);
  }
  ball(body, c, 0, 0.97, -0.07, 0.455, 0.48, 0.38);
  rod(body, steel, [0, 0.62, 0.71], [0, 1, 0.55], 0.06);
  mesh(
    body,
    new T.TorusGeometry(0.343, 0.056, 7, 20),
    black,
    0,
    1,
    0.57,
  ).rotation.x = -0.56;
  ball(body, 0xf72638, 0, 1.27, -0.06, 0.5, 0.15, 0.46);
  rod(body, 0xef243d, [0, 1.31, -0.3], [0.67, 1.56, -1.62], 0.14, 0.035, 5);
  batch(body);
  for (const tire of frontWheels) {
    batch(tire);
    body.add(tire);
  }
  let head = group(g, 0, 1.87, -0.04);
  ball(head, fur, 0, 0.02, 0, 0.71, 0.66, 0.635, 16);
  for (let s of [-1, 1]) {
    let ear = group(head, s * 0.456, 0.567, -0.07);
    ear.rotation.z = -s * 0.32;
    cyl(ear, fur, 0, 0, 0, 0.035, 0.345, 0.79, 5);
    cyl(ear, black, 0, 0.306, 0, 0.035, 0.11, 0.19, 5);
    cyl(ear, 0x732e36, 0, -0.06, 0.132, 0.019, 0.196, 0.475, 4);
    ball(head, white, s * 0.31, -0.22, 0.32, 0.392, 0.264, 0.308);
    rod(
      head,
      white,
      [s * 0.45, -0.235, 0.34],
      [s * 0.805, -0.076, 0.27],
      0.224,
      0.005,
      6,
    );
    ball(head, black, s * 0.26, 0.004, 0.59, 0.086, 0.145, 0.052);
    ball(head, 0xffffff, s * 0.245, 0.064, 0.64, 0.028, 0.035, 0.015);
    rod(
      head,
      0x612519,
      [s * 0.143, 0.155, 0.616],
      [s * 0.36, 0.202, 0.53],
      0.041,
      0.029,
    );
  }
  ball(head, white, 0, -0.231, 0.563, 0.344, 0.207, 0.266);
  ball(head, black, 0, -0.124, 0.803, 0.13, 0.088, 0.079);
  ball(head, black, 0, -0.372, 0.704, 0.102, 0.03, 0.027);
  let goggles = group(head, 0, 0.353, 0);
  goggles.rotation.x = -0.28;
  cyl(goggles, black, 0, 0, 0, 0.611, 0.697, 0.16, 18);
  for (let s of [-1, 1]) {
    let lens = group(goggles, s * 0.296, 0, 0.533);
    lens.rotation.y = s * 0.37;
    box(lens, black, 0, 0, 0, 0.602, 0.4, 0.183, 0.089);
    box(lens, yellow, 0, 0, 0.066, 0.556, 0.356, 0.132, 0.063);
    box(lens, 0x153055, 0, 0, 0.107, 0.474, 0.281, 0.112, 0.055);
    box(lens, 0x36bcd9, 0, 0.049, 0.166, 0.394, 0.112, 0.009, 0.004);
    box(lens, 0xacefff, -0.085, 0.037, 0.175, 0.064, 0.182, 0.008).rotation.z =
      -0.5;
  }
  batch(head);
  let shadow = ball(
    g,
    new T.MeshBasicMaterial({
      color: 0x182238,
      transparent: true,
      opacity: 0.46,
    }),
    0,
    0.033,
    0,
    1.41,
    0.023,
    1.57,
    24,
  );
  return { g, head, body, shadow, frontWheels };
}
