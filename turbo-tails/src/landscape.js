// Screen angles describe the display relative to the device. Keep the stage
// attached to the same long edge, even if Safari rotates its own interface.
function screenAngle() {
  const angle = screen.orientation?.angle;
  if (Number.isFinite(angle)) return angle;
  if (Number.isFinite(window.orientation)) return window.orientation;
  return (
    {
      "portrait-primary": 0,
      "landscape-primary": 90,
      "portrait-secondary": 180,
      "landscape-secondary": 270,
    }[screen.orientation?.type] ?? 0
  );
}

export function stageRotation(startAngle, angle, portrait, fallback) {
  const turn = (startAngle - angle + 720) % 360;
  // Resize and orientation changes can be delivered in either order. Don't
  // put a portrait camera on screen, even while waiting for the second event.
  if (portrait) return turn === 90 || turn === 270 ? turn : fallback;
  return turn === 180 ? 180 : 0;
}

// Inverse of the stage transform. Browser hit testing already handles normal
// buttons, but the large drag-to-steer and hop zones read pointer coordinates.
export function stagePoint(x, y, angle) {
  if (angle === 90) return { x: y, y: 1 - x };
  if (angle === 180) return { x: 1 - x, y: 1 - y };
  if (angle === 270) return { x: 1 - y, y: x };
  return { x, y };
}

export class KidsLandscape {
  active = false;
  anchor = null;
  turn = 0;
  native = false;
  pending = false;

  constructor(stage, tilt, resize) {
    this.stage = stage;
    this.tilt = tilt;
    this.resize = resize;
    window.addEventListener("orientationchange", resize);
    screen.orientation?.addEventListener?.("change", resize);
    window.visualViewport?.addEventListener("resize", resize);
    document.addEventListener("fullscreenchange", () => {
      // Some browsers only grant orientation locks in full screen.
      if (document.fullscreenElement) this.lock();
      else this.unlock();
      resize();
    });
  }

  async lock() {
    const display = screen.orientation;
    if (!this.active || !display?.lock || this.pending || this.native) return;
    this.pending = true;
    try {
      await display.lock("landscape");
      this.native = true;
      if (!this.active) this.unlock();
    } catch {
      // The same layout works without native locking or forced fullscreen.
    } finally {
      this.pending = false;
    }
  }

  unlock() {
    if (!this.native) return;
    this.native = false;
    try {
      screen.orientation?.unlock?.();
    } catch {
      // The browser may already have released it on leaving fullscreen.
    }
  }

  setActive(active) {
    // Keep the same long edge across pause, restart and automatic next races.
    if (this.active === active) return;
    this.active = active;
    this.anchor = null;
    this.turn = 0;
    this.portraitStart = innerHeight > innerWidth ? screenAngle() : null;
    this.tilt.fixedFrame = active;
    if (!active) {
      this.unlock();
      if (this.tilt.enabled) this.tilt.reset(true);
    }
    this.resize();
    if (active) this.lock();
  }

  // A tablet with system rotation lock already on in portrait may never
  // resize when turned. Use the first real tilt to pick its long edge.
  followGrip() {
    if (!this.active || this.anchor !== null || this.tilt.status !== "ready")
      return;
    const degrees = this.tilt.degrees;
    if (Math.abs(degrees) < 65 || Math.abs(degrees) > 120) return;
    const turn = degrees > 0 ? 90 : -90;
    this.anchor = this.portraitStart - turn;
    this.tilt.chooseGrip(turn);
    this.resize();
  }

  measure() {
    const tall = this.active && innerHeight > innerWidth;
    const width = tall ? innerHeight : innerWidth;
    const height = tall ? innerWidth : innerHeight;
    if (this.active) {
      const angle = screenAngle();
      // A portrait start can be turned to either side. Once wide, remember
      // that edge for the entire session, including sharp steering movements.
      if (!tall && this.anchor === null) {
        if (this.portraitStart === null) this.anchor = angle;
        else if (Math.abs(this.portraitStart - angle) % 180 === 90) {
          this.anchor = angle;
          if (this.tilt.enabled) this.tilt.reset(true);
        }
      }
      const fallback =
        this.turn % 180 ? this.turn : this.tilt.steer < 0 ? 270 : 90;
      this.turn =
        this.anchor === null
          ? tall
            ? 90
            : 0
          : stageRotation(this.anchor, angle, tall, fallback);
    }
    const style = this.stage.style;
    style.width = width + "px";
    style.height = height + "px";
    style.transform = this.turn
      ? "translate(-50%, -50%) rotate(" + this.turn + "deg)"
      : "";
    this.stage.classList.toggle("rotated", !!this.turn);
    document.documentElement.style.fontSize = this.active
      ? Math.min(width / 100, height * 0.0165) + "px"
      : "";
    // Insets such as a camera cutout and the home bar rotate with the UI.
    const edges = ["top", "right", "bottom", "left"];
    edges.forEach((edge, i) => {
      const deviceEdge = edges[(i + this.turn / 90) % 4];
      style.setProperty(
        "--safe-" + edge,
        "env(safe-area-inset-" + deviceEdge + ", 0px)",
      );
    });
    return { width, height };
  }

  point(event) {
    return stagePoint(
      event.clientX / innerWidth,
      event.clientY / innerHeight,
      this.turn,
    );
  }
}
