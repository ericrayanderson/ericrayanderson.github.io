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

function makeStarRows(length) {
  const rows = [];
  let side = -1;
  for (let d = 25; d < length - 16; d += 82) {
    // Every path through the main row earns a star. Between rows, steering
    // toward the extra star gives the player a goal they can try for.
    rows.push({ d, lanes: [-steerLimit, 0, steerLimit] });
    if (d + 41 < length - 16) {
      rows.push({ d: d + 41, lanes: [side * steerLimit] });
      side *= -1;
    }
  }
  return rows;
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
    if (row.lanes.some((x) => Math.abs(me.x - x) <= 2.25)) {
      ride.stars++;
      ride.bonusTime = 0.65;
      me.boost = 1.05;
    }
    ride.next++;
  }
  const pad = world.pads[ride.nextPad];
  if (pad && me.d >= pad.d - 1.8) {
    if (Math.abs(me.x - pad.x) <= 2.85) {
      me.air = 0.65;
      me.boost = 1.2;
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
      row.lanes.map((x) => {
        const { p, y } = world.at(row.d, x);
        const star = model.clone();
        star.position.copy(p);
        world.starCourse.add(star);
        return { star, y, row, index, x };
      }),
    );
  }
  world.starCourse.visible = true;
  for (const { star, y, row, index, x } of world.starObjects) {
    const distance = row.d - me.d;
    star.visible = index >= ride.next && distance < 110;
    if (!star.visible) continue;
    const phase = time * 3 + x + row.d;
    star.rotation.y = y + 0.45 * Math.sin(phase);
    star.rotation.z = 0.14 * Math.sin(phase * 0.7);
    star.position.y = 1.36 + 0.15 * Math.sin(phase);
    star.scale.setScalar(1 + 0.06 * Math.sin(phase));
  }
}
