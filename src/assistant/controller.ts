import type { Localized } from '../content/types';

export type Mood = 'neutral' | 'wave' | 'attention' | 'thinking' | 'joy' | 'rest' | 'bye';
export type Priority = 'action' | 'error' | 'context' | 'idle';
export const RANK: Record<Priority, number> = { action: 4, error: 3, context: 2, idle: 1 };

export interface BubbleAction { id: string; label: Localized }
export interface Bubble {
  key: string;
  text: Localized;
  priority: Priority;
  /** Espontánea = nadie la pidió; cuenta para los límites. */
  spontaneous: boolean;
  mood?: Mood;
  actions?: BubbleAction[];
}

export const MIN_GAP_MS = 45_000;
export const MAX_PER_SESSION = 3;
export const MAX_CHARS = 90;

export interface Limits { lastAt: number | null; count: number; seen: string[] }
export const freshLimits: Limits = { lastAt: null, count: 0, seen: [] };

export interface Gate {
  now: number;
  current: Bubble | null;
  limits: Limits;
  /** Leyendo el CV, escribiendo o arrastrando. */
  busy: boolean;
  suggestions: boolean;
}

/** Decide si una burbuja puede aparecer ahora. */
export function admit(next: Bubble, g: Gate): { ok: boolean; limits: Limits } {
  const no = { ok: false, limits: g.limits };
  if (g.current && RANK[g.current.priority] > RANK[next.priority]) return no;
  if (!next.spontaneous) return { ok: true, limits: g.limits };
  if (!g.suggestions || g.busy) return no;
  if (g.limits.seen.includes(next.key)) return no;
  if (g.limits.count >= MAX_PER_SESSION) return no;
  if (g.limits.lastAt !== null && g.now - g.limits.lastAt < MIN_GAP_MS) return no;
  return { ok: true, limits: { lastAt: g.now, count: g.limits.count + 1, seen: [...g.limits.seen, next.key] } };
}

/** Tiempo de lectura cómodo, más si trae botones. */
export const readTime = (text: string, hasActions = false) => Math.max(6000, 2500 + text.length * 75) + (hasActions ? 5000 : 0);
