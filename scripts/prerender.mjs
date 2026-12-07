import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const dist = resolve('dist')
const template = readFileSync(resolve(dist, 'index.html'), 'utf8')
const { render } = await import(pathToFileURL(resolve('work/prerender/entry-server.js')).href)

const cardIds = [...readFileSync(resolve('src/data/cards.ts'), 'utf8').matchAll(/^ {4}id: '([^']+)'/gm)].map((m) => m[1])

const staticRoutes = [
  '/',
  '/cards',
  '/compare',
  '/swipe',
  '/merchants',
  '/wallet',
  '/calculators',
  '/xray',
  '/changes',
  '/lounges',
  '/points',
  '/issuers',
  '/learn',
  '/privacy',
  '/terms',
  '/disclaimer',
  '/methodology',
  '/editorial-policy',
  '/data-correction',
  '/contact',
  ...cardIds.map((id) => `/cards/${id}`),
]

const rawSiteUrl = (
  process.env.VITE_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : '')
)
  .trim()
  .replace(/\/+$/, '')

function escapeXml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function buildHeadTags(meta) {
  const tags = []
  if (rawSiteUrl) {
    const canonical = `${rawSiteUrl}${meta.path === '/' ? '/' : meta.path}`
    tags.push(`<link rel="canonical" href="${escapeXml(canonical)}" />`)
    tags.push(`<meta property="og:url" content="${escapeXml(canonical)}" />`)
    tags.push(`<meta property="og:image" content="${escapeXml(`${rawSiteUrl}/images/swipeiq-og.png`)}" />`)
  }
  tags.push(`<meta property="og:type" content="website" />`)
  tags.push(`<meta property="og:title" content="${escapeXml(meta.title)}" />`)
  tags.push(`<meta property="og:description" content="${escapeXml(meta.description)}" />`)
  tags.push(`<meta name="twitter:card" content="summary_large_image" />`)
  tags.push(`<meta name="twitter:title" content="${escapeXml(meta.title)}" />`)
  tags.push(`<meta name="twitter:description" content="${escapeXml(meta.description)}" />`)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': meta.path.startsWith('/cards/') ? 'FinancialProduct' : 'WebPage',
    name: meta.title,
    description: meta.description,
    inLanguage: 'en-IN',
  }
  tags.push(`<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`)
  return tags.join('\n    ')
}

function renderHtml(path, statusOverride) {
  const { html, meta } = render(path)
  const titleText = statusOverride ? '404 — Page Not Found | SwipeIQ' : meta.title
  const descText = statusOverride ? 'The requested SwipeIQ card or route was not found.' : meta.description
  let out = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeXml(titleText)}</title>`)
    .replace(
      /<meta name="description" content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeXml(descText)}" />`,
    )
    .replace('<!--site-metadata-->', statusOverride ? '' : buildHeadTags(meta))
    .replace('<!--app-html-->', html)
  return out
}

for (const routePath of staticRoutes) {
  const outPath = routePath === '/' ? resolve(dist, 'index.html') : resolve(dist, routePath.slice(1), 'index.html')
  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, renderHtml(routePath, false), 'utf8')
}

writeFileSync(resolve(dist, '404.html'), renderHtml('/404-not-found', true), 'utf8')

if (rawSiteUrl) {
  const sitemapEntries = staticRoutes
    .map((p) => `  <url><loc>${escapeXml(`${rawSiteUrl}${p === '/' ? '/' : p}`)}</loc><lastmod>2026-12-06</lastmod></url>`)
    .join('\n')
  writeFileSync(
    resolve(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries}\n</urlset>\n`,
    'utf8',
  )
} else {
  const relEntries = staticRoutes
    .map((p) => `  <url><loc>https://swipeiq.in${p === '/' ? '/' : p}</loc><lastmod>2026-12-06</lastmod></url>`)
    .join('\n')
  writeFileSync(
    resolve(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Set VITE_SITE_URL at build time for custom domain -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${relEntries}\n</urlset>\n`,
    'utf8',
  )
}

console.log(`Prerendered ${staticRoutes.length} routes, 404.html, and sitemap.xml.`)
