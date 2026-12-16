// Puts the rendered page into dist/index.html, so crawlers and no-script readers get the text.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dist = path.resolve('dist');
const ssr = path.resolve('dist-ssr');
const { render } = await import(pathToFileURL(path.join(ssr, 'entry-server.js')).href);
const html = render();
const file = path.join(dist, 'index.html');
const page = fs.readFileSync(file, 'utf8');
if (!page.includes('<div id="root"></div>')) throw new Error('no empty #root in dist/index.html');
fs.writeFileSync(file, page.replace('<div id="root"></div>', `<div id="root">${html}</div>`));
fs.rmSync(ssr, { recursive: true, force: true });
console.log(`prerendered ${(html.length / 1024).toFixed(1)} kB of HTML into dist/index.html`);
