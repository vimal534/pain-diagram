# Pain diagram in the intake PDF

The intake PDF (built with FPDF on the server) must show exactly what the patient chose in the
pain diagram. This repo now produces everything that page needs, from the same artwork, labels
and wording as the app, so the PDF and the app can't drift apart.

## 1. Get the report when the patient presses Continue

```ts
import PainDiagram, { painReportPayload } from './components/PainDiagram';

<PainDiagram
  onComplete={async result => {
    const pain = await painReportPayload(result);   // report text + PNG figures + raw answers
    await saveIntakeStep('pain_diagram', pain);        // your existing save call
  }}
/>
```

`painReportPayload` runs in the browser (it draws the PNGs with a canvas), so no new server
software is needed. Each image is about 30–40 KB.

## 2. What the server receives

```jsonc
{
  "version": 1,
  "noPain": false,
  "title": "Pain Diagram",
  "summary": "3 pain areas",                 // or "The patient reported no pain or injury."
  "legend": "Chosen areas are shown in blue. The number on each area matches the list. A choice that covers both sides is marked on both figures.",
  "cards": [
    {
      "n": 1,                                 // same number as the badge on the figures
      "title": "Right upper leg",
      "views": "Front + back",                // "Front", "Back" or "Front + back"
      "rows": [
        { "label": "Where exactly?", "value": "Outer thigh" },
        { "label": "What does the pain feel like?", "value": "Dull / aching" },
        { "label": "How bad is the pain right now?", "value": "4/10 Moderate" }   // or "Not rated"
      ]
    }
  ],
  "images": {
    "front": "data:image/png;base64,…",       // white background, numbers drawn in
    "back": "data:image/png;base64,…",
    "width": 360, "height": 715               // pixels; aspect ratio 720 : 1430
  },
  "answers": { "noPain": false, "areas": [ … ] }   // raw answers, for storage and audit
}
```

Rules the PDF should follow:
- Print `cards` in order and their `rows` in order. Don't rebuild text from `answers`; the
  wording already matches the app ("Not rated", "Other: …", "Toes: …").
- When `noPain` is true there are no cards and no images worth printing: print the summary only.
- The pain diagram allows at most 3 areas, so the figures and all cards fit on one A4 page.
- Check `version`; it changes only if this shape changes.

## 3. FPDF 1.81 example

Replaces the current pain diagram page. Units are millimetres on A4 (210 × 297).

```php
function painImage(string $dataUrl): string {
    $file = tempnam(sys_get_temp_dir(), 'pain') . '.png';
    file_put_contents($file, base64_decode(substr($dataUrl, strpos($dataUrl, ',') + 1)));
    return $file;
}

function renderPainDiagram(FPDF $pdf, array $pain): void {
    $pdf->AddPage();
    $x = 18; $w = 174;

    $pdf->SetFont('Arial', 'B', 18); $pdf->SetTextColor(26, 26, 46);
    $pdf->SetXY($x, 18); $pdf->Cell($w, 9, $pain['title'], 0, 1);
    $pdf->SetFont('Arial', '', 10); $pdf->SetTextColor(91, 94, 107);
    $pdf->SetX($x); $pdf->Cell($w, 6, $pain['summary'], 0, 1);

    if ($pain['noPain'] || empty($pain['cards'])) return;

    // Figures: 45 mm wide each (height follows the 720:1430 artwork).
    $figW = 45; $figH = $figW * 1430 / 720; $top = 40;
    $pdf->SetFont('Arial', 'B', 9);
    $pdf->SetXY($x, $top - 5);        $pdf->Cell($figW, 5, 'Front view');
    $pdf->SetXY($x + 52, $top - 5);   $pdf->Cell($figW, 5, 'Back view');
    $files = [painImage($pain['images']['front']), painImage($pain['images']['back'])];
    $pdf->Image($files[0], $x, $top, $figW, $figH, 'PNG');
    $pdf->Image($files[1], $x + 52, $top, $figW, $figH, 'PNG');
    array_map('unlink', $files);

    $pdf->SetFont('Arial', '', 9); $pdf->SetTextColor(63, 66, 80);
    $pdf->SetXY($x + 106, $top); $pdf->MultiCell($w - 106, 4.5, $pain['legend']);

    // Cards, numbered like the badges.
    $y = $top + $figH + 8;
    foreach ($pain['cards'] as $card) {
        $pdf->SetFillColor(238, 242, 244); $pdf->SetDrawColor(213, 216, 222);
        $pdf->SetXY($x, $y);
        $pdf->SetFont('Arial', 'B', 11); $pdf->SetTextColor(26, 26, 46);
        $title = $card['n'] . '. ' . $card['title'];
        $pdf->Cell($pdf->GetStringWidth($title) + 4, 8, $title, 'LT', 0, 'L', true);
        $pdf->SetFont('Arial', '', 9); $pdf->SetTextColor(91, 94, 107);
        $pdf->Cell($w - $pdf->GetStringWidth($title) - 4, 8, $card['views'], 'TR', 1, 'L', true);

        $colW = $w / 3; $rowTop = $pdf->GetY(); $bottom = $rowTop;
        foreach ($card['rows'] as $i => $row) {
            $pdf->SetXY($x + $i * $colW + 2, $rowTop + 2);
            $pdf->SetFont('Arial', 'B', 9); $pdf->SetTextColor(26, 26, 46);
            $pdf->MultiCell($colW - 4, 4.5, $row['label']);
            $pdf->SetX($x + $i * $colW + 2);
            $pdf->SetFont('Arial', '', 9); $pdf->SetTextColor(63, 66, 80);
            $pdf->MultiCell($colW - 4, 4.5, iconv('UTF-8', 'windows-1252//TRANSLIT', $row['value']));
            $bottom = max($bottom, $pdf->GetY());
        }
        $pdf->Rect($x, $rowTop, $w, $bottom - $rowTop + 2);
        $y = $bottom + 6;
    }
}
```

Notes for FPDF:
- FPDF's core fonts are Windows-1252, so convert text with `iconv` (above). Patients can type
  free text in "Other" and "Toes".
- The PNGs have an alpha channel; FPDF 1.81 handles that through zlib, which PHP has by default.

## 4. Check it

`docs/samples/pain-diagram-page-samples.pdf` is this page as a real PDF, laid out by following the
FPDF example above step by step (same millimetre positions, core Helvetica, Windows-1252 text):
page 1 is the three areas from the reviewed intake PDF, page 2 has typed answers, no rating and
an area on both figures, page 3 is the no-pain case. Compare the PDF your server makes with it.

- `/?preview=pdf` shows this page for the three areas in the PDF that was reviewed.
- `/?preview=pdf&sample=edge` shows typed answers, no rating, and an area on both figures.
- `/?preview=pdf&sample=none` shows the no-pain case.
- `/?qa=1` shows the page for the answers you enter, after you press Continue. The links at the
  top download the two PNGs exactly as the server receives them.

These preview pages are for staff and QA; patients never see them.
