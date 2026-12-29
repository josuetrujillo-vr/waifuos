import { lazy, Suspense, useEffect, useRef, type ComponentType } from 'react';
import { normalize } from '../assistant/intents';
import { FlowDiagram } from '../components/Flow';
import { Glyph } from '../components/icons';
import { allStacks, projectBySlug, projects } from '../content/projects';
import type { Project, ProjectStatus } from '../content/types';
import { openProject } from '../lib/actions';
import { useL, useLang, useT, useWm } from '../lib/store';
import { useProjectFilter } from './filter';

const Attendance = lazy(() => import('./demos/Attendance'));
const drafts = __DRAFTS__ ? import.meta.glob<{ default: ComponentType }>('../drafts/*.tsx') : {};
const draft = (name: string) => {
  const load = drafts[`../drafts/${name}.tsx`];
  return load ? lazy(load) : null;
};
const Approval = draft('Approval');
const Career = draft('Career');

function Demo({ kind }: { kind: NonNullable<Project['demo']> }) {
  const t = useT();
  const C = kind === 'attendance' ? Attendance : kind === 'approval' ? Approval : Career;
  if (!C) return null;
  return (
    <section className="demo">
      <h4>{t('tryIt')} <span className="tag tag-amber">{t('fictional')}</span></h4>
      <Suspense fallback={<p className="muted">{t('loadingApp')}</p>}><C /></Suspense>
    </section>
  );
}

function Detail({ p }: { p: Project }) {
  const t = useT();
  const l = useL();
  const lang = useLang();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: 0 });
  }, [p.slug]);
  return (
    <article ref={ref} className="detail" aria-labelledby={`title-${p.slug}`} tabIndex={-1}>
      <button type="button" className="btn btn-quiet btn-s only-narrow" onClick={() => { useWm.getState().setParams({ project: null }); requestAnimationFrame(() => document.getElementById(`pick-${p.slug}`)?.focus()); }}>
        <Glyph name="back" size={16} /> {t('backToList')}
      </button>
      <p className="meta">
        <span className="tag" data-status={p.status}>{t(`st_${p.status}`)}</span>
        {!p.published && <span className="tag tag-amber">{t('draft')}</span>}
        {[p.context?.[lang], p.period].filter(Boolean).join(' · ')}
      </p>
      <h3 id={`title-${p.slug}`} className="display">{l(p.title)}</h3>
      <p className="lead">{l(p.summary)}</p>
      <ul className="chips" aria-label={t('tech')}>{p.stack.map((s) => <li key={s}>{s}</li>)}</ul>
      {p.links.length > 0 && (
        <p className="row">
          {p.links.map((k, i) => (
            <a key={k.url} className={i ? 'btn btn-quiet' : 'btn'} href={k.url} target="_blank" rel="noopener noreferrer">
              {l(k.label)} <Glyph name="out" size={16} /><span className="sr">{t('newTab')}</span>
            </a>
          ))}
        </p>
      )}
      {p.flow && <FlowDiagram flow={p.flow} lang={lang} id={p.slug} />}
      <dl className="case">
        <div><dt>{t('problem')}</dt><dd>{l(p.problem)}</dd></div>
        <div><dt>{t('contribution')}</dt><dd>{l(p.contribution)}</dd></div>
        <div><dt>{t('architecture')}</dt><dd>{l(p.architecture)}</dd></div>
        <div><dt>{t('decisions')}</dt><dd><ul>{p.decisions.map((d) => <li key={d.en}>{l(d)}</li>)}</ul></dd></div>
        <div><dt>{t('result')}</dt><dd>{l(p.result)}</dd></div>
        {p.limits && <div><dt>{t('limits')}</dt><dd>{l(p.limits)}</dd></div>}
      </dl>
      {p.demo && <Demo kind={p.demo} />}
      {!p.links.length && <p className="note">{t('noPublicLinks')}</p>}
    </article>
  );
}

export default function Projects() {
  const t = useT();
  const l = useL();
  const slug = useWm((s) => s.params.project);
  const { query, tech, status } = useProjectFilter();
  const set = useProjectFilter.setState;
  const current = projectBySlug(slug);
  const n = normalize(query);
  const list = projects.filter(
    (p) =>
      (!n || [p.title.es, p.title.en, ...p.stack].some((x) => normalize(x).includes(n))) &&
      (!tech || p.stack.includes(tech)) &&
      (!status || p.status === status),
  );
  const statuses = [...new Set(projects.map((p) => p.status))] as ProjectStatus[];
  const dirty = !!(query || tech || status);
  return (
    <div className="projects" data-detail={!!current}>
      <div className="projects-list">
        <div className="filters">
          <label className="search">
            <Glyph name="search" size={18} />
            <input type="search" aria-label={t('searchProjects')} placeholder={t('searchProjects')} value={query} onChange={(e) => set({ query: e.target.value })} />
          </label>
          <div className="filter-row">
            <label>{t('tech')}
              <select value={tech} onChange={(e) => set({ tech: e.target.value })}>
                <option value="">{t('all')}</option>
                {allStacks.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>{t('status')}
              <select value={status} onChange={(e) => set({ status: e.target.value })}>
                <option value="">{t('allStatus')}</option>
                {statuses.map((s) => <option key={s} value={s}>{t(`st_${s}`)}</option>)}
              </select>
            </label>
          </div>
          <p className="count" role="status">
            {list.length} {list.length === 1 ? t('oneProject') : t('projectCount')}
            {dirty && <button type="button" className="link-btn" onClick={() => set({ query: '', tech: '', status: '' })}>{t('clearFilters')}</button>}
          </p>
        </div>
        {list.length ? (
          <ul className="picks">
            {list.map((p) => (
              <li key={p.slug}>
                <button id={`pick-${p.slug}`} type="button" aria-current={p.slug === current?.slug || undefined} onClick={() => openProject(p.slug)}>
                  <b>{l(p.title)}</b>
                  <small>{p.stack.slice(0, 3).join(' · ')}</small>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="none">{t('noMatches')}</p>
        )}
      </div>
      {current ? <Detail p={current} /> : <div className="detail detail-empty"><p>{t('chooseProject')}</p></div>}
    </div>
  );
}
