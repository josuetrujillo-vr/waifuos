import * as THREE from 'three';
import { FACES, type Expression } from '../../src/room/face';
import { LANDSCAPE, PORTRAIT, type Shot } from '../../src/room/layout';
import { loadNami, type Clip } from '../../src/room/nami';
import { createScreen } from '../../src/room/screen';
import { createWorld } from '../../src/room/world';
import { merge, painted, placed, rbox, type V3 } from '../../src/room/geo';
import { cityTexture, chair, desk, deskProps } from '../../src/room/scenery';
import { rainGlass, toon } from '../../src/room/materials';
import { renderTrack } from './music';

/* Taller: renderiza la misma escena con tiempo fijo para generar póster, fondos y retratos. */
export interface Frame { w: number; h: number; t: number; shot?: Partial<Shot> | 'landscape' | 'portrait'; clip?: Clip; face?: keyof typeof FACES | Expression | null; only?: 'nami' | 'wallpaper'; roll?: number; blink?: number | null; settle?: number; alpha?: boolean; hideScreen?: boolean; portrait?: boolean }

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.append(renderer.domElement);
const screen = createScreen();
const world = createWorld(screen.texture, await loadNami());
const cam = new THREE.PerspectiveCamera(42, 1.6, 0.05, 14);
const bg = world.scene.background;
let last: number | null = null;

/** Decorado alternativo del fondo de escritorio: ventanal con ciudad, sin monitor a la vista. */
const set = new THREE.Group();
const furniture = world.scene.getObjectByName('furniture') as THREE.Mesh;
const normalFurniture = furniture.geometry;
const setFurniture = merge([...desk(false), ...deskProps(), ...chair()]);
const rain = rainGlass([2.7, 1.6]);
{
  const w = 5.6;
  const h = 2.5;
  const city = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 5.25), new THREE.MeshBasicMaterial({ map: cityTexture() }));
  city.position.set(0, 0.42, -1.6);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), rain);
  const f = '#e9dff0';
  const parts = [rbox(w, 0.07, 0.1, f, { at: [0, h / 2, 0] }), rbox(w, 0.07, 0.1, f, { at: [0, -h / 2, 0] }), rbox(w + 1, 0.05, 0.3, '#dda873', { at: [0, -h / 2 - 0.05, 0.1] }), rbox(w, 0.03, 0.06, f, { at: [0, h * 0.24, 0] })];
  for (let i = -2; i <= 2; i++) parts.push(rbox(i % 2 ? 0.04 : 0.07, h, 0.07, f, { at: [i * (w / 4), 0, 0] }));
  parts.push(painted(placed(new THREE.PlaneGeometry(w + 2, 1.6), { at: [0, -h / 2 - 0.85, 0.02] as V3 }), '#5b5190'), painted(placed(new THREE.PlaneGeometry(w + 2, 1.4), { at: [0, h / 2 + 0.7, 0.02] as V3 }), '#4d457f'));
  for (const s of [-1, 1]) parts.push(painted(placed(new THREE.PlaneGeometry(3, 5), { at: [s * (w / 2 + 1.5), 0, 0.015] as V3 }), '#544b8a'));
  set.add(city, glass, new THREE.Mesh(merge(parts), toon(true)));
  set.position.set(2.5, 1.62, -1.2);
  set.rotation.y = -1.341;
  set.visible = false;
  world.scene.add(set);
}

function render(f: Frame) {
  renderer.setPixelRatio(1);
  renderer.setSize(f.w, f.h);
  const base = f.shot === 'portrait' ? PORTRAIT : LANDSCAPE;
  const s: Shot = { ...base, ...(typeof f.shot === 'object' ? f.shot : {}) };
  world.arrange(f.shot === 'portrait' || !!f.portrait);
  cam.position.set(...s.pos);
  cam.lookAt(...s.target);
  cam.fov = s.fov;
  cam.aspect = f.w / f.h;
  cam.updateProjectionMatrix();
  if (f.clip) world.nami.play(f.clip);
  world.nami.setFace(f.face == null ? null : typeof f.face === 'string' ? FACES[f.face] : f.face);
  world.nami.blinkNow = f.blink ?? null;
  const settle = f.settle ?? 0;
  if (settle) for (let i = 0; i < settle; i++) world.update(f.t - (settle - i) / 30, 1 / 30);
  world.update(f.t, last === null || settle ? 0 : f.t - last);
  last = f.t;
  rain.uniforms.uTime!.value = f.t;
  if (f.roll) cam.rotateZ(f.roll);
  furniture.geometry = f.only === 'wallpaper' ? setFurniture : normalFurniture;
  for (const c of world.scene.children) {
    const light = (c as THREE.Light).isLight === true;
    const mine = c === world.nami.group || light;
    const outlineOf = (c as THREE.Mesh).geometry === normalFurniture;
    if (f.only === 'nami') c.visible = mine;
    else if (f.only === 'wallpaper') c.visible = mine || c === set || c === furniture;
    else c.visible = c !== set;
    if (f.only === 'wallpaper' && outlineOf) c.visible = false;
  }
  world.scene.background = f.alpha ? null : bg;
  renderer.render(world.scene, cam);
  if ((f as { noShadow?: boolean }).noShadow) { renderer.shadowMap.autoUpdate = false; renderer.render(world.scene, cam); renderer.shadowMap.autoUpdate = true; }
  return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
}
const tris = world.scene.children.map((c) => { let n = 0; c.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g?.index) n += g.index.count / 3; }); return `${c.name || c.type}:${n}`; });
console.info(tris.join(' '));
Object.assign(window, { studio: { render, renderTrack, url: (type = 'image/png', q = 0.92) => renderer.domElement.toDataURL(type, q), world, screen, THREE } });
document.documentElement.dataset.ready = '1';
