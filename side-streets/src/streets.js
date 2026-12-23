import { site, lift } from './elevation.js';
import { v, clamp, distance, heading, wrap } from './math.js';

export function shortStreet(name) {
  return name
    .replace(/ Avenue$/, ' Ave')
    .replace(/ Road$/, ' Rd')
    .replace(/ Street$/, ' St')
    .replace(/ Drive$/, ' Dr')
    .replace(/ Lane$/, ' Ln')
    .replace(/ Circle$/, ' Cir')
    .replace(/ Boulevard$/, ' Blvd')
    .replace(/ Place$/, ' Pl');
}

// A local metric street graph shared by tires, navigation, traffic and recovery.
// Every bend is a vertex. The road file keeps common junctions when simplified.
const size = 35;
const grid = (n) => Math.floor(n / size);
function project(p, e) {
  const t = clamp(((p.x - e.a.x) * e.dx + (p.z - e.a.z) * e.dz) / (e.len * e.len), 0, 1);
  const x = e.a.x + t * e.dx,
    z = e.a.z + t * e.dz;
  return { x, z, t, edge: e, dist: Math.hypot(p.x - x, p.z - z) };
}
const point = (p) => v(p.x, 0, p.z);
export class StreetNetwork {
  constructor(lines) {
    this.edges = [];
    this.nodes = [];
    this.cells = new Map();
    const lookup = new Map();
    const node = ([x, z]) => {
      const key = x + ',' + z;
      if (!lookup.has(key)) {
        const n = { x, z, id: this.nodes.length, edges: [] };
        lookup.set(key, n);
        this.nodes.push(n);
      }
      return lookup.get(key);
    };
    for (const [name, width, line] of lines) {
      let a = node(line[0]);
      for (const p of line.slice(1)) {
        const b = node(p);
        if (a === b) continue;
        const e = { a, b, dx: b.x - a.x, dz: b.z - a.z, len: distance(a, b), name, width };
        e.yaw = heading({ x: e.dx, z: e.dz });
        this.edges.push(e);
        a.edges.push(e);
        b.edges.push(e);
        for (let i = grid(Math.min(a.x, b.x) - 9); i <= grid(Math.max(a.x, b.x) + 9); i++) {
          for (let j = grid(Math.min(a.z, b.z) - 9); j <= grid(Math.max(a.z, b.z) + 9); j++) {
            const key = i * 1000 + j;
            if (!this.cells.has(key)) this.cells.set(key, []);
            this.cells.get(key).push(e);
          }
        }
        a = b;
      }
    }
  }
  local(p) {
    return this.cells.get(grid(p.x) * 1000 + grid(p.z)) || [];
  }
  onRoad(p) {
    for (const e of this.local(p)) {
      const t = clamp(((p.x - e.a.x) * e.dx + (p.z - e.a.z) * e.dz) / (e.len * e.len), 0, 1);
      if ((p.x - e.a.x - t * e.dx) ** 2 + (p.z - e.a.z - t * e.dz) ** 2 < (e.width * 0.5 + 0.25) ** 2)
        return true;
    }
    return false;
  }
  nearest(p, wide = false) {
    let match = null;
    const search = (edges) => {
      for (const e of edges) {
        if (wide && e.width < 6) continue;
        const q = project(p, e);
        if (!match || q.dist < match.dist) match = q;
      }
    };
    search(this.local(p));
    if (!match || match.dist > 9) search(this.edges);
    return match;
  }
  // A car crossing a side street can be closer to its centerline for a
  // few frames. At intersections prefer the street parallel to the car,
  // independent of which way the player has turned the camera.
  streetName(p, yaw, previous) {
    if (yaw == null) return this.nearest(p).edge.name;
    let name,
      best = Infinity;
    for (const edge of this.local(p)) {
      const { dist } = project(p, edge);
      if (dist > edge.width * 0.5 + 0.25) continue;
      const score = dist + 4 * Math.sin(edge.yaw - yaw) ** 2 - (edge.name === previous ? 1.4 : 0);
      if (score < best) {
        best = score;
        name = edge.name;
      }
    }
    return name ?? this.nearest(p).edge.name;
  }
  // Project start and finish to the actual segments so a destination halfway
  // down a block never sends the player to the next intersection and back.
  route(from, to, wide = false) {
    const a = this.nearest(from, wide),
      b = this.nearest(to, wide);
    if (a.edge === b.edge) return [point(a), point(b)];
    const cost = new Float64Array(this.nodes.length).fill(Infinity);
    const via = new Int32Array(cost.length).fill(-1);
    const queue = [];
    function offer(n, dist, parent = -1) {
      if (dist >= cost[n.id]) return;
      cost[n.id] = dist;
      via[n.id] = parent;
      const rank = dist + distance(n, b);
      let index = queue.length;
      while (index && queue[index - 1].rank < rank) index--;
      queue.splice(index, 0, { n, rank, dist });
    }
    for (const n of [a.edge.a, a.edge.b]) offer(n, distance(a, n));
    let best = Infinity,
      last = -1;
    while (queue.length) {
      const { n, rank, dist } = queue.pop();
      if (rank >= best) break;
      if (dist > cost[n.id]) continue;
      if (n === b.edge.a || n === b.edge.b) {
        best = rank;
        last = n.id;
        continue;
      }
      for (const e of n.edges) {
        if (wide && e.width < 6) continue;
        const step = e.a === n ? e.b : e.a;
        offer(step, dist + e.len, n.id);
      }
    }
    if (last === -1 && wide) return this.route(from, to);
    const out = [point(b)];
    while (last !== -1) {
      const n = this.nodes[last];
      if (distance(n, out[out.length - 1]) > 0.08) out.push(point(n));
      last = via[last];
    }
    if (distance(a, out[out.length - 1]) > 0.08) out.push(point(a));
    return out.reverse();
  }
  // Pick a clear piece of pavement near the recovery request. Prefer to
  // continue in the original direction where the street is wide enough.
  pullOff(p, yaw, clear) {
    const choices = [];
    for (const e of this.edges) {
      if (e.width < 6) continue;
      const near = project(p, e);
      if (near.dist > 120 && choices.length) continue;
      for (const off of [0, 7, -7, 17, -17]) {
        const t = clamp(near.t + off / e.len, 0, 1);
        const q = site(e.a.x + e.dx * t, 0.8, e.a.z + e.dz * t);
        const dir = Math.abs(wrap(e.yaw - yaw)) > Math.PI * 0.5 ? wrap(e.yaw + Math.PI) : e.yaw;
        choices.push({
          p: q,
          yaw: dir,
          score: distance(q, p) + (e.width < 7 ? 8 : 0) + Math.abs(wrap(dir - yaw)) * 3,
        });
      }
    }
    choices.sort((a, b) => a.score - b.score);
    return choices.find((o) => clear(o.p, o.yaw)) || choices[0];
  }
  // Cached by the map and the HUD. Walking at a site needs only a direct cue.
  directions(s) {
    const from = s.position(),
      to = s.goal?.point;
    if (!to || s.goal.hide || distance(from, to) < 28) return null;
    const d = this.last;
    if (d && distance(from, d.from) < 3.6 && distance(to, d.to) < 2 && s.time - d.at < 1.6) return d;
    const path = this.route(from, to).map(lift);
    if (!path.length) return null;
    let length = distance(from, path[0]) + distance(path.at(-1), to);
    for (let i = 1; i < path.length; i++) length += distance(path[i - 1], path[i]);
    return (this.last = { path, length, from, to: point(to), at: s.time });
  }
}
// Trace a closed circuit through named bends in road order, ease the sharp
// corners and offset the cars to their right. Drivers still use real tires.
export function circuitThrough(net, via, lane = 1.56) {
  const controls = via.map(([x, z]) => {
      const p = v(x, 0, z);
      const near = net.nearest(p, true);
      for (const node of [near.edge.a, near.edge.b]) if (distance(node, p) < 3.5) return point(node);
      return p;
    }),
    raw = [];
  for (let i = 0; i < controls.length; i++) {
    for (const p of net.route(controls[i], controls[(i + 1) % controls.length], true))
      if (raw.length === 0 || distance(raw.at(-1), p) > 0.35) raw.push(p);
  }
  if (distance(raw[0], raw.at(-1)) < 0.4) raw.pop();
  return samplePath(raw, () => lane, true);
}

// Open trips need no artificial connecting edge between the destination and
// the driveway. Sample a common distance interval for both speed and braking.
export function samplePath(raw, offset, closed = false) {
  const smooth = [];
  for (let i = 0; i < raw.length; i++) {
    const lane = offset(i);
    if (!closed && (i === 0 || i === raw.length - 1)) {
      const p = raw[i].clone(),
        d = i === 0 ? raw[1].clone().sub(p) : p.clone().sub(raw[i - 1]);
      d.normalize();
      p.x -= d.z * lane;
      p.z += d.x * lane;
      smooth.push(p);
      continue;
    }
    const p = raw[i],
      prev = raw.at(i - 1),
      next = raw[(i + 1) % raw.length];
    const a = p.clone().lerp(prev, Math.min(0.46, 8 / distance(prev, p)));
    const b = p.clone().lerp(next, Math.min(0.46, 8 / distance(next, p)));
    for (let j = 0; j <= 5; j++) {
      const f = j / 5,
        q = a.clone().lerp(p, f).lerp(p.clone().lerp(b, f), f);
      const tangent = p.clone().sub(a).normalize().lerp(b.clone().sub(p).normalize(), f).normalize();
      q.x -= tangent.z * lane;
      q.z += tangent.x * lane;
      if (!smooth.length || distance(q, smooth.at(-1)) > 0.05) smooth.push(q);
    }
  }
  const route = [];
  let remainder = 0;
  for (let i = 0; i < smooth.length - (closed ? 0 : 1); i++) {
    const p = smooth[i],
      q = smooth[(i + 1) % smooth.length],
      len = distance(p, q);
    while (remainder < len) {
      route.push(p.clone().lerp(q, remainder / len));
      remainder += 1.39;
    }
    remainder -= len;
  }
  if (!closed) {
    if (distance(route.at(-1), smooth.at(-1)) < 0.53) route.pop();
    route.push(smooth.at(-1));
  }
  return route;
}
