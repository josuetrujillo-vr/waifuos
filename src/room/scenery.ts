import * as THREE from 'three';
import type { ObjectId } from '../content/room';
import { ball, byT, color, cyl, loft, merge, mixColor, painted, placed, plane, rbox, ring, seeded, type Paint, type Place, type V3 } from './geo';
import { DESK, KEYBOARD, ROOM, SCREEN, SEAT } from './layout';

export const WOOD = '#dda873';
const WOOD_DARK = '#b57f55';
const CREAM = '#f5e6d0';
const METAL = '#5b5f86';
const INK = '#2a2f55';
const CORAL = '#ff86a2';
const MINT = '#75e7d0';
const AMBER = '#ffd18c';

/** Oclusión pintada: rincones, suelo y hueco bajo la mesa quedan más oscuros. */
function shade(base: string, k = 1): Paint {
  const b = color(base);
  return (p) => {
    let o = 1;
    o *= 1 - 0.34 * k * Math.exp(-Math.max(0, p.y) * 5);
    o *= 1 - 0.3 * k * Math.exp(-Math.max(0, p.z - ROOM.back) * 4.5);
    o *= 1 - 0.3 * k * Math.exp(-Math.max(0, p.x - ROOM.left) * 3.5);
    const under = p.y < 0.72 && Math.abs(p.x) < 0.95 && p.z < -0.95 && p.z > -1.98;
    if (under) o *= 0.62;
    return b.clone().multiplyScalar(o);
  };
}

function shell(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const rnd = seeded(11);
  // Suelo de duela.
  const pw = 0.2;
  for (let i = 0; i < ROOM.w / pw; i++) {
    let z = ROOM.back - rnd() * 0.6;
    while (z < ROOM.front + 0.6) {
      const len = 0.9 + rnd() * 0.7;
      const a = Math.max(z, ROOM.back);
      const b = Math.min(z + len, ROOM.front + 0.6);
      if (b > a) {
        const tone = '#' + mixColor('#96654f', '#b0795c', rnd()).getHexString();
        out.push(plane(pw - 0.006, b - a - 0.006, shade(tone, 1.1), { at: [ROOM.left + pw * (i + 0.5), 0, (a + b) / 2], rot: [-Math.PI / 2, 0, 0] }, 2, 6));
      }
      z += len;
    }
  }
  out.push(plane(ROOM.w, 4.8, '#4a2f38', { at: [0, -0.004, 0.3], rot: [-Math.PI / 2, 0, 0] }));
  // Paredes con hueco para las dos ventanas que hacen esquina.
  const wall = (p: THREE.Vector3) => {
    const c = mixColor('#6d6299', '#564d86', p.y / 3);
    return shadeColor(c, p);
  };
  const back = (x0: number, x1: number, y0: number, y1: number) =>
    out.push(plane(x1 - x0, y1 - y0, wall, { at: [(x0 + x1) / 2, (y0 + y1) / 2, ROOM.back] }, 14, 12));
  const left = (z0: number, z1: number, y0: number, y1: number) =>
    out.push(plane(z1 - z0, y1 - y0, wall, { at: [ROOM.left, (y0 + y1) / 2, (z0 + z1) / 2], rot: [0, Math.PI / 2, 0] }, 14, 12));
  back(WIN_B.x1, ROOM.right, 0, ROOM.h);
  back(ROOM.left, WIN_B.x0, 0, ROOM.h);
  back(WIN_B.x0, WIN_B.x1, 0, WIN_B.y0);
  back(WIN_B.x0, WIN_B.x1, WIN_B.y1, ROOM.h);
  left(WIN_L.z1, ROOM.front, 0, ROOM.h);
  left(ROOM.back, WIN_L.z0, 0, ROOM.h);
  left(WIN_L.z0, WIN_L.z1, 0, WIN_L.y0);
  left(WIN_L.z0, WIN_L.z1, WIN_L.y1, ROOM.h);
  out.push(plane(4, 3, wall, { at: [ROOM.right, 1.5, 0], rot: [0, -Math.PI / 2, 0] }, 14, 12));
  // Zócalo y molduras.
  out.push(rbox(ROOM.w, 0.11, 0.025, shade('#efe2dc'), { at: [0, 0.055, ROOM.back + 0.012] }, 0.006, 1));
  out.push(rbox(0.025, 0.11, 4, shade('#efe2dc'), { at: [ROOM.left + 0.012, 0.055, 0] }, 0.006, 1));
  return out;
}
function shadeColor(c: THREE.Color, p: THREE.Vector3) {
  let o = 1 - 0.3 * Math.exp(-p.y * 3.4);
  o *= 1 - 0.26 * Math.exp(-(p.z - ROOM.back) * 4 - 0.0001) * (p.x < ROOM.left + 0.05 ? 1 : 0);
  o *= 1 - 0.26 * Math.exp(-(p.x - ROOM.left) * 3);
  o *= 1 - 0.18 * Math.exp(-(ROOM.h - p.y) * 3);
  return c.multiplyScalar(o);
}

export const WIN_B = { x0: -2.26, x1: -1.06, y0: 0.86, y1: 2.24 };
export const WIN_L = { z0: -1.86, z1: -0.3, y0: 0.86, y1: 2.24 };

function windows(): THREE.BufferGeometry[] {
  const f = '#f3e9e2';
  const out: THREE.BufferGeometry[] = [];
  const bw = WIN_B.x1 - WIN_B.x0;
  const cx = (WIN_B.x0 + WIN_B.x1) / 2;
  const h = WIN_B.y1 - WIN_B.y0;
  const cy = (WIN_B.y0 + WIN_B.y1) / 2;
  const z = ROOM.back;
  for (const y of [WIN_B.y0, WIN_B.y1]) out.push(rbox(bw + 0.1, 0.06, 0.08, f, { at: [cx, y, z] }, 0.012, 1));
  for (const x of [WIN_B.x0, WIN_B.x1]) out.push(rbox(0.06, h, 0.08, f, { at: [x, cy, z] }, 0.012, 1));
  out.push(rbox(0.035, h, 0.05, f, { at: [cx, cy, z] }, 0.008, 1), rbox(bw, 0.03, 0.05, f, { at: [cx, WIN_B.y0 + h * 0.66, z] }, 0.008, 1));
  out.push(rbox(bw + 0.2, 0.035, 0.2, WOOD, { at: [cx, WIN_B.y0 - 0.02, z + 0.08] }, 0.01, 1));
  const lw = WIN_L.z1 - WIN_L.z0;
  const cz = (WIN_L.z0 + WIN_L.z1) / 2;
  const x = ROOM.left;
  for (const y of [WIN_L.y0, WIN_L.y1]) out.push(rbox(0.08, 0.06, lw + 0.1, f, { at: [x, y, cz] }, 0.012, 1));
  for (const zz of [WIN_L.z0, WIN_L.z1]) out.push(rbox(0.08, h, 0.06, f, { at: [x, cy, zz] }, 0.012, 1));
  out.push(rbox(0.05, h, 0.035, f, { at: [x, cy, cz] }, 0.008, 1), rbox(0.2, 0.035, lw + 0.2, WOOD, { at: [x + 0.08, WIN_L.y0 - 0.02, cz] }, 0.01, 1));
  // Cortina recogida junto al escritorio.
  for (let i = 0; i < 5; i++) {
    const px = WIN_B.x1 + 0.0 + i * 0.034;
    out.push(loft([[px, 2.38, z + 0.09], [px + 0.004, 1.9, z + 0.1], [px - 0.012 * i + 0.02, 1.32, z + 0.1], [px + 0.004, 0.62, z + 0.1]], [0.024, 0.025, 0.018, 0.027], [0.03, 0.034, 0.022, 0.034], [0, 0, 1], i % 2 ? '#8d6fae' : '#9d7dbb', undefined, 8, 3));
  }
  out.push(cyl(0.012, 0.012, bw + 0.42, WOOD_DARK, { at: [cx + 0.06, 2.4, z + 0.09], rot: [0, 0, Math.PI / 2] }, 10));
  out.push(ball(0.024, WOOD_DARK, { at: [cx + 0.06 + bw / 2 + 0.21, 2.4, z + 0.09] }, 10));
  // Plantas del alféizar.
  out.push(...plant([-1.27, WIN_B.y0, z + 0.09], 0.72, 3));
  return out;
}

function plant(at: V3, s: number, seed: number): THREE.BufferGeometry[] {
  const rnd = seeded(seed);
  const out = [
    cyl(0.062 * s, 0.046 * s, 0.1 * s, '#e58e73', { at: [at[0], at[1] + 0.05 * s, at[2]] }, 14),
    cyl(0.068 * s, 0.068 * s, 0.022 * s, '#f0a184', { at: [at[0], at[1] + 0.1 * s, at[2]] }, 14),
  ];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + rnd();
    const r = (0.07 + rnd() * 0.1) * s;
    const h = (0.16 + rnd() * 0.2) * s;
    const [x, y, z] = [at[0], at[1] + 0.1 * s, at[2]];
    out.push(loft([[x, y, z], [x + Math.cos(a) * r * 0.5, y + h * 0.8, z + Math.sin(a) * r * 0.5], [x + Math.cos(a) * r * 1.25, y + h * 0.75, z + Math.sin(a) * r * 1.25]], [0.004 * s, 0.03 * s, 0.002 * s], [0.003 * s, 0.006 * s, 0.002 * s], [0, 1, 0.01], i % 3 ? '#5aa886' : '#7cc79c', undefined, 6, 4));
  }
  return out;
}

export function desk(cables = true): THREE.BufferGeometry[] {
  const { w, h, x, z } = DESK;
  const grain: Paint = (p) => mixColor(WOOD, '#cf9762', 0.5 + 0.5 * Math.sin(p.z * 46 + Math.sin(p.x * 5) * 1.6)).multiplyScalar(1 - 0.16 * Math.exp(-(p.z + 1.78) * 6));
  const top = placed(new THREE.BoxGeometry(w, 0.036, 0.8, 14, 1, 20), { at: [x, h - 0.018, z] });
  const out = [
    painted(top, grain),
    rbox(w + 0.012, 0.042, 0.02, WOOD_DARK, { at: [x, h - 0.02, z + 0.4] }, 0.008),
    rbox(0.42, 0.62, 0.66, shade('#e9dccb'), { at: [-0.67, 0.4, z] }, 0.014),
    rbox(0.06, 0.71, 0.06, shade('#e9dccb'), { at: [0.86, 0.355, z + 0.32] }, 0.012),
    rbox(0.06, 0.71, 0.06, shade('#e9dccb'), { at: [0.86, 0.355, z - 0.32] }, 0.012),
    rbox(0.05, 0.05, 0.6, shade('#e9dccb'), { at: [0.86, 0.12, z] }, 0.01),
  ];
  for (let i = 0; i < 3; i++) {
    const y = 0.2 + i * 0.2;
    out.push(rbox(0.38, 0.18, 0.02, shade(i === 1 ? '#f3c5a9' : '#f8ecdc'), { at: [-0.67, y, z + 0.335] }, 0.008));
    out.push(cyl(0.012, 0.012, 0.1, CORAL, { at: [-0.67, y + 0.03, z + 0.355], rot: [0, 0, Math.PI / 2] }, 8));
  }
  if (!cables) return out;
  // Canaleta y cables sujetos bajo la mesa.
  out.push(rbox(1.0, 0.05, 0.1, METAL, { at: [0.28, 0.64, z - 0.3] }, 0.01));
  out.push(loft([[0.3, 0.64, z - 0.3], [0.34, 0.4, z - 0.32], [0.3, 0.16, z - 0.34], [0.36, 0.02, z - 0.36]], [0.008, 0.008, 0.008, 0.008], [0.008, 0.008, 0.008, 0.008], [1, 0, 0], INK, undefined, 6, 5));
  out.push(loft([[-0.18, 0.99, -1.67], [-0.14, 0.84, -1.74], [-0.1, 0.755, -1.76]], [0.006, 0.006, 0.006], [0.006, 0.006, 0.006], [1, 0, 0], INK, undefined, 6, 5));
  out.push(rbox(0.05, 0.02, 0.05, '#4d5180', { at: [0.32, 0.62, z - 0.24] }, 0.005, 1));
  return out;
}

export function deskProps(): THREE.BufferGeometry[] {
  const y = DESK.h;
  const out: THREE.BufferGeometry[] = [];
  // Alfombrilla.
  out.push(rbox(0.72, 0.006, 0.31, '#4a4a86', { at: [0.17, y + 0.004, -1.14], rot: [0, KEYBOARD.yaw, 0] }, 0.003, 1));
  // Teclado mecánico.
  const k: Place = { at: KEYBOARD.at, rot: [0.05, KEYBOARD.yaw, 0] };
  const kb: THREE.BufferGeometry[] = [rbox(0.36, 0.022, 0.13, CREAM, { at: [0, 0, 0] }, 0.008)];
  const rows = [14, 14, 13, 12];
  rows.forEach((n, r) => {
    for (let i = 0; i < n; i++) {
      const c = (r === 0 && i === 0) || (r === 2 && i === n - 1) ? CORAL : i === 0 || i === n - 1 ? '#8f95c4' : r === 1 && i === 7 ? MINT : '#fffaf2';
      kb.push(rbox(0.33 / n - 0.004, 0.012, 0.0205, c, { at: [-0.165 + (0.33 / n) * (i + 0.5), 0.016, -0.046 + r * 0.0245] }, 0.003, 1));
    }
  });
  kb.push(rbox(0.15, 0.012, 0.0205, MINT, { at: [0, 0.016, 0.052] }, 0.003, 1));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) kb.push(rbox(0.028, 0.012, 0.0205, '#8f95c4', { at: [s * (0.095 + i * 0.031), 0.016, 0.052] }, 0.003, 1));
  out.push(...kb.map((g) => placed(g, k)));
  // Ratón.
  out.push(ball(0.032, CREAM, { at: [0.37, y + 0.016, -1.28], scale: [0.85, 0.55, 1.4], rot: [0, 0.4, 0] }, 16));
  // Taza.
  out.push(cyl(0.036, 0.032, 0.085, '#ef7d92', { at: [0.3, y + 0.043, -1.5] }, 22), cyl(0.031, 0.031, 0.004, '#4b2b2b', { at: [0.3, y + 0.0855, -1.5] }, 20));
  out.push(ring(0.024, 0.007, '#ef7d92', { at: [0.338, y + 0.045, -1.49], rot: [0, -0.4, 0] }));
  // Consola portátil.
  const cs: Place = { at: [0.8, y + 0.012, -1.16], rot: [0, 0.25, 0] };
  out.push(...[
    rbox(0.2, 0.018, 0.085, '#6d6fb5', {}, 0.009),
    rbox(0.1, 0.004, 0.06, '#1c2140', { at: [0, 0.0098, 0] }, 0.002, 1),
    rbox(0.043, 0.019, 0.086, CORAL, { at: [-0.082, 0, 0] }, 0.009),
    rbox(0.043, 0.019, 0.086, MINT, { at: [0.082, 0, 0] }, 0.009),
    cyl(0.009, 0.009, 0.01, INK, { at: [-0.082, 0.012, -0.016] }, 12),
    cyl(0.009, 0.009, 0.01, INK, { at: [0.082, 0.012, 0.012] }, 12),
  ].map((g) => placed(g, cs)));
  // Placa electrónica sobre un soporte.
  const pcb: Place = { at: [0.84, y + 0.06, -1.5], rot: [-1.15, 0, -0.1] };
  const chips: THREE.BufferGeometry[] = [rbox(0.15, 0.006, 0.11, '#2f9c7c', {}, 0.004, 1), rbox(0.034, 0.012, 0.034, '#22264a', { at: [-0.01, 0.007, 0] }, 0.003, 1)];
  for (let i = 0; i < 6; i++) chips.push(rbox(0.012, 0.01, 0.008, i % 2 ? AMBER : '#d9def8', { at: [-0.06 + i * 0.024, 0.006, 0.042] }, 0.002, 1));
  for (let i = 0; i < 3; i++) chips.push(cyl(0.006, 0.006, 0.018, i ? '#8f95c4' : CORAL, { at: [0.045, 0.011, -0.036 + i * 0.018] }, 10));
  chips.push(rbox(0.028, 0.014, 0.022, '#c6cbe8', { at: [-0.066, 0.008, -0.024] }, 0.003, 1));
  out.push(...chips.map((g) => placed(g, pcb)), rbox(0.09, 0.012, 0.05, WOOD_DARK, { at: [0.84, y + 0.006, -1.49] }, 0.004, 1));
  // Notas y lápices.
  out.push(cyl(0.032, 0.03, 0.09, '#8f7fd0', { at: [-0.88, y + 0.045, -1.1] }, 16));
  for (let i = 0; i < 4; i++) out.push(cyl(0.0045, 0.0045, 0.15, [CORAL, AMBER, MINT, CREAM][i]!, { at: [-0.88 + Math.cos(i * 1.7) * 0.014, y + 0.1, -1.1 + Math.sin(i * 1.7) * 0.014], rot: [Math.sin(i) * 0.16, 0, Math.cos(i * 2) * 0.16] }, 8));
  return out;
}

export const LAMP_HEAD: V3 = [-0.62, 1.23, -1.5];
function lamp(): THREE.BufferGeometry[] {
  const y = DESK.h;
  const c = '#f2a65e';
  const head: Place = { at: LAMP_HEAD, rot: [0.42, 0, 0.5] };
  return [
    cyl(0.07, 0.078, 0.022, c, { at: [-0.82, y + 0.011, -1.66] }, 24),
    loft([[-0.82, y + 0.02, -1.66], [-0.9, 1.05, -1.66]], [0.0095, 0.0095], [0.0095, 0.0095], [0, 0, 1], CREAM, undefined, 8),
    ball(0.018, c, { at: [-0.9, 1.05, -1.66] }, 12),
    loft([[-0.9, 1.05, -1.66], [-0.66, 1.31, -1.53]], [0.0095, 0.0095], [0.0095, 0.0095], [0, 0, 1], CREAM, undefined, 8),
    ball(0.018, c, { at: [-0.66, 1.31, -1.53] }, 12),
    placed(cyl(0.032, 0.088, 0.095, c, { at: [0, 0.035, 0] }, 26), head),
    placed(cyl(0.026, 0.032, 0.03, c, { at: [0, 0.096, 0] }, 20), head),
  ];
}

function monitorBody(): THREE.BufferGeometry[] {
  const [x, y, z] = SCREEN.at;
  return [
    rbox(SCREEN.w + 0.036, SCREEN.h + 0.036, 0.026, '#343a66', { at: [x, y, z - 0.0145] }, 0.012, 3),
    rbox(SCREEN.w + 0.036, 0.028, 0.03, '#454c80', { at: [x, y - SCREEN.h / 2 - 0.026, z - 0.0135] }, 0.009),
    rbox(0.3, 0.2, 0.03, '#2b3058', { at: [x, y, z - 0.04] }, 0.012),
    rbox(0.055, 0.32, 0.028, '#8f95c4', { at: [x, 0.92, z - 0.058] }, 0.01),
    rbox(0.27, 0.014, 0.19, '#8f95c4', { at: [x, DESK.h + 0.007, z - 0.03] }, 0.006),
  ];
}

function shelf(): THREE.BufferGeometry[] {
  const y = 1.72;
  const z = -1.89;
  const out = [rbox(0.9, 0.03, 0.2, WOOD, { at: [0.36, y, z] }, 0.008)];
  for (const x of [0.02, 0.7]) out.push(rbox(0.024, 0.1, 0.13, WOOD_DARK, { at: [x, y - 0.06, z - 0.03] }, 0.006, 1));
  // Figura 1: robot original con antena.
  const r: Place = { at: [0.1, y + 0.015, z + 0.01], rot: [0, -0.35, 0] };
  out.push(...[
    rbox(0.036, 0.05, 0.036, '#7f86c9', { at: [-0.022, 0.025, 0] }, 0.008), rbox(0.036, 0.05, 0.036, '#7f86c9', { at: [0.022, 0.025, 0] }, 0.008),
    rbox(0.098, 0.084, 0.07, MINT, { at: [0, 0.09, 0] }, 0.018), rbox(0.05, 0.03, 0.01, CREAM, { at: [0, 0.092, 0.034] }, 0.004, 1),
    rbox(0.024, 0.07, 0.03, '#4fbfa9', { at: [-0.064, 0.088, 0] }, 0.01), rbox(0.024, 0.07, 0.03, '#4fbfa9', { at: [0.064, 0.1, 0.006], rot: [0, 0, 0.5] }, 0.01),
    rbox(0.112, 0.078, 0.084, CREAM, { at: [0, 0.173, 0] }, 0.022), rbox(0.086, 0.04, 0.01, INK, { at: [0, 0.173, 0.04] }, 0.005, 1),
    ball(0.007, AMBER, { at: [-0.018, 0.174, 0.046] }, 8), ball(0.007, AMBER, { at: [0.018, 0.174, 0.046] }, 8),
    cyl(0.003, 0.003, 0.03, METAL, { at: [0.02, 0.225, 0] }, 6), ball(0.009, CORAL, { at: [0.02, 0.243, 0] }, 10),
  ].map((g) => placed(g, r)));
  // Figura 2: gato guardián con casco.
  const g2: Place = { at: [0.34, y + 0.015, z + 0.01], rot: [0, -0.3, 0] };
  out.push(...[
    ball(0.055, '#f0a184', { at: [0, 0.05, 0], scale: [0.95, 1, 0.85] }), ball(0.032, CREAM, { at: [0, 0.046, 0.03], scale: [0.9, 1.1, 0.6] }, 12),
    ball(0.056, '#f0a184', { at: [0, 0.135, 0.004], scale: [1.1, 0.92, 0.95] }),
    cyl(0.001, 0.021, 0.04, '#f0a184', { at: [-0.036, 0.187, 0], rot: [0, 0, 0.25] }, 8), cyl(0.001, 0.021, 0.04, '#f0a184', { at: [0.036, 0.187, 0], rot: [0, 0, -0.25] }, 8),
    ring(0.058, 0.009, '#6d6fb5', { at: [0, 0.14, 0], rot: [0, 0, 0] }, Math.PI), ball(0.006, INK, { at: [-0.02, 0.137, 0.054] }, 8), ball(0.006, INK, { at: [0.02, 0.137, 0.054] }, 8), ball(0.005, CORAL, { at: [0, 0.124, 0.058] }, 8),
    loft([[0.03, 0.02, -0.03], [0.08, 0.03, -0.02], [0.085, 0.075, 0]], [0.012, 0.011, 0.007], [0.012, 0.011, 0.007], [0, 0, 1], '#d9836a', undefined, 8, 4),
  ].map((g) => placed(g, g2)));
  out.push(...plant([0.72, y + 0.015, z], 0.72, 8));
  const books: [string, number, number][] = [['#8f7fd0', 0.03, 0.17], ['#f5e6d0', 0.024, 0.15], ['#ef7d92', 0.034, 0.18]];
  let bx = 0.5;
  for (const [c, w, h] of books) {
    out.push(rbox(w, h, 0.12, c, { at: [bx + w / 2, y + 0.015 + h / 2, z] }, 0.004, 1));
    bx += w + 0.003;
  }
  // Tablero de clavijas.
  out.push(rbox(0.34, 0.74, 0.018, '#e9cfae', { at: [-0.79, 1.44, -1.985] }, 0.01));
  for (let i = 0; i < 5; i++) for (let j = 0; j < 10; j++) out.push(cyl(0.005, 0.005, 0.003, '#a37a58', { at: [-0.79 + (i - 2) * 0.062, 1.44 + (j - 4.5) * 0.07, -1.975], rot: [Math.PI / 2, 0, 0] }, 6));
  for (const y2 of [1.665, 1.335]) out.push(cyl(0.007, 0.007, 0.07, METAL, { at: [-0.79, y2, -1.945], rot: [Math.PI / 2 - 0.2, 0, 0] }, 8));
  out.push(rbox(0.07, 0.07, 0.003, AMBER, { at: [-0.7, 1.74, -1.973], rot: [0, 0, 0.06] }, 0.001, 1), rbox(0.07, 0.07, 0.003, '#a7dfe0', { at: [-0.9, 1.72, -1.973], rot: [0, 0, -0.08] }, 0.001, 1));
  // Cuadro con el gato de corchetes.
  const fx = 1.08;
  out.push(rbox(0.4, 0.5, 0.025, CREAM, { at: [fx, 1.72, -1.985] }, 0.008), rbox(0.33, 0.43, 0.012, '#2f3568', { at: [fx, 1.72, -1.974] }, 0.004, 1));
  for (const s of [-1, 1]) {
    out.push(rbox(0.016, 0.17, 0.008, CREAM, { at: [fx + s * 0.085, 1.71, -1.965] }, 0.003, 1), rbox(0.05, 0.016, 0.008, CREAM, { at: [fx + s * 0.068, 1.63, -1.965] }, 0.003, 1));
    out.push(rbox(0.066, 0.016, 0.008, CREAM, { at: [fx + s * 0.062, 1.777, -1.965], rot: [0, 0, s * 0.62] }, 0.003, 1));
  }
  out.push(ball(0.018, CORAL, { at: [fx, 1.69, -1.965], scale: [1, 1, 0.4] }, 12));
  return out;
}

export function chair(): THREE.BufferGeometry[] {
  const c = '#f1dccb';
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    parts.push(rbox(0.28, 0.03, 0.045, METAL, { at: [Math.cos(a) * 0.15, 0.075, Math.sin(a) * 0.15], rot: [0, -a, 0] }, 0.012), ball(0.027, INK, { at: [Math.cos(a) * 0.28, 0.028, Math.sin(a) * 0.28] }, 10));
  }
  parts.push(cyl(0.026, 0.034, 0.32, METAL, { at: [0, 0.24, 0] }, 14), rbox(0.3, 0.03, 0.3, METAL, { at: [0, 0.395, 0] }, 0.012));
  parts.push(rbox(0.5, 0.085, 0.48, c, { at: [0, 0.44, 0.02] }, 0.04, 4));
  parts.push(loft([[0, 0.4, 0.2], [0, 0.45, 0.25], [0, 0.6, 0.235]], [0.03, 0.03, 0.03], [0.014, 0.014, 0.014], [1, 0, 0], METAL, undefined, 8, 4));
  parts.push(rbox(0.44, 0.3, 0.06, c, { at: [0, 0.7, 0.2], rot: [-0.08, 0, 0] }, 0.03, 4), rbox(0.34, 0.018, 0.064, CORAL, { at: [0, 0.62, 0.199], rot: [-0.08, 0, 0] }, 0.008));
  const place: Place = { at: [SEAT.x, 0, SEAT.z], rot: [0, SEAT.yaw, 0] };
  return parts.map((g) => placed(g, place));
}

function rug(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const bands: [number, string][] = [[1, '#c9808f'], [0.965, '#ecdccb'], [0.88, '#8d7fb8'], [0.855, '#ecdccb'], [0.8, '#d98f8a'], [0.785, '#ecdccb']];
  bands.forEach(([s, c], i) => {
    // Tejido: pequeñas variaciones por anillo y por sector.
    const g = new THREE.RingGeometry(0.001, 1, 56, i ? 2 : 1);
    const p: Paint = (v) => {
      const dx = (v.x - 0.15) / 1.5;
      const dz = (v.z + 0.2) / 1.05;
      const r = Math.hypot(dx, dz);
      return color(c).multiplyScalar(0.94 + 0.05 * Math.sin(r * 88) + 0.02 * Math.sin(Math.atan2(dz, dx) * 60));
    };
    out.push(painted(placed(placed(g, { rot: [-Math.PI / 2, 0, 0] }), { at: [0.15, 0.006 + i * 0.0016, -0.2], scale: [1.5 * s, 1, 1.05 * s] }), p));
  });
  return out;
}

export function pouf(): THREE.BufferGeometry[] {
  const at: V3 = [-1.32, 0, -1.28];
  const segs = 10;
  const out: THREE.BufferGeometry[] = [ball(0.27, '#7fb8b0', { at: [at[0], 0.2, at[2]], scale: [1, 0.74, 1] }, 22)];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    out.push(loft([[at[0] + Math.cos(a) * 0.06, 0.398, at[2] + Math.sin(a) * 0.06], [at[0] + Math.cos(a) * 0.22, 0.33, at[2] + Math.sin(a) * 0.22], [at[0] + Math.cos(a) * 0.275, 0.2, at[2] + Math.sin(a) * 0.275], [at[0] + Math.cos(a) * 0.2, 0.05, at[2] + Math.sin(a) * 0.2]], [0.005, 0.005, 0.005, 0.005], [0.005, 0.005, 0.005, 0.005], [0, 1, 0.1], '#5d9a93', undefined, 6, 4));
  }
  out.push(ball(0.24, '#f3dcc7', { at: [at[0], 0.4, at[2]], scale: [1, 0.2, 1] }, 20));
  return out;
}

/** Hoja grande con nervio marcado para la planta de piso. */
function bigLeaf(base: V3, a: number, len: number, rise: number, tone: string): THREE.BufferGeometry[] {
  const [x, y, z] = base;
  const dx = Math.cos(a);
  const dz = Math.sin(a);
  const tip: V3 = [x + dx * len, y + rise * 0.72, z + dz * len];
  const mid: V3 = [x + dx * len * 0.52, y + rise, z + dz * len * 0.52];
  return [
    loft([base, [x + dx * len * 0.16, y + rise * 0.62, z + dz * len * 0.16], mid], [0.008, 0.007, 0.005], [0.008, 0.007, 0.005], [0, 1, 0.01], '#4b9a7b', undefined, 6, 3),
    loft([[x + dx * len * 0.4, y + rise * 0.97, z + dz * len * 0.4], [x + dx * len * 0.56, y + rise * 1.01, z + dz * len * 0.56], [x + dx * len * 0.78, y + rise * 0.93, z + dz * len * 0.78], tip], [0.02, 0.105, 0.085, 0.002], [0.004, 0.009, 0.008, 0.002], [0, 1, 0.01], tone, undefined, 10, 3),
  ];
}
function corner(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const at: V3 = [2.02, 0, -0.86];
  out.push(cyl(0.17, 0.13, 0.3, '#f0d9c3', { at: [at[0], 0.15, at[2]] }, 26), cyl(0.176, 0.176, 0.03, '#fff0dd', { at: [at[0], 0.3, at[2]] }, 26), cyl(0.155, 0.155, 0.01, '#5a3b3b', { at: [at[0], 0.312, at[2]] }, 22));
  const rnd = seeded(31);
  for (let i = 0; i < 11; i++) out.push(...bigLeaf([at[0], 0.31, at[2]], i * 2.4 + 0.5, 0.26 + rnd() * 0.24, 0.5 + rnd() * 0.75, ['#4fa583', '#63bd96', '#3f8f74'][i % 3]!).map((g) => clampX(g, 2.36)));
  // Reloj de pared: 22:40.
  const c: Place = { at: [2.375, 1.98, -1.18], rot: [0, -Math.PI / 2, 0] };
  const hand = (deg: number, len: number, w: number, tone: string, z: number) => placed(rbox(w, len, 0.008, tone, { at: [0, len / 2 - 0.012, z] }, 0.003), { rot: [0, 0, (-deg * Math.PI) / 180] });
  out.push(...[
    cyl(0.17, 0.17, 0.035, '#e58e73', { rot: [Math.PI / 2, 0, 0] }, 36), cyl(0.147, 0.147, 0.01, '#fff6e8', { at: [0, 0, 0.018], rot: [Math.PI / 2, 0, 0] }, 34),
    ...Array.from({ length: 12 }, (_, i) => placed(rbox(0.007, i % 3 ? 0.014 : 0.026, 0.006, INK, { at: [0, 0.122, 0.024] }, 0.002), { rot: [0, 0, (i * Math.PI) / 6] })),
    hand(320, 0.078, 0.013, INK, 0.028), hand(240, 0.112, 0.009, INK, 0.034), ball(0.011, CORAL, { at: [0, 0, 0.036] }, 10),
  ].map((g) => placed(g, c)));
  return out;
}
/** Evita que las hojas atraviesen la pared. */
function clampX(g: THREE.BufferGeometry, max: number) {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) if (p.getX(i) > max) p.setX(i, max);
  return g;
}

function floorThings(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = corner();
  // Cesto con cables y una mochila junto al librero.
  out.push(cyl(0.15, 0.12, 0.26, '#d9a871', { at: [1.12, 0.13, -1.72] }, 20), ring(0.15, 0.013, '#b57f55', { at: [1.12, 0.26, -1.72], rot: [Math.PI / 2, 0, 0] }));
  out.push(ring(0.08, 0.012, INK, { at: [1.1, 0.27, -1.7], rot: [1.2, 0.3, 0] }), ring(0.06, 0.011, CORAL, { at: [1.17, 0.28, -1.75], rot: [1.4, -0.3, 0] }));
  return out;
}

export function bookshelfGeo(): THREE.BufferGeometry {
  const x = 1.78;
  const z = -1.82;
  const out = [
    rbox(0.03, 1.96, 0.3, WOOD, { at: [x - 0.4, 0.98, z] }, 0.008, 1), rbox(0.03, 1.96, 0.3, WOOD, { at: [x + 0.4, 0.98, z] }, 0.008, 1),
    rbox(0.8, 1.94, 0.012, '#8a5c4c', { at: [x, 0.98, z - 0.14] }, 0.004, 1),
  ];
  const levels = [0.06, 0.45, 0.84, 1.23, 1.6, 1.95];
  for (const y of levels) out.push(rbox(0.8, 0.028, 0.3, WOOD, { at: [x, y, z] }, 0.008, 1));
  const rnd = seeded(23);
  const cols = ['#8f7fd0', '#f5e6d0', '#ef7d92', '#6fc2b2', '#f2b36b', '#5c68b8', '#c9cdec', '#d4627d'];
  for (let l = 0; l < 5; l++) {
    let bx = x - 0.37;
    const max = x + (l === 3 ? 0.08 : l === 1 ? 0.16 : 0.34);
    while (bx < max) {
      const w = 0.022 + rnd() * 0.026;
      const h = 0.19 + rnd() * 0.11;
      const c = cols[Math.floor(rnd() * cols.length)]!;
      const lean = rnd() > 0.93 ? 0.16 : 0;
      out.push(rbox(w, h, 0.18 + rnd() * 0.04, c, { at: [bx + w / 2 + lean * 0.1, levels[l]! + 0.014 + h / 2, z + 0.01], rot: [0, 0, -lean] }, 0.004, 1));
      if (rnd() > 0.5) out.push(painted(placed(new THREE.BoxGeometry(w + 0.001, 0.014, 0.225), { at: [bx + w / 2, levels[l]! + 0.014 + h * 0.76, z + 0.012] }), '#fff3df'));
      bx += w + 0.003 + lean * 0.25;
    }
  }
  // Globo terráqueo y caja.
  out.push(ball(0.085, '#7aa7e0', { at: [x + 0.23, 1.23 + 0.13, z + 0.02] }, 18), ball(0.05, '#8fd3a5', { at: [x + 0.2, 1.23 + 0.16, z + 0.055] }, 12), cyl(0.045, 0.055, 0.02, WOOD_DARK, { at: [x + 0.23, 1.254, z + 0.02] }, 16));
  out.push(rbox(0.17, 0.15, 0.2, '#e9a77f', { at: [x + 0.26, 0.45 + 0.09, z + 0.01] }, 0.012), rbox(0.05, 0.03, 0.01, CREAM, { at: [x + 0.26, 0.55, z + 0.112] }, 0.003, 1));
  out.push(...plant([x - 0.16, 1.964, z], 1, 5));
  return merge(out);
}

/** Piezas que responden por separado al foco. Las luces van aparte porque cambian de color. */
export function interactive(): Record<Exclude<ObjectId, 'nami' | 'cat'>, { geo: THREE.BufferGeometry; glow?: { geo: THREE.BufferGeometry; off: string; on: string } }> {
  const y = DESK.h;
  const lp: Place = { at: [-0.66, y + 0.008, -1.27], rot: [0, 0.3, 0] };
  const laptop = [
    rbox(0.33, 0.014, 0.22, '#c9cdec', {}, 0.006), rbox(0.28, 0.003, 0.1, '#4a4f86', { at: [0, 0.0075, -0.035] }, 0.001, 1), rbox(0.09, 0.002, 0.055, '#aeb4dc', { at: [0, 0.0078, 0.07] }, 0.001, 1),
    rbox(0.33, 0.21, 0.01, '#c9cdec', { at: [0, 0.103, -0.142], rot: [-0.3, 0, 0] }, 0.005), rbox(0.3, 0.175, 0.004, '#232a55', { at: [0, 0.106, -0.1345], rot: [-0.3, 0, 0] }, 0.002, 1),
    rbox(0.12, 0.012, 0.002, MINT, { at: [-0.07, 0.15, -0.119], rot: [-0.3, 0, 0] }, 0.001, 1), rbox(0.17, 0.009, 0.002, '#8f95c4', { at: [-0.045, 0.126, -0.126], rot: [-0.3, 0, 0] }, 0.001, 1),
    rbox(0.14, 0.009, 0.002, CORAL, { at: [-0.03, 0.104, -0.133], rot: [-0.3, 0, 0] }, 0.001, 1), rbox(0.19, 0.009, 0.002, '#8f95c4', { at: [-0.035, 0.082, -0.14], rot: [-0.3, 0, 0] }, 0.001, 1),
  ].map((g) => placed(g, lp));
  const laptopLed = placed(rbox(0.03, 0.005, 0.004, '#ffffff', { at: [0.12, 0.001, 0.111] }, 0.001, 1), lp);

  const bd: Place = { at: [-0.79, 1.47, -1.95], rot: [-0.03, 0, 0.03] };
  const badge = [
    loft([[-0.004, 0.2, 0.012], [-0.036, 0.13, 0.012], [0, 0.062, 0.006]], [0.008, 0.008, 0.008], [0.002, 0.002, 0.002], [0, 0, 1], CORAL, undefined, 6, 5),
    loft([[0.004, 0.2, 0.012], [0.036, 0.13, 0.014], [0, 0.062, 0.006]], [0.008, 0.008, 0.008], [0.002, 0.002, 0.002], [0, 0, 1], CORAL, undefined, 6, 5),
    rbox(0.115, 0.155, 0.008, '#fff9ef', { at: [0, -0.025, 0] }, 0.004), rbox(0.115, 0.036, 0.009, '#5c68b8', { at: [0, 0.034, 0.0005] }, 0.004, 1),
    rbox(0.048, 0.055, 0.004, MINT, { at: [-0.024, -0.02, 0.004] }, 0.002, 1), ball(0.013, '#4a3a5c', { at: [-0.024, -0.012, 0.006], scale: [1, 1, 0.3] }, 10), rbox(0.03, 0.016, 0.003, '#4a3a5c', { at: [-0.024, -0.036, 0.006] }, 0.001, 1),
    rbox(0.036, 0.007, 0.003, INK, { at: [0.028, -0.006, 0.0045] }, 0.001, 1), rbox(0.028, 0.006, 0.003, '#8f95c4', { at: [0.024, -0.024, 0.0045] }, 0.001, 1), rbox(0.082, 0.007, 0.003, '#8f95c4', { at: [0, -0.07, 0.0045] }, 0.001, 1),
    rbox(0.026, 0.02, 0.008, METAL, { at: [0, 0.057, 0.002] }, 0.003, 1),
  ].map((g) => placed(g, bd));

  const sv: Place = { at: [0.62, y, -1.6], rot: [0, -0.2, 0] };
  const server = [
    rbox(0.19, 0.2, 0.2, '#4d5490', { at: [0, 0.104, 0] }, 0.018, 3), rbox(0.17, 0.05, 0.006, '#2b3058', { at: [0, 0.155, 0.1] }, 0.003, 1), rbox(0.17, 0.05, 0.006, '#2b3058', { at: [0, 0.095, 0.1] }, 0.003, 1),
    ...Array.from({ length: 7 }, (_, i) => rbox(0.006, 0.026, 0.004, '#7f86c9', { at: [-0.064 + i * 0.012, 0.095, 0.104] }, 0.001, 1)),
    ...Array.from({ length: 7 }, (_, i) => rbox(0.006, 0.026, 0.004, '#7f86c9', { at: [-0.064 + i * 0.012, 0.155, 0.104] }, 0.001, 1)),
    rbox(0.024, 0.02, 0.006, '#c9cdec', { at: [0.05, 0.036, 0.1] }, 0.002, 1), rbox(0.024, 0.02, 0.006, '#c9cdec', { at: [0.02, 0.036, 0.1] }, 0.002, 1),
    rbox(0.2, 0.012, 0.21, '#2b3058', { at: [0, 0.006, 0] }, 0.004, 1),
  ].map((g) => placed(g, sv));
  const leds = merge([0, 1, 2].map((i) => placed(ball(0.0085, '#ffffff', { at: [0.035 + i * 0.022, 0.126, 0.105] }, 10), sv)));

  const ph: Place = { at: [-0.4, y + 0.006, -1.06], rot: [0, 0.35, 0] };
  const phone = [rbox(0.078, 0.01, 0.156, '#ef7d92', {}, 0.005, 3), rbox(0.07, 0.003, 0.146, '#1c2140', { at: [0, 0.0045, 0] }, 0.001, 1)].map((g) => placed(g, ph));
  const phoneScreen = placed(rbox(0.066, 0.001, 0.14, '#ffffff', { at: [0, 0.0064, 0] }, 0.0004, 1), ph);

  const fl: Place = { at: [-0.17, y + 0.004, -1.17], rot: [0, -0.16, 0] };
  const folder = [
    rbox(0.2, 0.006, 0.27, '#f2b36b', {}, 0.002, 1), rbox(0.185, 0.006, 0.255, '#fffaf2', { at: [0.005, 0.006, 0.002], rot: [0, 0.03, 0] }, 0.001, 1),
    rbox(0.2, 0.005, 0.27, '#ffc987', { at: [-0.002, 0.0115, 0], rot: [0, -0.02, 0.012] }, 0.002, 1), rbox(0.07, 0.006, 0.02, '#f2b36b', { at: [0.05, 0.011, -0.142] }, 0.002, 1),
    rbox(0.1, 0.002, 0.034, '#fffaf2', { at: [0, 0.0155, -0.05] }, 0.0005, 1), rbox(0.07, 0.001, 0.005, INK, { at: [0, 0.017, -0.05] }, 0.0004, 1), ring(0.014, 0.0025, CORAL, { at: [0.076, 0.016, 0.1], rot: [Math.PI / 2, 0, 0] }),
  ].map((g) => placed(g, fl));

  const hp: Place = { at: [-0.79, 1.225, -1.91] };
  const headphones = [
    ring(0.082, 0.0105, '#6d6fb5', { at: [0, 0.018, 0] }, Math.PI), ring(0.075, 0.009, CREAM, { at: [0, 0.018, 0.001] }, Math.PI),
    ...[-1, 1].flatMap((s) => [cyl(0.04, 0.04, 0.026, '#6d6fb5', { at: [s * 0.084, -0.012, 0], rot: [0, 0, Math.PI / 2] }, 22), cyl(0.036, 0.036, 0.018, '#3b3f70', { at: [s * 0.066, -0.012, 0], rot: [0, 0, Math.PI / 2] }, 20), cyl(0.018, 0.018, 0.006, AMBER, { at: [s * 0.099, -0.012, 0], rot: [0, 0, Math.PI / 2] }, 16)]),
  ].map((g) => placed(g, hp));

  return {
    monitor: { geo: merge(monitorBody()) },
    laptop: { geo: merge(laptop), glow: { geo: laptopLed, off: '#5b6190', on: '#75e7d0' } },
    badge: { geo: merge(badge) },
    bookshelf: { geo: bookshelfGeo() },
    server: { geo: merge(server), glow: { geo: leds, off: '#4fc9b2', on: '#d8fff6' } },
    phone: { geo: merge(phone), glow: { geo: phoneScreen, off: '#1f2547', on: '#8fe9ff' } },
    folder: { geo: merge(folder) },
    headphones: { geo: merge(headphones) },
  };
}

export const shellGeo = () => merge([...shell(), ...rug()]);
export const furnitureGeo = () => merge([...windows(), ...desk(), ...deskProps(), ...lamp(), ...shelf(), ...chair(), ...floorThings()]);

/** Sombras de contacto suaves, en una sola malla con alfa por vértice. */
type Blob = [V3, number, number, number, number];
export const poufShadow = () => contactShadows([[[-1.32, 0.022, -1.26], 0.36, 0.36, 0.55, 0]]);
export function contactShadows(only?: Blob[]): THREE.BufferGeometry {
  const blobs: Blob[] = only ?? [
    [[0.5, 0.021, -0.7], 0.42, 0.42, 0.5, 0], [[-0.67, 0.004, -1.32], 0.36, 0.52, 0.55, 0], [[0.86, 0.004, -1.38], 0.14, 0.5, 0.4, 0],
    [[1.78, 0.004, -1.72], 0.56, 0.36, 0.55, 0], [[1.12, 0.004, -1.7], 0.22, 0.22, 0.45, 0], [[2.02, 0.004, -0.84], 0.27, 0.27, 0.5, 0],
    [[-0.66, 0.7515, -1.27], 0.22, 0.17, 0.4, 0.3], [[-0.18, 0.7515, -1.63], 0.2, 0.15, 0.35, 0], [[0.62, 0.7515, -1.59], 0.16, 0.16, 0.45, 0], [[0.3, 0.7515, -1.5], 0.065, 0.065, 0.4, 0],
    [[-0.17, 0.7515, -1.17], 0.14, 0.18, 0.35, -0.16], [[-0.4, 0.7515, -1.06], 0.065, 0.11, 0.35, 0.35], [[-0.82, 0.7515, -1.66], 0.11, 0.11, 0.4, 0], [[0.8, 0.7515, -1.16], 0.14, 0.08, 0.35, 0.25], [[-0.88, 0.7515, -1.1], 0.06, 0.06, 0.4, 0],
  ];
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (const [at, rx, rz, a, yaw] of blobs) {
    const o = pos.length / 3;
    pos.push(...at);
    col.push(0.09, 0.05, 0.16, a);
    for (let r = 1; r <= 3; r++)
      for (let i = 0; i < 24; i++) {
        const t = (i / 24) * Math.PI * 2;
        const x = Math.cos(t) * rx * (r / 3);
        const z = Math.sin(t) * rz * (r / 3);
        pos.push(at[0] + x * Math.cos(yaw) + z * Math.sin(yaw), at[1], at[2] - x * Math.sin(yaw) + z * Math.cos(yaw));
        col.push(0.09, 0.05, 0.16, a * [0.8, 0.35, 0][r - 1]!);
      }
    for (let i = 0; i < 24; i++) {
      const j = (i + 1) % 24;
      idx.push(o, o + 1 + j, o + 1 + i);
      for (let r = 0; r < 2; r++) {
        const p = o + 1 + r * 24;
        idx.push(p + i, p + j, p + 24 + i, p + j, p + 24 + j, p + 24 + i);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return g;
}

/** Azoteas de Aguascalientes de noche, con tinacos y el Cerro del Muerto al fondo. */
export function cityTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1280;
  const x = c.getContext('2d')!;
  x.scale(2, 2);
  const sky = x.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, '#1b2150');
  sky.addColorStop(0.5, '#3a3f86');
  sky.addColorStop(0.72, '#7361a4');
  sky.addColorStop(1, '#a5748f');
  x.fillStyle = sky;
  x.fillRect(0, 0, 1024, 640);
  x.fillStyle = 'rgba(180,170,230,0.13)';
  for (const [a, b, w, h] of [[180, 120, 300, 34], [560, 70, 380, 42], [820, 180, 280, 28], [330, 220, 420, 26]] as const) {
    x.beginPath();
    x.ellipse(a, b, w / 2, h / 2, 0, 0, 7);
    x.fill();
  }
  x.fillStyle = '#2f3166';
  x.beginPath();
  x.moveTo(0, 430);
  for (const [a, b] of [[90, 410], [170, 372], [240, 352], [300, 366], [345, 378], [395, 352], [470, 338], [560, 348], [640, 372], [720, 396], [860, 412], [1024, 424]] as const) x.lineTo(a, b);
  x.lineTo(1024, 640);
  x.lineTo(0, 640);
  x.fill();
  const r = seeded(5);
  for (const [base, tone, n, k] of [[452, '#2b2f63', 30, 0.55], [492, '#232755', 22, 0.75], [560, '#1a1e45', 15, 1.05]] as const) {
    let px = -20;
    for (let i = 0; i < n; i++) {
      const w = (44 + r() * 52) * k;
      const h = (22 + r() * 62) * k;
      x.fillStyle = tone;
      x.fillRect(px, base - h, w + 2, 640);
      if (r() > 0.45) {
        x.fillRect(px + w * 0.3, base - h - 15 * k, 15 * k, 11 * k);
        x.fillRect(px + w * 0.3 + 2, base - h - 5 * k, 2, 6 * k);
        x.fillRect(px + w * 0.3 + 11 * k, base - h - 5 * k, 2, 6 * k);
      } else if (r() > 0.4) x.fillRect(px + w * 0.6, base - h - 24 * k, 2, 26 * k);
      for (let yy = base - h + 8 * k; yy < 640; yy += 12 * k)
        for (let xx = px + 6 * k; xx < px + w - 6 * k; xx += 10 * k)
          if (r() > 0.76) {
            x.fillStyle = ['#ffd18c', '#ffb878', '#ffe6b8', '#9fc3ff'][Math.floor(r() * 4)]!;
            x.globalAlpha = 0.5 + r() * 0.5;
            x.fillRect(xx, yy, 3.4 * k, 4.6 * k);
          }
      x.globalAlpha = 1;
      px += w;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export { byT };
