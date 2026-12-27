/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type KeyboardEvent, type ReactElement } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Cite } from '@/components/ui/Cite';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { SkinSection } from '@/components/skin/Section';
import { REGION_NAME, type Age } from '@/lib/body';
import { TONES, clampTone, lesionColor, mix, rng } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  ARROWS, CLASS, CUP, DZ_NAME, JOBS, MONITOR, NBUVB, PACK, STEROIDS, STITCH, VEHICLES,
  absorb, band, bleachMl, bleachPct, bsa, clamp, decrement, drugsFor, ellipse, emlaMax, emulsionName, erythema, ftuFor, highDays, lidoMax, longTaper, melaninPass, minToSed, mlOf, nbFromMed, nbNext, offLines, pickNonsteroid,
  reachY, round, shieldPass, skinPerKg, spfAt, spfBlocked, startDose, steroidWarnings, sunscreenG, threeWeek, totalDays, totalMg, tube, vehicleFit,
  type Dz, type Eryth, type FtuAge, type MonDrug, type NbState, type NodeId, type NsDisease, type NsSite, type Shield, type Step, type StitchSite, type VehicleId,
} from '@/lib/clinical/tx';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 45%)';
const BLUE = 'hsl(212 75% 50%)';
const VIOLET = 'hsl(275 55% 52%)';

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
const Chip = ({ on, onClick, children, hue }: { on: boolean; onClick: () => void; children: string; hue?: number }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition hover:border-primary', on && 'border-primary bg-primary/10')} style={hue !== undefined && on ? { borderColor: `hsl(${hue} 70% 45%)`, background: `hsl(${hue} 70% 50% / .16)` } : undefined}>{children}</button>
);
const pressable = (fn: () => void) => ({ role: 'button', tabIndex: 0, onClick: fn, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });
const TWO = 'grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]';

/* ───────────── 1. steroid-ladder ───────────── */
const MOLECULES = ['clobetasol propionate', 'fluocinonide', 'betamethasone dipropionate', 'mometasone furoate', 'betamethasone valerate', 'triamcinolone acetonide', 'fluticasone propionate', 'desoximetasone', 'fluocinolone acetonide', 'desonide', 'hydrocortisone'];
const SITE_OK: { s: string; lo: number }[] = [{ s: 'Eyelid', lo: 7 }, { s: 'Face, folds', lo: 6 }, { s: 'Diaper area', lo: 6 }, { s: 'Trunk, limbs', lo: 3 }, { s: 'Palm, sole', lo: 1 }];
function SteroidLadder() {
  const [c, setC] = useState(4); const [mol, setMol] = useState('triamcinolone acetonide');
  const info = CLASS[c]; const rows = STEROIDS.filter((r) => r.d.startsWith(mol)); const inClass = STEROIDS.filter((r) => r.c === c); const lo = Math.min(...rows.map((r) => r.c)), hi = Math.max(...rows.map((r) => r.c));
  return (
    <Frame id="steroid-ladder" title="The seven rungs" sub="Slide through the classes, then follow one molecule as its vehicle changes." src={['tx-msdpotency', 'tx-aafp21', 'tx-clobelabel', 'tx-davari20']}>
      <div className={TWO}>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 226" className="h-auto w-full" role="group" aria-label={`Ladder of seven potency classes, class ${info.name} chosen`}>
            <title>{`Potency ladder; class ${info.name} is chosen`}</title>
            {[1, 2, 3, 4, 5, 6, 7].map((k) => {
              const y = 4 + (k - 1) * 31; const w = 340 - (k - 1) * 29; const h = CLASS[k].hue; const names = STEROIDS.filter((r) => r.c === k); const hit = rows.filter((r) => r.c === k);
              return (
                <g key={k} {...pressable(() => setC(k))} aria-label={`Class ${CLASS[k].name}`} className="cursor-pointer outline-none">
                  <rect x={8} y={y} width={w} height={27} rx={6} fill={`hsl(${h} 72% 50%)`} opacity={c === k ? 0.42 : 0.16} stroke={c === k ? `hsl(${h} 72% 42%)` : 'none'} strokeWidth={1.6} />
                  <text x={16} y={y + 17} fontSize={11} fontWeight={700} fill="currentColor">{CLASS[k].name}</text>
                  <text x={104} y={y + 17} fontSize={9} fill="currentColor" opacity={0.85}>{k > 5 ? (k === 6 ? 'desonide cream' : 'hydrocortisone') : names[0].d.split(' ')[0] + (names[1] ? `, ${names[1].d.split(' ')[0]}` : '')}</text>
                  {hit.map((r, i) => <circle key={r.v} cx={w - 8 - i * 13} cy={y + 13.5} r={5} fill={`hsl(${h} 72% 40%)`} stroke="#ffffff" strokeWidth={1.2} />)}
                </g>
              );
            })}
          </svg>
          <Slider label="Class" value={c} min={1} max={7} onChange={(v) => setC(clamp(v, 1, 7))} hint="1 strongest, 7 mildest" accent={`hsl(${info.hue} 70% 45%)`} />
          <div>
            <div className="mb-1.5 text-sm font-medium">Follow one molecule (dots on the ladder)</div>
            <div className="flex flex-wrap gap-1.5">{MOLECULES.map((m) => <Chip key={m} on={mol === m} onClick={() => { setMol(m); setC(STEROIDS.find((r) => r.d.startsWith(m))?.c ?? 4); }}>{m}</Chip>)}</div>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone="info" title={`Class ${info.name}`}>
            <p><b>Use:</b> {info.use}.</p><p><b>Not on:</b> {info.notOn}.</p><p><b>How long:</b> {info.days}.</p><p><b>Children:</b> {info.child}</p>
          </Verdict>
          <div className="rounded-xl border p-3 text-sm">
            <div className="mb-1 font-semibold">In this class</div>
            <ul className="space-y-0.5">{inClass.map((r) => <li key={r.d + r.s + r.v}>{r.d} <b>{r.s}</b> <span className="text-muted-foreground">{r.v}</span></li>)}</ul>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs" aria-label="Sites this class suits">{SITE_OK.map((s) => { const ok = s.s === 'Palm, sole' ? c <= 3 : c >= s.lo; return <span key={s.s} className="rounded-md px-2 py-1 font-medium" style={{ background: ok ? 'hsl(150 60% 40% / .18)' : 'hsl(350 70% 50% / .14)' }}>{ok ? '✓' : '✕'} {s.s}</span>; })}</div>
          <Verdict tone={hi > lo ? 'warn' : 'ok'} title={hi > lo ? `${mol}: class ${lo} to ${hi}` : `${mol}: one class here`}>
            {rows.map((r) => <div key={r.d + r.s + r.v}>{r.s} {r.v}: class {r.c}</div>)}
            <p className="mt-1">{hi > lo ? 'Same molecule, different rung. An ointment holds water in and pushes more drug through. Percent signs do not compare two drugs: write drug, strength AND vehicle.' : 'Compare another drug to see the vehicle move the class.'}</p>
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. ftu-planner ───────────── */
const FAGE: { v: FtuAge; l: string; b: Age }[] = [{ v: 'm3', l: '3-6 mo', b: 'infant' }, { v: 'y1', l: '1-2 y', b: 'infant' }, { v: 'y3', l: '3-5 y', b: 'child' }, { v: 'y6', l: '6-10 y', b: 'child' }, { v: 'adult', l: 'Over 10', b: 'adult' }];
interface FtuIn { age: FtuAge; ids: string[]; freq: number; days: number; cls: number }
const FTU_CASES: { l: string; v: FtuIn }[] = [
  { l: 'Baby, cheeks and shins', v: { age: 'm3', ids: ['cheeks', 'shin'], freq: 2, days: 7, cls: 6 } },
  { l: 'Girl, 4, all creases', v: { age: 'y3', ids: ['antecubital', 'popliteal', 'neck', 'wrist', 'ankle'], freq: 1, days: 10, cls: 5 } },
  { l: 'Man, both arms and legs', v: { age: 'adult', ids: ['armF', 'armB', 'antecubital', 'elbow', 'forearmF', 'forearmB', 'wrist', 'palm', 'handB', 'thighF', 'thighB', 'knee', 'popliteal', 'shin', 'calf', 'ankle', 'foot', 'sole'], freq: 2, days: 14, cls: 4 } },
  { l: 'Woman, palms', v: { age: 'adult', ids: ['palm'], freq: 2, days: 14, cls: 1 } },
];
function Finger({ ftu }: { ftu: number }) {
  const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T]; const n = Math.min(12, Math.ceil(ftu)); const last = ftu - Math.floor(ftu);
  return (
    <svg viewBox="0 0 330 74" className="h-auto w-full" role="img" aria-label={`${round(ftu, 1)} fingertip units for one application`}>
      <title>{`${round(ftu, 1)} fingertip units drawn as strips of cream on fingertips`}</title>
      {Array.from({ length: n }, (_, i) => { const part = i === n - 1 && last > 0.02 && ftu < 12 ? last : 1; return (
        <g key={i} transform={`translate(${4 + i * 27} 2)`}>
          <path d="M2,70 V14 Q2,1 12,1 Q22,1 22,14 V70 Z" fill={t.base} stroke={t.line} strokeWidth={0.8} /><path d="M3,38 q9,3 18,0 M3,41 q9,3 18,0" stroke={t.line} strokeWidth={0.8} fill="none" />
          <path d={`M12,37 V${(37 - 29 * part).toFixed(1)}`} stroke="#ffffff" strokeWidth={6} strokeLinecap="round" /><path d={`M12,37 V${(37 - 29 * part).toFixed(1)}`} stroke="#cfd6de" strokeWidth={1} strokeDasharray="2 3" />
        </g>); })}
      {ftu > 12 && <text x={328} y={70} textAnchor="end" fontSize={11} fontWeight={700} fill="currentColor">{`+ ${round(ftu - 12, 1)} more`}</text>}
      {n === 0 && <text x={165} y={40} textAnchor="middle" fontSize={11} fill="currentColor">Paint the chart to see the fingertips</text>}
    </svg>
  );
}
function FtuPlanner() {
  const [q, setQ] = useState<FtuIn>(FTU_CASES[1].v); const [name, setName] = useState(FTU_CASES[1].l); const [both, setBoth] = useState(true); const [big, setBig] = useState(true); const [scalp, setScalp] = useState(false);
  const up = (p: Partial<FtuIn>) => { setQ((s) => ({ ...s, ...p })); setName(''); };
  const pick = (id: string) => { if (id === 'scalp' || id === 'scalpB') { setScalp(true); return; } setScalp(false); up({ ids: q.ids.includes(id) ? q.ids.filter((x) => x !== id) : [...q.ids, id] }); };
  const g1 = big ? 0.5 : 0.4; const f = ftuFor(q.age, q.ids, both); const day = f * g1 * q.freq; const total = day * q.days; const t = tube(total); const warn = steroidWarnings(q.age, q.cls, q.ids, day * 7, q.days);
  const limb = q.ids.some((i) => /arm|ante|elbow|wrist|palm|hand|thigh|knee|pop|shin|calf|ankle|foot|sole/i.test(i));
  const marks = Object.fromEntries(q.ids.map((i) => [i, 0.55]));
  const what = STEROIDS.find((r) => r.c === q.cls); const veh = q.ids.length > 0 && q.ids.every((i) => i === 'palm' || i === 'sole') ? 'ointment' : 'ointment or cream';
  return (
    <Frame id="ftu-planner" title="Paint it, count the fingertips, write the tube" sub="Tap the rash on the chart. Everything else follows." src={['tx-ftuleaf', 'tx-ftu', 'tx-aafp21', 'tx-clobelabel', 'tx-nps']}>
      <Presets items={FTU_CASES} on={name} onPick={(v, l) => { setQ(v); setName(l); setBoth(true); setScalp(false); }} />
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><ToneBar /><Button variant="outline" onClick={() => { up({ ids: [] }); setScalp(false); }}><RotateCcw className="h-4 w-4" /> Clear</Button></div>
      <Segmented label="Age" value={q.age} options={FAGE.map((a) => ({ v: a.v, l: a.l }))} onChange={(v) => up({ age: v })} />
      <div className={cn(TWO, 'mt-3')}>
        <div className="min-w-0">
          <BodyMap age={FAGE.find((a) => a.v === q.age)?.b ?? 'child'} marks={marks} chosen={q.ids} onPick={pick} title="Tap the areas that need treatment" />
          <p className="mt-1 text-center text-xs text-muted-foreground" aria-live="polite">{scalp ? 'The fingertip tables leave the scalp out: use a solution, foam or shampoo and prescribe by the bottle.' : q.ids.length ? q.ids.map((i) => REGION_NAME[i]).join(', ') : 'Nothing painted yet'}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Finger ftu={f} />
          <div className="grid grid-cols-3 gap-2"><Stat label="FTU each time" value={round(f, 1)} /><Stat label="Grams a day" value={round(day, 1)} /><Stat label="Whole course" value={`${round(total)} g`} tone={BLUE} /></div>
          <Verdict tone={f === 0 ? 'info' : warn.length ? 'warn' : 'ok'} title={f === 0 ? 'Paint at least one area' : `Dispense ${t.n > 1 ? `${t.n} x ` : ''}${t.size} g`}>
            {f > 0 && <p>{`${round(f, 1)} FTU x ${g1} g x ${q.freq} a day x ${q.days} days = ${round(total)} g.`}</p>}
            {warn.map((w) => <p key={w} className="mt-1">▲ {w}</p>)}
          </Verdict>
          {f > 0 && <div className="rounded-xl border-2 border-dashed p-3 text-sm"><div className="text-xs uppercase tracking-wide text-muted-foreground">On the prescription</div><p><b>{`${what?.d ?? 'steroid'} ${what?.s ?? ''} ${veh}`}</b>, {`${t.n > 1 ? `${t.n} x ` : ''}${t.size} g`}.</p><p>{`${round(f, 1)} fingertips in a thin film to ${q.ids.length > 5 ? 'the marked areas' : q.ids.map((i) => REGION_NAME[i]).join(', ')}, ${q.freq === 1 ? 'once' : 'twice'} a day for ${q.days} days, then stop when flat. Moisturizer every day.`}</p></div>}
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Slider label="Steroid class" value={q.cls} min={1} max={7} onChange={(v) => up({ cls: clamp(v, 1, 7) })} hint={CLASS[q.cls].name} accent={`hsl(${CLASS[q.cls].hue} 70% 45%)`} />
        <Slider label="Days" value={q.days} min={1} max={28} onChange={(v) => up({ days: v })} />
        <Segmented label="How often" value={String(q.freq)} options={[{ v: '1', l: 'Once a day' }, { v: '2', l: 'Twice a day' }]} onChange={(v) => up({ freq: Number(v) })} />
        <Segmented label="Whose fingertip?" value={big ? 'm' : 'f'} options={[{ v: 'm', l: 'Man, 0.5 g' }, { v: 'f', l: 'Woman, 0.4 g' }]} onChange={(v) => setBig(v === 'm')} />
        {limb && <Toggle label="Both arms, both legs" on={both} onChange={setBoth} hint="Off: one side only" />}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">The unit is always an adult fingertip, whoever is treated. Table values are for whole areas; the split into smaller regions is ours.</p>
    </Frame>
  );
}

/* ───────────── 3. absorption-map ───────────── */
function AbsorptionMap() {
  const [id, setId] = useState('groin'); const [age, setAge] = useState<Age>('infant'); const [broken, setBroken] = useState(false); const [occ, setOcc] = useState(false);
  const a = absorb(id); const kg = age === 'infant' ? 5 : age === 'child' ? 16 : 70; const cm = age === 'infant' ? 58 : age === 'child' ? 102 : 170; const spk = skinPerKg(cm, kg); const rel = spk / skinPerKg(170, 70);
  const shade = (v: number) => clamp((Math.log10(v) + 1.4) / 2.9, 0.05, 1);
  const marks = Object.fromEntries(Object.keys(REGION_NAME).map((r) => [r, absorb(r) !== null ? shade(absorb(r) ?? 1) : 0.42]));
  const list: [string, number][] = [['Eyelids, genitals', 30], ['Face', 7], ['Armpit', 4], ['Forearm', 1], ['Palm', 0.1], ['Sole', 0.05]];
  return (
    <Frame id="absorption-map" title="Same cream, different dose" sub="Share of hydrocortisone that goes through, by site. Tap a region." src={['tx-dncort', 'tx-nps', 'tx-sptcs', 'tx-stripped', 'tx-hpa18']}>
      <div className="mb-3"><ToneBar /></div>
      <div className={TWO}>
        <div className="min-w-0"><BodyMap age={age} marks={marks} chosen={[id]} onPick={setId} hue="violet" title="Skin absorption by region, darker means more" /><p className="mt-1 text-center text-xs text-muted-foreground">Darker = more gets in. Regions with no measurement are drawn like the forearm.</p></div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={(a ?? 1) >= 4 ? 'warn' : 'info'} title={`${REGION_NAME[id].charAt(0).toUpperCase()}${REGION_NAME[id].slice(1)}: ${a === null ? 'no figure in the table' : `${a}% goes in`}`}>
            {a === null ? 'Treat it like the forearm, about 1%, unless it is a fold.' : a === 1 ? 'The yardstick: about 1 part in 100 goes through.' : a > 1 ? `${round(a)} times the forearm. A mild steroid here does the work of a strong one elsewhere.` : `${round(1 / a)} times less than the forearm. A mild steroid does nothing here.`}
          </Verdict>
          <svg viewBox="0 0 330 140" className="h-auto w-full" role="img" aria-label="Bars of absorption by site on a logarithmic scale"><title>Percent absorbed by site, logarithmic scale</title>
            {list.map(([n, v], i) => { const w = ((Math.log10(v) + 1.6) / 3.2) * 190; return <g key={n}><text x={96} y={16 + i * 22} textAnchor="end" fontSize={10} fill="currentColor">{n}</text><rect x={102} y={6 + i * 22} width={w} height={14} rx={3} fill={VIOLET} opacity={0.35 + i * -0.03 + (v > 1 ? 0.35 : 0)} /><text x={107 + w} y={17 + i * 22} fontSize={10} fontWeight={700} fill="currentColor">{`${v}%`}</text></g>; })}
          </svg>
          <div className="grid grid-cols-2 gap-2"><Toggle label="Broken barrier" on={broken} onChange={setBroken} /><Toggle label="Occlusion" on={occ} onChange={setOcc} /></div>
          {broken && <Verdict tone="warn" title="2 to 10 times more">Inflamed, scaling or stripped skin lets far more through. With the horny layer taped off, 78 to 91% of a dose went in within hours, against 1 to 2% through whole skin.</Verdict>}
          {occ && <Verdict tone="warn" title="More, and no single number">A diaper, plastic wrap, a glove or a tight fold drives absorption up; sources disagree on how much. Use it on purpose for hands and thick plaques, never by accident in the groin.</Verdict>}
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Segmented label="Body" value={age} options={[{ v: 'infant', l: 'Infant 5 kg' }, { v: 'child', l: 'Child 16 kg' }, { v: 'adult', l: 'Adult 70 kg' }]} onChange={setAge} />
        <Verdict tone={rel > 1.5 ? 'warn' : 'info'} title={`${round(spk)} cm² of skin for each kg: ${round(rel, 1)} x adult`}>{rel > 1.2 ? 'More skin per kilogram means a bigger dose per kilogram from the same film. In a pooled set of 522 children, 3.8% showed adrenal suppression: 6.6% on potent, 2% on mild steroids.' : 'The adult is the reference.'}</Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 4. vehicle-lab ───────────── */
function VehicleLab() {
  const [oil, setOil] = useState(50); const [base, setBase] = useState<'emulsion' | 'gel' | 'foam' | 'solution' | 'paste'>('emulsion'); const [job, setJob] = useState('hairy scalp');
  const v: VehicleId = base === 'emulsion' ? emulsionName(oil) : base; const V = VEHICLES[v]; const fit = vehicleFit(v, job); const wo = oil > 50;
  const drops = useMemo(() => { const R = rng(23); return Array.from({ length: 90 }, () => ({ x: 8 + R() * 164, y: 8 + R() * 120, r: 2.2 + R() * 5 })); }, []);
  const minor = wo ? 100 - oil : oil; const n = base === 'emulsion' ? Math.round((minor / 50) * 80) : 0; const water = '#8cc7ea', fat = '#f3d98a';
  const bar = (l: string, k: number, words: string[]) => <div key={l} className="flex items-center gap-2 text-xs"><span className="w-24 shrink-0 text-muted-foreground">{l}</span><span className="flex gap-0.5" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className={cn('h-2.5 w-6 rounded-sm', i < k ? 'bg-primary' : 'bg-muted')} />)}</span><span className="font-medium">{words[k]}</span></div>;
  return (
    <Frame id="vehicle-lab" title="Build the vehicle" sub="Slide oil against water, or change the base, then give it a job." src={['tx-dnvehicle', 'tx-vehicle23', 'tx-aafp21']}>
      <div className={TWO}>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 330 136" className="h-auto w-full" role="img" aria-label={`Microscopic view of ${V.name.toLowerCase()}`}><title>{`Under the lens: ${V.name}. ${V.made}.`}</title>
            <defs><clipPath id="txveh"><rect x={0} y={0} width={180} height={136} rx={10} /></clipPath></defs>
            <g clipPath="url(#txveh)">
              <rect width={180} height={136} fill={base === 'emulsion' ? (wo ? fat : water) : base === 'paste' ? fat : water} opacity={base === 'foam' ? 0.35 : 1} />
              {drops.slice(0, n).map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={wo ? water : fat} stroke="#ffffff" strokeWidth={0.7} />)}
              {base === 'gel' && Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${i * 22 - 8},0 q18,34 0,68 t0,68 M0,${i * 17} q45,-12 90,0 t90,0`} fill="none" stroke="#3f6fa8" strokeWidth={1.2} opacity={0.5} />)}
              {base === 'foam' && drops.slice(0, 48).map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r * 2} fill="#ffffff" fillOpacity={0.75} stroke="#5a93bd" strokeWidth={0.9} />)}
              {base === 'paste' && drops.map((d, i) => <path key={i} d={`M${d.x},${d.y} l${d.r},${-d.r * 0.7} l${d.r * 0.8},${d.r * 0.9} l${-d.r * 0.7},${d.r * 0.8}z`} fill="#ffffff" stroke="#b9b1a0" strokeWidth={0.5} />)}
              {base === 'solution' && drops.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={1.1} fill="#24476e" />)}
            </g>
            <g transform="translate(196 0)" fontSize={9.5} fill="currentColor">
              <rect x={0} y={70} width={128} height={14} fill="#e9b7a0" /><rect x={0} y={84} width={128} height={46} fill="#dc9a84" opacity={0.7} />
              <rect x={0} y={70 - 4 - V.occl * 5} width={128} height={4 + V.occl * 5} rx={2} fill={base === 'emulsion' ? mix(water, fat, oil / 100) : base === 'paste' ? '#efe3c4' : water} opacity={0.9} />
              {[18, 46, 74, 102].map((x) => <path key={x} d={`M${x},100 V${V.occl >= 2 ? 88 : V.occl === 1 ? 66 : 44}`} stroke={BLUE} strokeWidth={1.6} fill="none" strokeDasharray="3 2" />)}
              {V.occl >= 2 ? [18, 46, 74, 102].map((x) => <path key={x} d={`M${x - 4},88 h8`} stroke={BLUE} strokeWidth={2} />) : [18, 46, 74, 102].map((x) => { const y = V.occl === 1 ? 66 : 44; return <path key={x} d={`M${x - 3},${y + 4} l3,-5 l3,5`} stroke={BLUE} strokeWidth={1.4} fill="none" />; })}
              <text x={0} y={12} fontWeight={700}>{V.name}</text><text x={0} y={25}>{V.occl >= 2 ? 'water held in' : V.occl === 1 ? 'some water escapes' : 'water evaporates'}</text><text x={64} y={122} textAnchor="middle">skin</text>
            </g>
          </svg>
          <Segmented label="Base" value={base} options={[{ v: 'emulsion', l: 'Oil + water' }, { v: 'gel', l: 'Gel' }, { v: 'foam', l: 'Foam' }, { v: 'solution', l: 'Solution' }, { v: 'paste', l: 'Paste' }]} onChange={setBase} />
          {base === 'emulsion' && <Slider label="Oil" value={oil} min={10} max={100} step={5} unit="%" onChange={setOil} hint={`${wo ? 'Water drops in oil' : oil === 50 ? 'Half and half' : 'Oil drops in water'}: ${V.name.toLowerCase()}`} />}
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border p-3"><div className="font-semibold">{V.name}</div><p className="text-sm text-muted-foreground">{V.made}.</p>
            <div className="mt-2 space-y-1.5">{bar('Seals', V.occl, ['no', 'a little', 'well', 'most'].slice(0, 4))}{bar('Spreads', V.spread, ['stiff', 'greasy', 'easy', 'runs'])}{bar('Stings raw skin', V.sting, ['rarely', 'a little', 'often', 'yes'])}</div>
            <p className="mt-2 text-sm"><b>Preservative:</b> {V.preserv}.</p><p className="mt-1 text-sm">{V.note}</p></div>
          <div><div className="mb-1.5 text-sm font-medium">The job</div><div className="flex flex-wrap gap-1.5">{JOBS.map((j) => <Chip key={j} on={job === j} onClick={() => setJob(j)}>{j}</Chip>)}</div></div>
          <Verdict tone={fit === 'good' ? 'ok' : fit === 'bad' ? 'stop' : 'info'} title={fit === 'good' ? `${V.name} fits: ${job}` : fit === 'bad' ? `Wrong tool: ${job}` : `Possible, not first choice: ${job}`}>{`Best here: ${(Object.keys(VEHICLES) as VehicleId[]).filter((k) => vehicleFit(k, job) === 'good').map((k) => VEHICLES[k].name.toLowerCase()).join(', ') || 'ask what the patient will use'}.`}</Verdict>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Ointment is about 80% oil and cream about half (DermNet). Where cream turns to lotion on the slider is ours.</p>
    </Frame>
  );
}

/* ───────────── 5. nonsteroid-picker ───────────── */
const NS_AGES = [0.25, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 30, 60];
interface NsIn { i: number; dx: NsDisease; site: NsSite; months: number }
const NS_CASES: { l: string; v: NsIn }[] = [
  { l: 'Baby 6 mo, eyelids', v: { i: 1, dx: 'ad', site: 'face', months: 1 } }, { l: 'Girl 3 y, psoriasis in folds', v: { i: 4, dx: 'psoriasis', site: 'fold', months: 3 } },
  { l: 'Teen 14, vitiligo on the face', v: { i: 13, dx: 'vitiligo', site: 'face', months: 6 } }, { l: 'Man 30, scalp scale', v: { i: 16, dx: 'sebderm', site: 'scalp', months: 2 } },
];
function NonsteroidPicker() {
  const [q, setQ] = useState<NsIn>(NS_CASES[0].v); const [name, setName] = useState(NS_CASES[0].l); const up = (p: Partial<NsIn>) => { setQ((s) => ({ ...s, ...p })); setName(''); };
  const ageY = NS_AGES[clamp(q.i, 0, NS_AGES.length - 1)]; const res = pickNonsteroid(ageY, q.dx, q.site); const best = res.filter((r) => r.fit > 0); const ageL = ageY < 1 ? `${Math.round(ageY * 12)} months` : `${ageY} years`;
  return (
    <Frame id="nonsteroid-picker" title="When you do not want a steroid" sub="Age, disease and site against the US labels of December 2026." src={['tx-crisalabel', 'tx-roflabel', 'tx-rof26', 'tx-roffoam', 'tx-taplabel', 'tx-taclabel', 'tx-pimelabel', 'tx-ruxlabel', 'tx-delgolabel', 'tx-delgoteen']}>
      <Presets items={NS_CASES} on={name} onPick={(v, l) => { setQ(v); setName(l); }} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label={`Age: ${ageL}`} value={q.i} min={0} max={NS_AGES.length - 1} onChange={(v) => up({ i: v })} hint="Slide from 3 months to 60 years" />
        <Slider label="Months of treatment ahead" value={q.months} min={1} max={12} onChange={(v) => up({ months: v })} />
        <Segmented label="Disease" value={q.dx} options={[{ v: 'ad', l: 'Atopic' }, { v: 'psoriasis', l: 'Psoriasis' }, { v: 'sebderm', l: 'Seborrheic' }, { v: 'vitiligo', l: 'Vitiligo' }, { v: 'hand', l: 'Hand eczema' }]} onChange={(v) => up({ dx: v })} />
        <Segmented label="Site" value={q.site} options={[{ v: 'face', l: 'Face' }, { v: 'fold', l: 'Fold' }, { v: 'body', l: 'Body, hands' }, { v: 'scalp', l: 'Scalp' }]} onChange={(v) => up({ site: v })} />
      </div>
      <div className="mt-3 space-y-2" aria-live="polite">
        {!best.length && <Verdict tone="stop" title="No non-steroid is labeled here">{q.dx === 'ad' && ageY < 0.25 ? 'Under 3 months: moisturizer and a class VII steroid in short bursts.' : q.site === 'scalp' ? 'Use a steroid solution or foam, or an antifungal shampoo for seborrheic scale.' : 'Go back to the steroid ladder, or refer for off-label use.'}</Verdict>}
        {res.map(({ drug, fit, why }) => { const lim = q.months > 1 && drug.box; return (
          <div key={drug.id} className={cn('rounded-xl border p-3 text-sm', !fit && 'opacity-55')} style={fit ? { borderLeft: `5px solid ${fit === 2 ? GREEN : AMBER}` } : undefined}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3"><b>{drug.name}</b><span className="text-xs text-muted-foreground">{drug.cls}{drug.box ? ', boxed warning' : ''}</span></div>
            <p>{why} {fit > 0 && `${drug.how}.`}</p>{fit > 0 && <p className="text-muted-foreground">{drug.watch}.{lim ? ` ${q.months} months: plan breaks, the label is for short, broken use.` : ''}</p>}<Cite ids={[drug.src]} className="mt-1" />
          </div>); })}
      </div>
    </Frame>
  );
}

/* ───────────── 6. bleach-bath ───────────── */
const TUBS: { l: string; v: { L: number; s: number } }[] = [{ l: 'Full tub, 40 gal', v: { L: 150, s: 6 } }, { l: 'Half tub', v: { L: 75, s: 6 } }, { l: 'Baby tub, 10 L', v: { L: 10, s: 6 } }, { l: 'Strong bleach 8.25%', v: { L: 150, s: 8.25 } }];
function BleachBath() {
  const [L, setL] = useState(150); const [s, setS] = useState(6); const [mL, setM] = useState(120); const [name, setName] = useState(TUBS[0].l);
  const maxM = L <= 20 ? 60 : 480; const m = clamp(mL, 0, maxM); const p = bleachPct(m, s, L); const want = bleachMl(0.005, s, L); const ok = p >= 0.003 && p <= 0.0065; const cups = m / CUP;
  const pos = clamp((p / 0.02) * 300, 0, 300);
  return (
    <Frame id="bleach-bath" title="Mix the bleach bath" sub="Aim near 0.005%, the strength the trials used." src={['tx-bleach17', 'tx-bakaa22', 'tx-aaptx', 'tx-aaaaibleach']}>
      <Presets items={TUBS} on={name} onPick={(v, l) => { setL(v.L); setS(v.s); setM(Math.round(bleachMl(0.005, v.s, v.L) / 5) * 5); setName(l); }} />
      <div className={TWO}>
        <div className="min-w-0">
          <svg viewBox="0 0 330 170" className="h-auto w-full" role="img" aria-label={`Tub with ${L} liters and ${m} mL of bleach`}><title>{`${L} liters of water with ${m} mL of ${s}% bleach makes ${p.toFixed(4)}%`}</title>
            <path d="M20,60 H310 L292,140 Q288,156 270,156 H60 Q42,156 38,140 Z" fill="none" stroke="currentColor" strokeWidth={3} />
            <path d={`M${20 + (1 - clamp(L / 180, 0.12, 1)) * 15},${66 + (1 - clamp(L / 180, 0.12, 1)) * 74} H${310 - (1 - clamp(L / 180, 0.12, 1)) * 15} L292,140 Q288,153 270,153 H60 Q42,153 38,140 Z`} fill={ok ? 'hsl(195 80% 60%)' : p > 0.0065 ? 'hsl(68 85% 55%)' : 'hsl(205 60% 78%)'} opacity={0.55} />
            <g transform="translate(236 6)"><rect x={0} y={4} width={40} height={46} rx={4} fill="none" stroke="currentColor" strokeWidth={1.6} /><rect x={2} y={48 - (m / maxM) * 40} width={36} height={(m / maxM) * 40} fill="hsl(55 80% 60%)" />{[0.25, 0.5, 0.75].map((k) => <path key={k} d={`M0,${48 - k * 40} h8`} stroke="currentColor" />)}<text x={46} y={30} fontSize={11} fontWeight={700} fill="currentColor">{`${m} mL`}</text></g>
            <text x={165} y={118} textAnchor="middle" fontSize={17} fontWeight={700} fill="currentColor">{`${p.toFixed(4)}%`}</text><text x={165} y={134} textAnchor="middle" fontSize={10} fill="currentColor">{`${L} L of lukewarm water`}</text>
          </svg>
          <svg viewBox="0 0 330 44" className="h-auto w-full" role="img" aria-label="Strength scale"><title>Strength on a scale from 0 to 0.02 percent</title>
            <rect x={15} y={8} width={300} height={10} rx={5} fill="currentColor" opacity={0.12} /><rect x={15 + 45} y={8} width={52.5} height={10} fill={GREEN} opacity={0.6} /><path d={`M${15 + pos},4 v18`} stroke={ok ? GREEN : RED} strokeWidth={3} />
            {[0, 0.005, 0.01, 0.015, 0.02].map((v) => <text key={v} x={15 + (v / 0.02) * 300} y={34} textAnchor="middle" fontSize={9} fill="currentColor">{`${v}%`}</text>)}
          </svg>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Water" value={L} min={5} max={180} step={5} unit=" L" onChange={(v) => { setL(v); setName(''); }} hint={`${round(L / 3.785)} gallons`} />
          <Slider label="Bleach on the bottle" value={s} min={3} max={9} step={0.25} unit="%" onChange={(v) => { setS(v); setName(''); }} hint="Regular bleach is near 6%; concentrated about 8.25%" />
          <Slider label="Bleach added" value={m} min={0} max={maxM} step={5} unit=" mL" onChange={(v) => { setM(v); setName(''); }} hint={`${round(cups, 2)} US cups, ${round(m / 4.93, 1)} teaspoons`} />
          <Verdict tone={ok ? 'ok' : p > 0.0065 ? 'stop' : 'warn'} title={ok ? 'Right strength' : p > 0.0065 ? 'Too strong' : 'Too weak to matter'}>{`For 0.005% in this tub add ${round(want)} mL (${round(want / CUP, 2)} cup). Soak 5 to 10 minutes, twice a week, rinse, pat dry, moisturize.`}</Verdict>
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border p-3 text-sm"><b>What it does.</b> Ten small trials, 307 people: 32% halved their eczema score with bleach baths, 22% without. An earlier pooled look found plain water about as good. Offer it in moderate to severe disease, not as a rule.</div>
        <div className="rounded-xl border p-3 text-sm"><b>Safety.</b><Bullets items={['Measure. Never pour from the bottle.', 'Bleach goes into the full tub before the child does.', 'Plain, unscented, no splash-less or gel bleach.', 'Not with ammonia, vinegar or other cleaners.', 'Skip it on wide raw areas: it stings. Fade-proof towels.']} /></div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. target-map ───────────── */
const NODES: Record<NodeId, { x: number; y: number; r: number; name: string; hue: number; job: string }> = {
  kc: { x: 180, y: 27, r: 0, name: 'keratinocytes', hue: 330, job: 'The skin surface, its hair bulbs and pigment cells. It raises the alarm and shows the rash.' },
  dc: { x: 66, y: 112, r: 17, name: 'dendritic cell', hue: 40, job: 'Presents antigen and decides which T cell wakes up.' },
  th1: { x: 92, y: 240, r: 17, name: 'Th1 and CD8 T cell', hue: 5, job: 'Interferon-gamma. Kills target cells.' },
  th2: { x: 252, y: 118, r: 17, name: 'Th2 cell', hue: 215, job: 'IL-4, IL-13, IL-31: eczema and itch.' },
  th17: { x: 176, y: 172, r: 17, name: 'Th17 cell', hue: 150, job: 'IL-17: psoriasis and hidradenitis.' },
  b: { x: 196, y: 262, r: 17, name: 'B cell', hue: 265, job: 'Makes the antibodies of blistering disease and urticaria.' },
  mast: { x: 278, y: 222, r: 18, name: 'mast cell', hue: 300, job: 'Full of histamine.' },
  nerve: { x: 338, y: 170, r: 0, name: 'nerve', hue: 55, job: 'Carries the itch.' },
  neut: { x: 24, y: 190, r: 13, name: 'neutrophil', hue: 195, job: 'Pus: micro-abscess, pustule, tunnel.' },
};
/** Arrow start, bend and end in the drawing, with label place. */
const PATHS: Record<string, [number, number, number, number, number, number, number, number]> = {
  tslp: [50, 46, 42, 70, 58, 93, 6, 76], il413: [252, 99, 262, 72, 244, 46, 262, 74], il31: [270, 114, 296, 100, 328, 118, 279, 98], il23: [83, 120, 118, 150, 156, 166, 92, 156], il12: [64, 131, 52, 180, 82, 221, 70, 188],
  il17: [178, 153, 192, 100, 178, 46, 188, 112], tnf: [80, 100, 112, 84, 118, 46, 114, 76], cxcl8: [20, 46, 12, 110, 22, 174, 4, 148], ige: [213, 253, 236, 236, 259, 228, 188, 230], hist: [296, 214, 312, 200, 330, 196, 284, 190],
  dsg: [196, 243, 214, 140, 196, 46, 210, 150], bp180: [196, 243, 214, 140, 196, 46, 208, 170], ifn: [108, 230, 148, 140, 140, 46, 146, 140], il15: [36, 46, 24, 150, 76, 228, 34, 150],
};
const calm = (dz: Dz, k: number): { l: Lesion[]; site?: 'scalp' | 'mucosa'; text: string } => {
  const s = 0.2 + 0.6 * k;
  if (dz === 'ad') return { l: [{ k: 'lichenified', x: 80, y: 60, r: 46, s, seed: 4, aspect: 1.4 }, { k: 'macule', x: 90, y: 62, r: 40, hue: 'red', s: s * 0.8, soft: true, irr: 0.5, seed: 8, aspect: 1.5 }, ...(k > 0.6 ? [{ k: 'excoriation' as const, x: 70, y: 50, r: 24, rot: 30, seed: 3 }, { k: 'excoriation' as const, x: 110, y: 74, r: 22, rot: 20, seed: 9 }] : [])], text: 'eczema' };
  if (dz === 'pso') return { l: [{ k: 'plaque', x: 66, y: 60, r: 38, hue: 'red', s, irr: 0.14, seed: 5, aspect: 1.2, scale: k > 0.6 ? 'silvery' : undefined }, { k: 'plaque', x: 146, y: 74, r: 22, hue: 'red', s, irr: 0.14, seed: 12, scale: k > 0.6 ? 'silvery' : undefined }], text: 'psoriasis' };
  if (dz === 'hs') return { l: [{ k: 'nodule', x: 62, y: 56, r: 10 + 14 * k, hue: 'violet', s, soft: true, seed: 2 }, { k: 'nodule', x: 128, y: 68, r: 8 + 12 * k, hue: 'violet', s, soft: true, seed: 7 }, { k: 'scar', x: 96, y: 92, r: 7, aspect: 5, irr: 0.4, seed: 5 }, ...(k > 0.6 ? [{ k: 'pustule' as const, x: 62, y: 54, r: 4 }] : [])], text: 'hidradenitis' };
  if (dz === 'csu') return { l: [{ k: 'wheal', x: 56, y: 50, r: 8 + 16 * k, irr: 0.4, seed: 3 }, { k: 'wheal', x: 126, y: 74, r: 6 + 17 * k, irr: 0.45, seed: 9 }, ...(k > 0.6 ? [{ k: 'wheal' as const, x: 152, y: 34, r: 14, irr: 0.4, seed: 15 }] : [])], text: 'wheals' };
  if (dz === 'pv') return { l: [{ k: 'erosion', x: 62, y: 58, r: 10 + 18 * k, irr: 0.35, seed: 4 }, { k: k > 0.6 ? 'flaccid' : 'macule', hue: 'brown', x: 130, y: 66, r: 20, irr: 0.15, seed: 6, aspect: 1.2 }], text: 'flaccid blisters and erosions' };
  if (dz === 'bp') return { l: [{ k: 'macule', x: 90, y: 62, r: 50, hue: 'red', s: s * 0.7, soft: true, irr: 0.4, aspect: 1.5, seed: 3 }, { k: k > 0.6 ? 'bulla' : 'crust', x: 62, y: 54, r: 18, seed: 5 }, { k: k > 0.6 ? 'bulla' : 'macule', hue: k > 0.6 ? undefined : 'brown', x: 122, y: 74, r: 14, seed: 8 }], text: 'tense blisters' };
  if (dz === 'aa') return { l: [], site: 'scalp', text: 'a bald patch' };
  return { l: [{ k: 'macule', x: 68, y: 58, r: 14 + 26 * k, hue: 'white', s: 0.9, irr: 0.35, seed: 6, aspect: 1.2 }, { k: 'macule', x: 142, y: 72, r: 8 + 14 * k, hue: 'white', s: 0.9, irr: 0.3, seed: 11 }], text: 'white patches' };
};
function TargetMap() {
  const [dz, setDz] = useState<Dz>('ad'); const [drug, setDrug] = useState('dupilumab'); const [node, setNode] = useState<NodeId | null>(null); const T = clampTone(useProgress((s) => s.tone));
  const list = drugsFor(dz); const cur = list.find((d) => d.id === drug) ?? null; const cut = cur ? cur.blocks[dz] ?? [] : []; const act = ARROWS.filter((a) => a.dz.includes(dz)); const used = new Set(act.flatMap((a) => [a.from, a.to]));
  const change = (d: Dz) => { setDz(d); setNode(null); setDrug(drugsFor(d)[0]?.id ?? ''); }; const pic = calm(dz, cur ? 0.35 : 1);
  return (
    <Frame id="target-map" title="Which arrow does the drug cut?" sub="Pick a disease. Tap a drug and watch its arrow break. A cartoon of the main signals, not the whole immune system." src={['tx-dupilabel', 'tx-aadped26', 'tx-kdhe26', 'tx-ped26', 'tx-dt25', 'tx-ico26', 'tx-upavit26', 'tx-bariaa26', 'tx-ritlelabel', 'tx-humira', 'tx-omalabel', 'tx-ritux26', 'tx-deucralabel', 'tx-bimelabel']}>
      <div className="mb-3 flex flex-wrap gap-1.5">{(Object.keys(DZ_NAME) as Dz[]).map((d) => <Chip key={d} on={dz === d} onClick={() => change(d)}>{DZ_NAME[d]}</Chip>)}</div>
      <div className={TWO}>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 300" className="h-auto w-full rounded-xl border" role="group" aria-label={`Signals in ${DZ_NAME[dz]}${cur ? ` with ${cur.name}` : ''}`}><title>{`Signals in ${DZ_NAME[dz]}; ${cur ? `${cur.name} blocks ${cut.map((c) => ARROWS.find((a) => a.id === c)?.label).join(' and ')}` : 'nothing is blocked'}`}</title>
            <defs>{[['g', GREEN], ['r', RED], ['x', '#8a8f98']].map(([k, c]) => <marker key={k} id={`txm${k}`} viewBox="0 0 8 8" refX={6} refY={4} markerWidth={6} markerHeight={6} orient="auto"><path d="M0,0 L8,4 L0,8z" fill={c} /></marker>)}</defs>
            <g {...pressable(() => setNode('kc'))} aria-label="keratinocytes" className="cursor-pointer outline-none">
              <rect x={0} y={0} width={360} height={7} fill={mix(TONES[T].base, '#ffffff', 0.3)} />{Array.from({ length: 36 }, (_, i) => Array.from({ length: 3 }, (__, j) => <rect key={`${i}-${j}`} x={i * 10 + (j % 2) * 5 - 5} y={8 + j * 11} width={9} height={10} rx={2.5} fill={mix('#e9b7c6', TONES[T].base, j === 2 ? 0.7 : 0.3)} stroke={dz === 'pv' ? RED : '#a8718a'} strokeWidth={dz === 'pv' && !cut.length ? 0.2 : 0.7} />))}
              <path d="M0,43 H360" stroke={dz === 'bp' && !cut.length ? RED : '#8c5a73'} strokeWidth={dz === 'bp' ? 3 : 1.4} strokeDasharray={dz === 'bp' && !cut.length ? '5 4' : undefined} />
              <rect x={4} y={14} width={76} height={14} rx={4} fill="hsl(var(--background))" opacity={0.85} /><text x={8} y={24.5} fontSize={10} fontWeight={700} fill="currentColor">keratinocytes</text>
            </g>
            {(dz === 'ad' || dz === 'csu') && <g {...pressable(() => setNode('nerve'))} aria-label="nerve" className="cursor-pointer outline-none"><path d="M338,298 C346,240 330,200 340,150 C344,120 334,80 338,46 M339,140 q-10,-30 -16,-94 M340,170 q12,-60 12,-124" fill="none" stroke="hsl(48 80% 48%)" strokeWidth={4} strokeLinecap="round" /><text x={330} y={290} textAnchor="end" fontSize={10} fill="currentColor">nerve</text></g>}
            {act.map((a) => { const p = PATHS[a.id]; const off = cut.includes(a.id); const mx = 0.25 * p[0] + 0.5 * p[2] + 0.25 * p[4], my = 0.25 * p[1] + 0.5 * p[3] + 0.25 * p[5]; return (
              <g key={a.id} opacity={off ? 0.75 : 1}><path d={`M${p[0]},${p[1]} Q${p[2]},${p[3]} ${p[4]},${p[5]}`} fill="none" stroke={off ? '#8a8f98' : RED} strokeWidth={off ? 1.6 : 3} strokeDasharray={off ? '4 4' : undefined} markerEnd={`url(#${off ? 'txmx' : 'txmr'})`} />
                <text x={p[6]} y={p[7]} fontSize={10} fontWeight={700} fill={off ? '#8a8f98' : 'currentColor'} style={{ paintOrder: 'stroke', stroke: 'hsl(var(--card))', strokeWidth: 3 }}>{a.label}</text>
                {off && <g transform={`translate(${mx} ${my})`}><circle r={9} fill={GREEN} /><path d="M-4,-4 L4,4 M4,-4 L-4,4" stroke="#ffffff" strokeWidth={2.4} /></g>}</g>); })}
            {(Object.keys(NODES) as NodeId[]).filter((n) => NODES[n].r > 0).map((n) => { const q = NODES[n]; const on = used.has(n); return (
              <g key={n} {...pressable(() => setNode(n))} aria-label={q.name} opacity={on ? 1 : 0.22} className="cursor-pointer outline-none">
                {n === 'dc' && Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${q.x},${q.y} l${(Math.cos(i * 0.785) * 25).toFixed(1)},${(Math.sin(i * 0.785) * 25).toFixed(1)}`} stroke={`hsl(${q.hue} 60% 55%)`} strokeWidth={4} strokeLinecap="round" />)}
                <circle cx={q.x} cy={q.y} r={q.r} fill={`hsl(${q.hue} 55% 68%)`} stroke={node === n ? 'hsl(var(--primary))' : `hsl(${q.hue} 50% 40%)`} strokeWidth={node === n ? 3 : 1.2} />
                {n === 'neut' ? [[-4, -3], [4, -2], [0, 5]].map(([a, b]) => <circle key={a} cx={q.x + a} cy={q.y + b} r={4} fill={`hsl(${q.hue} 45% 38%)`} />) : <circle cx={q.x} cy={q.y} r={q.r * 0.5} fill={`hsl(${q.hue} 45% 38%)`} />}
                {n === 'mast' && Array.from({ length: 14 }, (_, i) => <circle key={i} cx={q.x + Math.cos(i * 2.4) * (7 + (i % 3) * 3)} cy={q.y + Math.sin(i * 2.4) * (7 + (i % 3) * 3)} r={1.6} fill="hsl(300 60% 30%)" />)}
                <text x={n === 'neut' ? 4 : q.x} y={q.y + q.r + 11} textAnchor={n === 'neut' ? 'start' : 'middle'} fontSize={9.5} fill="currentColor">{q.name}</text>
              </g>); })}
          </svg>
          {node && <p className="rounded-lg bg-muted/60 p-2 text-sm" aria-live="polite"><b>{NODES[node].name}:</b> {NODES[node].job}</p>}
          <ul className="space-y-0.5 text-sm">{act.map((a) => <li key={a.id} className={cn(cut.includes(a.id) && 'text-muted-foreground line-through')}><b>{a.label}</b>: {a.says}</li>)}</ul>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-1.5"><Chip on={!cur} onClick={() => setDrug('')}>no drug</Chip>{list.map((d) => <Chip key={d.id} on={cur?.id === d.id} onClick={() => setDrug(d.id)}>{d.name}</Chip>)}</div>
          {cur ? (
            <Verdict tone={cur.box ? 'warn' : 'info'} title={cur.name}><p>{cur.cls}. Cuts {cut.map((c) => ARROWS.find((a) => a.id === c)?.label).join(', ')}.</p>
              <ul className="mt-1.5 space-y-0.5">{(Object.keys(cur.ages) as Dz[]).map((d) => <li key={d}><b>{DZ_NAME[d]}:</b> {cur.ages[d]}</li>)}</ul>
              <p className="mt-1.5"><b>Watch:</b> {cur.watch}</p>{cur.box && <p className="mt-1"><b>Boxed warning on the label.</b></p>}{cur.news && <p className="mt-1"><b>New:</b> {cur.news}.</p>}<Cite ids={cur.src} className="mt-2" /></Verdict>
          ) : <Verdict tone="stop" title="Untreated">Every arrow fires. Pick a drug.</Verdict>}
          <ToneBar /><div className="mx-auto max-w-[260px]"><SkinPatch lesions={pic.l} site={pic.site} w={190} h={120} title={`${pic.text}, ${cur ? 'fading under treatment' : 'untreated'}`}>{dz === 'aa' && <ellipse cx={95} cy={60} rx={cur ? 22 : 50} ry={cur ? 14 : 36} fill={TONES[T].base} stroke={mix(TONES[T].base, TONES[T].line, 0.25)} strokeWidth={0.8} />}</SkinPatch></div>
          <p className="text-center text-xs text-muted-foreground">{cur ? 'Fading, drawn for the idea; response rates sit in the disease topics.' : 'Active disease.'}</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. monitor-planner ───────────── */
const WX = (w: number) => 92 + Math.sqrt(clamp(w, 0, 52) / 52) * 232;
function MonitorPlanner() {
  const [d, setD] = useState<MonDrug>('mtx'); const [child, setChild] = useState(false); const [preg, setPreg] = useState(true); const [kid, setKid] = useState(false); const [wk, setWk] = useState(4);
  const p = MONITOR[d]; const rows = [...new Set(p.visits.flatMap((v) => v.tests))]; const H = 34 + rows.length * 26; const near = p.visits.reduce((a, v) => (Math.abs(v.wk - wk) < Math.abs(a.wk - wk) ? v : a), p.visits[0]);
  const alerts: { t: 'stop' | 'warn' | 'ok'; m: string }[] = [];
  if (preg) alerts.push({ t: d === 'mtx' || d === 'mmf' || d === 'aci' ? 'stop' : d === 'jak' || d === 'ritux' ? 'warn' : 'ok', m: `Pregnancy: ${p.preg}` });
  if (kid) alerts.push(d === 'csa' ? { t: 'stop', m: 'Weak kidneys rule out cyclosporine.' } : d === 'mtx' ? { t: 'stop', m: 'Methotrexate leaves through the kidney. Avoid it, or a small test dose with a CBC after 5 to 7 days by a specialist.' } : d === 'hcq' ? { t: 'warn', m: 'Kidney disease is the largest added risk for the retina: lower dose, earlier eye exams.' } : d === 'aci' ? { t: 'stop', m: 'Severe kidney disease rules out acitretin.' } : { t: 'ok', m: 'No kidney rule in the sources used here; check the label for the dose.' });
  if (child) alerts.push(d === 'dupi' ? { t: 'ok', m: 'From 6 months in eczema. Plan MMR and varicella at 12 months before the first dose, or during a planned gap.' } : d === 'jak' ? { t: 'warn', m: 'Labels start at 12 years. Growth, acne and vaccines need a plan.' } : d === 'dap' ? { t: 'ok', m: 'Under 10 years: 2 mg/kg a day.' } : d === 'aci' ? { t: 'warn', m: 'Retinoids can affect growing bone: specialist use, lowest dose.' } : { t: 'warn', m: `${p.live}. Catch up MMR and varicella at least 2 weeks before the start.` });
  return (
    <Frame id="monitor-planner" title="Before, during, stop" sub="Choose the drug and the patient. The year of tests lays itself out." src={p.src}>
      <div className="mb-3 flex flex-wrap gap-1.5">{(Object.keys(MONITOR) as MonDrug[]).map((k) => <Chip key={k} on={d === k} onClick={() => setD(k)}>{MONITOR[k].name}</Chip>)}</div>
      <div className="mb-3 grid gap-2 sm:grid-cols-3"><Toggle label="Child" on={child} onChange={setChild} /><Toggle label="Could become pregnant" on={preg} onChange={setPreg} /><Toggle label="Kidney disease" on={kid} onChange={setKid} /></div>
      <div className={TWO}>
        <div className="min-w-0 space-y-3">
          <Verdict tone="info" title={p.name}>{p.note}</Verdict>
          <div className="overflow-x-auto"><svg viewBox={`0 0 334 ${H}`} className="h-auto w-full min-w-[310px]" role="img" aria-label={`Test calendar for ${p.name} over one year`}><title>{`Test calendar for ${p.name}, weeks 0 to 52`}</title>
            {[0, 4, 12, 24, 52].map((w) => <g key={w}><path d={`M${WX(w)},16 V${H - 4}`} stroke="currentColor" strokeOpacity={0.15} /><text x={WX(w)} y={11} textAnchor={w === 52 ? 'end' : 'middle'} fontSize={9.5} fill="currentColor">{w === 0 ? 'start' : `wk ${w}`}</text></g>)}
            <path d={`M${WX(wk)},14 V${H - 4}`} stroke={BLUE} strokeWidth={1.6} strokeDasharray="4 3" />
            {rows.map((r, i) => { const y = 32 + i * 26; const words = r.split(' '); const cutAt = r.length > 17 ? Math.ceil(words.length / 2) : words.length; return <g key={r}><text x={2} y={cutAt < words.length ? y - 2 : y + 3} fontSize={8.5} fill="currentColor">{words.slice(0, cutAt).join(' ')}</text>{cutAt < words.length && <text x={2} y={y + 8} fontSize={8.5} fill="currentColor">{words.slice(cutAt).join(' ')}</text>}<path d={`M92,${y} H330`} stroke="currentColor" strokeOpacity={0.1} />{p.visits.filter((v) => v.tests.includes(r)).map((v) => <circle key={v.wk} cx={WX(v.wk)} cy={y} r={v.wk === near.wk ? 6 : 4.2} fill={v.wk === near.wk ? BLUE : `hsl(${(i * 67 + 340) % 360} 60% 48%)`} />)}</g>; })}
          </svg></div>
          <Slider label="Week" value={wk} min={0} max={52} onChange={setWk} hint={`Next to this week: week ${near.wk}, ${near.tests.join(', ')}`} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border p-3"><div className="mb-1 font-semibold">Before the first dose</div><Bullets items={p.before} /></div>
          <div className="rounded-xl border p-3" style={{ borderColor: 'hsl(350 70% 50% / .5)' }}><div className="mb-1 font-semibold">Stop and call</div><Bullets items={p.stop} /></div>
          <p className="text-sm"><b>Vaccines:</b> {p.live}.</p>
          {alerts.map((a) => <Verdict key={a.m} tone={a.t} title={a.t === 'stop' ? 'No' : a.t === 'warn' ? 'Careful' : 'Fine with a plan'}>{a.m}</Verdict>)}
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Schedules differ between units. Where a source gives a range, one point of it is drawn.</p>
    </Frame>
  );
}

/* ───────────── 9. prednisone-taper ───────────── */
type Plan = 'pack' | 'three' | 'long';
interface PredIn { kg: number; mgkg: number; plan: Plan; dz: 'ivy' | 'bp' | 'psoriasis' | 'ad' }
const PRED: { l: string; v: PredIn }[] = [
  { l: 'Woman 60 kg, poison ivy, dose pack', v: { kg: 60, mgkg: 1, plan: 'pack', dz: 'ivy' } }, { l: 'Same, 3 weeks', v: { kg: 60, mgkg: 1, plan: 'three', dz: 'ivy' } },
  { l: 'Child 20 kg, poison ivy', v: { kg: 20, mgkg: 1, plan: 'three', dz: 'ivy' } }, { l: 'Man 80 kg, bullous disease', v: { kg: 80, mgkg: 0.5, plan: 'long', dz: 'bp' } },
];
const DZ_LEN = { ivy: 21, bp: 180, psoriasis: 0, ad: 0 };
function PrednisoneTaper() {
  const [q, setQ] = useState<PredIn>(PRED[0].v); const [name, setName] = useState(PRED[0].l); const [hold, setHold] = useState(14); const up = (p: Partial<PredIn>) => { setQ((s) => ({ ...s, ...p })); setName(''); };
  const start = startDose(q.kg, q.mgkg); const steps: Step[] = q.plan === 'pack' ? PACK : q.plan === 'three' ? threeWeek(start) : longTaper(start, hold); const days = totalDays(steps); const mg = totalMg(steps); const hi = highDays(steps, q.kg);
  const xm = Math.max(28, Math.ceil((days + 7) / 14) * 14); const ym = Math.max(20, Math.ceil(Math.max(...steps.map((s) => s[1]), 5) / 10) * 10 + 5);
  const pts: [number, number][] = []; let x = 0; for (const [d, m] of steps) { pts.push([x, m]); x += d; pts.push([x, m]); } pts.push([x, 0]); const len = DZ_LEN[q.dz];
  const relapse = q.dz === 'ivy' && days < 14; const tick = xm <= 42 ? 7 : xm <= 98 ? 14 : 28;
  const tabs = steps.slice(0, 14);
  return (
    <Frame id="prednisone-taper" title="Draw the course" sub="How long does the disease last, and how long does the drug cover it?" src={['tx-ivyed22', 'tx-taper24', 'tx-cdcvac', 'tx-psosteroid22', 'tx-jtf']}>
      <Presets items={PRED} on={name} onPick={(v, l) => { setQ(v); setName(l); }} />
      <Segmented label="Reason" value={q.dz} options={[{ v: 'ivy', l: 'Poison ivy' }, { v: 'bp', l: 'Bullous disease' }, { v: 'psoriasis', l: 'Psoriasis' }, { v: 'ad', l: 'Eczema' }]} onChange={(v) => up({ dz: v })} />
      <div className={cn(TWO, 'mt-3')}>
        <div className="min-w-0">
          <Plot x={[0, xm]} y={[0, ym]} xLabel="day" yLabel="prednisone, mg a day" xTicks={Array.from({ length: Math.floor(xm / tick) + 1 }, (_, i) => i * tick)} yTicks={[0, Math.round(ym / 4 / 5) * 5, Math.round(ym / 2 / 5) * 5, Math.round((ym * 0.75) / 5) * 5]} title={`Course of ${days} days, ${round(mg)} mg in all`}>
            {(sx, sy) => <g>
              {len > 0 && <><rect x={sx(0)} y={sy(ym)} width={sx(Math.min(len, xm)) - sx(0)} height={sy(0) - sy(ym)} fill={RED} opacity={0.1} /><text x={sx(0) + 6} y={sy(ym) + 12} fontSize={9.5} fill="currentColor">{q.dz === 'ivy' ? 'the rash wants 2 to 3 weeks' : 'the disease runs for months'}</text></>}
              <rect x={sx(0)} y={sy(6)} width={sx(xm) - sx(0)} height={sy(4) - sy(6)} fill={GREEN} opacity={0.35} />
              <path d={`${pathOf(pts, sx, sy)} L${sx(0)},${sy(0)}Z`} fill={BLUE} opacity={0.22} /><path d={pathOf(pts, sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.4} />
              {relapse && <path d={`M${sx(days)},${sy(0)} Q${sx(days + 3)},${sy(ym * 0.55)} ${sx(days + 6)},${sy(ym * 0.5)} T${sx(21)},${sy(ym * 0.08)}`} fill="none" stroke={RED} strokeWidth={2.4} strokeDasharray="5 3" />}
              {relapse && <text x={sx(days + 4)} y={sy(ym * 0.62)} fontSize={10} fontWeight={700} fill={RED}>rash comes back</text>}
              <text x={sx(xm) - 2} y={sy(6) - 3} textAnchor="end" fontSize={8.5} fill="currentColor">what the body makes: 4 to 6 mg</text></g>}
          </Plot>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-3 gap-2"><Stat label="Start" value={`${round(steps[0]?.[1] ?? 0)} mg`} /><Stat label="Days" value={days} /><Stat label="In all" value={`${round(mg)} mg`} /></div>
          {q.dz === 'psoriasis' ? <Verdict tone="warn" title="Not a psoriasis treatment">Leave systemic steroids out of the plan. If a patient with psoriasis needs them for another reason, do not panic: flares were 0 to 1.4% in cohorts, and the pustular scare rests on old case reports.</Verdict>
            : q.dz === 'ad' ? <Verdict tone="warn" title="Eczema: avoid">It clears in days and comes back when the tablets stop. Guidelines advise against it. Spend the visit on amounts of topical steroid, or step up to a real systemic drug.</Verdict>
              : relapse ? <Verdict tone="stop" title="Too short and too small">{`The pack holds 84 mg of methylprednisolone, equal to 105 mg of prednisone, gone in 6 days. ${q.kg} kg at 1 mg/kg for the first week alone is ${start * 7} mg. In emergency visits, short courses brought more return visits.`}</Verdict>
                : <Verdict tone="ok" title={q.dz === 'ivy' ? 'Covers the rash' : days < 60 ? 'Covers weeks; the disease needs a steroid-sparing plan' : 'A long course: spare the steroid'}>{q.dz === 'ivy' ? '2 to 3 weeks, morning dose with food, topical care beside it.' : 'Start the steroid-sparing drug now, protect bone and stomach, check glucose and blood pressure.'}</Verdict>}
          <Verdict tone={days >= 28 ? 'warn' : 'info'} title={days >= 28 ? 'Adrenal rule applies' : 'Adrenals: no taper needed for them'}>{days >= 28 ? `Over 3 to 4 weeks: come down by the table (${round(decrement(start), 1)} mg at this start), then sit at 4 to 6 mg. Morning cortisol over 10 µg/dL: stop. 5 to 10: wait. Under 5: keep going. Stress doses until recovered.` : 'Under 3 to 4 weeks you may stop from any dose. A taper in poison ivy is for the rash, not the adrenals.'}</Verdict>
          {hi >= 14 && <Verdict tone="warn" title={`${hi} days at an immunosuppressive dose`}>20 mg a day, or 2 mg/kg, for 14 days or more: no live vaccine until 1 month after.</Verdict>}
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Segmented label="Course" value={q.plan} options={[{ v: 'pack', l: '6-day pack' }, { v: 'three', l: '3 weeks' }, { v: 'long', l: 'Long taper' }]} onChange={(v) => up({ plan: v })} />
        <Slider label="Weight" value={q.kg} min={10} max={120} unit=" kg" onChange={(v) => up({ kg: v })} />
        {q.plan !== 'pack' && <Slider label="Starting dose" value={q.mgkg} min={0.25} max={1.5} step={0.25} unit=" mg/kg" onChange={(v) => up({ mgkg: v })} hint={`${start} mg, capped at 60 mg, rounded to 5 mg tablets`} />}
        {q.plan === 'long' && <Slider label="Hold the first dose" value={hold} min={7} max={42} step={7} unit=" days" onChange={setHold} />}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-xs" aria-label="Steps">{tabs.map(([d, m], i) => <span key={i} className="rounded-md bg-muted px-2 py-1"><b>{`${round(m, 1)} mg`}</b>{` x ${d} d`}</span>)}{steps.length > 14 && <span className="px-1 py-1 text-muted-foreground">and on to 5 mg</span>}</div>
    </Frame>
  );
}

/* ───────────── 10. uv-depth ───────────── */
const LIGHTS: { l: string; v: number }[] = [{ l: 'Sunburn, 300 nm', v: 300 }, { l: 'Excimer, 308', v: 308 }, { l: 'Narrowband UVB, 311', v: 311 }, { l: 'UVA, 365', v: 365 }, { l: 'Blue, 450', v: 450 }, { l: 'Red, 630', v: 630 }];
const DOES: Record<string, { hue: number; t: string; s: string; rows: string[] }> = {
  UVC: { hue: 280, t: 'UVC', s: 'Stopped by the ozone layer; lamps only.', rows: ['Kills germs and burns eyes.', 'Not part of sunlight at ground level.'] },
  UVB: { hue: 265, t: 'UVB', s: 'Stays in the epidermis. Little gets past the basal layer.', rows: ['Sunburn, within hours, peak next day.', 'Direct DNA damage: the start of keratinocyte cancer.', 'Makes vitamin D. Quiets T cells: that is the treatment.', 'Window glass stops it.'] },
  UVA2: { hue: 250, t: 'UVA2', s: 'Reaches the upper dermis.', rows: ['Some burning, some tanning.', 'Drug phototoxicity starts here.'] },
  UVA1: { hue: 235, t: 'UVA1', s: 'Reaches the dermis, collagen and vessels.', rows: ['Immediate and lasting darkening, wrinkles.', 'Wakes psoralen in PUVA and most phototoxic drugs.', 'Passes window glass: a car or a desk by the window counts.'] },
  visible: { hue: 220, t: 'Visible light', s: 'Goes deepest.', rows: ['Blue light darkens brown skin for weeks; it hardly tans very light skin.', 'Feeds melasma and dark spots.', 'Clear sunscreen lets it through. Iron oxide (tinted) blocks it.', 'Red and blue light drive photodynamic therapy.'] },
};
function lightColor(nm: number) { return nm < 400 ? `hsl(${Math.round(280 - (nm - 280) * 0.25)} 90% 62%)` : nm < 490 ? 'hsl(215 95% 58%)' : nm < 570 ? 'hsl(130 75% 45%)' : nm < 620 ? 'hsl(40 95% 52%)' : 'hsl(2 88% 55%)'; }
function UvDepth() {
  const [nm, setNm] = useState(311); const [sh, setSh] = useState<Shield>('none'); const T = clampTone(useProgress((s) => s.tone));
  const b = band(nm); const D = DOES[b]; const pass = shieldPass(sh, nm); const end = reachY(nm); const mel = melaninPass(T); const er = erythema(nm); const col = lightColor(nm); const skin0 = 34, epi = 88;
  const at = (y: number) => { const f = y <= skin0 ? 1 : Math.pow(clamp(1 - (y - skin0) / (end - skin0), 0, 1), 0.75); const inEpi = clamp((y - skin0) / (epi - skin0), 0, 1); return pass * f * (1 - inEpi * (1 - mel)); };
  const under = end > epi ? mel * pass : 0;
  const curve: [number, number][] = Array.from({ length: 61 }, (_, i) => { const w = 280 + i * 2; return [w, Math.log10(erythema(w))]; });
  return (
    <Frame id="uv-depth" title="How deep does the light go?" sub="Slide the wavelength. Then change the skin, or put something in the way." src={['tx-meinhardt08', 'tx-kaidbey79', 'tx-aadsun', 'tx-sed17', 'tx-castanedo14', 'tx-bom']}>
      <Presets items={LIGHTS} onPick={(v) => setNm(v)} on={LIGHTS.find((l) => l.v === nm)?.l} />
      <div className="mb-3"><ToneBar /></div>
      <div className={TWO}>
        <div className="min-w-0 space-y-3">
          <SkinSection title={`Skin in cross-section with ${nm} nanometer light ending near the ${end < epi ? 'epidermis' : end < 115 ? 'papillary dermis' : end < 196 ? 'reticular dermis' : 'fat'}`}>
            {Array.from({ length: 8 }, (_, i) => { const x0 = 18 + i * 32; const seg = 16; const n = Math.max(2, Math.ceil((end - skin0) / seg)); return (
              <g key={i} pointerEvents="none" stroke={col} strokeLinecap="butt" fill="none"><path d={`M${x0 - 6},0 L${x0 - 2},14`} strokeWidth={5} opacity={0.95} /><path d={`M${x0 - 2},17 L${x0 + 1},34`} strokeWidth={5} opacity={Math.max(0.04, 0.95 * pass)} />
                {Array.from({ length: n }, (__, k) => { const y1 = skin0 + k * seg, y2 = Math.min(end, y1 + seg + 0.5); if (y2 <= y1) return null; const o = at((y1 + y2) / 2); const w = 5 * (0.35 + 0.65 * clamp(1 - (y1 - skin0) / (end - skin0), 0, 1)); return <path key={k} d={`M${(x0 + (y1 - 28) * 0.17).toFixed(1)},${y1} L${(x0 + (y2 - 28) * 0.17).toFixed(1)},${y2.toFixed(1)}`} strokeWidth={w} opacity={clamp(o * 0.95, 0, 0.95)} />; })}
              </g>); })}
            {sh !== 'none' && <rect x={0} y={13} width={268} height={sh === 'cloud' ? 6 : 4.5} rx={2} fill={sh === 'cloud' ? '#c9d3dd' : sh === 'glass' ? '#a7dfe8' : sh === 'tinted' ? '#a5683f' : '#ffffff'} stroke="#7b8794" strokeWidth={0.6} opacity={0.95} />}
          </SkinSection>
          <Slider label="Wavelength" value={nm} min={280} max={700} onChange={setNm} unit=" nm" accent={col} hint={`${D.t}: ${D.s}`} />
          <Segmented label="In the way" value={sh} options={[{ v: 'none', l: 'Nothing' }, { v: 'cloud', l: 'Thin cloud' }, { v: 'glass', l: 'Window' }, { v: 'sunscreen', l: 'SPF 30' }, { v: 'tinted', l: 'Tinted SPF 30' }]} onChange={setSh} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border p-3" style={{ borderLeft: `5px solid ${col}` }}><div className="font-semibold">{D.t}, {nm} nm</div><Bullets items={D.rows} /></div>
          <Verdict tone={pass < 0.06 ? 'ok' : pass > 0.7 && sh !== 'none' ? 'warn' : 'info'} title={sh === 'none' ? 'Full light on the skin' : pass === 0 ? 'Stopped' : pass < 0.06 ? 'About 3 rays in 100 get in' : pass > 0.7 ? 'Most of it passes' : 'Partly stopped'}>{sh === 'glass' ? (b === 'UVB' ? 'Glass stops UVB: no burn, no vitamin D behind a window.' : 'Glass lets UVA and visible light through.') : sh === 'cloud' ? 'You can burn on a gray day. Snow adds up to 90%, sand 20%, water 10%.' : sh === 'sunscreen' ? (b === 'visible' ? 'A clear sunscreen does almost nothing against visible light.' : b === 'UVB' ? 'SPF counts burning rays, mostly UVB.' : 'Only a "broad spectrum" label covers UVA.') : sh === 'tinted' ? (b === 'visible' ? 'Iron oxide takes most of it: the reason to choose tinted for melasma and dark spots.' : 'Same UV cover, plus iron oxide for visible light.') : 'Try the shields.'}</Verdict>
          <Verdict tone="info" title={T === 0 ? 'Very light skin' : `This skin lets ${round(mel * 100)}% as much into the dermis as the lightest`}>{end <= epi ? 'This wavelength is spent in the epidermis on any skin.' : under < 0.5 && sh === 'none' ? 'Melanin caps the nuclei like a parasol. Dark skin still burns, still darkens, still gets melanoma; it needs more light per phototherapy session, not less care.' : 'About five times as much UV reaches the upper dermis in white as in Black skin.'}</Verdict>
          <Plot w={330} h={150} x={[280, 400]} y={[-4, 0]} xLabel="nm" yLabel="burning power" xTicks={[280, 311, 340, 365, 400]} yTicks={[]} title="Power to redden skin by wavelength, on a scale of tens">
            {(sx, sy) => <g><path d={pathOf(curve, sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2.2} />{nm <= 400 && <circle cx={sx(nm)} cy={sy(Math.log10(Math.max(er, 1e-4)))} r={5} fill={col} stroke="currentColor" />}<text x={sx(343)} y={sy(-0.5)} fontSize={9.5} fill="currentColor">{nm <= 400 ? `${nm} nm: ${er >= 0.1 ? round(er, 2) : er.toPrecision(2)} of 298 nm` : 'visible light does not burn'}</text></g>}
          </Plot>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Depth is drawn to teach the order, not to scale; measured depth varies by site and person. The burning curve is the CIE standard, one step on the axis is ten times.</p>
    </Frame>
  );
}

/* ───────────── 11. sunscreen-math ───────────── */
interface SunIn { spf: number; film: number; uvi: number; who: 'toddler' | 'child' | 'adult'; share: number }
const SUN: { l: string; v: SunIn }[] = [{ l: 'Beach, adult, thin film', v: { spf: 50, film: 0.5, uvi: 10, who: 'adult', share: 75 } }, { l: 'Child, school yard', v: { spf: 30, film: 1, uvi: 6, who: 'child', share: 25 } }, { l: 'By the book', v: { spf: 30, film: 2, uvi: 8, who: 'adult', share: 75 } }, { l: 'Winter, UVI 2', v: { spf: 30, film: 1, uvi: 2, who: 'adult', share: 10 } }];
const WHO = { toddler: [80, 11, 'Toddler'], child: [128, 26, 'Child'], adult: [170, 70, 'Adult'] } as const;
function SunscreenMath() {
  const [q, setQ] = useState<SunIn>(SUN[0].v); const [name, setName] = useState(SUN[0].l); const up = (p: Partial<SunIn>) => { setQ((s) => ({ ...s, ...p })); setName(''); };
  const real = spfAt(q.spf, q.film); const thru = 100 / real; const W = WHO[q.who]; const m2 = bsa(W[0], W[1]); const g = sunscreenG(m2, q.share / 100, 2); const gNow = sunscreenG(m2, q.share / 100, q.film); const sed = minToSed(q.uvi); const thruN = Math.round(thru);
  const uviName = q.uvi <= 2 ? 'low' : q.uvi <= 5 ? 'moderate' : q.uvi <= 7 ? 'high' : q.uvi <= 10 ? 'very high' : 'extreme';
  return (
    <Frame id="sunscreen-math" title="The number on the bottle and the number on the skin" sub="SPF is measured with 2 mg on every square centimeter. Few people use half of that." src={['tx-spf12', 'tx-aadsun', 'tx-sed17', 'tx-whouv', 'tx-aapsun']}>
      <Presets items={SUN} on={name} onPick={(v, l) => { setQ(v); setName(l); }} />
      <div className={TWO}>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-3 gap-2"><Stat label="Label" value={`SPF ${q.spf}`} /><Stat label="On the skin" value={`SPF ${round(real)}`} tone={real < 15 ? RED : GREEN} /><Stat label="Burning rays stopped" value={`${round(spfBlocked(real), 1)}%`} /></div>
          <svg viewBox="0 0 330 132" className="h-auto w-full" role="img" aria-label={`${thruN} of 100 burning rays reach the skin`}><title>{`Of 100 burning rays about ${thruN} reach the skin`}</title>
            {Array.from({ length: 100 }, (_, i) => { const x = 14 + (i % 25) * 12.6, y = 8 + Math.floor(i / 25) * 13; const go = (i * 37) % 100 < thruN; return go ? <path key={i} d={`M${x},${y} V108`} stroke={RED} strokeWidth={1.8} opacity={0.85} /> : <g key={i}><path d={`M${x},${y} v7`} stroke={AMBER} strokeWidth={2} /></g>; })}
            <rect x={4} y={62} width={322} height={2 + q.film * 6} rx={2} fill="#ffffff" stroke="#9aa5b1" strokeWidth={0.8} opacity={0.92} /><rect x={4} y={108} width={322} height={20} rx={3} fill="#d9a783" /><text x={165} y={122} textAnchor="middle" fontSize={10} fontWeight={700} fill="#2a1812">{`about ${thruN} of 100 reach the skin`}</text>
          </svg>
          <Plot w={330} h={170} x={[1, 100]} y={[0, 100]} xLabel="SPF on the skin" yLabel="% stopped" xTicks={[1, 15, 30, 50, 70, 100]} yTicks={[0, 50, 93]} title="Percent of burning rays stopped by SPF">
            {(sx, sy) => <g><path d={pathOf(Array.from({ length: 100 }, (_, i) => [i + 1, spfBlocked(i + 1)] as [number, number]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.2} /><path d={`M${sx(q.spf)},${sy(spfBlocked(q.spf))} L${sx(real)},${sy(spfBlocked(real))}`} stroke={RED} strokeDasharray="3 3" strokeWidth={1.5} /><circle cx={sx(q.spf)} cy={sy(spfBlocked(q.spf))} r={5} fill="none" stroke={BLUE} strokeWidth={2} /><circle cx={sx(real)} cy={sy(spfBlocked(real))} r={5.5} fill={RED} /></g>}
          </Plot>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="SPF on the label" value={q.spf} min={15} max={100} step={5} onChange={(v) => up({ spf: v })} />
          <Slider label="Film" value={q.film} min={0} max={2} step={0.25} unit=" mg/cm²" onChange={(v) => up({ film: v })} hint="Test: 2. People: 0.5 to 1" />
          <Slider label="UV index" value={q.uvi} min={1} max={14} onChange={(v) => up({ uvi: v })} hint={`${uviName}; protect from 3 up`} />
          <Segmented label="Who" value={q.who} options={[{ v: 'toddler', l: 'Toddler 11 kg' }, { v: 'child', l: 'Child 26 kg' }, { v: 'adult', l: 'Adult 70 kg' }]} onChange={(v) => up({ who: v })} />
          <Slider label="Skin not under clothes" value={q.share} min={5} max={90} step={5} unit="%" onChange={(v) => up({ share: v })} />
          <Verdict tone={gNow < g * 0.7 ? 'warn' : 'ok'} title={`${round(g)} g for the full number, ${round(gNow)} g on now`}>{`${W[2]}, ${round(m2, 2)} m² of skin, ${q.share}% bare, 2 mg/cm². ${round(g / 28.35, 1)} ounces each time, again every 2 hours and after water or sweat. A 90 g tube holds ${Math.max(1, Math.floor(90 / Math.max(1, g)))} full coat${Math.floor(90 / Math.max(1, g)) > 1 ? 's' : ''}.`}</Verdict>
          <Verdict tone={q.uvi >= 3 ? 'warn' : 'info'} title={`UV index ${q.uvi}: ${round(sed)} minutes for one unit of burn dose`}>{`About 4 such units (${round(sed * 4)} minutes, no cover) redden unprepared white skin. Darker skin takes more. Do not multiply minutes by SPF to plan a day: the film thins, rubs off and washes away. Shade and clothes do not.`}</Verdict>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Real SPF is a straight line from 1 (no film) to the label at 2 mg/cm². In the trial, SPF 70 gave 19 and SPF 100 gave 27 at 0.5 mg/cm²; the line gives 18 and 26.</p>
    </Frame>
  );
}

/* ───────────── 12. phototherapy-planner ───────────── */
const fresh = (start: number, step: number): NbState => ({ doses: [round(start)], step, stopped: false, msg: 'First session given. How did the skin look 24 hours later?' });
function PhototherapyPlanner() {
  const [mode, setMode] = useState<'type' | 'med'>('type'); const [ty, setTy] = useState('IV'); const [med, setMed] = useState(400); const plan = mode === 'type' ? NBUVB[ty] : nbFromMed(med); const [gap, setGap] = useState(2);
  const [s, setS] = useState<NbState>(() => fresh(NBUVB.IV.start, NBUVB.IV.step)); const [ev, setEv] = useState<Eryth[]>(['e0']);
  const reset = (p: { start: number; step: number }) => { setS(fresh(p.start, p.step)); setEv(['e0']); };
  const go = (e: Eryth, g = gap) => { if (s.doses.length >= 36) return; const nx = nbNext(s, plan, e, g); setS(nx); if (nx.doses.length > s.doses.length) setEv((v) => [...v.slice(0, -1), e, 'e0']); };
  const skip = (n: number) => { let c = s; const add: Eryth[] = []; for (let i = 0; i < n && c.doses.length < 36 && !c.stopped; i++) { c = nbNext(c, plan, 'e0', 2); add.push('e0'); } setS(c); setEv((v) => [...v, ...add]); };
  const n = s.doses.length; const last = s.doses[n - 1]; const top = Math.max(plan.start * 3, ...s.doses) * 1.1; const T = clampTone(useProgress((q) => q.tone)); const look: Lesion[] = [];
  const show: [Eryth, string, string, number][] = [['e0', 'No change', 'step up', 0], ['e1', 'Just visible', 'repeat', 0.25], ['e2', 'Clear, lasting', 'skip one, back up', 0.6], ['e3', 'Painful, blisters', 'stop', 0.95]];
  return (
    <Frame id="phototherapy-planner" title="Run a course of narrowband UVB" sub="Give the light, read the skin next day, decide the next dose." src={['tx-nbtable', 'tx-chi22', 'tx-lite24', 'tx-ucsf16', 'tx-aadnpfuv']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Start by" value={mode} options={[{ v: 'type', l: 'Phototype' }, { v: 'med', l: 'MED test' }]} onChange={(v) => { setMode(v); reset(v === 'type' ? NBUVB[ty] : nbFromMed(med)); }} />
        {mode === 'type' ? <Segmented label="Fitzpatrick type (how it burns and tans)" value={ty} options={['I', 'II', 'III', 'IV', 'V', 'VI'].map((v) => ({ v, l: v }))} onChange={(v) => { setTy(v); reset(NBUVB[v]); }} /> : <Slider label="Minimal erythema dose" value={med} min={200} max={1500} step={50} unit=" mJ/cm²" onChange={(v) => { setMed(v); reset(nbFromMed(v)); }} hint="Start at half, step up by a tenth of it" />}
      </div>
      <div className={cn(TWO, 'mt-3')}>
        <div className="min-w-0 space-y-3">
          <Plot x={[0, Math.max(12, n + 1)]} y={[0, top]} xLabel="session" yLabel="dose, mJ/cm²" xTicks={[1, 6, 12, 18, 24, 30, 36].filter((v) => v <= Math.max(12, n + 1))} yTicks={[0, Math.round(top / 3 / 50) * 50, Math.round((top * 2) / 3 / 50) * 50]} title={`Dose over ${n} sessions, now ${last} mJ per square centimeter`}>
            {(sx, sy) => <g>{s.doses.map((d, i) => { const w = Math.min(14, (sx(1) - sx(0)) * 0.7); const e = ev[i] ?? 'e0'; const c = s.stopped && i === n - 1 ? RED : e === 'e1' ? AMBER : e === 'e2' ? RED : VIOLET; return <g key={i}><rect x={sx(i + 1) - w / 2} y={sy(d)} width={w} height={Math.max(0, sy(0) - sy(d))} rx={2} fill={c} opacity={i === n - 1 ? 1 : 0.6} />{e !== 'e0' && <text x={sx(i + 1)} y={sy(d) - 3} textAnchor="middle" fontSize={9} fill="currentColor">{e.toUpperCase()}</text>}</g>; })}</g>}
          </Plot>
          <div className="grid grid-cols-3 gap-2"><Stat label="Session" value={n} /><Stat label="Dose now" value={`${round(last)}`} tone={VIOLET} /><Stat label="Ceiling" value={plan.max} /></div>
          <Verdict tone={s.stopped ? 'stop' : 'info'} title={s.stopped ? 'Course on hold' : `Session ${n}: ${round(last)} mJ/cm²`}>{s.msg}</Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          <ToneBar />
          <div className="text-sm font-medium">The skin 24 hours after the last dose</div>
          <div className="grid grid-cols-2 gap-2">{show.map(([e, a, b, k]) => (
            <button key={e} type="button" disabled={s.stopped || n >= 36} onClick={() => go(e)} className="rounded-xl border p-2 text-left text-xs transition hover:border-primary disabled:opacity-50">
              <SkinPatch w={120} h={54} title={`${a} after light on this skin`} lesions={k > 0 ? [{ k: 'macule', x: 60, y: 27, r: 25, hue: T >= 4 ? 'violet' : 'red', s: k, soft: k < 0.5, aspect: 2, irr: 0.05 }, ...(e === 'e3' ? [{ k: 'bulla' as const, x: 44, y: 24, r: 8 }, { k: 'bulla' as const, x: 78, y: 30, r: 6 }] : [])] : look} />
              <span className="mt-1 block font-semibold">{e.toUpperCase()} {a}</span><span className="text-muted-foreground">{b}</span>
            </button>))}</div>
          <Slider label="Days since the last session" value={gap} min={2} max={30} onChange={setGap} hint={gap <= 3 ? 'On schedule' : gap <= 7 ? 'Same dose' : gap <= 14 ? 'Down 25%' : gap <= 21 ? 'Down 50% or restart' : 'Start over'} />
          <div className="flex flex-wrap gap-2"><Button variant="soft" disabled={s.stopped || n >= 36} onClick={() => skip(5)}>5 clean sessions</Button><Button variant="outline" onClick={() => reset(plan)}><RotateCcw className="h-4 w-4" /> New course</Button></div>
          <p className="text-xs text-muted-foreground">On dark skin look for a violet or deeper brown tint and press for warmth and pain: {'"'}no pink{'"'} is not {'"'}no burn{'"'}.</p>
        </div>
      </div>
      <div className="mt-3 rounded-xl border p-3 text-sm"><b>Before each session:</b> new drugs (doxycycline, thiazides, retinoids)? Goggles on, genitals covered, face shielded if clear, same position. Three to five sessions a week; most courses take 20 to 30. In the LITE trial a home unit cleared or nearly cleared 33% against 26% in the clinic at 12 weeks, because people finished it.</div>
    </Frame>
  );
}

/* ───────────── 13. lidocaine-dose ───────────── */
interface LidoIn { kg: number; age: number; pct: number; epi: boolean; mL: number }
const LIDO: { l: string; v: LidoIn }[] = [{ l: 'Man 80 kg, excision', v: { kg: 80, age: 45, pct: 1, epi: true, mL: 12 } }, { l: 'Girl 16 kg, 4 y, cut chin', v: { kg: 16, age: 4, pct: 1, epi: false, mL: 3 } }, { l: 'Infant 8 kg, 10 mo', v: { kg: 8, age: 0.8, pct: 1, epi: false, mL: 2 } }, { l: 'Same infant, 2%', v: { kg: 8, age: 0.8, pct: 2, epi: false, mL: 2 } }];
const TOX = ['Numb lips, metallic taste', 'Ringing ears, dizzy, blurred sight', 'Restless, slurred, drowsy', 'Twitching, tremor', 'Seizure', 'Breathing stops, heart fails'];
function LidocaineDose() {
  const [q, setQ] = useState<LidoIn>(LIDO[1].v); const [name, setName] = useState(LIDO[1].l); const up = (p: Partial<LidoIn>) => { setQ((s) => ({ ...s, ...p })); setName(''); };
  const m = lidoMax(q.kg, q.epi, q.age); const maxMl = Math.floor(mlOf(m.mg, q.pct) * 10) / 10; const mg = q.mL * q.pct * 10; const share = m.mg > 0 ? mg / m.mg : 0; const over = share > 1; const e = emlaMax(q.age * 12, q.kg); const f = clamp(share, 0, 1.3) / 1.3;
  const ageL = q.age < 1 ? `${Math.round(q.age * 12)} months` : `${round(q.age)} years`;
  return (
    <Frame id="lidocaine-dose" title="How many milliliters may I inject?" sub="Work it out before you draw it up. 1% means 10 mg in each mL." src={['tx-xylolabel', 'tx-aafplido', 'tx-aafplac', 'tx-emla']}>
      <Presets items={LIDO} on={name} onPick={(v, l) => { setQ(v); setName(l); }} />
      <div className={TWO}>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 330 92" className="h-auto w-full" role="img" aria-label={`Syringe: ${q.mL} mL planned of ${maxMl} mL allowed`}><title>{`Planned ${q.mL} mL is ${round(share * 100)} percent of the maximum of ${maxMl} mL`}</title>
            <rect x={40} y={24} width={230} height={36} rx={5} fill="none" stroke="currentColor" strokeWidth={2} /><rect x={42} y={26} width={226 * f} height={32} fill={over ? RED : share > 0.8 ? AMBER : 'hsl(195 80% 55%)'} opacity={0.75} /><path d={`M${42 + 226 * f},22 V62 M${42 + 226 * f},42 H${Math.min(326, 300 + 22 * f)}`} stroke="currentColor" strokeWidth={3} />
            <path d="M40,42 H22 M22,40 L4,42 L22,44" stroke="currentColor" strokeWidth={1.6} fill="none" /><path d={`M${42 + 226 / 1.3},18 V66`} stroke={RED} strokeWidth={2.4} strokeDasharray="4 3" /><text x={42 + 226 / 1.3} y={13} textAnchor="middle" fontSize={11} fontWeight={700} fill={RED}>{`max ${maxMl} mL`}</text><text x={48} y={82} fontSize={11} fill="currentColor">{`${q.mL} mL of ${q.pct}%${q.epi ? ' with epinephrine' : ''} = ${round(mg)} mg`}</text>
          </svg>
          <div className="grid grid-cols-3 gap-2"><Stat label="Ceiling" value={`${round(m.mg)} mg`} /><Stat label="In mL" value={`${maxMl} mL`} tone={BLUE} /><Stat label="Per kg" value={`${round(m.mgkg, 2)} mg`} /></div>
          <Verdict tone={over ? 'stop' : share > 0.8 ? 'warn' : 'ok'} title={over ? `Over the limit by ${round(mg - m.mg)} mg` : `${round(share * 100)}% of the maximum`}>{`${round(q.kg)} kg x ${round(m.mgkg, 2)} mg/kg${m.capped ? `, capped at ${q.epi ? 500 : 300} mg` : ''} = ${round(m.mg)} mg; divided by ${q.pct * 10} mg/mL = ${maxMl} mL. ${m.note}`}{over && q.pct > 0.5 ? ' Halve the strength and you double the volume; 0.5% numbs skin just as well.' : ''}</Verdict>
          <div className="grid gap-3 sm:grid-cols-2">
            <Slider label="Weight" value={q.kg} min={3} max={120} unit=" kg" onChange={(v) => up({ kg: v })} /><Slider label={`Age: ${ageL}`} value={q.age} min={0} max={80} step={0.2} onChange={(v) => up({ age: v })} />
            <Slider label="Planned volume" value={q.mL} min={0} max={50} step={0.5} unit=" mL" onChange={(v) => up({ mL: v })} />
            <Segmented label="Strength" value={String(q.pct)} options={[{ v: '0.5', l: '0.5%' }, { v: '1', l: '1%' }, { v: '2', l: '2%' }]} onChange={(v) => up({ pct: Number(v) })} />
            <Toggle label="With epinephrine" on={q.epi} onChange={(v) => up({ epi: v })} hint="Less bleeding, longer effect, higher ceiling" />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border p-3"><div className="mb-2 font-semibold">Toxicity climbs in this order</div>
            <ol className="space-y-1">{TOX.map((t, i) => <li key={t} className="flex items-center gap-2 text-sm"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: `hsl(${48 - i * 9} 85% ${46 - i * 3}%)` }}>{i + 1}</span>{t}</li>)}</ol>
            <p className="mt-2 text-sm">Stop injecting at the first sign. Airway and oxygen, a benzodiazepine for a seizure, call for lipid emulsion. A sleepy toddler cannot tell you about step 1.</p></div>
          <Verdict tone="info" title="Epinephrine on fingers, nose, ears">Up to 1:100,000 is safe in digits with normal circulation, 1:200,000 on nose and ears. Avoid it where the arteries are bad.</Verdict>
          <Verdict tone="info" title="Make it hurt less">9 mL lidocaine + 1 mL bicarbonate 8.4%, warm it, 30-gauge needle, pinch, go slowly and deep to the dermis, enter through numb skin.</Verdict>
          <Verdict tone="info" title={`Lidocaine-prilocaine cream here: ${e.g} g on ${e.cm2} cm² for ${e.h} hour${e.h > 1 ? 's' : ''} at most`}>Not under 37 weeks of gestation, and not under 12 months with a drug that makes methemoglobin.</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 14. ellipse-lab ───────────── */
type CutSite = 'forehead' | 'cheek' | 'forearm' | 'back';
const CUTS: Record<CutSite, { l: string; lines: number; note: string }> = {
  forehead: { l: 'Forehead', lines: 0, note: 'Lines run across, like frown lines. The temporal nerve is shallow at the temple.' },
  cheek: { l: 'Cheek', lines: 125, note: 'Lines run down and out from the nose. Keep the scar in or beside a fold.' },
  forearm: { l: 'Forearm', lines: 80, note: 'Lines run around the limb. Along the limb the scar pulls and widens.' },
  back: { l: 'Upper back', lines: 8, note: 'High pull whatever you do: warn about a wide scar, close in layers.' },
};
interface CutIn { site: CutSite; d: number; m: number; r: number; a: number }
const CUT_CASES: { l: string; v: CutIn }[] = [{ l: 'Mole 6 mm, back', v: { site: 'back', d: 6, m: 2, r: 3, a: 8 } }, { l: 'Too short', v: { site: 'forearm', d: 10, m: 2, r: 1.5, a: 80 } }, { l: 'Across the lines', v: { site: 'forehead', d: 6, m: 2, r: 3, a: 90 } }, { l: 'Cancer 10 mm, 4 mm margin', v: { site: 'cheek', d: 10, m: 4, r: 3, a: 125 } }];
function EllipseLab() {
  const [q, setQ] = useState<CutIn>(CUT_CASES[0].v); const [name, setName] = useState(CUT_CASES[0].l); const [view, setView] = useState<'plan' | 'closed' | 'punch' | 'shave'>('plan'); const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T];
  const up = (p: Partial<CutIn>) => { setQ((s) => ({ ...s, ...p })); setName(''); };
  const E = ellipse(q.d, q.m, q.r); const S = CUTS[q.site]; const off = offLines(q.a, S.lines); const mmw = Math.max(48, Math.ceil(Math.max(E.length * 1.25, E.width * 1.9) / 10) * 10); const u = 240 / mmw; const W = E.width * u, L = E.length * u; const cx = 120, cy = 84; const bad = off > 30;
  const lens = `M${cx - L / 2},${cy} Q${cx},${cy - W} ${cx + L / 2},${cy} Q${cx},${cy + W} ${cx - L / 2},${cy}Z`; const n = Math.max(2, Math.min(16, Math.round(E.length / 5))); const gap = bad ? 2.4 + off / 30 : q.site === 'back' ? 2 : 1;
  const pun = E.width; const canPunch = pun <= 8;
  const les: Lesion[] = view === 'closed' ? [] : [{ k: q.d > 9 ? 'pearly' : 'papule', x: cx, y: cy, r: (q.d / 2) * u, hue: q.d > 9 ? 'skin' : 'brown', s: 0.9, irr: 0.12, seed: 4 }];
  return (
    <Frame id="ellipse-lab" title="Plan the cut" sub="Set margin, length and direction. Then close it and see the scar." src={['tx-aafpfusi', 'tx-aafplac', 'tx-keloid09']}>
      <Presets items={CUT_CASES} on={name} onPick={(v, l) => { setQ(v); setName(l); setView('plan'); }} />
      <div className="mb-3"><ToneBar /></div>
      <div className={TWO}>
        <div className="min-w-0 space-y-3">
          <SkinPatch w={240} h={168} mm={mmw} lesions={les} title={`${S.l}: ${view === 'plan' ? `ellipse ${round(E.length)} by ${round(E.width)} mm, ${round(off)} degrees off the tension lines` : view === 'closed' ? `closed wound ${round(E.length)} mm long` : view === 'punch' ? `punch ${round(pun)} mm` : 'shave'}`}>
            <g transform={`rotate(${S.lines} ${cx} ${cy})`} stroke={t.line} strokeWidth={0.9} fill="none" opacity={0.65} strokeDasharray="7 4">{Array.from({ length: 17 }, (_, i) => <path key={i} d={`M-70,${cy - 160 + i * 20} q95,${i % 2 ? 4 : -4} 190,0 t190,0`} />)}</g>
            {view === 'plan' && <g transform={`rotate(${q.a} ${cx} ${cy})`}><path d={lens} fill="none" stroke="#1d3fa6" strokeWidth={2.2} /><circle cx={cx} cy={cy} r={W / 2} fill="none" stroke="#1d3fa6" strokeWidth={1} strokeDasharray="3 3" />{E.dogEar && [-1, 1].map((k) => <circle key={k} cx={cx + (k * L) / 2} cy={cy} r={Math.max(5, W * 0.17)} fill={RED} opacity={0.45} />)}</g>}
            {view === 'closed' && <g transform={`rotate(${q.a} ${cx} ${cy})`}><path d={`M${cx - L / 2},${cy} H${cx + L / 2}`} stroke={lesionColor(T, 'red', 0.85)} strokeWidth={gap * 2.2} strokeLinecap="round" />{Array.from({ length: n }, (_, i) => { const x = cx - L / 2 + ((i + 0.5) * L) / n; return <path key={i} d={`M${x},${cy - 6} V${cy + 6} m-2.5,-8 l5,-3`} stroke="#1b2a6b" strokeWidth={1.1} />; })}{E.dogEar && [-1, 1].map((k) => <ellipse key={k} cx={cx + (k * (L / 2 + 3))} cy={cy} rx={Math.max(6, W * 0.2)} ry={Math.max(4, W * 0.13)} fill={mix(t.base, '#ffffff', 0.25)} stroke={t.line} strokeWidth={0.8} />)}</g>}
            {view === 'punch' && <circle cx={cx} cy={cy} r={(pun / 2) * u} fill="none" stroke={canPunch ? '#1d3fa6' : RED} strokeWidth={2.4} />}
            {view === 'shave' && <ellipse cx={cx} cy={cy} rx={(q.d / 2 + 1) * u} ry={(q.d / 2 + 1) * u * 0.9} fill="none" stroke="#1d3fa6" strokeWidth={2} strokeDasharray="5 2" />}
          </SkinPatch>
          <Segmented label="Show" value={view} options={[{ v: 'plan', l: 'Ellipse' }, { v: 'closed', l: 'Closed' }, { v: 'punch', l: 'Punch' }, { v: 'shave', l: 'Shave' }]} onChange={setView} />
          <div className="grid grid-cols-3 gap-2"><Stat label="Width" value={`${round(E.width)} mm`} /><Stat label="Scar length" value={`${round(E.length)} mm`} tone={BLUE} /><Stat label="Tip angle" value={`${round(E.tip)}°`} tone={E.dogEar ? RED : undefined} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Site" value={q.site} options={(Object.keys(CUTS) as CutSite[]).map((k) => ({ v: k, l: CUTS[k].l }))} onChange={(v) => up({ site: v, a: CUTS[v].lines })} />
          <Slider label="Lesion" value={q.d} min={3} max={20} unit=" mm" onChange={(v) => up({ d: v })} /><Slider label="Margin each side" value={q.m} min={0} max={10} unit=" mm" onChange={(v) => up({ m: v })} hint="Mole for the lab 1 to 3; cancers have their own tables" />
          <Slider label="Length to width" value={q.r} min={1} max={4} step={0.25} unit=" : 1" onChange={(v) => up({ r: v })} /><Slider label="Direction of the cut" value={q.a} min={0} max={175} step={5} unit="°" onChange={(v) => up({ a: v })} hint={`${round(off)}° off the tension lines (dashed)`} />
          {view === 'punch' ? <Verdict tone={canPunch ? 'ok' : 'warn'} title={canPunch ? `Punch ${round(pun)} mm: one or two stitches` : 'Too wide to punch out whole'}>{canPunch ? 'Round hole to the fat. Stretch the skin across the tension lines as you turn: the hole becomes an oval along them.' : 'Use a 4 mm punch for a sample of a rash or a big lesion, or cut an ellipse. Do not punch the pale center of a suspected melanoma and call it done.'}</Verdict>
            : view === 'shave' ? <Verdict tone={q.d > 9 ? 'warn' : 'ok'} title="Shave: for raised, surface lesions">Good for skin tags, seborrheic keratosis and a suspected basal cell cancer. No stitches, heals open. A flat dark lesion that could be melanoma needs its full depth: deep saucer or ellipse.</Verdict>
              : <><Verdict tone={E.dogEar ? 'stop' : 'ok'} title={E.dogEar ? 'Dog ears at both ends' : 'Lies flat'}>{E.dogEar ? `At ${q.r}:1 the tips are blunt and the skin bunches. Lengthen to 3:1 (${round(E.width * 3)} mm).` : `Width ${q.d} + 2 x ${q.m} = ${round(E.width)} mm; times ${q.r} = ${round(E.length)} mm. The scar is ${round(E.length / Math.max(1, q.d), 1)} times the lesion: tell the patient first.`}</Verdict>
                <Verdict tone={bad ? 'stop' : 'info'} title={bad ? `Across the pull (${round(off)}°)` : 'Along the lines'}>{bad ? 'Tension drags the edges apart: the scar widens. Turn the ellipse to the dashed lines.' : S.note}</Verdict></>}
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Books pair 3:1 with a 30° tip. With straight sides 3:1 gives 37°, and 30° needs 3.7:1; curved sides are blunter still. Flat skin forgives 3:1, a convex arm may not.</p>
    </Frame>
  );
}

/* ───────────── 15. suture-planner ───────────── */
type Tech = 'simple' | 'deep' | 'mattress' | 'subcut' | 'glue';
const TECH: Record<Tech, { l: string; use: string; d: string[] }> = {
  simple: { l: 'Simple interrupted', use: 'The default. Enter at 90°, take equal bites, evert the edges. One bad stitch can come out alone.', d: ['M130,62 C122,100 208,100 200,62', 'M130,62 L200,62'] },
  deep: { l: 'Deep dermal', use: 'Absorbable, knot down. Takes the pull off the skin; needed on trunk and shoulders. Then a light skin layer.', d: ['M163,118 C128,116 132,82 160,84 M167,118 C202,116 198,82 170,84', 'M160,84 L170,84 M158,122 L172,122'] },
  mattress: { l: 'Vertical mattress', use: 'Far-far, near-near. Strong eversion for thick or lax skin; leaves marks, so out early.', d: ['M112,62 C112,124 218,124 218,62', 'M144,62 C146,80 184,80 186,62 M112,62 L144,62'] },
  subcut: { l: 'Running subcuticular', use: 'In the dermis, no marks on the surface. For clean, low-tension wounds, face and body.', d: ['M110,78 q14,14 28,0 t28,0 t28,0 t28,0', ''] },
  glue: { l: 'Tissue glue', use: 'Clean, straight, dry, low pull, under 12 hours. Not on joints, lips, bites or hair (except hair twisting). Keeps a child off the needle.', d: ['', ''] },
};
function SuturePlanner() {
  const [site, setSite] = useState<StitchSite>('face'); const [tech, setTech] = useState<Tech>('simple'); const [pull, setPull] = useState(false); const [kid, setKid] = useState(true); const [day, setDay] = useState(4);
  const S = STITCH[site]; const [a, b] = S.days; const ok = day >= a && day <= b; const noGlue = tech === 'glue' && (pull || site === 'hand' || site === 'palm' || site === 'scalp');
  return (
    <Frame id="suture-planner" title="Which stitch, and when does it come out?" sub="Pick the site, the pull and the method." src={['tx-aafplac', 'tx-aafpfusi', 'tx-smack96']}>
      <Segmented label="Site" value={site} options={(Object.keys(STITCH) as StitchSite[]).map((k) => ({ v: k, l: STITCH[k].name }))} onChange={setSite} />
      <div className={cn(TWO, 'mt-3')}>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 330 150" className="h-auto w-full rounded-xl" role="img" aria-label={`${TECH[tech].l} in cross-section`}><title>{`${TECH[tech].l}: path of the thread through epidermis, dermis and fat`}</title>
            <rect x={0} y={62} width={330} height={10} fill="#d998a8" /><rect x={0} y={72} width={330} height={48} fill="#f1c9cb" /><rect x={0} y={120} width={330} height={30} fill="#f8e6b6" />
            <path d={`M165,${tech === 'mattress' || tech === 'simple' ? 57 : 62} V122`} stroke="#8e1d26" strokeWidth={pull ? 4 : 2} />{(tech === 'mattress' || tech === 'simple') && <path d="M140,62 Q165,50 190,62Z" fill="#d998a8" />}
            {pull && <g stroke="#333" strokeWidth={2} fill="none"><path d="M60,96 H24 l8,-5 m-8,5 l8,5 M270,96 h36 l-8,-5 m8,5 l-8,5" /></g>}
            {TECH[tech].d[0] && <path d={TECH[tech].d[0]} fill="none" stroke="#1b3fb0" strokeWidth={2.6} strokeDasharray={tech === 'deep' || tech === 'subcut' ? undefined : '5 3'} />}{TECH[tech].d[1] && <path d={TECH[tech].d[1]} fill="none" stroke="#1b3fb0" strokeWidth={2.6} />}
            {tech === 'glue' && <path d="M112,60 Q165,46 218,60 Z" fill="#8a6bd1" opacity={0.75} />}{tech === 'mattress' && <circle cx={112} cy={60} r={3.4} fill="#1b3fb0" />}{tech === 'simple' && <circle cx={132} cy={60} r={3.4} fill="#1b3fb0" />}
            <g fontSize={9.5} fill="#2a1812"><text x={6} y={71}>epidermis</text><text x={6} y={86}>dermis</text><text x={6} y={138}>fat</text></g>
          </svg>
          <Segmented label="Method" value={tech} options={(Object.keys(TECH) as Tech[]).map((k) => ({ v: k, l: TECH[k].l }))} onChange={setTech} />
          <Verdict tone={noGlue ? 'stop' : pull && tech !== 'deep' && tech !== 'mattress' ? 'warn' : 'info'} title={noGlue ? 'Not here' : TECH[tech].l}>{noGlue ? 'Glue needs a dry, still, hairless wound with no pull.' : TECH[tech].use}{pull && tech !== 'deep' && tech !== 'mattress' && !noGlue ? ' With this pull add deep absorbable stitches first.' : ''}</Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2"><Stat label="Thread" value={S.size} /><Stat label="Out on day" value={`${a} to ${b}`} tone={BLUE} /></div>
          <svg viewBox="0 0 330 62" className="h-auto w-full" role="img" aria-label={`Remove between day ${a} and ${b}; day ${day} chosen`}><title>{`Removal window day ${a} to ${b}`}</title>
            <rect x={12} y={22} width={306} height={10} rx={5} fill="currentColor" opacity={0.13} /><rect x={12 + (a / 24) * 306} y={22} width={Math.max(6, ((b - a) / 24) * 306)} height={10} rx={3} fill={GREEN} /><path d={`M${12 + (day / 24) * 306},14 v26`} stroke={ok ? GREEN : RED} strokeWidth={3} />{[0, 7, 14, 21].map((d) => <text key={d} x={12 + (d / 24) * 306} y={54} fontSize={10} textAnchor="middle" fill="currentColor">{d === 0 ? 'day 0' : d}</text>)}</svg>
          <Slider label="Take them out on day" value={day} min={1} max={24} onChange={setDay} />
          <Verdict tone={ok ? 'ok' : day < a ? 'stop' : 'warn'} title={ok ? 'In the window' : day < a ? 'Too early: it can open' : 'Late: ladder marks'}>{ok ? S.tip : day < a ? 'At 2 weeks a wound has only 8 to 15% of its final strength; before that the stitches do the work.' : 'Threads that stay leave cross-hatching and tracks.'}</Verdict>
          <Toggle label="Wide gap or strong pull" on={pull} onChange={setPull} /><Toggle label="Child" on={kid} onChange={setKid} />
          {kid && <Verdict tone="info" title="For a child">Topical lidocaine, epinephrine and tetracaine gel for 20 to 30 minutes (from 1 month; not on fingers, nose or earlobes), then glue or fast-absorbing gut, so nobody has to pull stitches.</Verdict>}
          <Verdict tone="info" title="Aftercare">Clean with tap water, plain petrolatum, cover, repeat daily. In 1,249 skin surgery wounds petrolatum had 2.0% infections and bacitracin 0.9% (no clear difference), and only bacitracin caused allergy.</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 16. danger-zones ───────────── */
type Nerve = 'temporal' | 'zygomatic' | 'buccal' | 'marginal' | 'accessory' | 'auricular';
const NERVES: Record<Nerve, { name: string; hue: number; d: string; where: string; lost: string; ask: string; safe: string; lx: number; ly: number }> = {
  temporal: { name: 'Temporal (frontal) branch', hue: 5, d: 'M138,160 C156,146 176,120 206,78', where: 'From 0.5 cm below the tragus to 2 cm above the outer brow. Shallowest where it crosses the zygomatic arch and temple.', lost: 'The brow drops and will not lift. The forehead is smooth on that side.', ask: 'Raise your eyebrows', safe: 'Stay in the superficial fat at the temple. Numb with plenty of fluid to lift the skin.', lx: 176, ly: 74 },
  zygomatic: { name: 'Zygomatic branch', hue: 38, d: 'M138,160 C162,150 188,138 216,128', where: 'Across the cheekbone to the eye.', lost: 'The eye does not close: dry, exposed cornea.', ask: 'Shut your eyes tight', safe: 'Many cross-links: recovery is common. Protect the eye meanwhile.', lx: 172, ly: 134 },
  buccal: { name: 'Buccal branch', hue: 95, d: 'M138,162 C164,166 196,168 226,166', where: 'Across the mid cheek with the parotid duct.', lost: 'Weak upper lip, food pools in the cheek.', ask: 'Puff out your cheeks', safe: 'Clear fluid from a cheek wound may be saliva from the duct.', lx: 166, ly: 181 },
  marginal: { name: 'Marginal mandibular branch', hue: 210, d: 'M138,163 C142,184 150,204 172,214 C196,222 214,212 232,196', where: 'Along the lower edge of the jaw, on average at the angle, up to 17 mm below it. Lower still in old age.', lost: 'The lower lip does not go down on that side: a crooked smile, drooling.', ask: 'Show me your lower teeth', safe: 'Superficial over the facial artery. Few cross-links, so loss often stays.', lx: 184, ly: 236 },
  accessory: { name: 'Spinal accessory nerve', hue: 275, d: 'M126,228 C112,244 98,262 80,282', where: "Leaves Erb's point at the back edge of the sternocleidomastoid, a third to half way down, then lies just under the skin of the posterior triangle.", lost: 'The shoulder droops, the shoulder blade wings, the arm will not lift above the head. Months of ache.', ask: 'Shrug, then lift your arm sideways', safe: 'The classic loss is after a lymph node biopsy. Do not dig in the posterior triangle in the office.', lx: 20, ly: 268 },
  auricular: { name: 'Great auricular nerve', hue: 165, d: 'M126,228 C130,208 130,190 126,170', where: "Climbs from Erb's point over the sternocleidomastoid to the earlobe.", lost: 'Numb earlobe and jaw angle. No weakness.', ask: 'Can you feel me touch the earlobe?', safe: 'Warn before surgery below the ear.', lx: 52, ly: 200 },
};
const QUIZ: { q: string; a: Nerve }[] = [{ q: 'After a cyst was cut from the temple, one brow sits low.', a: 'temporal' }, { q: 'After a node biopsy in the side of the neck a teenager cannot comb her hair.', a: 'accessory' }, { q: 'After a lipoma was removed at the jaw edge the smile is crooked.', a: 'marginal' }, { q: 'After surgery below the ear an earring feels like nothing.', a: 'auricular' }, { q: 'After a deep cheekbone excision the eye stays open at night.', a: 'zygomatic' }];
function FaceSign({ n }: { n: Nerve }) {
  const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T]; const ink = mix(t.line, '#000000', 0.4);
  return (
    <svg viewBox="0 0 150 150" className="mx-auto h-auto w-full max-w-[170px]" role="img" aria-label={`${NERVES[n].ask}: ${NERVES[n].lost}`}><title>{`When asked: ${NERVES[n].ask}`}</title>
      {n === 'accessory' ? <g stroke={ink} strokeWidth={2} fill={t.base}><path d="M10,146 Q14,96 58,88 L58,70 H92 L92,82 Q134,80 142,146Z" transform="matrix(1 0 0 1 0 0)" /><circle cx={75} cy={42} r={30} /><path d="M16,104 l0,24 m-5,-6 l5,7 l5,-7" fill="none" stroke={RED} strokeWidth={3} /></g> : <g>
        <ellipse cx={75} cy={75} rx={52} ry={64} fill={t.base} stroke={ink} strokeWidth={1.6} />
        <g fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round">
          <path d={n === 'temporal' ? 'M84,36 Q100,28 114,38' : 'M84,50 Q100,43 114,51'} /><path d={n === 'temporal' ? 'M36,57 Q50,55 66,56' : 'M36,51 Q50,43 66,50'} />
          {n === 'temporal' && <path d="M82,22 q16,-5 30,3 M84,28 q14,-4 28,2" strokeWidth={1.2} />}
          {n === 'zygomatic' ? <><path d="M86,64 q12,7 26,0" /><path d="M38,64 q12,-9 26,0 q-12,8 -26,0" /><circle cx={51} cy={64} r={3.2} fill={ink} /></> : <><path d="M86,64 q12,-8 26,0 q-12,8 -26,0" /><circle cx={99} cy={64} r={3} fill={ink} /><path d="M38,64 q12,-8 26,0 q-12,8 -26,0" /><circle cx={51} cy={64} r={3} fill={ink} /></>}
          <path d="M75,70 v18 q-6,4 -2,6" strokeWidth={1.6} />
          {n === 'marginal' ? <path d="M52,108 L74,108 Q92,107 102,102 Q98,124 76,116 Q62,112 52,108Z" fill="#ffffff" /> : n === 'buccal' ? <><path d="M54,112 Q70,110 98,106" /><path d="M104,96 q14,10 2,22" /></> : <path d="M56,108 Q75,116 96,108" />}
        </g>
        <path d={n === 'temporal' ? 'M22,40 l8,12' : n === 'zygomatic' ? 'M18,60 l12,3' : n === 'buccal' ? 'M22,104 l20,6' : n === 'marginal' ? 'M30,126 l18,-12' : 'M12,96 l12,0'} stroke={RED} strokeWidth={3} strokeLinecap="round" />
        {n === 'auricular' && <path d="M22,62 q-14,2 -10,20 q4,18 14,20" fill={t.base} stroke={ink} strokeWidth={1.6} />}{n === 'auricular' && <circle cx={22} cy={100} r={9} fill={RED} opacity={0.4} />}
      </g>}
    </svg>
  );
}
function DangerZones() {
  const [n, setN] = useState<Nerve>('temporal'); const [quiz, setQuiz] = useState(false); const [i, setI] = useState(0); const [ans, setAns] = useState<Nerve | null>(null); const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T]; const q = QUIZ[i % QUIZ.length]; const hide = quiz && ans === null;
  const tap = (k: Nerve) => { if (quiz && ans === null) setAns(k); setN(k); }; const N = NERVES[n];
  return (
    <Frame id="danger-zones" title="Where a small cut costs a movement" sub="Tap a nerve, or play the clinic backward: from the loss to the nerve." src={['tx-facecutis', 'tx-facial22']}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><ToneBar /><Button variant={quiz ? 'primary' : 'outline'} onClick={() => { setQuiz(!quiz); setAns(null); }}>{quiz ? 'Back to the map' : 'Test me'}</Button></div>
      {quiz && <div className="mb-3 space-y-2"><div className="rounded-xl border-2 border-dashed p-3 font-medium">{q.q} Which nerve?</div>{ans && <Verdict tone={ans === q.a ? 'ok' : 'stop'} title={ans === q.a ? 'Yes' : `No: ${NERVES[q.a].name}`}>{NERVES[q.a].lost} <button type="button" className="ml-1 font-semibold underline" onClick={() => { setI(i + 1); setAns(null); }}>Next</button></Verdict>}</div>}
      <div className={TWO}>
        <div className="min-w-0">
          <svg viewBox="0 0 300 310" className="mx-auto h-auto w-full max-w-[420px]" role="group" aria-label="Side of the head with six nerves"><title>Side of the head and neck with six nerves drawn as colored lines</title>
            <path d="M58,308 C74,274 78,236 70,206 C44,178 34,150 38,112 C44,40 116,6 172,18 C216,28 234,62 234,96 C234,106 232,112 236,122 L256,150 C258,156 248,159 240,160 C244,166 246,170 242,174 C246,180 246,186 240,192 C242,204 242,218 226,226 C210,232 196,232 186,238 C178,252 184,284 204,308 Z" fill={t.base} stroke={t.line} strokeWidth={1.4} />
            <path d="M112,180 L132,182 L196,304 L158,306 Z" fill={mix(t.base, '#b0403c', 0.18)} stroke={t.line} strokeWidth={0.7} opacity={0.8} />
            <path d="M146,138 C166,134 184,134 204,138 L204,146 C184,142 166,142 146,147 Z" fill="#ffffff" opacity={0.32} /><path d="M140,180 C142,200 150,212 166,218 C190,228 214,222 234,206" fill="none" stroke="#ffffff" strokeWidth={5} opacity={0.32} />
            <path d="M124,120 C108,116 104,138 112,152 C114,164 118,172 126,170 C134,166 132,150 136,142 C138,130 134,122 124,120 Z" fill={mix(t.base, t.line, 0.18)} stroke={t.line} /><path d="M204,104 q12,-6 24,0" stroke={mix(t.line, '#000000', 0.4)} strokeWidth={3} fill="none" /><path d="M210,118 q8,5 18,1" stroke={mix(t.line, '#000000', 0.4)} strokeWidth={1.8} fill="none" /><path d="M224,176 h18" stroke={mix(t.line, '#8e1d26', 0.5)} strokeWidth={2} />
            <g fontSize={8.5} fill={mix(t.line, T > 3 ? '#ffffff' : '#000000', 0.55)}><text x={156} y={156}>cheekbone</text><text x={146} y={264}>neck muscle</text></g>
            {(Object.keys(NERVES) as Nerve[]).map((k) => { const q2 = NERVES[k]; const on = n === k && !hide; return (
              <g key={k} {...pressable(() => tap(k))} aria-label={hide ? 'a nerve' : q2.name} className="cursor-pointer outline-none"><path d={q2.d} fill="none" stroke="#000" strokeOpacity={0.001} strokeWidth={16} /><path d={q2.d} fill="none" stroke="#ffffff" strokeWidth={on ? 7 : 4.6} opacity={0.65} strokeLinecap="round" /><path d={q2.d} fill="none" stroke={`hsl(${q2.hue} 80% 45%)`} strokeWidth={on ? 4.6 : 2.6} strokeLinecap="round" />
                {on && <text x={q2.lx} y={q2.ly} fontSize={10} fontWeight={700} fill="currentColor" style={{ paintOrder: 'stroke', stroke: 'hsl(var(--card))', strokeWidth: 3 }}>{q2.name.split(' ')[0]}</text>}</g>); })}
            <circle cx={138} cy={161} r={4} fill="#f4c430" stroke="#5a4300" /><circle cx={126} cy={228} r={4.5} fill="none" stroke="#5a4300" strokeWidth={2} /><text x={70} y={226} fontSize={9.5} fill="currentColor" style={{ paintOrder: 'stroke', stroke: 'hsl(var(--card))', strokeWidth: 3 }}>{"Erb's point"}</text>
          </svg>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">{(Object.keys(NERVES) as Nerve[]).map((k) => <Chip key={k} on={n === k && !hide} hue={NERVES[k].hue} onClick={() => tap(k)}>{NERVES[k].name}</Chip>)}</div>
        </div>
        {hide ? <Verdict tone="info" title="Your turn">Tap the line or its name.</Verdict> : <div className="min-w-0 space-y-3">
          <Verdict tone={n === 'auricular' ? 'warn' : 'stop'} title={N.name}><p><b>Runs:</b> {N.where}</p><p className="mt-1"><b>If cut:</b> {N.lost}</p></Verdict>
          <div className="rounded-xl border p-3 text-center"><div className="mb-1 text-sm font-medium">{'"'}{N.ask}{'"'}</div><FaceSign n={n} /><p className="text-xs text-muted-foreground">Affected side at the left of the picture</p></div>
          <Verdict tone="info" title="Before you cut">{N.safe} Test and chart the movement BEFORE the anesthetic: lidocaine near a nerve gives the same weakness for hours.</Verdict>
        </div>}
      </div>
    </Frame>
  );
}

export const TOOLS_TX: Record<string, () => ReactElement> = {
  'steroid-ladder': () => <SteroidLadder />,
  'ftu-planner': () => <FtuPlanner />,
  'absorption-map': () => <AbsorptionMap />,
  'vehicle-lab': () => <VehicleLab />,
  'nonsteroid-picker': () => <NonsteroidPicker />,
  'bleach-bath': () => <BleachBath />,
  'target-map': () => <TargetMap />,
  'monitor-planner': () => <MonitorPlanner />,
  'prednisone-taper': () => <PrednisoneTaper />,
  'uv-depth': () => <UvDepth />,
  'sunscreen-math': () => <SunscreenMath />,
  'phototherapy-planner': () => <PhototherapyPlanner />,
  'lidocaine-dose': () => <LidocaineDose />,
  'ellipse-lab': () => <EllipseLab />,
  'suture-planner': () => <SuturePlanner />,
  'danger-zones': () => <DangerZones />,
};
