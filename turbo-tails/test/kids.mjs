import assert from "node:assert/strict";
import {
  startKidsRace,
  driveKidsRace,
  groupSize,
  starGoal,
} from "../src/kids.js";

// Sample race time directly. Even a slow software renderer can inspect the
// brief step between the two pickups and the reveal of the total.
export async function checkStarMeter(page) {
  const frames = await page.evaluate(() => {
    const meter = document.getElementById("starBoost");
    const sum = document.getElementById("starSum");
    let pair = { before: 2, add: 2, total: 4 };
    function frame(age) {
      pair.age = age;
      window.drawPickup(pair);
      return [
        Number(meter.getAttribute("aria-valuenow")),
        sum.hidden ? "" : sum.textContent,
        meter.querySelectorAll(".incoming").length,
        meter.classList.contains("turbo"),
      ];
    }
    const states = [frame(0.36), frame(0.65), frame(1.2)];
    // The answer must stay dark against the gold badge during its bounce.
    for (const animation of sum.getAnimations()) {
      animation.currentTime = animation.effect.getTiming().duration * 0.4;
    }
    states.push(getComputedStyle(sum).color, frame(2.2));
    pair = { before: 4, add: 1, total: 5 };
    states.push(frame(0.5), frame(1.2), frame(2.7));
    window.drawPickup(null);
    return states;
  });
  assert.deepEqual(frames, [
    [3, "2+2", 2, false],
    [4, "2+2", 2, false],
    [4, "4", 0, false],
    "rgb(16, 25, 51)",
    [4, "4", 0, false],
    [5, "4+1", 1, false],
    [5, "5", 0, true],
    [0, "", 0, false],
  ]);
}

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
    const sums = [];
    let rowsHit = 0,
      fullMeters = 0;
    let t = 0,
      jumped = false,
      boosted = false,
      minGap = Infinity;
    for (; ride.progress < 1 && t < 55; t += dt) {
      const last = me.d,
        previous = ride.stars,
        row = ride.rows[ride.next];
      driveKidsRace(ride, world, cars, control(t, ride), name === "analog", dt);
      if (ride.stars > previous) {
        rowsHit++;
        const { before, add, total } = ride.pickup;
        assert.equal(before, previous % starGoal);
        assert.equal(add, ride.stars - previous);
        const nearest = row.lanes.reduce((a, b) =>
          Math.abs(me.x - a) < Math.abs(me.x - b) ? a : b,
        );
        assert.equal(add, groupSize(previous, row, row.lanes.indexOf(nearest)));
        assert(add === 1 || add === 2);
        assert.equal(before + add, total);
        assert(total >= 1 && total <= 5);
        if (before) sums.push([before, add, total]);
        if (total === starGoal) {
          fullMeters++;
          assert(me.boost > 1.2);
        }
      }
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
    assert(rowsHit >= ride.rows.filter((r) => r.lanes.length === 3).length);
    assert.equal(fullMeters, Math.floor(ride.stars / starGoal));
    if (name === "idle") {
      assert.deepEqual(sums.slice(0, 5), [
        [1, 1, 2],
        [2, 2, 4],
        [4, 1, 5],
        [2, 1, 3],
        [3, 2, 5],
      ]);
    }
    assert(boosted);
    if (name === "center" || name === "idle") assert(Math.abs(me.x) < 0.01);
    if (name === "left" || name === "right") {
      assert(Math.abs(me.x) > 3.5, "Steering moves the kart");
      assert(jumped, "Steering can reach orange ramps");
      assert(ride.stars > runs.idle.stars);
    }
    if (name === "collect") assert.equal(rowsHit, ride.rows.length);
    runs[name] = { time: t.toFixed(1), stars: ride.stars };
  }
  console.log(world.name, "Kids Mode", runs);
}
