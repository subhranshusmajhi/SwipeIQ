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

const scenarios = [
  { width: 320, height: 844 },
  { width: 375, height: 844 },
  { width: 390, height: 844, screenshot: 'swipeiq-390x844-mobile.png' },
  { width: 768, height: 1024, screenshot: 'swipeiq-768x1024-tablet.png' },
  { width: 1024, height: 900 },
  { width: 1280, height: 720, screenshot: 'swipeiq-1280x720-desktop.png' },
  { width: 1440, height: 900, screenshot: 'swipeiq-1440x900-desktop.png' },
  { width: 1920, height: 1080, screenshot: 'swipeiq-1920x1080-desktop.png' },
];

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
  if (process.env.SWIPEIQ_CHROME_CHANNEL) {
    options.channel = process.env.SWIPEIQ_CHROME_CHANNEL;
  } else if (!existsSync(chromium.executablePath())) {
    options.channel = 'chrome';
  }
  browser = await chromium.launch(options);
  findings.browser = browser.version();
});

after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise((done) => server.close(done));
  if (findings.browser) {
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

for (const { width, height, screenshot } of scenarios) {
  test(`Responsive layout, hero artwork, sticky table and fonts at ${width}x${height}`, async () => {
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
      assert.equal(layout.width, width, `Horizontal overflow at ${width}px: scrollWidth=${layout.width}`);
      assert(layout.imageWidth > 0 && layout.image === 'data:');
      assert.equal(layout.firstColumn, 'sticky');
      if (width <= 768) {
        assert(layout.tableOverflow);
        assert.notEqual(layout.hint, 'none');
      }
      assert(layout.fonts.includes('Fraunces Variable'));
      assert(layout.fonts.includes('Inter Variable'));
      findings.viewports.push({ width, height, ...layout });
      if (screenshot) {
        await page.screenshot({ path: resolve(evidence, screenshot) });
      }
    });
  });
}

test('Mobile dialog, hash navigation and sticky comparison table work by keyboard', async () => {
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
    await page.screenshot({ path: resolve(evidence, 'swipeiq-mobile-comparison.png') });
  });
});

test('Directory separates categories, filters accurately, and exposes official sources', async () => {
  await openPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, async (page) => {
    await page.goto(origin);
    const dir = page.locator('#directory');
    await dir.scrollIntoViewIfNeeded();

    const tabs = dir.getByRole('tablist', { name: 'Product categories' }).getByRole('tab');
    assert.equal(await tabs.count(), 5);
    assert.ok((await dir.locator('article.sample-card').count()) >= 15);
    await page.screenshot({ path: resolve(evidence, 'swipeiq-directory-desktop.png') });

    // Switch to Debit Cards and verify separate category hygiene
    await tabs.filter({ hasText: 'Debit Cards' }).click();
    assert.ok((await dir.locator('article.sample-card').count()) >= 3);
    assert.match(await dir.textContent(), /Account-linked cards spending directly from your bank balance/);

    // Switch to Forex & Prepaid
    await tabs.filter({ hasText: 'Forex & Prepaid' }).click();
    assert.match(await dir.textContent(), /Multicurrency Platinum ForexPlus/);

    // Switch to Charge Cards
    await tabs.filter({ hasText: 'Charge Cards' }).click();
    assert.match(await dir.textContent(), /American Express® Gold Card/);

    // Switch to Issuers Registry
    await tabs.filter({ hasText: /Issuers Registry/ }).click();
    assert.equal(await dir.locator('.issuer-card').count(), 22);

    // Return to Credit Cards and test search + official links
    await tabs.filter({ hasText: 'Credit Cards' }).click();
    await dir.getByRole('searchbox').fill('Infinia');
    assert.equal(await dir.locator('article.sample-card').count(), 1);
    const applyLinks = await dir.locator('article.sample-card a[target="_blank"]').evaluateAll((links) =>
      links.map((link) => ({ href: link.href, rel: link.rel, aria: link.getAttribute('aria-label') })),
    );
    assert.ok(applyLinks.length >= 2);
    assert(applyLinks.every((link) => link.href.startsWith('https://') && link.rel.includes('noopener')));
  });
});

test('Financial calculators, Smart Finder, Discovery Hub and Education work end-to-end', async () => {
  await openPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, async (page) => {
    await page.goto(origin);

    // 1. 9 Calculators
    const calc = page.locator('#calculators');
    await calc.scrollIntoViewIfNeeded();
    const calcTabs = calc.getByRole('tablist', { name: 'Financial calculators' }).getByRole('tab');
    assert.equal(await calcTabs.count(), 9);
    await page.screenshot({ path: resolve(evidence, 'swipeiq-calculators-desktop.png') });

    await calcTabs.filter({ hasText: 'Repayment & MAD Trap' }).click();
    assert.match(await calc.textContent(), /18% GST/i);
    await calcTabs.filter({ hasText: '6. Forex & DCC Cost' }).click();
    assert.match(await calc.textContent(), /Dynamic Currency Conversion|DCC/i);
    await calcTabs.filter({ hasText: 'Multi-Card Optimizer' }).click();
    assert.match(await calc.textContent(), /Portfolio Net Value|Incremental gain/i);

    // 2. Smart Card Finder
    const finder = page.locator('#finder');
    await finder.scrollIntoViewIfNeeded();
    assert.equal(await finder.locator('fieldset').count(), 5);
    await finder.getByRole('radio', { name: 'Online shopping (Amazon, Flipkart, Myntra)' }).check();
    await finder.getByRole('radio', { name: '1–3 trips/year' }).check();
    await finder.getByRole('radio', { name: '₹0 only (Lifetime Free)' }).check();
    await finder.getByRole('radio', { name: 'Sometimes carry a balance / pay Minimum Due' }).check();
    assert(await finder.locator('.finder-interest-warning[role="alert"]').isVisible());
    assert.ok((await finder.locator('a[href^="#card-"]').count()) >= 1);

    // 3. Discovery Hub tabs & grounded Assistant
    const hub = page.locator('#discovery-hub');
    await hub.scrollIntoViewIfNeeded();
    const hubTabs = hub.getByRole('tablist', { name: 'SwipeIQ interactive intelligence tools' }).getByRole('tab');
    assert.equal(await hubTabs.count(), 6);
    await hubTabs.filter({ hasText: 'What Changed' }).click();
    assert.match(await hub.textContent(), /SBI Card|2026/);
    await hubTabs.filter({ hasText: 'SwipeIQ Assistant' }).click();
    await hub.locator('input[type="text"], input[type="search"]').first().fill('What changed in SBI Cashback?');
    assert.match(await hub.textContent(), /SBI/);
    await page.screenshot({ path: resolve(evidence, 'swipeiq-hub-desktop.png') });

    // 4. Education (21 guides), Quiz (5), FAQ (8), Local Hashes, Prerender
    assert.equal(await page.locator('#education details.edu-card').count(), 21);
    assert.equal(await page.locator('#knowledge-quiz fieldset.quiz-card').count(), 5);
    assert.equal(await page.locator('#faq details').count(), 8);

    const faqFirst = page.locator('#faq summary').first();
    await faqFirst.focus();
    await page.keyboard.press('Enter');
    assert(await faqFirst.locator('..').evaluate((d) => d.open));

    const brokenHashes = await page.locator('a[href^="#"]').evaluateAll((links) =>
      links.map((link) => link.hash).filter((hash) => hash && !document.getElementById(hash.slice(1))),
    );
    assert.deepEqual(brokenHashes, []);
    await page.locator('#compare-arena').scrollIntoViewIfNeeded();
    await page.screenshot({ path: resolve(evidence, 'swipeiq-arena-desktop.png') });
  });

  await openPage({ javaScriptEnabled: false }, async (page) => {
    await page.goto(origin);
    assert.equal(
      await page.locator('h1').innerText().then((value) => value.replace(/\s+/g, ' ').trim()),
      'Every swipe. A smarter choice.',
    );
    assert.equal(await page.locator('.comparison-table tbody tr').count(), 6);
    assert.ok((await page.locator('#directory article.sample-card').count()) >= 15);
  });
});

test('Automated WCAG 2.0/2.1/2.2 A and AA checks on desktop, mobile and open mobile menu', async () => {
  const axeOptions = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } };
  const scans = [];
  for (const width of [1440, 390]) {
    await openPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' }, async (page) => {
      await page.goto(origin, { waitUntil: 'load' });
      const scan = async (state) => {
        const result = await page.evaluate(async ({ source, options }) => {
          const axe = new Function(source + '\nreturn axe;')();
          return axe.run(document, options);
        }, { source: axe.source, options: axeOptions });
        scans.push({ width, state, violations: result.violations.map((item) => item.id), review: result.incomplete.map((item) => item.id) });
        assert.deepEqual(
          result.violations.map((item) => ({ id: item.id, elements: item.nodes.map((node) => node.target) })),
          [],
          `Axe WCAG violations at ${width}px (${state})`,
        );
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
      await page.waitForTimeout(1000);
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
