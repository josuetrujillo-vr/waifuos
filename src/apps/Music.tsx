import { CatMark, Glyph } from '../components/icons';
import { music, tracks, useMusic, type Track } from '../lib/audio';
import { useL, useSettings, useT } from '../lib/store';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function Cover({ kind }: { kind: Track['cover'] }) {
  return (
    <svg viewBox="0 0 160 120" className="cover" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="160" height="120" fill={kind === 'rain' ? '#232B55' : '#4A2F4E'} />
      {kind === 'rain' ? (
        <>
          <path d="M0 92h18V70h16v14h14V58h20v30h12V66h18v20h16V74h14v14h12V62h20v58H0z" fill="#141935" />
          <path d="M22 76h4M54 66h4M54 76h4M88 74h4M134 72h4M144 82h4M116 82h4" stroke="#FFD18C" strokeWidth="3" />
          <path d="M18 10l-5 16M46 22l-5 16M74 6l-5 16M100 26l-5 16M126 8l-5 16M150 28l-5 16M32 44l-4 12M88 46l-4 12M140 48l-4 12" stroke="#75E7D0" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="116" cy="34" r="20" fill="#FFD18C" />
          <path d="M0 94h160v26H0z" fill="#231A35" />
          <path d="M44 58h44v24a14 14 0 0 1-14 14H58a14 14 0 0 1-14-14z" fill="#F6F3FF" />
          <path d="M88 64h6a9 9 0 0 1 0 18h-6" fill="none" stroke="#F6F3FF" strokeWidth="5" />
          <path d="M56 48c-4-6 4-8 0-14M72 48c-4-6 4-8 0-14" fill="none" stroke="#FF86A2" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export default function Music() {
  const t = useT();
  const l = useL();
  const s = useMusic();
  const volume = useSettings((x) => x.volume);
  const muted = useSettings((x) => x.muted);
  const track = tracks[s.index]!;
  const playing = s.status === 'playing' || s.status === 'loading';
  return (
    <div className="music">
      <div className="cover-wrap"><Cover kind={track.cover} /><CatMark size={22} className="cover-mark" /></div>
      <div className="music-title" aria-live="polite">
        <b>{l(track.title)}</b>
        <small>{s.error ? t('musicError') : s.status === 'loading' ? t('musicLoading') : t('original')}</small>
      </div>
      <div className="seek">
        <input type="range" min={0} max={Math.max(1, Math.round(s.duration))} step={1} value={Math.min(s.time, s.duration)} aria-label={t('progress')} aria-valuetext={`${mmss(s.time)} / ${mmss(s.duration)}`} onChange={(e) => music.seek(Number(e.target.value))} />
        <span>{mmss(s.time)}</span><span>{mmss(s.duration)}</span>
      </div>
      <div className="transport">
        <button type="button" className="icon-btn" aria-label={t('repeat')} aria-pressed={s.repeat} onClick={() => useMusic.setState({ repeat: !s.repeat })}><Glyph name="repeat" /></button>
        <button type="button" className="icon-btn" aria-label={t('prev')} onClick={() => void music.prev()}><Glyph name="prev" /></button>
        <button type="button" className="icon-btn play" aria-label={playing ? t('pause') : t('play')} onClick={() => music.toggle()}><Glyph name={playing ? 'pause' : 'play'} size={24} /></button>
        <button type="button" className="icon-btn" aria-label={t('next')} onClick={() => void music.next()}><Glyph name="next" /></button>
        <button type="button" className="icon-btn" aria-label={muted ? t('unmute') : t('mute')} aria-pressed={muted} onClick={() => useSettings.getState().set({ muted: !muted })}><Glyph name={muted ? 'mute' : 'sound'} /></button>
      </div>
      <input className="vol" type="range" min={0} max={1} step={0.05} value={volume} aria-label={t('volume')} aria-valuetext={`${Math.round(volume * 100)} %`} onChange={(e) => useSettings.getState().set({ volume: Number(e.target.value) })} />
    </div>
  );
}
