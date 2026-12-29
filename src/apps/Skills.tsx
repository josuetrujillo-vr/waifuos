import { useState } from 'react';
import { experienceById } from '../content/experience';
import { projectBySlug } from '../content/projects';
import { skillGroups, skillLabel, skills } from '../content/skills';
import { openApp, openProject } from '../lib/actions';
import { useL, useLang, useT, useWm } from '../lib/store';
import type { SkillGroupId } from '../content/types';

export default function Skills() {
  const t = useT();
  const l = useL();
  const lang = useLang();
  const group = useWm((s) => s.params.group);
  const [open, setOpen] = useState<string | null>(null);
  const shown = skillGroups.filter((g) => !group || g.id === group);
  return (
    <div className="pad skills">
      <div className="skills-head">
        <p className="muted">{t('skillsHint')}</p>
        <label>{t('area')}
          <select value={group ?? ''} onChange={(e) => useWm.getState().setParams({ group: (e.target.value || null) as SkillGroupId | null })}>
            <option value="">{t('allAreas')}</option>
            {skillGroups.map((g) => <option key={g.id} value={g.id}>{l(g.label)}</option>)}
          </select>
        </label>
      </div>
      {shown.map((g) => (
        <section key={g.id} className="skill-group">
          <h3>{l(g.label)}</h3>
          <ul>
            {skills.filter((s) => s.group === g.id).map((s) => {
              const isOpen = open === s.name;
              const works = s.evidence.map((e) => projectBySlug(e)).filter((x) => !!x);
              const other = s.evidence.map((e) => experienceById(e)).filter((x) => !!x);
              return (
                <li key={s.name} data-open={isOpen}>
                  <button type="button" className="skill" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.name)}>
                    <b>{skillLabel(s, lang)}</b>
                    <small>{works.length ? `${works.length} ${works.length === 1 ? t('oneProject') : t('nProjects')}` : g.id === 'learning' ? t('interest') : ''}</small>
                  </button>
                  {isOpen && (
                    <div className="evidence">
                      {s.note && <p>{l(s.note)}</p>}
                      {works.map((p) => (
                        <button key={p.slug} type="button" className="link-btn" onClick={() => openProject(p.slug)}>{l(p.title)}</button>
                      ))}
                      {other.map((e) => (
                        <button key={e.id} type="button" className="link-btn" onClick={() => openApp('experience', { section: e.kind === 'work' ? 'work' : 'education' })}>{l(e.title)}</button>
                      ))}
                      {!works.length && !other.length && <p className="muted">{t('noEvidence')}</p>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
