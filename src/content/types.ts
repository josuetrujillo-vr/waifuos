export type Lang = 'es' | 'en';
export type Localized = Record<Lang, string>;

/** Estado real del trabajo, para no confundir prototipos con productos terminados. */
export type ProjectStatus = 'live' | 'done' | 'prototype' | 'concept';

export interface FlowNode {
  id: string;
  label: Localized;
  x: number;
  y: number;
  tone?: 'coral' | 'mint' | 'amber';
}
export interface FlowEdge {
  from: string;
  to: string;
  label?: Localized;
}
export interface Flow {
  alt: Localized;
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export interface Project {
  slug: string;
  /** false = borrador: solo se muestra con SHOW_DRAFTS=1. */
  published: boolean;
  title: Localized;
  summary: Localized;
  status: ProjectStatus;
  period: string | null;
  context: Localized | null;
  stack: string[];
  problem: Localized;
  contribution: Localized;
  architecture: Localized;
  decisions: Localized[];
  result: Localized;
  limits: Localized | null;
  flow: Flow | null;
  demo: 'approval' | 'attendance' | 'career' | null;
  links: { label: Localized; url: string }[];
}

export interface ExperienceEntry {
  id: string;
  published: boolean;
  kind: 'work' | 'education' | 'certification';
  title: Localized;
  org: string;
  period: Localized | null;
  duties: Localized[];
  tools: string[];
  project: string | null;
}

export type SkillGroupId = 'erp' | 'frontend' | 'backend' | 'infra' | 'learning';
export interface Skill {
  name: string;
  group: SkillGroupId;
  /** Slugs de proyectos o ids de experiencia que lo respaldan. Vacío = interés. */
  evidence: string[];
  note?: Localized;
}
