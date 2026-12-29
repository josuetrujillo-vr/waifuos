import type { Page } from '@playwright/test';
import { expect, explore, icon, phase, settings, T, test, win } from './helpers';

test('la primera pantalla no descarga el motor 3D', async ({ page }) => {
  const js: string[] = [];
  page.on('response', async (r) => r.url().endsWith('.js') && js.push(await r.text().catch(() => '')));
  await page.goto('.');
  for (const n of [T.explore, T.enter]) await expect(page.getByRole('button', { name: n })).toBeVisible();
  for (const n of [T.projects, T.cv]) await expect(page.getByRole('navigation').getByRole('link', { name: n })).toBeVisible();
  await page.waitForTimeout(3200);
  expect(js.some((t) => t.includes('WebGLRenderer'))).toBe(false);
  expect(await page.locator('canvas').count()).toBe(0);
});

test('un toque antes de hidratar no se pierde', async ({ page }) => {
  await page.route(/Portfolio\..*\.js/, async (r) => {
    await new Promise((f) => setTimeout(f, 1200));
    await r.continue();
  });
  await page.goto('.', { waitUntil: 'commit' });
  await page.getByRole('button', { name: T.enter }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-js', 'on', { timeout: 100 });
  await phase(page, 'desktop');
});

test('diez entradas y salidas sin duplicar lienzo, ventanas ni estado', async ({ page }) => {
  test.setTimeout(80_000);
  await settings(page, {});
  await explore(page);
  await page.locator('#objects-button').click();
  await page.locator('#obj-laptop').click();
  await phase(page, 'desktop');
  await win(page, 'projects').locator('#pick-mole').click();
  for (let i = 0; i < 10; i++) {
    await page.getByRole('button', { name: T.backToRoom }).click();
    await phase(page, 'room');
    await expect(page.locator('#desktop-layer')).toHaveAttribute('inert', '');
    await page.evaluate(() => document.querySelector<HTMLElement>('#objects-panel') ?? document.querySelector<HTMLElement>('#objects-button')!.click());
    await page.locator('#obj-monitor').click();
    await phase(page, 'desktop');
  }
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.locator('.win')).toHaveCount(1);
  await expect(win(page, 'projects').locator('#title-mole')).toBeVisible();
  expect(await page.locator('#desktop-layer').evaluate((e) => [e.style.transform, e.style.opacity, e.style.clipPath].join(''))).toBe('');
});

test('Escape cancela a medio zoom y el último destino gana', async ({ page }) => {
  await settings(page, {});
  await explore(page);
  await page.evaluate(() => { location.hash = ''; });
  await page.getByRole('navigation').getByRole('link', { name: T.projects }).click();
  await phase(page, 'focusingMonitor');
  await page.waitForTimeout(350);
  await page.keyboard.press('Escape');
  await phase(page, 'returning');
  await phase(page, 'room');
  await expect(page.locator('.win')).toHaveCount(0);
  await expect(page.locator('#room-region')).toBeFocused();
});

test('clic en la escena, arrastre sin clic y etiqueta', async ({ page }) => {
  await settings(page, {});
  await explore(page);
  await page.waitForTimeout(400);
  const c = page.locator('.layer-room canvas');
  await page.mouse.move(610, 385);
  await expect(page.locator('#room-label')).toBeVisible();
  await expect(c).toHaveCSS('cursor', 'pointer');
  await page.mouse.down();
  await page.mouse.move(500, 385, { steps: 5 });
  await page.mouse.up();
  await phase(page, 'room');
  await page.getByRole('button', { name: T.resetView }).click();
  await page.waitForTimeout(900);
  await page.mouse.click(660, 600);
  await phase(page, 'desktop');
  await expect(win(page, 'contact')).toBeVisible();
});

test('el gato responde y a la tercera caricia desbloquea su fondo', async ({ page }) => {
  await settings(page, {});
  await explore(page);
  await page.locator('#objects-button').click();
  for (let i = 0; i < 3; i++) {
    await page.locator('#obj-cat').click();
    await page.waitForTimeout(300);
  }
  await expect(page.getByText(T.catUnlocked)).toBeVisible();
  await phase(page, 'room');
});

test('Nami ofrece ayuda y la lista abre los mismos destinos', async ({ page }) => {
  await settings(page, {});
  await explore(page);
  await page.locator('#objects-button').click();
  await page.locator('#obj-nami').click();
  await expect(page.getByRole('dialog', { name: T.namiMenuTitle })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('#obj-bookshelf').click();
  await phase(page, 'desktop');
  await expect(page).toHaveURL(/app=experience&section=education/);
});

test('cancelar la carga y continuar en 2D', async ({ page }) => {
  await page.route(/Room\..*\.js/, async (r) => {
    await new Promise((f) => setTimeout(f, 2500));
    await r.continue();
  });
  await page.goto('.');
  await page.getByRole('button', { name: T.explore }).click();
  await page.getByRole('button', { name: T.cancelLoad }).click();
  await phase(page, 'poster');
  await page.getByRole('button', { name: T.explore }).click();
  await page.getByRole('button', { name: T.continue2d }).click();
  await phase(page, 'desktop');
  await page.waitForTimeout(3500);
  await phase(page, 'desktop');
});

test('cambio de orientación y pestaña oculta a media transición no bloquean', async ({ page }) => {
  await settings(page, {});
  await page.setViewportSize({ width: 390, height: 844 });
  await explore(page);
  await page.locator('#objects-button').click();
  await page.locator('#obj-phone').click();
  await phase(page, 'focusingMonitor');
  await page.setViewportSize({ width: 844, height: 390 });
  await phase(page, 'desktop');
  await expect(win(page, 'contact')).toBeVisible();
  await page.getByRole('button', { name: T.backToRoom }).click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await phase(page, 'room');
});

test('enlace directo abre el proyecto sin pasar por la habitación', async ({ page }) => {
  await page.goto('./#app=projects&project=qrono');
  await expect(win(page, 'projects').locator('#title-qrono')).toBeVisible();
  expect(await page.locator('canvas').count()).toBe(0);
  await page.goto('about:blank');
  await page.goto('./#app=nada&project=%3Cb%3E');
  await phase(page, 'poster');
});

test('movimiento reducido: sin recorrido de cámara', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await settings(page, {});
  await explore(page);
  await page.locator('#objects-button').click();
  await page.locator('#obj-monitor').click();
  await expect(page.locator('.stage')).toHaveAttribute('data-phase', 'desktop', { timeout: 700 });
  await expect(page.locator('.wallpaper video')).toHaveCount(0);
});

test('sin almacenamiento la sesión funciona en memoria', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }));
  await page.goto('./#app=about');
  await expect(win(page, 'about')).toBeVisible();
  await page.locator('.lang-btn').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test.describe('fallos provocados', () => {
  test.use({ allowErrors: true });
  test('si el motor no carga aparece la versión 2D con los diez accesos', async ({ page }) => {
    await page.route(/Room\..*\.js/, (r) => r.abort());
    await page.goto('.');
    await page.getByRole('button', { name: T.explore }).click();
    await phase(page, 'fallback');
    await expect(page.locator('.objects button')).toHaveCount(10);
    await page.locator('#obj-folder').click();
    await expect(win(page, 'resume')).toBeVisible();
  });
  test('si el modelo de Nami no llega aparece la versión 2D', async ({ page }) => {
    await page.route('**/nami.glb', (r) => r.abort());
    await page.goto('.');
    await page.getByRole('button', { name: T.explore }).click();
    await phase(page, 'fallback');
    await expect(page.locator('.objects button')).toHaveCount(10);
  });
  test('perder el contexto WebGL lleva a la versión 2D', async ({ page }) => {
    await settings(page, {});
    await explore(page);
    await page.locator('.layer-room canvas').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
    await phase(page, 'fallback');
    await page.getByRole('navigation').getByRole('link', { name: T.cv }).click();
    await expect(win(page, 'resume')).toBeVisible();
  });
  test('sin WebGL', async ({ page }) => {
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) {
        return t.startsWith('webgl') ? null : (get as (...x: unknown[]) => unknown).call(this, t, ...a);
      } as typeof get;
    });
    await page.goto('.');
    await page.getByRole('button', { name: T.explore }).click();
    await phase(page, 'fallback');
  });
});

test('la música espera el gesto, no se duplica y sobrevive al viaje', async ({ page }) => {
  await settings(page, { nami: false });
  await page.addInitScript(() => {
    const w = window as unknown as { media: Set<HTMLMediaElement> };
    w.media = new Set();
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this instanceof HTMLAudioElement) w.media.add(this);
      return play.call(this);
    };
  });
  const audio: string[] = [];
  page.on('request', (r) => r.url().endsWith('.mp3') && audio.push(r.url()));
  const state = () => page.evaluate(() => [...(window as unknown as { media: Set<HTMLMediaElement> }).media].map((m) => ({ paused: m.paused, time: m.currentTime })));
  await explore(page);
  await page.locator('#objects-button').click();
  await page.locator('#obj-headphones').click();
  await phase(page, 'desktop');
  const w = win(page, 'music');
  await expect(w).toBeVisible();
  expect(audio).toEqual([]);
  await w.getByRole('button', { name: T.play, exact: true }).click();
  await expect.poll(async () => (await state())[0]?.time ?? 0).toBeGreaterThan(0.3);
  await w.getByRole('button', { name: T.minimize }).click();
  await page.getByRole('button', { name: T.backToRoom }).click();
  await phase(page, 'room');
  const mid = await state();
  expect(mid).toHaveLength(1);
  expect(mid[0]!.paused).toBe(false);
  await page.locator('#objects-button').click();
  await page.locator('#obj-headphones').click();
  await phase(page, 'desktop');
  expect(await state()).toHaveLength(1);
  await w.getByRole('button', { name: T.closeWindow, exact: true }).click();
  expect((await state())[0]!.paused).toBe(true);
  await icon(page, 'music').click();
  await expect(win(page, 'music')).toBeVisible();
});

test('los ajustes de la habitación siguen abiertos al cambiarlos, también tras visitar el escritorio', async ({ page }) => {
  await settings(page, {});
  await explore(page);
  const html = page.locator('html');
  const panel = page.locator('.room-ui .settings');
  // Un clic real sobre la lista: selectOption no emite pointerdown y no detecta un cierre indebido.
  const change = async (lang: 'es' | 'en') => {
    await page.locator('#room-settings').click();
    const choice = panel.locator('select').first();
    await choice.click();
    await expect(panel).toBeVisible();
    await choice.selectOption(lang);
    await expect(html).toHaveAttribute('lang', lang);
    await panel.locator('.switch').first().click();
    await expect(html).toHaveAttribute('data-contrast', lang === 'en' ? 'high' : '');
    await expect(panel).toBeVisible();
    await expect(page.locator('.settings')).toHaveCount(1);
    await page.locator('#room-settings').click();
    await expect(panel).toHaveCount(0);
  };
  await change('en');
  await page.locator('#objects-button').click();
  await page.locator('#obj-monitor').click();
  await phase(page, 'desktop');
  await page.locator('.tray-room').click();
  await phase(page, 'room');
  await change('es');
});

/** Dos dedos sobre el lienzo, que se separan o se juntan alrededor de un punto. */
async function pinch(page: Page, x: number, y: number, from: number, to: number) {
  const cdp = await page.context().newCDPSession(page);
  const at = (d: number) => [{ x: x - d, y, id: 0 }, { x: x + d, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from).slice(0, 1) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from) });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(from + ((to - from) * i) / 8) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(700);
}

test.describe('en el teléfono', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const height of [844, 664])
    test(`el gato se ve y se acaricia con el dedo (alto ${height})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height });
      await settings(page, {});
      await explore(page);
      await page.waitForTimeout(500);
      await page.locator('#objects-button').tap();
      await page.locator('#obj-cat').focus();
      const label = page.locator('#room-label');
      await expect(label).toContainText('Gato');
      await expect(label).toBeVisible();
      const b = (await label.boundingBox())!;
      await page.locator('#objects-button').tap();
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height + 26);
      await expect(page.getByText(T.catPurr)).toBeVisible();
      await phase(page, 'room');
    });

  test('pellizcar acerca, tocar sigue acertando y restablecer vuelve', async ({ page }) => {
    await settings(page, {});
    await explore(page);
    await page.waitForTimeout(500);
    const less = page.getByRole('button', { name: T.zoomOut, exact: true });
    const more = page.getByRole('button', { name: T.zoomIn, exact: true });
    await expect(less).toHaveAttribute('aria-disabled', 'true');
    await pinch(page, 115, 575, 30, 85);
    await expect(less).toHaveAttribute('aria-disabled', 'false');
    await phase(page, 'room');
    expect(await page.evaluate(() => window.visualViewport!.scale)).toBe(1);
    // Con el gato ampliado, un toque a 70 px del centro aún cae sobre él.
    await page.touchscreen.tap(185, 585);
    await expect(page.getByText(T.catPurr)).toBeVisible();
    await pinch(page, 195, 400, 30, 180);
    await expect(more).toHaveAttribute('aria-disabled', 'true');
    await pinch(page, 195, 400, 180, 20);
    await expect(less).toHaveAttribute('aria-disabled', 'true');
    await more.tap();
    await expect(less).toHaveAttribute('aria-disabled', 'false');
    await page.getByRole('button', { name: T.resetView }).tap();
    await expect(less).toHaveAttribute('aria-disabled', 'true');
  });

  test('levantar un dedo o cancelar el gesto no activa nada ni bloquea el siguiente', async ({ page }) => {
    await settings(page, {});
    await explore(page);
    await page.waitForTimeout(500);
    const less = page.getByRole('button', { name: T.zoomOut, exact: true });
    const cdp = await page.context().newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...p: number[][]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y, id]) => ({ x: x!, y: y!, id: id! })) });
    // Los dos dedos están sobre el gato: soltarlos no debe contar como un toque.
    await send('touchStart', [95, 575, 0]);
    await send('touchStart', [95, 575, 0], [135, 575, 1]);
    await send('touchMove', [80, 575, 0], [150, 575, 1]);
    await send('touchEnd', [80, 575, 0]);
    await send('touchMove', [110, 560, 0]);
    await send('touchEnd');
    await expect(less).toHaveAttribute('aria-disabled', 'false');
    await page.waitForTimeout(400);
    await expect(page.locator('.toast')).toHaveCount(0);
    await phase(page, 'room');
    await page.getByRole('button', { name: T.resetView }).tap();
    await send('touchStart', [115, 575, 0]);
    await send('touchCancel');
    await page.waitForTimeout(700);
    await expect(page.locator('.toast')).toHaveCount(0);
    await pinch(page, 115, 575, 30, 85);
    await expect(less).toHaveAttribute('aria-disabled', 'false');
    await page.touchscreen.tap(115, 575);
    await expect(page.getByText(T.catPurr)).toBeVisible();
  });
});

test('la rueda y los botones acercan, y se puede entrar al monitor con zoom', async ({ page }) => {
  await settings(page, {});
  await explore(page);
  await page.waitForTimeout(400);
  const less = page.getByRole('button', { name: T.zoomOut, exact: true });
  await page.mouse.move(265, 740);
  await page.mouse.wheel(0, -400);
  await expect(less).toHaveAttribute('aria-disabled', 'false');
  await page.mouse.wheel(0, 900);
  await page.mouse.wheel(0, 900);
  await page.mouse.wheel(0, 900);
  await expect(less).toHaveAttribute('aria-disabled', 'true');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: T.zoomIn, exact: true }).click();
  await expect(page.getByRole('button', { name: T.zoomIn, exact: true })).toHaveAttribute('aria-disabled', 'true');
  await page.locator('#objects-button').click();
  await page.locator('#obj-monitor').click();
  await phase(page, 'desktop');
  await page.getByRole('button', { name: T.backToRoom }).click();
  await phase(page, 'room');
  await less.click();
  await expect(page.getByRole('button', { name: T.zoomIn, exact: true })).toHaveAttribute('aria-disabled', 'false');
});
