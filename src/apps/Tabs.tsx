import type { ReactNode } from 'react';

export function Tabs({ id, value, onChange, tabs, children }: { id: string; value: string; onChange: (v: string) => void; tabs: [string, string][]; children: ReactNode }) {
  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = tabs.findIndex(([v]) => v === value);
    const next = tabs[(i + step + tabs.length) % tabs.length]![0];
    onChange(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  };
  return (
    <>
      <div className="tabs" role="tablist" onKeyDown={onKey}>
        {tabs.map(([v, label]) => (
          <button key={v} id={`${id}-tab-${v}`} type="button" role="tab" aria-selected={v === value} aria-controls={`${id}-panel`} tabIndex={v === value ? 0 : -1} onClick={() => onChange(v)}>
            {label}
          </button>
        ))}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${value}`} className="tabpanel">{children}</div>
    </>
  );
}
