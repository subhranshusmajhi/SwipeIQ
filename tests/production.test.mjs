import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, relative, resolve, sep } from 'node:path';
import { after, before, test } from 'node:test';
import { gzipSync } from 'node:zlib';
import axe from 'axe-core';
import { chromium } from 'playwright';

const dist = resolve('dist');
const evidence = resolve('outputs/triptych-evidence');
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
const scenarios = [320, 375, 390, 768, 1024, 1440, 1920];
const findings = { browser: '', viewports: [], performance: {} };
let browser;
let server;
let origin;

before(async () => {
  assert(existsSync(resolve(dist, 'index.html')), 'Run npm run build before npm test');
  await mkdir(evidence, { recursive: true });
  const headerFile = await readFile(resolve(dist, '_headers'), 'utf8');
  const headers = Object.fromEntries(
    headerFile.split(/\r?\n/).filter((line) => line.startsWith('  ')).map((line) => {
      const colon = line.indexOf(':');
      return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
    }),
  );
  delete headers['Cache-Control'];
  server = createServer(async (request, response) => {
    try {
      const pathname = new URL(request.url, 'http://localhost').pathname;
      const file = resolve(dist, pathname === '/' ? 'index.html' : '.' + decodeURIComponent(pathname));
      const local = relative(dist, file);
      if (local.startsWith('..' + sep) || local === '..') {
        response.writeHead(403).end();
        return;
      }
      const type = contentTypes[extname(file)] || 'application/octet-stream';
      const data = await readFile(file);
      const compress = type.includes('charset') && (request.headers['accept-encoding'] || '').includes('gzip');
      const body = compress ? gzipSync(data) : data;
      response.writeHead(200, {
        ...headers,
        'Content-Type': type,
        'Content-Length': body.length,
        ...(compress ? { 'Content-Encoding': 'gzip' } : {}),
      }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done, reject) => server.once('error', reject).listen(0, '127.0.0.1', done));
  origin = 'http://127.0.0.1:' + server.address().port;
  const options = { headless: true };
  if (process.env.TRIPTYCH_CHROME_CHANNEL) {
    options.channel = process.env.TRIPTYCH_CHROME_CHANNEL;
  } else if (!existsSync(chromium.executablePath())) {
    options.channel = 'chrome';
  }
  browser = await chromium.launch(options);
  findings.browser = browser.version();
});

after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise((done) => server.close(done));
  if (findings.browser && findings.viewports.length === scenarios.length) {
    await writeFile(resolve(evidence, 'browser-results.json'), JSON.stringify(findings, null, 2) + '\n');
  }
});

async function openPage(options, use) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  try {
    await use(page);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

for (const width of scenarios) {
  test('Responsive layout, image and fonts at ' + width + 'px', async () => {
    const height = width < 768 ? 844 : 900;
    await openPage({ viewport: { width, height }, reducedMotion: 'reduce' }, async (page) => {
      await page.goto(origin, { waitUntil: 'load' });
      const layout = await page.evaluate(async () => {
        const hero = document.querySelector('.studio-fallback img');
        await hero.decode();
        await document.fonts.ready;
        const comparison = document.querySelector('.comparison-scroll');
        return {
          width: document.documentElement.scrollWidth,
          image: new URL(hero.currentSrc).protocol,
          imageWidth: hero.naturalWidth,
          firstColumn: getComputedStyle(comparison.querySelector('tbody th')).position,
          tableOverflow: comparison.scrollWidth > comparison.clientWidth,
          hint: getComputedStyle(document.querySelector('.comparison-hint')).display,
          fonts: [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family),
        };
      });
      assert.equal(layout.width, width);
      assert(layout.imageWidth > 0 && layout.image === 'data:');
      assert.equal(layout.firstColumn, 'sticky');
      if (width <= 768) {
        assert(layout.tableOverflow);
        assert.notEqual(layout.hint, 'none');
      }
      assert(layout.fonts.includes('Fraunces Variable'));
      assert(layout.fonts.includes('Inter Variable'));
      findings.viewports.push({ width, height, ...layout });
      if (width === 1440 || width === 390) {
        await page.screenshot({ path: resolve(evidence, width === 1440 ? 'Triptych-3D-desktop.png' : 'Triptych-3D-mobile.png') });
      }
    });
  });
}

test('Mobile dialog, hash navigation and sticky table work by keyboard', async () => {
  await openPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, async (page) => {
    await page.goto(origin);
    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    await menu.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Navigation menu' });
    await dialog.waitFor();
    assert(await dialog.getByRole('button', { name: 'Close' }).evaluate((button) => button === document.activeElement));
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).overflow), 'hidden');
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert(await menu.evaluate((button) => button === document.activeElement));
    await menu.click();
    await dialog.getByRole('link', { name: 'Compare', exact: true }).click();
    await page.waitForURL('**/#compare');
    await dialog.waitFor({ state: 'hidden' });
    const table = page.locator('.comparison-scroll');
    await table.focus();
    const rowHeading = table.getByRole('rowheader').first();
    const originalX = (await rowHeading.boundingBox()).x;
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => document.querySelector('.comparison-scroll').scrollLeft > 0);
    assert(Math.abs((await rowHeading.boundingBox()).x - originalX) <= 1);
    await page.locator('#compare').scrollIntoViewIfNeeded();
    await page.screenshot({ path: resolve(evidence, 'Triptych-3D-mobile-comparison.png') });
  });
});

test('Card finder covers every answer combination, respects fees and resets focus', async () => {
  await openPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, async (page) => {
    await page.goto(origin);
    const finder = page.locator('#finder');
    const groups = finder.locator('fieldset');
    assert.equal(await groups.count(), 3);
    assert.match(await finder.textContent(), /Answer all three to see matches/);
    const verifiedFees = new Map();
    const vite = await import('vite');
    const moduleLoader = await vite.createServer({ appType: 'custom', server: { middlewareMode: true, hmr: false }, logLevel: 'silent' });
    try {
      const { cards } = await moduleLoader.ssrLoadModule('/src/data/cards.ts');
      const { findCards } = await moduleLoader.ssrLoadModule('/src/data/recommendations.ts');
      for (const card of cards) verifiedFees.set(card.id, card.annualFee);
      const answers = { spending: 'everyday', travel: 'rarely', fee: 'none' };
      assert.deepEqual(findCards(answers, []), []);
      assert.deepEqual(findCards(answers, cards.filter((card) => card.annualFee > 0)), []);
      for (const network of ['Visa', 'Mastercard', 'American Express']) {
        assert.equal(cards.filter((card) => card.network === network && card.verificationStatus === 'verified').length, 2);
      }
    } finally {
      await moduleLoader.close();
    }

    const limits = [0, 100, Infinity];
    let combinations = 0;
    for (let spend = 0; spend < 3; spend++) {
      await groups.nth(0).getByRole('radio').nth(spend).check();
      for (let travel = 0; travel < 3; travel++) {
        await groups.nth(1).getByRole('radio').nth(travel).check();
        for (let fee = 0; fee < 3; fee++) {
          await groups.nth(2).getByRole('radio').nth(fee).check();
          const cards = await finder.locator('a[href^="#card-"]').evaluateAll((links) => links.map((link) => link.hash.slice(6)));
          assert.equal(cards.length, 3);
          assert.equal(new Set(cards).size, 3);
          assert(cards.every((id) => verifiedFees.has(id) && verifiedFees.get(id) <= limits[fee]));
          combinations++;
        }
      }
    }
    const results = finder.getByRole('status');
    assert.match(await results.textContent(), /3/);
    await finder.getByRole('button', { name: /reset/i }).click();
    assert.equal(await finder.locator('input:checked').count(), 0);
    assert.match(await finder.textContent(), /Answer all three to see matches/);
    assert(await groups.nth(0).getByRole('radio').first().evaluate((radio) => radio === document.activeElement));
    findings.finderCombinations = combinations;
  });
});

test('FAQ, issuer links, cost examples and prerendered content', async () => {
  await openPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, async (page) => {
    await page.goto(origin);
    assert.equal(await page.locator('#faq details').count(), 8);
    const question = page.locator('#faq summary').first();
    await question.focus();
    await page.keyboard.press('Enter');
    assert(await question.locator('..').evaluate((details) => details.open));
    await page.keyboard.press('Space');
    assert.equal(await question.locator('..').evaluate((details) => details.open), false);
    const localHashes = await page.locator('a[href^="#"]').evaluateAll((links) =>
      links.map((link) => link.hash).filter((hash) => !document.getElementById(hash.slice(1))),
    );
    assert.deepEqual(localHashes, []);
    const issuerLinks = await page.locator('#sample-cards a').filter({ hasText: /^Apply$/ }).evaluateAll(
      (links) => links.map((link) => ({ href: link.href, target: link.target, rel: link.rel, label: link.getAttribute('aria-label') })),
    );
    assert.equal(issuerLinks.length, 6);
    assert(issuerLinks.every((link) => link.href.startsWith('https://') && link.target === '_blank' && link.rel.includes('noopener') && link.label));
    assert.equal(await page.locator('#costs .guidance-example').count(), 4);
    const examples = await page.locator('#costs .guidance-example').allTextContents();
    const totals = [60 - 40, 100 * 1.24, 100 * 1.03, 200 + 10];
    for (const [index, total] of totals.entries()) {
      assert(examples[index].includes('£' + Math.round(total)));
    }
    const reducedMotion = await page.evaluate(() => ({
      matches: matchMedia('(prefers-reduced-motion: reduce)').matches,
      scroll: getComputedStyle(document.documentElement).scrollBehavior,
      cardTransition: getComputedStyle(document.querySelector('.sample-artwork-turn')).transitionDuration,
    }));
    assert.equal(reducedMotion.matches, true);
    assert.equal(reducedMotion.scroll, 'auto');
    assert(Number.parseFloat(reducedMotion.cardTransition) <= 0.001);
    assert.equal(await page.getByRole('link', { name: 'Skip to content' }).getAttribute('href'), '#main');
  });
  await openPage({ javaScriptEnabled: false }, async (page) => {
    await page.goto(origin);
    assert.equal(await page.locator('h1').innerText().then((value) => value.replace(/\s+/g, ' ')), 'Three networks. One clear comparison.');
    assert.equal(await page.locator('.comparison-table tbody tr').count(), 6);
    assert.equal(await page.locator('#sample-cards article').count(), 6);
  });
});

test('Automated WCAG A and AA checks on desktop, mobile and open mobile menu', async () => {
  const axeOptions = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } };
  const scans = [];
  for (const width of [1440, 390]) {
    await openPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' }, async (page) => {
      await page.goto(origin, { waitUntil: 'load' });
      const scan = async (state) => {
        const result = await page.evaluate(async ({ source, options }) => {
          // The Function constructor here runs in Playwright's trusted test context, not in the site.
          const axe = new Function(source + '\nreturn axe;')();
          return axe.run(document, options);
        }, { source: axe.source, options: axeOptions });
        scans.push({ width, state, violations: result.violations.map((item) => item.id), review: result.incomplete.map((item) => item.id) });
        assert.deepEqual(result.violations.map((item) => ({ id: item.id, elements: item.nodes.map((node) => node.target) })), []);
      };
      await scan('page');
      if (width === 390) {
        await page.getByRole('button', { name: 'Menu', exact: true }).click();
        await scan('open mobile menu');
      }
    });
  }
  findings.axe = scans;
});

test('Measure cold desktop and mobile browser loads with motion enabled', async () => {
  for (const width of [1440, 390]) {
    await openPage({ viewport: { width, height: width === 390 ? 844 : 900 } }, async (page) => {
      await page.addInitScript(() => {
        window.loadMetrics = { lcp: 0, cls: 0 };
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) window.loadMetrics.lcp = entry.startTime;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.loadMetrics.cls += entry.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(origin, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => window.loadMetrics.lcp > 0);
      await page.waitForTimeout(1200);
      const metrics = await page.evaluate(() => ({
        fcpMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0].startTime),
        lcpMs: Math.round(window.loadMetrics.lcp),
        cls: +window.loadMetrics.cls.toFixed(4),
        requests: performance.getEntriesByType('resource').length + 1,
        transferredBytes: [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
          .reduce((total, entry) => total + entry.transferSize, 0),
      }));
      assert(metrics.fcpMs > 0 && metrics.lcpMs > 0);
      findings.performance[width === 1440 ? 'desktop' : 'mobile'] = metrics;
    });
  }
  const assets = await readdir(resolve(dist, 'assets'));
  findings.bundleGzipBytes = Object.fromEntries(
    await Promise.all(assets.map(async (asset) => [asset, gzipSync(await readFile(resolve(dist, 'assets', asset))).length])),
  );
});

