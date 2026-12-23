import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium, webkit, devices } from 'playwright';

// Runs the built game as a black box. The gamepad fixture substitutes only
// the browser's Gamepad API and never touches internal simulation state.
const browserType = process.env.BROWSER === 'webkit' ? webkit : chromium;
const fixture = process.env.CONTROLS || 'pad';
const scenario = process.env.SCENARIO || 'play';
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
      if (req.url.split('?')[0] !== '/side-streets/') {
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
  const model = process.env.TABLET === '1' ? 'iPad Pro 11' : 'iPhone 13';
  const device = process.env.ORIENTATION === 'portrait' ? model : model + ' landscape';
  if (mobile) assert.ok(devices[device], 'Missing device profile for ' + device);
  const page = await browser.newPage(
    mobile ? { ...devices[device], deviceScaleFactor: 1 } : { viewport: { width: 950, height: 560 } }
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
  if (scenario === 'mysticlink' || scenario === 'visit') {
    const direct = new URL(url);
    for (const key of ['tour', 'home', 'mystic', 'visit']) direct.searchParams.delete(key);
    if (scenario === 'visit') direct.searchParams.set('visit', 'casino');
    else direct.searchParams.set('mystic', '1');
    url = direct.href;
  }
  if (scenario === 'link' || scenario === 'routes') {
    const direct = new URL(url);
    direct.searchParams.delete('tour');
    direct.searchParams.delete('home');
    direct.searchParams.set(scenario === 'routes' ? 'home' : 'tour', '1');
    url = direct.href;
  }
  await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  await page.evaluate(() => document.fonts.ready);
  assert.ok(
    await page.evaluate(() =>
      getComputedStyle(document.querySelector('.keyart')).backgroundImage.includes('data:image/webp')
    )
  );
  if (scenario === 'routes') {
    const ready = async () => {
      await page.locator('#hud').waitFor({ state: 'visible', timeout: 55000 });
    };
    const title = async () => {
      await press(9, 'Escape', '#pause');
      await page.locator('#map').waitFor();
      await page.locator('#quit').click();
      await page.locator('#title').waitFor();
      assert.equal(await page.textContent('#start span'), 'Resume');
      assert.ok(await page.locator('#tour').isVisible());
    };
    const switchStart = async (label, param) => {
      assert.equal(await page.textContent('#tour span'), label);
      if (fixture === 'touch') await page.tap('#tour');
      else await page.click('#tour');
      await page.waitForURL((u) => u.searchParams.get(param) === '1', { timeout: 55000 });
      await ready();
    };
    await ready();
    await waitLabel('Lift');
    await press(3, 'e', '#use');
    await waitLabel('Drop');
    await title();
    await page.locator('#start').click();
    await ready();
    await waitLabel('Drop');
    await title();
    await switchStart('Scenic Drive', 'tour');
    assert.equal(await page.textContent('#jobName'), 'Scenic drive');
    assert.equal(await page.textContent('#street'), 'East Shore Ave');
    await press(3, 'e', '#use');
    await waitLabel('Exit');
    await title();
    await switchStart('Start at home', 'home');
    assert.equal(await page.textContent('#jobStep'), 'Pick up the parcel');
    await waitLabel('Lift');
  } else if (['mystic', 'mysticlink', 'visit'].includes(scenario)) {
    const ready = async () => page.locator('#hud').waitFor({ state: 'visible', timeout: 65000 });
    const tap = async (selector) => {
      const item = page.locator(selector);
      if (fixture === 'pad') {
        for (let i = 0; i < 15; i++) {
          if (await item.evaluate((button) => button.classList.contains('navfocus'))) {
            await press(0, 'Enter');
            return;
          }
          await press(13, 'ArrowDown');
        }
        assert.fail('Could not reach ' + selector + ' with the controller');
      } else if (fixture === 'touch') await item.tap();
      else await item.click();
    };
    const mapTab = async (tab) => {
      await press(9, 'Escape', '#pause');
      await page.locator('#map').waitFor();
      const selector = '[data-tab="' + tab + '"]';
      await tap(selector);
      assert.equal(await page.getAttribute(selector, 'aria-pressed'), 'true');
      assert.equal(await page.locator('#destinations button:visible').count(), 6);
    };
    if (scenario === 'visit') {
      await ready();
      assert.equal(await page.textContent('#street'), 'Beach Rd');
      assert.equal(await page.textContent('#jobName'), 'Free roam');
      await mapTab('visit');
      await tap('[data-place="mystic"]');
      await ready();
      assert.equal(await page.textContent('#street'), 'West Main St');
      await waitLabel('Drive');
      await press(3, 'e', '#use');
      await page.locator('#speed').waitFor();
      await mapTab('route');
      await tap('[data-place="casino"]');
      await ready();
      assert.equal(await page.textContent('#jobStep'), 'Groton Long Point Casino');
      assert.ok(await page.locator('#speed').isVisible());
    } else {
      if (scenario === 'mystic') await tap('#mystic');
      await ready();
      assert.equal(await page.textContent('#jobName'), 'Mystic drive');
      assert.match(await page.textContent('#jobStep'), /3\.7 mi/);
      await page.waitForFunction(
        () => Number(document.querySelector('#speed strong').textContent) > 5,
        null,
        { timeout: 50000 }
      );
      await press(5, 'c', '#cam');
      await press(3, 'e', '#use');
      await waitLabel('Exit');
      assert.equal(await page.textContent('#jobName'), 'Free roam');
      await page.waitForFunction(
        () => document.querySelector('#jobStep').textContent === 'Mystic Drawbridge Ice Cream',
        null,
        { timeout: 18000 }
      );
    }
  } else if (scenario === 'tour' || scenario === 'link') {
    if (scenario === 'tour') {
      if (fixture === 'pad') {
        await press(13, 'ArrowDown');
        await press(0, 'Enter');
      } else if (fixture === 'touch') await page.tap('#tour');
      else await page.click('#tour');
    }
    await page.locator('#hud').waitFor({ state: 'visible', timeout: 55000 });
    assert.equal(await page.textContent('#jobName'), 'Scenic drive');
    await page.waitForFunction(
      () => Number(document.querySelector('#speed strong').textContent) > 7,
      null,
      { timeout: 30000 }
    );
    assert.equal(await page.textContent('#street'), 'East Shore Ave');
    await press(5, 'c', '#cam');
    await press(9, 'Escape', '#pause');
    await page.locator('#map').waitFor();
    await press(0, 'Escape', '#resume');
    await page.locator('#hud').waitFor();
    assert.equal(await page.textContent('#jobName'), 'Scenic drive');
    await press(3, 'e', '#use');
    await waitLabel('Exit');
    assert.equal(await page.textContent('#jobName'), 'Free roam');
  } else {
    if (scenario === 'classic') {
      await page.locator('#switchTown').click();
      await page.waitForURL('**/*?map=briar');
      await page.waitForFunction(() => document.title.includes('Briar Glen'));
      assert.ok(await page.locator('#tour').isHidden());
    }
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
      if (scenario !== 'classic') {
        await page.tap('#pause');
        await page.tap('#zoomIn');
        await page.tap('#zoomHere');
        await page.tap('#expandMap');
        assert.equal(await page.getAttribute('#expandMap', 'aria-expanded'), 'true');
        await page.tap('#zoomOut');
        await page.tap('#zoomFit');
        await page.locator('#bigmap').tap();
        await page.locator('#hud').waitFor();
        assert.equal(await page.textContent('#jobStep'), 'Your waypoint');
        await page.tap('#pause');
        assert.equal(await page.getAttribute('#expandMap', 'aria-expanded'), 'false');
        await page.tap('#resume');
      }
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
  }
  assert.deepEqual(errors, []);
  console.log('Passed', browserType.name(), mobile ? device : 'desktop', fixture, scenario, url);
} finally {
  if (server) server.close();
  await browser.close();
}
