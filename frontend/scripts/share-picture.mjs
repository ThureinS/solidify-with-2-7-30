// Draws public/share.png, the picture of a shared link, from the real first
// page. First: npm run build && npm run preview. Then: node scripts/share-picture.mjs
import process from 'node:process';
import { chromium } from '@playwright/test';

const site = process.argv[2] || 'http://localhost:4173';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await page.goto(site, { waitUntil: 'networkidle' });
// Only what can be read in a small picture: the name, one question, the pockets.
await page.addStyleTag({
  content: `
    .solidify { height: 630px; overflow: hidden; }
    .solidify :is(.tabs, .top-account, .message, .card-form) { display: none; }
    .solidify .top-bar { display: block; padding: 30px 60px 0; }
    .solidify .logo { font-size: 44px; }
    .solidify .logo svg { width: 54px; height: 54px; }
    .solidify .today-heading { min-height: 0; margin: 26px 0 0; padding: 0; }
    .solidify .today-title { font-size: 54px; }
    .solidify .deck { width: 880px; margin: 34px 0 30px; }
    .solidify .card { min-height: 0; padding: 30px 38px; font-size: 22px; }
    .solidify .card h2 { font-size: 38px; }
    .solidify .pockets { width: 1080px; margin: 0; grid-template-columns: repeat(4, 1fr); }
    .solidify .pocket { padding: 18px 20px 40px; font-size: 28px; }
    .solidify .pocket small { font-size: 20px; }
    .solidify .wide-only { display: none; }`,
});
await page.screenshot({ path: new URL('../public/share.png', import.meta.url).pathname });
await browser.close();
