import assert from "node:assert/strict";
import { chromium } from "playwright";
import { existsSync } from "node:fs";
import { createServer } from "vite";
import { makeWorld } from "../src/world.js";
import { Scene } from "three";
import { checkKidsTrack, checkStarMeter } from "./kids.mjs";
import { checkTilt } from "./tilt.mjs";

for (let id = 0; id < 3; id++) {
  const track = makeWorld(new Scene(), id);
  checkKidsTrack(track);
  assert(track.at(0).p.distanceTo(track.at(track.length).p) < 0.001);
  for (let i = 0; i < track.length; i++) {
    assert(
      Math.abs(Math.sin(track.at(i + 1).y - track.at(i).y)) < 1 / 13,
      "Turn too tight for road",
    );
  }
}
let server = await createServer({
  server: { host: "127.0.0.1", port: 4173, hmr: false },
  logLevel: "error",
});
await server.listen();
let browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  let errors = [];
  let url = server.resolvedUrls.local[0];
  let p = await browser.newPage({ viewport: { width: 800, height: 500 } });
  p.on("pageerror", (e) => errors.push(e.message));
  // Instrument the development module only. Drive the real physics in small time
  // steps independently of the browser's drawing rate.
  await p.route("**/main.js*", async (route) => {
    let res = await route.fetch();
    await route.fulfill({
      response: res,
      body:
        (await res.text()) +
        `
window.drawPickup=drawStarMeter
window.finishKidsRide=()=>{
  count=0;mode="race";
  for(let n=0;n<5500 && mode==="race";n++) step(0.01)
  return {mode,stars:ride.stars,progress:ride.progress,bump:me.bump,v:me.v}
}
window.rideState=()=>({mode,active:!!ride,stars:ride?.stars,heading:me.x,hop:me.air,visibleFriends:cars.slice(1).filter(c=>c.g.visible).length})
window.verifyItems=()=>{
start();mode='race';count=0
held='Shield';use()
let shielded=me.guard>0&&!held
held='Pulse';use()
let slowed=cars.slice(1).every(c=>c.slow>0)
held='Turbo';use()
let turbo=me.boost>0
me.d=world.pads[0].d;me.x=world.pads[0].x;me.boost=0;me.v=20;step(.01)
return shielded&&slowed&&turbo&&me.air>0
}
window.verifyRace=(id,steering)=>{
closeDialog();load(id);start();mode='race';count=0;keys.ArrowUp=true
let items=0,charged=false
for(let i=0;i<4400&&mode==='race';i++){
let curve=Math.sin(world.at(me.d+12).y-world.at(me.d+3).y)/9
let goal=me.x+me.angle*me.v*.23+curve*me.v*me.v*.16
if(steering){
keys.ArrowLeft=goal>1.35;keys.ArrowRight=goal< -1.35;keys.ShiftLeft=Math.abs(curve)>.017
if(held){items++;use()}
charged ||=charge===1
}
for(let k=0;k<5&&mode==='race';k++)step(.01)
}
return {id,rank,laps:splits.length,items,charged,elapsed,record:+localStorage.getItem('turbo-tails-'+course),mode}
}
`,
    });
  });
  await p.addInitScript(() => {
    let seed = 17;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  });
  await p.goto(url);
  await p.waitForFunction(() => typeof window.verifyRace === "function");
  assert(await p.evaluate(() => window.verifyItems()));
  for (let i = 0; i < 3; i++) {
    let run = await p.evaluate((id) => window.verifyRace(id, true), i);
    console.log(run);
    assert.equal(run.laps, 3);
    assert.equal(run.mode, "finish");
    assert.equal(run.rank, 1);
    assert(run.charged && run.items > 0);
    assert.equal(run.record, run.elapsed);
    let slow = await p.evaluate((id) => window.verifyRace(id, false), i);
    assert.equal(slow.rank, 6);
    assert.equal(slow.record, run.record);
    assert.equal(slow.laps, 3);
  }
  // A child can hold the brake and a wrong direction for the entire ride.
  // No kids run can replace a personal best in the classic race.
  const records = await p.evaluate(() =>
    [0, 1, 2].map((id) => localStorage.getItem("turbo-tails-" + id)),
  );
  await p.getByText("Main menu").click();
  await p.keyboard.press("k");
  await p.keyboard.down("ArrowLeft");
  await p.keyboard.down("ArrowDown");
  const finish = await p.evaluate(() => window.finishKidsRide());
  assert.equal(finish.mode, "finish");
  assert.equal(finish.progress, 1);
  assert(finish.stars > 0 && finish.v > 0 && finish.bump === 0);
  await p.getByText("You did it!").waitFor();
  await p.keyboard.up("ArrowLeft");
  await p.keyboard.up("ArrowDown");
  await p.getByText("Play again").click();
  const replay = await p.evaluate(() => window.rideState());
  assert(replay.active && replay.stars === 0 && replay.visibleFriends === 3);
  await checkStarMeter(p);
  await p.evaluate(() => window.finishKidsRide());
  await p.getByText("Next track").click();
  assert.equal(await p.locator("#track").textContent(), "Coral Coast");
  assert((await p.evaluate(() => window.rideState())).active);
  await p.evaluate(() => window.finishKidsRide());
  assert.deepEqual(
    await p.evaluate(() =>
      [0, 1, 2].map((id) => localStorage.getItem("turbo-tails-" + id)),
    ),
    records,
  );
  await p.getByText("Main menu").click();
  await p.click("#start");
  assert.equal((await p.evaluate(() => window.rideState())).active, false);
  await p.locator("#score").waitFor();
  assert.equal(await p.locator("#kidsHud").isVisible(), false);
  assert.equal(await p.locator("#starBoost").isVisible(), false);
  await p.close();
  // Exercise the release file in a fresh context. No supporting assets may load.
  p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    window.buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
    Object.defineProperty(navigator, "getGamepads", {
      value: () => [
        { mapping: "standard", axes: [0], buttons: window.buttons },
      ],
    });
  });
  await p.route("**/*", (r) =>
    r.request().resourceType() === "document"
      ? r.fulfill({ path: "dist/index.html", contentType: "text/html" })
      : r.abort(),
  );
  await p.goto(url);
  await p.tap("#help");
  assert.equal(
    await p
      .getByRole("link", { name: "Source on GitHub" })
      .getAttribute("href"),
    "https://github.com/ericrayanderson/ericrayanderson.github.io/tree/master/turbo-tails",
  );
  await p.getByText("Got it").tap();
  await p.tap("#next");
  assert.equal(await p.locator("#track").innerText(), "Amber Ridge");
  await p.tap("#prev");
  await p.tap("#start");
  let r = await p.locator("[data-key=ArrowUp]").boundingBox();
  let cdp = await p.context().newCDPSession(p);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: r.x + 15, y: r.y + 20 }],
  });
  await p.waitForFunction(
    () => Number(document.querySelector("#speed strong")?.textContent) > 60,
  );
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await p.keyboard.press("Escape");
  await p.getByText("Resume").waitFor();
  let previous = await p.locator("#timer").innerText();
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(400);
  assert.equal(await p.locator("#timer").innerText(), previous);
  await p.getByText("Resume").tap();
  await p.evaluate(() => (window.buttons[9].pressed = true));
  await p.getByText("Resume").waitFor();
  await p.evaluate(() => (window.buttons[9].pressed = false));
  await p.getByText("Main menu").tap();
  await p.keyboard.press("ArrowLeft");
  assert.equal(await p.locator("#track").innerText(), "Moonlit Bay");
  await p.keyboard.press("KeyM");
  // The D-pad can select and launch the assisted mode. Simulate the brake
  // being held and check that touch dragging also works during this ride.
  const setButton = (index, pressed) =>
    p.evaluate(
      ([i, v]) => {
        window.buttons[i].pressed = v;
      },
      [index, pressed],
    );
  await setButton(13, true);
  await p.waitForFunction(() =>
    document.getElementById("kids").classList.contains("gold"),
  );
  await setButton(13, false);
  await setButton(1, true);
  await p.locator("#kidTouch").waitFor();
  assert.equal(await p.locator("#timer").isVisible(), false);
  assert.equal(await p.locator("#touch").isVisible(), false);
  await p.waitForFunction(
    () => Number(document.getElementById("stars").textContent) > 0,
  );
  await p.waitForFunction(
    () =>
      document.getElementById("starBoost").getAttribute("aria-valuenow") ===
      "1",
  );
  assert.equal(await p.locator("#slots b").count(), 5);
  await setButton(1, false);
  await setButton(14, true);
  await p.locator("#kidTouch button:first-child.steering").waitFor();
  await setButton(14, false);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 125, y: 270 }],
  });
  await p.locator("#kidTouch button:first-child.steering").waitFor();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: 700, y: 270 }],
  });
  await p.locator("#kidTouch button:last-child.steering").waitFor();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await p.locator("#kidTouch button.steering").waitFor({ state: "hidden" });
  await p.tap("#pause");
  await p.getByText("Restart").tap();
  assert(await p.locator("#kidTouch").isVisible());
  await p.tap("#pause");
  await p.getByText("Main menu").tap();
  await p.reload();
  await p.locator("#view canvas").waitFor();
  assert.equal(await p.locator(".left button.gold").getAttribute("id"), "kids");
  await p.goto(url + "?mode=classic");
  await p.locator("#view canvas").waitFor();
  assert.equal(
    await p.locator(".left button.gold").getAttribute("id"),
    "start",
  );
  await p.evaluate(() => localStorage.setItem("turbo-tails-mode", "classic"));
  await p.goto(url + "?mode=kids");
  await p.locator("#view canvas").waitFor();
  assert.equal(await p.locator(".left button.gold").getAttribute("id"), "kids");
  await p.getByRole("button", { name: "Kids Mode" }).tap();
  await p.locator("#kidTouch").waitFor();
  assert.deepEqual(errors, []);
  console.log("Release controls and offline assets passed");
  await p.close();
  await checkTilt(browser, url);
} finally {
  await browser.close();
  await server.close();
}
