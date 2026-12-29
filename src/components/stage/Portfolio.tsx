import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { roomObject, roomObjects } from '../../content/room';
import { profile } from '../../content/profile';
import { enterDesktop, openApp } from '../../lib/actions';
import { ambientVisible, disposeAmbient, syncAudio } from '../../lib/audio';
import { useRouteSync } from '../../lib/history';
import { useDismiss, useMobile, usePageVisible, useReducedMotion, useShort, useTouch } from '../../lib/hooks';
import { quickHref, withBase } from '../../lib/paths';
import { useL, useLang, useSettings, useStage, useT, useUi } from '../../lib/store';
import { clearDesktopLayer, LAYER_ID, T_TOTAL } from '../../lib/transition';
import type { Lang } from '../../content/types';
import { CatMark, Glyph } from '../icons';
import { activateObject } from './roomActions';

const loadDesktop = () => import('../desktop/Desktop');
const Desktop = lazy(loadDesktop);
const SettingsPanel = lazy(() => import('../desktop/SettingsPanel').then((m) => ({ default: m.SettingsPanel })));

class RoomBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    useStage.getState().send({ type: 'roomFailed' });
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Carga el motor 3D solo cuando se pide y convierte cualquier fallo en la versión 2D. */
function RoomLoader() {
  const [Room, setRoom] = useState<React.ComponentType | null>(null);
  useEffect(() => {
    let live = true;
    const fail = () => live && useStage.getState().send({ type: 'roomFailed' });
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) {
      fail();
      return;
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    import('../../room/Room').then((m) => live && setRoom(() => m.default)).catch(fail);
    return () => {
      live = false;
    };
  }, []);
  return Room ? <Room /> : null;
}

function SiteBar() {
  const t = useT();
  const l = useL();
  const lang = useLang();
  return (
    <header className="sitebar">
      <p className="brand"><CatMark size={26} /><b>{profile.name}</b><span>{l(profile.headline)}</span></p>
      <nav aria-label={t('mainNav')}>
        <a href="#app=projects" onClick={(e) => { e.preventDefault(); openApp('projects'); }}>{t('projects')}</a>
        <a href="#app=resume" onClick={(e) => { e.preventDefault(); openApp('resume'); }}>{t('cv')}</a>
        <a href={quickHref(lang)}>{t('quickView')}</a>
        <button type="button" data-early="lang" lang={lang === 'es' ? 'en' : 'es'} aria-label={t('langSwitch')} onClick={() => useSettings.getState().set({ lang: lang === 'es' ? 'en' : 'es' })}>{lang === 'es' ? 'EN' : 'ES'}</button>
      </nav>
    </header>
  );
}

function PosterImage() {
  const t = useT();
  return (
    <picture>
      <source media="(max-aspect-ratio: 4/5)" srcSet={withBase('assets/poster/habitacion-movil.webp')} width={780} height={1688} />
      <img className="poster-img" src={withBase('assets/poster/habitacion.webp')} width={1600} height={1000} alt={t('posterAlt')} fetchPriority="high" />
    </picture>
  );
}

function Hero() {
  const t = useT();
  const l = useL();
  const lang = useLang();
  const send = useStage((s) => s.send);
  return (
    <div className="hero">
      <h1>{profile.name}</h1>
      <p className="hero-role">{l(profile.headline)}</p>
      <p className="hero-bio">{l(profile.bio)}</p>
      <div className="row">
        <button type="button" className="btn btn-l" data-early="explore" onClick={() => send({ type: 'explore' })}>{t('explore')}</button>
        <button type="button" className="btn btn-l btn-dark" data-early="enter" onClick={enterDesktop} onPointerEnter={() => void loadDesktop()}>{t('enter')}</button>
        <a className="btn btn-l btn-ghost" href={quickHref(lang)}>{t('quickView')}</a>
      </div>
    </div>
  );
}

function Loading() {
  const t = useT();
  const [slow, setSlow] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const id = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(id);
  }, []);
  const cancel = () => useStage.getState().send({ type: 'cancelLoad' });
  return (
    <div className="loading" data-slow={slow}>
      <p role="status">{slow ? t('loadingSlow') : t('loadingRoom')}</p>
      <div className="bar" role="progressbar" aria-label={t('loadingRoom')}><i /></div>
      <div className="row">
        <button type="button" className={slow ? 'btn' : 'btn btn-dark'} onClick={enterDesktop}>{t('continue2d')}</button>
        <button ref={ref} type="button" className="btn btn-ghost" onClick={cancel}>{t('cancelLoad')}</button>
      </div>
    </div>
  );
}

function ObjectList({ flat = false }: { flat?: boolean }) {
  const l = useL();
  const hover = useStage((s) => s.hover);
  const setHover = useStage((s) => s.setHover);
  return (
    <ul className="objects" data-flat={flat}>
      {roomObjects.map((o) => (
        <li key={o.id}>
          <button id={`obj-${o.id}`} type="button" data-hover={hover === o.id} onClick={() => activateObject(o.id)} onFocus={() => setHover(o.id)} onBlur={() => setHover(null)} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(o.id)} onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}>
            <b>{l(o.name)}</b>
            <small>{l(o.hint)}</small>
          </button>
        </li>
      ))}
    </ul>
  );
}

function NamiMenu({ close }: { close: () => void }) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  useDismiss(true, close, ref);
  useEffect(() => first.current?.focus(), []);
  const go = (app: Parameters<typeof openApp>[0]) => () => {
    close();
    openApp(app);
  };
  return (
    <div ref={ref} className="panel nami-menu" role="dialog" aria-label={t('namiMenuTitle')} data-transient>
      <p><b>{t('namiMenuTitle')}</b> {t('namiMenuText')}</p>
      <button ref={first} type="button" onClick={go('projects')}>{t('projects')}</button>
      <button type="button" onClick={go('resume')}>{t('cv')}</button>
      <button type="button" onClick={go('contact')}>{t('chipContact')}</button>
      <button type="button" onClick={go('assistant')}>{t('namiMore')}</button>
    </div>
  );
}

function RoomUi() {
  const t = useT();
  const l = useL();
  const compact = [useMobile(), useShort()].some(Boolean);
  const touch = useTouch();
  const visited = useSettings((s) => s.visited);
  const ambient = useSettings((s) => s.ambient);
  const [firstVisit] = useState(!visited);
  const [ask, setAsk] = useState(!visited);
  const [list, setList] = useState(false);
  const active = useStage((s) => s.active);
  const activeAt = useStage((s) => s.activeAt);
  const hover = useStage((s) => s.hover);
  const edge = useStage((s) => s.zoomEdge);
  const zoomBy = useStage((s) => s.zoomBy);
  const settingsOpen = useUi((s) => s.settingsOpen);
  const [menuFor, setMenuFor] = useState(0);
  const menu = active === 'nami' && activeAt !== menuFor;
  const closeMenu = useCallback(() => setMenuFor(useStage.getState().activeAt), []);
  const o = hover ? roomObject(hover) : null;
  return (
    <div className="room-ui">
      {/* Room.tsx mueve esta etiqueta y la oculta si un mueble tapa el objeto. */}
      <div id="room-label" className="room-label" aria-hidden="true">{o && <><b>{l(o.name)}</b><span>{l(o.hint)}</span></>}</div>
      {menu && <NamiMenu close={closeMenu} />}
      {ask && !menu && (
        <div className="ask" role="region" aria-label={t('namiMenuTitle')}>
          <p>{t('askMonitor')}</p>
          {firstVisit && <small>{t(touch ? 'dragHintTouch' : 'dragHint')}</small>}
          <div className="row">
            <button type="button" className="btn" onClick={() => activateObject('monitor')}>{t('enterMonitor')}</button>
            <button type="button" className="btn btn-quiet" onClick={() => { setAsk(false); useSettings.getState().set({ visited: true }); document.getElementById('objects-button')?.focus(); }}>{t('gotIt')}</button>
          </div>
        </div>
      )}
      <div className="room-zoom" role="group" aria-label={t('zoom')}>
        <button type="button" className="btn btn-dark" aria-label={t('zoomIn')} aria-disabled={edge === 'max'} onClick={() => zoomBy(1)}><Glyph name="plus" size={20} /></button>
        <button type="button" className="btn btn-dark" aria-label={t('zoomOut')} aria-disabled={edge === 'min'} onClick={() => zoomBy(-1)}><Glyph name="minus" size={20} /></button>
      </div>
      <div className="room-tools">
        <button id="objects-button" type="button" className="btn btn-dark" aria-expanded={list} aria-controls="objects-panel" onClick={() => setList((v) => !v)}><Glyph name="list" size={18} />{list ? t('hideObjects') : t('objectsShort')}</button>
        <button type="button" className="btn btn-dark" aria-label={t('resetView')} onClick={() => useStage.getState().resetView()}><Glyph name="view" size={18} />{!compact && t('resetView')}</button>
        <button type="button" className="btn btn-dark" aria-label={t('ambientSound')} aria-pressed={ambient} onClick={() => useSettings.getState().set({ ambient: !ambient })}><Glyph name={ambient ? 'sound' : 'mute'} size={18} />{!compact && t('ambientSound')}</button>
        <button id="room-settings" type="button" className="btn btn-dark" aria-label={t('settings')} aria-expanded={settingsOpen} onClick={() => useUi.getState().set({ settingsOpen: !settingsOpen })}><Glyph name="gear" size={18} /></button>
      </div>
      {settingsOpen && <Suspense fallback={null}><SettingsPanel trigger="#room-settings" room /></Suspense>}
      {list && <section id="objects-panel" className="objects-panel" aria-label={t('objects')}><ObjectList /></section>}
    </div>
  );
}

function Fallback() {
  const t = useT();
  return (
    <div className="fallback">
      <h1>{t('roomFallbackTitle')}</h1>
      <p>{t('roomFallbackText')}</p>
      <ObjectList flat />
      <button type="button" className="btn btn-ghost" onClick={() => useStage.getState().send({ type: 'explore' })}>{t('retry3d')}</button>
    </div>
  );
}

export default function Portfolio() {
  const phase = useStage((s) => s.phase);
  const roomReady = useStage((s) => s.roomReady);
  const settings = useSettings();
  const t = useT();
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const toastText = useUi((s) => s.toast);
  const [desktop, setDesktop] = useState(false);
  const [say, setSay] = useState('');
  if (!desktop && (phase === 'desktop' || phase === 'focusingMonitor')) setDesktop(true);

  useEffect(() => {
    const q = new URLSearchParams(location.search).get('lang');
    useSettings.getState().hydrate(q === 'es' || q === 'en' ? (q as Lang) : undefined);
    document.documentElement.dataset.js = 'on';
    const w = window as Window & { earlyTap?: string };
    const tap = w.earlyTap;
    delete w.earlyTap;
    if (tap) requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-early='${tap}']`)?.click());
    const id = setTimeout(() => void loadDesktop(), 2500);
    return () => {
      clearTimeout(id);
      disposeAmbient();
    };
  }, []);
  useRouteSync();

  useEffect(() => {
    const h = document.documentElement;
    h.lang = settings.lang;
    h.dataset.theme = settings.theme;
    h.dataset.contrast = settings.contrast ? 'high' : '';
    h.dataset.text = settings.largeText ? 'large' : '';
    h.dataset.motion = reduced ? 'reduced' : 'full';
    if (settings.ready) syncAudio();
  }, [settings, reduced]);
  useEffect(() => ambientVisible(visible), [visible]);

  // Red de seguridad: ninguna transición deja la interfaz bloqueada.
  useEffect(() => {
    if (phase !== 'focusingMonitor' && phase !== 'returning') {
      clearDesktopLayer();
      return;
    }
    const finish = () => useStage.getState().send({ type: 'arrived' });
    const id = setTimeout(finish, reduced ? 100 : T_TOTAL + 1600);
    const hidden = () => document.visibilityState === 'hidden' && finish();
    document.addEventListener('visibilitychange', hidden);
    return () => {
      clearTimeout(id);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [phase, reduced]);

  const before = useRef(phase);
  useEffect(() => {
    const prev = before.current;
    before.current = phase;
    if (phase === prev) return;
    if (phase === 'room') {
      setSay(`${t('roomRegion')}. ${prev === 'returning' ? t('roomBack') : ''}`);
      document.getElementById('room-region')?.focus({ preventScroll: true });
    } else if (phase === 'desktop') {
      setSay(t('desktopReady'));
      requestAnimationFrame(() => {
        if (!document.getElementById(LAYER_ID)?.contains(document.activeElement)) document.querySelector<HTMLElement>('.desk-area')?.focus({ preventScroll: true });
      });
    } else if (phase === 'focusingMonitor') setSay(t('transitionTo'));
  }, [phase, t]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && useStage.getState().phase === 'focusingMonitor') useStage.getState().send({ type: 'cancel' });
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);

  const roomLayer = phase === 'loadingRoom' || roomReady;
  const front = phase !== 'desktop';
  const showPoster = phase === 'poster' || phase === 'loadingRoom' || phase === 'fallback';
  return (
    <div className="stage" data-phase={phase} data-reduced={reduced || undefined}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>(front ? '#room-region' : '.desk-area')?.focus(); }}>{t('skipContent')}</a>
      <p className="sr" role="status" aria-live="polite">{say}</p>
      <div className="front" inert={!front}>
        {roomLayer && <div className="layer-room" aria-hidden="true"><RoomBoundary key={String(roomLayer)}><RoomLoader /></RoomBoundary></div>}
        <div className="layer-poster" data-on={showPoster} aria-hidden={!showPoster}><PosterImage /></div>
        {front && (
          <div className="front-ui" data-quiet={phase === 'focusingMonitor' || phase === 'returning'} inert={phase === 'focusingMonitor' || phase === 'returning'}>
            <SiteBar />
            <main id="main" className="front-main">
              <div id="room-region" tabIndex={-1} role="region" aria-label={t('roomRegion')}>
                {phase === 'poster' && <Hero />}
                {phase === 'loadingRoom' && <><Hero /><Loading /></>}
                {phase === 'fallback' && <Fallback />}
                {(phase === 'room' || phase === 'focusingMonitor' || phase === 'returning') && <RoomUi />}
              </div>
            </main>
          </div>
        )}
      </div>
      {desktop && (
        <div id={LAYER_ID} className="layer-desktop" data-on={phase === 'desktop'} inert={phase !== 'desktop'}>
          <Suspense fallback={<div className="desktop desktop-wait" />}><Desktop /></Suspense>
        </div>
      )}
      {toastText && <p className="toast" role="status">{toastText}</p>}
    </div>
  );
}
