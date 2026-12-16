import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [out, ...ins] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' });
const p = await b.newPage({ viewport: { width: 1400, height: 600 } });
await p.setContent(
  `<body style="margin:0;background:#000;color:#fff;font:14px monospace">${ins.map((f) => `<div>${f.split(/[\\/]/).pop()}</div><img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}" style="max-width:1400px">`).join('')}</body>`,
);
await p.screenshot({ path: out, fullPage: true });
await b.close();
