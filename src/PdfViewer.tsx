import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { buildPainReport, painDiagramPdf } from '../components/PainDiagram';
import { colors, font, radius } from '../components/PainDiagram/tokens';
import type { PainDiagramResult } from '../types/pain';
import type { PDFDocumentProxy } from './pdfRender';

const button: CSSProperties = {
  height: 44, padding: '0 16px', borderRadius: radius.control, fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, textDecoration: 'none',
};
const outlined: CSSProperties = { ...button, border: `1px solid ${colors.borderControl}`, background: colors.surface, color: colors.text, cursor: 'pointer' };
const filled: CSSProperties = { ...button, border: 0, background: colors.primary, color: '#fff', cursor: 'pointer' };

/**
 * The PDF of the current answers, over the whole page. The pain diagram stays as it is underneath,
 * so closing returns to the same screen with the same selections.
 */
export default function PdfViewer({ result, onClose }: { result: PainDiagramResult; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [fileUrl, setFileUrl] = useState('');
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [width, setWidth] = useState(0);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  // A modal dialog keeps focus inside, and close() hands it back to the button that opened it.
  useLayoutEffect(() => {
    const d = dialog.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);

  useEffect(() => {
    let live = true;
    let url = '';
    let opened: PDFDocumentProxy | null = null;
    setState('loading');
    (async () => {
      const blob = await painDiagramPdf(result);
      if (!live) return;
      url = URL.createObjectURL(blob);
      setFileUrl(url);
      const { loadPdf } = await import('./pdfRender');
      const doc = await loadPdf(blob);
      if (!live) { void doc.loadingTask.destroy(); return; }
      opened = doc;
      setPdf(doc);
    })().catch(() => { if (live) setState('failed'); });
    return () => {
      live = false;
      setPdf(null);
      setFileUrl('');
      if (url) URL.revokeObjectURL(url);
      void opened?.loadingTask.destroy();
    };
  }, [result, attempt]);

  useEffect(() => {
    const el = paper.current!;
    const watch = new ResizeObserver(() => setWidth(Math.round(el.clientWidth)));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // Drawn again when the page changes size, so text stays sharp. The old drawing stays until the new one is ready.
  useEffect(() => {
    if (!pdf || !width) return;
    let live = true;
    (async () => {
      const { drawPage } = await import('./pdfRender');
      const canvas = await drawPage(pdf, width);
      if (!live) return;
      canvas.style.cssText = 'display: block; width: 100%; height: 100%;';
      canvas.setAttribute('aria-hidden', 'true');
      paper.current!.querySelector('canvas')?.remove();
      paper.current!.prepend(canvas);
      setState('ready');
    })().catch(() => { if (live) setState('failed'); });
    return () => { live = false; };
  }, [pdf, width]);

  const report = buildPainReport(result);

  return createPortal(
    <dialog ref={dialog} className="pd-root pdf-viewer" aria-labelledby="pdf-viewer-title"
      onCancel={e => { e.preventDefault(); onClose(); }} style={{ fontFamily: font.family, color: colors.text }}>
      <header style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', background: colors.surface, borderBottom: `1px solid ${colors.divider}` }}>
        <h1 id="pdf-viewer-title" style={{ flex: 1, minWidth: 0, margin: 0, fontSize: 18, fontWeight: 700 }}>Pain Diagram</h1>
        {fileUrl && <a className="pd-primary" href={fileUrl} download="pain-diagram.pdf" style={filled}>Download</a>}
        <button type="button" autoFocus onClick={onClose} style={outlined}>Close</button>
      </header>

      <div className="pdf-viewer-body" tabIndex={0} role="region" aria-label="PDF page">
        <div ref={paper} className="pdf-viewer-paper" hidden={state === 'failed'}>
          {state === 'loading' && (
            <div className="pdf-viewer-loading" role="status">
              <span className="pdf-viewer-spinner" aria-hidden="true" />
              Preparing the PDF…
            </div>
          )}
          {state === 'ready' && (
            // The page is drawn as a picture, so its text is repeated here for screen readers.
            <div className="pdf-viewer-text">
              <h2>{report.title}</h2>
              <p>{report.summary}</p>
              {report.cards.map(card => (
                <section key={card.n}>
                  <h3>{card.n}. {card.title} ({card.views})</h3>
                  <dl>{card.rows.map(row => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>
                </section>
              ))}
            </div>
          )}
        </div>
        {state === 'failed' && (
          <div style={{ margin: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, textAlign: 'center' }}>
            <p role="alert" style={{ margin: 0, fontSize: 16, color: colors.textBody }}>
              {fileUrl ? 'The PDF can’t be shown here. Try again, or download it.' : 'The PDF couldn’t be created. Try again.'}
            </p>
            <button type="button" onClick={() => setAttempt(n => n + 1)} style={outlined}>Try again</button>
          </div>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
