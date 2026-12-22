import { Vector3, Quaternion } from 'three';
export const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const vec = (p) => v(p.x, p.y, p.z);
export const quat = (r) => new Quaternion(r.x, r.y, r.z, r.w);
export const up = v(0, 1, 0),
  down = v(0, -1, 0);
export const rotate = (a) => new Quaternion().setFromAxisAngle(up, a);
export const front = (a) => v(-Math.sin(a), 0, -Math.cos(a));
export const right = (a) => v(Math.cos(a), 0, -Math.sin(a));
export const heading = (p) => Math.atan2(-p.x, -p.z);
export const clamp = (n, a, b) => Math.min(b, Math.max(n, a));
export const mix = (a, b, k) => a + (b - a) * k;
export const damp = (a, b, s, dt) => mix(a, b, 1 - Math.exp(-s * dt));
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const shift = (p, x, y, z, yaw = 0) => v(x, y, z).applyAxisAngle(up, yaw).add(p);
export const local = (base, angle) => (x, y, z) => shift(base, x, y, z, angle);
export function random(seed = 3827) {
  const f = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  f.pick = (list) => list[Math.floor(f() * list.length)];
  f.range = (a, b) => mix(a, b, f());
  return f;
}
export const roads = [-136, -68, 0, 68, 136];
export const snap = (n) => clamp(Math.round(n / 68), -2, 2) * 68;
export function street(p) {
  return Math.min(Math.abs(snap(p.x) - p.x), Math.abs(snap(p.z) - p.z)) < 6.5;
}
export const spawn = v(21.25, 1, -14.65);
export const stepTime = 1 / 90;
