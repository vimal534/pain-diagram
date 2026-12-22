import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { colors, shadow } from './tokens';

interface Props {
  role?: 'dialog' | 'alertdialog';
  label?: string;
  labelledBy?: string;
  onClose: () => void;
  overlayPadding?: string;
  /** Rises from the bottom edge, full width, instead of floating in the middle. */
  sheet?: boolean;
  panelStyle?: CSSProperties;
  children: ReactNode;
}

/**
 * A dialog drawn over the diagram. Focus moves into it when it opens and back to where the
 * patient was when it closes; Tab stays inside it; Escape and the backdrop close it.
 */
export default function Modal({ role = 'dialog', label, labelledBy, onClose, overlayPadding = '16px', sheet = false, panelStyle, children }: Props) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => {
      if (previous && document.contains(previous)) previous.focus();
    };
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !panel.current) return;
    const focusable = [...panel.current.querySelectorAll<HTMLElement>('button, input')].filter(
      x => !(x as HTMLButtonElement).disabled && x.offsetParent !== null,
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === panel.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: sheet ? 'flex-end' : 'center', justifyContent: 'center', padding: overlayPadding, zIndex: 20 }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: colors.scrim }} />
      <div
        ref={panel}
        className={sheet ? 'pd-sheet' : undefined}
        role={role}
        aria-modal="true"
        aria-label={label}
        aria-labelledby={labelledBy}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        style={{ position: 'relative', width: '100%', background: colors.surface, boxShadow: shadow.dialog, ...panelStyle }}
      >
        {children}
      </div>
    </div>
  );
}
