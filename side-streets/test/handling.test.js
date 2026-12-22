import { test } from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { SceneData } from '../src/scene.js';
import { carBasis, carYaw, drive, setLoad, resetCar } from '../src/vehicle.js';
import { v, stepTime as dt } from '../src/math.js';

await R.init();
function track(t, material = 'road') {
  const sim = new SceneData();
  t.after(() => sim.dispose());
  sim.fix(v(0, -0.5, 0), [1500, 1, 1500], 0, material);
  const car = sim.car(v(0, 0.92, 0), 0, 0x119978);
  const body = car.body;
  function run(ticks, input = {}) {
    for (let i = 0; i < ticks; i++) {
      drive(sim, car, input, dt);
      sim.world.step(sim.queue);
      sim.queue.drainContactForceEvents(() => {});
    }
  }
  run(140);
  return { sim, car, body, run };
}
const near = (actual, expected, tolerance) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' outside tolerance of ' + expected);
test('a 1470 kg coupe settles on four loaded springs without a chassis collision', (t) => {
  const { car, body } = track(t);
  near(body.mass(), 1470, 0.1);
  near(body.translation().y, 0.63, 0.03);
  assert.equal(car.contact, 4);
  for (const wheel of car.wheels) {
    near(wheel.travel, 0.44, 0.02);
    near(wheel.point.y, 0, 0.001);
  }
});
test('passenger and trunk cargo increase mass and compress the rear springs', (t) => {
  const { car, body, run } = track(t);
  const rear = car.wheels[2].travel;
  car.cargo = { mass: 22 };
  setLoad(car, true);
  run(240);
  near(body.mass(), 1570, 0.01);
  assert.ok(car.wheels[2].travel < rear - 0.005);
  car.cargo = null;
  setLoad(car, false);
  run(240);
  near(body.mass(), 1470, 0.1);
});
test('a straight launch stays straight and grass has less grip', (t) => {
  const road = track(t),
    grass = track(t, 'grass');
  for (let a of [road, grass]) a.run(280, { throttle: 1 });
  near(road.body.translation().x, 0, 0.05);
  assert.ok(road.car.speed > 17 && road.car.speed < 23);
  assert.ok(grass.car.speed < road.car.speed * 0.79);
  assert.ok(road.car.wheels[0].travel > road.car.wheels[2].travel);
});
test('brakes transfer weight forward and stop the car before reverse engages', (t) => {
  const { car, body, run } = track(t);
  run(280, { throttle: 1 });
  const pos = body.translation().z;
  run(70, { brake: 1 });
  assert.ok(car.wheels[0].travel < car.wheels[2].travel);
  let n = 70;
  while (car.speed > 0.55 && n < 300) {
    run(1, { brake: 1 });
    n++;
  }
  let d = pos - body.translation().z;
  assert.ok(n < 300 && d > 16 && d < 30);
  run(170, { brake: 1 });
  assert.ok(car.speed < -3);
});
test('inside tire has the tighter angle, rear lock causes sliding', (t) => {
  const grip = track(t),
    slide = track(t);
  for (let a of [grip, slide]) {
    a.run(265, { throttle: 1 });
    a.run(80, { steer: 1, hand: a === slide });
    const [l, r] = a.car.wheels;
    assert.ok(Math.abs(r.steer) > Math.abs(l.steer));
    assert.ok(carYaw(a.car) < 0);
  }
  const lateral = (a) => Math.abs(carBasis(a.car).r.dot(a.body.linvel()));
  assert.ok(lateral(slide) > lateral(grip) * 1.65);
  assert.ok(Math.abs(slide.car.wheels[2].omega) < 0.25);
});
test('airborne wheels extend and cannot accelerate the chassis', (t) => {
  const { car, body, run } = track(t);
  resetCar(car, v(0, 9, 0), 0);
  run(38, { throttle: 1, steer: 1 });
  assert.equal(car.contact, 0);
  near(body.linvel().x, 0, 0.01);
  near(body.linvel().z, 0, 0.01);
  near(body.linvel().y, -9.81 * 38 * dt, 0.09);
  assert.ok(car.wheels.every((w) => w.travel > 0.589));
  run(250);
  near(body.translation().y, 0.63, 0.06);
});
test('a loose crate absorbs momentum on impact and the car slows', (t) => {
  const { sim, body, run } = track(t);
  const crate = sim.prop('crate', v(0, 0, -4.2));
  body.setLinvel(v(0, 0, -10), true);
  run(21);
  assert.ok(crate.body.linvel().z < -2);
  assert.ok(body.linvel().z > -9.92 && body.linvel().z < -7);
  const momentum = body.mass() * body.linvel().z + crate.body.mass() * crate.body.linvel().z;
  near(momentum, -14700, 420);
});
test('a .62 kg ball rebounds much higher than a 4 kg parcel', (t) => {
  const { sim, run } = track(t);
  const ball = sim.prop('ball', v(-3, 2, 0)),
    parcel = sim.prop('parcel', v(3, 2, 0));
  ball.body.wakeUp();
  parcel.body.wakeUp();
  run(60);
  let maxBall = 0,
    maxParcel = 0;
  for (let i = 0; i < 65; i++) {
    run(1);
    maxBall = Math.max(maxBall, ball.body.translation().y);
    maxParcel = Math.max(maxParcel, parcel.body.translation().y);
  }
  assert.ok(maxBall > 1 && maxBall < 1.67);
  assert.ok(maxParcel < 0.45);
});
