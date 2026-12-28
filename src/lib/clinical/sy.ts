import type { SelfTest } from './types';

/* Pure functions behind the systemic-disease tools. Numbers and sources: derm-work/verified-sy.md. */

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
const r1 = (v: number) => Math.round(v * 10) / 10;
export type Tone = 'ok' | 'warn' | 'stop' | 'info';

/* ───────────── purpura ───────────── */
export interface PurpuraIn { form: 'flat' | 'palpable' | 'retiform'; fever: boolean; ill: boolean; platelets: number; clotting: boolean; age: number }
export interface PurpuraOut { tone: Tone; title: string; why: string; now: string[]; think: string[]; pointer?: string }
export function purpuraCall(q: PurpuraIn): PurpuraOut {
  if (q.ill) return { tone: 'stop', title: 'Treat as sepsis now', why: 'Purpura in a patient who looks ill is meningococcal or other sepsis until shown otherwise. Nothing on this page may delay the antibiotic.', now: ['Blood culture and ceftriaxone within minutes, fluids, call for help', 'Platelets, PT, aPTT, fibrinogen, D-dimer', 'Mark the edges: purpura that spreads by the hour is purpura fulminans'], think: ['meningococcal sepsis', 'DIC with purpura fulminans', 'Rocky Mountain spotted fever', 'endocarditis'], pointer: 'Emergency page: Fever with petechiae or purpura' };
  if (q.form === 'retiform' && q.clotting) return { tone: 'stop', title: 'Clots are using up the clotting factors', why: 'Branching purpura means blocked skin vessels. Abnormal clotting tests on top point to DIC, protein C loss or warfarin necrosis.', now: ['Same-day admission, hematology on the phone', 'Fibrinogen, D-dimer, smear, protein C and S (before plasma)', 'Warfarin in the last 10 days: stop it, give heparin and vitamin K'], think: ['DIC', 'warfarin necrosis', 'protein C or S deficiency', 'catastrophic antiphospholipid syndrome'] };
  if (q.platelets < 100 && q.form !== 'palpable') return { tone: q.platelets < 30 ? 'stop' : 'warn', title: 'Too few platelets', why: `Platelets ${q.platelets} x10⁹/L: capillaries leak pinpoint blood. Flat spots with a low count are a blood problem, not a vessel-wall problem.`, now: ['Repeat the count and look at the smear today: schistocytes mean thrombotic microangiopathy, blasts mean leukemia', 'No skin biopsy needed', 'Mouth blood blisters, headache or black stool: emergency care'], think: q.age < 18 ? ['immune thrombocytopenia', 'leukemia', 'hemolytic uremic syndrome'] : ['immune thrombocytopenia', 'drugs (heparin among them)', 'thrombotic thrombocytopenic purpura', 'marrow disease'] };
  if (q.form === 'retiform') return { tone: 'stop', title: 'Blocked vessels until proved otherwise', why: 'Purpura with angular, branching edges follows the vessel tree. The lumen is shut by clot, crystal, calcium or a dying wall.', now: ['Deep biopsy of the purple rim, not the black center; a second piece for culture if immunosuppressed', 'Antiphospholipid antibodies, cryoglobulins, ANCA, creatinine, calcium, phosphate, blood culture', 'Ask about warfarin, heparin, cocaine, dialysis, recent angiogram'], think: ['antiphospholipid syndrome', 'calciphylaxis', 'levamisole-cut cocaine', 'cryoglobulinemia type I', 'cholesterol emboli', 'polyarteritis nodosa'] };
  if (q.form === 'palpable') {
    if (q.fever) return { tone: 'warn', title: 'Vasculitis with fever: see and test today', why: 'Raised purpura means an inflamed wall. Fever adds endocarditis, infection and systemic vasculitis to the list.', now: ['Blood cultures before any antibiotic, listen for a murmur', 'CBC, creatinine, urinalysis with microscopy, liver tests, CRP', q.age < 18 ? 'Child: belly, testes, joints, blood pressure, urine' : 'Adult: ANCA, C3 and C4, hepatitis B and C, HIV, cryoglobulins, ANA'], think: ['endocarditis', 'IgA vasculitis', 'ANCA vasculitis', 'drug or infection'] };
    return q.age < 18
      ? { tone: 'warn', title: 'Probably IgA vasculitis', why: 'A well child, normal platelets, raised purpura on legs and buttocks. With belly pain, joint pain or blood in the urine the 2010 criteria are met.', now: ['Urinalysis, protein to creatinine ratio, blood pressure, creatinine', 'Severe belly pain or bloody stool: ultrasound for intussusception', 'No biopsy when the picture is typical'], think: ['IgA vasculitis', 'drug or infection', 'infants 4 to 24 months: acute hemorrhagic edema'] }
      : { tone: 'warn', title: 'Small vessel vasculitis: skin only, or more?', why: 'The skin shows it. The kidney decides the urgency, and it gives no symptoms.', now: ['Urinalysis with microscopy and creatinine today', 'Punch biopsy of a spot under 48 hours old, second piece from a fresh spot for immunofluorescence', 'CBC, liver tests, hepatitis B and C, HIV, C3 and C4, ANCA, ANA, cryoglobulins; serum electrophoresis over 60'], think: ['unknown cause (about half)', 'infection (about 20%)', 'connective tissue disease (15 to 20%)', 'drug (10 to 15%)', 'cancer (about 5%)'] };
  }
  if (q.fever) return { tone: 'warn', title: 'Fever with flat spots: same-day blood tests', why: 'Most children with fever and a few petechiae have a virus, but the serious ones look the same early.', now: ['CBC, CRP, clotting, blood culture; look again within hours', 'Any spot over 2 mm, spread, or a sick look: antibiotic now'], think: ['viral infection', 'early meningococcal disease', 'tick-borne disease'], pointer: 'Emergency page: Fever with petechiae or purpura' };
  return { tone: 'ok', title: 'Leaky or fragile vessels, not vasculitis', why: 'Flat, normal platelets, well patient: pressure, thin skin or capillary disease.', now: ['Press: spots that stay are purpura. Feel: nothing raised', 'Look for the clue: only above the nipples (cough, vomiting), only forearms (sun and steroid skin), rust-colored pepper spots on the shins (pigmented purpura), corkscrew hairs (scurvy)', 'Odd shape or place in a child: think of injury, planned or not'], think: ['pigmented purpuric dermatosis', 'straining or tight cuff', 'steroid or sun-damaged skin', 'scurvy'] };
}

/* ───────────── IgA vasculitis ───────────── */
export const igavMeets = (q: { purpura: boolean; belly: boolean; joints: boolean; kidney: boolean; biopsy: boolean }) => q.purpura && (q.belly || q.joints || q.kidney || q.biopsy);
/** Share of all kidney involvement that has shown itself by day d: line through 0, 91% at 6 weeks, 97% at 6 months. */
export const kidneySeen = (d: number) => { const x = clamp(d, 0, 180); return x <= 42 ? 91 * (1 - Math.exp(-x / 12)) / (1 - Math.exp(-42 / 12)) : 91 + (6 * (x - 42)) / 138; };
export const visitDays = [0, 30, 60, 90, 120, 150, 180];
/** Prednisone, mg per day at 1 and 2 mg/kg, ceiling 60. */
export const igavPred = (kg: number): [number, number] => { const w = clamp(kg, 5, 120); return [Math.min(60, Math.round(w)), Math.min(60, Math.round(2 * w))]; };
export interface KidneyIn { adult: boolean; upcr: number; weeks: number; egfr: number }
export function igavBiopsy(q: KidneyIn): { tone: Tone; title: string; why: string } {
  if (q.adult) return q.egfr < 60 ? { tone: 'stop', title: 'Nephrology now: biopsy', why: 'Impaired kidney function in an adult with IgA vasculitis is an indication for biopsy (KDIGO 2025).' }
    : q.upcr >= 0.5 && q.weeks > 4 ? { tone: 'stop', title: 'Kidney biopsy', why: 'Protein of 0.5 g a day or more for over 4 weeks (KDIGO 2025). A ratio of 0.5 mg/mg is close to 0.5 g a day.' }
      : q.upcr >= 0.5 ? { tone: 'warn', title: 'Repeat weekly, biopsy if it lasts over 4 weeks', why: 'Protein is over the limit but the time is not. Start a renin-angiotensin blocker and keep pressure at or under 120/70.' }
        : { tone: 'ok', title: 'No biopsy now', why: 'Under 0.5 g a day with normal function. Keep testing.' };
  if (q.egfr < 90 || q.upcr > 2) return { tone: 'stop', title: 'Pediatric nephrology now: biopsy recommended', why: q.egfr < 90 ? 'eGFR under 90 in a child is an indication by itself.' : 'Protein to creatinine ratio over 2 mg/mg is nephrotic range.' };
  if (q.upcr >= 1 && q.weeks >= 2) return { tone: 'stop', title: 'Biopsy suggested', why: 'A ratio of 1 to 2 mg/mg that lasts 2 to 4 weeks.' };
  if (q.upcr >= 0.2 && q.weeks > 4) return { tone: 'warn', title: 'Biopsy suggested', why: 'Lower protein that has lasted over 4 weeks.' };
  if (q.upcr >= 0.2) return { tone: 'warn', title: 'Repeat in 1 to 2 weeks', why: 'Protein is above normal (0.2 mg/mg) but has not lasted long enough for a biopsy.' };
  return { tone: 'ok', title: 'No kidney disease today', why: 'Ratio under 0.2 mg/mg and normal function. Test again at the next visit, even if the skin is clear.' };
}

/* ───────────── pyoderma gangrenosum ───────────── */
export interface Item { id: string; label: string; pts: number; hint: string }
export const PARACELSUS: Item[] = [
  { id: 'prog', label: 'Grew fast', pts: 3, hint: 'ulcer worsening over days to weeks (under 6 weeks)' },
  { id: 'excl', label: 'Mimics ruled out', pts: 3, hint: 'infection, vein, artery, vasculitis, cancer, self-injury' },
  { id: 'rim', label: 'Red-violet rim', pts: 3, hint: 'dusky violet to slate on dark skin' },
  { id: 'resp', label: 'Shrinks with immunosuppression', pts: 2, hint: 'steroid or ciclosporin works' },
  { id: 'irreg', label: 'Bizarre, irregular shape', pts: 2, hint: '' },
  { id: 'pain', label: 'Pain over 4 of 10', pts: 2, hint: '' },
  { id: 'trauma', label: 'Started at a scratch, needle or cut', pts: 2, hint: 'pathergy' },
  { id: 'histo', label: 'Sterile neutrophils on biopsy', pts: 1, hint: 'suppurative inflammation' },
  { id: 'under', label: 'Undermined edge', pts: 1, hint: 'a probe slides under it' },
  { id: 'sys', label: 'Linked disease', pts: 1, hint: 'bowel, joints, blood' },
];
export const paracelsus = (on: string[]) => PARACELSUS.reduce((s, i) => s + (on.includes(i.id) ? i.pts : 0), 0);
export const DELPHI: { id: string; label: string }[] = [
  { id: 'excl', label: 'Infection excluded' }, { id: 'trauma', label: 'Pathergy' }, { id: 'sys', label: 'Inflammatory bowel disease or arthritis' }, { id: 'pustule', label: 'Began as papule, pustule or blister that broke down within 4 days' },
  { id: 'rimset', label: 'Inflamed rim, undermined edge and tenderness' }, { id: 'multi', label: 'Several ulcers, at least one on the front of a lower leg' }, { id: 'scar', label: 'Cribriform or wrinkled-paper scars' }, { id: 'resp', label: 'Smaller within 1 month of immunosuppression' },
];
/** Major criterion (neutrophils on edge biopsy) and at least 4 of 8 minor. */
export function delphi(on: string[]) {
  const has = (id: string) => (id === 'rimset' ? on.includes('rim') && on.includes('under') && on.includes('pain') : on.includes(id));
  const minor = DELPHI.filter((d) => has(d.id)); const major = on.includes('histo');
  return { major, minor: minor.length, met: major && minor.length >= 4, list: DELPHI.map((d) => ({ ...d, on: has(d.id) })) };
}
/** Trial starting doses (STOP GAP): prednisolone 0.75 mg/kg max 75, ciclosporin 4 mg/kg max 400. */
export const pgDose = (kg: number) => { const w = clamp(kg, 10, 200); return { pred: Math.min(75, Math.round(0.75 * w)), cyc: Math.min(400, Math.round(4 * w)) }; };
/** Teaching model, not data: ulcer width in mm. Cutting an inflamed ulcer enlarges it, calming it shrinks it. */
export const ulcerWidth = (weeks: number, plan: 'calm' | 'cut' | 'none') => { const w = clamp(weeks, 0, 12); return r1(plan === 'calm' ? 30 * Math.exp(-0.11 * w) : plan === 'cut' ? 30 + 34 * (1 - Math.exp(-0.45 * w)) : 30 + 16 * (1 - Math.exp(-0.3 * w))); };

/* ───────────── Behçet ───────────── */
export const ICBD: Item[] = [
  { id: 'oral', label: 'Mouth ulcers', pts: 2, hint: 'aphthae that keep coming back' }, { id: 'genital', label: 'Genital ulcers', pts: 2, hint: 'they scar' }, { id: 'eye', label: 'Eye disease', pts: 2, hint: 'uveitis, retinal vasculitis' },
  { id: 'skin', label: 'Skin', pts: 1, hint: 'acne-like pustules, erythema nodosum' }, { id: 'neuro', label: 'Nervous system', pts: 1, hint: '' }, { id: 'vasc', label: 'Vessels', pts: 1, hint: 'vein clots, aneurysm' }, { id: 'path', label: 'Pathergy test', pts: 1, hint: 'optional extra point' },
];
export const icbd = (on: string[]) => ICBD.reduce((s, i) => s + (on.includes(i.id) ? i.pts : 0), 0);
/** Papule width in mm at hour h after the needle: a drawing aid that peaks at the 48 h reading. */
export const pathergyMm = (h: number, reacts: boolean) => { const t = clamp(h, 0, 72); if (!reacts) return r1(Math.max(0, 1 - t / 24)); return r1(t < 48 ? 0.6 + 4.4 * Math.pow(t / 48, 1.3) : 5 - (t - 48) * 0.05); };
export const pathergyRead = (h: number, reacts: boolean): 'early' | 'pos' | 'neg' => (h < 24 ? 'early' : reacts ? 'pos' : 'neg');

/* ───────────── itch ───────────── */
export interface ItchIn { rash: 'none' | 'scratch' | 'primary'; weeks: number; age: number; where: 'all' | 'patch'; water: boolean; jaundice: boolean; dialysis: boolean; bsym: boolean; hivRisk: boolean; opioid: boolean; pregnant: boolean }
export interface TestRow { test: string; finds: string; first: boolean }
export function itchTests(q: ItchIn): { title: string; tone: Tone; why: string; tests: TestRow[] } {
  if (q.rash === 'primary') return { title: 'Treat the rash, not the blood tests', tone: 'info', why: 'Primary lesions (wheal, scaly plaque, burrow, blister) make this a skin disease. Dermatoscope for scabies first, then name the rash.', tests: [{ test: 'Scabies search: webs, wrists, waist, feet', finds: 'mites, the great imitator', first: true }] };
  if (q.where === 'patch') return { title: 'One patch, normal skin: think nerve', tone: 'info', why: 'Itch that keeps to one nerve area (mid-back, outer forearm, scalp) comes from the nerve root. Ice helping the forearm favors it.', tests: [{ test: 'Neurologic examination of that segment', finds: 'root or nerve damage', first: true }, { test: 'Spine imaging', finds: 'only with weakness, pain or new deficit', first: false }] };
  const t: TestRow[] = [];
  if (q.pregnant) t.push({ test: 'Bile acids and liver tests today', finds: 'cholestasis of pregnancy: see ObGyn Master', first: true });
  if (q.jaundice) t.push({ test: 'Alkaline phosphatase, GGT, bilirubin, bile acids, then liver ultrasound', finds: 'cholestasis', first: true });
  t.push({ test: 'CBC with differential', finds: 'eosinophils, lymphoma, polycythemia', first: true }, { test: 'Ferritin and iron studies', finds: 'iron deficiency', first: true }, { test: 'Creatinine and urea', finds: 'chronic kidney disease', first: true }, { test: 'Liver tests', finds: 'cholestasis before jaundice', first: true }, { test: 'TSH', finds: 'over- or underactive thyroid', first: true }, { test: 'Glucose or A1C', finds: 'diabetes', first: true });
  if (q.bsym || q.age >= 60) t.push({ test: 'Chest film, ESR, LDH and lymph node exam', finds: 'lymphoma', first: q.bsym });
  if (q.water) t.push({ test: 'JAK2 test if the hemoglobin is high', finds: 'polycythemia vera', first: true });
  if (q.hivRisk) t.push({ test: 'HIV test', finds: 'itch and folliculitis of HIV', first: true });
  if (q.age >= 65) t.push({ test: 'Look for dry skin and early pemphigoid: biopsy for immunofluorescence', finds: 'pemphigoid before blisters', first: false });
  if (q.opioid) t.push({ test: 'Drug review: pause the suspect 4 to 6 weeks if it can be spared', finds: 'opioid or other drug itch', first: true });
  if (q.dialysis) t.push({ test: 'Dialysis dose, calcium, phosphate, PTH', finds: 'uremic itch', first: true });
  const early = q.weeks < 6 && !q.jaundice && !q.bsym && !q.pregnant;
  return early ? { title: 'Under 6 weeks and well: moisturize, review drugs, wait', tone: 'ok', why: 'Chronic itch starts at 6 weeks. Before that, tests rarely help unless a flag is up.', tests: t.filter((x) => /Drug|Dialysis|HIV/.test(x.test)) }
    : { title: q.jaundice || q.bsym || q.pregnant ? 'Itch with a red flag: tests this week' : 'Chronic itch without a rash: one round of tests', tone: q.jaundice || q.bsym || q.pregnant ? 'stop' : 'warn', why: 'Scratch marks, bruised nodules and lichenified skin are made by the hand. Sparing of the mid-back, out of reach, shows it.', tests: [...t.filter((x) => x.first), ...t.filter((x) => !x.first)] };
}

/* ───────────── deficiency doses ───────────── */
export type Lack = 'zinc' | 'niacin' | 'vitc' | 'protein';
/** Elemental zinc mg/day at 3 mg/kg. */
export const zincMg = (kg: number) => Math.round(3 * clamp(kg, 1, 120) * 10) / 10;
/** Zinc sulfate heptahydrate: 65.4 / 287.5 = 22.7% zinc. */
export const zincSulfateMg = (elemental: number) => Math.round(clamp(elemental, 0, 1000) / (65.4 / 287.5));
export const healShare = (l: Lack, d: number) => { const tau = { zinc: 17, niacin: 9, vitc: 5, protein: 14 }[l]; return clamp(1 - Math.exp(-clamp(d, 0, 60) / tau), 0, 1); };

/* ───────────── HIV and GVHD ───────────── */
export const HIV_SIGNS: { sign: string; below: number; note: string }[] = [
  { sign: 'Eosinophilic folliculitis', below: 250, note: 'very itchy bumps on face, neck and upper trunk' },
  { sign: 'Widespread molluscum', below: 200, note: 'large, many, on the face; rule out cryptococcus' },
  { sign: 'Zoster over several segments', below: 200, note: 'zoster itself occurs at any count' },
  { sign: 'Bacillary angiomatosis', below: 100, note: 'red to purple, bleeding lumps from Bartonella' },
  { sign: 'Herpes ulcers that do not heal', below: 100, note: 'over 4 weeks: AIDS-defining' },
];
export const hivSigns = (cd4: number) => HIV_SIGNS.filter((s) => clamp(cd4, 0, 1500) < s.below);
/** MAGIC skin stage 0 to 4. */
export const gvhdSkin = (bsa: number, peel: number) => { const b = clamp(bsa, 0, 100); return b <= 0 ? 0 : b > 50 && peel > 5 ? 4 : b > 50 ? 3 : b >= 25 ? 2 : 1; };
export const gvhdGrade = (skin: number, liver: number, gut: number) => (skin >= 4 || liver >= 4 || gut >= 4 ? 4 : liver >= 2 || gut >= 2 ? 3 : skin === 3 || liver === 1 || gut === 1 ? 2 : skin >= 1 ? 1 : 0);

/* ───────────── wounds ───────────── */
/** Higher ankle pressure over higher arm pressure. */
export const abi = (dp: number, pt: number, armR: number, armL: number) => { const a = Math.max(clamp(armR, 0, 300), clamp(armL, 0, 300)); return a < 1 ? 0 : Math.round((Math.max(clamp(dp, 0, 300), clamp(pt, 0, 300)) / a) * 100) / 100; };
export const tbi = (toe: number, armR: number, armL: number) => { const a = Math.max(clamp(armR, 0, 300), clamp(armL, 0, 300)); return a < 1 ? 0 : Math.round((clamp(toe, 0, 300) / a) * 100) / 100; };
export interface PressIn { abi: number; ankle: number; toe: number; tbi: number; hf: boolean; infected: boolean }
export interface PressOut { tone: Tone; mm: [number, number]; title: string; why: string; next: string[]; band: 'none' | 'reduced' | 'full' | 'toe' }
export function compression(q: PressIn): PressOut {
  if (q.hf) return { tone: 'stop', mm: [0, 0], band: 'none', title: 'Not today: treat the heart first', why: 'Decompensated heart failure: squeezing the legs pushes fluid back to a heart that cannot pump it.', next: ['Diurese and reassess', 'Elevate only as far as breathing allows'] };
  if (q.toe < 30 || q.abi <= 0.5 || q.ankle < 60) return { tone: 'stop', mm: [0, 0], band: 'none', title: 'No compression: vascular surgeon now', why: q.toe < 30 ? `Toe pressure ${q.toe} mm Hg is under 30: too little to heal, whatever the ankle says.` : q.abi <= 0.5 ? `ABI ${q.abi.toFixed(2)} is 0.50 or lower.` : `Ankle pressure ${q.ankle} mm Hg is under 60.`, next: ['Urgent vascular imaging and revascularization', 'Keep the wound dry and covered; no sharp debridement', 'Urgent at the diabetic foot too: ankle under 50, ABI under 0.4 or toe under 30'] };
  if (q.abi > 1.3) return q.tbi > 0.7 ? { tone: 'info', mm: [30, 40], band: 'toe', title: 'Ankle reading is false, toe is fine', why: `ABI ${q.abi.toFixed(2)}: stiff, calcified arteries resist the cuff. Toe index ${q.tbi.toFixed(2)} is over 0.70, so flow reaches the toes.`, next: ['Full compression is reasonable; check the skin at 24 to 48 hours', 'Typical in long diabetes and dialysis'] } : { tone: 'warn', mm: [15, 20], band: 'toe', title: 'Stiff arteries hide poor flow', why: `ABI ${q.abi.toFixed(2)} looks high but the toe index is ${q.tbi.toFixed(2)} (0.70 or less is arterial disease).`, next: ['Vascular opinion before any strong bandage', 'Low pressure only on that advice'] };
  if (q.abi < 0.8) return { tone: 'warn', mm: [20, 29], band: 'reduced', title: 'Reduced compression, with vascular advice', why: `ABI ${q.abi.toFixed(2)} lies between 0.5 and 0.8: a mixed ulcer.`, next: ['Under 30 mm Hg, ankle pressure 60 or more and toe 30 or more', 'Short-stretch bandage or adjustable wrap: little squeeze at rest', 'Stop for new pain, pale or blue toes'] };
  return { tone: 'ok', mm: [30, 40], band: 'full', title: 'Full compression is safe', why: `ABI ${q.abi.toFixed(2)} is between 0.80 and 1.30.`, next: ['30 to 40 mm Hg at the ankle, less at the knee', 'Two or more layers, or a stocking kit', q.infected ? 'Treat the infection; compression can go on if pain allows' : 'Refer for early vein ablation: do not wait for healing'] };
}
/** Smooth healing curves through the two published points of each EVRA arm (median and 24 weeks). */
export const evraHealed = (week: number, early: boolean) => { const d = clamp(week, 0, 24) * 7; const med = early ? 56 : 82, end = early ? 0.856 : 0.763; const k = Math.log(-Math.log(1 - end) / Math.LN2) / Math.log(168 / med); return 100 * (1 - Math.exp(-Math.LN2 * Math.pow(d / med, k))); };
/** Published corners only: small and new, or large and old. */
export const venousOdds = (cm2: number, months: number): number | null => (cm2 < 10 && months < 12 ? 81 : cm2 > 10 && months > 12 ? 22 : null);
/** IWGDF foot risk 0 to 3 and the months between checks. */
export const footRisk = (lops: boolean, pad: boolean, deform: boolean, past: boolean) => (past && (lops || pad) ? 3 : (lops && pad) || (lops && deform) || (pad && deform) ? 2 : lops || pad ? 1 : 0);
export const FOOT_CHECK = ['once a year', 'every 6 to 12 months', 'every 3 to 6 months', 'every 1 to 3 months'];

export type UlcerId = 'venous' | 'arterial' | 'neuro' | 'pressure' | 'pg' | 'vasc' | 'cancer';
export interface UlcerIn { site: 'gaiter' | 'toes' | 'sole' | 'bone' | 'shin'; edge: 'slope' | 'punched' | 'callus' | 'under' | 'rolled'; pain: 'ache' | 'night' | 'none' | 'severe'; pulse: boolean; floor: 'gran' | 'pale' | 'slough' | 'necrotic' }
const W: Record<UlcerId, { site: string[]; edge: string[]; pain: string[]; floor: string[]; pulse?: boolean }> = {
  venous: { site: ['gaiter'], edge: ['slope'], pain: ['ache'], floor: ['gran', 'slough'], pulse: true },
  arterial: { site: ['toes', 'shin'], edge: ['punched'], pain: ['night'], floor: ['pale', 'necrotic'], pulse: false },
  neuro: { site: ['sole'], edge: ['callus'], pain: ['none'], floor: ['gran', 'slough'], pulse: true },
  pressure: { site: ['bone'], edge: ['punched', 'slope'], pain: ['ache', 'none'], floor: ['necrotic', 'slough'], pulse: true },
  pg: { site: ['shin'], edge: ['under'], pain: ['severe'], floor: ['slough', 'necrotic'], pulse: true },
  vasc: { site: ['shin', 'gaiter'], edge: ['punched'], pain: ['severe'], floor: ['necrotic'], pulse: true },
  cancer: { site: ['gaiter', 'shin', 'sole'], edge: ['rolled'], pain: ['none'], floor: ['gran'], pulse: true },
};
/** Weighted match, 0 to 100: site 25, edge 35, pain 15, floor 10, pulses 15. */
export function rankUlcers(q: UlcerIn) {
  return (Object.keys(W) as UlcerId[]).map((id) => {
    const w = W[id]; const hit = [w.site.includes(q.site) && 'site', w.edge.includes(q.edge) && 'edge', w.pain.includes(q.pain) && 'pain', w.floor.includes(q.floor) && 'floor', w.pulse === q.pulse && 'pulses'].filter(Boolean) as string[];
    const pts: Record<string, number> = { site: 25, edge: 35, pain: 15, floor: 10, pulses: 15 };
    return { id, hit, score: hit.reduce((s, h) => s + pts[h], 0) };
  }).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export type Exudate = 'dry' | 'some' | 'wet';
export interface DressIn { wet: Exudate; deep: boolean; infection: 0 | 1 | 2 | 3; eschar: boolean; ischemic: boolean }
export function pickDressing(q: DressIn): { tone: Tone; primary: string; cover: string; change: string; why: string; notes: string[] } {
  const inf = q.infection; const notes: string[] = [];
  if (inf === 0) notes.push('No swab: every open wound grows bacteria.');
  if (inf === 1) notes.push('Local infection, less than 2 cm around: clean, debride, topical antiseptic for about 2 weeks, then judge again.');
  if (inf === 2) notes.push('Spread over 2 cm from the edge: clean first, then a Levine swab or tissue, and an oral antibiotic.');
  if (inf === 3) notes.push('Systemic signs: blood cultures, intravenous antibiotic, look for abscess and bone.');
  if (q.ischemic && q.eschar) return { tone: 'stop', primary: 'Leave the dry scab alone', cover: 'dry gauze pad, no tape on the skin', change: 'look daily', why: 'A dry black cap on a foot without flow is a lid. Wetting or cutting it lets infection into tissue that cannot heal.', notes: [...notes, 'Vascular surgeon first.', 'Soft, wet, smelly or lifting scab: urgent debridement by a surgeon.'] };
  if (q.eschar && !q.deep) return { tone: 'warn', primary: 'Hydrogel to soften, then debride', cover: 'film or thin foam', change: 'every 1 to 3 days', why: 'Dead tissue hides the depth and feeds bacteria. Flow is good, so it may come off. Exception: stable dry heel scab stays.', notes };
  if (q.eschar) return { tone: 'warn', primary: 'Debride, then fill lightly', cover: 'foam', change: 'daily until clean', why: 'Under a cap this deep the wound is stage 3 or 4 once opened.', notes };
  if (q.wet === 'dry') return { tone: 'ok', primary: q.deep ? 'Hydrogel with a loose moist filler' : 'Film, hydrocolloid or hydrogel', cover: q.deep ? 'foam or film' : 'none needed', change: 'every 3 to 7 days', why: 'A dry bed needs water given or kept in.', notes: inf >= 1 ? [...notes, 'No sealed hydrocolloid on an infected wound.'] : notes };
  if (q.wet === 'some') return { tone: 'ok', primary: q.deep ? 'Foam filler or gelling fiber' : 'Foam', cover: q.deep ? 'foam with border' : 'its own border', change: 'every 2 to 4 days, earlier if it leaks', why: 'Foam takes up fluid and still keeps the bed moist.', notes };
  return { tone: 'ok', primary: q.deep ? 'Alginate or gelling fiber rope' : 'Alginate, gelling fiber or thick foam', cover: 'absorbent foam or pad', change: 'daily, then less as it dries', why: 'Heavy fluid drowns the edge skin. Alginate and gelling fibers turn it into gel.', notes: [...notes, 'On a leg, the real drain is compression, once the pulses are checked.', 'Zinc paste or a barrier film around the wound.'] };
}

export const TESTS: SelfTest[] = [
  ['ABI: ankle 84 and 78, arms 120 and 130', abi(84, 78, 120, 130), 0.65, 0.001],
  ['ABI: no arm pressure is guarded', abi(100, 90, 0, 0), 0, 0],
  ['Compression band at 0.65: top of the reduced range', compression({ abi: 0.65, ankle: 84, toe: 50, tbi: 0.38, hf: false, infected: false }).mm[1], 29, 0],
  ['Compression at 1.00: top of full range', compression({ abi: 1, ankle: 130, toe: 100, tbi: 0.8, hf: false, infected: false }).mm[1], 40, 0],
  ['Compression at 0.50: none', compression({ abi: 0.5, ankle: 65, toe: 40, tbi: 0.3, hf: false, infected: false }).mm[1], 0, 0],
  ['Compression with toe 25: none', compression({ abi: 1.1, ankle: 140, toe: 25, tbi: 0.2, hf: false, infected: false }).mm[1], 0, 0],
  ['Zinc 3 mg/kg at 7.5 kg', zincMg(7.5), 22.5, 0.001],
  ['Zinc sulfate for 50 mg zinc', zincSulfateMg(50), 220, 1],
  ['PARACELSUS all ten items', paracelsus(PARACELSUS.map((i) => i.id)), 20, 0],
  ['PARACELSUS: fast, excluded, rim, pain', paracelsus(['prog', 'excl', 'rim', 'pain']), 11, 0],
  ['Delphi minor count', delphi(['histo', 'excl', 'trauma', 'sys', 'rim', 'under', 'pain']).minor, 4, 0],
  ['HIV signs at CD4 150', hivSigns(150).length, 3, 0],
  ['HIV signs at CD4 90', hivSigns(90).length, 5, 0],
  ['HIV signs at CD4 300', hivSigns(300).length, 0, 0],
  ['GVHD 60% without peeling: stage 3', gvhdSkin(60, 0), 3, 0],
  ['GVHD skin 3 alone: grade 2', gvhdGrade(3, 0, 0), 2, 0],
  ['EVRA early arm at 8 weeks', evraHealed(8, true), 50, 0.01],
  ['EVRA deferred arm at 24 weeks', evraHealed(24, false), 76.3, 0.01],
  ['ICBD mouth, genital, skin', icbd(['oral', 'genital', 'skin']), 5, 0],
  ['Prednisolone 0.75 mg/kg at 120 kg is capped', pgDose(120).pred, 75, 0],
  ['Kidney seen by week 6', kidneySeen(42), 91, 0.01],
];
