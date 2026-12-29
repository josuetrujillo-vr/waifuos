import * as THREE from 'three';
import type { ObjectId } from '../content/room';
import { createCat } from './cat';
import { CORNER_PORTRAIT, KEYBOARD, SCREEN } from './layout';
import { merge } from './geo';
import { outline, rainGlass, toon } from './materials';
import { createNami, type NamiModel } from './nami';
import { cityTexture, contactShadows, furnitureGeo, interactive, LAMP_HEAD, pouf, poufShadow, shellGeo, WIN_B, WIN_L } from './scenery';

export interface World {
  scene: THREE.Scene;
  screen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  nami: ReturnType<typeof createNami>;
  cat: ReturnType<typeof createCat>;
  highlight: (id: ObjectId | null) => void;
  respond: (id: ObjectId | null, t: number) => void;
  update: (t: number, dt: number) => void;
  shadows: (on: boolean) => void;
  /** En vertical, el puf y el gato pasan al primer plano para que se vean. */
  arrange: (portrait: boolean) => void;
  dispose: () => void;
}

/** Monta la escena completa. No depende de React para poder usarla también en el taller de recursos. */
export function createWorld(map: THREE.Texture, model: NamiModel): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1b3c');
  const trash: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => {
    trash.push(x);
    return x;
  };

  const soft = keep(toon(true));
  const hard = keep(toon());
  const shell = new THREE.Mesh(keep(shellGeo()), soft);
  shell.receiveShadow = true;
  const furniture = keep(furnitureGeo());
  const fm = new THREE.Mesh(furniture, hard);
  fm.castShadow = fm.receiveShadow = true;
  shell.name = 'shell';
  fm.name = 'furniture';
  const edge = keep(outline('#2b1b3a', 0.0024));
  scene.add(shell, fm, new THREE.Mesh(furniture, edge));

  const blobMat = keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  scene.add(new THREE.Mesh(keep(contactShadows()), blobMat));

  // Rincón del gato, aparte porque cambia de sitio según el encuadre.
  const corner = new THREE.Group();
  const poufGeo = keep(merge(pouf()));
  const pm = new THREE.Mesh(poufGeo, hard);
  pm.castShadow = pm.receiveShadow = true;
  corner.add(pm, new THREE.Mesh(poufGeo, edge), new THREE.Mesh(keep(poufShadow()), blobMat));

  // Objetos que responden al foco.
  const lines = new Map<ObjectId, ReturnType<typeof outline>>();
  const glows = new Map<ObjectId, { mat: THREE.MeshBasicMaterial; off: THREE.Color; on: THREE.Color }>();
  for (const [id, o] of Object.entries(interactive()) as [ObjectId, ReturnType<typeof interactive>['monitor']][]) {
    const m = new THREE.Mesh(keep(o.geo), hard);
    m.castShadow = m.receiveShadow = true;
    const l = keep(outline('#2b1b3a', 0.0024));
    lines.set(id, l);
    scene.add(m, new THREE.Mesh(o.geo, l));
    if (o.glow) {
      const mat = keep(new THREE.MeshBasicMaterial({ color: o.glow.off }));
      glows.set(id, { mat, off: new THREE.Color(o.glow.off), on: new THREE.Color(o.glow.on) });
      scene.add(new THREE.Mesh(keep(o.glow.geo), mat));
    }
  }

  const screen = new THREE.Mesh(keep(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h)), keep(new THREE.MeshBasicMaterial({ map })));
  screen.name = 'Screen';
  screen.position.set(...SCREEN.at);
  scene.add(screen);

  // Ciudad y lluvia tras los cristales.
  const city = keep(cityTexture());
  const cityMat = keep(new THREE.MeshBasicMaterial({ map: city }));
  const far = keep(new THREE.PlaneGeometry(6.4, 4));
  const b1 = new THREE.Mesh(far, cityMat);
  b1.position.set(-2.4, 1.78, -4.2);
  const b2 = new THREE.Mesh(far, cityMat);
  b2.position.set(-4.7, 1.78, -1.2);
  b2.rotation.y = Math.PI / 2;
  scene.add(b1, b2);
  const rain = keep(rainGlass());
  const g1 = new THREE.Mesh(keep(new THREE.PlaneGeometry(WIN_B.x1 - WIN_B.x0, WIN_B.y1 - WIN_B.y0)), rain);
  g1.position.set((WIN_B.x0 + WIN_B.x1) / 2, (WIN_B.y0 + WIN_B.y1) / 2, -2.01);
  const g2 = new THREE.Mesh(keep(new THREE.PlaneGeometry(WIN_L.z1 - WIN_L.z0, WIN_L.y1 - WIN_L.y0)), rain);
  g2.position.set(-2.41, (WIN_L.y0 + WIN_L.y1) / 2, (WIN_L.z0 + WIN_L.z1) / 2);
  g2.rotation.y = Math.PI / 2;
  scene.add(g1, g2);

  // Luces: ambiente violeta, lámpara ámbar, monitor índigo y rebote menta en las manos.
  scene.add(new THREE.HemisphereLight('#b9b1f0', '#6b4a62', 1.62));
  const key = new THREE.DirectionalLight('#cfc8ff', 0.95);
  key.position.set(-2.2, 2.6, 2.6);
  scene.add(key);
  const moon = new THREE.DirectionalLight('#7f9cff', 0.7);
  moon.position.set(-3, 2.2, -1.6);
  scene.add(moon);
  const lamp = new THREE.SpotLight('#ffbd74', 3.5, 4.4, 1.12, 0.75, 1.7);
  lamp.position.set(LAMP_HEAD[0], LAMP_HEAD[1] + 0.02, LAMP_HEAD[2]);
  lamp.target.position.set(-0.24, 0.7, -1.2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.bias = -0.0012;
  lamp.shadow.normalBias = 0.012;
  lamp.shadow.camera.near = 0.12;
  lamp.shadow.camera.far = 4;
  scene.add(lamp, lamp.target);
  const warm = new THREE.PointLight('#ff9d5c', 0.8, 2.6, 1.8);
  warm.position.set(-0.78, 1.3, -1.3);
  scene.add(warm);
  const glow = new THREE.PointLight('#8fa2ff', 0.62, 2.8, 1.2);
  glow.position.set(-0.14, 1.2, -1.22);
  scene.add(glow);
  const mint = new THREE.PointLight('#75e7d0', 0.014, 0.7, 1.6);
  mint.position.set(KEYBOARD.at[0], KEYBOARD.at[1] + 0.09, KEYBOARD.at[2] - 0.05);
  scene.add(mint);
  // Bombilla visible.
  const bulb = new THREE.Mesh(keep(new THREE.SphereGeometry(0.034, 14, 10)), keep(new THREE.MeshBasicMaterial({ color: '#ffdf9f' })));
  bulb.position.set(LAMP_HEAD[0] + 0.012, LAMP_HEAD[1] - 0.006, LAMP_HEAD[2] + 0.008);
  scene.add(bulb);

  const nami = keep(createNami(model));
  const cat = keep(createCat());
  corner.add(cat.group);
  scene.add(nami.group, corner);
  lines.set('nami', nami.outline);
  lines.set('cat', cat.outline);

  const base = new Map([...lines].map(([id, l]) => [id, { color: l.color.clone(), w: l.uWidth.value }]));
  const accent = new THREE.Color('#75e7d0');
  let lit: ObjectId | null = null;
  const ref: { id: ObjectId | null; at: number } = { id: null, at: -9 };

  return {
    scene,
    screen,
    nami,
    cat,
    highlight(id) {
      if (id === lit) return;
      for (const [k, on] of [[lit, false], [id, true]] as const) {
        const l = k && lines.get(k);
        if (!l || !k) continue;
        const b = base.get(k)!;
        l.color.copy(on ? accent : b.color);
        l.uWidth.value = on ? 0.0062 : b.w;
      }
      lit = id;
    },
    respond(id, t) {
      ref.id = id;
      ref.at = t;
      if (id === 'cat') cat.pet(t);
    },
    update(t, dt) {
      rain.uniforms.uTime!.value = t;
      nami.update(t, dt);
      cat.update(t);
      // La luz del monitor parpadea apenas al principio y luego se estabiliza.
      const settle = Math.max(0, 1 - t / 1.6);
      glow.intensity = 0.62 * (1 - settle * 0.35 * (0.5 + 0.5 * Math.sin(t * 9))) + Math.sin(t * 0.8) * 0.03;
      for (const [id, g] of glows) {
        const on = (ref.id === id && t - ref.at < 1.6) || (id === 'server' && Math.sin(t * 3.1) > 0.94);
        g.mat.color.lerp(on ? g.on : g.off, Math.min(1, dt * 14));
      }
    },
    shadows(on) {
      lamp.castShadow = on;
    },
    arrange(portrait) {
      if (portrait) corner.position.set(...CORNER_PORTRAIT);
      else corner.position.set(0, 0, 0);
    },
    dispose() {
      trash.forEach((x) => x.dispose());
      lamp.shadow.map?.dispose();
    },
  };
}
