import type { AppId } from './wm';

/** Máquina de estados que une póster, habitación y escritorio. No sabe nada de ventanas. */
export type Phase = 'poster' | 'loadingRoom' | 'room' | 'focusingMonitor' | 'desktop' | 'returning' | 'fallback';
export interface StageState {
  phase: Phase;
  /** Última app pedida de forma explícita; se abre al completar la entrada. */
  target: AppId | null;
  roomReady: boolean;
  /** Fase a la que se vuelve si no hay 3D. */
  roomFailed: boolean;
}
export type StageEvent =
  | { type: 'explore' }
  | { type: 'cancelLoad' }
  | { type: 'roomReady' }
  | { type: 'roomFailed' }
  | { type: 'enter'; target?: AppId | null }
  | { type: 'cancel' }
  | { type: 'arrived' }
  | { type: 'leave' }
  | { type: 'home' };

export const initialStage: StageState = { phase: 'poster', target: null, roomReady: false, roomFailed: false };

export function stageReducer(s: StageState, e: StageEvent): StageState {
  switch (e.type) {
    case 'explore':
      if (s.phase !== 'poster' && s.phase !== 'desktop' && s.phase !== 'fallback') return s;
      if (s.roomReady && !s.roomFailed) return { ...s, phase: s.phase === 'desktop' ? 'returning' : 'room' };
      return { ...s, phase: 'loadingRoom', roomFailed: false };
    case 'cancelLoad':
      return s.phase === 'loadingRoom' ? { ...s, phase: 'poster' } : s;
    case 'roomReady':
      return s.phase === 'loadingRoom' ? { ...s, phase: 'room', roomReady: true } : { ...s, roomReady: true };
    case 'roomFailed': {
      const base = { ...s, roomReady: false, roomFailed: true };
      // Si ya se iba al escritorio, se llega igual: el contenido nunca depende del 3D.
      if (s.phase === 'focusingMonitor') return { ...base, phase: 'desktop' };
      if (s.phase === 'desktop' || s.phase === 'poster') return base;
      return { ...base, phase: 'fallback' };
    }
    case 'enter': {
      const target = e.target ?? null;
      if (s.phase === 'focusingMonitor') return target ? { ...s, target } : s;
      if (s.phase === 'returning') return s;
      if (s.phase === 'room' && s.roomReady) return { ...s, phase: 'focusingMonitor', target };
      return { ...s, phase: 'desktop', target };
    }
    case 'cancel':
      if (s.phase === 'focusingMonitor') return { ...s, phase: 'returning', target: null };
      return s;
    case 'arrived':
      if (s.phase === 'focusingMonitor') return { ...s, phase: 'desktop' };
      if (s.phase === 'returning') return { ...s, phase: 'room' };
      return s;
    case 'leave':
      if (s.phase !== 'desktop') return s;
      if (s.roomReady) return { ...s, phase: 'returning', target: null };
      return { ...s, phase: s.roomFailed ? 'fallback' : 'loadingRoom', target: null };
    case 'home':
      if (s.phase !== 'desktop') return s;
      return { ...s, phase: s.roomReady ? 'returning' : 'poster', target: null };
  }
}
