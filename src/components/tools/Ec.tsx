/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { ArrowRight, Eye, Pause, Play, RotateCcw } from 'lucide-react';
import { BodyMap } from '@/components/skin/BodyMap';
import { FaceMap } from '@/components/skin/FaceMap';
import { SkinPatch, ToneBar, line, type Lesion } from '@/components/skin/Patch';
import { SkinSection } from '@/components/skin/Section';
import { Button } from '@/components/ui/Button';
import { Cite } from '@/components/ui/Cite';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { FactBody } from '@/components/ui/FactCard';
import { Plot } from '@/components/ui/Plot';
import { REGION_NAME, type Age } from '@/lib/body';
import { pathOf } from '@/lib/plot';
import { TONES, clampTone, lesionColor, rng, scatter, type Hue } from '@/lib/skin';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  CLUES, GRADES, LOOP_NODES, REGIONS, SIGNS, SITE_FTU, SITE_IDS, STEP_NAMES, TRIALS,
  acyclovirIv, acyclovirOral, alt70, angryBack, areaScore, bodySteroid, clamp, dupilumabDose, easi, easiBand, gramsOnce, gramsPerWeek, isPositive, ivyLevel, ivyOnset, ivyTaper, legRank, linkMatrix, loopRun, nnt, planStep, poemBand, poemTotal, rankMimics, readSeries, regionEasi, signSum, systemicOptions, usualWeight, washWindow, weights,
  type AgeBand, type Block, type Clue, type EasiInput, type Grade, type LegIn, type PlanIn, type RegionId, type RegionScore, type SignId, type SiteId,
} from '@/lib/clinical/ec';

const GREEN = 'hsl(150 55% 42%)';
const AMBER = 'hsl(38 88% 50%)';
const RED = 'hsl(355 72% 52%)';
const BLUE = 'hsl(212 70% 52%)';
const BAND_HUE = ['hsl(150 55% 42%)', 'hsl(120 40% 45%)', 'hsl(70 60% 42%)', 'hsl(38 88% 50%)', 'hsl(14 80% 52%)', 'hsl(345 70% 45%)'];

/* ───────────── shared bits ───────────── */
const REDUCED = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function useTone() { return clampTone(useProgress((s) => s.tone)); }
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
function Row({ k, children }: { k: string; children: ReactNode }) {
  return <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0"><span className="text-muted-foreground">{k}</span><span className="min-w-0">{children}</span></div>;
}
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={cn('rounded-full border px-3 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/10 font-medium' : 'hover:bg-muted')}>{children}</button>;
}
/** Four grade buttons, 0 to 3. */
function Grade4({ label, value, onChange, hint }: { label: string; value: number; onChange: (v: number) => void; hint: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b py-1.5 last:border-0">
      <div className="min-w-0"><div className="text-sm font-medium">{label}</div><div className="text-xs text-muted-foreground">{hint}</div></div>
      <div className="flex gap-1" role="radiogroup" aria-label={label}>
        {[0, 1, 2, 3].map((v) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} aria-label={`${label} grade ${v}`} onClick={() => onChange(v)} className={cn('h-8 w-8 rounded-lg border text-sm font-semibold tabular-nums transition', value === v ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted')}>{v}</button>
        ))}
      </div>
    </div>
  );
}

/** Eczema drawn from the four EASI signs. The picture changes only through the grades. */
function eczema(g: { erythema: number; papulation: number; excoriation: number; lichenification: number }, tone: number, seed = 5, follicular = false): Lesion[] {
  const out: Lesion[] = [];
  const hue: Hue = tone >= 4 ? 'violet' : 'red';
  if (g.erythema > 0) {
    const s = [0, 0.26, 0.46, 0.68][g.erythema] ?? 0.26;
    out.push({ k: 'macule', x: 118, y: 80, r: 58, aspect: 1.45, irr: 0.4, seed, hue, s, soft: true });
    if (g.erythema > 1) out.push({ k: 'macule', x: 92, y: 66, r: 30, aspect: 1.3, irr: 0.5, seed: seed + 3, hue, s: Math.min(0.9, s + 0.12), soft: true });
  }
  if (g.lichenification > 0) {
    const s = [0, 0.5, 0.8, 1][g.lichenification] ?? 0.5;
    out.push({ k: 'lichenified', x: 124, y: 82, r: 30 + g.lichenification * 9, aspect: 1.4, irr: 0.3, seed: seed + 9, hue: 'brown', s });
    if (g.lichenification === 3) out.push({ k: 'lichenified', x: 124, y: 82, r: 40, aspect: 1.35, irr: 0.3, seed: seed + 9, hue: 'brown', s });
  }
  if (g.papulation > 0) {
    const n = [0, 14, 30, 46][g.papulation] ?? 14;
    if (follicular) {
      for (let i = 0; i < 7; i++) for (let j = 0; j < 10; j++) if ((i * 7 + j * 3) % 5 < g.papulation + 1) out.push({ k: 'papule', x: 34 + j * 19 + (i % 2) * 9, y: 24 + i * 19, r: 2 + g.papulation * 0.35, hue: tone >= 4 ? 'gray' : hue, s: 0.45, seed: i * 10 + j });
    } else {
      out.push(...scatter(n, seed + 21, { x: 40, y: 26, w: 156, h: 108 }, 1.9, 2.4 + g.papulation * 0.55, 1.2).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, seed: p.seed, hue, s: 0.5 + g.erythema * 0.08 })));
    }
  }
  if (g.excoriation > 0) {
    const sets = g.excoriation;
    for (let k = 0; k < sets; k++) {
      const cx = [100, 150, 74][k] ?? 100, cy = [74, 104, 112][k] ?? 74;
      out.push(...line(3, cx, cy, cx + 9, cy + 15, { k: 'excoriation', r: 15 + g.excoriation * 2, rot: -28, seed: seed + 40 + k * 7 }));
    }
  }
  return out;
}

/* ───────────── 1. ad-map ───────────── */
interface AgeStage { id: string; from: number; name: string; age: Age; marks: Record<string, number>; spared: string; look: string; dark: string; clue: string; g: { erythema: number; papulation: number; excoriation: number; lichenification: number } }
const STAGES: AgeStage[] = [
  { id: 'infant', from: 0, name: 'Infant, 0 to 2 years', age: 'infant', marks: { cheeks: 1, forehead: 0.7, scalp: 0.6, chin: 0.4, neck: 0.4, chest: 0.35, abdomen: 0.3, armF: 0.3, forearmB: 0.8, armB: 0.6, elbow: 0.7, shin: 0.8, knee: 0.6, thighF: 0.4, calf: 0.4, upperBack: 0.3 }, spared: 'Diaper area, groin and armpits. The nose tip often stays clear.', look: 'Swollen, weeping, crusted patches of tiny papules and vesicles. Edges fade into dry skin.', dark: 'Gray-brown or violet patches with fine papules; the crust and scale are easier to see than the color.', clue: 'A rash that fills the folds, with no itch and good sleep, is seborrheic dermatitis, not this.', g: { erythema: 3, papulation: 3, excoriation: 1, lichenification: 0 } },
  { id: 'child', from: 2, name: 'Child, 2 to 11 years', age: 'child', marks: { antecubital: 1, popliteal: 1, neck: 0.7, nape: 0.6, wrist: 0.8, ankle: 0.7, chin: 0.35, handB: 0.4, buttocks: 0.25, thighB: 0.35 }, spared: 'Groin and armpits. Pinna and nose tip are rarely the main site.', look: 'Dry, scratched plaques in the creases, thicker each month they are scratched.', dark: 'Clusters of follicular bumps, and often the outer limbs rather than the creases. Pale or dark marks stay for months.', clue: 'Creases are the classic site, but extensor and follicular disease is common in Black children.', g: { erythema: 2, papulation: 2, excoriation: 2, lichenification: 2 } },
  { id: 'teen', from: 12, name: 'Adolescent and adult', age: 'adult', marks: { handB: 1, wrist: 0.7, antecubital: 0.8, popliteal: 0.7, neck: 0.9, nape: 0.8, forehead: 0.5, cheeks: 0.5, chin: 0.4, upperBack: 0.4, ankle: 0.4, foot: 0.3 }, spared: 'Groin and armpits.', look: 'Thick, leathery (lichenified) plaques on hands, neck, eyelids and creases.', dark: 'Dark brown to gray lichenified plaques and firm nodules; prurigo is more frequent.', clue: 'New eczema in an adult without atopy: think contact allergy, scabies, drugs, and cutaneous lymphoma before the label.', g: { erythema: 1, papulation: 1, excoriation: 2, lichenification: 3 } },
];
const AD_SITE: Record<string, string> = {
  cheeks: 'First site in most infants. Saliva and food add irritation.', scalp: 'Dry scale and scratch marks. Greasy yellow scale points to seborrheic dermatitis.', groin: 'Spared at every age: the area is kept moist and out of reach. A rash here has another cause: irritant, yeast, psoriasis or zinc deficiency.', axilla: 'Spared. Disease here suggests seborrheic dermatitis in an infant, contact allergy to a deodorant or fabric dye in an adult.',
  antecubital: 'The classic crease from about 2 years on.', popliteal: 'Knee creases: look when the child lies prone.', handB: 'Hand eczema is the lasting trace of childhood disease, worse with wet work.', elbow: 'Outer elbows: usual in infants and common on dark skin. Thick silvery scale here means psoriasis.', shin: 'Outer legs in infants who rub against the sheets.', neck: 'Lines of thick skin and ripple-like dark color in adolescents.', nape: 'Lichenified patch; also the site of lichen simplex.', wrist: 'Scratched by the other hand. Burrows here mean scabies.', palm: 'Palms and soles with itch in an infant: look for scabies.', sole: 'Glazed cracked forefoot in a child: juvenile plantar dermatosis.',
};
function AdMap() {
  const tone = useTone();
  const [years, setYears] = useState(1);
  const [pick, setPick] = useState('cheeks');
  const [form, setForm] = useState<'usual' | 'follicular' | 'healing'>('usual');
  const st = [...STAGES].reverse().find((s) => years >= s.from) ?? STAGES[0];
  const m = st.marks[pick] ?? 0;
  const lesions: Lesion[] = form === 'healing'
    ? [{ k: 'macule', x: 90, y: 70, r: 38, aspect: 1.4, hue: tone >= 3 ? 'brown' : 'pale', s: 0.55, irr: 0.35, seed: 3, soft: true }, { k: 'macule', x: 168, y: 104, r: 26, aspect: 1.3, hue: 'pale', s: 0.8, irr: 0.35, seed: 8, soft: true }]
    : form === 'follicular' ? eczema({ erythema: 1, papulation: 3, excoriation: st.g.excoriation, lichenification: 0 }, tone, 5, true) : eczema(st.g, tone);
  return (
    <Frame id="ad-map" title="Where it sits, and how it looks" sub="Move the age. The map moves from cheeks to creases to hands. Tap a region." src={['ec-mimics15', 'ec-davari20', 'ec-soc21']}>
      <ToneBar className="mb-3" />
      <Slider label="Age" value={years} min={0} max={40} unit={years === 1 ? ' year' : ' years'} onChange={setYears} hint={st.name} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <BodyMap age={st.age} marks={st.marks} hue={tone >= 4 ? 'violet' : 'red'} title={`Sites of atopic dermatitis: ${st.name}`} onPick={setPick} chosen={[pick]} />
          <p className="mt-2 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite"><b>{REGION_NAME[pick]}: </b>{m >= 0.7 ? 'main site at this age. ' : m > 0 ? 'often involved. ' : 'not a usual site at this age. '}{AD_SITE[pick] ?? ''}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={lesions} mm={60} title={`Close-up of atopic dermatitis, ${st.name}, ${form} form, on ${TONES[tone].name} skin`} />
          <Segmented value={form} onChange={setForm} label="Form" options={[{ v: 'usual', l: 'Usual' }, { v: 'follicular', l: 'Follicular' }, { v: 'healing', l: 'After it heals' }]} />
          <div>
            <Row k="Looks like">{form === 'healing' ? 'Flat patches, darker or paler than the skin around, no scale, no itch. Pigment change, not active disease: no steroid needed. It fades over months.' : form === 'follicular' ? 'Rows of 1 to 3 mm bumps, one at each hair follicle, rough like sandpaper. Color is skin-tone, gray or violet. Common on trunk and outer limbs of dark skin.' : tone >= 3 ? st.dark : st.look}</Row>
            <Row k="Spared">{st.spared}</Row>
            <Row k="Keep in mind">{st.clue}</Row>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. easi-lab ───────────── */
const z = (area: number, erythema: number, papulation: number, excoriation: number, lichenification: number): RegionScore => ({ area, erythema, papulation, excoriation, lichenification });
interface LabState { years: number; x: EasiInput; poem: number[] }
const EASI_PRESETS: { l: string; v: LabState }[] = [
  { l: 'Infant, 9 months', v: { years: 0, x: { head: z(60, 3, 2, 1, 0), upper: z(20, 2, 2, 1, 0), trunk: z(12, 1, 2, 0, 0), lower: z(25, 2, 2, 1, 0) }, poem: [4, 3, 1, 3, 1, 3, 4] } },
  { l: 'Boy, 7 years, creases', v: { years: 7, x: { head: z(5, 1, 1, 0, 0), upper: z(20, 2, 2, 2, 2), trunk: z(0, 0, 0, 0, 0), lower: z(20, 2, 2, 2, 2) }, poem: [4, 2, 2, 1, 2, 2, 3] } },
  { l: 'Woman, 34 years, hands and neck', v: { years: 34, x: { head: z(35, 2, 1, 1, 2), upper: z(40, 2, 2, 2, 3), trunk: z(10, 1, 1, 1, 1), lower: z(15, 2, 1, 1, 2) }, poem: [4, 4, 2, 1, 4, 3, 4] } },
];
const SIGN_TXT: Record<SignId, { l: string; h: string[] }> = {
  erythema: { l: 'Erythema', h: ['none', 'just visible', 'clearly there', 'deep and bright, or dusky violet'] },
  papulation: { l: 'Swelling and papules', h: ['flat', 'barely raised', 'clearly raised', 'thick, swollen'] },
  excoriation: { l: 'Scratch marks', h: ['none', 'few, shallow', 'several lines', 'many, some deep'] },
  lichenification: { l: 'Lichenification', h: ['none', 'lines a little deeper', 'criss-cross lines clear', 'leathery, folds stay'] },
};
const POEM_Q = ['Itch', 'Sleep disturbed', 'Bleeding', 'Weeping or oozing', 'Cracking', 'Flaking', 'Dry or rough'];
const POEM_D = ['0', '1-2', '3-4', '5-6', '7'];
/** How far the erythema color stands off the bare skin on this tone, against the lightest tone (100). */
function visible(tone: number) {
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const dist = (t: number) => { const a = rgb(TONES[t].base), b = rgb(lesionColor(t, t >= 4 ? 'violet' : 'red', 0.46)); return Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0)); };
  return Math.round((dist(tone) / Math.max(1, dist(0))) * 100);
}
function BandBar({ value }: { value: number }) {
  const stops = [0, 1, 7, 21, 50, 72]; const names = ['almost clear', 'mild', 'moderate', 'severe', 'very severe'];
  // square-root axis so the low bands can be read
  const X = (v: number) => 6 + (Math.sqrt(clamp(v, 0, 72)) / Math.sqrt(72)) * 348;
  return (
    <svg viewBox="0 0 360 54" className="h-auto w-full" role="img" aria-label={`EASI ${value.toFixed(1)}, ${easiBand(value).name}`}>
      <title>{`EASI ${value.toFixed(1)} on the severity scale`}</title>
      {names.map((n, i) => <g key={n}><rect x={X(stops[i])} y={18} width={X(stops[i + 1]) - X(stops[i])} height={14} fill={BAND_HUE[i + 1]} opacity={easiBand(value).i === i + 1 ? 1 : 0.35} /><text x={(X(stops[i]) + X(stops[i + 1])) / 2} y={47} textAnchor="middle" fontSize={i === 0 ? 8.5 : 9.5} fill="currentColor">{i === 0 ? '0-1' : n}</text></g>)}
      {stops.slice(1).map((s) => <text key={s} x={X(s)} y={13} textAnchor="middle" fontSize={8.5} className="text-muted-foreground" fill="currentColor">{s}</text>)}
      <path d={`M${X(value)},34 l-5,-20 h10 Z`} fill="currentColor" />
    </svg>
  );
}
function EasiLab() {
  const tone = useTone();
  const [s, setS] = useState<LabState>(EASI_PRESETS[1].v);
  const [reg, setReg] = useState<RegionId>('upper');
  const [bump, setBump] = useState(false);
  const w = weights(s.years); const r = s.x[reg];
  const set = (k: keyof RegionScore, v: number) => setS((p) => ({ ...p, x: { ...p.x, [reg]: { ...p.x[reg], [k]: v } } }));
  const seen: EasiInput = useMemo(() => {
    if (!bump) return s.x;
    const up = (q: RegionScore): RegionScore => ({ ...q, erythema: q.area > 0 && q.erythema > 0 ? Math.min(3, q.erythema + 1) : q.erythema });
    return { head: up(s.x.head), upper: up(s.x.upper), trunk: up(s.x.trunk), lower: up(s.x.lower) };
  }, [s.x, bump]);
  const total = easi(seen, s.years); const band = easiBand(total); const raw = easi(s.x, s.years);
  const poem = poemTotal(s.poem); const pb = poemBand(poem);
  const vis = visible(tone);
  const gap = Math.sign(pb.i - band.i) * (Math.abs(pb.i - band.i) >= 1 ? 1 : 0);
  return (
    <Frame id="easi-lab" title="EASI lab: grade the skin, get the score" sub="Four signs, four regions, one number from 0 to 72. The patch redraws with each grade." src={['ec-easiguide', 'ec-easidn', 'ec-poem13']}>
      <ToneBar className="mb-3" />
      <Presets items={EASI_PRESETS} onPick={(v) => { setS(v); setBump(false); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={s.years} min={0} max={70} unit=" years" onChange={(years) => setS({ ...s, years })} hint={s.years < 8 ? 'Under 8: head and neck count 0.2, legs 0.3' : '8 and older: head and neck count 0.1, legs 0.4'} />
          <Segmented value={reg} onChange={setReg} options={REGIONS.map((g) => ({ v: g.id, l: g.name }))} />
          <SkinPatch lesions={r.area > 0 ? eczema(seen[reg], tone, 5) : []} mm={60} title={`${reg} region: erythema ${r.erythema}, papules ${r.papulation}, scratch marks ${r.excoriation}, lichenification ${r.lichenification}, on ${TONES[tone].name} skin`} />
          <Slider label={`Share of the ${REGIONS.find((g) => g.id === reg)?.name.toLowerCase() ?? 'region'} with eczema`} value={r.area} min={0} max={100} unit="%" onChange={(v) => set('area', v)} hint={`Area score ${areaScore(r.area)} of 6. One palm with fingers is about 1% of the whole body.`} />
          <div>{SIGNS.map((k) => <Grade4 key={k} label={SIGN_TXT[k].l} hint={SIGN_TXT[k].h[r[k]]} value={r[k]} onChange={(v) => set(k, v)} />)}</div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2"><Stat label="EASI (0 to 72)" value={total.toFixed(1)} tone={BAND_HUE[band.i]} /><Stat label="Severity" value={band.name} tone={BAND_HUE[band.i]} /></div>
          <div className="text-foreground"><BandBar value={total} /></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[300px] text-sm">
              <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-medium">Region</th><th className="font-medium">Signs</th><th className="font-medium">Area</th><th className="font-medium">Weight</th><th className="text-right font-medium">Points</th></tr></thead>
              <tbody>{REGIONS.map((g) => <tr key={g.id} className={cn('border-t', g.id === reg && 'font-semibold')}><td className="py-1">{g.name}</td><td className="tabular-nums">{signSum(seen[g.id])}</td><td className="tabular-nums">x {areaScore(seen[g.id].area)}</td><td className="tabular-nums">x {w[g.id]}</td><td className="text-right tabular-nums">{regionEasi(g.id, seen[g.id], s.years).toFixed(1)}</td></tr>)}</tbody>
            </table>
          </div>
          <div className="rounded-xl border p-3">
            <div className="text-sm font-semibold">How tone hides erythema</div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[0, tone].map((t, i) => <figure key={i} className="min-w-0"><SkinPatch tone={t} lesions={r.erythema > 0 ? eczema({ erythema: r.erythema, papulation: 0, excoriation: 0, lichenification: 0 }, t) : []} title={`Erythema grade ${r.erythema} on ${TONES[t].name} skin`} /><figcaption className="mt-1 text-center text-xs text-muted-foreground">{i === 0 ? 'Same grade, very light skin' : `Your tone: ${vis}% of that contrast`}</figcaption></figure>)}
            </div>
            <div className="mt-2"><Toggle label="Raise erythema by one grade" hint="The scoring advice when dark skin makes you unsure" on={bump} onChange={setBump} /></div>
            <p className="mt-2 text-xs text-muted-foreground">{bump ? `Correction changes the total from ${raw.toFixed(1)} to ${total.toFixed(1)}.` : 'Look in bright, even light. Feel for warmth and swelling, and compare with uninvolved skin next to it.'} Contrast is measured from the drawing colors on this page.</p>
          </div>
          <details className="rounded-xl border p-3" open>
            <summary className="cursor-pointer text-sm font-semibold">{`POEM, the patient's own score: ${poem} of 28, ${pb.name}`}</summary>
            <p className="mt-1 text-xs text-muted-foreground">On how many of the last 7 days?</p>
            {POEM_Q.map((q, i) => (
              <div key={q} className="flex flex-wrap items-center justify-between gap-1 border-b py-1 text-sm last:border-0"><span>{q}</span>
                <span className="flex gap-0.5" role="radiogroup" aria-label={q}>{POEM_D.map((d, v) => <button key={d} type="button" role="radio" aria-checked={s.poem[i] === v} aria-label={`${q}: ${d} days`} onClick={() => setS({ ...s, poem: s.poem.map((o, k) => (k === i ? v : o)) })} className={cn('h-7 w-8 rounded-md border text-xs tabular-nums', s.poem[i] === v ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted')}>{d}</button>)}</span>
              </div>
            ))}
          </details>
          <Verdict tone={gap === 0 ? 'info' : 'warn'} title={gap === 0 ? 'Skin and patient agree' : gap > 0 ? 'The patient suffers more than the skin shows' : 'The skin looks worse than the week was'}>
            {gap > 0 ? 'Treat to the higher score. Ask about sleep, look again for missed erythema on dark skin, and check that treatment was not used just before the visit.' : gap < 0 ? 'EASI shows today, POEM the last 7 days: a new flare or thick old plaques explain the gap.' : 'EASI is today\'s skin, POEM is the last 7 days. Record both at each visit; an EASI-75 response means a fall of at least 75%.'}
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. itch-loop ───────────── */
const BLOCKS: { id: Block; l: string; h: string }[] = [
  { id: 'moist', l: 'Moisturizer', h: 'closes the barrier' }, { id: 'antiinf', l: 'Topical steroid or calcineurin inhibitor', h: 'turns all type 2 signals down' }, { id: 'bleach', l: 'Dilute bleach bath', h: 'staph side of the loop' },
  { id: 'il413', l: 'Dupilumab, tralokinumab, lebrikizumab', h: 'IL-13, dupilumab also IL-4' }, { id: 'il31', l: 'Nemolizumab', h: 'IL-31 receptor: itch' }, { id: 'jak', l: 'JAK inhibitor', h: 'several cytokines behind one enzyme' }, { id: 'nails', l: 'Short nails, wraps', h: 'scratch does less harm' }, { id: 'antihist', l: 'Antihistamine', h: 'watch what it changes' },
];
const NODE_TXT = ['Too little filaggrin and lipid: water leaves, irritants and allergens enter.', 'S. aureus lives on 70% of eczema plaques and 39% of clear skin in these patients. Its toxins feed the inflammation.', 'IL-4 and IL-13 cut filaggrin and antimicrobial peptides; IL-31 fires itch nerves.', 'Carried by IL-31, IL-4 and IL-13 on nerve endings, very little by histamine.', 'Tears the barrier open and thickens the skin.'];
const pos = (i: number): [number, number] => { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2; return [180 + Math.cos(a) * 112, 142 + Math.sin(a) * 104]; };
function ItchLoop() {
  const [on, setOn] = useState<Partial<Record<Block, boolean>>>({ moist: true });
  const [day, setDay] = useState(0);
  const [node, setNode] = useState(0);
  const [play, setPlay] = useState(!REDUCED);
  const DAYS = 28;
  const run = useMemo(() => loopRun(on, DAYS), [on]); const free = useMemo(() => loopRun({}, DAYS), []);
  const m = useMemo(() => linkMatrix(on), [on]);
  useEffect(() => {
    if (!play) return;
    let id = 0; let last = 0;
    const tick = (t: number) => {
      if (!document.hidden) { if (last === 0) last = t; if (t - last > 260) { last = t; setDay((d) => Math.min(DAYS, d + 1)); } }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [play]);
  useEffect(() => { if (day >= DAYS) setPlay(false); }, [day]);
  const now = run[Math.min(day, run.length - 1)];
  const toggle = (b: Block) => { setOn((o) => ({ ...o, [b]: !o[b] })); if (REDUCED) setDay(DAYS); else { setDay(0); setPlay(true); } };
  const itch = now[3];
  return (
    <Frame id="itch-loop" title="The itch-scratch loop" sub="Break a link and let four weeks run. A teaching model with chosen weights, not patient data." src={['ec-flg06', 'ec-staph16', 'ec-aaptx']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 360 290" className="h-auto w-full" role="group" aria-label="Loop of barrier, staph, type 2 signals, itch and scratching">
            <title>{`Loop on day ${day}: itch at ${Math.round(itch)} of 100`}</title>
            <defs><marker id="ec-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" fill={RED} /></marker></defs>
            {m.flatMap((row, i) => row.map((v, j) => {
              if (v < 0.1 || i === j) return null;
              const [x1, y1] = pos(i), [x2, y2] = pos(j); const d = Math.hypot(x2 - x1, y2 - y1) || 1; const ux = (x2 - x1) / d, uy = (y2 - y1) / d; const cx = (x1 + x2) / 2 - uy * 16, cy = (y1 + y2) / 2 + ux * 16; const flow = v * now[i] / 100;
              return <path key={`${i}-${j}`} d={`M${x1 + ux * 34},${y1 + uy * 34} Q${cx},${cy} ${x2 - ux * 38},${y2 - uy * 38}`} fill="none" stroke={RED} strokeWidth={0.8 + flow * 8} opacity={0.2 + clamp(flow * 1.4, 0, 0.75)} markerEnd="url(#ec-arrow)" />;
            }))}
            {LOOP_NODES.map((n, i) => { const [x, y] = pos(i); const v = now[i]; const words = n.split(' ');
              return (
                <g key={n} role="button" tabIndex={0} aria-label={`${n}, level ${Math.round(v)}`} className="cursor-pointer" onClick={() => setNode(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setNode(i); } }}>
                  <circle cx={x} cy={y} r={32} fill="hsl(var(--card))" stroke={node === i ? 'hsl(var(--primary))' : 'currentColor'} strokeOpacity={node === i ? 1 : 0.35} strokeWidth={node === i ? 2.5 : 1} />
                  <circle cx={x} cy={y} r={32 * Math.sqrt(clamp(v, 0, 100) / 100)} fill={RED} opacity={0.28} />
                  <text x={x} y={y - (words.length > 2 ? 7 : words.length > 1 ? 2 : 3)} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="currentColor">{words.length > 2 ? words.slice(0, 2).join(' ') : words[0]}</text>
                  {words.length > 1 && <text x={x} y={y + (words.length > 2 ? 4 : 9)} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="currentColor">{words.length > 2 ? words.slice(2).join(' ') : words[1]}</text>}
                  <text x={x} y={y + 21} textAnchor="middle" fontSize={9} className="text-muted-foreground" fill="currentColor">{Math.round(v)}</text>
                </g>
              ); })}
            <text x={180} y={138} textAnchor="middle" fontSize={12} fill="currentColor">day</text><text x={180} y={160} textAnchor="middle" fontSize={22} fontWeight={700} fill="currentColor">{day}</text>
          </svg>
          <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>{LOOP_NODES[node]}: </b>{NODE_TXT[node]}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-2">{BLOCKS.map((b) => <Chip key={b.id} on={!!on[b.id]} onClick={() => toggle(b.id)}>{b.l}<span className="block text-[11px] font-normal text-muted-foreground">{b.h}</span></Chip>)}</div>
          <div className="flex gap-2"><Button variant="outline" onClick={() => { if (day >= DAYS) setDay(0); setPlay((p) => !p); }}>{play ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run 28 days</>}</Button><Button variant="ghost" onClick={() => { setOn({}); setDay(0); }}><RotateCcw className="h-4 w-4" /> No treatment</Button></div>
          <Slider label="Day" value={day} min={0} max={DAYS} onChange={(v) => { setPlay(false); setDay(v); }} />
          <Plot w={360} h={170} x={[0, DAYS]} y={[0, 100]} xTicks={[0, 7, 14, 21, 28]} yTicks={[0, 50, 100]} xLabel="Day" yLabel="Itch (model)" title="Itch over 28 days with and without the chosen treatment">
            {(sx, sy) => <><path d={pathOf(free.map((v, i): [number, number] => [i, v[3]]), sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={2} strokeDasharray="5 4" /><path d={pathOf(run.map((v, i): [number, number] => [i, v[3]]), sx, sy)} fill="none" stroke={RED} strokeWidth={2.5} /><circle cx={sx(day)} cy={sy(itch)} r={4.5} fill={RED} /><text x={sx(27.5)} y={sy(free[DAYS][3]) + 14} textAnchor="end" fontSize={10} fill="currentColor">untreated</text></>}
          </Plot>
          <Verdict tone={on.antihist && !Object.entries(on).some(([k, v]) => v && k !== 'antihist') ? 'warn' : itch < 35 ? 'ok' : 'info'} title={on.antihist && !Object.entries(on).some(([k, v]) => v && k !== 'antihist') ? 'Nothing changed' : `Itch ${Math.round(itch)} of 100 on day ${day}`}>
            {on.antihist ? 'This itch does not run on histamine. A sedating dose brings sleep, not relief, and costs alertness at school. ' : ''}{on.moist && !on.antiinf && !on.il413 && !on.jak ? 'Moisturizer alone slows the loop but leaves the inflammation running: a flare needs an anti-inflammatory too.' : 'Two links cut together do more than either alone.'}
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. ad-or-else ───────────── */
const ELSE_PRESETS: { l: string; v: { age: AgeBand; on: Partial<Record<Clue, boolean>> } }[] = [
  { l: 'Infant, cheeks and shins', v: { age: 'infant', on: { cheeks: true, atopy: true, dry: true, itchNight: true } } },
  { l: 'Infant, mouth and diaper', v: { age: 'infant', on: { diaper: true, ftt: true, noItch: true } } },
  { l: 'Boy with eczema and petechiae', v: { age: 'infant', on: { cheeks: true, bleed: true, infections: true, itchNight: true } } },
  { l: 'Whole family itches', v: { age: 'child', on: { family: true, itchNight: true, burrow: true, flex: true } } },
  { l: 'Man of 58, never atopic', v: { age: 'adult', on: { lateOnset: true, hypo: true, nodes: true } } },
];
function AdOrElse() {
  const [s, setS] = useState(ELSE_PRESETS[0].v);
  const rank = rankMimics(s.age, s.on); const any = Object.values(s.on).some(Boolean); const max = Math.max(1, rank[0].score);
  const red = rank.filter((r) => r.m.red && r.score >= 3);
  const label = (c: Clue) => CLUES.find((q) => q.id === c)?.label.toLowerCase() ?? c;
  return (
    <Frame id="ad-or-else" title="Atopic dermatitis, or something else?" sub="Set the age, tap what you find. Teaching weights, not a validated score." src={['ec-mimics15', 'ec-ukwp19', 'ec-aafp20']}>
      <Presets items={ELSE_PRESETS} onPick={setS} />
      <Segmented value={s.age} onChange={(age) => setS({ ...s, age })} options={[{ v: 'infant', l: 'Under 2 years' }, { v: 'child', l: '2 to 11 years' }, { v: 'adult', l: '12 and older' }]} />
      <div className="mt-3 flex flex-wrap gap-2">{CLUES.map((c) => <Chip key={c.id} on={!!s.on[c.id]} onClick={() => setS({ ...s, on: { ...s.on, [c.id]: !s.on[c.id] } })}>{c.label}</Chip>)}</div>
      <div className="mt-4 space-y-2" aria-live="polite">
        {!any && <Verdict tone="info" title="No findings yet">Start with one question: does it itch? Without itch it is not atopic dermatitis.</Verdict>}
        {red.length > 0 && <Verdict tone="stop" title={`Do not call this eczema yet: ${red.map((r) => r.m.name.toLowerCase()).join(', ')}`}>Work it up now. The next step stands beside the name below.</Verdict>}
        {any && rank.filter((r) => r.score > 0).slice(0, 4).map((r, i) => (
          <div key={r.m.id} className={cn('rounded-xl border p-3', i === 0 && 'border-primary')}>
            <div className="flex items-baseline justify-between gap-2"><span className="font-semibold">{i + 1}. {r.m.name}</span><span className="text-xs text-muted-foreground">{r.score} {r.score === 1 ? 'point' : 'points'}</span></div>
            <div className="mt-1 h-2 rounded-full bg-muted"><div className="h-2 rounded-full" style={{ width: `${(r.score / max) * 100}%`, background: r.m.red ? RED : BLUE }} /></div>
            <div className="mt-1 text-xs text-muted-foreground">For: {r.hits.map(label).join('; ')}{r.misses.length > 0 ? `. Against: ${r.misses.map(label).join('; ')}` : ''}.</div>
            {i < 2 && <div className="mt-1"><FactBody body={r.m.next} /></div>}
          </div>
        ))}
        {any && rank[0].score === 0 && <Verdict tone="info" title="Nothing here fits yet">Look at the hair, nails, mucosa and growth chart, and ask who else itches.</Verdict>}
      </div>
    </Frame>
  );
}

/* ───────────── 5. ad-plan ───────────── */
const AGES = [0.25, 0.5, 0.75, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 30, 45, 60, 75];
const ageName = (y: number) => (y < 1 ? `${Math.round(y * 12)} months` : y === 1 ? '1 year' : `${y} years`);
interface PlanState extends PlanIn { ageIdx: number; kg: number; share: number }
const P0: PlanState = { ageIdx: 5, years: 3, kg: 15, easi: 11, sites: ['face', 'arms', 'legs'], share: 40, flares: 5, infected: false, herpes: false, failedTopical: false, failedBiologic: false, daysOff: 0 };
const PLAN_PRESETS: { l: string; v: PlanState }[] = [
  { l: 'Infant, first flare', v: { ...P0, ageIdx: 2, years: 0.75, kg: 8, easi: 6, sites: ['face', 'arms'], share: 40, flares: 1 } },
  { l: 'Age 3, monthly flares', v: P0 },
  { l: 'Age 8, crusted', v: { ...P0, ageIdx: 9, years: 8, kg: 27, easi: 18, sites: ['arms', 'legs', 'hands'], share: 30, infected: true, flares: 6 } },
  { l: 'Age 14, creams failed', v: { ...P0, ageIdx: 12, years: 14, kg: 52, easi: 26, sites: ['face', 'arms', 'trunk', 'legs'], share: 50, failedTopical: true } },
];
const nearest = (g: number) => Math.max(15, Math.ceil(g / 15) * 15);
function Ladder({ step }: { step: number }) {
  return (
    <svg viewBox="0 0 360 178" className="h-auto w-full" role="img" aria-label={`Treatment ladder: ${STEP_NAMES[step]}`}>
      <title>{`Step ${step} of 4: ${STEP_NAMES[step]}`}</title>
      {STEP_NAMES.map((n, i) => { const x = 6 + i * 70, y = 140 - i * 28; const here = i === step; const words = ['Skin care', 'Flare cream', 'Weekend cream', 'Wraps, light', 'Systemic'][i];
        return (
          <g key={n}>
            <rect x={x} y={y} width={68} height={172 - y} rx={5} fill={i <= step && !(i === 2 && step === 1) ? BAND_HUE[Math.min(5, i + 1)] : 'hsl(var(--muted))'} opacity={here ? 1 : i < step ? 0.4 : 0.9} />
            <text x={x + 34} y={y + 14} textAnchor="middle" fontSize={9.5} fontWeight={here ? 700 : 500} fill={here ? '#fff' : 'currentColor'}>{words}</text>
            <text x={x + 34} y={y + 26} textAnchor="middle" fontSize={9} fill={here ? '#fff' : 'currentColor'}>step {i}</text>
            {here && <g stroke="currentColor" strokeWidth={2} fill="none"><circle cx={x + 34} cy={y - 30} r={6} fill="currentColor" /><path d={`M${x + 34},${y - 24} v13 l-6,11 M${x + 34},${y - 11} l6,11 M${x + 25},${y - 18} h18`} /></g>}
          </g>
        ); })}
    </svg>
  );
}
function AdPlan() {
  const [s, setS] = useState<PlanState>(P0);
  const step = planStep(s); const band = easiBand(s.easi);
  const bodySites = s.sites.filter((k) => k !== 'face'); const face = s.sites.includes('face');
  const onceBody = gramsOnce(bodySites, s.years) * (s.share / 100); const onceFace = face ? gramsOnce(['face'], s.years) * (s.share / 100) : 0;
  const flareBody = gramsPerWeek(onceBody, 2, 7), flareFace = gramsPerWeek(onceFace, 2, 7); const weekend = gramsPerWeek(onceBody + onceFace, 1, 2);
  const whole = gramsPerWeek(gramsOnce(SITE_IDS, s.years), 1, 7);
  const st = bodySteroid(s.years, band.i); const dup = dupilumabDose(s.years, s.kg);
  const alt = [s.years >= 0.25 ? 'crisaborole twice a day (from 3 months)' : '', s.years >= 2 ? `tacrolimus ${s.years >= 16 ? '0.1%' : '0.03%'} or pimecrolimus twice a day` : '', s.years >= 6 ? 'roflumilast 0.15% once a day' : s.years >= 2 ? 'roflumilast 0.05% once a day' : '', s.years >= 2 ? 'ruxolitinib 1.5% twice a day on up to 20% of the skin' : '', s.years >= 2 ? 'tapinarof 1% once a day' : ''].filter(Boolean);
  const site = (k: SiteId) => setS({ ...s, sites: s.sites.includes(k) ? s.sites.filter((q) => q !== k) : [...s.sites, k] });
  const none = s.sites.length === 0;
  return (
    <Frame id="ad-plan" title="Build the plan" sub="Age, sites, severity and history give a step, the grams and a written action plan." src={['ec-aadped26', 'ec-aaptx', 'ec-ftu', 'ec-proactive11', 'ec-dupilabel']}>
      <Presets items={PLAN_PRESETS} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label={`Age: ${ageName(s.years)}`} value={s.ageIdx} min={0} max={AGES.length - 1} onChange={(ageIdx) => { const years = AGES[clamp(ageIdx, 0, AGES.length - 1)]; setS({ ...s, ageIdx, years, kg: usualWeight(years) }); }} hint="Slide through the ages where a label or a dose changes" />
          <Slider label="Weight" value={s.kg} min={4} max={110} unit=" kg" onChange={(kg) => setS({ ...s, kg })} />
          <Slider label={`EASI (${band.name})`} value={s.easi} min={0} max={60} onChange={(v) => setS({ ...s, easi: v })} accent={BAND_HUE[band.i]} />
          <Slider label="Flares in the last year" value={s.flares} min={0} max={12} onChange={(flares) => setS({ ...s, flares })} />
          <div className="text-sm font-medium">Sites with active eczema</div>
          <div className="flex flex-wrap gap-2">{SITE_IDS.map((k) => <Chip key={k} on={s.sites.includes(k)} onClick={() => site(k)}>{SITE_FTU[k].name}</Chip>)}</div>
          <Slider label="Share of these sites that needs cream" value={s.share} min={10} max={100} step={10} unit="%" onChange={(share) => setS({ ...s, share })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Honey crust, pustules" on={s.infected} onChange={(infected) => setS({ ...s, infected })} />
            <Toggle label="Punched-out erosions" hint="or painful clusters, fever" on={s.herpes} onChange={(herpes) => setS({ ...s, herpes })} />
            <Toggle label="Good topical care failed" hint="right strength, amount and weeks" on={s.failedTopical} onChange={(failedTopical) => setS({ ...s, failedTopical })} />
            <Toggle label="A biologic failed too" on={s.failedBiologic} onChange={(failedBiologic) => setS({ ...s, failedBiologic })} />
          </div>
        </div>
        <div className="min-w-0 space-y-3" aria-live="polite">
          {s.herpes ? (
            <Verdict tone="stop" title="Stop: treat as eczema herpeticum today">Acyclovir now, by mouth {acyclovirOral(s.kg)} mg four times a day if well with limited disease (from 2 years), or {acyclovirIv(s.kg)} mg IV every 8 hours. Same-day eye exam if the skin near the eye is involved. No calcineurin inhibitor, no JAK cream, no systemic steroid. The plan below resumes when the erosions have dried.</Verdict>
          ) : (
            <Verdict tone={step >= 3 ? 'warn' : 'ok'} title={`Step ${step}: ${STEP_NAMES[step]}`}>{step === 0 ? 'Skin is clear or almost clear. Daily moisturizer and a plan at hand.' : step === 1 ? 'Treat the flare fully, then stop.' : step === 2 ? 'Clear the flare first. Then treat the usual spots 2 times a week, on clear skin, to keep the next flare away.' : step === 3 ? 'Mid-potency steroid under damp cotton for days, not weeks, and a dermatology visit. Check adherence, infection and contact allergy.' : 'Topical care was real and did not hold. Systemic treatment is due, not a course of prednisone.'}</Verdict>
          )}
          <div className="text-foreground"><Ladder step={step} /></div>
          {!none && <div>
            {bodySites.length > 0 && <Row k="Body"><b>{st.name}</b> ({st.cls}), twice a day until smooth, usually a few days to 3 weeks. About <b>{Math.round(flareBody)} g a week</b>: prescribe {nearest(flareBody * 2)} g for 2 weeks.</Row>}
            {face && <Row k="Face, neck"><b>hydrocortisone 2.5% ointment</b> twice a day{s.years >= 2 ? `, or tacrolimus ${s.years >= 16 ? '0.1%' : '0.03%'}` : ''}. About <b>{Math.round(flareFace)} g a week</b>.</Row>}
            {step >= 2 && step < 4 && <Row k="Then"><b>2 evenings a week</b> on the spots that always return: about {Math.max(1, Math.round(weekend))} g a week.</Row>}
            <Row k="No steroid">{alt.length ? alt.join('; ') : 'nothing is labeled at this age'}.</Row>
            {step === 4 && <Row k="Systemic">{systemicOptions(s.years, s.failedBiologic).join('; ')}.{s.years < 18 && dup.dose > 0 ? ` Dupilumab at ${s.kg} kg: ${dup.load > 0 ? `${dup.load} mg first, then ` : ''}${dup.dose} mg every ${dup.every} weeks.` : ''}</Row>}
            {s.infected && <Row k="Infection">Swab, then an oral antistaphylococcal drug such as cephalexin for 7 to 10 days; culture guides change at 48 hours. Keep the steroid going. Topical antibiotics for one small spot only.</Row>}
          </div>}
          {none && <Verdict tone="info" title="Choose at least one site">The grams follow from the sites.</Verdict>}
          <p className="text-xs text-muted-foreground">Grams: adult fingertip units x 0.5 g x age share (a quarter in the first year, a third at 4 years, straight line to 16) x share of the site.</p>
        </div>
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl border">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b bg-muted/50 px-4 py-2"><span className="font-semibold">Eczema action plan</span><span className="text-xs text-muted-foreground">{ageName(s.years)}, {s.kg} kg</span></div>
        <div className="grid md:grid-cols-3">
          {([['Green: calm skin', GREEN, [`Moisturizer over the whole body at least once a day, within minutes after the bath: about ${Math.round(whole / 10) * 10 || 10} g a week.`, 'Bath or shower under 10 minutes, warm, not hot. Fragrance-free cleanser, no bubble bath.', step === 2 || step === 3 ? 'Flare cream on the usual spots every Tuesday and Friday evening.' : 'No flare cream on clear skin.']],
            ['Yellow: itch, rough or discolored patches', AMBER, [bodySites.length > 0 ? `Body: ${st.name} twice a day.` : 'Body: nothing active today.', face ? 'Face and neck: hydrocortisone 2.5% twice a day.' : 'Face: moisturizer only.', 'Go on until the skin feels smooth. Darker or paler marks alone are not a reason to go on.', 'No better in 2 weeks: call.']],
            ['Red: call today', RED, ['Small round sores that look punched out, or painful blisters.', 'Fever with worse eczema, spreading tenderness, pus.', 'Sore or red eye with sores near it: go now.', 'No sleep for 3 nights.']]] as [string, string, string[]][]).map(([t, c, list]) => (
            <div key={t} className="border-b p-3 last:border-0 md:border-b-0 md:border-r" style={{ borderTop: `5px solid ${c}` }}>
              <div className="font-semibold">{t}</div>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-sm">{list.map((q) => <li key={q}>{q}</li>)}</ul>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. ad-trials ───────────── */
const LABEL_AGE: Record<string, number> = { 'dupi-tot': 0.5, 'dupi-child': 0.5, 'dupi-teen': 0.5, tralo: 12, lebri: 12, nemo: 12, upa: 12, abro: 12 };
const TRIAL_NOTE: Record<string, string> = {
  'dupi-tot': 'Both groups used topical steroid. Conjunctivitis 5% against none.', 'dupi-child': 'Both groups used a medium-potency steroid, so the control rate is high.', 'dupi-teen': 'No topical steroid in either group. Conjunctivitis 9.8% against 4.7%.', tralo: 'No topical steroid allowed as background. Conjunctivitis did not rise through week 52.', lebri: 'Second trial (ADvocate2): 52.1% against 18.1%. Since June 2026 the US label allows maintenance every 8 weeks.', nemo: 'Both groups used topical steroid or calcineurin inhibitor. Itch eased from week 1. Second trial: 42% against 30%.', upa: 'The 30 mg dose reached 80%. Acne 7% against 2%. Boxed warning: serious infection, death, cancer, heart attack and stroke, clots.', abro: 'The 200 mg dose reached 63% at week 12. Nausea and acne are common. Same boxed warning as upadacitinib.',
};
function Icons({ value, base, title }: { value: number; base: number; title: string }) {
  const v = Math.round(clamp(value, 0, 100)), b = Math.round(clamp(base, 0, 100));
  return (
    <svg viewBox="0 0 170 170" className="h-auto w-full" role="img" aria-label={title}>
      <title>{title}</title>
      {Array.from({ length: 100 }, (_, i) => { const x = 10 + (i % 10) * 16.6, y = 10 + Math.floor(i / 10) * 16.6; const kind = i < Math.min(b, v) ? 0 : i < v ? 1 : 2;
        return <g key={i} fill={kind === 0 ? BLUE : kind === 1 ? GREEN : 'none'} stroke={kind === 2 ? 'currentColor' : 'none'} strokeOpacity={0.35}><circle cx={x} cy={y - 2.6} r={2.6} /><path d={`M${x - 4.4},${y + 6.5} q0,-6 4.4,-6 q4.4,0 4.4,6 Z`} />{kind === 1 && <path d={`M${x - 2},${y + 3.8} l1.6,1.6 l2.8,-3`} fill="none" stroke="#fff" strokeOpacity={1} strokeWidth={1} />}</g>;
      })}
    </svg>
  );
}
function AdTrials() {
  const [i, setI] = useState(0); const [age, setAge] = useState(4);
  const t = TRIALS[clamp(i, 0, TRIALS.length - 1)]; const n = nnt(t.active, t.control);
  return (
    <Frame id="ad-trials" title="What the systemic drugs achieve" sub="EASI-75 (at least 75% less eczema) in 100 people like those in each trial. Pick a trial." src={['ec-paller22', 'ec-paller20', 'ec-simpson20', 'ec-ecztra6', 'ec-advocate', 'ec-arcadia', 'ec-measureup', 'ec-jade1', 'ec-compare21']}>
      <Slider label="Age of your patient" value={age} min={1} max={18} unit={age === 18 ? ' or older' : ' years'} onChange={setAge} hint="Grayed trials: the drug is not labeled at this age in the US" />
      <div className="mt-3 flex flex-wrap gap-2">{TRIALS.map((q, k) => <button key={q.id} type="button" aria-pressed={k === i} onClick={() => setI(k)} className={cn('rounded-xl border px-3 py-1.5 text-left text-xs transition', k === i ? 'border-primary bg-primary/10' : 'hover:bg-muted', age < LABEL_AGE[q.id] && 'opacity-45')}><span className="block text-sm font-medium">{q.drug}</span>{q.name}</button>)}</div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="grid min-w-0 grid-cols-2 gap-3 text-foreground">
          <div><Icons value={t.control} base={t.control} title={`${Math.round(t.control)} of 100 respond on placebo`} /><div className="text-center text-sm"><b>{t.control}%</b> placebo{t.topical ? ' + topical' : ''}</div></div>
          <div><Icons value={t.active} base={t.control} title={`${Math.round(t.active)} of 100 respond on ${t.drug}`} /><div className="text-center text-sm"><b>{t.active}%</b> {t.drug}{t.topical ? ' + topical' : ''}</div></div>
          <div className="col-span-2 flex flex-wrap gap-3 text-xs text-muted-foreground"><span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full" style={{ background: BLUE }} />would respond anyway</span><span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full" style={{ background: GREEN }} />respond because of the drug</span><span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full border" />no response</span></div>
        </div>
        <div className="min-w-0 space-y-3" aria-live="polite">
          <div className="grid grid-cols-2 gap-2"><Stat label="Extra responders per 100" value={(t.active - t.control).toFixed(0)} tone={GREEN} /><Stat label="Treat to gain one" value={n} /></div>
          <div><Row k="Trial">{t.name}, week {t.week}</Row><Row k="Patients">{t.who}</Row><Row k="Given as">{t.route}</Row>{t.ci && <Row k="Difference">{t.ci}, 95% CI</Row>}<Row k="Read with">{TRIAL_NOTE[t.id]}</Row></div>
          {age < LABEL_AGE[t.id] && <Verdict tone="warn" title={`Not labeled at ${age} years`}>US label from {LABEL_AGE[t.id]} years. At this age dupilumab is the labeled systemic drug (from 6 months).</Verdict>}
          <Verdict tone="info" title="Do not rank these drugs by their bars">The trials differ in age, severity, week of reading and background cream: a steroid in both arms lifts the placebo bar and shrinks the gap. Only a head-to-head trial compares. In JADE COMPARE (838 people, all on topicals, week 12) 58.1% responded to dupilumab, 58.7% to abrocitinib 100 mg, 70.3% to 200 mg and 27.1% to placebo. <Cite ids={['ec-compare21']} /></Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. herpeticum-drill ───────────── */
interface DrillStep { q: string; c: { t: string; ok?: boolean; f: string; h: number }[] }
const drillSteps = (kg: number, eye: boolean, sick: boolean): DrillStep[] => [
  { q: 'What do you see?', c: [{ t: 'Honey crust: impetigo on eczema', f: 'Crust is there, but under it sit many round erosions of one size. A positive bacterial culture would not rule herpes out either.', h: 2 }, { t: 'Round erosions, all 1 to 3 mm', ok: true, f: 'Monomorphic, punched-out, grouped, painful: herpes simplex spreading over eczema.', h: 0 }, { t: 'An ordinary flare', f: 'A flare itches and has fuzzy edges. This hurts and worsened within a day.', h: 6 }] },
  { q: 'Which test, right now?', c: [{ t: 'Unroof a vesicle or rub an erosion base: HSV PCR and bacterial culture', ok: true, f: 'PCR is the best test. Add VZV or enterovirus PCR if the picture is unclear: coxsackievirus A6 imitates this.', h: 0 }, { t: 'HSV serology', f: 'Antibodies do not tell you what is in the skin today.', h: 3 }, { t: 'Skin biopsy', f: 'Slow and rarely needed.', h: 12 }] },
  { q: 'When does treatment start?', c: [{ t: 'When the PCR is back', f: 'In 1,331 hospitalized children each day of delay lengthened the stay: 11% with one day, 41% when treatment began on day 3.', h: 24 }, { t: 'If fever develops', f: 'Fever can be absent early. Suspicion is enough to treat.', h: 24 }, { t: 'Now, on suspicion', ok: true, f: 'Antiviral within the hour. Stop later if the test is negative.', h: 0 }] },
  { q: `Weight ${kg} kg${sick ? ', febrile and drinking poorly' : ', looks well, one arm and cheek'}. Which order?`, c: sick || eye
    ? [{ t: `Acyclovir ${acyclovirIv(kg)} mg IV every 8 hours, admit`, ok: true, f: `10 mg/kg per dose, with IV fluid and creatinine. ${eye ? 'Skin near the eye is involved too.' : ''} Change to oral when no new lesions form; 7 to 14 days in all.`, h: 0 }, { t: 'Acyclovir 5% cream five times a day', f: 'Cream does nothing for a spreading infection.', h: 24 }, { t: 'Oral treatment and a visit next week', f: `A sick child${eye ? ' or one with sores near the eye' : ''} needs IV treatment and eyes on the skin every day.`, h: 24 }]
    : [{ t: 'Admit for foscarnet', f: 'Foscarnet is for proven acyclovir resistance.', h: 6 }, { t: `Acyclovir ${acyclovirOral(kg)} mg by mouth four times a day`, ok: true, f: `20 mg/kg per dose, at most 800 mg, from 2 years. ${kg < 12 ? 'At this weight the child may be younger: discuss admission.' : 'See the child again within 24 hours.'} Course 7 to 14 days.`, h: 0 }, { t: 'Acyclovir 5% cream five times a day', f: 'Cream does nothing for a spreading infection.', h: 24 }] },
  { q: eye ? 'Two erosions sit on the upper lid.' : 'The nearest erosion is on the lower cheek.', c: [{ t: eye ? 'Eye clinic today, fluorescein exam' : 'Ask about pain and light, look at both eyes', ok: true, f: eye ? 'Herpes keratitis scars the cornea. Same-day ophthalmology.' : 'No pain, clear eye, skin near the eye free: check again at each visit. Send to the eye clinic the day that changes.', h: 0 }, { t: 'Steroid eye drops for the redness', f: 'Steroid drops feed herpes of the cornea.', h: 24 }, { t: 'Eye clinic in 2 weeks', f: 'Damage is done in days.', h: 24 }] },
  { q: 'What about the eczema treatment and the crust?', c: [{ t: 'Prednisone to calm the eczema', f: 'Systemic steroid can help the virus spread.', h: 24 }, { t: 'Keep tacrolimus going', f: 'Calcineurin inhibitors and ruxolitinib cream are contraindicated during herpes.', h: 12 }, { t: 'Pause tacrolimus and JAK cream, treat staph if signs are there', ok: true, f: 'Staph infection was found in 30% of the children, bacteremia in 3.9%. Topical steroid on eczema away from open sores did not prolong the stay.', h: 0 }] },
];
const DRILL_PRESETS = [{ l: 'Boy, 4 years, well', v: { kg: 16, eye: false, sick: false } }, { l: 'Girl, 14 months, febrile', v: { kg: 10, eye: false, sick: true } }, { l: 'Teen, lid involved', v: { kg: 55, eye: true, sick: false } }];
function HerpeticumDrill() {
  const tone = useTone();
  const [p, setP] = useState(DRILL_PRESETS[0].v); const [k, setK] = useState(0); const [hours, setHours] = useState(0); const [pick, setPick] = useState<number | null>(null); const [miss, setMiss] = useState(0);
  const steps = useMemo(() => drillSteps(p.kg, p.eye, p.sick), [p]); const done = k >= steps.length; const st = steps[Math.min(k, steps.length - 1)];
  const reset = () => { setK(0); setHours(0); setPick(null); setMiss(0); };
  const change = (v: typeof p) => { setP(v); reset(); };
  const spread = Math.min(1, hours / 48);
  const lesions: Lesion[] = useMemo(() => {
    const hue: Hue = tone >= 4 ? 'violet' : 'red';
    const out: Lesion[] = [{ k: 'macule', x: 116, y: 80, r: 56, aspect: 1.5, irr: 0.35, seed: 4, hue, s: 0.4, soft: true }];
    const groups: [number, number, number][] = [[84, 60, 26], [140, 86, 28], [96, 118, 22], [186, 48, 22], [196, 118, 22]];
    groups.slice(0, 2 + Math.round(spread * 3)).forEach(([x, y, r], g) => { scatter(13 + Math.round(spread * 5), 31 + g * 13, { x: x - r, y: y - r, w: r * 2, h: r * 2 }, 3.1, 3.9, 0.7).forEach((q, i) => { out.push(i % 6 === 5 ? { k: 'vesicle', x: q.x, y: q.y, r: q.r, seed: q.seed } : { k: 'ulcer', x: q.x, y: q.y, r: q.r, irr: 0.05, seed: q.seed, hue }); if (i % 5 === 2) out.push({ k: 'crust', x: q.x + 1, y: q.y + 1, r: q.r * 0.7, hue: 'brown', seed: q.seed }); }); });
    return out;
  }, [tone, spread]);
  const choose = (i: number) => { if (pick !== null) return; setPick(i); if (!st.c[i].ok) { setHours((h) => h + st.c[i].h); setMiss((q) => q + 1); } };
  return (
    <Frame id="herpeticum-drill" title="Eczema herpeticum drill" sub="Six decisions. Wrong ones cost hours, and the sores spread." src={['ec-aronson11', 'ec-niceqs44', 'ec-ehdose20', 'ec-aaptx']}>
      <ToneBar className="mb-3" />
      <Presets items={DRILL_PRESETS} onPick={change} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={lesions} mm={65} title={`Grouped punched-out erosions of 2 to 3 mm on eczema, ${TONES[tone].name} skin, after ${hours} hours lost`} />
          <div className="grid grid-cols-2 gap-2"><Stat label="Hours lost" value={hours} tone={hours > 0 ? RED : GREEN} /><Stat label="Wrong turns" value={miss} /></div>
          <Slider label="Weight" value={p.kg} min={5} max={80} unit=" kg" onChange={(kg) => change({ ...p, kg })} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Fever, unwell" on={p.sick} onChange={(sick) => change({ ...p, sick })} /><Toggle label="Sores near the eye" on={p.eye} onChange={(eye) => change({ ...p, eye })} /></div>
        </div>
        <div className="min-w-0" aria-live="polite">
          {done ? (
            <Verdict tone={hours === 0 ? 'ok' : 'warn'} title={hours === 0 ? 'Treated without delay' : `${hours} hours lost`}>
              <ul className="list-disc space-y-1 pl-4"><li>See uniform punched-out erosions: name it.</li><li>Swab, then acyclovir at once: {p.sick || p.eye ? `${acyclovirIv(p.kg)} mg IV every 8 hours` : `${acyclovirOral(p.kg)} mg by mouth four times a day`}.</li><li>Eye exam the same day if the lids or the skin near them are involved.</li><li>Look for staph. Pause calcineurin inhibitors and JAK cream.</li><li>Warn the family: about half have it again.</li></ul>
              <div className="mt-3"><Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /> Again</Button></div>
            </Verdict>
          ) : (
            <div>
              <div className="mb-1 text-xs text-muted-foreground">Step {k + 1} of {steps.length}</div>
              <div className="mb-2 font-semibold">{st.q}</div>
              <div className="space-y-2">{st.c.map((c, i) => <button key={c.t} type="button" disabled={pick !== null} onClick={() => choose(i)} className={cn('w-full rounded-xl border p-3 text-left text-sm transition', pick === null && 'hover:border-primary hover:bg-primary/5', pick !== null && c.ok && 'ring-2 ring-emerald-500', pick === i && !c.ok && 'ring-2 ring-rose-500')}>{c.t}</button>)}</div>
              {pick !== null && st.c[pick] && <div className="fade-in mt-3 rounded-xl bg-muted/60 p-3 text-sm"><b>{st.c[pick].ok ? 'Right. ' : `Not this. ${st.c[pick].h} hours lost. `}</b>{st.c[pick].f}{!st.c[pick].ok && <span className="mt-1 block">{st.c.find((c) => c.ok)?.f}</span>}<div className="mt-2 flex justify-end"><Button onClick={() => { setK(k + 1); setPick(null); }}>Next <ArrowRight className="h-4 w-4" /></Button></div></div>}
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. patch-test-lab ───────────── */
const ALLERGENS = ['Nickel sulfate', 'Cobalt chloride', 'Potassium dichromate', 'Gold sodium thiosulfate', 'Methylisothiazolinone (MI)', 'MCI/MI', 'Formaldehyde', 'Quaternium-15', 'Diazolidinyl urea', 'Imidazolidinyl urea',
  'DMDM hydantoin', 'Bronopol', 'Iodopropynyl butylcarbamate', 'Paraben mix', 'Phenoxyethanol', 'Sodium metabisulfite', 'Thimerosal', 'Fragrance mix I', 'Fragrance mix II', 'Balsam of Peru',
  'Linalool hydroperoxides', 'Limonene hydroperoxides', 'Benzyl salicylate', 'Jasmine', 'Peppermint oil', 'Ylang-ylang', 'Tea tree oil', 'Lavender', 'Carba mix', 'Thiuram mix',
  'Mercapto mix', 'Mercaptobenzothiazole', 'Black rubber mix', 'Dialkyl thioureas', 'Diphenylguanidine', 'p-Phenylenediamine (PPD)', 'Toluene diamine', 'Disperse blue 106', 'Disperse yellow 3', 'Dimethylol urea resin',
  'Colophony (rosin)', 'Epoxy resin', 'Butylphenol resin', '2-HEMA (acrylate)', 'Methyl methacrylate', 'Ethyl acrylate', 'Ethyl cyanoacrylate', 'Tosylamide resin', 'Neomycin', 'Bacitracin',
  'Polymyxin B', 'Benzocaine', 'Dibucaine', 'Lidocaine', 'Pramoxine', 'Quinoline mix', 'Chlorhexidine', 'Tixocortol pivalate', 'Budesonide', 'Hydrocortisone butyrate',
  'Clobetasol', 'Desoximetasone', 'Lanolin alcohol', 'Propylene glycol', 'Cocamidopropyl betaine', 'Amidoamine', 'Decyl glucoside', 'Lauryl polyglucose', 'Sorbitan sesquioleate', 'Tocopherol (vitamin E)',
  'Ethylhexylglycerin', 'Propolis', 'Shellac', 'Carmine', 'Compositae mix', 'Parthenolide', 'Sesquiterpene lactones', 'Benzophenone-3', 'Benzophenone-4', 'Ethylenediamine'];
interface Hit { a: string; g: [Grade, Grade, Grade]; rel: string; avoid: string }
interface PatchCase { id: string; l: string; who: string; active: boolean; hits: Hit[]; report: string }
const PT_CASES: PatchCase[] = [
  { id: 'nurse', l: 'Nurse, hands and eyelids', who: 'Woman, 29, brown skin. Eczema of the hands for 8 months, now the eyelids. Washes 40 times a shift, wears rubber gloves, uses a shampoo and a hand soap from a pump.', active: false, report: 'Current cause: MI in soap and shampoo, and carbamates in the gloves. Nickel explains the old earring rash, not the hands. The surfactant only irritated.', hits: [
    { a: 'Methylisothiazolinone (MI)', g: ['+', '++', '++'], rel: 'Current. In the pump soap and the shampoo: hands touch it, the lids get the rinse.', avoid: 'Rinse-off soap and shampoo, wet wipes, water-based paint and glue listing methylisothiazolinone.' },
    { a: 'MCI/MI', g: ['?', '+', '+'], rel: 'Same family as MI.', avoid: 'Same products as MI.' },
    { a: 'Carba mix', g: ['-', '+', '+'], rel: 'Current. Rubber gloves; rash stops at the wrist.', avoid: 'Rubber gloves cured with carbamates or thiurams. Use accelerator-free nitrile or vinyl.' },
    { a: 'Nickel sulfate', g: ['+', '++', '+'], rel: 'Past. Earlobes itched with cheap earrings at 15.', avoid: 'Cheap jewelry, buckles, jeans buttons. Test metal with a dimethylglyoxime swab.' },
    { a: 'Cocamidopropyl betaine', g: ['IR', '-', '-'], rel: 'None. A surfactant that irritated under the patch.', avoid: 'No need to avoid.' }] },
  { id: 'girl', l: 'Girl, 11, navel and lids', who: 'Girl, 11, dark brown skin. Atopic dermatitis since infancy. A thick, dark, itchy patch below the navel for a year, and new scaly dark eyelids since a scented body mist.', active: false, report: 'Nickel from the jeans button and oxidized linalool from the mist. Neomycin showed up only on day 7: without that reading her next "infected" scrape would have flared under the ointment.', hits: [
    { a: 'Nickel sulfate', g: ['+', '++', '++'], rel: 'Current. The button of her jeans sits on the patch.', avoid: 'Metal buttons and belts against skin, cheap jewelry, some phones and tablets. Tuck in a cotton shirt.' },
    { a: 'Linalool hydroperoxides', g: ['?', '+', '+'], rel: 'Current. Scent that turned allergenic in air; hands and mist reach the lids.', avoid: 'All scented products, "natural" oils and lavender included. Read fragrance-free, not unscented.' },
    { a: 'Neomycin', g: ['-', '-', '+'], rel: 'Future. Late reaction, no use at present.', avoid: 'Triple-antibiotic ointment. Plain petrolatum does the job.' },
    { a: 'Fragrance mix I', g: ['?', '?', '-'], rel: 'Doubtful, but the scent allergy is already proven.', avoid: 'Covered by fragrance-free advice.' },
    { a: 'Cobalt chloride', g: ['IR', '-', '-'], rel: 'None. Tiny violet or red dots at the pores are a known cobalt irritant sign.', avoid: 'No need to avoid.' }] },
  { id: 'leg', l: 'Man, 62, leg ulcer', who: 'Man, 62, light skin. Venous ulcer treated for a year with seven creams. Weeping eczema up to the knee and spreading spots on the arms on the day the patches went on.', active: true, report: 'Seven positives on inflamed skin: an excited, or angry, back. Do not hand him seven lifelong bans. Calm the eczema and test each one again alone. Usually only some hold.', hits: [
    { a: 'Neomycin', g: ['+', '++', '++'], rel: 'Likely current: it was on the ulcer.', avoid: 'All neomycin and related aminoglycoside ointments.' },
    { a: 'Bacitracin', g: ['-', '+', '++'], rel: 'Likely current. Often positive with neomycin because both sit in one tube.', avoid: 'Double and triple antibiotic ointments.' },
    { a: 'Lanolin alcohol', g: ['?', '+', '+'], rel: 'Possible. In the leg cream.', avoid: 'Wool fat, wool alcohol creams, if the repeat test holds.' },
    { a: 'Balsam of Peru', g: ['?', '+', '?'], rel: 'Uncertain until repeated.', avoid: 'Scented products, if the repeat test holds.' },
    { a: 'Fragrance mix I', g: ['+', '+', '?'], rel: 'Uncertain until repeated.', avoid: 'Scented products, if the repeat test holds.' },
    { a: 'Colophony (rosin)', g: ['?', '+', '?'], rel: 'Uncertain until repeated.', avoid: 'Adhesive plasters with rosin, if the repeat test holds.' },
    { a: 'Paraben mix', g: ['?', '+', '-'], rel: 'Uncertain until repeated.', avoid: 'Nothing yet.' }] },
  { id: 'boy', l: 'Boy, 15, worse with cream', who: 'Boy, 15, medium brown skin. Flexural eczema that spreads each time he uses his hydrocortisone cream.', active: false, report: 'Allergy to the steroid itself, seen only on day 7: the drug calms its own reaction early on, so the edge or the late reading gives it away. Change the steroid group, not the strength.', hits: [
    { a: 'Tixocortol pivalate', g: ['-', '?', '++'], rel: 'Current. Marker for hydrocortisone allergy.', avoid: 'Hydrocortisone, prednisolone and relatives on the skin. Mometasone or desoximetasone usually work.' },
    { a: 'Budesonide', g: ['-', '-', '-'], rel: 'Negative.', avoid: 'No need to avoid.' },
    { a: 'Propylene glycol', g: ['IR', '-', '-'], rel: 'None. It irritates under a patch.', avoid: 'No need to avoid. An ointment without it still stings less.' }] },
];
const READS = [{ v: '0', l: 'On' }, { v: '48', l: '48 h' }, { v: '96', l: '96 h' }, { v: '168', l: 'Day 7' }] as const;
type ReadT = (typeof READS)[number]['v'];
const GRADE_TXT: Record<Grade, string> = { '-': 'nothing', '?': 'faint flat color', '+': 'raised, firm, maybe papules', '++': 'raised with papules and vesicles', '+++': 'large blister or ulcer', IR: 'pustules, dots at the pores, or flat glazed skin' };
function gradeLesions(g: Grade, tone: number, seed: number): Lesion[] {
  const hue: Hue = tone >= 4 ? 'violet' : 'red'; const x = 120, y = 80;
  if (g === '-') return [];
  if (g === '?') return [{ k: 'macule', x, y, r: 34, hue, s: 0.22, irr: 0.1, seed, soft: true }];
  if (g === 'IR') return [{ k: 'macule', x, y, r: 36, hue, s: 0.35, irr: 0.02, seed }, ...scatter(16, seed + 3, { x: x - 26, y: y - 26, w: 52, h: 52 }, 1.3, 2.1, 3).map((p, i): Lesion => ({ k: i % 3 === 0 ? 'pustule' : 'purpura', x: p.x, y: p.y, r: p.r, seed: p.seed }))];
  const base: Lesion = { k: 'plaque', x, y, r: g === '+' ? 36 : g === '++' ? 41 : 46, hue, s: g === '+' ? 0.45 : 0.6, irr: g === '+' ? 0.1 : 0.22, seed };
  const pap = scatter(g === '+' ? 14 : 18, seed + 7, { x: x - 28, y: y - 28, w: 56, h: 56 }, 1.8, 2.6, 1.6).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, hue, s: 0.65, seed: p.seed }));
  if (g === '+') return [base, ...pap];
  const ves = scatter(g === '++' ? 15 : 8, seed + 17, { x: x - 30, y: y - 30, w: 60, h: 60 }, 2.2, 3.8, 2).map((p): Lesion => ({ k: 'vesicle', x: p.x, y: p.y, r: p.r, seed: p.seed }));
  return g === '++' ? [base, ...pap, ...ves] : [base, { k: 'bulla', x, y, r: 26, seed: seed + 2, irr: 0.15 }, ...ves];
}
function PatchTestLab() {
  const tone = useTone(); const t = TONES[tone];
  const [ci, setCi] = useState(0); const [read, setRead] = useState<ReadT>('0'); const [cell, setCell] = useState(0); const [marks, setMarks] = useState<Record<string, Grade>>({}); const [report, setReport] = useState(false);
  const c = PT_CASES[clamp(ci, 0, PT_CASES.length - 1)]; const ri = read === '48' ? 0 : read === '96' ? 1 : 2; const on = read === '0';
  const hitOf = (i: number) => c.hits.find((h) => h.a === ALLERGENS[i]);
  const gradeAt = (i: number): Grade => (on ? '-' : hitOf(i)?.g[ri] ?? '-');
  const name = ALLERGENS[clamp(cell, 0, 79)]; const now = gradeAt(cell); const key = `${c.id}|${read}|${cell}`; const mine = marks[key];
  const positives = c.hits.filter((h) => isPositive(h.g[1])).length; const angry = angryBack(positives, c.active);
  const pick = (i: number) => { setCi(i); setRead('0'); setCell(0); setMarks({}); setReport(false); };
  const hue: Hue = tone >= 4 ? 'violet' : 'red';
  const right = Object.entries(marks).filter(([k, g]) => { const [, rt, cc] = k.split('|'); const h = hitOf(Number(cc)); const true_ = h?.g[rt === '48' ? 0 : rt === '96' ? 1 : 2] ?? '-'; return true_ === g; }).length;
  return (
    <Frame id="patch-test-lab" title="Patch test lab" sub="80 chambers on the back. Read at 48 h, 96 h and day 7, grade what you see, then name the products to avoid." src={['ec-truetest', 'ec-patchdn', 'ec-acds20', 'ec-nacdg26']}>
      <ToneBar className="mb-3" />
      <Presets items={PT_CASES.map((q, i) => ({ l: q.l, v: i }))} onPick={pick} />
      <p className="mb-3 rounded-xl bg-muted/60 p-3 text-sm">{c.who}</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented value={read} onChange={(v) => setRead(v)} label="Reading" options={READS.map((r) => ({ v: r.v, l: r.l }))} />
          <svg viewBox="0 0 360 300" className="h-auto w-full rounded-xl" role="group" aria-label={`Back with 80 test sites, reading ${read === '0' ? 'patches on' : read}`}>
            <title>{`Patch test back, ${READS.find((r) => r.v === read)?.l ?? ''}`}</title>
            <rect width={360} height={300} fill="hsl(var(--muted))" />
            <path d="M58,0 C40,18 14,20 8,48 L14,300 L346,300 L352,48 C346,20 320,18 302,0 Z" fill={t.base} />
            <path d="M180,0 V300" stroke={t.line} strokeWidth={1.6} opacity={0.35} />
            {ALLERGENS.map((a, i) => { const col = i % 10, row = Math.floor(i / 10); const x = 36 + col * 31 + (col > 4 ? 9 : 0), y = 40 + row * 32; const g = gradeAt(i); const pos = isPositive(g);
              return (
                <g key={a} role="button" tabIndex={0} aria-label={`Site ${i + 1}, ${a}`} aria-pressed={cell === i} className="cursor-pointer outline-none focus-visible:stroke-[2.5px]" onClick={() => setCell(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCell(i); } }}>
                  <title>{`${i + 1}. ${a}`}</title>
                  <rect x={x - 14} y={y - 14} width={28} height={28} rx={4} fill={on ? '#f3efe6' : t.base} fillOpacity={on ? 0.94 : 0.01} stroke={cell === i ? 'hsl(var(--primary))' : t.line} strokeOpacity={cell === i ? 1 : 0.35} strokeWidth={cell === i ? 2.4 : 0.6} />
                  {on && <circle cx={x} cy={y} r={8} fill="#d9d9dd" stroke="#a7a7ad" strokeWidth={0.8} />}
                  {!on && g === '?' && <circle cx={x} cy={y} r={8} fill={lesionColor(tone, hue, 0.25)} />}
                  {!on && g === 'IR' && <><circle cx={x} cy={y} r={8.5} fill={lesionColor(tone, hue, 0.35)} />{[[-3, -3], [3, -2], [0, 3], [-4, 2], [4, 4]].map(([dx, dy]) => <circle key={`${dx}${dy}`} cx={x + dx} cy={y + dy} r={1.1} fill="#f2e6b0" />)}</>}
                  {!on && pos && <><circle cx={x + 0.8} cy={y + 1.2} r={g === '+' ? 9 : 11.5} fill="#000" opacity={0.2} /><circle cx={x} cy={y} r={g === '+' ? 9 : 11.5} fill={lesionColor(tone, hue, g === '+' ? 0.5 : 0.72)} />{g !== '+' && [[-4, -3], [3, -4], [0, 2], [5, 3], [-5, 4]].map(([dx, dy]) => <circle key={`${dx}${dy}`} cx={x + dx} cy={y + dy} r={1.7} fill="#fff3d2" opacity={0.9} />)}</>}
                  <text x={x - 12} y={y - 7} fontSize={9} fill={on ? '#555' : tone > 3 ? '#f3e3d6' : '#4b3226'} opacity={0.85}>{i + 1}</text>
                </g>
              ); })}
          </svg>
          <p className="text-xs text-muted-foreground">The order on this back is ours; the names follow the core series of the American Contact Dermatitis Society. A commercial ready-made test has 35 allergens and is labeled from 6 years.</p>
        </div>
        <div className="min-w-0 space-y-3" aria-live="polite">
          <div className="font-semibold">{cell + 1}. {name}</div>
          {on ? <Verdict tone="info" title="Patches on for 48 hours">Keep the back dry, no sport, no sun, no steroid cream on the back for a week before. Oral prednisone under 10 mg a day if it cannot be stopped. Then choose a reading above.</Verdict> : (
            <>
              <SkinPatch lesions={gradeLesions(now, tone, cell + 3)} mm={30} title={`Close-up of site ${cell + 1} at this reading on ${t.name} skin`} />
              <div className="text-sm font-medium">Your grade</div>
              <div className="flex flex-wrap gap-1.5">{GRADES.map((g) => <button key={g} type="button" aria-label={`Grade ${g === '-' ? 'negative' : g === '?' ? 'doubtful' : g === 'IR' ? 'irritant' : g}`} onClick={() => setMarks({ ...marks, [key]: g })} className={cn('min-w-[2.75rem] rounded-lg border px-2 py-1.5 text-sm font-semibold', mine === g ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted')}>{g === '-' ? 'neg' : g}</button>)}</div>
              {mine && <Verdict tone={mine === now ? 'ok' : 'warn'} title={mine === now ? `Right: ${now === '-' ? 'negative' : now}` : `Look again: ${now === '-' ? 'negative' : now}`}>{GRADE_TXT[now]}. {isPositive(now) ? `Press on it: it is firm. ${tone >= 4 ? 'On dark skin it looks violet or barely pink, so the finger finds it before the eye.' : ''}` : now === 'IR' ? 'Sharp edge at the chamber, no firmness, fades by the next reading.' : now === '?' ? 'Not a positive. Read it again later.' : ''}</Verdict>}
              {isPositive(now) && <SkinSection title={`Skin under a ${now} reaction: fluid between the cells and lymphocytes around the vessels`} spongiosis={now === '+' ? 0.45 : 1} epidermis={1.15} infiltrate="perivascular" dilated labels={false} split={now === '+++' ? 'intraepidermal' : undefined} splitSize={0.6} />}
            </>
          )}
          <div className="flex flex-wrap items-center gap-2"><Button variant={report ? 'soft' : 'primary'} onClick={() => setReport(!report)}><Eye className="h-4 w-4" /> {report ? 'Hide the report' : 'Show the report'}</Button>{Object.keys(marks).length > 0 && <span className="text-xs text-muted-foreground">{right} of {Object.keys(marks).length} graded right</span>}</div>
        </div>
      </div>
      {report && (
        <div className="fade-in mt-4 space-y-3">
          {angry && <Verdict tone="warn" title={`${positives} positives on inflamed skin: angry back`}>Treat the eczema first. Repeat the tests one by one before you ban anything for life.</Verdict>}
          <Verdict tone="info" title="Conclusion">{c.report}</Verdict>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-medium">Allergen</th><th className="font-medium">48 h</th><th className="font-medium">96 h</th><th className="font-medium">Day 7</th><th className="font-medium">Reading</th><th className="font-medium">Relevance</th><th className="font-medium">Avoid</th></tr></thead>
              <tbody>{c.hits.map((h) => { const v = readSeries(h.g[0], h.g[1], h.g[2]); return <tr key={h.a} className="border-t align-top"><td className="py-1.5 pr-2 font-medium">{h.a}</td>{h.g.map((g, i) => <td key={i} className="pr-2">{g === '-' ? 'neg' : g}</td>)}<td className="pr-2"><b>{v.verdict}</b><span className="block text-xs text-muted-foreground">{v.why}</span></td><td className="pr-2">{h.rel}</td><td>{h.avoid}</td></tr>; })}</tbody>
            </table>
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 9. site-to-allergen ───────────── */
const SITE_CAUSE: Record<string, { t: string; a: string[]; ir?: string; tip: string }> = {
  scalp: { t: 'Scalp', a: ['hair dye (p-phenylenediamine)', 'shampoo preservatives (MI)', 'fragrance', 'minoxidil or its propylene glycol'], tip: 'The scalp itself is often spared: look at the hairline, ears, neck and lids where the rinse runs.' },
  forehead: { t: 'Forehead', a: ['hat band (leather chromate, rubber)', 'hair products', 'headband elastic'], tip: 'A straight upper border means a hat or band.' },
  cheeks: { t: 'Cheeks', a: ['cosmetics and fragrance', 'phone case (nickel)', 'airborne resins or plants'], ir: 'Saliva and food in infants.', tip: 'One cheek only: ask about the phone and the partner\'s aftershave.' },
  chin: { t: 'Around the mouth', a: ['toothpaste flavor', 'lip balm (propolis, lanolin, flavor)', 'wet wipes (MI)', 'musical reed or mouthpiece'], ir: 'Lip licking: a sharp ring as far as the tongue reaches.', tip: 'Lip licking in a child is irritant, not allergic.' },
  neck: { t: 'Neck', a: ['perfume', 'nail polish or gel (touching)', 'necklace clasp (nickel)', 'hair dye'], tip: 'The neck shows what the nails carry.' },
  axilla: { t: 'Armpits', a: ['deodorant fragrance: whole vault', 'textile dyes and finish: the rim, vault spared'], tip: 'Vault or rim separates deodorant from clothing.' },
  chest: { t: 'Chest', a: ['nickel pendant or zipper', 'fragrance', 'adhesive electrodes (acrylates, rosin)'], tip: 'Match the shape of the rash to the object.' },
  abdomen: { t: 'Belly', a: ['nickel button or belt buckle', 'waistband rubber', 'insulin pump or sensor glue (acrylates)'], tip: 'A coin-sized thick plaque under the navel is a nickel button until proven otherwise.' },
  groin: { t: 'Groin and diaper area', a: ['wet wipes (MI, fragrance)', 'diaper dyes, rubber and glue: outer thighs', 'topical anesthetics (benzocaine)', 'antibiotic creams'], ir: 'Urine and stool: convex skin, folds spared.', tip: 'Rash on the convex skin is irritant. Rash on hips and outer thighs is where diaper elastic and glue sit.' },
  antecubital: { t: 'Elbow creases', a: ['textile dyes', 'the steroid cream itself'], tip: 'Treated eczema that worsens under the cream: patch test the cream.' },
  wrist: { t: 'Wrists', a: ['watch clasp (nickel), strap (chromate, acrylate)', 'glove edge (rubber accelerators)', 'fragrance'], tip: 'A sharp line at glove length means rubber.' },
  palm: { t: 'Palms and fingers', a: ['acrylates in gel nails and glue: fingertips', 'rubber gloves', 'garlic: three fingertips of one hand', 'plants'], ir: 'Wet work: webs and backs first.', tip: 'Palms react late because the horny layer is thick.' },
  handB: { t: 'Backs of hands', a: ['rubber accelerators (carbamates, thiurams)', 'hand soap preservatives (MI)', 'fragrance', 'chromate in cement'], ir: 'Soap, water, solvents: the most frequent cause.', tip: 'Irritant and allergic disease often sit on the same hand.' },
  forearmF: { t: 'Forearms', a: ['poison ivy: streaks', 'glove cuffs', 'plants (Compositae)'], tip: 'Straight lines of vesicles: a plant brushed past.' },
  shin: { t: 'Lower legs', a: ['neomycin and bacitracin', 'lanolin', 'dressing adhesive (rosin, acrylates)', 'shin guards'], tip: 'Around a leg ulcer, suspect every tube on the shelf.' },
  thighF: { t: 'Thighs', a: ['nickel from coins or keys in a pocket', 'textile dyes and resins'], tip: 'Matches the pocket.' },
  foot: { t: 'Tops of feet', a: ['chromate in tanned leather', 'shoe glue (butylphenol resin)', 'rubber accelerators'], tip: 'Tops of feet, webs spared: shoe allergy. Webs scaly: tinea. Glazed forefoot sole in a child: juvenile plantar dermatosis.' },
  buttocks: { t: 'Buttocks', a: ['toilet seat (wood varnish, cleaners)', 'wet wipes (MI)', 'textile dyes'], tip: 'A ring on buttocks and back of thighs in a child: toilet seat.' },
  upperBack: { t: 'Upper back', a: ['textile dyes', 'shampoo rinse', 'bra clasp (nickel)'], tip: 'A small square on the midline: a clasp.' },
  ear: { t: 'Ears', a: ['nickel earrings', 'hearing-aid mold (acrylate)', 'neomycin ear drops', 'hair dye'], tip: 'An ear infection that worsens on neomycin drops is often allergy.' },
  lid: { t: 'Eyelids', a: ['nail acrylates, carried by the fingers', 'shampoo and wipes (MI)', 'fragrance, airborne too', 'eye drops (preservative, neomycin)'], tip: 'Thin lid skin reacts first, though the source is elsewhere.' },
};
const FACE_TO: Record<string, string> = { hairline: 'scalp', forehead: 'forehead', temple: 'forehead', glabella: 'forehead', upperlid: 'lid', lowerlid: 'lid', innereye: 'lid', nosebridge: 'cheeks', nosetip: 'cheeks', cheek: 'cheeks', fold: 'cheeks', upperlip: 'chin', vermilion: 'chin', vermilionborder: 'chin', chin: 'chin', jaw: 'neck', ear: 'ear', preauricular: 'ear', submental: 'neck' };
const BODY_TO: Record<string, string> = { scalpB: 'scalp', nape: 'neck', midface: 'cheeks', armF: 'antecubital', armB: 'axilla', elbow: 'antecubital', forearmB: 'forearmF', lowerBack: 'abdomen', thighB: 'buttocks', popliteal: 'antecubital', calf: 'shin', knee: 'thighF', ankle: 'shin', sole: 'foot' };
function SiteToAllergen() {
  const [view, setView] = useState<'body' | 'face'>('body'); const [pick, setPick] = useState('abdomen'); const [face, setFace] = useState('upperlid'); const [child, setChild] = useState<'child' | 'adult'>('child');
  const id = view === 'face' ? FACE_TO[face] ?? 'cheeks' : SITE_CAUSE[pick] ? pick : BODY_TO[pick] ?? 'chest'; const c = SITE_CAUSE[id] ?? SITE_CAUSE.chest;
  return (
    <Frame id="site-to-allergen" title="From site to allergen" sub="Tap where the rash is. The object that touches the skin there is the first suspect." src={['ec-acddn', 'ec-aafp10', 'ec-kids22', 'ec-wipes14']}>
      <ToneBar className="mb-3" />
      <div className="mb-3 grid gap-2 sm:grid-cols-2"><Segmented value={view} onChange={setView} options={[{ v: 'body', l: 'Body' }, { v: 'face', l: 'Face' }]} /><Segmented value={child} onChange={setChild} options={[{ v: 'child', l: 'Child' }, { v: 'adult', l: 'Adult' }]} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        {view === 'body' ? <BodyMap age={child} marks={{ [pick]: 0.8 }} title="Tap the site of the rash" onPick={setPick} chosen={[pick]} /> : <FaceMap marks={{ [face]: 0.8 }} title="Tap the site of the rash on the face" onPick={setFace} chosen={[face]} />}
        <div className="min-w-0 space-y-3" aria-live="polite">
          <div className="text-lg font-semibold">{c.t}</div>
          <div className="rounded-xl border p-3"><div className="text-xs font-semibold uppercase text-muted-foreground">Allergic suspects</div><ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">{c.a.map((q) => <li key={q}>{q}</li>)}</ul></div>
          {c.ir && <div className="rounded-xl border p-3 text-sm"><span className="font-semibold">Irritant: </span>{c.ir}</div>}
          <Verdict tone="info" title="How to tell">{c.tip}</Verdict>
          <div className="rounded-xl bg-muted/60 p-3 text-sm">{child === 'child' ? 'In 1,871 patch-tested children the relevant allergens were nickel 17.3%, linalool hydroperoxides 7.8%, MI 7.7%, cobalt 7.0% and fragrance mix I 4.9%.' : 'In 3,979 patients tested in 2023 to 2024: nickel 26.4%, MI 9.2%, cobalt 8.8%, fragrance mix I 8.7%, linalool hydroperoxides 8.7%, balsam of Peru 7.6%.'} <Cite ids={child === 'child' ? ['ec-kids22'] : ['ec-nacdg26']} /></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. ivy-clock ───────────── */
interface IvyState { wash: number; washed: boolean; known: boolean; bsa: number; face: boolean; treat: number; len: number; kg: number; child: boolean }
const IVY_PRESETS: { l: string; v: IvyState }[] = [
  { l: 'Hiker, 21 days of prednisone', v: { wash: 45, washed: true, known: true, bsa: 25, face: true, treat: 3, len: 21, kg: 70, child: false } },
  { l: 'Same, 6-day dose pack', v: { wash: 45, washed: true, known: true, bsa: 25, face: true, treat: 3, len: 6, kg: 70, child: false } },
  { l: 'Scout, 9 years, small streaks', v: { wash: 8, washed: true, known: true, bsa: 3, face: false, treat: 2, len: 0, kg: 30, child: true } },
  { l: 'First contact ever', v: { wash: 60, washed: false, known: false, bsa: 8, face: false, treat: 12, len: 0, kg: 60, child: false } },
];
const DAY_MAX = 32;
function IvyClock() {
  const tone = useTone(); const [s, setS] = useState(IVY_PRESETS[1].v); const [day, setDay] = useState(4);
  const w = s.washed ? washWindow(s.wash) : 2; const dose = w === 0 ? 0.35 : w === 1 ? 0.7 : 1; const [a, b] = ivyOnset(s.known); const start = a + (b - a) * 0.25;
  const from = s.len > 0 ? s.treat : null;
  const lv = (d: number, thick: number) => dose * ivyLevel(d, start, thick, from, s.len);
  const thin = lv(day, 0), thick = lv(day, 0.7); const systemic = s.bsa >= 20 || s.face; const taper = ivyTaper(s.kg, s.child);
  const pts = (k: number) => Array.from({ length: DAY_MAX * 2 + 1 }, (_, i): [number, number] => [i / 2, lv(i / 2, k) * 100]);
  const rebound = s.len > 0 && s.len < 14 && s.treat > start && lv(s.treat + s.len + 3, 0) > 0.2;
  const hue: Hue = tone >= 4 ? 'violet' : 'red';
  const streak = (x1: number, y1: number, x2: number, y2: number, v: number, seed: number): Lesion[] => {
    if (v < 0.05) return []; const n = 13; const rot = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    const R = rng(seed);
    return [{ k: 'macule', x: (x1 + x2) / 2, y: (y1 + y2) / 2, r: 8 + v * 4, aspect: Math.hypot(x2 - x1, y2 - y1) / (2 * (8 + v * 4)), rot, hue, s: 0.25 + v * 0.45, soft: true, irr: 0.2, seed },
      ...line(n, x1 + 4, y1, x2 - 4, y2, { k: v > 0.55 ? 'vesicle' : 'papule', r: 2.2 + v * 2.2, seed, hue: v > 0.55 ? undefined : hue, s: 0.6 }).map((l): Lesion => ({ ...l, y: l.y + (R() - 0.5) * 5, r: l.r * (0.75 + R() * 0.5) }))];
  };
  return (
    <Frame id="ivy-clock" title="Poison ivy clock" sub="From leaf to rash: when to wash, why it seems to spread, and how long to treat." src={['ec-ivysp', 'ec-ivymd', 'ec-ivyaap', 'ec-ivyed22', 'ec-aafp10']}>
      <ToneBar className="mb-3" />
      <Presets items={IVY_PRESETS} onPick={(v) => { setS(v); setDay(v.known ? 4 : 14); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Toggle label="Washed with soap and water" on={s.washed} onChange={(washed) => setS({ ...s, washed })} />
          {s.washed && <Slider label="Minutes after contact" value={s.wash} min={1} max={120} unit=" min" onChange={(wash) => setS({ ...s, wash })} hint={w === 0 ? 'Best chance: the oil still lies on top' : w === 1 ? 'Late but worth it' : 'Past 30 minutes enough has entered to cause the rash. Wash anyway: it stops transfer.'} />}
          <Segmented value={s.known ? 'y' : 'n'} onChange={(v) => setS({ ...s, known: v === 'y' })} options={[{ v: 'y', l: 'Had it before' }, { v: 'n', l: 'First contact ever' }]} />
          <div className="grid gap-2 sm:grid-cols-2"><Slider label="Skin involved" value={s.bsa} min={1} max={60} unit="%" onChange={(bsa) => setS({ ...s, bsa })} /><Slider label="Weight" value={s.kg} min={10} max={120} unit=" kg" onChange={(kg) => setS({ ...s, kg })} /></div>
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Face, eyes, genital area or hands badly hit" on={s.face} onChange={(face) => setS({ ...s, face })} /><Toggle label="Child" on={s.child} onChange={(child) => setS({ ...s, child })} /></div>
          <Segmented value={String(s.len)} onChange={(v) => setS({ ...s, len: Number(v) })} label="Prednisone for" options={[{ v: '0', l: 'none' }, { v: '6', l: '6 days' }, { v: '14', l: '14 days' }, { v: '21', l: '21 days' }]} />
          {s.len > 0 && <Slider label="Started on day" value={s.treat} min={1} max={16} onChange={(treat) => setS({ ...s, treat })} />}
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Days since contact" value={day} min={0} max={DAY_MAX} onChange={setDay} />
          <div className="grid grid-cols-2 gap-2">
            <figure className="min-w-0"><SkinPatch lesions={[...streak(30, 110, 200, 46, thin, 3), ...streak(56, 134, 150, 104, thin * 0.8, 9)]} mm={70} title={`Forearm, thin skin, day ${day}: streaks of ${thin > 0.45 ? 'vesicles' : 'papules'}`} /><figcaption className="mt-1 text-center text-xs text-muted-foreground">Forearm: thin, reacts first</figcaption></figure>
            <figure className="min-w-0"><SkinPatch lesions={streak(40, 96, 190, 62, thick, 5)} mm={70} title={`Thicker skin, less oil, day ${day}`} /><figcaption className="mt-1 text-center text-xs text-muted-foreground">Shin: thicker, days later</figcaption></figure>
          </div>
          <Plot w={360} h={180} x={[0, DAY_MAX]} y={[0, 100]} xTicks={[0, 7, 14, 21, 28]} yTicks={[0, 50, 100]} xLabel="Days since contact" yLabel="Rash (drawn)" title="Rash strength over time on thin and thick skin">
            {(sx, sy) => <>{s.len > 0 && <rect x={sx(s.treat)} width={sx(Math.min(DAY_MAX, s.treat + s.len)) - sx(s.treat)} y={sy(100)} height={sy(0) - sy(100)} fill={GREEN} opacity={0.14} />}<path d={pathOf(pts(0), sx, sy)} fill="none" stroke={RED} strokeWidth={2.4} /><path d={pathOf(pts(0.7), sx, sy)} fill="none" stroke={AMBER} strokeWidth={2.4} strokeDasharray="6 3" /><line x1={sx(day)} x2={sx(day)} y1={sy(0)} y2={sy(100)} stroke="currentColor" strokeOpacity={0.6} /></>}
          </Plot>
          <p className="text-xs text-muted-foreground">Red: thin skin. Dashed: thicker skin. Green: prednisone. The shape of the curves is a drawing; the onset days, the wash window and the treatment length are sourced.</p>
        </div>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2" aria-live="polite">
        <Verdict tone={rebound ? 'stop' : systemic && s.len === 0 ? 'warn' : 'ok'} title={rebound ? `Rebound after the ${s.len}-day course` : systemic ? (s.len >= 14 ? 'Course long enough' : 'This one needs systemic steroid') : 'Topical treatment is enough'}>
          {rebound ? 'The reaction runs 2 to 3 weeks; a short course only covers the start. In claims from 108,111 people short courses meant more return visits (odds ratio 1.30).' : systemic ? `Prednisone ${taper[0]} mg a day for a week, then ${taper[1]} mg, then ${taper[2]} mg: 21 days (${s.child ? '0.5 mg/kg' : '1 mg/kg'} at the start, at most 60 mg).` : 'Mid- or high-potency steroid twice a day on the body, desonide on thin skin, cool compresses. Hydrocortisone 1% is too weak for blisters.'}
        </Verdict>
        <Verdict tone="info" title="Why it seems to spread">Blister fluid holds serum, not oil: it spreads nothing and no one catches the rash. New streaks are skin that got less oil or has a thicker horny layer, or fresh contact with a boot, a leash or the dog. Wash those.</Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 11. eczema-sorter ───────────── */
interface SortCard { id: string; name: string; who: string; mm: number; site?: 'skin' | 'palm' | 'scalp'; draw: (tone: number) => Lesion[]; why: string; first: string }
const hueOf = (tone: number): Hue => (tone >= 4 ? 'violet' : 'red');
const CARDS: SortCard[] = [
  { id: 'num', name: 'Nummular eczema', who: 'Man, 58, shins and forearms, intense itch, 6 weeks', mm: 110, draw: (t) => [[70, 56, 30], [158, 62, 25], [112, 118, 27], [196, 124, 19]].flatMap(([x, y, r], i): Lesion[] => [{ k: 'plaque', x, y, r, hue: hueOf(t), s: 0.55, irr: 0.12, seed: i + 3, scale: 'fine' }, ...scatter(9, i * 7 + 5, { x: x - r * 0.7, y: y - r * 0.7, w: r * 1.4, h: r * 1.4 }, 1.6, 2.4, 2).map((p): Lesion => ({ k: 'vesicle', x: p.x, y: p.y, r: p.r, seed: p.seed })), ...scatter(4, i * 11 + 2, { x: x - r * 0.65, y: y - r * 0.65, w: r * 1.3, h: r * 1.3 }, 2.4, 3.8, 5).map((p): Lesion => ({ k: 'crust', x: p.x, y: p.y, r: p.r, seed: p.seed, irr: 0.4 }))]), why: 'Coins of 2 to 10 cm, studded with tiny vesicles and crust, scaly to the center. A ring with a clear center would be tinea; thick silver scale, psoriasis.', first: 'KOH if in doubt, then a potent steroid ointment twice a day and heavy moisturizer.' },
  { id: 'dys', name: 'Dyshidrotic eczema', who: 'Woman, 26, sides of the fingers and palms, burning itch since 3 days', mm: 40, site: 'palm', draw: () => [[62, 48, 30], [104, 74, 28], [160, 60, 30], [146, 116, 26], [70, 112, 20]].flatMap(([x, y, q], i) => scatter(17, i * 9 + 12, { x: x - q, y: y - q * 0.8, w: q * 2, h: q * 1.6 }, 2.6, 4.6, 0.8)).map((p): Lesion => ({ k: 'vesicle', x: p.x, y: p.y, r: p.r, seed: p.seed })), why: 'Deep, firm vesicles of 1 to 2 mm like tapioca, with little redness around them. They dry and peel in 2 to 3 weeks and come back.', first: 'Look at the feet for tinea. Potent steroid ointment, patch test if it recurs.' },
  { id: 'ast', name: 'Asteatotic eczema', who: 'Woman, 81, both shins, January, hot showers', mm: 90, draw: (t) => {
    const R = rng(9); const out: Lesion[] = [{ k: 'macule', x: 120, y: 80, r: 62, aspect: 1.5, hue: hueOf(t), s: 0.28, soft: true, irr: 0.3, seed: 2 }];
    const cols = 11, rows = 9; const net = Array.from({ length: rows }, () => Array.from({ length: cols }, () => [R() * 9, R() * 9]));
    const at = (i: number, j: number): [number, number] => [-6 + j * 25 + (i % 2) * 6 + net[i][j][0], -8 + i * 21 + net[i][j][1]];
    const edge = (a: [number, number], b: [number, number], seed: number) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); out.push({ k: 'streak', x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, r: len / 2 + 1, rot: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, hue: hueOf(t), s: 0.8, seed }); };
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { if (j + 1 < cols) edge(at(i, j), at(i, j + 1), i * 31 + j); if (i + 1 < rows && (i + j) % 2 === 0) edge(at(i, j), at(i + 1, j), i * 37 + j + 400); }
    return out; }, why: 'A net of fine cracks on dry skin, like old porcelain or a dry riverbed.', first: 'Shorter, cooler showers, soap only where needed, petrolatum several times a day; mild steroid for the inflamed parts.' },
  { id: 'sta', name: 'Stasis dermatitis', who: 'Man, 70, inner ankles of both legs, varicose veins', mm: 120, draw: (t) => [{ k: 'macule', x: 122, y: 82, r: 62, aspect: 1.45, hue: hueOf(t), s: 0.45, soft: true, irr: 0.3, seed: 4 }, { k: 'macule', x: 122, y: 90, r: 50, aspect: 1.5, hue: 'brown', s: 0.5, soft: true, irr: 0.35, seed: 6 }, ...scatter(60, 14, { x: 40, y: 26, w: 160, h: 108 }, 0.9, 1.8, 1.5).map((p): Lesion => ({ k: 'purpura', x: p.x, y: p.y, r: p.r, hue: t >= 4 ? 'black' : 'brown', s: 0.9, seed: p.seed })), { k: 'macule', x: 112, y: 76, r: 36, aspect: 1.6, irr: 0.4, hue: hueOf(t), s: 0.5, scale: 'fine', soft: true, seed: 8 }], why: 'Scale and itch over brown hemosiderin specks above the inner ankle, with venous disease, usually on both sides.', first: 'Mid-potency steroid for 1 to 2 weeks, then compression once arterial supply is checked.' },
  { id: 'jpd', name: 'Juvenile plantar dermatosis', who: 'Boy, 8, ball of both feet, football boots all day', mm: 80, site: 'palm', draw: (t) => [{ k: 'macule', x: 116, y: 78, r: 56, aspect: 1.5, hue: hueOf(t), s: 0.35, irr: 0.12, seed: 4 }, { k: 'macule', x: 104, y: 62, r: 26, aspect: 2, hue: 'white', s: 0.35, soft: true, seed: 7 }, ...[[70, 74, -14], [112, 100, 8], [150, 66, -10], [166, 98, 14]].map(([x, y, rot], i): Lesion => ({ k: 'excoriation', x, y, r: 16, rot, seed: i + 3 }))], why: 'Glazed, shiny forefoot sole with cracks. Toe webs and instep are spared, so it is not tinea.', first: 'Less friction and sweat: leather shoes, cotton socks changed often, petrolatum, glue or tape on cracks. Clears in adolescence.' },
  { id: 'lsc', name: 'Lichen simplex chronicus', who: 'Woman, 44, nape, scratches there when she works', mm: 80, draw: (t) => [{ k: 'macule', x: 120, y: 80, r: 54, aspect: 1.4, hue: 'brown', s: 0.45, soft: true, irr: 0.15, seed: 4 }, { k: 'lichenified', x: 120, y: 80, r: 48, aspect: 1.4, hue: t >= 3 ? 'black' : 'brown', s: 0.8, irr: 0.12, seed: 4 }, { k: 'lichenified', x: 120, y: 80, r: 42, aspect: 1.4, hue: t >= 3 ? 'black' : 'brown', s: 1, irr: 0.12, seed: 5 }], why: 'One thick leathery plaque with deep skin lines where the hand can reach. On dark skin the color change leads and redness is hard to see.', first: 'Superpotent steroid up to 4 weeks, covered so it cannot be scratched, and a search for what started the itch.' },
  { id: 'pn', name: 'Prurigo nodularis', who: 'Woman, 55, dark brown skin, outer arms and legs, a year of itch', mm: 90, draw: (t) => [[52, 44, 9], [96, 70, 12], [146, 42, 10], [186, 84, 12], [122, 118, 11], [62, 112, 9], [206, 130, 8]].flatMap(([x, y, r], i): Lesion[] => [{ k: 'macule', x, y, r: r * 1.6, hue: t >= 3 ? 'black' : 'brown', s: 0.4, soft: true, seed: i + 1 }, { k: 'nodule', x, y, r, hue: t >= 3 ? 'gray' : hueOf(t), s: 0.6, seed: i + 5, irr: 0.12 }, { k: 'crust', x: x + r * 0.15, y: y - r * 0.1, r: r * 0.24, irr: 0.6, hue: 'brown', seed: i + 9 }]), why: 'Firm, dome-shaped, scratched nodules on both sides of the limbs, clear skin between, dark halo. More frequent in Black patients (odds 3.4).', first: 'Blood count, kidney, liver, thyroid, glucose, HIV and hepatitis C. Potent steroid under occlusion, then dupilumab or nemolizumab.' },
  { id: 'id', name: 'Id reaction', who: 'Girl, 6, a boggy scalp plaque for 3 weeks, now many tiny bumps on trunk and arms', mm: 60, draw: (t) => scatter(64, 33, { x: 12, y: 10, w: 216, h: 138 }, 1.6, 2.8, 3).map((p, i): Lesion => ({ k: i % 9 === 0 ? 'vesicle' : 'papule', x: p.x, y: p.y, r: p.r, hue: t >= 4 ? 'gray' : 'red', s: 0.5, seed: p.seed })), why: 'Symmetric small papules and vesicles far from a hot primary focus, here a kerion, days to weeks after it began. No fungus in the new spots.', first: 'Go on with the antifungal: this is not a drug rash. A mild topical steroid for the itch.' },
];
function EczemaSorter() {
  const tone = useTone(); const [i, setI] = useState(0); const [pick, setPick] = useState<string | null>(null); const [score, setScore] = useState(0);
  const done = i >= CARDS.length; const c = CARDS[Math.min(i, CARDS.length - 1)];
  const opts = useMemo(() => { const out = [c]; for (let k = 1; out.length < 4; k++) out.push(CARDS[(CARDS.indexOf(c) + k * 3) % CARDS.length]); const R = rng(CARDS.indexOf(c) * 13 + 5); return out.map((o) => ({ o, r: R() })).sort((a, b) => a.r - b.r).map((q) => q.o); }, [c]);
  const lesions = useMemo(() => c.draw(tone), [c, tone]);
  return (
    <Frame id="eczema-sorter" title="Name the eczema" sub="Eight patches to scale. Look at shape, size and site before the name." src={['ec-numm', 'ec-dys', 'ec-ast', 'ec-stasis23', 'ec-jpd', 'ec-lsc', 'ec-pn19', 'ec-id']}>
      <ToneBar className="mb-3" />
      {done ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center"><div className="text-lg font-semibold">{score} of {CARDS.length} right</div><Button variant="outline" onClick={() => { setI(0); setPick(null); setScore(0); }}><RotateCcw className="h-4 w-4" /> Again</Button></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0"><SkinPatch lesions={lesions} mm={c.mm} site={c.site} title={`Patch ${i + 1}: ${c.who}`} /><p className="mt-2 text-sm">{c.who}</p></div>
          <div className="min-w-0" aria-live="polite">
            <div className="mb-2 flex justify-between text-xs text-muted-foreground"><span>Patch {i + 1} of {CARDS.length}</span><span>{score} right</span></div>
            <div className="space-y-2">{opts.map((o) => <button key={o.id} type="button" disabled={pick !== null} onClick={() => { setPick(o.id); if (o.id === c.id) setScore((q) => q + 1); }} className={cn('w-full rounded-xl border p-2.5 text-left text-sm transition', pick === null && 'hover:border-primary hover:bg-primary/5', pick !== null && o.id === c.id && 'ring-2 ring-emerald-500', pick === o.id && o.id !== c.id && 'ring-2 ring-rose-500')}>{o.name}</button>)}</div>
            {pick !== null && <div className="fade-in mt-3 rounded-xl bg-muted/60 p-3 text-sm"><b>{pick === c.id ? 'Right. ' : `This is ${c.name.toLowerCase()}. `}</b>{c.why}<span className="mt-1 block"><b>First steps: </b>{c.first}</span><div className="mt-2 flex justify-end"><Button onClick={() => { setI(i + 1); setPick(null); }}>{i + 1 === CARDS.length ? 'Score' : 'Next'} <ArrowRight className="h-4 w-4" /></Button></div></div>}
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 12. red-leg ───────────── */
const L0: LegIn = { both: false, warm: false, fever: false, wbc: false, hr: false, age70: false, scale: false, itch: false, varicose: false, hardBand: false, calfSwell: false, cream: false, acute: false };
const LEG_PRESETS: { l: string; v: LegIn }[] = [
  { l: 'Two scaly itchy legs', v: { ...L0, both: true, warm: true, scale: true, itch: true, varicose: true, age70: true } },
  { l: 'One hot leg, chills', v: { ...L0, warm: true, fever: true, wbc: true, hr: true, acute: true } },
  { l: 'Swollen calf after a flight', v: { ...L0, calfSwell: true, acute: true, warm: true } },
  { l: 'Hard painful inner ankle', v: { ...L0, both: true, hardBand: true, varicose: true, warm: true } },
  { l: 'Weeping under the ointment', v: { ...L0, scale: true, itch: true, cream: true, varicose: true, acute: true } },
];
const LEG_Q: { k: keyof LegIn; l: string; h?: string }[] = [
  { k: 'both', l: 'Both legs' }, { k: 'acute', l: 'Began within days' }, { k: 'warm', l: 'Warm and tender' }, { k: 'fever', l: 'Fever or chills' }, { k: 'scale', l: 'Scale, weeping' }, { k: 'itch', l: 'Itch' }, { k: 'varicose', l: 'Varicose veins, brown specks' }, { k: 'hardBand', l: 'Hard skin above the inner ankle' }, { k: 'calfSwell', l: 'One calf more than 3 cm larger' }, { k: 'cream', l: 'Worse since a new cream or dressing' }, { k: 'wbc', l: 'Leukocytes 10,000 or more' }, { k: 'hr', l: 'Heart rate 90 or more' }, { k: 'age70', l: 'Age 70 or more' },
];
function Legs({ l, top, tone }: { l: LegIn; top: string; tone: number }) {
  const t = TONES[tone]; const hue = hueOf(tone); const R = rng(8);
  const specks = Array.from({ length: 46 }, () => [R(), R()]);
  const one = (x: number, sick: boolean, inner: 1 | -1) => {
    const swell = sick && l.calfSwell ? 9 : 0; const thin = l.hardBand && sick ? 5 : 0;
    const d = `M${x - 24},8 C${x - 30 - swell},60 ${x - 31 - swell},92 ${x - 17 + thin},150 L${x - 15},176 C${x - 18},190 ${x - 26 * (inner === 1 ? 0.5 : 1)},198 ${x - 22},203 L${x + 22},203 C${x + 26 * (inner === 1 ? 1 : 0.5)},198 ${x + 18},190 ${x + 15},176 L${x + 17 - thin},150 C${x + 31 + swell},92 ${x + 30 + swell},60 ${x + 24},8 Z`;
    const cid = `ec-leg-${inner}`;
    return (
      <g key={inner}>
        <clipPath id={cid}><path d={d} /></clipPath>
        <path d={d} fill={t.base} stroke={t.line} strokeWidth={1} />
        {sick && <g clipPath={`url(#${cid})`}>
          {top === 'cellulitis' && <path d={`M${x - 50},86 C${x - 20},70 ${x + 10},92 ${x + 50},76 L${x + 50},186 C${x + 10},176 ${x - 20},194 ${x - 50},180 Z`} fill={lesionColor(tone, 'red', 0.75)} opacity={0.88} />}
          {top === 'dvt' && <ellipse cx={x} cy={78} rx={42} ry={62} fill={lesionColor(tone, 'violet', 0.4)} opacity={0.55} />}
          {(top === 'stasis' || top === 'contact' || top === 'lds') && <ellipse cx={x + inner * 4} cy={148} rx={34} ry={top === 'contact' ? 46 : 36} fill={lesionColor(tone, top === 'lds' ? 'brown' : hue, 0.6)} opacity={0.8} />}
          {l.varicose && specks.map(([a, b], i) => <circle key={i} cx={x - 20 + a * 40} cy={122 + b * 54} r={1.3} fill={lesionColor(tone, tone >= 4 ? 'black' : 'brown', 1)} opacity={0.85} />)}
          {l.varicose && <path d={`M${x + inner * 14},22 q${-inner * 12},14 ${inner * 2},28 t${-inner * 4},30 t${inner * 5},26`} fill="none" stroke={lesionColor(tone, 'blue', 0.8)} strokeWidth={3.4} strokeLinecap="round" opacity={0.7} />}
          {l.scale && specks.slice(0, 26).map(([a, b], i) => <ellipse key={i} cx={x - 22 + a * 44} cy={112 + b * 62} rx={3} ry={1.7} fill={t.scale} opacity={0.8} />)}
          {l.hardBand && <path d={`M${x - 30},150 h60`} stroke={lesionColor(tone, 'brown', 1)} strokeWidth={12} opacity={0.4} />}
        </g>}
        {sick && l.warm && <g stroke={RED} strokeWidth={1.6} fill="none" opacity={0.8}>{[-1, 1].map((q) => <path key={q} d={`M${x + q * 42},112 q${q * 5},-6 0,-12 t0,-12`} />)}</g>}
      </g>
    );
  };
  return (
    <svg viewBox="0 0 240 212" className="mx-auto h-auto w-full max-w-[320px]" role="img" aria-label={`Lower legs, ${l.both ? 'both' : 'one'} affected`}>
      <title>{`Lower legs seen from the front, ${l.both ? 'both' : 'one'} affected`}</title>
      {one(72, true, 1)}{one(168, l.both, -1)}
    </svg>
  );
}
function RedLeg() {
  const tone = useTone(); const [l, setL] = useState<LegIn>(LEG_PRESETS[0].v); const rank = legRank(l); const score = alt70(l); const max = Math.max(1, rank[0].score);
  return (
    <Frame id="red-leg" title="One red leg, or two?" sub="Set the signs. The legs redraw and the causes rank themselves. Teaching weights; the ALT-70 score is validated separately." src={['ec-alt70', 'ec-weng17', 'ec-stasis23', 'ec-ldsdn']}>
      <ToneBar className="mb-3" />
      <Presets items={LEG_PRESETS} onPick={setL} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3"><Legs l={l} top={rank[0].id} tone={tone} /><div className="flex flex-wrap gap-2">{LEG_Q.map((q) => <Chip key={q.k} on={l[q.k]} onClick={() => setL({ ...l, [q.k]: !l[q.k] })}>{q.l}</Chip>)}</div></div>
        <div className="min-w-0 space-y-3" aria-live="polite">
          <div className="grid grid-cols-2 gap-2"><Stat label="ALT-70 (0 to 7)" value={score} tone={score >= 5 ? RED : score <= 2 ? GREEN : AMBER} /><Stat label="It says" value={<span className="text-sm">{score >= 5 ? 'cellulitis likely (at least 82%)' : score <= 2 ? 'mimic likely (at least 83%)' : 'unsure: ask dermatology'}</span>} /></div>
          {rank.filter((r) => r.score > 0).slice(0, 4).map((r, i) => (
            <div key={r.id} className={cn('rounded-xl border p-3', i === 0 && 'border-primary')}>
              <div className="flex items-baseline justify-between gap-2"><span className="font-semibold">{i + 1}. {r.name}</span><span className="text-xs text-muted-foreground">{r.why.join(', ')}</span></div>
              <div className="mt-1 h-2 rounded-full bg-muted"><div className="h-2 rounded-full" style={{ width: `${(r.score / max) * 100}%`, background: BLUE }} /></div>
              {i < 2 && <div className="mt-1"><FactBody body={r.next} /></div>}
            </div>
          ))}
          {rank[0].score === 0 && <Verdict tone="info" title="Add findings">Start with the count: one leg or two.</Verdict>}
          <Verdict tone="warn" title="Before you write cellulitis">Lift the leg above the heart for a minute or two: dependent color drains, infection stays. Two red legs are almost never cellulitis. On dark skin trust warmth, swelling and tenderness over color. In one emergency department 79 of 259 patients (30.5%) admitted for leg cellulitis did not have it.</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 13. sebderm-map ───────────── */
type SebAge = 'infant' | 'teen' | 'adult';
const SEB: Record<SebAge, { l: string; course: string; sites: string; plan: string[]; think: string }> = {
  infant: { l: 'Infant', course: 'Starts in the first weeks, gone by about 6 months in most, whatever is done.', sites: 'Scalp vertex (cradle cap), brows, behind the ears, neck, armpit and diaper folds. No itch: the baby feeds and sleeps.', plan: ['Mineral oil or petrolatum on the scale for some minutes, soft brush, baby shampoo.', 'Persistent: ketoconazole 2% cream twice a day for 2 weeks, or hydrocortisone 1% for a few days.', 'Six trials with 310 infants gave only very low-certainty evidence, and none tested oil, salicylic acid or antifungals. No salicylic acid: infant skin absorbs it.'], think: 'Itch and dry outer limbs: atopic dermatitis. Purpura in the folds, fever or poor growth: Langerhans cell histiocytosis; biopsy.' },
  teen: { l: 'Child over 2 to puberty', course: 'Rare before puberty: sebaceous glands sleep.', sites: 'Scalp scale at this age is tinea capitis until a culture says no.', plan: ['Look for broken hairs, black dots and neck nodes. Send a fungal culture.', 'Roflumilast 0.3% foam is labeled from 9 years, once a day.', 'After puberty treat as an adult.'], think: 'Tinea capitis, psoriasis, head lice, atopic dermatitis.' },
  adult: { l: 'After puberty', course: 'Comes and goes for years, worse in winter and stress. Controlled, not cured.', sites: 'Scalp, hairline, brows, folds beside the nose, ears, beard, mid-chest, folds.', plan: ['Scalp: ketoconazole 2% shampoo, 5 minutes on the scalp, daily at first, then twice a week, then weekly to hold. Coily hair: every 1 to 2 weeks, on the scalp, not the lengths, with conditioner.', 'Face: ketoconazole 2% cream twice a day, plus hydrocortisone for a few days or pimecrolimus 1%.', 'Roflumilast 0.3% foam once a day, scalp and face: 79.5% clear or almost clear at 8 weeks against 58.0% on vehicle.'], think: 'Sudden, severe or new disease: test for HIV and ask about Parkinson disease. Rings on dark skin: also syphilis serology, KOH, discoid lupus.' },
};
function SebdermMap() {
  const tone = useTone(); const [age, setAge] = useState<SebAge>('adult'); const [form, setForm] = useState<'usual' | 'petaloid' | 'pale'>('petaloid');
  const s = SEB[age]; const hue: Hue = form === 'pale' ? 'pale' : tone >= 4 ? 'orange' : 'red';
  const lesions: Lesion[] = age === 'infant'
    ? [{ k: 'plaque', x: 118, y: 80, r: 62, aspect: 1.4, hue: tone >= 4 ? 'orange' : 'red', s: 0.25, irr: 0.35, seed: 5, scale: 'greasy', soft: true }, ...scatter(46, 6, { x: 38, y: 24, w: 160, h: 112 }, 3.5, 7.5, 0.4).map((p, i): Lesion => ({ k: 'crust', x: p.x, y: p.y, r: p.r, hue: 'yellow', s: 0.55 + (i % 3) * 0.15, irr: 0.6, seed: p.seed }))]
    : age === 'teen'
      ? [{ k: 'macule', x: 120, y: 80, r: 50, aspect: 1.4, hue: hueOf(tone), s: 0.2, soft: true, seed: 3 }, { k: 'plaque', x: 120, y: 80, r: 44, aspect: 1.4, hue: 'skin', s: 0.6, scale: 'fine', seed: 4, soft: true }]
      : form === 'petaloid'
        ? [[84, 60, 24], [120, 48, 22], [156, 64, 24], [104, 92, 23], [146, 100, 24], [66, 96, 18], [186, 100, 17]].map(([x, y, r], i): Lesion => ({ k: 'ring', x, y, r, hue: tone >= 3 ? (i % 2 ? 'pale' : 'orange') : 'red', s: 0.6, irr: 0.14, seed: i + 2, scale: 'leading' }))
        : [{ k: 'macule', x: 116, y: 78, r: 54, aspect: 1.5, hue, s: form === 'pale' ? 0.75 : 0.4, irr: 0.4, seed: 5, soft: true }, { k: 'plaque', x: 112, y: 76, r: 42, aspect: 1.5, hue, s: form === 'pale' ? 0.6 : 0.35, irr: 0.4, seed: 7, scale: 'greasy', soft: true }];
  return (
    <Frame id="sebderm-map" title="Seborrheic dermatitis by age and tone" sub="Same yeast, same glands, three ages and three looks." src={['ec-seb15', 'ec-seb25', 'ec-petaloid23', 'ec-sebsoc', 'ec-stratum24', 'ec-seb19', 'ec-zoryvefoam']}>
      <ToneBar className="mb-3" />
      <Segmented value={age} onChange={setAge} options={(['infant', 'teen', 'adult'] as SebAge[]).map((v) => ({ v, l: SEB[v].l }))} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          {age === 'infant' ? <BodyMap age="infant" hue={tone >= 4 ? 'orange' : 'red'} marks={{ scalp: 1, scalpB: 0.6, forehead: 0.6, neck: 0.6, axilla: 0.8, groin: 0.7, antecubital: 0.2 }} title="Seborrheic dermatitis in an infant: scalp, brows, neck, armpits and diaper folds" />
            : age === 'teen' ? <BodyMap age="child" hue={tone >= 4 ? 'orange' : 'red'} marks={{ scalp: 0.6, scalpB: 0.5 }} title="Scaly scalp in a school child: think of tinea capitis first" />
              : <FaceMap hue={form === 'pale' ? 'pale' : tone >= 4 ? 'orange' : 'red'} marks={{ hairline: 0.9, glabella: 0.8, fold: 1, nosetip: 0.35, ear: 0.7, preauricular: 0.4, chin: 0.4, upperlip: 0.35, forehead: 0.25 }} title="Seborrheic dermatitis in an adult: hairline, brows, nose folds, ears and beard" />}
        </div>
        <div className="min-w-0 space-y-3" aria-live="polite">
          <SkinPatch lesions={lesions} mm={70} site={age === 'infant' ? 'skin' : age === 'teen' ? 'scalp' : 'skin'} title={`${s.l}, ${age === 'adult' ? form : 'usual'} form on ${TONES[tone].name} skin`} />
          {age === 'adult' && <Segmented value={form} onChange={setForm} label="Look" options={[{ v: 'usual', l: 'Greasy patch' }, { v: 'petaloid', l: 'Petaloid rings' }, { v: 'pale', l: 'Pale patch' }]} />}
          <div>
            {age === 'adult' && <Row k="This look">{form === 'petaloid' ? 'Touching rings and arcs like petals, pink, tan or pale, on hairline, face and mid-chest; mostly in very dark skin.' : form === 'pale' ? 'Lighter patches with little scale may be the first and only sign on dark skin. Treat the yeast: color returns over weeks to months.' : 'Pink to orange-brown patches with loose yellow greasy scale. On dark skin the redness can be missed.'}</Row>}
            <Row k="Course">{s.course}</Row><Row k="Sites">{s.sites}</Row><Row k="Think also">{s.think}</Row>
          </div>
          <div className="rounded-xl border p-3"><div className="text-sm font-semibold">Treatment</div><ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{s.plan.map((p) => <li key={p}>{p}</li>)}</ul></div>
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_EC: Record<string, () => ReactElement> = {
  'ad-map': () => <AdMap />,
  'easi-lab': () => <EasiLab />,
  'itch-loop': () => <ItchLoop />,
  'ad-or-else': () => <AdOrElse />,
  'ad-plan': () => <AdPlan />,
  'ad-trials': () => <AdTrials />,
  'herpeticum-drill': () => <HerpeticumDrill />,
  'patch-test-lab': () => <PatchTestLab />,
  'site-to-allergen': () => <SiteToAllergen />,
  'ivy-clock': () => <IvyClock />,
  'eczema-sorter': () => <EczemaSorter />,
  'red-leg': () => <RedLeg />,
  'sebderm-map': () => <SebdermMap />,
};
