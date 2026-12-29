import { useRef, useState } from 'react';
import { profile } from '../content/profile';
import { openApp } from '../lib/actions';
import { useT } from '../lib/store';
import { Glyph } from '../components/icons';

export default function Contact() {
  const t = useT();
  const { email, github, linkedin } = profile.contact;
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const field = useRef<HTMLInputElement>(null);
  if (!email && !github && !linkedin)
    return (
      <div className="pad"><p>{t('noContact')}</p><button type="button" className="btn" onClick={() => openApp('resume')}>{t('openCv')}</button></div>
    );
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email!);
      setState('ok');
    } catch {
      setState('fail');
      field.current?.select();
    }
  };
  return (
    <div className="pad contact">
      <h3 className="display">{t('contactIntro')}</h3>
      {email && (
        <div className="contact-mail">
          <label htmlFor="contact-email">{t('email')}</label>
          <div className="row nowrap">
            <input id="contact-email" ref={field} readOnly value={email} onFocus={(e) => e.target.select()} />
            <button type="button" className="btn btn-quiet" onClick={copy}>{t('copy')}</button>
          </div>
          <p role="status" className="status-line">{state === 'ok' ? t('copied') : state === 'fail' ? t('copyFail') : ''}</p>
          <a className="btn" href={`mailto:${email}?subject=${encodeURIComponent(t('mailSubject'))}`}>{t('writeEmail')}</a>
        </div>
      )}
      <ul className="profiles">
        {[['GitHub', github], ['LinkedIn', linkedin]].map(([name, url]) =>
          url ? (
            <li key={name}><b>{name}</b><a href={url} target="_blank" rel="noopener noreferrer">{url.replace('https://', '')} <Glyph name="out" size={15} /><span className="sr">{t('newTab')}</span></a></li>
          ) : null,
        )}
      </ul>
    </div>
  );
}
