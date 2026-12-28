import type { SelfTest } from './types';
import { rng } from '@/lib/skin';

/* Pure functions for the ct tools. Every number is checked in derm-work/verified-ct.md. */
export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
export const r1 = (v: number) => Math.round(v * 10) / 10;
export interface ScoreRow { label: string; pts: number; note?: string }

/* ───────────── lupus of the skin ───────────── */
/** Share of people with skin lupus of any kind who have progressed to SLE by this many years (US cohort): 5, 10, 15, 19, 23%. */
const CLE_POINTS: [number, number][] = [[0, 0], [5, 5], [10, 10], [15, 15], [20, 19], [25, 23]];
export function cleRisk(years: number) {
  const y = clamp(years, 0, 25);
  for (let i = 1; i < CLE_POINTS.length; i++) { const [a, pa] = CLE_POINTS[i - 1], [b, pb] = CLE_POINTS[i]; if (y <= b) return pa + ((y - a) / (b - a)) * (pb - pa); }
  return 23;
}

/* 2019 EULAR/ACR classification of SLE */
export type SleItem =
  | 'fever' | 'leuko' | 'platelets' | 'hemolysis' | 'delirium' | 'psychosis' | 'seizure' | 'alopecia' | 'ulcers' | 'scle' | 'acle' | 'effusion' | 'pericarditis' | 'joints'
  | 'protein' | 'ln25' | 'ln34' | 'apl' | 'c3orc4' | 'c3andc4' | 'dsdna';
export interface SleDomain { id: string; name: string; clinical: boolean; items: { id: SleItem; label: string; pts: number }[] }
export const SLE_DOMAINS: SleDomain[] = [
  { id: 'const', name: 'Constitutional', clinical: true, items: [{ id: 'fever', label: 'Fever above 38.3 °C', pts: 2 }] },
  { id: 'heme', name: 'Blood', clinical: true, items: [{ id: 'leuko', label: 'White cells under 4,000/mm³', pts: 3 }, { id: 'platelets', label: 'Platelets under 100,000/mm³', pts: 4 }, { id: 'hemolysis', label: 'Autoimmune hemolysis (Coombs +)', pts: 4 }] },
  { id: 'neuro', name: 'Brain', clinical: true, items: [{ id: 'delirium', label: 'Delirium', pts: 2 }, { id: 'psychosis', label: 'Psychosis', pts: 3 }, { id: 'seizure', label: 'Seizure', pts: 5 }] },
  { id: 'skin', name: 'Skin and mucosa', clinical: true, items: [{ id: 'alopecia', label: 'Hair loss without scars', pts: 2 }, { id: 'ulcers', label: 'Oral ulcers', pts: 2 }, { id: 'scle', label: 'Subacute or discoid lupus', pts: 4 }, { id: 'acle', label: 'Acute cutaneous lupus', pts: 6 }] },
  { id: 'serosal', name: 'Serosa', clinical: true, items: [{ id: 'effusion', label: 'Pleural or pericardial effusion', pts: 5 }, { id: 'pericarditis', label: 'Acute pericarditis', pts: 6 }] },
  { id: 'msk', name: 'Joints', clinical: true, items: [{ id: 'joints', label: 'Synovitis in 2 or more joints', pts: 6 }] },
  { id: 'renal', name: 'Kidney', clinical: true, items: [{ id: 'protein', label: 'Protein above 0.5 g in 24 h', pts: 4 }, { id: 'ln25', label: 'Biopsy: class II or V', pts: 8 }, { id: 'ln34', label: 'Biopsy: class III or IV', pts: 10 }] },
  { id: 'apl', name: 'Antiphospholipid antibodies', clinical: false, items: [{ id: 'apl', label: 'Any one positive', pts: 2 }] },
  { id: 'comp', name: 'Complement', clinical: false, items: [{ id: 'c3orc4', label: 'C3 or C4 low', pts: 3 }, { id: 'c3andc4', label: 'C3 and C4 low', pts: 4 }] },
  { id: 'ab', name: 'Lupus antibodies', clinical: false, items: [{ id: 'dsdna', label: 'Anti-dsDNA or anti-Sm', pts: 6 }] },
];
export function sleScore(ana: boolean, on: SleItem[]) {
  const rows = SLE_DOMAINS.map((d) => {
    const hits = d.items.filter((i) => on.includes(i.id)); const top = hits.length ? Math.max(...hits.map((h) => h.pts)) : 0;
    return { id: d.id, label: d.name, pts: top, clinical: d.clinical, dropped: hits.length - (top > 0 ? 1 : 0) };
  });
  const total = rows.reduce((s, r) => s + r.pts, 0); const clinical = rows.some((r) => r.clinical && r.pts > 0);
  return { rows, total, clinical, meets: ana && clinical && total >= 10 };
}

/* Hydroxychloroquine: at most 5 mg/kg of real weight a day as an average, at most 400 mg (lupus label) */
export interface HcqIn { kg: number; egfr: number; years: number; startAge: number; tamoxifen: boolean; macula: boolean }
export function hcqPlan(i: HcqIn) {
  const kg = clamp(i.kg, 15, 160); const byWeight = kg * 5; const limit = Math.min(400, byWeight);
  const perWeek = Math.floor((limit * 7) / 200); const mgDay = (perWeek * 200) / 7;
  const days = Array.from({ length: 7 }, (_, d) => Math.floor(((d + 1) * perWeek) / 7) - Math.floor((d * perWeek) / 7));
  const risk = [i.egfr < 60 ? 'kidney disease' : '', i.tamoxifen ? 'tamoxifen' : '', i.startAge > 45 ? 'started after age 45' : '', i.macula ? 'macular disease' : ''].filter(Boolean);
  const yearlyFrom = risk.length ? 1 : 5; const years = clamp(i.years, 0, 25);
  return { byWeight, limit, perWeek, mgDay, perKg: mgDay / kg, days, risk, yearlyFrom, tooSmall: kg < 31, capped: byWeight > 400, eyeDue: years >= yearlyFrom, riskText: years <= 5 ? 'under 1% at correct doses' : years <= 10 ? 'under 2% at correct doses' : 'rising every year past 10' };
}

/** Risk of complete heart block in the next pregnancy of an anti-Ro positive mother, percent. */
export const heartBlockRisk = (childBefore: boolean, hcq: boolean) => (childBefore ? (hcq ? 7.4 : 18) : 2);

/* ───────────── dermatomyositis ───────────── */
export type DmAb = 'mi2' | 'tif1' | 'nxp2' | 'mda5' | 'sae' | 'jo1' | 'none';
export interface DmIn { ab: DmAb; over40: boolean; dysphagia: boolean; ulcer: boolean; persistent: boolean; amyopathic: boolean; male: boolean }
/** IMACS 2023 risk group for cancer in adults with myositis; dermatomyositis itself is one high-risk factor, clinically amyopathic disease an intermediate one. */
export function dmCancer(i: DmIn) {
  const high = [i.amyopathic ? '' : 'dermatomyositis', i.ab === 'tif1' ? 'anti-TIF1-γ' : '', i.ab === 'nxp2' ? 'anti-NXP2' : '', i.over40 ? 'older than 40 at onset' : '', i.persistent ? 'still active on treatment' : '', i.dysphagia ? 'moderate to severe dysphagia' : '', i.ulcer ? 'skin necrosis or ulcers' : ''].filter(Boolean);
  const mid = [i.amyopathic ? 'clinically amyopathic' : '', i.ab === 'mi2' ? 'anti-Mi-2' : '', i.ab === 'mda5' ? 'anti-MDA5' : '', i.ab === 'sae' ? 'anti-SAE1' : '', i.male ? 'male' : ''].filter(Boolean);
  const group: 'high' | 'moderate' | 'standard' = high.length >= 2 ? 'high' : high.length === 1 || mid.length >= 2 ? 'moderate' : 'standard';
  const pet = i.ab === 'tif1' && i.over40 && high.length >= 3;
  return { high, mid, group, pet };
}

/* ───────────── nailfold capillaries ───────────── */
export type NailPattern = 'normal' | 'early' | 'active' | 'late' | 'dm';
export interface Loop { x: number; limb: number; height: number; kind: 'hairpin' | 'giant' | 'bushy'; tilt: number; seed: number }
export interface Nailfold { loops: Loop[]; bleeds: { x: number; y: number; r: number }[]; density: number; giants: number; bushy: number }
/** Two millimeters of nailfold. x in mm (0 to 2), limb width in µm. Densities and widths are set so that the published rules read them correctly. */
export function nailfold(p: NailPattern, seed: number): Nailfold {
  const R = rng(seed * 7919 + 13); const spec = { normal: { n: 17, g: 0, b: 0, h: 0 }, early: { n: 15, g: 2, b: 0, h: 2 }, active: { n: 10, g: 5, b: 1, h: 5 }, late: { n: 5, g: 1, b: 3, h: 0 }, dm: { n: 9, g: 2, b: 5, h: 4 } }[p];
  const n = spec.n + (p === 'normal' || p === 'early' ? Math.floor(R() * 3) - 1 : 0); const gap = p === 'late' ? 0.45 + R() * 0.9 : -1;
  const step = spec.g ? Math.floor(n / spec.g) : n; const first = Math.floor(R() * step); const wide = Array.from({ length: spec.g }, (_, j) => first + j * step);
  const rest = Array.from({ length: n }, (_, i) => i).filter((i) => !wide.includes(i)); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const bush = rest.slice(0, spec.b);
  const loops = Array.from({ length: n }, (_, i): Loop => {
    let x = ((i + 0.5) / n) * 1.9 + 0.05 + (R() - 0.5) * (p === 'normal' ? 0.02 : 0.05); if (gap > 0 && Math.abs(x - gap) < 0.28) x = x < gap ? Math.max(0.06, x - 0.24) : Math.min(1.94, x + 0.24);
    const kind: Loop['kind'] = wide.includes(i) ? 'giant' : bush.includes(i) ? 'bushy' : 'hairpin';
    return { x, kind, limb: kind === 'giant' ? 56 + R() * 34 : kind === 'bushy' ? 14 + R() * 8 : (p === 'normal' ? 11 : 15) + R() * 9, height: kind === 'giant' ? 0.3 + R() * 0.12 : 0.22 + R() * 0.12, tilt: (R() - 0.5) * (p === 'normal' ? 6 : 22), seed: Math.floor(R() * 1e6) };
  });
  const bleeds = Array.from({ length: spec.h }, () => ({ x: 0.1 + R() * 1.8, y: 0.12 + R() * 0.2, r: 0.025 + R() * 0.03 }));
  return { loops, bleeds, density: n / 2, giants: loops.filter((l) => l.kind === 'giant').length, bushy: loops.filter((l) => l.kind === 'bushy').length };
}
/** Fast-track rules: giants, or 3 per mm or fewer with abnormal shapes, make a scleroderma-type pattern; 7 or more without giants does not. */
export function fastTrack(density: number, giants: number, abnormal: number): 'scleroderma' | 'not' {
  if (giants > 0) return 'scleroderma';
  if (density >= 7) return 'not';
  return density <= 3 && abnormal > 0 ? 'scleroderma' : 'not';
}

/* ───────────── Raynaud and systemic sclerosis ───────────── */
export interface RayIn { onset: number; ulcer: boolean; puffy: boolean; caps: boolean; ana: boolean; ssc: boolean }
export function raynaud(i: RayIn) {
  const ana = i.ana || i.ssc; const red = [i.ulcer ? 'finger ulcer or pit' : '', i.puffy ? 'puffy fingers' : '', i.caps ? 'abnormal nailfold capillaries' : '', i.ssc ? 'scleroderma antibody' : ana ? 'positive ANA' : '', i.onset > 40 ? 'first attack after 40' : ''].filter(Boolean);
  const hard = i.ulcer || i.puffy || i.caps || i.ssc;
  const five = !ana ? 11 : i.ssc && i.puffy ? 94 : i.ssc || i.puffy || i.caps ? 70 : 31;
  return { red, kind: hard ? ('secondary' as const) : ana || i.onset > 40 ? ('watch' as const) : ('primary' as const), five };
}
export interface SscIn { proximal: boolean; fingers: 0 | 2 | 4; tips: 0 | 2 | 3; telang: boolean; nail: boolean; lung: boolean; raynaud: boolean; ab: boolean }
export function sscScore(i: SscIn) {
  const rows: ScoreRow[] = [
    { label: 'Thick skin of both hands past the knuckles (MCP)', pts: i.proximal ? 9 : 0, note: 'enough alone' },
    { label: i.fingers === 4 ? 'Sclerodactyly' : 'Puffy fingers', pts: i.proximal ? 0 : i.fingers, note: 'higher one only' },
    { label: i.tips === 3 ? 'Pitting scars' : 'Fingertip ulcers', pts: i.tips, note: 'higher one only' },
    { label: 'Telangiectasia', pts: i.telang ? 2 : 0 }, { label: 'Abnormal nailfold capillaries', pts: i.nail ? 2 : 0 }, { label: 'Lung fibrosis or pulmonary arterial hypertension', pts: i.lung ? 2 : 0, note: '2 at most' },
    { label: 'Raynaud phenomenon', pts: i.raynaud ? 2 : 0 }, { label: 'Centromere, Scl-70 or RNA polymerase III', pts: i.ab ? 3 : 0, note: '3 at most' },
  ];
  const total = rows.reduce((s, r) => s + r.pts, 0);
  return { rows, total, meets: total >= 9 };
}
export const MRSS_SITES = ['face', 'chest', 'abdomen', 'fingersR', 'fingersL', 'handR', 'handL', 'forearmR', 'forearmL', 'armR', 'armL', 'thighR', 'thighL', 'legR', 'legL', 'footR', 'footL'] as const;
export type MrssSite = (typeof MRSS_SITES)[number];
export function mrss(m: Partial<Record<MrssSite, number>>) {
  const total = MRSS_SITES.reduce((s, k) => s + clamp(m[k] ?? 0, 0, 3), 0); const any = total > 0;
  const prox = (['chest', 'abdomen', 'armR', 'armL', 'thighR', 'thighL'] as MrssSite[]).some((k) => (m[k] ?? 0) > 0);
  return { total, type: !any ? ('none' as const) : prox ? ('diffuse' as const) : ('limited' as const) };
}

/* ───────────── morphea ───────────── */
/** Mosteller body surface, m² */
export const bsa = (cm: number, kg: number) => Math.sqrt((clamp(cm, 60, 210) * clamp(kg, 5, 150)) / 3600);
export const mtxMorphea = (cm: number, kg: number) => r1(15 * bsa(cm, kg));
export type MorpheaType = 'plaque' | 'generalized' | 'limb' | 'face' | 'deep';
export interface MorpheaIn { type: MorpheaType; child: boolean; joint: boolean; active: boolean }
export function morpheaPlan(i: MorpheaIn) {
  const systemic = i.active && (i.type !== 'plaque' || i.joint);
  const scans = [
    'Mark, measure and photograph the edge at every visit (LoSCAT: activity and damage scored apart)',
    ...(i.child ? ['Whole-joint exam, jaw joint included', 'Slit lamp for silent uveitis at diagnosis'] : ['Joint exam for limits of movement']),
    ...(i.type === 'face' ? ['MRI of the head at diagnosis, with or without symptoms', 'Slit lamp every 3 to 4 months for 3 years', 'Jaw and teeth: orthodontic and maxillofacial review'] : []),
    ...(i.type === 'limb' && i.child ? ['Leg or arm length and girth at each visit'] : []),
    ...(i.joint || i.type === 'deep' ? ['MRI of the limb: muscle, fascia, joint'] : []),
  ];
  return { systemic, scans };
}

/* ───────────── erythema nodosum ───────────── */
export type EnCause = 'idio' | 'strep' | 'sarcoid' | 'ibd' | 'drug' | 'preg' | 'tb' | 'gut' | 'fungal';
export const EN_NAME: Record<EnCause, string> = { idio: 'No cause found', strep: 'Streptococcal throat infection', sarcoid: 'Sarcoidosis (Löfgren)', ibd: 'Crohn disease or ulcerative colitis', drug: 'Drug', preg: 'Pregnancy', tb: 'Tuberculosis', gut: 'Bowel infection (Yersinia, Salmonella)', fungal: 'Coccidioides or Histoplasma' };
export interface EnIn { child: boolean; throat: boolean; ankles: boolean; cough: boolean; diarrhea: 'none' | 'short' | 'long'; drug: boolean; pregnant: boolean; tbRisk: boolean; region: 'none' | 'southwest' | 'midwest' }
export function enRank(i: EnIn): { id: EnCause; w: number }[] {
  // Starting weights follow the published shares; the multipliers are a teaching choice, so only the order is shown.
  const w: Record<EnCause, number> = i.child ? { idio: 35, strep: 28, sarcoid: 2, ibd: 5, drug: 3, preg: 0, tb: 6, gut: 8, fungal: 0.5 } : { idio: 45, strep: 30, sarcoid: 15, ibd: 3, drug: 6, preg: 0, tb: 1, gut: 1, fungal: 0.5 };
  if (i.throat) w.strep *= 5;
  if (i.ankles) w.sarcoid *= 6;
  if (i.cough) { w.sarcoid *= 2; w.tb *= 2; w.fungal *= 2; }
  if (i.diarrhea === 'short') w.gut *= 40; if (i.diarrhea === 'long') w.ibd *= 50;
  if (i.drug) w.drug *= i.child ? 40 : 20;
  if (i.pregnant) w.preg = 90;
  if (i.tbRisk) w.tb *= i.child ? 25 : 90;
  if (i.region !== 'none') w.fungal *= 100 * (i.cough ? 2 : 1);
  return (Object.keys(w) as EnCause[]).map((id) => ({ id, w: w[id] })).filter((x) => x.w > 0).sort((a, b) => b.w - a.w);
}
export function enTests(i: EnIn) {
  return [
    'Blood count, ESR or CRP', 'Throat culture or rapid strep test, and an ASO titer now and again within 4 weeks', 'Chest film: hilar nodes, tuberculosis',
    ...(i.tbRisk || i.child || i.cough ? ['Tuberculin skin test or interferon-gamma release assay'] : []),
    ...(i.diarrhea === 'short' ? ['Stool culture and PCR'] : []), ...(i.diarrhea === 'long' ? ['Fecal calprotectin, stool culture, then a gut referral'] : []),
    ...(i.pregnant || !i.child ? ['Pregnancy test if pregnancy is possible'] : ['Pregnancy test in a sexually active adolescent']),
    ...(i.region !== 'none' ? [i.region === 'southwest' ? 'Coccidioides serology' : 'Histoplasma antigen and serology'] : []),
    ...(i.drug ? ['Stop the suspect drug'] : []),
  ];
}
/** The life of one nodule. week 0 to 8. Color strengths 0 to 1. */
export function enStage(week: number) {
  const w = clamp(week, 0, 8);
  const red = w < 1 ? 0.75 : clamp(0.75 - (w - 1) * 0.42, 0, 1); const violet = w < 0.8 ? 0 : clamp(Math.min((w - 0.8) * 0.75, 1.15 - (w - 1.6) * 0.42), 0, 0.85); const yellow = clamp(Math.min((w - 1.8) * 0.8, 2.6 - w * 0.5), 0, 0.7); const brown = clamp(Math.min((w - 2.5) * 0.3, 1.15 - w * 0.1), 0, 0.6);
  const name = w < 1 ? 'Hot, tender nodule' : w < 2 ? 'Dusky and flatter' : w < 4 ? 'Bruise colors' : w < 6.5 ? 'Brown stain, no lump' : 'Fading stain';
  return { name, red, violet, yellow, brown, lump: clamp(1 - w / 2.6, 0, 1), pain: Math.round(clamp(9 - w * 4, 0, 9)), nodule: w <= 2, healedByWeek: 8 };
}

/* ───────────── panniculitis ───────────── */
export type PanSite = 'septal' | 'lobular'; export type PanClue = 'none' | 'miescher' | 'lymphoid' | 'ghost' | 'needles' | 'neutro' | 'membrane';
export type PanId = 'en' | 'nv' | 'lupus' | 'pancreas' | 'a1at' | 'needle' | 'lds' | 'cold' | 'pan' | 'open';
export const PAN_NAME: Record<PanId, string> = { en: 'Erythema nodosum', nv: 'Nodular vasculitis (erythema induratum)', lupus: 'Lupus profundus', pancreas: 'Pancreatic panniculitis', a1at: 'Alpha-1 antitrypsin panniculitis', needle: 'Fat necrosis of the newborn or post-steroid panniculitis', lds: 'Lipodermatosclerosis', cold: 'Cold panniculitis', pan: 'Polyarteritis or superficial thrombophlebitis', open: 'Not one named disease: ask for a deeper wedge' };
export function panName(site: PanSite, vasculitis: boolean, clue: PanClue): PanId {
  if (clue === 'ghost') return 'pancreas'; if (clue === 'needles') return 'needle'; if (clue === 'lymphoid') return 'lupus'; if (clue === 'membrane') return 'lds'; if (clue === 'neutro' && !vasculitis) return 'a1at';
  if (site === 'septal') return vasculitis ? 'pan' : 'en';
  return vasculitis ? 'nv' : clue === 'none' ? 'cold' : 'open';
}

/* ───────────── self tests ───────────── */
const N = { proximal: false, fingers: 0, tips: 0, telang: false, nail: false, lung: false, raynaud: false, ab: false } as SscIn;
const EN0: EnIn = { child: false, throat: false, ankles: false, cough: false, diarrhea: 'none', drug: false, pregnant: false, tbRisk: false, region: 'none' };
const DM0: DmIn = { ab: 'none', over40: false, dysphagia: false, ulcer: false, persistent: false, amyopathic: false, male: false };
const GR = { standard: 0, moderate: 1, high: 2 };
export const TESTS: SelfTest[] = [
  ['ct SLE: malar 6 + ulcers 2 (same domain) + joints 6 = 12', sleScore(true, ['acle', 'ulcers', 'joints']).total, 12, 0],
  ['ct SLE: 12 points without ANA does not classify', sleScore(false, ['acle', 'joints']).meets ? 1 : 0, 0, 0],
  ['ct SLE: discoid 4 + low C3 and C4 4 = 8, not met', sleScore(true, ['scle', 'c3andc4', 'c3orc4']).total, 8, 0],
  ['ct SLE: maximum 51', sleScore(true, SLE_DOMAINS.flatMap((d) => d.items.map((x) => x.id))).total, 51, 0],
  ['ct SSc: puffy 2 + Raynaud 2 + nailfold 2 + antibody 3 = 9', sscScore({ ...N, fingers: 2, raynaud: true, nail: true, ab: true }).total, 9, 0],
  ['ct SSc: proximal alone 9, fingers not added', sscScore({ ...N, proximal: true, fingers: 4 }).total, 9, 0],
  ['ct HCQ 60 kg: 300 mg ceiling', hcqPlan({ kg: 60, egfr: 90, years: 1, startAge: 30, tamoxifen: false, macula: false }).limit, 300, 0],
  ['ct HCQ 60 kg: 10 tablets of 200 mg a week', hcqPlan({ kg: 60, egfr: 90, years: 1, startAge: 30, tamoxifen: false, macula: false }).perWeek, 10, 0],
  ['ct HCQ 100 kg: capped at 400 mg', hcqPlan({ kg: 100, egfr: 90, years: 1, startAge: 30, tamoxifen: false, macula: false }).limit, 400, 0],
  ['ct HCQ eGFR 40: yearly eyes from year 1', hcqPlan({ kg: 60, egfr: 40, years: 1, startAge: 30, tamoxifen: false, macula: false }).yearlyFrom, 1, 0],
  ['ct heart block first anti-Ro pregnancy 2%', heartBlockRisk(false, false), 2, 0],
  ['ct heart block after affected child 18%', heartBlockRisk(true, false), 18, 0],
  ['ct any skin lupus to SLE at 10 y: 10%', cleRisk(10), 10, 0.01],
  ['ct EN nodule gone as a lump by week 3', enStage(3).lump, 0, 0.001],
  ['ct EN tender nodule lasts 2 weeks', enStage(2).nodule ? 1 : 0, 1, 0],
  ['ct EN sore throat: strep first', enRank({ ...EN0, throat: true })[0].id === 'strep' ? 1 : 0, 1, 0],
  ['ct EN ankles: sarcoid first', enRank({ ...EN0, ankles: true })[0].id === 'sarcoid' ? 1 : 0, 1, 0],
  ['ct DM TIF1 aged over 40: high', GR[dmCancer({ ...DM0, ab: 'tif1', over40: true }).group], 2, 0],
  ['ct amyopathic, MDA5, young woman: moderate', GR[dmCancer({ ...DM0, ab: 'mda5', amyopathic: true }).group], 1, 0],
  ['ct nailfold normal: density at least 7', nailfold('normal', 3).density >= 7 ? 1 : 0, 1, 0],
  ['ct nailfold late: scleroderma pattern', fastTrack(nailfold('late', 4).density, nailfold('late', 4).giants, nailfold('late', 4).bushy) === 'scleroderma' ? 1 : 0, 1, 0],
  ['ct mRSS all sites at 3 = 51', mrss(Object.fromEntries(MRSS_SITES.map((k) => [k, 3]))).total, 51, 0],
  ['ct MTX 15 mg/m² at 120 cm, 22 kg (0.856 m²)', mtxMorphea(120, 22), 12.8, 0.05],
];
