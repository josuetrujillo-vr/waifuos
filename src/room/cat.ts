import * as THREE from 'three';
import { smooth } from '../lib/geometry';
import { ball, byT, cyl, loft, merge, mixColor, painted, placed, rbox, type V3 } from './geo';
import { outline, toon } from './materials';

const ORANGE = '#eba062';
const DARK = '#b9653a';
const WHITE = '#fff1df';
const at: V3 = [-1.32, 0.452, -1.28];

/** Gato atigrado, enroscado. Respira, mueve la cola y se estira cuando lo acaricias. */
export function createCat() {
  const stripes = (freq: number) => byT((t, a) => {
    const back = Math.sin(a) > -0.35;
    const s = Math.sin(t * freq) > 0.45 && back;
    return mixColor(back ? ORANGE : WHITE, DARK, s ? 0.85 : 0);
  });
  // Lomo en espiral, con la panza hacia dentro.
  const arc = (r: number, y: number, a: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r * 0.86];
  const spine = [0.35, 0.95, 1.6, 2.3, 3.0, 3.7, 4.3].map((a, i) => arc(0.102, [0.045, 0.062, 0.07, 0.072, 0.07, 0.06, 0.045][i]!, a));
  const bodyGeo = merge([
    loft(spine, [0.03, 0.066, 0.076, 0.08, 0.082, 0.07, 0.034], [0.03, 0.062, 0.07, 0.074, 0.074, 0.062, 0.03], [0, 1, 0], stripes(34), undefined, 18, 4),
    ball(0.075, ORANGE, { at: [0, 0.042, 0.01], scale: [1, 0.62, 1] }, 14),
    ball(0.024, WHITE, { at: [0.105, 0.02, 0.095], scale: [1.5, 0.75, 0.9], rot: [0, 0.6, 0] }, 12),
  ]);
  const tail = loft([[-0.03, 0.03, -0.09], [0.05, 0.03, -0.15], [0.14, 0.03, -0.1], [0.185, 0.028, 0.0], [0.17, 0.028, 0.09], [0.11, 0.03, 0.145]], [0.024, 0.023, 0.022, 0.021, 0.02, 0.012], [0.024, 0.023, 0.022, 0.021, 0.02, 0.012], [0, 1, 0], stripes(44), undefined, 10, 5);
  const face = new THREE.Vector3();
  const headGeo = merge([
    painted(placed(new THREE.SphereGeometry(0.066, 24, 18), { scale: [1.12, 0.9, 0.98] }), (p, n) => {
      face.copy(n);
      const muzzle = n.z > 0.55 && n.y < 0.05;
      const m = Math.abs(p.x) < 0.045 && n.y > 0.45 && Math.abs(Math.sin(p.x * 150)) > 0.72;
      return mixColor(muzzle ? WHITE : ORANGE, DARK, m ? 0.85 : 0);
    }),
    ...[-1, 1].flatMap((s) => [
      cyl(0.001, 0.027, 0.046, ORANGE, { at: [s * 0.043, 0.061, -0.004], rot: [0.05, 0, -s * 0.32], scale: [1, 1, 0.6] }, 10),
      cyl(0.001, 0.016, 0.03, '#ff9fae', { at: [s * 0.043, 0.057, 0.007], rot: [0.1, 0, -s * 0.32], scale: [1, 1, 0.5] }, 8),
      loft([[s * 0.037, 0.008, 0.059], [s * 0.026, 0.0015, 0.0645], [s * 0.014, 0.0075, 0.0665]], [0.0021, 0.0026, 0.0021], [0.0021, 0.0026, 0.0021], [0, 0, 1], '#5a2f2a', undefined, 6, 4),
      ...[0, 1].map((k) => rbox(0.042, 0.0014, 0.0014, WHITE, { at: [s * 0.062, -0.012 - k * 0.009, 0.05], rot: [0, s * 0.5, -s * (0.05 + k * 0.14)] }, 0.0005, 1)),
    ]),
    ball(0.0052, '#ff7f95', { at: [0, -0.0065, 0.0675], scale: [1.3, 0.8, 0.8] }, 8),
  ]);
  const mat = toon();
  const line = outline('#4a2430', 0.0026);
  const group = new THREE.Group();
  group.position.set(...at);
  group.rotation.y = -0.45;
  group.scale.setScalar(1.12);
  const pair = (g: THREE.BufferGeometry) => {
    const n = new THREE.Group();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    n.add(m, new THREE.Mesh(g, line));
    group.add(n);
    return n;
  };
  const body = pair(bodyGeo);
  const tailN = pair(tail);
  const head = pair(headGeo);
  let petAt = -10;
  return {
    group,
    outline: line,
    pet(t: number) {
      petAt = t;
    },
    update(t: number) {
      const b = Math.sin(t * 1.25);
      const s = t - petAt;
      const k = s < 2.2 ? smooth(s / 0.5) * (1 - smooth((s - 1.5) / 0.7)) : 0;
      body.scale.set(1 + k * 0.1, 1 + b * 0.022 + k * 0.12, 1 - k * 0.05);
      head.position.set(0.112 + k * 0.03, 0.052 + b * 0.0015 + k * 0.075, 0.075 + k * 0.02);
      head.rotation.set(0.18 - k * 0.4, 0.55 - k * 0.3, -0.2 + k * 0.24 + (k ? Math.sin(t * 7) * 0.03 * k : 0));
      tailN.rotation.set(0, Math.sin(t * 0.6) * 0.03 + k * Math.sin(t * 6) * 0.14, 0);
      tailN.position.y = k * 0.02;
    },
    dispose() {
      for (const g of [bodyGeo, tail, headGeo]) g.dispose();
      mat.dispose();
      line.dispose();
    },
  };
}
