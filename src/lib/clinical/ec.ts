import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);

/* ───────────── EASI and POEM ───────────── */
export type RegionId = 'head' | 'upper' | 'trunk' | 'lower';
export type SignId = 'erythema' | 'papulation' | 'excoriation' | 'lichenification';
export const REGIONS: { id: RegionId; name: string; note: string }[] = [
  { id: 'head', name: 'Head and neck', note: 'face, scalp and neck' },
  { id: 'upper', name: 'Upper limbs', note: 'arms, elbow creases and hands' },
  { id: 'trunk', name: 'Trunk', note: 'chest, belly, back and groin' },
  { id: 'lower', name: 'Lower limbs', note: 'buttocks, legs, knee creases and feet' },
];
export const SIGNS: SignId[] = ['erythema', 'papulation', 'excoriation', 'lichenification'];
export interface RegionScore { area: number; erythema: number; papulation: number; excoriation: number; lichenification: number }
export type EasiInput = Record<RegionId, RegionScore>;

/** Share of the region with active eczema, in percent, to the 0 to 6 area score. */
export function areaScore(pct: number) {
  const p = clamp(pct, 0, 100);
  if (p <= 0) return 0;
  if (p < 10) return 1;
  if (p < 30) return 2;
  if (p < 50) return 3;
  if (p < 70) return 4;
  if (p < 90) return 5;
  return 6;
}
/** Region weights change on the 8th birthday, because a young child has a large head and short legs. */
export const weights = (ageYears: number): Record<RegionId, number> => (ageYears < 8 ? { head: 0.2, upper: 0.2, trunk: 0.3, lower: 0.3 } : { head: 0.1, upper: 0.2, trunk: 0.3, lower: 0.4 });
export const signSum = (r: RegionScore) => SIGNS.reduce((s, k) => s + clamp(r[k], 0, 3), 0);
export const regionEasi = (id: RegionId, r: RegionScore, ageYears: number) => signSum(r) * areaScore(r.area) * weights(ageYears)[id];
export const easi = (x: EasiInput, ageYears: number) => REGIONS.reduce((s, g) => s + regionEasi(g.id, x[g.id], ageYears), 0);
/** Bands of Leshem 2015 as printed in the EASI practical guide. */
export function easiBand(v: number) {
  const e = Math.round(clamp(v, 0, 72) * 10) / 10;
  if (e === 0) return { i: 0, name: 'clear' };
  if (e <= 1) return { i: 1, name: 'almost clear' };
  if (e <= 7) return { i: 2, name: 'mild' };
  if (e <= 21) return { i: 3, name: 'moderate' };
  if (e <= 50) return { i: 4, name: 'severe' };
  return { i: 5, name: 'very severe' };
}
export function poemBand(v: number) {
  const p = Math.round(clamp(v, 0, 28));
  if (p <= 2) return { i: 0, name: 'clear or almost clear' };
  if (p <= 7) return { i: 2, name: 'mild' };
  if (p <= 16) return { i: 3, name: 'moderate' };
  if (p <= 24) return { i: 4, name: 'severe' };
  return { i: 5, name: 'very severe' };
}
export const poemTotal = (a: number[]) => a.reduce((s, v) => s + clamp(v, 0, 4), 0);

/* ───────────── Amounts of cream ───────────── */
export type SiteId = 'face' | 'arms' | 'hands' | 'trunk' | 'legs' | 'feet';
/** Adult fingertip units for each site, both sides counted. */
export const SITE_FTU: Record<SiteId, { name: string; ftu: number }> = {
  face: { name: 'Face and neck', ftu: 2.5 }, arms: { name: 'Both arms', ftu: 6 }, hands: { name: 'Both hands', ftu: 2 },
  trunk: { name: 'Trunk, front and back', ftu: 14 }, legs: { name: 'Both legs', ftu: 12 }, feet: { name: 'Both feet', ftu: 4 },
};
export const SITE_IDS = Object.keys(SITE_FTU) as SiteId[];
/** Share of the adult amount: a quarter in the first year, a third at 4 years; straight lines between these points and 16 years. */
export function ageShare(years: number) {
  const y = clamp(years, 0, 90);
  if (y <= 1) return 0.25;
  if (y <= 4) return 0.25 + ((y - 1) / 3) * (1 / 3 - 0.25);
  if (y <= 16) return 1 / 3 + ((y - 4) / 12) * (2 / 3);
  return 1;
}
export const gramsOnce = (sites: SiteId[], years: number) => sites.reduce((s, k) => s + SITE_FTU[k].ftu, 0) * 0.5 * ageShare(years);
export const gramsPerWeek = (once: number, perDay: number, daysPerWeek: number) => once * clamp(perDay, 0, 4) * clamp(daysPerWeek, 0, 7);

/* ───────────── Trials ───────────── */
/** Number needed to treat from two response rates in percent. 0 when there is no gain. */
export function nnt(active: number, control: number) {
  const d = active - control;
  return d > 0 ? Math.ceil(100 / d - 1e-9) : 0;
}
export interface TrialArm { id: string; drug: string; name: string; who: string; topical: boolean; week: number; active: number; control: number; ci?: string; route: string; src: string }
export const TRIALS: TrialArm[] = [
  { id: 'dupi-tot', drug: 'Dupilumab', name: 'LIBERTY AD PRESCHOOL', who: '6 months to under 6 years, 162 children', topical: true, week: 16, active: 53, control: 11, ci: '42 points (29 to 55)', route: 'injection every 4 weeks', src: 'ec-paller22' },
  { id: 'dupi-child', drug: 'Dupilumab', name: 'LIBERTY AD PEDS', who: '6 to 11 years, severe disease, 367 children', topical: true, week: 16, active: 69.7, control: 26.8, route: 'injection every 4 weeks', src: 'ec-paller20' },
  { id: 'dupi-teen', drug: 'Dupilumab', name: 'LIBERTY AD ADOL', who: '12 to 17 years, 251 adolescents', topical: false, week: 16, active: 41.5, control: 8.2, ci: '33.2 points (21.1 to 45.4)', route: 'injection every 2 weeks', src: 'ec-simpson20' },
  { id: 'tralo', drug: 'Tralokinumab', name: 'ECZTRA 6', who: '12 to 17 years, 289 adolescents', topical: false, week: 16, active: 27.8, control: 6.4, ci: '22.0 points (12.0 to 32.0)', route: 'injection every 2 weeks, 300 mg arm', src: 'ec-ecztra6' },
  { id: 'lebri', drug: 'Lebrikizumab', name: 'ADvocate1', who: '12 years and older, 424 people', topical: false, week: 16, active: 58.8, control: 16.2, route: 'injection every 2 weeks', src: 'ec-advocate' },
  { id: 'nemo', drug: 'Nemolizumab', name: 'ARCADIA 1', who: '12 years and older, 941 people', topical: true, week: 16, active: 44, control: 29, ci: '14.9 points (7.8 to 22.0)', route: 'injection every 4 weeks', src: 'ec-arcadia' },
  { id: 'upa', drug: 'Upadacitinib 15 mg', name: 'Measure Up 1', who: '12 years and older, 847 people', topical: false, week: 16, active: 70, control: 16, ci: '53.3 points (46.4 to 60.2)', route: 'tablet once a day', src: 'ec-measureup' },
  { id: 'abro', drug: 'Abrocitinib 100 mg', name: 'JADE MONO-1', who: '12 years and older, 387 people', topical: false, week: 12, active: 40, control: 12, route: 'tablet once a day', src: 'ec-jade1' },
];

/* ───────────── The itch loop: a teaching model, not data ───────────── */
export const LOOP_NODES = ['Leaky barrier', 'Staph on the skin', 'Type 2 signals', 'Itch', 'Scratching'] as const;
export type Block = 'moist' | 'antiinf' | 'il413' | 'il31' | 'jak' | 'bleach' | 'nails' | 'antihist';
/** link strength from row to column */
const LINK: number[][] = [
  [0, 0.42, 0.46, 0.12, 0],
  [0.14, 0, 0.3, 0.08, 0],
  [0.34, 0.18, 0, 0.72, 0],
  [0, 0, 0, 0, 0.92],
  [0.52, 0.24, 0.12, 0, 0],
];
const BASE = [12, 6, 12, 6, 2];
/** Share of the link that stays open for each choice. */
export function linkMatrix(on: Partial<Record<Block, boolean>>) {
  const m = LINK.map((r) => [...r]);
  const cut = (i: number, j: number, k: number) => { m[i][j] *= k; };
  if (on.moist) { cut(0, 1, 0.6); cut(0, 2, 0.6); cut(4, 0, 0.8); }
  if (on.antiinf) for (let j = 0; j < 5; j++) cut(2, j, 0.45);
  if (on.il413) { cut(2, 0, 0.25); cut(2, 1, 0.4); cut(2, 3, 0.4); }
  if (on.il31) cut(2, 3, 0.35);
  if (on.jak) { cut(2, 0, 0.35); cut(2, 3, 0.2); }
  if (on.bleach) { cut(0, 1, 0.55); cut(1, 2, 0.6); cut(1, 0, 0.7); }
  if (on.nails) cut(4, 0, 0.7);
  return m; // antihistamines cut nothing: this itch does not run on histamine
}
export function loopStep(x: number[], m: number[][]) {
  return x.map((v, j) => {
    const target = clamp(BASE[j] + x.reduce((s, u, i) => s + u * m[i][j], 0), 0, 100);
    return v + 0.35 * (target - v);
  });
}
/** Levels day by day. */
export function loopRun(on: Partial<Record<Block, boolean>>, days: number, start: number[] = [70, 65, 72, 75, 70]) {
  const m = linkMatrix(on); const out = [start];
  for (let d = 0; d < clamp(days, 0, 60); d++) out.push(loopStep(out[out.length - 1], m));
  return out;
}

/* ───────────── Atopic dermatitis or something else ───────────── */
export type AgeBand = 'infant' | 'child' | 'adult';
export type Clue = 'itchNight' | 'family' | 'flex' | 'cheeks' | 'atopy' | 'dry' | 'burrow' | 'foldsGreasy' | 'noItch' | 'diaper' | 'ftt' | 'infections' | 'bleed' | 'bamboo' | 'silver' | 'ring' | 'oneSite' | 'lateOnset' | 'hypo' | 'nodes';
export const CLUES: { id: Clue; label: string }[] = [
  { id: 'flex', label: 'Elbow and knee creases' }, { id: 'cheeks', label: 'Cheeks and outer limbs' }, { id: 'atopy', label: 'Asthma, hay fever or a parent with them' }, { id: 'dry', label: 'Dry skin all over' },
  { id: 'itchNight', label: 'Itch wakes the patient' }, { id: 'family', label: 'Others at home itch' }, { id: 'burrow', label: 'Palms, soles, webs or a thread-like line' },
  { id: 'foldsGreasy', label: 'Greasy scale, armpits or neck folds' }, { id: 'noItch', label: 'No itch, sleeps well' }, { id: 'diaper', label: 'Around the mouth and in the diaper area' },
  { id: 'ftt', label: 'Poor growth or chronic diarrhea' }, { id: 'infections', label: 'Repeated deep infections' }, { id: 'bleed', label: 'Bruises, petechiae, low platelets' }, { id: 'bamboo', label: 'Red scaly since birth, short brittle hair' },
  { id: 'silver', label: 'Sharp plaques, thick silvery scale' }, { id: 'ring', label: 'Rings with a scaly edge' }, { id: 'oneSite', label: 'Only where one product touches' }, { id: 'lateOnset', label: 'Began in adult life, no atopy' },
  { id: 'hypo', label: 'Pale patches that never itch, trunk and buttocks' }, { id: 'nodes', label: 'Swollen nodes or weight loss' },
];
export interface Mimic { id: string; name: string; points: Partial<Record<Clue, number>>; ages: AgeBand[]; next: string; red?: boolean }
export const MIMICS: Mimic[] = [
  { id: 'ad', name: 'Atopic dermatitis', ages: ['infant', 'child', 'adult'], points: { flex: 3, cheeks: 3, atopy: 2, dry: 2, itchNight: 2, noItch: -5, lateOnset: -2, diaper: -2, oneSite: -1 }, next: 'Itch is required. Then count the UK criteria: 3 of 5 make the diagnosis. No blood test is needed.' },
  { id: 'scabies', name: 'Scabies', ages: ['infant', 'child', 'adult'], points: { burrow: 4, family: 4, itchNight: 2, noItch: -3 }, next: 'Look for a burrow with the dermatoscope and scrape it. Treat every contact on the same day. See [[infestations]].' },
  { id: 'seb', name: 'Seborrheic dermatitis', ages: ['infant', 'adult'], points: { foldsGreasy: 5, noItch: 2, cheeks: 1, flex: -1 }, next: 'Infant: comb out the scale with oil; it fades by about 6 months. Adult: an antifungal shampoo and cream.' },
  { id: 'pso', name: 'Psoriasis', ages: ['infant', 'child', 'adult'], points: { silver: 5, diaper: 1, foldsGreasy: 1 }, next: 'Check scalp, navel, nails and the cleft between the buttocks. See [[psoriasis]].' },
  { id: 'tinea', name: 'Tinea', ages: ['child', 'adult'], points: { ring: 5, oneSite: 1 }, next: 'Scrape the edge for a KOH mount before any steroid. See [[tinea]].' },
  { id: 'acd', name: 'Allergic contact dermatitis', ages: ['infant', 'child', 'adult'], points: { oneSite: 5, lateOnset: 2, silver: -1 }, next: 'Take the product away for 2 to 4 weeks and patch test. See [[contact-dermatitis]].' },
  { id: 'zinc', name: 'Zinc deficiency', ages: ['infant'], points: { diaper: 5, ftt: 3, noItch: 1 }, next: 'Measure serum zinc and alkaline phosphatase. Rash around mouth, eyes and diaper area with irritability.', red: true },
  { id: 'netherton', name: 'Netherton syndrome', ages: ['infant', 'child'], points: { bamboo: 6, ftt: 2, infections: 1 }, next: 'Look at the eyebrow hair for bamboo nodes. Avoid strong steroids and tacrolimus: the skin absorbs too much. See [[ichthyosis]].', red: true },
  { id: 'immune', name: 'Inborn error of immunity', ages: ['infant', 'child'], points: { infections: 4, ftt: 3, bleed: 5, nodes: 3 }, next: 'Blood count with platelet size and eosinophils, IgG, IgA, IgM, IgE and lymphocyte subsets now; call immunology.', red: true },
  { id: 'ctcl', name: 'Cutaneous T-cell lymphoma', ages: ['child', 'adult'], points: { hypo: 5, lateOnset: 3, nodes: 3, noItch: 1 }, next: 'Biopsy a patch that has had no steroid for some weeks. Pale patches are a common form in children and on dark skin. See [[rare-skin-cancers]].', red: true },
];
export function rankMimics(age: AgeBand, on: Partial<Record<Clue, boolean>>) {
  return MIMICS.filter((m) => m.ages.includes(age)).map((m) => {
    const hits = (Object.keys(m.points) as Clue[]).filter((c) => on[c] && (m.points[c] ?? 0) > 0);
    const misses = (Object.keys(m.points) as Clue[]).filter((c) => on[c] && (m.points[c] ?? 0) < 0);
    const score = [...hits, ...misses].reduce((s, c) => s + (m.points[c] ?? 0), 0);
    return { m, score: Math.max(0, score), hits, misses };
  }).sort((a, b) => b.score - a.score);
}

/* ───────────── Treatment plan ───────────── */
export interface PlanIn { years: number; easi: number; sites: SiteId[]; flares: number; infected: boolean; herpes: boolean; failedTopical: boolean; failedBiologic: boolean; daysOff: number }
export type Step = 0 | 1 | 2 | 3 | 4;
export const STEP_NAMES = ['Skin care every day', 'Topical anti-inflammatory for the flare', 'Weekend (proactive) treatment', 'Wet wraps, light, referral', 'Systemic treatment'];
export function planStep(p: PlanIn): Step {
  const b = easiBand(p.easi).i;
  if (b <= 1) return p.flares >= 4 ? 2 : 0;
  if (p.failedTopical && b >= 3) return 4;
  if (b >= 4) return 3;
  return p.flares >= 4 ? 2 : 1;
}
/** Steroid class for body sites other than the face, by age, from the AAP outline. */
export function bodySteroid(years: number, band: number) {
  if (years < 2) return { name: 'hydrocortisone 2.5% ointment', cls: 'low potency' };
  if (years < 6) return band >= 3 ? { name: 'triamcinolone 0.1% ointment', cls: 'mid potency' } : { name: 'hydrocortisone 2.5% ointment', cls: 'low potency' };
  return band >= 4 ? { name: 'mometasone 0.1% ointment', cls: 'upper mid to high potency' } : { name: 'triamcinolone 0.1% ointment', cls: 'mid potency' };
}
export function systemicOptions(years: number, failedBiologic: boolean): string[] {
  if (years < 0.5) return ['No drug is labeled under 6 months. Refer to pediatric dermatology.'];
  if (years < 12) return ['Dupilumab, from 6 months, dosed by weight', 'Light treatment, from the age when the child can stand still alone'];
  const list = ['Dupilumab', 'Tralokinumab or lebrikizumab (IL-13)', 'Nemolizumab with topical treatment (IL-31 receptor)'];
  return failedBiologic ? [...list, 'Upadacitinib 15 mg or abrocitinib 100 mg a day: labeled after other systemic treatment has failed'] : [...list, 'Oral JAK inhibitor: only after another systemic drug has failed (US label)'];
}

/** Dupilumab for atopic dermatitis under 18 years, by weight (US label). */
export function dupilumabDose(years: number, kg: number) {
  const w = clamp(kg, 3, 150);
  if (years < 0.5) return { load: 0, dose: 0, every: 0 };
  if (years < 6) return w < 5 ? { load: 0, dose: 0, every: 0 } : w < 15 ? { load: 0, dose: 200, every: 4 } : { load: 0, dose: 300, every: 4 };
  if (years < 18) return w < 30 ? { load: 600, dose: 300, every: 4 } : w < 60 ? { load: 400, dose: 200, every: 2 } : { load: 600, dose: 300, every: 2 };
  return { load: 600, dose: 300, every: 2 };
}
/** Plausible middle weight in kg for an age, used only to start a slider. */
export const usualWeight = (years: number) => Math.round(years < 1 ? 4 + years * 6 : years < 10 ? 8 + years * 2.4 : years < 16 ? 32 + (years - 10) * 5 : 70);

/* ───────────── Eczema herpeticum ───────────── */
export const acyclovirOral = (kg: number) => Math.min(800, Math.round(clamp(kg, 3, 120) * 20));
export const acyclovirIv = (kg: number) => Math.round(clamp(kg, 3, 120) * 10);

/* ───────────── Patch test ───────────── */
export type Grade = '-' | '?' | '+' | '++' | '+++' | 'IR';
export const GRADES: Grade[] = ['-', '?', '+', '++', '+++', 'IR'];
export const isPositive = (g: Grade) => g === '+' || g === '++' || g === '+++';
/** What a series of readings means. */
export function readSeries(g48: Grade, g96: Grade, g168: Grade): { verdict: 'allergic' | 'late' | 'irritant' | 'doubtful' | 'negative'; why: string } {
  if (isPositive(g96)) return { verdict: 'allergic', why: 'Raised at 96 hours: the reaction holds or grows after the patch is off. That is allergy.' };
  if (isPositive(g168)) return { verdict: 'late', why: 'Flat at 96 hours, raised on day 7: a late allergic reaction. Metals, corticosteroids and neomycin do this. Without the third reading it is missed.' };
  if (g48 === 'IR' || g96 === 'IR' || (isPositive(g48) && !isPositive(g96))) return { verdict: 'irritant', why: 'Strongest when the patch comes off, then fading: irritation, not allergy.' };
  if (g96 === '?' || g168 === '?' || g48 === '?') return { verdict: 'doubtful', why: 'Faint flat color only. Do not label it an allergy. Repeat it or do a use test.' };
  return { verdict: 'negative', why: 'No reaction at any reading.' };
}
/** More than five positives that are not from one chemical family should raise the question of an excited back. */
export const angryBack = (positives: number, activeEczema: boolean) => positives >= 5 && activeEczema;

/* ───────────── Poison ivy ───────────── */
export const washWindow = (min: number): 0 | 1 | 2 => (min <= 10 ? 0 : min <= 30 ? 1 : 2);
/** Expected start of the rash in days, low and high, for a first and for a repeat exposure. */
export const ivyOnset = (sensitized: boolean): [number, number] => (sensitized ? [1, 3] : [10, 14]);
/** Teaching curve of rash strength, 0 to 1, for skin that takes up the oil fast (thin) or slowly (thick). */
export function ivyLevel(day: number, start: number, thick: number, treatedFrom: number | null, treatDays: number) {
  const s = start + clamp(thick, 0, 1) * 4; const t = day - s;
  if (t <= 0) return 0;
  let v = t < 3 ? t / 3 : Math.max(0, 1 - (t - 3) / 15);
  if (treatedFrom !== null && day >= treatedFrom) {
    const end = treatedFrom + treatDays;
    if (day <= end) v *= Math.max(0.12, 1 - (day - treatedFrom) / 3);
    else v = Math.min(v, Math.max(0.12, (day - end) / 2.5));
  }
  return clamp(v, 0, 1);
}
/** Prednisone taper over 3 weeks: full dose for a week, half, then a quarter. */
export function ivyTaper(kg: number, child: boolean): number[] {
  const full = Math.min(60, clamp(kg, 5, 200) * (child ? 0.5 : 1));
  return [full, full / 2, full / 4].map((v) => Math.max(1, Math.round(v / 2.5) * 2.5));
}

/* ───────────── Red leg ───────────── */
export interface LegIn { both: boolean; warm: boolean; fever: boolean; wbc: boolean; hr: boolean; age70: boolean; scale: boolean; itch: boolean; varicose: boolean; hardBand: boolean; calfSwell: boolean; cream: boolean; acute: boolean }
export const alt70 = (l: LegIn) => (l.both ? 0 : 3) + (l.wbc ? 1 : 0) + (l.hr ? 1 : 0) + (l.age70 ? 2 : 0);
export interface LegDx { id: string; name: string; score: number; why: string[]; next: string }
export function legRank(l: LegIn): LegDx[] {
  const w = (list: [boolean, number, string][]) => ({ score: Math.max(0, list.reduce((s, [c, p]) => s + (c ? p : 0), 0)), why: list.filter(([c, p]) => c && p > 0).map(([, , t]) => t) });
  const rows: LegDx[] = [
    { id: 'stasis', name: 'Stasis dermatitis', ...w([[l.both, 3, 'both legs'], [l.scale, 3, 'scale'], [l.itch, 2, 'itch'], [l.varicose, 3, 'varicose veins, brown stain'], [l.fever, -3, ''], [!l.acute, 1, 'weeks to months']]), next: 'Mid-potency steroid ointment twice a day for 1 to 2 weeks, then compression for life once the pulses are felt or the ankle-brachial index is safe.' },
    { id: 'cellulitis', name: 'Cellulitis', ...w([[!l.both, 3, 'one leg'], [l.warm, 2, 'warm and tender'], [l.fever, 3, 'fever'], [l.wbc, 1, 'leukocytes 10,000 or more'], [l.hr, 1, 'heart rate 90 or more'], [l.age70, 1, 'age 70 or more'], [l.acute, 1, 'days'], [l.scale && l.itch, -3, ''], [l.both, -4, '']]), next: 'Mark the edge, look between the toes for a portal, treat streptococci for 5 days. See [[cellulitis]].' },
    { id: 'dvt', name: 'Deep vein thrombosis', ...w([[l.calfSwell, 5, 'calf over 3 cm larger'], [!l.both, 1, 'one leg'], [l.acute, 1, 'days'], [l.scale, -2, ''], [l.both, -2, '']]), next: 'Wells score, then compression ultrasound. D-dimer rises with infection, age and inflammation: only a normal result with a low score helps.' },
    { id: 'lds', name: 'Lipodermatosclerosis', ...w([[l.hardBand, 5, 'hard, painful skin above the inner ankle'], [l.varicose, 2, 'venous disease'], [l.both, 1, 'often both legs'], [l.fever, -2, '']]), next: 'Compression and walking. No antibiotics. Avoid a biopsy through the hard skin: it heals badly.' },
    { id: 'contact', name: 'Contact dermatitis on top', ...w([[l.cream, 5, 'began under a cream or dressing'], [l.itch, 2, 'itch'], [l.scale, 1, 'scale or weeping'], [l.fever, -2, '']]), next: 'Stop every product but plain petrolatum. Patch test for neomycin, bacitracin, fragrance, lanolin, rubber and the steroid itself.' },
  ];
  return rows.sort((a, b) => b.score - a.score);
}

const R = (area: number, e: number, p: number, x: number, l: number): RegionScore => ({ area, erythema: e, papulation: p, excoriation: x, lichenification: l });
const ADULT: EasiInput = { head: R(20, 2, 1, 1, 0), upper: R(40, 2, 2, 2, 1), trunk: R(5, 1, 1, 0, 0), lower: R(30, 2, 2, 1, 2) };
// hand-worked: head 4*2*0.1 = 0.8; upper 7*3*0.2 = 4.2; trunk 2*1*0.3 = 0.6; lower 7*3*0.4 = 8.4; total 14.0
// same skin at age 3: head 4*2*0.2 = 1.6; lower 7*3*0.3 = 6.3; total 1.6 + 4.2 + 0.6 + 6.3 = 12.7
export const TESTS: SelfTest[] = [
  ['ec EASI adult example', easi(ADULT, 30), 14, 0.001],
  ['ec EASI same signs at 3 years', easi(ADULT, 3), 12.7, 0.001],
  ['ec EASI ceiling', easi({ head: R(100, 3, 3, 3, 3), upper: R(100, 3, 3, 3, 3), trunk: R(100, 3, 3, 3, 3), lower: R(100, 3, 3, 3, 3) }, 30), 72, 0.001],
  ['ec EASI band edge 21.0 moderate', easiBand(21).i, 3, 0],
  ['ec EASI band edge 21.1 severe', easiBand(21.1).i, 4, 0],
  ['ec POEM 16 moderate', poemBand(16).i, 3, 0],
  ['ec POEM 17 severe', poemBand(17).i, 4, 0],
  ['ec grams a week, adult arms and legs twice daily', gramsPerWeek(gramsOnce(['arms', 'legs'], 30), 2, 7), 126, 0.001],
  ['ec grams once, infant whole body', gramsOnce(SITE_IDS, 0.75), 5.0625, 0.001],
  ['ec NNT dupilumab 6 months to 5 years', nnt(53, 11), 3, 0],
  ['ec NNT nemolizumab ARCADIA 1', nnt(44, 29), 7, 0],
  ['ec wash window at 20 minutes', washWindow(20), 1, 0],
  ['ec wash window at 45 minutes', washWindow(45), 2, 0],
  ['ec oral acyclovir 18 kg', acyclovirOral(18), 360, 0],
  ['ec ALT-70 one leg, fever only, age 74', alt70({ both: false, warm: true, fever: true, wbc: false, hr: false, age70: true, scale: false, itch: false, varicose: false, hardBand: false, calfSwell: false, cream: false, acute: true }), 5, 0],
];
