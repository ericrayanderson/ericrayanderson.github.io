import R from '@dimforge/rapier3d-compat';
import * as T from 'three';
import { v, rotate, distance, clamp } from './math.js';
import { site } from './elevation.js';
import { Model, axis, mesh, shade } from './model.js';
import { landmark, rail, gable } from './landmarks.js';

const steel = 0x77878a,
  gray = 0x9fa9a6,
  dark = 0x46545c,
  iron = 0x2d373f,
  yellow = 0xffbb1e,
  ivory = 0xf8f0db,
  red = 0xd73628,
  right = Math.PI / 2;
const towerHeight = 9.79,
  balance = 7.18,
  arm = 9.63,
  maxLift = 1.169;
const west = -11.32,
  east = 61.55;
const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t, 0, 1));

// A single leaf with an overhead parallel linkage. The upper beams
// rotate with the deck. The two weights remain upright throughout.
// The collision bodies drive the visible moving parts as well.
export function drawbridge(s) {
  const [x, z, yaw, length] = s.region.data.bridge;
  const p = site(x, 0, z);
  const b = landmark(s, p, yaw, 337);
  b.moving = true;
  const { pt } = b;
  const frame = rotate(yaw),
    inverse = frame.clone().invert();
  const parts = [],
    controls = [];
  function moving(transform, draw) {
    const [base, q] = transform(0, 0);
    const body = s.world.createRigidBody(
      R.RigidBodyDesc.fixed().setTranslation(base.x, base.y, base.z).setRotation(q)
    );
    parts.push({ body, transform, draw });
    return (x, y, z, w, h, d) => {
      const desc = R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setFriction(0.78)
        .setTranslation(x, y, z);
      return s.world.createCollider(desc, body);
    };
  }
  const tilt = (angle) => frame.clone().multiply(axis(0, 0, angle));
  const slab = moving(
    (a) => [p, tilt(a)],
    (m, g) => deck(m, g, 0, length, true)
  );
  const road = slab(length / 2, -0.469, 0, length, 0.938, 15.52);
  s.surfaces.set(road.handle, 'ground');
  const top = moving((a) => [pt(0, towerHeight, 0), tilt(a)], lever);
  for (const k of [-1, 1]) {
    slab(length / 2, 0.083, 6.445 * k, length, 0.166, 2.61);
    slab(length / 2, 0.562, 5.249 * k, length, 1.077, 0.226);
    slab(length / 2, 0.635, 7.696 * k, length, 1.13, 0.097);
    top((arm - balance) / 2, 0, k * 5.64, arm + balance, 1.07, 0.694);
    const suspend = moving((a) => [pt(arm * Math.cos(a), arm * Math.sin(a), k * 5.64), frame], tie);
    suspend(0, towerHeight / 2, 0, 0.32, towerHeight, 0.34);
    const weight = moving(
      (a) => [pt(-balance * Math.cos(a), towerHeight - balance * Math.sin(a), k * 3.996), frame],
      (m) => counterweight(m, k)
    );
    weight(0, 0, 0, 5.072, 4.53, 3.807);
  }
  for (const x of [west, east]) {
    for (const k of [-1, 1]) {
      for (const walk of [false, true]) {
        const z = k * (walk ? 7.681 : 5.29);
        const len = walk ? 2.368 : 5.274;
        b.box(gray, x, 0.776, z, 0.404, 1.554, walk ? 0.199 : 0.34);
        const gate = moving(
          (a, lower) => [pt(x, 1.292, z), frame.clone().multiply(axis(-k * lower * right))],
          (m) => gateArm(m, len)
        );
        gate(0, len * 0.5, 0, 0.143, len, 0.128);
      }
    }
  }

  // The approach and machinery stay fixed even when the river is open.
  for (const [lo, hi] of [
    [-8.66, 0],
    [length, 59.11],
  ]) {
    const x = (lo + hi) / 2,
      w = hi - lo;
    for (const k of [-1, 1]) {
      b.box(null, x, 0.083, k * 6.445, w, 0.166, 2.61);
      b.box(null, x, 0.562, k * 5.249, w, 1.077, 0.226);
      rail(b, x, 7.69 * k, w, 0, iron, 1.061, 0.166, 0.235);
    }
    b.detail((m, g) => deck(m, g, lo, w, false));
  }
  cranks(b, moving, tilt);
  machinery(b);
  operatorHouse(b);
  trafficLights(b);
  for (const [x, side] of [
    [west - 2.94, -1],
    [east + 2.92, 1],
  ]) {
    // The buttons stand on dry land, outside the gates and counterweights.
    const base = pt(x, 1.205, side * 7.187);
    const body = s.world.createRigidBody(
      R.RigidBodyDesc.fixed().setTranslation(base.x, base.y, base.z).setRotation(frame)
    );
    s.world.createCollider(R.ColliderDesc.cuboid(0.36, 0.647, 0.218), body);
    controls.push({ type: 'bridge', name: 'Mystic drawbridge', body, dim: [0.72, 1.294, 0.436] });
    b.box(iron, x, 0.39, side * 7.187, 0.21, 0.765, 0.223);
    b.detail((m) => {
      const z = side * 7.187;
      m.box(dark, x, 1.215, z, 0.752, 1.292, 0.44);
      m.box(yellow, x, 1.64, z, 0.781, 0.45, 0.471);
      m.box(0xece1c7, x, 1.052, z, 0.658, 0.595, 0.475);
      m.tube(iron, x, 1.076, z - side * 0.25, 0.198, 0.08, 12, axis(right));
      m.tube(0xcd392a, x, 1.076, z - side * 0.311, 0.136, 0.084, 12, axis(right));
    });
    b.sign('LIFT', x, 1.645, side * 6.943, 0.706, 0.387, {
      a: side === 1 ? Math.PI : 0,
      bg: '#ffc337',
      color: '#172630',
      face: 'sans-serif',
    });
  }

  let since = null,
    lastBell = 0,
    lastAngle = 0,
    lastGate = 0;
  function occupied() {
    const near = (pos, buffer) => {
      if (Math.abs(pos.x - p.x) > 67 || Math.abs(pos.z - p.z) > 17) return false;
      const q = v(pos.x - p.x, 0, pos.z - p.z).applyQuaternion(inverse);
      return q.x > west - buffer && q.x < east + buffer && Math.abs(q.z) < 7.89 + buffer * 0.32;
    };
    return (
      near(s.position(), 0.66) ||
      s.cars.some((c) => !c.inactive && near(c.body.translation(), 2.46)) ||
      s.people.some((c) => near(c.body.translation(), 0.44))
    );
  }
  // No moving contacts while the bridge is idle. Wake the kinematics
  // only for a lift, then return the parts to their surveyed positions.
  function driveParts(on) {
    for (const part of parts) {
      if (on) part.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true);
      else {
        const [p, q] = part.transform(0, 0);
        part.body.setTranslation(p, true);
        part.body.setRotation(q, true);
        part.body.setBodyType(R.RigidBodyType.Fixed, false);
      }
    }
  }
  function move(angle, gate) {
    if (lastAngle === angle && lastGate === gate) return;
    for (const part of parts) {
      const [pos, q] = part.transform(angle, gate);
      part.body.setNextKinematicTranslation(pos);
      part.body.setNextKinematicRotation(q);
    }
    lastAngle = angle;
    lastGate = gate;
  }
  const state = (s.bridge = {
    p,
    yaw,
    length,
    controls,
    deck: road,
    angle: 0,
    gate: 0,
    status: 'down',
    signalDistance(pos, direction) {
      const q = v(pos.x - p.x, 0, pos.z - p.z).applyQuaternion(inverse);
      const dx = direction.applyQuaternion(inverse).x;
      if (Math.abs(q.z) > 6 || Math.abs(dx) < 0.8) return Infinity;
      if (dx > 0 && q.x < west) return (west - q.x) / dx;
      if (dx < 0 && q.x > east) return (east - q.x) / dx;
      return Infinity;
    },
    onDeck(pos) {
      if (Math.abs(pos.x - p.x) > 41 || Math.abs(pos.z - p.z) > 14) return false;
      const q = v(pos.x - p.x, 0, pos.z - p.z).applyQuaternion(inverse);
      return q.x >= 0 && q.x <= length * Math.cos(state.angle) && Math.abs(q.z) <= 7.76;
    },
    request() {
      if (state.status === 'open') {
        since = s.time - 23.5;
        s.notify('Lowering the drawbridge');
        return;
      }
      if (since != null) {
        s.notify('Bridge moving • wait behind the gate');
        return;
      }
      if (occupied()) {
        s.notify('Clear the bridge first', 2);
        return;
      }
      since = s.time;
      driveParts(true);
      lastBell = -1;
      state.status = 'warning';
      s.notify('Bridge lifting • stay behind the gate', 3);
    },
    update() {
      if (since == null) return;
      const t = s.time - since;
      if (t < 3.51 && occupied()) {
        since = null;
        state.status = 'down';
        driveParts(false);
        state.gate = 0;
        lastAngle = lastGate = 0;
        s.notify('Bridge occupied • lift cancelled', 2.5);
        return;
      }
      const gate = ease((t - 0.53) / 2.43) - ease((t - 33) / 2.49);
      const lift = ease((t - 3.5) / 9) - ease((t - 23.5) / 9);
      state.status =
        t < 3.5
          ? 'warning'
          : t < 12.5
            ? 'raising'
            : t < 23.5
              ? 'open'
              : t < 32.5
                ? 'lowering'
                : 'unlocking';
      state.gate = gate;
      state.angle = maxLift * lift;
      move(state.angle, gate);
      if (Math.floor(t) > lastBell) {
        lastBell = Math.floor(t);
        if ((t < 6 || (t >= 23.5 && t < 35)) && distance(s.position(), p) < 110) s.sfx('bridge', 0.7);
      }
      if (t >= 35.5) {
        since = null;
        state.status = 'down';
        driveParts(false);
        if (distance(s.position(), p) < 110) s.notify('Bridge open to traffic', 2, 'good');
      }
    },
  });

  b.detail((m, g, pt, town) => {
    const joints = parts.map((part) => {
      const batch = new Model();
      const group = new T.Group();
      part.draw(batch, group);
      batch.build(group, town);
      g.add(group);
      return [part.body, group];
    });
    const signal = signalLamps(g, b);
    let angle, gate;
    g.userData.update = () => {
      signal(state.status !== 'down', s.time);
      if (angle === state.angle && gate === state.gate) return;
      angle = state.angle;
      gate = state.gate;
      for (const [body, group] of joints) {
        group.position.copy(body.translation());
        group.quaternion.copy(body.rotation());
      }
    };
  });
}

// A tileable painted steel grate. Mipmaps keep individual openings from
// flickering when the surface is viewed at a grazing angle from the hood.
function grating(length) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d'),
    width = c.width,
    height = c.height;
  ctx.fillStyle = '#4a4745';
  ctx.fillRect(0, 0, width, height);
  ctx.beginPath();
  for (let i = -width * 2; i < width * 3; i += 21.34) {
    ctx.moveTo(i, 0);
    ctx.lineTo(i + height * 0.581, height);
    ctx.moveTo(i, 0);
    ctx.lineTo(i - height * 0.581, height);
  }
  ctx.strokeStyle = '#292a29';
  ctx.lineWidth = 5.36;
  ctx.stroke();
  ctx.strokeStyle = '#988c77';
  ctx.lineWidth = 2.44;
  ctx.stroke();
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = i % 12 === 0 ? '#a59985' : '#746b63';
    ctx.fillRect(0, (i * height) / 48 - 1, width, i % 12 === 0 ? 13 : 1.65);
  }
  ctx.fillStyle = '#7b776f';
  ctx.fillRect(0, 0, 12, height);
  ctx.fillStyle = '#b5a78d';
  ctx.fillRect(1, 0, 4, height);
  ctx.fillStyle = '#807969';
  ctx.fillRect(0, height * 0.5 - 28, width, 56);
  for (const k of [-1, 1]) {
    ctx.fillStyle = '#ecad33';
    ctx.fillRect(0, height * 0.5 - 5 + k * 14, width, 10);
    ctx.fillStyle = '#e9e2c9';
    ctx.fillRect(0, height * 0.5 - 4 + k * 483, width, 9);
  }
  const tex = new T.CanvasTexture(c);
  tex.wrapS = T.RepeatWrapping;
  tex.repeat.x = Math.max(1, Math.round(length / 5.25));
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
function deck(m, g, lo, len, leaf) {
  const x = lo + len * 0.5;
  const mat = new T.MeshLambertMaterial({
    map: grating(len),
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const grate = mesh(g, new T.PlaneGeometry(len, 10.38), mat, x, 0.026, 0, false);
  grate.receiveShadow = true;
  grate.rotation.x = -right;
  grate.applyMatrix4(m.frame);
  m.box(dark, x, -0.483, 0, len, 0.951, 15.41);
  for (const side of [-1, 1]) {
    m.box(0xb5b0a3, x, 0.082, side * 6.451, len, 0.164, 2.607);
    m.box(yellow, x, 0.154, side * 5.19, len, 0.29, 0.314);
    m.box(gray, x, 0.664, side * 5.332, len, 0.803, 0.14);
    m.box(steel, x, 1.088, side * 5.332, len, 0.116, 0.286);
    m.box(dark, x, -0.559, side * 7.674, len, 0.993, 0.293);
    m.box(steel, x, -0.046, side * 7.675, len, 0.139, 0.386);
    if (leaf) {
      for (const y of [0.29, 0.783, 1.225]) m.box(iron, x, y, side * 7.686, len, 0.065, 0.077);
    }
    const panels = Math.ceil(len / 2.42);
    for (let j = 0; j <= panels; j++) {
      const u = lo + (j * len) / panels;
      m.box(steel, u, 0.641, side * 5.25, 0.111, 0.826, 0.244);
      m.box(dark, u, 0.169, side * 6.521, 0.043, 0.01, 2.223);
      if (leaf) {
        m.box(iron, u, 0.711, side * 7.686, 0.099, 1.109, 0.1);
        if (j < panels)
          for (let k = 1; k < 8; k++)
            m.box(iron, u + (k * len) / (panels * 8), 0.73, side * 7.686, 0.021, 0.931, 0.023);
      }
    }
  }
  for (const u of [lo + 0.07, lo + len - 0.07]) m.box(dark, u, 0.028, 0, 0.13, 0.009, 10.18);
}

function boltRow(m, a, b, count, r = 0.045) {
  for (let i = 0; i <= count; i++) {
    const f = i / count;
    m.blob(iron, ...a.map((v, k) => v + (b[k] - v) * f), r);
  }
}
function wheel(m, x, y, z, r) {
  m.tube(dark, x, y, z, r, 0.329, 22, axis(right));
  m.ring(steel, x, y, z, r * 0.877, r * 0.149);
  for (let i = 0; i < 8; i++)
    m.box(steel, x, y, z, r * 1.78, r * 0.139, 0.397, axis(0, 0, (i * Math.PI) / 8));
  m.tube(gray, x, y, z, r * 0.354, 0.546, 14, axis(right));
  m.tube(iron, x, y, z, r * 0.208, 0.623, 12, axis(right));
  for (let i = 0; i < 24; i++) {
    const a = i * 0.261799;
    m.box(dark, x + r * Math.cos(a), y + r * Math.sin(a), z, r * 0.162, r * 0.096, 0.29, axis(0, 0, a));
  }
}
function lattice(m, x, y, h, span, depth, crosses) {
  for (const k of [-1, 1]) m.box(steel, x, y + (k * h) / 2, 0, depth, 0.222, span);
  const width = span / crosses;
  for (let j = 0; j < crosses; j++) {
    const z = -span / 2 + j * width;
    for (const k of [-1, 1]) {
      m.rod(j % 2 ? steel : gray, [x, y + (k * h) / 2, z], [x, y - (k * h) / 2, z + width], 0.113, 5);
      m.box(dark, x, y + (k * h) / 2, z, 0.421, 0.311, 0.477);
    }
    m.box(gray, x, y, z, 0.231, h, 0.111);
  }
}
// Each wheel is linked to the deck by a rod of constant length. Solve
// the triangle of wheel hub, crank pin and deck pin as the leaf moves.
export function crankPose(angle) {
  const x = -2.33,
    y = 0.357,
    r = 1.679,
    link = 7.37;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const u = 6.43 * c - 0.91 * s - x,
    v = 6.43 * s + 0.91 * c - y;
  const d = Math.hypot(u, v);
  const turn = Math.atan2(v, u) + Math.acos(clamp((d * d + r * r - link * link) / (2 * d * r), -1, 1));
  const dx = r * Math.cos(turn),
    dy = r * Math.sin(turn);
  return { x, y, turn, link, px: x + dx, py: y + dy, slope: Math.atan2(v - dy, u - dx) };
}
function cranks(b, moving, tilt) {
  for (const k of [-1, 1]) {
    const z = k * 5.389;
    const disk = moving(
      (a) => {
        const { x, y, turn } = crankPose(a);
        return [b.pt(x, y, z), tilt(turn)];
      },
      (m) => {
        // The open spokes are visible from both pavements.
        m.ring(iron, 0, 0, 0, 1.905, 0.122, undefined, 30);
        m.ring(steel, 0, 0, 0, 2.047, 0.078, undefined, 30);
        for (let j = 0; j < 6; j++)
          m.box(dark, 0, 0, 0, 3.773, 0.137, 0.179, axis(0, 0, (Math.PI * j) / 6));
        m.tube(iron, 0, 0, 0, 0.385, 0.347, 14, axis(right));
        m.tube(gray, 0, 0, 0, 0.232, 0.477, 12, axis(right));
        for (let i = 0; i < 32; i++) {
          const a = (i * Math.PI) / 16;
          m.box(dark, 2.08 * Math.cos(a), 2.08 * Math.sin(a), 0, 0.092, 0.12, 0.126, axis(0, 0, a));
        }
      }
    );
    disk(0, 0, 0, 0.76, 0.76, 0.29);
    const { link } = crankPose(0);
    const rod = moving(
      (a) => {
        const { px, py, slope } = crankPose(a);
        return [b.pt(px, py, z - 0.211 * k), tilt(slope)];
      },
      (m) => {
        m.box(steel, link * 0.5, 0, 0, link, 0.244, 0.117);
        for (const j of [-1, 1]) m.box(gray, link * 0.5, j * 0.132, 0, link, 0.062, 0.166);
        for (const x of [0, link]) {
          m.tube(steel, x, 0, 0.12 * k, 0.236, 0.432, 16, axis(right));
          m.tube(iron, x, 0, 0.12 * k, 0.094, 0.539, 9, axis(right));
        }
        boltRow(m, [0.267, 0, -k * 0.071], [link - 0.267, 0, -k * 0.071], 19, 0.03);
      }
    );
    rod(link / 2, 0, 0, link, 0.276, 0.133);
    b.box(null, -2.332, 1.173, z, 3.802, 2.017, 0.237);
    const label = { bg: '#202932', color: '#f0f1e7', face: 'sans-serif', vertical: true };
    b.sign('MYSTIC', 0.496, 3.411, k * 5.644, 0.621, 2.411, { ...label, a: right });
    b.sign('MYSTIC', -3.521, 3.419, k * 6.506, 0.495, 2.396, { ...label, a: -right, tilt: -0.536 });
  }
}
function machinery(b) {
  for (const k of [-1, 1]) {
    const z = 5.644 * k;
    b.box(steel, 0, 4.984, z, 0.814, 9.84, 0.764);
    b.box(dark, 0, 0.788, z, 2.14, 1.583, 1.071);
    b.box(0x686962, 0, -1.461, 5.25 * k, 3.48, 3.08, 3.01);
    b.box(0x656863, 38.31, -1.461, 5.25 * k, 2.12, 3.08, 2.76);
    b.box(null, -2.346, 4.194, 6.506 * k, 0.411, 9.115, 0.463, axis(0, 0, -0.531));
  }
  b.box(null, 0, 6.977, 0, 0.587, 1.459, 10.96);
  b.detail((m) => {
    lattice(m, 0, 6.887, 1.195, 11.32, 0.411, 6);
    for (const k of [-1, 1]) {
      const z = 5.644 * k;
      for (const j of [-1, 1]) {
        m.box(gray, j * 0.411, 4.918, z, 0.114, 9.834, 1.008);
        boltRow(m, [j * 0.48, 1, z - 0.34], [j * 0.48, 9.394, z - 0.34], 18, 0.057);
        boltRow(m, [j * 0.48, 1, z + 0.34], [j * 0.48, 9.394, z + 0.34], 18, 0.057);
        m.rod(steel, [j * 0.261, 3.255, z], [j * 0.262, 6.348, k * 3.55], 0.176, 6);
        m.rod(dark, [j * 0.261, 3.289, z], [j * 0.261, 6.363, k * 4.052], 0.09, 6);
        for (let i = 0; i < 5; i++)
          m.rod(
            gray,
            [j * 0.261, 3.58 + i * 0.595, z],
            [j * 0.26, 3.52 + i * 0.595, k * (5.612 - i * 0.419)],
            0.056,
            5
          );
      }
      // Fixed triangulated backstay, trunnions and riveted gussets.
      const stay = k * 6.506;
      m.rod(steel, [-4.92, 0.391, stay], [0, 8.671, stay], 0.323, 7);
      m.rod(gray, [-4.688, 0.471, stay], [0, 8.07, stay], 0.164, 6);
      for (let j = 1; j < 5; j++) {
        const x = -4.83 + j * 0.95;
        m.rod(dark, [x, 0.54 + 1.59 * (x + 4.83), stay], [0, 0.54 + 1.59 * (x + 4.83), stay], 0.118, 5);
        m.rod(
          steel,
          [x, 0.54 + 1.59 * (x + 4.83), stay],
          [0, 2.05 + 1.59 * (x + 4.83), stay],
          0.084,
          5
        );
      }
      m.box(steel, -4.839, 0.817, stay, 0.847, 1.502, 0.711);
      wheel(m, 0, 1.16, k * 5.146, 1.036);
      wheel(m, 0, 1.16, k * 6.126, 1.036);
      wheel(m, -4.862, 1.186, k * 6.356, 0.676);
      for (const j of [-1, 1]) {
        const z = stay + 0.309 * j;
        m.box(gray, -2.46, 4.534, z, 0.517, 9.746, 0.088, axis(0, 0, -0.536));
        boltRow(m, [-4.81, 0.51, z + 0.049 * j], [-0.24, 8.212, z + 0.049 * j], 20, 0.037);
      }
      wheel(m, 0, towerHeight, k * 6.194, 0.781);
      m.box(iron, 0, 8.563, z, 2.861, 0.192, 1.874);
      for (let i = 0; i < 7; i++) m.box(iron, i * 0.41 - 1.23, 9.156, k * 6.51, 0.049, 1.09, 0.048);
      for (let i = 0; i < 2; i++) m.box(iron, 0, 9.58 - i * 0.48, k * 6.51, 2.671, 0.041, 0.063);
    }
  });
}

function lever(m) {
  const l = arm + balance;
  for (const k of [-1, 1]) {
    const z = k * 5.642;
    for (const j of [-1, 1]) {
      m.box(steel, (arm - balance) / 2, j * 0.541, z, l + 0.419, 0.182, 0.723);
      m.box(gray, (arm - balance) / 2, j * 0.621, z, l + 0.415, 0.068, 0.891);
    }
    for (let i = 0; i <= 12; i++) {
      const x = -balance + (i * l) / 12;
      m.box(steel, x, 0, z, 0.144, 1.022, 0.64);
      if (i < 12)
        for (const q of [-1, 1]) {
          m.rod(steel, [x, q * 0.555, z], [x + l / 12, -q * 0.555, z], 0.133, 6);
        }
    }
    m.box(gray, arm, 0, z, 0.987, 1.173, 0.91);
    wheel(m, arm, 0, k * 5.174, 0.507);
  }
  // Two crossframes span the road between the overhead beams.
  lattice(m, arm, 0.019, 1.219, 11.34, 0.452, 5);
  lattice(m, 1.729, 0.163, 1.054, 11.349, 0.362, 5);
  for (const k of [-1, 1]) m.rod(steel, [arm, 0.56, k * 5.49], [1.724, 0.566, -k * 5.49], 0.103, 6);
}
function tie(m) {
  m.box(steel, 0, towerHeight * 0.5, 0, 0.237, towerHeight, 0.369);
  for (const k of [-1, 1]) m.box(gray, 0, towerHeight * 0.5, k * 0.195, 0.453, towerHeight, 0.083);
  boltRow(m, [0.204, 0.61, 0], [0.204, towerHeight - 0.56, 0], 12, 0.057);
  wheel(m, 0, 1.003, 0, 0.541);
}
function counterweight(m, k) {
  const stone = 0xc7bb9f;
  m.box(stone, 0, 0.094, 0, 5.052, 4.283, 3.8);
  m.box(0xada48e, 0, -2.126, 0, 4.847, 0.243, 3.707);
  m.box(0xd9cdad, 0, 2.193, 0, 5.155, 0.168, 3.86);
  for (const side of [-1, 1]) {
    m.box(shade(stone, 0.88), 0, 0.118, side * 1.905, 0.411, 4.281, 0.064);
    m.box(0xbcb39c, side * 2.522, 0.114, 0, 0.057, 0.087, 3.781);
    for (let i = -1; i <= 1; i++) m.box(0xb4a78c, side * 2.533, 0.041, i * 1.131, 0.033, 4.106, 0.026);
    wheel(m, 0, 0, side * 1.905, 0.594);
  }
  m.box(steel, 0, 1.673, k * 1.321, 1.892, 1.16, 1.106);
}

function gateArm(m, len) {
  const count = Math.ceil(len / 0.475);
  for (let i = 0; i < count; i++)
    m.box(i % 2 ? ivory : red, 0, ((i + 0.5) * len) / count, 0, 0.147, len / count + 0.004, 0.12);
  m.box(dark, 0, 0.161, 0, 0.253, 0.372, 0.242);
  for (let i = 1; i <= 3; i++)
    m.tube(red, 0, (len * (i - 0.19)) / 3, 0, 0.097, 0.194, 8, axis(0, 0, right));
}

function operatorHouse(b) {
  const trim = 0xf8f3e3,
    clapboard = 0xe5dcca,
    glass = 0x4b6978;
  b.box(0x686962, 1.291, -0.974, 9.918, 5.719, 2.182, 4.278);
  b.box(0x716c5f, 10.9, -0.927, 11.879, 14.22, 2.148, 8.49);
  b.box(clapboard, 10.6, 2.122, 11.97, 11.78, 4.113, 5.86);
  b.box(clapboard, 14.16, 5.369, 11.96, 5.069, 2.531, 6.15);
  b.detail((m) => {
    const x = 10.6,
      z = 11.97;
    for (let j = 0; j < 17; j++) m.box(0xc8bfad, x, 0.372 + j * 0.213, z, 11.844, 0.032, 5.911);
    gable(m, x, 4.158, z, 11.88, 6, 1.777, clapboard, 0x595a54, trim);
    m.box(0x586259, 4.619, 4.731, z, 0.108, 0.71, 1.537);
    for (let j = 0; j < 6; j++) m.box(0xbbb4a5, 4.552, 4.43 + j * 0.11, z, 0.115, 0.059, 1.59);
    for (const i of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const u = 6.213 + 2.92 * j;
        m.box(trim, u, 2.387, z + i * 2.986, 1.49, 1.824, 0.152);
        m.box(glass, u, 2.387, z + i * 3.085, 1.352, 1.631, 0.071);
        m.box(trim, u, 2.387, z + i * 3.135, 0.067, 1.696, 0.07);
        m.box(trim, u, 2.45, z + i * 3.147, 1.397, 0.068, 0.079);
      }
      m.box(glass, 14.16, 5.63, z + i * 3.098, 4.813, 1.599, 0.15);
      m.box(glass, 14.16 + i * 2.561, 5.63, z, 0.111, 1.599, 5.933);
      for (let j = 0; j <= 4; j++) {
        m.box(trim, 11.74 + 1.214 * j, 5.63, z + i * 3.191, 0.135, 1.769, 0.142);
        m.box(trim, 14.16 + i * 2.651, 5.63, z - 2.948 + j * 1.469, 0.142, 1.769, 0.131);
      }
    }
    m.box(trim, 14.16, 6.488, z, 5.873, 0.236, 6.971);
    m.box(0x555653, 14.16, 6.711, z, 5.898, 0.215, 6.989);
    m.tube(0x555653, 14.16, 7.209, z, 4.564, 1.013, 4, axis(0, Math.PI / 4), 0.047);
    m.tube(steel, 14.16, 8.371, z, 0.041, 2.423, 6);
  });
}

function trafficLights(b) {
  for (const [x, k] of [
    [west, 1],
    [east, -1],
  ]) {
    b.box(steel, x - 1.125 * k, 3.52, k * 5.549, 0.251, 7.12, 0.258);
    b.detail((m) => {
      const u = x - 1.125 * k;
      m.box(steel, u, 6.623, k * 1.454, 0.26, 0.234, 8.362);
      m.rod(steel, [u, 6.946, k * 5.57], [u, 6.655, k * 1.149], 0.046);
      for (const side of [-1, 1]) {
        const z = side * 2.161;
        m.box(iron, u, 6.013, z, 0.297, 1.303, 0.596);
        for (let i = 0; i < 3; i++) {
          m.tube(iron, u - k * 0.2, 6.391 - i * 0.395, z, 0.189, 0.242, 12, axis(0, 0, right));
          m.tube(
            [0x771112, 0x8d6c21, 0x0d5b40][i],
            u - k * 0.324,
            6.391 - i * 0.395,
            z,
            0.139,
            0.03,
            12,
            axis(0, 0, right)
          );
        }
      }
    });
  }
}
function signalLamps(g, b) {
  const redLights = [],
    greenLights = [];
  for (const [x, k] of [
    [west, 1],
    [east, -1],
  ]) {
    for (const z of [-2.161, 2.161]) {
      for (const i of [0, 2]) {
        const p = b.pt(x - 1.496 * k, 6.391 - i * 0.395, z);
        const lens = mesh(
          g,
          new T.SphereGeometry(0.152, 10, 6),
          new T.MeshBasicMaterial({ color: i ? 0x34ef84 : 0xff391c }),
          p.x,
          p.y,
          p.z,
          false
        );
        (i ? greenLights : redLights).push(lens);
      }
    }
  }
  return (active) => {
    for (const mesh of redLights) mesh.visible = active;
    for (const mesh of greenLights) mesh.visible = !active;
  };
}
