import * as T from 'three';
import { v, distance, vec } from './math.js';
import { Model, axis, shade } from './model.js';
const black = 0x20232f,
  iron = 0x646877,
  wood = 0xa36243,
  pine = 0xcd9263,
  white = 0xf6ebd1;
const rx = axis(Math.PI / 2),
  ry = axis(0, Math.PI / 2),
  rz = axis(0, 0, Math.PI / 2);
export function propModel(obj) {
  const m = new Model();
  const [w, h, d] = obj.dim || [];
  const b = (...args) => m.box(...args);
  const t = (...args) => m.tube(...args);
  switch (obj.kind) {
    case 'ball':
      m.blob(0xe55d21, 0, 0, 0, 0.122, 0.122, 0.122, undefined, 2);
      for (let q of [undefined, rx, ry]) m.ring(0x351d19, 0, 0, 0, 0.121, 0.0043, q, 24);
      for (let side of [-1, 1]) m.ring(0x351d19, 0, side * 0.075, 0, 0.0965, 0.0032, rx, 20);
      break;
    case 'parcel':
      b(0xd99b59, 0, 0, 0, w, h, d);
      b(0xefbe7b, 0, 0, 0, 0.089, h + 0.005, d + 0.005);
      b(white, 0.091, h / 2 + 0.004, 0.035, 0.21, 0.006, 0.135);
      for (let i = 0; i < 5; i++)
        b(black, 0.065 + 0.017 * i, h / 2 + 0.008, 0.063, 0.008, 0.003, 0.052);
      for (let side of [-1, 1]) {
        b(0xad6640, 0.122, 0, side * (d / 2 + 0.006), 0.122, 0.11, 0.011);
        b(black, 0, 0.01, side * (d / 2 + 0.004), 0.001, 0.13, 0.011);
      }
      break;
    case 'case':
      b(0x352f31, 0, 0, 0, w, h, d);
      b(0x917244, 0, 0, 0, w + 0.012, 0.019, d + 0.012);
      b(black, 0, 0.009, d / 2 + 0.04, 0.19, 0.024, 0.032);
      for (let side of [-1, 1]) {
        b(0xb49761, side * 0.19, 0, 0.222, 0.043, 0.071, 0.022);
        b(iron, side * 0.086, 0.009, 0.24, 0.018, 0.025, 0.054);
        b(0x716155, side * 0.23, 0.127, 0, 0.04, 0.011, d);
      }
      break;
    case 'crate':
      b(0x9b6545, 0, 0, 0, 0.88, 0.88, 0.88);
      for (let side of [-1, 1]) {
        for (let e of [-1, 1]) {
          b(pine, e * 0.409, side * 0.41, 0, 0.112, 0.1, 0.95);
          b(pine, e * 0.426, 0, side * 0.42, 0.085, 0.95, 0.095);
          b(pine, 0, e * 0.414, side * 0.433, 0.95, 0.103, 0.085);
        }
        b(0xc49060, 0, 0, side * 0.452, 0.121, 1.11, 0.042, axis(0, 0, 0.785));
        b(0xb88059, side * 0.449, 0, 0, 0.046, 1.09, 0.14, axis(0.785));
        b(0xc38b56, 0, side * 0.452, 0, 0.84, 0.047, 0.11);
      }
      break;
    case 'bin':
      b(0x24574a, 0, -0.478, 0, 0.59, 0.082, 0.67);
      for (let side of [-1, 1]) {
        b(0x24574a, 0.282 * side, 0.006, 0, 0.036, 0.89, 0.666);
        b(0x285849, 0, 0.006, 0.32 * side, 0.532, 0.89, 0.037);
        b(0x224d40, 0.291 * side, 0.398, 0, 0.052, 0.077, 0.671);
        b(0x224d40, 0, 0.398, side * 0.318, 0.57, 0.077, 0.051);
      }
      b(white, 0, 0.107, 0.342, 0.2, 0.24, 0.007);
      b(0x326d56, 0, 0.11, 0.35, 0.13, 0.041, 0.024, axis(0, 0, 0.6));
      break;
    case 'lid':
      b(0x487c5c, 0, 0, 0, 0.65, 0.07, 0.742);
      b(0x225042, 0, 0.04, 0.024, 0.37, 0.033, 0.61);
      b(0x21483e, 0, 0, -0.364, 0.521, 0.083, 0.102);
      b(black, 0, 0, 0.372, 0.279, 0.024, 0.031);
      break;
    case 'caster':
      t(black, 0, 0, 0, 0.109, 0.078, 12, rz);
      t(iron, 0, 0, 0, 0.048, 0.082, 8, rz);
      break;
    case 'soda':
      t(0xb12e21, 0, 0, 0, 0.046, 0.18);
      t(0xffcf4e, 0, 0.008, 0, 0.0465, 0.067);
      for (let side of [-1, 1]) t(0xbec7bd, 0, 0.088 * side, 0, 0.042, 0.013);
      break;
    case 'can':
      t(0xb2c8c6, 0, 0, 0, 0.144, 0.355);
      t(0xd55139, 0, 0, 0, 0.147, 0.234);
      for (let side of [-1, 1]) t(iron, 0, side * 0.171, 0, 0.15, 0.024);
      m.ring(iron, 0, 0.034, -0.033, 0.154, 0.009, axis(0.32));
      break;
    case 'pot':
      t(0xb6593d, 0, -0.087, 0, 0.142, 0.34, 9, undefined, 1.36);
      t(0xe48a5a, 0, 0.045, 0, 0.212, 0.074);
      t(0x5d422f, 0, 0.081, 0, 0.183, 0.025);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        m.blob(
          i % 2 ? 0x408050 : 0x728e45,
          0.113 * Math.sin(a),
          0.162,
          0.113 * Math.cos(a),
          0.088,
          0.18,
          0.073,
          axis(0, a, 0.61)
        );
      }
      break;
    case 'cone':
      b(0xfb6327, 0, -0.301, 0, 0.42, 0.077, 0.42);
      t(0xf9611f, 0, 0.018, 0, 0.178, 0.618, 10, undefined, 0.19);
      t(white, 0, 0.071, 0, 0.11, 0.113, 10, undefined, 0.75);
      t(black, 0, 0.325, 0, 0.023, 0.008, 9);
      break;
    case 'cooler':
      b(0xe45339, 0, -0.032, 0, 0.626, 0.369, 0.38);
      b(white, 0, 0.153, 0, 0.65, 0.112, 0.4);
      b(0xecdcb4, 0, 0.037, 0.192, 0.19, 0.07, 0.012);
      for (let side of [-1, 1]) b(black, side * 0.319, 0.015, 0, 0.043, 0.074, 0.192);
      break;
    case 'chair':
      b(0xac6c44, 0, -0.028, 0, 0.53, 0.09, 0.54);
      for (let x of [-0.217, 0.217])
        for (let z of [-0.209, 0.209])
          b(0x744737, x, z < 0 ? 0 : -0.266, z, 0.071, z < 0 ? 0.98 : 0.427, 0.074);
      for (let y of [0.115, 0.272, 0.419]) b(wood, 0, y, -0.225, 0.49, 0.112, 0.051);
      break;
    case 'stool':
      t(0xb64937, 0, 0.205, 0, 0.24, 0.105);
      t(iron, 0, -0.029, 0, 0.033, 0.37);
      t(iron, 0, -0.226, 0, 0.209, 0.063);
      break;
    case 'table':
    case 'bench': {
      const carmine = obj.kind === 'bench';
      b(carmine ? 0x895337 : 0xbf8a61, 0, h / 2 - 0.055, 0, w, 0.11, d);
      for (let s of [-1, 1]) {
        if (carmine) b(0xc48956, 0, h / 2 + 0.008, s * 0.15, w, 0.037, 0.236);
        for (let z of [-1, 1])
          b(
            carmine ? slateColor : wood,
            s * (w / 2 - 0.11),
            -0.05,
            z * (d / 2 - 0.11),
            0.1,
            h - 0.1,
            0.1
          );
      }
      break;
    }
    case 'sofa':
      b(0x7e4741, 0, -0.237, 0, 2.15, 0.33, 0.85);
      for (let s of [-1, 1]) {
        b(0xb36c54, s * 0.484, -0.042, 0.072, 0.93, 0.201, 0.68);
        b(0x9a5b4e, s * 0.49, 0.23, -0.317, 0.974, 0.46, 0.185, axis(-0.107));
        b(0xa26152, s * 0.988, 0.008, 0, 0.177, 0.367, 0.85);
      }
      break;
    case 'tire':
      m.ring(0x272831, 0, 0, 0, 0.259, 0.091, rx, 16);
      t(iron, 0, 0, 0, 0.208, 0.217, 12);
      for (let s of [-1, 1]) m.ring(black, 0, s * 0.076, 0, 0.273, 0.063, rx, 16);
      break;
    case 'barrel':
      t(0xc8523b, 0, 0, 0, 0.331, 0.962, 12);
      for (let y of [-0.458, -0.16, 0.16, 0.458]) t(0x773434, 0, y, 0, 0.348, 0.048, 12);
      t(iron, 0.181, 0.482, 0, 0.053, 0.028);
      break;
    case 'plank':
      b(pine, 0, 0, 0, w, h, d);
      break;
    case 'mailbox':
      b(pine, 0, -0.119, 0, 0.117, 1.045, 0.117);
      b(wood, 0, 0.244, 0.067, 0.124, 0.112, 0.72);
      b(0x2d404e, 0, 0.424, 0, 0.386, 0.263, 0.574);
      t(0x3e5060, 0, 0.449, 0, 0.194, 0.578, 10, rx);
      b(0x243042, 0, 0.413, 0.296, 0.35, 0.199, 0.035);
      b(0xded5bb, 0, 0.483, 0.322, 0.108, 0.037, 0.019);
      b(0xed4235, 0.204, 0.53, 0.068, 0.021, 0.274, 0.022);
      b(0xef4236, 0.204, 0.651, 0.145, 0.031, 0.092, 0.153);
      break;
    case 'sign':
      t(0x737a7c, 0, -0.217, 0, 0.045, 2.52, 6);
      t(white, 0, 1.065, 0, 0.44, 0.072, 8, axis(Math.PI / 2, Math.PI / 8));
      t(0xcf3832, 0, 1.065, 0.031, 0.404, 0.036, 8, axis(Math.PI / 2, Math.PI / 8));
      // Hand-built stencil avoids one text texture draw per sign.
      for (const [j, glyph] of [
        '111100111001111',
        '111010010010010',
        '111101101101111',
        '111101111100100',
      ].entries()) {
        for (let i = 0; i < 15; i++)
          if (glyph[i] === '1')
            b(
              white,
              (j - 1.5) * 0.143 + ((i % 3) - 1) * 0.035,
              1.065 + (0.076 - Math.floor(i / 3) * 0.038),
              0.055,
              0.036,
              0.04,
              0.012
            );
      }
      break;
    case 'hydrant':
      t(0xc13e2c, 0, -0.034, 0, 0.166, 0.769);
      for (let y of [-0.384, 0.241]) t(0xa33329, 0, y, 0, 0.213, 0.1);
      t(0xdc4531, 0, 0.08, 0, 0.118, 0.604, 8, rz);
      m.blob(0xd64833, 0, 0.283, 0, 0.202, 0.172, 0.202, undefined, 1);
      t(iron, 0, 0.437, 0, 0.064, 0.071, 6);
      break;
    case 'fence':
      for (let y of [-0.361, 0.326]) b(0x996748, 0, y, -0.033, 3, 0.113, 0.074);
      for (let i = 0; i < 14; i++) {
        let x = i * 0.212 - 1.378;
        b(i % 3 ? 0xc69565 : 0xb9885c, x, -0.021, 0.032, 0.185, 1.134, 0.068);
        b(0xd9ac74, x, 0.543, 0.032, 0.135, 0.135, 0.065, axis(0, 0, 0.785));
      }
      break;
    case 'glass': {
      b(0x74a8b8, 0, 0, 0, w, h, d);
      b(0xd7eee1, 0, 0, 0, 0.05, h, d + 0.024);
      b(0xd7eee1, 0, 0, 0, w, 0.047, d + 0.026);
      break;
    }
    case 'pump':
      b(0xe45734, 0, -0.519, 0, 1, 0.99, 0.74);
      b(0xe4d7b5, 0, 0.428, 0, 1.06, 1.074, 0.78);
      b(0xd6442b, 0, 0.94, 0, 1.1, 0.21, 0.79);
      for (let s of [-1, 1]) {
        b(black, 0, 0.49, s * 0.399, 0.837, 0.409, 0.034);
        b(0x91c39c, 0, 0.535, s * 0.42, 0.623, 0.14, 0.016);
        for (let x of [-0.21, 0, 0.21])
          b(x > 0 ? 0x619b36 : 0xe3b743, x, 0.13, s * 0.402, 0.145, 0.13, 0.026);
        m.ring(black, s * 0.49, -0.209, 0, 0.29, 0.031, ry, 12);
      }
      break;
  }
  return m;
}
const slateColor = 0x45414c;
function makeDoorModel(o) {
  const m = new Model(),
    w = o.width,
    h = o.height;
  if (o.kind === 'fridge') {
    m.box(0xe8e6d9, 0, 0, 0, w, h, 0.141);
    m.box(0x63686f, 0, 0.432, 0.075, w, 0.031, 0.021);
    m.box(0x85888c, 0.53, 0.074, 0.127, 0.052, 0.52, 0.088);
    m.box(0x85888c, 0.53, 0.687, 0.128, 0.052, 0.338, 0.081);
    m.box(0x2e8283, -0.386, 0.768, 0.084, 0.243, 0.065, 0.019);
    m.box(0xe8bc69, 0.014, -0.048, 0.082, 0.23, 0.346, 0.018, axis(0, 0, 0.11));
    m.tube(0xc04b3b, -0.014, 0.092, 0.092, 0.044, 0.021, 8, rx);
  } else if (o.garage) {
    m.box(0xd3cabb, 0, 0, 0, w, h, 0.12);
    for (let i = 0; i < 7; i++) m.box(0x9b9184, 0, h * (i / 7 - 0.48), 0, w, 0.035, 0.149);
    for (let side of [-1, 1]) {
      m.box(black, 0, -h * 0.31, side * 0.078, 0.51, 0.063, 0.043);
      for (let i = -2; i <= 2; i++)
        m.box(0x344b58, i * w * 0.181, h * 0.295, side * 0.069, w * 0.138, h * 0.138, 0.028);
    }
  } else {
    m.box(o.color || 0x336454, 0, 0, 0, w, h, 0.132);
    for (let side of [-1, 1]) {
      for (let j of [-1, 1])
        for (let k of [-1, 1]) {
          m.box(
            shade(o.color || 0x336454, 0.7),
            j * 0.239 * w,
            0.217 * h * k,
            side * 0.073,
            w * 0.39,
            0.93,
            0.031
          );
          m.box(o.color || 0x336454, j * 0.239 * w, 0.217 * h * k, side * 0.089, w * 0.33, 0.82, 0.022);
        }
      m.tube(0xf5c56c, w * 0.386, -0.13, side * 0.124, 0.067, 0.11, 8, rx);
    }
  }
  return m;
}
export function furniture(scene, sim, material, glass) {
  const lookup = new Map();
  for (let o of [...sim.objects, ...sim.doors, ...sim.parts]) {
    const key = [o.kind, o.dim, o.width, o.color].join('/');
    if (!lookup.has(key)) lookup.set(key, []);
    lookup.get(key).push(o);
  }
  const pools = [];
  for (let list of lookup.values()) {
    const o = list[0];
    const model = o.type === 'door' ? makeDoorModel(o) : propModel(o);
    const batch = new T.InstancedMesh(
      model.geometry(),
      o.kind === 'glass' ? glass : material,
      list.length
    );
    batch.castShadow = o.kind !== 'glass';
    batch.receiveShadow = true;
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(batch);
    pools.push({
      list,
      batch,
      max:
        o.kind === 'ball'
          ? 33
          : o.kind === 'fence' || o.type === 'door'
            ? 110
            : o.kind === 'sign'
              ? 96
              : 63,
    });
    for (let obj of list) {
      obj.pose = new T.Matrix4();
      obj.stationary = false;
      obj.cache = vec(obj.home);
    }
  }
  const scale = v(),
    rot = new T.Quaternion();
  return function sync(p, frustum, economy) {
    const sphere = new T.Sphere();
    for (let { list, batch, max } of pools) {
      let count = 0;
      for (let obj of list) {
        if (obj.removed || obj.stowed) continue;
        if (!obj.stationary || obj.garage || (!obj.body.isSleeping() && !obj.attached)) {
          obj.cache.copy(obj.body.translation());
          rot.copy(obj.body.rotation());
          scale.set(1, obj.garage ? Math.max(0.024, 1 - obj.fraction) : 1, 1);
          obj.pose.compose(obj.cache, rot, scale);
          obj.stationary = true;
        }
        const d = distance(obj.cache, p);
        if (d > max || (economy && d > 39 && max < 85 && obj.kind !== 'glass')) continue;
        if (d > 16) {
          sphere.set(obj.cache, obj.garage ? 4 : 2.15);
          if (!frustum.intersectsSphere(sphere)) continue;
        }
        batch.setMatrixAt(count++, obj.pose);
      }
      batch.count = count;
      batch.visible = count > 0;
      if (count) batch.instanceMatrix.needsUpdate = true;
    }
  };
}
