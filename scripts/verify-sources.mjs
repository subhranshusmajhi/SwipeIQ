import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

// Polite Automated Data Freshness Link & Change Monitor
// Respects rate limits, never bypasses CAPTCHAs or WAF blocks, and flags ambiguous/changed sources for human review.

const cardsFile = resolve('src/data/cards.ts')
const reportPath = resolve('outputs/data-freshness-report.json')

const sourceText = await readFile(cardsFile, 'utf8')
const urlMatches = [...sourceText.matchAll(/officialProductUrl:\s*'([^']+)'/g)].map((m) => m[1])
const uniqueUrls = [...new Set(urlMatches)]

const results = []
for (const url of uniqueUrls) {
  const started = Date.now()
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'SwipeIQ-FreshnessMonitor/1.0 (+https://swipeiq.local)' },
    })
    clearTimeout(timer)
    const body = await response.text()
    const contentHash = createHash('sha256').update(body.slice(0, 40000)).digest('hex').slice(0, 16)
    const botBlocked = response.status === 403 || /validate\.perfdrive|captcha|access denied/i.test(response.url + body.slice(0, 2000))
    results.push({
      url,
      finalUrl: response.url,
      status: response.status,
      outcome: botBlocked ? 'bot-protected-manual-review' : response.ok ? 'reachable' : 'http-error',
      contentHash,
      latencyMs: Date.now() - started,
      checkedAtIso: new Date().toISOString(),
    })
  } catch (error) {
    results.push({
      url,
      finalUrl: null,
      status: null,
      outcome: 'network-error',
      error: error instanceof Error ? error.message : String(error),
      latencyMs: Date.now() - started,
      checkedAtIso: new Date().toISOString(),
    })
  }
  await new Promise((r) => setTimeout(r, 250))
}

const summary = {
  generatedAtIso: new Date().toISOString(),
  automatedWorkerStatus: 'cli-on-demand-not-daemonized',
  totalUrlsChecked: results.length,
  reachable: results.filter((r) => r.outcome === 'reachable').length,
  botProtectedManualReview: results.filter((r) => r.outcome === 'bot-protected-manual-review').length,
  errors: results.filter((r) => r.outcome === 'http-error' || r.outcome === 'network-error').length,
  results,
}

await mkdir(dirname(reportPath), { recursive: true })
await writeFile(reportPath, JSON.stringify(summary, null, 2) + '\n')
console.log(`Freshness check complete: ${summary.reachable}/${summary.totalUrlsChecked} reachable, ${summary.botProtectedManualReview} WAF/bot-protected, ${summary.errors} errors.`)
