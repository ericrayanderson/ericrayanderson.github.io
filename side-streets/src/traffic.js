import R from '@dimforge/rapier3d-compat';
import { v, vec, front, rotate, clamp, heading, wrap, distance, damp } from './math.js';
import { carYaw } from './vehicle.js';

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
  const car = s.car(p.clone().setY(0.69), yaw, color, 'traffic');
  car.traffic = { route, i, speed, blocked: 0 };
  car.body.setLinvel(front(yaw).multiplyScalar(speed * 0.48), true);
  car.name = 'Street coupe';
}
const names = ['Lou', 'Val', 'Rory', 'Sam', 'Kit', 'Toni', 'Terry', 'Sol'];
function walker(s, x, z, offset, reverse, color) {
  const route = circuit(x, z, 26.14, 26.14, 2.98);
  if (reverse) route.reverse();
  const i = Math.floor(route.length * offset);
  const start = route[i].clone().setY(0.987);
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
    name: names[s.people.length],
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
export function steerTraffic(s, car, dt) {
  const traffic = car.traffic;
  if (!traffic || car === s.riding) return;
  const { route, i } = traffic;
  const p = vec(car.body.translation());
  const yaw = carYaw(car);
  const f = front(yaw);
  const [index, target] = along(route, p, i, 5);
  traffic.i = index;
  const angle = wrap(yaw - heading(target.clone().sub(p)));
  const turn = wrap(heading(route[next(route, index, 11)].clone().sub(target)) - yaw);
  const sense = p.clone().addScaledVector(f, 2.813);
  // A real swept box keeps traffic from driving through a stopped car, a
  // pedestrian, or furniture left on the roadway.
  let safe = 3.25 + Math.max(0, car.speed) * 0.59 + car.speed ** 2 / 14;
  let obstruction = s.world.castShape(
    sense,
    rotate(yaw),
    f,
    corridor,
    0,
    safe,
    true,
    undefined,
    undefined,
    undefined,
    car.body,
    (col) => col.isEnabled()
  );
  const turnSpeed = clamp(traffic.speed / (1 + Math.abs(turn) * 1.55), 5.8, traffic.speed);
  const desired = obstruction
    ? clamp((obstruction.time_of_impact - 2) * 1.21, 0, turnSpeed)
    : turnSpeed;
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
