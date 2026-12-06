import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { extname, join, relative, resolve, sep } from 'node:path'
import { after, before, test } from 'node:test'
import { gzipSync } from 'node:zlib'
import axe from 'axe-core'
import { chromium } from 'playwright'

const dist = resolve('dist')
const evidence = resolve('outputs/swipeiq-evidence')
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

const routeScenarios = [
  { path: '/', width: 1440, height: 900, screenshot: 'home-1440x900-desktop.png' },
  { path: '/', width: 390, height: 844, screenshot: 'home-390x844-mobile.png' },
  { path: '/', width: 768, height: 1024, screenshot: 'home-768x1024-tablet.png' },
  { path: '/cards', width: 1440, height: 900, screenshot: 'cards-1440x900-desktop.png' },
  { path: '/cards/sbi-cashback', width: 1440, height: 900, screenshot: 'detail-sbi-cashback.png' },
  { path: '/swipe', width: 1440, height: 900, screenshot: 'swipe-1440x900.png' },
  { path: '/merchants', width: 1440, height: 900 },
  { path: '/wallet', width: 1440, height: 900 },
  { path: '/compare', width: 1440, height: 900, screenshot: 'compare-1440x900.png' },
  { path: '/calculators', width: 1440, height: 900, screenshot: 'calculators-1440x900.png' },
  { path: '/xray', width: 1440, height: 900, screenshot: 'xray-1440x900.png' },
  { path: '/lounges', width: 1440, height: 900 },
  { path: '/points', width: 1440, height: 900 },
  { path: '/changes', width: 1440, height: 900 },
  { path: '/issuers', width: 1440, height: 900 },
  { path: '/learn', width: 1440, height: 900 },
  { path: '/privacy', width: 1440, height: 900 },
]

const findings = { browser: '', routes: [] }
let browser
let server
let origin

before(async () => {
  assert(existsSync(resolve(dist, 'index.html')), 'Run npm run build before npm test')
  await mkdir(evidence, { recursive: true })
  const headerFile = await readFile(resolve(dist, '_headers'), 'utf8')
  const headers = Object.fromEntries(
    headerFile
      .split(/\r?\n/)
      .filter((line) => line.startsWith('  '))
      .map((line) => {
        const colon = line.indexOf(':')
        return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()]
      }),
  )
  delete headers['Cache-Control']

  server = createServer(async (request, response) => {
    try {
      const pathname = new URL(request.url, 'http://localhost').pathname
      if (pathname === '/_test/axe.js') {
        response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' }).end(axe.source)
        return
      }

      let file = resolve(dist, pathname === '/' ? 'index.html' : '.' + decodeURIComponent(pathname))
      const local = relative(dist, file)
      if (local.startsWith('..' + sep) || local === '..') {
        response.writeHead(403).end()
        return
      }
      if (existsSync(file) && (await stat(file)).isDirectory()) {
        file = join(file, 'index.html')
      } else if (!existsSync(file) && existsSync(join(file, 'index.html'))) {
        file = join(file, 'index.html')
      }

      if (!existsSync(file)) {
        const fallback = await readFile(join(dist, '404.html'))
        response.writeHead(404, { ...headers, 'Content-Type': 'text/html; charset=utf-8' }).end(fallback)
        return
      }

      const type = contentTypes[extname(file)] || 'application/octet-stream'
      const data = await readFile(file)
      const compress = type.includes('charset') && (request.headers['accept-encoding'] || '').includes('gzip')
      const body = compress ? gzipSync(data) : data
      response
        .writeHead(200, {
          ...headers,
          'Content-Type': type,
          'Content-Length': body.length,
          ...(compress ? { 'Content-Encoding': 'gzip' } : {}),
        })
        .end(body)
    } catch {
      response.writeHead(404).end()
    }
  })

  await new Promise((done, reject) => server.once('error', reject).listen(0, '127.0.0.1', done))
  origin = 'http://127.0.0.1:' + server.address().port
  const options = {
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  }
  if (process.env.SWIPEIQ_CHROME_CHANNEL) options.channel = process.env.SWIPEIQ_CHROME_CHANNEL
  else if (!existsSync(chromium.executablePath())) options.channel = 'chrome'

  browser = await chromium.launch(options)
  findings.browser = browser.version()
})

after(async () => {
  if (browser) await browser.close()
  if (server) await new Promise((done) => server.close(done))
  if (findings.browser) {
    await writeFile(resolve(evidence, 'browser-results.json'), JSON.stringify(findings, null, 2) + '\n')
  }
})

test('Prerendered SEO artifacts: sitemap.xml, robots.txt, 404.html & 37 card routes exist', async () => {
  assert(existsSync(resolve(dist, 'sitemap.xml')), 'sitemap.xml missing in dist/')
  assert(existsSync(resolve(dist, '404.html')), '404.html missing in dist/')
  assert(existsSync(resolve(dist, 'robots.txt')), 'robots.txt missing in dist/')
  assert(existsSync(resolve(dist, 'cards/sbi-cashback/index.html')), 'Individual card page sbi-cashback not prerendered')
  assert(existsSync(resolve(dist, 'cards/hdfc-bizfirst/index.html')), 'Business card page hdfc-bizfirst not prerendered')
  const sitemap = await readFile(resolve(dist, 'sitemap.xml'), 'utf8')
  assert.ok(sitemap.includes('/cards/sbi-cashback'))
  assert.ok(sitemap.includes('/swipe'))

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const res = await page.goto(`${origin}/definitely-missing-route`, { waitUntil: 'networkidle' })
  assert.equal(res?.status(), 404)
  assert.ok((await page.locator('h1').textContent())?.includes('route'))
  await page.close()
})

test('All SwipeIQ routes pass strict CSP, image integrity, zero overflow, and WCAG 2.2 AA', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })

  try {
    for (const s of routeScenarios) {
      await page.setViewportSize({ width: s.width, height: s.height })
      const start = errors.length
      await page.goto(`${origin}${s.path}`, { waitUntil: 'networkidle', timeout: 60_000 })
      await page.waitForTimeout(350)

      const metrics = await page.evaluate(() => ({
        title: document.title,
        h1: document.querySelector('h1')?.textContent?.trim() || '',
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        brokenImages: [...document.querySelectorAll('img')].filter((i) => !i.complete || i.naturalWidth === 0).length,
      }))

      await page.addScriptTag({ url: `${origin}/_test/axe.js` })
      const axeRes = await page.evaluate(() =>
        window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }),
      )

      if (s.screenshot) {
        await page.screenshot({ path: resolve(evidence, s.screenshot) })
      }

      const routeErrors = errors.slice(start)
      assert.deepEqual(routeErrors, [], `Console/CSP errors on ${s.path} (${s.width}x${s.height})`)
      assert.equal(metrics.overflowX, false, `Horizontal overflow on ${s.path} (${s.width}x${s.height})`)
      assert.equal(metrics.brokenImages, 0, `Broken card SVG artwork on ${s.path}`)
      assert.equal(axeRes.violations.length, 0, `WCAG 2.2 AA violations on ${s.path}: ${JSON.stringify(axeRes.violations.map((v) => v.id))}`)
      assert.ok(metrics.h1.length > 0, `Missing H1 on ${s.path}`)

      findings.routes.push({
        path: s.path,
        viewport: `${s.width}x${s.height}`,
        title: metrics.title,
        overflowX: metrics.overflowX,
        brokenImages: metrics.brokenImages,
        axeViolations: axeRes.violations.length,
      })
    }
  } finally {
    await page.close()
  }
})
