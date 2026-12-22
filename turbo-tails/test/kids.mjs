import assert from "node:assert/strict";
import { startKidsRace, driveKidsRace } from "../src/kids.js";

// Exercise the assisted mode independently of the renderer. Each profile must
// reach the line in a single lap without a stop, crash or missed main row.
export function checkKidsTrack(world) {
  const profiles = {
    idle: () => 0,
    left: () => -1,
    right: () => 1,
    reversing: (t) => Math.sign(Math.sin(t * 30)),
    analog: (t) => Math.sin(t * 1.7),
    center: (t) => (t < 3 ? 1 : 0),
    collect: (_, ride) => Math.sign(ride.rows[ride.next]?.lanes[0] || 0),
  };
  const runs = {};
  for (const [name, control] of Object.entries(profiles)) {
    const cars = Array.from({ length: 6 }, () => ({
      g: { visible: true },
      v: 0,
      angle: 0,
      air: 0,
      boost: 0,
    }));
    const me = cars[0];
    const ride = startKidsRace(world, cars);
    const dt = 1 / 90;
    let t = 0,
      jumped = false,
      boosted = false,
      minGap = Infinity;
    for (; ride.progress < 1 && t < 55; t += dt) {
      const last = me.d;
      driveKidsRace(ride, world, cars, control(t, ride), name === "analog", dt);
      assert(me.d > last && me.v <= 25, "Forward progress and speed limit");
      assert(Math.abs(me.x) < 4, "Stay in the driving lanes");
      assert(
        me.d <= world.length + 0.3,
        "Finish at the first crossing after a lap",
      );
      const p = world.at(me.d, me.x).p;
      for (const other of cars.slice(1, 4)) {
        minGap = Math.min(minGap, p.distanceTo(world.at(other.d, other.x).p));
      }
      jumped ||= me.air > 0;
      boosted ||= me.boost > 0;
    }
    assert(minGap > 2.5, "Drivers always leave room");
    assert.equal(ride.progress, 1, "Finish without help");
    assert(me.d >= world.length);
    assert(
      cars.slice(1, 4).every((c) => me.d > c.d),
      "Pass every companion before the finish",
    );
    assert(ride.stars >= ride.rows.filter((r) => r.lanes.length === 3).length);
    assert(boosted);
    if (name === "center" || name === "idle") assert(Math.abs(me.x) < 0.01);
    if (name === "left" || name === "right") {
      assert(Math.abs(me.x) > 3.5, "Steering moves the kart");
      assert(jumped, "Steering can reach orange ramps");
      assert(ride.stars > runs.idle.stars);
    }
    if (name === "collect") assert.equal(ride.stars, ride.rows.length);
    runs[name] = { time: t.toFixed(1), stars: ride.stars };
  }
  console.log(world.name, "Kids Mode", runs);
}
