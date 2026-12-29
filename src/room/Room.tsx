import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { activateObject } from '../components/stage/roomActions';
import { clamp } from '../lib/geometry';
import { prefersReduced, usePageVisible } from '../lib/hooks';
import { useSettings, useStage } from '../lib/store';
import { poseDesktopLayer, T_TOTAL } from '../lib/transition';
import { isPortrait, layerAt, orbitPose, projectScreen, travel, type CamPose } from './camera';
import { DRAG_PX, ORBIT } from './layout';
import { loadNami, type Clip, type NamiModel } from './nami';
import { createPicker } from './picking';
import { createScreen } from './screen';
import { createWorld } from './world';

type Tier = 0 | 1 | 2;

function Scene({ onSlow, tier, model }: { onSlow: () => void; tier: Tier; model: NamiModel }) {
  const { gl, camera, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const made = useMemo(() => {
    const screen = createScreen();
    return { screen, world: createWorld(screen.texture, model), picker: createPicker() };
  }, [model]);
  const { world, screen, picker } = made;
  const st = useRef({
    t: 0,
    az: 0,
    el: 0,
    taz: 0,
    tel: 0,
    /** Avance de la transición, 0 a T_TOTAL. */
    ms: 0,
    frames: 0,
    ready: false,
    intro: -1,
    nami: 0,
    slowSum: 0,
    slowN: 0,
    slowHits: 0,
    pose: { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: 42 } as CamPose,
  });

  useEffect(
    () => () => {
      world.dispose();
      screen.dispose();
      picker.dispose();
    },
    [world, screen, picker],
  );
  useEffect(() => {
    gl.shadowMap.enabled = tier < 2;
    world.shadows(tier < 2);
  }, [gl, tier, world]);

  // Respuestas a la activación, sin pasar por el render de React.
  useEffect(
    () =>
      useStage.subscribe((s, p) => {
        const r = st.current;
        if (s.activeAt !== p.activeAt && s.active) {
          world.respond(s.active, r.t);
          if (s.active === 'nami') {
            world.nami.play('wave');
            r.nami = r.t + 2.6;
          }
        }
        if (s.resetTick !== p.resetTick) r.taz = r.tel = 0;
        if (s.phase !== p.phase) {
          if (s.phase === 'focusingMonitor') {
            world.highlight(null);
            world.nami.play('clear');
            r.intro = -1;
          }
          if (s.phase === 'returning') {
            screen.draw();
            if (p.phase === 'desktop') r.ms = T_TOTAL;
          }
          if (s.phase === 'room' && p.phase !== 'loadingRoom') {
            r.ms = 0;
            world.nami.play('typing');
          }
        }
      }),
    [world, screen],
  );

  // Arrastrar para mirar; un clic es cualquier gesto de menos de 6 px.
  useEffect(() => {
    const el = gl.domElement;
    let down: { x: number; y: number; az: number; el: number; moved: boolean; id: number } | null = null;
    const ndc = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      return [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2] as const;
    };
    const inRoom = () => useStage.getState().phase === 'room';
    const onDown = (e: PointerEvent) => {
      if (!inRoom() || e.button !== 0 || down) return;
      down = { x: e.clientX, y: e.clientY, az: st.current.taz, el: st.current.tel, moved: false, id: e.pointerId };
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!inRoom()) return;
      if (down && e.pointerId === down.id) {
        const dx = e.clientX - down.x;
        const dy = e.clientY - down.y;
        if (!down.moved && Math.hypot(dx, dy) < DRAG_PX) return;
        down.moved = true;
        useStage.getState().setHover(null);
        const k = 1.5 / el.clientHeight;
        st.current.taz = clamp(down.az - dx * k, -ORBIT.az, ORBIT.az);
        st.current.tel = clamp(down.el + dy * k * 0.7, -ORBIT.el, ORBIT.el);
        el.style.cursor = 'grabbing';
        return;
      }
      if (e.pointerType !== 'mouse') return;
      const id = picker.pick(cam, ...ndc(e));
      useStage.getState().setHover(id);
      el.style.cursor = id ? 'pointer' : 'grab';
    };
    const onUp = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      const click = !down.moved && e.type === 'pointerup';
      down = null;
      el.style.cursor = 'grab';
      if (!click || !inRoom()) return;
      const id = picker.pick(cam, ...ndc(e));
      if (id) {
        useStage.getState().setHover(id);
        activateObject(id);
      } else useStage.getState().setHover(null);
    };
    const onLeave = () => !down && useStage.getState().setHover(null);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [gl, cam, picker]);

  useFrame((_, delta) => {
    const r = st.current;
    const { phase, hover, send } = useStage.getState();
    const reduced = prefersReduced();
    const dt = Math.min(delta, 0.05);
    r.t += reduced ? dt * 0.25 : dt;
    const aspect = size.width / size.height;
    if (cam.aspect !== aspect) cam.aspect = aspect;
    const portrait = isPortrait(aspect);
    world.arrange(portrait);
    picker.arrange(portrait);

    // Presentación de la primera visita: Nami mira, sonríe y señala el monitor.
    if (phase === 'room') {
      if (r.intro >= 0) {
        const s = r.t - r.intro;
        const c: Clip = s < 1.1 ? 'typing' : s < 2 ? 'notice' : s < 4.6 ? 'point' : s < 5.4 ? 'notice' : 'typing';
        world.nami.play(c);
        if (s > 5.6) r.intro = -1;
      } else if (r.nami && r.t > r.nami) {
        r.nami = 0;
        world.nami.play('typing');
      } else if (!r.nami && world.nami.clip === 'typing' && Math.sin(r.t * 0.11) > 0.96) world.nami.play('idle');
      else if (world.nami.clip === 'idle' && Math.sin(r.t * 0.11) < 0.9) world.nami.play('typing');
    }

    const ease = 1 - Math.exp(-dt * 9);
    r.az += (r.taz - r.az) * ease;
    r.el += (r.tel - r.el) * ease;
    orbitPose(aspect, r.az, r.el, r.pose);

    const moving = (phase === 'focusingMonitor' || phase === 'returning') && !reduced;
    if (moving) {
      r.ms = clamp(r.ms + (phase === 'focusingMonitor' ? 1 : -1) * Math.min(delta, 0.1) * 1000, 0, T_TOTAL);
      travel(cam, r.pose, world.screen, r.ms);
      const { opacity, grow } = layerAt(r.ms);
      poseDesktopLayer(projectScreen(cam, world.screen, size.width, size.height), grow, opacity);
    } else {
      cam.position.copy(r.pose.pos);
      cam.quaternion.copy(r.pose.quat);
      cam.fov = r.pose.fov;
      cam.near = 0.1;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
    }

    world.highlight(phase === 'room' ? hover : null);
    const label = document.getElementById('room-label');
    if (label) {
      const at = phase === 'room' && hover ? picker.label(cam, hover, size.width, size.height) : null;
      if (at) {
        const w = label.offsetWidth;
        const x = clamp(at.x - w / 2, 8, size.width - w - 8);
        const box = gl.domElement.getBoundingClientRect();
        const host = label.offsetParent?.getBoundingClientRect();
        const y = clamp(at.y - label.offsetHeight - 10 + box.top - (host?.top ?? 0), 4, size.height);
        label.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        label.style.opacity = '1';
        label.style.visibility = 'visible';
      } else {
        label.style.opacity = '0';
        label.style.visibility = 'hidden';
      }
    }
    world.update(r.t, dt);
    gl.render(world.scene, cam);

    if (moving && ((phase === 'focusingMonitor' && r.ms >= T_TOTAL) || (phase === 'returning' && r.ms <= 0))) send({ type: 'arrived' });

    r.frames++;
    if (!r.ready && r.frames >= 3) {
      r.ready = true;
      if (!useSettings.getState().visited && !reduced) r.intro = r.t;
      send({ type: 'roomReady' });
    }
    // Baja la calidad si el promedio cae de 30 fps durante tres ventanas seguidas.
    if (r.ready && phase === 'room' && r.frames > 40) {
      r.slowSum += delta;
      if (++r.slowN >= 45) {
        r.slowHits = r.slowSum / r.slowN > 1 / 30 ? r.slowHits + 1 : 0;
        r.slowSum = r.slowN = 0;
        if (r.slowHits >= 3) {
          r.slowHits = 0;
          onSlow();
        }
      }
    }
  }, 1);
  return null;
}

/** Lienzo 3D. Se detiene al cubrirlo el escritorio o al ocultar la pestaña. */
export default function Room() {
  const phase = useStage((s) => s.phase);
  const quality = useSettings((s) => s.quality);
  const visible = usePageVisible();
  const [auto, setAuto] = useState<Tier>(() => (window.matchMedia('(max-width: 759px), (pointer: coarse)').matches ? 1 : 0));
  const tier: Tier = quality === 'high' ? 0 : quality === 'low' ? 2 : auto;
  const [model, setModel] = useState<NamiModel | null>(null);
  useEffect(() => {
    let live = true;
    loadNami().then(
      (m) => live && setModel(m),
      () => live && useStage.getState().send({ type: 'roomFailed' }),
    );
    return () => {
      live = false;
    };
  }, []);
  const dpr = Math.min(window.devicePixelRatio || 1, [1.5, 1, 0.75][tier]!);
  const run = visible && phase !== 'desktop' && phase !== 'poster' && phase !== 'fallback';
  return (
    <Canvas
      flat
      dpr={dpr}
      frameloop={run ? 'always' : 'never'}
      camera={{ fov: 42, near: 0.1, far: 14 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.shadowMap.enabled = true;
        gl.shadowMap.type = THREE.PCFShadowMap;
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          useStage.getState().send({ type: 'roomFailed' });
        });
      }}
    >
      {model && <Scene model={model} tier={tier} onSlow={() => setAuto((t) => Math.min(2, t + 1) as Tier)} />}
    </Canvas>
  );
}
