import { clamp } from './geometry';

/** Ampliación sobre el encuadre completo, como en una foto. El centro va de -1 a 1; la Y crece hacia arriba. */
export interface View { z: number; x: number; y: number }
export const ZOOM_MAX = 3;
export const ZOOM_STEP = 1.5;
export const fullView: View = { z: 1, x: 0, y: 0 };

const inside = (z: number, x: number, y: number): View => {
  const m = 1 - 1 / z;
  return { z, x: clamp(x, -m, m), y: clamp(y, -m, m) };
};

/** Amplía sin mover el punto (px, py) de la pantalla, también de -1 a 1. */
export function zoomAt(v: View, factor: number, px = 0, py = 0): View {
  const z = clamp(v.z * factor, 1, ZOOM_MAX);
  return inside(z, v.x + px / v.z - px / z, v.y + py / v.z - py / z);
}

/** Desplaza la imagen con el dedo. Devuelve también lo que ya no cabe, para girar la cámara. */
export function panBy(v: View, dx: number, dy: number): { view: View; restX: number; restY: number } {
  const view = inside(v.z, v.x - dx / v.z, v.y - dy / v.z);
  return { view, restX: dx - (v.x - view.x) * v.z, restY: dy - (v.y - view.y) * v.z };
}

export type ZoomEdge = 'min' | 'mid' | 'max';
export const zoomEdge = (z: number): ZoomEdge => (z <= 1.001 ? 'min' : z >= ZOOM_MAX - 0.001 ? 'max' : 'mid');
