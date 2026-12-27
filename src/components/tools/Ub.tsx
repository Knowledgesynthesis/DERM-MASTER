/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, line, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { SkinSection, type SectionProps } from '@/components/skin/Section';
import { scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  BLISTER_CASES, BP_TRIAL, COMP_CASES, DIF_CASES, DSG, EMPTY_BLISTER, HOLD, PAT_NAME, SWELL_DRUGS, SWELL_NAME, TRIGGERS, UAS_BANDS, WHEAL_INFO, WHEAL_MAX_H,
  adhesion, anaphylaxis, blister, bpBand, bpDoses, circleHolds, clamp, csuPlan, dapsoneCounts, dhCurve, drugWorks, dsgName, dsgSplit, epiDose, lowSystolic, pdaiBand, predTaper, provoke, rankBlisters, readComplement, rituxPlan, swellRank, trig, uas7, uasBand, weekStart, whealField,
  type AnaIn, type BlisterId, type BlisterIn, type BpOpt, type Chan, type CompIn, type CsuStep, type DayScore, type DifId, type Four, type Hit, type Pat, type ReadAt, type SwellId, type SwellIn, type Tissue, type Trig, type WhealKind,
} from '@/lib/clinical/ub';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(32 90% 45%)';
const BLUE = 'hsl(212 75% 50%)';
const VIOLET = 'hsl(275 55% 52%)';

function Presets<T>({ items, onPick, on, label = 'Try:' }: { items: { l: string; v: T }[]; onPick: (v: T, l: string) => void; on?: string; label?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      {items.map((p) => (
        <button key={p.l} type="button" onClick={() => onPick(p.v, p.l)} className={cn('rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5', on === p.l && 'border-primary bg-primary/10')}>{p.l}</button>
      ))}
    </div>
  );
}
const Note = ({ children }: { children: ReactNode }) => <p className="mt-2 text-xs text-muted-foreground">{children}</p>;
/** Row of answers for the quiz modes. */
function Answers({ options, pick, right, onPick }: { options: { id: string; l: string }[]; pick: string | null; right: string; onPick: (id: string) => void }) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-2">
      {options.map((o) => (
        <button key={o.id} type="button" disabled={pick !== null} onClick={() => onPick(o.id)}
          className={cn('rounded-xl border px-3 py-2 text-left text-sm transition', pick === null && 'hover:border-primary hover:bg-primary/5', pick !== null && o.id === right && 'border-emerald-500 bg-emerald-500/10 font-semibold', pick === o.id && o.id !== right && 'border-rose-500 bg-rose-500/10')}>
          {o.l}{pick !== null && o.id === right ? ' (right)' : pick === o.id ? ' (your answer)' : ''}
        </button>
      ))}
    </div>
  );
}
/** Calls step(seconds) on every frame while on. Stops on unmount, waits while the page is hidden. */
function useTick(on: boolean, step: (s: number) => void) {
  const fn = useRef(step); fn.current = step;
  useEffect(() => {
    if (!on) return;
    let id = 0, last = 0;
    const f = (t: number) => { if (last && !document.hidden) fn.current(Math.min(0.1, (t - last) / 1000)); last = t; id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  }, [on]);
}

/* ───────────── 1. wheal-clock ───────────── */
const KINDS: WhealKind[] = ['urticaria', 'vasculitis', 'em', 'multiforme'];
const KIND_SHORT: Record<WhealKind, string> = { urticaria: 'Urticaria', multiforme: 'Ring hives, toddler', vasculitis: 'Urticarial vasculitis', em: 'Erythema multiforme' };
function whealLesions(kind: WhealKind, h: number, glass: boolean): Lesion[] {
  return whealField(kind, h).flatMap((s): Lesion[] => {
    const at = { x: s.x, y: s.y, seed: s.seed, irr: 0.3, aspect: 1.15 };
    if (kind === 'urticaria') return glass ? [{ k: 'macule', ...at, r: s.r, hue: 'pale', s: 0.35 * s.swell, soft: true }] : s.swell < 0.45 ? [{ k: 'macule', ...at, r: s.r, hue: 'red', s: 0.5 * s.swell + 0.12, soft: true }] : [{ k: 'wheal', ...at, r: s.r }];
    if (kind === 'multiforme') return glass ? [{ k: 'macule', ...at, r: s.r, hue: 'pale', s: 0.3 * s.swell, soft: true }] : [{ k: 'ring', ...at, r: s.r, hue: 'red', s: 0.35 + 0.4 * s.swell }, { k: 'macule', ...at, r: s.r * 0.55, hue: 'violet', s: 0.42 * s.swell, soft: true }];
    if (kind === 'vasculitis') {
      const out: Lesion[] = [];
      if (!glass && s.swell > 0.15) out.push(s.swell < 0.5 ? { k: 'macule', ...at, r: s.r * 1.05, hue: 'red', s: 0.45, soft: true } : { k: 'wheal', ...at, r: s.r });
      if (s.stain > 0.05) out.push({ k: 'macule', ...at, r: s.r * 0.72, hue: h > 66 ? 'brown' : 'violet', s: 0.2 + 0.45 * s.stain, soft: true }, ...[0, 1, 2, 3, 4].map((i): Lesion => ({ k: 'purpura', x: s.x + Math.cos(i * 1.9 + s.seed) * s.r * 0.45, y: s.y + Math.sin(i * 2.4 + s.seed) * s.r * 0.4, r: 1.2 + s.stain * 1.6, hue: h > 66 ? 'brown' : 'violet', s: 0.5 + 0.35 * s.stain, seed: i + 3, irr: 0.4 })));
      return out;
    }
    return glass ? [{ k: 'macule', x: s.x, y: s.y, seed: s.seed, r: s.r * 0.42, hue: 'violet', s: 0.7, irr: 0.1 }] : [{ k: 'target', x: s.x, y: s.y, seed: s.seed, r: s.r, irr: 0.1 }];
  });
}
const stamp = (h: number) => { const t = (8 + Math.floor(h)) % 24; return `Day ${Math.floor((8 + h) / 24) + 1}, ${t % 12 === 0 ? 12 : t % 12} ${t < 12 ? 'am' : 'pm'}`; };
const QUIZ_KINDS: WhealKind[] = ['vasculitis', 'urticaria', 'multiforme', 'em', 'urticaria', 'vasculitis', 'em', 'multiforme'];
function WhealClock() {
  const [mode, setMode] = useState<'show' | 'test'>('show'); const [kind, setKind] = useState<WhealKind>('urticaria'); const [q, setQ] = useState(0); const [pick, setPick] = useState<string | null>(null);
  const [h, setH] = useState(0); const [play, setPlay] = useState(false); const [glass, setGlass] = useState(false);
  const k = mode === 'show' ? kind : QUIZ_KINDS[q % QUIZ_KINDS.length]; const info = WHEAL_INFO[k]; const open = mode === 'show' || pick !== null;
  useTick(play && h < WHEAL_MAX_H, (s) => setH((v) => Math.min(WHEAL_MAX_H, v + s * 7)));
  const les = useMemo(() => whealLesions(k, h, glass), [k, h, glass]); const hold = circleHolds(k, h);
  const go = (n: WhealKind) => { setKind(n); setH(0); setPlay(false); setGlass(false); };
  const rows: [string, number, number, WhealKind][] = [['Hives', 0.5, 24, 'urticaria'], ['Ring hives, toddler', 1, 24, 'multiforme'], ['Urticarial vasculitis', 24, 96, 'vasculitis'], ['Erythema multiforme', 24, 96, 'em']];
  return (
    <Frame id="wheal-clock" title="Circle one wheal and wait" sub="The best test for hives is a pen. Draw round one lesion, note the hour, look again tomorrow." src={['ub-gl26', 'ub-uv', 'ub-annular', 'ub-aafp17']}>
      <div className="mb-3 grid gap-2 sm:grid-cols-2">
        <Segmented value={mode} onChange={(v) => { setMode(v); setH(0); setPlay(false); setPick(null); setGlass(false); }} options={[{ v: 'show', l: 'Show me' }, { v: 'test', l: 'Test me' }]} />
        <ToneBar />
      </div>
      {mode === 'show' ? <div className="mb-3"><Segmented value={kind} onChange={go} options={KINDS.map((v) => ({ v, l: KIND_SHORT[v] }))} /></div> : <p className="mb-3 text-sm">Patient {q + 1}: an itchy or sore, raised rash since this morning. You drew the circle at 8 am. Move the clock and press the glass, then name it.</p>}
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0">
          <SkinPatch lesions={les} mm={120} title={`Skin 120 mm wide, ${Math.round(h)} hours after the pen circle was drawn${glass ? ', seen through a pressed glass' : ''}`}>
            <circle cx={84} cy={66} r={31} fill="none" stroke="#ffffff" strokeWidth={3.4} opacity={0.6} /><circle cx={84} cy={66} r={31} fill="none" stroke="#1d3fbf" strokeWidth={1.8} strokeDasharray="7 2.5" />
            <rect x={117} y={33} width={35} height={11} rx={2} fill="#fff" opacity={0.75} /><text x={120} y={41.5} fontSize={8} fill="#1d3fbf" fontWeight={700}>8 am</text>
            {glass && <g><rect x={3} y={3} width={234} height={136} rx={6} fill="#dff1ff" opacity={0.16} stroke="#ffffff" strokeWidth={1.6} /><path d="M12,30 L38,8 M20,40 L56,10" stroke="#fff" strokeWidth={2} opacity={0.55} /></g>}
          </SkinPatch>
          <div className="mt-3"><Slider label={`Clock: ${stamp(h)}`} value={Math.round(h)} min={0} max={WHEAL_MAX_H} step={1} unit=" h" onChange={(v) => { setH(v); setPlay(false); }} /></div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => { if (h >= WHEAL_MAX_H) setH(0); setPlay(!play || h >= WHEAL_MAX_H); }}>{play && h < WHEAL_MAX_H ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{play && h < WHEAL_MAX_H ? 'Pause' : 'Run the clock'}</Button>
            {[24, 48].map((v) => <Button key={v} variant="outline" onClick={() => { setH(v); setPlay(false); }}>Look at {v} h</Button>)}
            <Button variant={glass ? 'primary' : 'outline'} aria-pressed={glass} onClick={() => setGlass(!glass)}>{glass ? 'Lift the glass' : 'Press a glass on it'}</Button>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={h < 1 ? 'info' : hold ? (h >= 24 ? 'stop' : 'info') : 'ok'} title={h < 1 ? 'Circle drawn. Move the clock.' : hold ? (h >= 24 ? 'Still inside the circle after 24 hours' : 'Still inside the circle: too early to judge') : 'The circle is empty'}>
            {h < 1 ? 'Every kind looks alike in the first hours. Time tells them apart.' : hold ? (h >= 24 ? 'This is not ordinary hives. Look for a target, a bruise and a brown mark.' : 'One wheal of true hives may last up to 24 hours.') : 'The wheal lived less than 24 hours. New ones outside the ink are a new crop, not the same lesion.'}
          </Verdict>
          {mode === 'test' && <Answers options={KINDS.map((id) => ({ id, l: WHEAL_INFO[id].name }))} pick={pick} right={k} onPick={setPick} />}
          {open && (
            <div className="space-y-1.5 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">
              <div className="font-semibold">{info.name}</div>
              <p><b>Circle:</b> {info.circle}</p><p><b>Feels like:</b> {info.feel}</p><p><b>Glass:</b> {info.glass}</p><p><b>Afterwards:</b> {info.mark}</p>
              {k === 'vasculitis' && <p><b>Next:</b> biopsy of a lesion under 24 hours old, C3, C4, C1q, urinalysis, ANA.</p>}
              {k === 'multiforme' && <p><b>Next:</b> stop drugs that are not needed, give an antihistamine. No blisters, no raw mouth, so no erythema multiforme.</p>}
            </div>
          )}
          {mode === 'test' && pick !== null && <Button onClick={() => { setQ((q + 1) % QUIZ_KINDS.length); setPick(null); setH(0); setPlay(false); setGlass(false); }}>Next patient</Button>}
          <svg viewBox="0 0 300 116" className="h-auto w-full text-muted-foreground" role="img" aria-label="How long one lesion stays, in hours">
            <title>How long one lesion stays, in hours</title>
            {[0, 24, 48, 72, 96].map((v) => <g key={v}><line x1={104 + v * 1.95} x2={104 + v * 1.95} y1={8} y2={96} stroke="currentColor" strokeOpacity={v === 24 ? 0.8 : 0.2} strokeDasharray={v === 24 ? '3 2' : undefined} /><text x={104 + v * 1.95} y={108} fontSize={9} textAnchor="middle" fill="currentColor">{`${v} h`}</text></g>)}
            {rows.map(([n, a, b, id], i) => <g key={n} opacity={open && id !== k ? 0.45 : 1}><text x={0} y={22 + i * 22} fontSize={9.5} fill="currentColor">{n}</text><rect x={104 + (id === 'vasculitis' || id === 'em' ? 0 : a) * 1.95} y={13 + i * 22} width={(b - (id === 'vasculitis' || id === 'em' ? 0 : a)) * 1.95} height={12} rx={3} fill={b > 24 ? VIOLET : GREEN} />{b > 24 && <path d={`M286,${14 + i * 22} l7,5 l-7,5`} fill="none" stroke={VIOLET} strokeWidth={2} />}</g>)}
            <line x1={104 + h * 1.95} x2={104 + h * 1.95} y1={4} y2={98} stroke={RED} strokeWidth={2} />
          </svg>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. uas7-lab ───────────── */
const WH_TXT = ['none', 'under 20', '20 to 50', 'over 50']; const IT_TXT = ['none', 'mild', 'bothers', 'breaks sleep'];
const DIARY: Record<string, { d: [number, number][]; step: CsuStep; age: number; kg: number }> = {
  'Woman, 32, on cetirizine 10 mg': { d: [[2, 2], [2, 3], [3, 3], [1, 2], [2, 2], [2, 3], [1, 1]], step: 'standard', age: 32, kg: 70 },
  'Girl, 8, no treatment yet': { d: [[1, 1], [1, 2], [0, 1], [2, 2], [1, 1], [1, 1], [0, 0]], step: 'none', age: 8, kg: 26 },
  'Boy, 14, on 40 mg a day': { d: [[2, 3], [3, 3], [2, 3], [2, 2], [3, 3], [2, 2], [2, 3]], step: 'fourfold', age: 14, kg: 52 },
  'Man, 50, on omalizumab': { d: [[0, 0], [1, 1], [0, 0], [0, 1], [0, 0], [0, 0], [0, 0]], step: 'biologic', age: 50, kg: 88 },
};
const toDays = (d: [number, number][]): DayScore[] => d.map(([w, i]) => ({ wheals: w as Four, itch: i as Four }));
function UasLab() {
  const first = Object.keys(DIARY)[0]; const [name, setName] = useState(first);
  const [days, setDays] = useState<DayScore[]>(toDays(DIARY[first].d)); const [step, setStep] = useState<CsuStep>(DIARY[first].step); const [age, setAge] = useState(DIARY[first].age); const [kg, setKg] = useState(DIARY[first].kg);
  const score = uas7(days); const band = uasBand(score); const plan = csuPlan(score, step, age, kg);
  const bump = (i: number, key: 'wheals' | 'itch') => { setName(''); setDays(days.map((d, j) => (j === i ? { ...d, [key]: ((d[key] + 1) % 4) as Four } : d))); };
  return (
    <Frame id="uas7-lab" title="Seven-day hives diary" sub="Tap a cell to change it. Wheals 0 to 3 plus itch 0 to 3, every day, summed over a week." src={['ub-uas7', 'ub-gl26', 'ub-us26', 'ub-cetlabel', 'ub-xolair', 'ub-dupixent', 'ub-rhapsido']}>
      <Presets items={Object.keys(DIARY).map((l) => ({ l, v: l }))} on={name} onPick={(v) => { const p = DIARY[v]; setName(v); setDays(toDays(p.d)); setStep(p.step); setAge(p.age); setKg(p.kg); }} />
      <div className="overflow-x-auto">
        <div className="grid min-w-[330px] grid-cols-[52px_repeat(7,minmax(0,1fr))] gap-1 text-center text-xs">
          <span />{days.map((_, i) => <span key={i} className="text-muted-foreground">Day {i + 1}</span>)}
          {(['wheals', 'itch'] as const).map((key) => [
            <span key={key} className="self-center text-left font-medium">{key === 'wheals' ? 'Wheals' : 'Itch'}</span>,
            ...days.map((d, i) => (
              <button key={`${key}${i}`} type="button" onClick={() => bump(i, key)} aria-label={`Day ${i + 1} ${key}: ${key === 'wheals' ? WH_TXT[d[key]] : IT_TXT[d[key]]}. Tap to change`} className="rounded-lg border px-0.5 py-1.5 transition hover:border-primary" style={{ background: `hsl(350 75% 50% / ${0.04 + d[key] * 0.15})` }}>
                <span className="block text-base font-bold leading-none">{d[key]}</span><span className="block text-[9px] leading-tight text-muted-foreground">{key === 'wheals' ? WH_TXT[d[key]] : IT_TXT[d[key]]}</span>
              </button>
            )),
          ])}
          <span className="self-end text-left font-medium">Total</span>
          {days.map((d, i) => { const t = d.wheals + d.itch; return <span key={i} className="flex h-14 items-end justify-center" aria-label={`Day ${i + 1} total ${t}`}><span className="flex w-full items-start justify-center rounded-t-md text-[10px] font-bold text-white" style={{ height: `${10 + t * 7}px`, background: t === 0 ? GREEN : `hsl(${48 - t * 8} 80% 42%)` }}>{t}</span></span>; })}
        </div>
      </div>
      <svg viewBox="0 0 340 58" className="mt-3 h-auto w-full" role="img" aria-label={`UAS7 ${score} of 42: ${band.label}`}>
        <title>{`UAS7 ${score} of 42: ${band.label}`}</title>
        {UAS_BANDS.map((b) => { const a = 8 + (b.lo / 43) * 324, w = ((b.hi - b.lo + 1) / 43) * 324; return <g key={b.id}><rect x={a} y={20} width={w - 1} height={16} rx={2} fill={`hsl(${b.hue} 70% 45%)`} opacity={b.id === band.id ? 1 : 0.35} />{b.id !== 'free' && <text x={a + w / 2} y={49} fontSize={8.5} textAnchor="middle" fill="currentColor" fontWeight={b.id === band.id ? 700 : 400}>{`${b.lo}-${b.hi} ${b.id === 'well' ? 'well' : b.label}`}</text>}</g>; })}
        <path d={`M${8 + ((score + 0.5) / 43) * 324},18 l-6,-9 h12Z`} fill="currentColor" /><text x={clamp(8 + ((score + 0.5) / 43) * 324, 20, 320)} y={7.5} fontSize={9} textAnchor="middle" fill="currentColor" fontWeight={700}>{score}</text>
      </svg>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2"><Stat label="UAS7" value={`${score} / 42`} tone={`hsl(${band.hue} 70% 40%)`} /><Stat label="Band" value={<span className="text-base">{band.label}</span>} tone={`hsl(${band.hue} 70% 40%)`} /></div>
          <Segmented label="On now" value={step} onChange={(v) => { setStep(v); setName(''); }} options={[{ v: 'none', l: 'Nothing' }, { v: 'standard', l: 'Standard dose' }, { v: 'fourfold', l: 'Up to 4x' }, { v: 'biologic', l: 'Targeted drug' }]} />
          <Slider label="Age" value={age} min={1} max={80} unit=" y" onChange={(v) => { setAge(v); setName(''); if (v < 12) setKg(Math.min(kg, 50)); }} />
          <Slider label="Weight" value={kg} min={8} max={130} unit=" kg" onChange={(v) => { setKg(v); setName(''); }} />
        </div>
        <div className="space-y-2" aria-live="polite">
          <div className="font-semibold">{plan.head}</div>
          {plan.lines.map((l) => <div key={l.title} className={cn('rounded-xl border p-2.5 text-sm', !l.ok && 'border-dashed opacity-70')}><div className="flex flex-wrap items-baseline justify-between gap-x-2"><b>{l.title}</b><span className="rounded-full bg-muted px-2 text-[11px]">{l.label}</span></div><p className="mt-0.5">{l.body}</p></div>)}
          <p className="text-xs text-muted-foreground">Short steroid course only for a bad flare, under 7 days with a fixed end. Never as maintenance. Swelling without wheals does not count in this score: use the angioedema score.</p>
        </div>
      </div>
      <Note>The international guideline (2026) puts omalizumab first and lets dupilumab or remibrutinib be considered; the US guideline (December 2026) recommends omalizumab strongly and the other two conditionally, and does not ask for months of high-dose antihistamine first.</Note>
    </Frame>
  );
}

/* ───────────── 3. trigger-bench ───────────── */
function benchLesions(t: Trig, wheal: boolean): Lesion[] {
  if (!wheal) return t === 'stroke' ? [{ k: 'streak', x: 120, y: 62, r: 62, hue: 'red', s: 0.25 }] : t === 'cold' ? [{ k: 'macule', x: 120, y: 62, r: 24, hue: 'red', s: 0.3, soft: true }] : t === 'exercise' ? [{ k: 'macule', x: 120, y: 62, r: 46, hue: 'red', s: 0.16, soft: true, aspect: 1.8 }] : [];
  if (t === 'stroke') return line(13, 60, 62, 180, 62, { k: 'wheal', r: 6.5, irr: 0.2, seed: 4, aspect: 1.5 });
  if (t === 'cold') return [{ k: 'wheal', x: 120, y: 62, r: 27, irr: 0.12, seed: 6, aspect: 1.08 }];
  if (t === 'heat') return [{ k: 'wheal', x: 120, y: 62, r: 21, irr: 0.06, seed: 3 }];
  if (t === 'pressure') return [{ k: 'nodule', x: 120, y: 62, r: 38, hue: 'red', s: 0.4, soft: true, irr: 0.12, seed: 8, aspect: 2.1 }];
  if (t === 'sun') return [{ k: 'wheal', x: 120, y: 62, r: 22, irr: 0.05, seed: 12, aspect: 1.15 }, { k: 'macule', x: 60, y: 62, r: 14, hue: 'red', s: 0.2, soft: true }];
  return scatter(t === 'exercise' ? 60 : 40, t === 'exercise' ? 9 : 21, { x: 40, y: 14, w: 160, h: 92 }, 1.6, 2.6, 5).flatMap((p): Lesion[] => [{ k: 'macule', x: p.x, y: p.y, r: p.r * (t === 'exercise' ? 3.2 : 2.4), hue: 'red', s: 0.4, soft: true, seed: p.seed }, { k: 'wheal', x: p.x, y: p.y, r: p.r, seed: p.seed }]);
}
const RIG: Record<Trig, ReactNode> = {
  stroke: <g><path d="M196,20 L182,56" stroke="#64748b" strokeWidth={5} strokeLinecap="round" /><circle cx={181} cy={60} r={3.4} fill="#cbd5e1" stroke="#475569" /></g>,
  cold: <rect x={94} y={38} width={52} height={48} rx={7} fill="#d7efff" opacity={0.35} stroke="#7cc4ee" strokeWidth={1.4} />,
  heat: <circle cx={120} cy={62} r={24} fill="none" stroke="#c2410c" strokeWidth={2} strokeDasharray="4 3" />,
  pressure: <g><rect x={36} y={50} width={168} height={24} rx={4} fill="#334155" opacity={0.28} stroke="#334155" /><text x={44} y={46} fontSize={9} fill="#fff" stroke="#000" strokeWidth={0.25}>7 kg strap</text></g>,
  exercise: null, water: <rect x={34} y={8} width={172} height={104} rx={8} fill="#e0f2fe" opacity={0.22} stroke="#7dd3fc" strokeDasharray="5 4" />,
  sun: <g fill="none" stroke="#7c3aed" strokeWidth={1.3}><rect x={94} y={40} width={52} height={44} /><rect x={38} y={40} width={44} height={44} /><text x={96} y={36} fontSize={9} fill="#fff" stroke="#000" strokeWidth={0.25}>UVA</text><text x={40} y={36} fontSize={9} fill="#fff" stroke="#000" strokeWidth={0.25}>UVB</text></g>,
};
function TriggerBench() {
  const [pt, setPt] = useState<Trig>('cold'); const [test, setTest] = useState<Trig>('stroke'); const [dose, setDose] = useState(36); const [read, setRead] = useState<ReadAt>('now'); const [off, setOff] = useState(5); const [done, setDone] = useState(false);
  const t = trig(test); const d = clamp(dose, t.min, t.max); const res = provoke(pt, test, d, read, off); const wheal = done && res.wheal;
  const les = useMemo(() => (done ? benchLesions(test, wheal) : []), [test, wheal, done]);
  const x = (v: number) => 14 + ((v - t.min) / (t.max - t.min)) * 272;
  return (
    <Frame id="trigger-bench" title="Trigger bench" sub="Chronic hives that come only with one stimulus. Read the story, choose the stimulus, set the dose, read at the right time." src={['ub-cindu', 'ub-rhapsido']}>
      <Presets label="Patient:" items={TRIGGERS.map((p, i) => ({ l: String(i + 1), v: p.id }))} on={String(TRIGGERS.findIndex((p) => p.id === pt) + 1)} onPick={(v) => { setPt(v); setDone(false); }} />
      <div className="mb-3 rounded-xl border-l-4 border-primary bg-muted/50 p-3 text-sm">{trig(pt).story}</div>
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Stimulus" value={test} onChange={(v) => { setTest(v); setDose(trig(v).std); setDone(false); }} options={TRIGGERS.map((p) => ({ v: p.id, l: p.name }))} />
          <p className="text-sm text-muted-foreground">{t.method}</p>
          <Slider label={t.doseLabel} value={Math.round(d * 10) / 10} min={t.min} max={t.max} step={t.step} unit={t.unit} onChange={(v) => { setDose(v); setDone(false); }} hint={`standard test: ${test === 'stroke' ? 'under ' : ''}${t.std}${t.unit}`} />
          <Segmented label="Look at the skin after" value={read} onChange={(v) => { setRead(v); setDone(false); }} options={[{ v: 'now', l: '10 minutes' }, { v: 'late', l: '6 hours' }]} />
          <Slider label="Antihistamine stopped" value={off} min={0} max={7} unit=" days ago" onChange={(v) => { setOff(v); setDone(false); }} />
          <Button onClick={() => setDone(true)}>Do the test</Button>
        </div>
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={les} h={120} mm={90} title={`${t.name} test on the skin: ${!done ? 'before' : wheal ? 'wheal' : 'no wheal'}`}>{RIG[test]}</SkinPatch>
          {done ? <Verdict tone={res.wheal ? 'ok' : 'warn'} title={res.wheal ? 'Wheal' : 'No wheal'}>{res.why}</Verdict> : <Verdict tone="info" title="Ready">Which stimulus does the story name? When would the wheal show?</Verdict>}
          {done && pt === test && (
            <svg viewBox="0 0 300 40" className="h-auto w-full" role="img" aria-label={`Threshold of this patient: ${trig(pt).need}${t.unit}`}>
              <title>{`Threshold of this patient: ${trig(pt).need}${t.unit}`}</title>
              <rect x={14} y={14} width={272} height={8} rx={4} fill="currentColor" opacity={0.15} /><rect x={x(t.need)} y={14} width={286 - x(t.need)} height={8} rx={4} fill={RED} opacity={0.6} />
              <path d={`M${x(d)},12 l-5,-8 h10Z`} fill="currentColor" /><text x={clamp(x(t.need), 60, 240)} y={35} fontSize={9.5} textAnchor="middle" fill="currentColor">{`wheals from ${t.need}${t.unit}`}</text>
            </svg>
          )}
          {done && res.wheal && <p className="text-sm"><b>What to do:</b> {trig(pt).care}</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. swelling-split ───────────── */
const SWELL_PT: Record<string, SwellIn> = {
  'Girl, 10, belly attacks': { wheals: false, itch: false, hours: 18, ace: false, allergen: false, family: true, belly: true, failed: true, onsetAge: 7, c4: 'low', c1q: 'unknown' },
  'Man, 58, on lisinopril': { wheals: false, itch: false, hours: 8, ace: true, allergen: false, family: false, belly: false, failed: true, onsetAge: 58, c4: 'unknown', c1q: 'unknown' },
  'Boy, 5, after peanut': { wheals: true, itch: true, hours: 1, ace: false, allergen: true, family: false, belly: false, failed: false, onsetAge: 5, c4: 'unknown', c1q: 'unknown' },
  'Woman, 66, first attack': { wheals: false, itch: false, hours: 20, ace: false, allergen: false, family: false, belly: true, failed: true, onsetAge: 66, c4: 'low', c1q: 'low' },
  'Woman, 19, on estrogen pill': { wheals: false, itch: false, hours: 16, ace: false, allergen: false, family: true, belly: false, failed: true, onsetAge: 18, c4: 'normal', c1q: 'normal' },
};
const HIT_AT: Record<Hit, [number, number]> = { vessel: [330, 200], h1: [66, 154], mastcell: [66, 66], b2: [246, 154], kall: [246, 64], f12: [246, 22], pkk: [326, 43], ace: [334, 133] };
function Node({ x, y, t, on, w = 84, hue = 212 }: { x: number; y: number; t: string; on: boolean; w?: number; hue?: number }) {
  return <g opacity={on ? 1 : 0.4}><rect x={x - w / 2} y={y - 11} width={w} height={22} rx={7} fill={`hsl(${hue} 70% 50% / ${on ? 0.22 : 0.08})`} stroke={`hsl(${hue} 60% 48%)`} strokeWidth={on ? 1.6 : 0.8} /><text x={x} y={y + 3.4} fontSize={9.6} textAnchor="middle" fill="currentColor" fontWeight={on ? 600 : 400}>{t}</text></g>;
}
function Pathway({ id, drug }: { id: SwellId; drug: string }) {
  const mast = id === 'mast'; const dr = SWELL_DRUGS.find((d) => d.id === drug); const ok = dr ? drugWorks(dr, id) : false; const at = dr ? HIT_AT[dr.hits] : null; const arrow = 'currentColor';
  const fault = id === 'hae' ? 'C1 inhibitor missing' : id === 'aae' ? 'C1 inhibitor used up' : id === 'haen' ? 'C1 inhibitor normal' : 'C1 inhibitor';
  return (
    <svg viewBox="0 0 370 234" className="h-auto w-full" role="img" aria-label={`Pathway active in this patient: ${mast ? 'mast cell and histamine' : 'kallikrein and bradykinin'}${dr ? `. ${dr.name} ${ok ? 'works' : 'does not work'}` : ''}`}>
      <title>{`Pathway active in this patient: ${mast ? 'mast cell and histamine' : 'kallikrein and bradykinin'}`}</title>
      <g stroke={arrow} strokeWidth={1.4} fill="none" opacity={mast ? 0.9 : 0.3}><path d="M66,33 V54 M66,77 V98 M66,121 V142 M66,165 V186" /><path d="M62,50 l4,5 l4,-5 M62,94 l4,5 l4,-5 M62,138 l4,5 l4,-5 M62,182 l4,5 l4,-5" /></g>
      <g stroke={arrow} strokeWidth={1.4} fill="none" opacity={mast ? 0.3 : 0.9}><path d="M246,33 V52 M246,75 V97 M246,120 V142 M246,165 V186 M300,50 L282,58" /><path d="M242,48 l4,5 l4,-5 M242,93 l4,5 l4,-5 M242,138 l4,5 l4,-5 M242,182 l4,5 l4,-5" /></g>
      <Node x={66} y={22} t="IgE, drug, food" on={mast} hue={350} /><Node x={66} y={66} t="mast cell" on={mast} hue={350} /><Node x={66} y={110} t="histamine" on={mast} hue={350} /><Node x={66} y={154} t="H1 receptor" on={mast} hue={350} />
      <Node x={246} y={22} t="factor XII" on={!mast} /><Node x={246} y={64} t="kallikrein" on={!mast} /><Node x={246} y={109} t="bradykinin" on={!mast} /><Node x={246} y={154} t="B2 receptor" on={!mast} /><Node x={326} y={43} t="prekallikrein" on={!mast} w={70} />
      <g opacity={mast ? 0.4 : 1}><text x={150} y={40} fontSize={9} textAnchor="middle" fill="currentColor">{fault}</text>
        <path d="M150,45 H200 M200,38 V52" stroke={id === 'hae' || id === 'aae' ? RED : GREEN} strokeWidth={2.4} fill="none" strokeDasharray={id === 'hae' || id === 'aae' ? '3 4' : undefined} />
        {(id === 'hae' || id === 'aae') && <path d="M166,38 l12,14 M178,38 l-12,14" stroke={RED} strokeWidth={2.2} />}
        <path d="M288,109 H304" stroke="currentColor" strokeWidth={1.4} /><Node x={334} y={109} t="ACE breaks it" on={!mast} w={64} hue={150} />
        {id === 'ace' && <path d="M306,97 l56,24 M362,97 l-56,24" stroke={RED} strokeWidth={2.2} />}</g>
      <rect x={14} y={190} width={342} height={20} rx={10} fill="hsl(350 70% 55% / .3)" stroke="hsl(350 60% 48%)" /><text x={180} y={203.5} fontSize={9.6} textAnchor="middle" fill="currentColor">vessel wall: gaps open, fluid leaks out</text>
      {!(dr && ok) && [40, 90, 140, 220, 270, 320].map((x, i) => <path key={x} d={`M${x},${213 + (i % 2) * 4} q-5,8 0,11 q5,-3 0,-11`} fill={BLUE} opacity={0.75} />)}
      {at && dr && <g transform={`translate(${at[0]} ${at[1]})`}><circle r={13} fill={ok ? GREEN : '#64748b'} stroke="#fff" strokeWidth={2} />{ok ? <path d="M-6,0 l4,5 l8,-9" stroke="#fff" strokeWidth={2.6} fill="none" /> : <path d="M-5,-5 l10,10 M5,-5 l-10,10" stroke="#fff" strokeWidth={2.6} />}</g>}
    </svg>
  );
}
const puff = (h: number, a: number, peak: number, end: number) => (h <= 0 ? 0 : h < peak ? 100 * Math.sin((Math.PI / 2) * (h / peak)) ** a : Math.max(0, 100 * (1 - (h - peak) / (end - peak)) ** 1.2 || 0));
function SwellingSplit() {
  const first = Object.keys(SWELL_PT)[0]; const [name, setName] = useState(first); const [v, setV] = useState<SwellIn>(SWELL_PT[first]); const [drug, setDrug] = useState('epi');
  const set = (p: Partial<SwellIn>) => { setV({ ...v, ...p }); setName(''); }; const rank = swellRank(v); const top = rank[0]; const max = Math.max(1, top.score); const dr = SWELL_DRUGS.find((d) => d.id === drug) ?? SWELL_DRUGS[0]; const ok = drugWorks(dr, top.id);
  const xs = Array.from({ length: 97 }, (_, i) => i);
  const next: Record<SwellId, string> = {
    mast: 'With breathing trouble, low pressure or vomiting: epinephrine now. Swelling and hives alone: second-generation antihistamine.',
    hae: 'Attack drug now, airway watch, C4 plus C1 inhibitor level and function twice. Test the family. No estrogen pills, no ACE inhibitors.',
    ace: 'Stop the ACE inhibitor for good and write it in the allergy list. Protect the airway early: about 1 in 10 is intubated. An ARB does not raise the risk again.',
    aae: 'C1q, serum protein electrophoresis, blood count, nodes. Treat the driver.',
    haen: 'A real trial of full-dose antihistamine must fail first. Then a gene test (F12 and others) and a look at estrogen.',
  };
  return (
    <Frame id="swelling-split" title="Histamine or bradykinin?" sub="Lips look the same. The history, C4 and the answer to epinephrine do not." src={['ub-haeped', 'ub-wao25', 'ub-cmaj', 'ub-icat', 'ub-uichae', 'ub-aae', 'ub-cc']}>
      <Presets items={Object.keys(SWELL_PT).map((l) => ({ l, v: l }))} on={name} onPick={(l) => { setName(l); setV(SWELL_PT[l]); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Wheals" on={v.wheals} onChange={(x) => set({ wheals: x })} /><Toggle label="Itch" on={v.itch} onChange={(x) => set({ itch: x })} />
            <Toggle label="ACE inhibitor" on={v.ace} onChange={(x) => set({ ace: x })} /><Toggle label="Food, sting, drug" on={v.allergen} onChange={(x) => set({ allergen: x })} />
            <Toggle label="Family swells too" on={v.family} onChange={(x) => set({ family: x })} /><Toggle label="Belly attacks" on={v.belly} onChange={(x) => set({ belly: x })} />
          </div>
          <Toggle label="Epinephrine or antihistamine did nothing" on={v.failed} onChange={(x) => set({ failed: x })} />
          <Slider label="Time to full swelling" value={v.hours} min={1} max={36} unit=" h" onChange={(x) => set({ hours: x })} />
          <Slider label="Age at first attack" value={v.onsetAge} min={1} max={85} unit=" y" onChange={(x) => set({ onsetAge: x })} />
          <div className="grid grid-cols-2 gap-2"><Segmented label="C4" value={v.c4} onChange={(x) => set({ c4: x })} options={[{ v: 'unknown', l: '?' }, { v: 'low', l: 'low' }, { v: 'normal', l: 'normal' }]} /><Segmented label="C1q" value={v.c1q} onChange={(x) => set({ c1q: x })} options={[{ v: 'unknown', l: '?' }, { v: 'low', l: 'low' }, { v: 'normal', l: 'normal' }]} /></div>
          <div className="space-y-1.5" aria-live="polite">
            {rank.map((r, i) => <div key={r.id} className="text-sm"><div className="flex justify-between gap-2"><span className={cn(i === 0 && 'font-semibold')}>{SWELL_NAME[r.id]}</span></div><div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full" style={{ width: `${(r.score / max) * 100}%`, background: r.id === 'mast' ? RED : BLUE, opacity: i === 0 ? 1 : 0.5 }} /></div></div>)}
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={top.id === 'mast' ? 'warn' : 'info'} title={SWELL_NAME[top.id]}><p>{top.why.slice(0, 7).join('; ')}.</p><p className="mt-1"><b>Next:</b> {next[top.id]}</p></Verdict>
          <Pathway id={top.id} drug={drug} />
          <div className="flex flex-wrap gap-1.5 text-xs" role="radiogroup" aria-label="Drug">{SWELL_DRUGS.map((d) => <button key={d.id} type="button" role="radio" aria-checked={drug === d.id} onClick={() => setDrug(d.id)} className={cn('rounded-full border px-2.5 py-1 font-medium transition hover:border-primary', drug === d.id && 'border-primary bg-primary/10')}>{d.name}</button>)}</div>
          <Verdict tone={ok ? 'ok' : 'stop'} title={`${dr.name}: ${ok ? 'acts on the track that is on' : 'wrong track here'}`}>{dr.note}</Verdict>
        </div>
      </div>
      <div className="mt-3 max-w-xl">
        <Plot h={150} x={[0, 96]} y={[0, 105]} xTicks={[0, 24, 48, 72, 96]} yTicks={[]} xLabel="hours from the first tingle" yLabel="swelling" title="Histamine swelling peaks in hours; bradykinin swelling peaks at 12 to 24 hours and lasts days">
          {(sx, sy) => <g fill="none" strokeWidth={2.4}><path d={pathOf(xs.map((h) => [h, puff(h, 1, 2, 22)]), sx, sy)} stroke={RED} /><path d={pathOf(xs.map((h) => [h, puff(h, 1.3, 18, 84)]), sx, sy)} stroke={BLUE} strokeDasharray="6 3" /><line x1={sx(v.hours)} x2={sx(v.hours)} y1={sy(0)} y2={sy(105)} stroke="currentColor" strokeDasharray="2 3" /><g stroke="none" fontSize={10}><text x={sx(9)} y={sy(82)} fill={RED}>histamine</text><text x={sx(46)} y={sy(72)} fill={BLUE}>bradykinin</text></g></g>}
        </Plot>
        <Note>Curves are drawn, not measured. Hereditary attacks peak at 12 to 24 hours and last 1 to 5 days.</Note>
      </div>
    </Frame>
  );
}

/* ───────────── 5. epi-dose ───────────── */
const EPI_PT: Record<string, { kg: number; adult: boolean; age: number; a: AnaIn }> = {
  'Baby, 8 kg, first egg': { kg: 8, adult: false, age: 0.7, a: { skin: true, breath: false, bp: false, gut: true, exposure: 'likely' } },
  'Boy, 5, 18 kg, peanut': { kg: 18, adult: false, age: 5, a: { skin: true, breath: true, bp: false, gut: true, exposure: 'known' } },
  'Girl, 13, 46 kg, sting': { kg: 46, adult: false, age: 13, a: { skin: false, breath: false, bp: true, gut: false, exposure: 'known' } },
  'Man, 40, 85 kg, hives only': { kg: 85, adult: true, age: 40, a: { skin: true, breath: false, bp: false, gut: false, exposure: 'likely' } },
};
const TEN: { m: number; t: string; d: (kg: number) => string }[] = [
  { m: 0, t: 'Epinephrine into the outer mid-thigh', d: () => 'Through clothes if you must. Call for help. Take the trigger away.' },
  { m: 1, t: 'Lay flat, legs up', d: () => 'Sitting only if breathing is the problem. Pregnant: left side. No standing up.' },
  { m: 2, t: 'High-flow oxygen, monitor, IV line', d: () => 'Airway swelling or stridor: call the airway team now.' },
  { m: 5, t: 'Not better? Second dose', d: () => 'Every 5 minutes as needed, up to 3 doses by injection, then an infusion.' },
  { m: 6, t: 'Low pressure: crystalloid', d: (kg) => `20 mL/kg fast: ${Math.min(1000, Math.round(20 * kg))} mL${20 * kg > 1000 ? ' (first liter)' : ''}.` },
  { m: 8, t: 'Wheeze: albuterol, as an extra', d: () => 'It opens the bronchi. It does not treat throat swelling or shock.' },
  { m: 10, t: 'Still in shock: infusion', d: (kg) => `Epinephrine 0.01 to 0.2 mcg/kg/min (${(0.01 * kg).toFixed(2)} to ${(0.2 * kg).toFixed(1)} mcg/min). On a beta-blocker: glucagon 0.02 to 0.03 mg/kg IV, at most 1 mg.` },
];
function EpiDose() {
  const first = 'Boy, 5, 18 kg, peanut'; const [name, setName] = useState(first); const [kg, setKg] = useState(18); const [adult, setAdult] = useState(false); const [age, setAge] = useState(5); const [a, setA] = useState<AnaIn>(EPI_PT[first].a); const [min, setMin] = useState(0); const [dev, setDev] = useState<'vial' | 'pen' | 'nose'>('vial');
  const e = epiDose(kg, adult); const r = anaphylaxis(a); const set = (p: Partial<AnaIn>) => { setA({ ...a, ...p }); setName(''); }; const y = 20; const fill = clamp(e.mg, 0, 1) * 190;
  return (
    <Frame id="epi-dose" title="Is it anaphylaxis, and how much epinephrine?" sub="Criteria, dose by weight, device, and the first ten minutes." src={['ub-ana23', 'ub-cc', 'ub-anacrit', 'ub-phx', 'ub-epipen', 'ub-auviq', 'ub-neffy', 'ub-neffy26']}>
      <Presets items={Object.keys(EPI_PT).map((l) => ({ l, v: l }))} on={name} onPick={(l) => { const p = EPI_PT[l]; setName(l); setKg(p.kg); setAdult(p.adult); setAge(p.age); setA(p.a); setMin(0); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-2 gap-2"><Toggle label="Skin, lips, tongue" hint="hives, flush, swelling" on={a.skin} onChange={(x) => set({ skin: x })} /><Toggle label="Breathing" hint="stridor, wheeze, hoarse" on={a.breath} onChange={(x) => set({ breath: x })} /><Toggle label="Low pressure" hint={`systolic under ${lowSystolic(age)}, faint, limp`} on={a.bp} onChange={(x) => set({ bp: x })} /><Toggle label="Gut" hint="lasting vomiting, cramps" on={a.gut} onChange={(x) => set({ gut: x })} /></div>
          <Segmented label="Exposure" value={a.exposure} onChange={(x) => set({ exposure: x })} options={[{ v: 'none', l: 'none found' }, { v: 'likely', l: 'likely allergen' }, { v: 'known', l: 'known allergen' }]} />
          <Verdict tone={r.yes ? 'stop' : 'info'} title={r.yes ? 'Anaphylaxis: give epinephrine now' : 'Not by these criteria'}>{r.rule}</Verdict>
          <Slider label="Weight" value={kg} min={3} max={120} unit=" kg" onChange={(x) => { setKg(x); setName(''); }} />
          <Segmented label="Dose limit for" value={adult ? 'a' : 'c'} onChange={(x) => { setAdult(x === 'a'); setAge(x === 'a' ? 40 : 5); setName(''); }} options={[{ v: 'c', l: 'child or teenager (0.3 mg)' }, { v: 'a', l: 'adult (0.5 mg)' }]} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2"><Stat label="Dose IM" value={`${e.mg.toFixed(2)} mg`} tone={RED} /><Stat label="Volume of 1 mg/mL" value={`${e.mg.toFixed(2)} mL`} /></div>
          <p className="text-sm text-muted-foreground">{`0.01 mg/kg × ${kg} kg = ${e.raw.toFixed(2)} mg${e.capped ? `, capped at ${adult ? '0.5' : '0.3'} mg` : ''}. IM into the outer mid-thigh.`}</p>
          <Segmented value={dev} onChange={setDev} options={[{ v: 'vial', l: 'Vial and syringe' }, { v: 'pen', l: 'Auto-injector' }, { v: 'nose', l: 'Nasal spray' }]} />
          {dev === 'vial' ? (
            <svg viewBox="0 0 300 74" className="h-auto w-full" role="img" aria-label={`1 mL syringe filled to ${e.mg.toFixed(2)} mL`}>
              <title>{`1 mL syringe filled to ${e.mg.toFixed(2)} mL`}</title>
              <path d={`M2,${y + 12} H40`} stroke="#94a3b8" strokeWidth={2} /><rect x={40} y={y - 1} width={196} height={26} rx={4} fill="hsl(210 40% 90% / .5)" stroke="currentColor" /><rect x={42} y={y + 1} width={fill} height={22} fill="hsl(200 85% 55% / .55)" />
              <rect x={42 + fill} y={y + 1} width={7} height={22} rx={2} fill="#475569" /><rect x={49 + fill} y={y + 9} width={Math.max(0, 199 - fill * 0.7)} height={6} fill="#94a3b8" /><rect x={248 + fill * 0.3} y={y - 3} width={7} height={30} rx={3} fill="#64748b" />
              {Array.from({ length: 11 }, (_, i) => <g key={i}><line x1={42 + i * 19} x2={42 + i * 19} y1={y + 25} y2={y + (i % 5 ? 30 : 34)} stroke="currentColor" /><text x={42 + i * 19} y={y + 44} fontSize={9} textAnchor="middle" fill="currentColor">{i % 2 ? '' : (i / 10).toFixed(1)}</text></g>)}
            </svg>
          ) : dev === 'pen' ? <div className="rounded-xl border p-3 text-sm"><p><b>Label:</b> {e.label}</p><p><b>Experts:</b> {e.expert}</p><p className="mt-1 text-muted-foreground">Push against the outer thigh and hold 3 seconds (EpiPen). Hold a small child&apos;s leg still. Always two devices.</p></div>
            : <div className="rounded-xl border p-3 text-sm"><p><b>neffy:</b> {e.nasal}</p><p className="mt-1 text-muted-foreground">Since March 2026 the label goes by weight alone. Do not sniff. Second dose after 5 minutes: new device, same nostril. Polyps or an old nasal fracture can cut absorption: choose an injector.</p></div>}
          <Slider label="Minutes since recognition" value={min} min={0} max={10} unit=" min" onChange={setMin} />
          <ol className="space-y-1 text-sm">{TEN.map((s) => <li key={s.t} className={cn('rounded-lg border-l-4 px-2 py-1 transition', s.m <= min ? 'border-rose-500 bg-rose-500/5' : 'border-transparent opacity-45')}><b>{s.m} min: {s.t}.</b> {s.m <= min && s.d(kg)}</li>)}</ol>
        </div>
      </div>
      <div className="mt-3 rounded-xl bg-muted/60 p-3 text-sm"><b>Afterwards.</b> Symptom-free and low risk: watch 1 hour. More than one dose, a severe start or asthma: 6 hours or longer. A second wave comes in 1 to 20%, up to 72 hours later; antihistamine and steroid do not prevent it. Tryptase within 2 hours and again when well. Go home with two devices, a written plan and an allergy referral.</div>
    </Frame>
  );
}

/* ───────────── 6. complement-reader ───────────── */
const COMP_NAME: Record<string, string> = { type1: 'HAE type 1', type2: 'HAE type 2', aae: 'Acquired deficiency', normal: 'C1 inhibitor normal', infant: 'Too young to read', consumed: 'Immune complexes', mixed: 'Repeat the sample' };
function ComplementReader() {
  const [mode, setMode] = useState<'free' | 'test'>('free'); const [v, setV] = useState<CompIn>(COMP_CASES[1].v); const [i, setI] = useState(0); const [pick, setPick] = useState<string | null>(null); const [score, setScore] = useState(0);
  const c = COMP_CASES[i % COMP_CASES.length]; const cur = mode === 'free' ? v : c.v; const r = readComplement(cur); const open = mode === 'free' || pick !== null;
  const rows: [keyof CompIn, string][] = [['c4', 'C4'], ['ag', 'C1 inhibitor level'], ['fn', 'C1 inhibitor function'], ['c1q', 'C1q']];
  return (
    <Frame id="complement-reader" title="Four tubes for swelling without hives" sub="Every value is a percent of your laboratory's lower limit. Under the line is low." src={['ub-haeped', 'ub-wao25', 'ub-aae', 'ub-uv']}>
      <div className="mb-3"><Segmented value={mode} onChange={(m) => { setMode(m); setPick(null); }} options={[{ v: 'free', l: 'Set the values' }, { v: 'test', l: 'Read a case' }]} /></div>
      {mode === 'free' ? <Presets items={COMP_CASES.map((x) => ({ l: COMP_NAME[x.id], v: x.v }))} onPick={setV} /> : <div className="mb-3 rounded-xl border-l-4 border-primary bg-muted/50 p-3 text-sm">{c.story} <span className="text-muted-foreground">({score} right so far)</span></div>}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 300 170" className="h-auto w-full" role="img" aria-label={rows.map(([k, l]) => `${l} ${cur[k]} percent of the lower limit`).join(', ')}>
            <title>{rows.map(([k, l]) => `${l} ${cur[k]}%`).join(', ')}</title>
            {rows.map(([k, l], j) => { const x = 22 + j * 70; const val = clamp(cur[k], 0, 200); const hh = val * 0.6; const low = val < 100; return (
              <g key={k}><rect x={x} y={14} width={44} height={122} rx={9} fill="none" stroke="currentColor" strokeOpacity={0.4} /><rect x={x + 2} y={134 - hh} width={40} height={hh} rx={6} fill={low ? RED : GREEN} opacity={0.65} /><text x={x + 22} y={129} fontSize={10} fill="currentColor" textAnchor="middle" fontWeight={700}>{`${Math.round(val)}%`}</text><text x={x + 22} y={150} fontSize={9} fill="currentColor" textAnchor="middle">{l.replace('C1 inhibitor ', '')}</text><text x={x + 22} y={162} fontSize={9} fill={low ? RED : GREEN} textAnchor="middle" fontWeight={700}>{low ? 'LOW' : 'normal'}</text></g>); })}
            <line x1={10} x2={292} y1={74} y2={74} stroke="currentColor" strokeDasharray="5 3" /><text x={292} y={70} fontSize={8.5} textAnchor="end" fill="currentColor">lower limit</text><text x={127} y={9} fontSize={8.5} textAnchor="middle" fill="currentColor">C1 inhibitor</text>
          </svg>
          {mode === 'free' && <div className="mt-2 space-y-2">{rows.map(([k, l]) => <Slider key={k} label={l} value={Math.round(v[k])} min={0} max={200} step={5} unit="%" onChange={(x) => setV({ ...v, [k]: x })} />)}<Segmented label="Age" value={v.ageY < 1 ? 'i' : 'o'} onChange={(x) => setV({ ...v, ageY: x === 'i' ? 0.3 : 20 })} options={[{ v: 'i', l: 'under 1 year' }, { v: 'o', l: 'older' }]} /></div>}
        </div>
        <div className="min-w-0 space-y-3">
          {mode === 'test' && <Answers options={Object.entries(COMP_NAME).map(([id, l]) => ({ id, l }))} pick={pick} right={c.id} onPick={(id) => { setPick(id); if (id === c.id) setScore(score + 1); }} />}
          {open && <Verdict tone={r.id === 'normal' ? 'ok' : r.id === 'mixed' || r.id === 'infant' ? 'info' : 'warn'} title={r.name}><p>{r.why}</p><p className="mt-1"><b>Next:</b> {r.next}</p></Verdict>}
          {mode === 'test' && pick !== null && <Button onClick={() => { setI((i + 1) % COMP_CASES.length); setPick(null); }}>Next sample</Button>}
          <Note>The 2025 World Allergy Organization guideline puts the functional test first where it is available. C4 alone is the screen where it is not.</Note>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. dsg-lab ───────────── */
const D1 = 'hsl(200 85% 48%)'; const D3 = 'hsl(24 90% 52%)';
const TISSUE: Record<Tissue, string> = { skin: 'Adult skin', mouth: 'Mouth', newborn: 'Newborn of this patient' };
/** A sheet of keratinocytes, six layers deep. Bars between the cells are the desmoglein that still works. */
function Sheet({ tissue, a1, a3, off }: { tissue: Tissue; a1: number; a3: number; off?: boolean }) {
  const split = off ? 'none' : dsgSplit(tissue, a1, a3); const ad = adhesion(tissue, a1, a3); const cut = split === 'top' ? 2 : split === 'low' ? 5 : 9; const g = DSG[tissue]; const gap = 24;
  const yOf = (l: number) => 42 + l * 21 - (l < cut && split !== 'none' ? gap : 0); const base = 42 + 6 * 21;
  const wedge = (k: 'd1' | 'd3', a: number, x: number, color: string) => g[k].map((v, l) => <g key={`${k}${l}`}><rect x={x - (v * 13) / 2} y={44 + l * 21} width={Math.max(0.6, v * 13)} height={17} fill={color} opacity={a > 0 ? 0.18 : 0.9} />{a > 0 && v > 0.05 && <path d={`M${x - 5},${48 + l * 21} l10,9 m0,-9 l-10,9`} stroke={RED} strokeWidth={1.3} />}</g>);
  return (
    <svg viewBox="0 -12 150 208" className={cn('h-auto w-full', off && 'opacity-40')} role="img" aria-label={`${TISSUE[tissue]}: ${split === 'none' ? 'holds' : split === 'top' ? 'tears high, under the surface' : 'tears just above the basal layer'}`}>
      <title>{`${TISSUE[tissue]}: ${split === 'none' ? 'holds' : split === 'top' ? 'high split' : 'low split'}`}</title>
      <text x={48} y={-3} fontSize={9.5} textAnchor="middle" fill="currentColor" fontWeight={700}>{TISSUE[tissue].replace(' of this patient', '')}</text>
      {tissue !== 'mouth' && [0, 1, 2].map((i) => <path key={i} d={`M4,${yOf(0) - 3 - i * 3} q22,-3 44,0 t44,0`} stroke="#c9a08a" strokeWidth={1.6} fill="none" />)}
      {split !== 'none' && <rect x={4} y={yOf(cut) - gap + 1} width={88} height={gap - 2} rx={6} fill="hsl(45 85% 70% / .45)" stroke="hsl(35 60% 50%)" strokeWidth={0.6} />}
      {split !== 'none' && [18, 44, 70].map((x, i) => <g key={x}><circle cx={x} cy={yOf(cut) - 12 + (i % 2) * 4 - 2} r={6} fill="hsl(330 45% 78%)" stroke="hsl(330 40% 50%)" /><circle cx={x} cy={yOf(cut) - 12 + (i % 2) * 4 - 2} r={2.4} fill="hsl(290 35% 38%)" /></g>)}
      {[0, 1, 2, 3, 4, 5].map((l) => [0, 1, 2, 3].map((c) => { const x = 5 + c * 22 + (l % 2 ? 3 : 0) - (l % 2 ? 1.5 : 0), y = yOf(l); return (
        <g key={`${l}${c}`}><rect x={x} y={y} width={19} height={18} rx={l === 5 ? 4 : 6} fill={l === 5 ? 'hsl(320 38% 70%)' : 'hsl(335 55% 84%)'} stroke="hsl(330 40% 55%)" strokeWidth={0.8} /><ellipse cx={x + 9.5} cy={y + 9} rx={l === 5 ? 2.8 : 3.6} ry={l === 5 ? 4.6 : 2.6 + l * 0.25} fill="hsl(290 35% 40%)" />
          {c < 3 && <><rect x={x + 18.4} y={y + 3} width={3.2} height={clamp(g.d1[l] * (1 - a1) * 5.5, 0, 6)} fill={D1} /><rect x={x + 18.4} y={y + 10} width={3.2} height={clamp(g.d3[l] * (1 - a3) * 5.5, 0, 6)} fill={D3} /></>}</g>); }))}
      <path d={`M3,${base - 1} H93`} stroke="hsl(260 40% 45%)" strokeWidth={2} /><rect x={3} y={base} width={90} height={14} fill="hsl(350 60% 88%)" />
      {wedge('d1', a1, 110, D1)}{wedge('d3', a3, 132, D3)}
      <text x={110} y={38} fontSize={8} textAnchor="middle" fill={D1} fontWeight={700}>Dsg1</text><text x={132} y={38} fontSize={8} textAnchor="middle" fill={D3} fontWeight={700}>Dsg3</text>
      <text x={48} y={192} fontSize={9.5} textAnchor="middle" fill={off ? 'currentColor' : split === 'none' ? GREEN : RED} fontWeight={700}>{off ? 'not in this model' : split === 'none' ? 'holds' : split === 'top' ? 'tears high' : 'tears low'}</text>
      <text x={121} y={184} fontSize={7.5} textAnchor="middle" fill="currentColor">{`weakest ${Math.min(...ad).toFixed(2)}`}</text><text x={121} y={193} fontSize={7.5} textAnchor="middle" fill="currentColor">{`needs ${HOLD}`}</text>
    </svg>
  );
}
const DSG_SET: Record<string, [boolean, boolean, boolean]> = { 'Healthy': [false, false, false], 'Foliaceus': [true, false, false], 'Vulgaris, mouth only': [false, true, false], 'Vulgaris, mouth and skin': [true, true, false], 'Impetigo toxin': [false, false, true] };
const skinLook = (s: 'none' | 'top' | 'low', toxin: boolean): Lesion[] => s === 'none' ? [] : s === 'top' ? (toxin ? [{ k: 'flaccid', x: 74, y: 60, r: 30, seed: 4 }, { k: 'erosion', x: 164, y: 80, r: 24, seed: 8, irr: 0.1 }, { k: 'crust', x: 168, y: 82, r: 10, seed: 3, irr: 0.5 }] : [...scatter(13, 5, { x: 8, y: 8, w: 224, h: 112 }, 9, 17, 3).map((p, i): Lesion => ({ k: i % 4 === 0 ? 'erosion' : 'plaque', x: p.x, y: p.y, r: p.r, seed: p.seed, hue: 'red', s: 0.55, irr: 0.35, scale: i % 4 === 0 ? undefined : 'keratotic' }))])
  : [{ k: 'flaccid', x: 62, y: 48, r: 32, seed: 4, aspect: 1.3 }, { k: 'erosion', x: 160, y: 58, r: 34, seed: 9, aspect: 1.2, irr: 0.25 }, { k: 'flaccid', x: 106, y: 108, r: 18, seed: 2 }, { k: 'crust', x: 204, y: 112, r: 11, seed: 6, irr: 0.5 }];
function DsgLab() {
  const [d1, setD1] = useState(false); const [d3, setD3] = useState(true); const [tox, setTox] = useState(false);
  const a1 = d1 || tox ? 1 : 0, a3 = d3 ? 1 : 0; const n = dsgName(d1, d3, tox); const sk = dsgSplit('skin', a1, a3), mo = dsgSplit('mouth', a1, a3), nb = dsgSplit('newborn', d1 ? 1 : 0, a3);
  const on = Object.keys(DSG_SET).find((k) => DSG_SET[k][0] === d1 && DSG_SET[k][1] === d3 && DSG_SET[k][2] === tox);
  return (
    <Frame id="dsg-lab" title="Two glues, one map" sub="Desmoglein 1 and 3 can stand in for each other. Block one and see which sheet still holds." src={['ub-dsgcomp', 'ub-neopv', 'ub-s2k26', 'ub-fdnik']}>
      <Presets items={Object.keys(DSG_SET).map((l) => ({ l, v: l }))} on={on} onPick={(l) => { const [x, y, z] = DSG_SET[l]; setD1(x); setD3(y); setTox(z); }} />
      <div className="grid gap-2 sm:grid-cols-3"><Toggle label="Antibody to desmoglein 1" on={d1} onChange={setD1} /><Toggle label="Antibody to desmoglein 3" on={d3} onChange={setD3} /><Toggle label="Staph toxin" hint="cuts desmoglein 1" on={tox} onChange={setTox} /></div>
      <div className="mt-3 grid grid-cols-3 gap-1 sm:gap-4">{(['skin', 'mouth', 'newborn'] as Tissue[]).map((t) => <Sheet key={t} tissue={t} a1={t === 'newborn' ? (d1 ? 1 : 0) : a1} a3={a3} off={t === 'newborn' && tox} />)}</div>
      <p className="mt-1 text-xs text-muted-foreground">Bars between the cells: <b style={{ color: D1 }}>desmoglein 1</b> and <b style={{ color: D3 }}>desmoglein 3</b> that still work. The columns on the right show how much each layer has.</p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Verdict tone={sk === 'none' && mo === 'none' ? 'ok' : 'warn'} title={n.name}>{n.body}{d1 || d3 ? <p className="mt-1"><b>ELISA:</b> Dsg1 {d1 ? 'positive' : 'negative'}, Dsg3 {d3 ? 'positive' : 'negative'}. <b>Baby:</b> {nb === 'none' ? 'newborn skin has desmoglein 3 in every layer, so foliaceus antibody from the mother rarely harms it.' : 'newborn skin is built like the mouth. Antibody that crossed the placenta can blister it; it heals in 2 to 3 weeks.'}</p> : null}</Verdict>
        <div className="grid grid-cols-2 gap-2">
          <div><SkinPatch lesions={skinLook(sk, tox && !d3)} h={132} mm={110} title={`Trunk skin: ${sk === 'none' ? 'clear' : sk === 'top' ? 'shallow crusts and scale' : 'loose blisters and raw areas'}`} /><p className="mt-1 text-xs">Trunk: {sk === 'none' ? 'clear' : sk === 'top' ? (tox && !d3 ? 'floppy blister, shiny base' : 'crusts and scale, hardly a whole blister') : 'loose blisters, raw skin'}</p></div>
          <div><SkinPatch site="mucosa" lesions={mo === 'none' ? [] : [{ k: 'erosion', x: 78, y: 54, r: 28, seed: 3, irr: 0.5, aspect: 1.3 }, { k: 'erosion', x: 168, y: 84, r: 22, seed: 7, irr: 0.6 }]} h={132} mm={50} title={`Inside of the cheek: ${mo === 'none' ? 'clear' : 'ragged erosions'}`} /><p className="mt-1 text-xs">Cheek: {mo === 'none' ? 'clear' : 'ragged, painful erosions'}</p></div>
          <ToneBar className="col-span-2" />
        </div>
      </div>
      <Note>The amounts by layer are drawn after the compensation theory, not measured. It explains most patients, not all: antibodies also signal into the cell and pull desmosomes apart.</Note>
    </Frame>
  );
}

/* ───────────── 8. blister-reader ───────────── */
const KEYQ: { k: keyof BlisterIn; q: string; o: [string, string][]; test?: string }[] = [
  { k: 'roof', q: 'What do you see?', o: [['tense', 'tense blisters'], ['flaccid', 'loose blisters'], ['crust', 'crusts, scale'], ['grouped', 'grouped, scratched'], ['pustule', 'pustules in rings']] },
  { k: 'age', q: 'Age', o: [['child', 'child'], ['adult', 'adult'], ['old', 'over 65']] },
  { k: 'mucosa', q: 'Mouth, eyes, genitals', o: [['none', 'clear'], ['some', 'a few'], ['severe', 'raw']] },
  { k: 'itch', q: 'Itch', o: [['none', 'none or pain'], ['some', 'some'], ['fierce', 'fierce']] },
  { k: 'nik', q: 'Rub beside a blister (Nikolsky)', o: [['pos', 'skin slides'], ['neg', 'holds']], test: 'Rub the skin' },
  { k: 'level', q: 'Level of the split', o: [['high', 'under the corneum'], ['supra', 'above the basal cells'], ['sub', 'under the epidermis']], test: 'Biopsy, H&E' },
  { k: 'dif', q: 'Direct immunofluorescence', o: [['inter', 'net between cells'], ['lineG', 'line, IgG or C3'], ['lineA', 'line, IgA'], ['granA', 'grains, IgA'], ['band', 'grainy band, several'], ['none', 'dark']], test: 'Immunofluorescence' },
  { k: 'split', q: 'Serum on salt-split skin', o: [['roof', 'roof'], ['floor', 'floor']], test: 'Salt-split skin' },
];
const word = (k: keyof BlisterIn, v: string) => KEYQ.find((q) => q.k === k)?.o.find((o) => o[0] === v)?.[1] ?? 'not done';
const SECT: Record<BlisterId, Omit<SectionProps, 'title'>> = {
  pv: { split: 'suprabasal', fill: 'acantholytic' }, pf: { split: 'subcorneal', fill: 'acantholytic', splitSize: 0.45 }, pnp: { split: 'suprabasal', fill: 'acantholytic', infiltrate: 'band' }, igap: { split: 'subcorneal', fill: 'neutrophils', splitSize: 0.55 },
  bp: { split: 'junction', fill: 'clear', infiltrate: 'perivascular' }, mmp: { split: 'junction', fill: 'clear', splitSize: 0.45, infiltrate: 'band' }, eba: { split: 'sublamina', fill: 'clear' }, liga: { split: 'junction', fill: 'neutrophils' }, dh: { split: 'junction', fill: 'neutrophils', splitSize: 0.35, infiltrate: 'perivascular' }, bsle: { split: 'sublamina', fill: 'neutrophils' }, imp: { split: 'subcorneal', fill: 'neutrophils', splitSize: 0.8 },
};
const ring = (cx: number, cy: number, r: number, n: number, l: Omit<Lesion, 'x' | 'y'>): Lesion[] => Array.from({ length: n }, (_, i) => ({ ...l, x: cx + Math.cos((i / n) * 6.283) * r, y: cy + Math.sin((i / n) * 6.283) * r, seed: i * 7 + 2 }));
const LOOK: Record<BlisterId, Lesion[]> = {
  pv: skinLook('low', false), pf: skinLook('top', false), imp: skinLook('top', true),
  pnp: [{ k: 'flaccid', x: 60, y: 50, r: 24, seed: 4 }, { k: 'erosion', x: 150, y: 52, r: 26, seed: 8, scale: 'hemorrhagic' }, ...scatter(9, 14, { x: 90, y: 80, w: 140, h: 60 }, 5, 8, 3).map((p): Lesion => ({ k: 'flatpapule', x: p.x, y: p.y, r: p.r, seed: p.seed }))],
  igap: [...ring(80, 72, 40, 13, { k: 'pustule', r: 4.2 }), ...ring(176, 84, 30, 10, { k: 'pustule', r: 3.8 }), { k: 'macule', x: 80, y: 72, r: 34, hue: 'red', s: 0.3, soft: true }],
  bp: [{ k: 'plaque', x: 80, y: 66, r: 54, hue: 'red', s: 0.45, irr: 0.4, seed: 5, aspect: 1.15 }, { k: 'plaque', x: 186, y: 104, r: 34, hue: 'red', s: 0.45, irr: 0.4, seed: 9 }, { k: 'bulla', x: 62, y: 54, r: 21, seed: 2 }, { k: 'bulla', x: 106, y: 86, r: 15, seed: 5 }, { k: 'bulla', x: 188, y: 100, r: 18, seed: 7 }, { k: 'erosion', x: 176, y: 34, r: 15, seed: 3 }],
  mmp: [{ k: 'erosion', x: 90, y: 60, r: 26, seed: 5, aspect: 1.5 }, { k: 'scar', x: 176, y: 92, r: 24, seed: 8, aspect: 1.4 }],
  eba: [{ k: 'bulla', x: 66, y: 56, r: 22, seed: 3 }, { k: 'scar', x: 160, y: 66, r: 32, seed: 6, aspect: 1.2 }, ...scatter(7, 4, { x: 134, y: 44, w: 54, h: 44 }, 1.8, 2.6, 5).map((p): Lesion => ({ k: 'closed', x: p.x, y: p.y, r: p.r, seed: p.seed })), { k: 'erosion', x: 96, y: 118, r: 15, seed: 9 }],
  liga: [{ k: 'crust', x: 84, y: 74, r: 13, seed: 4, irr: 0.4 }, { k: 'macule', x: 84, y: 74, r: 44, hue: 'red', s: 0.25, soft: true }, ...ring(84, 74, 33, 9, { k: 'bulla', r: 9.5, aspect: 1.2 }), { k: 'crust', x: 184, y: 60, r: 8, seed: 2 }, ...ring(184, 60, 23, 7, { k: 'bulla', r: 8 })],
  dh: [...scatter(9, 3, { x: 30, y: 24, w: 74, h: 60 }, 3.4, 5, 2).flatMap((p): Lesion[] => [{ k: 'papule', x: p.x, y: p.y, r: p.r, seed: p.seed }, { k: 'crust', x: p.x, y: p.y, r: p.r * 0.45, seed: p.seed, hue: 'violet' }]), ...scatter(8, 8, { x: 138, y: 70, w: 74, h: 60 }, 3.4, 5, 2).flatMap((p): Lesion[] => [{ k: 'papule', x: p.x, y: p.y, r: p.r, seed: p.seed }, { k: 'crust', x: p.x, y: p.y, r: p.r * 0.45, seed: p.seed, hue: 'violet' }]), { k: 'vesicle', x: 128, y: 46, r: 4, seed: 2 }, { k: 'excoriation', x: 70, y: 108, r: 24, rot: 30 }, { k: 'excoriation', x: 180, y: 42, r: 22, rot: -20 }],
  bsle: [{ k: 'macule', x: 116, y: 74, r: 74, hue: 'red', s: 0.2, soft: true, aspect: 1.3 }, { k: 'bulla', x: 60, y: 52, r: 18, seed: 2 }, { k: 'bulla', x: 98, y: 72, r: 14, seed: 4 }, { k: 'bulla', x: 170, y: 58, r: 22, seed: 6 }, { k: 'vesicle', x: 136, y: 112, r: 7, seed: 8 }],
};
function BlisterReader() {
  const [mode, setMode] = useState<'key' | 'case'>('case'); const [v, setV] = useState<BlisterIn>(EMPTY_BLISTER); const [i, setI] = useState(0); const [seen, setSeen] = useState<(keyof BlisterIn)[]>([]); const [pick, setPick] = useState<string | null>(null); const [score, setScore] = useState({ ok: 0, n: 0, tests: 0 });
  const c = BLISTER_CASES[i % BLISTER_CASES.length];
  const cv = useMemo(() => { const o = { ...EMPTY_BLISTER } as Record<keyof BlisterIn, string>; KEYQ.forEach((q) => { if (!q.test || seen.includes(q.k)) o[q.k] = c.v[q.k]; }); return o as BlisterIn; }, [c, seen]);
  const cur = mode === 'key' ? v : cv; const rank = rankBlisters(cur); const any = Object.values(cur).some(Boolean); const best = Math.max(1, rank[0].score); const showId: BlisterId | null = mode === 'case' ? (pick ? c.id : null) : any ? rank[0].b.id : null;
  const opts = useMemo(() => { const full = rankBlisters(c.v).map((r) => r.b.id); const o = [c.id, ...full.filter((x) => x !== c.id).slice(0, 4)]; const k = (i * 2 + 1) % o.length; return [...o.slice(k), ...o.slice(0, k)].map((id) => ({ id, l: blister(id).name })); }, [c, i]);
  const info = showId ? blister(showId) : null;
  return (
    <Frame id="blister-reader" title="Read a blistering disease" sub="Roof, mouth, itch, level and light. Eleven diseases, one key." src={['ub-difrev', 'ub-meijer', 'ub-s2k26', 'ub-pemrev', 'ub-eba', 'ub-mmp', 'ub-ligapeds', 'ub-fdnik']}>
      <div className="mb-3"><Segmented value={mode} onChange={(m) => { setMode(m); setPick(null); setSeen([]); }} options={[{ v: 'case', l: 'Cases' }, { v: 'key', l: 'Use the key' }]} /></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          {mode === 'case' ? (
            <>
              <div className="rounded-xl border-l-4 border-primary bg-muted/50 p-3 text-sm">{c.story}</div>
              <div className="flex flex-wrap gap-1.5">{KEYQ.filter((q) => q.test).map((q) => <button key={q.k} type="button" disabled={seen.includes(q.k)} onClick={() => setSeen([...seen, q.k])} className={cn('rounded-xl border px-3 py-1.5 text-left text-sm transition', seen.includes(q.k) ? 'border-primary bg-primary/10' : 'hover:border-primary')}><b>{q.test}</b>{seen.includes(q.k) && <span className="block text-xs">{c.v[q.k] ? word(q.k, c.v[q.k]) : 'no help here'}</span>}</button>)}</div>
              <Answers options={opts} pick={pick} right={c.id} onPick={(id) => { setPick(id); setScore({ ok: score.ok + (id === c.id ? 1 : 0), n: score.n + 1, tests: score.tests + seen.length }); }} />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>{score.ok} of {score.n} right, {score.tests} tests used</span>{pick && <Button onClick={() => { setI((i + 1) % BLISTER_CASES.length); setPick(null); setSeen([]); }}>Next patient</Button>}</div>
            </>
          ) : (
            <>
              {KEYQ.map((q) => <div key={q.k}><div className="mb-1 text-sm font-medium">{q.q}</div><div className="flex flex-wrap gap-1">{q.o.map(([id, l]) => <button key={id} type="button" aria-pressed={v[q.k] === id} onClick={() => setV({ ...v, [q.k]: v[q.k] === id ? '' : id })} className={cn('rounded-full border px-2.5 py-1 text-xs transition hover:border-primary', v[q.k] === id && 'border-primary bg-primary/15 font-semibold')}>{l}</button>)}</div></div>)}
              <Button variant="outline" onClick={() => setV(EMPTY_BLISTER)}>Clear</Button>
            </>
          )}
        </div>
        <div className="min-w-0 space-y-3">
          {(mode === 'key' || pick) && any && <div className="space-y-1.5" aria-live="polite">{rank.slice(0, 5).map((r, j) => <div key={r.b.id} className="text-sm"><div className="flex justify-between gap-2"><span className={cn(j === 0 && 'font-semibold')}>{r.b.name}</span><span className="text-xs text-muted-foreground">{r.miss.length ? `against: ${r.miss.map((m) => (m === 'nik' ? 'Nikolsky' : m === 'dif' ? 'light' : m === 'level' ? 'level' : m)).join(', ')}` : 'nothing against'}</span></div><div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${clamp((r.score / best) * 100, 0, 100)}%`, opacity: j === 0 ? 1 : 0.5 }} /></div></div>)}</div>}
          {info ? (
            <>
              <Verdict tone="ok" title={info.name}><p>{info.line}</p><p className="mt-1"><b>Target:</b> {info.target}.</p>{mode === 'case' && <p className="mt-1">{c.teach}</p>}</Verdict>
              <ToneBar /><SkinPatch lesions={LOOK[info.id]} h={150} mm={info.id === 'dh' ? 90 : 120} site={info.id === 'mmp' ? 'mucosa' : 'skin'} title={`Drawing of ${info.name}: ${info.line}`} />
              <SkinSection {...SECT[info.id]} title={`Skin in section: ${info.name}`} />
            </>
          ) : <Verdict tone="info" title={mode === 'case' ? 'Order as few tests as you need' : 'Tap what you know'}>{mode === 'case' ? 'The story gives roof, age, mouth and itch. Name it now, or add a test.' : 'The list ranks as you go. The bars show fit, not probability.'}</Verdict>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. pemphigus-care ───────────── */
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const nice = (iso: string) => `${MONTH[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}, ${iso.slice(0, 4)}`;
function Dots({ n, color, label }: { n: number; color: string; label: string }) {
  return <svg viewBox="0 0 204 84" className="h-auto w-full" role="img" aria-label={label}><title>{label}</title>{Array.from({ length: 100 }, (_, i) => <circle key={i} cx={8 + (i % 20) * 9.9} cy={8 + Math.floor(i / 20) * 16.5} r={3.9} fill={i < n ? color : 'none'} stroke={i < n ? color : 'currentColor'} strokeOpacity={i < n ? 1 : 0.35} />)}</svg>;
}
function PemphigusCare() {
  const [kg, setKg] = useState(62); const [pdai, setPdai] = useState(38); const [w, setW] = useState(9); const [hbv, setHbv] = useState(false); const [inf, setInf] = useState(false); const [child, setChild] = useState(false);
  const severe = pdai > 15; const start = weekStart(w); const plan = rituxPlan(start); const strong = pdai > 45; const tp = predTaper(kg, strong); const stop = hbv || inf;
  return (
    <Frame id="pemphigus-care" title="Plan the first 18 months of pemphigus" sub="Rituximab dates, the prednisone taper, and what has to be ready before day 0." src={['ub-rituxan', 'ub-ritux3', 'ub-ritux7', 'ub-pemphix', 'ub-s2k26']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Weight" value={kg} min={30} max={140} unit=" kg" onChange={setKg} /><Slider label="PDAI score" value={pdai} min={2} max={120} onChange={setPdai} hint="up to 15 is mild, above it moderate to severe" /><Slider label="Day 0 in week" value={w} min={1} max={40} onChange={setW} hint={`starts ${nice(start)}`} />
          <Toggle label="Hepatitis B core antibody positive" on={hbv} onChange={setHbv} /><Toggle label="Fever or infected erosions today" on={inf} onChange={setInf} /><Toggle label="Under 18 years" on={child} onChange={setChild} />
          <div className="grid grid-cols-2 gap-2"><Stat label="Severity" value={<span className="text-base">{pdaiBand(pdai)}</span>} /><Stat label="Prednisone start" value={`${tp.start} mg`} tone={AMBER} /></div>
          <Verdict tone={stop ? 'stop' : severe ? 'warn' : 'ok'} title={stop ? 'Not yet' : severe ? 'Rituximab plus prednisone first' : 'Mild: two good openings'}>
            {hbv ? 'Rituximab can wake hepatitis B, with deaths. HBV DNA and a liver specialist before any infusion. ' : ''}{inf ? 'Swab, include herpes simplex PCR, treat, then infuse. ' : ''}
            {!stop && (severe ? 'Two infusions two weeks apart with 0.5 to 1 mg/kg a day of prednisone on a fast taper.' : 'German guideline 2026: prednisolone 1.0 to 1.5 mg/kg a day plus one sparing drug (azathioprine, mycophenolate; dapsone in foliaceus). One small patch: strong topical steroid alone. The US label for rituximab begins at moderate disease.')}{child ? ' Under 18 rituximab is off label: decide with a pediatric center.' : ''}
          </Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          <ol className={cn('space-y-1.5 text-sm', stop && 'opacity-50')}>{plan.map((s) => <li key={s.date} className="flex gap-3 rounded-xl border p-2"><span className="w-24 shrink-0 font-semibold tabular-nums">{nice(s.date)}</span><span className="min-w-0"><b>{s.what}</b>{s.dose && <span style={{ color: RED }}> {s.dose}</span>}<span className="block text-xs text-muted-foreground">{s.note}</span></span></li>)}</ol>
          <Plot h={170} x={[0, 7]} y={[0, 145]} xTicks={[0, 1, 2, 3, 4, 5, 6]} yTicks={[0, 40, 80, 120]} xLabel="months" yLabel="prednisone, mg a day" title={`Prednisone from ${tp.start} mg a day to zero over ${tp.months} months`}>
            {(sx, sy) => <g><path d={`${tp.steps.map((s, i) => `${i ? `H${sx(s.month).toFixed(1)} V${sy(s.mg).toFixed(1)}` : `M${sx(0).toFixed(1)},${sy(s.mg).toFixed(1)}`}`).join(' ')}`} fill="none" stroke={AMBER} strokeWidth={2.6} />{[0, 0.46].map((m) => <g key={m}><path d={`M${sx(m)},${sy(143)} V${sy(tp.start + 4)}`} stroke={RED} strokeDasharray="3 2" /><circle cx={sx(m)} cy={sy(140)} r={3.5} fill={RED} /></g>)}<text x={sx(0.6)} y={sy(134)} fontSize={9.5} fill={RED}>rituximab day 0 and 14</text><text x={sx(tp.months) - 4} y={sy(12)} fontSize={9.5} textAnchor="end" fill="currentColor">{`about ${(tp.total / 1000).toFixed(1)} g in all`}</text></g>}
          </Plot>
        </div>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div><p className="text-sm font-semibold" style={{ color: GREEN }}>89 of 100</p><Dots n={89} color={GREEN} label="Rituximab with short prednisone: 89 of 100 clear and off treatment at month 24" /><p className="text-xs text-muted-foreground">Rituximab with a 3 to 6 month taper: clear and off treatment at 2 years.</p></div>
        <div><p className="text-sm font-semibold" style={{ color: AMBER }}>34 of 100</p><Dots n={34} color={AMBER} label="Prednisone alone: 34 of 100 clear and off treatment at month 24" /><p className="text-xs text-muted-foreground">Prednisone alone, 1 to 1.5 mg/kg over 12 to 18 months. Difference 55 points (95% CI 38 to 72), 90 patients.</p></div>
      </div>
      <Note>The even taper is a drawing of the trial schedule (0.5 mg/kg over 3 months or 1 mg/kg over 6; here 1 mg/kg from PDAI 46). Slow it if new blisters come. Beside it: calcium and vitamin D, a bone plan, glucose and pressure checks, and a decision about Pneumocystis prophylaxis, which the label asks you to consider.</Note>
    </Frame>
  );
}

/* ───────────── 10. dif-lab ───────────── */
const CHANS: Chan[] = ['IgG', 'IgA', 'IgM', 'C3']; const GLOW = '#6dffa4';
const jy = (x: number) => 96 + 15 * Math.cos((x / 60) * Math.PI * 2); const dome = (x: number) => { const u = (x - 150) / 108; return Math.abs(u) < 1 ? 34 * Math.sqrt(1 - u * u) : 0; };
/** Dark field: one antibody channel over skin (split = patient serum on salt-split skin). */
function DarkField({ pat, split, side, dim, title }: { pat: Pat; split: boolean; side: 'roof' | 'floor' | 'none'; dim: number; title: string }) {
  const xs = Array.from({ length: 101 }, (_, i) => i * 3); const up = (x: number) => (split ? dome(x) : 0); const path = (f: (x: number) => number) => xs.map((x, i) => `${i ? 'L' : 'M'}${x},${f(x).toFixed(1)}`).join(' ');
  const o = pat === 'dark' ? 0 : dim; const show: Pat = split && side !== 'none' ? 'linear' : pat;
  const dots = useMemo(() => { const out: { x: number; y: number; r: number }[] = []; if (pat !== 'tips' && pat !== 'band') return out; for (let i = 0; i < 300; i++) { const x = (i * 41.7) % 300, z = (i * 0.618) % 1; const tip = 1 - (jy(x) - 81) / 30; if (pat === 'tips' ? tip > 0.62 : true) out.push({ x, y: jy(x) + (pat === 'tips' ? z * 9 : z * 5 - 1), r: 0.9 + ((i * 7) % 5) * 0.25 }); } return out; }, [pat]);
  return (
    <svg viewBox="0 0 300 170" className="h-auto w-full rounded-xl" role="img" aria-label={title}>
      <title>{title}</title>
      <rect width={300} height={170} fill="#030806" /><path d={`${path((x) => jy(x) - up(x))} L300,20 L0,20Z`} fill="#0c1d15" /><path d={`${path((x) => jy(x))} L300,170 L0,170Z`} fill="#071410" />
      {split && <path d={`${path((x) => jy(x) - up(x))} ${[...xs].reverse().map((x) => `L${x},${jy(x).toFixed(1)}`).join(' ')}Z`} fill="#000" />}
      <g fill="none" stroke="#1d4632" strokeWidth={0.7}>{Array.from({ length: 27 }, (_, i) => Array.from({ length: 7 }, (__, r) => { const x = 6 + i * 11.4 + (r % 2) * 5.7, y = 30 + r * 10 - up(x); return y < jy(x) - up(x) - 4 ? <ellipse key={`${i}-${r}`} cx={x} cy={y} rx={5.6} ry={5} /> : null; }))}</g>
      <g opacity={o}>
        {show === 'inter' && Array.from({ length: 27 }, (_, i) => Array.from({ length: 7 }, (__, r) => { const x = 6 + i * 11.4 + (r % 2) * 5.7, y = 30 + r * 10; return y < jy(x) - 4 ? <ellipse key={`g${i}-${r}`} cx={x} cy={y} rx={5.6} ry={5} fill="none" stroke={GLOW} strokeWidth={1.5} opacity={0.6 + (r / 7) * 0.4} /> : null; }))}
        {show === 'linear' && <><path d={path((x) => jy(x) - (split && side === 'roof' ? up(x) : 0))} fill="none" stroke={GLOW} strokeWidth={7} opacity={0.22} /><path d={path((x) => jy(x) - (split && side === 'roof' ? up(x) : 0))} fill="none" stroke={GLOW} strokeWidth={2.6} /></>}
        {(show === 'tips' || show === 'band') && dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={GLOW} />)}
      </g>
      <g fontSize={9} fill="#9fc9b2"><text x={6} y={14}>epidermis</text><text x={6} y={163}>dermis</text>{split && <><text x={134} y={46}>roof</text><text x={134} y={128}>floor</text></>}</g>
    </svg>
  );
}
function Teeth({ serr }: { serr: 'n' | 'u' }) {
  return <svg viewBox="0 0 130 44" className="h-auto w-32" role="img" aria-label={`${serr}-shaped teeth at high power`}><title>{`${serr}-shaped teeth at high power`}</title><rect width={130} height={44} rx={8} fill="#030806" /><path d={serr === 'n' ? `M6,34 ${[0, 1, 2, 3, 4, 5].map((i) => `V24 a7,10 0 0 1 14,0 V34 ${i < 5 ? 'h6' : ''}`).join(' ')}` : `M6,10 ${[0, 1, 2, 3, 4, 5].map((i) => `V22 a7,10 0 0 0 14,0 V10 ${i < 5 ? 'h6' : ''}`).join(' ')}`} fill="none" stroke={GLOW} strokeWidth={2.2} /></svg>;
}
const DIF_ORDER = [0, 4, 3, 1, 6, 2, 8, 5, 7]; const DIF_OPT: { id: DifId; l: string }[] = DIF_CASES.map((c) => ({ id: c.id, l: c.name }));
function DifLab() {
  const [mode, setMode] = useState<'read' | 'learn'>('read'); const [i, setI] = useState(0); const [ch, setCh] = useState<Chan>('IgG'); const [split, setSplit] = useState(false); const [pick, setPick] = useState<string | null>(null); const [score, setScore] = useState({ ok: 0, n: 0 });
  const [site, setSite] = useState<'near' | 'on' | 'far'>('near'); const [med, setMed] = useState<'michel' | 'formalin'>('michel'); const [learn, setLearn] = useState<DifId>('bp');
  const c = mode === 'read' ? DIF_CASES[DIF_ORDER[i % DIF_ORDER.length]] : DIF_CASES.find((x) => x.id === learn) ?? DIF_CASES[0];
  const dim = mode === 'read' ? 1 : med === 'formalin' ? 0 : site === 'near' ? 1 : site === 'on' ? 0.12 : c.id === 'dh' ? 0.6 : 0.45; const canSplit = Object.values(c.ch).includes('linear') && c.split !== 'none'; const open = mode === 'learn' || pick !== null; const spl = split && canSplit;
  const serum: Pat = c.id === 'liga' ? (ch === 'IgA' ? 'linear' : 'dark') : ch === 'IgG' ? 'linear' : 'dark'; const pat = spl ? serum : c.ch[ch];
  return (
    <Frame id="dif-lab" title="Read the glow" sub="Four channels, one dark room. Where does it light up, in which channel, and on which side of the split?" src={['ub-difrev', 'ub-meijer', 'ub-eba', 'ub-s2k26', 'ub-fddif']}>
      <div className="mb-3"><Segmented value={mode} onChange={(m) => { setMode(m); setPick(null); setSplit(false); setCh('IgG'); }} options={[{ v: 'read', l: 'Unknown slides' }, { v: 'learn', l: 'Learn and sample' }]} /></div>
      {mode === 'learn' && <Presets label="Disease:" items={DIF_OPT.map((o) => ({ l: o.l, v: o.id }))} on={c.name} onPick={(id) => { setLearn(id); setSplit(false); }} />}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <DarkField pat={pat} split={spl} side={spl ? c.split : 'none'} dim={spl ? 1 : dim} title={`${ch} channel${spl ? ', serum on salt-split skin' : ', biopsy beside a blister'}: ${(spl ? 1 : dim) < 0.2 ? 'almost nothing' : PAT_NAME[pat]}`} />
          <Segmented label="Channel" value={ch} onChange={setCh} options={CHANS.map((v) => ({ v, l: v }))} />
          <Toggle label="Serum on salt-split skin" hint={split && !canSplit ? 'no help in this case: nothing binds to the junction' : 'salt opens the junction in healthy skin; which side does the antibody pick?'} on={split} onChange={setSplit} />
          {mode === 'learn' && <><Segmented label="Where did you punch?" value={site} onChange={setSite} options={[{ v: 'near', l: 'within 1 cm of a blister' }, { v: 'on', l: 'the blister itself' }, { v: 'far', l: 'far away' }]} /><Segmented label="What did you drop it in?" value={med} onChange={setMed} options={[{ v: 'michel', l: 'Michel medium or saline' }, { v: 'formalin', l: 'formalin' }]} /></>}
        </div>
        <div className="min-w-0 space-y-3">
          {mode === 'read' && <Answers options={DIF_OPT} pick={pick} right={c.id} onPick={(id) => { setPick(id); setScore({ ok: score.ok + (id === c.id ? 1 : 0), n: score.n + 1 }); }} />}
          {open && <Verdict tone={mode === 'learn' && dim < 0.2 && c.id !== 'neg' ? 'stop' : 'ok'} title={mode === 'learn' && dim < 0.2 && c.id !== 'neg' ? 'You lost the answer in the sample' : c.name}>{mode === 'learn' && dim < 0.2 && c.id !== 'neg' ? (med === 'formalin' ? 'Formalin destroys the antibodies within minutes. Take a second punch into Michel medium or saline.' : 'In the blister the deposits are eaten away. Punch 4 mm of skin beside it.') : c.why}</Verdict>}
          {open && c.serr && <div className="flex items-center gap-3 text-sm"><Teeth serr={c.serr} /><span>{c.serr === 'u' ? 'High power: teeth like a u, open at the top. Only antibody to type VII collagen does this.' : 'High power: teeth like an n, closed at the top.'}</span></div>}
          <div className="overflow-x-auto rounded-xl border"><table className="w-full text-left text-xs"><thead className="bg-muted/60"><tr><th className="p-1.5">Channel</th><th className="p-1.5">What you see</th></tr></thead><tbody>{CHANS.map((k) => <tr key={k} className={cn('border-t', k === ch && 'bg-primary/10 font-semibold')}><td className="p-1.5">{k}</td><td className="p-1.5">{open || k === ch ? PAT_NAME[c.ch[k]] : 'open this channel'}</td></tr>)}</tbody></table></div>
          {mode === 'read' && <div className="flex items-center justify-between text-sm text-muted-foreground"><span>{score.ok} of {score.n} right</span>{pick && <Button onClick={() => { setI((i + 1) % DIF_ORDER.length); setPick(null); setSplit(false); setCh('IgG'); }}>Next slide</Button>}</div>}
          <Note>Two of three make pemphigoid: itch or blisters that dominate, linear IgG or C3 in the skin, IgG on the roof of split skin. The biopsy finds 88%, the serum test 77%, the BP180 ELISA 70 to 87%.</Note>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 11. bp-care ───────────── */
const BP_SPREAD = ['thighF', 'abdomen', 'groin', 'forearmF', 'shin', 'axilla', 'thighB', 'lowerBack', 'armF', 'chest', 'buttocks', 'calf', 'forearmB', 'upperBack', 'armB', 'neck'];
function BpCare() {
  const [bsa, setBsa] = useState(18); const [kg, setKg] = useState(68); const [grams, setGrams] = useState(40); const [frail, setFrail] = useState(true); const [dm, setDm] = useState(true); const [glip, setGlip] = useState(true); const [help, setHelp] = useState(false); const [opt, setOpt] = useState<BpOpt>('clob');
  const band = bpBand(bsa); const d = bpDoses(kg, grams); const t = BP_TRIAL[opt]; const n = Math.round(clamp((bsa / 50) * BP_SPREAD.length, 1, BP_SPREAD.length)); const marks = Object.fromEntries(BP_SPREAD.slice(0, n).map((r, i) => [r, clamp(0.9 - i * 0.03, 0.4, 1)]));
  const fit: Record<BpOpt, { tone: 'ok' | 'warn'; t: string; b: string }> = {
    clob: { tone: help || band === 'mild' ? 'ok' : 'warn', t: help || band === 'mild' ? 'First choice' : 'Best evidence, but someone has to put it on', b: `Clobetasol 0.05% cream, ${grams} g a day, that is ${d.tubesWeek} tubes of 60 g a week. Whole body except the face, blisters included. ${band === 'mild' ? '10 to 30 g a day tapered over 4 months did as well as 40 g over 12, with 70% less steroid.' : 'Start at 40 g, or at 10 to 30 g, and taper once no new blisters come.'} It thins skin and is absorbed: watch glucose here too.` },
    pred: { tone: frail || dm ? 'warn' : 'ok', t: frail || dm ? 'Works fast, costs most' : 'Reasonable when cream is impossible', b: `Prednisone 0.5 mg/kg a day = ${d.pred} mg. Taper from control. Not 1 mg/kg: in extensive disease that dose had more deaths than cream.${dm ? ' Glucose will climb: plan insulin or tablets on day 1.' : ''}${frail ? ' Frail: falls, infection and fracture decide the outcome.' : ''}` },
    doxy: { tone: band === 'severe' ? 'warn' : 'ok', t: band === 'severe' ? 'Too weak alone for this extent' : 'Safer start by mouth', b: 'Doxycycline 200 mg a day, with a strong steroid cream on the worst spots. It controls fewer patients at 6 weeks and harms half as many in a year. Full glass of water, upright, sun cover.' },
    dup: { tone: 'ok', t: 'Steroid sparing, on label for adults', b: 'Dupilumab 600 mg once, then 300 mg every 2 weeks, with a steroid taper; then alone. No glucose or infection monitoring as with steroid. Look at the eyes.' },
  };
  return (
    <Frame id="bp-care" title="Treat an old person, not only the skin" sub="Extent, frailty and who can apply cream decide. The dots are trial results, not promises." src={['ub-joly02', 'ub-joly09', 'ub-blister', 'ub-adept', 'ub-dupixent', 'ub-s2k26', 'ub-dpp4']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Skin involved" value={bsa} min={1} max={60} unit="%" onChange={setBsa} hint={`${band}: under 10, 10 to 30, over 30% of body surface`} /><Slider label="Weight" value={kg} min={35} max={120} unit=" kg" onChange={setKg} />
          <div className="grid grid-cols-2 gap-2"><Toggle label="Frail" on={frail} onChange={setFrail} /><Toggle label="Diabetes" on={dm} onChange={setDm} /><Toggle label="Takes a gliptin" on={glip} onChange={setGlip} /><Toggle label="Has help for cream" on={help} onChange={setHelp} /></div>
          {glip && <Verdict tone="stop" title="Stop the gliptin today">Odds of pemphigoid were 1.8 with vildagliptin, 1.7 with sitagliptin and 1.6 with linagliptin. Ask the diabetes team for another class.</Verdict>}
          <ToneBar /><BodyMap marks={marks} title={`Pemphigoid over about ${bsa}% of the skin: thighs, belly and folds first`} className="max-w-[250px]" />
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Look at an option" value={opt} onChange={setOpt} options={[{ v: 'clob', l: 'Cream' }, { v: 'doxy', l: 'Doxycycline' }, { v: 'pred', l: 'Prednisone' }, { v: 'dup', l: 'Dupilumab' }]} />
          {opt === 'clob' && <Slider label="Clobetasol a day" value={grams} min={10} max={40} step={5} unit=" g" onChange={setGrams} />}
          <Verdict tone={fit[opt].tone} title={fit[opt].t}>{fit[opt].b}</Verdict>
          <div className="rounded-xl border p-3"><div className="text-sm font-semibold">{t.name}</div><div className="mb-2 text-xs text-muted-foreground">{t.trial}</div>
            <div className="grid gap-3 sm:grid-cols-2"><div><Dots n={t.good} color={GREEN} label={`${t.good} of 100 ${t.goodText}`} /><p className="text-xs"><b>{t.good} of 100</b> {t.goodText}</p></div><div>{t.bad !== null && <Dots n={t.bad} color={RED} label={`${t.bad} of 100 ${t.badText}`} />}<p className="text-xs">{t.bad !== null && <b>{t.bad} of 100 </b>}{t.badText}</p></div></div></div>
          <Note>Trials differ in patients, time point and outcome. Compare the two columns inside one trial, not across trials.</Note>
          <p className="text-sm"><b>Whatever you choose:</b> drain large blisters with a needle and leave the roof on, non-stick dressings, protein, pressure care, and a look at every new pill of the last months.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 12. dh-gluten ───────────── */
function DhGluten() {
  const [dap, setDap] = useState(50); const [stop, setStop] = useState(6); const [diet, setDiet] = useState(false); const [g6, setG6] = useState(false); const [m, setM] = useState(1); const [play, setPlay] = useState(false);
  useTick(play && m < 36, (s) => setM((v) => Math.min(36, v + s * 4)));
  const pts = useMemo(() => dhCurve({ dapsone: dap, stopMonth: stop, diet, g6pd: g6 }), [dap, stop, diet, g6]); const at = pts[clamp(Math.round(m * 4), 0, pts.length - 1)]; const on = dap > 0 && m <= stop && m > 0; const counts = dapsoneCounts(stop);
  const papules = Math.round(at.itch * 2.6);
  const les = useMemo(() => scatter(papules, 6, { x: 20, y: 14, w: 200, h: 96 }, 3, 4.8, 2).flatMap((p, i): Lesion[] => [{ k: 'papule', x: p.x, y: p.y, r: p.r, seed: p.seed }, ...(i % 2 ? [{ k: 'crust' as const, x: p.x, y: p.y, r: p.r * 0.6, seed: p.seed, hue: 'black' as const }] : []), ...(i % 9 === 4 ? [{ k: 'excoriation' as const, x: p.x + 8, y: p.y + 6, r: 16, rot: 25 + i }] : [])]), [papules]);
  const msg = g6 && dap > 0 ? { tone: 'stop' as const, t: 'Do not start: G6PD deficiency', b: 'The hemoglobin drop is far deeper. Use the diet and strong steroid cream, and choose any other drug with a specialist. Methylene blue is off limits too.' }
    : !diet && dap === 0 ? { tone: 'warn' as const, t: 'Nothing changes', b: 'The gut and the skin keep reacting to gluten.' }
    : !diet ? { tone: 'warn' as const, t: on ? 'The itch is gone, the disease is not' : 'Dapsone stopped: the itch is back in days', b: 'Dapsone quiets the neutrophils in the skin. It does nothing for the bowel, iron or lymphoma risk.' }
    : dap === 0 ? { tone: 'info' as const, t: 'Diet alone: right cause, slow relief', b: 'Expect weeks to months for the first relief and about 2 years to clear. Most people need something for the itch until then.' }
    : { tone: 'ok' as const, t: 'Both: relief this week, cure over two years', b: 'Lower dapsone as the diet takes hold. In the label the dose fell after a mean of 8 months and the drug stopped after 29.' };
  return (
    <Frame id="dh-gluten" title="Dapsone is fast, the diet is the treatment" sub="Set both, then move through three years: itch, hemoglobin and gut." src={['ub-dh21', 'ub-dapsone']}>
      <Presets items={[{ l: 'Dapsone only', v: [50, 6, false, false] }, { l: 'Diet only', v: [0, 6, true, false] }, { l: 'Both', v: [75, 24, true, false] }, { l: 'Both, G6PD deficient', v: [75, 24, true, true] }]} onPick={(v) => { setDap(v[0] as number); setStop(v[1] as number); setDiet(v[2] as boolean); setG6(v[3] as boolean); setM(1); setPlay(false); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Dapsone" value={dap} min={0} max={150} step={25} unit=" mg a day" onChange={setDap} hint="adult start 25 to 50 mg; child 0.5 mg/kg a day" /><Slider label="Dapsone stopped at month" value={stop} min={1} max={36} onChange={setStop} />
          <div className="grid grid-cols-2 gap-2"><Toggle label="Strict gluten-free" on={diet} onChange={setDiet} /><Toggle label="G6PD deficient" on={g6} onChange={setG6} /></div>
          <Slider label="Month" value={Math.round(m * 4) / 4} min={0} max={36} step={0.25} onChange={(x) => { setM(x); setPlay(false); }} />
          <Button variant="outline" onClick={() => { if (m >= 36) setM(0); setPlay(!play || m >= 36); }}>{play && m < 36 ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{play && m < 36 ? 'Pause' : 'Run three years'}</Button>
          <ToneBar /><SkinPatch lesions={les} h={124} mm={80} title={`Elbow at month ${m.toFixed(1)}: ${at.itch > 6 ? 'many scratched, grouped papules' : at.itch > 2 ? 'a few papules' : 'almost clear'}`} />
        </div>
        <div className="min-w-0 space-y-3">
          <Plot h={210} x={[0, 36]} y={[0, 10]} xTicks={[0, 6, 12, 18, 24, 30, 36]} yTicks={[0, 5, 10]} xLabel="months" yLabel="itch 0 to 10" title="Itch and gut healing over three years">
            {(sx, sy) => <g fill="none" strokeWidth={2.4}>{dap > 0 && <rect x={sx(0)} y={sy(10)} width={sx(stop) - sx(0)} height={5} fill={AMBER} opacity={0.6} />}<path d={pathOf(pts.map((p) => [p.m, p.itch]), sx, sy)} stroke={RED} /><path d={pathOf(pts.map((p) => [p.m, p.gut / 10]), sx, sy)} stroke={GREEN} strokeDasharray="6 3" /><line x1={sx(m)} x2={sx(m)} y1={sy(0)} y2={sy(10)} stroke="currentColor" strokeDasharray="2 3" />{dap > 0 && counts.map((c) => <circle key={c} cx={sx(c)} cy={sy(10) + 11} r={2.4} fill={BLUE} />)}<g stroke="none" fontSize={9.5}><text x={sx(20)} y={sy(8.2)} fill={RED}>itch</text><text x={sx(28)} y={sy(7)} fill={GREEN}>gut healing</text></g></g>}
          </Plot>
          <p className="text-xs text-muted-foreground"><span style={{ color: AMBER }}>Bar</span>: dapsone taken. <span style={{ color: BLUE }}>Dots</span>: blood counts due, weekly for a month, monthly for six months, then twice a year. Curves are a teaching model.</p>
          <div className="grid grid-cols-3 gap-2"><Stat label="Itch" value={at.itch.toFixed(1)} tone={RED} /><Stat label="Hemoglobin" value={<span>{at.hb.toFixed(1)}<span className="text-xs font-normal"> g/dL</span></span>} tone={at.hb < 11 ? RED : undefined} /><Stat label="Gut healed" value={`${Math.round(at.gut)}%`} tone={GREEN} /></div>
          <Verdict tone={msg.tone} title={msg.t}>{msg.b}</Verdict>
          <p className="text-sm"><b>Blue-gray lips, low oximeter reading, no answer to oxygen:</b> methemoglobin from dapsone. Send co-oximetry, stop the drug, methylene blue IV if severe, but never in G6PD deficiency.</p>
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_UB: Record<string, () => ReactElement> = {
  'wheal-clock': () => <WhealClock />,
  'uas7-lab': () => <UasLab />,
  'trigger-bench': () => <TriggerBench />,
  'swelling-split': () => <SwellingSplit />,
  'epi-dose': () => <EpiDose />,
  'complement-reader': () => <ComplementReader />,
  'dsg-lab': () => <DsgLab />,
  'blister-reader': () => <BlisterReader />,
  'pemphigus-care': () => <PemphigusCare />,
  'dif-lab': () => <DifLab />,
  'bp-care': () => <BpCare />,
  'dh-gluten': () => <DhGluten />,
};
