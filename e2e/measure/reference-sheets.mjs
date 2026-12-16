// Each landing beside the real pictures it was drawn from: the drawing alone (panel hidden),
// then the references. node e2e/measure/reference-sheets.mjs <base> <outdir>
import { chromium } from '@playwright/test';
import { REFERENCES } from './references.mjs';
const [base, outdir] = process.argv.slice(2);
const WORLD = { earth: 'toronto', mars: 'gale', saturn: 'enceladus', mercury: 'mercury' };
const b = await chromium.launch({ channel: 'msedge' });
for (const [planet, kind] of Object.entries(WORLD)) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.goto(`${base}/#${planet}`);
  await p.waitForSelector('.landing__card');
  await p.addStyleTag({ content: '.landing__card{visibility:hidden}' });
  await p.waitForTimeout(700);
  const ours = (await p.screenshot({ clip: { x: 0, y: 52, width: 1280, height: 748 } })).toString(
    'base64',
  );
  await p.close();
  const refs = REFERENCES[kind];
  const sheet = await b.newPage({ viewport: { width: 2400, height: 800 } });
  await sheet.setContent(`<body style="margin:0;background:#0b0b0b;color:#ddd;font:15px monospace;display:flex;gap:10px;align-items:flex-start;padding:10px">
    <figure style="margin:0"><img src="data:image/png;base64,${ours}" style="height:640px;display:block"><figcaption>the landing, as drawn (#${planet})</figcaption></figure>
    <div style="display:flex;flex-direction:column;gap:10px">${refs
      .map(
        (r) =>
          `<figure style="margin:0"><img src="${r.src}" style="max-height:${Math.floor(620 / refs.length)}px;max-width:1060px;display:block"><figcaption>${r.title}</figcaption></figure>`,
      )
      .join('')}</div></body>`);
  await sheet.waitForLoadState('networkidle');
  await sheet.waitForTimeout(500);
  await sheet.screenshot({ path: `${outdir}/reference-${planet}.png`, fullPage: true });
  await sheet.close();
}
await b.close();
