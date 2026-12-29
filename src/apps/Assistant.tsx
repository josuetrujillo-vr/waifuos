import { useEffect, useRef, useState } from 'react';
import { NamiAvatar } from '../assistant/Avatar';
import { answer, type ReplyAction } from '../assistant/intents';
import { useNami } from '../assistant/store';
import { projects } from '../content/projects';
import { openApp, openProject } from '../lib/actions';
import { useReducedMotion } from '../lib/hooks';
import { useLang, useSettings, useT } from '../lib/store';

export default function Assistant() {
  const t = useT();
  const lang = useLang();
  const chat = useNami((s) => s.chat);
  const mood = useNami((s) => s.mood);
  const suggestions = useSettings((s) => s.suggestions);
  const visible = useSettings((s) => s.nami);
  const still = useReducedMotion();
  const [q, setQ] = useState('');
  const log = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const { push, react } = useNami.getState();
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [chat]);

  const ask = (text: string) => {
    const clean = text.trim().slice(0, 200);
    if (!clean) return;
    const reply = answer(clean, lang);
    push({ from: 'you', text: clean });
    push({ from: 'nami', text: reply.text, reply });
    react(reply.mood, 3500);
    setQ('');
  };
  const showProject = () => {
    const p = projects[turn.current++ % projects.length]!;
    push({ from: 'you', text: t('chipProject') });
    const reply = answer(p.title[lang], lang);
    push({ from: 'nami', text: `${p.title[lang]}. ${p.summary[lang]}`, reply: { ...reply, actions: [{ type: 'project', slug: p.slug, label: lang === 'es' ? 'Ver ficha' : 'View details' }] } });
    react('joy', 3500);
  };
  const mute = () => {
    useSettings.getState().set({ suggestions: !suggestions });
    push({ from: 'nami', text: suggestions ? t('muted') : t('unmuted') });
  };
  const act = (a: ReplyAction) => (a.type === 'project' ? openProject(a.slug) : a.type === 'open' ? openApp(a.app) : mute());

  return (
    <div className="assistant">
      <div className="assistant-side">
        <NamiAvatar mood={mood} size={168} label={t('namiPortrait')} still={still} />
        <button type="button" className="btn btn-quiet btn-s" onClick={() => useSettings.getState().set({ nami: !visible })}>{visible ? t('hideNami') : t('showNami')}</button>
      </div>
      <div className="assistant-main">
        <div ref={log} className="chat" role="log" aria-label={t('assistantLog')} tabIndex={0}>
          <p data-from="nami">{t('assistantHello')}</p>
          {chat.map((c) => (
            <div key={c.id} data-from={c.from}>
              <p><span className="sr">{c.from === 'you' ? t('you') : 'Nami'}: </span>{c.text}</p>
              {c.reply && c.reply.actions.length > 0 && <div className="row">{c.reply.actions.map((a) => <button key={a.label} type="button" className="btn btn-quiet btn-s" onClick={() => act(a)}>{a.label}</button>)}</div>}
            </div>
          ))}
        </div>
        <div className="chips-row">
          <button type="button" onClick={showProject}>{t('chipProject')}</button>
          <button type="button" onClick={() => ask(t('chipTech'))}>{t('chipTech')}</button>
          <button type="button" onClick={() => openApp('resume')}>{t('chipCv')}</button>
          <button type="button" onClick={() => openApp('contact')}>{t('chipContact')}</button>
          <button type="button" onClick={mute}>{suggestions ? t('chipMute') : t('chipUnmute')}</button>
        </div>
        <form className="row nowrap" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
          <input value={q} maxLength={200} aria-label={t('askNami')} placeholder={t('askNami')} onChange={(e) => setQ(e.target.value)} />
          <button type="submit" className="btn">{t('send')}</button>
        </form>
      </div>
    </div>
  );
}
