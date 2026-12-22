import assert from "node:assert/strict";
import { stagePoint, stageRotation } from "../src/landscape.js";

// Portrait-primary, portrait-secondary, natural landscape tablets, and
// both signs used by the legacy iOS window.orientation property.
for (const grip of [0, 90, -90, 180, 270]) {
  for (const turn of [0, 90, 180, 270]) {
    const current = (grip - turn + 720) % 360;
    assert.equal(stageRotation(grip, current, turn % 180 !== 0, 90), turn);
  }
}
assert.equal(stageRotation(90, 90, true, 270), 270);
assert.equal(stageRotation(90, 0, false, 90), 0);
for (const [angle, x, y] of [
  [0, 0.25, 0.75],
  [90, 0.25, 0.25],
  [180, 0.75, 0.25],
  [270, 0.75, 0.75],
]) {
  assert.deepEqual(stagePoint(x, y, angle), { x: 0.25, y: 0.75 });
}

export function mockOrientation() {
  const display = new EventTarget();
  window.lockRequests = [];
  window.unlocks = 0;
  display.angle = 90;
  display.lock = async (type) => {
    lockRequests.push(type);
    if (!window.nativeLock)
      throw new DOMException("Fullscreen required", "SecurityError");
  };
  display.unlock = () => window.unlocks++;
  Object.defineProperty(window.screen, "orientation", {
    value: display,
    configurable: true,
  });
  window.reorient = (angle) => {
    display.angle = angle;
    window.dispatchEvent(new Event("orientationchange"));
    display.dispatchEvent(new Event("change"));
  };
}

export async function checkHardTurns(page) {
  // The game gets a rejected lock request, like mobile browsers that require
  // fullscreen. Rotate in both directions without ever changing steering zero.
  assert.deepEqual(await page.evaluate(() => lockRequests), ["landscape"]);
  const wide = { width: 820, height: 600 },
    tall = { width: 600, height: 820 };
  const stage = page.locator("#stage");
  for (const [angle, rotation, roll] of [
    [0, 90, 72],
    [180, 270, -72],
  ]) {
    if (roll > 0) await page.setViewportSize(tall);
    const turn = await page.evaluate(
      ([angle, roll]) => {
        reorient(angle);
        return drive(roll);
      },
      [angle, roll],
    );
    assert.equal(turn.steer, Math.sign(roll));
    if (roll < 0) await page.setViewportSize(tall);
    await page.waitForFunction(
      (r) =>
        document
          .getElementById("stage")
          .style.transform.includes("rotate(" + r + "deg)"),
      rotation,
    );
    assert.deepEqual(await stage.boundingBox(), { x: 0, y: 0, ...tall });
    assert.deepEqual(
      await page
        .locator("#view canvas")
        .evaluate((el) => [el.clientWidth, el.clientHeight]),
      [820, 600],
    );
    await page.tap("#pause");
    await page.getByText("Resume").tap();
    await page.evaluate(() => reorient(90));
    await page.setViewportSize(wide);
    await page.waitForFunction(
      () => !document.getElementById("stage").style.transform,
    );
    assert.equal(await page.evaluate(() => drive(0).steer), 0);
  }
}

// With motion denied, dragging left to right along the long edge must
// still work when the browser's own UI has already changed to portrait.
export async function checkTurnedTouch(page) {
  const cdp = await page.context().newCDPSession(page);
  await page.setViewportSize({ width: 600, height: 820 });
  for (const [angle, x, from, to] of [
    [0, 150, 140, 680],
    [180, 450, 680, 140],
  ]) {
    await page.evaluate((a) => reorient(a), angle);
    const touch = (type, y) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: y ? [{ x, y }] : [],
      });
    await touch("touchStart", from);
    await page.locator("#kidTouch button:first-child.steering").waitFor();
    await touch("touchMove", to);
    await page.locator("#kidTouch button:last-child.steering").waitFor();
    await touch("touchEnd");
    await page
      .locator("#kidTouch button.steering")
      .waitFor({ state: "hidden" });
  }
  await cdp.detach();
}
