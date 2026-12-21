// The pain diagram page of the intake PDF, made in the browser from the patient's answers.
// Same layout as the FPDF example in docs/pdf-renderer.md (A4, millimetres, core Helvetica),
// so what this shows is what the intake PDF will show.

import type { PDFFont } from 'pdf-lib';
import type { PainDiagramResult } from '../../types/pain';
import { buildPainReport, painReportImages } from './report';

const MM = 72 / 25.4;
const PAGE_W = 210;
const PAGE_H = 297;

/** A one-page PDF of the pain diagram. pdf-lib loads only when this runs. */
export async function painDiagramPdf(result: PainDiagramResult): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  type Font = PDFFont;

  const report = buildPainReport(result);
  const doc = await PDFDocument.create();
  doc.setTitle(report.title);
  doc.setCreator('Pain Diagram');
  const page = doc.addPage([PAGE_W * MM, PAGE_H * MM]);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const col = (r: number, g: number, b: number) => rgb(r / 255, g / 255, b / 255);

  // Core fonts only carry Windows-1252; replace anything else so typed text never breaks the PDF.
  const safe = (s: string) => [...s].map(ch => { try { regular.encodeText(ch); return ch; } catch { return '?'; } }).join('');
  const width = (s: string, f: Font, pt: number) => f.widthOfTextAtSize(safe(s), pt) / MM;
  // A line centred in a box `h` mm tall whose top is at `top` mm, like FPDF's Cell.
  const text = (s: string, x: number, top: number, h: number, f: Font, pt: number, c: ReturnType<typeof rgb>) =>
    page.drawText(safe(s), { x: x * MM, y: (PAGE_H - (top + h / 2 + (0.3 * pt) / MM)) * MM, size: pt, font: f, color: c });
  const wrap = (s: string, maxW: number, f: Font, pt: number) => {
    const lines: string[] = [];
    let cur = '';
    for (const word of s.split(/\s+/)) {
      const next = cur ? cur + ' ' + word : word;
      if (cur && width(next, f, pt) > maxW) { lines.push(cur); cur = word; } else cur = next;
    }
    if (cur) lines.push(cur);
    return lines;
  };
  const box = (x: number, top: number, w: number, h: number, opts: Record<string, unknown>) =>
    page.drawRectangle({ x: x * MM, y: (PAGE_H - top - h) * MM, width: w * MM, height: h * MM, ...opts });

  const ink = col(26, 26, 46), body = col(63, 66, 80), muted = col(91, 94, 107), line = col(213, 216, 222), head = col(238, 242, 244);
  const x = 18, w = 174;

  text(report.title, x + 1, 18, 9, bold, 18, ink);
  text(report.summary, x + 1, 27, 6, regular, 10, muted);

  if (!report.noPain && report.cards.length) {
    const figW = 45, figH = (figW * 1430) / 720, top = 40;
    text('Front view', x + 1, top - 5, 5, bold, 9, muted);
    text('Back view', x + 53, top - 5, 5, bold, 9, muted);
    const images = await painReportImages(report);
    for (const [src, left] of [[images.front, x], [images.back, x + 52]] as const) {
      const img = await doc.embedPng(src);
      page.drawImage(img, { x: left * MM, y: (PAGE_H - top - figH) * MM, width: figW * MM, height: figH * MM });
    }
    wrap(report.legend, w - 108, regular, 9).forEach((l, i) => text(l, x + 107, top + i * 4.5, 4.5, regular, 9, body));

    let y = top + figH + 8;
    for (const card of report.cards) {
      const title = `${card.n}. ${card.title}`;
      box(x, y, w, 8, { color: head, borderColor: line, borderWidth: 0.2 * MM });
      text(title, x + 1, y, 8, bold, 11, ink);
      text(card.views, x + 1 + width(title, bold, 11) + 4, y, 8, regular, 9, muted);

      const colW = w / 3, rowTop = y + 8;
      let bottom = rowTop;
      card.rows.forEach((row, i) => {
        let ty = rowTop + 2;
        const cx = x + i * colW + 3;
        for (const l of wrap(row.label, colW - 6, bold, 9)) { text(l, cx, ty, 4.5, bold, 9, ink); ty += 4.5; }
        for (const l of wrap(row.value, colW - 6, regular, 9)) { text(l, cx, ty, 4.5, regular, 9, body); ty += 4.5; }
        bottom = Math.max(bottom, ty);
      });
      box(x, rowTop, w, bottom - rowTop + 2, { borderColor: line, borderWidth: 0.2 * MM });
      y = bottom + 8;
    }
  }

  const bytes = await doc.save();
  return new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
}

/**
 * Opens the PDF in a new tab. The tab is opened during the tap so browsers don't block it,
 * then pointed at the PDF once it's ready. Returns false if no tab could be opened.
 */
export async function openPainDiagramPdf(result: PainDiagramResult): Promise<boolean> {
  const tab = window.open('', '_blank');
  if (tab) {
    tab.document.title = 'Pain Diagram PDF';
    tab.document.body.style.cssText = 'font: 16px system-ui, sans-serif; color: #3F4250; display: grid; place-items: center; height: 100vh; margin: 0;';
    tab.document.body.textContent = 'Preparing the PDF…';
  }
  try {
    const url = URL.createObjectURL(await painDiagramPdf(result));
    if (tab) tab.location.href = url;
    else {
      // The browser blocked the new tab: download the file instead.
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pain-diagram.pdf';
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return true;
  } catch {
    tab?.close();
    return false;
  }
}
