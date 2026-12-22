// Standard browser mapping. Edge-trigger menu actions, hold driving inputs.
let previous = [];
export function readPad() {
  let controller;
  try {
    controller = Array.from(navigator.getGamepads?.() || []).find(
      (p) => p?.mapping === "standard",
    );
  } catch {}
  let buttons = controller?.buttons.map((b) => b.pressed) || [];
  let axis = controller?.axes[0] || 0;
  let pressed = buttons.map((v, i) => v && !previous[i]);
  previous = buttons;
  return {
    connected: !!controller,
    left: pressed[14],
    right: pressed[15],
    up: pressed[12],
    down: pressed[13],
    face: pressed.slice(0, 4).some(Boolean),
    ok: pressed[0],
    cancel: pressed[1],
    start: pressed[9],
    item: pressed[2],
    gas: buttons[7] || buttons[0],
    brake: buttons[6] || buttons[1],
    drift: buttons[5],
    steer: buttons[14]
      ? -1
      : buttons[15]
        ? 1
        : (Math.sign(axis) * Math.max(0, Math.abs(axis) - 0.16)) / 0.84,
  };
}
