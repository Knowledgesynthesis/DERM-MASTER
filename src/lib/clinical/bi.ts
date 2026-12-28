import type { SelfTest } from './types';
// Bacterial skin infection, ticks and slow ulcers. Every number is sourced in derm-work/verified-bi.md.

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
const r = (v: number, step = 1) => Math.round(v / step) * step;

/* ───────────── doses: mg per dose by weight ───────────── */
/** Vanderbilt children's guideline 2026: 16 mg/kg every 8 h, 500 mg at most. */
export const cephalexinMg = (kg: number) => Math.min(500, r(16 * clamp(kg, 0, 200), 5));
export const clindaMg = (kg: number, max = 600) => Math.min(max, r(10 * clamp(kg, 0, 200), 5));
export const tmpMg = (kg: number) => Math.min(320, r(5 * clamp(kg, 0, 200), 5));
export const amoxClavMg = (kg: number) => Math.min(875, r(25 * clamp(kg, 0, 200), 5));
export const cefazolinMg = (kg: number) => Math.min(2000, r(25 * clamp(kg, 0, 200), 25));
export const nafcillinMg = (kg: number) => Math.min(2000, r(35 * clamp(kg, 0, 200), 25));
export const ciproMg = (kg: number) => Math.min(500, r(15 * clamp(kg, 0, 200), 5));
/** 2.2 mg/kg twice a day under 45 kg, 100 mg from 45 kg. */
export const doxyMg = (kg: number) => (kg >= 45 ? 100 : Math.round(2.2 * clamp(kg, 0, 45)));
/** One dose after a high-risk tick bite: 4.4 mg/kg, 200 mg at most. */
export const doxyOnceMg = (kg: number) => Math.min(200, Math.round(4.4 * clamp(kg, 0, 200)));
export const amoxLymeMg = (kg: number) => Math.min(500, r((50 * clamp(kg, 0, 200)) / 3, 5));
export const isAdult = (age: number) => age >= 18;

/* ───────────── 1. scalded skin: which glue holds which layer ───────────── */
export type SplitDisease = 'none' | 'ssss' | 'impetigo' | 'pf' | 'pv' | 'ten';
export type Site = 'skin' | 'mouth';
export interface LayerHold { layer: string; d1: number; d3: number; hold: number; torn: boolean }
/** Relative amounts of the two desmogleins, 0 to 1. Teaching values: the direction is known, the size is drawn. */
const GLUE: Record<Site, { layer: string; d1: number; d3: number }[]> = {
  skin: [{ layer: 'upper (granular)', d1: 1, d3: 0 }, { layer: 'middle (spinous)', d1: 0.7, d3: 0.35 }, { layer: 'lower (just above basal)', d1: 0.4, d3: 0.9 }],
  mouth: [{ layer: 'upper', d1: 0.2, d3: 0.9 }, { layer: 'middle', d1: 0.2, d3: 1 }, { layer: 'lower (just above basal)', d1: 0.1, d3: 1 }],
};
export function glue(d: SplitDisease, site: Site): LayerHold[] {
  const k1 = d === 'ssss' || d === 'impetigo' || d === 'pf' ? 0.05 : 1; const k3 = d === 'pv' ? 0.05 : 1;
  return GLUE[site].map((g) => { const hold = Math.min(1, g.d1 * k1 + g.d3 * k3); return { ...g, d1: g.d1 * k1, d3: g.d3 * k3, hold, torn: hold < 0.3 }; });
}
export function splitOf(d: SplitDisease, site: Site): 'subcorneal' | 'suprabasal' | 'junction' | undefined {
  if (d === 'none') return undefined;
  if (d === 'ten') return 'junction';
  if (d === 'pv') return 'suprabasal';
  return site === 'skin' && glue(d, site)[0].torn ? 'subcorneal' : undefined;
}
export type Kidney = 'newborn' | 'child' | 'adult' | 'failure';
/** Half-life of toxin in blood, hours: drawn, to show direction only. */
export const TOX_HALF: Record<Kidney, number> = { newborn: 30, child: 14, adult: 5, failure: 40 };
/** Toxin level at hour h while the focus pours it out at a steady rate until the antibiotic starts (hour stop). */
export function toxin(h: number, k: Kidney, stop: number) {
  const ke = Math.LN2 / TOX_HALF[k]; const on = Math.min(clamp(h, 0, 400), clamp(stop, 0, 400));
  const peak = (1 / ke) * (1 - Math.exp(-ke * on)); return peak * Math.exp(-ke * Math.max(0, h - on));
}
export const TOX_LINE = 14;

/* ───────────── 2. impetigo ───────────── */
export interface ImpIn { kind: 'crust' | 'blister' | 'ecthyma'; spots: number; outbreak: boolean; mrsa: boolean; failed: boolean; age: number; kg: number; allergy: boolean }
export interface PlanLine { drug: string; dose: string; note?: string }
export interface ImpOut { route: 'topical' | 'oral'; lines: PlanLine[]; days: number; why: string[]; sick: boolean }
export function impetigoPlan(i: ImpIn): ImpOut {
  const why: string[] = []; const kg = clamp(i.kg, 2, 150); const adult = isAdult(i.age);
  if (i.kind === 'ecthyma') why.push('Ecthyma is an ulcer into the dermis: a cream does not reach it.');
  if (i.spots > 5) why.push(`${i.spots} patches are too many to cover well with ointment.`);
  if (i.outbreak) why.push('In an outbreak the pill cuts spread to others.');
  if (i.failed) why.push('No answer after 3 to 5 days of ointment: go oral and take a culture.');
  const oral = why.length > 0;
  const infant = i.age < 2 / 12;
  if (!oral) return { route: 'topical', days: 5, sick: infant && i.kind === 'blister', why: ['Five patches or fewer in a well patient: ointment cures as well as a pill.'], lines: [{ drug: 'Mupirocin 2% ointment', dose: 'thin layer twice a day', note: 'Lift soft crusts with soap and water first. The older US label says 3 times a day.' }] };
  const lines: PlanLine[] = [];
  if (i.mrsa) {
    lines.push(adult ? { drug: 'Clindamycin', dose: '300 to 400 mg by mouth 4 times a day', note: 'Covers strep too.' } : { drug: 'Clindamycin', dose: `${clindaMg(kg, 450)} mg by mouth every 8 hours`, note: '10 mg/kg per dose, 450 mg at most. Covers strep too.' });
    lines.push(adult ? { drug: 'or TMP-SMX', dose: '160/800 mg by mouth twice a day', note: 'Unreliable against strep: use it on a staph culture.' } : { drug: 'or TMP-SMX', dose: infant ? 'not under 2 months' : `${Math.min(160, tmpMg(kg))} mg of trimethoprim twice a day`, note: '5 mg/kg per dose. Unreliable against strep.' });
  } else if (i.allergy) lines.push(adult ? { drug: 'Clindamycin', dose: '300 to 400 mg by mouth 4 times a day' } : { drug: 'Clindamycin', dose: `${clindaMg(kg, 450)} mg by mouth every 8 hours`, note: '10 mg/kg per dose.' });
  else lines.push(adult ? { drug: 'Cephalexin', dose: '250 mg by mouth 4 times a day' } : { drug: 'Cephalexin', dose: `${cephalexinMg(kg)} mg by mouth every 8 hours`, note: '16 mg/kg per dose, 500 mg at most.' });
  return { route: 'oral', lines, days: 7, why, sick: infant };
}

/* ───────────── 3. follicles ───────────── */
export type FolId = 'staph' | 'furuncle' | 'hottub' | 'malassezia' | 'gramneg' | 'eosino' | 'pfb';
export const FOL_CLUES: { id: string; label: string; w: Partial<Record<FolId, number>> }[] = [
  { id: 'itch', label: 'Itch is the main complaint', w: { malassezia: 2, eosino: 3, hottub: 1 } },
  { id: 'tub', label: 'Hot tub, pool or water slide in the last 5 days', w: { hottub: 6 } },
  { id: 'suit', label: 'Worst under the swimsuit', w: { hottub: 3 } },
  { id: 'same', label: 'All spots the same size, no blackheads', w: { malassezia: 3, hottub: 1 } },
  { id: 'back', label: 'Upper back, chest, upper arms', w: { malassezia: 2, staph: 1 } },
  { id: 'abx', label: 'Months of acne antibiotics', w: { gramneg: 5, malassezia: 3 } },
  { id: 'nose', label: 'New pustules around nose and mouth', w: { gramneg: 3, staph: 1 } },
  { id: 'hiv', label: 'HIV with a CD4 count below 250', w: { eosino: 6 } },
  { id: 'face', label: 'Hive-like bumps on scalp, face, neck', w: { eosino: 3 } },
  { id: 'shave', label: 'Shaved, tightly curled hair; tips curve back into the skin', w: { pfb: 7 } },
  { id: 'lump', label: 'One hot, tender lump with a yellow head', w: { furuncle: 7 } },
  { id: 'crust', label: 'Scattered yellow pustules pierced by a hair', w: { staph: 5 } },
];
export const FOL_NAME: Record<FolId, string> = { staph: 'Staphylococcal folliculitis', furuncle: 'Furuncle (boil)', hottub: 'Hot tub folliculitis (Pseudomonas)', malassezia: 'Malassezia (Pityrosporum) folliculitis', gramneg: 'Gram-negative folliculitis', eosino: 'Eosinophilic folliculitis', pfb: 'Pseudofolliculitis barbae (razor bumps)' };
export function rankFollicle(clues: string[]) {
  const ids = Object.keys(FOL_NAME) as FolId[];
  const s = ids.map((id) => ({ id, score: FOL_CLUES.reduce((a, c) => a + (clues.includes(c.id) ? c.w[id] ?? 0 : 0), 0) }));
  const total = s.reduce((a, x) => a + x.score, 0);
  return s.map((x) => ({ ...x, share: total > 0 ? Math.round((100 * x.score) / total) : 0 })).sort((a, b) => b.score - a.score);
}

/* ───────────── 4. cellulitis ───────────── */
export type Expo = 'none' | 'salt' | 'fresh' | 'bite' | 'tub' | 'needle';
export type CellSite = 'leg' | 'hand' | 'eyelid' | 'finger';
export interface CellIn { pus: boolean; big: boolean; sirs: number; deep: boolean; host: 'well' | 'weak' | 'liver'; expo: Expo; site: CellSite; orbit: boolean; age: number; kg: number; allergy: boolean }
export interface CellOut { tone: 'ok' | 'warn' | 'stop'; name: string; place: string; bugs: string[]; lines: PlanLine[]; days: string; recheck: string; why: string[] }
export function cellulitisPlan(i: CellIn): CellOut {
  const kg = clamp(i.kg, 2, 150); const ad = isAdult(i.age); const why: string[] = []; const sick = i.sirs >= 2; const some = i.sirs >= 1; const young = i.age < 2 / 12;
  const mg = (n: number, how: string) => `${n} mg ${how}`;
  const ceph: PlanLine = i.allergy ? { drug: 'Clindamycin', dose: ad ? '300 to 450 mg by mouth 3 times a day' : mg(clindaMg(kg), 'by mouth every 8 hours'), note: 'For a severe penicillin allergy. It covers strep and many staph.' } : { drug: 'Cephalexin', dose: ad ? '500 mg by mouth 4 times a day' : mg(cephalexinMg(kg), 'by mouth every 8 hours'), note: ad ? undefined : '16 mg/kg per dose, 500 mg at most.' };
  const cefaz: PlanLine = i.allergy ? { drug: 'Clindamycin IV', dose: ad ? '600 mg every 8 hours' : mg(clindaMg(kg), 'every 8 hours') } : { drug: 'Cefazolin IV', dose: ad ? '1 g every 8 hours' : mg(cefazolinMg(kg), 'every 8 hours'), note: ad ? undefined : '25 mg/kg per dose, 2 g at most.' };
  const vanc: PlanLine = { drug: 'Vancomycin IV', dose: ad ? 'dose by weight and blood level' : `${r(10 * kg, 5)} mg every 6 hours to start`, note: ad ? 'Covers MRSA and strep.' : '10 mg/kg per dose (IDSA 2014), then by level.' };
  const aug: PlanLine = i.allergy ? { drug: 'Clindamycin plus TMP-SMX', dose: ad ? '300 mg 3 times a day plus 160/800 mg twice a day' : `${clindaMg(kg)} mg every 8 hours plus ${tmpMg(kg)} mg of trimethoprim every 12 hours`, note: 'Adults may take ciprofloxacin 500 mg twice a day in place of TMP-SMX.' } : { drug: 'Amoxicillin-clavulanate', dose: ad ? '875/125 mg by mouth twice a day' : mg(amoxClavMg(kg), 'of amoxicillin by mouth twice a day'), note: ad ? undefined : '25 mg/kg per dose, 875 mg at most.' };
  if (young) return { tone: 'stop', name: 'Skin infection in the first 2 months', place: 'Admit', bugs: ['Staph aureus', 'group B strep', 'gram-negative rods'], lines: [{ drug: 'IV antibiotics after cultures', dose: 'by the young-infant protocol of your hospital' }], days: 'by culture and course', recheck: 'in hospital', why: ['Under 2 months every clinic pathway stops: blood culture and a full infant evaluation come first.'] };
  if (i.deep) return { tone: 'stop', name: 'Necrotizing infection until a surgeon has looked', place: 'Operating room', bugs: ['group A strep', 'mixed gut flora', 'Vibrio after sea water'], lines: [{ drug: 'Surgeon now, antibiotics now', dose: 'vancomycin plus piperacillin-tazobactam plus clindamycin' }], days: 'until the last debridement and longer', recheck: 'minutes, not days', why: ['Pain beyond what you see, numb or dusky skin, blisters or gas mean the infection is below the skin.', 'See the page on necrotizing infection.'] };
  if (i.site === 'eyelid') return i.orbit || sick
    ? { tone: 'stop', name: 'Orbital cellulitis', place: 'Admit, CT of orbit and sinuses, eye and ENT doctors', bugs: ['Strep pneumoniae and other strep', 'Staph aureus', 'sinus anaerobes'], lines: [{ drug: 'Ceftriaxone plus vancomycin IV', dose: 'add metronidazole if the brain may be involved' }], days: '10 to 14 days, 2 to 3 weeks with an abscess', recheck: 'vision and pupils every few hours', why: ['Pain on moving the eye, a stuck eye, a bulging eye or lost color vision means the infection is behind the septum.'] }
    : { tone: some ? 'warn' : 'ok', name: 'Preseptal cellulitis', place: i.age < 1 ? 'Low threshold to admit under 1 year' : 'Home if the eye opens and moves freely', bugs: ['Staph aureus', 'strep'], lines: [aug], days: '5 to 7 days', recheck: 'tomorrow', why: ['The eye moves without pain, sees well and does not bulge.', 'Tell the family: double vision, a bulging eye or vomiting means come back at once.'] };
  if (i.expo === 'salt') return { tone: 'stop', name: 'Wound infection after sea water: think Vibrio vulnificus', place: 'Admit, surgeon to look early', bugs: ['Vibrio vulnificus', 'strep', 'staph'], lines: ad || kg >= 45 ? [{ drug: 'Doxycycline', dose: '100 mg twice a day' }, { drug: 'plus ceftazidime or ceftriaxone IV', dose: 'full dose' }] : [{ drug: 'Doxycycline', dose: `${doxyMg(kg)} mg twice a day`, note: 'CDC lists TMP-SMX plus an aminoglycoside as another choice for children.' }, { drug: 'plus ceftazidime or ceftriaxone IV', dose: 'full dose by weight' }], days: '7 to 14 days', recheck: 'every few hours on day 1', why: [i.host === 'liver' ? 'Liver disease is the classic host: blood infection and death within a day or two.' : 'Warm sea or brackish water in an open wound carries Vibrio, Florida waters included.', 'About 1 in 5 patients with V. vulnificus die. Do not wait for the culture.'] };
  if (i.expo === 'bite') return { tone: sick || i.site === 'hand' ? 'warn' : 'ok', name: 'Infected bite', place: sick || i.host !== 'well' ? 'Admit for IV ampicillin-sulbactam' : i.site === 'hand' ? 'Hand surgeon today, then home only if no joint or tendon is involved' : 'Home', bugs: ['Pasteurella (starts within 24 hours)', 'staph and strep', 'anaerobes', 'Capnocytophaga in people without a spleen'], lines: [aug], days: '5 days, 7 if slow', recheck: '24 to 48 hours', why: ['Cephalexin alone misses Pasteurella.', 'Open, wash and look for a tooth or a joint.'] };
  if (i.pus || i.site === 'finger') {
    const f = i.site === 'finger'; const lines: PlanLine[] = [{ drug: f ? 'Lift the nail fold and let the pus out' : 'Cut and drain', dose: f ? 'then warm soaks' : 'loop drain or a simple cut; send pus for culture' }];
    if (!f || some || i.host !== 'well') { lines.push(sick || i.host !== 'well' ? vanc : { drug: 'TMP-SMX', dose: ad ? '160/800 to 320/1600 mg by mouth twice a day' : mg(tmpMg(kg), 'of trimethoprim by mouth twice a day'), note: ad ? undefined : '5 mg/kg per dose, 320 mg at most.' }); if (!sick && i.host === 'well') lines.push({ drug: 'or clindamycin', dose: ad ? '300 mg by mouth 3 times a day' : mg(clindaMg(kg), 'by mouth every 8 hours'), note: 'Better cure than TMP-SMX in children, more diarrhea.' }); }
    if (!f) why.push('Adding an antibiotic after drainage raised cure from about 69 to 82% (abscess 5 cm or less, 786 patients).'); else why.push('A drained paronychia seldom needs a pill. A tense, throbbing fingertip pad is a felon: a hand surgeon opens it.');
    if (sick) why.push('Two or more SIRS signs with pus: IV cover for MRSA.');
    return { tone: sick || i.host !== 'well' ? 'warn' : 'ok', name: f ? 'Acute paronychia' : 'Abscess', place: sick || i.host !== 'well' ? 'Admit' : 'Home after drainage', bugs: ['Staph aureus, MRSA in about half', 'mixed mouth flora in nail biters'].slice(0, f ? 2 : 1), lines, days: f && !some ? 'no pill needed' : ad ? '5 to 7 days (the trials gave 7 to 10)' : '5 days', recheck: '48 hours', why };
  }
  if (i.expo === 'tub' && !some && i.host === 'well') return { tone: 'ok', name: 'Hot tub folliculitis, not cellulitis', place: 'Home', bugs: ['Pseudomonas aeruginosa'], lines: [{ drug: 'No antibiotic', dose: 'close and chlorinate the tub' }], days: 'clears by itself in 1 to 2 weeks', recheck: 'if fever starts', why: ['Follicular pustules under the swimsuit 6 hours to 5 days after the water, in a well host.'] };
  if (i.expo === 'tub') return { tone: 'stop', name: 'Pseudomonas skin infection', place: 'Admit', bugs: ['Pseudomonas aeruginosa'], lines: [{ drug: 'Cefepime IV', dose: 'full dose by weight' }], days: 'by course', recheck: 'daily', why: ['Fever or weak defenses after a hot tub: treat Pseudomonas. A black-centered sore in a neutropenic patient is ecthyma gangrenosum.'] };
  if (i.expo === 'fresh') return { tone: sick ? 'stop' : 'warn', name: 'Cellulitis after fresh water', place: sick || i.host !== 'well' ? 'Admit' : 'Home with a recheck tomorrow', bugs: ['Aeromonas', 'strep', 'staph'], lines: [ceph, { drug: 'plus ciprofloxacin', dose: ad ? '500 mg by mouth twice a day' : mg(ciproMg(kg), 'by mouth twice a day'), note: ad ? undefined : '15 mg/kg per dose; ask an infection specialist.' }], days: '5 to 7 days', recheck: '24 hours', why: ['Cephalexin does not cover Aeromonas from lakes and rivers.'] };
  if (sick || i.host !== 'well' || i.expo === 'needle') { why.push(i.expo === 'needle' ? 'A needle or other penetrating wound calls for MRSA cover.' : sick ? 'Two or more SIRS signs: IV, and cover MRSA.' : 'Weak defenses: IV, blood cultures, cover MRSA.'); return { tone: 'warn', name: 'Cellulitis, severe or at special risk', place: sick || i.host !== 'well' ? 'Admit, blood cultures' : 'Home if well, recheck tomorrow', bugs: ['group A and other strep', 'Staph aureus, MRSA included'], lines: sick || i.host !== 'well' ? [vanc, cefaz] : [ceph, { drug: 'plus TMP-SMX', dose: ad ? '160/800 mg by mouth twice a day' : mg(tmpMg(kg), 'of trimethoprim twice a day') }], days: '5 days, longer if slow', recheck: '24 hours', why }; }
  if (some) return { tone: 'warn', name: 'Cellulitis with one sign of whole-body illness', place: 'IV first dose; admit if fever stays, the area is large or pills will not stay down', bugs: ['group A and other strep', 'Staph aureus'], lines: [cefaz, { ...ceph, drug: `then ${ceph.drug.toLowerCase()}` }], days: '5 to 7 days in all', recheck: '24 hours', why: ['One systemic sign makes this moderate, not mild.'] };
  why.push('No pus: this is strep until shown otherwise.', 'Adding TMP-SMX to cephalexin did not raise cure (83.5 against 85.5%).');
  if (i.big) why.push('A large area alone is not a reason for IV. Mark the edge and see the patient tomorrow.');
  return { tone: 'ok', name: 'Cellulitis, mild', place: 'Home', bugs: ['group A and other strep', 'sometimes MSSA'], lines: [ceph], days: '5 days, stop if better', recheck: i.big || i.site === 'hand' ? '24 hours' : '48 hours', why };
}
/** Days of treatment: 5 if clearly better on day 5, else go on to 7 and look again. */
export const cellulitisDays = (betterByDay5: boolean) => (betterByDay5 ? 5 : 7);
/** Radius of the warm, swollen area relative to the pen line on day d. Drawn, to match: spread stops by day 1 in 55%, answer by day 3 in 90%. */
export function edge(day: number, course: 'usual' | 'slow' | 'fail') {
  const d = clamp(day, 0, 7);
  if (course === 'fail') return 1 + 0.13 * d;
  const peak = course === 'usual' ? 0.7 : 1.8; const top = course === 'usual' ? 1.04 : 1.13;
  return d <= peak ? 1 + ((top - 1) * d) / peak : Math.max(0.12, top - (course === 'usual' ? 0.17 : 0.15) * (d - peak));
}

/* ───────────── 5. bites ───────────── */
export interface BiteIn { by: 'dog' | 'cat' | 'human' | 'wild'; wound: 'scrape' | 'puncture' | 'tear' | 'crush'; site: 'face' | 'hand' | 'other'; hours: number; weak: boolean; infected: boolean; age: number; kg: number; allergy: boolean; tet: 'under3' | 'full'; tetYears: number; seen: boolean }
export interface BiteOut { abx: 'none' | 'prevent' | 'treat'; abxWhy: string[]; days: string; line?: PlanLine; close: string; closeOk: boolean; rabies: string; tetanus: string; extra: string[] }
export function bitePlan(i: BiteIn): BiteOut {
  const kg = clamp(i.kg, 2, 150); const ad = isAdult(i.age); const w: string[] = []; const open = i.wound !== 'scrape';
  if (open) {
    if (i.by === 'cat') w.push('cat tooth through the skin'); if (i.site === 'hand') w.push('hand'); if (i.site === 'face') w.push('face'); if (i.wound === 'puncture' && i.by !== 'cat') w.push('puncture'); if (i.wound === 'crush') w.push('crushed tissue');
    if (i.hours >= 8) w.push('8 hours or more old'); if (i.weak) w.push('weak defenses, no spleen or liver disease'); if (i.by === 'human' && i.site !== 'hand') w.push('human bite through the skin');
  }
  const abx = i.infected ? 'treat' : w.length ? 'prevent' : 'none';
  const line: PlanLine | undefined = abx === 'none' ? undefined : i.allergy ? { drug: ad ? 'Clindamycin plus ciprofloxacin' : 'Clindamycin plus TMP-SMX', dose: ad ? '300 mg 3 times a day plus 500 mg twice a day' : `${clindaMg(kg)} mg every 8 hours plus ${tmpMg(kg)} mg of trimethoprim every 12 hours` } : { drug: 'Amoxicillin-clavulanate', dose: ad ? '875/125 mg twice a day' : `${amoxClavMg(kg)} mg of amoxicillin twice a day`, note: ad ? undefined : '25 mg/kg per dose, 875 mg at most.' };
  const face = i.site === 'face'; const bad = i.infected || i.wound === 'puncture' || i.wound === 'crush' || i.site === 'hand' || i.weak || (i.hours >= 8 && !face) || (i.by !== 'dog' && !face);
  const closeOk = i.wound === 'tear' && !bad;
  const close = i.wound === 'scrape' ? 'Nothing to close.' : closeOk ? (face ? 'May be closed after a thorough wash: scars on the face matter and blood supply is good. Give the antibiotic.' : 'A clean dog tear seen early may be closed: infection was 7.0% closed against 7.6% open in trials.') : 'Leave it open. Pack lightly, see it again in 1 to 2 days.';
  const rabies = i.by === 'human' ? 'Not an issue.' : i.by === 'wild' ? 'Bat, raccoon, skunk or fox: start rabies vaccine and immune globulin now, unless the animal can be tested at once. Call the health department.' : i.seen ? 'Animal known and well: watch it for 10 days. Start shots only if it falls ill.' : 'Animal gone: call the health department today to decide on shots.';
  const dirty = open; const tetanus = i.tet === 'under3' ? (dirty ? 'Vaccine and tetanus immune globulin.' : 'Vaccine.') : i.tetYears >= (dirty ? 5 : 10) ? 'Vaccine booster.' : 'Up to date: nothing.';
  const extra: string[] = [];
  if (i.by === 'human' && i.site === 'hand') extra.push('Fight bite: a small cut over a knuckle is a tooth in the joint until shown otherwise. X-ray, look with the fist closed, hand surgeon.');
  if (i.by === 'human') extra.push('Check hepatitis B status; HIV prevention only if blood was involved and the biter is positive or at high risk.');
  if (i.weak && i.by === 'dog') extra.push('No spleen or heavy alcohol use: Capnocytophaga can kill within a day or two. Return at the first fever.');
  if (i.by === 'cat') extra.push('Redness and pain within 24 hours means Pasteurella. A sore node 1 to 2 weeks later means cat scratch disease.');
  if (i.infected && i.site === 'hand') extra.push('Finger held bent, swollen like a sausage, painful to straighten: tendon sheath infection, operating room.');
  if (i.age < 6 && i.by === 'dog') extra.push('Small child, head or neck: look for deep punctures through the skull.');
  return { abx, abxWhy: w, days: abx === 'treat' ? '5 days, 7 if slow' : abx === 'prevent' ? '3 to 5 days' : '', line, close, closeOk, rabies, tetanus, extra };
}

/* ───────────── 6. Lyme ───────────── */
/** Median lesion 9 cm (IQR 7 to 15) at a median of 5.5 days: a straight line through that one point. */
export const EM_SPEED = { slow: 7 / 5.5, usual: 9 / 5.5, fast: 15 / 5.5 };
export const emDiameter = (rashDay: number, cmPerDay = EM_SPEED.usual) => Math.round(10 * clamp(clamp(rashDay, 0, 90) * cmPerDay, 0, 30)) / 10;
export interface TickIn { tick: 'ixodes' | 'other' | 'unknown'; endemic: boolean; attached: number; removed: number; kg: number }
export function tickPlan(t: TickIn) {
  const no: string[] = [];
  if (t.tick !== 'ixodes') no.push(t.tick === 'other' ? 'the tick is not a blacklegged (Ixodes) tick' : 'the tick was not identified');
  if (!t.endemic) no.push('Lyme disease is not highly endemic there');
  if (t.attached < 36) no.push(`it was attached for ${t.attached} hours, under 36`);
  if (t.removed > 72) no.push(`it came off ${t.removed} hours ago, over 72`);
  return { give: no.length === 0, no, mg: doxyOnceMg(t.kg) };
}

/* ───────────── 7. RMSF ───────────── */
/** Arizona 2002 to 2011, confirmed cases: [deaths, treated] by day of illness doxycycline started. */
export const RMSF_DEATHS: [number, number][] = [[0, 6], [0, 11], [0, 9], [0, 7], [0, 8], [3, 9], [3, 11], [2, 5], [2, 4]];
export function rmsfRisk(day: number) { const i = Math.round(clamp(day, 1, 9)) - 1; const [d, n] = RMSF_DEATHS[i]; return { deaths: d, n, pct: Math.round((100 * d) / n) }; }
export function rmsfMarks(day: number): Record<string, number> {
  const s = (from: number, full: number) => clamp((day - from) / (full - from), 0, 1);
  const m: Record<string, number> = {}; const add = (ids: string[], v: number) => ids.forEach((k) => { if (v > 0) m[k] = v; });
  add(['wrist', 'ankle'], s(2, 4)); add(['forearmF', 'forearmB', 'shin', 'calf'], 0.9 * s(2.6, 5)); add(['palm', 'sole', 'foot', 'handB'], 0.9 * s(3.6, 6)); add(['armF', 'armB', 'thighF', 'thighB', 'knee', 'popliteal', 'antecubital', 'elbow'], 0.75 * s(3.6, 6)); add(['chest', 'abdomen', 'upperBack', 'lowerBack', 'buttocks'], 0.65 * s(4, 7)); return m;
}
/** Drawn course of the untreated illness; day 1 is the first day of fever. */
export const rmsfPlatelets = (day: number) => Math.round(clamp(250 - 32 * Math.max(0, day - 2), 30, 250));
export const rmsfSodium = (day: number) => Math.round(clamp(139 - 1.6 * Math.max(0, day - 2.5), 126, 139));

/* ───────────── 8. syphilis ───────────── */
export type SyphStage = 'incubation' | 'primary' | 'gap' | 'secondary' | 'latent' | 'tertiary';
export function syphStage(w: number): SyphStage { return w < 3 ? 'incubation' : w < 8 ? 'primary' : w < 10 ? 'gap' : w < 20 ? 'secondary' : w <= 60 ? 'latent' : 'tertiary'; }
/** RPR as doubling steps (0 = nonreactive, 1 = 1:1 ... 8 = 1:128). treat = week of penicillin, or -1. */
export function rprSteps(w: number, treat = -1): number {
  const nat = (x: number) => (x < 4.5 ? 0 : x < 12 ? 1 + (6 * (x - 4.5)) / 7.5 : x < 20 ? 7 : Math.max(2, 7 - (x - 20) * 0.06));
  if (treat < 0 || w <= treat) return nat(w);
  return Math.max(0, nat(treat) - (w - treat) * 0.09);
}
export const treponemal = (w: number) => clamp((w - 3.5) / 2, 0, 1);
export const titer = (steps: number) => (steps < 0.5 ? 'nonreactive' : `1:${2 ** (Math.round(steps) - 1)}`);
/** Doubling steps between two titers, 64 to 16 = 2. A fall of 2 steps is fourfold. */
export const titerFall = (before: number, after: number) => Math.log2(Math.max(1, before) / Math.max(1, after));

/* ───────────── 9. slow sores ───────────── */
export type UlcerId = 'leish' | 'marinum' | 'buruli' | 'sporo' | 'tb' | 'syph' | 'leprosy' | 'anthrax' | 'tularemia' | 'catscratch';
export const ULCERS: Record<UlcerId, { name: string; w: Record<string, number>; look: string; test: string; treat: string }> = {
  leish: { name: 'Cutaneous leishmaniasis', w: { americas: 4, mideast: 4, sandfly: 4, raised: 4, nopain: 1, line: 1, months: 2, weeks: 1 }, look: 'Papule, then a painless round ulcer with a raised rim, like a volcano, sometimes crusted.', test: 'Scrape or biopsy the rim: smear, culture, PCR with the species. Look into nose and mouth if it came from Latin America.', treat: 'Small and low-risk species: freeze, heat or inject. Viannia species: miltefosine 50 mg twice a day (30 to 44 kg) or 3 times a day (45 kg and up) for 28 days, from 12 years.' },
  marinum: { name: 'Mycobacterium marinum (fish tank granuloma)', w: { fish: 6, line: 3, nodule: 3, nopain: 1, weeks: 1, months: 1, hand: 2 }, look: 'Violet-brown nodule or warty plaque on a finger or hand; in under 25% a line of nodules up the arm.', test: 'Biopsy with culture at 30 to 32 °C. Tell the lab: at 37 °C it will not grow.', treat: 'Clarithromycin plus ethambutol until 1 to 2 months after it looks healed, 3 to 4 months in all; add rifampin for tendon or bone.' },
  buruli: { name: 'Buruli ulcer (M. ulcerans)', w: { africa: 4, australia: 5, swamp: 3, undermined: 6, nopain: 2, months: 1, weeks: 1 }, look: 'Painless nodule or hard swelling, then a wide ulcer whose edge you can slide a probe under.', test: 'Swab under the edge or needle sample: PCR for IS2404.', treat: 'Rifampin 10 mg/kg plus clarithromycin 15 mg/kg once a day for 8 weeks.' },
  sporo: { name: 'Sporotrichosis', w: { thorn: 6, line: 5, nodule: 2, nopain: 1, weeks: 2, cat: 2, hand: 1 }, look: 'Sore at the prick, then a string of nodules along the lymph vessel.', test: 'Fungal culture of a biopsy.', treat: 'Itraconazole for months. See the tinea and deep fungus page.' },
  tb: { name: 'Cutaneous tuberculosis', w: { mideast: 1, africa: 2, asia: 4, americas: 1, months: 3, undermined: 2, nopain: 1, tbhx: 6 }, look: 'Red-brown plaque that looks like apple jelly under glass (lupus vulgaris), or a draining node in the neck (scrofuloderma).', test: 'Biopsy for culture and PCR, chest film, interferon-gamma test, HIV test.', treat: 'The same drug combination as lung TB, with the health department.' },
  syph: { name: 'Syphilitic chancre', w: { sex: 6, indurated: 5, nopain: 2, weeks: 2 }, look: 'One firm, clean, painless ulcer at the point of contact: genital, lip, anus or finger.', test: 'RPR and a treponemal test now, again in 2 to 4 weeks if negative; HIV test.', treat: 'Benzathine penicillin G 2.4 million units IM once.' },
  leprosy: { name: 'Leprosy', w: { numb: 8, armadillo: 5, asia: 2, americas: 2, africa: 1, months: 2 }, look: 'Pale or copper patch that has lost feeling, sweat and hair; thick nerves. A sore on it is a burn or a cut nobody felt.', test: 'Touch the patch with cotton. Biopsy of the edge; the national program in Louisiana reads it free of charge.', treat: 'US: rifampin 600, moxifloxacin 400 and minocycline 100 mg once a month, 12 months (few lesions) or 24 (many).' },
  anthrax: { name: 'Cutaneous anthrax', w: { hides: 7, eschar: 5, nopain: 2, days: 2 }, look: 'Painless black scab in a wide ring of swelling, days after contact with hides or livestock.', test: 'Call the health department before you sample.', treat: 'On the health department\'s advice.' },
  tularemia: { name: 'Tularemia', w: { rabbit: 7, tick: 4, node: 4, pain: 2, days: 2 }, look: 'Sore ulcer at the bite or cut with a large tender node and fever.', test: 'Warn the lab, serology now and in 2 to 4 weeks.', treat: 'Adult: ciprofloxacin 750 mg twice a day for 10 days, or gentamicin 6 mg/kg once a day if ill. Child: ciprofloxacin 15 mg/kg every 8 to 12 hours.' },
  catscratch: { name: 'Cat scratch disease', w: { cat: 6, node: 5, days: 1, weeks: 2 }, look: 'Papule at the scratch, then a big tender node 1 to 2 weeks later.', test: 'Bartonella henselae serology if in doubt.', treat: 'Often none. Azithromycin 10 mg/kg on day 1, then 5 mg/kg for 4 days, shrinks the node faster.' },
};
export function rankUlcer(clues: string[]) {
  return (Object.keys(ULCERS) as UlcerId[]).map((id) => ({ id, name: ULCERS[id].name, score: clues.reduce((a, c) => a + (ULCERS[id].w[c] ?? 0), 0), hits: clues.filter((c) => (ULCERS[id].w[c] ?? 0) > 1) })).sort((a, b) => b.score - a.score);
}

export const TESTS: SelfTest[] = [
  ['Cephalexin 15 kg: 16 x 15 = 240 mg', cephalexinMg(15), 240, 0],
  ['Cephalexin 40 kg is capped at 500 mg', cephalexinMg(40), 500, 0],
  ['Doxycycline 20 kg: 2.2 x 20 = 44 mg', doxyMg(20), 44, 0],
  ['Doxycycline 45 kg: 100 mg', doxyMg(45), 100, 0],
  ['One dose after a tick, 30 kg: 4.4 x 30 = 132 mg', doxyOnceMg(30), 132, 0],
  ['One dose after a tick is capped at 200 mg', doxyOnceMg(70), 200, 0],
  ['Tick window: 48 h attached, 24 h off, Ixodes, endemic = give', tickPlan({ tick: 'ixodes', endemic: true, attached: 48, removed: 24, kg: 20 }).give ? 1 : 0, 1, 0],
  ['Tick window: off for 80 h = do not give', tickPlan({ tick: 'ixodes', endemic: true, attached: 48, removed: 80, kg: 20 }).give ? 1 : 0, 0, 0],
  ['Cellulitis better by day 5: 5 days', cellulitisDays(true), 5, 0],
  ['Erythema migrans day 5.5: 9 cm', emDiameter(5.5), 9, 0.05],
  ['RMSF, doxycycline on day 6: 3 of 9 died = 33%', rmsfRisk(6).pct, 33, 0.5],
  ['RPR 1:64 to 1:16 = 2 doubling steps (fourfold)', titerFall(64, 16), 2, 0],
  ['Scalded skin: the mouth does not split', splitOf('ssss', 'mouth') ? 1 : 0, 0, 0],
  ['Amoxicillin 18 kg after a bite: 25 x 18 = 450 mg', amoxClavMg(18), 450, 0],
];
