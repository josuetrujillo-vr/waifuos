import { describe, expect, it } from 'vitest';
import { buildHash, homeRoute, parseHash } from '../../src/lib/route';
import { projects } from '../../src/content/projects';

describe('rutas', () => {
  it('ida y vuelta de proyectos y secciones', () => {
    for (const p of projects) expect(parseHash(buildHash({ app: 'projects', project: p.slug }))).toMatchObject({ view: 'desktop', app: 'projects', project: p.slug });
    expect(parseHash(buildHash({ app: 'experience', section: 'education' })).section).toBe('education');
    expect(parseHash('#view=desktop')).toMatchObject({ view: 'desktop', app: null });
  });
  it('descarta valores inválidos sin romper', () => {
    expect(parseHash('')).toEqual(homeRoute);
    expect(parseHash('#app=nada')).toEqual(homeRoute);
    expect(parseHash('#app=projects&project=<img src=x onerror=alert(1)>')).toMatchObject({ app: 'projects', project: null });
    expect(parseHash('#app=about&project=qrono').project).toBeNull();
    expect(parseHash('#%E0%A4%A')).toEqual(homeRoute);
  });
  it('un borrador no es una ruta válida', () => {
    expect(parseHash('#app=projects&project=solicitudes-pago-odoo').project).toBeNull();
  });
});
