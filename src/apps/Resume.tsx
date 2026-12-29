import { useState } from 'react';
import { ResumeDoc } from '../components/ResumeDoc';
import { profile } from '../content/profile';
import type { Lang } from '../content/types';
import { cvHref, withBase } from '../lib/paths';
import { useLang, useT } from '../lib/store';
import { Glyph } from '../components/icons';

export default function Resume() {
  const t = useT();
  const ui = useLang();
  const [picked, setPicked] = useState<Lang | null>(null);
  const lang = picked ?? ui;
  const file = profile.resumeFiles[lang];
  // Algunos navegadores móviles no incrustan PDF: ahí se muestra la versión HTML.
  const canEmbed = !!file && navigator.pdfViewerEnabled !== false;
  return (
    <div className="resume">
      <div className="resume-bar">
        <label>{t('resumeLang')}
          <select value={lang} onChange={(e) => setPicked(e.target.value as Lang)}><option value="es">Español</option><option value="en">English</option></select>
        </label>
        <a className="btn btn-quiet btn-s" href={file ? withBase(file) : cvHref(lang)} target="_blank" rel="noopener">{t('openApart')} <Glyph name="out" size={15} /><span className="sr">{t('newTab')}</span></a>
        {file && <a className="btn btn-s" href={withBase(file)} download>{t('download')}</a>}
        <a className={file ? 'btn btn-quiet btn-s' : 'btn btn-s'} href={`${cvHref(lang)}#print`} target="_blank" rel="noopener">{t('printSave')}<span className="sr">{t('newTab')}</span></a>
      </div>
      {canEmbed ? (
        <iframe title={t('pdfPreview')} src={withBase(file)} />
      ) : (
        <div className="resume-page" tabIndex={0} role="region" aria-label={t('resumeHtml')}><ResumeDoc lang={lang} /></div>
      )}
    </div>
  );
}
