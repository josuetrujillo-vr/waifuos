import type { Lang } from '../content/types';

/** Antepone el subdirectorio de despliegue (raíz o /repositorio/). */
export function withBase(path: string, base: string = import.meta.env.BASE_URL): string {
  return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}
export const quickHref = (lang: Lang) => withBase(lang === 'es' ? 'vista-rapida/' : 'en/quick-view/');
export const cvHref = (lang: Lang) => withBase(lang === 'es' ? 'cv/' : 'en/resume/');
export const isExternal = (url: string) => /^https?:/.test(url);
