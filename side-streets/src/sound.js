import { clamp, distance } from './math.js';
// Distance to the closest bank, including the inlet and lagoon.
// Only queried four times a second. Between readings the audio graph
// fades smoothly so crossing a seawall never starts a sound abruptly.
export function shoreMix(geo, p) {
  let d2 = 72 ** 2;
  for (const polygon of geo.coastline ?? geo.land)
    for (const ring of polygon) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [x, z] = ring[i],
          dx = ring[j][0] - x,
          dz = ring[j][1] - z;
        const t = clamp(((p.x - x) * dx + (p.z - z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        d2 = Math.min(d2, (x + dx * t - p.x) ** 2 + (z + dz * t - p.z) ** 2);
      }
    }
  return (1 - Math.sqrt(d2) / 72) ** 2;
}
// Synthesized locally. A user gesture creates the audio graph on mobile Safari.
export class Sound {
  constructor(on) {
    this.on = on;
    this.active = false;
  }
  start() {
    if (!this.on) return;
    if (!this.ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      const c = (this.ctx = new Audio());
      const master = (this.master = c.createGain());
      master.gain.value = 0.45;
      const compressor = c.createDynamicsCompressor();
      master.connect(compressor);
      compressor.connect(c.destination);
      const noise = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate));
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.idle = this.engine('triangle', 386);
      this.pull = this.engine('sawtooth', 256);
      this.wail = this.engine('sine', 1740);
      this.skid = this.engine('noise', 1560);
      this.rush = this.engine('noise', 270);

      this.surf = this.engine('noise', 672);
      this.foam = this.engine('noise', 2158);
      this.surf.source.playbackRate.value = 0.756;
      this.foam.source.playbackRate.value = 1.219;
      this.surf.filter.Q.value = 0.616;
      this.foam.filter.Q.value = 0.462;
      this.waveAt = -1;
      this.coast = 0;
      this.rpm = 860;
      this.ambientAt = 0;
    }
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')
      this.ctx.resume().catch(() => {});
    this.master.gain.setTargetAtTime(0.47, this.ctx.currentTime, 0.014);
  }
  engine(type, frequency) {
    const c = this.ctx,
      source = type === 'noise' ? c.createBufferSource() : c.createOscillator();
    const g = c.createGain(),
      filter = c.createBiquadFilter();
    if (type === 'noise') {
      source.buffer = this.noise;
      source.loop = true;
    } else source.type = type;
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    filter.Q.value = type === 'noise' ? 1.7 : 0.8;
    g.gain.value = 0;
    source.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    source.start();
    return { source, filter, g: g.gain };
  }
  toggle() {
    this.on = !this.on;
    if (this.on) {
      this.start();
      this.emit('pickup');
    } else if (this.ctx) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.025);
  }
  tone(type, start, end, time, gain, delay = 0) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx,
      now = c.currentTime + delay;
    const g = c.createGain();
    const src = type === 'noise' ? c.createBufferSource() : c.createOscillator();
    let freq;
    if (type === 'noise') {
      src.buffer = this.noise;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      src.connect(filter);
      filter.connect(g);
      freq = filter.frequency;
    } else {
      src.type = type;
      src.connect(g);
      freq = src.frequency;
    }
    g.connect(this.master);
    freq.setValueAtTime(start, now);
    freq.exponentialRampToValueAtTime(end, now + time);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), now + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0001, now + time);
    src.start(now);
    src.stop(now + time + 0.02);
  }
  emit(name, strength = 1) {
    if (!this.ctx || !this.on) return;
    const tone = (wave, from, to, duration, gain, wait) =>
      this.tone(wave, from, to, duration, gain * strength, wait);
    switch (name) {
      case 'step':
        tone('noise', 880, 97, 0.118, 0.22);
        tone('sine', 104, 57, 0.084, 0.13);
        break;
      case 'jump':
        tone('noise', 264, 916, 0.211, 0.26);
        break;
      case 'latch':
      case 'drop':
        tone('noise', 1686, 291, 0.13, 0.53);
        tone('triangle', 119, 47, 0.135, 0.37, 0.056);
        break;
      case 'ignition':
        tone('sawtooth', 48, 118, 0.286, 0.22);
        tone('noise', 536, 63, 0.323, 0.27);
        tone('triangle', 159, 31, 0.351, 0.45, 0.165);
        break;
      case 'pickup':
        tone('triangle', 429, 740, 0.151, 0.26);
        tone('sine', 826, 881, 0.153, 0.22, 0.079);
        break;
      case 'throw':
        tone('noise', 2869, 245, 0.282, 0.19);
        break;
      case 'push':
        tone('noise', 885, 121, 0.178, 0.36);
        tone('sine', 134, 62, 0.125, 0.42);
        break;
      case 'plastic':
        tone('noise', 1966, 431, 0.136, 0.55);
        tone('triangle', 378, 154, 0.137, 0.29);
        break;
      case 'metal':
        tone('noise', 3714, 691, 0.145, 0.43);
        tone('sine', 824, 756, 0.37, 0.21);
        tone('sine', 1344, 1176, 0.25, 0.159, 0.017);
        break;
      case 'timber':
        tone('triangle', 214, 103, 0.142, 0.48);
        tone('noise', 1130, 142, 0.216, 0.61);
        break;
      case 'thud':
        tone('noise', 531, 88, 0.191, 0.685);
        tone('sine', 133, 64, 0.135, 0.32);
        break;
      case 'bounce':
        tone('sine', 191, 63, 0.17, 0.67);
        tone('noise', 2218, 219, 0.076, 0.35);
        break;
      case 'glass':
        for (let i = 0; i < 8; i++)
          tone('triangle', 1670 + i * 373, 1640 + i * 227, 0.28, 0.11, 0.023 * i);
        tone('noise', 9857, 2455, 0.715, 0.45);
        break;
      case 'water':
        tone('noise', 875, 5349, 0.98, 0.29);
        break;
      case 'impact':
        tone('noise', 3307, 78, 0.49, 1);
        tone('sawtooth', 123, 30, 0.331, 0.3);
        tone('sine', 106, 35, 0.515, 0.9);
        break;
      case 'bridge':
        for (const f of [627, 941, 1542]) tone('sine', f, f * 0.988, 0.89, 0.21);
        break;
      case 'horn':
        for (let f of [331, 412]) tone('sawtooth', f, f * 0.97, 0.52, 0.25);
        break;
      case 'profit':
        for (let [i, f] of [392, 494, 587, 784].entries())
          tone('triangle', f, f, 0.34, 0.26, i * 0.066);
        break;
      case 'alert':
        tone('square', 411, 284, 0.221, 0.109);
        tone('square', 347, 252, 0.32, 0.098, 0.135);
        break;
    }
  }
  update(s, active) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime;
    if (!active) {
      if (this.active)
        for (let item of [this.idle, this.pull, this.skid, this.wail, this.rush, this.surf, this.foam])
          item.g.setTargetAtTime(0, t, 0.022);
      this.active = false;
      return;
    }
    this.active = true;
    const c = s.riding;
    const speed = c ? Math.abs(c.speed) : 0;
    const pull = c ? Math.abs(c.engine) : 0;
    const rpm =
      850 +
      pull * 687 +
      Math.max(0, speed * (speed < 10 ? 390 : speed < 21 ? 217 : speed < 32 ? 160 : 120)) +
      Math.min(1600, (c?.skid || 0) * 135);
    this.rpm += (rpm - this.rpm) * 0.22;
    const driving = c?.health > 0;
    for (let [track, k, vol] of [
      [this.idle, 2, 0.148],
      [this.pull, 4, 0.038],
    ]) {
      track.source.frequency.setTargetAtTime((this.rpm * k) / 60, t, 0.035);
      track.g.setTargetAtTime(driving ? vol * (1 + pull * 1.1) : 0, t, 0.086);
    }
    this.pull.filter.frequency.setTargetAtTime(230 + pull * 398, t, 0.05);
    this.rush.g.setTargetAtTime(0.023 + speed * 0.006, t, 0.186);
    this.skid.g.setTargetAtTime(
      c?.skid > 1.68 && speed > 2.5 ? clamp(c.skid * 0.026, 0, 0.31) : 0,
      t,
      0.08
    );
    this.skid.filter.frequency.setTargetAtTime(1460 + Math.sin(t * 56) * 77, t, 0.032);
    let dist = 1000;
    for (let car of s.cops)
      if (!car.inactive) dist = Math.min(dist, distance(s.position(), car.body.translation()));
    this.wail.g.setTargetAtTime(clamp(1 - dist / 99, 0, 1) * 0.121, t, 0.046);
    this.wail.source.frequency.setTargetAtTime(676 + Math.sin(t * 5.2) * 222, t, 0.035);
    if (s.geo && t > this.waveAt) {
      this.waveAt = t + 0.24;
      this.coast = shoreMix(s.geo, s.position());
      const phase = 0.83 * t + 0.714 * Math.sin(t * 0.39);
      const swell = (0.5 + 0.5 * Math.cos(phase)) ** 2;
      const wash = 0.5 + 0.5 * Math.cos(phase - 0.86);
      const amount = this.coast * (driving ? 0.71 : 1);
      this.surf.filter.frequency.setTargetAtTime(414 + swell * 507, t, 0.207);
      this.surf.g.setTargetAtTime(amount * (0.083 + 0.21 * swell), t, 0.188);
      this.foam.g.setTargetAtTime(amount * (0.029 + 0.115 * wash ** 3), t, 0.264);
    }
    if (!driving && t > this.ambientAt) {
      this.ambientAt = t + 4 + Math.random() * 13;
      if (this.coast > 0.24) {
        // A short falling call with a fainter answer.
        for (const delay of [0, 0.39]) {
          this.tone('sine', 1288, 746, 0.369, 0.033, delay);
          this.tone('triangle', 2530, 1529, 0.282, 0.008, delay + 0.025);
        }
      } else
        for (let i = 0; i < 3; i++)
          this.tone('sine', 1170 + i * 400, 1961 + i * 413, 0.13, 0.041, i * 0.137);
    }
  }
}
