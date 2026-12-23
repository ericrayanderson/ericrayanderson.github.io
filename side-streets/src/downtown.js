import R from '@dimforge/rapier3d-compat';
import blocks from './blocks.json' with { type: 'json' };
import { v, random, local, clamp } from './math.js';
import { elevation } from './elevation.js';
import { shade } from './model.js';
import { landmark } from './landmarks.js';
import { frontages, faces } from './mainstreet.js';

const wood = [0xd7d0bd, 0xeee8d5, 0xc0c6c9, 0x91a1a4, 0xf4eedf, 0xc7bba4, 0x989995, 0xb1b39f];
const slate = [0x464b54, 0x605b55, 0x525454, 0x605b57];
const trim = 0xf5efdf;
// The floor of the mesh is extended into a sloping lot to avoid gaps.
// Coordinates are relative to a nearby point for stable tyre contacts.
export function historicDistrict(s) {
  s.townBuildings = new Map();
  for (const [id, x, z, positions, indices, outline] of blocks) {
    const featured = frontages[id];
    const randomize = random(id);
    const wall = featured?.wall ?? randomize.pick(wood);
    const roof = featured?.roof ?? randomize.pick(slate);
    const plan = [];
    for (let i = 0; i < outline.length; i += 3) {
      plan.push([x + outline[i] / 20, z + outline[i + 1] / 20, outline[i + 2] / 20]);
    }
    let low = Infinity,
      high = -Infinity;
    for (const [x, z] of plan) {
      const y = elevation(x, z);
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
    const grade = featured?.grade ?? (high + low) * 0.5;
    const site = landmark(s, v(x, grade, z), 0, featured ? 305 : 220);
    const points = [],
      p = new Float32Array(positions.length);
    for (let j = 0; j < p.length; j += 3) {
      const y = positions[j + 1] === 0 ? low - grade - 1.714 : positions[j + 1] / 20;
      p[j] = positions[j] / 20;
      p[j + 1] = y;
      p[j + 2] = positions[j + 2] / 20;
      points.push([p[j], y, p[j + 2]]);
    }
    s.region.shape(site.p, R.ColliderDesc.trimesh(p, new Uint32Array(indices)));
    (s.townOutlines ??= []).push(plan.map(([x, z]) => [x, z]));
    s.buildings++;
    s.townBuildings.set(id, site);
    site.plan = plan;
    site.wallColor = wall;
    site.detail((m) => {
      for (let k = 0; k < indices.length; k += 3) {
        const a = points[indices[k]],
          b = points[indices[k + 1]],
          c = points[indices[k + 2]];
        const nx = b[0] - a[0],
          nz = b[2] - a[2],
          ux = c[0] - a[0],
          uz = c[2] - a[2];
        const y = nz * ux - nx * uz;
        const u = (b[1] - a[1]) * uz - nz * (c[1] - a[1]);
        const w = nx * (c[1] - a[1]) - (b[1] - a[1]) * ux;
        const top = Math.abs(y) > 0.23 * Math.hypot(u, w);
        m.face(top ? roof : wall, a, b, c);
      }
    });
    for (let index = 0; index < plan.length; index++) {
      const [x0, z0, h] = plan[index],
        [x1, z1] = plan[(index + 1) % plan.length];
      const w = Math.hypot(x1 - x0, z1 - z0);
      if (w < 0.54) continue;
      const yaw = Math.atan2(z0 - z1, x1 - x0);
      const center = v((x0 + x1) * 0.5, grade, (z0 + z1) * 0.5);
      const at = local(center, yaw);
      const style = featured?.sides?.[index];
      if (style) {
        faces(site, style, at, yaw, w, h, wall);
      } else if (w > 1.6 && h > 1.95) {
        site.detail((m) => {
          m.at(center, yaw);
          sideWall(m, w, h, wall, random(id + index), featured);
        });
      }
    }
  }
}

// Four vertices per pane keep the hundreds of less prominent side and
// rear windows in the same draw call as their walls.
function sideWall(m, w, h, wall, rnd, style) {
  const glass = rnd.pick([0x435666, 0x40545f, 0x394854, 0x476273]);
  const frame = style?.trim ?? trim;
  const band = shade(wall, 0.69);
  const panel = (c, x, y, z, w, h) =>
    m.face(
      c,
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z]
    );
  const n = Math.max(1, Math.round(w / 3.24)),
    floors = clamp(Math.round(h / 3.27), 1, 5);
  if (h > 2.66) panel(frame, 0, h - 0.155, 0.069, w + 0.009, 0.155);
  panel(band, 0, 0.076, 0.063, w, 0.683);
  for (let f = 0; f < floors; f++) {
    const y = ((f + 0.539) * h) / floors;
    const height = Math.min((h / floors) * 0.578, 1.929);
    for (let j = 0; j < n; j++) {
      const x = w * ((j + 0.5) / n - 0.5),
        width = Math.min((w / n) * 0.45, 1.294);
      const door = w > 6.79 && !f && j === 1 && rnd() < 0.4;
      if (door) {
        panel(frame, x, 1.233, 0.09, 1.368, 2.492);
        panel(band, x, 1.173, 0.124, 1.169, 2.319);
        panel(glass, x, 1.663, 0.152, 0.771, 0.916);
      } else {
        panel(frame, x, y, 0.077, width + 0.189, height + 0.218);
        panel(glass, x, y, 0.103, width, height);
        panel(frame, x, y + 0.075, 0.16, width, 0.066);
      }
    }
  }
}
