import { describe, expect, it } from 'vitest';
import { fullView, panBy, ZOOM_MAX, zoomAt, zoomEdge, type View } from '../../src/lib/zoom';

/** Punto del encuadre completo que se ve en un punto de la pantalla. */
const seen = (v: View, px: number, py: number) => [v.x + px / v.z, v.y + py / v.z];

describe('zoom de la habitación', () => {
  it('mantiene quieto el punto bajo los dedos', () => {
    const a = zoomAt(fullView, 1.6, 0.4, -0.7);
    const b = zoomAt(a, 1.5, -0.2, 0.3);
    expect(seen(a, 0.4, -0.7)[0]).toBeCloseTo(0.4);
    expect(seen(a, 0.4, -0.7)[1]).toBeCloseTo(-0.7);
    expect(seen(b, -0.2, 0.3)[0]).toBeCloseTo(seen(a, -0.2, 0.3)[0]!);
    expect(seen(b, -0.2, 0.3)[1]).toBeCloseTo(seen(a, -0.2, 0.3)[1]!);
  });
  it('no pasa de los límites ni sale del encuadre', () => {
    expect(zoomAt(fullView, 99).z).toBe(ZOOM_MAX);
    const corner = zoomAt(fullView, 2, 1, 1);
    expect(corner).toEqual({ z: 2, x: 0.5, y: 0.5 });
    const out = zoomAt(corner, 0.01, -1, -1);
    expect(out.z).toBe(1);
    expect(Math.abs(out.x) + Math.abs(out.y)).toBe(0);
    expect(panBy(corner, -5, -5).view).toEqual(corner);
  });
  it('reparte el arrastre entre recorrer y girar', () => {
    const flat = panBy(fullView, 0.3, -0.1);
    expect(flat.restX).toBeCloseTo(0.3);
    expect(flat.restY).toBeCloseTo(-0.1);
    const near = panBy({ z: 2, x: 0, y: 0 }, 1.4, 0.2);
    expect(near.view.x).toBe(-0.5);
    expect(near.restX).toBeCloseTo(0.4);
    expect(near.view.y).toBeCloseTo(-0.1);
    expect(near.restY).toBeCloseTo(0);
  });
  it('avisa cuando ya no se puede acercar ni alejar', () => {
    expect([1, 2, ZOOM_MAX].map(zoomEdge)).toEqual(['min', 'mid', 'max']);
  });
});
