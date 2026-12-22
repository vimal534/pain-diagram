// Draws the PDF with PDF.js, so it looks the same in every browser, phones included.
// Loaded only when someone opens the viewer. The legacy build also runs in older browsers.
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

// Fetched here, not by PDF.js: it remembers a failed download, and Try again could then never work.
async function prepareWorker() {
  if (GlobalWorkerOptions.workerSrc) return;
  const res = await fetch(workerUrl);
  if (!res.ok) throw new Error(`PDF worker: ${res.status}`);
  GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([await res.arrayBuffer()], { type: 'text/javascript' }));
}

export type { PDFDocumentProxy };

export async function loadPdf(blob: Blob): Promise<PDFDocumentProxy> {
  await prepareWorker();
  return getDocument({
    data: new Uint8Array(await blob.arrayBuffer()),
    // The PDF names Helvetica without including it. PDF.js draws it with these, which have the same letter widths.
    standardFontDataUrl: new URL('/pdf-fonts/', window.location.href).href,
    useSystemFonts: false,
  }).promise;
}

/** The first page as a canvas `width` CSS pixels wide, sharp on high-density screens. */
export async function drawPage(pdf: PDFDocumentProxy, width: number): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(1);
  const density = Math.min(window.devicePixelRatio || 1, 3);
  const viewport = page.getViewport({ scale: (width * density) / page.getViewport({ scale: 1 }).width });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await page.render({ canvas, viewport }).promise;
  return canvas;
}
