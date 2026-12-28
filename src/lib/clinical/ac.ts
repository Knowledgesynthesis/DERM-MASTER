import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
export type Tone4 = 'ok' | 'warn' | 'stop' | 'info';
export interface Msg { tone: Tone4; title: string; body: string }
const r1 = (v: number) => Math.round(v * 10) / 10;

/* ───────────── the pore: four steps, and which drug hits which ───────────── */
export type Step = 'sebum' | 'plug' | 'cacnes' | 'inflam';
export const STEPS: { id: Step; name: string; what: string }[] = [
  { id: 'sebum', name: 'Sebum', what: 'Androgens make the oil gland grow and pour out oil.' },
  { id: 'plug', name: 'Plug', what: 'Sticky keratin cells stay in the pore instead of shedding.' },
  { id: 'cacnes', name: 'C. acnes', what: 'The bacterium thrives in trapped oil and splits it into irritating fatty acids.' },
  { id: 'inflam', name: 'Inflammation', what: 'Immune cells arrive, the wall leaks or bursts into the dermis.' },
];
export type Pore = Record<Step, number>;
export type PoreDrug = 'retinoid' | 'bpo' | 'clinda' | 'azelaic' | 'clasco' | 'doxy' | 'hormone' | 'iso';
/** Fraction left after the drug. Teaching sizes, not measurements. */
export const PORE_DRUGS: { id: PoreDrug; name: string; keep: Partial<Pore>; say: string }[] = [
  { id: 'retinoid', name: 'Topical retinoid', keep: { plug: 0.3, inflam: 0.75 }, say: 'loosens the plug and stops new ones: the base of nearly every plan' },
  { id: 'bpo', name: 'Benzoyl peroxide', keep: { cacnes: 0.2, plug: 0.8 }, say: 'kills C. acnes by oxidation, so no resistance; loosens the plug a little' },
  { id: 'clinda', name: 'Topical clindamycin', keep: { cacnes: 0.4, inflam: 0.75 }, say: 'slows C. acnes and calms; resistance builds if used alone' },
  { id: 'azelaic', name: 'Azelaic acid', keep: { plug: 0.6, cacnes: 0.6, inflam: 0.75 }, say: 'mild on three steps, fades dark marks, fits pregnancy' },
  { id: 'clasco', name: 'Clascoterone', keep: { sebum: 0.6, inflam: 0.85 }, say: 'blocks the androgen receptor in the skin, any sex' },
  { id: 'doxy', name: 'Doxycycline', keep: { cacnes: 0.45, inflam: 0.45 }, say: 'calms inflammation fast; a bridge of about 3 months' },
  { id: 'hormone', name: 'Pill or spironolactone', keep: { sebum: 0.5 }, say: 'turns the androgen signal down; for women and girls after menarche; slow, 3 to 6 months' },
  { id: 'iso', name: 'Isotretinoin', keep: { sebum: 0.15, plug: 0.25, cacnes: 0.35, inflam: 0.4 }, say: 'shrinks the gland and reaches all four steps' },
];
export function poreAfter(p: Pore, drugs: PoreDrug[]): Pore {
  const out = { ...p };
  for (const d of PORE_DRUGS) if (drugs.includes(d.id)) for (const s of STEPS) out[s.id] = out[s.id] * (d.keep[s.id] ?? 1);
  return { sebum: r1(clamp(out.sebum, 0, 10)), plug: r1(clamp(out.plug, 0, 10)), cacnes: r1(clamp(out.cacnes, 0, 10)), inflam: r1(clamp(out.inflam, 0, 10)) };
}
export type PoreLesion = 'normal' | 'micro' | 'closed' | 'open' | 'papule' | 'pustule' | 'nodule';
export function poreLesion(p: Pore, wideMouth: boolean): PoreLesion {
  if (p.plug < 2 && p.inflam < 3) return 'normal';
  if (p.inflam >= 7.5) return 'nodule';
  if (p.inflam >= 5) return 'pustule';
  if (p.inflam >= 3) return 'papule';
  if (p.plug < 4) return 'micro';
  return wideMouth ? 'open' : 'closed';
}
export const PORE_TEXT: Record<PoreLesion, { name: string; see: string; heal: string }> = {
  normal: { name: 'Quiet follicle', see: 'Oil and dead cells flow out. Nothing to see.', heal: 'Keep it this way: a retinoid holds clear skin clear.' },
  micro: { name: 'Microcomedo', see: 'Still too small to see. Every acne lesion begins here, which is why you treat the whole area and not the spots.', heal: 'A retinoid acts here.' },
  closed: { name: 'Closed comedo (whitehead)', see: 'Skin-colored 1 to 2 mm bump without a hole. Stretch the skin or light it from the side.', heal: 'Leaves no scar unless it inflames.' },
  open: { name: 'Open comedo (blackhead)', see: 'Wide pore with a dark plug. The dark color is oxidized melanin and oil, not dirt.', heal: 'Washing does not remove it.' },
  papule: { name: 'Inflammatory papule', see: 'Tender 2 to 5 mm bump: pink to red on light skin, violet-brown or darker brown on dark skin.', heal: 'Often leaves a flat dark mark on brown and black skin.' },
  pustule: { name: 'Pustule', see: 'A papule with a yellow-white top. White cells have filled the upper pore.', heal: 'Do not squeeze: the wall bursts inward.' },
  nodule: { name: 'Nodule', see: 'Deep, firm, painful lump. The wall has burst into the dermis, often in several follicles at once.', heal: 'High scar risk. Think isotretinoin, and a drop of triamcinolone for a single one.' },
};
export function poreWarnings(d: PoreDrug[]): Msg[] {
  const w: Msg[] = [];
  if ((d.includes('clinda') || d.includes('doxy')) && !d.includes('bpo') && !d.includes('iso')) w.push({ tone: 'warn', title: 'Antibiotic without benzoyl peroxide', body: 'Resistant C. acnes grows. Add benzoyl peroxide to every topical or oral antibiotic.' });
  if (d.includes('clinda') && d.includes('doxy')) w.push({ tone: 'warn', title: 'Two antibiotics', body: 'Topical plus oral antibiotic adds resistance and little effect. Keep one, add benzoyl peroxide and a retinoid.' });
  if (d.includes('iso') && d.includes('doxy')) w.push({ tone: 'stop', title: 'Isotretinoin with a tetracycline', body: 'Never together: raised pressure in the skull. Stop the tetracycline first.' });
  if (d.includes('iso') && d.includes('retinoid')) w.push({ tone: 'info', title: 'Two retinoids', body: 'Isotretinoin alone is enough and the skin is already dry. The topical retinoid returns afterwards as maintenance.' });
  return w;
}

/* ───────────── counting and grading ───────────── */
export type Sev = 'clear' | 'mild' | 'moderate' | 'severe';
/** Count table in the MSD Manual: any one criterion of the higher grade is enough. */
export function countSeverity(comedones: number, inflamed: number, cysts: number): Sev {
  const c = Math.max(0, comedones), i = Math.max(0, inflamed), n = Math.max(0, cysts), t = c + i + n;
  if (t === 0) return 'clear';
  if (n > 5 || c > 100 || i > 50 || t > 125) return 'severe';
  if (c >= 20 || i >= 15 || t >= 30) return 'moderate';
  return 'mild';
}
export const IGA_TEXT = ['Clear', 'Almost clear', 'Mild', 'Moderate', 'Severe'];
/** Our reading rule for the drawing. The real IGA is a look at the whole face, with no lesion numbers. */
export function iga(comedones: number, inflamed: number, nodules: number): number {
  const c = Math.max(0, comedones), i = Math.max(0, inflamed), n = Math.max(0, nodules);
  if (c + i + n === 0) return 0;
  if (n === 0 && c <= 5 && i <= 1) return 1;
  if (n >= 3 || i > 40) return 4;
  if (n >= 1 || i > 10 || c > 40) return 3;
  return 2;
}
/** FDA success: grade 0 or 1 and at least two grades better. */
export const igaSuccess = (before: number, after: number) => after <= 1 && before - after >= 2;
export const pctChange = (before: number, after: number) => (before > 0 ? Math.round(((after - before) / before) * 100) : 0);

/* ───────────── acne plan ───────────── */
export type Kind = 'comedonal' | 'mixed' | 'inflammatory' | 'nodular';
export interface PlanIn { kind: Kind; sev: 'mild' | 'moderate' | 'severe'; trunk: boolean; scars: boolean; age: number; female: boolean; pregnant: boolean; marks: boolean; prior: 'none' | 'topical' | 'antibiotic'; premenstrual: boolean }
export interface PlanOut { name: string; am: string[]; pm: string[]; pills: string[]; extra: string[]; weeks: { w: string; t: string }[]; next: string; alerts: Msg[]; hormonesFirst: boolean }
export function acnePlan(x: PlanIn): PlanOut {
  const age = clamp(x.age, 0, 60); const alerts: Msg[] = [];
  const preg = x.pregnant && x.female && age >= 10;
  const wash = 'Wash with a gentle, fragrance-free cleanser and lukewarm water. No scrub.';
  const spf = 'Light, noncomedogenic moisturizer, then sunscreen SPF 30 or more' + (x.marks ? ', tinted with iron oxide: visible light darkens marks on brown and black skin.' : '.');
  const calm = [{ w: 'Weeks 1 to 4', t: 'Dry, tight, maybe more spots. Expected. Space the retinoid out, add moisturizer, do not stop.' }, { w: 'Weeks 4 to 8', t: 'Fewer new spots. Old marks still show.' }, { w: 'Weeks 8 to 12', t: 'Judge now, with counts or a photo compared with day 1.' }];
  if (age < 1) return { name: age < 0.12 ? 'Newborn: leave it alone' : 'Infantile acne: treat, it can scar', am: ['Wash with water. No oils or thick creams.'], pm: age < 0.12 ? ['Nothing. Ketoconazole 2% cream if there are many spots.'] : ['Benzoyl peroxide 2.5% or a low-strength topical retinoid, thin layer (off-label at this age).'], pills: age < 0.12 ? [] : ['Oral erythromycin if inflamed; isotretinoin for scarring nodules, by a specialist.'], extra: ['Look for signs of puberty and fast growth.'], weeks: [{ w: 'Course', t: age < 0.12 ? 'Clears within weeks to 4 months.' : 'Usually lasts 6 to 12 months.' }], next: 'Growth spurt, genital growth or pubic hair: bone age, FSH, LH, testosterone, DHEA-S.', alerts, hormonesFirst: false };
  if (age < 7) return { name: 'Acne at 1 to under 7 years: find the androgen first', am: [wash], pm: ['Benzoyl peroxide 2.5% while the work-up runs.'], pills: [], extra: ['Growth chart, blood pressure, pubertal stage, any topical testosterone used by a parent.'], weeks: [{ w: 'This week', t: 'Refer to pediatric endocrinology. Bone age, testosterone, DHEA-S, LH, FSH.' }], next: 'Acne at this age is a hormone sign until shown otherwise.', alerts: [{ tone: 'stop', title: 'Red flag age', body: 'Healthy children of this age make almost no androgen. Look for an adrenal or gonadal source.' }], hormonesFirst: true };
  const am = [wash]; const pm = [wash]; const pills: string[] = []; const extra: string[] = [];
  let next = '';
  const inflamed = x.kind !== 'comedonal'; const bad = x.sev === 'severe' || x.kind === 'nodular';
  if (preg) {
    am.push(inflamed ? 'Benzoyl peroxide 2.5 to 5% with clindamycin 1%, thin layer.' : 'Azelaic acid 15 to 20%, thin layer.'); if (!am[1].startsWith('Azelaic')) pm.push('Azelaic acid 15 to 20%, thin layer.'); else pm.push('Azelaic acid again: it is a twice a day drug.');
    if (bad || x.sev === 'moderate') pills.push('Second or third trimester only, 4 to 6 weeks: cephalexin 500 mg twice a day or erythromycin (not the estolate).');
    alerts.push({ tone: 'stop', title: 'Pregnant or trying', body: 'No isotretinoin, tazarotene, tretinoin, adapalene, trifarotene, tetracyclines or spironolactone.' });
    next = 'Not better at 12 weeks: injection of triamcinolone into single nodules, or a dermatologist who treats in pregnancy.';
  } else {
    const ret = age < 9 ? 'adapalene 0.1%, off-label at this age' : x.trunk ? 'trifarotene 0.005% (one pump face, two pumps chest, shoulders and upper back; from 9 years)' : age < 12 ? 'adapalene 0.1% or trifarotene 0.005% (label from 9 years)' : 'adapalene 0.1% (no prescription) or 0.3%, or tretinoin 0.025% cream';
    pm.push(`Retinoid on dry skin: ${ret}. One pea for the whole face, three nights a week at first, then every night.`);
    pm.push('Moisturizer over it. If it stings, moisturizer first, then retinoid, then moisturizer.');
    if (inflamed || x.sev !== 'mild') am.push(x.trunk ? 'Benzoyl peroxide 5% wash on chest and back, 2 minutes, rinse. White towels. A 2.5% leave-on for the face.' : 'Benzoyl peroxide 2.5% thin layer, or a fixed gel with clindamycin if inflamed.');
    if (bad || (x.sev === 'moderate' && inflamed && x.prior !== 'none')) {
      if (age < 8) pills.push('Erythromycin, not a tetracycline, below 8 years.');
      else if (x.prior !== 'antibiotic') pills.push('Doxycycline 50 to 100 mg once or twice a day with food and a full glass of water, for about 12 weeks, never alone. Sarecycline by weight is the narrow choice from 9 years.');
    }
    if (x.female && age >= 14 && (x.premenstrual || x.prior === 'antibiotic')) pills.push('Hormonal choice: a combined pill (labels start at 14 or 15), or spironolactone 50 mg a day for 6 weeks, then 100 mg. Reliable contraception with spironolactone.');
    if (bad || x.scars || x.prior === 'antibiotic') extra.push('Isotretinoin now belongs in the talk: severe, scarring, distressing or resistant acne is a strong recommendation.');
    next = x.prior === 'antibiotic' || bad ? 'Not clearly better at 8 to 12 weeks, or new scars at any time: isotretinoin.' : x.prior === 'topical' ? 'Not better at 12 weeks: check use, then hormone therapy or isotretinoin. Do not start a second antibiotic course.' : 'Not better at 8 to 12 weeks: ask how it is really used, raise the strength, add what is missing, then an oral drug.';
    if (x.female && age >= 9) alerts.push({ tone: 'info', title: 'Ask about pregnancy plans', body: 'Stop topical retinoids when trying to conceive. Tetracyclines and spironolactone need contraception.' });
  }
  am.push(spf);
  if (x.scars) extra.push('Scars are forming: treat harder and sooner. Remodeling of old scars comes after control.');
  if (x.marks) extra.push('Flat dark marks are not scars. Retinoid and azelaic acid fade them over months; every new spot adds one.');
  if (x.premenstrual && x.female && age >= 10) extra.push('Ask about irregular periods, hair on lip and chin, thinning scalp hair. If present, test free or total testosterone and DHEA-S.');
  return { name: preg ? 'Pregnancy-safe plan' : bad ? 'Severe: start strong, plan for isotretinoin' : x.sev === 'moderate' ? 'Moderate: combine at least two mechanisms' : x.kind === 'comedonal' ? 'Comedones: the retinoid does the work' : 'Mild: retinoid plus benzoyl peroxide', am, pm, pills, extra, weeks: calm, next, alerts, hormonesFirst: false };
}
/** Weeks of oral antibiotic so far. */
export function antibioticReview(weeks: number): Msg & { days: number } {
  const w = clamp(weeks, 0, 104); const days = Math.round(w * 7);
  if (w < 8) return { days, tone: 'info', title: 'Too early to judge', body: 'Full effect takes 12 weeks or more. Keep the retinoid and benzoyl peroxide going.' };
  if (w <= 17) return { days, tone: 'ok', title: 'Decision time: stop or change', body: 'Review at 3 to 4 months. Clear: stop the pill, keep the topicals. Not clear: change the class of treatment, not the antibiotic.' };
  return { days, tone: 'stop', title: 'Too long', body: 'More than 4 months breeds resistance and yeast or gram-negative folliculitis. Move to hormone therapy or isotretinoin.' };
}
export function sarecycline(kg: number): number | null { const w = Number.isFinite(kg) ? kg : 0; return w < 33 || w > 136 ? null : w < 55 ? 60 : w < 85 ? 100 : 150; }

/* ───────────── isotretinoin ───────────── */
export interface IsoOut { perKg: number; totalMg: number; days: number; months: number; band: Msg }
export function isoCourse(kg: number, mgDay: number, target: number): IsoOut {
  const w = clamp(kg, 25, 200), m = clamp(mgDay, 5, 200), t = clamp(target, 60, 250);
  const perKg = m / w, totalMg = Math.round(w * t), days = Math.ceil(totalMg / m), months = r1(days / 30.4);
  const band: Msg = perKg < 0.25 ? { tone: 'info', title: 'Low dose', body: 'Dry lips are milder and a flare is less likely. The course gets long; monthly checks go on.' }
    : perKg < 0.5 ? { tone: 'info', title: 'Below the label dose', body: 'A fair start for the first 4 weeks, above all with many macrocomedones or nodules.' }
    : perKg <= 1.05 ? { tone: 'ok', title: 'Label dose: 0.5 to 1 mg/kg a day', body: 'Start near 0.5 for 4 weeks, then go toward 1 if it is tolerated.' }
    : perKg <= 2 ? { tone: 'warn', title: 'Above 1 mg/kg a day', body: 'The label keeps this for very severe scarring or truncal disease, up to 2 mg/kg.' }
    : { tone: 'stop', title: 'Above the label maximum', body: 'Over 2 mg/kg a day. Lower it.' };
  return { perKg: Math.round(perKg * 100) / 100, totalMg, days, months, band };
}
export function relapseHR(targetA: number, targetB: number) { return Math.round(Math.pow(0.996, clamp(targetB, 0, 300) - clamp(targetA, 0, 300)) * 100) / 100; }

/* ───────────── retinoid ramp ───────────── */
export interface RampIn { strength: 1 | 2 | 3; dry: number; cushion: boolean; plan: 'ramp' | 'nightly' | 'slow'; bpoNight: boolean }
export const nightOn = (n: number, plan: RampIn['plan']) => {
  const wk = Math.floor(n / 7), d = n % 7;
  if (plan === 'nightly') return true;
  const a = plan === 'ramp' ? 2 : 4, b = plan === 'ramp' ? 4 : 8;
  if (wk < a) return d === 0 || d === 2 || d === 4;
  if (wk < b) return d % 2 === 0;
  return true;
};
/** Teaching curve of redness and peeling, 0 to 10, one value per night. Tolerance grows with each use. */
export function rampCurve(x: RampIn, nights = 84): { used: boolean; red: number; benefit: number }[] {
  const out: { used: boolean; red: number; benefit: number }[] = []; let red = 0, tol = 0, uses = 0;
  const irritant = [0, 1.15, 1.6, 2.2][x.strength] * (0.7 + clamp(x.dry, 0, 10) * 0.07) * (x.cushion ? 0.65 : 1) * (x.bpoNight ? 1.35 : 1);
  for (let n = 0; n < clamp(nights, 1, 200); n++) {
    const used = nightOn(n, x.plan);
    red = red * 0.8 + (used ? irritant * (1 - tol) : 0); if (used) { tol = Math.min(0.88, tol + 0.024); uses++; }
    out.push({ used, red: r1(clamp(red, 0, 10)), benefit: r1(clamp(70 * (1 - Math.exp(-((n + 1) * 0.6 + uses * 0.8) / 62)), 0, 70)) });
  }
  return out;
}

/* ───────────── rosacea ───────────── */
export type RosF = 'erythema' | 'phyma' | 'flushing' | 'papules' | 'telang' | 'burning' | 'dry' | 'edema' | 'eye';
export const ROS: { id: RosF; name: string; cls: 'diagnostic' | 'major' | 'minor' | 'eye'; look: string; tx: string }[] = [
  { id: 'erythema', name: 'Persistent central erythema', cls: 'diagnostic', look: 'Pink-red on light skin. On dark skin a dusky or violet-brown warmth across nose and cheeks that you find by touch, by pressing with a glass slide, and by asking about heat and stinging.', tx: 'Brimonidine 0.33% gel or oxymetazoline 1% cream once each morning; pulsed light or vascular laser, with care on dark skin (pigment change).' },
  { id: 'phyma', name: 'Phyma (thick skin, mostly nose)', cls: 'diagnostic', look: 'Thick, bumpy skin with wide pores, mostly in men.', tx: 'Inflamed and soft: oral doxycycline or isotretinoin. Firm and burnt out: laser or surgical reshaping.' },
  { id: 'flushing', name: 'Flushing', cls: 'major', look: 'Minutes of heat and color after sun, wine, spice or stress.', tx: 'Remove the trigger, cool the face. A beta blocker or a vasoconstrictor cream has weak evidence.' },
  { id: 'papules', name: 'Papules and pustules', cls: 'major', look: 'Dome-shaped 1 to 3 mm bumps, no comedones.', tx: 'Ivermectin 1% cream once a day, or metronidazole 0.75% or azelaic acid 15% twice a day. More than a few: add doxycycline 40 mg modified release, or minocycline ER 40 mg, once a day.' },
  { id: 'telang', name: 'Telangiectasia', cls: 'major', look: 'Fine visible vessels on cheeks, not only on the nose wings. Hard to see on dark skin: use a dermatoscope.', tx: 'Vascular laser, pulsed light or electrocautery. Creams do not remove vessels.' },
  { id: 'burning', name: 'Burning or stinging', cls: 'minor', look: 'Cream and sunscreen sting.', tx: 'Fragrance-free cleanser, moisturizer, mineral sunscreen SPF 30 or more. Few products.' },
  { id: 'dry', name: 'Dry, rough skin', cls: 'minor', look: 'Fine scale in the center of the face.', tx: 'Moisturizer daily. Rule out seborrheic dermatitis if the scale is greasy.' },
  { id: 'edema', name: 'Swelling', cls: 'minor', look: 'Soft or firm swelling of the mid-face, sometimes lasting.', tx: 'Treat the inflammation. Lasting firm swelling needs a dermatologist.' },
  { id: 'eye', name: 'Eye: grit, styes, red lids', cls: 'eye', look: 'Lid-margin vessels, blepharitis, chalazia, red eye. It may come years before the skin, above all in children.', tx: 'Warm compresses and lid hygiene daily. Doxycycline from 8 years; erythromycin for the young. Pain, light sensitivity or blurred sight: eye doctor the same day.' },
];
export function rosaceaDx(f: RosF[]): Msg & { sure: boolean } {
  const has = (c: string) => ROS.filter((r) => r.cls === c && f.includes(r.id));
  const d = has('diagnostic'), m = has('major');
  if (d.length) return { sure: true, tone: 'ok', title: 'Rosacea', body: `One diagnostic feature is enough: ${d.map((x) => x.name.toLowerCase()).join(' and ')}.` };
  if (m.length >= 2) return { sure: true, tone: 'ok', title: 'Rosacea', body: `Two major features together: ${m.map((x) => x.name.toLowerCase()).join(', ')}.` };
  if (m.length === 1 || f.includes('eye')) return { sure: false, tone: 'warn', title: 'Suspected, not proven', body: `${m.length ? 'One major feature' : 'Eye signs alone'}. Look for persistent central erythema, which dark skin hides, and for a second major feature.` };
  if (f.length) return { sure: false, tone: 'info', title: 'Not enough', body: 'Minor features support the diagnosis but never make it. Think of irritant contact dermatitis.' };
  return { sure: false, tone: 'info', title: 'Nothing chosen', body: 'Tap features on the list.' };
}

/* ───────────── the red face ───────────── */
export type FaceDx = 'rosacea' | 'acne' | 'lupus' | 'seb' | 'perioral' | 'dm' | 'steroid' | 'contact';
export type Clue = 'comedo' | 'pustule' | 'greasy' | 'telang' | 'flush' | 'sun' | 'weak' | 'steroid' | 'itch' | 'oneage' | 'heliotrope';
export const CLUES: { id: Clue; name: string }[] = [
  { id: 'comedo', name: 'Comedones' }, { id: 'pustule', name: 'Papules or pustules' }, { id: 'greasy', name: 'Greasy yellow scale' }, { id: 'telang', name: 'Visible vessels' }, { id: 'flush', name: 'Flushing with heat or wine' }, { id: 'sun', name: 'Began after sun' }, { id: 'weak', name: 'Weak thighs or shoulders' }, { id: 'steroid', name: 'Steroid cream, spray or inhaler' }, { id: 'itch', name: 'Itch is the main symptom' }, { id: 'oneage', name: 'All bumps look alike' }, { id: 'heliotrope', name: 'Violet, swollen upper lids' },
];
export const FACE_DX: { id: FaceDx; name: string; map: Record<string, number>; spares: string[]; clues: Partial<Record<Clue, number>>; key: string; next: string; hue: 'red' | 'violet' }[] = [
  { id: 'rosacea', name: 'Rosacea', map: { cheek: 0.8, nosebridge: 0.7, nosetip: 0.8, chin: 0.6, glabella: 0.5, forehead: 0.4 }, spares: ['upperlid', 'vermilionborder'], clues: { flush: 3, telang: 2, pustule: 1, comedo: -4, greasy: -1 }, key: 'Convex center of the face, vessels, no comedones.', next: 'Treat by feature. Ask about the eyes.', hue: 'red' },
  { id: 'acne', name: 'Acne', map: { forehead: 0.7, cheek: 0.7, chin: 0.7, jaw: 0.6, nosetip: 0.4 }, spares: ['upperlid', 'lowerlid'], clues: { comedo: 5, pustule: 1, oneage: -2, flush: -1 }, key: 'Comedones settle it, whatever the age.', next: 'Retinoid plus benzoyl peroxide.', hue: 'red' },
  { id: 'lupus', name: 'Malar rash of lupus', map: { cheek: 0.9, nosebridge: 0.9 }, spares: ['fold', 'upperlid', 'chin', 'vermilionborder'], clues: { sun: 3, pustule: -3, comedo: -3, greasy: -2, flush: -1 }, key: 'Cheeks and nose bridge, folds spared, no pustules.', next: 'ANA, blood count, urine protein. See cutaneous lupus.', hue: 'violet' },
  { id: 'seb', name: 'Seborrheic dermatitis', map: { fold: 0.9, glabella: 0.8, hairline: 0.7, ear: 0.5, chin: 0.3 }, spares: ['vermilionborder', 'upperlid'], clues: { greasy: 5, itch: 1, pustule: -2, comedo: -2 }, key: 'Folds beside the nose, brows and hairline with greasy scale. On dark skin pale or ring-shaped patches.', next: 'Ketoconazole 2% cream; short low-potency steroid.', hue: 'red' },
  { id: 'perioral', name: 'Periorificial dermatitis', map: { upperlip: 0.8, chin: 0.8, fold: 0.6, lowerlid: 0.4 }, spares: ['vermilionborder', 'cheek', 'forehead'], clues: { oneage: 2, steroid: 3, pustule: 1, comedo: -4, flush: -1, greasy: -1 }, key: 'Small bumps around the mouth with a clear ring next to the lips.', next: 'Stop the steroid and every extra cream. Topical metronidazole or erythromycin.', hue: 'red' },
  { id: 'dm', name: 'Dermatomyositis', map: { upperlid: 0.9, cheek: 0.7, fold: 0.7, forehead: 0.5, nosebridge: 0.5 }, spares: [], clues: { heliotrope: 5, weak: 4, itch: 1, sun: 2, pustule: -2, comedo: -2 }, key: 'Violet lids and a rash that enters the folds.', next: 'Look at knuckles and nail folds, test strength, CK. In adults search for cancer.', hue: 'violet' },
  { id: 'steroid', name: 'Steroid acne or steroid rosacea', map: { cheek: 0.7, chin: 0.6, forehead: 0.5, upperlip: 0.4, nosetip: 0.4 }, spares: ['fold'], clues: { steroid: 4, oneage: 4, pustule: 1, comedo: -3, telang: 1 }, key: 'Uniform bumps at one stage, weeks after a steroid.', next: 'Stop the steroid; warn that it flares first.', hue: 'red' },
  { id: 'contact', name: 'Contact dermatitis', map: { upperlid: 0.6, lowerlid: 0.6, cheek: 0.5, vermilionborder: 0.5, preauricular: 0.4 }, spares: [], clues: { itch: 4, pustule: -2, comedo: -3, greasy: -1, flush: -1 }, key: 'Itch, sharp or drip-shaped edges, lids first.', next: 'Stop new products; patch test if it lasts.', hue: 'red' },
];
export function rankFace(regions: string[], clues: Clue[]): { id: FaceDx; name: string; score: number; why: string[] }[] {
  const max = 100;
  return FACE_DX.map((d) => {
    let s = 0; const why: string[] = [];
    const hit = regions.filter((r) => d.map[r]); const stray = regions.filter((r) => !d.map[r]); const broke = regions.filter((r) => d.spares.includes(r));
    const typical = Object.keys(d.map).length;
    s += hit.reduce((a, r) => a + d.map[r] * 2.2, 0) - stray.length * 0.8 - broke.length * 3;
    if (regions.length) s -= (typical - hit.length) * 0.45;
    if (broke.length) why.push(`it should spare ${broke.length === 1 ? 'one' : 'some'} of the areas you marked`);
    for (const c of clues) { const w = d.clues[c] ?? 0; s += w; if (w >= 2) why.push(`fits: ${CLUES.find((q) => q.id === c)!.name.toLowerCase()}`); if (w <= -2) why.push(`against: ${CLUES.find((q) => q.id === c)!.name.toLowerCase()}`); }
    return { id: d.id, name: d.name, score: Math.round(clamp(s * 6, 0, max)), why };
  }).sort((a, b) => b.score - a.score);
}

/* ───────────── hidradenitis: counts, stage, response ───────────── */
export interface HsCount { nodules: number; abscesses: number; tunnels: number; scars: number }
const cnt = (v: number) => Math.max(0, Math.round(Number.isFinite(v) ? v : 0));
export const ihs4 = (c: HsCount) => cnt(c.nodules) + 2 * cnt(c.abscesses) + 4 * cnt(c.tunnels);
export const ihs4Band = (s: number): 'none' | 'mild' | 'moderate' | 'severe' => (s <= 0 ? 'none' : s <= 3 ? 'mild' : s <= 10 ? 'moderate' : 'severe');
export const anCount = (c: HsCount) => cnt(c.nodules) + cnt(c.abscesses);
export function hurley(c: HsCount, joined: boolean): 0 | 1 | 2 | 3 {
  if (joined && cnt(c.tunnels) >= 2) return 3;
  if (cnt(c.tunnels) > 0 || cnt(c.scars) > 0) return 2;
  return anCount(c) > 0 ? 1 : 0;
}
export interface Hiscr { ok: boolean; pct: number; ok75: boolean; why: string }
/** HiSCR50: abscess plus nodule count down by at least half, no more abscesses, no more draining tunnels than at the start. */
export function hiscr(a: HsCount, b: HsCount): Hiscr {
  const A = anCount(a), B = anCount(b);
  if (A === 0) return { ok: false, pct: 0, ok75: false, why: 'No abscess or nodule at the start, so the response cannot be measured.' };
  const pct = Math.round(((A - B) / A) * 100);
  const noNew = cnt(b.abscesses) <= cnt(a.abscesses) && cnt(b.tunnels) <= cnt(a.tunnels);
  const ok = B <= A / 2 && noNew;
  const why = !noNew ? (cnt(b.abscesses) > cnt(a.abscesses) ? 'More abscesses than at the start: not a responder, whatever the total.' : 'A new draining tunnel: not a responder, whatever the total.') : ok ? 'At least half of the nodules and abscesses are gone and nothing new drains.' : 'The count fell by less than half.';
  return { ok, pct, ok75: B <= A / 4 && noNew, why };
}
export type HsBad = 'ibd' | 'hf' | 'tb' | 'mood' | 'preg' | 'candida';
export interface HsIn { stage: 1 | 2 | 3; female: boolean; age: number; kg: number; bad: HsBad[]; prior: 'none' | 'antibiotic' | 'biologic' }
export interface HsRow { id: string; name: string; dose: string; drug?: number; placebo?: number; trial?: string; state: 'now' | 'next' | 'avoid' | 'wait'; why: string }
export function hsLadder(x: HsIn): HsRow[] {
  const kid = x.age < 12, teen = x.age < 18, light = x.kg < 30, has = (b: HsBad) => x.bad.includes(b); const bioNow = x.stage === 3 || (x.stage === 2 && x.prior !== 'none');
  const bio = (block: string | null, why: string): Pick<HsRow, 'state' | 'why'> => (block ? { state: 'avoid', why: block } : { state: bioNow ? 'now' : 'next', why });
  const rows: HsRow[] = [
    { id: 'clinda', name: 'Topical clindamycin 1%', dose: 'twice a day to active areas, with a benzoyl peroxide or chlorhexidine wash', state: x.stage === 1 ? 'now' : 'next', why: x.stage === 1 ? 'First drug for a few lesions.' : 'Only an add-on once tunnels exist.' },
    { id: 'ilk', name: 'Triamcinolone into the lump', dose: '10 mg/mL, a few tenths of a mL', state: 'now', why: 'One painful nodule: relief within a day. Not into an infected abscess.' },
    x.age < 8 ? { id: 'doxy', name: 'Oral antibiotic', dose: 'no tetracycline below 8 years', state: 'avoid', why: 'Teeth. Ask a specialist; at this age look for early puberty first.' }
      : has('preg') ? { id: 'doxy', name: 'Doxycycline', dose: '100 mg once or twice a day', state: 'avoid', why: 'Pregnancy: no tetracyclines.' }
      : { id: 'doxy', name: 'Doxycycline', dose: '100 mg once or twice a day, 12 weeks', drug: 40, trial: 'cohort, week 12, no placebo group', state: x.prior === 'none' ? 'now' : 'wait', why: x.prior === 'none' ? 'First pill for several lesions.' : 'Already tried. Do not repeat for months.' },
    { id: 'clirif', name: 'Clindamycin plus rifampin', dose: '300 mg of each, twice a day, 10 to 12 weeks', drug: 48, trial: 'same cohort, no placebo group', state: x.prior === 'biologic' ? 'wait' : x.stage >= 2 ? 'next' : 'wait', why: `No better than a tetracycline in the cohort (48 against 40%, P = 0.26).${x.female ? ' Rifampin cancels the birth control pill.' : ''}` },
  ];
  if (x.female) rows.push({ id: 'spiro', name: 'Spironolactone', dose: '25 to 200 mg a day (adult series)', state: has('preg') ? 'avoid' : x.age >= 12 ? 'next' : 'wait', why: has('preg') ? 'Pregnancy: feminizes a male fetus.' : 'Premenstrual flares, acne or polycystic ovaries. Weak evidence.' });
  const under = kid ? 'Not approved below 12 years.' : light ? 'Label starts at 30 kg.' : null;
  const adaDose = !kid && teen && x.kg < 60 ? '80 mg on day 1, then 40 mg every 2 weeks from day 8' : '160 mg day 1, 80 mg day 15, then 40 mg every week from day 29';
  const secDose = teen ? (x.kg < 90 ? '150 mg weeks 0 to 4 weekly, then every 4 weeks' : '300 mg weeks 0 to 4 weekly, then every 4 weeks') : '300 mg weeks 0 to 4 weekly, then every 4 weeks, or every 2 if needed';
  const tb = has('tb') ? 'Untreated latent tuberculosis: start preventive treatment first.' : null;
  rows.push(
    { id: 'ada', name: 'Adalimumab', dose: adaDose, drug: 59, placebo: 28, trial: 'PIONEER II, week 12 (PIONEER I: 42 against 26%)', ...bio(under ?? tb ?? (has('hf') ? 'Heart failure can worsen on a TNF blocker.' : null), has('ibd') ? 'Best match: it also treats Crohn disease.' : 'Label from 12 years.') },
    { id: 'sec', name: 'Secukinumab', dose: secDose, drug: 46, placebo: 31, trial: 'SUNRISE, week 16, every 4 weeks (SUNSHINE: 42 against 34%, not significant)', ...bio(under ?? tb ?? (has('ibd') ? 'IL-17 blockers can start or worsen inflammatory bowel disease.' : null), 'Label from 12 years since March 2026.') },
    { id: 'bim', name: 'Bimekizumab', dose: '320 mg every 2 weeks to week 16, then every 4 weeks', drug: 52, placebo: 32, trial: 'BE HEARD II, week 16 (BE HEARD I: 48 against 29%)', ...bio(teen ? 'Adults only so far.' : tb ?? (has('ibd') ? 'Avoid in active inflammatory bowel disease.' : has('mood') ? 'Suicidal thoughts 1.9 against 0.7% in 16 weeks: weigh it, choose another first.' : null), has('candida') ? 'Expect thrush: 8% on every-2-week dosing.' : 'Blocks IL-17A and F. Check liver enzymes.') },
    { id: 'inf', name: 'Infliximab', dose: 'infusion, dose by a specialist', state: x.prior === 'biologic' && !kid && !tb && !has('hf') ? 'next' : 'wait', why: 'Off-label; strong recommendation in 2026 for moderate to severe disease.' },
    { id: 'upa', name: 'Upadacitinib', dose: '30 mg once a day (trial dose, not approved for HS)', drug: 49, placebo: 28, trial: 'Step-Up HS, week 16, after a biologic failed, age 12 and up', state: x.prior === 'biologic' && !kid && !has('preg') ? 'next' : 'wait', why: 'Off-label in December 2026. After a biologic has failed.' },
  );
  return rows;
}
export function hsSurgery(stage: 1 | 2 | 3): Msg {
  if (stage === 1) return { tone: 'info', title: 'Small knife', body: 'One stubborn nodule: 5 to 8 mm punch, which removes the follicle. Cutting and draining brings hours of relief, then it returns: 100% in one series.' };
  if (stage === 2) return { tone: 'ok', title: 'Deroof the tunnel', body: 'Lift the roof off, scrape the floor, leave it open. 17% came back in a series of 73 lesions. Office procedure under local anesthetic.' };
  return { tone: 'warn', title: 'Wide excision, on top of a biologic', body: 'Remove the whole field and let it heal by itself or graft it: 27% recurrence in one series against 43% after limited surgery. Adalimumab can go on through surgery.' };
}

export const TESTS: SelfTest[] = [
  ['IHS4: 4 nodules, 2 abscesses, 1 tunnel = 4 + 4 + 4', ihs4({ nodules: 4, abscesses: 2, tunnels: 1, scars: 3 }), 12, 0],
  ['IHS4 of 10 is still moderate', ihs4Band(10) === 'moderate' && ihs4Band(11) === 'severe' && ihs4Band(3) === 'mild' ? 1 : 0, 1, 0],
  ['HiSCR: 8 to 4 with no new tunnel is met', hiscr({ nodules: 6, abscesses: 2, tunnels: 1, scars: 0 }, { nodules: 3, abscesses: 1, tunnels: 1, scars: 0 }).ok ? 1 : 0, 1, 0],
  ['HiSCR: 8 to 2 but one new tunnel fails', hiscr({ nodules: 6, abscesses: 2, tunnels: 1, scars: 0 }, { nodules: 2, abscesses: 0, tunnels: 2, scars: 0 }).ok ? 1 : 0, 0, 0],
  ['Isotretinoin 60 kg, 40 mg/day, 120 mg/kg: 7200/40', isoCourse(60, 40, 120).days, 180, 0],
  ['Isotretinoin 70 kg, 150 mg/kg total', isoCourse(70, 60, 150).totalMg, 10500, 0],
  ['Isotretinoin mg/kg: 40/60', isoCourse(60, 40, 120).perKg, 0.67, 0.001],
  ['Relapse HR for 30 mg/kg more: 0.996^30', relapseHR(120, 150), 0.89, 0.001],
  ['IGA 3 to 1 is a success', igaSuccess(3, 1) ? 1 : 0, 1, 0],
  ['IGA 2 to 1 is not', igaSuccess(2, 1) ? 1 : 0, 0, 0],
  ['IGA 4 to 2 is not', igaSuccess(4, 2) ? 1 : 0, 0, 0],
  ['Doxycycline 12 weeks in days', antibioticReview(12).days, 84, 0],
  ['Sarecycline 60 kg', sarecycline(60) ?? 0, 100, 0],
  ['Counts 25 comedones, 10 inflamed = moderate', countSeverity(25, 10, 0) === 'moderate' ? 1 : 0, 1, 0],
  ['Rosacea leads for a flushed center with vessels', rankFace(['cheek', 'nosetip', 'chin'], ['flush', 'telang'])[0].id === 'rosacea' ? 1 : 0, 1, 0],
];
