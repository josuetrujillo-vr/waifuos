import { useEffect } from 'react';
import { openApp } from '../lib/actions';
import { useMusic } from '../lib/audio';
import { createIdleTimer } from '../lib/idle';
import { useL, useSettings, useStage, useT, useUi, useWm } from '../lib/store';
import { useReducedMotion } from '../lib/hooks';
import { Glyph } from '../components/icons';
import { NamiAvatar } from './Avatar';
import { hello, tips } from './bubbles';
import { useNami } from './store';

/** Traduce lo que pasa en el escritorio a reacciones de Nami. */
export function useNamiDirector() {
  const phase = useStage((s) => s.phase);
  const focused = useWm((s) => s.wm.focused);
  const everPlayed = useMusic((s) => s.everPlayed);

  useEffect(() => {
    if (phase !== 'desktop') {
      useNami.getState().dismiss();
      return;
    }
    const t = setTimeout(() => {
      if (!useWm.getState().wm.focused) useNami.getState().say(hello);
    }, 1200);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'desktop' || !focused) return;
    const n = useNami.getState();
    if (n.bubble?.key === 'hello') n.dismiss();
    n.react('attention', 2200);
    const tip = tips[focused];
    // En pantallas pequeñas taparía el contenido, y con una ficha abierta ya no hace falta.
    if (!tip || window.innerWidth < 760 || (focused === 'projects' && useWm.getState().params.project)) return;
    const t = setTimeout(() => n.say(tip), 700);
    return () => clearTimeout(t);
  }, [focused, phase]);

  useEffect(() => {
    if (everPlayed) useNami.getState().react('joy', 6000);
  }, [everPlayed]);

  useEffect(() => {
    if (phase !== 'desktop') return;
    const n = useNami.getState();
    const timer = createIdleTimer((level) => n.setBase(level === 'active' ? 'neutral' : level === 'window' ? 'thinking' : 'rest'));
    let lx = 0;
    let ly = 0;
    const move = (e: PointerEvent) => {
      if (Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly) < 4) return;
      lx = e.clientX;
      ly = e.clientY;
      timer.poke();
    };
    const poke = () => timer.poke();
    const vis = () => (document.visibilityState === 'visible' ? timer.resume() : timer.pause());
    timer.start();
    window.addEventListener('pointermove', move, { passive: true });
    for (const ev of ['keydown', 'pointerdown', 'wheel', 'touchstart'] as const) window.addEventListener(ev, poke, { passive: true });
    document.addEventListener('visibilitychange', vis);
    return () => {
      timer.stop();
      window.removeEventListener('pointermove', move);
      for (const ev of ['keydown', 'pointerdown', 'wheel', 'touchstart'] as const) window.removeEventListener(ev, poke);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [phase]);

  // Escribiendo = hubo entrada de texto hace menos de 4 s.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const input = () => {
      if (!useUi.getState().typing) useUi.getState().set({ typing: true });
      clearTimeout(t);
      t = setTimeout(() => useUi.getState().set({ typing: false }), 4000);
    };
    document.addEventListener('input', input);
    return () => {
      clearTimeout(t);
      document.removeEventListener('input', input);
    };
  }, []);
}

export function NamiBubble({ anchor }: { anchor: 'wallpaper' | 'bar' }) {
  const bubble = useNami((s) => s.bubble);
  const l = useL();
  const t = useT();
  const { dismiss, hold } = useNami.getState();
  return (
    <div className="nami-bubble-slot" data-anchor={anchor} aria-live="polite">
      {bubble && (
        <div className="nami-bubble" onPointerEnter={() => hold(true)} onPointerLeave={() => hold(false)} onFocus={() => hold(true)} onBlur={() => hold(false)}>
          <p>{l(bubble.text)}</p>
          {bubble.actions && (
            <div className="row">
              {bubble.actions.map((a, i) => (
                <button
                  key={a.id}
                  type="button"
                  className={i ? 'btn btn-quiet btn-s' : 'btn btn-s'}
                  onClick={() => {
                    dismiss();
                    if (a.id === 'projects') openApp('projects');
                  }}
                >
                  {l(a.label)}
                </button>
              ))}
            </div>
          )}
          <button type="button" className="icon-btn nami-bubble-x" aria-label={t('dismiss')} onClick={dismiss}>
            <Glyph name="close" size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

export function NamiButton() {
  const mood = useNami((s) => s.mood);
  const show = useSettings((s) => s.nami);
  const t = useT();
  const still = useReducedMotion();
  if (!show) return null;
  return (
    <button type="button" className="nami-button" data-mood={mood} aria-label={t('openNami')} title={t('openNami')} onClick={() => openApp('assistant')}>
      <NamiAvatar mood={mood} size={44} still={still} />
    </button>
  );
}
