/* eslint-disable react-refresh/only-export-components */
import { useRef, useState, type KeyboardEvent, type PointerEvent as RPointer, type ReactElement } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Cite } from '@/components/ui/Cite';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { FaceMap } from '@/components/skin/FaceMap';
import { SkinSection } from '@/components/skin/Section';
import { BODY_H, BODY_W, REGION_NAME, regions, type Shape, type View } from '@/lib/body';
import { TONES, clampTone, lesionColor, mix, scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  DAY_ACTS, DRUGS, REACTIONS, agepBand, agepRows, agepScore, alarmCall, childChallengeMg, clamp, dayAdvance, dayDo, dayScore, dayStart, dressDay, dressSeverity, fitOf, hlaPlan,
  palmsToBsa, penFast, penRisk, rankDrugs, reaction, recurPlan, regiscarBand, regiscarRows, scortenItems, scortenMortality, sjsClass, tally, targetCall, tenFluid,
  type AgeBand, type AgepIn, type AlarmIn, type Ancestry, type DayAct, type DressCare, type Exposure, type HlaDrug, type Paint, type Painted, type ReactionId, type RecurIn, type ScortenIn, type ScoreRow, type TargetIn, type Three,
} from '@/lib/clinical/dr';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 45%)';
const VIOLET = 'hsl(275 55% 52%)';
const BLUE = 'hsl(212 75% 50%)';

function Presets<T>({ items, onPick, on }: { items: { l: string; v: T }[]; onPick: (v: T) => void; on?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => (
        <button key={p.l} type="button" onClick={() => onPick(p.v)} className={cn('rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5', on === p.l && 'border-primary bg-primary/10')}>{p.l}</button>
      ))}
    </div>
  );
}
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
const pressable = (fn: () => void) => ({ role: 'button', tabIndex: 0, onClick: fn, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });
function Points({ rows, tone }: { rows: ScoreRow[]; tone: string }) {
  return (
    <div className="space-y-1">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2 text-sm">
          <span className="flex h-6 w-9 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white" style={{ background: r.pts > 0 ? tone : r.pts < 0 ? '#64748b' : 'hsl(220 9% 62%)' }}>{r.pts > 0 ? `+${r.pts}` : r.pts}</span>
          <span className="min-w-0"><span className="font-medium">{r.label}</span>{r.note && <span className="text-xs text-muted-foreground"> ({r.note})</span>}</span>
        </div>
      ))}
    </div>
  );
}

/* ───────────── rashes on a 240 x 150 patch, 120 mm wide (2 units = 1 mm) ───────────── */
const BOX = { x: 4, y: 4, w: 232, h: 126 };
const spots = (n: number, seed: number, r0: number, r1: number, l: Omit<Lesion, 'x' | 'y' | 'r'>, gap = 1): Lesion[] => scatter(n, seed, BOX, r0, r1, gap).map((p) => ({ ...l, x: p.x, y: p.y, r: p.r, seed: p.seed }));
/** Pinhead pustules, evenly packed on the sheet of erythema, off the follicles. */
const pinheads = (n: number, seed: number): Lesion[] => spots(n, seed, 1.5, 2.3, { k: 'pustule' }, 2.5);
const exanthem: Lesion[] = [{ k: 'macule', x: 90, y: 60, r: 40, hue: 'red', s: 0.32, soft: true, irr: 0.6, seed: 4, aspect: 1.4 }, { k: 'macule', x: 175, y: 95, r: 30, hue: 'red', s: 0.32, soft: true, irr: 0.6, seed: 9, aspect: 1.3 }, ...spots(70, 21, 3, 6.5, { k: 'macule', hue: 'red', s: 0.62, irr: 0.26 }, 0.5), ...spots(26, 77, 2.4, 4.2, { k: 'papule', hue: 'red', s: 0.7, irr: 0.15 }, 4)];
const RASH: Record<ReactionId, { l: Lesion[]; text: string }> = {
  urticaria: { l: [{ k: 'wheal', x: 58, y: 48, r: 28, irr: 0.45, seed: 3, aspect: 1.25 }, { k: 'wheal', x: 150, y: 42, r: 22, irr: 0.5, seed: 8 }, { k: 'wheal', x: 190, y: 96, r: 27, irr: 0.5, seed: 14, aspect: 1.2 }, { k: 'wheal', x: 104, y: 104, r: 19, irr: 0.4, seed: 22 }], text: 'Raised, itchy wheals. On dark skin they are skin-colored swellings with little visible flush: feel for the edge.' },
  fixed: { l: [{ k: 'macule', x: 120, y: 68, r: 52, hue: 'red', s: 0.5, soft: true, irr: 0.12, seed: 2, aspect: 1.25 }, { k: 'plaque', x: 120, y: 68, r: 43, hue: 'violet', s: 0.62, irr: 0.1, seed: 2, aspect: 1.25 }, { k: 'macule', x: 118, y: 68, r: 22, hue: 'gray', s: 0.55, soft: true, irr: 0.3, seed: 6, aspect: 1.3 }], text: 'One sharply edged oval, dusky in the center, back at the same spot with every dose. It leaves a brown to slate mark.' },
  agep: { l: [{ k: 'macule', x: 120, y: 66, r: 84, hue: 'red', s: 0.6, irr: 0.2, seed: 5, aspect: 1.5, soft: true }, ...pinheads(150, 31)], text: 'Sheets of pinhead pustules on swollen erythema, first in the folds. On dark skin the base looks violet or brown.' },
  exanthem: { l: exanthem, text: 'Flat and raised spots, both sides alike, from the trunk outward, running together. On dark skin: violet-brown and easier to feel than to see.' },
  sslr: { l: [{ k: 'ring', x: 62, y: 50, r: 31, hue: 'red', s: 0.7, irr: 0.35, seed: 5 }, { k: 'macule', x: 62, y: 50, r: 17, hue: 'violet', s: 0.4, soft: true, seed: 7 }, { k: 'ring', x: 154, y: 46, r: 25, hue: 'red', s: 0.7, irr: 0.4, seed: 12 }, { k: 'macule', x: 154, y: 46, r: 12, hue: 'violet', s: 0.4, soft: true, seed: 3 }, { k: 'ring', x: 186, y: 100, r: 24, hue: 'red', s: 0.65, irr: 0.35, seed: 19 }, { k: 'wheal', x: 106, y: 102, r: 18, irr: 0.45, seed: 25, aspect: 1.2 }], text: 'Rings and wheals with a bruise-like center that stay for days, with fever and sore, swollen joints.' },
  sjs: { l: [...spots(26, 45, 7, 13, { k: 'atypicaltarget', irr: 0.35 }, 0.5), { k: 'flaccid', x: 84, y: 70, r: 24, irr: 0.18, seed: 4, aspect: 1.35 }, { k: 'erosion', x: 176, y: 88, r: 24, irr: 0.4, seed: 8, aspect: 1.3 }], text: 'Flat, dusky, ill-defined spots that join, then loose blisters and raw skin. It hurts more than it itches.' },
  dress: { l: [{ k: 'macule', x: 118, y: 66, r: 78, hue: 'red', s: 0.45, soft: true, irr: 0.4, seed: 3, aspect: 1.45 }, ...spots(80, 61, 3.5, 7, { k: 'papule', hue: 'red', s: 0.62, irr: 0.2 }, 0.2), ...spots(16, 15, 2, 4, { k: 'purpura', hue: 'violet', s: 0.75, irr: 0.3 }, 8)], text: 'A thick, infiltrated exanthem over half the skin with purple dots, a swollen face and fever. On dark skin duskiness and swelling show before erythema does.' },
};

/** Flat face chart that swells and erodes. puff 0 to 1. */
function PuffyFace({ puff, erosions = 0, title }: { puff: number; erosions?: number; title: string }) {
  const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T]; const p = clamp(puff, 0, 1);
  const skin = mix(t.base, lesionColor(T, 'red', 0.6), 0.35 * p);
  return (
    <FaceMap title={title} marks={{ cheek: p * 0.6, forehead: p * 0.35, upperlid: p * 0.5, lowerlid: p * 0.5, ...(erosions > 0 ? { vermilion: 1 } : {}), ...(erosions > 1 ? { innereye: 0.9, lowerlid: 0.9 } : {}) }} className="max-w-[210px]">
      <g pointerEvents="none">
        {p > 0.05 && [1, -1].map((s) => (
          <g key={s} transform={s < 0 ? 'translate(200 0) scale(-1 1)' : undefined}>
            <ellipse cx={55} cy={158} rx={8 + 9 * p} ry={18 + 10 * p} fill={skin} opacity={0.92} transform="rotate(-14 55 158)" /><path d={`M${50 - 8 * p},${136} Q${44 - 11 * p},162 ${60 - 5 * p},186`} stroke={t.line} strokeWidth={1} fill="none" />
            <ellipse cx={72} cy={86} rx={17} ry={3 + 8 * p} fill={skin} stroke={t.line} strokeWidth={0.6} /><ellipse cx={72} cy={102} rx={17} ry={3 + 8 * p} fill={skin} stroke={t.line} strokeWidth={0.6} />
            <path d={`M56,94 Q72,${94 + 2 * p} 87,94`} stroke={mix(t.line, '#000000', 0.4)} strokeWidth={1.6} fill="none" /><path d={`M57,${104 + 7 * p} Q72,${109 + 8 * p} 87,${104 + 7 * p}`} stroke={t.line} strokeWidth={0.8} fill="none" />
          </g>
        ))}
        {erosions > 0 && <g><path d="M80,158 C90,151 110,151 120,158 C112,168 88,168 80,158Z" fill="#8f1f27" /><path d="M84,157 l6,3 l5,-3 l6,4 l7,-4 l7,3" stroke="#2f0b0e" strokeWidth={2.4} fill="none" /></g>}
      </g>
    </FaceMap>
  );
}

/* ───────────── 1. drug-timeline ───────────── */
interface Chart { who: string; onset: number; r: ReactionId; list: Exposure[]; culprit: string; lesson: string }
const CHARTS: { l: string; v: Chart }[] = [
  { l: 'Man, 62, gout', v: { who: 'Brown skin. Burning eyes and sore mouth, then flat dusky spots that hurt.', onset: 60, r: 'sjs', culprit: 'allopurinol', lesson: 'Amoxicillin was started for the sore throat that was already the first day of SJS. Drugs given for the prodrome are the classic false suspects.', list: [{ drug: 'allopurinol', start: 41, stop: 60 }, { drug: 'colchicine', start: 41, stop: 60 }, { drug: 'amoxicillin', start: 58, stop: 60 }, { drug: 'acetaminophen', start: 58, stop: 60 }, { drug: 'metformin', start: -300, stop: 60 }, { drug: 'lisinopril', start: -500, stop: 60 }] } },
  { l: 'Girl, 9, epilepsy', v: { who: 'Dark brown skin. Fever, puffy face, thick rash, eosinophils 2400/µL.', onset: 58, r: 'dress', culprit: 'lamotrigine', lesson: 'Four weeks of lamotrigine sits in the DRESS window. The amoxicillin came after the fever.', list: [{ drug: 'lamotrigine', start: 30, stop: 58 }, { drug: 'amoxicillin', start: 55, stop: 58 }, { drug: 'ibuprofen', start: 56, stop: 58 }, { drug: 'cetirizine', start: 57, stop: 58 }, { drug: 'levetiracetam', start: -200, stop: 58 }, { drug: 'albuterol', start: -300, stop: 58 }] } },
  { l: 'Boy, 3, sore knees', v: { who: 'Light skin. Rings with a purple center for 2 days, fever, will not walk.', onset: 48, r: 'sslr', culprit: 'cefaclor', lesson: 'Day 8 of cefaclor is the textbook timing. The earlier amoxicillin course ended four weeks before.', list: [{ drug: 'cefaclor', start: 40, stop: 48 }, { drug: 'acetaminophen', start: 40, stop: 48 }, { drug: 'ibuprofen', start: 47, stop: 48 }, { drug: 'cetirizine', start: 47, stop: 48 }, { drug: 'amoxicillin', start: 10, stop: 20 }, { drug: 'albuterol', start: -100, stop: 48 }] } },
  { l: 'Woman, 55, pustules', v: { who: 'Very dark skin. Fever, violet-brown swelling of the groin with tiny white dots.', onset: 50, r: 'agep', culprit: 'amoxicillin', lesson: 'Two days after an aminopenicillin. Hydroxychloroquine also causes AGEP, but 7 weeks is too late.', list: [{ drug: 'amoxicillin', start: 48, stop: 50 }, { drug: 'hydroxychloroquine', start: 1, stop: 50 }, { drug: 'ondansetron', start: 48, stop: 50 }, { drug: 'pantoprazole', start: 45, stop: 50 }, { drug: 'amlodipine', start: -300, stop: 50 }, { drug: 'metformin', start: -200, stop: 50 }] } },
  { l: 'Teen, 16, on the ward', v: { who: 'Brown skin. Itchy spots on the trunk, no fever, eating well.', onset: 50, r: 'exanthem', culprit: 'tmpsmx', lesson: 'Day 9 of a sulfonamide antibiotic beats day 3 of vancomycin.', list: [{ drug: 'tmpsmx', start: 41, stop: 50 }, { drug: 'vancomycin', start: 47, stop: 50 }, { drug: 'ondansetron', start: 47, stop: 50 }, { drug: 'acetaminophen', start: 41, stop: 50 }, { drug: 'cetirizine', start: 49, stop: 50 }, { drug: 'albuterol', start: -400, stop: 50 }] } },
  { l: 'Man, 30, same spot', v: { who: 'Dark brown skin. The purple oval on his hand is back for the third time.', onset: 50, r: 'fixed', culprit: 'naproxen', lesson: 'A pill taken now and then is easily forgotten. Ask what was swallowed in the 48 hours before each attack.', list: [{ drug: 'naproxen', start: 49, stop: 50 }, { drug: 'cetirizine', start: 50, stop: 50 }, { drug: 'amoxicillin', start: 20, stop: 27 }, { drug: 'pantoprazole', start: 30, stop: 50 }, { drug: 'lisinopril', start: -90, stop: 50 }, { drug: 'metformin', start: -90, stop: 50 }] } },
];
const DAYS = 70; const X0 = 96, XW = 256;
const dx = (d: number) => X0 + (clamp(d, 0, DAYS) / DAYS) * XW;
const lat = (d: number) => Math.sqrt(clamp(d, 0, 90) / 90);

function DrugTimeline() {
  const [name, setName] = useState(CHARTS[0].l);
  const [c, setC] = useState<Chart>(CHARTS[0].v);
  const [sel, setSel] = useState(CHARTS[0].v.list[0].drug);
  const [guess, setGuess] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const svg = useRef<SVGSVGElement>(null); const drag = useRef<string | null>(null);
  const load = (l: string) => { const v = CHARTS.find((x) => x.l === l)?.v ?? CHARTS[0].v; setName(l); setC(v); setSel(v.list[0].drug); setGuess(null); setShow(false); };
  const setStart = (id: string, s: number) => setC((p) => ({ ...p, list: p.list.map((e) => (e.drug === id ? { ...e, start: Math.round(clamp(s, 0, DAYS)), stop: Math.max(e.stop, Math.round(clamp(s, 0, DAYS))) } : e)) }));
  const move = (e: RPointer) => {
    if (!drag.current || !svg.current) return; const b = svg.current.getBoundingClientRect(); if (b.width < 1) return;
    setStart(drag.current, ((((e.clientX - b.left) / b.width) * 360 - X0) / XW) * DAYS);
  };
  const r = reaction(c.r); const rank = rankDrugs(c.r, c.list, c.onset); const cur = c.list.find((e) => e.drug === sel) ?? c.list[0]; const L = c.onset - cur.start; const top = rank[0];
  const lo = c.onset - r.usual[1], hi = c.onset - r.usual[0]; const open = show || guess !== null; const H = 34 + c.list.length * 24 + 18;
  return (
    <Frame id="drug-timeline" title="Which drug did it?" sub="Read the chart, name the culprit, then drag the bars and watch the windows light up." src={['dr-yan25', 'dr-pcds', 'dr-cpic17', 'dr-kardaun13', 'dr-oh21', 'dr-fde21', 'dr-urtmulti12', 'dr-aaaai22']}>
      <Presets items={CHARTS.map((x) => ({ l: x.l, v: x.l }))} onPick={load} on={name} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <p className="text-sm"><b>{name}.</b> {c.who}</p>
          <svg ref={svg} viewBox={`0 0 360 ${H}`} className="h-auto w-full select-none" role="group" aria-label={`Medication chart with rash on day ${c.onset}`} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}>
            <title>{`Drug bars over ${DAYS} days; rash starts on day ${c.onset}`}</title>
            <rect x={dx(lo)} y={16} width={Math.max(4, dx(hi) - dx(lo))} height={H - 34} fill={`hsl(${r.hue} 75% 55%)`} opacity={0.2} rx={3} />
            <text x={Math.min(dx(lo) + 2, 262)} y={12} fontSize={9} fill="currentColor">start window: {r.short}</text>
            {[0, 14, 28, 42, 56, 70].map((d) => <g key={d} className="text-muted-foreground"><line x1={dx(d)} x2={dx(d)} y1={18} y2={H - 18} stroke="currentColor" strokeOpacity={0.15} /><text x={dx(d)} y={H - 5} fontSize={9} textAnchor="middle" fill="currentColor">{d}</text></g>)}
            {c.list.map((e, i) => {
              const y = 24 + i * 24; const f = fitOf(c.r, c.onset - e.start); const x1 = dx(e.start), x2 = Math.max(x1 + 5, dx(e.stop));
              const col = !open ? BLUE : f === 'usual' ? GREEN : f === 'wide' ? AMBER : '#8a8f98'; const mark = guess === e.drug;
              return (
                <g key={e.drug}>
                  <g {...pressable(() => { setSel(e.drug); if (!open) setGuess(e.drug); })} aria-label={`${open ? 'Select' : 'Accuse'} ${DRUGS[e.drug]?.name ?? e.drug}`} className="cursor-pointer outline-none focus-visible:underline">
                    <rect x={0} y={y - 3} width={92} height={20} rx={5} fill="currentColor" opacity={sel === e.drug ? 0.14 : 0.04} /><text x={5} y={y + 11} fontSize={10} fontWeight={mark || sel === e.drug ? 700 : 400} fill="currentColor">{DRUGS[e.drug]?.name ?? e.drug}</text>
                  </g>
                  <rect x={x1} y={y} width={x2 - x1} height={14} rx={4} fill={col} opacity={sel === e.drug ? 1 : 0.7} stroke={sel === e.drug ? 'currentColor' : 'none'} className="cursor-grab touch-none" onPointerDown={(ev) => { setSel(e.drug); drag.current = e.drug; ev.preventDefault(); }} />
                  {e.start < 0 && <text x={x1 + 4} y={y + 10.5} fontSize={9} fill="#ffffff" pointerEvents="none">◀ for months</text>}
                  {e.start >= 0 && <circle cx={x1 + 3} cy={y + 7} r={2.2} fill="#ffffff" pointerEvents="none" />}
                </g>
              );
            })}
            <line x1={dx(c.onset)} x2={dx(c.onset)} y1={14} y2={H - 16} stroke={RED} strokeWidth={2.2} strokeDasharray="5 3" /><text x={Math.min(dx(c.onset) + 4, 330)} y={H - 20} fontSize={9.5} fontWeight={700} fill={RED}>rash</text>
          </svg>
          {!open && <div className="flex flex-wrap items-center gap-2 text-sm"><span className="font-medium">Tap the name of the drug you would stop first.</span><Button variant="outline" onClick={() => setShow(true)}><Eye className="h-4 w-4" /> Show the ranking</Button></div>}
          {guess && <Verdict tone={guess === c.culprit ? 'ok' : 'warn'} title={guess === c.culprit ? `Yes: ${DRUGS[guess]?.name}` : `Not ${DRUGS[guess]?.name ?? guess}: look at ${DRUGS[c.culprit]?.name}`}>{c.lesson}</Verdict>}
          <div className="grid gap-3 sm:grid-cols-2">
            <Slider label={`${DRUGS[cur.drug]?.name ?? cur.drug}: first dose, day`} value={clamp(cur.start, 0, DAYS)} min={0} max={DAYS} onChange={(v) => setStart(cur.drug, v)} hint={cur.start < 0 ? 'started months ago; move to change' : 'or drag the bar'} />
            <Slider label="Rash starts, day" value={c.onset} min={1} max={DAYS} onChange={(onset) => setC({ ...c, onset })} accent={RED} />
          </div>
          <div>
            <div className="text-sm font-medium">{L < 0 ? `${DRUGS[cur.drug]?.name} began after the rash. It cannot be the cause.` : cur.start < 0 ? `${DRUGS[cur.drug]?.name}: months of use. Only the reactions that allow a long delay would fit, and none does.` : `${DRUGS[cur.drug]?.name}: ${L} day${L === 1 ? '' : 's'} from first dose to rash. Lit rows fit.`}</div>
            <svg viewBox="0 0 360 178" className="h-auto w-full" role="group" aria-label="Latency windows of seven drug reactions">
              <title>{`Latency windows; selected drug at ${Math.max(0, L)} days`}</title>
              {REACTIONS.map((q, i) => {
                const y = 6 + i * 22; const f = fitOf(q.id, L); const on = f === 'usual' || f === 'wide'; const X = (d: number) => X0 + lat(d) * XW; const w = Math.max(5, X(q.usual[1]) - X(q.usual[0]));
                return (
                  <g key={q.id} {...pressable(() => setC({ ...c, r: q.id }))} aria-label={`Show ${q.name}`} className="cursor-pointer outline-none" opacity={on ? 1 : 0.45}>
                    <rect x={0} y={y - 2} width={358} height={20} rx={5} fill={`hsl(${q.hue} 70% 50%)`} opacity={c.r === q.id ? 0.18 : 0.03} />
                    <text x={5} y={y + 11} fontSize={10} fontWeight={f === 'usual' ? 700 : 400} fill="currentColor">{q.short}{f === 'usual' ? ' ✓' : f === 'wide' ? ' ?' : ''}</text>
                    <rect x={X(q.wide[0])} y={y + 5} width={Math.max(6, X(q.wide[1]) - X(q.wide[0]))} height={6} rx={3} fill={`hsl(${q.hue} 70% 50%)`} opacity={0.35} /><rect x={X(q.usual[0])} y={y + 2} width={w} height={12} rx={3} fill={`hsl(${q.hue} 70% 48%)`} />
                  </g>
                );
              })}
              {L >= 0 && <line x1={X0 + lat(L) * XW} x2={X0 + lat(L) * XW} y1={2} y2={160} stroke="currentColor" strokeWidth={1.8} />}
              <g className="text-muted-foreground" fontSize={9}>{[0, 1, 3, 7, 14, 28, 56, 84].map((d) => <text key={d} x={X0 + lat(d) * XW} y={173} textAnchor="middle" fill="currentColor">{d}</text>)}<text x={4} y={173} fill="currentColor">days to onset</text></g>
            </svg>
            <p className="text-xs text-muted-foreground">Solid: usual window. Pale: possible. Tap a row to change the reaction.</p>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={RASH[c.r].l} title={`${r.name} on the chosen skin tone`} w={240} h={150} mm={120} />
          <p className="text-sm"><b>{r.name}.</b> {RASH[c.r].text}</p>
          <p className="text-xs text-muted-foreground">Time from first dose: {r.note}.</p>
          <ToneBar />
          {open && (
            <div aria-live="polite">
              <div className="mb-1 text-sm font-medium">Suspects for {r.short}, most likely first</div>
              <ol className="space-y-1.5">{rank.map((k, i) => (
                <li key={k.drug} className={cn('rounded-xl border p-2 text-sm', i === 0 && k.score > 0 && 'border-primary bg-primary/10', k.score === 0 && 'opacity-60')}>
                  <div className="flex items-center justify-between gap-2"><b>{i + 1}. {k.name}</b><span className="h-2 w-20 overflow-hidden rounded-full bg-muted"><span className="block h-2 rounded-full" style={{ width: `${(k.score / 6) * 100}%`, background: k.score >= 4.5 ? RED : k.score >= 3 ? AMBER : '#8a8f98' }} /></span></div>
                  <div className="text-xs text-muted-foreground">{k.why}.</div>
                </li>))}
              </ol>
              <p className="mt-2 text-xs text-muted-foreground">{top.score > 0 ? `Stop ${top.name} first.` : 'No drug on this chart fits. Ask about over-the-counter tablets, herbs and single doses.'} Rank = timing, then the drug's record for this reaction: a teaching rule. The formal score for SJS/TEN is ALDEN.</p>
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. alarm-check ───────────── */
const A0: AlarmIn = { face: false, mucosa: 0, pain: false, dusky: false, blister: false, pustules: false, fever: false, nodes: false, eos: 300, alt: 1 };
const ALARMS: { l: string; v: AlarmIn }[] = [
  { l: 'Itchy, well, day 9', v: A0 }, { l: 'Puffy face, week 4', v: { ...A0, face: true, fever: true, nodes: true, eos: 2400, alt: 6 } },
  { l: 'Sore eyes, burning skin', v: { ...A0, mucosa: 2, pain: true, dusky: true, fever: true } }, { l: 'Dots in the folds', v: { ...A0, pustules: true, fever: true } }, { l: 'Eosinophils only', v: { ...A0, eos: 900 } },
];
function AlarmCheck() {
  const [a, setA] = useState<AlarmIn>(ALARMS[1].v); const o = alarmCall(a); const set = (p: Partial<AlarmIn>) => setA({ ...a, ...p });
  const l: Lesion[] = [...exanthem, ...(a.dusky ? spots(12, 45, 8, 13, { k: 'atypicaltarget', irr: 0.35 }, 1) : []), ...(a.pustules ? pinheads(110, 31) : []), ...(a.blister ? [{ k: 'flaccid', x: 84, y: 66, r: 25, irr: 0.18, seed: 4, aspect: 1.35 }, { k: 'erosion', x: 178, y: 86, r: 23, irr: 0.4, seed: 8, aspect: 1.3 }] as Lesion[] : [])];
  return (
    <Frame id="alarm-check" title="Simple exanthem, or worse?" sub="Every drug rash starts as an exanthem. Ten checks decide whether it is allowed to stay one." src={['dr-yan25', 'dr-aaaai22', 'dr-bruggen24', 'dr-bad16']}>
      <Presets items={ALARMS} onPick={setA} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-center gap-2"><SkinPatch lesions={l} title={`Trunk skin: exanthem${a.dusky ? ', dusky spots' : ''}${a.blister ? ', loose blister and raw skin' : ''}${a.pustules ? ', pinhead pustules' : ''}`} w={240} h={150} mm={120} /><PuffyFace puff={a.face ? 0.9 : 0} erosions={a.mucosa} title={`Face: ${a.face ? 'swollen' : 'not swollen'}, ${a.mucosa} raw mucosal sites`} /></div>
          <ToneBar />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Skin hurts" hint="pain out of proportion" on={a.pain} onChange={(pain) => set({ pain })} /><Toggle label="Dusky spots" hint="gray-violet, flat" on={a.dusky} onChange={(dusky) => set({ dusky })} />
            <Toggle label="Blisters, or skin slides" hint="press sideways: Nikolsky sign" on={a.blister} onChange={(blister) => set({ blister })} /><Toggle label="Pinhead pustules" hint="folds first" on={a.pustules} onChange={(pustules) => set({ pustules })} />
            <Toggle label="Swollen face" hint="lids, ears, cheeks" on={a.face} onChange={(face) => set({ face })} /><Toggle label="Nodes at 2 or more sites" hint="over 1 cm" on={a.nodes} onChange={(nodes) => set({ nodes })} /><Toggle label="Fever 38.5 °C or more" on={a.fever} onChange={(fever) => set({ fever })} />
          </div>
          <Slider label="Raw mucosal sites" value={a.mucosa} min={0} max={3} onChange={(mucosa) => set({ mucosa })} hint="eyes, mouth, genital" />
          <Slider label="Eosinophils" value={a.eos} min={0} max={5000} step={100} unit="/µL" onChange={(eos) => set({ eos })} hint="700 counts" />
          <Slider label="ALT" value={a.alt} min={0.5} max={20} step={0.5} unit=" x upper limit" onChange={(alt) => set({ alt })} />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={o.tone} title={o.title}>{o.fired.length ? `Fired: ${o.fired.join('; ')}.` : 'No alarm sign. Itch, a well patient, normal mouth and eyes.'}</Verdict>
          <div className="rounded-xl border p-3"><div className="mb-1 text-sm font-semibold">Do now</div><Bullets items={o.now} /></div>
          <p className="text-xs text-muted-foreground">On dark skin look for duskiness, swelling, and a change of color on palms and soles. In one review Black patients had their culprit drug stopped later and died more often of DRESS and of SJS/TEN.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. delabel-tool ───────────── */
function DelabelTool() {
  const [who, setWho] = useState<'child' | 'adult'>('child');
  const [kg, setKg] = useState(22); const [stop, setStop] = useState({ scar: false, organ: false, ana: false, ill: false });
  const [p, setP] = useState({ recent: true, severe: false, treated: false });
  const sev = p.severe || stop.ana || stop.scar; const score = penFast({ ...p, severe: sev }); const risk = penRisk(score); const bad = stop.scar || stop.organ; const child = who === 'child'; const ana = stop.ana || (!child && p.severe);
  const tone = bad ? 'stop' : ana ? 'warn' : stop.ill ? 'info' : child ? 'ok' : risk.tone;
  const title = bad ? 'No challenge and no skin test' : ana ? 'Allergist first: skin test, then a watched challenge' : stop.ill ? 'Wait until well' : child ? 'Low risk: give amoxicillin and watch' : score < 3 ? 'Low risk: direct oral challenge' : 'Allergist first';
  const body = bad ? 'After SJS/TEN, DRESS, AGEP, a widespread blistering fixed eruption, or drug injury to an organ or the blood, avoid all beta-lactams the reaction could involve and refer.'
    : ana ? 'Cefazolin shares no side chain with penicillins and can be given without testing, even after penicillin anaphylaxis (US 2022 parameter).'
      : stop.ill ? 'No challenge with a current rash, wheeze, vomiting or an unstable child.'
        : child ? `Amoxicillin ${childChallengeMg(kg)} mg by mouth once, watch 1 hour, ask the family to report a rash within 24 hours. No skin test first.`
          : score < 3 ? 'One dose of oral amoxicillin, 60 minutes of watching, a call on day 5. In PALACE 0.5% reacted, the same as after skin testing first.' : `About ${risk.pct}% of such patients test positive.`;
  return (
    <Frame id="delabel-tool" title="Take the penicillin label off" sub="About 10% of US patients carry the label; fewer than 1 in 100 of them is truly allergic." src={['dr-cdcpen', 'dr-penfast20', 'dr-palace23', 'dr-aaaai22', 'dr-mill16', 'dr-vumc']}>
      <Presets items={[{ l: 'Girl, 6, rash on day 7', v: 0 }, { l: 'Man, 45, hives at age 5', v: 1 }, { l: 'Woman, 30, treated last year', v: 2 }, { l: 'Boy, 12, DRESS', v: 3 }]} onPick={(k) => {
        setWho(k === 0 || k === 3 ? 'child' : 'adult'); setKg(k === 3 ? 40 : 22); setStop({ scar: k === 3, organ: false, ana: false, ill: false }); setP({ recent: k !== 1, severe: k === 3, treated: k === 2 });
      }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented value={who} options={[{ v: 'child', l: 'Child' }, { v: 'adult', l: 'Adult' }]} onChange={setWho} label="Patient" />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Blisters, raw mucosa, DRESS or AGEP" hint="severe skin reaction" on={stop.scar} onChange={(scar) => setStop({ ...stop, scar })} /><Toggle label="Drug hurt an organ or the blood" on={stop.organ} onChange={(organ) => setStop({ ...stop, organ })} />
            <Toggle label="Anaphylaxis" hint="several organs within hours" on={stop.ana} onChange={(ana) => setStop({ ...stop, ana })} /><Toggle label="Unwell or has a rash today" on={stop.ill} onChange={(ill) => setStop({ ...stop, ill })} />
          </div>
          {child ? <Slider label="Weight" value={kg} min={4} max={80} unit=" kg" onChange={setKg} hint="over 10 kg: 250 mg; 10 kg or less: 25 mg/kg (Vanderbilt pathway)" /> : (
            <div className="space-y-2">
              <div className="text-sm font-medium">PEN-FAST</div>
              <Toggle label="Five years ago or less: 2 points" on={p.recent} onChange={(recent) => setP({ ...p, recent })} />
              <Toggle label="Anaphylaxis, angioedema or severe skin reaction: 2 points" on={sev} onChange={(severe) => { setP({ ...p, severe }); if (!severe) setStop({ ...stop, ana: false, scar: false }); }} />
              <Toggle label="Treatment was needed: 1 point" on={p.treated} onChange={(treated) => setP({ ...p, treated })} />
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={tone} title={title}>{body}</Verdict>
          {!child && (
            <div>
              <div className="mb-1 text-sm font-medium">PEN-FAST {score} of 5: positive allergy tests</div>
              {[[0, '0'], [1, '1 to 2'], [3, '3'], [4, '4 to 5']].map(([s, l]) => { const q = penRisk(Number(s)); const now = risk.band === q.band; return <div key={String(l)} className={cn('mb-1 flex items-center gap-2 rounded-lg px-2 py-1 text-sm', now && 'bg-primary/10 font-semibold')}><span className="w-12 shrink-0">{l}</span><span className="h-3 rounded" style={{ width: `${Math.max(2, q.pct)}%`, background: q.pct >= 20 ? RED : q.pct >= 5 ? AMBER : GREEN }} /><span>{q.pct}%</span></div>; })}
            </div>
          )}
          {child && <div className="grid grid-cols-3 gap-2 text-center"><Stat label="Tolerate a challenge" value="94%" tone={GREEN} /><Stat label="Mild reaction at once" value="2%" /><Stat label="Mild rash later" value="4%" /></div>}
          {child && <p className="text-xs text-muted-foreground">818 children with a past rash on amoxicillin (Mill 2016).</p>}
          <div className="rounded-xl border p-3 text-sm"><b>Afterwards.</b> Passed: delete the label in the chart, tell the pharmacy and the family, and write the date and dose. Failed: write the drug, minutes or days to onset, picture and treatment.</div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. detach-lab ───────────── */
const PAINT: { v: Paint; l: string; hint: string }[] = [
  { v: 'red', l: 'Red or dusky, stays put', hint: 'does not count' }, { v: 'loose', l: 'Slides when pressed', hint: 'counts' }, { v: 'off', l: 'Already gone', hint: 'counts' },
];
const drawShape = (s: Shape, k: number) => {
  const transform = s.rot ? `rotate(${s.rot[0]} ${s.rot[1]} ${s.rot[2]})` : undefined;
  return s.t === 'r' ? <rect key={k} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} transform={transform} /> : <ellipse key={k} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} transform={transform} />;
};
/** Body chart with three paints: erythema, detachable (hatched), detached (raw, dashed edge). */
function PaintMap({ age, paint, onPick }: { age: AgeBand; paint: Record<string, Painted>; onPick: (id: string) => void }) {
  const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T]; const views: View[] = ['front', 'back'];
  return (
    <svg viewBox={`0 0 ${BODY_W * 2} ${BODY_H + 12}`} className="mx-auto h-auto w-full max-w-[340px]" role="group" aria-label="Body chart: tap a region to paint it">
      <title>{`Body chart of ${age === 'infant' ? 'an infant' : age === 'child' ? 'a child' : 'an adult'} with painted skin`}</title>
      <defs><pattern id="dr-loose" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 2.5H5" stroke="#ffffff" strokeWidth="1.3" opacity="0.75" /></pattern></defs>
      {views.map((v, i) => (
        <g key={v} transform={`translate(${i * BODY_W} 0)`}>
          {regions(age, v).map((r) => {
            const p = paint[r.id]; const k = p ? 0.4 + 0.6 * p.f : 0;
            const fill = !p ? t.base : p.k === 'red' ? lesionColor(T, 'red', 0.8 * k) : p.k === 'loose' ? lesionColor(T, 'violet', 0.85 * k) : mix(t.base, '#c93a3a', 0.25 + 0.7 * k);
            return (
              <g key={r.id} {...pressable(() => onPick(r.id))} aria-label={`${REGION_NAME[r.id]}${p ? `, ${p.k === 'red' ? 'red' : p.k === 'loose' ? 'detachable' : 'detached'}, ${Math.round(p.f * 100)}%` : ''}`} className="cursor-pointer outline-none focus-visible:stroke-[3px]">
                <title>{REGION_NAME[r.id]}</title>
                <g fill={fill} stroke={p?.k === 'off' ? '#ffffff' : t.line} strokeWidth={p?.k === 'off' ? 1.5 : 0.6} strokeDasharray={p?.k === 'off' ? '3 2' : undefined}>{r.shapes.map(drawShape)}</g>
                {p?.k === 'loose' && <g fill="url(#dr-loose)" stroke="none">{r.shapes.map(drawShape)}</g>}
              </g>
            );
          })}
          <text x={BODY_W / 2} y={BODY_H + 9} textAnchor="middle" fontSize={9} className="fill-current text-muted-foreground">{v}</text>
        </g>
      ))}
    </svg>
  );
}
const mk = (k: Paint, ids: string[], f = 1) => Object.fromEntries(ids.map((id) => [id, { k, f }])) as Record<string, Painted>;
const DETACH: { l: string; v: { age: AgeBand; paint: Record<string, Painted> } }[] = [
  { l: 'Much erythema, little loose', v: { age: 'adult', paint: { ...mk('red', ['chest', 'upperBack', 'lowerBack', 'armF', 'armB', 'cheeks', 'forehead', 'thighF']), ...mk('loose', ['abdomen']) } } },
  { l: 'Trunk going', v: { age: 'adult', paint: { ...mk('red', ['armF', 'armB', 'thighF', 'thighB', 'cheeks', 'lowerBack']), ...mk('loose', ['upperBack', 'abdomen']), ...mk('off', ['chest'], 0.75) } } },
  { l: 'Most of the back is raw', v: { age: 'adult', paint: { ...mk('red', ['forearmF', 'forearmB', 'shin', 'calf']), ...mk('loose', ['chest', 'abdomen', 'armB', 'thighF']), ...mk('off', ['upperBack', 'lowerBack', 'buttocks', 'cheeks']) } } },
  { l: 'Child, 5, on lamotrigine', v: { age: 'child', paint: { ...mk('red', ['chest', 'abdomen', 'upperBack', 'armF', 'thighF', 'forehead']), ...mk('loose', ['cheeks', 'neck']), ...mk('off', ['chin']) } } },
];
const CLASSNAME = { none: 'Nothing detached yet', SJS: 'Stevens-Johnson syndrome', overlap: 'SJS/TEN overlap', TEN: 'Toxic epidermal necrolysis' } as const;
function AreaBar({ value, label, bold }: { value: number; label: string; bold?: boolean }) {
  const X = (v: number) => 8 + (clamp(v, 0, 100) / 100) * 344; const c = sjsClass(value);
  return (
    <svg viewBox="0 0 360 50" className="h-auto w-full" role="img" aria-label={`${label}: ${value} percent`}>
      <title>{`${label}: ${value} percent of body surface`}</title>
      <rect x={X(0)} y={18} width={X(10) - X(0)} height={12} fill={AMBER} opacity={0.35} /><rect x={X(10)} y={18} width={X(30) - X(10)} height={12} fill="hsl(18 85% 52%)" opacity={0.35} /><rect x={X(30)} y={18} width={X(100) - X(30)} height={12} fill={RED} opacity={0.3} />
      <rect x={X(0)} y={21} width={Math.max(2, X(value) - X(0))} height={6} rx={2} fill={bold ? RED : '#8a8f98'} />
      <text x={8} y={12} fontSize={11} fontWeight={bold ? 700 : 400} fill="currentColor">{`${label}: ${value}% ${c === 'none' ? '' : `= ${c}`}`}</text>
      <g fontSize={9} className="text-muted-foreground" fill="currentColor"><text x={X(0)} y={42}>0 SJS</text><text x={X(10)} y={42}>10 overlap</text><text x={X(30)} y={42}>30 TEN</text><text x={X(100)} y={42} textAnchor="end">100%</text></g>
    </svg>
  );
}
function DetachLab() {
  const [age, setAge] = useState<AgeBand>('adult'); const [paint, setPaint] = useState(DETACH[0].v.paint); const [brush, setBrush] = useState<Paint>('loose'); const [f, setF] = useState<'25' | '50' | '100'>('100');
  const [slid, setSlid] = useState(false); const [kg, setKg] = useState(70);
  const t = tally(paint, age); const c = sjsClass(t.counted); const wrong = sjsClass(t.all);
  const pick = (id: string) => setPaint((p) => { const q = { ...p }; const v = { k: brush, f: Number(f) / 100 }; if (q[id]?.k === v.k && q[id]?.f === v.f) delete q[id]; else q[id] = v; return q; });
  const base: Lesion[] = [{ k: 'macule', x: 120, y: 66, r: 58, hue: brush === 'red' ? 'red' : 'violet', s: 0.6, soft: true, irr: 0.4, seed: 7, aspect: 1.5 }];
  const patch: Lesion[] = brush === 'off' ? [...base, { k: 'erosion', x: 120, y: 66, r: 44, irr: 0.35, seed: 9, aspect: 1.5 }] : !slid ? base : brush === 'red' ? [...base, { k: 'macule', x: 120, y: 66, r: 17, hue: 'pale', s: 0.6, soft: true, seed: 3 }] : [...base, { k: 'erosion', x: 112, y: 66, r: 27, irr: 0.35, seed: 9, aspect: 1.45 }, { k: 'flaccid', x: 176, y: 70, r: 20, irr: 0.4, seed: 5, aspect: 0.9 }];
  return (
    <Frame id="detach-lab" title="Count the skin that comes off" sub="SJS, overlap and TEN are cut by detached plus detachable skin. Erythema alone never counts." src={['dr-bastuji93', 'dr-bad16', 'dr-lund', 'dr-mnpalm']}>
      <Presets items={DETACH} onPick={(v) => { setAge(v.age); setPaint(v.paint); setKg(v.age === 'child' ? 18 : 70); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="grid gap-1.5 sm:grid-cols-3" role="radiogroup" aria-label="Paint">
            {PAINT.map((p) => <button key={p.v} type="button" role="radio" aria-checked={brush === p.v} onClick={() => { setBrush(p.v); setSlid(false); }} className={cn('rounded-xl border p-2 text-left text-sm', brush === p.v && 'border-primary bg-primary/10')}><span className="font-medium">{p.l}</span><span className="block text-xs text-muted-foreground">{p.hint}</span></button>)}
          </div>
          <Segmented value={f} options={[{ v: '25', l: '¼ of the region' }, { v: '50', l: 'half' }, { v: '100', l: 'all of it' }]} onChange={setF} />
          <PaintMap age={age} paint={paint} onPick={pick} />
          <div className="flex flex-wrap items-center gap-2"><Segmented value={age} options={[{ v: 'infant', l: 'Infant' }, { v: 'child', l: 'Child, 5' }, { v: 'adult', l: 'Adult' }]} onChange={setAge} /><Button variant="outline" onClick={() => setPaint({})}><RotateCcw className="h-4 w-4" /> Clear</Button></div>
          <ToneBar />
        </div>
        <div className="min-w-0 space-y-3">
          <AreaBar value={t.counted} label="Detached + detachable" bold /><AreaBar value={t.all} label="Mistake: all abnormal skin" />
          <Verdict tone={c === 'none' ? 'info' : c === 'SJS' ? 'warn' : 'stop'} title={`${t.counted}%: ${CLASSNAME[c]}`}>
            {c === 'none' ? 'Flat dusky spots with no loose skin can still be the first day. Press beside a spot and examine again in a few hours.' : `${t.loose}% loose plus ${t.off}% gone. ${t.red}% is red only and left out.`}{wrong !== c && c !== 'none' ? ` Counting red skin would have called this ${wrong} (${t.all}%).` : ''}{t.counted > 10 ? ' Over 10%: burn center or an ICU that knows the disease.' : ''}
          </Verdict>
          <div className="grid grid-cols-2 gap-2"><Stat label="Same area in the patient's palms" value={`${Math.round(palmsToBsa(t.counted))}`} /><Stat label="First-day fluid, start near" value={`${tenFluid(kg, t.counted)} mL`} /></div>
          <Slider label="Weight" value={kg} min={3} max={150} unit=" kg" onChange={setKg} hint="2 mL/kg for each percent detached (21 adults), on top of nothing else: titrate to urine, do not copy it as a formula" />
          <div className="rounded-xl border p-3">
            <div className="mb-2 flex items-center justify-between gap-2 text-sm font-semibold"><span>Press and slide (Nikolsky sign)</span><Button variant="soft" disabled={brush === 'off'} onClick={() => setSlid(!slid)}>{slid ? 'Let go' : 'Press'}</Button></div>
            <SkinPatch lesions={patch} title={`Skin that is ${brush === 'red' ? 'red only' : brush === 'loose' ? 'detachable' : 'detached'}${slid ? ', after sideways pressure' : ''}`} w={240} h={132} mm={120} />
            <p className="mt-1 text-xs text-muted-foreground">{brush === 'off' ? 'Raw, wet dermis. The epidermis is gone.' : !slid ? 'Push sideways with a gloved finger on dusky skin, away from a blister.' : brush === 'red' ? 'It pales under the finger and stays whole: erythema, not counted. On dark skin look for the pale print, not for red.' : 'The sheet slides and wrinkles, raw dermis shows: detachable, counted.'}</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. scorten-lab ───────────── */
const SC: { l: string; v: [ScortenIn, ScortenIn] }[] = [
  { l: 'Woman, 68, allopurinol', v: [{ age: 68, cancer: false, hr: 112, bsa: 14, bun: 34, glucose: 160, bicarb: 21 }, { age: 68, cancer: false, hr: 126, bsa: 32, bun: 46, glucose: 210, bicarb: 18 }] },
  { l: 'Man, 24, lamotrigine', v: [{ age: 24, cancer: false, hr: 104, bsa: 8, bun: 12, glucose: 105, bicarb: 24 }, { age: 24, cancer: false, hr: 98, bsa: 8, bun: 10, glucose: 98, bicarb: 25 }] },
  { l: 'Man, 57, on a checkpoint inhibitor', v: [{ age: 57, cancer: true, hr: 128, bsa: 36, bun: 30, glucose: 268, bicarb: 17 }, { age: 57, cancer: true, hr: 118, bsa: 42, bun: 24, glucose: 190, bicarb: 21 }] },
];
function ScortenLab() {
  const [v, setV] = useState<[ScortenIn, ScortenIn]>(SC[0].v); const [day, setDay] = useState<'1' | '3'>('1'); const [kg, setKg] = useState(70);
  const k = day === '1' ? 0 : 1; const i = v[k]; const items = [scortenItems(v[0]), scortenItems(v[1])]; const s = items.map((x) => x.filter((q) => q.on).length); const top = Math.max(s[0], s[1]);
  const set = (p: Partial<ScortenIn>) => setV(k === 0 ? [{ ...v[0], ...p }, v[1]] : [v[0], { ...v[1], ...p }]);
  const both = (p: Partial<ScortenIn>) => setV([{ ...v[0], ...p }, { ...v[1], ...p }]);
  return (
    <Frame id="scorten-lab" title="SCORTEN on day 1 and day 3" sub="Seven yes or no items. The highest score of the first days is the one that predicts." src={['dr-scorten00', 'dr-bad16', 'dr-abcd21', 'dr-shiga10', 'dr-hsu17']}>
      <Presets items={SC} onPick={setV} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented value={day} options={[{ v: '1', l: 'Day 1: within 24 hours' }, { v: '3', l: 'Day 3' }]} onChange={setDay} />
          <Slider label="Age" value={i.age} min={1} max={100} unit=" years" onChange={(age) => both({ age })} /><Toggle label="Cancer of any kind" on={i.cancer} onChange={(cancer) => both({ cancer })} />
          <Slider label="Heart rate" value={i.hr} min={50} max={180} unit="/min" onChange={(hr) => set({ hr })} /><Slider label="Detached and detachable skin" value={i.bsa} min={0} max={100} unit="%" onChange={(bsa) => set({ bsa })} />
          <Slider label="Urea nitrogen" value={i.bun} min={2} max={120} unit=" mg/dL" onChange={(bun) => set({ bun })} hint={`urea ${(i.bun / 2.8).toFixed(1)} mmol/L`} /><Slider label="Glucose" value={i.glucose} min={40} max={600} step={2} unit=" mg/dL" onChange={(glucose) => set({ glucose })} hint={`${(i.glucose / 18).toFixed(1)} mmol/L`} /><Slider label="Bicarbonate" value={i.bicarb} min={5} max={35} unit=" mmol/L" onChange={(bicarb) => set({ bicarb })} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-4 gap-1 sm:grid-cols-7">{items[k].map((x) => <div key={x.label} className={cn('rounded-lg border px-0.5 py-1 text-center text-[10px] leading-tight', x.on ? 'border-rose-500 bg-rose-500/20 font-semibold' : 'text-muted-foreground')} title={`${x.label}: ${x.cut}`}>{x.on ? '1' : '0'}<br />{x.label}</div>)}</div>
          <div className="grid grid-cols-2 gap-2"><Stat label="Day 1" value={`${s[0]} = ${scortenMortality(s[0])}%`} tone={k === 0 ? RED : undefined} /><Stat label="Day 3" value={`${s[1]} = ${scortenMortality(s[1])}%`} tone={k === 1 ? RED : undefined} /></div>
          <Plot w={360} h={210} x={[0, 7]} y={[0, 100]} xTicks={[0, 1, 2, 3, 4, 5, 6, 7]} yTicks={[0, 25, 50, 75, 100]} xLabel="SCORTEN" yLabel="Predicted deaths, %" title="Predicted hospital mortality by SCORTEN">
            {(sx, sy) => <g><path d={pathOf(Array.from({ length: 71 }, (_, q): [number, number] => { const e = Math.exp(-4.448 + 0.1237 * q); return [q / 10, (100 * e) / (1 + e)]; }), sx, sy)} fill="none" stroke={RED} strokeWidth={2.5} />{[0, 1, 2, 3, 4, 5, 6, 7].map((q) => <circle key={q} cx={sx(q)} cy={sy(scortenMortality(q))} r={3} fill={RED} />)}
              {s.map((q, n) => <g key={n}><circle cx={sx(q)} cy={sy(scortenMortality(q))} r={7} fill="none" stroke={n === 0 ? BLUE : VIOLET} strokeWidth={2.5} /><text x={sx(q) + (q > 5 ? -10 : 10)} y={sy(scortenMortality(q)) + (n === 0 ? 12 : -6)} textAnchor={q > 5 ? 'end' : 'start'} fontSize={10} fontWeight={700} fill={n === 0 ? BLUE : VIOLET}>{n === 0 ? 'day 1' : 'day 3'}</text></g>)}</g>}
          </Plot>
          <Verdict tone={top >= 3 ? 'stop' : top >= 2 ? 'warn' : 'info'} title={`Highest score ${top}: ${scortenMortality(top)}% predicted hospital deaths`}>{s[1] > s[0] ? 'The score rose. Look for sepsis, falling kidney function and spread before you blame the disease.' : 'Each point multiplies the odds of death by about 3.5.'}{i.age < 18 ? ' Built in adults: in US children deaths were 0% in SJS, 4% in overlap, 16% in TEN.' : ''}</Verdict>
          <Slider label="Weight" value={kg} min={5} max={150} unit=" kg" onChange={setKg} /><p className="text-sm">Fluid to begin with on this day: about <b>{tenFluid(kg, i.bsa)} mL</b> of crystalloid over 24 hours (2 mL/kg for each percent), then follow the urine.</p>
          <p className="text-xs text-muted-foreground">logit = −4.448 + 1.237 × score, from 165 patients in one French unit, checked in 75. ABCD-10 (age, bicarbonate, cancer, dialysis, 10% skin) fitted worse in 192 US patients. Scores compare groups; they do not decide for one patient.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. ten-first-day ───────────── */
function Gauge({ label, value, unit, min, max, bad, note }: { label: string; value: number; unit: string; min: number; max: number; bad: boolean; note: string }) {
  return <div className="rounded-xl border p-2"><div className="flex flex-wrap justify-between gap-x-2 text-xs text-muted-foreground"><span>{label}</span><span>{bad ? 'off target' : 'on target'}</span></div><div className="text-lg font-bold tabular-nums" style={{ color: bad ? RED : GREEN }}>{value}{unit}</div><div className="h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full" style={{ width: `${clamp(((value - min) / (max - min)) * 100, 2, 100)}%`, background: bad ? RED : GREEN }} /></div><div className="mt-1 text-[11px] text-muted-foreground">{note}</div></div>;
}
function TenFirstDay() {
  const [s, setS] = useState(dayStart); const [last, setLast] = useState<string>('Man, 41, dark brown skin, 72 kg. TMP-SMX for 12 days. Raw lips, sore eyes, dusky trunk, skin sliding off his back. What comes first?');
  const over = s.hour >= 24; const act = (id: DayAct) => { const a = DAY_ACTS.find((x) => x.id === id); if (!a) return; setS(dayDo(s, id)); setLast(`${a.label}. ${a.why}`); };
  const good = DAY_ACTS.filter((a) => a.good); const got = dayScore(s); const seen = (id: DayAct) => s.done.find((d) => d.id === id);
  return (
    <Frame id="ten-first-day" title="The first 24 hours" sub="You have a patient and a clock. Each step takes time, and what you leave undone keeps moving." src={['dr-bad16', 'dr-shiga10', 'dr-eye21', 'dr-sdh20', 'dr-rime26']}>
      <div className="mb-3 flex flex-wrap items-center gap-2"><div className="rounded-xl bg-muted px-3 py-1 text-lg font-bold tabular-nums" aria-live="polite">Hour {s.hour}</div><div className="h-2 min-w-[80px] flex-1 overflow-hidden rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${(s.hour / 24) * 100}%` }} /></div><Button variant="soft" disabled={over} onClick={() => { setS(dayAdvance(s, 2)); setLast('Two hours pass. Look at what moved.'); }}>Wait 2 h</Button><Button variant="outline" onClick={() => { setS(dayStart()); setLast('A new start. Same patient, hour 0.'); }}><RotateCcw className="h-4 w-4" /> Restart</Button></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Verdict tone={over ? 'info' : 'warn'} title={over ? `Day over: ${got} of ${good.length} steps in time` : 'At the bedside'}>{last}</Verdict>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Gauge label="Detached skin" value={s.bsa} unit="%" min={0} max={60} bad={s.bsa > 26} note={sjsClass(s.bsa) === 'overlap' ? 'overlap' : 'TEN'} /><Gauge label="Temperature" value={s.temp} unit=" °C" min={34} max={37.5} bad={s.temp < 36} note="he cannot hold heat" /><Gauge label="Urine" value={s.urine} unit=" mL/kg/h" min={0} max={1} bad={s.urine < 0.5} note="aim 0.5 or more" />
            <Gauge label="Pain" value={s.pain} unit=" /10" min={0} max={10} bad={s.pain > 4} note="at rest" /><Gauge label="Eye damage" value={s.eye} unit="%" min={0} max={100} bad={s.eye > 30} note="lids stick to the globe" />
            <div className="rounded-xl border p-2"><SkinPatch lesions={[...spots(12, 45, 8, 13, { k: 'atypicaltarget', irr: 0.35 }, 1), { k: 'erosion', x: 120, y: 66, r: clamp(14 + s.bsa, 14, 56), irr: 0.35, seed: 8, aspect: 1.5 }]} title={`Back: ${s.bsa} percent detached`} w={240} h={150} mm={240} /></div>
          </div>
          <ToneBar />
        </div>
        <div className="min-w-0">
          {!over ? <div className="grid gap-1.5">{DAY_ACTS.map((a) => { const d = seen(a.id); return <button key={a.id} type="button" disabled={!!d} onClick={() => act(a.id)} className={cn('flex items-center justify-between gap-2 rounded-xl border p-2 text-left text-sm transition', d ? 'opacity-55' : 'hover:border-primary hover:bg-primary/5')}><span>{a.label}</span><span className="shrink-0 text-xs text-muted-foreground">{d ? `done, hour ${d.at}` : `${a.hours} h`}</span></button>; })}</div> : (
            <div className="space-y-1.5"><div className="text-sm font-semibold">Debrief</div>{DAY_ACTS.map((a) => { const d = seen(a.id); const ok = a.good ? !!d && d.at <= a.by : !d; return <div key={a.id} className={cn('rounded-xl border p-2 text-sm', ok ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-rose-500/40 bg-rose-500/10')}><b>{a.label}</b> {a.good ? (d ? `at hour ${d.at} (aim: hour ${a.by})` : `not done (aim: hour ${a.by})`) : d ? 'done: harmful' : 'left out: right'}<div className="text-xs text-muted-foreground">{a.why}</div></div>; })}</div>
          )}
          <p className="mt-2 text-xs text-muted-foreground">Speeds and target hours are teaching values. The steps come from the UK 2016 and US 2020 supportive care guidance.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. hla-check ───────────── */
const HDRUGS: { v: HlaDrug; l: string }[] = [{ v: 'carbamazepine', l: 'Carbamazepine' }, { v: 'oxcarbazepine', l: 'Oxcarbazepine' }, { v: 'phenytoin', l: 'Phenytoin' }, { v: 'allopurinol', l: 'Allopurinol' }, { v: 'abacavir', l: 'Abacavir' }, { v: 'lamotrigine', l: 'Lamotrigine' }];
const ANC: { v: Ancestry; l: string; b1502: number }[] = [
  { v: 'eastse', l: 'Chinese, Thai, Vietnamese, Filipino', b1502: 6.9 }, { v: 'pacific', l: 'Pacific Islander', b1502: 5.4 }, { v: 'southasia', l: 'South or Central Asian', b1502: 4.6 }, { v: 'korea', l: 'Korean', b1502: 2.5 }, { v: 'japan', l: 'Japanese', b1502: 1 },
  { v: 'african', l: 'African or African American', b1502: 0.5 }, { v: 'european', l: 'European', b1502: 0.5 }, { v: 'hispanic', l: 'Hispanic', b1502: 0.5 }, { v: 'unknown', l: 'Mixed or unknown', b1502: 0 },
];
function HlaCheck() {
  const [d, setD] = useState<HlaDrug>('carbamazepine'); const [a, setA] = useState<Ancestry>('eastse'); const [res, setRes] = useState<'none' | 'pos' | 'neg'>('none'); const [long, setLong] = useState(false);
  const p = hlaPlan(d, a); const arom = d === 'carbamazepine' || d === 'oxcarbazepine' || d === 'phenytoin';
  const word = { everyone: 'Test everyone', yes: 'Test first', consider: 'Reasonable to test', no: 'No routine test' }[p.test];
  return (
    <Frame id="hla-check" title="Test before the first tablet?" sub="For some drugs a gene test prevents the severe reaction. For lamotrigine the start dose does that job." src={['dr-cpic17', 'dr-chung04', 'dr-allolabel24', 'dr-abacavir', 'dr-lamlabel25']}>
      <div className="mb-3 flex flex-wrap gap-1.5">{HDRUGS.map((x) => <button key={x.v} type="button" aria-pressed={d === x.v} onClick={() => { setD(x.v); setRes('none'); }} className={cn('rounded-full border px-3 py-1 text-sm', d === x.v && 'border-primary bg-primary/10 font-semibold')}>{x.l}</button>)}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1 text-sm font-medium">Ancestry, as the patient tells you (bars: HLA-B*15:02 allele frequency)</div>
          <div className="grid gap-1">{ANC.map((x) => <button key={x.v} type="button" aria-pressed={a === x.v} onClick={() => setA(x.v)} className={cn('grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-sm', a === x.v && 'border-primary bg-primary/10')}><span>{x.l}</span><span className="flex items-center gap-1 text-xs text-muted-foreground"><span className="h-2.5 rounded" style={{ width: `${(x.b1502 / 7) * 60}%`, background: x.b1502 >= 2.5 ? RED : '#8a8f98' }} />{x.b1502 === 0 ? '?' : x.b1502 === 2.5 ? 'under 2.5%' : x.b1502 <= 1 ? 'under 1%' : `${x.b1502}%`}</span></button>)}</div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={p.test === 'no' ? 'info' : p.test === 'consider' ? 'warn' : 'stop'} title={`${word}: ${p.allele}`}>{p.line}</Verdict><Cite ids={p.src} />
          {arom && <Toggle label="Already on it for more than 3 months, no rash" on={long} onChange={setLong} />}
          {d !== 'lamotrigine' && <Segmented value={res} options={[{ v: 'none', l: 'No result' }, { v: 'pos', l: 'Carrier' }, { v: 'neg', l: 'Not a carrier' }]} onChange={setRes} label="Result" />}
          {(res === 'pos' || d === 'lamotrigine') && <Verdict tone={arom && long ? 'info' : 'stop'} title={d === 'lamotrigine' ? 'What protects the patient' : arom && long ? 'Carrier who has tolerated it' : 'Carrier'}>{arom && long ? 'Reactions fall in the first 3 months. CPIC lets a long-tolerated drug be continued with care.' : p.carrier}{arom && !long ? ' Levetiracetam and valproate are not aromatic; the seizure type decides.' : ''}</Verdict>}
          {res === 'neg' && d !== 'lamotrigine' && <Verdict tone="ok" title="Not a carrier: risk is lower, not gone">Give the usual start dose, name the warning signs (fever, sore eyes or mouth, painful rash, swollen face) and the weeks to watch: 1 to 8.</Verdict>}
          {d === 'lamotrigine' && <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1">Weeks 1 and 2</th><th>Over 12 years</th><th>2 to 12 years</th></tr></thead><tbody>{[['With valproate', '25 mg every other day', '0.15 mg/kg/day'], ['Neither', '25 mg a day', '0.3 mg/kg/day'], ['With enzyme inducers', '50 mg a day', '0.6 mg/kg/day']].map((q) => <tr key={q[0]} className="border-t"><td className="py-1 pr-2 font-medium">{q[0]}</td><td className="pr-2">{q[1]}</td><td>{q[2]}</td></tr>)}</tbody></table><p className="mt-1 text-xs text-muted-foreground">Serious rash: 0.3 to 0.8% of patients aged 2 to 17, 0.08 to 0.3% of adults.</p></div>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. regiscar ───────────── */
const ORGANS: { id: string; name: string; d: string; x: number; y: number }[] = [
  { id: 'heart', name: 'heart', d: 'M74,74 c-6,-9 -18,-4 -15,6 c2,8 11,14 16,19 c6,-5 14,-11 15,-19 c2,-10 -11,-14 -16,-6Z', x: 98, y: 84 },
  { id: 'lung', name: 'lungs', d: 'M46,60 c-12,6 -16,30 -14,46 c10,2 18,-2 20,-8 l0,-36Z M102,60 c12,6 16,30 14,46 c-10,2 -18,-2 -20,-8 l0,-6Z', x: 118, y: 66 },
  { id: 'liver', name: 'liver', d: 'M36,112 c20,-8 48,-6 62,4 c-6,14 -30,20 -44,24 c-14,2 -22,-10 -18,-28Z', x: 102, y: 122 },
  { id: 'kidney', name: 'kidneys', d: 'M44,150 c-9,0 -11,22 0,24 c7,0 5,-7 3,-12 c2,-5 4,-12 -3,-12Z M104,150 c9,0 11,22 0,24 c-7,0 -5,-7 -3,-12 c-2,-5 -4,-12 3,-12Z', x: 116, y: 166 },
  { id: 'nodes', name: 'nodes', d: 'M58,38 a4,4 0 1,0 0.1,0Z M90,38 a4,4 0 1,0 0.1,0Z M28,66 a4,4 0 1,0 0.1,0Z M120,66 a4,4 0 1,0 0.1,0Z M48,196 a4,4 0 1,0 0.1,0Z M100,196 a4,4 0 1,0 0.1,0Z', x: 108, y: 200 },
  { id: 'thyroid', name: 'thyroid', d: 'M66,30 c-6,2 -5,14 1,14 c4,-1 5,-5 7,-5 c2,0 3,4 7,5 c6,0 7,-12 1,-14 c-3,2 -4,5 -8,5 c-4,0 -5,-3 -8,-5Z', x: 96, y: 30 },
];
function OrganMap({ on, title }: { on: Record<string, number>; title: string }) {
  return (
    <svg viewBox="0 0 160 214" className="mx-auto h-auto w-full max-w-[210px]" role="img" aria-label={title}>
      <title>{title}</title>
      <path d="M60,8 L88,8 L90,28 C108,34 128,38 130,56 L124,206 L24,206 L18,56 C20,38 40,34 58,28Z" fill="currentColor" opacity={0.07} stroke="currentColor" strokeOpacity={0.4} />
      {ORGANS.map((o) => { const v = clamp(on[o.id] ?? 0, 0, 1); return <g key={o.id}><path d={o.d} fill={v > 0.12 ? RED : 'currentColor'} opacity={v > 0.12 ? 0.35 + 0.65 * v : 0.16} stroke={v > 0.12 ? RED : 'none'} />{v > 0.12 && <text x={o.x} y={o.y} fontSize={10} fontWeight={700} fill="currentColor">{o.name}</text>}</g>; })}
    </svg>
  );
}
function RegiscarTool() {
  const [week, setWeek] = useState(4.5); const [care, setCare] = useState<DressCare>('long'); const [age, setAge] = useState<'child' | 'adult'>('adult');
  const [x, setX] = useState({ atypical: true, tested: true, against: false, kidney: false, heart: false, purpura: true });
  const d = dressDay(week, care); const past = Array.from({ length: 41 }, (_, i) => dressDay((week * i) / 40, care)); const max = (f: (q: typeof d) => number) => Math.max(...past.map(f));
  const face = max((q) => q.face); const alt = max((q) => q.alt); const rash = max((q) => q.rash); const ill = week >= 3; const organs = (alt >= 2 ? 1 : 0) + (ill && x.kidney ? 1 : 0) + (ill && x.heart ? 1 : 0);
  const rows = regiscarRows({ fever: max((q) => q.fever) >= 38.5, nodes: max((q) => q.nodes) >= 0.5, eos: max((q) => q.eos), atypical: ill && x.atypical, bsa: rash, rashSigns: (face >= 0.4 ? 1 : 0) + (rash >= 40 ? 1 : 0) + (ill && x.purpura ? 1 : 0), biopsyAgainst: x.against, organs, long: week >= 5, excluded: ill && x.tested });
  const score = rows.reduce((s, r) => s + r.pts, 0); const band = regiscarBand(score); const sev = dressSeverity(alt, ill && x.heart); const relapse = care === 'short' && week >= 7 && week <= 10.5; const late = week >= 10;
  const pts = Array.from({ length: 101 }, (_, i) => dressDay(i / 5, care)); const ln = (f: (q: typeof d) => number, sx: (v: number) => number, sy: (v: number) => number) => pathOf(pts.map((q): [number, number] => [q.week, clamp(f(q), 0, 100)]), sx, sy);
  const l: Lesion[] = [{ k: 'macule', x: 118, y: 66, r: 78, hue: 'red', s: 0.1 + 0.5 * (d.rash / 80), soft: true, irr: 0.4, seed: 3, aspect: 1.45 }, ...spots(Math.round(d.rash), 61, 3.5, 7, { k: 'papule', hue: 'red', s: 0.62, irr: 0.2 }, 0.2), ...(x.purpura && d.rash > 25 ? spots(14, 15, 2, 4, { k: 'purpura', hue: 'violet', s: 0.75, irr: 0.3 }, 8) : []), ...(week > 5.5 && d.rash < 60 && !relapse ? spots(7, 88, 9, 14, { k: 'macule', hue: 'brown', s: 0.25, scale: 'fine', irr: 0.4 }, 3) : [])];
  const care2 = age === 'adult' ? (sev === 3 ? 'Systemic steroid in everyone, tapered over 3 to 6 months. If it fails: cyclosporine, an anti-IL-5 drug, or IVIG with the steroid.' : sev === 2 ? 'Very potent topical steroid or a systemic steroid, tapered over 6 weeks to 3 months.' : 'Clobetasol 0.05% to the body, tapered over 6 weeks to 3 months. No tablets needed.')
    : sev === 3 ? 'Methylprednisolone 2 mg/kg/day for 3 to 5 days with IVIG 1 to 2 g/kg in total, then prednisone 2 mg/kg/day, tapered over 8 weeks to 6 months.' : sev === 2 ? 'Prednisone 1 to 1.5 mg/kg/day until clear, then a taper over 6 weeks to 3 months.' : 'High-potency topical steroid in the hospital, tapered over 6 weeks to 3 months.';
  return (
    <Frame id="regiscar" title="DRESS, week by week" sub="Move the weeks. The rash, face, blood and organs change, and the RegiSCAR score adds up the worst values so far." src={['dr-regitable', 'dr-kardaun13', 'dr-bruggen24', 'dr-eaaci25', 'dr-yan25']}>
      <Presets items={[{ l: 'Day 1 of the rash', v: [3.2, 'long'] as [number, DressCare] }, { l: 'Peak', v: [5, 'long'] as [number, DressCare] }, { l: 'Two-week steroid burst', v: [8, 'short'] as [number, DressCare] }, { l: 'Month 4', v: [18, 'long'] as [number, DressCare] }]} onPick={([w, c]) => { setWeek(w); setCare(c); }} />
      <Slider label="Weeks since the first dose" value={week} min={0} max={20} step={0.1} onChange={setWeek} hint={week < 2.8 ? 'Nothing to see yet: the silent weeks' : week < 4 ? 'Fever and rash; the drug is still being taken' : week < 5 ? 'Drug stopped. The illness goes on without it.' : relapse ? 'Relapse: the steroid was cut too fast' : late ? 'Skin quiet. Now look for the thyroid.' : 'Treatment weeks'} />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Plot w={360} h={190} x={[0, 20]} y={[0, 100]} xTicks={[0, 4, 8, 12, 16, 20]} yTicks={[0, 50, 100]} xLabel="Weeks since first dose" yLabel="Share of peak" title="Illustrative course of rash, eosinophils, ALT and steroid dose">
            {(sx, sy) => <g><rect x={sx(0)} y={sy(100)} width={sx(4) - sx(0)} height={6} fill={BLUE} opacity={0.6} /><text x={sx(0) + 2} y={sy(100) + 16} fontSize={9} fill="currentColor">drug taken</text>
              <path d={`${ln((q) => q.steroid * 60, sx, sy)} L${sx(20)},${sy(0)} L${sx(0)},${sy(0)}Z`} fill={GREEN} opacity={0.2} /><path d={ln((q) => (q.rash / 88) * 100, sx, sy)} fill="none" stroke={RED} strokeWidth={2.4} /><path d={ln((q) => (q.eos / 3500) * 100, sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2} strokeDasharray="6 3" /><path d={ln((q) => (q.alt / 10) * 100, sx, sy)} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="2 3" />
              <line x1={sx(week)} x2={sx(week)} y1={sy(100)} y2={sy(0)} stroke="currentColor" strokeWidth={1.5} /></g>}
          </Plot>
          <div className="flex flex-wrap gap-x-3 text-xs"><span style={{ color: RED }}>— rash</span><span style={{ color: VIOLET }}>- - eosinophils</span><span style={{ color: AMBER }}>··· ALT</span><span style={{ color: GREEN }}>▇ steroid</span><span className="text-muted-foreground">Teaching curves, not a prediction.</span></div>
          <Segmented value={care} options={[{ v: 'none', l: 'Drug stopped only' }, { v: 'topical', l: 'Strong topical' }, { v: 'short', l: '2-week burst' }, { v: 'long', l: '3-month taper' }]} onChange={setCare} label="Treatment from week 4.5" />
          <div className="grid grid-cols-2 items-center gap-2"><PuffyFace puff={d.face} title={`Face at week ${week}: ${d.face > 0.4 ? 'swollen lids, cheeks and ears' : 'not swollen'}`} /><OrganMap title={`Organs at week ${week}`} on={{ liver: d.alt >= 2 ? d.alt / 9 : 0, nodes: d.nodes, kidney: ill && x.kidney ? Math.max(0, 1 - Math.abs(week - 5) / 5) : 0, heart: ill && x.heart ? Math.max(0, 1 - Math.abs(week - 6) / 6) : 0, thyroid: late ? 0.7 : 0 }} /></div>
          <SkinPatch lesions={l} title={`Trunk at week ${week}: ${d.rash} percent of the skin`} w={240} h={132} mm={120} /><ToneBar />
          <div className="grid grid-cols-3 gap-2"><Stat label="Temp." value={`${d.fever} °C`} tone={d.fever >= 38.5 ? RED : undefined} /><Stat label="Eosinophils/µL" value={d.eos} tone={d.eos >= 700 ? RED : undefined} /><Stat label="ALT x limit" value={d.alt} tone={d.alt >= 2 ? RED : undefined} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={score >= 6 ? 'stop' : score >= 4 ? 'warn' : 'info'} title={`RegiSCAR ${score}: ${band === 'no case' ? 'does not reach DRESS' : `${band} DRESS`}`}>{score < 2 ? 'A low score early on does not clear the patient. Repeat it with the blood tests.' : 'Under 2 no case, 2 to 3 possible, 4 to 5 probable, 6 or more definite.'}</Verdict>
          <Points rows={rows} tone={RED} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Atypical lymphocytes" on={x.atypical} onChange={(v) => setX({ ...x, atypical: v })} /><Toggle label="3 other causes tested, negative" on={x.tested} onChange={(v) => setX({ ...x, tested: v })} /><Toggle label="Purple dots on the legs" on={x.purpura} onChange={(v) => setX({ ...x, purpura: v })} />
            <Toggle label="Creatinine up" on={x.kidney} onChange={(v) => setX({ ...x, kidney: v })} /><Toggle label="Heart: troponin or ECG change" on={x.heart} onChange={(v) => setX({ ...x, heart: v })} /><Toggle label="Biopsy points elsewhere" on={x.against} onChange={(v) => setX({ ...x, against: v })} />
          </div>
          {ill && score >= 2 && (
            <div className="space-y-2 rounded-xl border p-3">
              <Segmented value={age} options={[{ v: 'adult', l: 'Adult' }, { v: 'child', l: 'Child' }]} onChange={setAge} />
              <div className="text-sm"><b>{sev === 3 ? 'Severe' : sev === 2 ? 'Moderate' : 'Mild'}.</b> {care2}</div>
              <p className="text-xs text-muted-foreground">{age === 'child' ? 'EAACI 2025: moderate from ALT 5 times the limit or kidney injury; severe with any danger sign, such as heart, lung or nerve involvement.' : 'Expert consensus 2024. It gives no dose; 0.5 to 1 mg/kg/day of prednisone is the usual practice.'}</p>
            </div>
          )}
          {relapse && <Verdict tone="stop" title="Relapse">Fever, rash and ALT return within days of a fast cut. Go back to the last dose that worked, send CMV and HHV-6 PCR, then taper by 10 to 15% a week.</Verdict>}
          {late && <Verdict tone="info" title="Follow-up is part of the disease">TSH, free T4, glucose and autoantibodies during the first 6 months: thyroiditis and type 1 diabetes can follow. Patch tests wait 3 to 6 months. Lifelong ban on the drug and its relatives.</Verdict>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. agep-score ───────────── */
const AG: { l: string; v: AgepIn }[] = [
  { l: 'Amoxicillin, day 2', v: { pustules: 'typical', erythema: 'typical', site: 'typical', peel: true, mucosa: false, fast: true, gone: true, fever: true, pmn: 14200, histology: 'full' } },
  { l: 'Steroid stopped, old plaques', v: { pustules: 'compatible', erythema: 'compatible', site: 'compatible', peel: false, mucosa: false, fast: false, gone: false, fever: true, pmn: 15000, histology: 'other' } },
  { l: 'Pustules, no biopsy yet', v: { pustules: 'typical', erythema: 'compatible', site: 'typical', peel: false, mucosa: false, fast: true, gone: true, fever: true, pmn: 9000, histology: 'none' } },
];
const HIST: { v: AgepIn['histology']; l: string }[] = [{ v: 'none', l: 'No biopsy' }, { v: 'exocytosis', l: 'Neutrophils in the epidermis only' }, { v: 'partial', l: 'Pustule, one feature missing' }, { v: 'full', l: 'Spongiform pustule and papillary edema' }, { v: 'other', l: 'Another disease fits better' }];
function AgepTool() {
  const [i, setI] = useState<AgepIn>(AG[0].v); const rows = agepRows(i); const s = agepScore(i); const band = agepBand(s); const set = (p: Partial<AgepIn>) => setI({ ...i, ...p });
  const three = (label: string, k: 'pustules' | 'erythema' | 'site', yes: string) => <Segmented<Three> value={i[k]} options={[{ v: 'typical', l: 'Typical' }, { v: 'compatible', l: 'Could fit' }, { v: 'no', l: 'Cannot tell' }]} onChange={(v) => set({ [k]: v })} label={`${label}: ${yes}`} />;
  const psor = i.histology === 'other' || !i.gone || !i.fast;
  const l: Lesion[] = [...(i.erythema === 'no' ? [] : [{ k: 'macule', x: 120, y: 66, r: 86, hue: 'red', s: i.erythema === 'typical' ? 0.62 : 0.4, irr: 0.2, seed: 5, aspect: 1.5, soft: true } as Lesion]), ...(psor && i.pustules !== 'no' ? [{ k: 'plaque', x: 84, y: 66, r: 42, hue: 'red', s: 0.75, irr: 0.25, seed: 11, aspect: 1.3 } as Lesion] : []), ...(i.pustules === 'typical' ? pinheads(150, 31) : i.pustules === 'compatible' ? [...pinheads(45, 31), ...spots(10, 71, 5, 9, { k: 'pustule', irr: 0.4 }, 4)] : [])];
  return (
    <Frame id="agep-score" title="AGEP or pustular psoriasis?" sub="The EuroSCAR score with the skin drawn from your answers. The clock and the biopsy do most of the work." src={['dr-agepscore', 'dr-sidoroff07', 'dr-halevy10', 'dr-oh21']}>
      <Presets items={AG} onPick={setI} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={l} title={`Groin skin: ${i.pustules === 'no' ? 'no fresh pustules' : i.pustules === 'typical' ? 'sheets of pinhead pustules on edematous erythema' : 'few pustules, some joined'}`} w={240} h={132} mm={120} /><ToneBar />
          {three('Pustules', 'pustules', 'dozens, under 5 mm, not on hairs')}{three('Erythema', 'erythema', 'swollen, violet or brown on dark skin')}{three('Site', 'site', 'groin, armpits, neck, then trunk')}
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Began within 10 days" on={i.fast} onChange={(fast) => set({ fast })} /><Toggle label="Pustules gone within 15 days" on={i.gone} onChange={(gone) => set({ gone })} /><Toggle label="Pinpoint peeling after" on={i.peel} onChange={(peel) => set({ peel })} /><Toggle label="Fever 38 °C or more" on={i.fever} onChange={(fever) => set({ fever })} /><Toggle label="Mucosal erosions" hint="count against" on={i.mucosa} onChange={(mucosa) => set({ mucosa })} /></div>
          <Slider label="Neutrophils" value={i.pmn} min={1000} max={30000} step={200} unit="/µL" onChange={(pmn) => set({ pmn })} hint="7000 counts" />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={s >= 8 ? 'ok' : s >= 5 ? 'info' : 'warn'} title={`Score ${s}: ${band === 'not AGEP' ? 'not AGEP' : `${band} AGEP`}`}>{s <= 0 ? 'Look for pustular psoriasis: old plaques, a systemic steroid just stopped, pustules that keep coming for weeks.' : i.histology === 'none' ? 'Without a biopsy the best possible score is 9.' : '1 to 4 possible, 5 to 7 probable, 8 to 12 definite.'}</Verdict>
          <Points rows={rows} tone={GREEN} />
          <div><div className="mb-1 text-sm font-medium">Biopsy of a fresh pustule</div><div className="flex flex-wrap gap-1.5">{HIST.map((h) => <button key={h.v} type="button" aria-pressed={i.histology === h.v} onClick={() => set({ histology: h.v })} className={cn('rounded-full border px-2.5 py-1 text-xs', i.histology === h.v && 'border-primary bg-primary/10 font-semibold')}>{h.l}</button>)}</div></div>
          <SkinSection title={i.histology === 'other' ? 'Pustule in thick epidermis with long ridges, as in psoriasis' : 'Pustule under the horny layer with edema below'} split={i.histology === 'none' || i.histology === 'exocytosis' ? undefined : 'subcorneal'} splitSize={0.6} fill="neutrophils" epidermis={i.histology === 'other' ? 1.8 : 1} rete={i.histology === 'other' ? 2 : 0.8} parakeratosis={i.histology === 'other'} spongiosis={i.histology === 'full' ? 0.6 : i.histology === 'none' ? 0 : 0.2} dilated={i.histology === 'full'} infiltrate="perivascular" />
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 pr-2">Clue</th><th className="pr-2">AGEP</th><th>Pustular psoriasis</th></tr></thead><tbody>{[['Start', 'hours to days after a drug', 'often no new drug; steroid stopped'], ['End', 'within 15 days', 'weeks, comes back'], ['Past', 'psoriasis no more common than in others', 'psoriasis usual'], ['Biopsy', 'papillary edema (88%), eosinophils, dead cells', 'thick epidermis, long ridges']].map((q) => <tr key={q[0]} className="border-t"><td className="py-1 pr-2 font-medium">{q[0]}</td><td className="pr-2">{q[1]}</td><td>{q[2]}</td></tr>)}</tbody></table></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. target-lab ───────────── */
const TG0: TargetIn = { zones: 3, raised: true, hours: false, site: 'acral', mucosae: 0, detached: 0, trigger: 'hsv' };
const TG: { l: string; v: TargetIn }[] = [
  { l: 'Boy, 14, cold sore', v: TG0 }, { l: 'Same, lips raw', v: { ...TG0, mucosae: 1 } }, { l: 'Girl, 11, cough and raw lips', v: { zones: 2, raised: true, hours: false, site: 'sparse', mucosae: 3, detached: 1, trigger: 'chest' } },
  { l: 'Man, 41, TMP-SMX', v: { zones: 2, raised: false, hours: false, site: 'trunk', mucosae: 2, detached: 7, trigger: 'drug' } }, { l: 'Toddler, rings that move', v: { zones: 2, raised: true, hours: true, site: 'trunk', mucosae: 0, detached: 0, trigger: 'virus' } },
];
function ringsAt(i: TargetIn, x: number, y: number, r: number, seed: number): Lesion[] {
  if (i.hours) return [{ k: 'ring', x, y, r, hue: 'red', s: 0.6, irr: 0.4, seed }, { k: 'wheal', x: x + r * 0.5, y: y - r * 0.7, r: r * 0.38, irr: 0.4, seed: seed + 2 }, ...(i.zones > 1 ? [{ k: 'macule', x, y, r: r * 0.45, hue: 'violet', s: 0.25, soft: true, seed: seed + 4 } as Lesion] : [])];
  const soft = !i.raised; const out: Lesion = { k: soft ? 'macule' : 'plaque', x, y, r, hue: 'red', s: 0.72, irr: soft ? 0.4 : 0.1, soft, seed };
  const pale: Lesion = { k: soft ? 'macule' : 'plaque', x, y, r: r * 0.7, hue: 'pale', s: 0.62, irr: soft ? 0.4 : 0.1, soft, seed: seed + 1 };
  const mid: Lesion = { k: soft ? 'macule' : 'papule', x, y, r: r * 0.4, hue: 'violet', s: 0.85, irr: soft ? 0.4 : 0.12, soft, seed: seed + 2 };
  return i.zones === 3 ? [out, pale, mid] : i.zones === 2 ? [out, mid] : [out];
}
const SITEMARK: Record<TargetIn['site'], Record<string, number>> = {
  acral: { palm: 1, handB: 1, wrist: 0.8, forearmB: 0.8, forearmF: 0.5, elbow: 0.7, knee: 0.7, foot: 0.8, sole: 0.6, shin: 0.4, cheeks: 0.3 },
  trunk: { chest: 1, upperBack: 1, abdomen: 0.9, lowerBack: 0.8, cheeks: 0.7, neck: 0.8, armF: 0.6, armB: 0.6, thighF: 0.4 }, sparse: { chest: 0.25, forearmF: 0.25, handB: 0.2 },
};
const DX: { id: string; name: string; zones: string; raised: string; place: string; mucosa: string; skin: string; cause: string }[] = [
  { id: 'em-minor', name: 'EM minor', zones: '3, or 2 raised', raised: 'raised, fixed 7 days or more', place: 'hands, feet, extensors', mucosa: 'none', skin: '0%', cause: 'HSV' },
  { id: 'em-major', name: 'EM major', zones: '3, or 2 raised', raised: 'raised, fixed', place: 'hands, feet, extensors', mucosa: '1 or more', skin: 'under 10%', cause: 'HSV, other infection' },
  { id: 'rime', name: 'RIME', zones: '2, with blisters', raised: 'few, or no skin at all', place: 'scattered', mucosa: '2 or more, severe', skin: 'usually under 10%', cause: 'Mycoplasma, viruses' },
  { id: 'sjs', name: 'SJS/TEN', zones: '1 or 2, blurred', raised: 'flat, dusky, painful', place: 'trunk and face', mucosa: '2 or more', skin: 'spreads; under 10% SJS', cause: 'drug, day 4 to 28' },
  { id: 'urticaria', name: 'Urticaria multiforme', zones: 'rings, bruise-like center', raised: 'raised, each gone in 24 h', place: 'anywhere, moves', mucosa: 'swelling, no erosions', skin: '0%', cause: 'virus' },
];
function TargetLab() {
  const [i, setI] = useState<TargetIn>(TG0); const o = targetCall(i); const set = (p: Partial<TargetIn>) => setI({ ...i, ...p }); const palm = i.site === 'acral';
  const l: Lesion[] = [...ringsAt(i, 62, 54, 34, 3), ...ringsAt(i, 150, 42, 26, 12), ...ringsAt(i, 192, 100, 24, 21), ...ringsAt(i, 118, 108, 20, 33), ...(i.detached > 0 && !i.hours ? [{ k: 'flaccid', x: 62, y: 54, r: 10 + Math.min(16, i.detached / 2), irr: 0.35, seed: 4, aspect: 1.2 } as Lesion] : []), ...(i.detached >= 10 && !i.hours ? [{ k: 'erosion', x: 172, y: 72, r: 14 + Math.min(26, i.detached / 2), irr: 0.35, seed: 8, aspect: 1.3 } as Lesion] : [])];
  return (
    <Frame id="target-lab" title="Build the target, name the disease" sub="Zones, height, time, place, mucosa, loose skin, trigger: change one and see which feature decides." src={['dr-bastuji93', 'dr-auquier02', 'dr-aafpem19', 'dr-rime26', 'dr-urtmulti12', 'dr-canavan15']}>
      <Presets items={TG} onPick={setI} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={l} site={palm ? 'palm' : 'skin'} title={`${i.zones} color zone${i.zones > 1 ? 's' : ''}, ${i.raised ? 'raised' : 'flat'}${i.hours ? ', gone within a day' : ', fixed'}`} w={240} h={140} mm={120} />
          <ToneBar />
          <p className="text-xs text-muted-foreground">On light skin: dark center, pale swollen ring, red rim. On dark skin the center is violet-black, the middle ring is close to the normal color and shows as swelling, the rim violet-brown. Side light and a fingertip find the ring.</p>
          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-center gap-2"><BodyMap marks={SITEMARK[i.site]} age="child" hue="red" title={`Distribution: ${i.site === 'acral' ? 'hands, feet and extensor limbs' : i.site === 'trunk' ? 'trunk and face' : 'a few scattered lesions'}`} /><PuffyFace puff={i.hours ? 0.35 : 0} erosions={i.hours ? 0 : i.mucosae} title={`${i.mucosae} raw mucosal sites`} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={o.tone} title={o.name}><b>What decides: </b>{o.decides}</Verdict>
          <div className="text-sm"><b>Next: </b>{o.next}</div><div className="text-sm text-muted-foreground"><b>What would change it: </b>{o.against}</div>
          <Segmented value={String(i.zones) as '1' | '2' | '3'} options={[{ v: '1', l: '1 zone' }, { v: '2', l: '2 zones' }, { v: '3', l: '3 zones' }]} onChange={(v) => set({ zones: Number(v) as 1 | 2 | 3 })} label="Color zones" />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Raised" hint="run a finger across" on={i.raised} onChange={(raised) => set({ raised })} /><Toggle label="Each lesion gone in a day" hint="draw round it with a pen" on={i.hours} onChange={(hours) => set({ hours })} /></div>
          <Segmented value={i.site} options={[{ v: 'acral', l: 'Hands and feet' }, { v: 'trunk', l: 'Trunk and face' }, { v: 'sparse', l: 'A few, anywhere' }]} onChange={(site) => set({ site })} label="Where" />
          <Slider label="Raw mucosal sites" value={i.mucosae} min={0} max={3} onChange={(mucosae) => set({ mucosae })} hint="mouth, eyes, genital" /><Slider label="Detached or detachable skin" value={i.detached} min={0} max={60} unit="%" onChange={(detached) => set({ detached })} />
          <Segmented value={i.trigger} options={[{ v: 'hsv', l: 'Cold sore' }, { v: 'chest', l: 'Mycoplasma' }, { v: 'virus', l: 'Other virus' }, { v: 'drug', l: 'High-risk drug' }]} onChange={(trigger) => set({ trigger })} label="In the weeks before" />
        </div>
      </div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-xs"><thead><tr className="text-muted-foreground"><th className="p-1.5"> </th><th className="p-1.5">Zones</th><th className="p-1.5">Feel and time</th><th className="p-1.5">Place</th><th className="p-1.5">Raw mucosae</th><th className="p-1.5">Loose skin</th><th className="p-1.5">Usual cause</th></tr></thead><tbody>{DX.map((q) => <tr key={q.id} className={cn('border-t', o.dx === q.id && 'bg-primary/10 font-medium')}><td className="p-1.5 font-semibold">{q.name}</td><td className="p-1.5">{q.zones}</td><td className="p-1.5">{q.raised}</td><td className="p-1.5">{q.place}</td><td className="p-1.5">{q.mucosa}</td><td className="p-1.5">{q.skin}</td><td className="p-1.5">{q.cause}</td></tr>)}</tbody></table></div>
    </Frame>
  );
}

/* ───────────── 11. em-recur ───────────── */
const RC: { l: string; v: RecurIn }[] = [{ l: 'First attack, 15 years', v: { attacks: 1, hsv: 'clear', kidney: false, failed: false } }, { l: 'Six a year, cold sores', v: { attacks: 6, hsv: 'clear', kidney: false, failed: false } }, { l: 'Three a year, no sore seen', v: { attacks: 3, hsv: 'none', kidney: false, failed: false } }, { l: 'Six months of tablets, no better', v: { attacks: 6, hsv: 'maybe', kidney: false, failed: true } }];
function EmRecur() {
  const [i, setI] = useState<RecurIn>(RC[1].v); const [on, setOn] = useState(false); const p = recurPlan(i); const set = (q: Partial<RecurIn>) => setI({ ...i, ...q });
  const X = (m: number) => 14 + (m / 12) * 332; const at = Array.from({ length: i.attacks }, (_, k) => ((k + 0.5) * 12) / i.attacks); const works = on && !i.failed;
  return (
    <Frame id="em-recur" title="It keeps coming back" sub="Plot a year of attacks, find the cold sore before each one, and decide on daily suppression." src={['dr-tatnall95', 'dr-aafpem19', 'dr-emtreat21', 'dr-risi19', 'dr-zoghaib19']}>
      <Presets items={RC} onPick={(v) => { setI(v); setOn(false); }} />
      <svg viewBox="0 0 360 104" className="h-auto w-full" role="img" aria-label={`${i.attacks} attacks in 12 months${on ? ', with suppression from month 6' : ''}`}>
        <title>{`A year with ${i.attacks} attacks of erythema multiforme${on ? ' and daily suppression from month 6' : ''}`}</title>
        {on && <g><rect x={X(6)} y={8} width={X(12) - X(6)} height={76} fill={GREEN} opacity={0.15} /><text x={X(6) + 4} y={19} fontSize={10} fontWeight={700} fill="currentColor">daily antiviral</text></g>}
        <line x1={X(0)} x2={X(12)} y1={66} y2={66} stroke="currentColor" strokeOpacity={0.5} />
        {at.map((m, k) => { const gone = works && m >= 6; return <g key={k} opacity={gone ? 0.18 : 1}>{i.hsv !== 'none' && <g><path d={`M${X(m) - 9},66 l4,-10 l4,10Z`} fill={AMBER} /></g>}<g transform={`translate(${X(m) + 5} 48)`}><circle r={11} fill={lesionColor(2, 'red', 0.8)} /><circle r={7.4} fill="#efc9b4" /><circle r={4.2} fill={lesionColor(2, 'violet', 0.9)} /></g>{gone && <path d={`M${X(m) - 5},36 l20,24`} stroke="currentColor" strokeWidth={2} />}</g>; })}
        <g fontSize={9} fill="currentColor" className="text-muted-foreground">{[0, 3, 6, 9, 12].map((m) => <text key={m} x={X(m)} y={80} textAnchor="middle">{m}</text>)}<text x={14} y={98}>months. Triangle: cold sore, about 10 days before. Target: attack.</text></g>
      </svg>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Attacks in a year" value={i.attacks} min={1} max={12} onChange={(attacks) => set({ attacks })} />
          <Segmented value={i.hsv} options={[{ v: 'clear', l: 'Cold sore before each' }, { v: 'maybe', l: 'Sometimes' }, { v: 'none', l: 'Never seen' }]} onChange={(hsv) => set({ hsv })} label="Herpes" />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Impaired kidneys" on={i.kidney} onChange={(kidney) => set({ kidney })} /><Toggle label="6 months of tablets failed" on={i.failed} onChange={(failed) => set({ failed })} /></div>
          <Toggle label="Show daily suppression from month 6" on={on} onChange={setOn} hint={i.failed ? 'attacks continue in this patient' : 'drawn as the trial median: none'} />
        </div>
        <div className="min-w-0 space-y-3"><Verdict tone={p.tone} title={p.title} /><Bullets items={p.lines} />
          <div className="grid grid-cols-2 gap-2"><Stat label="Attacks in 6 months, acyclovir" value="0" tone={GREEN} /><Stat label="Attacks in 6 months, placebo" value="3" tone={RED} /></div><p className="text-xs text-muted-foreground">Medians, 20 adults (Tatnall 1995). In children 14% of cases recur, most often with HSV; the dose then follows weight and the antiviral label.</p></div>
      </div>
    </Frame>
  );
}

export const TOOLS_DR: Record<string, () => ReactElement> = {
  'drug-timeline': () => <DrugTimeline />,
  'alarm-check': () => <AlarmCheck />,
  'delabel-tool': () => <DelabelTool />,
  'detach-lab': () => <DetachLab />,
  'scorten-lab': () => <ScortenLab />,
  'ten-first-day': () => <TenFirstDay />,
  'hla-check': () => <HlaCheck />,
  'regiscar': () => <RegiscarTool />,
  'agep-score': () => <AgepTool />,
  'target-lab': () => <TargetLab />,
  'em-recur': () => <EmRecur />,
};
