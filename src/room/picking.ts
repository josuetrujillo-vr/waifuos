import * as THREE from 'three';
import type { ObjectId } from '../content/room';
import { anchors, CORNER_PORTRAIT, hits } from './layout';

/** Raycasting contra cajas invisibles: objetos registrados y muebles que tapan. */
export function createPicker() {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const boxes = hits.map((h) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...h.at);
    m.scale.set(...h.size);
    m.rotation.y = h.yaw ?? 0;
    m.updateMatrixWorld(true);
    m.userData.id = h.id;
    return m;
  });
  const ray = new THREE.Raycaster();
  const p = new THREE.Vector2();
  const a = new THREE.Vector3();
  const d = new THREE.Vector3();
  let portrait = false;
  return {
    arrange(on: boolean) {
      if (on === portrait) return;
      portrait = on;
      hits.forEach((h, i) => {
        if (!h.corner) return;
        const m = boxes[i]!;
        m.position.set(...h.at);
        if (on) m.position.add(a.set(...CORNER_PORTRAIT));
        m.updateMatrixWorld(true);
      });
    },
    pick(cam: THREE.Camera, nx: number, ny: number): ObjectId | null {
      ray.far = Infinity;
      ray.setFromCamera(p.set(nx, ny), cam);
      return (ray.intersectObjects(boxes, false)[0]?.object.userData.id as ObjectId | null) ?? null;
    },
    /** Punto de la etiqueta en píxeles, o null si otro mueble lo tapa. */
    label(cam: THREE.Camera, id: ObjectId, vw: number, vh: number): { x: number; y: number } | null {
      a.set(...anchors[id]);
      if (portrait && id === 'cat') a.add(d.set(...CORNER_PORTRAIT));
      d.copy(a).sub(cam.position);
      const dist = d.length();
      ray.set(cam.position, d.normalize());
      ray.far = dist - 0.03;
      const hit = ray.intersectObjects(boxes, false).find((h) => h.object.userData.id !== id);
      if (hit) return null;
      a.project(cam);
      if (a.z > 1 || Math.abs(a.x) > 1 || Math.abs(a.y) > 1) return null;
      return { x: ((a.x + 1) / 2) * vw, y: ((1 - a.y) / 2) * vh };
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
