import { chromium } from '/workspace/.tools/pw/node_modules/playwright-core/index.mjs';
import path from 'node:path';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto('file://' + path.resolve('/workspace/work/toolsnap/scripts/og.html'), { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 500));
await page.screenshot({ path: '/workspace/work/toolsnap/assets/og.jpg', type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
console.log('og.jpg saved');
