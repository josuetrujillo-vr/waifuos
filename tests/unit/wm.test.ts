import { describe, expect, it } from 'vitest';
import { CASCADE, clampBounds, closeWin, focusWin, initialWm, minimizeWin, openWin, placeWin, reflow, resizeBounds, setMode, snapZone, toggleMax, TITLE_H, REACH } from '../../src/lib/wm';

const area = { w: 1440, h: 820 };
const size = { w: 760, h: 520 };
const min = { w: 420, h: 320 };
const win = (s: typeof initialWm, id: string) => s.wins.find((w) => w.id === id)!;

describe('gestor de ventanas', () => {
  it('abre en cascada y con una sola instancia', () => {
    let s = openWin(initialWm, 'about', size, area);
    s = openWin(s, 'skills', size, area);
    expect(win(s, 'skills').bounds.x - win(s, 'about').bounds.x).toBe(CASCADE);
    s = openWin(s, 'about', size, area);
    expect(s.wins).toHaveLength(2);
    expect(s.focused).toBe('about');
    expect(win(s, 'about').z).toBeGreaterThan(win(s, 'skills').z);
  });
  it('minimiza conservando la geometría y pasa el foco a la siguiente visible', () => {
    let s = openWin(openWin(initialWm, 'about', size, area), 'skills', size, area);
    const before = win(s, 'skills').bounds;
    s = minimizeWin(s, 'skills');
    expect(s.focused).toBe('about');
    s = focusWin(s, 'skills');
    expect(win(s, 'skills')).toMatchObject({ minimized: false, bounds: before });
    s = minimizeWin(minimizeWin(s, 'skills'), 'about');
    expect(s.focused).toBeNull();
  });
  it('al cerrar enfoca la de arriba', () => {
    let s = openWin(openWin(openWin(initialWm, 'about', size, area), 'skills', size, area), 'contact', size, area);
    s = closeWin(s, 'contact');
    expect(s.focused).toBe('skills');
    expect(s.wins).toHaveLength(2);
  });
  it('maximiza y restaura la posición exacta', () => {
    let s = openWin(initialWm, 'about', size, area);
    s = placeWin(s, 'about', { x: 211, y: 97, w: 640, h: 480 }, area, min);
    s = toggleMax(s, 'about', area);
    expect(win(s, 'about').bounds).toEqual({ x: 0, y: 0, ...area });
    s = setMode(s, 'about', 'left', area);
    s = setMode(s, 'about', 'normal', area);
    expect(win(s, 'about').bounds).toEqual({ x: 211, y: 97, w: 640, h: 480 });
  });
  it('nunca pierde la barra de título', () => {
    for (const p of [{ x: -5000, y: -90 }, { x: 9000, y: 9000 }]) {
      const b = clampBounds({ ...p, w: 760, h: 520 }, area);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeLessThanOrEqual(area.h - TITLE_H);
      expect(b.x + b.w).toBeGreaterThanOrEqual(REACH);
      expect(b.x).toBeLessThanOrEqual(area.w - REACH);
    }
  });
  it('recupera la geometría al volver de un viewport pequeño', () => {
    let s = openWin(initialWm, 'about', size, area);
    s = placeWin(s, 'about', { x: 600, y: 250, w: 760, h: 520 }, area, min);
    s = reflow(s, { w: 800, h: 500 });
    expect(win(s, 'about').bounds.h).toBeLessThanOrEqual(500);
    s = reflow(s, area);
    expect(win(s, 'about').bounds).toEqual({ x: 600, y: 250, w: 760, h: 520 });
  });
  it('redimensiona desde los ocho bordes respetando el mínimo y sin mover el lado opuesto', () => {
    const b = { x: 200, y: 100, w: 600, h: 400 };
    for (const e of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const) {
      for (const d of [-2000, -40, 40, 2000]) {
        const r = resizeBounds(b, e, d, d, min, area);
        expect(r.w).toBeGreaterThanOrEqual(min.w);
        expect(r.h).toBeGreaterThanOrEqual(min.h);
        if (e.includes('w')) expect(r.x + r.w).toBe(b.x + b.w);
        else expect(r.x).toBe(b.x);
        if (e.includes('n')) expect(r.y + r.h).toBe(b.y + b.h);
        else expect(r.y).toBe(b.y);
      }
    }
  });
  it('detecta zonas de acople', () => {
    expect(snapZone(700, 2, area)).toBe('max');
    expect(snapZone(4, 300, area)).toBe('left');
    expect(snapZone(1439, 300, area)).toBe('right');
    expect(snapZone(700, 300, area)).toBeNull();
  });
});
