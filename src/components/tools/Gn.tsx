/* eslint-disable react-refresh/only-export-components */
import { useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Cite } from '@/components/ui/Cite';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { SkinSection, type SplitLevel } from '@/components/skin/Section';
import { BODY_H, BODY_W, regions, type Age, type Shape, type View } from '@/lib/body';
import { TONES, blob, clampTone, lesionColor, mix, rng, scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  ANCHORS, EB_JOBS, ICH, KCAL_PER_ML, NF_IDS, NF_NAME, NF_ONSET, PUBERTY, SCC_CUM, SCC_DEATH, SIGNS, TEWL_ICH, TEWL_TOP, TSC,
  affectedShare, bodyGrowth, calCount, calCut, calSizes, clamp, collodionRun, ebFit, ebHarm, filsuvezMl, humidityBand, ichRank, interp, ipEye, ipStages, markerSide, matchSyndromes, mosaicKind, mosaicShare, nf1At, nf1Checks, nf1FirstMet, nf1Verdict, nnt, punnett, skinLoss, tscTests, tscVerdict, vyjuvekMl, zevSheets,
  type Child, type Collodion, type EbDrug, type EbPatient, type EbType, type IchFind, type IchId, type NfOpts, type Pattern, type SignId, type Check as Visit,
} from '@/lib/clinical/gn';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 45%)';
const VIOLET = 'hsl(275 55% 52%)';
const BLUE = 'hsl(212 75% 50%)';

function Presets<T>({ items, onPick, on }: { items: { l: string; v: T }[]; onPick: (v: T, l: string) => void; on?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => (
        <button key={p.l} type="button" onClick={() => onPick(p.v, p.l)} className={cn('rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5', on === p.l && 'border-primary bg-primary/10')}>{p.l}</button>
      ))}
    </div>
  );
}
const pressable = (fn: () => void) => ({ role: 'button', tabIndex: 0, onClick: fn, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });
function Visits({ rows }: { rows: Visit[] }) {
  return (
    <ul className="space-y-1.5 text-sm">
      {rows.map((r) => (
        <li key={r.what} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /><span className="min-w-0"><b>{r.what}.</b> <span className="text-muted-foreground">{r.why}</span> <Cite ids={[r.src]} /></span></li>
      ))}
    </ul>
  );
}
const useTone = () => clampTone(useProgress((s) => s.tone));

/* ───────────── mannequin with free drawing on top ───────────── */
const shapeOf = (s: Shape, k: string | number) => {
  const transform = s.rot ? `rotate(${s.rot[0]} ${s.rot[1]} ${s.rot[2]})` : undefined;
  return s.t === 'r' ? <rect key={k} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} transform={transform} /> : <ellipse key={k} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} transform={transform} />;
};
type Pt = [number, number];
/** Middle of a region's shape on the chart. i picks the side, u and v move inside it from -0.5 to 0.5. */
function spot(age: Age, view: View, id: string, i = 0, u = 0, v = 0): Pt {
  const r = regions(age, view).find((x) => x.id === id); if (!r) return [BODY_W / 2, BODY_H / 2];
  const s = r.shapes[Math.min(i, r.shapes.length - 1)];
  const [x, y] = s.t === 'r' ? [s.x + s.w * (0.5 + u), s.y + s.h * (0.5 + v)] : [s.cx + s.rx * 2 * u, s.cy + s.ry * 2 * v];
  if (!s.rot) return [x, y];
  const a = (s.rot[0] * Math.PI) / 180, dx = x - s.rot[1], dy = y - s.rot[2];
  return [s.rot[1] + dx * Math.cos(a) - dy * Math.sin(a), s.rot[2] + dx * Math.sin(a) + dy * Math.cos(a)];
}
function Doll({ age, views = ['front', 'back'], title, over, fill, className }: { age: Age; views?: View[]; title: string; over: (v: View) => ReactNode; fill?: string; className?: string }) {
  const t = TONES[useTone()];
  return (
    <svg viewBox={`0 0 ${BODY_W * views.length} ${BODY_H + 12}`} className={cn('mx-auto h-auto w-full max-w-[330px]', className)} role="img" aria-label={title}>
      <title>{title}</title>
      {views.map((v, i) => (
        <g key={v} transform={`translate(${i * BODY_W} 0)`}>
          <g fill={fill ?? t.base} stroke={t.line} strokeWidth={0.5}>{regions(age, v).map((r) => <g key={r.id}>{r.shapes.map((s, k) => shapeOf(s, k))}</g>)}</g>
          {over(v)}
          <text x={BODY_W / 2} y={BODY_H + 9} textAnchor="middle" fontSize={9} className="fill-current text-muted-foreground">{v}</text>
        </g>
      ))}
    </svg>
  );
}
/** Schematic Blaschko lines: V shapes at the spine, S shapes on the belly, long lines on the limbs. */
type Seg = 'left arm' | 'right arm' | 'left leg' | 'right leg' | 'left trunk' | 'right trunk';
interface BLine { id: string; seg: Seg; d: string; transform?: string; u: number }
function blaschko(age: Age, view: View): BLine[] {
  const out: BLine[] = []; const R = rng(view === 'front' ? 41 : 77); const rs = regions(age, view); const c = BODY_W / 2;
  const rect = (id: string, i = 0) => { const s = rs.find((r) => r.id === id)?.shapes[i]; return s && s.t === 'r' ? s : null; };
  const top = rect(view === 'front' ? 'chest' : 'upperBack'), bot = rect(view === 'front' ? 'groin' : 'buttocks');
  if (top && bot) {
    const y0 = top.y + 8, y1 = bot.y + bot.h - 8, hw = top.w / 2 - 5;
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
      const y = y0 + ((y1 - y0) * k) / 6; const f = (n: number) => n.toFixed(1); const X = (q: number) => f(c + s * hw * q * (k > 2 ? 0.86 : 1));
      out.push({ id: `${view}t${s}${k}`, seg: (view === 'front' ? s < 0 : s > 0) ? 'right trunk' : 'left trunk', u: R(), d: view === 'back' ? `M${f(c + s * 1.5)},${f(y + 5)} L${X(0.45)},${f(y - 3)} Q${X(0.8)},${f(y - 8)} ${X(1)},${f(y - 2)}` : `M${X(1)},${f(y - 4)} C${X(0.7)},${f(y - 9)} ${X(0.6)},${f(y + 5)} ${X(0.35)},${f(y + 3)} S${X(0.2)},${f(y - 2)} ${f(c + s * 1.5)},${f(y + 4)}` });
    }
  }
  for (const i of [0, 1]) {
    const seg = (limb: string) => `${(view === 'front') === (i === 0) ? 'right' : 'left'} ${limb}` as Seg;
    const a = rect(view === 'front' ? 'armF' : 'armB', i), b = rect(view === 'front' ? 'wrist' : 'forearmB', i);
    const l = rect(view === 'front' ? 'thighF' : 'thighB', i), m = rect(view === 'front' ? 'shin' : 'calf', i);
    const run = (p: NonNullable<ReturnType<typeof rect>>, q: NonNullable<ReturnType<typeof rect>>, limb: string) => {
      for (let k = 0; k < 3; k++) { const x = p.x + p.w * (0.22 + 0.28 * k), y0 = p.y + 5, y1 = q.y + q.h - 3, h = (y1 - y0) / 3; out.push({ id: `${view}${limb}${i}${k}`, seg: seg(limb), u: R(), transform: p.rot ? `rotate(${p.rot[0]} ${p.rot[1]} ${p.rot[2]})` : undefined, d: `M${x.toFixed(1)},${y0.toFixed(1)} q2,${(h / 2).toFixed(1)} 0,${h.toFixed(1)} t0,${h.toFixed(1)} t0,${h.toFixed(1)}` }); }
    };
    if (a && b) run(a, b, 'arm'); if (l && m) run(l, m, 'leg');
  }
  return out;
}

/* ───────────── 1. nf1-timeline ───────────── */
const CAL_AT: { v: View; id: string; i: number; u: number; w: number }[] = [
  { v: 'front', id: 'abdomen', i: 0, u: 0.2, w: 0.1 }, { v: 'back', id: 'upperBack', i: 0, u: -0.25, w: 0.1 }, { v: 'back', id: 'thighB', i: 1, u: 0, w: -0.1 }, { v: 'front', id: 'chest', i: 0, u: -0.28, w: 0.2 },
  { v: 'back', id: 'lowerBack', i: 0, u: 0.22, w: 0.2 }, { v: 'front', id: 'thighF', i: 0, u: 0.05, w: 0.2 }, { v: 'back', id: 'armB', i: 0, u: 0, w: 0.1 }, { v: 'front', id: 'shin', i: 1, u: 0, w: -0.2 },
];
const NF_PRE: { l: string; v: { age: number; o: NfOpts } }[] = [
  { l: 'Baby, 5 spots, no family', v: { age: 0, o: { parent: false, plexiform: false, opg: false, bone: false, variant: false } } },
  { l: 'Father has NF1', v: { age: 0.5, o: { parent: true, plexiform: false, opg: false, bone: false, variant: false } } },
  { l: 'Toddler, bowed shin', v: { age: 1.5, o: { parent: false, plexiform: false, opg: false, bone: true, variant: false } } },
  { l: 'Teen, plexiform', v: { age: 15, o: { parent: false, plexiform: true, opg: false, bone: false, variant: false } } },
];
function Iris({ n }: { n: number }) {
  const at = [[-13, -6], [9, -13], [14, 7], [-6, 14], [-16, 7], [2, 17]];
  return (
    <svg viewBox="-40 -30 80 60" className="h-auto w-full" role="img" aria-label={`Iris with ${n} Lisch nodules`}>
      <title>{`Iris with ${n} Lisch nodules`}</title>
      <path d="M-38,0 Q0,-32 38,0 Q0,32 -38,0Z" fill="#fff" stroke="#9a8a80" /><circle r={21} fill="#6b8f9c" />{Array.from({ length: 24 }, (_, k) => <path key={k} d={`M${Math.cos(k * 0.262) * 9},${Math.sin(k * 0.262) * 9} L${Math.cos(k * 0.262) * 20},${Math.sin(k * 0.262) * 20}`} stroke="#4f7280" strokeWidth={0.8} />)}<circle r={8} fill="#111" />
      {at.slice(0, n).map(([x, y]) => <g key={x}><circle cx={x} cy={y} r={2.9} fill="#a2662f" stroke="#5e3614" strokeWidth={0.6} /><circle cx={x - 0.8} cy={y - 0.9} r={0.8} fill="#e9c08f" /></g>)}
    </svg>
  );
}
function Nf1Timeline() {
  const [age, setAge] = useState(2); const [girl, setGirl] = useState(true); const [on, setOn] = useState<string>();
  const [o, setO] = useState<NfOpts>({ parent: false, plexiform: false, opg: false, bone: false, variant: false });
  const T = useTone(); const have = nf1At(age, o); const v = nf1Verdict(have, o.parent); const first = nf1FirstMet(o);
  const body: Age = age < 2 ? 'infant' : age < PUBERTY ? 'child' : 'adult'; const sizes = calSizes(age); const cut = calCut(age); const n = calCount(age);
  const nfs = age < NF_ONSET.neurofibroma ? 0 : Math.round(clamp((age - 12) * 2.4, 2, 60)); const lisch = age < 4 ? 0 : age < NF_ONSET.lisch ? 1 : age < 14 ? 3 : 6;
  const R = rng(5); const brown = lesionColor(T, 'brown', T > 3 ? 0.9 : 0.72);
  const nodules = Array.from({ length: 60 }, (_, k) => { const vw: View = R() < 0.5 ? 'front' : 'back'; const ids = vw === 'front' ? ['chest', 'abdomen', 'armF', 'thighF'] : ['upperBack', 'lowerBack', 'armB', 'buttocks']; return { k, vw, p: spot('adult', vw, ids[Math.floor(R() * 4)], Math.floor(R() * 2), (R() - 0.5) * 0.7, (R() - 0.5) * 0.8), r: 1 + R() * 1.6 }; });
  const set = (k: keyof NfOpts) => (x: boolean) => { setO({ ...o, [k]: x }); setOn(undefined); };
  const rows: { l: string; a: number; b: number; c: string }[] = [{ l: 'Café-au-lait spots', a: 0, b: 40, c: AMBER }, { l: 'Bowed tibia (few)', a: 0.5, b: 4, c: BLUE }, { l: 'Optic glioma (15-20%)', a: 1, b: 6, c: VIOLET }, { l: 'Fold freckles', a: 3, b: 40, c: AMBER }, { l: 'Lisch nodules', a: 5, b: 40, c: GREEN }, { l: 'Skin neurofibromas', a: 11, b: 40, c: RED }, { l: 'MPNST watch', a: 10, b: 40, c: RED }];
  return (
    <Frame id="nf1-timeline" title="Neurofibromatosis 1 from birth to 40" sub="Move the age. Signs arrive in their usual order, and the counter says when the diagnosis is safe." src={['gn-legius21', 'gn-aap19', 'gn-debella', 'gn-nfern']}>
      <Presets items={NF_PRE} on={on} onPick={(x, l) => { setAge(x.age); setO(x.o); setOn(l); }} />
      <Slider label="Age" value={age} min={0} max={40} step={0.5} unit=" years" onChange={setAge} />
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="min-w-0 space-y-2">
          <Doll age={body} title={`Chart at ${age} years: ${have.map((h) => NF_NAME[h]).join('; ') || 'too few spots to count'}`} over={(vw) => (
            <g>
              {CAL_AT.map((c, k) => { if (c.v !== vw) return null; const [x, y] = spot(body, vw, c.id, c.i, c.u, c.w); const r = clamp(((sizes[k] / 2) / (bodyGrowth(age) * 500)) * 240 * 1.6, 1, 6); return <path key={k} d={blob(x, y, r, 0.18, k + 3, 0.72)} fill={brown} stroke={sizes[k] > cut ? 'hsl(var(--primary))' : 'none'} strokeWidth={0.7} />; })}
              {age >= 3 && vw === 'front' && ['axilla', 'groin'].flatMap((id) => [0, 1].flatMap((i) => Array.from({ length: age < 4 ? 3 : 8 }, (_, k) => { const [x, y] = spot(body, vw, id, i, (((k * 7 + i * 3) % 10) - 4.5) / (id === 'groin' ? 13 : 9), (((k * 3 + 1) % 8) - 3.5) / 9); return <circle key={`${id}${i}${k}`} cx={x} cy={y} r={0.65} fill={brown} />; })))}
              {o.plexiform && vw === 'back' && (() => { const [x, y] = spot(body, vw, 'thighB', 0, 0.05, 0.05); const g = body === 'infant' ? 5 : body === 'child' ? 7.5 : 10; return <g><path d={blob(x, y, g, 0.4, 9, 0.75)} fill={mix(brown, lesionColor(T, 'violet', 0.6), 0.35)} /><path d={blob(x + 1, y + 2, g * 0.6, 0.6, 12, 0.7)} fill="#fff" opacity={0.15} /></g>; })()}
              {o.bone && age >= 0.5 && vw === 'front' && (() => { const [x, y] = spot(body, vw, 'shin', 0); const [, y1] = spot(body, vw, 'shin', 0, 0, -0.42); const [, y2] = spot(body, vw, 'shin', 0, 0, 0.42); return <path d={`M${x},${y1} Q${x - 6},${y} ${x},${y2}`} fill="none" stroke="#f8f2e6" strokeWidth={2.4} strokeLinecap="round" />; })()}
              {nodules.slice(0, nfs).map((q) => q.vw === vw && <g key={q.k}><circle cx={q.p[0]} cy={q.p[1]} r={q.r} fill={lesionColor(T, T > 3 ? 'brown' : 'red', 0.45)} /><circle cx={q.p[0] - q.r * 0.3} cy={q.p[1] - q.r * 0.3} r={q.r * 0.35} fill="#fff" opacity={0.5} /></g>)}
            </g>)} />
          <ToneBar className="justify-center" />
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-center gap-3 rounded-xl bg-muted/50 p-2 text-xs"><Iris n={lisch} /><span>{lisch === 0 ? 'Slit lamp: no Lisch nodules yet.' : `Slit lamp: ${lisch} Lisch nodule${lisch > 1 ? 's' : ''}. Half of the children have them by school age, most by the teens.`}</span></div>
          <p className="text-xs text-muted-foreground">Spots with an outline pass the size limit for this age ({cut} mm). Largest now {sizes[0]} mm. Spots are drawn 1.6 times too large. Growth keeps pace with height, and puberty is set at {PUBERTY} years: a model, not a rule.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={v.met ? 'stop' : v.n ? 'warn' : 'ok'} title={v.met ? `Criteria met: ${v.n} of ${v.need} needed` : `Not met yet: ${v.n} of ${v.need} needed`}>
            {v.met ? (v.pigmentOnly && !o.parent ? 'Spots and freckles alone also fit Legius syndrome (SPRED1), which has no tumors. Offer gene testing.' : 'NF1. A child with one is followed from this visit.') : `${n} spot${n === 1 ? '' : 's'} pass${n === 1 ? 'es' : ''} ${cut} mm. Treat as possible NF1: examine yearly and offer a gene test instead of waiting. In this child the criteria are met at ${first} years.`}
          </Verdict>
          <ul className="grid gap-1 text-sm sm:grid-cols-2">
            {NF_IDS.map((id) => <li key={id} className={cn('flex items-start gap-1.5 rounded-lg border px-2 py-1.5', have.includes(id) ? 'border-primary bg-primary/10 font-medium' : 'text-muted-foreground')}><span aria-hidden>{have.includes(id) ? '●' : '○'}</span>{NF_NAME[id]}</li>)}
          </ul>
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="A parent has NF1" on={o.parent} onChange={set('parent')} hint="then one item is enough" /><Toggle label="Plexiform neurofibroma" on={o.plexiform} onChange={set('plexiform')} hint="there from birth, seen in 30%" />
            <Toggle label="Optic pathway glioma" on={o.opg} onChange={set('opg')} hint="15 to 20%" /><Toggle label="Bowed tibia" on={o.bone} onChange={set('bone')} />
            <Toggle label="NF1 variant found" on={o.variant} onChange={set('variant')} /><Toggle label="Female" on={girl} onChange={setGirl} hint="adds breast screening from 30" />
          </div>
        </div>
      </div>
      <svg viewBox="0 0 360 128" className="mt-3 h-auto w-full" role="img" aria-label={`When NF1 signs appear; the line marks ${age} years`}>
        <title>{`When NF1 signs appear; the line marks ${age} years`}</title>
        {rows.map((r, k) => <g key={r.l}><text x={2} y={14 + k * 15} fontSize={9} fill="currentColor" className="text-muted-foreground">{r.l}</text><rect x={118 + r.a * 5.9} y={6 + k * 15} width={(r.b - r.a) * 5.9} height={10} rx={3} fill={r.c} opacity={age >= r.a && age <= r.b ? 0.9 : 0.3} /></g>)}
        {[0, 5, 10, 20, 30, 40].map((q) => <text key={q} x={118 + q * 5.9} y={124} fontSize={9} textAnchor={q === 40 ? 'end' : 'middle'} fill="currentColor" className="text-muted-foreground">{q}</text>)}
        <line x1={118 + age * 5.9} x2={118 + age * 5.9} y1={2} y2={113} stroke="currentColor" strokeWidth={1.4} />
      </svg>
      <div className="mt-3 rounded-xl border p-3"><div className="mb-2 font-semibold">This visit, at {age} years</div><Visits rows={nf1Checks(age, girl)} /></div>
    </Frame>
  );
}

/* ───────────── 2. tsc-criteria ───────────── */
const SPOTS_WHITE: Lesion[] = [{ k: 'macule', x: 62, y: 62, r: 17, hue: 'pale', s: 0.85, aspect: 2, irr: 0.18, seed: 4, rot: -28 }, { k: 'macule', x: 150, y: 44, r: 12, hue: 'pale', s: 0.85, aspect: 1.7, irr: 0.2, seed: 9, rot: 20 }, { k: 'macule', x: 188, y: 104, r: 14, hue: 'pale', s: 0.85, aspect: 1.5, irr: 0.25, seed: 15, rot: -10 }, { k: 'macule', x: 104, y: 118, r: 9, hue: 'pale', s: 0.85, aspect: 1.4, irr: 0.2, seed: 21 }];
const CONFETTI: Lesion[] = scatter(62, 8, { x: 8, y: 8, w: 224, h: 130 }, 2, 4, 3).map((p) => ({ k: 'macule', x: p.x, y: p.y, r: p.r, hue: 'pale', s: 0.85, seed: p.seed, irr: 0.15 }));
const ANGIO = (T: number): Lesion[] => [...scatter(26, 31, { x: 12, y: 40, w: 84, h: 96 }, 4, 7, 1), ...scatter(26, 47, { x: 144, y: 40, w: 84, h: 96 }, 4, 7, 1)].map((p) => ({ k: 'papule', x: p.x, y: p.y, r: p.r, hue: T > 3 ? 'brown' : 'red', s: 0.55, seed: p.seed, irr: 0.1 }));
function UngualFig() {
  const t = TONES[useTone()];
  return <svg viewBox="0 0 240 150" className="h-auto w-full rounded-xl bg-muted/50" role="img" aria-label="Fingertip with a firm fibroma growing from the nail fold"><title>Fingertip with a firm fibroma growing from the nail fold</title><path d="M70,150 V70 Q70,14 120,14 Q170,14 170,70 V150Z" fill={t.base} stroke={t.line} /><path d="M86,96 V56 Q86,24 120,24 Q154,24 154,56 V96 Q120,110 86,96Z" fill={mix(t.base, '#ffe3da', 0.6)} stroke={t.line} strokeWidth={0.8} /><path d="M136,28 V94" stroke={t.line} strokeWidth={2.4} opacity={0.5} /><path d="M128,104 Q124,66 137,58 Q150,64 147,104Z" fill={mix(t.base, '#ffffff', 0.18)} stroke={t.line} /><ellipse cx={135} cy={70} rx={3} ry={7} fill="#fff" opacity={0.45} /><path d="M82,98 Q120,114 158,98" fill="none" stroke={t.line} /></svg>;
}
function InsideFig({ on }: { on: string[] }) {
  const h = (id: string) => on.includes(id); const c = (id: string) => (h(id) ? 1 : 0.12);
  return (
    <svg viewBox="0 0 240 150" className="h-auto w-full rounded-xl bg-muted/50" role="img" aria-label="Brain, heart, lungs and kidneys with the chosen findings">
      <title>Brain, heart, lungs and kidneys with the chosen findings</title>
      <g className="text-muted-foreground" fontSize={8}>
        <path d="M10,66 Q8,18 58,16 Q108,18 106,66 Q104,108 58,112 Q12,108 10,66Z" fill="#cfc6c9" stroke="#847a7e" /><path d="M58,16 V112" stroke="#847a7e" /><path d="M52,46 Q36,42 34,60 Q38,78 50,84 M64,46 Q80,42 82,60 Q78,78 66,84" fill="none" stroke="#2f2a31" strokeWidth={6} strokeLinecap="round" />
        <g opacity={c('cortex')} fill="#fffdf4" stroke="#b3892c"><ellipse cx={20} cy={46} rx={6} ry={8} /><ellipse cx={92} cy={38} rx={7} ry={6} /><ellipse cx={86} cy={94} rx={7} ry={5} /></g>
        <g opacity={c('sen')} fill="#fff" stroke="#444">{[[36, 52], [35, 62], [80, 52], [81, 64]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={2.4} />)}</g><circle cx={50} cy={50} r={7} fill="#f3a03c" stroke="#8a4d0c" opacity={c('sega')} />
        <text x={58} y={126} textAnchor="middle" fill="currentColor">brain</text>
        <path d="M124,18 q-10,30 0,44 q18,4 18,-14 q0,-26 -18,-30Z M172,18 q10,30 0,44 q-18,4 -18,-14 q0,-26 18,-30Z" fill="#e4b6b6" stroke="#9a6d6d" />{[[126, 34], [132, 46], [128, 54], [168, 34], [163, 47], [170, 54]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={3} fill="#15181d" opacity={c('lam')} />)}<text x={148} y={76} textAnchor="middle" fill="currentColor">lungs</text>
        <path d="M205,28 q14,-14 22,2 q4,14 -20,32 q-22,-14 -20,-30 q6,-16 18,-4Z" fill="#c55a5f" stroke="#7a2e32" /><ellipse cx={205} cy={40} rx={8} ry={6} fill="#f5d6b8" opacity={c('rhabdo')} /><text x={206} y={76} textAnchor="middle" fill="currentColor">heart</text>
        {[150, 200].map((x) => <path key={x} d={`M${x},90 q-18,4 -16,22 q2,18 16,20 q12,-2 8,-14 q-6,-6 0,-14 q2,-12 -8,-14Z`} fill="#a9585a" stroke="#6d2f31" />)}
        <g opacity={c('aml')} fill="#f7dc6f" stroke="#a37d12"><circle cx={142} cy={100} r={6} /><circle cx={193} cy={122} r={7} /></g><g opacity={c('cysts')} fill="#9cc9ea" stroke="#36688d"><circle cx={150} cy={122} r={4.5} /><circle cx={198} cy={101} r={5} /></g><text x={174} y={146} textAnchor="middle" fill="currentColor">kidneys</text>
      </g>
    </svg>
  );
}
function TeethFig() {
  return <svg viewBox="0 0 240 150" className="h-auto w-full rounded-xl bg-muted/50" role="img" aria-label="Front teeth with enamel pits and a gum fibroma"><title>Front teeth with enamel pits and a gum fibroma</title><rect width={240} height={58} rx={10} fill="#d98585" />{[24, 72, 120, 168].map((x, i) => <g key={x}><path d={`M${x},46 q22,-14 44,0 l-3,66 q-19,10 -38,0Z`} fill="#fbf6e6" stroke="#b9ad90" />{[[12, 40], [26, 54], [20, 68], [32, 36]].slice(0, 2 + (i % 3)).map(([a, b]) => <circle key={a} cx={x + a} cy={b + 20} r={1.7} fill="#7b6a45" />)}</g>)}<ellipse cx={118} cy={38} rx={10} ry={8} fill="#e8a19c" stroke="#9e4d4b" /></svg>;
}
const INSIDE = ['cortex', 'sen', 'sega', 'rhabdo', 'lam', 'aml', 'cysts'];
const TSC_PRE = [{ l: 'Baby with spasms', v: { ids: ['white', 'cortex'], age: 0.5, f: false } }, { l: 'Child, 9', v: { ids: ['white', 'angio', 'pits'], age: 9, f: true } }, { l: 'Woman with lung cysts', v: { ids: ['lam', 'aml'], age: 34, f: true } }, { l: 'Two white spots only', v: { ids: [], age: 3, f: false } }];
function TscCriteria() {
  const T = useTone(); const [ids, setIds] = useState<string[]>(['white']); const [cur, setCur] = useState('white'); const [variant, setVariant] = useState(false); const [wood, setWood] = useState(false); const [age, setAge] = useState(1); const [f, setF] = useState(true); const [on, setOn] = useState<string>();
  const v = tscVerdict(ids, variant); const it = TSC.find((x) => x.id === cur) ?? TSC[0];
  const tap = (id: string) => { setCur(id); setOn(undefined); setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]); };
  const pale = cur === 'white' || cur === 'confetti'; const L = cur === 'confetti' ? CONFETTI : SPOTS_WHITE;
  const fig = cur === 'ungual' ? <UngualFig /> : cur === 'pits' || cur === 'oral' ? <TeethFig /> : INSIDE.includes(cur) ? <InsideFig on={ids} />
    : cur === 'angio' ? <SkinPatch title="Smooth papules on both cheeks beside the nose" lesions={ANGIO(T)} h={150}><path d="M100,10 Q98,90 92,118 Q120,140 148,118 Q142,90 140,10" fill={TONES[T].base} stroke={TONES[T].line} strokeWidth={0.8} /><ellipse cx={108} cy={122} rx={6} ry={3} fill="#1b0f0c" opacity={0.6} /><ellipse cx={132} cy={122} rx={6} ry={3} fill="#1b0f0c" opacity={0.6} /></SkinPatch>
      : cur === 'shagreen' ? <SkinPatch title="Firm plate with an orange-peel surface on the lower back" h={150} mm={80} lesions={[{ k: 'plaque', x: 118, y: 72, r: 48, hue: T > 3 ? 'brown' : 'orange', s: 0.22, irr: 0.35, aspect: 1.6, seed: 6 }, ...scatter(70, 12, { x: 48, y: 34, w: 140, h: 76 }, 1.4, 1.8, 6).map((p): Lesion => ({ k: 'macule', x: p.x, y: p.y, r: p.r, hue: 'brown', s: 0.5, seed: p.seed }))]} />
        : pale ? (wood ? (
          <svg viewBox="0 0 240 150" className="h-auto w-full rounded-xl" role="img" aria-label="Same skin under a Wood lamp: the pale spots stand out"><title>Same skin under a Wood lamp: the pale spots stand out</title><rect width={240} height={150} fill="#1c1240" />{L.map((l, i) => <path key={i} d={blob(l.x, l.y, l.r, l.irr, l.seed, l.aspect)} fill="#a9b6ff" opacity={0.85} transform={l.rot ? `rotate(${l.rot} ${l.x} ${l.y})` : undefined} />)}</svg>
        ) : <SkinPatch title={it.name} lesions={L} h={150} mm={cur === 'white' ? 100 : 80} />) : <div className="flex min-h-[120px] items-center justify-center rounded-xl bg-muted/50 p-4 text-center text-sm text-muted-foreground">{it.look}</div>;
  const btn = (major: boolean) => TSC.filter((x) => x.major === major).map((x) => (
    <button key={x.id} type="button" aria-pressed={ids.includes(x.id)} onClick={() => tap(x.id)} className={cn('flex items-start gap-1.5 rounded-lg border px-2 py-1.5 text-left text-xs transition sm:text-sm', ids.includes(x.id) ? 'border-primary bg-primary/10 font-medium' : 'hover:bg-muted', cur === x.id && 'ring-1 ring-primary')}><span aria-hidden>{ids.includes(x.id) ? '●' : '○'}</span>{x.name}</button>
  ));
  return (
    <Frame id="tsc-criteria" title="Tuberous sclerosis: count the features" sub="Tap what you find. The picture, the verdict and the test list follow." src={['gn-tsc21', 'gn-tscgr', 'gn-tscskin']}>
      <Presets items={TSC_PRE} on={on} onPick={(x, l) => { setIds(x.ids); setCur(x.ids[0] ?? 'white'); setAge(x.age); setF(x.f); setVariant(false); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="min-w-0 space-y-2">
          {fig}
          <div className="text-sm"><b>{it.name}</b> ({it.major ? 'major' : 'minor'}). {it.when}. <span className="text-muted-foreground">{it.look}</span></div>
          <Toggle label="Wood lamp" on={wood} onChange={setWood} hint={pale ? (T > 3 ? 'spots on dark skin are easy to see without it' : 'light skin hides them in daylight') : 'works on the white spots and confetti'} />
          <ToneBar />
          <Verdict tone={v.state === 'definite' ? 'stop' : v.state === 'possible' ? 'warn' : 'info'} title={v.state === 'definite' ? 'Definite TSC' : v.state === 'possible' ? 'Possible TSC' : 'Not enough for TSC'}>{v.why}{v.state === 'possible' ? ' Test TSC1 and TSC2 and image brain, heart and kidneys. A normal gene test does not exclude it (10 to 15%).' : ''}{on === 'Two white spots only' ? ' One or two white spots are found in 1.6 to 4.7% of healthy children.' : ''}</Verdict>
          <div className="grid grid-cols-2 gap-2"><Stat label="Major" value={v.major} /><Stat label="Minor" value={v.minor} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          <div><div className="mb-1 text-sm font-semibold">Major features</div><div className="grid gap-1 sm:grid-cols-2">{btn(true)}</div></div>
          <div><div className="mb-1 text-sm font-semibold">Minor features</div><div className="grid gap-1 sm:grid-cols-2">{btn(false)}</div></div>
          <Toggle label="Pathogenic TSC1 or TSC2 variant" on={variant} onChange={setVariant} />
        </div>
      </div>
      <div className="mt-3 rounded-xl border p-3">
        <div className="mb-2 font-semibold">Who needs what, once TSC is diagnosed</div>
        <div className="mb-3 grid gap-3 sm:grid-cols-2"><Slider label="Age" value={age} min={0} max={50} step={0.5} unit=" years" onChange={setAge} /><Toggle label="Female" on={f} onChange={setF} /></div>
        <Visits rows={tscTests(age, f)} />
      </div>
    </Frame>
  );
}

/* ───────────── 3. mosaic-lines ───────────── */
const MOS = {
  nf1: { l: 'NF1', whole: 'Neurofibromatosis 1 in every cell.', part: 'Mosaic (segmental) NF1: spots, freckles or neurofibromas in one area.', hue: 'brown' as const },
  krt: { l: 'KRT1 or KRT10', whole: 'Epidermolytic ichthyosis over the whole skin.', part: 'A warty epidermal nevus along the lines. The skin between is normal.', hue: 'brown' as const },
  gnas: { l: 'GNAS', whole: 'Not seen: the change in every cell is not compatible with life.', part: 'McCune-Albright: large brown patches with a jagged edge that respect the midline, fibrous dysplasia, early puberty.', hue: 'brown' as const },
  atp: { l: 'ATP2A2 (Darier)', whole: 'Darier disease in the seborrheic areas.', part: 'Linear Darier: greasy brown papules in a line, from the teens.', hue: 'orange' as const },
  pig: { l: 'Pigment genes', whole: 'Even skin: nothing to compare with.', part: 'Pigmentary mosaicism (hypomelanosis of Ito): pale whorls. 15% of 150 children seen by dermatologists had a neurologic problem, more with four or more body sites.', hue: 'pale' as const },
};
type MosId = keyof typeof MOS;
function MosaicLines() {
  const T = useTone(); const [d, setD] = useState(2); const [g, setG] = useState<MosId>('nf1'); const [cell, setCell] = useState(1); const [hit, setHit] = useState(false);
  const k = mosaicKind(d); const M = MOS[g]; const share = mosaicShare(d); const c = Math.min(cell, 2 ** d - 1); const col = lesionColor(T, M.hue, 0.85); const limbs: Seg[] = ['left leg', 'right arm', 'left trunk', 'right trunk'];
  const dead = g === 'gnas' && k === 'whole'; const canHit = (g === 'nf1' || g === 'atp') && k === 'whole';
  const shown = (l: BLine) => { const u = (l.u + c * 0.137) % 1; if (k === 'whole') return hit && canHit && l.seg === 'left trunk' && l.u < 0.7; if (k === 'wide') return u < 0.5; if (k === 'lines') return u < (d === 2 ? 0.3 : 0.16); const seg = limbs[c % 4]; return k === 'segment' ? l.seg === seg : l.seg === seg && l.id.endsWith('1'); };
  const lines = { front: blaschko('child', 'front'), back: blaschko('child', 'back') };
  const words = { whole: 'Before the first division: every cell has it', wide: 'Very early: about half of the cells', lines: 'Early embryo: several streaks on both sides', segment: 'Later: one limb or one side', spot: 'Late: a single streak or patch' }[k];
  return (
    <Frame id="mosaic-lines" title="When does the mutation strike?" sub="The same gene can cover the body, paint the lines of Blaschko, or mark a single limb." src={['gn-mosrev', 'gn-mosaic150', 'gn-legius21', 'gn-mas']}>
      <Segmented label="Gene" value={g} onChange={(x) => { setG(x); setHit(false); }} options={(Object.keys(MOS) as MosId[]).map((x) => ({ v: x, l: MOS[x].l }))} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 330 170" className="h-auto w-full rounded-xl bg-muted/40" role="group" aria-label={`Family tree of the first cells; the change is in ${Math.round(share * 1000) / 10}% of them`}>
            <title>{`Family tree of the first cells; the change is in ${Math.round(share * 1000) / 10}% of them`}</title>
            {Array.from({ length: 6 }, (_, lv) => Array.from({ length: 2 ** lv }, (_, i) => {
              const x = (330 * (i + 0.5)) / 2 ** lv, y = 14 + lv * 28; const mut = lv >= d && Math.floor(i / 2 ** (lv - d)) === c; const r = [8, 7, 6, 5, 4, 3.2][lv];
              return <g key={`${lv}-${i}`}>{lv > 0 && <line x1={x} y1={y} x2={(330 * (Math.floor(i / 2) + 0.5)) / 2 ** (lv - 1)} y2={y - 28} stroke="currentColor" strokeOpacity={0.3} />}<circle cx={x} cy={y} r={r} fill={mut ? RED : 'hsl(var(--card))'} stroke="currentColor" strokeWidth={lv === d ? 1.4 : 0.6} className={lv === d ? 'cursor-pointer' : undefined} {...(lv === d ? { ...pressable(() => setCell(i)), 'aria-label': `Hit cell ${i + 1} of ${2 ** lv}` } : {})} />{mut && lv === d && <path d={`M${x - 3},${y - r - 9} l5,4 l-4,1 l4,5`} fill="none" stroke={AMBER} strokeWidth={1.6} />}</g>;
            }))}
          </svg>
          <Slider label="Cell divisions before the hit" value={d} min={0} max={5} onChange={(x) => { setD(x); setCell(0); }} hint="Tap a cell in the outlined row to choose which one is hit." />
          <div className="grid grid-cols-2 gap-2"><Stat label="Cells with the change" value={`${Math.round(share * 1000) / 10}%`} /><Stat label="In blood" value={k === 'whole' ? 'Yes, half of reads' : k === 'segment' || k === 'spot' ? 'Often negative' : 'Low level'} /></div>
          {canHit && <Toggle label="Second hit in the good copy" on={hit} onChange={setHit} hint="superimposed severe streak on the general disease" />}
        </div>
        <div className="min-w-0 space-y-2">
          <Doll age="child" fill={k === 'whole' && !dead && g !== 'pig' ? mix(TONES[T].base, col, 0.45) : undefined} title={`${M.l}: ${words}`} over={(v) => lines[v].map((l) => <path key={l.id} d={l.d} transform={l.transform} fill="none" stroke={shown(l) ? col : TONES[T].line} strokeWidth={shown(l) ? 3.6 : 0.4} strokeOpacity={shown(l) ? 1 : 0.35} strokeLinecap="round" />)} />
          <ToneBar className="justify-center" />
          <Verdict tone={dead ? 'stop' : 'info'} title={words}>{k === 'whole' ? M.whole : M.part}</Verdict>
          <p className="text-sm">{k === 'whole' ? (dead ? 'This gene is only ever seen as a mosaic, so it is not passed on.' : canHit && hit ? 'Type 2 mosaicism: general disease plus one severe streak where the second copy is lost.' : 'Half of the eggs or sperm carry it: 50% for each child.') : g === 'gnas' ? 'It has never been passed from parent to child.' : k === 'wide' || k === 'lines' ? 'The gonads may carry it too. Then a child gets it in every cell, with the full disease. Test affected skin against blood, and offer genetic counseling.' : 'The gonads are less likely to be involved, but the chance is not zero. Test the affected skin: blood can be negative.'}</p>
          <p className="text-xs text-muted-foreground">Schematic lines. The share assumes that all cells divide alike.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. eb-level ───────────── */
type EbKey = 'ebsLoc' | 'ebsSev' | 'jebInt' | 'jebSev' | 'ddeb' | 'rdeb' | 'kindler';
const EB: Record<EbKey, { l: string; old: string; type: EbType | 'mixed'; gene: string; inherit: string; lost?: string; look: string; scar: string; out: string; src: string }> = {
  ebsLoc: { l: 'Simplex, localized', old: 'Weber-Cockayne', type: 'ebs', gene: 'KRT5 or KRT14, one copy', inherit: 'Dominant', look: 'Blisters on soles and palms, worst in summer, from the first walks or the first long march.', scar: 'None', out: 'Normal life span. Shoes, cool feet, lancing.', src: 'gn-ebclass' },
  ebsSev: { l: 'Simplex, severe', old: 'Dowling-Meara', type: 'ebs', gene: 'KRT5 or KRT14, one copy', inherit: 'Dominant, often new', look: 'Grouped, herpes-like blisters on trunk and limbs from birth. Brown marks stay for months on dark skin.', scar: 'None or slight; milia possible', out: 'Can be alarming in infancy, then eases with age; thick palms and soles.', src: 'gn-ebclass' },
  jebInt: { l: 'Junctional, intermediate', old: 'non-Herlitz', type: 'jeb', gene: 'COL17A1, LAMB3 and others, two copies', inherit: 'Recessive', look: 'Widespread blisters, enamel pits, thin scalp hair, lost nails.', scar: 'Thin, flat scars', out: 'Adult life is usual. Skin cancer checks from 20 years.', src: 'gn-ebclass' },
  jebSev: { l: 'Junctional, severe', old: 'Herlitz', type: 'jeb', gene: 'LAMA3, LAMB3 or LAMC2, two copies', inherit: 'Recessive', lost: 'lam', look: 'Hoarse cry, raw fingertips without nails, bright beefy tissue round the mouth.', scar: 'Few live to scar', out: 'Life expectancy about 5 months: comfort first, told openly and early.', src: 'gn-jeb' },
  ddeb: { l: 'Dystrophic, dominant', old: 'Pasini, Cockayne-Touraine', type: 'deb', gene: 'COL7A1, one copy', inherit: 'Dominant', look: 'Blisters over knees, elbows, hands; milia in the scars; lost toenails, sometimes the only sign.', scar: 'Yes, with milia', out: 'Normal life span for most.', src: 'gn-ebclass' },
  rdeb: { l: 'Dystrophic, recessive severe', old: 'Hallopeau-Siemens', type: 'deb', gene: 'COL7A1, two copies', inherit: 'Recessive', lost: 'c7', look: 'Large blisters everywhere, fingers fusing into mittens, narrowed esophagus, anemia, poor growth.', scar: 'Severe, with fused digits', out: 'Squamous cell carcinoma is the main cause of death from the twenties.', src: 'gn-scc09' },
  kindler: { l: 'Kindler', old: 'Kindler syndrome', type: 'mixed', gene: 'FERMT1, two copies', inherit: 'Recessive', look: 'Blisters in infancy that fade, then sun sensitivity, mottled thin skin, sore gums.', scar: 'Atrophy', out: 'Sun protection and mouth and skin cancer checks.', src: 'gn-ebclass' },
};
function JunctionZoom({ k, rub, stain }: { k: EbKey; rub: number; stain: string }) {
  const E = EB[k]; const gap = (rub / 100) * 46; const splits: [number, number][] = E.type === 'mixed' ? [[48, gap / 3], [68.5, gap / 3], [111, gap / 3]] : [[{ ebs: 48, jeb: 68.5, deb: 111 }[E.type], gap]];
  const up = (y: number) => -splits.filter(([s]) => s > y).reduce((a, [, g]) => a + g, 0);
  const xs = Array.from({ length: 12 }, (_, i) => 12 + i * 20); const lost = (id: string) => E.lost === id; const glow = (id: string) => stain === id && !lost(id);
  const G = '#35e07e'; const lay = (y: number, c: ReactNode) => <g transform={`translate(0 ${up(y)})`}>{c}</g>;
  return (
    <svg viewBox="0 -50 330 235" className="h-auto w-full rounded-xl" role="img" aria-label={`${E.l}: the split runs ${E.type === 'ebs' ? 'inside the basal cells' : E.type === 'jeb' ? 'through the lamina lucida' : E.type === 'deb' ? 'below the lamina densa' : 'at several levels'}`}>
      <title>{`Zoom on the junction in ${E.l}`}</title>
      <rect y={-50} width={240} height={235} fill={stain ? '#07130d' : '#fff5dd'} />
      {splits.map(([y, g]) => g > 0.5 && <rect key={y} y={y + up(y + 0.1) - g} width={240} height={g} fill={stain ? '#02100a' : '#fbe9a9'} />)}
      {lay(20, <><rect y={-4} width={240} height={52} fill={stain ? '#10271c' : '#d9a0c0'} />{[0, 1, 2, 3].map((i) => <g key={i}><path d={`M${i * 60},-4 V48`} stroke={stain ? '#1d4231' : '#a9658b'} /><ellipse cx={30 + i * 60} cy={16} rx={13} ry={10} fill={stain ? '#0a1a13' : '#8a4d7c'} /></g>)}</>)}
      {lay(55, <><rect y={48} width={240} height={11} fill={stain ? '#10271c' : '#d9a0c0'} />{xs.map((x) => <path key={x} d={`M${x + 6},47 l-6,11 l-6,-11`} fill="none" stroke={stain ? '#2b6147' : '#7e3f69'} strokeWidth={1} />)}</>)}
      {lay(62, xs.map((x) => <rect key={x} x={x - 5} y={57} width={10} height={9} rx={2} fill={glow('bp') ? G : stain ? '#173526' : '#4c2a58'} />))}
      {lay(75, xs.map((x) => <path key={x} d={`M${x},70 v9 M${x - 5},72 h10`} stroke={glow('lam') ? G : stain ? '#173526' : '#2f6fb0'} strokeWidth={2.4} opacity={lost('lam') ? 0.12 : 1} />))}
      {lay(87, <rect y={81} width={240} height={11} fill={glow('c4') ? G : stain ? '#173526' : '#c98a3c'} />)}
      {lay(100, xs.map((x) => <path key={x} d={`M${x},92 q-7,14 0,17 q7,-3 0,-17`} fill="none" stroke={glow('c7') ? G : stain ? '#173526' : '#2d8a57'} strokeWidth={2.2} opacity={lost('c7') ? 0.12 : 1} />))}
      {!stain && Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${i * 28 - 8},${126 + (i % 3) * 18} q16,-8 34,0`} fill="none" stroke="#dba9a0" strokeWidth={3} />)}
      <g className="text-foreground" fontSize={9.5}><rect x={240} y={-50} width={90} height={235} fill="hsl(var(--card))" />
        {[['basal cell', 20 + up(20)], ['collagen XVII', 63 + up(62)], [`laminin 332${lost('lam') ? ': none' : ''}`, 76 + up(75)], ['lamina densa', 89 + up(87)], [`collagen VII${lost('c7') ? ': none' : ''}`, 104 + up(100)], ['dermis', 150]].map(([t, y]) => <text key={t} x={246} y={Number(y) + 3} fill="currentColor">{t}</text>)}
        {gap > 14 && splits.slice(0, 1).map(([y, g]) => <text key={y} x={120} y={y + up(y + 0.1) - g / 2 + 3} textAnchor="middle" fill={stain ? '#bde8cf' : '#7a5a10'} fontWeight={700}>{E.type === 'mixed' ? 'split 1 of 3' : 'blister'}</text>)}
      </g>
    </svg>
  );
}
function EbLevel() {
  const [k, setK] = useState<EbKey>('rdeb'); const [rub, setRub] = useState(70); const [stain, setStain] = useState(''); const [age, setAge] = useState(35);
  const E = EB[k]; const lv: SplitLevel = E.type === 'ebs' ? 'suprabasal' : E.type === 'jeb' ? 'junction' : 'sublamina'; const a = ANCHORS.find((x) => x.id === stain);
  const side = E.type !== 'mixed' && stain ? markerSide(E.type, stain) : '';
  return (
    <Frame id="eb-level" title="Where does the skin split?" sub="Rub the skin, open the split, then stain it as the laboratory does." src={[...new Set(['gn-ebclass', 'gn-eblab', 'gn-ebprev', E.src])]}>
      <Segmented label="Type" value={k} onChange={setK} options={(Object.keys(EB) as EbKey[]).map((x) => ({ v: x, l: EB[x].l }))} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <JunctionZoom k={k} rub={rub} stain={stain} />
          <Slider label="Rub the skin" value={rub} min={0} max={100} step={5} unit="%" onChange={setRub} />
          <Segmented label="Immunofluorescence stain" value={stain} onChange={setStain} options={[{ v: '', l: 'None' }, { v: 'bp', l: 'XVII' }, { v: 'lam', l: 'Laminin' }, { v: 'c4', l: 'IV' }, { v: 'c7', l: 'VII' }]} />
          {stain && <Verdict tone={E.lost === stain ? 'stop' : 'info'} title={E.lost === stain ? `${a?.name}: no glow` : side ? `${a?.name}: on the ${side} of the blister` : `${a?.name}: on roof and floor`}>{E.lost === stain ? 'The missing protein names the gene to test first.' : side === 'roof' ? 'The split runs below this protein, so it went up with the roof.' : side ? 'The split runs above this protein, so it stayed on the floor.' : 'Several split levels in one biopsy point to Kindler EB.'}</Verdict>}
        </div>
        <div className="min-w-0 space-y-3">
          <SkinSection title={`Blister level in ${E.l}`} split={lv} splitSize={rub / 100} fill={E.type === 'deb' ? 'blood' : 'clear'} />
          <ToneBar />
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
            {[['Old name', E.old], ['Gene', E.gene], ['Passed on', E.inherit], ['Picture', E.look], ['Scars', E.scar], ['Outlook', E.out]].map(([x, y]) => <div key={x} className="contents"><dt className="text-muted-foreground">{x}</dt><dd>{y}</dd></div>)}
          </dl>
          {E.type === 'ebs' && <p className="text-xs text-muted-foreground">The upper drawing shows the split just above the basal layer. The true split runs through the lower half of the basal cells, as in the zoom.</p>}
        </div>
      </div>
      {k === 'rdeb' && (
        <div className="mt-3 grid gap-3 rounded-xl border p-3 md:grid-cols-2">
          <Plot x={[0, 60]} y={[0, 100]} xTicks={[0, 10, 20, 35, 45, 55]} yTicks={[0, 25, 50, 75, 100]} xLabel="Age, years" yLabel="Cumulative risk, %" title="Skin cancer in severe recessive dystrophic EB">
            {(sx, sy) => <g><path d={pathOf(SCC_CUM, sx, sy)} fill="none" stroke={RED} strokeWidth={2.4} /><path d={pathOf(SCC_DEATH, sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2.4} strokeDasharray="5 3" />{SCC_CUM.slice(1).map(([x, y]) => <circle key={x} cx={sx(x)} cy={sy(y)} r={3} fill={RED} />)}<line x1={sx(age)} x2={sx(age)} y1={sy(0)} y2={sy(100)} stroke="currentColor" strokeOpacity={0.6} /><text x={sx(24)} y={sy(62)} fontSize={10} fill={RED}>SCC</text><text x={sx(44)} y={sy(54)} fontSize={10} fill={VIOLET}>death from it</text></g>}
          </Plot>
          <div className="space-y-2"><Slider label="Age" value={age} min={0} max={55} unit=" years" onChange={setAge} /><div className="grid grid-cols-2 gap-2"><Stat label="Had an SCC" value={age < 20 ? 'under 8%' : `${Math.round(interp(SCC_CUM, age))}%`} tone={RED} /><Stat label="Died of it" value={age < 25 ? 'rare' : `${Math.round(interp(SCC_DEATH, age))}%`} tone={VIOLET} /></div>
            <p className="text-sm">{age < 9 ? 'No routine cancer checks yet. Teach the family what a wrong wound looks like.' : 'Look at the whole skin every 3 to 6 months. Biopsy a wound open for 4 weeks or more, heaped up, rolled at the edge or newly painful.'} <Cite ids={['gn-scc09', 'gn-ebcancer', 'gn-rdeb25']} /></p><p className="text-xs text-muted-foreground">US registry points at 20, 35, 45 and 55 years, joined by straight lines.</p></div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 5. eb-first-hours ───────────── */
function EbFirstHours() {
  const T = useTone(); const [picks, setPicks] = useState<Record<string, number>>({}); const [cur, setCur] = useState(EB_JOBS[0].id);
  const j = EB_JOBS.find((x) => x.id === cur) ?? EB_JOBS[0]; const p = picks[j.id]; const res = p === undefined ? undefined : j.choices[p]; const h = ebHarm(picks); const done = Object.keys(picks).length; const ok = (id: string) => { const c = picks[id]; return c !== undefined && EB_JOBS.find((x) => x.id === id)?.choices[c].good; };
  const raw = mix('#c63d3d', TONES[T].base, 0.22); const BACK = ['nape']; const last = j.id;
  const wound = (v: View, id: string, i: number, r: number, key: string, fresh = false, u = 0, w = 0) => { const [x, y] = spot('infant', v, id, i, u, w); return <g key={key}><path d={blob(x, y, r, 0.45, id.length * 7 + i, 0.8)} fill={raw} stroke={fresh ? 'hsl(var(--primary))' : TONES[T].scale} strokeWidth={fresh ? 1.6 : 0.6} strokeDasharray={fresh ? '3 2' : undefined} /></g>; };
  const fresh = new Set((res?.harm ?? []).map((q) => q.region));
  return (
    <Frame id="eb-first-hours" title="Newborn with raw skin: the first hours" sub="A term boy, 40 minutes old. Both shins are bare, blisters on hands and heels, two erosions in the mouth. Do the seven jobs without making it worse." src={['gn-ebnewborn', 'gn-gosh']}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {EB_JOBS.map((x) => { const c = picks[x.id]; const g = c === undefined ? null : x.choices[c].good; return <button key={x.id} type="button" onClick={() => setCur(x.id)} aria-pressed={cur === x.id} className={cn('rounded-full border px-3 py-1 text-sm font-medium', cur === x.id && 'ring-2 ring-primary', g === true && 'border-emerald-500 bg-emerald-500/10', g === false && 'border-rose-500 bg-rose-500/10')}>{g === true ? '✓ ' : g === false ? '✗ ' : ''}{x.name}</button>; })}
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 space-y-2">
          <Doll age="infant" title={`Newborn chart. New damage at ${h.sites.length} sites`} over={(v) => (
            <g>
              {v === 'front' && <>
                {[0, 1].map((i) => wound(v, 'shin', i, 9, `b${i}`))}
                {ok('dress') && [0, 1].map((i) => { const [x, y] = spot('infant', v, 'shin', i); return <g key={i}><rect x={x - 11} y={y - 16} width={22} height={32} rx={4} fill="#f6f4ee" stroke="#a9a397" strokeWidth={0.8} /><path d={`M${x - 11},${y - 6} h22 M${x - 11},${y + 5} h22`} stroke="#cfc9bb" strokeWidth={0.8} /></g>; })}
                {[0, 1].map((i) => { const [x, y] = spot('infant', v, 'palm', i); return ok('blister') ? <ellipse key={i} cx={x} cy={y} rx={4.4} ry={3} fill={mix(TONES[T].base, '#e9d3a6', 0.35)} stroke={TONES[T].line} strokeWidth={0.6} strokeDasharray="2 1" /> : <g key={i}><circle cx={x} cy={y} r={5} fill="#f3e2b4" stroke={TONES[T].line} strokeWidth={0.7} opacity={0.95} /><ellipse cx={x - 1.6} cy={y - 1.8} rx={1.4} ry={0.8} fill="#fff" /></g>; })}
                {(() => { const [x, y] = spot('infant', v, 'abdomen', 0, 0, 0.1); return <g><path d={`M${x},${y} q5,6 1,12`} stroke="#d9c79c" strokeWidth={4} fill="none" strokeLinecap="round" />{ok('cord') ? <path d={`M${x - 2},${y + 5} h9`} stroke="#fff" strokeWidth={1.8} /> : <rect x={x - 7} y={y + 7} width={17} height={5} rx={1.5} fill="#3f8fd6" stroke="#1d4f80" />}</g>; })()}
                {picks.id === 0 && (() => { const [x, y] = spot('infant', v, 'ankle', 0); return <rect x={x - 8} y={y - 2} width={16} height={5} rx={1} fill="#fff" stroke={BLUE} />; })()}
                {picks.id === 2 && (() => { const [x, y] = spot('infant', v, 'wrist', 0); return <rect x={x - 8} y={y - 2} width={16} height={5} rx={1} fill="#fff" stroke={BLUE} />; })()}
                {picks.feed === 0 && (() => { const [x, y] = spot('infant', v, 'midface', 0, 0, 0.3); return <path d={`M${x},${y} q14,4 24,-8`} fill="none" stroke="#e8d24a" strokeWidth={2} />; })()}
                {(() => { const [x, y] = spot('infant', v, 'chin', 0, 0, 0.12); return <ellipse cx={x} cy={y} rx={5} ry={2.4} fill={raw} />; })()}
              </>}
              {v === 'back' && [0, 1].map((i) => { const [x, y] = spot('infant', v, 'sole', i); return <circle key={i} cx={x} cy={y} r={ok('blister') ? 3 : 4.6} fill={ok('blister') ? mix(TONES[T].base, '#e9d3a6', 0.35) : '#f3e2b4'} stroke={TONES[T].line} strokeWidth={0.7} />; })}
              {h.sites.filter((s) => BACK.includes(s) === (v === 'back')).flatMap((s) => (s === 'abdomen' || s === 'chin' || s === 'groin' || s === 'chest' || s === 'nape' ? [0] : [0, 1]).map((i) => wound(v, s, i, s === 'shin' ? 13 : ['chest', 'groin', 'abdomen'].includes(s) ? 9 : 5.5, `${s}${i}`, fresh.has(s), s === 'cheeks' ? 0.1 : 0, s === 'abdomen' ? 0.2 : 0)))}
            </g>)} />
          <ToneBar className="justify-center" />
          <div className="grid grid-cols-2 gap-2"><Stat label="Jobs done well" value={`${h.good} of ${EB_JOBS.length}`} tone={GREEN} /><Stat label="New sites torn" value={h.sites.length} tone={h.sites.length ? RED : undefined} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="font-medium">{j.ask}</div>
          <div className="grid gap-2">
            {j.choices.map((c, i) => <button key={c.text} type="button" onClick={() => setPicks({ ...picks, [last]: i })} aria-pressed={p === i} className={cn('rounded-xl border p-2.5 text-left text-sm transition hover:border-primary', p === i && (c.good ? 'border-emerald-500 bg-emerald-500/10' : 'border-rose-500 bg-rose-500/10'))}>{c.text}</button>)}
          </div>
          {res && <Verdict tone={res.good ? 'ok' : 'stop'} title={res.good ? 'No new damage' : `New wound: ${(res.harm ?? []).map((q) => q.name).join(', ')}`}>{res.why}</Verdict>}
          {res && done < EB_JOBS.length && <Button onClick={() => { const n = EB_JOBS.find((x) => picks[x.id] === undefined); if (n) setCur(n.id); }}>Next job</Button>}
          {done === EB_JOBS.length && <Verdict tone={h.bad ? 'warn' : 'ok'} title={h.bad ? `${h.bad} job${h.bad > 1 ? 's' : ''} to redo: tap a red tab` : 'Seven of seven. Now find out which type it is.'}>Exclude infection and send blood for an EB gene panel. A biopsy from the edge of a fresh, rubbed blister gives the split level within days. Do the newborn screen from a vein on day 2 or 3. Call the regional EB center and photograph the skin. Give no outlook before the type is known.</Verdict>}
          {done > 0 && <Button variant="outline" onClick={() => { setPicks({}); setCur(EB_JOBS[0].id); }}><RotateCcw className="h-4 w-4" /> New baby</Button>}
          <p className="text-xs text-muted-foreground">Dashed outline: the wound your last choice made.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. eb-therapies ───────────── */
const EBD: Record<EbDrug, { l: string; gen: string; what: string; how: string; a: number; b: number; bars: string; trial: string; warn: string; src: string[] }> = {
  vyjuvek: { l: 'Vyjuvek', gen: 'beremagene geperpavec', what: 'A cold-sore virus that cannot multiply, carrying a working COL7A1 gene into the wound cells.', how: 'Drops of gel about 1 cm apart, once a week, by a nurse, a carer or the patient. Dressing on top until the next change.', a: 65, b: 26, bars: 'Wounds fully closed at 6 months', trial: '31 patients; one wound got the gel, its twin a plain gel. Difference 39 points (95% CI 14 to 63).', warn: 'Itch and chills in about 10%. Helpers wear gloves; a pregnant person should not apply it.', src: ['gn-vyjlab', 'gn-vyjnews'] },
  zevaskyn: { l: 'Zevaskyn', gen: 'prademagene zamikeracel', what: 'Sheets grown from the patient\'s own skin cells after a working COL7A1 gene was put in.', how: 'Two small biopsies, weeks of culture, then up to 12 sheets of 41 cm² stitched on in the operating room, once.', a: 81.4, b: 16.3, bars: 'Wounds at least half healed at week 24', trial: '11 patients aged 6 to 40, 43 pairs of large old wounds: 35 of 43 against 7 of 43.', warn: 'Cancer after gene insertion is a labeled concern: watch the site for life. Tell the family it treats chosen wounds, not the disease.', src: ['gn-zeva'] },
  filsuvez: { l: 'Filsuvez', gen: 'birch triterpenes', what: 'A birch bark gel that speeds closure. It does not touch the gene.', how: 'A 1 mm layer on the wound at every dressing change, under a non-stick dressing, at home.', a: 41.3, b: 28.9, bars: 'Target wound closed by day 45', trial: '223 patients. By day 90 the gap had shrunk: 50.5% against 43.9%.', warn: 'Local pain and itch. Stop for a skin reaction or a suspected cancer.', src: ['gn-fils'] },
};
function EbTherapies() {
  const [d, setD] = useState<EbDrug>('vyjuvek'); const [t, setT] = useState<EbPatient>('rdeb'); const [m, setM] = useState(30); const [area, setArea] = useState(80); const [on, setOn] = useState<string>();
  const D = EBD[d]; const fit = ebFit(d, t, m); const y = m / 12; const n = nnt(D.a, D.b);
  return (
    <Frame id="eb-therapies" title="Three products for EB wounds" sub="Choose the child, then the product: does the label fit, how much, and what did the trial show?" src={D.src}>
      <Presets on={on} items={[{ l: 'Girl, 5 months, RDEB', v: { t: 'rdeb', m: 5, area: 40 } }, { l: 'Boy, 9, JEB', v: { t: 'jeb', m: 108, area: 60 } }, { l: 'Teen, 15, RDEB, big back wound', v: { t: 'rdeb', m: 180, area: 200 } }, { l: 'Child, 4, EBS', v: { t: 'ebs', m: 48, area: 20 } }]} onPick={(v, l) => { setT(v.t as EbPatient); setM(v.m); setArea(v.area); setOn(l); }} />
      <Segmented value={d} onChange={setD} options={(Object.keys(EBD) as EbDrug[]).map((x) => ({ v: x, l: EBD[x].l }))} label="Product" />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented value={t} onChange={(x) => { setT(x); setOn(undefined); }} label="EB type" options={[{ v: 'rdeb', l: 'Dystrophic, recessive' }, { v: 'ddeb', l: 'Dystrophic, dominant' }, { v: 'jeb', l: 'Junctional' }, { v: 'ebs', l: 'Simplex' }, { v: 'kindler', l: 'Kindler' }]} />
          <Slider label="Age" value={m} min={0} max={480} step={1} unit={m < 24 ? ' months' : ` months (${Math.round(y)} years)`} onChange={setM} />
          <Slider label="Wound area" value={area} min={5} max={600} step={5} unit=" cm²" onChange={setArea} />
          <Verdict tone={fit.ok ? 'ok' : 'stop'} title={fit.ok ? `${D.l}: the label fits` : `${D.l}: outside the label`}>{fit.why}</Verdict>
          <Stat label={d === 'vyjuvek' ? 'Most per week, all wounds together' : d === 'zevaskyn' ? 'Sheets for this area' : 'Gel for one 1 mm layer'} value={!fit.ok ? '-' : d === 'vyjuvek' ? `${vyjuvekMl(y)} mL (${vyjuvekMl(y) * 2} billion PFU)` : d === 'zevaskyn' ? `${zevSheets(area)}${area > 492 ? ' (the maximum: 492 cm²)' : ''}` : `${filsuvezMl(area)} mL`} />
          {fit.ok && <p className="text-xs text-muted-foreground">{d === 'vyjuvek' ? 'Limit: 1 mL a week under 3 years, 2 mL from 3 years. If the wounds need more, choose which ones to treat this week.' : d === 'zevaskyn' ? `Area divided by 41 cm², rounded up, at most 12: ${area} / 41 = ${(area / 41).toFixed(1)}.` : `Area times 0.1 cm: ${area} x 0.1 = ${filsuvezMl(area)} mL each change.`}</p>}
        </div>
        <div className="min-w-0 space-y-3">
          <div><b>{D.gen}</b><p className="text-sm">{D.what}</p><p className="mt-1 text-sm text-muted-foreground">{D.how}</p></div>
          <div className="rounded-xl border p-3">
            <div className="mb-2 text-sm font-medium">{D.bars}</div>
            {[[D.l, D.a, GREEN], ['Control', D.b, 'hsl(220 9% 55%)']].map(([l, v, c]) => <div key={String(l)} className="mb-1.5 flex items-center gap-2 text-sm"><span className="w-20 shrink-0">{l}</span><div className="h-4 flex-1 overflow-hidden rounded bg-muted"><div className="h-full rounded" style={{ width: `${v}%`, background: String(c) }} /></div><span className="w-14 text-right font-semibold tabular-nums">{v}%</span></div>)}
            <p className="mt-2 text-sm">Treat {n} wounds for one more success. <span className="text-muted-foreground">{D.trial}</span></p>
          </div>
          <p className="text-sm"><b>Watch:</b> {D.warn}</p>
          <p className="text-xs text-muted-foreground">The three trials measured different things in different wounds. Do not compare the bars across products.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. scale-reader ───────────── */
function ScaleArt({ f }: { f: IchFind }) {
  const T = useTone(); const t = TONES[T]; const R = rng(23); const s = f.scale; const size = { fine: 9, brown: 21, plate: 38, redfine: 8, warty: 12, double: 0 }[s]; const red = s === 'redfine' || s === 'double';
  const col = s === 'fine' ? mix(t.scale, t.base, 0.35) : s === 'brown' ? mix(t.hues.brown, t.base, 0.25) : s === 'plate' ? mix(t.hues.brown, '#3b2a20', 0.35) : t.scale; const clear = (x: number) => f.folds === 'spared' && x > 98 && x < 142;
  const cells: { d: string; k: string; o: number }[] = [];
  if (size && s !== 'warty') for (let y = 0; y < 150 / size + 1; y++) for (let x = 0; x < 240 / size + 1; x++) {
    const cx = (x + (y % 2) * 0.5) * size, cy = y * size * 0.88; const keep = R() < (s === 'plate' ? 1 : s === 'fine' ? 0.8 : 0.93), o = 0.55 + R() * 0.4; if (!keep || clear(cx)) continue;
    const pts = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 6.283 + 0.5, q = size * 0.5 * (0.86 + R() * 0.16); return `${(cx + Math.cos(a) * q).toFixed(1)},${(cy + Math.sin(a) * q).toFixed(1)}`; }); cells.push({ d: `M${pts.join('L')}Z`, k: `${x}-${y}`, o });
  }
  return (
    <SkinPatch title={`Elbow region: ${s} scale, crease ${f.folds}`} lesions={red ? [{ k: 'macule', x: 60, y: 75, r: 85, hue: 'red', s: 0.55, soft: true, seed: 3 }, { k: 'macule', x: 180, y: 75, r: 85, hue: 'red', s: 0.55, soft: true, seed: 5 }] : []} h={150}>
      <g>{cells.map((c) => <path key={c.k} d={c.d} fill={col} stroke={mix(col, t.line, 0.5)} strokeWidth={0.6} opacity={c.o} />)}
        {s === 'warty' && Array.from({ length: 17 }, (_, i) => { const y = 5 + i * 9; const seg = clear(120) ? `M0,${y} q24,-5 48,0 t48,0 M144,${y} q24,-5 48,0 t48,0` : `M0,${y} q30,-6 60,0 t60,0 t60,0 t60,0`; return <g key={i}><path d={seg} fill="none" stroke={mix(t.hues.brown, '#8d7a55', 0.4)} strokeWidth={6.4} /><path d={seg} fill="none" stroke="#fff" strokeOpacity={0.25} strokeWidth={1.4} transform="translate(0 -1.6)" /></g>; })}
        {s === 'double' && [[56, 52, 34], [186, 60, 40], [66, 118, 24]].map(([x, y, r]) => <g key={x} fill="none"><path d={blob(x, y, r, 0.45, x, 1.2)} stroke={lesionColor(T, 'red', 0.9)} strokeWidth={9} /><path d={blob(x, y, r + 4.5, 0.45, x, 1.2)} stroke={t.scale} strokeWidth={1.8} /><path d={blob(x, y, r - 4.5, 0.45, x, 1.2)} stroke={t.scale} strokeWidth={1.8} /></g>)}
        <path d="M112,0 Q122,75 112,150 M126,0 Q134,75 126,150" fill="none" stroke={t.line} strokeWidth={1} opacity={0.6} /><text x={120} y={12} textAnchor="middle" fontSize={8} fill="#fff" stroke="#000" strokeWidth={2} paintOrder="stroke">elbow crease</text></g>
    </SkinPatch>
  );
}
function PalmArt({ palms }: { palms: IchFind['palms'] }) {
  const T = useTone(); const t = TONES[T];
  return <SkinPatch site="palm" h={90} title={palms === 'lines' ? 'Palm with too many deep lines' : palms === 'thick' ? 'Thick yellow palm' : 'Normal palm'} lesions={palms === 'thick' ? [{ k: 'plaque', x: 120, y: 45, r: 42, aspect: 2.4, hue: 'yellow', s: 0.6, irr: 0.1, scale: 'keratotic' }] : []}><g fill="none" stroke={mix(t.line, '#000000', 0.2)} strokeWidth={1.4}><path d="M10,28 Q110,14 226,34" /><path d="M10,46 Q120,48 200,82" />{palms === 'lines' && Array.from({ length: 15 }, (_, i) => <path key={i} d={`M${12 + i * 15},${6 + (i % 4) * 9} q${8 + (i % 3) * 4},22 ${2 + (i % 5) * 3},${52 + (i % 3) * 8}`} strokeWidth={1.1} opacity={0.75} />)}</g></SkinPatch>;
}
const ICH_PRE: { l: string; v: IchFind }[] = [
  { l: 'Girl, 6, dry shins', v: { sex: 'girl', onset: 'later', birth: 'normal', scale: 'fine', folds: 'spared', palms: 'lines' } }, { l: 'Boy, 2, dirty neck', v: { sex: 'boy', onset: 'infancy', birth: 'normal', scale: 'brown', folds: 'spared', palms: 'normal' } },
  { l: 'Girl, 8, plates', v: { sex: 'girl', onset: 'birth', birth: 'collodion', scale: 'plate', folds: 'involved', palms: 'thick' } }, { l: 'Boy, 10 months, red', v: { sex: 'boy', onset: 'birth', birth: 'red', scale: 'double', folds: 'involved', palms: 'normal' } }, { l: 'Man, 52, new', v: { sex: 'boy', onset: 'adult', birth: 'normal', scale: 'fine', folds: 'spared', palms: 'normal' } },
];
function ScaleReader() {
  const [f, setF] = useState<IchFind>(ICH_PRE[1].v); const [on, setOn] = useState<string | undefined>(ICH_PRE[1].l); const r = ichRank(f); const get = (id: IchId) => ICH.find((x) => x.id === id) ?? ICH[0]; const top = get(r[0].id); const max = Math.max(1, r[0].pts); const close = r[1].pts > 0 && r[0].pts - r[1].pts < 3;
  const set = <K extends keyof IchFind>(k: K) => (v: IchFind[K]) => { setF({ ...f, [k]: v }); setOn(undefined); };
  return (
    <Frame id="scale-reader" title="Read the scale" sub="Set what you see. The skin is redrawn, and the types are ranked with the reason." src={['gn-flg', 'gn-xli', 'gn-msdich', 'gn-nhsich', 'gn-netherton']}>
      <Presets items={ICH_PRE} on={on} onPick={(v, l) => { setF(v); setOn(l); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <ScaleArt f={f} /><PalmArt palms={f.palms} /><ToneBar />
          <Segmented label="Scale" value={f.scale} onChange={set('scale')} options={[{ v: 'fine', l: 'Fine, gray-white' }, { v: 'brown', l: 'Large, dark, stuck on' }, { v: 'plate', l: 'Big plates' }, { v: 'redfine', l: 'Fine on red skin' }, { v: 'warty', l: 'Warty ridges' }, { v: 'double', l: 'Rings, double edge' }]} />
          <Segmented label="Creases" value={f.folds} onChange={set('folds')} options={[{ v: 'spared', l: 'Clear' }, { v: 'involved', l: 'Involved' }]} />
          <Segmented label="Palms" value={f.palms} onChange={set('palms')} options={[{ v: 'normal', l: 'Normal' }, { v: 'lines', l: 'Too many lines' }, { v: 'thick', l: 'Thick' }]} />
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Sex" value={f.sex} onChange={set('sex')} options={[{ v: 'boy', l: 'Male' }, { v: 'girl', l: 'Female' }]} />
          <Segmented label="Start" value={f.onset} onChange={set('onset')} options={[{ v: 'birth', l: 'Birth' }, { v: 'infancy', l: 'First months' }, { v: 'later', l: 'Later in childhood' }, { v: 'adult', l: 'Adult' }]} />
          <Segmented label="Skin at birth" value={f.birth} onChange={set('birth')} options={[{ v: 'normal', l: 'Normal or peeling' }, { v: 'collodion', l: 'Collodion' }, { v: 'red', l: 'Red' }, { v: 'blisters', l: 'Blisters' }, { v: 'armor', l: 'Armor plates' }]} />
          <Verdict tone={close ? 'warn' : 'info'} title={r[0].pts <= 0 ? 'No type fits: check the findings' : `${top.name}${close ? `, close to ${get(r[1].id).name}` : ''}`}>
            {r[0].hits.join('; ') || 'nothing typical yet'}{r[0].against.length ? `. Against: ${r[0].against.join('; ')}` : ''}.
          </Verdict>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">{[['Gene', top.gene], ['Name since 2025', top.now], ['Passed on', top.inherit], ['One test', top.test], ['Then', top.note]].map(([x, y]) => <div key={x} className="contents"><dt className="text-muted-foreground">{x}</dt><dd>{y}</dd></div>)}</dl>
          <div className="space-y-1">{r.slice(0, 4).map((q) => <div key={q.id} className="flex items-center gap-2 text-xs"><span className="w-36 shrink-0 truncate">{get(q.id).name}</span><div className="h-2.5 flex-1 overflow-hidden rounded bg-muted"><div className="h-full rounded" style={{ width: `${clamp((q.pts / max) * 100, 0, 100)}%`, background: `hsl(${get(q.id).hue} 65% 48%)` }} /></div></div>)}</div>
          <p className="text-xs text-muted-foreground">The ranking weights are ours, for teaching. They are not a published score.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. collodion-care ───────────── */
const COL0: Collodion = { day: 1, hum: 35, temp: 33, replace: 40, emo: 2, kind: 'plain', eyes: false, lines: true };
const COL_PRE: { l: string; v: Collodion }[] = [{ l: 'As found', v: COL0 }, { l: 'By the guideline', v: { day: 1, hum: 70, temp: 33, replace: 100, emo: 6, kind: 'plain', eyes: true, lines: false } }, { l: 'Too hot and wet, day 12', v: { day: 12, hum: 90, temp: 36, replace: 100, emo: 6, kind: 'plain', eyes: true, lines: false } }, { l: 'Wrong ointment', v: { day: 3, hum: 65, temp: 33, replace: 90, emo: 5, kind: 'salicylic', eyes: true, lines: false } }];
function CollodionCare() {
  const T = useTone(); const t = TONES[T]; const [c, setC] = useState<Collodion>(COL0); const [on, setOn] = useState<string | undefined>('As found'); const r = collodionRun(c); const [lo, hi] = humidityBand(c.day);
  const set = <K extends keyof Collodion>(k: K) => (v: Collodion[K]) => { setC({ ...c, [k]: v }); setOn(undefined); };
  const cover = clamp(1 - (c.day - 1) / 24, 0.1, 1); const cracks = Math.round(clamp((lo + 5 - c.hum) / 5, 0, 9)); const skin = mix(t.base, '#cf4b45', T > 3 ? 0.16 : 0.24); const ink = r.temp > 37.5 ? '#d8452f' : r.temp < 36.5 ? '#3f79c9' : null; const naT = r.na > 150 ? RED : r.na > 145 ? AMBER : GREEN;
  return (
    <Frame id="collodion-care" title="Collodion baby: run the incubator" sub="Born today, 3.0 kg, wrapped in a tight shiny membrane, lids and lips pulled outward. Set the care and follow 24 hours." src={['gn-ich2', 'gn-collodion', 'gn-icheat']}>
      <Presets items={COL_PRE} on={on} onPick={(v, l) => { setC(v); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 340 190" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label={`Baby in an incubator at ${c.hum}% humidity and ${c.temp} °C`}>
            <title>{`Baby in an incubator at ${c.hum}% humidity and ${c.temp} °C`}</title>
            <rect x={14} y={20} width={312} height={140} rx={16} fill="hsl(200 60% 60% / .10)" stroke="hsl(200 40% 50%)" strokeWidth={2} /><rect x={6} y={160} width={328} height={14} rx={4} fill="hsl(210 15% 55%)" />
            {[90, 240].map((x) => <circle key={x} cx={x} cy={142} r={13} fill="none" stroke="hsl(200 40% 50%)" strokeOpacity={0.5} />)}
            <g transform="translate(296 28) rotate(90)">
              <g fill={skin} stroke={t.line} strokeWidth={0.6}>{regions('infant', 'front').map((q) => <g key={q.id}>{q.shapes.map((s, i) => shapeOf(s, i))}</g>)}</g>
              <g fill="#f3dfae" opacity={0.5 * cover}>{regions('infant', 'front').map((q) => <g key={q.id}>{q.shapes.map((s, i) => shapeOf(s, i))}</g>)}</g>
              <g stroke="#fff" strokeLinecap="round" fill="none" opacity={0.85 * cover}><path d="M50,82 Q46,104 50,128" strokeWidth={4} /><path d="M53,14 Q46,22 45,34" strokeWidth={3} /><path d="M49,172 V206 M76,172 V206" strokeWidth={2.4} /></g>
              <g stroke="#7e1f1d" strokeWidth={1.5} fill="none">{Array.from({ length: cracks }, (_, i) => <path key={i} d={`M${46 + ((i * 17) % 34)},${78 + i * 9} l5,3 l4,-3 l6,4`} />)}</g>
              {[-1, 1].map((s) => <g key={s}><ellipse cx={65 + s * 11} cy={34} rx={6} ry={4.4} fill="#c0312f" /><ellipse cx={65 + s * 11} cy={34} rx={4} ry={2.4} fill={c.eyes ? '#eaf6ff' : '#dfd6c4'} /><circle cx={65 + s * 11} cy={34} r={1.7} fill="#2a1a16" />{c.eyes && <circle cx={65 + s * 11 - 1.6} cy={33} r={0.8} fill="#fff" />}</g>)}
              <ellipse cx={65} cy={52} rx={9} ry={5.4} fill="#c0312f" /><ellipse cx={65} cy={52} rx={5} ry={2.4} fill="#4d1212" />
              {c.lines && <path d="M34,104 q-14,-6 -20,8 t-10,22" stroke="#e24b4b" strokeWidth={2} fill="none" />}
              {ink && <g fill={ink} opacity={0.2}>{regions('infant', 'front').map((q) => <g key={q.id}>{q.shapes.map((s, i) => shapeOf(s, i))}</g>)}</g>}
            </g>
            {Array.from({ length: Math.round(clamp(c.hum - 25, 0, 70) * 0.8) }, (_, i) => <circle key={i} cx={24 + ((i * 53.7) % 292)} cy={28 + ((i * 31.3) % 124)} r={1.5} fill="hsl(200 80% 62%)" opacity={0.55} />)}
            <text x={24} y={15} fontSize={10} fill="currentColor">{`${c.hum}% humidity, ${c.temp} °C, day ${c.day}`}</text>
          </svg>
          <div className="grid grid-cols-3 gap-2"><Stat label="Sodium at 24 h" value={`${Math.round(r.na)}`} tone={naT} /><Stat label="Temperature" value={`${r.temp.toFixed(1)} °C`} tone={ink ?? GREEN} /><Stat label="Weight" value={`${Math.abs(r.weight) < 0.05 ? '0.0' : r.weight.toFixed(1)}%`} tone={r.weight < -5 ? RED : undefined} /></div>
          <Plot h={170} x={[0, 24]} y={[135, 165]} xTicks={[0, 6, 12, 18, 24]} yTicks={[135, 145, 155, 165]} xLabel="Hours" yLabel="Sodium, mEq/L" title="Sodium over 24 hours in the model">{(sx, sy) => <g><rect x={sx(0)} y={sy(145)} width={sx(24) - sx(0)} height={sy(135) - sy(145)} fill={GREEN} opacity={0.12} /><path d={pathOf(r.pts.map((p): [number, number] => [p.h, clamp(p.na, 135, 165)]), sx, sy)} fill="none" stroke={naT} strokeWidth={2.6} /></g>}</Plot>
          <ToneBar />
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Day of life" value={c.day} min={1} max={21} onChange={set('day')} hint="the membrane sheds over the first weeks" />
          <Slider label="Humidity" value={c.hum} min={30} max={95} step={5} unit="%" onChange={set('hum')} hint={`fits today: ${lo} to ${hi}%`} />
          <Slider label="Incubator temperature" value={c.temp} min={28} max={38} step={0.5} unit=" °C" onChange={set('temp')} hint="aim: 32 to 34 °C" />
          <Slider label="Extra water replaced" value={c.replace} min={0} max={100} step={10} unit="%" onChange={set('replace')} hint={`skin loses ${Math.round(r.lossKg)} mL/kg today; weigh daily`} />
          <Slider label="Ointment" value={c.emo} min={0} max={8} unit=" times a day" onChange={set('emo')} />
          <Segmented label="Which ointment" value={c.kind} onChange={set('kind')} options={[{ v: 'plain', l: 'Plain petrolatum' }, { v: 'urea', l: 'Urea' }, { v: 'salicylic', l: 'Salicylic acid' }, { v: 'silver', l: 'Silver sulfadiazine' }]} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Eye lubricant" on={c.eyes} onChange={set('eyes')} /><Toggle label="Umbilical line" on={c.lines} onChange={set('lines')} hint="not needed by any drug or fluid now" /></div>
          <Verdict tone={r.bad === 0 ? 'ok' : r.bad < 3 ? 'warn' : 'stop'} title={r.bad === 0 ? 'Safe care for this day' : `${r.bad} thing${r.bad > 1 ? 's' : ''} to fix`}><ul className="list-disc space-y-1 pl-4">{r.flags.map((x) => <li key={x.t} className={x.bad ? 'font-semibold' : ''}>{x.t}</li>)}</ul></Verdict>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">A teaching model. The care targets are from the 2019 European guideline. Water loss starts from {TEWL_ICH} mL/m²/h, measured in children with ichthyosis, not in newborns, and scales with dryness of the air. Vital signs are computed, not measured. Do not peel the membrane.</p>
    </Frame>
  );
}

/* ───────────── 9. barrier-loss ───────────── */
function BarrierLoss() {
  const [kg, setKg] = useState(12); const [share, setShare] = useState(90); const [tw, setTw] = useState(40); const [on, setOn] = useState<string>();
  const r = skinLoss(kg, share / 100, tw); const cups = r.ml / 100; const pts = [3, 5, 8, 10, 15, 20, 30, 40, 50, 60, 70].map((k): [number, number] => [k, skinLoss(k, share / 100, tw).kcalKg]); const top = Math.max(20, Math.ceil(Math.max(...pts.map((p) => p[1])) / 20) * 20);
  return (
    <Frame id="barrier-loss" title="A leaking barrier: water and calories" sub="Every mL that evaporates takes heat with it. The smaller the child, the larger the bill per kg." src={['gn-icheat', 'gn-ich2']}>
      <Presets on={on} onPick={(v, l) => { setKg(v[0]); setShare(v[1]); setTw(v[2]); setOn(l); }} items={[{ l: 'Healthy skin, 12 kg', v: [12, 0, 40] }, { l: 'Toddler, lamellar', v: [12, 95, 40] }, { l: 'Infant, 5 kg, Netherton', v: [5, 100, 60] }, { l: 'Teen, 50 kg', v: [50, 90, 40] }]} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Weight" value={kg} min={2} max={70} unit=" kg" onChange={(v) => { setKg(v); setOn(undefined); }} />
          <Slider label="Skin involved" value={share} min={0} max={100} step={5} unit="%" onChange={(v) => { setShare(v); setOn(undefined); }} />
          <Slider label="Water loss of that skin" value={tw} min={10} max={100} unit=" mL/m²/h" onChange={(v) => { setTw(v); setOn(undefined); }} hint={`measured mean ${TEWL_ICH} (SD 20.6) in 10 children; healthy skin up to ${TEWL_TOP}`} />
          <div className="grid grid-cols-2 gap-2"><Stat label="Water through the skin" value={`${Math.round(r.ml)} mL/day`} tone={BLUE} /><Stat label="More than healthy skin" value={`+${Math.round(r.extra)} mL`} /><Stat label="Heat lost with it" value={`${Math.round(r.kcal)} kcal/day`} tone={RED} /><Stat label="Per kg" value={`${Math.round(r.kcalKg)} kcal/kg`} tone={RED} /></div>
          <p className="text-xs text-muted-foreground">Surface = (4 x {kg} + 7) / ({kg} + 90) = {r.bsa.toFixed(2)} m². Water = surface x 24 h x loss. Heat = water x {KCAL_PER_ML} kcal/mL.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 340 92" className="h-auto w-full" role="img" aria-label={`${Math.round(cups * 10) / 10} cups of 100 mL evaporate in a day`}><title>{`${Math.round(cups * 10) / 10} cups of 100 mL evaporate in a day`}</title>{Array.from({ length: 24 }, (_, i) => { const x = 6 + (i % 12) * 28, y = 6 + Math.floor(i / 12) * 42; const f = clamp(cups - i, 0, 1); return <g key={i} opacity={i < Math.ceil(Math.max(cups, 1)) ? 1 : 0.18}><path d={`M${x},${y} h22 l-3,30 h-16Z`} fill="none" stroke="currentColor" /><path d={`M${x + 3 * (1 - f)},${y + 30 * (1 - f)} h${22 - 6 * (1 - f)} L${x + 19},${y + 30} h-16Z`} fill={BLUE} opacity={f > 0 ? 0.75 : 0} /></g>; })}</svg>
          <p className="text-xs text-muted-foreground">One cup is 100 mL{cups > 24 ? '; more than 24 cups are not drawn' : ''}.</p>
          <Plot h={200} x={[0, 70]} y={[0, top]} xTicks={[0, 10, 20, 30, 50, 70]} yTicks={[0, top / 2, top]} xLabel="Weight, kg" yLabel="kcal/kg per day" title="Heat lost per kg by weight">{(sx, sy) => <g><path d={pathOf(pts, sx, sy)} fill="none" stroke={RED} strokeWidth={2.4} /><circle cx={sx(clamp(kg, 0, 70))} cy={sy(clamp(r.kcalKg, 0, top))} r={5} fill={RED} stroke="#fff" /></g>}</Plot>
          <Verdict tone={r.kcalKg > 20 ? 'stop' : r.kcalKg > 10 ? 'warn' : 'ok'} title={r.kcalKg > 20 ? 'A large hidden need' : r.kcalKg > 10 ? 'Worth counting' : 'Close to healthy skin'}>{r.kcalKg > 10 ? `Add about ${Math.round(r.extra * KCAL_PER_ML)} kcal and ${Math.round(r.extra)} mL a day to the usual plan and follow the growth chart. The study measured 21 (SD 9.8) kcal/kg per day.` : 'No extra calories for the skin.'}</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. skin-to-syndrome ───────────── */
const PB = { x: 6, y: 6, w: 108, h: 68 };
const dots = (n: number, seed: number, r0: number, r1: number, l: Omit<Lesion, 'x' | 'y' | 'r'>, gap = 2, box = PB): Lesion[] => scatter(n, seed, box, r0, r1, gap).map((p) => ({ ...l, x: p.x, y: p.y, r: p.r, seed: p.seed }));
/** Along a gentle S-shaped line of Blaschko. */
const along = (n: number, x: number, y: number, len: number, amp: number, l: Omit<Lesion, 'x' | 'y'>, seed = 1): Lesion[] => { const R = rng(seed); return Array.from({ length: n }, (_, i) => { const u = n > 1 ? i / (n - 1) : 0; return { ...l, x: x + u * len, y: y + Math.sin(u * 5.2 + seed) * amp + (R() - 0.5) * 4, r: l.r * (0.75 + R() * 0.5), seed: seed * 31 + i }; }); };
function SignArt({ id }: { id: SignId }) {
  const T = useTone(); const t = TONES[T]; const dark = T > 3; const pk = dark ? 'brown' as const : 'red' as const;
  const P = (title: string, lesions: Lesion[], kids?: ReactNode, site?: 'palm' | 'mucosa') => <SkinPatch title={title} lesions={lesions} w={120} h={80} site={site}>{kids}</SkinPatch>;
  const hair = (n: number, col: string, w = 1) => <g stroke={col} strokeWidth={w} fill="none">{Array.from({ length: n }, (_, i) => <path key={i} d={`M${6 + (i * 108) / n},0 q4,16 ${i % 2 ? 3 : -3},${26 + (i % 4) * 4}`} />)}</g>;
  switch (id) {
    case 'pits': return P('Palm with small pits', [], <g>{scatter(17, 6, PB, 1.4, 2.2, 6).map((p) => <g key={p.seed}><circle cx={p.x} cy={p.y} r={p.r} fill={mix(t.base, '#7a2020', 0.7)} /><path d={`M${p.x - p.r},${p.y + p.r * 0.6} a${p.r},${p.r} 0 0 0 ${p.r * 2},0`} stroke="#fff" strokeOpacity={0.6} strokeWidth={0.6} fill="none" /></g>)}</g>, 'palm');
    case 'bcc': return P('Several pearly nodules', [{ k: 'pearly', x: 30, y: 28, r: 11, seed: 2 }, { k: 'pearly', x: 74, y: 50, r: 14, seed: 5 }, { k: 'pearly', x: 98, y: 20, r: 8, seed: 8 }, { k: 'pearly', x: 34, y: 62, r: 7, seed: 11 }]);
    case 'tricho': return P('Rough skin-colored papules', dots(26, 9, 2.6, 4.4, { k: 'papule', hue: 'skin', irr: 0.35, scale: 'fine' }, 1));
    case 'lips': return P('Brown macules on and beside the lips', [], <g><path d="M8,40 Q34,14 60,26 Q86,14 112,40 Q60,72 8,40Z" fill={mix('#c9696b', t.base, dark ? 0.5 : 0.2)} stroke={t.line} strokeWidth={0.6} /><path d="M8,40 Q60,46 112,40" stroke="#5a1f22" fill="none" />{[[26, 34], [40, 26], [52, 34], [66, 30], [80, 35], [94, 34], [38, 47], [58, 53], [76, 49], [20, 22], [100, 58], [64, 66]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={2.4} ry={1.7} fill={lesionColor(T, 'black', 0.72)} />)}</g>);
    case 'fibrofoll': return P('White dome papules', dots(20, 14, 2.6, 4, { k: 'closed' }, 3));
    case 'leio': return P('Grouped firm papules', dots(17, 21, 3.4, 6, { k: 'nodule', hue: pk, s: 0.6 }, 1, { x: 26, y: 12, w: 68, h: 56 }));
    case 'sebac': return P('Yellow lobed papule', [{ k: 'nodule', x: 60, y: 40, r: 17, hue: 'yellow', s: 0.75, irr: 0.45, seed: 3 }]);
    case 'cysts': return P('Several cysts with a dark opening', [[30, 26, 13], [82, 32, 16], [46, 62, 10]].map(([x, y, r]): Lesion => ({ k: 'nodule', x, y, r, hue: 'skin', seed: x })), <g>{[[30, 26], [82, 32], [46, 62]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={1.5} fill="#1c1310" />)}</g>);
    case 'blueNevi': return P('Lentigines and a blue nevus', [...dots(24, 33, 1.5, 3, { k: 'macule', hue: 'brown', s: 0.9 }, 2), { k: 'papule', x: 72, y: 44, r: 7, hue: 'blue', s: 0.95, seed: 4 }]);
    case 'freckleSun': return P('Dense freckles of many sizes with pale gaps', [...dots(80, 17, 1, 3.6, { k: 'macule', hue: 'brown', s: 0.85, irr: 0.4 }, 0.4), ...dots(9, 44, 2.4, 3.6, { k: 'macule', hue: 'pale', s: 0.8 }, 6)]);
    case 'triad': return P('Net-like brown pigment and a ridged nail', [], <g>{Array.from({ length: 40 }, (_, i) => { const x = (i % 8) * 10 + (Math.floor(i / 8) % 2) * 5, y = Math.floor(i / 8) * 17 + 6; return <ellipse key={i} cx={x} cy={y} rx={5} ry={7} fill="none" stroke={lesionColor(T, 'brown', 0.85)} strokeWidth={2} />; })}<rect x={84} y={12} width={30} height={56} rx={12} fill={mix(t.base, '#ffe3da', 0.5)} stroke={t.line} /><path d="M89,26 l22,-3 M90,62 V22 M96,64 V18 M103,64 V19 M109,60 V24" stroke={t.line} strokeWidth={1.3} /></g>);
    case 'papYellow': return P('Yellow papules in cobbles', dots(44, 26, 2.8, 4.2, { k: 'papule', hue: 'yellow', s: 0.62, irr: 0.2 }, 0.2));
    case 'scars': return P('Wide thin scars with fine wrinkles', [{ k: 'atrophy', x: 42, y: 28, r: 12, aspect: 2.4, irr: 0.4, seed: 2 }, { k: 'atrophy', x: 80, y: 60, r: 10, aspect: 2.2, irr: 0.4, seed: 7 }]);
    case 'jelly': return P('Skin hanging in folds', [], <g fill="none">{[14, 32, 50, 68].map((y) => <g key={y}><path d={`M0,${y} Q30,${y + 16} 60,${y + 4} T120,${y + 2}`} stroke={t.line} strokeWidth={3} opacity={0.65} /><path d={`M0,${y - 4} Q30,${y + 11} 60,${y - 1} T120,${y - 3}`} stroke="#fff" strokeWidth={2} opacity={0.28} /></g>)}</g>);
    case 'lineBlister': return P('Blisters in wavy lines', [...along(13, 8, 24, 104, 8, { k: 'vesicle', r: 3.4, flare: 0.8 }, 2), ...along(13, 8, 56, 104, 8, { k: 'vesicle', r: 3.4, flare: 0.8 }, 4)]);
    case 'hairWhite': return P('White forelock over a white patch', [{ k: 'macule', x: 60, y: 40, r: 19, hue: 'white', s: 0.9, irr: 0.35, aspect: 1.2, seed: 6 }], <g>{hair(38, '#1d1310')}<g stroke="#f7f1e6" strokeWidth={1.5} fill="none">{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${46 + i * 3.4},0 q4,18 -1,${34 + (i % 3) * 4}`} />)}</g></g>);
    case 'conical': return P('Peg-shaped teeth, wide gaps', [], <g><rect width={120} height={34} fill="#d98585" />{[18, 52, 86].map((x) => <path key={x} d={`M${x},28 q8,-8 16,0 l-6,30 q-2,4 -4,0Z`} fill="#fbf6e6" stroke="#b9ad90" />)}</g>, 'mucosa');
    case 'purpuraEczema': return P('Eczema with petechiae', [{ k: 'plaque', x: 50, y: 40, r: 26, hue: pk, s: 0.45, soft: true, irr: 0.4, aspect: 1.4, scale: 'fine', seed: 3 }, ...dots(24, 52, 1, 1.9, { k: 'purpura' }, 2)]);
    case 'boils': return P('Boils with yellow points', [{ k: 'nodule', x: 34, y: 30, r: 13, hue: 'red', s: 0.7, seed: 2, flare: 0.3 }, { k: 'pustule', x: 34, y: 28, r: 4 }, { k: 'nodule', x: 84, y: 50, r: 15, hue: 'red', s: 0.7, seed: 6, flare: 0.3 }, { k: 'pustule', x: 84, y: 48, r: 4.4 }]);
    case 'laxSkin': return P('Thin skin with visible veins and a bruise', [{ k: 'purpura', x: 88, y: 56, r: 12, hue: 'violet', s: 0.5, irr: 0.5, seed: 3 }], <path d="M0,20 Q30,30 46,22 T96,18 T120,24 M46,22 Q52,46 34,62 T30,80 M74,20 Q80,40 64,54" fill="none" stroke={lesionColor(T, 'blue', 0.8)} strokeWidth={2} opacity={0.7} />);
  }
}
function SkinToSyndrome() {
  const [pick, setPick] = useState<SignId[]>(['pits']); const m = matchSyndromes(pick); const [open, setOpen] = useState('gorlin'); const cur = m.find((x) => x.s.id === open) ?? m[0];
  const tap = (id: SignId) => { const n = pick.includes(id) ? pick.filter((x) => x !== id) : [...pick, id].slice(-4); setPick(n); const q = matchSyndromes(n.includes(id) ? [id] : n)[0]; if (q) setOpen(q.s.id); };
  return (
    <Frame id="skin-to-syndrome" title="From a skin sign to a syndrome" sub="Tap what the patient has. Get the gene, the danger inside, and who must be screened when." src={['gn-tumor', 'gn-gorlin', 'gn-pten', 'gn-xp', 'gn-dkc', 'gn-pxe', 'gn-eds17']}>
      <ToneBar className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-4">
          {SIGNS.map((s) => (
            <button key={s.id} type="button" aria-pressed={pick.includes(s.id)} onClick={() => tap(s.id)} title={s.where} className={cn('rounded-xl border p-1.5 text-left transition hover:border-primary', pick.includes(s.id) && 'border-primary bg-primary/10 ring-1 ring-primary')}>
              <SignArt id={s.id} /><span className="mt-1 block text-xs font-medium leading-tight">{s.name}</span>
            </button>
          ))}
        </div>
        <div className="min-w-0 space-y-3" aria-live="polite">
          {m.length === 0 && <p className="rounded-xl bg-muted/50 p-3 text-sm text-muted-foreground">Pick a sign on the board.</p>}
          {m.length > 1 && <div className="flex flex-wrap gap-1.5">{m.map((x) => <button key={x.s.id} type="button" onClick={() => setOpen(x.s.id)} aria-pressed={cur?.s.id === x.s.id} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', cur?.s.id === x.s.id && 'border-primary bg-primary/10')}>{x.s.name}</button>)}</div>}
          {cur && (
            <div className="fade-in space-y-2 rounded-xl border p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2"><h4 className="text-base font-semibold">{cur.s.name}</h4><Cite ids={[cur.s.src]} /></div>
              <p className="text-sm"><b>{cur.s.gene}</b> <span className="text-muted-foreground">{cur.s.inherit}</span></p>
              <p className="text-sm text-muted-foreground">Sign: {cur.s.signs.map((q) => SIGNS.find((x) => x.id === q)).map((q) => `${q?.name} (${q?.where})`).join('; ')}.</p>
              <Verdict tone="stop" title="Danger inside">{cur.s.risk}</Verdict><Verdict tone="info" title="Do">{cur.s.plan}</Verdict><p className="text-sm"><b>Remember:</b> {cur.s.pearl}</p>
            </div>
          )}
          {pick.length > 0 && <Button variant="outline" onClick={() => setPick([])}><RotateCcw className="h-4 w-4" /> Clear board</Button>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 11. ip-stages ───────────── */
const IP_AX: [number, number][] = [[0, 0], [25, 4], [40, 12], [55, 24], [75, 144], [100, 360]];
const IP_PRE = [{ l: '5 days', v: 0 }, { l: '3 months', v: 19 }, { l: '18 months', v: 47 }, { l: 'Teen, 15', v: 78 }, { l: 'Mother, 30', v: 100 }];
const ageWord = (m: number) => (m < 1 ? 'newborn' : m < 24 ? `${m} month${m === 1 ? '' : 's'}` : `${Math.round(m / 12)} years`);
function IpStages() {
  const T = useTone(); const [p, setP] = useState(0); const [on, setOn] = useState<string | undefined>('5 days'); const m = Math.round(interp(IP_AX, p)); const st = ipStages(m); const now = st.map((v, i) => ({ v, i })).filter((x) => x.v > 0.12);
  const rows: [number, number, number][] = [[14, 30, 1], [10, 74, 3], [18, 118, 5], [12, 160, 7]]; const L: Lesion[] = [];
  rows.forEach(([x, y, s]) => {
    if (st[3] > 0.05) L.push(...along(26, x, y, 212, 14, { k: 'macule', r: 6.5, hue: 'pale', s: 0.75 * st[3], soft: true }, s));
    if (st[2] > 0.05) L.push(...along(34, x, y, 212, 14, { k: 'macule', r: 5.5, hue: T > 3 ? 'black' : 'gray', s: 0.75 * st[2], irr: 0.6 }, s), ...along(20, x + 6, y + 9, 200, 14, { k: 'macule', r: 3.4, hue: 'brown', s: 0.8 * st[2], irr: 0.6 }, s));
    if (st[1] > 0.05) L.push(...along(Math.round(20 * st[1]) + 2, x, y, 212, 14, { k: 'papule', r: 4.6, hue: 'brown', s: 0.5, irr: 0.6, scale: 'keratotic' }, s));
    if (st[0] > 0.05) L.push(...along(Math.round(15 * st[0]) + 2, x, y, 212, 14, { k: 'vesicle', r: 4.2, flare: 0.9 }, s));
  });
  const N = [{ n: 'Stage 1: blisters', t: 'Clear or yellow vesicles on a pink to violet base, in rows and whorls. Blood eosinophils are high. Within weeks 6 to 8; new crops with fever up to about 18 months.' }, { n: 'Stage 2: warts', t: 'Hard, warty ridges in the same lines, mostly on the limbs, for months.' }, { n: 'Stage 3: pigment', t: 'Slate to brown splashes and swirls on trunk and folds, often where no blister ever was. Fades in the teens.' }, { n: 'Stage 4: pale streaks', t: 'Thin, hairless, pale streaks on the calves. Look here in the mother: slanting light helps.' }];
  const checks = [{ w: ipEye(m), y: 'New vessels at the edge of the retina can detach it. After 6 years this almost never happens for the first time.' }, ...(m < 24 ? [{ w: 'Brain: ask about spasms and jerks; MRI if there are any, or if the retina is abnormal', y: 'About 30% have a brain problem. Seizures often start in the first weeks.' }] : [{ w: 'Development and school', y: 'Most learn normally if the first year passed without seizures.' }]), { w: m < 6 ? 'Dentist by 6 months' : 'Dentist', y: 'Missing and cone-shaped teeth are the most common lasting sign.' }, ...(m >= 144 ? [{ w: 'Genetic counseling before pregnancy', y: 'Of live births: a third affected girls, a third unaffected girls, a third unaffected boys.' }] : [])];
  return (
    <Frame id="ip-stages" title="Incontinentia pigmenti: four stages on one limb" sub="Move the age. The lines of Blaschko stay; what grows on them changes." src={['gn-ip']}>
      <Presets items={IP_PRE} on={on} onPick={(v, l) => { setP(v); setOn(l); }} />
      <Slider label={`Age: ${ageWord(m)}`} value={p} min={0} max={100} onChange={(v) => { setP(v); setOn(undefined); }} hint="The scale is stretched for the first two years; the number is the slider position." />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <SkinPatch title={`Limb at ${ageWord(m)}: ${now.map((x) => N[x.i].n).join(' and ') || 'nearly clear'}`} lesions={L} w={240} h={190} />
          <ToneBar />
          <svg viewBox="0 0 340 82" className="h-auto w-full" role="img" aria-label={`How strongly each stage shows at ${ageWord(m)}`}><title>{`How strongly each stage shows at ${ageWord(m)}`}</title>{N.map((q, i) => { const xs = Array.from({ length: 51 }, (_, k) => k * 2); return <g key={q.n}><text x={0} y={15 + i * 18} fontSize={9} fill="currentColor">{['1 blisters', '2 warts', '3 pigment', '4 pale'][i]}</text><path d={`M60,${18 + i * 18} ${xs.map((x) => `L${60 + x * 2.75},${(18 + i * 18 - 14 * ipStages(interp(IP_AX, x))[i]).toFixed(1)}`).join(' ')} L335,${18 + i * 18}Z`} fill={[RED, AMBER, VIOLET, BLUE][i]} opacity={0.7} /></g>; })}<line x1={60 + p * 2.75} x2={60 + p * 2.75} y1={2} y2={76} stroke="currentColor" strokeWidth={1.4} /></svg>
        </div>
        <div className="min-w-0 space-y-3">
          {now.length === 0 && <Verdict tone="info" title="Skin nearly clear">Look for pale streaks on the calves, missing teeth and thin patches of hair.</Verdict>}
          {now.map((x) => <Verdict key={x.i} tone={x.i === 0 ? 'stop' : 'info'} title={N[x.i].n}>{N[x.i].t}</Verdict>)}
          {m < 3 && <Verdict tone="warn" title="Blisters in a newborn: rule out herpes first">Swab and treat for herpes until it is excluded. Both diseases can bring seizures.</Verdict>}
          <ul className="space-y-1.5 text-sm">{checks.map((x) => <li key={x.w} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /><span><b>{x.w}.</b> <span className="text-muted-foreground">{x.y}</span></span></li>)}</ul>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 12. inherit-lab ───────────── */
interface Pair { l: string; m: string; f: string; note: string; low?: boolean }
const PAT: Record<Pattern, { l: string; ex: string; pairs: Pair[] }> = {
  ad: { l: 'Dominant', ex: 'NF1, tuberous sclerosis, Darier, dominant dystrophic EB, Gorlin, KRT5 and KRT14 simplex', pairs: [{ l: 'One parent affected', m: 'Aa', f: 'AA', note: 'How bad it will be cannot be read from the parent: NF1 and TSC differ widely inside one family.' }, { l: 'Both parents affected', m: 'Aa', f: 'Aa', note: 'A child with two changed copies is usually far more severe.' }, { l: 'Neither parent: new variant', m: 'AA', f: 'AA', note: 'The grid says 0, but one parent may carry it in some eggs or sperm. For tuberous sclerosis the brother or sister risk is quoted as 1 to 2%.', low: true }] },
  ar: { l: 'Recessive', ex: 'Recessive dystrophic EB, junctional EB, Netherton, lamellar and harlequin ichthyosis, xeroderma pigmentosum, albinism', pairs: [{ l: 'Two healthy carriers', m: 'Aa', f: 'Aa', note: 'A healthy brother or sister is a carrier in 2 of 3. Offer testing before or early in the next pregnancy.' }, { l: 'Affected and not a carrier', m: 'aa', f: 'AA', note: 'All children carry it, none is affected.' }, { l: 'Affected and a carrier', m: 'aa', f: 'Aa', note: 'Looks dominant, common where cousins marry.' }] },
  xlr: { l: 'X-linked recessive', ex: 'X-linked ichthyosis, X-linked ectodermal dysplasia, Wiskott-Aldrich syndrome', pairs: [{ l: 'Carrier mother', m: 'Xx', f: 'XY', note: 'Half of the sons are affected, half of the daughters carry it. Carriers can show patches: missing teeth or areas without sweat in ectodermal dysplasia.' }, { l: 'Affected father', m: 'XX', f: 'xY', note: 'All daughters carry it. No son gets it: he has his father\'s Y.' }] },
  xld: { l: 'X-linked, lost in boys', ex: 'Incontinentia pigmenti', pairs: [{ l: 'Affected mother', m: 'Xx', f: 'XY', note: 'Boys with the change are usually miscarried. A boy who is born with it has an extra X or is a mosaic.' }, { l: 'Neither parent: new variant', m: 'XX', f: 'XY', note: 'About 65% of girls with incontinentia pigmenti are the first in the family. Check the mother\'s calves, teeth and gene before you say so.', low: true }] },
};
const KID = { affected: { c: RED, w: 'affected' }, carrier: { c: AMBER, w: 'carrier' }, clear: { c: 'hsl(210 20% 70%)', w: 'clear' }, lost: { c: '#333', w: 'miscarried' } };
function KidMark({ k, x, y, r = 9 }: { k: Child; x: number; y: number; r?: number }) {
  const K = KID[k.state]; const stroke = 'currentColor'; const half = k.state === 'carrier';
  const shape = k.sex === 'boy' ? <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill={half ? 'hsl(var(--card))' : K.c} stroke={stroke} /> : k.sex === 'girl' ? <circle cx={x} cy={y} r={r} fill={half ? 'hsl(var(--card))' : K.c} stroke={stroke} /> : <path d={`M${x},${y - r * 1.15} L${x + r * 1.15},${y} L${x},${y + r * 1.15} L${x - r * 1.15},${y}Z`} fill={half ? 'hsl(var(--card))' : K.c} stroke={stroke} />;
  return <g>{shape}{half && <circle cx={x} cy={y} r={r * 0.36} fill={K.c} />}{k.state === 'lost' && <path d={`M${x - r * 1.3},${y + r * 1.3} L${x + r * 1.3},${y - r * 1.3}`} stroke={stroke} strokeWidth={1.6} />}</g>;
}
function InheritLab() {
  const [p, setP] = useState<Pattern>('ar'); const [i, setI] = useState(0); const [seed, setSeed] = useState(3); const P = PAT[p]; const q = P.pairs[Math.min(i, P.pairs.length - 1)]; const kids = punnett(p, q.m, q.f); const share = affectedShare(kids);
  const R = rng(seed * 97 + p.length + i); const sim = Array.from({ length: 24 }, () => kids[Math.min(3, Math.floor(R() * 4))]); const live = sim.filter((k) => k.state !== 'lost'); const hitN = live.filter((k) => k.state === 'affected').length; const pc = (v: number) => `${Math.round(v * 100)}%`;
  const boys = kids.filter((k) => k.sex === 'boy' && k.state !== 'lost'), girls = kids.filter((k) => k.sex === 'girl');
  return (
    <Frame id="inherit-lab" title="What is the risk for the next child?" sub="Pick the pattern and the parents. Then draw families: chance has no memory." src={['gn-ip', 'gn-tscgr', 'gn-nfgr', 'gn-xlhed', 'gn-mosrev']}>
      <Segmented value={p} onChange={(x) => { setP(x); setI(0); }} options={(Object.keys(PAT) as Pattern[]).map((x) => ({ v: x, l: PAT[x].l }))} label="Pattern" />
      <p className="mt-2 text-sm text-muted-foreground">Examples: {P.ex}.</p>
      <div className="mt-2 flex flex-wrap gap-1.5">{P.pairs.map((x, k) => <button key={x.l} type="button" aria-pressed={q === x} onClick={() => setI(k)} className={cn('rounded-full border px-3 py-1 text-sm font-medium', q === x && 'border-primary bg-primary/10')}>{x.l}</button>)}</div>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 300 200" className="mx-auto h-auto w-full max-w-[380px]" role="img" aria-label={`Four equal chances: ${kids.map((k) => `${k.geno} ${KID[k.state].w}`).join(', ')}`}>
            <title>{`Four equal chances: ${kids.map((k) => `${k.geno} ${KID[k.state].w}`).join(', ')}`}</title>
            <text x={175} y={13} textAnchor="middle" fontSize={11} fill="currentColor">father gives</text><text x={14} y={118} textAnchor="middle" fontSize={11} fill="currentColor" transform="rotate(-90 14 118)">mother gives</text>
            {q.f.split('').map((c, k) => <text key={k} x={118 + k * 115} y={32} textAnchor="middle" fontSize={16} fontWeight={700} fill={c === 'a' || c === 'x' ? RED : 'currentColor'}>{c}</text>)}
            {q.m.split('').map((c, k) => <text key={k} x={42} y={82 + k * 78} textAnchor="middle" fontSize={16} fontWeight={700} fill={c === 'a' || c === 'x' ? RED : 'currentColor'}>{c}</text>)}
            {kids.map((k, n) => { const x = 60 + (n % 2) * 115, y = 40 + Math.floor(n / 2) * 78; return <g key={n}><rect x={x} y={y} width={112} height={74} rx={8} fill={KID[k.state].c} opacity={0.14} stroke="currentColor" strokeOpacity={0.3} /><KidMark k={k} x={x + 26} y={y + 37} r={12} /><text x={x + 46} y={y + 34} fontSize={13} fontWeight={700} fill="currentColor">{k.geno}</text><text x={x + 46} y={y + 49} fontSize={10} fill="currentColor">{KID[k.state].w}</text></g>; })}
          </svg>
          <p className="text-center text-xs text-muted-foreground">Circle: girl. Square: boy. Diamond: either. A dot inside: healthy carrier. A slash: miscarried.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-3 gap-2"><Stat label="Each live birth" value={q.low ? 'low, not 0' : pc(share)} tone={share > 0 || q.low ? RED : GREEN} />{(p === 'xlr' || p === 'xld') && !q.low && <><Stat label="Of boys" value={pc(affectedShare(boys))} /><Stat label="Of girls" value={pc(affectedShare(girls))} /></>}</div>
          <Verdict tone={q.low ? 'warn' : 'info'} title={q.low ? 'Say "low", never "none"' : share === 0 ? 'No affected child expected' : `About ${share < 0.3 ? '1 in 4' : share < 0.4 ? '1 in 3' : share < 0.55 ? '1 in 2' : share < 0.8 ? '3 in 4' : 'every child'}, every time`}>{q.note}</Verdict>
          <svg viewBox="0 0 330 92" className="h-auto w-full" role="img" aria-label={`24 pregnancies drawn at random: ${hitN} affected of ${live.length} live births`}><title>{`24 pregnancies drawn at random: ${hitN} affected of ${live.length} live births`}</title>{sim.map((k, n) => <KidMark key={n} k={k} x={16 + (n % 12) * 27} y={24 + Math.floor(n / 12) * 42} r={8} />)}</svg>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{hitN} of {live.length} live births affected ({pc(live.length ? hitN / live.length : 0)})</span><Button variant="outline" onClick={() => setSeed(seed + 1)}>Draw 24 more</Button></div>
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_GN: Record<string, () => ReactElement> = {
  'nf1-timeline': () => <Nf1Timeline />,
  'tsc-criteria': () => <TscCriteria />,
  'mosaic-lines': () => <MosaicLines />,
  'eb-level': () => <EbLevel />,
  'eb-first-hours': () => <EbFirstHours />,
  'eb-therapies': () => <EbTherapies />,
  'scale-reader': () => <ScaleReader />,
  'collodion-care': () => <CollodionCare />,
  'barrier-loss': () => <BarrierLoss />,
  'skin-to-syndrome': () => <SkinToSyndrome />,
  'ip-stages': () => <IpStages />,
  'inherit-lab': () => <InheritLab />,
};
