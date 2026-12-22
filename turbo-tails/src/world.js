import * as T from "three";
import { box, ball, batch, cyl, mesh, rod, V, group } from "./art.js";
export const tracks = [
  [
    "Coral Coast",
    [
      [0, 0],
      [0, -39],
      [27, -83],
      [121, -98],
      [165, -58],
      [143, -12],
      [98, 14],
      [108, 61],
      [49, 89],
      [4, 46],
    ],
    0x168aff,
    0xafffff,
    0x8ed83d,
    0xff5541,
  ],
  [
    "Amber Ridge",
    [
      [0, 0],
      [0, -64],
      [54, -110],
      [123, -71],
      [174, -93],
      [215, -49],
      [176, 23],
      [116, 8],
      [80, 89],
      [9, 67],
    ],
    0xff7348,
    0xffedaf,
    0xffb84c,
    0x8541af,
  ],
  [
    "Moonlit Bay",
    [
      [0, 0],
      [0, -58],
      [57, -106],
      [98, -61],
      [75, -10],
      [128, 1],
      [175, -66],
      [216, -14],
      [186, 64],
      [91, 96],
      [52, 55],
      [6, 66],
    ],
    0x21174e,
    0xec95d9,
    0x50849a,
    0xfa3f9f,
  ],
];
export function makeWorld(scene, id) {
  let [name, points, sky, haze, grass, red] = tracks[id];
  let seed = 673;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let road = new T.CatmullRomCurve3(
    points.map(([x, z]) => new V(x, 0, z)),
    true,
  );
  road.arcLengthDivisions = 2400;
  // Round tight corners before offsetting the edges of the road.
  let coarse = road.getSpacedPoints(Math.ceil(road.getLength() / 2));
  coarse.pop();
  let smooth = coarse.map((_, i) => {
    let sum = new V(),
      total = 0;
    for (let j = -27; j <= 27; j++) {
      let weight = Math.exp((-j * j) / (id === 2 ? 162 : 106));
      sum.addScaledVector(
        coarse[(i + j + coarse.length) % coarse.length],
        weight,
      );
      total += weight;
    }
    return sum.multiplyScalar(1 / total);
  });
  let offset = smooth[0].clone(),
    heading = smooth[1].clone().sub(smooth.at(-1));
  road = new T.CatmullRomCurve3(
    smooth.map((p) =>
      p
        .sub(offset)
        .applyAxisAngle(new V(0, 1, 0), Math.atan2(heading.x, -heading.z)),
    ),
    true,
  );
  road.arcLengthDivisions = 3200;
  let length = road.getLength(),
    root = group(scene);
  let sample = (d) => road.getPointAt((((d / length) % 1) + 1) % 1);
  // Sample by arc length once, then interpolate for the physics and camera.
  let table = Array.from({ length: Math.ceil(length * 4) }, (_, i) => {
    let d = (i * length) / Math.ceil(length * 4),
      p = sample(d),
      t = sample(d + 0.2)
        .sub(sample(d - 0.2))
        .normalize();
    return { p, t };
  });
  function at(d, x = 0) {
    let f = ((((d / length) % 1) + 1) % 1) * table.length,
      j = Math.floor(f) % table.length;
    let A = table[j],
      B = table[(j + 1) % table.length];
    let a = A.p.clone().lerp(B.p, f % 1),
      t = A.t
        .clone()
        .lerp(B.t, f % 1)
        .normalize();

    a.x -= x * t.z;
    a.z += x * t.x;
    return { p: a, y: Math.atan2(-t.x, -t.z), t };
  }
  scene.fog = new T.FogExp2(haze, 0.006);
  let dome = mesh(
    root,
    new T.SphereGeometry(480, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: {
        topC: { value: new T.Color(sky) },
        bottomC: { value: new T.Color(haze) },
      },
      vertexShader:
        "varying float h;void main(){h=position.y/480.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying float h;uniform vec3 topC,bottomC;void main(){gl_FragColor=vec4(mix(bottomC,topC,pow(clamp(h*2.3,0.,1.),.65)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
  );
  let land = group(root);
  let gate = group(root);
  for (let s of [-1, 1]) {
    box(gate, 0x142541, s * 9.8, 3.65, 0, 0.9, 7.3, 0.86);
    for (let j = 0; j < 6; j++)
      box(gate, j % 2 ? red : 0xfff6df, s * 9.8, j + 0.56, 0, 1, 0.98, 1);
  }
  box(gate, 0x142541, 0, 7.24, 0, 20.6, 2.48, 0.89);
  for (let i = -16; i < 16; i++)
    for (let j = -1; j <= 1; j++) {
      box(
        gate,
        (i + j) % 2 ? 0x171e33 : 0xfdfdfd,
        i * 0.625 + 0.3125,
        7.24 + j * 0.625,
        0,
        0.625,
        0.625,
        0.93,
      );
    }
  batch(gate, true);
  let pads = [];
  for (let d = 114; d < length - 28; d += 161) {
    let x = pads.length % 2 ? -4 : 4,
      { p, y } = at(d, x);
    let pad = group(land, p.x, 0.028, p.z);
    pad.rotation.y = y;
    box(pad, 0xff6a0e, 0, 0, 0, 3.95, 0.02, 5.2);
    for (let j = -1; j <= 1; j++)
      for (let k of [-1, 1])
        box(
          pad,
          0xfff443,
          k * 0.88,
          0.024,
          j * 1.48,
          1.98,
          0.02,
          0.59,
        ).rotation.y = -k * 0.41;
    pads.push({ x, d });
  }
  box(land, [0x18cbdc, 0x61b9cb, 0x524fa3][id], 60, -1.3, 0, 790, 0.4, 790);
  let N = Math.ceil(length / 2) * 2;
  function band(l, r, h, color, y = h, start = 0, end = N) {
    let pos = [],
      col = [];
    for (let i = start; i < end; i++) {
      let coords = [
        [i, l, h],
        [i, r, y],
        [i + 1, r, y],
        [i, l, h],
        [i + 1, r, y],
        [i + 1, l, h],
      ];
      let rgb = new T.Color(typeof color === "function" ? color(i) : color);
      for (let [j, x, v] of coords) {
        let { p } = at((j / N) * length, x);
        pos.push(p.x, v, p.z);
        col.push(rgb.r, rgb.g, rgb.b);
      }
    }
    let geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    mesh(
      root,
      geo,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    );
  }
  band(-8, 8, 0, (i) =>
    id === 2
      ? i % 8 < 4
        ? 0x37375b
        : 0x39395e
      : i % 8 < 4
        ? 0x555e75
        : 0x586077,
  );
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 5; k++) {
      let { p, y } = at(
        (i / N) * length + k * 0.39,
        Math.sin(i * 34.7 + k * 52.3) * 7.6,
      );
      box(
        land,
        k % 2 ? 0x505970 : 0x697289,
        p.x,
        0.005,
        p.z,
        0.045,
        0.004,
        0.075 + k * 0.035,
      ).rotation.y = y;
    }
  }
  for (let s of [-1, 1]) {
    band(7.62 * s, 7.85 * s, 0.009, 0xfffce4);
    band(8 * s, 9.1 * s, 0.014, (i) => (i % 4 < 2 ? red : 0xfffcea));
    band(9.1 * s, 17 * s, 0, grass);
    band(17 * s, 21 * s, 0, 0xffdb8e, -1.4);
  }
  for (let i = 0; i < N; i += 6) {
    let { p, y } = at((i / N) * length);
    box(land, 0xf4f4da, p.x, 0.009, p.z, 0.155, 0.012, 2.2).rotation.y = y;
  }
  for (let i = -16; i < 16; i++)
    for (let j = 0; j < 3; j++)
      box(
        land,
        (i + j) % 2 ? 0x202035 : 0xffffff,
        i * 0.5 + 0.25,
        0.011,
        j * 0.5 - 1.25,
        0.5,
        0.012,
        0.5,
      );
  function palm(p, size) {
    let g = group(land, p.x, 0, p.z);
    g.scale.setScalar(size);
    g.rotation.y = rand() * 6;
    for (let i = 0; i < 7; i++)
      rod(
        g,
        i % 2 ? 0xa7572c : 0xbd6b34,
        [i * i * 0.018, i * 0.91, 0],
        [(i + 1) ** 2 * 0.018, (i + 1) * 0.91, 0],
        0.35 - i * 0.02,
        0.31 - i * 0.02,
        7,
      );
    for (let i = 0; i < 10; i++) {
      let branch = group(g, 0.88, 6.2, 0);
      branch.rotation.y = i * 2.4;
      branch.rotation.z = rand() * 0.7 - 0.23;
      let color = [0x17af5b, 0x69db35, 0x3ac637][i % 3];
      rod(branch, color, [0, 0, 0], [1.8, 0.62, 0], 0.14, 0.72, 4).scale.z =
        1.25;
      rod(branch, color, [1.8, 0.62, 0], [3.8, -0.38, 0], 0.72, 0, 4).scale.z =
        1.25;
    }
    for (let i = 0; i < 3; i++)
      ball(g, 0x804024, 0.65 + i * 0.32, 6, 0.25, 0.33, 0.4, 0.33, 6);
  }
  function tree(p, size) {
    let g = group(land, p.x, 0, p.z);
    g.scale.setScalar(size);
    cyl(g, 0x6c3646, 0, 2, 0, 0.28, 0.46, 4);
    for (let j = 0; j < 3; j++)
      cyl(
        g,
        (id == 1
          ? [0xec5521, 0xff9b00, 0xffc322]
          : [0x19426f, 0x267980, 0x3da3a3])[j],
        0,
        3 + j * 1.65,
        0,
        0,
        2.3 - j * 0.41,
        4,
        8,
      );
  }
  for (let i = 0; i < N; i += 4) {
    let d = (i / N) * length;
    for (let s of [-1, 1]) {
      let { p, y } = at(d, s * (14 + rand() * 2.5));
      if (rand() < 0.39) (id ? tree : palm)(p, 0.65 + rand() * 0.95);
      else
        ball(
          land,
          id == 1 ? 0xd56030 : 0x4ebf46,
          p.x,
          0.25,
          p.z,
          2.5,
          1.4,
          2,
          7,
        );
      let a = at(d),
        b = at(d + 9),
        turn = Math.sin(b.y - a.y);
      if (turn * s > 0.135) {
        let { p: q, y: r } = at(d, s * 12.8);
        let sign = group(land, q.x, 0, q.z);
        sign.rotation.y = r - s * 0.22;
        box(sign, 0x253044, 0, 0.9, 0, 0.16, 1.8, 0.18);
        box(sign, 0x192239, 0, 1.7, 0, 2.5, 1.3, 0.16, 0.06);
        for (let j of [-1, 1])
          for (let k of [-1, 1])
            box(
              sign,
              0xffcf05,
              j * 0.48,
              1.7 + k * 0.25,
              0.092,
              0.74,
              0.27,
              0.03,
            ).rotation.z = s * k * 0.75;
      }
      if (i % 16 === 0) {
        let { p: q, y: r } = at(d, s * 12.3);
        let flag = group(land, q.x, 0, q.z);
        flag.rotation.y = r;
        cyl(flag, 0xf7f6ec, 0, 2, 0, 0.047, 0.07, 4.2);
        box(flag, i % 24 ? red : 0xffbe14, 0, 3, 0, 0.83, 2.3, 0.07);
        for (let k = -1; k <= 1; k++)
          box(flag, 0xffffff, 0, 3 + k * 0.38, 0, 0.84, 0.16, 0.08).rotation.z =
            0.35;
      }
    }
  }
  for (let i = 0; i < 47; i++) {
    let a = rand() * 6.29,
      x = 87 + 205 * Math.sin(a),
      z = 209 * Math.cos(a),
      h = 8 + rand() * 32;
    cyl(
      land,
      id == 1 ? 0xb94433 : 0x339cb0,
      x,
      h * 0.44 - 3,
      z,
      rand() * 12 + 4,
      32,
      h,
      8,
    );
  }
  for (let i = 0; i < 54; i++) {
    let a = i * 2.4,
      x = 90 + 207 * Math.cos(a),
      z = 211 * Math.sin(a),
      y = 18 + rand() * 63;
    for (let j = -2; j <= 2; j++)
      ball(
        land,
        id == 2 ? 0xdf99de : 0xffffff,
        x + j * 9,
        y + rand() * 4,
        z,
        13,
        rand() * 8 + 5,
        10,
        8,
      );
  }
  if (id === 1) {
    for (let i = 0; i < 10; i++) {
      let a = i * 2.4,
        g = group(land, 80 + 139 * Math.cos(a), 28 + i * 3, 149 * Math.sin(a));
      let tint = i % 2 ? 0xed4059 : 0x19bebe;
      ball(g, tint, 0, 0, 0, 7, 8, 7, 14);
      cyl(g, 0xffeaaf, 0, 0, 0, 7.12, 7.12, 3.5, 14);
      cyl(g, tint, 0, -7, 0, 5.8, 1.5, 5, 14);
      box(g, 0x63332b, 0, -11, 0, 2.4, 2.2, 2.4);
    }
  } else {
    let tower = group(land, -18, -1, -87);
    ball(tower, grass, 0, 0, 0, 10, 4, 10);
    for (let i = 0; i < 5; i++)
      cyl(
        tower,
        i % 2 ? red : 0xfffdea,
        0,
        5 + i * 4,
        0,
        3 - i * 0.25,
        3.25 - i * 0.25,
        4,
      );
    cyl(tower, 0x213552, 0, 23, 0, 3, 3, 0.7);
    cyl(tower, 0xffd131, 0, 25, 0, 1.7, 1.7, 3);
    cyl(tower, red, 0, 27, 0, 0.15, 3, 2);
  }
  if (id === 2) {
    let stars = new T.BufferGeometry(),
      positions = [];
    for (let i = 0; i < 1000; i++) {
      let v = new V(rand() - 0.5, rand() * 0.6, rand() - 0.5)
        .normalize()
        .multiplyScalar(410);
      positions.push(v.x, v.y, v.z);
    }
    stars.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    dome.add(
      new T.Points(
        stars,
        new T.PointsMaterial({ size: 1.9, color: 0xffffff, fog: false }),
      ),
    );
    ball(
      dome,
      new T.MeshBasicMaterial({ color: 0xfffbd7, fog: false }),
      -48,
      71,
      -278,
      22,
      22,
      22,
      32,
    );
  }
  batch(land, true);
  let items = [];
  for (let d = 42; d < length - 30; d += 84)
    for (let x of [-5, 0, 5]) {
      let { p } = at(d, x),
        g = group(root, p.x, 1, p.z);
      box(g, 0x00e0fa, 0, 0, 0, 1.32, 1.32, 1.32, 0.17);
      for (let j = 0; j < 4; j++) {
        let side = group(g);
        side.rotation.y = (j * Math.PI) / 2;
        box(side, 0x115893, 0, 0, 0.655, 1.08, 1.08, 0.025, 0.01);
        for (let s of [-1, 1])
          box(
            side,
            0xffff42,
            s * 0.1,
            s * 0.17,
            0.685,
            0.23,
            0.6,
            0.03,
          ).rotation.z = -0.54;
        box(side, 0xffff42, 0, 0, 0.685, 0.5, 0.12, 0.03);
      }
      batch(g, true);
      items.push({ g, x, d, ready: 0 });
    }
  return { root, at, length, items, dome, name, pads, gate };
}
