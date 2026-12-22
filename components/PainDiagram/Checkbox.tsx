import type { CSSProperties, ReactNode } from 'react';
import { colors, radius } from './tokens';

export function CheckMark({ size = 11 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.82} viewBox="0 0 12 10" aria-hidden="true">
      <path d="M1 5l3.5 3.5L11 1.5" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface Props {
  checked: boolean;
  invalid?: boolean;
  onToggle: () => void;
  children: ReactNode;
  boxSize?: number;
  style?: CSSProperties;
}

/** A large checkbox button, as used for "Where exactly?", pain types and the no-pain option. */
export default function Checkbox({ checked, invalid, onToggle, children, boxSize = 18, style }: Props) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onToggle}
      style={{
        minHeight: 48, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
        borderRadius: radius.field, textAlign: 'left', cursor: 'pointer', fontSize: 14, lineHeight: 1.25, color: colors.text,
        border: `1px solid ${checked ? colors.primary : invalid ? colors.errorBorder : colors.borderControl}`,
        background: checked ? colors.primarySoft : colors.surface,
        ...style,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: boxSize, height: boxSize, flex: 'none', borderRadius: boxSize === 20 ? 4 : 3, display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: `1.5px solid ${checked ? colors.primary : colors.checkboxOff}`, background: checked ? colors.primary : colors.surface,
        }}
      >
        {checked && <CheckMark size={boxSize === 20 ? 11 : 10} />}
      </span>
      {children}
    </button>
  );
}
