// The cockpit mid-cruise in each colour, on a phone and a laptop, side by side.
// node e2e/measure/cockpit-sheet.mjs <base> <out.png>
import { chromium } from '@playwright/test';
const [base, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' });
const shots = [];
for (const [w, h] of [[1280, 800], [390, 844]])
  for (const tint of ['', 'teal']) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await p.goto(`${base}/?ff=0.55${tint ? '&cockpit=' + tint : ''}`);
    await p.locator(".planet-btn[data-planet='saturn'] .planet-hit").waitFor();
    await p.locator(".planet-btn[data-planet='saturn'] .planet-hit").click({ force: true });
    await p.locator('.flight__surface').waitFor();
    await p.waitForTimeout(600);
    shots.push({ label: `${w}x${h} ${tint || 'site palette'}`, w, png: (await p.screenshot()).toString('base64') });
    await p.close();
  }
const s = await b.newPage({ viewport: { width: 1800, height: 900 } });
await s.setContent(
  `<body style="margin:0;background:#000;color:#fff;font:12px monospace;display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start">${shots
    .map((x) => `<div><img src="data:image/png;base64,${x.png}" style="height:${x.w > 900 ? 480 : 420}px"><br>${x.label}</div>`)
    .join('')}</body>`,
);
await s.screenshot({ path: out, fullPage: true });
await b.close();
