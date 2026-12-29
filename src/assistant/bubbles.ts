import type { Bubble } from './controller';

export const hello: Bubble = {
  key: 'hello',
  text: { es: 'Hola, soy Nami. ¿Te enseño los proyectos de Josué?', en: 'Hi, I’m Nami. Shall I show you Josué’s projects?' },
  priority: 'context',
  spontaneous: true,
  mood: 'wave',
  actions: [
    { id: 'projects', label: { es: 'Ver proyectos', en: 'See projects' } },
    { id: 'explore', label: { es: 'Explorar', en: 'Look around' } },
  ],
};
export const tips: Partial<Record<string, Bubble>> = {
  projects: { key: 'projects', text: { es: 'Elige una tecnología para ver dónde la usó.', en: 'Pick a technology to see where it was used.' }, priority: 'context', spontaneous: true, mood: 'attention' },
  terminal: { key: 'terminal', text: { es: 'Escribe help para ver los comandos.', en: 'Type help to see the commands.' }, priority: 'context', spontaneous: true, mood: 'attention' },
};
