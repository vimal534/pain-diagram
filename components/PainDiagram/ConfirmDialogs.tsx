import type { CSSProperties } from 'react';
import Modal from './Modal';
import { colors, radius } from './tokens';

export function DeleteAreaDialog({ label, onCancel, onDelete }: { label: string; onCancel: () => void; onDelete: () => void }) {
  return (
    <Modal role="alertdialog" label="Delete pain area" onClose={onCancel}
      panelStyle={{ borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ flex: 1, fontSize: 16, fontWeight: 700, color: colors.text, textWrap: 'pretty' } as CSSProperties}>
          Are you sure you want to delete this pain area?
        </div>
        <button type="button" onClick={onCancel} aria-label="Close"
          style={{ width: 44, height: 44, margin: '-12px -12px 0 0', border: 0, background: 'transparent', color: colors.textBody, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
      </div>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45, color: colors.textMuted }}>“{label}” will be removed.</p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
        <button type="button" onClick={onCancel}
          style={{ height: 44, padding: '0 20px', borderRadius: radius.control, border: `1px solid ${colors.borderControl}`, background: colors.surface, color: colors.text, fontSize: 15, fontWeight: 500, cursor: 'pointer' }}>
          Cancel
        </button>
        <button type="button" className="pd-danger" onClick={onDelete}
          style={{ height: 44, padding: '0 22px', borderRadius: radius.control, border: 0, background: colors.error, color: '#fff', fontSize: 15, fontWeight: 500, cursor: 'pointer' }}>
          Delete
        </button>
      </div>
    </Modal>
  );
}

export function NoPainDialog({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal role="alertdialog" labelledBy="pd-none-title" onClose={onCancel}
      panelStyle={{ borderRadius: 12, padding: '24px 20px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
      <div id="pd-none-title" style={{ fontSize: 19, fontWeight: 500, color: colors.text, lineHeight: 1.35, textWrap: 'balance' } as CSSProperties}>
        Are you sure you don't have any pain or injury?
      </div>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45, color: colors.textMuted }}>
        You’ve selected that you have no pain or injury. Confirm to continue to the next step.
      </p>
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
        <button type="button" className="pd-primary" onClick={onConfirm}
          style={{ height: 50, borderRadius: radius.control, border: 0, background: colors.primary, color: '#fff', fontSize: 16, fontWeight: 500, cursor: 'pointer' }}>
          Yes, I want to proceed
        </button>
        <button type="button" className="pd-neutral" onClick={onCancel}
          style={{ height: 50, borderRadius: radius.control, border: `1px solid ${colors.borderControl}`, background: colors.surfaceMuted, color: colors.text, fontSize: 16, cursor: 'pointer' }}>
          No, go back
        </button>
      </div>
    </Modal>
  );
}
