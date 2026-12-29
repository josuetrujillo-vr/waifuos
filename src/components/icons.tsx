import type { AppId } from '../lib/wm';

/** Firma visual: un gato hecho con dos corchetes y un LED coral. */
export function CatMark({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false">
      <path d="M13.2 26.5H7V6.5l6.2 5.2M18.8 26.5H25V6.5l-6.2 5.2" stroke="currentColor" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="16" cy="19.2" r="2.7" fill="var(--coral, #FF86A2)" />
    </svg>
  );
}

const S = { stroke: '#F6F3FF', strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const body = '#2B3255';
const coral = '#FF86A2';
const mint = '#75E7D0';
const amber = '#FFD18C';

const art: Record<AppId, React.ReactNode> = {
  about: (
    <>
      <rect x="8" y="5" width="32" height="38" rx="5" fill={body} {...S} />
      <circle cx="24" cy="19" r="6.5" fill={amber} {...S} />
      <path d="M13.5 37c1.4-6 5.4-9 10.500-9s9.100 3 10.500 9" fill={coral} {...S} />
    </>
  ),
  projects: (
    <>
      <path d="M5 14a4 4 0 0 1 4-4h9l4 5h17a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" fill={body} {...S} />
      <path d="M26 15V8.500h11V15" fill={coral} {...S} />
      <path d="m18 24-4.500 4.500L18 33M30 24l4.500 4.500L30 33" {...S} fill="none" />
    </>
  ),
  experience: (
    <>
      <path d="M17 4l7 9 7-9" {...S} fill="none" />
      <rect x="9" y="13" width="30" height="30" rx="5" fill={body} {...S} />
      <path d="M21 18h6" {...S} />
      <rect x="14" y="24" width="9" height="11" rx="2" fill={mint} {...S} />
      <path d="M28 26h6M28 31h6" {...S} />
    </>
  ),
  skills: (
    <>
      <path d="M17 5v7M24 5v7M31 5v7M17 36v7M24 36v7M31 36v7M5 17h7M5 24h7M5 31h7M36 17h7M36 24h7M36 31h7" {...S} />
      <rect x="12" y="12" width="24" height="24" rx="4" fill={body} {...S} />
      <rect x="19" y="19" width="10" height="10" rx="2" fill={mint} {...S} />
    </>
  ),
  contact: (
    <>
      <rect x="5" y="11" width="38" height="27" rx="5" fill={body} {...S} />
      <path d="m7 14 17 13 17-13" {...S} fill="none" />
      <circle cx="38" cy="12" r="5" fill={coral} {...S} />
    </>
  ),
  resume: (
    <>
      <path d="M11 9a4 4 0 0 1 4-4h13l10 10v24a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4z" fill={body} {...S} />
      <path d="M28 5v7a3 3 0 0 0 3 3h7z" fill={amber} {...S} />
      <path d="M18 23h13M18 29h13M18 35h7" {...S} />
    </>
  ),
  music: (
    <>
      <rect x="4" y="10" width="40" height="28" rx="5" fill={body} {...S} />
      <rect x="10" y="16" width="28" height="12" rx="3" fill={coral} {...S} />
      <circle cx="17" cy="22" r="2.500" fill={body} {...S} />
      <circle cx="31" cy="22" r="2.500" fill={body} {...S} />
      <path d="m14 38 2.500-5h15l2.500 5" {...S} fill="none" />
    </>
  ),
  terminal: (
    <>
      <rect x="4" y="8" width="40" height="32" rx="5" fill={body} {...S} />
      <path d="M4 16h40" {...S} />
      <path d="m11 23 5 4.500-5 4.500" stroke={mint} strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M21 32h9" {...S} />
    </>
  ),
  assistant: (
    <>
      <path d="M12 38h24a3 3 0 0 0 3-3V11l-8 6H17l-8-6v24a3 3 0 0 0 3 3z" fill={body} {...S} />
      <path d="M5 28v-5C5 11 13 5 24 5s19 6 19 18v5" {...S} fill="none" />
      <rect x="3" y="24" width="7" height="12" rx="3" fill={amber} {...S} />
      <rect x="38" y="24" width="7" height="12" rx="3" fill={amber} {...S} />
      <circle cx="19" cy="26" r="1.800" fill="#F6F3FF" />
      <circle cx="29" cy="26" r="1.800" fill="#F6F3FF" />
      <circle cx="24" cy="31" r="1.800" fill={coral} />
    </>
  ),
};

export function AppIcon({ id, size = 42 }: { id: AppId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
      {art[id]}
    </svg>
  );
}

const glyphs = {
  close: 'M5 5l10 10M15 5L5 15',
  min: 'M4 14h12',
  max: 'M4.500 4.500h11v11h-11z',
  restore: 'M7 7V4h9v9h-3M4 7h9v9H4z',
  back: 'M12 4l-6 6 6 6M6 10h11',
  door: 'M5 17V3h8v14M3 17h14M10 10h.01M13 5l3 1.500V17',
  sound: 'M3 8v4h3l4 3.500v-11L6 8zM13 7.500a4 4 0 0 1 0 5M15.500 5a7.500 7.500 0 0 1 0 10',
  mute: 'M3 8v4h3l4 3.500v-11L6 8zM13 8l4 4M17 8l-4 4',
  gear: 'M10 7.200a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600zM10 2.500v2M10 15.500v2M2.500 10h2M15.500 10h2M4.700 4.700l1.400 1.400M13.900 13.900l1.400 1.400M15.300 4.700l-1.400 1.400M6.100 13.900l-1.400 1.400',
  search: 'M8.500 3.500a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM12.200 12.200L17 17',
  power: 'M10 3v7M6 5.200a6.500 6.500 0 1 0 8 0',
  play: 'M6 4l10 6-10 6z',
  pause: 'M6 4h3v12H6zM11.500 4h3v12h-3z',
  prev: 'M15 4L7 10l8 6zM5 4v12',
  next: 'M5 4l8 6-8 6zM15 4v12',
  repeat: 'M4 9V8a3 3 0 0 1 3-3h9M13 2l3 3-3 3M16 11v1a3 3 0 0 1-3 3H4M7 18l-3-3 3-3',
  menu: 'M10 4.500h.01M10 10h.01M10 15.500h.01',
  out: 'M8 5H5v10h10v-3M11 4h5v5M16 4l-7 7',
  apps: 'M4 4h4v4H4zM12 4h4v4h-4zM4 12h4v4H4zM12 12h4v4h-4z',
  list: 'M4 5h12M4 10h12M4 15h12',
  view: 'M10 4a6 6 0 1 1-5.600 3.800M4 3.500V8h4.500',
  plus: 'M10 4v12M4 10h12',
  minus: 'M4 10h12',
  lines: 'M5 3.500h10v13H5zM7.500 7h5M7.500 10h5M7.500 13h3',
} as const;
export type GlyphName = keyof typeof glyphs;
const filled = new Set<GlyphName>(['play', 'pause', 'prev', 'next']);

export function Glyph({ name, size = 20 }: { name: GlyphName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill={filled.has(name) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={name === 'menu' ? 3 : 1.700} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={glyphs[name]} />
    </svg>
  );
}
