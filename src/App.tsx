import { useEffect, useState } from 'react';
import PainDiagram from '../components/PainDiagram';
import { painReportPayload } from '../components/PainDiagram/report';
import type { PainDiagramResult } from '../types/pain';
import AccountMenu from './AccountMenu';
import ViewPdfButton from './ViewPdfButton';
import PdfPreview, { SAMPLES } from './PdfPreview';

const params = new URLSearchParams(window.location.search);
// ?preview=pdf[&sample=edge|none] shows the PDF page for sample answers.
// ?qa=1 shows the PDF page for the answers you enter, after Continue.
const sample = params.get('preview') === 'pdf' ? SAMPLES[params.get('sample') ?? 'default'] ?? SAMPLES.default : null;
const qa = params.has('qa');

export default function App() {
  const [preview, setPreview] = useState<PainDiagramResult | null>(sample);
  const [current, setCurrent] = useState<PainDiagramResult>({ noPain: false, areas: [] });
  const [email, setEmail] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    // Without the sign-in in front (plain `npm run dev`) there is no account, and Menu stays idle.
    fetch('/api/auth/me')
      .then(r => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null))
      .then(me => { if (me?.email) setEmail(me.email); })
      .catch(() => {});
  }, []);

  return (
    <div className="pd-root" style={{ position: 'relative', height: '100%' }}>
      <PainDiagram
        onMenu={() => { if (email) setMenuOpen(true); }}
        onChange={setCurrent}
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
      {menuOpen && <AccountMenu email={email} onClose={() => setMenuOpen(false)} />}
      {!preview && <ViewPdfButton result={current} />}
      {preview && <PdfPreview result={preview} onClose={sample ? undefined : () => setPreview(null)} />}
    </div>
  );
}
