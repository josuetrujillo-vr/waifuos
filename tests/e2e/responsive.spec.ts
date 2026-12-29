import { APP_IDS } from '../../src/lib/wm';
import { expect, explore, noOverflow, phase, settings, T, test, win } from './helpers';

const sizes = [[1440, 900], [1366, 768], [768, 1024], [390, 844], [320, 568]] as const;
for (const [width, height] of sizes)
  test(`${width}×${height}: sin desbordes en póster, habitación, apps y vista rápida`, async ({ page }) => {
    test.setTimeout(60_000);
    await settings(page, { nami: false });
    await page.setViewportSize({ width, height });
    await page.goto('.');
    await noOverflow(page);
    for (const n of [T.explore, T.enter]) {
      const b = (await page.getByRole('button', { name: n }).boundingBox())!;
      expect(b.y + b.height).toBeLessThanOrEqual(height);
      expect(b.y).toBeGreaterThan(40);
    }
    await explore(page);
    await noOverflow(page);
    for (const id of APP_IDS) {
      await page.goto('about:blank');
      await page.goto(`./#app=${id}`);
      await expect(win(page, id)).toBeVisible();
      await expect(win(page, id).locator('.app-state')).toHaveCount(0);
      await noOverflow(page);
      const inner = await win(page, id).locator('.win-body').evaluate((e) => e.scrollWidth - e.clientWidth);
      expect(inner, id).toBeLessThanOrEqual(1);
      if (width < 760) {
        const b = (await win(page, id).boundingBox())!;
        expect(Math.round(b.width)).toBe(width);
      }
    }
    for (const u of ['./vista-rapida/', './cv/']) {
      await page.goto(u);
      await noOverflow(page);
    }
  });

test('móvil: lanzador, volver y objetivos táctiles', async ({ page }) => {
  await settings(page, { nami: false });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#view=desktop');
  await phase(page, 'desktop');
  await page.locator('#icon-projects').click();
  const w = win(page, 'projects');
  await expect(w).toBeVisible();
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.taskbar button, .strip a, .strip button, .win[data-focused=true] button, .win[data-focused=true] select')]
      .filter((e) => e.offsetParent)
      .map((e) => [e.getAttribute('aria-label') || e.textContent, Math.round(e.getBoundingClientRect().height)] as const)
      .filter(([, h]) => h < 40),
  );
  expect(small).toEqual([]);
  await w.getByRole('button', { name: T.back, exact: true }).click();
  await expect(page.locator('#icon-projects')).toBeVisible();
  await page.locator('#recents-button').click();
  await expect(page.locator('.recent')).toHaveCount(1);
});

test('zoom al 200 %', async ({ page }) => {
  // Equivale a duplicar el tamaño del texto y los controles en 1366×768.
  await settings(page, { nami: false });
  await page.setViewportSize({ width: 683, height: 384 });
  await page.goto('.');
  await noOverflow(page);
  await expect(page.getByRole('button', { name: T.explore })).toBeInViewport();
  await page.goto('./vista-rapida/');
  await noOverflow(page);
  await page.goto('./#app=contact');
  await expect(win(page, 'contact')).toBeVisible();
  await noOverflow(page);
});
