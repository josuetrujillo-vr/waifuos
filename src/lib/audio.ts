import { create } from 'zustand';
import type { Localized } from '../content/types';
import { withBase } from './paths';
import { useSettings } from './store';

export interface Track { id: string; title: Localized; author: string; src: string; duration: number; cover: 'rain' | 'desk' }
export const tracks: Track[] = [
  { id: 'lluvia-2240', title: { es: 'Lluvia, 22:40', en: 'Rain, 10:40 PM' }, author: 'WaifuOS', src: 'assets/audio/lluvia-2240.mp3', duration: 80, cover: 'rain' },
  { id: 'cafe-frio', title: { es: 'Café frío', en: 'Cold coffee' }, author: 'WaifuOS', src: 'assets/audio/cafe-frio.mp3', duration: 72, cover: 'desk' },
];

interface MusicState {
  index: number;
  status: 'idle' | 'loading' | 'playing' | 'paused';
  time: number;
  duration: number;
  repeat: boolean;
  error: boolean;
  everPlayed: boolean;
}
export const useMusic = create<MusicState>(() => ({ index: 0, status: 'idle', time: 0, duration: tracks[0]!.duration, repeat: false, error: false, everPlayed: false }));

/** Un solo elemento de audio para todo el sitio. Se crea con el primer Play. */
let el: HTMLAudioElement | null = null;
const applyVolume = () => {
  const s = useSettings.getState();
  if (el) {
    el.volume = s.volume;
    el.muted = s.muted;
  }
};

function element(): HTMLAudioElement {
  if (el) return el;
  el = new Audio();
  el.preload = 'none';
  el.addEventListener('timeupdate', () => useMusic.setState({ time: el!.currentTime }));
  el.addEventListener('durationchange', () => Number.isFinite(el!.duration) && useMusic.setState({ duration: el!.duration }));
  el.addEventListener('playing', () => useMusic.setState({ status: 'playing', error: false, everPlayed: true }));
  el.addEventListener('pause', () => useMusic.getState().status !== 'idle' && useMusic.setState({ status: 'paused' }));
  el.addEventListener('error', () => el!.getAttribute('src') && useMusic.setState({ status: 'paused', error: true }));
  el.addEventListener('ended', () => {
    if (useMusic.getState().repeat) {
      el!.currentTime = 0;
      void music.play();
    } else void music.next();
  });
  applyVolume();
  return el;
}

let wanted = 0;
const load = (index: number) => {
  const a = element();
  const src = withBase(tracks[index]!.src);
  if (a.getAttribute('src') !== src) {
    a.src = src;
    useMusic.setState({ index, time: 0, duration: tracks[index]!.duration });
  }
  return a;
};

export const music = {
  async play() {
    const token = ++wanted;
    const a = load(useMusic.getState().index);
    useMusic.setState({ status: 'loading', error: false });
    try {
      await a.play();
    } catch {
      // Una pausa durante la carga también rechaza play(): eso no es un error.
      if (token === wanted) useMusic.setState({ status: 'paused', error: true });
    }
  },
  pause() {
    wanted++;
    el?.pause();
    if (useMusic.getState().status === 'loading') useMusic.setState({ status: 'paused' });
  },
  toggle() {
    const st = useMusic.getState().status;
    if (st === 'playing' || st === 'loading') this.pause();
    else void this.play();
  },
  async select(index: number, autoplay = useMusic.getState().status === 'playing') {
    const i = (index + tracks.length) % tracks.length;
    useMusic.setState({ index: i, time: 0, duration: tracks[i]!.duration, error: false });
    if (el) load(i);
    if (autoplay) await this.play();
  },
  next() {
    return this.select(useMusic.getState().index + 1, useMusic.getState().status !== 'idle' && !(el?.paused && !el.ended));
  },
  prev() {
    if ((el?.currentTime ?? 0) > 3) return this.seek(0);
    return this.select(useMusic.getState().index - 1);
  },
  seek(t: number) {
    if (el) el.currentTime = t;
    useMusic.setState({ time: t });
  },
  stop() {
    wanted++;
    useMusic.setState({ status: 'idle', time: 0, error: false });
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
  },
};

/* Ambiente: lluvia y teclado, generado en el momento y solo con permiso ------ */
let ctx: AudioContext | null = null;
let ambientGain: GainNode | null = null;
let keyTimer: ReturnType<typeof setTimeout> | null = null;

function startAmbient() {
  if (ctx) {
    void ctx.resume();
    return;
  }
  ctx = new AudioContext();
  ambientGain = ctx.createGain();
  ambientGain.gain.value = 0;
  ambientGain.connect(ctx.destination);
  const noise = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = noise.getChannelData(c);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      last = last * 0.92 + (Math.random() * 2 - 1) * 0.08;
      d[i] = last * 2.4 + (Math.random() < 0.0006 ? (Math.random() - 0.5) * 0.7 : 0);
    }
  }
  const rain = ctx.createBufferSource();
  rain.buffer = noise;
  rain.loop = true;
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 2600;
  rain.connect(tone).connect(ambientGain);
  rain.start();
  const key = () => {
    if (!ctx || !ambientGain) return;
    if (ctx.state === 'running') {
      const n = 3 + Math.floor(Math.random() * 7);
      for (let i = 0; i < n; i++) {
        const t = ctx.currentTime + i * (0.09 + Math.random() * 0.06);
        const s = ctx.createBufferSource();
        s.buffer = noise;
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 1500 + Math.random() * 1400;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.5, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
        s.connect(f).connect(g).connect(ambientGain);
        s.start(t, Math.random() * 3, 0.05);
      }
    }
    keyTimer = setTimeout(key, 1400 + Math.random() * 3200);
  };
  keyTimer = setTimeout(key, 900);
}

export function syncAudio() {
  applyVolume();
  const s = useSettings.getState();
  const on = s.ambient && !s.muted;
  if (on) startAmbient();
  if (ctx && ambientGain) {
    ambientGain.gain.setTargetAtTime(on ? s.ambientVolume : 0, ctx.currentTime, 0.2);
    if (!s.ambient) void ctx.suspend();
  }
}
/** El ambiente se detiene con la pestaña oculta. La música sigue: la persona la pidió. */
export function ambientVisible(visible: boolean) {
  if (!ctx || !useSettings.getState().ambient) return;
  void (visible ? ctx.resume() : ctx.suspend());
}
export function disposeAmbient() {
  if (keyTimer) clearTimeout(keyTimer);
  void ctx?.close();
  ctx = null;
  ambientGain = null;
}
