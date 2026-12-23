import { clamp, distance, v } from './math.js';
import { shortStreet } from './streets.js';
import { carYaw } from './vehicle.js';

const $ = (id) => document.getElementById(id);
const sea = '#122d40',
  shore = '#9f9a77',
  land = '#35574d',
  ink = '#0c1f2e',
  gold = '#ffbd43',
  cream = '#fff1ce',
  teal = '#78e7d4';
const center = { x: 1540, z: -1770 },
  fit = 3090,
  half = 3320;
const path = (ctx, points) => {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const p of points.slice(1)) ctx.lineTo(...p);
};
function polygon(ctx, shapes, color, stroke, w = 1) {
  ctx.fillStyle = color;
  for (const poly of shapes) {
    ctx.beginPath();
    for (const ring of poly) {
      ctx.moveTo(...ring[0]);
      for (let i = 1; i < ring.length; i++) ctx.lineTo(...ring[i]);
      ctx.closePath();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    ctx.fill('evenodd');
  }
}
// Keep a sharp neighborhood inset by the car and make the overview
// only on demand. A full-size atlas at radar resolution exceeds iOS's
// canvas memory budget. Reuse the same local canvas while travelling.
function baseMap(s, origin, extent, size, map = document.createElement('canvas')) {
  if (map.width !== size) map.width = map.height = size;
  const ctx = map.getContext('2d'),
    g = s.geo;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.scale(size / (2 * extent), size / (2 * extent));
  ctx.translate(extent - origin.x, extent - origin.z);
  const nearby = (x, z) => Math.abs(x - origin.x) < extent + 22 && Math.abs(z - origin.z) < extent + 22;
  const blocks = [g, { trees: [], cottages: s.townBlocks || [] }];
  s.region.near(origin, extent * 1.42, (c) => blocks.push(c));
  ctx.lineCap = ctx.lineJoin = 'round';
  polygon(ctx, g.coastline, land, '#1d4251', 39);
  polygon(ctx, g.coastline, land, '#386072', 11);
  polygon(ctx, g.shore, shore);
  polygon(ctx, g.marsh, '#5b734d');
  polygon(ctx, g.paving, '#5b6965');
  polygon(ctx, s.quay, '#5b6965');
  if (extent < 625)
    for (const block of blocks) if (block.aprons?.length) polygon(ctx, block.aprons, '#5b6965');
  for (const block of blocks)
    for (const [x, z, h] of block.trees) {
      if (!nearby(x, z)) continue;
      ctx.fillStyle = h > 9 ? '#233e3c99' : '#628064ba';
      ctx.beginPath();
      ctx.arc(x, z, h * 0.7, 0, 6.29);
      ctx.fill();
    }
  for (const [x, z, yaw, len, w] of s.piers) {
    ctx.save();
    ctx.translate(x, z);
    ctx.rotate(-yaw);
    ctx.fillStyle = '#b2a58c';
    ctx.fillRect(-w * 0.5, -len, w, len);
    ctx.restore();
  }
  path(ctx, g.boardwalk);
  ctx.lineWidth = 3.6;
  ctx.strokeStyle = '#cfb586';
  ctx.stroke();
  for (const block of blocks)
    for (const [x, z, yaw, w, d] of block.cottages) {
      if (!nearby(x, z)) continue;
      ctx.save();
      ctx.translate(x, z);
      ctx.rotate(-yaw);
      ctx.fillStyle = '#253942';
      ctx.fillRect(-w / 2 + 1, -d / 2 + 2, w, d);
      ctx.fillStyle = '#748683';
      ctx.fillRect(-w / 2, -d / 2, w, d);
      ctx.fillStyle = '#89958b';
      ctx.fillRect(-w / 2, -d / 2, w / 2, d);
      ctx.restore();
    }
  ctx.fillStyle = '#e9cda2';
  ctx.beginPath();
  for (let j = 0; j < 8; j++) {
    const r = ((j + 0.5) * Math.PI) / 4;
    ctx.lineTo(g.home[0] + 7.2 * Math.sin(r), g.home[1] + 7.2 * Math.cos(r));
  }
  ctx.fill();
  for (const [kind, [x, z, yaw, w, d]] of Object.entries(g.sites)) {
    ctx.save();
    ctx.translate(x, z);
    ctx.rotate(-yaw);
    if (kind === 'diner') {
      ctx.restore();
      continue;
    }
    ctx.fillStyle = '#58666a';
    ctx.fillRect(-w / 2, -d / 2, w, d);
    if (kind === 'court') {
      ctx.fillStyle = '#66a79d';
      ctx.fillRect(0.5, -12, 17, 28);
    } else if (kind !== 'yard') {
      ctx.fillStyle = '#bdad95';
      ctx.fillRect(-15, -17, 30, 16);
    }
    ctx.restore();
  }
  if (s.townOutlines)
    polygon(
      ctx,
      s.townOutlines.map((ring) => [ring]),
      '#acac96',
      '#415153',
      0.69
    );
  for (let edge of [true, false]) {
    for (const [, w, line] of g.roads) {
      path(ctx, line);
      ctx.lineWidth = edge ? w + 2.9 : w;
      ctx.strokeStyle = edge ? '#243e42' : w < 6 ? '#9c9e91' : w < 8 ? '#b4b8ac' : '#d5d2bb';
      ctx.stroke();
    }
  }
  ctx.restore();
  return map;
}

const names = {
  icecream: ['Drawbridge Ice Cream', -1, -0.4],
  mystic: ['Downtown Mystic', -1, 1.12],
  bridge: ['Drawbridge', 1, 1.76],
  fisherman: ['The Fisherman', -1, -1.73],
  esker: ['Esker Point Beach', 1, 0.35],
  noank: ['Noank', 1, -1.17],
  home: ['Home', 1, -1],
  garage: ['Torres Auto', -1, 0.2],
  shop: ['Lucky Mart', 1, 0.52],
  office: ['Bell Storage', -1, -0.71],
  court: ['Pinewood Park', -1, 1.46],
  island: ['Island Circle', -1, -0.73],
  casino: ['GLP Casino', 1, -0.88],
  main: ['Main Beach', -1, 0.32],
  south: ['South Beach', -1, 1.54],
  east: ['East Dock', 1, 0.35],
  point: ['Clubhouse Point', 1, -0.06],
  marina: ['Docks', -1, -1.56],
  lot: ['Freight Yard', -1, -1],
  lagoon: ['Lagoon', -1, 0.62],
};
export class CoastMap {
  constructor(s, marker) {
    this.s = s;
    this.mark = marker;
    this.inset = document.createElement('canvas');
    this.region = $('bigmap');
    this.radar = $('radar');
    this.region.width = this.region.height = 1024;
    this.radar.width = this.radar.height = 400;
    this.radius = fit;
    this.center = { ...center };
    this.last = -1;
    this.hits = [];
    this.gestures();
  }
  location(e) {
    const b = this.region.getBoundingClientRect();
    return { x: (e.clientX - b.left) / b.width, z: (e.clientY - b.top) / b.height };
  }
  point(e) {
    if (this.ignoreClick) return null;
    const f = this.location(e),
      map = this;
    const hit = this.hits.find(
      ({ x, z, w, h }) => Math.abs(f.x - x) < w / 2 + 0.009 && Math.abs(f.z - z) < h / 2 + 0.009
    );
    const p = hit
      ? v(hit.loc.x, 0, hit.loc.z)
      : v(map.center.x + (2 * f.x - 1) * map.radius, 0, map.center.z + (2 * f.z - 1) * map.radius);
    const s = this.s,
      [x0, z0, x1, z1] = s.geo.bounds;
    p.x = clamp(p.x, x0 + 3, x1 - 3);
    p.z = clamp(p.z, z0 + 3, z1 - 3);
    // An imprecise finger landing in the water still gets a usable waypoint.
    if (!s.isLand(p)) {
      const near = s.net.nearest(p);
      return v(near.x, 0, near.z);
    }
    if (hit) p.label = hit.loc.label;
    if (!hit) {
      const nearest = s.net.nearest(p);
      if (nearest.dist < Math.max(7, this.radius * 0.047)) return v(nearest.x, 0, nearest.z);
      for (const [x, z, a, w, d] of s.region.at(p)?.cottages?.length
        ? s.region.at(p).cottages
        : s.geo.cottages) {
        const dx = p.x - x,
          dz = p.z - z;
        if (
          Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < w / 2 &&
          Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < d / 2
        ) {
          return v(x + Math.sin(a) * (d / 2 + 1.097), 0, z + Math.cos(a) * (d / 2 + 1.097));
        }
      }
    }
    return p;
  }
  pan() {
    const r = fit - this.radius;
    this.center.x = clamp(this.center.x, center.x - r, center.x + r);
    this.center.z = clamp(this.center.z, center.z - r, center.z + r);
    this.draw(true);
  }
  zoom(amount, f = { x: 0.5, z: 0.5 }) {
    const r = clamp(this.radius * amount, 78, fit);
    this.center.x += (2 * f.x - 1) * (this.radius - r);
    this.center.z += (2 * f.z - 1) * (this.radius - r);
    this.radius = r;
    this.pan();
  }
  expand(state) {
    const btn = $('expandMap'),
      title = state ? 'Close large map' : 'Expand map';
    $('mapPanel').classList.toggle('expanded', state);
    btn.setAttribute('aria-label', title);
    btn.title = title;
    btn.setAttribute('aria-expanded', String(state));
    btn.querySelector('use').setAttribute('href', state ? '#ic-exitfull' : '#ic-full');
    if (!$('map').hidden) this.draw(true);
  }
  gestures() {
    const region = this.region,
      touches = new Map();
    let start = null,
      spread = 0;
    $('mapTools').hidden = false;
    $('expandMap').onclick = () => this.expand(!$('mapPanel').classList.contains('expanded'));
    $('zoomIn').onclick = () => this.zoom(0.55);
    $('zoomOut').onclick = () => this.zoom(1 / 0.55);
    $('zoomFit').onclick = () => this.zoom(30);
    $('zoomHere').onclick = () => {
      this.radius = 183;
      this.center = this.s.position();
      this.pan();
    };
    region.onwheel = (e) => {
      e.preventDefault();
      this.zoom(Math.exp(clamp(e.deltaY * 0.0018, -1, 1)), this.location(e));
    };
    region.onpointerdown = (e) => {
      this.ignoreClick = false;
      region.setPointerCapture(e.pointerId);
      const f = this.location(e);
      touches.set(e.pointerId, f);
      start = { ...f, center: { ...this.center } };
      if (touches.size === 2) {
        this.ignoreClick = true;
        const [a, b] = [...touches.values()];
        spread = distance(a, b);
      }
    };
    region.onpointermove = (e) => {
      if (!touches.has(e.pointerId)) return;
      const f = this.location(e);
      touches.set(e.pointerId, f);
      if (touches.size === 2) {
        const [a, b] = [...touches.values()],
          now = distance(a, b);
        if (now > 0.008 && spread > 0.008)
          this.zoom(spread / now, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
        spread = now;
        this.ignoreClick = true;
      } else if (start && (this.ignoreClick || distance(f, start) > 0.014)) {
        this.ignoreClick = true;
        this.center.x = start.center.x - 2 * (f.x - start.x) * this.radius;
        this.center.z = start.center.z - 2 * (f.z - start.z) * this.radius;
        this.pan();
      }
    };
    region.onpointerup = region.onpointercancel = (e) => {
      touches.delete(e.pointerId);
      start = null;
      if (touches.size === 1) start = { ...[...touches.values()][0], center: { ...this.center } };
    };
  }
  draw(large = false) {
    const s = this.s,
      p = s.position();
    if (!large && s.time - this.last < 0.06) return;
    // Time is paused on the map. A visit or a new route must invalidate
    // the radar immediately, even before the next simulation step.
    this.last = large ? -1 : s.time;
    const canvas = large ? this.region : this.radar;
    const ctx = canvas.getContext('2d'),
      r = canvas.width * 0.5;
    const focal = large ? this.center : p;
    const radius = large
      ? this.radius
      : s.riding
        ? clamp(89 + Math.abs(s.riding.speed) * 2.1, 89, 165)
        : 55;
    const scale = r / radius,
      size = (large ? 10 : 8) / scale;
    ctx.save();
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, r * 2, r * 2);
    ctx.translate(r, r);
    ctx.scale(scale, scale);
    if (!large) ctx.rotate(s.yaw);
    ctx.translate(-focal.x, -focal.z);
    if (radius > 268) {
      this.map ??= baseMap(s, center, half, 2208);
      ctx.drawImage(this.map, center.x - half, center.z - half, 2 * half, 2 * half);
    } else {
      const extent = 395;
      if (!this.anchor || distance(focal, this.anchor) > extent - radius - 15) {
        this.anchor = v(focal.x, 0, focal.z);
        baseMap(s, this.anchor, extent, 1024, this.inset);
      }
      ctx.drawImage(this.inset, this.anchor.x - extent, this.anchor.z - extent, extent * 2, extent * 2);
    }
    ctx.lineCap = ctx.lineJoin = 'round';
    const pathStyle = (pts, color, w) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].z);
      for (const q of pts.slice(1)) ctx.lineTo(q.x, q.z);
      ctx.lineWidth = w / scale;
      ctx.strokeStyle = color;
      ctx.stroke();
    };
    if (large && s.job === 'dash') {
      ctx.setLineDash([6 / scale, 8 / scale]);
      pathStyle(s.runPath, '#f5eec5', 4);
      ctx.setLineDash([]);
    }
    if (s.tour) {
      const { route, i, finish, destination } = s.tour;
      const line = destination
        ? route.slice(Math.min(i, finish), large ? finish + 1 : Math.min(finish + 1, i + 136))
        : large
          ? route
          : Array.from({ length: 136 }, (_, j) => route[(i + j) % route.length]);
      pathStyle(line, '#201e21af', large ? 12 : 10);
      pathStyle(line, gold, large ? 7 : 6);
      if (destination) this.mark(ctx, destination, size * 1.53, gold, 'pin');
    }
    for (const car of s.cars) {
      if (car === s.riding || car.inactive) continue;
      const own = car === s.own,
        cop = car.role === 'cop';
      if (!own && !cop && large && radius > 450) continue;
      this.mark(
        ctx,
        car.body.translation(),
        size * (own || cop ? 1.23 : 0.66),
        own ? teal : cop ? (s.time % 1 < 0.5 ? '#ef594e' : '#4499ff') : '#f7edcf'
      );
    }
    if (s.goal && !s.goal.hide) {
      const nav = s.net.directions(s),
        points = [p, ...(nav?.path || []), s.goal.point];
      if (distance(p, s.goal.point) > 5) {
        pathStyle(points, '#201e21af', large ? 14 : 10);
        pathStyle(points, gold, large ? 8 : 6);
      }
      let target = s.goal.point.clone();
      if (!large && distance(p, target) > radius * 0.86) {
        for (let j = 1; j < points.length; j++)
          if (distance(p, points[j]) >= radius * 0.86) {
            let a = points[j - 1].clone(),
              b = points[j].clone();
            for (let t = 0; t < 6; t++) {
              const mid = a.clone().lerp(b, 0.5);
              if (distance(p, mid) < radius * 0.86) a = mid;
              else b = mid;
            }
            target = a;
            break;
          }
      }
      this.mark(ctx, target, size * 1.54, gold, 'pin');
    }
    this.mark(ctx, p, size * (large ? 1.97 : 1.54), '#faf8f1', 'arrow', -s.yaw);
    ctx.restore();
    if (large) this.labels(ctx, scale, r);
    else {
      ctx.save();
      ctx.translate(r, r);
      ctx.rotate(s.yaw);
      ctx.translate(0, -r * 0.817);
      ctx.rotate(-s.yaw);
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = cream;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = '900 32px "Barlow Condensed",sans-serif';
      ctx.fillText('N', 0, 0);
      ctx.restore();
      const spot = Object.values(s.places).find((o) => distance(p, o) < 16);
      this.street = s.net.streetName(p, s.riding ? carYaw(s.riding) : null, this.street);
      const label = spot?.label ?? shortStreet(this.street);
      if ($('street').textContent !== label) $('street').textContent = label;
    }
  }
  labels(ctx, scale, r) {
    this.hits = [];
    const s = this.s;
    const px = (pos) => ({
      x: r + (pos.x - this.center.x) * scale,
      z: r + (pos.z - this.center.z) * scale,
    });
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (this.radius < 630) {
      const occupied = new Set();
      for (const e of [...s.net.edges].sort((a, b) => b.len - a.len)) {
        if (e.width < 6 || occupied.has(e.name) || e.len * scale < 95) continue;
        const { x, z } = px({ x: (e.a.x + e.b.x) / 2, z: (e.a.z + e.b.z) / 2 });
        if (Math.abs(x - r) > r - 40 || Math.abs(z - r) > r - 40) continue;
        const label = e.name
          .replace('Avenue', 'Ave')
          .replace('Street', 'St')
          .replace('Road', 'Rd')
          .replace('Drive', 'Dr');
        if (label.length * 11 > e.len * scale * 1.69) continue;
        ctx.save();
        ctx.translate(x, z);
        ctx.rotate(Math.atan(e.dz / e.dx));
        ctx.fillStyle = '#f6f5eb';
        ctx.strokeStyle = '#182938';
        ctx.lineWidth = 7;
        ctx.font = '700 24px "Barlow Condensed", sans-serif';
        ctx.strokeText(label, 0, -2);
        ctx.fillText(label, 0, -2);
        ctx.restore();
        occupied.add(e.name);
      }
    }
    const me = px(s.position()),
      end = s.goal ? px(s.goal.point) : null;
    const small = this.region.getBoundingClientRect().width < 343;
    ctx.font = '800 ' + (small ? 45 : 33) + 'px "Barlow Condensed",sans-serif';
    const used = [];
    for (const [key, [name, dx, dz]] of Object.entries(names)) {
      const loc = s.places[key],
        pt = px(loc);
      if (Math.abs(pt.x - r) > r || Math.abs(pt.z - r) > r) continue;
      if (this.radius > 717 && ['lot', 'marina', 'lagoon'].includes(key)) continue;
      if (
        this.radius > 1490 &&
        ![
          'home',
          'mystic',
          'icecream',
          'noank',
          'fisherman',
          'esker',
          'casino',
          'main',
          'south',
        ].includes(key)
      )
        continue;
      const short = {
        icecream: 'Ice Cream',
        mystic: 'Mystic',
        court: 'Park',
        garage: 'Torres',
        island: 'Island',
        office: 'Depot',
        shop: 'Market',
        casino: 'Casino',
        east: 'East Dock',
        point: 'Point',
      };
      const label = ((small && short[key]) || name).toUpperCase();
      const w = ctx.measureText(label).width + 27,
        h = small ? 53 : 45;
      let x = clamp(pt.x + dx * (w * 0.5 + 21), w * 0.5 + 11, r * 2 - w * 0.5 - 11);
      let z = clamp(pt.z + dz * (small ? 49 : 37), 30, r * 2 - 30);
      const overlaps = () =>
        used.some((u) => Math.abs(x - u.x) < (w + u.w) / 2 + 7 && Math.abs(z - u.z) < h + 7);
      for (let j = 0; j < 3 && overlaps(); j++) z += (dz < 0 ? -1 : 1) * (h + 8);
      if (overlaps() || z < 22 || z > 2 * r - 22) continue;
      used.push({ x, z, w });
      const color = [
        'icecream',
        'fisherman',
        'shop',
        'garage',
        'casino',
        'office',
        'court',
        'lot',
      ].includes(key)
        ? cream
        : teal;
      if (distance(pt, me) > 30 && (!end || distance(pt, end) > 28)) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.z);
        ctx.lineTo(x - dx * 0.4 * w, z);
        ctx.stroke();
        this.mark(ctx, pt, 8, color);
      }
      ctx.fillStyle = '#102433f0';
      ctx.beginPath();
      ctx.roundRect(x - w / 2, z - h / 2, w, h, 6);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillText(label, x, z - 0.5);
      this.hits.push({ loc, x: x / (2 * r), z: z / (2 * r), w: w / (2 * r), h: h / (2 * r) });
    }
    const measure = [500, 250, 100, 50, 25, 10].find((d) => d * scale <= 176);
    ctx.fillStyle = cream;
    ctx.fillRect(r - measure * scale * 0.5, r * 2 - 48, measure * scale, 4);
    ctx.textAlign = 'center';
    ctx.font = '600 24px "IBM Plex Mono",monospace';
    ctx.fillText(measure + ' m', r, r * 2 - 76);
    ctx.textAlign = 'center';
    this.mark(ctx, { x: 56, z: 62 }, 15, cream, 'arrow');
    ctx.fillText('N', 56, 105);
    ctx.restore();
    $('zoomIn').disabled = this.radius <= 78;
    $('zoomOut').disabled = $('zoomFit').disabled = this.radius >= fit;
  }
}
