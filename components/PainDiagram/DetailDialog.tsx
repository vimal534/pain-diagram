import { useRef, type KeyboardEvent } from 'react';
import type { PainArea } from '../../types/pain';
import Modal from './Modal';
import Checkbox from './Checkbox';
import { RegionThumbnail } from './BodyFigure';
import { LOCS, TYPES, WHOLE, findRegion, missingOf, severityOf, spans } from './model';
import { colors, radius, severityColor, shadow } from './tokens';

export type Draft = PainArea & { isNew: boolean };

interface Props {
  draft: Draft;
  attempted: boolean;
  onChange: (update: (d: Draft) => Draft) => void;
  onSave: () => void;
  onCancel: () => void;
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const blurOnEnter = (e: KeyboardEvent<HTMLInputElement>) => {
  if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
};

function TextField({ value, onChange, label, placeholder }: { value: string; onChange: (v: string) => void; label: string; placeholder: string }) {
  return (
    <input
      className="pd-text-input"
      value={value}
      onChange={e => onChange(e.target.value)}
      autoFocus
      enterKeyHint="done"
      onKeyDown={blurOnEnter}
      placeholder={placeholder}
      aria-label={label}
      style={{
        height: 48, width: '100%', borderRadius: radius.control, border: `1.5px solid ${colors.borderInput}`, padding: '0 14px',
        fontSize: 16, fontFamily: 'inherit', color: colors.text, outline: 'none', background: colors.surface,
      }}
    />
  );
}

function SectionTitle({ title, required }: { title: string; required?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
      <span style={{ fontSize: 15, fontWeight: 700 }}>
        {title}{required && <> <span aria-hidden="true" style={{ color: colors.error }}>*</span></>}
      </span>
      <span style={{ fontSize: 13, color: colors.textMuted }}>Select all that apply</span>
    </div>
  );
}

const FieldError = ({ children }: { children: string }) => <div style={{ fontSize: 13, color: colors.error }}>{children}</div>;

export default function DetailDialog({ draft: d, attempted, onChange, onSave, onCancel }: Props) {
  const scrollBox = useRef<HTMLDivElement>(null);
  const severityBox = useRef<HTMLDivElement>(null);

  const miss = missingOf(d);
  const region = findRegion(d.id);
  const locOptions = LOCS[d.view][region.key];
  const locMissing = miss.includes('location') || miss.includes('which toes') || miss.includes('description of the location');
  const otherMissing = d.types.includes('Other') && !d.other.trim();

  const toggleLoc = (l: string) => onChange(x => {
    const locs = x.locs.includes(l)
      ? x.locs.filter(y => y !== l)
      : WHOLE.includes(l) ? [l] : [...x.locs.filter(y => !WHOLE.includes(y)), l];
    return { ...x, locs };
  });

  // After the first pain type is picked, bring the severity slider into view if it's below the fold.
  const revealSeverity = () => setTimeout(() => {
    const box = scrollBox.current, sec = severityBox.current;
    if (!box || !sec) return;
    const bb = box.getBoundingClientRect(), sb = sec.getBoundingClientRect();
    if (sb.bottom <= bb.bottom - 8) return;
    const target = box.scrollTop + (sb.bottom - bb.bottom) + 16;
    box.scrollTo({ top: Math.min(target, box.scrollTop + (sb.top - bb.top) - 16), behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, 60);

  const toggleType = (t: string) => {
    const first = !d.types.length && t !== 'Other';
    onChange(x => ({ ...x, types: x.types.includes(t) ? x.types.filter(y => y !== t) : [...x.types, t] }));
    if (first) revealSeverity();
  };

  const setScore = (value: string) => {
    const n = Number(value);
    onChange(x => ({ ...x, score: n, severity: severityOf(n) }));
  };

  const hasScore = d.score != null;
  const pct = hasScore ? `${d.score! * 10}%` : '0%';

  return (
    <Modal label={d.label} onClose={onCancel} overlayPadding="16px 10px"
      panelStyle={{ maxHeight: '100%', borderRadius: radius.dialog, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '14px 8px 14px 16px', borderBottom: `1px solid ${colors.divider}` }}>
        <div style={{ width: 64, height: 64, flex: 'none', border: `1px solid ${colors.borderCard}`, borderRadius: radius.card, background: colors.surfaceSubtle, overflow: 'hidden' }}>
          <RegionThumbnail regionId={d.id} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 19, fontWeight: 500 }}>{d.label}</div>
          <div style={{ fontSize: 13, color: colors.textMuted, marginTop: 2 }}>
            {spans(d) ? 'Marked on the front and back of the body' : 'Tell us more about this pain area'}
          </div>
        </div>
        <button type="button" onClick={onCancel} aria-label="Close"
          style={{ width: 44, height: 44, border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: colors.textBody, alignSelf: 'flex-start' }}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
      </div>

      <div ref={scrollBox} style={{ overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <SectionTitle title="Where exactly?" required />
          <div role="group" aria-label="Where exactly? Required. Select all that apply." style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {locOptions.map(l => (
              <Checkbox key={l} checked={d.locs.includes(l)} invalid={attempted && !d.locs.length} onToggle={() => toggleLoc(l)}>{l}</Checkbox>
            ))}
          </div>
          {d.locs.includes('Toes') && (
            <TextField value={d.toes} onChange={v => onChange(x => ({ ...x, toes: v }))} label="Which toes hurt" placeholder="Which toes? For example, second toe" />
          )}
          {d.locs.includes('Other') && (
            <TextField value={d.locOther} onChange={v => onChange(x => ({ ...x, locOther: v }))} label="Describe where it hurts" placeholder="Describe where it hurts" />
          )}
          {attempted && locMissing && (
            <FieldError>{miss.includes('location') ? 'Choose where the pain is.' : miss.includes('which toes') ? 'Say which toes hurt.' : 'Describe where it hurts.'}</FieldError>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <SectionTitle title="What does the pain feel like?" required />
          <div role="group" aria-label="What does the pain feel like? Required. Select all that apply." style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {TYPES.map(t => (
              <Checkbox key={t} checked={d.types.includes(t)} invalid={attempted && !d.types.length} onToggle={() => toggleType(t)}>{t}</Checkbox>
            ))}
          </div>
          {d.types.includes('Other') && (
            <TextField value={d.other} onChange={v => onChange(x => ({ ...x, other: v }))} label="Describe other pain feeling" placeholder="Describe the feeling" />
          )}
          {attempted && (miss.includes('pain type') || otherMissing) && (
            <FieldError>{otherMissing ? 'Describe what “Other” feels like.' : 'Choose at least one.'}</FieldError>
          )}
        </div>

        <div ref={severityBox} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>
            How bad is the pain right now? <span style={{ fontWeight: 400, color: colors.textMuted }}>(optional)</span>
          </span>
          <div aria-live="polite" style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 10, minHeight: 48, paddingTop: 4 }}>
            {hasScore ? (
              <>
                <span style={{ fontSize: 40, fontWeight: 500, lineHeight: 1, color: colors.text }}>{d.score}</span>
                <span style={{ fontSize: 20, fontWeight: 500, color: colors.text }}>{d.score === 0 ? 'No pain' : d.severity}</span>
              </>
            ) : (
              <span style={{ fontSize: 15, color: colors.textMuted, alignSelf: 'center' }}>Tap or drag the slider to rate</span>
            )}
          </div>
          <div style={{ padding: '0 14px' }}>
            <div className="pd-slider" style={{ position: 'relative', height: 32 }}>
              <div style={{ position: 'absolute', left: 0, right: 0, top: 13, height: 6, borderRadius: 3, background: colors.sliderTrack }} />
              <div style={{ position: 'absolute', left: 0, top: 13, height: 6, borderRadius: 3, width: pct, background: d.severity ? severityColor[d.severity] : colors.sliderTrack, transition: 'background .15s' }} />
              {hasScore && (
                <div className="pd-thumb" style={{ position: 'absolute', top: 2, left: pct, width: 28, height: 28, marginLeft: -14, borderRadius: 14, background: colors.surface, border: `1px solid ${colors.sliderThumbBorder}`, boxShadow: shadow.thumb, pointerEvents: 'none' }} />
              )}
              <input
                type="range" min={0} max={10} step={1}
                value={d.score ?? 0}
                onChange={e => setScore(e.target.value)}
                onClick={e => setScore(e.currentTarget.value)}
                aria-label="How bad is the pain right now, 0 to 10"
                aria-valuetext={hasScore ? `${d.score} out of 10, ${d.score === 0 ? 'No pain' : d.severity}` : 'Not rated'}
                style={{ position: 'absolute', top: 0, left: -14, width: 'calc(100% + 28px)', height: 32, margin: 0, opacity: 0, cursor: 'pointer' }}
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: colors.textMuted }}>
            <span>0 · No pain</span><span>10 · Worst possible</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12, padding: '12px 16px 16px', borderTop: `1px solid ${colors.divider}` }}>
        <button type="button" onClick={onCancel}
          style={{ height: 52, borderRadius: radius.control, border: `1.5px solid ${colors.borderInput}`, background: colors.surface, color: colors.text, fontSize: 16, cursor: 'pointer' }}>
          Cancel
        </button>
        <button type="button" className="pd-primary" onClick={onSave}
          style={{ height: 52, borderRadius: radius.control, border: 0, background: colors.primary, color: '#fff', fontSize: 16, fontWeight: 500, cursor: 'pointer' }}>
          {d.isNew ? 'Add pain area' : 'Save changes'}
        </button>
      </div>
    </Modal>
  );
}
