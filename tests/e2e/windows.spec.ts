import { box, expect, icon, settings, T, test, win } from './helpers';

test.beforeEach(async ({ page }) => settings(page, { nami: false, motion: 'reduced' }));

test('arrastrar, superponer y traer al frente', async ({ page }) => {
  await page.goto('./#app=about');
  await expect(win(page, 'about')).toBeVisible();
  const a = await box(page, 'about');
  expect(a.x).toBeGreaterThanOrEqual(216);
  await page.mouse.move(a.x + 300, a.y + 20);
  await page.mouse.down();
  await page.mouse.move(a.x + 420, a.y + 90, { steps: 6 });
  await page.mouse.up();
  const b = await box(page, 'about');
  expect(Math.round(b.x - a.x)).toBe(120);
  expect(Math.round(b.y - a.y)).toBe(70);
  await page.locator('#start-button').click();
  await page.keyboard.type('skills');
  await page.keyboard.press('Enter');
  await expect(win(page, 'skills')).toHaveAttribute('data-focused', 'true');
  await page.mouse.click(b.x + b.width - 20, b.y + b.height - 20);
  await expect(win(page, 'about')).toHaveAttribute('data-focused', 'true');
});

test('minimizar y restaurar conserva geometría y estado interno', async ({ page }) => {
  await page.goto('./#app=projects&project=mole');
  const w = win(page, 'projects');
  await expect(w.locator('#title-mole')).toBeVisible();
  const a = await box(page, 'projects');
  await w.getByRole('button', { name: T.minimize }).click();
  await expect(w).toHaveAttribute('data-min', 'true');
  await page.locator('.task').click();
  await expect(w.locator('#title-mole')).toBeVisible();
  expect(await box(page, 'projects')).toEqual(a);
  await page.locator('.task').click();
  await expect(w).toHaveAttribute('data-min', 'true');
});

test('maximizar con doble clic, restaurar y acoplar al borde', async ({ page }) => {
  await page.goto('./#app=about');
  const w = win(page, 'about');
  const a = await box(page, 'about');
  await page.mouse.dblclick(a.x + 300, a.y + 20);
  await expect(w).toHaveAttribute('data-mode', 'max');
  expect((await box(page, 'about')).width).toBe(1440);
  await w.getByRole('button', { name: T.restore }).click();
  expect(await box(page, 'about')).toEqual(a);
  await page.mouse.move(a.x + 300, a.y + 20);
  await page.mouse.down();
  await page.mouse.move(300, 300, { steps: 4 });
  await page.mouse.move(3, 300, { steps: 4 });
  await page.mouse.up();
  await expect(w).toHaveAttribute('data-mode', 'left');
  expect((await box(page, 'about')).width).toBe(720);
});

test('redimensionar desde esquinas y bordes', async ({ page }) => {
  await page.goto('./#app=about');
  const a = await box(page, 'about');
  await page.mouse.move(a.x + a.width - 2, a.y + a.height - 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width + 78, a.y + a.height + 38, { steps: 5 });
  await page.mouse.up();
  const b = await box(page, 'about');
  expect([Math.round(b.width - a.width), Math.round(b.height - a.height)]).toEqual([80, 40]);
  await page.mouse.move(b.x + 1, b.y + 200);
  await page.mouse.down();
  await page.mouse.move(b.x + 2000, b.y + 200, { steps: 5 });
  await page.mouse.up();
  const c = await box(page, 'about');
  expect(c.width).toBe(380);
  expect(Math.round(c.x + c.width)).toBe(Math.round(b.x + b.width));
});

test('mover con el teclado y devolver el foco al cerrar', async ({ page }) => {
  await page.goto('./#view=desktop');
  await icon(page, 'about').focus();
  await page.keyboard.press('Enter');
  const w = win(page, 'about');
  await expect(w).toHaveAttribute('data-focused', 'true');
  const a = await box(page, 'about');
  await w.getByRole('button', { name: T.windowMenu }).click();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const b = await box(page, 'about');
  expect([b.x - a.x, b.y - a.y]).toEqual([24, 24]);
  await w.getByRole('button', { name: T.closeWindow, exact: true }).click();
  await expect(w).toHaveCount(0);
  await expect(icon(page, 'about')).toBeFocused();
});

test('cambiar el tamaño del navegador nunca pierde el título', async ({ page }) => {
  await page.goto('./#app=projects');
  const a = await box(page, 'projects');
  await page.setViewportSize({ width: 820, height: 600 });
  const b = await box(page, 'projects');
  expect(b.x).toBeLessThan(820 - 100);
  expect(b.y + 42).toBeLessThan(600);
  await page.setViewportSize({ width: 1440, height: 900 });
  expect(await box(page, 'projects')).toEqual(a);
});
