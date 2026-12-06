import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { extname, join, relative, resolve, sep } from 'node:path'
import { after, before, test } from 'node:test'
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
}

const findings = { browser: '', hero3d: {}, detail3d: {}, xray3d: {}, fallback: {} }
let browser
let server
let origin

before(async () => {
  assert(existsSync(resolve(dist, 'index.html')), 'Run npm run build before the studio tests')
  await mkdir(evidence, { recursive: true })
  const hostingRules = await readFile(resolve(dist, '_headers'), 'utf8')
  const policy = hostingRules.match(/^\s+Content-Security-Policy: (.+)$/m)?.[1].trim()
  assert(policy, 'Test against the production content security policy')

  server = createServer(async (request, response) => {
    try {
      const pathname = new URL(request.url, 'http://localhost').pathname
      let path = resolve(dist, pathname === '/' ? 'index.html' : '.' + decodeURIComponent(pathname))
      const localPath = relative(dist, path)
      if (localPath.startsWith('..' + sep) || localPath === '..') return response.writeHead(403).end()
      if (existsSync(path) && (await stat(path)).isDirectory()) path = join(path, 'index.html')
      else if (!existsSync(path) && existsSync(join(path, 'index.html'))) path = join(path, 'index.html')

      const content = await readFile(path)
      response
        .writeHead(200, {
          'Content-Type': contentTypes[extname(path)] || 'application/octet-stream',
          'Content-Length': content.length,
          'Content-Security-Policy': policy,
          'X-Content-Type-Options': 'nosniff',
        })
        .end(content)
    } catch {
      response.writeHead(404).end()
    }
  })

  await new Promise((done, reject) => server.once('error', reject).listen(0, '127.0.0.1', done))
  origin = 'http://127.0.0.1:' + server.address().port
  const channel = process.env.SWIPEIQ_CHROME_CHANNEL || (!existsSync(chromium.executablePath()) ? 'chrome' : undefined)
  browser = await chromium.launch({
    channel,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  findings.browser = browser.version()
})

after(async () => {
  if (browser) await browser.close()
  if (server) await new Promise((done) => server.close(done))
  if (findings.browser) {
    await writeFile(resolve(evidence, 'studio-results.json'), JSON.stringify(findings, null, 2) + '\n')
  }
})

test('Homepage Hero 3D pedestal renders WebGL2 canvas, supports network switching & flip without blocking', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })

  try {
    await page.goto(origin, { waitUntil: 'networkidle' })
    const frame = page.locator('.sq-hero-3d-frame')
    await frame.waitFor({ state: 'visible' })
    const canvasCount = await frame.locator('canvas').count()
    assert.ok(canvasCount >= 1, 'Hero 3D stage should mount WebGL2 canvas')

    await page.locator('.sq-hero-3d-frame label', { hasText: /Visa/i }).click()
    await page.waitForTimeout(250)
    await page.locator('.sq-hero-3d-frame button', { hasText: /Flip card/i }).click()
    await page.waitForTimeout(250)

    assert.deepEqual(errors, [])
    findings.hero3d = { canvasCount, errors: errors.length }
  } finally {
    await page.close()
  }
})

test('Card Detail page optional 3D toggle mounts and disposes cleanly', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })

  try {
    await page.goto(`${origin}/cards/sbi-cashback`, { waitUntil: 'networkidle' })
    assert.equal(await page.locator('canvas').count(), 0, '3D should remain off by default on card detail page')
    await page.getByRole('button', { name: /Inspect in 3D/i }).click()
    await page.waitForTimeout(600)
    assert.equal(await page.locator('canvas').count(), 1, 'Clicking Inspect in 3D should mount canvas')
    await page.getByRole('button', { name: /Hide 3D card inspector/i }).click()
    await page.waitForTimeout(200)
    assert.equal(await page.locator('canvas').count(), 0, 'Toggling off should unmount canvas cleanly')
    assert.deepEqual(errors, [])
    findings.detail3d = { mountedAndDisposedCleanly: true }
  } finally {
    await page.close()
  }
})

test('Card X-Ray 8-layer WebGL2 stage works AND supports plain-HTML / no-WebGL fallback cleanly', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })

  try {
    await page.goto(`${origin}/xray`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    assert.equal(await page.locator('.sq-hero-3d-stage canvas').count(), 1)
    assert.equal(await page.getByRole('tab').count(), 8)
    await page.getByRole('tab', { name: /6\. UPI Support/i }).click()
    await page.waitForTimeout(200)
    await page.getByRole('button', { name: /Plain-HTML Layer View/i }).click()
    await page.waitForTimeout(150)
    assert.equal(await page.locator('.sq-hero-3d-stage canvas').count(), 0)
    assert.deepEqual(errors, [])
    findings.xray3d = { layers: 8, htmlToggleWorks: true }
  } finally {
    await page.close()
  }

  // Fallback with WebGL disabled
  const fbPage = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await fbPage.addInitScript(() => {
    delete window.WebGL2RenderingContext
    const orig = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, opts) {
      return String(type).toLowerCase().includes('webgl') ? null : orig.call(this, type, opts)
    }
  })
  const fbErrors = []
  fbPage.on('pageerror', (e) => fbErrors.push(e.message))
  await fbPage.goto(`${origin}/xray`, { waitUntil: 'networkidle' })
  assert.equal(await fbPage.getByRole('tab').count(), 8)
  assert.deepEqual(fbErrors, [])
  await fbPage.close()
  findings.fallback = { usableWithoutWebGL: true }
})
