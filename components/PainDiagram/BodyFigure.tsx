import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { PainArea, View } from '../../types/pain';
import { REGIONS, areaFor, badgesFor, findRegion } from './model';
import { colors, font } from './tokens';

export const FULL_VIEWBOX = '150 50 720 1430';
// The same figure with less margin, for the screen.
const SCREEN_VIEWBOX = '150 64 720 1368';

// Whether the patient is moving around with the keyboard. Only the keys that move focus count, so typing
// or a screenshot shortcut doesn't; any mouse or touch input ends it.
const MOVE_KEYS = ['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
let usingKeyboard = false;

/** Tracks the above, and calls `onPointer` when the mouse or a finger takes over. */
function useInputModality(onPointer: () => void) {
  const pointer = useRef(onPointer);
  pointer.current = onPointer;
  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => { if (!e.metaKey && !e.altKey && !e.ctrlKey && MOVE_KEYS.includes(e.key)) usingKeyboard = true; };
    const point = () => { if (usingKeyboard) { usingKeyboard = false; pointer.current(); } };
    document.addEventListener('keydown', key, true);
    document.addEventListener('pointerdown', point, true);
    document.addEventListener('pointermove', point, true);
    return () => {
      document.removeEventListener('keydown', key, true);
      document.removeEventListener('pointerdown', point, true);
      document.removeEventListener('pointermove', point, true);
    };
  }, []);
}

// How far outside a body part a tap still counts, in screen pixels. Hands and feet are only
// about 16px wide on small phones; a tap beside them goes to the nearest part.
const NEAR = 20;

/** The body part closest to a point that missed the figure, or null when none is near. */
function nearestRegion(svg: SVGSVGElement, clientX: number, clientY: number): string | null {
  let best: string | null = null;
  let min = NEAR;
  svg.querySelectorAll<SVGGElement>('g[data-region]').forEach(g => {
    const m = g.getScreenCTM();
    if (!m) return;
    g.querySelectorAll('path').forEach(p => {
      const len = p.getTotalLength();
      const steps = Math.max(24, Math.ceil(len / 16));
      for (let i = 0; i <= steps; i++) {
        const q = p.getPointAtLength((len * i) / steps).matrixTransform(m);
        const d = Math.hypot(q.x - clientX, q.y - clientY);
        if (d < min) { min = d; best = g.dataset.region!; }
      }
    });
  });
  return best;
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
  useInputModality(() => setFocusId(null));

  const hint = (id: string | null) => { setHover(id); onHint(id); };

  const regions = REGIONS[view];
  const onMiss = (e: MouseEvent<SVGSVGElement>) => {
    if (e.target !== e.currentTarget) return;
    const id = nearestRegion(e.currentTarget, e.clientX, e.clientY);
    if (id) onTap(id);
  };
  const focusRegion = focusId ? findRegion(focusId) : null;

  const badges = badgesFor(view, areas);

  return (
    <svg onClick={onMiss} viewBox={SCREEN_VIEWBOX} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: 'block' }}>
      {regions.map(r => {
        const idx = areaFor(areas, r.id);
        const off = locked && idx < 0;
        const fill = idx >= 0 ? colors.bodySelected : hover === r.id && !off ? colors.bodyHover : colors.bodyBase;
        return (
          <g
            key={r.id}
            data-region={r.id}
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
          <circle cx={b.cx} cy={b.cy} r={28} fill="#fff" />
          <text x={b.cx} y={b.cy + 13} textAnchor="middle" fontSize={36} fontWeight={700} fontFamily={font.family} fill={colors.text}>{b.n}</text>
        </g>
      ))}
    </svg>
  );
}

// ─── Thumbnail ────────────────────────────────────────────────────────────────

/** The whole figure with one region highlighted, for the detail sheet header. */
export function RegionThumbnail({ regionId }: { regionId: string }) {
  const r = findRegion(regionId);
  return (
    <svg viewBox={FULL_VIEWBOX} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: 'block' }} aria-hidden="true">
      {REGIONS[r.view].map(x => (
        <g key={x.id} fill={x.id === regionId ? colors.bodySelected : colors.bodyBase}>
          {x.paths.map((d, j) => <path key={j} d={d} />)}
        </g>
      ))}
    </svg>
  );
}
