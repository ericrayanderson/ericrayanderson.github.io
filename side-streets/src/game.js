import R from '@dimforge/rapier3d-compat';
import { v, vec, shift, spawn, rotate, stepTime as dt, clamp, distance, snap } from './math.js';
import { populate, steerTraffic, pedestrians } from './traffic.js';
import { stand } from './seats.js';
import { SceneData } from './scene.js';
import { buildTown } from './neighborhood.js';
import { updateDoors } from './objects.js';
import { drive, resetCar } from './vehicle.js';
import {
  look,
  makePlayer,
  movePlayer,
  use,
  findFocus,
  actionLabels,
  release,
  seatPlayer,
} from './player.js';
import {
  setupJobs,
  selectJob,
  checkJobs,
  restoreObject,
  repairBay,
  raiseHeat,
  clearPatrol,
  updatePatrol,
} from './jobs.js';

export class Game extends SceneData {
  constructor(save = {}, ambient = true) {
    super();
    this.time = 0;
    this.ticks = 0;
    this.lastCrime = -10;
    this.lastCrash = -10;
    this.lastPropSound = -10;
    this.message = null;
    this.save = () => {};
    this.effect = () => {};
    buildTown(this);
    this.balls = this.objects.filter((o) => o.kind === 'ball');
    this.own = this.cars.find((o) => o.role === 'own');
    this.drivingColor = Number.isInteger(save.color) ? save.color : this.own.color;
    this.own.color = this.drivingColor;
    makePlayer(this);
    setupJobs(this, save);
    this.people = [];
    if (ambient) populate(this);
    this.world.step(this.queue);
    this.queue.drainContactForceEvents(() => {});
    selectJob(this, 'parcel', false);
    findFocus(this);
  }
  state() {
    return { cash: this.cash, best: this.best, completed: this.completed, color: this.own.color };
  }
  position() {
    return vec((this.riding?.body || this.player).translation());
  }
  labels() {
    return actionLabels(this);
  }
  select(id) {
    selectJob(this, id);
  }
  notify(text, seconds = 2, tone = 'plain') {
    this.message = { text, until: this.time + seconds, tone };
  }
  inShop() {
    return this.riding && distance(this.position(), repairBay) < 5.5 && Math.abs(this.riding.speed) < 2;
  }
  service() {
    if (this.cash < 60) {
      this.notify('Service costs $60');
      return;
    }
    let c = this.riding;
    const finishes = [0x089d9f, 0xcd493a, 0xe2ae38, 0x454858, 0x87a9d6, 0xe6dccc];
    c.color = finishes[(finishes.indexOf(c.color) + 1) % finishes.length];
    c.health = 100;
    this.cash -= 60;
    this.save();
    this.sfx('profit');
    this.notify('Repair & respray   −$60', 2.5, 'good');
  }
  crime(n) {
    raiseHeat(this, n);
  }
  recover(busted = false) {
    if (!busted && this.heat) {
      this.notify('Lose the patrol before recovering');
      return;
    }
    let car = this.riding;
    if (this.sitting) stand(this, true);
    release(this);
    if (busted) {
      clearPatrol(this);
      const fee = Math.min(150, this.cash);
      this.cash -= fee;
      this.safeTime = this.time + 4;
      if (car) {
        seatPlayer(this, null);
        if (car !== this.own) {
          resetCar(car, car.spawnPosition, car.yaw0);
          car.claimed = false;
        }
      }
      restoreObject(this.cashcase);
      if (this.job === 'dash') selectJob(this, 'dash', false);
      this.sfx('alert');
      this.notify('Busted   −$' + fee, 3.5, 'bad');
      this.save();
    } else if (car) {
      const p = this.position();
      const x = snap(p.x),
        z = snap(p.z);
      const north = Math.abs(p.x - x) < Math.abs(p.z - z);
      let goal = north ? v(x, 0.76, clamp(p.z, -135, 135)) : v(clamp(p.x, -135, 135), 0.76, z);
      const yaw = north ? 0 : Math.PI / 2;
      for (let off of [0, 6, -6, 12, -12, 18, -18]) {
        const test = shift(goal, 0, 0, off, yaw);
        if (
          Math.max(Math.abs(test.x), Math.abs(test.z)) < 140 &&
          !this.world.intersectionWithShape(
            test,
            rotate(yaw),
            new R.Cuboid(1.04, 0.66, 2.5),
            undefined,
            undefined,
            undefined,
            car.body
          )
        ) {
          goal = test;
          break;
        }
      }
      resetCar(car, goal, yaw);
      car.health = Math.max(40, car.health);
      this.yaw = yaw;
      if (this.job === 'dash') selectJob(this, 'dash', false);
      this.notify('Car recovered');
      return;
    } else {
      this.notify('Back home');
      if (this.job === 'parcel') restoreObject(this.parcel);
      if (this.job === 'cash') restoreObject(this.cashcase);
    }
    this.player.setTranslation(spawn, true);
    this.player.setLinvel(v(), true);
    this.facing = this.yaw = -1.87;
    this.pitch = 0.205;
    this.lastLook = -10;
  }
  detach(obj, impulse, causedByPlayer = true) {
    if (!obj.attached) return;
    obj.attached = false;
    obj.moved = true;
    if (obj.kind === 'glass') {
      obj.body.setEnabled(false);
      obj.removed = true;
      this.effect('glass', obj.home, impulse, obj);
      if (distance(obj.home, this.position()) < 34) this.sfx('glass');
    } else {
      obj.body.setBodyType(R.RigidBodyType.Dynamic, true);
      const hit = vec(obj.home);
      hit.y += obj.dim[1] * 0.23;
      obj.body.applyImpulseAtPoint(impulse.clone().clampLength(0, obj.mass * 17), hit, true);
      if (obj.kind === 'hydrant') {
        this.effect('water', obj.home, impulse, obj);
        this.sfx('water');
      }
    }
    if (causedByPlayer && this.time - this.lastCrime > 1.75) {
      this.lastCrime = this.time;
      this.crime(1);
    }
  }
  collisions() {
    let impacts = [];
    this.queue.drainContactForceEvents((ev) => {
      const impulse = ev.totalForceMagnitude() * dt;
      if (impulse < 0.38) return;
      impacts.push([ev.collider1(), ev.collider2(), impulse, vec(ev.totalForce()).multiplyScalar(dt)]);
    });
    for (let [a, b, J, direction] of impacts) {
      let first = this.world.getCollider(a)?.parent()?.userData;
      let second = this.world.getCollider(b)?.parent()?.userData;
      this.contact(first, second, J, direction);
      this.contact(second, first, J, direction.negate());
    }
  }
  contact(obj, other, J, impulse) {
    if (!obj) return;
    if (
      obj.type === 'neighbor' &&
      other === this.riding &&
      J > 185 &&
      this.time - this.lastCrime > 1.6
    ) {
      this.lastCrime = this.time;
      this.crime(2);
    }
    if (obj.attached && J >= obj.limit) {
      const player =
        other === this.riding ||
        other?.type === 'player' ||
        (other?.thrownAt && this.time - other.thrownAt < 3);
      const direction = other?.body ? vec(obj.home).sub(other.body.translation()) : impulse;
      direction.y = 0.16;
      const transfer = direction.normalize().multiplyScalar(Math.min(J, obj.mass * 19));
      this.detach(obj, transfer, !!player);
      // Restore the portion of a rigid-wall impulse a yielding obstacle cannot absorb.
      if (other?.type === 'car' && J > transfer.length()) {
        const refund = impulse
          .clone()
          .normalize()
          .multiplyScalar(J - transfer.length());
        if (refund.dot(direction) < 0) refund.negate();
        other.body.applyImpulse(refund, true);
      }
    }
    if (obj.type === 'car' && J > 2400 && !other?.limit && this.time - (obj.hitAt ?? -1) > 0.22) {
      obj.hitAt = this.time;
      obj.health = clamp(obj.health - (J - 2350) / 480, 0, 100);
      if (obj === this.riding) {
        this.lastCrash = this.time;
        this.shake = clamp(J / 36000, 0.05, 0.32);
        this.sfx('impact', Math.min(1, J / 8900));
        this.effect('sparks', this.position(), impulse, obj);
        if (obj.health === 0) this.notify('Engine stalled • recover from the map', 4, 'bad');
      }
    } else if (
      obj.type === 'prop' &&
      !obj.attached &&
      !obj.removed &&
      obj.kind !== 'ball' &&
      J / obj.mass > 0.96 &&
      this.time - this.lastPropSound > 0.045 &&
      this.time - (obj.hitAt || 0) > 0.15
    ) {
      const d = distance(this.position(), obj.body.translation());
      if (d < 24) {
        this.lastPropSound = obj.hitAt = this.time;
        let sound = 'thud';
        if (['soda', 'can', 'hydrant', 'barrel', 'sign', 'mailbox'].includes(obj.kind)) sound = 'metal';
        if (['bin', 'cooler', 'cone'].includes(obj.kind)) sound = 'plastic';
        if (['crate', 'chair', 'table', 'fence', 'plank', 'bench'].includes(obj.kind)) sound = 'timber';
        const level = clamp(Math.sqrt(J) * 0.081, 0.15, 0.88) * (1 - d / 24);
        this.sfx(sound, level);
      }
    } else if (obj.kind === 'ball' && J > 1.3 && this.time - (obj.hitAt || 0) > 0.09) {
      obj.hitAt = this.time;
      const d = distance(this.position(), obj.body.translation());
      if (d < 20) this.sfx('bounce', clamp(J / 5, 0.15, 1) * (1 - d / 20));
    }
  }
  step(input = {}) {
    this.time += dt;
    this.ticks++;
    if (this.message?.until < this.time) this.message = null;
    look(this, input, dt);
    if (this.held && input.action && input.actionHeld && !input.use) this.throwStart = this.time;
    else if (this.throwStart != null) {
      if (!this.held || input.use) this.throwStart = null;
      else if (!input.actionHeld) release(this, true);
    } else if (input.use || input.action) use(this, input);
    if (!this.riding) movePlayer(this, input, dt);
    if (input.lights && this.riding) {
      this.riding.lights = !this.riding.lights;
      this.sfx('latch');
    }
    if (this.heat) {
      if (this.ticks % 6 === 0) updatePatrol(this);
      this.caught = clamp(this.caught + dt * (this.closePursuit ? 0.41 : -0.65), 0, 1);
      if (this.caught >= 1) this.recover(true);
    }
    updateDoors(this, dt);
    pedestrians(this, dt);
    for (const car of this.cars) {
      if (car.inactive) continue;
      if (car.traffic && this.ticks % 7 === 1) steerTraffic(this, car, dt * 7);
      if (car.door > 0) car.door = Math.max(0, car.door - 1.45 * dt);
      if (car.trunk > 0) car.trunk = Math.max(0, car.trunk - 1.15 * dt);
      let cmd = car === this.riding ? input : car.role === 'cop' || car.traffic ? car.command : null;
      drive(this, car, cmd, dt);
    }
    this.world.step(this.queue);
    this.collisions();
    this.world.forEachActiveRigidBody((body) => {
      const obj = body.userData;
      if (obj?.type === 'prop') obj.moved = true;
    });
    checkJobs(this);
    if (!this.riding && !this.sitting && this.ticks % 6 === 0) findFocus(this);
    if (this.ticks % 45 === 0) {
      for (const o of this.objects) {
        if (o.attached || o.removed || o.stowed || o.body.isSleeping()) continue;
        const p = o.body.translation();
        if (p.y < -5 || Math.max(Math.abs(p.x), Math.abs(p.z)) > 159) {
          if (o === this.held) release(this);
          restoreObject(o);
        }
      }
      if (this.position().y < -4) this.recover(!!this.heat);
    }
  }
}
