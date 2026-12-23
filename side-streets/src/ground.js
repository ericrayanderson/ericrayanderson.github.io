import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import { v, clamp, distance, heading } from './math.js';
import { drape, elevation } from './elevation.js';
import { Model } from './model.js';

export const seaLevel = -0.46;

function inRing(x, z, ring) {
  let inArea = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [c, d] = ring[j];
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) inArea = !inArea;
  }
  return inArea;
}
function inPoly(p, poly) {
  let inside = false;
  for (const ring of poly) if (inRing(p.x, p.z, ring)) inside = !inside;
  return inside;
}
// A tiny spatial index avoids testing every driveway with every wheel.
function areaIndex(shapes) {
  const cells = new Map();
  for (const poly of shapes) {
    const box = new T.Box2().setFromPoints(poly[0].map(([x, y]) => new T.Vector2(x, y)));
    for (let x = Math.floor(box.min.x / 22); x <= Math.floor(box.max.x / 22); x++)
      for (let z = Math.floor(box.min.y / 22); z <= Math.floor(box.max.y / 22); z++) {
        const key = x * 1000 + z;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push({ box, poly });
      }
  }
  return (p) => {
    const nearby = cells.get(Math.floor(p.x / 22) * 1000 + Math.floor(p.z / 22));
    if (nearby)
      for (const { box, poly } of nearby)
        if (
          p.x >= box.min.x &&
          p.x <= box.max.x &&
          p.z >= box.min.y &&
          p.z <= box.max.y &&
          inPoly(p, poly)
        )
          return true;
    return false;
  };
}

function cap(shapes, y = 0, rim = false) {
  const xyz = [],
    index = [];
  for (const poly of shapes) {
    const rings = poly.map((r) => r.map(([x, z]) => new T.Vector2(x, z)));
    const triangles = T.ShapeUtils.triangulateShape(rings[0], rings.slice(1));
    let start = xyz.length / 3;
    for (const ring of rings) for (const p of ring) xyz.push(p.x, y, p.y);
    for (const [a, b, c] of triangles) index.push(start + a, start + c, start + b);
    if (!rim) continue;
    for (const ring of rings) {
      const count = ring.length,
        edge = xyz.length / 3;
      const sign = (T.ShapeUtils.isClockWise(ring) ? -1 : 1) * (ring === rings[0] ? 1 : -1);
      // A narrow, sloping apron under the water joins every shoreline edge.
      const out = (a, b) => new T.Vector2(b.y - a.y, a.x - b.x).normalize().multiplyScalar(sign);
      for (let i = 0; i < count; i++) {
        const p = ring[i],
          before = ring.at(i - 1),
          next = ring[(i + 1) % count];
        const n = out(before, p).add(out(p, next)).normalize();
        const reach = Math.min(2.8, 0.72 + Math.min(p.distanceTo(before), p.distanceTo(next)) * 0.4);
        xyz.push(p.x + n.x * reach, -1.6, p.y + n.y * reach);
        const j = (i + 1) % count;
        const sides = [start + i, start + j, edge + i, edge + i, start + j, edge + j];
        index.push(...(sign === 1 ? sides : sides.reverse()));
      }
      start += count;
    }
  }
  return { xyz: new Float32Array(xyz), index: new Uint32Array(index) };
}
export function coastalGround(s) {
  const g = s.geo;
  s.isLand = (p) => g.land.some((poly) => inPoly(p, poly));
  const drive = areaIndex(g.paving),
    sand = areaIndex(g.shore);
  s.isMarsh = areaIndex(g.marsh);
  s.groundAt = (p) =>
    s.net.onRoad(p) || drive(p) ? 'road' : sand(p) ? 'dirt' : s.isMarsh(p) ? 'marsh' : 'grass';
  s.terrain = drape(cap(g.land, 0, true));
  const d = R.ColliderDesc.trimesh(
    s.terrain.xyz,
    s.terrain.index,
    R.TriMeshFlags.FIX_INTERNAL_EDGES | R.TriMeshFlags.DELETE_DEGENERATE_TRIANGLES
  );
  const col = s.shape(v(), d, 0, 0.79);
  s.surfaces.set(col.handle, 'ground');
  const [x0, z0, x1, z1] = g.bounds;
  for (const x of [x0, x1]) s.fix(v(x, 4, (z0 + z1) / 2), [0.35, 22, z1 - z0]);
  for (const z of [z0, z1]) s.fix(v((x0 + x1) / 2, 4, z), [x1 - x0, 22, 0.35]);
}
// Group the land, lanes, driveways and paint in matching tiles. Every
// polygon emitted by drape lies within one 12 m survey cell, including
// its fan of triangles. The GPU can then skip entire blocks at once.
function flat(tiles, data, color) {
  const { xyz, index, layer, colors } = data.layer ? data : drape(data);
  const tint = new T.Color(color);
  const remap = new Int32Array(layer.length).fill(-1);
  const keys = new Int32Array(layer.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3;
    const key =
      Math.floor((xyz[a] + xyz[b] + xyz[c]) / 324) * 1000 +
      Math.floor((xyz[a + 2] + xyz[b + 2] + xyz[c + 2]) / 324);
    let tile = tiles.get(key);
    if (!tile) tiles.set(key, (tile = { pos: [], idx: [], rgb: [], y: [] }));
    for (let j = i; j < i + 3; j++) {
      const old = index[j],
        offset = old * 3;
      if (remap[old] < 0 || keys[old] !== key) {
        remap[old] = tile.y.length;
        keys[old] = key;
        tile.pos.push(xyz[offset], xyz[offset + 1], xyz[offset + 2]);
        tile.y.push(layer[old]);
        if (colors) tile.rgb.push(colors[offset], colors[offset + 1], colors[offset + 2]);
        else tile.rgb.push(tint.r, tint.g, tint.b);
      }
      tile.idx.push(remap[old]);
    }
  }
}
function terrainMesh(scene, mat, { pos, idx, rgb, y }) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setAttribute('surveyLayer', new T.Float32BufferAttribute(y, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // At the edge of the bank keep the top surface lit like the land.
  const norm = geo.attributes.normal;
  for (let i = 0; i < norm.count; i++)
    if (y[i] >= 0 && norm.getY(i) < 0.8) {
      const x = pos[i * 3],
        z = pos[i * 3 + 2],
        dx = elevation(x - 1, z) - elevation(x + 1, z),
        dz = elevation(x, z - 1) - elevation(x, z + 1);
      const l = 1 / Math.hypot(dx, 2, dz);
      norm.setXYZ(i, dx * l, 2 * l, dz * l);
    }
  geo.computeBoundingSphere();
  const mesh = new T.Mesh(geo, mat);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
function stripe(m, a, b, y, width, tint) {
  const yaw = heading(b.clone().sub(a)),
    len = distance(a, b);
  m.at(a, yaw).face(
    tint,
    [-width / 2, y, 0],
    [width / 2, y, 0],
    [width / 2, y, -len],
    [-width / 2, y, -len]
  );
}
function roadPaint(s, tiles) {
  const m = new Model();
  const white = 0xf1eee0,
    yellow = 0xffbe2a;
  const junction = (n) => n.edges.filter((e) => e.width >= 6).length > 2;
  const singles = new Set(['Duryea Drive', 'Mumford Cove Road', 'Colony Road', 'Island Avenue']);
  for (const edge of s.net.edges) {
    const { a, b, len, width, name, yaw } = edge;
    if (width < 6.05) continue;
    const double =
      width > 10 ||
      name === 'South Shore Avenue' ||
      (name === 'East Shore Avenue' && (a.z + b.z) * 0.5 > -210) ||
      (name === 'Beach Road' && a.x < 78) ||
      (name === 'West Shore Avenue' && a.z > 487);
    const x = a.x,
      z = a.z,
      dx = edge.dx / len,
      dz = edge.dz / len;
    const at = (t, side = 0) => v(x + t * dx - side * dz, 0, z + t * dz + side * dx);
    const lo = junction(a) ? Math.min(len, 5.11) : -0.022,
      hi = junction(b) ? len - 5.11 : len + 0.022;
    const paint = (left, right, side, w, col) => {
      if (right - left > 0.03) stripe(m, at(left, side), at(right, side), 0.036, w, col);
    };
    for (const k of [-1, 1]) {
      if (double) paint(lo, hi, 0.142 * k, 0.123, yellow);
      if (width > 7.1) paint(lo, hi, k * (width / 2 - 0.403), 0.119, white);
    }
    if (singles.has(name)) paint(lo, hi, 0, 0.125, 0xedb552);
    if (len > 34) {
      const p = at(len * 0.38, 0.84);
      m.at(p, yaw);
      m.tube(0x383b39, 0, 0.021, 0, 0.338, 0.013, 10);
      m.tube(0x57534c, 0, 0.029, 0, 0.294, 0.009, 10);
      for (let j = -2; j <= 2; j++) m.box(0x2e3432, j * 0.081, 0.037, 0, 0.018, 0.013, 0.399);
    }
  }
  for (const pt of s.crossings) {
    const { x, z, edge } = pt;
    m.at(v(x, 0, z), edge.yaw);
    const n = Math.round((edge.width - 0.8) / 0.909);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.914;
      m.face(
        white,
        [x - 0.234, 0.044, 1.472],
        [x + 0.234, 0.044, 1.472],
        [x + 0.234, 0.044, -1.472],
        [x - 0.234, 0.044, -1.472]
      );
    }
    for (let k of [-1, 1]) m.box(white, 0, 0.04, k * 1.526, edge.width - 0.63, 0.006, 0.105);
  }
  flat(tiles, { xyz: m.p, index: m.i, colors: m.c }, 0xffffff);
}

// A world-space wave pattern avoids the 'moving texture' effect when driving
// along the seawall. Match the reflected light to the afternoon sky.
function sound(scene) {
  const uniforms = { clock: { value: 0 } };
  const water = new T.Mesh(
    new T.PlaneGeometry(3600, 3600),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
      varying vec3 pos;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
      fragmentShader: `
      varying vec3 pos;
      uniform float clock;
      float ripple(vec2 p) {
        return sin(p.x*.78+p.y*1.4+sin(p.y*.82+clock))*cos(p.y*2.91-clock*.37);
      }
      void main(){
        vec3 view=normalize(cameraPosition-pos);
        float dist=length(pos-cameraPosition);
        vec2 p=pos.xz;
        float r1=ripple(vec2(p.x*.54+clock*.35,p.y*.47));
        float r2=ripple(vec2(p.y-clock*.6,p.x*1.7+r1));
        float wave=.068*r1+.032*r2+.026*sin(6.*p.y+4.*p.x+clock+r2*2.);
        vec3 n=normalize(vec3(.086*r2,1.,wave));
        float fresnel=pow(1.-clamp(dot(view,n),0.,1.),3.);
        vec3 sky=vec3(.33,.6,.72);
        vec3 color=mix(vec3(.014,.17,.218),vec3(.024,.088,.193),smoothstep(1.,50.,dist));
        color=mix(color,sky,.42*fresnel);
        float glint=max(dot(reflect(-view,n),normalize(vec3(-.62,.29,.71))),0.);
        color+=vec3(1.,.73,.44)*(pow(glint,145.)*.82+pow(glint,16.)*.23);
        color+=vec3(.49,.69,.66)*smoothstep(.089,.114,wave)*.42;
        color=mix(color,vec3(.82,.753,.62),smoothstep(72.,347.,dist)*.77);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = seaLevel;
  scene.add(water);
  return (t) => {
    uniforms.clock.value = t;
  };
}
export function drawCoast(s, scene, town) {
  const material = town.clone();
  material.onBeforeCompile = (shader) => {
    town.onBeforeCompile(shader);
    shader.vertexShader =
      'attribute float surveyLayer;\n' +
      shader.vertexShader.replace(
        'townPos=position;',
        'townPos=vec3(position.x,surveyLayer,position.z);'
      );
  };
  const tiles = new Map();
  flat(tiles, s.terrain, 0x77934e);
  flat(tiles, cap(s.geo.marsh, 0.003), 0x788444);
  flat(tiles, cap(s.geo.shore, 0.006), 0xd7bd8d);
  flat(tiles, cap(s.geo.paving, 0.009), 0xa39e8e);
  flat(tiles, cap(s.geo.verge, 0.012), 0x918977);
  flat(tiles, cap(s.geo.asphalt, 0.015), 0x676868);
  roadPaint(s, tiles);
  const meshes = [];
  for (const [key, tile] of tiles) {
    meshes.push(terrainMesh(scene, material, tile));
    tiles.delete(key);
  }
  const wave = sound(scene);
  return (time, p) => {
    wave(time);
    for (const mesh of meshes) {
      const { center, radius } = mesh.geometry.boundingSphere;
      mesh.visible = (p.x - center.x) ** 2 + (p.z - center.z) ** 2 < (344 + radius) ** 2;
    }
  };
}

// Estimate how much of a loose object is below the waterline. Force scales
// with displaced volume. Hollow objects trap different amounts of air.
const factors = {
  cushion: 0.14,
  ball: 0.52,
  cooler: 0.28,
  sofa: 0.26,
  chair: 0.11,
  table: 0.094,
  crate: 0.34,
  bin: 0.042,
  bench: 0.19,
  plank: 0.6,
  barrel: 0.32,
  tire: 0.039,
  parcel: 0.45,
  soda: 0.4,
};
export function floatObject(obj, body, p, dt) {
  const [w, h, d] = obj.dim,
    depth = seaLevel - (p.y - h * 0.5);
  if (depth <= 0 || p.y < -3) return;
  const immersion = clamp(depth / h, 0, 1),
    vel = body.linvel();
  const displaced = w * h * d * 1000 * (factors[obj.kind] ?? 0.025);
  const rise = Math.min(4, displaced / obj.mass) * 9.81;
  const impulse = immersion * obj.mass * dt;
  body.applyImpulse(v(-vel.x * 2.3, rise - vel.y * 4.5, -vel.z * 2.3).multiplyScalar(impulse), false);
  body.applyTorqueImpulse(
    v()
      .copy(body.angvel())
      .multiplyScalar(-impulse * 0.034),
    false
  );
}
