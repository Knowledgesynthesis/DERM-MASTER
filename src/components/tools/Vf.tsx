/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, line, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { FaceMap } from '@/components/skin/FaceMap';
import { BODY_H, BODY_W, REGION_NAME, regions, type Age, type Shape, type View } from '@/lib/body';
import { TONES, blob, clampTone, lesionColor, mix, rng, scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  BUGS, NAIL, WART, antiviral, capitis, clamp, hsvTravel, hsvYear, ivermectinMg, ivermectinTabs, liceOptions, molluscumCount, molluscumLeft, molluscumPlan, nailAdvice, nnt, rankBugs, scabiesItch, scabiesPlan, scabiesRun, versicolor, wartNatural,
  zosterAlarm, zosterDay, zosterPrecautions, zosterWindow,
  type AvAgent, type AvUse, type BitePattern, type BiteSet, type BiteWhere, type CapBug, type CapDrug, type HsvPlan, type NailDrug, type ScabDrug, type Tone4, type WartArm, type WartSite, type ZDay, type Zone,
} from '@/lib/clinical/vf';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 45%)';
const BLUE = 'hsl(212 75% 50%)';
const TONE_HEX: Record<Tone4, string> = { ok: GREEN, warn: AMBER, stop: RED, info: BLUE };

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
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
const pressable = (fn: () => void) => ({ role: 'button', tabIndex: 0, onClick: fn, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });
const Two = ({ a, b }: { a: ReactNode; b: ReactNode }) => <div className="grid gap-4 lg:grid-cols-2"><div className="min-w-0 space-y-3">{a}</div><div className="min-w-0 space-y-3">{b}</div></div>;
/** n copies of a lesion on a circle. */
const around = (n: number, cx: number, cy: number, R: number, l: Omit<Lesion, 'x' | 'y'>, squash = 1): Lesion[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { ...l, x: cx + Math.cos(a) * R * squash, y: cy + Math.sin(a) * R, seed: (l.seed ?? 1) + i * 13 }; });

/** 100 people; the first `n` are filled, up to `hi` are pale. */
function People({ n, hi, color, label }: { n: number; hi?: number; color: string; label: string }) {
  const a = Math.round(clamp(n, 0, 100)), b = Math.round(clamp(hi ?? n, 0, 100));
  return (
    <svg viewBox="0 0 100 100" className="h-auto w-full max-w-[150px]" role="img" aria-label={`${label}: ${a}${b > a ? ` to ${b}` : ''} of 100`}>
      <title>{`${label}: ${a}${b > a ? ` to ${b}` : ''} of 100`}</title>
      {Array.from({ length: 100 }, (_, i) => <circle key={i} cx={5 + (i % 10) * 10} cy={5 + Math.floor(i / 10) * 10} r={3.7} fill={i < b ? color : 'none'} fillOpacity={i < a ? 1 : 0.35} stroke={i < b ? color : 'currentColor'} strokeOpacity={i < b ? 1 : 0.3} strokeWidth={0.8} />)}
    </svg>
  );
}

/* ───────────── 1. zoster-map ───────────── */
interface Derm { id: string; zone: Zone; name: string }
const DERMS: Derm[] = [
  { id: 'V1', zone: 'V1', name: 'forehead, eye, top and tip of the nose' }, { id: 'V2', zone: 'V2', name: 'cheek and upper lip, palate' }, { id: 'V3', zone: 'V3', name: 'jaw, chin, front of the tongue' }, { id: 'VII', zone: 'ear', name: 'ear canal and pinna' },
  { id: 'C2', zone: 'neck', name: 'back of the scalp' }, { id: 'C3', zone: 'neck', name: 'neck' }, { id: 'C4', zone: 'neck', name: 'collar and shoulder top' }, { id: 'C5', zone: 'arm', name: 'outer upper arm' }, { id: 'C6', zone: 'arm', name: 'outer forearm and thumb' }, { id: 'C7', zone: 'arm', name: 'middle finger' }, { id: 'C8', zone: 'arm', name: 'little finger side' }, { id: 'T1', zone: 'arm', name: 'inner forearm' },
  ...Array.from({ length: 11 }, (_, i): Derm => ({ id: `T${i + 2}`, zone: 'trunk', name: ({ 2: 'inner upper arm and upper chest', 4: 'nipple line', 6: 'lower end of the breastbone', 10: 'navel' } as Record<number, string>)[i + 2] ?? 'a band around the trunk' })),
  { id: 'L1', zone: 'trunk', name: 'groin' }, { id: 'L2', zone: 'leg', name: 'upper thigh' }, { id: 'L3', zone: 'leg', name: 'lower thigh and knee' }, { id: 'L4', zone: 'leg', name: 'inner shin' }, { id: 'L5', zone: 'leg', name: 'outer shin and top of the foot' }, { id: 'S1', zone: 'leg', name: 'calf, heel and outer foot' }, { id: 'S2', zone: 'sacral', name: 'buttock and back of the thigh' }, { id: 'S3', zone: 'sacral', name: 'inner buttock' },
];
type Box = { id: string; x: number; y: number; w: number; h: number; arm?: 1 | -1 };
const CX = BODY_W / 2;
/** Schematic strips for one half of the chart; s = 1 is the right half of the picture. */
function strips(view: View, s: 1 | -1): Box[] {
  const half = (a: number, b: number) => (s > 0 ? { x: CX + a, w: b - a } : { x: CX - b, w: b - a });
  const out: Box[] = [];
  const add = (id: string, a: number, b: number, y: number, y2: number) => out.push({ id, ...half(a, b), y, h: y2 - y });
  const arm = (id: string, a: number, b: number, y: number, y2: number) => out.push({ id, ...half(37.3 + a, 37.3 + b), y, h: y2 - y, arm: s });
  if (view === 'front') {
    add('V1', 0, 14, 4, 21); add('V2', 0, 14, 21, 28); add('V3', 0, 14, 28, 37); add('C3', 0, 12, 37, 45); add('C4', 0, 31, 45, 50);
    for (let i = 0; i < 11; i++) add(`T${i + 2}`, 0, 31, 50 + i * 6.1, 56.1 + i * 6.1);
    add('L1', 0, 31, 117.1, 129); add('L2', 0, 30, 129, 156); add('L3', 0, 30, 156, 186); add('L4', 0, 15.3, 186, 236); add('L5', 15.3, 30, 186, 236); add('L5', 0, 30, 236, 247);
  } else {
    add('C2', 0, 14, 4, 37); add('C3', 0, 12, 37, 45); add('C4', 0, 31, 45, 50);
    for (let i = 0; i < 11; i++) add(`T${i + 2}`, 0, 31, 50 + i * 4.8, 54.8 + i * 4.8);
    add('L1', 0, 31, 102.8, 106.4); add('L2', 0, 31, 106.4, 110); add('L3', 0, 31, 110, 113.6); add('S3', 0, 12, 113.6, 130); add('S2', 12, 31, 113.6, 130); add('L5', 15.3, 30, 130, 200); add('S2', 0, 15.3, 130, 200); add('S1', 0, 30, 200, 247);
  }
  arm('C5', 0, 10, 45, 84); arm('T2', -10, 0, 45, 84); arm('C6', 0, 10, 84, 124); arm('T1', -10, 0, 84, 112); arm('C8', -10, 0, 112, 124); arm('C6', 3, 10, 124, 146); arm('C7', -3, 3, 124, 146); arm('C8', -10, -3, 124, 146);
  return out;
}
const shapeEl = (s: Shape, k: string) => { const transform = s.rot ? `rotate(${s.rot[0]} ${s.rot[1]} ${s.rot[2]})` : undefined; return s.t === 'r' ? <rect key={k} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} transform={transform} /> : <ellipse key={k} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} transform={transform} />; };
const OUTLINE: Record<View, Shape[]> = { front: regions('adult', 'front').flatMap((r) => r.shapes), back: regions('adult', 'back').flatMap((r) => r.shapes) };
/** Which stage the i-th spot is in, by the day's shares. */
function stageOf(z: ZDay, i: number): 'papule' | 'vesicle' | 'pustule' | 'crust' | null {
  const u = (i * 0.618 + 0.13) % 1; let sum = 0;
  for (const k of ['papule', 'vesicle', 'pustule', 'crust'] as const) { sum += z[k]; if (u < sum) return k; }
  return null;
}
const DOT = (tone: number) => ({ papule: lesionColor(tone, 'red', 0.95), vesicle: '#f3e6c4', pustule: '#eedf8f', crust: '#8a4d17' });

function DermBody({ sel, side, z, day, spread, onPick }: { sel: string; side: 'R' | 'L'; z: ZDay; day: number; spread: boolean; onPick: (id: string, side: 'R' | 'L') => void }) {
  const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T]; const dot = DOT(T);
  return (
    <svg viewBox={`0 0 ${BODY_W * 2} ${BODY_H + 12}`} className="mx-auto h-auto w-full max-w-[400px]" role="group" aria-label="Dermatome chart, front and back">
      <title>{`Dermatome ${sel} chosen on the ${side === 'R' ? 'right' : 'left'} side`}</title>
      <defs>{(['front', 'back'] as View[]).map((v) => <clipPath key={v} id={`vfz-${v}`}>{OUTLINE[v].map((s, i) => shapeEl(s, `${i}`))}</clipPath>)}</defs>
      {(['front', 'back'] as View[]).map((v, vi) => (
        <g key={v} transform={`translate(${vi * BODY_W} 0)`}>
          <g fill={t.base} stroke={t.line} strokeWidth={1}>{OUTLINE[v].map((s, i) => shapeEl(s, `o${i}`))}</g>
          <g clipPath={`url(#vfz-${v})`}>
            {([1, -1] as const).map((s) => {
              const pside: 'R' | 'L' = (v === 'front') === (s < 0) ? 'R' : 'L';
              return strips(v, s).map((b, k) => {
                const on = b.id === sel && pside === side; const ax = CX + s * 37.3; const R = rng(k * 71 + (v === 'front' ? 3 : 9));
                const n = on && day >= 0 ? Math.round(clamp((b.w * b.h) / 9, 6, 40)) : 0;
                return (
                  <g key={`${s}-${k}`} transform={b.arm ? `rotate(${-s * 9} ${ax} 48.6)` : undefined} {...pressable(() => onPick(b.id, pside))} aria-label={`${b.id}, ${pside === 'R' ? 'right' : 'left'} side, ${v}`} aria-pressed={on} className="cursor-pointer outline-none focus-visible:opacity-80">
                    <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={on ? lesionColor(T, 'red', 0.25 + 0.5 * z.base) : k % 2 ? '#ffffff' : '#000000'} fillOpacity={on ? 0.9 : 0.05} stroke={on ? 'hsl(var(--primary))' : t.line} strokeWidth={on ? 1.1 : 0.3} />
                    {Array.from({ length: n }, (_, i) => { const st = stageOf(z, i); const g = i % 4; const x = b.x + b.w * (0.12 + 0.25 * g + R() * 0.14), y = b.y + b.h * (0.12 + R() * 0.76); return st ? <circle key={i} cx={x} cy={y} r={0.95} fill={dot[st]} stroke={lesionColor(T, 'red', 1)} strokeWidth={0.3} /> : null; })}
                  </g>
                );
              });
            })}
            {spread && day >= 0 && scatter(60, 5, { x: 6, y: 8, w: BODY_W - 12, h: BODY_H - 20 }, 0.9, 1.1, 5).map((p, i) => { const st = stageOf(z, i); return st ? <circle key={i} cx={p.x} cy={p.y} r={1.2} fill={dot[st]} stroke={lesionColor(T, 'red', 1)} strokeWidth={0.4} pointerEvents="none" /> : null; })}
          </g>
          <text x={CX} y={BODY_H + 9} textAnchor="middle" fontSize={9} className="fill-current text-muted-foreground">{v}</text>
        </g>
      ))}
    </svg>
  );
}
const FACE_ZONE: Record<string, string> = { hairline: 'V1', forehead: 'V1', glabella: 'V1', upperlid: 'V1', innereye: 'V1', nosebridge: 'V1', nosetip: 'V1', lowerlid: 'V2', cheek: 'V2', fold: 'V2', upperlip: 'V2', vermilionborder: 'V2', vermilion: 'V2', temple: 'V3', jaw: 'V3', chin: 'V3', preauricular: 'V3', ear: 'VII', submental: 'C3' };
const FACE_PTS: Record<string, [number, number][]> = { V1: [[60, 56], [64, 52], [68, 58], [82, 50], [86, 55], [90, 48], [74, 80], [70, 77], [80, 82], [89, 84]], V2: [[60, 118], [65, 121], [62, 125], [76, 128], [80, 124], [74, 146], [86, 148], [90, 145]], V3: [[48, 152], [52, 158], [60, 172], [64, 178], [72, 188], [86, 184], [90, 190], [94, 186]], VII: [[29, 100], [32, 105], [27, 110], [33, 116], [30, 121], [36, 124]] };

/** Close-up of one band, 60 mm wide. */
function bandLesions(z: ZDay, day: number, tone: number): Lesion[] {
  if (day < 0) return [];
  const groups: [number, number][] = [[44, 62], [100, 78], [156, 56], [206, 80]]; const out: Lesion[] = [];
  groups.forEach(([x, y], g) => { if (g > 1 + day * 1.5) return; out.push({ k: 'macule', x, y, r: 25, hue: 'red', s: 0.2 + 0.55 * z.base, soft: true, irr: 0.4, seed: 4 + g, aspect: 1.15 }); });
  groups.forEach(([x, y], g) => {
    if (g > 1 + day * 1.5) return;
    scatter(11, 40 + g * 7, { x: x - 19, y: y - 19, w: 38, h: 38 }, 3, 5.4, 0.2).forEach((p, i) => {
      const st = stageOf(z, i + g * 3);
      if (!st) { if (z.mark > 0.2) out.push({ k: 'macule', x: p.x, y: p.y, r: p.r, hue: tone > 2 && i % 3 === 0 ? 'pale' : 'brown', s: 0.35 + 0.3 * z.mark, soft: true, seed: p.seed }); return; }
      out.push(st === 'crust' ? { k: 'crust', x: p.x, y: p.y, r: p.r, irr: 0.35, seed: p.seed } : { k: st, x: p.x, y: p.y, r: st === 'papule' ? p.r * 0.75 : p.r, irr: 0.1, seed: p.seed });
    });
  });
  return out;
}

function ZosterMap() {
  const [ix, setIx] = useState(16); const [side, setSide] = useState<'R' | 'L'>('L'); const [day, setDay] = useState(2); const [immuno, setImmuno] = useState(false); const [spread, setSpread] = useState(false); const [nose, setNose] = useState(false);
  const T = clampTone(useProgress((s) => s.tone)); const d = DERMS[clamp(ix, 0, DERMS.length - 1)]; const z = zosterDay(day);
  const pick = (id: string, s?: 'R' | 'L') => { const k = DERMS.findIndex((x) => x.id === id); if (k >= 0) setIx(k); if (s) setSide(s); };
  const alarm = zosterAlarm(d.zone); const win = zosterWindow(day, immuno || spread, d.zone); const pre = zosterPrecautions(immuno, spread);
  const face = ['V1', 'V2', 'V3', 'VII'].includes(d.id); const pts = FACE_PTS[d.id] ?? []; const dot = DOT(T);
  const near = (() => { const a = DERMS[ix - 1], b = DERMS[ix + 1]; return [a, b].filter((x) => x && !['V1', 'V2', 'V3', 'VII'].includes(x.id)).map((x) => x.id).join(' and '); })();
  return (
    <Frame id="zoster-map" title="Shingles: one nerve, day by day" sub="Tap a strip of skin, move the day, and read what is urgent." src={['vf-hz17', 'vf-cdczoster', 'vf-hzo', 'vf-ramsay', 'vf-mdhzoster', 'vf-phn26']}>
      <Presets items={[{ l: 'Band on the chest, day 2', v: ['T5', 2, false, false, false] }, { l: 'Forehead and nose tip', v: ['V1', 1, false, false, true] }, { l: 'Ear and weak face', v: ['VII', 4, false, false, false] }, { l: 'On chemotherapy, spreading', v: ['T8', 4, true, true, false] }, { l: 'Pain, no rash', v: ['L1', -2, false, false, false] }] as { l: string; v: [string, number, boolean, boolean, boolean] }[]}
        onPick={([id, dd, im, sp, no]) => { pick(id, 'L'); setDay(dd); setImmuno(im); setSpread(sp); setNose(no); }} />
      <ToneBar className="mb-3" />
      <Two
        a={<>
          <DermBody sel={d.id} side={side} z={z} day={day} spread={spread} onPick={(id, s) => pick(id, s)} />
          <Slider label={`Nerve: ${d.id}, ${d.name}`} value={ix} min={0} max={DERMS.length - 1} onChange={setIx} hint={face ? 'A branch of a cranial nerve.' : near ? `Neighbors ${near}: 1 in 5 patients has a few spots there. Real strips overlap.` : undefined} />
          <Segmented value={side} onChange={setSide} options={[{ v: 'R', l: "Patient's right" }, { v: 'L', l: "Patient's left" }]} />
          <Slider label="Day of the rash (0 = first spot)" value={day} min={-3} max={30} onChange={setDay} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Weak immunity" on={immuno} onChange={setImmuno} hint="Transplant, chemotherapy, HIV" />
            <Toggle label="Spots far from the band" on={spread} onChange={setSpread} hint="Beyond the next dermatome" />
          </div>
        </>}
        b={<>
          {face && (
            <div>
              <FaceMap title={`Shingles of ${d.id}`} chosen={Object.entries(FACE_ZONE).filter(([, v]) => v === d.id).map(([k]) => k)} onPick={(r) => pick(FACE_ZONE[r] ?? 'V1')} className="max-w-[230px]">
                <g pointerEvents="none" transform={side === 'L' ? 'translate(200 0) scale(-1 1)' : undefined}>
                  {day >= 0 && pts.map(([x, y], i) => { const st = stageOf(z, i); return <g key={i}><circle cx={x} cy={y} r={5} fill={lesionColor(T, 'red', 0.8)} opacity={0.5 * z.base} />{st && <circle cx={x} cy={y} r={2.3} fill={dot[st]} stroke={lesionColor(T, 'red', 1)} strokeWidth={0.6} />}</g>; })}
                  {day >= 0 && d.id === 'V1' && nose && [[91, 126], [94, 130], [89, 131]].map(([x, y], i) => <circle key={`n${i}`} cx={x} cy={y} r={2.5} fill={dot[stageOf(z, i) ?? 'crust']} stroke={lesionColor(T, 'red', 1)} strokeWidth={0.7} />)}
                </g>
              </FaceMap>
              {d.id === 'V1' && <Toggle label="Vesicle on the side of the nose" on={nose} onChange={setNose} hint="Hutchinson sign" />}
            </div>
          )}
          <SkinPatch lesions={bandLesions(z, day, T)} title={`${z.phase}, day ${day}`} w={240} h={130} mm={60} />
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm"><b>Day {day}: {z.phase}</b><span className="text-muted-foreground">{z.pain}</span></div>
          <Verdict tone={win.tone} title={win.title}>{win.body}</Verdict>
          {alarm && <Verdict tone={d.id === 'V1' && nose ? 'stop' : alarm.tone} title={d.id === 'V1' && nose ? 'Hutchinson sign present: eye exam today' : alarm.title}>{alarm.body}</Verdict>}
          <Verdict tone={z.contagious ? pre.tone : 'info'} title={z.contagious ? pre.title : day < 0 ? 'No virus on the skin yet' : 'Crusted: no longer catching'}>{z.contagious ? pre.body : day < 0 ? 'Precautions start with the first lesion.' : 'Precautions end once every lesion is dry and crusted.'}</Verdict>
        </>}
      />
    </Frame>
  );
}

/* ───────────── 2. herpes-latency ───────────── */
function HerpesLatency() {
  const [day, setDay] = useState(3); const [n, setN] = useState(6); const [plan, setPlan] = useState<HsvPlan>('none'); const [site, setSite] = useState<'lip' | 'genital' | 'finger'>('lip');
  const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T]; const tr = hsvTravel(day); const year = hsvYear(n, plan); const seen = year.filter((y) => !y.cut).length;
  const G = { lip: 'trigeminal ganglion', genital: 'sacral ganglia', finger: 'cervical ganglia' }[site];
  const vx = (p: number, i: number) => 62 + 196 * clamp(p - (i % 5) * 0.05 * (p > 0 && p < 1 ? 1 : 0), 0, 1);
  const skin: Lesion[] = tr.skin === 'vesicle' ? [{ k: 'macule', x: 120, y: 60, r: 34, hue: 'red', s: 0.6, soft: true, aspect: 1.4, seed: 3 }, ...scatter(14, 12, { x: 88, y: 32, w: 64, h: 54 }, 4, 7, 0).map((p): Lesion => ({ k: 'vesicle', x: p.x, y: p.y, r: p.r, seed: p.seed }))]
    : tr.skin === 'ulcer' ? [{ k: 'macule', x: 120, y: 60, r: 34, hue: 'red', s: 0.55, soft: true, aspect: 1.4, seed: 3 }, { k: 'erosion', x: 114, y: 58, r: 18, irr: 0.6, seed: 9, aspect: 1.3 }, { k: 'erosion', x: 138, y: 66, r: 9, irr: 0.5, seed: 4 }]
    : tr.skin === 'crust' ? [{ k: 'macule', x: 120, y: 60, r: 28, hue: 'red', s: 0.35, soft: true, aspect: 1.4, seed: 3 }, { k: 'crust', x: 116, y: 60, r: 16, irr: 0.5, seed: 9, aspect: 1.35 }, { k: 'crust', x: 142, y: 66, r: 7, irr: 0.4, seed: 5 }]
    : tr.skin === 'tingle' ? [{ k: 'macule', x: 120, y: 60, r: 26, hue: 'red', s: 0.22, soft: true, aspect: 1.4, seed: 3 }]
    : tr.skin === 'healed' ? [{ k: 'macule', x: 120, y: 60, r: 22, hue: T > 2 ? 'brown' : 'red', s: 0.18, soft: true, aspect: 1.4, seed: 3 }] : [];
  return (
    <Frame id="herpes-latency" title="Where the herpes virus hides" sub="Wake it with a trigger, follow it down the nerve, then see what each plan changes over a year." src={['vf-hsv10', 'vf-cdchsv', 'vf-valalabel']}>
      <ToneBar className="mb-3" />
      <Two
        a={<>
          <Segmented value={site} onChange={setSite} options={[{ v: 'lip', l: 'Lip' }, { v: 'genital', l: 'Buttock' }, { v: 'finger', l: 'Finger' }]} label="Home nerve" />
          <svg viewBox="0 0 360 150" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label={`Virus: ${tr.phase}`}>
            <title>{`Virus: ${tr.phase}`}</title>
            <path d="M62,70 C120,40 180,110 262,74" fill="none" stroke="hsl(45 75% 55%)" strokeWidth={9} strokeLinecap="round" opacity={0.55} />
            <path d="M62,70 C120,40 180,110 262,74" fill="none" stroke="hsl(35 80% 40%)" strokeWidth={1.4} />
            <ellipse cx={46} cy={70} rx={33} ry={27} fill="hsl(45 80% 60%)" opacity={0.35} stroke="hsl(35 80% 40%)" />
            {[[36, 60], [55, 62], [44, 82]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={9} fill="hsl(45 75% 65%)" stroke="hsl(35 70% 35%)" /><circle cx={x} cy={y} r={4} fill="hsl(265 40% 45%)" />{i < 2 && <path d={`M${x - 2.5},${y} q1.2,-2 2.5,0 t2.5,0`} stroke="#fff" fill="none" strokeWidth={0.9} />}</g>)}
            <rect x={262} y={22} width={84} height={98} rx={4} fill={mix(t.base, '#f4c7c2', 0.35)} /><rect x={262} y={22} width={26} height={98} fill={t.base} stroke={t.line} strokeWidth={0.6} transform="translate(58 0)" />
            <path d="M262,74 q24,-4 40,-20 M262,74 q26,2 42,18 M262,74 h46" stroke="hsl(35 80% 40%)" fill="none" />
            {['vesicle', 'ulcer'].includes(tr.skin) && <ellipse cx={322} cy={72} rx={12} ry={24} fill="#fbeecb" stroke={t.line} />}{tr.skin === 'crust' && <ellipse cx={344} cy={72} rx={5} ry={22} fill="#9a5a1c" />}
            {tr.pos > 0 && Array.from({ length: tr.pos >= 1 ? 14 : 5 }, (_, i) => { const p = tr.pos; const u = tr.pos >= 1 ? 1 : (vx(p, i) - 62) / 200; const x = tr.pos >= 1 ? 302 + (i % 4) * 9 : 62 + 200 * u; const y = tr.pos >= 1 ? 48 + (i * 7) % 50 : 70 + Math.sin(u * Math.PI * 2) * -8 + (u > 0.5 ? 3 : 0); return <circle key={i} cx={x} cy={y} r={3} fill={RED} stroke="#fff" strokeWidth={0.6} />; })}
            <g fontSize={10} fill="currentColor"><text x={10} y={116}>{G}</text><text x={128} y={122}>sensory nerve</text><text x={278} y={136}>skin</text></g>
            <text x={10} y={16} fontSize={11} fontWeight={700} fill="currentColor">{tr.phase}</text>
          </svg>
          <Slider label="Days since the trigger" value={day} min={0} max={14} step={0.5} onChange={setDay} />
          <SkinPatch lesions={skin} title={`Skin on day ${day}: ${tr.phase}`} w={240} h={120} mm={40} />
          <Verdict tone={day >= 2 && day < 3 ? 'ok' : 'info'} title={`Day ${day}: ${tr.phase}`}>{tr.note}</Verdict>
        </>}
        b={<>
          <Segmented value={plan} onChange={setPlan} label="Plan" options={[{ v: 'none', l: 'No drug' }, { v: 'episodic', l: 'Each attack' }, { v: 'suppress', l: 'Every day' }]} />
          <Slider label="Attacks a year without treatment" value={n} min={1} max={12} onChange={setN} />
          <svg viewBox="0 0 360 74" className="h-auto w-full" role="img" aria-label={`${seen} attacks in the drawn year`}>
            <title>{`${seen} attacks in the drawn year`}</title>
            <rect x={6} y={20} width={348} height={26} rx={4} fill="currentColor" opacity={0.07} />
            {year.map((y, i) => <rect key={i} x={6 + (y.start / 365) * 348} y={20} width={Math.max(3, y.len)} height={26} rx={2} fill={y.cut ? 'none' : RED} stroke={y.cut ? 'currentColor' : RED} strokeDasharray={y.cut ? '2 2' : undefined} strokeOpacity={y.cut ? 0.5 : 1} />)}
            {['Jan', 'Apr', 'Jul', 'Oct'].map((m, i) => <text key={m} x={8 + i * 87} y={60} fontSize={10} fill="currentColor" className="text-muted-foreground">{m}</text>)}
            <text x={6} y={13} fontSize={10} fill="currentColor">Red: attack. Dashed: prevented.</text>
          </svg>
          <div className="grid grid-cols-2 gap-2"><Stat label="Attacks in this year" value={seen} tone={RED} /><Stat label="Virus left in the ganglion" value="All of it" /></div>
          <Verdict tone={plan === 'none' ? 'info' : 'ok'} title={plan === 'none' ? 'No drug: most attacks heal in 7 to 10 days' : plan === 'episodic' ? 'Treat each attack: same number, a little shorter' : 'Daily drug: 70 to 80% fewer attacks'}>
            {plan === 'none' ? 'Fair for a few mild attacks. Sunscreen on the lip helps if sun is the trigger.' : plan === 'episodic' ? (site === 'lip' ? 'Valacyclovir 2 g at the first tingle, again 12 hours later. Keep the tablets at home: a visit costs the window.' : 'Valacyclovir 500 mg twice a day for 3 days, begun within a day. Keep the tablets at home.') : 'Valacyclovir 500 mg to 1 g a day, or acyclovir 400 mg twice a day. Sores and silent shedding both fall, so partners are safer. Stop it and the old rhythm returns, because the ganglion never cleared.'}
          </Verdict>
          <p className="text-xs text-muted-foreground">The year is drawn from the guideline range, with 75% prevented. Bars mark attacks; their length is not to scale.</p>
        </>}
      />
    </Frame>
  );
}

/* ───────────── 3. antiviral-dose ───────────── */
const USES: { v: AvUse; l: string }[] = [{ v: 'zoster', l: 'Shingles' }, { v: 'coldsore', l: 'Cold sore' }, { v: 'gingivo', l: 'Child, first mouth HSV' }, { v: 'genital1', l: 'Genital, first' }, { v: 'genitalR', l: 'Genital, again' }, { v: 'suppress', l: 'Prevention' }, { v: 'varicella', l: 'Chickenpox' }];
function AntiviralDose() {
  const [a, setA] = useState<AvAgent>('valacyclovir'); const [u, setU] = useState<AvUse>('zoster'); const [age, setAge] = useState(74); const [kg, setKg] = useState(70); const [k, setK] = useState(38);
  const r = antiviral(a, u, age, kg, k);
  const all = (['valacyclovir', 'famciclovir', 'acyclovir', 'iv'] as AvAgent[]).map((x) => ({ x, r: antiviral(x, u, age, kg, k) }));
  const N: Record<AvAgent, string> = { valacyclovir: 'Valacyclovir', famciclovir: 'Famciclovir', acyclovir: 'Acyclovir by mouth', iv: 'Acyclovir IV' };
  return (
    <Frame id="antiviral-dose" title="Antiviral dose finder" sub="Disease, age, weight and kidneys in; the label dose out." src={['vf-valalabel', 'vf-acylabel', 'vf-famlabel', 'vf-ivacy', 'vf-cdchsv', 'vf-amir97', 'vf-hsv10']}>
      <Presets items={[{ l: 'Woman 74, shingles, weak kidneys', v: ['valacyclovir', 'zoster', 74, 62, 38] }, { l: 'Girl 2, sore gums', v: ['acyclovir', 'gingivo', 2, 12, 120] }, { l: 'Boy 6, leukemia, shingles', v: ['iv', 'zoster', 6, 20, 110] }, { l: 'Teen 15, cold sore', v: ['valacyclovir', 'coldsore', 15, 55, 110] }] as { l: string; v: [AvAgent, AvUse, number, number, number] }[]}
        onPick={([x, y, ag, w, c]) => { setA(x); setU(y); setAge(ag); setKg(w); setK(c); }} />
      <Two
        a={<>
          <Segmented value={u} onChange={setU} options={USES} label="For" />
          <Segmented value={a} onChange={setA} options={(Object.keys(N) as AvAgent[]).map((v) => ({ v, l: N[v] }))} label="Drug" />
          <Slider label="Age" value={age} min={1} max={95} unit=" years" onChange={setAge} />
          <Slider label="Weight" value={kg} min={8} max={140} unit=" kg" onChange={setKg} />
          <Slider label="Creatinine clearance" value={k} min={5} max={140} unit=" mL/min" onChange={setK} hint="In mL/min per 1.73 m² for the IV table" />
        </>}
        b={<>
          <Verdict tone={r.tone} title={r.dose}>{r.why}</Verdict>
          {r.ok && <div className="grid grid-cols-2 gap-2"><Stat label="Each dose" value={r.mg >= 1000 ? `${r.mg / 1000} g` : `${r.mg} mg`} /><Stat label="A day" value={`${Math.round(r.mg * r.perDay)} mg`} /></div>}
          <div className="text-sm font-medium">The same patient, all four drugs</div>
          <div className="space-y-1.5">
            {all.map(({ x, r: q }) => (
              <button key={x} type="button" onClick={() => setA(x)} className={cn('flex w-full items-start gap-2 rounded-xl border p-2 text-left text-sm transition hover:border-primary', a === x && 'border-primary bg-primary/5')}>
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: TONE_HEX[q.tone] }} aria-hidden /><span className="min-w-0"><b>{N[x]}.</b> {q.dose}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Confusion, jerks or hallucinations on an antiviral in kidney disease mean too much drug: stop, check creatinine, call nephrology.</p>
        </>}
      />
    </Frame>
  );
}

/* ───────────── picture quiz shared by bumps, rings and folds ───────────── */
interface Pic { id: string; name: string; lesions: Lesion[]; mm: number; site?: 'skin' | 'palm'; over?: ReactNode; clue: string; why: string }
/** Repeatable choice of n names, the right one included, in shuffled order. */
function options(ids: string[], right: string, n: number, seed: number) {
  const R = rng(seed * 97 + 13); const rest = ids.filter((x) => x !== right).map((x) => ({ x, r: R() })).sort((a, b) => a.r - b.r).slice(0, n - 1).map((o) => o.x);
  return [right, ...rest].map((x) => ({ x, r: R() })).sort((a, b) => a.r - b.r).map((o) => o.x);
}

/* ───────────── 4. bump-or-wart ───────────── */
const dots = (cx: number, cy: number, r: number, n: number, seed: number): Lesion[] => { const R = rng(seed); return Array.from({ length: n }, (_, i) => { const a = R() * 6.28, d = Math.sqrt(R()) * r * 0.7; return { k: 'macule', x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, r: 1.3, hue: 'black', s: 0.95, seed: i + 2 } as Lesion; }); };
const wart = (x: number, y: number, r: number, seed: number): Lesion[] => [{ k: 'nodule', x, y, r, hue: 'gray', s: 0.42, irr: 0.35, seed, scale: 'keratotic' }, ...dots(x, y, r, Math.round(r / 3), seed)];
const BUMPS: Pic[] = [
  { id: 'common', name: 'Common wart', mm: 30, lesions: [...wart(92, 72, 34, 5), ...wart(170, 104, 16, 9), ...wart(186, 44, 11, 14)], clue: 'Girl of 8, light brown skin, back of the hand for 4 months.', why: 'Rough, gray, cauliflower surface with black dots. The dots are clotted capillaries.' },
  { id: 'molluscum', name: 'Molluscum', mm: 30, lesions: [...scatter(9, 21, { x: 20, y: 14, w: 200, h: 110 }, 11, 18, 12).map((p): Lesion => ({ k: 'umbilicated', x: p.x, y: p.y, r: p.r, seed: p.seed })), { k: 'lichenified', x: 60, y: 110, r: 26, hue: 'brown', s: 0.4, soft: true, aspect: 1.6, seed: 5 }], clue: 'Boy of 4, dark brown skin, armpit and elbow crease for 5 months.', why: 'Smooth domes with a dimple and a white core. The darker, rough skin beside them is molluscum dermatitis.' },
  { id: 'plantar', name: 'Plantar wart', mm: 30, site: 'palm', lesions: [{ k: 'plaque', x: 120, y: 76, r: 42, hue: 'yellow', s: 0.22, irr: 0.22, seed: 4, scale: 'keratotic' }, ...dots(120, 76, 40, 16, 8)], clue: 'Runner of 15, brown skin, ball of the foot, hurts when pinched.', why: 'Skin lines stop at its edge, and paring shows black dots.' },
  { id: 'corn', name: 'Corn', mm: 30, site: 'palm', lesions: [{ k: 'plaque', x: 120, y: 76, r: 32, hue: 'yellow', s: 0.3, irr: 0.05, seed: 4 }, { k: 'macule', x: 120, y: 76, r: 10, hue: 'yellow', s: 0.75, irr: 0.05, seed: 7 }], over: <g fill="none" stroke="#6b4a36" strokeWidth={0.5} opacity={0.45}>{Array.from({ length: 16 }, (_, i) => <path key={i} d={`M84,${46 + i * 4} q18,-5 36,0 t36,0`} />)}</g>, clue: 'Waiter of 50, light skin, under a toe joint, hurts when pressed.', why: 'Clear, hard core, skin lines run across it, no black dots.' },
  { id: 'flat', name: 'Flat warts', mm: 30, lesions: [...line(9, 40, 40, 170, 104, { k: 'flatpapule', r: 6.5, hue: 'brown', s: 0.35, seed: 3 }), ...scatter(9, 33, { x: 20, y: 60, w: 90, h: 70 }, 5, 7, 6).map((p): Lesion => ({ k: 'flatpapule', x: p.x, y: p.y, r: p.r, hue: 'brown', s: 0.3, seed: p.seed }))], clue: 'Woman of 22, brown skin, shaves her legs.', why: 'Smooth, flat-topped papules of 1 to 3 mm; some sit in a line where the razor passed.' },
  { id: 'folliculitis', name: 'Folliculitis', mm: 30, lesions: scatter(14, 51, { x: 14, y: 12, w: 212, h: 114 }, 5, 7, 14).flatMap((p): Lesion[] => [{ k: 'pustule', x: p.x, y: p.y, r: p.r, seed: p.seed, flare: 0.9 }, { k: 'hair', x: p.x, y: p.y, r: 22, seed: p.seed }]), clue: 'Man of 30, very dark skin, thighs, 5 days after a hot tub.', why: 'Every bump is a pustule with a hair through its center and a dusky halo.' },
  { id: 'sk', name: 'Seborrheic keratosis', mm: 30, lesions: [{ k: 'plaque', x: 118, y: 72, r: 46, hue: 'brown', s: 0.85, irr: 0.18, seed: 11, scale: 'greasy', aspect: 1.2 }, ...dots(118, 72, 40, 8, 3)], clue: 'Man of 70, brown skin, back, for years, stuck-on.', why: 'A waxy, stuck-on plaque with plugs, in an older adult. No HPV, no treatment needed.' },
];
function BumpOrWart() {
  const [i, setI] = useState(1); const [pick, setPick] = useState<string | null>(null); const [ok, setOk] = useState(0); const [n, setN] = useState(0);
  const p = BUMPS[i % BUMPS.length]; const opts = options(BUMPS.map((b) => b.id), p.id, 4, i + 3);
  const choose = (id: string) => { if (pick) return; setPick(id); setN(n + 1); if (id === p.id) setOk(ok + 1); };
  return (
    <Frame id="bump-or-wart" title="Bump or wart?" sub="Look at the surface: rough or smooth, dots or dimple, lines through or lines stopped." src={['vf-wart11', 'vf-msdmoll', 'vf-berger12']}>
      <ToneBar className="mb-3" />
      <Two
        a={<><SkinPatch lesions={p.lesions} title={pick ? p.name : 'Unknown bump'} w={240} h={140} mm={p.mm} site={p.site}>{p.over}</SkinPatch><p className="text-sm">{p.clue}</p></>}
        b={<>
          <div className="grid gap-2 sm:grid-cols-2">
            {opts.map((o) => { const b = BUMPS.find((x) => x.id === o) ?? p; return <button key={o} type="button" disabled={!!pick} onClick={() => choose(o)} className={cn('rounded-xl border p-3 text-left text-sm font-medium transition hover:border-primary', pick && o === p.id && 'border-emerald-500 bg-emerald-500/10', pick === o && o !== p.id && 'border-rose-500 bg-rose-500/10')}>{b.name}</button>; })}
          </div>
          {pick && <Verdict tone={pick === p.id ? 'ok' : 'warn'} title={pick === p.id ? `Right: ${p.name}` : `It is ${p.name.toLowerCase()}`}>{p.why}</Verdict>}
          <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{ok} of {n} right</span><Button onClick={() => { setI((i + 1) % 700); setPick(null); }} disabled={!pick}>Next bump</Button></div>
        </>}
      />
    </Frame>
  );
}

/* ───────────── 5. wart-odds ───────────── */
function WartOdds() {
  const [m, setM] = useState(3); const [site, setSite] = useState<WartSite>('common'); const [arm, setArm] = useState<WartArm>('cryo');
  const T = clampTone(useProgress((s) => s.tone));
  const nat = wartNatural(m) * 100; const W = WART[site]; const NAME: Record<WartArm, string> = { wait: 'Waiting', sa: 'Salicylic acid 40%, daily', cryo: 'Freezing every 2 weeks' }; const C: Record<WartArm, string> = { wait: 'hsl(220 10% 50%)', sa: AMBER, cryo: BLUE };
  const need = arm === 'wait' ? null : nnt(W[arm].pct, W.wait.pct); const shrink = 1 - wartNatural(m);
  return (
    <Frame id="wart-odds" title="Wart odds: freeze, acid or wait" sub="100 dots are 100 patients. Filled dots are cured." src={['vf-bruggink10', 'vf-bruggink13', 'vf-cochwart', 'vf-wart11', 'vf-cryo20']}>
      <Segmented value={site} onChange={setSite} options={[{ v: 'common', l: 'Common warts' }, { v: 'plantar', l: 'Plantar warts' }, { v: 'all', l: 'All together' }]} />
      <div className="my-3 grid grid-cols-3 gap-3">
        {(['wait', 'sa', 'cryo'] as WartArm[]).map((x) => (
          <button key={x} type="button" onClick={() => setArm(x)} aria-pressed={arm === x} className={cn('flex min-w-0 flex-col items-center gap-1 rounded-xl border p-2 text-center transition hover:border-primary', arm === x && 'border-primary bg-primary/5')}>
            <People n={W[x].pct} color={C[x]} label={NAME[x]} /><span className="text-lg font-bold tabular-nums">{W[x].pct}%</span><span className="text-xs">{NAME[x]}</span>{W[x].n && <span className="text-[10px] text-muted-foreground">{W[x].n}</span>}
          </button>
        ))}
      </div>
      <p className="mb-3 text-xs text-muted-foreground">Cured at 13 weeks, 240 patients in Dutch general practice, 2010.</p>
      <Two
        a={<>
          <Verdict tone={site === 'plantar' ? 'warn' : arm === 'wait' ? 'info' : 'ok'} title={site === 'plantar' ? 'On the sole nothing clearly beats waiting' : arm === 'wait' ? 'Waiting costs nothing and cures some' : `Treat ${need ?? 'many'} to cure one more than waiting does`}>
            {site === 'plantar' ? `30, 33 and 23% are too close to call. A second trial of 229 plantar warts found 14% cured with either treatment. Choose by pain and patience.` : arm === 'cryo' ? `${W.cryo.pct}% against ${W.wait.pct}%: a gain of ${W.cryo.pct - W.wait.pct} in 100.` : arm === 'sa' ? `${W.sa.pct}% against ${W.wait.pct}% here. Pooled trials against placebo do better: 73 against 48%, treat 4.` : 'Half of schoolchildren are free of warts at one year.'}
          </Verdict>
          <div className="rounded-xl border p-3 text-sm">
            <div className="mb-1 font-semibold">The price: {NAME[arm].toLowerCase()}</div>
            {arm === 'cryo' ? <Bullets items={['Pain for a day, often a blister. Hard freezing cures more (RR 1.90) and hurts more.', 'Pale or dark marks, most visible on brown and black skin, may stay.', 'No freezing over finger nerves, in poor circulation, or on a face.', 'Adding acid between sessions helps a little: RR 1.24 against acid alone.']} /> : arm === 'sa' ? <Bullets items={['5 minutes a night: soak, file, apply, cover. For up to 12 weeks.', 'Sore white skin around it: pause 2 days.', 'Not on the face, numb feet or poor circulation.']} /> : <Bullets items={['No pain, no mark, no visits.', 'Cover for swimming and contact sport, own towel.', 'Come back if it grows, bleeds or hurts.']} />}
          </div>
        </>}
        b={<>
          <ToneBar />
          <Slider label="Child, no treatment: months" value={m} min={0} max={24} onChange={setM} />
          <div className="grid grid-cols-[1fr_1.3fr] items-center gap-3">
            <People n={nat} color={GREEN} label={`Free of warts at ${m} months`} />
            <SkinPatch lesions={shrink > 0.06 ? wart(120, 74, 8 + 34 * shrink, 5) : [{ k: 'macule', x: 120, y: 74, r: 12, hue: T > 2 ? 'brown' : 'red', s: 0.15, soft: true }]} title={`One wart after ${m} months`} w={240} h={140} mm={30} />
          </div>
          <Stat label={`Schoolchildren free of all warts at ${m} months`} value={`${Math.round(nat)}%`} tone={GREEN} />
          <p className="text-xs text-muted-foreground">Half clear in 12 months, drawn as a steady rate. Younger children and children with darker skin cleared faster (HR 2.0, 1.3 to 2.9).</p>
        </>}
      />
    </Frame>
  );
}

/* ───────────── 6. molluscum-course ───────────── */
function MolluscumCourse() {
  const [m, setM] = useState(5); const [end, setEnd] = useState(13); const [f, setF] = useState({ eyelid: false, eczema: true, immune: false, bother: false, genitalAdult: false }); const [ageM, setAgeM] = useState(4);
  const T = clampTone(useProgress((s) => s.tone)); const c = molluscumCount(m, end); const plan = molluscumPlan({ ageY: ageM, ...f }); const left = molluscumLeft(m) * 100;
  const les = useMemo((): Lesion[] => {
    const R = scatter(34, 18, { x: 8, y: 8, w: 224, h: 122 }, 6, 11, 4); const L: Lesion[] = f.eczema && c.count > 0 ? [{ k: 'lichenified', x: 80, y: 80, r: 46, hue: 'brown', s: 0.45, soft: true, aspect: 1.5, seed: 4 }] : [];
    R.slice(0, 28).forEach((p, i) => {
      if (i < c.count) { const hot = c.inflamed && i % 5 < 3; L.push(hot ? { k: 'papule', x: p.x, y: p.y, r: p.r * 1.15, hue: 'red', s: 0.85, flare: 0.8, seed: p.seed } : { k: 'umbilicated', x: p.x, y: p.y, r: p.r * (f.immune ? 1.35 : 1), seed: p.seed }); if (hot && i % 2 === 0) L.push({ k: 'crust', x: p.x, y: p.y, r: p.r * 0.5, irr: 0.4, seed: p.seed }); } else if (c.inflamed || c.count === 0) L.push({ k: 'macule', x: p.x, y: p.y, r: p.r * 0.8, hue: T > 2 ? 'brown' : 'pale', s: 0.4, soft: true, seed: p.seed });
    }); return L;
  }, [c.count, c.inflamed, f.eczema, f.immune, T]);
  return (
    <Frame id="molluscum-course" title="Molluscum over two years" sub="Move the month. Watch one child, and the share of all children who still have it." src={['vf-olsen15', 'vf-bote', 'vf-berger12', 'vf-ycanth', 'vf-zelsuvmi', 'vf-cochmoll', 'vf-msdmoll']}>
      <ToneBar className="mb-3" />
      <Two
        a={<>
          <SkinPatch lesions={les} title={`${c.count} bumps at month ${m}${c.inflamed ? ', inflamed' : ''}`} w={240} h={140} mm={70} />
          <Slider label="Month" value={m} min={0} max={24} onChange={setM} />
          <Slider label="This child clears at month" value={end} min={6} max={24} onChange={setEnd} hint="Average 13.3, standard deviation 8.2" />
          <Verdict tone={c.count === 0 ? 'ok' : c.inflamed ? 'ok' : 'info'} title={c.count === 0 ? 'Clear. Faint marks fade.' : c.inflamed ? 'Inflamed: the beginning of the end' : `${c.count} bumps, quiet`}>{c.count === 0 ? 'No scar unless scratched open.' : c.inflamed ? 'Swollen and crusted because immunity has arrived. No antibiotic unless pus drains, honey crust forms or fever comes.' : `Swelling would be good news. In this child it starts around month ${c.flareAt}.`}</Verdict>
        </>}
        b={<>
          <Plot x={[0, 24]} y={[0, 100]} xTicks={[0, 6, 12, 18, 24]} yTicks={[0, 25, 50, 75, 100]} xLabel="Months" yLabel="Still have bumps, %" h={200} title={`${Math.round(left)}% still have bumps at month ${m}`}>
            {(sx, sy) => <g><path d={pathOf(Array.from({ length: 49 }, (_, i) => [i / 2, molluscumLeft(i / 2) * 100]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.4} />{[[18, 30], [24, 13]].map(([a, b]) => <g key={a}><circle cx={sx(a)} cy={sy(b)} r={4} fill={AMBER} /><text x={sx(a) - 4} y={sy(b) - 8} fontSize={10} textAnchor="end" fill="currentColor">{b}%</text></g>)}<line x1={sx(m)} x2={sx(m)} y1={sy(0)} y2={sy(100)} stroke="currentColor" strokeDasharray="3 3" opacity={0.6} /><circle cx={sx(m)} cy={sy(left)} r={4.5} fill={BLUE} /></g>}
          </Plot>
          <Slider label="Age" value={ageM} min={0} max={40} unit=" years" onChange={setAgeM} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Bothers child or family" on={f.bother} onChange={(v) => setF({ ...f, bother: v })} />
            <Toggle label="Eczema around bumps" on={f.eczema} onChange={(v) => setF({ ...f, eczema: v })} />
            <Toggle label="On the eyelid" on={f.eyelid} onChange={(v) => setF({ ...f, eyelid: v })} />
            <Toggle label="Giant, or weak immunity" on={f.immune} onChange={(v) => setF({ ...f, immune: v })} />
            <Toggle label="Adult, genital area" on={f.genitalAdult} onChange={(v) => setF({ ...f, genitalAdult: v })} />
          </div>
          <Verdict tone={plan.tone} title={plan.title}><Bullets items={plan.lines} /></Verdict>
        </>}
      />
    </Frame>
  );
}

/* ───────────── 7. ring-finder ───────────── */
type RingId = 'tinea' | 'ga' | 'nummular' | 'em' | 'scle' | 'pr' | 'pso' | 'eac' | 'poro';
interface RingInfo { id: RingId; name: string; scale: string; mm: number; course: string; koh: boolean; place: string; key: string }
const RINGS: RingInfo[] = [
  { id: 'tinea', name: 'Tinea corporis', scale: 'On the outer, leading edge', mm: 60, course: 'Grows over weeks, itches. A new kitten at home.', koh: true, place: 'arm of a girl of 7', key: 'Raised, scaly outer edge with small papules, clearing middle. KOH positive.' },
  { id: 'ga', name: 'Granuloma annulare', scale: 'None: smooth', mm: 40, course: 'Five months, no itch.', koh: false, place: 'back of the hand of a boy of 9', key: 'Firm beads in a circle, no scale at all.' },
  { id: 'nummular', name: 'Nummular eczema', scale: 'Crust and scale over the whole coin', mm: 60, course: 'Intense itch for 6 weeks, winter.', koh: false, place: 'shin of a man of 55', key: 'A filled coin that weeps and crusts. No clearing in the middle.' },
  { id: 'em', name: 'Erythema migrans', scale: 'None', mm: 160, course: 'Doubled in 5 days. Hiking in Connecticut.', koh: false, place: 'thigh of a woman of 34', key: 'Smooth, over 5 cm and growing by the day. Bull\'s eye in only about 9%.' },
  { id: 'scle', name: 'Subacute cutaneous lupus', scale: 'Fine, just inside the edge', mm: 100, course: 'Two months, after sun. Started terbinafine 6 weeks before.', koh: false, place: 'upper back and shoulders of a woman of 45', key: 'Rings that join into scallops on sun-exposed skin. Ask for drugs, test anti-Ro.' },
  { id: 'pr', name: 'Pityriasis rosea', scale: 'A collar inside the edge, pointing in', mm: 100, course: 'One larger patch, then a crop 10 days later.', koh: false, place: 'trunk of a youth of 16', key: 'Herald patch, then ovals along the skin lines with trailing scale. Test for syphilis if sexually active.' },
  { id: 'pso', name: 'Annular psoriasis', scale: 'Thick silvery plates on the whole rim', mm: 80, course: 'Comes and goes for years.', koh: false, place: 'elbow and hip of a man of 40', key: 'Thick, sharply cut rim with adherent plates. Look at scalp and nails.' },
  { id: 'eac', name: 'Erythema annulare centrifugum', scale: 'Trailing: on the inner side of the edge', mm: 90, course: 'Creeps outward for weeks, hardly itches.', koh: false, place: 'thigh and buttock of a woman of 50', key: 'Expanding ring with the scale lagging behind the edge. A reaction: look for tinea of the feet, drugs, infection.' },
  { id: 'poro', name: 'Porokeratosis', scale: 'One thin, raised, thread-like ridge', mm: 30, course: 'Years, many small rings on the legs.', koh: false, place: 'shin of a woman of 60', key: 'A fine keratin wall like a thread around a thin, slightly sunken center.' },
];
function ringArt(id: RingId, seed: number, T: number): { l: Lesion[]; over?: ReactNode } {
  const R = rng(seed + 3); const cx = 104 + R() * 30, cy = 68 + R() * 8, sd = Math.floor(R() * 900) + 1; const t = TONES[T];
  switch (id) {
    case 'tinea': return { l: [{ k: 'macule', x: cx, y: cy, r: 40, hue: 'brown', s: 0.22, soft: true, seed: sd }, { k: 'ring', x: cx, y: cy, r: 54, hue: 'red', s: 0.72, irr: 0.22, seed: sd }, ...around(15, cx, cy, 49, { k: 'papule', r: 3.6, hue: 'red', s: 0.85, seed: sd })], over: <g>{around(30, cx, cy, 55, { k: 'papule', r: 3, seed: sd }).map((p, i) => <path key={i} d={blob(p.x, p.y, 2 + (i % 3), 0.7, i + sd, 1.4, 7)} fill={t.scale} opacity={0.85} />)}</g> };
    case 'ga': return { l: [...around(16, cx, cy, 44, { k: 'papule', r: 9, hue: 'red', s: 0.3, seed: sd }, 1.1)] };
    case 'nummular': return { l: [{ k: 'plaque', x: cx, y: cy, r: 46, hue: 'red', s: 0.62, irr: 0.12, seed: sd, scale: 'honey' }, ...scatter(14, sd, { x: cx - 32, y: cy - 32, w: 64, h: 64 }, 2, 3.4, 3).map((p): Lesion => ({ k: 'vesicle', x: p.x, y: p.y, r: p.r, seed: p.seed })), { k: 'excoriation', x: cx + 6, y: cy + 8, r: 18, rot: 35, seed: sd }] };
    case 'em': return { l: [{ k: 'macule', x: cx, y: cy, r: 60, hue: 'red', s: 0.5, irr: 0.12, seed: sd, aspect: 1.25 }, { k: 'macule', x: cx, y: cy, r: 44, hue: 'red', s: seed % 3 === 0 ? 0.12 : 0.34, soft: true, irr: 0.12, seed: sd, aspect: 1.25 }, { k: 'macule', x: cx, y: cy, r: 13, hue: 'red', s: 0.62, soft: true, seed: sd + 1 }] };
    case 'scle': return { l: ([[70, 50, 30], [114, 58, 33], [164, 52, 27], [92, 100, 26], [146, 98, 29]] as const).map(([x, y, r], i): Lesion => ({ k: 'ring', x, y, r, hue: 'red', s: 0.62, irr: 0.18, seed: sd + i, scale: 'collarette' })) };
    case 'pr': return { l: [{ k: 'ring', x: 62, y: 60, r: 26, hue: 'red', s: 0.5, irr: 0.1, seed: sd, aspect: 1.5, rot: -24, scale: 'collarette' }, ...([[140, 34], [186, 54], [134, 78], [178, 98], [100, 114], [214, 28]] as const).map(([x, y], i): Lesion => ({ k: 'plaque', x, y, r: 8.5, hue: 'red', s: 0.42, irr: 0.1, seed: sd + i, aspect: 1.7, rot: -24, scale: 'collarette' }))] };
    case 'pso': return { l: [{ k: 'ring', x: cx, y: cy, r: 54, hue: 'red', s: 0.85, irr: 0.12, seed: sd }, ...around(18, cx, cy, 47, { k: 'plaque', r: 10, hue: 'red', s: 0.8, irr: 0.25, seed: sd, scale: 'silvery' })] };
    case 'eac': return { l: [{ k: 'ring', x: cx, y: cy, r: 54, hue: 'red', s: 0.55, irr: 0.3, seed: sd }], over: <path d={blob(cx, cy, 54 * 0.72, 0.24, sd)} fill="none" stroke={t.scale} strokeWidth={3} strokeDasharray="9 3 14 2" opacity={0.85} /> };
    default: return { l: [{ k: 'macule', x: cx, y: cy, r: 46, hue: 'brown', s: 0.16, irr: 0.16, seed: sd }, { k: 'macule', x: 200, y: 112, r: 15, hue: 'brown', s: 0.2, irr: 0.16, seed: sd + 3 }], over: <g fill="none">{([[cx, cy, 46, sd], [200, 112, 15, sd + 3]] as const).map(([x, y, r, s2]) => <g key={r}><path d={blob(x, y, r, 0.16, s2)} stroke={lesionColor(T, 'brown', 0.95)} strokeWidth={4.4} /><path d={blob(x, y, r, 0.16, s2)} stroke={t.scale} strokeWidth={1.6} /></g>)}</g> };
  }
}
function RingFinder() {
  const [mode, setMode] = useState<'quiz' | 'study'>('quiz'); const [seed, setSeed] = useState(4); const [pick, setPick] = useState<RingId | null>(null); const [ask, setAsk] = useState<string[]>([]); const [sc, setSc] = useState({ ok: 0, n: 0, pts: 0 }); const [look, setLook] = useState<RingId>('tinea');
  const T = clampTone(useProgress((s) => s.tone));
  const right = RINGS[Math.floor(rng(seed * 31 + 7)() * RINGS.length) % RINGS.length]; const cur = mode === 'quiz' ? right : RINGS.find((r) => r.id === look) ?? RINGS[0];
  const art = ringArt(cur.id, mode === 'quiz' ? seed : 8, T); const opts = options(RINGS.map((r) => r.id), right.id, 4, seed) as RingId[];
  const choose = (id: RingId) => { if (pick) return; setPick(id); const good = id === right.id; setSc({ ok: sc.ok + (good ? 1 : 0), n: sc.n + 1, pts: sc.pts + (good ? Math.max(1, 4 - ask.length) : 0) }); };
  const next = () => { setSeed((seed + 1) % 5000); setPick(null); setAsk([]); };
  const Q: [string, string, string][] = [['scale', 'Where is the scale?', cur.scale], ['course', 'How long, and what else?', cur.course], ['koh', 'KOH of the edge', cur.koh ? 'Branching threads with cross-walls' : 'Negative']];
  return (
    <Frame id="ring-finder" title="Ring finder" sub="Nine diseases make rings. Read the edge: is there scale, and is it outside, inside or everywhere?" src={['vf-annular18', 'vf-tinea14', 'vf-eac', 'vf-poro']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'quiz', l: 'Guess the ring' }, { v: 'study', l: 'Study all nine' }]} />
      <ToneBar className="my-3" />
      {mode === 'study' && <div className="mb-3 flex flex-wrap gap-1.5">{RINGS.map((r) => <button key={r.id} type="button" onClick={() => setLook(r.id)} aria-pressed={look === r.id} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition hover:border-primary', look === r.id && 'border-primary bg-primary/10')}>{r.name}</button>)}</div>}
      <Two
        a={<>
          <SkinPatch lesions={art.l} title={mode === 'quiz' && !pick ? 'Unknown ring' : cur.name} w={240} h={150} mm={cur.mm}>{art.over}</SkinPatch>
          <p className="text-sm">On the {cur.place}. <span className="text-muted-foreground">Check the ruler: this patch is {cur.mm} mm wide.</span></p>
          <svg viewBox="0 0 360 64" className="h-auto w-full" role="img" aria-label="Scale position from the inside of the ring to the outside">
            <title>Scale position from the inside of the ring to the outside</title>
            <text x={4} y={11} fontSize={10} fill="currentColor" className="text-muted-foreground">center</text><text x={356} y={11} fontSize={10} textAnchor="end" fill="currentColor" className="text-muted-foreground">normal skin</text>
            <path d="M4,52 H150 Q190,52 210,34 Q230,22 246,34 Q256,52 270,52 H356" fill={lesionColor(T, 'red', 0.4)} stroke="currentColor" strokeWidth={1} />
            {(mode === 'study' || pick || ask.includes('scale')) && (cur.scale.startsWith('None') ? <text x={228} y={20} fontSize={10} textAnchor="middle" fill="currentColor">no scale</text> : (cur.id === 'tinea' ? [250, 256, 262] : cur.id === 'nummular' ? [20, 60, 100, 140, 180, 226, 246] : cur.id === 'pso' ? [198, 210, 222, 234, 246] : cur.id === 'poro' ? [228] : [176, 186, 196]).map((x, i) => <path key={x} d={`M${x},${x < 170 ? 50 : x > 247 ? 46 : 40 - (x > 205 ? 10 : 0)} l${cur.id === 'poro' ? 0 : -6},-9 l${cur.id === 'poro' ? 3 : 9},${i % 2 ? 2 : 3}z`} fill="#e9e2d8" stroke="currentColor" strokeWidth={0.8} />))}
          </svg>
        </>}
        b={mode === 'study' ? <>
          <div className="text-lg font-semibold">{cur.name}</div>
          <div className="rounded-xl border p-3 text-sm"><b>Scale: </b>{cur.scale}.</div>
          <div className="rounded-xl border p-3 text-sm"><b>Story: </b>{cur.course}</div>
          <Verdict tone={cur.id === 'tinea' ? 'ok' : cur.id === 'em' || cur.id === 'scle' ? 'warn' : 'info'} title="The key">{cur.key}</Verdict>
        </> : <>
          <div className="space-y-1.5">
            {Q.map(([id, q, a]) => ask.includes(id) || pick ? <div key={id} className="rounded-xl bg-muted/60 px-3 py-2 text-sm"><b>{q}</b> {a}</div> : <button key={id} type="button" onClick={() => setAsk([...ask, id])} className="flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition hover:border-primary"><Eye className="h-4 w-4" /> {q} <span className="ml-auto text-xs text-muted-foreground">costs 1 point</span></button>)}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {opts.map((o) => <button key={o} type="button" disabled={!!pick} onClick={() => choose(o)} className={cn('rounded-xl border p-3 text-left text-sm font-medium transition hover:border-primary', pick && o === right.id && 'border-emerald-500 bg-emerald-500/10', pick === o && o !== right.id && 'border-rose-500 bg-rose-500/10')}>{RINGS.find((r) => r.id === o)?.name}</button>)}
          </div>
          {pick && <Verdict tone={pick === right.id ? 'ok' : 'warn'} title={pick === right.id ? `Right: ${right.name}` : `It is ${right.name.toLowerCase()}`}>{right.key}{pick !== right.id && <span className="block">For {(RINGS.find((r) => r.id === pick) ?? right).name.toLowerCase()} the scale would be: {(RINGS.find((r) => r.id === pick) ?? right).scale.toLowerCase()}.</span>}</Verdict>}
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="text-muted-foreground">{sc.ok} of {sc.n} right, {sc.pts} {sc.pts === 1 ? 'point' : 'points'}</span><Button onClick={next} disabled={!pick}>Next ring</Button></div>
        </>}
      />
    </Frame>
  );
}

/* ───────────── 8. capitis-dose ───────────── */
type Scalp = 'dots' | 'gray' | 'kerion' | 'flake';
const SCALP: Record<Scalp, { l: string; les: Lesion[]; text: string }> = {
  dots: { l: 'Black dots', les: [{ k: 'macule', x: 120, y: 74, r: 48, hue: 'gray', s: 0.12, seed: 4, irr: 0.25 }, ...scatter(34, 9, { x: 76, y: 30, w: 88, h: 88 }, 2.2, 3, 5).map((p): Lesion => ({ k: 'brokenhair', x: p.x, y: p.y, r: 4.5, seed: p.seed }))], text: 'Hairs snapped at the skin: endothrix, usually T. tonsurans. No glow.' },
  gray: { l: 'Gray patch', les: [{ k: 'plaque', x: 120, y: 74, r: 48, hue: 'gray', s: 0.3, seed: 4, irr: 0.12, scale: 'fine' }, ...scatter(46, 19, { x: 78, y: 32, w: 84, h: 84 }, 2, 3, 3).map((p): Lesion => ({ k: 'hair', x: p.x, y: p.y, r: 8, hue: 'gray', s: 0.8, seed: p.seed }))], text: 'Dull stubble a few millimeters long: ectothrix, often M. canis from a kitten. Green under Wood lamp.' },
  kerion: { l: 'Kerion', les: [{ k: 'nodule', x: 120, y: 74, r: 52, hue: 'red', s: 0.7, irr: 0.25, seed: 7, aspect: 1.15, soft: true }, ...scatter(13, 23, { x: 78, y: 36, w: 84, h: 76 }, 3, 5, 6).map((p): Lesion => ({ k: 'pustule', x: p.x, y: p.y, r: p.r, seed: p.seed })), { k: 'crust', x: 134, y: 86, r: 14, irr: 0.5, seed: 9 }], text: 'Boggy, tender, draining. An immune reaction, not an abscess: no knife. Start today to save hair.' },
  flake: { l: 'Dandruff-like', les: [{ k: 'macule', x: 120, y: 74, r: 78, hue: 'gray', s: 0.1, soft: true, seed: 4, irr: 0.5, scale: 'fine' }, { k: 'macule', x: 60, y: 48, r: 30, hue: 'gray', s: 0.08, soft: true, seed: 8, scale: 'fine' }, { k: 'macule', x: 190, y: 100, r: 30, hue: 'gray', s: 0.08, soft: true, seed: 18, scale: 'fine' }], text: 'Diffuse scale with hardly any hair loss. Feel the neck: nodes raise the odds sevenfold.' },
};
function CapitisDose() {
  const [kg, setKg] = useState(18); const [bug, setBug] = useState<CapBug>('trichophyton'); const [drug, setDrug] = useState<CapDrug>('terbinafine'); const [face, setFace] = useState<Scalp>('dots');
  const r = capitis(drug, bug, kg); const span = drug === 'terbinafine' ? (bug === 'microsporum' ? 12 : 6) : drug === 'fluconazole' ? 6 : 12; const wx = (w: number) => 14 + (w / 14) * 332;
  return (
    <Frame id="capitis-dose" title="Scalp ringworm: drug, dose, weeks" sub="Weight and fungus decide. The scalp always needs treatment by mouth." src={['vf-capsum', 'vf-tcped', 'vf-cochcap', 'vf-griseo', 'vf-tinea14', 'vf-kerion']}>
      <Presets items={[{ l: 'Boy 5, black dots', v: [18, 'trichophyton', 'terbinafine', 'dots'] }, { l: 'Girl 4, new kitten', v: [16, 'microsporum', 'griseoMicro', 'gray'] }, { l: 'Girl 8, boggy lump', v: [27, 'trichophyton', 'terbinafine', 'kerion'] }, { l: 'Teen, culture pending', v: [52, 'unknown', 'griseoMicro', 'flake'] }] as { l: string; v: [number, CapBug, CapDrug, Scalp] }[]} onPick={([w, b, d, f]) => { setKg(w); setBug(b); setDrug(d); setFace(f); }} />
      <ToneBar className="mb-3" />
      <Two
        a={<>
          <SkinPatch lesions={[...SCALP[face].les, ...(face === 'flake' ? scatter(90, 3, { x: 4, y: 12, w: 230, h: 120 }, 1, 2, 2) : scatter(150, 3, { x: 4, y: 12, w: 230, h: 126 }, 1, 2, 1).filter((p) => Math.hypot((p.x - 120) / 1.1, p.y - 74) > 50)).map((p): Lesion => ({ k: 'hair', x: p.x, y: p.y, r: 20, rot: -60 - (p.seed % 25), seed: p.seed }))]} title={`Scalp: ${SCALP[face].l}`} w={240} h={150} mm={60} />
          <Segmented value={face} onChange={setFace} options={(Object.keys(SCALP) as Scalp[]).map((v) => ({ v, l: SCALP[v].l }))} />
          <p className="text-sm">{SCALP[face].text}</p>
          <Slider label="Weight" value={kg} min={6} max={90} unit=" kg" onChange={setKg} />
          <Segmented value={bug} onChange={setBug} label="Fungus" options={[{ v: 'trichophyton', l: 'Trichophyton' }, { v: 'microsporum', l: 'Microsporum' }, { v: 'unknown', l: 'Not yet known' }]} />
          <Segmented value={drug} onChange={setDrug} label="Drug" options={[{ v: 'terbinafine', l: 'Terbinafine' }, { v: 'griseoMicro', l: 'Griseofulvin micro' }, { v: 'griseoUltra', l: 'Griseofulvin ultra' }, { v: 'fluconazole', l: 'Fluconazole' }]} />
        </>}
        b={<>
          <Verdict tone={r.fit} title={r.label}>{r.mL && <span className="block">{r.mL}.</span>}{r.weeks && <span className="block">{r.weeks}.</span>}{r.note}</Verdict>
          {r.ok && (
            <svg viewBox="0 0 360 112" className="h-auto w-full" role="img" aria-label={`Plan over ${span} weeks`}>
              <title>{`Plan over ${span} weeks`}</title>
              {[0, 2, 4, 6, 8, 10, 12, 14].map((w) => <g key={w} className="text-muted-foreground"><line x1={wx(w)} x2={wx(w)} y1={14} y2={92} stroke="currentColor" strokeOpacity={0.15} /><text x={wx(w)} y={106} fontSize={10} textAnchor="middle" fill="currentColor">{w}</text></g>)}
              <rect x={wx(0)} y={18} width={wx(span) - wx(0)} height={16} rx={4} fill={TONE_HEX[r.fit]} opacity={0.85} /><text x={wx(0) + 6} y={30} fontSize={10} fill="#fff">by mouth, daily</text>
              <rect x={wx(0)} y={38} width={wx(4) - wx(0)} height={14} rx={4} fill={BLUE} opacity={0.75} /><text x={wx(0) + 6} y={49} fontSize={10} fill="#fff">shampoo, whole home</text>
              <rect x={wx(0)} y={56} width={wx(2) - wx(0)} height={14} rx={4} fill={AMBER} /><text x={wx(2) + 4} y={67} fontSize={10} fill="currentColor">no shared combs or hats, no wrestling</text>
              <path d={`M${wx(Math.min(4, span))},74 v14`} stroke={RED} strokeWidth={2} /><text x={wx(Math.min(4, span)) + 5} y={86} fontSize={10} fill="currentColor">look again, culture before you stop</text>
            </svg>
          )}
          <div className="text-xs text-muted-foreground">Weeks from the first dose. School: tomorrow.</div>
          <Plot x={[0, 4]} y={[0, 100]} h={170} yTicks={[0, 50, 100]} yLabel="Cured, %" title="Terbinafine against griseofulvin by fungus">
            {(sx, sy) => <g>{([[0.7, 52.1, 'T'], [1.3, 35.4, 'G'], [2.7, 34.7, 'T'], [3.3, 50.9, 'G']] as const).map(([x, v, l]) => <g key={x}><rect x={sx(x) - 18} y={sy(v)} width={36} height={sy(0) - sy(v)} fill={l === 'T' ? GREEN : AMBER} rx={3} /><text x={sx(x)} y={sy(v) - 4} fontSize={10} textAnchor="middle" fill="currentColor">{Math.round(v)}</text><text x={sx(x)} y={sy(0) - 5} fontSize={10} textAnchor="middle" fill="#fff">{l === 'T' ? 'terb' : 'gris'}</text></g>)}<text x={sx(1)} y={sy(0) + 14} fontSize={10} textAnchor="middle" fill="currentColor">T. tonsurans</text><text x={sx(3)} y={sy(0) + 14} fontSize={10} textAnchor="middle" fill="currentColor">Microsporum</text></g>}
          </Plot>
          <Bullets items={['ALT and AST before oral terbinafine; none in active liver disease.', 'Griseofulvin: with whole milk or a fatty meal; not in pregnancy or porphyria; may weaken the pill.', 'Look at every sibling, and at the cat if the patch glows.']} />
        </>}
      />
    </Frame>
  );
}

/* ───────────── 9. nail-gamble ───────────── */
function NailGamble() {
  const [share, setShare] = useState(60); const [matrix, setMatrix] = useState(true); const [nails, setNails] = useState(4); const [age, setAge] = useState(52); const [proven, setProven] = useState(false); const [liver, setLiver] = useState(false); const [drug, setDrug] = useState<NailDrug>('terb');
  const adv = nailAdvice({ share, matrix, nails, age, proven, liver }); const N = NAIL[drug]; const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T];
  const topY = 150 - (share / 100) * 104;
  return (
    <Frame id="nail-gamble" title="Nail fungus: what are the odds?" sub="Set the nail, prove the fungus, then look at what each drug really delivers." src={['vf-onycho21', 'vf-terblabel', 'vf-tavalabel', 'vf-efinakids']}>
      <Two
        a={<>
          <svg viewBox="0 0 240 170" className="mx-auto h-auto w-full max-w-[280px]" role="img" aria-label={`Toenail, ${share}% diseased${matrix ? ', matrix involved' : ''}`}>
            <title>{`Toenail, ${share}% diseased${matrix ? ', matrix involved' : ''}`}</title>
            <defs><clipPath id="vfnail"><path d="M76,46 Q120,28 164,46 L170,136 Q120,166 70,136Z" /></clipPath></defs>
            <path d="M50,170 V70 Q52,8 120,8 Q188,8 190,70 V170Z" fill={t.base} stroke={t.line} />
            <path d="M76,46 Q120,28 164,46 L170,136 Q120,166 70,136Z" fill={mix('#f6d9cf', t.base, 0.2)} stroke={t.line} />
            <path d="M88,46 Q120,34 152,46 Q120,66 88,46Z" fill="#fff" opacity={0.55} />
            <g clipPath="url(#vfnail)"><path d={`M60,170 V${topY} q15,-10 30,0 t30,0 t30,0 t30,0 V170Z`} fill="#c99b3a" opacity={0.85} />{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${74 + i * 11},150 V${topY + 8 + (i % 3) * 5}`} stroke="#7d5517" strokeWidth={1.6} opacity={0.55} />)}{matrix && <ellipse cx={120} cy={46} rx={34} ry={12} fill="#c99b3a" opacity={0.85} />}</g>
          </svg>
          <ToneBar />
          <Slider label="Share of the nail affected" value={share} min={5} max={100} step={5} unit="%" onChange={setShare} />
          <Slider label="Nails affected" value={nails} min={1} max={10} onChange={setNails} />
          <Slider label="Age" value={age} min={3} max={90} unit=" years" onChange={setAge} />
          <Toggle label="Matrix (base of the nail) involved" on={matrix} onChange={setMatrix} />
          <Toggle label="Fungus proven by PAS, KOH, culture or PCR" on={proven} onChange={setProven} />
          <Toggle label="Chronic or active liver disease" on={liver} onChange={setLiver} />
        </>}
        b={<>
          <Verdict tone={adv.tone} title={adv.title}><Bullets items={adv.why} /></Verdict>
          <Segmented value={drug} onChange={setDrug} label="Show the odds of" options={(Object.keys(NAIL) as NailDrug[]).map((v) => ({ v, l: NAIL[v].name.replace(' tablets', '').replace(' lacquer', '') }))} />
          <div className="grid grid-cols-[1fr_1.4fr] items-center gap-3">
            <People n={N.cure[0]} hi={N.cure[1]} color={drug === 'terb' ? GREEN : drug === 'none' ? 'hsl(220 10% 50%)' : BLUE} label={N.name} />
            <div className="space-y-1 text-sm">
              <div className="text-lg font-bold tabular-nums">{`${N.cure[0]} to ${N.cure[1]}%`}</div>
              <div>{N.what}{N.vehicle[1] > 0 ? `, against ${N.vehicle[0]} to ${N.vehicle[1]}% with plain vehicle` : ''}.</div>
              {N.weeks && <div className="text-muted-foreground">{N.weeks}. From: {N.from}.</div>}
              <div className="text-xs text-muted-foreground">Pale dots: the spread between trials.</div>
            </div>
          </div>
          <Verdict tone="info" title="Read the words, not only the number">Clinical cure (looks clear) is an easier goal than complete cure (looks clear and the lab is negative), so the tablet and lacquer figures are not on the same scale. After success 20 to 25% come back: treat the feet, dry the shoes.</Verdict>
          {nails === 1 && <Verdict tone="warn" title="One dark or odd nail only?">A single pigmented or destroyed nail needs a melanoma and cancer check before any antifungal.</Verdict>}
        </>}
      />
    </Frame>
  );
}

/* ───────────── 10. fold-finder ───────────── */
interface Fold { id: string; name: string; les: Lesion[]; glow?: string; koh: string; smell: string; else_: string; who: string; key: string; rx: string }
const FOLDS: Fold[] = [
  { id: 'candida', name: 'Candida', who: 'Woman of 58, diabetes, under the breast', koh: 'Budding yeast and pseudohyphae', smell: 'Sour, slightly', else_: 'White patches on the tongue', key: 'Moist, fringed and surrounded by satellites.', rx: 'Azole or nystatin twice a day, dry the fold, check glucose.',
    les: [{ k: 'plaque', x: 120, y: 75, r: 34, hue: 'red', s: 0.75, irr: 0.4, seed: 5, aspect: 2.4, scale: 'collarette' }, ...scatter(26, 14, { x: 14, y: 22, w: 212, h: 26 }, 2.2, 4, 5).map((p): Lesion => ({ k: 'pustule', x: p.x, y: p.y, r: p.r, seed: p.seed, flare: 0.8 })), ...scatter(24, 34, { x: 14, y: 104, w: 212, h: 28 }, 2.2, 4, 5).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, seed: p.seed }))] },
  { id: 'erythrasma', name: 'Erythrasma', who: 'Man of 62, both groins, a year, no itch', koh: 'Negative', smell: 'None', else_: 'Soggy fourth toe webs', glow: '#ff6a5e', key: 'Flat, dry, brown, and coral red under Wood lamp.', rx: 'Erythromycin on the skin twice a day, or 250 mg by mouth four times a day for 2 weeks.',
    les: [{ k: 'macule', x: 120, y: 75, r: 40, hue: 'brown', s: 0.55, irr: 0.2, seed: 8, aspect: 2.3, scale: 'fine' }] },
  { id: 'inverse', name: 'Inverse psoriasis', who: 'Woman of 35, armpits and navel, for years', koh: 'Negative', smell: 'None', else_: 'Scale behind the ears, pitted nails', key: 'Razor-sharp, smooth, shiny. No satellites, hardly any scale.', rx: 'Mild steroid for days, then a calcineurin inhibitor. See psoriasis.',
    les: [{ k: 'plaque', x: 120, y: 75, r: 36, hue: 'red', s: 0.85, irr: 0.06, seed: 6, aspect: 2.3 }] },
  { id: 'tinea', name: 'Tinea cruris', who: 'Student of 19, inner thighs, football', koh: 'Branching threads with cross-walls', smell: 'None', else_: 'Scaly soles', key: 'A scaly edge that creeps away from the fold and leaves a clearer center. Scrotum spared.', rx: 'Terbinafine cream once a day for a week, and treat the feet.',
    les: [{ k: 'macule', x: 120, y: 78, r: 40, hue: 'brown', s: 0.25, soft: true, seed: 9, aspect: 2 }, { k: 'ring', x: 120, y: 78, r: 54, hue: 'red', s: 0.7, irr: 0.25, seed: 9, aspect: 1.75, scale: 'leading' }] },
  { id: 'strep', name: 'Streptococcus', who: 'Baby of 5 months, neck fold, cranky', koh: 'Negative', smell: 'Foul', else_: 'Low fever', key: 'Weeping, raw, sharply cut and painful, with a bad smell. No satellites.', rx: 'Swab, then penicillin or cephalexin by mouth.',
    les: [{ k: 'erosion', x: 120, y: 75, r: 28, irr: 0.22, seed: 7, aspect: 3 }, { k: 'crust', x: 66, y: 84, r: 8, irr: 0.5, seed: 3 }, { k: 'crust', x: 182, y: 66, r: 6, irr: 0.5, seed: 9 }] },
  { id: 'hailey', name: 'Hailey-Hailey disease', who: 'Man of 31, armpits and groin each summer, his father too', koh: 'Negative', smell: 'Musty when wet', else_: 'White lines along the nails', key: 'Cracked, painful erosions like dry mud, in a family, worse with sweat.', rx: 'Biopsy. Keep cool, topical steroid in bursts, treat added infection.',
    les: [{ k: 'plaque', x: 120, y: 75, r: 36, hue: 'red', s: 0.55, irr: 0.35, seed: 12, aspect: 2.2 }, ...line(6, 52, 62, 188, 90, { k: 'excoriation', r: 18, rot: 70, seed: 4 }), { k: 'erosion', x: 96, y: 82, r: 11, irr: 0.5, seed: 8 }, { k: 'erosion', x: 154, y: 66, r: 9, irr: 0.5, seed: 18 }] },
];
function FoldFinder() {
  const [i, setI] = useState(0); const [lamp, setLamp] = useState(false); const [seen, setSeen] = useState<string[]>([]); const [pick, setPick] = useState<string | null>(null); const [ok, setOk] = useState(0); const [n, setN] = useState(0);
  const f = FOLDS[[1, 0, 4, 3, 5, 2][i % 6]]; const T = clampTone(useProgress((s) => s.tone));
  const tests: [string, string, string][] = [['koh', 'KOH scraping', f.koh], ['smell', 'Smell', f.smell], ['else', 'Look elsewhere', f.else_]];
  const choose = (id: string) => { if (pick) return; setPick(id); setN(n + 1); if (id === f.id) setOk(ok + 1); };
  const main = f.les[0];
  return (
    <Frame id="fold-finder" title="What is in the fold?" sub="Six diseases share one address. Look at the edge, the satellites and the glow, then decide." src={['vf-intertrigo', 'vf-hailey', 'vf-tinea14']}>
      <ToneBar className="mb-3" />
      <Two
        a={<>
          <SkinPatch lesions={f.les} title={pick ? f.name : lamp ? 'Fold under Wood lamp' : 'Unknown fold rash'} w={240} h={150} mm={120}>
            <path d="M0,76 Q60,68 120,76 T240,74" fill="none" stroke={mix(TONES[T].line, '#000000', 0.4)} strokeWidth={2.2} opacity={0.7} />
            {lamp && <><rect width={240} height={150} fill="#12083a" opacity={0.86} />{f.glow ? <path d={blob(main.x, main.y, main.r, main.irr ?? 0.2, main.seed ?? 1, main.aspect ?? 1)} fill={f.glow} opacity={0.8} /> : <path d={blob(main.x, main.y, main.r, main.irr ?? 0.2, main.seed ?? 1, main.aspect ?? 1)} fill="#2a1a66" opacity={0.6} />}</>}
          </SkinPatch>
          <p className="text-sm">{f.who}.</p>
          <Toggle label="Wood lamp" on={lamp} onChange={setLamp} hint={lamp ? (f.glow ? 'Coral red' : 'No glow') : 'Dark room, 10 cm away'} />
        </>}
        b={<>
          <div className="space-y-1.5">{tests.map(([id, l, a]) => seen.includes(id) || pick ? <div key={id} className="rounded-xl bg-muted/60 px-3 py-2 text-sm"><b>{l}:</b> {a}</div> : <button key={id} type="button" onClick={() => setSeen([...seen, id])} className="flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition hover:border-primary"><Eye className="h-4 w-4" /> {l}</button>)}</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{FOLDS.map((x) => <button key={x.id} type="button" disabled={!!pick} onClick={() => choose(x.id)} className={cn('rounded-xl border p-2.5 text-left text-sm font-medium transition hover:border-primary', pick && x.id === f.id && 'border-emerald-500 bg-emerald-500/10', pick === x.id && x.id !== f.id && 'border-rose-500 bg-rose-500/10')}>{x.name}</button>)}</div>
          {pick && <Verdict tone={pick === f.id ? 'ok' : 'warn'} title={pick === f.id ? `Right: ${f.name}` : `It is ${f.name}`}>{f.key} <b>Treat:</b> {f.rx}</Verdict>}
          <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{ok} of {n} right</span><Button disabled={!pick} onClick={() => { setI((i + 1) % 600); setPick(null); setSeen([]); setLamp(false); }}>Next fold</Button></div>
        </>}
      />
    </Frame>
  );
}

/* ───────────── 11. versicolor-lab ───────────── */
function VersicolorLab() {
  const [week, setWeek] = useState(0); const [sun, setSun] = useState(1); const [pale, setPale] = useState(true); const [treated, setTreated] = useState(false); const [scratch, setScratch] = useState(false); const [lamp, setLamp] = useState(false);
  const v = versicolor(week, treated, sun, pale); const T = clampTone(useProgress((s) => s.tone));
  const spots = useMemo(() => scatter(38, 27, { x: 4, y: 4, w: 232, h: 130 }, 6, 16, -4), []);
  const les: Lesion[] = v.contrast < 0.05 ? [] : spots.map((p): Lesion => ({ k: 'macule', x: p.x, y: p.y, r: p.r, hue: pale ? 'pale' : 'brown', s: v.contrast, irr: 0.18, seed: p.seed, aspect: 1.15, ...(scratch && v.scale > 0.15 ? { scale: 'fine' as const } : {}) }));
  const yeastN = Math.round(26 * v.scale);
  return (
    <Frame id="versicolor-lab" title="Tinea versicolor: yeast first, color later" sub="Treat it, move the weeks and see which of the two comes back to normal first." src={['vf-pv22', 'vf-msdtv', 'vf-keto']}>
      <Presets items={[{ l: 'Today, untreated', v: [0, false, true, 1] }, { l: '4 weeks after treatment', v: [4, true, true, 1] }, { l: '5 months after', v: [22, true, true, 1] }, { l: 'Brown spots', v: [0, false, false, 0] }] as { l: string; v: [number, boolean, boolean, number] }[]} onPick={([w, t, p, s]) => { setWeek(w); setTreated(t); setPale(p); setSun(s); setScratch(true); }} />
      <ToneBar className="mb-3" />
      <Two
        a={<>
          <SkinPatch lesions={les} title={v.text} w={240} h={140} mm={120}>
            {sun > 0 && <rect width={240} height={140} fill="#5a2c0c" opacity={0.035 * sun * (T < 4 ? 1.6 : 1)} pointerEvents="none" />}
            {lamp && <><rect width={240} height={140} fill="#12083a" opacity={0.84} />{v.yeast && spots.slice(0, 26).map((p) => <path key={p.seed} d={blob(p.x, p.y, p.r, 0.18, p.seed, 1.15)} fill="#d8a53a" opacity={0.75 * v.scale} />)}</>}
          </SkinPatch>
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Scratch the skin" on={scratch} onChange={setScratch} hint={scratch ? (v.scale > 0.15 ? 'Fine powdery scale' : 'No scale') : undefined} /><Toggle label="Wood lamp" on={lamp} onChange={setLamp} hint={lamp ? (v.yeast ? 'Gold to copper glow' : 'No glow') : undefined} /></div>
          <Segmented value={pale ? 'p' : 'd'} onChange={(x) => setPale(x === 'p')} options={[{ v: 'p', l: 'Pale type' }, { v: 'd', l: 'Dark type' }]} />
          <Toggle label="Treated: selenium sulfide, 7 days" on={treated} onChange={setTreated} />
          <Slider label="Week" value={week} min={0} max={52} onChange={setWeek} />
          <Slider label="Sun" value={sun} min={0} max={3} onChange={setSun} hint="More sun darkens normal skin, so pale spots stand out more at first" />
        </>}
        b={<>
          <div className="grid grid-cols-[1fr_1.2fr] items-center gap-3">
            <svg viewBox="0 0 140 140" className="h-auto w-full" role="img" aria-label={`KOH: ${v.yeast ? 'threads and round yeast' : 'negative'}`}>
              <title>{`KOH: ${v.yeast ? 'threads and round yeast' : 'negative'}`}</title>
              <circle cx={70} cy={70} r={66} fill="#e8eef4" stroke="#334155" strokeWidth={3} />
              {Array.from({ length: 9 }, (_, i) => <path key={i} d={blob(70 + Math.cos(i * 0.72) * 38, 70 + Math.sin(i * 0.72) * 38, 15, 0.4, i + 2, 1.2, 7)} fill="none" stroke="#9fb0c2" strokeWidth={0.7} />)}
              {scatter(26, 6, { x: 26, y: 26, w: 88, h: 88 }, 3, 4, 1).slice(0, yeastN).map((p, i) => i % 2 ? <g key={i}><circle cx={p.x} cy={p.y} r={3.1} fill="#6f8fb5" stroke="#27405f" strokeWidth={0.8} /><circle cx={p.x + 3.4} cy={p.y - 2.6} r={2} fill="#6f8fb5" stroke="#27405f" strokeWidth={0.8} /></g> : <path key={i} d={`M${p.x - 7},${p.y} q5,${i % 4 ? -6 : 6} 14,1`} stroke="#27405f" strokeWidth={2.6} fill="none" strokeLinecap="round" />)}
            </svg>
            <div className="text-sm"><b>KOH {v.yeast ? 'positive' : 'negative'}.</b> {v.yeast ? 'Short threads and round yeast: spaghetti and meatballs.' : 'Only skin cells left.'}</div>
          </div>
          <Plot x={[0, 52]} y={[0, 100]} h={180} xTicks={[0, 13, 26, 39, 52]} yTicks={[0, 50, 100]} xLabel="Weeks" yLabel="% of today" title="Yeast falls in weeks, color in months">
            {(sx, sy) => <g>
              <path d={pathOf(Array.from({ length: 53 }, (_, w) => [w, versicolor(w, treated, sun, pale).scale * 100]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.4} />
              <path d={pathOf(Array.from({ length: 53 }, (_, w) => [w, (versicolor(w, treated, sun, pale).contrast / Math.max(0.01, versicolor(0, treated, sun, pale).contrast)) * 100]), sx, sy)} fill="none" stroke={AMBER} strokeWidth={2.4} strokeDasharray="6 3" />
              <line x1={sx(week)} x2={sx(week)} y1={sy(0)} y2={sy(100)} stroke="currentColor" strokeDasharray="3 3" opacity={0.6} />
              <text x={sx(51)} y={sy(88)} textAnchor="end" fontSize={10} fill="currentColor">solid: scale and yeast; dashed: color</text>
            </g>}
          </Plot>
          <Verdict tone={v.yeast ? (treated ? 'info' : 'warn') : 'ok'} title={v.yeast ? (treated ? 'Being cured' : 'Active') : v.contrast > 0.12 ? 'Cured, still off color' : 'Cured, color back'}>{v.text}</Verdict>
          <p className="text-xs text-muted-foreground">{pale ? 'Pale type: azelaic acid from the yeast blocks tyrosinase, and melanosomes stay small.' : 'Dark type: mild inflammation and large melanosomes.'} The color curve is drawn to fit "months to a year or more"; no trial measured it week by week. Relapse reaches 80%: shampoo the trunk once a month.</p>
        </>}
      />
    </Frame>
  );
}

/* ───────────── 12. scabies-cycle ───────────── */
function Mite({ x, y, s, legs = 8, flip }: { x: number; y: number; s: number; legs?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      {Array.from({ length: legs }, (_, i) => <path key={i} d={i < legs / 2 ? `M${5 + (i % 2) * 2},${(i < legs / 4 ? -1 : 1) * 5} l${4 + (i % 2) * 2},${(i < legs / 4 ? -1 : 1) * 4}` : `M${-5 - (i % 2) * 3},${(i % 4 < 2 ? -1 : 1) * 5} l-5,${(i % 4 < 2 ? -1 : 1) * 4}`} stroke="#5b3419" strokeWidth={1.1} fill="none" />)}
      <ellipse rx={10} ry={7.5} fill="#e9d3ad" stroke="#7a5227" strokeWidth={0.9} /><path d="M9,-3 L14,0 L9,3Z" fill="#4a2510" />{[-5, -1, 3].map((q) => <path key={q} d={`M${q},-5 q1.6,5 0,10`} stroke="#b08a57" strokeWidth={0.6} fill="none" />)}
    </g>
  );
}
function ScabiesCycle() {
  const [day, setDay] = useState(28); const [repeat, setRepeat] = useState(false); const [drug, setDrug] = useState<ScabDrug>('ivermectin'); const [treat, setTreat] = useState(35); const [gap, setGap] = useState<'0' | '7' | '14'>('0'); const [home, setHome] = useState(true);
  const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T];
  const run = useMemo(() => scabiesRun(drug, treat, Number(gap), !home), [drug, treat, gap, home]);
  const last = run[90]; const cured = drug !== 'none' && last.adults + last.young + last.eggs < 0.05; const d = run[clamp(day, 0, 90)]; const itch = scabiesItch(day, repeat, drug === 'none' ? null : treat, cured);
  const eggs = Math.min(9, Math.round(d.eggs / 4 + (d.eggs > 0 ? 0.5 : 0))); const babies = Math.min(4, Math.ceil(d.young / 25)); const len = clamp(110 + d.adults * 7, 110, 210); const alive = d.adults >= 0.5;
  const dosed = drug !== 'none' && day >= treat; const onset = repeat ? 'days 1 to 4' : 'weeks 3 to 6';
  const verdict: [Tone4, string, string] = drug === 'none' ? ['warn', 'Untreated', 'About a dozen females keep going for months. Everyone who holds hands with this patient is next.']
    : cured ? ['ok', `Cured, and itchy until about day ${treat + (Number(gap) || 0) + 21}`, 'Two rounds, and the home treated the same day. Itch fades over 2 to 4 weeks: steroid cream, not more scabicide.']
    : !home ? ['stop', 'Back again: the home was not treated', 'New mites walk over from an untreated contact about two weeks later. This time the itch is there within days.']
    : ['stop', 'Back again: eggs survived', drug === 'ivermectin' ? 'Ivermectin does not kill eggs. They hatch in 3 to 4 days and lay in turn. Repeat on day 7 to 14.' : 'Permethrin kills most eggs, not all, and creams miss spots. Repeat after a week.'];
  return (
    <Frame id="scabies-cycle" title="Inside a burrow: 90 days of scabies" sub="Move the day, treat once or twice, and see what survives." src={['vf-dpdx', 'vf-scabsign', 'vf-cdcscab', 'vf-racgp', 'vf-cdcecto', 'vf-scabfail']}>
      <Presets items={[{ l: 'Silent month', v: [20, false, 'none', '0', true] }, { l: 'One dose only', v: [70, false, 'ivermectin', '0', true] }, { l: 'Two doses, whole home', v: [60, false, 'ivermectin', '7', true] }, { l: 'Child treated, home not', v: [70, false, 'permethrin', '7', false] }] as { l: string; v: [number, boolean, ScabDrug, '0' | '7' | '14', boolean] }[]} onPick={([dd, r, x, g, h]) => { setDay(dd); setRepeat(r); setDrug(x); setGap(g); setHome(h); setTreat(35); }} />
      <Two
        a={<>
          <svg viewBox="0 0 360 170" className="h-auto w-full rounded-xl" role="img" aria-label={`Skin section on day ${day}: ${alive ? 'live mite, eggs and feces in the burrow' : d.eggs > 0 ? 'no live adult, eggs left' : 'no live mites'}`}>
            <title>{`Burrow on day ${day}`}</title>
            <rect width={360} height={170} fill="#f1c9cb" /><path d="M0,14 q45,-6 90,0 t90,0 t90,0 t90,0 V66 H0Z" fill={mix('#f3dcc8', t.base, 0.4)} />{[24, 34, 44, 54].map((y) => <path key={y} d={`M0,${y} q45,-6 90,0 t90,0 t90,0 t90,0`} fill="none" stroke={t.line} strokeWidth={0.5} opacity={0.6} />)}
            <path d="M0,66 H360 V112 q-15,-16 -30,0 t-30,0 t-30,0 t-30,0 t-30,0 t-30,0 t-30,0 t-30,0 t-30,0 t-30,0 t-30,0 t-30,0Z" fill="#e3a9bd" /><path d="M0,112 q15,16 30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0" fill="none" stroke={mix('#8b4a6c', '#2a130c', T * 0.18)} strokeWidth={5} opacity={0.8} />
            {(alive || d.eggs > 0 || dosed) && <path d={`M40,12 q14,26 34,30 h${len} q14,2 14,12 q0,10 -14,10 h-${len} q-40,-6 -44,-50Z`} fill="#fff7ea" stroke="#a97c55" strokeWidth={0.8} opacity={dosed && !alive && d.eggs < 0.5 ? 0.35 : 0.95} />}
            {Array.from({ length: eggs }, (_, i) => <ellipse key={i} cx={92 + i * (len / 11)} cy={54} rx={5.2} ry={3.4} fill="#fffdf6" stroke="#8a6a44" strokeWidth={0.8} />)}
            {(alive || dosed) && Array.from({ length: 12 }, (_, i) => <circle key={i} cx={80 + (i * len) / 13} cy={60 + (i % 2)} r={1.3} fill="#6b3d1c" />)}
            {Array.from({ length: babies }, (_, i) => <Mite key={i} x={62 - i * 11} y={26 - i * 5} s={0.42} legs={6} />)}
            {alive && <Mite x={70 + len} y={54} s={1} />}{dosed && !alive && day <= treat + 14 && <g opacity={0.45} transform={`translate(${70 + len} 54) rotate(180)`}><Mite x={0} y={0} s={0.9} /></g>}
            {itch > 0.5 && scatter(Math.round(itch * 6), 61, { x: 2, y: 122, w: 356, h: 44 }, 1.8, 2.2, 2).map((q) => <circle key={q.seed} cx={q.x} cy={q.y} r={q.r} fill="#4a2a78" opacity={0.8} />)}
            <g fontSize={10} fill="#2b1a12"><text x={246} y={11}>horny layer</text><text x={6} y={84}>living epidermis</text><text x={6} y={166}>dermis{itch > 0.5 ? ', allergic cells' : ''}</text></g>
          </svg>
          <Slider label="Day since the first mite" value={day} min={0} max={90} onChange={setDay} />
          <div className="grid grid-cols-3 gap-2"><Stat label="Adult mites" value={d.adults < 0.5 ? 0 : Math.round(d.adults)} /><Stat label="Eggs" value={Math.round(d.eggs)} /><Stat label="Itch, 0 to 10" value={itch} tone={itch > 5 ? RED : undefined} /></div>
          <Plot x={[0, 90]} y={[0, 14]} h={190} xTicks={[0, 15, 30, 45, 60, 75, 90]} yTicks={[0, 5, 10]} xLabel="Day" yLabel="Mites and itch" title="Adult mites and itch over 90 days">
            {(sx, sy) => <g>
              <path d={pathOf(run.map((r, i) => [i, r.adults]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.4} /><path d={pathOf(run.map((_, i) => [i, scabiesItch(i, repeat, drug === 'none' ? null : treat, cured)]), sx, sy)} fill="none" stroke={RED} strokeWidth={2.2} strokeDasharray="6 3" />
              {drug !== 'none' && [treat, ...(gap === '0' ? [] : [treat + Number(gap)])].map((x) => <path key={x} d={`M${sx(x)},${sy(13.6)} l-5,-9 h10z M${sx(x)},${sy(13.6)} V${sy(0)}`} fill={GREEN} stroke={GREEN} strokeWidth={1} opacity={0.8} />)}
              <line x1={sx(day)} x2={sx(day)} y1={sy(0)} y2={sy(14)} stroke="currentColor" strokeDasharray="3 3" opacity={0.6} />
            </g>}
          </Plot>
          <p className="text-xs text-muted-foreground">Solid: adult females. Dashed: itch. Green: treatment. A drawing of the life cycle, not a forecast for one patient.</p>
        </>}
        b={<>
          <Segmented value={repeat ? 'r' : 'f'} onChange={(v) => setRepeat(v === 'r')} options={[{ v: 'f', l: 'First infestation' }, { v: 'r', l: 'Had it before' }]} />
          <Verdict tone="info" title={`Itch starts in ${onset}`}>{repeat ? 'The immune system remembers the mite.' : 'Until then the patient is well and already passing it on. That is why contacts without itch are treated too.'}</Verdict>
          <Segmented value={drug} onChange={setDrug} label="Treatment" options={[{ v: 'none', l: 'None' }, { v: 'permethrin', l: 'Permethrin 5%' }, { v: 'ivermectin', l: 'Ivermectin' }]} />
          {drug !== 'none' && <><Slider label="First treatment on day" value={treat} min={5} max={60} onChange={setTreat} /><Segmented value={gap} onChange={setGap} label="Second treatment" options={[{ v: '0', l: 'None' }, { v: '7', l: '7 days later' }, { v: '14', l: '14 days later' }]} /><Toggle label="Whole household treated the same day" on={home} onChange={setHome} /></>}
          <Verdict tone={verdict[0]} title={verdict[1]}>{verdict[2]}</Verdict>
          <Bullets items={['Egg to larva: 3 to 4 days. One female: 2 to 3 eggs a day for 1 to 2 months.', 'Ordinary scabies: 10 to 15 females on the whole body. Crusted: up to millions.', 'Failure in studies: 15% overall. Contacts and technique first, resistance last.']} />
        </>}
      />
    </Frame>
  );
}

/* ───────────── 13. scabies-map ───────────── */
const SITES: Record<Age, Record<string, number>> = {
  infant: { palm: 1, sole: 1, foot: 0.8, scalp: 0.7, scalpB: 0.7, cheeks: 0.5, neck: 0.5, nape: 0.6, axilla: 0.9, wrist: 0.8, abdomen: 0.6, groin: 0.8, buttocks: 0.6, ankle: 0.7, handB: 0.6, chest: 0.4, upperBack: 0.4 },
  child: { palm: 0.5, handB: 1, wrist: 1, elbow: 0.7, axilla: 0.9, abdomen: 0.8, groin: 0.8, buttocks: 0.8, ankle: 0.6, foot: 0.4 },
  adult: { handB: 1, wrist: 1, palm: 0.4, elbow: 0.7, axilla: 0.9, chest: 0.4, abdomen: 0.8, groin: 1, buttocks: 0.8, ankle: 0.5, knee: 0.3 },
};
const SITE_NOTE: Record<string, string> = { handB: 'Finger webs: the best place to find a burrow.', wrist: 'Inner wrist: burrows run along the creases.', palm: 'Pustules and blisters here in babies; burrows on the sides in older patients.', sole: 'Pustules on the soles are typical in babies.', axilla: 'Front fold of the armpit; nodules in babies.', groin: 'Itchy nodules on scrotum or penis are almost diagnostic.', scalp: 'Affected in babies, the very old and crusted scabies.', scalpB: 'Affected in babies, the very old and crusted scabies.', abdomen: 'Around the navel and along the belt.', chest: 'Around the nipples in women.', elbow: 'Over the point of the elbow.', buttocks: 'Lower buttocks, papules and nodules.', cheeks: 'Face: babies only, or crusted scabies.', ankle: 'Inner ankle and edge of the foot.' };
function ScabiesMap() {
  const [who, setWho] = useState<Age>('infant'); const [months, setMonths] = useState(7); const [kg, setKg] = useState(8); const [crust, setCrust] = useState(false); const [grade, setGrade] = useState<'1' | '2' | '3'>('1'); const [site, setSite] = useState('palm');
  const ageM = who === 'infant' ? months : who === 'child' ? 72 : 480; const p = scabiesPlan(ageM, kg, crust, Number(grade) as 1 | 2 | 3);
  const marks = crust ? { ...SITES[who], scalp: 0.9, scalpB: 0.9, cheeks: 0.5, handB: 1, palm: 1, elbow: 1, foot: 1, sole: 0.9, knee: 0.7 } : SITES[who];
  const set = (a: Age, w: number) => { setWho(a); setKg(w); };
  const zoneText = p.head ? 'Cream on scalp, face and body' : 'Cream from neck to toes';
  const T = clampTone(useProgress((s) => s.tone));
  const close: Lesion[] = crust ? [{ k: 'plaque', x: 120, y: 66, r: 56, hue: 'gray', s: 0.5, irr: 0.3, seed: 5, aspect: 1.5, scale: 'keratotic' }] : [{ k: 'burrow', x: 80, y: 46, r: 26, rot: 12, seed: 3 }, { k: 'burrow', x: 176, y: 88, r: 22, rot: -28, seed: 9 }, ...scatter(12, 41, { x: 10, y: 10, w: 220, h: 105 }, 3.5, 5.5, 14).map((q, i): Lesion => ({ k: who === 'infant' && i % 2 ? 'pustule' : 'papule', x: q.x, y: q.y, r: q.r, hue: 'red', s: T > 3 ? 0.5 : 0.7, seed: q.seed })), { k: 'excoriation', x: 128, y: 96, r: 18, rot: 40, seed: 5 }];
  return (
    <Frame id="scabies-map" title="Scabies by age: where to look, what to give" sub="Tap a site. The plan follows age, weight and crust." src={['vf-msdscab', 'vf-scabsign', 'vf-cdcscab', 'vf-ivermec', 'vf-msdscabtx', 'vf-natroba', 'vf-cdcecto']}>
      <ToneBar className="mb-3" />
      <Two
        a={<>
          <Segmented value={who} onChange={(a) => set(a, a === 'infant' ? 8 : a === 'child' ? 21 : 70)} options={[{ v: 'infant', l: 'Baby' }, { v: 'child', l: 'Child of 6' }, { v: 'adult', l: 'Adult' }]} />
          <BodyMap marks={marks} age={who} title={`Scabies sites, ${who}`} onPick={setSite} chosen={[site]} />
          <p className="text-sm" aria-live="polite"><b className="capitalize">{REGION_NAME[site] ?? site}.</b> {SITE_NOTE[site] ?? ((marks as Record<string, number>)[site] ? 'Papules and scratch marks, few mites.' : 'Rarely affected at this age.')}</p>
          <SkinPatch lesions={close} title={crust ? 'Crusted scabies' : 'Burrows and papules'} w={240} h={126} mm={40} />
          <p className="text-xs text-muted-foreground">{crust ? 'Gray, sandy crust over the knuckles, little itch.' : 'Two wavy burrows of 5 to 9 mm, with a mite at one end, among itchy papules.'}</p>
        </>}
        b={<>
          {who === 'infant' && <Slider label="Age" value={months} min={0} max={23} unit=" months" onChange={setMonths} />}
          <Slider label="Weight" value={kg} min={3} max={120} unit=" kg" onChange={setKg} />
          <Toggle label="Crusted scabies" on={crust} onChange={setCrust} hint="Thick crust, little itch, millions of mites" />
          {crust && <Segmented value={grade} onChange={setGrade} label="Severity" options={[{ v: '1', l: 'Mild' }, { v: '2', l: 'Severe' }, { v: '3', l: 'Very severe' }]} />}
          <Verdict tone={p.tone} title={p.title}><Bullets items={p.lines} /></Verdict>
          <div className="grid grid-cols-2 gap-2"><Stat label="Ivermectin 200 mcg/kg" value={kg < 15 ? 'Not under 15 kg' : `${ivermectinMg(kg)} mg`} /><Stat label="3 mg tablets (label table)" value={kg < 15 || ageM < 2 ? 'None' : ivermectinTabs(kg)} /></div>
          <p className="text-sm text-muted-foreground">{zoneText}.</p>
        </>}
      />
    </Frame>
  );
}

/* ───────────── 14. lice-product ───────────── */
const LICE_AGES: [number, string][] = [[1, '1 month'], [3, '3 months'], [8, '8 months'], [18, '18 months'], [36, '3 years'], [60, '5 years'], [84, '7 years'], [144, '12 years'], [420, 'Adult']];
const LICE_KG = [4, 6, 8.5, 11, 14, 18, 23, 41, 70];
function LiceProduct() {
  const [a, setA] = useState(5); const [kg, setKg] = useState(18); const [fail, setFail] = useState(false); const [nit, setNit] = useState(4); const [live, setLive] = useState(true);
  const age = LICE_AGES[clamp(a, 0, LICE_AGES.length - 1)]; const rows = liceOptions(age[0], kg, fail); const old = nit > 10;
  return (
    <Frame id="lice-product" title="Head lice: which product, when to repeat" sub="First a live louse, then the age, then the class." src={['vf-aaplice', 'vf-natroba']}>
      <Two
        a={<>
          <svg viewBox="0 0 360 120" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label={`Nit ${nit} mm from the scalp`}>
            <title>{`Nit ${nit} mm from the scalp`}</title>
            <rect x={0} y={96} width={360} height={24} fill={TONES[3].base} />
            {[60, 180, 300].map((x) => <path key={x} d={`M${x},98 q-6,-40 4,-96`} stroke="#2a1a12" strokeWidth={2.4} fill="none" />)}
            <g transform={`translate(${178 - Math.sin((nit / 20) * 2.6) * 2.4} ${96 - nit * 4.3})`}><ellipse cx={5} cy={0} rx={3.6} ry={6.5} fill={old ? '#ffffff' : '#d9b98a'} stroke="#6b4a2c" strokeWidth={0.9} transform="rotate(24 5 0)" /></g>
            <path d={`M206,96 V${96 - nit * 4.3}`} stroke="currentColor" strokeWidth={1} strokeDasharray="3 2" /><text x={212} y={Math.max(14, 96 - nit * 2.1)} fontSize={11} fill="currentColor">{nit} mm</text>
            {live && <g transform="translate(70 62)"><ellipse rx={5} ry={9} fill="#b9a58a" stroke="#4b3a26" /><circle cy={-11} r={3.4} fill="#b9a58a" stroke="#4b3a26" />{[-5, -1, 3].map((y) => <path key={y} d={`M-4,${y} l-6,-2 M4,${y} l6,-2`} stroke="#4b3a26" strokeWidth={1.2} />)}</g>}
          </svg>
          <Slider label="Nit distance from the scalp" value={nit} min={1} max={20} unit=" mm" onChange={setNit} />
          <Toggle label="Live, moving louse seen" on={live} onChange={setLive} />
          <Verdict tone={live ? 'warn' : 'ok'} title={live ? 'Active infestation: treat' : old ? 'Old, empty nits: no treatment' : 'Nits near the scalp, no live louse: comb and look again'}>{live ? 'Check everyone at home; treat those with live lice and those who share the bed. Stay in school.' : old ? 'Hair grows about 1 cm a month, so this egg was laid more than a month ago.' : 'Wet comb every few days for two weeks before you treat.'}</Verdict>
          <Slider label={`Age: ${age[1]}`} value={a} min={0} max={LICE_AGES.length - 1} onChange={(v) => { setA(v); setKg(LICE_KG[clamp(v, 0, 8)]); }} />
          <Slider label="Weight" value={kg} min={3} max={100} step={0.5} unit=" kg" onChange={setKg} />
          <Toggle label="Permethrin used correctly twice, live lice remain" on={fail} onChange={setFail} />
        </>}
        b={<div className="space-y-2" aria-live="polite">
          {rows.map((r) => (
            <div key={r.id} className={cn('rounded-xl border p-3 text-sm', r.fit === 'stop' && 'opacity-60')} style={{ borderLeft: `5px solid ${TONE_HEX[r.fit]}` }}>
              <div className="flex flex-wrap items-baseline justify-between gap-2"><b>{r.name}</b><span className="text-xs font-semibold" style={{ color: TONE_HEX[r.fit] }}>{({ ok: 'good choice', info: 'possible', warn: 'poor choice', stop: 'not at this age or weight' } as Record<Tone4, string>)[r.fit]}</span></div>
              {r.fit !== 'stop' && <div>{r.how}. <span className="text-muted-foreground">Again: {r.again.charAt(0).toLowerCase() + r.again.slice(1)}.</span></div>}
              <div className="text-xs text-muted-foreground">{r.why}</div>
            </div>
          ))}
        </div>}
      />
    </Frame>
  );
}

/* ───────────── 15. bite-pattern ───────────── */
const PATTERNS: { v: BitePattern; l: string }[] = [{ v: 'row', l: 'Rows or groups' }, { v: 'ankles', l: 'Clusters at ankles' }, { v: 'burrow', l: 'Short wavy thread' }, { v: 'track', l: 'Long winding track' }, { v: 'pustules', l: 'Stings, then pustules' }, { v: 'under', l: 'Under the swimsuit' }, { v: 'open', l: 'Bare skin after water' }, { v: 'single', l: 'One sore' }, { v: 'bullseye', l: 'One growing patch' }];
const WHERE: { v: BiteWhere; l: string }[] = [{ v: 'exposed', l: 'Bare arms, neck, face' }, { v: 'legs', l: 'Lower legs' }, { v: 'folds', l: 'Webs and folds' }, { v: 'soles', l: 'Feet or palms' }, { v: 'suit', l: 'Covered by swimwear' }, { v: 'anywhere', l: 'Elsewhere' }];
const SETS: { v: BiteSet; l: string }[] = [{ v: 'bed', l: 'Woke with it' }, { v: 'pets', l: 'Cat or dog' }, { v: 'home', l: 'Others at home' }, { v: 'beach', l: 'Beach sand' }, { v: 'sea', l: 'Sea bath' }, { v: 'lake', l: 'Lake' }, { v: 'lawn', l: 'Lawn' }, { v: 'woods', l: 'Woods' }];
const bitePapules = (pts: [number, number][], r = 8): Lesion[] => pts.flatMap(([x, y], i): Lesion[] => [{ k: 'papule', x, y, r, hue: 'red', s: 0.65, flare: 0.8, seed: 4 + i }, { k: 'macule', x, y, r: 1.4, hue: 'black', s: 0.8, seed: i + 1 }]);
const BITE_ART: Record<string, { l: Lesion[]; mm: number; track?: boolean }> = {
  bedbug: { l: bitePapules([[40, 40], [66, 50], [93, 58], [150, 90], [176, 98], [203, 104]]), mm: 120 },
  flea: { l: bitePapules([[60, 44], [76, 56], [58, 66], [96, 48], [150, 86], [166, 96], [148, 104], [186, 82]], 5.5), mm: 120 },
  scabies: { l: [{ k: 'burrow', x: 76, y: 50, r: 26, rot: 10, seed: 3 }, { k: 'burrow', x: 168, y: 86, r: 24, rot: -30, seed: 7 }, ...scatter(8, 4, { x: 12, y: 12, w: 216, h: 100 }, 3, 5, 20).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, seed: p.seed }))], mm: 40 },
  clm: { l: [], mm: 60, track: true },
  fireant: { l: around(8, 120, 62, 36, { k: 'pustule', r: 5, flare: 1.1, seed: 5 }, 1.5), mm: 60 },
  seabather: { l: scatter(46, 8, { x: 58, y: 6, w: 124, h: 112 }, 3, 5, 2).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, s: 0.7, seed: p.seed })), mm: 200 },
  swimmer: { l: scatter(46, 28, { x: 4, y: 6, w: 232, h: 112 }, 3, 5, 3).filter((p) => p.x < 56 || p.x > 184).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, s: 0.7, seed: p.seed })), mm: 200 },
  recluse: { l: [{ k: 'macule', x: 120, y: 62, r: 46, hue: 'red', s: 0.55, soft: true, irr: 0.3, seed: 4, aspect: 1.3 }, { k: 'macule', x: 120, y: 64, r: 30, hue: 'white', s: 0.45, soft: true, irr: 0.4, seed: 7, aspect: 1.2 }, { k: 'macule', x: 120, y: 66, r: 16, hue: 'blue', s: 0.85, irr: 0.45, seed: 9, aspect: 1.2 }], mm: 70 },
  tick: { l: [{ k: 'macule', x: 120, y: 62, r: 54, hue: 'red', s: 0.45, irr: 0.12, seed: 5, aspect: 1.25 }, { k: 'macule', x: 120, y: 62, r: 36, hue: 'red', s: 0.18, soft: true, seed: 5, aspect: 1.25 }, { k: 'macule', x: 120, y: 62, r: 10, hue: 'red', s: 0.65, seed: 8 }], mm: 160 },
};
const NOTREC: [string, string][] = [['Numerous', 'more than one sore'], ['Occurrence', 'no spider disturbed: not in clothes, shed or bed'], ['Timing', 'October to March'], ['Red center', 'the middle is red, not pale or blue'], ['Elevated', 'raised more than 1 cm'], ['Chronic', 'older than 3 months'], ['Large', 'over 10 cm'], ['Ulcerates early', 'open within the first week'], ['Swollen', 'and not on face or feet'], ['Exudative', 'wet or with pus']];
function BitePattern() {
  const [p, setP] = useState<BitePattern>('row'); const [w, setW] = useState<BiteWhere>('exposed'); const [s, setS] = useState<BiteSet>('bed'); const [open, setOpen] = useState<string | null>(null); const [rec, setRec] = useState<number[]>([]);
  const T = clampTone(useProgress((st) => st.tone)); const rank = rankBugs(p, w, s); const top = rank.find((x) => x.b.id === open) ?? rank[0]; const art = BITE_ART[top.b.id] ?? BITE_ART.bedbug;
  return (
    <Frame id="bite-pattern" title="Who bit you?" sub="Pattern, place on the body and setting. The best match rises to the top." src={['vf-bedbug', 'vf-papdn', 'vf-clm', 'vf-seabather', 'vf-fireant', 'vf-recluse', 'vf-flrecluse', 'vf-annular18']}>
      <Presets items={[{ l: 'Hotel in Miami', v: ['row', 'exposed', 'bed'] }, { l: 'Barefoot on the beach', v: ['track', 'soles', 'beach'] }, { l: 'Mowing the lawn', v: ['pustules', 'legs', 'lawn'] }, { l: '"Spider bite"', v: ['single', 'anywhere', 'home'] }] as { l: string; v: [BitePattern, BiteWhere, BiteSet] }[]} onPick={([a, b, c]) => { setP(a); setW(b); setS(c); setOpen(null); }} />
      <ToneBar className="mb-3" />
      <Two
        a={<>
          <Segmented value={p} onChange={(v) => { setP(v); setOpen(null); }} options={PATTERNS} label="Pattern" />
          <Segmented value={w} onChange={(v) => { setW(v); setOpen(null); }} options={WHERE} label="Where" />
          <Segmented value={s} onChange={(v) => { setS(v); setOpen(null); }} options={SETS} label="Setting" />
          <div className="space-y-1.5">
            {rank.slice(0, 4).map((x) => <button key={x.b.id} type="button" onClick={() => setOpen(x.b.id)} className={cn('flex w-full items-center gap-2 rounded-xl border p-2 text-left text-sm transition hover:border-primary', x.b.id === top.b.id && 'border-primary bg-primary/5')}><span className="relative h-2.5 w-16 shrink-0 overflow-hidden rounded-full bg-muted"><span className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${Math.round(x.share * 100)}%` }} /></span><b>{x.b.name}</b><span className="text-xs text-muted-foreground">{x.hits.length ? `fits ${x.hits.join(', ')}` : 'no fit'}</span></button>)}
          </div>
        </>}
        b={<>
          <SkinPatch lesions={art.l} title={top.b.name} w={240} h={126} mm={art.mm}>
            {art.track && <><path d="M36,92 q18,-44 44,-20 t40,2 t26,-34 t44,10" fill="none" stroke={lesionColor(T, 'red', 0.55)} strokeWidth={8} strokeLinecap="round" opacity={0.6} /><path d="M36,92 q18,-44 44,-20 t40,2 t26,-34 t44,10" fill="none" stroke={lesionColor(T, 'red', 0.95)} strokeWidth={3} strokeLinecap="round" /></>}
            {(top.b.id === 'seabather' || top.b.id === 'swimmer') && <path d="M56,0 Q60,60 56,126 M184,0 Q180,60 184,126" stroke="#2f6fb0" strokeWidth={2} strokeDasharray="5 4" fill="none" />}
          </SkinPatch>
          {(top.b.id === 'seabather' || top.b.id === 'swimmer') && <p className="text-xs text-muted-foreground">Dashed lines: the edges of the swimsuit.</p>}
          <Verdict tone={rank[0].share < 0.5 ? 'warn' : 'info'} title={`${top.b.name}${rank[0].share < 0.5 ? ' (weak match)' : ''}`}>{top.b.look}</Verdict>
          <div className="rounded-xl border p-3 text-sm"><b>Proof: </b>{top.b.proof}<br /><b>Do: </b>{top.b.act}</div>
          {(p === 'single' || top.b.id === 'recluse') && (
            <div className="rounded-xl border p-3">
              <div className="mb-2 text-sm font-semibold">NOT RECLUSE: tap what the sore shows</div>
              <div className="flex flex-wrap gap-1.5">{NOTREC.map(([h, x], i) => <button key={h} type="button" aria-pressed={rec.includes(i)} onClick={() => setRec(rec.includes(i) ? rec.filter((q) => q !== i) : [...rec, i])} className={cn('rounded-xl border px-2.5 py-1 text-left text-xs transition hover:border-primary', rec.includes(i) && 'border-primary bg-primary/10')}><b>{h}</b><span className="block text-muted-foreground">{x}</span></button>)}</div>
              <div className="mt-2"><Verdict tone={rec.length ? 'stop' : 'info'} title={rec.length ? `${rec.length} feature${rec.length > 1 ? 's' : ''} against a recluse bite` : 'Nothing against it yet'}>{rec.length ? 'Look for MRSA, herpes, pyoderma gangrenosum, tick disease or cancer instead. Pus means drain and culture.' : 'In Florida the spider is not established, so another cause is still more likely.'}</Verdict></div>
              {rec.length > 0 && <Button variant="outline" className="mt-2" onClick={() => setRec([])}><RotateCcw className="h-4 w-4" /> Clear</Button>}
            </div>
          )}
        </>}
      />
      <p className="mt-3 text-xs text-muted-foreground">{BUGS.length} causes compared. Pattern counts more than place or setting.</p>
    </Frame>
  );
}

export const TOOLS_VF: Record<string, () => ReactElement> = {
  'zoster-map': () => <ZosterMap />,
  'herpes-latency': () => <HerpesLatency />,
  'antiviral-dose': () => <AntiviralDose />,
  'wart-odds': () => <WartOdds />,
  'molluscum-course': () => <MolluscumCourse />,
  'bump-or-wart': () => <BumpOrWart />,
  'ring-finder': () => <RingFinder />,
  'capitis-dose': () => <CapitisDose />,
  'nail-gamble': () => <NailGamble />,
  'fold-finder': () => <FoldFinder />,
  'versicolor-lab': () => <VersicolorLab />,
  'scabies-cycle': () => <ScabiesCycle />,
  'scabies-map': () => <ScabiesMap />,
  'lice-product': () => <LiceProduct />,
  'bite-pattern': () => <BitePattern />,
};
