export type View = 'front' | 'back';
export type Side = 'L' | 'R';
export type Severity = 'Mild' | 'Moderate' | 'Severe';

/** One tappable part of the body figure. `side` is the patient's side, not the viewer's. */
export interface BodyRegion {
  id: string;            // `${view}:${key}:${side | 'C'}`
  key: string;           // e.g. 'head', 'upperArm'
  side: Side | null;
  view: View;
  label: string;         // e.g. 'Right upper arm'
  paths: string[];       // SVG path data
  cx: number;            // badge center
  cy: number;
}

/** A pain area the patient has recorded. */
export interface PainArea {
  id: string;
  view: View;
  label: string;
  locs: string[];        // "Where exactly?" choices
  locOther: string;      // text when locs includes 'Other'
  toes: string;          // text when locs includes 'Toes'
  types: string[];       // "What does the pain feel like?" choices
  other: string;         // text when types includes 'Other'
  score: number | null;  // 1–10; null until the patient moves the slider
  severity: Severity | null;
}

/** What the diagram hands back when the patient finishes. */
export interface PainDiagramResult {
  noPain: boolean;
  areas: PainArea[];
}
