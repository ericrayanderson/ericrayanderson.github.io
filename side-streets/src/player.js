import R from '@dimforge/rapier3d-compat';
import {
  v,
  vec,
  quat,
  up,
  down,
  front,
  right,
  heading,
  wrap,
  damp,
  clamp,
  rotate,
  spawn,
  shift,
  distance,
} from './math.js';
import { carBasis, carYaw, setLoad } from './vehicle.js';
import { isSeat, seatTick, sit, stand } from './seats.js';
import { toggleDoor, parkProp, unparkProp, openBin } from './objects.js';

const playerMass = 78,
  radius = 0.31,
  half = 0.56;
const plainGroups = 0xffffffff,
  heldGroups = 0x0004fffd;
export const playerShape = new R.Capsule(half, radius);
export function makePlayer(sim) {
  const b = sim.world.createRigidBody(
    sim
      .dynamic(sim.spawn ?? spawn)
      .lockRotations()
      .setCcdEnabled(true)
      .setCanSleep(false)
  );
  b.userData = { type: 'player', body: b };
  sim.world.createCollider(
    R.ColliderDesc.capsule(half, radius)
      .setMass(playerMass)
      .setFriction(0.18)
      .setCollisionGroups(0x0002ffff),
    b
  );
  sim.player = b;
  sim.riding = null;
  sim.facing = sim.spawnYaw ?? -1.87;
  sim.yaw = sim.facing;
  sim.pitch = sim.spawnPitch ?? 0.205;
  sim.nearCamera = false;
  sim.lastLook = -10;
  sim.held = null;
  sim.focus = null;
  sim.stride = 0;
  sim.walkSpeed = 0;
  sim.grounded = false;
  sim.jumpAt = -10;
  sim.onFloor = -10;
  sim.lastStep = 0;
}
export function look(sim, input, dt) {
  const active = input.lookX || input.lookY;
  if (sim.riding?.speed < -1.45 && sim.riding.reverse) sim.backing = true;
  if (!sim.riding || sim.riding.speed > -0.5 || input.throttle > 0.05) sim.backing = false;
  sim.rearView =
    !!sim.riding && (input.rear || (sim.backing && !active && sim.time - sim.lastLook > 1));

  if (active) {
    sim.yaw = wrap(sim.yaw - (input.lookX || 0));
    sim.pitch = clamp(sim.pitch + (input.lookY || 0), -0.83, 1.25);
    sim.lastLook = sim.time;
  }
  if (input.camera) {
    if (sim.geo && sim.riding && sim.nearCamera && !sim.hoodCamera) {
      sim.hoodCamera = true;
    } else {
      sim.hoodCamera = false;
      sim.nearCamera = !sim.nearCamera;
    }
    sim.yaw = sim.riding ? carYaw(sim.riding) : sim.facing;
    sim.pitch = sim.nearCamera ? 0.055 : 0.24;
    sim.lastLook = -10;
  }
  if (sim.riding) {
    const c = sim.riding;
    if (sim.time - sim.lastLook > 1.1) {
      const drift = vec(c.body.linvel());
      drift.y = 0;
      const vel = drift.length();
      if (c.speed < 0) drift.negate();
      let target = carYaw(c);
      if (!sim.nearCamera && vel > 3) target += clamp(wrap(heading(drift) - target), -0.48, 0.48) * 0.4;
      const delta = wrap(target - sim.yaw);
      sim.yaw = wrap(sim.yaw + damp(0, delta, sim.nearCamera ? 24 : vel > 1 ? 6 : 3, dt));
      sim.pitch = damp(sim.pitch, sim.nearCamera ? 0.035 : 0.187, 3, dt);
    }
  }
}

export function movePlayer(sim, input, dt) {
  if (sim.sitting) {
    seatTick(sim, input);
    return;
  }
  const b = sim.player,
    pos = vec(b.translation()),
    vel = vec(b.linvel());
  const floor = sim.world.castRayAndGetNormal(
    new R.Ray(pos, down),
    0.96,
    true,
    undefined,
    undefined,
    undefined,
    b,
    (c) => c.parent() !== sim.held?.body
  );
  sim.grounded = !!(floor && floor.normal.y > 0.55 && vel.y < 1.8);
  if (sim.grounded) sim.onFloor = sim.time;
  let x = input.x || 0,
    z = input.z || 0;
  let wish = front(sim.yaw).multiplyScalar(z).addScaledVector(right(sim.yaw), x).clampLength(0, 1);
  const hasMove = wish.lengthSq() > 0.008;
  let targetYaw = sim.facing;
  if (sim.held || sim.nearCamera) targetYaw = sim.yaw;
  else if (hasMove) targetYaw = heading(wish);
  sim.facing = wrap(sim.facing + damp(0, wrap(targetYaw - sim.facing), 17, dt));
  const extra = sim.held?.mass || 0;
  const speed = (input.run ? 6.7 : 3.65) * Math.max(0.5, 1 - extra * 0.024);
  // A capsule alone can get hung up on the lip of a dock or a curb.
  // Check the next footfall for a firm, level step within a normal stride.
  // Apply a push through the legs so walls and low ceilings still collide.
  let stepRise = 0;
  if (sim.grounded && hasMove && floor.normal.y > 0.992 && vel.y < 1.71) {
    const ahead = pos.clone().addScaledVector(wish.clone().normalize(), radius + 0.064);
    const tread = sim.world.castRayAndGetNormal(
      new R.Ray(ahead, down),
      half + radius,
      true,
      undefined,
      undefined,
      undefined,
      b,
      (c) => c.parent() !== sim.held?.body
    );
    if (tread && tread.normal.y > 0.992 && tread.collider.parent().isFixed()) {
      const rise = half + radius - tread.timeOfImpact;
      if (rise > 0.018 && rise < 0.213) stepRise = rise;
    }
  }
  wish.multiplyScalar(speed);
  let support;
  if (sim.grounded) {
    support = floor.collider.parent();
    if (support?.isDynamic()) wish.add(support.linvel());
  }
  wish.sub(vel);
  wish.y = 0;
  const accel =
    ((sim.grounded ? (hasMove ? 16 : 21) : hasMove ? 4 : 0.4) * playerMass) / (1 + extra * 0.025);
  const impulse = wish.multiplyScalar(0.25 * playerMass).clampLength(0, dt * accel);
  if (input.jump && sim.time - sim.onFloor < 0.1 && sim.time - sim.jumpAt > 0.33) {
    impulse.y = playerMass * (4.57 - Math.max(0, vel.y)) * (playerMass / (playerMass + extra));
    sim.jumpAt = sim.time;
    sim.grounded = false;
    sim.sfx('jump');
  } else if (stepRise) {
    const vy = Math.min(1.69, Math.sqrt(2 * 9.81 * stepRise) * 0.91);
    impulse.y = playerMass * clamp(vy - vel.y, 0, dt * 31.5);
  }
  b.applyImpulse(impulse, true);
  if (support?.isDynamic())
    support.applyImpulseAtPoint(
      impulse.clone().negate(),
      pos.clone().addScaledVector(down, 0.87),
      true
    );
  sim.walkSpeed = damp(sim.walkSpeed, sim.grounded ? Math.hypot(vel.x, vel.z) : 0, 14, dt);
  sim.stride += dt * sim.walkSpeed * 2.7;
  if (sim.grounded && hasMove && sim.stride - sim.lastStep > Math.PI) {
    sim.lastStep = sim.stride;
    sim.sfx('step', 0.45 + sim.walkSpeed * 0.05);
  }
  if (sim.held) carry(sim, pos, vel, dt);
}
function changeGroups(obj, mask) {
  for (const x of obj.parts || []) changeGroups(x, mask);
  for (let i = 0; i < obj.body.numColliders(); i++) obj.body.collider(i).setCollisionGroups(mask);
}
function carry(sim, pos, vel, dt) {
  // A bounded spring at the centre of mass follows the hands. It can lag,
  // hit a wall or slip out of reach. Only self-contact with the holder is off.
  const obj = sim.held,
    b = obj.body;
  const forward = front(sim.yaw);
  const offset = 0.72 + Math.min(0.63, obj.dim[2] * 0.5);
  let height = 0.34 + Math.min(0.23, obj.dim[1] * 0.22);
  height -= clamp(sim.pitch - 0.16, -0.75, 0.8) * 0.75;
  const goal = pos.clone().addScaledVector(up, height).addScaledVector(forward, offset);
  const delta = goal.sub(b.translation());
  if (delta.length() > 2.95 || distance(pos, b.translation()) > 2.85) {
    release(sim);
    sim.notify('Out of reach');
    return;
  }
  const k = clamp(21 - obj.mass * 0.23, 10, 21);
  const force = delta.multiplyScalar(k * k).addScaledVector(vel.clone().sub(b.linvel()), k * 1.68);
  force.y += 9.81;
  const impulse = force
    .multiplyScalar(dt * obj.mass)
    .clampLength(0, Math.min(1100, 82 * obj.mass) * dt);
  b.applyImpulse(impulse, true);
  sim.player.applyImpulse(impulse.clone().negate(), true);
  // Resist spin with a limited angular velocity servo. No teleporting.
  const rel = rotate(sim.yaw + sim.gripYaw)
    .multiply(quat(b.rotation()).invert())
    .normalize();
  const axis = v(rel.x, rel.y, rel.z);
  const angle = 2 * Math.atan2(axis.length(), Math.abs(rel.w));
  axis.normalize().multiplyScalar(Math.sign(rel.w) * Math.min(7, angle * 8));
  b.setAngvel(vec(b.angvel()).lerp(axis, 1 - Math.exp(-dt * 13)), true);
}
export function take(sim, obj) {
  if (sim.held || !obj || obj.attached || obj.mass > 28) return false;
  unparkProp(obj);
  obj.body.wakeUp();
  sim.held = obj;
  sim.gripYaw = 0;
  changeGroups(obj, heldGroups);
  sim.sfx('pickup');
  if (obj === sim.cashcase) sim.crime(2);
  return true;
}
export function launchVelocity(sim) {
  const obj = sim.held;
  if (!obj) return v();
  const p = vec(obj.body.translation());
  const f = front(sim.yaw);
  // Assist a lined-up basketball shot with the speed for a real ballistic arc.
  // The ball is free after release. The backboard, rim and obstructions still count.
  if (obj.kind === 'ball') {
    for (const hoop of sim.hoops) {
      const dir = hoop.clone().sub(p);
      dir.y = 0;
      const d = dir.length();
      if (d < 1 || d > 9 || dir.normalize().dot(f) < 0.955) continue;
      const t = 0.89 + d * 0.066;
      return dir
        .multiplyScalar(d / t + 0.165)
        .addScaledVector(up, (hoop.y - p.y) / t + 4.96 * t + 0.073);
    }
  }
  const angle = clamp(0.48 - sim.pitch, -0.38, 1.08);
  const charge = sim.throwStart == null ? 0 : clamp((sim.time - sim.throwStart) / 1.12, 0, 1);
  let speed = Math.min(14, 18 / Math.sqrt(obj.mass)) * (0.79 + charge * 0.56);
  return f
    .multiplyScalar(Math.cos(angle) * speed)
    .addScaledVector(up, Math.sin(angle) * speed)
    .add(sim.player.linvel());
}
export function release(sim, throwIt = false) {
  const obj = sim.held;
  if (!obj) return;
  if (throwIt) {
    obj.thrownAt = sim.time;
    const impulse = launchVelocity(sim).sub(obj.body.linvel()).multiplyScalar(obj.mass);
    obj.body.applyImpulse(impulse, true);
    obj.body.setAngvel(right(sim.yaw).multiplyScalar(obj.sportsBall ? 6 : 2), true);
    sim.player.applyImpulse(impulse.clone().negate(), true);
    sim.sfx('throw');
  } else sim.sfx('drop');
  sim.held = null;
  sim.throwStart = null;
  changeGroups(obj, plainGroups);
  return obj;
}
function nearest(p, center, q, dim) {
  const local = vec(p).sub(center).applyQuaternion(q.clone().invert());
  return v(
    clamp(local.x, -dim[0] / 2, dim[0] / 2),
    clamp(local.y, -dim[1] / 2, dim[1] / 2),
    clamp(local.z, -dim[2] / 2, dim[2] / 2)
  )
    .applyQuaternion(q)
    .add(center);
}
export function findFocus(sim) {
  const origin = sim.position();
  const eye = origin.clone().addScaledVector(up, 0.56);
  const aim = front(sim.yaw);
  let best = Infinity,
    selected = null;
  const consider = (obj) => {
    if (obj === sim.held || obj.removed || obj.stowed || obj.inactive) return;
    const car = obj.type === 'car',
      door = obj.type === 'door';
    // Target the opening while the movable panel is parked behind the side glass.
    const doorway = door && (obj.garage || obj.kind === 'slider');
    const center = doorway || obj.attached ? obj.home : obj.body.translation();
    if (Math.abs(center.x - origin.x) > 6.3 || Math.abs(center.z - origin.z) > 6.3) return;
    const dims =
      obj.type === 'neighbor'
        ? [0.63, 1.77, 0.63]
        : car
          ? [1.94, 1.38, 4.8]
          : door
            ? [obj.width, obj.height, 0.17]
            : obj.dim;
    const nearestPoint = nearest(origin, center, quat(obj.body.rotation()), dims);
    const delta = nearestPoint.clone().sub(origin);
    const reach = delta.length();
    if (reach > (car ? 2.05 : door ? 2.15 : 1.97)) return;
    const dir = vec(center).sub(origin);
    dir.y = 0;
    const dot = dir.normalize().dot(aim);
    if (dot < -0.45 && reach > 1.15) return;
    const goal = nearestPoint.clone();
    if (door && obj.garage) goal.y = obj.base.y + 1;
    const ray = goal.sub(eye),
      len = ray.length();
    if (
      sim.world.castRay(
        new R.Ray(eye, ray.normalize()),
        Math.max(0, len - 0.1),
        true,
        undefined,
        undefined,
        undefined,
        sim.player,
        (c) =>
          c.parent() !== sim.held?.body && c.parent() !== obj.body && c.parent().userData?.owner !== obj
      )
    )
      return;
    const score =
      reach +
      0.78 * (1 - dot) -
      ((obj === sim.parcel && sim.job === 'parcel') || (obj === sim.cashcase && sim.job === 'cash')
        ? 0.45
        : 0) -
      (car && sim.held?.mass <= 15 && sim.held.dim.every((n) => n < 1.1) ? 0.53 : 0) -
      (door ? (obj.open && obj.kind !== 'slider' ? -0.37 : 0.17) : 0) +
      (obj.attached ? (obj.kind === 'glass' ? 0.095 : 0.23) : 0);
    if (score < best) {
      best = score;
      selected = obj;
    }
  };
  if (sim.bridge && distance(origin, sim.bridge.p) < 73)
    for (const button of sim.bridge.controls) consider(button);
  for (const car of sim.cars) if (car.role !== 'cop' || !sim.heat) consider(car);
  for (const door of sim.doors)
    if (Math.abs(origin.x - door.home.x) < 8 && Math.abs(origin.z - door.home.z) < 8) consider(door);
  for (const person of sim.people) if (!person.fallen) consider(person);
  for (const obj of sim.objects) {
    if (obj.moved || (Math.abs(origin.x - obj.home.x) < 5 && Math.abs(origin.z - obj.home.z) < 5))
      consider(obj);
  }
  sim.focus = selected;
  return selected;
}
export function canLoad(obj, car) {
  if (!obj || !car || car.type !== 'car' || car.cargo) return false;
  const [a, b, c] = [...obj.dim].sort((a, b) => a - b);
  return obj.mass <= 28 && a <= 0.63 && b <= 0.85 && c <= 1.36;
}
function garageRemote(s) {
  const c = s.riding;
  if (!c || Math.abs(c.speed) > 2.4) return null;
  const p = vec(c.body.translation());
  let closest = 8.5,
    door = null;
  for (const d of s.doors) {
    if (!d.garage) continue;
    const dist = distance(p, d.home);
    if (dist > closest) continue;
    const offset = p.clone().sub(d.home).applyAxisAngle(up, -d.yaw);
    if (Math.abs(offset.x) > d.width * 0.65) continue;
    closest = dist;
    door = d;
  }
  return door;
}
export function actionLabels(sim) {
  const o = sim.focus,
    c = sim.riding;
  if (sim.sitting) return { use: 'Stand', secondary: '', name: sim.sitting.o.name };
  if (c)
    return {
      use: sim.tour ? 'Drive' : 'Exit',
      secondary: sim.inShop() ? 'Service' : garageRemote(sim) ? 'Garage' : 'Horn',
    };
  if (sim.held) {
    return {
      use: canLoad(sim.held, o)
        ? 'Load car'
        : o?.type === 'door'
          ? o.open
            ? 'Close'
            : 'Open'
          : sim.held.kind === 'icecream'
            ? 'Eat'
            : 'Drop',
      secondary: sim.throwStart != null ? 'Release' : 'Throw',
      name: sim.held.name,
    };
  }
  if (o?.kind === 'tv') return { use: o.on ? 'Off' : 'On', secondary: 'Push', name: o.name };
  if (!o) return { use: 'Use', secondary: 'Push' };
  switch (o.type) {
    case 'bridge':
      return {
        use: sim.bridge.status === 'down' ? 'Raise' : sim.bridge.status === 'open' ? 'Lower' : 'Wait',
        secondary: '',
        name: o.name,
      };
    case 'neighbor':
      return { use: 'Greet', secondary: '', name: o.name };
    case 'door':
      return { use: o.open ? 'Close' : 'Open', secondary: o.garage ? '' : 'Push', name: o.name };
    case 'car':
      return {
        use: 'Drive',
        secondary: o.cargo ? 'Unload' : 'Push',
        name: o.cargo ? 'Loaded coupe' : o.name,
      };
    default: {
      if (isSeat(o)) return { use: 'Sit', secondary: o.mass < 28 ? 'Lift' : 'Push', name: o.name };
      const action =
        o.attached && o.kind === 'glass' ? 'Smash' : o.attached || o.mass > 28 ? 'Push' : 'Lift';
      return {
        use: action,
        secondary: o.lid
          ? o.open
            ? 'Close lid'
            : 'Open lid'
          : action === 'Lift'
            ? o.sportsBall
              ? 'Kick'
              : 'Push'
            : '',
        name: o.name,
      };
    }
  }
}
function push(sim, o) {
  const pos = sim.position(),
    dir = vec(o.body.translation()).sub(pos);
  dir.y = 0;
  dir.normalize();
  const J = o.sportsBall ? o.mass * 13.71 : o.kind === 'glass' ? 19 : Math.min(75, (o.mass || 45) * 5);
  let impulse = dir.multiplyScalar(J);
  impulse.y = o.sportsBall ? o.mass * 5.97 : o.type === 'car' ? 0 : Math.min(J * 0.32, 7);
  if (o.attached) {
    if (o.limit > J) {
      sim.notify('Anchored • needs a harder impact', 2);
      sim.sfx('impact', 0.4);
      return;
    }
    sim.detach(o, impulse);
  } else {
    let contact = vec(o.body.translation());
    if (o.type === 'door') contact = shift(contact, o.width * 0.45, 0, 0, o.yaw);
    if (o.type === 'prop') contact.y += o.dim[1] * 0.29;
    o.body.applyImpulseAtPoint(impulse, contact, true);
    o.moved = true;
  }
  sim.player.applyImpulse(impulse.clone().negate(), true);
  sim.sfx('push');
}
export function seatPlayer(sim, car) {
  sim.hoodCamera = false;
  sim.backing = sim.rearView = false;
  sim.player.collider(0).setEnabled(!car);
  sim.player.setBodyType(car ? R.RigidBodyType.KinematicPositionBased : R.RigidBodyType.Dynamic, true);
  sim.player.setLinvel(v(), true);
  if (sim.riding) {
    setLoad(sim.riding, false);
  }
  sim.riding = car;
  if (car) setLoad(car, true);
}
export function enter(sim, car) {
  if (car.inactive || sim.riding || sim.held) return false;
  if (vec(car.body.linvel()).length() > 3) {
    sim.notify('Wait for the car to stop');
    return false;
  }
  const { r, pos } = carBasis(car);
  car.doorSide = sim.position().sub(pos).dot(r) > 0 ? 1 : -1;
  car.door = 1;
  seatPlayer(sim, car);
  sim.focus = null;
  if (sim.message?.text.includes(' loaded')) sim.message = null;
  sim.yaw = carYaw(car);
  sim.lastLook = -10;
  sim.pitch = sim.nearCamera ? 0.04 : 0.187;
  if (car.traffic) {
    car.traffic = null;
    car.name = 'Coupe';
  }
  car.body.wakeUp();
  sim.sfx('ignition');
  if (car.role !== 'own' && !car.claimed) {
    car.claimed = true;
    sim.crime(car === sim.repo ? 2 : 1);
  }
  return true;
}
export function exit(sim) {
  const car = sim.riding;
  if (!car) return;
  if (vec(car.body.linvel()).length() > 2.4) {
    sim.notify('Slow down to exit');
    return false;
  }
  const yaw = carYaw(car),
    pos = vec(car.body.translation());
  for (let [x, z] of [
    [-1.65, 0.1],
    [1.65, 0.1],
    [-1.7, 1.6],
    [1.7, 1.6],
    [0, 3.08],
    [0, -3.08],
  ]) {
    const p = shift(pos, x, 1, z, yaw);
    const ground = sim.world.castRay(
      new R.Ray(p, down),
      3.4,
      true,
      undefined,
      undefined,
      undefined,
      car.body
    );
    if (!ground) continue;
    p.y += 0.92 - ground.timeOfImpact;
    if (sim.world.intersectionWithShape(p, rotate(0), playerShape)) continue;
    seatPlayer(sim, null);
    sim.player.setTranslation(p, true);
    sim.player.setLinvel(car.body.linvel(), true);
    car.doorSide = Math.sign(x) || 1;
    car.door = 1;
    sim.sfx('latch');
    sim.facing = yaw;
    sim.yaw = yaw;
    sim.pitch = sim.nearCamera ? 0.04 : 0.23;
    sim.lastLook = -10;
    return true;
  }
  sim.notify('Both sides blocked');
  return false;
}
export function use(sim, input) {
  if (sim.sitting) {
    stand(sim);
    return;
  }
  if (sim.riding) {
    if (input.use) exit(sim);
    else if (input.action) {
      const remote = garageRemote(sim);
      if (sim.inShop()) sim.service();
      else if (remote) {
        toggleDoor(sim, remote);
        sim.notify(remote.open ? 'Garage opening' : 'Garage closing', 1.3);
      } else sim.sfx('horn');
    }
    return;
  }
  const o = findFocus(sim);
  if (sim.held) {
    if (input.action) release(sim, true);
    else if (o?.type === 'door') toggleDoor(sim, o);
    else if (canLoad(sim.held, o)) {
      o.cargo = release(sim);
      o.cargo.stowed = o;
      parkProp(o.cargo);
      o.trunk = 1;
      setLoad(o);
      sim.notify(o.cargo.name + ' loaded • drive or unload');
    } else if (sim.held.kind === 'icecream') {
      const cone = release(sim);
      cone.removed = true;
      cone.refill = sim.time + 42;
      parkProp(cone);
      sim.notify(cone.flavor + ' • Mystic Drawbridge Ice Cream', 2.5, 'good');
      sim.sfx('pickup');
    } else release(sim);
    return;
  }
  if (!o) {
    sim.notify('Move closer and face an object', 1.3);
    return;
  }
  if (o.type === 'bridge') {
    if (input.use) sim.bridge.request();
    return;
  }
  if (isSeat(o)) {
    if (!input.action) sit(sim, o);
    else if (!take(sim, o)) push(sim, o);
    return;
  }
  if (o.type === 'neighbor') {
    o.wave = sim.time + 2.75;
    sim.sfx('pickup', 0.54);
    const tips = sim.geo
      ? [
          'Head down East Shore for the dock.',
          'West Shore leads to Main Beach.',
          'Try a shot at Pinewood Park.',
          'The skiffs bob when you step in.',
          'Torres Auto has the paint you need.',
          'Take Duryea Drive through the marsh.',
          'Look for the bikes by the Casino.',
          'Follow the beach out to the point.',
        ]
      : [
          'Try a shot at Pinewood Park.',
          'The ramps are at the rail yard.',
          'Torres Auto can fix that paint.',
          'Check the storage depot.',
          'Stop by Sunnyside sometime.',
          'Keep it slow past the park.',
          'There’s a shortcut through the lots.',
          'Nice weather for a drive.',
        ];
    sim.notify(o.name + '  “' + tips[sim.people.indexOf(o) % tips.length] + '”', 3.1);
    return;
  }
  if (input.action) {
    if (o.lid) openBin(sim, o);
    else if (o.type === 'car' && o.cargo) {
      let c = o.cargo;
      c.stowed = null;
      o.cargo = null;
      o.trunk = 1;
      setLoad(o);
      c.body.setTranslation(shift(sim.position(), 0, 0.32, -0.8, sim.yaw), true);
      c.body.setLinvel(v(), true);
      c.body.setAngvel(v(), true);
      take(sim, c);
    } else if (o.kind === 'garage') toggleDoor(sim, o);
    else push(sim, o);
  } else if (o.kind === 'tv') {
    o.on = !o.on;
    sim.sfx('latch');
  } else if (o.type === 'car') enter(sim, o);
  else if (o.type === 'door') toggleDoor(sim, o);
  else if (!take(sim, o)) push(sim, o);
}
