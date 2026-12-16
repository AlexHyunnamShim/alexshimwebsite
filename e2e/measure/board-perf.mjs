// Frame timings of a whole trip (boarding, then the flight) on a phone-sized screen with the
// CPU slowed 4x, for each way of boarding, from the Moon and from a landing.
// node e2e/measure/board-perf.mjs <base> [runs] [variants, e.g. dolly,iris,cut,dolly-nocockpit]
import { chromium } from '@playwright/test';
const [base, runs = '3', vs = 'dolly,iris,cut'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge', args: ['--enable-gpu-rasterization'] });
const results = [];
const stats = (iv) => {
  const s = iv.slice().sort((a, b) => a - b);
  return {
    frames: s.length,
    over20: +((100 * s.filter((x) => x > 20).length) / Math.max(1, s.length)).toFixed(1),
    p95: +(s[Math.floor(s.length * 0.95)] ?? 0).toFixed(1),
    worst: +(s[s.length - 1] ?? 0).toFixed(1),
  };
};
for (let run = 0; run < +runs; run++)
  for (const v of vs.split(','))
    for (const from of ['moon', 'mars']) {
      const [mode, extra] = v.split('-');
      const ctx = await b.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      });
      const p = await ctx.newPage();
      const cdp = await ctx.newCDPSession(p);
      await p.goto(`${base}/?board=${mode}${extra?.startsWith('dz') ? '&dz=' + extra.slice(2) : ''}&measure${from === 'mars' ? '#mars' : ''}`);
      if (extra === 'nocockpit')
        await p.addStyleTag({ content: '.flight__cockpit{display:none!important}' });
      if (from === 'mars') await p.locator('.landing__ship').waitFor();
      else await p.locator(".planet-btn[data-planet='saturn'] .planet-hit").waitFor();
      await p.waitForTimeout(1200);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const t0 = Date.now();
      if (from === 'mars') await p.locator('.landing__hops a', { hasText: 'Projects' }).tap();
      else await p.tap(".planet-btn[data-planet='saturn'] .planet-hit", { force: true });
      await p.waitForFunction(() => window.__frames?.length, null, { timeout: 30000 });
      const clickToLand = Date.now() - t0;
      const [f] = await p.evaluate(() => window.__frames);
      const iv = f.intervals.slice(1);
      // the first second of the recording is boarding
      let t = 0;
      const k = iv.findIndex((x) => (t += x) > 1000);
      results.push({
        variant: v,
        from,
        clickToLand,
        boarding: stats(iv.slice(0, k)),
        flight: stats(iv.slice(k)),
      });
      await ctx.close();
    }
await b.close();
console.log(JSON.stringify(results));
