// Small synthesized backing track. Schedule ahead on the audio clock so the
// beat stays even when a frame takes longer to render.
let ctx,
  output,
  motor,
  volume,
  next = 0,
  beat = 0,
  timer,
  course = 0;
export let sound = true;
export function audio() {
  if (!sound || !window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    output = ctx.createGain();
    output.gain.value = 0.85;
    output.connect(ctx.destination);
    volume = ctx.createGain();
    volume.gain.value = 0;
    volume.connect(output);
    motor = ctx.createOscillator();
    motor.type = "triangle";
    motor.connect(volume);
    motor.start();
  }
  ctx.resume();
}
export function toggle() {
  sound = !sound;
  if (ctx) output.gain.setTargetAtTime(sound ? 0.85 : 0, ctx.currentTime, 0.01);
  audio();
  beep(640);
}
export function beep(
  freq,
  duration = 0.13,
  end = freq,
  loudness = 0.09,
  type = "sine",
  start = ctx?.currentTime,
) {
  if (!ctx || !sound) return;
  let osc = ctx.createOscillator(),
    amp = ctx.createGain();
  osc.type = type;
  osc.connect(amp);
  amp.connect(output);
  osc.frequency.setValueAtTime(freq, start);
  osc.frequency.exponentialRampToValueAtTime(end, start + duration);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(loudness, start + 0.009);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.start(start);
  osc.stop(start + duration);
}
const melodies = [
  [12, 16, 19, 21, 19, null, 16, 14, 12, null, 7, 9, 12, 14, 16, null],
  [12, 19, 17, 16, null, 12, 16, 19, 21, 19, 17, null, 16, 14, 12, 7],
  [12, 15, 19, 22, null, 19, 17, 15, 10, 14, 17, null, 19, 17, 14, 10],
];
function schedule() {
  if (next < ctx.currentTime) next = ctx.currentTime + 0.015;
  while (next < ctx.currentTime + 0.23) {
    let step = beat % 16,
      bar = Math.floor(beat / 16) % 4;
    let root =
      [146.83, 164.81, 130.81][course] *
      2 ** ((course === 2 ? [0, -2, -4, -5] : [0, -3, 5, -5])[bar] / 12);
    let note = melodies[course][step];
    if (note !== null) {
      let hz = root * 2 ** (note / 12);
      beep(hz, 0.205, hz, 0.018, "triangle", next);
    }
    if (step % 2 === 0 || step === 7) {
      let hz = root * (step % 4 === 0 ? 0.5 : 0.75);
      beep(hz, 0.19, hz, 0.03, "triangle", next);
    }
    if (step % 4 === 0) beep(160, 0.14, 42, 0.061, "sine", next);
    if (step % 8 === 4) beep(480, 0.075, 100, 0.014, "triangle", next);
    if (step % 2 === 0) beep(7500, 0.042, 2700, 0.006, "sine", next);
    beat++;
    next += [0.112, 0.104, 0.119][course];
  }
}
export function engine(speed, track, racing) {
  if (!ctx) return;
  motor.frequency.setTargetAtTime(
    43 + Math.abs(speed) * 2.65,
    ctx.currentTime,
    0.07,
  );
  volume.gain.setTargetAtTime(
    0.025 + Math.abs(speed) * 0.00065,
    ctx.currentTime,
    0.05,
  );
  if (racing && !timer) {
    course = track;
    next = 0;
    schedule();
    timer = setInterval(schedule, 85);
  }
}
export function quiet(reset = false) {
  if (reset) beat = 0;
  if (!ctx) return;
  clearInterval(timer);
  timer = null;
  volume.gain.setTargetAtTime(0, ctx.currentTime, 0.022);
}

// One note for each star as it lands in the five-star boost meter.
export function starChime(count) {
  const pitch = [523, 659, 784, 988, 1175][count - 1];
  beep(pitch, count === 5 ? 0.56 : 0.28, pitch * 1.03, 0.07);
}

export function victoryChime() {
  if (!ctx || !sound) return;
  [523, 659, 784, 1046].forEach((note, i) =>
    beep(
      note,
      i === 3 ? 0.86 : 0.36,
      note,
      0.08,
      "sine",
      ctx.currentTime + 0.145 * i,
    ),
  );
}
