import * as T from 'three';
import { distance, local, rotate } from './math.js';
import { Model, axis, mesh, shade } from './model.js';
import { elevation } from './elevation.js';

// Keep each landmark's physical dimensions, furniture and visual details in
// one coordinate system. Build its mesh and lettering only when in sight.
export function landmark(s, p, yaw = 0, range = 220) {
  const pt = local(p, yaw),
    walls = [],
    details = [],
    signs = [];
  const site = {
    p,
    yaw,
    pt,
    range,
    walls,
    details,
    signs,
    box(color, x, y, z, w, h, d, a = 0, material = 'stone') {
      const q = typeof a === 'number' ? (a ? rotate(a) : undefined) : a;
      s.fix(pt(x, y, z), [w, h, d], yaw, material, q && rotate(yaw).multiply(q));
      if (color != null) walls.push([color, x, y, z, w, h, d, q]);
    },
    prop(kind, x, y, z, a = 0, extra) {
      return s.prop(kind, pt(x, y, z), yaw + a, extra);
    },
    door(x, z, w, a = 0, color = 0x295347, h = 2.51, y = 0) {
      const door = s.door(pt(x, y, z), yaw + a, w, false, h);
      door.color = color;
      return door;
    },
    detail(fn) {
      details.push(fn);
    },
    sign(title, x, y, z, w, h, options = {}) {
      signs.push({ title, p: pt(x, y, z), yaw: yaw + (options.a || 0), w, h, options });
    },
  };
  (s.landmarks ??= []).push(site);
  return site;
}

function paintSign(ctx, W, H, { title, options }) {
  const { bg = '#163b42', color = '#fff7dd', trim, small, face = 'Georgia,serif', vertical } = options;
  ctx.fillStyle = bg;
  ctx.fillRect(-5, -5, W + 10, H + 10);
  if (trim) {
    const b = Math.max(3, H * 0.063);
    ctx.strokeStyle = trim;
    ctx.lineWidth = Math.max(2, b * 0.36);
    ctx.strokeRect(b, b, W - 2 * b, H - 2 * b);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  if (options.paint) options.paint(ctx, W, H, { title, options });
  else if (vertical) {
    const dy = (H * 0.92) / title.length;
    ctx.font = '900 ' + Math.round(dy * 1.04) + 'px ' + face;
    for (let j = 0; j < title.length; j++)
      ctx.fillText(title[j], W * 0.5, H * 0.04 + dy * (j + 0.569), W * 0.81);
  } else {
    ctx.font = 'bold ' + Math.round(H * (small ? 0.49 : 0.67)) + 'px ' + face;
    ctx.fillText(title, W / 2, H * (small ? 0.366 : 0.527), W * 0.914);
    if (small) {
      ctx.fillStyle = trim || color;
      ctx.font = 'bold ' + Math.round(H * 0.216) + 'px sans-serif';
      ctx.fillText(small, W / 2, H * 0.766, W * 0.83);
    }
  }
}
// Pack labels from one small patch of street into a single texture.
// Short distance to a sign deserves more pixels than the far end of a
// hanging placard, but a tiny shop sign doesn't need a 768px canvas.
function lettering(group, labels) {
  if (!labels.length) return;
  const pad = 5;
  const pieces = labels.map((label) => {
    const { w, h, title, options } = label;
    const W = options.vertical
      ? 108
      : Math.ceil(Math.min(700, Math.max(164, w * 88, title.length * 23)));
    const H = Math.max(42, Math.min(546, Math.round((W * h) / w)));
    return { W, H, label };
  });
  pieces.sort((a, b) => b.H - a.H);
  // Stack in columns, starting a second page only for a very busy block.
  let page = [],
    height = 0,
    width = 0,
    colStart = 0,
    colWidth = 0,
    y = 0;
  for (const { W, H, label } of pieces) {
    if (y + H + pad * 2 > 1024) {
      colStart = width;
      colWidth = 0;
      y = 0;
    }
    if (colStart + W + pad * 2 > 2048) {
      signsMesh(group, page, width, height);
      page = [];
      width = height = colStart = colWidth = y = 0;
    }
    colWidth = Math.max(colWidth, W + 2 * pad);
    width = Math.max(width, colStart + colWidth);
    page.push({ x: colStart + pad, y: y + pad, W, H, label });
    y += H + 2 * pad;
    height = Math.max(height, y);
  }
  signsMesh(group, page, width, height);
}

function signsMesh(group, page, width, height) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d'),
    vertices = [],
    uv = [],
    indices = [];
  for (const { x, y, W, H, label } of page) {
    ctx.save();
    ctx.translate(x, y);
    paintSign(ctx, W, H, label);
    ctx.restore();
    const {
      w,
      h,
      p,
      yaw,
      options: { both, tilt },
    } = label;
    const face = (turn, depth = 0) => {
      const normal = rotate(turn);
      if (tilt) normal.multiply(axis(tilt));
      const first = vertices.length / 3;
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const pt = new T.Vector3(w * (a - 0.5), h * (b - 0.5), depth).applyQuaternion(normal).add(p);
        vertices.push(pt.x, pt.y, pt.z);
        uv.push((x + W * a) / width, 1 - (y + H * (1 - b)) / height);
      }
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    };
    face(yaw);
    if (both) face(yaw + Math.PI, both);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  mesh(group, geo, new T.MeshBasicMaterial({ map }), 0, 0, 0, false);
}

// Small lamps, signs and street furniture can share geometry. Keep more
// detailed buildings in smaller batches to retain useful frustum culling.
function batches(s) {
  const byCell = new Map();
  for (const place of s.landmarks || []) {
    if (!place.details.length && !place.walls.length && !place.signs.length) continue;
    const { p, range } = place;
    const cell = place.details.length > 3 ? 22 : 39;
    const i = Math.floor(p.x / cell),
      j = Math.floor(p.z / cell);
    const key = place.moving ? place : [i, j, cell, Math.round(range / 64)].join('/');
    let batch = byCell.get(key);
    if (!batch) {
      const center = p.clone();
      batch = { sites: [], p: center, range: 0 };
      byCell.set(key, batch);
    }
    batch.range = Math.max(batch.range, range + distance(batch.p, p) * 0.64);
    batch.sites.push(place);
  }
  return Array.from(byCell.values());
}
export function landmarksView(s, scene, town) {
  const sites = batches(s);
  function build(batch) {
    const g = (batch.group = new T.Group());
    const m = new Model(),
      labels = [];
    for (const place of batch.sites) {
      m.at(place.p, place.yaw);
      for (const args of place.walls) m.box(...args);
      for (const fn of place.details) {
        m.at(place.p, place.yaw);
        fn(m, g, place.pt, town);
      }
      labels.push(...place.signs);
    }
    if (m.p.length) m.build(g, town);
    lettering(g, labels);
    scene.add(g);
  }
  function unload(place) {
    const g = place.group;
    scene.remove(g);
    g.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      if (o.material !== town) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    place.group = null;
  }
  // Spread more distant arrivals over several frames, but never delay
  // the scenery immediately around a new spawn or a recovered car.
  return (p) => {
    let added = false;
    for (const site of sites) {
      const d = distance(p, site.p);
      if (!site.group && d < site.range && (!added || d < 115)) {
        build(site);
        added = true;
      } else if (site.group && d > site.range + 68) unload(site);
      site.group?.userData.update?.();
    }
  };
}

// Relative ground height at a local point, useful on the sloping shore.
export function grade(site, x, z) {
  const q = site.pt(x, 0, z);
  return elevation(q.x, q.z) - q.y;
}
export function rail(site, x, z, w, a = 0, color = 0x253137, h = 1.08, y = 0, spacing = 0.19) {
  site.box(null, x, y + h * 0.5, z, w, h, 0.089, a);
  site.detail((m, g, pt) => {
    m.at(pt(x, y, z), site.yaw + a);
    m.box(color, 0, h, 0, w + 0.02, 0.07, 0.081);
    m.box(color, 0, 0.12, 0, w, 0.045, 0.06);
    const n = Math.ceil(w / spacing);
    for (let j = 0; j <= n; j++) {
      const post = j % 10 === 0 || j === n;
      const t = post ? 0.065 : 0.022;
      m.box(color, w * (j / n - 0.5), h * 0.5, 0, t, h + (post ? 0.12 : 0), t);
    }
  });
}

// Ridge along local X. Give the gables siding, bargeboards and a ridge cap.
export function gable(m, x, y, z, w, d, rise, siding, roof, trim = 0xf7f2db) {
  const angle = Math.atan2(rise, d * 0.5),
    run = Math.hypot(rise, d * 0.5);
  for (const side of [-1, 1]) {
    const end = x + side * w * 0.5;
    m.face(siding, [end, y, z - side * d * 0.5], [end, y + rise, z], [end, y, z + side * d * 0.5]);
    m.box(roof, x, y + rise * 0.5, z + side * d * 0.25, w + 0.79, 0.18, run + 0.53, axis(side * angle));
    m.box(trim, x, y - 0.126, z + side * (d * 0.5 + 0.38), w + 0.72, 0.235, 0.108);
    for (const s of [-1, 1]) {
      m.box(
        trim,
        end + 0.405 * side,
        y + rise * 0.5,
        z + s * d * 0.25,
        0.1,
        0.234,
        run + 0.52,
        axis(s * angle)
      );
    }
  }
  m.box(shade(roof, 0.74), x, y + rise + 0.063, z, w + 0.87, 0.169, 0.267);
}

// A compact, permanently set timber sign with a readable face in both directions.
export function roadsideSign(
  s,
  p,
  yaw,
  title,
  small,
  w = 4.6,
  h = 1.48,
  bg = '#174454',
  trim = '#eacb8a'
) {
  const site = landmark(s, p, yaw, 160);
  for (const side of [-1, 1]) site.box(0xe8d5ad, side * (w * 0.5 + 0.079), 1.3, 0, 0.18, 3.12, 0.21);
  site.box(0x293c3b, 0, 1.79, 0, w, h, 0.148);
  site.sign(title, 0, 1.79, 0.081, w, h, { bg, trim, small, both: 0.162 });
  return site;
}
