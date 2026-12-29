/* Dos piezas instrumentales originales, sintetizadas con Web Audio sin conexión. */
type Note = number | null;
interface Song { bpm: number; bars: number; chords: number[][]; bass: number[]; lead: Note[][]; swing: number; tone: 'keys' | 'pluck'; drums: 'soft' | 'brush'; rain: number }
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

const songs: Record<string, Song> = {
  // Re dorio, 72 bpm. Lenta, con silencios largos.
  'lluvia-2240': {
    bpm: 72, bars: 24, swing: 0.14, tone: 'keys', drums: 'soft', rain: 0.02,
    chords: [[62, 65, 69, 72, 76], [55, 65, 69, 71, 74], [58, 62, 65, 69, 72], [57, 64, 67, 71, 74], [62, 65, 69, 72, 77], [60, 64, 67, 71, 74], [58, 62, 65, 69, 74], [57, 61, 64, 67, 71]],
    bass: [38, 43, 34, 45, 38, 36, 34, 33],
    lead: [[81, null, null, 79, null, 77, null, null], [null, null, 76, null, 74, null, null, null], [77, null, 74, null, null, 72, null, null], [null, 71, null, 74, null, null, 76, null], [81, null, null, 84, null, 81, null, null], [null, null, 79, null, 76, null, null, 74], [77, null, null, 74, null, 70, null, null], [null, 73, null, 76, null, null, null, null]],
  },
  // La mayor, 80 bpm. Más despierta, con arpegio.
  'cafe-frio': {
    bpm: 80, bars: 24, swing: 0.1, tone: 'pluck', drums: 'brush', rain: 0,
    chords: [[57, 61, 64, 68, 71], [54, 61, 64, 69, 73], [59, 62, 66, 69, 73], [52, 62, 66, 68, 71], [57, 61, 64, 68, 73], [61, 64, 68, 71, 76], [59, 62, 66, 69, 74], [52, 59, 62, 68, 71]],
    bass: [33, 42, 35, 40, 33, 37, 35, 40],
    lead: [[76, null, 73, null, 71, null, 73, null], [null, 69, null, null, 73, null, null, null], [74, null, null, 73, null, 69, null, 66], [null, null, 68, null, 71, null, null, null], [80, null, 76, null, null, 73, null, 71], [null, 76, null, 80, null, null, 76, null], [78, null, 74, null, 73, null, 69, null], [null, null, 71, null, 68, null, null, null]],
  },
};

export async function renderTrack(id: string): Promise<{ wav: string; seconds: number }> {
  const s = songs[id]!;
  const beat = 60 / s.bpm;
  const bar = beat * 4;
  const total = s.bars * bar;
  const rate = 44100;
  const c = new OfflineAudioContext(2, Math.ceil((total + 0.4) * rate), rate);
  const master = c.createDynamicsCompressor();
  master.threshold.value = -16;
  master.ratio.value = 3;
  const out = c.createGain();
  out.gain.setValueAtTime(0, 0);
  out.gain.linearRampToValueAtTime(0.85, 1.2);
  out.gain.setValueAtTime(0.85, total - 4.5);
  out.gain.linearRampToValueAtTime(0, total);
  const warm = c.createBiquadFilter();
  warm.type = 'lowpass';
  warm.frequency.value = 6200;
  master.connect(warm).connect(out).connect(c.destination);
  // Sala pequeña con ruido decreciente.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const ir = c.createBuffer(2, rate * 2, rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < d.length; i++) d[i] = rnd() * Math.pow(1 - i / d.length, 3.2);
  }
  const verb = c.createConvolver();
  verb.buffer = ir;
  const wet = c.createGain();
  wet.gain.value = 0.2;
  verb.connect(wet).connect(master);
  const noise = c.createBuffer(1, rate * 2, rate);
  noise.getChannelData(0).forEach((_, i, d) => (d[i] = rnd()));

  const voice = (m: number, t: number, len: number, vol: number, kind: 'keys' | 'pluck' | 'bass' | 'lead', pan = 0) => {
    const g = c.createGain();
    const p = c.createStereoPanner();
    p.pan.value = pan;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (kind === 'keys' ? 0.02 : 0.008));
    g.gain.exponentialRampToValueAtTime(vol * (kind === 'pluck' ? 0.12 : 0.4), t + len * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(kind === 'bass' ? 420 : kind === 'pluck' ? 2600 : 1900, t);
    f.frequency.exponentialRampToValueAtTime(kind === 'bass' ? 200 : 700, t + len);
    for (const [type, ratio, amp, det] of kind === 'bass' ? ([['sine', 1, 1, 0], ['triangle', 1, 0.35, 4]] as const) : kind === 'keys' ? ([['sine', 1, 0.8, -3], ['triangle', 1, 0.4, 4], ['sine', 2, 0.16, 0], ['sine', 4, 0.04, 2]] as const) : ([['triangle', 1, 0.8, 0], ['sine', 2, 0.2, 3], ['sine', 3, 0.07, 0]] as const)) {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.value = hz(m) * ratio;
      o.detune.value = det;
      const a = c.createGain();
      a.gain.value = amp;
      o.connect(a).connect(f);
      o.start(t);
      o.stop(t + len + 0.05);
    }
    f.connect(g).connect(p);
    p.connect(master);
    if (kind !== 'bass') p.connect(verb);
  };
  const hit = (t: number, freq: number, q: number, len: number, vol: number, type: BiquadFilterType = 'bandpass') => {
    const b = c.createBufferSource();
    b.buffer = noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    b.connect(f).connect(g).connect(master);
    b.start(t, Math.abs(rnd()) * 1.5, len + 0.02);
  };
  const kick = (t: number, vol: number) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(105, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.3);
  };

  // Cada compás se programa justo antes de sonar: miles de osciladores a la vez bloquean la pestaña.
  const schedule = (b: number) => {
    const t0 = b * bar + 0.02;
    const i = b % s.chords.length;
    const section = Math.floor(b / 8);
    const chord = s.chords[i]!;
    if (s.tone === 'keys') chord.forEach((m, k) => voice(m, t0 + k * 0.018, bar * 0.95, 0.085, 'keys', (k - 2) * 0.16));
    else for (let e = 0; e < 8; e++) voice(chord[[0, 2, 4, 1, 3, 2, 4, 1][e]!]!, t0 + (e * beat) / 2 + (e % 2 ? s.swing * beat * 0.5 : 0), 0.75, 0.1, 'pluck', (e % 4) * 0.2 - 0.3);
    if (s.tone === 'pluck' && section > 0) chord.slice(1).forEach((m) => voice(m, t0, bar * 0.9, 0.032, 'keys', 0));
    voice(s.bass[i]!, t0, beat * 1.8, 0.27, 'bass');
    if (b > 1) voice(s.bass[i]! + (b % 2 ? 7 : 0), t0 + beat * 2.5, beat * 1.2, 0.2, 'bass');
    // La melodía entra en la segunda sección y varía en la tercera.
    if (section > 0) s.lead[i]!.forEach((m, e) => {
      if (m === null) return;
      voice(section === 2 && e % 4 === 0 ? m - 12 : m, t0 + (e * beat) / 2 + (e % 2 ? s.swing * beat * 0.5 : 0) + Math.abs(rnd()) * 0.012, beat * 1.5, 0.085, 'lead', 0.14);
    });
    if (b >= 4 && b < s.bars - 1) {
      kick(t0, 0.42);
      kick(t0 + beat * (b % 2 ? 2.5 : 2), 0.32);
      for (const e of [1, 3]) hit(t0 + e * beat, 1700, 0.8, s.drums === 'soft' ? 0.13 : 0.18, 0.13);
      for (let e = 0; e < 8; e++) hit(t0 + (e * beat) / 2 + (e % 2 ? s.swing * beat * 0.5 : 0), 7600, 0.6, 0.035, e % 2 ? 0.05 : 0.032, 'highpass');
    }
  };
  schedule(0);
  for (let b = 1; b < s.bars; b++)
    void c.suspend(b * bar - 0.05).then(() => {
      schedule(b);
      void c.resume();
    });
  if (s.rain) {
    const r = c.createBufferSource();
    r.buffer = noise;
    r.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1500;
    const g = c.createGain();
    g.gain.value = s.rain;
    r.connect(f).connect(g).connect(master);
    r.start();
  }
  const buf = await c.startRendering();
  const L = buf.getChannelData(0);
  const R = buf.getChannelData(1);
  let peak = 0;
  for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]!), Math.abs(R[i]!));
  const k = 0.84 / peak;
  const pcm = new DataView(new ArrayBuffer(44 + L.length * 4));
  const str = (o: number, x: string) => [...x].forEach((ch, i) => pcm.setUint8(o + i, ch.charCodeAt(0)));
  str(0, 'RIFF'); pcm.setUint32(4, 36 + L.length * 4, true); str(8, 'WAVEfmt '); pcm.setUint32(16, 16, true); pcm.setUint16(20, 1, true); pcm.setUint16(22, 2, true);
  pcm.setUint32(24, rate, true); pcm.setUint32(28, rate * 4, true); pcm.setUint16(32, 4, true); pcm.setUint16(34, 16, true); str(36, 'data'); pcm.setUint32(40, L.length * 4, true);
  for (let i = 0; i < L.length; i++) {
    pcm.setInt16(44 + i * 4, L[i]! * k * 32767, true);
    pcm.setInt16(46 + i * 4, R[i]! * k * 32767, true);
  }
  let bin = '';
  const bytes = new Uint8Array(pcm.buffer);
  for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return { wav: btoa(bin), seconds: total };
}
