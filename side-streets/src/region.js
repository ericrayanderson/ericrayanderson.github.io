import region from './mystic.json' with { type: 'json' };

export const tileSize = region.tile;
const index = (x) => Math.floor(x / tileSize);
const key = (i, j) => i * 1000 + j;

// Only the compact survey, roads and object locations span the whole map.
// Physics and drawing each keep their own working set around the player.
export class Region {
  constructor() {
    this.data = region;
    this.cells = new Map();
    this.active = new Set();
    for (const [i, j, ground, road, verge] of region.cells) {
      Object.assign(this.get(i, j), { ground, road, verge });
    }
    this.aprons = region.aprons.map((ring) => [ring]);
    for (const [i, poly] of this.aprons.entries()) {
      const [a, , b] = poly[0];
      const cell = this.get(index((a[0] + b[0]) * 0.5), index((a[1] + b[1]) * 0.5));
      cell.aprons.push(poly);
      if (i % 5 === 0) cell.slate.push(poly);
    }
    for (const kind of ['trees', 'shrubs', 'cottages']) {
      region[kind].forEach((entry) => {
        const cell = this.get(index(entry[0]), index(entry[1]));
        cell[kind].push(entry);
      });
    }
  }
  get(i, j) {
    const id = key(i, j);
    let cell = this.cells.get(id);
    if (!cell) {
      const x = (i + 0.5) * tileSize,
        z = (j + 0.5) * tileSize;
      cell = { i, j, x, z, trees: [], shrubs: [], cottages: [], homes: [], aprons: [], slate: [] };
      this.cells.set(id, cell);
    }
    return cell;
  }
  // Keep the parameters of fixed roadside objects. The separate fixed
  // body for each tile can be removed without disturbing its neighbors.
  fix(p, ...args) {
    const cell = this.get(index(p.x), index(p.z));
    (cell.boxes ??= []).push([p, ...args]);
  }
  shape(p, ...args) {
    const cell = this.get(index(p.x), index(p.z));
    (cell.shapes ??= []).push([p, ...args]);
  }
  at(p) {
    return this.cells.get(key(index(p.x), index(p.z)));
  }
  near(p, radius, visit) {
    const r = radius + tileSize * 0.5;
    const endI = index(p.x + r),
      endJ = index(p.z + r);
    for (let i = index(p.x - r); i <= endI; i++) {
      for (let j = index(p.z - r); j <= endJ; j++) {
        const cell = this.cells.get(key(i, j));
        if (cell && inRange(cell, p, radius)) visit(cell);
      }
    }
  }
}
export function inRange(cell, p, d) {
  const dx = Math.max(0, Math.abs(cell.x - p.x) - tileSize * 0.5);
  const dz = Math.max(0, Math.abs(cell.z - p.z) - tileSize * 0.5);
  return dx * dx + dz * dz <= d * d;
}
