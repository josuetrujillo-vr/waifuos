/** Gestor de ventanas como funciones puras. La interfaz solo aplica los resultados. */
export const APP_IDS = ['about', 'projects', 'experience', 'skills', 'contact', 'resume', 'music', 'terminal', 'assistant'] as const;
export type AppId = (typeof APP_IDS)[number];
export const isAppId = (v: unknown): v is AppId => typeof v === 'string' && (APP_IDS as readonly string[]).includes(v);

export interface Bounds { x: number; y: number; w: number; h: number }
export interface Size { w: number; h: number }
export type WinMode = 'normal' | 'max' | 'left' | 'right';
export interface Win {
  id: AppId;
  bounds: Bounds;
  restoreBounds: Bounds;
  mode: WinMode;
  minimized: boolean;
  z: number;
}
export interface WmState { wins: Win[]; focused: AppId | null; top: number; cascade: number }

export const CASCADE = 24;
/** Franja de título que siempre debe quedar alcanzable. */
export const REACH = 120;
export const TITLE_H = 42;
/** Ancho de las dos columnas de iconos: las ventanas nuevas no las tapan si hay sitio. */
export const ICONS_W = 232;
export const initialWm: WmState = { wins: [], focused: null, top: 0, cascade: 0 };

const clampN = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** Limita tamaño y posición para que el título nunca se pierda. */
export function clampBounds(b: Bounds, area: Size, min: Size = { w: 280, h: 200 }): Bounds {
  const w = clampN(b.w, Math.min(min.w, area.w), area.w);
  const h = clampN(b.h, Math.min(min.h, area.h), area.h);
  return {
    w,
    h,
    x: Math.round(clampN(b.x, Math.min(0, REACH - w), area.w - REACH)),
    y: Math.round(clampN(b.y, 0, area.h - TITLE_H)),
  };
}

export function modeBounds(mode: WinMode, normal: Bounds, area: Size): Bounds {
  if (mode === 'max') return { x: 0, y: 0, w: area.w, h: area.h };
  const half = Math.floor(area.w / 2);
  if (mode === 'left') return { x: 0, y: 0, w: half, h: area.h };
  if (mode === 'right') return { x: half, y: 0, w: area.w - half, h: area.h };
  return normal;
}

const patch = (s: WmState, id: AppId, fn: (w: Win) => Win): WmState => ({ ...s, wins: s.wins.map((w) => (w.id === id ? fn(w) : w)) });
const topVisible = (wins: Win[]): AppId | null =>
  wins.filter((w) => !w.minimized).sort((a, b) => b.z - a.z)[0]?.id ?? null;

export function focusWin(s: WmState, id: AppId): WmState {
  if (!s.wins.some((w) => w.id === id)) return s;
  if (s.focused === id && !s.wins.find((w) => w.id === id)!.minimized) return s;
  const top = s.top + 1;
  return { ...patch(s, id, (w) => ({ ...w, minimized: false, z: top })), focused: id, top };
}

export function openWin(s: WmState, id: AppId, size: Size, area: Size): WmState {
  if (s.wins.some((w) => w.id === id)) return focusWin(s, id);
  const w = Math.min(size.w, area.w);
  const h = Math.min(size.h, area.h);
  const base = { x: Math.max(0, Math.round((area.w - w) * 0.42), Math.min(ICONS_W, area.w - w)), y: Math.max(0, Math.round((area.h - h) * 0.32)) };
  let n = s.cascade;
  if (base.x + n * CASCADE + w > area.w || base.y + n * CASCADE + h > area.h) n = 0;
  const bounds = clampBounds({ x: base.x + n * CASCADE, y: base.y + n * CASCADE, w, h }, area);
  const top = s.top + 1;
  return {
    wins: [...s.wins, { id, bounds, restoreBounds: bounds, mode: 'normal', minimized: false, z: top }],
    focused: id,
    top,
    cascade: n + 1,
  };
}

export function minimizeWin(s: WmState, id: AppId): WmState {
  const next = patch(s, id, (w) => ({ ...w, minimized: true }));
  return { ...next, focused: topVisible(next.wins) };
}

export function closeWin(s: WmState, id: AppId): WmState {
  const wins = s.wins.filter((w) => w.id !== id);
  return { ...s, wins, focused: topVisible(wins), cascade: wins.length ? s.cascade : 0 };
}

export function setMode(s: WmState, id: AppId, mode: WinMode, area: Size): WmState {
  return patch(s, id, (w) => {
    const restoreBounds = w.mode === 'normal' ? w.bounds : w.restoreBounds;
    const bounds = mode === 'normal' ? clampBounds(restoreBounds, area) : modeBounds(mode, restoreBounds, area);
    return { ...w, mode, restoreBounds, bounds };
  });
}

export const toggleMax = (s: WmState, id: AppId, area: Size): WmState =>
  setMode(s, id, s.wins.find((w) => w.id === id)?.mode === 'max' ? 'normal' : 'max', area);

export function placeWin(s: WmState, id: AppId, bounds: Bounds, area: Size, min?: Size): WmState {
  return patch(s, id, (w) => {
    const b = clampBounds(bounds, area, min);
    return { ...w, mode: 'normal', bounds: b, restoreBounds: b };
  });
}

/** Al cambiar el viewport: se conserva restoreBounds para recuperar la geometría al volver. */
export function reflow(s: WmState, area: Size): WmState {
  return {
    ...s,
    wins: s.wins.map((w) => ({
      ...w,
      bounds: w.mode === 'normal' ? clampBounds(w.restoreBounds, area) : modeBounds(w.mode, w.restoreBounds, area),
    })),
  };
}

export const EDGE = 18;
export function snapZone(px: number, py: number, area: Size): WinMode | null {
  if (py <= 6) return 'max';
  if (px <= EDGE) return 'left';
  if (px >= area.w - EDGE) return 'right';
  return null;
}

export type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
export function resizeBounds(b: Bounds, edge: Edge, dx: number, dy: number, min: Size, area: Size): Bounds {
  let { x, y, w, h } = b;
  if (edge.includes('e')) w = clampN(b.w + dx, min.w, area.w - b.x);
  if (edge.includes('s')) h = clampN(b.h + dy, min.h, area.h - b.y);
  if (edge.includes('w')) {
    w = clampN(b.w - dx, min.w, b.x + b.w);
    x = b.x + b.w - w;
  }
  if (edge.includes('n')) {
    h = clampN(b.h - dy, min.h, b.y + b.h);
    y = b.y + b.h - h;
  }
  return { x, y, w, h };
}
