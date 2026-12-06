import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, relative, resolve, sep } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';

const dist = resolve('dist');
const evidence = resolve('outputs/triptych-evidence');
const contentTypes = { '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const findings = { browser: '', webgl: {}, fallback: {}, viewports: [] };
let browser;
let server;
let origin;

before(async () => {
  assert(existsSync(resolve(dist, 'index.html')), 'Run npm run build before the studio tests');
  await mkdir(evidence, { recursive: true });
  const hostingRules = await readFile(resolve(dist, '_headers'), 'utf8');
  const policy = hostingRules.match(/^\s+Content-Security-Policy: (.+)$/m)?.[1].trim();
  assert(policy, 'Test against the production content security policy');
  server = createServer(async (request, response) => {
    try {
      const pathname = new URL(request.url, 'http://localhost').pathname;
      const path = resolve(dist, pathname === '/' ? 'index.html' : '.' + decodeURIComponent(pathname));
      const localPath = relative(dist, path);
      if (localPath.startsWith('..' + sep) || localPath === '..') return response.writeHead(403).end();
      const content = await readFile(path);
      response.writeHead(200, {
        'Content-Type': contentTypes[extname(path)] || 'application/octet-stream',
        'Content-Security-Policy': policy,
        'X-Content-Type-Options': 'nosniff',
      }).end(content);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done, reject) => server.once('error', reject).listen(0, '127.0.0.1', done));
  origin = 'http://127.0.0.1:' + server.address().port;
  const channel = process.env.TRIPTYCH_CHROME_CHANNEL || (!existsSync(chromium.executablePath()) ? 'chrome' : undefined);
  browser = await chromium.launch({
    channel,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  findings.browser = browser.version();
});

after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise((done) => server.close(done));
  if (findings.browser && findings.viewports.length === 7) {
    await writeFile(resolve(evidence, 'studio-results.json'), JSON.stringify(findings, null, 2) + '\n');
  }
});

async function openStudio(options, use, { disableWebGL = false, trackDraws = false } = {}) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  try {
    if (disableWebGL) {
      await page.addInitScript(() => {
        delete window.WebGL2RenderingContext;
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (name, options) {
          return name.toLowerCase().includes('webgl') ? null : getContext.call(this, name, options);
        };
      });
    }
    if (trackDraws) {
      await page.addInitScript(() => {
        window.studioDrawCalls = 0;
        for (const method of ['drawElements', 'drawElementsInstanced', 'drawArrays']) {
          const draw = WebGL2RenderingContext.prototype[method];
          WebGL2RenderingContext.prototype[method] = function (...argumentsList) {
            window.studioDrawCalls++;
            return draw.apply(this, argumentsList);
          };
        }
      });
    }
    await page.goto(origin, { waitUntil: 'load' });
    const stage = page.locator('.studio-stage');
    await stage.waitFor({ state: 'visible' });
    await use(page, stage);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function waitForWebGL(page) {
  await page.locator('.studio-stage[data-renderer="webgl"] canvas').waitFor({ timeout: 35_000 });
}

async function changedPixelPercent(page, first, second) {
  return page.evaluate(async ([before, after]) => {
    const imageData = async (screenshot) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + screenshot;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, image.width, image.height).data;
    };
    const [a, b] = await Promise.all([imageData(before), imageData(after)]);
    if (a.length !== b.length) throw new Error('Screenshot dimensions changed');
    let changed = 0;
    for (let index = 0; index < a.length; index += 4) {
      const delta = Math.abs(a[index] - b[index]) + Math.abs(a[index + 1] - b[index + 1]) + Math.abs(a[index + 2] - b[index + 2]);
      if (delta > 30) changed++;
    }
    return +(changed * 400 / a.length).toFixed(2);
  }, [first.toString('base64'), second.toString('base64')]);
}

test('WebGL draws cards, visibly flips and rotates them, and supports keyboard selection', { timeout: 90_000 }, async () => {
  await openStudio({ viewport: { width: 1440, height: 930 }, reducedMotion: 'reduce' }, async (page, stage) => {
    await waitForWebGL(page);
    await page.waitForFunction(() => window.studioDrawCalls > 0);
    await page.evaluate(() => document.fonts.ready);
    const canvas = stage.locator('canvas');
    const context = await canvas.evaluate((element) => {
      const gl = element.getContext('webgl2');
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        version: gl.getParameter(gl.VERSION),
        renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
      };
    });
    assert.match(context.version, /WebGL 2/);
    assert(context.width > 200 && context.height > 100);
    findings.webgl.context = context;

    const radios = page.getByRole('group', { name: 'Choose a network illustration' }).getByRole('radio');
    assert.equal(await radios.count(), 3);
    assert(await radios.nth(1).isChecked());
    await radios.nth(1).focus();
    await page.keyboard.press('ArrowRight');
    assert(await radios.nth(2).isChecked());
    await page.keyboard.press('ArrowLeft');
    assert(await radios.nth(1).isChecked());

    const front = await stage.screenshot({ path: resolve(evidence, 'Triptych-studio-front.png') });
    await page.screenshot({ path: resolve(evidence, 'Triptych-studio-desktop.png') });
    const flip = page.getByRole('button', { name: 'Flip card', exact: true });
    await page.keyboard.press('Tab');
    assert(await flip.evaluate((button) => button === document.activeElement));
    await page.keyboard.press('Space');
    assert.equal(await flip.getAttribute('aria-pressed'), 'true');
    const rear = await stage.screenshot({ path: resolve(evidence, 'Triptych-studio-back.png') });
    findings.webgl.flipChangedPixelsPercent = await changedPixelPercent(page, front, rear);
    assert(findings.webgl.flipChangedPixelsPercent >= 3, 'Flipping should substantially change the rendered cards');
    await page.keyboard.press('Space');
    assert.equal(await flip.getAttribute('aria-pressed'), 'false');

    const { x, y, width, height } = await canvas.boundingBox();
    await page.mouse.move(x + width * 0.48, y + height * 0.52);
    await page.mouse.down();
    await page.mouse.move(x + width * 0.64, y + height * 0.58, { steps: 8 });
    await page.mouse.up();
    const rotated = await stage.screenshot();
    findings.webgl.dragChangedPixelsPercent = await changedPixelPercent(page, front, rotated);
    assert(findings.webgl.dragChangedPixelsPercent >= 3, 'Dragging should substantially change the rendered cards');

    const details = page.getByText('Inspect card details', { exact: true });
    await details.click();
    const camera = page.getByRole('group', { name: '3D camera controls' });
    await camera.getByRole('button', { name: 'Reset view' }).click();
    const reset = await stage.screenshot();
    await camera.getByRole('button', { name: 'Zoom in' }).focus();
    await page.keyboard.press('Enter');
    const zoomed = await stage.screenshot();
    findings.webgl.keyboardZoomChangedPixelsPercent = await changedPixelPercent(page, reset, zoomed);
    assert(findings.webgl.keyboardZoomChangedPixelsPercent >= 2);
    await page.getByRole('group', { name: 'Card features' }).getByRole('button', { name: 'Metallic chip' }).click();
    assert(await page.getByText('The chip represents the circuit', { exact: false }).isVisible());
    const product = page.locator('#studio-product');
    assert.equal(await product.locator('option').count(), 2);
    await product.selectOption('amex-marriott-bonvoy');
    assert.equal(await page.getByRole('link', { name: 'See verified benefits and terms' }).getAttribute('href'), '#card-amex-marriott-bonvoy');
    await details.click();
    await stage.scrollIntoViewIfNeeded();

    const atRest = await page.evaluate(() => window.studioDrawCalls);
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => window.studioDrawCalls), atRest, 'Reduced-motion scene stops drawing when idle');

    await canvas.evaluate((element) => {
      const extension = element.getContext('webgl2').getExtension('WEBGL_lose_context');
      if (!extension) throw new Error('Chrome lacks WEBGL_lose_context');
      window.studioContextRecovery = extension;
      extension.loseContext();
    });
    await page.locator('.studio-stage[data-renderer="static"]').waitFor();
    await stage.locator('.studio-fallback img[data-active="true"]').waitFor({ state: 'visible', timeout: 8_000 });
    await page.evaluate(() => window.studioContextRecovery.restoreContext());
    await waitForWebGL(page);
    findings.fallback.contextLoss = 'passed';
    findings.fallback.contextRestoration = 'passed';
  }, { trackDraws: true });
});

test('Mobile touch changes the WebGL scene and keeps vertical scrolling available', { timeout: 45_000 }, async () => {
  await openStudio({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'reduce' }, async (page, stage) => {
    await waitForWebGL(page);
    await page.waitForFunction(() => window.studioDrawCalls > 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.screenshot({ path: resolve(evidence, 'Triptych-studio-mobile.png') });
    const front = await stage.screenshot();
    const { x, y, width, height } = await stage.boundingBox();
    const client = await page.context().newCDPSession(page);
    const touch = [{ x: x + width * 0.32, y: y + height * 0.50 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touch });
    for (let step = 1; step <= 6; step++) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: touch[0].x + step * 14, y: touch[0].y }] });
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const after = await stage.screenshot();
    findings.webgl.touchChangedPixelsPercent = await changedPixelPercent(page, front, after);
    assert(findings.webgl.touchChangedPixelsPercent >= 3, 'Touch dragging should substantially change the rendered cards');
    assert.match(await stage.locator('.studio-canvas').evaluate((element) => getComputedStyle(element).touchAction), /pan-y/);
  }, { trackDraws: true });
});

test('Static renderer responds without WebGL, and snapshots fit all requested widths', { timeout: 60_000 }, async () => {
  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    await openStudio({ viewport: { width, height: 900 }, reducedMotion: 'reduce' }, async (page, stage) => {
      assert.equal(await stage.getAttribute('data-renderer'), 'static');
      assert.equal(await stage.locator('canvas').count(), 0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      const bounds = await stage.boundingBox();
      assert(bounds.x >= 0 && bounds.x + bounds.width <= width + 1);
      const controls = await page.locator('.studio-controls').boundingBox();
      assert(controls.x >= 0 && controls.x + controls.width <= width + 1);
      const cards = await stage.locator('.studio-fallback img').evaluateAll(async (images) => {
        await Promise.all(images.map((image) => image.decode()));
        return images.map((image) => ({ width: image.naturalWidth, height: image.naturalHeight }));
      });
      assert.equal(cards.length, 3);
      assert(cards.every((card) => Math.abs(card.width / card.height - 1.586) < 0.005));
      assert.equal(await page.locator('#top input:not([type="radio"])').count(), 0);
      findings.viewports.push({ width, stageWidth: Math.round(bounds.width), controlHeight: Math.round(controls.height) });

      if (width === 390) {
        const masked = await stage.locator('.studio-fallback img').evaluateAll((images) => images.map((image) => {
          const xml = decodeURIComponent(image.src.slice(image.src.indexOf(',') + 1));
          const document = new DOMParser().parseFromString(xml, 'image/svg+xml');
          return [...document.querySelectorAll('text')].map((text) => text.textContent).join(' ');
        }));
        assert(masked.every((label) => /•{4}\s+1234\b/u.test(label) && !/\b(?:\d[ -]?){12,19}\b/.test(label)));
        const flip = page.getByRole('button', { name: 'Flip card', exact: true });
        const original = await stage.locator('img[data-active="true"]').getAttribute('src');
        await flip.click();
        assert.equal(await flip.getAttribute('aria-pressed'), 'true');
        assert.notEqual(await stage.locator('img[data-active="true"]').getAttribute('src'), original);
        await page.getByRole('group', { name: 'Choose a network illustration' }).getByText('Mastercard', { exact: true }).click();
        assert.equal(await flip.getAttribute('aria-pressed'), 'false');
        assert.equal(await stage.locator('img[data-active="true"]').getAttribute('data-position'), '2');
        await page.screenshot({ path: resolve(evidence, 'Triptych-studio-mobile-fallback.png') });
      }
    }, { disableWebGL: true });
  }
  findings.fallback.noWebGL = 'passed';
  await openStudio({ javaScriptEnabled: false }, async (_page, stage) => {
    assert.equal(await stage.getAttribute('data-renderer'), 'static');
    assert(await stage.locator('.studio-fallback img').first().isVisible());
  });
  findings.fallback.noJavaScript = 'passed';
});

test('Measure actual drawing cadence and verify offscreen WebGL pauses', { timeout: 45_000 }, async () => {
  for (const width of [1440, 390]) {
    await openStudio({ viewport: { width, height: 900 } }, async (page) => {
      await waitForWebGL(page);
      await page.waitForFunction(() => window.studioDrawCalls > 0);
      const cadence = await page.evaluate(() => new Promise((done) => {
        let frames = 0;
        let initialTime;
        let previousDraws = window.studioDrawCalls;
        function sample(now) {
          initialTime ??= now;
          if (window.studioDrawCalls !== previousDraws) frames++;
          previousDraws = window.studioDrawCalls;
          const elapsedMs = now - initialTime;
          if (elapsedMs >= 1000) done({ frames, elapsedMs: Math.round(elapsedMs), fps: +(frames * 1000 / elapsedMs).toFixed(1) });
          else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }));
      assert(cadence.frames > 1);
      await page.locator('#compare').scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      const offscreen = await page.evaluate(() => window.studioDrawCalls);
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => window.studioDrawCalls), offscreen);
      findings.webgl[width === 1440 ? 'desktopCadence' : 'mobileCadence'] = cadence;
    }, { trackDraws: true });
  }
});

test('Tablet screenshot captures the enhanced card studio', { timeout: 35_000 }, async () => {
  await openStudio({ viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, async (page) => {
    await waitForWebGL(page);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 820);
    await page.screenshot({ path: resolve(evidence, 'Triptych-studio-tablet.png') });
  });
});

test('Globe is lazy-loaded and its keyboard controls change the rendered scene', { timeout: 45_000 }, async () => {
  await openStudio({ viewport: { width: 1440, height: 930 }, reducedMotion: 'reduce' }, async (page) => {
    const globe = page.locator('#connectivity');
    const stage = globe.locator('.connectivity-stage');
    assert.equal(await stage.locator('canvas').count(), 0);
    await stage.scrollIntoViewIfNeeded();
    await globe.locator('.connectivity-stage[data-renderer="webgl"] canvas').waitFor({ timeout: 12_000 });
    const front = await stage.screenshot({ path: resolve(evidence, 'Triptych-globe.png') });
    const rotate = globe.getByRole('button', { name: 'Rotate globe right' });
    await rotate.focus();
    await page.keyboard.press('Enter');
    const rotated = await stage.screenshot();
    const rotationChangedPixels = await changedPixelPercent(page, front, rotated);
    assert(rotationChangedPixels >= 2);
    const zoom = globe.getByRole('button', { name: 'Zoom globe in' });
    await zoom.focus();
    await page.keyboard.press('Space');
    assert.equal(await globe.getByLabel('Globe zoom').textContent(), '114%');
    const zoomed = await stage.screenshot();
    const zoomChangedPixels = await changedPixelPercent(page, rotated, zoomed);
    assert(zoomChangedPixels >= 2);
    const lighting = globe.getByRole('group', { name: 'Globe lighting' });
    await lighting.getByRole('radio', { name: 'Mastercard', exact: true }).focus();
    await page.keyboard.press('Space');
    assert.equal(await globe.getAttribute('data-network'), 'Mastercard');
    const recolored = await stage.screenshot();
    const networkChangedPixels = await changedPixelPercent(page, zoomed, recolored);
    assert(networkChangedPixels >= 2);
    findings.globe = { rotationChangedPixels, zoomChangedPixels, networkChangedPixels };
  });

  await openStudio({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, async (page) => {
    const globe = page.locator('#connectivity');
    const stage = globe.locator('.connectivity-stage');
    await stage.scrollIntoViewIfNeeded();
    assert.equal(await stage.getAttribute('data-renderer'), 'static');
    const image = stage.locator('svg');
    const identity = await image.evaluate((element) => getComputedStyle(element).transform);
    await globe.getByRole('button', { name: 'Rotate globe left' }).click();
    assert.notEqual(await image.evaluate((element) => getComputedStyle(element).transform), identity);
    await globe.getByRole('button', { name: 'Zoom globe in' }).click();
    assert.equal(await globe.getByLabel('Globe zoom').textContent(), '114%');
    assert.equal(await stage.locator('canvas').count(), 0);
    findings.globe.fallback = 'passed';
  }, { disableWebGL: true });
});

test('Payment authorisation education moves from the cardholder to the issuer and back', { timeout: 30_000 }, async () => {
  await openStudio({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, async (page) => {
    const demo = page.locator('.flow-demo');
    const request = demo.getByRole('list', { name: 'Authorisation path' });
    assert.deepEqual(await request.getByRole('button').allTextContents(), ['Cardholder', 'Merchant', 'Acquirer', 'Network', 'Issuer']);
    assert.equal(await request.getByRole('button', { name: 'Cardholder' }).getAttribute('aria-pressed'), 'true');
    for (const step of ['Merchant', 'Acquirer', 'Network', 'Issuer']) {
      await demo.getByRole('button', { name: 'Next step' }).click();
      assert.equal(await request.getByRole('button', { name: step }).getAttribute('aria-pressed'), 'true');
    }
    await demo.getByRole('button', { name: 'Trace response' }).click();
    const response = demo.getByRole('list', { name: 'Response path' });
    assert.deepEqual(await response.getByRole('button').allTextContents(), ['Issuer', 'Network', 'Acquirer', 'Merchant', 'Cardholder']);
    for (const step of ['Network', 'Acquirer', 'Merchant', 'Cardholder']) {
      await demo.getByRole('button', { name: 'Next step' }).click();
      assert.equal(await response.getByRole('button', { name: step }).getAttribute('aria-pressed'), 'true');
    }
    await demo.getByRole('button', { name: 'Trace request' }).click();
    assert.equal(await request.getByRole('button', { name: 'Cardholder' }).getAttribute('aria-pressed'), 'true');
    findings.paymentEducation = 'both directions passed';
  }, { disableWebGL: true });
});

test('Financial lab estimates verified card scenarios and stores only card choices and filters', { timeout: 45_000 }, async () => {
  await openStudio({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, async (page) => {
    const lab = page.getByRole('region', { name: 'What does the card cost you?' });
    const left = lab.getByLabel('Card A', { exact: true });
    const right = lab.getByLabel('Card B', { exact: true });
    const network = lab.getByLabel('Payment network', { exact: true });
    const noFx = lab.getByLabel('No issuer foreign purchase fee');
    const purchases = lab.locator('#lab-purchases');
    const metric = (slot, key) => lab.locator(`[data-slot="${slot}"] [data-metric="${key}"]`).textContent();
    const storageKey = 'triptych-comparison-v1';

    assert.equal(await metric('left', 'rewards'), '£30.00');
    assert.equal(await metric('right', 'net'), '-£120.00');
    await lab.screenshot({ path: resolve(evidence, 'Triptych-financial-lab-mobile.png') });
    await purchases.fill('20000');
    assert.equal(await metric('right', 'rewards'), '£125.00');
    assert.equal(await metric('right', 'net'), '-£55.00');

    await left.selectOption('amex-cashback-everyday');
    await purchases.fill('2999.99');
    assert.equal(await metric('left', 'rewards'), '£0.00');
    await purchases.fill('3000');
    assert.equal(await metric('left', 'rewards'), '£15.00');
    await purchases.fill('12000');
    assert.equal(await metric('left', 'rewards'), '£70.00');
    assert.equal(await metric('left', 'fx-fee'), '£29.90');
    assert.equal(await metric('left', 'net'), '£40.10');

    await left.selectOption('john-lewis-partnership');
    await purchases.fill('2800');
    await lab.locator('#lab-johnLewis').fill('2000');
    assert.equal(await metric('left', 'rewards'), '£25.00');
    await lab.locator('#lab-johnLewis').fill('2801');
    assert.equal(await lab.locator('#lab-johnLewis').getAttribute('aria-invalid'), 'true');
    assert.equal(await metric('left', 'rewards'), 'Unavailable');

    await left.selectOption('amex-marriott-bonvoy');
    await purchases.fill('10000');
    await lab.locator('#lab-marriott').fill('800');
    assert.equal(await metric('left', 'rewards'), 'Enter a point value');
    assert.equal(await metric('left', 'net'), 'Unavailable');
    await lab.locator('#lab-marriottPointValue').fill('0.7');
    assert.equal(await metric('left', 'rewards'), '£162.40');
    assert.equal(await metric('left', 'net'), '£37.50');
    await lab.locator('#lab-marriottPointValue').fill('101');
    assert.equal(await lab.locator('#lab-marriottPointValue').getAttribute('aria-invalid'), 'true');
    await left.selectOption('barclaycard-rewards');
    assert.equal(await lab.getByText('Check the highlighted inputs.', { exact: false }).count(), 0);

    await network.selectOption('American Express');
    await noFx.check();
    assert(await left.isDisabled());
    assert(await right.isDisabled());
    assert.match(await lab.textContent(), /No verified cards match these filters/);
    await noFx.uncheck();
    await left.selectOption('amex-cashback-everyday');
    await right.selectOption('amex-marriott-bonvoy');
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), storageKey), null);
    await lab.getByRole('button', { name: 'Save card preferences' }).click();
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey);
    assert.deepEqual(saved, { network: 'American Express', free: false, noFx: false, left: 'amex-cashback-everyday', right: 'amex-marriott-bonvoy' });
    await page.reload();
    await page.waitForFunction(() => document.querySelector('.lab-filters select').value === 'American Express');
    assert.equal(await left.inputValue(), 'amex-cashback-everyday');
    assert.equal(await right.inputValue(), 'amex-marriott-bonvoy');
    assert.equal(await purchases.inputValue(), '12000');
    assert.equal(await lab.locator('#lab-marriottPointValue').inputValue(), '');
    await lab.getByRole('button', { name: 'Reset comparison' }).click();
    assert.equal(await network.inputValue(), 'all');
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), storageKey), null);
    findings.financialLab = { calculations: ['Barclaycard', 'Lloyds', 'Amex Cashback', 'John Lewis', 'Marriott'], filters: 'passed', invalidInput: 'passed', savedSpending: false, reset: 'passed' };
  }, { disableWebGL: true });
});
