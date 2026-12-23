import R from '@dimforge/rapier3d-compat';
import { v, local, rotate } from './math.js';
import { site, roadRotation } from './elevation.js';
import { seatPlayer, playerShape } from './player.js';
import { resetCar } from './vehicle.js';
import { selectJob, objective } from './jobs.js';

// A starting view on foot, plus an unoccupied parking space alongside it.
// Keep direction pins at entrances, independent of these starting views.
export const stops = [
  ['casino', 'GLP Casino', 'Beach Road'],
  ['esker', 'Esker Point Beach', 'Palmer Cove'],
  ['fisherman', 'The Fisherman', 'Restaurant'],
  ['mystic', 'Downtown Mystic', 'West Main St'],
  ['icecream', 'Ice Cream', 'West landing'],
  ['bridge', 'Drawbridge', 'East landing'],
];
export function placeRoute(s, key) {
  const loc = s.places[key];
  const p = site(loc.x, 0, loc.z);
  p.label = loc.label;
  s.select('roam');
  s.pin = p;
  s.goal = objective(s);
  s.notify('Route to ' + loc.label);
}

export function visitPoses(s, key) {
  const lot = local(v(717.2, 0, -607.4), 0.464);
  const fisher = local(v(688.9, 0, -580.2), 0.4515);
  const destinations = {
    casino: [
      s.casino.pt(0.1, 0, 23.762),
      s.casino.yaw,
      s.casino.pt(-4.244, 0, 26.319),
      s.casino.yaw - 0.115,
    ],
    esker: [v(762.745, 0, -544.194), -2.233, v(715.7, 0, -529.8), 0.449],
    fisherman: [fisher(27, 0, 5.816), 1.582, lot(1.57, 0, 0.197), Math.PI + 0.464],
    mystic: [v(3284.71, 0, -4312.94), -1.807, v(3286.98, 0, -4310.56), 1.55],
    icecream: [v(3336.54, 0, -4311.27), -0.579, v(3322.484, 0, -4309.856), 1.551],
    bridge: [v(3413.236, 0, -4302.905), 1.634, v(3455.514, 0, -4315.637), 0.987],
  };
  const [player, yaw, car, angle] = destinations[key];
  return { player: site(player.x, 1.064, player.z), yaw, car: site(car.x, 0.659, car.z), angle };
}
export function visitRule(s) {
  if (s.heat) return 'Lose the patrol before visiting.';
  if (s.held || s.own.cargo) return 'Put down your item and empty your trunk first.';
  if (s.riding && s.riding !== s.own) return 'Step out of the borrowed car first.';
  if (s.sitting) return 'Stand up before visiting.';
  return '';
}

export function visit(s, key) {
  if (!s.geo || !stops.some(([id]) => key === id)) return false;
  const reason = visitRule(s);
  if (reason) {
    s.notify(reason);
    return false;
  }
  const { player, yaw, car, angle } = visitPoses(s, key);
  // A visitor can have moved a prop, or left another car in this space.
  // Never teleport them into an occupied space or displace its contents.
  const clear = (c) =>
    c.parent()?.handle !== s.player.handle && c.parent()?.handle !== s.own.body.handle && c.isEnabled();
  const occupied = (p, q, hull) =>
    s.world.intersectionWithShape(p, q, hull, undefined, undefined, undefined, undefined, clear);
  const road = roadRotation(car, angle);
  if (
    occupied(player, rotate(0), playerShape) ||
    occupied(car, road, new R.Cuboid(1.017, 0.453, 2.405))
  ) {
    s.notify('Space occupied. Try Directions.', 3);
    return false;
  }
  s.tour = null;
  if (s.riding) seatPlayer(s, null);
  resetCar(s.own, car, angle);
  s.own.body.setRotation(road, true);
  s.own.door = s.own.trunk = 0;
  s.player.setTranslation(player, true);
  s.player.setLinvel(v(), true);
  s.facing = s.yaw = yaw;
  s.pitch = key === 'icecream' ? -0.175 : key === 'mystic' ? -0.032 : 0.073;
  s.nearCamera = s.hoodCamera = s.backing = s.rearView = false;
  s.lastLook = -10;
  s.grounded = false;
  s.focus = null;
  selectJob(s, 'roam', false);
  s.streamDistrict(player, true);
  s.notify(s.places[key].label, 4.6, 'arrival');
  return true;
}
