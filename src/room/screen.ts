import * as THREE from 'three';
import { appDef } from '../apps/registry';
import { useSettings, useWm } from '../lib/store';
import { APP_IDS } from '../lib/wm';

const W = 1024;
const H = 576;

/** Pinta en el monitor un resumen del escritorio: fondo, iconos y títulos. Sin contenido de las apps. */
export function createScreen() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const x = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const draw = () => {
    const { wm, area } = useWm.getState();
    const light = useSettings.getState().theme === 'light';
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#39418f');
    g.addColorStop(1, '#232a66');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(117,231,208,0.12)';
    x.beginPath();
    x.arc(W * 0.6, H * 0.5, 190, 0, 7);
    x.fill();
    cat(x, W * 0.6, H * 0.49, 1);
    const bar = light ? '#fbfaff' : '#1b2036';
    const ink = light ? '#1b2036' : '#f6f3ff';
    const tones = ['#ff86a2', '#75e7d0', '#ffd18c'];
    APP_IDS.forEach((_, i) => {
      const cx = 36 + Math.floor(i / 5) * 76;
      const cy = 56 + (i % 5) * 84;
      x.fillStyle = '#2b3255';
      round(x, cx, cy, 40, 40, 9);
      x.fill();
      x.fillStyle = tones[i % 3]!;
      round(x, cx + 9, cy + 10, 22, 7, 3);
      x.fill();
      x.fillStyle = 'rgba(246,243,255,0.75)';
      round(x, cx - 2, cy + 48, 44, 7, 3);
      x.fill();
    });
    const sx = W / Math.max(1, area.w);
    const sy = (H - 76) / Math.max(1, area.h);
    for (const w of wm.wins.filter((v) => !v.minimized).sort((a, b) => a.z - b.z)) {
      const { x: bx, y: by, w: bw, h: bh } = w.bounds;
      const [rx, ry, rw, rh] = [bx * sx, 30 + by * sy, bw * sx, bh * sy];
      x.fillStyle = 'rgba(6,8,18,0.4)';
      round(x, rx + 5, ry + 9, rw, rh, 12);
      x.fill();
      x.fillStyle = bar;
      round(x, rx, ry, rw, rh, 12);
      x.fill();
      x.strokeStyle = wm.focused === w.id ? '#ff86a2' : 'rgba(150,155,190,0.5)';
      x.lineWidth = 2;
      x.stroke();
      x.fillStyle = ink;
      x.font = '600 21px "Space Grotesk Variable", sans-serif';
      x.fillText(appDef(w.id).file, rx + 18, ry + 28, rw - 40);
      x.fillStyle = 'rgba(140,147,190,0.35)';
      for (let i = 0; i < 6 && 58 + i * 34 < rh - 20; i++) {
        round(x, rx + 20, ry + 54 + i * 34, (rw - 40) * [0.62, 0.9, 0.78, 0.5, 0.84, 0.66][i]!, 11, 5);
        x.fill();
      }
    }
    x.fillStyle = bar;
    x.fillRect(0, 0, W, 30);
    x.fillRect(0, H - 46, W, 46);
    x.fillStyle = ink;
    x.font = '600 17px "Space Grotesk Variable", sans-serif';
    x.fillText('WaifuOS', 20, 21);
    cat(x, 32, H - 22, 0.17, ink);
    wm.wins.slice(0, 7).forEach((w, i) => {
      x.fillStyle = wm.focused === w.id ? 'rgba(255,134,162,0.45)' : 'rgba(140,147,190,0.3)';
      round(x, 66 + i * 112, H - 38, 104, 30, 7);
      x.fill();
    });
    texture.needsUpdate = true;
  };
  draw();
  const offs = [
    useWm.subscribe((s, p) => {
      if (s.wm !== p.wm || s.area !== p.area) draw();
    }),
    useSettings.subscribe((s, p) => {
      if (s.theme !== p.theme) draw();
    }),
  ];
  return {
    texture,
    draw,
    dispose() {
      offs.forEach((f) => f());
      texture.dispose();
    },
  };
}
function round(x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, r: number) {
  x.beginPath();
  x.roundRect(a, b, Math.max(1, w), Math.max(1, h), r);
}
/** El gato de corchetes. s = 1 ocupa unos 190 px. */
function cat(x: CanvasRenderingContext2D, cx: number, cy: number, s: number, ink = '#f6f3ff') {
  x.save();
  x.translate(cx, cy);
  x.scale(s * 8, s * 8);
  x.strokeStyle = ink;
  x.lineWidth = 2.6;
  x.lineCap = x.lineJoin = 'round';
  x.beginPath();
  for (const k of [-1, 1]) {
    x.moveTo(k * 2.8, 10);
    x.lineTo(k * 9, 10);
    x.lineTo(k * 9, -10);
    x.lineTo(k * 2.8, -4.8);
  }
  x.stroke();
  x.fillStyle = '#ff86a2';
  x.beginPath();
  x.arc(0, 2.8, 2.7, 0, 7);
  x.fill();
  x.restore();
}
