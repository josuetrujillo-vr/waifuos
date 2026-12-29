import * as THREE from 'three';

function ramp(steps: number[]): THREE.DataTexture {
  const d = new Uint8Array(steps.length * 4);
  steps.forEach((s, i) => d.set([s, s, s, 255], i * 4));
  const t = new THREE.DataTexture(d, steps.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}
/** Sombras en pasos: el acabado de anime viene de esta rampa. */
export const toonRamp = ramp([20, 92, 92, 176, 232, 255]);
export const softRamp = ramp([64, 108, 140, 172, 200, 224, 242, 255]);

export const toon = (soft = false, extra: THREE.MeshToonMaterialParameters = {}) =>
  new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: soft ? softRamp : toonRamp, ...extra });

/** Contorno por casco invertido: se dibuja la cara trasera un poco inflada. */
export function outline(hex = '#171430', width = 0.0032): THREE.MeshBasicMaterial & { uWidth: { value: number } } {
  const uWidth = { value: width };
  const m = new THREE.MeshBasicMaterial({ color: hex, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWidth = uWidth;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWidth;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * uWidth;');
  };
  return Object.assign(m, { uWidth });
}

/** Lluvia sobre el cristal: hilos lentos y gotas quietas. */
export function rainGlass(density: [number, number] = [1, 1]): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uDensity: { value: new THREE.Vector2(...density) } },
    vertexShader: 'varying vec2 vUv; uniform vec2 uDensity; void main(){ vUv = uv * uDensity; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vUv; uniform float uTime;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      void main(){
        float a = 0.0;
        for (int i = 0; i < 2; i++) {
          float f = float(i);
          vec2 g = vec2(vUv.x * (38.0 + f * 21.0), vUv.y * (3.4 + f * 1.6));
          float id = floor(g.x);
          float r = h(vec2(id, 7.0 + f));
          g.y += uTime * (0.16 + r * 0.3) + r * 9.0;
          vec2 c = vec2(fract(g.x) - 0.5, fract(g.y));
          float on = step(0.42, h(vec2(id, floor(g.y) + f * 3.0)));
          float trail = smoothstep(0.16, 0.0, abs(c.x)) * smoothstep(0.0, 0.1, c.y) * smoothstep(0.75, 0.1, c.y);
          float drop = smoothstep(0.24, 0.12, length(vec2(c.x, (c.y - 0.08) * 4.0)));
          a += on * (trail * 0.16 + drop * 0.5);
        }
        vec2 s = vUv * vec2(56.0, 66.0);
        vec2 q = fract(s) - 0.5;
        a += step(0.74, h(floor(s))) * smoothstep(0.2, 0.09, length(q + (h(floor(s) + 3.0) - 0.5) * 0.5)) * 0.32;
        gl_FragColor = vec4(0.72, 0.8, 1.0, min(a, 0.75) + 0.05);
      }`,
  });
}
