import type { SelfTest } from './types';

/* Values are checked in derm-work/verified-ub.md. Pure functions only. */
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;
const seq = (seed: number) => { let s = ((Math.imul((Math.floor(Math.abs(seed)) >>> 0) + 1, 2654435761) >>> 0) % 2147483646) + 1; return () => { s = (s * 48271) % 2147483647; return (s - 1) / 2147483646; }; };

/* ───────────── 1. wheal clock ───────────── */
export type WhealKind = 'urticaria' | 'multiforme' | 'vasculitis' | 'em';
export interface Spot { id: string; x: number; y: number; r: number; seed: number; age: number; swell: number; stain: number; index: boolean }
export const WHEAL_INFO: Record<WhealKind, { name: string; circle: string; mark: string; glass: string; feel: string }> = {
  urticaria: { name: 'Urticaria', circle: 'The circled wheal is gone within 24 hours and new ones have come up elsewhere.', mark: 'Leaves normal skin.', glass: 'Blanches completely.', feel: 'Itch.' },
  multiforme: { name: 'Acute annular urticaria (urticaria multiforme)', circle: 'Each ring fades within 24 hours although its center looks like a bruise. The attack lasts 2 to 12 days.', mark: 'Leaves normal skin.', glass: 'The ring blanches.', feel: 'Itch, puffy face, hands or feet, low fever at most.' },
  vasculitis: { name: 'Urticarial vasculitis', circle: 'The circled wheal is still inside the ink after 24 hours, turns purple, then brown.', mark: 'Leaves a bruise or a brown mark.', glass: 'Purple stays under the glass.', feel: 'Burning or pain more than itch.' },
  em: { name: 'Erythema multiforme', circle: 'The circled target sits at the same spot for days. Nothing moves.', mark: 'Fades over days to weeks, often through brown or gray.', glass: 'The rim blanches, the dusky center does not.', feel: 'Burning or mild itch.' },
};
export const WHEAL_MAX_H = 96;
/** The lesions on the patch h hours after the pen circle was drawn. The circled one has index = true. */
export function whealField(kind: WhealKind, hour: number): Spot[] {
  const h = clamp(hour, 0, WHEAL_MAX_H); const R = seq(kind === 'urticaria' ? 31 : kind === 'multiforme' ? 77 : kind === 'vasculitis' ? 12 : 58);
  const moving = kind === 'urticaria' || kind === 'multiforme'; const out: Spot[] = [];
  const n = moving ? 46 : kind === 'vasculitis' ? 6 : 9;
  const fixed: [number, number][] = [[176, 40], [196, 104], [142, 116], [34, 26], [28, 118], [132, 24], [214, 66], [84, 124], [168, 78]];
  for (let i = 0; i < n; i++) {
    const rx = R(), ry = R(), rr = R(), rl = R();
    const birth = i === 0 ? -2 : moving ? -8 + ((i - 1) / (n - 2)) * 102 + rx * 2 : -4 + rl * 14;
    const life = i === 0 && moving ? 14 : moving ? 6 + rl * 14 : 400;
    const age = h - birth;
    let x = 22 + rx * 196, y = 18 + ry * 104;
    if (i === 0) { x = 84; y = 66; } else if (!moving) [x, y] = fixed[(i - 1) % fixed.length]; else if (Math.hypot(x - 84, y - 66) < 46) x = x < 84 ? 24 + rx * 14 : 150 + rx * 60;
    if (age <= 0 || age >= life) continue;
    const base = (kind === 'em' ? 11 : 13) + rr * (kind === 'em' ? 4 : 9); const s = { id: `w${i}`, x, y, seed: 5 + i * 13, age, index: i === 0 };
    if (moving) { const grow = clamp(age / 3, 0.35, 1), fade = clamp((life - age) / 4, 0, 1); out.push({ ...s, r: base * (0.55 + 0.45 * grow) * (kind === 'multiforme' ? 1.25 : 1), swell: Math.min(grow, fade), stain: 0 }); }
    else if (kind === 'vasculitis') out.push({ ...s, r: base, swell: clamp(1 - (age - 30) / 24, 0, 1), stain: clamp((age - 8) / 20, 0, 1) });
    else out.push({ ...s, r: base * (0.7 + 0.3 * clamp(age / 24, 0, 1)), swell: 1, stain: 1 });
  }
  return out;
}
export const circleHolds = (kind: WhealKind, hour: number) => whealField(kind, hour).some((s) => s.index);

/* ───────────── 2. UAS7 ───────────── */
export type Four = 0 | 1 | 2 | 3;
export interface DayScore { wheals: Four; itch: Four }
export const uas7 = (d: DayScore[]) => d.slice(0, 7).reduce((a, x) => a + x.wheals + x.itch, 0);
export interface Band { id: string; label: string; lo: number; hi: number; hue: number }
export const UAS_BANDS: Band[] = [
  { id: 'free', label: 'free of itch and hives', lo: 0, hi: 0, hue: 165 }, { id: 'well', label: 'well controlled', lo: 1, hi: 6, hue: 130 },
  { id: 'mild', label: 'mild', lo: 7, hi: 15, hue: 48 }, { id: 'moderate', label: 'moderate', lo: 16, hi: 27, hue: 26 }, { id: 'severe', label: 'severe', lo: 28, hi: 42, hue: 0 },
];
export const uasBand = (s: number) => UAS_BANDS.find((b) => clamp(s, 0, 42) >= b.lo && clamp(s, 0, 42) <= b.hi) ?? UAS_BANDS[4];
export function cetirizine(ageY: number): { mg: number; how: string } {
  const a = clamp(ageY, 0.5, 90);
  if (a < 1) return { mg: 2.5, how: '2.5 mg once a day' };
  if (a < 2) return { mg: 5, how: '2.5 mg once a day, at most 2.5 mg every 12 hours' };
  if (a < 6) return { mg: 5, how: '2.5 mg once a day, at most 5 mg a day' };
  return { mg: 10, how: a < 12 ? '5 to 10 mg once a day' : '10 mg once a day' };
}
export type CsuStep = 'none' | 'standard' | 'fourfold' | 'biologic';
export interface PlanLine { title: string; body: string; label: string; ok: boolean }
export function csuPlan(score: number, step: CsuStep, ageY: number, kg: number): { head: string; lines: PlanLine[] } {
  const b = uasBand(score); const age = clamp(ageY, 0.5, 90); const w = clamp(kg, 6, 150); const c = cetirizine(age); const small = age < 18 && w < 30;
  const std: PlanLine = { title: 'Second-generation antihistamine, every day', body: `Cetirizine ${c.how}. Daily, not as needed.`, label: 'on label', ok: true };
  const four: PlanLine = { title: 'Same drug, up to four times the dose', body: age >= 12 ? `Cetirizine up to ${c.mg * 4} mg a day, for example ${c.mg * 2} mg twice daily. Gains flatten and sleepiness rises beyond double the dose.` : `In principle up to four times the age dose (${c.mg * 4} mg a day here). Raise it one step at a time and with a specialist: the guideline applies the adult ladder to children with caution for age and weight.`, label: 'off label, guideline step', ok: true };
  const oma: PlanLine = { title: 'Omalizumab', body: age >= 12 ? '300 mg under the skin every 4 weeks on top of the antihistamine. No IgE level or weight needed. Observe after the shots: anaphylaxis in at least 0.2%.' : 'Not labeled for hives under 12 years. Specialist decision.', label: age >= 12 ? 'label: 12 years and up' : 'below label age', ok: age >= 12 };
  const dup: PlanLine = { title: 'Dupilumab', body: age < 12 ? 'Not labeled for hives under 12 years.' : small ? 'The label dose table starts at 30 kg.' : age < 18 && w < 60 ? '400 mg once, then 200 mg every 2 weeks (30 to under 60 kg).' : '600 mg once, then 300 mg every 2 weeks.', label: age < 12 || small ? 'below label' : 'label: 12 years and up', ok: age >= 12 && !small };
  const rem: PlanLine = { title: 'Remibrutinib', body: age >= 18 ? '25 mg by mouth twice daily. Bruises and small bleeds in 9% against 2%. Hold 3 to 7 days around surgery, no live vaccines, not in liver impairment.' : 'Adults only.', label: age >= 18 ? 'label: adults' : 'below label age', ok: age >= 18 };
  const cyc: PlanLine = { title: 'After that: ciclosporin', body: 'Specialist add-on when the labeled drugs fail or cannot be had.', label: 'off label', ok: true };
  if (b.id === 'free' || b.id === 'well') {
    if (step === 'none') return { head: 'Quiet without treatment. Nothing to add.', lines: [] };
    return { head: b.id === 'free' ? 'Free of hives: hold until control is steady, then step down' : 'Well controlled: stay on this step', lines: [{ title: 'Least that keeps it quiet', body: 'Once the score stays low from visit to visit, lower the dose or stretch the interval. Go back up if it returns.', label: 'shared decision', ok: true }] };
  }
  if (step === 'none') return { head: 'Start step 1', lines: [std] };
  if (step === 'standard') return { head: 'Step up: raise the dose of the same drug', lines: [four] };
  if (step === 'fourfold') return { head: 'Step up: add a targeted drug', lines: [oma, dup, rem, cyc] };
  return { head: 'Not controlled on a targeted drug: raise it or switch, do not stack', lines: [{ title: 'Partial effect of omalizumab', body: 'Raise the dose or shorten the interval.', label: 'off label', ok: age >= 12 }, dup, rem, cyc] };
}

/* ───────────── 3. trigger bench ───────────── */
export type Trig = 'stroke' | 'cold' | 'heat' | 'pressure' | 'exercise' | 'water' | 'sun';
export interface TrigInfo { id: Trig; name: string; disease: string; method: string; doseLabel: string; unit: string; min: number; max: number; step: number; std: number; need: number; story: string; care: string }
/** std: dose of the standard test. need: the dose at which this bench's patient makes a wheal. */
export const TRIGGERS: TrigInfo[] = [
  { id: 'stroke', name: 'Stroke', disease: 'Symptomatic dermographism', method: 'Pull a blunt, spring-loaded tip once across the inner forearm or upper back.', doseLabel: 'Pressure of the tip', unit: ' g/mm²', min: 20, max: 160, step: 4, std: 36, need: 28, story: 'Woman, 25: lines of hives under the belt, the bra strap and wherever she scratches.', care: 'Daily antihistamine. Remibrutinib is labeled for adults who still have symptoms.' },
  { id: 'cold', name: 'Ice', disease: 'Cold urticaria', method: 'Ice in a thin plastic bag on the inner forearm.', doseLabel: 'Contact time', unit: ' min', min: 1, max: 20, step: 1, std: 5, need: 3, story: 'Boy, 12: hands swell after carrying frozen food; he was dizzy after jumping into a lake.', care: 'No swimming alone, no iced drinks, epinephrine device to carry. A wheal after 3 minutes or less marks active disease.' },
  { id: 'heat', name: 'Heat', disease: 'Heat urticaria', method: 'A warm metal cylinder on the inner forearm for 5 minutes.', doseLabel: 'Temperature', unit: ' °C', min: 34, max: 44, step: 1, std: 44, need: 42, story: 'Woman, 40: a hive exactly where the hot mug rested.', care: 'Find the lowest temperature that reacts and stay below it.' },
  { id: 'pressure', name: 'Weight', disease: 'Delayed pressure urticaria', method: 'A 7 kg weight on a 3 cm strap over the shoulder.', doseLabel: 'Time under the strap', unit: ' min', min: 5, max: 20, step: 1, std: 15, need: 12, story: 'Roofer, 45: deep, sore swelling of the soles in the evening after a day on the ladder.', care: 'Spread the load: wide straps, soft soles. Often needs more than an antihistamine.' },
  { id: 'exercise', name: 'Exercise', disease: 'Cholinergic urticaria', method: 'Bicycle until sweating, pulse up by 15 beats every 5 minutes. Confirm on another day with a 42 °C bath.', doseLabel: 'Time on the bicycle', unit: ' min', min: 5, max: 30, step: 5, std: 30, need: 20, story: 'Girl, 15: pinhead itchy bumps on the chest in gym class and in hot showers.', care: 'Daily antihistamine. Wheeze or collapse with exercise is not this disease: send to an allergist.' },
  { id: 'water', name: 'Wet cloth', disease: 'Aquagenic urticaria', method: 'A cloth soaked in water at 35 to 37 °C on the trunk.', doseLabel: 'Contact time', unit: ' min', min: 5, max: 40, step: 5, std: 40, need: 20, story: 'Girl, 14: pinpoint hives after a bath of any temperature, but not after sweating.', care: 'Very rare. Water at skin temperature tests water itself, not cold or heat.' },
  { id: 'sun', name: 'Light', disease: 'Solar urticaria', method: 'Small fields on the buttock get UVA, UVB and visible light.', doseLabel: 'UVA dose', unit: ' J/cm²', min: 0.6, max: 6, step: 0.6, std: 6, need: 3.6, story: 'Man, 30: hives within minutes on both arms in May, gone after an hour in the shade.', care: 'Shade, cloth and sunscreen that covers UVA and visible light.' },
];
export const trig = (id: Trig) => TRIGGERS.find((t) => t.id === id) ?? TRIGGERS[0];
export type ReadAt = 'now' | 'late';
export function provoke(patient: Trig, test: Trig, dose: number, read: ReadAt, daysOff: number): { wheal: boolean; why: string } {
  const t = trig(test); const p = trig(patient); const d = clamp(dose, t.min, t.max);
  if (daysOff < 3) return { wheal: false, why: `Not a fair test: the antihistamine was stopped ${daysOff} day${daysOff === 1 ? '' : 's'} ago. Stop it at least 3 days before, and oral steroid 7 days before.` };
  if (patient !== test) return { wheal: false, why: test === 'stroke' && d > 60 ? 'A heavy stroke raises a line in many healthy people. Only an itchy wheal from a light tip, under 36 g/mm², counts.' : `No wheal. This patient does not have ${t.disease.toLowerCase()}. Read the story again and pick the trigger it names.` };
  if (d + 1e-6 < p.need) return { wheal: false, why: `No wheal yet: this dose is below the patient's threshold. The standard test uses ${t.std}${t.unit}.` };
  if (patient === 'pressure' && read === 'now') return { wheal: false, why: 'Read too early. Delayed pressure swelling needs hours: look at about 6 hours.' };
  if (patient !== 'pressure' && read === 'late') return { wheal: false, why: 'Read too late. This wheal comes within 10 minutes and is gone by now.' };
  if (test === 'stroke' && d >= 36) return { wheal: true, why: 'A wheal, but the tip was heavy. The diagnosis rests on an itchy wheal under 36 g/mm². Repeat with a lighter tip.' };
  return { wheal: true, why: `Positive: ${t.disease.toLowerCase()}. Now find the lowest dose that still reacts. That threshold is what you follow on treatment.` };
}

/* ───────────── 4. swelling: histamine or bradykinin ───────────── */
export interface SwellIn { wheals: boolean; itch: boolean; hours: number; ace: boolean; allergen: boolean; family: boolean; belly: boolean; failed: boolean; onsetAge: number; c4: 'unknown' | 'normal' | 'low'; c1q: 'unknown' | 'normal' | 'low' }
export type SwellId = 'mast' | 'hae' | 'ace' | 'aae' | 'haen';
export const SWELL_NAME: Record<SwellId, string> = { mast: 'Mast cell (histamine) swelling', hae: 'Hereditary, C1 inhibitor deficiency', ace: 'ACE inhibitor swelling', aae: 'Acquired C1 inhibitor deficiency', haen: 'Hereditary, normal C1 inhibitor' };
export function swellRank(v: SwellIn): { id: SwellId; score: number; why: string[] }[] {
  const s: Record<SwellId, number> = { mast: 2, hae: 1, ace: 0, aae: 0, haen: 0.4 }; const w: Record<SwellId, string[]> = { mast: [], hae: [], ace: [], aae: [], haen: [] };
  const add = (id: SwellId, k: number, t: string) => { s[id] += k; w[id].push(`${k > 0 ? 'for' : 'against'}: ${t}`); };
  const bk: SwellId[] = ['hae', 'ace', 'aae', 'haen']; const all = (k: number, t: string) => bk.forEach((b) => add(b, k, t));
  if (v.wheals) { add('mast', 6, 'wheals'); all(-5, 'wheals'); } else { add('mast', -0.5, 'no wheals'); all(1.5, 'no wheals'); }
  if (v.itch) { add('mast', 2, 'itch'); all(-1, 'itch'); }
  if (v.hours <= 6) add('mast', 2, 'full size within hours'); else { add('mast', -1.5, 'slow build-up'); all(1.5, 'builds up over many hours'); }
  if (v.allergen) add('mast', 3, 'food, sting or drug just before');
  if (v.failed) { add('mast', -2, 'no answer to epinephrine or antihistamine'); all(2, 'no answer to epinephrine or antihistamine'); }
  add('ace', v.ace ? 6 : -9, v.ace ? 'takes an ACE inhibitor' : 'takes no ACE inhibitor');
  if (v.family) { add('hae', 3, 'family history'); add('haen', 3, 'family history'); add('aae', -3, 'family history'); }
  if (v.belly) { add('hae', 2, 'attacks of belly pain'); add('aae', 1, 'attacks of belly pain'); }
  if (v.onsetAge >= 40) { add('aae', 2, 'first attack after 40'); add('hae', -2, 'first attack after 40'); } else if (v.onsetAge < 20) { add('hae', 2, 'first attack before 20'); add('aae', -3, 'first attack before 20'); }
  if (v.c4 === 'low') { add('hae', 4, 'low C4'); add('aae', 4, 'low C4'); add('haen', -5, 'low C4'); add('ace', -5, 'low C4'); add('mast', -2, 'low C4'); }
  if (v.c4 === 'normal') { add('hae', -4, 'normal C4'); add('aae', -4, 'normal C4'); add('haen', 1, 'normal C4'); }
  if (v.c1q === 'low') { add('aae', 4, 'low C1q'); add('hae', -3, 'low C1q'); }
  if (v.c1q === 'normal') add('aae', -3, 'normal C1q');
  return (Object.keys(s) as SwellId[]).map((id) => ({ id, score: Math.max(0, r1(s[id])), why: w[id] })).sort((a, b) => b.score - a.score);
}
export type Hit = 'vessel' | 'h1' | 'mastcell' | 'b2' | 'kall' | 'f12' | 'pkk' | 'ace';
export interface SwellDrug { id: string; name: string; hits: Hit; mast: boolean; hae: boolean; ace: boolean; note: string }
export const SWELL_DRUGS: SwellDrug[] = [
  { id: 'epi', name: 'Epinephrine IM', hits: 'vessel', mast: true, hae: false, ace: false, note: 'First drug in anaphylaxis. If you cannot tell the two kinds apart and the airway is at risk, give it anyway.' },
  { id: 'h1', name: 'Antihistamine', hits: 'h1', mast: true, hae: false, ace: false, note: 'Blocks one receptor on the left track. It does nothing for bradykinin.' },
  { id: 'steroid', name: 'Steroid', hits: 'mastcell', mast: true, hae: false, ace: false, note: 'Slow. It does not treat anaphylaxis and does not prevent a second wave.' },
  { id: 'icat', name: 'Icatibant', hits: 'b2', mast: false, hae: true, ace: false, note: 'For an attack: 30 mg under the skin in adults; the EU also labels it from 2 years by weight. In ACE inhibitor swelling a placebo-controlled trial found no benefit.' },
  { id: 'c1inh', name: 'C1 inhibitor concentrate', hits: 'kall', mast: false, hae: true, ace: false, note: 'For an attack at any age: 20 IU/kg IV of the plasma product. Also within 6 hours before surgery or dental work to prevent one.' },
  { id: 'sebe', name: 'Sebetralstat', hits: 'kall', mast: false, hae: true, ace: false, note: 'The tablet for an attack, 12 years and up. Relief began at a median of 1.6 hours (300 mg) or 1.8 hours (600 mg) against 6.7 with placebo.' },
  { id: 'lana', name: 'Lanadelumab', hits: 'kall', mast: false, hae: true, ace: false, note: 'Prevention from 2 years: 150 mg every 4 weeks at 2 to 5 years, every 2 weeks at 6 to 11; 300 mg every 2 weeks from 12.' },
  { id: 'gara', name: 'Garadacimab', hits: 'f12', mast: false, hae: true, ace: false, note: 'Prevention from 12 years: 400 mg, then 200 mg a month. 87% fewer attacks than placebo.' },
  { id: 'doni', name: 'Donidalorsen', hits: 'pkk', mast: false, hae: true, ace: false, note: 'Prevention from 12 years: 80 mg every 4 or 8 weeks. 81% and 55% fewer attacks than placebo.' },
  { id: 'stop', name: 'Stop the ACE inhibitor', hits: 'ace', mast: false, hae: false, ace: true, note: 'The treatment that counts here, and for life. Swelling clears in 48 to 72 hours. More than 40% swell again, mostly in the first month after stopping.' },
];
export const drugWorks = (d: SwellDrug, id: SwellId) => (id === 'mast' ? d.mast : id === 'ace' ? d.ace : d.hae);

/* ───────────── 5. epinephrine ───────────── */
export const lowSystolic = (ageY: number) => { const a = clamp(ageY, 0, 100); return a < 1 ? 70 : a < 11 ? 70 + 2 * Math.floor(a) : 90; };
export function epiDose(kg: number, adult: boolean): { mg: number; raw: number; capped: boolean; label: string; expert: string; nasal: string } {
  const w = clamp(kg, 3, 150); const cap = adult ? 0.5 : 0.3; const raw = 0.01 * w; const mg = r2(Math.min(cap, raw));
  const label = w < 7.5 ? 'None is labeled under 7.5 kg: draw up the vial.' : w < 15 ? '0.1 mg (Auvi-Q, 7.5 to under 15 kg).' : w < 30 ? '0.15 mg (15 to under 30 kg).' : '0.3 mg (30 kg and up).';
  const expert = w < 15 ? 'For a small child at home, US experts accept 0.1 or 0.15 mg.' : w >= 25 && w < 30 ? 'US experts switch to 0.3 mg from 25 kg, so that the dose is not too small.' : 'Same as the label.';
  const nasal = w < 15 ? 'Not for under 15 kg.' : w < 30 ? '1 mg in one nostril (15 to under 30 kg).' : '2 mg in one nostril (30 kg and up).';
  return { mg, raw: r2(raw), capped: raw > cap + 1e-9, label, expert, nasal };
}
export interface AnaIn { skin: boolean; breath: boolean; bp: boolean; gut: boolean; exposure: 'none' | 'likely' | 'known' }
export function anaphylaxis(v: AnaIn): { yes: boolean; rule: string } {
  const n = [v.skin, v.breath, v.bp, v.gut].filter(Boolean).length;
  if (v.skin && (v.breath || v.bp)) return { yes: true, rule: 'Criterion A: skin or mucosa plus breathing trouble or low blood pressure. No known exposure needed.' };
  if (v.exposure !== 'none' && n >= 2) return { yes: true, rule: 'Criterion B: two or more systems soon after a likely allergen.' };
  if (v.exposure === 'known' && v.bp) return { yes: true, rule: 'Criterion C: low blood pressure after this patient\'s known allergen. Skin signs are not required.' };
  if (v.skin && n === 1) return { yes: false, rule: 'Skin only: acute hives. Antihistamine, watch, and check again if anything else starts.' };
  if (n === 0) return { yes: false, rule: 'No system is affected.' };
  return { yes: false, rule: 'Criteria not met. Without skin signs or an allergen this needs its own work-up. With a known allergen and any doubt, treat early.' };
}

/* ───────────── 6. complement ───────────── */
export interface CompIn { c4: number; ag: number; fn: number; c1q: number; ageY: number }
export type CompId = 'type1' | 'type2' | 'aae' | 'normal' | 'infant' | 'mixed' | 'consumed';
/** Values are percent of the laboratory's lower limit of normal (100 = just normal). */
export function readComplement(v: CompIn): { id: CompId; name: string; why: string; next: string } {
  const low = (x: number) => x < 100; const c4 = low(v.c4), ag = low(v.ag), fn = low(v.fn), q = low(v.c1q);
  if (v.ageY < 1 && (c4 || ag || fn)) return { id: 'infant', name: 'Too young to read', why: 'Newborns have 60 to 70% of the adult C1 inhibitor and reach adult values between 6 months and 1 year.', next: 'Repeat after the first birthday. If the family variant is known, a gene test answers now.' };
  if (fn && c4 && q) return { id: 'aae', name: 'Acquired C1 inhibitor deficiency', why: 'C1q is low too: something eats the classical pathway from the top. C1q was low in 89% of 44 patients.', next: 'Look for the driver: serum protein electrophoresis, blood count, lymph nodes, spleen. A monoclonal protein was found in 48%, non-Hodgkin lymphoma in 27%.' };
  if (fn && c4 && ag) return { id: 'type1', name: 'HAE type 1', why: 'Too little C1 inhibitor is made. Level and function are low, C4 is used up, C1q is normal.', next: 'Confirm on a second sample, test parents, siblings and children, and prescribe treatment to carry for attacks.' };
  if (fn && c4) return { id: 'type2', name: 'HAE type 2', why: 'The protein is there, normal or high in amount, but it does not work. The level alone would have missed it.', next: 'Confirm on a second sample and test the family. Treatment is the same as in type 1.' };
  if (!fn && c4 && q) return { id: 'consumed', name: 'Low C1q and C4 with a working C1 inhibitor', why: 'Immune complexes use up complement. Think of lupus and hypocomplementemic urticarial vasculitis.', next: 'Ask for burning wheals beyond 24 hours, joints, lungs and kidneys. ANA, urinalysis, skin biopsy.' };
  if (!c4 && !ag && !fn) return { id: 'normal', name: 'C1 inhibitor is normal', why: 'C1 inhibitor deficiency is off the table. What remains: mast cell swelling, a drug, or HAE with normal C1 inhibitor.', next: 'Look for an ACE inhibitor and try a full-dose antihistamine. With a family history and no answer to that, send a gene test (F12 and others).' };
  return { id: 'mixed', name: 'Does not fit: repeat it', why: 'One value out of line is not a diagnosis. Function falls in a sample that stood too long, and C4 can be low from an inherited C4 deficiency.', next: 'Repeat all four on a fresh sample. Two matching results are needed to confirm or exclude HAE.' };
}
export const COMP_CASES: { v: CompIn; id: CompId; story: string }[] = [
  { v: { c4: 35, ag: 28, fn: 22, c1q: 130, ageY: 9 }, id: 'type1', story: 'Girl of 9 with brown skin: belly attacks twice a year and one hand swollen for 3 days.' },
  { v: { c4: 45, ag: 160, fn: 30, c1q: 125, ageY: 16 }, id: 'type2', story: 'Boy of 16: lip swelling after dental work. The first report says "C1 inhibitor level normal".' },
  { v: { c4: 20, ag: 50, fn: 30, c1q: 35, ageY: 63 }, id: 'aae', story: 'Man of 63 with dark skin: first tongue swelling this year, spleen tip felt.' },
  { v: { c4: 140, ag: 150, fn: 130, c1q: 140, ageY: 34 }, id: 'normal', story: 'Woman of 34: eyelid swelling with itchy wheals three times a week.' },
  { v: { c4: 70, ag: 75, fn: 68, c1q: 105, ageY: 0.3 }, id: 'infant', story: 'Baby of 4 months without swelling. The father has HAE.' },
  { v: { c4: 30, ag: 150, fn: 140, c1q: 40, ageY: 29 }, id: 'consumed', story: 'Woman of 29 with dark brown skin: burning wheals that last 2 days and leave brown marks, sore wrists.' },
  { v: { c4: 130, ag: 140, fn: 55, c1q: 135, ageY: 22 }, id: 'mixed', story: 'Man of 22. The tube waited in the clinic over a hot weekend.' },
];

/* ───────────── 7. desmogleins ───────────── */
export type Tissue = 'skin' | 'mouth' | 'newborn';
/** Layers from the surface (0) to the basal layer (5). Relative amounts drawn after the compensation theory, not measured. */
export const DSG: Record<Tissue, { d1: number[]; d3: number[] }> = {
  skin: { d1: [1, 0.95, 0.85, 0.65, 0.45, 0.3], d3: [0, 0, 0, 0.35, 0.75, 1] },
  mouth: { d1: [0.18, 0.16, 0.14, 0.1, 0.06, 0.04], d3: [1, 1, 1, 1, 1, 1] },
  newborn: { d1: [0.6, 0.5, 0.4, 0.3, 0.2, 0.15], d3: [0.9, 0.9, 0.95, 1, 1, 1] },
};
export const HOLD = 0.25;
export const adhesion = (t: Tissue, a1: number, a3: number) => DSG[t].d1.map((d, i) => r2(d * (1 - clamp(a1, 0, 1)) + DSG[t].d3[i] * (1 - clamp(a3, 0, 1))));
export type DsgSplit = 'none' | 'top' | 'low';
/** The sheet tears high when only the upper layers lost their glue, just above the basal cells when the lower layers did. */
export function dsgSplit(t: Tissue, a1: number, a3: number): DsgSplit {
  const lost = adhesion(t, a1, a3).map((v) => v < HOLD);
  return lost[4] || lost[5] ? 'low' : lost.some(Boolean) ? 'top' : 'none';
}
export function dsgName(a1: boolean, a3: boolean, toxin: boolean): { name: string; body: string } {
  if (toxin && !a3) return { name: a1 ? 'Toxin on top of foliaceus' : 'Bullous impetigo or scalded skin', body: 'The toxin of Staphylococcus aureus is a protease that cuts desmoglein 1 and nothing else. The split is the same as in foliaceus, with no antibody.' };
  if ((a1 || toxin) && a3) return { name: 'Mucocutaneous pemphigus vulgaris', body: 'No partner is left to stand in. Mouth and skin both tear just above the basal layer.' };
  if (a3) return { name: 'Mucosal pemphigus vulgaris', body: 'Skin holds because desmoglein 1 stands in. The mouth has little of it and tears. This is why vulgaris often starts with months of mouth ulcers.' };
  if (a1) return { name: 'Pemphigus foliaceus', body: 'Only the upper skin has no desmoglein 3 to fall back on. The split is high, the blisters break at once, and the mouth stays clean.' };
  return { name: 'Healthy', body: 'Both glues work. Turn on an antibody.' };
}

/* ───────────── 8. blister key ───────────── */
export type BlisterId = 'pv' | 'pf' | 'pnp' | 'igap' | 'bp' | 'mmp' | 'eba' | 'liga' | 'dh' | 'bsle' | 'imp';
export interface BlisterIn { roof: '' | 'tense' | 'flaccid' | 'crust' | 'grouped' | 'pustule'; age: '' | 'child' | 'adult' | 'old'; mucosa: '' | 'none' | 'some' | 'severe'; itch: '' | 'none' | 'some' | 'fierce'; nik: '' | 'pos' | 'neg'; level: '' | 'high' | 'supra' | 'sub'; dif: '' | 'inter' | 'lineG' | 'lineA' | 'granA' | 'band' | 'none'; split: '' | 'roof' | 'floor' }
export const EMPTY_BLISTER: BlisterIn = { roof: '', age: '', mucosa: '', itch: '', nik: '', level: '', dif: '', split: '' };
type Fit = { [K in keyof BlisterIn]: Partial<Record<Exclude<BlisterIn[K], ''>, number>> };
export interface BlisterInfo { id: BlisterId; name: string; line: string; target: string; fit: Fit }
export const BLISTERS: BlisterInfo[] = [
  { id: 'pv', name: 'Pemphigus vulgaris', line: 'Mouth erosions first, then loose blisters that open and hurt.', target: 'desmoglein 3, with or without 1', fit: { roof: { flaccid: 3, crust: 1 }, age: { adult: 2, old: 1 }, mucosa: { severe: 3, some: 2 }, itch: { none: 1, some: 0 }, nik: { pos: 3 }, level: { supra: 4 }, dif: { inter: 5 }, split: {} } },
  { id: 'pf', name: 'Pemphigus foliaceus', line: 'Crusts like cornflakes on scalp, face and upper trunk. The mouth is clean.', target: 'desmoglein 1', fit: { roof: { crust: 4, flaccid: 2 }, age: { adult: 2, old: 1 }, mucosa: { none: 2 }, itch: { some: 1, none: 0 }, nik: { pos: 3 }, level: { high: 4 }, dif: { inter: 5 }, split: {} } },
  { id: 'pnp', name: 'Paraneoplastic pemphigus', line: 'Raw, crusted lips and mouth, a mixed rash, and a lymphoid tumor behind it.', target: 'plakins, desmoglein 3', fit: { roof: { flaccid: 2, tense: 1, crust: 1 }, age: { adult: 1, old: 2, child: 1 }, mucosa: { severe: 6 }, itch: { some: 1, none: 0 }, nik: { pos: 1 }, level: { supra: 4 }, dif: { inter: 4, lineG: 1 }, split: {} } },
  { id: 'igap', name: 'IgA pemphigus', line: 'Rings of loose pustules in the folds and on the trunk, itchy, clean mouth.', target: 'desmocollin 1 or desmogleins, by IgA', fit: { roof: { pustule: 4, flaccid: 1 }, age: { adult: 2, old: 1 }, mucosa: { none: 2 }, itch: { some: 1, fierce: 1 }, nik: { neg: 1 }, level: { high: 3 }, dif: { inter: 3 }, split: {} } },
  { id: 'bp', name: 'Bullous pemphigoid', line: 'An itchy older person with tense blisters on hive-like plaques.', target: 'BP180, BP230', fit: { roof: { tense: 4 }, age: { old: 3, adult: 1, child: 0 }, mucosa: { none: 2, some: 1 }, itch: { fierce: 3, some: 1 }, nik: { neg: 2 }, level: { sub: 3 }, dif: { lineG: 5 }, split: { roof: 4 } } },
  { id: 'mmp', name: 'Mucous membrane pemphigoid', line: 'Raw gums, sore eyes, scars. Little or no skin.', target: 'BP180, laminin 332', fit: { roof: { tense: 1 }, age: { old: 3, adult: 1 }, mucosa: { severe: 4, some: 1 }, itch: { none: 1 }, nik: { neg: 1 }, level: { sub: 3 }, dif: { lineG: 4, lineA: 1 }, split: { roof: 2, floor: 1 } } },
  { id: 'eba', name: 'Epidermolysis bullosa acquisita', line: 'Tense blisters over knuckles, elbows and knees after bumps, healing with scars and milia.', target: 'type VII collagen', fit: { roof: { tense: 4 }, age: { adult: 2, old: 1, child: 0 }, mucosa: { some: 1, none: 1 }, itch: { none: 2, some: 0 }, nik: { neg: 1 }, level: { sub: 3 }, dif: { lineG: 4 }, split: { floor: 5 } } },
  { id: 'liga', name: 'Linear IgA disease', line: 'New blisters around old ones like a crown. Preschool child, or an adult on vancomycin.', target: 'shed part of BP180, by IgA', fit: { roof: { tense: 4 }, age: { child: 3, adult: 1, old: 1 }, mucosa: { some: 1, none: 1, severe: 0 }, itch: { some: 1, fierce: 1 }, nik: { neg: 1 }, level: { sub: 3 }, dif: { lineA: 6 }, split: { roof: 2 } } },
  { id: 'dh', name: 'Dermatitis herpetiformis', line: 'Scratched, grouped papules on elbows, knees and buttocks. Whole blisters are rare.', target: 'epidermal transglutaminase, by IgA', fit: { roof: { grouped: 5 }, age: { adult: 2, child: 1, old: 1 }, mucosa: { none: 1 }, itch: { fierce: 4 }, nik: { neg: 1 }, level: { sub: 2 }, dif: { granA: 6 }, split: {} } },
  { id: 'bsle', name: 'Bullous lupus', line: 'Sudden tense blisters in a person who has lupus.', target: 'type VII collagen', fit: { roof: { tense: 3 }, age: { adult: 3, child: 1 }, mucosa: { some: 1, none: 0 }, itch: { some: 1, none: 1 }, nik: { neg: 1 }, level: { sub: 3 }, dif: { band: 6, lineG: 1 }, split: { floor: 4 } } },
  { id: 'imp', name: 'Bullous impetigo', line: 'A few floppy blisters, honey crust and a thin ring of scale in a well child.', target: 'desmoglein 1, cut by toxin', fit: { roof: { flaccid: 2, crust: 1 }, age: { child: 3 }, mucosa: { none: 2 }, itch: { some: 1, none: 1 }, nik: { neg: 0 }, level: { high: 3 }, dif: { none: 4 }, split: {} } },
];
export const blister = (id: BlisterId) => BLISTERS.find((b) => b.id === id) ?? BLISTERS[0];
export function rankBlisters(v: BlisterIn): { b: BlisterInfo; score: number; hit: string[]; miss: string[] }[] {
  const keys = Object.keys(EMPTY_BLISTER) as (keyof BlisterIn)[];
  return BLISTERS.map((b) => {
    let score = 0; const hit: string[] = [], miss: string[] = [];
    keys.forEach((k) => { const x = v[k]; if (!x) return; const p = (b.fit[k] as Partial<Record<string, number>>)[x]; if (p === undefined) { score -= k === 'dif' || k === 'split' || k === 'level' ? 4 : 2; miss.push(k); } else { score += p; if (p > 0) hit.push(k); } });
    return { b, score, hit, miss };
  }).sort((a, c) => c.score - a.score);
}
export const BLISTER_CASES: { story: string; v: BlisterIn; id: BlisterId; teach: string }[] = [
  { id: 'pv', story: 'Woman of 46 with olive skin. Four months of mouth ulcers treated as thrush, now loose blisters on the chest that open and hurt.', v: { roof: 'flaccid', age: 'adult', mucosa: 'severe', itch: 'none', nik: 'pos', level: 'supra', dif: 'inter', split: '' }, teach: 'Mouth first, loose, painful, positive Nikolsky: desmoglein 3, and now desmoglein 1 as well.' },
  { id: 'bp', story: 'Man of 81 with dark brown skin and Parkinson disease, on linagliptin. A year of itch, now tense blisters on thighs and belly over violet-brown plaques.', v: { roof: 'tense', age: 'old', mucosa: 'none', itch: 'fierce', nik: 'neg', level: 'sub', dif: 'lineG', split: 'roof' }, teach: 'Old age, itch, neurologic disease and a gliptin. Linear IgG on the roof.' },
  { id: 'liga', story: 'Girl of 4 with brown skin. Rings of tense blisters around older ones on the lower belly and thighs, itchy, well.', v: { roof: 'tense', age: 'child', mucosa: 'none', itch: 'some', nik: 'neg', level: 'sub', dif: 'lineA', split: 'roof' }, teach: 'Preschool child, blisters around blisters: linear IgA. Check G6PD, then dapsone.' },
  { id: 'dh', story: 'Man of 38 with light skin. Two years of maddening itch on elbows, knees and buttocks. Only scratched papules in groups are left.', v: { roof: 'grouped', age: 'adult', mucosa: 'none', itch: 'fierce', nik: 'neg', level: 'sub', dif: 'granA', split: '' }, teach: 'Extensor, grouped, scratched away. Granular IgA in the papillae is the test.' },
  { id: 'pf', story: 'Man of 52 with dark skin. Moist, flaky crusts on scalp, face and upper back, first called seborrheic dermatitis. The mouth is clean.', v: { roof: 'crust', age: 'adult', mucosa: 'none', itch: 'some', nik: 'pos', level: 'high', dif: 'inter', split: '' }, teach: 'High split, clean mouth: desmoglein 1 alone.' },
  { id: 'eba', story: 'Woman of 44 with brown skin and Crohn disease. Blisters over knuckles and knees after small knocks, milia in the scars.', v: { roof: 'tense', age: 'adult', mucosa: 'none', itch: 'none', nik: 'neg', level: 'sub', dif: 'lineG', split: 'floor' }, teach: 'Trauma sites, scars, milia, Crohn disease and IgG on the floor: type VII collagen.' },
  { id: 'mmp', story: 'Woman of 70 with light skin. Raw, bleeding gums for a year and gritty eyes with a new band between lid and eyeball. Hardly any skin blisters.', v: { roof: '', age: 'old', mucosa: 'severe', itch: 'none', nik: 'neg', level: 'sub', dif: 'lineG', split: 'floor' }, teach: 'Mucosa first, with scars. IgG on the floor raises laminin 332: look for a cancer. The eyes need an ophthalmologist now.' },
  { id: 'imp', story: 'Boy of 3 with very dark skin. Three floppy blisters on the trunk since Friday, one now a shiny ring with a honey crust. No fever.', v: { roof: 'flaccid', age: 'child', mucosa: 'none', itch: 'none', nik: '', level: 'high', dif: 'none', split: '' }, teach: 'A few local blisters in a well child: toxin, not antibody. Swab and treat, no immunofluorescence needed.' },
  { id: 'bsle', story: 'Woman of 24 with dark brown skin and lupus nephritis. Within a week, tense blisters on neck, shoulders and lips.', v: { roof: 'tense', age: 'adult', mucosa: 'some', itch: 'some', nik: 'neg', level: 'sub', dif: 'band', split: 'floor' }, teach: 'Several immunoglobulins in a grainy band, plus IgG on the floor of the split, in a patient with lupus.' },
  { id: 'pnp', story: 'Man of 66 with chronic lymphocytic leukemia. Lips and tongue are one bloody crust; lichen-like and blistering spots on trunk and palms.', v: { roof: 'flaccid', age: 'old', mucosa: 'severe', itch: 'some', nik: 'pos', level: 'supra', dif: 'inter', split: '' }, teach: 'The worst mouth of all plus a lymphoid tumor. Send rat bladder immunofluorescence and watch the lungs.' },
  { id: 'igap', story: 'Woman of 50 with light brown skin. Itchy rings of small loose pustules in armpits and groin folds. Cultures are sterile.', v: { roof: 'pustule', age: 'adult', mucosa: 'none', itch: 'some', nik: 'neg', level: 'high', dif: 'inter', split: '' }, teach: 'Pustules in rings and IgA, not IgG, between the cells.' },
];

/* ───────────── 9. pemphigus care ───────────── */
export const addDays = (iso: string, d: number) => { const t = new Date(`${iso}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };
export const addMonths = (iso: string, m: number) => { const t = new Date(`${iso}T00:00:00Z`); const day = t.getUTCDate(); t.setUTCDate(1); t.setUTCMonth(t.getUTCMonth() + m); const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); t.setUTCDate(Math.min(day, last)); return t.toISOString().slice(0, 10); };
export const weekStart = (w: number) => addDays('2027-01-04', (Math.round(clamp(w, 1, 40)) - 1) * 7);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
export function rituxPlan(start: string): { date: string; what: string; dose: string; note: string }[] {
  return [
    { date: addDays(start, -28), what: 'Vaccines done', dose: '', note: 'Non-live vaccines at least 4 weeks before (label); 2 to 4 weeks before if the disease presses (German guideline 2026). No live vaccines from here on.' },
    { date: start, what: 'Infusion 1', dose: '1,000 mg IV', note: 'HBsAg and anti-HBc known. Methylprednisolone 100 mg IV 30 minutes before, plus acetaminophen and an antihistamine.' },
    { date: addDays(start, 14), what: 'Infusion 2', dose: '1,000 mg IV', note: 'Two weeks later, same premedication.' },
    { date: addMonths(start, 12), what: 'Maintenance 1', dose: '500 mg IV', note: 'Month 12 (label). Never sooner than 16 weeks after the last infusion.' },
    { date: addMonths(start, 18), what: 'Maintenance 2', dose: '500 mg IV', note: 'Month 18. The label goes on every 6 months or by course; the French trial stopped here in patients who were clear.' },
  ];
}
/** Prednisone plan of the French first-line trial: 0.5 mg/kg over 3 months (moderate) or 1 mg/kg over 6 months (severe), drawn as an even taper in half-month steps. */
export function predTaper(kg: number, severe: boolean): { start: number; months: number; steps: { month: number; mg: number }[]; total: number } {
  const w = clamp(kg, 30, 160); const start = Math.round((w * (severe ? 1 : 0.5)) / 2.5) * 2.5; const months = severe ? 6 : 3; const n = months * 2;
  const steps = Array.from({ length: n + 1 }, (_, i) => ({ month: i / 2, mg: Math.round((start * (1 - i / n)) / 2.5) * 2.5 }));
  return { start, months, steps, total: Math.round(steps.slice(0, n).reduce((a, s) => a + s.mg * 15.2, 0)) };
}
export const pdaiBand = (p: number) => (clamp(p, 0, 250) <= 15 ? 'mild' : 'moderate to severe');

/* ───────────── 10. immunofluorescence ───────────── */
export type Chan = 'IgG' | 'IgA' | 'IgM' | 'C3';
export type Pat = 'dark' | 'inter' | 'linear' | 'tips' | 'band';
export const PAT_NAME: Record<Pat, string> = { dark: 'nothing', inter: 'a net between the cells', linear: 'a smooth line at the junction', tips: 'grains in the tips of the papillae', band: 'a grainy band along the whole junction' };
export type DifId = 'pemphigus' | 'igap' | 'bp' | 'eba' | 'liga' | 'dh' | 'lupus' | 'neg' | 'pnp';
export interface DifCase { id: DifId; name: string; ch: Record<Chan, Pat>; split: 'roof' | 'floor' | 'none'; serr: 'n' | 'u' | ''; why: string }
export const DIF_CASES: DifCase[] = [
  { id: 'bp', name: 'Bullous pemphigoid', ch: { IgG: 'linear', IgA: 'dark', IgM: 'dark', C3: 'linear' }, split: 'roof', serr: 'n', why: 'Linear IgG and C3, and the serum antibody sits on the roof of salt-split skin, where BP180 and BP230 stay.' },
  { id: 'eba', name: 'Epidermolysis bullosa acquisita', ch: { IgG: 'linear', IgA: 'dark', IgM: 'dark', C3: 'linear' }, split: 'floor', serr: 'u', why: 'The same line as pemphigoid. The floor of the split and the u-shaped teeth give type VII collagen away.' },
  { id: 'liga', name: 'Linear IgA disease', ch: { IgG: 'dark', IgA: 'linear', IgM: 'dark', C3: 'dark' }, split: 'roof', serr: 'n', why: 'The line is there, but only in the IgA channel. Look at the age, and ask about vancomycin.' },
  { id: 'dh', name: 'Dermatitis herpetiformis', ch: { IgG: 'dark', IgA: 'tips', IgM: 'dark', C3: 'dark' }, split: 'none', serr: '', why: 'IgA grains heaped in the papillary tips. This is celiac disease showing in the skin.' },
  { id: 'pemphigus', name: 'Pemphigus vulgaris or foliaceus', ch: { IgG: 'inter', IgA: 'dark', IgM: 'dark', C3: 'inter' }, split: 'none', serr: '', why: 'IgG and C3 outline every keratinocyte. ELISA for desmoglein 1 and 3 tells which pemphigus it is.' },
  { id: 'igap', name: 'IgA pemphigus', ch: { IgG: 'dark', IgA: 'inter', IgM: 'dark', C3: 'dark' }, split: 'none', serr: '', why: 'The net of pemphigus, in the IgA channel only.' },
  { id: 'lupus', name: 'Lupus band', ch: { IgG: 'band', IgA: 'band', IgM: 'band', C3: 'band' }, split: 'none', serr: '', why: 'Several immunoglobulins at once, grainy, along the whole junction. With blisters: bullous lupus.' },
  { id: 'pnp', name: 'Paraneoplastic pemphigus', ch: { IgG: 'inter', IgA: 'dark', IgM: 'dark', C3: 'linear' }, split: 'none', serr: '', why: 'Two sites light up: between the cells and at the junction. Next: rat bladder and a search for a lymphoid tumor.' },
  { id: 'neg', name: 'No immune deposits', ch: { IgG: 'dark', IgA: 'dark', IgM: 'dark', C3: 'dark' }, split: 'none', serr: '', why: 'Dark in every channel: impetigo, friction, a burn, SJS/TEN, or a good disease spoiled by a bad sample (blister floor, formalin).' },
];
export function readDif(ch: Record<Chan, Pat>, split: 'roof' | 'floor' | 'none'): DifId {
  const v = Object.values(ch);
  if (v.every((x) => x === 'dark')) return 'neg';
  if (v.filter((x) => x === 'band').length >= 2) return 'lupus';
  if (ch.IgA === 'tips') return 'dh';
  if (v.includes('inter')) return v.includes('linear') ? 'pnp' : ch.IgG === 'inter' ? 'pemphigus' : 'igap';
  if (ch.IgA === 'linear' && ch.IgG === 'dark') return 'liga';
  return split === 'floor' ? 'eba' : 'bp';
}

/* ───────────── 11. pemphigoid care ───────────── */
export const bpBand = (bsa: number) => { const b = clamp(bsa, 0, 100); return b < 10 ? 'mild' : b <= 30 ? 'moderate' : 'severe'; };
export function bpDoses(kg: number, grams: number): { tubesWeek: number; pred: number } {
  return { tubesWeek: r1((clamp(grams, 10, 40) * 7) / 60), pred: Math.round((clamp(kg, 30, 160) * 0.5) / 2.5) * 2.5 };
}
export type BpOpt = 'clob' | 'pred' | 'doxy' | 'dup';
export const BP_TRIAL: Record<BpOpt, { name: string; trial: string; good: number; goodText: string; bad: number | null; badText: string }> = {
  clob: { name: 'Clobetasol cream, whole body', trial: 'French trial 2002, extensive disease, 40 g a day', good: 99, goodText: 'controlled at 3 weeks', bad: 29, badText: 'had a severe complication. 76 of 100 were alive at 1 year.' },
  pred: { name: 'Prednisone by mouth', trial: 'French trial 2002, extensive disease, 1 mg/kg a day', good: 91, goodText: 'controlled at 3 weeks', bad: 54, badText: 'had a severe complication. 58 of 100 were alive at 1 year.' },
  doxy: { name: 'Doxycycline', trial: 'BLISTER 2017, 200 mg a day', good: 74, goodText: 'had 3 blisters or fewer at 6 weeks (91 with prednisolone 0.5 mg/kg)', bad: 18, badText: 'had a severe drug-related event within a year (36 with prednisolone)' },
  dup: { name: 'Dupilumab with a steroid taper', trial: 'ADEPT 2025, FDA analysis', good: 18, goodText: 'were in lasting remission off steroid at week 36 (6 with placebo)', bad: null, badText: 'Median steroid used: 2.8 g against 4.1 g with placebo.' },
};

/* ───────────── 12. dapsone and gluten ───────────── */
export interface DhIn { dapsone: number; stopMonth: number; diet: boolean; g6pd: boolean }
export interface DhPoint { m: number; itch: number; hb: number; gut: number }
/** Teaching model. Anchors: relief in days with dapsone, diet works over months (mean 2 years to clear), hemoglobin falls 1 to 2 g/dL. */
export function dhCurve(v: DhIn, months = 36): DhPoint[] {
  const d = clamp(v.dapsone, 0, 150), stop = clamp(v.stopMonth, 1, months); const out: DhPoint[] = [];
  for (let i = 0; i <= months * 4; i++) {
    const m = i / 4; const on = d > 0 && m > 0 && m <= stop; const since = d > 0 && m > stop ? m - stop : -1;
    const skin = v.diet ? clamp(1 - (m / 24) ** 0.9, 0.04, 1) : 1; const itch = 10 * skin * (on ? Math.exp(-d / 35) : 1);
    const full = 1.5 * (d / 100) * (v.g6pd ? 3 : 1); const drop = on ? full * clamp(m, 0, 1) : since >= 0 ? full * clamp(1 - since / 2, 0, 1) : 0;
    out.push({ m, itch: r2(itch), hb: r2(Math.max(6, 14 - drop)), gut: r2(v.diet ? 100 * (1 - Math.exp(-m / 9)) : 0) });
  }
  return out;
}
/** Months after the first dapsone tablet when a blood count is due (label): weekly for a month, monthly for six months, then every six months. */
export const dapsoneCounts = (months: number) => [0.25, 0.5, 0.75, 1, 2, 3, 4, 5, 6, 7, 13, 19, 25, 31].filter((m) => m <= months);

const week = (wheals: Four, itch: Four): DayScore[] => Array.from({ length: 7 }, () => ({ wheals, itch }));
export const TESTS: SelfTest[] = [
  ['ub UAS7 of 7 days at 2 + 2', uas7(week(2, 2)), 28, 0],
  ['ub UAS7 maximum', uas7(week(3, 3)), 42, 0],
  ['ub UAS7 16 starts moderate', uasBand(16).lo, 16, 0],
  ['ub epinephrine 18 kg child mg', epiDose(18, false).mg, 0.18, 1e-9],
  ['ub epinephrine 44 kg child capped', epiDose(44, false).mg, 0.3, 1e-9],
  ['ub epinephrine 80 kg adult capped', epiDose(80, true).mg, 0.5, 1e-9],
  ['ub low systolic at 4 years', lowSystolic(4), 78, 0],
  ['ub rituximab second dose after 14 days', daysBetween('2027-03-01', rituxPlan('2027-03-01')[2].date), 14, 0],
  ['ub rituximab month 12 (366 days across the leap day)', daysBetween('2027-03-01', rituxPlan('2027-03-01')[3].date), 366, 0],
  ['ub month end clamps to 28 February', daysBetween('2027-02-28', addMonths('2027-01-31', 1)), 0, 0],
  ['ub prednisone 0.5 mg/kg at 70 kg', bpDoses(70, 40).pred, 35, 0],
  ['ub prednisone 1 mg/kg at 62 kg rounds to 62.5', predTaper(62, true).start, 62.5, 0],
  ['ub clobetasol 40 g a day in 60 g tubes a week', bpDoses(70, 40).tubesWeek, 4.7, 0.001],
  ['ub anti-Dsg3 alone spares adult skin', dsgSplit('skin', 0, 1) === 'none' ? 1 : 0, 1, 0],
  ['ub anti-Dsg3 alone tears the mouth', dsgSplit('mouth', 0, 1) === 'low' ? 1 : 0, 1, 0],
  ['ub anti-Dsg1 alone tears skin high', dsgSplit('skin', 1, 0) === 'top' ? 1 : 0, 1, 0],
  ['ub both tear skin low', dsgSplit('skin', 1, 1) === 'low' ? 1 : 0, 1, 0],
  ['ub foliaceus antibody spares the newborn', dsgSplit('newborn', 1, 0) === 'none' ? 1 : 0, 1, 0],
  ['ub vulgaris antibody tears newborn skin', dsgSplit('newborn', 0, 1) === 'low' ? 1 : 0, 1, 0],
  ['ub every DIF case reads back as itself', DIF_CASES.filter((c) => readDif(c.ch, c.split) === c.id).length, DIF_CASES.length, 0],
  ['ub every blister case ranks first', BLISTER_CASES.filter((c) => rankBlisters(c.v)[0].b.id === c.id).length, BLISTER_CASES.length, 0],
  ['ub every complement case reads right', COMP_CASES.filter((c) => readComplement(c.v).id === c.id).length, COMP_CASES.length, 0],
  ['ub circled hive is gone at 24 h', circleHolds('urticaria', 24) ? 1 : 0, 0, 0],
  ['ub circled vasculitis stays at 48 h', circleHolds('vasculitis', 48) ? 1 : 0, 1, 0],
];
