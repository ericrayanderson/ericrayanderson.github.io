import R from '@dimforge/rapier3d-compat';
import { v, vec, up, distance, clamp, front, snap, heading, wrap, rotate } from './math.js';
import { places } from './neighborhood.js';
import { site } from './elevation.js';
import { carYaw, resetCar, setLoad, storeCar } from './vehicle.js';
import { unparkProp } from './objects.js';
import { release } from './player.js';

export const jobs = {
  parcel: {
    title: 'Porch pickup',
    pay: 120,
    description:
      'Get the parcel from your driveway to the marked loading bay outside Lucky Mart. Carry it or use a trunk.',
  },
  repo: {
    title: 'Red handed',
    pay: 600,
    description:
      'Take the red coupe from Bell Storage. Lose the patrol and park in the repair bay at Torres Auto.',
  },
  cash: {
    title: 'The lockup',
    pay: 900,
    description:
      'Lift the case inside Bell Storage. Shake the pursuit and bring the cash to the marked parking space.',
  },
  dash: {
    title: 'Block run',
    pay: 400,
    description:
      'Get a car, hit the start gate and run a timed street circuit. Beat 65 seconds for double pay.',
  },
  hoops: {
    title: 'Nothing but net',
    pay: 250,
    description:
      'Head to Pinewood Park. Lift a ball, face a hoop from 2–9 metres away and throw. Sink three baskets.',
  },
  roam: {
    title: 'Free roam',
    description: 'Explore the neighborhood on foot or by car. Set your own waypoint on the map.',
  },
};
export const repairBay = v(102, 0, -30);
const stops = { parcel: v(21.5, 0.05, 27.8), cash: v(-92, 0.05, 22), repo: repairBay };
const gates = [
  [48, 2.8],
  [65, 48],
  [32, 65],
  [-48, 65],
  [-71, 25],
  [-71, -39],
  [-49, -65],
  [17, -65],
  [65, -40],
  [65, -12],
  [42, -3],
].map(([x, z]) => v(x, 0, z));
export function setupJobs(s, save) {
  s.stops ??= stops;
  s.gates ??= gates;
  s.runTarget ??= 65;
  s.cash = Number.isFinite(save.cash) ? clamp(save.cash, 0, 999999999) : 250;
  s.best = Number.isFinite(save.best) && save.best > 0 ? save.best : 0;
  s.completed = save.completed || {};
  s.job = 'parcel';
  s.shots = 0;
  s.gate = 0;
  s.heat = 0;
  s.escape = 0;
  s.caught = 0;
  s.safeTime = 0;
  s.chaseStarted = 0;
  s.cops = [];
  for (let i = 0; i < 2; i++) {
    const car = s.car(v(140, 0.67, 145 - i * 8), 0, 0x222936, 'cop');
    storeCar(car);
    car.index = i;
    s.cops.push(car);
  }
}
export function restoreObject(obj) {
  if (obj.stowed) {
    obj.stowed.cargo = null;
    setLoad(obj.stowed);
    obj.stowed = null;
  }
  const b = obj.body;
  unparkProp(obj);
  b.setTranslation(obj.home, true);
  b.setRotation(rotate(obj.yaw), true);
  b.setLinvel(v(), true);
  b.setAngvel(v(), true);
  for (let part of obj.parts || []) {
    part.body.setTranslation(part.home, true);
    part.body.setRotation(rotate(obj.yaw), true);
    part.body.setLinvel(v(), true);
    part.body.setAngvel(v(), true);
    part.stationary = false;
  }
  obj.moved = false;
}
export function selectJob(s, id, announce = true) {
  if (!(id in jobs)) return;
  if (id === 'repo' && s.repo.returned && (s.repo === s.riding || s.repo.cargo)) {
    s.notify('Exit and empty the red coupe to replay');
    return;
  }
  s.job = id;
  s.gate = 0;
  s.shots = 0;
  s.pin = null;
  if (id === 'dash') s.runStart = null;
  if (id === 'repo' && s.repo !== s.riding && (s.repo.health <= 0 || s.repo.returned)) {
    resetCar(s.repo, s.repo.spawnPosition, s.repo.yaw0);
    s.repo.health = 100;
    s.repo.claimed = false;
    s.repo.returned = false;
    s.repo.color = 0xc94133;
  }
  if (announce) s.notify(jobs[id].title, 2.6);
  s.goal = objective(s);
}
function cargoGoal(s, obj, label) {
  const end = s.stops[s.job],
    loaded = obj.stowed,
    carrying = s.held === obj;
  let acquired = carrying || (loaded && s.riding === loaded);
  let target = acquired ? end : loaded ? vec(loaded.body.translation()) : vec(obj.body.translation());
  let step = acquired
    ? 'Bring it to ' + label
    : loaded
      ? 'Drive the loaded car'
      : 'Pick up the ' + (s.job === 'cash' ? 'cash case' : 'parcel');
  if (acquired && s.heat > 0 && s.job === 'cash') step = 'Lose the patrol';
  else if (acquired && distance(s.position(), end) < 4.3 && s.riding) step = 'Stop inside the bay';
  return { point: target, step, area: !!acquired, hide: acquired && s.heat > 0 && s.job === 'cash' };
}
export function objective(s) {
  switch (s.job) {
    case 'parcel':
      return cargoGoal(s, s.parcel, 'Lucky Mart');
    case 'cash':
      return cargoGoal(s, s.cashcase, s.geo ? 'Beach Road lot' : 'Sunnyside');
    case 'repo': {
      const active = s.riding === s.repo;
      return {
        point: active ? s.stops.repo : vec(s.repo.body.translation()),
        area: active,
        step: active ? (s.heat ? 'Lose the patrol' : 'Park at Torres Auto') : 'Take the red coupe',
        hide: active && s.heat > 0,
      };
    }
    case 'dash':
      return {
        point: s.gates[s.gate],
        step: !s.riding
          ? 'Get in a car'
          : s.gate
            ? 'Gate ' + s.gate + ' / ' + (s.gates.length - 1)
            : 'Drive through the start gate',
        area: true,
      };
    case 'hoops': {
      let target;
      if (s.held?.kind === 'ball') {
        target = s.hoops.reduce((a, b) =>
          distance(a, s.position()) < distance(b, s.position()) ? a : b
        );
      } else {
        let best = Infinity;
        for (let ball of s.balls) {
          if (ball.stowed) continue;
          const bp = vec(ball.body.translation());
          const d =
            distance(s.position(), bp) + Math.max(0, distance(bp, (s.places || places).court) - 19) * 3;
          if (d < best) {
            best = d;
            target = bp;
          }
        }
      }
      return {
        point: target || s.hoops[0],
        step:
          (s.held?.kind === 'ball' ? 'Face the rim and throw' : 'Grab a basketball') +
          ' · ' +
          s.shots +
          '/3',
      };
    }
    default:
      return s.pin ? { point: s.pin, area: true, step: s.pin.label || 'Your waypoint' } : null;
  }
}
export function finish(s, pay, message) {
  let id = s.job;
  s.cash += pay;
  s.completed[id] = (s.completed[id] || 0) + 1;
  s.save();
  s.notify((message || jobs[id].title) + '  +$' + pay, 4, 'good');
  s.sfx('profit');
  s.job = 'roam';
  s.goal = null;
  s.pin = null;
}
export function checkJobs(s) {
  for (let ball of s.balls) {
    if (ball.stowed || s.held === ball || ball.body.isSleeping()) continue;
    const p = ball.body.translation();
    if (
      ball.body.linvel().y < 0 &&
      s.hoops.some((h) => ball.lastHeight > h.y && p.y <= h.y && distance(p, h) < 0.19)
    ) {
      if (s.job === 'hoops' && ++s.shots >= 3) finish(s, jobs.hoops.pay, 'Three baskets');
      else {
        s.cash += 25;
        s.save();
        s.notify('Basket  +$25', 2.2, 'good');
        s.sfx('profit');
      }
    }
    ball.lastHeight = p.y;
  }
  const p = s.position();
  if (s.job === 'roam') {
    if (s.pin && distance(p, s.pin) < 3.2) {
      s.pin = null;
      s.sfx('latch');
      s.notify('Waypoint reached');
    }
  }
  if (s.job === 'dash' && s.riding && distance(p, s.gates[s.gate]) < 5.6) {
    if (s.gate === 0) s.runStart = s.time;
    s.gate++;
    s.sfx('pickup');
    if (s.gate === s.gates.length) {
      const score = s.time - s.runStart;
      const record = !s.best || score < s.best;
      if (record) s.best = score;
      finish(
        s,
        jobs.dash.pay * (score < s.runTarget ? 2 : 1),
        (record ? 'Record ' : 'Finish ') + score.toFixed(2) + 's'
      );
      s.gate = 0;
      s.runStart = null;
    }
  }
  if (
    s.stops[s.job] &&
    distance(p, s.stops[s.job]) < 4.25 &&
    (!s.riding || Math.abs(s.riding.speed) < 1.35)
  ) {
    if (s.job === 'repo' && s.riding === s.repo && !s.heat) {
      s.repo.claimed = true;
      s.repo.health = 100;
      s.repo.returned = true;
      finish(s, jobs.repo.pay);
    } else if (s.job === 'parcel' || (s.job === 'cash' && !s.heat)) {
      const obj = s.job === 'parcel' ? s.parcel : s.cashcase;
      if (s.held === obj || (s.riding && s.riding.cargo === obj)) {
        if (s.held === obj) release(s);
        restoreObject(obj);
        finish(s, jobs[s.job].pay);
      }
    }
  }
  if (s.ticks % 5 === 0) s.goal = objective(s);
}

function spawnPatrol(s, car, distant = false) {
  const p = s.position();
  const candidates = [];
  if (s.net) {
    for (const edge of s.net.edges) {
      if (edge.width < 6.1 || edge.len < 6) continue;
      const steps = Math.ceil(edge.len / 26);
      for (let j = 0; j < steps; j++) {
        const t = (j + 0.5) / steps;
        const point = site(edge.a.x + t * edge.dx, 0.7, edge.a.z + t * edge.dz);
        const d = distance(point, p);
        if (d < 44 || s.cars.some((c) => !c.inactive && distance(c.body.translation(), point) < 7.5))
          continue;
        const aim = heading(p.clone().sub(point));
        const angle = Math.abs(wrap(aim - edge.yaw)) < Math.PI / 2 ? edge.yaw : edge.yaw + Math.PI;
        candidates.push({ point, angle, score: Math.abs(d - (distant ? 101 : 63)) + s.rand() * 12 });
      }
    }
    // Do not send the patrol from the other side of an inlet.
    candidates.sort((a, b) => a.score - b.score);
    for (const c of candidates.slice(0, 9)) {
      const path = s.net.route(c.point, p, true);
      let travel = 0;
      for (let i = 1; i < path.length; i++) travel += distance(path[i], path[i - 1]);
      c.score += Math.min(50, Math.max(0, travel - distance(p, c.point)) * 0.76);
      if (path.length > 1) c.angle = heading(path[1].clone().sub(path[0]));
    }
  } else
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const point = v(i * 68, 0.68, j * 68);
        const d = distance(point, p);
        if (d < 42 || s.cars.some((c) => !c.inactive && distance(c.body.translation(), point) < 8))
          continue;
        const angle = heading(p.clone().sub(point));
        candidates.push({
          point,
          score: Math.abs(d - (distant ? 98 : 61)) + s.rand() * 13,
          angle: (Math.round((angle * 2) / Math.PI) * Math.PI) / 2,
        });
      }
  const opt = candidates.sort((a, b) => a.score - b.score)[0];
  if (!opt) return;
  car.body.setEnabled(true);
  car.inactive = false;
  car.health = 100;
  resetCar(car, opt.point, opt.angle);
  car.body.setLinvel(front(opt.angle).multiplyScalar(8), true);
  car.lastMoved = s.time;
  car.backUntil = 0;
  car.anchor = opt.point;
  car.destination = null;
}
export function raiseHeat(s, levels) {
  if (s.time < s.safeTime) return;
  const start = !s.heat;
  s.heat = clamp(s.heat + levels, 1, 3);
  s.escape = 0;
  s.spottedAt = s.time;
  if (start) {
    s.chaseStarted = s.time;
    s.sfx('alert');
    s.notify('Patrol alerted • break line of sight', 3, 'bad');
  }
  for (let i = 0; i < Math.min(2, s.heat); i++)
    if (s.cops[i].inactive) spawnPatrol(s, s.cops[i], i > 0);
}
function retire(c) {
  if (!c.inactive) storeCar(c);
}
export function clearPatrol(s) {
  for (let c of s.cops) retire(c);
  s.heat = s.caught = s.escape = 0;
}
function clearSight(s, car, target) {
  const p = vec(car.body.translation()).addScaledVector(up, 0.62);
  const dir = target.clone().addScaledVector(up, 0.48).sub(p);
  const d = dir.length();
  return !s.world.castRay(
    new R.Ray(p, dir.normalize()),
    Math.max(0, d - 1.5),
    true,
    undefined,
    undefined,
    undefined,
    car.body,
    (c) =>
      c.parent() !== s.riding?.body &&
      c.parent() !== s.player &&
      c.parent().userData?.type !== 'car' &&
      c.parent() !== s.held?.body
  );
}
function roadGoal(s, car, p, target) {
  if (s.net) {
    if (car.destination && distance(p, car.destination) > 6 && s.time - car.turnTime < 0.52)
      return car.destination;
    const path = s.net.route(p, target, true);
    car.turnTime = s.time;
    return (car.destination = path.find((pt) => distance(pt, p) > 14) ?? path.at(-1) ?? target);
  }
  // Choose the next corner on a Manhattan grid. Preserve a chosen turn until
  // the driver gets there so an evasive target cannot make it oscillate.
  const cx = snap(p.x),
    cz = snap(p.z);
  if (car.destination && distance(p, car.destination) > 6 && s.time - car.turnTime < 6)
    return car.destination;
  const xOn = Math.abs(p.x - cx) < 7,
    zOn = Math.abs(p.z - cz) < 7;
  if (!xOn && !zOn)
    return v(
      Math.abs(cx - p.x) < Math.abs(cz - p.z) ? cx : p.x,
      0,
      Math.abs(cx - p.x) < Math.abs(cz - p.z) ? p.z : cz
    );
  const options = [];
  for (let [x, z] of [
    [cx - 68, cz],
    [cx + 68, cz],
    [cx, cz + 68],
    [cx, cz - 68],
    [cx, cz],
  ]) {
    if (Math.abs(x) > 136 || Math.abs(z) > 136 || (!xOn && z !== cz) || (!zOn && x !== cx)) continue;
    let corner = v(x, 0, z),
      d = distance(p, corner);
    if (d < 5) continue;
    const cost =
      d +
      Math.abs(x - target.x) +
      Math.abs(z - target.z) +
      Math.abs(wrap(heading(corner.clone().sub(p)) - carYaw(car))) * 11;
    options.push({ corner, cost });
  }
  const best = options.sort((a, b) => a.cost - b.cost)[0];
  if (!best) return target;
  car.destination = best.corner;
  car.turnTime = s.time;
  return car.destination;
}
export function updatePatrol(s) {
  let visible = false,
    near = false;
  const target = s.position(),
    playerV = vec((s.riding?.body || s.player).linvel());
  for (let car of s.cops) {
    if (car.inactive) continue;
    const p = vec(car.body.translation()),
      d = distance(target, p);
    let seen = d < 68 && clearSight(s, car, target);
    if (seen) visible = true;
    if (seen && d < 5.2 && playerV.length() < 1.7) near = true;
    if (distance(p, car.anchor) > 3) {
      car.anchor = p;
      car.lastMoved = s.time;
    }
    if ((s.time - car.lastMoved > 9 || d > 165) && !seen && s.escape < 0.4) {
      spawnPatrol(s, car, true);
      continue;
    }
    if (seen) car.destination = null;
    const straight =
      seen &&
      (!s.net || d < 8 || [0.2, 0.4, 0.6, 0.8].every((f) => s.isLand(p.clone().lerp(target, f))));
    const dest = straight
      ? target.clone().addScaledVector(playerV, clamp(d * 0.022, 0, 0.64))
      : roadGoal(s, car, p, target);
    const steer = wrap(carYaw(car) - heading(dest.clone().sub(p)));
    const turn = Math.abs(steer);
    let reverse = car.backUntil > s.time;
    if (
      !reverse &&
      ((!near && s.time - car.lastMoved > 1.4) || (turn > 2.25 && Math.abs(car.speed) < 1.8))
    ) {
      car.backUntil = s.time + 1.3;
      car.lastMoved = s.time;
      car.destination = null;
      reverse = true;
    }
    const goal =
      clamp((seen ? d * 2.1 : distance(p, dest) * 0.65) + 3, 6, 23 + s.heat * 1.4) /
      (1 + turn * turn * 2.2);
    car.command = reverse
      ? { brake: 0.72, steer: steer > 0 ? -1 : 1 }
      : {
          throttle: clamp((goal - car.speed) * 0.52, 0, 1),
          brake: clamp((car.speed - goal) * 0.52, 0, 1),
          steer: clamp(steer * 1.95, -1, 1),
          hand: turn > 1.2 && car.speed > 12,
        };
  }
  if (visible) s.spottedAt = s.time;
  s.visible = visible;
  s.escape = clamp((s.time - s.spottedAt) / (7 + 2 * s.heat), 0, 1);
  s.closePursuit = near;
  if (s.escape >= 1) {
    clearPatrol(s);
    s.sfx('profit');
    s.notify('Patrol lost', 3, 'good');
  }
}
