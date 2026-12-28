/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { ArrowRight, Eye, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Cite } from '@/components/ui/Cite';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { SkinSection } from '@/components/skin/Section';
import { REGION_NAME } from '@/lib/body';
import { TONES, clampTone, lesionColor, mix, rng, scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  A6, CLUES, CLUE_TEXT, DAY0, DAY1, DX, EXANTHEMS, FINDINGS, HFM_MARKS, VES, aspirinLow, aspirinModerate, clamp, coronaryBand, exanthem, hfmPhase, infliximabMg, isContagious, ivigGrams, kdCall, marksOn,
  measlesAlarm, measlesPep, prednisoloneMg, rankDx, rashSummary, readRash, tempOn, varicellaExposed, varicellaSick, vesCard, vesSpots, vitaminA,
  type Clue, type DxId, type ExId, type Exanthem, type HfmPhase, type KdLab, type KdSign, type VesId, type VzRisk, type VzWho,
} from '@/lib/clinical/xn';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 45%)';
const BLUE = 'hsl(212 75% 50%)';
const VIOLET = 'hsl(275 55% 52%)';

function Pills<T extends string>({ label, items, value, onPick }: { label?: string; items: { v: T; l: string }[]; value: T | T[] | null; onPick: (v: T) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs" role="group" aria-label={label}>
      {label && <span className="mr-1 text-muted-foreground">{label}</span>}
      {items.map((p) => { const on = Array.isArray(value) ? value.includes(p.v) : value === p.v; return <button key={p.v} type="button" aria-pressed={on} onClick={() => onPick(p.v)} className={cn('rounded-full border px-2.5 py-1 text-left font-medium transition hover:border-primary hover:bg-primary/5', on && 'border-primary bg-primary/15')}>{p.l}</button>; })}
    </div>
  );
}
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
const Row = ({ k, children }: { k: string; children: ReactNode }) => <p className="text-sm"><span className="font-semibold">{k}: </span>{children}</p>;
const useTone = () => clampTone(useProgress((s) => s.tone));

/* ───────────── 1. exanthem-clock ───────────── */
const BOX = { x: 4, y: 4, w: 232, h: 118 };
const spots = (n: number, seed: number, r0: number, r1: number, l: Omit<Lesion, 'x' | 'y' | 'r'>, gap = 1, box = BOX): Lesion[] => scatter(Math.max(0, Math.round(n)), seed, box, r0, r1, gap).map((p) => ({ ...l, x: p.x, y: p.y, r: p.r, seed: p.seed }));
const lace = (s: number): Lesion[] => Array.from({ length: 5 }, (_, row) => Array.from({ length: 8 }, (_, c): Lesion => ({ k: 'ring', x: 4 + c * 35 + (row % 2) * 17, y: 2 + row * 31, r: 20, irr: 0.5, seed: row * 13 + c * 7 + 2, hue: 'red', s }))).flat();
/** One area of skin on this day. v is 0 to 1; the width in mm is given so that the ruler is true. */
function closeUp(id: ExId, v: number, day: number): { l: Lesion[]; mm: number; site?: 'palm' } {
  const s = 0.3 + 0.4 * v; const late = day > 4;
  switch (id) {
    case 'measles': return { mm: 120, l: [...(day > 1.5 ? [{ k: 'macule', x: 110, y: 60, r: 62, hue: late ? 'brown' : 'red', s: 0.35 * v, soft: true, irr: 0.6, seed: 4, aspect: 1.5 } as Lesion] : []), ...spots(20 + 60 * v, 21, 4, 8, { k: 'macule', hue: late ? 'brown' : 'red', s: s + 0.08, irr: 0.4 }, -1.5), ...(late ? [] : spots(24 * v, 77, 2.6, 4.4, { k: 'papule', hue: 'red', s: s + 0.1, irr: 0.2 }, 4))] };
    case 'rubella': return { mm: 120, l: spots(62 * v, 33, 2, 3.6, { k: 'macule', hue: 'red', s: s - 0.12, irr: 0.15 }, 4) };
    case 'scarlet': return { mm: 60, l: [{ k: 'macule', x: 120, y: 64, r: 78, hue: 'red', s: 0.5 * v, soft: true, irr: 0.2, seed: 5, aspect: 1.6 }, ...spots(170 * Math.min(1, v + 0.2), 41, 1.7, 2.6, { k: 'papule', hue: 'red', s: s + 0.05, irr: 0.1, ...(day > 6 ? { scale: 'fine' as const } : {}) }, 1.6), ...spots(70 * v, 57, 1.6, 2.8, { k: 'purpura', hue: 'violet', s: 0.85, irr: 0.2 }, 0.4, { x: 10, y: 92, w: 220, h: 9 })] };
    case 'roseola': return { mm: 120, l: spots(30 * v, 52, 3.4, 5.4, { k: 'macule', hue: 'red', s: s - 0.1, irr: 0.18 }, 6).flatMap((p): Lesion[] => [{ ...p, hue: 'pale', r: p.r * 1.5, s: 0.45, soft: true }, p]) };
    case 'fifth': return day < 2 ? { mm: 120, l: [{ k: 'plaque', x: 104, y: 62, r: 56, hue: 'red', s: 0.3 + 0.35 * v, irr: 0.18, seed: 6, aspect: 1.5 }] } : { mm: 160, l: lace(0.25 + 0.4 * v) };
    case 'mono': return { mm: 120, l: [{ k: 'macule', x: 120, y: 62, r: 66, hue: 'red', s: 0.4 * v, soft: true, irr: 0.6, seed: 9, aspect: 1.6 }, ...spots(80 * v, 61, 5, 9, { k: 'macule', hue: late ? 'brown' : 'red', s: s + 0.15, irr: 0.35 }, -2), ...spots(26 * v, 17, 3, 5, { k: 'papule', hue: 'violet', s: 0.4, irr: 0.2 }, 4)] };
    case 'gianotti': return { mm: 60, l: spots(24 * v, 71, 7, 11, { k: 'papule', hue: 'red', s: s - 0.08, irr: 0.12 }, 5) };
    case 'lateral': return { mm: 80, l: [...spots(46 * v, 83, 2.6, 4.6, { k: 'papule', hue: 'red', s: s - 0.05, irr: 0.2, scale: 'fine' }, 1.5, { x: 4, y: 4, w: 118, h: 118 }), ...spots(9 * v, 29, 2.6, 4, { k: 'papule', hue: 'red', s: s - 0.1, irr: 0.2 }, 8, { x: 122, y: 14, w: 54, h: 100 })] };
    default: return { mm: 100, site: 'palm', l: [{ k: 'plaque', x: 50, y: 65, r: 98, hue: 'red', s: 0.45 * v, irr: 0.05, seed: 3, aspect: 1.05 }, ...spots(64 * v, 95, 1.4, 3, { k: 'purpura', hue: 'violet', s: 0.8, irr: 0.25 }, 3, { x: 4, y: 6, w: 134, h: 112 })] };
  }
}
function Tongue({ bare, title }: { bare: number; title: string }) {
  const dots = scatter(70, 19, { x: 62, y: 20, w: 116, h: 88 }, 1.8, 2.8, 3.4).filter((p) => ((p.x - 120) / 54) ** 2 + ((p.y - 62) / 48) ** 2 < 1);
  return (
    <SkinPatch lesions={[]} site="mucosa" w={240} h={120} title={title}>
      <path d="M60,8 C52,60 66,114 120,114 C174,114 188,60 180,8 Z" fill="#c4474e" stroke="#7d2430" strokeWidth={1.2} />
      <path d="M64,8 C58,56 72,106 120,106 C168,106 182,56 176,8 Z" fill="#f1e6c8" opacity={0.85 * (1 - bare)} />
      <path d="M120,10 V84" stroke="#7d2430" strokeWidth={1} opacity={0.5} />
      {dots.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r + bare * 0.8} fill="#a51d2b" stroke="#6e0f1c" strokeWidth={0.4} />)}
    </SkinPatch>
  );
}
function Mouth({ e, day }: { e: Exanthem; day: number }) {
  const on = e.enanthem !== 'none' && day >= e.enDays[0] && day <= e.enDays[1];
  if (e.enanthem === 'none') return <div className="flex h-full min-h-[64px] items-center rounded-xl bg-muted/60 px-3 text-sm text-muted-foreground">Mouth: {e.enText.toLowerCase()}</div>;
  if (e.enanthem === 'tongue') return on ? <Tongue bare={clamp((day - 1.5) / 2, 0, 1)} title={`Tongue on day ${day}`} /> : <SkinPatch lesions={[]} site="mucosa" w={240} h={120} title="Mouth: nothing to see on this day" />;
  const l: Lesion[] = !on ? [] : e.enanthem === 'koplik' ? [{ k: 'macule', x: 120, y: 60, r: 44, hue: 'red', s: 0.85, soft: true, irr: 0.4, seed: 3, aspect: 1.5 }, ...spots(34, 23, 1.5, 2.6, { k: 'macule', hue: 'white', s: 1, irr: 0.2 }, 4, { x: 62, y: 22, w: 118, h: 78 })]
    : e.enanthem === 'palate' ? spots(e.id === 'mono' ? 38 : 20, 47, 1.6, 2.8, { k: 'purpura', hue: 'red', s: 0.95, irr: 0.15 }, 4, { x: 66, y: 26, w: 110, h: 70 })
      : [...spots(5, 31, 5, 8, { k: 'erosion', irr: 0.3 }, 10, { x: 50, y: 20, w: 140, h: 80 }), ...spots(16, 63, 1.5, 2.4, { k: 'purpura', hue: 'violet', s: 0.8 }, 5, { x: 40, y: 14, w: 160, h: 92 })];
  return <SkinPatch lesions={l} site="mucosa" w={240} h={120} title={on ? e.enText : 'Mouth: nothing to see on this day'} />;
}
function FeverStrip({ e, day }: { e: Exanthem; day: number }) {
  const pts = Array.from({ length: (DAY1 - DAY0) * 4 + 1 }, (_, i): [number, number] => [DAY0 + i / 4, tempOn(e, DAY0 + i / 4)]);
  const last = Math.min(DAY1, Math.max(...Object.values(e.spread).map((w) => w[1])) + 1);
  return (
    <Plot h={170} x={[DAY0, DAY1]} y={[36.4, 41]} xTicks={[-10, -5, 0, 5, 10, 15, 20]} yTicks={[37, 38, 39, 40]} xLabel="days from the first spot" yLabel="°C" title={`${e.name}: fever, rash and contagious days`}>
      {(sx, sy) => (
        <g>
          {e.contagious && <><rect x={sx(e.contagious[0])} y={sy(41)} width={sx(e.contagious[1]) - sx(e.contagious[0])} height={sy(36.4) - sy(41)} fill={AMBER} opacity={0.2} /><text x={sx(e.contagious[0]) + 3} y={sy(40.75) + 3} fontSize={9} fill="currentColor">contagious</text></>}
          <rect x={sx(0)} y={sy(36.85)} width={sx(last) - sx(0)} height={8} rx={3} fill={VIOLET} opacity={0.75} /><text x={sx(last) + 3 > 320 ? sx(last) - 4 : sx(last) + 3} y={sy(36.85) + 7} fontSize={9} textAnchor={sx(last) + 3 > 320 ? 'end' : 'start'} fill={sx(last) + 3 > 320 ? '#ffffff' : 'currentColor'}>rash</text>
          <path d={pathOf(pts, sx, sy)} fill="none" stroke={RED} strokeWidth={2.2} />
          <line x1={sx(day)} x2={sx(day)} y1={sy(41)} y2={sy(36.4)} stroke="currentColor" strokeWidth={1.4} strokeDasharray="4 3" /><circle cx={sx(day)} cy={sy(clamp(tempOn(e, day), 36.4, 41))} r={4.5} fill={RED} stroke="#ffffff" strokeWidth={1.4} />
        </g>
      )}
    </Plot>
  );
}
function ExPanel({ id, day, onPick }: { id: ExId; day: number; onPick: (v: ExId) => void }) {
  const e = exanthem(id); const m = marksOn(e, day); const v = Math.max(0, ...Object.values(m)); const c = closeUp(id, v, day); const sick = isContagious(e, day);
  return (
    <section className="min-w-0 space-y-3 rounded-xl border p-3" aria-label={e.name}>
      <Pills items={EXANTHEMS.map((x) => ({ v: x.id, l: x.name }))} value={id} onPick={onPick} />
      <div><h4 className="font-semibold">{e.name}</h4><p className="text-xs text-muted-foreground">{e.cause}. Incubation: {e.incubation}.</p></div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {id === 'lateral' ? (
          <div className="relative mx-auto w-full max-w-[330px] self-start">
            <BodyMap age="child" title="Child, front and back, no rash on the other side" />
            <div className="pointer-events-none absolute inset-0" style={{ clipPath: 'inset(0 25% 0 25%)' }}><BodyMap marks={m} age="child" hue={e.hue} title={`${e.name} on day ${day}, one side only`} /></div>
          </div>
        ) : <BodyMap marks={m} age="child" hue={e.hue} title={`${e.name} on day ${day}: ${rashSummary(e, day)}`} />}
        <div className="min-w-0 space-y-2">
          <SkinPatch lesions={v > 0 ? c.l : []} site={c.site} mm={c.mm} w={240} h={126} title={v > 0 ? `${e.name}, close up on day ${day}` : 'No rash on this day'} />
          <Mouth e={e} day={day} />
        </div>
      </div>
      <FeverStrip e={e} day={day} />
      <div className="grid grid-cols-2 gap-2"><Stat label="Typical temperature" value={`${tempOn(e, day).toFixed(1)} °C`} tone={tempOn(e, day) >= 38 ? RED : GREEN} /><Stat label="Contagious today" value={e.contagious ? (sick ? 'yes' : 'no') : 'no set period'} tone={sick ? AMBER : GREEN} /></div>
      <div className="space-y-1.5" aria-live="polite">
        <Row k="Order">{e.order}</Row><Row k="On light skin">{e.light}</Row><Row k="On brown and black skin">{e.dark}</Row><Row k="Mouth">{e.enText}</Row>
        <Row k="Contagious">{e.contagiousText}. {e.isolate}</Row><Row k="Test">{e.test}</Row><Row k="Treat">{e.treat}</Row><Row k="Watch for">{e.watch}</Row>
      </div>
      <Cite ids={e.src} />
    </section>
  );
}
function ExanthemClock() {
  const [day, setDay] = useState(1); const [a, setA] = useState<ExId>('measles'); const [b, setB] = useState<ExId>('fifth'); const [two, setTwo] = useState(false); const [run, setRun] = useState(false);
  useEffect(() => {
    if (!run) return undefined;
    let id = 0; let last = 0;
    const tick = (t: number) => {
      if (last && !document.hidden) { const dt = Math.min(0.1, (t - last) / 1000); setDay((d) => (d + dt * 1.6 >= DAY1 ? DAY0 : d + dt * 1.6)); }
      last = t; id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [run]);
  const D = Number(day.toFixed(1)) + 0;
  return (
    <Frame id="exanthem-clock" title="The rash clock" sub="Pick a disease and move the day. Fever, rash, mouth and contagious days move together. Day 0 is the first spot." src={['xn-pinkmeasles', 'xn-scarlet', 'xn-roseola', 'xn-hanparvo']}>
      <div className="sticky top-0 z-10 -mx-1 mb-3 space-y-2 rounded-xl border bg-card/95 p-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setRun(!run)} aria-label={run ? 'Pause' : 'Play'}>{run ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Button>
          <div className="min-w-0 flex-1"><Slider label="Day of the rash" value={D} min={DAY0} max={DAY1} step={0.5} onChange={(d) => { setRun(false); setDay(d); }} /></div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2"><ToneBar /><div className="w-full sm:w-64"><Toggle label="Compare two side by side" on={two} onChange={setTwo} /></div></div>
      </div>
      <div className={cn('grid gap-4', two && 'lg:grid-cols-2')}><ExPanel key="a" id={a} day={D} onPick={setA} />{two && <ExPanel key="b" id={b} day={D} onPick={setB} />}</div>
      <p className="mt-2 text-xs text-muted-foreground">The curves are drawn from the published course (days, order, fever range), not from one patient.</p>
    </Frame>
  );
}

/* ───────────── 2. rash-reader ───────────── */
const READ_CASES: { l: string; who: string; v: Clue[] }[] = [
  { l: 'Girl, 14 months, clinic', who: 'Dark brown skin. Four days of cough, runny nose and red wet eyes. The skin of the face feels bumpy; the color is hard to judge.', v: ['preCCC', 'stFace', 'lkMerge', 'enWhite', 'agTod', 'vxNo'] },
  { l: 'Boy, 10 months, well again', who: 'Light brown skin. Three days at 40 °C, seizure on day 2, playing today with faint spots on the belly.', v: ['preHot', 'stTrunk', 'lkFine', 'enNone', 'agInf', 'vxNo'] },
  { l: 'Girl, 6, sore throat', who: 'Very dark skin. The belly feels like sandpaper; the folds are darker.', v: ['preSore', 'stTrunk', 'lkSand', 'enTongue', 'agSch', 'vxYes'] },
  { l: 'Boy, 13 months, day 9 after MMR', who: 'Brown skin. Low fever and a few fine spots, happy.', v: ['preNone', 'lkFine', 'enNone', 'agTod', 'vxNew'] },
  { l: 'Teen, 16, on amoxicillin', who: 'Light skin. Coated tonsils for 10 days, itchy merging rash since this morning.', v: ['preSore', 'stTrunk', 'lkMerge', 'enPalate', 'agTeen', 'vxYes', 'exDrug'] },
  { l: 'Boy, 2, fever day 6', who: 'Dark skin. Dry cracked lips and a rash worst in the groin.', v: ['preMild', 'stTrunk', 'lkMerge', 'enLips', 'agTod', 'vxYes', 'exFever5'] },
];
function RashReader() {
  const [p, setP] = useState<Clue[]>(READ_CASES[0].v); const [name, setName] = useState<string | null>(READ_CASES[0].l); const [open, setOpen] = useState(0);
  const pick = (g: (typeof CLUES)[number], v: Clue) => { setName(null); setOpen(0); setP((s) => (s.includes(v) ? s.filter((x) => x !== v) : g.one ? [...s.filter((x) => !g.opts.some((o) => o.v === x)), v] : [...s, v])); };
  const rank = readRash(p).filter((r) => r.score > 0).slice(0, 5); const top = Math.max(1, rank[0]?.score ?? 1); const cur = rank[Math.min(open, Math.max(0, rank.length - 1))]; const c = READ_CASES.find((x) => x.l === name); const close = rank.length > 1 && rank[0].score - rank[1].score <= 2;
  return (
    <Frame id="rash-reader" title="Rash reader" sub="Answer what you know. The list shows which clue speaks for and against each disease." src={['xn-pinkmeasles', 'xn-scarlet', 'xn-racgp', 'xn-atypical12']}>
      <div className="mb-3"><Pills label="Patients:" items={READ_CASES.map((x) => ({ v: x.l, l: x.l }))} value={name} onPick={(l) => { setName(l); setOpen(0); setP(READ_CASES.find((x) => x.l === l)?.v ?? []); }} /></div>
      {c && <p className="mb-3 rounded-xl bg-muted/60 p-3 text-sm">{c.who}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">{CLUES.map((g) => <div key={g.id}><div className="mb-1 text-sm font-medium">{g.q}</div><Pills items={g.opts} value={p} onPick={(v) => pick(g, v)} /></div>)}<Button variant="outline" onClick={() => { setP([]); setName(null); setOpen(0); }}><RotateCcw className="h-4 w-4" /> Clear</Button></div>
        <div className="min-w-0 space-y-3" aria-live="polite">
          {measlesAlarm(p) && <Verdict tone="stop" title="Measles until proven otherwise">Mask on, out of the waiting room, airborne room or outdoors, and phone public health before you finish the history.</Verdict>}
          {rank.length === 0 && <p className="text-sm text-muted-foreground">Pick a few clues. Order of spread and the mouth say most.</p>}
          <ol className="space-y-1.5">{rank.map((r, i) => (
            <li key={r.r.id}><button type="button" onClick={() => setOpen(i)} aria-pressed={cur === r} className={cn('w-full rounded-xl border p-2 text-left text-sm transition hover:border-primary', cur === r && 'border-primary bg-primary/5')}>
              <span className="flex justify-between"><b>{i + 1}. {r.r.name}</b><span className="tabular-nums text-muted-foreground">{r.score}</span></span><span className="mt-1 block h-1.5 rounded-full bg-muted"><span className="block h-1.5 rounded-full" style={{ width: `${(r.score / top) * 100}%`, background: i ? BLUE : GREEN }} /></span>
            </button></li>))}</ol>
          {cur && <div className="space-y-1.5 rounded-xl bg-muted/60 p-3">
            <Row k="For">{cur.pro.map((x) => CLUE_TEXT[x]).join('; ')}</Row>{cur.con.length > 0 && <Row k="Against">{cur.con.map((x) => CLUE_TEXT[x]).join('; ')}</Row>}<Row k="Test that settles it">{cur.r.test}</Row><Row k="Do">{cur.r.act}</Row><Cite ids={cur.r.src} />
          </div>}
          {close && <p className="text-sm">The first two are close: use the test, not the picture.</p>}
          <p className="text-xs text-muted-foreground">The numbers are teaching weights we set from the sources, not probabilities.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. measles-pep ───────────── */
type PAge = '3mo' | '8mo' | '2y' | '9y' | 'adult';
const PAGE: Record<PAge, { months: number; kg: number; max: number }> = { '3mo': { months: 3, kg: 6, max: 10 }, '8mo': { months: 8, kg: 8.5, max: 14 }, '2y': { months: 24, kg: 12, max: 25 }, '9y': { months: 108, kg: 28, max: 60 }, adult: { months: 360, kg: 68, max: 130 } };
function DayBar({ to, now, bands }: { to: number; now: number; bands: { a: number; b: number; l: string; c: string }[] }) {
  const x = (d: number) => 8 + (clamp(d, 0, to) / to) * 344; const H = 26 + bands.length * 24;
  return (
    <svg viewBox={`0 0 360 ${H + 16}`} className="h-auto w-full" role="img" aria-label={`Timeline over ${to} days, now day ${now}`}>
      <title>{`Windows over ${to} days after contact`}</title>
      {Array.from({ length: Math.floor(to / 7) + 1 }, (_, i) => i * 7).map((d) => <g key={d} className="text-muted-foreground"><line x1={x(d)} x2={x(d)} y1={8} y2={H} stroke="currentColor" strokeOpacity={0.2} /><text x={x(d)} y={H + 12} textAnchor={d === 0 ? 'start' : d === to ? 'end' : 'middle'} fontSize={10} fill="currentColor">{d === 0 ? 'contact' : `day ${d}`}</text></g>)}
      {bands.map((b, i) => { const w = Math.max(3, x(b.b) - x(b.a)); const wide = w > 150; return <g key={b.l}><rect x={x(b.a)} y={12 + i * 24} width={w} height={17} rx={5} fill={b.c} opacity={0.8} /><text x={wide ? x(b.a) + 6 : x(b.b) + 5} y={24.5 + i * 24} fontSize={10} fontWeight={600} fill={wide ? '#ffffff' : 'currentColor'}>{b.l}</text></g>; })}
      <line x1={x(now)} x2={x(now)} y1={4} y2={H} stroke="currentColor" strokeWidth={2} /><circle cx={x(now)} cy={6} r={4} fill="currentColor" />
    </svg>
  );
}
function MeaslesPep() {
  const [age, setAge] = useState<PAge>('8mo'); const [kg, setKg] = useState(8.5); const [hours, setHours] = useState(60); const [doses, setDoses] = useState<'0' | '1' | '2'>('0'); const [preg, setPreg] = useState(false); const [frail, setFrail] = useState(false);
  const A = PAGE[age]; const baby = A.months < 12; const adult = age === 'adult'; const d = baby ? 0 : (Number(doses) as 0 | 1 | 2);
  const o = measlesPep({ hours, months: A.months, kg, doses: d, pregnant: adult && preg, frail });
  const set = (a: PAge, h: number, n: '0' | '1' | '2', p: boolean, f: boolean) => { setAge(a); setKg(PAGE[a].kg); setHours(h); setDoses(n); setPreg(p); setFrail(f); };
  const CASES = [{ l: 'Baby brother, 3 months', f: () => set('3mo', 40, '0', false, false) }, { l: 'Clinic waiting room, 8 months', f: () => set('8mo', 60, '0', false, false) }, { l: 'Unvaccinated 9-year-old, day 4', f: () => set('9y', 96, '0', false, false) }, { l: 'Pregnant mother, no record', f: () => set('adult', 50, '0', true, false) }, { l: 'Child on chemotherapy, 2 doses', f: () => set('9y', 90, '2', false, true) }];
  const [on, setOn] = useState(CASES[1].l);
  const iu = vitaminA(A.months).toLocaleString('en-US');
  return (
    <Frame id="measles-pep" title="After measles contact: what to give, by the hour" sub="Vaccine works to 72 hours, immune globulin to 6 days." src={['xn-survmeasles', 'xn-cdcig', 'xn-cdcmeasles26']}>
      <div className="mb-3"><Pills label="Contacts:" items={CASES.map((c) => ({ v: c.l, l: c.l }))} value={on} onPick={(l) => { setOn(l); CASES.find((c) => c.l === l)?.f(); }} /></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Segmented label="Age" value={age} options={[{ v: '3mo', l: '3 mo' }, { v: '8mo', l: '8 mo' }, { v: '2y', l: '2 y' }, { v: '9y', l: '9 y' }, { v: 'adult', l: 'adult' }]} onChange={(a) => { setAge(a); setKg(PAGE[a].kg); }} />
          <Slider label="Hours since the first contact" value={hours} min={0} max={240} step={2} onChange={setHours} hint={`${(hours / 24).toFixed(1)} days`} />
          <Slider label="Weight" value={kg} min={baby ? 3 : age === '2y' ? 8 : age === '9y' ? 18 : 40} max={A.max} step={0.5} unit=" kg" onChange={setKg} />
          {baby ? <p className="text-sm text-muted-foreground">Doses before the first birthday do not count.</p> : <Segmented label="Written measles vaccine doses" value={doses} options={[{ v: '0', l: 'none' }, { v: '1', l: 'one' }, { v: '2', l: 'two' }]} onChange={setDoses} />}
          {adult && <Toggle label="Pregnant" on={preg} onChange={setPreg} />}
          <Toggle label="Severely immunocompromised" hint="chemotherapy, transplant, low CD4 count" on={frail} onChange={setFrail} />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={o.tone} title={o.title}>{o.why}</Verdict>
          <div className="space-y-1.5"><Row k="Vaccine">{o.vaccine}</Row><Row k="Immune globulin">{o.ig}</Row><Row k="Home and watch">{o.watch}</Row><Row k="Next">{o.next}</Row></div>
          <DayBar to={28} now={hours / 24} bands={[{ a: 0, b: 3, l: 'MMR window, 72 hours', c: GREEN }, { a: 0, b: 6, l: 'immune globulin window, 6 days', c: BLUE }, { a: 7, b: 21, l: 'rash can appear, day 7 to 21', c: RED }, ...(o.days ? [{ a: 0, b: o.days, l: `watch to day ${o.days}`, c: AMBER }] : [])]} />
          <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>If measles starts anyway:</b> vitamin A {iu} IU by mouth now and again tomorrow, 2 doses in all, given by a clinician. It treats; it does not prevent, and more is toxic.{adult && preg && ' Not in pregnancy: high doses harm the fetus.'}</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. vesicle-board (4 units = 1 mm) ───────────── */
function vesLesions(id: VesId, seed: number, day: number): { l: Lesion[]; site: 'skin' | 'palm' } {
  const sp = vesSpots(id, seed, day);
  if (id === 'mpox' || id === 'smallpox') return { site: 'skin', l: sp.flatMap((p): Lesion[] => (p.stage < 2 ? [{ k: 'papule', x: p.x, y: p.y, r: p.r * 0.7, seed: p.seed, hue: 'red', s: 0.7, irr: 0.06 }] : [{ k: 'nodule', x: p.x, y: p.y, r: p.r * 1.12, seed: p.seed, hue: 'red', s: 0.45, irr: 0.05 }, { k: 'pustule', x: p.x, y: p.y, r: p.r * 0.86, seed: p.seed, irr: 0.05, ...(id === 'mpox' ? { flare: 0.3 } : {}) }, ...(id === 'mpox' ? [{ k: 'crust', x: p.x, y: p.y, r: p.r * 0.26, seed: p.seed + 2, irr: 0.3 } as Lesion] : [])])) };
  if (id === 'hfmd') return { site: 'palm', l: sp.map((p): Lesion => ({ k: 'vesicle', x: p.x, y: p.y, r: p.r * 0.62, aspect: 1.9, rot: -8 + (p.seed % 16), seed: p.seed, irr: 0.08, flare: 0.45 })) };
  if (id === 'herpeticum') return { site: 'skin', l: [{ k: 'macule', x: 120, y: 66, r: 66, hue: 'red', s: 0.5, soft: true, irr: 0.4, seed: 5, aspect: 1.5 }, { k: 'lichenified', x: 112, y: 66, r: 58, seed: 8, irr: 0.4, aspect: 1.5, s: 0.5 }, ...sp.map((p): Lesion => (p.stage === 5 ? { k: 'erosion', x: p.x, y: p.y, r: p.r, seed: p.seed, irr: 0.04, ...(p.seed % 3 === 0 ? { scale: 'hemorrhagic' as const } : {}) } : { k: 'vesicle', x: p.x, y: p.y, r: p.r, seed: p.seed, irr: 0.05 }))] };
  if (id === 'zoster') return { site: 'skin', l: [...[0, 1, 2].map((k): Lesion => { const g = sp.filter((p) => p.x > 10 + k * 74 && p.x < 80 + k * 74); const cy = g.length ? g.reduce((s, p) => s + p.y, 0) / g.length : 64; return { k: 'plaque', x: 45 + k * 74, y: cy, r: 29, aspect: 1.25, hue: 'red', s: 0.55, irr: 0.35, seed: seed + k, soft: true }; }), ...sp.map((p): Lesion => ({ k: 'vesicle', x: p.x, y: p.y, r: p.r, seed: p.seed, irr: 0.1 }))] };
  return { site: 'skin', l: sp.map((p): Lesion => { const b = { x: p.x, y: p.y, seed: p.seed }; return p.stage === 0 ? { ...b, k: 'macule', r: p.r * 0.95, hue: 'red', s: 0.6, irr: 0.2 } : p.stage === 1 ? { ...b, k: 'papule', r: p.r * 0.8, hue: 'red', s: 0.7 } : p.stage === 4 ? { ...b, k: 'crust', r: p.r * 0.75, irr: 0.35, flare: 0.3 } : { ...b, k: 'vesicle', r: p.r * 0.85, irr: 0.12, flare: 0.75 }; }) };
}
const VesPatch = ({ id, seed, day, title }: { id: VesId; seed: number; day: number; title: string }) => { const v = vesLesions(id, seed, day); return <SkinPatch lesions={v.l} site={v.site} mm={60} w={240} h={150} title={title} />; };
const vesAt = (n: number): VesId => VES[Math.floor(rng(n * 131 + 17)() * VES.length) % VES.length].id;
const DEPTH: Record<VesId, { corneum: number; fill: 'clear' | 'neutrophils'; size: number; note: string }> = {
  varicella: { corneum: 1, fill: 'clear', size: 0.5, note: 'Split inside the epidermis under a thin roof: a dewdrop that breaks easily.' }, breakthrough: { corneum: 1, fill: 'clear', size: 0.2, note: 'Little or no fluid: vaccine memory stops the spot at the papule.' }, hfmd: { corneum: 1.8, fill: 'clear', size: 0.4, note: 'Thick palm skin turns the roof gray and presses the blister flat and oval.' }, mpox: { corneum: 1.4, fill: 'neutrophils', size: 0.7, note: 'The whole epidermis swells and dies from the center: firm, deep, dented.' },
  smallpox: { corneum: 1.4, fill: 'neutrophils', size: 0.8, note: 'Same virus family as mpox: thick-walled, hard pustule.' }, herpeticum: { corneum: 0.7, fill: 'clear', size: 0.35, note: 'Herpes blisters on broken eczema skin lose the roof within hours: punched-out erosions.' }, zoster: { corneum: 1, fill: 'clear', size: 0.5, note: 'The same split as chickenpox, reached along one nerve.' },
};
function VesicleBoard() {
  const [mode, setMode] = useState<'game' | 'build'>('game'); const [n, setN] = useState(1); const [ask, setAsk] = useState<string[]>([]); const [guess, setGuess] = useState<VesId | null>(null); const [score, setScore] = useState([0, 0]);
  const [a, setA] = useState<VesId>('varicella'); const [b, setB] = useState<VesId>('mpox'); const [day, setDay] = useState(4);
  const id = vesAt(n); const v = vesCard(id); const right = guess === id;
  const choose = (g: VesId) => { if (guess) return; setGuess(g); setScore(([r, t]) => [r + (g === id ? 1 : 0), t + 1]); };
  const next = () => { setN(n + 1); setGuess(null); setAsk([]); };
  const HINTS = [{ v: 'stage', l: 'Stage' }, { v: 'depth', l: 'Press it' }, { v: 'site', l: 'Where else?' }];
  return (
    <Frame id="vesicle-board" title="Blister board" sub="Read three things: same stage or mixed, thin or deep, and where. New patch every time." src={['xn-cdcvzv', 'xn-cdcmpox', 'xn-smallpox', 'xn-cdchfmd']}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="w-full sm:w-72"><Segmented value={mode} options={[{ v: 'game', l: 'Name it' }, { v: 'build', l: 'Compare two' }]} onChange={setMode} /></div><ToneBar /></div>
      {mode === 'game' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-3">
            <VesPatch id={id} seed={n * 7 + 3} day={2 + (n % 5)} title={guess ? v.name : 'A patch of skin with blisters or bumps'} />
            <div className="flex flex-wrap gap-2">{HINTS.map((h) => <Button key={h.v} variant="outline" disabled={ask.includes(h.v)} onClick={() => setAsk((s) => (s.includes(h.v) ? s : [...s, h.v]))}><Eye className="h-4 w-4" /> {h.l}</Button>)}</div>
            <div className="space-y-1" aria-live="polite">{(ask.includes('stage') || guess) && <Row k="Stage">{v.stage}</Row>}{(ask.includes('depth') || guess) && <Row k="Depth">{v.depth}</Row>}{(ask.includes('site') || guess) && <Row k="Where">{v.site}</Row>}</div>
          </div>
          <div className="min-w-0 space-y-3">
            <div className="flex items-center justify-between text-sm"><span className="font-medium">What is it?</span><span className="tabular-nums text-muted-foreground">{score[0]} of {score[1]} right</span></div>
            <div className="grid gap-2 sm:grid-cols-2">{VES.map((x) => <button key={x.id} type="button" disabled={!!guess} onClick={() => choose(x.id)} className={cn('rounded-xl border p-2.5 text-left text-sm font-medium transition hover:border-primary', guess && x.id === id && 'ring-2 ring-emerald-500', guess === x.id && !right && 'opacity-80 ring-2 ring-rose-500')}>{x.name}</button>)}</div>
            {guess && <><Verdict tone={right ? 'ok' : 'warn'} title={right ? `Yes: ${v.name}` : `${v.name}, not ${vesCard(guess).name.toLowerCase()}`}>{v.tell}{!right && ` ${vesCard(guess).name} would show: ${vesCard(guess).stage.toLowerCase()}.`}</Verdict><Row k="Next step">{v.next}</Row><Cite ids={v.src} /><Button onClick={next}>Next patch <ArrowRight className="h-4 w-4" /></Button></>}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <Slider label="Day of the rash" value={day} min={1} max={7} onChange={setDay} hint="Watch chickenpox mix its stages while mpox moves as one" />
          <div className="grid gap-4 lg:grid-cols-2">{([[a, setA, 'left'], [b, setB, 'right']] as const).map(([w, setW, key]) => { const c = vesCard(w); const d = DEPTH[w]; return (
            <div key={key} className="min-w-0 space-y-2 rounded-xl border p-3">
              <Pills items={VES.map((x) => ({ v: x.id, l: x.name }))} value={w} onPick={setW} />
              <VesPatch id={w} seed={42} day={day} title={`${c.name} on day ${day}`} />
              <div className="grid grid-cols-2 gap-2"><BodyMap marks={c.marks} age="child" title={`Where ${c.name.toLowerCase()} sits`} /><div className="min-w-0"><SkinSection title={`Depth of one spot: ${c.name}`} split="intraepidermal" splitSize={d.size} fill={d.fill} corneum={d.corneum} infiltrate="perivascular" labels={false} /><p className="mt-1 text-xs text-muted-foreground">{d.note}</p></div></div>
              <Row k="Stage">{c.stage}</Row><Row k="Depth">{c.depth}</Row><Row k="Where">{c.site}</Row><Row k="Next step">{c.next}</Row><Cite ids={c.src} />
            </div>); })}</div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 5. varicella-planner ───────────── */
const WHO: { v: VzWho; l: string; kg: number; lo: number; hi: number }[] = [
  { v: 'healthy', l: 'healthy, 1 year or older, no vaccine or disease', kg: 14, lo: 8, hi: 110 }, { v: 'immune', l: 'two doses or past disease', kg: 25, lo: 8, hi: 110 }, { v: 'infant', l: 'healthy infant under 1 year', kg: 7, lo: 3, hi: 13 }, { v: 'pregnant', l: 'pregnant, not immune', kg: 66, lo: 40, hi: 130 }, { v: 'frail', l: 'immunocompromised, not immune', kg: 24, lo: 3, hi: 120 }, { v: 'newborn', l: 'newborn, mother has the rash', kg: 3.4, lo: 1.5, hi: 5 }, { v: 'preterm', l: 'in hospital, born at 28 weeks or later, mother not immune', kg: 1.9, lo: 1, hi: 4 }, { v: 'tiny', l: 'in hospital, born under 28 weeks or up to 1,000 g', kg: 0.9, lo: 0.4, hi: 3 },
];
const RISK: { v: VzRisk; l: string; kg: number; lo: number; hi: number }[] = [
  { v: 'healthy', l: 'healthy child, 12 or younger', kg: 18, lo: 8, hi: 60 }, { v: 'teen', l: 'over 12 years or adult', kg: 58, lo: 35, hi: 130 }, { v: 'skinlung', l: 'chronic skin or lung disease, long-term aspirin, short steroid course', kg: 21, lo: 10, hi: 90 }, { v: 'pregnant', l: 'pregnant', kg: 66, lo: 40, hi: 130 }, { v: 'frail', l: 'immunocompromised', kg: 24, lo: 5, hi: 120 }, { v: 'newborn', l: 'newborn', kg: 3.4, lo: 1, hi: 5 }, { v: 'severe', l: 'breathless, confused, bruising or yellow', kg: 30, lo: 5, hi: 130 },
];
function VaricellaPlanner() {
  const [mode, setMode] = useState<'exposed' | 'sick'>('exposed'); const [who, setWho] = useState<VzWho>('newborn'); const [risk, setRisk] = useState<VzRisk>('skinlung'); const [kg, setKg] = useState(3.4); const [day, setDay] = useState(2); const [mom, setMom] = useState(-2); const [hrs, setHrs] = useState(12);
  const W = WHO.find((w) => w.v === who) ?? WHO[0]; const K = RISK.find((r) => r.v === risk) ?? RISK[0]; const lim = mode === 'exposed' ? W : K; const k = clamp(kg, lim.lo, lim.hi);
  const o = varicellaExposed(who, day, k, mom); const s = varicellaSick(risk, hrs, k);
  const swap = (m: 'exposed' | 'sick') => { setMode(m); setKg(m === 'exposed' ? W.kg : K.kg); };
  return (
    <Frame id="varicella-planner" title="Chickenpox planner" sub="Contact or patient: vaccine, VariZIG, acyclovir and days at home." src={['xn-survvzv', 'xn-cdcvzvrisk', 'xn-varizig', 'xn-vzigdose', 'xn-acyoral', 'xn-acyiv']}>
      <div className="mb-3 sm:w-96"><Segmented value={mode} options={[{ v: 'exposed', l: 'Exposed, no rash' }, { v: 'sick', l: 'Has chickenpox' }]} onChange={swap} /></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          {mode === 'exposed' ? <Pills label="Who:" items={WHO} value={who} onPick={(v) => { setWho(v); setKg(WHO.find((w) => w.v === v)?.kg ?? 14); }} /> : <Pills label="Who:" items={RISK} value={risk} onPick={(v) => { setRisk(v); setKg(RISK.find((w) => w.v === v)?.kg ?? 18); }} />}
          <Slider label="Weight" value={k} min={lim.lo} max={lim.hi} step={0.1} unit=" kg" onChange={setKg} />
          {mode === 'exposed' ? <Slider label="Days since contact" value={day} min={0} max={21} onChange={setDay} /> : <Slider label="Hours since the first spot" value={hrs} min={0} max={96} step={2} onChange={setHrs} />}
          {mode === 'exposed' && who === 'newborn' && <Slider label="Mother's rash began: day relative to birth" value={mom} min={-14} max={10} onChange={setMom} hint={mom < 0 ? `${-mom} days before birth` : mom === 0 ? 'on the day of birth' : `${mom} days after birth`} />}
          {mode === 'exposed' && who === 'newborn' && (
            <svg viewBox="0 0 360 74" className="h-auto w-full" role="img" aria-label="Danger window around birth"><title>Danger window: mother&apos;s rash from 5 days before to 2 days after birth</title>
              {(() => { const x = (d: number) => 14 + ((d + 14) / 24) * 332; return <><line x1={14} x2={346} y1={42} y2={42} stroke="currentColor" strokeOpacity={0.4} /><rect x={x(-5)} y={30} width={x(2) - x(-5)} height={24} rx={6} fill={RED} opacity={0.55} /><text x={(x(-5) + x(2)) / 2} y={24} textAnchor="middle" fontSize={10} fill="currentColor">danger window: virus crosses, antibody has not</text><line x1={x(0)} x2={x(0)} y1={28} y2={58} stroke="currentColor" strokeWidth={2} /><text x={x(0)} y={70} textAnchor="middle" fontSize={10} fill="currentColor">birth</text><circle cx={x(mom)} cy={42} r={7} fill={VIOLET} stroke="#ffffff" strokeWidth={2} /></>; })()}
            </svg>
          )}
        </div>
        <div className="min-w-0 space-y-3">
          {mode === 'exposed' ? <>
            <Verdict tone={o.tone} title={o.title} />
            <Row k="Give">{o.give}</Row><Row k="Dose">{o.dose}</Row><Row k="Home and watch">{o.stay}</Row><Row k="Later">{o.later}</Row>
            <DayBar to={28} now={day} bands={[{ a: 0, b: 5, l: 'vaccine, day 0 to 5', c: GREEN }, { a: 0, b: 10, l: 'VariZIG, to day 10', c: BLUE }, ...(o.to ? [{ a: o.from, b: o.to, l: `could be contagious, day ${o.from} to ${o.to}`, c: AMBER }] : [])]} />
          </> : <>
            <Verdict tone={s.tone} title={s.title}>{s.why}</Verdict><Row k="Treatment">{s.drug}</Row>
            <Row k="Home until">every spot is crusted. No crusts (vaccinated child): 24 hours with no new spot.</Row>
            <div className="rounded-xl bg-muted/60 p-3"><p className="mb-1 text-sm font-semibold">Bring the child back at once for</p><Bullets items={['skin that turns hot, swollen or very painful, or fever that returns: group A strep', 'unsteady walking, confusion, hard to wake', 'fast breathing or a bad cough', 'bleeding into the spots', 'fever above 38.9 °C or longer than 4 days']} /></div>
          </>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. hfm-map ───────────── */
const PHASE: Record<HfmPhase, { t: string; b: string; tone: 'ok' | 'info' | 'warn' }> = {
  fever: { t: 'Fever and a sore mouth', b: 'One or two days of fever, then ulcers on tongue and cheeks. Drinking is the whole treatment plan.', tone: 'warn' },
  blisters: { t: 'Blisters', b: 'Oval gray blisters with a thin halo. Pain more than itch. Most children are well in 7 to 10 days.', tone: 'warn' },
  fading: { t: 'Drying up', b: 'Roofs dry and flatten without scars. Dark skin keeps brown marks for weeks.', tone: 'info' },
  peel: { t: 'Palms and soles peel: normal', b: 'In the coxsackievirus A6 outbreak 52% peeled 1 to 3 weeks later. No treatment, no strep test for this alone.', tone: 'ok' },
  nail: { t: 'Nails split and shed: normal', b: 'Seen in 24% at 4 to 6 weeks. The matrix paused during the fever. The old nail lifts off painlessly and the new one is already under it.', tone: 'ok' },
  done: { t: 'Over', b: 'Smooth new nails, no scars. Another enterovirus can bring it back.', tone: 'ok' },
};
const A6P: Record<string, [number, string]> = { palm: [A6.palms, 'palms and soles'], sole: [A6.palms, 'palms and soles'], handB: [A6.palms, 'palms and soles'], foot: [A6.palms, 'palms and soles'], cheeks: [A6.face, 'face'], chin: [A6.face, 'face'], midface: [A6.face, 'face'], buttocks: [A6.buttocks, 'buttocks or groin'], groin: [A6.buttocks, 'buttocks or groin'], chest: [A6.trunk, 'trunk'], abdomen: [A6.trunk, 'trunk'], upperBack: [A6.trunk, 'trunk'], lowerBack: [A6.trunk, 'trunk'], antecubital: [A6.eczema, 'old eczema sites (eczema coxsackium)'], popliteal: [A6.eczema, 'old eczema sites (eczema coxsackium)'] };
function Nail({ day }: { day: number }) {
  const T = useTone(); const t = TONES[T]; const g = clamp((day - 21) / 42, 0, 1); const y = 76 - g * 52; const show = day >= 24 && day < 60; const plate = mix('#f3cdbf', t.base, 0.25);
  return (
    <svg viewBox="0 0 120 130" className="mx-auto h-auto w-full max-w-[150px]" role="img" aria-label="Fingertip"><title>{show ? 'Nail split by a groove that moves toward the tip' : 'Fingertip with a normal nail'}</title>
      <path d="M22,130 V52 C22,16 98,16 98,52 V130 Z" fill={t.base} stroke={t.line} />
      <path d="M34,84 V44 C34,20 86,20 86,44 V84 C86,96 34,96 34,84 Z" fill={plate} stroke={t.line} strokeWidth={0.8} />
      <path d="M38,86 C46,78 74,78 82,86 C82,95 38,95 38,86 Z" fill="#fff" opacity={0.45} />
      {show && <><path d={`M35,${y} C48,${y - 5} 72,${y - 5} 85,${y} L85,${y + 6} C72,${y + 1} 48,${y + 1} 35,${y + 6} Z`} fill={mix(t.line, '#000000', 0.2)} />{day >= 30 && <path d={`M36,${y} C48,${y - 5} 72,${y - 5} 84,${y} V44 C84,22 36,22 36,44 Z`} fill="#f4e9d0" opacity={0.85} stroke={t.line} strokeWidth={0.8} transform={`rotate(${-Math.min(9, (day - 30) * 0.5)} 60 30)`} />}</>}
      {day >= 7 && day <= 24 && <path d="M26,70 C22,40 40,22 60,22 C80,22 98,40 94,70" fill="none" stroke={t.scale} strokeWidth={5} strokeDasharray="9 4" opacity={0.9} />}
    </svg>
  );
}
function HfmMap() {
  const [kind, setKind] = useState<'classic' | 'a6'>('a6'); const [day, setDay] = useState(4); const [sel, setSel] = useState('cheeks');
  const ph = hfmPhase(day); const P = PHASE[ph]; const k = ph === 'blisters' ? 1 : ph === 'fading' ? 0.5 : 0; const base = HFM_MARKS[kind] as Record<string, number>; const marks = Object.fromEntries(Object.entries(kind === 'a6' ? { ...base, antecubital: 0.55, popliteal: 0.55 } : base).map(([r, v]) => [r, v * k]));
  const p = A6P[sel];
  const palm: Lesion[] = k === 0 ? (ph === 'peel' ? spots(7, 13, 9, 15, { k: 'macule', hue: 'pale', s: 0.4, scale: 'collarette', irr: 0.4 }, 6) : []) : vesLesions('hfmd', 5, 3).l.map((l) => (ph === 'fading' ? { ...l, k: 'macule' as const, hue: 'brown' as const, s: 0.5, flare: 0 } : l));
  const limb: Lesion[] = k === 0 ? [] : [...(kind === 'a6' ? [{ k: 'bulla', x: 78, y: 62, r: 22, irr: 0.15, seed: 4, aspect: 1.25, flare: 0.3 } as Lesion, { k: 'bulla', x: 172, y: 88, r: 17, irr: 0.15, seed: 9, flare: 0.3 } as Lesion, ...spots(22, 81, 4, 7, { k: ph === 'fading' ? 'crust' : 'vesicle', irr: 0.15, flare: 0.4 }, 5)] : spots(4, 17, 4, 6, { k: 'papule', hue: 'red', s: 0.6 }, 20))];
  return (
    <Frame id="hfm-map" title="Hand, foot and mouth: classic and the coxsackievirus A6 kind" sub="Tap a region for how often A6 hits it, then move the weeks to see what is normal later." src={['xn-mathes', 'xn-cdchfmd', 'xn-msdhfmd']}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="w-full sm:w-80"><Segmented value={kind} options={[{ v: 'classic', l: 'Classic (A16)' }, { v: 'a6', l: 'Atypical (A6)' }]} onChange={setKind} /></div><ToneBar /></div>
      <Slider label="Day since the fever began" value={day} min={0} max={63} onChange={setDay} hint={`week ${Math.floor(day / 7) + 1}`} />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <BodyMap marks={marks} age="child" title={`${kind === 'a6' ? 'Atypical' : 'Classic'} disease on day ${day}`} onPick={setSel} chosen={[sel]} />
          <p className="text-center text-sm" aria-live="polite"><b>{REGION_NAME[sel] ?? sel}:</b> {p ? `${p[0]}% of 80 children with A6 had lesions on ${p[1]}.` : 'no figure in the outbreak report.'}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={P.tone} title={P.t}>{P.b}</Verdict>
          <div className="grid grid-cols-3 items-center gap-2">
            <figure className="col-span-1"><SkinPatch lesions={palm} site="palm" mm={60} w={240} h={150} title="Palm" /><figcaption className="text-center text-xs text-muted-foreground">palm</figcaption></figure>
            <figure><SkinPatch lesions={limb} mm={60} w={240} h={150} title="Outer arm" /><figcaption className="text-center text-xs text-muted-foreground">outer arm</figcaption></figure>
            <figure><Nail day={day} /><figcaption className="text-center text-xs text-muted-foreground">fingertip</figcaption></figure>
          </div>
          {kind === 'a6' && <div className="space-y-1.5">{[['more than 10% of the skin', A6.wide], ['crowded on old eczema', A6.eczema], ['like Gianotti-Crosti', A6.gc], ['purple dots', A6.petechiae]].map(([l, v]) => <div key={l} className="text-sm"><div className="flex justify-between"><span>{l}</span><span className="tabular-nums font-semibold">{v}%</span></div><div className="h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full" style={{ width: `${v}%`, background: BLUE }} /></div></div>)}</div>}
          <Bullets items={['Child care: yes, if there is no fever, no constant drooling and the child can join in.', 'Offer cold drinks by the spoon, and acetaminophen or ibuprofen before meals.', 'Come in for: too little to drink and dry diapers, stiff neck, bad headache, weakness, unsteady walking or unusual sleepiness.']} />
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. kawasaki-criteria ───────────── */
const SIGNS: { v: KdSign; l: string; light: string; dark: string }[] = [
  { v: 'eyes', l: 'Red eyes, no discharge', light: 'Both eyes, bulbar part, a clear ring next to the iris.', dark: 'The white of the eye reddens on every skin tone: the most honest sign.' },
  { v: 'mouth', l: 'Lips and tongue', light: 'Dry, red, cracked lips; strawberry tongue; red throat. No ulcers.', dark: 'Look for cracks and bleeding, not for color.' },
  { v: 'rash', l: 'Rash', light: 'Any form but blisters: spots, hive-like, target-like, scarlet; worst in the groin.', dark: 'Dusky, violet or darker brown patches; groin and diaper area first.' },
  { v: 'hands', l: 'Hands and feet', light: 'Red palms and soles, firm painful swelling. Peeling from the nail edge in week 2 to 3.', dark: 'Swelling beats color: tight, shiny, the child will not walk or grip.' },
  { v: 'node', l: 'Neck node over 1.5 cm', light: 'Usually one side, front of the neck, firm.', dark: 'Same on every tone: feel and measure.' },
];
function SignArt({ id, on, day }: { id: KdSign; on: boolean; day: number }) {
  const T = useTone(); const t = TONES[T]; const red = lesionColor(T, 'red', 0.8); const line = mix(t.line, '#000000', 0.25);
  if (id === 'rash') return <SkinPatch lesions={on ? [{ k: 'macule', x: 58, y: 44, r: 34, hue: 'red', s: 0.45, soft: true, irr: 0.6, seed: 5, aspect: 1.4 }, ...spots(26, 38, 3, 7, { k: 'macule', hue: 'red', s: 0.62, irr: 0.35 }, -1, { x: 2, y: 2, w: 116, h: 76 }), { k: 'ring', x: 90, y: 54, r: 14, hue: 'red', s: 0.6, irr: 0.4, seed: 8 }] : []} w={120} h={80} title={on ? 'Polymorphous rash' : 'Normal skin'} />;
  return (
    <svg viewBox="0 0 120 80" className="h-auto w-full rounded-xl" role="img" aria-label={on ? 'sign present' : 'normal'}>
      <title>{on ? 'Sign present' : 'Normal'}</title><rect width={120} height={80} fill={t.base} />
      {id === 'eyes' && <><path d="M12,42 C34,12 86,12 108,42 C86,68 34,68 12,42 Z" fill="#fbf7f2" stroke={line} strokeWidth={1.6} />{on && <g><path d="M12,42 C34,12 86,12 108,42 C86,68 34,68 12,42 Z M60,22 A19,19 0 1,0 60.1,22 Z" fill="#d8434a" fillRule="evenodd" opacity={0.4} />{Array.from({ length: 22 }, (_, i) => { const s = i % 2 ? 1 : -1; const y = 24 + (i / 22) * 36; const x0 = 60 + s * (46 - Math.abs(y - 42) * 1.3); return <path key={i} d={`M${x0},${y} q${-s * 8},${(i % 3) - 1} ${-s * 13},${((i * 7) % 5) - 2}`} fill="none" stroke="#b3202c" strokeWidth={0.8} />; })}</g>}<circle cx={60} cy={41} r={15} fill="#4b2e1f" /><circle cx={60} cy={41} r={6.5} fill="#0d0a09" /><circle cx={55} cy={36} r={2.4} fill="#ffffff" /></>}
      {id === 'mouth' && <><path d="M22,30 C36,14 52,20 60,24 C68,20 84,14 98,30 C84,34 36,34 22,30 Z M22,30 C36,42 84,42 98,30 C90,56 30,56 22,30 Z" fill={on ? '#a3202c' : mix('#c46a6a', t.base, T > 3 ? 0.55 : 0.25)} stroke={line} strokeWidth={0.8} />{on && [[34, 20], [47, 40], [50, 18], [60, 41], [71, 18], [74, 40], [87, 20]].map(([x, y]) => <path key={x} d={`M${x},${y} l1.6,3 l-2.4,2.4 l1.4,3`} stroke="#3a0a0e" strokeWidth={1.4} fill="none" />)}<path d="M42,50 C40,76 80,76 78,50 C70,54 50,54 42,50 Z" fill={on ? '#c3303c' : '#d98585'} stroke={line} strokeWidth={0.6} />{on && scatter(26, 5, { x: 43, y: 52, w: 34, h: 19 }, 1, 1.5, 1.6).filter((q) => ((q.x - 60) / 15) ** 2 + ((q.y - 59) / 11) ** 2 < 1).map((p) => <circle key={p.seed} cx={p.x} cy={p.y} r={p.r} fill="#7f101d" />)}</>}
      {id === 'hands' && (() => { const late = day >= 12; const w = on && !late ? 13 : 9.5; const c = on && !late ? red : mix(t.base, '#ffffff', 0.12); const f: [number, number, number, number][] = [[42, 46, 38, 14], [53, 44, 52, 8], [65, 44, 67, 8], [76, 47, 81, 14], [38, 62, 21, 46]]; return <>{f.map(([a, b, x, y]) => <g key={x}><line x1={a} y1={b} x2={x} y2={y} stroke={line} strokeWidth={w + 1.6} strokeLinecap="round" /><line x1={a} y1={b} x2={x} y2={y} stroke={c} strokeWidth={w} strokeLinecap="round" />{on && late && <path d={`M${x - 5},${y + 3} l2,-2 l2,2.5 l2,-2.5 l2,2.5 l2,-2`} stroke={t.scale} strokeWidth={2.2} fill="none" />}</g>)}<rect x={34} y={40} width={50} height={38} rx={on && !late ? 17 : 12} fill={c} stroke={line} strokeWidth={0.8} /><path d="M40,54 q18,-8 38,2 M42,64 q12,-10 26,8" stroke={line} strokeWidth={0.8} fill="none" opacity={0.6} /></>; })()}
      {id === 'node' && <><path d="M30,0 C32,30 26,54 8,80 H112 C94,54 88,30 90,0 Z" fill={mix(t.base, '#ffffff', 0.12)} stroke={line} /><path d="M40,6 C44,34 52,56 58,72 M80,6 C76,34 68,56 62,72" stroke={line} fill="none" opacity={0.5} />{on && <><ellipse cx={86} cy={34} rx={15} ry={12} fill={mix(t.base, red, 0.35)} stroke={line} /><ellipse cx={82} cy={30} rx={6} ry={3.5} fill="#ffffff" opacity={0.35} /><path d="M71,54 v4 h30 v-4" stroke="currentColor" fill="none" strokeWidth={1.2} /><text x={86} y={69} textAnchor="middle" fontSize={9} fill={T > 3 ? '#ffffff' : '#1d1310'}>over 1.5 cm</text></>}</>}
    </svg>
  );
}
const KLABS: { v: KdLab; l: string }[] = [{ v: 'anemia', l: 'anemia for age' }, { v: 'platelets', l: 'platelets 450,000/µL or more (counts after day 7)' }, { v: 'albumin', l: 'albumin 3.0 g/dL or less' }, { v: 'alt', l: 'ALT raised' }, { v: 'wbc', l: 'white cells 15,000/µL or more' }, { v: 'urine', l: 'urine 10 or more white cells per field, sterile' }];
interface KS { days: number; u6: boolean; signs: KdSign[]; crp: number; esr: number; labs: KdLab[]; echo: 'none' | 'normal' | 'positive'; z: number; kg: number; shock: boolean; who: string }
const KCASES: { l: string; s: KS }[] = [
  { l: 'Boy, 2, day 5', s: { days: 5, u6: false, signs: ['eyes', 'mouth', 'rash', 'hands'], crp: 11, esr: 72, labs: ['anemia', 'alt'], echo: 'none', z: 1, kg: 12, shock: false, who: 'Very dark skin. His lips are split and he will not put his feet down.' } },
  { l: 'Girl, 4 months, day 8', s: { days: 8, u6: true, signs: ['rash'], crp: 14, esr: 88, labs: ['anemia', 'platelets', 'wbc'], echo: 'none', z: 1, kg: 6.4, shock: false, who: 'Brown skin. Fever, very irritable, a rash that came for one day. Urine culture sterile.' } },
  { l: 'Girl, 5, day 6', s: { days: 6, u6: false, signs: ['eyes', 'mouth'], crp: 4.2, esr: 46, labs: ['albumin'], echo: 'none', z: 1, kg: 19, shock: false, who: 'Light skin. Two signs, modest labs.' } },
  { l: 'Boy, 3, day 3', s: { days: 3, u6: false, signs: ['rash', 'node'], crp: 6, esr: 40, labs: [], echo: 'none', z: 1, kg: 14, shock: false, who: 'Light brown skin. Seen early.' } },
  { l: 'Boy, 6, shock', s: { days: 5, u6: false, signs: ['eyes', 'mouth', 'rash', 'hands', 'node'], crp: 26, esr: 90, labs: ['anemia', 'albumin', 'alt'], echo: 'positive', z: 2.8, kg: 21, shock: true, who: 'Dark brown skin. Blood pressure 74/38 mmHg, cool feet.' } },
];
function KawasakiCriteria() {
  const [s, setS] = useState<KS>(KCASES[0].s); const [name, setName] = useState<string | null>(KCASES[0].l); const [look, setLook] = useState<KdSign>('eyes');
  const up = (p: Partial<KS>) => { setName(null); setS((o) => ({ ...o, ...p })); };
  const o = kdCall({ days: s.days, under6: s.u6, signs: s.signs, crp: s.crp, esr: s.esr, labs: s.labs, echo: s.echo, z: s.z, shock: s.shock }); const treat = o.status === 'complete' || o.status === 'incomplete';
  const g = ivigGrams(s.kg), am = aspirinModerate(s.kg), al = aspirinLow(s.kg); const L = SIGNS.find((x) => x.v === look) ?? SIGNS[0];
  return (
    <Frame id="kawasaki-criteria" title="Kawasaki: count the days, count the signs" sub="Tap a sign to put it on or take it off. Signs that have gone still count." src={['xn-aha24', 'xn-aha17t', 'xn-aafpkd', 'xn-chopkd']}>
      <div className="mb-2"><Pills label="Patients:" items={KCASES.map((c) => ({ v: c.l, l: c.l }))} value={name} onPick={(l) => { setName(l); const c = KCASES.find((x) => x.l === l); if (c) setS(c.s); }} /></div>
      {name && <p className="mb-3 rounded-xl bg-muted/60 p-3 text-sm">{s.who}</p>}
      <ToneBar className="mb-3" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{SIGNS.map((x) => { const on = s.signs.includes(x.v); return (
        <button key={x.v} type="button" aria-pressed={on} onClick={() => { setLook(x.v); up({ signs: on ? s.signs.filter((q) => q !== x.v) : [...s.signs, x.v] }); }} className={cn('rounded-xl border-2 p-1.5 text-left transition', on ? 'border-primary bg-primary/10' : 'border-border opacity-80 hover:border-primary/60')}>
          <SignArt id={x.v} on={on} day={s.days} /><span className="mt-1 block text-xs font-semibold">{on ? 'Yes: ' : 'No: '}{x.l}</span>
        </button>); })}</div>
      <p className="mt-2 text-sm" aria-live="polite"><b>{L.l}.</b> {L.light} <b>On brown and black skin:</b> {L.dark}</p>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Days of fever" value={s.days} min={1} max={16} onChange={(v) => up({ days: v })} accent={RED} hint={s.days > 10 ? 'Past day 10: still treat if fever, raised CRP or a coronary change is there' : 'IVIG works best before day 10'} />
          <Slider label="Weight" value={s.kg} min={3} max={70} step={0.1} unit=" kg" onChange={(v) => up({ kg: v })} />
          <Toggle label="Under 6 months old" on={s.u6} onChange={(v) => up({ u6: v })} />
          <div className="grid gap-3 sm:grid-cols-2"><Slider label="CRP" value={s.crp} min={0} max={40} step={0.2} unit=" mg/dL" onChange={(v) => up({ crp: v })} hint="line at 3.0" /><Slider label="ESR" value={s.esr} min={0} max={140} unit=" mm/h" onChange={(v) => up({ esr: v })} hint="line at 40" /></div>
          <div><div className="mb-1 text-sm font-medium">Supporting labs (3 needed)</div><Pills items={KLABS} value={s.labs} onPick={(v) => up({ labs: s.labs.includes(v) ? s.labs.filter((q) => q !== v) : [...s.labs, v] })} /></div>
          <Segmented label="Echocardiogram" value={s.echo} options={[{ v: 'none', l: 'not done' }, { v: 'normal', l: 'normal' }, { v: 'positive', l: 'positive' }]} onChange={(v) => up({ echo: v, z: v === 'positive' ? Math.max(2.5, s.z) : v === 'normal' ? Math.min(1.9, s.z) : s.z })} />
          {s.echo === 'positive' && <Slider label="Largest Z score, LAD or right coronary" value={s.z} min={2} max={12} step={0.1} onChange={(v) => up({ z: v })} hint="Also positive below 2.5 when 3 lesser changes are present" />}
          <Toggle label="Low blood pressure or poor perfusion" on={s.shock} onChange={(v) => up({ shock: v })} />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={o.tone} title={o.title}>{o.why}</Verdict>
          <Bullets items={o.next} />
          {s.shock && <Verdict tone="stop" title="Shock: Kawasaki shock, MIS-C or toxic shock">Intensive care first: fluids in small steps, pressors, echocardiogram before the IVIG volume, cultures and antibiotics until toxic shock is excluded.</Verdict>}
          {treat && <div className="space-y-2 rounded-xl border p-3">
            <div className="text-sm font-semibold">Doses for {s.kg} kg</div>
            <div className="grid grid-cols-2 gap-2"><Stat label="IVIG once, 8 to 12 h" value={`${g} g`} tone={BLUE} /><Stat label="as a 10% product" value={`${Math.round(g * 10)} mL`} /></div>
            <Row k="Aspirin while febrile">{am[0]} to {am[1]} mg a day in 4 doses (30 to 50 mg/kg, maximum 4 g). Some US centers still use 80 to 100 mg/kg.</Row>
            <Row k="Aspirin once afebrile">{al[0]} to {al[1]} mg once a day (3 to 5 mg/kg, maximum 81 mg) until the 6-week echo.</Row>
            {o.high && <Row k="High risk, add one">prednisolone {prednisoloneMg(s.kg)} mg a day (2 mg/kg, maximum 60 mg) in 3 doses, then a taper; or infliximab {infliximabMg(s.kg)} mg once (10 mg/kg over 2 hours).</Row>}
            <p className="text-xs text-muted-foreground">IVIG = 2 g × kg, capped here at 100 g. Live vaccines wait 11 months.</p>
          </div>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. coronary-z ───────────── */
function CoronaryZ() {
  const [z, setZ] = useState(6); const [mm, setMm] = useState(4.4); const [now, setNow] = useState<'now' | 'down'>('now');
  const b = coronaryBand(z, mm); const w = 5 + clamp(z, 0, 20) * 1.55; const X = (v: number) => 14 + (clamp(v, 0, 14) / 14) * 332;
  const BANDS = [{ a: 0, b: 2, l: '1', c: GREEN }, { a: 2, b: 2.5, l: '2', c: BLUE }, { a: 2.5, b: 5, l: '3', c: AMBER }, { a: 5, b: 10, l: '4', c: 'hsl(20 85% 48%)' }, { a: 10, b: 14, l: '5', c: RED }];
  return (
    <Frame id="coronary-z" title="From Z score to pills" sub="Enter the Z score and the width from the echo report. The Z compares the artery with children of the same body size." src={['xn-aha24', 'xn-aafpkd']}>
      <div className="mb-3"><Pills label="Reports:" items={[{ v: 'a', l: 'Z 1.2, 2.1 mm' }, { v: 'b', l: 'Z 2.3, 2.6 mm' }, { v: 'c', l: 'Z 3.6, 3.2 mm' }, { v: 'd', l: 'Z 6, 4.4 mm' }, { v: 'e', l: 'Z 9.4, 8.2 mm (teen)' }]} value={null} onPick={(v) => { const [q, r] = { a: [1.2, 2.1], b: [2.3, 2.6], c: [3.6, 3.2], d: [6, 4.4], e: [9.4, 8.2] }[v] ?? [6, 4.4]; setZ(q); setMm(r); }} /></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Largest Z score" value={z} min={-1} max={20} step={0.1} onChange={setZ} /><Slider label="Width at that place" value={mm} min={1} max={14} step={0.1} unit=" mm" onChange={setMm} hint="8 mm or more is giant at any Z" />
          <Segmented value={now} options={[{ v: 'now', l: 'This is the width now' }, { v: 'down', l: 'It has shrunk since' }]} onChange={setNow} />
          <svg viewBox="0 0 360 150" className="h-auto w-full" role="img" aria-label={`Artery with Z ${z}`}>
            <title>{`Coronary artery, Z ${z}, risk level ${b.level}`}</title>
            <path d={`M10,${60 - 5} C70,${60 - 5} 100,${60 - w} 150,${60 - w} C200,${60 - w} 220,${60 - 5} 350,${60 - 5} L350,${60 + 5} C220,${60 + 5} 200,${60 + w} 150,${60 + w} C100,${60 + w} 70,${60 + 5} 10,${60 + 5} Z`} fill="hsl(355 65% 52%)" stroke="hsl(355 60% 32%)" strokeWidth={2} />
            <path d={`M150,${60 - w} V${60 + w}`} stroke="#ffffff" strokeWidth={1.4} strokeDasharray="3 2" /><text x={158} y={63} fontSize={11} fontWeight={700} fill="#ffffff">{mm} mm</text>
            {b.level >= 4 && <path d={`M118,${60 + w * 0.55} q30,${w * 0.42} 62,0 q-30,${-w * 0.2} -62,0`} fill="hsl(355 70% 22%)" />}
            {BANDS.map((k) => <g key={k.l}><rect x={X(k.a)} y={112} width={X(k.b) - X(k.a)} height={14} fill={k.c} opacity={b.level === Number(k.l) ? 1 : 0.35} />{k.b - k.a > 1 && <text x={(X(k.a) + X(k.b)) / 2} y={122.5} textAnchor="middle" fontSize={10} fontWeight={700} fill="#ffffff">{k.l}</text>}</g>)}
            {[0, 2, 2.5, 5, 10].map((v) => <text key={v} x={X(v) + (v === 2 ? -4 : v === 2.5 ? 5 : 0)} y={139} textAnchor="middle" fontSize={9} fill="currentColor">{v}</text>)}
            <path d={`M${X(z)},110 l-5,-8 h10 Z`} fill="currentColor" />
          </svg>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={b.tone} title={`Risk level ${b.level}: ${b.name}`}>{mm >= 8 && z < 10 ? 'The Z is under 10, but 8 mm makes it giant.' : `Z ${z}.`}</Verdict>
          <Row k="Drugs">{b.drugs}</Row><Row k="Follow">{b.follow}</Row>
          {now === 'down' && <Row k="Shrunk since">{b.level >= 3 ? 'The label keeps the worst Z ever seen. A normal width does not mean a normal wall, so cardiology keeps following and steps the drugs down.' : 'Back to normal by 6 weeks: aspirin stops and the outlook is that of other children.'}</Row>}
          <div className="rounded-xl bg-muted/60 p-3"><p className="mb-1 text-sm font-semibold">A child on aspirin</p><Bullets items={['No ibuprofen: it blocks the platelet effect of aspirin.', 'Flu vaccine by needle in season.', 'Chickenpox or flu contact: call the same day, because of Reye syndrome.', 'Live vaccines 11 months after IVIG.']} /></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. kd-or-else ───────────── */
const KD_SETS: { l: string; v: string[]; who: string }[] = [
  { l: 'Boy, 9, belly pain', v: ['eyeclean', 'gut', 'shock', 'covid', 'pltlow', 'lips'], who: 'Black skin. Three days of fever, first thought to be appendicitis.' },
  { l: 'Boy, 20 months', v: ['f5', 'eyeclean', 'lips', 'hands', 'node', 'bcg'], who: 'Brown skin, born in Brazil, BCG scar on the arm.' },
  { l: 'Girl, 4, wet red eyes', v: ['f5', 'eyewet', 'exudate', 'cough'], who: 'Light skin. Day care, one eye first.' },
  { l: 'Teen, 14, collapse', v: ['shock', 'eyeclean', 'gut', 'pltlow'], who: 'Dark brown skin. Day 3 of her period, skin flushed and warm to the touch.' },
  { l: 'Boy, 11 months, outbreak', v: ['eyewet', 'cough', 'koplik'], who: 'Light brown skin. Cousin with a rash two weeks ago.' },
];
function KdOrElse() {
  const [on, setOn] = useState<string[]>(KD_SETS[0].v); const [name, setName] = useState<string | null>(KD_SETS[0].l); const [cmp, setCmp] = useState<DxId>('kd'); const [vs, setVs] = useState<DxId>('misc');
  const rank = rankDx(on); const top = Math.max(1, rank[0].score); const c = KD_SETS.find((x) => x.l === name); const nm = (d: DxId) => DX.find((x) => x.id === d)?.name ?? d;
  const best = FINDINGS.filter((f) => !on.includes(f.id)).map((f) => ({ f, gap: Math.abs(f.v[rank[0].d.id] - f.v[rank[1].d.id]) })).filter((x) => x.gap >= 2).sort((a, b) => b.gap - a.gap).slice(0, 3);
  const word = (v: number) => (v === 2 ? 'typical' : v === 1 ? 'can be' : v < 0 ? 'speaks against' : 'no help');
  return (
    <Frame id="kd-or-else" title="Kawasaki, or something that looks like it?" sub="Tap what you found. The tool ranks seven causes and names the next question that splits the top two." src={['xn-aha24', 'xn-acrmisc', 'xn-nchkd', 'xn-tss', 'xn-aafpkd']}>
      <div className="mb-3"><Pills label="Patients:" items={KD_SETS.map((x) => ({ v: x.l, l: x.l }))} value={name} onPick={(l) => { setName(l); setOn(KD_SETS.find((x) => x.l === l)?.v ?? []); }} /></div>
      {c && <p className="mb-3 rounded-xl bg-muted/60 p-3 text-sm">{c.who}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3"><Pills items={FINDINGS.map((f) => ({ v: f.id, l: f.label }))} value={on} onPick={(v) => { setName(null); setOn((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v])); }} /><Button variant="outline" onClick={() => { setOn([]); setName(null); }}><RotateCcw className="h-4 w-4" /> Clear</Button></div>
        <div className="min-w-0 space-y-3" aria-live="polite">
          {on.length === 0 ? <p className="text-sm text-muted-foreground">Nothing picked yet.</p> : <>
            <ol className="space-y-2">{rank.filter((r) => r.score > 0).slice(0, 4).map((r, i) => <li key={r.d.id} className="rounded-xl border p-2.5 text-sm"><div className="flex justify-between"><b>{i + 1}. {r.d.name}</b><span className="tabular-nums text-muted-foreground">{r.score}</span></div><div className="my-1 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full" style={{ width: `${(r.score / top) * 100}%`, background: i ? BLUE : GREEN }} /></div>{i < 2 && <><p><span className="font-medium">Test:</span> {r.d.test}</p><p><span className="font-medium">First step:</span> {r.d.first}</p></>}{r.con.length > 0 && <p className="text-muted-foreground">Against: {r.con.map((x) => x.label.toLowerCase()).join('; ')}</p>}</li>)}</ol>
            {best.length > 0 && <Row k={`To split ${rank[0].d.name} from ${rank[1].d.name}, look for`}>{best.map((x) => x.f.label.toLowerCase()).join('; ')}</Row>}</>}
          {on.includes('shock') && <Verdict tone="stop" title="Low blood pressure comes first">Treat shock and cover toxic shock while you sort the names.</Verdict>}
        </div>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="mb-2 grid gap-2 sm:grid-cols-2"><Pills label="Left:" items={DX.map((d) => ({ v: d.id, l: d.name }))} value={cmp} onPick={setCmp} /><Pills label="Right:" items={DX.map((d) => ({ v: d.id, l: d.name }))} value={vs} onPick={setVs} /></div>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="py-1 pr-2 font-semibold">Finding</th><th className="pr-2 font-semibold">{nm(cmp)}</th><th className="font-semibold">{nm(vs)}</th></tr></thead>
          <tbody>{FINDINGS.filter((f) => f.v[cmp] !== f.v[vs]).map((f) => <tr key={f.id} className={cn('border-b last:border-0', on.includes(f.id) && 'bg-primary/10')}><td className="py-1 pr-2">{f.label}</td>{([[cmp, 'l'], [vs, 'r']] as const).map(([d, k]) => <td key={k} className={cn('pr-2', f.v[d] === 2 && 'font-semibold', f.v[d] <= 0 && 'text-muted-foreground')}>{word(f.v[d])}</td>)}</tr>)}</tbody></table></div>
        {cmp === vs && <p className="text-sm text-muted-foreground">Pick two different diseases.</p>}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Ranks are teaching weights set from the sources, not probabilities.</p>
    </Frame>
  );
}

export const TOOLS_XN: Record<string, () => ReactElement> = {
  'exanthem-clock': () => <ExanthemClock />,
  'rash-reader': () => <RashReader />,
  'measles-pep': () => <MeaslesPep />,
  'vesicle-board': () => <VesicleBoard />,
  'varicella-planner': () => <VaricellaPlanner />,
  'hfm-map': () => <HfmMap />,
  'kawasaki-criteria': () => <KawasakiCriteria />,
  'coronary-z': () => <CoronaryZ />,
  'kd-or-else': () => <KdOrElse />,
};
