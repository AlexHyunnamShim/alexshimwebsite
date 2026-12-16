// Frame timings of the cockpit flight for each renderer and length, on a phone-sized screen
// with the CPU slowed 4x. node e2e/measure/flight-perf.mjs <base> [runs] [renderers] [lengths]
import { chromium } from '@playwright/test';
const [base, runs = '3', rs = 'canvas', ls = '4.5'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge', args: ['--enable-gpu-rasterization'] });
const results = [];
for (let run = 0; run < +runs; run++)
  for (const fr of rs.split(','))
    for (const fl of ls.split(',')) {
      const ctx = await b.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      });
      const p = await ctx.newPage();
      const cdp = await ctx.newCDPSession(p);
      await p.goto(`${base}/?fr=${fr}&fl=${fl}&measure`);
      await p.locator(".planet-btn[data-planet='saturn'] .planet-hit").waitFor();
      await p.waitForTimeout(1200);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const events = [];
      cdp.on('Tracing.dataCollected', (e) => events.push(...e.value));
      await cdp.send('Tracing.start', {
        categories: 'benchmark,cc,blink.user_timing,disabled-by-default-devtools.timeline.frame',
        transferMode: 'ReportEvents',
      });
      const t0 = Date.now();
      await p.tap(".planet-btn[data-planet='saturn'] .planet-hit", { force: true });
      await p.waitForSelector('.landing', { timeout: 30000 });
      const clickToLand = Date.now() - t0;
      await p.waitForTimeout(800);
      const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
      await cdp.send('Tracing.end');
      await done;
      const frames = await p.evaluate(() => window.__frames);
      const work = (await p.evaluate(() => window.__flightWork)).slice().sort((a, b) => a - b);
      const wq = (x) => +work[Math.min(work.length - 1, Math.floor(work.length * x))].toFixed(1);
      const marks = Object.fromEntries(
        events
          .filter((e) => e.cat?.includes('blink.user_timing') && e.name.includes(':'))
          .map((e) => [e.name, e.ts]),
      );
      const pr = events.filter(
        (e) => e.name === 'PipelineReporter' && e.ph === 'b' && e.args?.frame_reporter,
      );
      for (const f of frames) {
        const s = marks[`${f.label}:start`];
        const en = marks[`${f.label}:end`];
        const setup = marks[`${f.label}:setup`];
        const st = {};
        for (const e of pr.filter((e) => e.ts >= s && e.ts <= en)) {
          const k = e.args.frame_reporter.state;
          st[k] = (st[k] || 0) + 1;
        }
        const iv = f.intervals.slice(1).sort((a, b) => a - b);
        const q = (x) => iv[Math.min(iv.length - 1, Math.floor(iv.length * x))];
        const all = Object.values(st).reduce((a, b) => a + b, 0);
        results.push({
          fr,
          fl: +fl,
          clickToLand,
          setupMs: setup ? Math.round((s - setup) / 1000) : null,
          ms: Math.round((en - s) / 1000),
          rafFrames: iv.length,
          workP50: wq(0.5),
          workP95: wq(0.95),
          workMax: wq(1),
          missed: +((100 * iv.filter((x) => x > 20).length) / iv.length).toFixed(1),
          fps: +((iv.length / (en - s)) * 1e6).toFixed(1),
          p50: +q(0.5).toFixed(1),
          p95: +q(0.95).toFixed(1),
          worst: +iv[iv.length - 1].toFixed(1),
          over33: iv.filter((x) => x > 33.4).length,
          longAF: f.longFrames,
          dropped: all
            ? +(
                (100 * ((st.STATE_DROPPED || 0) + (st.STATE_PRESENTED_PARTIAL || 0))) /
                all
              ).toFixed(1)
            : null,
          compositor: st,
        });
      }
      await ctx.close();
    }
await b.close();
console.log(JSON.stringify(results));
