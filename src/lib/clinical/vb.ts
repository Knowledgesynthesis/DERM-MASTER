import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
const WK = 52.18 / 12; // weeks in a month

/* ───────── hemangioma growth ───────── */
export type IhType = 'superficial' | 'deep' | 'mixed' | 'segmental';
const K = Math.log(5) / 6.5;
/** Share of final size reached at a given age, untreated. Anchored to: fastest at 6.5 weeks (5.5 to 7.5), 80% at 13 weeks (3 months). Deep lesions run later (schematic shift). */
export function growthFraction(weeks: number, type: IhType = 'superficial') {
  const lag = type === 'deep' ? 4 : type === 'mixed' ? 1 : 0; const slow = type === 'segmental' ? 0.85 : 1;
  const w = Math.max(0, weeks - lag); const L = (x: number) => 1 / (1 + Math.exp(-K * slow * (x - 6.5 / slow)));
  return clamp((L(w) - L(0)) / (1 - L(0)), 0, 1);
}
/** Share of the shrinking that is done, untreated: starts at 12 months, complete at a mean of 42 months (3.5 years). */
export const involution = (months: number) => clamp((months - 12) / 30, 0, 1);

export interface IhState { size: number; bulk: number; gray: number; fatty: number; phase: string; note: string; treated: boolean; done: boolean }
/** Size and bulk are shares of the untreated peak. start is the week propranolol begins, or null. */
export function ihState(weeks: number, type: IhType, start: number | null, months = 12): IhState {
  const m = weeks / WK; const inv = involution(m);
  if (start !== null && weeks >= start) {
    const at = growthFraction(start, type); const t = weeks - start; const left = Math.exp(-t / 9);
    const on = t <= months * WK; const bulk = at * Math.max(0, left * 1.0) * (1 - inv); const gray = clamp(1 - left, 0, 1);
    return { size: at * (0.72 + 0.28 * left), bulk, gray, fatty: at * 0.55, treated: true, done: bulk < 0.04, phase: on ? 'on propranolol' : 'after propranolol',
      note: on ? (t < 2 ? 'Softer and duller within days; growth stops.' : 'Fading and flattening. Re-weigh and adjust the dose at every visit.') : 'Watch for regrowth: one in four rebounds, more often with a deep part.' };
  }
  const g = growthFraction(weeks, type);
  if (inv > 0) return { size: 1 - 0.18 * inv, bulk: 1 - inv, gray: inv, fatty: 1, treated: false, done: inv >= 1, phase: inv >= 1 ? 'involuted' : 'involution', note: inv >= 1 ? 'Shrinking is over. What you see now stays: vessels, loose or thin skin, fatty tissue.' : 'Gray islands spread from the middle and the lump softens.' };
  if (weeks < 2) return { size: Math.max(0.25, g), bulk: g * 0.5, gray: 0, fatty: 0, treated: false, done: false, phase: 'precursor', note: 'A pale patch, fine vessels or a bruise-like spot. 65% have one at birth.' };
  if (weeks < 22 + (type === 'deep' ? 6 : 0)) return { size: Math.max(0.25, Math.sqrt(g)), bulk: g, gray: 0, fatty: 0, treated: false, done: false, phase: 'growth', note: weeks < 5 ? 'The change starts now. This is the week to be seen.' : weeks <= 8 ? 'Fastest growth: 5.5 to 7.5 weeks.' : 'Most growth is over by 5 months. Ulcers come around month 4.' };
  return { size: 1, bulk: 1, gray: 0, fatty: 0, treated: false, done: false, phase: 'plateau', note: 'Full size, quiet, until about the first birthday.' };
}

/* ───────── hemangioma risk ───────── */
export type IhPattern = 'localized' | 'segmental';
export interface IhIn { site: string; cm: number; mm: number; pattern: IhPattern; count: number; ulcer: boolean; stridor: boolean; weeks: number; breast: boolean }
export interface IhReason { kind: 'airway' | 'eye' | 'feeding' | 'ulcer' | 'syndrome' | 'liver' | 'scar'; text: string }
export interface IhOut { tier: 'now' | 'high' | 'watch'; title: string; reasons: IhReason[]; who: string; when: string; tests: string[] }
const FACE_SITES = ['forehead', 'temple', 'glabella', 'upperlid', 'lowerlid', 'innereye', 'nosebridge', 'nosetip', 'cheek', 'fold', 'upperlip', 'vermilion', 'vermilionborder', 'chin', 'jaw', 'ear', 'preauricular', 'submental', 'cheeks', 'midface'];
const SCALP = ['hairline', 'scalp', 'scalpB'];
export const isFace = (s: string) => FACE_SITES.includes(s);
const EYE = ['upperlid', 'lowerlid', 'innereye'], LIP = ['upperlip', 'vermilion', 'vermilionborder'], BEARD = ['chin', 'jaw', 'preauricular', 'submental', 'neck', 'vermilionborder'], FOLD = ['axilla', 'neck', 'nape', 'groin'], LOW = ['lowerBack', 'buttocks', 'groin'];
export const NEEDS_LIVER_SCAN = 5;
export const liverScan = (count: number) => count >= NEEDS_LIVER_SCAN;
export function ihRisk(i: IhIn): IhOut {
  const cm = clamp(i.cm, 0.2, 20), mm = clamp(i.mm, 0, 30); const r: IhReason[] = []; const tests: string[] = []; const who: string[] = [];
  const face = isFace(i.site), scalp = SCALP.includes(i.site), big = cm > 5, seg = i.pattern === 'segmental';
  if (EYE.includes(i.site)) { r.push({ kind: 'eye', text: 'Beside the eye: pressure bends the cornea or blocks the pupil, and the eye loses vision for good (amblyopia).' }); who.push('pediatric ophthalmology'); }
  if (LIP.includes(i.site)) r.push({ kind: 'feeding', text: 'On the lip: ulcers, pain with feeding, and a bulky lip that stays.' });
  if (i.site === 'ear' || i.site === 'nosetip') r.push({ kind: 'scar', text: 'Over cartilage of the nose tip or ear: it stretches the shape.' });
  if (BEARD.includes(i.site)) { r.push({ kind: 'airway', text: 'Beard area: over 60% with the full beard pattern have a second one below the vocal cords.' }); who.push('ENT'); tests.push('Ask for noisy breathing at every visit; laryngoscopy by ENT with a wide beard pattern or any stridor'); }
  if (FOLD.includes(i.site)) r.push({ kind: 'ulcer', text: 'In a fold or under the diaper: rubbing and moisture make ulcers.' });
  if (i.breast && i.site === 'chest') r.push({ kind: 'scar', text: 'Over the nipple area of a girl: the gland under it can fail to develop.' });
  if ((face || scalp) && (big || seg)) { r.push({ kind: 'syndrome', text: 'Large or segmental on the head: screen for PHACE.' }); tests.push('PHACE: MRI and MRA of head, neck and aortic arch, echocardiogram, eye exam'); who.push('neurology or cardiology if a scan is abnormal'); }
  else if ((face || scalp) && cm > 2) r.push({ kind: 'scar', text: 'Over 2 cm on the face or scalp: lasting mark, bald patch.' });
  if (LOW.includes(i.site) && (big || seg)) { r.push({ kind: 'syndrome', text: 'Large or segmental on the lower back, buttock or perineum: screen for LUMBAR.' }); tests.push('LUMBAR: spine MRI (ultrasound first under about 3 months), kidney and bladder ultrasound, look at anus and genitals'); }
  if (!face && !scalp && (cm > 2 || mm > 2) && !LOW.includes(i.site)) r.push({ kind: 'scar', text: `${cm > 2 ? 'Over 2 cm' : 'Over 2 mm thick'} on neck, trunk or limb: loose skin or fatty tissue can stay.` });
  if (big && !r.some((x) => x.kind === 'syndrome')) r.push({ kind: 'scar', text: 'Over 5 cm at any site.' });
  if (liverScan(i.count)) { r.push({ kind: 'liver', text: `${i.count} on the skin: 16% with 5 or more have liver hemangiomas, 0% with fewer in the same US study.` }); tests.push('Liver ultrasound; TSH and free T4 plus heart check if the liver holds many'); }
  if (i.ulcer) r.push({ kind: 'ulcer', text: 'Already ulcerated: pain, bleeding (41%), infection (16%), scar.' });
  if (i.stridor) return { tier: 'now', title: 'Emergency: airway', reasons: [{ kind: 'airway', text: 'Noisy breathing with a hemangioma is a subglottic hemangioma until ENT has looked.' }, ...r], who: 'Emergency department with pediatric ENT', when: 'today', tests: ['Laryngoscopy today; propranolol as soon as the airway is safe', ...tests.filter((t) => !t.startsWith('Ask'))] };
  if (r.length) { const urgent = i.ulcer || r.some((x) => x.kind === 'eye' || x.kind === 'airway' || x.kind === 'feeding');
    return { tier: 'high', title: 'High risk: hemangioma specialist', reasons: r, who: ['hemangioma specialist (pediatric dermatology or vascular clinic)', ...who].join(', '), when: i.weeks < 22 ? (urgent ? 'within days; send photographs today' : i.weeks <= 4 ? 'before 4 weeks of age is over' : 'this week: it is growing now') : 'soon; the growth phase is over, so ask what can still be saved', tests }; }
  return { tier: 'watch', title: 'Low risk: watch with photographs', reasons: [], who: 'Primary care', when: i.weeks < 22 ? 'see again in 2 to 4 weeks until month 5, photograph with a ruler' : 'at routine visits', tests: ['No imaging, no blood tests'] };
}

/* ───────── propranolol ───────── */
export const CONC = { label: 4.28, g4: 4, g8: 8 } as const;
export type ConcId = keyof typeof CONC;
/** mL for one dose, rounded to 0.1 mL */
export const mlPerDose = (kg: number, mgPerKg: number, conc: number) => Math.round(((clamp(kg, 0, 20) * mgPerKg) / Math.max(0.1, conc)) * 10) / 10;
export type Regimen = 'label' | 'two';
export interface PropIn { gestation: number; ageWeeks: number; kg: number; asthma: boolean; block: boolean; hr: number; sbp: number; phace: boolean; ulcer: boolean; poorFeeding: boolean; airway: boolean; conc: ConcId; regimen: Regimen; months: number }
export interface PropStep { when: string; day: number; perDose: number; perDay: number; n: number; ml: number }
export interface PropOut { corrected: number; stops: string[]; cautions: string[]; setting: string; steps: PropStep[]; stopAgeMonths: number; rebound: string }
export const correctedAge = (gest: number, age: number) => age - Math.max(0, 40 - gest) * (gest < 37 ? 1 : 0);
export function propPlan(p: PropIn): PropOut {
  const corrected = correctedAge(clamp(p.gestation, 23, 42), clamp(p.ageWeeks, 0, 60)); const kg = clamp(p.kg, 1, 14); const stops: string[] = [], cautions: string[] = [];
  if (p.asthma) stops.push('Asthma or past bronchospasm: contraindicated. Ask a specialist about atenolol (heart-selective) or another plan.');
  if (p.block) stops.push('Heart block above first degree or decompensated heart failure: contraindicated.');
  if (p.hr < 80) stops.push('Heart rate under 80 per minute: do not start.');
  if (p.sbp < 50) stops.push('Systolic pressure under 50 mmHg: do not start.');
  if (kg < 2) stops.push('Weight under 2 kg: outside the label.');
  if (corrected < 5) (p.airway ? cautions : stops).push(p.airway ? 'Corrected age under 5 weeks is outside the label. A threatened airway or eye is treated anyway, in hospital, by specialists.' : 'Corrected age under 5 weeks: outside the label. Book the specialist now, so the first dose is ready on time.');
  if (p.phace) cautions.push('PHACE suspected: MRI and MRA first unless life or sight is at stake. Three doses a day, slower steps, lowest dose that works.');
  if (p.ulcer) cautions.push('Ulcerated: stay at 1 mg/kg/day or less at first. High doses can deepen the ulcer. Dress it and treat pain.');
  if (p.poorFeeding) cautions.push('Feeds badly or grows poorly: hypoglycemia risk. Start in hospital and consider a glucose check.');
  const slow = p.phace || p.ulcer; const n = p.phace ? 3 : 2; const c = CONC[p.conc];
  const daily = p.regimen === 'label' && !slow ? [1.2, 2.2, 3.4] : slow ? [0.5, 1, 1.5, 2] : [1, 2];
  const gap = 7;
  const steps = daily.map((d, k) => { const per = p.regimen === 'label' && !slow ? [0.6, 1.1, 1.7][k] : d / n; const day = k * gap;
    const ml = p.regimen === 'label' && !slow && p.conc === 'label' ? Math.round(kg * [0.15, 0.3, 0.4][k] * 10) / 10 : mlPerDose(kg, per, c);
    return { when: k === 0 ? 'Day 1' : `Day ${day + 1}`, day, perDose: Math.round(per * 100) / 100, perDay: d, n, ml }; });
  const inpatient = corrected < 8 || kg < 3.5 || p.poorFeeding || p.phace || p.airway;
  const stopAgeMonths = Math.round((clamp(p.ageWeeks, 0, 60) / WK + clamp(p.months, 3, 18)) * 10) / 10;
  return { corrected, stops, cautions, steps, stopAgeMonths, setting: inpatient ? 'Start in hospital or a day unit' : 'Start in clinic with 2 hours of monitoring',
    rebound: stopAgeMonths < 9 ? 'Stopping before 9 months of age raises the odds of regrowth 2.4 times against stopping at 12 to 15 months.' : stopAgeMonths < 12 ? 'Fair. Odds of regrowth are lowest when treatment ends at 12 to 15 months of age.' : 'Good timing: ending at 12 months of age or later has the lowest odds of regrowth.' };
}
export interface HoldIn { eating: boolean; vomiting: boolean; wheeze: boolean; hr: number; sleepy: boolean }
export function holdDose(h: HoldIn): { tone: 'ok' | 'warn' | 'stop'; title: string; text: string } {
  if (h.sleepy) return { tone: 'stop', title: 'No dose. Sugar now, then emergency care', text: 'Pale, cold, sweaty, limp, hard to wake or jerking means low glucose until shown otherwise. Feed or give glucose, call 911, check glucose.' };
  if (h.hr < 80) return { tone: 'stop', title: 'No dose. Heart rate under 80', text: 'Stop treatment and have the baby examined today.' };
  if (h.wheeze) return { tone: 'stop', title: 'No dose while wheezing', text: 'Chest infection with wheeze or fast breathing: pause, see a clinician, restart once it is over.' };
  if (!h.eating || h.vomiting) return { tone: 'warn', title: 'Skip this dose', text: `${h.vomiting ? 'Vomiting' : 'Not feeding'}: a beta-blocker hides and deepens low glucose. Start again with normal feeds. Never double up.` };
  return { tone: 'ok', title: 'Give it, during or right after a feed', text: 'Next dose at least 9 hours later. If half is spat out, do not repeat it.' };
}

/* ───────── port-wine map ───────── */
export type PwZone = 'mid' | 'foreR' | 'foreL' | 'lidR' | 'lidL' | 'tempR' | 'tempL' | 'nose' | 'cheekR' | 'cheekL' | 'jawR' | 'jawL' | 'chin';
export const PW_ZONES: { id: PwZone; name: string; side: 'R' | 'L' | 'M'; emb: 'forehead' | 'frontonasal' | 'maxillary' | 'mandibular'; v: 'V1' | 'V2' | 'V3' }[] = [
  { id: 'mid', name: 'middle of the forehead', side: 'M', emb: 'forehead', v: 'V1' }, { id: 'foreR', name: 'right forehead', side: 'R', emb: 'forehead', v: 'V1' }, { id: 'foreL', name: 'left forehead', side: 'L', emb: 'forehead', v: 'V1' },
  { id: 'lidR', name: 'right upper lid', side: 'R', emb: 'forehead', v: 'V1' }, { id: 'lidL', name: 'left upper lid', side: 'L', emb: 'forehead', v: 'V1' }, { id: 'tempR', name: 'right temple, above the eye-to-ear line', side: 'R', emb: 'forehead', v: 'V2' }, { id: 'tempL', name: 'left temple, above the eye-to-ear line', side: 'L', emb: 'forehead', v: 'V2' },
  { id: 'nose', name: 'nose and philtrum', side: 'M', emb: 'frontonasal', v: 'V1' }, { id: 'cheekR', name: 'right cheek', side: 'R', emb: 'maxillary', v: 'V2' }, { id: 'cheekL', name: 'left cheek', side: 'L', emb: 'maxillary', v: 'V2' },
  { id: 'jawR', name: 'right jaw', side: 'R', emb: 'mandibular', v: 'V3' }, { id: 'jawL', name: 'left jaw', side: 'L', emb: 'mandibular', v: 'V3' }, { id: 'chin', name: 'lower lip and chin', side: 'M', emb: 'mandibular', v: 'V3' },
];
export interface PwOut { level: 'none' | 'low' | 'high' | 'bilateral'; pattern: string; brain: ('R' | 'L')[]; tests: string[]; text: string; mismatch: string | null }
export function pwRisk(on: PwZone[]): PwOut {
  const z = PW_ZONES.filter((q) => on.includes(q.id)); const f = z.filter((q) => q.emb === 'forehead');
  const R = f.some((q) => q.side === 'R'), L = f.some((q) => q.side === 'L'), M = f.some((q) => q.side === 'M');
  const hemi = (s: 'R' | 'L') => z.filter((q) => q.side === s && ['forehead', 'maxillary', 'mandibular'].includes(q.emb)).length >= 4;
  const brain: ('R' | 'L')[] = [...(R || (M && !L) ? ['R' as const] : []), ...(L || (M && !R) ? ['L' as const] : [])];
  const tempOnly = f.length > 0 && f.every((q) => q.v === 'V2'); const noseOnly = z.some((q) => q.id === 'nose') && !f.length;
  const mismatch = tempOnly ? 'The nerve map calls this V2 and would miss it. The forehead rule catches it: above the line from the outer corner of the eye to the top of the ear counts as forehead.' : noseOnly ? 'The nerve map calls the nose V1, yet without the forehead the risk is low.' : null;
  if (!z.length) return { level: 'none', pattern: 'no mark drawn', brain: [], tests: [], text: 'Tap the zones to paint a port-wine stain.', mismatch: null };
  if (!f.length) return { level: 'low', pattern: 'forehead spared', brain: [], tests: ['Eye exam if the lower lid is involved', 'No brain scan without symptoms', 'Laser referral now'], text: 'In the London referral cohort no child without forehead involvement had seizures (0 of 33), glaucoma (0 of 15) or an abnormal scan (0 of 4).', mismatch };
  const pattern = R && L ? 'both sides of the forehead' : hemi('R') || hemi('L') ? 'half of the face' : M && !R && !L ? 'middle of the forehead' : 'one-sided forehead';
  const tests = ['Eye exam with eye pressure in the first days of life, then again through childhood', 'Pediatric neurology before any seizure', 'Teach the family what a focal seizure looks like: jerking of one side, eyes to one side', R && L ? 'Discuss early MRI and preventive seizure medicine: both sides carry the highest risk' : 'MRI: with contrast by 3 months (London), or only with symptoms (US consensus)', 'Laser referral now, in parallel'];
  return { level: R && L ? 'bilateral' : 'high', pattern, brain, tests, text: 'With forehead involvement in the same cohort: seizures in 36 of 111, glaucoma in 45 of 92, abnormal MRI in 69 of 94. These are referral-center figures; older series put the brain risk of a forehead stain at 7 to 28%.', mismatch };
}

/* ───────── tumor or malformation ───────── */
export type VOnset = 'birthfull' | 'birthflat' | 'weeks' | 'later'; export type VGrowth = 'fast' | 'withchild' | 'shrinks' | 'steps'; export type VFeel = 'flat' | 'rubber' | 'empties' | 'cyst' | 'warm' | 'woody' | 'raw'; export type VFlow = 'none' | 'slow' | 'fast';
export interface VIn { onset: VOnset; growth: VGrowth; feel: VFeel; flow: VFlow }
export interface VDx { id: string; name: string; group: 'tumor' | 'malformation'; onset: VOnset[]; growth: VGrowth[]; feel: VFeel[]; flow: VFlow[]; next: string; clue: string; gene: string }
export const VDXS: VDx[] = [
  { id: 'ih', name: 'Infantile hemangioma', group: 'tumor', onset: ['weeks'], growth: ['fast', 'shrinks'], feel: ['rubber', 'flat'], flow: ['fast'], next: 'No scan if typical. Sort the risk by site and size; propranolol if high risk.', clue: 'Absent or a pale patch at birth, then grows within weeks. GLUT1 positive.', gene: 'none known; GLUT1 marks it' },
  { id: 'rich', name: 'Congenital hemangioma (RICH, PICH or NICH)', group: 'tumor', onset: ['birthfull'], growth: ['shrinks', 'withchild'], feel: ['rubber', 'warm'], flow: ['fast'], next: 'Ultrasound, blood count and heart check if large. Watch: RICH is gone by about 14 months, NICH stays. Propranolol does nothing.', clue: 'Full size on day 1, violet, with a pale rim.', gene: 'GNAQ, GNA11; GLUT1 negative' },
  { id: 'khe', name: 'Kaposiform hemangioendothelioma or tufted angioma', group: 'tumor', onset: ['birthfull', 'weeks'], growth: ['fast'], feel: ['woody'], flow: ['fast', 'slow'], next: 'Platelets, fibrinogen, D-dimer today; MRI; sirolimus, with a steroid if platelets are low. Do not biopsy or give platelets by reflex.', clue: 'Bruise-like, hard, ill-defined. Swells and hurts when platelets fall (Kasabach-Merritt).', gene: 'GNA14 in some' },
  { id: 'pg', name: 'Pyogenic granuloma', group: 'tumor', onset: ['later', 'weeks'], growth: ['fast'], feel: ['raw'], flow: ['fast', 'none'], next: 'Excision or curettage with cautery, always to pathology; timolol 0.5% for the needle-shy.', clue: 'A raw, bleeding bead on a stalk within weeks.', gene: 'BRAF, GNA14' },
  { id: 'salmon', name: 'Salmon patch (nevus simplex)', group: 'malformation', onset: ['birthflat'], growth: ['shrinks'], feel: ['flat'], flow: ['none'], next: 'Nothing. Lids and glabella fade; the nape often keeps its patch.', clue: 'Midline, patchy edge, brightens with crying.', gene: 'none needed' },
  { id: 'pws', name: 'Port-wine stain', group: 'malformation', onset: ['birthflat'], growth: ['withchild'], feel: ['flat'], flow: ['none'], next: 'Forehead: eye exam and neurology. Any site: pulsed dye laser early.', clue: 'One-sided, sharp edge, never fades, thickens with the years.', gene: 'GNAQ, GNA11 (mosaic)' },
  { id: 'cmavm', name: 'CM-AVM', group: 'malformation', onset: ['birthflat', 'later'], growth: ['steps', 'withchild'], feel: ['flat', 'warm'], flow: ['fast'], next: 'Gene test (RASA1, EPHB4), family exam, MRI of brain and spine by specialist plan.', clue: 'Several small pink-tan ovals, some with a pale halo, new ones over time, relatives too.', gene: 'RASA1, EPHB4 (inherited)' },
  { id: 'vm', name: 'Venous malformation', group: 'malformation', onset: ['birthfull', 'birthflat', 'later'], growth: ['withchild', 'steps'], feel: ['empties'], flow: ['slow', 'none'], next: 'Ultrasound, then MRI (fat-suppressed T2). D-dimer and fibrinogen if large. Compression, sclerotherapy.', clue: 'Blue, soft, empties when pressed or raised, fills when it hangs. Hard beads are phleboliths.', gene: 'TEK, PIK3CA (mosaic)' },
  { id: 'lm', name: 'Lymphatic malformation', group: 'malformation', onset: ['birthfull', 'later'], growth: ['withchild', 'steps'], feel: ['cyst'], flow: ['none'], next: 'Ultrasound, MRI. Large cysts: sclerotherapy. Small cysts or widespread: sirolimus. Swelling with a cold is bleeding or infection inside.', clue: 'Large cysts light up with a flashlight; small ones look like frog spawn on the skin.', gene: 'PIK3CA (mosaic)' },
  { id: 'avm', name: 'Arteriovenous malformation', group: 'malformation', onset: ['birthflat', 'later', 'birthfull'], growth: ['steps'], feel: ['warm'], flow: ['fast'], next: 'Doppler, MRI and MRA, vascular anomalies team. Never a partial operation or ligation of the feeding artery.', clue: 'Warm, pulsing, thrill or bruit. Steps up at puberty, pregnancy or after an injury.', gene: 'MAP2K1, KRAS, HRAS, BRAF (mosaic)' },
];
export function rankV(i: VIn) {
  return VDXS.map((d) => { const hit = { onset: d.onset.includes(i.onset), growth: d.growth.includes(i.growth), feel: d.feel.includes(i.feel), flow: d.flow.includes(i.flow) };
    return { d, hit, score: (hit.onset ? 2 : 0) + (hit.growth ? 2 : 0) + (hit.feel ? 3 : 0) + (hit.flow ? 2 : 0) }; }).sort((a, b) => b.score - a.score);
}

/* ───────── lumps of childhood ───────── */
export type LColor = 'skin' | 'blue' | 'yellow' | 'red' | 'brown'; export type LFirm = 'hard' | 'firm' | 'soft'; export type LSite = 'brow' | 'midline' | 'scalp' | 'face' | 'neck' | 'trunk' | 'limb' | 'digit'; export type LSpeed = 'stable' | 'slow' | 'weeks'; export type LFix = 'skin' | 'free' | 'deep';
export interface LumpIn { color: LColor; firm: LFirm; site: LSite; months: number; speed: LSpeed; fix: LFix; cm: number }
export interface Lump { id: string; name: string; colors: LColor[]; firm: LFirm[]; sites: LSite[]; from: number; to: number; speed: LSpeed[]; fix: LFix[]; clue: string; todo: string; histo: string; danger?: boolean }
const ALL: LSite[] = ['brow', 'midline', 'scalp', 'face', 'neck', 'trunk', 'limb', 'digit'];
export const LUMPS: Lump[] = [
  { id: 'pilo', name: 'Pilomatricoma', colors: ['blue', 'skin'], firm: ['hard'], sites: ['face', 'neck', 'scalp', 'limb', 'brow'], from: 4, to: 216, speed: ['slow', 'stable'], fix: ['skin'], clue: 'Rock-hard, angular, tilts like a seesaw under the finger. Median age 4 years, 84% head and neck.', todo: 'Excise with its capsule; 1 to 2% come back. Several: think myotonic dystrophy, Gardner, Turner.', histo: 'ghost cells, basaloid cells, calcium' },
  { id: 'dermoid', name: 'Dermoid cyst', colors: ['skin'], firm: ['firm', 'soft'], sites: ['brow', 'midline', 'scalp'], from: 0, to: 60, speed: ['stable', 'slow'], fix: ['deep', 'free'], clue: 'Present from birth on a line of fusion, classically the outer brow. Skin over it is normal.', todo: 'Midline, nose, temple or scalp: MRI or CT before anyone cuts. Never punch or needle it.', histo: 'cyst wall with hair and glands' },
  { id: 'epi', name: 'Epidermoid cyst', colors: ['skin', 'yellow'], firm: ['firm'], sites: ['face', 'neck', 'trunk', 'scalp'], from: 132, to: 216, speed: ['slow', 'stable'], fix: ['skin'], clue: 'Dome with a dark pore. Rare before puberty.', todo: 'Leave or excise whole. Many before puberty: ask for bowel polyps and jaw bumps (Gardner).', histo: 'keratin cyst with a granular layer' },
  { id: 'jxg', name: 'Juvenile xanthogranuloma', colors: ['yellow', 'red', 'brown'], firm: ['firm'], sites: ['face', 'neck', 'trunk', 'scalp', 'limb'], from: 0, to: 60, speed: ['slow', 'weeks', 'stable'], fix: ['skin'], clue: 'Dome turning from pink-brown to yellow-orange; 75% in the first year.', todo: 'Watch: gone in 3 to 6 years. Under 2 years or many: eye exam. Look for café-au-lait spots.', histo: 'foamy histiocytes, Touton giant cells, CD1a negative' },
  { id: 'masto', name: 'Mastocytoma', colors: ['yellow', 'brown'], firm: ['firm'], sites: ['trunk', 'limb', 'neck', 'face', 'scalp'], from: 0, to: 24, speed: ['stable', 'slow'], fix: ['skin'], clue: 'Tan, leathery plaque that welts or blisters when rubbed.', todo: 'One gentle rub (Darier). Avoid friction, H1 antihistamine if it itches. Clears with the years.', histo: 'sheets of mast cells, KIT positive' },
  { id: 'pg', name: 'Pyogenic granuloma', colors: ['red'], firm: ['soft', 'firm'], sites: ['face', 'digit', 'neck', 'trunk', 'limb', 'scalp'], from: 6, to: 216, speed: ['weeks'], fix: ['skin'], clue: 'Raw bead on a stalk with a collar of scale. Bleeds and bleeds.', todo: 'Excise (0 of 149 came back) or curette and cauterize (43.5% came back). Always to pathology.', histo: 'lobules of capillaries' },
  { id: 'spitz', name: 'Spitz nevus', colors: ['red', 'brown'], firm: ['firm'], sites: ['face', 'limb', 'trunk', 'neck'], from: 18, to: 216, speed: ['weeks', 'slow', 'stable'], fix: ['skin'], clue: 'Smooth pink-red or near-black dome, median age 7. Leaves color behind under a glass slide.', todo: 'Dermoscopy. Asymmetric, ulcerated, nodular or changing: excise whole. Small, flat, symmetric, stable: follow.', histo: 'spindle and epithelioid melanocytes' },
  { id: 'idf', name: 'Infantile digital fibroma', colors: ['skin', 'red'], firm: ['firm'], sites: ['digit'], from: 0, to: 36, speed: ['slow', 'weeks'], fix: ['skin'], clue: 'Smooth pink dome on the side or back of a finger or toe; spares thumb and great toe.', todo: 'Watch, 1 to 5 years. Surgery only if the joint bends: 61 to 74% come back.', histo: 'myofibroblasts with pink inclusions' },
  { id: 'ih', name: 'Deep infantile hemangioma', colors: ['blue', 'red', 'skin'], firm: ['soft', 'firm'], sites: ['face', 'scalp', 'neck', 'trunk', 'limb', 'brow', 'midline'], from: 0.5, to: 12, speed: ['weeks'], fix: ['skin', 'free'], clue: 'Warm, rubbery, blue under normal skin, grows from week 3 or later.', todo: 'Doppler if unsure: fast flow, sharp edge. Sort the risk; propranolol if high.', histo: 'capillaries, GLUT1 positive' },
  { id: 'lipoma', name: 'Lipoma', colors: ['skin'], firm: ['soft'], sites: ['trunk', 'limb', 'neck', 'scalp'], from: 60, to: 216, speed: ['slow', 'stable'], fix: ['free'], clue: 'Soft, slips under the finger. Less common in children than in adults.', todo: 'Ultrasound. Fast, over 5 cm or in a baby: lipoblastoma or worse, so MRI. Over the low spine: MRI of the spine first.', histo: 'mature fat' },
  { id: 'ctn', name: 'Connective tissue nevus', colors: ['skin', 'yellow'], firm: ['firm'], sites: ['trunk', 'limb'], from: 0, to: 216, speed: ['stable', 'slow'], fix: ['skin'], clue: 'Pebbly, orange-peel plaque.', todo: 'Lower back: look for white spots, facial bumps, seizures (tuberous sclerosis). Many yellow ones: Buschke-Ollendorff.', histo: 'too much collagen or elastin' },
  { id: 'myofibro', name: 'Infantile myofibroma', colors: ['blue', 'red', 'skin'], firm: ['firm', 'hard'], sites: ['scalp', 'neck', 'trunk', 'limb', 'face'], from: 0, to: 24, speed: ['slow', 'weeks', 'stable'], fix: ['skin', 'free', 'deep'], clue: 'Firm, rubbery, purple nodule that looks vascular but has no fast flow.', todo: 'Biopsy, then screen the whole body and the heart: disease in organs can kill.', histo: 'spindle cells around branching vessels; PDGFRB' },
  { id: 'sarcoma', name: 'Rhabdomyosarcoma or another sarcoma', colors: ['skin', 'red', 'blue'], firm: ['firm', 'hard'], sites: ALL, from: 0, to: 216, speed: ['weeks'], fix: ['deep', 'free'], clue: 'Firm, deep, growing, usually painless.', todo: 'MRI and a planned biopsy at a cancer center within days. No excision in the office.', histo: 'small round or spindle cells', danger: true },
  { id: 'neuro', name: 'Neuroblastoma in the skin or a node', colors: ['blue'], firm: ['firm', 'hard'], sites: ['trunk', 'neck', 'scalp', 'limb', 'brow'], from: 0, to: 18, speed: ['weeks'], fix: ['free', 'deep'], clue: 'Several blue, firm, mobile nodules in an infant.', todo: 'Urine catecholamines, abdominal ultrasound, oncology this week.', histo: 'small round blue cells', danger: true },
];
export interface LumpOut { list: { l: Lump; score: number; hits: string[] }[]; flags: string[]; }
export function lumpFlags(i: LumpIn): string[] {
  const f: string[] = [];
  if (i.cm >= 5) f.push('5 cm or more');
  if (i.fix === 'deep' && i.site !== 'brow' && i.site !== 'midline') f.push('fixed to deep tissue');
  if (i.speed === 'weeks' && (i.firm !== 'soft') && i.fix !== 'skin') f.push('firm and growing within weeks');
  if (i.site === 'neck' && i.cm >= 2 && i.firm !== 'soft' && i.fix !== 'skin') f.push('firm neck lump of 2 cm or more');
  return f;
}
export function rankLumps(i: LumpIn): LumpOut {
  const flags = lumpFlags(i);
  const list = LUMPS.map((l) => { const hits: string[] = []; let s = 0; const add = (ok: boolean, w: number, h: string) => { if (ok) { s += w; hits.push(h); } else s -= w * 0.4; };
    add(l.colors.includes(i.color), 2, 'color'); add(l.firm.includes(i.firm), 2, 'feel'); add(l.sites.includes(i.site), 2, 'site'); add(i.months >= l.from && i.months <= l.to, 2, 'age'); add(l.speed.includes(i.speed), 1.5, 'speed'); add(l.fix.includes(i.fix), 2, 'mobility');
    if (l.danger) { s -= flags.length ? 0 : 5; if (l.id === 'sarcoma') s += flags.length * 1.6; }
    if (l.id === 'idf' && i.site === 'digit' && i.months <= 36) s += 2; if (l.id === 'dermoid' && (i.site === 'brow' || i.site === 'midline')) s += 2;
    if (!l.danger && l.id !== 'ih' && i.cm >= 5) s -= 3;
    return { l, score: Math.max(0, Math.round(s * 10) / 10), hits }; }).sort((a, b) => b.score - a.score);
  return { list, flags };
}

/* ───────── mast cells ───────── */
export type MExtent = 'one' | 'many' | 'diffuse';
export interface MastoIn { extent: MExtent; tryptase: number; anaphylaxis: boolean; organ: boolean; ageYears: number; kg: number }
export type TrypBand = 'normal' | 'raised' | 'high';
export const tryptaseBand = (t: number): TrypBand => (t > 20 ? 'high' : t >= 11.5 ? 'raised' : 'normal');
/** intramuscular epinephrine, 0.01 mg/kg, maximum 0.5 mg */
export const epiDose = (kg: number) => Math.round(Math.min(0.5, clamp(kg, 0, 120) * 0.01) * 100) / 100;
export function autoInjector(kg: number) { return kg < 7.5 ? 'No device fits: draw up 0.01 mg/kg, ask the allergy team' : kg < 25 ? '0.15 mg' : '0.3 mg'; }
export function mastoPlan(m: MastoIn) {
  const band = tryptaseBand(m.tryptase); const epi = m.anaphylaxis || m.extent === 'diffuse' || band === 'high'; const marrow = m.organ;
  const steps = [m.extent === 'one' ? 'Leave it alone: no rubbing, loose clothes. Itch or welts: cetirizine 2.5 to 10 mg a day by age.' : 'Daily H1 antihistamine while it itches or flushes; add an H2 blocker or oral cromolyn for belly pain or diarrhea.',
    ...(m.extent === 'one' ? [] : ['Baseline tryptase and blood count; feel liver, spleen and nodes. KIT D816V in blood if the lesions are small and alike, or tryptase is up.']),
    ...(m.extent === 'diffuse' ? ['Blisters, flushing or low pressure: hospital. Do not test the Darier sign.'] : []),
    epi ? `Two epinephrine auto-injectors (${autoInjector(m.kg)}), a written plan, and training for home and school.` : 'No auto-injector needed on these facts. Teach the signs of anaphylaxis.',
    marrow ? 'Large liver or spleen, enlarged nodes or an abnormal count: hematology, bone marrow.' : band === 'high' ? 'Tryptase above 20 ng/mL alone is a minor criterion, not a diagnosis. Repeat it, test KIT in blood, ask hematology.' : 'No bone marrow in a well child.'];
  return { band, epi, marrow, steps, title: m.organ ? 'Look for systemic disease' : m.extent === 'diffuse' ? 'Severe skin disease: specialist care' : epi ? 'Skin disease with high mediator risk' : 'Skin-only disease, good outlook' };
}
/** Height of the welt (0 to 1) after a number of strokes and minutes, for a lesion that holds mast cells or not. Schematic. */
export const whealHeight = (strokes: number, minutes: number, mast: boolean) => (!mast ? 0 : clamp(strokes / 5, 0, 1) * (1 - Math.exp(-clamp(minutes, 0, 60) / 5)) * (minutes > 30 ? Math.exp(-(clamp(minutes, 0, 120) - 30) / 25) : 1));

export const TESTS: SelfTest[] = [
  ['VB growth: 80% of size at 13 weeks', growthFraction(13), 0.8, 0.005],
  ['VB growth: zero at birth', growthFraction(0), 0, 0.001],
  ['VB involution: half done at 27 months', involution(27), 0.5, 0.001],
  ['VB propranolol 5 kg, 1.7 mg/kg, 4.28 mg/mL', mlPerDose(5, 1.7, 4.28), 2.0, 0.001],
  ['VB propranolol 6 kg, 1 mg/kg, 4 mg/mL', mlPerDose(6, 1, 4), 1.5, 0.001],
  ['VB corrected age: 32 weeks, 13 weeks old', correctedAge(32, 13), 5, 0.001],
  ['VB liver scan at 5', Number(liverScan(5)), 1, 0], ['VB no liver scan at 4', Number(liverScan(4)), 0, 0],
  ['VB tryptase 21 high', Number(tryptaseBand(21) === 'high'), 1, 0], ['VB tryptase 20 raised only', Number(tryptaseBand(20) === 'raised'), 1, 0],
  ['VB epinephrine 12 kg', epiDose(12), 0.12, 0.001], ['VB epinephrine capped', epiDose(70), 0.5, 0.001],
  ['VB forehead stain is high risk', Number(pwRisk(['foreR', 'cheekR']).level === 'high'), 1, 0], ['VB cheek alone is low risk', Number(pwRisk(['cheekL']).level === 'low'), 1, 0],
  ['VB blue tilting hard lump is pilomatricoma', Number(rankLumps({ color: 'blue', firm: 'hard', site: 'face', months: 60, speed: 'slow', fix: 'skin', cm: 1 }).list[0].l.id === 'pilo'), 1, 0],
  ['VB soft blue that empties is venous', Number(rankV({ onset: 'birthfull', growth: 'withchild', feel: 'empties', flow: 'slow' })[0].d.id === 'vm'), 1, 0],
];
