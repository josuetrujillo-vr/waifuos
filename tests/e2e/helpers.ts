import { expect, test as base, type Page } from '@playwright/test';
import { ui } from '../../src/content/ui';

export const T = ui.es;
export { expect };
/** Cada prueba falla si la consola muestra errores o se pierde un recurso. */
export const test = base.extend<{ allowErrors: boolean; watch: void }>({
  allowErrors: [false, { option: true }],
  watch: [
    async ({ page, allowErrors }, use) => {
      const bad: string[] = [];
      page.on('pageerror', (e) => bad.push(e.message));
      page.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
      page.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
      await use();
      if (!allowErrors) expect(bad).toEqual([]);
    },
    { auto: true },
  ],
});

export const phase = (p: Page, v: string) => expect(p.locator('.stage')).toHaveAttribute('data-phase', v, { timeout: 25_000 });
export const win = (p: Page, app: string) => p.locator(`.win[data-app=${app}]`);
export const icon = (p: Page, app: string) => p.locator(`#icon-${app}`);
export const settings = (p: Page, data: Record<string, unknown>) =>
  p.addInitScript((d) => {
    if (location.protocol === 'about:') return;
    if (!localStorage.getItem('waifuos.settings')) localStorage.setItem('waifuos.settings', JSON.stringify({ v: 1, data: d }));
  }, { visited: true, lang: 'es', ...data });
/** Un segundo evita la animación de apertura antes de medir. */
export const box = async (p: Page, app: string) => {
  await p.waitForTimeout(260);
  return (await win(p, app).boundingBox())!;
};
export async function explore(p: Page) {
  await p.goto('.');
  await p.getByRole('button', { name: T.explore }).click();
  await phase(p, 'room');
}
export const noOverflow = async (p: Page) =>
  expect(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
