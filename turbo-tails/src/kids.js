import * as T from "three";

// The outside lanes belong to the other karts. Even at full steering lock
// there is room for both karts and a gap to the curb on an eight-meter half road.
const steerLimit = 3.85;
const startDistance = -12;
const friends = [
  { side: -1, lead: 8, passAt: 0.22 },
  { side: 1, lead: 16, passAt: 0.52 },
  { side: -1, lead: 27, passAt: 0.85 },
];

// The center path alone demonstrates 1+1, 2+2, 4+1, 2+1 and 3+2.
// A child who steers can choose a different group or catch a bonus star.
const centerGroups = [1, 1, 2, 1, 2, 1, 2];
export const starGoal = 5;
export const turboDuration = 1.9;

function makeStarRows(length) {
  const rows = [];
  let side = -1,
    index = 0;
  for (let d = 25; d < length - 16; d += 82) {
    const middle = centerGroups[index++ % centerGroups.length];
    const outer = 3 - middle;
    rows.push({
      d,
      lanes: [-steerLimit, 0, steerLimit],
      groups: [outer, middle, outer],
    });
    if (d + 41 < length - 16) {
      rows.push({ d: d + 41, lanes: [side * steerLimit], groups: [1] });
      side *= -1;
    }
  }
  return rows;
}

// The road display and collision code use the same count. With one slot
// left the next group is a single, so a pickup never spills into a new set.
export function groupSize(stars, row, lane) {
  return Math.min(row.groups[lane], starGoal - (stars % starGoal));
}

export function startKidsRace(world, cars) {
  const me = cars[0];
  me.x = 0;
  me.d = startDistance;
  for (const [index, car] of cars.slice(1).entries()) {
    const friend = friends[index];
    car.g.visible = !!friend;
    if (!friend) continue;
    car.d = me.d + friend.lead;
    car.x = friend.side * 5.6;
  }
  return {
    stars: 0,
    pickup: null,
    steer: 0,
    hopDelay: 0,
    rows: makeStarRows(world.length),
    next: 0,
    nextPad: 0,
    progress: 0,
    bonusTime: 0,
  };
}

const clamp = T.MathUtils.clamp;
const damp = T.MathUtils.damp;

export function driveKidsRace(ride, world, cars, steer, gas, dt) {
  const me = cars[0];
  me.boost = Math.max(0, me.boost - dt);
  me.air = Math.max(0, me.air - dt);
  ride.bonusTime = Math.max(0, ride.bonusTime - dt);
  if (ride.pickup) ride.pickup.age += dt;
  ride.hopDelay = Math.max(0, ride.hopDelay - dt);
  ride.steer = steer;
  // The kart follows the road's centerline. Steering asks for a position
  // across the road instead of building up an angle that needs correcting.
  const target = clamp(steer, -1, 1) * steerLimit;
  const lateralSpeed = clamp((target - me.x) * (steer ? 3.8 : 1.95), -8, 8);
  me.x = clamp(me.x + lateralSpeed * dt, -steerLimit, steerLimit);
  me.angle = damp(me.angle, lateralSpeed * 0.045, 8, dt);
  const bend = Math.abs(Math.sin(world.at(me.d + 12).y - world.at(me.d).y));
  const speed = 18.5 - 5 * bend + (gas ? 2 : 0) + (me.boost ? 4.5 : 0);
  me.v = damp(me.v, speed, 1.8, dt);
  me.d += dt * me.v;
  ride.progress = clamp(
    (me.d - startDistance) / (world.length - startDistance),
    0,
    1,
  );

  // Friendly drivers gradually drop back and move aside as we pass.
  friends.forEach(({ side, lead, passAt }, index) => {
    const car = cars[index + 1];
    const gap = lead * (1 - ride.progress / passAt);
    car.d = me.d + gap;
    car.v = me.v * (1 - lead / (passAt * (world.length - startDistance)));
    car.x = side * (6.8 - 1.7 * clamp((Math.abs(gap) - 4) / 10, 0, 1));
  });

  const row = ride.rows[ride.next];
  if (row && me.d >= row.d - 1) {
    const lane = row.lanes.length === 1 ? 0 : Math.round(1 + me.x / steerLimit);
    if (Math.abs(me.x - row.lanes[lane]) <= 2.25) {
      const before = ride.stars % starGoal;
      const add = groupSize(ride.stars, row, lane);
      const total = before + add;
      ride.stars += add;
      ride.pickup = { before, add, total, age: 0 };
      ride.bonusTime = 0.65;
      me.boost = Math.max(me.boost, total === starGoal ? turboDuration : 1.05);
    }
    ride.next++;
  }
  const pad = world.pads[ride.nextPad];
  if (pad && me.d >= pad.d - 1.8) {
    if (Math.abs(me.x - pad.x) <= 2.85) {
      me.air = 0.65;
      me.boost = Math.max(me.boost, 1.2);
    }
    ride.nextPad++;
  }
}

// One faceted gold star, reused at every pickup location.
function starModel() {
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI * (0.5 + i / 5);
    const r = i % 2 ? 0.5 : 0.95;
    const x = r * Math.cos(angle),
      y = r * Math.sin(angle);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.17,
    bevelSegments: 1,
    bevelSize: 0.09,
    bevelThickness: 0.1,
  });
  geo.translate(0, 0, -0.085);
  const star = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffa000 }));
  const face = new T.Mesh(
    new T.ShapeGeometry(shape),
    new T.MeshBasicMaterial({ color: 0xffea36 }),
  );
  face.position.z = 0.19;
  star.add(face);
  const glow = new T.Mesh(
    new T.ShapeGeometry(shape),
    new T.MeshBasicMaterial({ color: 0xfffea0 }),
  );
  glow.position.z = 0.2;
  glow.scale.setScalar(0.59);
  star.add(glow);
  return star;
}

export function drawStars(world, ride, me, time) {
  if (!world.starCourse) {
    const model = starModel();
    world.starCourse = new T.Group();
    world.root.add(world.starCourse);
    world.starObjects = ride.rows.flatMap((row, index) =>
      row.lanes.map((x, lane) => {
        const { p, y } = world.at(row.d, x);
        const star = new T.Group();
        star.position.copy(p);
        const first = model.clone(),
          second = model.clone();
        star.add(first, second);
        world.starCourse.add(star);
        return { star, first, second, y, row, index, lane, x };
      }),
    );
  }
  world.starCourse.visible = true;
  for (const {
    star,
    first,
    second,
    y,
    row,
    index,
    lane,
    x,
  } of world.starObjects) {
    const distance = row.d - me.d;
    star.visible = index >= ride.next && distance < 110;
    if (!star.visible) continue;
    const pair = groupSize(ride.stars, row, lane) === 2;
    const phase = time * 3 + x + row.d;
    star.rotation.y = y;
    star.position.y = 1.43 + 0.15 * Math.sin(phase);
    first.position.x = pair ? -0.76 : 0;
    first.rotation.y = 0.38 * Math.sin(phase);
    first.rotation.z = 0.13 * Math.sin(phase * 0.7);
    first.scale.setScalar((pair ? 0.72 : 1) * (1 + 0.05 * Math.sin(phase)));
    second.visible = pair;
    if (pair) {
      second.position.x = 0.76;
      second.rotation.y = -first.rotation.y;
      second.rotation.z = -first.rotation.z;
      second.scale.copy(first.scale);
    }
  }
}
