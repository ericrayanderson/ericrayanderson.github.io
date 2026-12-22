import assert from "node:assert/strict";
import {
  mockOrientation,
  checkHardTurns,
  checkTurnedTouch,
} from "./landscape.mjs";
import {
  orientationRoll,
  motionRoll,
  turning,
  TiltSteering,
} from "../src/tilt.js";

// The right edge dropping must steer right, regardless of which end of the
// tablet is up, how high it's held, or the platform's accelerometer sign.
for (const sign of [-1, 1]) {
  for (const upright of [0, 90, 180, 270]) {
    for (const pitch of [25, 65, 90]) {
      const gravity = (turn) => {
        const angle = ((upright + turn) * Math.PI) / 180;
        const g = sign * 9.81 * Math.sin((pitch * Math.PI) / 180);
        return motionRoll({
          accelerationIncludingGravity: {
            x: 1 - g * Math.sin(angle),
            y: -2 + g * Math.cos(angle),
          },
          acceleration: { x: 1, y: -2 },
        });
      };
      const center = gravity(0);
      for (const angle of [-45, -15, -3, 0, 3, 15, 45]) {
        const expected =
          Math.sign(angle) *
          Math.min(1, Math.max(0, (Math.abs(angle) - 4) / 22));
        assert(Math.abs(turning(gravity(angle), center) - expected) < 1e-6);
      }
    }
  }
}
for (const direction of [-1, 1]) {
  const center = orientationRoll({ beta: 0, gamma: 90 * direction });
  assert.equal(
    turning(
      orientationRoll({ beta: -15 * direction, gamma: 90 * direction }),
      center,
    ),
    0.5,
  );
  assert.equal(
    turning(
      orientationRoll({ beta: 15 * direction, gamma: 90 * direction }),
      center,
    ),
    -0.5,
  );
}
assert.equal(turning(orientationRoll({ beta: 75, gamma: 90 }), 0), 0.5);
assert.equal(turning(-175, 170), 0.5);
assert.equal(turning(175, -170), -0.5);
assert.equal(orientationRoll({ beta: null, gamma: 1 }), undefined);
assert.equal(orientationRoll({ beta: 0, gamma: 0 }), null);
assert.equal(motionRoll({ accelerationIncludingGravity: null }), undefined);

const sensor = new TiltSteering();
sensor.enabled = true;
sensor.reset();
sensor.receive("motion", 90);
sensor.receive("motion", 60);
sensor.update(0.05);
assert(sensor.steer < -0.4 && sensor.steer > -1);
sensor.center();
sensor.update(0.1);
assert.equal(sensor.steer, 0);
sensor.receive("motion", 85);
sensor.update(0.1);
assert(sensor.steer > 0.7);
sensor.samples.motion.at -= 900;
sensor.update(0.1);
assert.equal(sensor.steer, 0, "Dropped data must release the wheel");
sensor.reset();
sensor.start -= 4000;
sensor.update(0.1);
assert.equal(sensor.status, "missing");
sensor.receive("orientation", null);
sensor.update(0.1);
assert.equal(sensor.status, "flat");
sensor.receive("orientation", 90);
sensor.update(0.1);
assert.equal(sensor.steer, 0);
assert.equal(sensor.status, "ready");

sensor.rotate();
sensor.receive("orientation", 40);
sensor.update(0.1);
assert.equal(sensor.status, "waiting");
sensor.start -= 400;
sensor.receive("orientation", -70);
sensor.update(0.2);
assert(sensor.steer > 0.6, "Keep the first turn after rotating to landscape");

// Change-only orientation updates must sustain a bend through a quiet interval.
sensor.samples.orientation.at -= 1700;
sensor.update(0.1);
assert(sensor.steer > 0.6);
sensor.center();
sensor.update(0.1);
assert.equal(sensor.steer, 0);
sensor.receive("orientation", -90);
sensor.update(0.2);
assert(sensor.steer < -0.6);
sensor.samples.orientation.at -= 4000;
sensor.update(0.1);
assert.equal(sensor.steer, 0);
assert.equal(sensor.status, "missing");

export async function checkTilt(browser, url) {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 820, height: 600 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(mockOrientation);
  await page.addInitScript(() => {
    window.permission = "granted";
    window.requests = [];
    Object.defineProperty(window, "DeviceOrientationEvent", {
      value: {
        requestPermission() {
          requests.push(navigator.userActivation.isActive);
          return Promise.resolve(window.permission);
        },
      },
    });
    window.sendRoll = (beta, gamma = -90) => {
      window.dispatchEvent(
        Object.assign(new Event("deviceorientation"), { beta, gamma }),
      );
    };
  });
  // Inspect the development module only. The release has no test hooks.
  await page.route("**/main.js*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        `
        window.drive = (beta, gamma) => {
          sendRoll(beta, gamma);
          updateTilt(0.4);
          count = 0;
          mode = "race";
          for (let i=0; i<110; i++) step(0.01);
          return {x:me.x, v:me.v, steer:steeringInput(), status:tilt.status};
        };
        window.completeLap = () => {
          for (let i=0; i<5500 && mode==="race"; i++) step(0.01);
          const result={mode, stars:ride.stars, progress:ride.progress};
          advanceKids(8);
          return {...result, next:course};
        };
        window.sensor = tilt;
      `,
    });
  });
  await page.goto(url + "?mode=kids");
  await page.waitForFunction(() => !!window.drive);
  assert.deepEqual(await page.evaluate(() => requests), []);
  await page.tap("#kids");
  await page.locator("#kidsHud").waitFor();
  await page.evaluate(() => sendRoll(0));
  await page.locator("#kidWheel").waitFor();
  assert.deepEqual(await page.evaluate(() => requests), [true]);
  assert.equal(await page.locator("#kidTouch").isVisible(), false);
  assert.equal(await page.locator("#modal").isVisible(), false);
  const right = await page.evaluate(() => drive(25));
  assert(right.x > 3 && right.v > 0);
  const left = await page.evaluate(() => drive(-25));
  assert(left.x < -3 && left.v > right.v);
  const balanced = await page.evaluate(() => drive(0));
  assert(Math.abs(balanced.x) < 0.6);
  await checkHardTurns(page);
  const lap = await page.evaluate(() => completeLap());
  assert.equal(lap.mode, "finish");
  assert.equal(lap.progress, 1);
  assert(lap.stars > 0);
  assert.equal(lap.next, 1);
  assert.deepEqual(await page.evaluate(() => requests), [true]);
  const flat = await page.evaluate(() => drive(0, 0));
  assert.equal(flat.status, "flat");
  assert.equal(flat.steer, 0);
  await page.locator("#kidTouch").waitFor();
  await page.evaluate(() => drive(24));
  await page.tap("#kidWheel");
  assert.equal(await page.evaluate(() => drive(24).steer), 0);
  await page.tap("#pause");
  await page.getByText("Main menu").tap();
  assert.equal(await page.evaluate(() => sensor.enabled), false);
  assert.deepEqual(await page.evaluate(() => lockRequests), ["landscape"]);
  assert.equal(await page.evaluate(() => unlocks), 0);
  await page.evaluate(() => {
    window.permission = "denied";
    window.nativeLock = true;
  });
  await page.tap("#kids");
  await page.locator("#kidTouch").waitFor();
  assert.equal(await page.locator("#kidWheel").isVisible(), false);
  assert.equal(await page.evaluate(() => sensor.enabled), false);
  assert.deepEqual(await page.evaluate(() => requests), [true, true]);
  await page.tap("#pause");
  await page.getByText("Main menu").tap();
  assert.equal(await page.evaluate(() => unlocks), 1);
  await page.evaluate(() => (window.nativeLock = false));
  await page.tap("#kids");
  await page.locator("#kidTouch").waitFor();
  assert.equal(
    await page.evaluate(() => requests.length),
    2,
    "Do not repeatedly ask after denial",
  );
  await checkTurnedTouch(page);
  await page.close();
  assert.deepEqual(errors, []);
  console.log(
    "Tilt-only steering, hands-free replay, recenter and permission fallback passed",
  );
}
