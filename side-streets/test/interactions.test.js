import { test } from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { Game } from '../src/game.js';
import { v, vec, rotate, up, distance, wrap, heading } from '../src/math.js';
import { carYaw, resetCar } from '../src/vehicle.js';
import { enter, exit, take, release, findFocus } from '../src/player.js';
import { openBin, toggleDoor } from '../src/objects.js';

await R.init();
function start(t, ambient = false) {
  const s = new Game({}, ambient, 'briar');
  t.after(() => s.dispose());
  s.run = (n, input = {}) => {
    for (let i = 0; i < n; i++) s.step(input);
  };
  s.place = (p, yaw = 0) => {
    s.player.setTranslation(p, true);
    s.player.setLinvel(v(), true);
    s.facing = s.yaw = yaw;
    s.run(20);
    findFocus(s);
  };
  s.run(55);
  return s;
}
const q = (x) => Math.abs(x);
test('from the spawn, use the same interaction key to lift, load, drive and deliver', (t) => {
  const s = start(t, true);
  assert.ok(s.focus === s.parcel);
  s.step({ use: true });
  s.run(80);
  assert.ok(s.held === s.parcel);
  s.run(117, { z: 1 });
  assert.equal(s.labels().use, 'Load car');
  s.step({ use: true });
  s.run(10);
  assert.equal(s.labels().use, 'Drive');
  assert.ok(s.own.cargo === s.parcel && !s.parcel.body.isEnabled());
  s.step({ use: true });
  s.run(40);
  const c = s.riding;
  assert.ok(c === s.own);
  assert.equal(c.body.mass(), 1552);
  const hit = s.world.castShape(
    s.position().addScaledVector(up, 0.6),
    rotate(0),
    v(0, 0.19, -0.98),
    new R.Ball(0.15),
    0.02,
    7,
    true,
    undefined,
    undefined,
    undefined,
    c.body
  );
  assert.ok(hit && hit.time_of_impact > 5, 'the stowed parcel cannot obstruct the chase camera');
  for (let tick = 0; tick < 650 && !s.completed.parcel; tick++) {
    const delta = s.goal.point.clone().sub(s.position());
    delta.y = 0;
    const d = delta.length();
    const brake = c.speed > 0 && d < c.speed ** 2 / 16 + 1;
    const steer = wrap(carYaw(c) - heading(delta)) * 2.2;
    s.step({
      throttle: brake ? 0 : Math.min(1, Math.max(0, (d * 1.4 - c.speed) * 0.76)),
      brake: Number(brake),
      steer,
    });
  }
  assert.equal(s.completed.parcel, 1);
  assert.equal(s.cash, 370);
  assert.equal(c.body.mass(), 1548);
  assert.ok(!c.cargo && s.parcel.body.isEnabled());
  assert.equal(s.job, 'roam');
});
test('a swinging door opens, the player walks inside, then opens a fridge and takes a can', (t) => {
  const s = start(t);
  const p = s.homeDoor.home;
  s.place(v(p.x, 0.99, p.z + 1.6));
  assert.ok(s.focus === s.homeDoor);
  s.step({ use: true });
  s.run(170);
  assert.ok(q(s.homeDoor.body.rotation().y) > 0.68);
  s.run(122, { z: 1 });
  assert.ok(s.position().z < p.z - 1);
  toggleDoor(s, s.homeDoor);
  s.run(180);
  assert.ok(q(s.homeDoor.body.rotation().y) < 0.05);
  const f = s.fridge.home;
  s.place(v(f.x + 0.2, 0.99, f.z + 1.66));
  s.step({ use: true });
  s.run(150);
  s.run(32, { z: 1 });
  s.run(20);
  assert.equal(s.focus?.kind, 'soda');
  s.step({ use: true });
  s.run(100, { z: -1 });
  assert.equal(s.held?.kind, 'soda');
  assert.ok(s.held.body.translation().z > f.z + 0.7);
});
test('the garage reverses when blocked, then closes when clear', (t) => {
  const s = start(t),
    shutter = s.homeGarage;
  toggleDoor(s, shutter);
  s.run(170);
  assert.equal(shutter.fraction, 1);
  s.place(vec(shutter.home).setY(1));
  toggleDoor(s, shutter);
  s.run(175);
  assert.ok(shutter.open && shutter.fraction === 1);
  assert.ok(s.position().y > 0.91);
  s.place(
    vec(shutter.home)
      .setY(1)
      .add(v(0, 0, -3))
  );
  toggleDoor(s, shutter);
  s.run(186);
  assert.ok(!shutter.open && shutter.fraction === 0);
});
test('a hinged, hollow wheelie bin can trap a basketball', (t) => {
  const s = start(t),
    bin = s.objects.find((o) => o.lid && distance(o.home, s.position()) < 9);
  openBin(s, bin);
  s.run(154);
  assert.ok(q(bin.lid.body.rotation().x) > 0.72);
  const ball = s.balls[0];
  ball.body.setTranslation(vec(bin.body.translation()).add(v(0, 1.1, 0)), true);
  s.run(279);
  openBin(s, bin);
  s.run(270);
  let local = vec(ball.body.translation()).sub(bin.body.translation());
  assert.ok(q(local.x) < 0.25 && q(local.z) < 0.26 && local.y < -0.21);
  assert.ok(q(bin.lid.body.rotation().x) < 0.1);
});
test('a light object travels faster than a heavy one and a sofa is too heavy to lift', (t) => {
  const s = start(t);
  s.place(v(0, 0.95, 0));
  let speeds = [];
  for (let kind of ['ball', 'crate']) {
    const o = s.prop(kind, v(0, 0.45, -1));
    assert.ok(take(s, o));
    s.run(85);
    release(s, true);
    speeds.push(o.body.linvel().z);
    s.run(75);
  }
  assert.ok(speeds[0] < -10 && speeds[1] > -6 && speeds[1] < -2);
  assert.equal(
    take(
      s,
      s.objects.find((o) => o.kind === 'sofa')
    ),
    false
  );
});
test('a carried object cannot pass through a solid wall', (t) => {
  const s = start(t);
  s.place(v(0, 0.92, 0));
  const crate = s.prop('crate', v(0, 0, -0.93));
  s.fix(v(0, 1.68, -2.86), [10, 3.36, 0.3]);
  take(s, crate);
  s.run(54);
  s.run(190, { z: 1, run: true });
  assert.ok(crate.body.translation().z > -2.29);
  assert.ok(s.position().z > -2.48);
});
test('the player cannot exit while moving or into a wall', (t) => {
  const s = start(t);
  enter(s, s.own);
  s.run(90, { throttle: 1 });
  assert.equal(exit(s), false);
  resetCar(s.own, v(0, 0.63, 0), 0);
  s.fix(v(-1.55, 1, 0), [0.22, 2, 5]);
  s.run(24);
  assert.ok(exit(s));
  assert.ok(s.position().x > 1.2);
  assert.equal(s.own.body.mass(), 1470);
});
test('a car releases a fence panel, breaks glass and dislodges a hydrant', (t) => {
  for (let [kind, speed] of [
    ['fence', 8],
    ['glass', 9],
    ['hydrant', 14],
  ]) {
    const s = start(t);
    const c = s.own;
    const obj = s.prop(kind, v(0, 0, -6), 0);
    enter(s, c);
    resetCar(c, v(0, 0.63, 0), 0);
    c.body.setLinvel(v(0, 0, -speed), true);
    s.run(90);
    assert.ok(!obj.attached && s.heat > 0, kind);
    if (kind === 'glass') assert.ok(obj.removed);
    else assert.ok(obj.body.isDynamic() && distance(obj.home, obj.body.translation()) > 0.25, kind);
  }
});
test('three physically simulated shots score through the rim', (t) => {
  const s = start(t);
  s.select('hoops');
  const hoop = s.hoops[0];
  const ball = s.balls[0];
  for (const d of [3, 5, 7]) {
    s.place(v(hoop.x, 0.95, hoop.z + d));
    ball.body.setTranslation(s.position().add(v(0, 0, -0.84)), true);
    ball.body.setLinvel(v(), true);
    take(s, ball);
    s.run(88);
    release(s, true);
    s.run(199);
  }
  assert.equal(s.completed.hoops, 1);
});
test('a stopped stolen car can be caught and the patrol clears', (t) => {
  const s = start(t);
  s.select('repo');
  enter(s, s.repo);
  assert.equal(s.heat, 2);
  for (let i = 0; i < 1600 && s.heat; i++) s.step();
  assert.ok(!s.riding);
  assert.equal(s.heat, 0);
  assert.equal(s.cash, 100);
});
test('street traffic stops before hitting a crate on the road', (t) => {
  const s = start(t, true);
  const c = s.cars.find((c) => c.traffic);
  const p = vec(c.body.translation()).setY(0);
  p.x += 21;
  const crate = s.prop('crate', p);
  s.run(405);
  assert.ok(Math.abs(c.speed) < 1 && distance(p, crate.body.translation()) < 0.12);
  assert.ok(c.body.translation().x < p.x - 2.3);
});
test('charging a throw increases speed and preserves collision response', (t) => {
  const s = start(t);
  function toss(ticks, x) {
    s.place(v(x, 0.92, 0));
    const o = s.prop('ball', v(x, 0.38, -0.9));
    take(s, o);
    s.run(107);
    s.step({ action: true, actionHeld: true });
    s.run(ticks, { actionHeld: true });
    assert.ok(s.held === o);
    s.step({});
    assert.ok(!s.held);
    return vec(o.body.linvel()).length();
  }
  const soft = toss(1, -2),
    hard = toss(111, 2);
  assert.ok(hard > soft * 1.43 && hard < 21);
});
test('sitting binds the player to a movable chair and standing restores the full capsule', (t) => {
  const s = start(t);
  const seat = s.prop('chair', v(0, 0, 0));
  s.place(v(0, 0.95, 1.35));
  s.step({ use: true });
  s.run(90);
  assert.ok(s.sitting?.o === seat);
  assert.equal(s.player.mass(), 78);
  assert.ok(s.player.collider(0).halfHeight() < 0.15);
  s.step({ use: true });
  s.run(25);
  assert.ok(!s.sitting && s.position().y > 0.8);
  assert.ok(s.player.collider(0).halfHeight() > 0.55);
});
