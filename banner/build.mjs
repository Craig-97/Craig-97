// Renders banner.html to assets/banner-light.png and assets/banner-dark.png.
//   node banner/build.mjs [path/to/cv.html]
// The fonts come from the CV, which embeds them, so they aren't committed here.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const cvPath = process.argv[2] || 'D:/Media/Documents/Work/cv.html';
// playwright-core is borrowed from react-textfit, which already has it installed.
const require = createRequire(path.resolve(here, '../../React/react-textfit/package.json'));
const { chromium } = require('playwright-core');

const fonts = fs.readFileSync(cvPath, 'utf8').match(/@font-face \{[^}]*\}/g);
if (!fonts?.length) throw new Error(`No @font-face rules found in ${cvPath}`);
const html = fs.readFileSync(path.join(here, 'banner.html'), 'utf8').replace('/*FONTS*/', fonts.join('\n'));
const built = path.join(here, 'banner.built.html');
fs.writeFileSync(built, html);

const out = path.resolve(here, '../assets');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1000, height: 400 }, deviceScaleFactor: 2 });
for (const theme of ['light', 'dark']) {
  await page.goto(`${pathToFileURL(built).href}?theme=${theme}`);
  await page.waitForSelector('html[data-decor-ready]');
  const file = path.join(out, `banner-${theme}.png`);
  await page.locator('.banner').screenshot({ path: file, omitBackground: true });
  console.log('wrote', file);
}
await browser.close();
fs.rmSync(built);
