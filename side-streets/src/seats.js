import R from '@dimforge/rapier3d-compat';
import { v, vec, quat, up, down, rotate, heading, shift } from './math.js';

export const isSeat = (o) => ['chair', 'bench', 'sofa', 'stool'].includes(o?.kind);
const seatedHalf = 0.119;
const hipShape = new R.Capsule(seatedHalf, 0.31);
function resize(body, half) {
  const col = body.collider(0);
  col.setHalfHeight(half);
  col.setMass(78);
  body.recomputeMassPropertiesFromColliders();
}
export function sit(s, o) {
  const b = o.body,
    q = quat(b.rotation());
  if (up.clone().applyQuaternion(q).y < 0.9 || vec(b.linvel()).length() > 0.6) {
    s.notify('The seat needs to be upright and still');
    return;
  }
  const p = s.position(),
    local = p.clone().sub(b.translation()).applyQuaternion(q.clone().invert());
  const side = o.kind === 'bench' && local.z < 0 ? -1 : 1;
  const x = o.dim[0] > 1 ? Math.sign(local.x) * 0.447 : 0;
  const y = o.kind === 'chair' ? 0.017 : o.kind === 'sofa' ? 0.058 : o.dim[1] * 0.5;
  const origin = v(x, y + 0.44, o.kind === 'sofa' ? 0.093 : o.kind === 'chair' ? 0.038 : 0);
  const center = origin.clone().applyQuaternion(q).add(b.translation());
  if (
    s.world.intersectionWithShape(
      center,
      rotate(0),
      hipShape,
      undefined,
      undefined,
      undefined,
      s.player,
      (col) => col.isEnabled() && col.parent() !== b
    )
  ) {
    s.notify('Seat blocked');
    return;
  }
  const yaw = heading(v(0, 0, side).applyQuaternion(q));
  resize(s.player, seatedHalf);
  s.player.setTranslation(center, true);
  s.player.setLinvel(b.linvel(), true);
  const joint = s.world.createImpulseJoint(R.JointData.spherical(origin, v()), b, s.player, true);
  joint.setContactsEnabled(false);
  s.sitting = { o, origin, side, joint };
  s.yaw = s.facing = yaw;
  s.pitch = 0.16;
  s.focus = null;
  s.sfx('drop', 0.48);
}
export function stand(s, force = false) {
  if (!s.sitting) return;
  const p = s.position(),
    yaw = s.facing;
  const tall = new R.Capsule(0.56, 0.31);
  let exit;
  for (let [x, z] of [
    [0, -0.89],
    [0.91, -0.51],
    [-0.91, -0.51],
    [1.22, 0],
    [-1.22, 0],
    [0, 1.02],
    [0, 0],
  ]) {
    let test = shift(p, x, 0.84, z, yaw);
    const ground = s.world.castRay(
      new R.Ray(test, down),
      2.31,
      true,
      undefined,
      undefined,
      undefined,
      s.player,
      (c) => c.isEnabled()
    );
    if (!ground) continue;
    test.y += 0.91 - ground.timeOfImpact;
    if (
      s.world.intersectionWithShape(
        test,
        rotate(0),
        tall,
        undefined,
        undefined,
        undefined,
        s.player,
        (c) => c.isEnabled()
      )
    )
      continue;
    exit = test;
    break;
  }
  if (!exit && !force) {
    s.notify('No room to stand');
    return;
  }
  s.world.removeImpulseJoint(s.sitting.joint, true);
  s.sitting = null;
  resize(s.player, 0.56);
  s.player.setTranslation(exit || p.add(v(0, 0.88, 0)), true);
  s.sfx('step');
}
export function seatTick(s, input) {
  const { o, side } = s.sitting;
  const q = quat(o.body.rotation());
  s.walkSpeed = 0;
  s.grounded = true;
  s.focus = null;
  s.facing = heading(v(0, 0, side).applyQuaternion(q));
  if (up.clone().applyQuaternion(q).y < 0.675 || vec(o.body.linvel()).length() > 4.5) stand(s, true);
  else if (input.jump || Math.hypot(input.x || 0, input.z || 0) > 0.68) stand(s);
}
