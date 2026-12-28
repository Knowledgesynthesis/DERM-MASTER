import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
const r1 = (v: number) => Math.round(v * 10) / 10;
function rand(seed: number) { let s = ((Math.imul((Math.floor(Math.abs(seed)) >>> 0) + 1, 2654435761) >>> 0) % 2147483646) + 1; return () => { s = (s * 48271) % 2147483647; return (s - 1) / 2147483646; }; }

/* ───────────── PASI, BSA, DLQI ───────────── */
export type PasiRegion = 'head' | 'arms' | 'trunk' | 'legs';
export const PASI_REGIONS: { id: PasiRegion; name: string; w: number; parts: string }[] = [
  { id: 'head', name: 'Head and neck', w: 0.1, parts: 'scalp, face, neck' },
  { id: 'arms', name: 'Arms', w: 0.2, parts: 'upper arms to hands' },
  { id: 'trunk', name: 'Trunk', w: 0.3, parts: 'chest, belly, back, armpits, groin' },
  { id: 'legs', name: 'Legs', w: 0.4, parts: 'buttocks to feet' },
];
export interface PasiIn { e: number; i: number; d: number; area: number }
export type PasiSet = Record<PasiRegion, PasiIn>;
/** Share of the region covered, in percent, to the 0 to 6 area score. */
export function areaBand(pct: number) { const p = clamp(pct, 0, 100); return p <= 0 ? 0 : p < 10 ? 1 : p < 30 ? 2 : p < 50 ? 3 : p < 70 ? 4 : p < 90 ? 5 : 6; }
export const AREA_TEXT = ['none', '1 to 9%', '10 to 29%', '30 to 49%', '50 to 69%', '70 to 89%', '90 to 100%'];
export const regionPasi = (r: PasiIn, w: number) => w * (clamp(r.e, 0, 4) + clamp(r.i, 0, 4) + clamp(r.d, 0, 4)) * areaBand(r.area);
export const pasi = (s: PasiSet) => r1(PASI_REGIONS.reduce((t, q) => t + regionPasi(s[q.id], q.w), 0));
/** Head 10, arms 20, trunk 30, legs 40% of the body: the shares the PASI weights stand for. */
export const bsa = (s: PasiSet) => r1(PASI_REGIONS.reduce((t, q) => t + q.w * clamp(s[q.id].area, 0, 100), 0));
export const improvement = (base: number, now: number) => (base <= 0 ? 0 : r1(clamp((1 - now / base) * 100, -100, 100)));
export const pasiGoal = (base: number, pct: number) => r1(base * (1 - clamp(pct, 0, 100) / 100));
/** Splits an improvement evenly between area and signs, for the drawing only. */
export function thin(r: PasiIn, pct: number): PasiIn { const f = Math.sqrt(1 - clamp(pct, 0, 100) / 100); return { e: r.e * f, i: r.i * f, d: r.d * f, area: r.area * f }; }
export const DLQI = ['no effect', 'small effect', 'moderate effect', 'very large effect', 'extremely large effect'];
export const dlqiBand = (v: number) => (v <= 1 ? 0 : v <= 5 ? 1 : v <= 10 ? 2 : v <= 20 ? 3 : 4);
export type Sev = 'mild' | 'moderate' | 'severe';
export const sevBsa = (b: number): Sev => (b < 3 ? 'mild' : b <= 10 ? 'moderate' : 'severe');
export const sevPasi = (p: number): Sev => (p < 3 ? 'mild' : p < 10 ? 'moderate' : 'severe');
export const sevDlqi = (q: number): Sev => (q < 6 ? 'mild' : q <= 10 ? 'moderate' : 'severe');
/** International Psoriasis Council 2020: any one makes the patient a candidate for systemic treatment. */
export function ipc(b: number, special: boolean, failed: boolean) {
  const why = [b > 10 ? `body surface ${b}% is above 10%` : '', special ? 'a special site is involved' : '', failed ? 'topical treatment failed' : ''].filter(Boolean);
  return { systemic: why.length > 0, why };
}

/* ───────────── psoriasis or eczema in a child: the DIPSOC study ───────────── */
export interface Dip { id: string; label: string; ps: number; no: number; lr: number; regions: string[] }
export const DIPSOC: Dip[] = [
  { id: 'scalp', label: 'Scale and erythema of the scalp that reaches the hairline', ps: 52.4, no: 16.9, lr: 3.1, regions: ['scalp', 'scalpB'] },
  { id: 'ear', label: 'Scaly erythema inside the ear canal opening', ps: 45.3, no: 11.9, lr: 3.81, regions: [] },
  { id: 'sharp', label: 'Sharp-edged scaly rash that stays, anywhere', ps: 70.4, no: 24.5, lr: 2.87, regions: ['upperBack', 'shin'] },
  { id: 'umb', label: 'Erythema in the navel that stays', ps: 21.8, no: 2.5, lr: 8.72, regions: ['abdomen'] },
  { id: 'ext', label: 'Scaly plaques on elbows or knees', ps: 51.8, no: 21.9, lr: 2.37, regions: ['elbow', 'knee'] },
  { id: 'nap', label: 'Sharp erythema in the diaper area, in the crease too', ps: 20.7, no: 3.2, lr: 6.47, regions: ['groin'] },
  { id: 'fam', label: 'Family history of psoriasis', ps: 60, no: 26.9, lr: 2.23, regions: [] },
];
export interface KidCase { pso: boolean; age: number; on: string[]; tone: number }
/** Draws a child from the study's own frequencies. */
export function kidCase(seed: number): KidCase {
  const R = rand(seed * 7919 + 13); R(); const pso = R() < 0.5;
  const on = DIPSOC.filter((f) => R() * 100 < (pso ? f.ps : f.no)).map((f) => f.id);
  return { pso, age: 1 + Math.floor(R() * 14), on, tone: Math.floor(R() * 6) };
}
export const dipsocCall = (n: number) => (n >= 4 ? 'psoriasis' : n >= 2 ? 'likely' : 'unlikely');

/* ───────────── joints ───────────── */
export const PEST = ['A swollen joint, now or ever', 'A doctor has said "arthritis"', 'Pits or holes in the nails', 'Heel pain', 'A whole finger or toe swollen and sore for no reason'];
export const pestScore = (a: boolean[]) => a.slice(0, 5).filter(Boolean).length;
export interface Caspar { joint: boolean; current: boolean; past: boolean; family: boolean; nail: boolean; dactylitis: boolean; rfNeg: boolean; bone: boolean }
export function caspar(c: Caspar) {
  const skin = c.current ? 2 : c.past ? 1 : c.family ? 1 : 0;
  const pts = skin + [c.nail, c.dactylitis, c.rfNeg, c.bone].filter(Boolean).length;
  return { pts, met: c.joint && pts >= 3 };
}

/* ───────────── drugs ───────────── */
export type NodeId = 'tnf' | 'il1223' | 'il23' | 'il17' | 'tyk2' | 'pde4' | 'il36';
export interface Drug {
  id: string; name: string; node: NodeId; cls: string; route: 'injection' | 'pill' | 'infusion';
  /** PASI 90 at 10 to 16 weeks: estimate and 95% interval; week and origin in src */
  p90: [number, number, number] | null; from: string; long: number | null;
  /** weeks of the first doses, then one dose every n weeks from the week given */
  load: number[]; start: number; every: number; dose: string;
  /** effect over placebo at weeks 2, 4, 8, 12 in percentage points; null = not reported */
  c75: (number | null)[] | null; c90: (number | null)[] | null;
  child: string; watch: string; key: string;
}
const NMA = 'network meta-analysis, weeks 10 to 16';
export const DRUGS: Drug[] = [
  { id: 'risankizumab', name: 'Risankizumab', node: 'il23', cls: 'IL-23 (p19)', route: 'injection', p90: [71.6, 67.5, 75.4], from: NMA, long: 79.4, load: [0, 4], start: 16, every: 12, dose: '150 mg under the skin', c75: [null, 24, 67, 80], c90: [null, 6, 43, 62], child: 'Label: 6 years and up (June 2026). Under 40 kg 55 mg, from 40 kg 150 mg.', watch: 'Infections; no live vaccines.', key: 'UltIMMa-1, week 16: PASI 90 in 75.3%, ustekinumab 42.0%, placebo 4.9%.' },
  { id: 'guselkumab', name: 'Guselkumab', node: 'il23', cls: 'IL-23 (p19)', route: 'injection', p90: [67.3, 62.5, 71.9], from: NMA, long: 76.5, load: [0, 4], start: 12, every: 8, dose: '100 mg under the skin', c75: [2, 21, 63, 75], c90: [0, 3, 34, 54], child: 'Label: 6 years and up, from 40 kg: 100 mg.', watch: 'Infections; no live vaccines.', key: 'ECLIPSE, week 48: PASI 90 in 84%, secukinumab 70%.' },
  { id: 'tildrakizumab', name: 'Tildrakizumab', node: 'il23', cls: 'IL-23 (p19)', route: 'injection', p90: [36.8, 31.4, 42.5], from: NMA, long: null, load: [0, 4], start: 16, every: 12, dose: '100 mg under the skin', c75: [null, 11, 40, 57], c90: [null, 3, 20, 35], child: 'Adults only in the US.', watch: 'Infections; no live vaccines.', key: 'reSURFACE 1, week 12: PASI 75 in 64%, placebo 6%. Arthritis added to the label October 2026.' },
  { id: 'icotrokinra', name: 'Icotrokinra', node: 'il23', cls: 'IL-23 receptor, oral', route: 'pill', p90: [55, 49, 61], from: 'ICONIC-ADVANCE 1, week 16 (interval worked out from 171 of 311)', long: null, load: [], start: 0, every: 0, dose: '200 mg by mouth on waking, empty stomach, 30 minutes before food', c75: null, c90: null, child: 'Label: 12 years and up, from 40 kg.', watch: 'Watch for TB; no live vaccines.', key: 'First oral IL-23 blocker, approved March 17, 2026. ICONIC-ADVANCE 1: PASI 90 in 55%, placebo 4%.' },
  { id: 'ustekinumab', name: 'Ustekinumab', node: 'il1223', cls: 'IL-12/23 (p40)', route: 'injection', p90: [43.9, 40.2, 47.9], from: NMA, long: 52.4, load: [0, 4], start: 16, every: 12, dose: '45 mg under the skin, 90 mg above 100 kg', c75: [2, 13, 50, 63], c90: [0, 3, 25, 42], child: 'Label: 6 years and up. Under 60 kg 0.75 mg/kg, 60 to 100 kg 45 mg, above 90 mg.', watch: 'Infections; also treats Crohn disease and ulcerative colitis.', key: 'PHOENIX 1, week 12: PASI 75 in 67.1%, placebo 3.1%.' },
  { id: 'ixekizumab', name: 'Ixekizumab', node: 'il17', cls: 'IL-17A', route: 'injection', p90: [70.8, 66.8, 74.6], from: NMA, long: 73.9, load: [0, 2, 4, 6, 8, 10, 12], start: 16, every: 4, dose: '160 mg first, then 80 mg under the skin', c75: [20, 53, 79, 85], c90: [4, 24, 57, 70], child: 'Label: 6 years and up. First dose 40 mg under 25 kg, 80 mg at 25 to 50 kg, 160 mg above.', watch: 'Candida, neutropenia. Not in inflammatory bowel disease.', key: 'IXORA-R, week 12: all skin clear in 41%, guselkumab 25%.' },
  { id: 'secukinumab', name: 'Secukinumab', node: 'il17', cls: 'IL-17A', route: 'injection', p90: [61.4, 57.2, 65.6], from: NMA, long: 71.3, load: [0, 1, 2, 3, 4], start: 8, every: 4, dose: '300 mg under the skin', c75: [0, 37, 69, 76], c90: [0, 13, 44, 59], child: 'Label: 6 years and up. Under 50 kg 75 mg, from 50 kg 150 mg.', watch: 'Candida. Not in inflammatory bowel disease.', key: 'ERASURE, week 12: PASI 75 in 81.6%, placebo 4.5%.' },
  { id: 'bimekizumab', name: 'Bimekizumab', node: 'il17', cls: 'IL-17A and F', route: 'injection', p90: [85, 81, 89], from: 'BE VIVID, week 16 (interval worked out from 273 of 321)', long: null, load: [0, 4, 8, 12, 16], start: 24, every: 8, dose: '320 mg under the skin', c75: null, c90: null, child: 'Adults only.', watch: 'Oral candida in 19%. Liver tests, TB test, ask about suicidal thoughts. Not in active bowel disease.', key: 'BE RADIANT, week 16: all skin clear in 61.7%, secukinumab 48.9%.' },
  { id: 'brodalumab', name: 'Brodalumab', node: 'il17', cls: 'IL-17 receptor A', route: 'injection', p90: [70.6, 66.8, 74.6], from: NMA, long: 74, load: [0, 1, 2], start: 4, every: 2, dose: '210 mg under the skin', c75: [22, 58, 76, 79], c90: [5, 29, 59, 67], child: 'Adults only.', watch: 'Candida. Not in Crohn disease. Boxed warning for suicidal thoughts in the US.', key: 'AMAGINE-2, week 12: all skin clear in 44%, ustekinumab 22%.' },
  { id: 'adalimumab', name: 'Adalimumab', node: 'tnf', cls: 'TNF', route: 'injection', p90: [43.7, 40, 47.4], from: NMA, long: 46.2, load: [0, 1], start: 3, every: 2, dose: '80 mg first, then 40 mg under the skin', c75: [3, 18, 52, 63], c90: [1, 4, 23, 37], child: 'Plaque psoriasis: adults only in the US.', watch: 'TB, hepatitis B. Not in multiple sclerosis or NYHA III to IV heart failure.', key: 'REVEAL, week 16: PASI 75 in 71%, placebo 7%. VOYAGE 1, week 16: PASI 90 in 49.7%, guselkumab 73.3%.' },
  { id: 'etanercept', name: 'Etanercept', node: 'tnf', cls: 'TNF', route: 'injection', p90: [17.9, 14.9, 21.4], from: `${NMA} (50 mg a week)`, long: 33.4, load: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], start: 12, every: 1, dose: '50 mg twice a week for 3 months, then once a week', c75: [1, 8, 30, 44], c90: [0, 1, 10, 21], child: 'Label: 4 years and up, the youngest of all. 0.8 mg/kg a week, at most 50 mg.', watch: 'As for adalimumab.', key: 'FIXTURE, week 12: PASI 75 in 44%, secukinumab 77.1%.' },
  { id: 'certolizumab', name: 'Certolizumab', node: 'tnf', cls: 'TNF, no Fc part', route: 'injection', p90: [45.6, 39.3, 52.2], from: NMA, long: null, load: [], start: 0, every: 2, dose: '400 mg under the skin', c75: [3, 13, 45, 61], c90: [0, 3, 16, 34], child: 'Adults only.', watch: 'As for adalimumab.', key: 'First option for a woman who plans a pregnancy.' },
  { id: 'infliximab', name: 'Infliximab', node: 'tnf', cls: 'TNF', route: 'infusion', p90: [57.4, 52.2, 62.8], from: NMA, long: 40.1, load: [0, 2, 6], start: 14, every: 8, dose: '5 mg/kg by drip', c75: [5, 30, 65, 75], c90: [1, 16, 44, 57], child: 'Plaque psoriasis: adults only.', watch: 'As for adalimumab, plus infusion reactions.', key: 'The fastest TNF blocker. Loses ground by one year.' },
  { id: 'deucravacitinib', name: 'Deucravacitinib', node: 'tyk2', cls: 'TYK2, oral', route: 'pill', p90: [36, 31, 41], from: 'US label, trial PSO-1, week 16 (interval worked out from 118 of 330)', long: null, load: [], start: 0, every: 0, dose: '6 mg by mouth once a day', c75: null, c90: null, child: 'Adults only.', watch: 'TB test first. Shingles vaccine first, no live vaccines. Not in severe liver disease. Stop for muscle pain with high CK.', key: 'POETYK PSO-1, week 16: PASI 75 in 58.4%, apremilast 35.1%, placebo 12.7%.' },
  { id: 'apremilast', name: 'Apremilast', node: 'pde4', cls: 'PDE4, oral', route: 'pill', p90: [12.1, 9.9, 14.7], from: NMA, long: 16, load: [], start: 0, every: 0, dose: '30 mg by mouth twice a day after a 5-day step-up', c75: null, c90: null, child: 'Label: 6 years and up, from 20 kg. 20 mg twice a day under 50 kg.', watch: 'Diarrhea, weight loss, low mood. No lab tests needed.', key: 'ESTEEM 1, week 16: PASI 75 in 33.1%, placebo 5.3%.' },
  { id: 'spesolimab', name: 'Spesolimab', node: 'il36', cls: 'IL-36 receptor', route: 'infusion', p90: null, from: 'For generalized pustular psoriasis only', long: null, load: [0, 1], start: 5, every: 4, dose: '900 mg by drip over 90 minutes, once more after a week if needed, then 300 mg under the skin', c75: null, c90: null, child: 'Label: 12 years and up, from 40 kg.', watch: 'TB test; infections.', key: 'Effisayil 1: no pustules after one week in 54%, placebo 6%.' },
];
export const drug = (id: string) => DRUGS.find((d) => d.id === id) ?? DRUGS[0];
/** Weeks with a dose from 0 to the end week. Daily pills give an empty list. */
export function doseWeeks(d: Drug, end = 52): number[] {
  if (d.every <= 0) return [];
  const out = [...d.load]; for (let w = d.start; w <= end; w += d.every) if (!out.includes(w)) out.push(w);
  return out.filter((w) => w <= end).sort((a, b) => a - b);
}
export const CURVE_WEEKS = [0, 2, 4, 8, 12];
/** Response over placebo at a week, on straight lines between the reported points. Before the first point the line starts at zero. */
export function curveAt(pts: (number | null)[] | null, week: number): number | null {
  if (!pts) return null;
  const all: [number, number][] = [[0, 0]]; pts.forEach((v, i) => { if (v !== null) all.push([CURVE_WEEKS[i + 1], v]); });
  const w = clamp(week, 0, 12);
  for (let i = 1; i < all.length; i++) if (w <= all[i][0]) { const [a, x] = all[i - 1], [b, y] = all[i]; return r1(x + ((y - x) * (w - a)) / (b - a)); }
  return all[all.length - 1][1];
}
/** Week at which the drawn line first reaches the level; null if it does not within 12 weeks. */
export function weekTo(pts: (number | null)[] | null, level: number): number | null {
  if (!pts) return null;
  for (let w = 0; w <= 12.001; w += 0.1) if ((curveAt(pts, w) ?? 0) >= level) return r1(w);
  return null;
}

/* ───────────── methotrexate ───────────── */
/** Weekly methotrexate: children by weight (0.2 to 0.7 mg/kg), adults 15 mg, rounded to 2.5 mg tablets, 25 mg at most here. */
export function methotrexate(years: number, kg: number, perKg = 0.3) {
  const child = years < 13; const raw = child ? clamp(kg, 5, 200) * clamp(perKg, 0.2, 0.7) : 15;
  const mg = Math.min(25, Math.max(2.5, Math.round(raw / 2.5) * 2.5));
  return { mg, tablets: mg / 2.5, folate: 6, child };
}

/* ───────────── patient to drug class ───────────── */
export interface PickIn { years: number; kg: number; arthritis: boolean; ibd: boolean; ms: boolean; hf: boolean; preg: boolean; tb: boolean; candida: boolean; mood: boolean; needle: boolean; liver: boolean; kidney: boolean }
export interface Pick { id: string; name: string; score: number; stop: string[]; plus: string[]; minus: string[]; order: string }
export function pickRank(p: PickIn): Pick[] {
  const y = clamp(p.years, 2, 90), kg = clamp(p.kg, 8, 200); const mtx = methotrexate(y, kg);
  const mk = (id: string, name: string, base: number, order: string): Pick => ({ id, name, score: base, stop: [], plus: [], minus: [], order });
  const add = (o: Pick, v: number, t: string) => { o.score += v; (v >= 0 ? o.plus : o.minus).push(t); };
  const L: Record<string, Pick> = {
    il23: mk('il23', 'IL-23 blocker', 7, y < 18 ? (kg < 40 ? 'Risankizumab 55 mg at weeks 0 and 4, then every 12 weeks' : 'Risankizumab 150 mg at weeks 0 and 4, then every 12 weeks') : 'Risankizumab 150 mg at weeks 0 and 4, then every 12 weeks, or guselkumab 100 mg at weeks 0 and 4, then every 8 weeks'),
    il17: mk('il17', 'IL-17 blocker', 7, y < 18 ? (kg < 50 ? 'Secukinumab 75 mg weekly for weeks 0 to 4, then every 4 weeks' : 'Secukinumab 150 mg weekly for weeks 0 to 4, then every 4 weeks') : 'Ixekizumab 160 mg, 80 mg every 2 weeks to week 12, then every 4 weeks'),
    il1223: mk('il1223', 'IL-12/23 blocker', 4.4, kg < 60 && y < 18 ? `Ustekinumab ${Math.round(kg * 7.5) / 10} mg (0.75 mg/kg) at weeks 0 and 4, then every 12 weeks` : `Ustekinumab ${kg > 100 ? 90 : 45} mg at weeks 0 and 4, then every 12 weeks`),
    tnf: mk('tnf', 'TNF blocker', 4.4, y < 18 ? `Etanercept ${Math.min(50, Math.round(kg * 0.8))} mg once a week` : p.preg ? 'Certolizumab 400 mg every 2 weeks' : 'Adalimumab 80 mg, then 40 mg every 2 weeks from day 8'),
    icotro: mk('icotro', 'Icotrokinra (oral)', 5.5, '200 mg on waking, 30 minutes before food'),
    tyk2: mk('tyk2', 'Deucravacitinib (oral)', 3.6, '6 mg once a day'),
    pde4: mk('pde4', 'Apremilast (oral)', 1.5, y < 18 && kg < 50 ? '20 mg twice a day after a step-up' : '30 mg twice a day after a 5-day step-up'),
    mtx: mk('mtx', 'Methotrexate', 2.2, `${mtx.mg} mg once a WEEK (${mtx.tablets} tablets of 2.5 mg), folic acid 1 mg on the other six days`),
    csa: mk('csa', 'Cyclosporine (short rescue)', 1.5, `${Math.round(kg * 2.5)} mg a day in two doses (2.5 mg/kg), at most 4 mg/kg`),
    acit: mk('acit', 'Acitretin', 1, 'Specialist dosing; check liver tests and fasting lipids'),
    uvb: mk('uvb', 'Narrowband UVB', 3.4, 'Three sessions a week, in the office or with a home unit'),
  };
  if (y < 18) {
    if (y < 6) L.il23.stop.push('label starts at 6 years');
    if (y < 6) L.il17.stop.push('label starts at 6 years');
    if (y < 6) L.il1223.stop.push('label starts at 6 years');
    if (y < 4) L.tnf.stop.push('etanercept label starts at 4 years');
    if (y < 12 || kg < 40) L.icotro.stop.push('label: 12 years and 40 kg');
    L.tyk2.stop.push('adults only');
    if (y < 6 || kg < 20) L.pde4.stop.push('label: 6 years and 20 kg');
    if (y < 6) add(L.uvb, -2, 'a small child cannot stand still alone in the cabinet');
    add(L.mtx, 0.3, 'long experience in children, not on the label');
  }
  if (p.arthritis) {
    add(L.il17, 2, 'treats joints and skin'); add(L.tnf, 2, 'treats joints and skin'); add(L.il23, 1, 'labeled for psoriatic arthritis'); add(L.il1223, 0.5, 'labeled for psoriatic arthritis');
    if (y >= 18) { add(L.tyk2, 0.7, 'labeled for psoriatic arthritis since 2026'); add(L.pde4, 0.5, 'labeled for psoriatic arthritis'); }
    add(L.mtx, 0.6, 'often used for joints outside the spine'); add(L.icotro, -1.5, 'not labeled for arthritis'); add(L.uvb, -3, 'does nothing for joints'); add(L.acit, -0.5, 'does nothing for joints'); add(L.csa, -0.3, 'not a long-term joint drug');
  }
  if (p.ibd) { L.il17.stop.push('can start or worsen bowel disease'); add(L.il23, 1.5, 'also used for bowel disease'); add(L.il1223, 1.5, 'also treats bowel disease'); add(L.tnf, 1.2, 'most also treat bowel disease (etanercept does not)'); add(L.pde4, -0.5, 'diarrhea confuses the picture'); }
  if (p.ms) L.tnf.stop.push('worsens demyelinating disease');
  if (p.hf) L.tnf.stop.push('not in NYHA class III or IV');
  if (p.preg) { L.mtx.stop.push('stop 3 months before conception'); L.acit.stop.push('no pregnancy for 3 years after it'); add(L.uvb, 3.5, 'safe in pregnancy'); if (y >= 18) add(L.tnf, 3, 'certolizumab: the first option when planning a pregnancy'); add(L.il23, -3, 'little pregnancy data'); add(L.il17, -3, 'little pregnancy data'); add(L.il1223, -2, 'less pregnancy data than TNF blockers'); add(L.icotro, -3, 'new drug, little pregnancy data'); add(L.tyk2, -3, 'little pregnancy data'); add(L.pde4, -3, 'little pregnancy data'); }
  if (p.tb) { add(L.tnf, -3, 'highest risk that latent TB wakes up'); add(L.il23, 0.8, 'best safety record in latent TB'); add(L.tyk2, -1, 'treat latent TB first'); add(L.csa, -0.5, 'suppresses broadly'); }
  if (p.candida) add(L.il17, -2, 'thrush in up to 19% with bimekizumab');
  if (p.mood) { add(L.pde4, -1, 'can lower mood'); add(L.il17, -0.5, 'avoid brodalumab and bimekizumab'); }
  if (p.needle) { add(L.icotro, 2.5, 'one tablet a day'); add(L.tyk2, 2, 'one tablet a day'); add(L.pde4, 1, 'tablets, no blood tests'); add(L.mtx, 0.4, 'tablets, but blood tests'); add(L.il17, -2, '16 or more injection days in year one'); add(L.tnf, -2, 'injection every one to two weeks'); add(L.il23, -0.7, '6 to 8 injection days in year one'); add(L.il1223, -0.7, '6 injection days in year one'); add(L.uvb, 1, 'no needles'); }
  if (p.liver) { L.mtx.stop.push('liver disease or heavy drinking'); L.acit.stop.push('liver disease, or alcohol'); add(L.tyk2, -1, 'not in severe liver disease'); }
  if (p.kidney) { L.csa.stop.push('raises creatinine and blood pressure'); add(L.mtx, -1.5, 'cleared by the kidney: test dose, then a CBC at 5 to 7 days'); }
  return Object.values(L).sort((a, b) => (a.stop.length ? 1 : 0) - (b.stop.length ? 1 : 0) || b.score - a.score);
}

/* ───────────── pityriasis rosea ───────────── */
export interface RoseaState { phase: string; herald: number; crop: number; strength: number }
/** Day 0 = herald patch seen. Rash from day 14, on average 45 days long. herald in cm, crop and strength 0 to 1. */
export function roseaDay(day: number): RoseaState {
  const d = clamp(day, 0, 84);
  const herald = r1(1 + Math.min(1, d / 10) * 2.5); const crop = clamp((d - 13) / 11, 0, 1);
  const strength = d <= 45 ? 1 : r1(clamp(1 - (d - 45) / 16, 0, 1));
  const phase = d < 13 ? 'herald patch alone' : d < 25 ? 'crops appear' : d <= 45 ? 'full rash' : strength > 0 ? 'fading' : 'pigment change only';
  return { phase, herald, crop: r1(crop), strength };
}
/** Patches along the lines that run from the spine down and outward. Box 240 x 280, spine at x = 120. */
export function treePatches(n: number, seed = 5) {
  const R = rand(seed); const out: { x: number; y: number; r: number; rot: number; seed: number; order: number }[] = [];
  for (let row = 0; row < 9; row++) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const t = 18 + k * 25 + (R() - 0.5) * 9; const y0 = 8 + row * 27 + (R() - 0.5) * 6;
    const y = y0 + t * 0.55; if (y > 262 || R() < 0.12) continue;
    out.push({ x: 120 + s * t, y, r: 4.2 + R() * 2.6, rot: s * 29, seed: Math.floor(R() * 1e5), order: R() });
  }
  return out.sort((a, b) => a.order - b.order).slice(0, Math.max(0, Math.round(n)));
}
export interface RoseaAsk { sex: boolean; palms: boolean; preg: boolean; week: number; drug: boolean; day: number; kohDone: boolean }
export function roseaPlan(a: RoseaAsk): { tone: 'ok' | 'warn' | 'stop' | 'info'; text: string }[] {
  const out: { tone: 'ok' | 'warn' | 'stop' | 'info'; text: string }[] = [];
  if (a.sex || a.palms) out.push({ tone: 'stop', text: a.palms ? 'Spots on palms or soles: syphilis until the blood tests say no. Send RPR and a treponemal test, and an HIV test.' : 'Sexually active: send RPR and a treponemal test. Secondary syphilis can copy this rash line for line.' });
  if (!a.kohDone && a.day < 14) out.push({ tone: 'warn', text: 'One scaly ring: scrape it for KOH. Tinea corporis is the usual wrong guess here, and it needs an antifungal.' });
  if (a.preg) out.push(a.week < 15 ? { tone: 'stop', text: `Week ${a.week}: call obstetrics today. In a series of 61 women, 57% of those with onset in the first 15 weeks miscarried. There was no control group. Acyclovir is discussed case by case.` } : { tone: 'warn', text: `Week ${a.week}: tell obstetrics. The risk signs are onset before week 15, sores in the mouth, fever or fatigue, and more than half of the skin.` });
  if (a.drug) out.push({ tone: 'warn', text: 'New drug or vaccine in the last weeks: ACE inhibitors, lamotrigine, terbinafine, imatinib and TNF blockers copy the rash. It itches more, spreads wider, often has no herald patch and ends when the drug stops.' });
  if (a.day > 84 - 1) out.push({ tone: 'warn', text: 'Twelve weeks and still there: this is not pityriasis rosea any more. Biopsy for pityriasis lichenoides, psoriasis or mycosis fungoides.' });
  out.push({ tone: 'ok', text: 'Typical and mild: explain the 6 to 8 weeks, moisturizer, a mid-potency steroid cream for itch. Macrolides do not work. For a severe rash, acyclovir 800 mg five times a day for 7 days (adults) speeds up fading.' });
  return out;
}

/* ───────────── papulosquamous finder ───────────── */
export type PsqId = 'psoriasis' | 'rosea' | 'lp' | 'tinea' | 'syphilis' | 'sebderm' | 'pleva' | 'scle' | 'mf';
export interface PsqClue { id: string; group: string; label: string; pts: Partial<Record<PsqId, number>> }
export const PSQ_CLUES: PsqClue[] = [
  { id: 'silver', group: 'Scale', label: 'Thick, silvery or gray', pts: { psoriasis: 3, tinea: -1, rosea: -2, lp: -1 } },
  { id: 'collar', group: 'Scale', label: 'Thin ring of scale inside the edge', pts: { rosea: 3, syphilis: 1, tinea: -1 } },
  { id: 'lead', group: 'Scale', label: 'Scale on the advancing outer edge', pts: { tinea: 4, scle: 1 } },
  { id: 'greasy', group: 'Scale', label: 'Greasy, yellow', pts: { sebderm: 4, psoriasis: 1 } },
  { id: 'lace', group: 'Scale', label: 'White lace on flat shiny tops', pts: { lp: 5 } },
  { id: 'mica', group: 'Scale', label: 'One loose flake per papule', pts: { pleva: 3, syphilis: 1 } },
  { id: 'sharp', group: 'Edge and shape', label: 'Sharp edge, thick plaque', pts: { psoriasis: 2, lp: 1, mf: 0 } },
  { id: 'ring', group: 'Edge and shape', label: 'Rings', pts: { tinea: 2, scle: 2, syphilis: 1, lp: 1 } },
  { id: 'oval', group: 'Edge and shape', label: 'Ovals along the skin lines', pts: { rosea: 3, syphilis: 1, mf: 1 } },
  { id: 'poly', group: 'Edge and shape', label: 'Flat-topped, many-sided, violet or slate', pts: { lp: 4 } },
  { id: 'necro', group: 'Edge and shape', label: 'Crusts, dark centers, lesions of all ages', pts: { pleva: 4 } },
  { id: 'thin', group: 'Edge and shape', label: 'Thin, wrinkled patches', pts: { mf: 3 } },
  { id: 'elbow', group: 'Place', label: 'Elbows, knees, scalp, navel', pts: { psoriasis: 3 } },
  { id: 'wrist', group: 'Place', label: 'Inner wrists, ankles', pts: { lp: 3 } },
  { id: 'palms', group: 'Place', label: 'Palms and soles', pts: { syphilis: 4, psoriasis: 1, rosea: -2, lp: 1 } },
  { id: 'mouth', group: 'Place', label: 'White lace or patches in the mouth', pts: { lp: 3, syphilis: 2 } },
  { id: 'face', group: 'Place', label: 'Brows, folds beside the nose, chest center', pts: { sebderm: 3 } },
  { id: 'sun', group: 'Place', label: 'V of the neck, upper back, outer arms', pts: { scle: 4, lp: 0 } },
  { id: 'trunk', group: 'Place', label: 'Trunk, both sides alike', pts: { rosea: 1, syphilis: 1, pleva: 1 } },
  { id: 'bath', group: 'Place', label: 'Buttocks, hips, skin under a swimsuit', pts: { mf: 3, psoriasis: 0.5 } },
  { id: 'herald', group: 'Story', label: 'One bigger patch came first', pts: { rosea: 4, tinea: 1 } },
  { id: 'nails', group: 'Story', label: 'Pits in the nails or sore joints', pts: { psoriasis: 3 } },
  { id: 'sex', group: 'Story', label: 'Fever, big nodes or a new sexual partner', pts: { syphilis: 3 } },
  { id: 'drug', group: 'Story', label: 'On a thiazide, terbinafine or ACE inhibitor', pts: { scle: 2, lp: 1, rosea: 0.5 } },
  { id: 'years', group: 'Story', label: 'There for years, slowly growing', pts: { mf: 3, psoriasis: 1, rosea: -4, syphilis: -1 } },
  { id: 'crops', group: 'Story', label: 'A child, new crops for weeks', pts: { pleva: 3, rosea: -0.5 } },
  { id: 'animal', group: 'Story', label: 'Kitten, wrestling, one or few lesions', pts: { tinea: 3 } },
];
export const PSQ_NAME: Record<PsqId, string> = { psoriasis: 'Psoriasis', rosea: 'Pityriasis rosea', lp: 'Lichen planus', tinea: 'Tinea corporis', syphilis: 'Secondary syphilis', sebderm: 'Seborrheic dermatitis', pleva: 'Pityriasis lichenoides', scle: 'Subacute cutaneous lupus', mf: 'Mycosis fungoides' };
export function psqRank(on: string[]) {
  const ids = Object.keys(PSQ_NAME) as PsqId[];
  return ids.map((id) => { const hits = PSQ_CLUES.filter((c) => on.includes(c.id) && (c.pts[id] ?? 0) !== 0); return { id, name: PSQ_NAME[id], score: hits.reduce((t, c) => t + (c.pts[id] ?? 0), 0), hits: hits.filter((c) => (c.pts[id] ?? 0) > 0).map((c) => c.label), against: hits.filter((c) => (c.pts[id] ?? 0) < 0).map((c) => c.label) }; }).sort((a, b) => b.score - a.score);
}
/** The one test that separates the two leading names. */
export function splitter(a: PsqId, b: PsqId): { test: string; why: string } {
  const has = (x: PsqId) => a === x || b === x;
  if (has('syphilis')) return { test: 'RPR plus a treponemal test', why: 'It takes both kinds of blood test, is cheap, and the disease is cured with one injection. Miss it and it spreads.' };
  if (has('tinea')) return { test: 'KOH scraping from the edge', why: 'Hyphae in five minutes. Do it before any steroid cream.' };
  if (has('mf')) return { test: 'Skin biopsy, repeated, after 2 to 4 weeks without steroid', why: 'Early lesions look like eczema or psoriasis under the microscope too. Ask for T-cell clonality.' };
  if (has('scle')) return { test: 'ANA with anti-Ro (SS-A), and a biopsy', why: 'Then read the drug list: many cases in adults start with a drug.' };
  if (has('pleva')) return { test: 'Punch biopsy of a fresh papule', why: 'Necrotic keratinocytes and a wedge of lymphocytes settle it.' };
  if (has('lp')) return { test: 'Look in the mouth and at the top with oil', why: 'White lace in either place is lichen planus. If there is none, biopsy.' };
  if (has('rosea')) return { test: 'Ask for the first patch and set a date at 12 weeks', why: 'Pityriasis rosea ends. Psoriasis and seborrheic dermatitis stay.' };
  return { test: 'Look at nails, elbows, knees, navel and gluteal cleft', why: 'Psoriasis leaves signs in other places. Seborrheic dermatitis stays on oily skin.' };
}

const DEMO: PasiSet = { head: { e: 2, i: 1, d: 1, area: 20 }, arms: { e: 3, i: 3, d: 2, area: 25 }, trunk: { e: 2, i: 2, d: 2, area: 15 }, legs: { e: 3, i: 3, d: 3, area: 35 } };
const all4: PasiIn = { e: 4, i: 4, d: 4, area: 100 };
export const TESTS: SelfTest[] = [
  ['ps PASI worked example 0.8 + 3.2 + 3.6 + 10.8', pasi(DEMO), 18.4, 0.01],
  ['ps PASI maximum', pasi({ head: all4, arms: all4, trunk: all4, legs: all4 }), 72, 0.001],
  ['ps BSA of the example 2 + 5 + 4.5 + 14', bsa(DEMO), 25.5, 0.01],
  ['ps PASI 75 goal of 18.4', pasiGoal(18.4, 75), 4.6, 0.01],
  ['ps improvement 20 to 2', improvement(20, 2), 90, 0.01],
  ['ps area band 29 to 2', areaBand(29), 2, 0], ['ps area band 30 to 3', areaBand(30), 3, 0],
  ['ps DLQI 10 moderate', dlqiBand(10), 2, 0], ['ps DLQI 11 very large', dlqiBand(11), 3, 0],
  ['ps methotrexate child 25 kg at 0.3 mg/kg', methotrexate(8, 25).mg, 7.5, 0], ['ps methotrexate adult tablets', methotrexate(40, 80).tablets, 6, 0], ['ps folate mg a week', methotrexate(40, 80).folate, 6, 0],
  ['ps CASPAR current + nail', caspar({ joint: true, current: true, past: true, family: true, nail: true, dactylitis: false, rfNeg: false, bone: false }).pts, 3, 0],
  ['ps risankizumab doses in weeks 0 to 52', doseWeeks(drug('risankizumab')).length, 6, 0],
  ['ps ixekizumab doses in weeks 0 to 52', doseWeeks(drug('ixekizumab')).length, 17, 0],
  ['ps curve halfway 4 to 8 weeks ixekizumab PASI 90', curveAt(drug('ixekizumab').c90, 6) ?? 0, 40.5, 0.05],
];
/** Starting values for the PASI tool. */
export const PASI_DEMO = DEMO;
