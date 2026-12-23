import geo from './groton.json' with { type: 'json' };
import { site as v, lift } from './elevation.js';
import { casino, casinoPaving, beachColors } from './casino.js';
import { distance } from './math.js';
import { StreetNetwork, circuitThrough } from './streets.js';
import { coastalGround } from './ground.js';
import { townPaving } from './square.js';
import { downtown } from './mystic.js';
import { roadside } from './route215.js';
import { drawbridge } from './bridge.js';
import { eskerPoint } from './esker.js';
import { Region } from './region.js';
import { cedarHome } from './cedar.js';
import { district } from './cottages.js';
import { park, business, yard } from './neighborhood.js';
import { waterfront, roadFurniture } from './shore.js';

export const shoreLoop = [
  [307, -445],
  [429, -452],
  [427, -235],
  [427, -43],
  [401, 90],
  [336, 221],
  [405, 478],
  [380, 675],
  [348, 882],
  [272, 912],
  [78, 855],
  [134, 758],
  [177, 667],
  [122, 487],
  [59, 374],
  [72, 180],
  [13, 20],
  [149, -198],
];
// The relaxed tour turns west along the beach, beyond the faster timed circuit.
export const scenicLoop = [
  ...shoreLoop.slice(0, 11),
  [-47, 907],
  [-120, 915],
  [-63, 639],
  [-111, 519],
  [-34, 417],
  [59, 374],
  [72, 180],
  [13, 20],
  [149, -198],
];
export const harborLoop = [
  [59, 374],
  [-34, 417],
  [-395, 46],
  [-371, -63],
  [-353, -127],
  [-252, -99],
  [13, 20],
  [72, 180],
];
export const beachLoop = [
  [-111, 519],
  [-63, 639],
  [-120, 915],
  [-47, 907],
  [27, 864],
  [78, 855],
  [134, 758],
  [177, 667],
  [122, 487],
  [59, 374],
  [-34, 417],
];
export function buildGroton(s) {
  const region = (s.region = new Region());
  const extra = region.data;
  s.geo = {
    ...geo,
    bounds: extra.bounds,
    coastline: extra.map,
    shore: [...geo.shore, ...extra.esker],
    parking: [...geo.parking],
  };
  s.casinoLots = casinoPaving();
  s.quay = [...s.casinoLots, ...townPaving()];
  s.customSites = new Set(['688.9,-580.2', '750,-551.6']);
  s.net = new StreetNetwork(geo.roads);
  s.places = {};
  s.stops = {};
  s.buildings = geo.cottages.length + extra.cottages.length + 1;
  coastalGround(s);
  cedarHome(s);
  district(s, beachColors);
  const locate = (id, label, x, z) => (s.places[id] = { x, z, label });
  locate('home', 'Home', s.spawn.x, s.spawn.z);
  for (const kind of ['market', 'garage', 'depot', 'yard', 'court']) {
    const [x, z, yaw] = geo.sites[kind];
    const p = v(x, 0, z);
    if (kind === 'court') {
      park(s, p, false);
      locate('court', 'Pinewood Park', x + 9, z + 2);
    } else if (kind === 'yard') {
      yard(s, p);
      locate('lot', 'Freight Yard', x, z);
    } else business(s, p, kind, yaw);
  }
  for (const [id, label, point] of [
    ['shop', 'Lucky Mart', s.stops.parcel],
    ['garage', 'Torres Auto', s.stops.repo],
    ['office', 'Bell Storage', s.repo.spawnPosition],
  ])
    locate(id, label, point.x, point.z);
  locate('main', 'Main Beach', -343, 359);
  locate('south', 'South Beach', 67, 871);
  locate('point', 'Clubhouse Point', 304, 978);
  locate('marina', 'The Docks', -115, 401);
  locate('east', 'East Dock', 416, 535);
  locate('island', 'Island Circle', -372, -135);
  locate('lagoon', 'Lagoon', 162, 715);
  waterfront(s);
  roadFurniture(s);
  const entry = casino(s);
  locate('casino', 'Groton Long Point Casino', entry.x, entry.z);
  // The Point's poles, service roads and private driveways are now placed.
  // All directions, wheels and recovery queries share the combined graph.
  s.geo.roads = [...geo.roads, ...extra.roads];
  s.net = new StreetNetwork(s.geo.roads);
  eskerPoint(s);
  drawbridge(s);
  downtown(s);
  roadside(s);
  s.parkingGround();
  s.streamDistrict(s.spawn);
  locate('esker', 'Esker Point Beach', 765.5, -538.2);
  locate('fisherman', 'The Fisherman', 705.4, -588.2);
  locate('noank', 'Noank', 1660, -1080);
  locate('icecream', 'Mystic Drawbridge Ice Cream', 3339, -4312);
  locate('bridge', 'Mystic River Bascule Bridge', 3371.6, -4301.2);
  locate('mystic', 'Downtown Mystic', 3259.2, -4312.63);

  // A clockwise, continuous run past both beaches and through the marshes.
  const circuit = circuitThrough(s.net, shoreLoop, 0).map(lift);
  s.runPath = circuit;
  s.gates = [];
  let since = 160,
    meters = 0,
    prev = circuit[0];
  for (const p of circuit) {
    const d = distance(p, prev);
    since += d;
    meters += d;
    prev = p;
    if (since >= 117) {
      s.gates.push(p);
      since = 0;
    }
  }
  if (since < 55) s.gates.pop();
  s.gates.push(circuit[0].clone());
  s.runLength = meters;
  s.runTarget = 5 * Math.ceil(meters / (5 * 15.9));
}
