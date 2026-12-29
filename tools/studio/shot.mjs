// Vista rápida de trabajo: node tools/studio/shot.mjs salida.png '{"w":1440,"h":900,"t":3}' [más pares]
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const url = process.env.STUDIO_URL ?? 'http://localhost:4399/studio';
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
p.on('pageerror', (e) => console.log('ERROR', e.message));
p.on('console', (m) => ['error', 'warning', 'info'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 400)));
await p.goto(url);
await p.waitForSelector('html[data-ready]', { timeout: 45000 });
for (let i = 2; i < process.argv.length; i += 2) {
  const r = await p.evaluate((f) => ({ ...window.studio.render(f), url: window.studio.url() }), JSON.parse(process.argv[i + 1]));
  await writeFile(process.argv[i], Buffer.from(r.url.split(',')[1], 'base64'));
  console.log(process.argv[i], r.calls, 'llamadas', r.tris, 'triángulos');
}
await b.close();
