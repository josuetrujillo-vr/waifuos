import { useEffect } from 'react';
import { applyRoute, nav, openPending } from './actions';
import { buildHash, parseHash } from './route';
import { useStage, useWm } from './store';

const stable = new Set(['poster', 'room', 'desktop', 'fallback']);

function currentHash(): string | null {
  const { phase } = useStage.getState();
  if (!stable.has(phase)) return null;
  if (phase !== 'desktop') return '';
  const { wm, params } = useWm.getState();
  return buildHash({ view: 'desktop', app: wm.focused, ...params });
}

/** Mantiene la URL y el estado de acuerdo. Mover o enfocar ventanas nunca crea entradas. */
export function useRouteSync() {
  useEffect(() => {
    let queued = false;
    const write = () => {
      queued = false;
      const next = currentHash();
      if (next === null || next === location.hash) {
        if (next !== null) nav.push = false;
        return;
      }
      const url = next || location.pathname + location.search;
      if (nav.push) history.pushState(null, '', url);
      else history.replaceState(null, '', url);
      nav.push = false;
    };
    const queue = () => {
      if (queued) return;
      queued = true;
      queueMicrotask(write);
    };
    const pop = () => {
      nav.push = false;
      applyRoute(parseHash(location.hash));
    };
    const offStage = useStage.subscribe((s, prev) => {
      if (s.phase === prev.phase) return;
      if (s.phase === 'desktop') openPending();
      queue();
    });
    const offWm = useWm.subscribe(queue);
    window.addEventListener('popstate', pop);
    const first = parseHash(location.hash);
    if (first.view === 'desktop') applyRoute(first);
    return () => {
      offStage();
      offWm();
      window.removeEventListener('popstate', pop);
    };
  }, []);
}
