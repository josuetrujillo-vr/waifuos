import { coverTransform, type Rect } from './geometry';

/** Tiempos de la entrada al monitor, en milisegundos. */
export const T_PREPARE = 180;
export const T_TRAVEL = 950;
export const T_TOTAL = 1250;
export const LAYER_ID = 'desktop-layer';

/** Coloca el escritorio real sobre el rectángulo proyectado del monitor. */
export function poseDesktopLayer(rect: Rect, grow: number, opacity: number) {
  const el = document.getElementById(LAYER_ID);
  if (!el) return;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const mix = (a: number, b: number) => a + (b - a) * grow;
  const r: Rect = { x: mix(rect.x, 0), y: mix(rect.y, 0), w: mix(rect.w, vw), h: mix(rect.h, vh) };
  const c = coverTransform(r, vw, vh);
  el.style.visibility = opacity > 0 ? 'visible' : 'hidden';
  el.style.opacity = String(opacity);
  el.style.transform = `translate(${c.tx}px, ${c.ty}px) scale(${c.scale})`;
  el.style.clipPath = `inset(${c.insetY}px ${c.insetX}px)`;
}
export function clearDesktopLayer() {
  const el = document.getElementById(LAYER_ID);
  if (el) for (const p of ['visibility', 'opacity', 'transform', 'clip-path']) el.style.removeProperty(p);
}
