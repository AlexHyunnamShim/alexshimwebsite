// Every planet in space, enlarged, for checking surface detail.
// node e2e/measure/planets-sheet.mjs <base> <out.png>
import { chromium } from '@playwright/test';
const [base, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 3 });
await p.emulateMedia({ reducedMotion: 'reduce' });
await p.goto(base);
await p.waitForSelector('[data-planet="saturn"]');
await p.waitForTimeout(800);
const shots = [];
for (const id of ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) {
  const box = await p.locator(`[data-planet="${id}"]`).boundingBox();
  const pad = id === 'saturn' ? 30 : 12;
  shots.push(
    (
      await p.screenshot({
        clip: {
          x: box.x - pad,
          y: box.y - pad,
          width: box.width + 2 * pad,
          height: box.height + 2 * pad,
        },
      })
    ).toString('base64'),
  );
}
const s = await b.newPage({ viewport: { width: 1800, height: 600 } });
await s.setContent(
  `<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;align-items:center;gap:8px">${shots.map((x) => `<img src="data:image/png;base64,${x}" style="height:280px">`).join('')}</body>`,
);
await s.screenshot({ path: out, fullPage: true });
await b.close();
