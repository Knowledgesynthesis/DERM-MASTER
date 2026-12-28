import type { SelfTest } from './types';
import { scatter } from '@/lib/skin';
import type { Hue } from '@/lib/skin';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
const r1 = (v: number) => Math.round(v * 10) / 10;
export type VTone = 'ok' | 'warn' | 'stop' | 'info';

/* ───────────── exanthem-clock: day 0 is the first day of the rash ───────────── */
export type ExId = 'measles' | 'rubella' | 'scarlet' | 'roseola' | 'fifth' | 'mono' | 'gianotti' | 'lateral' | 'gloves';
export type Enanthem = 'koplik' | 'palate' | 'tongue' | 'erosions' | 'none';
export interface Exanthem {
  id: ExId; name: string; cause: string; hue: Hue;
  incubation: string;
  /** fever chart as [day, °C] corner points, drawn from the published course, not one patient */
  fever: [number, number][];
  /** region id to [first day, last full day] */
  spread: Record<string, [number, number]>;
  contagious: [number, number] | null; contagiousText: string;
  isolate: string;
  enanthem: Enanthem; enDays: [number, number]; enText: string;
  light: string; dark: string; order: string; test: string; treat: string; watch: string;
  src: string[];
}
export const DAY0 = -12; export const DAY1 = 21;
const same = (ids: string[], w: [number, number]) => Object.fromEntries(ids.map((i) => [i, w])) as Record<string, [number, number]>;
export const EXANTHEMS: Exanthem[] = [
  { id: 'measles', name: 'Measles', cause: 'measles virus', hue: 'red', incubation: '11 to 12 days to the cough, 14 days to the rash (range 7 to 21)', fever: [[-4, 37.2], [-3, 38.4], [-2, 39], [-1, 39.6], [0, 40.2], [2, 40.2], [3, 39], [4, 37.6], [5, 37]], spread: { ...same(['scalp', 'forehead', 'scalpB', 'nape'], [0, 4]), ...same(['cheeks', 'midface', 'chin', 'neck'], [0.4, 4.4]), ...same(['chest', 'upperBack', 'armF', 'armB', 'axilla'], [1, 5]), ...same(['abdomen', 'lowerBack', 'buttocks', 'groin', 'antecubital', 'elbow', 'forearmF', 'forearmB'], [1.7, 5.6]), ...same(['thighF', 'thighB', 'knee', 'popliteal', 'handB', 'wrist'], [2.4, 6.2]), ...same(['shin', 'calf', 'ankle', 'foot', 'palm', 'sole'], [3, 6.8]) },
    contagious: [-4, 4], contagiousText: '4 days before the rash to 4 days after', isolate: 'Airborne room at once, N95. Stay home through day 4 after the rash starts.', enanthem: 'koplik', enDays: [-2, 1.5], enText: 'Koplik spots: gray-white grains on a red cheek lining, opposite the molars, 1 to 2 days before the rash.', light: 'Red-brown flat and raised spots that run together on the face and upper trunk.', dark: 'Dusky brown to violet, or no visible color at all: feel for the papules, look at the eyes and inside the cheek.', order: 'Hairline, face, neck, then down and outward. It fades in the same order.', test: 'Throat or nasopharyngeal swab for RT-PCR, best in the first 3 days, plus urine; blood for IgM, most sensitive from day 3.', treat: 'Fluids, vitamin A once a day for 2 days, antibiotics only for bacterial complications. Call public health the same hour.', watch: 'Pneumonia, encephalitis (1 in 1,000), death (1 to 3 in 1,000 children), SSPE 7 to 10 years later.', src: ['xn-pinkmeasles', 'xn-survmeasles', 'xn-cdcmeasles', 'xn-jhumeasles'] },
  { id: 'rubella', name: 'Rubella', cause: 'rubella virus', hue: 'red', incubation: '17 days (12 to 23)', fever: [[-2, 37], [-1, 37.6], [0, 38], [1, 37.8], [2, 37.2], [3, 37]], spread: { ...same(['forehead', 'cheeks', 'midface', 'chin', 'neck'], [0, 1.4]), ...same(['chest', 'abdomen', 'upperBack', 'lowerBack', 'nape'], [0.5, 2.3]), ...same(['armF', 'armB', 'forearmF', 'forearmB', 'thighF', 'thighB', 'shin', 'calf', 'buttocks'], [0.9, 2.9]) },
    contagious: [-7, 7], contagiousText: '7 days before the rash to 7 days after', isolate: 'Droplet precautions; home for 7 days after the rash starts. Keep away from pregnant people.', enanthem: 'palate', enDays: [-1, 1.5], enText: 'Small red spots on the soft palate can appear (Forchheimer spots). They do not prove rubella.', light: 'Pink, fine, separate spots, fainter than measles, that do not run together.', dark: 'Often invisible. The clue is tender nodes behind the ears and at the back of the head.', order: 'Face first, whole body within 24 hours, gone in about 3 days.', test: 'Nasopharyngeal or throat swab or urine for PCR, blood for serology. The eye cannot diagnose rubella.', treat: 'Nothing specific. Ask who is pregnant at home, at school and in the waiting room.', watch: 'Joint pain in up to 70% of adult women. Congenital rubella: highest risk when the mother is infected in the first 12 weeks.', src: ['xn-cdcrubella', 'xn-pinkrubella', 'xn-crs'] },
  { id: 'scarlet', name: 'Scarlet fever', cause: 'group A strep making erythrogenic toxin', hue: 'red', incubation: '2 to 5 days', fever: [[-2, 37], [-1, 38.8], [0, 39.3], [1, 39], [2, 38.2], [4, 37]], spread: { ...same(['axilla', 'groin', 'antecubital', 'popliteal'], [0, 6.5]), ...same(['chest', 'upperBack', 'neck', 'nape'], [0, 6]), ...same(['abdomen', 'lowerBack', 'buttocks', 'cheeks'], [0.4, 6]), ...same(['armF', 'armB', 'thighF', 'thighB', 'forearmF', 'forearmB'], [0.9, 6.3]), ...same(['shin', 'calf'], [1.3, 6.5]) },
    contagious: [-2, 1], contagiousText: 'until 12 to 24 hours after the first antibiotic dose (drawn: antibiotic started on day 0)', isolate: 'Back to school when afebrile and at least 12 to 24 hours into antibiotics.', enanthem: 'tongue', enDays: [-1, 7], enText: 'Tongue: yellow-white coat with red papillae poking through, then bare and strawberry-like. Throat red, spots on the palate.', light: 'Fine red dots on a flush that blanches, rough as sandpaper, with a pale ring around the mouth.', dark: 'The flush may not show. The sandpaper does: close your eyes and stroke the belly and the inner elbow.', order: 'Trunk first, then outward; darkest lines in the folds (Pastia). Palms and soles spared. Peels after about a week.', test: 'Rapid strep test or culture from the throat.', treat: 'Amoxicillin 50 mg/kg once a day (maximum 1,000 mg) for 10 days, or penicillin V.', watch: 'Peritonsillar abscess, invasive strep, rheumatic fever, glomerulonephritis.', src: ['xn-scarlet', 'xn-nhsscarlet'] },
  { id: 'roseola', name: 'Roseola', cause: 'human herpesvirus 6, sometimes 7', hue: 'red', incubation: '9 to 10 days', fever: [[-4.5, 37], [-4, 39.8], [-3, 40.2], [-2, 40], [-1, 39.6], [-0.3, 38.2], [0, 37]], spread: { ...same(['chest', 'abdomen', 'upperBack', 'lowerBack'], [0, 1.2]), ...same(['neck', 'nape', 'buttocks'], [0.2, 1.3]), ...same(['armF', 'armB', 'thighF', 'thighB'], [0.4, 1.2]) },
    contagious: null, contagiousText: 'no exclusion period', isolate: 'No isolation. The child can return once the fever is gone.', enanthem: 'none', enDays: [0, 0], enText: 'No enanthem that helps.', light: 'Rose-pink flat spots 2 to 5 mm on the trunk, just as the fever stops.', dark: 'Faint brown or violet spots that last hours: parents may miss them. The story of the fever makes the diagnosis.', order: 'Trunk first, then neck; little on face and limbs. Gone in hours to 2 days.', test: 'None in a well child.', treat: 'Fluids and comfort. Stop antibiotics started for the fever.', watch: 'Febrile seizure during the hot days.', src: ['xn-roseola', 'xn-racgp'] },
  { id: 'fifth', name: 'Fifth disease', cause: 'parvovirus B19', hue: 'red', incubation: '4 to 14 days, up to 21', fever: [[-11, 37], [-10, 38], [-8, 38.2], [-6, 37.6], [-5, 37]], spread: { ...same(['cheeks'], [0, 3.5]), ...same(['armF', 'armB', 'forearmF', 'forearmB'], [2, 12]), ...same(['thighF', 'thighB', 'buttocks'], [2.5, 12]), ...same(['chest', 'abdomen', 'upperBack', 'lowerBack', 'shin', 'calf'], [3, 10]) },
    contagious: [-10, -5], contagiousText: 'about 5 days during the fever, days before the rash', isolate: 'None once the cheeks light up. Aplastic crisis is different: contagious for at least a week.', enanthem: 'none', enDays: [0, 0], enText: 'No enanthem that helps.', light: 'Slapped-red cheeks that spare the nose and mouth, then a lacy net on the arms and legs that comes and goes with heat.', dark: 'Cheeks look dusky, darker or swollen; the lace may show as brown lines, best in side light.', order: 'Cheeks, then 1 to 4 days later the lace on limbs and trunk.', test: 'None in a well child. In pregnancy, sickle cell disease or immune failure: IgM and IgG, PCR.', treat: 'None in a well child. Transfusion for aplastic crisis; fetal ultrasound follow-up after infection in pregnancy.', watch: 'Fetal loss 5 to 10%, highest risk at 9 to 20 weeks. Aplastic crisis in hemolytic anemia.', src: ['xn-hanparvo', 'xn-cdcparvo', 'xn-racgp'] },
  { id: 'mono', name: 'Mono plus amoxicillin', cause: 'Epstein-Barr virus and an aminopenicillin', hue: 'red', incubation: 'rash 7 to 10 days after the antibiotic starts', fever: [[-10, 38.6], [-7, 39], [-3, 38.8], [0, 38.6], [3, 38], [6, 37.2]], spread: { ...same(['chest', 'abdomen', 'upperBack', 'lowerBack'], [0, 6]), ...same(['cheeks', 'neck', 'armF', 'armB', 'thighF', 'thighB', 'buttocks'], [0.7, 6.5]), ...same(['forearmF', 'forearmB', 'shin', 'calf', 'palm', 'sole'], [1.6, 7]) },
    contagious: null, contagiousText: 'spread in saliva for a long time; no exclusion period', isolate: 'No isolation.', enanthem: 'palate', enDays: [-8, 0], enText: 'Large tonsils with a gray-white coat and pinpoint red spots on the palate.', light: 'Bright copper-red spots that merge over trunk and limbs, itchy.', dark: 'Dark brown to violet papules and plaques, with brown marks for weeks.', order: 'Trunk first, then face and limbs, palms and soles too.', test: 'EBV antibodies (VCA IgM, EBNA). The Monospot misses many young children.', treat: 'Stop the antibiotic. Do not write "penicillin allergy": reassess later.', watch: 'Airway swelling, splenic rupture.', src: ['xn-monorash', 'xn-ebvlab'] },
  { id: 'gianotti', name: 'Gianotti-Crosti', cause: 'a reaction to a virus, often Epstein-Barr; also after vaccines', hue: 'red', incubation: 'about a week after a cold', fever: [[-7, 37.6], [-6, 38.2], [-4, 37.4], [-3, 37]], spread: { ...same(['cheeks', 'buttocks'], [0, 21]), ...same(['forearmB', 'elbow', 'armB', 'knee', 'shin', 'thighF', 'handB'], [1.5, 21]) },
    contagious: null, contagiousText: 'the rash itself is not contagious', isolate: 'None.', enanthem: 'none', enDays: [0, 0], enText: 'No enanthem.', light: 'Even, flat-topped pink-brown papules 1 to 10 mm that do not merge.', dark: 'Even brown or skin-colored papules, easy to feel; pale or dark dots remain after.', order: 'Cheeks, buttocks, then outer arms and legs, the same on both sides. Trunk spared.', test: 'None if the child is well. Liver tests and hepatitis B only with jaundice, a big liver or no vaccine.', treat: 'Time: 2 to 12 weeks. Emollient or a mild steroid for itch.', watch: 'Parents told "a few days" will come back. Say weeks.', src: ['xn-atypical12', 'xn-racgp'] },
  { id: 'lateral', name: 'Unilateral laterothoracic', cause: 'probably viral, no single virus', hue: 'red', incubation: 'not known', fever: [[-3, 37.4], [-2, 37.9], [-1, 37.3], [0, 37]], spread: { ...same(['axilla'], [0, 21]), ...same(['chest', 'armF', 'upperBack'], [3, 21]), ...same(['abdomen', 'lowerBack', 'thighF'], [9, 21]) },
    contagious: null, contagiousText: 'not contagious in practice', isolate: 'None.', enanthem: 'none', enDays: [0, 0], enText: 'No enanthem.', light: 'Pink fine papules, some eczema-like, in one armpit, spreading down that side.', dark: 'Brown, gray or skin-colored papules, itchy, on one side.', order: 'One armpit or groin, then the same flank; a few spots may cross later.', test: 'None. Scrape for fungus if there is a scaly edge.', treat: 'Emollient, topical steroid for itch. About 5 weeks, at most 3 months.', watch: 'Often called contact dermatitis or ringworm.', src: ['xn-lateral', 'xn-racgp'] },
  { id: 'gloves', name: 'Gloves and socks', cause: 'parvovirus B19 most often', hue: 'violet', incubation: '4 to 14 days, up to 21', fever: [[-3, 37.2], [-2, 38], [0, 38.3], [2, 37.8], [4, 37]], spread: { ...same(['palm', 'handB', 'foot', 'sole'], [0, 9]), ...same(['wrist', 'ankle'], [0.8, 8]) },
    contagious: [-3, 5], contagiousText: 'fever and rash come together, so assume contagious while febrile (drawn as an estimate)', isolate: 'Keep away from pregnant people and people with hemolytic anemia while ill.', enanthem: 'erosions', enDays: [0, 6], enText: 'Small erosions and petechiae on palate and lips.', light: 'Swollen, itchy red hands and feet with purple dots and a sharp edge at wrist and ankle.', dark: 'Dusky, tight swelling; the purple dots show best on palms and soles.', order: 'Hands and feet together, sharp stop at wrists and ankles.', test: 'Parvovirus IgM or PCR if pregnant, anemic or immunocompromised; platelets if petechiae go further up.', treat: 'Nothing specific. Clears in 1 to 2 weeks with peeling.', watch: 'Petechiae beyond hands and feet, or an unwell child: treat as sepsis until proven otherwise.', src: ['xn-racgp', 'xn-atypical12'] },
];
export const exanthem = (id: ExId) => EXANTHEMS.find((e) => e.id === id) ?? EXANTHEMS[0];
export function tempOn(e: Exanthem, day: number) {
  const p = e.fever; if (day <= p[0][0]) return day < p[0][0] - 0.01 && p[0][1] < 38 ? 37 : p[0][1];
  for (let i = 1; i < p.length; i++) if (day <= p[i][0]) { const [a, A] = p[i - 1], [b, B] = p[i]; return A + ((day - a) / Math.max(0.01, b - a)) * (B - A); }
  return 37;
}
/** 0 to 1: rises over half a day, fades over a day and a half after the last full day. */
export const strength = ([from, to]: [number, number], day: number) => (day < from ? 0 : day < from + 0.5 ? 0.4 + ((day - from) / 0.5) * 0.6 : day <= to ? 1 : clamp(1 - (day - to) / 1.5, 0, 1));
/** Joints and folds follow the two regions beside them unless the disease sets them itself. */
const BRIDGE: [string, string, string][] = [['antecubital', 'armF', 'forearmF'], ['elbow', 'armB', 'forearmB'], ['knee', 'thighF', 'shin'], ['popliteal', 'thighB', 'calf'], ['axilla', 'chest', 'armF'], ['groin', 'abdomen', 'thighF']];
const fullSpread = (e: Exanthem) => { const s = { ...e.spread }; for (const [j, a, b] of BRIDGE) if (!s[j] && e.spread[a] && e.spread[b]) s[j] = [Math.max(e.spread[a][0], e.spread[b][0]), Math.min(e.spread[a][1], e.spread[b][1])]; return s; };
export const marksOn = (e: Exanthem, day: number) => Object.fromEntries(Object.entries(fullSpread(e)).map(([k, w]) => [k, strength(w, day)]).filter(([, v]) => (v as number) > 0)) as Record<string, number>;
export const isContagious = (e: Exanthem, day: number) => !!e.contagious && day >= e.contagious[0] && day <= e.contagious[1];
export const rashSummary = (e: Exanthem, day: number) => { const m = marksOn(e, day); const n = Object.keys(m).length; return n === 0 ? (day < 0 ? 'no rash yet' : 'rash gone') : `${n} of 33 chart regions`; };

/* ───────────── rash-reader ───────────── */
export type Clue = 'preCCC' | 'preHot' | 'preSore' | 'preMild' | 'preNone' | 'stFace' | 'stTrunk' | 'stCheek' | 'stPit' | 'stAcral' | 'stExt' | 'lkMerge' | 'lkFine' | 'lkSand' | 'lkLace' | 'lkVes' | 'lkMono' | 'lkPurp' | 'enWhite' | 'enTongue' | 'enPalate' | 'enUlcer' | 'enLips' | 'enNone' | 'agInf' | 'agTod' | 'agSch' | 'agTeen' | 'vxNo' | 'vxYes' | 'vxNew' | 'exMeasles' | 'exDrug' | 'exNode' | 'exFever5';
export interface ClueGroup { id: string; q: string; one: boolean; opts: { v: Clue; l: string }[] }
export const CLUES: ClueGroup[] = [
  { id: 'pre', q: 'Before the rash', one: true, opts: [{ v: 'preCCC', l: 'cough, runny nose, red eyes, high fever' }, { v: 'preHot', l: '3 to 7 days of high fever that has just stopped' }, { v: 'preSore', l: 'sudden sore throat and fever' }, { v: 'preMild', l: 'mild cold or low fever' }, { v: 'preNone', l: 'nothing' }] },
  { id: 'st', q: 'Where it began', one: true, opts: [{ v: 'stFace', l: 'hairline or face' }, { v: 'stTrunk', l: 'trunk' }, { v: 'stCheek', l: 'both cheeks, like a slap' }, { v: 'stPit', l: 'one armpit or groin' }, { v: 'stAcral', l: 'hands, feet, buttocks' }, { v: 'stExt', l: 'cheeks, buttocks and outer limbs' }] },
  { id: 'lk', q: 'What one area looks and feels like', one: true, opts: [{ v: 'lkMerge', l: 'flat and raised spots that merge' }, { v: 'lkFine', l: 'fine separate spots' }, { v: 'lkSand', l: 'sandpaper' }, { v: 'lkLace', l: 'lace' }, { v: 'lkVes', l: 'oval blisters' }, { v: 'lkMono', l: 'even flat-topped papules' }, { v: 'lkPurp', l: 'purple dots with a sharp edge at wrists and ankles' }] },
  { id: 'en', q: 'In the mouth', one: true, opts: [{ v: 'enWhite', l: 'white grains inside the cheek' }, { v: 'enTongue', l: 'strawberry tongue, red throat' }, { v: 'enPalate', l: 'dots on the palate, coated tonsils' }, { v: 'enUlcer', l: 'small ulcers' }, { v: 'enLips', l: 'cracked lips and red tongue, no ulcers' }, { v: 'enNone', l: 'normal' }] },
  { id: 'ag', q: 'Age', one: true, opts: [{ v: 'agInf', l: 'under 1 year' }, { v: 'agTod', l: '1 to 3 years' }, { v: 'agSch', l: '4 to 11 years' }, { v: 'agTeen', l: '12 years or older' }] },
  { id: 'vx', q: 'MMR vaccine', one: true, opts: [{ v: 'vxNo', l: 'none' }, { v: 'vxYes', l: 'up to date' }, { v: 'vxNew', l: 'first dose 7 to 12 days ago' }] },
  { id: 'ex', q: 'Also', one: false, opts: [{ v: 'exMeasles', l: 'travel, outbreak area or measles contact' }, { v: 'exDrug', l: 'amoxicillin for the past week' }, { v: 'exNode', l: 'nodes behind the ears' }, { v: 'exFever5', l: 'fever 5 days or more and still high' }] },
];
export interface Reading { id: string; name: string; w: Partial<Record<Clue, number>>; test: string; act: string; src: string[] }
export const READINGS: Reading[] = [
  { id: 'measles', name: 'Measles', w: { preCCC: 4, stFace: 2, lkMerge: 2, enWhite: 5, vxNo: 2, vxYes: -2, vxNew: -2, exMeasles: 3, agInf: 1, lkSand: -2, lkLace: -3, lkVes: -3, preHot: -2, preNone: -3 }, test: 'Throat or nasopharyngeal swab for RT-PCR, urine, IgM', act: 'Mask, airborne room, phone public health now, list everyone who shared the air.', src: ['xn-pinkmeasles', 'xn-survmeasles'] },
  { id: 'vaccine', name: 'MMR vaccine rash', w: { vxNew: 6, preNone: 1, preMild: 1, lkFine: 2, lkMerge: 1, agTod: 1, enNone: 1, vxNo: -6, vxYes: -4, exMeasles: -1 }, test: 'None. If there was also a real exposure, ask the health laboratory for a PCR that tells vaccine from wild virus.', act: 'Reassure. About 1 in 20 get it, 7 to 10 days after the dose, for a short time.', src: ['xn-pinkmeasles'] },
  { id: 'rubella', name: 'Rubella', w: { preMild: 1, stFace: 2, lkFine: 3, enPalate: 1, vxNo: 2, vxYes: -3, exNode: 3, agTeen: 1, enWhite: -2, preHot: -2 }, test: 'Nasopharyngeal swab or urine for PCR, serology', act: 'Home for 7 days; find pregnant contacts.', src: ['xn-cdcrubella'] },
  { id: 'scarlet', name: 'Scarlet fever', w: { preSore: 4, stTrunk: 1, lkSand: 5, enTongue: 4, enPalate: 1, agSch: 2, agInf: -2, agTod: -1, lkVes: -3, preCCC: -2 }, test: 'Rapid strep test or throat culture', act: 'Amoxicillin or penicillin V for 10 days.', src: ['xn-scarlet'] },
  { id: 'roseola', name: 'Roseola', w: { preHot: 5, stTrunk: 2, lkFine: 2, enNone: 1, agInf: 2, agTod: 2, agSch: -3, agTeen: -4, exFever5: -4, lkSand: -2, lkVes: -3 }, test: 'None', act: 'Explain, stop needless antibiotics.', src: ['xn-roseola'] },
  { id: 'fifth', name: 'Fifth disease', w: { stCheek: 5, lkLace: 5, preMild: 2, preNone: 1, enNone: 1, agSch: 2, agInf: -1, lkSand: -2, lkVes: -3 }, test: 'None in a well child; IgM and PCR if pregnant contact, anemia or immune failure', act: 'School is fine. Ask about pregnancy and sickle cell disease at home.', src: ['xn-hanparvo'] },
  { id: 'hfmd', name: 'Hand, foot and mouth disease', w: { preMild: 1, stAcral: 4, lkVes: 5, enUlcer: 4, agInf: 1, agTod: 2, agTeen: -1, lkSand: -3, lkLace: -3 }, test: 'None; enterovirus PCR of blister fluid if it is widespread or odd', act: 'Pain relief and cold drinks. Spots in different stages mean chickenpox instead.', src: ['xn-cdchfmd'] },
  { id: 'mono', name: 'Epstein-Barr virus plus amoxicillin', w: { exDrug: 4, enPalate: 4, stTrunk: 1, lkMerge: 2, preSore: 2, agTeen: 2, agSch: 1, agInf: -1, exFever5: 1 }, test: 'EBV antibodies, blood film', act: 'Stop the antibiotic; no allergy label today.', src: ['xn-monorash'] },
  { id: 'drug', name: 'Drug exanthem', w: { exDrug: 4, preNone: 2, stTrunk: 2, lkMerge: 2, enNone: 2, enWhite: -3, preCCC: -2 }, test: 'The calendar: day 7 to 14 of the drug, eosinophils if unwell', act: 'Check mucosa, face swelling and fever.', src: ['xn-monorash'] },
  { id: 'gianotti', name: 'Gianotti-Crosti syndrome', w: { stExt: 5, lkMono: 5, preMild: 1, agTod: 2, agInf: 1, agTeen: -1, stTrunk: -3, enNone: 1 }, test: 'None if well', act: 'Say it lasts weeks: 2 to 12.', src: ['xn-atypical12'] },
  { id: 'lateral', name: 'Unilateral laterothoracic exanthem', w: { stPit: 7, lkFine: 1, preMild: 1, agTod: 2, enNone: 1, agTeen: -1 }, test: 'None; scrape a scaly edge for fungus', act: 'Emollient, topical steroid; about 5 weeks.', src: ['xn-lateral'] },
  { id: 'gloves', name: 'Gloves and socks syndrome', w: { lkPurp: 7, stAcral: 2, enUlcer: 1, preMild: 1, agTeen: 1 }, test: 'Platelets if purpura goes above wrist or ankle; parvovirus tests if pregnant or anemic', act: 'If the child looks ill, treat as sepsis first.', src: ['xn-racgp'] },
  { id: 'kd', name: 'Kawasaki disease', w: { exFever5: 5, enLips: 5, lkMerge: 1, stTrunk: 1, agInf: 1, agTod: 2, agTeen: -2, lkVes: -4, enUlcer: -4, enWhite: -3, preHot: -3, exMeasles: -1 }, test: 'CRP, ESR, blood count, albumin, ALT, urine, echocardiogram', act: 'Count the five signs, including the ones that have gone.', src: ['xn-aha24'] },
];
export interface Ranked { r: Reading; score: number; pro: Clue[]; con: Clue[] }
export const readRash = (picked: Clue[]): Ranked[] => READINGS.map((r) => {
  const pro = picked.filter((c) => (r.w[c] ?? 0) > 0), con = picked.filter((c) => (r.w[c] ?? 0) < 0);
  return { r, score: picked.reduce((s, c) => s + (r.w[c] ?? 0), 0), pro, con };
}).sort((a, b) => b.score - a.score);
export const CLUE_TEXT = Object.fromEntries(CLUES.flatMap((g) => g.opts.map((o) => [o.v, o.l]))) as Record<Clue, string>;
/** Any one of these is enough to isolate first and think later. */
export const measlesAlarm = (p: Clue[]) => p.includes('enWhite') || (p.includes('preCCC') && !p.includes('vxYes')) || (p.includes('exMeasles') && (p.includes('preCCC') || p.includes('stFace')) && !p.includes('vxNew'));

/* ───────────── measles-pep ───────────── */
export const imigMl = (kg: number) => r1(Math.min(15, 0.5 * clamp(kg, 0, 300)));
export const ivigMeaslesG = (kg: number) => r1((400 * clamp(kg, 0, 300)) / 1000);
export const vitaminA = (months: number) => (months < 6 ? 50000 : months < 12 ? 100000 : 200000);
export interface PepIn { hours: number; months: number; kg: number; doses: 0 | 1 | 2; pregnant: boolean; frail: boolean }
export interface PepOut { tone: VTone; title: string; vaccine: string; ig: string; watch: string; days: 0 | 21 | 28; next: string; why: string }
export function measlesPep(i: PepIn): PepOut {
  const h = clamp(i.hours, 0, 24 * 21), kg = clamp(i.kg, 2, 150), inIg = h <= 144, inVx = h <= 72;
  const home = 'Home for 21 days after the last exposure';
  if (i.frail) return inIg
    ? { tone: 'stop', title: `IVIG ${ivigMeaslesG(kg)} g today, whatever the vaccine card says`, vaccine: 'No. A live vaccine is unsafe here.', ig: `400 mg/kg by vein = ${ivigMeaslesG(kg)} g`, watch: 'Home and watched for 28 days', days: 28, next: 'Check whether household members are immune and vaccinate those who are not.', why: 'Severe immune failure: old vaccine doses cannot be trusted, and immune globulin works up to 6 days after contact.' }
    : { tone: 'stop', title: 'Too late for immune globulin: watch closely', vaccine: 'No. A live vaccine is unsafe here.', ig: 'No: past 6 days', watch: home, days: 21, next: 'Plan where this person will be seen, in an airborne room, at the first fever.', why: 'Immune globulin has a 6-day window.' };
  if (i.pregnant) {
    if (i.doses === 2) return { tone: 'ok', title: 'Two documented doses: immune', vaccine: 'No, never in pregnancy', ig: 'Not needed', watch: 'No quarantine; report fever', days: 0, next: 'Keep a copy of the vaccine record or a positive IgG in the chart.', why: 'Written doses count as evidence of immunity.' };
    return inIg ? { tone: 'stop', title: `Send measles IgG now; if negative, IVIG ${ivigMeaslesG(kg)} g`, vaccine: 'No, never in pregnancy', ig: `400 mg/kg by vein = ${ivigMeaslesG(kg)} g`, watch: 'Home and watched for 28 days', days: 28, next: 'MMR after the birth, at least 8 months after IVIG.', why: 'Pregnancy raises the risk of pneumonia and pregnancy loss. The muscle dose is too small for an adult.' }
      : { tone: 'warn', title: 'Too late for immune globulin', vaccine: 'No, never in pregnancy', ig: 'No: past 6 days', watch: home, days: 21, next: 'MMR after the birth.', why: 'Immune globulin has a 6-day window.' };
  }
  if (i.months < 6) return inIg
    ? { tone: 'stop', title: `Muscle immune globulin ${imigMl(kg)} mL`, vaccine: 'No: under 6 months', ig: `0.5 mL/kg = ${imigMl(kg)} mL into muscle (maximum 15 mL)`, watch: 'Home and watched for 28 days', days: 28, next: 'First routine MMR at 12 months or later, and at least 6 months after the injection.', why: 'Too young for the vaccine, and among those most likely to die of measles.' }
    : { tone: 'warn', title: 'Too late for immune globulin', vaccine: 'No: under 6 months', ig: 'No: past 6 days', watch: home, days: 21, next: 'MMR on time.', why: 'Immune globulin has a 6-day window.' };
  if (i.doses === 2) return { tone: 'ok', title: 'Immune: nothing to give', vaccine: 'No', ig: 'No', watch: 'No quarantine; report fever or rash', days: 0, next: 'Two doses protect 97%.', why: 'Two written doses are evidence of immunity.' };
  if (i.months < 12) return inVx
    ? { tone: 'warn', title: 'MMR now', vaccine: 'Yes, within 72 hours. This early dose does not count toward the two routine ones.', ig: `Only instead of the vaccine: ${imigMl(kg)} mL`, watch: '21 days at home unless the health department clears the child', days: 21, next: 'Two more doses from 12 months, the first at least 28 days after this one.', why: 'From 6 months the vaccine may stop the infection if given within 72 hours.' }
    : inIg ? { tone: 'stop', title: `Muscle immune globulin ${imigMl(kg)} mL`, vaccine: 'Too late to protect from this contact', ig: `0.5 mL/kg = ${imigMl(kg)} mL into muscle (maximum 15 mL)`, watch: 'Home and watched for 28 days', days: 28, next: 'MMR at 12 months or later, and at least 6 months after the injection.', why: 'Past 72 hours but inside 6 days, and an infant.' }
      : { tone: 'warn', title: 'Too late for either', vaccine: 'Not for this contact', ig: 'No: past 6 days', watch: home, days: 21, next: 'In an outbreak area give the early dose if the child stays well.', why: 'Both windows are closed.' };
  if (i.doses === 1) return { tone: 'ok', title: inVx ? 'Give the second MMR today' : 'Give the second MMR anyway', vaccine: 'Yes, if 28 days have passed since dose 1', ig: 'No', watch: 'Usually no quarantine after the second dose; health care staff follow stricter rules', days: 0, next: 'Two doses protect 97%.', why: 'One written dose counts as immunity for a preschool child and most adults; school children and adults at high risk need two.' };
  return inVx ? { tone: 'warn', title: 'MMR now', vaccine: 'Yes, within 72 hours of the first contact', ig: 'No', watch: 'Back to school after the dose if the health department agrees; watch 21 days', days: 21, next: 'Second dose at least 28 days later.', why: 'Inside 72 hours the vaccine may prevent or soften measles.' }
    : inIg ? { tone: 'warn', title: kg < 30 ? `Ask the health department about muscle immune globulin ${imigMl(kg)} mL` : `Ask the health department about IVIG ${ivigMeaslesG(kg)} g`, vaccine: 'Not for this contact; later, for the next one', ig: kg < 30 ? `Possible: 0.5 mL/kg = ${imigMl(kg)} mL. Infants, pregnant and frail contacts come first.` : `From 30 kg the muscle product is not indicated; 400 mg/kg by vein = ${ivigMeaslesG(kg)} g, only for close, long contact`, watch: 'Home 21 days, 28 if immune globulin is given', days: 28, next: 'MMR 6 months after a muscle dose, 8 months after a dose by vein, or once the 21 days pass without illness.', why: 'Past 72 hours but inside 6 days in a healthy child or adult.' }
      : { tone: 'warn', title: 'Both windows are closed: stay home', vaccine: 'Not for this contact; later, for the next one', ig: 'No: past 6 days', watch: home, days: 21, next: 'MMR if no illness follows.', why: 'Vaccine works to 72 hours, immune globulin to 6 days.' };
}

/* ───────────── vesicle-board ───────────── */
export type VesId = 'varicella' | 'breakthrough' | 'hfmd' | 'mpox' | 'smallpox' | 'herpeticum' | 'zoster';
export interface VesCard { id: VesId; name: string; stage: string; depth: string; site: string; tell: string; next: string; marks: Record<string, number>; src: string[] }
const all = (ids: string[], v: number) => Object.fromEntries(ids.map((i) => [i, v])) as Record<string, number>;
export const VES: VesCard[] = [
  { id: 'varicella', name: 'Chickenpox', stage: 'All stages at once: macule, papule, vesicle, crust', depth: 'Thin roof, superficial, 2 to 4 mm', site: 'Trunk and face more than limbs; scalp too', tell: 'New crops every day beside old crusts. Each spot runs from papule to crust within a day or so.', next: 'PCR of a scab or blister if in doubt; keep home until every spot is crusted.', marks: { ...all(['chest', 'abdomen', 'upperBack', 'lowerBack'], 1), ...all(['cheeks', 'forehead', 'scalp', 'scalpB', 'chin'], 0.7), ...all(['armF', 'armB', 'thighF', 'thighB', 'neck'], 0.4) }, src: ['xn-cdcvzv', 'xn-pinkvzv'] },
  { id: 'breakthrough', name: 'Breakthrough chickenpox', stage: 'Mostly papules, few or no blisters', depth: 'Superficial; fewer than 50 spots', site: 'Trunk, scattered', tell: 'A vaccinated child, little or no fever, a few bites that are not bites.', next: 'Swab a papule or scab for PCR. Contagious until no new spot for 24 hours.', marks: { ...all(['chest', 'abdomen', 'upperBack'], 0.5), ...all(['armF', 'cheeks'], 0.25) }, src: ['xn-cdcvzv', 'xn-survvzv'] },
  { id: 'hfmd', name: 'Hand, foot and mouth disease', stage: 'Similar stage, no crusting crops', depth: 'Superficial, oval, gray roof with a thin halo', site: 'Palms, soles, mouth, buttocks', tell: 'Oval blisters that follow the skin lines of the palm.', next: 'Clinical. PCR only if widespread or the child is ill.', marks: { ...all(['palm', 'sole', 'foot', 'handB'], 1), ...all(['buttocks', 'chin', 'groin'], 0.7), ...all(['knee', 'elbow'], 0.4) }, src: ['xn-cdchfmd', 'xn-msdhfmd'] },
  { id: 'mpox', name: 'Mpox', stage: 'Same stage in one body area', depth: 'Deep-seated, firm or rubbery, often with a central dent', site: 'Genital or anal skin and mouth, then face, hands, feet', tell: 'Few, firm, painful, dented pustules with big nodes.', next: 'Isolate, swab the lesions for orthopoxvirus PCR and clade, and look in the mouth and the anogenital area.', marks: { ...all(['groin', 'chin'], 1), ...all(['palm', 'sole', 'midface', 'handB'], 0.7), ...all(['chest', 'armF', 'thighF'], 0.35) }, src: ['xn-cdcmpox', 'xn-hanmpox'] },
  { id: 'smallpox', name: 'Smallpox (history)', stage: 'All spots in one stage on any one part', depth: 'Deep, hard, round, like beads in the skin', site: 'Face and limbs more than trunk; palms and soles', tell: 'High fever 1 to 4 days before the rash, very ill. Last natural case 1977.', next: 'Today this picture means mpox or chickenpox first. A true match to all three major criteria: isolate and call the health department.', marks: { ...all(['forehead', 'cheeks', 'chin', 'midface', 'forearmF', 'forearmB', 'palm', 'handB', 'sole', 'foot'], 1), ...all(['shin', 'calf', 'armF', 'armB'], 0.7), ...all(['chest', 'upperBack', 'abdomen'], 0.3) }, src: ['xn-smallpox'] },
  { id: 'herpeticum', name: 'Eczema herpeticum', stage: 'One stage, soon punched-out erosions', depth: 'Superficial, 2 to 4 mm, all the same size', site: 'On top of eczema: face, neck, folds', tell: 'Clustered, painful, coin-punch erosions in a child with eczema and fever.', next: 'Start acyclovir now, swab for HSV PCR; near the eye, call ophthalmology today.', marks: { ...all(['cheeks', 'neck', 'antecubital', 'popliteal'], 1), ...all(['forehead', 'chin', 'wrist'], 0.7) }, src: ['xn-niceeh'] },
  { id: 'zoster', name: 'Shingles', stage: 'Same stage within a group, new groups for days', depth: 'Superficial, grouped on one patch of erythema', site: 'One dermatome, stops at the midline', tell: 'A painful band. Spots outside the band and its neighbors make it disseminated.', next: 'Cover it. If disseminated or the patient is immunocompromised: airborne plus contact precautions, IV acyclovir.', marks: { chest: 0.8, upperBack: 0.8 }, src: ['xn-cdczoster'] },
];
export const vesCard = (id: VesId) => VES.find((v) => v.id === id) ?? VES[0];
/** Stage 0 macule, 1 papule, 2 vesicle, 3 pustule, 4 crust, 5 erosion. */
export interface VesSpot { x: number; y: number; r: number; seed: number; stage: number }
/** 240 x 150 units = 60 mm wide (4 units to 1 mm). */
export function vesSpots(id: VesId, seed: number, day = 3): VesSpot[] {
  const box = { x: 8, y: 8, w: 224, h: 118 }; const d = clamp(Math.round(day), 1, 7); const S = Math.floor(clamp(seed, 1, 1e6));
  if (id === 'varicella') return scatter(16, S, box, 5, 9, 9).map((p, i) => ({ ...p, stage: [0, 1, 2, 2, 4][(i + d) % Math.min(5, d + 1)] }));
  if (id === 'breakthrough') return scatter(7, S, box, 5, 7, 22).map((p, i) => ({ ...p, stage: i === 0 ? 2 : i % 3 === 0 ? 0 : 1 }));
  if (id === 'hfmd') return scatter(9, S, box, 7, 11, 14).map((p) => ({ ...p, stage: 2 }));
  if (id === 'mpox') return scatter(6, S, box, 13, 18, 14).map((p) => ({ ...p, stage: d < 2 ? 1 : 3 }));
  if (id === 'smallpox') return scatter(20, S, box, 11, 14, 7).map((p) => ({ ...p, stage: 3 }));
  if (id === 'herpeticum') return scatter(34, S, { x: 40, y: 18, w: 160, h: 96 }, 5, 6.5, 2).map((p, i) => ({ ...p, stage: i % 4 === 0 ? 2 : 5 }));
  return [0, 1, 2].flatMap((k) => scatter(9, S + k * 77, { x: 14 + k * 74, y: 34 + ((S + k * 5) % 3) * 8, w: 62, h: 52 }, 4.5, 7, 1.5).map((p) => ({ ...p, stage: 2 })));
}

/* ───────────── varicella-planner ───────────── */
export const varizigIU = (kg: number) => { const k = clamp(kg, 0.3, 300); return k <= 2 ? 62.5 : Math.min(625, 125 * Math.ceil((k - 1e-9) / 10)); };
export const acyclovirOralMg = (kg: number) => (kg > 40 ? 800 : Math.min(800, Math.round(20 * clamp(kg, 0, 300))));
export const newbornNeedsVarizig = (motherRashDay: number) => motherRashDay >= -5 && motherRashDay <= 2;
export type VzWho = 'immune' | 'healthy' | 'infant' | 'pregnant' | 'frail' | 'newborn' | 'preterm' | 'tiny';
export interface VzOut { tone: VTone; title: string; give: string; dose: string; stay: string; later: string; from: number; to: number }
export function varicellaExposed(who: VzWho, day: number, kg: number, motherDay = 0): VzOut {
  const d = clamp(day, 0, 21); const iu = varizigIU(kg); const vz = d <= 10;
  const none = { from: 0, to: 0 };
  if (who === 'immune') return { tone: 'ok', title: 'Immune: nothing to give', give: 'Nothing', dose: 'none', stay: 'School and work as usual', later: 'Two written doses, past disease diagnosed by a clinician, or a positive test count.', ...none };
  if (who === 'healthy') return { tone: d <= 5 ? 'warn' : 'info', title: d <= 3 ? 'Varicella vaccine today: best window' : d <= 5 ? 'Varicella vaccine today: last window' : 'Too late for this contact; vaccinate for the next one', give: 'Varicella vaccine from 12 months of age', dose: '0.5 mL', stay: d <= 5 ? 'After the dose many schools let the child return; without it, home on days 8 to 21' : 'Home on days 8 to 21 after contact', later: 'Second dose: 3 months later under 13 years, 4 to 8 weeks later from 13.', from: 8, to: 21 };
  if (who === 'infant') return { tone: 'info', title: 'Healthy term infant: watch', give: 'Nothing routine: too young for vaccine, not on the VariZIG list', dose: 'none', stay: 'Watch days 8 to 21', later: 'First vaccine dose at 12 months.', from: 8, to: 21 };
  if (who === 'newborn' && !newbornNeedsVarizig(motherDay)) return { tone: 'info', title: motherDay < -5 ? 'Mother had time to pass on antibody: watch' : 'Outside the 5-days-before to 2-days-after window: watch', give: 'No VariZIG by rule; keep mother and baby together, cover her spots', dose: 'none', stay: 'Watch for 21 days; any blister means PCR and IV acyclovir', later: 'Any fever or blister in the first month needs a full look, HSV included.', from: 8, to: 21 };
  const name = { pregnant: 'Pregnant, not immune', frail: 'Immunocompromised, not immune', newborn: 'Mother\'s rash fell in the danger window', preterm: 'Preterm from 28 weeks, mother not immune', tiny: 'Under 28 weeks or up to 1,000 g' }[who];
  return vz ? { tone: 'stop', title: `${name}: VariZIG ${iu} IU${d <= 4 ? '' : ', the sooner the better'}`, give: 'VariZIG into muscle, ideally within 96 hours, up to day 10', dose: `${iu} IU (125 IU per 10 kg, 62.5 IU up to 2 kg, maximum 625 IU)`, stay: 'Watch and isolate through day 28: the antibody can delay the rash', later: who === 'pregnant' ? 'Vaccinate after the birth, at least 5 months after VariZIG.' : 'Varicella vaccine later only if live vaccine is allowed, at least 5 months after VariZIG.', from: 8, to: 28 }
    : { tone: 'stop', title: `${name}: past day 10, plan for early treatment`, give: 'VariZIG window has closed', dose: 'none', stay: 'Isolate through day 21; start acyclovir at the first spot', later: 'Ask infectious diseases about preventive acyclovir.', from: 8, to: 21 };
}
export type VzRisk = 'healthy' | 'teen' | 'skinlung' | 'pregnant' | 'frail' | 'severe' | 'newborn';
export interface VzTreat { tone: VTone; title: string; drug: string; why: string }
export function varicellaSick(risk: VzRisk, hours: number, kg: number): VzTreat {
  const mg = acyclovirOralMg(kg); const oral = `Acyclovir ${mg} mg by mouth 4 times a day for 5 days (20 mg/kg per dose, maximum 800 mg)`;
  if (risk === 'severe' || risk === 'frail' || risk === 'newborn') return { tone: 'stop', title: 'Admit: intravenous acyclovir now', drug: 'Acyclovir by vein every 8 hours, with fluids and a kidney check. Label for immunocompromised patients: 10 mg/kg per dose from 12 years, 20 mg/kg under 12, for 7 days.', why: risk === 'severe' ? 'Pneumonia, encephalitis, low platelets or hepatitis is severe varicella at any age.' : risk === 'newborn' ? 'Newborns can die of varicella: 30% historically, about 7% now with VariZIG and intensive care.' : 'Without T cells the virus reaches lung, liver and brain. Do not wait for lung signs.' };
  if (risk === 'healthy') return { tone: 'ok', title: 'No antiviral needed', drug: 'Acetaminophen, cool baths, short nails. No aspirin (Reye syndrome); avoid ibuprofen.', why: 'A healthy child of 12 or under with typical disease gets little from acyclovir. A second case in the same house is often heavier: some clinicians treat it.' };
  if (hours > 24) return { tone: risk === 'pregnant' ? 'warn' : 'info', title: risk === 'pregnant' ? 'Past 24 hours: still call obstetrics today' : 'Past 24 hours: little proof that tablets help', drug: risk === 'pregnant' ? `${oral}, if new spots still appear; by vein for any cough or breathlessness` : 'Comfort care; treat if new spots still appear and the risk is real', why: 'Trials started within 24 hours of the first spot. The label has no efficacy data after that.' };
  return { tone: 'warn', title: 'Oral acyclovir today', drug: oral, why: risk === 'teen' ? 'Over 12 years the illness is heavier and pneumonia more likely.' : risk === 'pregnant' ? 'Pneumonia is the danger to the mother. Some experts treat every pregnant patient.' : 'Chronic skin or lung disease, long-term aspirin, or a short or inhaled steroid course puts the child on the treat list.' };
}

/* ───────────── hfm-map: 80 children in the 2011-12 coxsackievirus A6 outbreak ───────────── */
export const A6 = { any: 99, eczema: 55, wide: 61, face: 79, palms: 84, buttocks: 76, trunk: 56, gc: 37, petechiae: 17, peel: 52, nail: 24 };
export const HFM_MARKS = {
  classic: { ...all(['palm', 'sole', 'foot', 'handB'], 1), ...all(['buttocks', 'groin'], 0.45), chin: 0.3 },
  a6: { ...all(['palm', 'sole', 'foot', 'handB'], 0.84), ...all(['cheeks', 'chin', 'midface'], 0.79), ...all(['buttocks', 'groin'], 0.76), ...all(['chest', 'upperBack', 'abdomen', 'lowerBack'], 0.56), ...all(['forearmB', 'elbow', 'knee', 'shin', 'thighB'], 0.6) },
} as const;
export type HfmPhase = 'fever' | 'blisters' | 'fading' | 'peel' | 'nail' | 'done';
export const hfmPhase = (day: number): HfmPhase => (day < 2 ? 'fever' : day <= 7 ? 'blisters' : day <= 10 ? 'fading' : day <= 24 ? 'peel' : day <= 49 ? 'nail' : 'done');

/* ───────────── kawasaki ───────────── */
export type KdSign = 'eyes' | 'mouth' | 'rash' | 'hands' | 'node';
export type KdLab = 'anemia' | 'platelets' | 'albumin' | 'alt' | 'wbc' | 'urine';
export const ivigGrams = (kg: number) => Math.min(100, r1(2 * clamp(kg, 0, 300)));
/** mg per day, [low, high], capped */
export const aspirinModerate = (kg: number): [number, number] => [Math.min(4000, Math.round(30 * clamp(kg, 0, 300))), Math.min(4000, Math.round(50 * clamp(kg, 0, 300)))];
export const aspirinLow = (kg: number): [number, number] => [Math.min(81, Math.round(3 * clamp(kg, 0, 300))), Math.min(81, Math.round(5 * clamp(kg, 0, 300)))];
export const prednisoloneMg = (kg: number) => Math.min(60, r1(2 * clamp(kg, 0, 300)));
export const infliximabMg = (kg: number) => Math.round(10 * clamp(kg, 0, 300));
export interface KdIn { days: number; under6: boolean; signs: KdSign[]; crp: number; esr: number; labs: KdLab[]; echo: 'none' | 'normal' | 'positive'; z: number; shock: boolean }
export type KdStatus = 'complete' | 'incomplete' | 'repeat' | 'labs' | 'early' | 'unlikely';
export interface KdOut { status: KdStatus; tone: VTone; title: string; why: string; next: string[]; high: boolean }
export function kdCall(i: KdIn): KdOut {
  const n = i.signs.length, d = clamp(i.days, 0, 30); const high = i.under6 || (i.echo !== 'none' && i.z >= 2.5);
  const labs = i.labs.filter((l) => l !== 'platelets' || d > 7).length; const inflamed = i.crp >= 3 || i.esr >= 40; const echoPos = i.echo === 'positive' || (i.echo !== 'none' && i.z >= 2.5);
  const treat = ['IVIG 2 g/kg once, over 8 to 12 hours, as soon as possible and before day 10', 'Aspirin with it, then low dose', high ? 'High risk: add a steroid course or infliximab at the start' : 'Echocardiogram now; do not hold the IVIG for it', 'Take the temperature for 36 hours after the drip ends: fever then means resistance'];
  if (n >= 4 && d >= 4) return { status: 'complete', tone: 'stop', title: 'Complete Kawasaki disease: treat', why: d >= 5 ? `${d} days of fever and ${n} of 5 signs.` : `Four signs on day 4 are enough; the usual rule is 5 days of fever.`, next: treat, high };
  if (n >= 4) return { status: 'early', tone: 'warn', title: 'Four signs, too few days: look again tomorrow', why: 'The rule asks for 4 days of fever with 4 signs. Experts sometimes call it on day 3.', next: ['Blood count, CRP, ESR, ALT, albumin, urine now', 'Test for measles, strep and adenovirus if they fit', 'Call the Kawasaki team today', 'Book tomorrow, not "if it gets worse"'], high };
  const enters = (d >= 5 && n >= 2) || (i.under6 && d >= 7);
  if (!enters) {
    if (d >= 5 && n === 1) return { status: 'unlikely', tone: 'info', title: 'One sign: keep looking for another cause', why: 'The incomplete pathway starts at 2 signs, or at 7 days of fever in an infant under 6 months.', next: ['Ask about signs that came and went: red eyes last week count', 'Urine, blood count, CRP', 'Examine again every day while the fever lasts'], high };
    return { status: d >= 5 ? 'unlikely' : 'early', tone: 'info', title: d >= 5 ? 'No sign yet: a fever without a source' : 'Not yet: too early to call', why: d >= 5 ? 'Without any of the five signs only an infant with 7 days of fever enters the pathway.' : `Day ${d} with ${n} of 5 signs. Signs appear one after another, seldom together.`, next: ['Examine daily: eyes, lips, hands, groin, neck', 'Write down every sign with its date'], high };
  }
  if (echoPos) return { status: 'incomplete', tone: 'stop', title: 'Incomplete Kawasaki disease: treat', why: 'A positive echocardiogram settles it, whatever the blood shows.', next: treat, high };
  if (!inflamed) return { status: 'repeat', tone: 'info', title: 'Low CRP and ESR: watch, repeat if the fever goes on', why: `CRP ${i.crp} mg/dL (cut 3.0) and ESR ${i.esr} mm/h (cut 40) are both below the line.`, next: ['Examine daily while febrile; repeat CRP and ESR', 'Echocardiogram if the fingertips start to peel'], high };
  if (labs >= 3) return { status: 'incomplete', tone: 'stop', title: 'Incomplete Kawasaki disease: treat', why: `Inflammation plus ${labs} of 6 supporting labs.`, next: treat, high };
  return i.echo === 'none' ? { status: 'labs', tone: 'warn', title: 'Echocardiogram within 24 hours', why: `Inflammation is there, but only ${labs} of 6 supporting labs count (3 needed).${i.labs.includes('platelets') && d <= 7 ? ' High platelets count only after day 7.' : ''}`, next: ['Echocardiogram now; positive means treat', 'Repeat the blood tests tomorrow'], high }
    : { status: 'repeat', tone: 'warn', title: 'Echo clean, labs short: repeat both in 48 hours', why: `${labs} of 6 supporting labs and a normal echocardiogram do not rule it out while the fever lasts.`, next: ['Repeat the echocardiogram if fever and CRP persist for 48 hours', 'Search again for infection and for MIS-C', 'Ask the Kawasaki team'], high };
}
export interface ZBand { level: 1 | 2 | 3 | 4 | 5; name: string; drugs: string; follow: string; tone: VTone }
export function coronaryBand(z: number, mm: number): ZBand {
  const Z = clamp(z, -5, 60), m = clamp(mm, 0, 30);
  if (Z >= 10 || m >= 8) return { level: 5, name: 'Large or giant aneurysm', drugs: 'Low-dose aspirin plus anticoagulation: warfarin, low-molecular-weight heparin or a DOAC. A second antiplatelet drug may be added.', follow: 'Echo within days and often while it still grows; cardiology for life', tone: 'stop' };
  if (Z >= 5) return { level: 4, name: 'Medium aneurysm', drugs: 'Low-dose aspirin plus clopidogrel. No anticoagulation.', follow: 'Echo within 1 week, then by cardiology for life', tone: 'stop' };
  if (Z >= 2.5) return { level: 3, name: 'Small aneurysm', drugs: 'Low-dose aspirin until it is gone and beyond as cardiology advises. No anticoagulation.', follow: 'Echo within 1 week, then by cardiology', tone: 'warn' };
  if (Z >= 2) return { level: 2, name: 'Dilation only', drugs: 'Low-dose aspirin for 6 weeks; stop if normal then.', follow: 'Echo at 1 to 2 weeks and at 6 weeks', tone: 'info' };
  return { level: 1, name: 'No involvement', drugs: 'Low-dose aspirin for 6 weeks, then stop.', follow: 'Echo at 1 to 2 weeks and at 6 weeks', tone: 'ok' };
}

/* ───────────── kd-or-else ───────────── */
export type DxId = 'kd' | 'misc' | 'measles' | 'scarlet' | 'adeno' | 'tss' | 'drug';
export const DX: { id: DxId; name: string; test: string; first: string }[] = [
  { id: 'kd', name: 'Kawasaki disease', test: 'CRP, ESR, platelets, albumin, ALT, urine, echocardiogram', first: 'IVIG 2 g/kg and aspirin before day 10' },
  { id: 'misc', name: 'MIS-C', test: 'COVID antibody and PCR, troponin, BNP, lymphocytes, platelets, echocardiogram', first: 'IVIG 2 g/kg plus a steroid 1 to 2 mg/kg a day; check heart function before the fluid load' },
  { id: 'measles', name: 'Measles', test: 'RT-PCR swab, urine, IgM', first: 'Airborne room and a call to public health' },
  { id: 'scarlet', name: 'Scarlet fever', test: 'Rapid strep test or culture', first: 'Amoxicillin for 10 days' },
  { id: 'adeno', name: 'Adenovirus', test: 'Respiratory PCR; a positive test alone does not exclude Kawasaki', first: 'Comfort care' },
  { id: 'tss', name: 'Toxic shock syndrome', test: 'Blood pressure, cultures, creatinine, CK, platelets; look for a tampon or wound', first: 'Fluids, clindamycin plus a beta-lactam, source out' },
  { id: 'drug', name: 'Drug reaction (DRESS, SJS, serum sickness-like)', test: 'The drug calendar, eosinophils, ALT, mucosa', first: 'Stop the drug' },
];
/** 2 typical, 1 possible, 0 neutral, -2 against */
export const FINDINGS: { id: string; label: string; v: Record<DxId, number> }[] = [
  { id: 'f5', label: 'Fever 5 days or more', v: { kd: 2, misc: 1, measles: 1, scarlet: -2, adeno: 1, tss: -2, drug: 1 } },
  { id: 'eyeclean', label: 'Red eyes, no discharge, clear ring around the iris', v: { kd: 2, misc: 2, measles: 0, scarlet: -2, adeno: -2, tss: 1, drug: 0 } },
  { id: 'eyewet', label: 'Red eyes with tears or pus', v: { kd: -2, misc: 0, measles: 2, scarlet: -2, adeno: 2, tss: 0, drug: 1 } },
  { id: 'lips', label: 'Cracked lips, strawberry tongue', v: { kd: 2, misc: 1, measles: 0, scarlet: 1, adeno: 0, tss: 1, drug: 0 } },
  { id: 'ulcer', label: 'Mouth ulcers or erosions', v: { kd: -2, misc: 0, measles: 0, scarlet: -2, adeno: 0, tss: 0, drug: 2 } },
  { id: 'exudate', label: 'Exudate on the tonsils', v: { kd: -2, misc: 0, measles: 0, scarlet: 2, adeno: 2, tss: 0, drug: 0 } },
  { id: 'koplik', label: 'Gray-white grains inside the cheek', v: { kd: -2, misc: -2, measles: 2, scarlet: -2, adeno: -2, tss: -2, drug: -2 } },
  { id: 'cough', label: 'Cough and runny nose', v: { kd: 0, misc: 0, measles: 2, scarlet: -2, adeno: 2, tss: 0, drug: 0 } },
  { id: 'hands', label: 'Swollen, tender hands and feet', v: { kd: 2, misc: 1, measles: 0, scarlet: 0, adeno: 0, tss: 1, drug: 1 } },
  { id: 'peel', label: 'Fingertips peel in week 2 or 3', v: { kd: 2, misc: 1, measles: 0, scarlet: 2, adeno: 0, tss: 2, drug: 0 } },
  { id: 'sand', label: 'Sandpaper skin, darker folds', v: { kd: 0, misc: 0, measles: -2, scarlet: 2, adeno: 0, tss: 0, drug: 0 } },
  { id: 'node', label: 'One neck node over 1.5 cm', v: { kd: 2, misc: 1, measles: 0, scarlet: 1, adeno: 1, tss: 0, drug: 1 } },
  { id: 'gut', label: 'Belly pain, vomiting or diarrhea in front', v: { kd: 1, misc: 2, measles: 1, scarlet: 1, adeno: 1, tss: 2, drug: 0 } },
  { id: 'shock', label: 'Low blood pressure', v: { kd: 1, misc: 2, measles: 0, scarlet: 0, adeno: 0, tss: 2, drug: 1 } },
  { id: 'covid', label: 'COVID in the past 60 days', v: { kd: 0, misc: 2, measles: 0, scarlet: 0, adeno: 0, tss: 0, drug: 0 } },
  { id: 'pltlow', label: 'Platelets under 150,000', v: { kd: -2, misc: 2, measles: 1, scarlet: 0, adeno: 0, tss: 2, drug: 1 } },
  { id: 'plthigh', label: 'Platelets over 450,000 after day 7', v: { kd: 2, misc: -2, measles: 0, scarlet: 0, adeno: 0, tss: -2, drug: 0 } },
  { id: 'bcg', label: 'BCG scar red and hard', v: { kd: 2, misc: 0, measles: 0, scarlet: 0, adeno: 0, tss: 0, drug: 0 } },
  { id: 'newdrug', label: 'New drug in the past 8 weeks', v: { kd: 0, misc: 0, measles: 0, scarlet: 0, adeno: 0, tss: 0, drug: 2 } },
];
export const rankDx = (on: string[]) => DX.map((d) => { const f = FINDINGS.filter((x) => on.includes(x.id)); return { d, score: f.reduce((s, x) => s + x.v[d.id], 0), pro: f.filter((x) => x.v[d.id] > 0), con: f.filter((x) => x.v[d.id] < 0) }; }).sort((a, b) => b.score - a.score);

const PEP0: PepIn = { hours: 48, months: 60, kg: 18, doses: 0, pregnant: false, frail: false };
const KD0: KdIn = { days: 5, under6: false, signs: ['eyes', 'mouth', 'rash', 'hands'], crp: 10, esr: 60, labs: [], echo: 'none', z: 0, shock: false };
export const TESTS: SelfTest[] = [
  ['IMIG 8 kg infant is 4 mL', imigMl(8), 4, 0], ['IMIG capped at 15 mL', imigMl(45), 15, 0], ['measles IVIG 70 kg is 28 g', ivigMeaslesG(70), 28, 0],
  ['vitamin A at 4 months', vitaminA(4), 50000, 0], ['vitamin A at 6 months', vitaminA(6), 100000, 0], ['vitamin A at 12 months', vitaminA(12), 200000, 0],
  ['PEP child 48 h: 21 days', measlesPep(PEP0).days, 21, 0], ['PEP infant 100 h: 28 days', measlesPep({ ...PEP0, hours: 100, months: 8, kg: 8 }).days, 28, 0], ['PEP two doses: no quarantine', measlesPep({ ...PEP0, doses: 2 }).days, 0, 0], ['PEP infant past 6 days: 21', measlesPep({ ...PEP0, hours: 150, months: 4, kg: 6 }).days, 21, 0],
  ['VariZIG 1.8 kg', varizigIU(1.8), 62.5, 0], ['VariZIG 3.4 kg', varizigIU(3.4), 125, 0], ['VariZIG 10 kg', varizigIU(10), 125, 0], ['VariZIG 24 kg', varizigIU(24), 375, 0], ['VariZIG 70 kg', varizigIU(70), 625, 0],
  ['newborn: mother rash 5 days before', newbornNeedsVarizig(-5) ? 1 : 0, 1, 0], ['newborn: mother rash 3 days after', newbornNeedsVarizig(3) ? 1 : 0, 0, 0], ['acyclovir 20 kg is 400 mg', acyclovirOralMg(20), 400, 0], ['acyclovir 50 kg is 800 mg', acyclovirOralMg(50), 800, 0], ['VariZIG watch to day 28', varicellaExposed('pregnant', 3, 60).to, 28, 0],
  ['IVIG 12 kg is 24 g', ivigGrams(12), 24, 0], ['IVIG capped at 100 g', ivigGrams(70), 100, 0], ['aspirin low 12 kg', aspirinLow(12)[1], 60, 0], ['aspirin low cap 81 mg', aspirinLow(30)[1], 81, 0], ['aspirin 50 mg/kg at 12 kg', aspirinModerate(12)[1], 600, 0], ['prednisolone cap 60 mg', prednisoloneMg(40), 60, 0], ['infliximab 12 kg', infliximabMg(12), 120, 0],
  ['Z 2.4 is level 2', coronaryBand(2.4, 2).level, 2, 0], ['Z 9 with 8 mm is level 5', coronaryBand(9, 8).level, 5, 0], ['Z 5 is level 4', coronaryBand(5, 4).level, 4, 0],
  ['KD complete day 5', kdCall(KD0).status === 'complete' ? 1 : 0, 1, 0], ['KD incomplete by 3 labs', kdCall({ ...KD0, signs: ['eyes', 'rash'], labs: ['anemia', 'albumin', 'alt'] }).status === 'incomplete' ? 1 : 0, 1, 0], ['platelets do not count on day 6', kdCall({ ...KD0, days: 6, signs: ['eyes', 'rash'], labs: ['platelets', 'albumin', 'alt'] }).status === 'labs' ? 1 : 0, 1, 0], ['infant, day 7, no sign, positive echo', kdCall({ ...KD0, days: 7, under6: true, signs: [], echo: 'positive', z: 3 }).status === 'incomplete' ? 1 : 0, 1, 0],
  ['measles contagious on day -4', isContagious(exanthem('measles'), -4) ? 1 : 0, 1, 0], ['fifth not contagious on day 0', isContagious(exanthem('fifth'), 0) ? 1 : 0, 0, 0], ['roseola fever gone on day 0', tempOn(exanthem('roseola'), 0), 37, 0.01],
];
