import { useCallback, useMemo, useRef, useState } from 'react';
import { apps } from '../../apps/registry';
import { normalize } from '../../assistant/intents';
import { allStacks, projects } from '../../content/projects';
import { leaveDesktop, openApp, openProject } from '../../lib/actions';
import { useDismiss } from '../../lib/hooks';
import { useL, useSettings, useStage, useT, useUi } from '../../lib/store';
import { AppIcon, CatMark, Glyph } from '../icons';
import { useProjectFilter } from '../../apps/filter';

interface Hit { key: string; label: string; meta: string; icon: React.ReactNode; run: () => void }

export function StartMenu() {
  const t = useT();
  const l = useL();
  const ref = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const nami = useSettings((s) => s.nami);
  const roomReady = useStage((s) => s.roomReady);
  const close = useCallback(() => useUi.getState().set({ startOpen: false }), []);
  useDismiss(true, close, ref, '#start-button');

  const hits = useMemo<Hit[]>(() => {
    const n = normalize(q);
    const match = (...s: string[]) => !n || s.some((x) => normalize(x).includes(n));
    const a: Hit[] = apps
      .filter((x) => match(x.file, l(x.label)))
      .map((x) => ({ key: x.id, label: x.file, meta: l(x.label), icon: <AppIcon id={x.id} size={30} />, run: () => openApp(x.id) }));
    if (!n) return a;
    const p: Hit[] = projects
      .filter((x) => match(x.title.es, x.title.en, x.slug, ...x.stack))
      .map((x) => ({ key: `p-${x.slug}`, label: l(x.title), meta: x.stack.slice(0, 3).join(' · '), icon: <AppIcon id="projects" size={30} />, run: () => openProject(x.slug) }));
    const s: Hit[] = allStacks
      .filter((x) => match(x))
      .map((x) => ({
        key: `t-${x}`,
        label: x,
        meta: t('tech'),
        icon: <AppIcon id="skills" size={30} />,
        run: () => {
          useProjectFilter.setState({ query: '', tech: x, status: '' });
          openApp('projects', { project: null });
        },
      }));
    return [...a, ...s, ...p].slice(0, 12);
  }, [q, l, t]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (hits.length) setSel((s) => (s + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length);
    } else if (e.key === 'Enter' && hits[sel]) {
      e.preventDefault();
      hits[sel].run();
    }
  };

  return (
    <div ref={ref} className="start" role="dialog" aria-label={t('start')} data-transient>
      <div className="start-head">
        <CatMark size={26} />
        <label className="search">
          <Glyph name="search" size={18} />
          <input
            autoFocus
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="start-list"
            aria-activedescendant={hits[sel] ? `hit-${hits[sel].key}` : undefined}
            aria-label={t('startSearch')}
            placeholder={t('startSearch')}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={onKey}
          />
        </label>
      </div>
      <ul id="start-list" className="start-list" role="listbox" aria-label={t('startResults')}>
        {hits.map((h, i) => (
          <li key={h.key} id={`hit-${h.key}`} role="option" aria-selected={i === sel} onPointerMove={() => setSel(i)} onClick={h.run}>
            {h.icon}
            <span>
              <b>{h.label}</b>
              <small>{h.meta}</small>
            </span>
          </li>
        ))}
      </ul>
      {!hits.length && <p className="start-none" role="status">{t('noResults')}</p>}
      <div className="start-foot">
        <button type="button" className="btn btn-quiet btn-s" onClick={() => useSettings.getState().set({ nami: !nami })}>
          {nami ? t('hideNami') : t('showNami')}
        </button>
        <button type="button" className="btn btn-quiet btn-s" onClick={leaveDesktop}>
          <Glyph name="door" size={16} />
          {roomReady ? t('backToStudio') : t('goToRoom')}
        </button>
        <button type="button" className="btn btn-quiet btn-s" onClick={() => useUi.getState().set({ startOpen: false, sleeping: true })}>
          <Glyph name="power" size={16} />
          {t('power')}
        </button>
      </div>
    </div>
  );
}
