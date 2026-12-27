import type { SelfTest } from './types';

export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };

/* ───────────── topical steroid ladder (MSD Manual table) ───────────── */
export interface SteroidRow { d: string; s: string; v: string; c: number }
const row = (d: string, s: string, v: string, c: number): SteroidRow => ({ d, s, v, c });
export const STEROIDS: SteroidRow[] = [
  row('clobetasol propionate', '0.05%', 'cream, ointment, foam', 1), row('halobetasol propionate', '0.05%', 'cream, ointment', 1), row('betamethasone dipropionate, augmented', '0.05%', 'ointment', 1), row('fluocinonide', '0.1%', 'cream', 1),
  row('fluocinonide', '0.05%', 'cream, gel, ointment, solution', 2), row('desoximetasone', '0.25%', 'cream, ointment', 2), row('halcinonide', '0.1%', 'cream, ointment', 2), row('mometasone furoate', '0.1%', 'ointment', 2), row('betamethasone dipropionate', '0.05%', 'ointment', 2),
  row('triamcinolone acetonide', '0.1%', 'ointment', 3), row('fluticasone propionate', '0.005%', 'ointment', 3), row('betamethasone valerate', '0.1%', 'ointment', 3), row('betamethasone dipropionate', '0.05%', 'lotion', 3), row('desoximetasone', '0.05%', 'cream', 3),
  row('triamcinolone acetonide', '0.1%', 'cream', 4), row('mometasone furoate', '0.1%', 'cream, lotion', 4), row('fluocinolone acetonide', '0.025%', 'ointment', 4),
  row('triamcinolone acetonide', '0.1%', 'lotion', 5), row('fluticasone propionate', '0.05%', 'cream', 5), row('hydrocortisone butyrate', '0.1%', 'cream, ointment, solution', 5), row('hydrocortisone valerate', '0.2%', 'cream, ointment', 5), row('betamethasone valerate', '0.1%', 'cream', 5), row('desonide', '0.05%', 'ointment', 5), row('fluocinolone acetonide', '0.025%', 'cream', 5),
  row('desonide', '0.05%', 'cream', 6), row('alclometasone dipropionate', '0.05%', 'cream, ointment', 6), row('fluocinolone acetonide', '0.01%', 'cream, solution', 6), row('triamcinolone acetonide', '0.025%', 'cream, lotion', 6), row('betamethasone valerate', '0.1%', 'lotion', 6),
  row('hydrocortisone', '1% or 2.5%', 'cream, lotion, ointment', 7),
];
export interface ClassInfo { name: string; hue: number; use: string; notOn: string; days: string; child: string }
export const CLASS: Record<number, ClassInfo> = {
  1: { name: 'I, superpotent', hue: 350, use: 'Palms, soles, thick plaques, lichen simplex, blistering disease', notOn: 'Face, groin, armpits, under occlusion', days: '2 weeks on the label, 50 g a week at most', child: 'Label: not under 12 years. A specialist may use it for days.' },
  2: { name: 'II, potent', hue: 15, use: 'Hands, feet, thick plaques on trunk and limbs', notOn: 'Face, folds, diaper area', days: 'Up to 12 weeks in adults, less in children', child: 'Days to 2 weeks, on thick skin only.' },
  3: { name: 'III, upper mid', hue: 32, use: 'Trunk and limbs in flares', notOn: 'Face, folds, diaper area', days: 'Up to 12 weeks in adults; stop when flat', child: 'Up to about 2 weeks for a flare on body skin.' },
  4: { name: 'IV, mid', hue: 48, use: 'Trunk and limbs, the everyday strength', notOn: 'Face and folds, except for days', days: 'Up to 12 weeks in adults; stop when flat', child: 'The usual choice for body flares, days to 3 weeks.' },
  5: { name: 'V, lower mid', hue: 85, use: 'Trunk and limbs, milder or thinner skin', notOn: 'Eyelids; face for days only', days: 'Up to 12 weeks in adults; stop when flat', child: 'Fluticasone cream and hydrocortisone butyrate cream carry labels from 3 months.' },
  6: { name: 'VI, mild', hue: 150, use: 'Face, folds, infants', notOn: 'Of little use on palms and soles', days: 'Face and folds in blocks of 1 to 2 weeks', child: 'Desonide gel and foam from 3 months, alclometasone from 1 year.' },
  7: { name: 'VII, least potent', hue: 200, use: 'Eyelids, face, diaper area, infants', notOn: 'Of little use on palms and soles', days: 'No fixed limit; stop when clear', child: 'First choice for face and diaper area.' },
};
export const findSteroid = (q: string) => { const t = q.trim().toLowerCase(); return t ? STEROIDS.filter((r) => `${r.d} ${r.v}`.toLowerCase().includes(t)) : []; };

/* ───────────── fingertip units ───────────── */
export type FtuAge = 'm3' | 'y1' | 'y3' | 'y6' | 'adult';
export type FtuArea = 'faceNeck' | 'arm' | 'leg' | 'front' | 'back';
export const FTU: Record<FtuAge, Record<FtuArea, number>> = {
  m3: { faceNeck: 1, arm: 1, leg: 1.5, front: 1, back: 1.5 },
  y1: { faceNeck: 1.5, arm: 1.5, leg: 2, front: 2, back: 3 },
  y3: { faceNeck: 1.5, arm: 2, leg: 3, front: 3, back: 3.5 },
  y6: { faceNeck: 2, arm: 2.5, leg: 4.5, front: 3.5, back: 5 },
  adult: { faceNeck: 2.5, arm: 4, leg: 8, front: 7, back: 7 },
};
/** Share of each table area that one chart region stands for (own split; hand and foot follow the adult table). */
export const SHARE: Record<string, [FtuArea, number]> = {
  forehead: ['faceNeck', 0.15], cheeks: ['faceNeck', 0.2], midface: ['faceNeck', 0.1], chin: ['faceNeck', 0.15], neck: ['faceNeck', 0.2], nape: ['faceNeck', 0.2],
  armF: ['arm', 0.15], armB: ['arm', 0.17], antecubital: ['arm', 0.05], elbow: ['arm', 0.05], forearmF: ['arm', 0.13], forearmB: ['arm', 0.14], wrist: ['arm', 0.06], palm: ['arm', 0.125], handB: ['arm', 0.125],
  thighF: ['leg', 0.19], thighB: ['leg', 0.19], knee: ['leg', 0.05], popliteal: ['leg', 0.04], shin: ['leg', 0.12], calf: ['leg', 0.13], ankle: ['leg', 0.03], foot: ['leg', 0.125], sole: ['leg', 0.125],
  chest: ['front', 0.42], abdomen: ['front', 0.42], groin: ['front', 0.1], axilla: ['front', 0.06], upperBack: ['back', 0.42], lowerBack: ['back', 0.3], buttocks: ['back', 0.28],
};
/** Fingertip units for one application on the painted regions; limbs count both sides unless one is set. */
export function ftuFor(age: FtuAge, ids: string[], bothSides = true) {
  return ids.reduce((s, id) => { const q = SHARE[id]; if (!q) return s; const limb = q[0] === 'arm' || q[0] === 'leg'; return s + FTU[age][q[0]] * q[1] * (limb && bothSides ? 2 : 1); }, 0);
}
export const TUBES = [15, 30, 45, 60, 80, 454];
/** Smallest single pack that covers the course, or how many large ones. */
export function tube(grams: number): { n: number; size: number } {
  const g = Math.max(0, grams); const one = TUBES.find((t) => t >= g); if (one) return { n: 1, size: one }; return { n: Math.ceil(g / 454), size: 454 };
}
export const THIN = ['forehead', 'cheeks', 'midface', 'chin', 'neck', 'groin', 'axilla', 'antecubital', 'popliteal'];
export function steroidWarnings(age: FtuAge, cls: number, ids: string[], gramsWeek: number, days: number): string[] {
  const w: string[] = []; const child = age !== 'adult'; const thin = ids.filter((i) => THIN.includes(i)); const face = ids.some((i) => ['forehead', 'cheeks', 'midface', 'chin'].includes(i));
  if (cls === 1 && child) w.push('Class I is not labeled under 12 years.');
  if (cls === 1 && gramsWeek > 50) w.push(`${round(gramsWeek)} g a week is over the 50 g limit for class I.`);
  if (cls === 1 && days > 14) w.push('Class I: the label stops at 2 consecutive weeks.');
  if (cls <= 5 && ids.includes('groin')) w.push('Diaper area or groin: a diaper or a fold works like plastic wrap. Use class VI or VII.');
  if (cls <= 5 && face) w.push('Face: use class VI or VII, or a drug that is not a steroid.');
  else if (cls <= 3 && thin.length) w.push('Folds and neck: thin skin. Step down to class VI or VII.');
  if (thin.length && days > 14) w.push('Face and folds: treat in blocks of 1 to 2 weeks, then stop or switch.');
  if (cls >= 6 && ids.length > 0 && ids.every((i) => ['palm', 'sole', 'handB', 'foot'].includes(i))) w.push('Palms and soles barely absorb a mild steroid. It will fail here.');
  if (child && cls <= 2 && gramsWeek > 14) w.push('Children have shown adrenal suppression from as little as 14 g of potent steroid a week.');
  return w;
}

/* ───────────── absorption (DermNet list; forearm is the yardstick) ───────────── */
export const ABSORB: Record<string, number> = { forearmF: 1, forearmB: 1, axilla: 4, forehead: 7, cheeks: 7, midface: 7, chin: 7, groin: 30, palm: 0.1, sole: 0.05 };
export const absorb = (id: string): number | null => ABSORB[id] ?? null;
/** Body surface by Mosteller, m². */
export const bsa = (cm: number, kg: number) => Math.sqrt((Math.max(0, cm) * Math.max(0, kg)) / 3600);
/** Skin per kilogram, cm²/kg. */
export const skinPerKg = (cm: number, kg: number) => (kg > 0 ? (bsa(cm, kg) * 10000) / kg : 0);

/* ───────────── bleach bath ───────────── */
/** Percent sodium hypochlorite after mixing. */
export const bleachPct = (mL: number, stock: number, liters: number) => (liters > 0 ? (Math.max(0, mL) * stock) / (liters * 1000) : 0);
export const bleachMl = (target: number, stock: number, liters: number) => (stock > 0 ? (target * liters * 1000) / stock : 0);
export const CUP = 236.6;

/* ───────────── vehicles ───────────── */
export type VehicleId = 'ointment' | 'cream' | 'lotion' | 'gel' | 'foam' | 'solution' | 'paste';
export interface Vehicle { name: string; made: string; occl: number; spread: number; sting: number; preserv: string; good: string[]; bad: string[]; note: string }
export const VEHICLES: Record<VehicleId, Vehicle> = {
  ointment: { name: 'Ointment', made: 'About 80% oil, little or no water', occl: 3, spread: 1, sting: 0, preserv: 'none needed; contact allergy is rare', good: ['dry, scaly plaque', 'palm or sole', 'infant skin, split and sore'], bad: ['hairy scalp', 'armpit or groin fold', 'weeping eczema'], note: 'Holds water in, so the drug goes in deeper. Greasy: ask whether the patient will wear it.' },
  cream: { name: 'Cream', made: 'About half oil, half water, held by an emulsifier', occl: 2, spread: 2, sting: 2, preserv: 'needed: water feeds germs', good: ['armpit or groin fold', 'weeping eczema', 'face, by day'], bad: ['hairy scalp', 'infant skin, split and sore'], note: 'Rubs in and is worn by day. Stings on broken skin.' },
  lotion: { name: 'Lotion', made: 'Mostly water or alcohol with some oil; shake it', occl: 1, spread: 3, sting: 2, preserv: 'needed', good: ['hairy scalp', 'large area of the trunk', 'armpit or groin fold'], bad: ['dry, scaly plaque', 'infant skin, split and sore'], note: 'Spreads fast over a large or hairy area.' },
  gel: { name: 'Gel', made: 'Water or alcohol in a polymer net; no oil', occl: 0, spread: 3, sting: 3, preserv: 'often', good: ['hairy scalp', 'acne on the face'], bad: ['weeping eczema', 'infant skin, split and sore', 'dry, scaly plaque'], note: 'Liquefies on warm skin and dries clear. Alcohol burns raw skin.' },
  foam: { name: 'Foam', made: 'Liquid with a propellant; breaks at body heat', occl: 0, spread: 3, sting: 2, preserv: 'varies', good: ['hairy scalp', 'large area of the trunk'], bad: ['infant skin, split and sore'], note: 'Little residue. Good for scalp in tightly coiled hair if part lines are used.' },
  solution: { name: 'Solution', made: 'Drug dissolved in water or alcohol', occl: 0, spread: 3, sting: 3, preserv: 'varies', good: ['hairy scalp'], bad: ['dry, scaly plaque', 'infant skin, split and sore'], note: 'Drips to the root. A water-based soak dries a weeping patch; an alcohol base stings.' },
  paste: { name: 'Paste', made: 'Ointment or water base packed with powder, such as zinc oxide', occl: 2, spread: 0, sting: 0, preserv: 'usually none', good: ['diaper area'], bad: ['hairy scalp', 'large area of the trunk'], note: 'Stays put and shields from stool and urine. Do not scrub it off; add more.' },
};
export const JOBS = ['dry, scaly plaque', 'palm or sole', 'hairy scalp', 'armpit or groin fold', 'weeping eczema', 'infant skin, split and sore', 'diaper area', 'large area of the trunk', 'face, by day', 'acne on the face'];
export const vehicleFit = (v: VehicleId, job: string): 'good' | 'bad' | 'so' => (VEHICLES[v].good.includes(job) ? 'good' : VEHICLES[v].bad.includes(job) ? 'bad' : 'so');
/** Name of an oil-in-water or water-in-oil mix from its share of oil. */
export const emulsionName = (oil: number): VehicleId => (oil >= 70 ? 'ointment' : oil >= 35 ? 'cream' : 'lotion');

/* ───────────── non-steroid picker ───────────── */
export type NsDisease = 'ad' | 'psoriasis' | 'sebderm' | 'vitiligo' | 'hand';
export type NsSite = 'face' | 'fold' | 'body' | 'scalp';
export interface NsDrug { id: string; name: string; cls: string; dx: Partial<Record<NsDisease, number>>; max?: number; sites: NsSite[]; how: string; watch: string; box?: boolean; src: string }
export const NS_DRUGS: NsDrug[] = [
  { id: 'crisaborole', name: 'Crisaborole 2% ointment', cls: 'PDE4 inhibitor', dx: { ad: 0.25 }, sites: ['face', 'fold', 'body'], how: 'Twice daily; once daily when clear', watch: 'Stings: 4% against 1% on vehicle', src: 'tx-crisalabel' },
  { id: 'rof005', name: 'Roflumilast 0.05% cream', cls: 'PDE4 inhibitor', dx: { ad: 2 }, max: 6, sites: ['face', 'fold', 'body'], how: 'Once daily, ages 2 to 5', watch: 'Not in moderate or severe liver disease', src: 'tx-roflabel' },
  { id: 'rof015', name: 'Roflumilast 0.15% cream', cls: 'PDE4 inhibitor', dx: { ad: 6 }, sites: ['face', 'fold', 'body'], how: 'Once daily', watch: 'Not in moderate or severe liver disease', src: 'tx-roflabel' },
  { id: 'rof03', name: 'Roflumilast 0.3% cream', cls: 'PDE4 inhibitor', dx: { psoriasis: 2 }, sites: ['face', 'fold', 'body'], how: 'Once daily, folds included, no time limit', watch: 'Not in moderate or severe liver disease', src: 'tx-rof26' },
  { id: 'roffoam', name: 'Roflumilast 0.3% foam', cls: 'PDE4 inhibitor', dx: { sebderm: 9, psoriasis: 12 }, sites: ['face', 'fold', 'body', 'scalp'], how: 'Once daily', watch: 'Not in moderate or severe liver disease', src: 'tx-roffoam' },
  { id: 'tapinarof', name: 'Tapinarof 1% cream', cls: 'AhR agonist', dx: { ad: 2, psoriasis: 18 }, sites: ['face', 'fold', 'body'], how: 'Once daily', watch: 'Folliculitis, contact dermatitis, headache', src: 'tx-taplabel' },
  { id: 'pimecrolimus', name: 'Pimecrolimus 1% cream', cls: 'calcineurin inhibitor', dx: { ad: 2 }, sites: ['face', 'fold', 'body'], how: 'Twice daily in flares, mild to moderate disease', watch: 'Second line, not for constant use', box: true, src: 'tx-pimelabel' },
  { id: 'tac003', name: 'Tacrolimus 0.03% ointment', cls: 'calcineurin inhibitor', dx: { ad: 2 }, sites: ['face', 'fold', 'body'], how: 'Twice daily in flares, then 2 to 3 days a week', watch: 'Burns for the first days (43% of children)', box: true, src: 'tx-taclabel' },
  { id: 'tac01', name: 'Tacrolimus 0.1% ointment', cls: 'calcineurin inhibitor', dx: { ad: 16 }, sites: ['face', 'fold', 'body'], how: 'Twice daily in flares, then 2 to 3 days a week', watch: 'Burns for the first days (58% of adults); flushing with alcohol', box: true, src: 'tx-taclabel' },
  { id: 'rux', name: 'Ruxolitinib 1.5% cream', cls: 'JAK inhibitor', dx: { ad: 2, vitiligo: 12 }, sites: ['face', 'fold', 'body'], how: 'Twice daily, up to 20% of the skin in eczema (10% in vitiligo)', watch: 'Age 12+: 60 g a week at most. Age 2 to 11: 60 g in 2 weeks', box: true, src: 'tx-ruxlabel' },
  { id: 'delgo', name: 'Delgocitinib 2% cream', cls: 'JAK inhibitor', dx: { hand: 12 }, sites: ['body'], how: 'Twice daily on hands and wrists', watch: 'At most 30 g in 2 weeks, 60 g a month', src: 'tx-delgolabel' },
];
export interface NsResult { drug: NsDrug; fit: number; why: string }
/** Ranks by label age, disease and site. fit 2 = labeled, 1 = labeled but second line, 0 = outside the label. */
export function pickNonsteroid(ageY: number, dx: NsDisease, site: NsSite): NsResult[] {
  return NS_DRUGS.filter((d) => d.dx[dx] !== undefined).map((d) => {
    const lo = d.dx[dx] ?? 0; const old = d.max !== undefined && ageY >= d.max; const siteOk = d.sites.includes(site);
    if (ageY < lo) return { drug: d, fit: 0, why: `Label starts at ${lo < 1 ? `${Math.round(lo * 12)} months` : `${lo} years`}.` };
    if (old) return { drug: d, fit: 0, why: 'Use the next strength at this age.' };
    if (!siteOk) return { drug: d, fit: 0, why: site === 'scalp' ? 'A cream or ointment sits on the hair. Choose a foam or solution.' : 'Not made for this site.' };
    return { drug: d, fit: d.box ? 1 : 2, why: d.box ? 'Within the label, boxed warning, after or beside a steroid.' : 'Within the label, no boxed warning.' };
  }).sort((a, b) => b.fit - a.fit);
}

/* ───────────── drug targets ───────────── */
export type Dz = 'ad' | 'pso' | 'hs' | 'csu' | 'pv' | 'bp' | 'aa' | 'vit';
export const DZ_NAME: Record<Dz, string> = { ad: 'Atopic dermatitis', pso: 'Plaque psoriasis', hs: 'Hidradenitis', csu: 'Chronic urticaria', pv: 'Pemphigus vulgaris', bp: 'Bullous pemphigoid', aa: 'Alopecia areata', vit: 'Vitiligo' };
export type NodeId = 'kc' | 'dc' | 'th1' | 'th2' | 'th17' | 'b' | 'mast' | 'nerve' | 'neut';
export interface Arrow { id: string; from: NodeId; to: NodeId; label: string; dz: Dz[]; says: string }
export const ARROWS: Arrow[] = [
  { id: 'tslp', from: 'kc', to: 'dc', label: 'TSLP, IL-33', dz: ['ad'], says: 'A leaky barrier rings the alarm.' },
  { id: 'il413', from: 'th2', to: 'kc', label: 'IL-4, IL-13', dz: ['ad', 'bp'], says: 'Weakens the barrier, thickens the epidermis, invites staph.' },
  { id: 'il31', from: 'th2', to: 'nerve', label: 'IL-31', dz: ['ad'], says: 'The itch signal to the nerve.' },
  { id: 'il23', from: 'dc', to: 'th17', label: 'IL-23', dz: ['pso', 'hs'], says: 'Keeps the Th17 cells alive.' },
  { id: 'il12', from: 'dc', to: 'th1', label: 'IL-12', dz: ['pso'], says: 'Drives Th1 cells; shares the p40 chain with IL-23.' },
  { id: 'il17', from: 'th17', to: 'kc', label: 'IL-17A, F', dz: ['pso', 'hs'], says: 'Makes keratinocytes divide and call neutrophils.' },
  { id: 'tnf', from: 'dc', to: 'kc', label: 'TNF', dz: ['pso', 'hs'], says: 'Amplifies everything else.' },
  { id: 'cxcl8', from: 'kc', to: 'neut', label: 'IL-8', dz: ['pso', 'hs'], says: 'Brings neutrophils: pustules and tunnels.' },
  { id: 'ige', from: 'b', to: 'mast', label: 'IgE, autoantibody', dz: ['csu'], says: 'Arms the mast cell through its IgE receptor and BTK.' },
  { id: 'hist', from: 'mast', to: 'nerve', label: 'histamine', dz: ['csu'], says: 'Wheal, flare and itch within minutes.' },
  { id: 'dsg', from: 'b', to: 'kc', label: 'anti-desmoglein', dz: ['pv'], says: 'Cuts the glue between keratinocytes: a flaccid blister.' },
  { id: 'bp180', from: 'b', to: 'kc', label: 'anti-BP180', dz: ['bp'], says: 'Attacks the basement membrane: a tense blister.' },
  { id: 'ifn', from: 'th1', to: 'kc', label: 'interferon-gamma', dz: ['aa', 'vit'], says: 'CD8 cells attack the hair bulb or the melanocyte.' },
  { id: 'il15', from: 'kc', to: 'th1', label: 'IL-15, CXCL10', dz: ['aa', 'vit'], says: 'The target cell calls more T cells in.' },
];
export interface TargetDrug { id: string; name: string; cls: string; blocks: Partial<Record<Dz, string[]>>; ages: Partial<Record<Dz, string>>; news?: string; watch: string; box?: boolean; src: string[] }
const D = (id: string, name: string, cls: string, blocks: TargetDrug['blocks'], ages: TargetDrug['ages'], watch: string, src: string[], extra: Partial<TargetDrug> = {}): TargetDrug => ({ id, name, cls, blocks, ages, watch, src, ...extra });
export const TARGET_DRUGS: TargetDrug[] = [
  D('dupilumab', 'Dupilumab', 'IL-4 receptor alpha antibody', { ad: ['il413'], bp: ['il413'], csu: ['ige'] }, { ad: '6 months and up', csu: '2 years and up', bp: 'adults' }, 'Conjunctivitis, new psoriasis-like patches, joint pain. No routine blood tests.', ['tx-dupilabel', 'tx-ped26'], { news: 'Pemphigoid 2025; urticaria from age 2 in April 2026' }),
  D('lebrikizumab', 'Lebrikizumab or tralokinumab', 'IL-13 antibody', { ad: ['il413'] }, { ad: '12 years and up' }, 'Conjunctivitis.', ['tx-aadped26']),
  D('nemolizumab', 'Nemolizumab', 'IL-31 receptor antibody', { ad: ['il31'] }, { ad: '12 years and up, with topicals' }, 'Itch falls first; the rash lags behind.', ['tx-aadped26']),
  D('upadacitinib', 'Upadacitinib', 'JAK1 inhibitor, tablet', { ad: ['il413', 'il31', 'tslp'], vit: ['ifn', 'il15'] }, { ad: '12 years and up', vit: '12 years and up' }, 'Shingles, acne, lipids, blood counts.', ['tx-upavit26', 'tx-aadped26'], { box: true, news: 'First tablet for vitiligo, November 2026' }),
  D('abrocitinib', 'Abrocitinib', 'JAK1 inhibitor, tablet', { ad: ['il413', 'il31', 'tslp'] }, { ad: '12 years and up' }, 'Nausea, shingles, low platelets, lipids.', ['tx-aadped26'], { box: true }),
  D('baricitinib', 'Baricitinib', 'JAK1/2 inhibitor, tablet', { aa: ['ifn', 'il15'] }, { aa: '12 years and up' }, 'Infection, lipids, acne.', ['tx-bariaa26'], { box: true, news: 'Age 12 and up since September 2026' }),
  D('ritlecitinib', 'Ritlecitinib', 'JAK3/TEC inhibitor, capsule', { aa: ['ifn', 'il15'] }, { aa: '12 years and up' }, 'Lymphocytes and platelets at start and week 4.', ['tx-ritlelabel'], { box: true }),
  D('ustekinumab', 'Ustekinumab', 'IL-12/23 p40 antibody', { pso: ['il12', 'il23'] }, { pso: '6 years and up' }, 'Infection; test for TB.', ['tx-kdhe26']),
  D('guselkumab', 'Guselkumab', 'IL-23 p19 antibody', { pso: ['il23'] }, { pso: '6 years and up, 40 kg' }, 'Infection; test for TB.', ['tx-kdhe26', 'tx-dt25'], { news: 'Children since September 2025' }),
  D('risankizumab', 'Risankizumab', 'IL-23 p19 antibody', { pso: ['il23'] }, { pso: '6 years and up' }, 'Infection; test for TB.', ['tx-kdhe26', 'tx-risa26'], { news: 'Children since June 2026' }),
  D('icotrokinra', 'Icotrokinra', 'IL-23 receptor blocker, tablet', { pso: ['il23'] }, { pso: '12 years and up, 40 kg' }, 'New drug: rates of harm close to placebo to week 16.', ['tx-ico26'], { news: 'First tablet of its kind, March 2026' }),
  D('secukinumab', 'Secukinumab', 'IL-17A antibody', { pso: ['il17'], hs: ['il17'] }, { pso: '6 years and up', hs: '12 years and up, 30 kg' }, 'Candida; can set off or worsen Crohn disease or colitis.', ['tx-kdhe26', 'tx-ped26', 'tx-bimelabel'], { news: 'Hidradenitis from age 12, March 2026' }),
  D('bimekizumab', 'Bimekizumab', 'IL-17A and F antibody', { pso: ['il17'], hs: ['il17'] }, { pso: 'adults', hs: 'adults' }, 'Oral candida in 9%, liver enzymes, mood, bowel disease.', ['tx-bimelabel', 'tx-kdhe26']),
  D('adalimumab', 'Adalimumab', 'TNF antibody', { pso: ['tnf'], hs: ['tnf'] }, { pso: 'adults', hs: '12 years and up' }, 'TB, hepatitis B, lymphoma warning. Avoid in heart failure and demyelination.', ['tx-humira', 'tx-kdhe26'], { box: true }),
  D('etanercept', 'Etanercept', 'TNF receptor', { pso: ['tnf'] }, { pso: '4 years and up' }, 'TB, hepatitis B. The youngest label in psoriasis.', ['tx-kdhe26'], { box: true }),
  D('deucravacitinib', 'Deucravacitinib', 'TYK2 inhibitor, tablet', { pso: ['il23', 'il12'] }, { pso: 'adults' }, 'TB test, triglycerides, CPK, herpes. No boxed warning.', ['tx-deucralabel']),
  D('apremilast', 'Apremilast', 'PDE4 inhibitor, tablet', { pso: ['tnf', 'il23'] }, { pso: '6 years and up, 20 kg' }, 'Diarrhea, weight loss, low mood. No blood tests.', ['tx-kdhe26', 'tx-aadnpf20']),
  D('omalizumab', 'Omalizumab', 'IgE antibody', { csu: ['ige'] }, { csu: '12 years and up' }, 'Anaphylaxis, even after a year: first doses in a clinic.', ['tx-omalabel'], { box: true }),
  D('remibrutinib', 'Remibrutinib', 'BTK inhibitor, tablet', { csu: ['ige'] }, { csu: 'adults' }, 'Watch for bruising and bleeding.', ['tx-dt25', 'tx-remi26'], { news: 'Urticaria 2025; dermographism October 2026' }),
  D('cetirizine', 'Second-generation antihistamine', 'H1 blocker', { csu: ['hist'] }, { csu: '6 months and up (cetirizine)' }, 'Mild sleepiness. Helps hives, not the itch of eczema.', ['tx-bchah']),
  D('rituximab', 'Rituximab', 'CD20 antibody', { pv: ['dsg'] }, { pv: 'adults' }, 'Hepatitis B, infusion reactions, no antibody to vaccines for 6 months.', ['tx-ritux26', 'tx-cdcvac'], { box: true }),
];
export const drugsFor = (d: Dz) => TARGET_DRUGS.filter((x) => x.blocks[d] !== undefined);

/* ───────────── monitoring ───────────── */
export interface Visit { wk: number; tests: string[] }
export interface MonitorPlan { name: string; before: string[]; visits: Visit[]; stop: string[]; live: string; preg: string; note: string; src: string[] }
export type MonDrug = 'mtx' | 'csa' | 'aza' | 'mmf' | 'dap' | 'hcq' | 'aci' | 'jak' | 'tnf' | 'dupi' | 'ritux';
const every = (from: number, to: number, step: number, tests: string[]): Visit[] => { const o: Visit[] = []; for (let w = from; w <= to; w += step) o.push({ wk: w, tests }); return o; };
export const MONITOR: Record<MonDrug, MonitorPlan> = {
  mtx: { name: 'Methotrexate', before: ['CBC, creatinine, liver panel', 'Hepatitis B and C, TB by risk', 'FIB-4 or another fibrosis score', 'Alcohol history'], visits: [{ wk: 1, tests: ['CBC after a test dose'] }, ...every(4, 12, 4, ['CBC', 'liver panel']), ...every(24, 52, 12, ['CBC', 'liver panel'])], stop: ['Mouth sores, fever, cough or breathlessness', 'Falling white cells or platelets', 'Liver enzymes that stay high: gastroenterology', 'Cumulative 3.5 to 4 g: fibrosis check'], live: 'No live vaccine during and for 3 months after', preg: 'Never in pregnancy. Stop 3 months before conception, women and men.', note: 'WEEKLY, never daily. Name the day on the prescription. Folic acid with it.', src: ['tx-aadnpf20', 'tx-cdcvac'] },
  csa: { name: 'Cyclosporine', before: ['Blood pressure twice', 'Creatinine twice, urinalysis', 'CBC, K, Mg, uric acid, lipids, liver panel', 'Hepatitis and TB screen', 'Past PUVA?'], visits: [...every(2, 12, 2, ['BP', 'creatinine']), ...every(16, 52, 4, ['BP', 'creatinine', 'K, Mg, lipids'])], stop: ['Creatinine over 25% above baseline: cut the dose', 'BP high twice: cut the dose or add a calcium channel blocker', 'Either one persists: stop'], live: 'No live vaccine during and for 3 months after', preg: 'Can be continued case by case.', note: 'Works in weeks. A bridge, not a home: months, not years. Never after or with PUVA.', src: ['tx-aadnpf20', 'tx-cdcvac'] },
  aza: { name: 'Azathioprine', before: ['TPMT (and NUDT15 where offered)', 'CBC, creatinine, liver panel', 'Hepatitis B, C, HIV by risk', 'Varicella immunity'], visits: [...every(2, 6, 2, ['CBC', 'liver panel']), ...every(10, 12, 2, ['CBC', 'liver panel']), ...every(24, 52, 12, ['CBC', 'liver panel', 'skin check'])], stop: ['White cells under 3.5 or neutrophils under 1.6 (x10⁹/L)', 'Platelets under 140', 'ALT or AST over 100 U/L'], live: 'No live vaccine during and for 3 months after', preg: 'Weigh case by case with obstetrics.', note: 'No TPMT activity: choose another drug. Low activity: about 1 mg/kg. Normal: about 2 mg/kg. With allopurinol the marrow can fail.', src: ['tx-azasps', 'tx-cdcvac'] },
  mmf: { name: 'Mycophenolate', before: ['CBC', 'Pregnancy test now and 8 to 10 days later', 'Hepatitis and TB by risk'], visits: [...every(1, 4, 1, ['CBC']), ...every(6, 12, 2, ['CBC']), ...every(16, 52, 4, ['CBC'])], stop: ['Neutrophils falling', 'Pregnancy', 'Severe diarrhea'], live: 'No live vaccine during and for 3 months after', preg: 'Birth defects in 23 to 27%, first-trimester loss in 45 to 49%. Contraception until 6 weeks after the last dose.', note: 'US REMS program for anyone who can become pregnant.', src: ['tx-mmflabel', 'tx-cdcvac'] },
  dap: { name: 'Dapsone', before: ['G6PD', 'CBC with reticulocytes', 'Liver panel'], visits: [...every(1, 4, 1, ['CBC']), ...every(8, 28, 4, ['CBC', 'liver panel']), { wk: 52, tests: ['CBC', 'liver panel'] }], stop: ['Fever, rash, big nodes in the first 6 months: hypersensitivity syndrome', 'Blue-gray skin with a saturation gap: methemoglobin', 'Neutrophils falling'], live: 'No bar to live vaccines', preg: 'Weigh case by case.', note: 'Everyone loses some hemoglobin. Pulse oximetry reads falsely low. Under 10 years: 2 mg/kg a day.', src: ['tx-dapsone24'] },
  hcq: { name: 'Hydroxychloroquine', before: ['Real body weight', 'Creatinine', 'Eye exam in the first months'], visits: [{ wk: 12, tests: ['eye baseline done by now'] }, { wk: 52, tests: ['weight and dose again'] }], stop: ['Change on retinal scan', 'QT-prolonging partners', 'Muscle weakness'], live: 'No bar to live vaccines', preg: 'Kept on in lupus.', note: 'At most 5 mg/kg a day of real weight. From year 5, retinal scan and fields every year, sooner with kidney disease or tamoxifen.', src: ['tx-hcq21'] },
  aci: { name: 'Acitretin', before: ['Fasting lipids', 'Liver panel, creatinine, CBC', 'Pregnancy test'], visits: [...every(4, 12, 4, ['lipids', 'liver panel']), ...every(24, 52, 12, ['lipids', 'liver panel'])], stop: ['Pregnancy', 'Triglycerides climbing', 'Toxic hepatitis'], live: 'No bar to live vaccines', preg: 'No pregnancy during and for 3 YEARS after. No alcohol for women who can become pregnant.', note: 'Does not suppress immunity. Avoid in girls and women who may want a child in the coming years.', src: ['tx-aadnpf20'] },
  jak: { name: 'JAK inhibitor tablet', before: ['TB test', 'CBC, liver panel, lipids', 'Hepatitis B and C', 'Shingles vaccine first', 'Smoking, clots, heart disease, cancer'], visits: [{ wk: 4, tests: ['CBC with lymphocytes', 'platelets'] }, { wk: 12, tests: ['CBC', 'liver panel', 'lipids'] }, ...every(24, 52, 12, ['CBC', 'liver panel'])], stop: ['Serious infection, shingles: pause', 'Leg swelling, chest pain, breathlessness', 'Lymphocytes under 500, neutrophils under 1000, hemoglobin under 8'], live: 'No live vaccine during or just before', preg: 'Avoid; use contraception.', note: 'Boxed warning for infection, death, cancer, heart events and clots, still on the 2026 labels.', src: ['tx-ritlelabel', 'tx-upavit26', 'tx-uparinvoq'] },
  tnf: { name: 'TNF, IL-17 or IL-23 antibody', before: ['TB test; treat latent TB first', 'Hepatitis B (and C)', 'Vaccines up to date', 'Bowel disease? (IL-17)', 'Heart failure, demyelination? (TNF)'], visits: [{ wk: 12, tests: ['response', 'infection check'] }, { wk: 52, tests: ['TB risk review'] }], stop: ['Serious infection', 'New diarrhea with blood on an IL-17 blocker', 'New neurologic signs on a TNF blocker'], live: 'No live vaccine during', preg: 'Often continued; certolizumab crosses the placenta least.', note: 'Few blood tests. Bimekizumab also needs liver enzymes at the start and at intervals.', src: ['tx-humira', 'tx-bimelabel', 'tx-kdhe26'] },
  dupi: { name: 'Dupilumab', before: ['Eye history', 'Vaccines up to date', 'Worms, if at risk'], visits: [{ wk: 4, tests: ['eyes'] }, { wk: 16, tests: ['response', 'eyes', 'joints'] }], stop: ['Eye pain or vision change: ophthalmology', 'New psoriasis or joint pain that lasts'], live: 'No live vaccine during: give MMR and varicella first', preg: 'Limited data, no harm signal named on the label.', note: 'No blood tests are asked for on the label. In a toddler, plan the 12-month live vaccines before the first dose.', src: ['tx-dupilabel'] },
  ritux: { name: 'Rituximab', before: ['HBsAg AND anti-HBc in everyone', 'CBC, immunoglobulins', 'Vaccines at least 2 weeks before'], visits: [{ wk: 0, tests: ['1000 mg'] }, { wk: 2, tests: ['1000 mg'] }, { wk: 12, tests: ['CBC', 'steroid taper check'] }, { wk: 52, tests: ['500 mg'] }], stop: ['Severe infusion reaction', 'Hepatitis B flare (up to 24 months later)', 'New confusion or weakness: PML'], live: 'No live vaccine; wait at least 6 months after', preg: 'Avoid; use contraception.', note: 'Pemphigus vulgaris in adults, with a steroid taper; then 500 mg every 6 months. Think of Pneumocystis prophylaxis.', src: ['tx-ritux26', 'tx-cdcvac'] },
};

/* ───────────── prednisone ───────────── */
/** Steps of a course: [days, mg]. */
export type Step = [number, number];
/** Nearest dose that can be given with 5 mg tablets. */
export const tab5 = (mg: number) => Math.max(0, Math.round(mg / 5) * 5);
export const startDose = (kg: number, mgkg: number, cap = 60) => tab5(Math.min(cap, Math.max(0, kg) * mgkg));
/** Guideline decrement per step for a given dose (ESE and Endocrine Society 2024), using the smaller cut. */
export const decrement = (mg: number) => (mg > 20 ? 5 : mg > 10 ? 2.5 : 1);
/** Three-week course for poison ivy: full dose, half, quarter. */
export const threeWeek = (start: number): Step[] => [[7, start], [7, tab5(start / 2)], [7, tab5(start / 4)]].filter((s) => s[1] > 0) as Step[];
/** Six-day pack of methylprednisolone 4 mg tablets, as prednisone. */
export const PACK: Step[] = [24, 20, 16, 12, 8, 4].map((m) => [1, m * 1.25] as Step);
/** Long course: hold, then weekly cuts to 5 mg by the guideline table (weekly pace). */
export function longTaper(start: number, holdDays: number): Step[] {
  const out: Step[] = []; if (start <= 0) return out; out.push([Math.max(1, Math.round(holdDays)), start]); let d = start;
  for (let i = 0; i < 60 && d > 5; i++) { d = Math.max(5, d - decrement(d)); out.push([7, d]); }
  return out;
}
export const totalMg = (s: Step[]) => s.reduce((a, [d, m]) => a + d * m, 0);
export const totalDays = (s: Step[]) => s.reduce((a, [d]) => a + d, 0);
/** Longest run of days at a dose the CDC counts as immunosuppressive. */
export const highDays = (s: Step[], kg: number) => s.reduce((a, [d, m]) => a + (m >= 20 || (kg > 0 && m / kg >= 2) ? d : 0), 0);

/* ───────────── light ───────────── */
/** CIE erythema action spectrum (ISO/CIE 17166). */
export const erythema = (nm: number) => (nm < 250 || nm > 400 ? 0 : nm <= 298 ? 1 : nm <= 328 ? 10 ** (0.094 * (298 - nm)) : 10 ** (0.015 * (140 - nm)));
export const band = (nm: number): 'UVC' | 'UVB' | 'UVA2' | 'UVA1' | 'visible' => (nm < 280 ? 'UVC' : nm < 320 ? 'UVB' : nm < 340 ? 'UVA2' : nm < 400 ? 'UVA1' : 'visible');
const REACH: [number, number][] = [[280, 58], [300, 82], [311, 92], [340, 116], [365, 142], [400, 168], [450, 184], [500, 198], [600, 218], [700, 232]];
/** Depth in the drawing (y) where the ray is nearly spent. A teaching model without a scale. */
export function reachY(nm: number) {
  const x = clamp(nm, 280, 700); for (let i = 1; i < REACH.length; i++) if (x <= REACH[i][0]) { const [a, p] = REACH[i - 1], [b, q] = REACH[i]; return p + ((q - p) * (x - a)) / (b - a); } return 232;
}
/** Share of UV that passes the epidermis on tone 0..5, against the lightest: five-fold difference end to end. */
export const melaninPass = (tone: number) => Math.pow(0.2, clamp(tone, 0, 5) / 5);
export type Shield = 'none' | 'cloud' | 'glass' | 'sunscreen' | 'tinted';
/** Share that gets through the shield at this wavelength (drawing model; glass and SPF 30 follow the cited rules). */
export function shieldPass(s: Shield, nm: number) {
  const b = band(nm); if (s === 'cloud') return 0.8; if (s === 'glass') return b === 'UVC' || b === 'UVB' ? 0 : b === 'UVA2' ? 0.4 : 0.85;
  if (s === 'sunscreen' || s === 'tinted') return b === 'UVB' || b === 'UVC' ? 1 / 30 : b === 'visible' ? (s === 'tinted' ? 0.25 : 0.95) : 0.1; return 1;
}
export const spfBlocked = (spf: number) => (spf >= 1 ? (1 - 1 / spf) * 100 : 0);
/** SPF reached when less than 2 mg/cm² is applied: straight line from 1 (none) to the label. */
export const spfAt = (label: number, mgcm2: number) => 1 + (Math.max(1, label) - 1) * clamp(mgcm2, 0, 2) / 2;
/** Minutes to one standard erythema dose (100 J/m²) at a UV index. */
export const minToSed = (uvi: number) => (uvi > 0 ? 100 / (uvi * 0.025 * 60) : 0);
/** Grams of sunscreen for a share of the body at a given film. */
export const sunscreenG = (m2: number, share: number, mgcm2: number) => (m2 * 10000 * share * mgcm2) / 1000;

export interface Nb { start: number; step: number; max: number }
export const NBUVB: Record<string, Nb> = { I: { start: 130, step: 15, max: 2000 }, II: { start: 220, step: 25, max: 2000 }, III: { start: 260, step: 40, max: 3000 }, IV: { start: 330, step: 45, max: 3000 }, V: { start: 350, step: 60, max: 5000 }, VI: { start: 400, step: 65, max: 5000 } };
export const nbFromMed = (med: number): Nb => ({ start: med * 0.5, step: med * 0.1, max: 5000 });
/** Dose after a gap (AAD table). */
export function nbMissed(last: number, start: number, days: number): { dose: number; rule: string } {
  if (days <= 3) return { dose: last, rule: 'On schedule: go on as planned.' };
  if (days <= 7) return { dose: last, rule: '4 to 7 days: same dose, no step up.' };
  if (days <= 14) return { dose: Math.max(start, last * 0.75), rule: '1 to 2 weeks: cut the dose by 25%.' };
  if (days <= 21) return { dose: Math.max(start, last * 0.5), rule: '2 to 3 weeks: cut the dose by 50%, or start over.' };
  return { dose: start, rule: 'Over 3 weeks: start over.' };
}
export type Eryth = 'e0' | 'e1' | 'e2' | 'e3';
export interface NbState { doses: number[]; step: number; stopped: boolean; msg: string }
export function nbNext(s: NbState, plan: Nb, e: Eryth, gap: number): NbState {
  const last = s.doses[s.doses.length - 1] ?? plan.start; const prev = s.doses[s.doses.length - 2] ?? plan.start; const cap = (v: number) => clamp(v, 0, plan.max); const push = (d: number, step: number, msg: string): NbState => ({ doses: [...s.doses, round(cap(d))], step, stopped: false, msg });
  if (e === 'e3') return { ...s, stopped: true, msg: 'Painful or blistering: stop. Topical steroid, emollient, pain relief, review before any more light.' };
  if (e === 'e2') return push(prev, s.step / 2, 'Clear, lasting color change: skip one visit, then give the dose before last and halve the steps.');
  if (gap > 3) { const m = nbMissed(last, plan.start, gap); return push(m.dose, s.step, m.rule); }
  if (e === 'e1') return push(last, s.step, 'Just visible at 24 hours: repeat the same dose, then go on.');
  return push(last + s.step, s.step, last + s.step >= plan.max ? 'At the ceiling for this skin type: hold here.' : 'No erythema: one step up.');
}

/* ───────────── surgery ───────────── */
export interface Lido { mg: number; mgkg: number; capped: boolean; note: string }
/** Label ceilings; under 12 the label range for plain lidocaine ends at 4.4 mg/kg; under 3 halved (AAFP). */
export function lidoMax(kg: number, epi: boolean, ageY: number): Lido {
  const cap = epi ? 500 : 300; let k = epi ? 7 : 4.5; let note = 'Adult label ceiling.';
  if (ageY < 12) { k = epi ? 7 : 4.4; note = epi ? 'Label ceiling by weight; the label gives no separate child figure with epinephrine.' : 'Label example for children over 3 years: 3.3 to 4.4 mg/kg.'; }
  if (ageY < 3) { k /= 2; note = 'Under 3 years: half, because infants and toddlers reach toxic levels sooner.'; }
  const raw = Math.max(0, kg) * k; return { mg: Math.min(cap, raw), mgkg: k, capped: raw > cap, note };
}
/** 1% = 10 mg per mL. */
export const mgPerMl = (pct: number) => pct * 10;
export const mlOf = (mg: number, pct: number) => (pct > 0 ? mg / mgPerMl(pct) : 0);
export interface Emla { g: number; cm2: number; h: number }
export function emlaMax(months: number, kg: number): Emla {
  if (months <= 3 || kg < 5) return { g: 1, cm2: 10, h: 1 }; if (months <= 12 || kg <= 10) return { g: 2, cm2: 20, h: 4 };
  if (months < 84 || kg <= 20) return { g: 10, cm2: 100, h: 4 }; return { g: 20, cm2: 200, h: 4 };
}
export interface Ellipse { width: number; length: number; tip: number; dogEar: boolean }
/** Fusiform excision: width = lesion + 2 margins; tip angle for straight sides. */
export function ellipse(lesion: number, margin: number, ratio: number): Ellipse {
  const width = Math.max(0, lesion) + 2 * Math.max(0, margin); const r = Math.max(1, ratio); const tip = (2 * Math.atan(1 / r) * 180) / Math.PI;
  return { width, length: width * r, tip, dogEar: r < 3 };
}
/** Smallest angle between the cut and the tension lines, 0 to 90. */
export const offLines = (cut: number, lines: number) => { const d = Math.abs((((cut - lines) % 180) + 180) % 180); return Math.min(d, 180 - d); };
export type StitchSite = 'face' | 'scalp' | 'arm' | 'trunk' | 'leg' | 'hand' | 'palm';
export const STITCH: Record<StitchSite, { name: string; size: string; days: [number, number]; tip: string }> = {
  face: { name: 'Face', size: '5-0 or 6-0', days: [3, 5], tip: 'Out early or the stitch marks stay. Tape for a week after.' },
  scalp: { name: 'Scalp', size: '3-0 or 4-0, or staples', days: [7, 10], tip: 'Bleeds well, heals well. Hair can be twisted and glued over a short cut.' },
  arm: { name: 'Arm', size: '4-0', days: [7, 10], tip: 'Longer over a joint.' },
  trunk: { name: 'Chest or back', size: '3-0 or 4-0', days: [10, 14], tip: 'High pull and keloid country: deep absorbable stitches carry the load.' },
  leg: { name: 'Leg', size: '4-0', days: [10, 14], tip: 'Below the knee infection is common (about 7%). Elevate.' },
  hand: { name: 'Hand or foot, back', size: '4-0 or 5-0', days: [10, 14], tip: 'Check tendon and sensation first. Nothing deep.' },
  palm: { name: 'Palm or sole', size: '3-0 or 4-0', days: [14, 21], tip: 'Thick skin holds the stitch and heals slowly.' },
};

export const TESTS: SelfTest[] = [
  ['FTU adult both legs and feet', ftuFor('adult', ['thighF', 'thighB', 'knee', 'popliteal', 'shin', 'calf', 'ankle', 'foot', 'sole']), 16, 0.001],
  ['FTU both adult hands', ftuFor('adult', ['palm', 'handB']), 2, 0.001],
  ['FTU whole 4-year-old', ftuFor('y3', Object.keys(SHARE)), 1.5 + 4 + 6 + 3 + 3.5, 0.001],
  ['grams 2 FTU twice daily 14 days', 2 * 0.5 * 2 * 14, 28, 0.001],
  ['tube for 28 g', tube(28).size, 30, 0],
  ['bleach half cup 6% in 40 gallons', bleachPct(118.3, 6, 151.4), 0.00469, 0.0001],
  ['bleach mL for 0.005% in 150 L at 6%', bleachMl(0.005, 6, 150), 125, 0.001],
  ['skin per kg infant over adult', skinPerKg(58, 5) / skinPerKg(170, 70), 2.187, 0.01],
  ['SPF 30 blocks', spfBlocked(30), 96.667, 0.001],
  ['SPF 70 at 0.5 mg (trial: 19)', spfAt(70, 0.5), 18.25, 0.001],
  ['minutes to 1 SED at UVI 10', minToSed(10), 6.667, 0.001],
  ['erythema 311 nm', erythema(311), 0.05998, 0.0002],
  ['lidocaine plain 70 kg capped', lidoMax(70, false, 40).mg, 300, 0.001],
  ['lidocaine plain 20 kg child', lidoMax(20, false, 6).mg, 88, 0.001],
  ['mL of 1% for 88 mg', mlOf(88, 1), 8.8, 0.001],
  ['ellipse 6 mm + 2 mm margins', ellipse(6, 2, 3).length, 30, 0.001],
  ['ellipse tip angle 3:1', ellipse(6, 2, 3).tip, 36.87, 0.01],
  ['NB-UVB type IV after 10 clean steps', Array.from({ length: 10 }).reduce<NbState>((s) => nbNext(s, NBUVB.IV, 'e0', 2), { doses: [330], step: 45, stopped: false, msg: '' }).doses[10], 780, 0.001],
  ['NB-UVB 10 days missed at 800', nbMissed(800, 330, 10).dose, 600, 0.001],
  ['methylprednisolone pack as prednisone', totalMg(PACK), 105, 0.001],
  ['three-week course from 60 mg', totalMg(threeWeek(60)), 7 * 60 + 7 * 30 + 7 * 15, 0.001],
  ['cut off the lines', offLines(170, 10), 20, 0.001],
];
