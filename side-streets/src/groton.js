import geo from './groton.json' with { type: 'json' };
import { site as v, lift } from './elevation.js';
import { local, distance } from './math.js';
import { StreetNetwork, circuitThrough } from './streets.js';
import { coastalGround } from './ground.js';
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
  s.geo = geo;
  s.net = new StreetNetwork(geo.roads);
  s.places = {};
  s.stops = {};
  s.buildings = geo.cottages.length + 1;
  coastalGround(s);
  cedarHome(s);
  district(s);
  const locate = (id, label, x, z) => (s.places[id] = { x, z, label });
  locate('home', 'Home', s.spawn.x, s.spawn.z);
  for (const kind of ['market', 'garage', 'diner', 'depot', 'yard', 'court']) {
    const [x, z, yaw] = geo.sites[kind];
    const p = v(x, 0, z);
    if (kind === 'court') {
      park(s, p, false);
      locate('court', 'Pinewood Park', x + 9, z + 2);
    } else if (kind === 'yard') {
      yard(s, p);
      locate('lot', 'Freight Yard', x, z);
    } else {
      business(s, p, kind, yaw);
      if (kind === 'diner') {
        const pt = local(p, yaw);
        s.art('club', pt(0, 5.34, -9), yaw);
        for (const k of [-1, 1]) s.fix(pt(7.5 * k, 6.395, -9), [14.9, 2.11, 16.1], yaw);
      }
    }
  }
  for (const [id, label, point] of [
    ['shop', 'Lucky Mart', s.stops.parcel],
    ['garage', 'Torres Auto', s.stops.repo],
    ['diner', 'Sunnyside', s.stops.cash],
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
