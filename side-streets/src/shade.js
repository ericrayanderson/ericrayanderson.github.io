import * as T from 'three';

// A soft contact shadow over the whole coast. One R8 texel replaces
// the four channels in the old canvas. Build directly in that array so
// Safari never needs a full-size RGBA canvas or a second staging buffer.
export function coastalShade(sim) {
  const [left, top, right, bottom] = sim.geo.bounds;
  const scale = 0.625,
    x0 = left - 32,
    z0 = top - 32;
  const w = Math.ceil((right - left + 64) * scale),
    h = Math.ceil((bottom - top + 64) * scale);
  const pixels = new Uint8Array(w * h).fill(255);
  const col = (x) => (x - x0) * scale - 0.5,
    row = (z) => (z - z0) * scale - 0.5;
  function disc(x, z, r, strength) {
    const u = col(x),
      v = row(z);
    r = Math.max(0.83, r * scale);
    const x1 = Math.max(0, Math.ceil(u - r)),
      x2 = Math.min(w - 1, Math.floor(u + r));
    const z1 = Math.max(0, Math.ceil(v - r)),
      z2 = Math.min(h - 1, Math.floor(v + r));
    const inv = 1 / (r * r);
    for (let i = z1; i <= z2; i++) {
      const q = (v - i) * (v - i),
        base = i * w;
      for (let j = x1; j <= x2; j++) {
        const t = 1 - ((u - j) * (u - j) + q) * inv;
        if (t > 0) pixels[base + j] *= 1 - strength * t;
      }
    }
  }
  function patch(x, z, a, width, depth, strength) {
    const u = col(x),
      v = row(z),
      c = Math.cos(a),
      s = Math.sin(a);
    const dx = width * scale * 0.5,
      dz = depth * scale * 0.5;
    const r = Math.hypot(dx, dz) + 1.42;
    const x1 = Math.max(0, Math.ceil(u - r)),
      x2 = Math.min(w - 1, Math.floor(u + r));
    const z1 = Math.max(0, Math.ceil(v - r)),
      z2 = Math.min(h - 1, Math.floor(v + r));
    for (let i = z1; i <= z2; i++) {
      const base = i * w;
      for (let j = x1; j <= x2; j++) {
        const a = Math.abs((j - u) * c - (i - v) * s) - dx;
        const b = Math.abs((j - u) * s + (i - v) * c) - dz;
        const t = Math.max(0, Math.max(a, b));
        if (t < 1.42) pixels[base + j] *= 1 - strength * (1 - t / 1.42);
      }
    }
  }
  function canopy(x, z, h) {
    disc(x, z, h * 0.292, 0.53);
    disc(x + h * 0.268, z - h * 0.316, h * 0.481, 0.194);
    disc(x + h * 0.518, z - h * 0.563, h * 0.556, 0.275);
  }
  function house(x, z, yaw, w, d, h) {
    patch(x, z, yaw, w, d, 0.403);
    patch(x + h * 0.299, z - h * 0.361, yaw, w, d, 0.137);
  }
  for (const e of sim.district) {
    if (e.isTree) canopy(e.p.x, e.p.z, e.h);
    else if (e.style) patch(e.p.x, e.p.z, e.yaw, 2.94, 0.99, 0.28);
    else house(e.p.x, e.p.z, e.yaw, e.w, e.d, e.h);
  }
  const region = sim.region.data;
  for (const item of region.cottages) house(...item, 5.48);
  for (const [x, z, h] of region.trees) canopy(x, z, h);
  for (const [x, z, h] of region.shrubs) disc(x, z, h * 1.53, 0.448);
  for (const [x, z, h] of sim.treeCrowns || []) canopy(x, z, h);
  for (const e of sim.decor) {
    if (e.kind === 'oak' || e.kind === 'pine') canopy(e.p.x, e.p.z, e.h);
    if (e.kind === 'garden') canopy(e.p.x, e.p.z, e.r * 1.55);
    if (e.kind === 'fieldstone') patch(e.p.x, e.p.z, e.yaw, e.len, 0.44, 0.32);
  }
  for (const loop of sim.townOutlines) {
    for (let j = 0; j < loop.length; j++) {
      const [x, z] = loop[j],
        [u, v] = loop[(j + 1) % loop.length];
      const angle = Math.atan2(z - v, u - x);
      patch((x + u) / 2, (z + v) / 2, angle, Math.hypot(x - u, z - v), 0.892, 0.397);
    }
  }
  for (const row of sim.townBlocks || []) house(...row, 6.67);
  patch(sim.homePoint.x, sim.homePoint.z, 0, 12.74, 12.74, 0.457);
  const map = new T.DataTexture(pixels, w, h, T.RedFormat);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return { map, uv: new T.Vector4(-x0, -z0, scale / w, scale / h) };
}
