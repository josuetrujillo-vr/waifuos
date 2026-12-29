import { describe, expect, it } from 'vitest';
import { initialStage, stageReducer, type StageEvent, type StageState } from '../../src/lib/stage';

const go = (s: StageState, ...e: StageEvent[]) => e.reduce(stageReducer, s);
const room = go(initialStage, { type: 'explore' }, { type: 'roomReady' });

describe('máquina de estados', () => {
  it('póster → habitación → escritorio → habitación', () => {
    expect(room.phase).toBe('room');
    const d = go(room, { type: 'enter', target: 'projects' }, { type: 'arrived' });
    expect(d).toMatchObject({ phase: 'desktop', target: 'projects' });
    expect(go(d, { type: 'leave' }, { type: 'arrived' }).phase).toBe('room');
  });
  it('durante el zoom gana el último destino válido y no se duplica la entrada', () => {
    const s = go(room, { type: 'enter', target: 'about' }, { type: 'enter', target: 'skills' }, { type: 'enter' });
    expect(s).toMatchObject({ phase: 'focusingMonitor', target: 'skills' });
  });
  it('cancelar a media transición regresa sin abrir nada', () => {
    const s = go(room, { type: 'enter', target: 'about' }, { type: 'cancel' });
    expect(s).toMatchObject({ phase: 'returning', target: null });
    expect(go(s, { type: 'enter', target: 'music' })).toBe(s);
    expect(go(s, { type: 'arrived' }).phase).toBe('room');
  });
  it('un fallo del 3D nunca deja sin contenido', () => {
    expect(go(initialStage, { type: 'explore' }, { type: 'roomFailed' }).phase).toBe('fallback');
    expect(go(room, { type: 'enter', target: 'resume' }, { type: 'roomFailed' })).toMatchObject({ phase: 'desktop', target: 'resume' });
    expect(go(initialStage, { type: 'enter', target: 'resume' }).phase).toBe('desktop');
    expect(go(initialStage, { type: 'explore' }, { type: 'enter', target: 'resume' }).phase).toBe('desktop');
  });
  it('cancelar la carga vuelve al póster, y un aviso tardío no arrastra', () => {
    const s = go(initialStage, { type: 'explore' }, { type: 'cancelLoad' }, { type: 'roomReady' });
    expect(s.phase).toBe('poster');
    expect(go(s, { type: 'explore' }).phase).toBe('room');
  });
  it('desde un enlace directo la habitación se carga solo al pedirla', () => {
    const d = go(initialStage, { type: 'enter', target: 'projects' });
    expect(go(d, { type: 'home' }).phase).toBe('poster');
    expect(go(d, { type: 'leave' }).phase).toBe('loadingRoom');
  });
  it('diez entradas y salidas terminan donde empezaron', () => {
    let s = room;
    for (let i = 0; i < 10; i++) s = go(s, { type: 'enter' }, { type: 'arrived' }, { type: 'leave' }, { type: 'arrived' });
    expect(s).toEqual(room);
  });
});
