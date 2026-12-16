// Records boarding and take-off on a phone-sized screen, for each way of boarding and each
// boarding length, from the Moon and from Mars. Prints where in each video the click fell, for
// filmstrip.mjs.
// node e2e/measure/record-board.mjs <base> <outdir> [variants, e.g. dolly:1,iris:1,cut:1] [extra query]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [base, out, vs = 'dolly:1,iris:1,cut:1', q = ''] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' });
const clicks = {};
for (const v of vs.split(','))
  for (const from of ['moon', 'mars']) {
    const [mode, bd] = v.split(':');
    const ctx = await b.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      recordVideo: { dir: out, size: { width: 390, height: 844 } },
    });
    const t0 = Date.now();
    const p = await ctx.newPage();
    await p.goto(`${base}/?board=${mode}&bd=${bd}${q}${from === 'mars' ? '#mars' : ''}`);
    if (from === 'mars') await p.locator('.landing__ship').waitFor();
    else await p.locator(".planet-btn[data-planet='saturn'] .planet-hit").waitFor();
    await p.waitForTimeout(1500);
    const at = (Date.now() - t0) / 1000;
    if (from === 'mars') await p.locator('.landing__hops a', { hasText: 'Projects' }).tap();
    else await p.tap(".planet-btn[data-planet='saturn'] .planet-hit", { force: true });
    await p.waitForSelector('.landing__card', { timeout: 30000 });
    await p.waitForTimeout(1200);
    const vid = p.video();
    await ctx.close();
    const name = `board-${mode}-${bd}s-from-${from}.webm`;
    fs.renameSync(await vid.path(), `${out}/${name}`);
    clicks[name] = +at.toFixed(2);
  }
await b.close();
console.log(JSON.stringify(clicks));
