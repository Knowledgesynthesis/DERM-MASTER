import type { SelfTest } from './types';

/* Domain gn: neurocutaneous syndromes, epidermolysis bullosa, ichthyosis, rare genes. Numbers trace to derm-work/verified-gn.md. */
export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
/** Straight-line interpolation through points sorted by x; flat outside. */
export function interp(pts: [number, number][], x: number) {
  const q = clamp(x, pts[0][0], pts[pts.length - 1][0]);
  for (let i = 1; i < pts.length; i++) if (q <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + ((d - b) * (q - a)) / Math.max(1e-9, c - a); }
  return pts[pts.length - 1][1];
}

/* ───────────── NF1 ───────────── */
export type NfId = 'cal' | 'freckles' | 'neurofibroma' | 'opg' | 'lisch' | 'bone' | 'variant';
export const NF_NAME: Record<NfId, string> = {
  cal: '6 or more café-au-lait spots of the right size', freckles: 'Freckles in the armpits or groin', neurofibroma: '2 neurofibromas, or 1 plexiform', opg: 'Optic pathway glioma',
  lisch: '2 Lisch nodules or 2 choroidal spots', bone: 'Typical bone lesion (sphenoid wing, bowed tibia, false joint)', variant: 'NF1 variant in half of the alleles of normal tissue',
};
export const NF_IDS = Object.keys(NF_NAME) as NfId[];
/** 2021 criteria: two items, or one with an affected parent. */
export function nf1Verdict(have: NfId[], parent: boolean) {
  const n = new Set(have).size; const need = parent ? 1 : 2;
  const pigmentOnly = have.length > 0 && have.every((h) => h === 'cal' || h === 'freckles');
  return { n, need, met: n >= need, pigmentOnly };
}
const HEIGHT: [number, number][] = [[0, 50], [1, 75], [2, 87], [4, 102], [6, 115], [10, 138], [14, 160], [18, 170]];
/** How much a spot has grown since birth if it keeps pace with the body. */
export const bodyGrowth = (age: number) => interp(HEIGHT, age) / 50;
export const CAL_BIRTH_MM = [11, 9, 7.5, 6.5, 5.2, 4.9, 4, 3.5];
/** The model switches to the postpubertal cut-off at 13 years. */
export const PUBERTY = 13;
export const calCut = (age: number) => (age < PUBERTY ? 5 : 15);
export const calSizes = (age: number) => CAL_BIRTH_MM.map((v) => Math.round(v * bodyGrowth(age) * 10) / 10);
export const calCount = (age: number) => calSizes(age).filter((v) => v > calCut(age)).length;
export interface NfOpts { parent: boolean; plexiform: boolean; opg: boolean; bone: boolean; variant: boolean }
export const NF_ONSET = { freckles: 4, lisch: 7, neurofibroma: 13, opg: 3, bone: 1 };
export function nf1At(age: number, o: NfOpts): NfId[] {
  const out: NfId[] = [];
  if (calCount(age) >= 6) out.push('cal');
  if (age >= NF_ONSET.freckles) out.push('freckles');
  if (o.plexiform || age >= NF_ONSET.neurofibroma) out.push('neurofibroma');
  if (o.opg && age >= NF_ONSET.opg) out.push('opg');
  if (age >= NF_ONSET.lisch) out.push('lisch');
  if (o.bone && age >= NF_ONSET.bone) out.push('bone');
  if (o.variant) out.push('variant');
  return out;
}
/** Age in tenths of a year at which the criteria are first met in the model. */
export function nf1FirstMet(o: NfOpts) {
  for (let k = 0; k <= 400; k++) if (nf1Verdict(nf1At(k / 10, o), o.parent).met) return k / 10;
  return 40;
}
export interface Check { what: string; why: string; src: string }
export function nf1Checks(age: number, female: boolean): Check[] {
  const c: Check[] = [{ what: 'Blood pressure', why: 'At least once a year for life. High: think of a renal artery narrowing or a pheochromocytoma and measure metanephrines.', src: 'gn-aap19' }];
  if (age < 3) c.push({ what: 'Look at the shins and long bones', why: 'A bowed tibia shows in late infancy or toddlerhood, before the first fracture.', src: 'gn-aap19' });
  if (age < 8) c.push({ what: 'Eye doctor at least once a year', why: 'Optic gliomas mostly appear before 6 years, and small children do not report poor sight.', src: 'gn-aap19' });
  else if (age < 18) c.push({ what: 'Visual check once a year until adulthood', why: 'The European guideline keeps it yearly after 8; the AAP leaves it to need from adolescence.', src: 'gn-nfern' });
  if (age >= 2 && age < 18) c.push({ what: 'Spine, by bending test', why: 'Sharp, dystrophic scoliosis starts in early childhood.', src: 'gn-aap19' });
  if (age >= 3 && age < 18) c.push({ what: 'Learning, attention, school', why: 'About half have a learning problem and at least half have ADHD.', src: 'gn-aap19' });
  if (age >= 10) c.push({ what: 'Ask: new pain, fast growth, a lump gone hard?', why: 'Any one of these in a plexiform needs regional MRI, then FDG PET, for a malignant nerve sheath tumor.', src: 'gn-nfern' });
  if (age >= 16 && age < 22) c.push({ what: 'Whole-body MRI once', why: 'European advice at the change to adult care, to map the deep plexiforms (weak recommendation).', src: 'gn-nfern' });
  if (female && age >= 30) c.push({ what: age <= 50 ? 'Breast: mammogram every year, MRI considered' : 'Breast: general population plan', why: age <= 50 ? 'Risk is up to five times higher under 50. Europe puts the yearly MRI first.' : 'No excess risk after 50.', src: 'gn-nfbreast' });
  if (age >= 18) c.push({ what: 'Fingertips: pain with cold or touch', why: 'Glomus tumors under the nail are part of NF1.', src: 'gn-nfern' });
  return c;
}

/* ───────────── TSC ───────────── */
export interface TscItem { id: string; major: boolean; name: string; when: string; look: string }
export const TSC: TscItem[] = [
  { id: 'white', major: true, name: '3 or more white spots, 5 mm or larger', when: 'Birth or infancy; about 90%', look: 'Off-white ovals or ash-leaf shapes on trunk and limbs, much clearer under a Wood lamp on light skin.' },
  { id: 'angio', major: true, name: '3 or more angiofibromas, or a forehead plaque', when: 'From 3 to 4 years; about 75%', look: 'Smooth 1 to 3 mm bumps in the nose folds and on cheeks, both sides: pink on light skin, brown to violet on dark skin.' },
  { id: 'ungual', major: true, name: '2 or more ungual fibromas', when: 'Teens and adults; 20 to 80%', look: 'A firm skin-colored peg growing from the nail fold, with a groove in the nail.' },
  { id: 'shagreen', major: true, name: 'Shagreen patch', when: 'Childhood; about half', look: 'A firm, orange-peel plate on the lower back, close to skin color.' },
  { id: 'retina', major: true, name: 'Several retinal hamartomas', when: 'Any age', look: 'Seen by the eye doctor through a wide pupil.' },
  { id: 'cortex', major: true, name: 'Cortical tubers or radial migration lines', when: 'Before birth', look: 'Brain MRI.' },
  { id: 'sen', major: true, name: '2 or more subependymal nodules', when: 'Before birth, calcify later', look: 'Beads along the lateral ventricles on MRI or CT.' },
  { id: 'sega', major: true, name: 'Subependymal giant cell astrocytoma (SEGA)', when: '5 to 15%, childhood and teens', look: 'A growing mass at the foramen of Monro.' },
  { id: 'rhabdo', major: true, name: 'Cardiac rhabdomyoma', when: 'Fetus and newborn; shrinks', look: 'Echo. A baby with one has TSC in 75 to 80%.' },
  { id: 'lam', major: true, name: 'Lymphangioleiomyomatosis (LAM)', when: 'Adult women, 30 to 40%', look: 'Thin-walled cysts on chest CT.' },
  { id: 'aml', major: true, name: '2 or more angiomyolipomas', when: 'Late childhood on; about 70%', look: 'Fatty kidney tumors on MRI.' },
  { id: 'confetti', major: false, name: 'Confetti spots', when: 'More with age', look: 'Dozens of 1 to 3 mm white dots on forearms or shins.' },
  { id: 'pits', major: false, name: '3 or more dental enamel pits', when: 'Permanent teeth', look: 'Pinpoint holes in the enamel.' },
  { id: 'oral', major: false, name: '2 or more mouth fibromas', when: 'Teens and adults', look: 'Smooth bumps on the gum.' },
  { id: 'achromic', major: false, name: 'Pale patch in the retina', when: 'Any age', look: 'Eye exam.' },
  { id: 'cysts', major: false, name: 'Several kidney cysts', when: 'Any age', look: 'Early and many: think of a deletion that also takes PKD1.' },
  { id: 'other', major: false, name: 'Hamartoma outside the kidney', when: 'Any age', look: 'Liver, adrenal and others.' },
  { id: 'bone', major: false, name: 'Sclerotic bone lesions', when: 'Any age', look: 'Dense spots on X-ray or CT.' },
];
export type TscState = 'definite' | 'possible' | 'not';
export function tscVerdict(ids: string[], variant: boolean): { state: TscState; major: number; minor: number; why: string } {
  const on = TSC.filter((t) => ids.includes(t.id)); const major = on.filter((t) => t.major).length; const minor = on.length - major;
  const pair = major === 2 && minor === 0 && ids.includes('lam') && ids.includes('aml');
  if (variant) return { state: 'definite', major, minor, why: 'A pathogenic TSC1 or TSC2 variant is enough alone.' };
  if (pair) return { state: 'possible', major, minor, why: 'LAM with angiomyolipomas counts as one finding: women without TSC can have both. One more feature is needed.' };
  if (major >= 2) return { state: 'definite', major, minor, why: `${major} major features (2 are enough).` };
  if (major === 1 && minor >= 2) return { state: 'definite', major, minor, why: `1 major with ${minor} minor features (2 are enough).` };
  if (major === 1) return { state: 'possible', major, minor, why: 'One major feature: possible TSC.' };
  if (minor >= 2) return { state: 'possible', major, minor, why: `${minor} minor features without a major one: possible TSC.` };
  return { state: 'not', major, minor, why: minor === 1 ? 'One minor feature does not reach "possible".' : 'Nothing counted yet.' };
}
/** What to order next, by age in years. */
export function tscTests(age: number, female: boolean): Check[] {
  const c: Check[] = [{ what: 'Brain MRI every 1 to 3 years', why: age < 25 ? 'Until 25, to catch a growing SEGA.' : 'Stop the routine at 25 if there is no SEGA.', src: 'gn-tsc21' }];
  if (age >= 25) c[0].what = 'Brain MRI only if a SEGA is known or symptoms start';
  if (age < 2) c.push({ what: age < 1 ? 'EEG every 6 weeks' : 'EEG every 3 months', why: 'Every 6 weeks to 12 months of age, every 3 months to 24 months: seizures on the trace come before spasms you can see.', src: 'gn-tsc21' });
  if (age < 4) c.push({ what: 'Echo every 1 to 3 years', why: 'Until the rhabdomyoma has shrunk.', src: 'gn-tsc21' });
  c.push({ what: 'ECG every 3 to 5 years', why: 'For rhythm problems at any age.', src: 'gn-tsc21' }, { what: 'MRI of the abdomen every 1 to 3 years', why: 'For life. A growing angiomyolipoma over 3 cm gets an mTOR inhibitor first.', src: 'gn-tsc21' });
  c.push({ what: 'Skin and eyes once a year, teeth every 6 months', why: 'Treat angiofibromas early, while they are flat.', src: 'gn-tsc21' }, { what: 'Behavior and learning check every year', why: 'TAND: TSC-associated neuropsychiatric disorders.', src: 'gn-tsc21' });
  if (female && age >= 18) c.push({ what: 'Chest CT now, then every 5 to 7 years', why: 'For LAM, until menopause.', src: 'gn-tsc21' });
  return c;
}

/* ───────────── mosaicism ───────────── */
/** Share of all cells that carry the change if one cell is hit after d divisions (all cells dividing alike). */
export const mosaicShare = (d: number) => 1 / 2 ** clamp(Math.round(d), 0, 12);
export type MosaicKind = 'whole' | 'wide' | 'lines' | 'segment' | 'spot';
export const mosaicKind = (d: number): MosaicKind => { const k = clamp(Math.round(d), 0, 5); return k === 0 ? 'whole' : k === 1 ? 'wide' : k <= 3 ? 'lines' : k === 4 ? 'segment' : 'spot'; };

/* ───────────── epidermolysis bullosa ───────────── */
/** Anchors from the basal cell down, as depth. The split sits at a depth; what lies above goes up with the roof. */
export const ANCHORS = [
  { id: 'krt', name: 'Keratins 5 and 14', depth: 1 }, { id: 'bp', name: 'Collagen XVII and integrins', depth: 2 }, { id: 'lam', name: 'Laminin 332', depth: 3 }, { id: 'c4', name: 'Collagen IV (lamina densa)', depth: 4 }, { id: 'c7', name: 'Collagen VII (anchoring fibrils)', depth: 5 },
] as const;
export type EbType = 'ebs' | 'jeb' | 'deb';
export const SPLIT_DEPTH: Record<EbType, number> = { ebs: 1, jeb: 2.5, deb: 5.4 };
/** Antigen mapping: is the marker on the roof or on the floor of the blister? */
export function markerSide(type: EbType, id: string): 'roof' | 'floor' {
  if (type === 'ebs') return 'floor';
  const a = ANCHORS.find((x) => x.id === id); return (a?.depth ?? 9) < SPLIT_DEPTH[type] ? 'roof' : 'floor';
}
export const SCC_CUM: [number, number][] = [[10, 0], [20, 7.5], [35, 67.8], [45, 80.2], [55, 90.1]];
export const SCC_DEATH: [number, number][] = [[20, 0], [35, 38.7], [45, 70], [55, 78.7]];
export type EbPatient = 'rdeb' | 'ddeb' | 'jeb' | 'ebs' | 'kindler';
export type EbDrug = 'vyjuvek' | 'zevaskyn' | 'filsuvez';
export function ebFit(drug: EbDrug, type: EbPatient, months: number): { ok: boolean; why: string } {
  if (drug === 'vyjuvek') return type === 'rdeb' || type === 'ddeb' ? { ok: true, why: 'Dystrophic EB, from birth (label change September 2025).' } : { ok: false, why: 'It carries COL7A1. This type does not lack collagen VII.' };
  if (drug === 'zevaskyn') return type === 'rdeb' ? (months >= 72 ? { ok: true, why: 'Recessive dystrophic EB. The trial patients were 6 to 40 years old.' } : { ok: true, why: 'The label says adults and children without a lower age, but nobody under 6 was in the trial, and it needs anesthesia.' }) : { ok: false, why: 'Label: recessive dystrophic EB only.' };
  if (type === 'ebs' || type === 'kindler') return { ok: false, why: 'Label: dystrophic and junctional EB only.' };
  return months >= 6 ? { ok: true, why: 'Dystrophic or junctional EB, 6 months and older.' } : { ok: false, why: 'Too young: the label starts at 6 months.' };
}
export const vyjuvekMl = (years: number) => (years < 3 ? 1 : 2);
export const zevSheets = (cm2: number) => Math.min(12, Math.ceil(clamp(cm2, 0, 5000) / 41));
/** 1 mm layer: 1 cm2 takes 0.1 mL. */
export const filsuvezMl = (cm2: number) => Math.round(clamp(cm2, 0, 5000) * 0.1 * 10) / 10;
export const nnt = (a: number, b: number) => (a > b ? Math.ceil(Math.round((100 / (a - b)) * 1000) / 1000) : 0);

/* newborn with EB: seven jobs, three ways each */
export interface EbChoice { text: string; good: boolean; harm?: { region: string; name: string }[]; why: string }
export interface EbJob { id: string; name: string; ask: string; choices: EbChoice[] }
export const EB_JOBS: EbJob[] = [
  { id: 'cord', name: 'Cord', ask: 'A plastic clamp sits on the cord stump.', choices: [
    { text: 'Leave the clamp and pad it', good: false, harm: [{ region: 'abdomen', name: 'round the navel' }], why: 'The hard clamp rubs the belly with every breath and diaper change.' },
    { text: 'Take it off and tie the cord', good: true, why: 'A ligature or rubber ring holds the cord with nothing to rub.' },
    { text: 'Tape the clamp flat to the skin', good: false, harm: [{ region: 'abdomen', name: 'under the tape' }], why: 'The tape will take the epidermis with it.' }] },
  { id: 'lift', name: 'Lifting', ask: 'The baby must go to the scale.', choices: [
    { text: 'Roll to the side, hands under a pad, roll back, lift', good: true, why: 'The weight spreads over the pad and nothing slides across the skin.' },
    { text: 'Lift with both hands under the arms', good: false, harm: [{ region: 'axilla', name: 'both armpits' }, { region: 'chest', name: 'sides of the chest' }], why: 'Shear under the fingers splits the skin.' },
    { text: 'Hold the ankles as for a diaper change', good: false, harm: [{ region: 'ankle', name: 'both ankles' }], why: 'A pinch grip strips the ankle.' }] },
  { id: 'place', name: 'Place', ask: 'Term baby, 3.3 kg, temperature 36.8 °C.', choices: [
    { text: 'Incubator, 36 °C, humid', good: false, harm: [{ region: 'groin', name: 'the diaper area' }, { region: 'nape', name: 'the nape' }], why: 'Heat and sweat make more blisters. An incubator is only for another reason, such as prematurity.' },
    { text: 'Open cot on a soft mattress, with the mother', good: true, why: 'EB alone is no reason for an incubator.' },
    { text: 'Radiant warmer, undressed, for watching', good: false, harm: [{ region: 'shin', name: 'both shins, kicking against each other' }], why: 'Bare legs rub each other raw, and heat adds blisters.' }] },
  { id: 'id', name: 'Name band and monitor', ask: 'The nurse needs identification and a saturation reading.', choices: [
    { text: 'Band on the ankle, sticky probe on the foot', good: false, harm: [{ region: 'ankle', name: 'under the band' }, { region: 'foot', name: 'under the probe' }], why: 'Both rub and one sticks.' },
    { text: 'Band over the clothes, clip probe over soft silicone', good: true, why: 'Nothing sticky or tight touches skin. If something is stuck already, loosen it with silicone remover.' },
    { text: 'Band on the wrist, as loose as it goes', good: false, harm: [{ region: 'wrist', name: 'the wrist' }], why: 'A loose band slides and rubs more.' }] },
  { id: 'blister', name: 'Blisters', ask: 'Tense blisters of 1 to 3 cm on fingers and heels.', choices: [
    { text: 'Leave them closed, they protect the skin', good: false, harm: [{ region: 'palm', name: 'the fingers, twice the size by evening' }, { region: 'foot', name: 'the heels' }], why: 'EB blisters do not stop by themselves: the pressure pushes the split outward.' },
    { text: 'Open them and trim the roof away', good: false, harm: [{ region: 'palm', name: 'raw fingers without a roof' }], why: 'The roof is the best dressing there is.' },
    { text: 'Needle through the lowest point, press out, keep the roof', good: true, why: 'Two holes let the fluid out. Check for new blisters at each diaper change.' }] },
  { id: 'dress', name: 'Dressing', ask: 'Both shins are raw from birth.', choices: [
    { text: 'Dry gauze and a strip of tape', good: false, harm: [{ region: 'shin', name: 'the shins, torn when the gauze comes off' }], why: 'Dry gauze grows into the wound.' },
    { text: 'Pain relief, 30 minutes, soft silicone sheet, tube bandage', good: true, why: 'Silicone lifts off without pulling and a tube bandage needs no tape. Wrap fingers and toes apart.' },
    { text: 'Bath first, rub dry, then antiseptic paint', good: false, harm: [{ region: 'thighF', name: 'the thighs, where the towel rubbed' }], why: 'No bath until the birth wounds have healed, and never rub.' }] },
  { id: 'feed', name: 'Feeding', ask: 'The mouth has two erosions. The baby sucks but cries.', choices: [
    { text: 'Tube through the nose, taped to the cheek', good: false, harm: [{ region: 'cheeks', name: 'the cheek' }, { region: 'chin', name: 'the mouth and throat' }], why: 'The tube strips the lining and the tape strips the cheek. Avoid it unless nothing else works.' },
    { text: 'Usual rubber teat, longer feeds', good: false, harm: [{ region: 'chin', name: 'lips and gums' }], why: 'A dry, stiff teat makes new blisters.' },
    { text: 'Breast, or a soft silicone teat wetted first', good: true, why: 'Soften the lips with ointment and wet the teat before each feed.' }] },
];
export function ebHarm(picks: Record<string, number>) {
  const regions = new Set<string>(); let good = 0, bad = 0;
  for (const j of EB_JOBS) { const c = j.choices[picks[j.id] ?? -1]; if (!c) continue; if (c.good) good++; else { bad++; (c.harm ?? []).forEach((h) => regions.add(h.region)); } }
  return { good, bad, sites: [...regions] };
}

/* ───────────── ichthyosis ───────────── */
export type IchId = 'flg' | 'sts' | 'tgm1' | 'cie' | 'ei' | 'spink5' | 'abca12' | 'acquired';
export interface IchFind { sex: 'boy' | 'girl'; onset: 'birth' | 'infancy' | 'later' | 'adult'; birth: 'normal' | 'collodion' | 'armor' | 'blisters' | 'red'; scale: 'fine' | 'brown' | 'plate' | 'redfine' | 'warty' | 'double'; folds: 'spared' | 'involved'; palms: 'lines' | 'normal' | 'thick' }
export interface IchType { id: IchId; name: string; now: string; gene: string; inherit: string; test: string; note: string; hue: number }
export const ICH: IchType[] = [
  { id: 'flg', name: 'Ichthyosis vulgaris', now: 'FLG-nEDD', gene: 'FLG', inherit: 'Semidominant: two faulty copies are worse', test: 'None needed. FLG test only if the picture is unclear.', note: 'Look for eczema, asthma and hay fever: 35 to 70% are atopic.', hue: 45 },
  { id: 'sts', name: 'X-linked recessive ichthyosis', now: 'STS-sEDD', gene: 'STS (Xp22.31 deletion in most)', inherit: 'X-linked: boys, through a carrier mother', test: 'Microarray or FISH for STS, or steroid sulfatase activity.', note: 'Feel both testes (cryptorchidism 10 to 15%), ask about attention (ADHD in about 30%).', hue: 25 },
  { id: 'tgm1', name: 'Lamellar ichthyosis', now: 'TGM1-nEDD', gene: 'TGM1 most often', inherit: 'Autosomal recessive', test: 'Gene panel for the recessive ichthyoses.', note: 'Pulled lower lids need eye drops and an eye doctor.', hue: 18 },
  { id: 'cie', name: 'Congenital ichthyosiform erythroderma', now: 'named by gene, such as ALOX12B-nEDD', gene: 'ALOX12B, ALOXE3 and others', inherit: 'Autosomal recessive', test: 'Gene panel for the recessive ichthyoses.', note: 'Loses heat and water: ask about growth and overheating.', hue: 5 },
  { id: 'ei', name: 'Epidermolytic ichthyosis', now: 'KRT1-nEDD or KRT10-nEDD', gene: 'KRT1, KRT10', inherit: 'Dominant, often new', test: 'Biopsy shows epidermolytic hyperkeratosis; KRT1 and KRT10 test.', note: 'Blisters at birth pass for EB. A parent with a warty streak can have a child with the full disease.', hue: 330 },
  { id: 'spink5', name: 'Netherton syndrome', now: 'SPINK5-sEDD', gene: 'SPINK5', inherit: 'Autosomal recessive', test: 'Hair and eyebrow under the microscope for bamboo hair, then SPINK5.', note: 'Skin lets drugs through: tacrolimus ointment gives blood levels.', hue: 350 },
  { id: 'abca12', name: 'Harlequin ichthyosis', now: 'ABCA12-nEDD', gene: 'ABCA12, both copies', inherit: 'Autosomal recessive', test: 'ABCA12 test; offer it before birth in the next pregnancy.', note: 'Intensive care from the first minute. 56% of 45 reported babies lived.', hue: 0 },
  { id: 'acquired', name: 'Acquired ichthyosis', now: 'not a gene disorder', gene: 'none', inherit: 'Not inherited', test: 'Search the cause: lymphoma, HIV, thyroid, leprosy, lupus, drugs.', note: 'New fish-scale skin in an adult is a question about the rest of the body.', hue: 210 },
];
export function ichRank(f: IchFind): { id: IchId; pts: number; hits: string[]; against: string[] }[] {
  const s: Record<IchId, { pts: number; hits: string[]; against: string[] }> = Object.fromEntries(ICH.map((t) => [t.id, { pts: 0, hits: [], against: [] }])) as never;
  const add = (id: IchId, n: number, t: string) => { s[id].pts += n; (n > 0 ? s[id].hits : s[id].against).push(t); };
  if (f.sex === 'girl') add('sts', -6, 'girls very rarely have it');
  if (f.onset === 'adult') { add('acquired', 7, 'new in an adult'); (['flg', 'sts', 'tgm1', 'cie', 'ei', 'spink5', 'abca12'] as IchId[]).forEach((i) => add(i, -4, 'starts in childhood')); } else add('acquired', -5, 'inherited forms start in childhood');
  if (f.onset === 'birth') { (['tgm1', 'cie', 'ei', 'spink5', 'abca12'] as IchId[]).forEach((i) => add(i, 2, 'there at birth')); add('flg', -4, 'skin is normal at birth'); }
  if (f.onset === 'infancy') { add('flg', 2, 'starts after the first months'); add('sts', 2, 'starts in the first months'); (['tgm1', 'cie', 'abca12'] as IchId[]).forEach((i) => add(i, -3, 'would show at birth')); }
  if (f.onset === 'later') { add('flg', 3, 'starts after the first months'); (['sts', 'tgm1', 'cie', 'abca12', 'ei'] as IchId[]).forEach((i) => add(i, -3, 'would start earlier')); }
  const b = f.birth;
  if (b === 'collodion') { add('tgm1', 4, 'collodion membrane'); add('cie', 4, 'collodion membrane'); }
  if (b === 'armor') { add('abca12', 9, 'armor plates with deep cracks'); }
  if (b === 'blisters') { add('ei', 6, 'blisters and peeling at birth'); }
  if (b === 'red') { add('spink5', 4, 'red, peeling at birth'); add('cie', 2, 'red at birth'); }
  if (b === 'normal') { (['flg', 'sts'] as IchId[]).forEach((i) => add(i, 1, 'normal or only peeling at birth')); add('abca12', -6, 'armor would be there at birth'); }
  const c = f.scale;
  if (c === 'fine') { add('flg', 4, 'fine gray-white scale'); add('acquired', 1, 'looks like ichthyosis vulgaris'); }
  if (c === 'brown') { add('sts', 5, 'large, dark, stuck-on polygons'); }
  if (c === 'plate') { add('tgm1', 5, 'large dark plates over the whole body'); add('abca12', 1, 'plates'); }
  if (c === 'redfine') { add('cie', 5, 'fine white scale on red skin'); add('spink5', 2, 'red scaly skin'); }
  if (c === 'warty') { add('ei', 5, 'warty ridges'); }
  if (c === 'double') { add('spink5', 7, 'moving rings with a double edge of scale'); }
  if (f.folds === 'spared') { add('flg', 3, 'elbow and knee creases clear'); add('sts', 1, 'creases mostly clear'); (['tgm1', 'cie', 'ei'] as IchId[]).forEach((i) => add(i, -2, 'would reach the folds')); } else { add('flg', -3, 'its folds stay clear'); add('ei', 2, 'worst in the folds'); add('tgm1', 1, 'folds involved'); add('cie', 1, 'folds involved'); }
  if (f.palms === 'lines') { add('flg', 3, 'too many palm lines'); add('sts', -2, 'palms are normal'); }
  if (f.palms === 'normal') { add('sts', 2, 'normal palms'); }
  if (f.palms === 'thick') { add('ei', 2, 'thick palms'); add('tgm1', 2, 'thick palms'); add('sts', -2, 'palms are normal'); }
  return ICH.map((t) => ({ id: t.id, ...s[t.id] })).sort((a, z) => z.pts - a.pts);
}

/* skin as a water barrier */
export const bsaFromKg = (kg: number) => { const w = clamp(kg, 0.5, 120); return (4 * w + 7) / (w + 90); };
export const TEWL_ICH = 39.6; export const TEWL_TOP = 8.7; export const KCAL_PER_ML = 0.58;
/** Water and heat lost through the skin in a day. share = fraction of the surface involved; tewl in mL per m2 per hour on involved skin. */
export function skinLoss(kg: number, share: number, tewl: number) {
  const b = bsaFromKg(kg), s = clamp(share, 0, 1), t = clamp(tewl, 0, 150);
  const ml = 24 * b * (s * t + (1 - s) * TEWL_TOP); const base = 24 * b * TEWL_TOP;
  return { bsa: b, ml, base, extra: Math.max(0, ml - base), kcal: ml * KCAL_PER_ML, kcalKg: (ml * KCAL_PER_ML) / clamp(kg, 0.5, 120) };
}
/** Humidity band for a collodion baby: 60 to 80% at the start, down every 3 to 4 days. The step of 10 points is this drawing's choice. */
export function humidityBand(day: number): [number, number] {
  const k = Math.floor((clamp(day, 1, 30) - 1) / 4); return [Math.max(40, 60 - 10 * k), Math.max(50, 80 - 10 * k)];
}
export interface Collodion { day: number; hum: number; temp: number; replace: number; emo: number; kind: 'plain' | 'urea' | 'salicylic' | 'silver'; eyes: boolean; lines: boolean }
/** Labeled model: a 3 kg baby followed for 24 hours. Evaporation falls with humidity; sodium rises with unreplaced water. */
export function collodionRun(c: Collodion) {
  const kg = 3; const grease = 1 - 0.035 * clamp(c.emo, 0, 8); const membrane = 1 - 0.02 * (clamp(c.day, 1, 21) - 1);
  const perH = bsaFromKg(kg) * TEWL_ICH * ((100 - clamp(c.hum, 20, 95)) / 50) * grease * membrane;
  const basal = bsaFromKg(kg) * TEWL_TOP; const unmet = Math.max(0, perH - basal) * (1 - clamp(c.replace, 0, 100) / 100);
  const pts = Array.from({ length: 25 }, (_, h) => ({ h, na: 140 / (1 - (unmet * h) / 2250), temp: 36.8 + (clamp(c.temp, 26, 38) - 33 - (perH - 6) * 0.12) * 0.32 * (1 - Math.exp(-h / 5)) }));
  const end = pts[24]; const [lo, hi] = humidityBand(c.day);
  const flags: { t: string; bad: boolean }[] = [];
  flags.push(c.hum < lo ? { t: `Humidity ${c.hum}% is under the ${lo} to ${hi}% band for day ${c.day}: the membrane cracks and water leaves faster.`, bad: true } : c.hum > hi ? { t: `Humidity ${c.hum}% is over the ${lo} to ${hi}% band for day ${c.day}: warm and wet favors Pseudomonas and Candida. Step down every 3 to 4 days.`, bad: true } : { t: `Humidity ${c.hum}% fits day ${c.day} (${lo} to ${hi}%).`, bad: false });
  flags.push(c.temp < 32 ? { t: 'The incubator is under 32 °C: the baby cools.', bad: true } : c.temp > 34 ? { t: 'Over 34 °C: a baby who cannot sweat through the membrane overheats.', bad: true } : { t: 'Incubator at 32 to 34 °C.', bad: false });
  if (c.kind === 'salicylic') flags.push({ t: 'Salicylic acid is absorbed through this skin: salicylate poisoning. Never in a newborn.', bad: true });
  else if (c.kind === 'urea') flags.push({ t: 'No urea or lactic acid in a newborn: they sting and are absorbed.', bad: true });
  else if (c.kind === 'silver') flags.push({ t: 'Silver sulfadiazine is absorbed: leave it off.', bad: true });
  else flags.push(c.emo < 3 ? { t: 'Plain ointment 3 to 8 times a day; this is too little.', bad: true } : { t: `Plain ointment ${c.emo} times a day.`, bad: false });
  flags.push(c.eyes ? { t: 'Eyes lubricated: the pulled lids cannot close.', bad: false } : { t: 'Eyes are drying: lubricate and call the eye doctor.', bad: true });
  flags.push(c.lines ? { t: 'Every line through this skin is a door for bacteria. Keep one only if you use it.', bad: true } : { t: 'No line that is not needed.', bad: false });
  return { pts, na: end.na, temp: end.temp, lossDay: perH * 24, lossKg: (perH * 24) / kg, weight: -((unmet * 24) / (kg * 1000)) * 100, flags, bad: flags.filter((f) => f.bad).length };
}

/* ───────────── skin to syndrome ───────────── */
export type SignId = 'pits' | 'bcc' | 'tricho' | 'lips' | 'fibrofoll' | 'leio' | 'sebac' | 'cysts' | 'blueNevi' | 'freckleSun' | 'triad' | 'papYellow' | 'scars' | 'jelly' | 'lineBlister' | 'hairWhite' | 'conical' | 'purpuraEczema' | 'boils' | 'laxSkin';
export interface Sign { id: SignId; name: string; where: string }
export const SIGNS: Sign[] = [
  { id: 'pits', name: 'Tiny pits in the palms', where: '1 to 3 mm dents, best seen after soaking' },
  { id: 'bcc', name: 'Many basal cell carcinomas, young', where: 'face and trunk; fewer on dark skin' },
  { id: 'tricho', name: 'Rough papules on face, cobbled gums', where: 'trichilemmomas and mouth papillomas' },
  { id: 'lips', name: 'Brown dots on lips and cheeks inside', where: 'cross the lip border; those inside the mouth stay' },
  { id: 'fibrofoll', name: 'White dome papules on nose and neck', where: 'fibrofolliculomas, from the twenties' },
  { id: 'leio', name: 'Sore pink-brown bumps in a group', where: 'hurt with cold or touch' },
  { id: 'sebac', name: 'Yellow sebaceous adenoma', where: 'off the face or before 50' },
  { id: 'cysts', name: 'Many epidermoid cysts before puberty', where: 'with jaw bumps or extra teeth' },
  { id: 'blueNevi', name: 'Lentigines, blue nevi, skin myxomas', where: 'lips, eyelids, trunk' },
  { id: 'freckleSun', name: 'Freckles on sun-exposed skin by age 2', where: 'about half also burn badly' },
  { id: 'triad', name: 'Net-like pigment, bad nails, white tongue', where: 'neck and chest, nails, mouth' },
  { id: 'papYellow', name: 'Yellow papules like plucked chicken', where: 'sides of neck, armpits' },
  { id: 'scars', name: 'Stretchy skin with thin wide scars', where: 'shins, forehead, elbows' },
  { id: 'jelly', name: 'Skin hangs and creeps back slowly', where: 'face and folds; looks old' },
  { id: 'lineBlister', name: 'Blisters or warts in whorls, baby girl', where: 'limbs and trunk along lines' },
  { id: 'hairWhite', name: 'White forelock, stable white patches', where: 'forehead, belly, mid-limbs' },
  { id: 'conical', name: 'Peg teeth, thin hair, no sweat', where: 'fever in hot rooms' },
  { id: 'purpuraEczema', name: 'Eczema with petechiae, baby boy', where: 'and bloody stools' },
  { id: 'boils', name: 'Boils, eczema from week 4, candida', where: 'scalp, face, folds' },
  { id: 'laxSkin', name: 'Thin skin, veins show, easy bruises', where: 'chest; early varicose veins' },
];
export interface Syndrome { id: string; name: string; gene: string; inherit: string; signs: SignId[]; risk: string; plan: string; pearl: string; src: string }
export const SYNDROMES: Syndrome[] = [
  { id: 'gorlin', name: 'Gorlin (nevoid basal cell carcinoma) syndrome', gene: 'PTCH1; SUFU', inherit: 'Dominant', signs: ['pits', 'bcc'], risk: 'BCCs (median first at 33 years); medulloblastoma under 2% with PTCH1, up to 33% with SUFU; jaw cysts.', plan: 'Skin at least yearly, jaw film every 12 to 18 months from 8 years. Brain MRI every 3 to 4 months to age 3 only with SUFU, then every 6 months to 5 and yearly to 8. No radiotherapy if any other way exists.', pearl: 'Dark skin hides it: fewer BCCs, so look for pits and jaw cysts.', src: 'gn-gorlin' },
  { id: 'cowden', name: 'Cowden syndrome (PTEN)', gene: 'PTEN', inherit: 'Dominant', signs: ['tricho'], risk: 'Breast up to 85%, thyroid about 35%, endometrium about 28% (likely the top of the true range).', plan: 'European plan: breast MRI yearly from 30, thyroid ultrasound yearly from 18 (US centers start in childhood), colonoscopy at 35 to 40, kidney ultrasound every 2 years from 40.', pearl: 'Measure the head: it is large.', src: 'gn-pten' },
  { id: 'pjs', name: 'Peutz-Jeghers syndrome', gene: 'STK11', inherit: 'Dominant', signs: ['lips'], risk: 'Bowel blockage in childhood; any cancer about 85% by 70.', plan: 'Upper endoscopy, colonoscopy and capsule from 8 years; testes yearly from birth; breast from 25; pancreas from 30.', pearl: 'Lip dots fade by puberty, so look inside the cheeks of the parent.', src: 'gn-pjs' },
  { id: 'bhd', name: 'Birt-Hogg-Dubé syndrome', gene: 'FLCN', inherit: 'Dominant', signs: ['fibrofoll'], risk: 'Kidney tumors about 34%, lung cysts 92%, collapsed lung about half.', plan: 'Kidney imaging every 1 to 2 years from 20, for life.', pearl: 'Ask about a collapsed lung in the family.', src: 'gn-bhd' },
  { id: 'hlrcc', name: 'Hereditary leiomyomatosis and renal cell cancer', gene: 'FH', inherit: 'Dominant', signs: ['leio'], risk: 'Aggressive kidney cancer 15 to 30%; fibroids around 30 years.', plan: 'Kidney MRI yearly; the family alliance says from 8 years.', pearl: 'A bump that hurts in the cold is worth a biopsy.', src: 'gn-hlrcc' },
  { id: 'muir', name: 'Muir-Torre syndrome (Lynch)', gene: 'MSH2 in about 90%', inherit: 'Dominant', signs: ['sebac'], risk: 'Colon, endometrium, ovary, urinary tract.', plan: 'Stain the tumor for mismatch repair proteins. Colonoscopy every 1 to 2 years from 20 to 25.', pearl: 'Under 50, more than one, or off the head and neck: test.', src: 'gn-muir' },
  { id: 'fap', name: 'Familial adenomatous polyposis (Gardner)', gene: 'APC', inherit: 'Dominant', signs: ['cysts'], risk: 'Colon cancer, near certain without surgery; desmoid tumors after operations.', plan: 'Colonoscopy from 10 to 12 years.', pearl: 'Epidermoid cysts are rare before puberty. Several of them: feel the jaw.', src: 'gn-fap' },
  { id: 'carney', name: 'Carney complex', gene: 'PRKAR1A', inherit: 'Dominant', signs: ['blueNevi'], risk: 'Heart myxoma with stroke; Cushing syndrome; thyroid and testis tumors.', plan: 'Echocardiogram on the day you think of it, then hormone checks.', pearl: 'Lentigines in about 75%, blue nevi in 43%, skin myxomas in 31%.', src: 'gn-tumor' },
  { id: 'xp', name: 'Xeroderma pigmentosum', gene: 'XPA to XPG, POLH', inherit: 'Recessive', signs: ['freckleSun'], risk: 'First skin cancer at a median of 9 years, melanoma at 22; 10,000 and 2,000 times the usual risk under 20.', plan: 'No daylight UV at all: clothing, film on windows, SPF 30 or more every 2 to 3 hours; vitamin D; skin and eyes checked often; hearing and nerves (a quarter decline).', pearl: 'Half never burn badly. They only freckle, early.', src: 'gn-xp' },
  { id: 'dkc', name: 'Dyskeratosis congenita', gene: 'DKC1, TERT, TERC, TINF2 and others', inherit: 'X-linked, dominant or recessive', signs: ['triad'], risk: 'Marrow failure, lung fibrosis, mouth and throat cancer.', plan: 'Blood count, telomere length by flow-FISH, lungs, liver, mouth. The full triad is present in only 37%.', pearl: 'Never call the white tongue thrush twice without a blood count.', src: 'gn-dkc' },
  { id: 'pxe', name: 'Pseudoxanthoma elasticum', gene: 'ABCC6', inherit: 'Recessive', signs: ['papYellow'], risk: 'Bleeding under the retina, leg artery disease, stomach bleeding in about 15%.', plan: 'Eye exam yearly for angioid streaks; anti-VEGF for new vessels; no contact sports; usually no aspirin.', pearl: 'Looks trivial at 12, takes the sight at 40.', src: 'gn-pxe' },
  { id: 'ceds', name: 'Classical Ehlers-Danlos syndrome', gene: 'COL5A1, COL5A2', inherit: 'Dominant', signs: ['scars'], risk: 'Wounds gape, stitches cut out, joints slip.', plan: 'Beighton score, echo, deep stitches left in longer, shin guards.', pearl: 'The skin snaps back. In cutis laxa it does not.', src: 'gn-eds17' },
  { id: 'veds', name: 'Vascular Ehlers-Danlos syndrome', gene: 'COL3A1', inherit: 'Dominant', signs: ['laxSkin'], risk: 'Rupture of arteries, bowel and uterus.', plan: 'COL3A1 test now; vascular clinic; avoid arterial punctures and needless scopes.', pearl: 'The skin is thin, not stretchy.', src: 'gn-eds17' },
  { id: 'cutis', name: 'Cutis laxa', gene: 'FBLN5, FBLN4, ELN and others', inherit: 'All patterns; also acquired', signs: ['jelly'], risk: 'Emphysema, hernias, aortic aneurysm.', plan: 'Echo, lung function, look for hernias; no smoking.', pearl: 'Skin is loose but not fragile, and joints are not too mobile.', src: 'gn-cutis' },
  { id: 'ip', name: 'Incontinentia pigmenti', gene: 'IKBKG', inherit: 'X-linked dominant', signs: ['lineBlister'], risk: 'Retinal detachment, seizures and stroke in the first weeks, missing teeth.', plan: 'Eye exam now, monthly to 3 to 4 months, every 3 months to 1 year.', pearl: 'Not herpes only: test for herpes and look in the eyes on the same day.', src: 'gn-ip' },
  { id: 'waard', name: 'Piebaldism or Waardenburg syndrome', gene: 'KIT; PAX3, MITF, SOX10', inherit: 'Dominant', signs: ['hairWhite'], risk: 'Hearing loss in Waardenburg (52% type 1, up to 100% with SOX10); Hirschsprung disease in type 4.', plan: 'Hearing test; ask about constipation; measure the inner eye corners.', pearl: 'Patches do not change over the years. Vitiligo does.', src: 'gn-waard' },
  { id: 'hed', name: 'Hypohidrotic ectodermal dysplasia', gene: 'EDA (X-linked), EDAR, EDARADD', inherit: 'Mostly X-linked', signs: ['conical'], risk: 'Overheating and febrile fits in infancy.', plan: 'Cooling plan, wet shirt, air conditioning; dentist by the first teeth.', pearl: 'Unexplained fevers in a hot room, and none in the shade.', src: 'gn-xlhed' },
  { id: 'was', name: 'Wiskott-Aldrich syndrome', gene: 'WAS', inherit: 'X-linked recessive', signs: ['purpuraEczema'], risk: 'Bleeding, infections, lymphoma or leukemia in about 10% over 10 years old.', plan: 'Platelet count and size (small), then stem cell transplant.', pearl: 'Bleeding usually comes before the eczema.', src: 'gn-was' },
  { id: 'hies', name: 'Hyper-IgE syndrome (STAT3)', gene: 'STAT3; DOCK8 when warts and molluscum lead', inherit: 'Dominant; DOCK8 recessive', signs: ['boils'], risk: 'Lung abscess and cysts, fractures.', plan: 'IgE, eosinophils, chest imaging, gene test; staph prevention.', pearl: 'The rash starts within 4 weeks of birth. Eczema starts later.', src: 'gn-ies' },
];
/** Rank by share of the picked signs that a syndrome explains. */
export function matchSyndromes(pick: SignId[]) {
  return SYNDROMES.map((s) => ({ s, n: s.signs.filter((x) => pick.includes(x)).length })).filter((x) => x.n > 0).sort((a, b) => b.n / b.s.signs.length - a.n / a.s.signs.length || b.n - a.n);
}

/* ───────────── incontinentia pigmenti ───────────── */
/** How strongly each of the four stages shows at an age in months, 0 to 1. */
export function ipStages(m: number): [number, number, number, number] {
  const a = clamp(m, 0, 480);
  return [interp([[0, 1], [2, 1], [6, 0.35], [18, 0]], a), interp([[0, 0], [1, 0.2], [2, 1], [6, 0.8], [12, 0]], a), interp([[5, 0], [9, 0.7], [18, 1], [144, 0.8], [252, 0.05], [300, 0]], a), interp([[132, 0], [216, 0.7], [300, 1]], a)];
}
export function ipEye(m: number): string {
  if (m < 4) return 'Eye exam now, then every month until 3 to 4 months';
  if (m < 12) return 'Eye exam every 3 months until 1 year';
  if (m < 36) return 'Eye exam every 6 months until 3 years';
  return 'Eye exam once a year for life';
}

/* ───────────── inheritance ───────────── */
export type Pattern = 'ad' | 'ar' | 'xlr' | 'xld';
/** Four equally likely children for a pair of parents. genotype letters: A normal, a changed; X normal, x changed. */
export interface Child { geno: string; sex: 'any' | 'girl' | 'boy'; state: 'affected' | 'carrier' | 'clear' | 'lost' }
export function punnett(p: Pattern, mother: string, father: string): Child[] {
  const m = mother.split(''), f = father.split(''); const out: Child[] = [];
  for (const a of m) for (const b of f) {
    if (p === 'ad') { const n = [a, b].filter((x) => x === 'a').length; out.push({ geno: [a, b].sort().join(''), sex: 'any', state: n ? 'affected' : 'clear' }); }
    else if (p === 'ar') { const n = [a, b].filter((x) => x === 'a').length; out.push({ geno: [a, b].sort().join(''), sex: 'any', state: n === 2 ? 'affected' : n === 1 ? 'carrier' : 'clear' }); }
    else {
      const boy = b === 'Y'; const n = [a, b].filter((x) => x === 'x').length;
      const state = p === 'xlr' ? (boy ? (n ? 'affected' : 'clear') : n === 2 ? 'affected' : n ? 'carrier' : 'clear') : boy ? (n ? 'lost' : 'clear') : n ? 'affected' : 'clear';
      out.push({ geno: `${a}${b}`, sex: boy ? 'boy' : 'girl', state });
    }
  }
  return out;
}
/** Share of live births that are affected. */
export function affectedShare(kids: Child[]) {
  const live = kids.filter((k) => k.state !== 'lost'); return live.length ? live.filter((k) => k.state === 'affected').length / live.length : 0;
}

const NONE: NfOpts = { parent: false, plexiform: false, opg: false, bone: false, variant: false };
const COL: Collodion = { day: 1, hum: 70, temp: 33, replace: 100, emo: 6, kind: 'plain', eyes: true, lines: false };
const b01 = (v: boolean) => (v ? 1 : 0);
export const TESTS: SelfTest[] = [
  ['NF1: spots alone, no parent', b01(nf1Verdict(['cal'], false).met), 0, 0], ['NF1: spots with a parent', b01(nf1Verdict(['cal'], true).met), 1, 0], ['NF1: spots and freckles', b01(nf1Verdict(['cal', 'freckles'], false).met), 1, 0], ['NF1: pigment only flag', b01(nf1Verdict(['cal', 'freckles'], false).pigmentOnly), 1, 0],
  ['NF1 model: spots over 5 mm at birth', calCount(0), 5, 0], ['NF1 model: at 1 year', calCount(1), 8, 0], ['NF1 model: over 15 mm at 13', calCount(13), 6, 0], ['NF1 model: first met without extras', nf1FirstMet(NONE), 4, 0.01], ['NF1 model: bone at 1', nf1FirstMet({ ...NONE, bone: true }), 1, 0.01],
  ['TSC: 2 major', b01(tscVerdict(['white', 'angio'], false).state === 'definite'), 1, 0], ['TSC: LAM and AML only', b01(tscVerdict(['lam', 'aml'], false).state === 'possible'), 1, 0], ['TSC: LAM, AML and one minor', b01(tscVerdict(['lam', 'aml', 'pits'], false).state === 'definite'), 1, 0], ['TSC: 1 major 2 minor', b01(tscVerdict(['white', 'confetti', 'pits'], false).state === 'definite'), 1, 0], ['TSC: 1 major 1 minor', b01(tscVerdict(['white', 'pits'], false).state === 'possible'), 1, 0], ['TSC: one minor', b01(tscVerdict(['pits'], false).state === 'not'), 1, 0],
  ['Mosaic: after 3 divisions', mosaicShare(3), 0.125, 1e-9],
  ['EB: collagen IV in junctional is on the floor', b01(markerSide('jeb', 'c4') === 'floor'), 1, 0], ['EB: collagen IV in dystrophic is on the roof', b01(markerSide('deb', 'c4') === 'roof'), 1, 0], ['RDEB SCC at 35', interp(SCC_CUM, 35), 67.8, 0.01], ['RDEB SCC at 40', interp(SCC_CUM, 40), 74, 0.01],
  ['Zevaskyn sheets for 100 cm2', zevSheets(100), 3, 0], ['Vyjuvek NNT 65 against 26', nnt(65, 26), 3, 0], ['Filsuvez NNT 41.3 against 28.9', nnt(41.3, 28.9), 9, 0], ['Filsuvez mL for 100 cm2', filsuvezMl(100), 10, 0.001],
  ['BSA 20.6 kg', bsaFromKg(20.6), 0.808, 0.002], ['Ichthyosis heat, 20.6 kg child', skinLoss(20.6, 1, TEWL_ICH).kcal, 445.6, 1.5], ['Humidity day 1 low', humidityBand(1)[0], 60, 0], ['Humidity day 1 high', humidityBand(1)[1], 80, 0], ['Humidity day 9 high', humidityBand(9)[1], 60, 0], ['Collodion: all water replaced keeps sodium', collodionRun(COL).na, 140, 0.01], ['Collodion: day 1 in band', collodionRun(COL).bad, 0, 0],
  ['AR carriers', affectedShare(punnett('ar', 'Aa', 'Aa')), 0.25, 1e-9], ['AD one parent', affectedShare(punnett('ad', 'Aa', 'AA')), 0.5, 1e-9], ['XLR carrier mother', affectedShare(punnett('xlr', 'Xx', 'XY')), 0.25, 1e-9], ['XLD lethal in boys', affectedShare(punnett('xld', 'Xx', 'XY')), 1 / 3, 1e-9],
  ['Ichthyosis reader: X-linked boy', b01(ichRank({ sex: 'boy', onset: 'infancy', birth: 'normal', scale: 'brown', folds: 'spared', palms: 'normal' })[0].id === 'sts'), 1, 0], ['Ichthyosis reader: vulgaris', b01(ichRank({ sex: 'girl', onset: 'later', birth: 'normal', scale: 'fine', folds: 'spared', palms: 'lines' })[0].id === 'flg'), 1, 0], ['IP: stage 1 at birth', ipStages(0)[0], 1, 0],
];
