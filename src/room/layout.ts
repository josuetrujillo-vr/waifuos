import type { V3 } from './geo';
import type { ObjectId } from '../content/room';

/** Metros, Y arriba, origen al centro del suelo y pared trasera en z = -2. */
export const ROOM = { w: 4.8, h: 3, back: -2, front: 2, left: -2.4, right: 2.4 };
export const DESK = { w: 1.85, h: 0.75, d: 0.8, x: 0, z: -1.38 };
export const SCREEN = { w: 0.72, h: 0.405, at: [-0.18, 1.19, -1.6] as V3 };
export const SEAT = { x: 0.5, z: -0.74, yaw: 0.84 };
export const KEYBOARD = { at: [0.16, 0.766, -1.12] as V3, yaw: 0.6 };

export interface Shot { pos: V3; target: V3; fov: number }
/** Encuadres probados. En vertical se acerca para conservar monitor y rostro, con el gato delante. */
export const LANDSCAPE: Shot = { pos: [-1.86, 1.66, 1.4], target: [-0.14, 1.07, -1.15], fov: 42 };
export const PORTRAIT: Shot = { pos: [-1.42, 1.7, 2.3], target: [0.02, 0.7, -1.1], fov: 53 };
export const POSTER_ASPECT = 1.6;

/** Cuánto se mueve el puf con el gato en pantallas verticales, donde su rincón queda fuera. */
export const CORNER_PORTRAIT: V3 = [0.61, 0, 1.12];

export const ORBIT = { az: (18 * Math.PI) / 180, el: (8 * Math.PI) / 180 };
export const DRAG_PX = 6;

/** Volúmenes simples para elegir objetos y para saber qué tapa a qué. */
export interface Hit { id: ObjectId | null; at: V3; size: V3; yaw?: number; corner?: true }
export const hits: Hit[] = [
  { id: 'monitor', at: [-0.18, 1.19, -1.62], size: [0.78, 0.47, 0.06] },
  { id: 'laptop', at: [-0.66, 0.86, -1.3], size: [0.38, 0.24, 0.3], yaw: 0.3 },
  { id: 'badge', at: [-0.79, 1.5, -1.95], size: [0.16, 0.34, 0.08] },
  { id: 'bookshelf', at: [1.78, 0.98, -1.8], size: [0.86, 1.98, 0.36] },
  { id: 'server', at: [0.62, 0.86, -1.6], size: [0.24, 0.24, 0.26] },
  { id: 'phone', at: [-0.4, 0.765, -1.06], size: [0.13, 0.05, 0.19], yaw: 0.35 },
  { id: 'folder', at: [-0.17, 0.765, -1.17], size: [0.22, 0.05, 0.28], yaw: -0.16 },
  { id: 'headphones', at: [-0.79, 1.2, -1.93], size: [0.24, 0.26, 0.12] },
  { id: 'nami', at: [0.52, 1.0, -0.68], size: [0.42, 0.76, 0.42], yaw: 0.72 },
  { id: 'cat', at: [-1.32, 0.52, -1.28], size: [0.46, 0.24, 0.4], corner: true },
  { id: null, at: [0, 0.73, -1.38], size: [1.85, 0.04, 0.8] },
  { id: null, at: [0.66, 0.62, -0.5], size: [0.44, 0.5, 0.3], yaw: 0.72 },
  { id: null, at: [0, 1.5, -2.08], size: [4.8, 3, 0.1] },
  { id: null, at: [-1.32, 0.2, -1.28], size: [0.56, 0.4, 0.56], corner: true },
];
/** Dónde se ancla la etiqueta de cada objeto. */
export const anchors: Record<ObjectId, V3> = {
  monitor: [-0.18, 1.43, -1.58],
  laptop: [-0.68, 1.0, -1.34],
  badge: [-0.79, 1.69, -1.93],
  bookshelf: [1.62, 1.72, -1.63],
  server: [0.62, 1.0, -1.58],
  phone: [-0.4, 0.82, -1.06],
  folder: [-0.17, 0.83, -1.17],
  headphones: [-0.79, 1.35, -1.9],
  nami: [0.48, 1.42, -0.68],
  cat: [-1.32, 0.68, -1.28],
};
