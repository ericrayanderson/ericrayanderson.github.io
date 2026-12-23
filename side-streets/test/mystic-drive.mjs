// Continuous trip from the driveway to the shop with ambient traffic.
// Use the same fixed steps and inputs as the playable, hands-free drive.
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { Game } from '../src/game.js';
import { distance, stepTime } from '../src/math.js';
import { elevation } from '../src/elevation.js';

await R.init();
const sim = new Game({}, true);
try {
  assert.ok(sim.beginTour('mystic'));
  const t = sim.tour,
    car = sim.riding;
  let previous = sim.position(),
    meters = 0,
    peak = 0,
    maxError = 0;
  let lowest = 4,
    maxSlip = 0,
    close = new Set();
  const visited = new Set();
  const parked = sim.cars.filter((o) => o.role === 'parked' && o.spawnPosition.z < -3800);
  while (sim.tour && sim.time < 640) {
    sim.step();
    const p = sim.position();
    meters += distance(p, previous);
    previous = p;
    peak = Math.max(peak, sim.region.active.size);
    maxSlip = Math.max(maxSlip, car.skid);
    assert.equal(car.health, 100, 'collision at ' + JSON.stringify(p));
    assert.ok(car === sim.riding && (!sim.tour || t === sim.tour));
    if (sim.time > 0.45) lowest = Math.min(lowest, car.contact);
    maxError = Math.max(maxError, distance(p, t.route[t.i]));
    if (sim.ticks % 30 === 0) {
      const name = sim.net.nearest(p, true).edge.name;
      if (!visited.has(name)) console.log(Math.round(sim.time) + 's', Math.round(meters) + 'm', name);
      visited.add(name);
      for (const vehicle of sim.drivers)
        if (!vehicle.inactive && distance(p, vehicle.body.translation()) < 20) close.add(vehicle);
      for (const vehicle of parked) {
        const q = vehicle.body.translation();
        assert.ok(q.y > elevation(q.x, q.z) + 0.45, 'unsupported car at ' + [q.x, q.z]);
      }
    }
  }
  console.log({ seconds: sim.time, meters, lowest, maxError, maxSlip, peak, traffic: close.size });
  assert.ok(t.arrived, 'did not reach the store ' + sim.message?.text);
  assert.equal(lowest, 4);
  assert.ok(meters > 5750 && meters < 6090);
  assert.ok(close.size > 4);
  assert.ok(peak < 22);
  assert.ok(maxError < 3.38);
  for (const name of [
    'Mumford Cove Road',
    'Groton Long Point Road',
    'South Elm Street',
    'Elm Street',
    'Noank Road',
    'Water Street',
    'West Main Street',
  ])
    assert.ok(visited.has(name), 'missing ' + name);
  assert.ok(Math.abs(car.speed) < 0.26);
  assert.ok(distance(previous, sim.places.icecream) < 22);
  // On arrival the automated drive releases the steering and handbrake.
  for (let i = 0; i < 4 / stepTime; i++) sim.step();
  assert.ok(distance(sim.position(), previous) < 0.68, 'rolled away from destination');
  assert.equal(car.contact, 4);
  assert.equal(car.health, 100);
  console.log('Stopped at Mystic Drawbridge Ice Cream');
} finally {
  sim.dispose();
}
