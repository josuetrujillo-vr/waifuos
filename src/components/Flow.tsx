import type { Flow, Lang } from '../content/types';

const W = 104;
const H = 40;
/** Esquema del flujo real de un proyecto. También se usa en la vista rápida. */
export function FlowDiagram({ flow, lang, id }: { flow: Flow; lang: Lang; id: string }) {
  const by = new Map(flow.nodes.map((n) => [n.id, n]));
  return (
    <svg className="flow" viewBox="0 0 470 205" role="img" aria-label={flow.alt[lang]}>
      <defs>
        <marker id={`arrow-${id}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M1 1l6 3-6 3" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </marker>
      </defs>
      {flow.edges.map((e) => {
        const a = by.get(e.from)!;
        const b = by.get(e.to)!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        // Recorta la línea en el borde de cada caja.
        const cut = (sx: number, sy: number) => Math.min(sx ? (W / 2 + 4) / Math.abs(sx) : Infinity, sy ? (H / 2 + 4) / Math.abs(sy) : Infinity);
        const k = cut(dx, dy);
        return <line key={`${e.from}-${e.to}`} x1={a.x + dx * k} y1={a.y + dy * k} x2={b.x - dx * k} y2={b.y - dy * k} className="flow-edge" markerEnd={`url(#arrow-${id})`} />;
      })}
      {flow.nodes.map((n) => {
        const words = n.label[lang].split(' ');
        const half = n.label[lang].length > 13 ? Math.ceil(words.length / 2) : words.length;
        const lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')].filter(Boolean);
        return (
          <g key={n.id} className="flow-node" data-tone={n.tone}>
            <rect x={n.x - W / 2} y={n.y - H / 2} width={W} height={H} rx="8" />
            {lines.map((line, i) => <text key={line} x={n.x} y={n.y + 4.500 + (i - (lines.length - 1) / 2) * 14} textAnchor="middle">{line}</text>)}
          </g>
        );
      })}
    </svg>
  );
}
