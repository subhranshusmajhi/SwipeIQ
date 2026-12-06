import { chromium } from 'playwright'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const options = { headless: true }
if (process.env.SWIPEIQ_CHROME_CHANNEL) {
  options.channel = process.env.SWIPEIQ_CHROME_CHANNEL
} else if (!existsSync(chromium.executablePath())) {
  options.channel = 'chrome'
}

const browser = await chromium.launch(options)
try {
  const page = await browser.newPage()
  const pairs = [
    ['public/brand/swipeiq-symbol.svg', 'public/brand/swipeiq-symbol.png', 256, 256],
    ['public/brand/swipeiq-wordmark.svg', 'public/brand/swipeiq-wordmark.png', 520, 128],
    ['public/brand/swipeiq-wordmark-mono.svg', 'public/brand/swipeiq-wordmark-mono.png', 520, 128],
    ['public/brand/swipeiq-wordmark-on-light.svg', 'public/brand/swipeiq-wordmark-on-light.png', 520, 128],
  ]

  for (const [src, dst, width, height] of pairs) {
    const svg = readFileSync(resolve(src), 'utf8')
    await page.setViewportSize({ width, height })
    await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${svg}</body></html>`)
    await page.screenshot({ path: resolve(dst), omitBackground: true })
  }

  await page.setViewportSize({ width: 1200, height: 630 })
  await page.setContent(`<!doctype html><html><body style="margin:0;width:1200px;height:630px;background:radial-gradient(circle at 82% 18%, rgba(29,78,216,0.12) 0%, #faf8f5 58%, #f2ede4 100%);color:#111827;font-family:Georgia,serif;display:flex;flex-direction:column;justify-content:space-between;padding:64px;box-sizing:border-box;border:12px solid #0f172a;">
    <div style="display:flex;align-items:center;justify-content:space-between;">
      <div style="font-size:44px;font-weight:700;letter-spacing:-0.02em;color:#111827;">Swipe<span style="color:#047857">IQ</span></div>
      <div style="font-family:Arial,sans-serif;font-size:15px;letter-spacing:0.16em;color:#1d4ed8;font-weight:700;text-transform:uppercase;">Know the value of every swipe.</div>
    </div>
    <div>
      <div style="font-size:62px;line-height:1.08;max-width:860px;margin-bottom:20px;color:#111827;">Find your card. Know its real value.</div>
      <div style="font-family:Arial,sans-serif;font-size:22px;color:#475569;">Independent Indian Card Intelligence · 18% GST &amp; Caps · RuPay, Visa, Mastercard, Amex</div>
    </div>
  </body></html>`)
  await page.screenshot({ path: resolve('public/images/swipeiq-og.png') })
  console.log('Generated light-first SwipeIQ brand PNGs and OG artwork.')
} finally {
  await browser.close()
}
