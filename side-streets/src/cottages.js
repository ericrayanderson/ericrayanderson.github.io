// Small shingled homes along the Point. Only the roof and the upper volume
// are closed. Each ground floor has a motorized hinge and real window openings.
import R from '@dimforge/rapier3d-compat';
import { v, random, local, rotate } from './math.js';
import { elevation, site, lift } from './elevation.js';
import { Model, axis, shade } from './model.js';
import { maple, spruce, hydrangea, seasideGrass } from './plants.js';

const trim = 0xf0eedf,
  glass = 0x385368;
const siding = [
  0xc5bfb3, 0xe6e0d1, 0xbebcaa, 0xb0b7bc, 0x8c979d, 0x9b968a, 0xb3b4ac, 0x858680, 0x8da3ae, 0xd1c5ac,
  0xabb0a6,
];
const shingles = [0x424550, 0x484c54, 0x595956, 0x605851, 0x51494a, 0x46484c];
const shutters = [0x33495b, 0x275753, 0x44434b, 0x974535, 0x405d73, 0x375549];

// The end of a hip ridge falls short of the outer walls. Both the
// collision hull and the visible roof need the same pair of endpoints.
const hipEnd = (width, length) => Math.max(0.21, length * 0.5 - width * 0.478);
function cottage(s, entry) {
  const { p, yaw, w, d, h, color, accent, pitch, across, porch, flower } = entry;
  const pt = local(p, yaw),
    half = w * 0.5,
    end = d * 0.5;
  const walls = (entry.walls = []);
  function solid(x, y, z, width, height, depth, c = color) {
    walls.push([c, x, y, z, width, height, depth]);
    s.fix(pt(x, y, z), [width, height, depth], yaw);
  }
  solid(0, 0.024, 0, w, 0.052, d + 0.06, 0xb59777);
  s.fix(pt(0, -entry.plinth * 0.5, 0), [w, entry.plinth, d], yaw);
  if (entry.stoop) {
    const { z, run, rise, top } = entry.stoop;
    const t = Math.atan2(rise, run);
    s.fix(
      pt(0, top - rise * 0.5 - 0.064, z),
      [1.774, 0.127, Math.hypot(run, rise)],
      yaw,
      'stone',
      rotate(yaw).multiply(axis(t))
    );
  }
  solid(0, 1.445, -end + 0.08, w, 2.89, 0.16);
  for (const side of [-1, 1]) solid(side * (half - 0.084), 1.445, 0, 0.168, 2.89, d);
  if (h > 2.89) solid(0, (h + 2.89) / 2, 0, w, h - 2.89, d);
  const wx = w * 0.292;
  let left = -half;
  for (const x of [-wx, 0, wx]) {
    const hole = x === 0 ? 1.29 : 1.206;
    const right = x - hole / 2;
    solid((left + right) / 2, 1.445, end - 0.062, right - left, 2.89, 0.154);
    left = x + hole / 2;
    if (x === 0) {
      const door = s.door(pt(x, 0.055, end - 0.062), yaw, 1.222, false, 2.28);
      door.color = accent;
    } else {
      solid(x, 0.46, end - 0.062, hole, 0.92, 0.154);
      s.prop('glass', pt(x, 0.92, end - 0.058), yaw, { dim: [1.183, 1.417, 0.053] });
    }
  }
  solid((half + left) * 0.5, 1.445, end - 0.062, half - left, 2.89, 0.154);
  solid(0, 2.625, end - 0.062, w, 0.53, 0.154);
  const hull = [];
  for (const k of [-1, 1]) {
    if (across)
      hull.push(
        k * (half + 0.19),
        0,
        -end - 0.26,
        k * (half + 0.19),
        0,
        end + 0.26,
        k * (entry.hip ? hipEnd(d, w) : half + 0.19),
        pitch,
        0
      );
    else
      hull.push(
        -half - 0.26,
        0,
        k * (end + 0.19),
        half + 0.26,
        0,
        k * (end + 0.19),
        0,
        pitch,
        k * (entry.hip ? hipEnd(w, d) : end + 0.19)
      );
  }
  s.shape(pt(0, h, 0), R.ColliderDesc.convexHull(new Float32Array(hull)), yaw);
  if (porch) {
    solid(0, 2.677, end + 0.758, w - 0.61, 0.143, 1.643, trim);
    solid(0, 0.044, end + 0.76, w - 0.7, 0.094, 1.63, 0x978779);
    for (const k of [-1, 1]) {
      const x = half - 0.57;
      for (const a of [0.964, x]) solid(k * a, 1.33, end + 1.409, 0.155, 2.65, 0.155, trim);
      solid(k * (x + 0.962) * 0.5, 0.903, end + 1.409, x - 0.962, 0.093, 0.114, trim);
      solid(k * x, 0.911, end + 0.695, 0.12, 0.093, 1.42, trim);
    }
  } else if (flower) {
    for (const sign of [-1, 1])
      s.shape(pt(sign * wx, 0.38, end + 0.59), R.ColliderDesc.ball(0.632), yaw);
  }
  if (entry.veranda) {
    s.fix(pt(0, 0.172, -end - 0.43), [w * 0.71, 0.343, 0.925], yaw);
    s.fix(pt(0, 2.545, -end - 0.55), [w * 0.71 + 0.293, 0.147, 1.22], yaw);
    for (let k of [-1, 1]) {
      s.fix(pt(k * w * 0.71 * 0.48, 1.26, -end - 0.842), [0.156, 2.53, 0.159], yaw);
      s.fix(pt(k * w * 0.71 * 0.292, 1.138, -end - 0.842), [w * 0.71 * 0.373, 0.103, 0.138], yaw);
    }
  }
  // A simple usable interior. Loose furniture keeps its position even
  // when the outer shell temporarily switches to its distant model.
  const pos = pt(0, 0.054, -end + 0.77);
  if (w * d < 65) {
    s.prop('crate', pos, yaw);
    s.prop('tire', pt(-half + 0.85, 0.05, -0.47), yaw);
  } else {
    s.prop('sofa', pos, yaw);
    s.prop('table', pt(half - 1.26, 0.05, -0.43), yaw + Math.PI / 2);
    s.prop('chair', pt(half - 2.41, 0.05, -0.38), yaw + Math.PI / 2);
    if (w > 8.6 && d > 7) {
      solid(-half + 0.73, 1.028, -end + 0.628, 1.12, 1.96, 0.812, shade(accent, 0.63));
      solid(-half + 0.5, 0.477, 0.058, 0.83, 0.91, d * 0.48, 0x967657);
      solid(-half + 0.5, 0.942, 0.058, 0.914, 0.062, d * 0.49, 0xddd4c1);
      s.prop('soda', pt(-half + 0.61, 0.978, 0.19), yaw);
    }
  }
}
export function district(s, finishes) {
  forestColliders(s);
  const list = (s.district = []),
    rnd = random(7278);
  const profiles = new Map();
  const all = [...s.geo.cottages, ...s.region.data.cottages];
  for (let i = 0; i < all.length; i++) {
    const shape = s.region.data.profiles[i];
    if (shape.length) profiles.set(all[i], shape);
  }
  function plan(footprint, rnd) {
    const [x, z, yaw, w, d] = footprint;
    const p = v(x, 0, z),
      a = local(p, yaw);
    const area = w * d,
      two = area >= 63 && rnd() < (z > 0 ? 0.92 : 0.79);
    const color = rnd.pick(siding),
      accent = rnd.pick(shutters),
      roof = rnd.pick(shingles);
    let h = two ? rnd.range(5.57, 6.31) : rnd.range(2.94, 3.38);
    let across = w > d * 1.05 || w > 13 || rnd() < 0.26;
    let pitch = Math.min((across ? d : w) * rnd.range(0.26, 0.405), 3.66);
    // Use surveyed eave height and ridge rise in decimetres. Keep
    // consuming the same random stream for trim, gardens and porches.
    const profile = profiles.get(footprint);
    if (profile) {
      h = profile[0] * 0.1;
      pitch = Math.abs(profile[1]) * 0.1;
      across = profile[1] < 0;
    }
    const front = a(0, 0, d * 0.5 + 1.69);
    const clear = !s.net.onRoad(front) && s.groundAt(front) === 'grass' && s.isLand(front);
    const porch =
      clear &&
      w > 7.3 &&
      rnd() < 0.59 &&
      [-1, 1].every((k) => !s.net.onRoad(a(k * (w / 2 - 0.44), 0, d * 0.5 + 1.7)));
    const flower =
      !porch &&
      rnd() < 0.769 &&
      [-1, 1].every((k) => {
        const q = a(k * w * 0.292, 0, d * 0.5 + 1.3);
        return !s.net.onRoad(q) && s.isLand(q);
      });
    const seed = Math.floor(90000 * rnd()) + 1;
    const veranda =
      seed % 3 !== 1 &&
      w > 8.2 &&
      [-1, 0, 1].every((k) => {
        const q = a(k * w * 0.34, 0, -d * 0.5 - 1.34);
        return !s.net.onRoad(q) && s.isLand(q);
      });
    // Keep the entire interior level. A short foundation takes up the
    // difference between the lowest and highest point of a sloping lot.
    let low = Infinity,
      high = 0;
    const nx = Math.ceil(w / 1.52),
      nz = Math.ceil(d / 1.52);
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const q = a(w * (i / nx - 0.5), 0, d * (j / nz - 0.5));
        const y = elevation(q.x, q.z);
        low = Math.min(low, y);
        high = Math.max(high, y);
      }
    p.y = high + 0.009;
    const plinth = high - low + 0.097;
    const top = porch ? 0.091 : 0.05,
      threshold = d * 0.5 + (porch ? 1.54 : 0);
    const gap = (len) => {
      const q = a(0, 0, threshold + len);
      return p.y + top - elevation(q.x, q.z);
    };
    let stoop = null;
    if (gap(0.18) > 0.131) {
      let run = Math.max(1.02, Math.min(2.411, gap(0.91) * 1.978));
      while (run > 0.48 && s.net.onRoad(a(0, 0, threshold + run))) run -= 0.23;
      const rise = gap(run) + 0.012;
      if (run > 0.48 && rise > 0.06) stoop = { z: threshold + run * 0.5, run, rise, top };
    }
    const e = {
      p,
      yaw,
      w,
      d,
      h,
      color,
      roof,
      accent,
      pitch,
      across,
      hip: !!profile?.[2],
      porch,
      flower,
      veranda,
      seed,
      plinth,
      stoop,
    };
    return e;
  }
  for (const dimensions of s.geo.cottages) {
    const e = plan(dimensions, rnd);
    // Two state footprints at Esker Point get bespoke buildings instead.
    const key = e.p.x + ',' + e.p.z;
    if (s.customSites?.has(key)) continue;
    const finish = finishes?.get(key);
    if (finish) Object.assign(e, finish);
    list.push(e);
  }
  s.planHomes = (cell) => {
    if (cell.planned) return cell.homes;
    cell.planned = true;
    const rand = random(2012801 + (cell.i + 50) * 1391 + (cell.j + 120) * 34071);
    for (const footprint of cell.cottages) {
      const e = plan(footprint, rand);
      e.regional = true;
      cell.homes.push(e);
    }
    return cell.homes;
  };
  const homes = list.slice(),
    active = new Set();
  s.revision = 0;
  // The player approaches a building well before it needs to be solid.
  // Keep any visited rooms whose contents have actually changed.
  s.streamDistrict = (pos, force = false) => {
    if (!force && s.lastDistrict && s.lastDistrict.distanceToSquared(pos) < 16) return;
    s.lastDistrict = v().copy(pos);
    s.streamGround(pos, force);
    let changed = false;
    const open = (e) => {
      const r2 = (e.p.x - pos.x) ** 2 + (e.p.z - pos.z) ** 2;
      if (r2 > 100 ** 2 || active.has(e)) return;
      const room = Object.create(s);
      room.fixed = s.world.createRigidBody(R.RigidBodyDesc.fixed());
      room.objects = [];
      room.doors = [];
      cottage(room, e);
      s.objects.push(...room.objects);
      s.doors.push(...room.doors);
      e.room = room;
      active.add(e);
      changed = true;
    };
    if (pos.x < 1040 && pos.z > -970) for (const e of homes) open(e);
    s.region.near(pos, 100, (cell) => {
      for (const e of s.planHomes(cell)) open(e);
    });
    for (const e of active) {
      if (e.retained || (e.p.x - pos.x) ** 2 + (e.p.z - pos.z) ** 2 < 129 ** 2) continue;
      const room = e.room,
        door = room.doors[0];
      if (
        door.open ||
        room.objects.some((obj) => obj.moved || obj.removed || obj.stowed || obj === s.held)
      ) {
        e.retained = true;
        if (e.regional) s.keepGround(e.p, 20);
        continue;
      }
      if (!door.body.isSleeping()) continue;
      if (s.focus === door || room.objects.includes(s.focus)) s.focus = null;
      s.world.removeRigidBody(room.fixed);
      s.world.removeRigidBody(door.body);
      s.world.removeRigidBody(door.anchorBody);
      s.doors.splice(s.doors.indexOf(door), 1);
      for (const obj of room.objects) {
        s.world.removeRigidBody(obj.body);
        s.objects.splice(s.objects.indexOf(obj), 1);
      }
      active.delete(e);
      e.room = null;
      changed = true;
    }
    if (changed) s.revision++;
  };
  for (let [x, z, h] of s.geo.trees) {
    const p = site(x, 0, z);
    list.push({
      p,
      h,
      isTree: true,
      yaw: rnd() * 6.28,
      seed: Math.floor(rnd() * 65535) + 1,
      color: rnd.pick([0x567a3a, 0x698644, 0x456c49, 0x7b903f, 0x38674b, 0x59773f, 0x6a8b46]),
    });
  }
  for (const [x, z, h] of s.geo.shrubs) {
    const p = site(x, 0, z);
    s.region.shape(site(x, h * 0.411, z), R.ColliderDesc.ball(h * 0.504), 0, 0.62);
    list.push({ style: 'scrub', p, h, yaw: rnd() * 6.28, seed: Math.floor(rnd() * 65535) + 1 });
  }
  for (const [x, z, yaw, style] of s.geo.gardens) {
    const p = site(x, 0, z);
    if (style === 'picket') {
      s.prop('fence', p, yaw, { dim: [3, 1.03, 0.127], color: 0xf5f1df });
      continue;
    }
    const h = style === 'hedge' ? rnd.range(0.8, 1.23) : rnd.range(0.638, 0.921);
    const pt = local(p, yaw);
    if (style === 'hedge') s.region.fix(pt(0, h * 0.48, 0), [2.96, h * 0.953, 0.915], yaw);
    else
      for (const k of [-1, 0, 1])
        s.region.shape(pt(k * 1.027, h * 0.39, 0), R.ColliderDesc.ball(h * 0.623));
    list.push({ style, p, h, yaw, seed: Math.floor(rnd() * 65535) + 1 });
  }
}
function garden(m, e, far, rnd) {
  m.at(e.p, e.yaw);
  const h = e.h;
  if (e.style === 'scrub') {
    const c = rnd.pick([0x50692c, 0x6e8739, 0x476d39, 0x4e772d]);
    m.blob(c, 0, 0.41 * h, 0, 1.209 * h, 0.69 * h, 0.943 * h);
    if (!far)
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4;
        m.blob(
          shade(c, rnd.range(0.85, 1.31)),
          Math.cos(a) * h * 0.924,
          rnd.range(0.272, 0.542) * h,
          Math.sin(a) * 0.76 * h,
          h * 0.621,
          h * 0.541,
          h * 0.593,
          axis(0.1, a, 0.161)
        );
      }
  } else if (e.style === 'hedge') {
    m.box(0x436337, 0, h * 0.48, 0, 3.07, h, 0.984);
    if (!far)
      for (let i = -3; i <= 3; i++)
        m.blob(
          rnd.pick([0x557839, 0x496d3a, 0x4c753d]),
          i * 0.421,
          h * 0.609,
          0.053,
          0.491,
          h * 0.538,
          0.663,
          axis(0, i * 0.56, 0)
        );
  } else if (far) {
    m.blob(0x496c35, 0, h * 0.379, 0, 1.678, h * 0.67, 0.68);
  } else for (const i of [-1, 0, 1]) hydrangea(m, i * 1.021, 0, rnd, h, true);
}

function gable(m, x, y, z, w, rise, d, wall, roof, far) {
  const theta = Math.atan2(rise, w * 0.5),
    slope = Math.hypot(rise, w * 0.5);
  for (const sign of [-1, 1]) {
    const q = axis(0, 0, -sign * theta);
    m.box(roof, x + sign * w * 0.25, y + rise * 0.5, z, slope + 0.29, 0.17, d + 0.53, q);
    const e = z + sign * d * 0.5;
    m.face(wall, [x - sign * w * 0.5, y, e], [x + sign * w * 0.5, y, e], [x, y + rise, e]);
    if (!far) {
      m.box(
        trim,
        x + sign * w * 0.25,
        y + rise * 0.5 - 0.074,
        z + d / 2 + 0.264,
        slope + 0.32,
        0.19,
        0.039,
        q
      );
      m.box(trim, x + sign * (w * 0.5 + 0.087), y - 0.083, z, 0.148, 0.178, d + 0.57);
    }
  }
  if (!far) m.box(shade(roof, 1.24), x, y + rise + 0.089, z, 0.194, 0.097, d + 0.64);
}
// Keep the same sill heights, shutters, roof silhouette and porch colour
// as a street comes into view, using flat faces for the distant trim.
function panel(m, c, x, y, z, w, h) {
  m.face(
    c,
    [x - w / 2, y - h / 2, z],
    [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z],
    [x - w / 2, y + h / 2, z]
  );
}
function upperWindows(h) {
  const n = Math.min(4, Math.floor((h + 0.61) / 2.779));
  const heights = [];
  for (let i = 1; i < n; i++) heights.push(1.646 + ((h - 3.101) * i) / (n - 1));
  return heights;
}
function facade(m, e) {
  const { p, yaw, w, d, h, accent, porch, seed } = e;
  const end = d / 2;
  for (let k = 0; k < 4; k++) {
    m.at(p, yaw + (k * Math.PI) / 2);
    const span = k % 2 ? d : w,
      z = (k % 2 ? w : d) / 2;
    const wx = span * (k % 2 ? 0.245 : 0.292);
    for (let sign of [-1, 1]) {
      panel(m, trim, sign * (span * 0.5 - 0.081), h * 0.5, z + 0.051, 0.164, h);
    }
    for (const y of [1.646, ...upperWindows(h)]) {
      const row = [-wx, wx];
      if ((k === 0 && y > 3 && w >= 7.7) || (k === 2 && w >= 8)) row.push(0);
      for (const x of row) {
        if (k !== 2 && w > 8 && seed % 3 !== 1)
          for (const side of [-1, 1]) panel(m, accent, x + 0.927 * side, y, z + 0.043, 0.319, 1.59);
        panel(m, trim, x, y, z + 0.06, 1.475, 1.585);
        panel(m, glass, x, y, z + 0.122, 1.241, 1.398);
        panel(m, trim, x, y + 0.027, z + 0.18, 1.267, 0.071);
      }
    }
    panel(m, trim, 0, h - 0.08, z + 0.051, span, 0.147);
  }
  m.at(p, yaw);
  panel(m, trim, 0, 1.298, end + 0.081, 1.524, 2.401);
  panel(m, accent, 0, 1.225, end + 0.137, 1.233, 2.295);
  panel(m, trim, 0, 2.94, end + 0.051, w, 0.106);
  if (porch) {
    m.box(e.roof, 0, 2.735, end + 0.773, w - 0.54, 0.17, 1.775, axis(0.078));
    for (const k of [-1, 1]) {
      for (const x of [0.964, w / 2 - 0.57]) panel(m, trim, k * x, 1.354, end + 1.41, 0.158, 2.634);
      panel(m, trim, k * (w / 4 + 0.197), 0.91, end + 1.41, w / 2 - 1.54, 0.142);
    }
  }
}
function drawCottage(m, e, far, rnd) {
  const { w, d, h, color, roof, accent, across, pitch, porch, flower, p, yaw } = e;
  const end = d * 0.5,
    half = w * 0.5,
    wx = w * 0.292;
  const center = v().copy(p);
  m.at(center, yaw);
  m.box(0xa09485, 0, -e.plinth * 0.5, 0, w, e.plinth, d);
  if (e.stoop && !far) {
    const { z, run, rise, top } = e.stoop;
    const n = Math.max(2, Math.ceil(rise / 0.169));
    for (let j = 0; j < n; j++) {
      const high = ((n - j) * rise) / n;
      m.box(
        0x968574,
        0,
        top - rise + high * 0.5 - 0.029,
        z + run * ((j + 0.5) / n - 0.5),
        1.827,
        high + 0.046,
        run / n + 0.008
      );
    }
  }
  if (far) m.box(color, 0, h / 2, 0, w, h, d);
  else for (const wall of e.walls) m.box(...wall);
  const upper = upperWindows(h);
  const window = (x, y, z, real = false, s = 1) => {
    if (!real) {
      m.box(trim, x, y, z, 1.48, 1.59, 0.082);
      m.box(glass, x, y, z + s * 0.047, 1.239, 1.409, 0.054);
    } else {
      for (const k of [-1, 1]) {
        m.box(trim, x + 0.667 * k, y, z, 0.125, 1.545, 0.122);
        m.box(trim, x, y + 0.752 * k, z, 1.426, 0.096, 0.136);
      }
    }
    m.box(trim, x, y + 0.054, z + s * 0.106, 1.3, 0.061, 0.064);
    m.box(trim, x, y, z + s * 0.114, 0.047, 1.399, 0.065);
    m.box(trim, x, y - 0.753, z + s * 0.048, 1.578, 0.094, 0.247);
    if (s === 1 && w > 8 && e.seed % 3 !== 1)
      for (const side of [-1, 1]) m.box(accent, x + side * 0.928, y, z + 0.035, 0.321, 1.59, 0.1);
  };
  if (far) facade(m, e);
  else {
    for (const side of [-1, 1]) {
      window(wx * side, 1.646, end + 0.056, true);
      for (const y of upper) window(wx * side, y, end + 0.047);
    }
    if (w >= 7.7) for (const y of upper) window(0, y, end + 0.051);
    if (w >= 8) window(0, 1.616, -end - 0.041, false, -1);
    if (w > 8) for (const y of upper) window(0, y, -end - 0.041, false, -1);
    if (e.veranda) {
      const width = w * 0.71;
      m.box(0x968c82, 0, 0.172, -end - 0.43, width, 0.343, 0.925);
      for (let k of [-1, 1]) {
        m.box(trim, k * width * 0.48, 1.26, -end - 0.842, 0.156, 2.53, 0.159);
        m.box(trim, k * width * 0.292, 1.138, -end - 0.842, width * 0.373, 0.103, 0.138);
      }
      m.box(roof, 0, 2.545, -end - 0.55, width + 0.293, 0.147, 1.22, axis(-0.124));
    }
    for (const sign of [-1, 1]) {
      m.box(trim, sign * (half - 0.092), h / 2, end + 0.05, 0.161, h, 0.124);
      m.box(trim, sign * 0.678, 1.246, end + 0.061, 0.148, 2.377, 0.116);
      m.box(trim, sign * (half - 0.074), h * 0.5, -end - 0.033, 0.171, h, 0.142);
      m.box(0xb9b8a4, 0, 0.158, -end - 0.029, w, 0.317, 0.108);
      if (w > 8.7 && e.seed % 4 === 0) {
        m.box(trim, sign * (half - 0.405), h * 0.46, end + 0.099, 0.09, h * 0.92, 0.145);
        m.box(0xc9c6b7, sign * (half - 0.407), 0.359, end + 0.157, 0.145, 0.169, 0.244);
      }
      window(sign * wx, 1.61, -end - 0.046, false, -1);
      for (const y of upper) window(sign * wx, y, -end - 0.047, false, -1);
    }
    m.box(trim, 0, 2.418, end + 0.067, 1.5, 0.147, 0.119);
    m.box(trim, 0, 2.94, end + 0.057, w + 0.078, 0.111, 0.11);
    if (!porch) {
      m.box(trim, 0, 2.52, end + 0.31, 1.842, 0.144, 0.84, axis(0.148));
      m.box(0x393b40, 0.92, 2.162, end + 0.198, 0.183, 0.37, 0.214);
      m.box(0xffdea2, 0.92, 2.16, end + 0.23, 0.167, 0.209, 0.19);
    } else {
      for (let k of [-1, 1]) {
        for (let x = 1.12; x < half - 0.61; x += 0.187)
          m.box(trim, x * k, 0.486, end + 1.41, 0.061, 0.853, 0.063);
        for (let z = 0.16; z < 1.4; z += 0.195)
          m.box(trim, (half - 0.57) * k, 0.486, end + z, 0.062, 0.853, 0.066);
      }
      m.box(roof, 0, 2.761, end + 0.783, w - 0.53, 0.088, 1.81, axis(0.078));
    }
    // Fine clapboard edges above the openings and below the sill.
    for (let y = 0.21; y < h - 0.09; y += 0.205) {
      const intervals =
        (y > 2.4 && y < 3.09) || y > h - 0.633
          ? [[0, w - 0.29]]
          : y < 0.84
            ? [
                [w * 0.25 + 0.29, half - 0.793],
                [-w * 0.25 - 0.29, half - 0.793],
              ]
            : [];
      for (const [x, len] of intervals) {
        const x1 = x - len * 0.5,
          x2 = x + len * 0.5;
        m.face(
          shade(color, 0.81),
          [x1, y, end + 0.02],
          [x2, y, end + 0.02],
          [x2, y + 0.032, end + 0.02],
          [x1, y + 0.032, end + 0.02]
        );
      }
    }
    if (flower)
      for (const sign of [-1, 1]) {
        const x = sign * wx,
          z = end + 0.665;
        m.blob(0x456239, x, 0.435, z, 0.951, 0.778, 0.825, axis(0.22, 0.17, 0.031));
        for (let i = 0; i < 8; i++)
          m.blob(
            rnd.pick([0x7d94d1, 0xc0bfec, 0x788dc8, 0x91b3da]),
            x + rnd.range(-0.694, 0.694),
            rnd.range(0.62, 0.975),
            z + rnd.range(0.1, 0.532),
            rnd.range(0.125, 0.22)
          );
      }
    for (const sign of [-1, 1]) {
      m.at(p, yaw + (sign * Math.PI) / 2);
      for (const t of [-0.245, 0.245]) {
        window(t * d, 1.68, half + 0.036);
        for (const y of upper) window(t * d, y, half + 0.043);
      }
      m.box(trim, 0, h - 0.093, half + 0.07, d + 0.05, 0.138, 0.15);
    }
  }
  m.at(p, yaw + (across ? Math.PI / 2 : 0));
  const span = across ? d : w,
    length = across ? w : d;
  if (e.hip) {
    const ridge = hipEnd(span, length),
      x = span * 0.5 + 0.212,
      z = length * 0.5 + 0.212;
    for (const k of [-1, 1]) {
      m.face(
        roof,
        [k * x, h, -k * z],
        [0, h + pitch, -k * ridge],
        [0, h + pitch, k * ridge],
        [k * x, h, k * z]
      );
      m.face(roof, [-k * x, h, k * z], [k * x, h, k * z], [0, h + pitch, k * ridge]);
      m.box(trim, k * x, h - 0.061, 0, 0.112, 0.162, z * 2 + 0.075);
      m.box(trim, 0, h - 0.061, k * z, x * 2 + 0.075, 0.162, 0.112);
      if (!far)
        for (const j of [-1, 1])
          m.rod(shade(roof, 1.17), [x * j, h, z * k], [0, h + pitch, ridge * k], 0.052, 5);
    }
    m.box(shade(roof, 1.22), 0, h + pitch, 0, 0.153, 0.153, ridge * 2 + 0.076);
    return;
  }
  if (pitch < 0.39) {
    m.box(roof, 0, h + pitch / 2, 0, span + 0.385, pitch, length + 0.385);
    m.box(trim, 0, h - 0.087, 0, span + 0.27, 0.174, length + 0.27);
    return;
  }
  gable(m, 0, h, 0, span, pitch, length, color, roof, far);
  if (far && pitch > 2.14) {
    panel(m, trim, 0, h + 0.85, length / 2 + 0.071, 0.92, 0.918);
    panel(m, glass, 0, h + 0.85, length / 2 + 0.133, 0.737, 0.717);
  } else if (pitch > 2.14) {
    m.box(trim, 0, h + 0.85, length / 2 + 0.066, 0.92, 0.918, 0.12);
    m.box(glass, 0, h + 0.85, length / 2 + 0.134, 0.737, 0.717, 0.047);
    m.box(trim, 0, h + 0.85, length / 2 + 0.165, 0.064, 0.76, 0.041);
  }
  if (e.seed % 3 !== 0) {
    m.box(0x8b6b58, span * 0.281, h + pitch * 0.71, length * 0.189, 0.816, pitch * 0.73, 0.773);
    m.box(0x664e44, span * 0.281, h + pitch * 1.06, length * 0.189, 0.921, 0.17, 0.854);
  }
  if (!e.shedDormer && across && w > 8.2 && pitch > 2.27) {
    m.at(p, yaw);
    const large = e.seed % 3 === 1;
    for (const x of large ? [0] : [-w * 0.23, w * 0.23]) {
      const width = large ? w * 0.41 : 2.161;
      const rise = large ? 1.407 : 0.912;
      m.box(color, x, h + 0.69, end - 1.116, width, 1.36, 2.1);
      gable(m, x, h + 1.344, end - 1.193, width, rise, 2.496, color, roof, far);
      if (far) {
        panel(m, trim, x, h + 0.726, end + 0.03, 1.2, 1.17);
        panel(m, glass, x, h + 0.726, end + 0.09, 0.978, 0.94);
        continue;
      }
      m.box(trim, x, h + 0.726, end - 0.017, 1.2, 1.17, 0.143);
      m.box(glass, x, h + 0.726, end + 0.063, 0.978, 0.94, 0.056);
      m.box(trim, x, h + 0.726, end + 0.097, 0.057, 0.96, 0.054);
    }
  }
}

const tile = 40;
// Bake only what can be seen. This keeps the cost of a road lined with
// hundreds of homes and trees close to that of a single block.
export function districtView(s, scene, material) {
  const grid = new Map();
  function add(entry) {
    const x = Math.floor(entry.p.x / tile),
      z = Math.floor(entry.p.z / tile);
    const key = 1000 * x + z;
    if (!grid.has(key)) grid.set(key, { items: [], x: (x + 0.5) * tile, z: (z + 0.5) * tile });
    grid.get(key).items.push(entry);
  }
  for (const entry of s.district) add(entry);
  // Cordgrass is passable. The soft ground below it changes tire grip.
  const r = random(883);
  for (let i = -460; i < 410; i += 4.44)
    for (let j = -360; j < 262; j += 4.44) {
      const p = v(i + r.range(-1.73, 1.73), 0, j + r.range(-1.73, 1.73));
      if (!s.isMarsh(p) || s.groundAt(p) !== 'marsh') continue;
      const h = r.range(0.426, 1.002) * (0.996 + 0.247 * Math.sin(0.1 * p.x + 0.057 * p.z));
      add({ reeds: true, p: lift(p), h, yaw: r() * Math.PI * 2, seed: Math.floor(r() * 104863) + 1 });
    }
  const drawn = new Set();
  let visible = [],
    last;
  const attach = (cell) => {
    if (drawn.has(cell)) return;
    drawn.add(cell);
    for (const entry of s.planHomes(cell)) add(entry);
    const rnd = random(331 + (cell.i + 75) * 2911 + (cell.j + 58) * 15383);
    for (const [x, z, h] of cell.trees) {
      add({
        p: site(x, 0, z),
        h,
        isTree: true,
        yaw: rnd() * 6.28,
        seed: Math.floor(rnd() * 65535) + 1,
        color: rnd.pick([0x567a3a, 0x698644, 0x456c49, 0x7b903f, 0x38674b, 0x59773f, 0x6a8b46]),
      });
    }
    for (const [x, z, h] of cell.shrubs) {
      add({
        style: 'scrub',
        p: site(x, 0, z),
        h,
        yaw: rnd() * 6.28,
        seed: Math.floor(rnd() * 65535) + 1,
      });
    }
  };
  function remove(cell, k) {
    if (!cell[k]) return;
    scene.remove(cell[k]);
    cell[k].geometry.dispose();
    cell[k] = null;
  }
  function find(p) {
    if (last && last.distanceToSquared(p) < 25 * 25) return;
    last = v().copy(p);
    s.region.near(p, 373, attach);
    // Include an extra margin for blocks that crossed the draw boundary.
    // A fast trip back home must also evict the previous district.
    for (const cell of visible) {
      if ((cell.x - p.x) ** 2 + (cell.z - p.z) ** 2 > 360 ** 2) {
        remove(cell, 'near');
        remove(cell, 'far');
      }
    }
    visible = [];
    const radius = Math.ceil(360 / tile) + 1;
    const cx = Math.floor(p.x / tile),
      cz = Math.floor(p.z / tile);
    for (let i = cx - radius; i <= cx + radius; i++)
      for (let j = cz - radius; j <= cz + radius; j++) {
        const cell = grid.get(1000 * i + j);
        if (cell) visible.push(cell);
      }
  }
  function create(cell, far) {
    const m = new Model();
    for (const e of cell.items) {
      const rnd = random(e.seed);
      if (e.reeds) {
        m.at(e.p, e.yaw);
        seasideGrass(m, e.h, rnd, far);
      } else if (e.style) garden(m, e, far, rnd);
      else if (e.isTree) {
        m.at(e.p, e.yaw);
        if (e.seed % 6 === 0) spruce(m, e.h, e.color, rnd, far);
        else if (!far) maple(m, e.h, e.color, rnd);
        else {
          m.box(0x54463b, 0, e.h * 0.316, 0, e.h * 0.09, e.h * 0.62, e.h * 0.09);
          m.blob(e.color, 0, e.h * 0.722, 0, e.h * 0.387, e.h * 0.364, e.h * 0.389);
          for (const side of [-1, 1])
            m.blob(
              shade(e.color, side > 0 ? 0.834 : 1.132),
              side * e.h * 0.243,
              e.h * 0.673,
              side * 0.139 * e.h,
              e.h * 0.237,
              e.h * 0.228,
              e.h * 0.221
            );
        }
        if (e.h > 11.5 && e.seed % 4 !== 1) {
          // Low brambles between trunks are soft, like the marsh grass.
          const r = random(e.seed + 793);
          const n = far ? 3 : 9;
          const tint = r.pick([0x456835, 0x627b35, 0x607736, 0x4a662e]);
          for (let k = 0; k < n; k++) {
            const a = r.range(0, Math.PI * 2),
              reach = r.range(0.61, 1.724);
            const size = r.range(0.492, 1.22);
            m.blob(
              shade(tint, r.range(0.764, 1.21)),
              reach * Math.sin(a),
              0.416 * size,
              reach * Math.cos(a),
              size * 1.242,
              0.674 * size,
              0.982 * size
            );
          }
        }
      } else drawCottage(m, e, far || !e.walls, rnd);
    }
    const mesh = m.build(scene, material, 0, 0, 0, !far);
    mesh.receiveShadow = true;
    return mesh;
  }
  return (p, economy, mobile) => {
    const near = economy ? 55 : mobile ? 64 : 68,
      far = economy ? 178 : mobile ? 220 : 262;
    find(p);
    for (const cell of visible) {
      const dist = (cell.x - p.x) ** 2 + (cell.z - p.z) ** 2;
      const detailed = dist < near * near || (cell.near?.visible && dist < (near + 9) ** 2);
      const onScreen = dist < far * far;
      if (onScreen) {
        if (detailed) cell.near ??= create(cell, false);
        else cell.far ??= create(cell, true);
      }
      if (cell.near) cell.near.visible = detailed;
      if (cell.far) cell.far.visible = onScreen && !detailed;
      for (const k of ['near', 'far']) {
        if (!cell[k] || dist < ((k === 'near' ? near : far) + 66) ** 2) continue;
        remove(cell, k);
      }
    }
  };
}
// Isolated groups of trunks share a broad-phase entry. The mesh preserves
// the gap between each pair of trees, including under the crowns.
export function forestColliders(s, trees = s.geo.trees) {
  const cells = new Map();
  for (const [x, z, h] of trees) {
    const key = Math.floor(x / 56) * 1000 + Math.floor(z / 56);
    if (!cells.has(key)) cells.set(key, { xyz: [], idx: [] });
    const { xyz, idx } = cells.get(key),
      base = elevation(x, z);
    const a = xyz.length / 3,
      n = 7;
    for (let j = 0; j < n; j++) {
      const dx = h * Math.sin((j * 2 * Math.PI) / n),
        dz = h * Math.cos((j * 2 * Math.PI) / n);
      xyz.push(
        x + dx * 0.048,
        base - 0.08,
        z + dz * 0.048,
        x + dx * 0.036,
        base + h * 0.612,
        z + dz * 0.036
      );
      const i = a + j * 2,
        k = a + ((j + 1) % n) * 2;
      idx.push(i, k, k + 1, i, k + 1, i + 1);
      if (j > 0 && j < n - 1) idx.push(a + 1, i + 1, k + 1, a, k, i);
    }
    if (h > 7.3) {
      // Crown polyhedron, with a more generous clearance for low branches.
      const b = xyz.length / 3;
      xyz.push(x, base + 0.465 * h, z, x, base + 1.012 * h, z);
      for (let j = 0; j < n; j++) {
        const dx = h * Math.sin((j * 2 * Math.PI) / n),
          dz = h * Math.cos((j * 2 * Math.PI) / n);
        xyz.push(x + dx * 0.316, base + h * 0.68, z + dz * 0.316);
        const i = b + 2 + j,
          k = b + 2 + ((j + 1) % n);
        idx.push(b, k, i, b + 1, i, k);
      }
    }
  }
  for (const { xyz, idx } of cells.values()) {
    const col = s.shape(
      v(),
      R.ColliderDesc.trimesh(Float32Array.from(xyz), Uint32Array.from(idx)),
      0,
      0.66
    );
    s.surfaces.set(col.handle, 'wood');
  }
}
