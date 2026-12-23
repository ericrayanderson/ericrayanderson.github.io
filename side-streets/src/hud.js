import { vec, up, clamp, distance, heading, wrap } from './math.js';
import { jobs } from './jobs.js';

const $ = (id) => document.getElementById(id);
const show = (id, visible) => {
  if ($(id).hidden === !!visible) $(id).hidden = !visible;
};
const set = (id, value) => {
  if ($(id).textContent !== value) $(id).textContent = value;
};
const place = (el, x, y) => {
  el.style.left = Math.round(x) + 'px';
  el.style.top = Math.round(y) + 'px';
};
function pointer(s, view) {
  const goal = s.goal;
  const o = s.focus;
  const p = s.position();
  const touch = $('hud').classList.contains('touch');
  const objectMarker = $('focus');
  objectMarker.hidden = true;
  if (o && !s.riding) {
    let target = vec(o.kind === 'garage' ? o.home : o.body.translation());
    if (o.type === 'neighbor') target.y += 1.22;
    if (o.type === 'car') target.y += 0.89;
    else if (o.type === 'prop') target.y += Math.min(0.91, o.dim[1] / 2) + 0.19;
    else if (o.kind === 'garage') target.y += 0.7;
    const at = view.project(target);
    if (at.visible) {
      objectMarker.hidden = false;
      place(objectMarker, at.x, at.y);
    }
  }
  const pin = $('pointer');
  pin.hidden = true;
  if (!goal || goal.hide) return;
  const nav = s.net?.directions(s);
  const d = nav?.length ?? distance(p, goal.point);
  if (d < 3.8 && s.job !== 'dash') return;
  pin.hidden = false;
  const guide = nav?.path.find((q) => distance(p, q) > (s.riding ? 32 : 19));
  const p2 = (guide ?? goal.point).clone().addScaledVector(up, guide ? 2.79 : goal.area ? 2.45 : 1.31);
  const at = view.project(p2);
  const w = innerWidth,
    h = innerHeight;
  const bearing = wrap(s.yaw - heading(p2.clone().sub(p)));
  let onscreen = at.visible && at.x > 47 && at.x < w - 47 && at.y > 116 && at.y < h * 0.86;
  pin.classList.toggle('away', !onscreen);
  const head = pin.lastElementChild;
  head.style.transform = onscreen ? '' : 'rotate(' + (bearing + Math.PI) + 'rad)';
  if (onscreen) place(pin, at.x, at.y);
  else {
    const x = w * 0.5 + Math.sin(bearing) * w * 0.39;
    const y = h * 0.46 - Math.cos(bearing) * h * 0.222;
    place(pin, clamp(x, 47, w - 47), clamp(y, touch && w < h ? 213 : 103, h * 0.68));
  }
  const label = d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.max(1, Math.round(d)) + ' m';
  if (pin.firstElementChild.textContent !== label) pin.firstElementChild.textContent = label;
}
export function hud(app) {
  const { sim: s, input, view, map } = app,
    c = s.riding,
    p = s.position();
  const touch = input.mode === 'touch',
    pad = input.mode === 'pad';
  $('hud').classList.toggle('driving', !!c);
  $('hud').classList.toggle('touch', touch);
  show('touch', touch);
  show('speed', c);
  show('light', c);
  $('light').classList.toggle('active', !!c?.lights);
  show('crosshair', s.nearCamera && !c);
  set('money', '$' + s.cash.toLocaleString('en-US'));
  set('jobName', s.tour?.destination ? 'Mystic drive' : s.tour ? 'Scenic drive' : jobs[s.job].title);
  const active = s.job === 'parcel' || s.job === 'cash';
  const arrival = s.message?.tone === 'arrival';
  let step = s.goal?.step || (arrival ? s.message.text : 'Map & jobs');
  if (active && s.held?.mission && s.focus?.type === 'car' && !s.focus?.cargo)
    step = 'Load the trunk or go on foot';
  if (active && s.held?.mission && !s.focus && distance(p, s.own.body.translation()) < 6)
    step = 'Walk to the car to load it';
  if (active && !s.held && s.focus?.cargo?.mission) step = 'Drive to the marked bay';
  if (c && s.inShop() && !s.heat) step = 'Repair & respray • $60';
  if (s.tour?.destination) {
    const miles = Math.max(0, ((s.tour.finish - s.tour.i) * 1.39) / 1609.344);
    set('jobStep', (miles < 0.05 ? 'Arriving' : miles.toFixed(1) + ' mi') + ' · Steer to drive');
  } else set('jobStep', s.tour ? 'Steer to take over' : step);
  const pursuit = s.heat > 0;
  show('pursuit', pursuit);
  if (pursuit) {
    set('stars', '★'.repeat(s.heat) + '☆'.repeat(3 - s.heat));
    set('caught', s.caught > 0.03 ? 'Arrest' : s.visible ? 'Spotted' : 'Escaping');
    const bar = $('pursuit').querySelector('i');
    bar.style.background = s.caught > 0.03 || s.visible ? '#ff5b51' : '#62dcd1';
    bar.style.transform = 'scaleX(' + (s.caught > 0.03 ? s.caught : s.visible ? 1 : s.escape) + ')';
  }
  if (s.message && !arrival) {
    set('notice', s.message.text);
    $('notice').className = s.message.tone;
  }
  show('notice', s.message && !arrival);
  if (c) {
    set('gear', c.reverse || c.speed < -0.5 ? 'R' : c.health <= 0 ? 'N' : 'D');
    const speed = Math.round(Math.abs(c.speed) * 2.23694).toString();
    const num = $('speed').querySelector('strong');
    if (num.textContent !== speed) num.textContent = speed;
    const wear = $('speed').querySelector('i');
    wear.style.background = c.health < 33 ? '#ff6752' : '#54d7ce';
    wear.style.transform = 'scaleX(' + c.health * 0.01 + ')';
    set('wearLabel', c.health > 0 ? 'Condition ' + Math.ceil(c.health) + '%' : 'Stalled');
  }
  const labels = s.labels();
  const ui = $('hints');
  const feat = labels.name || '';
  const use = labels.use,
    secondary = labels.secondary;
  const key = (k, t) => '<span><kbd>' + k + '</kbd>' + t + '</span>';
  let info = '';
  if (touch) {
    set('use', use);
    set('action', secondary || 'Push');
    set('jump', c ? 'Slide' : 'Jump');
    show('action', !!secondary);
    if (feat) info = '<b>' + feat + '</b>';
  } else if (c) {
    info =
      key(pad ? 'NORTH' : 'E', s.tour ? 'Take over' : use) +
      key(pad ? 'L1' : 'Space', 'Handbrake') +
      key(pad ? 'WEST' : 'F', secondary);
    if (c.cargo) info = '<b>' + c.cargo.name + '</b>' + info;
  } else if (feat) {
    info =
      '<b>' +
      feat +
      '</b>' +
      key(pad ? 'NORTH' : 'E', use) +
      (secondary ? key(pad ? 'WEST' : 'F', secondary) : '');
  } else {
    info = pad
      ? key('LS', 'Move') + key('RS', 'Look') + key('＋', 'Map')
      : key('WASD', 'Move') + key('Drag', 'Look') + key('M', 'Map');
  }
  if (ui._text !== info) {
    ui.innerHTML = info;
    ui._text = info;
  }
  const timed = s.job === 'dash' && s.runStart != null;
  show('timer', timed);
  if (timed) set('timer', (s.time - s.runStart).toFixed(2) + ' s');
  pointer(s, view);
  map.draw();
}
