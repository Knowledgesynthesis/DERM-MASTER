/* eslint-disable react-refresh/only-export-components */
import { useState, type KeyboardEvent, type ReactElement } from 'react';
import { RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { SkinSection } from '@/components/skin/Section';
import type { Age } from '@/lib/body';
import { TONES, blob, clampTone, lesionColor, mix, rng, scatter, type Hue } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  AREA_TEXT, CURVE_WEEKS, DIPSOC, DLQI, DRUGS, PASI_DEMO, PASI_REGIONS, PEST, PSQ_CLUES, areaBand, bsa, caspar, clamp, curveAt, dipsocCall, dlqiBand, doseWeeks, drug, improvement, ipc, kidCase, pasi, pasiGoal,
  pestScore, pickRank, psqRank, regionPasi, roseaDay, roseaPlan, sevBsa, sevDlqi, sevPasi, splitter, thin, treePatches, weekTo,
  type Caspar, type NodeId, type PasiIn, type PasiRegion, type PasiSet, type PickIn, type PsqId, type RoseaAsk, type Sev,
} from '@/lib/clinical/ps';

const RED = 'hsl(350 72% 48%)', GREEN = 'hsl(150 60% 36%)', AMBER = 'hsl(38 92% 42%)', VIOLET = 'hsl(275 55% 52%)', BLUE = 'hsl(212 75% 50%)';
const SEV: Record<Sev, string> = { mild: GREEN, moderate: AMBER, severe: RED };

function Presets<T>({ items, onPick, on }: { items: { l: string; v: T }[]; onPick: (v: T, l: string) => void; on?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v, p.l)} className={cn('rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5', on === p.l && 'border-primary bg-primary/10')}>{p.l}</button>)}
    </div>
  );
}
const pressable = (fn: () => void) => ({ role: 'button', tabIndex: 0, onClick: fn, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });
const useTone = () => clampTone(useProgress((s) => s.tone));
/** Erythema as the reader's tone shows it: red on light skin, violet to brown on dark skin. */
const ery = (T: number): Hue => (T <= 2 ? 'red' : 'violet');
const eryWord = (T: number) => ['pink to red', 'red', 'deep red', 'red-brown to violet', 'violet-brown', 'violet to dark brown'][T];

/* ───────────── a plaque drawn from its three signs ───────────── */
function PlaqueArt({ cx, cy, r, sign, aspect = 1.2, seed = 4 }: { cx: number; cy: number; r: number; sign: Omit<PasiIn, 'area'>; aspect?: number; seed?: number }) {
  const T = useTone(); const t = TONES[T]; const { e, i, d } = sign;
  if (r < 1.5 || e + i + d < 0.15) return null;
  const col = lesionColor(T, ery(T), clamp(0.12 + e * 0.2, 0.08, 0.92)); const out = blob(cx, cy, r, 0.22, seed, aspect);
  const R = rng(seed + 77); const n = Math.round(d * r * 0.42); const flakes = Array.from({ length: n }, () => { const a = R() * 6.283, q = Math.sqrt(R()) * 0.84; return { x: cx + Math.cos(a) * r * q * aspect, y: cy + Math.sin(a) * r * q, s: (1.3 + d * 0.75) * (0.6 + R() * 0.9), k: Math.floor(R() * 900) }; });
  return (
    <g>
      {i > 0.2 && <path d={blob(cx + i * 1.1, cy + i * 1.7, r * 1.02, 0.22, seed, aspect)} fill="#000" opacity={0.08 + i * 0.045} />}
      <path d={out} fill={col} opacity={clamp(0.35 + e * 0.17, 0.35, 0.97)} />
      {i > 0.2 && <><path d={out} fill="none" stroke={mix(col, '#000000', 0.25)} strokeWidth={0.6 + i * 0.35} opacity={0.7} /><path d={blob(cx - 0.6 - i * 0.35, cy - 0.6 - i * 0.45, r * 0.97, 0.22, seed, aspect)} fill="none" stroke="#fff" strokeWidth={0.5 + i * 0.4} opacity={0.12 + i * 0.05} /></>}
      {flakes.map((f, k) => <path key={k} d={blob(f.x, f.y, f.s, 0.7, f.k, 1.35, 7)} fill={t.scale} stroke={mix(t.scale, t.line, 0.4)} strokeWidth={0.3} opacity={0.62 + 0.08 * d} />)}
    </g>
  );
}

/* ───────────── 1. pasi-lab ───────────── */
const SIGN: { k: 'e' | 'i' | 'd'; l: string; g: string[] }[] = [
  { k: 'e', l: 'Erythema', g: ['none', 'faint', 'clear', 'strong', 'very deep'] },
  { k: 'i', l: 'Thickness', g: ['flat', 'just felt', 'raised edge', 'thick', 'very thick'] },
  { k: 'd', l: 'Scale', g: ['none', 'fine, partial', 'over most of it', 'coarse, nearly all', 'thick, all of it'] },
];
const one = (e: number, i: number, d: number, area: number): PasiIn => ({ e, i, d, area });
const PASI_CASES: { l: string; v: { s: PasiSet; q: number; special: boolean; failed: boolean; pct: number } }[] = [
  { l: 'Elbows, knees, trunk', v: { s: PASI_DEMO, q: 14, special: false, failed: true, pct: 0 } },
  { l: 'Scalp and nails, small area', v: { s: { head: one(3, 3, 3, 12), arms: one(1, 1, 1, 2), trunk: one(0, 0, 0, 0), legs: one(0, 0, 0, 0) }, q: 16, special: true, failed: false, pct: 0 } },
  { l: 'Girl, 9, after a sore throat', v: { s: { head: one(1, 1, 1, 5), arms: one(2, 1, 1, 12), trunk: one(2, 1, 1, 25), legs: one(2, 1, 1, 12) }, q: 6, special: false, failed: false, pct: 0 } },
  { l: '90% better', v: { s: PASI_DEMO, q: 3, special: false, failed: true, pct: 90 } },
];
const MAPR: Record<PasiRegion, string[]> = {
  head: ['scalp', 'scalpB', 'forehead', 'cheeks', 'midface', 'chin', 'neck', 'nape'], arms: ['armF', 'antecubital', 'forearmF', 'wrist', 'palm', 'armB', 'elbow', 'forearmB', 'handB'],
  trunk: ['chest', 'abdomen', 'groin', 'axilla', 'upperBack', 'lowerBack'], legs: ['buttocks', 'thighF', 'knee', 'shin', 'ankle', 'foot', 'thighB', 'popliteal', 'calf', 'sole'],
};
function PasiLab() {
  const [c, setC] = useState(PASI_CASES[0].v); const [name, setName] = useState(PASI_CASES[0].l); const [reg, setReg] = useState<PasiRegion>('legs'); const T = useTone();
  const cur = c.s[reg]; const base = pasi(c.s); const b0 = bsa(c.s); const shown = thin(cur, c.pct); const set = (p: Partial<PasiIn>) => { setC((x) => ({ ...x, s: { ...x.s, [reg]: { ...x.s[reg], ...p } } })); setName(''); };
  const after = pasiGoal(base, c.pct); const bNow = Math.round(b0 * Math.sqrt(1 - c.pct / 100) * 10) / 10; const plan = ipc(b0, c.special, c.failed);
  const marks: Record<string, number> = {}; PASI_REGIONS.forEach((q) => { const z = thin(c.s[q.id], c.pct); if (z.area > 0.4) MAPR[q.id].forEach((m) => { marks[m] = clamp(z.area / 100, 0.05, 1); }); });
  const R = PASI_REGIONS.find((q) => q.id === reg) ?? PASI_REGIONS[0]; const pr = regionPasi(cur, R.w);
  return (
    <Frame id="pasi-lab" title="Score a patient: PASI, BSA, DLQI" sub="Pick a body region, set three signs and the area. The plaque, the skin and the total follow." src={['ps-dermnetpasi', 'ps-dlqi', 'ps-ipc', 'ps-jamabands', 'ps-npftarget']}>
      <Presets items={PASI_CASES} on={name} onPick={(v, l) => { setC(v); setName(l); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Region" value={reg} onChange={setReg} options={PASI_REGIONS.map((q) => ({ v: q.id, l: `${q.name} ×${q.w}` }))} />
          <p className="text-xs text-muted-foreground">{R.name}: {R.parts}.</p>
          {SIGN.map((s) => <Slider key={s.k} label={`${s.l}: ${s.g[cur[s.k]]}`} value={cur[s.k]} min={0} max={4} onChange={(v) => set({ [s.k]: v })} />)}
          <Slider label="Share of this region that is covered" value={cur.area} min={0} max={100} unit="%" onChange={(v) => set({ area: v })} hint={`Area score ${areaBand(cur.area)} (${AREA_TEXT[areaBand(cur.area)]}). The patient's palm with fingers is about 1% of the whole body.`} />
          <div className="rounded-xl bg-muted/60 p-3 text-sm tabular-nums"><b>{R.name}:</b> {R.w} × ({cur.e} + {cur.i} + {cur.d}) × {areaBand(cur.area)} = <b>{pr.toFixed(1)}</b><div className="mt-1 text-xs text-muted-foreground">{PASI_REGIONS.map((q) => `${q.name.toLowerCase()} ${regionPasi(c.s[q.id], q.w).toFixed(1)}`).join(' + ')} = {base.toFixed(1)}</div></div>
          <Slider label="Treatment response" value={c.pct} min={0} max={100} step={5} unit="%" accent={GREEN} onChange={(v) => { setC((x) => ({ ...x, pct: v })); setName(''); }} hint="PASI 75, 90 and 100 mean the score fell by 75, 90 and 100%." />
          <div className="flex flex-wrap gap-1.5">{[0, 75, 90, 100].map((p) => <Button key={p} variant="outline" onClick={() => { setC((x) => ({ ...x, pct: p })); setName(''); }}>{p === 0 ? 'Before' : `PASI ${p}`}</Button>)}</div>
        </div>
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={[]} mm={80} title={`Plaque in the region ${R.name.toLowerCase()}: erythema ${cur.e}, thickness ${cur.i}, scale ${cur.d}, after ${c.pct}% improvement, on ${TONES[T].name} skin`}>
            {c.pct >= 60 && cur.area > 0 && <path d={blob(118, 74, 46, 0.22, 4, 1.35)} fill={lesionColor(T, T > 2 ? 'gray' : 'brown', 0.2)} opacity={0.5} />}
            <PlaqueArt cx={118} cy={74} r={cur.area > 0 ? 46 * (0.35 + 0.65 * Math.sqrt(1 - c.pct / 100)) * (c.pct >= 100 ? 0 : 1) : 0} aspect={1.35} sign={shown} />
          </SkinPatch>
          <p className="text-xs text-muted-foreground">Erythema on this tone looks {eryWord(T)}{T > 2 ? '; scale looks gray. Redness is easy to underrate here, so press, feel the edge and compare with the skin beside it' : ', scale silvery white'}.{c.pct >= 60 && ` The flat ${T > 2 ? 'gray-brown' : 'brown'} mark left behind is pigment, not active disease: do not score it.`}</p>
          <SkinSection title={`Skin under the plaque after ${c.pct}% improvement`} epidermis={1 + shown.i * 0.27} rete={1 + shown.i * 0.33} corneum={1 + shown.d * 0.6} parakeratosis={shown.d > 0.8} infiltrate={shown.e > 0.8 ? 'perivascular' : 'none'} dilated={shown.e > 1.4} labels={false} />
          <BodyMap marks={marks} hue={ery(T)} title="How much of each region is covered; darker means more. Tap a region to score it." onPick={(id) => { const f = PASI_REGIONS.find((q) => MAPR[q.id].includes(id)); if (f) setReg(f.id); }} chosen={MAPR[reg]} className="max-w-[240px]" />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="PASI (0 to 72)" value={c.pct ? `${base.toFixed(1)} → ${after.toFixed(1)}` : base.toFixed(1)} tone={SEV[sevPasi(c.pct ? after : base)]} />
        <Stat label="Body surface" value={c.pct ? `${b0}% → ${bNow}%` : `${b0}%`} tone={SEV[sevBsa(c.pct ? bNow : b0)]} />
        <Stat label="PASI 75 goal" value={pasiGoal(base, 75).toFixed(1)} tone={BLUE} />
        <Stat label="PASI 90 goal" value={pasiGoal(base, 90).toFixed(1)} tone={BLUE} />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Slider label="DLQI: harm to daily life" value={c.q} min={0} max={30} onChange={(v) => { setC((x) => ({ ...x, q: v })); setName(''); }} hint={`Band: ${DLQI[dlqiBand(c.q)]}.`} />
        <Toggle label="Special site" hint="scalp, face, palms, soles, nails, genitals, folds" on={c.special} onChange={(v) => { setC((x) => ({ ...x, special: v })); setName(''); }} />
        <Toggle label="Topical treatment failed" on={c.failed} onChange={(v) => { setC((x) => ({ ...x, failed: v })); setName(''); }} />
      </div>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[320px] text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1">Definition</th><th>Before treatment</th></tr></thead><tbody>
        <tr className="border-t"><td className="py-1.5">By area: under 3, 3 to 10, over 10%</td><td className="font-semibold" style={{ color: SEV[sevBsa(b0)] }}>{sevBsa(b0)}</td></tr>
        <tr className="border-t"><td className="py-1.5">By PASI: under 3, 3 to 9.9, 10 and up</td><td className="font-semibold" style={{ color: SEV[sevPasi(base)] }}>{sevPasi(base)}</td></tr>
        <tr className="border-t"><td className="py-1.5">By DLQI: under 6, 6 to 10, over 10</td><td className="font-semibold" style={{ color: SEV[sevDlqi(c.q)] }}>{sevDlqi(c.q)}</td></tr>
      </tbody></table></div>
      <div className="mt-3"><Verdict tone={plan.systemic ? 'warn' : 'ok'} title={plan.systemic ? 'Candidate for systemic treatment or light' : base === 0 ? 'Clear skin' : 'Candidate for topical treatment'}>
        {plan.systemic ? `Because ${plan.why.join(', and ')}. One reason is enough (International Psoriasis Council).` : 'Area 10% or less, no special site, topicals not failed. Recheck at 3 months.'} {c.pct > 0 && (bNow <= 1 ? `After treatment about ${bNow}% is left: at the 3-month target of 1% or less.` : bNow <= 3 || improvement(b0, bNow) >= 75 ? `After treatment about ${bNow}% is left: acceptable at 3 months, the target is 1% or less.` : `After treatment about ${bNow}% is left: above 3%, so change the plan at 3 months.`)}
      </Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground">The before-and-after picture splits the improvement evenly between area and signs. Real patients clear unevenly: lower legs come last.</p>
    </Frame>
  );
}

/* ───────────── 2. psoriasis-forms ───────────── */
type FormId = 'plaque' | 'guttate' | 'inverse' | 'scalp' | 'nail' | 'palmoplantar' | 'gpp' | 'erythroderma' | 'sebo' | 'napkin';
interface Form { id: FormId; name: string; age: Age; marks: string[]; m?: number; mm: number; light: string; dark: string; clue: string; trap: string; next: string }
const FORMS: Form[] = [
  { id: 'plaque', name: 'Plaque', age: 'adult', marks: ['elbow', 'knee', 'scalp', 'scalpB', 'lowerBack', 'shin'], mm: 90, light: 'Red plaque, sharp edge, silvery scale.', dark: 'Violet to dark brown plaque with gray scale; leaves dark or pale marks for months.', clue: 'About 90% of psoriasis. Both sides alike. Lift the scale: fine bleeding points (Auspitz).', trap: 'A single ring-like plaque: scrape for KOH before you call it psoriasis.', next: 'Look at scalp, navel, gluteal cleft and nails. Ask the five joint questions.' },
  { id: 'guttate', name: 'Guttate', age: 'child', marks: ['chest', 'abdomen', 'upperBack', 'lowerBack', 'armF', 'armB', 'thighF', 'thighB'], m: 0.45, mm: 90, light: 'Many pink to red drops of 2 to 10 mm, fine scale.', dark: 'Violet-brown drops with gray scale; on very dark skin, darker spots you feel better than you see.', clue: 'A child or teenager, 1 to 3 weeks after a strep throat or perianal strep.', trap: 'Pityriasis rosea has a herald patch and a collar of scale. Secondary syphilis has palms and soles.', next: 'Throat or perianal swab if there are signs. Treat strep because it is strep: it is unproven that this shortens the rash. About one third later get plaques.' },
  { id: 'inverse', name: 'Inverse (folds)', age: 'adult', marks: ['axilla', 'groin', 'antecubital', 'popliteal'], mm: 90, light: 'Shiny, smooth, beefy red, sharp edge, no scale.', dark: 'Shiny violet or deep brown, sharp edge, no scale.', clue: 'Armpits, groin, under breasts, gluteal cleft, navel, elbow creases. 3 to 7% of patients.', trap: 'Moisture washes the scale off. Candida has satellites; erythrasma glows coral under a Wood lamp.', next: 'KOH first. Low-potency steroid, tacrolimus or roflumilast cream, not a superpotent steroid.' },
  { id: 'scalp', name: 'Scalp', age: 'adult', marks: ['scalp', 'scalpB', 'nape'], mm: 80, light: 'Thick white plates that cross the hairline.', dark: 'Gray plates, violet to brown rim at the hairline.', clue: 'The hairline and the skin behind the ears. Often the first site.', trap: 'A child with scaly patches AND broken hairs or nodes has tinea capitis until culture says no.', next: 'Steroid solution or foam. For coily or braided hair, wash weekly and use an oil, lotion or foam in between.' },
  { id: 'nail', name: 'Nails', age: 'adult', marks: ['handB', 'foot'], mm: 20, light: 'Pits, salmon oil spots, lifting with a red rim, crumbling.', dark: 'Same pits; oil spots read tan to brown, and the rim is violet-brown.', clue: 'Over half of patients at some time. In 5 to 10% nails are the only sign.', trap: 'Nail fungus looks the same and can live in a psoriatic nail: clip and test before terbinafine.', next: 'Screen for arthritis: nail disease marks the patients at risk.' },
  { id: 'palmoplantar', name: 'Palms and soles', age: 'adult', marks: ['palm', 'sole'], mm: 70, light: 'Thick, cracked, scaly plaques, sometimes yellow pustules.', dark: 'Thick gray-white scale on violet-brown, painful cracks, brown dots where pustules dried.', clue: 'Small area, large handicap. The pustular type is mostly women who smoke.', trap: 'Hand eczema, tinea manuum and syphilis. One hand and two feet means fungus.', next: 'Superpotent steroid under a glove, light, then systemic treatment. A special site by itself justifies that step.' },
  { id: 'gpp', name: 'Generalized pustular', age: 'adult', marks: ['chest', 'abdomen', 'axilla', 'groin', 'upperBack', 'lowerBack', 'thighF', 'armF'], m: 0.9, mm: 60, light: 'Sheets of pinhead pustules on fiery red skin, joining into lakes.', dark: 'Yellow-white lakes of pus on dusky violet or brown skin.', clue: 'Fever, high white count, low calcium. Often after a systemic steroid is stopped, or with an IL36RN variant.', trap: 'AGEP starts 1 to 4 days after a drug and ends within two weeks. Send a culture; the pustules are sterile.', next: 'Admit. Spesolimab 900 mg by drip from 12 years and 40 kg.' },
  { id: 'erythroderma', name: 'Erythrodermic', age: 'adult', marks: ['scalp', 'forehead', 'cheeks', 'neck', 'chest', 'abdomen', 'groin', 'axilla', 'armF', 'antecubital', 'forearmF', 'wrist', 'palm', 'thighF', 'knee', 'shin', 'ankle', 'foot', 'scalpB', 'nape', 'upperBack', 'lowerBack', 'buttocks', 'armB', 'elbow', 'forearmB', 'handB', 'thighB', 'popliteal', 'calf', 'sole'], m: 0.85, mm: 90, light: 'Red, warm, scaling skin over more than 90% of the body.', dark: 'Dusky violet, gray or brown all over; look for scale, heat, swelling and shivering, not for red.', clue: 'Plaques lose their edge. Heat, water and protein are lost.', trap: 'Same picture from eczema, drugs, Sezary syndrome. Old plaques and nails point to psoriasis.', next: 'Admit: fluids, warmth, stop triggers, cyclosporine or infliximab act fast.' },
  { id: 'sebo', name: 'Sebopsoriasis', age: 'adult', marks: ['scalp', 'forehead', 'midface', 'chest', 'scalpB'], m: 0.6, mm: 70, light: 'Salmon patches with yellow-white scale on brows, folds beside the nose, chest.', dark: 'Pale or violet-brown patches with greasy scale, often ring-shaped on the face.', clue: 'Between seborrheic dermatitis and psoriasis. Nails, elbows or family history tip it.', trap: 'Repeated antifungal creams with half a response.', next: 'Low-potency steroid for days, then tacrolimus or roflumilast to hold it.' },
  { id: 'napkin', name: 'Napkin (infant)', age: 'infant', marks: ['groin', 'abdomen'], m: 0.85, mm: 80, light: 'One sheet of bright salmon-red, sharp edge, creases included, almost no scale.', dark: 'One sheet of violet or deep brown, sharp edge, creases included.', clue: 'The commonest form under 2 years. Look at the navel and scalp.', trap: 'Irritant rash spares the creases; candida has satellites; crusts and purple dots mean Langerhans cell histiocytosis.', next: 'Hydrocortisone 1 or 2.5% and a barrier for days, not weeks. It often does not itch and may fade by itself.' },
];
const boxA = { x: 6, y: 6, w: 228, h: 120 };
function FormArt({ f }: { f: FormId }) {
  const T = useTone(); const h = ery(T); const t = TONES[T];
  if (f === 'nail') return <NailArt pits oil lift />;
  if (f === 'plaque') return <SkinPatch lesions={[]} mm={90} title={`Two sharp-edged plaques with thick scale, ${TONES[T].name} skin`}><PlaqueArt cx={84} cy={72} r={42} aspect={1.35} sign={{ e: 3, i: 3, d: 3 }} /><PlaqueArt cx={190} cy={52} r={18} seed={9} sign={{ e: 3, i: 2, d: 2 }} /><PlaqueArt cx={186} cy={112} r={9} seed={12} sign={{ e: 3, i: 2, d: 2 }} /></SkinPatch>;
  if (f === 'guttate') return <SkinPatch mm={90} lesions={scatter(44, 31, boxA, 4, 10, 4).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, seed: p.seed, hue: h, s: 0.72, scale: 'fine', irr: 0.16 }))} title={`Many scaly drops of 3 to 8 mm, ${t.name} skin`} />;
  if (f === 'inverse' || f === 'napkin') return (
    <SkinPatch lesions={[{ k: 'plaque', x: 120, y: 78, r: 56, aspect: 1.65, hue: h, s: 0.8, irr: 0.14, seed: 6 }]} mm={f === 'napkin' ? 80 : 90} title={`Smooth shiny sheet with a sharp edge that fills the crease, ${t.name} skin`}>
      <path d="M10,96 Q120,58 230,96" fill="none" stroke={t.line} strokeWidth={5} opacity={0.55} /><path d="M10,94 Q120,55 230,94" fill="none" stroke="#fff" strokeWidth={1.4} opacity={0.35} /><ellipse cx={84} cy={58} rx={26} ry={6} fill="#fff" opacity={0.2} transform="rotate(-9 84 58)" /><ellipse cx={164} cy={112} rx={22} ry={5} fill="#fff" opacity={0.16} />
    </SkinPatch>);
  if (f === 'scalp') return <SkinPatch site="scalp" lesions={[]} mm={80} title={`Thick scale through hair that crosses the hairline, ${t.name} skin`}><rect x={0} y={112} width={240} height={48} fill={t.base} /><PlaqueArt cx={112} cy={92} r={46} aspect={1.7} seed={8} sign={{ e: 3, i: 3, d: 4 }} />{Array.from({ length: 46 }, (_, i) => <path key={i} d={`M${6 + ((i * 37) % 228)},${10 + ((i * 23) % 92)} l5,-12`} stroke="#1d1310" strokeWidth={0.9} />)}</SkinPatch>;
  if (f === 'palmoplantar') return <SkinPatch site="palm" mm={70} lesions={scatter(12, 52, { x: 30, y: 24, w: 180, h: 95 }, 2.2, 3.4, 5).map((p): Lesion => ({ k: 'pustule', x: p.x, y: p.y, r: p.r, seed: p.seed }))} title={`Thick cracked scale and a few pustules on the palm, ${t.name} skin`}><PlaqueArt cx={118} cy={76} r={50} aspect={1.6} seed={19} sign={{ e: 2.6, i: 2.6, d: 3 }} /><path d="M56,66 q22,12 44,4 M126,96 q20,-12 46,-2 M108,48 q14,10 30,6" stroke="#6e1f22" strokeWidth={1.8} fill="none" />{scatter(12, 52, { x: 30, y: 24, w: 180, h: 95 }, 2.2, 3.4, 5).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={i % 3 ? '#efe3a8' : '#7a4a1e'} stroke="#8b6b2c" strokeWidth={0.4} />)}</SkinPatch>;
  if (f === 'gpp') return <SkinPatch mm={60} lesions={[{ k: 'macule', x: 120, y: 74, r: 82, aspect: 1.5, hue: h, s: 0.8, irr: 0.2, seed: 4 }, ...scatter(110, 41, boxA, 2, 3.6, 1.2).map((p): Lesion => ({ k: 'pustule', x: p.x, y: p.y, r: p.r, seed: p.seed })), { k: 'pustule', x: 80, y: 66, r: 15, irr: 0.7, aspect: 1.5, seed: 3 }, { k: 'pustule', x: 158, y: 92, r: 12, irr: 0.7, aspect: 1.6, seed: 5 }]} title={`Sheets of pinhead pustules joining into lakes, ${t.name} skin`} />;
  if (f === 'erythroderma') return <SkinPatch mm={90} lesions={[]} title={`Diffuse erythema with sheets of scale and no normal skin left, ${t.name} skin`}><rect width={240} height={160} fill={lesionColor(T, h, 0.66)} />{Array.from({ length: 90 }, (_, i) => { const R = rng(i * 13 + 5); R(); return <path key={i} d={blob(R() * 240, R() * 150, 2 + R() * 4.5, 0.7, i, 1.4, 7)} fill={t.scale} opacity={0.55} />; })}</SkinPatch>;
  return <SkinPatch mm={70} lesions={[{ k: 'plaque', x: 88, y: 70, r: 38, aspect: 1.4, hue: h, s: 0.5, irr: 0.25, seed: 5, scale: 'greasy' }, { k: 'plaque', x: 186, y: 88, r: 22, aspect: 1.2, hue: h, s: 0.48, irr: 0.2, seed: 11, scale: 'greasy' }]} title={`Salmon patches with greasy scale, ${t.name} skin`} />;
}
/** One fingernail with the signs of nail disease switched on or off. */
function NailArt({ pits, oil, lift, ridges, pterygium }: { pits?: boolean; oil?: boolean; lift?: boolean; ridges?: boolean; pterygium?: boolean }) {
  const T = useTone(); const t = TONES[T]; const bed = mix('#e9a9a0', t.base, T > 3 ? 0.35 : 0.12); const R = rng(8);
  const names = [pits && 'pits', oil && 'oil spot', lift && 'lifted edge', ridges && 'ridges and thinning', pterygium && 'wing-shaped scar'].filter(Boolean).join(', ') || 'no change';
  return (
    <svg viewBox="0 0 240 160" className="h-auto w-full rounded-xl" role="img" aria-label={`Fingernail: ${names}`}>
      <title>{`Fingernail: ${names}`}</title>
      <rect width={240} height={160} fill="hsl(var(--muted))" /><path d="M58,160 L58,72 C58,18 182,18 182,72 L182,160 Z" fill={t.base} stroke={t.line} strokeWidth={1} />
      <path d="M78,128 C76,60 82,34 120,32 C158,34 164,60 162,128 C140,138 100,138 78,128 Z" fill={bed} stroke={t.line} strokeWidth={1} /><path d="M80,128 C96,114 144,114 160,128 C140,137 100,137 80,128 Z" fill="#f6e6df" opacity={0.75} />
      {lift && <path d="M84,58 C86,38 100,33 120,32 C140,33 154,38 156,58 C142,66 132,48 118,60 C104,70 96,52 84,58 Z" fill="#f4eedd" stroke={lesionColor(T, ery(T), 0.7)} strokeWidth={2} />}
      {oil && <path d={blob(138, 88, 12, 0.4, 6, 1.1)} fill={T > 2 ? '#b1754a' : '#d98a55'} opacity={0.75} />}
      {ridges && Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${86 + i * 8.5},126 Q${85 + i * 8.6},80 ${90 + i * 7.6},40`} stroke={mix(t.line, '#ffffff', 0.2)} strokeWidth={i % 3 ? 0.8 : 1.6} fill="none" opacity={0.8} />)}
      {pterygium && <path d="M104,134 C110,104 116,76 120,52 C124,76 130,104 136,134 Z" fill={mix(t.base, '#ffffff', 0.1)} stroke={t.line} strokeWidth={0.8} />}
      {pits && Array.from({ length: 24 }, (_, i) => <ellipse key={i} cx={90 + R() * 60} cy={50 + R() * 66} rx={1.6} ry={1.4} fill={mix(t.line, '#000000', 0.2)} opacity={0.8} />)}
      <path d="M78,128 C96,142 144,142 162,128" stroke={mix(t.base, t.line, 0.5)} strokeWidth={4} fill="none" />
    </svg>
  );
}
function PsoriasisForms() {
  const [i, setI] = useState(0); const [quiz, setQuiz] = useState(false); const [q, setQ] = useState(0); const [pick, setPick] = useState<FormId | null>(null); const [score, setScore] = useState({ ok: 0, n: 0 }); const T = useTone();
  const order = [3, 8, 1, 6, 9, 4, 2, 7, 0, 5]; const f = FORMS[quiz ? order[q % order.length] : i]; const hide = quiz && !pick;
  const opts = quiz ? [0, 3, 5, 8].map((k) => FORMS[(order[q % order.length] + k) % FORMS.length]).sort((a, b) => a.name.localeCompare(b.name)) : [];
  return (
    <Frame id="psoriasis-forms" title="Ten faces of one disease" sub="Choose a form: where it sits, how it looks on your chosen tone, and what it is mistaken for." src={['ps-forms19', 'ps-skinrev', 'ps-soc', 'ps-pedrev', 'ps-strepcoch', 'ps-spevigo']}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><ToneBar /><Button variant="outline" onClick={() => { setQuiz(!quiz); setPick(null); setScore({ ok: 0, n: 0 }); }}>{quiz ? 'Back to browsing' : 'Quiz me'}</Button></div>
      {!quiz && <div className="mb-3 flex flex-wrap gap-1.5">{FORMS.map((x, k) => <button key={x.id} type="button" aria-pressed={k === i} onClick={() => setI(k)} className={cn('rounded-full border px-3 py-1 text-sm transition', k === i ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted')}>{x.name}</button>)}</div>}
      <div className="grid gap-4 md:grid-cols-[1.25fr_1fr]">
        <div className="min-w-0 space-y-2"><FormArt f={f.id} /><p className="text-sm">{T > 2 ? <><b>On this tone:</b> {f.dark}</> : <><b>On this tone:</b> {f.light}</>}</p>{!hide && <p className="text-xs text-muted-foreground">{T > 2 ? <>On light skin: {f.light}</> : <>On dark skin: {f.dark}</>}</p>}</div>
        <div className="min-w-0"><BodyMap age={f.age} hue={ery(T)} marks={Object.fromEntries(f.marks.map((m) => [m, f.m ?? 0.7]))} title={hide ? 'Where the rash sits' : `${f.name}: usual places, ${f.age}`} className="max-w-[230px]" /></div>
      </div>
      {quiz && <div className="mt-3"><div className="mb-1 text-sm font-medium">Which form is it? <span className="text-muted-foreground">({score.ok} of {score.n} right)</span></div><div className="grid gap-2 sm:grid-cols-2">{opts.map((o) => <button key={o.id} type="button" disabled={!!pick} onClick={() => { setPick(o.id); setScore((s) => ({ ok: s.ok + (o.id === f.id ? 1 : 0), n: s.n + 1 })); }} className={cn('rounded-xl border p-2.5 text-left text-sm', pick && o.id === f.id && 'ring-2 ring-emerald-500', pick === o.id && o.id !== f.id && 'ring-2 ring-rose-500')}>{o.name}{pick && o.id === f.id ? ' (right answer)' : ''}</button>)}</div>{pick && <div className="mt-2 flex justify-end"><Button onClick={() => { setQ(q + 1); setPick(null); }}>Next</Button></div>}</div>}
      {!hide && <div className="mt-3 grid gap-2 sm:grid-cols-3"><Verdict tone="info" title="Clue">{f.clue}</Verdict><Verdict tone="stop" title="Trap">{f.trap}</Verdict><Verdict tone="ok" title="Next step">{f.next}</Verdict></div>}
    </Frame>
  );
}

/* ───────────── 3. ps-vs-ad ───────────── */
function PsVsAd() {
  const [seed, setSeed] = useState(4); const [guess, setGuess] = useState<'pso' | 'other' | null>(null); const [n, setN] = useState({ ok: 0, all: 0 }); const T = useTone();
  const k = kidCase(seed); const call = dipsocCall(k.on.length); const sharp = k.on.includes('sharp') || k.on.includes('ext'); const marks: Record<string, number> = {};
  k.on.forEach((id) => (DIPSOC.find((d) => d.id === id)?.regions ?? []).forEach((r) => { marks[r] = 0.75; })); if (!sharp) ['antecubital', 'popliteal', 'wrist'].forEach((r) => { marks[r] = 0.55; });
  const age: Age = k.age < 3 ? 'infant' : 'child';
  const go = (g: 'pso' | 'other') => { if (guess) return; setGuess(g); setN((x) => ({ ok: x.ok + ((g === 'pso') === k.pso ? 1 : 0), all: x.all + 1 })); };
  return (
    <Frame id="ps-vs-ad" title="Psoriasis or eczema? Children from a real study" sub="Each child is drawn from the frequencies in 170 children with psoriasis and 160 with other scaly rashes, 95% of them eczema." src={['ps-dipsoc', 'ps-itch']}>
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <SkinPatch mm={60} title={`${sharp ? 'Sharp-edged, thick, coarse scale' : 'Blurred edge, small papules, scratch marks'}, ${TONES[T].name} skin`} lesions={sharp ? [] : [{ k: 'macule', x: 118, y: 74, r: 48, aspect: 1.4, soft: true, hue: ery(T), s: 0.55, irr: 0.5, seed: seed + 2 }, ...scatter(34, seed + 5, { x: 30, y: 16, w: 180, h: 106 }, 1.4, 3, 2).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, seed: p.seed, hue: ery(T), s: 0.7 })), { k: 'excoriation', x: 100, y: 64, r: 17, rot: 24 }, { k: 'excoriation', x: 142, y: 86, r: 14, rot: 30, seed: 5 }]}>{sharp && <PlaqueArt cx={116} cy={74} r={40} aspect={1.4} seed={seed + 1} sign={{ e: 2.7, i: 2.2, d: 2.2 }} />}</SkinPatch>
          <BodyMap age={age} marks={marks} hue={ery(T)} title={`Child of ${k.age} years: where the rash sits`} className="max-w-[230px]" />
        </div>
        <div className="min-w-0 space-y-3">
          <p className="text-sm">A child of <b>{k.age}</b> with an itchy, scaly rash for months. You check seven signs:</p>
          <ul className="space-y-1 text-sm">{DIPSOC.map((d) => { const on = k.on.includes(d.id); return <li key={d.id} className={cn('flex gap-2 rounded-lg px-2 py-1', on ? 'bg-primary/10 font-medium' : 'text-muted-foreground')}><span className="w-8 shrink-0 font-bold">{on ? 'yes' : 'no'}</span><span className="min-w-0 flex-1">{d.label}</span>{guess && <span className="shrink-0 text-xs tabular-nums">LR {d.lr}</span>}</li>; })}</ul>
          {!guess ? <div className="grid grid-cols-2 gap-2"><Button onClick={() => go('pso')}>Psoriasis</Button><Button variant="outline" onClick={() => go('other')}>Eczema</Button></div> : (
            <>
              <Verdict tone={(guess === 'pso') === k.pso ? 'ok' : 'warn'} title={`${(guess === 'pso') === k.pso ? 'Right' : 'Not this time'}: this child has ${k.pso ? 'psoriasis' : 'eczema'}`}>
                {k.on.length} of 7 signs. {call === 'psoriasis' ? 'Four or more: 95.9% of children without psoriasis have fewer, so the label holds.' : call === 'likely' ? 'Two or more picks up 78.4% of psoriasis but is also present in 28.8% of the others.' : 'Fewer than two: psoriasis is less likely, but 21.6% of psoriasis hides here.'}
                {k.pso !== (k.on.length >= 2) && ' This child breaks the rule. Overlap is real: call it eczema-psoriasis overlap, treat, and look again in 3 months.'}
              </Verdict>
              <div className="flex items-center justify-between text-sm"><span>{n.ok} of {n.all} right</span><Button onClick={() => { setSeed(seed + 1); setGuess(null); }}><Shuffle className="h-4 w-4" /> Next child</Button></div>
            </>)}
        </div>
      </div>
      {guess && <div className="mt-4"><div className="mb-1 text-sm font-medium">How often each sign is present, percent</div><div className="space-y-1.5">{[...DIPSOC].sort((a, b) => b.lr - a.lr).map((d) => <div key={d.id} className="text-xs"><div className="flex justify-between gap-2"><span className="min-w-0">{d.label}</span><b className="shrink-0">LR {d.lr}</b></div><div className="mt-0.5 h-2 rounded bg-muted"><div className="h-2 rounded" style={{ width: `${d.ps}%`, background: VIOLET }} /></div><div className="mt-0.5 h-2 rounded bg-muted"><div className="h-2 rounded" style={{ width: `${d.no}%`, background: AMBER }} /></div></div>)}</div><p className="mt-2 text-xs text-muted-foreground"><span style={{ color: VIOLET }}>Upper bar: psoriasis.</span> <span style={{ color: AMBER }}>Lower bar: other rash.</span> The navel and the diaper crease weigh most. Itch is no divider: 60 to 90% of people with psoriasis itch.</p></div>}
    </Frame>
  );
}

/* ───────────── 4. joint-screen ───────────── */
function HandArt({ dact, dip, pits }: { dact: boolean; dip: boolean; pits: boolean }) {
  const T = useTone(); const t = TONES[T]; const hot = lesionColor(T, ery(T), 0.7);
  const F = [[62, 74, 46, 13, -10], [88, 58, 62, 14, -3], [114, 52, 68, 14, 1], [140, 62, 58, 13, 6]];
  return (
    <svg viewBox="0 0 220 210" className="mx-auto h-auto w-full max-w-[260px]" role="img" aria-label={`Hand chart: ${[dact && 'one whole finger swollen', dip && 'end joints swollen', pits && 'pitted nails'].filter(Boolean).join(', ') || 'no change'}`}>
      <title>{`Hand chart: ${[dact && 'one whole finger swollen', dip && 'end joints swollen', pits && 'pitted nails'].filter(Boolean).join(', ') || 'no change'}`}</title>
      <g fill={t.base} stroke={t.line} strokeWidth={1.2}>
        <rect x={56} y={112} width={98} height={78} rx={20} /><rect x={138} y={104} width={18} height={66} rx={9} transform="rotate(40 147 166)" />
        {F.map(([x, y, h, w, r], i) => { const sw = dact && i === 2; const W = sw ? w * 1.85 : w * 1.25; return <g key={i} transform={`rotate(${r} ${x} 122)`}><rect x={x - W / 2} y={y} width={W} height={h + 14} rx={W / 2} fill={sw ? mix(t.base, hot, 0.55) : t.base} /><rect x={x - 5} y={y + 3} width={10} height={12} rx={4} fill={mix('#e9a9a0', t.base, 0.2)} strokeWidth={0.7} />{pits && [0, 1, 2, 3].map((k) => <circle key={k} cx={x - 2.6 + (k % 2) * 5} cy={y + 6 + k * 2.1} r={0.8} fill={t.line} stroke="none" />)}{!sw && <><circle cx={x} cy={y + 22} r={dip ? 9.5 : 4.5} fill={dip ? mix(t.base, hot, 0.65) : 'none'} strokeWidth={dip ? 1.2 : 0.6} /><circle cx={x} cy={y + 42} r={4.8} fill="none" strokeWidth={0.6} /></>}</g>; })}
      </g>
      {dact && <text x={128} y={30} fontSize={11} textAnchor="middle" className="fill-current font-semibold">sausage finger</text>}
      {dip && !dact && <text x={104} y={30} fontSize={11} textAnchor="middle" className="fill-current font-semibold">end joints, beside the nail</text>}
      {dip && dact && <text x={60} y={48} fontSize={10} textAnchor="middle" className="fill-current">end joints</text>}
    </svg>
  );
}
function JointScreen() {
  const [a, setA] = useState([false, false, true, true, true]); const [dip, setDip] = useState(false);
  const [c, setC] = useState<Caspar>({ joint: true, current: true, past: false, family: false, nail: true, dactylitis: true, rfNeg: false, bone: false });
  const s = pestScore(a); const cs = caspar(c); const T = useTone(); const flip = (i: number) => { setA(a.map((v, k) => (k === i ? !v : v))); if (i === 2) setC({ ...c, nail: !a[2] }); if (i === 4) setC({ ...c, dactylitis: !a[4] }); };
  return (
    <Frame id="joint-screen" title="Five questions that save joints" sub="PEST: ask every patient with psoriasis at every visit. Then see what counts toward the diagnosis." src={['ps-pest', 'ps-pestfoot', 'ps-caspar', 'ps-aafp23']}>
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">{PEST.map((q, i) => <Toggle key={q} label={`${i + 1}. ${q}`} on={a[i]} onChange={() => flip(i)} />)}<Toggle label="Exam: end joints of the fingers swollen" hint="not a PEST item" on={dip} onChange={setDip} /></div>
        <div className="min-w-0">
          <HandArt dact={a[4]} dip={dip} pits={a[2]} />
          <svg viewBox="0 0 220 90" className="mx-auto h-auto w-full max-w-[260px]" role="img" aria-label={a[3] ? 'Foot from the side: heel tendon and sole attachments sore' : 'Foot from the side'}><title>{a[3] ? 'Foot from the side: heel tendon and sole attachments sore' : 'Foot from the side'}</title><path d="M62,4 L62,44 C48,52 46,72 58,78 L188,78 C202,76 200,64 186,60 C154,52 116,46 104,34 L104,4 Z" fill={TONES[T].base} stroke={TONES[T].line} strokeWidth={1.4} /><path d="M66,4 L62,50" stroke={TONES[T].line} strokeWidth={3} opacity={0.5} />{a[3] && <g fill={RED}><circle cx={57} cy={54} r={7} opacity={0.75} /><circle cx={68} cy={76} r={7} opacity={0.75} /></g>}<text x={164} y={24} fontSize={11} textAnchor="middle" className="fill-current">{a[3] ? 'enthesitis' : 'press the heel'}</text></svg>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-[auto_1fr] gap-3"><Stat label="PEST" value={`${s} / 5`} tone={s >= 3 ? RED : GREEN} /><Verdict tone={s >= 3 ? 'stop' : s > 0 || dip ? 'warn' : 'ok'} title={s >= 3 ? 'Refer to rheumatology now' : s > 0 || dip ? 'Below the cut-off: examine, and refer on any swollen joint' : 'No flag today: ask again at the next visit'}>{s >= 3 ? 'Three or more: sensitivity 0.92, specificity 0.78 in the study that built it (93 people examined).' : 'PEST misses pain in the spine. Add one question: back stiffness in the morning for over 30 minutes that eases with movement?'}</Verdict></div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="mb-2 font-semibold">The rheumatologist's rule (CASPAR)</div>
        <div className="grid gap-1.5 sm:grid-cols-2">{([['joint', 'Inflamed joint, spine or tendon insertion (must be there)'], ['current', 'Psoriasis now: 2 points'], ['past', 'Psoriasis in the past: 1'], ['family', 'Psoriasis in a close relative: 1'], ['nail', 'Nail pits or lifting: 1'], ['dactylitis', 'Dactylitis, now or before: 1'], ['rfNeg', 'Rheumatoid factor negative: 1'], ['bone', 'New bone beside a joint on X-ray: 1']] as [keyof Caspar, string][]).map(([k, l]) => <Toggle key={k} label={l} on={c[k]} onChange={(v) => setC({ ...c, [k]: v })} />)}</div>
        <p className="mt-2 text-sm" aria-live="polite"><b>{cs.pts} {cs.pts === 1 ? 'point' : 'points'}.</b> {cs.met ? 'Criteria met: joint disease plus 3 or more (sensitivity 91.4%, specificity 98.7%).' : c.joint ? 'Not met yet: 3 points needed.' : 'Not met: without an inflamed joint, spine or insertion the points do not count.'} Only the strongest of the three skin items counts.</p>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Up to 30% of adults with plaque psoriasis get arthritis, typically 10 to 11 years after the skin. Reports in children run from about 1% to 41%, so ask them too: limp, stiff mornings, one fat toe.</p>
    </Frame>
  );
}

/* ───────────── 5. ps-pathway ───────────── */
interface PNode { id: NodeId; x: number; y: number; w: number; label: string; what: string }
const PNODES: PNode[] = [
  { id: 'il1223', x: 8, y: 62, w: 62, label: 'IL-12/23', what: 'Ustekinumab binds p40, the part that IL-12 and IL-23 share.' },
  { id: 'il23', x: 98, y: 62, w: 48, label: 'IL-23', what: 'IL-23 keeps the Th17 cells alive. Blocking its own part (p19) or its receptor turns the tap off at the source.' },
  { id: 'tyk2', x: 176, y: 100, w: 52, label: 'TYK2', what: 'The switch inside the T cell that passes on the IL-23 signal. Deucravacitinib holds it in the off position.' },
  { id: 'il17', x: 176, y: 172, w: 52, label: 'IL-17', what: 'The messenger that tells keratinocytes to grow and to call neutrophils. Blocking it works fastest.' },
  { id: 'tnf', x: 60, y: 172, w: 48, label: 'TNF', what: 'Amplifies every step. The oldest target: joints, bowel and skin.' },
  { id: 'pde4', x: 60, y: 118, w: 48, label: 'PDE4', what: 'Breaks down cyclic AMP inside immune cells. Blocking it damps many signals a little.' },
  { id: 'il36', x: 262, y: 172, w: 52, label: 'IL-36', what: 'Made by the keratinocytes. It drives the pustular form, not the plaques.' },
];
/** How much of each later step is left when a node is blocked: for the drawing only. */
const LEFT: Record<NodeId, { th17: number; il17: number; skin: number }> = { il1223: { th17: 0.45, il17: 0.42, skin: 0.5 }, il23: { th17: 0.25, il17: 0.24, skin: 0.28 }, tyk2: { th17: 0.45, il17: 0.45, skin: 0.55 }, il17: { th17: 0.95, il17: 0.06, skin: 0.24 }, tnf: { th17: 0.6, il17: 0.55, skin: 0.52 }, pde4: { th17: 0.8, il17: 0.75, skin: 0.8 }, il36: { th17: 1, il17: 1, skin: 0.97 } };
function PsPathway() {
  const [id, setId] = useState('risankizumab'); const [on, setOn] = useState(true); const T = useTone(); const d = drug(id); const k = on ? LEFT[d.node] : { th17: 1, il17: 1, skin: 1 };
  const node = PNODES.find((n) => n.id === d.node) ?? PNODES[1]; const mates = DRUGS.filter((x) => x.node === d.node); const wk = doseWeeks(d); const p = d.p90;
  const arrow = (path: string, v: number, key: string) => <path key={key} d={path} fill="none" stroke={RED} strokeWidth={1 + 4 * v} strokeOpacity={0.2 + 0.7 * v} markerEnd="url(#ps-ar)" />;
  return (
    <Frame id="ps-pathway" title="Block a signal, clear the skin" sub="Tap a target in the cascade, choose a drug, and read its number, its calendar and its warnings." src={['ps-nma', 'ps-kdhe', 'ps-forms19', 'ps-ultimma', 'ps-eclipse', 'ps-resurface', 'ps-advance', 'ps-phoenix', 'ps-ixorar', 'ps-uncover', 'ps-erasure', 'ps-bevivid', 'ps-beradiant', 'ps-amagine', 'ps-voyage', 'ps-reveal', 'ps-soty', 'ps-poetyk', 'ps-esteem', 'ps-eff1']}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><ToneBar /><div className="w-full sm:w-56"><Toggle label={on ? 'Drug on' : 'No drug'} on={on} onChange={setOn} /></div></div>
      <div className="overflow-x-auto"><svg viewBox="0 0 360 262" className="h-auto w-full min-w-[320px]" role="group" aria-label={`Cytokine cascade of psoriasis${on ? `, blocked at ${node.label}` : ''}`}>
        <title>{`Cytokine cascade of psoriasis${on ? `, blocked at ${node.label}` : ''}`}</title>
        <defs><marker id="ps-ar" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10Z" fill={RED} /></marker></defs>
        <text x={74} y={12} fontSize={10} textAnchor="middle" className="fill-current text-muted-foreground">dendritic cell</text>
        <path d="M74,18 l9,8 14,-4 -5,12 12,7 -14,3 2,13 -13,-7 -10,8 -3,-12 -15,-1 10,-9 -9,-10 14,1z" fill={VIOLET} opacity={0.75} />
        {arrow('M66,50 L44,60', 1, 'a1')}{arrow('M84,50 L112,60', 1, 'a2')}{arrow('M146,74 L172,56', d.node === 'il23' && on ? 0.15 : d.node === 'il1223' && on ? 0.35 : 1, 'a3')}{arrow('M66,58 Q84,50 94,66', d.node === 'il1223' && on ? 0.2 : 0.5, 'a3b')}
        <circle cx={202} cy={46} r={26} fill={BLUE} opacity={0.25 + 0.6 * k.th17} /><text x={202} y={43} fontSize={10} fontWeight={700} textAnchor="middle" fill="#fff" stroke="#0008" strokeWidth={2} paintOrder="stroke">Th17</text><text x={202} y={55} fontSize={9} textAnchor="middle" fill="#fff" stroke="#0008" strokeWidth={2} paintOrder="stroke">T cell</text>
        {arrow('M202,74 L202,96', k.th17, 'a4')}{arrow('M202,122 L202,168', k.il17, 'a5')}{arrow('M202,196 L202,214', k.il17, 'a6')}{arrow('M84,196 L118,214', d.node === 'tnf' && on ? 0.1 : 0.55, 'a7')}{arrow('M84,140 L84,168', d.node === 'pde4' && on ? 0.25 : 0.5, 'a8')}{arrow('M74,56 Q38,96 58,122', 0.45, 'a9')}{arrow('M264,214 Q276,206 282,198', d.node === 'il36' && on ? 0.1 : 0.35, 'a10')}{arrow('M314,184 Q344,120 232,48', d.node === 'il36' && on ? 0.05 : 0.22, 'a11')}
        <rect x={62} y={216} width={236} height={42} rx={8} fill={TONES[T].base} stroke={TONES[T].line} /><path d={`M86,${238 - 13 * k.skin} Q180,${226 - 14 * k.skin} 276,${238 - 13 * k.skin} L276,244 Q180,250 86,244Z`} fill={lesionColor(T, ery(T), 0.2 + 0.7 * k.skin)} />{Array.from({ length: Math.round(34 * k.skin) }, (_, i) => <path key={i} d={blob(96 + ((i * 53) % 172), 236 - 11 * k.skin + (i % 3) * 3, 3 + (i % 3), 0.7, i, 1.5, 7)} fill={TONES[T].scale} opacity={0.75} />)}
        <text x={30} y={240} fontSize={10} textAnchor="middle" className="fill-current text-muted-foreground">skin</text>
        {PNODES.map((n) => { const act = n.id === d.node; return <g key={n.id} className="cursor-pointer" aria-label={`Target ${n.label}`} aria-pressed={act} {...pressable(() => { setId((DRUGS.find((x) => x.node === n.id) ?? DRUGS[0]).id); setOn(true); })}><rect x={n.x} y={n.y} width={n.w} height={24} rx={12} fill={act ? 'hsl(var(--primary))' : 'hsl(var(--card))'} stroke="hsl(var(--primary))" strokeWidth={1.5} /><text x={n.x + n.w / 2} y={n.y + 16} fontSize={11} fontWeight={700} textAnchor="middle" fill={act ? 'hsl(var(--primary-foreground))' : 'currentColor'}>{n.label}</text>{act && on && <path d={`M${n.x - 3},${n.y + 28} L${n.x + n.w + 3},${n.y - 4}`} stroke={RED} strokeWidth={4} strokeLinecap="round" />}</g>; })}
      </svg></div>
      <p className="mt-1 text-sm">{node.what}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">{mates.map((x) => <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => { setId(x.id); setOn(true); }} className={cn('rounded-full border px-3 py-1 text-sm', x.id === id ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted')}>{x.name}</button>)}</div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0 rounded-xl border p-3"><div className="font-semibold">{d.name} <span className="text-sm font-normal text-muted-foreground">({d.cls})</span></div>
          {p ? <><div className="mt-1 text-sm">PASI 90 in <b className="text-lg tabular-nums" style={{ color: GREEN }}>{p[0]}%</b> <span className="text-muted-foreground">(95% interval {p[1]} to {p[2]})</span></div><div className="relative mt-1 h-4 rounded bg-muted"><div className="h-4 rounded" style={{ width: `${p[0]}%`, background: GREEN }} /><div className="absolute top-1.5 h-1 rounded bg-foreground" style={{ left: `${p[1]}%`, width: `${Math.max(0.5, p[2] - p[1])}%` }} /></div><p className="mt-1 text-xs text-muted-foreground">{d.from}. Placebo about 1 to 5%.{d.long !== null && ` Near one year: ${d.long}%.`}</p></> : <p className="mt-1 text-sm">No PASI number: it is licensed for the pustular form only.</p>}
          <p className="mt-2 text-sm">{d.key}</p></div>
        <div className="min-w-0 rounded-xl border p-3 text-sm"><div className="font-semibold">First year</div><p>{d.dose}{d.every === 0 ? '.' : d.every === 1 ? '; from week 12 every week.' : `; from week ${d.start} every ${d.every} weeks.`}</p>
          <svg viewBox="0 0 330 44" className="mt-1 h-auto w-full" role="img" aria-label={wk.length ? `Doses in weeks ${wk.join(', ')}` : 'A tablet every day'}><title>{wk.length ? `Doses in weeks ${wk.join(', ')}` : 'A tablet every day'}</title><path d="M10,24 H320" stroke="currentColor" strokeOpacity={0.4} />{wk.length === 0 && <rect x={10} y={16} width={310} height={9} rx={4} fill={BLUE} opacity={0.6} />}{wk.map((w) => <path key={w} d={`M${10 + (w / 52) * 310},8 v16`} stroke={d.load.includes(w) ? RED : BLUE} strokeWidth={3} />)}{[0, 4, 12, 24, 36, 52].map((w) => <text key={w} x={10 + (w / 52) * 310} y={38} fontSize={9} textAnchor="middle" className="fill-current text-muted-foreground">{w}</text>)}</svg>
          <p className="text-xs text-muted-foreground">{wk.length ? `${wk.length} dosing weeks in the first year${d.id === 'etanercept' ? ', two injections a week for the first 12' : ''}. Red: starting doses. Numbers are weeks.` : 'Daily by mouth.'}</p>
          <p className="mt-2"><b>Children:</b> {d.child}</p><p className="mt-1"><b>Watch:</b> {d.watch}</p></div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Line width and plaque size show direction, not a measured level.</p>
    </Frame>
  );
}

/* ───────────── 6. response-curve ───────────── */
const HUES: Record<string, number> = { ixekizumab: 350, brodalumab: 20, secukinumab: 40, risankizumab: 212, guselkumab: 190, tildrakizumab: 235, ustekinumab: 275, infliximab: 150, adalimumab: 120, certolizumab: 90, etanercept: 65 };
const DUELS: { l: string; q: string; a: string; av: number; b: string; bv: number; p?: number; end: string; say: string }[] = [
  { l: 'ECLIPSE', q: 'IL-23 or IL-17 at one year?', a: 'Guselkumab', av: 84, b: 'Secukinumab', bv: 70, end: 'PASI 90, week 48', say: 'IL-23 blockers start slower and hold better.' },
  { l: 'IXORA-R', q: 'IL-23 or IL-17 at 3 months?', a: 'Ixekizumab', av: 41, b: 'Guselkumab', bv: 25, end: 'PASI 100, week 12', say: 'IL-17 blockers win the first 12 weeks.' },
  { l: 'BE RADIANT', q: 'Two IL-17s or one?', a: 'Bimekizumab', av: 61.7, b: 'Secukinumab', bv: 48.9, end: 'PASI 100, week 16', say: 'Difference 12.7 points (95% CI 5.8 to 19.6). The price: oral thrush in 19.3% against 3.0%.' },
  { l: 'BE SURE', q: 'IL-17 or TNF?', a: 'Bimekizumab', av: 86.2, b: 'Adalimumab', bv: 47.2, end: 'PASI 90, week 16', say: 'Difference 39.3 points (30.9 to 47.7).' },
  { l: 'UltIMMa-1', q: 'p19 or p40?', a: 'Risankizumab', av: 75.3, b: 'Ustekinumab', bv: 42, p: 4.9, end: 'PASI 90, week 16', say: 'Difference 33.5 points (22.7 to 44.3).' },
  { l: 'POETYK PSO-1', q: 'Which older tablet?', a: 'Deucravacitinib', av: 58.4, b: 'Apremilast', bv: 35.1, p: 12.7, end: 'PASI 75, week 16', say: 'Note the softer goal: PASI 75, not 90.' },
  { l: 'ADVANCE 1', q: 'The new tablet?', a: 'Icotrokinra', av: 55, b: 'Placebo', bv: 4, end: 'PASI 90, week 16', say: 'Difference 51 points (44 to 57). First tablet in the range of the injections.' },
  { l: 'METOP', q: 'Methotrexate under the skin?', a: 'Methotrexate', av: 41, b: 'Placebo', bv: 10, end: 'PASI 75, week 16', say: 'Relative risk 3.93 (1.31 to 11.81), 120 adults.' },
];
function ResponseCurve() {
  const [on, setOn] = useState<string[]>(['ixekizumab', 'risankizumab', 'ustekinumab', 'adalimumab']); const [goal, setGoal] = useState<'90' | '75'>('90'); const [w, setW] = useState(4); const [du, setDu] = useState(0);
  const list = DRUGS.filter((d) => d.c90); const val = (d: (typeof DRUGS)[number]) => (goal === '90' ? d.c90 : d.c75); const show = list.filter((d) => on.includes(d.id)); const D = DUELS[du];
  const sorted = show.map((d) => ({ d, v: curveAt(val(d), w) ?? 0, t: weekTo(val(d), 25) })).sort((a, b) => b.v - a.v);
  return (
    <Frame id="response-curve" title="How fast, how far" sub="Choose drugs and move the week. Points are pooled trial results; the lines between them are drawn." src={['ps-speed', 'ps-eclipse', 'ps-ixorar', 'ps-beradiant', 'ps-besure', 'ps-ultimma', 'ps-poetyk', 'ps-advance', 'ps-metop']}>
      <div className="mb-2 flex flex-wrap gap-1.5">{list.map((d) => { const a = on.includes(d.id); return <button key={d.id} type="button" aria-pressed={a} onClick={() => setOn(a ? on.filter((x) => x !== d.id) : [...on, d.id])} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', a ? 'text-white' : 'hover:bg-muted')} style={a ? { background: `hsl(${HUES[d.id]} 65% 38%)` } : undefined}>{d.name}</button>; })}</div>
      <Segmented value={goal} onChange={setGoal} options={[{ v: '90', l: 'PASI 90' }, { v: '75', l: 'PASI 75' }]} />
      <div className="mt-2"><Plot x={[0, 12.6]} y={[0, 100]} xTicks={CURVE_WEEKS} yTicks={[0, 25, 50, 75, 100]} xLabel="week" yLabel="% more than placebo" title={`PASI ${goal} response over placebo by week`}>{(sx, sy) => (<>
        <path d={`M${sx(w)},${sy(0)} V${sy(100)}`} stroke="hsl(var(--primary))" strokeDasharray="4 3" />
        {show.map((d, i) => { const pts = CURVE_WEEKS.map((q, k): [number, number | null] => [q, k === 0 ? 0 : val(d)?.[k - 1] ?? null]).filter((q): q is [number, number] => q[1] !== null); const col = `hsl(${HUES[d.id]} 65% 45%)`; return <g key={d.id}><path d={pathOf(pts, sx, sy)} fill="none" stroke={col} strokeWidth={2.4} strokeDasharray={['', '7 3', '2 3', '9 3 2 3'][i % 4]} />{pts.slice(1).map((q) => <circle key={q[0]} cx={sx(q[0])} cy={sy(q[1])} r={3} fill={col} />)}</g>; })}
      </>)}</Plot></div>
      <Slider label="Week" value={w} min={0} max={12} step={1} onChange={setW} />
      <div className="mt-2 space-y-1" aria-live="polite">{sorted.length === 0 ? <p className="text-sm text-muted-foreground">Pick at least one drug above.</p> : sorted.map(({ d, v, t }) => <div key={d.id} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-2 text-sm"><span className="truncate">{d.name}</span><span className="h-3 rounded bg-muted"><span className="block h-3 rounded" style={{ width: `${clamp(v, 0, 100)}%`, background: `hsl(${HUES[d.id]} 65% 45%)` }} /></span><span className="tabular-nums text-xs"><b>+{v.toFixed(0)}</b>, one in four by {t === null ? 'week 12 or later' : `week ${t.toFixed(0)}`}</span></div>)}</div>
      <p className="mt-1 text-xs text-muted-foreground">Fast: IL-17 blockers and infliximab. Slow start, strong finish: IL-23 blockers. Judge an IL-23 blocker at 12 to 16 weeks, not at 4. No pooled weekly points were found for bimekizumab, icotrokinra or the other tablets.</p>
      <div className="mt-4 rounded-xl border p-3">
        <div className="mb-2 font-semibold">Head to head: guess, then read</div>
        <div className="flex flex-wrap gap-1.5">{DUELS.map((x, i) => <button key={x.l} type="button" aria-pressed={i === du} onClick={() => setDu(i)} className={cn('rounded-full border px-2.5 py-1 text-xs', i === du ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted')}>{x.l}</button>)}</div>
        <p className="mt-2 text-sm"><b>{D.q}</b> <span className="text-muted-foreground">{D.end}</span></p>
        <div className="mt-1 space-y-1 text-sm">{([[D.a, D.av, GREEN], [D.b, D.bv, AMBER], ...(D.p !== undefined ? [['Placebo', D.p, '#8a8f98']] : [])] as [string, number, string][]).map(([l, v, c]) => <div key={l} className="grid grid-cols-[7rem_1fr_3rem] items-center gap-2"><span>{l}</span><span className="h-4 rounded bg-muted"><span className="block h-4 rounded" style={{ width: `${v}%`, background: c }} /></span><b className="tabular-nums">{v}%</b></div>)}</div>
        <p className="mt-2 text-sm">{D.say}</p>
      </div>
    </Frame>
  );
}

/* ───────────── 7. ps-picker ───────────── */
const P0: PickIn = { years: 42, kg: 85, arthritis: false, ibd: false, ms: false, hf: false, preg: false, tb: false, candida: false, mood: false, needle: false, liver: false, kidney: false };
const PATIENTS: { l: string; v: PickIn }[] = [
  { l: 'Sore joints and Crohn disease', v: { ...P0, arthritis: true, ibd: true } }, { l: 'Boy, 8, 28 kg', v: { ...P0, years: 8, kg: 28 } }, { l: 'Teen, 14, hates needles', v: { ...P0, years: 14, kg: 55, needle: true } },
  { l: 'Plans a pregnancy', v: { ...P0, years: 31, kg: 66, preg: true } }, { l: 'Heart failure, latent TB', v: { ...P0, years: 68, kg: 78, hf: true, tb: true } }, { l: 'MS and low mood', v: { ...P0, years: 38, kg: 70, ms: true, mood: true } },
];
const FLAGS: [keyof PickIn, string][] = [['arthritis', 'Psoriatic arthritis'], ['ibd', 'Crohn disease or ulcerative colitis'], ['ms', 'Multiple sclerosis'], ['hf', 'Heart failure, NYHA III to IV'], ['preg', 'Pregnant or planning'], ['tb', 'Latent TB'], ['candida', 'Thrush again and again'], ['mood', 'Depression'], ['needle', 'Fear of needles'], ['liver', 'Liver disease or heavy drinking'], ['kidney', 'Kidney disease or hypertension']];
function PsPicker() {
  const [p, setP] = useState<PickIn>(PATIENTS[0].v); const [name, setName] = useState(PATIENTS[0].l); const [open, setOpen] = useState(0); const r = pickRank(p); const ok = r.filter((x) => !x.stop.length); const no = r.filter((x) => x.stop.length); const top = Math.max(1, ...ok.map((x) => x.score));
  const upd = (q: Partial<PickIn>) => { setP({ ...p, ...q }); setName(''); setOpen(0); };
  return (
    <Frame id="ps-picker" title="Which drug for this patient?" sub="Build the patient. Classes are ranked with the reason for every step up or down." src={['ps-nma', 'ps-bio19', 'ps-sys20', 'ps-biorev', 'ps-kdhe', 'ps-aafp23', 'ps-pedrev', 'ps-neoral']}>
      <Presets items={PATIENTS} on={name} onPick={(v, l) => { setP(v); setName(l); setOpen(0); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3"><Slider label="Age" value={p.years} min={2} max={90} unit=" years" onChange={(v) => upd({ years: v, ...(v < 12 ? { preg: false } : {}) })} /><Slider label="Weight" value={p.kg} min={10} max={160} unit=" kg" onChange={(v) => upd({ kg: v })} />
          <div className="grid gap-1.5 sm:grid-cols-2">{FLAGS.filter(([k]) => k !== 'preg' || (p.years >= 12 && p.years <= 55)).map(([k, l]) => <Toggle key={k} label={l} on={!!p[k]} onChange={(v) => upd({ [k]: v })} />)}</div></div>
        <div className="min-w-0 space-y-1.5" aria-live="polite">
          {ok.map((x, i) => <div key={x.id} className={cn('rounded-xl border', i === 0 && 'border-emerald-500/60')}><button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm"><b className="w-5">{i + 1}</b><span className="min-w-0 flex-1"><span className="font-medium">{x.name}</span><span className="mt-1 block h-1.5 rounded bg-muted"><span className="block h-1.5 rounded" style={{ width: `${clamp((x.score / top) * 100, 3, 100)}%`, background: i === 0 ? GREEN : BLUE }} /></span></span></button>
            {open === i && <div className="space-y-1 px-3 pb-3 text-sm">{x.plus.map((t) => <div key={t}><b style={{ color: GREEN }}>+</b> {t}</div>)}{x.minus.map((t) => <div key={t}><b style={{ color: RED }}>−</b> {t}</div>)}{x.plus.length + x.minus.length === 0 && <div className="text-muted-foreground">Ranked by its effect on the skin; nothing in this patient changes it.</div>}<div className="rounded-lg bg-muted/60 p-2"><b>Order:</b> {x.order}.</div></div>}</div>)}
          {no.length > 0 && <div className="rounded-xl border border-rose-500/50 bg-rose-500/10 p-3 text-sm"><b>Ruled out</b>{no.map((x) => <div key={x.id}>{x.name}: {x.stop.join('; ')}.</div>)}</div>}
        </div>
      </div>
      <div className="mt-3 rounded-xl bg-muted/60 p-3 text-sm"><b>Before the first dose of any of these:</b> CBC, liver tests, hepatitis B (surface antigen and core antibody) and C, vaccines up to date with live ones given first, pregnancy test where it applies. TB blood test for TNF blockers, bimekizumab, deucravacitinib and methotrexate by risk. For the IL-17 and IL-23 classes a 2026 expert statement calls routine TB tests unnecessary, but US labels still ask for them.</div>
      <p className="mt-2 text-xs text-muted-foreground">The order starts from pooled PASI 90 results and moves by fixed steps that we chose from the guidelines. It is a way to think, not a published score. Insurance often asks for methotrexate or light first.</p>
    </Frame>
  );
}

/* ───────────── 8. rosea-tree ───────────── */
type RForm = 'classic' | 'papular' | 'inverse';
const RFORM: Record<RForm, { l: string; marks: string[]; t: string }> = {
  classic: { l: 'Classic', marks: ['chest', 'abdomen', 'neck', 'upperBack', 'lowerBack', 'armF', 'armB', 'thighF', 'thighB'], t: 'Trunk and near parts of the limbs. Face, palms and soles are usually free.' },
  papular: { l: 'Papular', marks: ['chest', 'abdomen', 'upperBack', 'lowerBack', 'armF', 'armB', 'cheeks', 'forehead', 'scalp', 'thighF', 'thighB'], t: 'Small raised spots, often in children with dark skin. In Black children the face is involved in 30%, the scalp in 8%, and 62% keep a pigment change.' },
  inverse: { l: 'Inverse', marks: ['axilla', 'groin', 'antecubital', 'popliteal', 'neck', 'cheeks'], t: 'Armpits, groin and face instead of the trunk. Look for one collar of scale.' },
};
function RoseaTree() {
  const [day, setDay] = useState(26); const [form, setForm] = useState<RForm>('classic'); const [lines, setLines] = useState(true); const [ask, setAsk] = useState<Omit<RoseaAsk, 'day'>>({ sex: false, palms: false, preg: false, week: 11, drug: false, kohDone: false }); const T = useTone();
  const st = roseaDay(day); const u = 240 / 420; const vis = 0.72 * st.strength; const hue: Hue = T <= 2 ? 'red' : T === 3 ? 'violet' : 'gray'; const mark: Hue = T <= 1 ? 'brown' : T >= 4 ? 'black' : 'brown';
  const all = treePatches(form === 'inverse' ? 12 : 64, 5).slice(0, Math.round((form === 'inverse' ? 12 : 64) * st.crop));
  const pap = form === 'papular'; const act = st.strength > 0.12;
  const les: Lesion[] = [
    { k: act ? 'plaque' : 'macule', x: 164, y: 96, r: (st.herald / 2) * 10 * u * 0.82, aspect: 1.35, rot: 29, hue: act ? hue : mark, s: act ? Math.max(0.3, vis) : 0.28, irr: 0.12, seed: 3, scale: act ? 'collarette' : undefined, soft: !act },
    ...all.filter((p) => Math.hypot(p.x - 164, p.y - 96) > 17).map((p): Lesion => (pap && act ? { k: 'papule', x: p.x, y: p.y, r: 2.1, hue, s: vis, seed: p.seed } : { k: act ? 'plaque' : 'macule', x: p.x, y: p.y, r: p.r * 0.5, aspect: 1.75, rot: p.rot, hue: act ? hue : mark, s: act ? Math.max(0.25, vis) : 0.24, seed: p.seed, scale: act ? 'collarette' : undefined })),
  ];
  const plan = roseaPlan({ ...ask, day }); const set = (q: Partial<typeof ask>) => setAsk({ ...ask, ...q });
  return (
    <Frame id="rosea-tree" title="Pityriasis rosea, day by day" sub="Day 0 is the first patch. Move the days and watch the fir tree fill the back, then answer the questions that matter." src={['ps-praafp', 'ps-prcochrane', 'ps-prpreg18', 'ps-cdcsyph']}>
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <SkinPatch w={240} h={280} mm={420} lesions={les} title={`Schematic back on day ${day}: ${st.phase}, ${TONES[T].name} skin`}>
            <path d="M120,4 V276" stroke={TONES[T].line} strokeWidth={1.2} strokeDasharray="2 5" opacity={0.7} />
            {lines && Array.from({ length: 10 }, (_, k) => <path key={k} d={`M10,${68 + k * 27} L120,${8 + k * 27} L230,${68 + k * 27}`} fill="none" stroke={BLUE} strokeWidth={0.7} strokeDasharray="4 4" opacity={0.6} />)}
          </SkinPatch>
          <Slider label={`Day ${day}: ${st.phase}`} value={day} min={0} max={84} onChange={setDay} hint="Rash about 2 weeks after the first patch; it lasts 45 days on average, up to 12 weeks." />
          <div className="flex flex-wrap gap-1.5">{[[3, 'Herald'], [18, 'Crops'], [30, 'Full'], [54, 'Fading'], [70, 'Marks'], [84, 'Week 12']].map(([d, l]) => <Button key={l} variant="outline" onClick={() => setDay(Number(d))}>{l}</Button>)}</div>
          <Toggle label="Show the skin lines" on={lines} onChange={setLines} />
        </div>
        <div className="min-w-0 space-y-2">
          <Segmented label="Form" value={form} onChange={setForm} options={(Object.keys(RFORM) as RForm[]).map((f) => ({ v: f, l: RFORM[f].l }))} />
          <p className="text-sm">{RFORM[form].t}</p>
          <div className="grid grid-cols-2 gap-2"><figure><SkinPatch w={160} h={120} mm={32} lesions={[act ? { k: 'plaque', x: 80, y: 56, r: 34, aspect: 1.7, rot: 20, hue, s: 0.62, irr: 0.1, seed: 7, scale: 'collarette' } : { k: 'macule', x: 80, y: 56, r: 32, aspect: 1.7, rot: 20, hue: mark, s: 0.3, soft: true }]} title={act ? 'One oval patch close up: thin scale attached at the edge, free toward the center' : 'Flat pigment mark after the rash'} /><figcaption className="mt-1 text-xs text-muted-foreground">{act ? 'Collar of scale: attached outside, free toward the center.' : 'Marks can stay for months.'}</figcaption></figure><BodyMap views={['front', 'back']} marks={st.crop > 0 ? Object.fromEntries(RFORM[form].marks.map((m) => [m, 0.55 * Math.max(0.2, st.strength)])) : { upperBack: 0.3 }} hue={hue} title={`${RFORM[form].l} form: regions involved`} /></div>
          <p className="text-xs text-muted-foreground">{T > 2 ? 'On this tone the patches read violet, gray or dark brown, not salmon.' : 'On this tone: salmon pink, slightly darker edge.'}</p>
          <Toggle label="Sexually active" on={ask.sex} onChange={(v) => set({ sex: v })} /><Toggle label="Spots on palms or soles" on={ask.palms} onChange={(v) => set({ palms: v })} /><Toggle label="KOH from the first patch done, negative" on={ask.kohDone} onChange={(v) => set({ kohDone: v })} /><Toggle label="New drug or vaccine in the last weeks" on={ask.drug} onChange={(v) => set({ drug: v })} /><Toggle label="Pregnant" on={ask.preg} onChange={(v) => set({ preg: v })} />
          {ask.preg && <Slider label="Week of pregnancy at onset" value={ask.week} min={4} max={40} onChange={(v) => set({ week: v })} />}
        </div>
      </div>
      <div className="mt-3 space-y-2">{plan.map((q) => <Verdict key={q.text} tone={q.tone} title={q.tone === 'stop' ? 'Do this first' : q.tone === 'warn' ? 'Check' : 'Care'}>{q.text}</Verdict>)}</div>
    </Frame>
  );
}

/* ───────────── 9. lp-lab ───────────── */
type LpId = 'skin' | 'shin' | 'mouth' | 'nail' | 'scalp' | 'face';
const LP: Record<LpId, { l: string; name: string; region: string[]; light: string; dark: string; care: string; watch: string; lens: string }> = {
  skin: { l: 'Wrist', name: 'Classic', region: ['wrist', 'forearmF', 'antecubital', 'ankle', 'lowerBack', 'foot'], light: 'Flat, shiny, violet papules of 2 to 10 mm with corners, in groups or in a scratch line.', dark: 'Dark brown, gray-brown or gray-black flat papules; the shine and the corners show more than the violet.', care: 'Clobetasol 0.05% ointment twice a day for 2 to 4 weeks. Widespread: narrowband UVB, or prednisone 30 to 60 mg a day tapered over 3 to 6 weeks.', watch: 'Goes in 1 to 2 years and may return. Brown marks last longer than the disease: tell the patient early.', lens: 'White lace (Wickham striae) across the top.' },
  shin: { l: 'Shin', name: 'Hypertrophic', region: ['shin', 'knee', 'calf'], light: 'Thick, warty red-brown plaques on shins and ankles. The itchiest form.', dark: 'Thick violet-gray to black plaques with gray scale, often taken for lichen simplex or keloid.', care: 'Clobetasol under a dressing, or triamcinolone 5 to 10 mg/mL into the plaque.', watch: 'Lasts for years. A lump that grows, bleeds or hurts needs a biopsy for squamous cell cancer.', lens: 'Wide follicle openings filled with keratin; lace at the edge only.' },
  mouth: { l: 'Mouth', name: 'Oral', region: ['chin', 'cheeks', 'midface'], light: 'White lace on both inner cheeks. Red, raw areas mean the erosive form.', dark: 'The same white lace, on a cheek lining that may be brown.', care: 'No pain, no treatment. Pain: clobetasol gel or ointment 0.05% three times a day until quiet, tacrolimus 0.1% second.', watch: 'Cancer in about 0.4 to 1.4% over years; red lesions, smoking and hepatitis C raise the risk. Look every 6 to 12 months and biopsy a lump or an ulcer that stays.', lens: 'Lace of white lines with red between them.' },
  nail: { l: 'Nail', name: 'Nail', region: ['handB', 'palm', 'foot'], light: 'Thin, ridged, split nails, several fingers.', dark: 'The same ridges; brown streaks may join.', care: 'Do not wait: injected or oral steroid through a specialist before the matrix scars.', watch: 'Skin that grows forward over the nail bed like a wing (pterygium) is a scar and does not come back. About 10% have nail disease.', lens: 'Ridges run the length of the nail, with splits at the free edge.' },
  scalp: { l: 'Scalp', name: 'Lichen planopilaris', region: ['scalp', 'scalpB'], light: 'Red collar and scale around each hair at the edge of smooth bald spots.', dark: 'Violet-brown collar with gray scale; bald spots shine.', care: 'Clobetasol solution or foam and injections of triamcinolone at the edge; early referral.', watch: 'Lost follicles do not return. The aim is to stop the edge.', lens: 'Tubes of scale around hairs, no follicle openings in the bald center.' },
  face: { l: 'Face', name: 'Pigmentosus', region: ['forehead', 'neck', 'nape', 'axilla'], light: 'Rare on light skin: gray-brown patches.', dark: 'Slate-gray to gray-black flat patches on face and neck, also in folds; little or no itch.', care: 'Sun protection and a stop to fragranced oils and hair dye. Tacrolimus 0.1%; the pigment fades slowly.', watch: 'Mistaken for melasma. Bleaching creams alone disappoint because the pigment lies in the dermis.', lens: 'Gray-brown dots in a net.' },
};
function LpArt({ id, lens }: { id: LpId; lens: boolean }) {
  const T = useTone(); const t = TONES[T]; const vh: Hue = T >= 4 ? 'gray' : 'violet'; const lab = `${LP[id].name} lichen planus${lens ? ' under the lens' : ''}, ${t.name} skin`;
  const lace = (x: number, y: number, r: number, k: number, col = '#fff') => <g key={k} stroke={col} strokeWidth={Math.max(0.8, r * 0.05)} fill="none" opacity={0.85}>{Array.from({ length: 5 }, (_, i) => { const a = i * 1.257 + k; return <path key={i} d={`M${x},${y} Q${x + Math.cos(a) * r * 0.4 + 2},${y + Math.sin(a) * r * 0.4 - 2} ${x + Math.cos(a) * r * 0.85},${y + Math.sin(a) * r * 0.85} M${x + Math.cos(a) * r * 0.5},${y + Math.sin(a) * r * 0.5} L${x + Math.cos(a + 0.7) * r * 0.75},${y + Math.sin(a + 0.7) * r * 0.75}`} />; })}</g>;
  if (id === 'nail') return <NailArt ridges pterygium={lens} />;
  if (id === 'mouth') { const R = rng(12); return <SkinPatch site="mucosa" lesions={lens ? [{ k: 'erosion', x: 170, y: 104, r: 20, aspect: 1.4, irr: 0.4 }] : []} mm={lens ? 16 : 40} title={lab}><g stroke="#fff" fill="none" strokeWidth={lens ? 3.2 : 1.7} opacity={0.88} strokeLinecap="round">{Array.from({ length: 26 }, (_, i) => { const x = 24 + R() * 186, y = 18 + R() * 104, a = R() * 6.28, l = lens ? 38 : 24; return <path key={i} d={`M${x},${y} q${Math.cos(a) * l * 0.5 + 6},${Math.sin(a) * l * 0.5 - 6} ${Math.cos(a) * l},${Math.sin(a) * l} M${x + Math.cos(a) * l * 0.6},${y + Math.sin(a) * l * 0.6} l${Math.cos(a + 1.2) * l * 0.5},${Math.sin(a + 1.2) * l * 0.5}`} />; })}</g></SkinPatch>; }
  if (id === 'scalp') return <SkinPatch site="scalp" mm={lens ? 14 : 60} lesions={[{ k: 'atrophy', x: 122, y: 78, r: 48, aspect: 1.4, irr: 0.35 }]} title={lab}><path d={blob(122, 78, 47, 0.35, 1, 1.4)} fill={mix(t.base, '#fff4ee', 0.35)} />{Array.from({ length: lens ? 12 : 24 }, (_, i) => { const a = (i / (lens ? 12 : 24)) * 6.283; const x = 122 + Math.cos(a) * 72, y = 78 + Math.sin(a) * 53, r = lens ? 8 : 4; return <g key={i}><circle cx={x} cy={y} r={r} fill={lesionColor(T, ery(T), 0.7)} opacity={0.8} /><circle cx={x} cy={y} r={r * 0.55} fill={t.scale} opacity={0.9} /><path d={`M${x},${y} l6,-${lens ? 26 : 14}`} stroke="#1d1310" strokeWidth={lens ? 2.4 : 1.2} /></g>; })}</SkinPatch>;
  if (id === 'face') return <SkinPatch mm={lens ? 12 : 90} lesions={lens ? scatter(170, 8, boxA, 1.4, 3, 1).map((p): Lesion => ({ k: 'macule', x: p.x, y: p.y, r: p.r, hue: 'gray', s: 0.9, seed: p.seed })) : [{ k: 'macule', x: 84, y: 60, r: 40, aspect: 1.4, hue: 'gray', s: 0.75, soft: true, irr: 0.6, seed: 3 }, { k: 'macule', x: 170, y: 98, r: 32, aspect: 1.3, hue: 'gray', s: 0.7, soft: true, irr: 0.6, seed: 8 }]} title={lab} />;
  if (id === 'shin') return <SkinPatch mm={lens ? 18 : 90} lesions={[{ k: 'plaque', x: 116, y: 74, r: lens ? 62 : 44, aspect: 1.45, hue: T >= 4 ? 'gray' : 'violet', s: 0.8, irr: 0.35, seed: 4, scale: 'keratotic' }, ...(lens ? [] : [{ k: 'plaque' as const, x: 206, y: 46, r: 15, hue: vh, s: 0.75, seed: 9, scale: 'keratotic' as const }])]} title={lab}>{lens && Array.from({ length: 14 }, (_, i) => <circle key={i} cx={50 + ((i * 47) % 136)} cy={36 + ((i * 29) % 78)} r={3.6} fill="#e9d79c" stroke="#5a3b22" strokeWidth={1} />)}</SkinPatch>;
  if (lens) return <SkinPatch mm={10} lesions={[{ k: 'flatpapule', x: 116, y: 74, r: 52, aspect: 1.25, hue: vh, s: 0.72 }]} title={lab}>{lace(116, 74, 52, 1)}{Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 6.283; return <path key={i} d={`M${116 + Math.cos(a) * 58},${74 + Math.sin(a) * 47} l${Math.cos(a) * 7},${Math.sin(a) * 7}`} stroke={lesionColor(T, 'red', 1)} strokeWidth={1.6} />; })}</SkinPatch>;
  const sp = scatter(20, 66, { x: 20, y: 14, w: 130, h: 104 }, 4.5, 9, 1.5);
  return <SkinPatch mm={60} lesions={[...sp.map((p): Lesion => ({ k: 'flatpapule', x: p.x, y: p.y, r: p.r, hue: vh, s: 0.74, seed: p.seed })), ...Array.from({ length: 8 }, (_, i): Lesion => ({ k: 'flatpapule', x: 172 + i * 5, y: 26 + i * 12, r: 5, hue: vh, s: 0.74, seed: i }))]} title={lab}>{sp.slice(0, 9).map((p, i) => lace(p.x, p.y, p.r, i))}</SkinPatch>;
}
const LP_DRUGS = ['ACE inhibitor', 'thiazide', 'beta blocker', 'antimalarial', 'NSAID', 'TNF blocker', 'gold or quinidine'];
function LpLab() {
  const [id, setId] = useState<LpId>('skin'); const [lens, setLens] = useState(false); const [drugs, setDrugs] = useState<string[]>([]); const [hcv, setHcv] = useState<'no' | 'neg' | 'pos'>('no'); const T = useTone(); const s = LP[id];
  const hit = (r: string) => { const f = (Object.keys(LP) as LpId[]).find((k) => LP[k].region.includes(r)); if (f) { setId(f); setLens(false); } };
  return (
    <Frame id="lp-lab" title="Lichen planus: one disease, six places" sub="Tap a place on the body or a name. Then look closer." src={['ps-lpaafp', 'ps-lpsp', 'ps-lpsoc', 'ps-hcvlp', 'ps-olpstrict', 'ps-olp24', 'ps-lprux']}>
      <ToneBar className="mb-3" />
      <Segmented value={id} onChange={(v) => { setId(v); setLens(false); }} options={(Object.keys(LP) as LpId[]).map((k) => ({ v: k, l: LP[k].l }))} />
      <div className="mt-3 grid gap-4 md:grid-cols-[1fr_1.3fr]">
        <BodyMap marks={Object.fromEntries(s.region.map((r) => [r, 0.7]))} hue={T >= 4 ? 'gray' : 'violet'} chosen={s.region} onPick={hit} title={`Body chart: ${s.name} form marked. Tap a region.`} className="max-w-[240px]" />
        <div className="min-w-0 space-y-2"><LpArt id={id} lens={lens} /><Toggle label={id === 'nail' ? 'Show the late scar' : 'Look closer (lens and a drop of oil)'} on={lens} onChange={setLens} /><p className="text-sm"><b>{s.name}.</b> {T > 2 ? s.dark : s.light}</p>{lens && <p className="text-sm"><b>{id === 'nail' ? 'Up close:' : 'Lens:'}</b> {s.lens}</p>}</div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2"><Verdict tone="ok" title="Care">{s.care}</Verdict><Verdict tone="warn" title="Watch">{s.watch}</Verdict></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div><div className="mb-1 text-sm font-medium">Hepatitis C antibody</div><Segmented value={hcv} onChange={setHcv} options={[{ v: 'no', l: 'Not tested' }, { v: 'neg', l: 'Negative' }, { v: 'pos', l: 'Positive' }]} /><p className="mt-1 text-sm" aria-live="polite">{hcv === 'no' ? 'Test once: exposure to hepatitis C is about five times as common in lichen planus (OR 5.4, 95% CI 3.5 to 8.3).' : hcv === 'neg' ? 'Done. Repeat only with a new risk.' : 'Send HCV RNA and refer: 8 to 12 weeks of tablets cure the virus. In the mouth, the virus also raises the cancer risk (RR 3.67).'}</p></div>
        <div><div className="mb-1 text-sm font-medium">Drugs on the list</div><div className="flex flex-wrap gap-1.5">{LP_DRUGS.map((d) => { const a = drugs.includes(d); return <button key={d} type="button" aria-pressed={a} onClick={() => setDrugs(a ? drugs.filter((x) => x !== d) : [...drugs, d])} className={cn('rounded-full border px-2.5 py-1 text-xs', a ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted')}>{d}</button>; })}</div><p className="mt-1 text-sm" aria-live="polite">{drugs.length ? `${drugs.join(', ')}: lichenoid drug eruption is possible, months after the start, often on sun-exposed skin. Replace the drug if you can; the rash takes weeks to months to go.` : 'None chosen. Ask for every drug of the last year, not the last week.'}</p></div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. papulosquamous-finder ───────────── */
const PSQ_CASES: { l: string; v: string[] }[] = [
  { l: 'Man, 24, trunk and palms', v: ['collar', 'palms', 'trunk', 'sex'] }, { l: 'Girl, 14, one patch, then many', v: ['collar', 'oval', 'trunk', 'herald'] }, { l: 'Woman, 45, itchy wrists', v: ['lace', 'poly', 'wrist', 'mouth'] },
  { l: 'Wrestler, 16, one ring', v: ['lead', 'ring', 'animal'] }, { l: 'Boy, 7, crops for weeks', v: ['mica', 'necro', 'trunk', 'crops'] }, { l: 'Man, 58, "eczema" for 9 years', v: ['thin', 'bath', 'years'] }, { l: 'Woman, 62, on a thiazide', v: ['ring', 'sun', 'drug'] },
];
const PSQ_LOOK: Record<PsqId, { dark: string; light: string; act: string }> = {
  psoriasis: { light: 'Thick red plaque, silver scale.', dark: 'Violet-brown plaque, gray scale.', act: 'Measure area, look at special sites, ask about joints.' },
  rosea: { light: 'Salmon ovals, collar of scale.', dark: 'Violet-gray to brown ovals or papules, collar of scale.', act: 'Syphilis test if sexually active, then reassurance.' },
  lp: { light: 'Violet flat papules, white lace.', dark: 'Gray-brown to black flat papules, white lace.', act: 'Mouth, nails, drug list, hepatitis C antibody.' },
  tinea: { light: 'Red ring, scale on the outer edge.', dark: 'Brown or violet ring, scale on the outer edge.', act: 'KOH, then a topical allylamine. Never steroid and antifungal in one tube.' },
  syphilis: { light: 'Copper spots with little scale, palms too.', dark: 'Dark brown to copper spots; palms show brown or violet scaly dots.', act: 'Benzathine penicillin G 2.4 million units IM once in early disease; test for HIV; report and treat partners.' },
  sebderm: { light: 'Pink patch, greasy scale.', dark: 'Pale or dark patch, greasy scale, sometimes petal-shaped rings.', act: 'Ketoconazole 2% cream or shampoo; short low-potency steroid.' },
  pleva: { light: 'Red-brown papules, some with dark crusts, all ages of lesion at once.', dark: 'Dark brown papules, crusts and pale spots where old ones healed.', act: 'Biopsy, narrowband UVB or oral erythromycin; watch for fever and ulcers.' },
  scle: { light: 'Red rings or psoriasis-like plaques on sun-exposed skin; no scars.', dark: 'Violet-brown rings, pale centers.', act: 'Stop the culprit drug, sunscreen, hydroxychloroquine; look for systemic lupus.' },
  mf: { light: 'Thin pink patches, fine scale, cigarette-paper wrinkles.', dark: 'Often pale patches, above all in children and young adults with dark skin.', act: 'Biopsy more than once, off steroid.' },
};
function PsqArt({ id }: { id: PsqId }) {
  const T = useTone(); const h = ery(T); const ttl = `${PSQ_LOOK[id][T > 2 ? 'dark' : 'light']} ${TONES[T].name} skin.`;
  const many = (n: number, sd: number, a: number, b: number, l: Omit<Lesion, 'x' | 'y' | 'r'>, gap = 5): Lesion[] => scatter(n, sd, boxA, a, b, gap).map((p) => ({ ...l, x: p.x, y: p.y, r: p.r, seed: p.seed }));
  if (id === 'psoriasis') return <SkinPatch mm={90} lesions={[]} title={ttl}><PlaqueArt cx={112} cy={74} r={44} aspect={1.45} sign={{ e: 3, i: 3, d: 3 }} /></SkinPatch>;
  if (id === 'rosea') return <SkinPatch mm={120} title={ttl} lesions={[{ k: 'plaque', x: 66, y: 54, r: 27, aspect: 1.35, rot: 26, hue: h, s: 0.55, scale: 'collarette' }, ...scatter(16, 9, { x: 110, y: 10, w: 124, h: 116 }, 6, 9, 6).map((p): Lesion => ({ k: 'plaque', x: p.x, y: p.y, r: p.r * 0.75, aspect: 1.75, rot: 28, hue: h, s: 0.55, scale: 'collarette', seed: p.seed }))]} />;
  if (id === 'lp') return <LpArt id="skin" lens={false} />;
  if (id === 'tinea') return <SkinPatch mm={80} title={ttl} lesions={[{ k: 'ring', x: 116, y: 74, r: 50, aspect: 1.3, hue: h, s: 0.7, irr: 0.18, seed: 5, scale: 'leading' }]} />;
  if (id === 'syphilis') return <SkinPatch site="palm" mm={90} title={ttl} lesions={many(20, 14, 5, 9, { k: 'macule', hue: T > 3 ? 'black' : 'brown', s: T > 3 ? 0.42 : 0.55, scale: 'collarette' }, 7)} />;
  if (id === 'sebderm') return <FormArt f="sebo" />;
  if (id === 'pleva') return <SkinPatch mm={80} title={ttl} lesions={[...many(18, 23, 3, 6, { k: 'papule', hue: T > 2 ? 'brown' : 'red', s: 0.7, scale: 'fine' }), ...scatter(8, 91, boxA, 4, 6, 10).map((p): Lesion => ({ k: 'crust', hue: 'black', x: p.x, y: p.y, r: p.r, seed: p.seed, flare: 0.4 })), ...scatter(7, 57, boxA, 4, 7, 8).map((p): Lesion => ({ k: 'macule', hue: 'pale', x: p.x, y: p.y, r: p.r, s: 0.7, soft: true, seed: p.seed }))]} />;
  if (id === 'scle') return <SkinPatch mm={110} title={ttl} lesions={[{ k: 'ring', x: 70, y: 58, r: 32, aspect: 1.25, hue: h, s: 0.65, irr: 0.35, seed: 2, scale: 'fine' }, { k: 'ring', x: 148, y: 62, r: 34, aspect: 1.2, hue: h, s: 0.65, irr: 0.35, seed: 6, scale: 'fine' }, { k: 'ring', x: 104, y: 112, r: 20, aspect: 1.4, hue: h, s: 0.65, irr: 0.3, seed: 9 }]} />;
  return <SkinPatch mm={150} title={ttl} lesions={T > 2 ? [{ k: 'macule', x: 76, y: 58, r: 34, aspect: 1.5, hue: 'pale', s: 0.6, irr: 0.5, seed: 4 }, { k: 'macule', x: 176, y: 94, r: 24, aspect: 1.6, hue: 'pale', s: 0.55, irr: 0.5, seed: 9 }] : [{ k: 'atrophy', x: 80, y: 60, r: 36, aspect: 1.5, irr: 0.5 }, { k: 'macule', x: 80, y: 60, r: 36, aspect: 1.5, hue: 'red', s: 0.35, irr: 0.5, scale: 'fine' }, { k: 'macule', x: 178, y: 96, r: 24, aspect: 1.6, hue: 'red', s: 0.38, irr: 0.5, scale: 'fine', seed: 9 }]} />;
}
function PapulosquamousFinder() {
  const [on, setOn] = useState<string[]>(PSQ_CASES[0].v); const [name, setName] = useState(PSQ_CASES[0].l); const r = psqRank(on); const [a, b] = r; const known = on.length > 0 && a.score > 0; const sp = splitter(a.id, b.id); const T = useTone(); const max = Math.max(1, a.score);
  const flip = (id: string) => { setOn(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]); setName(''); }; const groups = [...new Set(PSQ_CLUES.map((c) => c.group))]; const syph = known && a.id !== 'syphilis' && b.id !== 'syphilis' && on.includes('trunk');
  return (
    <Frame id="papulosquamous-finder" title="Bumps with scale: nine names, one test" sub="Mark what you see. The list re-ranks, says why, and names the test that splits the first two." src={['ps-praafp', 'ps-cdcsyph', 'ps-cdcearly', 'ps-lpaafp', 'ps-plmsd', 'ps-soc']}>
      <Presets items={PSQ_CASES} on={name} onPick={(v, l) => { setOn(v); setName(l); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">{groups.map((g) => <div key={g}><div className="mb-1 text-sm font-medium">{g}</div><div className="flex flex-wrap gap-1.5">{PSQ_CLUES.filter((c) => c.group === g).map((c) => <button key={c.id} type="button" aria-pressed={on.includes(c.id)} onClick={() => flip(c.id)} className={cn('rounded-xl border px-2.5 py-1 text-left text-xs transition', on.includes(c.id) ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted')}>{c.label}</button>)}</div></div>)}<Button variant="outline" onClick={() => { setOn([]); setName(''); }}><RotateCcw className="h-4 w-4" /> Clear</Button></div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          {!known ? <p className="rounded-xl border-2 border-dashed p-6 text-center text-sm text-muted-foreground">Mark at least one finding.</p> : <>
            <PsqArt id={a.id} /><p className="text-sm"><b>{a.name}.</b> {PSQ_LOOK[a.id][T > 2 ? 'dark' : 'light']}</p>
            {r.slice(0, 4).filter((x) => x.score > 0).map((x) => <div key={x.id} className="text-sm"><div className="flex justify-between"><span className="font-medium">{x.name}</span><span className="tabular-nums text-xs">{x.score} {x.score === 1 ? 'point' : 'points'}</span></div><div className="h-2 rounded bg-muted"><div className="h-2 rounded" style={{ width: `${clamp((x.score / max) * 100, 0, 100)}%`, background: x.id === a.id ? GREEN : BLUE }} /></div><p className="text-xs text-muted-foreground">For: {x.hits.join('; ') || 'nothing'}.{x.against.length > 0 && ` Against: ${x.against.join('; ')}.`}</p></div>)}
          </>}
        </div>
      </div>
      {known && <div className="mt-3 space-y-2"><Verdict tone="info" title={`${b.score > 0 ? `${a.name} or ${b.name}` : a.name}? ${sp.test}`}>{sp.why}</Verdict>{syph && <Verdict tone="warn" title="Trunk rash with scale in a teenager or adult">Add RPR and a treponemal test if there is any sexual contact. The rash does not itch in many, and the patient may not mention it.</Verdict>}<Verdict tone="ok" title={`If it is ${a.name.toLowerCase()}`}>{PSQ_LOOK[a.id].act}</Verdict></div>}
      <p className="mt-2 text-xs text-muted-foreground">Points are teaching weights that we set, not probabilities.</p>
    </Frame>
  );
}

export const TOOLS_PS: Record<string, () => ReactElement> = {
  'pasi-lab': () => <PasiLab />,
  'psoriasis-forms': () => <PsoriasisForms />,
  'ps-vs-ad': () => <PsVsAd />,
  'joint-screen': () => <JointScreen />,
  'ps-pathway': () => <PsPathway />,
  'response-curve': () => <ResponseCurve />,
  'ps-picker': () => <PsPicker />,
  'rosea-tree': () => <RoseaTree />,
  'lp-lab': () => <LpLab />,
  'papulosquamous-finder': () => <PapulosquamousFinder />,
};
