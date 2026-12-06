import { readFile, writeFile } from 'node:fs/promises';
import { loadEnv } from 'vite';
import { render } from '../work/prerender/entry-server.js';

const htmlPath = new URL('../dist/index.html', import.meta.url);
const template = await readFile(htmlPath, 'utf8');

if (!template.includes('<!--app-html-->')) {
  throw new Error('The build template is missing the application marker.');
}

const { VITE_SITE_URL: siteUrl } = loadEnv('production', process.cwd(), 'VITE_');
let metadata = '';

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'SwipeIQ',
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'Any',
  inLanguage: 'en-IN',
  description: 'Independent Indian payment card comparison and INR financial calculator platform across RuPay, Visa, Mastercard, and American Express.',
};
const ldScript = `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;

if (siteUrl) {
  const canonical = new URL(siteUrl);
  if (canonical.protocol !== 'https:' || canonical.username || canonical.password || canonical.search || canonical.hash) {
    throw new Error('VITE_SITE_URL must be an HTTPS URL without credentials, query or hash.');
  }
  if (!canonical.pathname.endsWith('/')) canonical.pathname += '/';

  const escapeAttribute = (value) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const address = escapeAttribute(canonical.href);
  const image = escapeAttribute(new URL('images/swipeiq-og.png', canonical).href);
  metadata = [
    `<link rel="canonical" href="${address}" />`,
    `<meta property="og:url" content="${address}" />`,
    `<meta property="og:image" content="${image}" />`,
    '<meta property="og:image:alt" content="SwipeIQ: Every swipe. Smarter. Indian Payment Card Intelligence" />',
    ldScript,
  ].join('\n    ');
} else {
  metadata = ldScript;
}

await writeFile(
  htmlPath,
  template.replace('<!--app-html-->', () => render()).replace('<!--site-metadata-->', () => metadata),
);
console.log('Prerendered SwipeIQ directory, comparison arena, calculators and education into dist/index.html.');
