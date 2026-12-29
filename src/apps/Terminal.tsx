import { useEffect, useRef, useState } from 'react';
import { ui } from '../content/ui';
import { openApp, openProject, pawTrail } from '../lib/actions';
import { music } from '../lib/audio';
import { useSettings, useT } from '../lib/store';
import { complete, MAX_HISTORY, MAX_INPUT, MAX_LINES, run, type TermEffect } from '../lib/terminal';
import { useNami } from '../assistant/store';

interface Line { id: number; text: string; kind: 'in' | 'out' | 'err' }
const PROMPT = 'josue@waifuos:~$';

function apply(e: TermEffect) {
  switch (e.type) {
    case 'open': return openApp(e.app);
    case 'project': return openProject(e.slug);
    case 'music': return e.play ? void music.play() : music.pause();
    case 'theme': return useSettings.getState().set({ theme: e.theme });
    case 'lang': return useSettings.getState().set({ lang: e.lang });
    case 'easteregg':
      pawTrail();
      useNami.getState().react('joy', 5000);
      useNami.getState().say({ key: 'egg', text: { es: 'Ese gato siempre pasa cuando nadie mira.', en: 'That cat always walks by when nobody is looking.' }, priority: 'action', spontaneous: false, mood: 'joy' });
  }
}

export default function Terminal() {
  const t = useT();
  const next = useRef(1);
  const [lines, setLines] = useState<Line[]>(() => [{ id: 0, text: ui[useSettings.getState().lang].termWelcome, kind: 'out' }]);
  const [value, setValue] = useState('');
  const history = useRef<string[]>([]);
  const at = useRef(0);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [lines]);

  const print = (items: Omit<Line, 'id'>[]) => setLines((p) => [...p, ...items.map((i) => ({ ...i, id: next.current++ }))].slice(-MAX_LINES));
  const submit = () => {
    const raw = value.slice(0, MAX_INPUT);
    setValue('');
    if (raw.trim()) history.current = [...history.current, raw].slice(-MAX_HISTORY);
    at.current = history.current.length;
    const r = run(raw, useSettings.getState().lang);
    if (r.effect?.type === 'clear') return setLines([]);
    print([{ text: `${PROMPT} ${raw}`, kind: 'in' }, ...r.lines.map((text) => ({ text, kind: r.error ? ('err' as const) : ('out' as const) }))]);
    if (r.effect) apply(r.effect);
  };
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') submit();
    else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    } else if (e.key === 'Tab' && !e.shiftKey && value.trim()) {
      const c = complete(value);
      if (c.value === value && !c.options.length) return;
      e.preventDefault();
      setValue(c.value);
      if (c.options.length) print([{ text: c.options.join('  '), kind: 'out' }]);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      at.current = Math.min(history.current.length, Math.max(0, at.current + (e.key === 'ArrowUp' ? -1 : 1)));
      setValue(history.current[at.current] ?? '');
    }
  };
  return (
    <div className="term" onClick={() => !window.getSelection()?.toString() && input.current?.focus()}>
      <div ref={log} className="term-log" role="log" aria-label={t('termLog')} tabIndex={0}>
        {lines.map((x) => <pre key={x.id} data-kind={x.kind}>{x.text || ' '}</pre>)}
      </div>
      <label className="term-in">
        <span aria-hidden="true">{PROMPT}</span>
        <input ref={input} value={value} maxLength={MAX_INPUT} aria-label={t('termInput')} autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" onChange={(e) => setValue(e.target.value)} onKeyDown={onKey} />
      </label>
    </div>
  );
}
