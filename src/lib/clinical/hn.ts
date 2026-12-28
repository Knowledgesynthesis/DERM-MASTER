import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
const DAYS = 30.44; const WPM = DAYS / 7;

/* ───────────── hair cycle ───────────── */
/** Share of follicles in telogen at steady state, percent. Durations in months. */
export const telogenShare = (ana: number, cat: number, tel: number) => { const c = ana + cat + tel; return c > 0 ? (100 * tel) / c : 0; };
/** Hairs shed a day at steady state: every follicle sheds once a cycle. */
export const shedPerDay = (n: number, ana: number, cat: number, tel: number) => { const c = (ana + cat + tel) * DAYS; return c > 0 ? n / c : 0; };

export type HairEvent = 'none' | 'fever' | 'birth' | 'ongoing' | 'chemo';
export interface CycleIn { event: HairEvent; size: number; pattern: boolean; minox: boolean; minoxAt: number }
export interface CycleOut { shed: number[]; cover: number[]; tel: number[]; grid: { ph: number; len: number; cal: number }[][] }
export const EVENT_MONTH = 3; export const CYCLE_MONTHS = 24; export const CYCLE_WEEKS = Math.round(CYCLE_MONTHS * WPM);
export const weekOf = (month: number) => clamp(Math.round(month * WPM), 0, CYCLE_WEEKS);
const PRE = 39;
/** Teaching model: follicles that run anagen (0), catagen (1), telogen (2) or stand empty (3), stepped by the week. */
export function simulate(i: CycleIn): CycleOut {
  const N = 3000; const R = rng(77); const ev = weekOf(EVENT_MONTH); const mx = weekOf(i.minoxAt); const size = clamp(i.size, 0, 100) / 100;
  const F = Array.from({ length: N }, (_, k) => {
    const prone = i.pattern && k % 2 === 0; const a = 36 * WPM * (0.8 + 0.4 * R()) * (prone ? 0.3 : 1); const t = 3 * WPM * (0.85 + 0.3 * R()); const c = 0.5 * WPM;
    const pos = ((k * 0.6180339887) % 1) * (a + c + t); const cal = prone ? 0.55 : 1; const held = R() < size * 2;
    if (pos < a) return { ph: 0, left: a - pos, age: pos, a, t, cal, prone, held };
    if (pos < a + c) return { ph: 1, left: a + c - pos, age: a, a, t, cal, prone, held };
    return { ph: 2, left: a + c + t - pos, age: a, a, t, cal, prone, held };
  });
  const shedRaw: number[] = []; const cover: number[] = []; const tel: number[] = []; const grid: CycleOut['grid'] = [];
  for (let w = -PRE; w <= CYCLE_WEEKS; w++) {
    let shed = 0; const on = i.minox && w >= mx;
    for (const f of F) {
      if (i.minox && w === mx) { if (f.ph === 2) f.left = Math.min(f.left, R() * 6); else if (f.ph === 0) f.left *= 1.4; }
      if (w === ev) {
        if (i.event === 'fever' && f.ph === 0 && R() < size) f.left = Math.min(f.left, R() * 6);
        if (i.event === 'birth' && f.ph === 0 && f.left <= 0) f.left = 0.1 + R() * 4;
      }
      if (i.event === 'ongoing' && w >= ev && f.ph === 0 && R() < size * 0.03) f.left = 0;
      if (i.event === 'chemo' && w >= ev + 1 && w < ev + 13 && f.ph === 0 && R() < size * 0.3) { f.ph = 3; f.left = ev + 13 - w + 4 + R() * 5; f.age = 0; shed++; }
      f.left -= 1; if (f.ph === 0) f.age += 1;
      if (f.left > 0) continue;
      if (f.ph === 0) { if (i.event === 'birth' && w < ev && f.held) { f.left = 0; continue; } f.ph = 1; f.left += 0.5 * WPM; }
      else if (f.ph === 1) { f.ph = 2; f.left += f.t * (on ? 0.6 : 1); }
      else { if (f.ph === 2) shed++; f.ph = 0; f.age = 0; f.left += f.a * (0.75 + 0.5 * R()) * (on ? 1.4 : 1); if (f.prone) f.cal = clamp(f.cal * (on ? 1.25 : 0.88), 0.2, 1); }
    }
    if (w < -2) continue;
    shedRaw.push((shed / N) * 100000 / 7);
    if (w < 0) continue;
    let c = 0, t = 0; for (const f of F) { c += Math.min(1, f.age / (6 * WPM)) * f.cal; if (f.ph === 2) t++; }
    cover.push(c / N); tel.push((100 * t) / N);
    grid.push(Array.from({ length: 100 }, (_, k) => { const f = F[k * 29]; return { ph: f.ph, len: Math.min(1, f.age / (12 * WPM)), cal: f.cal }; }));
  }
  const base = cover[0] || 1;
  const smooth = Array.from({ length: CYCLE_WEEKS + 1 }, (_, k) => { const s = shedRaw.slice(k, k + 5); return s.reduce((x, y) => x + y, 0) / Math.max(1, s.length); });
  return { shed: smooth, cover: cover.map((c) => (100 * c) / base), tel, grid };
}
export const peak = (v: number[]) => { let k = 0; v.forEach((x, j) => { if (x > v[k]) k = j; }); return { week: k, month: k / WPM, value: v[k] ?? 0 }; };

/** Topical minoxidil: a 5% product holds 50 mg in each mL. */
export const minoxidilMg = (pct: number, ml: number, perDay: number) => pct * 10 * ml * perDay;
export const minoxidilMl = (mg: number, pct: number) => (pct > 0 ? mg / (pct * 10) : 0);

/* ───────────── SALT ───────────── */
export type ScalpView = 'top' | 'back' | 'left' | 'right';
export const SALT_W: Record<ScalpView, number> = { top: 0.4, back: 0.24, left: 0.18, right: 0.18 };
export const salt = (v: Record<ScalpView, number>) => (Object.keys(SALT_W) as ScalpView[]).reduce((s, k) => s + SALT_W[k] * clamp(v[k], 0, 100), 0);
export type Tone4 = 'ok' | 'warn' | 'stop' | 'info';
export function saltBand(s: number): { name: string; range: string; tone: Tone4; level: number } {
  if (s < 0.5) return { name: 'No scalp loss', range: '0%', tone: 'ok', level: 0 };
  if (s <= 20) return { name: 'Limited', range: '1 to 20%', tone: 'ok', level: 1 };
  if (s < 50) return { name: 'Moderate', range: '21 to 49%', tone: 'warn', level: 2 };
  if (s < 95) return { name: 'Severe', range: '50 to 94%', tone: 'stop', level: 3 };
  return { name: 'Very severe', range: '95 to 100%', tone: 'stop', level: 4 };
}
/** Intralesional steroid for patches: 0.1 mL per cm2, at most 3 mL a session. */
export function injectPlan(cm2: number, mgPerMl: number) { const need = Math.max(0, cm2) * 0.1; const ml = Math.min(3, need); return { need, ml, mg: ml * mgPerMl, covered: Math.min(cm2, 30), capped: need > 3 }; }
export type AaAge = 'child' | 'teen' | 'adult';
export interface AaTrial { id: string; drug: string; dose: string; ages: AaAge[]; pct: number; pbo: number; wk: number; who: string; src: string; us: boolean }
export const AA_TRIALS: AaTrial[] = [
  { id: 'bari4', drug: 'Baricitinib', dose: '4 mg once daily', ages: ['adult'], pct: 38.8, pbo: 6.2, wk: 36, who: 'adults, SALT 50 or more, BRAVE-AA1', src: 'hn-brave22', us: true },
  { id: 'bari2', drug: 'Baricitinib', dose: '2 mg once daily', ages: ['adult'], pct: 22.8, pbo: 6.2, wk: 36, who: 'adults, SALT 50 or more, BRAVE-AA1', src: 'hn-brave22', us: true },
  { id: 'bari4t', drug: 'Baricitinib', dose: '4 mg once daily', ages: ['teen'], pct: 42, pbo: 5, wk: 36, who: 'age 12 to 17, median SALT 100, BRAVE-AA-PEDS', src: 'hn-bariteen', us: true },
  { id: 'bari2t', drug: 'Baricitinib', dose: '2 mg once daily', ages: ['teen'], pct: 27, pbo: 5, wk: 36, who: 'age 12 to 17, median SALT 100, BRAVE-AA-PEDS', src: 'hn-bariteen', us: true },
  { id: 'ritle', drug: 'Ritlecitinib', dose: '50 mg once daily', ages: ['teen', 'adult'], pct: 23, pbo: 1.6, wk: 24, who: 'age 12 and older, SALT 50 or more', src: 'hn-ritle', us: true },
  { id: 'deurux', drug: 'Deuruxolitinib', dose: '8 mg twice daily', ages: ['adult'], pct: 29, pbo: 1, wk: 24, who: 'adults, SALT 50 or more, trial AA-1', src: 'hn-leqselvi', us: true },
  { id: 'upa30', drug: 'Upadacitinib', dose: '30 mg once daily', ages: ['teen', 'adult'], pct: 55, pbo: 1.5, wk: 24, who: 'UP-AA study 1; licensed in the EU from 12 years', src: 'hn-upaeu', us: false },
];
export const aaTrialsFor = (age: AaAge) => AA_TRIALS.filter((t) => t.ages.includes(age));
export interface AaPlan { tone: Tone4; title: string; steps: string[] }
export function aaPlan(s: number, age: AaAge, face: boolean, rapid: boolean): AaPlan {
  const b = saltBand(s); const lvl = b.level === 0 ? (face ? 1 : 0) : Math.min(3, b.level + (face && b.level < 3 ? 1 : 0)); const steps: string[] = [];
  if (lvl === 0) return { tone: 'ok', title: 'Paint some hair loss to see a plan', steps: ['Tap or drag on the four views, or use the sliders.'] };
  if (face && b.level < 3) steps.push('Loss of eyebrows or eyelashes moves the severity up one step.');
  const top = age === 'child' ? 'Clobetasol 0.05% twice daily for 6 weeks, 6 weeks off, then 6 more: in children aged 2 to 16, 85% halved their patch area against 33% on hydrocortisone 1%.' : 'Very potent topical steroid (clobetasol 0.05%) once daily for 3 to 6 months.';
  if (lvl <= 2) {
    steps.push(top);
    steps.push(age === 'adult' ? 'Triamcinolone into the patches: start at 5 mg/mL, 0.1 mL per cm², every 6 to 12 weeks (many US clinics repeat every 4 to 6).' : 'Triamcinolone injections suit an older child who accepts needles. Do not start with them in a small child.');
    if (lvl === 1) steps.push('Waiting is a fair choice for a few patches: up to half regrow within 6 to 12 months.');
    if (lvl === 2) steps.push('Contact immunotherapy (diphencyprone) where a clinic offers it, usually from age 5.');
  } else {
    if (age === 'child') { steps.push('No JAK inhibitor is approved under 12. Use topical steroid cycles, contact immunotherapy from about age 5, and refer to a pediatric dermatologist.'); steps.push(top); }
    else {
      steps.push(age === 'teen' ? 'Offer an oral JAK inhibitor approved from 12: ritlecitinib 50 mg daily, or baricitinib 2 mg daily (4 mg if nearly all hair is gone, back to 2 mg after a good response).' : 'Offer an oral JAK inhibitor: baricitinib 2 to 4 mg daily, ritlecitinib 50 mg daily or deuruxolitinib 8 mg twice daily.');
      steps.push('Before the first dose: tuberculosis and hepatitis B and C tests, blood count, lipids and liver enzymes as the label asks, and vaccines, live ones included, up to date.');
      steps.push('Judge at 36 weeks. A slow responder may need up to 18 months. Stopping after success brings relapse in most.');
    }
    if (age !== 'child') steps.push('If no JAK inhibitor fits: contact immunotherapy.');
  }
  if (rapid) steps.push('Fast, spreading loss: prednisolone 0.5 mg/kg/day tapered over 6 to 12 weeks can halt it. Relapse is common as the dose falls.');
  steps.push('Ask about mood, school or work and teasing at every visit. Offer wigs, brow make-up and a support group.');
  return { tone: lvl === 1 ? 'ok' : lvl === 2 ? 'warn' : 'stop', title: `${['', 'Limited', 'Moderate', 'Severe'][lvl]} disease: ${['', 'local treatment or wait', 'local treatment, watch closely', age === 'child' ? 'refer early' : 'offer systemic treatment'][lvl]}`, steps };
}

/* ───────────── scarring or not ───────────── */
export type HairFeat = 'ostia' | 'noostia' | 'exclaim' | 'broken' | 'blackdots' | 'scale' | 'diffscale' | 'pustule' | 'tufts' | 'boggy' | 'casts' | 'band' | 'brow' | 'crown' | 'margin' | 'fringe' | 'nape' | 'patchround' | 'odd' | 'keloid' | 'plug' | 'child' | 'relax' | 'node' | 'nailpit' | 'widepart' | 'itch';
export const FEATS: { id: HairFeat; l: string; g: 'Look at the scalp' | 'Look at the hairs' | 'Where' | 'Ask and examine' }[] = [
  { id: 'ostia', l: 'Follicle openings still there', g: 'Look at the scalp' }, { id: 'noostia', l: 'Smooth skin, openings gone', g: 'Look at the scalp' }, { id: 'scale', l: 'Collars of scale around hairs', g: 'Look at the scalp' }, { id: 'diffscale', l: 'Scaly patch', g: 'Look at the scalp' }, { id: 'pustule', l: 'Pustules and crusts', g: 'Look at the scalp' }, { id: 'boggy', l: 'Boggy nodules that drain', g: 'Look at the scalp' }, { id: 'keloid', l: 'Firm keloid-like bumps', g: 'Look at the scalp' }, { id: 'plug', l: 'Plugged openings, dark rim, pale center', g: 'Look at the scalp' },
  { id: 'exclaim', l: 'Exclamation mark hairs', g: 'Look at the hairs' }, { id: 'broken', l: 'Broken hairs of many lengths', g: 'Look at the hairs' }, { id: 'blackdots', l: 'Black dots', g: 'Look at the hairs' }, { id: 'tufts', l: 'Doll-like tufts', g: 'Look at the hairs' }, { id: 'casts', l: 'Casts that slide on the hair', g: 'Look at the hairs' }, { id: 'widepart', l: 'Hairs of mixed width, wide part', g: 'Look at the hairs' },
  { id: 'patchround', l: 'Round, smooth patch', g: 'Where' }, { id: 'odd', l: 'Odd shape, sharp lines', g: 'Where' }, { id: 'crown', l: 'Center of the crown, spreading out', g: 'Where' }, { id: 'margin', l: 'Edge of the scalp, both temples', g: 'Where' }, { id: 'fringe', l: 'Fringe of hairs kept at the edge', g: 'Where' }, { id: 'band', l: 'Hairline moving back, pale band', g: 'Where' }, { id: 'nape', l: 'Nape', g: 'Where' },
  { id: 'child', l: 'Child', g: 'Ask and examine' }, { id: 'brow', l: 'Eyebrows thin', g: 'Ask and examine' }, { id: 'itch', l: 'Itch, burning or tenderness', g: 'Ask and examine' }, { id: 'relax', l: 'Tight styles or chemical relaxer', g: 'Ask and examine' }, { id: 'node', l: 'Swollen neck nodes', g: 'Ask and examine' }, { id: 'nailpit', l: 'Pitted or rough nails', g: 'Ask and examine' },
];
export interface HairDx { id: string; name: string; scar: 'no' | 'yes' | 'late'; w: Partial<Record<HairFeat, number>>; test: string; act: string }
export const HAIR_DX: HairDx[] = [
  { id: 'aa', name: 'Alopecia areata', scar: 'no', w: { ostia: 2, exclaim: 4, patchround: 3, blackdots: 1, brow: 1, nailpit: 3, child: 1, noostia: -4, scale: -2, pustule: -3, diffscale: -2 }, test: 'Dermatoscope at the edge of the patch. No biopsy if typical.', act: 'SALT score, then topical or injected steroid; a JAK inhibitor for severe disease from age 12.' },
  { id: 'ttm', name: 'Trichotillomania', scar: 'no', w: { ostia: 1, broken: 4, odd: 4, blackdots: 1, child: 1, scale: -1, noostia: -3, pustule: -2, node: -2 }, test: 'Dermatoscope: broken hairs at many levels, V hairs, flame hairs. The pull test is negative.', act: 'Name it without blame. Habit reversal therapy first. Screen for anxiety and ask about swallowed hair.' },
  { id: 'tinea', name: 'Tinea capitis', scar: 'no', w: { diffscale: 4, broken: 2, blackdots: 3, node: 3, child: 3, pustule: 1, boggy: 2, itch: 1, noostia: -3 }, test: 'Brush or scrape for culture and KOH. Look for comma and corkscrew hairs.', act: 'Oral antifungal, never cream alone. A boggy plaque is a kerion, not an abscess. See [[tinea]].' },
  { id: 'traction', name: 'Traction alopecia', scar: 'late', w: { margin: 4, fringe: 4, casts: 3, relax: 3, broken: 1, pustule: 1, itch: 1, brow: -3, band: -1 }, test: 'Dermatoscope for casts at the margin. Biopsy only if the picture is unclear.', act: 'Release the pull now. Early loss grows back; smooth skin without openings does not.' },
  { id: 'ccca', name: 'Central centrifugal cicatricial alopecia', scar: 'yes', w: { crown: 5, noostia: 2, itch: 1, broken: 1, scale: 1, relax: 1, child: -3, band: -3, margin: -1 }, test: '4 mm punch from the active edge, two cores if possible. Ask about diabetes and relatives.', act: 'Potent topical steroid, triamcinolone 5 mg/mL at the edge, doxycycline 100 mg twice daily, loose styles.' },
  { id: 'ffa', name: 'Frontal fibrosing alopecia', scar: 'yes', w: { band: 5, brow: 4, scale: 2, noostia: 2, margin: 1, itch: 1, fringe: -4, child: -4 }, test: '4 mm punch at the hairline where scale collars sit.', act: 'Triamcinolone 2.5 mg/mL to the hairline, finasteride or dutasteride after counseling, hydroxychloroquine.' },
  { id: 'lpp', name: 'Lichen planopilaris', scar: 'yes', w: { scale: 4, noostia: 3, itch: 2, crown: 1, child: -2, band: -1 }, test: '4 mm punch from a hair-bearing edge with scale collars.', act: 'Clobetasol, triamcinolone 10 mg/mL to the edge, hydroxychloroquine up to 5 mg/kg/day.' },
  { id: 'dle', name: 'Discoid lupus of the scalp', scar: 'yes', w: { plug: 5, noostia: 2, diffscale: 2, itch: 1, child: -1 }, test: '4 mm punch, plus one for immunofluorescence. Then look for systemic lupus.', act: 'Sun protection, potent steroid, hydroxychloroquine. See [[cutaneous-lupus]].' },
  { id: 'fd', name: 'Folliculitis decalvans', scar: 'yes', w: { pustule: 3, tufts: 5, noostia: 2, crown: 1, itch: 1, child: -2, nape: -1 }, test: 'Culture a pustule, then a 4 mm punch from the edge.', act: 'Mild: isotretinoin. More inflamed: oral antibiotics, with topical or injected steroid.' },
  { id: 'dcs', name: 'Dissecting cellulitis', scar: 'yes', w: { boggy: 5, pustule: 1, noostia: 1, itch: 1, nape: -1, child: -2 }, test: 'Culture to exclude fungus and kerion. Look in the armpits and groin for hidradenitis.', act: 'Isotretinoin 0.25 to 1 mg/kg/day. Adalimumab in resistant disease.' },
  { id: 'akn', name: 'Acne keloidalis', scar: 'yes', w: { nape: 5, keloid: 5, pustule: 1, itch: 1, child: -2, crown: -2 }, test: 'Seen and felt; biopsy only if in doubt.', act: 'Stop close shaves at the nape. Potent steroid 2 weeks on, 2 off; triamcinolone 5 to 40 mg/mL for firm bumps.' },
  { id: 'aga', name: 'Pattern hair loss', scar: 'no', w: { widepart: 5, ostia: 1, crown: 1, itch: -1, noostia: -3, scale: -2, pustule: -3, patchround: -2 }, test: 'Dermatoscope: 20% or more variation in shaft width.', act: 'Minoxidil, then finasteride in men or spironolactone in women. See [[hair-shedding]].' },
];
export function rankHair(on: HairFeat[]) {
  return HAIR_DX.map((d) => {
    const why = on.filter((f) => (d.w[f] ?? 0) > 0); const against = on.filter((f) => (d.w[f] ?? 0) < 0);
    return { d, score: on.reduce((s, f) => s + (d.w[f] ?? 0), 0), why, against };
  }).filter((r) => r.score > 0).sort((a, b) => b.score - a.score);
}

/* ───────────── traction ───────────── */
export type StyleId = 'loose' | 'pony' | 'braids' | 'cornrows' | 'locs' | 'weave' | 'scarf';
export const STYLES: Record<StyleId, { name: string; pull: number; note: string; swap: string }> = {
  loose: { name: 'Loose, worn out', pull: 0, note: 'No steady pull on the edge.', swap: 'Keep it. Moisturize, detangle from the ends up.' },
  pony: { name: 'Tight bun or ponytail', pull: 2, note: 'Pulls on the front and temples every day.', swap: 'Wear it low and loose, move its place each day, use a fabric tie.' },
  braids: { name: 'Box braids with extensions', pull: 2, note: 'Thin braids with added hair hang all their weight on few roots.', swap: 'Ask for larger parts, less added hair, and no tight start at the hairline.' },
  cornrows: { name: 'Cornrows', pull: 2, note: 'Tight rows start at the hairline, where hairs are finest.', swap: 'Start the row behind the edge, larger rows, never over a sore scalp.' },
  locs: { name: 'Locs', pull: 1, note: 'Long or freshly twisted locs carry weight at the root.', swap: 'Re-twist less often and less tightly; tie them back loosely.' },
  weave: { name: 'Sewn or glued weave', pull: 3, note: 'Tight tracks, added weight, and glue on the skin.', swap: 'Short spells only, no glue on the skin, rest weeks between, never on relaxed hair.' },
  scarf: { name: 'Tight scarf, cap or turban over pulled-back hair', pull: 2, note: 'Pressure and friction along the edge.', swap: 'Free the hair underneath, satin lining, looser fold at the temples.' },
};
export interface CrownIn { style: StyleId; feel: number; weeks: number; relaxed: boolean; heat: boolean; openings: boolean }
export function crownRisk(i: CrownIn) {
  const st = STYLES[i.style]; const why: string[] = []; const change: string[] = []; const feel = clamp(i.feel, 0, 3); const wk = clamp(i.weeks, 0, 16);
  let lvl = st.pull; why.push(st.note);
  if (feel >= 1) { lvl += feel; why.push(['', 'It feels tight: the pull is reaching the root.', 'It hurts or stings: the style is too tight by definition.', 'Bumps, crusts or a tented scalp: the follicle is already injured.'][feel]); change.push(feel >= 2 ? 'Take this style down today. Do not cover pain with a pain pill.' : 'Loosen it now; a style should never need time to stop hurting.'); }
  if (st.pull > 0 && wk > 8) { lvl += 2; why.push(`${wk} weeks in: past the 6 to 8 week limit for braids.`); change.push('Take braids out by 6 to 8 weeks and give the edge a rest between styles.'); } else if (st.pull > 0 && wk > 6) { lvl += 1; why.push('At the 6 to 8 week limit.'); change.push('Plan the take-down this week.'); }
  if (i.relaxed && st.pull > 0) { lvl += 2; why.push('Traction on relaxed hair: 3.5 times the odds of traction alopecia against natural hair (95% CI 1.9 to 6.2).'); change.push('Choose one: relaxed and loose, or natural and braided. Never braids or a weave on relaxed hair.'); } else if (i.relaxed) { lvl += 1; why.push('Relaxer weakens the shaft, so hair breaks more easily.'); change.push('Stretch the time between relaxers, touch up new growth only, stop if the scalp stings.'); }
  if (i.heat) { lvl += 1; why.push('Frequent high heat makes the shaft brittle.'); change.push('Heat once a week at most, below 175 °C (347 °F), on dry hair.'); }
  change.unshift(st.swap);
  const band: { tone: Tone4; title: string } = i.openings ? (lvl <= 1 ? { tone: 'ok', title: 'Low pull' } : lvl <= 4 ? { tone: 'warn', title: 'Raised pull: change something' } : { tone: 'stop', title: 'High pull: change the style now' }) : { tone: 'stop', title: 'Openings gone: scarring has started' };
  return { lvl, why, change, ...band };
}

/* ───────────── nails ───────────── */
export type DigitKind = 'finger' | 'toe';
export const NAIL_RATE: Record<DigitKind, number> = { finger: 3.47, toe: 1.62 };
/** Weeks since the matrix stopped: growth from the fold plus the 2 to 3 weeks before a groove shows. */
export function beauDate(mm: number, kind: DigitKind) { const w = (Math.max(0, mm) / NAIL_RATE[kind]) * WPM; return { grown: w, lo: w + 2, mid: w + 2.5, hi: w + 3 }; }
export const monthsToGrowOut = (mm: number, kind: DigitKind) => Math.max(0, mm) / NAIL_RATE[kind];

export type NailSign = 'pits' | 'oil' | 'lift' | 'thick' | 'crumb' | 'ridge' | 'pteryg' | 'rough' | 'groove' | 'shed' | 'spoon' | 'terry' | 'half' | 'muehrcke' | 'mees' | 'splinter' | 'band' | 'foldpig' | 'blood' | 'spot' | 'foldswell' | 'yellow' | 'pincer';
export const SIGNS: Record<NailSign, { name: string; g: 'Surface' | 'Plate and bed' | 'White' | 'Dark and colored' | 'Folds and shape'; def: string }> = {
  pits: { name: 'Pits', g: 'Surface', def: 'Dents from faulty keratin made by the proximal matrix. Coarse and scattered in psoriasis, fine and in rows in alopecia areata.' },
  pteryg: { name: 'Wing of skin splitting the plate', g: 'Folds and shape', def: 'Dorsal pterygium: the fold has scarred onto the matrix. It does not grow back.' },
  rough: { name: 'Sandpaper surface', g: 'Surface', def: 'Trachyonychia: dull, rough, ridged plates. Up to all 20 nails.' },
  ridge: { name: 'Thin plate, long ridges and splits', g: 'Surface', def: 'Matrix inflammation thins the plate and splits it lengthwise.' },
  groove: { name: 'Transverse groove', g: 'Surface', def: 'Beau line: the matrix slowed or stopped for a while. Same place on many nails means a whole-body cause.' },
  shed: { name: 'Plate coming off at the base', g: 'Surface', def: 'Onychomadesis: the matrix stopped fully, and the new plate pushes the old one off.' },
  oil: { name: 'Salmon or oil drop patch', g: 'Plate and bed', def: 'Psoriasis of the nail bed seen through the plate. On dark skin it looks tan to orange-brown.' },
  lift: { name: 'Plate lifted off the bed', g: 'Plate and bed', def: 'Onycholysis: air under the plate looks white or yellow from the free edge inward.' },
  thick: { name: 'Thick bed under the plate', g: 'Plate and bed', def: 'Subungual hyperkeratosis: scale piles up under the free edge.' },
  crumb: { name: 'Yellow, crumbly spikes', g: 'Plate and bed', def: 'Dermatophyte tracks that run from the free edge toward the base.' },
  splinter: { name: 'Splinter lines', g: 'Plate and bed', def: 'Thin red-brown lines of blood in the bed. Near the tip, trauma. Near the base in several nails, think of endocarditis.' },
  terry: { name: 'White with a thin brown-pink tip', g: 'White', def: 'Terry nail: ground-glass white to near the tip, lunula lost.' },
  half: { name: 'Half white, half brown', g: 'White', def: 'Half-and-half (Lindsay) nail: white base, brown end.' },
  muehrcke: { name: 'Paired white lines that blanch', g: 'White', def: 'Muehrcke lines sit in the bed: they fade on pressing and do not grow out.' },
  mees: { name: 'White line that grows out', g: 'White', def: 'Mees line sits in the plate: it does not fade on pressing and moves with growth.' },
  band: { name: 'Brown band, base to tip', g: 'Dark and colored', def: 'Longitudinal melanonychia: pigment made in the matrix.' },
  foldpig: { name: 'Pigment on the nail fold', g: 'Dark and colored', def: 'Hutchinson sign. In adults it points to melanoma until shown otherwise.' },
  blood: { name: 'Purple-black blob', g: 'Dark and colored', def: 'Blood under the plate: round edges, no line to the base, moves out with growth.' },
  spot: { name: 'Blue-red spot, pinpoint pain', g: 'Dark and colored', def: 'Glomus tumor: exquisite pain on pressing one point and in the cold.' },
  yellow: { name: 'Yellow, thick, curved, no cuticle', g: 'Folds and shape', def: 'Yellow nail: growth nearly stops in all nails.' },
  foldswell: { name: 'Swollen, tender nail fold', g: 'Folds and shape', def: 'Paronychia: acute with pus, or chronic over 6 weeks with a lost cuticle.' },
  spoon: { name: 'Spoon shape', g: 'Folds and shape', def: 'Koilonychia: a drop of water would stay on the plate.' },
  pincer: { name: 'Edges rolled in', g: 'Folds and shape', def: 'Pincer nail: the curve tightens toward the tip and pinches the bed.' },
};
export interface NailDx { id: string; name: string; w: Partial<Record<NailSign, number>>; test: string; act: string; src: string[] }
export const NAIL_DX: NailDx[] = [
  { id: 'pso', name: 'Nail psoriasis', w: { pits: 3, oil: 5, lift: 2, thick: 2, splinter: 1, crumb: -1, pteryg: -3 }, test: 'Look at scalp, navel, elbows and joints. Clip the nail for fungus before treating.', act: 'Few nails: steroid with vitamin D analogue, or triamcinolone into the fold. Many nails or joints: systemic treatment.', src: ['hn-nail25'] },
  { id: 'fun', name: 'Onychomycosis', w: { crumb: 5, thick: 2, lift: 2, yellow: 1, pits: -2, oil: -3 }, test: 'KOH, culture, PCR or PAS on clippings. Prove it before months of tablets.', act: 'See [[tinea]] for drugs and cure rates.', src: ['hn-nail12'] },
  { id: 'lp', name: 'Nail lichen planus', w: { ridge: 4, pteryg: 6, lift: 1, rough: 1, oil: -2 }, test: 'Look in the mouth and at the wrists. Matrix biopsy if the skin is clear.', act: 'Treat before it scars: triamcinolone 2.5 to 10 mg/mL into the matrix every 4 to 5 weeks; intramuscular 0.5 to 1 mg/kg monthly if more than 3 nails or severe.', src: ['hn-nlp20'] },
  { id: 'trach', name: 'Trachyonychia', w: { rough: 5, ridge: 1, pits: 1 }, test: 'Look for alopecia areata, psoriasis, lichen planus and eczema.', act: 'Harmless and slowly improves in children. Emollient and time.', src: ['hn-pednail'] },
  { id: 'aa', name: 'Alopecia areata of the nails', w: { pits: 2, rough: 2, groove: 1, oil: -3 }, test: 'Part the hair and look for round patches.', act: 'A sign of a more severe course; treat the hair disease.', src: ['hn-ped17'] },
  { id: 'stop', name: 'Past illness, drug or injury', w: { groove: 5, shed: 5, pits: -1 }, test: 'Measure from the fold and date it (next tool). Ask about fever, hand, foot and mouth disease, chemotherapy.', act: 'Nothing to treat: it grows out.', src: ['hn-beaucmaj', 'hn-pednail'] },
  { id: 'iron', name: 'Iron deficiency', w: { spoon: 5, ridge: 1 }, test: 'Ferritin and blood count. In a toddler with normal iron it is a normal variant.', act: 'Replace iron and find the loss.', src: ['hn-nail04'] },
  { id: 'liver', name: 'Terry nail: liver disease, heart failure, diabetes, age', w: { terry: 6 }, test: 'Liver panel, albumin, glucose; examine for heart failure.', act: 'Treat the cause.', src: ['hn-nail04'] },
  { id: 'kidney', name: 'Half-and-half nail: kidney failure', w: { half: 6 }, test: 'Creatinine and urinalysis.', act: 'Treat the kidney disease.', src: ['hn-nail04'] },
  { id: 'alb', name: 'Low albumin', w: { muehrcke: 6 }, test: 'Albumin (lines appear below 2 g/dL [20 g/L]) and urine protein.', act: 'They clear when albumin rises.', src: ['hn-nail04'] },
  { id: 'mees', name: 'Mees line: poison, chemotherapy or severe illness', w: { mees: 6 }, test: 'Date it. Ask about chemotherapy; urine arsenic if the story fits.', act: 'Treat the cause; the line grows out.', src: ['hn-nail04'] },
  { id: 'mel', name: 'Nail melanoma', w: { band: 2, foldpig: 6, blood: -1 }, test: 'Dermatoscopy, then matrix biopsy. Use the band tool below.', act: 'Refer within days. See [[melanoma]].', src: ['hn-nail25', 'hn-lm23'] },
  { id: 'eth', name: 'Benign pigment band', w: { band: 3, foldpig: -2 }, test: 'Several nails, thin even bands, no change: photograph.', act: 'Watch. Common in dark skin and more so with age.', src: ['hn-lmcutis'] },
  { id: 'hem', name: 'Subungual hematoma', w: { blood: 6, lift: 1 }, test: 'Film if the injury was more than minor.', act: 'Painful, under 1 to 2 days old, plate and folds intact: burn or drill a hole.', src: ['hn-msdtreph', 'hn-finger25'] },
  { id: 'glo', name: 'Glomus tumor', w: { spot: 6, ridge: 1 }, test: 'Press with a pinhead (Love), then inflate a cuff: the pain stops (Hildreth). MRI.', act: 'Complete excision cures.', src: ['hn-glomus'] },
  { id: 'par', name: 'Paronychia', w: { foldswell: 6, groove: 1 }, test: 'Feel for pus. Ask about wet work, thumb sucking, retinoids and cancer drugs.', act: 'Acute: warm soaks, topical antibiotic, drain pus. Chronic: keep dry, topical steroid or tacrolimus, no antifungal.', src: ['hn-paron17'] },
  { id: 'yns', name: 'Yellow nail syndrome', w: { yellow: 6, crumb: -2 }, test: 'Ask about cough and leg swelling. Chest film for effusion and bronchiectasis.', act: 'Treat the lungs and lymphedema.', src: ['hn-nail04'] },
  { id: 'sbe', name: 'Splinters: trauma first, endocarditis if ill', w: { splinter: 4 }, test: 'Fever or murmur: blood cultures and echocardiogram.', act: 'Alone at the tip in a well person: no work-up.', src: ['hn-nail12', 'hn-nail04'] },
  { id: 'pin', name: 'Pincer or ingrown nail', w: { pincer: 6, foldswell: 1 }, test: 'Look at shoes and for fungus and psoriasis.', act: 'Cotton under the edge, tape, soaks. If it fails: partial avulsion with phenol.', src: ['hn-ingrown19'] },
  { id: 'trauma', name: 'Trauma or wet work', w: { lift: 3, splinter: 1, oil: -2 }, test: 'Ask about long nails, gels, nail tools and running shoes. Think of thyroid disease if many nails lift.', act: 'Cut the lifted plate short, keep dry, gloves.', src: ['hn-nail04'] },
];
export function rankNail(on: NailSign[]) {
  return NAIL_DX.map((d) => ({ d, score: on.reduce((s, f) => s + (d.w[f] ?? 0), 0), why: on.filter((f) => (d.w[f] ?? 0) > 0) })).filter((r) => r.score > 0).sort((a, b) => b.score - a.score);
}
export function clubbing(angle: number, ratio: number) {
  const a = angle > 180, r = ratio > 1;
  return a && r ? { tone: 'stop' as Tone4, title: 'Clubbed: angle over 180° and depth ratio over 1.0' } : a || r ? { tone: 'warn' as Tone4, title: a ? 'Angle over 180°, ratio normal: check again' : 'Ratio over 1.0, angle normal: early or borderline' } : { tone: 'ok' as Tone4, title: 'Not clubbed' };
}

/* ───────────── melanonychia ───────────── */
export interface BandIn { child: boolean; age: number; mm: number; irregular: boolean; growing: boolean; fold: boolean; dystrophy: boolean; nails: 'one' | 'many'; digit: 'thumb' | 'hallux' | 'other'; history: boolean; dark: boolean }
export function bandAdvice(i: BandIn): { tone: Tone4; title: string; action: string; major: string[]; minor: string[]; calm: string[] } {
  const major: string[] = [], minor: string[] = [], calm: string[] = [];
  if (i.fold) major.push('Extension: pigment on the fold (Hutchinson sign)');
  if (i.growing) major.push('Change: wider, darker or wider at the base than at the tip');
  if (i.dystrophy) major.push('Plate splits, bleeds or thins over the band');
  if (i.mm > 6) major.push('Band wider than 6 mm'); else if (i.mm > 3) minor.push('Band wider than 3 mm'); else calm.push('Band of 3 mm or less');
  if (i.irregular) minor.push('Border: blurred, or lines of uneven color and spacing'); else calm.push('Even color and parallel lines');
  if (!i.child && i.age >= 40 && i.age <= 70) minor.push('Age in the peak decades (5th to 7th)');
  if (i.nails === 'one') { if (i.digit !== 'other') minor.push(`Single ${i.digit === 'thumb' ? 'thumb' : 'great toe'}: the usual digit`); else if (!i.child) minor.push('Single nail in an adult'); } else calm.push('Several nails share the change');
  if (i.history) minor.push('Family or personal history of melanoma');
  if (i.dark) calm.push('Dark skin: bands are common, so stability matters more than presence');
  if (i.child) {
    if (major.length >= 2 && (i.dystrophy || i.growing)) return { tone: 'warn', title: 'Child: early visit to a pediatric dermatologist', action: 'In children, width, irregular lines and even pigment on the fold are common in benign bands. Photograph, dermatoscopy, repeat. Biopsy is an expert decision, and a shave (tangential) technique spares the nail.', major, minor, calm };
    return { tone: major.length ? 'info' : 'ok', title: 'Child: photograph and follow', action: 'Three in four bands in children come from benign nests of pigment cells, the rest from activation. Measure, photograph with the dermatoscope, and see again. Avoid routine biopsy.', major, minor, calm };
  }
  if (major.length) return { tone: 'stop', title: 'Matrix biopsy', action: 'One strong sign is enough in an adult. Refer within days. The sample must come from the matrix, where the pigment is made: a clipping or a bed biopsy can miss it.', major, minor, calm };
  if (minor.length >= 2) return { tone: 'warn', title: 'Dermatoscopy by a specialist soon', action: 'Two or more weaker signs. Dermatoscopy decides between biopsy and photographs. If doubt stays, biopsy.', major, minor, calm };
  return { tone: 'ok', title: 'Photograph, measure, look again', action: 'Write down the width in mm at the base and the tip. Ask the patient to return if it widens, darkens, splits or reaches the skin.', major, minor, calm };
}

export const TESTS: SelfTest[] = [
  ['SALT top 50, back 25, left 10, right 20', salt({ top: 50, back: 25, left: 10, right: 20 }), 31.4, 0.001],
  ['SALT all gone', salt({ top: 100, back: 100, left: 100, right: 100 }), 100, 0.001],
  ['SALT 20 is limited', saltBand(20).level, 1, 0],
  ['SALT 95 is very severe', saltBand(95).level, 4, 0],
  ['Telogen share 36, 0.5, 3 months', telogenShare(36, 0.5, 3), 7.595, 0.01],
  ['Shed per day of 100000 hairs', shedPerDay(100000, 36, 0.5, 3), 83.17, 0.05],
  ['Beau groove 6.94 mm on a finger: 2 months of growth in weeks', beauDate(6.94, 'finger').grown, 8.697, 0.01],
  ['Beau groove 5 mm on a toe, months', monthsToGrowOut(5, 'toe'), 3.086, 0.01],
  ['Great toenail of 20 mm grows out, months', monthsToGrowOut(20, 'toe'), 12.35, 0.01],
  ['Minoxidil 5% 1 mL twice a day, mg', minoxidilMg(5, 1, 2), 100, 0.001],
  ['Minoxidil 1.25 mg of a 5% solution, mL', minoxidilMl(1.25, 5), 0.025, 0.0001],
  ['Triamcinolone for 12 cm2 at 5 mg/mL, mg', injectPlan(12, 5).mg, 6, 0.001],
  ['Triamcinolone cap at 3 mL', injectPlan(50, 5).ml, 3, 0.001],
  ['Fever sheds about 3.5 months later', peak(simulate({ event: 'fever', size: 20, pattern: false, minox: false, minoxAt: 6 }).shed).month - EVENT_MONTH, 3.4, 0.9],
  ['Clubbing needs more than 180 degrees', clubbing(180, 1).tone === 'ok' ? 1 : 0, 1, 0],
];
