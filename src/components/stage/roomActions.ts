import { roomObject, type ObjectId } from '../../content/room';
import { ui } from '../../content/ui';
import { enterDesktop, openApp } from '../../lib/actions';
import { useSettings, useStage, useUi } from '../../lib/store';

let last: { id: ObjectId | null; at: number } = { id: null, at: -1000 };
let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(text: string) {
  clearTimeout(toastTimer);
  useUi.getState().set({ toast: text });
  toastTimer = setTimeout(() => useUi.getState().set({ toast: null }), 4500);
}

/** Un solo punto de activación para la escena, la lista accesible y la versión 2D. */
export function activateObject(id: ObjectId) {
  const { phase, activate } = useStage.getState();
  if (phase !== 'room' && phase !== 'fallback') return;
  const now = performance.now();
  // Ignora el doble clic sobre un mismo objeto, no el paso rápido a otro.
  if (id === last.id && now - last.at < 250) return;
  last = { id, at: now };
  activate(id);
  useSettings.getState().set({ visited: true });
  const o = roomObject(id);
  if (id === 'monitor') enterDesktop();
  else if (id === 'cat') petCat();
  else if (o.open) openApp(o.open.app, o.open.params);
}

function petCat() {
  const n = useUi.getState().pawPrints + 1;
  useUi.getState().set({ pawPrints: n });
  const s = useSettings.getState();
  if (n >= 3 && !s.catWallpaper) {
    s.set({ catWallpaper: true });
    toast(ui[s.lang].catUnlocked);
  } else toast(ui[s.lang].catPurr);
}
