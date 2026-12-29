import type { ComponentType } from 'react';
import type { Localized } from '../content/types';
import { APP_SIZE } from '../lib/store';
import { APP_IDS, type AppId } from '../lib/wm';

export interface AppDef {
  id: AppId;
  /** El nombre de archivo no se traduce. */
  file: string;
  label: Localized;
  load: () => Promise<{ default: ComponentType }>;
  size: { w: number; h: number };
  min: { w: number; h: number };
  resizable: boolean;
}

const defs: Record<AppId, Pick<AppDef, 'file' | 'label' | 'load'>> = {
  about: { file: 'AboutMe.exe', label: { es: 'Sobre mí', en: 'About me' }, load: () => import('./About') },
  projects: { file: 'Projects.exe', label: { es: 'Proyectos', en: 'Projects' }, load: () => import('./Projects') },
  experience: { file: 'Experience.exe', label: { es: 'Experiencia', en: 'Experience' }, load: () => import('./Experience') },
  skills: { file: 'Skills.exe', label: { es: 'Habilidades', en: 'Skills' }, load: () => import('./Skills') },
  contact: { file: 'Contact.exe', label: { es: 'Contacto', en: 'Contact' }, load: () => import('./Contact') },
  resume: { file: 'Resume.pdf', label: { es: 'CV', en: 'Résumé' }, load: () => import('./Resume') },
  music: { file: 'MusicPlayer.exe', label: { es: 'Música', en: 'Music' }, load: () => import('./Music') },
  terminal: { file: 'Terminal.exe', label: { es: 'Terminal', en: 'Terminal' }, load: () => import('./Terminal') },
  assistant: { file: 'Assistant.exe', label: { es: 'Asistente', en: 'Assistant' }, load: () => import('./Assistant') },
};

export const apps: AppDef[] = APP_IDS.map((id) => ({ id, ...defs[id], ...APP_SIZE[id] }));
export const appDef = (id: AppId) => apps.find((a) => a.id === id)!;
