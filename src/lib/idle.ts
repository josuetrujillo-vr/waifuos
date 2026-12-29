export type IdleLevel = 'active' | 'window' | 'rest';
export const IDLE_WINDOW_MS = 75_000;
export const IDLE_REST_MS = 150_000;

/** Cuenta solo el tiempo con la pestaña visible. No guarda historial. */
export function createIdleTimer(onChange: (level: IdleLevel) => void) {
  let level: IdleLevel = 'active';
  let timers: ReturnType<typeof setTimeout>[] = [];
  let elapsed = 0;
  let startedAt = 0;
  let running = false;
  const set = (l: IdleLevel) => {
    if (l !== level) {
      level = l;
      onChange(l);
    }
  };
  const clear = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
  const arm = () => {
    clear();
    startedAt = Date.now();
    running = true;
    if (elapsed < IDLE_WINDOW_MS) timers.push(setTimeout(() => set('window'), IDLE_WINDOW_MS - elapsed));
    if (elapsed < IDLE_REST_MS) timers.push(setTimeout(() => set('rest'), IDLE_REST_MS - elapsed));
  };
  return {
    start: arm,
    poke() {
      elapsed = 0;
      set('active');
      if (running) arm();
    },
    pause() {
      if (!running) return;
      elapsed += Date.now() - startedAt;
      running = false;
      clear();
    },
    resume() {
      if (!running) arm();
    },
    stop() {
      running = false;
      clear();
    },
    get level() {
      return level;
    },
  };
}
