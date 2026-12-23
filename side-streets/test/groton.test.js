import { test } from 'node:test';
import { Scene, Matrix4 } from 'three';
import { effects } from '../src/effects.js';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { site, lift, elevation, roadRotation } from '../src/elevation.js';
import { Game } from '../src/game.js';
import { shoreMix } from '../src/sound.js';
import { v, vec, up, down, local, distance, heading, front, stepTime } from '../src/math.js';
import { findFocus, seatPlayer } from '../src/player.js';
import { resetCar } from '../src/vehicle.js';
import { steerTraffic } from '../src/traffic.js';
import { toggleDoor } from '../src/objects.js';
import { scenicLoop } from '../src/groton.js';
import { circuitThrough } from '../src/streets.js';

await R.init();
function point(t, ambient = false) {
  const s = new Game({}, ambient);
  t.after(() => s.dispose());
  s.run = (ticks, input = {}) => {
    for (let i = 0; i < ticks; i++) s.step(input);
  };
  s.place = (p, yaw = 0) => {
    s.player.setTranslation(p, true);
    s.player.setLinvel(v(), true);
    s.yaw = s.facing = yaw;
    s.run(38);
    findFocus(s);
  };
  return s;
}
// Streaming physics shapes enter Rapier's query pipeline on a world step.
// Sweep enough of the next block to check the very first point of each edge.
function visit(s, p, interiors = false) {
  if (s.surveySpot && distance(s.surveySpot, p) < 63) return;
  s.surveySpot = p.clone();
  if (interiors) s.streamDistrict(p, true);
  else s.streamGround(p, true);
  s.world.step(s.queue);
  s.queue.drainContactForceEvents(() => {});
}
const relative = (p, door) => vec(p).sub(door.base).applyAxisAngle(up, -door.yaw);

test('the Point has a single connected street network with pavement under every road', (t) => {
  const s = point(t);
  const { net } = s;
  const pending = net.nodes.slice(0, 1),
    reached = new Set();
  while (pending.length) {
    const node = pending.pop();
    if (reached.has(node)) continue;
    reached.add(node);
    for (const edge of node.edges) pending.push(edge.a === node ? edge.b : edge.a);
  }
  assert.equal(reached.size, net.nodes.length);
  let metres = 0;
  const ground = (c) => s.surfaces.get(c.handle) === 'ground';
  for (const edge of net.edges) {
    metres += edge.len;
    for (let i = 0; i < edge.len; i += 2.09) {
      const p = site(edge.a.x + (edge.dx * i) / edge.len, 0.1, edge.a.z + (edge.dz * i) / edge.len);
      visit(s, p);
      assert.ok(s.isLand(p), edge.name + ' at ' + p.x + ',' + p.z);
      assert.equal(s.groundAt(p), 'road', edge.name);
      assert.ok(
        s.world.castRay(
          new R.Ray(p, down),
          0.167,
          true,
          undefined,
          undefined,
          undefined,
          undefined,
          ground
        ),
        edge.name + ' at ' + p.x + ',' + p.z
      );
    }
  }
  assert.ok(metres > 49500);
  s.goal = { point: s.stops.parcel };
  const nav = net.directions(s);
  assert.ok(nav.length > 290 && nav.length < 650);
  for (const p of nav.path) assert.ok(Math.abs(p.y - elevation(p.x, p.z)) < 0.001);
  assert.equal(shoreMix(s.geo, s.spawn), 0);
  assert.ok(shoreMix(s.geo, s.places.east) > 0.2 && shoreMix(s.geo, s.places.south) > 0.35);
  assert.ok(s.runLength > 3200 && s.gates.length >= 28);
  for (const p of Object.values(s.places)) {
    assert.ok(s.isLand(p), p.label);
    const route = net.route(s.spawn, p);
    assert.ok(route.length > 0, p.label);
    assert.ok(distance(route[0], s.spawn) < 3, p.label);
    assert.ok(distance(route.at(-1), p) <= net.nearest(p).dist + 0.1, p.label);
  }
});

test('the minimap keeps the current street across side roads and changes when the driver turns', (t) => {
  const { net } = point(t);
  const junction = v(425, 0, -235);
  for (const yaw of [0, Math.PI]) {
    assert.equal(net.streetName(junction, yaw), 'East Shore Avenue');
  }
  assert.equal(net.streetName(junction, Math.PI / 2, 'East Shore Avenue'), 'North Street');
  const lane = circuitThrough(net, scenicLoop);
  const labels = [];
  for (let i = 0; i < lane.length; i++) {
    const yaw = heading(lane[(i + 2) % lane.length].clone().sub(lane.at(i - 2)));
    const name = net.streetName(lane[i], yaw, labels.at(-1));
    if (name !== labels.at(-1)) labels.push(name);
  }
  // This path crosses a number of side streets and curves through a
  // four-way junction at East Shore, Cross Street and Beach Road.
  assert.deepEqual(labels, [
    'Duryea Drive',
    'Groton Long Point Road',
    'East Shore Avenue',
    'South Shore Avenue',
    'West Shore Avenue',
    'Beach Road',
    'Sound Breeze Avenue',
    'Island Avenue',
    'Duryea Drive',
  ]);
});

test('the coupe clears the traffic and scenic circuits, including parked vehicles, signs and fences', (t) => {
  const s = point(t, true);
  // Parked cars should touch sloping driveways at each tyre, including
  // before they wake for the first time.
  let checked = 0;
  for (const car of s.cars) {
    if (car.role !== 'parked' || !car.body.isSleeping()) continue;
    for (const w of car.wheels) {
      const tread = v(w.x, 0.17 - w.travel - 0.353, w.z)
        .applyQuaternion(car.body.rotation())
        .add(car.body.translation());
      assert.ok(Math.abs(tread.y - elevation(tread.x, tread.z)) < 0.009);
    }
    checked++;
  }
  assert.ok(checked > 120);
  const shape = new R.Cuboid(0.99, 0.551, 2.443);
  const fixedRouteObstacles = (col) => {
    const obj = col.parent()?.userData;
    return obj?.type !== 'neighbor' && !obj?.traffic;
  };
  // In addition to the closed circuits, sweep the travel lanes of the
  // entire street graph. The private driveway ends inside the home garage
  // and intentionally contains the parked coupe and the tutorial parcel.
  for (const edge of s.net.edges) {
    if (edge.width === 4 && edge.name === 'Mumford Cove Road') continue;
    const offset = Math.min(edge.width * 0.207, 1.729);
    for (let k = 0; k < edge.len; k += 1.54) {
      const at = local(
        v(edge.a.x + (edge.dx * k) / edge.len, 0.729, edge.a.z + (edge.dz * k) / edge.len),
        edge.yaw
      );
      for (const side of [-1, 1]) {
        const p = lift(at(side * offset, 0, 0));
        visit(s, p, true);
        const hit = s.world.intersectionWithShape(
          p,
          roadRotation(p, edge.yaw),
          shape,
          undefined,
          undefined,
          undefined,
          undefined,
          fixedRouteObstacles
        );
        if (hit) assert.fail('Obstruction on ' + edge.name + ' near ' + p.x + ', ' + p.z);
      }
    }
  }
  const routes = new Set(s.cars.filter((car) => car.traffic).map((car) => car.traffic.route));
  routes.add(circuitThrough(s.net, scenicLoop));
  assert.equal(routes.size, 10);
  for (const path of routes) {
    for (const [i, p] of path.entries()) {
      const yaw = heading(path[(i + 1) % path.length].clone().sub(p));
      visit(s, p);
      const hit = s.world.intersectionWithShape(
        lift(p.clone().setY(0.741)),
        roadRotation(p, yaw),
        shape,
        undefined,
        undefined,
        undefined,
        undefined,
        fixedRouteObstacles
      );
      if (hit) assert.fail('Blocked on ' + s.net.nearest(p).edge.name + ' near ' + p.x + ', ' + p.z);
    }
  }
});

test('traffic rounds the sharp left onto North Street without waiting for a post on the curb', (t) => {
  const s = point(t, true);
  const beyond = v(177, 0, -205);
  const car = s.cars.find((c) => c.traffic?.route.some((p) => distance(p, beyond) < 2));
  const traffic = car.traffic,
    lane = traffic.route;
  const corner = lane.findIndex((p) => distance(p, v(150, 0, -199)) < 1);
  assert.ok(corner >= 0);
  const i = (corner + lane.length - 29) % lane.length;
  const p = lane[i],
    yaw = heading(lane[(i + 1) % lane.length].clone().sub(p));
  s.player.setTranslation(site(163, 1.03, -183), true);
  traffic.i = i;
  resetCar(car, site(p.x, 0.63, p.z), yaw);
  car.body.setRotation(roadRotation(p, yaw), true);
  car.body.setLinvel(front(yaw).multiplyScalar(traffic.speed), true);
  let reached = false;
  for (let j = 0; j < 12 / stepTime; j++) {
    s.step();
    assert.ok(traffic.blocked < 0.5);
    if (distance(car.body.translation(), beyond) < 2) {
      reached = true;
      break;
    }
  }
  assert.ok(reached);
  assert.equal(car.health, 100);
});

test('a driver brakes for an obstacle around the bend outside the straight-ahead sight line', (t) => {
  const s = point(t),
    car = s.own;
  // East Shore at the opening onto North Street.
  const x = 425,
    z = -230;
  resetCar(car, site(x, 0.63, z), 0);
  car.traffic = {
    route: Array.from({ length: 20 }, (_, i) =>
      v(x - Math.max(0, i - 4) * 1.39, 0, z - Math.min(i, 4) * 1.39)
    ),
    i: 0,
    speed: 10,
    blocked: 0,
  };
  car.speed = 3.75;
  car.steer = 0.52;
  s.world.step(s.queue);
  steerTraffic(s, car, 7 * stepTime);
  assert.ok(car.command.throttle > 0);
  // The post is to the driver's left, in the arc of the turning bumper.
  s.fix(site(x - 1.66, 0.65, z - 3.94), [0.31, 1.3, 0.31]);
  s.world.step(s.queue);
  steerTraffic(s, car, 7 * stepTime);
  assert.ok(car.command.brake > 0.9);
  assert.equal(car.command.throttle, 0);
});

test('from the driveway, carry the parcel to the trunk, enter, and unload at the shop', (t) => {
  const s = point(t, true);
  s.run(55);
  assert.ok(s.focus === s.parcel);
  s.step({ use: true });
  s.run(80);
  assert.ok(s.held === s.parcel);
  for (let i = 0; i < 250 && s.labels().use !== 'Load car'; i++) s.step({ z: 1 });
  assert.equal(s.labels().use, 'Load car');
  s.step({ use: true });
  s.run(12);
  assert.ok(s.own.cargo === s.parcel && !s.parcel.body.isEnabled());
  for (let i = 0; i < 80 && s.labels().use !== 'Drive'; i++) s.step({ z: 1 });
  assert.equal(s.labels().use, 'Drive');
  s.step({ use: true });
  s.run(32);
  assert.ok(s.riding === s.own);
  assert.equal(s.own.body.mass(), 1552);
  resetCar(s.own, s.stops.parcel.clone().setY(s.stops.parcel.y + 0.66), 0.11);
  s.run(20);
  assert.ok(s.completed.parcel);
  assert.ok(!s.own.cargo && s.parcel.body.isEnabled());
  assert.equal(s.own.body.mass(), 1552 - s.parcel.mass);
});

test('walk up the porch, open the front door, climb the stairs and use the deck slider', (t) => {
  const s = point(t);
  const door = s.homeDoor;
  s.place(local(door.base, door.yaw)(-0.12, 0.91, 4.7), door.yaw);
  for (let i = 0; i < 300; i++) {
    if (s.focus === door && !door.open) {
      s.step({ use: true });
      s.run(54);
    }
    s.step({ z: 1 });
  }
  assert.ok(door.open && relative(s.position(), door).z < -0.72);
  s.place(local(s.homePoint, s.homeYaw)(1.45, 1.17, 2.8), s.homeYaw);
  s.run(235, { z: 1 });
  s.run(55);
  assert.ok(s.position().y - s.homePoint.y > 3.92 && s.grounded);
  for (const d of [s.deckDoor, s.gardenDoor]) {
    s.place(local(d.base, d.yaw)(0, 0.87, -1.57), d.yaw + Math.PI);
    assert.ok(s.focus === d);
    assert.equal(s.labels().use, 'Open');
    s.step({ use: true });
    s.run(141);
    assert.ok(d.open);
    s.run(81, { z: 1 });
    assert.ok(relative(s.position(), d).z > 0.9);
    assert.equal(s.labels().use, 'Close');
    s.step({ use: true });
    s.run(160);
    assert.ok(!d.open);
  }
});

test('the garage opens high enough to drive inside and closes behind the coupe', (t) => {
  const s = point(t),
    d = s.homeGarage,
    c = s.own;
  toggleDoor(s, d);
  s.run(188);
  resetCar(c, local(d.base, d.yaw)(0, 0.492, 4.21), d.yaw);
  seatPlayer(s, c);
  for (let i = 0; i < 480; i++) {
    const z = relative(s.position(), d).z;
    s.step({
      throttle: z > -2.36 && c.speed < 2.03 ? 0.39 : 0,
      hand: z < -2.36,
      brake: z < -2.36 && c.speed > 0.4 ? 0.59 : 0,
    });
  }
  toggleDoor(s, d);
  s.run(198);
  assert.ok(relative(s.position(), d).z < -2.45);
  assert.equal(d.fraction, 0);
  assert.equal(c.health, 100);
});

test('open doors and smashed glass survive a round trip across the peninsula', (t) => {
  const s = point(t);
  const e = s.district.find((entry) => entry.room?.objects.some((o) => o.kind === 'glass'));
  const pane = e.room.objects.find((o) => o.kind === 'glass');
  const d = e.room.doors[0];
  toggleDoor(s, d);
  s.detach(pane, v(1, 0, 0), false);
  s.streamDistrict(s.places.south);
  assert.ok(e.room && e.retained);
  const far = s.district.find((entry) => entry.room && !entry.retained);
  assert.ok(far);
  s.streamDistrict(s.spawn);
  assert.ok(e.room.doors[0] === d && d.open);
  assert.ok(pane.removed && !pane.body.isEnabled());
});

test('moored skiffs settle lower under a passenger, rebound, and allow water recovery', (t) => {
  const s = point(t);
  const boat = s.skiffs[0],
    p = boat.home;
  const height = (offset) => {
    s.player.setTranslation(p.clone().add(offset), true);
    s.player.setLinvel(v(), true);
    s.run(160);
    // Average a wave period, otherwise the phase of the swell biases the result.
    let total = 0;
    for (let i = 0; i < 343; i++) {
      s.step();
      total += boat.body.translation().y;
    }
    return total / 343;
  };
  const empty = height(v(0, 1, -3));
  const loaded = height(v(0, 1.26, 0.421));
  assert.ok(empty - loaded > 0.011);
  assert.ok(Math.abs(height(v(0, 1, -3)) - empty) < 0.009);
  height(v(3, 1, 8));
  assert.ok(s.isLand(s.position()) && s.net.nearest(s.position()).dist < 4 && s.position().y > 0.71);
});

test('the scenic drive carries momentum into manual control, with a working camera and horn', (t) => {
  const s = point(t, true);
  assert.ok(s.beginTour());
  assert.ok(s.riding === s.own && s.hoodCamera && s.nearCamera);
  assert.equal(s.net.nearest(s.position()).edge.name, 'East Shore Avenue');
  s.run(360);
  assert.ok(s.riding.speed > 6 && s.tour);
  assert.ok(
    s.cars.filter((o) => o.role === 'parked' && !o.body.isSleeping()).length < 6,
    'Loading a new block must not activate every parked car on the map'
  );
  s.step({ lookX: 0.203, lights: true });
  assert.ok(s.tour && s.own.lights);
  s.step({ camera: true });
  assert.ok(!s.nearCamera && !s.hoodCamera);
  s.step({ camera: true });
  assert.ok(s.nearCamera && !s.hoodCamera);
  s.step({ camera: true });
  assert.ok(s.nearCamera && s.hoodCamera);
  s.step({ action: true });
  assert.ok(s.tour);
  const before = s.position(),
    speed = s.riding.speed;
  s.step({ steer: 0.35 });
  assert.ok(!s.tour && s.riding === s.own);
  assert.ok(distance(before, s.position()) < 0.18 && Math.abs(s.riding.speed - speed) < 0.24);
  assert.equal(s.labels().use, 'Exit');
  s.step({ brake: 1 });
  s.run(32, { brake: 1 });
  assert.ok(s.riding.speed < speed - 1.2);
});

test('explicit tour takeover never ejects a stationary driver', (t) => {
  const s = point(t);
  s.beginTour();
  assert.equal(s.labels().use, 'Drive');
  s.step({ use: true });
  assert.ok(!s.tour && s.riding === s.own);
  s.run(64);
  s.step({ use: true });
  assert.ok(!s.riding);
  s.recover();
  assert.ok(distance(s.position(), s.spawn) < 0.001);
  assert.ok(distance(s.own.body.translation(), s.own.spawnPosition) < 0.001);
  assert.ok(s.focus === s.parcel);
});

test('the cross street marker stays on its post when knocked over', (t) => {
  const s = point(t);
  const sign = s.objects.find((o) => o.streetName);
  assert.equal(sign.body.numColliders(), 3);
  assert.ok(sign.attached);
  assert.ok(sign.body.collider(1).halfExtents().x > 0.86);
  s.detach(sign, v(69, 0, 11), false);
  s.run(63);
  assert.ok(!sign.attached && sign.body.isDynamic());
  assert.equal(sign.body.collider(1).parent().handle, sign.body.handle);
});

test('walk directly onto the East Dock and South Beach decking without jumping', (t) => {
  const s = point(t);
  for (const [x, z, yaw] of s.piers.slice(0, 2)) {
    const base = v(x, 0, z);
    const approach = local(base, yaw);
    assert.ok(s.net.nearest(base).dist > 4.15);
    s.place(approach(0, 1.1, 4), yaw);
    s.run(320, { z: 1 });
    const localPos = relative(s.position(), { base, yaw });
    assert.ok(localPos.z < -5 && Math.abs(localPos.x) < 0.16 && localPos.y > 1 && s.grounded);
  }
  // The seawall is far too high for a step.
  const q = s.net.nearest(v(426, 0, -97));
  s.place(site(q.x + 0.6, 1.07, q.z), -Math.PI * 0.5);
  s.run(245, { z: 1 });
  assert.ok(s.position().x < q.x + 5 && s.position().y < site(s.position().x, 0.91, s.position().z).y);
});

test('the upstairs television can be switched and the cushions picked up', (t) => {
  const s = point(t);
  const set = s.tv;
  s.place(local(set.home, set.yaw)(0, -0.197, 1.55), set.yaw);
  assert.ok(s.focus === set);
  assert.equal(s.labels().use, 'On');
  s.step({ use: true });
  s.run(14);
  assert.ok(set.on && s.labels().use === 'Off');
  s.step({ use: true });
  assert.equal(set.on, false);
  const cushion = s.objects.find((o) => o.kind === 'cushion' && o.dim[0] > 0.6);
  s.place(local(cushion.home, cushion.yaw)(0, 0.433, -1.235), cushion.yaw + Math.PI);
  assert.ok(s.focus?.kind === 'cushion');
  s.step({ use: true });
  assert.ok(s.held?.kind === 'cushion');
});

test('Yacht Road grade holds on the handbrake, coasts in neutral and brakes to rest', (t) => {
  const sim = point(t),
    car = sim.own;
  const pose = site(-154.342, 0.6302, -771.987),
    yaw = Math.PI - 1.023;
  resetCar(car, pose, yaw);
  seatPlayer(sim, car);
  sim.yaw = yaw;
  sim.run(225, { hand: true });
  const parked = sim.position();
  assert.ok(distance(pose, parked) < 0.08);
  sim.run(450);
  const rolling = sim.position();
  assert.ok(distance(parked, rolling) > 3.4 && parked.y - rolling.y > 0.15);
  assert.ok(car.speed > 1.3 && car.speed < 1.8);
  sim.run(100, { hand: true });
  const stopped = sim.position();
  assert.ok(distance(rolling, stopped) < 0.45 && Math.abs(car.speed) < 0.01);
  sim.run(150, { hand: true });
  assert.ok(distance(stopped, sim.position()) < 0.015);
  assert.equal(car.health, 100);
});

test('each woodland trunk has a solid surface and stops a moving coupe', (t) => {
  const s = point(t);
  const isWood = (col) => s.surfaces.get(col.handle) === 'wood';
  const west = v(-1, 0, 0);
  for (const [x, z, h] of s.geo.trees) {
    const from = site(x, 1.31, z);
    from.x += 1.5;
    const hit = s.world.castRay(
      new R.Ray(from, west),
      1.52,
      true,
      undefined,
      undefined,
      undefined,
      undefined,
      isWood
    );
    assert.ok(
      hit && Math.abs(1.5 - hit.timeOfImpact - 0.045 * h) < 0.105,
      'Missing trunk near ' + x + ', ' + z
    );
  }
  const tree = s.geo.trees.find(
    ([x, z, h]) =>
      h >= 11 &&
      x > -230 &&
      x < -75 &&
      z > -438 &&
      z < -375 &&
      !s.geo.trees.some(([a, b]) => Math.abs(a - x) < 3 && b > z && b - z < 14)
  );
  const [x, z] = tree;
  const p = site(x, 0.656, z + 9);
  resetCar(s.own, p, 0);
  seatPlayer(s, s.own);
  s.own.body.setLinvel(v(0, 0, -15), true);
  s.run(65);
  assert.ok(s.position().z > z + 2 && s.position().z < z + 5);
  assert.ok(s.own.health < 100);
});

test('a hydrant jet, braking marks and the gold checkpoint follow local elevation', (t) => {
  const s = point(t);
  const hydrant = s.objects.find((o) => o.kind === 'hydrant' && elevation(o.home.x, o.home.z) > 0.85);
  assert.ok(hydrant);
  let outlet;
  s.effect = (kind, p) => {
    if (kind === 'water') outlet = p;
  };
  s.detach(hydrant, v(300, 17, 0), false);
  assert.ok(Math.abs(outlet.y - elevation(outlet.x, outlet.z) - 0.32) < 0.01);
  const scene = new Scene();
  const render = effects(scene, s);
  const p = site(-154.342, 0, -771.987);
  s.goal = { area: true, point: p };
  const wheel = s.own.wheels[0];
  wheel.slip = 3;
  wheel.last = site(p.x - 0.27, 0, p.z);
  wheel.point = site(p.x + 0.27, 0, p.z);
  s.own.speed = 5;
  s.own.body.wakeUp();
  render(0.02);
  scene.updateMatrixWorld();
  let ring, marks;
  scene.traverse((obj) => {
    if (obj.geometry?.type === 'RingGeometry') ring = obj;
    if (obj.geometry?.type === 'PlaneGeometry' && obj.isInstancedMesh) marks = obj;
  });
  const pos = ring.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const q = v().fromBufferAttribute(pos, i).applyMatrix4(ring.matrixWorld);
    assert.ok(Math.abs(q.y - elevation(q.x, q.z) - 0.099) < 0.001);
  }
  assert.equal(marks.count, 1);
  const m = new Matrix4();
  marks.getMatrixAt(0, m);
  for (const y of [-0.5, 0.5]) {
    const q = v(0, y, 0).applyMatrix4(m);
    assert.ok(Math.abs(q.y - elevation(q.x, q.z) - 0.028) < 0.003);
  }
});
