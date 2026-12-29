import { create } from 'zustand';
import { admit, freshLimits, readTime, type Bubble, type Limits, type Mood } from './controller';
import type { Reply } from './intents';
import { useSettings, useUi, useWm } from '../lib/store';

export interface ChatLine { id: number; from: 'you' | 'nami'; text: string; reply?: Reply }
interface NamiStore {
  bubble: Bubble | null;
  mood: Mood;
  /** Expresión de fondo cuando no hay ninguna reacción en curso. */
  base: Mood;
  limits: Limits;
  chat: ChatLine[];
  say: (b: Bubble) => boolean;
  dismiss: () => void;
  hold: (on: boolean) => void;
  react: (m: Mood, ms?: number) => void;
  setBase: (m: Mood) => void;
  push: (l: Omit<ChatLine, 'id'>) => void;
}

let bubbleTimer: ReturnType<typeof setTimeout> | undefined;
let moodTimer: ReturnType<typeof setTimeout> | undefined;
let remaining = 0;
let startedAt = 0;

export const useNami = create<NamiStore>((set, get) => {
  const arm = (ms: number) => {
    clearTimeout(bubbleTimer);
    remaining = ms;
    startedAt = Date.now();
    bubbleTimer = setTimeout(() => set({ bubble: null }), ms);
  };
  return {
    bubble: null,
    mood: 'neutral',
    base: 'neutral',
    limits: freshLimits,
    chat: [],
    say: (b) => {
      const { nami, suggestions, lang } = useSettings.getState();
      const { dragging, typing } = useUi.getState();
      const { wm } = useWm.getState();
      if (!nami) return false;
      const r = admit(b, { now: Date.now(), current: get().bubble, limits: get().limits, busy: dragging || typing || wm.focused === 'resume', suggestions });
      if (!r.ok) return false;
      set({ bubble: b, limits: r.limits });
      if (b.mood) get().react(b.mood, 3500);
      arm(readTime(b.text[lang], !!b.actions?.length));
      return true;
    },
    dismiss: () => {
      clearTimeout(bubbleTimer);
      set({ bubble: null });
    },
    // El tiempo de lectura se pausa mientras el mensaje tiene foco o el puntero encima.
    hold: (on) => {
      if (!get().bubble) return;
      if (on) {
        clearTimeout(bubbleTimer);
        remaining = Math.max(2500, remaining - (Date.now() - startedAt));
      } else arm(remaining);
    },
    react: (mood, ms = 2500) => {
      clearTimeout(moodTimer);
      set({ mood });
      moodTimer = setTimeout(() => set({ mood: get().base }), ms);
    },
    setBase: (base) => {
      clearTimeout(moodTimer);
      set({ base, mood: base });
    },
    push: (l) => set((s) => ({ chat: [...s.chat, { ...l, id: (s.chat.at(-1)?.id ?? 0) + 1 }].slice(-60) })),
  };
});
