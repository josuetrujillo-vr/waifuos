import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { withBase } from '../lib/paths';
import { lerp, smooth } from '../lib/geometry';
import { FACES, morphs, type Expression } from './face';
import { ball, cyl, merge, placed, rbox, ring, seeded, type V3 } from './geo';
import { DESK, KEYBOARD, SEAT } from './layout';
import { outline, softRamp, toon } from './materials';

export type Clip = 'idle' | 'typing' | 'notice' | 'wave' | 'point' | 'rest' | 'clear';

/** Mallas y huesos de `nami.glb` (ver tools/nami). En reposo: brazos en cruz y mirando a -Z. */
export interface NamiModel {
  parts: { name: string; geo: THREE.BufferGeometry; map: THREE.Texture; targets: string[]; outline: number }[];
  bones: { name: string; parent: number; at: V3 }[];
  inverses: THREE.Matrix4[];
}

export async function loadNami(): Promise<NamiModel> {
  const { scene } = await new GLTFLoader().loadAsync(withBase('assets/nami/nami.glb'));
  const parts: NamiModel['parts'] = [];
  let skeleton: THREE.Skeleton | undefined;
  scene.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh) return;
    skeleton = m.skeleton;
    const mat = m.material as THREE.MeshStandardMaterial;
    mat.map!.anisotropy = 4;
    parts.push({ name: m.name, geo: m.geometry, map: mat.map!, targets: Object.keys(m.morphTargetDictionary ?? {}), outline: (m.userData.outline as number | undefined) ?? Infinity });
    mat.dispose();
  });
  if (!skeleton) throw new Error('nami.glb no contiene un personaje');
  const { bones, boneInverses } = skeleton;
  return {
    parts,
    bones: bones.map((b) => ({ name: b.name, parent: bones.indexOf(b.parent as THREE.Bone), at: b.position.toArray() })),
    inverses: boneInverses.map((x) => x.clone()),
  };
}

const CREAM = '#fbf0dc';
const CORAL = '#ff86a2';
const AMB = '#ffd18c';
/** Audífonos y broche, en coordenadas del hueso de la cabeza. */
function gear(): THREE.BufferGeometry {
  const g: THREE.BufferGeometry[] = [];
  g.push(ring(0.127, 0.0095, CREAM, { at: [0, 0.128, 0.022], scale: [1, 1.09, 1] }, Math.PI, undefined, 30));
  g.push(ring(0.1255, 0.0065, '#d9c7ad', { at: [0, 0.126, 0.031], scale: [1, 1.09, 1] }, Math.PI, undefined, 30));
  for (const s of [-1, 1]) {
    g.push(cyl(0.041, 0.044, 0.026, CREAM, { at: [s * 0.131, 0.085, 0.02], rot: [0, 0, (-s * Math.PI) / 2] }, 26));
    g.push(cyl(0.04, 0.036, 0.022, '#5d5f94', { at: [s * 0.111, 0.085, 0.02], rot: [0, 0, (-s * Math.PI) / 2] }, 24));
    g.push(cyl(0.026, 0.026, 0.006, '#e8d9c0', { at: [s * 0.146, 0.085, 0.02], rot: [0, 0, Math.PI / 2] }, 22));
    g.push(rbox(0.012, 0.05, 0.02, '#d9c7ad', { at: [s * 0.129, 0.128, 0.022] }, 0.005));
  }
  // Gomas de las coletas.
  for (const s of [-1, 1]) {
    const rot: V3 = [0, (s * Math.PI) / 2, s * 0.42];
    g.push(ring(0.0215, 0.0115, CORAL, { at: [s * 0.117, 0.184, 0.043], rot }, Math.PI * 2, undefined, 14));
    g.push(ring(0.0235, 0.0055, CREAM, { at: [s * 0.129, 0.189, 0.045], rot }, Math.PI * 2, undefined, 14));
  }
  const at = { at: [-0.056, 0.182, -0.121] as V3, rot: [0.5, 0.5, -0.1] as V3, scale: 1.25 };
  for (const p of [
    rbox(0.026, 0.019, 0.006, AMB, {}, 0.005, 2),
    cyl(0.0004, 0.0066, 0.012, AMB, { at: [-0.0085, 0.0125, 0], rot: [0, 0, 0.2] }, 6),
    cyl(0.0004, 0.0066, 0.012, AMB, { at: [0.0085, 0.0125, 0], rot: [0, 0, -0.2] }, 6),
    ball(0.0026, CORAL, { at: [0, -0.001, -0.0035] }, 8),
  ]) g.push(placed(p, at));
  return merge(g);
}

/* Poses --------------------------------------------------------------------- */
interface Pose {
  /** Muñecas en coordenadas de la silla y dirección de la palma. */
  l: V3;
  r: V3;
  palmL: number;
  palmR: number;
  curl: number;
  lean: number;
  twist: number;
  /** Giro y altura de la cabeza respecto al torso. */
  yaw: number;
  pitch: number;
  roll: number;
  face: Expression;
}
const inv = new THREE.Matrix4().makeRotationY(SEAT.yaw).setPosition(SEAT.x, 0, SEAT.z).invert();
const local = (p: V3): V3 => {
  const v = new THREE.Vector3(...p).applyMatrix4(inv);
  return [v.x, v.y, v.z];
};
const key = (x: number, z: number): V3 => {
  const [kx, ky, kz] = KEYBOARD.at;
  const c = Math.cos(KEYBOARD.yaw);
  const s = Math.sin(KEYBOARD.yaw);
  return local([kx + x * c + z * s, ky + 0.066, kz - x * s + z * c]);
};
const KL = key(-0.085, 0.095);
const KR = key(0.095, 0.095);
const LAP_L: V3 = [-0.1, 0.64, -0.2];
const LAP_R: V3 = [0.1, 0.64, -0.2];
const POSES: Record<Clip, Pose> = {
  typing: { l: KL, r: KR, palmL: 0, palmR: 0, curl: 0.35, lean: 0.1, twist: 0, yaw: 0.6, pitch: 0.03, roll: 0, face: FACES.focus },
  idle: { l: KL, r: KR, palmL: 0, palmR: 0, curl: 0.42, lean: 0.05, twist: 0, yaw: 0.68, pitch: -0.02, roll: 0.03, face: FACES.calm },
  notice: { l: KL, r: LAP_R, palmL: 0, palmR: 0, curl: 0.4, lean: 0, twist: 0.32, yaw: 0.86, pitch: -0.04, roll: -0.1, face: FACES.happy },
  wave: { l: [-0.17, 1.13, -0.33], r: LAP_R, palmL: 1, palmR: 0, curl: 0.02, lean: -0.02, twist: 0.34, yaw: 0.86, pitch: -0.05, roll: -0.12, face: FACES.joy },
  point: { l: KL, r: [0.03, 0.97, -0.42], palmL: 0, palmR: 0.16, curl: 0.12, lean: 0.03, twist: 0.2, yaw: 0.82, pitch: -0.02, roll: -0.08, face: FACES.happy },
  rest: { l: key(-0.1, 0.13), r: key(0.06, 0.12), palmL: 0, palmR: 0, curl: 0.5, lean: 0.24, twist: 0, yaw: 0.22, pitch: 0.26, roll: 0.14, face: FACES.sleepy },
  clear: { l: LAP_L, r: LAP_R, palmL: 0, palmR: 0, curl: 0.45, lean: -0.05, twist: 0.12, yaw: 0.5, pitch: -0.02, roll: -0.05, face: FACES.happy },
};
const mixV = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
function mixPose(a: Pose, b: Pose, k: number): Pose {
  const n = (f: keyof Pose) => lerp(a[f] as number, b[f] as number, k);
  const face = {} as Expression;
  for (const f of Object.keys(a.face) as (keyof Expression)[]) face[f] = lerp(a.face[f], b.face[f], k);
  return { l: mixV(a.l, b.l, k), r: mixV(a.r, b.r, k), palmL: n('palmL'), palmR: n('palmR'), curl: n('curl'), lean: n('lean'), twist: n('twist'), yaw: n('yaw'), pitch: n('pitch'), roll: n('roll'), face };
}

export interface Nami {
  group: THREE.Group;
  outline: ReturnType<typeof outline>;
  play: (c: Clip) => void;
  readonly clip: Clip;
  /** t en segundos; puede llamarse con tiempo fijo para capturas. */
  update: (t: number, dt: number) => void;
  setFace: (e: Expression | null) => void;
  blinkNow: number | null;
  dispose: () => void;
}

const HIP_Y = 0.575;
const SIDES = ['L', 'R'] as const;
const FINGERS = ['index', 'middle', 'ring', 'little'] as const;
/** Las coletas chocan con brazos, torso y silla: [hueso inicial, hueso final, radio del cuerpo más el de la coleta]. */
const TAIL_R = 0.05;
const SOLID = [
  ['armL', 'foreL', 0.062 + TAIL_R], ['foreL', 'handL', 0.05 + TAIL_R],
  ['armR', 'foreR', 0.062 + TAIL_R], ['foreR', 'handR', 0.05 + TAIL_R],
  ['spine', 'neck', 0.125 + TAIL_R],
] as const;
const CHAIR_X = 0.255 + TAIL_R;
const CHAIR_Y = 1.1;
/** Hacia fuera del escritorio, en coordenadas de la silla. */
const OFF_DESK = { x: -Math.sin(SEAT.yaw), z: Math.cos(SEAT.yaw), at: DESK.z + DESK.d / 2 + TAIL_R - SEAT.z };
const STEP = 1 / 60;
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);

export function createNami(model: NamiModel): Nami {
  const bones = model.bones.map(({ name, at }) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(...at);
    return b;
  });
  model.bones.forEach(({ parent }, i) => parent >= 0 && bones[parent]!.add(bones[i]!));
  const by = Object.fromEntries(bones.map((b) => [b.name, b]));
  const bone = (n: string) => by[n]!;
  const UPPER = bone('foreL').position.length();
  const FORE = bone('handL').position.length();

  const group = new THREE.Group();
  group.position.set(SEAT.x, 0, SEAT.z);
  group.rotation.y = SEAT.yaw;
  bone('hips').position.set(0, HIP_Y, 0.025);
  group.add(bone('hips'));
  const skeleton = new THREE.Skeleton(bones, model.inverses);

  const line = outline('#241a40', 0.0016);
  const mats: THREE.Material[] = [line];
  const geos: THREE.BufferGeometry[] = [];
  const expressive: { mesh: THREE.SkinnedMesh; names: string[] }[] = [];
  for (const p of model.parts) {
    const fine = p.name === 'rasgos';
    const head = fine || p.name === 'cara';
    const mat = new THREE.MeshToonMaterial({
      map: p.map,
      vertexColors: true,
      gradientMap: softRamp,
      emissive: '#ffffff',
      emissiveMap: p.map,
      emissiveIntensity: head ? 0.27 : 0.2,
      transparent: fine,
      depthWrite: !fine,
      side: head ? THREE.FrontSide : THREE.DoubleSide,
    });
    const mesh = new THREE.SkinnedMesh(p.geo, mat);
    mesh.bind(skeleton, new THREE.Matrix4());
    mesh.castShadow = !fine;
    mesh.receiveShadow = p.name === 'cuerpo';
    mesh.frustumCulled = false;
    group.add(mesh);
    mats.push(mat);
    geos.push(p.geo);
    if (p.targets.length) expressive.push({ mesh, names: p.targets });
    if (fine) continue;
    // El contorno comparte los datos de la malla; omite boca, ojos y mechones interiores.
    let g = p.geo;
    if (Number.isFinite(p.outline)) {
      g = p.geo.clone();
      g.setDrawRange(0, p.outline);
      geos.push(g);
    }
    const shell = new THREE.SkinnedMesh(g, line);
    shell.bind(skeleton, new THREE.Matrix4());
    shell.frustumCulled = false;
    group.add(shell);
    if (p.targets.length) expressive.push({ mesh: shell, names: p.targets });
  }

  const gearGeo = gear();
  const gearMat = toon(true);
  const ledMat = new THREE.MeshBasicMaterial({ color: CORAL });
  const ledGeo = merge([-1, 1].map((s) => ball(0.0062, CORAL, { at: [s * 0.149, 0.085, 0.02], scale: [0.4, 1, 1] }, 10)));
  const gearMesh = new THREE.Mesh(gearGeo, gearMat);
  gearMesh.castShadow = true;
  bone('head').add(gearMesh, new THREE.Mesh(gearGeo, line), new THREE.Mesh(ledGeo, ledMat));
  mats.push(gearMat, ledMat);
  geos.push(gearGeo, ledGeo);

  let clip: Clip = 'typing';
  let from: Pose = POSES.typing;
  let now: Pose = POSES.typing;
  let k = 1;
  let forced: Expression | null = null;
  let nextBlink = 2;
  let blinkAt = -1;
  const rnd = seeded(77);
  const lag = { yaw: 0, vel: 0, pitch: 0, pvel: 0 };
  let started = false;
  let pointing = 0;

  const gInv = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const basis = new THREE.Matrix4();
  const qp = new THREE.Quaternion();
  const bx = new THREE.Vector3();
  const byv = new THREE.Vector3();
  const bz = new THREE.Vector3();
  const V = () => new THREE.Vector3();

  /** Giro de un hueso respecto a la silla. */
  const worldQ = (b: THREE.Object3D) => new THREE.Quaternion().setFromRotationMatrix(tmp.multiplyMatrices(gInv, b.matrixWorld));
  /** Fija el giro de un hueso en coordenadas de la silla. */
  const orient = (b: THREE.Bone, q: THREE.Quaternion) => {
    b.parent!.updateWorldMatrix(true, false);
    qp.copy(worldQ(b.parent!)).invert();
    b.quaternion.copy(qp.multiply(q));
    b.updateMatrixWorld(true);
  };
  /** Giro que lleva el brazo en cruz hacia `dir` con el dorso hacia `up`. */
  const facing = (s: number, dir: THREE.Vector3, up: THREE.Vector3) => {
    bx.copy(dir).multiplyScalar(s).normalize();
    byv.copy(up).addScaledVector(bx, -up.dot(bx)).normalize();
    bz.crossVectors(bx, byv);
    return new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(bx, byv, bz));
  };

  const arm = (side: 'L' | 'R', wrist: V3, palm: number, curl: number, t: number, typing: number) => {
    const s = side === 'L' ? -1 : 1;
    const rest = X.clone().multiplyScalar(s);
    const up = bone(`arm${side}`);
    up.parent!.updateWorldMatrix(true, false);
    const S = V().copy(up.position).applyMatrix4(tmp.multiplyMatrices(gInv, up.parent!.matrixWorld));
    const W = V().set(...wrist);
    const d = V().subVectors(W, S);
    const dist = Math.min(d.length(), UPPER + FORE - 0.004);
    d.normalize();
    W.copy(S).addScaledVector(d, dist);
    const a = (UPPER * UPPER - FORE * FORE + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(0, UPPER * UPPER - a * a));
    // El codo cae hacia abajo y un poco afuera.
    const pole = V().set(s * 0.55, -1, 0.35);
    pole.addScaledVector(d, -pole.dot(d)).normalize();
    const E = V().copy(S).addScaledVector(d, a).addScaledVector(pole, h);
    const ua = V().subVectors(E, S).normalize();
    const fa = V().subVectors(W, E).normalize();
    const qu = new THREE.Quaternion().setFromUnitVectors(rest, ua);
    orient(up, qu);
    // Palma abajo al teclear (el dorso mira arriba) o al frente al saludar.
    const hd = V().set(-s * 0.1, -0.16, -1).lerp(V().set(-0.12, 1, -0.02), palm).normalize();
    const back = V().set(0, 1, 0).lerp(V().set(0.95, 0, 0.3), palm);
    const qh = facing(s, hd, back);
    // El antebrazo hereda el giro del brazo y reparte la mitad de la torsión de la muñeca.
    const qf = new THREE.Quaternion().setFromUnitVectors(ua, fa).multiply(qu);
    orient(bone(`fore${side}`), qf.slerp(facing(s, fa, back), 0.6));
    orient(bone(`hand${side}`), qh);
    const open = palm > 0.5;
    FINGERS.forEach((f, i) => {
      const tap = typing * Math.pow(Math.max(0, Math.sin(t * (10.5 + i * 1.7) + i * 2.1 + s * 1.3)), 4);
      const fold = pointing && side === 'R' ? pointing * (i === 0 ? -curl : 1.35) : 0;
      const c = (curl + fold) * (open ? 0.4 : 1);
      bone(`${f}${side}1`).rotation.set(0, (i - 1.3) * s * (open ? 0.12 : 0.05) * (1 - pointing), -s * (c * 0.75 + tap * 0.32));
      bone(`${f}${side}2`).rotation.set(0, 0, -s * c * 1.05);
      bone(`${f}${side}3`).rotation.set(0, 0, -s * c * 0.65);
    });
    const grip = pointing && side === 'R' ? pointing : 0;
    bone(`thumb${side}1`).rotation.set(0, -s * (open ? 0.42 : 0.12 + grip * 0.5), -s * (open ? 0.12 : 0.22));
    bone(`thumb${side}2`).rotation.set(0, -s * (0.1 + grip * 0.6), 0);
    bone(`thumb${side}3`).rotation.set(0, -s * (0.1 + grip * 0.5), 0);
  };

  /* Coletas: cadenas de puntos con inercia que buscan colgar a plomo y conservan su largo. */
  const tails = SIDES.map((side) => {
    const chain = bones.filter((b) => b.name.startsWith(`tail${side}`));
    const rest = chain.slice(1).map((b) => b.position.clone());
    rest.push(rest[rest.length - 1]!.clone());
    return { s: side === 'L' ? -1 : 1, chain, rest, len: rest.map((r) => r.length()), at: [chain[0]!, ...rest].map(V), old: [chain[0]!, ...rest].map(V) };
  });
  const seg = SOLID.map(([a, b, r]) => ({ a: bone(a), b: bone(b), r, p: V(), d: V() }));
  const goal = V();
  const gap = V();
  const headQ = new THREE.Quaternion();
  const upright = new THREE.Quaternion();
  const turns = (i: number) => new THREE.Quaternion().slerpQuaternions(headQ, upright, Math.min(1, 0.35 + i * 0.3));
  /** Aparta un punto sin darle velocidad: el choque no rebota. */
  const push = (p: THREE.Vector3, old: THREE.Vector3, by: THREE.Vector3) => {
    p.add(by);
    old.add(by);
  };
  let owed = 0;
  let hung = false;
  const swing = (t: number, dt: number, yaw: number) => {
    headQ.copy(worldQ(bone('head')));
    upright.setFromAxisAngle(Y, yaw * 0.25);
    const inGroup = (b: THREE.Object3D, v: THREE.Vector3) => v.setFromMatrixPosition(tmp.multiplyMatrices(gInv, b.matrixWorld));
    for (const c of seg) {
      inGroup(c.a, c.p);
      inGroup(c.b, c.d).sub(c.p);
    }
    let steps: number;
    if (hung) {
      owed = Math.min(owed + dt, STEP * 5);
      steps = Math.floor(owed / STEP + 1e-6);
      owed -= steps * STEP;
    } else steps = 150;
    for (const [n, c] of tails.entries()) {
      inGroup(c.chain[0]!, c.at[0]!);
      const q = c.rest.map((_, i) => turns(i));
      if (!hung) c.rest.forEach((r, i) => c.old[i + 1]!.copy(c.at[i + 1]!.copy(r).applyQuaternion(q[i]!).add(c.at[i]!)));
      for (let k = 0; k < steps; k++)
        for (let i = 1; i < c.at.length; i++) {
          const p = c.at[i]!;
          const o = c.old[i]!;
          const up = c.at[i - 1]!;
          goal.copy(c.rest[i - 1]!).applyQuaternion(q[i - 1]!).add(up);
          // Aire de la habitación: una onda lenta que baja por la coleta.
          goal.x += Math.sin(t * 0.9 - i * 0.55 + n * 1.7) * 0.0016 * i;
          goal.z += Math.sin(t * 0.7 - i * 0.5 + n) * 0.0014 * i;
          gap.subVectors(p, o).multiplyScalar(0.88);
          o.copy(p);
          p.add(gap).addScaledVector(gap.subVectors(goal, p), i === 1 ? 0.35 : 0.1 / (1 + i * 0.16));
          // Cada tramo se desvía hasta cierto ángulo: balancea sin enroscarse.
          const far0 = gap.subVectors(p, goal).length();
          const most = c.len[i - 1]! * (0.22 + i * 0.03);
          if (far0 > most) push(p, o, gap.multiplyScalar(most / far0 - 1));
          for (const { p: a, d, r } of seg) {
            gap.subVectors(p, a);
            const m = THREE.MathUtils.clamp(gap.dot(d) / d.lengthSq(), 0, 1);
            gap.addScaledVector(d, -m);
            const far = gap.length();
            if (far < r && i > 1) push(p, o, gap.multiplyScalar(r / Math.max(far, 1e-4) - 1));
          }
          // El asiento aparta la coleta poco a poco desde más arriba para que no se quiebre.
          const wall = CHAIR_X * smooth(THREE.MathUtils.clamp((CHAIR_Y - p.y) / 0.6, 0, 1));
          if (p.x * c.s < wall) push(p, o, gap.set(c.s * wall - p.x, 0, 0));
          const edge = OFF_DESK.at - (p.x * OFF_DESK.x + p.z * OFF_DESK.z);
          if (edge > 0) push(p, o, gap.set(OFF_DESK.x, 0, OFF_DESK.z).multiplyScalar(edge * smooth(THREE.MathUtils.clamp((1.12 - p.y) / 0.34, 0, 1))));
          gap.subVectors(p, up).setLength(c.len[i - 1]!);
          p.addVectors(up, gap);
        }
      c.chain.forEach((b, i) => {
        const dir = goal.copy(c.rest[i]!).applyQuaternion(q[i]!).normalize();
        const real = gap.subVectors(c.at[i + 1]!, c.at[i]!).normalize();
        orient(b, new THREE.Quaternion().setFromUnitVectors(dir, real).multiply(q[i]!));
      });
    }
    hung = true;
  };

  /** Sentada: muslos al frente, pantorrillas a plomo y pies planos en el suelo. La falda ya está modelada así. */
  const legs = () => {
    orient(bone('skirt'), new THREE.Quaternion());
    const down = Y.clone().negate();
    for (const side of SIDES) {
      const s = side === 'L' ? -1 : 1;
      const turn = new THREE.Quaternion().setFromAxisAngle(Y, -s * 0.12);
      orient(bone(`thigh${side}`), turn.clone().multiply(new THREE.Quaternion().setFromUnitVectors(down, V().set(s * 0.05, 0.005, -1).normalize())));
      orient(bone(`shin${side}`), turn.clone().multiply(new THREE.Quaternion().setFromUnitVectors(down, V().set(0, -1, 0.07).normalize())));
      orient(bone(`foot${side}`), turn);
    }
  };

  const api: Nami = {
    group,
    outline: line,
    blinkNow: null,
    get clip() {
      return clip;
    },
    play(c) {
      if (c === clip) return;
      from = now;
      clip = c;
      k = 0;
    },
    setFace(e) {
      forced = e;
    },
    update(t, dt) {
      group.updateMatrixWorld(true);
      gInv.copy(group.matrixWorld).invert();
      k = Math.min(1, k + dt / 0.26);
      now = mixPose(from, POSES[clip], smooth(k));
      // Ráfagas de tecleo con pausas para leer.
      const burst = clip === 'typing' ? Math.min(1, Math.max(0, Math.sin(t * 0.9) * 2 + Math.sin(t * 0.37 + 1) * 1.4 + 0.7)) * smooth(k) : 0;
      pointing = clip === 'point' ? smooth(k) : 0;
      const breath = Math.sin(t * 1.55);
      const sway = Math.sin(t * 0.43);
      const p = now;
      const look = clip === 'typing' || clip === 'idle' ? Math.sin(t * 0.31) * 0.05 : 0;
      bone('hips').rotation.set(-p.lean * 0.3, 0, 0);
      bone('spine').rotation.set(-p.lean * 0.4, p.twist * 0.35, sway * 0.008);
      bone('chest').rotation.set(-p.lean * 0.3 + breath * 0.006, p.twist * 0.35, 0);
      bone('upper').rotation.set(breath * 0.006, p.twist * 0.3, 0);
      bone('upper').scale.set(1, 1, 1 + breath * 0.006);
      for (const side of SIDES) bone(`clav${side}`).rotation.z = (side === 'L' ? 1 : -1) * (0.05 - breath * 0.008);
      const yaw = p.yaw - p.twist * 0.4 + look;
      const pitch = p.pitch + breath * 0.006 + burst * 0.012 * Math.sin(t * 5.2);
      bone('neck').rotation.set(-pitch * 0.35 + p.lean * 0.4, yaw * 0.35, p.roll * 0.3);
      bone('head').rotation.set(-pitch * 0.65 + p.lean * 0.45, yaw * 0.65, p.roll * 0.7 + sway * 0.01);
      legs();
      // El pelo persigue a la cabeza con un muelle.
      if (!started) {
        lag.yaw = yaw;
        lag.pitch = pitch;
        started = true;
      }
      const step = Math.min(dt, 0.033);
      lag.vel += ((yaw - lag.yaw) * 90 - lag.vel * 11) * step;
      lag.yaw += lag.vel * step;
      lag.pvel += ((pitch - lag.pitch) * 90 - lag.pvel * 11) * step;
      lag.pitch += lag.pvel * step;
      const dy = THREE.MathUtils.clamp(lag.yaw - yaw, -0.3, 0.3);
      const dp = THREE.MathUtils.clamp(lag.pitch - pitch, -0.2, 0.2);
      group.updateMatrixWorld(true);
      for (const side of SIDES) {
        const s = side === 'L' ? 1 : 2;
        bone(`side${side}`).rotation.set(-dp * 0.7 + Math.sin(t * 1.1 + s) * 0.01, dy * 0.3, dy * 0.4 + Math.sin(t * 0.9 + s * 2) * 0.01);
        bone(`side${side}2`).rotation.set(-dp * 0.7 + Math.sin(t * 1.1 + s - 0.7) * 0.014, 0, dy * 0.5 - p.roll * 0.5 + Math.sin(t * 0.9 + s * 2 - 0.7) * 0.014);
      }
      bone('bang').rotation.set(-dp * 0.22, dy * 0.12, dy * 0.12);

      const hop = (o: number) => burst * 0.004 * Math.sin(t * 8.3 + o);
      const slide = burst * 0.012;
      const waving = clip === 'wave' ? Math.sin(t * 9) * 0.035 * smooth(k) : 0;
      arm('L', [p.l[0] + Math.sin(t * 2.1) * slide + waving, p.l[1] + hop(0), p.l[2] + Math.cos(t * 1.7) * slide * 0.5], p.palmL, p.curl, t, burst);
      arm('R', [p.r[0] + Math.sin(t * 1.8 + 2) * slide, p.r[1] + hop(2), p.r[2] + Math.cos(t * 2.3) * slide * 0.5], p.palmR, p.curl, t + 3, burst);
      swing(t, dt, yaw);

      if (t > nextBlink) {
        blinkAt = t;
        nextBlink = t + 1.8 + rnd() * 4.2;
      }
      const since = t - blinkAt;
      const blink = api.blinkNow ?? (since >= 0 && since < 0.16 ? Math.sin((since / 0.16) * Math.PI) : 0);
      const e = { ...(forced ?? p.face) };
      e.open *= 1 - blink;
      if (!forced && (clip === 'typing' || clip === 'idle')) e.gx += Math.sin(t * 0.7) > 0.6 ? 0.3 : 0;
      const m = morphs(e);
      for (const { mesh, names } of expressive) names.forEach((n, i) => (mesh.morphTargetInfluences![i] = m[n] ?? 0));
      for (const side of SIDES) bone(`eye${side}`).rotation.set(-e.gy * 0.16, e.gx * 0.2, 0);
      group.updateMatrixWorld(true);
    },
    dispose() {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const p of model.parts) p.map.dispose();
      skeleton.dispose();
    },
  };
  api.update(0, 0);
  return api;
}
