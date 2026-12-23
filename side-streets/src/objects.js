import R from '@dimforge/rapier3d-compat';
import { v, rotate, local, shift, clamp, up } from './math.js';

export const props = {
  bollard: ['Flexible post', [0.139, 1.047, 0.139], 3.4, 0.27, 130],
  barricade: ['Water barrier', [1.91, 0.912, 0.586], 182, 0.078],
  bicycle: ['Bicycle', [0.62, 1.088, 1.76], 14.2, 0.13],
  icecream: ['Ice cream cone', [0.157, 0.293, 0.157], 0.194, 0.06],
  volleyball: ['Volleyball', [0.21, 0.21, 0.21], 0.27, 0.73],
  ball: ['Basketball', [0.246, 0.246, 0.246], 0.62, 0.81],
  parcel: ['Parcel', [0.53, 0.4, 0.43], 4, 0.17],
  case: ['Cash case', [0.62, 0.25, 0.44], 7, 0.15],
  crate: ['Timber crate', [0.95, 0.92, 0.95], 24, 0.1],
  bin: ['Wheelie bin', [0.65, 1.08, 0.76], 13, 0.24],
  cushion: ['Cushion', [0.481, 0.194, 0.432], 0.83, 0.09],
  tv: ['Television', [1.064, 0.851, 0.611], 32, 0.08],
  soda: ['Soda can', [0.092, 0.19, 0.092], 0.36, 0.31],
  can: ['Paint tin', [0.3, 0.37, 0.3], 5, 0.21],
  pot: ['Planter', [0.44, 0.53, 0.44], 7, 0.08],
  cone: ['Cone', [0.42, 0.68, 0.42], 2.7, 0.36],
  cooler: ['Cooler', [0.65, 0.42, 0.4], 6, 0.16],
  chair: ['Chair', [0.55, 0.98, 0.56], 6, 0.2],
  stool: ['Stool', [0.48, 0.51, 0.48], 4, 0.18],
  patio: ['Patio table', [1.38, 0.75, 1.38], 18, 0.16],
  table: ['Table', [1.54, 0.82, 0.91], 29, 0.08],
  bench: ['Picnic bench', [2.3, 0.52, 0.57], 48, 0.13],
  sofa: ['Sofa', [2.15, 0.92, 0.85], 76, 0.08],
  tire: ['Spare tire', [0.69, 0.27, 0.69], 10, 0.56],
  barrel: ['Barrel', [0.68, 0.97, 0.68], 27, 0.25],
  plank: ['Plank', [2.6, 0.12, 0.4], 11, 0.26],
  mailbox: ['Mailbox', [0.45, 1.27, 0.63], 19, 0.13, 180],
  flag: ['Flagpole', [0.111, 5.81, 0.111], 36, 0.12, 736],
  crossing: ['Crosswalk sign', [0.347, 1.273, 0.12], 11, 0.16, 92],
  sign: ['Stop sign', [0.84, 2.95, 0.11], 32, 0.05, 520],
  hydrant: ['Hydrant', [0.42, 0.92, 0.42], 93, 0.12, 1720],
  fence: ['Fence panel', [3, 1.22, 0.12], 32, 0.09, 420],
  glass: ['Window', [2.35, 1.45, 0.05], 14, 0.1, 6],
  pump: ['Fuel pump', [1.08, 2.12, 0.78], 160, 0.03, 3000],
};
const piece = (dim, offset = [0, 0, 0], weight = 1) => ({ dim, offset, weight });
export function shapes(kind, d, streetName) {
  switch (kind) {
    case 'barricade':
      return [
        piece([1.91, 0.301, 0.586], [0, -0.303, 0], 0.54),
        piece([1.854, 0.613, 0.283], [0, 0.15, 0], 0.46),
      ];
    case 'bicycle':
      // Two narrow wheels, frame, saddle and bars. A deployed kickstand
      // props the frame up until hit or lifted, and can tip either way.
      return [
        ...[-1, 1].map((k) => piece([0.68, 0.055, 0.68], [0, -0.204, 0.54 * k], 0.207)),
        piece([0.093, 0.41, 1.044], [0, 0.03, 0], 0.33),
        piece([0.164, 0.1, 0.292], [0, 0.359, 0.224], 0.094),
        piece([0.613, 0.08, 0.124], [0, 0.469, -0.437], 0.142),
        piece([0.027, 0.334, 0.043], [-0.174, -0.377, 0.125], 0.02),
      ];
    case 'bin':
      return [
        piece([0.59, 0.082, 0.67], [0, -0.478, 0], 0.32),
        ...[-1, 1].flatMap((side) => [
          piece([0.036, 0.89, 0.666], [0.282 * side, 0.006, 0], 0.17),
          piece([0.532, 0.89, 0.037], [0, 0.006, 0.32 * side], 0.17),
        ]),
      ];
    case 'mailbox':
      return [
        piece([0.12, 1.05, 0.12], [0, -0.11, 0], 0.5),
        piece([0.42, 0.34, 0.63], [0, 0.465, 0], 0.5),
      ];
    case 'sign':
      return [
        piece(
          [0.08, streetName ? 3.22 : 2.53, 0.08],
          [0, streetName ? 0.135 : -0.21, 0],
          streetName ? 0.61 : 0.7
        ),
        ...(streetName ? [piece([1.946, 0.31, 0.074], [0, 1.724, 0], 0.09)] : []),
        piece([0.81, 0.81, 0.075], [0, 1.07, 0], 0.3),
      ];
    case 'chair': {
      const out = [
        piece([0.53, 0.09, 0.54], [0, -0.028, 0], 0.42),
        piece([0.53, 0.48, 0.08], [0, 0.246, -0.231], 0.26),
      ];
      for (let x of [-0.217, 0.217])
        for (let z of [-0.209, 0.209]) out.push(piece([0.071, 0.424, 0.074], [x, -0.276, z], 0.08));
      return out;
    }
    case 'patio':
      return [
        piece([1.38, 0.05, 1.38], [0, 0.35, 0], 0.59),
        piece([0.085, 0.65, 0.085], [0, 0, 0], 0.17),
        ...[-1, 1].flatMap((k) => [
          piece([0.064, 0.36, 0.064], [k * 0.42, -0.19, 0], 0.06),
          piece([0.064, 0.36, 0.064], [0, -0.19, k * 0.42], 0.06),
        ]),
      ];
    case 'table':
    case 'bench': {
      const [w, h, l] = d;
      let parts = [piece([w, 0.11, l], [0, h * 0.5 - 0.055, 0], 0.56)];
      for (let x of [-1, 1])
        for (let z of [-1, 1])
          parts.push(
            piece([0.1, h - 0.1, 0.1], [x * (w * 0.5 - 0.11), -0.05, z * (l * 0.5 - 0.11)], 0.11)
          );
      return parts;
    }
    case 'sofa':
      return [
        piece([2.1, 0.53, 0.86], [0, -0.2, 0], 0.78),
        piece([2.1, 0.4, 0.18], [0, 0.25, -0.33], 0.22),
      ];
    case 'cone':
      return [
        piece([0.42, 0.065, 0.42], [0, -0.305, 0], 0.65),
        piece([0.19, 0.62, 0.19], [0, 0.025, 0], 0.35),
      ];
    default:
      return [piece(d)];
  }
}
export function newProp(sim, kind, base, yaw = 0, extra = {}) {
  const [name, d0, mass, bounce, limit] = props[kind];
  const dim = extra.dim || d0;
  const p = base.clone().add(v(0, dim[1] / 2 + 0.008, 0));
  const body = sim.world.createRigidBody(
    sim.dynamic(p, yaw).setAngularDamping(0.28).setLinearDamping(0.06).setCcdEnabled(true)
  );
  const sportsBall = kind === 'ball' || kind === 'volleyball';
  const obj = {
    type: 'prop',
    sportsBall,
    name,
    kind,
    body,
    dim,
    mass,
    limit,
    home: p.clone(),
    yaw,
    ...extra,
  };
  body.userData = obj;
  const parts = shapes(kind, dim, extra.streetName);
  for (let {
    dim: [w, h, d],
    offset,
    weight,
  } of parts) {
    let col;
    if (kind === 'bicycle' && w === 0.68)
      col = R.ColliderDesc.cylinder(h / 2, w / 2).setRotation({
        x: 0,
        y: 0,
        z: Math.SQRT1_2,
        w: Math.SQRT1_2,
      });
    else if (kind === 'patio' && w > 1) col = R.ColliderDesc.cylinder(h / 2, w / 2);
    else if (sportsBall) col = R.ColliderDesc.ball(w / 2);
    else if (
      ['barrel', 'can', 'soda', 'icecream', 'pot', 'tire', 'stool', 'hydrant', 'flag'].includes(kind)
    )
      col = R.ColliderDesc.cylinder(h / 2, w / 2);
    else {
      const bevel = Math.min(w, h, d, 0.32) * 0.095;
      col = R.ColliderDesc.roundCuboid(w / 2 - bevel, h / 2 - bevel, d / 2 - bevel, bevel);
    }
    col
      .setMass((kind === 'bin' ? 11 : mass) * weight)
      .setTranslation(...offset)
      .setRestitution(bounce)
      .setFriction(sportsBall ? 0.6 : 0.74);
    if (sportsBall || kind === 'tire') col.setRestitutionCombineRule(R.CoefficientCombineRule.Max);
    sim.crashSensor(col);
    if (!limit) col.setContactForceEventThreshold(mass * 24);
    sim.world.createCollider(col, body);
  }
  if (kind === 'bin') binParts(sim, obj);
  if (limit) {
    body.setBodyType(R.RigidBodyType.Fixed, false);
    obj.attached = true;
  } else body.sleep();
  sim.objects.push(obj);
  return obj;
}
export function makeDoor(
  sim,
  base,
  yaw,
  width,
  garage = false,
  height = 2.65,
  kind = garage ? 'garage' : 'door'
) {
  const p = shift(base, 0, height / 2 + 0.02, 0, yaw);
  const desc = garage
    ? R.RigidBodyDesc.kinematicPositionBased()
    : R.RigidBodyDesc.dynamic().setAngularDamping(2.1).setCcdEnabled(true);
  const body = sim.world.createRigidBody(desc.setTranslation(p.x, p.y, p.z).setRotation(rotate(yaw)));
  const obj = {
    type: 'door',
    kind,
    name:
      kind === 'slider' ? 'Sliding door' : kind === 'fridge' ? 'Fridge' : garage ? 'Garage' : 'Door',
    body,
    home: p,
    base,
    yaw,
    width,
    height,
    garage,
    open: false,
    fraction: 0,
  };
  body.userData = obj;
  const c = R.ColliderDesc.cuboid(width / 2, height / 2, 0.069)
    .setMass(garage ? 120 : kind === 'fridge' ? 13 : 34)
    .setFriction(0.5);
  sim.world.createCollider(c, body);
  if (!garage) {
    const sliding = kind === 'slider';
    const hinge = sliding ? p : shift(p, -width / 2, 0, 0, yaw);
    const fixed = sim.world.createRigidBody(
      R.RigidBodyDesc.fixed().setTranslation(hinge.x, hinge.y, hinge.z).setRotation(rotate(yaw))
    );
    const joint = sim.world.createImpulseJoint(
      sliding
        ? R.JointData.prismatic(v(), v(), v(1, 0, 0))
        : R.JointData.revolute(v(), v(-width / 2, 0, 0), up),
      fixed,
      body,
      false
    );
    if (sliding) {
      joint.setLimits(-width + 0.063, 0.008);
      (sim.parts ??= []).push({
        type: 'part',
        owner: obj,
        kind: 'glass',
        body,
        home: p,
        dim: [width - 0.08, height - 0.092, 0.031],
        plain: true,
      });
    } else if (kind === 'fridge') joint.setLimits(-1.83, 0.016);
    else joint.setLimits(-0.05, 1.72);
    joint.configureMotorPosition(0, 65, 13);
    obj.joint = joint;
    obj.anchorBody = fixed;
    body.sleep();
  }
  sim.doors.push(obj);
  return obj;
}
export function toggleDoor(sim, obj) {
  obj.open = !obj.open;
  if (obj.joint) {
    const target = obj.kind === 'slider' ? -obj.width + 0.065 : obj.kind === 'fridge' ? -1.66 : 1.61;
    obj.joint.configureMotorPosition(obj.open ? target : 0, 48, 12);
    obj.body.wakeUp();
  }
  sim.sfx('latch');
}
export function updateDoors(sim, dt) {
  for (const door of sim.doors) {
    if (!door.garage || door.fraction === Number(door.open)) continue;
    const { home, width, height, yaw } = door;
    if (!door.open) {
      const center = shift(home, 0, door.fraction * height - 0.3, 0);
      const blocker = sim.world.intersectionWithShape(
        center,
        rotate(yaw),
        new R.Cuboid(width / 2, 0.5 * height, 0.13),
        R.QueryFilterFlags.ONLY_DYNAMIC
      );
      if (blocker) {
        door.open = true;
        continue;
      }
    }
    door.fraction = clamp(door.fraction + dt * (door.open ? 0.58 : -0.58), 0, 1);
    // Telescope into the header. Closed and partly open doors stay solid.
    const center = shift(home, 0, door.fraction * height * 0.5, 0);
    door.body.setNextKinematicTranslation(center);
    door.body
      .collider(0)
      .setHalfExtents(v(width / 2, Math.max(0.03, (1 - door.fraction) * height * 0.5), 0.069));
  }
}

// Remove the shapes from the broad phase while an item is in a trunk. Its
// mass is carried by the chassis. Restore the original shapes when unloaded.
export function parkProp(obj) {
  const b = obj.body;
  b.setLinvel(v(), false);
  b.setAngvel(v(), false);
  for (let i = 0; i < b.numColliders(); i++) b.collider(i).setEnabled(false);
  b.setTranslation(v(0, -100, 0), false);
  b.setEnabled(false);
}
export function unparkProp(obj) {
  const b = obj.body;
  b.setEnabled(true);
  for (let i = 0; i < b.numColliders(); i++) b.collider(i).setEnabled(true);
  obj.stationary = false;
  b.wakeUp();
}

// A hollow refuse cart with a hinged lid and two free-spinning wheels.
// The feet are a little higher than the tire tread on the back edge.
function binParts(sim, bin) {
  const { body, home, yaw } = bin;
  const pt = local(home, yaw);
  bin.parts = [];
  sim.parts ??= [];
  function part(kind, p, desc, anchor, offset) {
    const rb = sim.world.createRigidBody(
      sim.dynamic(p, yaw).setCcdEnabled(true).setAngularDamping(0.4)
    );
    sim.world.createCollider(desc.setFriction(0.76), rb);
    const joint = sim.world.createImpulseJoint(
      R.JointData.revolute(anchor, offset, v(1, 0, 0)),
      body,
      rb,
      false
    );
    joint.setContactsEnabled(false);
    const o = { type: 'part', owner: bin, kind, home: p, body: rb, joint };
    rb.userData = o;
    sim.parts.push(o);
    bin.parts.push(o);
    rb.sleep();
    return o;
  }
  bin.lid = part(
    'lid',
    pt(0, 0.477, 0),
    R.ColliderDesc.roundCuboid(0.316, 0.026, 0.361, 0.009).setMass(1.1),
    v(0, 0.477, -0.354),
    v(0, 0, -0.354)
  );
  bin.lid.joint.setLimits(-1.96, 0.023);
  bin.lid.joint.configureMotorPosition(0, 47, 9);
  bin.open = false;
  const axis = quatForWheel();
  for (const d of [-1, 1]) {
    part(
      'caster',
      pt(d * 0.299, -0.433, -0.27),
      R.ColliderDesc.cylinder(0.039, 0.109).setRotation(axis).setMass(0.45),
      v(d * 0.299, -0.433, -0.27),
      v()
    );
  }
}
function quatForWheel() {
  return { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
}
export function openBin(sim, obj) {
  obj.open = !obj.open;
  obj.lid.joint.configureMotorPosition(obj.open ? -1.8 : 0, 210, 35);
  obj.body.wakeUp();
  obj.lid.body.wakeUp();
  sim.sfx('latch');
}
