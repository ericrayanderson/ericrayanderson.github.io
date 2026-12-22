// Use the direction of gravity in the plane of the screen. Relative angles
// work in both landscape orientations, in portrait and across the ±180° seam.
const rad = Math.PI / 180;
function roll(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  // A tablet lying flat has no reliable up direction on the screen.
  return Math.hypot(x, y) < 0.32 ? null : Math.atan2(-x, y) / rad;
}

export function orientationRoll({ beta, gamma }) {
  if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return;
  // Project world up using the W3C Z-X'-Y'' rotation convention. This
  // cancels compass heading, so turning in your seat won't steer the kart.
  return roll(
    -Math.cos(beta * rad) * Math.sin(gamma * rad),
    Math.sin(beta * rad),
  );
}

export function motionRoll({
  accelerationIncludingGravity: g,
  acceleration: a,
}) {
  if (!Number.isFinite(g?.x) || !Number.isFinite(g?.y)) return;
  // Subtract linear acceleration where the device can separate it out.
  return roll((g.x - (a?.x ?? 0)) / 9.81, (g.y - (a?.y ?? 0)) / 9.81);
}

const difference = (angle, center) => ((angle - center + 540) % 360) - 180;

export function turning(angle, center) {
  const diff = difference(angle, center);
  // Ignore four degrees of hand movement and reach full lock at 26 degrees.
  if (Math.abs(diff) <= 4) return 0;
  return Math.sign(diff) * Math.min(1, (Math.abs(diff) - 4) / 22);
}

export class TiltSteering {
  enabled = false;
  steer = 0;
  status = "off";
  session = 0;

  async enable() {
    const session = ++this.session;
    if (!window.isSecureContext) return "insecure";
    const orientation = window.DeviceOrientationEvent;
    const motion = window.DeviceMotionEvent;
    if (!orientation && !motion) return "unsupported";
    // Safari shares a motion/orientation grant. It must be requested directly
    // from the button tap, before any timers or other asynchronous work.
    const sensor = orientation?.requestPermission ? orientation : motion;
    let allowed = true;
    try {
      if (sensor?.requestPermission)
        allowed = (await sensor.requestPermission()) === "granted";
    } catch {
      allowed = false;
    }
    if (session !== this.session) return "cancelled";
    if (!allowed) return "denied";
    this.enabled = true;
    document.addEventListener("visibilitychange", this.visibility);
    window.addEventListener("pagehide", this.suspend);
    window.addEventListener("pageshow", this.visibility);
    this.visibility();
    return "enabled";
  }

  disable() {
    ++this.session;
    this.enabled = false;
    document.removeEventListener("visibilitychange", this.visibility);
    window.removeEventListener("pagehide", this.suspend);
    window.removeEventListener("pageshow", this.visibility);
    this.suspend();
    this.status = "off";
  }

  suspend = () => {
    window.removeEventListener("deviceorientation", this.orientation);
    window.removeEventListener("devicemotion", this.motion);
    window.removeEventListener("orientationchange", this.rotate);
    window.screen.orientation?.removeEventListener?.("change", this.rotate);
    this.reset();
  };

  visibility = () => {
    this.suspend();
    if (document.hidden) return;
    window.addEventListener("deviceorientation", this.orientation);
    window.addEventListener("devicemotion", this.motion);
    window.addEventListener("orientationchange", this.rotate);
    window.screen.orientation?.addEventListener?.("change", this.rotate);
  };

  // In Kids Mode, turning the wheel far enough to rotate the OS is still
  // one continuous steering gesture. The sensors use device axes throughout.
  fixedFrame = false;
  degrees = 0;

  // If the lap started upright, the first quarter turn chooses the grip.
  // Shift both sensor baselines even when the OS keeps reporting portrait.
  chooseGrip(direction) {
    this.rotating = true;
    this.steer = this.degrees = 0;
    for (const sample of Object.values(this.samples)) {
      if (sample.center != null)
        sample.center = difference(
          Math.round(sample.center / 90) * 90 + direction,
          0,
        );
    }
  }

  rotate = () => {
    if (!this.fixedFrame) this.reset(true);
  };

  reset(rotating = false) {
    this.rotating = rotating;
    this.start = performance.now() + (rotating ? 350 : 0);
    this.samples = {};
    this.steer = this.degrees = 0;
    this.status = "waiting";
  }

  // A motion stream is periodic, so silence means it has stopped. When the
  // browser only publishes changes of orientation, a steady turn can be quiet.
  get timeout() {
    return this.samples.motion ? 750 : 3500;
  }

  center() {
    for (const sample of Object.values(this.samples)) {
      sample.center =
        performance.now() - sample.at <= this.timeout ? sample.angle : null;
    }
    this.steer = this.degrees = 0;
  }

  orientation = (event) => this.receive("orientation", orientationRoll(event));
  motion = (event) => this.receive("motion", motionRoll(event));

  receive(source, angle) {
    const at = performance.now();
    if (angle === undefined || at < this.start) return;
    // The two APIs may use opposite gravity signs. Give each its own zero.
    let center = this.samples[source]?.center;
    if (center == null && angle !== null) {
      // After a display rotation the first reading may already be a turn.
      // Anchor to the new upright axis, preserving that steering input.
      center = this.rotating ? Math.round(angle / 90) * 90 : angle;
    }
    this.samples[source] = { angle, center, at };
  }

  update(dt) {
    if (!this.enabled) return;
    const now = performance.now();
    const { orientation, motion } = this.samples;
    // Prefer fused orientation. Some browsers only send it when it changes.
    const recent = motion && now - motion.at <= this.timeout;
    const sample =
      recent && (!orientation || now - orientation.at > 250)
        ? motion
        : orientation || motion;
    if (!sample || now - sample.at > this.timeout) {
      this.steer = 0;
      this.status =
        now - (sample?.at ?? this.start) > 3500 ? "missing" : "waiting";
      return;
    }
    if (sample.angle === null) {
      this.steer = 0;
      this.status = "flat";
      return;
    }
    this.status = "ready";
    this.degrees = difference(sample.angle, sample.center);
    const goal = turning(sample.angle, sample.center);
    this.steer += (goal - this.steer) * (1 - Math.exp(-dt / 0.055));
    if (Math.abs(goal - this.steer) < 0.005) this.steer = goal;
  }
}
