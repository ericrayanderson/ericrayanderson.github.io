import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import { vec, quat, up, down, front, right, distance, clamp, damp, rotate } from './math.js';
import { drawCoast } from './ground.js';
import { districtView } from './cottages.js';
import { skiffModels } from './shore.js';
import { landscape } from './landscape.js';
import { daylight, townMaterial, shadowStamp } from './light.js';
import { furniture } from './furniture.js';
import { makeActor } from './actor.js';
import { carModels } from './coupe.js';
import { effects } from './effects.js';

const cameraBall = new R.Ball(0.149);
export class View {
  constructor(canvas, sim) {
    const mobile = matchMedia('(pointer:coarse)').matches;
    const probe = document.createElement('canvas').getContext('webgl2');
    const info = probe?.getExtension('WEBGL_debug_renderer_info');
    this.software = !!(
      info && /swiftshader|llvmpipe|softpipe/i.test(probe.getParameter(info.UNMASKED_RENDERER_WEBGL))
    );
    probe?.getExtension('WEBGL_lose_context')?.loseContext();
    this.economy = this.software;
    const renderer = (this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: !mobile && !this.software,
      powerPreference: 'high-performance',
      alpha: false,
    }));
    const scene = (this.scene = new T.Scene());
    this.camera = new T.PerspectiveCamera(58, 1, 0.064, 500);
    this.sim = sim;
    this.mobile = mobile;
    this.maxPixels = this.software ? 438000 : mobile ? 1120000 : 2120000;
    this.ratio = 1;
    this.resize();
    this.light = daylight(scene, renderer, mobile || this.software, !!sim.geo);
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    const glass = new T.MeshPhongMaterial({
      vertexColors: true,
      transparent: true,
      side: T.DoubleSide,
      opacity: sim.geo ? 0.431 : 0.62,
      depthWrite: false,
    });
    const town = townMaterial(sim);
    if (sim.geo) {
      this.wave = drawCoast(sim, scene, town);
      this.district = districtView(sim, scene, town);
      this.skiffs = skiffModels(sim, scene, mat);
    }
    this.chunks = landscape(sim, scene, town);
    this.sync = furniture(scene, sim, mat, glass);
    this.actor = makeActor(scene, mat);
    this.people = sim.people.map((o) => makeActor(scene, mat, o.color));
    this.cars = carModels(scene, sim, mat);
    this.fx = effects(scene, sim);
    this.frustum = new T.Frustum();
    this.vp = new T.Matrix4();
    this.shades = new T.InstancedMesh(new T.PlaneGeometry(), shadowStamp(), 180);
    this.shades.frustumCulled = false;
    this.shades.renderOrder = 1;
    scene.add(this.shades);
    this.cameraDistance = 5;
  }
  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, Math.sqrt(this.maxPixels / (this.width * this.height))) * this.ratio
    );
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
  }
  follow(dt) {
    const s = this.sim,
      c = s.riding,
      cam = this.camera;
    const yaw = s.yaw + (s.rearView ? Math.PI : 0);
    const pitch = s.rearView ? 0.228 : s.pitch;
    const p = s.position(),
      aim = front(yaw).multiplyScalar(Math.cos(pitch)).addScaledVector(up, -Math.sin(pitch));
    const target = p.clone().addScaledVector(up, c ? 0.594 : s.sitting ? 0.044 : 0.388);
    let size = 0;
    const speed = c ? Math.abs(c.speed) : 0;
    if (!s.nearCamera || s.rearView) {
      const back = aim
        .clone()
        .negate()
        .multiplyScalar(c ? 7.37 + speed * 0.045 : 3.66);
      if (!c) back.addScaledVector(right(s.yaw), 0.58);
      const len = back.length();
      const cast = s.world.castShape(
        target,
        rotate(0),
        back.normalize(),
        cameraBall,
        0.019,
        len,
        true,
        undefined,
        undefined,
        undefined,
        c?.body || s.player,
        (col) =>
          col.isEnabled() && col.parent() !== s.held?.body && col.parent().userData?.kind !== 'glass'
      );
      size = cast ? Math.max(0.04, cast.time_of_impact - 0.047) : len;
      if (c !== this.lastRide || this.lastNear !== s.nearCamera) this.cameraDistance = size;
      this.cameraDistance = Math.min(size, damp(this.cameraDistance, size, 7, dt));
      size = this.cameraDistance;
      cam.position.copy(target).addScaledVector(back, size);
    }
    const cockpit = c && !s.rearView && (s.nearCamera || size < 2.4);
    const eye = !c && (s.nearCamera || size < 0.69);
    this.cockpit = cockpit;
    if (cockpit) {
      if (s.hoodCamera) cam.position.set(-0.231, 0.914, -0.847);
      else cam.position.set(-0.377, 0.58, -0.236);
      cam.position.applyQuaternion(c.body.rotation()).add(p);
    }
    if (eye) cam.position.copy(p).addScaledVector(up, s.sitting ? 0.36 : 0.692);
    if (eye && s.grounded)
      cam.position.y += 0.019 * Math.cos(s.stride * 2) * clamp(s.walkSpeed * 0.4, 0, 1);
    this.actor.root.visible = !(c || eye);
    this.lastRide = c;
    this.lastNear = s.nearCamera;
    let fov =
      (c ? 61 : 57) +
      (s.nearCamera ? (s.hoodCamera ? 3 : 12) : 0) +
      Math.max(0, 1.14 - cam.aspect) * 25 +
      speed * 0.249;
    if (this.camera.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    let shake = s.shake * clamp(1 - (s.time - s.lastCrash) * 3.2, 0, 1) || 0;
    cam.rotation.set(
      -pitch + Math.sin(s.time * 72) * shake * 0.124,
      yaw,
      Math.cos(s.time * 93) * shake * 0.097,
      'YXZ'
    );
    cam.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(
      this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    );
    return p;
  }
  shadows(p) {
    const s = this.sim;
    const b = this.shades;
    const tmp = new T.Object3D();
    let n = 0;
    const plane = tmp.quaternion.clone().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2);
    const normal = new T.Vector3();
    // Project contact shadows on the surface below the body. The world
    // origin is not a useful proxy for a sloping street or an upstairs floor.
    const stamp = (pos, w, d, yaw, body, reach) => {
      if (n >= 180) return;
      const hit = s.world.castRayAndGetNormal(
        new R.Ray(pos, down),
        reach,
        true,
        undefined,
        undefined,
        undefined,
        body
      );
      if (!hit || hit.normal.y < 0.5 || hit.timeOfImpact < 0.001) return;
      tmp.position.set(pos.x, pos.y - hit.timeOfImpact + 0.026, pos.z);
      tmp.scale.set(w, d, 1);
      tmp.quaternion
        .setFromUnitVectors(up, normal.copy(hit.normal).normalize())
        .multiply(rotate(yaw))
        .multiply(plane);
      tmp.updateMatrix();
      b.setMatrixAt(n++, tmp.matrix);
    };
    for (const c of s.cars) {
      if (c.inactive) continue;
      const pos = c.body.translation();
      if (distance(p, pos) >= 42) continue;
      const yaw = new T.Euler().setFromQuaternion(quat(c.body.rotation()), 'YXZ').y;
      stamp(pos, 3.82, 6.35, yaw, c.body, 2.3);
    }
    if (!s.riding) stamp(p, 1.13, 1.02, 0, s.player, 3);
    for (const o of s.objects) {
      if (
        o.removed ||
        o.stowed ||
        o.kind === 'glass' ||
        Math.abs(o.cache.x - p.x) > 19 ||
        distance(o.cache, p) > 19
      )
        continue;
      const dims = o.dim;
      stamp(o.cache, dims[0] * 1.58, dims[2] * 1.53, o.yaw, o.body, dims[1] + 2.22);
    }
    b.count = n;
    b.instanceMatrix.needsUpdate = true;
  }
  project(point) {
    const p = vec(point).applyMatrix4(this.vp);
    return {
      x: (1 + p.x) * this.width * 0.5,
      y: (1 - p.y) * this.height * 0.5,
      visible: p.z >= -1 && p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1,
    };
  }
  draw(dt) {
    const sim = this.sim,
      p = this.follow(dt);
    if (this.actor.root.visible)
      this.actor.animate(
        p,
        sim.facing,
        sim.stride,
        sim.walkSpeed,
        sim.grounded,
        sim.held,
        dt,
        sim.yaw - sim.facing
      );
    if (sim.sitting) {
      this.actor.root.position.y -= 0.374;
      for (let side of this.actor.limbs) {
        side.hip.rotation.x = 1.48;
        side.knee.rotation.x = -1.48;
        side.foot.rotation.x = 0;
        side.shoulder.rotation.x = 0.31;
        side.elbow.rotation.x = 1.12;
      }
    }
    for (let i = 0; i < this.people.length; i++) {
      const o = sim.people[i],
        person = this.people[i];
      const at = o.body.translation();
      person.root.visible =
        distance(p, at) < 61 && this.frustum.intersectsSphere(new T.Sphere(vec(at), 1.64));
      if (!person.root.visible) continue;
      person.animate(at, o.yaw, o.stride, o.speed, true, null, dt);
      if (o.fallen) person.root.quaternion.copy(o.body.rotation()).multiply(rotate(o.yaw));
      else if (o.wave > sim.time) {
        person.limbs[1].shoulder.rotation.z = 2.34;
        person.limbs[1].elbow.rotation.z = 0.78 + Math.sin(sim.time * 12) * 0.52;
      } else person.limbs[1].elbow.rotation.z = 0;
    }
    if (sim.geo) {
      this.wave(sim.time, p);
      this.district(p, this.economy, this.mobile);
      this.skiffs(p);
    }
    const limit = this.economy ? (sim.geo ? 59 : 46) : this.mobile ? 67 : 87;
    for (const chunk of this.chunks) {
      const d = distance(p, chunk.center);
      chunk.visible = d < limit;
      if (chunk.lod) chunk.lod.visible = !chunk.visible && d < (sim.geo ? 235 : 176);
    }
    if (this.economy) {
      this.renderer.shadowMap.autoUpdate = false;
      if (!this.lastShadow || sim.time - this.lastShadow > 0.18) {
        this.lastShadow = sim.time;
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    this.cars(p, this.cockpit, this.economy);
    this.sync(p, this.frustum, this.economy);
    this.fx(dt);
    this.shadows(p);
    this.light(p, this.camera, sim.time);
    this.renderer.render(this.scene, this.camera);
  }
}
