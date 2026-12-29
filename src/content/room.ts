import type { Localized } from './types';
import type { AppId } from '../lib/wm';
import type { Route } from '../lib/route';

export type ObjectId = 'monitor' | 'laptop' | 'badge' | 'bookshelf' | 'server' | 'phone' | 'folder' | 'headphones' | 'nami' | 'cat';
export interface RoomObject {
  id: ObjectId;
  name: Localized;
  /** Qué pasará al activarlo. Se muestra antes de elegir. */
  hint: Localized;
  open: { app: AppId; params?: Partial<Route> } | null;
}

export const roomObjects: RoomObject[] = [
  { id: 'monitor', name: { es: 'Monitor', en: 'Monitor' }, hint: { es: 'Entra a WaifuOS', en: 'Enter WaifuOS' }, open: null },
  { id: 'laptop', name: { es: 'Laptop', en: 'Laptop' }, hint: { es: 'Abre los proyectos', en: 'Opens the projects' }, open: { app: 'projects' } },
  { id: 'badge', name: { es: 'Tarjeta de identificación', en: 'ID badge' }, hint: { es: 'Muestra la experiencia laboral', en: 'Shows work experience' }, open: { app: 'experience', params: { section: 'work' } } },
  { id: 'bookshelf', name: { es: 'Librero', en: 'Bookshelf' }, hint: { es: 'Muestra la formación', en: 'Shows education' }, open: { app: 'experience', params: { section: 'education' } } },
  { id: 'server', name: { es: 'Miniservidor', en: 'Mini server' }, hint: { es: 'Muestra habilidades de infraestructura', en: 'Shows infrastructure skills' }, open: { app: 'skills', params: { group: 'infra' } } },
  { id: 'phone', name: { es: 'Teléfono', en: 'Phone' }, hint: { es: 'Abre el contacto', en: 'Opens contact' }, open: { app: 'contact' } },
  { id: 'folder', name: { es: 'Carpeta de papel', en: 'Paper folder' }, hint: { es: 'Abre el CV', en: 'Opens the résumé' }, open: { app: 'resume' } },
  { id: 'headphones', name: { es: 'Audífonos de repuesto', en: 'Spare headphones' }, hint: { es: 'Abre el reproductor de música', en: 'Opens the music player' }, open: { app: 'music' } },
  { id: 'nami', name: { es: 'Nami', en: 'Nami' }, hint: { es: 'Pide ayuda', en: 'Ask for help' }, open: null },
  { id: 'cat', name: { es: 'Gato', en: 'Cat' }, hint: { es: 'Acarícialo', en: 'Pet the cat' }, open: null },
];
export const roomObject = (id: ObjectId) => roomObjects.find((o) => o.id === id)!;
