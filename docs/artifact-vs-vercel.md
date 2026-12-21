# Pain Diagram: live Vercel app vs. Claude Artifact (v2)

Compared on 2026-12-21.

- **Live app (baseline):** https://pain-diagram-ten.vercel.app/, built from `redesign/5-screen-improved-flow` at `79b9096` (blue, before the teal token commits).
- **Design reference:** Claude Artifact "Pain diagram prototype and UX fixes", page **Pain Diagram Prototype v2** (the newest page; the three v1 pages are older, near-identical copies).

## 1. Flow

| | Live app | Artifact v2 |
|---|---|---|
| Screens | 5: Intro, Body map + detail sheet, Questions, Review, Thank you | 1 screen: body map, area list and Continue together. Details open in a dialog. A "saved" confirmation follows Continue. |
| Branding | Healthpro Clinic logo on the intro | Excelsia Injury Care logo in a fixed top bar with a Menu button |
| Progress | None | "Step 7 of 16 · Next: Social History" with a progress bar (the page sits inside a longer intake) |
| Question | "Where does it hurt?" | "Where do you have pain or an injury?" |
| No-pain path | None | "I don't have any pain or injury" checkbox, with a confirm dialog on Continue. Hidden once an area is marked. |
| Review | Separate screen, with Edit details / Add another / delete | Inline "Your Pain Areas" list under the body, with numbered cards, edit and delete buttons, and "Finish details" on unfinished areas |
| Extra questions (aggravating factors, how it started, duration, pattern, daily impact) | On the Questions screen | Not in the design |
| Thank you | Screen with provider-review copy | "Pain diagram saved" panel, with "Back to pain diagram" |

## 2. Visual design

| | Live app | Artifact v2 |
|---|---|---|
| Font | Plus Jakarta Sans and Inter | Roboto (400/500/700/900) |
| Primary | Blue `#2487F5` (teal in the repo since today, not deployed) | Teal `#008FA0`, hover `#007A89`, text teal `#00707D` |
| Text | `#111827` / `#6B7280` | `#1A1A2E` / `#5B5E6B` / `#3F4250` |
| Buttons | Pill, 18 px radius, shadow | 8 px radius, 52 px tall, flat. Back is outlined, Continue is filled, side by side in a sticky footer. |
| Body figure | Own artwork with white seams, `#D1D5DB`; selected `#2F80ED` | New front and back artwork, `#E0E1E7`, hover `#C9CBD5`, selected `#2F6FD0`, with a numbered white badge on each marked area |
| Body card | White card, "LEFT / RIGHT" labels | Grey card `#F6F7F9`, 14 px radius, "YOUR RIGHT / YOUR LEFT" labels that swap on the back view |
| Front/back switch | Pill under the figure | Segmented tabs at the top of the card (44 px), each with a count badge |
| Detail sheet | Bottom sheet with chips: Where exactly, Pain level (Mild/Moderate/Severe), How does it feel | Centered dialog: thumbnail of the area, "Where exactly?" and "What does the pain feel like?" as 2-column checkboxes, "How bad is the pain right now? (optional)" as a 0–10 slider, Cancel and "Add pain area"/"Save changes" |
| Feedback | Success toast | Dark toast ("Chest added", "… deleted"), with Undo after bulk removal |
| Overflow cue | None | "More below" button and fade when the list runs below the fold |

## 3. Interactions

| | Live app | Artifact v2 |
|---|---|---|
| Region select | Tap opens the bottom sheet | Tap opens the dialog. Tapping a marked area edits it. |
| Highlight | Selected fill | Selected fill and a number badge. Hover and focus show the region's name under the figure. |
| Left/right | Viewer's left labeled LEFT (wrong for a patient) | Patient-correct: on the front view, the viewer's left is "Right …" |
| Front/back sync | Separate regions | Choices that span both sides (for example Shoulder, Knee, Wrist) mark the area on both views |
| Location choices | Generic chips | Specific per body part and view (Front/Back × 11 parts), with "Other" and "Toes" asking for text |
| Validation | Next disabled with no reason | Errors next to each field and above Continue, with what's missing |
| Delete | Immediate | Confirm dialog, then a toast |
| Keyboard / screen reader | Partial | Regions are focusable buttons with names; tabs use arrow keys; dialogs trap focus, close on Escape and return focus |
| Reduced motion | Not handled | Smooth scroll is turned off when reduced motion is on |

## 4. Responsive behavior

- Live: a fixed iPhone frame scaled to 0.82 on every screen size. On a real phone the frame is drawn inside the phone.
- Artifact: a 390 × 844 frame for presentation (a 375 × 667 option shrinks the figure to 250 px).
- Gap: on a phone, the app should fill the screen with no frame. The frame should only appear on tablet and desktop.

## 5. Existing behavior to keep

- `PainDiagram` keeps its `onComplete(regions)` callback. Data still flows out when the patient finishes.
- Front and back views, with separate counts.
- Edit and remove for every area. Selections persist while switching views and opening or closing dialogs.
- Teal tokens (`tokens.ts`) and the build setup (Vite, React 18, no new runtime dependencies).

## 6. Gaps to close

1. Replace the five screens with the single-screen design, keeping the outer component and its callback.
2. Swap in the artifact's front and back body artwork and patient-correct sides.
3. Detail dialog with per-part locations, checkbox pain types, the optional 0–10 slider and inline errors.
4. Inline pain-area list with number badges, edit, delete with confirmation, and Finish details.
5. "I don't have any pain or injury" path with its confirm dialogs, and the "Remove all" confirm with Undo.
6. Toasts, the "More below" cue, Continue validation, the saved confirmation.
7. Roboto, the teal palette and the 8 px button style. Header, step and progress.
8. Keyboard, focus and screen-reader behavior as in the artifact.
9. Full-screen on phones, framed on larger screens.

## 7. Decisions for the owner

- Whether the intro screen, the extra questions and the thank-you screen stay (the design removes them).
- Which logo to show (Excelsia in the design, Healthpro live).
- How production is deployed: the live build did not pick up today's GitHub commit, and this machine has no Vercel login.
