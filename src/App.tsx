import { useState } from 'react';
import PainDiagram from '../components/PainDiagram';
import { painReportPayload } from '../components/PainDiagram/report';
import type { PainDiagramResult } from '../types/pain';
import PdfPreview, { SAMPLES } from './PdfPreview';

const params = new URLSearchParams(window.location.search);
// ?preview=pdf[&sample=edge|none] shows the PDF page for sample answers.
// ?qa=1 shows the PDF page for the answers you enter, after Continue.
const sample = params.get('preview') === 'pdf' ? SAMPLES[params.get('sample') ?? 'default'] ?? SAMPLES.default : null;
const qa = params.has('qa');

export default function App() {
  const [preview, setPreview] = useState<PainDiagramResult | null>(sample);

  return (
    <>
      <PainDiagram
        onComplete={async result => {
          // What the intake app sends to the PDF generator: report text, PNG figures and raw answers.
          const payload = await painReportPayload(result);
          console.log('Pain diagram submitted:', payload);
          if (qa) setPreview(result);
        }}
        onBack={() => {
          console.log('Back pressed from the pain diagram');
        }}
      />
      {preview && <PdfPreview result={preview} onClose={sample ? undefined : () => setPreview(null)} />}
    </>
  );
}
