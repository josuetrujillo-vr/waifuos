/** Distancia para que un panel completo quepa en el encuadre. FOV vertical en grados. */
export function fitDistance(width: number, height: number, fovYDeg: number, aspect: number): number {
  const fy = (fovYDeg * Math.PI) / 180;
  const fx = 2 * Math.atan(Math.tan(fy / 2) * aspect);
  return Math.max(height / (2 * Math.tan(fy / 2)), width / (2 * Math.tan(fx / 2)));
}

export interface Rect { x: number; y: number; w: number; h: number }
/** Transformación uniforme (sin estirar texto) que coloca un viewport dentro de un rectángulo. */
export function coverTransform(rect: Rect, vw: number, vh: number) {
  const scale = Math.max(rect.w / vw, rect.h / vh);
  const tx = rect.x + rect.w / 2 - (vw * scale) / 2;
  const ty = rect.y + rect.h / 2 - (vh * scale) / 2;
  const cx = Math.max(0, (vw - rect.w / scale) / 2);
  const cy = Math.max(0, (vh - rect.h / scale) / 2);
  return { scale, tx, ty, insetX: cx, insetY: cy };
}

export const smooth = (t: number) => {
  const x = Math.min(Math.max(t, 0), 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
