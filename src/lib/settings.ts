import type { Lang } from '../content/types';

export const SETTINGS_KEY = 'waifuos.settings';
export const SETTINGS_VERSION = 1;

export type Motion = 'auto' | 'full' | 'reduced';
export type Quality = 'auto' | 'high' | 'low';
export interface Settings {
  lang: Lang;
  theme: 'dark' | 'light';
  motion: Motion;
  contrast: boolean;
  largeText: boolean;
  backgroundPaused: boolean;
  nami: boolean;
  suggestions: boolean;
  reactions: boolean;
  volume: number;
  muted: boolean;
  ambient: boolean;
  ambientVolume: number;
  quality: Quality;
  visited: boolean;
  catWallpaper: boolean;
  wallpaper: 'studio' | 'cat';
}

export const defaultSettings: Settings = {
  lang: 'es',
  theme: 'dark',
  motion: 'auto',
  contrast: false,
  largeText: false,
  backgroundPaused: false,
  nami: true,
  suggestions: true,
  reactions: true,
  volume: 0.7,
  muted: false,
  ambient: false,
  ambientVolume: 0.4,
  quality: 'auto',
  visited: false,
  catWallpaper: false,
  wallpaper: 'studio',
};

const oneOf = <T,>(v: unknown, opts: readonly T[], d: T): T => (opts.includes(v as T) ? (v as T) : d);
const unit = (v: unknown, d: number) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : d);

/** Acepta cualquier cosa guardada y devuelve ajustes válidos. */
export function sanitizeSettings(raw: unknown, base: Settings = defaultSettings): Settings {
  const env = raw as { v?: unknown; data?: Record<string, unknown> } | null;
  if (!env || typeof env !== 'object' || env.v !== SETTINGS_VERSION || !env.data || typeof env.data !== 'object') return base;
  const d = env.data;
  const bool = (k: keyof Settings) => (typeof d[k] === 'boolean' ? (d[k] as boolean) : (base[k] as boolean));
  return {
    lang: oneOf(d.lang, ['es', 'en'] as const, base.lang),
    theme: oneOf(d.theme, ['dark', 'light'] as const, base.theme),
    motion: oneOf(d.motion, ['auto', 'full', 'reduced'] as const, base.motion),
    quality: oneOf(d.quality, ['auto', 'high', 'low'] as const, base.quality),
    wallpaper: oneOf(d.wallpaper, ['studio', 'cat'] as const, base.wallpaper),
    contrast: bool('contrast'),
    largeText: bool('largeText'),
    backgroundPaused: bool('backgroundPaused'),
    nami: bool('nami'),
    suggestions: bool('suggestions'),
    reactions: bool('reactions'),
    muted: bool('muted'),
    ambient: bool('ambient'),
    visited: bool('visited'),
    catWallpaper: bool('catWallpaper'),
    volume: unit(d.volume, base.volume),
    ambientVolume: unit(d.ambientVolume, base.ambientVolume),
  };
}

export function detectLang(languages: readonly string[] | undefined): Lang {
  for (const l of languages ?? []) {
    if (l.toLowerCase().startsWith('es')) return 'es';
    if (l.toLowerCase().startsWith('en')) return 'en';
  }
  return 'es';
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const safeStorage = (): Store | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export function loadSettings(storage: Store | null = safeStorage(), languages?: readonly string[]): Settings {
  const base = { ...defaultSettings, lang: detectLang(languages) };
  try {
    const raw = storage?.getItem(SETTINGS_KEY);
    return raw ? sanitizeSettings(JSON.parse(raw), base) : base;
  } catch {
    return base;
  }
}

/** Devuelve false si no se pudo guardar; la sesión sigue en memoria. */
export function saveSettings(s: Settings, storage: Store | null = safeStorage()): boolean {
  try {
    if (!storage) return false;
    storage.setItem(SETTINGS_KEY, JSON.stringify({ v: SETTINGS_VERSION, data: s }));
    return true;
  } catch {
    return false;
  }
}
