// Capturas reales del sitio. Uso: npm run capturas -- [url] [carpeta] [nombres...]
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const [base = 'http://localhost:4321/', out = 'docs/capturas', ...only] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const D = { width: 1440, height: 900 };
const M = { width: 390, height: 844 };
const seen = { v: 1, data: { visited: true, lang: 'es' } };
const inRoom = async (p) => {
  await p.getByRole('button', { name: 'Explorar habitación' }).click();
  await p.waitForSelector('.stage[data-phase=room]', { timeout: 20000 });
};
const win = (app) => async (p) => p.waitForSelector(`.win[data-app=${app}]`);
const views = {
  'poster': [D, '', async () => {}],
  'habitacion': [D, '', async (p) => { await inRoom(p); await p.waitForTimeout(3300); }],
  'transicion': [D, '', async (p) => { await inRoom(p); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('#obj-monitor, #objects-button').click()); await p.waitForTimeout(80); await p.evaluate(() => document.querySelector('#obj-monitor').click()); await p.waitForTimeout(620); }],
  'escritorio': [D, '#view=desktop', async (p) => p.waitForTimeout(2600)],
  'proyectos': [D, '#app=projects&project=qrono', win('projects')],
  'terminal': [D, '#app=terminal', async (p) => { await win('terminal')(p); for (const c of ['whoami', 'project qrno', 'help']) { await p.keyboard.type(c); await p.keyboard.press('Enter'); } }],
  'ventanas': [D, '#app=about', async (p) => { await win('about')(p); await p.locator('#icon-skills').dblclick(); await win('skills')(p); await p.locator('#icon-music').dblclick(); await win('music')(p); }],
  'experiencia': [D, '#app=experience', win('experience')],
  'contacto': [D, '#app=contact', win('contact')],
  'cv': [D, '#app=resume', win('resume')],
  'asistente': [D, '#app=assistant', win('assistant')],
  'vista-rapida': [D, 'vista-rapida/', async () => {}],
  'movil-poster': [M, '', async () => {}],
  'movil-habitacion': [M, '', async (p) => { await inRoom(p); await p.waitForTimeout(1500); }],
  'movil-escritorio': [M, '#view=desktop', async (p) => p.waitForTimeout(2600)],
  'movil-proyectos': [M, '#app=projects', win('projects')],
  'movil-proyecto': [M, '#app=projects&project=qrono', win('projects')],
  'movil-vista-rapida': [M, 'vista-rapida/', async () => {}],
  'claro-proyectos': [D, '#app=projects', win('projects'), { theme: 'light' }],
};
const queue = Object.entries(views).filter(([n]) => !only.length || only.includes(n));
const work = async () => {
  for (let v; (v = queue.shift()); ) {
    const [name, [viewport, path, act, extra]] = v;
    const ctx = await browser.newContext({ viewport, locale: 'es-MX', hasTouch: viewport === M, isMobile: viewport === M });
    if (extra || !['habitacion', 'poster', 'movil-poster', 'movil-habitacion'].includes(name)) await ctx.addInitScript((s) => localStorage.setItem('waifuos.settings', JSON.stringify(s)), { ...seen, data: { ...seen.data, ...extra } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => console.log(name, 'ERROR', e.message));
    p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(name, m.type(), m.text().slice(0, 200)));
    p.on('response', (r) => r.status() >= 400 && console.log(name, r.status(), r.url()));
    try {
      await p.goto(base + path);
      await act(p);
      if (name !== 'transicion') await p.waitForTimeout(700);
      await p.screenshot({ path: `${out}/${name}.png` });
    } catch (e) {
      console.log(name, 'FALLO', e.message.split('\n')[0]);
      await p.screenshot({ path: `${out}/${name}.png` });
    }
    await ctx.close();
  }
};
await Promise.all([work(), work(), work()]);
await browser.close();
