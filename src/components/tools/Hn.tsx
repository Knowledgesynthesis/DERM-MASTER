/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointer, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Eraser, Eye, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { TONES, blob, clampTone, lesionColor, mix, rng, scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import { Tree, type TreeNode } from './Kit';
import {
  AA_TRIALS, CYCLE_MONTHS, CYCLE_WEEKS, EVENT_MONTH, FEATS, NAIL_RATE, SALT_W, SIGNS, STYLES, aaPlan, aaTrialsFor, bandAdvice, beauDate, clamp, clubbing, crownRisk, injectPlan, minoxidilMg, minoxidilMl, monthsToGrowOut, peak, rankHair, rankNail, salt, saltBand, simulate, weekOf,
  type AaAge, type BandIn, type CrownIn, type CycleIn, type DigitKind, type HairEvent, type HairFeat, type NailSign, type ScalpView, type StyleId,
} from '@/lib/clinical/hn';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 45%)';
const BLUE = 'hsl(212 75% 50%)';
const VIOLET = 'hsl(265 55% 55%)';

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
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}><Txt t={x} /></li>)}</ul>;
const TOPIC_NAME: Record<string, string> = { tinea: 'Tinea', melanoma: 'Melanoma', 'cutaneous-lupus': 'Cutaneous lupus', 'hair-shedding': 'Shedding and thinning', psoriasis: 'Psoriasis' };
/** Text in which [[topic-id]] becomes a link. */
function Txt({ t }: { t: string }) {
  return <>{t.split(/(\[\[[a-z-]+\]\])/g).map((x, i) => { if (!x.startsWith('[[')) return x; const id = x.slice(2, -2); return <Link key={i} to={`/learn/${id}`} className="font-medium text-primary hover:underline">{TOPIC_NAME[id] ?? id}</Link>; })}</>;
}
const useTone = () => clampTone(useProgress((s) => s.tone));
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition hover:border-primary', on && 'border-primary bg-primary text-primary-foreground')}>{children}</button>
);

/* ───────────── 1. hair-cycle ───────────── */
const EVENTS: Record<HairEvent, { l: string; what: string; read: string }> = {
  none: { l: 'Nothing', what: 'Steady state', read: 'Each follicle keeps its own clock, so hairs fall one by one: 50 to 150 a day is normal and the scalp looks the same.' },
  fever: { l: 'High fever', what: 'One big trigger', read: 'The fever pushes a share of growing hairs into rest at once. They hold on for about 3 months, then fall together. The patient has forgotten the fever: ask what happened 2 to 5 months earlier.' },
  birth: { l: 'Childbirth', what: 'Hairs kept in pregnancy let go', read: 'Pregnancy holds hairs in growth, so little falls. After delivery the held hairs move on together. Shedding peaks about 4 months after birth and settles by the first birthday.' },
  ongoing: { l: 'Trigger that stays', what: 'Drug, iron lack, thyroid disease', read: 'Every week a few more hairs are pushed out early. Shedding stays high for as long as the trigger does: this is how chronic telogen effluvium looks.' },
  chemo: { l: 'Chemotherapy', what: 'Growing hairs snap', read: 'Anagen effluvium: the drug hits dividing cells, so growing hairs break within weeks. No 3 month delay. Regrowth starts 1 to 3 months after the last dose.' },
};
const HC: { l: string; v: CycleIn }[] = [
  { l: 'Flu with 104 °F (40 °C)', v: { event: 'fever', size: 20, pattern: false, minox: false, minoxAt: 6 } },
  { l: 'New mother', v: { event: 'birth', size: 25, pattern: false, minox: false, minoxAt: 8 } },
  { l: 'Pattern loss starts minoxidil', v: { event: 'none', size: 20, pattern: true, minox: true, minoxAt: 3 } },
  { l: 'Breast cancer drugs', v: { event: 'chemo', size: 80, pattern: false, minox: false, minoxAt: 12 } },
  { l: 'Fever unmasks thinning', v: { event: 'fever', size: 20, pattern: true, minox: false, minoxAt: 9 } },
];
const PHASE = [{ n: 'Growing (anagen)', c: GREEN }, { n: 'Stopping (catagen)', c: AMBER }, { n: 'Resting (telogen)', c: VIOLET }, { n: 'Empty', c: '#8a8f98' }];

function HairCycle() {
  const T = useTone(); const t = TONES[T];
  const [inp, setInp] = useState<CycleIn>(HC[0].v); const [name, setName] = useState(HC[0].l);
  const [week, setWeek] = useState(weekOf(7)); const [play, setPlay] = useState(false);
  const [pct, setPct] = useState<'2' | '5'>('5'); const [ml, setMl] = useState(1); const [times, setTimes] = useState<'1' | '2'>('2');
  const out = useMemo(() => simulate(inp), [inp]);
  const up = (p: Partial<CycleIn>) => { setInp((v) => ({ ...v, ...p })); setName(''); };
  useEffect(() => {
    if (!play) return; let id = 0, last = 0;
    const tick = (now: number) => { if (!document.hidden && now - last > 110) { last = now; setWeek((w) => (w >= CYCLE_WEEKS ? 0 : w + 1)); } id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
  }, [play]);
  const w = clamp(week, 0, CYCLE_WEEKS); const pk = peak(out.shed); const ev = EVENTS[inp.event]; const g = out.grid[w] ?? out.grid[0]; const month = (w * 7) / 30.44;
  const yMax = Math.max(200, Math.ceil(pk.value / 100) * 100); const counts = [0, 1, 2, 3].map((p) => g.filter((f) => f.ph === p).length);
  const X = (v: number[]): [number, number][] => v.map((y, i) => [(i * 7) / 30.44, y]); const low = Math.min(...out.cover);
  return (
    <Frame id="hair-cycle" title="100 follicles, two years" sub="Add an event and watch the shedding arrive months later." src={['hn-shed26', 'hn-aafp17', 'hn-cycle23', 'hn-aadbirth', 'hn-ldom25']}>
      <Presets items={HC} on={name} onPick={(v, l) => { setInp(v); setName(l); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 320 324" className="h-auto w-full rounded-xl" role="img" aria-label={`One hundred follicles at month ${month.toFixed(1)}`}>
            <title>{`${counts[0]} growing, ${counts[1]} stopping, ${counts[2]} resting, ${counts[3]} empty`}</title>
            <rect width={320} height={324} fill={mix(t.base, '#ffffff', 0.35)} />
            {Array.from({ length: 10 }, (_, r) => <rect key={r} x={0} y={r * 32 + 19} width={320} height={13} fill={t.base} />)}
            {g.map((f, i) => {
              const x = (i % 10) * 32 + 16, y = Math.floor(i / 10) * 32 + 19; const L = 3 + f.len * 14; const sw = 0.7 + f.cal * 1.7; const deep = f.ph === 0 ? 10 : f.ph === 1 ? 7 : 4.5;
              return (
                <g key={i}>
                  <path d={`M${x},${y} v${deep}`} stroke={mix(t.line, '#000000', 0.2)} strokeWidth={4} strokeLinecap="round" opacity={0.45} />
                  {f.ph < 3 && <path d={`M${x},${y + deep - 1} L${x},${y} q2,${-L * 0.6} ${5 + f.len * 3},${-L}`} fill="none" stroke="#1d1310" strokeWidth={sw} strokeLinecap="round" />}
                  <circle cx={x} cy={y + deep} r={f.ph === 0 ? 2.6 : 2.1} fill={PHASE[f.ph].c} stroke="#ffffff" strokeWidth={0.6} />
                </g>
              );
            })}
          </svg>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">{PHASE.map((p, k) => <span key={p.n} className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.c }} />{p.n}: <b className="tabular-nums">{counts[k]}</b></span>)}</div>
          <div className="flex items-end gap-3">
            <Button variant="outline" onClick={() => setPlay((p) => !p)} aria-label={play ? 'Pause' : 'Play'}>{play ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{play ? 'Pause' : 'Play'}</Button>
            <div className="min-w-0 flex-1"><Slider label="Month" value={Number(month.toFixed(1))} min={0} max={CYCLE_MONTHS} step={0.5} onChange={(m) => { setPlay(false); setWeek(weekOf(m)); }} /></div>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label={`Event at month ${EVENT_MONTH}`} value={inp.event} options={(Object.keys(EVENTS) as HairEvent[]).map((v) => ({ v, l: EVENTS[v].l }))} onChange={(event) => up({ event, size: event === 'chemo' ? 80 : inp.size > 40 ? 20 : inp.size })} />
          {inp.event !== 'none' && <Slider label="Share of growing hairs hit" unit="%" value={inp.size} min={5} max={90} step={5} onChange={(size) => up({ size })} />}
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Pattern hair loss" hint="half the follicles shrink" on={inp.pattern} onChange={(pattern) => up({ pattern })} />
            <Toggle label="Minoxidil" hint="longer growth, short rest" on={inp.minox} onChange={(minox) => up({ minox })} />
          </div>
          {inp.minox && <Slider label="Minoxidil starts at month" value={inp.minoxAt} min={0} max={18} onChange={(minoxAt) => up({ minoxAt })} />}
          <Plot h={170} x={[0, CYCLE_MONTHS]} y={[0, yMax]} xTicks={[0, 3, 6, 9, 12, 15, 18, 21, 24]} yTicks={[0, yMax / 2, yMax]} xLabel="Month" yLabel="Hairs shed a day" title="Hairs shed a day over 24 months">
            {(sx, sy) => <g><rect x={sx(0)} width={sx(CYCLE_MONTHS) - sx(0)} y={sy(150)} height={Math.max(0, sy(50) - sy(150))} fill={GREEN} opacity={0.18} />{inp.event !== 'none' && <line x1={sx(EVENT_MONTH)} x2={sx(EVENT_MONTH)} y1={sy(yMax)} y2={sy(0)} stroke={RED} strokeDasharray="4 3" />}{inp.minox && <line x1={sx(inp.minoxAt)} x2={sx(inp.minoxAt)} y1={sy(yMax)} y2={sy(0)} stroke={BLUE} strokeDasharray="4 3" />}<path d={pathOf(X(out.shed), sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2.2} /><circle cx={sx(month)} cy={sy(out.shed[w] ?? 0)} r={4} fill={VIOLET} stroke="#ffffff" /></g>}
          </Plot>
          <p className="text-xs text-muted-foreground">Green band: normal, 50 to 150 a day. {inp.event !== 'none' && 'Red line: the event. '}{inp.minox && 'Blue line: minoxidil starts.'}</p>
          <Plot h={120} x={[0, CYCLE_MONTHS]} y={[0, 160]} xTicks={[0, 6, 12, 18, 24]} yTicks={[0, 50, 100, 150]} xLabel="Month" yLabel="Cover, %" title="Hair cover as a share of the start">
            {(sx, sy) => <g><path d={pathOf(X(out.cover.map((c) => Math.min(160, c))), sx, sy)} fill="none" stroke={GREEN} strokeWidth={2.2} /><circle cx={sx(month)} cy={sy(Math.min(160, out.cover[w] ?? 100))} r={4} fill={GREEN} stroke="#ffffff" /></g>}
          </Plot>
          <div className="grid grid-cols-3 gap-2"><Stat label="Shed a day now" value={Math.round((out.shed[w] ?? 0) / 10) * 10} tone={(out.shed[w] ?? 0) > 150 ? RED : undefined} /><Stat label="Resting now" value={`${Math.round(out.tel[w] ?? 0)}%`} /><Stat label="Lowest cover" value={`${Math.round(low)}%`} /></div>
        </div>
      </div>
      <div className="mt-3 space-y-3">
        <Verdict tone={inp.event === 'chemo' ? 'stop' : inp.event === 'none' && !inp.pattern ? 'ok' : 'info'} title={inp.event === 'none' ? (inp.pattern ? 'Thinning without a shedding story' : ev.what) : `${ev.what}: peak ${Math.max(0, pk.month - EVENT_MONTH).toFixed(1)} months after the event`}>
          {inp.event === 'none' && inp.pattern ? 'Growth phases get shorter and hairs finer with each cycle. More follicles rest at any time, so the brush holds more short, thin hairs. The part widens over years.' : ev.read}
          {inp.pattern && inp.event !== 'none' && ' Pattern loss sits underneath: the shed hairs come back finer, which is why cover does not fully return.'}
          {inp.minox && ' Minoxidil pushes resting hairs out early, so shedding rises for some weeks. Warn the patient, or they will stop just before it works.'}
        </Verdict>
        <details className="rounded-xl border p-3 text-sm"><summary className="cursor-pointer font-medium">How much minoxidil is that?</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-3"><Segmented label="Strength" value={pct} options={[{ v: '2', l: '2%' }, { v: '5', l: '5%' }]} onChange={setPct} /><Slider label="Each application" unit=" mL" value={ml} min={0.5} max={2} step={0.5} onChange={setMl} /><Segmented label="Times a day" value={times} options={[{ v: '1', l: 'Once' }, { v: '2', l: 'Twice' }]} onChange={setTimes} /></div>
          <p className="mt-2">{`${pct}% = ${Number(pct) * 10} mg/mL. ${ml} mL × ${times} = `}<b>{`${minoxidilMg(Number(pct), ml, Number(times))} mg on the scalp a day.`}</b>{` The usual starting tablet for a woman, 1.25 mg, equals ${minoxidilMl(1.25, Number(pct)).toFixed(3)} mL of this solution: one swallowed mouthful by a toddler is a poisoning. Lock it away.`}</p>
        </details>
        <p className="text-xs text-muted-foreground">Teaching model: growth 36, stop 0.5 and rest 3 months, 100,000 hairs. Growth really varies from 2 to 8 years between people.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 2. trichoscope ───────────── */
type Fld = 'normal' | 'aga' | 'aa' | 'tinea' | 'ttm' | 'lpp' | 'fd' | 'traction' | 'nits';
const FIELDS: Record<Fld, { name: string; keys: string[]; next: string }> = {
  normal: { name: 'Normal scalp', keys: ['Units of 1 to 3 hairs of the same width', 'Openings in even spacing'], next: 'On dark skin a brown honeycomb net and tiny white dots (sweat ducts and follicle openings) are normal. They are not scars.' },
  aga: { name: 'Pattern hair loss', keys: ['Shafts of mixed width: 20% or more are thin', 'Many units hold a single hair', 'Faint brown halo around openings'], next: 'Compare the crown with the back of the head, which is spared. Start minoxidil.' },
  aa: { name: 'Alopecia areata', keys: ['Exclamation mark hairs: thin at the skin, wide at the tip', 'Yellow dots: empty, dilated openings', 'Black dots: hairs broken at the surface'], next: 'Active disease. Score with SALT. Black dots and exclamation hairs mean it is still spreading.' },
  tinea: { name: 'Tinea capitis', keys: ['Comma hairs', 'Corkscrew hairs, mostly in tightly coiled hair', 'White scale and broken hairs'], next: 'Scrape or brush for KOH and culture, then an oral antifungal.' },
  ttm: { name: 'Trichotillomania', keys: ['Hairs broken at many different levels', 'V hairs: two hairs snapped at one level', 'Flame hairs: wavy, thin stubs'], next: 'No scale and a negative pull test. Ask kindly what the hands do when bored or stressed.' },
  lpp: { name: 'Lichen planopilaris or frontal fibrosing alopecia', keys: ['Tubes of white scale around the shafts', 'Smooth pale areas without openings'], next: 'Scarring. Take a 4 mm punch from a hair with a scale tube, not from the smooth center.' },
  fd: { name: 'Folliculitis decalvans', keys: ['Tufts of 5 or more hairs from one opening', 'Yellow crust and pustules', 'Smooth scar between the tufts'], next: 'Culture for Staphylococcus aureus, biopsy the edge.' },
  traction: { name: 'Traction alopecia', keys: ['White casts that circle the shaft and slide', 'Fewer and finer hairs, openings still present'], next: 'Casts mean pull is happening now. Change the style this week.' },
  nits: { name: 'Head lice', keys: ['Oval eggs glued to one side of the shaft', 'They do not slide'], next: 'Eggs within about 6 mm of the scalp suggest live lice. Comb through wet hair to find one.' },
};
const FIDS = Object.keys(FIELDS) as Fld[];
function ScopeField({ f, seed, labels }: { f: Fld; seed: number; labels: boolean }) {
  const T = useTone(); const t = TONES[T]; const hair = T < 2 ? '#4a2f1c' : '#17100d'; const W = T > 3 ? mix(t.base, '#ffffff', 0.75) : '#ffffff';
  const { body, marks } = useMemo(() => {
    const R = rng(seed * 131 + FIDS.indexOf(f) * 17 + 5); const out: ReactNode[] = []; const cand: Record<number, [number, number][]> = {}; let key = 0;
    const put = (n: ReactNode) => { out.push(<g key={key++}>{n}</g>); };
    const mark = (n: number, x: number, y: number) => { if (Math.hypot(x - 160, y - 160) < 120) (cand[n] ??= []).push([x, y]); };
    const units = scatter(f === 'fd' ? 9 : f === 'lpp' ? 24 : 30, seed * 7 + 3, { x: 14, y: 14, w: 292, h: 292 }, 8, 9, f === 'fd' ? 44 : 27);
    const long = (x: number, y: number, w: number, a = -0.9 + (R() - 0.5) * 0.5, l = 150) => <path d={`M${x},${y} q${(Math.cos(a) * l * 0.5 + 8).toFixed(1)},${(Math.sin(a) * l * 0.5).toFixed(1)} ${(Math.cos(a) * l).toFixed(1)},${(Math.sin(a) * l).toFixed(1)}`} stroke={hair} strokeWidth={w} fill="none" strokeLinecap="round" />;
    const ydot = (x: number, y: number, r = 5) => <circle cx={x} cy={y} r={r} fill={mix('#d9ad4e', t.base, 0.25)} opacity={0.9} />;
    const bdot = (x: number, y: number) => <circle cx={x} cy={y} r={3} fill="#0d0807" />;
    const scar = (x: number, y: number, r: number, s: number) => <path d={blob(x, y, r, 0.45, s)} fill={mix(t.base, '#fff1ea', 0.6)} opacity={0.95} />;
    if (f === 'lpp') [[118, 178, 44], [212, 120, 36]].forEach(([x, y, r], i) => { put(scar(x, y, r, seed + i)); mark(2, x, y); });
    if (f === 'fd') { put(scar(160, 165, 105, seed)); mark(3, 200, 210); }
    units.forEach((u, i) => {
      const { x, y } = u; const q = R(); const n = 1 + Math.floor(R() * 3);
      if (f === 'normal' || f === 'nits') {
        for (let k = 0; k < n; k++) put(long(x + k * 2.6, y + k, 2.9, undefined, 165)); if (f === 'normal') { mark(1, x, y); if (i % 2) mark(2, x, y); }
        if (f === 'nits' && q < 0.45) { const d = 26 + R() * 24, a = -0.95; const nx = x + Math.cos(a) * d + 7, ny = y + Math.sin(a) * d + 1; put(<g transform={`rotate(-52 ${nx} ${ny})`}><ellipse cx={nx} cy={ny} rx={10} ry={5} fill={q < 0.15 ? '#efe6d6' : '#a9793f'} stroke="#5d3f1c" strokeWidth={1} /><path d={`M${nx + 7},${ny - 3.5} v7`} stroke="#5d3f1c" strokeWidth={1} /></g>); mark(1, nx, ny); if (q < 0.3) mark(2, nx, ny); }
      } else if (f === 'aga') {
        const thin = q < 0.5; if (q < 0.7) put(<circle cx={x} cy={y} r={7} fill={lesionColor(T, 'brown', 0.4)} opacity={0.6} />); if (q > 0.55 && q < 0.7) mark(3, x, y);
        put(long(x, y, thin ? 0.7 + R() * 0.6 : 3, undefined, thin ? 70 + R() * 40 : 165)); if (!thin && q > 0.8) put(long(x + 3, y + 1, 1.4)); if (thin) mark(1, x, y); else if (q < 0.8) mark(2, x, y);
      } else if (f === 'aa') {
        if (q < 0.32) { put(ydot(x, y, 5 + R() * 2)); mark(2, x, y); } else if (q < 0.48) { put(bdot(x, y)); mark(3, x, y); } else if (q < 0.88) {
          const a = -1.1 + (R() - 0.5) * 0.9, l = 24 + R() * 14; const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; const px = -Math.sin(a), py = Math.cos(a);
          put(<polygon points={`${x - px * 0.5},${y - py * 0.5} ${x + px * 0.5},${y + py * 0.5} ${ex + px * 2.6},${ey + py * 2.6} ${ex - px * 2.6},${ey - py * 2.6}`} fill={hair} />); put(<circle cx={x} cy={y} r={1.6} fill={mix(t.base, '#d9ad4e', 0.5)} />); mark(1, (x + ex) / 2, (y + ey) / 2);
        } else put(long(x, y, 0.8, undefined, 34));
      } else if (f === 'tinea') {
        if (q < 0.3) { put(<path d={`M${x},${y} q3,-15 18,-17`} stroke={hair} strokeWidth={3.4} fill="none" strokeLinecap="round" />); mark(1, x + 6, y - 11); }
        else if (q < 0.55) { put(<path d={`M${x},${y} q9,-3 5,-8 t4,-8 t4,-8 t4,-8`} stroke={hair} strokeWidth={2.6} fill="none" strokeLinecap="round" />); mark(2, x + 9, y - 16); }
        else if (q < 0.7) put(bdot(x, y)); else put(long(x, y, 2.9));
        if (R() < 0.7) { const s = blob(x + 8, y + 7, 6 + R() * 7, 0.7, i + 3, 1.4, 7); put(<path d={s} fill={W} opacity={0.8} />); if (i % 3 === 0) mark(3, x + 8, y + 7); }
      } else if (f === 'ttm') {
        const l = 8 + R() * 46; const a = -1 + (R() - 0.5) * 1.2; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l;
        if (q < 0.5) { put(<path d={`M${x},${y} L${X},${Y}`} stroke={hair} strokeWidth={2.9} />); mark(1, X, Y); }
        else if (q < 0.66) { put(<path d={`M${x - 11},${y - 22} L${x},${y} L${x + 11},${y - 22}`} stroke={hair} strokeWidth={2.7} fill="none" />); mark(2, x, y - 8); }
        else if (q < 0.82) { put(<path d={`M${x},${y} q4,-4 0,-8 t1,-8 t1,-6`} stroke={hair} strokeWidth={1.7} fill="none" opacity={0.75} />); mark(3, x, y - 11); }
        else if (q < 0.9) put(bdot(x, y)); else put(long(x, y, 2.9));
      } else if (f === 'lpp') {
        if (Math.hypot(x - 118, y - 178) < 48 || Math.hypot(x - 212, y - 120) < 40) return;
        put(<circle cx={x} cy={y} r={10} fill={lesionColor(T, T > 3 ? 'violet' : 'red', 0.45)} opacity={0.55} />); put(long(x, y, 2.8)); const a = -0.9;
        put(<path d={`M${x},${y} l${Math.cos(a) * 13},${Math.sin(a) * 13}`} stroke={W} strokeWidth={8} strokeLinecap="round" opacity={0.9} />); put(<path d={`M${x},${y} l${Math.cos(a) * 18},${Math.sin(a) * 18}`} stroke={hair} strokeWidth={2.8} />); mark(1, x + 5, y - 7);
      } else if (f === 'fd') {
        put(<circle cx={x} cy={y} r={15} fill={lesionColor(T, T > 3 ? 'violet' : 'red', 0.65)} opacity={0.7} />); for (let k = 0; k < 7; k++) put(long(x + (k - 3) * 1.4, y + (k % 2), 2.7, -1.35 + k * 0.13, 120)); put(<path d={blob(x, y + 3, 9, 0.6, i + 2, 1.3, 8)} fill="#d8b04a" opacity={0.85} />); mark(1, x, y - 12);
        if (i % 2) { put(<g><circle cx={x + 24} cy={y + 14} r={6} fill="#f4ecc0" stroke="#a8842e" /></g>); mark(2, x + 24, y + 14); }
      } else {
        const thin = q < 0.45; put(<circle cx={x} cy={y} r={2.2} fill={mix(t.line, '#000000', 0.3)} />); if (q > 0.85) { mark(2, x, y); return; } put(long(x, y, thin ? 0.9 : 2.6, -0.9, thin ? 60 : 165)); if (thin) mark(2, x, y);
        if (!thin) { const d = 16 + R() * 34; const cx = x + Math.cos(-0.9) * d + 3, cy = y + Math.sin(-0.9) * d; put(<rect x={cx - 9} y={cy - 4.5} width={18} height={9} rx={2.5} fill={W} stroke="#9a9288" strokeWidth={0.7} opacity={0.95} transform={`rotate(-50 ${cx} ${cy})`} />); mark(1, cx, cy); }
      }
    });
    const mk: Record<number, [number, number]> = {};
    Object.entries(cand).forEach(([n, list]) => { const free = list.filter(([x, y]) => Object.values(mk).every(([a, b]) => Math.hypot(a - x, b - y) > 48)); mk[Number(n)] = (free.length ? free : list).reduce((a, b) => (Math.hypot(b[0] - 160, b[1] - 160) < Math.hypot(a[0] - 160, a[1] - 160) ? b : a)); });
    return { body: out, marks: mk };
  }, [f, seed, T, t, hair, W]);
  const uid = `tsc${T}`;
  return (
    <svg viewBox="0 0 320 320" className="mx-auto h-auto w-full max-w-[420px]" role="img" aria-label={labels ? `Dermatoscope view: ${FIELDS[f].name}` : 'Dermatoscope view of a scalp, unnamed'}>
      <title>{labels ? FIELDS[f].name : 'Which disease is this?'}</title>
      <defs>
        <clipPath id={`${uid}c`}><circle cx={160} cy={160} r={150} /></clipPath>
        <pattern id={`${uid}n`} width={14} height={12} patternUnits="userSpaceOnUse"><path d="M0,6 L4,0 H10 L14,6 L10,12 H4Z" fill="none" stroke={mix(t.base, '#000000', 0.45)} strokeWidth={1.1} opacity={0.6} /></pattern>
      </defs>
      <circle cx={160} cy={160} r={157} fill="#15171b" />
      <g clipPath={`url(#${uid}c)`}>
        <rect width={320} height={320} fill={mix(t.base, '#e9a899', T > 3 ? 0.08 : 0.22)} />
        {T > 2 && <rect width={320} height={320} fill={`url(#${uid}n)`} />}
        {T > 2 && f !== 'lpp' && scatter(70, 9, { x: 10, y: 10, w: 300, h: 300 }, 1, 1.4, 22).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#fff6ee" opacity={0.75} />)}
        {body}
      </g>
      {[0, 1, 2, 3, 4, 5, 6].map((k) => <path key={k} d={`M${55 + k * 35},${302 - Math.abs(k - 3) * 11} v-7`} stroke="#ffffff" strokeWidth={1} opacity={0.4} />)}
      {labels && Object.entries(marks).map(([n, [x, y]]) => <g key={n}><circle cx={x} cy={y} r={15} fill="none" stroke="#ffffff" strokeWidth={3.5} /><circle cx={x} cy={y} r={15} fill="none" stroke={BLUE} strokeWidth={2} /><circle cx={x + 15} cy={y - 14} r={9} fill={BLUE} stroke="#ffffff" strokeWidth={1.2} /><text x={x + 15} y={y - 10} fontSize={11} fontWeight={700} textAnchor="middle" fill="#ffffff">{n}</text></g>)}
    </svg>
  );
}
function Trichoscope() {
  const [mode, setMode] = useState<'quiz' | 'atlas'>('atlas'); const [pick, setPick] = useState<Fld>('aa'); const [seed, setSeed] = useState(3); const [ans, setAns] = useState<Fld | null>(null); const [score, setScore] = useState({ ok: 0, n: 0 }); const [labels, setLabels] = useState(true);
  const q = useMemo(() => { const R = rng(seed * 977 + 13); for (let k = 0; k < 4; k++) R(); const f = FIDS[Math.floor(R() * FIDS.length)]; const rest = FIDS.filter((x) => x !== f); const ch: Fld[] = [f]; while (ch.length < 4) { const c = rest.splice(Math.floor(R() * rest.length), 1)[0]; ch.push(c); } const r = Math.floor(R() * 4); return { f, choices: [...ch.slice(r), ...ch.slice(0, r)] }; }, [seed]);
  const f = mode === 'quiz' ? q.f : pick; const open = mode === 'atlas' ? labels : ans !== null; const d = FIELDS[f];
  return (
    <Frame id="trichoscope" title="Down the dermatoscope" sub="Nine scalp patterns, a new field every time. Learn them, then test yourself." src={['hn-tricho15', 'hn-tricho24', 'hn-ped17']}>
      <ToneBar className="mb-3" />
      <Segmented value={mode} options={[{ v: 'atlas', l: 'Learn' }, { v: 'quiz', l: 'Name it' }]} onChange={(m) => { setMode(m); setAns(null); }} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><ScopeField f={f} seed={seed} labels={open} /></div>
        <div className="min-w-0 space-y-3">
          {mode === 'atlas' ? (
            <>
              <div className="flex flex-wrap gap-1.5">{FIDS.map((k) => <Chip key={k} on={pick === k} onClick={() => setPick(k)}>{FIELDS[k].name}</Chip>)}</div>
              <div className="flex gap-2"><Button variant="outline" onClick={() => setSeed((s) => s + 1)}><RotateCcw className="h-4 w-4" /> New field</Button><Button variant="outline" onClick={() => setLabels((v) => !v)}><Eye className="h-4 w-4" /> {labels ? 'Hide' : 'Show'} labels</Button></div>
            </>
          ) : (
            <>
              <div className="text-sm text-muted-foreground">{score.ok} right of {score.n}</div>
              <div className="grid gap-2">{q.choices.map((c) => <button key={c} type="button" disabled={ans !== null} onClick={() => { setAns(c); setScore((s) => ({ ok: s.ok + (c === q.f ? 1 : 0), n: s.n + 1 })); }} className={cn('rounded-xl border p-2.5 text-left text-sm font-medium transition hover:border-primary', ans !== null && c === q.f && 'ring-2 ring-emerald-500', ans === c && c !== q.f && 'ring-2 ring-rose-500')}>{FIELDS[c].name}</button>)}</div>
              {ans !== null && <Button onClick={() => { setSeed((s) => s + 1); setAns(null); }}>Next field</Button>}
            </>
          )}
          {open && <Verdict tone={mode === 'quiz' ? (ans === q.f ? 'ok' : 'warn') : 'info'} title={d.name}><ol className="list-decimal space-y-0.5 pl-5">{d.keys.map((k) => <li key={k}>{k}</li>)}</ol><p className="mt-2">{d.next}</p></Verdict>}
        </div>
      </div>
      <details className="mt-3 rounded-xl border p-3 text-sm"><summary className="cursor-pointer font-medium">No sign is specific: how often each one was seen</summary>
        <div className="mt-2 overflow-x-auto"><table className="w-full min-w-[430px] text-left text-xs"><thead><tr className="border-b"><th className="py-1 pr-2">Sign</th><th className="pr-2">Alopecia areata</th><th className="pr-2">Trichotillomania</th><th>Tinea capitis</th></tr></thead><tbody>
          {[['Black dots', '74%', '100%', '78%'], ['Exclamation mark hairs', '41%', '39%', 'not reported'], ['Broken hairs', '59%', '100%', '100%'], ['Yellow dots', '56%', '11%', 'not reported'], ['Comma hairs', 'none', 'none', '22%'], ['Corkscrew hairs', 'none', 'none', '33%']].map((r) => <tr key={r[0]} className="border-b last:border-0">{r.map((c, i) => <td key={i} className={cn('py-1 pr-2', i === 0 && 'font-medium')}>{c}</td>)}</tr>)}
        </tbody></table></div>
      </details>
    </Frame>
  );
}

/* ───────────── 3. shed-or-thin ───────────── */
const SHED: Record<string, TreeNode> = {
  start: { q: 'What does the patient notice?', help: 'Shedding means more hairs falling. Thinning means less hair to see. Patchy loss is another page.', options: [{ label: 'More hair in the brush, shower and pillow', next: 'timing' }, { label: 'A wider part or a receding hairline, little shedding', next: 'pattern' }, { label: 'Hair that snaps, ends of different lengths', next: 'break' }, { label: 'A child whose hair never grows long', next: 'child' }] },
  timing: { q: 'How fast did it come?', options: [{ label: 'Within weeks of chemotherapy', result: { tone: 'stop', title: 'Anagen effluvium', body: 'Growing hairs broke. Regrowth starts 1 to 3 months after the last dose. For the next course ask about scalp cooling: 50.5% kept their hair against none without it, in women with breast cancer.', src: ['hn-aafp17', 'hn-cool17'] } }, { label: 'Over weeks, all over the scalp', next: 'pull' }, { label: 'For 6 months or longer', next: 'chronic' }] },
  pull: { q: 'Do the pull test. How many hairs come out?', help: 'Hold 50 to 60 hairs near the scalp between thumb and two fingers. Slide firmly to the ends. Repeat in several places. Washing or brushing that day does not matter.', options: [{ label: '0 to 2 hairs', result: { tone: 'ok', title: 'Negative: normal', body: 'Two or fewer is normal in 181 healthy adults. The shedding may be over, or the patient is seeing normal loss after an infrequent wash. Compare the part with an old photograph.', src: ['hn-pull17'] } }, { label: '3 or more, with small white clubs at the root', next: 'trigger' }, { label: 'Many, painless, with crumpled roots, in a small child', result: { tone: 'info', title: 'Loose anagen syndrome', body: 'Age 2 to 7, often fine hair that is seldom cut. The microscope shows growing hairs with a ruffled cuticle and no root sheath. Handle gently. It improves within years.', src: ['hn-ped17'] } }] },
  trigger: { q: 'What happened 2 to 5 months before?', options: [{ label: 'Fever, surgery, birth, crash diet, severe stress', result: { tone: 'ok', title: 'Acute telogen effluvium', body: 'No treatment is needed. Shedding settles in 2 to 6 months; the ponytail needs 6 to 12 months to feel full. Explain that each falling club hair is pushed out by a new one.', src: ['hn-aafp17', 'hn-shed26'] } }, { label: 'A new drug', result: { tone: 'info', title: 'Drug telogen effluvium', body: 'Think of retinoids, valproate (11 to 28%, more at high dose), anticoagulants, beta blockers, stopping an estrogen pill. Change it if you can and look again after 3 months.', src: ['hn-shed26'] } }, { label: 'Nothing comes to mind', next: 'chronic' }] },
  chronic: { q: 'Is the part wider on the crown than on the back of the head?', help: 'Part the hair at both places and compare. Then look at shaft width with the dermatoscope.', options: [{ label: 'Yes, and hairs have mixed widths', next: 'pattern' }, { label: 'No, hair is full but falls', result: { tone: 'info', title: 'Chronic telogen effluvium', body: 'Blood count, TSH, ferritin and metabolic panel. Treat what you find. Replace iron when it is low; benefit without deficiency is not proven. Mostly women aged 30 to 60. It does not lead to baldness.', src: ['hn-shed26'] } }] },
  pattern: { q: 'Who is it?', options: [{ label: 'A man', result: { tone: 'info', title: 'Male pattern hair loss', body: 'Topical minoxidil 5% twice daily, finasteride 1 mg daily, or both. Judge at 6 to 12 months. Ask about mood and sexual function before and during finasteride.', src: ['hn-aafp17', 'hn-propecia', 'hn-emafin'] } }, { label: 'A woman with regular periods or after menopause', result: { tone: 'info', title: 'Female pattern hair loss', body: 'Minoxidil 5% foam, half a capful once daily, or low-dose tablets from 1.25 mg. Spironolactone 25 to 200 mg daily with contraception if she can conceive.', src: ['hn-womfoam', 'hn-ldom25', 'hn-spiro23'] } }, { label: 'A woman or girl with irregular periods, acne or chin hair', result: { tone: 'warn', title: 'Look for androgen excess first', body: 'Total and free testosterone, DHEA-S, 17-hydroxyprogesterone, prolactin and TSH. Polycystic ovary syndrome is taught at obgyn-master.vercel.app. A deep voice or fast course needs imaging.', src: ['hn-teen24'] } }, { label: 'A boy or girl of 13 to 17', result: { tone: 'info', title: 'Pattern hair loss in a teenager', body: 'Common enough: mean age 16 in one clinic series. Minoxidil 5% is the usual start, and it is off-label under 18. In girls with acne or hirsutism test androgens. No drug is approved at this age.', src: ['hn-teen24', 'hn-ldom25'] } }] },
  break: { q: 'Why does it break?', options: [{ label: 'Heat, bleach, relaxer, rough combing', result: { tone: 'info', title: 'Trichorrhexis nodosa', body: 'Nodes like two brushes pushed together. Cut the damaged ends, stop heat above 175 °C (347 °F), condition, detangle from the ends up.', src: ['hn-hairafr19'] } }, { label: 'In a baby boy with floppy tone, seizures, sagging cheeks', result: { tone: 'stop', title: 'Menkes disease until shown otherwise', body: 'Twisted, pale, steely stubble. Copper and ceruloplasmin today (low values are normal in the first weeks, so add plasma catecholamines or ATP7A testing). Copper histidinate was approved in January 2026 and works best when started within 4 weeks of birth.', src: ['hn-menkes26'] } }, { label: 'Short, beaded hairs and rough neck bumps since infancy', result: { tone: 'info', title: 'Monilethrix', body: 'A hair keratin gene fault. Hairs break at the thin points. Gentle care; many improve with age.', src: ['hn-ped17'] } }] },
  child: { q: 'Pull gently and look at the ends.', options: [{ label: 'Hairs slide out painlessly', result: { tone: 'info', title: 'Loose anagen syndrome', body: 'Over half the pulled hairs are loose growing hairs with a ruffled cuticle. Reassure.', src: ['hn-ped17'] } }, { label: 'Hairs are firm, short, with fine tapered ends', result: { tone: 'ok', title: 'Short anagen syndrome', body: 'Growth stops early, so it never needs a cut. Most improve by puberty.', src: ['hn-ped17'] } }, { label: 'Silvery blond hair that stands up and cannot be combed', result: { tone: 'ok', title: 'Uncombable hair', body: 'Shafts are triangular in cross-section. Genes: PADI3, TGM3, TCHH. It lies flat by adolescence.', src: ['hn-uncomb'] } }] },
};
const ShedOrThin = () => <Tree id="shed-or-thin" title="Shedding, thinning or breaking?" sub="Walk the first visit, pull test included." src={['hn-pull17', 'hn-aafp17', 'hn-shed26']} start="start" nodes={SHED} />;

/* ───────────── 4. salt-lab ───────────── */
interface CellP { x: number; y: number }
const VIEWS: { id: ScalpView; name: string }[] = [{ id: 'top', name: 'Top' }, { id: 'back', name: 'Back' }, { id: 'left', name: 'Left side' }, { id: 'right', name: 'Right side' }];
const CELL = 11; const VW = 140, VH = 130;
const inHead = (v: ScalpView, x: number, y: number) => {
  if (v === 'top') return ((x - 70) / 51) ** 2 + ((y - 65) / 59) ** 2 < 1.22;
  if (v === 'back') return ((x - 70) / 53) ** 2 + ((y - 62) / 57) ** 2 < 1.3 && y < 106;
  const q = v === 'left' ? x : VW - x; // left side: face looks to the left
  return ((q - 74) / 57) ** 2 + ((y - 56) / 52) ** 2 < 1.35 && y < 96 && q > (y < 60 ? 18 + (y - 20) * 0.5 : 44) && !(Math.hypot(q - 71, y - 86) < 8);
};
/** Outline of the hair-bearing scalp in each view (side view drawn for the left). */
const HAIR: Record<ScalpView, string> = {
  top: 'M19,65 C19,32 42,6 70,6 C98,6 121,32 121,65 C121,98 98,124 70,124 C42,124 19,98 19,65Z', back: 'M21,82 C6,40 34,5 70,5 C106,5 134,40 119,82 C116,92 112,99 107,103 H33 C28,99 24,92 21,82Z',
  left: 'M26,20 C44,4 74,2 92,10 C132,24 134,72 114,92 H84 L80,72 H60 L58,90 H50 L48,60 C38,50 30,36 26,20Z', right: 'M26,20 C44,4 74,2 92,10 C132,24 134,72 114,92 H84 L80,72 H60 L58,90 H50 L48,60 C38,50 30,36 26,20Z',
};
const CELLS = Object.fromEntries(VIEWS.map((v) => { const a: CellP[] = []; for (let y = 5; y < VH; y += CELL) for (let x = 5; x < VW; x += CELL) if (inHead(v.id, x + CELL / 2, y + CELL / 2)) a.push({ x, y }); return [v.id, a]; })) as Record<ScalpView, CellP[]>;
type Paint = Record<ScalpView, boolean[]>;
const FOCUS: Record<ScalpView, [number, number]> = { top: [55, 50], back: [80, 70], left: [80, 50], right: [70, 55] };
const nearest = (v: ScalpView, n: number, fx = FOCUS[v][0], fy = FOCUS[v][1]) => { const order = CELLS[v].map((c, i) => ({ i, d: Math.hypot(c.x + 5 - fx, c.y + 5 - fy) })).sort((a, b) => a.d - b.d); const s = new Set(order.slice(0, n).map((o) => o.i)); return CELLS[v].map((_, i) => s.has(i)); };
const painted = (top: number, back: number, left: number, right: number): Paint => { const f = (v: ScalpView, p: number) => nearest(v, Math.round((p / 100) * CELLS[v].length)); return { top: f('top', top), back: f('back', back), left: f('left', left), right: f('right', right) }; };
const OPH: Paint = { top: CELLS.top.map(() => false), back: CELLS.back.map((c) => c.y > 62), left: CELLS.left.map((c) => c.y > 50), right: CELLS.right.map((c) => c.y > 50) };
const SP: { l: string; v: { p: Paint; age: AaAge; face: boolean; rapid: boolean } }[] = [
  { l: 'Girl, 6, two patches', v: { p: painted(12, 14, 0, 0), age: 'child', face: false, rapid: false } },
  { l: 'Boy, 15, no brows', v: { p: painted(70, 60, 55, 60), age: 'teen', face: true, rapid: false } },
  { l: 'Band around the edge', v: { p: OPH, age: 'adult', face: false, rapid: true } },
  { l: 'Whole scalp', v: { p: painted(100, 100, 100, 100), age: 'adult', face: true, rapid: false } },
];
function HeadView({ v, cells, onPaint, T }: { v: ScalpView; cells: boolean[]; onPaint: (i: number, to: boolean) => void; T: number }) {
  const t = TONES[T]; const ref = useRef<SVGSVGElement>(null); const mode = useRef<boolean | null>(null); const flip = v === 'right' ? 'translate(140 0) scale(-1 1)' : undefined;
  const at = (e: RPointer) => { const b = ref.current?.getBoundingClientRect(); if (!b || b.width < 1) return -1; const x = ((e.clientX - b.left) / b.width) * VW, y = ((e.clientY - b.top) / b.height) * VH; return CELLS[v].findIndex((c) => x >= c.x && x < c.x + CELL && y >= c.y && y < c.y + CELL); };
  const down = (e: RPointer) => { const i = at(e); if (i < 0) return; mode.current = !cells[i]; onPaint(i, !cells[i]); };
  const move = (e: RPointer) => { if (mode.current === null || !e.buttons) { mode.current = null; return; } const i = at(e); if (i >= 0 && cells[i] !== mode.current) onPaint(i, mode.current); };
  return (
    <svg ref={ref} viewBox={`0 0 ${VW} ${VH}`} className="h-auto w-full cursor-crosshair touch-none select-none rounded-xl bg-muted/50" role="img" aria-label={`${VIEWS.find((q) => q.id === v)?.name} of the scalp, ${cells.filter(Boolean).length} of ${cells.length} squares bald`} onPointerDown={down} onPointerMove={move} onPointerUp={() => { mode.current = null; }} onPointerLeave={() => { mode.current = null; }}>
      <title>{`${VIEWS.find((q) => q.id === v)?.name}: paint the bald areas`}</title>
      <defs><clipPath id={`hnhd-${v}`}><path d={HAIR[v]} transform={flip} /></clipPath></defs>
      <g fill={t.base} stroke={t.line} strokeWidth={1}>
        {v === 'top' && <><path d="M62,8 Q70,-4 78,8Z" /><ellipse cx={18} cy={66} rx={5} ry={10} /><ellipse cx={122} cy={66} rx={5} ry={10} /><ellipse cx={70} cy={65} rx={51} ry={59} /></>}
        {v === 'back' && <><path d="M50,96 V128 H90 V96Z" /><ellipse cx={16} cy={76} rx={5} ry={11} /><ellipse cx={124} cy={76} rx={5} ry={11} /><ellipse cx={70} cy={62} rx={53} ry={57} /></>}
        {(v === 'left' || v === 'right') && <g transform={flip}><path d="M14,46 C10,10 60,0 92,10 C132,24 134,72 112,96 L106,128 H64 L58,112 L30,112 C24,104 26,96 24,88 L14,82 L22,66 C16,60 14,54 14,46Z" /></g>}
      </g>
      <path d={HAIR[v]} transform={flip} fill="#1d1512" />
      <g clipPath={`url(#hnhd-${v})`}>{CELLS[v].map((c, i) => (
        <g key={i}><rect x={c.x} y={c.y} width={CELL + 0.4} height={CELL + 0.4} fill={cells[i] ? mix(t.base, '#ffffff', 0.12) : '#1d1512'} />{cells[i] ? <circle cx={c.x + 5.5} cy={c.y + 5.5} r={0.8} fill={t.line} /> : <path d={`M${c.x + 1},${c.y + 9} q3,-7 9,-8 M${c.x + 4},${c.y + 11} q3,-6 7,-7`} stroke="#6b554b" strokeWidth={0.8} fill="none" />}</g>
      ))}</g>
      {(v === 'left' || v === 'right') && <g transform={flip}><path d="M66,82 C62,70 78,66 80,78 C82,88 74,96 70,96 C66,96 68,88 66,82Z" fill={t.base} stroke={t.line} /></g>}
    </svg>
  );
}
function Dots({ pct, color, label }: { pct: number; color: string; label: string }) {
  const n = Math.round(pct);
  return (
    <div className="min-w-0"><svg viewBox="0 0 104 104" className="h-auto w-full max-w-[150px]" role="img" aria-label={`${label}: ${n} of 100`}><title>{`${label}: ${n} of 100 people reached SALT 20 or less`}</title>{Array.from({ length: 100 }, (_, i) => <circle key={i} cx={7 + (i % 10) * 10} cy={7 + Math.floor(i / 10) * 10} r={3.9} fill={i < n ? color : 'transparent'} stroke={i < n ? color : 'currentColor'} strokeOpacity={i < n ? 1 : 0.3} />)}</svg><div className="text-xs"><b className="text-base tabular-nums">{pct}%</b> {label}</div></div>
  );
}
function SaltLab() {
  const T = useTone(); const [s, setS] = useState(SP[0].v); const [name, setName] = useState(SP[0].l); const [drug, setDrug] = useState('ritle'); const [cm, setCm] = useState(8); const [conc, setConc] = useState<'2.5' | '5' | '10'>('5');
  const pct = Object.fromEntries(VIEWS.map((v) => [v.id, (100 * s.p[v.id].filter(Boolean).length) / CELLS[v.id].length])) as Record<ScalpView, number>;
  const score = salt(pct); const band = saltBand(score); const plan = aaPlan(score, s.age, s.face, s.rapid); const trials = aaTrialsFor(s.age); const tr = trials.find((x) => x.id === drug) ?? trials[0]; const inj = injectPlan(cm, Number(conc));
  const setView = (v: ScalpView, cells: boolean[]) => { setS((o) => ({ ...o, p: { ...o.p, [v]: cells } })); setName(''); };
  const paint = (v: ScalpView, i: number, to: boolean) => { setS((o) => ({ ...o, p: { ...o.p, [v]: o.p[v].map((c, k) => (k === i ? to : c)) } })); setName(''); };
  return (
    <Frame id="salt-lab" title="SALT lab" sub="Paint the bald areas on four views. The score, the severity and the plan follow." src={['hn-salt20', 'hn-aaiga22', 'hn-bad25', 'hn-brave22', 'hn-withdraw24']}>
      <Presets items={SP} on={name} onPick={(v, l) => { setS(v); setName(l); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="grid grid-cols-2 gap-3">
            {VIEWS.map((v) => (
              <div key={v.id} className="min-w-0 space-y-1">
                <HeadView v={v.id} T={T} cells={s.p[v.id]} onPaint={(i, to) => paint(v.id, i, to)} />
                <Slider label={v.name} unit="%" value={Math.round(pct[v.id])} min={0} max={100} onChange={(n) => setView(v.id, nearest(v.id, Math.round((n / 100) * CELLS[v.id].length)))} hint={`counts for ${Math.round(SALT_W[v.id] * 100)}% of the scalp`} />
              </div>
            ))}
          </div>
          <Button variant="outline" className="mt-2" onClick={() => { setS((o) => ({ ...o, p: painted(0, 0, 0, 0) })); setName(''); }}><Eraser className="h-4 w-4" /> Clear</Button>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2"><Stat label="SALT score" value={score.toFixed(1)} tone={band.level > 2 ? RED : band.level === 2 ? AMBER : GREEN} /><Stat label={band.range} value={band.name} /></div>
          <p className="rounded-xl bg-muted/60 p-2 font-mono text-xs">{VIEWS.map((v) => `${Math.round(pct[v.id])} × ${SALT_W[v.id]}`).join(' + ')} = {score.toFixed(1)}</p>
          <svg viewBox="0 0 320 34" className="h-auto w-full" role="img" aria-label={`SALT ${score.toFixed(0)} on a scale of 0 to 100`}><title>{`Severity bands with the score at ${score.toFixed(0)}`}</title>{[[0, 20, GREEN], [20, 50, AMBER], [50, 95, RED], [95, 100, VIOLET]].map(([a, b, c]) => <rect key={String(a)} x={10 + Number(a) * 3} y={12} width={(Number(b) - Number(a)) * 3} height={8} fill={String(c)} opacity={0.75} />)}{[20, 50, 95].map((k) => <text key={k} x={10 + k * 3} y={31} fontSize={9} textAnchor="middle" fill="currentColor">{k}</text>)}<path d={`M${10 + score * 3},12 l-5,-9 h10Z`} fill="currentColor" /></svg>
          <Segmented label="Age" value={s.age} options={[{ v: 'child', l: 'Under 12' }, { v: 'teen', l: '12 to 17' }, { v: 'adult', l: 'Adult' }]} onChange={(age) => { setS((o) => ({ ...o, age })); setName(''); }} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Brows or lashes lost" on={s.face} onChange={(face) => { setS((o) => ({ ...o, face })); setName(''); }} /><Toggle label="Spreading fast" hint="pull test positive all over" on={s.rapid} onChange={(rapid) => { setS((o) => ({ ...o, rapid })); setName(''); }} /></div>
          <Verdict tone={plan.tone} title={plan.title}><Bullets items={plan.steps} /></Verdict>
        </div>
      </div>
      <div className="mt-4 grid gap-4 border-t pt-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-2 font-semibold">What the trials gave: SALT 20 or less</div>
          {trials.length === 0 || !tr ? <p className="text-sm">No JAK inhibitor has a completed approval trial under 12.</p> : (
            <>
              <div className="mb-3 flex flex-wrap gap-1.5">{trials.map((x) => <Chip key={x.id} on={x.id === tr.id} onClick={() => setDrug(x.id)}>{x.drug} {x.dose.replace(' once daily', '').replace(' twice daily', ' ×2')}</Chip>)}</div>
              <div className="grid grid-cols-2 gap-3"><Dots pct={tr.pct} color={GREEN} label={tr.drug} /><Dots pct={tr.pbo} color="#8a8f98" label="placebo" /></div>
              <p className="mt-2 text-sm">{`Week ${tr.wk}, ${tr.who}. About 1 more person in ${Math.max(1, Math.round(100 / Math.max(0.1, tr.pct - tr.pbo)))} gets 80% of the hair back.`} {tr.us ? '' : <b>Not approved in the US for this yet (decision pending, December 2026).</b>}</p>
              <p className="mt-1 text-xs text-muted-foreground">Do not rank drugs across trials: weeks, ages and starting scores differ ({AA_TRIALS.length} arms on file).</p>
            </>
          )}
        </div>
        <div className="min-w-0 space-y-2">
          <div className="font-semibold">If the drug is stopped after success</div>
          <Plot h={160} x={[0, 100]} y={[0, 100]} xTicks={[0, 4, 24, 52, 100]} yTicks={[0, 20, 40, 60, 80, 100]} xLabel="Weeks after the switch at week 52" yLabel="Lost the benefit, %" title="Loss of benefit after stopping baricitinib 4 mg">
            {(sx, sy) => <g><path d={pathOf([[0, 0], [4, 0], [8, 10], [24, 60], [100, 80]], sx, sy)} fill="none" stroke={RED} strokeWidth={2.4} />{[[4, 0], [8, 10], [24, 60], [100, 80]].map(([a, b]) => <circle key={a} cx={sx(a)} cy={sy(b)} r={3.5} fill={RED} />)}<path d={pathOf([[0, 0], [100, 7]], sx, sy)} fill="none" stroke={GREEN} strokeWidth={2.4} /><text x={sx(60)} y={sy(78)} fontSize={10} fill={RED}>switched to placebo</text><text x={sx(60)} y={sy(12)} fontSize={10} fill={GREEN}>stayed on 4 mg</text></g>}
          </Plot>
          <p className="text-sm">80% lost more than 20 SALT points against 7% who stayed on the drug. Most who restarted won it back: 21 of 24.</p>
          <details className="rounded-xl border p-3 text-sm"><summary className="cursor-pointer font-medium">Injection volume for a patch</summary><div className="mt-2 space-y-2"><Slider label="Bald area" unit=" cm²" value={cm} min={1} max={50} onChange={setCm} /><Segmented label="Triamcinolone" value={conc} options={[{ v: '2.5', l: '2.5 mg/mL' }, { v: '5', l: '5 mg/mL' }, { v: '10', l: '10 mg/mL' }]} onChange={setConc} /><p>{`${cm} cm² × 0.1 mL = ${inj.need.toFixed(1)} mL; `}<b>{`give ${inj.ml.toFixed(1)} mL (${inj.mg.toFixed(1)} mg)`}</b>{inj.capped ? `. The 3 mL limit covers ${inj.covered} cm²: do the rest next time.` : '.'} Brows and beard: 2.5 mg/mL, since fat dents and pale spots show there.</p></div></details>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. scar-or-not ───────────── */
const SC: { l: string; v: HairFeat[] }[] = [
  { l: 'Boy, 7, neck nodes', v: ['ostia', 'diffscale', 'blackdots', 'broken', 'node', 'child'] },
  { l: 'Woman, 42, crown', v: ['noostia', 'crown', 'itch', 'broken'] },
  { l: 'Woman, 63, no brows', v: ['noostia', 'band', 'brow', 'scale'] },
  { l: 'Girl, 9, braids', v: ['ostia', 'margin', 'fringe', 'casts', 'relax', 'child'] },
  { l: 'Man, 28, crusts', v: ['noostia', 'pustule', 'tufts', 'crown'] },
  { l: 'Girl, 12, odd patch', v: ['ostia', 'broken', 'odd', 'child'] },
];
function ScalpSketch({ on }: { on: HairFeat[] }) {
  const T = useTone(); const t = TONES[T]; const h = (f: HairFeat) => on.includes(f); const smooth = h('noostia') && !h('ostia');
  const pts = useMemo(() => scatter(120, 5, { x: 4, y: 4, w: 232, h: 150 }, 1, 1.2, 11), []);
  const inPatch = (x: number, y: number) => { const a = Math.atan2(y - 78, x - 120); const w = h('odd') ? 1 + 0.35 * Math.sign(Math.sin(a * 3)) : 1 + 0.05 * Math.sin(a * 5); return Math.hypot((x - 120) / 74, (y - 78) / 46) < w * (h('patchround') || h('odd') ? 0.95 : 1); };
  const scaleC = T > 3 ? mix(t.scale, '#ffffff', 0.4) : '#ffffff';
  const L: Lesion[] = [];
  if (smooth) L.push({ k: 'macule', x: 120, y: 78, r: 46, hue: 'pale', s: 0.55, irr: h('odd') ? 0.6 : 0.25, seed: 4, aspect: 1.5 });
  if (h('diffscale')) L.push({ k: 'plaque', x: 120, y: 78, r: 44, hue: 'red', s: 0.3, irr: 0.3, seed: 8, aspect: 1.5, scale: 'fine' });
  if (h('plug')) L.push({ k: 'ring', x: 120, y: 78, r: 42, hue: 'brown', s: 0.85, irr: 0.2, seed: 4, aspect: 1.45 });
  if (h('boggy')) L.push({ k: 'nodule', x: 92, y: 66, r: 22, hue: 'red', s: 0.45, irr: 0.25, seed: 3, soft: true, aspect: 1.3 }, { k: 'nodule', x: 146, y: 92, r: 19, hue: 'red', s: 0.45, irr: 0.25, seed: 9, soft: true, aspect: 1.4 }, { k: 'pustule', x: 94, y: 62, r: 4 });
  if (h('keloid')) L.push(...[[90, 80, 9], [112, 88, 12], [136, 84, 10], [156, 92, 7], [76, 92, 6]].map(([x, y, r], i): Lesion => ({ k: 'keloid', x, y, r, hue: 'brown', irr: 0.12, seed: i + 2 })));
  if (h('pustule')) L.push(...[[74, 60], [102, 112], [166, 62], [172, 100], [130, 40]].map(([x, y], i): Lesion => ({ k: 'pustule', x, y, r: 4.2, flare: 0.8, seed: i })));
  return (
    <SkinPatch lesions={L} w={240} h={160} mm={60} title={`Scalp patch drawn from ${on.length} findings`}>
      {pts.map((p, i) => {
        const inside = inPatch(p.x, p.y); const edge = !inside && Math.hypot((p.x - 120) / 74, (p.y - 78) / 46) < 1.35; const a = -1 + ((p.seed % 10) - 5) * 0.03; const thin = h('widepart') && i % 2 === 0;
        if (!inside) return (
          <g key={i}>{h('scale') && edge && <circle cx={p.x} cy={p.y} r={4} fill="none" stroke={scaleC} strokeWidth={2} opacity={0.95} />}<path d={`M${p.x},${p.y} q${Math.cos(a) * 9 + 3},${Math.sin(a) * 9} ${Math.cos(a) * 22},${Math.sin(a) * 22}`} stroke="#1a110e" strokeWidth={thin ? 0.6 : 1.5} fill="none" strokeLinecap="round" />{h('casts') && edge && <rect x={p.x + 3} y={p.y - 11} width={7} height={4} rx={1.2} fill={scaleC} transform={`rotate(-52 ${p.x + 6} ${p.y - 9})`} />}{h('tufts') && edge && i % 4 === 0 && [0, 1, 2, 3, 4, 5].map((k) => <path key={k} d={`M${p.x + k * 0.8},${p.y} l${(k - 2.5) * 3.5},-19`} stroke="#1a110e" strokeWidth={1.3} />)}{h('exclaim') && edge && i % 2 === 0 && <polygon points={`${p.x + 6},${p.y + 6} ${p.x + 8.6},${p.y - 5} ${p.x + 12},${p.y - 4.4}`} fill="#1a110e" />}</g>
        );
        return (
          <g key={i}>{!smooth && <circle cx={p.x} cy={p.y} r={h('plug') ? 2.4 : 1} fill={h('plug') ? '#cdb98f' : mix(t.line, '#000000', 0.35)} />}{h('blackdots') && i % 2 === 0 && <circle cx={p.x} cy={p.y} r={1.9} fill="#0c0706" />}{h('broken') && i % 3 !== 0 && <path d={`M${p.x},${p.y} l${2 + (p.seed % 4)},${-3 - (p.seed % 11)}`} stroke="#1a110e" strokeWidth={1.4} />}{h('widepart') && !smooth && <path d={`M${p.x},${p.y} l7,-12`} stroke="#1a110e" strokeWidth={thin ? 0.5 : 1.3} />}</g>
        );
      })}
    </SkinPatch>
  );
}
function ScarOrNot() {
  const [on, setOn] = useState<HairFeat[]>(SC[1].v); const [name, setName] = useState(SC[1].l); const r = rankHair(on).slice(0, 4); const top = r[0]; const label = (f: HairFeat) => FEATS.find((x) => x.id === f)?.l ?? f;
  const flip = (f: HairFeat) => { setName(''); setOn((o) => { const n = o.includes(f) ? o.filter((x) => x !== f) : [...o, f]; return f === 'ostia' ? n.filter((x) => x !== 'noostia') : f === 'noostia' ? n.filter((x) => x !== 'ostia') : n; }); };
  const scar = on.includes('noostia');
  return (
    <Frame id="scar-or-not" title="Scarring or not?" sub="Tick what you see. The sketch and the list change with it." src={['hn-tricho15', 'hn-lppffa22', 'hn-ccca23', 'hn-fd25', 'hn-dcs23', 'hn-akn16', 'hn-traction18']}>
      <Presets items={SC} on={name} onPick={(v, l) => { setOn(v); setName(l); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <ScalpSketch on={on} />
          {(['Look at the scalp', 'Look at the hairs', 'Where', 'Ask and examine'] as const).map((g) => <div key={g}><div className="mb-1 text-xs font-semibold text-muted-foreground">{g}</div><div className="flex flex-wrap gap-1.5">{FEATS.filter((f) => f.g === g).map((f) => <Chip key={f.id} on={on.includes(f.id)} onClick={() => flip(f.id)}>{f.l}</Chip>)}</div></div>)}
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={scar ? 'stop' : on.includes('ostia') ? 'ok' : 'warn'} title={scar ? 'Openings gone: scarring' : on.includes('ostia') ? 'Openings present: hair can return' : 'First question: are the follicle openings still there?'}>{scar ? 'Lost follicles do not come back. The aim is to save the hair at the edge, so biopsy and treat this week, not after a trial of shampoo.' : 'Press the skin flat and look with a dermatoscope. On dark skin tiny white dots are normal sweat ducts; look for hairs or dark points in the openings.'}</Verdict>
          {r.length === 0 ? <p className="text-sm text-muted-foreground">Tick a finding to start the list.</p> : r.map((x, i) => (
            <div key={x.d.id} className={cn('rounded-xl border p-3', i === 0 && 'border-primary bg-primary/5')}>
              <div className="flex items-center justify-between gap-2"><span className="font-semibold">{x.d.name}</span><span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs">{x.d.scar === 'yes' ? 'scars' : x.d.scar === 'late' ? 'scars late' : 'no scar'}</span></div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${clamp((100 * x.score) / Math.max(1, top.score), 4, 100)}%`, background: i === 0 ? VIOLET : '#8a8f98' }} /></div>
              <p className="mt-1 text-xs text-muted-foreground">For: {x.why.map(label).join(', ').toLowerCase()}{x.against.length > 0 && `. Against: ${x.against.map(label).join(', ').toLowerCase()}`}.</p>
              {i === 0 && <div className="mt-2 space-y-1 text-sm"><p><b>Test:</b> {x.d.test}</p><p><b>Then:</b> <Txt t={x.d.act} /></p></div>}
            </div>
          ))}
          <details className="rounded-xl border p-3 text-sm"><summary className="cursor-pointer font-medium">How to take the biopsy</summary><Bullets items={['Choose an active edge that still has hairs, with scale collars or erythema. Never the bare center.', '4 mm punch along the direction of the hairs, down to fat.', 'Two cores if you can: one cut across, one cut lengthwise.', 'Suspected lupus: a third piece for immunofluorescence.', 'Write on the form: site, hair type, styles, duration, "scarring alopecia?".']} /></details>
          <p className="text-xs text-muted-foreground">The order comes from counting typical features, not from a validated score.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. crown-care ───────────── */
const CR: { l: string; v: CrownIn }[] = [
  { l: 'Girl, 8, new tight braids', v: { style: 'braids', feel: 2, weeks: 1, relaxed: false, heat: false, openings: true } },
  { l: 'Weave on relaxed hair', v: { style: 'weave', feel: 1, weeks: 9, relaxed: true, heat: false, openings: true } },
  { l: 'Dancer with a bun', v: { style: 'pony', feel: 1, weeks: 0, relaxed: false, heat: true, openings: true } },
  { l: 'Loose natural hair', v: { style: 'loose', feel: 0, weeks: 0, relaxed: false, heat: false, openings: true } },
];
function HairlineSketch({ i, lvl }: { i: CrownIn; lvl: number }) {
  const T = useTone(); const t = TONES[T]; const loss = clamp(i.openings ? lvl * 3.2 : 34, 0, 34); const st = i.style; const smooth = !i.openings;
  const hl = (d: number) => `M${40 + d * 0.5},${116 + d * 0.2} C${46 + d},${78 - d * 0.4} ${78 + d * 0.5},${64 - d * 0.25} 120,${62 - d * 0.1} C${162 - d * 0.5},${64 - d * 0.25} ${194 - d},${78 - d * 0.4} ${200 - d * 0.5},${116 + d * 0.2}`;
  const rows = st === 'cornrows' || st === 'braids' || st === 'locs' || st === 'weave'; const n = st === 'locs' ? 7 : st === 'weave' ? 6 : 10;
  return (
    <svg viewBox="0 0 240 200" className="mx-auto h-auto w-full max-w-[380px]" role="img" aria-label={`Hairline with ${STYLES[st].name.toLowerCase()}`}>
      <title>{loss > 14 ? 'Hairs lost at both temples, a thin fringe kept at the edge' : 'Hairline full'}</title>
      <path d="M38,118 C30,190 60,240 120,240 C180,240 210,190 202,118 C206,20 34,20 38,118Z" fill={t.base} stroke={t.line} />
      <g fill={t.base} stroke={t.line}><path d="M38,128 C24,120 22,150 36,160Z" /><path d="M202,128 C216,120 218,150 204,160Z" /></g>
      <path d={`${hl(loss)} C212,14 28,14 ${40 + loss * 0.5},${116 + loss * 0.2}Z`} fill="#1a1210" />
      {smooth && <><ellipse cx={58} cy={88} rx={12} ry={17} fill={mix(t.base, '#ffffff', 0.3)} opacity={0.7} transform="rotate(28 58 88)" /><ellipse cx={182} cy={88} rx={12} ry={17} fill={mix(t.base, '#ffffff', 0.3)} opacity={0.7} transform="rotate(-28 182 88)" /></>}
      {loss > 6 && Array.from({ length: 26 }, (_, k) => { const s = k < 13 ? 1 : -1; const q = (k % 13) / 12; const x0 = 41 + q * 44, y0 = 114 - q * 47; const x = s > 0 ? x0 : 240 - x0; return <path key={k} d={`M${x},${y0} q${s * 3},-5 ${s * 7},-5`} stroke="#1a1210" strokeWidth={0.8} fill="none" />; })}
      {rows && Array.from({ length: n }, (_, k) => { const q = (k + 0.5) / n; const a = Math.PI * (1 - q); const x1 = 120 + Math.cos(a) * (76 - loss * 0.45), y1 = 112 - Math.sin(a) * (48 + loss * 0.1); const x2 = 120 + Math.cos(a) * 36, y2 = 44 - Math.sin(a) * 4; return <g key={k}><path d={`M${x1},${y1} Q${(x1 + x2) / 2},${(y1 + y2) / 2 - 8} ${x2},${y2}`} stroke="#5a463c" strokeWidth={st === 'locs' ? 7 : 4} strokeDasharray={st === 'locs' ? undefined : '4 1.6'} fill="none" strokeLinecap="round" />{i.feel === 3 && <circle cx={x1} cy={y1 + 3} r={2.8} fill="#f4ecc0" stroke={lesionColor(T, 'red', 0.9)} strokeWidth={1.4} />}</g>; })}
      {st === 'pony' && <><ellipse cx={120} cy={24} rx={26} ry={15} fill="#1a1210" stroke="#5a463c" strokeWidth={2} />{[-60, -36, -12, 12, 36, 60].map((d) => <path key={d} d={`M${120 + d},${72 + Math.abs(d) * 0.35} Q${120 + d * 0.7},44 ${120 + d * 0.25},34`} stroke="#5a463c" strokeWidth={1.4} fill="none" />)}</>}
      {st === 'scarf' && <path d="M34,104 C44,60 196,60 206,104 C212,4 28,4 34,104Z" fill="hsl(200 45% 45%)" stroke="hsl(200 45% 30%)" strokeWidth={2} opacity={0.93} />}
      {st === 'loose' && [46, 62, 84, 120, 156, 178, 194].map((x) => <circle key={x} cx={x} cy={66 - Math.sin(((x - 40) / 160) * Math.PI) * 26} r={19} fill="#1a1210" stroke="#463730" strokeWidth={1.4} />)}
      {i.feel > 0 && st !== 'loose' && [[50, 88, -1], [190, 88, 1]].map(([x, y, d]) => <g key={x} stroke={i.feel > 1 ? RED : AMBER} strokeWidth={1.6 + i.feel} fill="none"><path d={`M${x},${y} l${-d * 20},${-24}`} /><path d={`M${x - d * 20},${y - 24} l${d * 9},1 M${x - d * 20},${y - 24} l${d * 1},9`} /></g>)}
    </svg>
  );
}
function CrownCare() {
  const [i, setI] = useState<CrownIn>(CR[0].v); const [name, setName] = useState(CR[0].l); const up = (p: Partial<CrownIn>) => { setI((o) => ({ ...o, ...p })); setName(''); }; const r = crownRisk(i);
  return (
    <Frame id="crown-care" title="Styles, pull and the hairline" sub="Culture and joy belong to hair. The aim is the same style with less pull." src={['hn-trac08', 'hn-traction18', 'hn-aadstyle', 'hn-hairafr19']}>
      <Presets items={CR} on={name} onPick={(v, l) => { setI(v); setName(l); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <HairlineSketch i={i} lvl={r.lvl} />
          <div className="flex flex-wrap gap-1.5">{(Object.keys(STYLES) as StyleId[]).map((k) => <Chip key={k} on={i.style === k} onClick={() => up({ style: k })}>{STYLES[k].name}</Chip>)}</div>
          <Segmented label="How does it feel on day one?" value={String(i.feel) as '0' | '1' | '2' | '3'} options={[{ v: '0', l: 'Comfortable' }, { v: '1', l: 'Tight' }, { v: '2', l: 'Painful' }, { v: '3', l: 'Bumps, crusts' }]} onChange={(v) => up({ feel: Number(v) })} />
          <Slider label="Weeks the style has been in" value={i.weeks} min={0} max={16} onChange={(weeks) => up({ weeks })} />
          <div className="grid gap-2 sm:grid-cols-3"><Toggle label="Relaxed hair" on={i.relaxed} onChange={(relaxed) => up({ relaxed })} /><Toggle label="Heat most days" on={i.heat} onChange={(heat) => up({ heat })} /><Toggle label="Openings seen" hint="at the thin edge" on={i.openings} onChange={(openings) => up({ openings })} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={r.tone} title={r.title}>{i.openings ? (r.lvl > 1 ? 'Hair lost at this stage grows back once the pull stops.' : 'Keep looking at the edge once a month.') : 'Release the pull to save the rest, biopsy if unsure, and offer minoxidil or a hair transplant opinion.'}</Verdict>
          <div><div className="mb-1 text-sm font-semibold">Why</div><Bullets items={r.why} /></div>
          <div><div className="mb-1 text-sm font-semibold">Change this first</div><Bullets items={r.change} /></div>
          <div className="rounded-xl border p-3 text-sm"><div className="font-semibold">Words for the visit</div><p className="mt-1">"Tell me how you care for your hair and what you enjoy wearing." Then: "Does it ever hurt when it is done?" Pain on the day is the best warning you will get, though 19% of people with traction loss had no symptoms.</p></div>
          <p className="text-xs text-muted-foreground">An ordered teaching scale built from published risk factors, not a validated score.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── nail drawing, 200 x 230 ───────────── */
const PLATE = 'M56,62 C56,36 144,36 144,62 L144,142 C144,160 122,168 100,168 C78,168 56,160 56,142 Z';
const bedColor = (T: number) => mix(TONES[T].base, '#ee9d92', T > 3 ? 0.38 : 0.5);
/** A fingertip from above. The fold is at y = 168 in the middle, the free edge near y = 42. */
function NailTop({ T, id, title, children, under, className, bed, shape }: { T: number; id: string; title: string; children?: ReactNode; under?: ReactNode; className?: string; bed?: string; shape?: ReactNode }) {
  const t = TONES[T];
  return (
    <svg viewBox="0 0 200 230" className={cn('mx-auto h-auto w-full max-w-[270px]', className)} role="img" aria-label={title}>
      <title>{title}</title>
      <defs><clipPath id={id}><path d={PLATE} /></clipPath><linearGradient id={`${id}g`} x1="0" x2="1"><stop offset="0" stopColor="#000000" stopOpacity="0.22" /><stop offset="0.25" stopColor="#ffffff" stopOpacity="0.3" /><stop offset="0.6" stopColor="#ffffff" stopOpacity="0.05" /><stop offset="1" stopColor="#000000" stopOpacity="0.22" /></linearGradient></defs>
      <path d="M36,230 V94 C36,34 62,14 100,14 C138,14 164,34 164,94 V230 Z" fill={t.base} stroke={t.line} strokeWidth={1} />
      {[186, 196, 207].map((y) => <path key={y} d={`M52,${y} q48,9 96,0`} stroke={t.line} strokeWidth={0.8} fill="none" opacity={0.6} />)}
      {under}
      <path d={PLATE} fill={bed ?? bedColor(T)} />
      <g clipPath={`url(#${id})`}>
        <ellipse cx={100} cy={170} rx={30} ry={20} fill={mix(bedColor(T), '#ffffff', 0.5)} />
        <path d="M50,34 H150 V54 Q100,40 50,54Z" fill="#f4efe6" opacity={0.95} />
        {children}
        <path d={PLATE} fill={`url(#${id}g)`} />
      </g>
      <path d={PLATE} fill="none" stroke={mix(t.line, '#000000', 0.1)} strokeWidth={1.2} />
      <path d="M54,140 C54,164 78,173 100,173 C122,173 146,164 146,140" fill="none" stroke={mix(t.base, '#ffffff', 0.35)} strokeWidth={3} />
      {shape}
    </svg>
  );
}

/* ───────────── 7. nail-lab ───────────── */
const NL: { l: string; v: { s: NailSign[]; a: number; r: number } }[] = [
  { l: 'Psoriasis', v: { s: ['pits', 'oil', 'lift', 'thick'], a: 160, r: 0.9 } },
  { l: 'Lichen planus', v: { s: ['ridge', 'pteryg'], a: 160, r: 0.9 } },
  { l: 'Cough, weight loss', v: { s: [], a: 195, r: 1.1 } },
  { l: 'Toddler, spoons', v: { s: ['spoon'], a: 160, r: 0.9 } },
  { l: 'Cirrhosis', v: { s: ['terry'], a: 185, r: 1.02 } },
  { l: 'Fever and murmur', v: { s: ['splinter'], a: 178, r: 0.98 } },
  { l: 'Pain in the cold', v: { s: ['spot'], a: 160, r: 0.9 } },
];
function NailSigns({ on, T, part }: { on: NailSign[]; T: number; part: 'under' | 'plate' | 'shape' }) {
  const t = TONES[T]; const h = (s: NailSign) => on.includes(s); const bed = bedColor(T); const pits = useMemo(() => scatter(22, 6, { x: 62, y: 62, w: 76, h: 92 }, 1.5, 2.8, 5), []);
  if (part === 'under') return <>{h('foldswell') && <path d="M44,132 C40,180 76,196 100,196 C124,196 160,180 156,132 C150,160 128,172 100,172 C72,172 50,160 44,132Z" fill={lesionColor(T, T > 3 ? 'violet' : 'red', 0.7)} />}{h('foldpig') && <path d="M86,168 q14,6 28,0 l5,24 q-19,9 -38,0Z" fill="#2c1a14" opacity={0.85} />}</>;
  if (part === 'shape') return (
    <>
      {h('foldswell') && <ellipse cx={70} cy={176} rx={12} ry={6} fill="#f2e9b8" opacity={0.9} transform="rotate(24 70 176)" />}
      {h('thick') && <path d="M58,50 C70,24 130,24 142,50 C126,38 74,38 58,50Z" fill="#cdb78a" stroke="#8a7444" />}
      {h('pteryg') && <path d="M82,172 C88,140 94,108 100,84 C106,108 112,140 118,172Z" fill={t.base} stroke={t.line} strokeWidth={0.8} />}
      {h('spoon') && <><ellipse cx={100} cy={102} rx={30} ry={42} fill="#000000" opacity={0.18} /><path d="M70,106 q30,34 60,0" stroke="#ffffff" strokeWidth={3} fill="none" opacity={0.65} /><path d="M56,60 q-6,40 0,84 M144,60 q6,40 0,84" stroke="#ffffff" strokeWidth={3.4} fill="none" opacity={0.8} /></>}
      {h('pincer') && <><path d="M56,58 C74,64 76,100 60,142 L50,142 V54Z" fill={mix(t.base, '#000000', 0.12)} /><path d="M144,58 C126,64 124,100 140,142 L150,142 V54Z" fill={mix(t.base, '#000000', 0.12)} /></>}
    </>
  );
  return (
    <>
      {h('yellow') && <rect x={50} y={30} width={100} height={140} fill="#d9bd55" opacity={0.85} />}
      {h('terry') && <><rect x={50} y={64} width={100} height={110} fill="#f5f1ec" opacity={0.95} /><path d="M50,52 Q100,38 150,52 V66 Q100,54 50,66Z" fill={mix(bed, '#6b2f2a', 0.45)} /></>}
      {h('half') && <><rect x={50} y={106} width={100} height={68} fill="#f5f1ec" opacity={0.95} /><path d="M50,54 Q100,40 150,54 V106 H50Z" fill="#8a5038" opacity={0.8} /></>}
      {h('muehrcke') && [78, 118].map((y) => <rect key={y} x={50} y={y} width={100} height={11} fill="#ffffff" opacity={0.75} />)}
      {h('mees') && <path d="M50,96 q50,-8 100,0 v9 q-50,-8 -100,0Z" fill="#ffffff" opacity={0.95} />}
      {h('lift') && <><path d="M50,34 H150 V76 C132,96 124,70 106,88 C90,102 76,74 50,88Z" fill="#efe6d2" opacity={0.96} /><path d="M150,76 C132,96 124,70 106,88 C90,102 76,74 50,88" fill="none" stroke={h('oil') ? '#c2703f' : 'none'} strokeWidth={5} opacity={0.8} /></>}
      {h('oil') && <path d={blob(118, 118, 15, 0.3, 5, 1.2)} fill={T > 3 ? '#a65f2e' : '#dd8f5a'} opacity={0.9} stroke="#b5622f" strokeWidth={1} />}
      {h('crumb') && [64, 84, 108, 126].map((x, i) => <path key={x} d={`M${x},34 L${x + 13},34 L${x + 8},${92 + (i % 2) * 22} Z`} fill="#c7a03a" opacity={0.9} />)}
      {h('rough') && Array.from({ length: 24 }, (_, i) => <path key={i} d={`M${55 + i * 3.9},38 V170`} stroke={i % 2 ? '#7a6a5c' : '#ffffff'} strokeWidth={1} strokeDasharray={`${2 + (i % 3)} 2`} opacity={0.6} />)}
      {h('ridge') && <>{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${62 + i * 9.5},38 V168`} stroke="#6d4a40" strokeWidth={1.5} opacity={0.5} />)}<path d="M112,34 L108,92 L105,34Z" fill={bed} stroke="#6d4a40" strokeWidth={1} /></>}
      {h('groove') && <><path d="M50,112 q50,14 100,0 v7 q-50,14 -100,0Z" fill="#000000" opacity={0.32} /><path d="M50,121 q50,14 100,0" stroke="#ffffff" strokeWidth={1.8} fill="none" opacity={0.8} /></>}
      {h('shed') && <><path d="M50,126 q50,14 100,0 v14 q-50,14 -100,0Z" fill={mix(bed, '#a33a35', 0.55)} /><path d="M50,126 q50,14 100,0" stroke="#fff8ee" strokeWidth={4} fill="none" /></>}
      {h('splinter') && [[78, 60], [94, 54], [118, 58], [86, 110], [112, 118]].map(([x, y]) => <path key={x} d={`M${x},${y} v17`} stroke="#6e1420" strokeWidth={1.9} strokeLinecap="round" />)}
      {h('band') && <path d="M91,32 H109 L112,172 H88Z" fill="#33201a" opacity={0.85} />}
      {h('blood') && <path d={blob(98, 110, 25, 0.25, 8, 1.1)} fill="#34101f" opacity={0.92} />}
      {h('spot') && <><circle cx={92} cy={126} r={9} fill="#5a3f8c" opacity={0.7} /><path d="M92,116 V44" stroke="#a63446" strokeWidth={2.4} opacity={0.55} /></>}
      {h('pits') && pits.map((p, i) => <g key={i}><circle cx={p.x} cy={p.y} r={p.r} fill="#3b2620" opacity={0.55} /><circle cx={p.x + 0.6} cy={p.y + 0.7} r={p.r * 0.6} fill="#ffffff" opacity={0.35} /></g>)}
    </>
  );
}
function SideProfile({ a, r, T }: { a: number; r: number; T: number }) {
  const t = TONES[T]; const fx = 150, fy = 56, jx = 96, D = 50; const slope = clamp(20 - (a - 160) * 0.6, -4, 24); const jy = fy - Math.tan((slope * Math.PI) / 180) * (fx - jx); const rad = ((slope + a - 180) * Math.PI) / 180;
  const at = (l: number, bow = 0) => `${(fx + Math.cos(rad) * l + Math.sin(rad) * bow).toFixed(1)},${(fy + Math.sin(rad) * l - Math.cos(rad) * bow).toFixed(1)}`; const ex = fx + Math.cos(rad) * 70, ey = fy + Math.sin(rad) * 70; const bot = fy + r * D, jb = jy + D; const bow = a > 180 ? 13 : 6; const plate = `M${fx},${fy} Q${at(36, bow)} ${at(70)}`;
  return (
    <svg viewBox="0 0 260 142" className="mx-auto h-auto w-full max-w-[380px]" role="img" aria-label={`Finger from the side, profile angle ${a} degrees`}>
      <title>{`Side view: angle ${a} degrees, depth ratio ${r.toFixed(2)}`}</title>
      <path d={`M0,${jy + 1} Q${jx * 0.6},${jy + 3} ${jx},${jy} L${fx},${fy} Q${at(36, bow)} ${ex},${ey} C${ex + 14},${ey + 12} ${ex + 8},${bot - 4} ${fx + 32},${bot + 1} Q${fx + 10},${bot + 3} ${fx},${bot} Q${jx + 22},${jb + 1} ${jx},${jb} Q${jx * 0.6},${jb + 1} 0,${jb + 4}Z`} fill={t.base} stroke={t.line} strokeWidth={1.2} />
      <path d={plate} stroke={bedColor(T)} strokeWidth={5} fill="none" strokeLinecap="round" /><path d={plate} stroke="#ffffff" strokeWidth={1.4} fill="none" opacity={0.85} transform="translate(0 -2.5)" />
      <line x1={jx} y1={jy} x2={fx} y2={fy} stroke={BLUE} strokeWidth={2} strokeDasharray="4 3" /><path d={`M${fx},${fy} L${at(62)}`} stroke={BLUE} strokeWidth={2} strokeDasharray="4 3" /><text x={fx} y={fy - 22} fontSize={13} fontWeight={700} textAnchor="middle" fill={BLUE}>{a}°</text>
      <line x1={fx} x2={fx} y1={fy + 2} y2={bot} stroke={RED} strokeWidth={1.8} /><line x1={jx} x2={jx} y1={jy + 2} y2={jb} stroke={AMBER} strokeWidth={1.8} /><text x={fx + 6} y={136} fontSize={11} fill={RED}>at the nail fold</text><text x={jx} y={136} fontSize={11} textAnchor="end" fill={AMBER}>at the end joint</text>
    </svg>
  );
}
function NailLab() {
  const T = useTone(); const [s, setS] = useState(NL[0].v); const [name, setName] = useState(NL[0].l); const [last, setLast] = useState<NailSign>('oil');
  const r = rankNail(s.s).slice(0, 3); const club = clubbing(s.a, s.r); const groups = ['Surface', 'Plate and bed', 'White', 'Dark and colored', 'Folds and shape'] as const;
  const flip = (k: NailSign) => { setName(''); setLast(k); setS((o) => ({ ...o, s: o.s.includes(k) ? o.s.filter((x) => x !== k) : [...o.s, k] })); };
  const shown = s.s.includes(last) ? last : s.s[s.s.length - 1];
  return (
    <Frame id="nail-lab" title="Build a nail" sub="Add signs to the drawing. Read the name, the likely causes and the next test." src={['hn-nail25', 'hn-nail04', 'hn-nail12', 'hn-club02', 'hn-club25']}>
      <Presets items={NL} on={name} onPick={(v, l) => { setS(v); setName(l); if (v.s.length) setLast(v.s[v.s.length - 1]); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <NailTop T={T} id="hnnl" title={s.s.length ? `Nail with ${s.s.map((x) => SIGNS[x].name.toLowerCase()).join(', ')}` : 'Healthy nail'} under={<NailSigns on={s.s} T={T} part="under" />} shape={<NailSigns on={s.s} T={T} part="shape" />}><NailSigns on={s.s} T={T} part="plate" /></NailTop>
          {groups.map((g) => <div key={g}><div className="mb-1 text-xs font-semibold text-muted-foreground">{g}</div><div className="flex flex-wrap gap-1.5">{(Object.keys(SIGNS) as NailSign[]).filter((k) => SIGNS[k].g === g).map((k) => <Chip key={k} on={s.s.includes(k)} onClick={() => flip(k)}>{SIGNS[k].name}</Chip>)}</div></div>)}
          <Button variant="outline" onClick={() => { setS({ s: [], a: 160, r: 0.9 }); setName(''); }}><Eraser className="h-4 w-4" /> Healthy nail</Button>
        </div>
        <div className="min-w-0 space-y-3">
          {shown && <Verdict tone="info" title={SIGNS[shown].name}>{SIGNS[shown].def}</Verdict>}
          {r.map((x, i) => <div key={x.d.id} className={cn('rounded-xl border p-3 text-sm', i === 0 && 'border-primary bg-primary/5')}><div className="font-semibold">{x.d.name}</div><p className="text-xs text-muted-foreground">Fits: {x.why.map((k) => SIGNS[k].name.toLowerCase()).join(', ')}</p><p className="mt-1"><b>Next:</b> {x.d.test}</p>{i === 0 && <p className="mt-1"><b>Then:</b> <Txt t={x.d.act} /></p>}</div>)}
          {r.length === 0 && <p className="text-sm text-muted-foreground">No surface or color sign chosen. A healthy plate is smooth, see-through and pink to brown-pink over the bed, with a pale half-moon at the base.</p>}
          <div className="rounded-xl border p-3">
            <div className="mb-1 font-semibold">Side view: is it clubbed?</div>
            <SideProfile a={s.a} r={s.r} T={T} />
            <div className="grid gap-3 sm:grid-cols-2"><Slider label="Profile angle (Lovibond)" unit="°" value={s.a} min={150} max={205} onChange={(a) => { setS((o) => ({ ...o, a })); setName(''); }} hint="normal about 160" /><Slider label="Depth ratio" value={s.r} min={0.8} max={1.3} step={0.01} onChange={(v) => { setS((o) => ({ ...o, r: v })); setName(''); }} hint="depth at the fold ÷ depth at the end joint" /></div>
            <div className="mt-2"><Verdict tone={club.tone} title={club.title}>{club.tone === 'stop' ? 'New, both hands, no symptoms: chest CT first. About 95% have a cause, mostly lung cancer or chronic lung disease. In a child think of cystic fibrosis, cyanotic heart disease, inflammatory bowel disease and celiac disease. One hand only: look for a vascular cause.' : club.tone === 'warn' ? 'Put two matching nails back to back: a lost diamond window (Schamroth sign) supports clubbing.' : 'Angle 180° or less and ratio 1.0 or less.'}</Verdict></div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. beau-dater ───────────── */
const BD: { l: string; v: { k: DigitKind; mm: number; two: boolean; gap: number } }[] = [
  { l: 'Girl, 4, after hand, foot and mouth disease', v: { k: 'finger', mm: 4, two: false, gap: 3 } },
  { l: 'Great toe, 5 mm', v: { k: 'toe', mm: 5, two: false, gap: 2 } },
  { l: 'Chemotherapy cycles', v: { k: 'finger', mm: 3, two: true, gap: 2.4 } },
];
function BeauDater() {
  const T = useTone(); const [s, setS] = useState(BD[0].v); const [name, setName] = useState(BD[0].l); const ref = useRef<HTMLDivElement>(null); const drag = useRef(false);
  const len = s.k === 'finger' ? 13 : 18; const mm = clamp(s.mm, 0, len); const px = (m: number) => 168 - (m / len) * 122; const d = beauDate(mm, s.k); const gap = clamp(s.gap, 0.5, len); const second = mm + gap; const rate = NAIL_RATE[s.k];
  const when = (w: number) => new Date(Date.now() - w * 7 * 864e5).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  const up = (p: Partial<typeof s>) => { setS((o) => ({ ...o, ...p })); setName(''); };
  const move = (e: RPointer) => { const b = ref.current?.getBoundingClientRect(); if (!drag.current || !b || b.height < 1) return; const y = ((e.clientY - b.top) / b.height) * 230; up({ mm: Number(clamp(((168 - y) / 122) * len, 0, len).toFixed(1)) }); };
  const line = (m: number, c: string) => <g key={c}><path d={`M50,${px(m) - 5} q50,11 100,0 v6 q-50,11 -100,0Z`} fill="#000000" opacity={0.38} /><path d={`M50,${px(m) + 2} q50,11 100,0`} stroke="#ffffff" strokeWidth={1.8} fill="none" opacity={0.85} /></g>;
  return (
    <Frame id="beau-dater" title="Date the groove" sub="The nail keeps a diary. Measure from the fold and read the week." src={['hn-growth10', 'hn-beaucmaj', 'hn-pednail', 'hn-nail12']}>
      <Presets items={BD} on={name} onPick={(v, l) => { setS(v); setName(l); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <div ref={ref} className="mx-auto max-w-[270px] cursor-ns-resize touch-none select-none" onPointerDown={(e) => { drag.current = true; move(e); }} onPointerMove={move} onPointerUp={() => { drag.current = false; }} onPointerLeave={() => { drag.current = false; }}>
            <NailTop T={T} id="hnbd" title={`Groove ${mm} mm from the nail fold`} shape={<g><line x1={172} x2={172} y1={168} y2={px(mm)} stroke={BLUE} strokeWidth={2.5} /><path d={`M167,168 h10 M167,${px(mm)} h10`} stroke={BLUE} strokeWidth={2.5} /><text x={192} y={(168 + px(mm)) / 2 + 4} fontSize={11} fontWeight={700} textAnchor="middle" fill={BLUE}>{mm}</text>{Array.from({ length: Math.floor(len / rate) + 1 }, (_, k) => <g key={k}><line x1={50} x2={56} y1={px(k * rate)} y2={px(k * rate)} stroke={VIOLET} strokeWidth={1.8} /><text x={32} y={px(k * rate) + 3} fontSize={9} textAnchor="end" fill={VIOLET}>{k} mo</text></g>)}</g>}>
              {line(mm, 'a')}{s.two && second <= len && line(second, 'b')}
            </NailTop>
          </div>
          <p className="mt-1 text-center text-xs text-muted-foreground">Drag the groove. Violet marks: months of growth.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented value={s.k} options={[{ v: 'finger', l: 'Fingernail' }, { v: 'toe', l: 'Toenail' }]} onChange={(k) => up({ k, mm: Math.min(s.mm, k === 'finger' ? 13 : 18) })} label="Which nail?" />
          <Slider label="Fold to groove" unit=" mm" value={mm} min={0} max={len} step={0.1} onChange={(v) => up({ mm: v })} />
          <Toggle label="A second groove" on={s.two} onChange={(two) => up({ two })} />
          {s.two && <Slider label="Distance between grooves" unit=" mm" value={gap} min={0.5} max={8} step={0.1} onChange={(v) => up({ gap: v })} />}
          <div className="grid grid-cols-2 gap-2"><Stat label="The matrix stopped" value={`${Math.round(d.mid)} weeks ago`} tone={VIOLET} /><Stat label="Around" value={when(d.mid)} /></div>
          <p className="rounded-xl bg-muted/60 p-2 text-sm">{`${mm} mm ÷ ${rate} mm a month = ${(mm / rate).toFixed(1)} months (${d.grown.toFixed(1)} weeks), plus the 2 to 3 weeks before a groove clears the fold: ${d.lo.toFixed(0)} to ${d.hi.toFixed(0)} weeks.`}</p>
          {s.two && <Verdict tone="info" title={second <= len ? `The two hits were ${((gap / rate) * 4.35).toFixed(1)} weeks apart` : 'The second groove has already grown off the end'}>Evenly spaced grooves fit repeated hits, such as chemotherapy every 3 weeks.</Verdict>}
          <Verdict tone="ok" title={`Gone in about ${Math.max(0, Math.ceil(monthsToGrowOut(len - mm, s.k)))} months`}>{s.k === 'finger' ? 'A fingernail renews itself in about 6 months.' : 'A toenail needs 12 to 18 months.'} The same groove on many nails means a whole-body cause: fever, hand, foot and mouth disease, Kawasaki disease, chemotherapy. On one nail: an injury. In a newborn it is normal: 92% have grooves at 4 weeks of age.</Verdict>
          <p className="text-xs text-muted-foreground">Rates are means from 22 healthy young adults. The little finger grows slower. Read the result as a window, not a date.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. melanonychia-check ───────────── */
const MB: { l: string; v: BandIn }[] = [
  { l: 'Man, 58, thumb, Black', v: { child: false, age: 58, mm: 5, irregular: true, growing: true, fold: true, dystrophy: false, nails: 'one', digit: 'thumb', history: false, dark: true } },
  { l: 'Woman, 34, many nails', v: { child: false, age: 34, mm: 2, irregular: false, growing: false, fold: false, dystrophy: false, nails: 'many', digit: 'other', history: false, dark: true } },
  { l: 'Girl, 5, wide band', v: { child: true, age: 5, mm: 5, irregular: true, growing: true, fold: true, dystrophy: false, nails: 'one', digit: 'other', history: false, dark: false } },
  { l: 'Woman, 47, thin new band', v: { child: false, age: 47, mm: 2.5, irregular: false, growing: false, fold: false, dystrophy: false, nails: 'one', digit: 'thumb', history: false, dark: false } },
];
function MelanonychiaCheck() {
  const T = useTone(); const [i, setI] = useState<BandIn>(MB[0].v); const [name, setName] = useState(MB[0].l); const up = (p: Partial<BandIn>) => { setI((o) => ({ ...o, ...p })); setName(''); };
  const r = bandAdvice(i); const half = (i.mm / 13) * 44; const top = i.growing ? half * 0.55 : half; const lines = i.irregular ? [-0.8, -0.45, -0.2, 0.1, 0.42, 0.75] : [-0.66, -0.33, 0, 0.33, 0.66];
  return (
    <Frame id="melanonychia-check" title="A brown band in the nail" sub="Set what you see. Watch it, scope it, or biopsy the matrix." src={['hn-abc00', 'hn-nail25', 'hn-lmcutis', 'hn-lm23', 'hn-lmchild22', 'hn-pednail']}>
      <Presets items={MB} on={name} onPick={(v, l) => { setI(v); setName(l); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <NailTop T={T} id="hnmb" title={`Nail with a ${i.mm} mm band`} under={i.fold ? <path d={`M${100 - half},166 q${half},7 ${half * 2},0 l4,22 q-${half + 4},12 -${half * 2 + 8},0Z`} fill="#2c1a14" opacity={0.85} /> : undefined} shape={<text x={100} y={222} fontSize={10} textAnchor="middle" fill={T > 3 ? '#ffffff' : '#2a1812'}>{`${i.mm} mm at the base`}</text>}>
            <path d={`M${100 - top},30 H${100 + top} L${100 + half},172 H${100 - half}Z`} fill={i.irregular ? '#6b4632' : '#7a5238'} opacity={0.75} />
            {lines.map((k, j) => <path key={k} d={`M${100 + k * top},30 L${100 + k * half},172`} stroke={i.irregular ? ['#1a0e0b', '#54321f', '#2a1610', '#8a5c3c', '#160b08', '#40261a'][j] : '#5b3a26'} strokeWidth={i.irregular ? [half * 0.2, half * 0.08, half * 0.26, half * 0.06, half * 0.3, half * 0.1][j] : 0.8} opacity={0.9} />)}
            {i.dystrophy && <><path d="M96,28 L100,92 L107,28Z" fill={bedColor(T)} stroke="#3a1f1a" /><path d={blob(103, 62, 5, 0.5, 3)} fill="#7a1420" /></>}
          </NailTop>
          <Segmented label="Patient" value={i.child ? 'child' : 'adult'} options={[{ v: 'child', l: 'Child' }, { v: 'adult', l: 'Adult' }]} onChange={(v) => up({ child: v === 'child', age: v === 'child' ? 6 : 50 })} />
          <Slider label="Age" unit=" years" value={i.age} min={i.child ? 0 : 18} max={i.child ? 17 : 90} onChange={(age) => up({ age })} />
          <Slider label="Width at the base" unit=" mm" value={i.mm} min={0.5} max={12} step={0.5} onChange={(mm) => up({ mm })} hint="3 mm is the B of the ABCDEF rule; AAFP 2025 asks for work-up above 6 mm" />
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Which nails" value={i.nails === 'many' ? 'many' : i.digit} options={[{ v: 'thumb', l: 'One thumb' }, { v: 'hallux', l: 'One great toe' }, { v: 'other', l: 'One other' }, { v: 'many', l: 'Several' }]} onChange={(v) => up(v === 'many' ? { nails: 'many', digit: 'other' } : { nails: 'one', digit: v as BandIn['digit'] })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Wider or darker over months" hint="or wider at the base than at the tip" on={i.growing} onChange={(growing) => up({ growing })} /><Toggle label="Blurred, uneven lines" on={i.irregular} onChange={(irregular) => up({ irregular })} /><Toggle label="Pigment on the skin fold" hint="Hutchinson sign" on={i.fold} onChange={(fold) => up({ fold })} /><Toggle label="Splits or bleeds" on={i.dystrophy} onChange={(dystrophy) => up({ dystrophy })} /><Toggle label="Melanoma in self or family" on={i.history} onChange={(history) => up({ history })} /><Toggle label="Dark skin" on={i.dark} onChange={(dark) => up({ dark })} />
          </div>
          <Verdict tone={r.tone} title={r.title}>{r.action}</Verdict>
          {r.major.length > 0 && <div><div className="text-sm font-semibold" style={{ color: RED }}>Strong signs</div><Bullets items={r.major} /></div>}
          {r.minor.length > 0 && <div><div className="text-sm font-semibold" style={{ color: AMBER }}>Weaker signs</div><Bullets items={r.minor} /></div>}
          {r.calm.length > 0 && <div><div className="text-sm font-semibold" style={{ color: GREEN }}>Calming</div><Bullets items={r.calm} /></div>}
          <p className="text-xs text-muted-foreground">Two traps. Brown folds on several fingers in dark skin can be natural pigment (pseudo-Hutchinson). And a dark band is common in dark skin, yet nail melanoma there is found late: ask about change every time.</p>
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_HN: Record<string, () => ReactElement> = {
  'hair-cycle': () => <HairCycle />,
  'trichoscope': () => <Trichoscope />,
  'shed-or-thin': () => <ShedOrThin />,
  'salt-lab': () => <SaltLab />,
  'scar-or-not': () => <ScarOrNot />,
  'crown-care': () => <CrownCare />,
  'nail-lab': () => <NailLab />,
  'beau-dater': () => <BeauDater />,
  'melanonychia-check': () => <MelanonychiaCheck />,
};
