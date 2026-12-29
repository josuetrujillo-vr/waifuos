import { useEffect, useState, useSyncExternalStore } from 'react';
import { useSettings } from './store';

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
export const MOBILE = '(max-width: 759px)';
export const useMobile = () => useMedia(MOBILE);
export const useTouch = () => useMedia('(pointer: coarse)');
/** Teléfono acostado: hay ancho, pero falta alto. */
export const useShort = () => useMedia('(max-height: 520px) and (min-aspect-ratio: 4/5)');

export function useReducedMotion(): boolean {
  const system = useMedia('(prefers-reduced-motion: reduce)');
  const pref = useSettings((s) => s.motion);
  return pref === 'reduced' || (pref === 'auto' && system);
}
export const prefersReduced = () => {
  const m = useSettings.getState().motion;
  return m === 'reduced' || (m === 'auto' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
};

export const saveData = () => {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return c?.saveData === true || window.matchMedia('(prefers-reduced-data: reduce)').matches;
};

export function usePageVisible(): boolean {
  return useSyncExternalStore(
    (cb) => {
      document.addEventListener('visibilitychange', cb);
      return () => document.removeEventListener('visibilitychange', cb);
    },
    () => document.visibilityState === 'visible',
    () => true,
  );
}

export function useClock(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const d = new Date();
      setNow(d);
      t = setTimeout(tick, 60_000 - (d.getTime() % 60_000) + 50);
    };
    tick();
    return () => clearTimeout(t);
  }, []);
  return now;
}

/** Cierra un popover con Escape o al pulsar fuera. */
export function useDismiss(open: boolean, close: () => void, ref: React.RefObject<HTMLElement | null>, trigger?: string) {
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close();
      if (trigger) document.querySelector<HTMLElement>(trigger)?.focus();
    };
    const down = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!ref.current?.contains(t) && !(trigger && t.closest(trigger))) close();
    };
    document.addEventListener('keydown', key, true);
    document.addEventListener('pointerdown', down, true);
    return () => {
      document.removeEventListener('keydown', key, true);
      document.removeEventListener('pointerdown', down, true);
    };
  }, [open, close, ref, trigger]);
}
