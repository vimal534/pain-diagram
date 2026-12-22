import { useState } from 'react';
import { createPortal } from 'react-dom';
import { openPainDiagramPdf } from '../components/PainDiagram';
import { colors, font, radius } from '../components/PainDiagram/tokens';
import type { PainDiagramResult } from '../types/pain';

/**
 * Bottom right of the page, outside the phone frame: opens the PDF of what is selected right now.
 * Shown only where there is room beside the frame (.view-pdf in index.html).
 */
export default function ViewPdfButton({ result }: { result: PainDiagramResult }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const open = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const ok = await openPainDiagramPdf(result);
    setBusy(false);
    setFailed(!ok);
  };
  return createPortal(
    <div className="pd-root view-pdf" style={{ fontFamily: font.family }}>
      {failed && <div role="alert" style={{ fontSize: 14, color: colors.error }}>The PDF couldn't be created. Try again.</div>}
      <button type="button" onClick={open} aria-disabled={busy}
        style={{
          height: 48, minWidth: 144, padding: '0 20px', borderRadius: radius.control, border: `1px solid ${colors.primary}`, background: colors.surface,
          color: colors.primaryText, fontSize: 16, fontWeight: 700, cursor: busy ? 'progress' : 'pointer',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M5 2.5h6.5L16 7v10.5H5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M11.5 2.5V7H16" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
        View PDF
      </button>
    </div>,
    document.body,
  );
}
