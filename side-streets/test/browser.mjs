import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium, webkit, devices } from 'playwright';

// Runs the built game as a black box. The gamepad fixture substitutes only
// the browser's Gamepad API and never touches internal simulation state.
const browserType = process.env.BROWSER === 'webkit' ? webkit : chromium;
const fixture = process.env.CONTROLS || 'pad';
const remote = process.env.TEST_URL;
const executablePath = process.env.BROWSER_PATH || undefined;
const args = browserType === chromium ? ['--enable-unsafe-swiftshader'] : [];
const browser = await browserType.launch({ executablePath, args });
let server;
try {
  let url = remote;
  if (!url) {
    const file = await readFile(new URL('../dist/index.html', import.meta.url));
    server = createServer((req, res) => {
      if (req.url !== '/side-streets/') {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(file);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    url = 'http://127.0.0.1:' + server.address().port + '/side-streets/';
  }
  const mobile = fixture === 'touch' || fixture === 'pad';
  const phone = process.env.ORIENTATION === 'portrait' ? 'iPhone 13' : 'iPhone 13 landscape';
  const page = await browser.newPage(
    mobile ? { ...devices[phone], deviceScaleFactor: 1 } : { viewport: { width: 950, height: 560 } }
  );
  const errors = [];
  page.on('pageerror', (err) => {
    console.error(err.message.slice(0, 210));
    errors.push(err.message.slice(0, 210));
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 210));
  });
  if (fixture === 'pad') {
    await page.addInitScript(() => {
      const pad = {
        id: 'Standard layout test',
        mapping: 'standard',
        connected: true,
        index: 0,
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0, touched: false })),
      };
      Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] });
    });
  }
  async function padButton(index, down) {
    await page.evaluate(
      async ([index, down]) => {
        const b = navigator.getGamepads()[0].buttons[index];
        b.pressed = down;
        b.touched = down;
        b.value = Number(down);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      },
      [index, down]
    );
  }
  async function press(index, key, button) {
    if (fixture === 'pad') {
      await padButton(index, true);
      await padButton(index, false);
    }
    if (fixture === 'keys') await page.keyboard.press(key);
    if (fixture === 'touch') await page.tap(button);
  }
  async function waitLabel(value) {
    await page.waitForFunction(
      (v) =>
        document.querySelector('#use').textContent === v ||
        document.querySelector('#hints').textContent.includes(v),
      value,
      { timeout: 15000 }
    );
  }
  await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  await page.evaluate(() => document.fonts.ready);
  assert.ok(
    await page.evaluate(() =>
      getComputedStyle(document.querySelector('.keyart')).backgroundImage.includes('data:image/png')
    )
  );
  if (fixture !== 'pad') {
    await page.locator('#help').click();
    await page.locator('#guide').waitFor();
    await page.locator('#helpBack').click();
  }
  await press(0, 'Enter', '#start');
  await page.locator('#hud').waitFor({ state: 'visible', timeout: 55000 });
  await waitLabel('Lift');
  assert.equal(await page.textContent('#jobStep'), 'Pick up the parcel');
  await press(3, 'e', '#use');
  await waitLabel('Drop');
  await press(9, 'Escape', '#pause');
  await page.locator('#map').waitFor();
  assert.equal(await page.locator('#contracts button').count(), 6);
  await press(0, 'Escape', '#resume');
  await page.locator('#hud').waitFor({ state: 'visible' });
  if (fixture === 'pad') {
    await page.evaluate(() => (navigator.getGamepads()[0].axes[1] = -0.82));
    await waitLabel('Load car');
    await page.evaluate(() => (navigator.getGamepads()[0].axes[1] = 0));
  } else if (fixture === 'keys') {
    await page.keyboard.down('w');
    await waitLabel('Load car');
    await page.keyboard.up('w');
  } else {
    await press(2, 'f', '#action');
    await page.waitForFunction(
      () =>
        !document.querySelector('#hints').textContent.includes('Parcel') ||
        document.querySelector('#use').textContent !== 'Drop'
    );
    await page.locator('#pause').tap();
    await page.locator('[data-job="roam"]').tap();
    assert.equal(await page.textContent('#jobName'), 'Free roam');
  }
  if (fixture !== 'touch') {
    await press(3, 'e', '#use');
    await waitLabel('Drive');
    await press(3, 'e', '#use');
    await page.locator('#speed').waitFor();
    assert.equal(await page.textContent('#jobStep'), 'Bring it to Lucky Mart');
    await press(5, 'c', '#cam');
    if (fixture === 'pad') await padButton(7, true);
    else await page.keyboard.down('w');
    await page.waitForFunction(
      () => Number(document.querySelector('#speed strong').textContent) > 4,
      null,
      { timeout: 15000 }
    );
    if (fixture === 'pad') await padButton(7, false);
    else await page.keyboard.up('w');
  }
  assert.deepEqual(errors, []);
  console.log('Passed', browserType.name(), fixture, url);
} finally {
  if (server) server.close();
  await browser.close();
}
