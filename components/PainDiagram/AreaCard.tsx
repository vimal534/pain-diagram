import type { PainArea } from '../../types/pain';
import { isComplete, severityText, typeText } from './model';
import { colors, radius } from './tokens';

interface Props {
  area: PainArea;
  n: number;
  onEdit: () => void;
  onRemove: () => void;
}

const iconButton = {
  width: 40, height: 40, border: 0, borderRadius: 6, background: colors.surfaceMuted, color: colors.text,
  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
} as const;

/** One row of "Your Pain Areas". */
export default function AreaCard({ area: a, n, onEdit, onRemove }: Props) {
  const types = typeText(a);

  return (
    <li style={{
      listStyle: 'none', border: `1px solid ${colors.borderListCard}`, borderLeft: `6px solid ${colors.borderListCard}`, background: colors.surface,
      borderRadius: 4, padding: '14px 12px 14px 14px', display: 'flex', alignItems: 'flex-start', gap: 10,
    }}>
      <div aria-hidden="true" style={{ width: 24, height: 24, flex: 'none', borderRadius: 12, background: colors.primary, color: '#fff', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{n}</div>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', fontSize: 13, lineHeight: 1.5, color: colors.text, overflowWrap: 'anywhere' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
          <span style={{ fontSize: 14, fontWeight: 700 }}>{a.label}</span>
          {/* The view the patient marked it on. */}
          <span style={{ fontSize: 11, lineHeight: '18px', background: colors.surfaceMuted, borderRadius: 9, padding: '0 8px' }}>{a.view === 'front' ? 'Front' : 'Back'}</span>
        </div>
        <div><strong style={{ fontWeight: 700 }}>Severity:</strong> {severityText(a)}</div>
        <div><strong style={{ fontWeight: 700 }}>Pain type:</strong> <span style={{ color: types ? undefined : colors.error }}>{types || 'Not answered yet'}</span></div>
        {!isComplete(a) && (
          <button type="button" onClick={onEdit}
            style={{ alignSelf: 'flex-start', marginTop: 10, height: 44, padding: '0 16px', borderRadius: radius.control, border: `1px solid ${colors.borderInput}`, background: colors.surface, color: colors.text, fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>
            Finish details
          </button>
        )}
      </div>
      <div style={{ display: 'flex', gap: 8, flex: 'none' }}>
        <button type="button" className="pd-icon pd-hit" onClick={onEdit} aria-label={'Edit ' + a.label} style={iconButton}>
          <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2.8l2.6 2.6L6 14l-3.6 1L3.4 11.4z" /><path d="M10 15.5h6" /></svg>
        </button>
        <button type="button" className="pd-icon-danger pd-hit" onClick={onRemove} aria-label={'Remove ' + a.label} style={iconButton}>
          <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 4.5h13M6.5 4.5v-2h5v2M4 4.5V15a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.5M7.3 8v4.5M10.7 8v4.5" /></svg>
        </button>
      </div>
    </li>
  );
}
