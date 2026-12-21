import { useEffect, useState } from 'react';
import type { PainArea, View } from '../../types/pain';
import { REGIONS, areaFor, findRegion, spans, twinId } from './model';
import { colors, font } from './tokens';

const FULL_VIEWBOX = '150 50 720 1430';

// Whether the patient's last input was the keyboard (Tab, arrows, Enter) rather than touch or mouse.
let usingKeyboard = false;
let listening = false;
function useInputModality() {
  useEffect(() => {
    if (listening) return;
    listening = true;
    document.addEventListener('keydown', e => { if (!e.metaKey && !e.altKey && !e.ctrlKey) usingKeyboard = true; }, true);
    document.addEventListener('pointerdown', () => { usingKeyboard = false; }, true);
  }, []);
}

interface Props {
  view: View;
  areas: PainArea[];
  /** The limit is reached: parts not yet marked fade and can't be added. */
  locked?: boolean;
  onTap: (regionId: string) => void;
  /** Called with the region under the pointer or keyboard focus, or null. */
  onHint: (regionId: string | null) => void;
}

/** The tappable body map. Marked areas fill blue and carry their list number. */
export default function BodyFigure({ view, areas, locked = false, onTap, onHint }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  useInputModality();

  const hint = (id: string | null) => { setHover(id); onHint(id); };

  const regions = REGIONS[view];
  const focusRegion = focusId ? findRegion(focusId) : null;

  // Number badges: an area marked on the other view shows here too when it spans both sides.
  const badges = areas.flatMap((a, i) => {
    let rid = a.id;
    if (a.view !== view) {
      if (!spans(a) || areas.some(b => b.id === twinId(a.id))) return [];
      rid = twinId(a.id);
    }
    const r = findRegion(rid);
    return [{ key: a.id, n: i + 1, cx: r.cx, cy: r.cy }];
  });

  return (
    <svg viewBox={FULL_VIEWBOX} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: 'block' }}>
      {regions.map(r => {
        const idx = areaFor(areas, r.id);
        const off = locked && idx < 0;
        const fill = idx >= 0 ? colors.bodySelected : hover === r.id && !off ? colors.bodyHover : colors.bodyBase;
        return (
          <g
            key={r.id}
            role="button"
            tabIndex={0}
            aria-label={r.label + (idx >= 0 ? ', marked as pain area ' + (idx + 1) : '')}
            aria-disabled={off || undefined}
            fill={fill}
            style={{ cursor: off ? 'not-allowed' : 'pointer', outline: 'none', opacity: off ? 0.45 : 1, transition: 'fill .15s, opacity .2s' }}
            onClick={() => onTap(r.id)}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(r.id); } }}
            // Hover is for a real mouse; a tap shouldn't leave a hover state behind.
            onPointerEnter={e => { if (e.pointerType === 'mouse' && !off) hint(r.id); }}
            onPointerLeave={e => { if (e.pointerType === 'mouse') hint(null); }}
            // Only keyboard focus shows the outline and name. Focus that comes back after a tapped
            // dialog closes stays invisible.
            onFocus={() => { if (usingKeyboard) { hint(r.id); setFocusId(r.id); } }}
            onBlur={() => { hint(null); setFocusId(null); }}
          >
            {r.paths.map((d, j) => <path key={j} d={d} />)}
          </g>
        );
      })}
      {focusRegion && focusRegion.view === view && (
        <g fill="none" stroke={colors.text} strokeWidth={12} strokeLinejoin="round" style={{ pointerEvents: 'none' }} aria-hidden="true">
          {focusRegion.paths.map((d, j) => <path key={j} d={d} />)}
        </g>
      )}
      {badges.map(b => (
        <g key={'b' + b.key} style={{ pointerEvents: 'none' }} aria-hidden="true">
          <circle cx={b.cx} cy={b.cy} r={34} fill="#fff" />
          <text x={b.cx} y={b.cy + 15} textAnchor="middle" fontSize={42} fontWeight={700} fontFamily={font.family} fill={colors.text}>{b.n}</text>
        </g>
      ))}
    </svg>
  );
}

// ─── Thumbnail ────────────────────────────────────────────────────────────────

const bboxCache: Record<string, { x: number; y: number; w: number; h: number }> = {};

function bboxOf(id: string) {
  if (bboxCache[id]) return bboxCache[id];
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('style', 'position:absolute;left:-9999px;top:0;width:10px;height:10px');
  const g = document.createElementNS(ns, 'g');
  findRegion(id).paths.forEach(d => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); g.appendChild(p); });
  svg.appendChild(g);
  document.body.appendChild(svg);
  const b = g.getBBox();
  svg.remove();
  return (bboxCache[id] = { x: b.x, y: b.y, w: b.width, h: b.height });
}

/** Close-up of one region, highlighted, for the detail dialog header. */
export function RegionThumbnail({ regionId }: { regionId: string }) {
  const r = findRegion(regionId);
  const b = bboxOf(regionId);
  const s = Math.max(b.w, b.h) * 1.35 + 30;
  const vb = `${b.x + b.w / 2 - s / 2} ${b.y + b.h / 2 - s / 2} ${s} ${s}`;
  return (
    <svg viewBox={vb} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: 'block' }} aria-hidden="true">
      {REGIONS[r.view].map(x => (
        <g key={x.id} fill={x.id === regionId ? colors.bodySelected : colors.bodyBase}>
          {x.paths.map((d, j) => <path key={j} d={d} />)}
        </g>
      ))}
    </svg>
  );
}
