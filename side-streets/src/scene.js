import R from '@dimforge/rapier3d-compat';
import { v, rotate, random, street, stepTime } from './math.js';
import { newProp, makeDoor } from './objects.js';
import { makeCar } from './vehicle.js';
export class SceneData {
  constructor(seed = 81) {
    this.world = new R.World(v(0, -9.81, 0));
    this.world.timestep = stepTime;
    this.world.numSolverIterations = 6;
    this.world.maxCcdSubsteps = 3;
    this.queue = new R.EventQueue(true);
    this.fixed = this.world.createRigidBody(R.RigidBodyDesc.fixed());
    this.surfaces = new Map();
    this.decor = [];
    this.objects = [];
    this.cars = [];
    this.doors = [];
    this.hoops = [];
    this.shops = [];
    this.rand = random(seed);
    this.sfx = () => {};
  }
  dynamic(p, yaw = 0) {
    return R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(rotate(yaw));
  }
  crashSensor(desc) {
    desc.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(110);
  }
  fix(p, d, yaw = 0, material = 'stone', q = null) {
    const shape = R.ColliderDesc.cuboid(d[0] / 2, d[1] / 2, d[2] / 2)
      .setTranslation(p.x, p.y, p.z)
      .setRotation(q || rotate(yaw))
      .setFriction(0.75);
    const c = this.world.createCollider(shape, this.fixed);
    if (material !== 'stone') this.surfaces.set(c.handle, material);
    return c;
  }
  shape(p, desc, yaw = 0, friction = 0.65) {
    return this.world.createCollider(
      desc.setTranslation(p.x, p.y, p.z).setRotation(rotate(yaw)).setFriction(friction),
      this.fixed
    );
  }
  materialAt(c, p) {
    const m = this.surfaces.get(c.handle);
    if (m === 'ground') return this.groundAt?.(p) ?? (street(p) ? 'road' : 'grass');
    return m || 'stone';
  }
  art(kind, p, yaw = 0, opts = {}) {
    this.decor.push({ kind, p, yaw, ...opts });
  }
  block(p, d, color, yaw = 0, material = 'stone') {
    this.fix(p, d, yaw, material);
    this.art('box', p, yaw, { d, color });
  }
  prop(...args) {
    return newProp(this, ...args);
  }
  door(...args) {
    return makeDoor(this, ...args);
  }
  car(...args) {
    return makeCar(this, ...args);
  }
  dispose() {
    this.queue.free();
    this.world.free();
  }
}
