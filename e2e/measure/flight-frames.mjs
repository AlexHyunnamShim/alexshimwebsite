// A contact sheet of the flight, held at each beat with ?ff=.
// node e2e/measure/flight-frames.mjs <base> <out.png> [renderer] [w] [h] [planet]
import { chromium } from '@playwright/test';
const [base, out, fr = 'svg', w = '390', h = '844', planet = 'saturn'] = process.argv.slice(2);
const AT = (process.env.AT ?? '0.04,0.16,0.25,0.31,0.38,0.44,0.56,0.7,0.84,0.92,0.97')
  .split(',')
  .map(Number);
const b = await chromium.launch({ channel: 'msedge' });
const shots = [];
for (const at of AT) {
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(`${base}/?fr=${fr}&ff=${at}`);
  const hit = p.locator(`.planet-btn[data-planet='${planet}'] .planet-hit`);
  await hit.waitFor();
  await hit.click({ force: true });
  await p.waitForSelector('.flight__surface');
  await p.waitForTimeout(500);
  shots.push({ at, png: (await p.screenshot()).toString('base64') });
  await p.close();
}
const sheet = await b.newPage({ viewport: { width: 1800, height: 1000 } });
const hh = +h > +w ? 440 : 300;
await sheet.setContent(
  `<body style="margin:0;background:#000;display:flex;flex-wrap:wrap;gap:4px">${shots
    .map(
      (s) =>
        `<div style="color:#fff;font:12px monospace"><img src="data:image/png;base64,${s.png}" style="height:${hh}px"><br>${s.at}</div>`,
    )
    .join('')}</body>`,
);
await sheet.screenshot({ path: out, fullPage: true });
await b.close();
