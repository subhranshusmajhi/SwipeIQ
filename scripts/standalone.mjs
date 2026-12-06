import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { render } from '../work/prerender/entry-server.js';

const dist = resolve('work/standalone-dist');
let page = await readFile(resolve(dist, 'index.html'), 'utf8');

async function dataUri(path, mime) {
  const bytes = await readFile(path);
  return `data:${mime};base64,${bytes.toString('base64')}`;
}

const bundledScript = /<script type="module"[^>]*src="\.\/assets\/([^"]+)"[^>]*><\/script>/;
const bundledStyles = /<link rel="stylesheet"[^>]*href="\.\/assets\/([^"]+)"[^>]*>/;
const scriptMatch = page.match(bundledScript);
const styleMatch = page.match(bundledStyles);
if (!scriptMatch || !styleMatch || !page.includes('<!--app-html-->')) {
  throw new Error('Expected one standalone script, one stylesheet, and the prerender marker.');
}

const js = await readFile(resolve(dist, 'assets', basename(scriptMatch[1])), 'utf8');
let css = await readFile(resolve(dist, 'assets', basename(styleMatch[1])), 'utf8');
const licenses = [];
for (const name of ['fraunces', 'inter']) {
  const font = `${name}-latin.woff2`;
  const data = await dataUri(resolve(dist, 'fonts', font), 'font/woff2');
  css = css.replaceAll(`../fonts/${font}`, data);
  licenses.push((await readFile(resolve(dist, 'fonts', `${name}-OFL.txt`), 'utf8')).replaceAll('--', '–'));
}

const favicon = await dataUri(resolve(dist, 'favicon.svg'), 'image/svg+xml');
page = page
  .replace(/<link rel="preload"[^>]*>/g, '')
  .replace('./favicon.svg', favicon)
  .replace(bundledStyles, () => `<style>${css}</style>`)
  .replace(bundledScript, () => `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`)
  .replace('<!--app-html-->', () => render())
  .replace('<!--site-metadata-->', '')
  .replace('</body>', () => `<!-- Included font notices\n${licenses.join('\n')}\n-->\n</body>`);
await mkdir(resolve('outputs'), { recursive: true });
await writeFile(resolve('outputs/Triptych-3D.html'), page);
console.log('Wrote outputs/Triptych-3D.html');
