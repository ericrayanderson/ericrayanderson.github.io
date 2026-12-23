import { launchVelocity } from './player.js';
import R from '@dimforge/rapier3d-compat';
import * as T from 'three';
import { v, vec, random, distance, shift } from './math.js';
import { mesh, group } from './model.js';
import { elevation } from './elevation.js';

export function effects(scene, sim) {
  const rnd = random(9081),
    dummy = new T.Object3D();
  const bits = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.84, depthWrite: false }),
    420
  );
  bits.frustumCulled = false;
  scene.add(bits);
  const particles = [],
    spray = [];
  const fling = (p, color, vel, scale, life, g = 9.81) =>
    particles.push({ p: p.clone(), color, vel, scale, life, life0: life, g });
  sim.effect = (type, pos, impulse, obj) => {
    if (type === 'water') spray.push({ pos: vec(pos), until: sim.time + 36 });
    else if (type === 'glass') {
      for (let i = 0; i < 66; i++) {
        const p = shift(pos, rnd.range(-1, 1), rnd.range(-0.66, 0.66), 0, obj.yaw);
        const vel = v(rnd.range(-2, 2), rnd.range(-1, 3), rnd.range(-2, 2)).addScaledVector(
          impulse.clone().normalize(),
          2.2
        );
        fling(
          p,
          rnd.pick([0xb2daed, 0xc0e7df, 0xfaf8d0]),
          vel,
          v(0.024, rnd.range(0.051, 0.16), 0.083),
          rnd.range(0.4, 1.3)
        );
      }
    } else if (type === 'sparks') {
      let nose = v(0, -0.144, obj.speed < 0 ? 2.32 : -2.32)
        .applyQuaternion(obj.body.rotation())
        .add(pos);
      for (let i = 0; i < 35; i++)
        fling(
          nose,
          0xffb546,
          v(rnd.range(-3, 3), rnd.range(0.5, 5), rnd.range(-3, 3)),
          v(0.019, 0.085, 0.017),
          rnd.range(0.13, 0.62)
        );
    }
  };
  const tread = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ color: 0x272331, transparent: true, opacity: 0.53, depthWrite: false }),
    650
  );
  scene.add(tread);
  tread.frustumCulled = false;
  tread.count = 0;
  let mark = 0;
  function skid(a, b) {
    dummy.position.lerpVectors(a, b, 0.5);
    dummy.position.y += 0.028;
    const pitch = Math.atan2(a.y - b.y, distance(a, b));
    dummy.rotation.set(-Math.PI / 2 - pitch, Math.atan2(a.x - b.x, a.z - b.z), 0, 'YXZ');
    dummy.scale.set(0.196, a.distanceTo(b) + 0.047, 1);
    dummy.updateMatrix();
    tread.setMatrixAt(mark++ % 650, dummy.matrix);
    tread.count = Math.min(mark, 650);
    tread.instanceMatrix.needsUpdate = true;
  }
  const gold = new T.MeshBasicMaterial({
    color: 0xffb735,
    transparent: true,
    opacity: 0.93,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const marker = group(scene);
  const floor = mesh(marker, new T.RingGeometry(3.78, 4.0, 58), gold, 0, 0, 0, false);
  floor.rotation.x = -Math.PI / 2;
  const beacon = mesh(
    marker,
    new T.CylinderGeometry(3.98, 3.98, 0.88, 48, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffbe41,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
    }),
    0,
    0.44,
    0,
    false
  );
  // Keep the full 8 m ring flush with the road, including at crests
  // where its two sides may lie on different triangles.
  const base = beacon.geometry.attributes.position.clone();
  let lastMark = null;
  function layMarker(p) {
    if (lastMark && p.x === lastMark.x && p.z === lastMark.z) return;
    lastMark = p.clone();
    const h = elevation(p.x, p.z);
    const ring = floor.geometry.attributes.position,
      wall = beacon.geometry.attributes.position;
    for (let i = 0; i < ring.count; i++) {
      ring.setZ(i, elevation(p.x + ring.getX(i), p.z - ring.getY(i)) - h);
    }
    for (let i = 0; i < wall.count; i++) {
      wall.setY(i, base.getY(i) + elevation(p.x + base.getX(i), p.z + base.getZ(i)) - h);
    }
    ring.needsUpdate = wall.needsUpdate = true;
  }
  const arrow = mesh(marker, new T.ConeGeometry(0.32, 0.42, 4), gold, 0, 1.67, 0, false);
  arrow.rotation.z = Math.PI;
  const guide = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.038, 0),
    new T.MeshBasicMaterial({ color: 0xffea93 }),
    23
  );
  guide.frustumCulled = false;
  scene.add(guide);
  const color = new T.Color();
  return function render(dt) {
    guide.visible = !!(sim.held && sim.throwStart != null);
    if (guide.visible) {
      // Predict flight only until the first obstacle. Once released, the
      // actual rigid body handles bounce, spin and secondary contacts.
      const pos = vec(sim.held.body.translation());
      const velocity = launchVelocity(sim);
      const sample = 1 / 18;
      const mat = new T.Matrix4();
      guide.count = 0;
      for (let i = 0; i < 23; i++) {
        velocity.y -= 9.81 * sample;
        velocity.multiplyScalar(1 / (1 + 0.06 * sample));
        const ray = new R.Ray(pos, velocity);
        if (
          sim.world.castRay(
            ray,
            sample,
            true,
            undefined,
            undefined,
            undefined,
            sim.player,
            (col) =>
              col.isEnabled() &&
              col.parent() !== sim.held.body &&
              col.parent().userData?.owner !== sim.held
          )
        )
          break;
        pos.addScaledVector(velocity, sample);
        mat.makeTranslation(pos.x, pos.y, pos.z);
        guide.setMatrixAt(guide.count++, mat);
      }
      guide.instanceMatrix.needsUpdate = true;
    }
    const goal = sim.goal;
    marker.visible = !!(goal?.point && !goal.hide && goal.area);
    if (marker.visible) {
      if (sim.geo) layMarker(goal.point);
      marker.position.copy(goal.point);
      marker.position.y += 0.099;
      arrow.position.y = 1.91 + Math.sin(sim.time * 2.72) * 0.25;
      arrow.rotation.y = sim.time * 0.82;
      beacon.material.opacity = 0.145 + 0.05 * Math.sin(sim.time * 3);
    }
    for (let i = spray.length - 1; i >= 0; i--) {
      const { pos, until } = spray[i];
      if (sim.time > until) {
        spray.splice(i, 1);
        continue;
      }
      if (distance(pos, sim.position()) > 55) continue;
      for (let k = 0; k < 3; k++)
        fling(
          pos,
          0xa9ebf4,
          v(rnd.range(-1.6, 1.6), rnd.range(6, 10), rnd.range(-1.5, 1.5)),
          v(0.066, 0.17, 0.061),
          1.74
        );
    }
    for (let car of sim.cars) {
      if (car.inactive || car.body.isSleeping()) continue;
      for (let wheel of car.wheels) {
        let p = wheel.point;
        if (p && wheel.slip > 2.3 && Math.abs(car.speed) > 2.2) {
          if (wheel.last && p.distanceTo(wheel.last) < 2.4) skid(wheel.last, p);
          wheel.last = p;
          if (rnd() < 0.35)
            fling(
              p,
              0xd4c4b5,
              v(rnd.range(-0.8, 0.8), rnd.range(0.35, 1.1), rnd.range(-0.8, 0.8)),
              v(0.18, 0.13, 0.17),
              0.38,
              0.03
            );
        } else wheel.last = null;
      }
      if (car.health < 36 && distance(car.body.translation(), sim.position()) < 32 && rnd() < 0.33) {
        const p = v(0.48, 0.28, -1.45).applyQuaternion(car.body.rotation()).add(car.body.translation());
        fling(
          p,
          car.health < 10 ? 0x4d4146 : 0x8e8a8f,
          v(rnd.range(-0.53, 0.53), 1.26, rnd.range(-0.53, 0.53)),
          v(0.218, 0.241, 0.202),
          1.36,
          0.16
        );
      }
    }
    if (particles.length > 420) particles.splice(0, particles.length - 420);
    for (let i = particles.length - 1; i >= 0; i--) {
      let a = particles[i];
      a.life -= dt;
      a.vel.y -= a.g * dt;
      a.p.addScaledVector(a.vel, dt);
      if (a.life <= 0 || a.p.y < (sim.geo ? elevation(a.p.x, a.p.z) : 0) - 0.02) {
        particles[i] = particles[particles.length - 1];
        particles.pop();
      }
    }
    bits.count = particles.length;
    for (let i = 0; i < bits.count; i++) {
      let a = particles[i];
      dummy.position.copy(a.p);
      dummy.scale.copy(a.scale).multiplyScalar(Math.sqrt(a.life / a.life0));
      dummy.rotation.set(a.p.x, a.p.z, sim.time * 4 + a.p.y);
      dummy.updateMatrix();
      bits.setMatrixAt(i, dummy.matrix);
      bits.setColorAt(i, color.set(a.color));
    }
    bits.visible = bits.count > 0;
    if (bits.visible) {
      bits.instanceMatrix.needsUpdate = true;
      bits.instanceColor.needsUpdate = true;
    }
  };
}
