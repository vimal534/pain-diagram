import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { PainArea, PainDiagramResult, View } from '../../types/pain';
import GlobalStyles from './GlobalStyles';
import BodyFigure from './BodyFigure';
import AreaCard from './AreaCard';
import Checkbox from './Checkbox';
import DetailDialog, { type Draft } from './DetailDialog';
import { DeleteAreaDialog, NoPainDialog } from './ConfirmDialogs';
import { Header, Progress, SavedPanel, UndoToast } from './Chrome';
import { openPainDiagramPdf } from './pdf';
import { areaFor, cleanArea, findRegion, isComplete, missingOf, newArea, plural } from './model';
import { colors, font, radius, shadow } from './tokens';

interface Props {
  /** Shows "Check the PDF update" on the saved screen, which opens the pain diagram PDF. */
  showPdf?: boolean;
  /** Called when the patient finishes: their pain areas, or that they have none. */
  onComplete?: (result: PainDiagramResult) => void;
  /** Footer Back button: returns to the previous intake step. */
  onBack?: () => void;
  /** Header Menu button. */
  onMenu?: () => void;
  step?: number;
  totalSteps?: number;
  nextStepName?: string;
}

/** Most pain areas a patient can record. */
const MAX_AREAS = 3;
const LIMIT_HELP = `Select up to ${MAX_AREAS} areas.`;
const LIMIT_TITLE = `Max ${MAX_AREAS} areas selected.`;
const LIMIT_ACTION = 'Remove one to make room.';

export { buildPainReport, figureSvg, painReportImages, painReportPayload } from './report';
export { openPainDiagramPdf, painDiagramPdf } from './pdf';
export type { PainReport, PainReportCard, PainReportImages, PainReportPayload } from './report';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Spacing tightens on short screens, and the figure takes whatever height is left, so the first screen fits
// without scrolling. 387px is everything else on it: header, title, progress, question, tabs, hint, no-pain choice, buttons.
const SPACING = {
  '--pd-gap': 'clamp(12px, calc(100cqh - 780px), 20px)',
  '--pd-lead': 'clamp(10px, calc(100cqh - 720px), 16px)',
  '--pd-foot': 'clamp(12px, calc(100cqh - 720px), 22px)',
  '--pd-figure': 'clamp(200px, calc(100cqh - 387px - var(--pd-gap) - 3 * var(--pd-lead) - 2 * var(--pd-foot)), 480px)',
} as CSSProperties;

export default function PainDiagram({ onComplete, onBack, onMenu, showPdf = true, step = 3, totalSteps = 6, nextStepName = 'PHQ-9' }: Props) {
  const [areas, setAreas] = useState<PainArea[]>([]);
  const [view, setView] = useState<View>('front');
  const [noPain, setNoPain] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const [confirmNoPain, setConfirmNoPain] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [saved, setSaved] = useState<PainDiagramResult | null>(null);
  // Read out by screen readers only: the marked figure and the area list already show the change.
  const [status, setStatus] = useState('');
  // The area just removed and its place in the list, while it can still be put back.
  const [removed, setRemoved] = useState<{ area: PainArea; index: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const statusTimer = useRef<ReturnType<typeof setTimeout>>();

  const announce = (msg: string) => {
    clearTimeout(statusTimer.current);
    setStatus(msg);
    statusTimer.current = setTimeout(() => setStatus(''), 5000);
  };
  useEffect(() => () => clearTimeout(statusTimer.current), []);

  // Tapping anywhere outside a text field closes the keyboard; typed text stays in the draft.
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      const a = document.activeElement as HTMLElement | null;
      if (a && a.tagName === 'INPUT' && (a as HTMLInputElement).type !== 'range' && e.target !== a) a.blur();
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, []);

  const atLimit = areas.length >= MAX_AREAS;
  // Counts refused taps on a new area. The warning shows after the first and goes once an area is removed.
  const [nudge, setNudge] = useState(0);
  const overLimit = atLimit && nudge > 0;
  const note = useRef<HTMLDivElement>(null);
  useEffect(() => { if (nudge) note.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' }); }, [nudge]);
  const counts = { front: areas.filter(a => a.view === 'front').length, back: areas.filter(a => a.view === 'back').length };

  const openRegion = (regionId: string) => {
    const i = areaFor(areas, regionId);
    // Marked areas can always be edited; a new one is refused once the limit is reached.
    if (i < 0 && areas.length >= MAX_AREAS) {
      setNudge(n => n + 1);
      return;
    }
    if (noPain) {
      setNoPain(false);
      announce('“I don\'t have any pain or injury” was cleared');
    }
    setError('');
    setAttempted(false);
    setRemoved(null);
    setDraft(i >= 0 ? { ...areas[i], locs: [...areas[i].locs], types: [...areas[i].types], isNew: false } : { ...newArea(findRegion(regionId)), isNew: true });
  };

  const editArea = (a: PainArea) => {
    setView(a.view);
    setAttempted(false);
    setRemoved(null);
    setDraft({ ...a, locs: [...a.locs], types: [...a.types], isNew: false });
  };

  const closeDraft = () => { setDraft(null); setAttempted(false); };

  const saveDraft = () => {
    if (!draft) return;
    if (!isComplete(draft)) { setAttempted(true); return; }
    const { isNew, ...rest } = draft;
    if (isNew && areas.length >= MAX_AREAS) { setDraft(null); setNudge(n => n + 1); return; }
    const clean = cleanArea(rest);
    setAreas(prev => (isNew ? [...prev, clean] : prev.map(a => (a.id === clean.id ? clean : a))));
    setDraft(null);
    setAttempted(false);
    setError('');
    announce(clean.label + (isNew ? ' added' : ' updated'));
  };

  const confirmDelete = () => {
    if (deleteIndex == null) return;
    const area = areas[deleteIndex];
    setAreas(prev => prev.filter((_, j) => j !== deleteIndex));
    setDeleteIndex(null);
    setNudge(0);
    setError('');
    if (area) {
      setRemoved({ area, index: deleteIndex });
      announce(area.label + ' removed. Undo is available.');
    }
  };

  const undoRemove = () => {
    if (!removed) return;
    const { area, index } = removed;
    setAreas(prev => [...prev.slice(0, index), area, ...prev.slice(index)]);
    setView(area.view);
    setRemoved(null);
    announce(area.label + ' restored');
    // The Undo button is gone now, so focus moves to the restored card.
    requestAnimationFrame(() => root.current?.querySelectorAll<HTMLButtonElement>('section li .pd-icon')[index]?.focus());
  };

  const finish = (result: PainDiagramResult) => {
    setRemoved(null);
    setSaved(result);
    setDone(true);
    onComplete?.(result);
  };

  const onContinue = () => {
    if (noPain) { setError(''); setConfirmNoPain(true); return; }
    if (!areas.length) { setError('Tap where it hurts on the body, or choose “I don\'t have any pain or injury”.'); return; }
    const bad = areas.find(a => !isComplete(a));
    if (bad) { setError(`Finish the details for ${bad.label} (${missingOf(bad).join(', ')} missing).`); return; }
    setError('');
    finish({ noPain: false, areas });
  };

  const tabKeys = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const next: View = e.key === 'Home' ? 'front' : e.key === 'End' ? 'back' : view === 'front' ? 'back' : 'front';
    setView(next);
    const tabs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabs?.[next === 'front' ? 0 : 1]?.focus();
  };

  const hintRegion = hint ? findRegion(hint) : null;

  return (
    <div ref={root} className="pd-root" style={{
      position: 'relative', width: '100%', height: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column',
      background: colors.surface, color: colors.text, fontFamily: font.family, containerType: 'size', ...SPACING,
    }}>
      <GlobalStyles />
      <Header onMenu={onMenu} />

      <main style={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column' }}>
        <div className="pd-scroll"
          style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', padding: 'var(--pd-lead) 16px 14px' }}>
          <h1 style={{ flex: 'none', margin: 0, fontSize: 22, lineHeight: '26px', fontWeight: 700, color: colors.primaryText }}>Pain diagram</h1>
          <Progress step={step} total={totalSteps} next={nextStepName} />

          <h2 style={{ flex: 'none', margin: '0 4px', paddingTop: 'var(--pd-gap)', fontSize: 16, lineHeight: '20px', fontWeight: 700 }}>Where do you have pain or an injury?</h2>
          <p style={{ flex: 'none', margin: '2px 4px var(--pd-lead)', fontSize: 13, lineHeight: '18px', color: colors.textMuted }}>{LIMIT_HELP}</p>

          <div style={{
            border: `1px solid ${colors.borderCard}`, borderRadius: radius.panel, background: colors.surfaceSubtle, padding: '12px 12px 10px',
            margin: '0 4px', flex: 'none', display: 'flex', flexDirection: 'column',
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 10, fontWeight: 500, letterSpacing: 0.4, lineHeight: 1.3, color: colors.textMuted, minWidth: 0 }}>
                {view === 'front' ? 'YOUR RIGHT' : 'YOUR LEFT'}
              </span>
              <div role="tablist" aria-label="Body view" style={{ display: 'flex', padding: 3, background: colors.tabTrack, borderRadius: radius.pill }}>
                {(['front', 'back'] as View[]).map(v => {
                  const on = view === v;
                  return (
                    <button key={v} type="button" role="tab" aria-selected={on} tabIndex={on ? 0 : -1}
                      onClick={() => { setView(v); setHint(null); }} onKeyDown={tabKeys}
                      style={{
                        height: 34, padding: '0 12px', border: 0, borderRadius: 17, background: on ? colors.surface : 'transparent',
                        boxShadow: on ? shadow.tab : 'none', color: on ? colors.primaryText : colors.text, fontSize: 14, fontWeight: on ? 500 : 400,
                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
                      }}>
                      {v === 'front' ? 'Front' : 'Back'}
                      <span aria-label={`, ${plural(counts[v], 'area', 'areas')}`} style={{
                        minWidth: 18, height: 18, padding: '0 5px', borderRadius: 9, background: on ? colors.primary : colors.countBadge,
                        color: on ? '#fff' : colors.text, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      }}>{counts[v]}</span>
                    </button>
                  );
                })}
              </div>
              <span style={{ fontSize: 10, fontWeight: 500, letterSpacing: 0.4, lineHeight: 1.3, color: colors.textMuted, textAlign: 'right', minWidth: 0 }}>
                {view === 'front' ? 'YOUR LEFT' : 'YOUR RIGHT'}
              </span>
            </div>
            <div style={{ height: 'var(--pd-figure)', marginTop: 12, position: 'relative' }}>
              <div style={{ position: 'absolute', inset: 0 }}>
                <BodyFigure view={view} areas={areas} locked={atLimit} onTap={openRegion} onHint={setHint} />
              </div>
            </div>
            <div ref={note} aria-live="polite" style={{ textAlign: 'center', fontSize: 13, lineHeight: '20px', color: colors.textMuted, minHeight: 20, marginTop: 8, scrollMarginBottom: 12 }}>
              {overLimit ? (
                <div key={nudge} className="pd-nudge" style={{
                  display: 'flex', alignItems: 'flex-start', gap: 8, textAlign: 'left', padding: '8px 12px', borderRadius: radius.card,
                  background: colors.warningSoft, color: colors.text, lineHeight: '18px',
                }}>
                  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', color: colors.warning }}>
                    <path d="M10 3L18 16.5H2z" />
                    <path d="M10 8.2v3.6M10 14.1v.1" />
                  </svg>
                  <span><strong style={{ display: 'block', fontWeight: 700 }}>{LIMIT_TITLE}</strong> {LIMIT_ACTION}</span>
                </div>
              ) : hintRegion ? hintRegion.label : atLimit ? null : 'Tap where it hurts'}
            </div>
          </div>

          {areas.length === 0 && (
            <Checkbox checked={noPain} boxSize={20} onToggle={() => { setNoPain(n => !n); setError(''); setRemoved(null); }}
              style={{ flex: 'none', minHeight: 46, gap: 12, borderRadius: radius.control, margin: '12px 4px 0', padding: '8px 14px', borderColor: noPain ? colors.primary : colors.borderCard }}>
              <span style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.3 }}>I don't have any pain or injury</span>
            </Checkbox>
          )}

          {areas.length > 0 && (
            <section aria-labelledby="pd-areas-title" style={{ flex: 'none', margin: '20px 4px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <h3 id="pd-areas-title" style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Your Pain Areas</h3>
                <span style={{ fontSize: 13, color: colors.textMuted }}>{plural(areas.length, 'area', 'areas')}</span>
              </div>
              <ul style={{ margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {areas.map((a, i) => (
                  <AreaCard key={a.id} area={a} n={i + 1} onEdit={() => editArea(a)} onRemove={() => setDeleteIndex(i)} />
                ))}
              </ul>
              {!atLimit && (
                <div style={{ textAlign: 'center', fontSize: 13, color: colors.textMuted, marginTop: 4 }}>Tap the body to add another.</div>
              )}
            </section>
          )}
        </div>
        {/* With no areas left, it sits above the no-pain choice instead of covering it. */}
        {removed && <UndoToast key={removed.area.id} bottom={areas.length ? 6 : 78} onUndo={undoRemove} onExpire={() => setRemoved(null)} />}
      </main>

      <footer style={{ flex: 'none', padding: 'var(--pd-foot) 20px calc(var(--pd-foot) + 1px)', background: colors.surface, boxShadow: shadow.footer }}>
        {error && (
          <div role="alert" style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 14, color: colors.error, marginBottom: 10 }}>
            <svg width="16" height="16" viewBox="0 0 14 14" style={{ flex: 'none', marginTop: 1 }} aria-hidden="true">
              <circle cx="7" cy="7" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M7 3.8v3.8M7 9.6v.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            {error}
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'clamp(12px, 15cqw, 60px)' }}>
          <button type="button" onClick={onBack}
            style={{
              height: 45, borderRadius: radius.control, border: `1px solid ${colors.primary}`, background: colors.surface, color: colors.primaryText,
              fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, cursor: 'pointer',
            }}>
            <svg width="16" height="14" viewBox="0 0 16 14" overflow="visible" aria-hidden="true"><path d="M15 7H2M7 1L1 7l6 6" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            Back
          </button>
          <button type="button" className="pd-primary" onClick={onContinue}
            style={{
              height: 45, borderRadius: radius.control, border: 0, background: colors.primary, color: '#fff', fontSize: 16, fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, cursor: 'pointer',
            }}>
            Continue
            <svg width="16" height="14" viewBox="0 0 16 14" overflow="visible" aria-hidden="true"><path d="M1 7h13M9 1l6 6-6 6" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
      </footer>

      <div role="status" className="pd-sr-only">{status}</div>

      {draft && (
        <DetailDialog draft={draft} attempted={attempted} onChange={update => setDraft(d => (d ? update(d) : d))} onSave={saveDraft} onCancel={closeDraft} />
      )}

      {deleteIndex != null && areas[deleteIndex] && (
        <DeleteAreaDialog label={areas[deleteIndex].label} onCancel={() => setDeleteIndex(null)} onDelete={confirmDelete} />
      )}

      {confirmNoPain && (
        <NoPainDialog onCancel={() => setConfirmNoPain(false)} onConfirm={() => { setConfirmNoPain(false); finish({ noPain: true, areas: [] }); }} />
      )}

      {done && (
        <SavedPanel
          text={noPain ? 'You told us you have no pain or injury.' : plural(areas.length, 'pain area recorded.', 'pain areas recorded.')}
          nextStep={`Step ${step + 1} of ${totalSteps} · ${nextStepName}`}
          onBack={() => setDone(false)}
          onViewPdf={showPdf && saved ? () => openPainDiagramPdf(saved) : undefined}
        />
      )}
    </div>
  );
}
