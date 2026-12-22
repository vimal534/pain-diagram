import { colors } from './tokens';

// Hover, focus and motion rules that inline styles can't express.
const css = `
.pd-root button { font-family: inherit; }
.pd-root button:focus-visible, .pd-root input:focus-visible, .pd-focusable:focus-visible {
  outline: 2px solid ${colors.primaryText}; outline-offset: 2px;
}
.pd-root [role="dialog"]:focus, .pd-root [role="alertdialog"]:focus { outline: none; }
.pd-primary:not([aria-disabled="true"]):hover { background: ${colors.primaryDark} !important; }
.pd-icon:hover { background: ${colors.surfaceMutedHover} !important; }
.pd-icon-danger:hover { background: ${colors.errorSoft} !important; color: ${colors.error} !important; }
.pd-danger:hover { background: ${colors.errorHover} !important; }
.pd-neutral:hover { background: ${colors.surfaceMutedHover} !important; }
.pd-hit { position: relative; }
/* Extends a control's touch area to 44px without drawing it larger. */
.pd-hit::after { content: ''; position: absolute; inset: var(--pd-hit, -2px); }
.pd-sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.pd-scroll { scrollbar-width: none; -ms-overflow-style: none; }
.pd-scroll::-webkit-scrollbar { width: 0; height: 0; }
.pd-text-input:focus { border-color: ${colors.primary} !important; }
.pd-slider:has(input:focus-visible) .pd-thumb { outline: 2px solid ${colors.primaryText}; outline-offset: 2px; }
/* The invisible native thumb is as wide as the drawn one, so taps land where the thumb shows. */
.pd-slider input { -webkit-appearance: none; appearance: none; }
.pd-slider input::-webkit-slider-thumb { -webkit-appearance: none; width: 26px; height: 26px; }
.pd-slider input::-moz-range-thumb { width: 26px; height: 26px; border: 0; }
.pd-toast { animation: pd-toast .18s ease-out; }
.pd-toast button:focus-visible { outline-color: #fff !important; outline-offset: -4px !important; }
@keyframes pd-toast { from { opacity: 0; } }
.pd-sheet { animation: pd-sheet .22s ease-out; }
@keyframes pd-sheet { from { transform: translateY(100%); } }
@keyframes pd-nudge { 0%, 100% { transform: translateX(0); } 20%, 60% { transform: translateX(-4px); } 40%, 80% { transform: translateX(4px); } }
.pd-nudge { animation: pd-nudge .24s ease-in-out; }
@media (prefers-reduced-motion: reduce) {
  .pd-root * { transition: none !important; animation: none !important; scroll-behavior: auto !important; }
}
`;

export default function GlobalStyles() {
  return <style>{css}</style>;
}
