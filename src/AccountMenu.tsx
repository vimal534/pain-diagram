import Modal from '../components/PainDiagram/Modal';
import { colors, radius } from '../components/PainDiagram/tokens';

/** Who is signed in to the site, and the way out. Not part of the pain diagram itself. */
export default function AccountMenu({ email, onClose }: { email: string; onClose: () => void }) {
  const button = { width: '100%', height: 48, borderRadius: radius.control, fontSize: 16, fontWeight: 500, cursor: 'pointer' } as const;
  return (
    <Modal labelledBy="account-title" onClose={onClose}
      panelStyle={{ borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <h2 id="account-title" style={{ margin: 0, fontSize: 18, fontWeight: 700, color: colors.text }}>Your account</h2>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: colors.textMuted, overflowWrap: 'anywhere' }}>{email}</p>
      <form method="post" action="/api/auth/logout" style={{ marginTop: 16 }}>
        <button type="submit" className="pd-primary" style={{ ...button, border: 0, background: colors.primary, color: '#fff' }}>Sign out</button>
      </form>
      <button type="button" className="pd-neutral" onClick={onClose}
        style={{ ...button, marginTop: 6, border: `1px solid ${colors.borderControl}`, background: colors.surface, color: colors.text }}>
        Close
      </button>
    </Modal>
  );
}
