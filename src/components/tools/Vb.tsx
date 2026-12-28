/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { FaceMap } from '@/components/skin/FaceMap';
import { REGION_NAME } from '@/lib/body';
import { FACE_NAME } from '@/lib/face';
import { TONES, clampTone, lesionColor, mix, rng, scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import { Sorter } from './Kit';
import {
  CONC, LUMPS, PW_ZONES, clamp, growthFraction, holdDose, ihRisk, ihState, involution, mastoPlan, propPlan, pwRisk, rankLumps, rankV, whealHeight,
  type ConcId, type IhIn, type IhState, type IhType, type LColor, type LFirm, type LFix, type LSite, type LSpeed, type Lump, type LumpIn, type MExtent, type MastoIn, type PropIn, type PwZone, type Regimen, type VFeel, type VFlow, type VGrowth, type VIn, type VOnset,
} from '@/lib/clinical/vb';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 45%)';
const BLUE = 'hsl(212 75% 50%)';
const VIOLET = 'hsl(300 45% 45%)';

function Presets<T>({ items, onPick, on }: { items: { l: string; v: T }[]; onPick: (v: T, l: string) => void; on?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v, p.l)} className={cn('rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5', on === p.l && 'border-primary bg-primary/10')}>{p.l}</button>)}
    </div>
  );
}
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
const Head = ({ children }: { children: string }) => <div className="text-sm font-semibold">{children}</div>;
const pressable = (fn: () => void) => ({ role: 'button', tabIndex: 0, onClick: fn, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });
const useTone = () => clampTone(useProgress((s) => s.tone));
/** Calls fn with the seconds passed while on; stops on unmount and when the page is hidden. */
function useTick(on: boolean, fn: (dt: number) => void) {
  const f = useRef(fn);
  useEffect(() => { f.current = fn; });
  useEffect(() => {
    if (!on) return;
    let id = 0, last = 0;
    const step = (t: number) => { if (last && !document.hidden) f.current(Math.min(0.1, (t - last) / 1000)); last = t; id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [on]);
}

/* ───────────── 1. hemangioma-growth ───────────── */
const YR = 52.18;
/** Slider position 0 to 100 to age in weeks: the first year takes 65 of 100 steps. */
const posToWeeks = (p: number) => (p <= 65 ? (p / 65) * YR : YR + ((p - 65) / 35) * 9 * YR);
const weeksToPos = (w: number) => clamp(w <= YR ? (w / YR) * 65 : 65 + ((w - YR) / (9 * YR)) * 35, 0, 100);
const ageText = (w: number) => (w < 13 ? `${Math.round(w)} weeks` : w < 24 * (YR / 12) ? `${Math.round(w / (YR / 12))} months` : `${(w / YR).toFixed(1)} years`);
const CX = 120, CY = 70;

/** The lesion on a 60 mm wide patch (4 units = 1 mm), 24 mm at its peak. */
function ihLesions(s: IhState, type: IhType): Lesion[] {
  const R = 50 * Math.max(0.12, s.size); const out: Lesion[] = []; const live = clamp(s.bulk, 0, 1);
  if (s.phase === 'precursor') return [{ k: 'macule', x: CX, y: CY, r: 26, hue: 'pale', s: 0.7, soft: true, irr: 0.35, seed: 5, aspect: 1.2 }, { k: 'vessels', x: CX, y: CY, r: 18, seed: 8 }, ...(type === 'deep' ? [] : [{ k: 'macule', x: CX + 4, y: CY - 2, r: 7, hue: 'red', s: 0.35, soft: true, seed: 4 } as Lesion])];
  const seg = type === 'segmental'; const asp = seg ? 1.75 : 1.15;
  if (type === 'deep' || type === 'mixed') out.push({ k: 'nodule', x: CX, y: CY, r: R, hue: 'blue', s: 0.12 + 0.32 * live, soft: true, irr: 0.12, seed: 3, aspect: 1.1 });
  if (type !== 'deep') {
    const r0 = type === 'mixed' ? R * 0.62 : R; const n = seg ? 34 : 20;
    if (live > 0.03) out.push({ k: seg ? 'macule' : 'plaque', x: CX, y: CY, r: r0, hue: 'red', s: 0.2 + 0.62 * live, irr: seg ? 0.55 : 0.28, seed: 11, aspect: asp });
    const rand = rng(29);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, d = Math.sqrt((i + 0.5) / n) * r0 * 0.88; const gone = clamp(s.gray * 1.5 - (d / Math.max(1, r0)) * 0.5, 0, 1);
      const r = r0 * (seg ? 0.13 : 0.2) * (0.7 + rand() * 0.6) * (0.35 + 0.65 * live);
      if (r > 1.2 && live > 0.03) out.push({ k: 'papule', x: CX + Math.cos(a) * d * asp, y: CY + Math.sin(a) * d, r, hue: gone > 0.55 ? 'gray' : 'red', s: gone > 0.55 ? 0.35 : 0.3 + 0.65 * live, irr: 0.25, seed: i + 2 });
    }
  }
  if (s.fatty > 0.12 && s.gray > 0.6) out.unshift({ k: 'nodule', x: CX, y: CY, r: R * 0.85, hue: 'skin', s: 0.5, soft: true, irr: 0.2, seed: 6, aspect: asp * 0.95 });
  if (s.gray > 0.75 && type !== 'deep') { out.push({ k: 'atrophy', x: CX, y: CY, r: R * 0.7 * clamp(s.fatty + 0.25, 0.3, 1), irr: 0.3, seed: 9, aspect: asp }, { k: 'vessels', x: CX - R * 0.3, y: CY - 4, r: R * 0.45, seed: 3 }, { k: 'vessels', x: CX + R * 0.4, y: CY + 6, r: R * 0.4, seed: 14 }); }
  return out;
}
/** The same lesion from the side: vessels, then fat, under a skin line that rises and falls. */
function IhSide({ s, type, title }: { s: IhState; type: IhType; title: string }) {
  const T = useTone(); const t = TONES[T]; const deep = type === 'deep', both = type === 'mixed'; const wide = (type === 'segmental' ? 90 : 62) * Math.max(0.15, s.size);
  const live = clamp(s.bulk, 0, 1), fat = clamp(s.gray * s.fatty, 0, 1); const h = (deep ? 14 : type === 'segmental' ? 9 : 20) * Math.max(live, fat * 0.35); const top = (x: number) => 40 - h * Math.exp(-(((x - 120) / (wide * 0.62)) ** 2)); const lineOf = (off: number) => Array.from({ length: 41 }, (_, i) => `${i * 6},${(top(i * 6) + off).toFixed(1)}`).join(' L');
  const cy = deep ? 86 : both ? 72 : 56, ry = (deep ? 26 : both ? 34 : 17) * Math.max(0.12, Math.max(live, fat * 0.5)); const R = rng(41); const dots = Array.from({ length: 90 }, () => { const a = R() * 6.283, d = Math.sqrt(R()); return { x: 120 + Math.cos(a) * d * wide * 0.9, y: cy + Math.sin(a) * d * ry, f: R(), q: d }; });
  return (
    <svg viewBox="0 0 240 124" className="h-auto w-full rounded-xl" role="img" aria-label={title}>
      <title>{title}</title>
      <rect width={240} height={124} fill="hsl(var(--muted))" />
      <path d={`M${lineOf(0)} L240,124 L0,124 Z`} fill="#f1c9cb" /><path d="M0,92 q30,-6 60,0 t60,0 t60,0 t60,0 V124 H0 Z" fill="#f8e6b6" />
      <ellipse cx={120} cy={cy} rx={wide} ry={ry} fill="#b3383c" opacity={0.18 + 0.4 * live} />
      {dots.map((d, i) => { const isFat = d.f < fat; const gone = d.f > Math.max(live, 0.12); return isFat ? <circle key={i} cx={d.x} cy={d.y} r={3} fill="#fdf3d4" stroke="#dfc27a" strokeWidth={0.6} /> : gone ? null : <circle key={i} cx={d.x} cy={d.y} r={2.3} fill="#f6b4b0" stroke="#a3242c" strokeWidth={1.1} />; })}
      <path d={`M${lineOf(0)} L${Array.from({ length: 41 }, (_, i) => `${240 - i * 6},${(top(240 - i * 6) + 7).toFixed(1)}`).join(' L')} Z`} fill={mix('#d9a0b4', t.base, 0.55)} stroke={t.line} strokeWidth={0.8} />
      <g fontSize={8.5} fill="#5a2a30"><text x={5} y={62}>dermis</text><text x={5} y={114}>fat</text></g>
    </svg>
  );
}
function HemangiomaGrowth() {
  const [pos, setPos] = useState(weeksToPos(7)); const [type, setType] = useState<IhType>('superficial'); const [rx, setRx] = useState(true); const [start, setStart] = useState(5); const [run, setRun] = useState(false); const [zoom, setZoom] = useState<'y1' | 'all'>('y1');
  useTick(run, (dt) => { const p = Math.min(100, pos + dt * 6); setPos(p); if (p >= 100) setRun(false); });
  const w = posToWeeks(pos); const a = ihState(w, type, null), b = ihState(w, type, rx ? start : null); const reached = growthFraction(start, type);
  const maxW = zoom === 'y1' ? 60 : 10 * YR; const xs = Array.from({ length: 121 }, (_, i) => (i / 120) * maxW); const bulk = (q: IhState) => clamp(q.bulk, 0, 1) * 100;
  const curve = (st: number | null) => xs.map((x) => [x, bulk(ihState(x, type, st))] as [number, number]);
  const ages: [string, number][] = [['birth', 0], ['week 4', 4], ['week 7', 7], ['3 months', 13], ['5 months', 21.7], ['1 year', 52], ['3.5 years', 183], ['10 years', 521]];
  return (
    <Frame id="hemangioma-growth" title="Ten years of a hemangioma" sub="Move the age. Top: untreated. Below: propranolol from the week you choose. Watch what stays." src={['vb-tollefson', 'vb-chang', 'vb-baselga', 'vb-rebound', 'vb-tone']}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><ToneBar /><Segmented value={type} onChange={setType} options={[{ v: 'superficial', l: 'Superficial' }, { v: 'deep', l: 'Deep' }, { v: 'mixed', l: 'Mixed' }, { v: 'segmental', l: 'Segmental' }]} /></div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="min-w-0"><div className="mb-1 text-xs font-medium">Untreated, {ageText(w)}</div><SkinPatch lesions={ihLesions(a, type)} title={`Untreated ${type} hemangioma at ${ageText(w)}: ${a.phase}`} mm={60} /><div className="mt-1"><IhSide s={a} type={type} title={`Side view, untreated, ${ageText(w)}`} /></div></div>
            <div className={cn('min-w-0', !rx && 'opacity-40')}><div className="mb-1 text-xs font-medium">{rx ? (b.treated ? `Propranolol since week ${start}` : `Before week ${start}`) : 'No treatment chosen'}</div><SkinPatch lesions={ihLesions(b, type)} title={`${rx ? `Propranolol from week ${start}` : 'Untreated'} at ${ageText(w)}: ${b.phase}`} mm={60} /><div className="mt-1"><IhSide s={b} type={type} title={`Side view, ${rx ? 'treated' : 'untreated'}, ${ageText(w)}`} /></div></div>
          </div>
          <label className="block"><span className="flex items-baseline justify-between text-sm"><span className="font-medium">Age</span><span className="text-base font-semibold tabular-nums">{ageText(w)}</span></span><input type="range" min={0} max={100} step={0.25} value={pos} onChange={(e) => { setRun(false); setPos(clamp(Number(e.target.value), 0, 100)); }} className="mt-1 w-full" aria-label="Age" aria-valuetext={ageText(w)} /></label>
          <div className="flex flex-wrap gap-1.5 text-xs"><Button variant="outline" onClick={() => { if (pos >= 100) setPos(0); setRun(!run); }}>{run ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {run ? 'Pause' : 'Play'}</Button>{ages.map(([l, x]) => <button key={l} type="button" onClick={() => { setRun(false); setPos(weeksToPos(x)); }} className="rounded-full border px-2.5 py-1 font-medium hover:border-primary">{l}</button>)}</div>
        </div>
        <div className="min-w-0 space-y-3">
          <Plot x={[0, maxW]} y={[0, 105]} xLabel={zoom === 'y1' ? 'age in weeks' : 'age in weeks (52 = 1 year)'} yLabel="living tumor, % of peak" xTicks={zoom === 'y1' ? [0, 10, 20, 30, 40, 50, 60] : [52, 104, 183, 313, 521]} yTicks={[0, 25, 50, 75, 100]} title={`Growth curve, age ${ageText(w)}`} h={220}>
            {(sx, sy) => <>
              {zoom === 'y1' && <><rect x={sx(5.5)} y={sy(105)} width={sx(7.5) - sx(5.5)} height={sy(0) - sy(105)} fill={RED} opacity={0.22} /><line x1={sx(21.7)} x2={sx(21.7)} y1={sy(105)} y2={sy(0)} stroke={AMBER} strokeDasharray="4 3" /><text x={sx(22.4)} y={sy(8)} fontSize={9} fill={AMBER}>usual first visit</text><text x={sx(8)} y={sy(98)} fontSize={9} fill={RED}>fastest</text></>}
              <path d={pathOf(curve(null), sx, sy)} fill="none" stroke={RED} strokeWidth={2.2} />
              {rx && <path d={pathOf(curve(start), sx, sy)} fill="none" stroke={GREEN} strokeWidth={2.2} strokeDasharray="6 3" />}
              {w <= maxW && <><circle cx={sx(w)} cy={sy(bulk(a))} r={4.5} fill={RED} stroke="#fff" />{rx && <rect x={sx(w) - 4} y={sy(bulk(b)) - 4} width={8} height={8} fill={GREEN} stroke="#fff" />}</>}
            </>}
          </Plot>
          <div className="flex flex-wrap items-center gap-3 text-xs"><span style={{ color: RED }}>● untreated</span><span style={{ color: GREEN }}>■ propranolol</span><span className="ml-auto"><Segmented value={zoom} onChange={setZoom} options={[{ v: 'y1', l: 'First year' }, { v: 'all', l: '10 years' }]} /></span></div>
          <Toggle label="Treat with propranolol" on={rx} onChange={setRx} />
          {rx && <Slider label="Start at week" value={start} min={5} max={40} onChange={setStart} hint={start < 5.5 ? 'before the fast growth' : start <= 8 ? 'during the fast growth' : start <= 21 ? 'late: most stretching is done' : 'after the growth phase'} />}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Size reached, untreated" value={`${Math.round(growthFraction(w, type) * 100)}%`} tone={RED} /><Stat label="Shrinking done, untreated" value={`${Math.round(involution(w / (YR / 12)) * 100)}%`} /><Stat label={rx ? `Size when treatment starts` : 'Fatty tissue or loose skin left'} value={rx ? `${Math.round(reached * 100)}%` : '1 in 2'} tone={rx ? GREEN : undefined} /><Stat label="Phase" value={<span className="text-base">{a.phase}</span>} /></div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Verdict tone={a.phase === 'growth' || a.phase === 'precursor' ? 'warn' : 'info'} title={`Untreated: ${a.phase}`}>{a.note}{a.done && ' 55% keep a lasting mark; a steep border raises the odds 3.4 times.'}</Verdict>
        {rx && <Verdict tone={reached > 0.7 ? 'warn' : 'ok'} title={reached > 0.7 ? `Week ${start}: ${Math.round(reached * 100)}% of the size is already there` : `Week ${start}: caught at ${Math.round(reached * 100)}%`}>{b.treated ? b.note : 'Not started yet.'} {reached > 0.7 ? 'The drug still shrinks it, but stretched skin stays.' : 'Little skin has been stretched, so little is left behind.'}</Verdict>}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">The curve is a model through three published points: fastest at 5.5 to 7.5 weeks, 80% of the size at 3 months, shrinking complete at a mean of 3.5 years. The response to propranolol is schematic.</p>
    </Frame>
  );
}

/* ───────────── 2. ih-risk ───────────── */
const IH0: IhIn = { site: 'nosetip', cm: 0.8, mm: 1, pattern: 'localized', count: 1, ulcer: false, stridor: false, weeks: 4, breast: false };
const IH_CASES: { l: string; v: IhIn }[] = [
  { l: 'Nose tip, 4 weeks', v: IH0 }, { l: 'Back, small', v: { ...IH0, site: 'upperBack', cm: 1, mm: 1, weeks: 8 } }, { l: 'Half the face', v: { ...IH0, site: 'forehead', cm: 8, pattern: 'segmental', weeks: 5 } },
  { l: 'Beard and noise', v: { ...IH0, site: 'chin', cm: 4, pattern: 'segmental', weeks: 9, stridor: true } }, { l: 'Lower back', v: { ...IH0, site: 'lowerBack', cm: 7, pattern: 'segmental', weeks: 6 } }, { l: 'Nine small ones', v: { ...IH0, site: 'abdomen', cm: 0.5, count: 9, weeks: 7 } },
];
const siteName = (s: string) => FACE_NAME[s] ?? REGION_NAME[s] ?? s;
const KIND = { airway: 'Airway', eye: 'Eye', feeding: 'Feeding', ulcer: 'Ulcer', syndrome: 'Syndrome', liver: 'Liver', scar: 'Scar' } as const;
function IhRisk() {
  const [i, setI] = useState<IhIn>(IH0); const [name, setName] = useState(IH_CASES[0].l); const set = (p: Partial<IhIn>) => { setI((q) => ({ ...q, ...p })); setName(''); };
  const o = ihRisk(i); const tone = o.tier === 'now' ? 'stop' : o.tier === 'high' ? 'warn' : 'ok'; const onFace = i.site in FACE_NAME;
  return (
    <Frame id="ih-risk" title="Who needs help, and by when?" sub="Tap the place on the face or body, then set size, type and number." src={['vb-aap19', 'vb-phace', 'vb-beard', 'vb-horii', 'vb-lumbar', 'vb-haggstrom']}>
      <Presets items={IH_CASES} on={name} onPick={(v, l) => { setI(v); setName(l); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-end gap-2">
          <FaceMap title={`Face chart: ${siteName(i.site)}`} marks={{ [i.site]: 0.9 }} chosen={[i.site]} onPick={(s) => set({ site: s, breast: false })} />
          <BodyMap title={`Infant body chart: ${siteName(i.site)}`} age="infant" marks={{ [i.site]: 0.9 }} chosen={[i.site]} onPick={(s) => set({ site: s, breast: false })} />
        </div><p className="mt-1 text-center text-sm font-medium">{siteName(i.site)}</p></div>
        <div className="min-w-0 space-y-3">
          <Slider label="Widest diameter" value={i.cm} min={0.5} max={12} step={0.5} unit=" cm" onChange={(v) => set({ cm: v })} />
          <Slider label="Thickness" value={i.mm} min={0} max={10} unit=" mm" onChange={(v) => set({ mm: v })} />
          <div className="grid grid-cols-2 gap-3"><Slider label="How many" value={i.count} min={1} max={15} onChange={(v) => set({ count: v })} /><Slider label="Age" value={i.weeks} min={1} max={40} unit=" wk" onChange={(v) => set({ weeks: v })} /></div>
          <Segmented value={i.pattern} onChange={(v) => set({ pattern: v })} options={[{ v: 'localized', l: 'From one point' }, { v: 'segmental', l: 'Segmental (a territory)' }]} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Ulcerated" on={i.ulcer} onChange={(v) => set({ ulcer: v })} /><Toggle label="Noisy breathing" on={i.stridor} onChange={(v) => set({ stridor: v })} /></div>
          {i.site === 'chest' && <Toggle label="A girl, over the breast bud" on={i.breast} onChange={(v) => set({ breast: v })} />}
        </div>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="space-y-2"><Verdict tone={tone} title={o.title}><b>Who:</b> {o.who}. <b>When:</b> {o.when}.</Verdict>
          {o.reasons.length > 0 ? <ul className="space-y-1.5 text-sm">{o.reasons.map((r, k) => <li key={`${r.kind}${k}`} className="flex gap-2"><span className="h-fit shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-xs font-bold">{KIND[r.kind]}</span><span>{r.text}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">No high-risk site, size, pattern or number{onFace ? ' on this part of the face' : ''}. Photograph it with a ruler and teach the parents what growth looks like.</p>}</div>
        <div><Head>Tests</Head>{o.tests.length ? <Bullets items={[...new Set(o.tests)]} /> : <p className="text-sm text-muted-foreground">None for the diagnosis. The eye, not the scan, makes it.</p>}</div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. propranolol-planner ───────────── */
const P0: PropIn = { gestation: 39, ageWeeks: 6, kg: 4.6, asthma: false, block: false, hr: 142, sbp: 78, phace: false, ulcer: false, poorFeeding: false, airway: false, conc: 'label', regimen: 'label', months: 6 };
const PROP_CASES: { l: string; v: PropIn }[] = [
  { l: 'Well, 6 weeks', v: P0 }, { l: 'Preterm twin', v: { ...P0, gestation: 31, ageWeeks: 11, kg: 3.1, conc: 'g4', regimen: 'two' } }, { l: 'PHACE', v: { ...P0, ageWeeks: 7, kg: 4.9, phace: true, conc: 'g4' } }, { l: 'Ulcer', v: { ...P0, ageWeeks: 16, kg: 6.4, ulcer: true, months: 9 } }, { l: 'Wheezer', v: { ...P0, ageWeeks: 30, kg: 8, asthma: true } },
];
function Syringe({ ml }: { ml: number }) {
  const max = ml <= 1 ? 1 : ml <= 3 ? 3 : ml <= 5 ? 5 : 10; const X = 30, W = 170; const x = X + (clamp(ml, 0, max) / max) * W; const n = max === 1 ? 10 : max === 3 ? 6 : max;
  return (
    <svg viewBox="0 0 290 62" className="h-auto w-full" role="img" aria-label={`Oral syringe of ${max} mL filled to ${ml} mL`}>
      <title>{`Oral syringe of ${max} mL filled to ${ml} mL`}</title>
      <path d={`M8,27 h16 v-5 h6 v18 h-6 v-5 h-16 Z`} fill="hsl(var(--muted))" stroke="currentColor" strokeWidth={0.8} />
      <rect x={X} y={16} width={W + 8} height={30} rx={3} fill="none" stroke="currentColor" strokeWidth={1.2} /><rect x={X} y={17} width={x - X} height={28} fill={BLUE} opacity={0.45} />
      <rect x={x} y={17} width={6} height={28} fill="currentColor" /><rect x={x + 6} y={27} width={Math.max(4, 262 - x)} height={8} fill="currentColor" opacity={0.35} /><rect x={266} y={18} width={5} height={26} fill="currentColor" opacity={0.6} />
      {Array.from({ length: n + 1 }, (_, k) => <g key={k}><line x1={X + (k / n) * W} x2={X + (k / n) * W} y1={46} y2={40} stroke="currentColor" strokeWidth={0.9} />{(n <= 6 || k % (n / 5) === 0) && <text x={X + (k / n) * W} y={57} fontSize={8} textAnchor="middle" fill="currentColor">{Number(((k / n) * max).toFixed(1))}</text>}</g>)}
      <text x={x} y={11} fontSize={11} fontWeight={700} textAnchor="middle" fill={BLUE}>{ml} mL</text>
    </svg>
  );
}
function PropranololPlanner() {
  const [p, setP] = useState<PropIn>(P0); const [name, setName] = useState(PROP_CASES[0].l); const [k, setK] = useState(0); const [h, setH] = useState({ eating: true, vomiting: false, wheeze: false, hr: 130, sleepy: false });
  const set = (q: Partial<PropIn>) => { setP((x) => ({ ...x, ...q })); setName(''); }; const o = propPlan(p); const st = o.steps[Math.min(k, o.steps.length - 1)]; const hold = holdDose(h); const no = o.stops.length > 0;
  const hours = st.n === 3 ? [7, 14, 21] : [8, 18]; const hx = (t: number) => 14 + ((t - 6) / 18) * 330;
  return (
    <Frame id="propranolol-planner" title="Propranolol, from the first dose to the last" sub="Steps in mg and mL for this baby and this bottle, then the question parents ask at 7 pm: do I give it?" src={['vb-hemangeol', 'vb-dosing', 'vb-phace', 'vb-ulcertx', 'vb-rebound', 'vb-generic', 'vb-monitor']}>
      <Presets items={PROP_CASES} on={name} onPick={(v, l) => { setP(v); setName(l); setK(0); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-3"><Slider label="Born at" value={p.gestation} min={24} max={41} unit=" wk" onChange={(v) => set({ gestation: v })} /><Slider label="Age now" value={p.ageWeeks} min={2} max={52} unit=" wk" onChange={(v) => set({ ageWeeks: v })} /></div>
          <Slider label="Weight" value={p.kg} min={1.5} max={12} step={0.1} unit=" kg" onChange={(v) => set({ kg: v })} hint={`${(p.kg * 2.205).toFixed(1)} lb; corrected age ${o.corrected} weeks`} />
          <div className="grid grid-cols-2 gap-3"><Slider label="Heart rate" value={p.hr} min={60} max={190} unit="/min" onChange={(v) => set({ hr: v })} /><Slider label="Systolic pressure" value={p.sbp} min={40} max={110} unit=" mmHg" onChange={(v) => set({ sbp: v })} /></div>
          <div className="grid grid-cols-2 gap-2"><Toggle label="Asthma, wheeze" on={p.asthma} onChange={(v) => set({ asthma: v })} /><Toggle label="Heart block or failure" on={p.block} onChange={(v) => set({ block: v })} /><Toggle label="PHACE suspected" on={p.phace} onChange={(v) => set({ phace: v })} /><Toggle label="Ulcerated" on={p.ulcer} onChange={(v) => set({ ulcer: v })} /><Toggle label="Feeds poorly" on={p.poorFeeding} onChange={(v) => set({ poorFeeding: v })} /><Toggle label="Airway or eye at stake" on={p.airway} onChange={(v) => set({ airway: v })} /></div>
          <Segmented label="Bottle, propranolol hydrochloride" value={p.conc} onChange={(v: ConcId) => set({ conc: v })} options={[{ v: 'label', l: 'Hemangeol 4.28 mg/mL' }, { v: 'g4', l: '20 mg/5 mL' }, { v: 'g8', l: '40 mg/5 mL' }]} />
          {!p.phace && !p.ulcer && <Segmented label="Steps" value={p.regimen} onChange={(v: Regimen) => set({ regimen: v })} options={[{ v: 'label', l: 'Label: 1.2, 2.2, 3.4' }, { v: 'two', l: 'AAP range: 1, then 2' }]} />}
          <Slider label="Planned length" value={p.months} min={3} max={14} unit=" months" onChange={(v) => set({ months: v })} />
        </div>
        <div className="min-w-0 space-y-3">
          {no ? <Verdict tone="stop" title="Do not start"><Bullets items={o.stops} /></Verdict> : <Verdict tone={o.cautions.length ? 'warn' : 'ok'} title={o.setting}>{o.cautions.length ? <Bullets items={o.cautions} /> : 'Feed first. Pulse and pressure before the dose, at 1 hour and at 2 hours.'}</Verdict>}
          <div className={cn('space-y-3', no && 'opacity-50')}>
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 pr-2">From</th><th className="pr-2">mg/kg/day</th><th className="pr-2">mg/kg each</th><th className="pr-2">times</th><th>each dose</th></tr></thead><tbody>
              {o.steps.map((s, i) => <tr key={s.when} className={cn('border-t', s === st && 'bg-primary/10')}><td className="py-1.5 pr-2"><button type="button" onClick={() => setK(i)} className="font-semibold underline decoration-dotted underline-offset-2">{s.when}</button></td><td className="pr-2 tabular-nums">{s.perDay}</td><td className="pr-2 tabular-nums">{s.perDose}</td><td className="pr-2">{s.n} a day</td><td className="font-semibold tabular-nums">{(s.ml * CONC[p.conc]).toFixed(1)} mg = {s.ml} mL</td></tr>)}
            </tbody></table></div>
            <Syringe ml={st.ml} />
            <p className="text-xs text-muted-foreground">{p.kg} kg x {st.perDose} mg/kg ÷ {CONC[p.conc]} mg/mL, rounded to 0.1 mL. Doses are the hydrochloride salt. Weigh and recalculate at every visit.</p>
            <svg viewBox="0 0 360 66" className="h-auto w-full" role="img" aria-label="Day plan with feeds, doses and checks"><title>{`Day plan: ${st.n} doses, each with a feed`}</title>
              <line x1={14} x2={344} y1={36} y2={36} stroke="currentColor" strokeOpacity={0.4} />{[6, 9, 12, 15, 18, 21, 24].map((t) => <text key={t} x={hx(t)} y={62} fontSize={9} textAnchor="middle" fill="currentColor" opacity={0.7}>{t}:00</text>)}
              {[7, 10, 13, 16, 19, 22].map((t) => <ellipse key={t} cx={hx(t)} cy={36} rx={9} ry={5} fill={GREEN} opacity={0.35} />)}{hours.map((t) => <g key={t}><rect x={hx(t) - 5} y={12} width={10} height={22} rx={3} fill={BLUE} /><text x={hx(t)} y={9} fontSize={9} textAnchor="middle" fill={BLUE}>dose</text></g>)}
              {[0, 1, 2].map((t) => <text key={t} x={hx(hours[0] + t)} y={49} fontSize={10} fontWeight={700} textAnchor="middle" fill={RED}>♥</text>)}
            </svg>
            <p className="text-xs text-muted-foreground">Green: feeds. Blue: doses{st.n === 2 ? ', at least 9 hours apart' : ''}. Hearts: pulse and pressure on the first day and after each big step.</p>
            <Verdict tone={o.stopAgeMonths < 9 ? 'warn' : 'info'} title={`Ends at about ${o.stopAgeMonths} months of age`}>{o.rebound}</Verdict>
          </div>
        </div>
      </div>
      <div className="mt-4 rounded-xl border p-3"><Head>7 pm: do I give this dose?</Head>
        <div className="mt-2 grid gap-2 sm:grid-cols-4"><Toggle label="Feeding as usual" on={h.eating} onChange={(v) => setH({ ...h, eating: v })} /><Toggle label="Vomiting" on={h.vomiting} onChange={(v) => setH({ ...h, vomiting: v })} /><Toggle label="Wheezing" on={h.wheeze} onChange={(v) => setH({ ...h, wheeze: v })} /><Toggle label="Limp, sweaty, hard to wake" on={h.sleepy} onChange={(v) => setH({ ...h, sleepy: v })} /></div>
        <div className="mt-2 grid items-center gap-3 sm:grid-cols-2"><Slider label="Heart rate" value={h.hr} min={60} max={180} unit="/min" onChange={(v) => setH({ ...h, hr: v })} /><Verdict tone={hold.tone} title={hold.title}>{hold.text}</Verdict></div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. sturge-weber-map ───────────── */
const mir = (d: string) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x: string, y: string) => `${240 - Number(x)},${y}`);
const HALF: [string, string][] = [
  ['fore', 'M106,96 L106,40 C78,40 54,54 44,82 C58,94 82,98 106,96 Z'],
  ['temp', 'M44,82 C38,96 35,108 34,122 L58,120 C56,108 58,98 64,93 C56,90 49,86 44,82 Z'],
  ['lid', 'M58,120 C62,108 88,106 98,118 L104,112 L106,96 C92,99 76,97 64,93 C58,100 57,110 58,120 Z'],
  ['cheek', 'M58,120 C66,130 88,130 98,120 L100,140 C92,150 94,160 104,164 L98,172 C86,176 78,184 74,196 C52,178 38,152 34,122 Z'],
  ['jaw', 'M74,196 C78,184 86,176 98,172 C94,178 95,186 104,192 L104,226 C92,222 82,212 74,196 Z'],
];
const PW_PATH: Record<PwZone, string> = {
  mid: 'M106,40 C115,38 125,38 134,40 L134,96 L106,96 Z', nose: 'M106,96 L134,96 L136,112 L142,120 L140,140 C148,150 146,160 136,164 L104,164 C94,160 92,150 100,140 L98,120 L104,112 Z', chin: 'M104,164 L136,164 L142,172 C146,178 145,186 136,192 L136,226 C126,230 114,230 104,226 L104,192 C95,186 94,178 98,172 Z',
  foreR: HALF[0][1], tempR: HALF[1][1], lidR: HALF[2][1], cheekR: HALF[3][1], jawR: HALF[4][1], foreL: mir(HALF[0][1]), tempL: mir(HALF[1][1]), lidL: mir(HALF[2][1]), cheekL: mir(HALF[3][1]), jawL: mir(HALF[4][1]),
};
const PW_CASES: { l: string; v: PwZone[] }[] = [
  { l: 'Upper lid and forehead', v: ['foreL', 'lidL'] }, { l: 'Cheek only', v: ['cheekR'] }, { l: 'Temple and cheek', v: ['tempR', 'cheekR'] }, { l: 'Half the face', v: ['foreR', 'tempR', 'lidR', 'cheekR', 'jawR'] }, { l: 'Both sides', v: ['foreR', 'mid', 'foreL', 'lidL', 'lidR'] }, { l: 'Nose only', v: ['nose'] },
];
const EMB_COL: Record<string, string> = { forehead: RED, frontonasal: AMBER, maxillary: BLUE, mandibular: GREEN, V1: RED, V2: BLUE, V3: GREEN };
const SWS_TIME: [string, string][] = [['Day 1 to 14', 'Eye exam with pressure'], ['By week 4', 'Neurology visit, seizure teaching'], ['By month 3', 'MRI with contrast (London); US: if symptoms'], ['Months 1 to 12', 'Laser every few weeks'], ['Years 1 to 3', 'Eyes again and again: most glaucoma shows'], ['Later', 'Learning, migraine, teeth and gums, laser top-ups']];
function SturgeWeberMap() {
  const T = useTone(); const t = TONES[T]; const [on, setOn] = useState<PwZone[]>(PW_CASES[0].v); const [name, setName] = useState(PW_CASES[0].l); const [view, setView] = useState<'none' | 'emb' | 'nerve'>('none'); const [n, setN] = useState(0);
  const o = pwRisk(on); const toggle = (z: PwZone) => { setOn((q) => (q.includes(z) ? q.filter((x) => x !== z) : [...q, z])); setName(''); };
  const eye = on.some((z) => ['lidR', 'lidL', 'foreR', 'foreL', 'tempR', 'tempL', 'mid'].includes(z)); const left = 0.8 * Math.pow(0.86, n); const stain = lesionColor(T, T > 2 ? 'violet' : 'red', left);
  const names = PW_ZONES.filter((z) => on.includes(z.id)).map((z) => z.name);
  return (
    <Frame id="sturge-weber-map" title="Paint the stain, read the risk" sub="Tap the zones of this infant face. The forehead decides. Left and right are the baby's own." src={['vb-waelchli', 'vb-pwb', 'vb-sws', 'vb-presym', 'vb-pdl']}>
      <Presets items={PW_CASES} on={name} onPick={(v, l) => { setOn(v); setName(l); }} />
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><ToneBar /><Segmented value={view} onChange={setView} options={[{ v: 'none', l: 'Skin' }, { v: 'emb', l: 'How the face forms' }, { v: 'nerve', l: 'Nerve map' }]} /></div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="min-w-0">
          <svg viewBox="0 0 240 250" className="mx-auto h-auto w-full max-w-[340px]" role="group" aria-label="Infant face chart with 13 zones">
            <title>{`Port-wine stain on: ${names.join(', ') || 'no zone'}`}</title>
            <path d="M34,104 C22,98 18,116 26,134 C30,142 36,140 38,134 Z M206,104 C218,98 222,116 214,134 C210,142 204,140 202,134 Z" fill={t.base} stroke={t.line} strokeWidth={0.8} />
            <path d="M34,122 C30,70 52,22 120,22 C188,22 210,70 206,122 C202,176 166,230 120,230 C74,230 38,176 34,122 Z" fill={t.base} stroke={t.line} strokeWidth={1} />
            {PW_ZONES.map((z) => { const p = on.includes(z.id); const tint = view === 'emb' ? EMB_COL[z.emb] : view === 'nerve' ? EMB_COL[z.v] : null;
              return <g key={z.id} {...pressable(() => toggle(z.id))} aria-pressed={p} aria-label={`${z.name}${p ? ', stained' : ''}`} className="cursor-pointer outline-none focus-visible:stroke-[3px]" stroke={p ? '#fff' : t.line} strokeWidth={p ? 0.9 : 0.5}><title>{z.name}</title><path d={PW_PATH[z.id]} fill={p ? stain : t.base} />{tint && <path d={PW_PATH[z.id]} fill={tint} opacity={0.28} pointerEvents="none" />}</g>; })}
            <g pointerEvents="none" fill="none" stroke={mix(t.line, '#000000', 0.4)} strokeWidth={1.5} strokeLinecap="round"><path d="M62,121 C70,128 88,128 97,121 M178,121 C170,128 152,128 143,121 M108,146 C112,151 116,148 120,149 C124,148 128,151 132,146 M102,178 C112,182 128,182 138,178 M60,103 C70,97 86,98 96,103 M180,103 C170,97 154,98 144,103" /></g>
            <path d="M58,120 L26,108 M182,120 L214,108" stroke="hsl(var(--primary))" strokeWidth={1.8} strokeDasharray="4 3" pointerEvents="none" />
            <text x={120} y={246} fontSize={9.5} textAnchor="middle" fill="currentColor">dashed: outer eye corner to top of ear</text>
          </svg>
          {view !== 'none' && <p className="text-xs text-muted-foreground">{view === 'emb' ? 'Red: forehead placode (risk). Amber: nose and philtrum. Blue: maxillary. Green: mandibular.' : 'Red V1, blue V2, green V3: the older rule. Compare the temples and the nose.'}</p>}
          <Slider label="Laser sessions" value={n} min={0} max={12} onChange={setN} hint={n === 0 ? 'Fades the painted stain. Schematic: mean 9.8 sessions in the infant series.' : 'In 197 infants: 26% cleared fully, 41% by 76 to 99%.'} />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={o.level === 'none' ? 'info' : o.level === 'low' ? 'ok' : 'stop'} title={o.level === 'none' ? 'No stain drawn' : `${o.level === 'low' ? 'Low risk' : o.level === 'bilateral' ? 'Highest risk' : 'High risk'}: ${o.pattern}`}>{o.text}</Verdict>
          <div className="flex items-center gap-3">
            <svg viewBox="0 0 170 120" className="h-auto w-2/5 min-w-[130px]" role="img" aria-label={o.brain.length ? `Brain surface at risk: ${o.brain.map((b) => (b === 'R' ? 'right' : 'left')).join(' and ')}` : 'Brain not at raised risk'}>
              <title>{o.brain.length ? `Brain at risk: ${o.brain.join(' and ')}` : 'Brain not at raised risk'}</title>
              {(['R', 'L'] as const).map((s) => <g key={s} transform={s === 'L' ? 'translate(170 0) scale(-1 1)' : undefined}><path d="M83,12 C50,6 22,30 20,62 C18,92 44,112 83,108 Z" fill={o.brain.includes(s) ? '#c9688a' : '#e6cfc9'} stroke="#8a5a5a" strokeWidth={1.2} /><path d="M80,30 q-18,-6 -30,8 t-24,14 M80,56 q-20,-8 -32,6 t-24,12 M80,84 q-14,-8 -28,4" fill="none" stroke="#8a5a5a" strokeWidth={1.2} />{o.brain.includes(s) && <path d="M76,72 q-12,6 -20,-2 t-22,8 M74,96 q-10,-8 -22,-2 t-14,-10 M46,92 l-6,8 M58,84 l4,12" fill="none" stroke="#6b0f2f" strokeWidth={2.2} strokeLinecap="round" />}</g>)}
              <text x={6} y={14} fontSize={10} fill="currentColor">R</text><text x={156} y={14} fontSize={10} fill="currentColor">L</text>
            </svg>
            <p className="min-w-0 text-sm">{o.brain.length ? <><b>Brain, {o.brain.map((b) => (b === 'R' ? 'right' : 'left')).join(' and ')} side:</b> extra vessels on the surface, usually at the back. Seizures show on the other side of the body.</> : <><b>Brain:</b> no raised risk from this pattern.</>} {eye && <><b>Eye:</b> glaucoma. Look for a large, cloudy, tearing eye.</>}</p>
          </div>
          {o.mismatch && <Verdict tone="warn" title="Where the nerve map misleads">{o.mismatch}</Verdict>}
          {o.tests.length > 0 && <div><Head>Do this</Head><Bullets items={o.tests} /></div>}
        </div>
      </div>
      {(o.level === 'high' || o.level === 'bilateral') && <ol className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3 lg:grid-cols-6">{SWS_TIME.map(([a, b]) => <li key={a} className="rounded-xl bg-muted/60 p-2"><span className="block text-xs font-bold" style={{ color: VIOLET }}>{a}</span>{b}</li>)}</ol>}
    </Frame>
  );
}

/* ───────────── 5. tumor-or-malformation ───────────── */
const V_CASES: { l: string; v: VIn }[] = [
  { l: 'New in week 3', v: { onset: 'weeks', growth: 'fast', feel: 'rubber', flow: 'fast' } }, { l: 'Blue, empties', v: { onset: 'birthfull', growth: 'withchild', feel: 'empties', flow: 'slow' } }, { l: 'Full size on day 1', v: { onset: 'birthfull', growth: 'shrinks', feel: 'warm', flow: 'fast' } }, { l: 'Hard and purple', v: { onset: 'weeks', growth: 'fast', feel: 'woody', flow: 'fast' } }, { l: 'Warm at puberty', v: { onset: 'birthflat', growth: 'steps', feel: 'warm', flow: 'fast' } }, { l: 'Neck, glows', v: { onset: 'birthfull', growth: 'withchild', feel: 'cyst', flow: 'none' } }, { l: 'Bleeding bead', v: { onset: 'later', growth: 'fast', feel: 'raw', flow: 'none' } },
];
const ovals: Lesion[] = scatter(7, 12, { x: 14, y: 12, w: 212, h: 118 }, 9, 16, 12).flatMap((p) => [{ k: 'macule', x: p.x, y: p.y, r: p.r + 5, hue: 'pale', s: 0.5, soft: true, seed: p.seed, aspect: 1.25 } as Lesion, { k: 'macule', x: p.x, y: p.y, r: p.r, hue: 'red', s: 0.42, irr: 0.15, seed: p.seed, aspect: 1.25 } as Lesion]);
/** Drawing of each vascular lesion; press 0 or 1 = a finger on it. */
function vArt(id: string, pressed: boolean): Lesion[] {
  const e = pressed ? 0.25 : 1; const c = { x: CX, y: CY };
  switch (id) {
    case 'ih': return ihLesions(ihState(13, 'superficial', null), 'superficial');
    case 'rich': return [{ k: 'macule', ...c, r: 60, hue: 'pale', s: 0.75, soft: true, seed: 4, aspect: 1.2 }, { k: 'nodule', ...c, r: 48, hue: 'violet', s: 0.42, irr: 0.1, seed: 5, aspect: 1.2 }, { k: 'vessels', ...c, r: 40, seed: 7 }, { k: 'vessels', x: CX + 18, y: CY - 10, r: 28, seed: 17 }];
    case 'khe': return [{ k: 'macule', ...c, r: 66, hue: 'violet', s: 0.4, soft: true, irr: 0.5, seed: 8, aspect: 1.3 }, { k: 'plaque', ...c, r: 46, hue: 'violet', s: 0.72, soft: true, irr: 0.45, seed: 9, aspect: 1.35 }, ...scatter(26, 19, { x: 30, y: 10, w: 180, h: 118 }, 1.2, 2.4, 4).map((p) => ({ k: 'purpura', x: p.x, y: p.y, r: p.r, s: 0.9, seed: p.seed }) as Lesion)];
    case 'pg': return [{ k: 'macule', ...c, r: 30, hue: 'red', s: 0.25, soft: true, seed: 3 }, { k: 'nodule', ...c, r: 19, hue: 'red', s: 0.98, irr: 0.18, seed: 6, scale: 'collarette' }, { k: 'crust', x: CX + 6, y: CY - 5, r: 5, hue: 'black', s: 0.7, seed: 8 }];
    case 'salmon': return [{ k: 'macule', x: CX - 8, y: CY - 8, r: 34, hue: 'red', s: 0.32 * e, soft: true, irr: 0.7, seed: 4, aspect: 0.8 }, { k: 'macule', x: CX + 16, y: CY + 16, r: 24, hue: 'red', s: 0.28 * e, soft: true, irr: 0.7, seed: 14 }];
    case 'pws': return [{ k: 'macule', x: CX - 40, y: CY, r: 78, hue: 'red', s: 0.62 * (pressed ? 0.45 : 1), irr: 0.28, seed: 21, aspect: 1 }];
    case 'cmavm': return ovals.map((l) => (l.hue === 'red' ? { ...l, s: (l.s ?? 0.4) * (pressed ? 0.5 : 1) } : l));
    case 'vm': return pressed ? [{ k: 'macule', ...c, r: 44, hue: 'blue', s: 0.18, soft: true, irr: 0.3, seed: 5, aspect: 1.3 }] : [{ k: 'nodule', ...c, r: 46, hue: 'blue', s: 0.5, soft: true, irr: 0.35, seed: 5, aspect: 1.3 }, { k: 'nodule', x: CX - 30, y: CY + 14, r: 15, hue: 'blue', s: 0.72, irr: 0.2, seed: 9 }, { k: 'nodule', x: CX + 26, y: CY - 14, r: 12, hue: 'blue', s: 0.72, irr: 0.2, seed: 12 }];
    case 'lm': return [{ k: 'nodule', ...c, r: 50, hue: 'skin', s: 0.6, soft: true, irr: 0.12, seed: 5, aspect: 1.25 }, ...scatter(24, 9, { x: 70, y: 32, w: 100, h: 78 }, 3, 6.5, 0.4).map((p, i) => ({ k: 'vesicle', x: p.x, y: p.y, r: p.r, hue: i % 5 === 0 ? 'violet' : undefined, seed: p.seed }) as Lesion)];
    default: return [{ k: 'macule', ...c, r: 58, hue: 'red', s: 0.45, soft: true, irr: 0.35, seed: 6, aspect: 1.25 }, { k: 'nodule', ...c, r: 34, hue: 'red', s: 0.4, soft: true, irr: 0.2, seed: 7, aspect: 1.3 }, { k: 'vessels', ...c, r: 48, seed: 5, hue: 'violet' }];
  }
}
function Doppler({ flow }: { flow: VFlow }) {
  const pts = Array.from({ length: 181 }, (_, i) => { const x = i / 180; const ph = (x * 5) % 1; const y = flow === 'fast' ? 22 + 34 * (ph < 0.14 ? ph / 0.14 : Math.exp(-(ph - 0.14) * 3.2)) : flow === 'slow' ? 11 + 3 * Math.sin(x * 9) + 1.5 * Math.sin(x * 41) : 1.2 * Math.abs(Math.sin(x * 60)); return `${(24 + x * 206).toFixed(1)},${(66 - y).toFixed(1)}`; });
  const text = flow === 'fast' ? 'Fast flow: arterial beats, high between them' : flow === 'slow' ? 'Slow flow: a low venous hum' : 'No flow signal';
  return <svg viewBox="0 0 240 78" className="h-auto w-full rounded-xl" role="img" aria-label={text}><title>{text}</title><rect width={240} height={78} fill="#07121c" /><line x1={24} x2={230} y1={66} y2={66} stroke="#54708a" /><path d={`M24,66 L${pts.join(' L')} L230,66 Z`} fill={flow === 'fast' ? '#ff8a5c' : '#6fb4ff'} opacity={0.8} /><text x={26} y={11} fontSize={9} fill="#cfe3f5">{text}</text></svg>;
}
function TumorOrMalformation() {
  const [i, setI] = useState<VIn>(V_CASES[0].v); const [name, setName] = useState(V_CASES[0].l); const [press, setPress] = useState(false); const [sel, setSel] = useState<string | null>(null);
  const set = (p: Partial<VIn>) => { setI((q) => ({ ...q, ...p })); setName(''); setSel(null); }; const rank = rankV(i).slice(0, 4); const cur = rank.find((r) => r.d.id === sel) ?? rank[0]; const d = cur.d; const pale = ['salmon', 'pws', 'cmavm', 'vm'].includes(d.id);
  const H4: [keyof typeof cur.hit, string][] = [['onset', 'start'], ['growth', 'growth'], ['feel', 'feel'], ['flow', 'flow']];
  return (
    <Frame id="tumor-or-malformation" title="Tumor or malformation?" sub="Four bedside findings name most vascular marks." src={['vb-issva', 'vb-rich', 'vb-vm', 'vb-avm', 'vb-lm', 'vb-kmp', 'vb-cmavm']}>
      <Presets items={V_CASES} on={name} onPick={(v, l) => { setI(v); setName(l); setSel(null); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented<VOnset> label="1. When was it first seen?" value={i.onset} onChange={(v) => set({ onset: v })} options={[{ v: 'birthfull', l: 'Birth, a lump' }, { v: 'birthflat', l: 'Birth, flat' }, { v: 'weeks', l: 'First weeks' }, { v: 'later', l: 'Later' }]} />
          <Segmented<VGrowth> label="2. How did it change?" value={i.growth} onChange={(v) => set({ growth: v })} options={[{ v: 'fast', l: 'Fast growth' }, { v: 'withchild', l: 'With the child' }, { v: 'shrinks', l: 'Shrinks, fades' }, { v: 'steps', l: 'In steps' }]} />
          <Segmented<VFeel> label="3. What do your fingers feel?" value={i.feel} onChange={(v) => set({ feel: v })} options={[{ v: 'flat', l: 'Flat' }, { v: 'rubber', l: 'Rubbery' }, { v: 'empties', l: 'Empties' }, { v: 'cyst', l: 'Cystic' }, { v: 'warm', l: 'Warm, thrill' }, { v: 'woody', l: 'Woody' }, { v: 'raw', l: 'Raw, bleeds' }]} />
          <Segmented<VFlow> label="4. Doppler" value={i.flow} onChange={(v) => set({ flow: v })} options={[{ v: 'none', l: 'Silent' }, { v: 'slow', l: 'Slow' }, { v: 'fast', l: 'Fast' }]} />
          <Doppler flow={i.flow} />
        </div>
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={vArt(d.id, press)} title={`${d.name}${press ? ', pressed with a glass' : ''}`} mm={60} />
          <Toggle label="Press with a glass" hint={press ? (d.id === 'vm' ? 'It empties and refills when you let go.' : pale ? 'It pales: the blood is still in vessels.' : 'Little change.') : 'Does it pale or empty?'} on={press} onChange={setPress} />
          <div className="grid grid-cols-2 gap-1.5">{rank.map((r, k) => <button key={r.d.id} type="button" aria-pressed={d.id === r.d.id} onClick={() => setSel(r.d.id)} className={cn('rounded-xl border p-2 text-left text-sm transition', d.id === r.d.id && 'border-primary bg-primary/10')}><span className="font-semibold">{k + 1}. {r.d.name}</span><span className="mt-1 block h-1.5 overflow-hidden rounded bg-muted"><span className="block h-full rounded" style={{ width: `${(r.score / 9) * 100}%`, background: r.d.group === 'tumor' ? RED : BLUE }} /></span><span className="text-xs text-muted-foreground">{H4.map(([f, l]) => `${r.hit[f] ? '✓' : '–'} ${l}`).join('  ')}</span></button>)}</div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={d.id === 'khe' || d.id === 'avm' ? 'stop' : d.group === 'tumor' ? 'warn' : 'info'} title={`${d.name}: ${d.group === 'tumor' ? 'vascular tumor' : 'malformation'}`}><p>{d.clue}</p><p className="mt-1"><b>Next:</b> {d.next}</p><p className="mt-1"><b>Gene:</b> {d.gene}.</p></Verdict></div>
    </Frame>
  );
}

/* ───────────── 6. syndrome-links ───────────── */
interface Syn { mark: string; plus: string; name: string; gene: string; scan: string; text: string; tone: 'stop' | 'warn' | 'info' }
const SYN_MARKS: { id: string; l: string; art: string }[] = [{ id: 'ih', l: 'Infantile hemangioma, large or many', art: 'ih' }, { id: 'pws', l: 'Port-wine stain', art: 'pws' }, { id: 'ovals', l: 'Small pink ovals, many', art: 'cmavm' }, { id: 'vm', l: 'Blue, soft lumps', art: 'vm' }, { id: 'tel', l: 'Pinpoint red dots', art: 'tel' }];
const SYNS: Syn[] = [
  { mark: 'ih', plus: 'Over 5 cm on face or scalp', name: 'PHACE', gene: 'none found', scan: 'MRI and MRA of head, neck and arch; echo; eye exam', text: '31% of infants with a facial one of 22 cm² or more. Look at the brain arteries before propranolol.', tone: 'stop' },
  { mark: 'ih', plus: 'Large, on the lower back', name: 'LUMBAR', gene: 'none found', scan: 'Spine MRI, kidney and bladder ultrasound', text: 'Tethered cord, urogenital, anorectal and kidney defects lie under a segmental lower-body hemangioma.', tone: 'stop' },
  { mark: 'ih', plus: 'Five or more on the skin', name: 'Multifocal hemangiomas with liver disease', gene: 'none found', scan: 'Liver ultrasound; TSH, free T4 if positive', text: '16% had liver lesions in the US study. Rare but serious: heart failure, consumptive hypothyroidism.', tone: 'warn' },
  { mark: 'pws', plus: 'On the forehead or upper lid', name: 'Sturge-Weber syndrome', gene: 'GNAQ, GNA11 (mosaic)', scan: 'Eye pressure now; brain MRI by 3 months or with symptoms', text: 'Seizures in the first year, glaucoma early. Neurology before the first seizure.', tone: 'stop' },
  { mark: 'pws', plus: 'On a long, thick limb, cool', name: 'Klippel-Trenaunay syndrome', gene: 'PIK3CA (mosaic)', scan: 'Doppler, MRI of the limb, leg lengths', text: 'Slow flow: capillary, venous and lymphatic. Clots, bleeding, leg-length gap.', tone: 'warn' },
  { mark: 'pws', plus: 'On a long, thick limb, warm', name: 'Parkes Weber syndrome', gene: 'RASA1', scan: 'Doppler, MRA, echocardiogram', text: 'Fast flow through many small shunts. The heart can fail.', tone: 'stop' },
  { mark: 'pws', plus: 'With slate-gray patches', name: 'Phakomatosis pigmentovascularis', gene: 'GNAQ, GNA11 (mosaic)', scan: 'Eye exam with pressure; neurology if the forehead is involved', text: 'Port-wine stain with dermal melanocytosis from one early mutation.', tone: 'warn' },
  { mark: 'pws', plus: 'With fatty truncal overgrowth', name: 'CLOVES, PIK3CA-related overgrowth', gene: 'PIK3CA (mosaic)', scan: 'MRI of trunk and spine, Doppler', text: 'Fatty mass, epidermal nevus, wide feet, scoliosis. Severe disease from age 2: alpelisib (accelerated approval).', tone: 'warn' },
  { mark: 'ovals', plus: 'A parent has them too', name: 'CM-AVM', gene: 'RASA1 or EPHB4', scan: 'Gene test; brain and spine MRI by specialist plan', text: 'Fast-flow lesion in 24% (RASA1) or 18% (EPHB4). Several new spots a year.', tone: 'stop' },
  { mark: 'vm', plus: 'Iron-deficiency anemia, dark stools', name: 'Blue rubber bleb nevus syndrome', gene: 'TEK (mosaic)', scan: 'Stool blood, iron, endoscopy of the whole gut', text: 'Soft blue blebs on skin and gut. The gut ones bleed. Sirolimus is a newer option, known from small series.', tone: 'warn' },
  { mark: 'vm', plus: 'Several relatives have them', name: 'Familial venous malformations', gene: 'TEK, or glomulin if tender and pebbly', scan: 'Ultrasound; D-dimer if large', text: 'Skin and mouth, dominant. Glomuvenous ones look like blue cobblestones and are tender.', tone: 'info' },
  { mark: 'vm', plus: 'Bone lumps in hands and feet', name: 'Maffucci syndrome', gene: 'IDH1, IDH2 (mosaic)', scan: 'Bone films, MRI of any growing lump', text: 'Enchondromas can turn into chondrosarcoma: lifelong follow-up.', tone: 'stop' },
  { mark: 'tel', plus: 'On lips and fingertips, nosebleeds', name: 'Hereditary hemorrhagic telangiectasia', gene: 'ENG, ACVRL1, SMAD4, GDF2', scan: 'Brain MRI at diagnosis, contrast (bubble) echocardiogram for the lungs', text: 'Three of four: nosebleeds, telangiectasia, organ AVM, first-degree relative.', tone: 'stop' },
  { mark: 'tel', plus: 'Unsteady gait, infections', name: 'Ataxia-telangiectasia', gene: 'ATM', scan: 'Alpha-fetoprotein (high), IgA; spare radiation', text: 'Vessels on the white of the eye and the ears appear around 4 to 6 years, after the ataxia.', tone: 'stop' },
];
const telDots: Lesion[] = scatter(24, 33, { x: 14, y: 10, w: 212, h: 120 }, 2, 4, 8).map((p) => ({ k: 'papule', x: p.x, y: p.y, r: p.r, hue: 'red', s: 0.95, irr: 0.2, seed: p.seed }));
function SyndromeLinks() {
  const [mark, setMark] = useState('pws'); const [plus, setPlus] = useState<string | null>(null); const [seen, setSeen] = useState<string[]>([]); const list = SYNS.filter((s) => s.mark === mark); const cur = list.find((s) => s.plus === plus); const art = SYN_MARKS.find((m) => m.id === mark)?.art ?? 'pws';
  return (
    <Frame id="syndrome-links" title="One mark plus one finding" sub="Pick the mark, add what else you see, and say the syndrome aloud before you tap." src={['vb-issva', 'vb-kts', 'vb-alpelisib', 'vb-cmavm', 'vb-phace', 'vb-lumbar', 'vb-hht', 'vb-at', 'vb-maffucci', 'vb-brbn']}>
      <ToneBar className="mb-3" />
      <div className="flex flex-wrap gap-1.5">{SYN_MARKS.map((m) => <button key={m.id} type="button" aria-pressed={mark === m.id} onClick={() => { setMark(m.id); setPlus(null); }} className={cn('rounded-xl border px-3 py-1.5 text-sm font-medium transition hover:border-primary', mark === m.id && 'border-primary bg-primary/10')}>{m.l}</button>)}</div>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <SkinPatch lesions={art === 'tel' ? telDots : vArt(art, false)} title={SYN_MARKS.find((m) => m.id === mark)?.l ?? 'vascular mark'} mm={art === 'tel' ? 40 : 60} />
        <div className="min-w-0"><Head>Plus one more finding</Head><div className="mt-1 grid gap-1.5">{list.map((s) => <button key={s.plus} type="button" aria-pressed={plus === s.plus} onClick={() => { setPlus(s.plus); setSeen((q) => (q.includes(s.name) ? q : [...q, s.name])); }} className={cn('rounded-xl border p-2 text-left text-sm transition hover:border-primary', plus === s.plus && 'border-primary bg-primary/10')}>{s.plus}{seen.includes(s.name) && <span className="float-right text-xs text-muted-foreground">{s.name}</span>}</button>)}</div></div>
      </div>
      <div className="mt-3">{cur ? <Verdict tone={cur.tone} title={cur.name}><p>{cur.text}</p><p className="mt-1"><b>Gene:</b> {cur.gene}. <b>Look:</b> {cur.scan}.</p></Verdict> : <Verdict tone="info" title="Which syndrome?">Tap a finding to check your answer. {seen.length} of {SYNS.length} found.</Verdict>}</div>
    </Frame>
  );
}

/* ───────────── 7. lump-finder ───────────── */
const L0: LumpIn = { color: 'blue', firm: 'hard', site: 'face', months: 60, speed: 'slow', fix: 'skin', cm: 1 };
const L_CASES: { l: string; v: LumpIn }[] = [
  { l: 'Rock on the cheek', v: L0 }, { l: 'Outer brow since birth', v: { color: 'skin', firm: 'firm', site: 'brow', months: 9, speed: 'stable', fix: 'deep', cm: 1 } }, { l: 'Orange dome', v: { color: 'yellow', firm: 'firm', site: 'trunk', months: 10, speed: 'slow', fix: 'skin', cm: 0.5 } },
  { l: 'Bleeds and bleeds', v: { color: 'red', firm: 'soft', site: 'digit', months: 72, speed: 'weeks', fix: 'skin', cm: 0.5 } }, { l: 'Deep, fast, painless', v: { color: 'skin', firm: 'firm', site: 'limb', months: 40, speed: 'weeks', fix: 'deep', cm: 5 } }, { l: 'Blue nodules, infant', v: { color: 'blue', firm: 'hard', site: 'trunk', months: 5, speed: 'weeks', fix: 'free', cm: 1.5 } },
];
const C = { x: CX, y: CY };
const LUMP_ART: Record<string, { l: Lesion[]; mm: number }> = {
  pilo: { mm: 30, l: [{ k: 'nodule', ...C, r: 38, hue: 'blue', s: 0.36, irr: 0.55, seed: 12, aspect: 1.15 }, { k: 'macule', x: CX - 12, y: CY - 8, r: 9, hue: 'pale', s: 0.7, irr: 0.6, seed: 4 }, { k: 'macule', x: CX + 14, y: CY + 8, r: 6, hue: 'pale', s: 0.6, irr: 0.6, seed: 7 }] },
  dermoid: { mm: 30, l: [{ k: 'nodule', ...C, r: 44, hue: 'skin', s: 0.6, irr: 0.05, seed: 3, soft: true }, ...Array.from({ length: 9 }, (_, i) => ({ k: 'hair', x: 128 + i * 11, y: 24 + i * 1.5, r: 16, rot: -20, seed: i }) as Lesion)] },
  epi: { mm: 30, l: [{ k: 'nodule', ...C, r: 38, hue: 'yellow', s: 0.14, irr: 0.06, seed: 3 }, { k: 'open', x: CX, y: CY - 2, r: 5, seed: 2 }] },
  jxg: { mm: 20, l: [{ k: 'nodule', ...C, r: 34, hue: 'orange', s: 0.72, irr: 0.07, seed: 5 }, { k: 'macule', ...C, r: 20, hue: 'yellow', s: 0.55, soft: true, seed: 6 }, { k: 'vessels', ...C, r: 30, seed: 8 }] },
  masto: { mm: 50, l: [{ k: 'plaque', ...C, r: 42, hue: 'brown', s: 0.38, irr: 0.12, seed: 9, aspect: 1.25 }, { k: 'macule', ...C, r: 26, hue: 'yellow', s: 0.25, soft: true, seed: 3 }] },
  pg: { mm: 20, l: vArt('pg', false) },
  spitz: { mm: 20, l: [{ k: 'nodule', ...C, r: 33, hue: 'red', s: 0.5, irr: 0.05, seed: 7 }, { k: 'macule', ...C, r: 20, hue: 'brown', s: 0.18, soft: true, seed: 2 }] },
  idf: { mm: 24, l: [{ k: 'nodule', ...C, r: 36, hue: 'red', s: 0.22, irr: 0.06, seed: 4, aspect: 1.1 }] },
  ih: { mm: 60, l: [{ k: 'nodule', ...C, r: 50, hue: 'blue', s: 0.42, soft: true, irr: 0.12, seed: 3, aspect: 1.15 }, { k: 'vessels', ...C, r: 30, seed: 6 }] },
  lipoma: { mm: 80, l: [{ k: 'nodule', ...C, r: 50, hue: 'skin', s: 0.6, soft: true, irr: 0.25, seed: 11, aspect: 1.2 }] },
  ctn: { mm: 80, l: [{ k: 'plaque', ...C, r: 52, hue: 'yellow', s: 0.14, soft: true, irr: 0.35, seed: 5, aspect: 1.5 }, ...scatter(46, 13, { x: 48, y: 26, w: 144, h: 90 }, 3.5, 7, 0.5).map((p) => ({ k: 'papule', x: p.x, y: p.y, r: p.r, hue: 'yellow', s: 0.16, irr: 0.2, seed: p.seed, aspect: 1.3 }) as Lesion)] },
  myofibro: { mm: 40, l: [{ k: 'nodule', ...C, r: 42, hue: 'violet', s: 0.4, irr: 0.15, seed: 8 }, { k: 'vessels', ...C, r: 36, seed: 4 }] },
  sarcoma: { mm: 100, l: [{ k: 'nodule', ...C, r: 60, hue: 'skin', s: 0.8, soft: true, irr: 0.3, seed: 6, aspect: 1.35 }, { k: 'vessels', x: CX + 24, y: CY - 14, r: 34, hue: 'blue', seed: 5 }] },
  neuro: { mm: 60, l: [{ k: 'nodule', x: 74, y: 52, r: 24, hue: 'blue', s: 0.5, irr: 0.1, seed: 4 }, { k: 'nodule', x: 156, y: 84, r: 30, hue: 'blue', s: 0.5, irr: 0.12, seed: 8 }, { k: 'nodule', x: 186, y: 32, r: 15, hue: 'blue', s: 0.5, irr: 0.1, seed: 14 }] },
};
/** Where each lump sits: center depth, half width, half height, fill. */
const DEPTH: Record<string, [number, number, number, string]> = { pilo: [74, 34, 22, '#8fa3b8'], dermoid: [104, 32, 22, '#efe0b4'], epi: [70, 32, 24, '#f4eedb'], jxg: [48, 30, 18, '#e0a24a'], masto: [56, 50, 13, '#b98fc0'], pg: [22, 17, 17, '#c9343f'], spitz: [46, 30, 15, '#a86f8a'], idf: [58, 32, 22, '#e9b4ae'], ih: [88, 40, 26, '#a3304a'], lipoma: [106, 50, 17, '#f7dd86'], ctn: [66, 66, 15, '#e7b4a0'], myofibro: [84, 36, 24, '#9c6a9a'], sarcoma: [124, 58, 30, '#8c5570'], neuro: [98, 32, 22, '#5c6fa6'] };
function LumpSide({ id, name }: { id: string; name: string }) {
  const T = useTone(); const t = TONES[T]; const [cy, rx, ry, fill] = DEPTH[id] ?? DEPTH.pilo; const lift = clamp(47 - (cy - ry), 2, 36) * (id === 'pg' ? 0 : 1) + (cy > 90 ? 6 : 0);
  const top = (x: number) => 38 - lift * Math.exp(-(((x - 120) / (rx * 1.05)) ** 2)); const pts = Array.from({ length: 49 }, (_, i) => i * 5);
  return (
    <svg viewBox="0 0 240 160" className="h-auto w-full rounded-xl" role="img" aria-label={`${name} from the side`}>
      <title>{`${name} from the side, with skin, fat, muscle and its depth`}</title>
      <rect width={240} height={160} fill="hsl(var(--muted))" /><path d={`M${pts.map((x) => `${x},${top(x).toFixed(1)}`).join(' L')} L240,160 L0,160 Z`} fill="#f1c9cb" /><rect y={88} width={240} height={36} fill="#f8e6b6" /><rect y={124} width={240} height={36} fill="#b86a62" /><path d="M0,124 H240" stroke="#fff" strokeWidth={2.4} />{[134, 144, 154].map((y) => <path key={y} d={`M0,${y} q60,-5 120,0 t120,0`} stroke="#8f4a45" strokeWidth={1} fill="none" />)}
      <path d={`M${pts.map((x) => `${x},${top(x).toFixed(1)}`).join(' L')} L${[...pts].reverse().map((x) => `${x},${(top(x) + 7).toFixed(1)}`).join(' L')} Z`} fill={mix('#d9a0b4', t.base, 0.55)} stroke={t.line} strokeWidth={0.8} />
      <ellipse cx={120} cy={cy} rx={rx} ry={ry} fill={fill} stroke="#4a2a30" strokeWidth={1} />
      {id === 'pilo' && [0, 1, 2, 3, 4].map((k) => <rect key={k} x={98 + k * 9} y={cy - 10 + (k % 2) * 12} width={6} height={5} fill="#fff" stroke="#5a6a7a" strokeWidth={0.5} transform={`rotate(${k * 21} ${98 + k * 9} ${cy})`} />)}{id === 'epi' && <path d={`M120,${cy - ry} L120,${top(120).toFixed(1)}`} stroke="#4a2a30" strokeWidth={3} />}{id === 'dermoid' && <path d="M106,108 q8,-14 18,-4 M112,112 q10,4 20,-8" stroke="#2a130c" strokeWidth={1.4} fill="none" />}{id === 'pg' && <path d="M113,36 h14 v8 h-14 Z" fill="#c9343f" />}
      <g fontSize={9} fill="#4a2028"><text x={5} y={74}>dermis</text><text x={5} y={104}>fat</text><text x={5} y={150} fill="#fff">muscle or bone</text></g>
    </svg>
  );
}
function LumpFinder() {
  const [i, setI] = useState<LumpIn>(L0); const [name, setName] = useState(L_CASES[0].l); const [sel, setSel] = useState<string | null>(null); const set = (p: Partial<LumpIn>) => { setI((q) => ({ ...q, ...p })); setName(''); setSel(null); };
  const { list, flags } = rankLumps(i); const top = list.slice(0, 5); const cur: Lump = LUMPS.find((l) => l.id === sel) ?? top[0].l; const art = LUMP_ART[cur.id] ?? LUMP_ART.pilo; const best = Math.max(1, top[0].score);
  return (
    <Frame id="lump-finder" title="What is this lump?" sub="Enter what you see and feel. The list is ranked; the drawing shows surface and depth. Red flags outrank everything." src={['vb-pilo', 'vb-dermoid', 'vb-jxg', 'vb-pg91', 'vb-spitz', 'vb-idf', 'vb-stm', 'vb-sarcoma', 'vb-neurobl', 'vb-myofib']}>
      <Presets items={L_CASES} on={name} onPick={(v, l) => { setI(v); setName(l); setSel(null); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented<LColor> label="Color" value={i.color} onChange={(v) => set({ color: v })} options={[{ v: 'skin', l: 'Skin' }, { v: 'blue', l: 'Blue' }, { v: 'yellow', l: 'Yellow' }, { v: 'red', l: 'Red' }, { v: 'brown', l: 'Brown' }]} />
          <Segmented<LFirm> label="Feel" value={i.firm} onChange={(v) => set({ firm: v })} options={[{ v: 'hard', l: 'Rock-hard' }, { v: 'firm', l: 'Firm' }, { v: 'soft', l: 'Soft' }]} />
          <Segmented<LFix> label="Moves" value={i.fix} onChange={(v) => set({ fix: v })} options={[{ v: 'skin', l: 'With the skin' }, { v: 'free', l: 'Under the skin' }, { v: 'deep', l: 'Fixed below' }]} />
          <Segmented<LSite> label="Place" value={i.site} onChange={(v) => set({ site: v })} options={[{ v: 'brow', l: 'Outer brow' }, { v: 'midline', l: 'Midline' }, { v: 'scalp', l: 'Scalp' }, { v: 'face', l: 'Face' }, { v: 'neck', l: 'Neck' }, { v: 'trunk', l: 'Trunk' }, { v: 'limb', l: 'Limb' }, { v: 'digit', l: 'Finger, toe' }]} />
          <Segmented<LSpeed> label="Speed" value={i.speed} onChange={(v) => set({ speed: v })} options={[{ v: 'stable', l: 'Same size' }, { v: 'slow', l: 'Months' }, { v: 'weeks', l: 'Weeks' }]} />
          <div className="grid grid-cols-2 gap-3"><Slider label="Age" value={i.months} min={0} max={204} step={i.months < 24 ? 1 : 12} unit=" mo" onChange={(v) => set({ months: clamp(v, 0, 204) })} hint={i.months >= 24 ? `${(i.months / 12).toFixed(0)} years` : undefined} /><Slider label="Size" value={i.cm} min={0.5} max={10} step={0.5} unit=" cm" onChange={(v) => set({ cm: v })} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          {flags.length > 0 ? <Verdict tone="stop" title="Red flag: image before anything else">{flags.join('; ')}. MRI and a planned biopsy at a cancer center, whatever the list says.</Verdict> : i.site === 'midline' || i.site === 'scalp' ? <Verdict tone="warn" title="Midline or scalp: image before surgery">A dermoid here can reach the skull. No needle, no punch.</Verdict> : <Verdict tone="ok" title="No red flag entered">Measure again in 4 to 6 weeks if you leave it.</Verdict>}
          <div className="space-y-1.5" aria-live="polite">{top.map((r, k) => <button key={r.l.id} type="button" aria-pressed={cur.id === r.l.id} onClick={() => setSel(r.l.id)} className={cn('block w-full rounded-xl border p-2 text-left text-sm transition', cur.id === r.l.id && 'border-primary bg-primary/10')}><span className="flex justify-between gap-2"><b>{k + 1}. {r.l.name}</b>{r.l.danger && <span className="text-xs font-bold" style={{ color: RED }}>dangerous</span>}</span><span className="mt-1 block h-1.5 overflow-hidden rounded bg-muted"><span className="block h-full rounded" style={{ width: `${clamp((r.score / best) * 100, 0, 100)}%`, background: r.l.danger ? RED : GREEN }} /></span><span className="text-xs text-muted-foreground">fits: {r.hits.join(', ') || 'nothing'}</span></button>)}</div>
        </div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)]"><SkinPatch lesions={art.l} title={`${cur.name}: surface`} mm={art.mm} /><LumpSide id={cur.id} name={cur.name} /><Verdict tone={cur.danger ? 'stop' : 'info'} title={cur.name}><p>{cur.clue}</p><p className="mt-1"><b>Do:</b> {cur.todo}</p><p className="mt-1 text-xs"><b>Microscope:</b> {cur.histo}.</p></Verdict></div>
    </Frame>
  );
}

/* ───────────── 8. darier-lab ───────────── */
const RUBS = [
  { id: 'masto', l: 'Tan plaque', name: 'Mastocytoma', mast: true, hue: 'brown', s: 0.4, k: 'plaque' }, { id: 'jxg', l: 'Orange dome', name: 'Juvenile xanthogranuloma', mast: false, hue: 'orange', s: 0.7, k: 'nodule' }, { id: 'cal', l: 'Flat brown spot', name: 'Café-au-lait macule', mast: false, hue: 'brown', s: 0.36, k: 'macule' },
] as const;
const TRIG: { l: string; w: number; t: string }[] = [
  { l: 'Rubbing, towels, tight clothes', w: 0.95, t: 'the Darier sign itself' }, { l: 'Heat, hot bath, sudden cold', w: 0.8, t: 'commonest reports by families' }, { l: 'Ibuprofen and other NSAIDs', w: 0.25, t: '91% of 87 children tolerated them' }, { l: 'Opioids, muscle relaxants', w: 0.2, t: 'reactions rare; warn the anesthetist' }, { l: 'Vaccines', w: 0.12, t: 'give on schedule' }, { l: 'Acetaminophen', w: 0.03, t: 'tolerated by all 87' },
];
const M_CASES: { l: string; v: MastoIn }[] = [{ l: 'One plaque', v: { extent: 'one', tryptase: 4, anaphylaxis: false, organ: false, ageYears: 1, kg: 9 } }, { l: 'Many spots', v: { extent: 'many', tryptase: 9, anaphylaxis: false, organ: false, ageYears: 2, kg: 12 } }, { l: 'Doughy, blisters', v: { extent: 'diffuse', tryptase: 48, anaphylaxis: false, organ: false, ageYears: 1, kg: 8 } }, { l: 'Big spleen', v: { extent: 'many', tryptase: 60, anaphylaxis: false, organ: true, ageYears: 6, kg: 21 } }];
function DarierLab() {
  const T = useTone(); const [id, setId] = useState<(typeof RUBS)[number]['id']>('masto'); const [n, setN] = useState(0); const [min, setMin] = useState(5); const [m, setM] = useState<MastoIn>(M_CASES[1].v); const [mName, setMName] = useState(M_CASES[1].l); const inside = useRef(false); const down = useRef(false);
  const L = RUBS.find((x) => x.id === id) ?? RUBS[0]; const h = whealHeight(n, min, L.mast); const rubbed = n > 0; const stroke = () => setN((q) => Math.min(10, q + 1)); const plan = mastoPlan(m); const set = (p: Partial<MastoIn>) => { setM((q) => ({ ...q, ...p })); setMName(''); };
  const lesions: Lesion[] = [...(h > 0.08 ? [{ k: 'macule', ...C, r: 44 + 26 * h, hue: 'red', s: 0.55 * h, soft: true, irr: 0.35, seed: 5, aspect: 1.25 } as Lesion] : []), ...(rubbed && h <= 0.08 ? [{ k: 'macule', ...C, r: 46, hue: 'red', s: 0.18 * clamp(1 - min / 15, 0, 1), soft: true, seed: 6, aspect: 1.2 } as Lesion] : []), { k: h > 0.3 ? 'nodule' : L.k, ...C, r: 38 + 9 * h, hue: L.hue, s: L.s * (1 - 0.25 * h), irr: 0.12, seed: 9, aspect: id === 'jxg' ? 1 : 1.25 }, ...(h > 0.85 ? [{ k: 'vesicle', x: CX + 26, y: CY + 14, r: 9, seed: 4 } as Lesion] : [])];
  return (
    <Frame id="darier-lab" title="Stroke the lesion" sub="Drag across the plaque or press the button, then let the minutes run. After that, set the child and read the plan." src={['vb-darier', 'vb-masto21', 'vb-masto23', 'vb-nsaid', 'vb-epi', 'vb-ayvakit']}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><ToneBar /><Segmented value={id} onChange={(v) => { setId(v); setN(0); setMin(5); }} options={RUBS.map((r) => ({ v: r.id, l: r.l }))} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div className="touch-none cursor-grab" onPointerDown={() => { down.current = true; }} onPointerUp={() => { down.current = false; inside.current = false; }} onPointerLeave={() => { down.current = false; inside.current = false; }} onPointerMove={(e) => { if (!down.current) return; const b = e.currentTarget.getBoundingClientRect(); if (b.width < 1) return; const over = Math.abs((e.clientX - b.left) / b.width - 0.5) < 0.2; if (over && !inside.current) stroke(); inside.current = over; }}>
            <SkinPatch lesions={lesions} title={`${L.l} after ${n} strokes and ${min} minutes`} mm={50} />
          </div>
          <svg viewBox="0 0 240 46" className="h-auto w-full" role="img" aria-label={`Side view: height ${Math.round(h * 100)}% of a full welt`}><title>{`Height ${Math.round(h * 100)}% of a full welt`}</title><path d={`M0,36 H60 C85,36 88,${(32 - 26 * h - (id === 'jxg' ? 12 : id === 'masto' ? 3 : 0)).toFixed(1)} 120,${(32 - 26 * h - (id === 'jxg' ? 12 : id === 'masto' ? 3 : 0)).toFixed(1)} S155,36 180,36 H240 V46 H0 Z`} fill={lesionColor(T, L.hue, L.s)} stroke={TONES[T].line} /></svg>
          <div className="flex flex-wrap gap-2"><Button onClick={stroke}>Stroke once ({n})</Button><Button variant="outline" onClick={() => { setN(0); setMin(5); }}><RotateCcw className="h-4 w-4" /> New skin</Button></div>
          <Slider label="Minutes after rubbing" value={min} min={0} max={60} onChange={setMin} />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={!rubbed ? 'info' : h > 0.3 ? 'warn' : 'ok'} title={!rubbed ? 'Not rubbed yet' : h > 0.3 ? 'Darier sign positive' : L.mast ? (min < 4 || n < 3 ? 'Too soon or too gentle' : 'Settling') : 'Negative: no mast cells'}>{!rubbed ? 'About five strokes with a tongue depressor on one lesion.' : h > 0.3 ? `It rises, itches and flares: ${L.name}. On dark skin the flare is faint, so feel the edge.` : L.mast ? 'Give it five strokes and up to 15 to 30 minutes.' : `${L.name}. The skin may flush for a moment from the rubbing, but the lesion does not swell.`}</Verdict>
          <div><Head>Triggers: how strong is the evidence in children?</Head><ul className="mt-1 space-y-1.5 text-sm">{TRIG.map((q) => <li key={q.l}><span className="flex justify-between gap-2"><span>{q.l}</span><span className="text-right text-xs text-muted-foreground">{q.t}</span></span><span className="mt-0.5 block h-1.5 overflow-hidden rounded bg-muted"><span className="block h-full rounded" style={{ width: `${q.w * 100}%`, background: q.w > 0.6 ? RED : q.w > 0.15 ? AMBER : GREEN }} /></span></li>)}</ul><p className="mt-1 text-xs text-muted-foreground">Bars are our ranking of the cited reports, not measured risks.</p></div>
        </div>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <Presets items={M_CASES} on={mName} onPick={(v, l) => { setM(v); setMName(l); }} />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3"><Segmented<MExtent> label="Skin" value={m.extent} onChange={(v) => set({ extent: v })} options={[{ v: 'one', l: '1 to 3 plaques' }, { v: 'many', l: 'Many spots' }, { v: 'diffuse', l: 'All the skin' }]} /><Slider label="Tryptase" value={m.tryptase} min={1} max={100} unit=" ng/mL" onChange={(v) => set({ tryptase: v })} hint={plan.band === 'normal' ? 'normal: under 11.5' : plan.band === 'raised' ? 'raised; often mirrors the skin load' : 'above 20: one minor criterion'} /><Slider label="Weight" value={m.kg} min={4} max={60} unit=" kg" onChange={(v) => set({ kg: v })} /><div className="grid gap-2 sm:grid-cols-2"><Toggle label="Past anaphylaxis" on={m.anaphylaxis} onChange={(v) => set({ anaphylaxis: v })} /><Toggle label="Big liver, spleen, nodes or odd count" on={m.organ} onChange={(v) => set({ organ: v })} /></div></div>
          <Verdict tone={plan.marrow || m.extent === 'diffuse' ? 'stop' : plan.epi ? 'warn' : 'ok'} title={plan.title}><Bullets items={plan.steps} /></Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. bump-sorter ───────────── */
const BumpSorter = () => (
  <Sorter id="bump-sorter" title="Leave it, plan it, or act this week?" sub="Fourteen lumps and spots, one line each." src={['vb-pilo', 'vb-dermoid', 'vb-jxg', 'vb-pg91', 'vb-lch', 'vb-stm', 'vb-neck', 'vb-idf', 'vb-neurobl', 'vb-scabies', 'vb-ids']}
    buckets={[{ id: 'leave', label: 'Leave and watch', hue: 150, hint: 'Name it, explain it' }, { id: 'plan', label: 'Plan it', hue: 38, hint: 'Image or remove, no rush' }, { id: 'now', label: 'Act this week', hue: 350, hint: 'Scan, biopsy, specialist' }]}
    items={[
      { text: 'Yellow-orange 5 mm dome on the scalp of a well 8-month-old; one lesion.', bucket: 'leave', why: 'Juvenile xanthogranuloma. It clears in 3 to 6 years.' },
      { text: 'Bony-hard blue lump on the cheek of a 6-year-old that tilts under the finger.', bucket: 'plan', why: 'Pilomatricoma: excise with its capsule. About 1% return.' },
      { text: 'Firm 2.5 cm node above the collarbone in a tired 12-year-old.', bucket: 'now', why: 'Any supraclavicular node needs evaluation, whatever its size. No steroids before the diagnosis.' },
      { text: 'Pit with a hair on the bridge of the nose, there since birth.', bucket: 'plan', why: 'Dermoid sinus: MRI first, then surgery by a team that can follow it into the skull.' },
      { text: 'Smooth pink dome on the side of the fourth toe of a 1-year-old; the toe moves well.', bucket: 'leave', why: 'Infantile digital fibroma: shrinks in 1 to 5 years, while 61 to 74% return after surgery.' },
      { text: 'Scaly "cradle cap" with purple dots, and raw groin folds, for 3 months despite creams.', bucket: 'now', why: 'Langerhans cell histiocytosis until a biopsy says no. 40% referred as skin-only had more.' },
      { text: 'Three blue, firm, mobile nodules on the trunk of a 5-month-old with dark circles around the eyes.', bucket: 'now', why: 'Neuroblastoma: urine catecholamines, imaging, oncology.' },
      { text: 'Raw red bead on the finger of a 7-year-old that soaks through plasters.', bucket: 'plan', why: 'Pyogenic granuloma: excise and send it to pathology.' },
      { text: 'Itchy brown nodules in the armpits, 6 weeks after correct scabies treatment of the whole family.', bucket: 'leave', why: 'Nodular scabies stays for months after the mites are dead. Treat the itch, not the mite.' },
      { text: 'Painless deep lump in the thigh, 6 cm, growing for 5 weeks.', bucket: 'now', why: 'Over 5 cm, deep and fast: three reasons for an MRI. Only 6% of childhood sarcomas hurt.' },
      { text: 'Tan 2 cm plaque that welts when rubbed, in a well 9-month-old.', bucket: 'leave', why: 'Mastocytoma. Avoid friction; cetirizine if it itches.' },
      { text: 'Pink-brown, asymmetric 9 mm nodule on the calf of a 14-year-old, changed in 2 months.', bucket: 'plan', why: 'Spitzoid and asymmetric: whole excision within weeks, read by a dermatopathologist.' },
      { text: '"Bruise" of the calf from a kick 8 weeks ago, still firm and no smaller.', bucket: 'now', why: 'A hematoma beyond a month needs imaging: sarcomas hide behind a remembered injury.' },
      { text: 'Firm 1 cm lump at the outer end of the eyebrow, same size since birth.', bucket: 'plan', why: 'Dermoid cyst: whole removal, planned. Image it when fixed or near the temple.' },
    ]} />
);

export const TOOLS_VB: Record<string, () => ReactElement> = {
  'hemangioma-growth': () => <HemangiomaGrowth />,
  'ih-risk': () => <IhRisk />,
  'propranolol-planner': () => <PropranololPlanner />,
  'sturge-weber-map': () => <SturgeWeberMap />,
  'tumor-or-malformation': () => <TumorOrMalformation />,
  'syndrome-links': () => <SyndromeLinks />,
  'lump-finder': () => <LumpFinder />,
  'darier-lab': () => <DarierLab />,
  'bump-sorter': () => <BumpSorter />,
};
