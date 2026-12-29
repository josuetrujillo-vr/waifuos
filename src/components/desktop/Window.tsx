import { useCallback, useEffect, useRef, useState, type ComponentType, type PointerEvent as RPE } from 'react';
import { appDef } from '../../apps/registry';
import { closeApp } from '../../lib/actions';
import { useDismiss } from '../../lib/hooks';
import { useL, useStage, useT, useUi, useWm } from '../../lib/store';
import { CASCADE, clampBounds, resizeBounds, snapZone, TITLE_H, type AppId, type Bounds, type Edge, type Win, type WinMode } from '../../lib/wm';
import { AppIcon, Glyph } from '../icons';

const EDGES: Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
const loaded = new Map<AppId, ComponentType>();

function AppBody({ id }: { id: AppId }) {
  const t = useT();
  const [App, setApp] = useState<ComponentType | null>(() => loaded.get(id) ?? null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (App) return;
    let live = true;
    appDef(id)
      .load()
      .then((m) => {
        loaded.set(id, m.default);
        if (live) setApp(() => m.default);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [id, App, attempt]);
  if (App) return <App />;
  if (failed)
    return (
      <div className="app-state" role="alert">
        <p>{t('appError')}</p>
        <button type="button" className="btn" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>
          {t('retry')}
        </button>
      </div>
    );
  return <div className="app-state" role="status">{t('loadingApp')}</div>;
}

export function WindowFrame({ win, mobile, onSnap }: { win: Win; mobile: boolean; onSnap: (m: WinMode | null) => void }) {
  const { id, bounds, mode } = win;
  const def = appDef(id);
  const t = useT();
  const l = useL();
  const root = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState(false);
  const [keys, setKeys] = useState<'move' | 'resize' | null>(null);
  const focused = useWm((s) => s.wm.focused === id);
  const live = useStage((s) => s.phase === 'desktop');
  const { focus, minimize, toggleMax, place, mode: setMode } = useWm.getState();
  const closeMenu = useCallback(() => setMenu(false), []);
  useDismiss(menu, closeMenu, menuRef, `#menu-${id}`);

  useEffect(() => {
    if (focused && live && !win.minimized && !root.current?.contains(document.activeElement)) root.current?.focus({ preventScroll: true });
  }, [focused, live, win.minimized]);

  /** Durante el gesto se escribe en el estilo del elemento; React se entera al soltar. */
  const gesture = (e: RPE<HTMLElement>, step: (dx: number, dy: number, ev: PointerEvent) => Bounds, done: (b: Bounds, ev: PointerEvent) => void) => {
    const el = root.current!;
    const target = e.currentTarget;
    const sx = e.clientX;
    const sy = e.clientY;
    let last: Bounds | null = null;
    let ev: PointerEvent | null = null;
    let raf = 0;
    target.setPointerCapture(e.pointerId);
    const paint = () => {
      raf = 0;
      last = step(ev!.clientX - sx, ev!.clientY - sy, ev!);
      el.style.transform = `translate3d(${last.x}px, ${last.y}px, 0)`;
      el.style.width = `${last.w}px`;
      el.style.height = `${last.h}px`;
    };
    const move = (m: PointerEvent) => {
      if (!last && !ev && Math.hypot(m.clientX - sx, m.clientY - sy) < 4) return;
      if (!ev) useUi.getState().set({ dragging: true });
      ev = m;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const end = (m: PointerEvent) => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', end);
      target.removeEventListener('pointercancel', end);
      if (raf) {
        cancelAnimationFrame(raf);
        paint();
      }
      if (ev) useUi.getState().set({ dragging: false });
      if (last) done(last, m);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', end);
  };

  const startDrag = (e: RPE<HTMLElement>) => {
    if (e.button !== 0 || mobile || (e.target as Element).closest('button, input, [role=menu]')) return;
    const { area } = useWm.getState();
    const areaBox = root.current!.parentElement!.getBoundingClientRect();
    const from = { ...bounds };
    if (mode !== 'normal') {
      const ratio = (e.clientX - areaBox.left - bounds.x) / bounds.w;
      from.w = win.restoreBounds.w;
      from.h = win.restoreBounds.h;
      from.x = e.clientX - areaBox.left - from.w * ratio;
      from.y = Math.max(0, e.clientY - areaBox.top - TITLE_H / 2);
    }
    let zone: WinMode | null = null;
    gesture(
      e,
      (dx, dy, ev) => {
        const z = snapZone(ev.clientX - areaBox.left, ev.clientY - areaBox.top, area);
        if (z !== zone) onSnap((zone = z));
        return clampBounds({ ...from, x: from.x + dx, y: from.y + dy }, area, def.min);
      },
      (b) => {
        onSnap(null);
        if (zone && def.resizable) {
          if (mode === 'normal') useWm.getState().place(id, from);
          setMode(id, zone);
        } else place(id, b);
      },
    );
  };

  const startResize = (edge: Edge) => (e: RPE<HTMLElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const { area } = useWm.getState();
    gesture(e, (dx, dy) => resizeBounds(bounds, edge, dx, dy, def.min, area), (b) => place(id, b));
  };

  const onKeys = (e: React.KeyboardEvent) => {
    if (!keys) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) {
      e.preventDefault();
      const [dx, dy] = [d[0]! * CASCADE, d[1]! * CASCADE];
      if (keys === 'move') place(id, { ...bounds, x: bounds.x + dx, y: bounds.y + dy });
      else place(id, resizeBounds(bounds, 'se', dx, dy, def.min, useWm.getState().area));
    } else if (e.key === 'Enter' || e.key === 'Escape' || e.key === 'Tab') {
      if (e.key !== 'Tab') e.preventDefault();
      setKeys(null);
      document.getElementById(`menu-${id}`)?.focus();
    }
  };
  const act = (fn: () => void) => () => {
    setMenu(false);
    fn();
  };
  const startKeys = (k: 'move' | 'resize') => act(() => {
    if (mode !== 'normal') setMode(id, 'normal');
    setKeys(k);
    root.current?.focus();
  });
  const center = act(() => {
    const { area } = useWm.getState();
    const b = win.restoreBounds;
    place(id, { ...b, x: (area.w - b.w) / 2, y: (area.h - b.h) / 2 });
  });

  return (
    <section
      ref={root}
      className="win"
      id={`win-${id}`}
      data-app={id}
      aria-label={`${def.file}, ${l(def.label)}`}
      tabIndex={-1}
      inert={win.minimized || (mobile && !focused)}
      data-focused={focused}
      data-min={win.minimized}
      data-mode={mobile ? 'mobile' : mode}
      data-keys={keys ?? undefined}
      style={mobile ? { zIndex: win.z } : { transform: `translate3d(${bounds.x}px, ${bounds.y}px, 0)`, width: bounds.w, height: bounds.h, zIndex: win.z }}
      onPointerDownCapture={() => focus(id)}
      onFocusCapture={() => focus(id)}
      onKeyDown={onKeys}
    >
      <div className="win-inner">
        <header className="win-title" onPointerDown={startDrag} onDoubleClick={(e) => def.resizable && !mobile && !(e.target as Element).closest('button') && toggleMax(id)}>
          {mobile ? (
            <button type="button" className="icon-btn win-back" aria-label={t('back')} onClick={() => minimize(id)}>
              <Glyph name="back" />
            </button>
          ) : (
            <AppIcon id={id} size={22} />
          )}
          <h2>{def.file}</h2>
          <div className="win-controls">
            {!mobile && (
              <>
                <button id={`menu-${id}`} type="button" className="icon-btn" aria-label={t('windowMenu')} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
                  <Glyph name="menu" size={16} />
                </button>
                <button type="button" className="icon-btn" aria-label={t('minimize')} onClick={() => minimize(id)}>
                  <Glyph name="min" size={16} />
                </button>
                {def.resizable && (
                  <button type="button" className="icon-btn" aria-label={mode === 'max' ? t('restore') : t('maximize')} onClick={() => toggleMax(id)}>
                    <Glyph name={mode === 'max' ? 'restore' : 'max'} size={16} />
                  </button>
                )}
              </>
            )}
            <button type="button" className="icon-btn win-x" aria-label={t('closeWindow')} onClick={() => closeApp(id)}>
              <Glyph name="close" size={16} />
            </button>
          </div>
          {menu && (
            <div ref={menuRef} className="menu win-menu" role="menu" aria-label={t('windowMenu')} onKeyDown={rove}>
              <button autoFocus role="menuitem" type="button" onClick={startKeys('move')}>{t('moveKeys')}</button>
              {def.resizable && <button role="menuitem" type="button" onClick={startKeys('resize')}>{t('resizeKeys')}</button>}
              <button role="menuitem" type="button" onClick={center}>{t('center')}</button>
              {def.resizable && (
                <>
                  <button role="menuitem" type="button" onClick={act(() => setMode(id, 'left'))}>{t('snapLeft')}</button>
                  <button role="menuitem" type="button" onClick={act(() => setMode(id, 'right'))}>{t('snapRight')}</button>
                </>
              )}
            </div>
          )}
        </header>
        <div className="win-body">
          <AppBody id={id} />
        </div>
        {keys && <p className="win-hint" role="status">{keys === 'move' ? t('keysMove') : t('keysResize')}</p>}
      </div>
      {!mobile && def.resizable && mode === 'normal' && EDGES.map((e) => <span key={e} className={`edge edge-${e}`} onPointerDown={startResize(e)} />)}
    </section>
  );
}

/** Flechas arriba y abajo dentro de un menú. */
export function rove(e: React.KeyboardEvent<HTMLElement>) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  e.stopPropagation();
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('button, a')];
  const i = items.indexOf(document.activeElement as HTMLElement);
  items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
}
