/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import { BodyMap } from '@/components/skin/BodyMap';
import { FaceMap } from '@/components/skin/FaceMap';
import { SkinPatch, ToneBar, line, type Lesion } from '@/components/skin/Patch';
import { SkinSection } from '@/components/skin/Section';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { TONES, blob, clampTone, lesionColor, mix, rng, scatter } from '@/lib/skin';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import { Sorter } from './Kit';
import {
  BSITE_NAME, CMN_CATS, DELSE_NAME, DSURFACE_NAME, GROWTH, HIST_NAME, HSV_DAYS, MBABIES, MILIARIA, MORPH_NAME, MTESTS, RASHES, ZONE_NAME,
  atPeak, barrier, calCheck, calLimit, clamp, cmnPlan, coverHsv, diaperFlags, dimple, hsvPlan, humidity, muffinScore, rankBlisters, rankDiaper, rashesOn, spineScan,
  type BSite, type BlisterIn, type CmnSite, type DElse, type DSurface, type DiaperIn, type HsvForm, type MTest, type Morph, type NfItem, type RashId, type Zone,
} from '@/lib/clinical/nb';

function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => (
        <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>
      ))}
    </div>
  );
}
function Chips<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: { v: T; l: string }[]; onPick: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label}>
      <div className="mb-1 text-sm font-medium">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button key={o.v} type="button" role="radio" aria-checked={value === o.v} onClick={() => onPick(o.v)}
            className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', value === o.v ? 'border-primary bg-primary/15' : 'hover:border-primary')}>{o.l}</button>
        ))}
      </div>
    </div>
  );
}
function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span><span className="min-w-0">{children}</span>
    </div>
  );
}
const names = <T extends string>(r: Record<T, string>) => (Object.keys(r) as T[]).map((v) => ({ v, l: r[v] }));
const useTone = () => clampTone(useProgress((s) => s.tone));

/* ───────────── 1. newborn-clock ───────────── */

/** Lesions and field width (mm) for each passing rash. The patch is 240 units wide. */
function rashPicture(id: RashId): { lesions: Lesion[]; mm: number; site?: 'skin' | 'palm' } {
  const all = { x: 8, y: 8, w: 224, h: 130 };
  switch (id) {
    case 'etn': return { mm: 80, lesions: scatter(6, 21, all, 18, 30, 6).flatMap((s, i): Lesion[] => [
      { k: 'macule', x: s.x, y: s.y, r: s.r, hue: 'red', s: 0.5, irr: 0.6, seed: s.seed, soft: true }, { k: i % 2 ? 'pustule' : 'papule', x: s.x + 2, y: s.y - 1, r: i % 2 ? 3 : 3.6, hue: 'red', s: 0.8, seed: s.seed }]) };
    case 'tnpm': return { mm: 40, lesions: scatter(17, 8, all, 6, 9, 8).map((s, i): Lesion => i % 3 === 0 ? { k: 'pustule', x: s.x, y: s.y, r: s.r, seed: s.seed } : { k: 'macule', x: s.x, y: s.y, r: s.r * 0.95, hue: 'brown', s: 0.6, seed: s.seed, scale: i % 3 === 1 ? 'collarette' : undefined }) };
    case 'milia': return { mm: 25, lesions: scatter(20, 14, all, 5, 8.5, 9).map((s): Lesion => ({ k: 'papule', hue: 'white', s: 0.85, x: s.x, y: s.y, r: s.r, seed: s.seed, irr: 0.04 })) };
    case 'sebaceous': return { mm: 20, lesions: Array.from({ length: 98 }, (_, i): Lesion => ({ k: 'papule', hue: 'yellow', s: 0.45, x: 14 + (i % 14) * 16.3 + (Math.floor(i / 14) % 2) * 8, y: 14 + Math.floor(i / 14) * 20, r: 3.4, seed: i + 2, irr: 0.05 })) };
    case 'crystallina': return { mm: 30, lesions: scatter(48, 31, all, 3.5, 7.5, 3).map((s): Lesion => ({ k: 'vesicle', x: s.x, y: s.y, r: s.r, seed: s.seed })) };
    case 'rubra': return { mm: 50, lesions: scatter(66, 5, all, 3, 6, 3).map((s, i): Lesion => ({ k: i % 9 === 0 ? 'vesicle' : 'papule', hue: 'red', s: 0.7, x: s.x, y: s.y, r: s.r, seed: s.seed, flare: 0.7 })) };
    case 'ncp': return { mm: 45, lesions: scatter(26, 77, all, 5, 9, 6).map((s, i): Lesion => ({ k: i % 3 === 0 ? 'pustule' : 'papule', hue: 'red', s: 0.75, x: s.x, y: s.y, r: i % 3 === 0 ? s.r * 0.7 : s.r, seed: s.seed, flare: 0.5 })) };
    case 'seb': return { mm: 70, lesions: [{ k: 'plaque', x: 88, y: 72, r: 52, hue: 'orange', s: 0.45, irr: 0.5, aspect: 1.3, scale: 'greasy', seed: 5, soft: true }, { k: 'plaque', x: 190, y: 98, r: 28, hue: 'orange', s: 0.4, irr: 0.5, scale: 'greasy', seed: 9, soft: true }] };
    case 'salmon': return { mm: 70, lesions: [{ k: 'macule', x: 118, y: 74, r: 48, hue: 'red', s: 0.42, irr: 0.7, aspect: 1.25, seed: 12, soft: true }, { k: 'macule', x: 188, y: 38, r: 14, hue: 'red', s: 0.36, irr: 0.7, seed: 18, soft: true }] };
    case 'melano': return { mm: 160, lesions: [{ k: 'macule', x: 100, y: 78, r: 54, hue: 'blue', s: 0.62, irr: 0.5, aspect: 1.25, seed: 3, soft: true }, { k: 'macule', x: 198, y: 52, r: 20, hue: 'blue', s: 0.5, irr: 0.5, seed: 6, soft: true }] };
    case 'suck': return { mm: 45, lesions: [{ k: 'bulla', x: 118, y: 74, r: 30, aspect: 1.35, seed: 4, irr: 0.06 }] };
    case 'peel': return { mm: 70, lesions: [{ k: 'macule', x: 90, y: 70, r: 58, hue: 'skin', s: 0.5, irr: 0.6, aspect: 1.2, scale: 'fine', seed: 6 }, { k: 'macule', x: 192, y: 100, r: 34, hue: 'skin', s: 0.5, irr: 0.6, scale: 'fine', seed: 16 }] };
    case 'acro': return { mm: 60, site: 'palm', lesions: [{ k: 'macule', x: 120, y: 78, r: 110, hue: 'blue', s: 0.5, irr: 0.15, soft: true, aspect: 1.2 }] };
    default: return { mm: 120, lesions: [] };
  }
}
/** Findings drawn as a whole-field pattern instead of separate lesions. */
function RashOverlay({ id, tone }: { id: RashId; tone: number }) {
  if (id === 'cutis') {
    const R = rng(7); const cols = 7, rows = 5;
    const p = (c: number, r: number) => { const q = rng(c * 97 + r * 31 + 3); return [c * 42 - 8 + (r % 2) * 21 + (q() - 0.5) * 15, r * 38 - 2 + (q() - 0.5) * 13]; };
    const d: string[] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const a = p(c, r), b = p(c + 1, r), e = p(c + (r % 2), r + 1); const j = () => (R() - 0.5) * 9;
      if ((c + r) % 3 !== 0) d.push(`M${a[0].toFixed(1)},${a[1].toFixed(1)} Q${((a[0] + b[0]) / 2 + j()).toFixed(1)},${((a[1] + b[1]) / 2 + j()).toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`);
      d.push(`M${a[0].toFixed(1)},${a[1].toFixed(1)} Q${((a[0] + e[0]) / 2 + j()).toFixed(1)},${((a[1] + e[1]) / 2 + j()).toFixed(1)} ${e[0].toFixed(1)},${e[1].toFixed(1)}`);
    }
    return <path d={d.join(' ')} fill="none" stroke={lesionColor(tone, 'violet', 0.55)} strokeWidth={6} strokeLinecap="round" opacity={0.7} style={{ filter: 'blur(1.6px)' }} />;
  }
  if (id === 'harlequin') return <g><rect x={0} y={0} width={240} height={80} fill={lesionColor(tone, 'pale', 0.6)} opacity={0.75} /><rect x={0} y={80} width={240} height={80} fill={lesionColor(tone, 'red', 0.6)} opacity={0.75} /></g>;
  if (id === 'jaundice') return <rect x={0} y={0} width={240} height={160} fill={lesionColor(tone, 'yellow', tone > 3 ? 0.3 : 0.55)} opacity={0.7} />;
  return null;
}

const GROUP_COLOR: Record<string, string> = { red: 'hsl(355 65% 55%)', violet: 'hsl(300 35% 50%)', blue: 'hsl(215 55% 50%)', yellow: 'hsl(45 80% 45%)', pale: 'hsl(30 25% 65%)', gray: 'hsl(200 12% 55%)', orange: 'hsl(25 80% 52%)', brown: 'hsl(25 45% 40%)' };

function NewbornClock() {
  const [day, setDay] = useState(2);
  const [id, setId] = useState<RashId>('etn');
  const [run, setRun] = useState(false);
  const tone = useTone();
  useEffect(() => {
    if (!run) return;
    const t = window.setInterval(() => { if (!document.hidden) setDay((d) => (d >= 60 ? 0 : d + 1)); }, 700);
    return () => window.clearInterval(t);
  }, [run]);
  const today = rashesOn(day); const r = RASHES.find((x) => x.id === id) ?? RASHES[0]; const on = today.some((x) => x.id === r.id);
  const pic = useMemo(() => rashPicture(r.id), [r.id]);
  const X = (d: number) => 118 + (d / 60) * 232; const rowH = 15; const H = RASHES.length * rowH + 24;
  return (
    <Frame id="newborn-clock" title="The first 60 days of skin" sub="Move the day. Lit bars are normal findings on that day; tap one to see it." src={['nb-aafp24', 'nb-aafp08', 'nb-reginatto', 'nb-thai19']}>
      <Presets items={[{ l: 'Day 0, delivery room', v: ['tnpm', 0] as const }, { l: 'Day 2, discharge', v: ['etn', 2] as const }, { l: 'Day 21, clinic', v: ['ncp', 21] as const }, { l: 'Day 42, scalp', v: ['seb', 42] as const }]} onPick={([a, d]) => { setId(a); setDay(d); setRun(false); }} />
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1"><Slider label="Day of life" value={day} min={0} max={60} onChange={(d) => { setRun(false); setDay(d); }} /></div>
        <Button variant="outline" onClick={() => setRun((v) => !v)} aria-label={run ? 'Pause the days' : 'Play the days'}>{run ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Button>
      </div>
      <svg viewBox={`0 0 360 ${H}`} className="mt-3 h-auto w-full text-foreground" role="group" aria-label="Timeline of newborn skin findings">
        <title>{`Expected skin findings on day ${day}`}</title>
        {RASHES.map((q, i) => {
          const lit = day >= q.from && day <= q.to; const y = 4 + i * rowH; const sel = q.id === r.id;
          return (
            <g key={q.id} role="button" tabIndex={0} aria-pressed={sel} aria-label={`${q.name}, day ${q.from} to ${q.to}${lit ? ', expected today' : ''}`} className="cursor-pointer outline-none"
              onClick={() => setId(q.id)} onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setId(q.id); } }}>
              <rect x={0} y={y - 2} width={358} height={rowH - 1} rx={4} fill={sel ? 'hsl(var(--primary) / .15)' : 'transparent'} />
              <text x={114} y={y + 8} textAnchor="end" fontSize={8.6} fill="currentColor" fontWeight={lit ? 700 : 400} opacity={lit ? 1 : 0.55}>{q.name.replace(' (nevus simplex)', '')}</text>
              <rect x={X(q.from)} y={y + 1} width={Math.max(3, X(q.to) - X(q.from))} height={8} rx={4} fill={GROUP_COLOR[q.hue]} opacity={lit ? 0.45 : 0.18} />
              <rect x={X(q.peak[0])} y={y + 1} width={Math.max(3, X(q.peak[1]) - X(q.peak[0]))} height={8} rx={4} fill={GROUP_COLOR[q.hue]} opacity={lit ? 1 : 0.35} />
            </g>
          );
        })}
        <path d={`M${X(day)},0 V${H - 16}`} stroke="hsl(var(--primary))" strokeWidth={1.6} pointerEvents="none" />
        {[0, 7, 14, 28, 42, 60].map((d) => <text key={d} x={X(d)} y={H - 5} textAnchor="middle" fontSize={8.5} fill="currentColor" opacity={0.7}>{`d${d}`}</text>)}
      </svg>
      <p className="mt-1 text-xs text-muted-foreground">Pale bar: can be seen. Solid bar: usual peak. {today.length} findings are normal on day {day}.</p>
      <ToneBar className="my-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <SkinPatch lesions={pic.lesions} mm={pic.mm} site={pic.site} title={`${r.name} on the chosen skin tone, close up`}><RashOverlay id={r.id} tone={tone} /></SkinPatch>
          <BodyMap age="infant" marks={r.marks} hue={r.hue} title={`Where ${r.name} sits on a newborn`} className="mt-3 max-w-[260px]" />
        </div>
        <div className="min-w-0">
          <Verdict tone={on ? (r.id === 'jaundice' ? 'warn' : 'ok') : 'warn'} title={on ? `${r.name}: ${atPeak(r, day) ? 'at its peak' : 'possible'} on day ${day}` : `${r.name} does not fit day ${day}`}>
            {on ? r.act : `It belongs between day ${r.from} and day ${r.to}. Look again and think of another cause.`}
          </Verdict>
          <div className="mt-3">
            <Row k="How common">{r.freq}</Row>
            <Row k="Light skin">{r.light}</Row>
            <Row k="Dark skin">{r.dark}</Row>
            <Row k="Where">{r.site}</Row>
            <Row k="Smear">{r.smear}</Row>
          </div>
          <p className="mt-3 rounded-xl bg-muted/60 p-3 text-sm"><b>Stop reassuring</b> when the baby is febrile, sleepy or feeding badly, when blisters are grouped, when the mother has active herpes or untreated syphilis, or when palms and soles blister.</p>
        </div>
      </div>
      <div className="mt-4">
        <div className="mb-1 text-sm font-medium">Miliaria: how deep is the block?</div>
        <div className="grid gap-2 sm:grid-cols-3">
          {MILIARIA.map((m) => (
            <div key={m.id} className="flex items-center gap-2 rounded-xl border p-2 text-xs">
              <svg viewBox="0 0 44 60" className="h-14 w-11 shrink-0" role="img" aria-label={`Sweat duct blocked at depth ${m.depth}`}>
                <title>{`Sweat duct blocked in the ${m.level}`}</title>
                <rect width={44} height={9} fill="hsl(25 45% 75%)" /><rect y={9} width={44} height={16} fill="hsl(335 50% 75%)" /><rect y={25} width={44} height={35} fill="hsl(355 55% 88%)" />
                <path d="M22,0 V46 q-9,4 0,8 q9,4 0,6" fill="none" stroke="hsl(210 45% 45%)" strokeWidth={3} />
                <circle cx={22} cy={[5, 17, 32][m.depth - 1]} r={5.5} fill="hsl(205 80% 85%)" stroke="hsl(355 70% 45%)" strokeWidth={1.6} />
              </svg>
              <span><b className="capitalize">{m.id}</b><br />{m.level}: {m.look}</span>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. preterm-skin ───────────── */

const PRODUCTS: { name: string; rule: (w: number, d: number) => { tone: 'ok' | 'warn' | 'stop'; text: string } }[] = [
  { name: 'Chlorhexidine 2% in alcohol', rule: (w, d) => (w < 30 || d < 14 ? { tone: 'stop', text: 'Burn risk is highest here. Use the smallest volume your unit allows, let nothing pool, rinse with sterile water after the procedure.' } : { tone: 'warn', text: 'The US label still asks for care under 2 months of age.' }) },
  { name: 'Film dressing or strong tape', rule: (w) => (w < 28 ? { tone: 'stop', text: 'Avoid under 28 weeks: the skin comes off with it.' } : { tone: 'warn', text: 'Leave it 24 hours or more, then peel low and slow with warm water and paraffin. Silicone remover, never solvent.' }) },
  { name: 'Lidocaine-prilocaine cream', rule: (w) => (w < 37 ? { tone: 'stop', text: 'Not for babies born under 37 weeks (US label): methemoglobinemia.' } : { tone: 'warn', text: 'Up to 3 months or under 5 kg: at most 1 g over 10 cm² for 1 hour.' }) },
  { name: 'Olive or mustard oil', rule: () => ({ tone: 'stop', text: 'Both slow the corneum and raise water loss in preterm skin.' }) },
  { name: 'Sunflower or coconut oil', rule: (w) => (w < 37 ? { tone: 'warn', text: 'Oils cut invasive infection in pooled trials (RR 0.71, 95% CI 0.52 to 0.96, low certainty), mostly in low-resource units. Local policy decides.' } : { tone: 'ok', text: 'Allowed, but a healthy term baby needs no routine emollient (WHO 2022).' }) },
  { name: 'Soap or fragrant bath wash', rule: (w) => (w < 37 ? { tone: 'stop', text: 'Water only, every 2 to 3 days. Soap shifts the skin pH.' } : { tone: 'warn', text: 'First bath after 24 hours. Then plain water or a pH 5.5 to 7 cleanser, about 5 minutes.' }) },
];
const toneDot = { ok: 'hsl(150 60% 40%)', warn: 'hsl(38 90% 48%)', stop: 'hsl(350 75% 50%)' };
function PretermSkin() {
  const [w, setW] = useState(25); const [d, setD] = useState(1);
  const b = barrier(w, d); const h = humidity(w, d);
  return (
    <Frame id="preterm-skin" title="Preterm skin: a barrier under construction" sub="Set the weeks at birth and the day. The section, the water loss and the rules follow." src={['nb-rutter79', 'nb-agren', 'nb-periviable', 'nb-rchhumid', 'nb-rchskin', 'nb-chloraprep', 'nb-emla', 'nb-cochrane21']}>
      <Presets items={[{ l: '24 weeks, day 1', v: [24, 1] }, { l: '27 weeks, day 10', v: [27, 10] }, { l: '32 weeks, day 3', v: [32, 3] }, { l: 'Term, day 2', v: [40, 2] }]} onPick={([a, c]) => { setW(a); setD(c); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Weeks at birth" value={w} min={22} max={41} onChange={setW} />
          <Slider label="Day of life" value={d} min={1} max={42} onChange={setD} />
          <SkinSection title={`Skin at ${w} weeks, day ${d}: ${b.words}`} corneum={b.corneum} epidermis={b.epidermis} rete={b.rete} highlight="corneum" />
          <p className="text-xs text-muted-foreground">Thickness is drawn to show the trend. Under 24 weeks one layer of cells (the periderm) covers the skin.</p>
          <ToneBar />
        </div>
        <div className="min-w-0">
          <Verdict tone={b.grade} title={`${b.words[0].toUpperCase()}${b.words.slice(1)}`}>{`Water loss: ${b.lossText}.`}</Verdict>
          <svg viewBox="0 0 320 96" className="mt-3 h-auto w-full text-foreground" role="img" aria-label="Measured skin water loss by group">
            <title>{`Water loss through the skin compared with a term baby`}</title>
            {[{ l: 'Term', v: 6 }, { l: 'Under 30 wk, days 1 to 4', v: 32 }, { l: '25 wk, day 1', v: 59.3 }].map((q, i) => {
              const cur = b.loss === q.v;
              return <g key={q.l}><text x={0} y={18 + i * 28} fontSize={10} fill="currentColor" fontWeight={cur ? 700 : 400}>{q.l}</text><rect x={118} y={8 + i * 28} width={(q.v / 60) * 158} height={14} rx={4} fill="hsl(205 75% 50%)" opacity={cur ? 1 : 0.4} /><text x={122 + (q.v / 60) * 158} y={19 + i * 28} fontSize={10} fill="currentColor">{Math.round(q.v)}</text></g>;
            })}
            <text x={118} y={93} fontSize={9} fill="currentColor" opacity={0.7}>g of water per m² of skin per hour</text>
          </svg>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Stat label="Against term skin" value={b.ratio === null ? 'not reported' : `${b.ratio} times`} />
            <Stat label="Incubator humidity" value={h ? `${h}%` : 'none added'} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Humidity follows the Royal Children's Hospital Melbourne schedule: born under 30 weeks, 80% for 7 days, down 5 points a day, off on day 15. Other units start between 60 and 95%; too long and too wet slows the corneum and feeds microbes.</p>
        </div>
      </div>
      <div className="mt-4 text-sm font-medium">May I put this on the skin?</div>
      <ul className="mt-1 grid gap-2 sm:grid-cols-2" aria-live="polite">
        {PRODUCTS.map((p) => { const r = p.rule(w, d); return (
          <li key={p.name} className="flex gap-2 rounded-xl border p-2.5 text-sm"><span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: toneDot[r.tone] }} aria-hidden /><span><b>{p.name}: {r.tone === 'stop' ? 'no' : r.tone === 'warn' ? 'with care' : 'yes'}.</b> <span className="text-muted-foreground">{r.text}</span></span></li>
        ); })}
      </ul>
    </Frame>
  );
}

/* ───────────── 3. neonate-blister ───────────── */

function morphLesions(m: Morph): { lesions: Lesion[]; mm: number } {
  const box = { x: 8, y: 8, w: 224, h: 130 };
  switch (m) {
    case 'grouped': return { mm: 45, lesions: [{ k: 'macule', x: 112, y: 76, r: 44, hue: 'red', s: 0.55, irr: 0.5, soft: true, aspect: 1.2 }, ...scatter(15, 41, { x: 72, y: 42, w: 82, h: 66 }, 6, 10, 0.5).map((s, i): Lesion => ({ k: i % 5 === 0 ? 'pustule' : i % 7 === 3 ? 'erosion' : 'vesicle', x: s.x, y: s.y, r: s.r, seed: s.seed })), { k: 'crust', x: 196, y: 112, r: 9, scale: 'hemorrhagic' }] };
    case 'flaccid': return { mm: 80, lesions: [{ k: 'flaccid', x: 84, y: 62, r: 36, aspect: 1.25, irr: 0.25, seed: 4 }, { k: 'erosion', x: 168, y: 98, r: 28, irr: 0.35, scale: 'collarette', seed: 7 }, { k: 'flaccid', x: 196, y: 36, r: 17, seed: 11, irr: 0.2 }] };
    case 'clean': return rashPicture('tnpm');
    case 'blotch': return rashPicture('etn');
    case 'spread': return { mm: 60, lesions: scatter(48, 63, box, 4, 8, 3).map((s, i): Lesion => ({ k: i % 3 === 0 ? 'pustule' : i % 5 === 0 ? 'erosion' : 'papule', hue: 'red', s: 0.75, x: s.x, y: s.y, r: s.r, seed: s.seed, flare: 0.9, scale: i % 5 === 0 ? 'collarette' : undefined })) };
    case 'lines': return { mm: 120, lesions: [{ k: 'streak', x: 116, y: 44, r: 92, hue: 'red', s: 0.35, rot: 8 }, { k: 'streak', x: 116, y: 104, r: 88, hue: 'red', s: 0.35, rot: 12 }, ...line(15, 28, 32, 204, 56, { k: 'vesicle', r: 5.5, seed: 3 }), ...line(13, 34, 86, 200, 122, { k: 'vesicle', r: 5, seed: 60 })] };
    case 'tense': return { mm: 80, lesions: [{ k: 'bulla', x: 82, y: 68, r: 34, aspect: 1.2, irr: 0.06, seed: 2 }, { k: 'bulla', x: 176, y: 94, r: 19, irr: 0.06, seed: 5 }, { k: 'erosion', x: 184, y: 38, r: 16, irr: 0.2, seed: 8 }] };
    case 'dew': return rashPicture('crystallina');
    case 'annular': return { mm: 90, lesions: [{ k: 'ring', x: 84, y: 72, r: 42, hue: 'red', s: 0.7, irr: 0.25, seed: 3, scale: 'leading' }, { k: 'ring', x: 178, y: 92, r: 27, hue: 'red', s: 0.7, irr: 0.25, seed: 8, scale: 'leading' }] };
  }
}
const SITE_MARKS: Record<BSite, Record<string, number>> = {
  diffuse: { chest: 0.8, abdomen: 0.8, upperBack: 0.8, lowerBack: 0.8, armF: 0.6, armB: 0.6, thighF: 0.7, thighB: 0.7, cheeks: 0.6, forehead: 0.5, shin: 0.6, calf: 0.6, buttocks: 0.6 },
  face: { scalp: 0.8, scalpB: 0.6, forehead: 0.8, cheeks: 0.8, midface: 0.7, chin: 0.7 }, trunk: { chest: 0.9, abdomen: 0.8, upperBack: 0.9, lowerBack: 0.8 },
  palms: { palm: 1, sole: 1, foot: 0.4, handB: 0.4 }, diaper: { groin: 1, buttocks: 1, thighF: 0.3 }, limbs: { armF: 0.8, forearmF: 0.8, thighF: 0.8, shin: 0.8, calf: 0.8, armB: 0.6 }, reach: { wrist: 1, forearmF: 0.5, chin: 0.4 },
};
const BL_PRESETS: { l: string; v: BlisterIn }[] = [
  { l: 'Cluster on the scalp, day 10', v: { ill: false, day: 10, hist: 'none', morph: 'grouped', site: 'face', preterm: false } },
  { l: 'Blotches, day 2', v: { ill: false, day: 2, hist: 'none', morph: 'blotch', site: 'trunk', preterm: false } },
  { l: 'Peeling palms at birth', v: { ill: true, day: 0, hist: 'syphilis', morph: 'flaccid', site: 'palms', preterm: true } },
  { l: 'Blister lines on a leg', v: { ill: false, day: 4, hist: 'none', morph: 'lines', site: 'limbs', preterm: false } },
];
function NeonateBlister() {
  const [s, setS] = useState<BlisterIn>(BL_PRESETS[0].v);
  const [open, setOpen] = useState(0);
  const set = (p: Partial<BlisterIn>) => { setS((q) => ({ ...q, ...p })); setOpen(0); };
  const rank = useMemo(() => rankBlisters(s).slice(0, 4), [s]); const top = rank[Math.min(open, rank.length - 1)]; const max = Math.max(1, rank[0].pts);
  const pic = useMemo(() => morphLesions(s.morph), [s.morph]); const cover = coverHsv(s);
  return (
    <Frame id="neonate-blister" title="Blister or pustule in a newborn: what is it, and what now?" sub="Describe the baby. The ranking shows which findings moved it." src={['nb-reginatto', 'nb-jhhsv', 'nb-cdcsyph', 'nb-ccc17', 'nb-varizig', 'nb-listeria', 'nb-ip']}>
      <Presets items={BL_PRESETS} onPick={(v) => { setS(v); setOpen(0); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="The baby is" value={s.ill ? 'ill' : 'well'} options={[{ v: 'well', l: 'Well' }, { v: 'ill', l: 'Ill, febrile, cold or sleepy' }]} onChange={(v) => set({ ill: v === 'ill' })} />
          <Slider label="Day of life" value={s.day} min={0} max={60} onChange={(day) => set({ day })} />
          <Chips label="What you see" value={s.morph} options={names(MORPH_NAME)} onPick={(morph) => set({ morph })} />
          <Chips label="Where" value={s.site} options={names(BSITE_NAME)} onPick={(site) => set({ site })} />
          <Chips label="Mother's history" value={s.hist} options={names(HIST_NAME)} onPick={(hist) => set({ hist })} />
          <Toggle label="Born preterm" on={s.preterm} onChange={(preterm) => set({ preterm })} />
        </div>
        <div className="min-w-0">
          <ToneBar className="mb-2" />
          <SkinPatch lesions={pic.lesions} mm={pic.mm} title={`Close-up: ${MORPH_NAME[s.morph]}`} />
          <BodyMap age="infant" marks={SITE_MARKS[s.site]} title={`Site: ${BSITE_NAME[s.site]}`} className="mt-3 max-w-[230px]" />
        </div>
      </div>
      <div className="mt-4 grid gap-2" aria-live="polite">
        {rank.map((r, i) => (
          <button key={r.cause.id} type="button" onClick={() => setOpen(i)} aria-pressed={i === open} className={cn('rounded-xl border p-2.5 text-left transition', i === open ? 'border-primary bg-primary/5' : 'hover:bg-muted')}>
            <span className="flex items-baseline justify-between gap-2 text-sm"><span className="font-semibold">{i + 1}. {r.cause.name}</span><span className="shrink-0 text-xs text-muted-foreground">{r.cause.danger ? 'dangerous' : 'harmless'}</span></span>
            <span className="mt-1 block h-2 rounded-full bg-muted"><span className="block h-2 rounded-full" style={{ width: `${clamp((r.pts / max) * 100, 3, 100)}%`, background: r.cause.danger ? 'hsl(350 70% 52%)' : 'hsl(165 55% 40%)' }} /></span>
            <span className="mt-1 block text-xs text-muted-foreground">{r.why.length ? r.why.join('; ') : 'little fits'}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 space-y-2">
        {cover && <Verdict tone="stop" title="Cover herpes now, whatever ranks first">{s.ill ? 'Any blister or pustule in an ill baby under 6 weeks: blood, urine and CSF cultures, ampicillin plus gentamicin (or your unit\'s sepsis pair), HSV swabs, blood and CSF PCR, ALT, and acyclovir 20 mg/kg IV.' : 'Grouped vesicles or a mother with first-episode herpes: HSV swabs, blood and CSF PCR, ALT, and acyclovir 20 mg/kg IV before the results. About a third of babies with brain or disseminated disease never show a blister, so a clear skin does not end the search.'}</Verdict>}
        <Verdict tone={top.cause.danger ? 'warn' : s.ill ? 'warn' : 'ok'} title={`If it is ${top.cause.name.charAt(0).toLowerCase()}${top.cause.name.slice(1)}`}>
          <Row k="Smear">{top.cause.smear}</Row>
          <Row k="Tests, in order"><ol className="list-decimal pl-4">{top.cause.tests.map((t) => <li key={t}>{t}</li>)}</ol></Row>
          <Row k="Start">{top.cause.start}</Row>
        </Verdict>
        <p className="text-xs text-muted-foreground">The bars add points for shape, site, day, mother and how the baby looks. They sort the list for teaching; they are not probabilities.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 4. hsv-dose ───────────── */

const FORM_NAME: Record<HsvForm, string> = { sem: 'Skin, eye, mouth', cns: 'Brain', dis: 'Disseminated', exposed: 'Exposed, no signs' };
const FORM_TEXT: Record<HsvForm, string> = {
  sem: 'About 45% of cases, usually week 2 or 3. CSF PCR negative, no organ signs.',
  cns: 'About 30% of cases, usually week 2 or 3: seizures, sleepiness, CSF PCR positive, with or without blisters.',
  dis: 'About 25% of cases, usually within the first 2 weeks: looks like bacterial sepsis with liver failure, low platelets, pneumonitis.',
  exposed: 'Mother had her first-ever outbreak near delivery. Swabs and blood PCR at about 24 hours of age, then CSF and drug.',
};
function HsvDose() {
  const [kg, setKg] = useState(3.4); const [cm, setCm] = useState(50); const [pma, setPma] = useState(40); const [form, setForm] = useState<HsvForm>('sem'); const [pos, setPos] = useState(false);
  const canRepeat = form === 'cns' || form === 'dis';
  const p = hsvPlan({ kg, pma, form, csfStillPositive: canRepeat && pos, cm });
  const X = (d: number) => 8 + (d / 30) * 304;
  return (
    <Frame id="hsv-dose" title="Acyclovir for the newborn: dose, days, then suppression" sub="Weight and postmenstrual age set the dose. The form of disease sets the days." src={['nb-jhhsv', 'nb-pinninti', 'nb-acylabel']}>
      <Presets items={[{ l: 'Term, scalp blisters', v: { kg: 3.4, cm: 50, pma: 41, form: 'sem' as HsvForm } }, { l: 'Seizures, day 16', v: { kg: 3.7, cm: 52, pma: 42, form: 'cns' as HsvForm } }, { l: '28 weeks, septic', v: { kg: 1.1, cm: 37, pma: 28, form: 'dis' as HsvForm } }]} onPick={(v) => { setKg(v.kg); setCm(v.cm); setPma(v.pma); setForm(v.form); setPos(false); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Form of disease" value={form} options={names(FORM_NAME)} onChange={setForm} />
          <p className="text-sm text-muted-foreground">{FORM_TEXT[form]}</p>
          <Slider label="Weight" value={kg} min={0.5} max={5.5} step={0.1} unit=" kg" onChange={setKg} />
          <Slider label="Postmenstrual age" value={pma} min={24} max={46} unit=" weeks" onChange={setPma} hint="Weeks at birth plus weeks since birth. Table valid up to 30 days of age." />
          <Slider label="Length" value={cm} min={30} max={60} unit=" cm" onChange={setCm} hint="Only for the oral dose, which goes by body surface." />
          {canRepeat && <Toggle label="CSF PCR still positive near day 19 to 20" on={pos} onChange={setPos} hint="Repeat the lumbar puncture before you stop." />}
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border-2 border-primary/50 p-3" aria-live="polite">
            <div className="text-xs text-muted-foreground">IV acyclovir</div>
            <div className="text-2xl font-bold tabular-nums">{p.mg} mg every {p.every} hours</div>
            <div className="text-sm">{`20 mg/kg x ${kg} kg = ${p.mg} mg per dose; ${p.perDay} mg per day (${p.mgKgDay} mg/kg per day).`}</div>
            <div className="text-sm">{`${p.days} days, ${p.doses} doses${form === 'dis' ? ', as a minimum' : ''}.`}</div>
          </div>
          <svg viewBox="0 0 320 74" className="h-auto w-full text-foreground" role="img" aria-label="Treatment days">
            <title>{`IV treatment for ${p.days} days`}</title>
            <rect x={X(0)} y={24} width={X(30) - X(0)} height={14} rx={4} fill="currentColor" opacity={0.1} />
            <rect x={X(0)} y={24} width={X(Math.min(p.days, HSV_DAYS[form])) - X(0)} height={14} rx={4} fill="hsl(265 60% 55%)" />
            {p.days > HSV_DAYS[form] && <rect x={X(HSV_DAYS[form])} y={24} width={X(p.days) - X(HSV_DAYS[form])} height={14} rx={4} fill="hsl(350 70% 52%)" />}
            <text x={X(0) + 6} y={34} fontSize={9} fill="#fff">IV</text>
            {canRepeat && <g><path d={`M${X(19.5)},12 v10`} stroke="currentColor" strokeWidth={1.4} /><text x={X(19.5)} y={9} textAnchor="middle" fontSize={9} fill="currentColor">repeat LP, day 19 to 20</text></g>}
            {p.suppress && <path d={`M${X(p.days)},31 h${X(30) - X(p.days) + 2}`} stroke="hsl(165 60% 38%)" strokeWidth={5} strokeDasharray="7 3" />}
            {[0, 7, 14, 21, 28].map((d) => <text key={d} x={X(d)} y={50} fontSize={9} textAnchor="middle" fill="currentColor">{`d${d}`}</text>)}
            <text x={X(0)} y={68} fontSize={9} fill="currentColor">{p.suppress ? 'Dashed: oral suppression goes on for 6 months' : 'No long suppression when the baby never had disease'}</text>
          </svg>
          {p.suppress && <Verdict tone="info" title={`Then ${p.po} mg by mouth 3 times a day for 6 months`}>{`Body surface = √(${cm} cm x ${kg} kg / 3600) = ${p.bsa} m². 300 mg/m² x ${p.bsa} = ${p.po} mg, which is ${p.poMl} mL of the 200 mg/5 mL suspension. Weigh again every month and raise the dose. Neutrophil count at 2 and 4 weeks, then monthly.`}</Verdict>}
          {form === 'exposed' && <Verdict tone="info" title="Who gets this">A baby without signs whose mother had a first-episode infection. With a recurrent maternal infection the risk is about 2%, against 25 to 60% with a first one: test at 24 hours, and stop if all PCRs are negative and the baby stays well.</Verdict>}
          <p className="text-xs text-muted-foreground">Keep the baby hydrated; check creatinine and neutrophils weekly on IV drug. Kidney trouble lengthens the interval.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. muffin-workup ───────────── */

const MUFFIN_GROUPS = [{ v: 'infection', l: 'Infection' }, { v: 'blood', l: 'Hemolysis or anemia' }, { v: 'tumor', l: 'Tumor or leukemia' }];
function MuffinWorkup() {
  const [k, setK] = useState(0); const [ord, setOrd] = useState<MTest[]>([]); const [pick, setPick] = useState('');
  const b = MBABIES[k]; const firm = b.group === 'tumor'; const score = muffinScore(k, ord);
  const lesions = useMemo(() => scatter(firm ? 9 : 17, 30 + k * 13, { x: 10, y: 10, w: 220, h: 124 }, firm ? 13 : 7, firm ? 21 : 13, 7).map((s): Lesion => ({ k: firm ? 'nodule' : s.r > 10 ? 'papule' : 'purpura', hue: firm ? (b.id === 'nb' ? 'blue' : 'violet') : 'violet', s: firm ? 0.55 : 0.7, x: s.x, y: s.y, r: s.r, seed: s.seed, soft: b.id === 'nb' })), [firm, k, b.id]);
  const next = () => { setK((k + 1) % MBABIES.length); setOrd([]); setPick(''); };
  return (
    <Frame id="muffin-workup" title="Blueberry muffin baby: find the cause" sub="Four hidden babies. Order tests one at a time, then commit." src={['nb-muffin19', 'nb-muffin25', 'nb-cdccmv', 'nb-neuroblast']}>
      <div className="mb-2 text-xs text-muted-foreground">Baby {k + 1} of {MBABIES.length}</div>
      <p className="rounded-xl border-2 border-dashed p-3 text-sm font-medium">{b.stem}</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <SkinPatch lesions={lesions} mm={firm ? 90 : 70} title={firm ? 'Firm blue to plum nodules' : 'Blue to magenta spots that do not blanch'} />
          <ToneBar className="mt-2" />
          <p className="mt-2 text-xs text-muted-foreground">On dark skin the spots read deep violet to near black. Feel for them, and compare with palms, soles and gums.</p>
        </div>
        <div className="min-w-0">
          <div className="grid gap-1.5">
            {MTESTS.map((t) => { const on = ord.includes(t.id); return (
              <div key={t.id}>
                <button type="button" disabled={on} onClick={() => setOrd([...ord, t.id])} className={cn('w-full rounded-xl border px-3 py-1.5 text-left text-sm transition', on ? 'bg-muted' : 'hover:border-primary')}><b>{t.name}</b> <span className="text-xs text-muted-foreground">{t.note}</span></button>
                {on && <p className="fade-in px-3 py-1 text-sm" aria-live="polite">{b.results[t.id]}</p>}
              </div>
            ); })}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm"><span>The cause is</span>{MUFFIN_GROUPS.map((g) => <Button key={g.v} variant="outline" disabled={!!pick || ord.length === 0} onClick={() => setPick(g.v)}>{g.l}</Button>)}</div>
      {pick && <div className="mt-3"><Verdict tone={pick === b.group ? 'ok' : 'stop'} title={`${pick === b.group ? 'Yes' : 'No'}: ${b.name}`}>{`${b.lesson} Test economy ${score} of 100 (the tests that settle it here: ${b.key.map((t) => MTESTS.find((x) => x.id === t)?.name.toLowerCase()).join('; ')}).`}</Verdict><div className="mt-2 text-right"><Button onClick={next}>Next baby</Button></div></div>}
    </Frame>
  );
}

/* ───────────── 6. diaper-reader ───────────── */

function diaperLesions(s: DSurface): { lesions: Lesion[]; mm: number } {
  const wide = (o: Partial<Lesion>): Lesion => ({ k: 'plaque', x: 108, y: 74, r: 54, aspect: 1.4, hue: 'red', s: 0.6, irr: 0.35, seed: 6, ...o });
  switch (s) {
    case 'plain': return { mm: 90, lesions: [wide({ k: 'macule', soft: true, s: 0.6 }), { k: 'macule', x: 200, y: 106, r: 22, hue: 'red', s: 0.45, soft: true, irr: 0.4 }] };
    case 'satellites': return { mm: 80, lesions: [wide({ x: 84, r: 50, s: 0.85, aspect: 1.35, scale: 'collarette' }), ...scatter(15, 19, { x: 158, y: 8, w: 76, h: 128 }, 3.5, 7, 4).map((q, i): Lesion => ({ k: i % 2 ? 'pustule' : 'papule', hue: 'red', s: 0.85, x: q.x, y: q.y, r: q.r, seed: q.seed, flare: 0.5 }))] };
    case 'greasy': return { mm: 90, lesions: [wide({ hue: 'orange', s: 0.5, scale: 'greasy', soft: true })] };
    case 'sharp': return { mm: 90, lesions: [wide({ s: 0.8, irr: 0.12, scale: 'fine' })] };
    case 'punched': return { mm: 60, lesions: [wide({ k: 'macule', soft: true, s: 0.45, r: 62 }), ...scatter(7, 28, { x: 34, y: 20, w: 170, h: 110 }, 9, 14, 8).map((q): Lesion => ({ k: 'ulcer', hue: 'red', s: 0.8, x: q.x, y: q.y, r: q.r, seed: q.seed }))] };
    case 'petechiae': return { mm: 50, lesions: scatter(36, 52, { x: 8, y: 8, w: 224, h: 130 }, 4, 8, 3).map((q, i): Lesion => ({ k: i % 3 === 0 ? 'purpura' : 'papule', hue: i % 3 === 0 ? 'violet' : 'brown', s: i % 3 === 0 ? 0.95 : 0.55, x: q.x, y: q.y, r: i % 3 === 0 ? q.r * 0.55 : q.r, seed: q.seed, scale: i % 6 === 1 ? 'hemorrhagic' : undefined })) };
    case 'bullae': return { mm: 80, lesions: [{ k: 'flaccid', x: 78, y: 64, r: 28, aspect: 1.2, seed: 3 }, { k: 'erosion', x: 160, y: 92, r: 24, scale: 'collarette', seed: 6 }, { k: 'flaccid', x: 192, y: 34, r: 15, seed: 9 }] };
    case 'nodules': return { mm: 90, lesions: [{ k: 'nodule', x: 74, y: 64, r: 28, hue: 'violet', s: 0.55, aspect: 1.2, seed: 4 }, { k: 'nodule', x: 158, y: 92, r: 22, hue: 'violet', s: 0.5, seed: 8 }, { k: 'nodule', x: 194, y: 36, r: 13, hue: 'violet', s: 0.5, seed: 10 }] };
    case 'crustring': return { mm: 90, lesions: [wide({ k: 'ring', s: 0.8, irr: 0.45 }), { k: 'erosion', x: 104, y: 76, r: 32, irr: 0.4, aspect: 1.45, seed: 6 }, ...scatter(16, 44, { x: 34, y: 26, w: 150, h: 98 }, 6, 11, 2).map((q): Lesion => ({ k: 'crust', x: q.x, y: q.y, r: q.r, irr: 0.5, seed: q.seed }))] };
  }
}
/** An unfolded diaper with contact zones: a chart of regions, not a body. */
function DiaperChart({ zones, toggle }: { zones: Zone[]; toggle: (z: Zone) => void }) {
  const tone = useTone(); const t = TONES[tone]; const hot = lesionColor(tone, 'red', 0.8);
  const zone = (z: Zone, children: ReactNode) => (
    <g key={z} role="button" tabIndex={0} aria-pressed={zones.includes(z)} aria-label={ZONE_NAME[z]} className="cursor-pointer outline-none focus-visible:opacity-70" fill={zones.includes(z) ? hot : t.base} stroke={t.line} strokeWidth={1}
      onClick={() => toggle(z)} onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(z); } }}>{children}</g>
  );
  const tag = (x: number, y: number, s: string, end = false) => <text x={x} y={y} fontSize={9.5} textAnchor={end ? 'end' : 'start'} fill="currentColor">{s}</text>;
  return (
    <svg viewBox="0 0 320 226" className="mx-auto h-auto w-full max-w-[380px] text-foreground" role="group" aria-label="Diaper contact chart: tap the zones that are affected">
      <title>Diaper contact chart, unfolded</title>
      <path d="M90,10 H230 V52 C206,74 206,150 230,172 V214 H90 V172 C114,150 114,74 90,52 Z" fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1.2} />
      {zone('edge', <><rect x={92} y={11} width={136} height={9} rx={3} /><rect x={92} y={204} width={136} height={9} rx={3} /></>)}
      {zone('side', <><rect x={92} y={24} width={15} height={26} rx={4} /><rect x={213} y={24} width={15} height={26} rx={4} /></>)}
      {zone('convex', <><rect x={114} y={27} width={92} height={42} rx={18} /><ellipse cx={138} cy={176} rx={21} ry={22} /><ellipse cx={182} cy={176} rx={21} ry={22} /></>)}
      {zone('folds', <><rect x={112} y={76} width={11} height={52} rx={5.5} transform="rotate(-9 117 100)" /><rect x={197} y={76} width={11} height={52} rx={5.5} transform="rotate(9 202 100)" /></>)}
      {zone('perianal', <><circle cx={160} cy={136} r={15} /><circle cx={160} cy={136} r={5} fill={mix(t.line, t.base, 0.4)} /></>)}
      <g className="text-muted-foreground" pointerEvents="none">
        {tag(236, 48, 'convex skin')}{tag(236, 105, 'depth of folds')}{tag(84, 140, 'perianal ring', true)}{tag(84, 40, 'side bands', true)}{tag(236, 18, 'elastic edges')}
        <path d="M234,46 H206 M234,102 H209 M88,137 H144 M88,37 H92 M234,15 H229" stroke="currentColor" strokeWidth={0.7} />
        {tag(84, 18, 'FRONT', true)}{tag(84, 210, 'BACK', true)}
      </g>
    </svg>
  );
}
const D_PRESETS: { l: string; v: DiaperIn }[] = [
  { l: 'After 3 days of diarrhea', v: { zones: ['convex'], surface: 'plain', other: 'none', months: 9, days: 3 } },
  { l: 'After amoxicillin', v: { zones: ['convex', 'folds'], surface: 'satellites', other: 'thrush', months: 10, days: 6 } },
  { l: '5 weeks, scalp crusts', v: { zones: ['folds'], surface: 'petechiae', other: 'scalpspots', months: 8, days: 35 } },
  { l: 'Weaned, mouth and hands', v: { zones: ['convex', 'perianal'], surface: 'crustring', other: 'mouthhands', months: 6, days: 21 } },
];
function DiaperReader() {
  const [s, setS] = useState<DiaperIn>(D_PRESETS[0].v); const [open, setOpen] = useState(0);
  const set = (p: Partial<DiaperIn>) => { setS((q) => ({ ...q, ...p })); setOpen(0); };
  const rank = useMemo(() => rankDiaper(s).slice(0, 4), [s]); const flags = diaperFlags(s); const pic = useMemo(() => diaperLesions(s.surface), [s.surface]);
  const top = rank[Math.min(open, rank.length - 1)]; const max = Math.max(1, rank[0].pts); const GC = { common: 'hsl(165 55% 40%)', test: 'hsl(38 90% 48%)', never: 'hsl(350 70% 52%)' };
  return (
    <Frame id="diaper-reader" title="Read the diaper rash" sub="Tap the zones on the unfolded diaper, choose the surface, look elsewhere." src={['nb-diapersp', 'nb-diaper14', 'nb-diaperspectrum', 'nb-perianal', 'nb-zincsp', 'nb-lch14', 'nb-lotrisone']}>
      <Presets items={D_PRESETS} onPick={(v) => { setS(v); setOpen(0); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <DiaperChart zones={s.zones} toggle={(z) => set({ zones: s.zones.includes(z) ? s.zones.filter((x) => x !== z) : [...s.zones, z] })} />
          <Chips label="Surface" value={s.surface} options={names(DSURFACE_NAME)} onPick={(surface) => set({ surface })} />
          <Chips label="Elsewhere" value={s.other} options={names<DElse>(DELSE_NAME)} onPick={(other) => set({ other })} />
          <Slider label="Age" value={s.months} min={0} max={36} step={0.5} unit=" months" onChange={(months) => set({ months })} />
          <Slider label="Present for" value={s.days} min={1} max={60} unit=" days" onChange={(days) => set({ days })} />
        </div>
        <div className="min-w-0">
          <ToneBar className="mb-2" />
          <SkinPatch lesions={pic.lesions} mm={pic.mm} title={`Close-up: ${DSURFACE_NAME[s.surface]}`} />
          <p className="mt-1 text-xs text-muted-foreground">On dark skin, expect dusky violet or gray-brown instead of bright red, and pale or dark patches that outlast the rash by weeks.</p>
          <div className="mt-3 grid gap-1.5" aria-live="polite">
            {rank.map((r, i) => (
              <button key={r.cause.id} type="button" onClick={() => setOpen(i)} aria-pressed={i === open} className={cn('rounded-xl border p-2 text-left text-sm transition', i === open ? 'border-primary bg-primary/5' : 'hover:bg-muted')}>
                <span className="font-semibold">{i + 1}. {r.cause.name}</span>
                <span className="mt-1 block h-1.5 rounded-full bg-muted"><span className="block h-1.5 rounded-full" style={{ width: `${clamp((r.pts / max) * 100, 3, 100)}%`, background: GC[r.cause.group] }} /></span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{r.why.length ? r.why.join('; ') : 'little fits'}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        {flags.map((f) => <Verdict key={f} tone="stop" title={f} />)}
        <Verdict tone={top.cause.group === 'common' ? 'ok' : top.cause.group === 'test' ? 'warn' : 'stop'} title={top.cause.name}><Row k="Test">{top.cause.test}</Row><Row k="Treat">{top.cause.treat}</Row></Verdict>
      </div>
    </Frame>
  );
}

const RedFlagDiaper = () => (
  <Sorter id="red-flag-diaper" title="Common, needs a test, or never miss?" sub="Twelve diaper rashes, one line each." src={['nb-diaper14', 'nb-lch14', 'nb-zincsp', 'nb-perianal', 'nb-jhhsv']}
    buckets={[{ id: 'c', label: 'Common', hue: 165, hint: 'treat today, no test' }, { id: 't', label: 'Needs a test', hue: 38, hint: 'swab, scrape or patch test' }, { id: 'n', label: 'Never miss', hue: 350, hint: 'same-day action' }]}
    items={[
      { text: '9 months, loose stools for 2 days, shiny dusky skin on the convex parts, folds clean.', bucket: 'c', why: 'Irritant dermatitis. Frequent changes and thick zinc oxide.' },
      { text: '8 months, 5 weeks of rash in the folds with brown papules and purple dots, crusted scalp, draining ear.', bucket: 'n', why: 'Langerhans cell histiocytosis: biopsy with CD1a and CD207, then staging.' },
      { text: '4 years, painful stools, sharp bright ring 3 cm around the anus.', bucket: 't', why: 'Perianal strep: rapid strep test or culture, then oral amoxicillin.' },
      { text: '10 months, day 5 of amoxicillin, beefy folds with pustules beyond the edge, thrush.', bucket: 'c', why: 'Candida. An azole cream twice daily 7 to 10 days, and treat the mouth.' },
      { text: '12 days old, three grouped blisters on the buttock, feeding well.', bucket: 'n', why: 'Neonatal herpes until PCRs are back: swabs, blood, CSF and acyclovir today.' },
      { text: '6 months, just weaned, crusted plaques round mouth, hands and diaper area, thin hair, diarrhea.', bucket: 'n', why: 'Zinc deficiency. Draw zinc and start 3 mg/kg elemental zinc a day.' },
      { text: '7 weeks, greasy scale on the scalp and salmon or pale patches in neck and groin folds, happy.', bucket: 'c', why: 'Seborrheic dermatitis. Emollient, a week of hydrocortisone 1% if inflamed.' },
      { text: '14 months, flaccid blisters that leave a collarette, sibling with crusted sores.', bucket: 't', why: 'Bullous impetigo: Gram stain and culture, because resistant staph changes the drug.' },
      { text: '11 months, rash only at the hips and leg elastics, new diaper brand.', bucket: 't', why: 'Allergic contact dermatitis: change the brand first, patch test if it returns.' },
      { text: '2 years, 5 days of fever, red lips and eyes, perineal skin peeling.', bucket: 'n', why: 'Kawasaki disease: perineal peeling comes before the fingers. Echo and IVIG.' },
      { text: '10 months, sharp plaques in the folds for 6 weeks, hydrocortisone 1% did nothing, father has scaly elbows.', bucket: 't', why: 'Napkin psoriasis: examine scalp, navel and nails; exclude strep and yeast.' },
      { text: '7 months, violet-brown firm lumps on convex skin after weeks of clobetasol cream.', bucket: 't', why: 'Granuloma gluteale: stop the steroid; biopsy if they grow or persist.' },
    ]} />
);

/* ───────────── 7. cmn-projector ───────────── */

const CMN_SITE_NAME: Record<CmnSite, string> = { head: 'Head', trunk: 'Trunk', arm: 'Arm', leg: 'Leg' };
/** Center of the nevus on the back view of the mannequin, in chart units, and units per cm for that age. */
const CMN_AT: Record<'infant' | 'adult', { k: number; at: Record<CmnSite, [number, number]> }> = {
  infant: { k: 4.8, at: { head: [65, 34], trunk: [65, 114], arm: [106, 106], leg: [79, 188] } },
  adult: { k: 1.41, at: { head: [65, 20], trunk: [65, 88], arm: [107, 78], leg: [80, 158] } },
};
function CmnBody({ who, cm, site, sats, others }: { who: 'infant' | 'adult'; cm: number; site: CmnSite; sats: number; others: number }) {
  const tone = useTone(); const m = CMN_AT[who]; const [x, y] = m.at[site]; const lim = { head: 26, trunk: 50, arm: 40, leg: 46 }[site] * (who === 'infant' ? 1 : 0.95); const wide = { head: 24, trunk: 25, arm: 8, leg: 10 }[site];
  const half = Math.max(0.9, (cm * m.k) / 2); const ry = Math.min(half, lim), rx = Math.min(half, wide); const c = lesionColor(tone, 'brown', 0.95);
  const dots = useMemo(() => { const R = rng(23); return Array.from({ length: 60 }, (_, i) => { const y = 74 + R() * 148; const u = R() - 0.5; return y > 124 && y < 170 ? [65 + u * 28, 100 - u * 40] : y >= 170 ? [65 + (i % 2 ? 14 : -14) + u * 9, y] : [65 + u * 42, y]; }); }, []);
  return (
    <div className="relative mx-auto w-full max-w-[150px]">
      <BodyMap age={who} views={['back']} title={`${who === 'infant' ? 'Newborn' : 'Adult'}: nevus ${cm} cm`} className="max-w-[150px]" />
      <svg viewBox="0 0 130 262" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        <path d={blob(x, y, ry, 0.22, 5, rx / Math.max(0.5, ry))} fill={c} stroke={mix(c, '#000000', 0.4)} strokeWidth={0.6} />
        {dots.slice(0, Math.min(60, sats)).map(([a, b], i) => <circle key={i} cx={a} cy={b} r={who === 'infant' ? 1.3 : 1.1} fill={c} />)}
        {others > 0 && dots.slice(40, 40 + Math.min(12, others)).map(([a, b], i) => <ellipse key={i} cx={a} cy={b} rx={3} ry={2.2} fill={c} />)}
      </svg>
    </div>
  );
}
function CmnProjector() {
  const [cm, setCm] = useState(8); const [site, setSite] = useState<CmnSite>('trunk'); const [sats, setSats] = useState(0); const [others, setOthers] = useState(0);
  const p = cmnPlan({ cm, site, satellites: sats, others });
  return (
    <Frame id="cmn-projector" title="Congenital nevus: how big will it be, and what follows?" sub="Size at birth times a growth factor gives the adult size. Size and number set the risk." src={['nb-cmnatlas', 'nb-cmndutch', 'nb-kinsler17', 'nb-waelchli', 'nb-aafpbirth']}>
      <Presets items={[{ l: 'Coin on the back', v: [2, 'trunk', 0, 0] as const }, { l: '8 cm, trunk', v: [8, 'trunk', 0, 0] as const }, { l: '14 cm leg, 6 satellites', v: [14, 'leg', 6, 0] as const }, { l: 'Bathing trunk', v: [26, 'trunk', 60, 0] as const }]} onPick={([a, b, c, d]) => { setCm(a); setSite(b); setSats(c); setOthers(d); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Largest diameter at birth" value={cm} min={0.5} max={40} step={0.5} unit=" cm" onChange={setCm} />
          <Segmented label="Site" value={site} options={names(CMN_SITE_NAME)} onChange={setSite} />
          <Slider label="Small satellite nevi" value={sats} min={0} max={80} onChange={setSats} hint={`Class ${p.sat}: S0 none, S1 under 20, S2 20 to 50, S3 over 50`} />
          <Slider label="Other medium-sized congenital nevi" value={others} min={0} max={10} onChange={setOthers} />
          <ToneBar />
        </div>
        <div className="min-w-0">
          <div className="grid grid-cols-2 gap-2 text-center text-xs text-muted-foreground"><CmnBody who="infant" cm={cm} site={site} sats={sats} others={others} /><CmnBody who="adult" cm={p.pas} site={site} sats={sats} others={others} /><span>At birth: {cm} cm</span><span>Adult: {p.pas} cm</span></div>
          <p className="mt-1 text-center text-xs text-muted-foreground">Each figure is scaled to its own height (50 cm and 170 cm).</p>
        </div>
      </div>
      <div className="mt-3 rounded-xl border-2 border-primary/50 p-3 text-sm" aria-live="polite"><b className="text-lg">{cm} cm x {GROWTH[site]} = {p.pas} cm: {p.cat.name}</b> ({p.cat.range}). Dutch risk class {p.risk} of V.</div>
      <div className="mt-2 flex flex-wrap gap-1" aria-hidden>{CMN_CATS.map((c) => <span key={c.id} className={cn('flex-1 rounded-md px-1 py-1 text-center text-[11px]', c.id === p.cat.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>{c.id}</span>)}</div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Verdict tone={p.tone} title={`Melanoma by age 16: ${p.melanoma.pct === 0 ? 'very low' : `about ${p.melanoma.pct}%`}`}>{`${p.melanoma.text}. Over a lifetime, small and medium nevi stay under 1%; giant nevi 2 to 6.3% across series.`}</Verdict>
        <Verdict tone={p.mri ? 'warn' : 'ok'} title={p.mri ? 'MRI of brain and spine: yes' : 'MRI: not for one nevus in a well baby'}>{p.mri ? 'More than one congenital nevus: scan in the first 6 months, before myelin hides the melanin (UK). Dutch guidance scans classes IV and V before 3 months, without anesthesia. In the UK cohort 21% were abnormal; melanoma was 12% with an abnormal scan and 1 to 2% with a normal one.' : 'Scan a single nevus only for seizures, a growing head, delay or a focal sign. A lesion over the lower spine follows the midline rules.'}</Verdict>
      </div>
      <Verdict tone="info" title="Care">{`${p.refer ? 'Refer to dermatology now' : 'Primary care can follow it'}. Photograph with a ruler. Feel the whole surface at each visit: a new firm lump, deep or on top, gets a biopsy. Surgery is for looks, function or a doubtful lump; taking it out has not been shown to prevent melanoma, which in babies with many nevi starts in the brain as often as in the skin.`}</Verdict>
    </Frame>
  );
}

/* ───────────── 8. midline-map ───────────── */

interface Spot { title: string; face?: string; body?: string; beneath: string; clues: string; scan: string; rule: string; tone: 'ok' | 'warn' | 'stop' }
const SPOTS: Spot[] = [
  { title: 'Scalp vertex or occiput', body: 'scalpB', beneath: 'Aplasia cutis, a small encephalocele or meningocele, dermoid cyst, heterotopic brain tissue.', clues: 'A ring of long dark hair (hair collar), a vascular stain, a soft or pulsating lump, a lump that swells with crying.', scan: 'MRI of the brain (ultrasound first is reasonable through the open fontanelle).', rule: 'Hair collar, stain or lump on the midline scalp: image first. No needle, no biopsy, no silver nitrate.', tone: 'stop' },
  { title: 'Between the brows (glabella)', face: 'glabella', beneath: 'Nasal dermoid, glioma, encephalocele. A flat blanching pink patch here is just a salmon patch.', clues: 'A lump, a pit, wide-set eyes, change with crying.', scan: 'MRI, with fine-cut CT of the skull base when bone detail is needed.', rule: 'Flat and blanching: reassure. Any lump: scan before surgery.', tone: 'warn' },
  { title: 'Bridge of the nose', face: 'nosebridge', beneath: 'Dermoid sinus (skin tract that can run through the skull base), glioma, encephalocele.', clues: 'A pit with a hair in it is diagnostic of a dermoid. An encephalocele swells when the jugular veins are pressed (Furstenberg sign); a glioma stays firm.', scan: 'Fine-cut CT of the skull base plus MRI.', rule: 'Never squeeze, probe, inject or biopsy. An open tract can lead to meningitis.', tone: 'stop' },
  { title: 'Tip of the nose', face: 'nosetip', beneath: 'The outer end of a dermoid sinus; more often a hemangioma.', clues: 'Pit, hair or cheesy discharge on the exact midline.', scan: 'CT and MRI as for the bridge. A plain hemangioma needs early treatment, not a scan.', rule: 'Look for the pit before you call it a blackhead.', tone: 'warn' },
  { title: 'Lower back, above the cleft', body: 'lowerBack', beneath: 'Tethered cord, lipoma of the cord, dermal sinus, split cord.', clues: 'Fatty lump, tuft of hair, hemangioma, tail or tag, scar-like skin, or two marks together.', scan: 'Ultrasound up to 3 months, MRI later. Strong markers go to MRI even after a normal ultrasound.', rule: 'A dimple above the cleft, or any lump: image. Never probe a sinus.', tone: 'stop' },
  { title: 'In the cleft (coccygeal pit)', body: 'buttocks', beneath: 'Nothing, nearly always.', clues: 'Under 5 mm wide, on the midline, inside the cleft, less than 2.5 cm from the anus, no other mark.', scan: 'None.', rule: 'All four true: no scan. One false: ultrasound.', tone: 'ok' },
];
function MidlineMap() {
  const [k, setK] = useState(0); const [cm, setCm] = useState(1.5); const [mm, setMm] = useState(3); const [mid, setMid] = useState(true); const [mark, setMark] = useState(false); const [wk, setWk] = useState(4);
  const s = SPOTS[k]; const d = dimple({ cm, mm, midline: mid, marker: mark }); const scan = spineScan(wk);
  const pickFace = (id: string) => { const i = SPOTS.findIndex((q) => q.face === id); if (i >= 0) setK(i); };
  const pickBody = (id: string) => { const i = SPOTS.findIndex((q) => q.body === id); if (i >= 0) setK(i); };
  const spot = (key: 'face' | 'body') => Object.fromEntries(SPOTS.filter((q) => q[key]).map((q) => [q[key] as string, q === s ? 1 : 0.35]));
  return (
    <Frame id="midline-map" title="Midline lesions: what may lie beneath" sub="Tap a shaded zone. The rule tells you what to order before anyone cuts." src={['nb-nasal', 'nb-acc', 'nb-dimple19', 'nb-aafpbirth']}>
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-[1.1fr_1fr]">
        <div className="grid min-w-0 grid-cols-2 items-center gap-2">
          <FaceMap marks={spot('face')} chosen={s.face ? [s.face] : []} onPick={pickFace} hue="violet" title="Face: tap the brow, the bridge or the tip of the nose" />
          <BodyMap age="infant" views={['back']} marks={spot('body')} chosen={s.body ? [s.body] : []} onPick={pickBody} hue="violet" title="Back: tap the scalp, lower back or cleft" className="max-w-[170px]" />
          <div className="col-span-2 flex flex-wrap gap-1.5">{SPOTS.map((q, i) => <button key={q.title} type="button" aria-pressed={i === k} onClick={() => setK(i)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', i === k ? 'border-primary bg-primary/15' : 'hover:border-primary')}>{q.title}</button>)}</div>
        </div>
        <div className="min-w-0"><Verdict tone={s.tone} title={s.rule}><Row k="Place">{s.title}</Row><Row k="Beneath">{s.beneath}</Row><Row k="Look for">{s.clues}</Row><Row k="Order">{s.scan}</Row></Verdict></div>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="mb-2 font-medium">Is this dimple simple?</div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="min-w-0 space-y-3">
            <Slider label="Distance from the anus" value={cm} min={0.5} max={6} step={0.1} unit=" cm" onChange={setCm} />
            <Slider label="Width" value={mm} min={1} max={12} unit=" mm" onChange={setMm} />
            <Slider label="Age today" value={wk} min={0} max={52} unit=" weeks" onChange={setWk} />
            <Toggle label="On the midline" on={mid} onChange={setMid} /><Toggle label="Hair tuft, stain, lump or tag beside it" on={mark} onChange={setMark} />
          </div>
          <div className="min-w-0">
            <svg viewBox="0 0 240 150" className="h-auto w-full max-w-[320px] text-foreground" role="img" aria-label="Distance chart for a sacral dimple">
              <title>{`Dimple ${mm} mm wide, ${cm} cm from the anus`}</title>
              <path d="M120,8 V142" stroke="currentColor" strokeOpacity={0.35} strokeDasharray="4 3" />
              <rect x={70} y={142 - 2.5 * 21} width={100} height={2.5 * 21} fill="hsl(150 55% 45% / .16)" /><path d={`M60,${142 - 2.5 * 21} H180`} stroke="hsl(150 55% 38%)" strokeWidth={1.2} /><text x={184} y={145 - 2.5 * 21} fontSize={9} fill="currentColor">2.5 cm</text>
              <circle cx={120} cy={142} r={4} fill="currentColor" opacity={0.6} /><text x={130} y={146} fontSize={9} fill="currentColor">anus</text>
              <circle cx={mid ? 120 : 142} cy={142 - cm * 21} r={Math.max(2, mm * 1.05)} fill={d.atypical ? 'hsl(350 70% 52%)' : 'hsl(150 55% 38%)'} />
              {mark && <g stroke="currentColor" strokeWidth={1.2}>{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${88 + i * 3},${142 - cm * 21} l${i - 2},-11`} />)}</g>}
              <text x={8} y={14} fontSize={9} fill="currentColor">toward the back</text>
            </svg>
            <Verdict tone={d.atypical ? 'warn' : 'ok'} title={d.atypical ? `Atypical: ${scan.test}` : 'Simple coccygeal pit: no scan'}>{d.atypical ? `${d.why.join('; ')}. At ${wk} weeks: ${scan.why}.` : 'Under 2.5 cm from the anus, under 5 mm, midline, nothing beside it.'}</Verdict>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. cal-counter ───────────── */

const NF_ITEMS: { id: Exclude<NfItem, 'cal'>; l: string; hint: string }[] = [
  { id: 'freckle', l: 'Freckles in armpit or groin', hint: '' }, { id: 'neurofibroma', l: '2 neurofibromas or 1 plexiform', hint: '' }, { id: 'optic', l: 'Optic pathway glioma', hint: '' },
  { id: 'eye', l: '2 Lisch nodules or 2 choroidal spots', hint: 'slit lamp or OCT' }, { id: 'bone', l: 'Sphenoid dysplasia, bowed tibia or pseudarthrosis', hint: '' }, { id: 'gene', l: 'NF1 variant in blood', hint: 'about 50% of reads' },
];
function CalCounter() {
  const [count, setCount] = useState(6); const [mm, setMm] = useState(9); const [post, setPost] = useState(false); const [items, setItems] = useState<NfItem[]>([]); const [parent, setParent] = useState(false);
  const r = calCheck({ count, mm, post, items, parent }); const limit = calLimit(post);
  const lesions = useMemo(() => { const u = 240 / 200; const R = rng(12); return scatter(count, 12, { x: 8, y: 8, w: 224, h: 130 }, clamp((mm * u) / 2, 2, 17), clamp((mm * u) / 2 + 0.6, 2.6, 18), 5).map((s): Lesion => ({ k: 'macule', hue: 'brown', s: 0.42, x: s.x, y: s.y, r: s.r, aspect: 1.15 + R() * 0.5, irr: 0.14, seed: s.seed, rot: R() * 90 })); }, [count, mm]);
  const flip = (id: NfItem) => setItems((q) => (q.includes(id) ? q.filter((x) => x !== id) : [...q, id]));
  return (
    <Frame id="cal-counter" title="Count the café-au-lait spots" sub="The size that counts changes at puberty. Two criteria make NF1; one is enough with an affected parent." src={['nb-nf21', 'nb-cals', 'nb-calnf25']}>
      <Presets items={[{ l: 'Newborn, 1 spot', v: { c: 1, m: 12, p: false, i: [] as NfItem[] } }, { l: '18 months, 7 spots', v: { c: 7, m: 11, p: false, i: [] as NfItem[] } }, { l: '5 years, freckles', v: { c: 8, m: 14, p: false, i: ['freckle'] as NfItem[] } }, { l: 'Teenager, small spots', v: { c: 6, m: 10, p: true, i: [] as NfItem[] } }]} onPick={(v) => { setCount(v.c); setMm(v.m); setPost(v.p); setItems(v.i); setParent(false); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={lesions} mm={200} title={`${count} café-au-lait spots about ${mm} mm across`} /><ToneBar />
          <p className="text-xs text-muted-foreground">On very dark skin the spots are only a shade darker: use side light or a Wood lamp.</p>
          <Slider label="Spots" value={count} min={0} max={14} onChange={setCount} /><Slider label="Greatest diameter of the spots" value={mm} min={2} max={28} unit=" mm" onChange={setMm} hint={`Counts only when larger than ${limit} mm`} />
        </div>
        <div className="min-w-0 space-y-2">
          <Toggle label="Past puberty" on={post} onChange={setPost} hint="Limit goes from 5 mm to 15 mm" /><Toggle label="A parent has NF1" on={parent} onChange={setParent} />
          {NF_ITEMS.map((q) => <Toggle key={q.id} label={q.l} hint={q.hint || undefined} on={items.includes(q.id)} onChange={() => flip(q.id)} />)}
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <Verdict tone={r.met ? 'stop' : r.calMet ? 'warn' : 'ok'} title={r.met ? 'Meets the 2021 criteria for NF1' : r.calMet ? 'One criterion: probable, not proven' : `${r.n} ${r.n === 1 ? 'criterion' : 'criteria'}: not NF1 today`}>
          {`${count} spots of ${mm} mm: ${r.calMet ? `six or more over ${limit} mm, so the spots count as one criterion.` : `the spot criterion needs six or more over ${limit} mm.`} ${r.met && r.pigmentOnly ? 'Spots and freckles alone can also be Legius syndrome (SPRED1); a gene test tells them apart.' : ''}`}
        </Verdict>
        <Verdict tone="info" title="Next step">{r.met ? 'Genetics or an NF clinic, with an eye exam. The follow-up plan is in the topic on neurocutaneous disease.' : r.calMet ? 'Eye exam and a gene test, or a full skin and eye check each year. In one study 80% of children under 29 months with more than six spots had NF1.' : count >= 2 ? 'Measure and photograph. Look again at 12 and 18 months, and at each well visit: spots appear in the first years.' : 'One spot is a normal finding, commoner in Black babies (18% of newborns, against 0.3% of white newborns). A large one with bone pain, fractures or early puberty raises McCune-Albright syndrome.'}</Verdict>
      </div>
    </Frame>
  );
}

export const TOOLS_NB: Record<string, () => ReactElement> = {
  'newborn-clock': () => <NewbornClock />,
  'preterm-skin': () => <PretermSkin />,
  'neonate-blister': () => <NeonateBlister />,
  'hsv-dose': () => <HsvDose />,
  'muffin-workup': () => <MuffinWorkup />,
  'diaper-reader': () => <DiaperReader />,
  'red-flag-diaper': () => <RedFlagDiaper />,
  'cmn-projector': () => <CmnProjector />,
  'midline-map': () => <MidlineMap />,
  'cal-counter': () => <CalCounter />,
};
