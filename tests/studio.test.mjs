import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, relative, resolve, sep } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';

const dist = resolve('dist');
const evidence = resolve('outputs/swipeiq-evidence');
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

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
        'Content-Length': content.length,
        'Content-Security-Policy': policy,
        'X-Content-Type-Options': 'nosniff',
      }).end(content);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done, reject) => server.once('error', reject).listen(0, '127.0.0.1', done));
  origin = 'http://127.0.0.1:' + server.address().port;
  const channel = process.env.SWIPEIQ_CHROME_CHANNEL || (!existsSync(chromium.executablePath()) ? 'chrome' : undefined);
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
  if (findings.browser) {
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
        HTMLCanvasElement.prototype.getContext = function (name, opts) {
          return name.toLowerCase().includes('webgl') ? null : getContext.call(this, name, opts);
        };
      });
    }
    if (trackDraws) {
      await page.addInitScript(() => {
        window.studioDrawCalls = 0;
        for (const method of ['drawElements', 'drawElementsInstanced', 'drawArrays']) {
          const draw = WebGL2RenderingContext.prototype[method];
          WebGL2RenderingContext.prototype[method] = function (...argumentsList) {
            if (this.canvas?.classList?.contains('studio-webgl')) window.studioDrawCalls++;
            return draw.apply(this, argumentsList);
          };
        }
      });
    }
    await page.goto(origin, { waitUntil: 'load', timeout: 60_000 });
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

test('WebGL draws 4 Indian networks, supports flip/drag/zoom/quality/keyboard & context recovery', { timeout: 90_000 }, async () => {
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
    assert.equal(await radios.count(), 4);
    await radios.nth(0).focus();
    await page.keyboard.press('ArrowRight');
    assert(await radios.nth(1).isChecked());
    await page.keyboard.press('ArrowLeft');
    assert(await radios.nth(0).isChecked());

    const front = await stage.screenshot({ path: resolve(evidence, 'swipeiq-studio-front.png') });
    await page.screenshot({ path: resolve(evidence, 'swipeiq-studio-desktop.png') });

    const flip = page.getByRole('button', { name: 'Flip card', exact: true });
    await page.keyboard.press('Tab');
    assert(await flip.evaluate((button) => button === document.activeElement));
    await page.keyboard.press('Space');
    assert.equal(await flip.getAttribute('aria-pressed'), 'true');
    const rear = await stage.screenshot({ path: resolve(evidence, 'swipeiq-studio-back.png') });
    findings.webgl.flipChangedPixelsPercent = await changedPixelPercent(page, front, rear);
    assert(findings.webgl.flipChangedPixelsPercent >= 3, 'Flipping should visibly change rendered cards');
    await page.keyboard.press('Space');
    assert.equal(await flip.getAttribute('aria-pressed'), 'false');

    const { x, y, width, height } = await canvas.boundingBox();
    await page.mouse.move(x + width * 0.48, y + height * 0.52);
    await page.mouse.down();
    await page.mouse.move(x + width * 0.64, y + height * 0.58, { steps: 8 });
    await page.mouse.up();
    const rotated = await stage.screenshot();
    findings.webgl.dragChangedPixelsPercent = await changedPixelPercent(page, front, rotated);
    assert(findings.webgl.dragChangedPixelsPercent >= 3, 'Dragging should visibly change rendered cards');

    // Quality tier toggle
    const qualityGroup = page.getByRole('group', { name: '3D rendering quality' });
    await qualityGroup.getByRole('button', { name: 'Balanced' }).click();
    assert.equal(await qualityGroup.getByRole('button', { name: 'Balanced' }).getAttribute('aria-pressed'), 'true');

    // Inspect details + camera zoom + product select
    const details = page.getByText('Inspect card details & 3D controls', { exact: true });
    await details.click();
    const camera = page.getByRole('group', { name: '3D camera controls' });
    await camera.getByRole('button', { name: 'Reset view' }).click();
    const reset = await stage.screenshot();
    await camera.getByRole('button', { name: 'Zoom in' }).focus();
    await page.keyboard.press('Enter');
    const zoomed = await stage.screenshot();
    findings.webgl.keyboardZoomChangedPixelsPercent = await changedPixelPercent(page, reset, zoomed);
    assert(findings.webgl.keyboardZoomChangedPixelsPercent >= 2);

    const product = page.locator('#studio-product');
    assert.ok((await product.locator('option').count()) >= 1);
    await details.click();
    await stage.scrollIntoViewIfNeeded();

    const atRest = await page.evaluate(() => window.studioDrawCalls);
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => window.studioDrawCalls), atRest, 'Reduced-motion scene pauses draws when idle');

    // Context loss and recovery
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

test('Holographic 3D Showroom switches 8 finishes and supports lazy WebGL rendering', { timeout: 45_000 }, async () => {
  await openStudio({ viewport: { width: 1440, height: 930 }, reducedMotion: 'reduce' }, async (page) => {
    const showroom = page.locator('#holographic-studio');
    await showroom.scrollIntoViewIfNeeded();
    await showroom.locator('.holo-stage[data-renderer="webgl"] canvas').waitFor({ timeout: 15_000 });
    const finishes = showroom.getByRole('group', { name: 'Card material finish' }).getByRole('button');
    assert.equal(await finishes.count(), 8);
    await finishes.nth(5).click();
    await page.waitForTimeout(500);
    await showroom.locator('.holo-stage').screenshot({ path: resolve(evidence, 'swipeiq-showroom.png') });
  });
});

test('Mobile touch changes WebGL scene and preserves vertical scroll', { timeout: 45_000 }, async () => {
  await openStudio({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'reduce' }, async (page, stage) => {
    await waitForWebGL(page);
    await page.waitForFunction(() => window.studioDrawCalls > 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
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
    assert(findings.webgl.touchChangedPixelsPercent >= 3, 'Touch drag should visibly rotate rendered cards');
    assert.match(await stage.locator('.studio-canvas').evaluate((element) => getComputedStyle(element).touchAction), /pan-y/);
  }, { trackDraws: true });
});

test('Static fallback renders cleanly without WebGL or JS and masks cardholder numbers', { timeout: 60_000 }, async () => {
  for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
    await openStudio({ viewport: { width, height: 900 }, reducedMotion: 'reduce' }, async (page, stage) => {
      assert.equal(await stage.getAttribute('data-renderer'), 'static');
      assert.equal(await stage.locator('canvas').count(), 0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      const cards = await stage.locator('.studio-fallback img').evaluateAll(async (images) => {
        await Promise.all(images.map((image) => image.decode()));
        return images.map((image) => ({ width: image.naturalWidth, height: image.naturalHeight }));
      });
      assert.equal(cards.length, 4);
      assert(cards.every((card) => Math.abs(card.width / card.height - 1.586) < 0.005));
      findings.viewports.push({ width, cards: cards.length });

      if (width === 390) {
        const masked = await stage.locator('.studio-fallback img').evaluateAll((images) => images.map((image) => {
          const xml = decodeURIComponent(image.src.slice(image.src.indexOf(',') + 1));
          const doc = new DOMParser().parseFromString(xml, 'image/svg+xml');
          return [...doc.querySelectorAll('text')].map((text) => text.textContent).join(' ');
        }));
        assert(masked.every((label) => /•{4}\s+1234\b/u.test(label) && !/\b(?:\d[ -]?){12,19}\b/.test(label)));
        const flip = page.getByRole('button', { name: 'Flip card', exact: true });
        await flip.click();
        assert.equal(await flip.getAttribute('aria-pressed'), 'true');
        await page.getByRole('group', { name: 'Choose a network illustration' }).getByText('Mastercard', { exact: true }).click();
        assert.equal(await flip.getAttribute('aria-pressed'), 'false');
        await page.screenshot({ path: resolve(evidence, 'swipeiq-studio-mobile-fallback.png') });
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

test('Offscreen WebGL pauses draw calls', { timeout: 45_000 }, async () => {
  await openStudio({ viewport: { width: 1440, height: 900 } }, async (page) => {
    await waitForWebGL(page);
    await page.waitForFunction(() => window.studioDrawCalls > 0);
    await page.locator('#compare').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.studio-stage').getBoundingClientRect().bottom <= 0);
    await page.waitForTimeout(300);
    const offscreen = await page.evaluate(() => window.studioDrawCalls);
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => window.studioDrawCalls), offscreen);
    findings.webgl.offscreenPause = 'passed';
  }, { trackDraws: true });
});

test('India & Global Payments Globe lazy-loads and handles keyboard + static fallback', { timeout: 45_000 }, async () => {
  await openStudio({ viewport: { width: 1440, height: 930 }, reducedMotion: 'reduce' }, async (page) => {
    const globe = page.locator('#connectivity');
    const stage = globe.locator('.connectivity-stage');
    assert.equal(await stage.locator('canvas').count(), 0);
    await stage.scrollIntoViewIfNeeded();
    await globe.locator('.connectivity-stage[data-renderer="webgl"] canvas').waitFor({ timeout: 15_000 });
    const front = await stage.screenshot({ path: resolve(evidence, 'swipeiq-globe.png') });
    await globe.getByRole('button', { name: 'Rotate globe right' }).click();
    const rotated = await stage.screenshot();
    assert((await changedPixelPercent(page, front, rotated)) >= 2);
    await globe.getByRole('button', { name: 'Zoom globe in' }).click();
    assert.equal(await globe.getByLabel('Globe zoom').textContent(), '114%');
    await globe.getByRole('group', { name: 'Globe lighting' }).getByText('Mastercard', { exact: true }).click();
    assert.equal(await globe.getAttribute('data-network'), 'Mastercard');
  });

  await openStudio({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, async (page) => {
    const globe = page.locator('#connectivity');
    const stage = globe.locator('.connectivity-stage');
    await stage.scrollIntoViewIfNeeded();
    assert.equal(await stage.getAttribute('data-renderer'), 'static');
    await globe.getByRole('button', { name: 'Zoom globe in' }).click();
    assert.equal(await globe.getByLabel('Globe zoom').textContent(), '114%');
  }, { disableWebGL: true });
});

test('Payment authorisation flow traces request and response paths', { timeout: 30_000 }, async () => {
  await openStudio({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, async (page) => {
    const demo = page.locator('.flow-demo');
    const request = demo.getByRole('list', { name: 'Authorisation path' });
    assert.deepEqual(await request.getByRole('button').allTextContents(), ['Cardholder', 'Merchant', 'Acquirer', 'Network', 'Issuer']);
    for (const step of ['Merchant', 'Acquirer', 'Network', 'Issuer']) {
      await demo.getByRole('button', { name: 'Next step' }).click();
      assert.equal(await request.getByRole('button', { name: step }).getAttribute('aria-pressed'), 'true');
    }
    await demo.getByRole('button', { name: 'Trace response' }).click();
    const response = demo.getByRole('list', { name: 'Response path' });
    assert.deepEqual(await response.getByRole('button').allTextContents(), ['Issuer', 'Network', 'Acquirer', 'Merchant', 'Cardholder']);
  }, { disableWebGL: true });
});
