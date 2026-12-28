import type { SelfTest } from './types';
import { rng } from '@/lib/skin';

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
const r1 = (v: number) => Math.round(v * 10) / 10;

/* ───────────── burns: area ───────────── */
export type LbBand = 'under1' | 'y1' | 'y5' | 'y10' | 'y15' | 'adult';
/** Lund-Browder: head (whole), one thigh, one lower leg. Everything else is fixed. */
export const LB: Record<LbBand, { name: string; head: number; thigh: number; leg: number; body: 'infant' | 'child' | 'adult' }> = {
  under1: { name: 'under 1 year', head: 19, thigh: 5.5, leg: 5, body: 'infant' },
  y1: { name: '1 to 4 years', head: 17, thigh: 6.5, leg: 5, body: 'child' },
  y5: { name: '5 to 9 years', head: 13, thigh: 8, leg: 5.5, body: 'child' },
  y10: { name: '10 to 14 years', head: 11, thigh: 8.5, leg: 6, body: 'child' },
  y15: { name: '15 years', head: 9, thigh: 9, leg: 6.5, body: 'adult' },
  adult: { name: 'adult', head: 7, thigh: 9.5, leg: 7, body: 'adult' },
};
export const lbBand = (years: number): LbBand => (years < 1 ? 'under1' : years < 5 ? 'y1' : years < 10 ? 'y5' : years < 15 ? 'y10' : years < 16 ? 'y15' : 'adult');

/** Percent of the body in ONE drawn shape of a chart region (paired regions have two shapes). */
export function lbShare(band: LbBand): Record<string, number> {
  const { head, thigh, leg } = LB[band]; const h = head / 2;
  return {
    scalp: h * 0.3, forehead: h * 0.2, cheeks: h * 0.1, midface: h * 0.1, chin: h * 0.2, neck: 1, chest: 6, axilla: 0.25, abdomen: 6.5, groin: 1,
    armF: 1.7, antecubital: 0.6, forearmF: 1, wrist: 0.2, palm: 1.25, thighF: thigh / 2 - 0.4, knee: 0.8, shin: leg / 2 - 0.65, ankle: 0.25, foot: 1.75,
    scalpB: h, nape: 1, upperBack: 7, lowerBack: 6, buttocks: 5, armB: 1.7, elbow: 0.6, forearmB: 1.2, handB: 1.25, thighB: thigh / 2 - 0.4, popliteal: 0.8, calf: leg / 2 - 0.4, sole: 1.75,
  };
}
export const PAIRED = new Set(['cheeks', 'axilla', 'armF', 'antecubital', 'forearmF', 'wrist', 'palm', 'thighF', 'knee', 'shin', 'ankle', 'foot', 'armB', 'elbow', 'forearmB', 'handB', 'thighB', 'popliteal', 'calf', 'sole']);
export const lbTotal = (band: LbBand) => Object.entries(lbShare(band)).reduce((s, [id, v]) => s + v * (PAIRED.has(id) ? 2 : 1), 0);

export type Depth = 'superficial' | 'partial' | 'deep' | 'full';
export type BurnPaint = Record<string, Depth>;
/** cell key = region id + ':' + shape index. Superficial burns are not counted. */
export function burnArea(paint: BurnPaint, band: LbBand) {
  const s = lbShare(band); const out = { superficial: 0, partial: 0, deep: 0, full: 0 };
  for (const [cell, d] of Object.entries(paint)) out[d] += s[cell.split(':')[0]] ?? 0;
  return { superficial: r1(out.superficial), partial: r1(out.partial), deep: r1(out.deep), full: r1(out.full), counted: r1(out.partial + out.deep + out.full) };
}

/* ───────────── burns: fluid ───────────── */
export const maintenance = (kg: number) => { const k = clamp(kg, 0, 200); return Math.min(k, 10) * 4 + clamp(k - 10, 0, 10) * 2 + Math.max(0, k - 20); };
export type BurnKind = 'thermal' | 'electrical';
export function burnRate(kg: number, years: number, kind: BurnKind) {
  return kind === 'electrical' ? 4 : years < 14 || kg < 30 ? 3 : 2;
}
export function burnFluid(kg: number, years: number, tbsa: number, hours: number, kind: BurnKind = 'thermal') {
  const w = clamp(kg, 1, 200), a = clamp(tbsa, 0, 100), h = clamp(hours, 0, 24);
  const rate = burnRate(w, years, kind); const total = rate * w * a; const small = w < 30;
  const first = total / 2 / 8, second = total / 2 / 16;
  return {
    rate, total: Math.round(total), first: Math.round(first), second: Math.round(second), now: Math.round(h < 8 ? first : second),
    behind: h < 8 ? Math.round(first * h) : 0, maintenance: small ? Math.round(maintenance(w)) : 0,
    urineLow: Math.round((kind === 'electrical' ? 1 : small ? 1 : 0.5) * w), urineHigh: Math.round((kind === 'electrical' ? 2 : small ? 1 : 0.5) * w), needed: a >= 20,
  };
}
/** Next hour's rate: 10% steps against the urine target. */
export function titrate(rate: number, urine: number, low: number, high: number) {
  if (urine < low) return { rate: Math.round(rate * 1.1), dir: 'up' as const };
  if (urine > Math.max(high, low * 1.5)) return { rate: Math.round(rate * 0.9), dir: 'down' as const };
  return { rate: Math.round(rate), dir: 'hold' as const };
}
export interface ReferIn { area: ReturnType<typeof burnArea>; cells: string[]; paint: BurnPaint; years: number; kg: number; kind: BurnKind; inhalation: boolean; chemical: boolean; highVolt: boolean }
const SPECIAL = ['forehead', 'cheeks', 'midface', 'chin', 'palm', 'handB', 'wrist', 'groin', 'foot', 'sole', 'ankle', 'knee', 'popliteal', 'elbow', 'antecubital', 'axilla'];
export function referral(q: ReferIn) {
  const now: string[] = [], call: string[] = []; const deepAt = q.cells.filter((c) => q.paint[c] === 'deep' || q.paint[c] === 'full');
  if (q.area.full > 0) now.push('Any full-thickness burn');
  if (q.area.partial + q.area.deep >= 10) now.push('Partial thickness on 10% or more of the body');
  if (deepAt.some((c) => SPECIAL.includes(c.split(':')[0]))) now.push('A deep burn on face, hands, feet, genital area or over a joint');
  if (q.inhalation) now.push('Suspected smoke inhalation');
  if (q.chemical) now.push('Chemical burn, any size');
  if (q.kind === 'electrical' && q.highVolt) now.push('Electrical injury of 1,000 volts or more, or lightning');
  if (q.area.partial + q.area.deep > 0 && q.area.partial + q.area.deep < 10) call.push('Partial thickness under 10%: call for advice');
  if (q.area.deep > 0) call.push('Depth may be deep: call for advice');
  if (q.kind === 'electrical' && !q.highVolt) call.push('Low-voltage injury: call, and follow for hidden damage');
  if (q.area.counted > 0 && (q.years <= 14 || q.kg < 30)) call.push('Age 14 or under, or under 30 kg: every such child may benefit from a burn center');
  return { now, call };
}

/* ───────────── fever with petechiae ───────────── */
export interface PetIn { ill: boolean; dist: 'svc' | 'below'; size: number; spreading: boolean; refill: number; temp: number; crp: number; wbc: number; hours: number; cough: boolean }
export type PetLevel = 'treat' | 'observe' | 'home';
export function petechiae(q: PetIn): { level: PetLevel; reasons: { t: string; bad: boolean; src: string }[] } {
  const R: { t: string; bad: boolean; src: string }[] = [];
  if (q.ill) R.push({ t: 'Looks ill. In Boston 8 of 411 children had bacteremia or sepsis, and none of the 357 who looked well did.', bad: true, src: 'em-mandl' });
  if (q.size > 2) R.push({ t: 'A spot over 2 mm is purpura: sensitivity 83%, specificity 88% for meningococcal disease in Nottingham.', bad: true, src: 'em-wells' });
  if (q.spreading) R.push({ t: 'Spots that spread while you watch are a NICE red flag on their own.', bad: true, src: 'em-nice' });
  if (q.refill > 2) R.push({ t: 'Capillary refill over 2 seconds was commoner in meningococcal disease.', bad: true, src: 'em-wells' });
  if (q.dist === 'svc') R.push({ t: 'Only above the nipple line: none of 74 such children in Nottingham had meningococcal disease.', bad: false, src: 'em-wells' });
  else R.push({ t: 'Spots below the nipple line: coughing or vomiting does not explain them.', bad: q.cough, src: 'em-ggc' });
  if (q.crp < 6) R.push({ t: 'CRP under 6 mg/L: no child with meningococcal disease had this in Nottingham. It can still be too early.', bad: false, src: 'em-wells' });
  else R.push({ t: `CRP ${q.crp} mg/L does not clear the child.`, bad: true, src: 'em-wells' });
  const w = q.wbc >= 15 || q.wbc < 5;
  R.push({ t: w ? 'White cells at or above 15,000 or under 5,000: all children with bacteremia in Boston had this.' : 'White cells 5,000 to 14,900: no bacteremia at this count in Boston, but that study held only 8 such children.', bad: w, src: 'em-mandl' });
  const treat = q.ill || q.size > 2 || q.spreading || q.refill > 2;
  if (treat) return { level: 'treat', reasons: R };
  const calm = q.crp < 6 && !w;
  if (calm && q.hours >= 4) return { level: 'home', reasons: R };
  if (calm && q.dist === 'svc' && q.cough && q.temp < 38.5) return { level: 'home', reasons: R };
  if (q.crp >= 6 && w && q.dist === 'below') return { level: 'treat', reasons: [...R, { t: 'Both blood tests abnormal with spots below the nipple line. The Glasgow rule fits: if in any doubt, treat as meningococcal.', bad: true, src: 'em-ggc' }] };
  return { level: 'observe', reasons: R };
}
/** Chance after a finding, from the chance before it (percent in, percent out). */
export function postTest(pre: number, sens: number, spec: number, positive = true) {
  const p = clamp(pre, 0.1, 99) / 100; const lr = positive ? sens / (100 - spec) : (100 - sens) / spec; const o = (p / (1 - p)) * lr;
  return (o / (1 + o)) * 100;
}

export function ceftriaxone(kg: number, years: number, days = 999) {
  const w = clamp(kg, 1, 150);
  if (days <= 28) return { mg: 0, text: 'newborn' as const };
  if (years >= 18 || w >= 40) return { mg: 2000, text: 'adult' as const };
  return { mg: Math.min(4000, Math.round(w * 100)), text: 'child' as const };
}
export function prophylaxis(kg: number, years: number) {
  const w = clamp(kg, 1, 150); const baby = years < 1 / 12;
  return {
    rifampin: baby ? Math.round(w * 5) : Math.min(600, Math.round(w * 10)), rifPerKg: baby ? 5 : 10,
    ceftriaxone: years < 15 ? 125 : 250, cipro: Math.min(500, Math.round(w * 20)), azithro: Math.min(500, Math.round(w * 10)),
  };
}

/* ───────────── necrotizing infection ───────────── */
export interface LrinecIn { crp: number; wbc: number; hb: number; na: number; cr: number; glu: number }
export function lrinec(q: LrinecIn) {
  const rows = [
    { label: 'CRP 150 mg/L or more', pts: q.crp >= 150 ? 4 : 0, max: 4 },
    { label: 'White cells 15 to 25 (1), over 25 (2) thousand/µL', pts: q.wbc > 25 ? 2 : q.wbc >= 15 ? 1 : 0, max: 2 },
    { label: 'Hemoglobin 11 to 13.5 (1), under 11 (2) g/dL', pts: q.hb < 11 ? 2 : q.hb <= 13.5 ? 1 : 0, max: 2 },
    { label: 'Sodium under 135 mmol/L', pts: q.na < 135 ? 2 : 0, max: 2 },
    { label: 'Creatinine over 1.6 mg/dL', pts: q.cr > 1.6 ? 2 : 0, max: 2 },
    { label: 'Glucose over 180 mg/dL', pts: q.glu > 180 ? 1 : 0, max: 1 },
  ];
  return { rows, total: rows.reduce((s, r) => s + r.pts, 0) };
}
/** Teaching timeline (schematic): half-width of fascial death and of visible skin change, 0 to 1, against hours. */
export function fasciaAt(h: number) {
  const t = clamp(h, 0, 72);
  const deep = clamp(0.1 + 0.9 * (1 - Math.exp(-t / 26)), 0.1, 0.95);
  const pink = t < 4 ? 0.08 : clamp(0.08 + (t - 4) * 0.011, 0.08, 0.7);
  const dusk = clamp((t - 24) * 0.016, 0, 0.6); const dead = clamp((t - 48) * 0.017, 0, 0.4);
  return { deep, pink, dusk, dead, bullae: t >= 24, crepitus: t >= 48, numb: t >= 36, pain: t < 36 ? clamp(6 + t * 0.4, 0, 10) : clamp(10 - (t - 36) * 0.22, 2, 10), shock: t >= 24 };
}
export const surgeryDeaths = (h: number) => (h < 6 ? { pct: 19, late: 32, cut: 6 } : h < 12 ? { pct: 19, late: 34, cut: 12 } : { pct: 34, late: 34, cut: 12 });

export interface StaphIn { fever: boolean; rash: boolean; bp: boolean; peel: boolean; systems: number; excluded: boolean }
export function staphTss(q: StaphIn) {
  const met = [q.fever, q.rash, q.bp, q.peel, q.systems >= 3].filter(Boolean).length;
  const cls = !q.excluded ? 'open' : met === 5 ? 'confirmed' : met === 4 ? 'probable' : 'no';
  return { met, cls: cls as 'open' | 'confirmed' | 'probable' | 'no' };
}
export function strepTss(q: { bp: boolean; organs: number; site: 'none' | 'open' | 'sterile' }) {
  const clinical = q.bp && q.organs >= 2;
  return { clinical, cls: (!clinical ? 'no' : q.site === 'sterile' ? 'confirmed' : q.site === 'open' ? 'probable' : 'clinical') as 'no' | 'confirmed' | 'probable' | 'clinical' };
}

/* ───────────── danger signs ───────────── */
export type Sign = 'pain' | 'purple' | 'blister' | 'mucosa' | 'red90' | 'shock' | 'palms' | 'face' | 'immuno' | 'newborn' | 'travel' | 'drug' | 'breath' | 'punched';
export const SIGNS: { id: Sign; l: string; look: string }[] = [
  { id: 'pain', l: 'Skin hurts more than it looks', look: 'Tender skin, or pain far beyond a faint patch. Most rashes itch; few hurt.' },
  { id: 'purple', l: 'Purple spots that do not blanch', look: 'Press with a glass. On dark skin look at the conjunctivae, gums, palms and soles, where the spots stand out.' },
  { id: 'blister', l: 'Blisters or skin that slides', look: 'Rub gently beside a blister: if the sheet moves, the skin is failing.' },
  { id: 'mucosa', l: 'Raw lips, eyes or genital area', look: 'Two raw mucosae with fever is a reaction until proved otherwise.' },
  { id: 'red90', l: 'Erythema almost everywhere', look: 'Deep pink-red on light skin; violet, gray or dark brown with fine scale on dark skin. Feel the heat.' },
  { id: 'shock', l: 'Fast pulse, low pressure, confused', look: 'Shock with any rash: treat first, name it later.' },
  { id: 'breath', l: 'Hoarse, wheezing or tongue swelling', look: 'Airway before skin.' },
  { id: 'palms', l: 'Fever and spots on wrists, ankles, palms', look: 'Flat pink spots early; petechiae only by day 5 or 6 of illness.' },
  { id: 'face', l: 'Swollen face, big nodes, new drug', look: 'Puffy cheeks and earlobes 2 to 8 weeks into a drug.' },
  { id: 'drug', l: 'New drug in the last 8 weeks', look: 'Write the start date of every drug, seizure drugs, sulfa, allopurinol and antibiotics first.' },
  { id: 'punched', l: 'Sudden, same-sized punched-out sores', look: 'Holes of 1 to 3 mm, all alike, on eczema.' },
  { id: 'immuno', l: 'Chemotherapy, transplant or no spleen', look: 'A single dark spot can be the whole warning.' },
  { id: 'newborn', l: 'Under 28 days old', look: 'Vesicles, pustules or sheets of erythema in a newborn: same hour.' },
  { id: 'travel', l: 'Fever after a trip', look: 'Malaria test first, then the rash.' },
];
export interface Danger { id: string; name: string; to?: string; hits: Partial<Record<Sign, number>>; first: string }
export const DANGERS: Danger[] = [
  { id: 'mening', name: 'Meningococcal sepsis', to: 'fever-purpura', hits: { purple: 3, shock: 3, pain: 1, travel: 1 }, first: 'Ceftriaxone now, droplet mask, fluids.' },
  { id: 'necfasc', name: 'Necrotizing infection', to: 'necrotizing-toxic', hits: { pain: 3, shock: 2, blister: 1, purple: 1, immuno: 1 }, first: 'Surgeon to the bedside, antibiotics, no wait for imaging.' },
  { id: 'tss', name: 'Toxic shock syndrome', to: 'necrotizing-toxic', hits: { red90: 2, shock: 3, mucosa: 1, palms: 1 }, first: 'Remove the source, fluids, antibiotics with clindamycin or linezolid.' },
  { id: 'sjs', name: 'SJS or TEN', to: 'sjs-ten', hits: { pain: 2, blister: 3, mucosa: 3, drug: 3 }, first: 'Stop the drug today; burn center or ICU.' },
  { id: 'dress', name: 'DRESS', to: 'dress-agep', hits: { face: 3, drug: 3, red90: 1 }, first: 'Stop the drug; blood count, liver, kidney, heart.' },
  { id: 'rmsf', name: 'Rocky Mountain spotted fever', to: 'tick-spirochete-myco', hits: { palms: 3, purple: 2, shock: 1, travel: 1 }, first: 'Doxycycline at any age, before any result.' },
  { id: 'anaph', name: 'Anaphylaxis', to: 'angioedema', hits: { breath: 4, shock: 2, drug: 1 }, first: 'Epinephrine into the outer thigh.' },
  { id: 'eh', name: 'Eczema herpeticum', to: 'vesicle-exanthems', hits: { punched: 4, pain: 2, face: 0 }, first: 'Acyclovir the same day; eye check if the face is involved.' },
  { id: 'eg', name: 'Ecthyma gangrenosum or fungal emboli', to: 'systemic-signs', hits: { immuno: 3, purple: 1, shock: 1 }, first: 'Antipseudomonal drug within 1 hour, cultures, biopsy.' },
  { id: 'nb', name: 'Neonatal herpes or sepsis', to: 'newborn-blisters', hits: { newborn: 4, blister: 1, shock: 1 }, first: 'Cultures and HSV PCR, then antibiotics and acyclovir.' },
  { id: 'ssss', name: 'Staphylococcal scalded skin', to: 'impetigo-ssss', hits: { blister: 2, pain: 2, red90: 1, newborn: 1 }, first: 'Anti-staphylococcal drug, fluids, no tape on the skin.' },
  { id: 'erythro', name: 'Erythroderma', to: 'burns-erythroderma', hits: { red90: 3, drug: 1 }, first: 'Warm room, fluids, electrolytes, stop suspect drugs.' },
  { id: 'vhf', name: 'Malaria, dengue or viral hemorrhagic fever', to: 'exanthems', hits: { travel: 3, purple: 1, shock: 1 }, first: 'Malaria test at once; isolate if the trip was to an outbreak area within 21 days.' },
];
export function rankDangers(on: Sign[]) {
  return DANGERS.map((d) => ({ d, s: on.reduce((a, x) => a + (d.hits[x] ?? 0), 0), why: on.filter((x) => (d.hits[x] ?? 0) > 0) })).filter((x) => x.s > 1).sort((a, b) => b.s - a.s);
}

/* ───────────── erythroderma ───────────── */
export type Clue = 'plaques' | 'nails' | 'flex' | 'drug' | 'years' | 'nodes' | 'islands' | 'pustules' | 'pain' | 'baby' | 'keratoderma';
export const CLUES: { id: Clue; l: string }[] = [
  { id: 'plaques', l: 'Sharp plaques earlier, or oral steroid just stopped' }, { id: 'nails', l: 'Nail pits or oil spots' }, { id: 'flex', l: 'Itchy creases since childhood' },
  { id: 'drug', l: 'New drug 2 to 8 weeks ago' }, { id: 'years', l: 'Months of "eczema" in an older adult that never cleared' }, { id: 'nodes', l: 'Big lymph nodes and fierce itch' }, { id: 'islands', l: 'Islands of clear skin, orange tint' },
  { id: 'keratoderma', l: 'Thick, waxy palms and soles' }, { id: 'pustules', l: 'Sheets of pinpoint pustules and fever' }, { id: 'pain', l: 'Tender skin that peels at the folds' }, { id: 'baby', l: 'Under 3 months old' },
];
export const CAUSES: { id: string; name: string; to?: string; w: Partial<Record<Clue, number>>; test: string }[] = [
  { id: 'pso', name: 'Psoriasis', to: 'psoriasis-care', w: { plaques: 3, nails: 3, keratoderma: 1, pustules: 1 }, test: 'Look for one old plaque: scalp, elbows, navel, nails. No systemic steroid.' },
  { id: 'ecz', name: 'Atopic or other eczema', to: 'ad-treatment', w: { flex: 3, years: 1, nodes: 1 }, test: 'History since childhood, swab weeping areas, look for punched-out sores.' },
  { id: 'drug', name: 'Drug reaction', to: 'dress-agep', w: { drug: 4, nodes: 1 }, test: 'Drug calendar, eosinophils, liver, creatinine.' },
  { id: 'ctcl', name: 'Cutaneous T-cell lymphoma (Sézary)', to: 'rare-skin-cancers', w: { years: 3, nodes: 3, keratoderma: 1 }, test: 'Repeat biopsies, blood flow cytometry, T-cell clone.' },
  { id: 'prp', name: 'Pityriasis rubra pilaris', to: 'psoriasis', w: { islands: 4, keratoderma: 3 }, test: 'Biopsy; look for bumps around hairs on knuckles.' },
  { id: 'gpp', name: 'Generalized pustular psoriasis', to: 'psoriasis-care', w: { pustules: 4, plaques: 1 }, test: 'Gram stain, calcium, albumin; spesolimab.' },
  { id: 'ssss', name: 'Scalded skin or toxic shock', to: 'impetigo-ssss', w: { pain: 4, baby: 1 }, test: 'Cultures of nose, throat and any pus; blood pressure.' },
  { id: 'baby', name: 'Ichthyosis or immune deficiency of infancy', to: 'ichthyosis', w: { baby: 4, nodes: 1, keratoderma: 1 }, test: 'Lymphocyte counts and subsets, IgE, gene panel, biopsy.' },
];
export function rankCauses(on: Clue[]) { return CAUSES.map((c) => ({ c, s: on.reduce((a, x) => a + (c.w[x] ?? 0), 0) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s); }
/** Schematic losses, 0 to 1, for the gauges. */
export function losses(bsa: number, cause: 'psoriasis' | 'eczema') {
  const k = clamp(bsa, 0, 100) / 100;
  return { heat: k, water: k, protein: Math.round((cause === 'psoriasis' ? 30 : 15) * clamp((bsa - 10) / 80, 0, 1)) };
}

/* ───────────── isolation (CDC appendix A, table 2) ───────────── */
export interface IsoIn { rash: 'petechial' | 'vesicular' | 'maculopapular' | 'wound'; vhf: boolean; localized: boolean; cough: boolean; gas: boolean }
export function isolation(q: IsoIn) {
  const o = { airborne: false, droplet: false, contact: false, eye: false, until: '', why: '' };
  if (q.rash === 'petechial') { o.droplet = true; o.until = 'the first 24 hours of the right antibiotic'; o.why = 'Think meningococcus. A mask at the door for you and the patient.'; if (q.vhf) { o.contact = true; o.eye = true; o.until = 'viral hemorrhagic fever is ruled out'; o.why = 'Fever with bleeding spots after a trip to an outbreak area: add gown, gloves and eye cover, and call public health.'; } }
  if (q.rash === 'vesicular') { if (q.localized) { o.contact = true; o.until = 'the sores are crusted'; o.why = 'Herpes simplex or shingles in one dermatome in a healthy host spreads by touch.'; } else { o.airborne = true; o.contact = true; o.until = 'all lesions are crusted or varicella is ruled out'; o.why = 'Widespread vesicles: chickenpox, disseminated zoster or smallpox-like illness until a swab answers.'; } }
  if (q.rash === 'maculopapular') { if (q.cough) { o.airborne = true; o.until = 'measles is ruled out'; o.why = 'Rash with fever, cough and runny nose is measles until proved otherwise. Negative-pressure room, N95, immune staff only.'; } else { o.until = 'you have a name for it'; o.why = 'Standard precautions. Add a mask if a cough appears.'; } }
  if (q.rash === 'wound') { o.contact = true; o.until = 'the drainage stops or a dressing holds it'; o.why = 'An open draining wound that no dressing contains.'; if (q.gas) { o.droplet = true; o.why = 'Invasive group A strep: droplet for the first 24 hours of treatment, contact while it drains.'; } }
  return o;
}

/* ───────────── door triage: generated vital signs ───────────── */
export type Level = 'now' | 'today' | 'clinic';
export const LEVEL_NAME: Record<Level, string> = { now: 'Treat now', today: 'Same day', clinic: 'Clinic visit' };
/** Upper pulse and lower systolic limits used only to flag generated values. */
export function normals(years: number) { return years < 0.08 ? { hr: 160, sbp: 60 } : years < 1 ? { hr: 160, sbp: 70 } : years < 10 ? { hr: years < 5 ? 140 : 120, sbp: Math.round(70 + 2 * years) } : { hr: 100, sbp: 90 }; }
export interface VitalSpec { hr: [number, number]; sbp: [number, number]; t: [number, number]; crt: [number, number] }
export function vitals(spec: VitalSpec, seed: number) {
  const R = rng(seed * 7 + 3); const p = ([a, b]: [number, number]) => a + R() * (b - a);
  return { hr: Math.round(p(spec.hr)), sbp: Math.round(p(spec.sbp)), t: Math.round(p(spec.t) * 10) / 10, crt: Math.round(p(spec.crt)) };
}
/** Order of n items that never repeats within a round. */
export function shuffle(n: number, seed: number) {
  const a = Array.from({ length: n }, (_, i) => i); const R = rng(seed + 1);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const demo: BurnPaint = { 'chest:0': 'partial', 'armF:0': 'deep', 'neck:0': 'superficial' };
export const TESTS: SelfTest[] = [
  ['em Lund-Browder adult sums to 100', lbTotal('adult'), 100, 0.001],
  ['em Lund-Browder infant sums to 100', lbTotal('under1'), 100, 0.001],
  ['em Lund-Browder 1 to 4 years sums to 100', lbTotal('y1'), 100, 0.001],
  ['em Lund-Browder 5 to 9 years sums to 100', lbTotal('y5'), 100, 0.001],
  ['em superficial burn not counted', burnArea(demo, 'adult').counted, 7.7, 0.001],
  ['em adult 70 kg 30%: 2 x 70 x 30', burnFluid(70, 40, 30, 0).total, 4200, 0.5],
  ['em adult 70 kg 30%: first 8 h rate', burnFluid(70, 40, 30, 2).now, 263, 0.6],
  ['em adult 70 kg 30%: later rate', burnFluid(70, 40, 30, 10).now, 131, 0.6],
  ['em child 15 kg 25%: 3 x 15 x 25', burnFluid(15, 3, 25, 0).total, 1125, 0.5],
  ['em child 15 kg maintenance 4-2-1', maintenance(15), 50, 0.001],
  ['em adult 80 kg urine target', burnFluid(80, 40, 30, 0).urineLow, 40, 0.5],
  ['em child 15 kg urine target', burnFluid(15, 3, 25, 0).urineLow, 15, 0.5],
  ['em ceftriaxone 12 kg child', ceftriaxone(12, 2).mg, 1200, 0.5],
  ['em rifampin 80 kg capped', prophylaxis(80, 40).rifampin, 600, 0.5],
  ['em LRINEC full score', lrinec({ crp: 200, wbc: 26, hb: 10, na: 130, cr: 2, glu: 200 }).total, 13, 0.001],
  ['em LRINEC early case', lrinec({ crp: 90, wbc: 16, hb: 13, na: 137, cr: 1, glu: 110 }).total, 2, 0.001],
  ['em purpura at 1% before', postTest(1, 83, 88), 6.53, 0.05],
  ['em LRINEC under 6 at 30% before', postTest(30, 68.2, 84.8, false), 13.85, 0.1],
];
