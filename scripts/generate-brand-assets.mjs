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
  await page.setContent(`<!doctype html><html><body style="margin:0;width:1200px;height:630px;background:radial-gradient(circle at 18% 22%, #114346 0%, #0b0e14 55%, #19213c 100%);color:#f8fafc;font-family:Georgia,serif;display:flex;flex-direction:column;justify-content:space-between;padding:64px;box-sizing:border-box;">
    <div style="display:flex;align-items:center;justify-content:space-between;">
      <div style="font-size:44px;font-weight:700;letter-spacing:-0.02em;">Swipe<span style="color:#5eead4">IQ</span></div>
      <div style="font-family:Arial,sans-serif;font-size:15px;letter-spacing:0.18em;color:#8fb8ff;text-transform:uppercase;">Every swipe. Smarter.</div>
    </div>
    <div>
      <div style="font-size:62px;line-height:1.1;max-width:860px;margin-bottom:20px;">India&#8217;s payment cards, verified and compared clearly.</div>
      <div style="font-family:Arial,sans-serif;font-size:22px;color:#94a3b8;">RuPay &#183; Visa &#183; Mastercard &#183; American Express &#183; INR Calculators &#183; MITC Verified</div>
    </div>
  </body></html>`)
  await page.screenshot({ path: resolve('public/images/swipeiq-og.png') })
  console.log('Generated SwipeIQ brand PNGs and OG artwork.')
} finally {
  await browser.close()
}
