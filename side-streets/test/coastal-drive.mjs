// Slow end-to-end simulation. No position corrections or skipped corners.
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { Game } from '../src/game.js';
import { distance } from '../src/math.js';
import { carYaw } from '../src/vehicle.js';

const laps = Number(process.env.LAPS ?? 1);
assert.ok(Number.isSafeInteger(laps) && laps > 0, 'LAPS must be a positive integer');
await R.init();
const sim = new Game();
try {
  assert.ok(sim.beginTour());
  const trip = sim.tour,
    { route } = trip;
  const start = trip.i;
  let advanced = 0,
    totalDistance = 0,
    street = null,
    prev = sim.position();
  let worst = 0;
  console.log(route.length + ' samples, starting at ' + start);
  let completed = 0;
  while (advanced < laps * route.length && sim.time < laps * 600) {
    const last = trip.i;
    sim.step();
    const p = sim.position();
    let delta = trip.i - last;
    if (delta < -route.length / 2) delta += route.length;
    if (delta > route.length / 2) delta -= route.length;
    advanced += delta;
    totalDistance += distance(p, prev);
    prev = p;
    if (advanced >= (completed + 1) * route.length) {
      completed++;
      console.log(
        'Lap',
        completed,
        'at',
        sim.time.toFixed(1) + 's,',
        sim.world.colliders.len(),
        'colliders'
      );
    }
    const d = distance(p, route[trip.i]);
    worst = Math.max(worst, d);
    if (sim.ticks % 90 === 0 || !sim.tour) {
      const name = sim.net.streetName(p, carYaw(sim.own), street);
      if (street !== name || sim.ticks % 1800 === 0 || trip.blocked > 1) {
        console.log(
          Math.round(sim.time) + 's',
          name,
          Math.round(p.x),
          Math.round(p.z),
          trip.i,
          Math.round(sim.own.speed * 2.237) + 'mph',
          Math.round(sim.own.health) + '%',
          trip.blocked.toFixed(1) + 's stopped'
        );
        street = name;
      }
    }
    assert.ok(sim.tour, 'The car stopped near ' + p.x + ', ' + p.z);
    assert.ok(Math.abs(delta) < 8 && d < 5.25, 'The car left its lane near ' + p.x + ', ' + p.z);
  }
  assert.equal(completed, laps);
  assert.ok(totalDistance > laps * 3200);
  assert.equal(sim.own.health, 100);
  assert.equal(sim.heat, 0);
  console.log(
    'Completed ' +
      Math.round(totalDistance) +
      ' metres in ' +
      sim.time.toFixed(1) +
      's. Maximum distance to sampled lane ' +
      worst.toFixed(2) +
      ' m.'
  );
} finally {
  sim.dispose();
}
