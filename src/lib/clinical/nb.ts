import type { SelfTest } from './types';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
const r1 = (v: number) => Math.round(v * 10) / 10;
export type VTone = 'ok' | 'warn' | 'stop' | 'info';

/* ───────────── newborn-clock: what is expected on which day ───────────── */

export type RashId = 'peel' | 'acro' | 'cutis' | 'harlequin' | 'milia' | 'sebaceous' | 'suck' | 'tnpm' | 'etn' | 'crystallina' | 'rubra' | 'ncp' | 'seb' | 'salmon' | 'melano' | 'jaundice';
export interface NewbornRash {
  id: RashId; name: string; from: number; to: number; peak: [number, number]; freq: string;
  light: string; dark: string; site: string; smear: string; act: string;
  marks: Record<string, number>; hue: 'red' | 'violet' | 'blue' | 'yellow' | 'pale' | 'gray' | 'orange' | 'brown';
}
/** Days are typical windows for a term baby. The 60-day axis cuts off findings that last longer. */
export const RASHES: NewbornRash[] = [
  { id: 'etn', name: 'Erythema toxicum', from: 0, to: 14, peak: [1, 4], freq: '22% of Thai newborns; 40 to 70% in older US estimates', light: 'Blotchy red macules 1 to 3 cm wide with a 1 to 2 mm papule or pustule in the middle.', dark: 'The blotch reads dusky violet or barely shows; look for the tiny yellow-white pustule and feel the small bump.', site: 'Face, trunk, buttocks, upper arms and thighs. Spares palms and soles.', smear: 'Sheets of eosinophils, no organisms.', act: 'Well baby, typical picture: no test, no treatment. Single spots come and go within a day; the crop is over in 5 to 7 days.', marks: { cheeks: 0.4, chest: 0.9, abdomen: 0.8, armF: 0.6, thighF: 0.6, upperBack: 0.8, lowerBack: 0.6, buttocks: 0.7, armB: 0.5, thighB: 0.5 }, hue: 'red' },
  { id: 'tnpm', name: 'Pustular melanosis', from: 0, to: 30, peak: [0, 2], freq: '5% of Black newborns, under 1% of white newborns', light: 'Fragile 2 to 3 mm pustules with no red base, then pale brown freckles with a rim of scale.', dark: 'Same pustules, then dark brown freckles with a fine white collarette that stand out clearly.', site: 'Forehead, chin, neck, back, buttocks. Palms and soles can be involved.', smear: 'Neutrophils, few eosinophils, no organisms.', act: 'Present at birth in a well baby: no treatment. The brown marks fade over 3 to 4 weeks, sometimes months.', marks: { forehead: 0.6, chin: 0.8, neck: 0.8, chest: 0.4, upperBack: 0.6, lowerBack: 0.8, buttocks: 0.6, nape: 0.7, palm: 0.3, sole: 0.3 }, hue: 'brown' },
  { id: 'milia', name: 'Milia', from: 0, to: 40, peak: [0, 28], freq: '16.5% to about 50%', light: 'Firm white 1 to 2 mm dots, no redness.', dark: 'Firm white or cream 1 to 2 mm dots, easier to see than on light skin.', site: 'Nose, cheeks, chin, forehead.', smear: 'Not needed. Each is a tiny keratin cyst.', act: 'Do not squeeze. They drop out in the first month, some in month 2 or 3.', marks: { midface: 0.9, cheeks: 0.6, chin: 0.5, forehead: 0.4 }, hue: 'pale' },
  { id: 'sebaceous', name: 'Sebaceous hyperplasia', from: 0, to: 45, peak: [0, 21], freq: '61% of Thai newborns', light: 'Even carpet of pinpoint yellow-white dots at the pores, no redness.', dark: 'Even yellow-cream pinpoint dots over the nose.', site: 'Nose and upper lip.', smear: 'Not needed. Oil glands enlarged by maternal androgens.', act: 'Fades as the hormones fall. Nothing to do.', marks: { midface: 1 }, hue: 'yellow' },
  { id: 'crystallina', name: 'Miliaria crystallina', from: 0, to: 21, peak: [3, 14], freq: 'miliaria of all kinds: up to 40% of infants', light: 'Dewdrops: 1 to 2 mm clear blisters that wipe off, no redness.', dark: 'Same clear dewdrops, then fine bran-like scale.', site: 'Forehead, neck, upper trunk.', smear: 'Not needed. Sweat trapped in the stratum corneum.', act: 'Cool the baby, remove a layer, lower the incubator temperature. Gone within days.', marks: { forehead: 0.9, neck: 0.8, chest: 0.8, upperBack: 0.6 }, hue: 'gray' },
  { id: 'rubra', name: 'Miliaria rubra', from: 10, to: 60, peak: [14, 45], freq: 'usually after week 2, warm rooms', light: 'Many 1 to 3 mm red papules, none sitting on a hair follicle.', dark: 'Fine violet-brown or skin-colored bumps that feel like sandpaper.', site: 'Neck, trunk, under wraps and occlusion.', smear: 'Not needed. Sweat leaks inside the living epidermis.', act: 'Cool and uncover. No thick ointment on top.', marks: { neck: 1, chest: 0.8, upperBack: 0.8, axilla: 0.7, midface: 0.2 }, hue: 'red' },
  { id: 'ncp', name: 'Neonatal cephalic pustulosis', from: 10, to: 60, peak: [14, 35], freq: 'up to 20% (called neonatal acne)', light: 'Small red papules and pustules, no blackheads.', dark: 'Violet-brown papules and pustules; leaves brown or pale marks that fade.', site: 'Cheeks, forehead, chin, scalp.', smear: 'Malassezia yeast is often found; no test needed.', act: 'Wash with water and wait. If there are many, ketoconazole 2% cream. True comedones after 6 weeks mean infantile acne.', marks: { cheeks: 1, forehead: 0.6, chin: 0.7, scalp: 0.3 }, hue: 'red' },
  { id: 'seb', name: 'Seborrheic dermatitis', from: 21, to: 60, peak: [28, 60], freq: 'starts at 3 weeks to 3 months', light: 'Greasy yellow scale on salmon-pink skin, no distress.', dark: 'Greasy scale over pale or gray-brown skin in the folds; the pale color can be the main sign.', site: 'Scalp, brows, behind the ears, neck, armpits, groin folds.', smear: 'Not needed.', act: 'Bland oil or petrolatum, soft brush. Short course of low-potency steroid for inflamed folds.', marks: { scalp: 1, scalpB: 0.7, forehead: 0.5, neck: 0.6, axilla: 0.6, groin: 0.6 }, hue: 'orange' },
  { id: 'salmon', name: 'Salmon patch (nevus simplex)', from: 0, to: 60, peak: [0, 60], freq: '36% of Thai newborns', light: 'Flat pink-red patch that blanches and deepens with crying.', dark: 'Flat darker red-brown or violet patch; press and watch the color empty.', site: 'Glabella, upper eyelids, nape.', smear: 'None.', act: 'Eyelid marks fade within months, the glabella over a few years, the nape often stays. A one-sided patch on forehead or eyelid that does not fade is a port-wine question.', marks: { forehead: 0.9, nape: 1, midface: 0.3 }, hue: 'red' },
  { id: 'melano', name: 'Dermal melanocytosis', from: 0, to: 60, peak: [0, 60], freq: 'commonest in Asian and Black babies; 67% of Thai newborns', light: 'Flat slate-blue patch, cm to tens of cm, no tenderness, does not blanch.', dark: 'Flat blue-black patch that can be subtle; use bright side light.', site: 'Sacrum and buttocks, sometimes shoulders.', smear: 'None.', act: 'Chart it with size and site at the first exam so it is never mistaken for a bruise. Most fade by early childhood.', marks: { lowerBack: 1, buttocks: 1, upperBack: 0.25 }, hue: 'blue' },
  { id: 'cutis', name: 'Cutis marmorata', from: 0, to: 45, peak: [0, 28], freq: 'common with cold', light: 'Lacy red-blue net, gone on warming.', dark: 'Lacy violet-brown net, easiest to see on the thighs.', site: 'Trunk and limbs, both sides.', smear: 'None.', act: 'Warm the baby. A net that stays warm or cold, on one limb, or with thin skin is cutis marmorata telangiectatica congenita.', marks: { chest: 0.4, abdomen: 0.5, thighF: 0.9, shin: 0.9, armF: 0.6, forearmF: 0.6, thighB: 0.9, calf: 0.9, lowerBack: 0.4 }, hue: 'violet' },
  { id: 'harlequin', name: 'Harlequin color change', from: 1, to: 21, peak: [2, 5], freq: 'up to 10% of term babies', light: 'Lower half of the body turns red, upper half pale, with a sharp midline.', dark: 'One half looks darker and warmer, the other paler; the straight midline is the clue.', site: 'Whole side that is down.', smear: 'None.', act: 'Turn the baby. It lasts 30 seconds to 20 minutes. Not related to harlequin ichthyosis.', marks: { chest: 0.6, abdomen: 0.6, thighF: 0.5, shin: 0.5 }, hue: 'red' },
  { id: 'acro', name: 'Acrocyanosis', from: 0, to: 2, peak: [0, 1], freq: 'nearly every newborn', light: 'Blue hands and feet, pink lips.', dark: 'Gray-blue palms, soles and nail beds. Look at the tongue and gums for the true answer.', site: 'Hands, feet, around the mouth.', smear: 'None.', act: 'Pink tongue and normal saturation: reassure. Blue tongue is central cyanosis: act at once.', marks: { palm: 1, handB: 1, foot: 1, sole: 1, wrist: 0.4, ankle: 0.4 }, hue: 'blue' },
  { id: 'suck', name: 'Sucking blister', from: 0, to: 7, peak: [0, 3], freq: 'about 1 in 100 Thai newborns', light: 'One or two tense blisters or oval erosions on normal skin.', dark: 'Same blister; heals with a brown mark.', site: 'Radial forearm, wrist, hand, thumb or upper lip, where the mouth reaches.', smear: 'Not needed when single and in reach.', act: 'Leave it covered with petrolatum. More than a few, or out of reach of the mouth: look for another cause.', marks: { wrist: 0.7, forearmF: 0.5, handB: 0.4 }, hue: 'pale' },
  { id: 'peel', name: 'Physiologic peeling', from: 0, to: 14, peak: [1, 7], freq: 'most after 40 weeks', light: 'Dry fine sheets, calm skin below.', dark: 'Gray-white flakes, calm skin below.', site: 'Hands, feet, ankles, then trunk.', smear: 'None.', act: 'No treatment. Raw red skin under the peel is not this.', marks: { palm: 0.8, sole: 0.9, foot: 0.9, ankle: 0.9, handB: 0.6, wrist: 0.6, abdomen: 0.4 }, hue: 'gray' },
  { id: 'jaundice', name: 'Jaundice', from: 1, to: 14, peak: [2, 5], freq: 'common', light: 'Yellow from the face down.', dark: 'The skin may hide it. Look at the sclerae and gums, press the gum or nose tip.', site: 'Eyes and gums first, then face and trunk.', smear: 'Bilirubin, not eyesight.', act: 'Measure TcB or TSB at 24 to 48 hours in every baby born at 35 weeks or later. Yellow in the first 24 hours suggests hemolysis: measure now.', marks: { forehead: 0.8, cheeks: 0.8, midface: 0.8, chest: 0.6, abdomen: 0.4 }, hue: 'yellow' },
];
export const rashesOn = (day: number) => RASHES.filter((r) => day >= r.from && day <= r.to);
export const atPeak = (r: NewbornRash, day: number) => day >= r.peak[0] && day <= r.peak[1];

/** Sweat duct block: deeper block, more inflammation. depth 1 = stratum corneum, 2 = living epidermis, 3 = dermis. */
export const MILIARIA: { id: string; depth: 1 | 2 | 3; level: string; look: string }[] = [
  { id: 'crystallina', depth: 1, level: 'stratum corneum', look: 'clear dewdrops, no redness' },
  { id: 'rubra', depth: 2, level: 'living epidermis', look: 'red or violet-brown prickly papules' },
  { id: 'profunda', depth: 3, level: 'dermo-epidermal junction or dermis', look: 'skin-colored firm papules, less sweating' },
];

/* ───────────── preterm-skin ───────────── */

export interface Barrier { corneum: number; epidermis: number; rete: number; loss: number | null; lossText: string; ratio: number | null; grade: VTone; words: string }
/** Drawing scale only: 1 = term skin. The water-loss figures are measured group means, not a formula. */
export function barrier(weeks: number, day: number): Barrier {
  const w = clamp(weeks, 22, 41); const d = clamp(day, 0, 42);
  const atBirth = clamp((w - 22) / 12, 0, 1); const gain = clamp(d / 28, 0, 1) * (w < 25 ? 0.6 : 1);
  const m = clamp(atBirth + (1 - atBirth) * gain, 0, 1);
  let loss: number | null = null; let lossText = '';
  if (w >= 34) { loss = 6; lossText = 'about 6 g/m² per hour after the first 4 hours (34 to 41 weeks)'; }
  else if (w >= 30) { if (d <= 7) lossText = 'high in the first week, no single mean reported (30 to 33 weeks)'; else { loss = 6; lossText = 'back to term level, about 6 g/m² per hour, after week 1 (30 to 33 weeks)'; } }
  else if (w < 26 && d <= 1) { loss = 59.3; lossText = '59 g/m² per hour on day 1 at 50% humidity (25 weeks)'; }
  else if (d <= 4) { loss = 32; lossText = 'about 32 g/m² per hour in days 1 to 4 (group under 30 weeks)'; }
  else lossText = 'falling, but at 2 weeks still above term babies (under 30 weeks)';
  const grade: VTone = m < 0.35 ? 'stop' : m < 0.8 ? 'warn' : 'ok';
  return { corneum: 0.2 + 0.8 * m, epidermis: 0.45 + 0.55 * m, rete: 0.1 + 0.9 * m, loss, lossText, ratio: loss === null ? null : r1(loss / 6), grade, words: m < 0.35 ? 'almost no barrier' : m < 0.8 ? 'barrier still forming' : 'working barrier' };
}
/** Royal Children's Hospital Melbourne schedule: born under 30 weeks and under 2 weeks old. Day 1 = first day. 0 = no added humidity. */
export function humidity(weeks: number, day: number) {
  if (weeks >= 30 || day >= 15) return 0;
  return day <= 7 ? 80 : 80 - 5 * (day - 7);
}

/* ───────────── neonate-blister: ranked causes ───────────── */

export type Morph = 'grouped' | 'flaccid' | 'clean' | 'blotch' | 'spread' | 'lines' | 'tense' | 'dew' | 'annular';
export type BSite = 'diffuse' | 'face' | 'trunk' | 'palms' | 'diaper' | 'limbs' | 'reach';
export type Hist = 'none' | 'herpes' | 'syphilis' | 'varicella' | 'yeast' | 'fever' | 'autoimmune' | 'ssa';
export interface BlisterIn { ill: boolean; day: number; hist: Hist; morph: Morph; site: BSite; preterm: boolean }
export interface Cause {
  id: string; name: string; danger: boolean; morph: Partial<Record<Morph, number>>; site: Partial<Record<BSite, number>>; hist?: Hist; histPts?: number;
  days: [number, number]; dayPts: number; ill: number; preterm?: number; smear: string; tests: string[]; start: string;
}
const HSV_TESTS = ['Swab eyes, nose, mouth and rectum for HSV PCR, plus the unroofed base of a blister', 'HSV PCR in blood', 'Lumbar puncture: cells, protein, HSV PCR', 'ALT, CBC with platelets, creatinine'];
export const CAUSES: Cause[] = [
  { id: 'hsv', name: 'Neonatal herpes simplex', danger: true, morph: { grouped: 6, spread: 1, tense: 1, clean: 1 }, site: { face: 2, trunk: 1, diaper: 1, diffuse: 1, limbs: 1, palms: 1 }, hist: 'herpes', histPts: 4, days: [1, 42], dayPts: 2, ill: 3, smear: 'PCR. A Tzanck smear shows giant cells but misses cases.', tests: HSV_TESTS, start: 'Acyclovir 20 mg/kg IV now, before results. Every 8 hours (every 12 hours below 30 weeks postmenstrual age).' },
  { id: 'etn', name: 'Erythema toxicum', danger: false, morph: { blotch: 7, spread: 1 }, site: { trunk: 2, diffuse: 1, face: 1, limbs: 1, diaper: 1, palms: -3 }, days: [0, 14], dayPts: 2, ill: -7, smear: 'Eosinophils, no organisms', tests: ['None when the baby is well and the picture is typical', 'In doubt: open one pustule, Wright or Giemsa stain'], start: 'Nothing. Tell the family it moves around and is gone in about a week.' },
  { id: 'tnpm', name: 'Transient neonatal pustular melanosis', danger: false, morph: { clean: 7 }, site: { face: 1, trunk: 1, diffuse: 1, palms: 1, diaper: 1, limbs: 1 }, days: [0, 3], dayPts: 3, ill: -7, smear: 'Neutrophils, no organisms', tests: ['None when present at birth in a well baby', 'In doubt: Gram stain and culture of a pustule'], start: 'Nothing. The brown marks fade over weeks.' },
  { id: 'miliaria', name: 'Miliaria crystallina', danger: false, morph: { dew: 8 }, site: { trunk: 2, face: 2, diffuse: 1 }, days: [0, 21], dayPts: 1, ill: -4, smear: 'Not needed', tests: ['None: the blister wipes away with a finger'], start: 'Cool the baby and take off a layer.' },
  { id: 'impetigo', name: 'Bullous impetigo', danger: true, morph: { flaccid: 5, clean: 2, grouped: 1 }, site: { diaper: 3, trunk: 1, face: 1, limbs: 1 }, days: [2, 60], dayPts: 2, ill: 0, smear: 'Gram-positive cocci in clusters with neutrophils', tests: ['Gram stain and culture of blister fluid', 'Blood culture if febrile, unwell or widespread'], start: 'A few blisters in a well term baby: mupirocin 2%. Widespread or any systemic sign: IV antistaphylococcal cover and admission.' },
  { id: 'ssss', name: 'Staphylococcal scalded skin syndrome', danger: true, morph: { flaccid: 5 }, site: { diffuse: 4, face: 2, diaper: 1 }, days: [2, 60], dayPts: 1, ill: 3, smear: 'Blister sterile; the staph sits in the nose, eye, cord or groin', tests: ['Culture nose, conjunctiva, umbilicus and any pus, not the blister', 'Blood culture, electrolytes'], start: 'Admit, IV antistaphylococcal antibiotic, warmth, fluids, bland ointment.' },
  { id: 'ccc', name: 'Congenital cutaneous candidiasis', danger: true, morph: { spread: 6, blotch: 1 }, site: { diffuse: 3, trunk: 2, palms: 2, limbs: 1, diaper: -2 }, hist: 'yeast', histPts: 3, days: [0, 6], dayPts: 3, ill: 0, preterm: 1, smear: 'Yeast and pseudohyphae on KOH', tests: ['KOH and fungal culture of a pustule', 'Preterm, unwell or burn-like skin: blood, urine and CSF culture'], start: 'Systemic antifungal for at least 14 days in the NICU baby. A well term baby with few lesions has been treated with a topical azole.' },
  { id: 'diapercand', name: 'Neonatal candidiasis of the diaper area', danger: false, morph: { spread: 4 }, site: { diaper: 5 }, hist: 'yeast', histPts: 1, days: [7, 60], dayPts: 3, ill: -2, smear: 'Yeast and pseudohyphae on KOH', tests: ['KOH if in doubt', 'Look in the mouth for thrush'], start: 'Topical azole twice daily for 7 to 10 days, or nystatin with each change.' },
  { id: 'syphilis', name: 'Early congenital syphilis', danger: true, morph: { flaccid: 3, spread: 2, tense: 2, annular: 1 }, site: { palms: 5, diffuse: 1 }, hist: 'syphilis', histPts: 6, days: [0, 60], dayPts: 1, ill: 1, smear: 'Darkfield or PCR of blister fluid is positive: gloves on', tests: ['RPR or VDRL on the baby\'s own blood, compared with the mother\'s titer', 'Darkfield or PCR of blister fluid or nasal discharge', 'CSF VDRL, cells, protein; CBC with platelets; long-bone films'], start: 'Aqueous penicillin G 50,000 units/kg IV every 12 hours for the first 7 days of life, then every 8 hours, 10 days in all.' },
  { id: 'varicella', name: 'Neonatal varicella', danger: true, morph: { spread: 3 }, site: { diffuse: 2, trunk: 2, face: 1 }, hist: 'varicella', histPts: 9, days: [2, 16], dayPts: 2, ill: 1, smear: 'VZV PCR', tests: ['VZV PCR of a lesion', 'Send HSV PCR as well'], start: 'IV acyclovir for the sick baby. No rash yet and mother\'s rash began 5 days before to 2 days after birth: VariZIG 125 IU per 10 kg within 10 days.' },
  { id: 'listeria', name: 'Listeriosis', danger: true, morph: { spread: 3, clean: 1 }, site: { diffuse: 2, trunk: 2 }, hist: 'fever', histPts: 5, days: [0, 3], dayPts: 2, ill: 5, preterm: 1, smear: 'Gram-positive rods', tests: ['Blood and CSF culture', 'Culture of a lesion, meconium and placenta'], start: 'Ampicillin plus gentamicin now: 14 days, 21 with meningitis.' },
  { id: 'ip', name: 'Incontinentia pigmenti', danger: true, morph: { lines: 9 }, site: { limbs: 3, trunk: 2, diffuse: 1 }, days: [0, 30], dayPts: 1, ill: -1, smear: 'Eosinophils inside the epidermis; eosinophilia in blood', tests: ['HSV PCR first, since both make blisters', 'Skin biopsy, then IKBKG gene test', 'Retina exam within days, neurology if seizures'], start: 'No skin treatment. The eye exam is the urgent part.' },
  { id: 'eb', name: 'Epidermolysis bullosa', danger: true, morph: { tense: 6, flaccid: 1 }, site: { limbs: 3, palms: 3, diaper: 1, diffuse: 2, reach: 1 }, days: [0, 5], dayPts: 2, ill: 0, smear: 'No organisms, few cells', tests: ['Biopsy of a fresh rubbed blister for immunofluorescence mapping', 'Gene panel'], start: 'No tape, no adhesive electrodes. Lance large blisters, silicone dressings, transfer.' },
  { id: 'suck', name: 'Sucking blister', danger: false, morph: { tense: 4, dew: 1 }, site: { reach: 8 }, days: [0, 3], dayPts: 2, ill: -3, smear: 'Not needed', tests: ['None: watch the baby suck that spot'], start: 'Petrolatum. No antibiotics.' },
  { id: 'auto', name: 'Passed on from the mother: pemphigoid gestationis or pemphigus', danger: false, morph: { tense: 4, flaccid: 3, annular: 1 }, site: { diffuse: 2, trunk: 2, limbs: 1 }, hist: 'autoimmune', histPts: 7, days: [0, 14], dayPts: 1, ill: -1, smear: 'No organisms', tests: ['Examine the mother; direct immunofluorescence or antibody level', 'Mother on high-dose steroid: think of adrenal suppression in the baby'], start: 'Bland care. It fades as maternal IgG falls.' },
  { id: 'nle', name: 'Neonatal lupus', danger: true, morph: { annular: 8 }, site: { face: 3, trunk: 1, diffuse: 1 }, hist: 'ssa', histPts: 5, days: [5, 60], dayPts: 1, ill: 0, smear: 'Not useful', tests: ['ECG today', 'Anti-SSA/Ro and SSB/La in mother and baby', 'CBC with platelets, liver enzymes'], start: 'Sun protection and a mild steroid. Heart block goes to cardiology the same day.' },
  { id: 'acro', name: 'Infantile acropustulosis', danger: false, morph: { clean: 4, grouped: 1 }, site: { palms: 4 }, days: [14, 60], dayPts: 3, ill: -4, smear: 'Neutrophils, no organisms, no mites', tests: ['Scrape for scabies first'], start: 'Potent topical steroid to the crops, short courses.' },
];
export const HIST_NAME: Record<Hist, string> = { none: 'nothing known', herpes: 'genital herpes, first episode', syphilis: 'syphilis, untreated', varicella: 'chickenpox near birth', yeast: 'vaginal yeast', fever: 'fever, flu-like illness', autoimmune: 'blistering disease', ssa: 'anti-SSA/Ro or lupus' };
export const MORPH_NAME: Record<Morph, string> = { grouped: 'grouped vesicles', flaccid: 'flaccid bullae, raw peel', clean: 'pustules, no redness, brown rings', blotch: 'blotches with a central pustule', spread: 'papules and pustules everywhere', lines: 'blisters in lines', tense: 'tense clear blisters', dew: 'dewdrops that wipe off', annular: 'rings with a thin edge' };
export const BSITE_NAME: Record<BSite, string> = { diffuse: 'whole body', face: 'face and scalp', trunk: 'trunk', palms: 'palms and soles', diaper: 'diaper area and folds', limbs: 'limbs', reach: 'wrist or lip' };

export interface Ranked { cause: Cause; pts: number; why: string[] }
export function rankBlisters(i: BlisterIn): Ranked[] {
  return CAUSES.map((c) => {
    const why: string[] = []; let pts = 0;
    const m = c.morph[i.morph] ?? 0; pts += m; if (m > 1) why.push(`shape fits: ${MORPH_NAME[i.morph]}`); else if (m === 0) pts -= 2;
    const s = c.site[i.site] ?? 0; pts += s; if (s > 1) why.push(`site fits: ${BSITE_NAME[i.site]}`); if (s < 0) why.push(`site argues against it: ${BSITE_NAME[i.site]}`);
    if (c.hist && c.hist === i.hist) { pts += c.histPts ?? 0; why.push(`mother: ${HIST_NAME[i.hist]}`); }
    if (i.day >= c.days[0] && i.day <= c.days[1]) { pts += c.dayPts; if (c.dayPts > 1) why.push(`day ${i.day} is in its window`); } else { pts -= 3; why.push(`day ${i.day} is outside its usual window`); }
    if (i.ill) { pts += c.ill; if (c.ill > 1) why.push('an ill baby fits'); if (c.ill < -1) why.push('an ill baby rules it out in practice'); }
    if (i.preterm && c.preterm) { pts += c.preterm; why.push('preterm baby'); }
    return { cause: c, pts, why };
  }).sort((a, b) => b.pts - a.pts || Number(b.cause.danger) - Number(a.cause.danger));
}
/** Treat as herpes now: grouped vesicles, a mother with first-episode herpes, or an ill baby with any blister or pustule in the first 6 weeks. */
export const coverHsv = (i: BlisterIn) => i.day <= 42 && (i.morph === 'grouped' || i.hist === 'herpes' || i.ill);

/* ───────────── hsv-dose ───────────── */

export type HsvForm = 'sem' | 'cns' | 'dis' | 'exposed';
export const HSV_DAYS: Record<HsvForm, number> = { sem: 14, cns: 21, dis: 21, exposed: 10 };
export interface HsvIn { kg: number; pma: number; form: HsvForm; csfStillPositive: boolean; cm: number }
export function hsvPlan(i: HsvIn) {
  const kg = clamp(i.kg, 0.4, 7); const mg = r1(20 * kg); const every = i.pma < 30 ? 12 : 8;
  const days = HSV_DAYS[i.form] + (i.csfStillPositive && i.form !== 'exposed' && i.form !== 'sem' ? 7 : 0);
  const bsa = Math.sqrt((clamp(i.cm, 25, 70) * kg) / 3600);
  const po = Math.round(300 * bsa);
  return { mg, every, perDay: r1((mg * 24) / every), mgKgDay: (20 * 24) / every, days, doses: (days * 24) / every, bsa: Math.round(bsa * 1000) / 1000, po, poMl: r1(po / 40), suppress: i.form !== 'exposed' };
}

/* ───────────── muffin-workup: four hidden babies ───────────── */

export type MTest = 'exam' | 'cbc' | 'coombs' | 'cmv' | 'torch' | 'abdo' | 'biopsy' | 'head';
export const MTESTS: { id: MTest; name: string; note: string }[] = [
  { id: 'exam', name: 'Feel the lesions, liver, spleen, abdomen', note: 'free, first' },
  { id: 'cbc', name: 'CBC, smear, reticulocytes, bilirubin', note: 'hemolysis, blasts, platelets' },
  { id: 'coombs', name: 'Blood group and direct Coombs', note: 'mother and baby' },
  { id: 'cmv', name: 'CMV PCR in urine or saliva', note: 'before day 21' },
  { id: 'torch', name: 'Rubella, toxoplasma, syphilis, parvovirus', note: 'mother and baby' },
  { id: 'head', name: 'Head ultrasound and eye exam', note: 'calcium, chorioretinitis' },
  { id: 'abdo', name: 'Abdominal ultrasound, urine catecholamines', note: 'neuroblastoma' },
  { id: 'biopsy', name: 'Skin biopsy with immunostains', note: 'when tumor is possible or no answer' },
];
export const MBABIES: { id: string; name: string; group: string; stem: string; results: Record<MTest, string>; key: MTest[]; lesson: string }[] = [
  { id: 'cmv', name: 'Congenital cytomegalovirus', group: 'infection', stem: 'Born at 36 weeks, small for dates, head below the 3rd centile. Purple-blue spots 3 to 8 mm on head and trunk that do not blanch.', results: { exam: 'Flat to dome-shaped, soft. Liver 4 cm, spleen 3 cm below the ribs.', cbc: 'Platelets 48,000/µL. Direct bilirubin raised. No blasts.', coombs: 'Negative.', cmv: 'Urine CMV PCR positive on day 2.', torch: 'All negative.', head: 'Calcium around the ventricles.', abdo: 'Large liver and spleen, no mass. Catecholamines normal.', biopsy: 'Red-cell precursors in the dermis: skin blood formation.' }, key: ['cmv', 'cbc', 'head'], lesson: 'The spots are blood formation in the dermis. Test urine or saliva within 21 days of birth, or you can no longer tell congenital from later infection.' },
  { id: 'rh', name: 'Hemolytic disease of the newborn', group: 'blood', stem: 'Term baby, pale, yellow at 8 hours. Dark red-blue papules on trunk and scalp. Mother had no prenatal care.', results: { exam: 'Soft papules, large liver and spleen, no lymph nodes.', cbc: 'Hemoglobin 7.8 g/dL, reticulocytes 18%, many nucleated red cells. Bilirubin 14 mg/dL.', coombs: 'Baby A positive, mother O negative, Coombs strongly positive.', cmv: 'Negative.', torch: 'All negative.', head: 'Normal.', abdo: 'Large liver and spleen, no mass.', biopsy: 'Red-cell precursors in the dermis.' }, key: ['cbc', 'coombs'], lesson: 'Severe anemia drives blood formation outside the marrow. Two cheap tubes give the answer; treat the bilirubin and the anemia now.' },
  { id: 'nb', name: 'Neuroblastoma, stage MS', group: 'tumor', stem: 'Well term baby, 5 weeks old. Firm, painless bluish bumps that slide under the skin.', results: { exam: 'Firm mobile nodules 5 to 15 mm. The liver fills half the abdomen.', cbc: 'Normal.', coombs: 'Negative.', cmv: 'Negative.', torch: 'All negative.', head: 'Normal.', abdo: 'Left adrenal mass. Urine catecholamines high.', biopsy: 'Small round blue cells, neural markers positive.' }, key: ['exam', 'abdo', 'biopsy'], lesson: 'Firm, mobile, painless blue nodules are tumor until shown otherwise. Feel the abdomen first: the mass or the liver gives it away.' },
  { id: 'leuk', name: 'Congenital leukemia with skin deposits', group: 'tumor', stem: 'Term baby, day 3, sleepy and pale. Firm plum-colored nodules on scalp, trunk and legs, growing in number.', results: { exam: 'Firm fixed nodules. Large liver and spleen.', cbc: 'White cells 160,000/µL with blasts, platelets 22,000/µL.', coombs: 'Negative.', cmv: 'Negative.', torch: 'All negative.', head: 'Normal.', abdo: 'Large liver and spleen, no mass.', biopsy: 'Sheets of immature myeloid cells.' }, key: ['cbc', 'biopsy'], lesson: 'Read the smear the same hour. Firm growing nodules with blasts are leukemia cutis, not blood formation.' },
];
/** Score: key tests ordered minus waste; 100 when only the key tests (plus the free exam) were used. */
export function muffinScore(baby: number, ordered: MTest[]) {
  const b = MBABIES[clamp(baby, 0, MBABIES.length - 1)];
  const hit = b.key.filter((k) => ordered.includes(k)).length; const extra = ordered.filter((o) => o !== 'exam' && !b.key.includes(o)).length;
  return Math.max(0, Math.round((hit / b.key.length) * 100 - extra * 8));
}

/* ───────────── diaper-reader ───────────── */

export type Zone = 'convex' | 'folds' | 'perianal' | 'edge' | 'side';
export const ZONE_NAME: Record<Zone, string> = { convex: 'convex skin that touches the diaper', folds: 'depth of the folds', perianal: 'ring around the anus', edge: 'waist and leg edges', side: 'side bands, hips' };
export type DSurface = 'plain' | 'satellites' | 'greasy' | 'sharp' | 'punched' | 'petechiae' | 'bullae' | 'nodules' | 'crustring';
export const DSURFACE_NAME: Record<DSurface, string> = { plain: 'shiny, ill-defined', satellites: 'bright with satellite pustules', greasy: 'salmon, greasy scale', sharp: 'sharp edge, little scale', punched: 'punched-out erosions', petechiae: 'brown papules with purple dots', bullae: 'flaccid blisters, scale rim', nodules: 'violet-brown lumps', crustring: 'sharp, eroded, crusted' };
export type DElse = 'none' | 'thrush' | 'scalp' | 'plaques' | 'mouthhands' | 'scalpspots' | 'fever' | 'itchfamily';
export const DELSE_NAME: Record<DElse, string> = { none: 'nowhere else', thrush: 'thrush or recent antibiotics', scalp: 'greasy scalp and folds', plaques: 'scaly plaques elsewhere, family psoriasis', mouthhands: 'around mouth, hands and feet, hair loss', scalpspots: 'crusted scalp, ear discharge, big nodes', fever: 'fever 5 days, red eyes and lips', itchfamily: 'itch at night, family itches' };
export interface DiaperIn { zones: Zone[]; surface: DSurface; other: DElse; months: number; days: number }
export interface DCause { id: string; name: string; group: 'common' | 'test' | 'never'; zones: Partial<Record<Zone, number>>; surface: Partial<Record<DSurface, number>>; other?: Partial<Record<DElse, number>>; months: [number, number]; min: number; test: string; treat: string }
export const DCAUSES: DCause[] = [
  { id: 'irritant', name: 'Irritant diaper dermatitis', group: 'common', zones: { convex: 3, folds: -3, edge: 1 }, surface: { plain: 5, punched: 1 }, months: [0, 30], min: 0, test: 'None.', treat: 'Change every 3 to 4 hours and at once after stool, water or bland wipe, thick zinc oxide or petrolatum at every change. If moderate: hydrocortisone 1% twice daily, 3 to 7 days, 14 at most. No better in 3 days: treat for yeast.' },
  { id: 'candida', name: 'Candida diaper dermatitis', group: 'common', zones: { folds: 3, convex: 1, perianal: 1 }, surface: { satellites: 7 }, other: { thrush: 4 }, months: [0, 30], min: 0, test: 'None. KOH of a satellite if in doubt.', treat: 'Clotrimazole 1% or miconazole twice daily for 7 to 10 days, or nystatin at every change, under the barrier paste. Treat thrush at the same time. Never clotrimazole-betamethasone.' },
  { id: 'seborrheic', name: 'Seborrheic dermatitis', group: 'common', zones: { folds: 4 }, surface: { greasy: 6 }, other: { scalp: 5 }, months: [0, 6], min: 0, test: 'None.', treat: 'Emollient, hydrocortisone 1% twice daily for up to a week, with an azole cream if yeast is likely. It clears within months.' },
  { id: 'strep', name: 'Perianal streptococcal dermatitis', group: 'test', zones: { perianal: 7, convex: -2 }, surface: { sharp: 4, crustring: 1 }, months: [6, 120], min: 0, test: 'Rapid strep test or culture of a perianal swab.', treat: 'Oral amoxicillin 40 mg/kg per day in 3 doses, usually 10 days, with or without mupirocin 2%. Relapse in up to 39%.' },
  { id: 'impetigo', name: 'Bullous impetigo', group: 'test', zones: { convex: 1, folds: 1, edge: 1 }, surface: { bullae: 8 }, months: [0, 30], min: 0, test: 'Gram stain and culture of blister fluid.', treat: 'Few lesions: mupirocin 2%. Many, or a young infant: oral or IV antistaphylococcal drug. Baby under 6 weeks: HSV PCR too.' },
  { id: 'psoriasis', name: 'Napkin psoriasis', group: 'test', zones: { convex: 2, folds: 3 }, surface: { sharp: 6 }, other: { plaques: 5 }, months: [2, 60], min: 14, test: 'Clinical: look at the scalp, navel and nails.', treat: 'Often fails hydrocortisone 1%. Hydrocortisone 2.5% or desonide 0.05%, short course under review.' },
  { id: 'allergic', name: 'Allergic contact dermatitis', group: 'test', zones: { side: 7, edge: 4, folds: -2 }, surface: { plain: 2, sharp: 1 }, months: [3, 60], min: 3, test: 'Change the brand and stop the wipes for 2 weeks. Patch test if it comes back.', treat: 'Dye-free diaper, water instead of wipes, low-potency steroid for some days.' },
  { id: 'zinc', name: 'Zinc deficiency (acrodermatitis)', group: 'never', zones: { perianal: 2, folds: 1, convex: 1 }, surface: { crustring: 7, punched: 1, sharp: 1 }, other: { mouthhands: 8 }, months: [0, 24], min: 7, test: 'Serum zinc in a metal-free tube (low: under 70 mcg/dL fasting), alkaline phosphatase, albumin. SLC39A4 gene if inherited.', treat: 'Elemental zinc 3 mg/kg per day by mouth. The rash turns within days; inherited disease needs it for life.' },
  { id: 'lch', name: 'Langerhans cell histiocytosis', group: 'never', zones: { folds: 3, convex: 1 }, surface: { petechiae: 8, punched: 2, crustring: 1 }, other: { scalpspots: 7, scalp: 1 }, months: [0, 36], min: 14, test: 'Skin biopsy: CD1a and CD207 positive. Then blood count, liver tests, skeletal survey, abdominal ultrasound.', treat: 'Oncology. In one series 40% of children sent as skin-only had multisystem disease.' },
  { id: 'jacquet', name: 'Jacquet erosive dermatitis', group: 'test', zones: { convex: 3, perianal: 2 }, surface: { punched: 6 }, months: [2, 60], min: 7, test: 'Look for the cause: chronic diarrhea, incontinence, rare changes. Swab for HSV.', treat: 'Stop the wetness, thick barrier, low-potency steroid. Ulcers that persist: biopsy.' },
  { id: 'granuloma', name: 'Granuloma gluteale infantum', group: 'test', zones: { convex: 4, folds: -2 }, surface: { nodules: 8 }, months: [2, 36], min: 14, test: 'Ask about strong steroid creams. Biopsy if they grow or look like a tumor.', treat: 'Stop fluorinated steroid, keep dry. They flatten over weeks to months.' },
  { id: 'kawasaki', name: 'Kawasaki disease, early perineal peeling', group: 'never', zones: { convex: 1, folds: 1, perianal: 2 }, surface: { plain: 1, sharp: 1, crustring: 1 }, other: { fever: 10 }, months: [1, 120], min: 1, test: 'CRP, ESR, CBC, ALT, albumin, urine, echocardiogram today.', treat: 'Admit: IVIG and aspirin. See the Kawasaki topic.' },
  { id: 'scabies', name: 'Scabies', group: 'test', zones: { convex: 1, folds: 1, side: 1 }, surface: { nodules: 4 }, other: { itchfamily: 8 }, months: [1, 120], min: 5, test: 'Scraping or dermoscopy of a burrow; check palms, soles and armpits.', treat: 'Permethrin 5% to the whole family. See the infestations topic.' },
];
export interface DRanked { cause: DCause; pts: number; why: string[] }
export function rankDiaper(i: DiaperIn): DRanked[] {
  return DCAUSES.map((c) => {
    let pts = 0; const why: string[] = [];
    for (const z of i.zones) { const p = c.zones[z] ?? 0; pts += p; if (p >= 3) why.push(`involves the ${ZONE_NAME[z]}`); if (p <= -2) why.push(`usually spares the ${ZONE_NAME[z]}`); }
    if (!i.zones.includes('folds') && (c.zones.folds ?? 0) >= 3) { pts -= 2; }
    if (!i.zones.includes('folds') && c.id === 'irritant') { pts += 2; why.push('folds are spared'); }
    const s = c.surface[i.surface] ?? -2; pts += s; if (s >= 4) why.push(`surface: ${DSURFACE_NAME[i.surface]}`);
    const o = c.other?.[i.other] ?? 0; pts += o; if (o >= 3) why.push(DELSE_NAME[i.other]);
    if (i.months < c.months[0] || i.months > c.months[1]) { pts -= 3; why.push('unusual age'); }
    if (i.days < c.min) { pts -= 1; }
    return { cause: c, pts, why };
  }).sort((a, b) => b.pts - a.pts);
}
/** Triggers that end trial-and-error treatment, whatever ranks first. */
export function diaperFlags(i: DiaperIn): string[] {
  const f: string[] = [];
  if (i.days >= 28) f.push('4 weeks in spite of treatment: stop guessing, take a biopsy or refer.');
  if (i.surface === 'petechiae') f.push('Purple dots that do not blanch: CBC and biopsy.');
  if (i.surface === 'crustring' || i.other === 'mouthhands') f.push('Diaper area plus mouth and hands: zinc level now.');
  if (i.other === 'fever') f.push('Fever 5 days with perineal peeling: work up for Kawasaki today.');
  if (i.months < 1.5 && (i.surface === 'bullae' || i.surface === 'satellites')) f.push('Blisters or pustules under 6 weeks of age: send HSV PCR and bacterial culture before you call it simple.');
  return f;
}

/* ───────────── cmn-projector ───────────── */

export type CmnSite = 'head' | 'trunk' | 'arm' | 'leg';
export const GROWTH: Record<CmnSite, number> = { head: 1.7, trunk: 2.8, arm: 2.8, leg: 3.3 };
export const projected = (cm: number, site: CmnSite) => r1(clamp(cm, 0, 200) * GROWTH[site]);
export type CmnCat = 'S' | 'M1' | 'M2' | 'L1' | 'L2' | 'G1' | 'G2';
export const CMN_CATS: { id: CmnCat; name: string; max: number; range: string }[] = [
  { id: 'S', name: 'small', max: 1.5, range: 'under 1.5 cm' }, { id: 'M1', name: 'medium 1', max: 10, range: '1.5 to 10 cm' }, { id: 'M2', name: 'medium 2', max: 20, range: 'over 10 to 20 cm' },
  { id: 'L1', name: 'large 1', max: 30, range: 'over 20 to 30 cm' }, { id: 'L2', name: 'large 2', max: 40, range: 'over 30 to 40 cm' }, { id: 'G1', name: 'giant 1', max: 60, range: 'over 40 to 60 cm' }, { id: 'G2', name: 'giant 2', max: Number.MAX_VALUE, range: 'over 60 cm' },
];
export function cmnCat(pas: number) { return pas < 1.5 ? CMN_CATS[0] : CMN_CATS.slice(1).find((c) => pas <= c.max) ?? CMN_CATS[6]; }
export const satClass = (n: number) => (n <= 0 ? 'S0' : n < 20 ? 'S1' : n <= 50 ? 'S2' : 'S3');
export interface CmnIn { cm: number; site: CmnSite; satellites: number; others: number }
export function cmnPlan(i: CmnIn) {
  const pas = projected(i.cm, i.site); const cat = cmnCat(pas); const sat = satClass(i.satellites);
  const multiple = i.satellites > 0 || i.others > 0; const big = pas > 60;
  const melanoma = !multiple ? { pct: 0, text: '0 of 82 children with a single nevus of any size (UK cohort to age 16)' } : big ? { pct: 8, text: '8% (7 of 88) with several nevi and the largest over 60 cm, or no clear largest one' } : { pct: 1, text: '1% (3 of 199) with several nevi, largest under 60 cm' };
  const mri = multiple; const refer = pas > 20 || multiple;
  const tone: VTone = big && multiple ? 'stop' : refer ? 'warn' : 'ok';
  const risk = !multiple ? (pas < 10 ? 'I' : pas <= 20 ? 'II' : 'III') : pas > 20 ? 'IV' : 'V';
  return { pas, cat, sat, risk, multiple, melanoma, mri, refer, tone };
}

/* ───────────── midline-map ───────────── */

export function dimple(i: { cm: number; mm: number; midline: boolean; marker: boolean }) {
  const why: string[] = [];
  if (i.cm >= 2.5) why.push('2.5 cm or more from the anus'); if (i.mm >= 5) why.push('5 mm or wider'); if (!i.midline) why.push('off the midline'); if (i.marker) why.push('another skin marker beside it');
  return { atypical: why.length > 0, why };
}
export function spineScan(weeks: number) {
  if (weeks < 13) return { test: 'Spinal ultrasound', why: 'the posterior arches are still cartilage, so sound passes; useful up to about 3 months' };
  if (weeks < 26) return { test: 'Spinal MRI, planned near 6 months', why: 'ultrasound is no longer reliable; waiting is fine only while legs, bladder and bowel are normal' };
  return { test: 'Spinal MRI', why: 'the best test at this age' };
}

/* ───────────── cal-counter ───────────── */

export type NfItem = 'cal' | 'freckle' | 'neurofibroma' | 'optic' | 'eye' | 'bone' | 'gene';
export interface CalIn { count: number; mm: number; post: boolean; items: NfItem[]; parent: boolean }
export const calLimit = (post: boolean) => (post ? 15 : 5);
export function calCheck(i: CalIn) {
  const counts = i.mm > calLimit(i.post) && i.count >= 6; const list = [...i.items.filter((x) => x !== 'cal'), ...(counts ? (['cal'] as NfItem[]) : [])];
  const n = new Set(list).size; const met = n >= 2 || (i.parent && n >= 1);
  const pigmentOnly = met && list.every((x) => x === 'cal' || x === 'freckle');
  return { calMet: counts, n, met, pigmentOnly };
}

/* ───────────── self tests ───────────── */
const idx = (r: { cause: { id: string } }[], id: string) => r.findIndex((x) => x.cause.id === id);
export const TESTS: SelfTest[] = [
  ['nb acyclovir 3.4 kg: 68 mg per dose', hsvPlan({ kg: 3.4, pma: 40, form: 'sem', csfStillPositive: false, cm: 50 }).mg, 68, 0.01],
  ['nb acyclovir SEM: 14 days every 8 h = 42 doses', hsvPlan({ kg: 3.4, pma: 40, form: 'sem', csfStillPositive: false, cm: 50 }).doses, 42, 0],
  ['nb acyclovir 28 weeks PMA: every 12 h', hsvPlan({ kg: 1, pma: 28, form: 'dis', csfStillPositive: false, cm: 36 }).every, 12, 0],
  ['nb acyclovir CNS with positive repeat PCR: 28 days', hsvPlan({ kg: 3, pma: 41, form: 'cns', csfStillPositive: true, cm: 50 }).days, 28, 0],
  ['nb suppression 300 mg/m2 at 3.6 kg and 49 cm (0.221 m2)', hsvPlan({ kg: 3.6, pma: 42, form: 'sem', csfStillPositive: false, cm: 49 }).po, 66, 0.5],
  ['nb CMN trunk 8 cm at birth to 22.4 cm', projected(8, 'trunk'), 22.4, 0.01],
  ['nb CMN head 5 cm to 8.5 cm', projected(5, 'head'), 8.5, 0.01],
  ['nb CMN leg 10 cm to 33 cm', projected(10, 'leg'), 33, 0.01],
  ['nb CAL: 6 of 6 mm in a child, one criterion', calCheck({ count: 6, mm: 6, post: false, items: [], parent: false }).n, 1, 0],
  ['nb CAL: 6 of 6 mm after puberty, none', calCheck({ count: 6, mm: 6, post: true, items: [], parent: false }).n, 0, 0],
  ['nb miliaria rubra depth 2', MILIARIA[1].depth, 2, 0],
  ['nb humidity day 10 at 26 weeks: 65%', humidity(26, 10), 65, 0],
  ['nb humidity day 15: off', humidity(26, 15), 0, 0],
  ['nb blister: grouped, day 10, face: HSV first', idx(rankBlisters({ ill: false, day: 10, hist: 'none', morph: 'grouped', site: 'face', preterm: false }), 'hsv'), 0, 0],
  ['nb blister: blotches, day 2, trunk: erythema toxicum first', idx(rankBlisters({ ill: false, day: 2, hist: 'none', morph: 'blotch', site: 'trunk', preterm: false }), 'etn'), 0, 0],
  ['nb blister: lines on limbs: incontinentia pigmenti first', idx(rankBlisters({ ill: false, day: 3, hist: 'none', morph: 'lines', site: 'limbs', preterm: false }), 'ip'), 0, 0],
  ['nb blister: palms, untreated syphilis first', idx(rankBlisters({ ill: true, day: 1, hist: 'syphilis', morph: 'flaccid', site: 'palms', preterm: false }), 'syphilis'), 0, 0],
  ['nb diaper: convex and plain: irritant first', idx(rankDiaper({ zones: ['convex'], surface: 'plain', other: 'none', months: 9, days: 3 }), 'irritant'), 0, 0],
  ['nb diaper: folds and satellites: candida first', idx(rankDiaper({ zones: ['convex', 'folds'], surface: 'satellites', other: 'thrush', months: 9, days: 5 }), 'candida'), 0, 0],
  ['nb diaper: mouth, hands, crusted: zinc first', idx(rankDiaper({ zones: ['perianal', 'convex'], surface: 'crustring', other: 'mouthhands', months: 5, days: 21 }), 'zinc'), 0, 0],
  ['nb diaper: purple dots and scalp: LCH first', idx(rankDiaper({ zones: ['folds'], surface: 'petechiae', other: 'scalpspots', months: 8, days: 40 }), 'lch'), 0, 0],
];
