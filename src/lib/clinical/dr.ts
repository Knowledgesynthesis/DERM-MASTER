import type { SelfTest } from './types';

/* Values are checked in derm-work/verified-dr.md. Pure functions only. */
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
const r1 = (v: number) => Math.round(v * 10) / 10;

/* ───────────── drug timeline ───────────── */
export type ReactionId = 'urticaria' | 'fixed' | 'agep' | 'exanthem' | 'sslr' | 'sjs' | 'dress';
export interface Reaction { id: ReactionId; name: string; short: string; usual: [number, number]; wide: [number, number]; hue: number; note: string }
/** usual and wide: days from first dose to onset. */
export const REACTIONS: Reaction[] = [
  { id: 'urticaria', name: 'Immediate hives', short: 'Hives', usual: [0, 0], wide: [0, 1], hue: 200, note: 'within 1 hour, sometimes up to 6 hours of a dose' },
  { id: 'fixed', name: 'Fixed drug eruption', short: 'Fixed', usual: [0, 2], wide: [0, 14], hue: 275, note: 'most within 48 hours, up to 2 weeks the first time' },
  { id: 'agep', name: 'AGEP', short: 'AGEP', usual: [1, 3], wide: [0, 14], hue: 50, note: '1 to 3 days for penicillins, 10 to 14 days for some other drugs' },
  { id: 'exanthem', name: 'Morbilliform exanthem', short: 'Exanthem', usual: [7, 14], wide: [2, 21], hue: 10, note: 'most often day 7 to 14, range day 2 to 21, earlier after previous exposure' },
  { id: 'sslr', name: 'Serum sickness-like reaction', short: 'SSLR', usual: [7, 10], wide: [5, 14], hue: 325, note: 'usually day 7 to 10' },
  { id: 'sjs', name: 'SJS/TEN', short: 'SJS/TEN', usual: [4, 28], wide: [4, 90], hue: 0, note: 'day 4 to 28; rare after 3 months of steady use' },
  { id: 'dress', name: 'DRESS', short: 'DRESS', usual: [14, 56], wide: [7, 84], hue: 30, note: '2 to 8 weeks; up to 12 weeks for anticonvulsants and allopurinol' },
];
export const reaction = (id: ReactionId) => REACTIONS.find((r) => r.id === id) ?? REACTIONS[0];

export interface DrugInfo { name: string; rep: Partial<Record<ReactionId, 1 | 2>> }
/** 2 = strong link in a case-control study, registry or label; 1 = reported or weaker. */
export const DRUGS: Record<string, DrugInfo> = {
  allopurinol: { name: 'Allopurinol', rep: { sjs: 2, dress: 2, exanthem: 1 } },
  lamotrigine: { name: 'Lamotrigine', rep: { sjs: 2, dress: 2, exanthem: 1 } },
  carbamazepine: { name: 'Carbamazepine', rep: { sjs: 2, dress: 2, exanthem: 1 } },
  phenytoin: { name: 'Phenytoin', rep: { sjs: 2, dress: 2, exanthem: 1 } },
  tmpsmx: { name: 'TMP-SMX', rep: { sjs: 2, dress: 2, agep: 2, fixed: 2, exanthem: 2, urticaria: 1 } },
  amoxicillin: { name: 'Amoxicillin', rep: { agep: 2, exanthem: 2, sslr: 2, urticaria: 2, dress: 1, fixed: 1 } },
  ceftriaxone: { name: 'Ceftriaxone', rep: { exanthem: 1, urticaria: 2, agep: 1, dress: 1 } },
  cefaclor: { name: 'Cefaclor', rep: { sslr: 2, urticaria: 1, exanthem: 1 } },
  vancomycin: { name: 'Vancomycin', rep: { dress: 1, exanthem: 1, agep: 1 } },
  hydroxychloroquine: { name: 'Hydroxychloroquine', rep: { agep: 2 } },
  diltiazem: { name: 'Diltiazem', rep: { agep: 2 } },
  naproxen: { name: 'Naproxen', rep: { fixed: 2, urticaria: 1, sjs: 1 } },
  ibuprofen: { name: 'Ibuprofen', rep: { fixed: 2, urticaria: 1 } },
  pantoprazole: { name: 'Pantoprazole', rep: { sjs: 1 } },
  acetaminophen: { name: 'Acetaminophen', rep: { fixed: 1 } },
  ondansetron: { name: 'Ondansetron', rep: {} },
  metformin: { name: 'Metformin', rep: {} },
  lisinopril: { name: 'Lisinopril', rep: {} },
  amlodipine: { name: 'Amlodipine', rep: {} },
  levetiracetam: { name: 'Levetiracetam', rep: {} },
  colchicine: { name: 'Colchicine', rep: {} },
  albuterol: { name: 'Albuterol', rep: {} },
  cetirizine: { name: 'Cetirizine', rep: {} },
};
export interface Exposure { drug: string; start: number; stop: number }
export type Fit = 'usual' | 'wide' | 'late' | 'early' | 'after';
/** How the time from first dose to onset fits a reaction. */
export function fitOf(r: ReactionId, latency: number): Fit {
  const q = reaction(r);
  if (latency < 0) return 'after';
  if (latency >= q.usual[0] && latency <= q.usual[1]) return 'usual';
  if (latency < q.wide[0]) return 'early';
  if (latency > q.wide[1]) return 'late';
  return 'wide';
}
export interface Ranked { drug: string; name: string; latency: number; fit: Fit; rep: number; gone: boolean; score: number; why: string }
/** Teaching rank: timing first (0 to 3), then the drug's record (0 to 2). It is not ALDEN. */
export function rankDrugs(r: ReactionId, list: Exposure[], onset: number): Ranked[] {
  return list.map((e) => {
    const latency = onset - e.start; const fit = fitOf(r, latency); const d = DRUGS[e.drug]; const rep = d?.rep[r] ?? 0;
    const gone = latency >= 0 && onset - e.stop > 7;
    const t = fit === 'usual' ? 3 : fit === 'wide' ? 1.5 : 0;
    const score = fit === 'after' || t === 0 ? 0 : Math.max(0, t + rep * 1.5 - (gone ? 2 : 0));
    const why = fit === 'after' ? 'started after the rash: excluded'
      : fit === 'late' ? `taken for ${latency} days before the rash: longer than this reaction allows`
        : fit === 'early' ? `only ${latency} day${latency === 1 ? '' : 's'} before the rash: too soon`
          : `${latency} day${latency === 1 ? '' : 's'} before the rash: ${fit === 'usual' ? 'inside the usual window' : 'possible, outside the usual window'}${rep === 2 ? '; strong record for this reaction' : rep === 1 ? '; some record for this reaction' : '; no real record for this reaction'}${gone ? '; stopped more than a week before' : ''}`;
    return { drug: e.drug, name: d?.name ?? e.drug, latency, fit, rep, gone, score: r1(score), why };
  }).sort((a, b) => b.score - a.score || b.rep - a.rep || a.latency - b.latency);
}

/* ───────────── alarm check ───────────── */
export interface AlarmIn { face: boolean; mucosa: number; pain: boolean; dusky: boolean; blister: boolean; pustules: boolean; fever: boolean; nodes: boolean; eos: number; alt: number }
export interface AlarmOut { path: 'sjs' | 'agep' | 'dress' | 'watch' | 'simple'; tone: 'ok' | 'warn' | 'stop'; title: string; fired: string[]; now: string[] }
export function alarmCall(a: AlarmIn): AlarmOut {
  const fired: string[] = [];
  if (a.blister) fired.push('blisters or skin that slides off');
  if (a.dusky) fired.push('dusky or flat targetoid spots');
  if (a.pain) fired.push('skin pain');
  if (a.mucosa > 0) fired.push(`erosions at ${a.mucosa} mucosal site${a.mucosa > 1 ? 's' : ''}`);
  if (a.pustules) fired.push('sheets of tiny pustules');
  if (a.face) fired.push('swollen face');
  if (a.nodes) fired.push('nodes at two or more sites');
  if (a.eos >= 700) fired.push(`eosinophils ${a.eos}/µL`);
  if (a.alt >= 2) fired.push(`ALT ${a.alt} times the upper limit`);
  if (a.fever) fired.push('fever 38.5 °C or more');
  const epi = a.blister || (a.dusky && (a.pain || a.mucosa > 0)) || a.mucosa >= 2 || (a.pain && a.mucosa > 0);
  const organ = (a.face ? 1 : 0) + (a.nodes ? 1 : 0) + (a.eos >= 700 ? 1 : 0) + (a.alt >= 2 ? 1 : 0) + (a.fever ? 1 : 0);
  if (epi) return { path: 'sjs', tone: 'stop', title: 'Treat as SJS/TEN until proved otherwise', fired, now: ['Stop every drug started in the past 8 weeks that is not keeping the patient alive.', 'Admit now; call dermatology and ophthalmology today. Over 10% detached: burn center or an experienced ICU.', 'Count detached plus detachable skin only. Biopsy skin beside a blister.', 'Blood count, electrolytes, urea nitrogen, glucose, bicarbonate, liver panel; score SCORTEN.'] };
  if (a.pustules) return { path: 'agep', tone: 'warn', title: 'Think AGEP: pustules on edematous skin', fired, now: ['Stop the drug (often an antibiotic started 1 to 3 days ago).', 'Neutrophils, kidney and liver tests; swab one pustule, expect no growth.', 'Look at the folds and face, and ask about psoriasis and a stopped steroid (pustular psoriasis).', 'Potent topical steroid; the pustules clear within 15 days.'] };
  if (organ >= 2 || a.alt >= 5 || a.eos >= 1500) return { path: 'dress', tone: 'stop', title: 'Work up as DRESS today', fired, now: ['Stop the likely drug, the one started 2 to 8 weeks ago, and do not swap within its family.', 'Blood count with smear, liver and kidney tests, urinalysis, ECG and troponin if any cardiac sign; EBV, CMV and HHV-6 PCR.', 'Score RegiSCAR. Admit unless mild, with a plan for repeat blood tests.', 'No quick steroid burst: treatment is tapered over weeks to months.'] };
  if (fired.length > 0) return { path: 'watch', tone: 'warn', title: 'One alarm sign: test today and look again within 24 hours', fired, now: ['Blood count with differential, liver and kidney tests.', 'Stop the drug if a good alternative exists.', 'Examine eyes, mouth and genital skin, press a dusky spot, and book a second look tomorrow.', 'Tell the patient which signs mean come back at once: painful skin, blisters, mouth or eye sores, swollen face.'] };
  return { path: 'simple', tone: 'ok', title: 'Simple exanthem', fired, now: ['Stop the drug if it is easy to replace; if it is essential, it can be continued with daily checks.', 'Triamcinolone 0.1% ointment or cream to the body twice a day and an oral antihistamine for itch.', 'Expect clearing in about 2 weeks, with peeling, and dark marks that last longer on dark skin.', 'Write the entry in full: drug, day of onset, picture, no alarm signs.'] };
}

/* ───────────── delabeling ───────────── */
export interface PenIn { recent: boolean; severe: boolean; treated: boolean }
export const penFast = (p: PenIn) => (p.recent ? 2 : 0) + (p.severe ? 2 : 0) + (p.treated ? 1 : 0);
export function penRisk(score: number): { pct: number; band: string; tone: 'ok' | 'warn' | 'stop' } {
  if (score <= 0) return { pct: 0.6, band: 'very low', tone: 'ok' };
  if (score <= 2) return { pct: 5, band: 'low', tone: 'ok' };
  if (score === 3) return { pct: 20, band: 'moderate', tone: 'warn' };
  return { pct: 50, band: 'high', tone: 'stop' };
}
/** Vanderbilt children's pathway: 250 mg above 10 kg, otherwise 25 mg/kg. */
export const childChallengeMg = (kg: number) => (kg > 10 ? 250 : Math.min(250, Math.round(25 * clamp(kg, 2, 10))));

/* ───────────── SJS/TEN: detached area ───────────── */
export type AgeBand = 'infant' | 'child' | 'adult';
/** Lund and Browder area of the head, both thighs and both lower legs by age (under 1, about 5, adult). */
const LB: Record<AgeBand, { head: number; thigh: number; leg: number }> = { infant: { head: 19, thigh: 11, leg: 10 }, child: { head: 13, thigh: 16, leg: 11 }, adult: { head: 7, thigh: 19, leg: 14 } };
/** Share of body surface for each region of the body chart; the split inside a Lund and Browder area is by eye. Sums to 100. */
export function regionShare(age: AgeBand): Record<string, number> {
  const { head: h, thigh: t, leg: l } = LB[age];
  return {
    scalp: h * 0.12, forehead: h * 0.1, cheeks: h * 0.13, midface: h * 0.05, chin: h * 0.1, scalpB: h * 0.5,
    neck: 1, nape: 1, chest: 6, abdomen: 6, axilla: 1, groin: 1, upperBack: 7, lowerBack: 6, buttocks: 5,
    armF: 3.5, antecubital: 0.5, armB: 3.5, elbow: 0.5, forearmF: 2.6, wrist: 0.4, forearmB: 3, palm: 2.5, handB: 2.5,
    thighF: t * 0.45, knee: t * 0.05, thighB: t * 0.45, popliteal: t * 0.05, shin: l * 0.46, ankle: l * 0.04, calf: l * 0.5, foot: 3.5, sole: 3.5,
  };
}
export type Paint = 'red' | 'loose' | 'off';
export interface Painted { k: Paint; f: number }
export function tally(p: Record<string, Painted>, age: AgeBand) {
  const s = regionShare(age); const out = { red: 0, loose: 0, off: 0, counted: 0, all: 0 };
  for (const [id, v] of Object.entries(p)) { const a = (s[id] ?? 0) * clamp(v.f, 0, 1); out[v.k] += a; }
  out.counted = r1(out.loose + out.off); out.all = r1(out.red + out.loose + out.off); out.red = r1(out.red); out.loose = r1(out.loose); out.off = r1(out.off);
  return out;
}
export type SjsClass = 'none' | 'SJS' | 'overlap' | 'TEN';
/** Below 10% SJS, 10 to 30% overlap, above 30% TEN. */
export const sjsClass = (pct: number): SjsClass => (pct <= 0 ? 'none' : pct < 10 ? 'SJS' : pct <= 30 ? 'overlap' : 'TEN');
/** First-day crystalloid, mL: a starting point of 2 mL/kg for each percent detached, then titrated. */
export const tenFluid = (kg: number, pct: number) => Math.round((2 * clamp(kg, 0, 250) * clamp(pct, 0, 100)) / 10) * 10;
/** Patient's own palm with fingers is about 1%. */
export const palmsToBsa = (palms: number) => clamp(palms, 0, 100);

/* ───────────── SCORTEN ───────────── */
export interface ScortenIn { age: number; cancer: boolean; hr: number; bsa: number; bun: number; glucose: number; bicarb: number }
export interface ScortenItem { label: string; cut: string; on: boolean }
/** Urea 10 mmol/L = urea nitrogen 28 mg/dL; glucose 14 mmol/L = 252 mg/dL. */
export function scortenItems(i: ScortenIn): ScortenItem[] {
  return [
    { label: 'Age', cut: 'over 40 years', on: i.age > 40 }, { label: 'Cancer', cut: 'present', on: i.cancer }, { label: 'Heart rate', cut: 'over 120/min', on: i.hr > 120 },
    { label: 'Detached skin', cut: 'over 10% at admission', on: i.bsa > 10 }, { label: 'Urea nitrogen', cut: 'over 28 mg/dL (urea 10 mmol/L)', on: i.bun > 28 },
    { label: 'Glucose', cut: 'over 252 mg/dL (14 mmol/L)', on: i.glucose > 252 }, { label: 'Bicarbonate', cut: 'under 20 mmol/L', on: i.bicarb < 20 },
  ];
}
export const scorten = (i: ScortenIn) => scortenItems(i).filter((x) => x.on).length;
/** Predicted hospital mortality in percent: logit = -4.448 + 1.237 x score. */
export const scortenMortality = (score: number) => { const e = Math.exp(-4.448 + 1.237 * clamp(score, 0, 7)); return r1((100 * e) / (1 + e)); };

/* ───────────── first day of TEN: teaching model ───────────── */
export type DayAct = 'stop' | 'count' | 'move' | 'eyes' | 'fluids' | 'warm' | 'pain' | 'wrap' | 'genital' | 'abx' | 'debride' | 'nsaid';
export const DAY_ACTS: { id: DayAct; label: string; hours: number; good: boolean; by: number; why: string }[] = [
  { id: 'stop', label: 'Stop the suspect drug and every non-essential one', hours: 0.5, good: true, by: 1, why: 'The only step aimed at the cause. Each hour of drug feeds the attack.' },
  { id: 'count', label: 'Count detached and detachable skin, take SCORTEN bloods', hours: 0.5, good: true, by: 2, why: 'The percent sets the class, the place of care and the first fluid estimate.' },
  { id: 'pain', label: 'Give an opioid before anyone touches the skin', hours: 0.5, good: true, by: 2, why: 'Pain is severe. The UK guideline gives opioids for moderate or severe pain and avoids NSAIDs.' },
  { id: 'fluids', label: 'Line through intact skin, warmed crystalloid, urinary catheter', hours: 1, good: true, by: 3, why: 'Start near 2 mL/kg for each percent detached, then follow urine output. Needs are lower than in a burn.' },
  { id: 'warm', label: 'Room at 25 to 28 °C, warming blanket', hours: 0.5, good: true, by: 3, why: 'Skin without epidermis loses heat and water. The UK guideline sets the room at 25 to 28 °C.' },
  { id: 'eyes', label: 'Ophthalmology now, lubricant every 2 hours', hours: 1, good: true, by: 6, why: 'Eye damage starts early whatever the skin area. Amniotic membrane works best in the first week.' },
  { id: 'move', label: 'Transfer to a burn center or experienced ICU', hours: 2, good: true, by: 8, why: 'Over 10% detached needs a unit that treats this disease.' },
  { id: 'wrap', label: 'Leave loose epidermis in place, petrolatum, nonstick dressings', hours: 1, good: true, by: 8, why: 'Detached epidermis is a biological dressing. Blisters are drained, roofs kept.' },
  { id: 'genital', label: 'Examine and dress genital and mouth erosions', hours: 0.5, good: true, by: 12, why: 'Opposed raw surfaces stick together. Early dressings and steroid ointment help prevent scars.' },
  { id: 'abx', label: 'Start broad antibiotics to prevent infection', hours: 0.5, good: false, by: 24, why: 'Antibiotics are given for signs of infection only. A new drug also confuses the culprit list.' },
  { id: 'debride', label: 'Strip off all loose skin in the operating room', hours: 2, good: false, by: 24, why: 'The first approach is conservative. Surgery is for wounds that fail it.' },
  { id: 'nsaid', label: 'Ketorolac for pain and fever', hours: 0.5, good: false, by: 24, why: 'NSAIDs harm the kidney and the gut here, and oxicam NSAIDs are themselves culprits.' },
];
export interface DayState { hour: number; bsa: number; temp: number; urine: number; pain: number; eye: number; done: { id: DayAct; at: number }[] }
export const dayStart = (): DayState => ({ hour: 0, bsa: 14, temp: 37.0, urine: 0.3, pain: 9, eye: 10, done: [] });
/** Illustrative course, not a prediction: each untreated problem drifts, each step slows or corrects it. */
export function dayAdvance(s: DayState, hours: number): DayState {
  const has = (id: DayAct) => s.done.some((d) => d.id === id); const h = clamp(hours, 0, 24);
  return {
    ...s, hour: r1(Math.min(24, s.hour + h)),
    bsa: r1(clamp(s.bsa + h * (has('stop') ? 0.35 : 1.1) + (has('wrap') ? 0 : h * 0.15), 0, 80)),
    temp: r1(clamp(s.temp + h * (has('warm') ? 0.15 : -0.25), 34, 37.2)),
    urine: r1(clamp(s.urine + h * (has('fluids') ? 0.12 : -0.03), 0, has('nsaid') ? 0.5 : 0.9)),
    pain: Math.round(clamp(has('pain') ? 3 : has('nsaid') ? 7 : 9, 0, 10)),
    eye: Math.round(clamp(s.eye + h * (has('eyes') ? 0.4 : 3.2), 0, 100)),
  };
}
export function dayDo(s: DayState, id: DayAct): DayState {
  const a = DAY_ACTS.find((x) => x.id === id); if (!a || s.hour >= 24 || s.done.some((d) => d.id === id)) return s;
  let t = dayAdvance(s, a.hours); t = { ...t, done: [...t.done, { id, at: t.hour }] };
  if (id === 'debride') t = { ...t, bsa: r1(clamp(t.bsa + 4, 0, 80)), temp: r1(clamp(t.temp - 0.8, 34, 37.2)), pain: 9 };
  return id === 'pain' ? { ...t, pain: 3 } : t;
}
export const dayScore = (s: DayState) => DAY_ACTS.filter((a) => a.good && s.done.some((d) => d.id === a.id && d.at <= a.by)).length;

/* ───────────── HLA ───────────── */
export type HlaDrug = 'carbamazepine' | 'oxcarbazepine' | 'phenytoin' | 'allopurinol' | 'abacavir' | 'lamotrigine';
export type Ancestry = 'eastse' | 'japan' | 'korea' | 'southasia' | 'african' | 'pacific' | 'european' | 'hispanic' | 'unknown';
export interface HlaOut { test: 'everyone' | 'yes' | 'consider' | 'no'; allele: string; line: string; carrier: string; src: string[] }
export function hlaPlan(drug: HlaDrug, a: Ancestry): HlaOut {
  if (drug === 'abacavir') return { test: 'everyone', allele: 'HLA-B*57:01', line: 'Test every patient before the first dose, whatever the ancestry. The label requires it.', carrier: 'Contraindicated. After a reaction never give it again: death within hours has followed.', src: ['dr-abacavir'] };
  if (drug === 'lamotrigine') return { test: 'no', allele: 'none used in practice', line: 'No test decides this. The label names HLA-B*15:02 as one risk factor, but the start dose and valproate matter most.', carrier: 'Start low, rise by the label steps, halve for valproate, and restart from the beginning after more than 5 half-lives off the drug.', src: ['dr-lamlabel25'] };
  if (drug === 'allopurinol') {
    const yes = a === 'eastse' || a === 'korea' || a === 'african' || a === 'pacific';
    return { test: yes ? 'yes' : a === 'unknown' || a === 'southasia' ? 'consider' : 'no', allele: 'HLA-B*58:01', line: yes ? 'Test before the first dose: the 2024 label names this group among those where the allele is common.' : a === 'unknown' || a === 'southasia' ? 'Reasonable to test when ancestry is unknown or mixed. The label asks for it where the allele is common.' : 'Screening is generally not advised where the allele is rare. The start dose still matters.', carrier: 'Choose another urate-lowering drug. For everyone else start at 100 mg a day (50 mg with impaired kidneys) and stop at the first rash.', src: ['dr-allolabel24'] };
  }
  const asian = a === 'eastse' || a === 'southasia' || a === 'pacific' || a === 'korea';
  const freq: Record<Ancestry, string> = { eastse: 'about 7% in East Asian groups', japan: 'under 1% in Japan', korea: 'under 2.5% in Korea', southasia: 'about 5% in South and Central Asian groups', african: 'under 1%', pacific: 'about 5% in Oceanian groups', european: 'under 1%', hispanic: 'under 1%', unknown: 'unknown' };
  const extra = drug === 'carbamazepine' && (a === 'japan' || a === 'korea' || a === 'european' || a === 'hispanic') ? ' HLA-A*31:01 (3 to 8% here) also raises the risk of carbamazepine rash and DRESS.' : '';
  return {
    test: asian ? 'yes' : a === 'unknown' ? 'consider' : 'no', allele: drug === 'carbamazepine' ? 'HLA-B*15:02 (and A*31:01)' : 'HLA-B*15:02',
    line: `${asian ? 'Test before the first dose.' : a === 'unknown' ? 'Test if any ancestry from Asia or the Pacific is possible.' : 'Not routinely tested.'} HLA-B*15:02 is carried by ${freq[a]}.${extra}`,
    carrier: `Do not start ${drug} in a carrier who has never taken it, and avoid the other aromatic drugs. Someone who has taken it for more than 3 months without a rash is at very low risk.`, src: ['dr-cpic17', 'dr-chung04'],
  };
}

/* ───────────── RegiSCAR and a DRESS course ───────────── */
export interface RegIn { fever: boolean; nodes: boolean; eos: number; atypical: boolean; bsa: number; rashSigns: number; biopsyAgainst: boolean; organs: number; long: boolean; excluded: boolean }
export interface ScoreRow { label: string; pts: number; note: string }
export function regiscarRows(i: RegIn): ScoreRow[] {
  return [
    { label: 'Fever 38.5 °C or more', pts: i.fever ? 0 : -1, note: 'absent takes 1 away' },
    { label: 'Nodes over 1 cm at 2 or more sites', pts: i.nodes ? 1 : 0, note: 'present adds 1' },
    { label: 'Eosinophils', pts: i.eos >= 1500 ? 2 : i.eos >= 700 ? 1 : 0, note: '700 to 1499/µL adds 1, 1500 or more adds 2' },
    { label: 'Atypical lymphocytes', pts: i.atypical ? 1 : 0, note: 'on the smear' },
    { label: 'Rash on 50% of the skin or more', pts: i.bsa >= 50 ? 1 : 0, note: 'extent' },
    { label: 'Rash that suggests DRESS', pts: i.rashSigns >= 2 ? 1 : -1, note: '2 or more of facial edema, purpura, infiltration, scaling; otherwise takes 1 away' },
    { label: 'Biopsy', pts: i.biopsyAgainst ? -1 : 0, note: 'takes 1 away if it points elsewhere' },
    { label: 'Organs involved', pts: Math.min(2, Math.max(0, i.organs)), note: '1 each, 2 at most' },
    { label: 'Lasts 15 days or more', pts: i.long ? 0 : -1, note: 'shorter takes 1 away' },
    { label: '3 or more other causes tested and negative', pts: i.excluded ? 1 : 0, note: 'ANA, blood culture, hepatitis, chlamydia or mycoplasma' },
  ];
}
export const regiscar = (i: RegIn) => regiscarRows(i).reduce((s, r) => s + r.pts, 0);
export const regiscarBand = (s: number) => (s < 2 ? 'no case' : s < 4 ? 'possible' : s < 6 ? 'probable' : 'definite');

export type DressCare = 'none' | 'topical' | 'short' | 'long';
export interface DressDay { week: number; rash: number; fever: number; eos: number; alt: number; face: number; nodes: number; steroid: number }
/** Illustrative course (week 0 = first dose, rash at week 3, drug stopped at week 4). Not a prediction for a patient. */
export function dressDay(week: number, care: DressCare): DressDay {
  const w = clamp(week, 0, 20); const rise = (t0: number, d: number) => clamp((w - t0) / d, 0, 1);
  const half = care === 'none' ? 3.6 : care === 'topical' ? 2.6 : 1.3;
  const fall = (t0: number, k = 1) => (w <= t0 ? 1 : Math.exp((-0.693 * (w - t0)) / (half * k)));
  const relapse = care === 'short' && w > 6.5 ? 0.75 * Math.exp(-Math.pow((w - 8.2) / 1.5, 2)) : 0;
  const steroid = care === 'short' ? (w < 4.5 ? 0 : clamp(1 - (w - 5) / 2, 0, 1)) : care === 'long' ? (w < 4.5 ? 0 : clamp(1 - Math.max(0, w - 6) / 12, 0, 1)) : 0;
  const v = (t0: number, d: number, peak: number, k = 1) => clamp(rise(t0, d) * fall(peak, k) + relapse, 0, 1.1);
  return {
    week: w, rash: Math.round(80 * v(2.8, 1, 5)), fever: r1(36.8 + 2.7 * v(2.6, 0.5, 4.6, 0.6)), eos: Math.round((200 + 3000 * v(3, 1.4, 5.2, 0.8)) / 10) * 10,
    alt: r1(0.6 + 8.5 * v(3.4, 1.6, 5.4)), face: r1(v(2.9, 0.7, 4.8, 0.7)), nodes: r1(v(2.8, 1, 5, 1.2)), steroid: r1(steroid),
  };
}
export const dressSeverity = (altX: number, danger: boolean) => (danger ? 3 : altX >= 5 ? 2 : 1);

/* ───────────── AGEP score ───────────── */
export type Three = 'typical' | 'compatible' | 'no';
export interface AgepIn { pustules: Three; erythema: Three; site: Three; peel: boolean; mucosa: boolean; fast: boolean; gone: boolean; fever: boolean; pmn: number; histology: 'none' | 'exocytosis' | 'partial' | 'full' | 'other' }
export function agepRows(i: AgepIn): ScoreRow[] {
  const t = (v: Three) => (v === 'typical' ? 2 : v === 'compatible' ? 1 : 0);
  const h = { none: 0, exocytosis: 1, partial: 2, full: 3, other: -10 }[i.histology];
  return [
    { label: 'Pustules', pts: t(i.pustules), note: 'dozens, pinhead, not on follicles' }, { label: 'Erythema', pts: t(i.erythema), note: 'edematous' }, { label: 'Site', pts: t(i.site), note: 'folds first, then trunk' },
    { label: 'Peeling afterwards', pts: i.peel ? 1 : 0, note: 'pinpoint collarettes' }, { label: 'Mucosal lesions', pts: i.mucosa ? -2 : 0, note: 'count against' },
    { label: 'Onset within 10 days', pts: i.fast ? 0 : -2, note: 'slower takes 2 away' }, { label: 'Gone within 15 days', pts: i.gone ? 0 : -4, note: 'longer takes 4 away' },
    { label: 'Fever 38 °C or more', pts: i.fever ? 1 : 0, note: '' }, { label: 'Neutrophils 7000/µL or more', pts: i.pmn >= 7000 ? 1 : 0, note: '' }, { label: 'Biopsy', pts: h, note: 'spongiform pustules with papillary edema give 3' },
  ];
}
export const agepScore = (i: AgepIn) => agepRows(i).reduce((s, r) => s + r.pts, 0);
export const agepBand = (s: number) => (s <= 0 ? 'not AGEP' : s <= 4 ? 'possible' : s <= 7 ? 'probable' : 'definite');

/* ───────────── targets ───────────── */
export interface TargetIn { zones: 1 | 2 | 3; raised: boolean; hours: boolean; site: 'acral' | 'trunk' | 'sparse'; mucosae: number; detached: number; trigger: 'hsv' | 'drug' | 'chest' | 'virus' }
export type TargetDx = 'em-minor' | 'em-major' | 'rime' | 'sjs' | 'urticaria';
export interface TargetOut { dx: TargetDx; name: string; tone: 'ok' | 'warn' | 'stop'; decides: string; next: string; against: string }
export function targetCall(i: TargetIn): TargetOut {
  if (i.hours) return { dx: 'urticaria', name: 'Urticaria multiforme', tone: 'ok', decides: 'Each ring moves or fades within 24 hours. Erythema multiforme stays put for at least 7 days.', next: 'Circle one ring with a pen and look tomorrow. Give a second-generation antihistamine; swollen hands and feet are part of it.', against: i.mucosae > 0 ? 'Erosions do not belong to hives. Look again at the mouth and eyes.' : 'Fever with sore joints 7 to 10 days after an antibiotic points to a serum sickness-like reaction instead.' };
  const flat = !i.raised;
  if (i.detached > 10 || (i.trigger === 'drug' && flat) || (i.trigger === 'drug' && i.mucosae >= 2)) return { dx: 'sjs', name: i.detached > 30 ? 'TEN' : i.detached >= 10 ? 'SJS/TEN overlap' : 'Stevens-Johnson syndrome', tone: 'stop', decides: i.detached > 10 ? `${i.detached}% of the skin is detached. Erythema multiforme stays under 10%.` : flat ? 'Flat spots with a dusky center after a drug, not raised rings.' : 'Two or more raw mucosae after a drug. Treat as SJS until proved otherwise.', next: 'Stop the drug, admit, count detached and detachable skin, call ophthalmology today.', against: i.trigger !== 'drug' ? 'No drug was entered: go through every tablet, over-the-counter painkiller and antibiotic of the past 8 weeks.' : 'A recent cold sore does not make a drug innocent.' };
  if (i.mucosae >= 2 && (i.trigger === 'chest' || i.trigger === 'virus')) return { dx: 'rime', name: i.trigger === 'chest' ? 'RIME from Mycoplasma pneumoniae' : 'RIME', tone: 'warn', decides: 'Two or more raw mucosae, an infection in the past 7 to 10 days, no high-risk drug, little skin.', next: 'Throat swab PCR for Mycoplasma and a respiratory panel, chest film if signs, ophthalmology, pain relief, fluids. Prednisone 1 mg/kg/day for 5 to 7 days is one option.', against: 'One high-risk drug in the past 8 weeks moves this to SJS.' };
  if (flat && i.trigger !== 'hsv') return { dx: 'sjs', name: 'Early SJS until proved otherwise', tone: 'stop', decides: 'Flat dusky spots without a clear cause. Raised rings are the mark of erythema multiforme.', next: 'Search again for a drug, press the dusky centers, examine every mucosa, look again in 24 hours.', against: 'If the spots are truly raised and on the hands, change the answer.' };
  if (i.mucosae > 0) return { dx: 'em-major', name: 'Erythema multiforme major', tone: 'warn', decides: 'Raised targets plus mucosal lesions. The mucosa makes it major; it does not make it SJS.', next: 'Mouth care, fluids, eye exam if red. Ask about cold sores 1 to 2 weeks before.', against: 'Skin detachment of 10% or more, or flat spots on the trunk after a drug, would change it to SJS/TEN.' };
  return { dx: 'em-minor', name: 'Erythema multiforme minor', tone: 'ok', decides: i.zones === 3 ? 'Raised three-zone targets, fixed in place, skin only.' : 'Raised two-zone lesions: atypical, still erythema multiforme if fixed, raised and acral.', next: 'Topical steroid and antihistamine for comfort. New lesions for 3 to 5 days, gone in 2 weeks, dark marks longer.', against: 'Look inside the lips and at the eyes every time: one erosion makes it major.' };
}
export interface RecurIn { attacks: number; hsv: 'clear' | 'maybe' | 'none'; kidney: boolean; failed: boolean }
export function recurPlan(i: RecurIn): { tone: 'ok' | 'warn' | 'info'; title: string; lines: string[] } {
  const dose = i.kidney ? 'Reduce the dose for the kidney function first (label tables).' : 'Acyclovir 400 mg twice a day, or valacyclovir 500 mg twice a day, or famciclovir 250 mg twice a day.';
  if (i.failed) return { tone: 'warn', title: 'Suppression has failed: refer', lines: ['Check that tablets were taken twice a day for 6 months, then try another antiviral.', 'Biopsy with immunofluorescence to rule out an autoimmune blistering disease.', 'Next options rest on case series only: dapsone, azathioprine, mycophenolate, thalidomide (birth defects, nerve damage).'] };
  if (i.attacks <= 1) return { tone: 'ok', title: 'One attack: treat it, no daily tablets', lines: ['Topical steroid for the skin, mouth care, antihistamine for itch.', 'Antivirals started once the rash is out do not shorten it.', 'Ask the patient to photograph any cold sore and any new ring.'] };
  if (i.attacks < 5 && i.hsv === 'none') return { tone: 'info', title: 'Find the trigger first', lines: ['Swab any mouth or genital sore for HSV; ask about chest infection, new drugs and vaccines.', 'A trial of suppression is reasonable: hidden HSV explains some attacks with no sore.', dose] };
  return { tone: 'warn', title: 'Offer daily suppression for at least 6 months', lines: [dose, 'The trial (20 adults, more than 4 attacks a year, 6 months): median 0 attacks on acyclovir against 3 on placebo; 7 of 11 had none.', 'Attacks often return when tablets stop. Keep a diary and review at 6 months.'] };
}

/* ───────────── checks worked by hand ───────────── */
const S0: ScortenIn = { age: 30, cancer: false, hr: 90, bsa: 5, bun: 12, glucose: 100, bicarb: 24 };
const CLS: Record<SjsClass, number> = { none: 0, SJS: 1, overlap: 2, TEN: 3 };
const R0: RegIn = { fever: true, nodes: true, eos: 2100, atypical: true, bsa: 60, rashSigns: 2, biopsyAgainst: false, organs: 2, long: true, excluded: true };
const T0: TargetIn = { zones: 3, raised: true, hours: false, site: 'acral', mucosae: 0, detached: 0, trigger: 'hsv' };
export const TESTS: SelfTest[] = [
  ['SJS class at 9.9% is SJS', CLS[sjsClass(9.9)], 1, 0], ['class at 10% is overlap', CLS[sjsClass(10)], 2, 0], ['class at 30% is overlap', CLS[sjsClass(30)], 2, 0], ['class at 31% is TEN', CLS[sjsClass(31)], 3, 0],
  ['body shares add up, adult', Object.values(regionShare('adult')).reduce((a, b) => a + b, 0), 100, 0.01], ['body shares add up, child', Object.values(regionShare('child')).reduce((a, b) => a + b, 0), 100, 0.01], ['body shares add up, infant', Object.values(regionShare('infant')).reduce((a, b) => a + b, 0), 100, 0.01],
  ['red skin is not counted', tally({ chest: { k: 'red', f: 1 }, upperBack: { k: 'off', f: 1 } }, 'adult').counted, 7, 0.01],
  ['SCORTEN 0 mortality', scortenMortality(0), 1.2, 0.1], ['SCORTEN 3 mortality', scortenMortality(3), 32.4, 0.1], ['SCORTEN 5 mortality', scortenMortality(5), 85, 0.1],
  ['SCORTEN counts items', scorten({ ...S0, age: 62, hr: 128, bicarb: 18 }), 3, 0],
  ['RegiSCAR maximum', regiscar(R0), 9, 0], ['RegiSCAR minimum', regiscar({ fever: false, nodes: false, eos: 100, atypical: false, bsa: 10, rashSigns: 0, biopsyAgainst: true, organs: 0, long: false, excluded: false }), -4, 0],
  ['AGEP maximum', agepScore({ pustules: 'typical', erythema: 'typical', site: 'typical', peel: true, mucosa: false, fast: true, gone: true, fever: true, pmn: 14000, histology: 'full' }), 12, 0],
  ['PEN-FAST recent and treated', penFast({ recent: true, severe: false, treated: true }), 3, 0], ['PEN-FAST maximum', penFast({ recent: true, severe: true, treated: true }), 5, 0],
  ['child challenge 8 kg', childChallengeMg(8), 200, 0], ['child challenge 22 kg', childChallengeMg(22), 250, 0],
  ['TEN fluid 70 kg 35%', tenFluid(70, 35), 4900, 0], ['twelve palms', palmsToBsa(12), 12, 0],
  ['allopurinol tops the SJS chart', rankDrugs('sjs', [{ drug: 'metformin', start: -400, stop: 21 }, { drug: 'allopurinol', start: 0, stop: 21 }, { drug: 'ceftriaxone', start: 20, stop: 21 }], 19)[0].drug === 'allopurinol' ? 1 : 0, 1, 0],
  ['hours-long rings are hives', targetCall({ ...T0, hours: true }).dx === 'urticaria' ? 1 : 0, 1, 0], ['raised targets with one mucosa: EM major', targetCall({ ...T0, mucosae: 1 }).dx === 'em-major' ? 1 : 0, 1, 0], ['chest infection and three mucosae: RIME', targetCall({ ...T0, raised: false, mucosae: 3, trigger: 'chest', site: 'sparse' }).dx === 'rime' ? 1 : 0, 1, 0],
];
