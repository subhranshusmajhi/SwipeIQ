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

if (siteUrl) {
  const canonical = new URL(siteUrl);
  if (canonical.protocol !== 'https:' || canonical.username || canonical.password || canonical.search || canonical.hash) {
    throw new Error('VITE_SITE_URL must be an HTTPS URL without credentials, query or hash.');
  }
  if (!canonical.pathname.endsWith('/')) canonical.pathname += '/';

  const escapeAttribute = (value) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const address = escapeAttribute(canonical.href);
  const image = escapeAttribute(new URL('images/hero-1440.webp', canonical).href);
  metadata = [
    `<link rel="canonical" href="${address}" />`,
    `<meta property="og:url" content="${address}" />`,
    `<meta property="og:image" content="${image}" />`,
    '<meta property="og:image:alt" content="Three blank graphite cards fanned on dark stone" />',
  ].join('\n    ');
}

await writeFile(
  htmlPath,
  template.replace('<!--app-html-->', () => render()).replace('<!--site-metadata-->', () => metadata),
);
console.log('Prerendered the comparison, guidance and FAQ into dist/index.html.');
