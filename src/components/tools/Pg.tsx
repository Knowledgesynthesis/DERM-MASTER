/* eslint-disable react-refresh/only-export-components */
import { useId, useState, type ReactElement, type ReactNode } from 'react';
import { ArrowRight, Droplet, Hand, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Cite } from '@/components/ui/Cite';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { FaceMap } from '@/components/skin/FaceMap';
import { SkinSection } from '@/components/skin/Section';
import { REGION_IDS, REGION_NAME } from '@/lib/body';
import { TONES, blob, clampTone, lesionColor, mix, rng, scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  DARK_SIGNS, GRADES, GRADE_TEXT, INJURY_FACTS, ONSETS, PHOTOS, PHOTO_SIGNS, PLANT_FACTS, PORS, SITES, TRIALS, WHITES, ZERO_VASI, bsaOf, clamp, depthRead, emission, fVasi, glassPass, improvement, islandR, melasmaPlan, nearestGrade,
  phytoCall, phytoCourse, rankDark, rankPhoto, readPorphyrins, repigment, round, seenColor, siteOf, sunscreenG, tVasi, txaCheck, txaGrams, vasiPart, vitiligoPlan,
  type DarkIn, type MelIn, type PhotoId, type PhotoIn, type PorIn, type RepSite, type VasiIn, type VasiSite, type VitIn, type WhiteId,
} from '@/lib/clinical/pg';

const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 42%)';
const RED = 'hsl(350 72% 48%)';
const GRAY = 'hsl(220 9% 55%)';

function Presets<T>({ items, onPick, on }: { items: { l: string; v: T }[]; onPick: (v: T, l: string) => void; on?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v, p.l)} className={cn('rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5', on === p.l && 'border-primary bg-primary/10')}>{p.l}</button>)}
    </div>
  );
}
function Chips({ items, on, set, label }: { items: { id: string; l: string }[]; on: string[]; set: (v: string[]) => void; label: string }) {
  return (
    <div>
      <div className="mb-1 text-sm font-medium">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((x) => { const a = on.includes(x.id); return <button key={x.id} type="button" aria-pressed={a} onClick={() => set(a ? on.filter((y) => y !== x.id) : [...on, x.id])} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', a ? 'border-primary bg-primary/15' : 'hover:bg-muted')}>{a ? '\u2713 ' : ''}{x.l}</button>; })}
      </div>
    </div>
  );
}
const useTone = () => clampTone(useProgress((s) => s.tone));
const Note = ({ children }: { children: ReactNode }) => <p className="text-xs text-muted-foreground">{children}</p>;

/* ───────────── 1. vasi-lab ───────────── */
/** One white patch whose lost pigment share is drawn: color sits in islands around the hairs. 60 mm wide. */
function IslandPatch({ grade, whiteHair, dots, title }: { grade: number; whiteHair?: boolean; dots?: boolean; title: string }) {
  const T = useTone(); const t = TONES[T]; const id = `v${useId().replace(/[^a-zA-Z0-9]/g, '')}`; const c = 1 - clamp(grade, 0, 100) / 100; const a = 15; const r = islandR(c, a); const R = rng(5);
  const pts: { x: number; y: number }[] = []; for (let j = -5; j <= 5; j++) for (let i = -7; i <= 7; i++) pts.push({ x: 120 + (i + (Math.abs(j) % 2) / 2) * a + (R() - 0.5) * 1.6, y: 76 + j * a * 0.866 + (R() - 0.5) * 1.6 });
  const d = blob(120, 76, 56, 0.28, 8, 1.5); const isle = mix(t.base, t.hues.brown, whiteHair ? 0.1 : 0.28);
  return (
    <SkinPatch title={title} mm={60} lesions={dots ? scatter(34, 23, { x: 6, y: 4, w: 228, h: 132 }, 1.2, 2.4, 5).filter((p) => { const q = Math.hypot((p.x - 120) / 1.5, p.y - 76); return q > 60 && q < 80; }).map((p) => ({ k: 'macule', hue: 'white', s: 0.95, irr: 0.1, x: p.x, y: p.y, r: p.r, seed: p.seed })) : []}>
      <clipPath id={id}><path d={d} /></clipPath>
      {grade > 0 && <path d={d} fill={lesionColor(T, 'white', 0.95)} stroke={mix(t.base, t.line, 0.3)} strokeWidth={0.6} />}
      <g clipPath={`url(#${id})`}>
        {grade > 0 && r > 0.4 && pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={r} fill={isle} />)}
        {pts.map((p, i) => (i % 2 ? null : <path key={i} d={`M${p.x.toFixed(1)},${p.y.toFixed(1)} q3,-5 7,-9`} fill="none" stroke={whiteHair && grade > 0 ? '#f7f3ea' : '#1d1310'} strokeWidth={whiteHair ? 1 : 0.8} opacity={0.9} />))}
      </g>
    </SkinPatch>
  );
}
const V = (p: Partial<VasiIn>): VasiIn => ({ ...ZERO_VASI, ...p });
const VASI_PRE: { l: string; v: { v: VasiIn; f: [number, number] } }[] = [
  { l: 'Girl, 10, lids and knees', v: { v: V({ head: { hu: 0.5, grade: 100 }, legs: { hu: 2, grade: 90 }, arms: { hu: 0.5, grade: 75 } }), f: [0.5, 100] } },
  { l: 'Man, 31, spreading', v: { v: V({ head: { hu: 2, grade: 90 }, hands: { hu: 2, grade: 100 }, arms: { hu: 3, grade: 75 }, trunk: { hu: 5, grade: 75 }, legs: { hu: 2, grade: 50 } }), f: [1.5, 90] } },
  { l: 'Woman, 60, nearly all', v: { v: V({ head: { hu: 9, grade: 100 }, hands: { hu: 4, grade: 100 }, arms: { hu: 12, grade: 100 }, trunk: { hu: 30, grade: 90 }, legs: { hu: 26, grade: 100 }, feet: { hu: 4, grade: 100 } }), f: [3, 100] } },
];
function VasiLab() {
  const [mode, setMode] = useState<'score' | 'time' | 'trial'>('score'); const [pre, setPre] = useState(VASI_PRE[0].l);
  const [v, setV] = useState<VasiIn>(VASI_PRE[0].v.v); const [face, setFace] = useState<[number, number]>(VASI_PRE[0].v.f); const [site, setSite] = useState<VasiSite>('legs');
  const [month, setMonth] = useState(6); const [rs, setRs] = useState<RepSite>('face'); const [white, setWhite] = useState(false); const [treat, setTreat] = useState(true); const [tr, setTr] = useState(TRIALS[0].id);
  const S = SITES.find((x) => x.id === site) ?? SITES[0]; const A = v[site]; const T = useTone();
  const marks = Object.fromEntries(REGION_IDS.map((r) => { const s = siteOf(r); const c = SITES.find((x) => x.id === s)!; return [r, v[s].hu <= 0 ? 0 : clamp(0.25 + 0.75 * Math.sqrt(vasiPart(v[s], c.cap) / c.cap), 0, 1)]; }));
  const total = tVasi(v), f0 = fVasi(face[0], face[1]);
  const rep = repigment(month, rs, white, treat); const now = nearestGrade(100 * (1 - rep)); const better = improvement(100, now); const trial = TRIALS.find((x) => x.id === tr) ?? TRIALS[0];
  return (
    <Frame id="vasi-lab" title="Score it, treat it, watch it come back" sub="Count hand units, read how white the skin is, then move the months and see pigment return around the hairs." src={['pg-vasi', 'pg-passeron', 'pg-bae17', 'pg-opzelura', 'pg-upa']}>
      <ToneBar className="mb-3" />
      <Segmented value={mode} onChange={setMode} options={[{ v: 'score', l: '1. Score' }, { v: 'time', l: '2. Months' }, { v: 'trial', l: '3. Odds' }]} />
      {mode === 'score' && (
        <div className="mt-3">
          <Presets items={VASI_PRE} on={pre} onPick={(x, l) => { setPre(l); setV(x.v); setFace(x.f); }} />
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="min-w-0">
              <BodyMap title={`Body chart. Total VASI ${round(total)}`} marks={marks} hue="white" onPick={(r) => setSite(siteOf(r))} chosen={REGION_IDS.filter((r) => siteOf(r) === site)} />
              <Note>Tap a body part to score it. The outline shows the site you are on.</Note>
            </div>
            <div className="min-w-0 space-y-3">
              <Segmented label="Site" value={site} onChange={setSite} options={SITES.map((s) => ({ v: s.id, l: s.name }))} />
              <Slider label={`${S.name}: hand units (1 = the patient's palm and fingers)`} value={A.hu} min={0} max={S.cap} step={0.5} onChange={(x) => setV({ ...v, [site]: { ...A, hu: x } })} hint={`up to ${S.cap}% of the skin here`} />
              <Segmented label="Pigment lost inside the patches" value={String(A.grade)} onChange={(g) => setV({ ...v, [site]: { ...A, grade: Number(g) } })} options={GRADES.map((g) => ({ v: String(g), l: `${g}%` }))} />
              <IslandPatch grade={A.hu > 0 ? A.grade : 0} title={`Patch with ${A.grade} percent of the pigment lost: ${GRADE_TEXT[A.grade]}`} />
              <p className="text-sm" aria-live="polite"><b>{A.grade}%:</b> {GRADE_TEXT[A.grade]}. {S.name}: {round(A.hu)} x {A.grade / 100} = <b>{round(vasiPart(A, S.cap), 2)}</b></p>
              <div className="grid grid-cols-3 gap-2"><Stat label="Total VASI, 0 to 100" value={round(total)} /><Stat label="Skin affected" value={`${round(bsaOf(v))}%`} /><Stat label="Facial VASI, 0 to 3" value={round(f0, 2)} /></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Slider label="Face: hand units" value={face[0]} min={0} max={3} step={0.1} onChange={(x) => setFace([x, face[1]])} />
                <Slider label="Face: pigment lost" value={face[1]} min={0} max={100} step={5} unit="%" onChange={(x) => setFace([face[0], nearestGrade(x)])} hint="snaps to the 7 grades" />
              </div>
              <Verdict tone={bsaOf(v) <= 10 ? 'info' : 'warn'} title={bsaOf(v) <= 10 ? 'Within the 10% limit of ruxolitinib cream' : bsaOf(v) > 50 ? 'More than half of the skin' : 'Over 10%: light or a pill leads, cream for chosen sites'}>{bsaOf(v) <= 10 ? 'Labeled from age 12 for nonsegmental vitiligo.' : bsaOf(v) > 50 ? 'Ask what the person wants: some choose to remove the last islands of pigment, for good.' : 'NB-UVB 2 to 3 times a week, and from age 12 upadacitinib is an option after screening.'}</Verdict>
            </div>
          </div>
        </div>
      )}
      {mode === 'time' && (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-2">
            <IslandPatch grade={now} whiteHair={white} dots={!treat && month > 1} title={`Patch at month ${month}: ${now} percent of the pigment still lost`} />
            <p className="text-sm" aria-live="polite"><b>Month {month}: {now}% still white.</b> {!treat ? 'Untreated and active: confetti dots appear around the edge.' : now >= 100 ? 'Nothing to see yet. This is when people give up.' : white ? 'The hairs are white, so there is no reserve. A little color creeps in from the edge at best.' : now > 50 ? 'Brown dots around the hairs: the first sign of response.' : 'The dots have joined.'}</p>
            <Plot x={[0, 24]} y={[0, 100]} xTicks={[0, 6, 12, 18, 24]} yTicks={[0, 25, 50, 75, 100]} xLabel="months of treatment" yLabel="% repigmented" title="Drawing model of repigmentation by site over 24 months" h={190}>
              {(sx, sy) => (
                <>
                  <rect x={sx(0)} y={sy(100)} width={sx(6) - sx(0)} height={sy(0) - sy(100)} fill="currentColor" opacity={0.06} /><text x={sx(3)} y={sy(92)} textAnchor="middle" fontSize={9} fill="currentColor">too early to judge</text>
                  {(['face', 'body', 'hands'] as const).map((k, i) => { const L = Array.from({ length: 49 }, (_, j) => [j / 2, 100 * repigment(j / 2, k, white, treat)] as [number, number]); return <g key={k}><path d={pathOf(L, sx, sy)} fill="none" stroke={[GREEN, AMBER, RED][i]} strokeWidth={k === rs ? 3.2 : 1.4} strokeDasharray={['', '6 3', '2 3'][i]} /><text x={sx(23.6)} y={sy(L[48][1]) - 5} textAnchor="end" fontSize={9} fill={[GREEN, AMBER, RED][i]}>{['face', 'body', 'hands, feet'][i]}</text></g>; })}
                  <circle cx={sx(month)} cy={sy(rep * 100)} r={5} fill="currentColor" />
                </>
              )}
            </Plot>
            <Note>Drawing model: the ceilings (face about 80%, body 50%, hands and feet little) are published; the curve between them is ours and one patient can differ a lot.</Note>
          </div>
          <div className="min-w-0 space-y-3">
            <Slider label="Months" value={month} min={0} max={24} onChange={setMonth} />
            <Segmented label="Where" value={rs} onChange={setRs} options={[{ v: 'face', l: 'Face' }, { v: 'body', l: 'Trunk, limbs' }, { v: 'hands', l: 'Hands, feet' }]} />
            <Toggle label="On cream and light" on={treat} onChange={setTreat} />
            <Toggle label="Hairs in the patch are white" on={white} onChange={setWhite} hint="the follicle has lost its melanocytes" />
            <div className="grid grid-cols-2 gap-2"><Stat label="Score fell by" value={`${round(better, 0)}%`} tone={better >= 75 ? GREEN : better >= 50 ? AMBER : undefined} /><Stat label="VASI goals met" value={better >= 90 ? '50, 75, 90' : better >= 75 ? '50, 75' : better >= 50 ? '50' : 'none yet'} /></div>
            <Verdict tone={better >= 75 ? 'ok' : month < 6 ? 'info' : 'warn'} title={better >= 75 ? 'VASI75: the success line of the trials' : month < 6 ? 'Keep going to month 6 before you judge' : 'Below the trial line at this point'}>{better >= 75 ? 'Now keep it: tacrolimus 0.1% twice a week cut relapse from 40 to 9.7%.' : rs === 'hands' || white ? 'Say so early. Camouflage, or a graft when stable for 12 months.' : 'Check adherence, add light to cream, look for confetti, and think of a pill from age 12 for nonsegmental disease.'}</Verdict>
          </div>
        </div>
      )}
      {mode === 'trial' && (
        <div className="mt-3 space-y-3">
          <Segmented label="Of 100 people treated, how many get there?" value={tr} onChange={setTr} options={TRIALS.map((x) => ({ v: x.id, l: x.name }))} />
          <div className="grid grid-cols-2 gap-4">
            {[{ n: trial.yes, l: `${trial.name}, ${trial.when}` }, { n: trial.ctl, l: trial.ctlName }].map((g, k) => (
              <div key={k} className="min-w-0"><svg viewBox="0 0 110 110" className="h-auto w-full max-w-[220px]" role="img" aria-label={`${g.n} of 100: ${g.l}`}><title>{`${g.n} of 100: ${g.l}`}</title>{Array.from({ length: 100 }, (_, i) => { const on = i < Math.round(g.n); return <circle key={i} cx={6 + (i % 10) * 11} cy={6 + Math.floor(i / 10) * 11} r={on ? 4.6 : 3.4} fill={on ? TONES[T].hues.brown : 'none'} stroke={on ? 'currentColor' : GRAY} strokeWidth={0.8} />; })}</svg><div className="text-sm"><b>{g.n}%</b> {g.l}</div></div>
            ))}
          </div>
          <p className="text-sm">Goal: {trial.what}. {trial.id === 'uvb' ? 'Pooled single arms without a control group: 266 to 540 people. The gain comes from staying on it.' : trial.id === 'rux' ? 'First of two trials; the second gave 29.9 against 12.9%. By week 52 half (50.3%) had reached it.' : 'First of two trials, 614 people together; the second gave 23 against 7%.'} The trials differ in patients and endpoints, so do not rank them against each other.</p>
          <Cite ids={[trial.src]} />
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 2. vitiligo-plan ───────────── */
const VSIGNS = [{ id: 'confetti', l: 'confetti dots' }, { id: 'koebner', l: 'Koebner lines' }, { id: 'tri', l: 'tan or blurred border' }, { id: 'inflamed', l: 'raised, inflamed border' }];
const VIT_PRE: { l: string; v: VitIn }[] = [
  { l: 'Child, 8, face', v: { seg: false, signs: [], site: 'face', bsa: 1.5, age: 8, stable: 2, heart: false, pregnant: false } },
  { l: 'Teen, 15, spreading', v: { seg: false, signs: ['confetti', 'koebner'], site: 'body', bsa: 12, age: 15, stable: 0, heart: false, pregnant: false } },
  { l: 'Segment, stable 2 years', v: { seg: true, signs: [], site: 'face', bsa: 1, age: 22, stable: 24, heart: false, pregnant: false } },
  { l: 'Smoker, 58, heart stent', v: { seg: false, signs: ['tri'], site: 'hands', bsa: 18, age: 58, stable: 0, heart: true, pregnant: false } },
];
function VitiligoPlan() {
  const [q, setQ] = useState<VitIn>(VIT_PRE[1].v); const [on, setOn] = useState(VIT_PRE[1].l); const up = (p: Partial<VitIn>) => { setQ({ ...q, ...p }); setOn(''); }; const r = vitiligoPlan(q);
  const L: Lesion[] = q.seg ? [{ k: 'macule', x: 70, y: 70, r: 44, hue: 'white', s: 0.95, irr: 0.5, seed: 4, aspect: 1.1 }] : [{ k: 'macule', x: 66, y: 70, r: 32, hue: 'white', s: 0.95, irr: 0.35, seed: 4 }, { k: 'macule', x: 174, y: 70, r: 32, hue: 'white', s: 0.95, irr: 0.35, seed: 4 }];
  const ex: Lesion[] = [...(q.signs.includes('tri') ? L.map((l) => ({ ...l, r: l.r * 1.28, hue: 'pale' as const, s: 0.6, soft: true })) : []), ...(q.signs.includes('inflamed') ? L.map((l) => ({ ...l, k: 'ring' as const, r: l.r * 1.16, hue: 'red' as const, s: 0.7 })) : [])];
  const dots: Lesion[] = q.signs.includes('confetti') ? L.flatMap((l, k) => scatter(26, 60 + k, { x: l.x - 56, y: 4, w: 112, h: 130 }, 1, 2, 3).filter((p) => { const d = Math.hypot(p.x - l.x, p.y - l.y); return d > l.r * 1.2 && d < l.r * 1.8 && (!q.seg || p.x < 118); }).map((p) => ({ k: 'macule' as const, hue: 'white' as const, s: 0.95, x: p.x, y: p.y, r: p.r, seed: p.seed }))) : [];
  const koe: Lesion[] = q.signs.includes('koebner') ? [{ k: 'streak', x: 118, y: 122, r: 46, hue: 'white', s: 0.95, rot: -8, seed: 3 }] : [];
  return (
    <Frame id="vitiligo-plan" title="Build the plan" sub="Type, activity, place, age and risk decide; each line says why." src={['pg-task1', 'pg-task2', 'pg-passeron', 'pg-pedvit', 'pg-opzelura', 'pg-upa', 'pg-segm20']}>
      <ToneBar className="mb-3" />
      <Presets items={VIT_PRE} on={on} onPick={(x, l) => { setQ(x); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch title={`${r.title}, drawn on a patch of skin with the body midline`} lesions={[...ex, ...L, ...dots, ...koe]} mm={120}><line x1={120} x2={120} y1={0} y2={138} stroke="#ffffff" strokeWidth={0.9} strokeDasharray="4 4" opacity={0.7} /><text x={123} y={11} fontSize={8} fill="#ffffff" stroke="#000000" strokeWidth={0.25}>midline</text></SkinPatch>
          <Segmented label="Type" value={q.seg ? 's' : 'n'} onChange={(x) => up({ seg: x === 's' })} options={[{ v: 'n', l: 'Both sides (nonsegmental)' }, { v: 's', l: 'One block, one side (segmental)' }]} />
          <Chips label="Signs of spread" items={VSIGNS} on={q.signs} set={(s) => up({ signs: s })} />
          <Segmented label="Site that matters most" value={q.site} onChange={(x) => up({ site: x })} options={[{ v: 'face', l: 'Face' }, { v: 'body', l: 'Trunk, limbs' }, { v: 'hands', l: 'Hands, feet' }]} />
          <div className="grid gap-3 sm:grid-cols-2"><Slider label="Age" value={q.age} min={1} max={80} unit=" y" onChange={(x) => up({ age: x })} /><Slider label="Skin affected" value={q.bsa} min={0.5} max={80} step={0.5} unit="%" onChange={(x) => up({ bsa: x })} /></div>
          <Slider label="Months without change" value={q.stable} min={0} max={36} onChange={(x) => up({ stable: x })} />
          <Toggle label="Heart disease, past clot, smoker, or over 50 with a risk factor" on={q.heart} onChange={(x) => up({ heart: x })} />
          <Toggle label="Pregnant or trying" on={q.pregnant} onChange={(x) => up({ pregnant: x })} />
        </div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          <Verdict tone={r.active ? 'warn' : 'ok'} title={r.title}>{r.active ? 'Any sign of activity means: stop the spread, then bring color back.' : 'Quiet disease: aim for color, judge at 6 months.'}</Verdict>
          {r.lines.map((l) => (
            <div key={l.head} className="flex gap-2 rounded-xl border p-2.5 text-sm" style={{ borderColor: l.kind === 'do' ? GREEN : l.kind === 'no' ? RED : AMBER }}>
              <span className="h-fit w-[4.25rem] shrink-0 rounded-md px-1 py-0.5 text-center text-xs font-bold text-white" style={{ background: l.kind === 'do' ? GREEN : l.kind === 'no' ? RED : AMBER }}>{l.kind === 'do' ? 'Do' : l.kind === 'no' ? 'Not' : 'Consider'}</span>
              <span className="min-w-0"><b>{l.head}.</b> {l.body}</span>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. white-patch ───────────── */
const sp = (n: number, seed: number, box: [number, number, number, number], r0: number, r1: number, gap: number, l: Omit<Lesion, 'x' | 'y' | 'r'>): Lesion[] => scatter(n, seed, { x: box[0], y: box[1], w: box[2], h: box[3] }, r0, r1, gap).map((p) => ({ ...l, x: p.x, y: p.y, r: p.r, seed: p.seed }));
const WL: Record<WhiteId, Lesion[]> = {
  vitiligo: [{ k: 'macule', x: 62, y: 62, r: 36, hue: 'white', s: 0.97, irr: 0.4, seed: 6 }, { k: 'macule', x: 178, y: 62, r: 36, hue: 'white', s: 0.97, irr: 0.4, seed: 9 }, ...sp(9, 8, [95, 20, 50, 100], 1.5, 3.5, 4, { k: 'macule', hue: 'white', s: 0.95 })],
  alba: [{ k: 'macule', x: 70, y: 56, r: 30, hue: 'pale', s: 0.55, soft: true, scale: 'fine', seed: 3, aspect: 1.2 }, { k: 'macule', x: 162, y: 84, r: 34, hue: 'pale', s: 0.55, soft: true, scale: 'fine', seed: 11, aspect: 1.2 }],
  versicolor: sp(26, 31, [30, 6, 180, 120], 7, 13, -4, { k: 'macule', hue: 'pale', s: 0.8, irr: 0.25, aspect: 1.15, scale: 'fine' }),
  ashleaf: [{ k: 'macule', x: 60, y: 46, r: 13, hue: 'pale', s: 0.85, irr: 0.12, seed: 2, aspect: 2, rot: -30 }, { k: 'macule', x: 150, y: 38, r: 10, hue: 'pale', s: 0.85, irr: 0.12, seed: 5, aspect: 2.1, rot: 20 }, { k: 'macule', x: 190, y: 100, r: 14, hue: 'pale', s: 0.85, irr: 0.12, seed: 8, aspect: 1.9, rot: 65 }, { k: 'macule', x: 90, y: 112, r: 9, hue: 'pale', s: 0.85, irr: 0.12, seed: 12, aspect: 2, rot: 5 }],
  nevus: [{ k: 'macule', x: 120, y: 70, r: 42, hue: 'pale', s: 0.8, irr: 1, seed: 21, aspect: 1.35 }],
  leprosy: [{ k: 'ring', x: 120, y: 70, r: 47, hue: 'red', s: 0.35, irr: 0.2, seed: 4, aspect: 1.25 }, { k: 'macule', x: 120, y: 70, r: 42, hue: 'pale', s: 0.72, irr: 0.2, seed: 4, aspect: 1.25 }],
  guttate: sp(30, 17, [8, 6, 224, 122], 2, 4.6, 7, { k: 'macule', hue: 'white', s: 0.92, irr: 0.15 }),
  mf: [{ k: 'macule', x: 62, y: 50, r: 34, hue: 'pale', s: 0.75, irr: 0.6, seed: 14, aspect: 1.2, scale: 'fine' }, { k: 'macule', x: 168, y: 46, r: 28, hue: 'pale', s: 0.65, irr: 0.6, seed: 25, scale: 'fine' }, { k: 'macule', x: 138, y: 108, r: 26, hue: 'red', s: 0.28, irr: 0.5, seed: 30, aspect: 1.4 }],
  pmh: [...sp(14, 41, [66, 4, 108, 126], 10, 17, -8, { k: 'macule', hue: 'pale', s: 0.6, soft: true, irr: 0.12 }), ...sp(5, 12, [8, 10, 50, 110], 7, 10, 4, { k: 'macule', hue: 'pale', s: 0.55, soft: true })],
  pih: [{ k: 'macule', x: 82, y: 58, r: 30, hue: 'pale', s: 0.7, irr: 0.6, seed: 9, aspect: 1.5, soft: true }, { k: 'macule', x: 160, y: 92, r: 24, hue: 'pale', s: 0.65, irr: 0.6, seed: 17, aspect: 1.5, soft: true }, { k: 'lichenified', x: 82, y: 58, r: 14, hue: 'brown', s: 0.5, seed: 5 }],
};
const WOOD_FILL: Record<WhiteId, string> = { vitiligo: '#d5ebff', alba: '#4c4680', versicolor: '#4a447c', ashleaf: '#9196c4', nevus: '#8f92bb', leprosy: '#544f88', guttate: '#3d376c', mf: '#544f88', pmh: '#544f88', pih: '#544f88' };
function WoodPatch({ id }: { id: WhiteId }) {
  const T = useTone(); const g = `w${useId().replace(/[^a-zA-Z0-9]/g, '')}`; const base = mix('#352d66', '#120e2c', T / 5); const f = WOOD_FILL[id]; const soft = id === 'alba' || id === 'pmh' || id === 'pih';
  return (
    <svg viewBox="0 0 240 160" className="h-auto w-full rounded-xl" role="img" aria-label="The same patch under a Wood lamp"><title>The same patch under a Wood lamp in a dark room</title>
      <defs><filter id={`${g}b`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3" /></filter><filter id={`${g}h`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6" /></filter></defs>
      <rect width={240} height={160} fill={base} />
      {WL[id].filter((l) => l.k === 'macule' && l.hue !== 'red').map((l, i) => { const d = blob(l.x, l.y, l.r, l.irr ?? 0.12, l.seed ?? 1, l.aspect ?? 1); return <g key={i} transform={l.rot ? `rotate(${l.rot} ${l.x} ${l.y})` : undefined}>{id === 'vitiligo' && <path d={d} fill="#8ec5ff" opacity={0.7} filter={`url(#${g}h)`} />}<path d={d} fill={id === 'versicolor' && i % 3 !== 0 ? '#d8a43c' : f} opacity={id === 'versicolor' ? 0.8 : 1} filter={soft ? `url(#${g}b)` : undefined} /></g>; })}
      {id === 'vitiligo' && sp(16, 77, [10, 100, 220, 50], 2, 6, 5, { k: 'macule' }).map((l, i) => <path key={i} d={blob(l.x, l.y, l.r, 0.3, l.seed ?? 1)} fill="#d5ebff" />)}
      {id === 'pmh' && scatter(46, 9, { x: 60, y: 6, w: 120, h: 130 }, 1.3, 1.7, 9).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#ff5a4d" />)}
      <text x={8} y={152} fontSize={9} fill="#cfcaf5">Wood lamp, 365 nm, dark room</text>
    </svg>
  );
}
function draw(n: number) { const R = rng(n * 131 + 17); R(); let i = Math.floor(R() * WHITES.length); const pr = rng((n - 1) * 131 + 17); pr(); if (n > 0 && Math.floor(pr() * WHITES.length) === i) i = (i + 1 + (n % 5)) % WHITES.length; const w = WHITES[i]; const who = w.who[Math.floor(R() * w.who.length)]; const o = WHITES.filter((x) => x.id !== w.id).map((x) => ({ x, k: R() })).sort((a, b) => a.k - b.k).slice(0, 3).map((q) => ({ x: q.x, k: R() })); const opts = [...o, { x: w, k: R() }].sort((a, b) => a.k - b.k).map((q) => q.x); return { w, who, opts }; }
function WhitePatch() {
  const [n, setN] = useState(0); const [seen, setSeen] = useState<string[]>([]); const [pick, setPick] = useState<WhiteId | null>(null); const [score, setScore] = useState([0, 0]); const { w, who, opts } = draw(n); const P = pick ? WHITES.find((x) => x.id === pick) : null;
  const choose = (id: WhiteId) => { if (pick) return; setPick(id); setScore([score[0] + (id === w.id ? 1 : 0), score[1] + 1]); };
  const tests = [{ id: 'wood', l: 'Wood lamp', I: Lightbulb, t: w.wood }, { id: 'touch', l: 'Touch with cotton wool', I: Hand, t: w.touch }, { id: 'scrape', l: 'Scrape for KOH', I: Droplet, t: w.scrape }];
  return (
    <Frame id="white-patch" title="White patch: which one?" sub="New patient every time. Look, choose your tests, then commit." src={['pg-stathypo', 'pg-aafp19', 'pg-statvit', 'pg-hansen', 'pg-mf', 'pg-pcdspmh', 'pg-tsc']}>
      <ToneBar className="mb-3" />
      <div className="mb-2 flex justify-between text-xs text-muted-foreground"><span>Patient {n + 1}</span><span>{score[0]} right of {score[1]}</span></div>
      <p className="mb-3 rounded-xl bg-muted/60 p-3 text-sm font-medium">{who}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0"><SkinPatch title="Pale patches in daylight" lesions={WL[w.id]} mm={120} /><Note>Daylight, 12 cm wide. The tone follows your choice above.</Note></div>
        <div className="min-w-0">{seen.includes('wood') ? <WoodPatch id={w.id} /> : <div className="flex aspect-[3/2] items-center justify-center rounded-xl border-2 border-dashed text-sm text-muted-foreground">Lamp is off</div>}</div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{tests.map((t) => <Button key={t.id} variant="outline" disabled={seen.includes(t.id)} onClick={() => setSeen([...seen, t.id])}><t.I className="h-4 w-4" /> {t.l}</Button>)}</div>
      <ul className="mt-2 space-y-1 text-sm" aria-live="polite">{tests.filter((t) => seen.includes(t.id)).map((t) => <li key={t.id}><b>{t.l}:</b> {t.t}</li>)}</ul>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">{opts.map((o) => <button key={o.id} type="button" disabled={!!pick} onClick={() => choose(o.id)} className={cn('rounded-xl border p-2.5 text-left text-sm font-medium transition', !pick && 'hover:border-primary hover:bg-primary/5', pick && o.id === w.id && 'ring-2 ring-emerald-500', pick === o.id && o.id !== w.id && 'ring-2 ring-rose-500')}>{o.name}</button>)}</div>
      {pick && P && (
        <div className="mt-3 space-y-2">
          <Verdict tone={pick === w.id ? 'ok' : 'warn'} title={pick === w.id ? `Yes: ${w.name}` : `It is ${w.name}`}>{w.key} <b>Next:</b> {w.next}{pick !== w.id && <span className="mt-1 block"><b>{P.name}</b> would show: {P.key}</span>}{!seen.length && <span className="mt-1 block">You did not test. The lamp, a wisp of cotton and a scrape take two minutes.</span>}</Verdict>
          <div className="flex items-center justify-between"><Cite ids={[w.src]} /><Button onClick={() => { setN(n + 1); setSeen([]); setPick(null); }}>Next patient <ArrowRight className="h-4 w-4" /></Button></div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 4. melanin-depth ───────────── */
interface DepthIn { d: number; load: number }
const DEPTH_PRE: { l: string; v: DepthIn; note: string }[] = [
  { l: 'Acne mark', v: { d: 0.08, load: 0.7 }, note: 'Postinflammatory mark, epidermal. Clear the acne and wait 6 to 12 months.' },
  { l: 'Melasma, mixed', v: { d: 0.38, load: 0.6 }, note: 'Most stubborn melasma is mixed. The cream takes the brown share.' },
  { l: 'After lichen planus', v: { d: 0.66, load: 0.75 }, note: 'Interface damage drops melanin into the dermis, where macrophages hold it for years.' },
  { l: 'Amiodarone, silver', v: { d: 0.88, load: 0.7 }, note: 'Drug or metal in the dermis. Blue-gray on lit skin.' },
  { l: 'Newborn, lower back', v: { d: 1, load: 0.55 }, note: 'Congenital dermal melanocytosis: melanocytes left deep in the dermis. Harmless, fades in childhood: see the birthmarks topic.' },
];
const wave = (x: number) => Math.pow((1 + Math.cos((x / 42) * Math.PI * 2)) / 2, 1.3) * 22.1;
function MelaninDepth() {
  const [q, setQ] = useState<DepthIn>(DEPTH_PRE[1].v); const [on, setOn] = useState(DEPTH_PRE[1].l); const [wood, setWood] = useState(false); const T = useTone(); const r = depthRead(q.d); const col = seenColor(T, q.d, q.load); const t = TONES[T];
  const f = clamp((q.d - 0.12) / 0.5, 0, 1); const N = Math.round(40 + 150 * q.load); const R = rng(7);
  const gr = Array.from({ length: N }, () => { const u = R(), x = R() * 266, a = R(), b = R(); return { x, derm: u < f, a, b }; });
  const deepY = 104 + clamp((q.d - 0.3) / 0.7, 0, 1) * 62; const cells = Array.from({ length: Math.round(f * (8 + 16 * q.load)) }, (_, i) => { const x = 10 + ((i * 47.3) % 248); return { x, y: deepY + 8 + ((i * 0.618) % 1) * 22 + (q.d < 0.6 ? wave(x) * 0.5 : 0) }; });
  const epi = f < 0.75; const stopY = f > 0.5 ? deepY + 12 : 76;
  const woodCol = r.tone === 'ok' ? mix('#3c3570', '#0f0a24', 0.75) : r.tone === 'warn' ? mix('#3c3570', '#0f0a24', 0.4) : mix('#3c3570', '#0f0a24', 0.1);
  return (
    <Frame id="melanin-depth" title="Brown, gray or blue: how deep is it?" sub="Push the pigment down and watch the color, the lamp and the calendar change." src={['pg-statpih', 'pg-mel17', 'pg-jabfm', 'pg-ganderm']}>
      <ToneBar className="mb-3" />
      <Presets items={DEPTH_PRE} on={on} onPick={(x, l) => { setQ(x); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <SkinSection title={`Skin in cross-section with pigment in the ${r.where}`} infiltrate={q.d > 0.5 && q.d < 0.8 ? 'perivascular' : 'none'}>
            <g pointerEvents="none">
              {gr.filter((p) => !p.derm).map((p, i) => <circle key={i} cx={p.x} cy={82 + wave(p.x) - 3 - p.a * p.a * 34 * (0.35 + 0.65 * q.load)} r={1.3 + p.b} fill="#3a1a0c" opacity={0.9} />)}
              {cells.map((c, i) => <g key={i}><ellipse cx={c.x} cy={c.y} rx={6} ry={4.4} fill="#d9b7a6" stroke="#6b4a3c" strokeWidth={0.5} />{[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={c.x - 3 + k * 1.5} cy={c.y + (k % 2 ? 1.4 : -1.2)} r={1.2} fill="#2c1711" />)}</g>)}
              {[{ x: 60, c: '#e0483d', y: stopY + 10 }, { x: 76, c: '#36a852', y: Math.min(stopY + 4, 150) }, { x: 92, c: '#3f7be0', y: Math.min(stopY - 4, 128) }].map((ray) => <path key={ray.x} d={`M${ray.x},2 V${ray.y.toFixed(1)}`} stroke={ray.c} strokeWidth={2.4} strokeDasharray="5 2.5" fill="none" />)}
              {!epi && <path d={`M92,${Math.min(stopY - 6, 124)} Q108,96 118,6 M118,6 l-5,7 M118,6 l3.5,8`} stroke="#3f7be0" strokeWidth={2.4} fill="none" />}
            </g>
          </SkinSection>
          <Note>{f < 0.3 ? 'Red, green and blue light all end in the epidermal melanin, so little comes back: brown.' : epi ? 'Part of the light ends in epidermal melanin, part reaches the pigment below: brown with a gray cast.' : 'Red and green light reach the deep pigment and are swallowed. Blue light is scattered back before it gets there: gray to blue.'}</Note>
          <Slider label="Depth of the pigment" value={Math.round(q.d * 100)} min={0} max={100} onChange={(x) => { setQ({ ...q, d: x / 100 }); setOn(''); }} hint={r.where} />
          <Slider label="Amount of pigment" value={Math.round(q.load * 100)} min={10} max={100} onChange={(x) => { setQ({ ...q, load: x / 100 }); setOn(''); }} />
        </div>
        <div className="min-w-0 space-y-3">
          {wood ? (
            <svg viewBox="0 0 240 120" className="h-auto w-full rounded-xl" role="img" aria-label="Patch under the Wood lamp"><title>{`Under the Wood lamp: ${r.wood}`}</title><rect width={240} height={120} fill={mix('#3c3570', '#1a1438', T / 6)} /><path d={blob(120, 58, 40, 0.5, 9, 1.7)} fill={woodCol} opacity={T > 3 ? 0.5 : 0.95} /></svg>
          ) : (
            <SkinPatch h={120} title={`The patch looks ${r.word}`} lesions={[]} mm={50}><path d={blob(120, 58, 42, 0.5, 9, 1.7)} fill={col} opacity={0.35} /><path d={blob(120, 58, 39, 0.5, 9, 1.7)} fill={col} /></SkinPatch>
          )}
          <Toggle label="Wood lamp" on={wood} onChange={setWood} hint={T > 3 ? 'on this skin tone the lamp says little' : 'dark room, 10 cm away'} />
          <div className="grid grid-cols-2 gap-2"><Stat label="You see" value={<span className="flex items-center gap-2"><span className="inline-block h-5 w-5 rounded-full border" style={{ background: col }} />{r.word}</span>} /><Stat label="Dermal share" value={`${Math.round(f * 100)}%`} /></div>
          <Verdict tone={r.tone} title={`Time to fade: ${r.months}`}>{r.cream} Under the lamp: {r.wood}. The lamp can mislead in mixed pigment, so trust daylight and the dermatoscope.</Verdict>
          {on && <p className="text-sm">{DEPTH_PRE.find((x) => x.l === on)?.note}</p>}
          <Note>Colors on skin tone {t.name} are a drawing model of light scattering, not a measurement.</Note>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. melasma-plan ───────────── */
const M0: Omit<MelIn, 'tone'> = { pregnant: false, hormone: false, clot: false, smoke: false, dermal: false, failed: false, irritated: false };
const MEL_PRE: { l: string; v: Omit<MelIn, 'tone'> }[] = [
  { l: 'First visit', v: M0 }, { l: '20 weeks pregnant', v: { ...M0, pregnant: true } }, { l: 'On the pill, creams failed', v: { ...M0, hormone: true, failed: true } }, { l: 'Relapse, gray, no clot risk', v: { ...M0, dermal: true, failed: true } }, { l: 'Raw from a peel', v: { ...M0, irritated: true, dermal: true } },
];
const KEYS: { k: keyof Omit<MelIn, 'tone'>; l: string; h?: string }[] = [
  { k: 'pregnant', l: 'Pregnant or nursing' }, { k: 'hormone', l: 'Pill, patch, ring or other hormonal contraception' }, { k: 'clot', l: 'Clot in patient or family, or a blood thinner' }, { k: 'smoke', l: 'Smokes' }, { k: 'dermal', l: 'Gray areas (dermal share)' }, { k: 'failed', l: 'Triple cream already tried in full' }, { k: 'irritated', l: 'Skin burns or peels now' },
];
function MelasmaPlan() {
  const [q, setQ] = useState(MEL_PRE[0].v); const [on, setOn] = useState(MEL_PRE[0].l); const [tint, setTint] = useState(true); const [glass, setGlass] = useState(true); const [coat, setCoat] = useState(2); const T = useTone(); const full: MelIn = { ...q, tone: T }; const p = melasmaPlan(full); const x = txaCheck(full); const g = sunscreenG(3) * (coat / 2);
  const hue = q.dermal ? 'gray' as const : 'brown' as const;
  return (
    <Frame id="melasma-plan" title="Melasma: morning and night" sub="Switch the facts on and off; the plan rewrites itself." src={['pg-triluma', 'pg-txa', 'pg-meldelphi', 'pg-iron14', 'pg-iron20', 'pg-tint25', 'pg-melpreg', 'pg-spf12', 'pg-azelex']}>
      <ToneBar className="mb-3" />
      <Presets items={MEL_PRE} on={on} onPick={(v, l) => { setQ(v); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="min-w-0 space-y-3">
          <FaceMap title="Melasma on the forehead, cheeks, nose and upper lip" hue={hue} marks={{ forehead: 0.45, cheek: 0.7, nosebridge: 0.4, upperlip: 0.6, chin: 0.2 }} className="max-w-[200px]" />
          <div className="space-y-1.5">{KEYS.map((k) => <Toggle key={k.k} label={k.l} on={q[k.k]} onChange={(v) => { setQ({ ...q, [k.k]: v }); setOn(''); }} />)}</div>
        </div>
        <div className="min-w-0 space-y-3" aria-live="polite">
          <div className="grid gap-2 sm:grid-cols-2">
            {[{ h: 'Morning', hu: 45, l: p.am }, { h: 'Night', hu: 245, l: p.pm }].map((b) => <div key={b.h} className="rounded-xl border p-3 text-sm" style={{ background: `hsl(${b.hu} 70% 50% / .1)`, borderColor: `hsl(${b.hu} 60% 50% / .5)` }}><div className="mb-1 font-semibold">{b.h}</div><ul className="list-disc space-y-1 pl-4">{b.l.map((s) => <li key={s}>{s}</li>)}</ul></div>)}
          </div>
          {p.more.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm">{p.more.map((s) => <li key={s}>{s}</li>)}</ul>}
          <Verdict tone={x.ok ? (q.failed ? 'ok' : 'info') : 'stop'} title={x.ok ? 'Tranexamic acid tablets: no stop sign so far' : 'Tranexamic acid tablets: no'}>{x.ok ? `250 mg x 2 a day x 84 days = ${round(txaGrams(250, 2, 84), 0)} g in all, off label, second line. Ask about miscarriages and leg clots in the family before you write it.` : `Because: ${x.stop.join('; ')}.`}</Verdict>
          <div className="rounded-xl border p-3">
            <div className="mb-2 text-sm font-semibold">Why the tint?</div>
            <div className="mb-2 grid gap-2 sm:grid-cols-2"><Toggle label="Tint (iron oxides)" on={tint} onChange={setTint} /><Toggle label="Behind a car window" on={glass} onChange={setGlass} /></div>
            {[{ n: 'UVB', c: '#7c4dff', through: glass ? 0 : 0.03, why: glass ? 'stopped by glass' : 'filter takes 97%' }, { n: 'UVA', c: '#5a78ff', through: 0.12, why: 'broad-spectrum filter takes most' }, { n: 'Visible, blue', c: '#2f9bff', through: tint ? 0.15 : 0.95, why: tint ? 'iron oxides absorb it' : 'clear filters let it through' }].map((b) => (
              <div key={b.n} className="mb-1 flex items-center gap-2 text-xs"><span className="w-20 shrink-0 font-medium">{b.n}</span><span className="relative h-4 min-w-0 flex-1 overflow-hidden rounded bg-muted"><span className="absolute inset-y-0 left-0 rounded" style={{ width: `${b.through * 100}%`, background: b.c }} /></span><span className="w-36 shrink-0 text-muted-foreground">{b.why}</span></div>
            ))}
            <Note>Bars show what still reaches the skin. The UVB figure is SPF 30; the other bars are relative.</Note>
            <Slider label="How thick is the coat?" value={coat} min={0.5} max={2} step={0.25} unit=" mg/cm²" onChange={setCoat} />
            <p className="mt-1 text-sm">Face = 3% of 1.73 m² = 519 cm². x {coat} mg = <b>{round(g, 2)} g</b>{coat < 2 ? `, which is ${Math.round((coat / 2) * 100)}% of the tested amount. Protection falls with it.` : ', the amount the label number was tested with.'}</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. dark-clue ───────────── */
const DARK_PRE: { l: string; v: DarkIn }[] = [
  { l: 'Tired man, 45', v: { sites: ['palm', 'midface', 'elbow', 'knee', 'forehead'], hue: 'brown', signs: ['tired', 'mouth'] } },
  { l: 'Teen, neck and armpits', v: { sites: ['nape', 'neck', 'axilla'], hue: 'brown', signs: ['velvet'] } },
  { l: 'Shins after 3 years of pills', v: { sites: ['shin'], hue: 'blue', signs: ['minocycline'] } },
  { l: 'Shoulder blades', v: { sites: ['upperBack'], hue: 'brown', signs: ['rub'] } },
  { l: 'Trunk, ash-gray, age 22', v: { sites: ['chest', 'abdomen', 'upperBack', 'armF'], hue: 'gray', signs: [] } },
  { l: 'Face, blue-black, creams', v: { sites: ['cheeks', 'forehead'], hue: 'blue', signs: ['cream'] } },
];
function DarkClue() {
  const [q, setQ] = useState<DarkIn>(DARK_PRE[0].v); const [on, setOn] = useState(DARK_PRE[0].l); const up = (p: Partial<DarkIn>) => { setQ({ ...q, ...p }); setOn(''); }; const r = rankDark(q); const top = r[0]; const mx = Math.max(1, top.pts);
  const ask = q.sites.length === 0;
  return (
    <Frame id="dark-clue" title="Where is it dark, and what shade?" sub="Paint the body, pick the color, add what the patient tells you." src={['pg-jabfm', 'pg-addison', 'pg-ganderm', 'pg-macam', 'pg-carp', 'pg-an', 'pg-aafp17']}>
      <ToneBar className="mb-3" />
      <Presets items={DARK_PRE} on={on} onPick={(v, l) => { setQ(v); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <BodyMap title="Body chart: tap where the skin is darker" hue={q.hue} marks={Object.fromEntries(q.sites.map((s) => [s, 0.8]))} onPick={(s) => up({ sites: q.sites.includes(s) ? q.sites.filter((x) => x !== s) : [...q.sites, s] })} />
          <p className="text-sm">{ask ? 'Tap the chart to paint.' : `Painted: ${q.sites.map((s) => REGION_NAME[s]).join(', ')}.`} {!ask && <button type="button" className="underline" onClick={() => up({ sites: [] })}>Clear</button>}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Shade" value={q.hue} onChange={(h) => up({ hue: h })} options={[{ v: 'brown', l: 'Brown' }, { v: 'gray', l: 'Slate gray' }, { v: 'blue', l: 'Blue, blue-black' }]} />
          <Chips label="What else?" items={DARK_SIGNS} on={q.signs} set={(s) => up({ signs: s })} />
          <div aria-live="polite" className="space-y-2">
            {ask || top.pts < 3 ? <Verdict tone="info" title="Not enough to rank yet">Paint the sites or add a clue. A map with no shape, no drug and no rash deserves old photos and a biopsy.</Verdict> : r.slice(0, 3).filter((x) => x.pts > 0).map((x, i) => (
              <div key={x.c.id} className={cn('rounded-xl border p-3 text-sm', i === 0 && 'border-primary bg-primary/5')}>
                <div className="flex items-center justify-between gap-2"><b>{i + 1}. {x.c.name}</b><span className="h-2 w-20 shrink-0 overflow-hidden rounded bg-muted"><span className="block h-2 rounded bg-primary" style={{ width: `${(x.pts / mx) * 100}%` }} /></span></div>
                <div>{x.c.why}</div>
                <div className="text-xs text-muted-foreground">Fits: {x.hit} of {q.sites.length} painted sites{x.color ? ', the shade' : ''}{x.sg.length ? `, ${x.sg.map((s) => DARK_SIGNS.find((d) => d.id === s)?.l).join(', ')}` : ''}.{!x.color && ' Shade does not fit.'}</div>
                {i === 0 && <div className="mt-1"><b>Next:</b> {x.c.next} <Cite ids={[x.c.src]} /></div>}
              </div>
            ))}
            {q.signs.includes('tired') && top.c.id !== 'addison' && <Verdict tone="stop" title="Fatigue and low pressure: rule out Addison disease anyway">Morning cortisol with ACTH, sodium and potassium. If the patient is vomiting or in shock, give hydrocortisone first.</Verdict>}
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. photo-clock ───────────── */
const PRASH: Record<PhotoId, { l: Lesion[]; t: string }> = {
  burn: { l: [{ k: 'macule', x: 150, y: 70, r: 92, hue: 'red', s: 0.7, irr: 0.1, seed: 3 }, { k: 'streak', x: 96, y: 70, r: 86, hue: 'skin', s: 0.2, rot: 78, seed: 5 }], t: 'Even, hot, tender erythema with the strap line left out. On dark skin feel the heat and look for later peeling.' },
  pmle: { l: [...sp(16, 5, [22, 16, 86, 90], 2.2, 3.8, 1, { k: 'papule', hue: 'red', s: 0.65 }), ...sp(18, 15, [126, 24, 92, 96], 2.2, 3.8, 1, { k: 'papule', hue: 'red', s: 0.65 })], t: 'Grouped itchy bumps; pinhead-sized and skin-colored or gray-brown on dark skin.' },
  solar: { l: [{ k: 'wheal', x: 80, y: 60, r: 36, irr: 0.45, seed: 3, aspect: 1.3 }, { k: 'wheal', x: 176, y: 88, r: 28, irr: 0.45, seed: 8 }], t: 'Wheals in minutes, gone by tomorrow. On dark skin: skin-colored swelling.' },
  toxic: { l: [{ k: 'macule', x: 150, y: 70, r: 92, hue: 'red', s: 0.85, irr: 0.12, seed: 13 }, { k: 'bulla', x: 142, y: 56, r: 15, seed: 4 }, { k: 'bulla', x: 188, y: 96, r: 11, seed: 9 }], t: 'Sunburn out of proportion, sometimes blistered, ending where cloth began.' },
  allergic: { l: [{ k: 'plaque', x: 112, y: 70, r: 50, hue: 'red', s: 0.5, irr: 0.5, seed: 6, soft: true, scale: 'fine', aspect: 1.5 }, ...sp(14, 25, [30, 10, 180, 110], 1.8, 3, 6, { k: 'vesicle' })], t: 'Eczema: itchy, scaly, tiny vesicles, creeping past the lit skin.' },
  phyto: { l: [{ k: 'streak', x: 92, y: 70, r: 70, hue: 'red', s: 0.85, rot: 82, seed: 2 }, { k: 'streak', x: 138, y: 58, r: 52, hue: 'brown', s: 0.8, rot: 86, seed: 7 }, { k: 'bulla', x: 94, y: 88, r: 9, seed: 5 }, { k: 'bulla', x: 90, y: 50, r: 6, seed: 6 }], t: 'Streaks and drips with blisters, then sharp brown marks.' },
  epp: { l: [{ k: 'nodule', x: 120, y: 70, r: 54, hue: 'red', s: 0.18, soft: true, irr: 0.15, seed: 4, aspect: 1.5 }, ...sp(8, 3, [70, 40, 100, 60], 1, 1.7, 8, { k: 'purpura' })], t: 'Hardly anything: slight swelling, a few pinpoint bleeds, a child in agony.' },
  pct: { l: [{ k: 'bulla', x: 84, y: 54, r: 17, seed: 4 }, { k: 'erosion', x: 164, y: 50, r: 15, irr: 0.4, seed: 7 }, { k: 'crust', x: 130, y: 104, r: 10, hue: 'brown', seed: 3 }, ...sp(9, 12, [120, 60, 100, 60], 1.6, 2.4, 6, { k: 'closed' }), { k: 'scar', x: 58, y: 106, r: 15, hue: 'pale', seed: 9, irr: 0.3 }], t: 'Blister, erosion, scar and milia side by side on the back of a hand.' },
  ap: { l: [...sp(12, 9, [26, 14, 186, 112], 5, 8.5, 8, { k: 'nodule', hue: 'red', s: 0.55 }), { k: 'excoriation', x: 80, y: 60, r: 20, rot: 40, seed: 3 }, { k: 'excoriation', x: 164, y: 84, r: 22, rot: 20, seed: 4 }], t: 'Scratched nodules and pitted scars on lit skin, with a cracked lower lip.' },
  hydroa: { l: [...sp(8, 19, [30, 14, 180, 108], 7, 10, 9, { k: 'umbilicated', hue: 'violet', s: 0.4 }), ...sp(5, 33, [40, 20, 160, 100], 4, 6, 14, { k: 'crust', hue: 'black' })], t: 'Dented blisters with black crusts that leave pox-like scars.' },
  lupus: { l: [{ k: 'plaque', x: 112, y: 68, r: 48, hue: 'violet', s: 0.5, irr: 0.35, seed: 8, aspect: 1.4, scale: 'fine' }], t: 'Fixed violet or red plaques for weeks. On dark skin, look for a dark rim and a pale center.' },
};
const PHOTO_PRE: { l: string; v: PhotoIn }[] = [
  { l: 'Boy, 4, screams in the car', v: { step: 1, age: 4, glass: true, signs: ['pain'] } },
  { l: 'Woman, 26, first beach day', v: { step: 6, age: 26, glass: false, signs: ['spring', 'itch'] } },
  { l: 'Teen on doxycycline', v: { step: 4, age: 17, glass: false, signs: ['drug', 'pain'] } },
  { l: 'Cook, 56, fragile hands', v: { step: 9, age: 56, glass: false, signs: ['fragile', 'blister', 'scar'] } },
  { l: 'Barman, brown streaks', v: { step: 7, age: 30, glass: false, signs: ['plant', 'blister'] } },
  { l: 'Girl, 6, sore lip', v: { step: 7, age: 6, glass: false, signs: ['lip', 'itch', 'scar'] } },
];
const PSHORT: Record<PhotoId, string> = { burn: 'Sunburn', pmle: 'Polymorphous (PMLE)', solar: 'Solar urticaria', toxic: 'Phototoxic drug', allergic: 'Photoallergy', phyto: 'Plant burn', epp: 'Protoporphyria (EPP)', pct: 'Porphyria (PCT)', ap: 'Actinic prurigo', hydroa: 'Hydroa vacciniforme', lupus: 'Cutaneous lupus' };
const LG = (h: number) => (Math.log10(clamp(h, 0.02, 720)) - Math.log10(0.02)) / (Math.log10(720) - Math.log10(0.02));
type Shade = 'lit' | 'air' | 'lupus';
const SHADE: Record<Shade, { m: Record<string, number>; t: string }> = {
  lit: { m: { forehead: 0.8, cheek: 0.9, nosebridge: 0.9, nosetip: 0.9, chin: 0.6, ear: 0.8, vermilion: 0.4 }, t: 'Light: forehead, nose, cheeks, ear rims. Clear: upper lids, under the chin, under the hair, behind the ears.' },
  air: { m: { forehead: 0.7, cheek: 0.8, upperlid: 0.95, lowerlid: 0.9, submental: 0.9, fold: 0.8, chin: 0.7, nosebridge: 0.6, jaw: 0.7, ear: 0.6 }, t: 'Airborne: the lids, folds and under the chin join in. Shade does not protect from dust, pollen or vapor.' },
  lupus: { m: { cheek: 0.95, nosebridge: 0.9 }, t: 'Lupus: cheeks and bridge of the nose, folds beside the nose left out. Dermatomyositis does not spare those folds.' },
};
function PhotoClock() {
  const [q, setQ] = useState<PhotoIn>(PHOTO_PRE[0].v); const [on, setOn] = useState(PHOTO_PRE[0].l); const [shade, setShade] = useState<Shade>('lit'); const [look, setLook] = useState<PhotoId | null>(null); const up = (p: Partial<PhotoIn>) => { setQ({ ...q, ...p }); setOn(''); setLook(null); };
  const r = rankPhoto(q); const top = r[0]; const step = clamp(Math.round(q.step), 0, ONSETS.length - 1); const o = ONSETS[step]; const cur = r.find((x) => x.p.id === look) ?? top; const weak = top.pts < 3; const X = (h: number) => 104 + LG(h) * 246; const NM = (n: number) => 104 + ((n - 280) / 340) * 246;
  const bands = PHOTOS.filter((p) => p.band);
  return (
    <Frame id="photo-clock" title="From sun to rash: read the clock" sub="Set the delay, add clues, and see which light diseases stay in the window." src={['pg-photo11', 'pg-photocme', 'pg-msdphoto', 'pg-pmle', 'pg-phyto13', 'pg-eppgr', 'pg-epp23', 'pg-msdpct', 'pg-mdedge']}>
      <ToneBar className="mb-3" />
      <Presets items={PHOTO_PRE} on={on} onPick={(v, l) => { setQ(v); setOn(l); setLook(null); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 236" className="h-auto w-full" role="group" aria-label={`Onset windows; the marker is at ${o.l}`}>
            <title>{`Time from light to rash for eleven conditions, marker at ${o.l}`}</title>
            {[{ h: 0.05, l: '3 min' }, { h: 0.5, l: '30 min' }, { h: 6, l: '6 h' }, { h: 24, l: '1 d' }, { h: 72, l: '3 d' }, { h: 500, l: '3 wk' }].map((k) => <g key={k.l}><line x1={X(k.h)} x2={X(k.h)} y1={6} y2={218} stroke="currentColor" opacity={0.15} /><text x={X(k.h)} y={230} fontSize={9} textAnchor="middle" fill="currentColor">{k.l}</text></g>)}
            {PHOTOS.map((p, i) => { const e = r.find((z) => z.p.id === p.id)!; const y = 10 + i * 19; const a = cur.p.id === p.id && !weak; const go = () => setLook(p.id); return (
              <g key={p.id} role="button" tabIndex={0} aria-label={`${p.name}${e.inWin ? ', fits the time' : ''}`} className="cursor-pointer outline-none focus-visible:underline" onClick={go} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }}>
                <rect x={0} y={y - 2} width={356} height={18} rx={4} fill="currentColor" opacity={a ? 0.12 : 0.001} />
                <text x={2} y={y + 10} fontSize={8.6} fontWeight={a ? 700 : 400} fill="currentColor">{PSHORT[p.id]}</text>
                <rect x={X(p.h[0])} y={y + 2} width={Math.max(4, X(p.h[1]) - X(p.h[0]))} height={10} rx={5} fill={`hsl(${p.hue} 65% 50%)`} opacity={e.inWin && e.ageOk && e.glassOk ? 0.95 : 0.25} />
              </g>); })}
            <line x1={X(o.h)} x2={X(o.h)} y1={2} y2={218} stroke="currentColor" strokeWidth={2} strokeDasharray="4 3" />
          </svg>
          <Slider label={`Sun to rash: ${o.l}`} value={step} min={0} max={ONSETS.length - 1} onChange={(x) => up({ step: x })} hint="minutes on the left, weeks on the right" />
          <Slider label="Age" value={q.age} min={0} max={90} unit=" y" onChange={(x) => up({ age: x })} />
          <Toggle label="Happens behind window glass" on={q.glass} onChange={(x) => up({ glass: x })} hint="glass stops UVB; UVA and visible light pass" />
          <Chips label="Clues" items={PHOTO_SIGNS} on={q.signs} set={(s) => up({ signs: s })} />
        </div>
        <div className="min-w-0 space-y-3">
          <div aria-live="polite" className="space-y-2">
            <Verdict tone={weak ? 'info' : 'ok'} title={weak ? 'Nothing fits well: is it light at all?' : `Best fit: ${top.p.name}`}>{weak ? 'Ask again about the delay. Marked photosensitivity without an answer: ANA, ENA, porphyrins, drug list, phototest.' : <>{top.inWin ? `${o.l} is in its window` : 'The delay is a little off'}{top.sg.length ? `; ${top.sg.map((s) => PHOTO_SIGNS.find((d) => d.id === s)?.l).join('; ')}` : ''}. Lasts: {top.p.lasts}. <b>Next:</b> {top.p.next}</>}</Verdict>
            {!weak && r[1].pts > 1 && <p className="text-sm">Then think of: <b>{r[1].p.name}</b>{r[2].pts > 1 ? ` and ${r[2].p.name}` : ''}.</p>}
          </div>
          <SkinPatch title={`${cur.p.name}: ${PRASH[cur.p.id].t}`} lesions={PRASH[cur.p.id].l} mm={cur.p.id === 'pmle' || cur.p.id === 'pct' ? 80 : 120} />
          <p className="text-sm"><b>{cur.p.name}.</b> {PRASH[cur.p.id].t} <Cite ids={[cur.p.src]} /></p>
          <svg viewBox={`0 0 360 ${46 + bands.length * 11}`} className="h-auto w-full" role="img" aria-label="Wavelengths that set off each condition">
            <title>Wavelengths that set off each condition, with the part window glass stops</title>
            <defs><linearGradient id="pg-spec" x1="0" x2="1"><stop offset="0" stopColor="#5b2bd6" /><stop offset="0.35" stopColor="#7a5cff" /><stop offset="0.42" stopColor="#4a4dff" /><stop offset="0.55" stopColor="#24a0ff" /><stop offset="0.7" stopColor="#2fc46b" /><stop offset="0.85" stopColor="#f3d13b" /><stop offset="1" stopColor="#f08a2c" /></linearGradient></defs>
            <rect x={NM(280)} y={14} width={NM(620) - NM(280)} height={9} rx={3} fill="url(#pg-spec)" />
            {[{ n: 300, l: 'UVB' }, { n: 360, l: 'UVA' }, { n: 480, l: 'visible light, nm' }].map((k) => <text key={k.l} x={NM(k.n)} y={10} fontSize={9} textAnchor="middle" fill="currentColor">{k.l}</text>)}
            {q.glass && <path d={`M${pathOf(Array.from({ length: 35 }, (_, i) => [280 + i * 10, 1 - glassPass(280 + i * 10)] as [number, number]), NM, (v) => 25 + bands.length * 11 - v * (bands.length * 11)).replace(/^M/, '')} L${NM(620)},${25 + bands.length * 11} L${NM(280)},${25 + bands.length * 11}Z`} fill="currentColor" opacity={0.16} />}
            {bands.map((p, i) => <g key={p.id}><text x={2} y={35 + i * 11} fontSize={8.6} fill="currentColor" fontWeight={cur.p.id === p.id ? 700 : 400}>{PSHORT[p.id]}</text><rect x={NM(p.band![0])} y={28 + i * 11} width={Math.max(5, NM(p.band![1]) - NM(p.band![0]))} height={7} rx={3} fill={`hsl(${p.hue} 65% 50%)`} opacity={cur.p.id === p.id ? 1 : 0.45} /></g>)}
            {[300, 400, 500, 600].map((n) => <text key={n} x={NM(n)} y={42 + bands.length * 11} fontSize={9} textAnchor="middle" fill="currentColor">{n}</text>)}
          </svg>
          <Note>{q.glass ? 'Shaded: what window glass takes out. ' : ''}Main bands only. For actinic prurigo and hydroa the sources read give no band.</Note>
          <div className="grid items-center gap-3 sm:grid-cols-[150px_minmax(0,1fr)]"><FaceMap title={SHADE[shade].t} marks={SHADE[shade].m} className="max-w-[150px]" /><div className="space-y-2"><Segmented label="What did shade protect?" value={shade} onChange={setShade} options={[{ v: 'lit', l: 'Light' }, { v: 'air', l: 'Airborne' }, { v: 'lupus', l: 'Lupus' }]} /><p className="text-sm">{SHADE[shade].t}</p></div></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. phyto-map ───────────── */
type SceneId = 'drips' | 'hand' | 'glass' | 'weeds';
const finger = (x: number, y: number, w: number, h: number, a: number) => <rect key={`${x}-${y}`} x={x - w / 2} y={y - h} width={w} height={h} rx={w / 2} transform={`rotate(${a} ${x} ${y})`} />;
const drip = (x: number, y: number, h: number, w: number) => `M${x - w},${y} C${x - w * 1.3},${y + h * 0.5} ${x - w * 0.6},${y + h * 0.7} ${x - w * 1.1},${y + h * 0.9} C${x - w * 1.4},${y + h * 1.08} ${x + w * 1.4},${y + h * 1.08} ${x + w * 1.1},${y + h * 0.9} C${x + w * 0.6},${y + h * 0.7} ${x + w * 1.2},${y + h * 0.4} ${x + w},${y}Z`;
const SCENES: Record<SceneId, { l: string; site: string[]; age: 'child' | 'adult'; story: string; fear: string; shape: ReactNode; bl: [number, number, number][] }> = {
  drips: { l: 'Juice runs down an arm', site: ['forearmF'], age: 'child', story: 'A 6-year-old squeezed limes by the pool; juice ran toward the elbow.', fear: 'Looks like a scald or whip marks.', shape: <><path d={drip(70, 14, 96, 6)} /><path d={drip(112, 8, 118, 5)} /><path d={drip(158, 20, 66, 7)} /><path d={blob(114, 10, 11, 0.4, 3, 1.6)} /></>, bl: [[70, 96, 7], [112, 118, 6], [158, 76, 7], [112, 60, 4]] },
  hand: { l: 'A wet hand on a back', site: ['upperBack'], age: 'child', story: 'A parent cut limes, then rubbed sunscreen on the child.', fear: 'Looks like a slap or a held-down burn.', shape: <><ellipse cx={118} cy={96} rx={27} ry={29} />{finger(97, 78, 10, 42, -12)}{finger(111, 72, 10.5, 48, -3)}{finger(125, 73, 10, 45, 5)}{finger(138, 80, 9, 36, 15)}{finger(95, 108, 11, 34, -58)}</>, bl: [[118, 94, 8], [111, 40, 5], [136, 60, 4]] },
  glass: { l: 'Beach cocktail', site: ['handB'], age: 'adult', story: 'An adult held a glass with lime around the rim all afternoon.', fear: 'Looks like contact allergy or a chemical burn.', shape: <><path d={blob(74, 56, 25, 0.6, 6, 1.5)} /><path d={blob(154, 66, 19, 0.6, 9, 1.7)} /><path d={drip(88, 74, 44, 5)} /></>, bl: [[68, 52, 10], [92, 60, 6], [152, 64, 9]] },
  weeds: { l: 'String trimmer', site: ['shin', 'forearmB'], age: 'adult', story: 'A gardener cut wild parsnip in shorts and a T-shirt.', fear: 'Looks like shingles or insect bites.', shape: <>{scatter(26, 51, { x: 10, y: 6, w: 220, h: 118 }, 2, 6, 5).map((p, i) => <path key={i} d={blob(p.x, p.y, p.r, 0.5, p.seed, 1.4)} />)}<rect x={40} y={44} width={82} height={3.4} rx={1.7} transform="rotate(-18 40 44)" /><rect x={120} y={96} width={92} height={3.4} rx={1.7} transform="rotate(12 120 96)" /></>, bl: [[78, 34, 5], [170, 108, 5], [40, 90, 4]] },
};
function PhytoMap() {
  const [s, setS] = useState<SceneId>('drips'); const [day, setDay] = useState(2); const [sun, setSun] = useState(true); const [plant, setPlant] = useState<string[]>([PLANT_FACTS[0], PLANT_FACTS[1]]); const [inj, setInj] = useState<string[]>([]);
  const T = useTone(); const S = SCENES[s]; const c = phytoCourse(day, sun, T); const call = phytoCall(plant.length, inj.length);
  return (
    <Frame id="phyto-map" title="Lime, sun, and the mark that looks like a blow" sub="Pick a story, run the days, then separate a plant burn from an injury." src={['pg-phyto13', 'pg-phyto22', 'pg-phyto14']}>
      <ToneBar className="mb-3" />
      <Segmented value={s} onChange={setS} options={(Object.keys(SCENES) as SceneId[]).map((k) => ({ v: k, l: SCENES[k].l }))} />
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <SkinPatch title={`${S.l}, day ${day}: ${c.stage}`} mm={s === 'weeds' ? 200 : 150} lesions={[]}>
            {c.red > 0.02 && <g fill={lesionColor(T, 'red', 0.85)} opacity={0.85 * c.red}>{S.shape}</g>}
            {c.brown > 0.02 && <g fill={lesionColor(T, 'brown', 0.9)} opacity={0.9 * c.brown}>{S.shape}</g>}
            {c.blister > 0.05 && S.bl.map(([x, y, r], i) => <g key={i}><ellipse cx={x} cy={y} rx={r * (0.5 + 0.5 * c.blister)} ry={r * 0.85 * (0.5 + 0.5 * c.blister)} fill={mix(TONES[T].base, '#f7e6b8', 0.55)} stroke={TONES[T].line} strokeWidth={0.6} /><ellipse cx={x - r * 0.3} cy={y - r * 0.3} rx={r * 0.2} ry={r * 0.12} fill="#ffffff" /></g>)}
          </SkinPatch>
          <p className="text-sm" aria-live="polite"><b>Day {day}.</b> {c.stage}</p>
          <Slider label="Days after the contact" value={day} min={0} max={120} step={day < 10 ? 0.5 : 1} onChange={setDay} />
          <div className="flex flex-wrap gap-1.5">{[0, 1, 2.5, 6, 14, 60].map((d) => <button key={d} type="button" onClick={() => setDay(d)} className={cn('rounded-full border px-2.5 py-1 text-xs', day === d && 'border-primary bg-primary/10')}>day {d}</button>)}</div>
          <Toggle label="UVA reached the skin" on={sun} onChange={setSun} hint="juice alone does nothing; juice plus 320 to 400 nm burns" />
        </div>
        <div className="min-w-0 space-y-3">
          <BodyMap title={`Site: ${S.site.map((x) => REGION_NAME[x]).join(', ')}`} age={S.age} hue="brown" marks={Object.fromEntries(S.site.map((x) => [x, 1]))} className="max-w-[230px]" />
          <p className="text-sm">{S.story} <b>{S.fear}</b></p>
          <Verdict tone="info" title="Four plants to ask for">Lime or lemon, celery, parsnip or other tall weeds, dill or carrot tops.</Verdict>
        </div>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="mb-2 font-semibold">A child with patterned marks: weigh it</div>
        <div className="grid gap-3 lg:grid-cols-2">
          <Chips label="Speaks for a plant" items={PLANT_FACTS.map((x) => ({ id: x, l: x }))} on={plant} set={setPlant} />
          <Chips label="Speaks for injury" items={INJURY_FACTS.map((x) => ({ id: x, l: x }))} on={inj} set={setInj} />
        </div>
        <div className="mt-3"><Verdict tone={call.tone} title={call.title}>{call.body}</Verdict></div>
        <Note>A thinking aid, not a validated score.</Note>
      </div>
    </Frame>
  );
}

/* ───────────── 9. porphyrin-reader ───────────── */
const P0: PorIn = { uro: false, copro: false, pbg: false, iso: false, stoolProto: false, rbc: 1, free: 20, peak: 619 };
const POR_PRE: { l: string; v: PorIn }[] = [
  { l: 'Blistered hands, ferritin 910', v: { ...P0, uro: true, iso: true } }, { l: 'Toddler who fears the sun', v: { ...P0, stoolProto: true, rbc: 12, free: 95, peak: 635 } }, { l: 'Blisters and belly pain', v: { ...P0, uro: true, copro: true, pbg: true, stoolProto: true, peak: 627 } }, { l: 'Boy, 9, half free', v: { ...P0, stoolProto: true, rbc: 14, free: 65, peak: 634 } }, { l: 'Dialysis, all normal', v: { ...P0, peak: 605 } }, { l: 'Pale child, zinc high', v: { ...P0, rbc: 4, free: 12, peak: 605 } },
];
const PROWS: { k: 'uro' | 'copro' | 'pbg' | 'iso' | 'stoolProto'; l: string; f: string }[] = [
  { k: 'uro', l: 'Uro- and heptacarboxyl porphyrin high', f: 'urine' }, { k: 'copro', l: 'Coproporphyrin III high', f: 'urine, stool' }, { k: 'pbg', l: 'Porphobilinogen (PBG) high', f: 'urine' }, { k: 'iso', l: 'Isocoproporphyrin present', f: 'stool' }, { k: 'stoolProto', l: 'Protoporphyrin high', f: 'stool' },
];
function PorphyrinReader() {
  const [q, setQ] = useState<PorIn>(POR_PRE[0].v); const [on, setOn] = useState(POR_PRE[0].l); const up = (p: Partial<PorIn>) => { setQ({ ...q, ...p }); setOn(''); }; const r = readPorphyrins(q); const P = PORS[r.id]; const glows = q.uro || q.copro || q.stoolProto || q.iso || q.rbc >= 3; const peak = clamp(q.peak, 600, 650);
  const bands = [{ a: 618, b: 620, l: 'PCT', c: 'hsl(320 65% 50%)' }, { a: 626, b: 628, l: 'VP', c: 'hsl(265 65% 58%)' }, { a: 634, b: 636, l: 'EPP', c: 'hsl(25 85% 50%)' }];
  return (
    <Frame id="porphyrin-reader" title="Read the porphyrin report" sub="Three fluids, one lamp. Switch results on and off and slide the plasma peak." src={['pg-plasma', 'pg-msdpct', 'pg-epp23', 'pg-vp', 'pg-singal12']}>
      <Presets items={POR_PRE} on={on} onPick={(v, l) => { setQ(v); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          {PROWS.map((x) => <Toggle key={x.k} label={x.l} hint={x.f} on={q[x.k]} onChange={(v) => up({ [x.k]: v })} />)}
          <Slider label="Erythrocyte protoporphyrin, times the upper limit" value={q.rbc} min={0.5} max={30} step={0.5} unit="x" onChange={(v) => up({ rbc: v })} hint="3 or more counts for protoporphyria" />
          <Slider label="Metal-free share" value={q.free} min={0} max={100} unit="%" onChange={(v) => up({ free: v })} hint="over 85% EPP, 50 to 85% X-linked, low means zinc" />
        </div>
        <div className="min-w-0 space-y-3">
          <Plot x={[600, 660]} y={[0, 1.35]} xTicks={[600, 610, 620, 630, 640, 650, 660]} xLabel="plasma emission, nm" yLabel="glow" title="Plasma fluorescence after violet light at about 405 nm" h={210}>
            {(sx, sy) => <>{bands.map((b) => <g key={b.l}><rect x={sx(b.a) - 2} y={sy(1.32)} width={sx(b.b) - sx(b.a) + 4} height={sy(0) - sy(1.32)} fill={b.c} opacity={0.25} /><text x={sx((b.a + b.b) / 2)} y={sy(1.2)} textAnchor="middle" fontSize={10} fontWeight={700} fill={b.c}>{b.l}</text></g>)}<path d={pathOf(Array.from({ length: 121 }, (_, i) => [600 + i / 2, emission(600 + i / 2, peak, glows)] as [number, number]), sx, sy)} fill="none" stroke="hsl(350 75% 52%)" strokeWidth={2.6} /></>}
          </Plot>
          <Slider label="Plasma peak" value={peak} min={600} max={650} unit=" nm" onChange={(v) => up({ peak: v })} hint={glows ? 'PCT 618 to 620, variegate 626 to 628, EPP 634 to 636' : 'no porphyrin in the panel, so nothing glows'} />
          <Verdict tone={r.id === 'pseudo' ? 'info' : r.warn ? 'warn' : 'ok'} title={P.name}>{P.body} <span className="mt-1 block"><b>Care:</b> {P.care}</span></Verdict>
          {r.warn && <Verdict tone="stop" title="This does not fit cleanly">{r.warn}</Verdict>}
          <Cite ids={P.src} />
          {(r.id === 'epp' || r.id === 'xlp') && !q.uro && <p className="text-sm">A lab that ran urine only would have called this normal.</p>}
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_PG: Record<string, () => ReactElement> = {
  'vasi-lab': () => <VasiLab />,
  'vitiligo-plan': () => <VitiligoPlan />,
  'white-patch': () => <WhitePatch />,
  'melanin-depth': () => <MelaninDepth />,
  'melasma-plan': () => <MelasmaPlan />,
  'dark-clue': () => <DarkClue />,
  'photo-clock': () => <PhotoClock />,
  'phyto-map': () => <PhytoMap />,
  'porphyrin-reader': () => <PorphyrinReader />,
};
