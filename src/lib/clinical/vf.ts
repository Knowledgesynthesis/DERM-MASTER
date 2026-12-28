import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
export type Tone4 = 'ok' | 'warn' | 'stop' | 'info';
const r1 = (v: number) => Math.round(v * 10) / 10;
const r0 = (v: number) => Math.round(v);

/* ───────────── shingles: rash by day, precautions, plan ───────────── */
export type Zone = 'V1' | 'V2' | 'V3' | 'ear' | 'neck' | 'arm' | 'trunk' | 'leg' | 'sacral';
export interface ZDay { phase: string; base: number; papule: number; vesicle: number; pustule: number; crust: number; mark: number; pain: string; contagious: boolean }
const ramp = (d: number, a: number, b: number) => clamp((d - a) / Math.max(0.01, b - a), 0, 1);
/** Share of the group (0 to 1) in each stage. Day 0 is the first spot. */
export function zosterDay(day: number): ZDay {
  const d = clamp(day, -3, 35);
  const papule = d < 0 ? 0 : 1 - ramp(d, 0.5, 2);
  const crust = ramp(d, 6, 10) * (1 - ramp(d, 15, 26));
  const pustule = ramp(d, 3.5, 5.5) * (1 - ramp(d, 6, 10));
  const vesicle = ramp(d, 0.5, 2) * (1 - ramp(d, 3.5, 5.5));
  const base = d < 0 ? 0 : ramp(d, 0, 1) * (1 - 0.9 * ramp(d, 10, 26));
  const mark = ramp(d, 12, 26);
  const phase = d < 0 ? 'Pain, no rash' : d < 1.2 ? 'Papules on an inflamed base' : d < 4.5 ? 'Grouped clear vesicles' : d < 7 ? 'Cloudy pustules' : d < 15 ? 'Crusts' : d < 26 ? 'Crusts fall' : 'Healed, a mark stays';
  const pain = d < 0 ? 'Burning, tingling or aching for 2 to 3 days before the rash' : d < 28 ? 'Acute pain' : 'Pain still here after day 90 is postherpetic neuralgia';
  return { phase, base, papule, vesicle, pustule, crust, mark, pain, contagious: d >= 0 && d < 10 };
}
export function zosterPrecautions(immuno: boolean, disseminated: boolean): { title: string; body: string; tone: Tone4 } {
  if (disseminated) return { tone: 'stop', title: 'Airborne and contact precautions', body: 'Spots outside the first and the neighboring dermatomes: treat it like chickenpox. Closed room with negative pressure, gown and gloves, until every lesion is dry and crusted.' };
  if (immuno) return { tone: 'warn', title: 'Airborne and contact until dissemination is ruled out', body: 'Weak immunity and one dermatome: start wide. Once spread is excluded, standard precautions with the rash covered.' };
  return { tone: 'ok', title: 'Standard precautions, rash covered', body: 'One dermatome and normal immunity: cover it until dry and crusted. It gives chickenpox, not shingles, to someone who is not immune.' };
}
/** Shown when the learner taps a zone. */
export function zosterAlarm(z: Zone): { title: string; body: string; tone: Tone4 } | null {
  if (z === 'V1') return { tone: 'stop', title: 'Eye alarm: V1', body: 'Look at the tip and side of the nose. A vesicle there (Hutchinson sign) means the nasociliary branch, which also serves the eye. Up to 30% with eye disease have no such sign, so any V1 rash with a red, sore or blurred eye needs an eye exam the same day.' };
  if (z === 'ear') return { tone: 'stop', title: 'Ear alarm: Ramsay Hunt', body: 'Vesicles in the ear or mouth plus a weak face on that side. Test the face, hearing and balance. Antiviral plus prednisone, best within 7 days.' };
  if (z === 'sacral') return { tone: 'warn', title: 'Shingles or herpes simplex?', body: 'Grouped vesicles on buttock or genital skin that come back in the same place are more often herpes simplex. Swab a fresh vesicle for PCR of both viruses.' };
  return null;
}
export function zosterWindow(day: number, immuno: boolean, zone: Zone): { title: string; body: string; tone: Tone4 } {
  if (day < 0) return { tone: 'info', title: 'No rash yet', body: 'One-sided burning in a band. Look again tomorrow and tell the patient to call with the first spot.' };
  if (day <= 3) return { tone: 'ok', title: 'Inside the 72 hour window: treat now', body: 'Valacyclovir 1 g three times a day for 7 days in adults with normal kidneys.' };
  if (immuno || zone === 'V1' || zone === 'ear') return { tone: 'stop', title: 'Past 72 hours, but treat anyway', body: 'Eye, ear and weak immunity are reasons to treat at any time while lesions are active.' };
  if (day < 7) return { tone: 'warn', title: 'Past 72 hours', body: 'Treat if new vesicles are still coming. Benefit is best proven inside 72 hours.' };
  return { tone: 'info', title: 'Antiviral has little left to stop', body: 'Everything is crusting. Treat pain, keep it clean, and plan the vaccine for after the rash.' };
}

/* ───────────── herpes simplex: sleep, travel, shed ───────────── */
export type HsvPlan = 'none' | 'episodic' | 'suppress';
/** A year of outbreaks: start days, repeatable. Suppression removes 75% (guideline range 70 to 80%). */
export function hsvYear(perYear: number, plan: HsvPlan, seed = 5): { start: number; len: number; cut: boolean }[] {
  const n = Math.round(clamp(perYear, 0, 12));
  return Array.from({ length: n }, (_, i) => {
    const jitter = (((i * 37 + seed * 11) % 17) / 17 - 0.5) * 18;
    const start = clamp(((i + 0.5) / Math.max(1, n)) * 365 + jitter, 1, 354);
    const kept = Math.floor((i + 1) * 0.25 + 0.5) > Math.floor(i * 0.25 + 0.5);
    return { start, len: plan === 'episodic' ? 6 : 8, cut: plan === 'suppress' && !kept };
  });
}
export const suppressed = (perYear: number, cut: number) => r1(clamp(perYear, 0, 12) * (1 - clamp(cut, 0, 1)));
/** Where the virus is, 0 = ganglion, 1 = skin, by day after a trigger. */
export function hsvTravel(day: number): { pos: number; phase: string; skin: 'none' | 'tingle' | 'vesicle' | 'ulcer' | 'crust' | 'healed'; note: string } {
  const d = clamp(day, 0, 14);
  if (d < 0.5) return { pos: 0, phase: 'Latent', skin: 'none', note: 'The viral DNA sits in the nerve cell and makes no virus. No drug on the market reaches it here.' };
  if (d < 2) return { pos: ramp(d, 0.5, 2), phase: 'Traveling down the nerve', skin: 'none', note: 'Fever, sun, stress, cold, injury or weak immunity woke it. Nothing shows yet.' };
  if (d < 3) return { pos: 1, phase: 'Prodrome', skin: 'tingle', note: 'Tingling or burning at the usual spot. The virus copies itself in skin: the best moment for the first dose.' };
  if (d < 5) return { pos: 1, phase: 'Vesicles', skin: 'vesicle', note: 'Grouped vesicles on an inflamed base, full of virus. PCR is easiest now.' };
  if (d < 7) return { pos: 1, phase: 'Erosion', skin: 'ulcer', note: 'Vesicles merge and open. Edges look scalloped.' };
  if (d < 11) return { pos: 1, phase: 'Crust', skin: 'crust', note: 'Dries and crusts. Contact sport stays off until every spot is a firm, dry crust.' };
  return { pos: 0, phase: 'Back to sleep', skin: 'healed', note: 'No scar. The skin can still shed virus now and then without a sore.' };
}

/* ───────────── antiviral doses ───────────── */
export type AvAgent = 'valacyclovir' | 'acyclovir' | 'famciclovir' | 'iv';
export type AvUse = 'zoster' | 'coldsore' | 'genital1' | 'genitalR' | 'suppress' | 'gingivo' | 'varicella';
export interface AvOut { ok: boolean; dose: string; mg: number; perDay: number; days: number; why: string; tone: Tone4 }
const av = (dose: string, mg: number, perDay: number, days: number, why: string, tone: Tone4 = 'ok'): AvOut => ({ ok: true, dose, mg, perDay, days, why, tone });
const no = (dose: string, why: string, tone: Tone4 = 'warn'): AvOut => ({ ok: false, dose, mg: 0, perDay: 0, days: 0, why, tone });
/** mg per dose for an oral weight-based dose, capped. */
export const mgKg = (kg: number, per: number, max = 1e9) => Math.min(max, r0(clamp(kg, 0, 300) * per));
export function antiviral(agent: AvAgent, use: AvUse, age: number, kg: number, crcl: number): AvOut {
  const adult = age >= 18; const k = clamp(crcl, 0, 200);
  if (agent === 'iv') {
    if (use === 'gingivo' || use === 'coldsore' || use === 'suppress' || use === 'genitalR') return no('Not an IV indication in a well patient', 'The vein is for weak immunity, spread beyond one area, or a patient who cannot drink. Then use the shingles or severe herpes dose.', 'info');
    const child = age < 12; const zv = use !== 'genital1'; const per = zv ? (child ? 20 : 10) : child ? 10 : 5; const full = mgKg(kg, per);
    const lab = zv ? 'shingles, weak immunity' : 'mucocutaneous HSV, weak immunity';
    const mg = k < 10 ? r0(full / 2) : full; const every = k > 50 ? 8 : k >= 25 ? 12 : 24;
    return av(`${mg} mg IV over 1 hour, every ${every} hours, 7 days`, mg, 24 / every, 7, `Label for ${lab}: ${per} mg/kg ${child ? 'under 12 years' : 'from 12 years'}${every > 8 ? `, spaced out for the kidneys${k < 10 ? ' and halved' : ''}` : ' every 8 hours'}. Give fluids: a fast infusion crystallizes in the kidney. In obesity use ideal weight.${use === 'varicella' ? ' Chickenpox in weak immunity takes the same dose.' : ''}`, every > 8 ? 'warn' : 'ok');
  }
  if (agent === 'famciclovir') {
    if (!adult) return no('Not for this age', 'The label has no dose that works under 18 years. Use acyclovir or valacyclovir.');
    if (use === 'zoster') return k >= 60 ? av('500 mg every 8 hours, 7 days', 500, 3, 7, 'Label dose for shingles.') : k >= 40 ? av('500 mg every 12 hours, 7 days', 500, 2, 7, 'Clearance 40 to 59.', 'warn') : k >= 20 ? av('500 mg every 24 hours, 7 days', 500, 1, 7, 'Clearance 20 to 39.', 'warn') : av('250 mg every 24 hours, 7 days', 250, 1, 7, 'Clearance under 20. On dialysis: 250 mg after each session.', 'warn');
    if (use === 'coldsore') { const mg = k >= 60 ? 1500 : k >= 40 ? 750 : k >= 20 ? 500 : 250; return av(`${mg} mg once`, mg, 1, 1, 'One dose at the first tingle.', mg < 1500 ? 'warn' : 'ok'); }
    if (use === 'genitalR') return k >= 60 ? av('1 g twice, 12 hours apart', 1000, 2, 1, 'One day only, started within a day of the first sign.') : k >= 40 ? av('500 mg twice, 12 hours apart', 500, 2, 1, 'Clearance 40 to 59.', 'warn') : av(`${k >= 20 ? 500 : 250} mg once`, k >= 20 ? 500 : 250, 1, 1, 'Clearance under 40.', 'warn');
    if (use === 'suppress') return k >= 40 ? av('250 mg twice a day', 250, 2, 365, 'Daily suppression. Review once a year.') : av(k >= 20 ? '125 mg every 12 hours' : '125 mg every 24 hours', 125, k >= 20 ? 2 : 1, 365, 'Reduced for the kidneys.', 'warn');
    if (use === 'genital1') return k >= 60 ? av('250 mg three times a day, 7 to 10 days', 250, 3, 10, 'CDC regimen for a first episode.') : no('Kidney dose not in the label for this use', 'Choose valacyclovir, whose label has a table for the first episode.');
    return no('Not used for this', 'No trial or label dose. Use acyclovir.');
  }
  if (agent === 'valacyclovir') {
    if (use === 'zoster') return !adult ? no('No label dose for shingles under 18', 'Oral acyclovir by weight, or IV in weak immunity.') : k >= 50 ? av('1 g every 8 hours, 7 days', 1000, 3, 7, 'Label dose for shingles. Three doses a day instead of five.') : k >= 30 ? av('1 g every 12 hours, 7 days', 1000, 2, 7, 'Clearance 30 to 49.', 'warn') : k >= 10 ? av('1 g every 24 hours, 7 days', 1000, 1, 7, 'Clearance 10 to 29.', 'warn') : av('500 mg every 24 hours, 7 days', 500, 1, 7, 'Clearance under 10.', 'warn');
    if (use === 'coldsore') { if (age < 12) return no('Label starts at 12 years', 'Most childhood cold sores need nothing. Oral acyclovir if severe.'); const [mg, n] = k >= 50 ? [2000, 2] : k >= 30 ? [1000, 2] : k >= 10 ? [500, 2] : [500, 1]; return av(`${mg / 1000 >= 1 ? `${mg / 1000} g` : `${mg} mg`}${n === 2 ? ' twice, 12 hours apart' : ' once'}`, mg, n, 1, 'One day only, at the first tingle.', k < 50 ? 'warn' : 'ok'); }
    if (use === 'varicella') { if (age < 2 || age >= 18) return no('Label covers 2 to under 18 years', 'Adults: acyclovir 800 mg four times a day for 5 days, best on day 1.'); if (k < 50) return no('Label has no kidney dose under 18', 'Ask nephrology or pharmacy.'); const mg = mgKg(kg, 20, 1000); return av(`${mg} mg three times a day, 5 days`, mg, 3, 5, '20 mg/kg, at most 1 g a dose, started within 24 hours of the rash.'); }
    if (use === 'gingivo') return no('Not studied for this', 'The trial in children used acyclovir suspension.');
    if (age < 12) return no('Not at this age', 'Weigh, use acyclovir and ask infectious disease.');
    if (use === 'genital1') return k >= 30 ? av('1 g twice a day, 7 to 10 days', 1000, 2, 10, 'First episode.') : k >= 10 ? av('1 g once a day, 7 to 10 days', 1000, 1, 10, 'Clearance 10 to 29.', 'warn') : av('500 mg once a day, 7 to 10 days', 500, 1, 10, 'Clearance under 10.', 'warn');
    if (use === 'genitalR') return k >= 30 ? av('500 mg twice a day, 3 days', 500, 2, 3, 'Start in the prodrome or within a day of the first sore.') : av('500 mg once a day, 3 days', 500, 1, 3, 'Clearance under 30.', 'warn');
    return k >= 30 ? av('500 mg or 1 g once a day', 500, 1, 365, 'Cuts recurrences by 70 to 80%. 500 mg works less well with 10 or more a year.') : av('500 mg once a day', 500, 1, 365, 'Clearance under 30: stay at 500 mg and ask pharmacy.', 'warn');
  }
  if (use === 'gingivo') { if (age >= 12) return no('The trial covered ages 1 to 6', 'Teenagers and adults: use a first-episode regimen.'); if (k < 25) return no('Kidney dose needed', 'The label spaces doses out under a clearance of 25. Ask pharmacy.'); const mg = mgKg(kg, 15, 200); return av(`${mg} mg five times a day, 7 days`, mg, 5, 7, '15 mg/kg a dose (200 mg cap used here), started within 72 hours: mouth sores 4 days instead of 10.'); }
  if (use === 'varicella') { if (age < 2) return no('Label starts at 2 years', 'Under 2 or unwell: call infectious disease.'); if (k < 25) return no('Kidney dose needed', 'Label: 800 mg every 8 hours at 10 to 25, every 12 hours below 10, in adults.'); const mg = kg > 40 ? 800 : mgKg(kg, 20, 800); return av(`${mg} mg four times a day, 5 days`, mg, 4, 5, '20 mg/kg, 800 mg over 40 kg, started within 24 hours.'); }
  if (use === 'zoster') { if (age < 12) { if (k < 25) return no('Kidney dose needed', 'Ask pharmacy.'); const mg = kg > 40 ? 800 : mgKg(kg, 20, 800); return av(`${mg} mg four times a day, 5 days`, mg, 4, 5, 'No child label for shingles: this is the chickenpox dose, 20 mg/kg. Most healthy children do well without it. Weak immunity: IV.', 'info'); } return k >= 25 ? av('800 mg five times a day, 7 to 10 days', 800, 5, 7, 'Label dose for shingles.') : k >= 10 ? av('800 mg every 8 hours, 7 to 10 days', 800, 3, 7, 'Clearance 10 to 24.', 'warn') : av('800 mg every 12 hours, 7 to 10 days', 800, 2, 7, 'Clearance under 10.', 'warn'); }
  if (age < 12) return no('Not at this age', 'Ask infectious disease for a weight-based plan.');
  if (k < 25) return no('Kidney dose needed', 'This tool holds the label table for shingles only. Look up the regimen, or use the valacyclovir table.');
  if (use === 'coldsore') return av('400 mg three times a day, 5 days', 400, 3, 5, 'Start at the first tingle.');
  if (use === 'genital1') return av('400 mg three times a day, 7 to 10 days', 400, 3, 10, 'First episode.');
  if (use === 'genitalR') return av('800 mg three times a day, 2 days', 800, 3, 2, 'Or 800 mg twice a day for 5 days.');
  return av('400 mg twice a day', 400, 2, 365, 'Cuts recurrences by 70 to 80%. The cheapest option.');
}

/* ───────────── warts ───────────── */
export type WartSite = 'all' | 'common' | 'plantar';
export type WartArm = 'wait' | 'sa' | 'cryo';
/** CMAJ 2010 trial: cure at 13 weeks, percent, with counts where printed. */
export const WART: Record<WartSite, Record<WartArm, { pct: number; n?: string }>> = {
  all: { wait: { pct: 16 }, sa: { pct: 24 }, cryo: { pct: 39 } },
  common: { wait: { pct: 8, n: '3/38' }, sa: { pct: 15, n: '6/39' }, cryo: { pct: 49, n: '19/39' } },
  plantar: { wait: { pct: 23, n: '10/44' }, sa: { pct: 33, n: '14/43' }, cryo: { pct: 30, n: '11/37' } },
};
/** Number needed to treat from two percentages; null when there is no gain. */
export const nnt = (treated: number, control: number) => (treated - control > 0 ? Math.ceil(100 / (treated - control)) : null);
/** Share of children free of warts after m months with no treatment: half at 12 months (Bruggink 2013). */
export const wartNatural = (m: number) => 1 - Math.pow(0.5, clamp(m, 0, 60) / 12);

/* ───────────── molluscum ───────────── */
/** Share still with bumps at month m: Weibull through the two printed points, 30% at 18 and 13% at 24 months. */
export const molluscumLeft = (m: number) => Math.exp(-Math.pow(clamp(m, 0, 60) / 16.27, 1.834));
/** One child's count of bumps, drawn to rise, turn inflamed and fall away at `end` months. */
export function molluscumCount(m: number, end: number, peak = 28) {
  const e = clamp(end, 3, 40), t = clamp(m, 0, 60) / e; const flare = 1 - clamp(3.6 / e, 0.15, 0.7);
  const count = t >= 1 ? 0 : t < flare ? 2 + (peak - 2) * Math.pow(t / flare, 1.3) : peak * (1 - (t - flare) / (1 - flare));
  return { count: Math.max(0, Math.round(count)), inflamed: t >= flare && t < 1, flareAt: r1(flare * e) };
}
export interface MollIn { ageY: number; eyelid: boolean; eczema: boolean; immune: boolean; bother: boolean; genitalAdult: boolean }
export function molluscumPlan(i: MollIn): { title: string; tone: Tone4; lines: string[] } {
  const lines: string[] = [];
  let title = 'Waiting is a sound plan'; let tone: Tone4 = 'ok';
  if (i.bother) { title = 'Treat: the child or family wants them gone'; tone = 'info'; if (i.ageY >= 2) lines.push('Cantharidin 0.7% in the office every 3 weeks, from 2 years: clear at 12 weeks 46 and 54% against 18 and 13% with vehicle. It blisters on purpose. Wash off at 24 hours.'); if (i.ageY >= 1) lines.push('Berdazimer 10.3% gel at home once a day for up to 12 weeks, from 1 year: clear 32% against 20% in the best of three trials.'); if (i.ageY < 1) lines.push('Under 1 year no product is approved: wait.'); }
  if (i.eczema) lines.push('Treat the eczema around the bumps with emollient and a topical steroid, on the rash and not on the bumps. Less scratching, less spread.');
  if (i.eyelid) { title = 'Eyelid: send to eye care or dermatology'; tone = 'warn'; lines.push('Lid-margin bumps shed virus into the eye and keep a follicular conjunctivitis going. No cantharidin near the eye.'); }
  if (i.genitalAdult && i.ageY >= 16) lines.push('Bumps on genital skin, thighs and lower belly of an adult travel by sex: offer a full STI screen including HIV.');
  if (i.immune) { title = 'Look for and treat the immune problem'; tone = 'stop'; lines.push('Giant (10 to 15 mm), many or facial bumps in an adult: test for HIV. They clear as immunity returns. Biopsy odd ones: cryptococcus and histoplasma copy them.'); }
  if (!lines.length) lines.push('No treatment, normal school and swimming with bumps covered, own towel. On average 13 months; 3 in 10 still have some at 18 months.');
  else if (!i.immune) lines.push('No imiquimod: 22 trials reviewed, no better than plain cream, more skin reactions.');
  return { title, tone, lines };
}

/* ───────────── tinea capitis ───────────── */
export type CapDrug = 'griseoMicro' | 'griseoUltra' | 'terbinafine' | 'fluconazole';
export type CapBug = 'trichophyton' | 'microsporum' | 'unknown';
export const terbinafineMg = (kg: number) => (!Number.isFinite(kg) || kg < 10 ? 0 : kg < 20 ? 62.5 : kg <= 40 ? 125 : 250);
export interface CapOut { ok: boolean; lo: number; hi: number; label: string; weeks: string; mL?: string; note: string; fit: Tone4 }
export function capitis(drug: CapDrug, bug: CapBug, kg: number): CapOut {
  const w = clamp(kg, 3, 120); const mic = bug === 'microsporum';
  if (drug === 'terbinafine') {
    const mg = terbinafineMg(w);
    if (!mg) return { ok: false, lo: 0, hi: 0, label: 'No band under 10 kg', weeks: '', note: 'Use griseofulvin by weight and ask dermatology.', fit: 'warn' };
    return { ok: true, lo: mg, hi: mg, label: `${mg} mg once a day (${mg === 62.5 ? 'a quarter of a 250 mg tablet' : mg === 125 ? 'half a 250 mg tablet' : 'one 250 mg tablet'})`, weeks: mic ? '8 to 12 weeks' : '4 to 6 weeks', note: mic ? 'Weaker against Microsporum: cure 35% against 51% with griseofulvin.' : 'First choice for Trichophyton: shorter, and better against T. tonsurans (52% against 35%).', fit: mic ? 'warn' : 'ok' };
  }
  if (drug === 'fluconazole') { const mg = Math.min(400, r0(w * 6)); return { ok: true, lo: mg, hi: mg, label: `${mg} mg once a day`, weeks: '3 to 6 weeks', note: '6 mg/kg a day. A liquid for babies and for those who cannot take the others. Blocks CYP2C9 and 3A4: check other drugs.', fit: 'info' }; }
  const micro = drug === 'griseoMicro'; const [a, b, cap] = micro ? [20, 25, 1000] : [10, 15, 750];
  const lo = Math.min(cap, r0(w * a)), hi = Math.min(cap, r0(w * b));
  return { ok: true, lo, hi, label: lo === hi ? `${lo} mg a day (the maximum)` : `${lo} to ${hi} mg a day`, weeks: '6 to 12 weeks, and 2 weeks past a clear scalp', mL: micro ? `${r1(lo / 25)} to ${r1(hi / 25)} mL of the 125 mg/5 mL suspension` : undefined, note: mic ? 'First choice for Microsporum.' : bug === 'unknown' ? 'Covers both groups while the culture grows.' : 'Works, but needs longer than terbinafine.', fit: mic || bug === 'unknown' ? 'ok' : 'info' };
}

/* ───────────── nails ───────────── */
export type NailDrug = 'terb' | 'efina' | 'tava' | 'ciclo' | 'none';
export interface NailIn { share: number; matrix: boolean; nails: number; age: number; proven: boolean; liver: boolean }
/** Printed cure rates, percent. Range of the two registration trials, or the review range for terbinafine. */
export const NAIL: Record<NailDrug, { name: string; cure: [number, number]; vehicle: [number, number]; what: string; weeks: string; from: string }> = {
  terb: { name: 'Terbinafine tablets', cure: [38, 76], vehicle: [0, 0], what: 'clinical cure, toenails', weeks: '12 weeks toes, 6 weeks fingers', from: 'adults on the label; by weight in children, off label' },
  efina: { name: 'Efinaconazole 10%', cure: [15.2, 17.8], vehicle: [3.3, 5.5], what: 'complete cure', weeks: '48 weeks daily', from: '6 years' },
  tava: { name: 'Tavaborole 5%', cure: [6.5, 9.1], vehicle: [0.5, 1.5], what: 'complete cure', weeks: '48 weeks daily', from: '6 years' },
  ciclo: { name: 'Ciclopirox 8% lacquer', cure: [5.5, 8.5], vehicle: [0, 0.9], what: 'complete cure', weeks: '48 weeks daily', from: '12 years' },
  none: { name: 'Plain vehicle', cure: [0, 5.5], vehicle: [0, 0], what: 'complete cure on drops with no drug in the trials', weeks: '', from: 'any age' },
};
export function nailAdvice(i: NailIn): { title: string; tone: Tone4; why: string[] } {
  if (!i.proven) return { title: 'Test first', tone: 'stop', why: ['Psoriasis, injury and lichen planus thicken nails too. Clip the nail, scoop the debris under it, and send KOH plus PAS, PCR or culture.', 'KOH finds 56 to 80%, culture 23 to 85%, PAS 82 to 92%. One negative KOH does not end the search.'] };
  const why: string[] = [];
  if (i.share >= 50 && i.matrix) why.push('Half the nail or more, and the matrix is in it.');
  else if (i.matrix) why.push('The matrix is infected: lacquer hardly gets there.');
  if (i.nails > 3) why.push('More than three nails.');
  const oral = (i.share >= 50 && i.matrix) || i.nails > 3;
  if (oral && i.liver) return { title: 'Tablets would fit, but the liver says no', tone: 'warn', why: [...why, 'Terbinafine is barred in chronic or active liver disease. Topical efinaconazole, trimming and honest odds.'] };
  if (oral) return { title: i.age < 18 ? 'Tablets, by weight, with a specialist' : 'Oral terbinafine', tone: 'ok', why: [...why, 'Check ALT and AST before the first tablet.', 'New toenail takes up to 18 months to grow out: judge at 9 to 12 months, not at the last tablet.'] };
  if (i.age < 6) return { title: 'Too young for the labeled lacquers', tone: 'warn', why: [...why, 'Nail fungus is rare in children (0.44% under 18). Look at the scalp, feet and family, and ask dermatology.'] };
  return { title: 'A topical is reasonable', tone: 'info', why: [...why, i.age < 18 ? 'Thin, fast-growing young nails do better: 40% complete cure with efinaconazole in 62 children aged 6 to 16, with no control group.' : 'Under half the nail and few nails. Expect a year of daily drops and cure in fewer than 1 in 5.'] };
}

/* ───────────── tinea versicolor ───────────── */
/** week from the first dose (or from today when untreated). contrast 0 to 1 is how far the spots differ from the skin. */
export function versicolor(week: number, treated: boolean, sun: number, pale: boolean) {
  const w = clamp(week, 0, 52); const s = clamp(sun, 0, 3);
  const scale = treated ? 1 - ramp(w, 0, 3) : 1; const yeast = scale > 0.1;
  const speed = treated ? ramp(w, 3, (pale ? 40 : 26) - s * 6) : 0;
  const contrast = clamp((pale ? 0.55 + s * 0.12 : 0.6) * (1 - speed), 0, 1);
  const text = !treated ? 'Live yeast: a scratch lifts fine scale and KOH is positive.' : yeast ? 'Yeast dying, scale fading.' : contrast > 0.12 ? 'Cured but still off color: no scale, KOH negative. Pigment cells need months. No more antifungal needed.' : 'Color is back.';
  return { scale, contrast, yeast, text };
}

/* ───────────── scabies ───────────── */
/** Tablets of 3 mg by the label's 200 mcg/kg weight table. */
export const ivermectinTabs = (kg: number) => (!Number.isFinite(kg) || kg < 15 ? 0 : kg < 25 ? 1 : kg < 36 ? 2 : kg < 51 ? 3 : kg < 66 ? 4 : kg < 80 ? 5 : Math.ceil((kg * 0.2) / 3 - 0.001));
export const ivermectinMg = (kg: number) => r1(clamp(kg, 0, 300) * 0.2);
export interface ScabDay { adults: number; young: number; eggs: number }
export type ScabDrug = 'none' | 'permethrin' | 'ivermectin';
/**
 * Day-by-day cohort of one infestation. Eggs hatch at 4 days; young take about two weeks to mature, mate and lay;
 * a female lays 2.5 eggs a day; most young die, so adults settle at 10 to 15. A drawing of the life cycle, not a prediction.
 */
export function scabiesRun(drug: ScabDrug, treatDay: number, secondGap: number, reinfest: boolean, days = 90): ScabDay[] {
  let adults = 2; const eggs = new Array<number>(4).fill(0); const young = new Array<number>(15).fill(0); const out: ScabDay[] = [];
  const doses = drug === 'none' ? [] : secondGap > 0 ? [treatDay, treatDay + secondGap] : [treatDay];
  for (let d = 0; d <= days; d++) {
    if (doses.includes(d)) { adults = 0; young.fill(0); if (drug === 'permethrin') for (let i = 0; i < 4; i++) eggs[i] *= 0.1; }
    if (reinfest && drug !== 'none' && d === treatDay + 18) adults += 2;
    out.push({ adults: r1(adults), young: r1(young.reduce((a, b) => a + b, 0)), eggs: r1(eggs.reduce((a, b) => a + b, 0)) });
    const hatch = eggs.pop() ?? 0; const grown = young.pop() ?? 0;
    eggs.unshift(adults * 2.5); young.unshift(hatch * 0.5);
    for (let i = 0; i < young.length; i++) young[i] *= 0.93;
    adults = Math.min(13, adults * 0.975 + grown * 0.5);
    if (adults < 0.05) adults = 0;
  }
  return out;
}
/** Itch 0 to 10. First infestation: silent for about 4 weeks (range 3 to 6). Repeat: 1 to 4 days. */
export function scabiesItch(day: number, repeat: boolean, treatDay: number | null, cured: boolean) {
  const onset = repeat ? 1 : 24, full = repeat ? 4 : 35; const up = 8.5 * ramp(day, onset, full);
  if (treatDay === null || day < treatDay || !cured) return r1(up);
  return r1(Math.min(up, 8.5) * (1 - ramp(day, treatDay + 3, treatDay + 28)));
}
export interface ScabPlan { title: string; tone: Tone4; lines: string[]; tabs: number; head: boolean }
export function scabiesPlan(ageM: number, kg: number, crusted: boolean, grade: 1 | 2 | 3 = 1): ScabPlan {
  const tabs = ivermectinTabs(kg); const head = ageM < 24;
  if (crusted) { const days = grade === 1 ? '1, 2 and 8' : grade === 2 ? '1, 2, 8, 9 and 15' : '1, 2, 8, 9, 15, 22 and 29'; return { title: 'Crusted scabies: two drugs, isolation, a list of contacts', tone: 'stop', tabs, head: true, lines: [tabs ? `Ivermectin 200 mcg/kg: ${tabs} tablet${tabs > 1 ? 's' : ''} of 3 mg on days ${days}, with food.` : 'Under 15 kg: ivermectin is off label, ask infectious disease.', 'Permethrin 5% over the whole body, scalp and face included, every day for 7 days, then twice a week until clear.', 'A keratolytic cream to lift the crust, or the drug never reaches the mites. Trim the nails and scrub under them.', 'Contact precautions, and treat every contact at once.'] }; }
  if (ageM < 2) return { title: 'Under 2 months: sulfur ointment', tone: 'warn', tabs: 0, head: true, lines: ['Sulfur 5 to 10% in petrolatum, all over including scalp and face, for 3 nights in a row; compounded, smelly, safe.', 'Permethrin is labeled from 2 months. No ivermectin.', 'Treat parents and siblings the same day.'] };
  const lines = [`Permethrin 5% cream ${head ? 'from scalp to soles (spare eyes and mouth), mittens on' : 'from the neck to the soles, under the nails and between the toes'}. Leave 8 to 14 hours, wash off, repeat in 7 days.`];
  if (tabs) lines.push(`Or ivermectin 200 mcg/kg with food: ${tabs} tablet${tabs > 1 ? 's' : ''} of 3 mg today and again in 7 to 14 days. It does not kill eggs, so the second dose is not optional.`); else lines.push('No ivermectin under 15 kg.');
  if (ageM >= 48) lines.push('Or spinosad 0.9% suspension once, on for 6 hours, from 4 years.');
  lines.push('Everyone in the home on the same day, itching or not. Bedding and clothes of the last days: hot wash and hot dryer, or 72 hours in a closed bag.', 'Itch may last 2 to 4 weeks after cure. New burrows after that mean failure or a new source.');
  return { title: head ? 'Baby: whole body, scalp and face too' : 'Neck to toes, twice', tone: 'ok', lines, tabs, head };
}

/* ───────────── lice ───────────── */
export interface LiceRow { id: string; name: string; fit: Tone4; how: string; again: string; why: string }
export function liceOptions(ageM: number, kg: number, failed: boolean): LiceRow[] {
  const a = clamp(ageM, 0, 1200); const rows: LiceRow[] = [];
  const add = (id: string, name: string, from: number, how: string, again: string, why: string, weak = false) => rows.push({ id, name, how, again, fit: a < from ? 'stop' : weak && failed ? 'warn' : 'ok', why: a < from ? `Label starts at ${from < 24 ? `${from} months` : `${from / 12} years`}.` : weak && failed ? 'Already failed: likely resistance. Change class.' : why });
  add('permethrin', 'Permethrin 1% lotion (no prescription)', 2, 'Damp washed hair, no conditioner, 10 minutes, rinse', 'Day 9 to 10', 'First choice where it still works.', true);
  add('pyrethrin', 'Pyrethrins with piperonyl butoxide (no prescription)', 24, 'Dry hair, 10 minutes, rinse', 'Day 9 to 10', 'Same class as permethrin, so resistance is shared.', true);
  add('ivermectin', 'Ivermectin 0.5% lotion (no prescription)', 6, 'Dry hair, 10 minutes, rinse', 'Usually once', 'Hatching lice cannot feed and die.');
  add('spinosad', 'Spinosad 0.9% suspension', 6, 'Dry hair, 10 minutes, rinse', 'Day 7 if live lice', '85 and 87% clear against 45 and 43% with permethrin 1%.');
  add('malathion', 'Malathion 0.5% lotion', 72, 'Dry hair, 8 to 12 hours, wash', 'Day 7 to 9 if live lice', 'Flammable: no hair dryer, no flame.');
  const tabs = ivermectinTabs(kg);
  rows.push({ id: 'oral', name: 'Ivermectin by mouth (off label)', fit: tabs === 0 ? 'stop' : failed ? 'ok' : 'info', how: tabs ? `200 mcg/kg: ${tabs} tablet${tabs > 1 ? 's' : ''} of 3 mg` : 'Not under 15 kg', again: 'Day 7 to 10', why: tabs === 0 ? 'Weight under 15 kg.' : failed ? 'For lice that survive topicals.' : 'Keep for topical failure.' });
  rows.push({ id: 'comb', name: 'Wet combing alone', fit: a < 2 ? 'ok' : 'info', how: 'Fine comb through wet, conditioned hair, whole scalp', again: 'Every 3 to 4 days for 2 weeks', why: a < 2 ? 'The only choice in a newborn.' : 'No drug and no resistance, much patience.' });
  const rank: Record<Tone4, number> = { ok: 0, info: 1, warn: 2, stop: 3 };
  return rows.sort((x, y) => rank[x.fit] - rank[y.fit]);
}

/* ───────────── bites ───────────── */
export type BitePattern = 'row' | 'ankles' | 'burrow' | 'track' | 'pustules' | 'under' | 'open' | 'single' | 'bullseye';
export type BiteWhere = 'exposed' | 'legs' | 'folds' | 'soles' | 'suit' | 'anywhere';
export type BiteSet = 'bed' | 'pets' | 'beach' | 'lake' | 'sea' | 'lawn' | 'woods' | 'home';
export interface Bug { id: string; name: string; pattern: BitePattern[]; where: BiteWhere[]; set: BiteSet[]; look: string; proof: string; act: string }
export const BUGS: Bug[] = [
  { id: 'bedbug', name: 'Bed bugs', pattern: ['row'], where: ['exposed'], set: ['bed', 'home'], look: 'Itchy papules 2 to 20 mm with a central dot, in rows or groups on skin the pajamas leave bare. New each morning.', proof: 'Rust-brown specks and live bugs in the mattress seams.', act: 'Treat the room, not the patient: pest control and heat. Topical steroid for itch. Gone in 1 to 2 weeks.' },
  { id: 'flea', name: 'Fleas', pattern: ['ankles', 'row'], where: ['legs'], set: ['pets', 'home'], look: 'Clusters of small papules with a dot on ankles and lower legs. In a child they keep flaring as papular urticaria.', proof: 'Flea dirt on the pet: black specks that turn red on wet paper.', act: 'Treat pet and carpet together.' },
  { id: 'scabies', name: 'Scabies', pattern: ['burrow'], where: ['folds', 'soles'], set: ['home'], look: 'Wavy threads up to 1 cm in finger webs, wrists and armpits; in babies on palms, soles and scalp. Itch worst at night, others itch too.', proof: 'Dermoscopy triangle at the end of the burrow, or a scraping.', act: 'Whole household, twice.' },
  { id: 'clm', name: 'Cutaneous larva migrans', pattern: ['track'], where: ['soles', 'legs'], set: ['beach', 'lawn'], look: 'A raised, winding, very itchy track that moves on day by day, on the foot or whatever touched the sand.', proof: 'The look is enough. No biopsy: the larva is ahead of the track.', act: 'Ivermectin 200 mcg/kg once (over 15 kg), or albendazole. Shoes on dog-walked sand.' },
  { id: 'fireant', name: 'Fire ants', pattern: ['pustules', 'ankles'], where: ['legs'], set: ['lawn'], look: 'Burning stings in arcs on feet and legs: wheals first, then sterile pustules by the next day.', proof: 'A mound in the lawn. The pus is sterile.', act: 'Leave the pustules closed. Watch for anaphylaxis: epinephrine.' },
  { id: 'seabather', name: "Seabather's eruption", pattern: ['under'], where: ['suit'], set: ['sea'], look: 'Itchy papules under the swimsuit and at its edges, hours after sea bathing.', proof: 'Skin under the cloth affected, bare skin clear.', act: 'Suit off before a freshwater shower, then hot wash the suit. Topical steroid.' },
  { id: 'swimmer', name: "Swimmer's itch", pattern: ['open'], where: ['exposed', 'legs'], set: ['lake'], look: 'Itchy papules on bare skin within 12 hours of wading in fresh or brackish water.', proof: 'Skin under the suit is clear: the mirror image of seabather.', act: 'Goes by itself. Towel off at once next time.' },
  { id: 'recluse', name: 'Brown recluse bite', pattern: ['single'], where: ['anywhere'], set: ['home'], look: 'One sore, sinking, blue-gray center with pale and then red rim, 2 to 6 hours after pressure on a spider in clothes or bed.', proof: 'The spider itself. Not at home in Florida: there think MRSA first.', act: 'Clean, cool, raise, tetanus. No early cutting. If no necrosis by 48 to 96 hours, none is coming.' },
  { id: 'tick', name: 'Tick bite, erythema migrans', pattern: ['bullseye', 'single'], where: ['folds', 'anywhere'], set: ['woods'], look: 'One patch that grows past 5 cm over days, often plain, a bull\'s eye in about 9%.', proof: 'The look plus the map. Blood tests are often negative this early.', act: 'See the tick topic.' },
];
export function rankBugs(p: BitePattern | null, w: BiteWhere | null, s: BiteSet | null) {
  const max = (p ? 3 : 0) + (w ? 2 : 0) + (s ? 2 : 0);
  return BUGS.map((b) => { const hits = [p && b.pattern.includes(p) ? 'pattern' : '', w && b.where.includes(w) ? 'place' : '', s && b.set.includes(s) ? 'setting' : ''].filter(Boolean); const pts = (hits.includes('pattern') ? 3 : 0) + (hits.includes('place') ? 2 : 0) + (hits.includes('setting') ? 2 : 0); return { b, hits, share: max ? pts / max : 0 }; }).sort((x, y) => y.share - x.share);
}

export const TESTS: SelfTest[] = [
  ['Griseofulvin microsize low dose, 18 kg: 18 x 20', capitis('griseoMicro', 'unknown', 18).lo, 360, 0.1],
  ['Griseofulvin microsize capped at 1 g, 60 kg', capitis('griseoMicro', 'microsporum', 60).hi, 1000, 0.1],
  ['Terbinafine band, 15 kg', terbinafineMg(15), 62.5, 0.01],
  ['Terbinafine band, 28 kg', terbinafineMg(28), 125, 0.01],
  ['Ivermectin 200 mcg/kg, 30 kg', ivermectinMg(30), 6, 0.01],
  ['Ivermectin tablets, 30 kg (6 mg / 3 mg)', ivermectinTabs(30), 2, 0],
  ['Ivermectin tablets, 90 kg (18 mg / 3 mg)', ivermectinTabs(90), 6, 0],
  ['Acyclovir gingivostomatitis, 12 kg x 15 mg/kg', antiviral('acyclovir', 'gingivo', 3, 12, 100).mg, 180, 0.1],
  ['IV acyclovir shingles, child 15 kg x 20 mg/kg', antiviral('iv', 'zoster', 5, 15, 100).mg, 300, 0.1],
  ['Valacyclovir shingles doses a day at clearance 40', antiviral('valacyclovir', 'zoster', 70, 70, 40).perDay, 2, 0],
  ['Wart cure NNT, cryotherapy v waiting, common warts: 100/41', nnt(49, 8) ?? 0, 3, 0],
  ['Warts gone at 12 months without treatment', wartNatural(12), 0.5, 0.001],
  ['Molluscum still present at 18 months', molluscumLeft(18), 0.3, 0.005],
  ['Molluscum still present at 24 months', molluscumLeft(24), 0.13, 0.005],
  ['Scabies: adults settle between 10 and 15', scabiesRun('none', 0, 0, false)[80].adults, 12.5, 2.5],
  ['Scabies: one ivermectin dose leaves eggs that restart it', Math.sign(scabiesRun('ivermectin', 30, 0, false)[85].adults), 1, 0],
  ['Scabies: two doses 7 days apart end it', scabiesRun('ivermectin', 30, 7, false)[85].adults, 0, 0],
];
