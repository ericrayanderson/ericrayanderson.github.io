import R from '@dimforge/rapier3d-compat';
import { v, vec, front, rotate, clamp, heading, wrap, distance, damp } from './math.js';
import { site, elevation, lift, roadRotation } from './elevation.js';
import { shoreLoop, harborLoop, beachLoop, scenicLoop } from './groton.js';
import { circuitThrough } from './streets.js';
import { carYaw, wheelbase } from './vehicle.js';

function circuit(x, z, rx, rz, radius) {
  const points = [];
  for (let corner = 0; corner < 4; corner++) {
    const cx = x + (corner === 0 || corner === 3 ? -1 : 1) * (rx - radius);
    const cz = z + (corner < 2 ? -1 : 1) * (rz - radius);
    for (let i = 0; i <= 8; i++) {
      const t = Math.PI + (corner + i / 8) * Math.PI * 0.5;
      points.push(v(cx + radius * Math.cos(t), 0, cz + radius * Math.sin(t)));
    }
  }
  // Densify the straight stretches so the driver can follow a point ahead.
  let result = [];
  for (let i = 0; i < points.length; i++) {
    let from = points[i],
      to = points[(i + 1) % points.length];
    const n = Math.ceil(from.distanceTo(to) / 1.45);
    for (let j = 0; j < n; j++) result.push(from.clone().lerp(to, j / n));
  }
  return result;
}
function next(route, index, count = 1) {
  return (index + count + route.length) % route.length;
}
function nearest(route, p) {
  let best = Infinity,
    idx = 0;
  for (let i = 0; i < route.length; i++) {
    let d = (route[i].x - p.x) ** 2 + (route[i].z - p.z) ** 2;
    if (d < best) {
      best = d;
      idx = i;
    }
  }
  return idx;
}
function along(route, p, index, steps) {
  let closest = index,
    d = distance(route[index], p);
  if (d > 13) closest = nearest(route, p);
  else
    for (let j = -3; j <= 6; j++) {
      let i = next(route, index, j),
        gap = distance(route[i], p);
      if (gap < d) {
        closest = i;
        d = gap;
      }
    }
  return [closest, route[next(route, closest, steps)]];
}
function addTraffic(s, route, i, speed, color) {
  let p = route[i],
    yaw = heading(route[next(route, i)].clone().sub(p));
  const car = s.car(p.clone().setY(0.69 + (s.geo ? elevation(p.x, p.z) : 0)), yaw, color, 'traffic');
  car.traffic = { route, i, speed, blocked: 0 };
  car.body.setLinvel(front(yaw).multiplyScalar(speed * 0.48), true);
  car.name = 'Street coupe';
}
const names = ['Lou', 'Val', 'Rory', 'Sam', 'Kit', 'Toni', 'Terry', 'Sol'];
function walker(s, x, z, offset, reverse, color, path) {
  const route = path ?? circuit(x, z, 26.14, 26.14, 2.98);
  if (reverse) route.reverse();
  const i = Math.floor(route.length * offset);
  const start = route[i].clone().setY(0.987);
  if (s.geo) lift(start);
  const b = s.world.createRigidBody(
    s.dynamic(start).lockRotations().setCcdEnabled(true).setAngularDamping(1.75)
  );
  s.world.createCollider(R.ColliderDesc.capsule(0.555, 0.306).setMass(76).setFriction(0.28), b);
  let obj = {
    body: b,
    route,
    i,
    start,
    color,
    type: 'neighbor',
    name: names[s.people.length % names.length],
    pace: 1.22 + 0.36 * s.rand(),
    stride: i * 0.5,
    yaw: 0,
    speed: 0,
    wave: 0,
    flee: 0,
    waitUntil: 0,
    fallen: 0,
  };
  b.userData = obj;
  s.people.push(obj);
}
export function populate(s) {
  s.people = [];
  if (s.geo) {
    const routes = [
      shoreLoop,
      harborLoop,
      beachLoop,
      [
        [-249, -536],
        [-178, -675],
        [-141, -562],
      ],
      [
        [149, -198],
        [427, -235],
        [429, -452],
        [307, -445],
      ],
      [
        [335, 221],
        [296, 238],
        [59, 374],
        [72, 180],
        [219, 121],
      ],
    ];
    const colors = [0xe6dfc8, 0x306279, 0xc64436, 0x486c56, 0xb7874a, 0x6a7583, 0x4d405a, 0x6598a5];
    let i = 0;
    for (const via of routes) {
      const route = circuitThrough(s.net, via);
      for (const fraction of via === shoreLoop ? [0.12, 0.46, 0.81] : [0.44]) {
        addTraffic(s, route, Math.round(route.length * fraction), 10.6 + s.rand() * 2.1, colors[i++]);
      }
      const walk = circuitThrough(s.net, via, 3.715);
      for (let j = 1; j <= 4; j++) {
        const offset = (j - 0.28) / 4;
        walker(s, 0, 0, offset, j % 2 === 0, s.rand.pick(colors), walk.slice());
      }
    }
    // Paved parking spaces have clearance for both the car and walking
    // up to a door. Sleeping cars still receive collision impulses.
    for (const [x, z, yaw] of s.geo.parking) {
      const car = s.car(
        site(x, 0.62, z),
        yaw,
        s.rand.pick([...colors, 0x9b9a98, 0xd5d5d5, 0x34373c, 0x252735, 0xeee9d8]),
        'parked'
      );
      const p = car.spawnPosition,
        angle = roadRotation(p, yaw);
      car.body.setRotation(angle, false);
      for (const w of car.wheels) {
        const tire = v(w.x, -0.62, w.z).applyQuaternion(angle).add(p);
        w.travel = 0.437 + tire.y - elevation(tire.x, tire.z);
      }
      car.body.sleep();
    }
    // A few open spaces at the commercial lots.
    for (const [x, z, yaw] of [
      [767, -680, 0],
      [-72, -556, 3.42],
      [-88, 468, 0.98],
    ]) {
      s.car(site(x, 0.71, z), yaw, s.rand.pick(colors), 'parked');
    }
    return;
  }
  const outer = circuit(0, 0, 133, 133, 9.2);
  const east = circuit(68, 34, 65, 31, 9.5);
  const west = circuit(-68, -34, 65, 31, 9.5);
  addTraffic(s, outer, nearest(outer, v(-109, 0, -133)), 13, 0xbd6b32);
  addTraffic(s, outer, nearest(outer, v(79, 0, 133)), 11.8, 0x635783);
  addTraffic(s, east, nearest(east, v(113, 0, 65)), 10.3, 0xd2b560);
  addTraffic(s, west, nearest(west, v(-52, 0, -3)), 10.9, 0x5b7087);
  walker(s, 34, 34, 0.164, false, 0x377e85);
  walker(s, 34, -34, 0.593, true, 0xe6ae3d);
  walker(s, -34, 34, 0.391, false, 0x44708b);
  walker(s, -34, -34, 0.66, false, 0x9c3542);
  walker(s, -102, 34, 0.24, true, 0x43805e);
  walker(s, 102, -34, 0.51, false, 0x856692);
  walker(s, -102, 102, 0.86, false, 0xd87542);
  walker(s, 102, 102, 0.77, true, 0x46687c);
}

const corridor = new R.Cuboid(0.984, 0.5, 0.28);
export function scenicRoute(s) {
  const route = circuitThrough(s.net, scenicLoop);
  const start = nearest(route, v(427, 0, -110));
  // Start in the seaward stretch, facing south. Clear a full car length
  // either side of the starting point, even on a busy road.
  for (let j = 0; j < route.length; j++) {
    const i = next(route, start, j);
    const p = lift(route[i].clone().setY(0.702));
    const yaw = heading(route[next(route, i, 3)].clone().sub(p));
    if (!s.world.intersectionWithShape(p, roadRotation(p, yaw), new R.Cuboid(1.12, 0.55, 7.5))) {
      return { p, yaw, route, i, speed: 9.3, blocked: 0 };
    }
  }
  return null;
}

// Measure clearance from the front bumper. Through a tight bend a straight
// sweep can hit the post on the far curb and miss the lane we are turning
// into. Follow the rear axle's arc and sweep the bumper in short chords.
// Rapier returns distance along the road because each chord is traversed
// in the same amount of time as its length of rear-axle travel.
function clearAhead(s, car, p, yaw) {
  const speed = Math.max(0, car.speed);
  const look = 3.25 + speed * 0.59 + speed ** 2 / 14;
  const curvature =
    s.geo && speed < 8 && Math.abs(car.steer) > 0.12 ? Math.tan(car.steer) / wheelbase : 0;
  const steps = curvature ? Math.ceil(look / 1.6) : 1;
  const span = look / steps;
  const reach = s.geo ? 2.64 : 2.813;
  const f = front(yaw);
  const rear = p.clone().addScaledVector(f, -wheelbase / 2);
  let bumper = p.clone().addScaledVector(f, reach);
  const height = s.geo ? p.y - elevation(p.x, p.z) : 0;
  if (s.geo) bumper.y = elevation(bumper.x, bumper.z) + height;
  const obstacle = (col) => col.isEnabled() && s.surfaces.get(col.handle) !== 'ground';
  for (let k = 0; k < steps; k++) {
    const mid = yaw + curvature * (k + 0.5) * span;
    rear.addScaledVector(front(mid), span);
    const nose = rear
      .clone()
      .addScaledVector(front(mid + (curvature * span) / 2), reach + wheelbase / 2);
    if (s.geo) nose.y = elevation(nose.x, nose.z) + height;
    const direction = nose.clone().sub(bumper).divideScalar(span);
    const hit = s.world.castShape(
      bumper,
      rotate(mid),
      direction,
      corridor,
      0,
      span,
      true,
      undefined,
      undefined,
      undefined,
      car.body,
      obstacle
    );
    if (hit) return k * span + hit.time_of_impact;
    bumper = nose;
  }
  return Infinity;
}

export function steerTraffic(s, car, dt, traffic = car.traffic) {
  if (!traffic || (car === s.riding && traffic !== s.tour)) return;
  const { route, i } = traffic;
  const p = vec(car.body.translation());
  const yaw = carYaw(car);
  const [index, target] = along(route, p, i, 5);
  traffic.i = index;
  const angle = wrap(yaw - heading(target.clone().sub(p)));
  const turn = wrap(heading(route[next(route, index, 11)].clone().sub(target)) - yaw);
  const clearance = clearAhead(s, car, p, yaw);
  const turnSpeed = clamp(
    traffic.speed / (1 + Math.abs(turn) * 1.55),
    s.geo ? 4.1 : 5.8,
    traffic.speed
  );
  const desired = clamp((clearance - 2) * 1.21, 0, turnSpeed);
  const error = desired - car.speed;
  car.command = {
    steer: clamp(angle * 1.74, -1, 1),
    throttle: clamp(error * 0.34, 0, 0.71),
    brake: clamp(-error * 0.36, 0, 1),
    hand: desired < 0.1 && Math.abs(car.speed) < 0.8,
    noReverse: true,
  };
  if (Math.abs(car.speed) < 0.56) {
    traffic.blocked += dt;
    if (traffic.blocked > 2.3 && traffic.blocked - dt <= 2.3 && distance(p, s.position()) < 25)
      s.sfx('horn', 0.57);
  } else traffic.blocked = 0;
}
export function pedestrians(s, dt) {
  const user = s.position();
  for (let o of s.people) {
    const b = o.body,
      p = vec(b.translation()),
      vel = vec(b.linvel());
    if (distance(user, p) > 110 && b.isSleeping()) continue;
    if (s.ticks % 12 === 0 && distance(user, p) > 115 && Math.abs(vel.y) < 0.08) {
      b.sleep();
      continue;
    }
    const [index, goal] = along(o.route, p, o.i, 1);
    o.i = index;
    const desired = goal.clone().sub(p).setY(0).normalize();
    let pace = o.pace;
    if (s.time < o.wave) {
      pace = 0;
      desired.copy(user).sub(p).setY(0).normalize();
    }
    if (s.time < o.flee) pace = 4.15;
    if (s.time < o.waitUntil) pace = 0;
    if (distance(p, user) < 1.28 && !s.riding) pace = 0;
    if (s.ticks % 9 === 0) {
      for (const c of s.cars) {
        if (c.inactive || Math.abs(c.speed) < 3 || distance(c.body.translation(), p) > 7) continue;
        const away = p.clone().sub(c.body.translation());
        away.y = 0;
        if (away.normalize().dot(vec(c.body.linvel()).normalize()) > 0.69) o.flee = s.time + 2.4;
      }
    }
    if (o.fallen) {
      if (s.time > o.fallen && vel.length() < 0.67) {
        const head = p.clone().setY(p.y + 0.63);
        if (
          !s.world.intersectionWithShape(
            head,
            rotate(0),
            new R.Capsule(0.48, 0.281),
            undefined,
            undefined,
            undefined,
            b
          )
        ) {
          b.setRotation(rotate(0), true);
          b.lockRotations(true, true);
          b.setTranslation(head, true);
          b.setAngvel(v(), true);
          o.fallen = 0;
        }
      }
      continue;
    }
    if (vel.length() > 7.1) {
      b.lockRotations(false, true);
      b.setAngvel(v(vel.z * 0.406, 0, -vel.x * 0.406), true);
      o.fallen = s.time + 2.5;
      continue;
    }
    o.yaw = wrap(o.yaw + damp(0, wrap(heading(desired) - o.yaw), 7, dt));
    o.speed = damp(o.speed, Math.hypot(vel.x, vel.z), 6, dt);
    o.stride += o.speed * dt * 2.85;
    if (Math.abs(vel.y) < 1.3)
      b.applyImpulse(
        desired
          .multiplyScalar(pace)
          .sub(vel)
          .setY(0)
          .multiplyScalar(23)
          .clampLength(0, dt * 724),
        true
      );
  }
}
