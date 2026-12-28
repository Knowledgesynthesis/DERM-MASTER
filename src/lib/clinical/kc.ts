import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

/* Math for benign growths, keratinocyte cancer and rare skin cancers. Every number is checked in derm-work/verified-kc.md. */
export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
const r1 = (v: number) => Math.round(v * 10) / 10;

/* ───────────── squamous cell carcinoma: three systems side by side ───────────── */
export interface SccIn {
  cm: number; depthMm: number; beyondFat: boolean; grade: 'well' | 'moderate' | 'poor'; nerve: 'none' | 'small' | 'large'; bone: 'none' | 'minor' | 'marrow' | 'skull';
  site: 'trunk' | 'head' | 'special'; suppressed: boolean; recurrent: boolean; fuzzy: boolean; scar: boolean; fast: boolean; symptoms: boolean; desmo: boolean; lvi: boolean;
}
export type BwhT = 'T1' | 'T2a' | 'T2b' | 'T3';
export type AjccT = 'T1' | 'T2' | 'T3' | 'T4a' | 'T4b';
export const bwhFactors = (s: SccIn): string[] => [
  ...(s.cm >= 2 ? ['2 cm or wider'] : []), ...(s.grade === 'poor' ? ['poorly differentiated'] : []), ...(s.nerve === 'large' ? ['nerve 0.1 mm or thicker'] : []), ...(s.beyondFat ? ['grows beyond the fat'] : []),
];
export function bwh(s: SccIn): BwhT { const n = bwhFactors(s).length; return s.bone !== 'none' || n >= 4 ? 'T3' : n >= 2 ? 'T2b' : n === 1 ? 'T2a' : 'T1'; }
export function ajcc8(s: SccIn): { t: AjccT; why: string } {
  if (s.bone === 'skull') return { t: 'T4b', why: 'skull base or its openings' };
  if (s.bone === 'marrow') return { t: 'T4a', why: 'through cortical bone or into marrow' };
  const w = [...(s.cm >= 4 ? ['4 cm or wider'] : []), ...(s.bone === 'minor' ? ['minor bone erosion'] : []), ...(s.nerve === 'large' ? ['large or deep nerve'] : []), ...(s.beyondFat ? ['beyond the fat'] : []), ...(s.depthMm > 6 ? ['deeper than 6 mm'] : [])];
  if (w.length) return { t: 'T3', why: w.join(', ') };
  return s.cm >= 2 ? { t: 'T2', why: '2 cm to under 4 cm' } : { t: 'T1', why: 'under 2 cm, no deep feature' };
}
/** 10-year local recurrence, node metastasis, disease-specific death, percent. */
export const BWH_RATE: Record<BwhT, [number, number, number]> = { T1: [0.9, 0.2, 0], T2a: [9.8, 5.2, 1.2], T2b: [28.4, 23.8, 17.4], T3: [84.2, 62.1, 94.8] };
export const AJCC_RATE: Record<AjccT, [number, number, number] | null> = { T1: [1.1, 0.4, 0], T2: [15.8, 12.2, 7.6], T3: [19.7, 14.1, 9.3], T4a: null, T4b: [73.6, 42.6, 82.2] };
export type Nccn = 'low' | 'high' | 'very high';
/** 5-year rates in the validation cohort of 10,196 tumors. */
export const NCCN_RATE: Record<Nccn, [number, number, number]> = { low: [0.8, 0.1, 0.1], high: [1.5, 0.5, 0.5], 'very high': [9.4, 7.3, 10.5] };
export function nccn(s: SccIn): { g: Nccn; why: string[] } {
  const v = [...(s.cm >= 4 ? ['4 cm or wider'] : []), ...(s.grade === 'poor' ? ['poor differentiation'] : []), ...(s.desmo ? ['desmoplastic'] : []), ...(s.depthMm > 6 ? ['deeper than 6 mm'] : []), ...(s.beyondFat || s.bone !== 'none' ? ['beyond the fat'] : []), ...(s.nerve === 'large' ? ['nerve deep or 0.1 mm or thicker'] : []), ...(s.lvi ? ['in lymph or blood vessels'] : [])];
  if (v.length) return { g: 'very high', why: v };
  const h = [...(s.site !== 'trunk' ? [s.site === 'head' ? 'head or neck, any size' : 'hand, foot, shin or anogenital, any size'] : s.cm >= 2 ? ['2 cm or wider on trunk or limb'] : []), ...(s.fuzzy ? ['poorly defined edge'] : []), ...(s.recurrent ? ['recurrent'] : []), ...(s.suppressed ? ['immune suppression'] : []), ...(s.scar ? ['old radiation or scar'] : []), ...(s.fast ? ['rapid growth'] : []), ...(s.symptoms ? ['nerve symptoms'] : []), ...(s.nerve === 'small' ? ['small nerve involved'] : [])];
  return h.length ? { g: 'high', why: h } : { g: 'low', why: ['no high-risk feature'] };
}
/** Brodland and Zitelli surgical margin in mm. */
export const sccMargin = (s: SccIn) => (nccn(s).g === 'low' ? 4 : 6);

/* ───────────── numbers needed to treat ───────────── */
/** Percent with event in control and treated arm. Zero when no benefit. */
export const nnt = (controlPct: number, treatedPct: number) => (controlPct - treatedPct > 0 ? 100 / (controlPct - treatedPct) : 0);
export type Shield = 'sunscreen' | 'nicotinamide' | 'acitretin';
export type Host = 'usual' | 'transplant';
export interface Effect { rr: number; lo: number; hi: number; known: boolean; note: string }
export function shieldEffect(d: Shield, host: Host, cancer: 'scc' | 'bcc'): Effect {
  if (d === 'sunscreen') return cancer === 'scc' ? { rr: 0.61, lo: 0.46, hi: 0.81, known: host === 'usual', note: host === 'usual' ? 'Nambour trial, tumors over 4.5 years' : 'Not tested in transplant recipients in this trial; sun protection is still the base.' } : { rr: 1, lo: 1, hi: 1, known: false, note: 'Nambour found no effect on basal cell carcinoma.' };
  if (d === 'nicotinamide') {
    if (host === 'transplant') return { rr: 1, lo: 0.8, hi: 1.3, known: true, note: 'ONTRANS: 207 against 210 new cancers. No benefit; stopped early.' };
    return cancer === 'scc' ? { rr: 0.7, lo: 0.49, hi: 1, known: true, note: 'ONTRAC, 12 months; benefit gone once stopped.' } : { rr: 0.8, lo: 0.61, hi: 1.06, known: true, note: 'ONTRAC, 12 months; the interval includes no effect.' };
  }
  if (host === 'transplant' && cancer === 'scc') return { rr: 2 / 18, lo: 2 / 18, hi: 2 / 18, known: true, note: '2 against 18 tumors in 6 months, 38 people analyzed. A tiny trial: the size of the effect is unsure.' };
  return { rr: 1, lo: 1, hi: 1, known: false, note: host === 'usual' ? 'The trial was in kidney transplant recipients only.' : 'The trial counted squamous cell carcinomas.' };
}
/** Tumors avoided a year for an expected number of new ones. */
export const avoided = (perYear: number, rr: number) => Math.max(0, clamp(perYear, 0, 50) * (1 - rr));

/* ───────────── actinic keratosis field treatment ───────────── */
export type AkId = 'fu' | 'imiq' | 'pdt' | 'tirb' | 'calcfu' | 'cryo';
export interface AkTx { id: AkId; name: string; how: string; days: number; healed: number; area: string; result: string; pct: number; pctOf: string; curve: [number, number][]; src: string[]; watch: string }
export const AK: AkTx[] = [
  { id: 'fu', name: 'Fluorouracil 5% cream', how: 'Twice daily for 2 to 4 weeks, until the spots erode', days: 28, healed: 70, area: 'trial fields of 25 to 100 cm²', result: '74.7% still a success 12 months after treatment ended', pct: 74.7, pctOf: 'at least 75% fewer spots at 12 months', curve: [[0, 0], [5, 0.12], [10, 0.4], [16, 0.75], [24, 1], [32, 0.9], [45, 0.45], [60, 0.12], [70, 0]], src: ['kc-jansen', 'kc-fulabel'], watch: 'Not in pregnancy or DPD deficiency. Keep pets away from the cream.' },
  { id: 'calcfu', name: 'Calcipotriol plus fluorouracil', how: 'The mix twice daily for 4 days', days: 4, healed: 24, area: 'face, scalp or arms', result: '87.8% fewer spots at 8 weeks, against 26.3% with fluorouracil in petrolatum', pct: 87.8, pctOf: 'mean fall in number at 8 weeks', curve: [[0, 0], [3, 0.25], [5, 0.65], [8, 0.85], [12, 0.5], [18, 0.18], [24, 0]], src: ['kc-calcfu'], watch: 'A compounded use, not a label. 131 people, one center.' },
  { id: 'imiq', name: 'Imiquimod 5% cream', how: 'Twice a week for 16 weeks, washed off after about 8 hours', days: 112, healed: 140, area: '25 cm² of face or scalp', result: '53.9% still a success at 12 months', pct: 53.9, pctOf: 'at least 75% fewer spots at 12 months', curve: [[0, 0], [14, 0.25], [28, 0.55], [56, 0.65], [84, 0.6], [112, 0.5], [126, 0.2], [140, 0]], src: ['kc-jansen', 'kc-imiqlabel'], watch: 'Flu-like aches can come with it.' },
  { id: 'pdt', name: 'Photodynamic therapy (MAL)', how: 'One clinic session: cream, then red light', days: 1, healed: 14, area: 'whole field in one visit', result: '37.7% still a success at 12 months', pct: 37.7, pctOf: 'at least 75% fewer spots at 12 months', curve: [[0, 0], [1, 0.7], [3, 0.8], [6, 0.5], [10, 0.2], [14, 0]], src: ['kc-jansen'], watch: 'Pain under the lamp; light sensitivity afterward.' },
  { id: 'tirb', name: 'Tirbanibulin 1% ointment', how: 'Once daily for 5 days', days: 5, healed: 28, area: 'up to 100 cm² of face or scalp (label 2024)', result: '44% and 54% fully clear at day 57, against 5% and 13% with vehicle', pct: 49, pctOf: 'all spots clear at day 57 (middle of two trials)', curve: [[0, 0], [3, 0.12], [6, 0.35], [8, 0.42], [14, 0.25], [21, 0.08], [28, 0]], src: ['kc-tirb', 'kc-tirblabel'], watch: 'The label counts 73% with spots again within 12 months.' },
  { id: 'cryo', name: 'Liquid nitrogen, spot by spot', how: 'Freeze each spot once', days: 1, healed: 14, area: 'single spots, not a field', result: 'Clear in 39% under 5 s, 69% at 5 to 20 s, 83% over 20 s of freeze', pct: 69, pctOf: 'spots clear after 5 to 20 s', curve: [[0, 0], [1, 0.6], [3, 0.7], [7, 0.4], [14, 0]], src: ['kc-aadak'], watch: 'Longer freeze, more pale scars: a high price on brown and dark skin.' },
];
/** Strength of the skin reaction, 0 to 1. A teaching shape between labeled start, end and healing. */
export function akReaction(id: AkId, day: number) {
  const c = (AK.find((a) => a.id === id) ?? AK[0]).curve; const d = clamp(day, 0, 400);
  for (let i = 1; i < c.length; i++) if (d <= c[i][0]) { const [a, y1] = c[i - 1], [b, y2] = c[i]; return y1 + ((y2 - y1) * (d - a)) / Math.max(0.001, b - a); }
  return 0;
}
/** Chance that at least one of n spots turns into carcinoma, percent, from the VA cohort's per-spot risk. */
export const akFieldRisk = (n: number, years: 1 | 4) => { const p = years === 1 ? 0.006 : 0.0257; return r1((1 - Math.pow(1 - p, clamp(Math.round(n), 0, 200))) * 100); };

/* ───────────── basal cell carcinoma ───────────── */
export type Zone = 'H' | 'M' | 'L';
export const ZONE_LIMIT: Record<Zone, number> = { H: 0, M: 10, L: 20 };
export const FACE_ZONE: Record<string, Zone> = { hairline: 'M', forehead: 'M', cheek: 'M', submental: 'M', temple: 'H', glabella: 'H', upperlid: 'H', lowerlid: 'H', innereye: 'H', nosebridge: 'H', nosetip: 'H', fold: 'H', upperlip: 'H', vermilion: 'H', vermilionborder: 'H', chin: 'H', jaw: 'H', ear: 'H', preauricular: 'H' };
export type BccType = 'nodular' | 'superficial' | 'infiltrative' | 'morpheaform' | 'micronodular';
export const AGGRESSIVE: BccType[] = ['infiltrative', 'morpheaform', 'micronodular'];
export interface BccIn { zone: Zone; mm: number; type: BccType; fuzzy: boolean; recurrent: boolean; suppressed: boolean; radiated: boolean }
export function bccRisk(b: BccIn): { high: boolean; why: string[] } {
  const w = [...(b.zone === 'H' ? ['H zone: high risk at any size'] : b.mm >= ZONE_LIMIT[b.zone] ? [`${ZONE_LIMIT[b.zone]} mm or wider in the ${b.zone} zone`] : []), ...(AGGRESSIVE.includes(b.type) ? [`${b.type} growth`] : []), ...(b.fuzzy ? ['edge hard to see'] : []), ...(b.recurrent ? ['recurrent'] : []), ...(b.suppressed ? ['immune suppression'] : []), ...(b.radiated ? ['old radiation field'] : [])];
  return { high: w.length > 0, why: w.length ? w : ['low-risk site, size, type and host'] };
}
/** Percent of tumors still present at a given margin (Breuninger 1991); straight lines between 2, 3 and 5 mm. */
export function tumorLeft(mm: number, fibrosing: boolean) {
  const p: [number, number][] = fibrosing ? [[2, 48], [3, 34], [5, 18]] : [[2, 30], [3, 16], [5, 5]]; const m = clamp(mm, 2, 5);
  return m <= 3 ? p[0][1] + (p[1][1] - p[0][1]) * (m - 2) : p[1][1] + ((p[2][1] - p[1][1]) * (m - 3)) / 2;
}
export type BccTx = 'mohs' | 'excision' | 'edc' | 'radiation' | 'imiquimod' | 'fu' | 'pdt' | 'cryo';
/** Estimated recurrence, percent, low-risk tumors, network meta-analysis 2018. */
export const BCC_REC: Record<BccTx, { name: string; pct: number }> = {
  excision: { name: 'Standard excision', pct: 3.8 }, mohs: { name: 'Mohs surgery', pct: 3.8 }, radiation: { name: 'Radiation', pct: 3.5 }, edc: { name: 'Curettage and electrodesiccation', pct: 6.9 }, imiquimod: { name: 'Imiquimod 5%', pct: 14.1 }, fu: { name: 'Fluorouracil 5%', pct: 18.8 }, pdt: { name: 'Photodynamic therapy (MAL)', pct: 18.8 }, cryo: { name: 'Cryosurgery', pct: 22.3 },
};
export type BccPatient = 'fit' | 'frail' | 'gorlin' | 'pregnant' | 'child';
export function bccFit(tx: BccTx, type: BccType, high: boolean, zone: Zone, mm: number, p: BccPatient): { ok: 'yes' | 'maybe' | 'no'; why: string } {
  const drug = tx === 'imiquimod' || tx === 'fu' || tx === 'pdt' || tx === 'cryo';
  if (tx === 'radiation') { if (p === 'gorlin') return { ok: 'no', why: 'Radiation seeds new tumors in Gorlin syndrome.' }; if (p === 'child') return { ok: 'no', why: 'Radiation in childhood is itself a cause of these cancers.' }; if (p === 'pregnant') return { ok: 'no', why: 'Surgery under local anesthetic does the job.' }; return { ok: p === 'frail' ? 'yes' : 'maybe', why: 'For people who cannot or will not have surgery.' }; }
  if (tx === 'mohs') return high ? { ok: 'yes', why: 'The whole edge is read: first choice for high-risk tumors.' } : { ok: 'maybe', why: 'Works, but a simple excision does as well at this risk.' };
  if (tx === 'excision') return high ? { ok: 'maybe', why: 'Needs wider margins and a full look at the edge before closing.' } : { ok: 'yes', why: '4 mm margin.' };
  if (high) return { ok: 'no', why: 'High-risk tumor: no margin is checked with this method.' };
  if (tx === 'edc') return type === 'nodular' || type === 'superficial' ? { ok: 'yes', why: 'Low-risk tumors only; heals as a pale round scar. Not on hair-bearing skin.' } : { ok: 'no', why: 'Strands slip the curette.' };
  if (drug && type !== 'superficial') return { ok: tx === 'imiquimod' && type === 'nodular' ? 'maybe' : 'no', why: tx === 'imiquimod' ? 'SINS treated nodular tumors for 12 weeks; off label.' : 'Too thick for this method.' };
  if (p === 'pregnant' && tx === 'fu') return { ok: 'no', why: 'Fluorouracil is contraindicated in pregnancy.' };
  if (p === 'child' && drug) return { ok: 'no', why: 'Not labeled in children. Ask first why a child has this tumor.' };
  if (tx === 'imiquimod') return mm <= 20 && zone !== 'H' ? { ok: 'yes', why: '5 times a week for 6 weeks, with a 1 cm rim, up to 2.0 cm; trunk, neck, limbs.' } : { ok: 'no', why: 'Label: up to 2.0 cm, not face, hands or feet.' };
  if (tx === 'fu') return { ok: 'yes', why: 'Twice daily for 3 to 6 weeks, up to 12.' };
  return { ok: 'maybe', why: tx === 'pdt' ? 'One in five comes back; leaves the best-looking skin.' : 'One in five comes back; leaves a pale mark.' };
}

/* ───────────── Mohs simulator: hidden roots around a visible tumor ───────────── */
export interface Root { a: number; amp: number; w: number; deep: number }
export interface Tumor { name: string; r: number; base: number; depth: number; roots: Root[]; fibrosing: boolean }
export const HOURS = 12;
const TAU = Math.PI * 2;
const bump = (t: Tumor, th: number, k: 'amp' | 'deep') => t.roots.reduce((s, q) => { let d = Math.abs((((th - q.a) % TAU) + TAU) % TAU); if (d > Math.PI) d = TAU - d; return s + q[k] * Math.exp(-Math.pow(d / Math.max(0.05, q.w), 2)); }, 0);
/** How far tumor runs beyond the visible edge (mm) at an angle; 0 = 12 o'clock, clockwise. */
export const reach = (t: Tumor, th: number) => t.base + bump(t, th, 'amp');
export const rootDepth = (t: Tumor, th: number) => t.depth + bump(t, th, 'deep');
export const TUMORS: Tumor[] = [
  { name: 'Nodular, cheek', r: 5, base: 0.8, depth: 1.8, roots: [{ a: 1.2, amp: 0.7, w: 0.5, deep: 0.4 }], fibrosing: false },
  { name: 'Infiltrative, nose', r: 4.5, base: 1, depth: 2.2, roots: [{ a: 3.8, amp: 4.4, w: 0.3, deep: 1.6 }, { a: 0.4, amp: 0.7, w: 0.6, deep: 0 }], fibrosing: true },
  { name: 'Morpheaform, came back', r: 6, base: 1.6, depth: 2.4, roots: [{ a: 0.9, amp: 5.4, w: 0.34, deep: 2.6 }, { a: 2.7, amp: 2.4, w: 0.3, deep: 0.4 }, { a: 4.9, amp: 3.6, w: 0.3, deep: 1.2 }], fibrosing: true },
];
/** A new hidden tumor for each seed. */
export function newTumor(seed: number): Tumor {
  const R = rng(seed * 7919 + 13); const n = 1 + Math.floor(R() * 3); const fib = R() > 0.4;
  return { name: `Tumor ${Math.max(1, Math.round(seed))}`, r: r1(3.5 + R() * 3), base: r1(0.6 + R() * 0.9), depth: r1(1.6 + R()), fibrosing: fib, roots: Array.from({ length: n }, (_, i) => ({ a: ((i + R() * 0.7) / n) * TAU, amp: r1((fib ? 1.6 : 0.4) + R() * (fib ? 4 : 1.8)), w: 0.26 + R() * 0.2, deep: r1(R() * 2.4) })) };
}
export interface Cut { side: number[]; deep: number[]; layers: number }
export const firstCut = (): Cut => ({ side: Array(HOURS).fill(2) as number[], deep: Array(HOURS).fill(2.5) as number[], layers: 1 });
export const nextCut = (c: Cut, hours: number[]): Cut => ({ side: c.side.map((v, i) => (hours.includes(i) ? v + 2 : v)), deep: c.deep.map((v, i) => (hours.includes(i) ? v + 2 : v)), layers: c.layers + 1 });
const inSector = (i: number) => [-0.45, -0.22, 0, 0.22, 0.45].map((k) => ((i + k) / HOURS) * TAU);
export type Edge = 'clear' | 'side' | 'deep' | 'both';
export function readEdge(t: Tumor, c: Cut): Edge[] {
  return Array.from({ length: HOURS }, (_, i) => { const s = Math.max(...inSector(i).map((a) => reach(t, a))) > c.side[i]; const d = Math.max(...inSector(i).map((a) => rootDepth(t, a))) > c.deep[i]; return s && d ? 'both' : s ? 'side' : d ? 'deep' : 'clear'; });
}
export const mohsArea = (t: Tumor, c: Cut) => c.side.reduce((s, m) => s + (Math.PI / HOURS) * (t.r + m) ** 2, 0);
export const diskArea = (t: Tumor, m: number) => Math.PI * (t.r + clamp(m, 0, 20)) ** 2;
/** Same hidden tumor, one ellipse to the fat, cut into slices like bread. */
export function breadLoaf(t: Tumor, marginMm: number, spacingMm: number): { slices: number; seenPct: number; left: boolean; found: boolean; xs: number[] } {
  const R = t.r + clamp(marginMm, 1, 20); const s = clamp(spacingMm, 1, 6); const n = Math.max(1, Math.floor((2 * R) / s));
  const xs = Array.from({ length: n }, (_, i) => -R + (2 * R * (i + 0.5)) / n);
  const over = (th: number) => reach(t, th) > marginMm;
  const left = Array.from({ length: 180 }, (_, i) => (i / 180) * TAU).some(over);
  const found = xs.some((x) => { const a = Math.asin(clamp(x / R, -1, 1)); return over(a) || over(Math.PI - a); });
  return { slices: n, seenPct: Math.round((0.005 / s) * 10000) / 100, left, found, xs };
}

/* ───────────── keloids ───────────── */
/** Milligrams of triamcinolone in a syringe. */
export const tacMg = (mL: number, mgPerMl: number) => r1(clamp(mL, 0, 10) * clamp(mgPerMl, 0, 40));
export type KSite = 'earlobe' | 'chest' | 'shoulder' | 'jaw' | 'limb';
export interface KIn { site: KSite; cm: number; age: number; dark: boolean; months: number; spread: boolean; failed: boolean }
export const isKeloid = (k: KIn) => k.spread;
export interface KStep { title: string; body: string; src: string[] }
export function keloidPlan(k: KIn): { name: string; tension: 'high' | 'low'; mgml: string; steps: KStep[]; avoid: string[] } {
  const high = k.site === 'chest' || k.site === 'shoulder'; const child = k.age < 18; const ear = k.site === 'earlobe';
  const steps: KStep[] = [];
  if (!k.spread) {
    steps.push({ title: 'Silicone and time', body: 'Silicone sheet 12 to 24 hours a day for 2 to 3 months. A hypertrophic scar stays inside the wound and often flattens by itself.', src: ['kc-keloid09'] });
    steps.push({ title: 'Inject if it itches, hurts or grows', body: 'Triamcinolone 10 to 40 mg/mL into the scar every 4 to 6 weeks.', src: ['kc-keloid09'] });
  } else {
    steps.push({ title: 'Inject first', body: `Triamcinolone ${k.cm < 2 ? '10 to 20' : '20 to 40'} mg/mL into the bulk of the scar, not under it, every 4 to 6 weeks until flat. 50 to 100% flatten; 9 to 50% come back.`, src: ['kc-keloid09'] });
    steps.push({ title: 'Add fluorouracil if steroid alone stalls', body: 'Steroid with fluorouracil beat steroid alone (odds ratio 3.45) with fewer visible vessels (odds ratio 0.24).', src: ['kc-tacfu'] });
    if (k.failed || k.cm >= 3 || ear) steps.push({ title: 'Cut only with a second treatment booked', body: ear ? 'Earlobe: shave or excise, then steroid 10 to 14 days later and a pressure earring at 24 to 30 mm Hg for 6 to 12 months.' : `Excise, then ${child ? 'steroid 10 to 14 days after surgery and silicone' : 'radiation, or steroid 10 to 14 days after surgery'}. ${high ? 'Chest and shoulder pull: relapse is commonest here.' : ''}`, src: ['kc-keloid24', 'kc-keloid26'] });
  }
  steps.push({ title: 'See them again', body: 'Keloids return late. Check at 3, 6 and 12 months and inject at the first firm itch.', src: ['kc-keloid26'] });
  const avoid = ['Excision alone: 50 to 100% come back, often bigger.', ...(child ? ['Radiation in a growing child.'] : []), ...(k.dark ? ['Freezing: it can leave a white patch on dark skin. Steroid can do so too, for months; warn first.'] : []), ...(ear ? [] : ['Imiquimod after excision away from the earlobe: 76.8% came back.'])];
  return { name: k.spread ? 'Keloid' : 'Hypertrophic scar', tension: high ? 'high' : 'low', mgml: k.cm < 2 ? '10 to 20' : '20 to 40', steps, avoid };
}
export const KELOID_REC: { name: string; lo: number; hi: number }[] = [
  { name: 'Excision alone', lo: 50, hi: 100 }, { name: 'then triamcinolone', lo: 6.6, hi: 33 }, { name: 'then external beam', lo: 14, hi: 29.3 }, { name: 'then brachytherapy', lo: 3.1, hi: 15 }, { name: 'then pressure', lo: 10.7, hi: 14 },
];

/* ───────────── mycosis fungoides ───────────── */
export interface MfIn { bsa: number; plaque: boolean; tumor: boolean; node: 0 | 1 | 2 | 3; sezary: number; organ: boolean }
export const mfT = (m: MfIn) => (m.bsa >= 80 ? 'T4' : m.tumor ? 'T3' : `T${m.bsa < 10 ? 1 : 2}${m.plaque ? 'b' : 'a'}`);
export const mfB = (cells: number) => (cells >= 1000 ? 'B2' : cells >= 250 ? 'B1' : 'B0');
export function mfStage(m: MfIn): string {
  const T = mfT(m), B = mfB(m.sezary);
  if (m.organ) return 'IVB'; if (m.node === 3) return 'IVA2'; if (B === 'B2') return 'IVA1';
  if (T === 'T4') return B === 'B1' ? 'IIIB' : 'IIIA'; if (T === 'T3') return 'IIB'; if (m.node > 0) return 'IIA';
  return T.startsWith('T1') ? 'IA' : 'IB';
}
/** Share of adult body surface by chart region; front and back add up to 100. */
export const REGION_BSA: Record<string, number> = { scalp: 1.5, forehead: 0.7, cheeks: 1, midface: 0.4, chin: 0.9, neck: 1, chest: 7, abdomen: 8, groin: 2, axilla: 1, armF: 3.6, antecubital: 0.6, forearmF: 2.6, wrist: 0.4, palm: 1, thighF: 8, knee: 1.5, shin: 5.5, ankle: 0.7, foot: 1.6, scalpB: 3.5, nape: 1, upperBack: 9, lowerBack: 7, buttocks: 5, armB: 3.6, elbow: 0.8, forearmB: 2.8, handB: 1.2, thighB: 8.6, popliteal: 1, calf: 6, sole: 1.5 };
export const bsaOf = (ids: string[]) => r1(ids.reduce((s, i) => s + (REGION_BSA[i] ?? 0), 0));

/* ───────────── odd lesion: rank the rare cancers from four clues ───────────── */
export type Look = 'plaque' | 'violet' | 'bruise' | 'eczema' | 'yellow' | 'ulcer' | 'pale';
export type OSite = 'scalp' | 'face' | 'eyelid' | 'trunk' | 'groin' | 'leg' | 'covered';
export type Pace = 'weeks' | 'months' | 'years';
export type OHost = 'old' | 'adult' | 'child' | 'hiv' | 'cancer' | 'lymph';
export interface OddIn { look: Look; site: OSite; pace: Pace; host: OHost }
export interface OddDx { id: string; name: string; look: Partial<Record<Look, number>>; site: Partial<Record<OSite, number>>; pace: Partial<Record<Pace, number>>; host: Partial<Record<OHost, number>>; biopsy: string; next: string; src: string[] }
export const ODD: OddDx[] = [
  { id: 'mcc', name: 'Merkel cell carcinoma', look: { violet: 4, ulcer: 1 }, site: { face: 2, scalp: 2, eyelid: 1, leg: 1 }, pace: { weeks: 3, months: 2 }, host: { old: 2, hiv: 1 }, biopsy: 'Deep punch or excision now. Small blue cells, CK20 dots, TTF-1 negative.', next: 'Sentinel node with the wide excision, imaging, then radiation.', src: ['kc-aeiou', 'kc-mccpdq'] },
  { id: 'dfsp', name: 'Dermatofibrosarcoma protuberans', look: { plaque: 4, violet: 1 }, site: { trunk: 3, scalp: 1, groin: 1, leg: 1 }, pace: { years: 3, months: 1 }, host: { adult: 2, child: 1 }, biopsy: 'Punch deep into fat or an incision: CD34 positive spindle cells; test for COL1A1-PDGFB.', next: 'Mohs or 2 to 4 cm margins with every edge read.', src: ['kc-dfsp'] },
  { id: 'angio', name: 'Angiosarcoma', look: { bruise: 4, violet: 2, ulcer: 1 }, site: { scalp: 3, face: 2, leg: 1, trunk: 1 }, pace: { weeks: 2, months: 2 }, host: { old: 2, lymph: 4, cancer: 1 }, biopsy: 'Several punches, also from skin that looks nearly normal: the edge is wider than the bruise.', next: 'Sarcoma team this week; surgery with more than 50 Gy, or a taxane.', src: ['kc-angio'] },
  { id: 'empd', name: 'Extramammary Paget disease', look: { eczema: 4, ulcer: 1 }, site: { groin: 4 }, pace: { years: 2, months: 2 }, host: { old: 2, adult: 1 }, biopsy: 'Several punches, with any nodule: large pale cells in the epidermis. Stains separate skin origin from bowel or bladder.', next: 'Look for a second cancer by site; margin-controlled surgery.', src: ['kc-empd', 'kc-empdscreen'] },
  { id: 'sebca', name: 'Sebaceous carcinoma', look: { yellow: 4, eczema: 1 }, site: { eyelid: 4, face: 1 }, pace: { months: 3, years: 1 }, host: { old: 2, adult: 1 }, biopsy: 'Full-thickness lid biopsy; a shave misses it. Ask for mismatch repair stains if young or many tumors.', next: 'Eye surgeon, margin check, nodes. Skin check every 6 months for 3 years.', src: ['kc-sebca'] },
  { id: 'afx', name: 'Atypical fibroxanthoma', look: { ulcer: 3, violet: 2 }, site: { scalp: 3, face: 3 }, pace: { weeks: 2, months: 2 }, host: { old: 3 }, biopsy: 'Deep shave or excision to see the base; stains must rule out melanoma and squamous cell carcinoma.', next: 'Mohs or excision. 4.7% return, 0.6% spread.', src: ['kc-afx'] },
  { id: 'mets', name: 'Metastasis from an inner cancer', look: { plaque: 2, violet: 2, ulcer: 1 }, site: { trunk: 2, scalp: 2 }, pace: { weeks: 2, months: 2 }, host: { cancer: 5, old: 1 }, biopsy: 'Punch into the center of the nodule; compare with the old tumor block.', next: 'Call the oncologist. In women breast leads, in men lung.', src: ['kc-mets'] },
  { id: 'ks', name: 'Kaposi sarcoma', look: { bruise: 2, violet: 3, plaque: 1 }, site: { leg: 3, face: 1, trunk: 1 }, pace: { months: 2, years: 2, weeks: 1 }, host: { hiv: 5, old: 1 }, biopsy: 'Punch of a raised spot: spindle cells, HHV-8 stain positive.', next: 'HIV test for everyone; look in the mouth; antiretroviral drugs start.', src: ['kc-kspdq'] },
  { id: 'mf', name: 'Mycosis fungoides', look: { eczema: 3, pale: 4, plaque: 1 }, site: { covered: 4, trunk: 1, groin: 1 }, pace: { years: 3, months: 1 }, host: { child: 2, adult: 1, old: 1 }, biopsy: 'Two or more broad shaves from untreated patches, after 2 to 4 weeks without steroid; repeat if the answer is no and the rash persists.', next: 'Stage by body surface, nodes and blood. Light therapy or steroid first.', src: ['kc-mfpdq', 'kc-mfkids'] },
];
export function rankOdd(o: OddIn): { d: OddDx; pts: number; why: string[] }[] {
  return ODD.map((d) => { const a = d.look[o.look] ?? 0, b = d.site[o.site] ?? 0, c = d.pace[o.pace] ?? 0, e = d.host[o.host] ?? 0; return { d, pts: a + b + c + e, why: [...(a > 1 ? ['look'] : []), ...(b > 1 ? ['site'] : []), ...(c > 1 ? ['pace'] : []), ...(e > 1 ? ['person'] : [])] }; }).sort((x, y) => y.pts - x.pts || x.d.id.localeCompare(y.d.id));
}

const S0: SccIn = { cm: 1.2, depthMm: 3, beyondFat: false, grade: 'well', nerve: 'none', bone: 'none', site: 'trunk', suppressed: false, recurrent: false, fuzzy: false, scar: false, fast: false, symptoms: false, desmo: false, lvi: false };
const T_ = (v: string, l: string[]) => l.indexOf(v);
const BW = ['T1', 'T2a', 'T2b', 'T3'], AJ = ['T1', 'T2', 'T3', 'T4a', 'T4b'], NC = ['low', 'high', 'very high'], MS = ['IA', 'IB', 'IIA', 'IIB', 'IIIA', 'IIIB', 'IVA1', 'IVA2', 'IVB'];
const M0: MfIn = { bsa: 6, plaque: false, tumor: false, node: 0, sezary: 50, organ: false };
export const TESTS: SelfTest[] = [
  ['kc BWH no factor is T1', T_(bwh(S0), BW), 0, 0],
  ['kc BWH 2.5 cm and poor is T2b', T_(bwh({ ...S0, cm: 2.5, grade: 'poor' }), BW), 2, 0],
  ['kc BWH four factors is T3', T_(bwh({ ...S0, cm: 2, grade: 'poor', nerve: 'large', beyondFat: true }), BW), 3, 0],
  ['kc AJCC 2.0 cm is T2', T_(ajcc8({ ...S0, cm: 2 }).t, AJ), 1, 0],
  ['kc AJCC 7 mm deep is T3', T_(ajcc8({ ...S0, depthMm: 7 }).t, AJ), 2, 0],
  ['kc NCCN small ear tumor is high', T_(nccn({ ...S0, site: 'head' }).g, NC), 1, 0],
  ['kc NCCN poor grade is very high', T_(nccn({ ...S0, grade: 'poor' }).g, NC), 2, 0],
  ['kc SCC margin high risk 6 mm', sccMargin({ ...S0, cm: 2.2 }), 6, 0],
  ['kc NNT acitretin 9/19 v 2/19', nnt(900 / 19, 200 / 19), 2.714, 0.001],
  ['kc NNT C-POST 24 months', nnt(35.9, 12.9), 4.348, 0.001],
  ['kc BCC tumor left at 4 mm', tumorLeft(4, false), 10.5, 0.001],
  ['kc BCC 12 mm on cheek is high', bccRisk({ zone: 'M', mm: 12, type: 'nodular', fuzzy: false, recurrent: false, suppressed: false, radiated: false }).high ? 1 : 0, 1, 0],
  ['kc triamcinolone 0.4 mL at 40', tacMg(0.4, 40), 16, 0],
  ['kc field risk 20 spots 4 years', akFieldRisk(20, 4), 40.6, 0.05],
  ['kc MF 12% patches is IB', T_(mfStage({ ...M0, bsa: 12 }), MS), 1, 0],
  ['kc Sezary count 1500 is IVA1', T_(mfStage({ ...M0, bsa: 85, sezary: 1500 }), MS), 6, 0],
  ['kc regions add up to 100', bsaOf(Object.keys(REGION_BSA)), 100, 0.05],
  ['kc first layer clears the nodular tumor', readEdge(TUMORS[0], firstCut()).filter((e) => e !== 'clear').length, 0, 0],
  ['kc disk area 5 mm tumor with 4 mm', diskArea(TUMORS[0], 4), 254.47, 0.01],
];
