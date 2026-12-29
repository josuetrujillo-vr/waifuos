import type { Lang, Localized } from './types';

/** Todo lo de este archivo ya es público en github.com/josuetrujillo-vr. */
export const profile = {
  name: 'Josué Trujillo',
  monogram: 'JT',
  location: { es: 'Aguascalientes, México', en: 'Aguascalientes, Mexico' } satisfies Localized,
  headline: {
    es: 'Desarrollador de software · Odoo y aplicaciones web',
    en: 'Software developer · Odoo & web applications',
  } satisfies Localized,
  bio: {
    es: 'Desarrollo herramientas para simplificar el trabajo diario. Me interesa conectar aplicaciones web, procesos de negocio e infraestructura.',
    en: 'I build tools that simplify everyday work. I’m interested in connecting web applications, business processes and infrastructure.',
  } satisfies Localized,
  languages: {
    es: 'Español nativo · Inglés B2',
    en: 'Native Spanish · English B2',
  } satisfies Localized,
  offDuty: [
    {
      es: 'Anime: de ahí sale buena parte de la dirección visual de este sitio.',
      en: 'Anime: a good part of this site’s art direction comes from there.',
    },
    {
      es: 'Videojuegos: me gusta jugarlos y también entender cómo están hechos.',
      en: 'Video games: I enjoy playing them and working out how they are made.',
    },
    {
      es: 'Tecnología: realidad virtual, electrónica y automatizar lo repetitivo.',
      en: 'Technology: virtual reality, electronics and automating repetitive work.',
    },
  ] satisfies Localized[],
  contact: {
    email: 'st3144@utr.edu.mx' as string | null,
    github: 'https://github.com/josuetrujillo-vr' as string | null,
    linkedin: null as string | null,
  },
  /** Rutas dentro de public/. Con null se usa el CV en HTML imprimible. */
  resumeFiles: { es: null, en: null } as Record<Lang, string | null>,
};
