import { visit, visitPoses, stops, placeRoute } from '../src/places.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { crankPose } from '../src/bridge.js';
import { Game } from '../src/game.js';
import { site, elevation, roadRotation } from '../src/elevation.js';
import { v, up, local, distance, vec, rotate } from '../src/math.js';
import { resetCar } from '../src/vehicle.js';
import { findFocus, seatPlayer } from '../src/player.js';

await R.init();

function explore(t, ambient = false) {
  const s = new Game({}, ambient);
  t.after(() => s.dispose());
  s.run = (n, input = {}) => {
    for (let i = 0; i < n; i++) s.step(input);
  };
  s.walkTo = (p, yaw = 0, pitch = 0.2) => {
    s.player.setTranslation(p, true);
    s.player.setLinvel(v(), true);
    s.yaw = s.facing = yaw;
    s.pitch = pitch;
    s.streamDistrict(p, true);
    s.run(30);
    findFocus(s);
  };
  return s;
}

function throughDoor(s, d, fromOutside = true) {
  const sign = fromOutside ? 1 : -1;
  const pos = local(d.base, d.yaw)(0.06, 1.06, sign * (fromOutside ? 4.6 : 2.46));
  s.walkTo(pos, d.yaw + (fromOutside ? 0 : Math.PI));
  for (let i = 0; i < 204; i++) {
    if (s.focus === d && !d.open) {
      s.step({ use: true });
      s.run(76);
    }
    s.step({ z: 1 });
  }
  const relative = vec(s.position()).sub(d.base).applyAxisAngle(up, -d.yaw);
  assert.ok(
    d.open,
    d.name + ' at ' + d.base.toArray() + ' did not open. Stopped at ' + relative.toArray()
  );
  assert.ok(
    sign * relative.z < -0.85,
    'Failed to pass ' + d.name + ' at ' + d.base.toArray() + ' stopped at ' + relative.toArray()
  );
}

test('Esker Point and The Fisherman have distinct, navigable entrances on opposite sides of the road', (t) => {
  const s = explore(t);
  const { esker, fisherman } = s.places;
  const visits = [
    [esker, 'Palmer Cove'],
    [fisherman, 'Marina Lane'],
  ];
  for (const [p, name] of visits) {
    const drive = s.net.route(s.own.spawnPosition, p);
    assert.ok(drive.length > 4);
    assert.ok(s.isLand(p));
    assert.equal(s.net.nearest(p).edge.name, name);
    assert.ok(drive.some((q) => s.net.nearest(q).edge.name === 'Groton Long Point Road'));
  }
  const entrances = s.doors.filter((d) => distance(d.base, fisherman) < 36);
  assert.equal(entrances.length, 3);
  const [main, terrace, lot] = entrances;
  throughDoor(s, lot);
  throughDoor(s, main);
  throughDoor(s, terrace);
  assert.ok(s.grounded);
});

test('a player can walk across the park to the sand and pick up and throw a volleyball', (t) => {
  const s = explore(t);
  const a = -2.098,
    pt = local(v(750, 1.37, -551.6), a);
  const start = pt(0, 1.035, 6.2);
  s.walkTo(start, a);
  s.run(748, { z: 1 });
  const arrive = s.position();
  assert.ok(distance(arrive, pt(0, 0, -23.5)) < 2.3, arrive.toArray().join(','));
  assert.equal(s.groundAt(arrive), 'dirt');
  const balls = s.objects.filter((o) => o.kind === 'volleyball');
  assert.equal(balls.length, 2);
  const b = balls[1];
  assert.ok(Math.abs(b.body.mass() - 0.27) < 0.001);
  const p = local(b.home, b.yaw)(0, 0.98, 1.06);
  s.walkTo(p, b.yaw, 0.83);
  assert.equal(s.focus?.kind, 'volleyball');
  assert.equal(s.labels().secondary, 'Kick');
  s.step({ use: true });
  assert.ok(s.held === b);
  s.pitch = 0;
  s.run(47);
  s.step({ action: true });
  s.run(109);
  assert.ok(!s.held);
  assert.ok(distance(b.home, b.body.translation()) > 5);
});

test('the crank pins stay attached to both ends of each drawbridge rod through the lift', () => {
  for (let i = 0; i <= 180; i++) {
    const a = (i * 1.169) / 180;
    const { x, y, link, px, py, slope } = crankPose(a);
    assert.ok(Math.abs(Math.hypot(px - x, py - y) - 1.679) < 1e-8);
    const dx = 6.43 * Math.cos(a) - 0.91 * Math.sin(a);
    const dy = 6.43 * Math.sin(a) + 0.91 * Math.cos(a);
    assert.ok(Math.abs(px + link * Math.cos(slope) - dx) < 1e-8);
    assert.ok(Math.abs(py + link * Math.sin(slope) - dy) < 1e-8);
  }
});

test('Mystic drawbridge waits for traffic, lifts clear of the river, lowers and reopens', (t) => {
  const s = explore(t),
    b = s.bridge,
    pt = local(b.p, b.yaw);
  const here = pt(-14.26, 1.2, -5.93);
  s.walkTo(here, b.yaw);
  assert.equal(s.focus?.type, 'bridge');
  assert.equal(s.labels().use, 'Raise');
  const gap = pt(25, 0.3, 1);
  const surface = () => s.world.castRay(new R.Ray(gap, v(0, -1, 0)), 2, false);
  assert.equal(surface()?.collider.handle, b.deck.handle);
  resetCar(s.own, pt(23, 0.69, 2), b.yaw - Math.PI / 2);
  s.step({ use: true });
  assert.equal(b.status, 'down');
  assert.match(s.message?.text || '', /Clear the bridge/);
  resetCar(s.own, pt(-20, 0.685, 3.34), b.yaw - Math.PI / 2);
  s.step({ use: true });
  s.run(308);
  assert.equal(b.gate, 1);
  assert.equal(b.angle, 0);
  s.run(878);
  assert.equal(b.status, 'open');
  assert.equal(s.labels().use, 'Lower');
  assert.ok(b.angle > 1.1);
  assert.equal(s.isLand(gap), false);
  assert.equal(surface(), null);
  s.step({ use: true });
  s.run(872);
  assert.equal(b.angle, 0);
  assert.ok(b.gate > 0.96);
  assert.equal(surface()?.collider.handle, b.deck.handle);
  s.run(259);
  assert.equal(b.gate, 0);
  assert.equal(b.status, 'down');
  assert.equal(s.isLand(gap), true);
});

test('four wheels stay in contact while crossing the lowered drawbridge in either direction', (t) => {
  const s = explore(t),
    b = s.bridge,
    pt = local(b.p, b.yaw);
  const car = s.own;
  seatPlayer(s, car);
  for (const k of [1, -1]) {
    const yaw = b.yaw - (k * Math.PI) / 2;
    resetCar(car, pt(k > 0 ? -15 : 64, 0.67, k * 1.72), yaw);
    s.streamDistrict(s.position(), true);
    s.run(53, { hand: true });
    s.yaw = yaw;
    const start = s.position();
    for (let i = 0; i < 916 && distance(start, s.position()) < 81; i++) {
      s.step({ throttle: 1 });
      assert.equal(car.contact, 4, 'Wheels lost contact at ' + s.position().toArray());
    }
    assert.ok(distance(start, s.position()) > 80);
    assert.equal(car.health, 100);
  }
});

test('from West Main Street, walk into the ice cream shop, take a scoop, eat it and get a refill', (t) => {
  const s = explore(t);
  const d = s.iceCreamDoor;
  assert.ok(distance(s.places.icecream, d.base) < 3);
  throughDoor(s, d);
  const cone = s.cones[1];
  s.walkTo(local(cone.home, d.yaw)(0, 0.019, 1.031), d.yaw, 0.365);
  assert.equal(s.focus?.kind, 'icecream');
  s.step({ use: true });
  assert.ok(s.held === cone);
  s.run(33);
  assert.equal(s.labels().use, 'Eat');
  s.step({ use: true });
  assert.equal(s.held, null);
  assert.ok(cone.removed && !cone.body.isEnabled());
  assert.ok(cone.refill > s.time);
  s.time = cone.refill + 0.1;
  s.run(54);
  assert.ok(!cone.removed && cone.body.isEnabled());
  assert.ok(distance(cone.body.translation(), cone.home) < 0.05);
});

test('the GLP Casino fronts Beach Road with a clear porch, a waterfront terrace and movable bikes', (t) => {
  const s = explore(t, true),
    { p, yaw, pt } = s.casino;
  const marker = s.places.casino;
  assert.equal(marker.label, 'Groton Long Point Casino');
  assert.equal(s.net.nearest(marker).edge.name, 'Beach Road');
  assert.ok(distance(pt(0.15, 0, 4.431), marker) < 0.05);
  assert.equal(s.crossings.filter((c) => c.blue && distance(c, p) < 31).length, 2);
  for (const [x, z, n] of [
    [0.15, 11, 398],
    [-18.7, 5, 345],
  ]) {
    s.walkTo(pt(x, 1.06, z), yaw);
    s.run(n, { z: 1 });
    const q = vec(s.position()).sub(p).applyAxisAngle(up, -yaw);
    assert.ok(
      q.y > 1.84 && q.y < 2.01 && q.z < -1.7 && Math.abs(q.x - x) < 0.2,
      'stuck at ' + q.toArray()
    );
  }
  const bikes = s.objects.filter((o) => o.kind === 'bicycle' && distance(o.home, p) < 11);
  assert.equal(bikes.length, 10);
  for (const bike of bikes) {
    assert.ok(Math.abs(bike.body.mass() - 14.2) < 0.01);
    assert.ok(distance(bike.body.translation(), bike.home) < 0.05);
  }
  s.walkTo(pt(3.689, 1.15, 6.34), yaw, 0.61);
  const bicycle = s.focus;
  assert.equal(bicycle?.kind, 'bicycle');
  assert.equal(s.labels().use, 'Lift');
  s.step({ use: true });
  s.run(115, { z: -1 });
  assert.ok(s.held === bicycle);
  s.step({ use: true });
  s.run(67);
  assert.equal(s.held, null);
  assert.ok(distance(bicycle.body.translation(), bicycle.home) > 1.7);
});

test('the four Mystic gangways join the river walks to the floating docks in both directions', (t) => {
  const s = explore(t);
  assert.equal(s.gangways.length, 4);
  for (const { p, yaw, len, reach } of s.gangways) {
    const pt = local(p, yaw),
      start = pt(0, 1.03, 2.302);
    s.walkTo(start, yaw);
    s.run(Math.ceil((len + reach + 1.5) * 26), { z: 1 });
    const tip = s.position();
    assert.ok(
      distance(pt(0, 0, -reach - len), tip) < 1.61,
      'stopped on the way out at ' + tip.toArray()
    );
    assert.ok(tip.y > 0.87 && tip.y < 1.08 && s.grounded);
    s.run(14);
    s.yaw = s.facing = yaw + Math.PI;
    s.run(Math.ceil((len + reach + 2.5) * 26), { z: 1 });
    assert.ok(distance(start, s.position()) < 1.18, 'stopped on return at ' + s.position().toArray());
    assert.ok(s.grounded);
  }
});

test('parked cars and movable landmark furniture start clear of buildings and each other', (t) => {
  const s = explore(t, true);
  for (const [x, z] of s.treeCrowns) {
    const q = s.net.nearest(v(x, 0, z), true);
    assert.ok(q.dist >= q.edge.width / 2 + 1.12, 'Tree too close to ' + q.edge.name + ' at ' + [x, z]);
  }
  for (const [x, z, yaw, n, pitch] of s.lotMarks) {
    const at = local(v(x, 0, z), yaw);
    for (let i = 0; i < n; i++) {
      const p = at(i * pitch, 0, 0);
      assert.equal(s.groundAt(p), 'road', 'Unpaved parking stall at ' + [p.x, p.z]);
    }
  }
  const near = [
    v(-80, 0.91, 455),
    v(735, 2, -558),
    v(3100, 2, -4121),
    v(3111, 2, -4288),
    v(3359, 2, -4313),
    v(3461, 2, -4275),
  ];
  const objects = [...s.objects, ...s.cars.filter((c) => c.role === 'parked')];
  for (const [i, p] of near.entries()) {
    s.player.setTranslation(p, true);
    s.streamDistrict(p, true);
    s.step();
    for (const o of objects) {
      if (!o.body.isValid()) continue;
      const pos = o.body.translation();
      if (distance(pos, p) > [44, 75, 135, 135, 135, 135][i]) continue;
      for (let j = 0; j < o.body.numColliders(); j++) {
        const c = o.body.collider(j);
        const overlaps = [];
        s.world.intersectionsWithShape(c.translation(), c.rotation(), c.shape, (other) => {
          const parent = other.parent();
          // The wheelie bin's casters are mounted to their parent.
          if (parent?.handle === o.body.handle || parent?.userData?.kind === 'caster') return true;
          const contact = c.contactCollider(other, 0.001);
          if (contact && contact.distance < -0.024) overlaps.push(contact.distance);
          return true;
        });
        assert.equal(
          overlaps.length,
          0,
          (o.kind || o.role) + ' at ' + [pos.x, pos.z] + ' has overlaps ' + overlaps
        );
      }
    }
  }
});

test('leaving and revisiting town preserves parked cars and a dropped object', (t) => {
  const s = explore(t, true);
  const car = s.cars.filter((c) => c.role === 'parked' && c.spawnPosition.z < -3800);
  assert.ok(car.length > 28);
  const heights = () =>
    car.map((c) => {
      const p = c.body.translation(),
        h = p.y - elevation(p.x, p.z);
      assert.ok(h > 0.53 && h < 0.75, 'unsupported car at ' + [p.x, p.z, h]);
      assert.ok(
        distance(p, c.spawnPosition) < 0.22,
        'car moved from ' + [c.spawnPosition.x, c.spawnPosition.z] + ' to ' + [p.x, p.z]
      );
      return h;
    });
  const p = site(3120, 1, -4143);
  s.walkTo(p);
  const ball = s.prop('ball', site(p.x + 3, 0.168, p.z), 0);
  ball.body.wakeUp();
  s.run(218);
  const start = vec(ball.body.translation());
  assert.ok(ball.moved);
  for (const [x, z] of [
    [2980, -3819],
    [3114, -4166],
    [3302, -4299],
    [3501, -4288],
    [800, -583],
    [3130, -4214],
  ]) {
    s.walkTo(site(x, 0.99, z));
    s.run(93);
    heights();
    assert.ok(distance(ball.body.translation(), start) < 0.19);
    assert.ok(Math.abs(ball.body.translation().y - start.y) < 0.1);
  }
});

test('distant traffic leaves no invisible obstacle, then joins the street on four tires', (t) => {
  const s = explore(t, true);
  const car = s.drivers.find((c) => s.net.nearest(c.spawnPosition).edge.name === 'South Elm Street');
  assert.ok(car);
  const origin = car.spawnPosition.clone(),
    driver = car.traffic;
  s.run(15);
  assert.ok(car.inactive && !car.body.isEnabled());
  const old = driver.i;
  const atOrigin = () =>
    s.world.intersectionWithShape(
      origin,
      roadRotation(origin, car.yaw0),
      new R.Ball(0.18),
      undefined,
      undefined,
      undefined,
      undefined,
      (col) => col.parent()?.handle === car.body.handle
    );
  assert.ok(!atOrigin());
  s.run(270);
  assert.ok(old !== driver.i);
  const pos = driver.route[driver.i];
  s.walkTo(site(pos.x + 16, 1, pos.z + 27));
  assert.ok(!car.inactive && car.body.isEnabled());
  assert.ok(car.speed > 4 && car.contact === 4);
  assert.ok(distance(car.body.translation(), pos) < 6);
  assert.ok(!atOrigin());
  s.walkTo(s.spawn);
  assert.ok(car.inactive);
});

test('Mystic sidewalk routes keep the whole pedestrian capsule clear of the shop fronts', (t) => {
  const s = explore(t, true),
    shape = new R.Capsule(0.555, 0.32);
  assert.ok(s.promenades.length >= 10);
  for (const path of s.promenades) {
    s.streamDistrict(path[0], true);
    s.step();
    for (let i = 1; i <= path.length / 2; i++) {
      for (const f of [0, 0.333, 0.667, 1]) {
        const a = path[i - 1].clone().lerp(path[i], f);
        const p = site(a.x, 1.05, a.z);
        const obstacle = s.world.intersectionWithShape(
          p,
          roadRotation(p, 0),
          shape,
          undefined,
          undefined,
          undefined,
          undefined,
          (c) => c.parent()?.userData?.type !== 'neighbor'
        );
        assert.ok(!obstacle, 'Sidewalk blocked at ' + p.toArray());
      }
    }
  }
});

test('directions and visits share each landmark but leave clear space for the driver and coupe', (t) => {
  const s = explore(t, true);
  const saved = s.state();
  for (const [id] of stops) {
    placeRoute(s, id);
    assert.equal(s.pin.label, s.places[id].label);
    assert.equal(s.job, 'roam');
    assert.ok(s.net.route(s.position(), s.pin).length > 1);
    const { player, car } = visitPoses(s, id);
    assert.ok(visit(s, id), id + ' ' + s.message?.text);
    assert.ok(!s.tour && !s.pin && !s.riding);
    s.run(173);
    assert.ok(s.grounded, id);
    assert.ok(distance(s.position(), player) < 0.086, id);
    assert.ok(distance(car, s.own.body.translation()) < 0.132, id);
    assert.ok(s.net.nearest(car).dist >= 3.39, 'car blocks lane at ' + id);
    assert.equal(s.groundAt(car), 'road');
    assert.equal(s.own.contact, 4);
    assert.equal(s.own.health, 100);
    assert.deepEqual(s.state(), saved);
  }
  assert.ok(s.beginTour('mystic'));
  s.run(160);
  assert.ok(visit(s, 'casino'));
  assert.equal(s.tour, null);
  assert.ok(!s.riding);
  s.run(78);
  assert.equal(s.own.health, 100);
  assert.ok(s.grounded);
});

test('no visit while carrying things or pursued, and occupied parking stays undisturbed', (t) => {
  const s = explore(t);
  s.heat = 1;
  assert.equal(visit(s, 'casino'), false);
  s.heat = 0;
  s.held = s.parcel;
  assert.equal(visit(s, 'casino'), false);
  s.held = null;
  const { car, angle } = visitPoses(s, 'casino');
  const other = s.car(car, angle, 0x994421);
  other.body.sleep();
  s.run(1);
  assert.equal(visit(s, 'casino'), false);
  assert.ok(s.message.text.includes('occupied'));
  assert.equal(visit(s, 'missing'), false);
  assert.equal(s.job, 'parcel');
  assert.ok(distance(s.position(), s.spawn) < 0.11);
});

test('the Casino slips and the boats by the Oyster House float clear and respond to weight', (t) => {
  const s = explore(t);
  for (const [p, n] of [
    [site(-101, 1, 448), 3],
    [site(3412, 1.26, -4304), 2],
  ]) {
    const boats = s.skiffs.filter((o) => distance(o.home, p) < 52);
    assert.equal(boats.length, n);
    s.walkTo(p);
    for (const { body, home } of boats) {
      assert.ok(!s.isLand(home));
      assert.ok(Math.abs(body.translation().y - home.y) < 0.058);
      for (let i = 0; i < body.numColliders(); i++) {
        const c = body.collider(i);
        s.world.contactPairsWith(c, (other) => {
          if (other.parent()?.handle !== body.handle) assert.ok(!c.contactCollider(other, 0.003));
        });
      }
      body.applyImpulseAtPoint(
        v(0, -body.mass() * 0.83, 0),
        vec(body.translation()).add(v(0.61, 0.2, 1)),
        true
      );
    }
    s.run(9);
    for (const { body, home } of boats) assert.ok(body.translation().y < home.y - 0.017);
    s.run(332);
    for (const { body, home } of boats) {
      assert.ok(Math.abs(body.translation().y - home.y) < 0.042);
      assert.ok(distance(body.translation(), home) < 0.514);
    }
  }
});

test('traffic on both banks waits for the lift and resumes crossing without damage', (t) => {
  const s = explore(t, true),
    b = s.bridge;
  const pt = local(b.p, b.yaw);
  s.walkTo(pt(-14.26, 1.2, -5.93), b.yaw);
  s.run(60);
  s.step({ use: true });
  assert.equal(b.status, 'warning');
  const stopped = new Map();
  const station = (c) => vec(c.body.translation()).sub(b.p).applyQuaternion(rotate(-b.yaw));
  for (let i = 0; i < 35 * 6; i++) {
    s.run(15);
    if (b.status === 'warning') continue;
    for (const c of s.drivers) {
      if (c.inactive || distance(c.body.translation(), b.p) > 79) continue;
      assert.ok(!b.onDeck(c.body.translation()), 'driver on raised deck');
      const { x, z } = station(c);
      if (Math.abs(z) > 2.8 || Math.abs(c.speed) > 0.18) continue;
      const side = x < 0 ? -1 : 1;
      const gap = b.signalDistance(c.body.translation(), pt(-side, 0, 0).sub(b.p));
      if (gap < 6) {
        assert.ok(gap > 3.7, 'front bumper too close to gate');
        stopped.set(side, c);
      }
    }
  }
  assert.equal(stopped.size, 2);
  s.run(14 * 90);
  assert.equal(b.status, 'down');
  for (const [side, c] of stopped) {
    assert.ok(side < 0 ? station(c).x > 61 : station(c).x < -12);
    assert.ok(c.speed > 5);
    assert.equal(c.health, 100);
  }
});

test('manual steering on the Mystic run preserves momentum and leaves directions to the ice cream shop', (t) => {
  const s = explore(t, true);
  assert.ok(s.beginTour('mystic'));
  const { route, finish, destination } = s.tour;
  assert.ok(finish * 1.39 > 5750 && finish * 1.39 < 6110);
  assert.ok(distance(s.own.spawnPosition, route[0]) < 1.04);
  assert.equal(destination.label, 'Mystic Drawbridge Ice Cream');
  assert.ok(!s.pin && s.riding === s.own);
  s.run(380);
  const from = s.position(),
    speed = s.riding.speed;
  assert.ok(speed > 2);
  s.step({ steer: -0.285, touchDrive: true });
  assert.ok(!s.tour && s.riding === s.own);
  assert.equal(s.pin.label, destination.label);
  assert.ok(distance(from, s.position()) < 0.18);
  assert.ok(Math.abs(speed - s.own.speed) < 0.23);
  assert.ok(s.net.route(s.position(), s.pin).length > 25);
});

test('visitors at the Casino can cross Beach Road and walk straight onto the porch', (t) => {
  const s = explore(t);
  assert.equal(visit(s, 'casino'), true);
  const { p, yaw } = s.casino;
  const offset = () => vec(s.position()).sub(p).applyAxisAngle(up, -yaw);
  const sign = s.objects.find((o) => o.kind === 'crossing' && distance(o.home, p) < 25);
  assert.ok(sign);
  assert.ok(offset().z > 20);
  s.run(723, { z: 1 });
  const end = offset();
  assert.ok(end.y > 1.8 && end.z < -1.7 && Math.abs(end.x) < 0.25, 'Blocked at ' + end.toArray());
  assert.ok(distance(sign.body.translation(), sign.home) < 0.06, 'Walk knocked over the center sign');
});

test('on Water Street the fountain stops a walker and leaves room to walk around it', (t) => {
  const s = explore(t);
  const x = 3169.377,
    z = -4279.447;
  s.walkTo(site(x - 3.11, 1.06, z), -Math.PI / 2);
  s.run(125, { z: 1 });
  assert.ok(
    s.position().x < x - 1.21 && s.position().x > x - 1.66,
    'Stopped at ' + s.position().toArray()
  );
  s.walkTo(site(x - 3.11, 1.06, z - 2), -Math.PI / 2);
  s.run(154, { z: 1 });
  assert.ok(s.position().x > x + 2.04, 'Could not pass on the sidewalk at ' + s.position().toArray());
});
