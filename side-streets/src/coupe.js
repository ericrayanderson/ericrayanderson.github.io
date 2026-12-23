import * as T from 'three';
import { distance } from './math.js';
import { Model, group, mesh, axis, labelTexture } from './model.js';
import { radius } from './vehicle.js';
const ivory = 0xffefc0,
  ink = 0x151b28,
  tire = 0x22232a,
  shadow = 0x0f121b;
const chrome = 0xcfccc0,
  dark = 0x4b505b,
  steel = 0x919a9b;
const rx = axis(Math.PI * 0.5),
  rz = axis(0, 0, Math.PI * 0.5),
  ry = axis(0, Math.PI * 0.5);
function wheelModel() {
  const m = new Model();
  m.tube(tire, 0, 0, 0, radius, 0.255, 24, rz);
  m.ring(0x2c2b2e, 0, 0, 0, 0.302, 0.057, ry, 24);
  for (let s of [-1, 1]) {
    m.tube(ink, s * 0.128, 0, 0, 0.23, 0.012, 20, rz);
    m.ring(chrome, s * 0.142, 0, 0, 0.216, 0.013, ry, 24);
    m.ring(dark, s * 0.144, 0, 0, 0.157, 0.014, ry, 16);
    m.ring(0x47444a, s * 0.129, 0, 0, 0.282, 0.005, ry, 20);
    m.tube(chrome, s * 0.157, 0, 0, 0.066, 0.042, 12, rz);
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4;
      m.box(steel, s * 0.141, Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0.022, 0.151, 0.047, axis(a));
      m.tube(dark, s * 0.18, Math.cos(a) * 0.043, Math.sin(a) * 0.043, 0.01, 0.015, 6, rz);
    }
  }
  return m.geometry();
}
// A tire 15 metres away needs a silhouette and a rotating hub, but
// the individual bolts and polished torus rings are below pixel size.
function streetWheel() {
  const m = new Model();
  m.tube(tire, 0, 0, 0, radius, 0.267, 16, rz);
  m.tube(steel, 0, 0, 0, 0.214, 0.285, 14, rz);
  m.tube(ink, 0, 0, 0, 0.189, 0.291, 14, rz);
  m.tube(chrome, 0, 0, 0, 0.068, 0.307, 9, rz);
  for (let j = 0; j < 5; j++) {
    const a = j * Math.PI * 0.4;
    m.box(steel, 0, 0.125 * Math.cos(a), 0.125 * Math.sin(a), 0.301, 0.155, 0.044, axis(a));
  }
  return m.geometry();
}
function bodyModels(cop) {
  const paint = new Model(),
    trim = new Model(),
    windows = new Model(),
    stripe = new Model();
  const W = 0xffffff;
  const stripeColor = cop ? 0x1d2434 : 0xffebbe;
  // Main shell, tapered hood and fastback roof.
  paint.box(W, 0, -0.077, 0, 1.53, 0.531, 4.71);
  trim.box(ink, 0, -0.31, 0, 1.79, 0.151, 3.99);
  // Recessed rear valance, differential and flexible mud guards.
  trim.tube(0x292c35, 0, -0.302, 1.468, 0.103, 1.62, 9, rz);
  trim.blob(0x34333c, 0, -0.308, 1.461, 0.19, 0.169, 0.205);
  for (const side of [-1, 1]) {
    trim.box(0x1d2128, side * 0.833, -0.402, 1.841, 0.224, 0.237, 0.033, axis(0.092));
    trim.box(0x42444b, side * 0.828, -0.491, 1.856, 0.203, 0.02, 0.017);
    trim.box(0x4a4142, side * 0.822, -0.327, 2.13, 0.16, 0.09, 0.37);
  }
  paint.box(W, 0, 0.135, 0, 1.915, 0.18, 4.72);
  paint.box(W, 0, 0.207, -1.64, 1.814, 0.096, 1.435, axis(-0.026));
  paint.box(W, 0, 0.204, 1.82, 1.82, 0.093, 1.09, axis(0.031));
  paint.box(W, 0, 0.766, 0.055, 1.542, 0.095, 1.129);
  trim.box(ink, 0, 0.24, 0.11, 1.74, 0.095, 2.36);
  windows.face(
    0x537487,
    [-0.873, 0.29, -1.067],
    [-0.748, 0.755, -0.504],
    [0.748, 0.755, -0.504],
    [0.873, 0.29, -1.067]
  );
  windows.face(
    0x385369,
    [-0.878, 0.273, 1.39],
    [0.878, 0.273, 1.39],
    [0.747, 0.743, 0.589],
    [-0.747, 0.743, 0.589]
  );
  for (let s of [-1, 1]) {
    let x = s * 0.916;
    paint.rod(W, [x, 0.211, -1.064], [s * 0.751, 0.76, -0.489], 0.044, 6);
    paint.rod(W, [s * 0.747, 0.766, -0.506], [s * 0.745, 0.769, 0.592], 0.053, 6);
    paint.face(
      W,
      ...(s === 1
        ? [
            [0.894, 0.247, 1.446],
            [0.882, 0.247, 0.811],
            [0.743, 0.76, 0.521],
            [0.752, 0.75, 0.621],
          ]
        : [
            [-0.752, 0.75, 0.621],
            [-0.743, 0.76, 0.521],
            [-0.882, 0.247, 0.811],
            [-0.894, 0.247, 1.446],
          ])
    );
    paint.rod(W, [s * 0.74, 0.76, 0.59], [s * 0.89, 0.24, 1.42], 0.074, 7);
    const sideGlass = [
      [s * 0.893, 0.265, -1.022],
      [s * 0.755, 0.74, -0.489],
      [s * 0.75, 0.74, 0.522],
      [s * 0.884, 0.268, 0.91],
    ];
    windows.face(0x294354, ...(s === 1 ? sideGlass : sideGlass.reverse()));
    trim.rod(steel, [s * 0.906, 0.264, -1.02], [s * 0.899, 0.264, 1.174], 0.025);
    trim.rod(ink, [s * 0.763, 0.74, 0.24], [s * 0.896, 0.25, 0.29], 0.029);
    trim.rod(chrome, [s * 0.921, 0.258, -1.051], [s * 0.769, 0.76, -0.48], 0.017);
    trim.rod(chrome, [s * 0.885, 0.257, 1.389], [s * 0.751, 0.754, 0.584], 0.017);
    trim.rod(steel, [s * 0.892, 0.227, -0.766], [s * 1.039, 0.335, -0.777], 0.029);
    paint.box(W, s * 1.052, 0.353, -0.785, 0.177, 0.126, 0.149, axis(0, 0.25 * s));
    trim.box(steel, s * 1.061, 0.356, -0.709, 0.134, 0.086, 0.017);
    // Wheel arches are cut out of the lower fenders.
    for (const end of [-1, 1]) {
      const center = end * 1.425;
      const arc = (t) => [s * 0.975, -0.239 + 0.419 * Math.sin(t), center - 0.438 * Math.cos(t)];
      for (let j = 0; j < 12; j++) {
        const z0 = arc((j * Math.PI) / 12),
          z1 = arc(((j + 1) * Math.PI) / 12);
        const pts = [[s * 0.975, 0.197, z0[2]], [s * 0.975, 0.197, z1[2]], z1, z0];
        paint.face(W, ...(s === 1 ? pts : pts.reverse()));
        trim.rod(steel, z0, z1, 0.016, 5);
      }
      trim.tube(shadow, s * 0.792, -0.221, center, 0.388, 0.063, 18, rz);
      paint.box(W, s * 0.862, -0.089, 2.122 * end, 0.223, 0.519, 0.501);
      trim.box(ink, s * 0.969, 0.129, 1.45 * end, 0.026, 0.027, 1.75);
      trim.box(chrome, s * 0.971, 0.162, 1.45 * end, 0.021, 0.014, 1.752);
      trim.box(end < 0 ? 0xfd9731 : 0xb4372b, s * 0.978, -0.066, 2.152 * end, 0.013, 0.063, 0.177);
    }
    paint.box(W, s * 0.86, -0.083, 0, 0.219, 0.513, 1.98);
    trim.box(ink, s * 0.967, -0.25, 0, 0.024, 0.077, 1.967);
    trim.box(chrome, s * 0.977, -0.203, 0, 0.013, 0.025, 1.969);
    trim.box(chrome, s * 0.989, 0.065, 0.481, 0.053, 0.04, 0.207);
    for (let z of [-0.866, 0.64]) trim.box(ink, s * 0.972, -0.017, z, 0.012, 0.448, 0.014);
    trim.box(ink, s * 0.974, -0.221, -0.113, 0.015, 0.025, 1.54);
    for (let j = 0; j < 3; j++)
      trim.box(ink, s * 0.977, -0.033, 0.742 + j * 0.063, 0.019, 0.128, 0.029, axis(0.38));
    if (cop) {
      trim.box(0xe7e4d6, s * 0.982, -0.031, -0.126, 0.015, 0.394, 1.45);
      trim.tube(0x92702e, s * 1.001, -0.023, -0.126, 0.149, 0.014, 6, rz);
    }
    // Split racing stripes follow the bodywork and roof.
    stripe.box(stripeColor, s * 0.151, 0.27, -1.696, 0.23, 0.012, 1.335, axis(-0.026));
    stripe.box(stripeColor, s * 0.151, 0.817, 0.051, 0.23, 0.009, 1.123);
    stripe.box(stripeColor, s * 0.151, 0.249, 1.861, 0.23, 0.012, 1.017, axis(0.031));
    stripe.box(stripeColor, s * 0.151, 0.19, 2.367, 0.23, 0.101, 0.013);
    stripe.box(stripeColor, s * 0.151, 0.166, -2.371, 0.23, 0.114, 0.018);
    // Trim, rear exhaust and front lamps.
    trim.tube(dark, s * 0.65, -0.35, 2.302, 0.084, 0.273, 12, rx);
    trim.tube(ink, s * 0.65, -0.35, 2.449, 0.067, 0.014, 12, rx);
    for (let z of [-2.374, 2.374]) {
      trim.box(ink, 0, -0.194, z, 1.937, 0.148, 0.089);
      trim.box(chrome, 0, -0.182, z * 1.018, 1.89, 0.101, 0.043);
      trim.box(dark, s * 0.464, -0.185, z * 1.026, 0.058, 0.223, 0.056);
    }
    trim.box(ink, 0, 0.024, -2.372, 1.902, 0.313, 0.063);
    trim.box(chrome, 0, 0.18, -2.387, 1.914, 0.034, 0.065);
    trim.box(chrome, 0, -0.119, -2.397, 1.928, 0.026, 0.058);
    for (let j = 0; j < 5; j++) trim.box(dark, 0, -0.081 + 0.051 * j, -2.411, 0.866, 0.012, 0.015);
    for (let x of [0.581, 0.824]) {
      trim.tube(steel, s * x, 0.031, -2.418, 0.119, 0.032, 16, rx);
      trim.tube(ivory, s * x, 0.031, -2.441, 0.095, 0.013, 16, rx);
    }
    trim.box(0xf3a22f, s * 0.686, -0.279, -2.374, 0.17, 0.069, 0.022);
    trim.box(ink, 0, 0.021, 2.383, 1.876, 0.245, 0.041);
    for (let j = 0; j < 3; j++) {
      trim.box(0x99212b, s * (0.451 + j * 0.168), 0.026, 2.417, 0.144, 0.143, 0.036);
    }
    trim.box(steel, s * 0.574, 0.183, 2.38, 0.706, 0.023, 0.016);
    for (let k = 0; k < 3; k++)
      trim.box(0xfb6e4e, s * (0.451 + k * 0.168), 0.064, 2.438, 0.126, 0.019, 0.006);
    trim.box(0xddd4b8, s * 0.314, -0.03, 2.41, 0.064, 0.083, 0.013);
    trim.box(dark, s * 0.421, 0.263, -1.089, 0.646, 0.021, 0.045);
    trim.box(ink, s * 0.38, 0.378, 0.56, 0.5, 0.552, 0.181, axis(-0.18));
    trim.box(ink, s * 0.39, 0.643, 0.62, 0.316, 0.177, 0.13);
  }

  trim.box(steel, 0, 0.045, 2.409, 0.184, 0.037, 0.031);
  trim.box(0x1c2133, 0, -0.2, 2.44, 0.394, 0.189, 0.036);
  if (cop) trim.box(ink, 0, 0.877, 0.018, 1.22, 0.075, 0.263);
  return [paint.geometry(), trim.geometry(), windows.geometry(), stripe.geometry()];
}
function interior(shell) {
  const lit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const m = new Model();
  m.box(0x1b1c25, 0, 0.286, -0.815, 1.772, 0.163, 0.375);
  m.box(0x613827, 0, 0.297, -0.606, 1.76, 0.139, 0.058);
  m.box(0xc7ad88, 0, 0.364, -0.603, 1.719, 0.008, 0.041);
  m.box(0x151c28, -0.376, 0.365, -0.681, 0.545, 0.195, 0.205);
  m.box(0x202733, -0.376, 0.461, -0.681, 0.512, 0.016, 0.202);
  m.box(0x161823, 0.056, 0.315, -0.569, 0.23, 0.073, 0.029);
  for (let j of [-1, 1]) m.tube(0xbeb8a9, 0.056 + j * 0.09, 0.316, -0.545, 0.02, 0.013, 9, rx);
  for (let j = 0; j < 4; j++) m.box(0x7ca589, 0.011 + j * 0.03, 0.314, -0.55, 0.015, 0.024, 0.007);
  for (let d of [-1, 1]) {
    m.tube(steel, -0.376 + d * 0.11, 0.367, -0.566, 0.086, 0.018, 24, rx);
    m.tube(0x121520, -0.376 + d * 0.11, 0.367, -0.551, 0.079, 0.015, 24, rx);
    for (let i = 0; i < 15; i++) {
      const a = i * 0.309 - 2.21;
      m.box(
        i > 11 ? 0xfb6325 : ivory,
        -0.376 + d * 0.11 + 0.063 * Math.sin(a),
        0.367 + 0.063 * Math.cos(a),
        -0.542,
        0.006,
        0.012,
        0.004,
        axis(0, 0, -a)
      );
    }
  }
  const dash = m.build(shell, lit, 0, 0, 0, false);
  const pivots = [];
  for (let side of [-1, 1]) {
    const dial = group(shell, -0.376 + side * 0.11, 0.367, -0.531);
    new Model().box(0xff5e27, 0, 0.025, 0, 0.006, 0.071, 0.006).build(dial, lit, 0, 0, 0, false);
    pivots.push(dial);
  }
  const hub = group(shell, -0.377, 0.317, -0.488);
  const steering = new Model();
  steering.ring(0x191923, 0, 0, 0, 0.151, 0.018, undefined, 36);
  steering.ring(0x4c3833, 0, 0, 0.004, 0.151, 0.012, undefined, 36);
  for (let j = 0; j < 3; j++) {
    const a = Math.PI + j * Math.PI * 0.66667;
    steering.box(
      0x716e68,
      0.088 * Math.sin(a),
      0.088 * Math.cos(a),
      0,
      0.031,
      0.129,
      0.014,
      axis(0, 0, -a)
    );
  }
  steering.tube(0x242630, 0, 0, 0, 0.045, 0.041, 12, rx);
  steering.tube(0xb6955e, 0, 0, 0.022, 0.021, 0.01, 10, rx);
  steering.build(hub, lit, 0, 0, 0, false);
  return (visible, c) => {
    hub.visible = dash.visible = !!visible;
    for (const p of pivots) p.visible = !!visible;
    if (!visible) return;
    hub.rotation.z = c.steer * 4.72;
    pivots[0].rotation.z = 2.21 - Math.abs(c.speed) * 0.087;
    pivots[1].rotation.z = 1.92 - 1.86 * Math.abs(c.engine) - 0.036 * Math.abs(c.speed);
  };
}

// Distant cars share the same rigid bodies as the full-detail models.
function lowCoupe() {
  const m = new Model();
  m.box(0xffffff, 0, -0.029, 0, 1.929, 0.566, 4.74);
  m.box(0xffffff, 0, 0.547, 0.053, 1.573, 0.476, 1.516);
  const t = new Model();
  t.box(0x343e51, 0, 0.491, 0.073, 1.618, 0.442, 1.663);
  t.box(ink, 0, -0.009, -2.388, 1.893, 0.301, 0.062);
  t.box(dark, 0, -0.069, 2.387, 1.813, 0.347, 0.056);
  for (let side of [-1, 1]) {
    t.box(0xeb4134, side * 0.63, 0, 2.429, 0.529, 0.138, 0.057);
    t.box(0xffebb5, side * 0.68, 0, -2.429, 0.404, 0.172, 0.057);
    for (let end of [-1, 1]) t.tube(ink, side * 0.876, -0.269, end * 1.425, 0.354, 0.262, 8, rz);
  }
  return [m.geometry(), t.geometry()];
}

function driverModel(color) {
  const m = new Model();
  m.blob(color, -0.38, 0.348, 0.237, 0.228, 0.222, 0.192, undefined, 1);
  m.blob(0xad6748, -0.38, 0.552, 0.137, 0.115, 0.144, 0.135, undefined, 1);
  m.blob(0x241d24, -0.38, 0.637, 0.177, 0.128, 0.103, 0.145, undefined, 1);
  m.blob(0x241e23, -0.38, 0.58, 0.219, 0.115, 0.117, 0.105);
  m.tube(0x232534, -0.38, 0.454, 0.153, 0.104, 0.053, 7);
  for (let i of [-1, 1]) {
    const x = -0.38 + i * 0.173;
    m.rod(color, [x, 0.413, 0.189], [x, 0.297, -0.086], 0.074);
    m.rod(color, [x, 0.297, -0.086], [x, 0.364, -0.389], 0.063);
    m.blob(0xaf6b42, x, 0.371, -0.425, 0.065, 0.064, 0.086);
  }
  return m.geometry();
}
export function carModels(scene, sim, mat) {
  const wheels = wheelModel(),
    midWheels = streetWheel();
  const [lowPaint, lowTrim] = lowCoupe();
  // Two draw calls for all the distant cars. Full models are built only
  // when they approach the player, including independently sprung wheels.
  const instanced = (geometry) => {
    const batch = new T.InstancedMesh(geometry, mat, sim.cars.length);
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.frustumCulled = false;
    batch.castShadow = batch.receiveShadow = true;
    scene.add(batch);
    return batch;
  };
  const bodies = instanced(lowPaint),
    trims = instanced(lowTrim);
  const tint = new T.Color(),
    pose = new T.Matrix4(),
    one = new T.Vector3(1, 1, 1);
  const bounds = new T.Sphere(new T.Vector3(), 3.15);
  const rotation = new T.Quaternion();
  const playerDriver = driverModel(0xc54321),
    otherDriver = driverModel(0x394457);
  const civil = bodyModels(false),
    patrol = bodyModels(true);
  const windowMat = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 90,
    specular: 0x718a95,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.533,
  });
  const plate = new T.MeshBasicMaterial({
    map: labelTexture(sim.geo ? 'GLP • 94' : 'BRR • 94', 0x283341, ivory, 2.45, 128),
  });
  const red = new T.MeshBasicMaterial({ color: 0xff3434 });
  const blue = new T.MeshBasicMaterial({ color: 0x298cff });
  const lit = new T.MeshBasicMaterial({ color: 0xfff4c5 });
  const cars = new Map();
  function buildCar(c) {
    const isCop = c.role === 'cop';
    const [paint, trim, glass, decal] = isCop ? patrol : civil;
    const mount = group(scene);
    const shell = group(mount);
    const paintMat = new T.MeshPhongMaterial({
      color: c.color,
      vertexColors: true,
      side: T.DoubleSide,
      shininess: 58,
      specular: 0x52555f,
    });
    mesh(shell, paint, paintMat);
    mesh(shell, trim, mat);
    // The player's racing stripes are easy to spot on a crowded block.
    if (c.role !== 'parked' && c.role !== 'traffic') mesh(shell, decal, mat);
    const windows = mesh(shell, glass, windowMat, 0, 0, 0, false);
    let dash;
    const cabin = (inside, car) => {
      if (inside) dash ??= interior(shell);
      dash?.(inside, car);
    };
    const driver = mesh(shell, otherDriver, mat);
    mesh(shell, new T.PlaneGeometry(0.347, 0.143), plate, 0, -0.199, 2.46, false);
    const brake = group(shell),
      head = group(shell),
      back = group(shell);
    const police = [];
    for (let side of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        mesh(
          brake,
          new T.BoxGeometry(0.135, 0.124, 0.009),
          red,
          side * (0.451 + j * 0.168),
          0.026,
          2.439,
          false
        );
      for (let x of [0.581, 0.824]) {
        mesh(head, new T.CircleGeometry(0.099, 16), lit, side * x, 0.031, -2.451, false).rotation.y =
          Math.PI;
      }
      mesh(back, new T.BoxGeometry(0.082, 0.12, 0.023), lit, side * 0.318, 0.027, 2.422, false);
      if (isCop)
        police.push(
          mesh(
            shell,
            new T.BoxGeometry(0.541, 0.132, 0.226),
            side < 0 ? red : blue,
            side * 0.304,
            0.962,
            0.018,
            false
          )
        );
    }
    const mounts = c.wheels.map(() => {
      const pivot = group(shell);
      return { pivot, rim: mesh(pivot, wheels, mat) };
    });
    const door = group(shell);
    mesh(door, new T.BoxGeometry(0.077, 0.429, 1.46), paintMat, 0, 0, 0.73);
    mesh(door, new T.BoxGeometry(0.063, 0.043, 0.26), mat, 0.039, 0.064, 1.21);
    const deck = group(shell, 0, 0.244, 1.421);
    mesh(deck, new T.BoxGeometry(1.586, 0.067, 0.92), paintMat, 0, 0.004, 0.46);
    return {
      mount,
      shell,
      c,
      paintMat,
      brake,
      head,
      back,
      police,
      mounts,
      door,
      deck,
      windows,
      cabin,
      driver,
    };
  }
  const beam = new T.SpotLight(0xffecba, 850, 33, 0.47, 0.57, 1.25);
  scene.add(beam);
  scene.add(beam.target);
  const siren = new T.PointLight(0xff3344, 26, 8, 1.5);
  scene.add(siren);

  return function sync(p, cockpit, economy, frustum) {
    let farCount = 0;
    beam.visible = false;
    siren.visible = false;
    for (const c of sim.cars) {
      const at = !c.inactive && c.body.translation();
      const d = at ? distance(at, p) : Infinity;
      if (d >= (c.role === 'cop' ? 47 : economy ? 22 : 32)) {
        if (cars.has(c)) cars.get(c).mount.visible = false;
        if (d > 112) continue;
        bounds.center.copy(at);
        if (d > 42 && frustum && !frustum.intersectsSphere(bounds)) continue;
        pose.compose(at, rotation.copy(c.body.rotation()), one);
        bodies.setMatrixAt(farCount, pose);
        bodies.setColorAt(farCount, tint.set(c.color));
        trims.setMatrixAt(farCount, pose);
        farCount++;
        continue;
      }
      if (!cars.has(c)) cars.set(c, buildCar(c));
      const { mount, paintMat, brake, head, back, police, mounts, door, deck, windows, cabin, driver } =
        cars.get(c);
      mount.visible = true;
      mount.position.copy(at);
      mount.quaternion.copy(c.body.rotation());
      paintMat.color.set(c.color);
      const inside = cockpit && sim.riding === c;
      windows.visible = !inside;
      cabin(inside, c);
      driver.visible = !inside && !!(c === sim.riding || c.role === 'cop' || c.traffic);
      driver.geometry = c === sim.riding ? playerDriver : otherDriver;
      brake.visible = driver.visible && c.braking;
      head.visible = c.lights || c.role === 'cop';
      back.visible = c.reverse && c === sim.riding;
      if (c.lights && c === sim.riding) {
        beam.position.set(0, 0.069, -2.56).applyQuaternion(mount.quaternion).add(at);
        beam.target.position.set(0, -0.95, -14).applyQuaternion(mount.quaternion).add(at);
        beam.visible = true;
      }
      for (let i = 0; i < police.length; i++) police[i].visible = Math.floor(sim.time * 8) % 2 === i;
      if (police.length && distance(at, p) < 25) {
        siren.visible = true;
        siren.position.copy(at);
        siren.position.y += 1.43;
        siren.color.set(Math.floor(sim.time * 8) % 2 === 0 ? 0xff1636 : 0x3475ff);
      }
      mounts.forEach(({ pivot, rim }, i) => {
        let w = c.wheels[i];
        pivot.position.set(w.x, 0.17 - w.travel, w.z);
        pivot.rotation.y = w.steer;
        rim.geometry = d < (economy ? 9 : 14) ? wheels : midWheels;
        rim.rotation.x = -w.spin;
      });
      door.visible = !!c.door;
      if (c.door) {
        door.position.set(c.doorSide * 0.973, -0.011, -0.821);
        door.rotation.y = c.doorSide * Math.sin(c.door * Math.PI) * 0.91;
      }
      deck.visible = !!c.trunk;
      if (c.trunk) deck.rotation.x = -Math.sin(c.trunk * Math.PI) * 1.08;
    }
    bodies.count = trims.count = farCount;
    if (farCount) {
      bodies.instanceMatrix.needsUpdate = trims.instanceMatrix.needsUpdate = true;
      bodies.instanceColor.needsUpdate = true;
    }
  };
}
