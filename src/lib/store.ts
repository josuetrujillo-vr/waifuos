import { create } from 'zustand';
import { ui, type UiKey } from '../content/ui';
import type { Lang, Localized } from '../content/types';
import type { ObjectId } from '../content/room';
import { homeRoute, type Route } from './route';
import { defaultSettings, loadSettings, saveSettings, type Settings } from './settings';
import { initialStage, stageReducer, type StageEvent, type StageState } from './stage';
import type { ZoomEdge } from './zoom';
import * as wm from './wm';

/* Ajustes ---------------------------------------------------------------- */
interface SettingsStore extends Settings {
  ready: boolean;
  storageOk: boolean;
  set: (p: Partial<Settings>) => void;
  hydrate: (lang?: Lang) => void;
}
export const useSettings = create<SettingsStore>((set, get) => ({
  ...defaultSettings,
  ready: false,
  storageOk: true,
  set: (p) => {
    set(p);
    const now = get();
    const data = Object.fromEntries(Object.keys(defaultSettings).map((k) => [k, now[k as keyof Settings]])) as unknown as Settings;
    set({ storageOk: saveSettings(data) });
  },
  hydrate: (lang) => {
    const s = loadSettings(undefined, typeof navigator === 'undefined' ? [] : navigator.languages);
    set({ ...s, ...(lang ? { lang } : {}), ready: true });
    if (lang) get().set({ lang });
  },
}));

export const useLang = () => useSettings((s) => s.lang);
export function useT() {
  const lang = useLang();
  return (k: UiKey) => ui[lang][k];
}
export const useL = () => {
  const lang = useLang();
  return (v: Localized) => v[lang];
};

/* Etapa: póster, habitación o escritorio ---------------------------------- */
interface StageStore extends StageState {
  send: (e: StageEvent) => void;
  hover: ObjectId | null;
  setHover: (id: ObjectId | null) => void;
  /** Objeto activado, para la respuesta visual en la escena. */
  active: ObjectId | null;
  activeAt: number;
  activate: (id: ObjectId | null) => void;
  resetTick: number;
  resetView: () => void;
  /** Botones de zoom: la escena aplica cada paso y avisa si llegó a un extremo. */
  zoomCmd: { dir: 1 | -1; tick: number };
  zoomBy: (dir: 1 | -1) => void;
  zoomEdge: ZoomEdge;
  setZoomEdge: (e: ZoomEdge) => void;
}
export const useStage = create<StageStore>((set) => ({
  ...initialStage,
  send: (e) => set((s) => stageReducer(s, e)),
  hover: null,
  setHover: (hover) => set((s) => (s.hover === hover ? s : { hover })),
  active: null,
  activeAt: 0,
  activate: (active) => set({ active, activeAt: performance.now() }),
  resetTick: 0,
  resetView: () => set((s) => ({ resetTick: s.resetTick + 1 })),
  zoomCmd: { dir: 1, tick: 0 },
  zoomBy: (dir) => set((s) => ({ zoomCmd: { dir, tick: s.zoomCmd.tick + 1 } })),
  zoomEdge: 'min',
  setZoomEdge: (zoomEdge) => set((s) => (s.zoomEdge === zoomEdge ? s : { zoomEdge })),
}));

/* Ventanas ----------------------------------------------------------------- */
export const APP_SIZE: Record<wm.AppId, { size: wm.Size; min: wm.Size; resizable: boolean }> = {
  about: { size: { w: 760, h: 520 }, min: { w: 380, h: 320 }, resizable: true },
  projects: { size: { w: 920, h: 620 }, min: { w: 420, h: 340 }, resizable: true },
  experience: { size: { w: 760, h: 520 }, min: { w: 380, h: 320 }, resizable: true },
  skills: { size: { w: 760, h: 520 }, min: { w: 380, h: 320 }, resizable: true },
  contact: { size: { w: 760, h: 520 }, min: { w: 360, h: 300 }, resizable: true },
  resume: { size: { w: 760, h: 520 }, min: { w: 380, h: 320 }, resizable: true },
  music: { size: { w: 360, h: 400 }, min: { w: 360, h: 400 }, resizable: false },
  terminal: { size: { w: 720, h: 430 }, min: { w: 360, h: 260 }, resizable: true },
  assistant: { size: { w: 760, h: 520 }, min: { w: 360, h: 340 }, resizable: true },
};

interface WmStore {
  wm: wm.WmState;
  area: wm.Size;
  /** Parámetros internos de cada app: proyecto abierto, sección, filtro. */
  params: Pick<Route, 'project' | 'section' | 'entry' | 'group'>;
  setArea: (a: wm.Size) => void;
  open: (id: wm.AppId, params?: Partial<Route>) => void;
  setParams: (p: Partial<WmStore['params']>) => void;
  focus: (id: wm.AppId) => void;
  minimize: (id: wm.AppId) => void;
  close: (id: wm.AppId) => void;
  mode: (id: wm.AppId, m: wm.WinMode) => void;
  toggleMax: (id: wm.AppId) => void;
  place: (id: wm.AppId, b: wm.Bounds) => void;
}
const { project, section, entry, group } = homeRoute;
export const useWm = create<WmStore>((set) => ({
  wm: wm.initialWm,
  // Hasta que el escritorio se mide: ventana menos franja superior (40) y barra (56).
  area: typeof window === 'undefined' ? { w: 1280, h: 700 } : { w: window.innerWidth, h: window.innerHeight - 96 },
  params: { project, section, entry, group },
  setArea: (area) => set((s) => (s.area.w === area.w && s.area.h === area.h ? s : { area, wm: wm.reflow(s.wm, area) })),
  open: (id, p) =>
    set((s) => ({
      wm: wm.openWin(s.wm, id, APP_SIZE[id].size, s.area),
      params: {
        project: p?.project !== undefined ? p.project : s.params.project,
        section: p?.section !== undefined ? p.section : s.params.section,
        entry: p?.entry !== undefined ? p.entry : s.params.entry,
        group: p?.group !== undefined ? p.group : s.params.group,
      },
    })),
  setParams: (p) => set((s) => ({ params: { ...s.params, ...p } })),
  focus: (id) => set((s) => ({ wm: wm.focusWin(s.wm, id) })),
  minimize: (id) => set((s) => ({ wm: wm.minimizeWin(s.wm, id) })),
  close: (id) => set((s) => ({ wm: wm.closeWin(s.wm, id) })),
  mode: (id, m) => set((s) => ({ wm: wm.setMode(s.wm, id, m, s.area) })),
  toggleMax: (id) => set((s) => ({ wm: wm.toggleMax(s.wm, id, s.area) })),
  place: (id, b) => set((s) => ({ wm: wm.placeWin(s.wm, id, b, s.area, APP_SIZE[id].min) })),
}));

/* Pequeñas señales de interfaz --------------------------------------------- */
interface UiStore {
  startOpen: boolean;
  settingsOpen: boolean;
  recentsOpen: boolean;
  sleeping: boolean;
  /** Arrastrando, escribiendo o leyendo el CV: Nami no interrumpe. */
  dragging: boolean;
  typing: boolean;
  paws: number;
  pawPrints: number;
  toast: string | null;
  set: (p: Partial<Omit<UiStore, 'set'>>) => void;
}
export const useUi = create<UiStore>((set) => ({
  startOpen: false,
  settingsOpen: false,
  recentsOpen: false,
  sleeping: false,
  dragging: false,
  typing: false,
  paws: 0,
  pawPrints: 0,
  toast: null,
  set: (p) => set(p),
}));
