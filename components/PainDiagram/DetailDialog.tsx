import { useRef, type KeyboardEvent } from 'react';
import type { PainArea } from '../../types/pain';
import Modal from './Modal';
import Checkbox from './Checkbox';
import { RegionThumbnail } from './BodyFigure';
import { LOCS, TYPES, WHOLE, findRegion, missingOf, severityOf } from './model';
import { colors, radius, severityColor, shadow } from './tokens';

export type Draft = PainArea & { isNew: boolean };

interface Props {
  draft: Draft;
  attempted: boolean;
  onChange: (update: (d: Draft) => Draft) => void;
  onSave: () => void;
  onCancel: () => void;
}

const THUMB = 26;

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
        height: 48, width: '100%', borderRadius: radius.field, border: `1.5px solid ${colors.borderInput}`, padding: '0 14px',
        fontSize: 16, fontFamily: 'inherit', color: colors.text, outline: 'none', background: colors.surface,
      }}
    />
  );
}

function SectionTitle({ title, multiple }: { title: string; multiple?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', lineHeight: '18px' }}>
      <span style={{ fontSize: 14, fontWeight: 700 }}>
        {title} <span aria-hidden="true" style={{ color: severityColor.Severe }}>*</span>
      </span>
      {multiple && <span style={{ fontSize: 12.5, color: colors.textMuted }}>Select all that apply</span>}
    </div>
  );
}

const FieldError = ({ children }: { children: string }) => <div data-field-error style={{ fontSize: 13, color: colors.error }}>{children}</div>;

export default function DetailDialog({ draft: d, attempted, onChange, onSave, onCancel }: Props) {
  const scrollBox = useRef<HTMLDivElement>(null);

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

  const toggleType = (t: string) =>
    onChange(x => ({ ...x, types: x.types.includes(t) ? x.types.filter(y => y !== t) : [...x.types, t] }));

  // The button stays tappable while answers are missing, so it can say which ones and scroll to the first.
  const complete = !miss.length;
  const save = () => {
    onSave();
    if (!complete) setTimeout(() => scrollBox.current?.querySelector('[data-field-error]')?.scrollIntoView({ block: 'center' }), 60);
  };

  const setScore = (value: string) => {
    const n = Number(value);
    onChange(x => ({ ...x, score: n, severity: severityOf(n) }));
  };

  const hasScore = d.score != null;
  // The thumb travels inside the track, from 1 at the left end to 10 at the right.
  const at = hasScore ? (d.score! - 1) / 9 : 0;
  const thumbLeft = `calc((100% - ${THUMB}px) * ${at})`;

  return (
    <Modal label={d.label} onClose={onCancel} sheet overlayPadding="24px 0 0"
      panelStyle={{ maxHeight: '100%', borderRadius: `${radius.dialog}px ${radius.dialog}px 0 0`, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div aria-hidden="true" style={{ position: 'absolute', top: 8, left: '50%', width: 42, height: 4, marginLeft: -21, borderRadius: 2, background: colors.grabber }} />
      <div style={{ flex: 'none', display: 'flex', gap: 12, alignItems: 'center', padding: '26px 16px 14px', borderBottom: `1px solid ${colors.divider}` }}>
        <div style={{ width: 28, height: 52, padding: 2, flex: 'none', border: `1px solid ${colors.borderControl}`, borderRadius: 6, background: colors.surface }}>
          <RegionThumbnail regionId={d.id} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 16, lineHeight: '20px', fontWeight: 700 }}>{d.label}</div>
          <div style={{ fontSize: 12.5, lineHeight: '18px', color: colors.textMuted, marginTop: 1 }}>Tell us more about this pain area</div>
        </div>
        <button type="button" className="pd-icon pd-hit" onClick={onCancel} aria-label="Close"
          style={{ width: 40, height: 40, flex: 'none', border: 0, borderRadius: 6, background: colors.surfaceMuted, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: colors.text }}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.2 1.2l7.6 7.6M8.8 1.2L1.2 8.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
      </div>

      <div ref={scrollBox} className="pd-scroll" style={{ minHeight: 0, overflowY: 'auto', padding: '20px 16px 28px', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <SectionTitle title="Where exactly?" multiple />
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
          <SectionTitle title="How bad is the pain right now?" />
          <div aria-live="polite" style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 8, height: 24, lineHeight: '24px', marginTop: 1, fontSize: 14 }}>
            {hasScore ? (
              <><span style={{ fontSize: 18, fontWeight: 700 }}>{d.score}</span><span>{d.severity}</span></>
            ) : (
              <span style={{ fontSize: 13, color: colors.textMuted }}>Move the slider</span>
            )}
          </div>
          <div className="pd-slider" style={{ position: 'relative', height: 44, marginTop: -12 }}>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 18, height: 8, borderRadius: 4, background: colors.sliderTrack }} />
            {hasScore && (
              <div style={{ position: 'absolute', left: 0, top: 18, height: 8, borderRadius: 4, width: `calc(${thumbLeft} + ${THUMB / 2}px)`, background: severityColor[d.severity!], transition: 'background .15s' }} />
            )}
            <div className="pd-thumb" style={{ position: 'absolute', top: 9, left: thumbLeft, width: THUMB, height: THUMB, borderRadius: THUMB / 2, background: colors.surface, border: `1px solid ${colors.thumbBorder}`, boxShadow: shadow.thumb, pointerEvents: 'none' }} />
            <input
              type="range" min={1} max={10} step={1}
              value={d.score ?? 1}
              onChange={e => setScore(e.target.value)}
              // The slider already rests on 1, so choosing 1 first changes nothing: record it from the tap or key.
              onClick={e => setScore(e.currentTarget.value)}
              onKeyDown={e => { if (!hasScore && ['Enter', ' ', 'Home', 'ArrowLeft', 'ArrowDown'].includes(e.key)) { e.preventDefault(); setScore('1'); } }}
              aria-label="How bad is the pain right now, 1 to 10. Required."
              aria-valuetext={hasScore ? `${d.score} out of 10, ${d.severity}` : 'Not rated'}
              style={{ position: 'absolute', inset: 0, width: '100%', height: 44, margin: 0, opacity: 0, cursor: 'pointer' }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, lineHeight: '18px', marginTop: -14, color: colors.textMuted }}>
            <span>1 · Mild</span><span>10 · Worst possible</span>
          </div>
          {attempted && miss.includes('pain level') && <FieldError>Move the slider to rate the pain.</FieldError>}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <SectionTitle title="What does the pain feel like?" multiple />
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

      </div>

      <div style={{ flex: 'none', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: '14px 16px', borderTop: `1px solid ${colors.divider}` }}>
        <button type="button" onClick={onCancel}
          style={{ height: 48, borderRadius: radius.field, border: `1.5px solid ${colors.borderControl}`, background: colors.surface, color: colors.text, fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
          Cancel
        </button>
        <button type="button" className="pd-primary" onClick={save} aria-disabled={!complete}
          style={{ height: 48, borderRadius: radius.field, border: 0, background: complete ? colors.primary : colors.primaryDisabled, color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
          {d.isNew ? 'Add pain area' : 'Save changes'}
        </button>
      </div>
    </Modal>
  );
}
