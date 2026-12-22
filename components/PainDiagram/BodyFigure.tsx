import { useEffect, useState } from 'react';
import type { PainArea, View } from '../../types/pain';
import { REGIONS, areaFor, badgesFor, findRegion } from './model';
import { colors, font } from './tokens';

export const FULL_VIEWBOX = '150 50 720 1430';
// The same figure with less margin, for the screen.
const SCREEN_VIEWBOX = '150 64 720 1368';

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

  const badges = badgesFor(view, areas);

  return (
    <svg viewBox={SCREEN_VIEWBOX} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: 'block' }}>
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
