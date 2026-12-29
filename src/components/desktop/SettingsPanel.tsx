import { useCallback, useRef } from 'react';
import { useDismiss } from '../../lib/hooks';
import { useSettings, useT, useUi } from '../../lib/store';
import type { Settings } from '../../lib/settings';

export function Toggle({ k, label }: { k: { [P in keyof Settings]: Settings[P] extends boolean ? P : never }[keyof Settings]; label: string }) {
  const on = useSettings((s) => s[k]);
  return (
    <label className="set-row">
      <span>{label}</span>
      <input type="checkbox" role="switch" className="switch" checked={on} onChange={(e) => useSettings.getState().set({ [k]: e.target.checked })} />
    </label>
  );
}
export function Range({ k, label }: { k: 'volume' | 'ambientVolume'; label: string }) {
  const v = useSettings((s) => s[k]);
  return (
    <label className="set-row">
      <span>{label}</span>
      <input type="range" min={0} max={1} step={0.05} value={v} aria-valuetext={`${Math.round(v * 100)} %`} onChange={(e) => useSettings.getState().set({ [k]: Number(e.target.value) })} />
    </label>
  );
}
function Choice<K extends keyof Settings>({ k, label, options }: { k: K; label: string; options: [Settings[K], string][] }) {
  const v = useSettings((s) => s[k]);
  return (
    <label className="set-row">
      <span>{label}</span>
      <select value={String(v)} onChange={(e) => useSettings.getState().set({ [k]: e.target.value } as Partial<Settings>)}>
        {options.map(([o, text]) => (
          <option key={String(o)} value={String(o)}>{text}</option>
        ))}
      </select>
    </label>
  );
}

export function SettingsPanel({ trigger = '#settings-button', room = false }: { trigger?: string; room?: boolean }) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const cat = useSettings((s) => s.catWallpaper);
  const storageOk = useSettings((s) => s.storageOk);
  const close = useCallback(() => useUi.getState().set({ settingsOpen: false }), []);
  useDismiss(true, close, ref, trigger);
  return (
    <div ref={ref} className="panel settings" role="dialog" aria-label={t('settings')} data-transient data-room={room || undefined}>
      <Choice k="lang" label={t('language')} options={[['es', 'Español'], ['en', 'English']]} />
      <Choice k="theme" label={t('theme')} options={[['dark', t('dark')], ['light', t('light')]]} />
      <Choice k="motion" label={t('motion')} options={[['auto', t('motionAuto')], ['full', t('motionFull')], ['reduced', t('motionReduced')]]} />
      <Choice k="quality" label={t('quality')} options={[['auto', t('qAuto')], ['high', t('qHigh')], ['low', t('qLow')]]} />
      {cat && <Choice k="wallpaper" label={t('wallpaper')} options={[['studio', t('wpStudio')], ['cat', t('wpCat')]]} />}
      <hr />
      <Toggle k="contrast" label={t('contrast')} />
      <Toggle k="largeText" label={t('largeText')} />
      <Toggle k="backgroundPaused" label={t('pauseBg')} />
      <Toggle k="suggestions" label={t('suggestions')} />
      <Toggle k="reactions" label={t('reactions')} />
      <hr />
      <Toggle k="muted" label={t('muteAll')} />
      <Range k="volume" label={t('musicVolume')} />
      <Toggle k="ambient" label={t('ambientSound')} />
      <Range k="ambientVolume" label={t('ambientVolume')} />
      {!storageOk && <p className="note" role="status">{t('storageFail')}</p>}
    </div>
  );
}
