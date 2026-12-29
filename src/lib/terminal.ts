import { profile } from '../content/profile';
import { projects } from '../content/projects';
import { experience } from '../content/experience';
import { skillGroups, skills, skillLabel } from '../content/skills';
import type { Lang } from '../content/types';
import { APP_IDS, isAppId, type AppId } from './wm';

/** Únicas acciones que la terminal puede pedir. No existe ejecución de código. */
export type TermEffect =
  | { type: 'open'; app: AppId }
  | { type: 'project'; slug: string }
  | { type: 'music'; play: boolean }
  | { type: 'theme'; theme: 'dark' | 'light' }
  | { type: 'lang'; lang: Lang }
  | { type: 'clear' }
  | { type: 'easteregg' };
export interface TermResult { lines: string[]; effect?: TermEffect; error?: boolean }

export const COMMANDS = ['help', 'whoami', 'ls', 'projects', 'project', 'skills', 'experience', 'open', 'resume', 'contact', 'music', 'theme', 'lang', 'date', 'clear', 'easteregg'] as const;
export const MAX_INPUT = 200;
export const MAX_HISTORY = 50;
export const MAX_LINES = 300;

const L = (lang: Lang, es: string, en: string) => (lang === 'es' ? es : en);

export function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length]!;
}
const closest = (word: string, options: readonly string[]) =>
  [...options].sort((a, b) => distance(word, a) - distance(word, b)).slice(0, 3);

export function run(raw: string, lang: Lang, now: Date = new Date()): TermResult {
  const input = raw.slice(0, MAX_INPUT).trim();
  if (!input) return { lines: [] };
  const [cmd = '', ...args] = input.toLowerCase().split(/\s+/);
  const arg = args[0] ?? '';
  const usage = (u: string): TermResult => ({ error: true, lines: [L(lang, `Uso: ${u}`, `Usage: ${u}`)] });

  switch (cmd) {
    case 'help':
      return {
        lines: L(
          lang,
          `help                 muestra esta ayuda
whoami               quién es Josué
ls                   aplicaciones del escritorio
projects             lista de proyectos
project <slug>       abre un proyecto        project qrono
skills               tecnologías por área
experience           experiencia laboral
open <app>           abre una aplicación     open projects
resume               abre el CV
contact              datos de contacto
music play|pause     controla la música
theme dark|light     cambia el tema
lang es|en           cambia el idioma
date                 fecha y hora local
clear                limpia la consola
easteregg            ¿quién anda ahí?

Tab completa · ↑ ↓ historial · Ctrl+L limpia`,
          `help                 shows this help
whoami               who Josué is
ls                   desktop applications
projects             project list
project <slug>       opens a project         project qrono
skills               technologies by area
experience           work experience
open <app>           opens an application    open projects
resume               opens the résumé
contact              contact details
music play|pause     controls the music
theme dark|light     changes the theme
lang es|en           changes the language
date                 local date and time
clear                clears the console
easteregg            who goes there?

Tab completes · ↑ ↓ history · Ctrl+L clears`,
        ).split('\n'),
      };
    case 'whoami':
      return { lines: [profile.name, profile.headline[lang], profile.location[lang], '', profile.bio[lang]] };
    case 'ls':
      return { lines: [APP_IDS.join('  ')] };
    case 'projects':
      return { lines: [...projects.map((p) => `${p.slug.padEnd(20)} ${p.title[lang]}`), '', L(lang, 'Abre uno con: project <slug>', 'Open one with: project <slug>')] };
    case 'project': {
      if (!arg) return usage('project <slug>');
      const p = projects.find((x) => x.slug === arg);
      if (p) return { lines: [L(lang, `Abriendo ${p.title.es}…`, `Opening ${p.title.en}…`)], effect: { type: 'project', slug: p.slug } };
      return { error: true, lines: [L(lang, `No existe el proyecto “${arg}”. Prueba con:`, `There is no project “${arg}”. Try:`), ...closest(arg, projects.map((x) => x.slug)).map((s) => `  project ${s}`)] };
    }
    case 'skills':
      return { lines: skillGroups.map((g) => `${g.label[lang].padEnd(28)} ${skills.filter((s) => s.group === g.id).map((s) => skillLabel(s, lang)).join(', ')}`) };
    case 'experience':
      return { lines: experience.filter((e) => e.kind === 'work').flatMap((e) => [`${e.title[lang]} · ${e.org}`, `  ${e.period?.[lang] ?? ''}`]) };
    case 'open':
      if (!arg) return usage('open <app>');
      if (isAppId(arg)) return { lines: [L(lang, `Abriendo ${arg}…`, `Opening ${arg}…`)], effect: { type: 'open', app: arg } };
      return { error: true, lines: [L(lang, `No conozco la aplicación “${arg}”. Prueba con: ${closest(arg, APP_IDS).join(', ')}`, `Unknown application “${arg}”. Try: ${closest(arg, APP_IDS).join(', ')}`)] };
    case 'resume':
      return { lines: [L(lang, 'Abriendo el CV…', 'Opening the résumé…')], effect: { type: 'open', app: 'resume' } };
    case 'contact':
      return { lines: [profile.contact.email, profile.contact.github, profile.contact.linkedin].filter((x): x is string => !!x), effect: { type: 'open', app: 'contact' } };
    case 'music':
      if (arg !== 'play' && arg !== 'pause') return usage('music play|pause');
      return { lines: [arg === 'play' ? L(lang, 'Reproduciendo.', 'Playing.') : L(lang, 'Música en pausa.', 'Music paused.')], effect: { type: 'music', play: arg === 'play' } };
    case 'theme':
      if (arg !== 'dark' && arg !== 'light') return usage('theme dark|light');
      return { lines: [arg === 'dark' ? L(lang, 'Tema oscuro activado.', 'Dark theme on.') : L(lang, 'Tema claro activado.', 'Light theme on.')], effect: { type: 'theme', theme: arg } };
    case 'lang':
      if (arg !== 'es' && arg !== 'en') return usage('lang es|en');
      return { lines: [arg === 'es' ? 'Idioma: español.' : 'Language: English.'], effect: { type: 'lang', lang: arg } };
    case 'date':
      return { lines: [new Intl.DateTimeFormat(lang === 'es' ? 'es-MX' : 'en-US', { dateStyle: 'full', timeStyle: 'short' }).format(now)] };
    case 'clear':
      return { lines: [], effect: { type: 'clear' } };
    case 'easteregg':
      return { lines: [L(lang, 'Unas huellas cruzan la barra…', 'Paw prints cross the taskbar…')], effect: { type: 'easteregg' } };
    default:
      return { error: true, lines: [L(lang, `No conozco “${cmd.slice(0, 40)}”. Escribe help para ver los comandos.`, `Unknown command “${cmd.slice(0, 40)}”. Type help to see the commands.`)] };
  }
}

/** Completa el comando o su argumento. Devuelve la nueva entrada y las opciones si hay varias. */
export function complete(input: string): { value: string; options: string[] } {
  const parts = input.replace(/^\s+/, '').split(/\s+/);
  const pools: Record<string, readonly string[]> = {
    project: projects.map((p) => p.slug),
    open: APP_IDS,
    music: ['play', 'pause'],
    theme: ['dark', 'light'],
    lang: ['es', 'en'],
  };
  const pool = parts.length <= 1 ? COMMANDS : parts.length === 2 ? (pools[parts[0]!.toLowerCase()] ?? []) : [];
  const word = (parts.at(-1) ?? '').toLowerCase();
  const options = pool.filter((o) => o.startsWith(word));
  if (!options.length) return { value: input, options: [] };
  let common = options[0]!;
  for (const o of options) while (!o.startsWith(common)) common = common.slice(0, -1);
  const done = options.length === 1 ? `${common} ` : common;
  return { value: [...parts.slice(0, -1), done].join(' '), options: options.length > 1 ? options : [] };
}
