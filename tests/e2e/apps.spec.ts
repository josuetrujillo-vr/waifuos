import { APP_IDS } from '../../src/lib/wm';
import { ui } from '../../src/content/ui';
import { projects } from '../../src/content/projects';
import { expect, icon, noOverflow, phase, settings, T, test, win } from './helpers';

for (const lang of ['es', 'en'] as const)
  test(`las nueve aplicaciones abren una sola vez (${lang})`, async ({ page }) => {
    await settings(page, { lang });
    await page.goto('./#view=desktop');
    await phase(page, 'desktop');
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    for (const id of APP_IDS) {
      await icon(page, id).focus();
      await page.keyboard.press('Enter');
      await expect(win(page, id)).toBeVisible();
      await expect(win(page, id).locator('.app-state')).toHaveCount(0);
      expect(((await win(page, id).locator('.win-body').innerText()) + (await win(page, id).locator('.win-body [aria-label]').count())).length).toBeGreaterThan(20);
      await icon(page, id).focus();
      await page.keyboard.press('Enter');
    }
    await expect(page.locator('.win')).toHaveCount(9);
    await expect(page.locator('.task')).toHaveCount(9);
  });

test('proyectos: buscar, filtrar, abrir y volver con el historial', async ({ page }) => {
  await page.goto('./#app=projects');
  const w = win(page, 'projects');
  await w.getByRole('searchbox').fill('qrono');
  await expect(w.locator('[id^=pick-]')).toHaveCount(1);
  await w.getByRole('searchbox').fill('zzzz');
  await expect(w.getByText(T.noMatches)).toBeVisible();
  await w.getByRole('button', { name: T.clearFilters }).click();
  await expect(w.locator('[id^=pick-]')).toHaveCount(projects.length);
  await w.locator('#pick-mole').click();
  await expect(page).toHaveURL(/project=mole/);
  await w.locator('#pick-qrono').click();
  await page.goBack();
  await expect(w.locator('#title-mole')).toBeVisible();
});

test('cambiar de idioma conserva proyecto, ventana y posición', async ({ page }) => {
  await page.goto('./#app=projects&project=mole');
  const w = win(page, 'projects');
  await expect(w.locator('#title-mole')).toBeVisible();
  await page.waitForTimeout(300);
  const a = await w.boundingBox();
  await page.locator('.lang-btn').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(w.locator('#title-mole')).toHaveText(projects.find((p) => p.slug === 'mole')!.title.en);
  expect(await w.boundingBox()).toEqual(a);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('contacto: correo, copia y enlaces seguros', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./#app=contact');
  const w = win(page, 'contact');
  await expect(w.getByRole('link', { name: T.writeEmail })).toHaveAttribute('href', /^mailto:.+@.+\?subject=/);
  await w.getByRole('button', { name: T.copy }).click();
  await expect(page.getByText(T.copied)).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('@');
  for (const a of await w.locator('a[target=_blank]').all()) await expect(a).toHaveAttribute('rel', /noopener/);
});

test('CV sin PDF: versión web, sin enlaces rotos', async ({ page }) => {
  await page.goto('./#app=resume');
  const w = win(page, 'resume');
  await expect(w.getByRole('region', { name: T.resumeHtml })).toContainText('Josué Trujillo');
  await expect(w.getByRole('link', { name: T.download })).toHaveCount(0);
  expect(await page.locator('a[href$=".pdf"]').count()).toBe(0);
  const href = await w.getByRole('link', { name: new RegExp(T.openApart) }).getAttribute('href');
  expect((await page.request.get(href!)).status()).toBe(200);
});

test('terminal: comandos, historial, completar y texto sin interpretar', async ({ page }) => {
  await page.goto('./#app=terminal');
  const input = win(page, 'terminal').getByLabel(T.termInput);
  const log = win(page, 'terminal').getByRole('log');
  await expect(input).toBeFocused();
  await input.fill('<img src=x onerror=alert(1)>');
  await input.press('Enter');
  await expect(log).toContainText('<img');
  await expect(log.locator('img')).toHaveCount(0);
  await input.fill('project qr');
  await input.press('Tab');
  await expect(input).toHaveValue('project qrono ');
  await input.press('Enter');
  await expect(win(page, 'projects').locator('#title-qrono')).toBeVisible();
  await page.locator('.task', { hasText: 'Terminal' }).click();
  await input.press('ArrowUp');
  await expect(input).toHaveValue(/project qrono/);
  await input.press('Control+l');
  await expect(log).not.toContainText('img');
});

test('asistente: responde con datos del sitio y abre lo que sugiere', async ({ page }) => {
  await page.goto('./#app=assistant');
  const w = win(page, 'assistant');
  await w.getByLabel(T.askNami).fill('¿Dónde usó Python?');
  await w.getByRole('button', { name: T.send }).click();
  await w.getByRole('log').getByRole('button').first().click();
  await expect(win(page, 'projects')).toBeVisible();
});

test('Inicio busca apps y proyectos con el teclado', async ({ page }) => {
  await page.goto('./#view=desktop');
  await page.locator('#start-button').click();
  await page.keyboard.type('qrono');
  await page.keyboard.press('Enter');
  await expect(win(page, 'projects').locator('#title-qrono')).toBeVisible();
  await page.locator('#start-button').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.start')).toHaveCount(0);
  await expect(page.locator('#start-button')).toBeFocused();
});

test('apagar y despertar no pierde ventanas', async ({ page }) => {
  await settings(page, {});
  await page.goto('./#app=about');
  await page.locator('#start-button').click();
  await page.getByRole('button', { name: T.power }).click();
  await page.getByRole('button', { name: T.backToDesktop }).click();
  await expect(win(page, 'about')).toBeVisible();
  await noOverflow(page);
});

test('vista rápida sin JavaScript, en dos idiomas y sin pedir 3D ni audio', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await ctx.newPage();
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  for (const [path, lang] of [['./vista-rapida/', 'es'], ['./en/quick-view/', 'en'], ['./cv/', 'es'], ['./en/resume/', 'en']] as const) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('h1')).toContainText('Josué Trujillo');
  }
  await page.goto('./vista-rapida/');
  await expect(page.locator('#proyectos article')).toHaveCount(projects.length);
  await expect(page.locator('body')).not.toContainText(ui.es.draft);
  expect(asked.filter((u) => /\.(js|mp3|webm|glb)(\?|$)/.test(u))).toEqual([]);
  await ctx.close();
});

test('el escritorio no le quita el foco a quien ya eligió un icono', async ({ page }) => {
  // El foco inicial del escritorio se retiene y se suelta cuando la persona ya está en un icono.
  await page.addInitScript(() => {
    const held: FrameRequestCallback[] = [];
    window.requestAnimationFrame = (f) => held.push(f);
    Object.assign(window, { release: () => held.splice(0).forEach((f) => f(performance.now())) });
  });
  await settings(page, {});
  await page.goto('./#view=desktop');
  await phase(page, 'desktop');
  await icon(page, 'projects').focus();
  await page.evaluate(() => (window as unknown as { release: () => void }).release());
  await expect(icon(page, 'projects')).toBeFocused({ timeout: 1000 });
});
