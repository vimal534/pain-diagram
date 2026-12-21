import healthproLogo from '../../src/assets/Healthpro-logo.png';
import { colors, radius, shadow } from './tokens';

export function Header({ onMenu }: { onMenu?: () => void }) {
  return (
    <header style={{ height: 64, flex: 'none', display: 'flex', alignItems: 'center', padding: '0 16px', borderBottom: `1px solid ${colors.divider}`, position: 'relative' }}>
      <button type="button" aria-label="Open menu" onClick={onMenu}
        style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 0, padding: '10px 4px', fontSize: 15, color: colors.text, cursor: 'pointer' }}>
        <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true"><path d="M1 1h16M1 7h16M1 13h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        Menu
      </button>
      <img src={healthproLogo} alt="Healthpro Clinic" style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', height: 24, objectFit: 'contain' }} />
    </header>
  );
}

export function Progress({ step, total, next }: { step: number; total: number; next?: string }) {
  return (
    <>
      <div style={{ flex: 'none', display: 'flex', justifyContent: 'space-between', marginTop: 2, fontSize: 13 }}>
        <span style={{ color: colors.primaryText }}>Step {step} of {total}</span>
        {next && <span style={{ color: colors.textMuted }}>Next: {next}</span>}
      </div>
      <div role="progressbar" aria-label="Intake progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step}
        style={{ flex: 'none', height: 4, borderRadius: 2, background: colors.divider, marginTop: 6, overflow: 'hidden' }}>
        <div style={{ width: `${(step / total) * 100}%`, height: '100%', background: colors.primary }} />
      </div>
    </>
  );
}

export function Toast({ message, info = false }: { message: string; info?: boolean }) {
  return (
    <div role="status" style={{
      position: 'absolute', left: 16, right: 16, bottom: 100, zIndex: 15, background: colors.toast, color: '#fff', borderRadius: radius.card,
      padding: '6px 6px 6px 16px', display: 'flex', alignItems: 'center', gap: 8, boxShadow: shadow.toast, minHeight: 48,
    }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 15, padding: '6px 0' }}>
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" style={{ flex: 'none' }} aria-hidden="true">
          {info ? (
            // An "i" in a circle: the request was not done, but nothing is wrong.
            <>
              <circle cx="11" cy="11" r="8.5" stroke={colors.toastIcon} strokeWidth="1.8" />
              <path d="M11 10v5" stroke={colors.toastIcon} strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="11" cy="7" r="1.1" fill={colors.toastIcon} />
            </>
          ) : (
            <>
              <path d="M19.5 10.2V11a8.5 8.5 0 1 1-5-7.75" stroke={colors.toastIcon} strokeWidth="1.8" strokeLinecap="round" />
              <path d="M19.5 4.2L11 12.7l-2.6-2.6" stroke={colors.toastIcon} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </>
          )}
        </svg>
        {message}
      </span>
    </div>
  );
}

export function SavedPanel({ text, nextStep, onBack }: { text: string; nextStep: string; onBack: () => void }) {
  return (
    <div style={{ position: 'absolute', inset: '64px 0 0', zIndex: 10, background: colors.surface, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32, textAlign: 'center' }}>
      <div style={{ width: 64, height: 64, borderRadius: 32, background: colors.successSoft, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="28" height="22" viewBox="0 0 12 10" aria-hidden="true"><path d="M1 5l3.5 3.5L11 1.5" stroke={colors.primary} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      <h2 role="status" style={{ margin: 0, fontSize: 21, fontWeight: 700 }}>Pain diagram saved</h2>
      <div style={{ fontSize: 15, color: colors.textMuted }}>{text}</div>
      <div style={{ fontSize: 13, color: colors.textMuted, marginTop: 12 }}>{nextStep}</div>
      <button type="button" onClick={onBack} autoFocus
        style={{ marginTop: 8, height: 48, padding: '0 20px', borderRadius: radius.control, border: `1.5px solid ${colors.primary}`, background: colors.surface, color: colors.primaryText, fontSize: 16, fontWeight: 500, cursor: 'pointer' }}>
        Back to pain diagram
      </button>
    </div>
  );
}
