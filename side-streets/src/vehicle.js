import R from '@dimforge/rapier3d-compat';
import { v, vec, quat, up, rotate, heading, clamp, damp } from './math.js';

export const radius = 0.353;
export const wheelbase = 2.85;
const track = 1.72;
const rest = 0.545,
  anchor = 0.17,
  spring = 34300;
const mass = 1470;
export function makeCar(sim, pos, yaw, color, role = 'parked') {
  const body = sim.dynamic(pos, yaw).setCcdEnabled(true).setAngularDamping(0.24);
  const b = sim.world.createRigidBody(body);
  // Hull dimensions are in metres. A denser lower chassis keeps the centre
  // of mass below the belt line without forcing the body to stay upright.
  const pieces = [
    [1.92, 0.52, 4.76, 0, -0.08, 0, 1180],
    [1.71, 0.57, 2.28, 0, 0.46, 0.13, 220],
    [1.8, 0.26, 4.32, 0, -0.27, 0, 70],
  ];
  let car = {
    type: 'car',
    name: role === 'cop' ? 'Patrol car' : 'Coupe',
    role,
    color,
    body: b,
    health: 100,
    engine: 0,
    steer: 0,
    slide: 0,
    speed: 0,
    contact: 0,
    lights: false,
    braking: false,
    skid: 0,
    hits: 0,
    spawnPosition: pos.clone(),
    yaw0: yaw,
    door: 0,
    doorSide: 1,
    cargo: null,
    wheels: [-1, 1].flatMap((end) =>
      [-1, 1].map((side) => ({
        side,
        end,
        x: side * track * 0.5,
        z: end * wheelbase * 0.5,
        spin: 0,
        omega: 0,
        steer: 0,
        travel: rest - 0.1,
        slip: 0,
        point: null,
      }))
    ),
  };
  b.userData = car;
  for (const [w, h, d, x, y, z, m] of pieces) {
    const col = R.ColliderDesc.roundCuboid(w / 2 - 0.07, h / 2 - 0.07, d / 2 - 0.07, 0.07)
      .setTranslation(x, y, z)
      .setMass(m)
      .setFriction(0.42)
      .setRestitution(0.1);
    sim.crashSensor(col);
    sim.world.createCollider(col, b);
  }
  sim.cars.push(car);
  return car;
}
export function carBasis(car) {
  const q = quat(car.body.rotation());
  return {
    q,
    pos: vec(car.body.translation()),
    f: v(0, 0, -1).applyQuaternion(q),
    r: v(1, 0, 0).applyQuaternion(q),
    u: up.clone().applyQuaternion(q),
  };
}
export function carYaw(car) {
  return heading(v(0, 0, -1).applyQuaternion(car.body.rotation()));
}
// A disabled Rapier body can still be returned by CCD sweeps at its
// previous position. Also move it clear of the road before deactivating.
export function storeCar(car) {
  const b = car.body;
  b.setTranslation(car.spawnPosition.clone().setY(-75), true);
  b.setLinvel(v(), false);
  b.setAngvel(v(), false);
  b.setEnabled(false);
  car.inactive = true;
  car.speed = car.skid = 0;
  car.command = null;
}
export function resetCar(car, pos, yaw) {
  let b = car.body;
  b.setTranslation(pos, true);
  b.setRotation(rotate(yaw), true);
  b.setLinvel(v(), true);
  b.setAngvel(v(), true);
  car.steer = car.engine = car.speed = car.skid = 0;
  for (let w of car.wheels) {
    w.omega = 0;
    w.travel = rest - 0.1;
    w.point = null;
  }
}
export function drive(sim, car, input, dt) {
  const b = car.body;
  if (!input && b.isSleeping()) return;
  const { q, pos, f, u, r } = carBasis(car);
  const linear = vec(b.linvel()),
    speed = linear.dot(f);
  car.speed = speed;
  car.skid = 0;
  car.contact = 0;
  const abs = Math.abs(speed);
  let throttle = input?.throttle || 0,
    brake = input?.brake || 0;
  let hand = !!input?.hand;
  if (!input) brake = 1;
  // Progressive reverse only once the car has stopped.
  if (input && !input.noReverse && brake && speed < 0.45 && !throttle) {
    throttle = -brake * 0.63;
    brake = 0;
  } else if (throttle > 0 && speed < -1) {
    brake = throttle;
    throttle = 0;
  }
  car.braking = brake > 0 || hand;
  car.reverse = throttle < 0;
  // Touch has a short throw and a binary gas pedal. Keep parking lock, but
  // limit the requested turn at speed using a = v² tan(delta) / wheelbase.
  // Releasing the pad unwinds the wheel quickly after a thumb correction.
  const assisted = input?.touchDrive && !hand;
  const lateralLimit = 7.45 - 2.15 * clamp((abs - 12) / 24, 0, 1);
  let axis = input?.steer || 0;
  let maxAngle = 0.56 / (1 + abs * abs * 0.0032);
  if (assisted) {
    axis *= 0.62 + 0.38 * axis * axis;
    const limit = Math.atan2(wheelbase * lateralLimit, abs * abs);
    maxAngle = Math.min(maxAngle, limit);
  }
  const target = -axis * maxAngle;
  const rate = assisted ? (Math.abs(target) < Math.abs(car.steer) ? 14 : 7) : axis ? 7 : 10;
  car.steer = damp(car.steer, target, rate, dt);
  const cornering = assisted
    ? clamp((Math.abs(Math.tan(car.steer)) * speed * speed) / (wheelbase * lateralLimit), 0, 1)
    : 0;
  car.engine = damp(car.engine, throttle, 9, dt);
  // Lift progressively if a slide is already developing.
  const throttleCut = assisted ? clamp((Math.abs(linear.dot(r)) - 1.15) / 1.6, 0, 1) : 0;
  const motor =
    car.engine *
    (1 - throttleCut) *
    (car.health > 0 ? 1 : 0) *
    Math.min(10000, 185000 / Math.max(1, abs)) *
    clamp(1 - (abs - (throttle < 0 ? 10 : 42)) * 0.25, 0, 1);
  const contacts = [];
  for (const w of car.wheels) {
    const a = v(w.x, anchor, w.z).applyQuaternion(q).add(pos);
    const hit = sim.world.castRayAndGetNormal(
      new R.Ray(a, u.clone().negate()),
      rest + radius + 0.105,
      true,
      undefined,
      undefined,
      undefined,
      b,
      (col) => col.isEnabled() && col.parent() !== sim.player
    );
    w.point = null;
    w.slip = 0;
    // Ackermann geometry points the inside wheel into a tighter arc.
    const tangent = Math.tan(car.steer);
    w.steer = w.end < 0 ? Math.atan((tangent * wheelbase) / (wheelbase + w.x * tangent)) : 0;
    if (!hit || hit.timeOfImpact <= 0.001 || u.dot(hit.normal) < 0.35) {
      w.travel = damp(w.travel, rest + 0.06, 14, dt);
      w.omega = damp(w.omega, w.end > 0 && throttle ? 55 * throttle : 0, hand ? 18 : 1.2, dt);
      w.spin += w.omega * dt;
      continue;
    }
    const point = a.clone().addScaledVector(u, -hit.timeOfImpact);
    const surface = hit.collider.parent();
    const n = vec(hit.normal);
    const velocity = vec(b.velocityAtPoint(point));
    if (surface?.isDynamic()) velocity.sub(surface.velocityAtPoint(point));
    const travel = clamp(hit.timeOfImpact - radius, 0.15, rest + 0.105);
    const stroke = rest - travel;
    const rate = -velocity.dot(n);
    let load = stroke * spring + rate * (rate > 0 ? 3650 : 4400);
    load += Math.max(0, 0.24 - travel) * 55000;
    w.travel = travel;
    w.point = point;
    car.contact++;
    contacts.push({
      w,
      point,
      n,
      velocity,
      load,
      stroke,
      surface,
      kind: sim.materialAt(hit.collider, point),
    });
  }
  for (let { w, point, n, velocity, load, stroke, surface, kind } of contacts) {
    const pair = contacts.find((o) => o.w.end === w.end && o.w.side !== w.side);
    if (pair) load += (stroke - pair.stroke) * 5200;
    load = clamp(load, 0, 24500);
    const dir = f.clone().applyAxisAngle(u, w.steer).projectOnPlane(n).normalize();
    const side = dir.clone().cross(n);
    const along = velocity.dot(dir),
      across = velocity.dot(side);
    const rear = w.end > 0,
      locked = rear && hand;
    const grass = kind === 'grass';
    const grip = kind === 'marsh' ? 0.38 : grass ? 0.59 : kind === 'dirt' ? 0.72 : 1.05;
    const tireLimit = load * grip;
    // Near rest a braked tyre also balances the downslope component
    // of gravity. The rear axle alone holds the car on the handbrake.
    const still = clamp(1 - abs / 0.45, 0, 1);
    const capacity = brake * (rear ? 3200 : 5400) + (locked ? 9000 : 0);
    const hold = (still * (locked && !brake ? 2 : 1) * b.mass() * 9.81) / 4;
    const braking = clamp((along * mass) / (dt * 4) - dir.y * hold, -capacity, capacity);
    // Reserve some of each rear tire's traction for lateral force as the
    // driver winds on lock. No correction is applied to the chassis itself.
    const driveLimit = assisted ? tireLimit * (1 - 0.75 * cornering) : Infinity;
    let fx = (rear ? clamp(motor / 2, -driveLimit, driveLimit) : 0) - braking;
    const rolling = (kind === 'marsh' ? 0.171 : grass ? 0.083 : kind === 'dirt' ? 0.055 : 0.015) * load;
    fx -= clamp(along * 460, -rolling, rolling);
    if (!input) fx -= along * 1400;
    const slipAngle = Math.atan2(across, Math.abs(along) + 1.8);
    let fy = -clamp(slipAngle * 59000, -Math.abs(across) * 4300, Math.abs(across) * 4300);
    if (locked) fy *= 0.16 + 0.84 * still;
    fy += (still * side.y * load) / Math.max(0.5, n.y);
    // Combined braking, cornering and drive forces share one friction circle.
    const demand = Math.hypot(fx, fy);
    const scale = Math.min(1, tireLimit / Math.max(0.01, demand));
    fx *= scale;
    fy *= scale;
    const loss = Math.max(0, 1 - scale);
    w.slip = Math.max(Math.abs(across) * loss, locked ? Math.abs(along) : 0);
    if (rear && throttle > 0.7) {
      // A spinning rear tire can chirp, even in a straight line. When
      // traction control has cut power, count only the drive contribution.
      const powered = assisted ? Math.abs(fx) / Math.max(1, tireLimit) : 1;
      w.slip = Math.max(w.slip, loss * 5 * powered);
    }
    car.skid = Math.max(car.skid, w.slip);
    const omega = locked ? 0 : (along + (rear ? car.engine * loss * 12 : 0)) / radius;
    w.omega = damp(w.omega, omega, 32, dt);
    w.spin += w.omega * dt;
    const impulse = n
      .clone()
      .multiplyScalar(load)
      .addScaledVector(dir, fx)
      .addScaledVector(side, fy)
      .multiplyScalar(dt);
    b.applyImpulseAtPoint(impulse, point, false);
    if (surface?.isDynamic()) surface.applyImpulseAtPoint(impulse.clone().negate(), point, true);
  }
  b.applyImpulse(linear.multiplyScalar(-(0.48 * linear.length() + 0.6) * dt), false);
  // A free-rolling car on a gentle slope can spend several seconds
  // below the physics engine's sleep threshold after brake release.
  if (input && (!hand || throttle || brake || input.steer)) b.wakeUp();
}

// Recompute the additional load only on a seat or trunk change. The parallel
// axis theorem accounts for the distance between the driver and the trunk.
export function setLoad(car, driver = car.occupied) {
  const a = driver ? 78 : 0,
    b = car.cargo?.mass || 0,
    m = a + b;
  car.occupied = !!driver;
  if (!m) car.body.setAdditionalMass(0, true);
  else {
    const seat = v(-0.39, 0.32, 0.18),
      boot = v(0, 0.04, 1.75);
    const center = seat
      .clone()
      .multiplyScalar(a)
      .addScaledVector(boot, b)
      .multiplyScalar(1 / m);
    const inertia = v(m * 0.076, m * 0.048, m * 0.076);
    for (const [p, kg] of [
      [seat, a],
      [boot, b],
    ]) {
      const d = p.sub(center);
      inertia.x += kg * (d.y * d.y + d.z * d.z);
      inertia.y += kg * (d.x * d.x + d.z * d.z);
      inertia.z += kg * (d.y * d.y + d.x * d.x);
    }
    car.body.setAdditionalMassProperties(m, center, inertia, rotate(0), true);
  }
  car.body.recomputeMassPropertiesFromColliders();
}
