import { experience } from '../content/experience';
import { profile } from '../content/profile';
import { projects } from '../content/projects';
import { skillGroups, skills } from '../content/skills';
import type { Lang } from '../content/types';
import { ui } from '../content/ui';

/** El mismo CV para la app, la página imprimible y el PDF que genera el navegador. */
export function ResumeDoc({ lang }: { lang: Lang }) {
  const t = ui[lang];
  const list = (k: 'work' | 'education' | 'certification') => experience.filter((e) => e.kind === k);
  const { email, github, linkedin } = profile.contact;
  return (
    <article className="cv" lang={lang}>
      <header>
        <h1>{profile.name}</h1>
        <p className="cv-role">{profile.headline[lang]}</p>
        <p className="cv-contact">
          {profile.location[lang]}
          {email && <> · <a href={`mailto:${email}`}>{email}</a></>}
          {github && <> · <a href={github}>{github.replace('https://', '')}</a></>}
          {linkedin && <> · <a href={linkedin}>{linkedin.replace('https://', '')}</a></>}
        </p>
      </header>
      <p>{profile.bio[lang]} {profile.languages[lang]}.</p>
      <h2>{t.work}</h2>
      {list('work').map((e) => (
        <section key={e.id} className="cv-item">
          <h3>{e.title[lang]} · {e.org}</h3>
          {e.period && <p className="cv-when">{e.period[lang]}</p>}
          <ul>{e.duties.map((d) => <li key={d.en}>{d[lang]}</li>)}</ul>
        </section>
      ))}
      <h2>{t.projects}</h2>
      {projects.filter((p) => p.published).slice(0, 5).map((p) => (
        <section key={p.slug} className="cv-item">
          <h3>{p.title[lang]}</h3>
          <p>{p.summary[lang]} <span className="cv-stack">{p.stack.join(', ')}.</span></p>
          {p.links[0] && <p><a href={p.links[0].url}>{p.links[0].url.replace('https://', '')}</a></p>}
        </section>
      ))}
      <h2>{lang === 'es' ? 'Habilidades' : 'Skills'}</h2>
      <ul className="cv-skills">
        {skillGroups.filter((g) => g.id !== 'learning').map((g) => (
          <li key={g.id}><b>{g.label[lang]}:</b> {skills.filter((s) => s.group === g.id).map((s) => s.name).join(', ')}</li>
        ))}
      </ul>
      <h2>{t.education}</h2>
      {[...list('education'), ...list('certification')].map((e) => (
        <p key={e.id} className="cv-line"><b>{e.title[lang]}</b> · {e.org}{e.period ? ` · ${e.period[lang]}` : ''}</p>
      ))}
    </article>
  );
}
