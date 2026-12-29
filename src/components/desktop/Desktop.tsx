import { useEffect, useRef, useState } from 'react';
import { apps } from '../../apps/registry';
import { NamiBubble, useNamiDirector } from '../../assistant/Nami';
import { useNami } from '../../assistant/store';
import { NamiAvatar } from '../../assistant/Avatar';
import { leaveDesktop, openApp } from '../../lib/actions';
import { saveData, useMobile, usePageVisible, useReducedMotion } from '../../lib/hooks';
import { quickHref, withBase } from '../../lib/paths';
import { profile } from '../../content/profile';
import { useL, useLang, useSettings, useStage, useT, useUi, useWm } from '../../lib/store';
import { modeBounds, type WinMode } from '../../lib/wm';
import { AppIcon, CatMark } from '../icons';
import { Paw, Taskbar } from './Taskbar';
import { WindowFrame } from './Window';

function Wallpaper() {
  const video = useRef<HTMLVideoElement>(null);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const paused = useSettings((s) => s.backgroundPaused);
  const which = useSettings((s) => (s.catWallpaper ? s.wallpaper : 'studio'));
  const live = useStage((s) => s.phase === 'desktop');
  const sleeping = useUi((s) => s.sleeping);
  const mobile = useMobile();
  const [light] = useState(saveData);
  const animate = which === 'studio' && !reduced && !light && !mobile;
  const running = animate && live && visible && !paused && !sleeping;
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (running) void v.play().catch(() => undefined);
    else v.pause();
  }, [running]);
  const still = withBase(which === 'cat' ? 'assets/wallpaper/gato.webp' : 'assets/wallpaper/estudio.webp');
  return (
    <div className="wallpaper" aria-hidden="true" style={{ backgroundImage: `url(${still})` }}>
      {animate && <video ref={video} muted loop playsInline preload="none" src={withBase('assets/wallpaper/estudio.webm')} poster={still} tabIndex={-1} />}
    </div>
  );
}

function Sleep() {
  const t = useT();
  const lang = useLang();
  const [bye, setBye] = useState(true);
  const first = useRef<HTMLButtonElement>(null);
  const nami = useSettings((s) => s.nami);
  useEffect(() => {
    const id = setTimeout(() => setBye(false), 800);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!bye) first.current?.focus();
  }, [bye]);
  const wake = () => {
    useUi.getState().set({ sleeping: false });
    requestAnimationFrame(() => document.getElementById('start-button')?.focus());
  };
  return (
    <div
      className="sleep"
      role="dialog"
      aria-modal="true"
      aria-label={t('sleepTitle')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') wake();
        if (e.key === 'Tab') {
          const f = [...e.currentTarget.querySelectorAll<HTMLElement>('button, a')];
          const edge = e.shiftKey ? f[0] : f.at(-1);
          if (document.activeElement === edge) {
            e.preventDefault();
            (e.shiftKey ? f.at(-1) : f[0])?.focus();
          }
        }
      }}
    >
      {bye ? (
        <>
          {nami && <NamiAvatar mood="bye" size={160} />}
          <p>{t('sleepBye')}</p>
        </>
      ) : (
        <>
          <CatMark size={64} />
          <p>{t('sleepTitle')}</p>
          <div className="row">
            <button ref={first} type="button" className="btn" onClick={wake}>{t('backToDesktop')}</button>
            <button type="button" className="btn btn-quiet" onClick={leaveDesktop}>{t('backToStudio')}</button>
            <a className="btn btn-quiet" href={quickHref(lang)}>{t('quickView')}</a>
          </div>
        </>
      )}
    </div>
  );
}

export default function Desktop() {
  const t = useT();
  const l = useL();
  const lang = useLang();
  const mobile = useMobile();
  const areaRef = useRef<HTMLDivElement>(null);
  const area = useWm((s) => s.area);
  const wins = useWm((s) => s.wm.wins);
  const focused = useWm((s) => s.wm.focused);
  const [snap, setSnap] = useState<WinMode | null>(null);
  const sleeping = useUi((s) => s.sleeping);
  const pawPrints = useUi((s) => s.pawPrints);
  const showNami = useSettings((s) => s.nami);
  const bubble = useNami((s) => s.bubble);
  useNamiDirector();

  useEffect(() => {
    const el = areaRef.current!;
    const measure = () => {
      if (el.clientWidth && !window.matchMedia('(max-width: 759px)').matches) useWm.getState().setArea({ w: el.clientWidth, h: el.clientHeight });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);

  // El globo se ancla a la ilustración solo si ninguna ventana la cubre.
  const faceFree = !mobile && !wins.some((w) => !w.minimized && w.bounds.x + w.bounds.w > area.w * 0.58);
  const preview = snap && modeBounds(snap, { x: 0, y: 0, w: 0, h: 0 }, area);

  return (
    <div className="desktop" data-app-open={!!focused}>
      <div className="desktop-in" inert={sleeping}>
        <Wallpaper />
        <header className="strip">
          <p><b>{profile.name}</b><span>{l(profile.headline)}</span></p>
          <nav aria-label={t('mainNav')}>
            <button type="button" onClick={() => openApp('projects')}>{t('projects')}</button>
            <button type="button" onClick={() => openApp('resume')}>{t('cv')}</button>
            <a href={quickHref(lang)}>{t('quickView')}</a>
          </nav>
        </header>
        <main id="desk" className="desk-area" ref={areaRef} tabIndex={-1} aria-label={t('desktopRegion')}>
          <ul className="icons" aria-label={t('apps')} inert={mobile && !!focused}>
            {apps.map((a) => (
              <li key={a.id}>
                <button id={`icon-${a.id}`} type="button" className="desk-icon" onClick={() => openApp(a.id)}>
                  <AppIcon id={a.id} />
                  <span>{a.file}</span>
                </button>
              </li>
            ))}
          </ul>
          {pawPrints > 0 && (
            <div className="desk-paws" aria-hidden="true">
              {Array.from({ length: Math.min(pawPrints, 5) }, (_, i) => <span key={i} style={{ transform: `translate(${i * 34}px, ${i % 2 ? -12 : 6}px) rotate(${70 + i * 6}deg)` }}><Paw size={26} /></span>)}
            </div>
          )}
          {preview && <div className="snap" style={{ transform: `translate(${preview.x}px, ${preview.y}px)`, width: preview.w, height: preview.h }} aria-hidden="true" />}
          {wins.map((w) => <WindowFrame key={w.id} win={w} mobile={mobile} onSnap={setSnap} />)}
          {showNami && <NamiBubble anchor={faceFree && bubble ? 'wallpaper' : 'bar'} />}
        </main>
        <Taskbar mobile={mobile} />
      </div>
      {sleeping && <Sleep />}
    </div>
  );
}
