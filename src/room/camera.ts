import * as THREE from 'three';
import { clamp, fitDistance, lerp, smooth, type Rect } from '../lib/geometry';
import { T_PREPARE, T_TOTAL, T_TRAVEL } from '../lib/transition';
import type { View } from '../lib/zoom';
import { LANDSCAPE, ORBIT, PORTRAIT, POSTER_ASPECT, ROOM, SCREEN, type Shot } from './layout';

const up = new THREE.Vector3(0, 1, 0);
const m = new THREE.Matrix4();
const v = new THREE.Vector3();
const t3 = new THREE.Vector3();

export const isPortrait = (aspect: number) => aspect < 0.8;
export const shotFor = (aspect: number): Shot => (isPortrait(aspect) ? PORTRAIT : LANDSCAPE);

/**
 * Recorte de base en pantallas más anchas que 16:10, igual que el póster con object-fit: cover.
 * Se corta por arriba para no perder al gato; pasado el 26 %, también por abajo para no cortar el monitor.
 */
export function framed(aspect: number, v: View): View {
  const z = Math.max(1, aspect / POSTER_ASPECT);
  const m = 1 - 1 / z;
  return { z: z * v.z, x: v.x / z, y: m - 2 * Math.min(m, 0.26) + v.y / z };
}

export interface CamPose { pos: THREE.Vector3; quat: THREE.Quaternion; fov: number }

/** Encuadre inicial con la órbita limitada; el radio se acorta para no cruzar paredes. */
export function orbitPose(aspect: number, az: number, el: number, out: CamPose): CamPose {
  const s = shotFor(aspect);
  t3.set(...s.target);
  v.set(...s.pos).sub(t3);
  const r0 = v.length();
  const a = Math.atan2(v.x, v.z) + clamp(az, -ORBIT.az, ORBIT.az);
  const e = Math.asin(v.y / r0) + clamp(el, -ORBIT.el, ORBIT.el);
  v.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  let r = r0;
  const wall = ROOM.left + 0.16;
  if (t3.x + v.x * r < wall) r = (wall - t3.x) / v.x;
  if (t3.y + v.y * r > ROOM.h - 0.2) r = Math.min(r, (ROOM.h - 0.2 - t3.y) / v.y);
  out.pos.copy(t3).addScaledVector(v, r);
  m.lookAt(out.pos, t3, up);
  out.quat.setFromRotationMatrix(m);
  out.fov = s.fov;
  return out;
}

const center = new THREE.Vector3();
const normal = new THREE.Vector3();
const end = new THREE.Vector3();
const ctrl = new THREE.Vector3();
const qEnd = new THREE.Quaternion();
const q0 = new THREE.Quaternion();
const corner = new THREE.Vector3();

/** Recorta el encuadre según el zoom; a tamaño completo lo deja intacto. */
export function applyView(cam: THREE.PerspectiveCamera, v: View, w: number, h: number) {
  if (v.z <= 1.0005) {
    if (cam.view?.enabled) cam.clearViewOffset();
    return;
  }
  cam.setViewOffset(w, h, (w / 2) * (1 + v.x - 1 / v.z), (h / 2) * (1 - v.y - 1 / v.z), w / v.z, h / v.z);
}

/** ms: 0 = encuadre guardado · T_TRAVEL = de frente al monitor. */
export function travel(cam: THREE.PerspectiveCamera, from: CamPose, screen: THREE.Object3D, ms: number, view: View, vw: number, vh: number) {
  const k = smooth((ms - T_PREPARE) / (T_TRAVEL - T_PREPARE));
  screen.updateWorldMatrix(true, false);
  screen.getWorldPosition(center);
  screen.getWorldQuaternion(q0);
  normal.set(0, 0, 1).applyQuaternion(q0);
  const fov = lerp(from.fov, 42, k);
  end.copy(center).addScaledVector(normal, fitDistance(SCREEN.w, SCREEN.h, 42, cam.aspect));
  // La curva pasa por delante del monitor y por encima de la mesa, lejos del pelo y las manos.
  ctrl.set(lerp(from.pos.x, center.x, 0.62) - 0.12, Math.max(1.32, lerp(from.pos.y, center.y, 0.5)), Math.max(lerp(from.pos.z, end.z, 0.5), end.z + 0.35));
  const a = (1 - k) * (1 - k);
  const b = 2 * (1 - k) * k;
  const c = k * k;
  cam.position.set(from.pos.x * a + ctrl.x * b + end.x * c, from.pos.y * a + ctrl.y * b + end.y * c, from.pos.z * a + ctrl.z * b + end.z * c);
  m.lookAt(end, center, up);
  qEnd.setFromRotationMatrix(m);
  cam.quaternion.copy(from.quat).slerp(qEnd, smooth(clamp((ms - T_PREPARE) / (T_TRAVEL - T_PREPARE - 60), 0, 1)));
  cam.fov = fov;
  cam.near = lerp(0.1, 0.03, k);
  const f = framed(cam.aspect, view);
  applyView(cam, { z: lerp(f.z, 1, k), x: f.x * (1 - k), y: f.y * (1 - k) }, vw, vh);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
}

/** Rectángulo en píxeles que ocupa el panel, a partir de sus cuatro esquinas reales. */
export function projectScreen(cam: THREE.PerspectiveCamera, screen: THREE.Object3D, vw: number, vh: number): Rect {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const sx of [-0.5, 0.5])
    for (const sy of [-0.5, 0.5]) {
      corner.set(SCREEN.w * sx, SCREEN.h * sy, 0).applyMatrix4(screen.matrixWorld).project(cam);
      const px = ((corner.x + 1) / 2) * vw;
      const py = ((1 - corner.y) / 2) * vh;
      x0 = Math.min(x0, px);
      x1 = Math.max(x1, px);
      y0 = Math.min(y0, py);
      y1 = Math.max(y1, py);
    }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
/** Opacidad y crecimiento de la capa HTML en el tramo final. */
export function layerAt(ms: number) {
  const t = clamp((ms - T_TRAVEL) / (T_TOTAL - T_TRAVEL), 0, 1);
  return { opacity: smooth(t / 0.45), grow: smooth(t) };
}
