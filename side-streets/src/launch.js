import R from '@dimforge/rapier3d-compat';
import { Model, axis } from './model.js';
import { seaLevel } from './ground.js';

const white = 0xf8f8ea,
  chrome = 0xb7c3c3,
  glass = 0x304859,
  navy = 0x1e3549,
  oak = 0x987154,
  right = Math.PI / 2;

// Offsets along the keel, half-beam and sheer. The convex hull, hull
// strakes and deck use the same stations. The bow points down local -Z.
const stations = [
  [4.34, 1.416, 0.841],
  [3.1, 1.58, 0.86],
  [-0.712, 1.61, 0.921],
  [-2.426, 1.481, 1.061],
  [-3.815, 1.042, 1.224],
  [-4.753, 0.075, 1.413],
];
const outline = (side, level) =>
  stations.map(([z, x, h]) => {
    if (level === 0) return [side * x * 0.49, -0.428, z < 0 ? z * 0.77 : z];
    if (level === 1) return [side * x * 0.906, 0.003, z < 0 ? z * 0.91 : z];
    if (level === 2) return [side * x, h - 0.132, z];
    return [side * x, h, z];
  });

export function launch(s, p, yaw, cabin) {
  const home = p.clone().setY(seaLevel + 0.154);
  const body = s.world.createRigidBody(
    s.dynamic(home, yaw).setCcdEnabled(true).setLinearDamping(0.63).setAngularDamping(1.61)
  );
  const hull = [];
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) hull.push(...outline(k, i).flat());
  }
  s.world.createCollider(
    R.ColliderDesc.convexHull(new Float32Array(hull)).setMass(2540).setFriction(0.891),
    body
  );
  const piece = (x, y, z, w, h, d, mass) => {
    s.world.createCollider(
      R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(x, y, z)
        .setMass(mass)
        .setFriction(0.815),
      body
    );
  };
  piece(0, 0.78, 2.35, 2.93, 0.158, 3.79, 232);
  if (cabin) {
    piece(0, 1.647, -0.628, 2.438, 1.718, 4.223, 508);
    piece(0, 2.527, -0.248, 2.67, 0.221, 3.496, 64);
    piece(0, 2.998, 0.227, 1.9, 0.964, 1.729, 119);
    piece(0, 3.937, 0.407, 2.59, 0.142, 2.096, 33);
  } else {
    piece(0, 1.473, -1.415, 2.542, 1.168, 1.916, 222);
    piece(0, 2.813, 0.343, 2.913, 0.121, 5.8, 87);
    for (let k of [-1, 1]) {
      piece(k * 1.391, 1.225, 1.306, 0.071, 0.886, 5.556, 44);
      piece(k * 1.371, 2.09, 2.97, 0.081, 1.451, 0.131, 9);
    }
  }
  const obj = { type: 'boat', body, home, yaw, launch: true, cabin, floatX: 1.319, floatZ: 3.046 };
  body.userData = obj;
  body.sleep();
  s.skiffs.push(obj);
}

function pilotHouse(m) {
  // Sloped wheelhouse glazing, opening ports and flying bridge.
  m.box(white, 0, 1.367, -0.897, 2.54, 1.294, 4.603);
  m.box(white, 0, 2.188, -0.226, 2.354, 0.791, 3.357);
  for (const k of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const z = 0.937 - j * 1.056;
      m.box(glass, 1.196 * k, 2.174, z, 0.073, 0.514, 1.003);
      m.tube(navy, 1.279 * k, 1.614, z - 0.785, 0.105, 0.021, 11, axis(0, 0, right));
    }
    m.box(glass, 0.584 * k, 2.153, -1.929, 1.079, 0.572, 0.083, axis(0.255));
    m.box(glass, 0.588 * k, 2.152, 1.454, 1.089, 0.566, 0.115);
    m.box(chrome, 1.214 * k, 1.834, 2.024, 0.079, 1.853, 0.096, axis(-0.207));
    m.rod(white, [1.219 * k, 1.327, 1.291], [1.114 * k, 2.493, 2.071], 0.087, 5);
    m.rod(chrome, [1.116 * k, 2.428, -0.764], [1.167 * k, 3.87, -0.307], 0.05, 6);
    m.rod(chrome, [1.104 * k, 2.392, 1.616], [1.137 * k, 3.864, 1.261], 0.045, 6);
  }
  m.box(white, 0, 2.537, -0.129, 2.709, 0.195, 3.868);
  m.box(white, 0, 2.777, 0.22, 2.164, 0.421, 1.768);
  m.box(0x567280, 0, 3.142, -0.579, 2.021, 0.436, 0.065, axis(0.289));
  m.box(white, 0, 3.914, 0.404, 2.534, 0.137, 2.09);
  m.tube(white, 0, 4.111, 0.446, 0.353, 0.285, 12);
  m.rod(chrome, [-0.906, 3.93, 0.661], [-0.97, 5.56, 1.22], 0.024, 5);
  m.box(navy, 0, 1.408, 1.459, 0.856, 1.03, 0.078);
}

function openLaunch(m) {
  m.box(white, 0, 1.467, -1.445, 2.566, 1.216, 1.956);
  m.box(glass, 0, 2.17, -2.387, 2.547, 0.969, 0.089, axis(0.211));
  for (const k of [-1, 1]) {
    m.box(glass, k * 1.292, 2.281, -1.489, 0.04, 0.922, 1.672);
    m.box(white, k * 1.34, 1.342, 1.477, 0.094, 0.92, 5.419);
    for (let j = 0; j < 5; j++) {
      const z = 2.984 - j * 1.356;
      m.tube(chrome, k * 1.362, 1.827, z, 0.044, 1.976, 7);
      m.box(oak, k * 0.977, 1.263, z, 0.437, 0.18, 1.171);
    }
    m.box(oak, k * 1.37, 1.839, 0.901, 0.132, 0.106, 6.485);
    m.ring(0xda5032, k * 1.452, 1.476, 1.995, 0.322, 0.102, axis(0, right), 16);
    m.tube(white, k * 0.739, 1.726, 4.068, 0.048, 1.689, 6);
  }
  m.box(white, 0, 1.408, 4.14, 2.791, 0.923, 0.096);
  m.box(navy, 0, 2.759, 0.314, 2.99, 0.163, 5.961);
  m.box(white, 0, 2.887, 0.372, 2.952, 0.075, 5.919);
  m.box(white, 0, 3.429, -1.959, 0.054, 1.226, 0.057);
  m.box(white, 0, 3.601, -1.958, 1.152, 0.076, 0.072);
  m.box(oak, 0, 0.375, 4.759, 2.806, 0.133, 0.849);
}

export function launchModel(scene, material, cabin) {
  const m = new Model();
  for (let j = 0; j < 3; j++) {
    const color = j === 0 ? 0x322c2c : j === 1 ? (cabin ? 0x264881 : 0x563f33) : white;
    for (const k of [-1, 1]) {
      const low = outline(k, j),
        high = outline(k, j + 1);
      for (let n = 1; n < high.length; n++) {
        m.face(color, low[n - 1], low[n], high[n], high[n - 1]);
        if (j !== 2) continue;
        m.rod(chrome, high[n - 1], high[n], 0.05, 6);
        const push = ([x, y, z]) => [x, y + 0.568, z];
        if (cabin || n > 3) {
          m.rod(chrome, push(high[n - 1]), push(high[n]), 0.037, 5);
          m.rod(chrome, high[n], push(high[n]), 0.035, 6);
        }
      }
      const other = outline(-k, j),
        above = outline(-k, j + 1),
        i = k < 0 ? 0 : high.length - 1;
      m.face(color, low[i], high[i], above[i], other[i]);
    }
  }
  const a = outline(-1, 3),
    b = outline(1, 3);
  for (let i = 1; i < a.length; i++) m.face(i < 3 ? oak : white, a[i - 1], b[i - 1], b[i], a[i]);
  for (const k of [-1, 1]) {
    for (const z of [-2.27, 0.092, 2.453]) {
      m.rod(chrome, [k * 1.548, 0.989, z], [k * 1.691, 0.775, z], 0.027, 6);
      m.tube(white, k * 1.679, 0.584, z, 0.129, 0.516, 8);
    }
  }
  if (cabin) pilotHouse(m);
  else openLaunch(m);
  return m.build(scene, material);
}
