import assert from "node:assert/strict";
import { chromium } from "playwright";
import { existsSync } from "node:fs";
import { createServer } from "vite";
import { makeWorld } from "../src/world.js";
import { Scene } from "three";

for (let id = 0; id < 3; id++) {
  const track = makeWorld(new Scene(), id);
  assert(track.at(0).p.distanceTo(track.at(track.length).p) < 0.001);
  for (let i = 0; i < track.length; i++) {
    assert(
      Math.abs(Math.sin(track.at(i + 1).y - track.at(i).y)) < 1 / 13,
      "Turn too tight for road",
    );
  }
}
let server = await createServer({
  server: { host: "127.0.0.1", port: 4173 },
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
  assert.deepEqual(errors, []);
  console.log("Release controls and offline assets passed");
} finally {
  await browser.close();
  await server.close();
}
