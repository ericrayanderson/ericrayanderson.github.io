import { clamp } from './math.js';
const gameKeys = new Set([
  'KeyA',
  'KeyD',
  'KeyW',
  'KeyS',
  'KeyJ',
  'KeyL',
  'KeyI',
  'KeyK',
  'KeyE',
  'KeyF',
  'KeyC',
  'KeyH',
  'KeyR',
  'KeyM',
  'Escape',
  'ShiftLeft',
  'ShiftRight',
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Enter',
]);
const oneShot = { KeyE: 'use', KeyF: 'action', KeyH: 'lights', KeyC: 'camera', Space: 'jump' };
const dead = (n, d = 0.14) => (Math.abs(n) > d ? (Math.sign(n) * (Math.abs(n) - d)) / (1 - d) : 0);
const $ = (id) => document.getElementById(id);
export class Controls {
  constructor(app) {
    this.app = app;
    this.keys = new Set();
    this.active = new Map();
    this.taps = {};
    this.dx = 0;
    this.dy = 0;
    this.touch = matchMedia('(pointer:coarse)').matches;
    this.mode = this.touch ? 'touch' : 'keys';
    this.stick = { x: 0, z: 0 };
    this.previous = [];
    this.locked = new Set();
    this.buttonMap = {};
    this.pad = null;
    this.connect();
  }
  choose(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.app.changed(mode);
  }
  tap(action) {
    if (this.app.screen === 'game') this.taps[action] = true;
  }
  clear() {
    this.keys.clear();
    this.taps = {};
    this.dx = this.dy = 0;
    this.stick = { x: 0, z: 0 };
    this.moveStick();
    this.active.clear();
    for (let el of document.querySelectorAll('[data-act]')) el.classList.remove('held');
    this.locked = new Set(this.previous.flatMap((on, i) => (on ? [i] : [])));
  }
  connect() {
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !gameKeys.has(e.code)) return;
      if (
        this.app.screen !== 'game' &&
        e.code === 'Enter' &&
        e.target.closest?.('a,button') &&
        !e.target.classList.contains('navfocus')
      )
        return;
      e.preventDefault();
      if (e.repeat) return;
      this.choose('keys');
      if (e.code === 'Escape' || e.code === 'KeyM') {
        this.app.command('menu');
        return;
      }
      if (this.app.screen !== 'game') {
        const cmd = {
          ArrowUp: 'prev',
          ArrowDown: 'next',
          ArrowLeft: 'prev',
          ArrowRight: 'next',
          Enter: 'ok',
          Space: 'ok',
        }[e.code];
        if (cmd) this.app.command(cmd);
        return;
      }
      if (oneShot[e.code]) this.tap(oneShot[e.code]);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') this.choose('touch');
      else this.choose('keys');
      if (this.app.screen !== 'game') return;
      const target = e.target;
      const control = target.closest('[data-act]');
      if (control) {
        e.preventDefault();
        control.setPointerCapture(e.pointerId);
        this.active.set(e.pointerId, { action: control.dataset.act, control });
        control.classList.add('held');
        this.tap(control.dataset.act);
        return;
      }
      if (target.closest('button,a')) return;
      target.setPointerCapture?.(e.pointerId);
      const x = e.clientX,
        y = e.clientY;
      const joystick = e.pointerType === 'touch' && x < innerWidth * 0.46 && y > innerHeight * 0.33;
      if (joystick) {
        const area = $('joystick').getBoundingClientRect();
        const centerX = area.left + area.width / 2,
          centerY = area.top + area.height / 2;
        const within = Math.hypot(x - centerX, y - centerY) < area.width * 0.6;
        this.active.set(e.pointerId, {
          joystick,
          x: within ? centerX : x,
          y: within ? centerY : y,
          span: area.width * 0.39,
        });
        if (within) this.joy(x - centerX, y - centerY, area.width * 0.39);
      } else this.active.set(e.pointerId, { look: true, x, y });
    });
    window.addEventListener('pointermove', (e) => {
      const item = this.active.get(e.pointerId);
      if (!item || this.app.screen !== 'game') return;
      if (item.joystick) this.joy(e.clientX - item.x, e.clientY - item.y, item.span);
      if (item.look) {
        const factor = e.pointerType === 'touch' ? 3.8 / Math.max(450, innerWidth) : 0.0054;
        this.dx += (e.clientX - item.x) * factor;
        this.dy += (e.clientY - item.y) * factor * 0.84;
        item.x = e.clientX;
        item.y = e.clientY;
      }
    });
    const end = (e) => {
      const item = this.active.get(e.pointerId);
      if (!item) return;
      if (item.joystick) this.joy(0, 0, 1);
      if (item.control) item.control.classList.remove('held');
      this.active.delete(e.pointerId);
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('lostpointercapture', end);
  }
  moveStick() {
    $('joystick').firstElementChild.style.transform =
      'translate(' + this.stick.x * 89 + '%,' + -this.stick.z * 89 + '%)';
  }
  joy(x, y, size) {
    const norm = Math.max(size, Math.hypot(x, y));
    this.stick = { x: dead(x / norm, 0.055), z: dead(-y / norm, 0.055) };
    this.moveStick();
  }
  poll() {
    let pad;
    try {
      pad = Array.from(navigator.getGamepads?.() || []).find(
        (g) => g?.connected !== false && g?.buttons?.length >= 8
      );
    } catch {}
    if (!pad) {
      if (this.pad) {
        this.pad = null;
        this.previous = [];
        this.locked.clear();
        this.choose(this.touch ? 'touch' : 'keys');
        if (this.app.screen === 'game') this.app.command('menu');
      }
      return;
    }
    const now = pad.buttons.map((b) =>
      typeof b === 'number' ? b > 0.48 : b.pressed || b.value > 0.48
    );
    const edge = (i) => now[i] && !this.previous[i];
    if (!this.pad || now.some((_, i) => edge(i)) || pad.axes.some((axis) => Math.abs(axis) > 0.36))
      this.choose('pad');
    this.pad = pad;
    for (let i of this.locked) if (!now[i]) this.locked.delete(i);
    const menu = edge(9) || edge(8);
    const action = edge(0)
      ? 'ok'
      : edge(1)
        ? 'back'
        : edge(12) || edge(14)
          ? 'prev'
          : edge(13) || edge(15)
            ? 'next'
            : null;
    if (this.app.screen === 'game' && !menu) {
      for (let [i, k] of [
        [0, 'jump'],
        [2, 'action'],
        [3, 'use'],
        [5, 'camera'],
        [10, 'lights'],
      ])
        if (edge(i)) this.tap(k);
      if (edge(1) && this.app.sim?.riding) this.tap('use');
    }
    this.previous = now;
    if (menu) this.app.command('menu');
    else if (this.app.screen !== 'game' && action) this.app.command(action);
  }
  read(dt) {
    const k = (code) => Number(this.keys.has(code));
    const press = (index) => Number((this.previous[index] && !this.locked.has(index)) || false);
    const trigger = (i) => (this.locked.has(i) ? 0 : this.pad?.buttons[i]?.value || press(i));
    const axis = (i) => dead(this.pad?.axes[i] || 0);
    const down = (name) => Array.from(this.active.values()).some((t) => t.action === name);
    const kx = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft');
    const kz = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown');
    const x = clamp(kx + this.stick.x + axis(0) + press(15) - press(14), -1, 1);
    const z = clamp(kz + this.stick.z - axis(1) + press(12) - press(13), -1, 1);
    const lookX = this.dx + (axis(2) * 2.89 + (k('KeyL') - k('KeyJ')) * 2.84) * dt;
    const lookY = this.dy + (axis(3) * 1.89 + (k('KeyK') - k('KeyI')) * 1.73) * dt;
    const shift = k('ShiftLeft') || k('ShiftRight');
    const result = {
      ...this.taps,
      x,
      z,
      lookX,
      lookY,
      steer: x,
      touchDrive: this.mode === 'touch',
      actionHeld: !!(k('KeyF') || press(2) || down('action')),
      rear: !!(press(11) || k('KeyR')),
      throttle: clamp(Math.max(kz, trigger(7), press(0), Number(down('gas'))), 0, 1),
      brake: clamp(Math.max(-kz, trigger(6), Number(down('brake'))), 0, 1),
      hand: !!(k('Space') || press(4) || down('jump')),
      run: !!(
        shift ||
        press(1) ||
        trigger(7) > 0.5 ||
        down('run') ||
        this.stick.x ** 2 + this.stick.z ** 2 > 0.91
      ),
    };
    this.dx = this.dy = 0;
    this.taps = {};
    return result;
  }
}
