import { useEffect, useState } from 'react';
import { withBase } from '../lib/paths';
import type { Mood } from './controller';

/** Orden de las columnas en nami-sheet.webp y nami-mini.webp (recorte de cara). La segunda fila son los ojos cerrados. */
export const MOODS: Mood[] = ['neutral', 'wave', 'attention', 'thinking', 'joy', 'rest', 'bye'];

export function NamiAvatar({ mood, size, label, still = false }: { mood: Mood; size: number; label?: string; still?: boolean }) {
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (still) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(() => {
        setBlink(true);
        t = setTimeout(() => {
          setBlink(false);
          loop();
        }, 130);
      }, 2200 + Math.random() * 3800);
    };
    loop();
    return () => clearTimeout(t);
  }, [still]);
  const col = Math.max(0, MOODS.indexOf(mood));
  return (
    <span
      className="nami-avatar"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${withBase(`assets/nami/${size <= 64 ? 'nami-mini' : 'nami-sheet'}.webp`)})`,
        backgroundSize: `${MOODS.length * 100}% 200%`,
        backgroundPosition: `${(col / (MOODS.length - 1)) * 100}% ${blink ? 100 : 0}%`,
      }}
    />
  );
}
