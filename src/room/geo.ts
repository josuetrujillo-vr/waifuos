import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* Taller de geometría: todo el mobiliario y los personajes salen de aquí.
   Cada pieza lleva su color por vértice, así un mueble completo es una sola llamada de dibujo. */
export type V3 = [number, number, number];
export type Paint = string | ((p: THREE.Vector3, n: THREE.Vector3) => THREE.Color);
export type Weights = [bone: number, weight: number][];
export type Skin = number | ((p: THREE.Vector3) => Weights);

const c0 = new THREE.Color();
export const color = (hex: string) => new THREE.Color(hex);
export const mixColor = (a: string, b: string, t: number) => new THREE.Color(a).lerp(c0.set(b), THREE.MathUtils.clamp(t, 0, 1));

export interface Place { at?: V3; rot?: V3; scale?: V3 | number }
const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
export function placed(g: THREE.BufferGeometry, p: Place = {}): THREE.BufferGeometry {
  const s = p.scale ?? 1;
  m4.compose(
    new THREE.Vector3(...(p.at ?? [0, 0, 0])),
    q.setFromEuler(e.set(...(p.rot ?? [0, 0, 0]))),
    typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s),
  );
  return g.applyMatrix4(m4);
}

/** Pinta y, si hace falta, asigna huesos. Deja solo los atributos comunes para poder combinar. */
export function painted(g: THREE.BufferGeometry, paint: Paint, skin?: Skin): THREE.BufferGeometry {
  if (!g.index) g.setIndex([...Array(g.attributes.position!.count).keys()]);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const nor = g.attributes.normal as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const si = skin !== undefined ? new Uint16Array(pos.count * 4) : null;
  const sw = skin !== undefined ? new Float32Array(pos.count * 4) : null;
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const flat = typeof paint === 'string' ? new THREE.Color(paint) : null;
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(nor, i);
    (flat ?? (paint as (p: THREE.Vector3, n: THREE.Vector3) => THREE.Color)(p, n)).toArray(col, i * 3);
    if (si && sw) {
      const w: Weights = typeof skin === 'number' ? [[skin, 1]] : (skin as (p: THREE.Vector3) => Weights)(p);
      w.slice(0, 4).forEach(([b, v], k) => {
        si[i * 4 + k] = b;
        sw[i * 4 + k] = v;
      });
    }
  }
  const out = new THREE.BufferGeometry();
  out.setIndex(g.index);
  out.setAttribute('position', pos);
  out.setAttribute('normal', nor);
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (si && sw) {
    out.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    out.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  }
  return out;
}

export const rbox = (w: number, h: number, d: number, paint: Paint, p?: Place, r = 0.012, seg = 1, skin?: Skin) =>
  painted(placed(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.02, h / 2.02, d / 2.02)), p), paint, skin);
export const cyl = (rt: number, rb: number, h: number, paint: Paint, p?: Place, seg = 20, skin?: Skin) =>
  painted(placed(new THREE.CylinderGeometry(rt, rb, h, seg), p), paint, skin);
export const ball = (r: number, paint: Paint, p?: Place, seg = 14, skin?: Skin) =>
  painted(placed(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), p), paint, skin);
export const ring = (r: number, t: number, paint: Paint, p?: Place, arc = Math.PI * 2, skin?: Skin, seg = 22) =>
  painted(placed(new THREE.TorusGeometry(r, t, 8, seg, arc), p), paint, skin);
export const plane = (w: number, h: number, paint: Paint, p?: Place, sx = 1, sy = 1) =>
  painted(placed(new THREE.PlaneGeometry(w, h, sx, sy), p), paint);

/** Cuerpo suave a lo largo de una línea, con sección elíptica variable. Sirve para mangas, pelo, cables y gato. */
export function loft(centers: V3[], rx: number[], rz: number[], ref: V3, paint: Paint | ((t: number, a: number) => THREE.Color), skin?: Skin, seg = 12, smoothSteps = 1): THREE.BufferGeometry {
  let c = centers.map((v) => new THREE.Vector3(...v));
  let a = rx;
  let b = rz;
  if (smoothSteps > 1) {
    const curve = new THREE.CatmullRomCurve3(c, false, 'centripetal');
    const n = (c.length - 1) * smoothSteps;
    const at = (arr: number[], t: number) => {
      const x = t * (arr.length - 1);
      const i = Math.min(Math.floor(x), arr.length - 2);
      const k = x - i;
      return arr[i]! * (1 - k) + arr[i + 1]! * k;
    };
    const cc: THREE.Vector3[] = [];
    const aa: number[] = [];
    const bb: number[] = [];
    for (let i = 0; i <= n; i++) {
      cc.push(curve.getPoint(i / n));
      aa.push(at(rx, i / n));
      bb.push(at(rz, i / n));
    }
    c = cc;
    a = aa;
    b = bb;
  }
  const n = c.length;
  const pos: number[] = [];
  const idx: number[] = [];
  const ts: [number, number][] = [];
  const up = new THREE.Vector3(...ref);
  const T = new THREE.Vector3();
  const S = new THREE.Vector3();
  const N = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    T.subVectors(c[Math.min(i + 1, n - 1)]!, c[Math.max(i - 1, 0)]!).normalize();
    S.crossVectors(T, up);
    if (S.lengthSq() < 1e-6) S.set(1, 0, 0);
    S.normalize();
    N.crossVectors(S, T).normalize();
    for (let j = 0; j < seg; j++) {
      const an = (j / seg) * Math.PI * 2;
      const x = Math.cos(an) * a[i]!;
      const y = Math.sin(an) * b[i]!;
      pos.push(c[i]!.x + S.x * x + N.x * y, c[i]!.y + S.y * x + N.y * y, c[i]!.z + S.z * x + N.z * y);
      ts.push([i / (n - 1), an]);
    }
  }
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < seg; j++) {
      const k = (j + 1) % seg;
      idx.push(i * seg + j, i * seg + k, (i + 1) * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j);
    }
  for (const [end, flip] of [[0, false], [n - 1, true]] as const) {
    const m = pos.length / 3;
    pos.push(c[end]!.x, c[end]!.y, c[end]!.z);
    ts.push([end ? 1 : 0, 0]);
    for (let j = 0; j < seg; j++) {
      const k = (j + 1) % seg;
      if (flip) idx.push(m, end * seg + j, end * seg + k);
      else idx.push(m, end * seg + k, end * seg + j);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // La cara exterior siempre mira hacia fuera, sea cual sea la orientación de la curva.
  const nn = g.attributes.normal as THREE.BufferAttribute;
  const probe = new THREE.Vector3(pos[0]! - c[0]!.x, pos[1]! - c[0]!.y, pos[2]! - c[0]!.z);
  if (probe.lengthSq() < 1e-10) probe.set(pos[seg * 3]! - c[1]!.x, pos[seg * 3 + 1]! - c[1]!.y, pos[seg * 3 + 2]! - c[1]!.z);
  const mid = Math.floor(n / 2) * seg;
  probe.set(pos[mid * 3]! - c[Math.floor(n / 2)]!.x, pos[mid * 3 + 1]! - c[Math.floor(n / 2)]!.y, pos[mid * 3 + 2]! - c[Math.floor(n / 2)]!.z);
  if (probe.dot(new THREE.Vector3().fromBufferAttribute(nn, mid)) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2]!, idx[i + 1]!];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  if (typeof paint === 'function' && paint.length === 2 && (paint as { byT?: boolean }).byT) {
    const col = new Float32Array(ts.length * 3);
    ts.forEach(([t, an], i) => (paint as (t: number, a: number) => THREE.Color)(t, an).toArray(col, i * 3));
    const out = painted(g, '#ffffff', skin);
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return out;
  }
  return painted(g, paint as Paint, skin);
}
/** Marca un pintor que trabaja con (t, ángulo) de la curva en lugar de posición. */
export const byT = (fn: (t: number, a: number) => THREE.Color) => Object.assign(fn, { byT: true as const });

export const merge = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const g = mergeGeometries(parts, false);
  if (!g) throw new Error('No se pudo combinar la geometría');
  parts.forEach((p) => p.dispose());
  return g;
};

export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
