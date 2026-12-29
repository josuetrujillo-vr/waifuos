/** Expresión de Nami. Todo son números para poder mezclar una con otra. */
export interface Expression {
  open: number;
  /** Ojos cerrados de alegría. */
  smile: number;
  /** Mirada: + a su izquierda, + hacia abajo. */
  gx: number;
  gy: number;
  brow: number;
  tilt: number;
  /** -0.3 seria · 1 sonrisa */
  mouth: number;
  talk: number;
}
export const FACES: Record<'calm' | 'happy' | 'focus' | 'think' | 'sleepy' | 'joy', Expression> = {
  calm: { open: 1, smile: 0, gx: 0, gy: 0, brow: 0.1, tilt: 0, mouth: 0.35, talk: 0 },
  focus: { open: 0.96, smile: 0, gx: -0.45, gy: 0.2, brow: 0, tilt: 0.1, mouth: 0.2, talk: 0 },
  happy: { open: 1, smile: 0, gx: 0, gy: 0, brow: 0.45, tilt: 0, mouth: 1, talk: 0 },
  think: { open: 0.95, smile: 0, gx: 0.7, gy: -0.6, brow: 0.4, tilt: -0.3, mouth: -0.2, talk: 0 },
  sleepy: { open: 0.04, smile: 0, gx: 0, gy: 0.2, brow: 0, tilt: -0.3, mouth: 0.3, talk: 0 },
  joy: { open: 1, smile: 1, gx: 0, gy: 0, brow: 0.6, tilt: 0, mouth: 1, talk: 1 },
};

/** Morphs del modelo que forman cada expresión. */
export function morphs(e: Expression): Record<string, number> {
  const c = (v: number) => Math.min(1, Math.max(0, v));
  return {
    blink: c(1 - e.open) * (1 - c(e.smile)),
    eyeJoy: c(e.smile),
    browJoy: c(e.brow),
    browSad: c(-e.tilt),
    browAngry: c(e.tilt),
    mouthSmile: c(e.mouth) * (1 - c(e.talk)),
    mouthSad: c(-e.mouth),
    mouthJoy: c(e.talk),
  };
}
