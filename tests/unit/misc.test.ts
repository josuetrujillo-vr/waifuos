import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answer } from '../../src/assistant/intents';
import { admit, freshLimits, MAX_CHARS, type Bubble } from '../../src/assistant/controller';
import { hello, tips } from '../../src/assistant/bubbles';
import { ui } from '../../src/content/ui';
import { profile } from '../../src/content/profile';
import { projects } from '../../src/content/projects';
import { roomObjects } from '../../src/content/room';
import { coverTransform, fitDistance } from '../../src/lib/geometry';
import { createIdleTimer, IDLE_REST_MS, IDLE_WINDOW_MS } from '../../src/lib/idle';
import { defaultSettings, loadSettings, sanitizeSettings, saveSettings } from '../../src/lib/settings';
import { complete, COMMANDS, run } from '../../src/lib/terminal';

describe('terminal', () => {
  it('todos los comandos responden en los dos idiomas', () => {
    for (const c of COMMANDS) for (const l of ['es', 'en'] as const) expect(() => run(c, l)).not.toThrow();
    expect(run('help', 'es').lines.length).toBeGreaterThan(15);
  });
  it('abre, sugiere y explica errores', () => {
    expect(run('project qrono', 'es').effect).toEqual({ type: 'project', slug: 'qrono' });
    expect(run('project qrno', 'es')).toMatchObject({ error: true });
    expect(run('project qrno', 'es').lines.join()).toContain('qrono');
    expect(run('music', 'en').lines[0]).toContain('Usage');
    expect(run('  OPEN   Projects ', 'es').effect).toEqual({ type: 'open', app: 'projects' });
  });
  it('trata el código como texto', () => {
    for (const c of ['eval(1)', '<script>alert(1)</script>', 'constructor', '__proto__', 'open constructor']) expect(run(c, 'es')).toMatchObject({ error: true });
    expect(run('x'.repeat(5000), 'es').lines[0]!.length).toBeLessThan(120);
  });
  it('completa con Tab', () => {
    expect(complete('proj').options).toEqual(['projects', 'project']);
    expect(complete('project qr').value).toBe('project qrono ');
    expect(complete('zzz').value).toBe('zzz');
  });
});

describe('ajustes', () => {
  it('ignora datos corruptos, ajenos o de otra versión', () => {
    for (const bad of [null, 3, 'x', {}, { v: 99, data: {} }, { v: 1, data: null }]) expect(sanitizeSettings(bad)).toEqual(defaultSettings);
    expect(sanitizeSettings({ v: 1, data: { theme: 'rosa', volume: 9, lang: 'en' } })).toMatchObject({ theme: 'dark', volume: 0.7, lang: 'en' });
  });
  it('sigue funcionando sin almacenamiento', () => {
    const broken = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
    expect(loadSettings(broken, ['en-US'])).toEqual({ ...defaultSettings, lang: 'en' });
    expect(saveSettings(defaultSettings, broken)).toBe(false);
    expect(loadSettings(null, ['fr'])).toEqual(defaultSettings);
  });
});

describe('Nami', () => {
  const b = (key: string, o: Partial<Bubble> = {}): Bubble => ({ key, text: { es: key, en: key }, priority: 'context', spontaneous: true, ...o });
  it('respeta separación, máximo por sesión y no repite', () => {
    let limits = freshLimits;
    const ask = (key: string, now: number, busy = false) => {
      const r = admit(b(key), { now, current: null, limits, busy, suggestions: true });
      limits = r.limits;
      return r.ok;
    };
    expect(ask('a', 0)).toBe(true);
    expect(ask('b', 44_999)).toBe(false);
    expect(ask('a', 50_000)).toBe(false);
    expect(ask('b', 50_000, true)).toBe(false);
    expect(ask('b', 50_000)).toBe(true);
    expect(ask('c', 100_000)).toBe(true);
    expect(ask('d', 900_000)).toBe(false);
  });
  it('una acción pedida gana y una sugerencia no la tapa', () => {
    const action = b('x', { priority: 'action', spontaneous: false });
    expect(admit(b('y'), { now: 0, current: action, limits: freshLimits, busy: false, suggestions: true }).ok).toBe(false);
    expect(admit(action, { now: 0, current: b('y'), limits: freshLimits, busy: true, suggestions: false }).ok).toBe(true);
  });
  it('contesta con contenido real y admite lo que no sabe', () => {
    expect(answer('¿Dónde usó Python?', 'es').actions.some((a) => a.type === 'project')).toBe(true);
    expect(answer('cv', 'en').actions[0]).toMatchObject({ type: 'open', app: 'resume' });
    expect(answer('asdfgh', 'es').actions.length).toBeGreaterThan(0);
  });
  it('sus frases caben en una burbuja', () => {
    for (const b of [hello, ...Object.values(tips)]) for (const s of [b!.text.es, b!.text.en]) expect(s.length, s).toBeLessThanOrEqual(MAX_CHARS);
  });
});

describe('inactividad con reloj controlado', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  it('75 s, 150 s y reinicio; la pestaña oculta no cuenta', () => {
    const seen: string[] = [];
    const t = createIdleTimer((l) => seen.push(l));
    t.start();
    vi.advanceTimersByTime(IDLE_WINDOW_MS - 1);
    expect(seen).toEqual([]);
    t.pause();
    vi.advanceTimersByTime(600_000);
    expect(seen).toEqual([]);
    t.resume();
    vi.advanceTimersByTime(1);
    expect(seen).toEqual(['window']);
    vi.advanceTimersByTime(IDLE_REST_MS - IDLE_WINDOW_MS);
    t.poke();
    expect(seen).toEqual(['window', 'rest', 'active']);
    t.stop();
    vi.advanceTimersByTime(600_000);
    expect(seen).toHaveLength(3);
  });
});

describe('geometría y contenido', () => {
  it('el monitor cabe completo en cualquier proporción', () => {
    for (const aspect of [0.46, 0.75, 1, 1.6, 1.78, 2.4]) {
      const d = fitDistance(0.72, 0.405, 42, aspect);
      const h = 2 * d * Math.tan((21 * Math.PI) / 180);
      expect(h).toBeGreaterThanOrEqual(0.405 - 1e-9);
      expect(h * aspect).toBeGreaterThanOrEqual(0.72 - 1e-9);
    }
  });
  it('la capa del escritorio cubre el monitor sin estirarse', () => {
    const r = { x: 400, y: 200, w: 640, h: 360 };
    const c = coverTransform(r, 1440, 900);
    expect(1440 * c.scale).toBeGreaterThanOrEqual(r.w - 1e-6);
    expect(900 * c.scale).toBeGreaterThanOrEqual(r.h - 1e-6);
    expect((1440 - 2 * c.insetX) * c.scale).toBeCloseTo(r.w);
    expect((900 - 2 * c.insetY) * c.scale).toBeCloseTo(r.h);
  });
  it('textos en dos idiomas, diez objetos y sin datos privados', () => {
    expect(Object.keys(ui.en).sort()).toEqual(Object.keys(ui.es).sort());
    for (const l of ['es', 'en'] as const) for (const [k, v] of Object.entries(ui[l])) expect(v, k).toBeTruthy();
    expect(roomObjects).toHaveLength(10);
    expect(projects.every((p) => p.published)).toBe(true);
    const all = JSON.stringify([projects, profile]);
    expect(all).not.toMatch(/\b(\d{1,3}\.){3}\d{1,3}\b/);
    expect(all).not.toMatch(/\+?52[ -]?\d{3}[ -]?\d{3}/);
  });
});
