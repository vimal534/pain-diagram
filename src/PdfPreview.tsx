import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { PainDiagramResult } from '../types/pain';
import { buildPainReport, painReportImages, type PainReportImages } from '../components/PainDiagram/report';
import { findRegion, newArea } from '../components/PainDiagram/model';
import { colors } from '../components/PainDiagram/tokens';

// A staff-only preview of the pain diagram page of the intake PDF, drawn from the same
// report the PDF uses. Open /?preview=pdf (sample answers) or /?qa=1 (your own answers).

const area = (id: string, fields: Partial<ReturnType<typeof newArea>>) => ({ ...newArea(findRegion(id)), ...fields });

export const SAMPLES: Record<string, PainDiagramResult> = {
  // The three areas in the PDF that was reviewed.
  default: {
    noPain: false,
    areas: [
      area('front:thigh:R', { locs: ['Outer thigh'], types: ['Dull / aching'], score: 4, severity: 'Moderate' }),
      area('front:neck:C', { locs: ['Whole neck'], types: ['Tingling'], score: 6, severity: 'Moderate' }),
      area('back:chest:C', { locs: ['Between shoulder blades'], types: ['Burning'], score: 5, severity: 'Moderate' }),
    ],
  },
  // Typed answers, no rating, and a part marked on both views.
  edge: {
    noPain: false,
    areas: [
      area('front:foot:L', { locs: ['Toes', 'Other'], toes: 'Big toe', locOther: 'Top of the ankle bone', types: ['Sharp', 'Other'], other: 'Comes and goes' }),
      area('back:upperArm:R', { locs: ['Shoulder'], types: ['Stiffness'], score: 9, severity: 'Severe' }),
      area('back:abdomen:C', { locs: ['Lower spine'], types: ['Dull / aching', 'Throbbing'], score: 2, severity: 'Mild' }),
    ],
  },
  none: { noPain: true, areas: [] },
};

const c = { link: colors.primary, text: '#1A1A2E', body: '#3F4250', muted: '#5B5E6B', line: '#D5D8DE', head: '#EEF2F4' };

export default function PdfPreview({ result, onClose }: { result: PainDiagramResult; onClose?: () => void }) {
  const report = buildPainReport(result);
  const [images, setImages] = useState<PainReportImages | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    painReportImages(report).then(setImages, e => setError(String(e.message ?? e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  const figure = (label: string, src?: string) => (
    <figure style={{ margin: 0, width: 170 }}>
      <figcaption style={{ fontSize: 12, fontWeight: 700, color: c.muted, marginBottom: 6 }}>{label}</figcaption>
      {src ? <img src={src} alt={`${label} with the marked pain areas`} style={{ width: 170, display: 'block' }} />
        : <div style={{ width: 170, height: 338, background: '#F1F2F5', borderRadius: 8 }} />}
    </figure>
  );

  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, overflow: 'auto', background: '#ECEDF1', fontFamily: 'Arial, Helvetica, sans-serif', padding: '24px 12px' }}>
      <div style={{ maxWidth: 794, margin: '0 auto 12px', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 14, color: c.body }}>
        <strong style={{ color: c.text }}>PDF preview</strong>
        <span>Pain diagram page, drawn from the same data the PDF uses.</span>
        <span style={{ flex: 1 }} />
        {images && <a href={images.front} download="pain-diagram-front.png" style={{ color: c.link }}>Front PNG</a>}
        {images && <a href={images.back} download="pain-diagram-back.png" style={{ color: c.link }}>Back PNG</a>}
        {onClose && <button type="button" onClick={onClose} style={{ height: 36, padding: '0 14px', border: `1px solid ${c.line}`, borderRadius: 8, background: '#fff', cursor: 'pointer' }}>Back to the diagram</button>}
      </div>

      <article style={{ maxWidth: 794, margin: '0 auto', background: '#fff', padding: '48px 56px', boxSizing: 'border-box', boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 24, color: c.text }}>{report.title}</h1>
        <p style={{ margin: '0 0 16px', fontSize: 13, color: c.muted }}>{report.summary}</p>

        {report.noPain ? (
          <p style={{ fontSize: 15, color: c.text, padding: 16, border: `1px solid ${c.line}`, borderRadius: 8 }}>
            No areas are marked on the body.
          </p>
        ) : (
          <>
            <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              {figure('Front view', images?.front)}
              {figure('Back view', images?.back)}
              <p style={{ flex: '1 1 160px', margin: '22px 0 0', fontSize: 12, lineHeight: 1.5, color: c.body }}>{report.legend}</p>
            </div>
            {error && <p role="alert" style={{ color: '#B42318' }}>{error}</p>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 20 }}>
              {report.cards.map(card => (
                <section key={card.n} style={{ border: `1px solid ${c.line}`, borderRadius: 6, overflow: 'hidden', breakInside: 'avoid' }}>
                  <h2 style={{ margin: 0, padding: '8px 12px', background: c.head, fontSize: 15, color: c.text, display: 'flex', gap: 8, alignItems: 'baseline' }}>
                    {card.n}. {card.title}<span style={{ fontSize: 12, fontWeight: 400, color: c.muted }}>{card.views}</span>
                  </h2>
                  <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
                    {card.rows.map(r => (
                      <div key={r.label} style={{ padding: '8px 12px', borderTop: `1px solid ${c.line}` }}>
                        <dt style={{ fontSize: 12, fontWeight: 700, color: c.text }}>{r.label}</dt>
                        <dd style={{ margin: '2px 0 0', fontSize: 13, color: c.body }}>{r.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
          </>
        )}
      </article>
    </div>,
    document.body,
  );
}
