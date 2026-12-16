// Records a whole trip on a phone-sized screen with the CPU slowed 4x: Moon -> Mars, look
// around, hop to Enceladus, Back to space. One video per renderer/length pair.
// node e2e/measure/record-flight.mjs <base> <outdir> [pairs, e.g. canvas:4.5,svg:4.5]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [base, out, pairs = 'canvas:4.5'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' });
for (const pair of pairs.split(',')) {
  const [fr, fl] = pair.split(':');
  const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    recordVideo: { dir: out, size: { width: 390, height: 844 } },
  });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await p.goto(`${base}/?fr=${fr}&fl=${fl}`);
  await p.locator(".planet-btn[data-planet='mars'] .planet-hit").waitFor();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.waitForTimeout(1500);
  await p.tap(".planet-btn[data-planet='mars'] .planet-hit", { force: true });
  await p.waitForSelector('.landing__card', { timeout: 30000 });
  await p.waitForTimeout(2200);
  await p.locator('.landing').evaluate((el) => el.scrollBy({ top: 420, behavior: 'smooth' }));
  await p.waitForTimeout(1500);
  await p.locator('.landing').evaluate((el) => el.scrollTo({ top: 0, behavior: 'smooth' }));
  await p.waitForTimeout(900);
  await p.locator('.landing__hops a', { hasText: 'Projects' }).tap();
  await p.waitForSelector('.flight');
  await p.waitForSelector('.flight', { state: 'detached', timeout: 30000 });
  await p.waitForTimeout(2200);
  await p.tap('.landing__back');
  await p.waitForSelector('.landing', { state: 'detached' });
  await p.waitForTimeout(2000);
  const v = p.video();
  await ctx.close();
  fs.renameSync(await v.path(), `${out}/flight-${fr}-${fl}s-4x-slower-phone.webm`);
}
await b.close();
