import type { BodyRegion, PainArea, Severity, View } from '../../types/pain';
import {
  ARM_BRIDGE, BACK_CENTERS, BACK_CENTRAL, BACK_PAIRS, FRONT_CENTERS, FRONT_CENTRAL, FRONT_PAIRS,
} from './bodyArtwork';

// Area names name the parent part only; detail lives in "Where exactly?".
const LIMBS = { upperArm: 'upper arm', forearm: 'lower arm', hand: 'hand', thigh: 'upper leg', leg: 'lower leg', foot: 'foot' };
const NAMES: Record<View, Record<string, string>> = {
  front: { head: 'Head', neck: 'Neck', chest: 'Chest', abdomen: 'Abdomen', pelvis: 'Pelvis / groin', ...LIMBS },
  back: { head: 'Head', neck: 'Neck', chest: 'Upper back', abdomen: 'Lower back', pelvis: 'Buttocks', ...LIMBS },
};

// "Where exactly?" choices per view and body part.
const HAND = ['Wrist', 'Hand (palm or back)', 'Thumb', 'Index finger', 'Middle finger', 'Ring finger', 'Little finger', 'Other'];
export const LOCS: Record<View, Record<string, string[]>> = {
  front: {
    head: ['Whole head', 'Forehead', 'Temple', 'Face (eyes, nose, cheeks)', 'Jaw', 'Other'],
    neck: ['Whole neck', 'Front of neck', 'Side of neck', 'Other'],
    chest: ['Breastbone', 'Left chest', 'Right chest', 'Left ribs', 'Right ribs', 'Other'],
    abdomen: ['Upper abdomen', 'Lower abdomen', 'Left side', 'Right side', 'Other'],
    pelvis: ['Groin', 'Pubic area', 'Hip', 'Other'],
    upperArm: ['Shoulder', 'Collarbone', 'Front of upper arm', 'Inner upper arm', 'Outer upper arm', 'Other'],
    forearm: ['Elbow', 'Forearm', 'Other'],
    hand: HAND,
    thigh: ['Front of thigh', 'Inner thigh', 'Outer thigh', 'Other'],
    leg: ['Knee', 'Shin', 'Inner lower leg', 'Outer lower leg', 'Other'],
    foot: ['Ankle', 'Top of foot', 'Sole / arch', 'Heel', 'Toes', 'Other'],
  },
  back: {
    head: ['Whole head', 'Back of head', 'Base of skull', 'Other'],
    neck: ['Whole neck', 'Back of neck', 'Side of neck', 'Other'],
    chest: ['Between shoulder blades', 'Left shoulder blade', 'Right shoulder blade', 'Mid spine', 'Other'],
    abdomen: ['Lower spine', 'Left side', 'Right side', 'Other'],
    pelvis: ['Left buttock', 'Right buttock', 'Sacrum / tailbone', 'Hip', 'Other'],
    upperArm: ['Shoulder', 'Back of upper arm', 'Inner upper arm', 'Outer upper arm', 'Other'],
    forearm: ['Elbow', 'Forearm', 'Other'],
    hand: HAND,
    thigh: ['Back of thigh', 'Inner thigh', 'Outer thigh', 'Other'],
    leg: ['Knee', 'Calf', 'Inner lower leg', 'Outer lower leg', 'Other'],
    foot: ['Ankle', 'Heel', 'Achilles tendon', 'Sole / arch', 'Other'],
  },
};

// Choices that sit on both sides of the body mark the area on the front and back views.
const SPAN = new Set([
  'Whole head', 'Whole neck', 'Side of neck', 'Hip', 'Shoulder', 'Inner upper arm', 'Outer upper arm', 'Elbow',
  'Forearm', 'Wrist', 'Hand (palm or back)', 'Thumb', 'Index finger', 'Middle finger', 'Ring finger',
  'Little finger', 'Inner thigh', 'Outer thigh', 'Knee', 'Inner lower leg', 'Outer lower leg', 'Ankle',
  'Sole / arch', 'Heel',
]);
// "Whole head" / "Whole neck" exclude the specific choices, and vice versa.
export const WHOLE = ['Whole head', 'Whole neck'];
export const TYPES = ['Sharp', 'Dull / aching', 'Burning', 'Throbbing', 'Tingling', 'Numbness', 'Stiffness', 'Other'];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function regionsFor(view: View): BodyRegion[] {
  const out: BodyRegion[] = [];
  const mk = (key: string, side: 'L' | 'R' | null, paths: string[], c: [number, number]) => {
    const name = NAMES[view][key];
    const label = side ? (side === 'R' ? 'Right ' : 'Left ') + name : cap(name);
    out.push({ id: `${view}:${key}:${side ?? 'C'}`, key, side, view, label, paths, cx: c[0], cy: c[1] });
  };
  const central = view === 'back' ? BACK_CENTRAL : FRONT_CENTRAL;
  const centers = view === 'back' ? BACK_CENTERS : FRONT_CENTERS;
  const pairs = view === 'back' ? BACK_PAIRS : FRONT_PAIRS;
  Object.keys(central).forEach(k => mk(k, null, central[k], centers[k]));
  // Front: the viewer's left is the patient's right. Back: the viewer's left is the patient's left.
  const vl = view === 'front' ? 'R' : 'L';
  const vr = vl === 'R' ? 'L' : 'R';
  const bridge = ARM_BRIDGE[view];
  Object.keys(pairs).forEach(k => {
    if (k === 'shoulder') return; // shoulder + upper arm form one region: Upper arm
    const p = pairs[k];
    const s = k === 'upperArm' ? pairs.shoulder : null;
    mk(k, vl, [...(s ? [...s.VL, bridge.VL] : []), ...p.VL], p.cL);
    mk(k, vr, [...(s ? [...s.VR, bridge.VR] : []), ...p.VR], p.cR);
  });
  return out;
}

export const REGIONS: Record<View, BodyRegion[]> = { front: regionsFor('front'), back: regionsFor('back') };

export const findRegion = (id: string): BodyRegion => {
  const view = id.split(':')[0] as View;
  const r = REGIONS[view].find(x => x.id === id);
  if (!r) throw new Error('Unknown body region ' + id);
  return r;
};

/** Same body part and patient side on the other view. */
export const twinId = (id: string) => {
  const [v, k, s] = id.split(':');
  return (v === 'front' ? 'back' : 'front') + ':' + k + ':' + s;
};

/** True when the area is marked on both views. */
export const spans = (a: Pick<PainArea, 'locs'>) => a.locs.some(l => SPAN.has(l));

export const locText = (a: PainArea) =>
  a.locs.map(l => (l === 'Toes' && a.toes ? 'Toes: ' + a.toes : l === 'Other' && a.locOther ? 'Other: ' + a.locOther : l)).join(', ');

export const typeText = (a: PainArea) => a.types.map(t => (t === 'Other' && a.other ? 'Other: ' + a.other : t)).join(', ');

export function missingOf(a: PainArea): string[] {
  const m: string[] = [];
  if (!a.locs.length) m.push('location');
  else {
    if (a.locs.includes('Toes') && !a.toes.trim()) m.push('which toes');
    if (a.locs.includes('Other') && !a.locOther.trim()) m.push('description of the location');
  }
  if (a.score == null) m.push('pain level');
  if (!a.types.length) m.push('pain type');
  else if (a.types.includes('Other') && !a.other.trim()) m.push('description of “Other”');
  return m;
}

export const isComplete = (a: PainArea) => missingOf(a).length === 0;

export const severityOf = (n: number): Severity => (n <= 3 ? 'Mild' : n <= 6 ? 'Moderate' : 'Severe');

/** The area already recorded for this region, directly or through the other view. */
export const areaFor = (areas: PainArea[], regionId: string): number => {
  const i = areas.findIndex(a => a.id === regionId);
  return i >= 0 ? i : areas.findIndex(a => a.id === twinId(regionId) && spans(a));
};

export const newArea = (r: BodyRegion): PainArea => ({
  id: r.id, view: r.view, label: r.label, locs: [], locOther: '', toes: '', types: [], other: '', score: null, severity: null,
});

/** Drops text that belongs to choices the patient has since unchecked. */
export const cleanArea = (a: PainArea): PainArea => ({
  ...a,
  locOther: a.locs.includes('Other') ? a.locOther : '',
  toes: a.locs.includes('Toes') ? a.toes : '',
  other: a.types.includes('Other') ? a.other : '',
});

/**
 * Where each area's number badge sits on one view. An area marked on the other view shows here too
 * when its choices span both sides, unless that side has its own area.
 */
export const badgesFor = (view: View, areas: PainArea[]) =>
  areas.flatMap((a, i) => {
    let rid = a.id;
    if (a.view !== view) {
      if (!spans(a) || areas.some(b => b.id === twinId(a.id))) return [];
      rid = twinId(a.id);
    }
    const r = findRegion(rid);
    return [{ key: a.id, n: i + 1, cx: r.cx, cy: r.cy }];
  });

/** "Front", "Back" or "Front + back", as the area list shows it. */
export const viewTagOf = (a: PainArea) => (spans(a) ? 'Front + back' : a.view === 'front' ? 'Front' : 'Back');

/** "8/10 Severe", "Moderate" (rated without a number) or "Not rated". */
export const severityText = (a: PainArea) =>
  a.severity ? (a.score != null ? `${a.score}/10 ${a.score === 0 ? 'No pain' : a.severity}` : a.severity) : 'Not rated';

export const plural = (n: number, one: string, many: string) => n + ' ' + (n === 1 ? one : many);
