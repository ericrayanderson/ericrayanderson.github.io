import { readPad } from "./gamepad.js";
import { KidsLandscape } from "./landscape.js";
import { makeStarMeter } from "./star-meter.js";
import { TiltSteering } from "./tilt.js";
import {
  startKidsRace,
  driveKidsRace,
  drawStars,
  starGoal,
  turboDuration,
} from "./kids.js";
import {
  audio,
  beep,
  engine,
  quiet,
  toggle,
  sound,
  victoryChime,
} from "./sound.js";
import "./style.css";
import * as T from "three";
import { group, V, ball, box, kart, paints } from "./art";
import { makeWorld, tracks } from "./world";
const $ = (id) => document.getElementById(id);
const icons = {
  wheel:
    '<circle cx="12" cy="12" r="9.8" stroke-width="3"/><path d="M2.6 10.2 12 12l9.4-1.8M12 12v9" stroke-width="2.8"/><circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/><path d="M12 1.2v3.5" stroke="#ffcb1d" stroke-linecap="butt" stroke-width="2.6"/>',
  star: '<path fill="#ffda22" stroke="#b65e09" stroke-width="1.25" d="m12 1 3.25 6.95 7.55 1.1-5.5 5.27 1.31 7.55L12 18.25l-6.61 3.62 1.31-7.55-5.5-5.27 7.55-1.1z"/><path fill="#fff798" stroke="none" d="m12 3.3 2.65 5.8 6.1.78-7.36 1.53L12 15l-1.25-3.59-7.5-1.53 6.1-.78Z"/>',
  flag: '<path d="M4 22V3h16v12H4" stroke="white" fill="white"/><path fill="#121d3d" stroke="none" d="M4 3h4v4H4zm8 0h4v4h-4zM8 7h4v4H8zm8 0h4v4h-4zM4 11h4v4H4zm8 0h4v4h-4z"/>',
  replay: '<path d="M4 10a8.4 8.4 0 1 1 1 7M4 4v6h6" stroke-width="3"/>',
  home: '<path d="M2 11l10-8 10 8M5 9v12h5v-7h4v7h5V9"/>',
  left: '<path d="M16 4L8 12l8 8" stroke-width="4"/>',
  right: '<path d="M8 4l8 8-8 8" stroke-width="4"/>',
  Turbo: '<path d="M3 5l7 7-7 7M13 5l7 7-7 7" stroke-width="3.5"/>',
  Pulse:
    '<circle cx="12" cy="12" r="4"/><path d="M6 5a9 9 0 0 0 0 14M18 5a9 9 0 0 1 0 14"/>',
  Shield: '<path d="M12 2l9 4v5q0 7-9 11-9-4-9-11V6Z"/>',
  play: '<path fill="currentColor" d="M6 3L21 12 6 21Z"/>',
  pad: '<path d="M7 5h10q4 0 5 13-1 4-6-1H8q-5 5-6 1Q3 5 7 5ZM6 11h4M8 9v4m7-1h.2M18 10h.2"/>',
  full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  pause: '<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
};
const icon = (id) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' +
  icons[id] +
  "</svg>";
document
  .querySelectorAll("[data-icon]")
  .forEach((e) => (e.innerHTML = icon(e.dataset.icon)));
$("audio").innerHTML = icon("sound");
const drawStarMeter = makeStarMeter($("starBoost"), icon("star"));
let renderer;
try {
  renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
} catch (error) {
  $("home").hidden = true;
  document.querySelector(".tools").hidden = true;
  $("modal").hidden = false;
  document.querySelector("h1").textContent = "Turbo Tails";
  document.querySelector("article").textContent =
    "This game needs WebGL 2. Enable hardware acceleration in your browser or open the game in an up-to-date browser.";
  throw error;
}
$("view").append(renderer.domElement);
let scene = new T.Scene(),
  camera = new T.PerspectiveCamera(42, 1, 0.09, 620);
let sun = new T.DirectionalLight(0xfff1d4, 2.3);
sun.position.set(-5, 9, 5);
scene.add(sun, new T.HemisphereLight(0xfffeff, 0xffdbea, 1.69));
let cars = paints.map((_, i) => kart(scene, i)),
  me = cars[0];
let world,
  course = 0,
  mode = "home",
  time = 0;
// A bookmarked Kids Mode link takes precedence over the last race on this device.
function preferredRace() {
  const chosen = new URLSearchParams(location.search).get("mode");
  if (chosen === "kids" || chosen === "classic") return chosen === "kids";
  try {
    return localStorage.getItem("turbo-tails-mode") === "kids";
  } catch {
    return false;
  }
}
const kidsFirst = preferredRace();
let kidsSelected = kidsFirst,
  ride = null;
if (kidsFirst) $("start").before($("kids"));
function selectRace(kids) {
  kidsSelected = kids;
  $("kids").classList.toggle("gold", kids);
  $("start").classList.toggle("gold", !kids);
}
selectRace(kidsFirst);
function load(id) {
  course = (id + tracks.length) % tracks.length;
  if (world) {
    scene.remove(world.root);
    world.root.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  }
  world = makeWorld(scene, course);
  $("track").textContent = world.name;
  $("trackno").textContent = "COURSE 0" + (course + 1) + " / 03";
  drawMap("preview");
}
function drawMap(id) {
  let a = $(id),
    ctx = a.getContext("2d"),
    w = a.width,
    h = a.height;
  ctx.clearRect(0, 0, w, h);
  let pts = (world.mapPoints ??= Array.from(
    { length: 140 },
    (_, i) => world.at((world.length * i) / 140).p,
  ));
  let bounds = (world.mapBounds ??= new T.Box3().setFromPoints(pts)),
    mid = bounds.getCenter(new V()),
    size = bounds.getSize(new V());
  let scale = Math.min((w - 24) / size.x, (h - 24) / size.z);
  const xy = (p) => [
    (p.x - mid.x) * scale + w / 2,
    (p.z - mid.z) * scale + h / 2,
  ];
  ctx.beginPath();
  for (let p of pts) ctx.lineTo(...xy(p));
  ctx.closePath();
  ctx.strokeStyle = "#15203b";
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.strokeStyle = "white";
  ctx.lineWidth = 7;
  ctx.stroke();
  for (let car of id === "preview" ? [me] : cars.slice().reverse()) {
    if (car !== me && car.finish) continue;
    let p = world.at(car.d || 0).p;
    ctx.beginPath();
    ctx.arc(...xy(p), car === me ? 11 : 8, 0, 7);
    ctx.fillStyle =
      car === me
        ? "#ffcc00"
        : "#" + paints[cars.indexOf(car)].toString(16).padStart(6, "0");
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#132039";
    ctx.stroke();
  }
}
$("prev").onclick = () => load(course - 1);
$("next").onclick = () => load(course + 1);
let quality = 1,
  frames = 0,
  period = 0,
  renderWidth = 0,
  renderHeight = 0;
const tilt = new TiltSteering();
const landscape = new KidsLandscape($("stage"), tilt, resize);
function resize() {
  const { width, height } = landscape.measure();
  // A rotation often swaps the browser dimensions without changing the
  // game dimensions. Keep the current WebGL buffer in that case.
  const ratio = Math.min(devicePixelRatio, 1.6, 1800 / width) * quality;
  if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
  if (renderWidth !== width || renderHeight !== height) {
    renderWidth = width;
    renderHeight = height;
    renderer.setSize(width, height);
  }
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
onresize = resize;
resize();
load(0);
let smoke = group(scene);
for (let i = 0; i < 19; i++) {
  let r = 0.1 + Math.abs(Math.sin(i * 15)) * 0.26 + i * 0.015;
  ball(
    smoke,
    0xf9fbff,
    1.39 + i * 0.14,
    r * 0.76,
    -0.34 - i * 0.12,
    r,
    r,
    r,
    7,
  );
}
function title() {
  let portrait = camera.aspect <= 1;
  camera.fov = portrait ? 58 : 42;
  let dist = portrait
    ? Math.max(7.45, 4.25 / camera.aspect)
    : Math.max(6.2, 8.3 / camera.aspect);
  camera.position.set(0, 1.32 + 0.12 * dist, dist);
  camera.lookAt(0, 1.32, 0);
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    portrait ? 0 : -innerWidth * 0.185,
    innerHeight * (portrait ? -0.155 : -0.038),
    innerWidth,
    innerHeight,
  );
  cars.forEach((car, i) => (car.g.visible = !i));
  me.g.position.set(0, 0.01, 0);
  me.g.rotation.y = -0.76;
  me.head.rotation.y = 0.33;
  me.head.rotation.z = -0.08;
  me.head.position.y = 1.87 + 0.018 * Math.sin(time * 3);
}
let last = performance.now(),
  lastDraw = 0;
let pad = {};
function handlePad() {
  let connected = pad.connected;
  pad = readPad();
  if (!pad.connected) {
    if (connected && (mode === "race" || mode === "count")) pause();
    return;
  }
  if (!$("modal").hidden) {
    // Let the child see their prize even if they are tapping the hop button.
    if (ride && mode === "finish" && performance.now() < ride.showPrizeUntil)
      return;
    let buttons = Array.from(
      document.querySelectorAll("footer button:enabled"),
    );
    if (pad.down || pad.up) {
      let index = buttons.indexOf(document.activeElement);
      buttons[
        (index + (pad.down ? 1 : -1) + buttons.length) % buttons.length
      ].focus();
    }
    if (pad.ok || (ride && mode === "finish" && (pad.start || pad.cancel))) {
      const active = document.activeElement;
      (buttons.includes(active) ? active : buttons[0]).click();
    } else if (pad.cancel || pad.start) {
      if (mode === "paused") pause();
      else if (mode === "home") closeDialog();
    }
  } else if (mode === "home") {
    if (pad.left || pad.right) load(course + (pad.right ? 1 : -1));
    if (pad.ok || pad.start || (kidsSelected && pad.face)) start();
    else if (pad.up || pad.down) selectRace(pad.up ? kidsFirst : !kidsFirst);
    else if (pad.item) $("help").click();
  } else if (pad.start) pause();
  else if (ride && pad.face) hop();
  else if (pad.item) use();
}
function frame(now) {
  handlePad();
  // A still menu only needs enough frames for the idle animation.
  if (mode === "home" && now - lastDraw < 33) {
    requestAnimationFrame(frame);
    return;
  }
  lastDraw = now;
  let delta = (now - last) / 1000,
    dt = Math.min(0.28, delta);
  time += dt;
  last = now;
  if (tilt.enabled) updateTilt(dt);
  if (ride && mode === "finish" && ride.nextIn) advanceKids(dt);
  if (mode === "count" || mode === "race") {
    period += delta;
    if (++frames >= 10) {
      let avg = period / frames;
      let next =
        avg > 0.05
          ? Math.max(0.45, quality * 0.76)
          : avg < 0.019
            ? Math.min(1, quality + 0.05)
            : quality;
      if (next !== quality) {
        quality = next;
        resize();
      }
      frames = period = 0;
    }
  }
  smoke.visible = mode === "home";
  world.gate.visible = !smoke.visible;
  if (mode === "home") {
    title();
    for (let o of world.items) o.g.visible = true;
  } else race(dt);
  const wheelAngle = mode === "home" ? tilt.steer : steeringInput();
  for (const wheel of me.frontWheels) wheel.rotation.y = -wheelAngle * 0.38;
  world.dome.position.copy(camera.position);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
let splits = [],
  driftHold = 0,
  keys = {},
  elapsed = 0,
  count = 0,
  held = "",
  charge = 0,
  rank = 6,
  flash = "",
  flashTime = 0;
$("audio").onclick = () => {
  toggle();
  $("audio").innerHTML = icon(sound ? "sound" : "mute");
};
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $("full").hidden = true;
  }
};
if (!document.fullscreenEnabled) $("full").hidden = true;
function closeDialog() {
  if (askingForTilt) {
    askingForTilt = false;
    tilt.disable();
  }
  $("modal")
    .querySelectorAll(".confetti")
    .forEach((piece) => piece.remove());
  $("modal").hidden = true;
  $("home").inert = false;
  $("hud").inert = false;
  document.querySelector(".tools").inert = false;
}
function dialog(title, body, actions) {
  $("modal").hidden = false;
  document.querySelector("h1").textContent = title;
  document.querySelector("article").innerHTML = body;
  document.querySelector("section").scrollTop = 0;
  $("home").inert = true;
  $("hud").inert = true;
  document.querySelector(".tools").inert = true;
  let foot = document.querySelector("footer");
  foot.replaceChildren();
  actions.forEach(([text, fn, symbol], i) => {
    let b = document.createElement("button");
    b.textContent = text;
    if (symbol) b.insertAdjacentHTML("afterbegin", icon(symbol));
    if (!i) b.className = "gold";
    b.onclick = () => {
      closeDialog();
      fn();
    };
    foot.append(b);
  });
  foot.firstChild.focus({ preventScroll: true });
}
// Motion access is opt-in on each page load, including bookmarked Kids Mode.
const touchDevice =
  navigator.maxTouchPoints > 0 || matchMedia("(any-pointer: coarse)").matches;
let askingForTilt = false;
let autoTilt =
  touchDevice &&
  window.isSecureContext &&
  !!(window.DeviceOrientationEvent || window.DeviceMotionEvent);
let kidsOnlyTilt = false;
const wheelButton = $("tilt");
showWheelButton();
function showWheelButton() {
  const racing = $("home").hidden;
  wheelButton.hidden = !touchDevice || (racing && !tilt.enabled);
  $("kidsNote").textContent =
    autoTilt || tilt.enabled ? "1 lap · Tilt to steer" : "1 lap · Just steer";
  if (!tilt.enabled) {
    $("kidTouch").hidden = false;
    $("kidWheel").hidden = true;
  }
  wheelButton.setAttribute("aria-pressed", String(tilt.enabled));
  wheelButton.setAttribute(
    "aria-label",
    racing ? "Center wheel" : "Tilt steering",
  );
  wheelButton.title = racing ? "Center wheel" : "Tilt steering";
  wheelButton.querySelector("span").textContent = tilt.enabled
    ? "Tilt on"
    : "Tilt steering";
  wheelButton.firstElementChild.style.transform = "";
  wheelButton.classList.remove("noReading");
}
function exitTilt() {
  showWheelButton();
  if (mode === "paused") pause();
}
const tiltHelp = {
  waiting: "Hold the screen facing you. Waiting for motion…",
  ready:
    "Lower the left or right edge to steer. Tap the wheel to set straight ahead.",
  flat: "Lift the screen toward you like a steering wheel.",
  missing:
    "No motion detected. Try Safari on a phone or tablet, or turn tilt off to use the arrows.",
};
async function openTilt(forKids = false) {
  if (!tilt.enabled) {
    askingForTilt = true;
    dialog(
      "Tilt steering",
      "<p>Allow motion access to steer with your screen.</p>",
      [["Cancel", exitTilt]],
    );
    const result = await tilt.enable();
    if (!askingForTilt || result === "cancelled") return;
    askingForTilt = false;
    autoTilt = result === "enabled";
    if (forKids) {
      // The Kids Mode tap is also the permission gesture. No settings or
      // calibration dialog stands between a child and the race.
      kidsOnlyTilt = autoTilt;
      closeDialog();
      start();
      return;
    }
    if (!autoTilt) {
      showWheelButton();
      const reason = {
        denied:
          "Motion access is off. Check this site’s motion permissions in your browser to try again.",
        insecure: "Open Turbo Tails over HTTPS to use motion controls.",
        unsupported:
          "This browser doesn’t offer motion controls. Try Safari on your iPad or iPhone.",
      };
      dialog("Tilt steering", "<p>" + reason[result] + "</p>", [
        ["Use arrows", exitTilt],
      ]);
      return;
    }
  }
  showWheelButton();
  dialog(
    "Tilt steering",
    '<div id="wheelPreview">' +
      icon("left") +
      '<button id="centerWheel" aria-label="Center wheel">' +
      icon("wheel") +
      "<span>Center wheel</span></button>" +
      icon("right") +
      '</div><p id="tiltHelp" role="status"></p>',
    [
      [mode === "paused" ? "Resume" : "Done", exitTilt],
      [
        "Turn off",
        () => {
          autoTilt = false;
          tilt.disable();
          exitTilt();
        },
      ],
    ],
  );
  $("centerWheel").onclick = () => tilt.center();
  updateTilt(0);
}
function centerWheel(button) {
  tilt.center();
  button.animate?.(
    [{ backgroundColor: "#0eac9a" }, { backgroundColor: "#0c1936e8" }],
    { duration: 500 },
  );
}
$("kidWheel").onclick = () => centerWheel($("kidWheel"));
wheelButton.onclick = () => {
  if (mode === "home") openTilt();
  else if (tilt.status === "ready") centerWheel(wheelButton);
  else {
    pause();
    openTilt();
  }
};
function updateTilt(dt) {
  tilt.update(dt);
  landscape.followGrip();
  const ready = tilt.status === "ready";
  const angle = "rotate(" + Math.round(tilt.steer * 58) + "deg)";
  if (!ride) {
    wheelButton.firstElementChild.style.transform = angle;
    wheelButton.classList.toggle("noReading", !ready);
  }
  if (ride && mode !== "finish") {
    const wheel = $("kidWheel");
    // Don't treat thumbs resting on the bezel as steering inputs. If a
    // sensor goes away, let the child use the arrows until it comes back.
    if (touchZone.hidden !== ready) {
      fingers.clear();
      touchZone.hidden = ready;
    }
    const hideWheel = !ready && tilt.status !== "flat";
    if (wheel.hidden !== hideWheel) wheel.hidden = hideWheel;
    if (wheel.disabled !== !ready) wheel.disabled = !ready;
    wheel.children[1].style.transform = angle;
    wheel.children[0].classList.toggle("lit", tilt.steer < -0.08);
    wheel.children[2].classList.toggle("lit", tilt.steer > 0.08);
    const hint = ready
      ? mode === "count"
        ? "Tilt to steer"
        : ""
      : "Lift to steer";
    if (wheel.lastElementChild.textContent !== hint)
      wheel.lastElementChild.textContent = hint;
    if (ready) ride.usedTilt = true;
    if (mode === "race" && Math.abs(tilt.steer) > 0.15) ride.turned = true;
  }
  if ($("modal").hidden || !$("wheelPreview")) return;
  const preview = $("wheelPreview");
  preview.firstElementChild.classList.toggle("lit", tilt.steer < -0.08);
  preview.lastElementChild.classList.toggle("lit", tilt.steer > 0.08);
  $("centerWheel").firstElementChild.style.transform = angle;
  $("centerWheel").disabled = !ready;
  document.querySelector("footer button").disabled = !ready;
  if ($("tiltHelp").textContent !== tiltHelp[tilt.status])
    $("tiltHelp").textContent = tiltHelp[tilt.status];
}
const row = (a, b) => "<div>" + a + "<span>" + b + "</span></div>";
$("help").onclick = () => {
  let touch = touchDevice;
  let controls = touch
    ? row("Accelerate / Brake", "Go / Brake") +
      row("Steer", "Left and right arrows") +
      row("Drift with throttle", "Hold Drift while turning") +
      row("Use item", "Tap the item") +
      row("Pause", "Pause icon")
    : row("Accelerate", "↑ or W") +
      row("Steer", "← → or A D") +
      row("Brake / Reverse", "↓ or S") +
      row("Drift", "Hold Shift while turning") +
      row("Use item", "Space") +
      row("Pause / Sound", "Esc or P / M");
  if (pad.connected)
    controls += row("Gamepad", "Stick · A gas · B brake · RB drift · X item");
  dialog(
    "Controls",
    '<p class="kidsInfo">' +
      icon("star") +
      " Kids Mode · 1 lap</p><p>" +
      (pad.connected
        ? "Use the D-pad to highlight the star. Press Start to play. Steer with the stick. Any face button makes the kart hop."
        : touch
          ? "Hold the screen sideways. Tap Kids Mode and allow motion. Tilt to steer, or use the arrows if tilt is off. Keep tilting to play the next track."
          : "Press K to play. Steer with the arrows for extra stars. Press Space to hop.") +
      " The kart drives itself. Collect five stars for turbo!</p>" +
      (touch
        ? "<p>Tilt steering · Tap the wheel on the main menu and allow motion. Hold the screen facing you and turn it like a wheel. Tap the wheel during a race to center it.</p>"
        : "") +
      "<p>Classic Race · 3 laps</p>" +
      controls +
      "<p>Release " +
      (touch ? "Drift" : "Shift") +
      " when the bar turns blue for a boost. Hit orange pads to jump.</p><p>Lightning cubes give you Turbo, Pulse or Shield. Pulse slows nearby rivals. Shield protects against bumps and rough ground.</p>" +
      '<a href="https://github.com/ericrayanderson/ericrayanderson.github.io/tree/master/turbo-tails" target="_blank" rel="noopener noreferrer">Source on GitHub</a>',
    [["Got it", () => {}]],
  );
};
function home() {
  mode = "home";
  quality = 1;
  landscape.setActive(false);
  resize();
  ride = null;
  if (kidsOnlyTilt) {
    tilt.disable();
    kidsOnlyTilt = false;
  }
  document.body.classList.remove("kidsRace");
  if (world.starCourse) world.starCourse.visible = false;
  $("home").hidden = false;
  $("hud").hidden = true;
  $("pause").hidden = true;
  showWheelButton();
  me.g.rotation.set(0, 0, 0);
  me.body.rotation.set(0, 0, 0);
  me.body.position.y = 0;
  me.head.rotation.x = 0;
  effects.visible = false;
  me.d = 0;
  drawMap("preview");
}
function pause() {
  if (mode === "paused") {
    closeDialog();
    mode = count > 0 ? "count" : "race";
    audio();
    return;
  }
  if (!["race", "count"].includes(mode)) return;
  keys = {};
  fingers.clear();
  mode = "paused";
  quiet();
  dialog(
    "Paused",
    ride
      ? icon("star") + " Kids Mode · " + world.name
      : world.name + " • " + clock(elapsed),
    [
      ["Resume", pause, ride && "play"],
      ...(touchDevice ? [["Tilt steering", openTilt, "wheel"]] : []),
      ["Restart", start, ride && "replay"],
      ["Main menu", home, ride && "home"],
    ],
  );
}
$("pause").onclick = pause;
onblur = () => {
  keys = {};
  if (mode === "race" || mode === "count") pause();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) onblur();
});
function start() {
  quiet(true);
  audio();
  document.activeElement.blur();
  mode = "count";
  splits = [];
  driftHold = 0;
  period = frames = 0;
  waveTime = 0;
  drift = 0;
  rank = 6;
  elapsed = 0;
  count = 3;
  held = "";
  charge = 0;
  flashTime = 0;
  keys = {};
  fingers.clear();
  $("home").hidden = true;
  $("hud").hidden = false;
  $("pause").hidden = false;
  showWheelButton();
  camera.clearViewOffset();
  effects.visible = true;
  cars.forEach((car, i) => {
    Object.assign(car, {
      x: i % 2 ? -2.2 : 2.2,
      d: -2 - (5 - i) * 3,
      v: 0,
      angle: 0,
      boost: 0,
      guard: 0,
      slow: 0,
      air: 0,
      bump: 0,
      finish: 0,
    });
    car.g.visible = true;
    car.head.rotation.set(0, 0, 0);
    car.head.position.y = 1.87;
  });
  ride = kidsSelected ? startKidsRace(world, cars) : null;
  try {
    localStorage.setItem("turbo-tails-mode", ride ? "kids" : "classic");
  } catch {}
  document.body.classList.toggle("kidsRace", !!ride);
  landscape.setActive(!!ride && touchDevice);
  if (world.starCourse) world.starCourse.visible = false;
  if (ride) {
    drawStarMeter(null);
    $("stars").textContent = "0";
    $("starCounter").classList.remove("collected");
  }
  for (let o of world.items) {
    o.ready = 0;
    o.g.visible = !ride;
  }
  beep(440);
}
$("start").onclick = () => {
  selectRace(false);
  start();
};
$("kids").onclick = (event) => {
  selectRace(true);
  // Let keyboard and controller starts work without a sensor prompt.
  if (autoTilt && !tilt.enabled && event.isTrusted) {
    audio();
    openTilt(true);
  } else start();
};
function alertText(text, t = 0.8) {
  flash = text;
  flashTime = t;
}
function hop() {
  if (!ride || mode !== "race" || me.air || ride.hopDelay > 0) return;
  me.air = 0.65;
  ride.hopDelay = 0.95;
  beep(350, 0.22, 730, 0.04);
}
function use() {
  if (!held || mode !== "race") return;
  if (held === "Turbo") {
    me.boost = 2.3;
    beep(280, 0.45, 1200);
  }
  if (held === "Shield") {
    me.guard = 6;
    beep(490, 0.45, 980);
  }
  if (held === "Pulse") {
    for (let car of cars.slice(1))
      if (Math.abs(car.d - me.d) < 50) car.slow = 2;
    waveTime = 0.65;
    beep(1250, 0.6, 70);
  }
  alertText(held.toUpperCase() + "!");
  held = "";
}
$("item").onclick = use;
onkeydown = (e) => {
  if (e.code === "KeyM" && !e.repeat) {
    $("audio").click();
    return;
  }
  if (e.code === "Escape" || e.code === "KeyP") {
    if (!e.repeat) {
      if (mode === "home" && !$("modal").hidden) closeDialog();
      else pause();
    }
    return;
  }
  if (!$("modal").hidden) return;
  if (mode === "home") {
    if (!e.repeat && e.code === "KeyK") $("kids").click();
    if (!e.repeat && (e.code === "ArrowDown" || e.code === "ArrowUp")) {
      e.preventDefault();
      selectRace(e.code === "ArrowUp" ? kidsFirst : !kidsFirst);
      $(kidsSelected ? "kids" : "start").focus({ preventScroll: true });
    }
    if (
      !e.repeat &&
      e.code === "Enter" &&
      document.activeElement === document.body
    )
      start();
    if (!e.repeat && (e.code === "ArrowLeft" || e.code === "ArrowRight"))
      load(course + (e.code === "ArrowLeft" ? -1 : 1));
    return;
  }
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) {
      if (ride) hop();
      else use();
    }
  }
  keys[e.code] = true;
};
onkeyup = (e) => (keys[e.code] = false);
// Kids can press anywhere on their side of the screen and slide across
// without lifting. If both thumbs are down, the kart recenters.
const fingers = new Map();
const touchZone = $("kidTouch");
function hopWidth() {
  return !landscape.active && camera.aspect <= 1 ? 0.2 : 0.12;
}
function touchDirection(x) {
  return x < 0.5 ? -1 : 1;
}
touchZone.onpointerdown = (e) => {
  if (!ride) return;
  const { x, y } = landscape.point(e);
  const overKart = Math.abs(x - 0.5) < hopWidth() && Math.abs(y - 0.64) < 0.2;
  if (overKart) hop();
  touchZone.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, overKart ? 0 : touchDirection(x));
};
touchZone.onpointermove = (e) => {
  if (!fingers.has(e.pointerId)) return;
  const { x } = landscape.point(e);
  if (!fingers.get(e.pointerId) && Math.abs(x - 0.5) < hopWidth()) return;
  fingers.set(e.pointerId, touchDirection(x));
};
touchZone.onlostpointercapture =
  touchZone.onpointerup =
  touchZone.onpointercancel =
    (e) => fingers.delete(e.pointerId);
for (let el of document.querySelectorAll("#touch [data-key]")) {
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    keys[el.dataset.key] = true;
  };
  el.onlostpointercapture =
    el.onpointercancel =
    el.onpointerup =
      () => (keys[el.dataset.key] = false);
}
const clamp = (x, a, b) => Math.max(a, Math.min(x, b)),
  ease = (v, t, k, dt) => v + (t - v) * (1 - Math.exp(-k * dt));
const clock = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":") +
  "." +
  String(Math.floor(t * 100) % 100).padStart(2, "0");
const ordinal = (n) => n + (["", "st", "nd", "rd"][n] || "th");
function nextKidsTrack() {
  load(course + 1);
  start();
}
function advanceKids(dt) {
  // Count down only while the tablet is being held up. An idle lap won't
  // launch another one, and every celebration still has an immediate exit.
  const holding =
    tilt.status === "ready" && !document.hidden && document.hasFocus();
  if (holding && Math.abs(tilt.steer) > 0.15) ride.turned = true;
  const active = holding && ride.turned;
  if (active) ride.nextIn = Math.max(0, ride.nextIn - dt);
  const label = $("nextIn");
  const text = active
    ? "Next track in " + Math.ceil(ride.nextIn)
    : holding
      ? "Tilt to play the next track"
      : "Lift the screen to continue";
  if (label.textContent !== text) label.textContent = text;
  if (!ride.nextIn) {
    closeDialog();
    nextKidsTrack();
  }
}
function finish() {
  mode = "finish";
  $("pause").hidden = true;
  quiet();
  if (ride) {
    ride.showPrizeUntil = performance.now() + 1000;
    ride.nextIn = tilt.enabled && ride.usedTilt ? 7 : 0;
    victoryChime();
    dialog(
      "You did it!",
      '<span class="prize">' +
        icon("star") +
        '</span><p class="starTotal">' +
        ride.stars +
        " stars!</p>" +
        (ride.nextIn ? '<p id="nextIn">Next track in 7</p>' : ""),
      [
        ["Play again", start, "replay"],
        ["Next track", nextKidsTrack, "right"],
        ["Main menu", home, "home"],
      ],
    );
    if (ride.nextIn) advanceKids(0);
    celebrate();
    return;
  }
  let record = 0;
  try {
    let k = "turbo-tails-" + course;
    record = Number(localStorage.getItem(k));
    if (!record || elapsed < record) localStorage.setItem(k, elapsed);
  } catch {}
  beep(660, 0.7, 1320);
  dialog(
    ordinal(rank) + " place",
    world.name +
      splits
        .map((n, i) => row("Lap " + (i + 1), clock(n - (splits[i - 1] || 0))))
        .join("") +
      row("Race time", clock(elapsed)) +
      row(
        !record || elapsed < record ? "New best!" : "Personal best",
        clock(record ? Math.min(elapsed, record) : elapsed),
      ),
    [
      ["Race again", start],
      [
        "Next course",
        () => {
          load(course + 1);
          start();
        },
      ],
      ["Main menu", home],
    ],
  );
}
function celebrate() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#ffdf2d", "#20f5da", "#ff657e", "#b590ff", "#8ee8ff"];
  for (let i = 0; i < 48; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.left = ((i * 37) % 100) + "%";
    piece.style.animationDelay = (i % 9) * 0.08 + "s";
    piece.style.animationDuration = 1.4 + (i % 7) * 0.15 + "s";
    piece.addEventListener("animationend", () => piece.remove(), {
      once: true,
    });
    $("modal").append(piece);
  }
}
let drift = 0,
  waveTime = 0;
// Kids Mode ignores accidental button or stick input while steering by tilt.
// In Classic Race, deliberate key, touch and stick input takes priority.
function steeringInput() {
  if (ride && tilt.status === "ready") return tilt.steer;
  let left = !!(keys.ArrowLeft || keys.KeyA);
  let right = !!(keys.ArrowRight || keys.KeyD);
  if (ride) {
    for (const side of fingers.values()) {
      left ||= side < 0;
      right ||= side > 0;
    }
  }
  if (left || right) return Number(right) - Number(left);
  return pad.steer || tilt.steer;
}
// d is longitudinal distance across all laps. x is the lateral offset in meters.
function step(dt) {
  elapsed += dt;
  flashTime -= dt;
  waveTime -= dt;
  const steer = steeringInput();
  let gas = pad.gas || keys.ArrowUp || keys.KeyW || keys.TouchDrift,
    brake = pad.brake || keys.ArrowDown || keys.KeyS;
  if (ride) {
    const before = ride.stars,
      wasAirborne = me.air > 0;
    driveKidsRace(ride, world, cars, steer, gas, dt);
    if (ride.stars !== before) {
      $("stars").textContent = ride.stars;
      $("starCounter").classList.add("collected");
    }
    if (!wasAirborne && me.air) beep(300, 0.3, 700, 0.055);
    if (ride.progress >= 1) finish();
    return;
  }
  let drifting =
    keys.ShiftLeft || keys.ShiftRight || keys.TouchDrift || pad.drift;
  let sliding = drifting && me.v > 15 && Math.abs(steer) > 0.18;
  drift = sliding ? steer : 0;
  if (sliding) {
    driftHold = 0.26;
    let prev = charge;
    charge = Math.min(1, charge + dt * 1.68);
    if (prev < 1 && charge === 1) beep(740, 0.18, 1150);
  } else if (drifting && driftHold > 0 && me.v > 15) {
    driftHold -= dt;
  } else {
    if (charge >= 1) {
      me.boost = Math.max(me.boost, 1.1);
      beep(330, 0.28, 960);
      alertText("BOOST!", 0.48);
    }
    charge = 0;
  }
  cars.forEach((c, i) => {
    for (let k of ["guard", "boost", "slow", "bump", "air"])
      c[k] = Math.max(0, c[k] - dt);
    // Curvature determines the outward acceleration in track coordinates.
    let turn = Math.sin(world.at(c.d + 5).y - world.at(c.d - 3).y) / 8;
    if (i === 0) {
      let dirt = Math.abs(c.x) > 9 && !c.guard && !c.air;
      let target = brake ? -9 : gas ? (c.boost ? 53 : dirt ? 17 : 37) : 0;
      c.v = ease(
        c.v,
        target,
        brake ? 2.3 : c.boost ? 3 : dirt ? 2.6 : gas ? 1.14 : 0.75,
        dt,
      );
      c.angle = ease(
        c.angle,
        steer * (sliding ? 0.51 : 0.38),
        sliding ? 4 : 6.8,
        dt,
      );
      c.x += dt * (c.angle * c.v + turn * c.v * c.v * (sliding ? 0.25 : 0.39));
      if (Math.abs(c.x) > 10.3) {
        c.x = Math.sign(c.x) * 10.3;
        if (!c.guard && c.bump === 0) {
          c.v *= 0.6;
          c.bump = 0.62;
          beep(122, 0.19, 41);
        }
      }
    } else {
      let lane =
        Math.sin(c.d / 47 + i * 4) * 3.9 + Math.sin(elapsed * 0.79 + i) * 1.3;
      for (let other of cars.slice(1)) {
        if (
          c !== other &&
          Math.abs(other.d - c.d) < 3.5 &&
          Math.abs(other.x - c.x) < 2.5
        )
          lane += Math.sign(c.x - other.x || 1) * 3;
      }
      lane = clamp(lane, -6.7, 6.7);
      c.x = ease(c.x, lane, 1.55, dt);
      // Vary pace and give trailing drivers a limited catch-up bonus.
      let target =
        24 +
        i * 1.89 +
        Math.sin(i * 3 + elapsed * 0.6) * 2.1 -
        Math.abs(turn) * 60;
      target += clamp((me.d - c.d) * 0.047, -2.6, 5.8);
      if (
        !c.boost &&
        world.pads.some(
          (pad) =>
            Math.abs((c.d % world.length) - pad.d) < 2.6 &&
            Math.abs(c.x - pad.x) < 2,
        )
      ) {
        c.boost = 1.15;
        c.air = 0.65;
      }
      if (c.boost) target += 11;
      c.v = ease(c.v, c.slow ? 7 : target, c.slow ? 4 : 1, dt);
      if (
        !c.finish &&
        me.air < 0.09 &&
        Math.abs(me.d - c.d) < 2.4 &&
        Math.abs(c.x - me.x) < 1.95 &&
        !me.bump
      ) {
        me.bump = 0.52;
        let dir = Math.sign(me.x - c.x) || 1;
        c.x -= dir * 1.4;
        if (!me.guard) {
          me.x = clamp(me.x + dir * 0.68, -10.3, 10.3);
          me.v *= 0.88;
          beep(95, 0.17, 52);
        } else c.slow = 0.7;
      }
    }
    c.d = Math.max(-24, c.d + dt * c.v * (1 - Math.abs(c.angle) * 0.1));
    if (c.d >= world.length * 3 && !c.finish) c.finish = elapsed;
  });
  rank = 1 + cars.slice(1).filter((c) => c.d > me.d).length;
  for (let o of world.items) {
    if (
      Math.abs((me.d % world.length) - o.d) < 1.55 &&
      Math.abs(me.x - o.x) < 1.65 &&
      elapsed >= o.ready &&
      !held
    ) {
      o.ready = elapsed + 5;
      held = ["Turbo", rank === 1 ? "Shield" : "Pulse", "Shield", "Turbo"][
        Math.floor(Math.random() * 4)
      ];
      beep(850, 0.26, 1600);
    }
  }
  for (let pad of world.pads)
    if (
      Math.abs((me.d % world.length) - pad.d) < 2.6 &&
      Math.abs(me.x - pad.x) < 2 &&
      me.v > 5 &&
      me.boost < 0.15
    ) {
      me.boost = 0.98;
      me.air = 0.65;
      beep(260, 0.24, 740);
    }
  if (me.d >= world.length * (splits.length + 1)) {
    splits.push(elapsed);
    if (!me.finish) {
      alertText(splits.length === 2 ? "FINAL LAP" : "LAP 2", 0.84);
      beep(480, 0.36, 890);
    }
  }
  if (me.finish) finish();
}
const effects = group(scene);
effects.visible = false;
const shield = ball(
  effects,
  new T.MeshBasicMaterial({
    color: 0x28faff,
    transparent: true,
    opacity: 0.23,
  }),
  0,
  0,
  0,
  1.86,
  1.79,
  1.86,
  22,
);
let wave = ball(
  effects,
  new T.MeshBasicMaterial({
    color: 0x72efff,
    transparent: true,
    opacity: 0.42,
    wireframe: true,
  }),
  0,
  0,
  0,
  1,
  1,
  1,
  24,
);
const sparks = Array.from({ length: 22 }, () =>
  box(
    effects,
    new T.MeshBasicMaterial({ color: 0xffb51e }),
    0,
    0,
    0,
    0.08,
    0.08,
    0.38,
  ),
);
const boostColors = [0x52ffec, 0xffdf24, 0xff72be, 0xfffeeb];
function race(dt) {
  if (mode === "paused" || mode === "finish") return;
  if (mode === "count") {
    let n = Math.ceil(count);
    count -= dt;
    if (count <= 0) {
      mode = "race";
      alertText("GO!");
      beep(880, 0.4);
    } else if (n !== Math.ceil(count)) beep(440);
  } else {
    let n = Math.ceil(dt * 90);
    for (let i = 0; i < n && mode === "race"; i++) step(dt / n);
  }
  for (let c of cars) {
    if (ride && !c.g.visible) continue;
    let { p, y } = world.at(c.d, c.x);
    c.g.visible = c === me || !c.finish;
    c.g.position.copy(p);
    let jump = Math.max(0, c.air || 0);
    let height = jump * (0.65 - jump) * 9.5;
    c.body.position.y = height;
    c.head.position.y = 1.87 + height;
    c.body.rotation.x = jump ? (0.325 - jump) * 0.45 : 0;
    c.g.rotation.y =
      y +
      Math.PI -
      c.angle * (drift ? 1.48 : 0.73) +
      (c.slow ? Math.PI * 2 * c.slow : 0);
    c.body.rotation.z = -c.angle * 0.11;
    c.head.rotation.z = -c.angle * 0.24;
    c.head.rotation.y = -c.angle * 0.5;
    c.head.position.y += Math.sin(time * 19) * c.v * 0.00055;
  }
  let { p, t } = world.at(me.d, me.x);
  let portrait = !landscape.active && camera.aspect <= 1;
  camera.position.copy(p).addScaledVector(t, portrait ? -8 : -6.3);
  camera.position.y = portrait ? 4.5 : 3.55;
  let look = world.at(me.d + 7, me.x * 0.69).p;
  look.y = portrait ? 1.1 : 0.65;
  camera.lookAt(look);
  camera.fov =
    (portrait ? 68 : 55) + me.v * 0.115 + (!ride && me.boost ? 5 : 0);
  camera.updateProjectionMatrix();
  shield.visible = me.guard > 0;
  shield.position.copy(p);
  shield.position.y = 1.18 + me.body.position.y;
  wave.visible = waveTime > 0;
  wave.position.copy(p);
  wave.scale.setScalar(1 + (0.65 - waveTime) * 70);
  for (let [i, s] of sparks.entries()) {
    s.visible = !!(me.boost || charge);
    if (!s.visible) continue;
    let f = (i * 0.123 + time * 2.4) % 1;
    s.position.set(
      (i % 2 ? 1 : -1) * (me.boost ? 0.32 : 0.96 + f * 0.53),
      me.body.position.y + 0.29 + 0.19 * Math.sin(i + time * 13),
      -1.35 - f * (me.boost ? 3 : 1.4),
    );
    me.g.localToWorld(s.position);
    s.rotation.y = me.g.rotation.y;
    s.material.color.set(
      ride
        ? ride.pickup?.total === starGoal && ride.pickup.age < turboDuration
          ? boostColors[i % boostColors.length]
          : i % 3
            ? 0xffd427
            : 0xffffbe
        : me.boost || charge >= 1
          ? i % 3
            ? 0x19eeff
            : 0xffffff
          : 0xffb317,
    );
  }
  if (mode !== "finish") engine(me.v, course, mode === "race");
  $("notice").textContent =
    count > 0 ? Math.ceil(count) : flashTime > 0 ? flash : "";
  if (ride) {
    drawStars(world, ride, me, time);
    drawStarMeter(ride.pickup);
    touchZone.firstElementChild.classList.toggle("steering", ride.steer < -0.1);
    touchZone.lastElementChild.classList.toggle("steering", ride.steer > 0.1);
    $("journey").setAttribute("aria-valuenow", Math.round(ride.progress * 100));
    $("distance").style.width = ride.progress * 100 + "%";
    if (!ride.bonusTime) $("starCounter").classList.remove("collected");
    return;
  }
  for (let o of world.items) {
    o.g.visible =
      elapsed >= o.ready &&
      (o.d - me.d + world.length * 5) % world.length < world.length - 10;
    o.g.rotation.y = time * 1.5;
    o.g.position.y = 1.12 + Math.sin(time * 3) * 0.15;
  }
  $("place").textContent = ordinal(rank);
  $("lap").textContent = clamp(1 + Math.floor(me.d / world.length), 1, 3);
  $("speed").innerHTML =
    "<strong>" + Math.round(Math.abs(me.v) * 3.6) + "</strong> KM/H";
  $("timer").textContent = clock(elapsed);
  let item = held || (me.guard ? "Shield" : "");
  let label = held || (me.guard ? Math.ceil(me.guard) + "s" : "");
  if ($("item").dataset.label !== label) {
    $("item").dataset.label = label;
    $("item").innerHTML = item
      ? icon(item) + "<span>" + label + "</span>"
      : "—";
    $("item").classList.toggle("ready", !!held);
  }
  $("meter").hidden = !charge;
  $("meter").firstChild.style.width = charge * 100 + "%";
  $("meter").classList.toggle("charged", charge === 1);
  drawMap("map");
}
