import type { Localized, Skill, SkillGroupId } from './types';

export const skillGroups: { id: SkillGroupId; label: Localized }[] = [
  { id: 'erp', label: { es: 'Aplicaciones empresariales', en: 'Business applications' } },
  { id: 'frontend', label: { es: 'Frontend', en: 'Frontend' } },
  { id: 'backend', label: { es: 'Backend y datos', en: 'Backend and data' } },
  { id: 'infra', label: { es: 'Infraestructura', en: 'Infrastructure' } },
  { id: 'learning', label: { es: 'Aprendiendo', en: 'Learning' } },
];

export const skills: Skill[] = [
  { name: 'Odoo', group: 'erp', evidence: ['odoo-plm-kicad', 'mole'] },
  { name: 'KiCad', group: 'erp', evidence: ['odoo-plm-kicad'] },
  { name: 'Astro', group: 'frontend', evidence: ['portal-utr', 'portafolio'] },
  { name: 'React', group: 'frontend', evidence: ['qrono', 'portal-utr', 'portafolio'] },
  { name: 'TypeScript', group: 'frontend', evidence: ['qrono', 'portafolio'] },
  { name: 'JavaScript', group: 'frontend', evidence: ['portal-utr', 'gestion-juridica', 'vr-shooter'] },
  { name: 'Tailwind CSS', group: 'frontend', evidence: ['portal-utr'] },
  { name: 'Python', group: 'backend', evidence: ['odoo-plm-kicad', 'mole'] },
  { name: 'PostgreSQL', group: 'backend', evidence: ['qrono', 'odoo-plm-kicad', 'mole'] },
  { name: 'PHP', group: 'backend', evidence: ['gestion-juridica'] },
  { name: 'SQL Server', group: 'backend', evidence: ['gestion-juridica'] },
  { name: 'Docker', group: 'infra', evidence: ['odoo-plm-kicad'] },
  {
    name: 'Linux',
    group: 'infra',
    evidence: [],
    note: { es: 'Administración de MySQL en máquinas virtuales con CentOS 7.', en: 'Running MySQL on CentOS 7 virtual machines.' },
  },
  {
    name: 'Git',
    group: 'infra',
    evidence: ['cert-github'],
    note: { es: 'Curso GitHub Foundations y repositorios públicos.', en: 'GitHub Foundations course and public repositories.' },
  },
  { name: 'DevOps', group: 'learning', evidence: [], note: { es: 'Interés, todavía sin un proyecto que lo demuestre.', en: 'An interest, with no project to show for it yet.' } },
  { name: 'Ciberseguridad', group: 'learning', evidence: [], note: { es: 'Interés, todavía sin un proyecto que lo demuestre.', en: 'An interest, with no project to show for it yet.' } },
];

export const skillLabel = (s: Skill, lang: 'es' | 'en') => (s.name === 'Ciberseguridad' && lang === 'en' ? 'Cybersecurity' : s.name);
