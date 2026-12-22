import { up, damp, clamp, vec } from './math.js';
import { Model, axis, group } from './model.js';

const skin = 0xae6241,
  lightSkin = 0xc77f53,
  hair = 0x291e23,
  denim = 0x2b3c55,
  collar = 0x2b2932,
  cream = 0xffe4b7;
const white = 0xf7dfc1;
function headModel() {
  let m = new Model();
  m.tube(skin, 0, 0.02, 0, 0.073, 0.144, 8);
  m.blob(lightSkin, 0, 0.159, 0, 0.134, 0.174, 0.143, undefined, 1);
  m.blob(0x764334, 0, 0.086, -0.041, 0.107, 0.077, 0.105);
  m.blob(skin, 0, 0.159, -0.135, 0.032, 0.048, 0.04);
  m.blob(hair, 0, 0.263, 0.018, 0.144, 0.108, 0.16, axis(0.21, 0, 0.05), 1);
  m.blob(hair, 0, 0.178, 0.096, 0.113, 0.129, 0.073, axis(-0.17));
  m.blob(hair, -0.026, 0.315, -0.061, 0.147, 0.065, 0.105, axis(-0.28, 0.11, -0.21), 1);
  m.blob(hair, 0.061, 0.321, 0.007, 0.097, 0.078, 0.117, axis(0.29, 0.4));
  for (let d of [-1, 1]) {
    m.blob(lightSkin, d * 0.126, 0.151, 0, 0.026, 0.041, 0.032);
    m.blob(hair, d * 0.108, 0.234, -0.025, 0.033, 0.077, 0.071);
    m.box(hair, d * 0.061, 0.205, -0.124, 0.071, 0.015, 0.021, axis(0, -d * 0.2, d * 0.09));
    m.box(0x241c21, d * 0.057, 0.177, -0.126, 0.025, 0.016, 0.015);
  }
  return m;
}
function bodyModel(jacket) {
  const m = new Model();
  m.tube(denim, 0, 0.017, 0, 0.178, 0.194, 8, undefined, 1.06);
  m.box(collar, 0, 0.11, 0, 0.354, 0.071, 0.255);
  m.box(0xab8051, 0, 0.108, -0.135, 0.084, 0.041, 0.017);
  m.tube(white, 0, 0.325, 0, 0.152, 0.401, 8, undefined, 1.19);
  m.blob(jacket, 0, 0.321, 0.053, 0.239, 0.275, 0.157, undefined, 1);
  m.box(jacket, 0, 0.315, 0.09, 0.359, 0.35, 0.183);
  m.tube(collar, 0, 0.104, 0.038, 0.186, 0.064, 10);
  m.tube(collar, 0, 0.562, 0, 0.117, 0.082, 8, undefined, 1.29);
  m.tube(cream, 0, 0.573, 0, 0.141, 0.014, 8);
  for (let d of [-1, 1]) {
    m.blob(jacket, d * 0.134, 0.427, 0, 0.13, 0.145, 0.169, axis(0, 0, d * 0.28), 1);
    m.box(jacket, d * 0.129, 0.297, -0.084, 0.13, 0.335, 0.152, axis(0, d * 0.16, -d * 0.101));
    m.rod(cream, [d * 0.056, 0.127, -0.17], [d * 0.094, 0.506, -0.169], 0.011, 5);
    m.box(collar, d * 0.128, 0.201, -0.16, 0.069, 0.016, 0.019, axis(0, 0, d * 0.44));
  }
  return m;
}
function armModel(m, jacket, d, forearm) {
  const len = forearm ? 0.291 : 0.307;
  m.tube(jacket, 0, -len * 0.47, 0, forearm ? 0.065 : 0.082, len, 8, undefined, 1.3);
  m.blob(jacket, 0, -0.013, 0, forearm ? 0.086 : 0.108, 0.096, 0.102);
  m.box(
    cream,
    d * (forearm ? 0.072 : 0.093),
    -len * 0.436,
    0,
    0.018,
    len * 0.948,
    0.052,
    axis(0, 0, -d * 0.064)
  );
  if (forearm) {
    m.tube(collar, 0, -0.249, 0, 0.073, 0.061, 8);
    m.tube(cream, 0, -0.25, 0, 0.074, 0.01, 8);
    m.blob(lightSkin, 0, -0.325, 0, 0.062, 0.073, 0.067, undefined, 1);
    m.blob(skin, -0.043 * d, -0.315, -0.045, 0.031, 0.058, 0.031);
  }
  return m;
}
export function makeActor(scene, mat, jacket = 0xcd4524) {
  const root = group(scene),
    torso = group(root),
    neck = group(torso, 0, 0.511, 0);
  headModel().build(neck, mat);
  bodyModel(jacket).build(torso, mat);
  const limbs = [];
  for (let d of [-1, 1]) {
    const shoulder = group(torso, 0.222 * d, 0.454, 0);
    const elbow = group(shoulder, 0, -0.295, 0);
    armModel(new Model(), jacket, d, false).build(shoulder, mat);
    armModel(new Model(), jacket, d, true).build(elbow, mat);
    const hip = group(root, d * 0.105, 0, 0),
      knee = group(hip, 0, -0.406, 0),
      foot = group(knee, 0, -0.366, 0);
    let upper = new Model(),
      lower = new Model(),
      shoe = new Model();
    upper.tube(denim, 0, -0.176, 0, 0.093, 0.447, 8, undefined, 1.19);
    upper.box(0x354761, 0, -0.079, 0.098, 0.129, 0.151, 0.029, axis(0.069));
    upper.box(0x3f5267, d * 0.094, -0.19, 0, 0.012, 0.31, 0.024);
    lower.tube(0x29354d, 0, -0.159, 0, 0.074, 0.383, 8, undefined, 1.23);
    lower.blob(denim, 0, -0.021, 0, 0.094, 0.084, 0.093);
    lower.tube(0x40546a, 0, -0.341, 0, 0.089, 0.068, 8);
    shoe.box(0xe5c49a, 0, -0.081, -0.053, 0.165, 0.047, 0.322);
    shoe.box(0x3a2b30, 0, -0.019, -0.053, 0.163, 0.093, 0.301);
    shoe.box(0xe6c6a5, 0, -0.034, -0.182, 0.159, 0.057, 0.072);
    for (let i = 0; i < 3; i++) shoe.box(cream, 0, 0.028, -0.086 + 0.027 * i, 0.118, 0.015, 0.012);
    upper.build(hip, mat);
    lower.build(knee, mat);
    shoe.build(foot, mat);
    limbs.push({ d, shoulder, elbow, hip, knee, foot });
  }
  let lift = 0;
  return {
    root,
    torso,
    limbs,
    animate(pos, yaw, stride, speed, grounded, held, dt, look = 0, lean = 0) {
      lift = damp(lift, held ? 1 : 0, 14, dt);
      root.position.copy(pos);
      root.rotation.y = yaw;
      const rate = clamp(speed / 3.72, 0, 1.32),
        step = Math.sin(stride);
      root.position.y += grounded ? 0.028 * Math.abs(step) * rate : 0;
      torso.rotation.x = -0.066 * rate - lean;
      torso.rotation.z = step * 0.032 * rate;
      torso.rotation.y = -step * 0.137 * rate * (1 - lift);
      neck.rotation.y = clamp(look, -0.64, 0.64);
      for (let { d, shoulder, elbow, hip, knee, foot } of limbs) {
        const swing = step * d * rate;
        hip.rotation.x = grounded ? swing * 0.57 + 0.151 * rate : d === 1 ? 0.867 : 0.33;
        hip.rotation.z = d * 0.043;
        knee.rotation.x = grounded ? -0.62 * Math.max(0, d * Math.cos(stride)) * rate - 0.079 : -0.871;
        foot.rotation.x = -0.46 * (hip.rotation.x + knee.rotation.x);
        shoulder.rotation.z = d * (0.122 + lift * 0.05);
        shoulder.rotation.x = (-0.12 - 0.55 * swing) * (1 - lift) + lift * 1.01;
        shoulder.rotation.y = d * lift * 0.154;
        elbow.rotation.x = 0.198 + 0.58 * rate * (1 - lift) + 0.73 * lift;
        if (held) {
          const hand = vec(held.body.translation()).sub(pos).applyAxisAngle(up, -yaw);
          const a = Math.atan2(-hand.z, Math.max(-0.36, 0.459 - hand.y));
          shoulder.rotation.x = clamp(a - 0.23, 0.12, 2.08);
          elbow.rotation.x = 0.44;
          shoulder.rotation.z = d * clamp((held.dim[0] / 2 - 0.196) * 1.4, -0.177, 0.42);
        }
      }
    },
  };
}
