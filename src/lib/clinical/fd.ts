import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);

/* ───────────── turnover ───────────── */

export type Stage = 'basal' | 'spinous' | 'granular' | 'corneum' | 'shed';
export const STAGE_TEXT: Record<Stage, { name: string; does: string }> = {
  basal: { name: 'Basal layer', does: 'Divides. Tied to the basement membrane by hemidesmosomes. Makes keratins 5 and 14.' },
  spinous: { name: 'Spinous layer', does: 'Leaves the membrane, stops dividing, switches to keratins 1 and 10 and ties itself to its neighbors with desmosomes.' },
  granular: { name: 'Granular layer', does: 'Fills with profilaggrin granules and lamellar bodies, then empties the lipid between the cells and loses its nucleus.' },
  corneum: { name: 'Corneum', does: 'A dead, flat, nucleus-free brick in lipid mortar. Filaggrin breaks down to the acids that hold water.' },
  shed: { name: 'Shed', does: 'Kallikreins cut the last corneodesmosomes and the cell drops off, unseen.' },
};
/** Where a cell is on a given day. Half of the time is spent alive and half in the corneum (13 and 13 to 14 days were measured in normal skin); the split inside the living half is a drawing choice. */
export function cellAt(day: number, total: number): { stage: Stage; height: number } {
  const t = Math.max(1, total); const p = clamp(day / t, 0, 1.2);
  const stage: Stage = p >= 1 ? 'shed' : p >= 0.5 ? 'corneum' : p >= 0.4 ? 'granular' : p >= 0.12 ? 'spinous' : 'basal';
  return { stage, height: Math.min(1, p) };
}
export const turnoversIn = (days: number, total: number) => clamp(days, 0, 1e6) / Math.max(1, total);
/** Epidermal thinning with age: 6.4% of what is left, each decade after 20. Average of all sites. */
export const agedEpidermis = (age: number) => Math.pow(1 - 0.064, Math.max(0, clamp(age, 0, 110) - 20) / 10);

/* ───────────── lesion names ───────────── */

export interface LesionIn { raised: 'flat' | 'raised' | 'sunken'; fill: 'solid' | 'clear' | 'pus' | 'blood' | 'edema'; mm: number; deep: boolean }
export interface Named { name: string; why: string; other?: string }
/** Name a lesion with one cut-off in mm for all pairs (10 = ILDS and most current texts, 5 = older US texts). */
export function nameAt(l: LesionIn, cut: number): Named {
  const big = l.mm > cut; const c = `${cut === 10 ? '1 cm' : '0.5 cm'}`;
  if (l.raised === 'flat') {
    if (l.fill === 'blood') return l.mm <= 3 ? { name: 'petechia', why: 'Flat, blood outside the vessel, up to 3 mm. It does not blanch.' } : l.mm > 10 ? { name: 'ecchymosis', why: 'Flat, blood outside the vessel, over 1 cm. It does not blanch.' } : { name: 'purpuric macule', why: 'Flat, blood outside the vessel, between a petechia and an ecchymosis. It does not blanch.' };
    return big ? { name: 'patch', why: `Flat color change over ${c}. The ILDS glossary calls any size a macule and lets you say "large macule" or patch.` } : { name: 'macule', why: `Flat color change up to ${c}. You see it and cannot feel it.` };
  }
  if (l.raised === 'sunken') return l.deep ? { name: 'ulcer', why: 'The epidermis and at least part of the dermis are gone, so it heals with a scar.' } : { name: 'erosion', why: 'Only epidermis is lost, so it heals without a scar.' };
  if (l.fill === 'edema') return { name: 'wheal', why: 'Raised by dermal edema, no scale, gone from that spot within 24 hours. Size does not matter.' };
  if (l.fill === 'pus') return big ? { name: 'large pustule', why: 'Raised and full of pus. A walled pocket of pus in the deep dermis or fat is an abscess.' } : { name: 'pustule', why: 'Raised and full of neutrophils. A pustule can be sterile, as in pustular psoriasis.' };
  if (l.fill === 'clear') return big ? { name: 'bulla', why: `Clear fluid, over ${c}.` } : { name: 'vesicle', why: `Clear fluid, up to ${c}.` };
  if (l.fill === 'blood') return l.deep && big ? { name: 'nodule', why: `Solid, deep and over ${c}, with blood in it.` } : { name: 'palpable purpura', why: 'Raised and does not blanch: inflamed vessels leaking blood until shown otherwise.' };
  if (l.deep && big) return { name: 'nodule', why: `Solid, over ${c}, with its bulk in the dermis or fat. You grasp it as a lump.` };
  return big ? { name: 'plaque', why: `Solid, over ${c}, wider than it is high.` } : { name: 'papule', why: `Solid and raised, up to ${c}.` };
}
export function nameLesion(l: LesionIn): Named {
  const a = nameAt(l, 10); const b = nameAt(l, 5);
  return a.name === b.name ? a : { ...a, other: b.name };
}
/** One-sentence description in the fixed order: number, size, edge, color, surface, name, site. */
export function sentence(p: { mm: number; edge: string; color: string; surface: string; name: string; site: string }) {
  const size = p.mm >= 10 ? `${Number((p.mm / 10).toFixed(1))} cm` : `${p.mm} mm`;
  const bits = [p.edge, p.color, p.surface].filter(Boolean).join(', ');
  return `A single ${size}, ${bits} ${p.name} on the ${p.site}.`;
}

/* ───────────── body surface ───────────── */

export type AgeBand = '0' | '1-4' | '5-9' | '10-14' | '15+';
export const AGE_BANDS: { v: AgeBand; l: string }[] = [{ v: '0', l: 'Under 1' }, { v: '1-4', l: '1 to 4' }, { v: '5-9', l: '5 to 9' }, { v: '10-14', l: '10 to 14' }, { v: '15+', l: '15 and up' }];
/** Lund and Browder, percent of body surface: head (whole), each thigh, each lower leg. */
export const LB_AGE: Record<AgeBand, { head: number; thigh: number; leg: number }> = {
  '0': { head: 19, thigh: 5.5, leg: 5 }, '1-4': { head: 17, thigh: 6.5, leg: 5 }, '5-9': { head: 13, thigh: 8, leg: 5.5 }, '10-14': { head: 11, thigh: 8.5, leg: 6 }, '15+': { head: 9, thigh: 9, leg: 6.5 },
};
/** Percent of body surface in each region of the body chart. Part totals are the Lund and Browder values; how a part is shared between its chart regions is our own division. */
export function regionShare(age: AgeBand): Record<string, number> {
  const { head: h, thigh: t, leg: l } = LB_AGE[age];
  return {
    scalp: h * 0.12, forehead: h * 0.1, cheeks: h * 0.12, midface: h * 0.05, chin: h * 0.11, scalpB: h * 0.5,
    neck: 1, nape: 1, chest: 6, abdomen: 6, axilla: 1, groin: 1, upperBack: 7, lowerBack: 6, buttocks: 5,
    armF: 3.3, antecubital: 0.7, armB: 3.3, elbow: 0.7, forearmF: 2.5, wrist: 0.5, forearmB: 3, palm: 2.5, handB: 2.5,
    thighF: t * 0.85, knee: t * 0.15, thighB: t * 0.85, popliteal: t * 0.15, shin: l * 0.85, ankle: l * 0.15, calf: l, foot: 3.5, sole: 3.5,
  };
}
export const sumOf = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
/** paint: region id to the share of that region that is involved (0 to 1). */
export function paintedPercent(paint: Record<string, number>, age: AgeBand) {
  const s = regionShare(age);
  return Object.entries(paint).reduce((a, [id, k]) => a + (s[id] ?? 0) * clamp(k, 0, 1), 0);
}
const NINE_PARTS: Record<string, string[]> = {
  head: ['scalp', 'forehead', 'cheeks', 'midface', 'chin', 'scalpB', 'neck', 'nape'], arms: ['armF', 'antecubital', 'armB', 'elbow', 'forearmF', 'wrist', 'forearmB', 'palm', 'handB'],
  front: ['chest', 'abdomen', 'axilla'], back: ['upperBack', 'lowerBack', 'buttocks'], perineum: ['groin'], legs: ['thighF', 'knee', 'thighB', 'popliteal', 'shin', 'ankle', 'calf', 'foot', 'sole'],
};
export const NINES: Record<'infant' | 'adult', Record<string, number>> = {
  adult: { head: 9, arms: 18, front: 18, back: 18, perineum: 1, legs: 36 }, infant: { head: 18, arms: 18, front: 18, back: 18, perineum: 1, legs: 27 },
};
export function ninesPercent(paint: Record<string, number>, age: AgeBand) {
  const rule = NINES[age === '15+' || age === '10-14' ? 'adult' : 'infant']; const s = regionShare(age);
  return Object.entries(NINE_PARTS).reduce((sum, [part, ids]) => {
    const all = ids.reduce((a, id) => a + s[id], 0); const on = ids.reduce((a, id) => a + s[id] * clamp(paint[id] ?? 0, 0, 1), 0);
    return sum + (all > 0 ? (on / all) * rule[part] : 0);
  }, 0);
}
/** Measured hand (palm with fingers) as percent of body surface: 0.92 in adults, 1.06 in children (Agarwal 2010). */
export const handShare = (child: boolean) => (child ? 1.06 : 0.92);
export const handsToPercent = (hands: number, child: boolean) => clamp(hands, 0, 100) * handShare(child);

/* ───────────── bench math ───────────── */

export const magnification = (eyepiece: number, objective: number) => eyepiece * objective;
/** Width of the field in mm for a field number (usually 18 to 22) and an objective. */
export const fieldWidth = (fieldNumber: number, objective: number) => fieldNumber / Math.max(1, objective);
/** Tissue in a punch, in cubic mm: a cylinder. */
export const punchVolume = (d: number, depth: number) => Math.PI * Math.pow(d / 2, 2) * depth;
/** Bayes: chance of disease after a test. */
export function afterTest(pre: number, sens: number, spec: number, positive: boolean) {
  const p = clamp(pre, 0.001, 0.999); const a = positive ? sens * p : (1 - sens) * p; const b = positive ? (1 - spec) * (1 - p) : spec * (1 - p);
  return a + b > 0 ? a / (a + b) : 0;
}

/* ───────────── where on the body ───────────── */

export type AtlasAge = 'infant' | 'child' | 'adult';
export interface AtlasItem { id: string; name: string; why: string; note?: string; ages: Partial<Record<AtlasAge, Record<string, number>>>; spared?: string[]; topic: string; hue?: 'red' | 'violet' | 'brown' | 'white' }
const all = (ids: string, k = 1): Record<string, number> => Object.fromEntries(ids.split(' ').map((i) => [i, k]));
export const ATLAS: AtlasItem[] = [
  { id: 'ad', name: 'Atopic dermatitis', topic: 'atopic-dermatitis', spared: ['groin'], why: 'Moves with age: face and outer limbs in infants, folds and nape in children, folds with hands, feet and face later. On dark skin it is often papular and may favor the extensor side.', ages: { infant: { ...all('cheeks scalp forehead shin forearmB'), ...all('chest abdomen thighF armB upperBack', 0.5) }, child: { ...all('antecubital popliteal nape'), ...all('wrist ankle scalp', 0.5) }, adult: { ...all('antecubital popliteal nape handB'), ...all('cheeks forehead foot neck wrist', 0.5) } } },
  { id: 'ps', name: 'Plaque psoriasis', topic: 'psoriasis', why: 'Elbows, knees, scalp, lower back, navel and gluteal cleft. In infants the diaper area.', ages: { infant: { ...all('groin buttocks'), ...all('scalp scalpB abdomen', 0.5) }, child: { ...all('elbow knee scalp scalpB'), ...all('lowerBack abdomen buttocks', 0.5) }, adult: { ...all('elbow knee scalp scalpB lowerBack'), ...all('buttocks abdomen shin', 0.5) } } },
  { id: 'inv', name: 'Inverse psoriasis', topic: 'psoriasis', why: 'Folds: smooth, shiny, sharply edged plaques with little scale because the fold is moist.', ages: { infant: all('groin axilla neck'), child: all('groin axilla'), adult: { ...all('groin axilla'), ...all('chest buttocks', 0.3) } } },
  { id: 'gutt', name: 'Guttate psoriasis', topic: 'psoriasis', spared: ['palm', 'sole'], why: 'Shower of small scaly papules on the trunk and limbs. Palms and soles are spared.', ages: { child: { ...all('chest abdomen upperBack lowerBack'), ...all('armF armB thighF thighB', 0.6) }, adult: { ...all('chest abdomen upperBack lowerBack'), ...all('armF armB thighF thighB', 0.6) } } },
  { id: 'seb', name: 'Seborrheic dermatitis', topic: 'other-eczema', why: 'Scalp and its margin, brows, beside the nose, behind the ears. Infants: scalp and diaper area. On dark skin it often shows as pale scaly arcs.', ages: { infant: { ...all('scalp scalpB groin'), ...all('forehead axilla neck', 0.5) }, adult: { ...all('scalp scalpB midface forehead'), ...all('chest', 0.5) } } },
  { id: 'irr', name: 'Irritant diaper rash', topic: 'diaper-rash', why: 'The bulges that touch the diaper. Folds are spared.', note: 'The chart has one diaper region: on the child, look whether the creases are clean.', ages: { infant: { ...all('groin buttocks'), ...all('thighF', 0.3) } } },
  { id: 'pr', name: 'Pityriasis rosea', topic: 'pityriasis-lichen', spared: ['palm', 'sole'], why: 'Herald patch, then ovals along the cleavage lines of the trunk. Palms and soles are clean; if they are not, test for syphilis.', ages: { child: { ...all('chest abdomen upperBack lowerBack'), ...all('armF thighF neck', 0.5) }, adult: { ...all('chest abdomen upperBack lowerBack'), ...all('armF thighF neck', 0.5) } } },
  { id: 'lp', name: 'Lichen planus', topic: 'pityriasis-lichen', hue: 'violet', why: 'Wrists and ankles, then shins and lower back. Look in the mouth.', ages: { child: { ...all('wrist ankle'), ...all('shin lowerBack', 0.5) }, adult: { ...all('wrist ankle'), ...all('shin lowerBack forearmF', 0.5) } } },
  { id: 'syph', name: 'Secondary syphilis', topic: 'tick-spirochete-myco', hue: 'brown', why: 'Trunk with palms and soles, copper to dark brown papules with a rim of scale. Any palm rash in a sexually active person gets serology.', ages: { adult: { ...all('palm sole'), ...all('chest abdomen upperBack lowerBack forearmF', 0.6) } } },
  { id: 'rmsf', name: 'Rocky Mountain spotted fever', topic: 'fever-purpura', hue: 'violet', why: 'Starts at wrists and ankles and moves inward, later palms and soles. Treat on suspicion, before the rash is typical.', ages: { child: { ...all('wrist ankle'), ...all('palm sole forearmF shin', 0.6) }, adult: { ...all('wrist ankle'), ...all('palm sole forearmF shin', 0.6) } } },
  { id: 'hfm', name: 'Hand, foot and mouth disease', topic: 'vesicle-exanthems', why: 'Mouth, palms and soles, and in small children the buttocks, legs and arms.', ages: { infant: { ...all('palm sole chin'), ...all('buttocks groin knee elbow', 0.6) }, child: { ...all('palm sole chin'), ...all('buttocks knee elbow', 0.5) }, adult: all('palm sole chin') } },
  { id: 'em', name: 'Erythema multiforme', topic: 'em-rime', why: 'Targets on the outer side of the limbs, hands and feet, spreading inward. The trunk has few.', ages: { child: { ...all('handB forearmB elbow palm'), ...all('knee foot sole', 0.6) }, adult: { ...all('handB forearmB elbow palm'), ...all('knee foot sole', 0.6) } } },
  { id: 'scab', name: 'Scabies', topic: 'infestations', why: 'Finger webs, wrists, elbows, armpits, belt line, groin and buttocks. Infants also have the scalp, face, palms and soles.', ages: { infant: { ...all('palm sole wrist'), ...all('scalp cheeks axilla groin abdomen neck', 0.6) }, child: { ...all('handB wrist axilla groin'), ...all('elbow abdomen buttocks ankle foot', 0.6) }, adult: { ...all('handB wrist axilla groin'), ...all('elbow abdomen buttocks ankle foot', 0.6) } } },
  { id: 'var', name: 'Varicella', topic: 'vesicle-exanthems', why: 'Crops in all stages at once, densest on the trunk, scalp and face, thin on the limbs.', ages: { child: { ...all('chest abdomen upperBack lowerBack'), ...all('scalp cheeks forehead chin', 0.7), ...all('armF thighF', 0.3) }, adult: { ...all('chest abdomen upperBack lowerBack'), ...all('scalp cheeks forehead chin', 0.7), ...all('armF thighF', 0.3) } } },
  { id: 'sf', name: 'Scarlet fever', topic: 'exanthems', spared: ['chin', 'palm', 'sole'], why: 'Sandpaper papules on the trunk with darker lines of petechiae in the elbow and armpit folds. The skin around the mouth stays pale. On dark skin, feel for the sandpaper.', ages: { child: { ...all('antecubital axilla groin'), ...all('chest abdomen neck upperBack', 0.7), ...all('cheeks', 0.4) } } },
  { id: 'fifth', name: 'Fifth disease', topic: 'exanthems', why: 'Slapped cheeks, then lace on the limbs, trunk and buttocks.', ages: { child: { ...all('cheeks'), ...all('armB forearmB thighF buttocks', 0.7), ...all('chest', 0.3) } } },
  { id: 'ros', name: 'Roseola', topic: 'exanthems', why: 'Appears on the trunk as the fever ends, then neck and limbs.', ages: { infant: { ...all('chest abdomen upperBack'), ...all('neck armF thighF', 0.5) } } },
  { id: 'kd', name: 'Kawasaki disease', topic: 'kawasaki-misc', why: 'Trunk with early accent in the groin, plus lips, conjunctivae, and swollen hands and feet.', ages: { infant: { ...all('groin'), ...all('chest abdomen chin palm sole handB foot', 0.6) }, child: { ...all('groin'), ...all('chest abdomen chin palm sole handB foot', 0.6) } } },
  { id: 'kp', name: 'Keratosis pilaris', topic: 'child-bumps', why: 'Rough follicular papules on the outer upper arms, front of thighs, cheeks and buttocks.', ages: { child: { ...all('armB'), ...all('thighF cheeks buttocks', 0.6) }, adult: { ...all('armB'), ...all('thighF buttocks', 0.6) } } },
  { id: 'dh', name: 'Dermatitis herpetiformis', topic: 'pemphigoid', why: 'Itchy grouped, scratched papules on elbows, knees, sacrum, buttocks and back of the scalp, the same on both sides.', ages: { child: { ...all('elbow knee buttocks'), ...all('lowerBack scalpB', 0.6) }, adult: { ...all('elbow knee buttocks'), ...all('lowerBack scalpB', 0.6) } } },
  { id: 'bp', name: 'Bullous pemphigoid', topic: 'pemphigoid', why: 'Tense blisters on the trunk and in the folds of an older adult.', ages: { adult: { ...all('abdomen thighF axilla groin'), ...all('forearmF antecubital popliteal chest', 0.6) } } },
  { id: 'hs', name: 'Hidradenitis suppurativa', topic: 'hidradenitis', hue: 'violet', why: 'Armpits, groin, under the breasts, buttocks and around the anus.', ages: { child: { ...all('axilla groin'), ...all('buttocks', 0.5) }, adult: { ...all('axilla groin'), ...all('buttocks chest thighF', 0.5) } } },
  { id: 'acne', name: 'Acne', topic: 'acne', why: 'Face, chest and upper back, where sebaceous follicles are largest.', ages: { infant: all('cheeks'), child: { ...all('forehead midface'), ...all('cheeks chin', 0.5) }, adult: { ...all('cheeks chin forehead'), ...all('chest upperBack', 0.6) } } },
  { id: 'sle', name: 'Acute cutaneous lupus', topic: 'cutaneous-lupus', why: 'Cheeks and bridge of the nose with clean folds beside the nose. On the hands the skin between the knuckles.', ages: { child: { ...all('cheeks'), ...all('chest forearmB handB', 0.5) }, adult: { ...all('cheeks'), ...all('chest forearmB handB', 0.5) } } },
  { id: 'dm', name: 'Dermatomyositis', topic: 'dermatomyositis', hue: 'violet', why: 'Eyelids, folds beside the nose, over the knuckles, elbows and knees, and the V and shawl areas.', ages: { child: { ...all('handB elbow knee midface'), ...all('cheeks forehead chest nape', 0.6) }, adult: { ...all('handB elbow knee midface'), ...all('chest upperBack nape neck cheeks', 0.6) } } },
  { id: 'photo', name: 'Light rash (drug or polymorphous)', topic: 'light-rashes', spared: ['axilla', 'buttocks', 'groin'], why: 'Face, V of the neck, outer forearms and backs of hands. Eyelids, behind the ears and under the chin stay clean.', ages: { child: { ...all('cheeks forehead forearmB handB'), ...all('chest nape', 0.6) }, adult: { ...all('cheeks forehead forearmB handB'), ...all('chest nape neck', 0.6) } } },
  { id: 'pct', name: 'Porphyria cutanea tarda', topic: 'light-rashes', why: 'Fragile skin, blisters and scars on the backs of the hands, forearms and face.', ages: { adult: { ...all('handB'), ...all('forearmB cheeks forehead', 0.6) } } },
  { id: 'pv', name: 'Pityriasis versicolor', topic: 'yeast', hue: 'white', why: 'Upper trunk, neck and upper arms. In children the face too.', ages: { child: { ...all('cheeks forehead'), ...all('chest upperBack neck', 0.7) }, adult: { ...all('chest upperBack'), ...all('neck nape armF armB', 0.6) } } },
  { id: 'drug', name: 'Morbilliform drug rash', topic: 'drug-rash', why: 'Trunk first, symmetrical, spreading to the limbs 1 to 4 weeks after a new drug.', ages: { child: { ...all('chest abdomen upperBack lowerBack'), ...all('armF armB thighF thighB', 0.7) }, adult: { ...all('chest abdomen upperBack lowerBack'), ...all('armF armB thighF thighB', 0.7) } } },
  { id: 'iga', name: 'IgA vasculitis', topic: 'vasculitis', hue: 'violet', why: 'Palpable purpura where blood pools and pressure acts: legs and buttocks.', ages: { child: { ...all('shin calf buttocks'), ...all('ankle foot thighB elbow', 0.6) }, adult: { ...all('shin calf buttocks'), ...all('ankle foot thighB', 0.6) } } },
];
/** Rank the atlas for a set of picked regions: 0 to 100. Half for how strongly the picked sites belong to the disease, half for how much of its map is covered, minus points for sites it spares. */
export function rankAtlas(picked: string[], age: AtlasAge) {
  if (!picked.length) return [] as { item: AtlasItem; score: number; hit: string[]; miss: string[]; against: string[] }[];
  return ATLAS.flatMap((item) => {
    const m = item.ages[age]; if (!m) return [];
    const hit = picked.filter((p) => (m[p] ?? 0) > 0); const against = picked.filter((p) => item.spared?.includes(p));
    const total = sumOf(m); const got = picked.reduce((a, p) => a + (m[p] ?? 0), 0);
    const score = Math.round(clamp(50 * (got / picked.length) + 50 * (total > 0 ? got / total : 0) - 30 * against.length, 0, 100));
    return hit.length ? [{ item, score, hit, miss: Object.keys(m).filter((k) => m[k] === 1 && !picked.includes(k)), against }] : [];
  }).sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
}

export const TESTS: SelfTest[] = [
  ...AGE_BANDS.map((a): SelfTest => [`body chart sums to 100, ${a.l}`, sumOf(regionShare(a.v)), 100, 1e-6]),
  ['rule of nines, adult', sumOf(NINES.adult), 100, 1e-9],
  ['rule of nines, infant', sumOf(NINES.infant), 100, 1e-9],
  ['both arms painted, adult nines', ninesPercent(all('armF antecubital armB elbow forearmF wrist forearmB palm handB'), '15+'), 18, 1e-6],
  ['infant head painted', paintedPercent(all('scalp forehead cheeks midface chin scalpB'), '0'), 19, 1e-6],
  ['10 adult hands', handsToPercent(10, false), 9.2, 1e-9],
  ['turnovers in 28 days at 4 days', turnoversIn(28, 4), 7, 1e-9],
  ['cell height at day 14 of 28', cellAt(14, 28).height, 0.5, 1e-9],
  ['epidermis at 70 years', agedEpidermis(70), 0.718, 0.001],
  ['10x eyepiece, 40x objective', magnification(10, 40), 400, 0],
  ['field width, FN 20 at 40x', fieldWidth(20, 40), 0.5, 1e-9],
  ['4 mm punch, 5 mm deep', punchVolume(4, 5), 62.83, 0.01],
  ['3 mm punch, 5 mm deep', punchVolume(3, 5), 35.34, 0.01],
  ['scraping negative, pretest 50%, sens 46%', afterTest(0.5, 0.46, 1, false), 0.351, 0.001],
  ['KOH positive, pretest 60%', afterTest(0.6, 0.733, 0.425, true), 0.657, 0.001],
];
