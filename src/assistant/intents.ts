import { projects, projectBySlug } from '../content/projects';
import { profile } from '../content/profile';
import { skills, skillLabel } from '../content/skills';
import { experience } from '../content/experience';
import type { Lang } from '../content/types';
import type { AppId } from '../lib/wm';

export const normalize = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[¿?¡!.,;:"']/g, ' ').replace(/\s+/g, ' ').trim();

export type ReplyAction =
  | { type: 'open'; app: AppId; label: string }
  | { type: 'project'; slug: string; label: string }
  | { type: 'mute'; label: string };
export interface Reply { text: string; actions: ReplyAction[]; mood: 'joy' | 'attention' | 'thinking' }

const L = (lang: Lang, es: string, en: string) => (lang === 'es' ? es : en);

/** Respuestas locales a partir del contenido del sitio. No hay ningún modelo detrás. */
export function answer(input: string, lang: Lang): Reply {
  const q = ` ${normalize(input)} `;
  const has = (...words: string[]) => words.some((w) => q.includes(` ${w}`));

  const named = projects.find((p) => {
    const names = [p.slug.replace(/-/g, ' '), normalize(p.title.es), normalize(p.title.en), normalize(p.title.es).split(' ')[0] ?? ''];
    return names.some((n) => n.length > 3 && !['este', 'this', 'sitio', 'gestion', 'shooter', 'odoo'].includes(n) && q.includes(` ${n} `));
  });
  if (named) return projectReply(named.slug, lang);

  const skill = skills.find((s) => q.includes(` ${normalize(s.name)} `) || q.includes(` ${normalize(skillLabel(s, 'en'))} `));
  if (skill) {
    const slugs = skill.evidence.filter((e) => projectBySlug(e));
    if (!slugs.length) {
      return {
        text: skill.note?.[lang] ?? L(lang, `${skill.name} aparece entre sus habilidades.`, `${skill.name} is on the skills list.`),
        actions: [{ type: 'open', app: 'skills', label: L(lang, 'Ver habilidades', 'See skills') }],
        mood: 'attention',
      };
    }
    return {
      text: L(lang, `Josué usó ${skill.name} en estos proyectos:`, `Josué used ${skill.name} in these projects:`),
      actions: slugs.slice(0, 3).map((slug) => ({ type: 'project', slug, label: projectBySlug(slug)!.title[lang] })),
      mood: 'joy',
    };
  }
  if (has('tecnolog', 'habilidad', 'skill', 'stack', 'tecnic', 'lenguaje', 'technolog', 'languages', 'herramienta', 'tools', 'sabe')) {
    const names = skills.filter((s) => s.evidence.some((e) => projectBySlug(e))).map((s) => s.name).slice(0, 8).join(', ');
    return {
      text: L(lang, `Trabaja con ${names} y más. En Skills puedes ver dónde usó cada una.`, `The stack includes ${names} and more. Skills shows where each one was used.`),
      actions: [{ type: 'open', app: 'skills', label: L(lang, 'Ver habilidades', 'See skills') }],
      mood: 'joy',
    };
  }
  if (has('cv', 'curriculum', 'resume', 'hoja de vida')) {
    return { text: L(lang, 'Aquí tienes el CV. También puedes imprimirlo.', 'Here is the résumé. You can print it too.'), actions: [{ type: 'open', app: 'resume', label: L(lang, 'Abrir CV', 'Open résumé') }], mood: 'attention' };
  }
  if (has('contact', 'correo', 'email', 'mail', 'escribir', 'hablar con', 'linkedin', 'github', 'reach')) {
    return { text: L(lang, 'Puedes escribirle por correo o ver su GitHub.', 'You can send an email or visit the GitHub profile.'), actions: [{ type: 'open', app: 'contact', label: L(lang, 'Ver contacto', 'See contact') }], mood: 'attention' };
  }
  if (has('experiencia', 'trabaj', 'empleo', 'empresa', 'experience', 'work', 'job', 'estudi', 'formacion', 'education', 'degree', 'school')) {
    const now = experience[0]!;
    return {
      text: L(lang, `Ahora: ${now.title.es} en ${now.org}. La cronología tiene el resto.`, `Now: ${now.title.en} at ${now.org}. The timeline has the rest.`),
      actions: [{ type: 'open', app: 'experience', label: L(lang, 'Ver experiencia', 'See experience') }],
      mood: 'attention',
    };
  }
  if (has('quien es', 'who is', 'sobre josue', 'about', 'donde vive', 'where', 'ubicacion')) {
    return { text: `${profile.name}. ${profile.headline[lang]}. ${profile.location[lang]}.`, actions: [{ type: 'open', app: 'about', label: L(lang, 'Conocer más', 'Learn more') }], mood: 'joy' };
  }
  if (has('proyecto', 'project', 'portafolio', 'portfolio', 'trabajos')) return projectReply(projects[0]!.slug, lang);
  if (has('musica', 'music', 'cancion', 'song')) {
    return { text: L(lang, 'Hay dos piezas originales. Suenan solo cuando pulsas Play.', 'There are two original tracks. They only play when you press Play.'), actions: [{ type: 'open', app: 'music', label: L(lang, 'Abrir música', 'Open music') }], mood: 'joy' };
  }
  if (has('quien eres', 'who are you', 'nami', 'eres una ia', 'are you an ai')) {
    return { text: L(lang, 'Soy Nami, la guía de este escritorio. Respondo con lo que hay en el sitio, sin conexión a ninguna IA.', 'I’m Nami, the guide to this desktop. I answer from what’s on this site, with no AI service behind me.'), actions: [], mood: 'joy' };
  }
  if (has('hola', 'hello', 'hi', 'buenas', 'hey')) {
    return { text: L(lang, 'Hola. ¿Vemos un proyecto o prefieres el CV?', 'Hi. Shall we look at a project, or would you rather see the résumé?'), actions: defaults(lang), mood: 'joy' };
  }
  return { text: L(lang, 'De eso no tengo información aquí. Esto sí puedo mostrarte:', 'I don’t have information about that here. I can show you this:'), actions: defaults(lang), mood: 'thinking' };
}

function projectReply(slug: string, lang: Lang): Reply {
  const p = projectBySlug(slug)!;
  return {
    text: `${p.title[lang]}. ${p.summary[lang]}`,
    actions: [
      { type: 'project', slug, label: L(lang, 'Ver ficha', 'View details') },
      { type: 'open', app: 'projects', label: L(lang, 'Todos los proyectos', 'All projects') },
    ],
    mood: 'joy',
  };
}
const defaults = (lang: Lang): ReplyAction[] => [
  { type: 'open', app: 'projects', label: L(lang, 'Proyectos', 'Projects') },
  { type: 'open', app: 'resume', label: L(lang, 'CV', 'Résumé') },
  { type: 'open', app: 'contact', label: L(lang, 'Contacto', 'Contact') },
];
