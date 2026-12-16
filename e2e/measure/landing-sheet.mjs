// The four landings at a given size and placement, side by side.
// node e2e/measure/landing-sheet.mjs <base> <out.png> <w> <h> [scroll]
import { chromium } from '@playwright/test';
const [base, out, w = '1280', h = '800', scroll = '0'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' });
const shots = [];
for (const planet of ['earth', 'mars', 'saturn', 'mercury']) {
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(`${base}/#${planet}`);
  await p.waitForSelector('.landing__card, .landing__fo');
  await p.waitForTimeout(600);
  if (+scroll) await p.locator('.landing').evaluate((el, y) => el.scrollTo(0, y), +scroll);
  await p.waitForTimeout(200);
  shots.push({ planet, png: (await p.screenshot()).toString('base64') });
  await p.close();
}
const per = +w > 900 ? 2 : 4;
const iw = Math.floor(1800 / per) - 6;
const sheet = await b.newPage({ viewport: { width: 1800, height: 900 } });
await sheet.setContent(
  `<body style="margin:0;background:#000;display:flex;flex-wrap:wrap;gap:4px;color:#fff;font:12px monospace">${shots
    .map(
      (s) =>
        `<div><img src="data:image/png;base64,${s.png}" style="width:${iw}px"><br>${s.planet} ${w}x${h}</div>`,
    )
    .join('')}</body>`,
);
await sheet.screenshot({ path: out, fullPage: true });
await b.close();
