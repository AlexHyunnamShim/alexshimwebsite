// The first half of a planet-to-planet flight (Mars -> Saturn) held at fixed points, for each
// way of leaving the ground, on a phone-sized screen. Stills rather than a recording, so the
// frames are exact.
// node e2e/measure/takeoff-strip.mjs <base> <out.png> [departs, e.g. vtol,runway] [points]
import { chromium } from '@playwright/test';
const [base, out, ds = 'vtol,runway', ps = '0,0.05,0.1,0.15,0.2,0.27,0.34,0.4,0.46'] =
  process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' });
const rows = [];
for (const d of ds.split(',')) {
  const shots = [];
  for (const ff of ps.split(',')) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    await p.goto(`${base}/?ff=${ff}&depart=${d}#mars`);
    await p.locator('.landing__ship').waitFor();
    await p.locator('.landing__hops a', { hasText: 'Projects' }).click();
    await p.locator('.flight__surface').waitFor();
    await p.waitForTimeout(500);
    shots.push({ ff, png: (await p.screenshot()).toString('base64') });
    await p.close();
  }
  rows.push({ d, shots });
}
const s = await b.newPage({ viewport: { width: 1800, height: 900 } });
await s.setContent(
  `<body style="margin:0;background:#000;color:#fff;font:12px monospace">${rows
    .map(
      (r) =>
        `<div style="display:flex;gap:3px;margin-bottom:8px">${r.shots
          .map(
            (x) =>
              `<div><img src="data:image/png;base64,${x.png}" style="height:330px"><br>${r.d} u=${x.ff}</div>`,
          )
          .join('')}</div>`,
    )
    .join('')}</body>`,
);
await s.screenshot({ path: out, fullPage: true });
await b.close();
