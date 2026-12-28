import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a), 0, 1);
/** Breslow thickness is reported to the nearest 0.1 mm. */
export const tenth = (v: number) => Math.round(clamp(v, 0, 60) * 10) / 10;

/* ───────────── staging (AJCC 8) */
export type T = 'Tis' | 'T1a' | 'T1b' | 'T2a' | 'T2b' | 'T3a' | 'T3b' | 'T4a' | 'T4b';
export const T_LIST: T[] = ['Tis', 'T1a', 'T1b', 'T2a', 'T2b', 'T3a', 'T3b', 'T4a', 'T4b'];
export function tCategory(mm: number, ulcer: boolean): T {
  const b = tenth(mm);
  if (b <= 0) return 'Tis';
  if (b < 0.8) return ulcer ? 'T1b' : 'T1a';
  if (b <= 1) return 'T1b';
  if (b <= 2) return ulcer ? 'T2b' : 'T2a';
  if (b <= 4) return ulcer ? 'T3b' : 'T3a';
  return ulcer ? 'T4b' : 'T4a';
}
export const T_TEXT: Record<T, string> = {
  Tis: 'in the epidermis only', T1a: 'under 0.8 mm, no ulcer', T1b: 'under 0.8 mm with an ulcer, or 0.8 to 1.0 mm', T2a: 'over 1 to 2 mm, no ulcer', T2b: 'over 1 to 2 mm, ulcer',
  T3a: 'over 2 to 4 mm, no ulcer', T3b: 'over 2 to 4 mm, ulcer', T4a: 'over 4 mm, no ulcer', T4b: 'over 4 mm, ulcer',
};
export const clinicalStage = (t: T) => ({ Tis: '0', T1a: 'IA', T1b: 'IB', T2a: 'IB', T2b: 'IIA', T3a: 'IIA', T3b: 'IIB', T4a: 'IIB', T4b: 'IIC' }[t]);
/** Clinical excision margin in cm: [low, high]. */
export const marginCm = (t: T): [number, number] => (t === 'Tis' ? [0.5, 1] : t[1] === '1' ? [1, 1] : t[1] === '2' ? [1, 2] : [2, 2]);
export const marginText = (t: T) => { const [a, b] = marginCm(t); return a === b ? `${a} cm` : `${a} to ${b} cm`; };
/** 5- and 10-year melanoma-specific survival with negative nodes, only where the article's text states it. */
export const SURV: Partial<Record<T, [number, number]>> = { T1a: [99, 98], T1b: [99, 96], T2b: [93, 88], T3a: [94, 88], T4b: [82, 75] };
export function survival(t: T): { text: string; five?: number; ten?: number } {
  const s = SURV[t];
  if (s) return { text: `${s[0]}% at 5 years, ${s[1]}% at 10 years`, five: s[0], ten: s[1] };
  if (t === 'Tis') return { text: 'cannot spread while it stays in the epidermis' };
  return { text: t === 'T2a' ? 'between T1b (96%) and T2b (88%) at 10 years' : 'between T3a (88%) and T4b (75%) at 10 years' };
}
export interface NodeAdvice { band: string; lo: number; hi: number; advice: string; tone: 'ok' | 'warn' | 'stop' }
export function nodeAdvice(t: T): NodeAdvice {
  if (t === 'Tis') return { band: 'none expected', lo: 0, hi: 0, advice: 'No node biopsy.', tone: 'ok' };
  if (t === 'T1a') return { band: 'under 5%', lo: 0, hi: 5, advice: 'Not recommended. Consider it only with adverse features: young age, lymphovascular invasion, many mitoses, or a positive deep margin near 0.8 mm.', tone: 'ok' };
  if (t === 'T1b') return { band: '5 to 10%', lo: 5, hi: 10, advice: 'Discuss and consider.', tone: 'warn' };
  return { band: 'over 10%', lo: 10, hi: 100, advice: 'Discuss and offer.', tone: 'stop' };
}
export type N = 'N1a' | 'N1b' | 'N1c' | 'N2a' | 'N2b' | 'N2c' | 'N3a' | 'N3b' | 'N3c';
export const N_TEXT: Record<N, string> = {
  N1a: '1 node, found by node biopsy', N1b: '1 node, felt or seen on imaging', N1c: 'satellites or in-transit only', N2a: '2 or 3 nodes, all found by node biopsy', N2b: '2 or 3 nodes, at least 1 felt or seen',
  N2c: 'satellites or in-transit plus 1 node', N3a: '4 or more nodes, all found by node biopsy', N3b: '4 or more, at least 1 felt or seen, or matted', N3c: 'satellites or in-transit plus 2 or more nodes',
};
/** Pathologic stage III subgroup by T and N (AJCC 8 grid). */
export function stageThree(t: Exclude<T, 'Tis'>, n: N): 'IIIA' | 'IIIB' | 'IIIC' | 'IIID' {
  if (n[1] === '3') return t === 'T4b' ? 'IIID' : 'IIIC';
  if (n === 'N2c') return 'IIIC';
  if (t === 'T3b' || t === 'T4a' || t === 'T4b') return 'IIIC';
  if (t === 'T2b' || t === 'T3a') return 'IIIB';
  return n === 'N1a' || n === 'N2a' ? 'IIIA' : 'IIIB';
}

/* ───────────── growth (median rates, Liu 2006) */
export const GROWTH = { ssm: 0.12, lmm: 0.13, nodular: 0.49 };
export const depthAfter = (rate: number, months: number) => tenth(clamp(rate, 0, 2) * clamp(months, 0, 60));

/* ───────────── a mole through life: schematic, 0 to 1 */
export interface MoleState { size: number; drop: number; raise: number; pigment: number; stage: 'none' | 'junctional' | 'compound' | 'dermal' | 'fading' }
export function moleAt(age: number): MoleState {
  const a = clamp(age, 0, 90);
  const size = ramp(a, 5, 22) * (1 - 0.55 * ramp(a, 68, 90));
  return { size, drop: ramp(a, 16, 58), raise: ramp(a, 22, 55) * (1 - 0.7 * ramp(a, 68, 90)), pigment: 1 - 0.8 * ramp(a, 38, 80), stage: a <= 5 ? 'none' : a < 20 ? 'junctional' : a < 45 ? 'compound' : a < 70 ? 'dermal' : 'fading' };
}

/* ───────────── dermoscopy */
export interface Spec {
  net: 'none' | 'regular' | 'atypical'; glob: 'none' | 'regular' | 'irregular'; streak: 'none' | 'even' | 'uneven'; blotch: 'none' | 'even' | 'uneven';
  vessel: 'none' | 'comma' | 'dotted' | 'arbor' | 'looped' | 'coiled' | 'mixed'; homog: 'none' | 'blue' | 'pink' | 'brown';
  veil: boolean; regress: boolean; asym: boolean; milia: boolean; comedo: boolean; leaf: boolean; lagoon: boolean; patch: boolean; circles: boolean;
}
export const PLAIN: Spec = { net: 'none', glob: 'none', streak: 'none', blotch: 'none', vessel: 'none', homog: 'brown', veil: false, regress: false, asym: false, milia: false, comedo: false, leaf: false, lagoon: false, patch: false, circles: false };
export interface Pt { label: string; on: boolean; pts: number }
export function threePoint(s: Spec): { rows: Pt[]; total: number; positive: boolean } {
  const rows = [
    { label: 'Asymmetry of color or structure', on: s.asym, pts: 1 },
    { label: 'Atypical network', on: s.net === 'atypical', pts: 1 },
    { label: 'Blue-white structures', on: s.veil || s.regress || s.homog === 'blue' || s.leaf || s.patch, pts: 1 },
  ];
  const total = rows.filter((r) => r.on).length;
  return { rows, total, positive: total >= 2 };
}
export function sevenPoint(s: Spec): { rows: Pt[]; total: number } {
  const rows = [
    { label: 'Atypical network', on: s.net === 'atypical', pts: 2 }, { label: 'Blue-white veil', on: s.veil, pts: 2 }, { label: 'Atypical vessels', on: s.vessel === 'mixed' || s.vessel === 'dotted', pts: 2 },
    { label: 'Irregular streaks', on: s.streak === 'uneven', pts: 1 }, { label: 'Irregular dots or globules', on: s.glob === 'irregular', pts: 1 }, { label: 'Irregular blotch', on: s.blotch === 'uneven', pts: 1 }, { label: 'Regression', on: s.regress, pts: 1 },
  ];
  return { rows, total: rows.reduce((a, r) => a + (r.on ? r.pts : 0), 0) };
}
export type Family = 'melanocytic' | 'bcc' | 'sk' | 'angioma' | 'df' | 'scc' | 'dermal' | 'none';
/** Step 1 of the two-step method: which family do the structures point to, and why. */
export function stepOne(s: Spec): { family: Family; why: string } {
  const alarm = s.net === 'atypical' || s.veil || s.streak === 'uneven';
  if (alarm) return { family: 'melanocytic', why: 'An atypical network, a veil or uneven streaks outrank every benign clue.' };
  if (s.patch) return { family: 'df', why: 'A central white patch with a fine network around it: dermatofibroma.' };
  if (s.leaf || s.vessel === 'arbor') return { family: 'bcc', why: 'Leaf-like areas or tree-like vessels without a network: basal cell carcinoma.' };
  if (s.lagoon) return { family: 'angioma', why: 'Sharply edged red to purple lagoons: hemangioma or angiokeratoma.' };
  if (s.milia || s.comedo) return { family: 'sk', why: 'White milia-like cysts or dark comedo-like openings: seborrheic keratosis.' };
  if (s.circles || s.vessel === 'coiled' || s.vessel === 'looped') return { family: 'scc', why: 'White circles, coiled or looped vessels: a keratinizing tumor.' };
  if (s.net !== 'none' || s.glob !== 'none' || s.streak !== 'none' || s.homog === 'blue') return { family: 'melanocytic', why: 'Network, globules, streaks or even blue color: a melanocytic lesion. Go to step 2.' };
  if (s.vessel === 'comma') return { family: 'dermal', why: 'Comma vessels in a soft bump: dermal nevus.' };
  return { family: 'none', why: 'No structure you can name. A lesion without features is treated as a possible melanoma.' };
}
/** BRAAFF checklist for palms and soles. */
export interface Acral { blotch: boolean; ridge: boolean; asymS: boolean; asymC: boolean; furrow: boolean; fibrillar: boolean }
export const braaff = (a: Acral) => (a.blotch ? 1 : 0) + (a.ridge ? 3 : 0) + (a.asymS ? 1 : 0) + (a.asymC ? 1 : 0) - (a.furrow ? 1 : 0) - (a.fibrillar ? 1 : 0);
/** Where melanin sits (mm below the surface) and the color it shows. */
export function depthColor(mm: number): { name: string; hex: string; where: string } {
  const d = clamp(mm, 0, 1.5);
  if (d < 0.03) return { name: 'black', hex: '#1b1210', where: 'stratum corneum and upper epidermis' };
  if (d < 0.08) return { name: 'dark brown', hex: '#4b2a17', where: 'middle epidermis' };
  if (d < 0.14) return { name: 'light brown', hex: '#8f5c33', where: 'basal layer' };
  if (d < 0.35) return { name: 'gray to blue-gray', hex: '#76808d', where: 'papillary dermis' };
  return { name: 'blue', hex: '#456292', where: 'reticular dermis' };
}

/* ───────────── a back full of moles */
export type MoleStyle = 'solid' | 'eclipse' | 'cockade' | 'pink' | 'twotone';
export type OddKind = 'dark' | 'pinkbump' | 'gray' | 'big' | 'tinyblack';
export interface BackMole { x: number; y: number; r: number; style: MoleStyle; seed: number; odd?: OddKind }
const gen = (seed: number) => { let s = ((Math.imul((Math.floor(Math.abs(Number.isFinite(seed) ? seed : 1)) >>> 0) + 1, 2654435761) >>> 0) % 2147483646) + 1; return () => { s = (s * 48271) % 2147483647; return (s - 1) / 2147483646; }; };
/** 180 x 130 mm of back, 2 units per mm. One board in five holds no odd mole. */
export function makeBack(seed: number, count = 26): { moles: BackMole[]; odd: number; styles: MoleStyle[] } {
  const R = gen(seed * 7919 + 13); for (let i = 0; i < 5; i++) R();
  const all: MoleStyle[] = ['solid', 'eclipse', 'cockade', 'twotone', 'pink'];
  const a = all[Math.floor(R() * 4)]; const b = R() < 0.4 ? all[(all.indexOf(a) + 1 + Math.floor(R() * 3)) % 4] : a;
  const none = R() < 0.2; const kinds: OddKind[] = ['dark', 'pinkbump', 'gray', 'big', 'tinyblack']; const kind = kinds[Math.floor(R() * 5)];
  const moles: BackMole[] = []; const n = Math.round(clamp(count, 8, 40));
  for (let k = 0; k < n * 60 && moles.length < n; k++) {
    const r = 2.2 + R() * 2.6; const x = 16 + R() * 328, y = 16 + R() * 222;
    if (moles.every((m) => Math.hypot(m.x - x, m.y - y) > 27)) moles.push({ x, y, r, style: R() < 0.7 ? a : b, seed: Math.floor(R() * 1e6) });
  }
  const odd = none || !moles.length ? -1 : Math.floor(R() * moles.length);
  if (odd >= 0) moles[odd] = { ...moles[odd], odd: kind, r: { dark: 6.2, pinkbump: 5.4, gray: 6.6, big: 8.6, tinyblack: 2.6 }[kind] };
  return { moles, odd, styles: a === b ? [a] : [a, b] };
}

/* ───────────── what a biopsy sees */
export type Tech = 'excision' | 'saucer' | 'shave' | 'punch';
/** Depth of the tumor at position x (0 to 1 across). The deepest point sits off center. */
export const tumorDepth = (x: number, max: number) => { const q = clamp(x, 0, 1), m = clamp(max, 0, 10); return Math.max(m * 0.35 * Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 2)), m * Math.exp(-(((q - 0.68) / 0.13) ** 2)) * (q > 0 && q < 1 ? 1 : 0)); };
export const SHAVE_MM = 0.7, SAUCER_MM = 2.5, PUNCH_HALF = 0.13;
export function sample(tech: Tech, max: number, pos: number): { read: number; cut: boolean; truth: number } {
  const truth = tenth(max);
  let seen = truth;
  if (tech === 'punch') { seen = 0; for (let i = -10; i <= 10; i++) seen = Math.max(seen, tumorDepth(clamp(pos + (i / 10) * PUNCH_HALF, 0, 1), max)); }
  const limit = tech === 'shave' ? SHAVE_MM : tech === 'saucer' ? SAUCER_MM : 60;
  return { read: tenth(Math.min(seen, limit)), cut: seen > limit, truth };
}

export const TESTS: SelfTest[] = [
  ['mm: 0.7 mm without ulcer is T1a', T_LIST.indexOf(tCategory(0.7, false)), 1, 0],
  ['mm: 0.75 mm rounds to 0.8, T1b', T_LIST.indexOf(tCategory(0.75, false)), 2, 0],
  ['mm: 0.5 mm with ulcer is T1b', T_LIST.indexOf(tCategory(0.5, true)), 2, 0],
  ['mm: 1.04 mm rounds to 1.0, T1b', T_LIST.indexOf(tCategory(1.04, false)), 2, 0],
  ['mm: 2.0 mm is T2a', T_LIST.indexOf(tCategory(2, false)), 3, 0],
  ['mm: 4.1 mm with ulcer is T4b', T_LIST.indexOf(tCategory(4.1, true)), 8, 0],
  ['mm: margin for T2 up to 2 cm', marginCm('T2a')[1], 2, 0],
  ['mm: margin for in situ from 0.5 cm', marginCm('Tis')[0], 0.5, 0],
  ['mm: T4b 10-year survival', survival('T4b').ten ?? 0, 75, 0],
  ['mm: three-point total, SSM', threePoint({ ...PLAIN, asym: true, net: 'atypical', veil: true }).total, 3, 0],
  ['mm: seven-point total 2+2+1+1', sevenPoint({ ...PLAIN, net: 'atypical', veil: true, streak: 'uneven', regress: true }).total, 6, 0],
  ['mm: BRAAFF ridge plus two asymmetries', braaff({ blotch: false, ridge: true, asymS: true, asymC: true, furrow: false, fibrillar: false }), 5, 0],
  ['mm: nodular melanoma after 4 months, 0.49 x 4 = 1.96', depthAfter(GROWTH.nodular, 4), 2, 0.001],
  ['mm: T1a N1a is IIIA', stageThree('T1a', 'N1a') === 'IIIA' ? 1 : 0, 1, 0],
  ['mm: T4b N3a is IIID', stageThree('T4b', 'N3a') === 'IIID' ? 1 : 0, 1, 0],
  ['mm: a shave of a 3 mm tumor reads 0.7', sample('shave', 3, 0.5).read, 0.7, 0],
];
