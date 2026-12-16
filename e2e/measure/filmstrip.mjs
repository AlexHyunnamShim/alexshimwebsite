// Frames pulled from a recording at a fixed step, so a flight's pacing can be read at a glance.
// node e2e/measure/filmstrip.mjs <video.webm> <out.png> <from s> <to s> <step s>
import { chromium } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const [video, out, from, to, step] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' });
const p = await b.newPage({ viewport: { width: 400, height: 860 } });
// a page beside the video, so the browser will play it from disk
const html = path.join(path.dirname(path.resolve(video)), '_filmstrip.html');
fs.writeFileSync(
  html,
  `<body style="margin:0"><video src="${path.basename(video)}" muted preload="auto" style="width:390px"></video>`,
);
await p.goto(pathToFileURL(html).href);
await p.waitForFunction(() => document.querySelector('video').readyState >= 1);
const frames = [];
for (let t = +from; t <= +to + 1e-6; t += +step) {
  await p.evaluate(
    (t) =>
      new Promise((r) => {
        const v = document.querySelector('video');
        v.onseeked = r;
        v.currentTime = t;
      }),
    t,
  );
  frames.push({ t, png: (await p.locator('video').screenshot()).toString('base64') });
}
const s = await b.newPage({ viewport: { width: 1800, height: 900 } });
await s.setContent(
  `<body style="margin:0;background:#000;color:#fff;font:12px monospace;display:flex;flex-wrap:wrap;gap:3px">${frames
    .map(
      (f) =>
        `<div><img src="data:image/png;base64,${f.png}" style="height:330px"><br>${f.t.toFixed(2)} s</div>`,
    )
    .join('')}</body>`,
);
await s.screenshot({ path: out, fullPage: true });
await b.close();
fs.unlinkSync(html);
