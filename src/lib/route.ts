import { projectBySlug } from '../content/projects';
import { experienceById } from '../content/experience';
import { skillGroups } from '../content/skills';
import type { SkillGroupId } from '../content/types';
import { isAppId, type AppId } from './wm';

export type ExperienceSection = 'work' | 'education';
export interface Route {
  view: 'home' | 'desktop';
  app: AppId | null;
  project: string | null;
  section: ExperienceSection | null;
  entry: string | null;
  group: SkillGroupId | null;
}
export const homeRoute: Route = { view: 'home', app: null, project: null, section: null, entry: null, group: null };

/** Lee el hash y descarta cualquier valor que no exista en el contenido. */
export function parseHash(hash: string): Route {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const app = p.get('app');
  if (!isAppId(app)) return p.get('view') === 'desktop' ? { ...homeRoute, view: 'desktop' } : homeRoute;
  const section = p.get('section');
  const group = p.get('group');
  return {
    view: 'desktop',
    app,
    project: app === 'projects' ? (projectBySlug(p.get('project'))?.slug ?? null) : null,
    section: app === 'experience' && (section === 'work' || section === 'education') ? section : null,
    entry: app === 'experience' ? (experienceById(p.get('entry') ?? '')?.id ?? null) : null,
    group: app === 'skills' ? (skillGroups.find((g) => g.id === group)?.id ?? null) : null,
  };
}

export function buildHash(r: Partial<Route>): string {
  if (!r.app) return r.view === 'desktop' ? '#view=desktop' : '';
  const p = new URLSearchParams({ app: r.app });
  if (r.app === 'projects' && r.project) p.set('project', r.project);
  if (r.app === 'experience' && r.section) p.set('section', r.section);
  if (r.app === 'skills' && r.group) p.set('group', r.group);
  return `#${p}`;
}
