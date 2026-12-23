import { CoastMap } from './coastmap.js';
import { v, roads, clamp, distance } from './math.js';
import { places } from './neighborhood.js';

const bg = '#18252e',
  cement = '#384851',
  road = '#778087',
  gold = '#ffb331',
  teal = '#61e2ce',
  paper = '#fceac3';
const $ = (id) => document.getElementById(id);
function marker(ctx, p, size, c, shape = 'dot', angle = 0) {
  ctx.save();
  ctx.translate(p.x, p.z);
  ctx.rotate(angle);
  ctx.fillStyle = c;
  ctx.strokeStyle = '#14232a';
  ctx.lineWidth = size * 0.41;
  ctx.beginPath();
  if (shape === 'arrow') {
    ctx.moveTo(0, -size * 1.38);
    ctx.lineTo(size, size);
    ctx.lineTo(0, size * 0.57);
    ctx.lineTo(-size, size);
    ctx.closePath();
  } else if (shape === 'pin') {
    ctx.moveTo(0, -size);
    ctx.lineTo(size, 0);
    ctx.lineTo(0, size);
    ctx.lineTo(-size, 0);
    ctx.closePath();
  } else ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}
function streetMap(s) {
  const m = document.createElement('canvas');
  m.width = m.height = 1600;
  const ctx = m.getContext('2d');
  ctx.translate(800, 800);
  ctx.scale(5, 5);
  ctx.fillStyle = bg;
  ctx.fillRect(-160, -160, 320, 320);
  ctx.fillStyle = '#293d42';
  ctx.fillRect(-158, -158, 316, 316);
  for (let x of [-102, -34, 34, 102])
    for (let z of [-102, -34, 34, 102]) {
      ctx.fillStyle = x === -34 && Math.abs(z) === 34 ? '#38604d' : cement;
      ctx.fillRect(x - 25, z - 25, 50, 50);
    }
  for (let e of s.decor) {
    if (e.kind === 'roof') {
      ctx.fillStyle = '#53616a';
      ctx.fillRect(e.p.x - e.w * 0.5, e.p.z - e.d * 0.5, e.w, e.d);
    }
    if (e.kind === 'tree') {
      ctx.fillStyle = '#395945';
      ctx.beginPath();
      ctx.arc(e.p.x, e.p.z, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#477872';
  ctx.fillRect(-33.5, -46, 17, 28);
  for (let p of [
    [34, 43],
    [-102, 43],
    [102, -43],
    [-102, 111],
  ]) {
    ctx.fillStyle = '#566876';
    ctx.fillRect(p[0] - 15, p[1] - 8, 30, 16);
  }
  ctx.fillStyle = road;
  for (let r of roads) {
    ctx.fillRect(-158, r - 6, 316, 12);
    ctx.fillRect(r - 6, -158, 12, 316);
  }
  ctx.strokeStyle = '#a6a49b';
  ctx.lineWidth = 0.56;
  ctx.setLineDash([3, 3]);
  for (let r of roads) {
    ctx.beginPath();
    ctx.moveTo(r, -158);
    ctx.lineTo(r, 158);
    ctx.moveTo(-158, r);
    ctx.lineTo(158, r);
    ctx.stroke();
  }
  return m;
}
function placeName(s, p) {
  for (let loc of Object.values(places)) if (distance(loc, p) < 16) return loc.label;
  const rx = Math.round(p.x / 68),
    rz = Math.round(p.z / 68);
  return Math.abs(p.x - rx * 68) < Math.abs(p.z - rz * 68)
    ? ['Summit Way', 'Elm Avenue', 'Union Road', 'Ivy Street', 'Hillside Dr'][rx + 2]
    : ['Beacon Road', 'Birch Street', 'Glen Blvd', 'Orchard St', 'Mill Road'][rz + 2];
}
export class MapView {
  constructor(s) {
    this.s = s;
    if (s.geo) this.coast = new CoastMap(s, marker);
    else this.map = streetMap(s);
    this.radar = $('radar');
    if (!s.geo) this.radar.width = this.radar.height = 430;
    this.region = $('bigmap');
    this.last = -1;
  }
  draw(large = false) {
    if (this.coast) return this.coast.draw(large);
    const s = this.s,
      p = s.position();
    if (!large && s.time - this.last < 0.065) return;
    if (!large) this.last = s.time;
    const canvas = large ? this.region : this.radar;
    const ctx = canvas.getContext('2d'),
      r = canvas.width * 0.5;
    ctx.clearRect(0, 0, r * 2, r * 2);
    ctx.save();
    const radius = large ? 160 : s.riding ? 75 : 47;
    const scale = r / radius;
    ctx.translate(r, r);
    ctx.scale(scale, scale);
    if (!large) {
      ctx.rotate(s.yaw);
      ctx.translate(-p.x, -p.z);
    }
    ctx.fillStyle = bg;
    ctx.fillRect(-495, -495, 990, 990);
    ctx.drawImage(this.map, -160, -160, 320, 320);
    if (large) {
      for (const [key, loc] of Object.entries(places)) {
        const x = 34 + 68 * Math.floor(loc.x / 68),
          y = 34 + 68 * Math.floor(loc.z / 68);
        const text =
          { garage: 'Garage', shop: 'Market', court: 'Park', diner: 'Diner', tower: 'Tower' }[key] ||
          loc.label;
        const label = text.toUpperCase();
        ctx.font = '800 12.7px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#0d1826f5';
        const w = Math.min(58, ctx.measureText(label).width + 6);
        ctx.fillRect(x - w * 0.5, y - 8, w, 16);
        ctx.fillStyle = paper;
        ctx.fillText(label, x, y - 0.31, w - 4);
      }
    }
    const sized = large ? 4 : radius * 0.047;
    for (let c of s.cars)
      if (c !== s.riding && !c.inactive && c.role !== 'cop') {
        marker(ctx, c.body.translation(), sized * 0.59, c === s.own ? teal : '#c7ced2');
      }
    for (let c of s.cops)
      if (!c.inactive)
        marker(
          ctx,
          c.body.translation(),
          sized * 1.22,
          Math.floor(s.time * 5) % 2 === 0 ? '#ff4c48' : '#39a8ff'
        );
    if (s.goal && !s.goal.hide) {
      let aim = s.goal.point.clone();
      let d = distance(aim, p);
      if (!large && d > radius * 0.86)
        aim
          .sub(p)
          .multiplyScalar((radius * 0.86) / d)
          .add(p);
      if (d > 9) {
        ctx.lineWidth = sized * 0.46;
        ctx.strokeStyle = gold;
        ctx.setLineDash([sized * 1.55, sized * 0.74]);
        ctx.beginPath();
        ctx.moveTo(p.x, p.z);
        ctx.lineTo(aim.x, aim.z);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      marker(ctx, aim, sized * 1.66, gold, 'pin');
    }
    marker(ctx, p, sized * 1.54, '#ffffff', 'arrow', -s.yaw);
    ctx.restore();
    if (!large) {
      ctx.save();
      ctx.translate(r, r);
      ctx.rotate(s.yaw);
      ctx.translate(0, -r * 0.81);
      ctx.rotate(-s.yaw);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = paper;
      ctx.font = '900 34px "Barlow Condensed",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', 0, 0);
      ctx.restore();
      const label = placeName(s, p);
      if ($('street').textContent !== label) $('street').textContent = label;
    }
  }
  point(e) {
    if (this.coast) return this.coast.point(e);
    const r = this.region.getBoundingClientRect();
    const x = clamp(((e.clientX - r.left) / r.width) * 320 - 160, -154, 154);
    const z = clamp(((e.clientY - r.top) / r.height) * 320 - 160, -154, 154);
    return v(x, 0, z);
  }
}
