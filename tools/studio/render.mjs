// Genera los recursos de public/assets a partir de la escena real.
// Uso: STUDIO=1 npx astro dev --port 4399   y después   npm run studio -- poster wallpaper nami music social
import { chromium } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const URL_ = process.env.STUDIO_URL ?? 'http://localhost:4399/studio';
const OUT = 'public/assets';
const TMP = '.cache/studio';
const jobs = process.argv.slice(2);
const all = ['poster', 'wallpaper', 'nami', 'music', 'social'];
const want = jobs.length ? jobs : all;
for (const d of ['poster', 'wallpaper', 'nami', 'audio']) await mkdir(`${OUT}/${d}`, { recursive: true });
await mkdir(TMP, { recursive: true });

const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('ERROR', e.message));
const open = async () => {
  await page.goto(URL_);
  await page.waitForSelector('html[data-ready]', { timeout: 45000 });
};
const shot = async (f, type = 'image/png', q = 0.92) => {
  const url = await page.evaluate(([f, type, q]) => (window.studio.render(f), window.studio.url(type, q)), [f, type, q]);
  return Buffer.from(url.split(',')[1], 'base64');
};
const ff = (args) => {
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.status) throw new Error('ffmpeg falló');
};
const HEAD = [0.44, 1.17, -0.75];
const WALL = { pos: [-1.62, 1.34, -0.2], target: [-0.16, 1.17, -1.08], fov: 38 };

const tasks = {
  async poster() {
    // Doble resolución y reducción: bordes limpios sin depender del equipo.
    await open();
    const a = await shot({ w: 3200, h: 2000, t: 2.1, settle: 30, clip: 'typing', blink: 0 });
    await sharp(a).resize(1600, 1000).webp({ quality: 84 }).toFile(`${OUT}/poster/habitacion.webp`);
    const b = await shot({ w: 1560, h: 3376, t: 2.1, settle: 30, shot: 'portrait', clip: 'typing', blink: 0 });
    await sharp(b).resize(780, 1688).webp({ quality: 80 }).toFile(`${OUT}/poster/habitacion-movil.webp`);
  },
  async wallpaper() {
    await open();
    const f = { w: 1600, h: 1000, only: 'wallpaper', shot: WALL };
    await sharp(await shot({ ...f, w: 3200, h: 2000, t: 30, settle: 40, clip: 'idle', blink: 0 })).resize(1600, 1000).webp({ quality: 82 }).toFile(`${OUT}/wallpaper/estudio.webp`);
    await sharp(await shot({ w: 3200, h: 2000, t: 31, settle: 5, shot: { pos: [-0.72, 1.0, 0.12], target: [-1.42, 0.78, -1.5], fov: 40 } })).resize(1600, 1000).webp({ quality: 82 }).toFile(`${OUT}/wallpaper/gato.webp`);
    const dir = `${TMP}/frames`;
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    const fps = 24;
    const secs = 11.5;
    const n = Math.round(fps * secs);
    await shot({ ...f, t: 30, settle: 40, clip: 'idle' });
    for (let i = 0; i < n; i++) {
      const s = i / fps;
      const clip = s > 1 && s < 9.4 ? 'typing' : 'idle';
      await writeFile(`${dir}/${String(i).padStart(4, '0')}.jpg`, await shot({ ...f, t: 30 + s, clip }, 'image/jpeg', 0.95));
    }
    // Los últimos 0.5 s se funden con el inicio para cerrar el bucle.
    ff(['-framerate', String(fps), '-i', `${dir}/%04d.jpg`, '-filter_complex', `[0]split[a][b];[a]trim=0.5:${secs},setpts=PTS-STARTPTS[m];[b]trim=0:0.5,setpts=PTS-STARTPTS[h];[m][h]xfade=transition=fade:duration=0.5:offset=${secs - 1},format=yuv420p`, '-an', '-c:v', 'libvpx-vp9', '-crf', '37', '-b:v', '0', '-row-mt', '1', '-cpu-used', '3', `${OUT}/wallpaper/estudio.webm`]);
  },
  async nami() {
    await open();
    const S = 384;
    const at = (d, y = 0.02, x = 0) => ({ pos: [HEAD[0] + d[0], HEAD[1] + y, HEAD[2] + d[1]], target: [HEAD[0] + x * d[1], HEAD[1] - 0.028, HEAD[2] - x * d[0]], fov: 26 });
    const front = [-0.98, 0.3];
    const poses = [
      { clip: 'notice', face: 'calm', shot: at(front) },
      { clip: 'wave', face: 'happy', shot: { ...at(front, 0.03, -0.07), fov: 31 } },
      { clip: 'notice', face: 'happy', shot: at([-1.0, 0.12], 0.06) },
      { clip: 'notice', face: 'think', shot: at([-0.93, 0.44], -0.03), roll: -0.1 },
      { clip: 'notice', face: 'joy', shot: at(front, 0.04), roll: 0.07 },
      { clip: 'notice', face: 'sleepy', shot: at(front, 0.18), roll: 0.17 },
      { clip: 'wave', face: 'joy', shot: { ...at(front, 0.03, -0.07), fov: 31 }, roll: -0.05 },
    ];
    const tiles = [];
    const mini = [];
    const K = 128;
    let t = 50;
    for (let i = 0; i < poses.length; i++)
      for (const blink of [0, 1]) {
        const buf = await shot({ w: S * 2, h: S * 2, t: (t += 3), settle: 40, only: 'nami', alpha: true, blink, ...poses[i] });
        tiles.push({ input: await sharp(buf).resize(S, S).png().toBuffer(), left: i * S, top: blink * S });
        // Recorte de cara para los tamaños pequeños.
        const wave = poses[i].clip === 'wave';
        mini.push({ input: await sharp(buf).extract({ left: wave ? 208 : 84, top: wave ? 60 : 10, width: 560, height: 560 }).resize(K, K).png().toBuffer(), left: i * K, top: blink * K });
      }
    await sharp({ create: { width: S * 7, height: S * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(tiles).webp({ quality: 82, alphaQuality: 90 }).toFile(`${OUT}/nami/nami-sheet.webp`);
    await sharp({ create: { width: K * 7, height: K * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(mini).webp({ quality: 84, alphaQuality: 90 }).toFile(`${OUT}/nami/nami-mini.webp`);
  },
  async music() {
    await open();
    for (const id of ['lluvia-2240', 'cafe-frio']) {
      const r = await page.evaluate((id) => window.studio.renderTrack(id), id);
      await writeFile(`${TMP}/${id}.wav`, Buffer.from(r.wav, 'base64'));
      ff(['-i', `${TMP}/${id}.wav`, '-c:a', 'libmp3lame', '-b:a', '112k', '-metadata', `title=${id}`, '-metadata', 'artist=WaifuOS', `${OUT}/audio/${id}.mp3`]);
      console.log(id, r.seconds.toFixed(1), 's');
    }
  },
  async social() {
    const img = (await readFile(`${OUT}/poster/habitacion.webp`)).toString('base64');
    const font = (await readFile('node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2')).toString('base64');
    await page.setViewportSize({ width: 1200, height: 630 });
    await page.setContent(`<style>@font-face{font-family:SG;src:url(data:font/woff2;base64,${font});font-weight:300 700}body{margin:0;width:1200px;height:630px;background:linear-gradient(80deg,#101323f2 12%,#101323b0 40%,#10132300 66%),url(data:image/webp;base64,${img}) 50% 42%/cover;font-family:SG;color:#f6f3ff}div{position:absolute;left:64px;bottom:64px;width:560px}h1{font-size:84px;line-height:.98;letter-spacing:-.035em;margin:0 0 22px;font-weight:600}p{margin:0;font-size:30px;line-height:1.3;color:#ffd18c}</style><div><h1>Josué Trujillo</h1><p>Desarrollador de software<br>Odoo y aplicaciones web</p></div>`);
    await page.evaluate(() => document.fonts.ready);
    await sharp(await page.screenshot()).png({ palette: true, quality: 85 }).toFile(`${OUT}/social.png`);
  },
};
for (const j of want) {
  const t = Date.now();
  await tasks[j]();
  console.log(j, `${((Date.now() - t) / 1000).toFixed(1)} s`);
}
await browser.close();
