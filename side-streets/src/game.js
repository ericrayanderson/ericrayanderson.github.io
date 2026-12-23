import R from '@dimforge/rapier3d-compat';
import { v, vec, shift, spawn, rotate, stepTime as dt, clamp, distance, snap } from './math.js';
import {
  populate,
  steerTraffic,
  streamTraffic,
  pedestrians,
  scenicRoute,
  mysticRoute,
} from './traffic.js';
import { stand } from './seats.js';
import { SceneData } from './scene.js';
import { buildGroton } from './groton.js';
import { floatObject } from './ground.js';
import { roadRotation } from './elevation.js';
import { floatSkiffs } from './shore.js';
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
  constructor(save = {}, ambient = true, map = 'groton') {
    super();
    this.time = 0;
    this.ticks = 0;
    this.lastCrime = -10;
    this.lastCrash = -10;
    this.lastPropSound = -10;
    this.message = null;
    this.tour = null;
    this.save = () => {};
    this.effect = () => {};
    if (map === 'briar') buildTown(this);
    else buildGroton(this);
    this.spawn ??= spawn;
    this.spawnYaw ??= -1.87;
    this.spawnPitch ??= 0.205;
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
    this.tour = null;
    selectJob(this, id);
  }
  beginTour(destination) {
    if (!this.geo || this.riding || this.held || this.sitting) return false;
    const trip = destination === 'mystic' ? mysticRoute(this) : scenicRoute(this);
    if (!trip) {
      this.notify('Road blocked. Starting at home.');
      return false;
    }
    selectJob(this, 'roam', false);
    resetCar(this.own, trip.p, trip.yaw);
    seatPlayer(this, this.own);
    this.tour = trip;
    this.focus = null;
    this.hoodCamera = true;
    this.nearCamera = true;
    this.pitch = 0.035;
    this.lastLook = -10;
    this.yaw = trip.yaw;
    this.streamDistrict(trip.p);
    return true;
  }
  notify(text, seconds = 2, tone = 'plain') {
    this.message = { text, until: this.time + seconds, tone };
  }
  inShop() {
    return (
      this.riding &&
      distance(this.position(), this.stops?.repo ?? repairBay) < 5.5 &&
      Math.abs(this.riding.speed) < 2
    );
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
  roadSpace(p, yaw, car) {
    return this.net.pullOff(
      p,
      yaw,
      (q, dir) =>
        !this.world.intersectionWithShape(
          q,
          roadRotation(q, dir),
          new R.Cuboid(1.048, 0.661, 2.53),
          undefined,
          undefined,
          undefined,
          car?.body
        )
    );
  }
  recover(busted = false) {
    if (!busted && this.heat) {
      this.notify('Lose the patrol before recovering');
      return;
    }
    this.tour = null;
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
      let goal, yaw;
      if (this.net) {
        ({ p: goal, yaw } = this.roadSpace(p, this.yaw, car));
      } else {
        const x = snap(p.x),
          z = snap(p.z);
        const north = Math.abs(p.x - x) < Math.abs(p.z - z);
        goal = north ? v(x, 0.76, clamp(p.z, -135, 135)) : v(clamp(p.x, -135, 135), 0.76, z);
        yaw = north ? 0 : Math.PI / 2;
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
      // Bring the empty car back from a distant stop only if its spot is free.
      const own = this.own;
      if (
        this.geo &&
        !own.cargo &&
        distance(own.body.translation(), this.spawn) > 58 &&
        !this.world.intersectionWithShape(
          own.spawnPosition,
          rotate(own.yaw0),
          new R.Cuboid(1.03, 0.642, 2.48),
          undefined,
          undefined,
          undefined,
          own.body
        )
      ) {
        resetCar(own, own.spawnPosition, own.yaw0);
      }
    }
    this.player.setTranslation(this.spawn, true);
    this.streamDistrict?.(this.spawn);
    this.player.setLinvel(v(), true);
    this.facing = this.yaw = this.spawnYaw;
    this.pitch = this.spawnPitch;
    this.lastLook = -10;
    findFocus(this);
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
        const outlet = vec(obj.home);
        outlet.y += 0.312 - obj.dim[1] / 2;
        this.effect('water', outlet, impulse, obj);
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
      !obj.sportsBall &&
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
    } else if (obj.sportsBall && J > obj.mass * 2.1 && this.time - (obj.hitAt || 0) > 0.09) {
      obj.hitAt = this.time;
      const d = distance(this.position(), obj.body.translation());
      if (d < 20) this.sfx('bounce', clamp(J / 5, 0.15, 1) * (1 - d / 20));
    }
  }
  checkWater() {
    const p = this.position();
    if (p.y < -1.52) {
      if (this.riding || this.heat) this.recover(!!this.heat);
      else {
        const road = this.roadSpace(p, this.facing);
        this.player.setTranslation(road.p.clone().setY(road.p.y + 0.221), true);
        this.player.setLinvel(v(), true);
        this.facing = this.yaw = road.yaw;
        this.streamDistrict(road.p);
        findFocus(this);
        this.notify('Back on dry land');
      }
    }
    for (const car of this.cars) {
      if (car.inactive || car === this.riding || car.body.translation().y > -1.83) continue;
      const spot = this.roadSpace(car.body.translation(), car.yaw0, car);
      resetCar(car, spot.p, spot.yaw);
    }
    for (const person of this.people)
      if (person.body.translation().y < -1.6) {
        person.body.setTranslation(person.start, true);
        person.body.setLinvel(v(), true);
        person.body.setRotation(rotate(0), true);
        person.body.lockRotations(true, true);
        person.fallen = 0;
      }
  }
  step(input = {}) {
    this.time += dt;
    this.ticks++;
    if (this.geo && this.ticks % 6 === 1) this.streamDistrict(this.position());
    if (this.message?.until < this.time) this.message = null;
    // Looking around, changing cameras, lights and the horn stay available
    // on the tour. A manual driving input transfers the existing wheel speed,
    // engine state and momentum to the player without resetting the car.
    if (
      this.tour &&
      (input.use ||
        Math.abs(input.steer) > 0.04 ||
        input.throttle > 0.04 ||
        input.brake > 0.04 ||
        input.hand)
    ) {
      if (this.tour.destination) this.pin = this.tour.destination;
      this.tour = null;
      if (input.use) input = { ...input, use: false };
      this.notify('You have the wheel');
    }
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
    if (this.bridge && this.bridge.status !== 'down') this.bridge.update();
    updateDoors(this, dt);
    if (this.drivers && this.ticks % 9 === 1) streamTraffic(this, 9 * dt);
    pedestrians(this, dt);
    if (this.geo) floatSkiffs(this, dt);
    for (const car of this.cars) {
      if (car.inactive) continue;
      if (
        car !== this.riding &&
        car.role === 'parked' &&
        !car.door &&
        !car.trunk &&
        car.body.isSleeping()
      )
        continue;
      if (car === this.riding && this.tour && this.ticks % 7 === 1) {
        steerTraffic(this, car, dt * 7, this.tour);
        if (this.tour.arrived) {
          this.tour = null;
          this.notify('Mystic Drawbridge Ice Cream', 4.5, 'good');
          this.sfx('latch');
        } else if (this.tour.blocked > 8) {
          if (this.tour.destination) this.pin = this.tour.destination;
          this.tour = null;
          this.notify('Road blocked · Take the wheel', 4);
        }
      }
      if (car.traffic && this.ticks % 7 === 1) steerTraffic(this, car, dt * 7);
      if (car.door > 0) car.door = Math.max(0, car.door - 1.45 * dt);
      if (car.trunk > 0) car.trunk = Math.max(0, car.trunk - 1.15 * dt);
      let cmd =
        car === this.riding
          ? this.tour
            ? car.command
            : input
          : car.role === 'cop' || car.traffic
            ? car.command
            : null;
      drive(this, car, cmd, dt);
    }
    this.world.step(this.queue);
    this.collisions();
    this.world.forEachActiveRigidBody((body) => {
      const obj = body.userData;
      if (obj?.type === 'prop') {
        obj.moved = true;
        if (this.geo) floatObject(obj, body, body.translation(), dt);
      }
    });
    checkJobs(this);
    if (!this.riding && !this.sitting && this.ticks % 6 === 0) findFocus(this);
    if (this.geo && this.ticks % 12 === 0) this.checkWater();
    if (this.ticks % 45 === 0) {
      for (const cone of this.cones || []) {
        if (cone.refill && this.time >= cone.refill) {
          cone.removed = false;
          cone.refill = 0;
          restoreObject(cone);
        }
      }
      for (const o of this.objects) {
        if (o.attached || o.removed || o.stowed || o.body.isSleeping()) continue;
        const p = o.body.translation();
        const [x0, z0, x1, z1] = this.geo?.bounds ?? [-159, -159, 159, 159];
        if (p.y < -5 || p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) {
          if (o === this.held) release(this);
          restoreObject(o);
        }
      }
      if (this.position().y < -4) this.recover(!!this.heat);
    }
  }
}
