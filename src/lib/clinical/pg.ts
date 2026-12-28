import { mix, lesionColor } from '@/lib/skin';
import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
export const round = (v: number, d = 1) => { const k = 10 ** d; return Math.round((v + Number.EPSILON) * k) / k; };

/* ───────────── VASI ───────────── */
export const GRADES = [0, 10, 25, 50, 75, 90, 100] as const;
export const GRADE_TEXT: Record<number, string> = {
  0: 'no pigment loss', 10: 'only specks have lost pigment', 25: 'more pigment than white', 50: 'half and half', 75: 'more white than pigment', 90: 'only specks of pigment left', 100: 'no pigment left',
};
export type VasiSite = 'head' | 'hands' | 'arms' | 'trunk' | 'legs' | 'feet';
/** cap = share of body surface, rule of nines with the hands and feet taken out of the limbs (sum 100) */
export const SITES: { id: VasiSite; name: string; cap: number }[] = [
  { id: 'head', name: 'Head and neck', cap: 9 }, { id: 'hands', name: 'Hands', cap: 4 }, { id: 'arms', name: 'Arms', cap: 14 },
  { id: 'trunk', name: 'Trunk', cap: 37 }, { id: 'legs', name: 'Legs', cap: 32 }, { id: 'feet', name: 'Feet', cap: 4 },
];
const SITE_OF: Record<string, VasiSite> = {
  scalp: 'head', forehead: 'head', cheeks: 'head', midface: 'head', chin: 'head', neck: 'head', scalpB: 'head', nape: 'head', palm: 'hands', handB: 'hands', wrist: 'arms',
  armF: 'arms', antecubital: 'arms', forearmF: 'arms', armB: 'arms', elbow: 'arms', forearmB: 'arms', chest: 'trunk', abdomen: 'trunk', groin: 'trunk', axilla: 'trunk', upperBack: 'trunk', lowerBack: 'trunk', buttocks: 'trunk',
  thighF: 'legs', knee: 'legs', shin: 'legs', ankle: 'legs', thighB: 'legs', popliteal: 'legs', calf: 'legs', foot: 'feet', sole: 'feet',
};
export const siteOf = (region: string): VasiSite => SITE_OF[region] ?? 'trunk';
export interface Area { hu: number; grade: number }
export type VasiIn = Record<VasiSite, Area>;
export const nearestGrade = (p: number) => GRADES.reduce((b, g) => (Math.abs(g - p) < Math.abs(b - p) ? g : b), 0 as number);
/** hand units (1 = 1% of body surface) times share of pigment lost */
export const vasiPart = (a: Area, cap: number) => clamp(a.hu, 0, cap) * (clamp(a.grade, 0, 100) / 100);
export const tVasi = (v: VasiIn) => SITES.reduce((s, x) => s + vasiPart(v[x.id], x.cap), 0);
export const bsaOf = (v: VasiIn) => SITES.reduce((s, x) => s + clamp(v[x.id].hu, 0, x.cap), 0);
export const fVasi = (hu: number, grade: number) => vasiPart({ hu, grade }, 3);
export const improvement = (before: number, now: number) => (before <= 0 ? 0 : clamp(((before - now) / before) * 100, -100, 100));

export type RepSite = 'face' | 'body' | 'hands';
/** ceilings: face 70 to 80%, body about 50%, hands and feet little (Passeron review); the curve between is a drawing aid */
export const CEILING: Record<RepSite, number> = { face: 0.8, body: 0.5, hands: 0.1 };
export function repigment(month: number, site: RepSite, whiteHair: boolean, treated: boolean) {
  if (!treated) return 0;
  return (whiteHair ? Math.min(0.12, CEILING[site]) : CEILING[site]) * (1 - Math.exp(-clamp(month, 0, 24) / 7));
}
/** radius of a pigment island on a hexagonal grid of follicles, spacing a, for a covered share c */
export const islandR = (c: number, a: number) => a * Math.sqrt((clamp(c, 0, 1) * Math.sqrt(3)) / (2 * Math.PI)) * (c > 0.93 ? 1.25 : 1);

export interface Trial { id: string; name: string; when: string; what: string; yes: number; ctl: number; ctlName: string; src: string }
export const TRIALS: Trial[] = [
  { id: 'rux', name: 'Ruxolitinib cream', when: 'week 24', what: 'face at least 75% better', yes: 29.9, ctl: 7.5, ctlName: 'vehicle', src: 'pg-opzelura' },
  { id: 'upa', name: 'Upadacitinib 15 mg', when: 'week 48', what: 'face at least 75% better', yes: 25, ctl: 6, ctlName: 'placebo', src: 'pg-upa' },
  { id: 'uvb', name: 'NB-UVB', when: '12 months', what: 'at least 75% repigmented', yes: 35.7, ctl: 13, ctlName: 'same light at 3 months', src: 'pg-bae17' },
];

/* ───────────── vitiligo plan ───────────── */
export interface VitIn { seg: boolean; signs: string[]; site: RepSite; bsa: number; age: number; stable: number; heart: boolean; pregnant: boolean }
export interface PlanLine { head: string; body: string; kind: 'do' | 'maybe' | 'no' }
export function vitiligoPlan(q: VitIn): { active: boolean; title: string; lines: PlanLine[] } {
  const active = q.signs.length > 0; const age = clamp(q.age, 0, 90); const preg = q.pregnant && age >= 12 && age <= 55; const L: PlanLine[] = [];
  const spread = active && (q.bsa >= 3 || q.signs.length >= 2);
  if (spread && !preg) L.push({ kind: 'do', head: 'Stop the spread first', body: age >= 18 ? 'Oral minipulse on two days in a row each week for 3 to 6 months: dexamethasone 5 mg or methylprednisolone 16 mg, with NB-UVB 2 to 3 times a week.' : 'Weekend oral steroid minipulse with the dose scaled to the child, reviewed by pediatrics at 3 months for growth, plus NB-UVB when the child can stand still in the cabinet.' });
  if (spread && preg) L.push({ kind: 'do', head: 'Stop the spread with light', body: 'NB-UVB and topical steroid carry the plan in pregnancy. Leave out JAK inhibitors.' });
  if (q.site === 'face') L.push({ kind: 'do', head: 'Face: tacrolimus 0.1% twice daily', body: 'Give it at least 3 months, then 6 to 12 more if color returns. No steroid thinning on lids and cheeks. Off label.' });
  else L.push({ kind: 'do', head: 'Body: potent topical steroid once daily', body: 'Five days on, two off, evenings. Swap to tacrolimus in the folds.' });
  if (!q.seg && age >= 12 && !preg) L.push({ kind: q.bsa <= 10 ? 'do' : 'maybe', head: 'Ruxolitinib 1.5% cream twice daily', body: q.bsa <= 10 ? 'Labeled from age 12 for nonsegmental disease on up to 10% of the skin, one 60 g tube a week at most. Face 75% better at week 24: 29.9% against 7.5%.' : `The label stops at 10% of the skin and this patient has ${round(q.bsa)}%. Treat the face and other chosen sites only, within that limit.` });
  if (!q.seg && age < 12) L.push({ kind: 'maybe', head: 'Ruxolitinib cream under 12', body: 'Off label for vitiligo with little evidence, though the same cream is labeled for eczema from age 2.' });
  if (q.seg) L.push({ kind: 'no', head: 'JAK inhibitors', body: 'Both labels say nonsegmental vitiligo. Segmental disease was not in the trials.' });
  if (q.bsa > 3 || q.site !== 'face') L.push({ kind: 'do', head: q.bsa > 10 ? 'NB-UVB 2 to 3 times a week' : 'NB-UVB or an excimer lamp', body: 'At least 6 months before you judge. Face and neck respond best, hands and feet hardly at all.' });
  if (!q.seg && age >= 12 && (q.bsa > 10 || active) && !preg) L.push({ kind: q.heart ? 'no' : 'maybe', head: 'Upadacitinib 15 mg once daily', body: q.heart ? 'Labeled from age 12 since November 2026, but heart disease, a past clot, smoking or age over 50 with a risk factor falls under the boxed warning. Choose light.' : 'First pill approved for nonsegmental vitiligo (November 2026, age 12 and up). Face 75% better at week 48: 25 and 23% against 6 and 7%. Screen for tuberculosis and give vaccines first.' });
  if (preg) L.push({ kind: 'no', head: 'In pregnancy', body: 'No JAK inhibitor by mouth; hold the cream too. NB-UVB is the main tool.' });
  if (q.stable >= 12 && !active) L.push({ kind: q.seg || q.site !== 'hands' ? 'maybe' : 'maybe', head: 'Melanocyte graft', body: q.seg ? 'Stable segmental vitiligo is the best indication for a cell suspension or blister graft.' : 'Possible after 12 stable months when creams and light have failed.' });
  if (q.bsa > 50) L.push({ kind: 'maybe', head: 'Taking out the last pigment', body: 'An option past 50% of the body when repigmentation has failed. It is permanent, and monobenzone is no longer sold in the US.' });
  L.push({ kind: 'do', head: 'Always', body: `${q.seg ? 'Thyroid disease is less tied to segmental vitiligo.' : 'Check TSH in a new case.'} Offer camouflage from day one, ask about teasing, work and mood, and protect white skin from burning. After repigmentation: tacrolimus 0.1% twice a week keeps it (relapse 9.7% against 40%).` });
  return { active, title: `${q.seg ? 'Segmental' : 'Nonsegmental'} vitiligo, ${active ? 'active' : 'no sign of spread'}, ${round(q.bsa)}% of the skin`, lines: L };
}

/* ───────────── white patches ───────────── */
export type WhiteId = 'vitiligo' | 'alba' | 'versicolor' | 'ashleaf' | 'nevus' | 'leprosy' | 'guttate' | 'mf' | 'pmh' | 'pih';
export interface White { id: WhiteId; name: string; wood: string; touch: string; scrape: string; who: string[]; key: string; next: string; src: string }
export const WHITES: White[] = [
  { id: 'vitiligo', name: 'Vitiligo', wood: 'Bright blue-white with a crisp edge; more spots appear than you saw.', touch: 'Smooth, normal feeling.', scrape: 'No scale.', who: ['Girl, 9, brown skin. Both eyelids and both knees, growing for 4 months.', 'Man, 34, very dark skin. Knuckles, around the mouth and both elbows.', 'Boy, 14, light skin. Noticed only after a summer tan, both hands and shins.'], key: 'Chalk-white, no scale, symmetric, over bones and around openings.', next: 'Look for confetti and Koebner, check TSH, treat now.', src: 'pg-statvit' },
  { id: 'alba', name: 'Pityriasis alba', wood: 'Only slightly paler, blurred edge, no glow.', touch: 'Slightly rough.', scrape: 'Fine dry scale, no hyphae on KOH.', who: ['Boy, 7, dark brown skin, eczema as a baby. Cheeks, worse after summer.', 'Girl, 11, brown skin. Three blurred pale ovals on the cheeks and one on the arm.'], key: 'Child, face, off-white rather than chalk-white, blurred edge, fine scale.', next: 'Moisturizer and sunscreen. Clears by itself in 2 to 3 years.', src: 'pg-aafp19' },
  { id: 'versicolor', name: 'Pityriasis versicolor', wood: 'Yellow-orange glow in some of the spots.', touch: 'Smooth until stretched.', scrape: 'Flour-like scale; KOH shows short hyphae and spores.', who: ['Boy, 16, dark skin, football in August. Upper back and chest, spots running together.', 'Woman, 25, light brown skin. Pale ovals on the shoulders that did not tan.'], key: 'Oily upper trunk, scale when scraped or stretched.', next: 'Topical azole or selenium sulfide; color takes months to return.', src: 'pg-statvit' },
  { id: 'ashleaf', name: 'Ash leaf spots', wood: 'Paler and easier to see, dull white, not the blue-white of vitiligo.', touch: 'Smooth.', scrape: 'No scale.', who: ['Boy, 6 months, brown skin, clusters of sudden flexor jerks. Four pale spots since birth.', 'Girl, 2, very light skin, seizures. Pale ovals on the trunk seen only under the lamp.'], key: 'Present since birth, three or more, often a lance shape, with seizures.', next: 'Work up tuberous sclerosis: three spots of 5 mm or more is a major criterion.', src: 'pg-stathypo' },
  { id: 'nevus', name: 'Nevus depigmentosus', wood: 'Off-white, not bright; edge serrated.', touch: 'Smooth.', scrape: 'No scale.', who: ['Girl, 5, brown skin. One pale jagged patch on the flank since infancy, growing only with her.', 'Boy, 12, dark brown skin. One block-like pale patch on the back, unchanged for years.'], key: 'One patch, there since infancy, jagged edge, stable for life.', next: 'Reassure. Count the spots so you do not miss tuberous sclerosis.', src: 'pg-stathypo' },
  { id: 'leprosy', name: 'Leprosy (Hansen disease)', wood: 'Slightly paler, no glow.', touch: 'Cotton wool is not felt inside the patch; no sweat, few hairs.', scrape: 'Dry, no hyphae.', who: ['Man, 58, light brown skin, central Florida, clears armadillo burrows. One pale plate on the thigh for a year.', 'Woman, 41, dark skin, grew up in Brazil. Two pale patches on the arm, burned her elbow without noticing.'], key: 'The patch is numb.', next: 'Biopsy the edge, feel the nerves, call the health department.', src: 'pg-hansen' },
  { id: 'guttate', name: 'Idiopathic guttate hypomelanosis', wood: 'No accentuation.', touch: 'Smooth.', scrape: 'No scale.', who: ['Woman, 62, brown skin. Dozens of pinhead to pea-sized white dots on the shins for ten years.', 'Man, 55, light skin, sailor. Small porcelain dots on the forearms.'], key: 'After age 30, dots under 5 mm on sun-worn forearms and shins that never merge.', next: 'Harmless. Sun protection; nothing needs treating.', src: 'pg-aafp19' },
  { id: 'mf', name: 'Hypopigmented mycosis fungoides', wood: 'Paler, no glow.', touch: 'Slightly wrinkled, thin in places.', scrape: 'Fine scale, KOH negative.', who: ['Girl, 12, very dark skin. Pale patches on the buttocks and thighs for 3 years, called eczema, then vitiligo.', 'Boy, 15, dark brown skin. Pale patches in the armpits and flanks that improve each summer.'], key: 'Covered skin, years long, patches keep changing, creams fail.', next: 'Biopsy, and repeat it if the first is unclear. NB-UVB works.', src: 'pg-mf' },
  { id: 'pmh', name: 'Progressive macular hypomelanosis', wood: 'Red dots at the hair follicles inside the pale skin.', touch: 'Smooth.', scrape: 'No scale, KOH negative.', who: ['Woman, 20, brown skin. Pale rounds merging down the middle of the back; two azole courses failed.', 'Boy, 17, dark skin. Smooth pale coins on the lower back and belly.'], key: 'Midline trunk, no scale, red follicles under the lamp.', next: 'Explain it is harmless and slow. Acne-type topicals with light are tried; results vary.', src: 'pg-pcdspmh' },
  { id: 'pih', name: 'Postinflammatory hypopigmentation', wood: 'Slightly paler, no glow.', touch: 'Smooth, or dry where eczema still is.', scrape: 'Scale only if the rash is active.', who: ['Boy, 4, very dark skin. Pale patches in the elbow creases where eczema was last month.', 'Woman, 29, dark skin. Pale ovals on the trunk after a scaly rash that faded.'], key: 'The pale skin copies the shape of an old rash.', next: 'Treat what is left of the rash. The color returns by itself over months.', src: 'pg-stathypo' },
];

/* ───────────── melanin depth ───────────── */
/** d 0 = all in the epidermis, 1 = deep dermis. Drawing model: brown, then gray, then blue. */
export function seenColor(tone: number, d: number, load: number) {
  const q = clamp(d, 0, 1); const k = 0.25 + 0.65 * clamp(load, 0, 1); const b = lesionColor(tone, 'brown', k), g = lesionColor(tone, 'gray', k), u = lesionColor(tone, 'blue', k);
  return q <= 0.5 ? mix(b, g, q * 2) : mix(g, u, (q - 0.5) * 2);
}
export function depthRead(d: number) {
  const q = clamp(d, 0, 1);
  if (q < 0.25) return { word: 'brown', where: 'epidermis', wood: 'stands out more, sharper edge', months: '6 to 12 months', cream: 'Creams reach it.', tone: 'ok' as const };
  if (q < 0.55) return { word: 'gray-brown', where: 'epidermis and upper dermis', wood: 'parts stand out, parts do not', months: 'the brown part 6 to 12 months, the gray part years', cream: 'Creams clear the brown share only. Tell the patient what will be left.', tone: 'warn' as const };
  if (q < 0.8) return { word: 'slate gray', where: 'upper dermis, inside macrophages', wood: 'no change', months: 'years, or stays', cream: 'Bleaching creams do not reach it and can irritate more pigment into the skin.', tone: 'stop' as const };
  return { word: 'blue-gray', where: 'deep dermis', wood: 'no change', months: 'years, or stays', cream: 'Find the source: a drug, a metal or melanocytes left in the dermis. No cream helps.', tone: 'stop' as const };
}

/* ───────────── melasma ───────────── */
export const txaGrams = (mg: number, perDay: number, days: number) => (Math.max(0, mg) * Math.max(0, perDay) * Math.max(0, days)) / 1000;
/** grams of sunscreen at the test dose of 2 mg/cm2 */
export const sunscreenG = (bsaPct: number, m2 = 1.73, mgcm2 = 2) => (clamp(bsaPct, 0, 100) / 100) * clamp(m2, 0.2, 3) * 10000 * mgcm2 / 1000;
export interface MelIn { pregnant: boolean; hormone: boolean; clot: boolean; smoke: boolean; dermal: boolean; tone: number; failed: boolean; irritated: boolean }
export function txaCheck(q: MelIn) {
  const stop: string[] = [];
  if (q.pregnant) stop.push('pregnant or nursing'); if (q.hormone) stop.push('estrogen or other hormonal contraception'); if (q.clot) stop.push('own or family clot, or on a blood thinner'); if (q.smoke) stop.push('smoker');
  return { ok: stop.length === 0, stop };
}
export function melasmaPlan(q: MelIn) {
  const am = ['Tinted, broad-spectrum sunscreen SPF 50 with iron oxides, about 1 g for the face, again every 2 hours outdoors. Hat.']; const pm: string[] = []; const more: string[] = [];
  if (q.pregnant) {
    am.push('Azelaic acid 20% if she wants a cream.'); pm.push('Azelaic acid again. No hydroquinone, no tretinoin, no tranexamic acid by mouth.'); more.push('Most melasma of pregnancy fades within a year of the birth; up to 30% lasts for years. Waiting is a real plan.');
  } else {
    if (q.irritated) { pm.push('Bland moisturizer only for 2 to 4 weeks. Irritated skin makes more pigment.'); more.push('Restart with azelaic acid, then the triple cream every second night.'); }
    else pm.push('Triple cream (hydroquinone 4%, tretinoin 0.05%, fluocinolone 0.01%), thin film 30 minutes before bed for 8 weeks, then stop and switch.');
    am.push('Azelaic acid 20% or another non-hydroquinone lightener as the long-term cream.');
    if (q.hormone) more.push('Timing with the pill, patch or implant? Offer a non-hormonal method. Fading takes months.');
    if (q.tone >= 4) more.push('The triple cream was not studied in phototypes V and VI: test a small area, stop at the first burning, and watch for blue-black darkening.');
    if (q.dermal) more.push('Gray tones mean dermal pigment. Say before you start that part of it will stay.');
    if (q.failed) { const t = txaCheck(q); more.push(t.ok ? 'Tranexamic acid 250 mg twice daily for 3 months, after a clot history: mMASI fell 49% against 18%. The gain halves within 3 months of stopping.' : `Tranexamic acid by mouth is out: ${t.stop.join('; ')}.`); more.push('Peels or low-fluence laser last, in trained hands. Pigment often returns within about 3 months, and dark skin can end up darker.'); }
  }
  return { am, pm, more };
}

/* ───────────── dark clue ───────────── */
export type DarkHue = 'brown' | 'gray' | 'blue';
export interface DarkIn { sites: string[]; hue: DarkHue; signs: string[] }
export interface DarkCause { id: string; name: string; sites: string[]; hues: DarkHue[]; signs: string[]; must?: string; why: string; next: string; src: string }
export const DARK_SIGNS: { id: string; l: string }[] = [
  { id: 'hormone', l: 'pregnant or on the pill' }, { id: 'rash', l: 'a rash or acne was there first' }, { id: 'velvet', l: 'velvety and thick' }, { id: 'tired', l: 'tired, thin, low blood pressure' }, { id: 'mouth', l: 'mouth, gums, palm creases or scars dark' },
  { id: 'minocycline', l: 'takes minocycline' }, { id: 'amiodarone', l: 'takes amiodarone' }, { id: 'rub', l: 'rubs or scratches there' }, { id: 'scale', l: 'net-like, slightly scaly' }, { id: 'oil', l: 'hair dye, henna, mustard oil, fragrance' }, { id: 'silver', l: 'uses silver drops or dressings' }, { id: 'cream', l: 'bleaching cream for years' },
];
export const DARK: DarkCause[] = [
  { id: 'melasma', name: 'Melasma', sites: ['cheeks', 'forehead', 'midface', 'chin'], hues: ['brown', 'gray'], signs: ['hormone'], why: 'Symmetric brown patches on the center of the face of an adult, worse each summer.', next: 'Tinted sunscreen, then the melasma plan.', src: 'pg-aafp17' },
  { id: 'pih', name: 'Postinflammatory hyperpigmentation', sites: ['cheeks', 'antecubital', 'popliteal', 'shin', 'chest', 'upperBack'], hues: ['brown', 'gray'], signs: ['rash'], must: 'rash', why: 'The mark copies the shape and place of the rash that came first.', next: 'Control the acne or eczema first; brown marks fade in 6 to 12 months.', src: 'pg-statpih' },
  { id: 'an', name: 'Acanthosis nigricans', sites: ['nape', 'neck', 'axilla', 'groin'], hues: ['brown'], signs: ['velvet'], why: 'Velvety thickening in the folds goes with insulin resistance.', next: 'Weight, blood pressure, A1c. Sudden, widespread, on palms or lips in a thin adult: look for cancer.', src: 'pg-an' },
  { id: 'addison', name: 'Addison disease', sites: ['palm', 'handB', 'elbow', 'knee', 'midface', 'forehead'], hues: ['brown'], signs: ['tired', 'mouth'], why: 'High ACTH darkens the whole skin, most in palm creases, gums, lips, nipples and scars.', next: 'Cortisol at 8 am with ACTH, sodium, potassium. Under 3 mcg/dL suggests it; confirm with cosyntropin 250 mcg.', src: 'pg-addison' },
  { id: 'mino', name: 'Minocycline pigment', sites: ['shin', 'ankle', 'cheeks'], hues: ['blue', 'gray'], signs: ['minocycline'], must: 'minocycline', why: 'Blue-black in old acne scars, blue-gray on the shins, or muddy brown on lit skin.', next: 'Stop it, note the total dose, look at the sclerae, gums and nails.', src: 'pg-jabfm' },
  { id: 'amio', name: 'Amiodarone pigment', sites: ['cheeks', 'forehead', 'midface', 'handB'], hues: ['blue', 'gray'], signs: ['amiodarone'], must: 'amiodarone', why: 'Blue-gray on the lit face after long use.', next: 'Sun cover and a talk with cardiology. It can take a year to clear after stopping.', src: 'pg-jabfm' },
  { id: 'macular', name: 'Friction pigment or macular amyloid', sites: ['upperBack', 'shin', 'elbow'], hues: ['brown'], signs: ['rub', 'scale'], must: 'rub', why: 'Rippled brown over bone, exactly where the hand or the scrub cloth reaches.', next: 'Stop the rubbing, treat the itch.', src: 'pg-macam' },
  { id: 'carp', name: 'Confluent and reticulated papillomatosis', sites: ['chest', 'upperBack', 'neck', 'nape', 'axilla'], hues: ['brown'], signs: ['scale'], must: 'scale', why: 'Teen or young adult, net-like brown scale from the center of the chest; antifungals did nothing.', next: 'Minocycline is first line, azithromycin next. It often comes back.', src: 'pg-carp' },
  { id: 'lpp', name: 'Lichen planus pigmentosus', sites: ['cheeks', 'forehead', 'neck', 'axilla', 'forearmF'], hues: ['gray', 'blue'], signs: ['oil'], why: 'Slate patches of the face, in front of the ears and the neck, mostly in South Asian adults, mean age 37.', next: 'Biopsy, patch test, stop oils and dyes, tacrolimus.', src: 'pg-ganderm' },
  { id: 'edp', name: 'Ashy dermatosis', sites: ['chest', 'abdomen', 'upperBack', 'lowerBack', 'armF', 'thighF'], hues: ['gray'], signs: [], why: 'Ash-gray flat patches on the trunk of someone under 30, most often from Latin America or Asia, sometimes with a thin raised rim early on.', next: 'Biopsy if unsure. No drug works reliably.', src: 'pg-ganderm' },
  { id: 'argyria', name: 'Argyria', sites: ['cheeks', 'forehead', 'midface', 'handB', 'neck'], hues: ['blue', 'gray'], signs: ['silver'], must: 'silver', why: 'Metallic blue-gray on lit skin from swallowed or absorbed silver.', next: 'Stop the silver. The color stays.', src: 'pg-jabfm' },
  { id: 'ochronosis', name: 'Exogenous ochronosis', sites: ['cheeks', 'forehead', 'neck'], hues: ['blue', 'gray'], signs: ['cream'], must: 'cream', why: 'Skin that turns blue-black under a hydroquinone cream.', next: 'Stop the cream. Ask what else is in it: steroid, mercury.', src: 'pg-triluma' },
];
export function rankDark(q: DarkIn) {
  return DARK.map((c) => {
    const hit = q.sites.filter((s) => c.sites.includes(s)).length; const sg = q.signs.filter((s) => c.signs.includes(s)); const miss = c.must && !q.signs.includes(c.must);
    const site = q.sites.length ? (hit / q.sites.length) * 3 + (hit / c.sites.length) * 1.5 : 0; const color = c.hues.includes(q.hue) ? 1.5 : -1.5;
    return { c, pts: Math.max(0, round(site + color + sg.length * 3 - (miss ? 3 : 0), 1)), hit, sg, color: c.hues.includes(q.hue) };
  }).sort((a, b) => b.pts - a.pts);
}

/* ───────────── light rashes ───────────── */
/** onset steps on the slider, in hours */
export const ONSETS: { h: number; l: string }[] = [
  { h: 0.05, l: '3 minutes' }, { h: 0.17, l: '10 minutes' }, { h: 0.5, l: '30 minutes' }, { h: 2, l: '2 hours' }, { h: 6, l: '6 hours' }, { h: 14, l: '14 hours' }, { h: 24, l: '1 day' }, { h: 48, l: '2 days' }, { h: 96, l: '4 days' }, { h: 240, l: '10 days' }, { h: 500, l: '3 weeks' },
];
export type PhotoId = 'burn' | 'pmle' | 'solar' | 'toxic' | 'allergic' | 'phyto' | 'epp' | 'pct' | 'ap' | 'hydroa' | 'lupus';
export interface Photo { id: PhotoId; name: string; h: [number, number]; ages: [number, number]; band?: [number, number]; glass: boolean; signs: string[]; must?: string; lasts: string; next: string; hue: number; src: string }
export const PHOTO_SIGNS: { id: string; l: string }[] = [
  { id: 'spring', l: 'every spring, better by late summer' }, { id: 'itch', l: 'itches, small bumps' }, { id: 'wheal', l: 'wheals, gone within a day' }, { id: 'pain', l: 'burning pain, little to see' }, { id: 'blister', l: 'blisters' }, { id: 'scar', l: 'heals with scars' },
  { id: 'fragile', l: 'fragile hands, hair on the cheeks' }, { id: 'lip', l: 'cracked lower lip, sore eyes' }, { id: 'drug', l: 'doxycycline, thiazide or another sensitizer' }, { id: 'plant', l: 'lime, celery or weeds on the skin' }, { id: 'topical', l: 'sunscreen, fragrance or ketoprofen gel' }, { id: 'malar', l: 'cheeks, not the nasolabial folds; joints' }, { id: 'covered', l: 'spreads to covered skin' },
];
export const PHOTOS: Photo[] = [
  { id: 'burn', name: 'Sunburn', h: [1, 24], ages: [0, 99], band: [290, 320], glass: false, signs: ['blister'], lasts: 'peaks at 12 to 24 hours, peels within days', next: 'Cool compresses and an oral NSAID. Topical steroid adds little.', hue: 5, src: 'pg-msdburn' },
  { id: 'pmle', name: 'Polymorphous light eruption', h: [0.5, 72], ages: [5, 60], band: [320, 400], glass: true, signs: ['spring', 'itch'], lasts: 'days to 2 weeks, no scars', next: 'SPF 50+, topical steroid for the flare, NB-UVB hardening in early spring if it returns each year. ANA once.', hue: 340, src: 'pg-pmle' },
  { id: 'solar', name: 'Solar urticaria', h: [0.02, 0.5], ages: [10, 80], band: [320, 600], glass: true, signs: ['wheal', 'itch'], lasts: 'gone within 24 hours', next: 'Phototest, antihistamine, slow light hardening; omalizumab has helped some.', hue: 25, src: 'pg-msdphoto' },
  { id: 'toxic', name: 'Phototoxic drug reaction', h: [0.2, 24], ages: [0, 99], band: [320, 400], glass: true, signs: ['drug', 'blister', 'pain'], must: 'drug', lasts: 'days after the drug stops', next: 'Stop or swap the drug, or move it to the evening and cover up. Look at the nails.', hue: 200, src: 'pg-msdphoto' },
  { id: 'allergic', name: 'Photoallergic contact dermatitis', h: [20, 72], ages: [10, 99], band: [320, 400], glass: true, signs: ['topical', 'itch', 'covered'], must: 'topical', lasts: 'weeks, eczema-like', next: 'Photopatch test, then avoid the filter or fragrance.', hue: 265, src: 'pg-mdedge' },
  { id: 'phyto', name: 'Phytophotodermatitis', h: [10, 72], ages: [0, 99], band: [320, 400], glass: true, signs: ['plant', 'blister', 'pain'], must: 'plant', lasts: 'peak at 2 to 3 days, brown for months', next: 'Wash, cool, cover. Ask about limes and weeds. The brown fades.', hue: 100, src: 'pg-phyto13' },
  { id: 'epp', name: 'Erythropoietic protoporphyria', h: [0.02, 0.6], ages: [0, 40], band: [390, 420], glass: true, signs: ['pain'], lasts: 'pain up to 3 days', next: 'Erythrocyte protoporphyrin, total and metal-free. Urine is normal.', hue: 285, src: 'pg-epp23' },
  { id: 'pct', name: 'Porphyria cutanea tarda', h: [24, 600], ages: [30, 90], band: [390, 420], glass: true, signs: ['fragile', 'blister', 'scar'], lasts: 'weeks per blister, milia left', next: 'Urine and plasma porphyrins, ferritin, hepatitis C, HIV.', hue: 320, src: 'pg-msdpct' },
  { id: 'ap', name: 'Actinic prurigo', h: [2, 96], ages: [2, 40], glass: true, signs: ['itch', 'lip', 'scar', 'covered'], lasts: 'most of the year', next: 'HLA-DRB1*04:07 supports it. Photodermatology; thalidomide only there.', hue: 45, src: 'pg-photo11' },
  { id: 'hydroa', name: 'Hydroa vacciniforme', h: [2, 48], ages: [2, 18], glass: true, signs: ['blister', 'scar', 'spring'], lasts: 'weeks, pox-like scars', next: 'Biopsy with EBER and a blood EBV load. Fever or face swelling means the severe form.', hue: 180, src: 'pg-photo11' },
  { id: 'lupus', name: 'Cutaneous lupus', h: [48, 600], ages: [10, 80], band: [290, 400], glass: true, signs: ['malar'], lasts: 'weeks to months', next: 'ANA, anti-Ro, urinalysis, biopsy.', hue: 355, src: 'pg-mdedge' },
];
export interface PhotoIn { step: number; age: number; glass: boolean; signs: string[] }
export function rankPhoto(q: PhotoIn) {
  const h = ONSETS[clamp(Math.round(q.step), 0, ONSETS.length - 1)].h; const age = clamp(q.age, 0, 99);
  return PHOTOS.map((p) => {
    const inWin = h >= p.h[0] && h <= p.h[1]; const near = !inWin && h >= p.h[0] / 2.5 && h <= p.h[1] * 2.5; const sg = q.signs.filter((s) => p.signs.includes(s)); const off = q.signs.filter((s) => !p.signs.includes(s)).length;
    const ageOk = age >= p.ages[0] && age <= p.ages[1]; const miss = !!p.must && !q.signs.includes(p.must);
    const pts = (inWin ? 3 : near ? 0.5 : -3) + sg.length * 2.5 - off * 0.8 + (ageOk ? 0.5 : -3) + (q.glass ? (p.glass ? 0.5 : -4) : 0) - (miss ? 2.5 : 0);
    return { p, pts: Math.max(0, round(pts, 1)), inWin, sg, ageOk, glassOk: !q.glass || p.glass, miss };
  }).sort((a, b) => b.pts - a.pts);
}
/** ordinary window glass: UVB stopped, long UVA and light pass (teaching curve, share let through) */
export const glassPass = (nm: number) => clamp((nm - 320) / 40, 0, 0.9);

/** phytophotodermatitis over time: strength 0 to 1 of erythema, blister and pigment */
export function phytoCourse(day: number, sun: boolean, tone = 2) {
  const d = clamp(day, 0, 180); if (!sun) return { red: 0, blister: 0, brown: 0, stage: 'Nothing happens. Without UVA the plant juice is harmless.' };
  const red = d < 0.5 ? 0 : d <= 2.5 ? (d - 0.5) / 2 : clamp(1 - (d - 2.5) / 9, 0, 1);
  const blister = d < 1 ? 0 : d <= 3 ? (d - 1) / 2 : clamp(1 - (d - 3) / 5, 0, 1);
  const brown = d < 6 ? 0 : d <= 16 ? (d - 6) / 10 : clamp(1 - (d - 16) / (110 + tone * 25), 0, 1);
  const stage = d < 0.5 ? 'The afternoon itself: skin looks normal, so nobody links the two.' : d < 1.5 ? 'Within a day: burning, erythema in odd shapes.' : d <= 3.5 ? 'Day 2 to 3: the peak, often with blisters.' : d < 8 ? 'Blisters dry and peel.' : d < 30 ? 'One to two weeks after healing: sharp brown marks. Many patients come only now.' : 'Months: the brown slowly fades. No bleaching cream is needed.';
  return { red, blister, brown, stage };
}

/* ───────────── porphyrins ───────────── */
export interface PorIn { uro: boolean; copro: boolean; pbg: boolean; iso: boolean; stoolProto: boolean; rbc: number; free: number; peak: number }
export type PorId = 'pct' | 'vp' | 'epp' | 'xlp' | 'pseudo';
export interface Por { id: PorId; name: string; body: string; care: string; src: string[] }
export const PORS: Record<PorId, Por> = {
  pct: { id: 'pct', name: 'Porphyria cutanea tarda', body: 'Uroporphyrin and heptacarboxyl porphyrin in urine, isocoproporphyrin in stool, plasma peak at 618 to 620 nm, normal PBG.', care: 'Ferritin, HFE, hepatitis C, HIV. Stop alcohol, smoking and estrogen. Phlebotomy 450 mL every 2 weeks to a ferritin of 20 ng/mL, or hydroxychloroquine 100 mg twice a WEEK. Daily doses injure the liver.', src: ['pg-msdpct', 'pg-singal12', 'pg-plasma'] },
  vp: { id: 'vp', name: 'Variegate porphyria', body: 'Skin like PCT, but stool protoporphyrin and coproporphyrin III are high and plasma peaks at 626 to 628 nm. PBG rises in an attack.', care: 'This one can cause abdominal pain, weakness and seizures. No barbiturates, no sulfonamides. Phlebotomy and hydroxychloroquine do not treat it. Test the family.', src: ['pg-vp', 'pg-plasma'] },
  epp: { id: 'epp', name: 'Erythropoietic protoporphyria', body: 'Erythrocyte protoporphyrin over 3 times the limit with more than 85% metal-free. Plasma peak 634 to 636 nm. Urine normal, because protoporphyrin does not dissolve in water.', care: 'Clothing and tinted glass, vitamin D, liver tests once a year. Afamelanotide 16 mg implant every 2 months in adults. No drug is approved under 18 yet.', src: ['pg-epp23', 'pg-scenesse', 'pg-plasma'] },
  xlp: { id: 'xlp', name: 'X-linked protoporphyria', body: 'Erythrocyte protoporphyrin is high but only 50 to 85% is metal-free; the rest carries zinc.', care: 'Care as for EPP, with ALAS2 testing. Correct iron deficiency.', src: ['pg-epp23'] },
  pseudo: { id: 'pseudo', name: 'No porphyria: pseudoporphyria or another blistering rash', body: 'Blisters like PCT with normal porphyrins.', care: 'Read the drug list (naproxen and other NSAIDs, diuretics, voriconazole), ask about dialysis and sunbeds, and biopsy with immunofluorescence.', src: ['pg-msdphoto', 'pg-plasma'] },
};
export function readPorphyrins(q: PorIn): { id: PorId; warn: string | null } {
  const rbc = clamp(q.rbc, 0, 30), free = clamp(q.free, 0, 100), pk = clamp(q.peak, 600, 650); let id: PorId = 'pseudo';
  if (rbc >= 3) id = free > 85 ? 'epp' : free >= 50 ? 'xlp' : 'pseudo';
  if (id === 'pseudo') { const pct = (q.uro ? 2 : 0) + (q.iso ? 2 : 0) + (pk >= 616 && pk <= 622 ? 1 : 0), vp = (q.copro ? 1 : 0) + (q.stoolProto ? 2 : 0) + (pk >= 624 && pk <= 630 ? 2 : 0) + (q.pbg ? 1 : 0); if (Math.max(pct, vp) >= 2) id = vp >= pct ? 'vp' : 'pct'; }
  let warn: string | null = null;
  if (id === 'pct' && q.pbg) warn = 'A high PBG does not fit PCT. Repeat it: this may be variegate porphyria, and the unsafe-drug list applies until you know.';
  else if (id === 'pct' && pk >= 624 && pk <= 630) warn = 'The plasma peak belongs to variegate porphyria. Check the stool before you treat as PCT.';
  else if (rbc >= 3 && free < 50) warn = 'Mostly zinc protoporphyrin: think iron deficiency or lead, not EPP.';
  else if (id === 'epp' && (q.uro || q.iso)) warn = 'Urine is normal in EPP. A mixed picture needs a porphyria center.';
  return { id, warn };
}
/** emission curve of plasma, peak at p nm, arbitrary units */
export const emission = (nm: number, p: number, on: boolean) => (on ? Math.exp(-((nm - p) ** 2) / (2 * 5.5 ** 2)) + 0.18 * Math.exp(-((nm - 672) ** 2) / 260) : 0) + 0.05;

const zero: VasiIn = { head: { hu: 0, grade: 0 }, hands: { hu: 0, grade: 0 }, arms: { hu: 0, grade: 0 }, trunk: { hu: 0, grade: 0 }, legs: { hu: 0, grade: 0 }, feet: { hu: 0, grade: 0 } };
export const ZERO_VASI = zero;
export const TESTS: SelfTest[] = [
  ['VASI trunk 4 units at 75% plus hands 2 units at 50%', tVasi({ ...zero, trunk: { hu: 4, grade: 75 }, hands: { hu: 2, grade: 50 } }), 4, 0.001],
  ['Whole body white scores 100', tVasi({ head: { hu: 99, grade: 100 }, hands: { hu: 99, grade: 100 }, arms: { hu: 99, grade: 100 }, trunk: { hu: 99, grade: 100 }, legs: { hu: 99, grade: 100 }, feet: { hu: 99, grade: 100 } }), 100, 0.001],
  ['Facial VASI caps at 3', fVasi(5, 100), 3, 0.001],
  ['F-VASI 0.9 to 0.2 is 78% better', improvement(0.9, 0.2), 77.78, 0.01],
  ['Hand unit: 1 palm and 3 thumbs is 1.3% of the skin', bsaOf({ ...zero, arms: { hu: 1.3, grade: 100 } }), 1.3, 0.001],
  ['Tranexamic acid 250 mg twice daily for 84 days, grams', txaGrams(250, 2, 84), 42, 0.001],
  ['Tranexamic acid per day, mg', txaGrams(250, 2, 1) * 1000, 500, 0.001],
  ['Sunscreen for the face, 3% of 1.73 m2, grams', sunscreenG(3), 1.038, 0.001],
  ['Sunscreen for the whole body, grams', sunscreenG(100), 34.6, 0.001],
  ['Glass stops UVB at 300 nm', glassPass(300), 0, 0.001],
  ['Glass passes UVA at 360 nm', glassPass(360), 0.9, 0.001],
  ['PCT panel is read as PCT', readPorphyrins({ uro: true, copro: false, pbg: false, iso: true, stoolProto: false, rbc: 1, free: 20, peak: 619 }).id === 'pct' ? 1 : 0, 1, 0],
  ['EPP panel is read as EPP', readPorphyrins({ uro: false, copro: false, pbg: false, iso: false, stoolProto: true, rbc: 12, free: 95, peak: 635 }).id === 'epp' ? 1 : 0, 1, 0],
  ['VP panel is read as VP', readPorphyrins({ uro: true, copro: true, pbg: true, iso: false, stoolProto: true, rbc: 1, free: 20, peak: 627 }).id === 'vp' ? 1 : 0, 1, 0],
];

/** plant burn or injury: which facts point where */
export const PLANT_FACTS = ['Limes, celery or tall weeds the day before', 'Bright sun after the contact', 'Skin looked normal for about a day', 'Only lit skin, clear under clothes', 'Shape explained by a drip, a stalk or a hand that held juice'];
export const INJURY_FACTS = ['The story changes or does not explain the marks', 'Marks on covered skin too', 'Other marks of different ages', 'A baby who cannot yet move by itself', 'Other injury, fear or neglect'];
export function phytoCall(plant: number, injury: number): { tone: 'ok' | 'warn' | 'stop'; title: string; body: string } {
  if (injury > 0) return { tone: 'stop', title: 'Handle it as a possible inflicted injury', body: 'A plant burn does not explain this fact. Examine the whole skin, document with photographs and a scale, and report as the law asks. Both can be true in one child.' };
  if (plant >= 4) return { tone: 'ok', title: 'Plant burn explains it', body: 'Write down who handled what, when and where. Photograph. See the child again at one to two weeks, when the marks should be brown and flat.' };
  if (plant >= 2) return { tone: 'warn', title: 'Likely, not settled', body: 'Ask again, openly and with the child apart: food, drinks, garden, clothes that day. Review within days.' };
  return { tone: 'warn', title: 'Not enough to call it a plant burn', body: 'Patterned marks without a story need a full skin check and a second opinion.' };
}
