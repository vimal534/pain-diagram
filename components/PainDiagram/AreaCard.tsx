import type { PainArea } from '../../types/pain';
import { isComplete, spans, typeText } from './model';
import { colors, radius } from './tokens';

interface Props {
  area: PainArea;
  n: number;
  onEdit: () => void;
  onRemove: () => void;
}

const iconButton = {
  width: 40, height: 40, border: 0, borderRadius: radius.control, background: colors.surfaceMuted, color: colors.text,
  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
} as const;

/** One row of "Your Pain Areas". */
export default function AreaCard({ area: a, n, onEdit, onRemove }: Props) {
  const types = typeText(a);
  const severity = a.severity
    ? a.score != null ? `${a.score}/10 ${a.score === 0 ? 'No pain' : a.severity}` : a.severity
    : 'Not rated';
  const viewTag = spans(a) ? 'Front + back' : a.view === 'front' ? 'Front' : 'Back';

  return (
    <li style={{
      listStyle: 'none', border: `1.5px solid ${colors.borderListCard}`, borderLeft: `6px solid ${colors.borderListCard}`, background: colors.surface,
      borderRadius: radius.card, padding: '14px 12px 14px 14px', display: 'flex', flexDirection: 'column', gap: 10,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div aria-hidden="true" style={{ width: 24, height: 24, flex: 'none', borderRadius: 12, background: colors.bodySelected, color: '#fff', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{n}</div>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 16, fontWeight: 500, color: colors.text }}>{a.label}</span>
          <span style={{ fontSize: 12, fontWeight: 500, color: colors.text, background: colors.surfaceMuted, borderRadius: 10, padding: '3px 9px' }}>{viewTag}</span>
        </div>
        <div style={{ display: 'flex', gap: 6, flex: 'none' }}>
          <button type="button" className="pd-icon" onClick={onEdit} aria-label={'Edit ' + a.label} style={iconButton}>
            <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M11.5 3.5l3 3L6 15H3v-3l8.5-8.5z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
          </button>
          <button type="button" className="pd-icon-danger" onClick={onRemove} aria-label={'Remove ' + a.label} style={iconButton}>
            <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3 5h12M7 5V3h4v2M5 5l.7 10h6.6L13 5" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" /></svg>
          </button>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 14, lineHeight: 1.45, color: colors.textBody }}>
        <div><span style={{ fontWeight: 700, color: colors.text }}>Pain type: </span><span style={{ color: types ? colors.textBody : colors.error }}>{types || 'Not answered yet'}</span></div>
        <div><span style={{ fontWeight: 700, color: colors.text }}>Severity: </span><span>{severity}</span></div>
      </div>
      {!isComplete(a) && (
        <button type="button" onClick={onEdit}
          style={{ alignSelf: 'flex-start', height: 44, padding: '0 16px', borderRadius: radius.control, border: `1px solid ${colors.borderInput}`, background: colors.surface, color: colors.text, fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>
          Finish details
        </button>
      )}
    </li>
  );
}
