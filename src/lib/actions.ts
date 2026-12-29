import type { Route } from './route';
import { homeRoute } from './route';
import { useSettings, useStage, useUi, useWm } from './store';
import type { AppId } from './wm';
import { music } from './audio';

/** Registro central: Inicio, terminal, asistente y habitación pasan por aquí. */
let pending: Partial<Route> | undefined;
/** La próxima actualización de la URL crea una entrada nueva en el historial. */
export const nav = { push: false };
const openers = new Map<AppId, HTMLElement>();

export function openApp(app: AppId, params?: Partial<Route>) {
  nav.push = true;
  const stage = useStage.getState();
  const active = document.activeElement;
  if (active instanceof HTMLElement && active !== document.body && !active.closest('[data-transient]')) openers.set(app, active);
  useUi.getState().set({ startOpen: false, recentsOpen: false, settingsOpen: false });
  if (stage.phase === 'desktop') {
    useWm.getState().open(app, params);
    return;
  }
  pending = params;
  stage.send({ type: 'enter', target: app });
}
export const openProject = (slug: string) => openApp('projects', { project: slug });

/** Al llegar al escritorio se abre el último destino explícito. */
export function openPending() {
  const { target } = useStage.getState();
  if (target) useWm.getState().open(target, pending);
  pending = undefined;
}

export function enterDesktop() {
  nav.push = true;
  pending = undefined;
  useStage.getState().send({ type: 'enter' });
}
export function leaveDesktop() {
  nav.push = true;
  useUi.getState().set({ startOpen: false, settingsOpen: false, recentsOpen: false, sleeping: false });
  useStage.getState().send({ type: 'leave' });
}

export function closeApp(app: AppId) {
  if (app === 'music') music.stop();
  useWm.getState().close(app);
  if (app === 'projects') useWm.getState().setParams({ project: null });
  const opener = openers.get(app);
  openers.delete(app);
  requestAnimationFrame(() => {
    const { focused } = useWm.getState().wm;
    const visible = opener?.isConnected && !opener.closest('[inert]') && opener.offsetParent !== null;
    if (visible) opener.focus();
    else if (!focused) document.getElementById(`icon-${app}`)?.focus();
  });
}

export function applyRoute(r: Route) {
  const stage = useStage.getState();
  if (r.view === 'home') {
    stage.send({ type: 'home' });
    return;
  }
  if (r.app) {
    const params: Partial<Route> = { ...homeRoute, ...r };
    if (stage.phase === 'desktop') useWm.getState().open(r.app, params);
    else {
      pending = params;
      stage.send({ type: 'enter', target: r.app });
    }
    return;
  }
  if (stage.phase === 'desktop') {
    const { wm, minimize } = useWm.getState();
    wm.wins.filter((w) => !w.minimized).forEach((w) => minimize(w.id));
  } else stage.send({ type: 'enter' });
}

let pawTimer: ReturnType<typeof setTimeout> | undefined;
export function pawTrail() {
  if (!useSettings.getState().reactions) return;
  useUi.getState().set({ paws: useUi.getState().paws + 1 });
  clearTimeout(pawTimer);
  pawTimer = setTimeout(() => useUi.getState().set({ paws: 0 }), 5000);
}
