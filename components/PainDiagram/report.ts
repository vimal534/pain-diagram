// Turns the patient's answers into what the intake PDF needs: the two body figures with the
// marked areas and their numbers, and one card of text per area. Built from the same artwork,
// labels and wording as the pain diagram, so the PDF always matches what the patient chose.

import type { PainArea, PainDiagramResult, View } from '../../types/pain';
import { REGIONS, areaFor, badgesFor, locText, plural, severityText, typeText, viewTagOf } from './model';
import { colors } from './tokens';

/** Bump when the shape of PainReport changes, so the PDF code can tell versions apart. */
export const REPORT_VERSION = 1;

export interface PainReportRow { label: string; value: string }

export interface PainReportCard {
  n: number;                 // matches the number badge on the figures
  title: string;             // e.g. "Right upper leg"
  views: string;             // "Front", "Back" or "Front + back"
  rows: PainReportRow[];     // Where exactly? · What does the pain feel like? · How bad is the pain right now?
}

export interface PainReport {
  version: number;
  noPain: boolean;
  title: string;             // "Pain Diagram"
  summary: string;           // "3 pain areas" or the no-pain statement
  legend: string;            // explains the blue areas and numbers
  cards: PainReportCard[];
  /** SVG markup of each figure, 720 × 1430 artwork units. */
  svg: Record<View, string>;
}

export interface PainReportImages {
  /** PNG data URLs ("data:image/png;base64,…"), white background. */
  front: string;
  back: string;
  width: number;             // pixels
  height: number;
}

// Badge digits use a font every renderer has; SVGs drawn into images can't load web fonts.
const BADGE_FONT = 'Arial, Helvetica, sans-serif';
const VIEWBOX = { x: 150, y: 50, w: 720, h: 1430 };

/** One figure as standalone SVG: every region, marked ones in blue, with number badges. */
export function figureSvg(view: View, areas: PainArea[]): string {
  const regions = REGIONS[view]
    .map(r => {
      const fill = areaFor(areas, r.id) >= 0 ? colors.bodySelected : colors.bodyBase;
      return `<g fill="${fill}">${r.paths.map(d => `<path d="${d}"/>`).join('')}</g>`;
    })
    .join('');
  const badges = badgesFor(view, areas)
    .map(b => `<circle cx="${b.cx}" cy="${b.cy}" r="34" fill="#fff"/>` +
      `<text x="${b.cx}" y="${b.cy + 15}" text-anchor="middle" font-size="42" font-weight="700" font-family="${BADGE_FONT}" fill="${colors.text}">${b.n}</text>`)
    .join('');
  const { x, y, w, h } = VIEWBOX;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>${regions}${badges}</svg>`;
}

const cardFor = (a: PainArea, i: number): PainReportCard => ({
  n: i + 1,
  title: a.label,
  views: viewTagOf(a),
  rows: [
    { label: 'Where exactly?', value: locText(a) || 'Not answered' },
    { label: 'What does the pain feel like?', value: typeText(a) || 'Not answered' },
    { label: 'How bad is the pain right now?', value: severityText(a) },
  ],
});

/** Everything the PDF shows, from what the pain diagram returned. */
export function buildPainReport(result: PainDiagramResult): PainReport {
  const areas = result.noPain ? [] : result.areas;
  return {
    version: REPORT_VERSION,
    noPain: result.noPain,
    title: 'Pain Diagram',
    summary: result.noPain
      ? 'The patient reported no pain or injury.'
      : areas.length ? plural(areas.length, 'pain area', 'pain areas') : 'No pain areas recorded.',
    legend: 'Chosen areas are shown in blue. The number on each area matches the list. ' +
      'A choice that covers both sides is marked on both figures.',
    cards: areas.map(cardFor),
    svg: { front: figureSvg('front', areas), back: figureSvg('back', areas) },
  };
}

/** Draws one SVG to a PNG data URL in the browser. */
async function svgToPng(svg: string, width: number, height: number): Promise<string> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not draw the pain diagram figure.'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not draw the pain diagram figure.');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * PNG images of both figures for the PDF (FPDF can't draw SVG). `width` is in pixels; 360 px
 * prints sharply at the 45 mm column width the PDF uses (about 200 dpi).
 */
export async function painReportImages(report: PainReport, width = 360): Promise<PainReportImages> {
  const height = Math.round((width * VIEWBOX.h) / VIEWBOX.w);
  const [front, back] = await Promise.all([
    svgToPng(report.svg.front, width, height),
    svgToPng(report.svg.back, width, height),
  ]);
  return { front, back, width, height };
}

/** The report as JSON for the server, with the images and without the SVG markup. */
export async function painReportPayload(result: PainDiagramResult, width?: number) {
  const report = buildPainReport(result);
  const images = await painReportImages(report, width);
  const { svg: _svg, ...rest } = report;
  return { ...rest, images, answers: result };
}

export type PainReportPayload = Awaited<ReturnType<typeof painReportPayload>>;
