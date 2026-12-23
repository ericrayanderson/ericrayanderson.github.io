import R from '@dimforge/rapier3d-compat';
import { v, local, heading, random, distance, vec, rotate, quat, clamp } from './math.js';
import { Model, axis } from './model.js';
import { site, lift } from './elevation.js';
import { shortStreet } from './streets.js';
import { seaLevel } from './ground.js';

const white = 0xf5f0df,
  oak = 0x937052,
  bark = 0x694c37,
  navy = 0x263e56;

function streetRun(s, line, each) {
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      [u, w] = line[i],
      p = v(x, 0, z),
      q = v(u, 0, w);
    const yaw = heading(q.clone().sub(p)),
      len = distance(p, q);
    const foot = local(p, yaw);
    each((...args) => lift(foot(...args)), yaw, len, p, q);
  }
}
// Break long walls and walkways into sections that follow the road grade.
function alongGrade(pt, yaw, x, y, start, end, size, visit) {
  const count = Math.ceil((end - start) / size);
  let a = pt(x, y, -start);
  for (let i = 1; i <= count; i++) {
    const b = pt(x, y, -(start + ((end - start) * i) / count));
    const length = a.distanceTo(b);
    const q = rotate(yaw).multiply(axis(Math.atan2(b.y - a.y, distance(a, b))));
    visit(a.clone().lerp(b, 0.5), length, q);
    a = b;
  }
}
function post(s, p, yaw) {
  s.shape(p.clone().setY(p.y + 4.65), R.ColliderDesc.cylinder(4.65, 0.151), yaw);
  s.art('utility', p, yaw);
}
export function roadFurniture(s) {
  s.crossings = [];
  for (const [x, z, post] of [
    [427, -442],
    [426, -176],
    [427, -136],
    [427, -64],
    [374, 130, 1],
    [341, 209],
    [329, 213],
    [388, 414],
    [409, 535, 1],
    [381, 681],
    [212, 904],
    [138, 873, 1],
    [68, 856],
    [-2, 875, 1],
    [-54, 912],
    [-129, 810],
    [-112, 687],
    [-98, 541],
    [-119, 507, 1],
    [-308, 295],
    [-62, 459],
    [-24, 411],
    [-56, 373],
    [70, 186],
    [196, -580],
    [727, -573],
    [694, -554],
    [416, -451],
  ]) {
    const q = s.net.nearest(v(x, 0, z), true);
    s.crossings.push(q);
    if (post) s.prop('crossing', lift(local(v(q.x, 0, q.z), q.edge.yaw)(0, 0.022, 2.48)), q.edge.yaw);
  }
  const rnd = random(6315),
    poles = [],
    junctions = [];
  const wires = new Map();
  for (const [name, width, line] of s.geo.roads) {
    if (width < 6.9) continue;
    let previous = wires.get(name);
    const east = name === 'East Shore Avenue',
      south = name === 'South Shore Avenue',
      bridge = name === 'Groton Long Point Road';
    const polesOnRight = east || south || bridge || name === 'West Shore Avenue';
    const side = polesOnRight ? 1 : -1;
    streetRun(s, line, (pt, yaw, len, p, q) => {
      const y = (p.z + q.z) / 2;
      const seaEast = east && y >= -159 && y < 890;
      // Narrow sea walls and a footway, broken at the entrances to the docks.
      if (seaEast || (bridge && p.x > 569 && p.x < 692)) {
        const causeway = bridge,
          wall = width * 0.5 + (causeway ? 0.39 : 1.19);
        for (const k of causeway ? [-1, 1] : [-1]) {
          const slot = seaEast && Math.min(p.z, q.z) - 2 < 535 && Math.max(p.z, q.z) + 2 > 535;
          const mark = slot ? (len * (535 - p.z)) / (q.z - p.z) : 0;
          const pieces = slot
            ? [
                [0, mark - 3.2],
                [mark + 3.2, len],
              ]
            : [[0, len]];
          for (let [lo, hi] of pieces) {
            lo = Math.max(lo, 0);
            hi = Math.min(hi, len);
            if (hi - lo < 0.18) continue;
            const height = causeway ? 0.87 : 0.745;
            alongGrade(pt, yaw, wall * k, height * 0.5, lo, hi, 7.8, (center, span, angle) => {
              s.fix(center, [0.423, height, span + 0.091], yaw, 'stone', angle);
              s.art('breakwater', center, angle, { len: span + 0.09, h: height, stone: seaEast });
            });
          }
          if (!causeway) {
            alongGrade(pt, yaw, width * 0.5 + 1.015, 0.04, 0, len, 3.897, (center, span, angle) => {
              const crossing = s.net.nearest(center);
              if (crossing.edge.name !== name && crossing.dist < crossing.edge.width * 0.5 + 1.37)
                return;
              s.art('box', center, angle, { d: [1.74, 0.085, span + 0.045], color: 0xbdb3a3 });
              s.fix(center, [1.73, 0.082, span + 0.046], yaw, 'stone', angle);
            });
          }
        }
      }
      // Poles are shared at intersections. Omit one if it would block a drive.
      const count = Math.max(1, Math.round(len / 38));
      for (let i = 0; i < count; i++) {
        const pos = pt(side * (width * 0.5 + (seaEast ? 2.29 : 1.29)), 0, (-i * len) / count);
        const near = s.net.nearest(pos);
        if (
          near.dist < near.edge.width * 0.5 + 0.65 ||
          !s.isLand(pos) ||
          poles.some((a) => distance(a, pos) < 16)
        )
          continue;
        if (s.groundAt(pos) === 'road') continue;
        post(s, pos, yaw);
        if (previous && distance(pos, previous) < 86) {
          const dh = heading(pos.clone().sub(previous)),
            len = distance(pos, previous);
          s.art('lines', previous, dh, { len, dy: pos.y - previous.y });
        }
        previous = pos;
        wires.set(name, pos);
        poles.push(pos);
        if (rnd() < 0.21) {
          const bin = pt(side * (width * 0.5 + 0.84), 0, (-i * len) / count - 1.55);
          if (s.isLand(bin) && s.groundAt(bin) !== 'road')
            s.prop(rnd() < 0.43 ? 'hydrant' : 'mailbox', bin, yaw - (side * Math.PI) / 2);
        }
      }
    });
  }
  // The two lines over the entrance to the long drive are visible from home.
  for (const [x, z] of [
    [184, -617],
    [209, -571],
  ]) {
    const p = site(x, 0, z);
    if (!poles.some((q) => distance(q, p) < 3)) post(s, p, -0.5);
  }
  s.art('lines', site(184, 0, -617), heading(v(25, 0, 46)), {
    len: Math.hypot(25, 46),
    dy: site(209, 0, -571).y - site(184, 0, -617).y,
  });

  for (const n of s.net.nodes) {
    if (n.edges.length < 3 || n.edges.some((e) => e.width < 5.9)) continue;
    const sorted = [...n.edges].sort((a, b) => a.width - b.width);
    for (const edge of sorted.slice(0, n.edges.length === 4 ? 2 : 1)) {
      if (edge.len < 11) continue;
      const yaw = edge.yaw + (n === edge.a ? Math.PI : 0);
      const pt = local(v(n.x, 0, n.z), yaw);
      const p = lift(pt(edge.width / 2 + 0.86, 0, 8.91));
      if (!s.isLand(p) || s.net.onRoad(p) || junctions.some((q) => distance(p, q) < 4)) continue;
      if (poles.some((q) => distance(p, q) < 0.76)) continue;
      const cross = sorted.find((other) => other.name !== edge.name);
      const streetName = cross && shortStreet(cross.name);
      s.prop('sign', p, yaw, streetName ? { streetName, name: 'Stop · ' + streetName } : {});
      junctions.push(p);
      s.art('box', lift(pt(edge.width * 0.241, 0.032, 7.68)), yaw, {
        d: [edge.width * 0.427, 0.012, 0.31],
        color: white,
      });
    }
  }
  cottageGardens(s, poles.concat(junctions));
  // The marsh road is bordered by a low cable fence on weathered posts.
  for (const [name, , line] of s.geo.roads)
    if (name === 'Duryea Drive') {
      streetRun(s, line, (pt, yaw, len, p) => {
        if (p.z < -360) return;
        for (let x of [-5.51, 5.51]) {
          const clearance = (t) => {
            const here = pt(x, 0, -t);
            const near = s.net.nearest(here);
            if (near.edge.name !== 'Duryea Drive' && near.dist < near.edge.width * 0.5 + 1.61)
              return false;
            return !s.net.nodes.some((n) => n.edges.length > 2 && distance(n, here) < 11.36);
          };
          let a = 0,
            b = len;
          while (a < b && !clearance(a)) a += 0.45;
          while (b > a && !clearance(b)) b -= 0.45;
          if (b - a < 0.65) continue;
          const center = pt(x, 0.394, -(a + b) * 0.5);
          if (s.net.onRoad(center) || !s.isLand(center)) continue;
          alongGrade(pt, yaw, x, 0.394, a, b, 8.37, (p, len, angle) => {
            s.art('rail', p, angle, { len });
            s.fix(p, [0.137, 0.79, len], yaw, 'stone', angle);
          });
        }
      });
    }
}

// Plant the narrow verge behind the seaside footway. Keep clear paths from
// doors to the street and leave the full width of paved drives accessible.
function cottageGardens(s, posts) {
  const rand = random(51763);
  const homes = s.district.filter((e) => e.w);
  const reserved = s.geo.gardens.map(([x, z]) => v(x, 0, z));
  let lastFlag = null;
  for (const [name, width, line] of s.geo.roads) {
    const east = name === 'East Shore Avenue';
    if (!east && !['South Shore Avenue', 'West Shore Avenue'].includes(name)) continue;
    streetRun(s, line, (pt, yaw, len, p, q) => {
      if (east && q.z < -165) return;
      let style;
      const count = Math.floor(len / 3.324);
      for (let i = 0; i < count; i++) {
        const t = ((i + 0.5) * len) / count;
        const edge = width / 2 + (east ? 2.824 : 2.18);
        const here = pt(edge, 0, -t);
        if (s.groundAt(here) !== 'grass' || !s.isLand(here)) continue;
        if (
          posts.some((o) => distance(o, here) < 2.018) ||
          reserved.some((o) => distance(o, here) < 3.16)
        )
          continue;
        if (
          ![-1.56, 1.56].every((a) => {
            const outer = pt(edge + 0.23, 0, -t + a);
            return s.groundAt(outer) === 'grass' && s.isLand(outer);
          })
        )
          continue;
        let clear = true;
        for (const e of homes) {
          if (distance(e.p, here) > 20) continue;
          const dx = here.x - e.p.x,
            dz = here.z - e.p.z;
          const x = dx * Math.cos(e.yaw) - dz * Math.sin(e.yaw),
            z = dz * Math.cos(e.yaw) + dx * Math.sin(e.yaw);
          if (
            (Math.abs(x) < e.w * 0.5 + 2.1 && Math.abs(z) < e.d * 0.5 + 2.47) ||
            (z > 0 && Math.abs(x) < 2.54)
          ) {
            clear = false;
            break;
          }
        }
        if (!clear) continue;
        if (!style || rand() < 0.19)
          style = rand.pick(['wall', 'wall', 'hedge', 'bloom', 'bloom', 'picket']);
        if (rand() < 0.19) continue;
        const angle = yaw - Math.PI * 0.5;
        const signArea = here.z > 465 && here.z < 605 && here.x > 330;
        if (
          (!lastFlag || distance(lastFlag, here) > (signArea ? 11 : 64)) &&
          rand() < (signArea ? 0.95 : 0.235)
        ) {
          s.prop('flag', here, 1.127 + rand() * 0.38);
          lastFlag = here;
        } else if (style === 'picket') {
          s.prop('fence', here, angle, { dim: [3, 1.03, 0.127], color: 0xf5f1df });
        } else {
          const wall = style === 'wall';
          const rear = pt(edge + 1.025, 0, -t);
          const b = wall && s.groundAt(rear) === 'grass' ? rear : here;
          if (b !== here) {
            const middle = here.clone().setY(here.y + 0.367);
            s.fix(middle, [3.27, 0.743, 0.566], angle);
            s.art('fieldstone', middle, angle, { len: 3.27 });
          }
          const h = rand.range(0.875, 1.411);
          const pos = local(b, angle);
          if (style === 'hedge') s.fix(pos(0, h * 0.485, 0), [3.155, h * 0.931, 0.884], angle);
          else
            for (const j of [-1, 0, 1])
              s.shape(pos(j * 1.074, h * 0.4, 0), R.ColliderDesc.ball(h * 0.52));
          s.district.push({
            style: style === 'hedge' ? 'hedge' : 'bloom',
            p: b,
            h,
            yaw: angle,
            seed: Math.floor(rand() * 63147) + 1,
          });
        }
        reserved.push(here);
      }
    });
  }
}
function pier(s, p, yaw, len, width, main = false) {
  const pt = local(p, yaw);
  const h = main ? 0.141 : 0.106;
  const center = pt(0, h - 0.11, -len * 0.5);
  s.fix(center, [width, 0.22, len], yaw);
  s.art('pier', center, yaw, { len, width, main });
  s.piers.push([p.x, p.z, yaw, len, width]);
  const posts = Math.ceil(len / (main ? 4.61 : 6.62));
  for (let i = 1; i <= posts; i++)
    for (const sign of [-1, 1]) {
      const pos = pt((width * 0.5 - 0.098) * sign, -0.365, (-len * i) / posts + 0.214);
      s.shape(pos, R.ColliderDesc.cylinder(main ? 1.921 : 1.36, 0.133));
    }
  if (main) {
    s.prop('bench', pt(-width * 0.5 + 0.744, h, -len * 0.71), yaw + Math.PI / 2);
    s.prop('cooler', pt(width * 0.5 - 0.695, h, -len + 1.22), yaw - 0.1);
    s.prop('soda', pt(-0.37, h, -len + 1.83), yaw);
    s.art('life', pt(width * 0.5 - 0.254, 1.045, -len + 0.234), yaw - Math.PI * 0.5);
  }
}

function mooredSailboat(s, p, yaw, rnd) {
  // Hull, cabin and mast have separate solid volumes.
  const pt = local(p, yaw);
  s.fix(pt(0, -0.33, 0), [2.71, 1.17, 7.92], yaw);
  s.fix(pt(0, 0.46, -0.47), [1.87, 0.53, 3.21], yaw);
  s.shape(pt(0, 5.04, -0.87), R.ColliderDesc.cylinder(4.97, 0.075), yaw);
  s.art('yacht', p, yaw, { color: rnd.pick([0x264064, 0x245457, 0xbc4743, 0x405b86, 0x924336]) });
}

function harbor(s, rnd) {
  // Sample from the fairway out to each bank. A jetty starts on dry land.
  const fairway = [
    [-592, 101],
    [-497, 107],
    [-432, 107],
    [-347, 135],
    [-273, 180],
    [-202, 243],
    [-162, 294],
    [-142, 331],
    [-127, 371],
    [-113, 424],
  ];
  let places = 0;
  streetRun(s, fairway, (pt, yaw, len) => {
    for (let span = 9; span < len - 2; span += 25.5)
      for (const side of [-1, 1]) {
        if (s.isLand(pt(0, 0, -span))) continue;
        let x = 0;
        while (x <= 85 && !s.isLand(pt(side * x, 0, -span))) x += 0.55;
        if (x < 12 || x > 85) continue;
        const length = clamp(x * 0.43, 7.3, 18.4);
        const foot = pt((x + 1.33) * side, 0, -span);
        const a = yaw + (side * Math.PI) / 2;
        const dock = local(foot, a);
        if (s.net.onRoad(foot) || s.isLand(dock(0, 0, -length + 0.8))) continue;
        pier(s, foot, a, length, 1.304);
        const boat = dock(2.91, 0, -length + 4.53);
        if ([3.86, 0, -3.86].some((z) => s.isLand(dock(2.91, 0, -length + 4.53 + z)))) continue;
        if (++places % 6 === 1) skiff(s, dock(2.391, 0, -length + 3.083), a);
        else if (rnd() < 0.8) mooredSailboat(s, boat, a + 0.043, rnd);
      }
  });
  // Long marina fingers on the north side of the causeway.
  for (const z of [-546, -578]) {
    let x = 422;
    while (x < 487 && s.isLand(v(x, 0, z))) x += 0.43;
    if (x >= 487) continue;
    const p = v(x - 3, 0, z),
      yaw = -1.32,
      pt = local(p, yaw);
    pier(s, p, yaw, 83, 2.653, true);
    for (let i = 13; i < 80; i += 10.7)
      for (const sign of [-1, 1]) {
        let at = pt(1.091 * sign, 0, -i);
        pier(s, at, yaw - (sign * Math.PI) / 2, 9.21, 1.08);
        const berth = pt(6.64 * sign, 0, -i - 2.892);
        if (!s.isLand(berth)) mooredSailboat(s, berth, yaw - (sign * Math.PI) / 2, rnd);
      }
  }
}
export function waterfront(s) {
  const rnd = random(4892);
  s.piers = [];
  s.skiffs = [];
  const east = v(415.21, 0, 535);
  pier(s, east, -Math.PI / 2, 42.49, 4.82, true);
  skiff(s, v(447, 0, 538.93), -Math.PI / 2);
  pier(s, v(66.7, 0, 862), Math.PI + 0.128, 39.31, 3.66, true);
  skiff(s, v(74.48, 0, 893.38), Math.PI + 0.128);
  harbor(s, rnd);
  streetRun(s, s.geo.boardwalk, (pt, yaw, len) => {
    const center = pt(0, 0.026, -len * 0.5);
    s.fix(center, [3.025, 0.119, len + 0.25], yaw);
    s.art('walk', center, yaw, { len: len + 0.25 });
    if (len < 18) return;
    for (let i = 11; i < len; i += 27) {
      const x = rnd.range(-19.2, -8.8);
      const p = pt(x, 0, -i);
      if (s.groundAt(p) !== 'dirt' || !s.isLand(p)) continue;
      sunshade(s, p, yaw, rnd);
    }
  });
  for (const [x, z] of [
    [32, 872],
    [44, 870],
    [55, 869],
    [95, 869],
    [114, 877],
    [143, 885],
    [182, 902],
    [209, 915],
    [-363, 345],
    [-380, 336],
  ]) {
    const p = site(x, 0, z);
    if (s.isLand(p) && s.groundAt(p) !== 'road') sunshade(s, p, rnd.range(-0.52, 0.57), rnd);
  }
  // The rocks leave gaps on the sandy stretches.
  for (let z = -121; z < 900; z += rnd.range(4, 8)) {
    if (Math.abs(z - 535) < 7) continue;
    const point = s.net.nearest(v(475, 0, z));
    if (point.edge.name !== 'East Shore Avenue') continue;
    let x = point.x;
    if (!s.isLand(v(x, 0, z))) continue;
    while (x < point.x + 46 && s.isLand(v(x, 0, z))) x += 0.58;
    if (x >= point.x + 46) continue;
    const r = rnd.range(0.69, 1.73);
    s.art('granite', v(x, 0, z), rnd() * 6.28, { r });
    s.shape(v(x, -r * 0.459, z), R.ColliderDesc.ball(0.851 * r));
  }
  for (let [x, z] of [
    [511, 58],
    [445, 293],
    [493, 582],
    [515, 773],
    [435, 924],
    [-248, 691],
    [-464, 422],
    [-542, 337],
    [-632, 279],
    [74, 989],
  ]) {
    if (!s.isLand(v(x, 0, z)))
      s.art('sailing', v(x, 0, z), rnd() * 6.28, { color: rnd.pick([0xbf4c3b, 0x51779a, 0xd2a54d]) });
  }
}

function sunshade(s, p, yaw, rnd) {
  s.art('umbrella', p, yaw, { color: rnd.pick([0xe65a42, 0x38aca6, 0x4e78ad, 0xf2ba3d]) });
  s.shape(p.clone().setY(p.y + 1.104), R.ColliderDesc.cylinder(1.105, 0.036));
  s.shape(p.clone().setY(p.y + 2.227), R.ColliderDesc.cone(0.247, 1.478));
  const pt = local(p, yaw);
  s.prop('chair', pt(0.897, 0.009, 0.623), yaw - 0.071);
  s.prop('cooler', pt(-0.817, 0.009, 0.126), yaw + 0.381);
  if (rnd() < 0.4) s.prop('soda', pt(-0.637, 0.44, 0.103), yaw);
}

function skiff(s, p, yaw) {
  const home = p.clone().setY(seaLevel + 0.154);
  const body = s.world.createRigidBody(
    s.dynamic(home, yaw).setCcdEnabled(true).setAngularDamping(1.89).setLinearDamping(0.47)
  );
  function hull(x, y, z, w, h, d, mass) {
    s.world.createCollider(
      R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(x, y, z)
        .setMass(mass)
        .setFriction(0.88),
      body
    );
  }
  hull(0, -0.08, 0, 1.604, 0.253, 4.16, 329);
  for (const k of [-1, 1]) {
    hull(k * 0.787, 0.225, 0, 0.08, 0.473, 4.177, 16);
    hull(0, 0.221, 2.074 * k, 1.584, 0.447, 0.095, 11);
    hull(0, 0.25, 0.987 * k, 1.56, 0.069, 0.368, 10);
  }
  const obj = { type: 'boat', body, home, yaw };
  body.userData = obj;
  body.sleep();
  s.skiffs.push(obj);
}

// Four points displace water independently, so stepping on one side
// changes its roll and dropping a crate in the stern changes its trim.
export function floatSkiffs(s, dt) {
  const user = s.position();
  for (const boat of s.skiffs) {
    const { body: b, home, yaw } = boat;
    if (distance(user, home) > 79 && b.isSleeping()) continue;
    const p = vec(b.translation()),
      q = quat(b.rotation());
    if (distance(p, home) > 8 || p.y < -3 || p.y > 4) {
      b.setTranslation(home, true);
      b.setRotation(rotate(yaw), true);
      b.setLinvel(v(), true);
      b.setAngvel(v(), true);
      continue;
    }
    const near = distance(user, p) < 66;
    if (near) b.wakeUp();
    const mass = b.mass();
    for (const k of [-1, 1])
      for (const j of [-1, 1]) {
        const point = v(0.725 * k, -0.262, 1.61 * j)
          .applyQuaternion(q)
          .add(p);
        const speed = b.velocityAtPoint(point);
        const height =
          seaLevel + (near ? 0.017 * Math.sin(s.time * 1.65 + point.x * 0.64 + point.z * 0.83) : 0);
        const lift = clamp((height - point.y) * 91.4 - 5.06 * speed.y, 0, 46);
        const force = v(-1.32 * speed.x, lift, -1.32 * speed.z);
        const anchor = local(home, yaw)(0.725 * k, 0, 1.61 * j);
        const line = anchor.sub(point).setY(0);
        if (line.length() > 0.264) force.addScaledVector(line, 6.6 * (1 - 0.264 / line.length()));
        b.applyImpulseAtPoint(force.multiplyScalar(mass * 0.25 * dt), point, false);
      }
    if (
      !near &&
      b.linvel().y < 0.016 &&
      Math.abs(p.y - home.y) < 0.024 &&
      vec(b.linvel()).length() < 0.043
    )
      b.sleep();
  }
}

export function skiffModels(s, scene, material) {
  const m = new Model();
  m.box(0x317689, 0, -0.077, 0, 1.63, 0.252, 4.2);
  m.box(0xa27852, 0, 0.046, 0, 1.58, 0.026, 4.15);
  for (let k of [-1, 1]) {
    m.box(white, k * 0.79, 0.222, 0, 0.079, 0.451, 4.24);
    m.box(navy, k * 0.839, 0.196, 0, 0.017, 0.079, 4.24);
    m.box(oak, k * 0.79, 0.47, 0, 0.112, 0.064, 4.246);
    m.box(white, 0, 0.221, 2.072 * k, 1.593, 0.449, 0.096);
    m.box(oak, 0, 0.237, 0.987 * k, 1.546, 0.087, 0.372);
  }
  const boat = m.build(scene, material);
  const meshes = s.skiffs.map((o, i) => {
    const mesh = i ? boat.clone() : boat;
    if (i) scene.add(mesh);
    return mesh;
  });
  if (!meshes.length) scene.remove(boat);
  return (p) => {
    s.skiffs.forEach(({ body, home }, i) => {
      const mesh = meshes[i];
      mesh.visible = distance(p, home) < 162;
      if (!mesh.visible) return;
      mesh.position.copy(body.translation());
      mesh.quaternion.copy(body.rotation());
    });
  };
}

function hullModel(m, color, far, sail) {
  const stations = [
    [-4.5, 0.15, 0.42],
    [-2.31, 1.4, 0.263],
    [1.76, 1.46, 0.213],
    [4.15, 1.04, 0.273],
  ];
  for (let i = 1; i < stations.length; i++) {
    const [z, w, h] = stations[i - 1],
      [end, l, b] = stations[i];
    for (let k of [-1, 1]) {
      m.face(
        white,
        [k * w, h, z],
        [k * l, b, end],
        [k * l * 0.695, -0.72, end],
        [k * w * 0.695, -0.72, z]
      );
      m.face(
        color,
        [k * w * 1.008, h - 0.092, z],
        [k * l * 1.008, b - 0.092, end],
        [k * l * 0.974, b - 0.18, end],
        [k * w * 0.974, h - 0.18, z]
      );
    }
    m.face(0xd5c59f, [-w, h, z], [-l, b, end], [l, b, end], [w, h, z]);
  }
  m.box(white, 0, -0.121, 4.137, 2.046, 0.788, 0.123);
  m.box(white, 0, 0.478, -0.466, 1.906, 0.519, 3.228);
  m.box(navy, 0, 0.53, -0.467, 1.939, 0.247, 2.685);
  m.box(white, 0, 0.731, -0.463, 1.981, 0.126, 3.378);
  m.tube(0xa4a7a5, 0, 5.07, -0.87, 0.073, 10.12, 6);
  m.box(0x6f716d, 0, 1.996, 0.813, 0.105, 0.123, 3.648);
  if (sail) {
    m.face(white, [0, 2.113, -0.75], [0, 9.911, -0.75], [0, 2.113, 2.616]);
    m.face(white, [0, 1.405, -4.12], [0, 8.294, -1.06], [0, 1.516, -1.09]);
    m.face(
      color,
      [0.008, 3.254, -0.747],
      [0.008, 4.18, -0.747],
      [0.008, 4.18, 1.711],
      [0.008, 3.254, 2.011]
    );
  } else m.box(color, 0, 2.049, 0.913, 0.321, 0.357, 3.657);
  if (far) return;
  for (const z of [-4.398, 4.062]) m.rod(0x96948d, [0, 0.302, z], [0, 10.016, -0.874], 0.015, 3);
  for (const k of [-1, 1]) {
    m.rod(0xa5a6a2, [k * 1.326, 0.314, -0.625], [0, 8.707, -0.872], 0.014, 3);
    for (let z = -2.43; z < 2.72; z += 1.26)
      m.rod(white, [k * 1.36, 0.248, z], [k * 1.36, 0.856, z], 0.023, 4);
    m.rod(white, [k * 1.348, 0.815, -2.418], [k * 1.348, 0.815, 2.619], 0.019, 4);
    m.tube(white, k * 1.54, 0.095, 1.307, 0.127, 0.648, 7);
    for (let z of [-1.04, 0.23]) m.box(white, k * 0.982, 0.51, z, 0.04, 0.34, 0.123);
  }
  m.face(0xd2483d, [0, 9.69, -0.848], [0, 10.072, -0.848], [0, 9.903, 0.217]);
}

export function shoreDetail(m, e, rnd, far) {
  const { kind, len, width, h, main } = e;
  m.at(e.p, e.yaw);
  switch (kind) {
    case 'club':
      for (const k of [-1, 1]) {
        const x = k * 7.43;
        m.box(0xafb0ab, x, 1.097, 0, 14.883, 2.192, 16.19);
        m.face(0xb6b6b0, [x - 7.494, 2.12, 8.124], [x + 7.494, 2.12, 8.124], [x, 6.463, 8.124]);
        for (const sign of [-1, 1]) {
          const angle = axis(0, 0, -sign * 0.525);
          m.box(0x444653, x + 3.707 * sign, 4.318, 0, 8.933, 0.221, 17.007, angle);
          m.box(white, x + 3.707 * sign, 4.259, 8.527, 8.967, 0.322, 0.146, angle);
          m.box(white, x + sign * 3.26, 1.283, 8.153, 3.755, 1.852, 0.156);
          m.box(0x3d5767, x + sign * 3.26, 1.283, 8.241, 3.524, 1.624, 0.055);
          for (let i = -1; i <= 1; i++)
            m.box(white, x + sign * 3.26 + i * 0.926, 1.286, 8.289, 0.112, 1.7, 0.091);
        }
        m.box(white, x, 2.223, 8.207, 14.9, 0.126, 0.132);
        m.tube(white, x, 4.245, 8.167, 0.833, 0.16, 12, axis(Math.PI / 2));
        m.tube(navy, x, 4.245, 8.275, 0.65, 0.088, 12, axis(Math.PI / 2));
        m.box(white, x, 4.247, 8.359, 0.12, 1.32, 0.104);
        m.box(white, x, 4.247, 8.359, 1.29, 0.124, 0.104);
      }
      break;
    case 'utility':
      m.tube(bark, 0, 4.667, 0, 0.172, 9.334, far ? 4 : 7, undefined, 0.699);
      m.box(bark, 0, 8.725, 0, 2.429, 0.135, 0.153);
      if (far) return;
      m.box(0x4b3f38, 0, 6.739, 0.034, 1.087, 0.101, 0.12);
      for (const x of [-0.96, 0, 0.96]) {
        m.tube(0x3a3b35, x, 8.931, 0, 0.051, 0.351, 5);
        for (const y of [8.945, 9.033]) m.tube(0x668480, x, y, 0, 0.106, 0.052, 6);
      }
      if (rnd() < 0.244) {
        m.tube(0x929994, 0.281, 7.477, 0, 0.248, 0.778, 7);
        m.tube(0xbdbeb5, 0.281, 7.884, 0, 0.279, 0.088, 7);
      }
      break;
    case 'lines':
      for (let x of far ? [0] : [-0.943, 0.94, -0.341, 0.347]) {
        const y = Math.abs(x) > 0.75 ? 9.062 : 6.81;
        const count = far ? 3 : 7;
        const at = (t) => [x, y + (e.dy ?? 0) * t - Math.sin(t * Math.PI) * len * 0.013, -len * t];
        for (let j = 0; j < count; j++)
          m.rod(0x282930, at(j / count), at((j + 1) / count), Math.abs(x) > 0.75 ? 0.022 : 0.033, 3);
      }
      break;
    case 'breakwater':
      m.box(0xaaa297, 0, 0, 0, 0.424, h, len);
      if (far) return;
      m.box(0xbeb5a6, 0, h * 0.464, 0, 0.473, 0.105, len + 0.03);
      for (let z = -len / 2 + 0.1; z < len / 2; z += 3.683) m.box(0x827b6f, 0, 0, z, 0.434, h, 0.032);
      if (e.stone)
        for (let z = -len / 2 + 0.55; z < len / 2; z += 1.65)
          m.blob(
            rnd.pick([0x8a837a, 0x777772, 0x948f7e]),
            -0.934,
            -0.397,
            z,
            1.211,
            0.614,
            0.946,
            axis(0.38, rnd() * 0.205, 0.18)
          );
      break;
    case 'rail':
      for (let y of [0, 0.31]) m.box(0x575247, 0, y, 0, 0.047, 0.053, len + 0.04);
      for (let z = -len * 0.5; z < len * 0.5 - 0.21; z += 4.146)
        m.box(0x8a775e, 0, 0.049, z, 0.155, 0.939, 0.16);
      break;
    case 'walk':
    case 'pier': {
      const w = width ?? 3.025,
        walk = kind === 'walk',
        top = walk ? 0.059 : 0.11;
      m.box(0x746252, 0, -0.012, 0, w, top * 2 - 0.024, len);
      if (!far) {
        const boards = Math.ceil(len / 0.295);
        for (let i = 0; i < boards; i++) {
          const z = len * (0.5 - i / boards),
            next = z - len / boards + 0.011;
          m.face(
            rnd.pick([0xb4a593, 0xa49280, 0xb8a68f, 0x998675, 0xa79785]),
            [-w / 2, top, z],
            [w / 2, top, z],
            [w / 2, top, next],
            [-w / 2, top, next]
          );
        }
      }
      if (walk) break;
      const posts = Math.ceil(len / (main ? 4.61 : 6.62));
      for (let i = 1; i <= posts; i++)
        for (const sign of [-1, 1]) {
          const z = len * 0.5 - (len * i) / posts + 0.214,
            x = sign * (w * 0.5 - 0.098);
          m.tube(0x766248, x, -0.38, z, 0.14, main ? 3.842 : 2.72, 6);
          if (!far) m.tube(0xb1a58b, x, main ? 1.549 : 0.97, z, 0.146, 0.034, 6);
        }
      break;
    }
    case 'life':
      m.ring(white, 0, 0, 0.103, 0.302, 0.086, undefined, 16);
      for (const k of [-1, 1]) {
        m.box(0xb95736, k * 0.302, 0, 0.103, 0.176, 0.095, 0.181);
        m.box(0xb95736, 0, k * 0.302, 0.103, 0.091, 0.187, 0.18);
      }
      m.ring(0xe3ad43, 0.122, -0.378, 0.112, 0.207, 0.018, axis(0, 0, 0.604), 12);
      break;
    case 'umbrella':
      m.tube(white, 0, 1.115, 0, 0.035, 2.23, 6);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6,
          b = ((i + 1) * Math.PI) / 6;
        const c = i % 2 ? white : e.color;
        const edge = (a, y) => [1.475 * Math.sin(a), y, 1.475 * Math.cos(a)];
        m.face(c, edge(a, 2.055), edge(b, 2.055), [0, 2.61, 0]);
        m.face(c, edge(a, 1.916), edge(b, 1.916), edge(b, 2.055), edge(a, 2.055));
      }
      break;
    case 'yacht':
    case 'sailing':
      hullModel(m, e.color, far, kind === 'sailing');
      break;
  }
}
