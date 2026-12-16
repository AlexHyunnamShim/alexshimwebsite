// Where in the flight the slow frames fall: buckets of 10% of the flight, worst interval in each.
import { chromium } from '@playwright/test';
const [base, fr = 'svg'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' });
const ctx = await b.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
});
const p = await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
await p.goto(`${base}/?fr=${fr}&measure`);
await p.locator(".planet-btn[data-planet='saturn'] .planet-hit").waitFor();
await p.waitForTimeout(1200);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await p.tap(".planet-btn[data-planet='saturn'] .planet-hit", { force: true });
await p.waitForSelector('.landing', { timeout: 30000 });
const f = (await p.evaluate(() => window.__frames)).find((x) => x.label.startsWith('flight'));
let t = 0;
const total = f.intervals.reduce((a, b) => a + b, 0);
const buckets = Array.from({ length: 10 }, () => ({ n: 0, slow: 0, worst: 0 }));
for (const iv of f.intervals) {
  t += iv;
  const k = Math.max(0, Math.min(9, Math.floor((t / total) * 10)));
  buckets[k].n++;
  if (iv > 20) buckets[k].slow++;
  buckets[k].worst = Math.max(buckets[k].worst, Math.round(iv));
}
console.log(fr, buckets.map((x, i) => `${i * 10}%: ${x.slow}/${x.n} worst ${x.worst}`).join(' | '));
await b.close();
