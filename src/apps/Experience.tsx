import { useState } from 'react';
import { experience } from '../content/experience';
import type { ExperienceEntry } from '../content/types';
import { openProject } from '../lib/actions';
import { useL, useT, useWm } from '../lib/store';
import { Tabs } from './Tabs';

function Entry({ e, initial }: { e: ExperienceEntry; initial: boolean }) {
  const t = useT();
  const l = useL();
  const [open, setOpen] = useState(initial);
  const empty = !e.duties.length && !e.tools.length && !e.project;
  return (
    <li className="entry" data-open={open}>
      <button type="button" aria-expanded={open} aria-controls={`entry-${e.id}`} onClick={() => setOpen(!open)}>
        <span className="period">{e.period ? l(e.period) : t('noDate')}</span>
        <b>{l(e.title)}</b>
        <span className="muted">{e.org}</span>
      </button>
      <div id={`entry-${e.id}`} hidden={!open} className="entry-body">
        {empty && <p className="muted">{t('noDetail')}</p>}
        {e.duties.length > 0 && <ul>{e.duties.map((d) => <li key={d.en}>{l(d)}</li>)}</ul>}
        {e.tools.length > 0 && <ul className="chips" aria-label={t('tools')}>{e.tools.map((x) => <li key={x}>{x}</li>)}</ul>}
        {e.project && <button type="button" className="link-btn" onClick={() => openProject(e.project!)}>{t('relatedProject')}</button>}
      </div>
    </li>
  );
}

export default function Experience() {
  const t = useT();
  const section = useWm((s) => s.params.section) ?? 'work';
  const list = (k: ExperienceEntry['kind']) => experience.filter((e) => e.kind === k);
  return (
    <div className="pad">
      <Tabs id="exp" value={section} onChange={(v) => useWm.getState().setParams({ section: v as 'work' | 'education' })} tabs={[['work', t('work')], ['education', t('education')]]}>
        {section === 'work' ? (
          <ol className="timeline" key="work">{list('work').map((e, i) => <Entry key={e.id} e={e} initial={i === 0} />)}</ol>
        ) : (
          <div key="education">
            <ol className="timeline">{list('education').map((e, i) => <Entry key={e.id} e={e} initial={i === 0} />)}</ol>
            <h3 className="sub">{t('certifications')}</h3>
            <ol className="timeline">{list('certification').map((e) => <Entry key={e.id} e={e} initial={false} />)}</ol>
          </div>
        )}
      </Tabs>
    </div>
  );
}
