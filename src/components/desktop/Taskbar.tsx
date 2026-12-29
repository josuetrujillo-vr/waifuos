import { useCallback, useRef, useState } from 'react';
import { appDef } from '../../apps/registry';
import { NamiButton } from '../../assistant/Nami';
import { leaveDesktop, openApp } from '../../lib/actions';
import { music, tracks, useMusic } from '../../lib/audio';
import { useClock, useDismiss } from '../../lib/hooks';
import { useL, useLang, useSettings, useStage, useT, useUi, useWm } from '../../lib/store';
import { AppIcon, CatMark, Glyph } from '../icons';
import { Range, SettingsPanel, Toggle } from './SettingsPanel';
import { StartMenu } from './StartMenu';

function SoundPanel({ close }: { close: () => void }) {
  const t = useT();
  const l = useL();
  const ref = useRef<HTMLDivElement>(null);
  const status = useMusic((s) => s.status);
  const index = useMusic((s) => s.index);
  useDismiss(true, close, ref, '#sound-button');
  const playing = status === 'playing' || status === 'loading';
  return (
    <div ref={ref} className="panel sound" role="dialog" aria-label={t('sound')} data-transient>
      <div className="sound-now">
        <button type="button" className="icon-btn round" aria-label={playing ? t('pause') : t('play')} onClick={() => music.toggle()}>
          <Glyph name={playing ? 'pause' : 'play'} />
        </button>
        <button type="button" className="link-btn" onClick={() => { close(); openApp('music'); }}>{l(tracks[index]!.title)}</button>
      </div>
      <Toggle k="muted" label={t('muteAll')} />
      <Range k="volume" label={t('musicVolume')} />
      <Toggle k="ambient" label={t('ambientSound')} />
      <Range k="ambientVolume" label={t('ambientVolume')} />
    </div>
  );
}

function Recents() {
  const t = useT();
  const l = useL();
  const ref = useRef<HTMLDivElement>(null);
  const wins = useWm((s) => s.wm.wins);
  const close = useCallback(() => useUi.getState().set({ recentsOpen: false }), []);
  useDismiss(true, close, ref, '#recents-button');
  return (
    <div ref={ref} className="panel recents" role="dialog" aria-label={t('recents')} data-transient>
      {!wins.length && <p className="note">{t('noRecents')}</p>}
      {[...wins].sort((a, b) => b.z - a.z).map((w, i) => (
        <button key={w.id} type="button" autoFocus={i === 0} className="recent" onClick={() => { close(); useWm.getState().focus(w.id); }}>
          <AppIcon id={w.id} size={30} />
          <span><b>{appDef(w.id).file}</b><small>{l(appDef(w.id).label)}</small></span>
        </button>
      ))}
    </div>
  );
}

export function Taskbar({ mobile }: { mobile: boolean }) {
  const t = useT();
  const lang = useLang();
  const now = useClock();
  const wins = useWm((s) => s.wm.wins);
  const focused = useWm((s) => s.wm.focused);
  const { startOpen, settingsOpen, recentsOpen, paws } = useUi();
  // El escritorio sigue montado en la habitación, que tiene su propio panel de ajustes.
  const visible = useStage((st) => st.phase === 'desktop');
  const [sound, setSound] = useState(false);
  const muted = useSettings((s) => s.muted);
  const closeSound = useCallback(() => setSound(false), []);
  const set = useUi.getState().set;

  return (
    <>
      {startOpen && <StartMenu />}
      {visible && settingsOpen && <SettingsPanel />}
      {recentsOpen && <Recents />}
      {sound && <SoundPanel close={closeSound} />}
      <nav className="taskbar" aria-label={t('taskbar')}>
        <button id="start-button" type="button" className="start-btn" aria-haspopup="dialog" aria-expanded={startOpen} onClick={() => set({ startOpen: !startOpen, settingsOpen: false, recentsOpen: false })}>
          <CatMark size={26} />
          <span>{t('start')}</span>
        </button>
        {mobile ? (
          <button id="recents-button" type="button" className="icon-btn" aria-label={t('recents')} aria-haspopup="dialog" aria-expanded={recentsOpen} onClick={() => set({ recentsOpen: !recentsOpen, startOpen: false })}>
            <Glyph name="apps" />
          </button>
        ) : (
          <ul className="tasks">
            {wins.map((w) => (
              <li key={w.id}>
                <button
                  type="button"
                  className="task"
                  id={`task-${w.id}`}
                  aria-pressed={focused === w.id}
                  data-min={w.minimized}
                  title={appDef(w.id).file}
                  onClick={() => (focused === w.id ? useWm.getState().minimize(w.id) : useWm.getState().focus(w.id))}
                >
                  <AppIcon id={w.id} size={24} />
                  <span>{appDef(w.id).file}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {paws > 0 && <PawTrail key={paws} />}
        <div className="tray">
          <button type="button" className="tray-room" onClick={leaveDesktop} aria-label={t('backToRoom')} title={t('backToRoom')}>
            <Glyph name="door" />
            <span>{mobile ? '' : t('backToRoom')}</span>
          </button>
          <button id="sound-button" type="button" className="icon-btn" aria-label={t('sound')} aria-haspopup="dialog" aria-expanded={sound} onClick={() => setSound((v) => !v)}>
            <Glyph name={muted ? 'mute' : 'sound'} />
          </button>
          <button type="button" className="icon-btn lang-btn" lang={lang === 'es' ? 'en' : 'es'} aria-label={t('langSwitch')} title={t('langSwitch')} onClick={() => useSettings.getState().set({ lang: lang === 'es' ? 'en' : 'es' })}>
            {lang === 'es' ? 'ES' : 'EN'}
          </button>
          {now && (
            <time className="clock" dateTime={now.toISOString()} aria-label={t('localTime')}>
              {new Intl.DateTimeFormat(lang === 'es' ? 'es-MX' : 'en-US', { hour: 'numeric', minute: '2-digit' }).format(now)}
            </time>
          )}
          <button id="settings-button" type="button" className="icon-btn" aria-label={t('settings')} aria-haspopup="dialog" aria-expanded={settingsOpen} onClick={() => set({ settingsOpen: !settingsOpen, startOpen: false })}>
            <Glyph name="gear" />
          </button>
          <NamiButton />
        </div>
      </nav>
    </>
  );
}

export function Paw({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <ellipse cx="8" cy="11" rx="3.600" ry="3" />
      <ellipse cx="3.200" cy="7.400" rx="1.400" ry="1.900" />
      <ellipse cx="6.300" cy="4.200" rx="1.400" ry="2" />
      <ellipse cx="9.700" cy="4.200" rx="1.400" ry="2" />
      <ellipse cx="12.800" cy="7.400" rx="1.400" ry="1.900" />
    </svg>
  );
}
function PawTrail() {
  return (
    <div className="paws" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} style={{ left: `${4 + i * 6.8}%`, top: i % 2 ? '18%' : '54%', animationDelay: `${i * 0.24}s` }}><Paw /></span>
      ))}
    </div>
  );
}
