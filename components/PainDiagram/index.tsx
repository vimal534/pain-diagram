import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { PainArea, PainDiagramResult, View } from '../../types/pain';
import GlobalStyles from './GlobalStyles';
import BodyFigure from './BodyFigure';
import AreaCard from './AreaCard';
import Checkbox from './Checkbox';
import DetailDialog, { type Draft } from './DetailDialog';
import { DeleteAreaDialog, NoPainDialog } from './ConfirmDialogs';
import { Header, Progress, SavedPanel, Toast } from './Chrome';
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
const LIMIT_STATUS = `${MAX_AREAS} of ${MAX_AREAS} areas marked.`;
const LIMIT_ACTION = 'To add another, remove one from Your Pain Areas.';
const LIMIT_MESSAGE = `${LIMIT_STATUS} ${LIMIT_ACTION}`;

export { buildPainReport, figureSvg, painReportImages, painReportPayload } from './report';
export { openPainDiagramPdf, painDiagramPdf } from './pdf';
export type { PainReport, PainReportCard, PainReportImages, PainReportPayload } from './report';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Shows the "More below" cue while content sits below the visible part of the scroll area. */
function useMoreBelow() {
  const [moreBelow, setMoreBelow] = useState(false);
  const el = useRef<HTMLDivElement | null>(null);
  const check = useCallback(() => {
    const e = el.current;
    if (e) setMoreBelow(e.scrollHeight - e.scrollTop - e.clientHeight > 24);
  }, []);

  useEffect(() => {
    const e = el.current;
    if (!e) return;
    const ro = new ResizeObserver(check);
    const observeChildren = () => Array.from(e.children).forEach(c => ro.observe(c));
    ro.observe(e);
    observeChildren();
    const mo = new MutationObserver(() => { observeChildren(); check(); });
    mo.observe(e, { childList: true, subtree: true });
    window.addEventListener('resize', check);
    // Fonts and the frame height settle after first paint.
    let n = 0;
    const t = setInterval(() => { check(); if (++n >= 8) clearInterval(t); }, 250);
    return () => { ro.disconnect(); mo.disconnect(); window.removeEventListener('resize', check); clearInterval(t); };
  }, [check]);

  const scrollMore = () => el.current?.scrollBy({ top: el.current.clientHeight * 0.7, behavior: reducedMotion() ? 'auto' : 'smooth' });
  return { el, moreBelow, check, scrollMore };
}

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
  const [toast, setToast] = useState<{ msg: string; info: boolean } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();
  const scroll = useMoreBelow();

  const showToast = (msg: string, info = false) => {
    clearTimeout(toastTimer.current);
    setToast({ msg, info });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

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
  const [nudge, setNudge] = useState(0);
  const counts = { front: areas.filter(a => a.view === 'front').length, back: areas.filter(a => a.view === 'back').length };

  const openRegion = (regionId: string) => {
    const i = areaFor(areas, regionId);
    // Marked areas can always be edited; a new one is refused once the limit is reached.
    if (i < 0 && areas.length >= MAX_AREAS) {
      setNudge(n => n + 1); // flash the note under the figure
      return;
    }
    if (noPain) {
      setNoPain(false);
      showToast('“I don\'t have any pain or injury” was cleared');
    }
    setError('');
    setAttempted(false);
    setDraft(i >= 0 ? { ...areas[i], locs: [...areas[i].locs], types: [...areas[i].types], isNew: false } : { ...newArea(findRegion(regionId)), isNew: true });
  };

  const editArea = (a: PainArea) => {
    setView(a.view);
    setAttempted(false);
    setDraft({ ...a, locs: [...a.locs], types: [...a.types], isNew: false });
  };

  const closeDraft = () => { setDraft(null); setAttempted(false); };

  const saveDraft = () => {
    if (!draft) return;
    if (!isComplete(draft)) { setAttempted(true); return; }
    const { isNew, ...rest } = draft;
    if (isNew && areas.length >= MAX_AREAS) { setDraft(null); showToast(LIMIT_MESSAGE, true); return; }
    const clean = cleanArea(rest);
    setAreas(prev => (isNew ? [...prev, clean] : prev.map(a => (a.id === clean.id ? clean : a))));
    setDraft(null);
    setAttempted(false);
    setError('');
    showToast(clean.label + (isNew ? ' added' : ' updated'));
  };

  const confirmDelete = () => {
    if (deleteIndex == null) return;
    const removed = areas[deleteIndex];
    setAreas(prev => prev.filter((_, j) => j !== deleteIndex));
    setDeleteIndex(null);
    setError('');
    if (removed) showToast(removed.label + ' deleted');
  };

  const finish = (result: PainDiagramResult) => {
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
    <div className="pd-root" style={{
      position: 'relative', width: '100%', height: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column',
      background: colors.surface, color: colors.text, fontFamily: font.family, containerType: 'size',
    }}>
      <GlobalStyles />
      <Header onMenu={onMenu} />

      <main style={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column' }}>
        <div ref={scroll.el} onScroll={scroll.check} className="pd-scroll"
          style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', padding: '16px 16px 28px' }}>
          <h1 style={{ flex: 'none', margin: 0, fontSize: 22, lineHeight: '26px', fontWeight: 700, color: colors.primaryText }}>Pain diagram</h1>
          <Progress step={step} total={totalSteps} next={nextStepName} />

          {/* The gap and the figure give way first on short screens, so the no-pain choice stays in view. */}
          <h2 style={{ flex: 'none', margin: '0 4px 16px', paddingTop: 'clamp(12px, calc(100cqh - 780px), 39px)', fontSize: 16, lineHeight: '20px', fontWeight: 700 }}>Where do you have pain or an injury?</h2>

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
            <div style={{ height: 'clamp(250px, calc(100cqh - 510px), 400px)', marginTop: 12, position: 'relative' }}>
              <div style={{ position: 'absolute', inset: 0 }}>
                <BodyFigure view={view} areas={areas} locked={atLimit} onTap={openRegion} onHint={setHint} />
              </div>
            </div>
            <div aria-live="polite" style={{ textAlign: 'center', fontSize: 13, lineHeight: '20px', color: colors.textMuted, minHeight: 20, marginTop: 8 }}>
              {hintRegion ? hintRegion.label : atLimit ? (
                <span key={nudge} className={nudge ? 'pd-nudge' : undefined} style={{
                  display: 'inline-flex', alignItems: 'flex-start', gap: 8, textAlign: 'left', padding: '8px 12px', borderRadius: radius.card,
                  background: colors.primarySoft, color: colors.text, fontSize: 13, lineHeight: 1.4,
                  border: `0.5px solid ${colors.primary}`,
                }}>
                  <svg width="16" height="16" viewBox="0 0 22 22" fill="none" aria-hidden="true" style={{ flex: 'none', marginTop: 1, color: colors.primary }}>
                    <circle cx="11" cy="11" r="8.5" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M11 10v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    <circle cx="11" cy="7" r="1.1" fill="currentColor" />
                  </svg>
                  <span><strong style={{ fontWeight: 700 }}>{LIMIT_STATUS}</strong> {LIMIT_ACTION}</span>
                </span>
              ) : 'Tap where it hurts'}
            </div>
          </div>

          {areas.length === 0 && (
            <Checkbox checked={noPain} boxSize={20} onToggle={() => { setNoPain(n => !n); setError(''); }}
              style={{ flex: 'none', minHeight: 46, gap: 12, margin: '12px 4px 0', padding: '8px 14px', borderColor: noPain ? colors.primary : colors.borderCard }}>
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
              {/* At the limit, the note under the figure explains what to do. */}
              {!atLimit && (
                <div style={{ textAlign: 'center', fontSize: 13, color: colors.textMuted, marginTop: 4 }}>Tap the body to add another.</div>
              )}
            </section>
          )}
        </div>

        {scroll.moreBelow && (
          <>
            <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 56, background: 'linear-gradient(rgba(255,255,255,0), #fff 80%)', pointerEvents: 'none' }} />
            <button type="button" onClick={scroll.scrollMore} aria-label="Scroll to see more"
              style={{
                position: 'absolute', left: '50%', bottom: 8, transform: 'translateX(-50%)', height: 32, padding: '0 12px 0 14px', borderRadius: 16,
                border: `1px solid ${colors.borderControl}`, background: colors.surface, color: colors.text, fontSize: 13, fontWeight: 500,
                display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', boxShadow: shadow.floating,
              }}>
              More below
              <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </>
        )}
      </main>

      <footer style={{ flex: 'none', padding: '22px 20px 23px', background: colors.surface, boxShadow: shadow.footer }}>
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

      {toast && !done && <Toast message={toast.msg} info={toast.info} />}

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
