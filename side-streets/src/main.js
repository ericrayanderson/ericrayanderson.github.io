import './style.css';
import R from '@dimforge/rapier3d-compat';
import { stops, visit, visitRule, placeRoute } from './places.js';
import { lift } from './elevation.js';
import { Game } from './game.js';
import { View } from './render.js';
import { Controls } from './input.js';
import { jobs, objective } from './jobs.js';
import { Sound } from './sound.js';
import { guide } from './guide.js';
import { hud } from './hud.js';
import { MapView } from './map.js';
import { stepTime, clamp } from './math.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const classic = params.get('map') === 'briar';
const key = classic ? 'side-streets-v1' : 'side-streets-groton-v1';
if (classic) {
  document.title = 'Side Streets • Briar Glen';
  $('town').innerHTML = '<i></i>BRIAR GLEN <b>★</b> 1994<i></i>';
  $('mapPanel').querySelector('h2').textContent = 'Briar Glen';
  $('loading').querySelector('h2').textContent = 'Entering Briar Glen';
  $('game').setAttribute('aria-label', 'Briar Glen 3D game');
  $('bigmap').setAttribute('aria-label', 'Map of Briar Glen. Select a point to set a waypoint.');
  $('switchTown').textContent = 'Switch to Groton Long Point';
} else {
  document.body.classList.add('coastal');
  $('jobsHeading').hidden = true;
  $('mapTabs').hidden = false;
  $('mapPanel').querySelector('h2').textContent = 'Groton to Mystic';
  $('bigmap').setAttribute(
    'aria-label',
    'Map from Groton Long Point to Mystic. Select a point to set a waypoint.'
  );
  $('tour').hidden = false;
  $('mystic').hidden = false;
  jobs.dash.title = 'Shore run';
}
function store(data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {}
}
function load() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
const save = load();
const wasm = R.init()
  .then(() => null)
  .catch((error) => error);
const icons = { keys: 'key', pad: 'pad', touch: 'touch' };
const names = { keys: 'Keyboard & mouse', pad: 'Controller connected', touch: 'Touch controls' };
const icon = (button, value) =>
  $(button)
    .querySelector('use')
    .setAttribute('href', '#ic-' + value);

class App {
  constructor() {
    this.screen = 'title';
    this.cursor = -1;
    this.sound = new Sound(save.sound !== false);
    this.input = new Controls(this);
    this.changed(this.input.mode);
    this.audioIcon();
    this.bind();
    this.last = 0;
    this.carry = 0;
    this.screenTime = 0;
    this.slow = 0;
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }
  save() {
    store({ ...save, ...this.sim?.state(), sound: this.sound.on });
  }
  changed(mode) {
    icon('device', icons[mode]);
    $('device').lastElementChild.textContent = names[mode];
    $('device').classList.toggle('connected', mode === 'pad');
    if (this.screen === 'controls') guide(mode);
    if (this.screen === 'game' && this.sim) hud(this);
    if (mode === 'pad' && this.screen !== 'game') this.highlight(0);
  }
  audioIcon() {
    icon('sound', this.sound.on ? 'speaker' : 'mute');
    $('sound').setAttribute('aria-label', this.sound.on ? 'Mute sound' : 'Enable sound');
  }
  bind() {
    $('switchTown').onclick = () => {
      const url = new URL(location.href);
      url.searchParams.delete('tour');
      url.searchParams.delete('home');
      url.searchParams.delete('mystic');
      url.searchParams.delete('visit');
      if (classic) url.searchParams.delete('map');
      else url.searchParams.set('map', 'briar');
      location.assign(url.href);
    };
    $('start').onclick = () => this.start();
    const chooseStart = (mode) => {
      if (!this.sim) return this.start(mode);
      const url = new URL(location.href);
      for (const key of ['home', 'tour', 'mystic', 'visit']) url.searchParams.delete(key);
      url.searchParams.set(mode, '1');
      this.save();
      location.assign(url.href);
    };
    $('tour').onclick = () => chooseStart(this.startedOnTour ? 'home' : 'tour');
    $('mystic').onclick = () => chooseStart(this.startedOnTour === 'mystic' ? 'tour' : 'mystic');
    $('resume').onclick = () => this.show('game');
    $('quit').onclick = () => this.show('title');
    for (let id of ['pause', 'task', 'mini']) $(id).onclick = () => this.show('map');
    for (let id of ['help', 'mapHelp'])
      $(id).onclick = () => {
        this.beforeHelp = this.screen;
        guide(this.input.mode);
        this.show('controls');
      };
    $('helpBack').onclick = () => this.show(this.beforeHelp);
    $('sound').onclick = () => {
      this.sound.toggle();
      this.save();
      this.audioIcon();
    };
    $('light').onclick = () => this.input.tap('lights');
    $('cam').onclick = () => this.input.tap('camera');
    $('full').hidden = !document.fullscreenEnabled;
    $('full').onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        $('full').hidden = true;
      }
    };
    document.addEventListener('fullscreenchange', () => {
      icon('full', document.fullscreenElement ? 'exitfull' : 'full');
      $('full').setAttribute(
        'aria-label',
        document.fullscreenElement ? 'Leave fullscreen' : 'Enter fullscreen'
      );
    });
    $('recover').onclick = () => {
      this.sim.recover();
      this.show('game');
    };
    for (let button of document.querySelectorAll('[data-scheme]'))
      button.onclick = () => guide(button.dataset.scheme);
    for (let [id, job] of Object.entries(jobs)) {
      const b = document.createElement('button');
      b.innerHTML = '<span>' + job.title + '</span><small></small>';
      b.dataset.job = id;
      b.onclick = () => {
        this.sim.select(id);
        this.show('game');
      };
      b.onpointerenter = () => this.describe(id);
      b.onfocus = () => this.describe(id);
      $('contracts').appendChild(b);
    }
    $('contracts').onpointerleave = () => {
      if (this.mapTab === 'jobs') this.describe(this.sim.job);
    };
    for (const button of $('mapTabs').children) {
      button.onclick = () => {
        this.tab(button.dataset.tab);
        if (this.input.mode === 'pad') this.highlight(this.buttons().indexOf(button));
      };
    }
    if (!classic)
      for (const [key, name, area] of stops) {
        const b = document.createElement('button');
        b.dataset.place = key;
        const label = document.createElement('span'),
          detail = document.createElement('small');
        label.textContent = name;
        detail.textContent = area;
        b.append(label, detail);
        b.onclick = () => {
          if (this.mapTab === 'visit') {
            if (!visit(this.sim, key)) {
              $('description').textContent = this.sim.message?.text || 'Unable to visit.';
              return;
            }
            this.map.coast.center = this.sim.position();
            this.map.coast.radius = 245;
            this.map.coast.pan();
          } else placeRoute(this.sim, key);
          this.show('game');
        };
        $('destinations').appendChild(b);
      }
    $('bigmap').onclick = (e) => {
      const point = this.map.point(e);
      if (!point) return;
      this.sim.select('roam');
      this.sim.pin = this.sim.geo ? lift(point) : point;
      this.sim.goal = objective(this.sim);
      this.sim.notify('Waypoint set');
      this.show('game');
    };
    window.addEventListener('resize', () => this.view?.resize());
    window.addEventListener(
      'pointerdown',
      () => {
        if (this.screen === 'game' && this.sound.ctx?.state !== 'running') this.sound.start();
      },
      { passive: true }
    );
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.screen === 'game') {
        this.show('map');
        this.sound.update(this.sim, false);
      }
      this.last = 0;
    });
    $('game').addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.fail('Graphics were interrupted. Reload this page to continue.');
    });
  }
  describe(id) {
    $('description').textContent =
      (id === 'dash' && this.sim.geo
        ? 'Follow the coast on a ' +
          (this.sim.runLength / 1000).toFixed(2) +
          ' km lap. Beat ' +
          this.sim.runTarget +
          ' seconds for double pay.'
        : jobs[id].description) +
      (id === 'dash' && this.sim.best ? ' Best time ' + this.sim.best.toFixed(2) + 's.' : '');
  }
  tab(tab) {
    this.mapTab = tab;
    for (const b of $('mapTabs').children)
      b.setAttribute('aria-pressed', String(tab === b.dataset.tab));
    $('contracts').hidden = tab !== 'jobs';
    $('destinations').hidden = tab === 'jobs';
    if (tab === 'jobs') return this.describe(this.sim.job);
    const warning = tab === 'visit' && visitRule(this.sim);
    for (const b of $('destinations').children) b.disabled = !!warning;
    $('description').textContent =
      warning ||
      (tab === 'route'
        ? 'Pick a destination to drive there yourself in Free Roam.'
        : 'Start Free Roam on foot, with your car parked nearby.');
  }
  updateMap() {
    $('recover').textContent = this.sim.riding ? 'Recover car' : 'Return home';
    $('recover').disabled = !!this.sim.heat;
    for (let b of $('contracts').children) {
      let id = b.dataset.job;
      b.classList.toggle('selected', this.sim.job === id);
      b.lastElementChild.textContent =
        id === 'roam' ? 'Explore' : (this.sim.completed[id] ? '✓ ' : '') + '$' + jobs[id].pay;
    }
    this.tab('jobs');
    this.map.draw(true);
    $('mapTip').textContent = this.sim.heat
      ? 'Lose the patrol to recover.'
      : this.sim.tour
        ? 'Pick a spot to drive yourself'
        : this.sim.geo
          ? 'Tap a destination · Drag to pan'
          : 'Tap the map to set a waypoint';
  }
  show(screen) {
    if (screen !== 'map' && $('mapPanel').classList.contains('expanded')) this.map.coast.expand(false);
    this.screen = screen;
    this.input.clear();
    this.clearFocus();
    if (this.sim) this.sim.throwStart = null;
    $('title').hidden = !(
      screen === 'title' ||
      (screen === 'controls' && this.beforeHelp === 'title') ||
      (screen === 'loading' && !this.sim)
    );
    $('hud').hidden = screen !== 'game';
    $('system').hidden =
      screen === 'game' || screen === 'loading' || screen === 'controls' || screen === 'map';
    for (let n of ['map', 'controls', 'loading']) $(n).hidden = screen !== n;
    if (screen === 'title' && this.sim) {
      $('start').querySelector('span').textContent = 'Resume';
      if (this.startedOnTour) {
        $('tour').querySelector('span').textContent = 'Start at home';
        icon('tour', 'pin');
        if (this.startedOnTour === 'mystic') {
          $('mystic').querySelector('span').textContent = 'Scenic Drive';
          icon('mystic', 'road');
        }
      }
    }
    if (screen === 'map') this.updateMap();
    if (screen === 'game') {
      this.last = 0;
      this.carry = 0;
      this.sound.start();
      this.sim.goal = objective(this.sim);
      hud(this);
    } else if (this.input.mode === 'pad') this.highlight(0);
    this.sound.update(this.sim, screen === 'game');
  }
  fail(message) {
    this.show('loading');
    $('warning').textContent = message;
    $('loading').querySelector('h2').textContent = 'Game paused';
    $('loading').querySelector('.loader').hidden = true;
  }
  async start(mode = 'home') {
    if (this.screen !== 'title') return;
    this.sound.start();
    if (this.sim && this.view) {
      this.show('game');
      return;
    }
    if (!classic && mode.startsWith('visit-')) {
      const selected = stops.find(([key]) => key === mode.slice(6));
      if (selected) $('loading').querySelector('h2').textContent = 'Visiting ' + selected[1];
    }
    this.show('loading');
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    try {
      const error = await wasm;
      if (error) throw error;
      await document.fonts.ready;
      this.sim = new Game(save, true, classic ? 'briar' : 'groton');
      if (mode.startsWith('visit-')) {
        visit(this.sim, mode.slice(6));
      } else this.startedOnTour = mode !== 'home' && this.sim.beginTour(mode) && mode;
      this.map = new MapView(this.sim);
      if (mode.startsWith('visit-')) {
        this.map.coast.radius = 245;
        this.map.coast.center = this.sim.position();
      }
      for (let i = 0; i < 32; i++) this.sim.step();
      this.view = new View($('game'), this.sim);
      this.sim.sfx = (...a) => this.sound.emit(...a);
      this.sim.save = () => this.save();
      this.view.draw(0.14);
      this.show('game');
    } catch (err) {
      console.error(err);
      this.fail(
        'Could not start 3D graphics. Enable WebGL 2 and WebAssembly in a current browser, then reload.'
      );
    }
  }
  buttons() {
    if (this.screen === 'map' && $('mapPanel').classList.contains('expanded'))
      return Array.from($('mapTools').querySelectorAll('button:enabled'));
    const selectors = {
      title: '.titleBtns button,#switchTown,#system button',
      controls: '#devices button,#helpBack',
      map: '#resume,#mapTabs:not([hidden]) button,#contracts:not([hidden]) button,#destinations:not([hidden]) button,#recover,#mapHelp,#quit,#mapTools:not([hidden]) button',
    };
    return this.screen in selectors
      ? Array.from(document.querySelectorAll(selectors[this.screen])).filter(
          (b) => !b.disabled && !b.hidden
        )
      : [];
  }
  clearFocus() {
    this.cursor = -1;
    document.querySelectorAll('.navfocus').forEach((b) => b.classList.remove('navfocus'));
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
  highlight(index) {
    this.clearFocus();
    const a = this.buttons();
    if (!a.length) return;
    this.cursor = (index + a.length) % a.length;
    const el = a[this.cursor];
    el.classList.add('navfocus');
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest' });
  }
  command(name) {
    if (this.screen === 'loading') return;
    if (name === 'back' && this.screen === 'map' && $('mapPanel').classList.contains('expanded')) {
      this.map.coast.expand(false);
      this.highlight(0);
      return;
    }
    if (name === 'menu' || name === 'back') {
      if (this.screen === 'controls') this.show(this.beforeHelp);
      else if (this.screen === 'game') this.show('map');
      else if (this.screen === 'map') this.show('game');
      else if (name === 'menu' && this.screen === 'title') this.start();
      return;
    }
    if (name === 'prev' || name === 'next') this.highlight(this.cursor + (name === 'prev' ? -1 : 1));
    else if (name === 'ok') this.buttons()[Math.max(0, this.cursor)]?.click();
  }
  loop(t) {
    this.input.poll();
    const elapsed = this.last ? (t - this.last) * 0.001 : 0.016;
    this.last = t;
    if (this.screen === 'game') {
      const dt = clamp(elapsed, 0.0001, 0.18);
      this.carry += dt;
      while (this.carry >= stepTime) {
        const input = this.input.read(stepTime);
        this.sim.step(input);
        this.carry -= stepTime;
      }
      this.view.draw(dt);
      this.sound.update(this.sim, true);
      hud(this);
      // Reduce pixel cost on sustained slow frames, preserving the fixed physics clock.
      this.slow = clamp(this.slow + (elapsed > 0.037 ? 1 : -0.5), 0, 40);
      if (this.slow === 40 && this.view.ratio > 0.63) {
        this.slow = 0;
        this.view.economy = true;
        this.view.ratio *= 0.84;
        this.view.resize();
      }
    }
    requestAnimationFrame(this.loop);
  }
}
const app = new App();
const entry = ['mystic', 'tour', 'home'].find((key) => params.get(key) === '1');
const stop = stops.find(([id]) => id === params.get('visit'));
if (!classic && (entry || stop)) app.start(stop ? 'visit-' + stop[0] : entry);
if (import.meta.env.DEV) window.streets = app;
