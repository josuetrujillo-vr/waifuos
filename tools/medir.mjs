// Mide descarga, llamadas de dibujo, triángulos y fps en el build servido. Uso: npm run medir -- [url]
import { chromium } from '@playwright/test';
import { gzipSync } from 'node:zlib';
const url = process.argv[2] ?? 'http://localhost:4321/';
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
for (const [name, viewport, dpr] of [['escritorio 1440×900', { width: 1440, height: 900 }, 1], ['móvil 390×844', { width: 390, height: 844 }, 3]]) {
  const c = await b.newContext({ viewport, deviceScaleFactor: dpr, isMobile: dpr > 1, hasTouch: dpr > 1, locale: 'es-MX' });
  const p = await c.newPage();
  await p.addInitScript(() => {
    const g = WebGL2RenderingContext.prototype;
    const s = (window.gpu = { screen: 0, calls: 0, tris: 0, shadow: 0 });
    let fb = null;
    const bind = g.bindFramebuffer;
    g.bindFramebuffer = function (t, f) { fb = f; return bind.call(this, t, f); };
    const de = g.drawElements;
    g.drawElements = function (m, n, ...r) { s.calls++; if (fb) s.shadow += n / 3; else s.tris += n / 3; return de.call(this, m, n, ...r); };
    const da = g.drawArrays;
    g.drawArrays = function (m, f, n) { s.calls++; if (!fb) s.tris += n / 3; return da.call(this, m, f, n); };
  });
  let sent = { js: 0, img: 0, other: 0 };
  p.on('response', async (r) => {
    const buf = await r.body().catch(() => null);
    if (!buf) return;
    const u = r.url();
    if (/\.(js|css)$/.test(u)) sent.js += gzipSync(buf).length;
    else if (/\.(webp|svg|png)$/.test(u)) sent.img += buf.length;
    else sent.other += buf.length;
  });
  const kb = (o) => Object.entries(o).map(([k, v]) => `${k} ${(v / 1024).toFixed(0)} kB`).join(', ');
  await p.goto(url);
  await p.waitForTimeout(3200);
  console.log(`\n${name}\n  portada: ${kb(sent)}`);
  sent = { js: 0, img: 0, other: 0 };
  const t = Date.now();
  await p.getByRole('button', { name: 'Explorar habitación' }).click();
  await p.waitForSelector('.stage[data-phase=room]');
  console.log(`  habitación lista en ${Date.now() - t} ms; añade ${kb(sent)}`);
  await p.waitForTimeout(1500);
  const r = await p.evaluate(() => new Promise((done) => {
    const s = window.gpu;
    let n = 0;
    let t0 = 0;
    let base;
    const f = (t) => {
      if (!n) { t0 = t; base = { ...s }; }
      if (t - t0 > 4000) return done({ fps: (n * 1000) / (t - t0), calls: (s.calls - base.calls) / n, tris: (s.tris - base.tris) / n, shadow: (s.shadow - base.shadow) / n });
      n++;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }));
  console.log(`  ${r.fps.toFixed(0)} fps, ${r.calls.toFixed(0)} llamadas, ${Math.round(r.tris)} triángulos visibles + ${Math.round(r.shadow)} de sombra`);
  await c.close();
}
const v = await b.version();
console.log(`\nChromium ${v}`);
await b.close();
