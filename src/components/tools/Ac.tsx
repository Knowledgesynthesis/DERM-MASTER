/* eslint-disable react-refresh/only-export-components */
import { useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Cite } from '@/components/ui/Cite';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { FaceMap } from '@/components/skin/FaceMap';
import { FACE_NAME } from '@/lib/face';
import { TONES, blob, clampTone, lesionColor, mix, rng, scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import { Tree } from './Kit';
import {
  CLUES, FACE_DX, IGA_TEXT, PORE_DRUGS, PORE_TEXT, ROS, STEPS, acnePlan, anCount, antibioticReview, clamp, countSeverity, hiscr, hsLadder, hsSurgery, hurley, iga, igaSuccess, ihs4, ihs4Band, isoCourse, nightOn,
  pctChange, poreAfter, poreLesion, poreWarnings, rampCurve, rankFace, relapseHR, rosaceaDx, sarecycline,
  type Clue, type FaceDx, type HsBad, type HsCount, type HsIn, type PlanIn, type Pore, type PoreDrug, type PoreLesion, type RampIn, type RosF,
} from '@/lib/clinical/ac';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 45%)';
const BLUE = 'hsl(212 75% 50%)';
const VIOLET = 'hsl(300 45% 50%)';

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
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cn('rounded-full border px-3 py-1.5 text-xs font-medium transition sm:text-sm', on ? 'border-primary bg-primary/15' : 'hover:bg-muted')}>{children}</button>
);
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
const flip = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const useTone = () => clampTone(useProgress((s) => s.tone));

/* ───────────── 1. pore-lab ───────────── */
function PoreDrawing({ p, wide }: { p: Pore; wide: boolean }) {
  const T = useTone(); const t = TONES[T]; const k = poreLesion(p, wide);
  const X = 160, S = 62;
  const up = { normal: 0, micro: 0, closed: 9, open: 5, papule: 13, pustule: 17, nodule: 22 }[k];
  const w = 7 + p.plug * 2.3 + (k === 'nodule' ? 5 : 0);
  const mouth = k === 'closed' || k === 'micro' ? 2.5 : k === 'open' ? 12 : k === 'normal' ? 5 : 3;
  const top = S - up; const gl = 9 + p.sebum * 1.9;
  const inflamed = clamp(p.inflam / 10, 0, 1);
  const skin = mix(t.base, lesionColor(T, 'red', 0.8), k === 'papule' || k === 'pustule' || k === 'nodule' ? 0.25 + inflamed * 0.6 : inflamed * 0.2);
  const surf = `M0,${S} L${X - 74},${S} C${X - 44},${S} ${X - 40},${top} ${X - mouth},${top} L${X + mouth},${top} C${X + 40},${top} ${X + 44},${S} ${X + 74},${S} L320,${S}`;
  const canal = `M${X - mouth},${top} C${X - mouth},${top + 14} ${X - w},${top + 18} ${X - w},${96} C${X - w},138 ${X - 7},148 ${X - 6},168 L${X - 4},222 L${X + 4},222 L${X + 6},168 C${X + 7},148 ${X + w},138 ${X + w},96 C${X + w},${top + 18} ${X + mouth},${top + 14} ${X + mouth},${top} Z`;
  const inside = useMemo(() => { const R = rng(33); return Array.from({ length: 60 }, () => ({ a: R() * 2 - 1, b: R(), r: R() * 180 })); }, []);
  const cells = useMemo(() => { const R = rng(71); return Array.from({ length: 130 }, () => ({ s: R() > 0.5 ? 1 : -1, d: R(), y: R(), r: 1.5 + R() * 1.1 })); }, []);
  const flakes = Math.round(p.plug * 2.4), bugs = Math.round(p.cacnes * 5), imm = Math.round(p.inflam * 13);
  return (
    <svg viewBox="0 0 320 232" className="h-auto w-full rounded-xl" role="img" aria-label={`Follicle in cross-section: ${PORE_TEXT[k].name}`}>
      <title>{`Follicle in cross-section: ${PORE_TEXT[k].name}`}</title>
      <rect width={320} height={232} fill="hsl(var(--muted))" />
      <path d={`${surf} L320,232 L0,232 Z`} fill={mix(t.base, '#ffb9a6', 0.35)} />
      <path d={`${surf} L320,${S + 22} C${X + 60},${S + 24} ${X + 44},${top + 24} ${X + w + 4},${top + 24} L${X - w - 4},${top + 24} C${X - 44},${top + 24} ${X - 60},${S + 24} 0,${S + 22} Z`} fill={skin} />
      <path d={surf} fill="none" stroke={t.line} strokeWidth={2} />
      {inflamed > 0.05 && <ellipse cx={X} cy={112} rx={w + 26 + inflamed * 44} ry={36 + inflamed * 36} fill={RED} opacity={0.08 + inflamed * 0.2} />}
      <g fill="#f3cf63" stroke="#b98a1e" strokeWidth={0.8}>
        {[1, -1].map((s) => <g key={s}><circle cx={X + s * (10 + gl)} cy={150} r={gl} /><circle cx={X + s * (14 + gl * 1.7)} cy={150 + gl * 0.7} r={gl * 0.7} /><circle cx={X + s * (12 + gl * 1.5)} cy={150 - gl * 0.7} r={gl * 0.62} /><path d={`M${X + s * 4},160 L${X + s * (12 + gl * 0.6)},146`} strokeWidth={5} stroke="#f3cf63" /></g>)}
      </g>
      <path d={canal} fill={mix('#fbe9b0', '#ffffff', 0.25)} stroke={mix(t.line, '#7a3b2a', 0.3)} strokeWidth={2.4} strokeDasharray={k === 'nodule' ? '9 7' : undefined} />
      <path d={`M${X},222 C${X + 2},160 ${X - 2},110 ${X + (mouth > 4 ? 8 : 1)},${mouth > 4 ? top - 22 : top + 10}`} fill="none" stroke="#2a1a14" strokeWidth={1.4} />
      <ellipse cx={X} cy={222} rx={7} ry={6} fill="#5b3a2a" />
      <g>{inside.slice(0, flakes).map((q, i) => <ellipse key={i} cx={X + q.a * w * 0.72} cy={top + 12 + q.b * (100 - top)} rx={Math.min(8, w * 0.4)} ry={2.2} fill="#d8b98a" stroke="#a37f4d" strokeWidth={0.5} transform={`rotate(${(q.r - 90) * 0.3} ${X + q.a * w * 0.72} ${top + 12 + q.b * (100 - top)})`} />)}</g>
      {k === 'open' && <ellipse cx={X} cy={top + 3} rx={mouth} ry={5} fill="#241712" />}
      <g stroke="#6d28d9" strokeWidth={2} strokeLinecap="round">{inside.slice(0, bugs).map((q, i) => { const cx = X + q.a * w * 0.6, cy = 78 + q.b * 56; return <path key={i} d={`M${cx - 1.8},${cy} l3.6,${(q.r % 4) - 2}`} />; })}</g>
      {(k === 'pustule' || k === 'nodule') && <ellipse cx={X} cy={top + (k === 'pustule' ? 9 : 52)} rx={k === 'pustule' ? 17 : w + 8} ry={k === 'pustule' ? 8 : 20} fill="#f1edb4" stroke="#b9b25e" strokeWidth={0.8} opacity={0.95} />}
      <g fill="#2563eb" opacity={0.8}>{cells.slice(0, imm).map((q, i) => { const leak = k === 'nodule' && i % 3 === 0; const d = leak ? q.d * w * 0.9 : w + 4 + q.d * (12 + p.inflam * 5); return <circle key={i} cx={X + q.s * d} cy={74 + q.y * 72} r={q.r} />; })}</g>
      <g fontSize={10} className="fill-foreground" fill="currentColor">
        <text x={6} y={16}>Skin surface</text><text x={6} y={S + 15} opacity={0.85} style={{ fill: T > 3 ? '#fff' : '#2a1a14' }}>epidermis</text><text x={6} y={128} style={{ fill: '#3b1d14' }}>dermis</text><text x={X + 26 + gl * 2.2} y={206} textAnchor="middle" style={{ fill: '#3b1d14' }}>oil gland</text>
      </g>
      <g fontSize={9} transform="translate(196 8)"><rect width={118} height={34} rx={5} fill="hsl(var(--card))" opacity={0.92} /><path d="M7,10 h6" stroke="#6d28d9" strokeWidth={2.4} /><text x={18} y={13} fill="currentColor">C. acnes</text><circle cx={10} cy={24} r={2.4} fill="#2563eb" /><text x={18} y={27} fill="currentColor">immune cells</text><ellipse cx={74} cy={10} rx={5} ry={2} fill="#d8b98a" stroke="#a37f4d" strokeWidth={0.5} /><text x={83} y={13} fill="currentColor">keratin</text></g>
    </svg>
  );
}
const PORE_SKIN: Record<PoreLesion, Lesion[]> = {
  normal: [], micro: [],
  closed: [{ k: 'closed', x: 60, y: 45, r: 8, irr: 0.08 }], open: [{ k: 'open', x: 60, y: 45, r: 9, irr: 0.08 }],
  papule: [{ k: 'papule', x: 60, y: 45, r: 17, hue: 'red', s: 0.75, flare: 0.5 }],
  pustule: [{ k: 'papule', x: 60, y: 45, r: 19, hue: 'red', s: 0.8, flare: 0.5 }, { k: 'pustule', x: 60, y: 43, r: 8 }],
  nodule: [{ k: 'nodule', x: 60, y: 45, r: 36, hue: 'red', s: 0.75, soft: true, flare: 0.3 }],
};
const PORES: { l: string; v: { p: Pore; wide: boolean } }[] = [
  { l: 'Quiet pore', v: { p: { sebum: 3, plug: 1, cacnes: 2, inflam: 0 }, wide: false } },
  { l: 'Whitehead', v: { p: { sebum: 6, plug: 7, cacnes: 4, inflam: 1.5 }, wide: false } },
  { l: 'Blackhead', v: { p: { sebum: 6, plug: 8, cacnes: 3, inflam: 1 }, wide: true } },
  { l: 'Pustule', v: { p: { sebum: 7, plug: 6, cacnes: 8, inflam: 6 }, wide: false } },
  { l: 'Nodule', v: { p: { sebum: 9, plug: 8, cacnes: 9, inflam: 9 }, wide: false } },
];
function PoreLab() {
  const [s, setS] = useState(PORES[3].v); const [name, setName] = useState('Pustule'); const [drugs, setDrugs] = useState<PoreDrug[]>([]); const [wk, setWk] = useState(12);
  const end = poreAfter(s.p, drugs); const f = 1 - Math.exp(-wk / 4);
  const now = Object.fromEntries(STEPS.map((q) => [q.id, Math.round((s.p[q.id] + (end[q.id] - s.p[q.id]) * (drugs.length ? f : 0)) * 10) / 10])) as Pore;
  const k = poreLesion(now, s.wide), k0 = poreLesion(s.p, s.wide); const txt = PORE_TEXT[k];
  const set = (id: keyof Pore, v: number) => { setName(''); setS({ ...s, p: { ...s.p, [id]: v } }); };
  return (
    <Frame id="pore-lab" title="Inside the pore" sub="Turn the four steps up and down, then add drugs and move the weeks. The model shows direction, not measured amounts." src={['ac-msdacne', 'ac-ped13', 'ac-aad24']}>
      <Presets items={PORES} on={name} onPick={(v, l) => { setS(v); setName(l); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <PoreDrawing p={now} wide={s.wide} />
          <div className="flex items-center gap-3">
            <div className="w-32 shrink-0"><SkinPatch lesions={PORE_SKIN[k]} title={`Seen from above: ${txt.name}`} w={120} h={90} mm={18} /></div>
            <div aria-live="polite" className="min-w-0 text-sm"><div className="font-semibold">{txt.name}</div><p>{txt.see}</p><p className="mt-1 text-muted-foreground">{txt.heal}</p></div>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          {STEPS.map((q) => (
            <div key={q.id}>
              <Slider label={q.name} value={s.p[q.id]} min={0} max={10} step={0.5} onChange={(v) => set(q.id, v)} hint={q.what} />
              {drugs.length > 0 && <div className="mt-1 flex items-center gap-2 text-xs"><span className="h-1.5 rounded-full" style={{ width: `${now[q.id] * 7}%`, background: now[q.id] < s.p[q.id] ? GREEN : AMBER }} /><span className="text-muted-foreground">now {now[q.id]}</span></div>}
            </div>
          ))}
          <Toggle label="Wide pore mouth" on={s.wide} onChange={(v) => { setS({ ...s, wide: v }); setName(''); }} hint="Open to the air the plug turns black. Closed, it stays pale." />
        </div>
      </div>
      <div className="mt-4 text-sm font-medium">Treat it</div>
      <div className="mt-1 flex flex-wrap gap-1.5">{PORE_DRUGS.map((d) => <Chip key={d.id} on={drugs.includes(d.id)} onClick={() => setDrugs(flip(drugs, d.id))}>{d.name}</Chip>)}</div>
      {drugs.length > 0 && (
        <div className="mt-3 space-y-2">
          <Slider label="Weeks on treatment" value={wk} min={0} max={16} unit=" wk" onChange={setWk} />
          <Bullets items={PORE_DRUGS.filter((d) => drugs.includes(d.id)).map((d) => `${d.name}: ${d.say}.`)} />
          <Verdict tone={k === 'normal' || k === 'micro' ? 'ok' : 'info'} title={k === k0 ? `Still a ${txt.name.toLowerCase()}` : `${PORE_TEXT[k0].name} became ${txt.name.toLowerCase()}`}>{wk < 8 ? 'Give it 8 to 12 weeks before you judge.' : `Steps not touched: ${STEPS.filter((q) => end[q.id] >= s.p[q.id]).map((q) => q.name).join(', ') || 'none'}. A partner should cover them.`}</Verdict>
          {poreWarnings(drugs).map((w) => <Verdict key={w.title} tone={w.tone} title={w.title}>{w.body}</Verdict>)}
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 2. acne-grader ───────────── */
const ZONES = [{ x: 62, y: 51, w: 76, h: 19 }, { x: 56, y: 113, w: 24, h: 30 }, { x: 120, y: 113, w: 24, h: 30 }, { x: 84, y: 177, w: 32, h: 20 }, { x: 94, y: 100, w: 12, h: 34 }];
function facePoints(n: number, seed: number, taken: { x: number; y: number; r: number }[], r: number) {
  const R = rng(seed); const out: { x: number; y: number; r: number }[] = []; const share = [0.36, 0.22, 0.22, 0.14, 0.06];
  for (let i = 0; i < n; i++) {
    const u = R(); let z = 0, acc = 0; for (let j = 0; j < share.length; j++) { acc += share[j]; if (u <= acc) { z = j; break; } }
    for (let q = 0; q < 14; q++) {
      const c = { x: ZONES[z].x + R() * ZONES[z].w, y: ZONES[z].y + R() * ZONES[z].h, r };
      if (q === 13 || [...taken, ...out].every((o) => Math.hypot(o.x - c.x, o.y - c.y) > o.r + r)) { out.push(c); break; }
    }
  }
  return out;
}
interface FaceCount { com: number; inf: number; nod: number; marks: number }
function AcneFace({ c, seed = 3, title }: { c: FaceCount; seed?: number; title: string }) {
  const T = useTone(); const t = TONES[T];
  const nod = facePoints(c.nod, seed, [], 5), inf = facePoints(c.inf, seed + 7, nod, 2.3), com = facePoints(c.com, seed + 19, [...nod, ...inf], 1.1), marks = facePoints(c.marks, seed + 31, [], 2.2);
  return (
    <FaceMap title={title} className="max-w-[320px]">
      <g pointerEvents="none">
        {marks.map((m, i) => <circle key={`m${i}`} cx={m.x} cy={m.y} r={2.1} fill={T < 2 ? lesionColor(T, 'red', 0.45) : lesionColor(T, 'brown', 0.75)} opacity={0.8} />)}
        {com.map((m, i) => (i % 5 < 3 ? <circle key={`c${i}`} cx={m.x} cy={m.y} r={1.2} fill={mix(t.base, '#fff7e8', 0.65)} stroke={t.line} strokeWidth={0.35} /> : <circle key={`c${i}`} cx={m.x} cy={m.y} r={1.05} fill="#1c1310" stroke={mix(t.base, '#ffffff', 0.3)} strokeWidth={0.4} />))}
        {nod.map((m, i) => <g key={`n${i}`}><circle cx={m.x + 0.5} cy={m.y + 0.8} r={5.6} fill="#000" opacity={0.18} /><circle cx={m.x} cy={m.y} r={5.2} fill={lesionColor(T, 'red', 0.85)} /><ellipse cx={m.x - 1.6} cy={m.y - 1.8} rx={1.8} ry={1.1} fill="#fff" opacity={0.35} /></g>)}
        {inf.map((m, i) => <g key={`i${i}`}><circle cx={m.x} cy={m.y} r={2.3} fill={lesionColor(T, 'red', 0.85)} stroke={lesionColor(T, 'red', 1)} strokeWidth={0.4} />{i % 3 === 0 && <circle cx={m.x} cy={m.y - 0.3} r={1.1} fill="#f4ecc0" />}</g>)}
      </g>
    </FaceMap>
  );
}
function closeUp(c: FaceCount): Lesion[] {
  const q = (n: number) => Math.min(9, Math.ceil(n / 7)); const B = { x: 6, y: 6, w: 228, h: 112 };
  const spots = scatter((c.nod > 0 ? 1 : 0) + q(c.inf) + q(c.com) + q(c.marks), 12, B, 6, 14, 3);
  let k = 0; const out: Lesion[] = []; const take = () => spots[k++];
  if (c.nod > 0) { const s = take(); if (s) out.push({ k: 'nodule', x: 70, y: 62, r: 30, hue: 'red', s: 0.75, soft: true }); }
  const clear = (s: { x: number; y: number } | undefined) => !!s && (c.nod === 0 || Math.hypot(s.x - 70, s.y - 62) > 46);
  for (let i = 0; i < q(c.inf); i++) { const s = take(); if (clear(s)) { out.push({ k: 'papule', x: s.x, y: s.y, r: 11, hue: 'red', s: 0.78, flare: 0.4, seed: s.seed }); if (i % 2) out.push({ k: 'pustule', x: s.x, y: s.y, r: 5 }); } }
  for (let i = 0; i < q(c.com); i++) { const s = take(); if (clear(s)) out.push({ k: i % 3 === 1 ? 'open' : 'closed', x: s.x, y: s.y, r: 5, irr: 0.06 }); }
  for (let i = 0; i < q(c.marks); i++) { const s = take(); if (clear(s)) out.unshift({ k: 'macule', x: s.x, y: s.y, r: 10, hue: 'brown', s: 0.55, soft: true }); }
  return out;
}
const GRADES = [
  'No comedo, no inflamed spot. Marks may stay.', 'A few comedones, at most one small papule.', 'Comedones and some papules, no nodule. You see it at arm\'s length.', 'Many comedones and inflamed spots, perhaps one or two nodules. You see it across the room.', 'Inflamed spots cover the face, several nodules.',
];
const QUIZ: { c: FaceCount; seed: number; note: string }[] = [
  { c: { com: 18, inf: 6, nod: 0, marks: 4 }, seed: 11, note: 'Some comedones and a few papules, no nodule.' },
  { c: { com: 4, inf: 1, nod: 0, marks: 16 }, seed: 23, note: 'Most of what you see is old pigment. Marks do not count.' },
  { c: { com: 35, inf: 26, nod: 1, marks: 8 }, seed: 37, note: 'Over 10 inflamed lesions and one nodule.' },
  { c: { com: 50, inf: 48, nod: 6, marks: 6 }, seed: 53, note: 'Several nodules and inflammation everywhere.' },
  { c: { com: 0, inf: 0, nod: 0, marks: 20 }, seed: 67, note: 'Clear, with marks. On dark skin this is where patients say "it did not work".' },
];
const FACES: { l: string; v: FaceCount }[] = [
  { l: 'Comedones, age 10', v: { com: 28, inf: 3, nod: 0, marks: 0 } }, { l: 'Mild', v: { com: 14, inf: 6, nod: 0, marks: 3 } }, { l: 'Moderate with marks', v: { com: 35, inf: 22, nod: 1, marks: 18 } }, { l: 'Severe nodular', v: { com: 45, inf: 52, nod: 7, marks: 10 } },
];
function AcneGrader() {
  const [mode, setMode] = useState<'build' | 'quiz'>('build'); const [c, setC] = useState<FaceCount>(FACES[2].v); const [name, setName] = useState(FACES[2].l);
  const [base, setBase] = useState<FaceCount | null>(null); const [q, setQ] = useState(0); const [ans, setAns] = useState<number | null>(null);
  const g = iga(c.com, c.inf, c.nod), sev = countSeverity(c.com, c.inf, c.nod); const Z = QUIZ[q]; const zg = iga(Z.c.com, Z.c.inf, Z.c.nod);
  const set = (k: keyof FaceCount, v: number) => { setC({ ...c, [k]: v }); setName(''); };
  return (
    <Frame id="acne-grader" title="Count and grade" sub="Comedones, inflamed spots, nodules. Flat marks never count." src={['ac-msdacne', 'ac-fdaiga', 'ac-soc']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'build', l: 'Build a face' }, { v: 'quiz', l: 'Grade five faces' }]} />
      <ToneBar className="my-3" />
      {mode === 'build' ? (
        <>
          <Presets items={FACES} on={name} onPick={(v, l) => { setC(v); setName(l); }} />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="min-w-0 space-y-3">
              <AcneFace c={c} title={`Face chart with ${c.com} comedones, ${c.inf} inflamed lesions, ${c.nod} nodules and ${c.marks} flat marks`} />
              <SkinPatch lesions={closeUp(c)} title="Close-up of the cheek" w={240} h={130} mm={48} />
              <p className="text-xs text-muted-foreground">Close-up of the cheek. Whiteheads catch the light, blackheads are dark dots, papules are violet-brown on dark skin, marks are flat.</p>
            </div>
            <div className="min-w-0 space-y-3">
              <Slider label="Comedones" value={c.com} min={0} max={130} onChange={(v) => set('com', v)} />
              <Slider label="Papules and pustules" value={c.inf} min={0} max={80} onChange={(v) => set('inf', v)} />
              <Slider label="Nodules" value={c.nod} min={0} max={10} onChange={(v) => set('nod', v)} />
              <Slider label="Flat marks" value={c.marks} min={0} max={40} onChange={(v) => set('marks', v)} />
              <div className="grid grid-cols-2 gap-2"><Stat label="By count" value={sev} tone={sev === 'severe' ? RED : sev === 'moderate' ? AMBER : GREEN} /><Stat label="IGA, 0 to 4" value={`${g} ${IGA_TEXT[g]}`} tone={g > 3 ? RED : g > 2 ? AMBER : GREEN} /></div>
              <Verdict tone={g > 3 ? 'stop' : g > 2 ? 'warn' : g > 1 ? 'info' : 'ok'} title={`Grade ${g}: ${IGA_TEXT[g].toLowerCase()}`}>{GRADES[g]} {c.nod >= 1 && 'A nodule means scar risk: treat one level up.'} {c.marks >= 10 && 'Many marks: ask what bothers them most.'}</Verdict>
              {base ? (
                <div className="rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">
                  <div className="font-medium">Compared with day 1</div>
                  <p>Comedones {pctChange(base.com, c.com)}%, inflamed {pctChange(base.inf + base.nod, c.inf + c.nod)}%. IGA {iga(base.com, base.inf, base.nod)} to {g}: <b>{igaSuccess(iga(base.com, base.inf, base.nod), g) ? 'success' : 'not a success'}</b> by the FDA rule (0 or 1 and two grades better).</p>
                  <Button variant="outline" className="mt-2" onClick={() => setBase(null)}><RotateCcw className="h-4 w-4" /> Clear day 1</Button>
                </div>
              ) : <Button variant="outline" onClick={() => setBase(c)}>Save this as day 1, then change the counts</Button>}
            </div>
          </div>
        </>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <AcneFace c={Z.c} seed={Z.seed} title={`Practice face ${q + 1}`} />
          <div className="min-w-0 space-y-3">
            <div className="text-sm font-medium">Face {q + 1} of {QUIZ.length}: which grade?</div>
            <div className="grid gap-1.5">{IGA_TEXT.map((x, i) => <button key={x} type="button" disabled={ans !== null} onClick={() => setAns(i)} className={cn('rounded-xl border p-2 text-left text-sm transition', ans === null && 'hover:border-primary', ans !== null && i === zg && 'ring-2 ring-emerald-500', ans === i && i !== zg && 'ring-2 ring-rose-500')}><b>{i} {x}.</b> <span className="text-muted-foreground">{GRADES[i]}</span></button>)}</div>
            {ans !== null && <Verdict tone={ans === zg ? 'ok' : 'warn'} title={ans === zg ? 'Right' : `Grade ${zg}`}>{Z.note} {Z.c.com} comedones, {Z.c.inf} inflamed, {Z.c.nod} nodules.</Verdict>}
            {ans !== null && <Button onClick={() => { setAns(null); setQ((q + 1) % QUIZ.length); }}>Next face</Button>}
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 3. acne-age ───────────── */
function AcneAge() {
  const S = ['ac-ped13'];
  return (
    <Tree id="acne-age" title="Acne by age: treat, or look for a hormone?" sub="Age first, then the growth chart." src={S} start="age" nodes={{
      age: { q: 'How old is the patient?', options: [{ label: 'Birth to 6 weeks', next: 'neo' }, { label: '6 weeks to 1 year', next: 'inf' }, { label: '1 to under 7 years', next: 'mid' }, { label: '7 to 12 years', next: 'pre' }, { label: '13 and older', next: 'teen' }] },
      neo: { q: 'Are there comedones?', help: 'Stretch the cheek under good light.', options: [
        { label: 'No, small papules and pustules', result: { tone: 'ok', title: 'Neonatal cephalic pustulosis', body: 'Up to 1 in 5 babies. Water only; it clears within weeks. Ketoconazole 2% cream if there are many.', src: S } },
        { label: 'Yes, and nodules', result: { tone: 'info', title: 'Early infantile acne', body: 'Treat as infantile acne. Look for signs of androgen excess.', src: S } },
        { label: 'Vesicles, or an unwell baby', result: { tone: 'stop', title: 'Not acne', body: 'Herpes, staph or candida until shown otherwise: swabs and treatment today.' } }] },
      inf: { q: 'Any fast growth, pubic hair, large genitals or body odor?', options: [
        { label: 'No', result: { tone: 'ok', title: 'Infantile acne', body: 'Mostly boys, cheeks, lasts 6 to 12 months and can scar. Benzoyl peroxide or a low-strength retinoid; oral erythromycin if inflamed; isotretinoin by a specialist for scarring nodules. All off-label. No blood tests.', src: S } },
        { label: 'Yes', result: { tone: 'stop', title: 'Work up now', body: 'Bone age, testosterone, DHEA-S, LH, FSH and pediatric endocrinology.', src: S } }] },
      mid: { q: 'Are the bumps really acne?', help: 'Look for comedones. Keratosis pilaris, periorificial dermatitis and angiofibromas have none.', options: [
        { label: 'Comedones present', result: { tone: 'stop', title: 'Mid-childhood acne: always refer', body: 'Growth chart, pubertal stage, blood pressure. Bone age, testosterone, DHEA-S, LH, FSH. Ask about testosterone gel in the home. Think of adrenal hyperplasia or a tumor.', src: S } },
        { label: 'No comedones', result: { tone: 'info', title: 'Look again', body: 'Around the mouth and eyes: periorificial dermatitis. Rough and on the outer cheeks: keratosis pilaris. Beside the nose for years: angiofibromas.', src: ['ac-ped13', 'ac-msdper'] } }] },
      pre: { q: 'Which picture fits?', options: [
        { label: 'Comedones on forehead and nose, normal growth', result: { tone: 'ok', title: 'Preadolescent acne', body: 'Normal, often the first sign of puberty. Adapalene or trifarotene (label from 9 years) and benzoyl peroxide. No tests.', src: ['ac-ped13', 'ac-trifa'] } },
        { label: 'Severe, sudden, or with early or fast puberty', result: { tone: 'warn', title: 'Test', body: 'Testosterone, DHEA-S, LH, FSH, bone age. Consider polycystic ovary syndrome in a girl who has had her first period.', src: S } }] },
      teen: { q: 'Any of these?', help: 'Irregular periods, hair on lip or chin, thinning scalp hair, deep voice, or sudden acne after steroids.', options: [
        { label: 'None', result: { tone: 'ok', title: 'Ordinary acne: no blood tests', body: 'Grade it, look for scars, ask about distress, treat.', src: S } },
        { label: 'Irregular periods or extra hair', result: { tone: 'warn', title: 'Test for androgen excess', body: 'Free or total testosterone and DHEA-S, LH and FSH; more by endocrinology or gynecology. A pill and spironolactone help skin and hair.', src: S } },
        { label: 'Deep voice, muscle gain, very fast onset', result: { tone: 'stop', title: 'Urgent work-up', body: 'Virilization within months: androgen-secreting tumor, or anabolic steroids. Ask without judging.', src: S } },
        { label: 'Bumps all alike after a steroid', result: { tone: 'info', title: 'Steroid acne', body: 'No comedones, one stage, trunk. Lower or stop the steroid if you can; benzoyl peroxide or a retinoid.', src: ['ac-msdacne'] } }] },
    }} />
  );
}

/* ───────────── 4. acne-plan ───────────── */
const P0: PlanIn = { kind: 'mixed', sev: 'moderate', trunk: false, scars: false, age: 15, female: true, pregnant: false, marks: true, prior: 'none', premenstrual: false };
const PLANS: { l: string; v: PlanIn }[] = [
  { l: 'Girl, 15, dark skin, marks', v: P0 },
  { l: 'Boy, 11, comedones', v: { ...P0, kind: 'comedonal', sev: 'mild', age: 11, female: false, marks: false } },
  { l: 'Boy, 17, trunk and scars', v: { ...P0, kind: 'nodular', sev: 'severe', trunk: true, scars: true, age: 17, female: false, prior: 'antibiotic' } },
  { l: 'Woman, 29, pregnant', v: { ...P0, age: 29, pregnant: true, prior: 'topical' } },
  { l: 'Woman, 33, jawline', v: { ...P0, age: 33, kind: 'inflammatory', prior: 'antibiotic', premenstrual: true, marks: false } },
  { l: 'Child, 4', v: { ...P0, age: 4, sev: 'mild', kind: 'comedonal', female: false, marks: false } },
];
const PEA: [number, number][] = [[100, 58], [64, 124], [136, 124], [100, 112], [100, 186]];
function PlanBox({ night, items }: { night?: boolean; items: string[] }) {
  return (
    <div className={cn('rounded-xl border p-3', night ? 'border-indigo-500/40 bg-indigo-500/10' : 'border-amber-500/40 bg-amber-500/10')}>
      <div className="mb-1 flex items-center gap-1.5 font-semibold">{night ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}{night ? 'Evening' : 'Morning'}</div>
      <ol className="list-decimal space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ol>
    </div>
  );
}
function AcnePlan() {
  const [x, setX] = useState<PlanIn>(P0); const [name, setName] = useState(PLANS[0].l); const [wk, setWk] = useState(12); const [kg, setKg] = useState(60);
  const o = acnePlan(x); const r = antibioticReview(wk); const sar = sarecycline(kg);
  const set = (p: Partial<PlanIn>) => { setX({ ...x, ...p }); setName(''); };
  const pill = o.pills.some((p) => p.startsWith('Doxy'));
  return (
    <Frame id="acne-plan" title="Write the acne plan" sub="Who, what kind, what was tried. The plan gives morning, evening, amounts, and the date to judge." src={['ac-aad24', 'ac-ped13', 'ac-msdacne', 'ac-preg', 'ac-safa']}>
      <Presets items={PLANS} on={name} onPick={(v, l) => { setX(v); setName(l); }} />
      <div className="grid gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={x.age} min={0} max={55} unit=" y" onChange={(v) => set({ age: v })} />
          <Segmented label="Mostly" value={x.kind} onChange={(v) => set({ kind: v })} options={[{ v: 'comedonal', l: 'Comedones' }, { v: 'mixed', l: 'Mixed' }, { v: 'inflammatory', l: 'Inflamed' }, { v: 'nodular', l: 'Nodules' }]} />
          <Segmented label="Severity" value={x.sev} onChange={(v) => set({ sev: v })} options={[{ v: 'mild', l: 'Mild' }, { v: 'moderate', l: 'Moderate' }, { v: 'severe', l: 'Severe' }]} />
          <Segmented label="Used properly for 12 weeks before" value={x.prior} onChange={(v) => set({ prior: v })} options={[{ v: 'none', l: 'Nothing' }, { v: 'topical', l: 'Creams' }, { v: 'antibiotic', l: 'Pill + creams' }]} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Chest, back" on={x.trunk} onChange={(v) => set({ trunk: v })} />
            <Toggle label="Scars" on={x.scars} onChange={(v) => set({ scars: v })} />
            <Toggle label="Dark marks" on={x.marks} onChange={(v) => set({ marks: v })} />
            <Toggle label="Female" on={x.female} onChange={(v) => set({ female: v, ...(v ? {} : { pregnant: false, premenstrual: false }) })} />
            {x.female && x.age >= 10 && <Toggle label="Pregnant or trying" on={x.pregnant} onChange={(v) => set({ pregnant: v })} />}
            {x.female && x.age >= 10 && <Toggle label="Worse before periods" on={x.premenstrual} onChange={(v) => set({ premenstrual: v })} />}
          </div>
          <div className="rounded-xl bg-muted/50 p-2">
            <FaceMap title="One pea of retinoid in five dots, then spread" className="max-w-[150px]"><g pointerEvents="none">{PEA.map(([a, b]) => <circle key={`${a}-${b}`} cx={a} cy={b} r={5} fill="#fffdf4" stroke={BLUE} strokeWidth={1.4} />)}</g></FaceMap>
            <p className="text-center text-xs text-muted-foreground">One pea in five dots, then spread thin over the whole face. Eyes, nose corners and lips stay free.</p>
          </div>
        </div>
        <div className="min-w-0 space-y-3" aria-live="polite">
          <div className="text-lg font-semibold">{o.name}</div>
          {o.alerts.map((a) => <Verdict key={a.title} tone={a.tone} title={a.title}>{a.body}</Verdict>)}
          <div className="grid gap-2 sm:grid-cols-2"><PlanBox items={o.am} /><PlanBox night items={o.pm} /></div>
          {o.pills.length > 0 && <div className="rounded-xl border border-violet-500/40 bg-violet-500/10 p-3"><div className="font-semibold">By mouth</div><Bullets items={o.pills} /></div>}
          {o.extra.length > 0 && <Bullets items={o.extra} />}
          <div className="rounded-xl border p-3"><div className="font-semibold">What to expect</div><dl className="mt-1 space-y-1 text-sm">{o.weeks.map((w) => <div key={w.w}><dt className="inline font-medium">{w.w}: </dt><dd className="inline text-muted-foreground">{w.t}</dd></div>)}</dl></div>
          <Verdict tone="info" title="Next step">{o.next}</Verdict>
          {pill && (
            <div className="rounded-xl border p-3">
              <Slider label="Weeks on the antibiotic pill" value={wk} min={0} max={40} unit=" wk" onChange={setWk} accent={r.tone === 'stop' ? RED : r.tone === 'ok' ? GREEN : BLUE} />
              <p className="mt-1 text-sm"><b>{r.title}</b> ({r.days} days). {r.body}</p>
              {x.age >= 9 && <div className="mt-2"><Slider label="Weight, for sarecycline" value={kg} min={25} max={140} unit=" kg" onChange={setKg} /><p className="text-sm text-muted-foreground">{sar ? `Sarecycline ${sar} mg once a day.` : 'Outside the label range of 33 to 136 kg.'}</p></div>}
              <Cite ids={['ac-aad16', 'ac-sarecy']} className="mt-1" />
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. isotretinoin-planner ───────────── */
const ISO: { l: string; v: { kg: number; mg: number; target: number; preg: boolean } }[] = [
  { l: 'Teen, 60 kg', v: { kg: 60, mg: 40, target: 120, preg: false } }, { l: 'Woman, 55 kg', v: { kg: 55, mg: 50, target: 120, preg: true } }, { l: 'Man, 95 kg, trunk', v: { kg: 95, mg: 80, target: 150, preg: false } }, { l: 'Low and slow', v: { kg: 70, mg: 20, target: 120, preg: false } },
];
const MEDS: { id: string; name: string; tone: 'stop' | 'warn' | 'ok'; say: string }[] = [
  { id: 'doxy', name: 'Doxycycline, minocycline', tone: 'stop', say: 'Never together: raised pressure in the skull (headache, vomiting, blurred sight). Stop it first.' },
  { id: 'vita', name: 'Vitamin A supplement', tone: 'stop', say: 'Adds the same toxicity. Stop it, and read the label of the multivitamin.' },
  { id: 'mini', name: 'Progestin-only minipill', tone: 'warn', say: 'Does not count as contraception for isotretinoin. Choose an IUD, implant, injection or combined pill plus a second method.' },
  { id: 'wax', name: 'Waxing planned', tone: 'warn', say: 'Skin tears. No waxing until 6 months after. Threading or a razor instead.' },
  { id: 'blood', name: 'Blood donor', tone: 'warn', say: 'No donation during the course and for 1 month after: the blood could reach a pregnant person.' },
  { id: 'mood', name: 'Depression, now stable', tone: 'warn', say: 'Not a bar. Studies show no added risk on average. Tell the therapist, ask at each visit, name a person who watches with you.' },
  { id: 'ibd', name: 'Family history of bowel disease', tone: 'ok', say: 'Go ahead. No link in 2.5 million people. Stop and look if there is bloody diarrhea.' },
];
function IsoPlanner() {
  const [s, setS] = useState(ISO[1].v); const [name, setName] = useState(ISO[1].l); const [meds, setMeds] = useState<string[]>([]);
  const o = isoCourse(s.kg, s.mg, s.target); const maxM = Math.max(6, Math.ceil(o.months * 1.15)); const top = Math.max(160, s.target + 20);
  const at = (m: number) => (m * 30.4 * s.mg) / s.kg;
  const set = (p: Partial<typeof s>) => { setS({ ...s, ...p }); setName(''); };
  const steps = [
    { t: 'Day -30 or earlier', b: s.preg ? 'Pregnancy test 1 in a medical setting. Two forms of contraception start now. Enroll in iPLEDGE. ALT, triglycerides.' : 'Enroll in iPLEDGE. ALT, triglycerides. Stop tetracyclines and vitamin A.' },
    { t: 'Day 0', b: s.preg ? 'Test 2, at least 30 days after test 1, in the first 5 days of the period, in a medical setting. Pick up within 7 days.' : 'First capsules. No 30-day pickup window for patients who cannot get pregnant since November 2026.' },
    { t: 'Each month', b: s.preg ? 'Test within 7 days before each prescription; at home is possible if you allow it. Mood, lips, eyes, head, bowel.' : 'Mood, lips, eyes, head, bowel. The program no longer asks for a monthly counseling entry.' },
    { t: 'At full dose', b: 'ALT and triglycerides once more. Not monthly, no blood count.' },
    { t: `About month ${o.months}`, b: s.preg ? 'Target reached. Test at the end, and again 1 month later. Contraception until then.' : 'Target reached. Go on with a retinoid cream at night to hold the result.' },
  ];
  return (
    <Frame id="isotretinoin-planner" title="Isotretinoin course planner" sub="Weight, daily dose and target give the months. The steps follow the US label and the iPLEDGE rules in force since 15 November 2026." src={['ac-isolabel', 'ac-fdaipl', 'ac-iplnews', 'ac-relapse', 'ac-isolab']}>
      <Presets items={ISO} on={name} onPick={(v, l) => { setS(v); setName(l); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Weight" value={s.kg} min={30} max={140} unit=" kg" onChange={(v) => set({ kg: v })} />
          <Slider label="Daily dose" value={s.mg} min={10} max={160} step={10} unit=" mg" onChange={(v) => set({ mg: v })} />
          <Slider label="Target total" value={s.target} min={80} max={220} step={10} unit=" mg/kg" onChange={(v) => set({ target: v })} hint="Usual aim 120 to 150. Some go to 220 in severe truncal acne." />
          <Toggle label="Can become pregnant" on={s.preg} onChange={(v) => set({ preg: v })} />
          <div className="grid grid-cols-3 gap-2"><Stat label="mg/kg a day" value={o.perKg} /><Stat label="Total" value={`${(o.totalMg / 1000).toFixed(1)} g`} /><Stat label="Course" value={`${o.months} mo`} tone={BLUE} /></div>
          <p className="text-xs text-muted-foreground">{s.target} mg/kg x {s.kg} kg = {o.totalMg} mg; divided by {s.mg} mg = {o.days} days.</p>
          <Verdict tone={o.band.tone} title={o.band.title}>{o.band.body}</Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          <Plot x={[0, maxM]} y={[0, top]} xLabel="months" yLabel="mg/kg so far" xTicks={Array.from({ length: 6 }, (_, i) => Math.round((maxM / 6) * (i + 1)))} yTicks={[0, 40, 80, 120, 160, 200].filter((v) => v <= top)} title="Total dose over time">
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} width={sx(maxM) - sx(0)} y={sy(150)} height={sy(120) - sy(150)} fill={GREEN} opacity={0.15} /><text x={sx(0) + 6} y={sy(150) - 4} fontSize={10} fill="currentColor">usual aim 120 to 150</text>
                <line x1={sx(0)} x2={sx(maxM)} y1={sy(s.target)} y2={sy(s.target)} stroke={GREEN} strokeDasharray="5 4" strokeWidth={1.5} />
                <path d={pathOf([[0, 0], [Math.min(maxM, o.months), Math.min(s.target, at(o.months))]], sx, sy)} stroke={BLUE} strokeWidth={3} fill="none" />
                <circle cx={sx(Math.min(maxM, o.months))} cy={sy(s.target)} r={5} fill={BLUE} />
              </g>
            )}
          </Plot>
          <p className="text-sm">Relapse against a 120 mg/kg course: hazard <b>x {relapseHR(120, s.target)}</b> <span className="text-muted-foreground">(0.996 for each extra mg/kg in 19,907 patients; the daily dose did not matter from 120 mg/kg up).</span></p>
          <ol className="space-y-2 border-l-2 border-primary/40 pl-3 text-sm">{steps.map((q) => <li key={q.t}><b>{q.t}.</b> {q.b}</li>)}</ol>
        </div>
      </div>
      <div className="mt-4 text-sm font-medium">Tap what this patient takes or plans</div>
      <div className="mt-1 flex flex-wrap gap-1.5">{MEDS.map((m) => <Chip key={m.id} on={meds.includes(m.id)} onClick={() => setMeds(flip(meds, m.id))}>{m.name}</Chip>)}</div>
      <div className="mt-2 space-y-2">{MEDS.filter((m) => meds.includes(m.id)).map((m) => <Verdict key={m.id} tone={m.tone} title={m.name}>{m.say}</Verdict>)}</div>
      <Cite ids={['ac-isomood', 'ac-isoibd', 'ac-isoproc']} className="mt-2" />
    </Frame>
  );
}

/* ───────────── 6. irritation-calendar ───────────── */
const RAMPS: { l: string; v: RampIn }[] = [
  { l: 'The good start', v: { strength: 1, dry: 3, cushion: true, plan: 'ramp', bpoNight: false } },
  { l: 'Quits on day 10', v: { strength: 3, dry: 6, cushion: false, plan: 'nightly', bpoNight: true } },
  { l: 'Sensitive skin', v: { strength: 1, dry: 9, cushion: true, plan: 'slow', bpoNight: false } },
];
function Calendar() {
  const [x, setX] = useState<RampIn>(RAMPS[0].v); const [name, setName] = useState(RAMPS[0].l); const [n, setN] = useState(10);
  const T = useTone(); const c = rampCurve(x); const d = c[clamp(n, 1, 84) - 1]; const peak = Math.max(...c.map((q) => q.red)); const peakDay = c.findIndex((q) => q.red === peak) + 1; const quit = c.findIndex((q) => q.red >= 5) + 1;
  const set = (p: Partial<RampIn>) => { setX({ ...x, ...p }); setName(''); };
  const patch: Lesion[] = [{ k: 'macule', x: 120, y: 60, r: 62, hue: 'red', s: 0.1 + clamp(d.red, 0, 8) * 0.085, soft: true, irr: 0.4, aspect: 1.6, seed: 4, ...(d.red >= 2 ? { scale: 'fine' as const } : {}) }];
  return (
    <Frame id="irritation-calendar" title="Twelve weeks with a retinoid" sub="Fill the nights, watch irritation and benefit. The curves show direction, not measurements." src={['ac-ped13', 'ac-msdacne', 'ac-soc']}>
      <Presets items={RAMPS} on={name} onPick={(v, l) => { setX(v); setName(l); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Schedule" value={x.plan} onChange={(v) => set({ plan: v })} options={[{ v: 'ramp', l: 'Ramp (4 weeks)' }, { v: 'slow', l: 'Slow (8 weeks)' }, { v: 'nightly', l: 'Every night' }]} />
          <Segmented label="Strength" value={String(x.strength)} onChange={(v) => set({ strength: Number(v) as 1 | 2 | 3 })} options={[{ v: '1', l: 'Adapalene 0.1%' }, { v: '2', l: 'Tretinoin 0.05%' }, { v: '3', l: 'Tazarotene 0.1%' }]} />
          <Slider label="Dry or sensitive skin" value={x.dry} min={0} max={10} onChange={(v) => set({ dry: v })} />
          <Toggle label="Moisturizer before and after" on={x.cushion} onChange={(v) => set({ cushion: v })} />
          <Toggle label="Benzoyl peroxide on the same night" on={x.bpoNight} onChange={(v) => set({ bpoNight: v })} hint="Better in the morning, unless it is a fixed gel." />
          <svg viewBox="0 0 252 120" className="h-auto w-full" role="img" aria-label="Calendar of 84 nights">
            <title>Calendar of 84 nights</title>
            {c.map((q, i) => { const w = Math.floor(i / 7), y = i % 7; return <g key={i} onClick={() => setN(i + 1)} className="cursor-pointer"><rect x={w * 21 + 1} y={y * 15 + 12} width={19} height={13} rx={3} fill={q.used ? BLUE : 'currentColor'} opacity={q.used ? 0.35 + Math.min(0.6, q.red * 0.08) : 0.1} stroke={i + 1 === n ? RED : 'none'} strokeWidth={2} />{q.used && <circle cx={w * 21 + 10.5} cy={y * 15 + 18.5} r={2.2} fill="#fff" />}</g>; })}
            <g fontSize={8} fill="currentColor" className="text-muted-foreground">{Array.from({ length: 12 }, (_, w) => <text key={w} x={w * 21 + 10.5} y={8} textAnchor="middle">{w + 1}</text>)}</g>
          </svg>
          <p className="text-xs text-muted-foreground">Columns are weeks. A dot is a retinoid night.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Plot x={[0, 84]} y={[0, 10]} xLabel="night" yLabel="score" xTicks={[14, 28, 42, 56, 70, 84]} yTicks={[0, 5, 10]} title="Irritation and benefit by night">
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} width={sx(84) - sx(0)} y={sy(10)} height={sy(5) - sy(10)} fill={RED} opacity={0.08} /><text x={sx(83)} y={sy(9.2)} textAnchor="end" fontSize={10} fill="currentColor">most people quit here</text>
                <path d={pathOf(c.map((q, i) => [i + 1, q.benefit / 7]), sx, sy)} stroke={GREEN} strokeWidth={2.5} fill="none" /><path d={pathOf(c.map((q, i) => [i + 1, q.red]), sx, sy)} stroke={RED} strokeWidth={2.5} strokeDasharray="6 3" fill="none" />
                <line x1={sx(n)} x2={sx(n)} y1={sy(0)} y2={sy(10)} stroke="currentColor" strokeDasharray="3 3" />
                <text x={sx(60)} y={sy(c[59].benefit / 7) - 6} fontSize={10} fill={GREEN}>benefit</text><text x={sx(60)} y={sy(c[59].red) - 5} fontSize={10} fill={RED}>irritation</text>
              </g>
            )}
          </Plot>
          <Slider label="Night" value={n} min={1} max={84} onChange={setN} />
          <SkinPatch lesions={patch} title={`Cheek on night ${n}`} w={240} h={110} mm={60} />
          <p className="text-sm" aria-live="polite"><b>Night {n}:</b> {d.used ? 'retinoid tonight' : 'moisturizer only'}. {d.red >= 5 ? 'Burning and peeling: stop for 3 to 5 nights, moisturize, restart at three nights a week.' : d.red >= 2.5 ? 'Tight and flaky, expected. Skip a night if it burns.' : 'Comfortable. Keep going.'} {T > 2 && d.red >= 2.5 && 'On this skin irritation looks darker or gray, and it can leave marks.'}</p>
          <Verdict tone={quit > 0 ? 'stop' : peak > 3.5 ? 'warn' : 'ok'} title={quit > 0 ? `Too much: likely to quit around night ${quit}` : `Peak irritation ${peak} of 10 on night ${peakDay}`}>{quit > 0 ? 'Lower the strength, space the nights, add moisturizer, move benzoyl peroxide to the morning.' : `${nightOn(83, x.plan) ? 'By week 12 every night is tolerated.' : ''} The slow start costs little benefit, quitting costs all of it.`}</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. rosacea-features ───────────── */
const ROSP: { l: string; v: RosF[] }[] = [
  { l: 'Papules and flushing', v: ['papules', 'flushing', 'burning'] }, { l: 'Hidden on dark skin', v: ['erythema', 'papules', 'burning', 'eye'] }, { l: 'Phyma', v: ['phyma', 'telang'] }, { l: 'Child with chalazia', v: ['eye'] }, { l: 'Only stinging', v: ['burning', 'dry'] },
];
const RPAP: [number, number][] = [[62, 122], [72, 116], [70, 134], [58, 134], [138, 120], [128, 118], [131, 134], [143, 131], [100, 128], [96, 106], [104, 114], [92, 178], [108, 182], [100, 62], [90, 58]];
function RosaceaFeatures() {
  const [f, setF] = useState<RosF[]>(ROSP[0].v); const [name, setName] = useState(ROSP[0].l); const [glass, setGlass] = useState(false);
  const T = useTone(); const t = TONES[T]; const dx = rosaceaDx(f); const has = (q: RosF) => f.includes(q);
  const e = glass ? 0 : (has('erythema') ? 0.62 : 0) + (has('flushing') ? 0.25 : 0);
  const marks: Record<string, number> = e > 0 ? { cheek: e, nosetip: e, nosebridge: e * 0.85, chin: e * 0.55, glabella: e * 0.5, forehead: e * 0.3 } : {};
  const red = lesionColor(T, 'red', 1); const vessel = (x: number, y: number, s: number) => <path key={`${x}-${y}`} d={`M${x},${y} q${4 * s},-4 ${9 * s},-1 t${8 * s},1 m${-9 * s},0 l${2 * s},5 m${2 * s},-5 l${4 * s},-4`} />;
  return (
    <Frame id="rosacea-features" title="Rosacea, feature by feature" sub="Tap what you see or hear. The rule names the disease, each feature gets its own treatment." src={['ac-rosco', 'ac-msdros', 'ac-iver', 'ac-brimo']}>
      <Presets items={ROSP} on={name} onPick={(v, l) => { setF(v); setName(l); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <FaceMap title={`Face chart with ${f.length} rosacea features`} marks={marks} className="max-w-[320px]">
            <g pointerEvents="none">
              {has('edema') && <g fill={mix(t.base, '#ffffff', 0.15)} opacity={0.6}><ellipse cx={68} cy={118} rx={17} ry={11} /><ellipse cx={132} cy={118} rx={17} ry={11} /></g>}
              {has('phyma') && <g>{[[100, 124, 13], [89, 131, 8], [111, 131, 8], [97, 136, 6], [105, 137, 6]].map(([a, b, r]) => <path key={`${a}`} d={blob(a, b, r, 0.25, a)} fill={mix(t.base, lesionColor(T, 'red', 0.8), glass ? 0.2 : 0.5)} stroke={t.line} strokeWidth={0.8} />)}{[[96, 122], [103, 127], [90, 131], [110, 130], [100, 134]].map(([a, b]) => <circle key={`p${a}`} cx={a} cy={b} r={0.9} fill={mix(t.line, '#000000', 0.4)} />)}</g>}
              {has('telang') && <g fill="none" stroke={red} strokeWidth={0.8}>{[[52, 126], [58, 116], [62, 138]].map(([a, b]) => vessel(a, b, 1))}{[[148, 126], [142, 116], [138, 138]].map(([a, b]) => vessel(a, b, -1))}</g>}
              {has('dry') && <g stroke={t.scale} strokeWidth={1} opacity={0.9}>{Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${58 + (i % 4) * 7 + (i > 7 ? 62 : 0)},${116 + Math.floor((i % 8) / 4) * 12} l3,1`} />)}</g>}
              {has('papules') && RPAP.map(([a, b]) => <g key={`${a}${b}`}><circle cx={a} cy={b} r={2.6} fill={lesionColor(T, 'red', 0.9)} stroke={mix(red, T > 2 ? '#ffffff' : '#000000', 0.3)} strokeWidth={0.6} /><ellipse cx={a - 0.8} cy={b - 0.9} rx={0.9} ry={0.5} fill="#fff" opacity={0.5} />{(a + b) % 3 === 0 && <circle cx={a} cy={b - 0.4} r={1.1} fill="#f4ecc0" />}</g>)}
              {has('eye') && <g fill="none" stroke={mix(red, '#d33', 0.4)} strokeWidth={2}><path d="M57,95 C66,101 78,101 87,95" /><path d="M143,95 C134,101 122,101 113,95" /><circle cx={78} cy={101} r={3} fill={lesionColor(T, 'red', 0.8)} /></g>}
              {has('burning') && <g fill={AMBER}>{[[46, 108], [154, 108]].map(([a, b]) => <path key={a} d={`M${a},${b} q-5,-7 0,-13 q0,5 4,6 q3,4 -1,8 Z`} />)}</g>}
            </g>
          </FaceMap>
          <Toggle label="Press with a glass slide" on={glass} onChange={setGlass} hint={T > 3 ? 'On dark skin this is how you prove erythema: the color leaves and comes back.' : 'The color leaves: blood inside vessels.'} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-1.5">{ROS.map((r) => <Chip key={r.id} on={has(r.id)} onClick={() => { setF(flip(f, r.id)); setName(''); }}>{r.name}</Chip>)}</div>
          <Verdict tone={dx.tone} title={dx.title}>{dx.body}</Verdict>
          <div className="space-y-2">{ROS.filter((r) => has(r.id)).map((r) => <div key={r.id} className="rounded-xl border p-2.5 text-sm"><div className="flex flex-wrap items-center gap-2"><b>{r.name}</b><span className="rounded-full bg-muted px-2 py-0.5 text-[11px]">{r.cls === 'eye' ? 'eye, major' : r.cls}</span></div><p className="text-muted-foreground">{r.look}</p><p className="mt-1"><b>Treat:</b> {r.tx}</p></div>)}</div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. red-face ───────────── */
const RFP: { l: string; v: { r: string[]; c: Clue[] } }[] = [
  { l: 'Cook with a hot face', v: { r: ['cheek', 'nosetip', 'nosebridge', 'chin'], c: ['flush', 'pustule', 'telang'] } },
  { l: 'After the beach, sore joints', v: { r: ['cheek', 'nosebridge'], c: ['sun'] } },
  { l: 'Child with a nebulizer', v: { r: ['upperlip', 'chin', 'fold'], c: ['steroid', 'oneage', 'pustule'] } },
  { l: 'Flaky brows', v: { r: ['fold', 'glabella', 'hairline'], c: ['greasy'] } },
  { l: 'Weak and violet lids', v: { r: ['upperlid', 'cheek', 'fold'], c: ['heliotrope', 'weak'] } },
];
function RedFace() {
  const [r, setR] = useState<string[]>(RFP[0].v.r); const [c, setC] = useState<Clue[]>(RFP[0].v.c); const [name, setName] = useState(RFP[0].l); const [show, setShow] = useState<FaceDx | 'mine'>('mine');
  const list = rankFace(r, c); const top = list[0]; const D = FACE_DX.find((d) => d.id === (show === 'mine' ? top.id : show))!; const empty = r.length + c.length === 0;
  const marks = show === 'mine' ? Object.fromEntries(r.map((x) => [x, 0.8])) : D.map;
  return (
    <Frame id="red-face" title="The red face: which folds are spared?" sub="Paint the areas on the chart, add clues. The list ranks eight diseases and says why." src={['ac-rosco', 'ac-msdros', 'ac-msdper', 'ac-msdacne']}>
      <Presets items={RFP} on={name} onPick={(v, l) => { setR(v.r); setC(v.c); setName(l); setShow('mine'); }} />
      <ToneBar className="mb-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <FaceMap title={show === 'mine' ? 'Your painted face chart' : `Typical map of ${D.name}`} marks={marks} hue={show === 'mine' ? 'red' : D.hue} chosen={show === 'mine' ? [] : D.spares} onPick={(id) => { if (show !== 'mine') { setShow('mine'); return; } setR(flip(r, id)); setName(''); }} className="max-w-[320px]" />
          <p className="text-xs text-muted-foreground">{show === 'mine' ? `Marked: ${r.map((x) => FACE_NAME[x]).join(', ') || 'nothing yet'}.` : `Typical ${D.name.toLowerCase()}. Outlined areas are spared: ${D.spares.map((x) => FACE_NAME[x]).join(', ') || 'none'}. Tap the face to return.`}</p>
          <div className="flex flex-wrap gap-1.5">{CLUES.map((q) => <Chip key={q.id} on={c.includes(q.id)} onClick={() => { setC(flip(c, q.id)); setName(''); }}>{q.name}</Chip>)}</div>
          <Button variant="outline" onClick={() => { setR([]); setC([]); setName(''); setShow('mine'); }}><RotateCcw className="h-4 w-4" /> Clear</Button>
        </div>
        <div className="min-w-0 space-y-2">
          {list.map((q) => (
            <button key={q.id} type="button" onClick={() => setShow(show === q.id ? 'mine' : q.id)} aria-pressed={show === q.id} className={cn('block w-full rounded-xl border p-2 text-left text-sm transition hover:border-primary', show === q.id && 'border-primary bg-primary/10')}>
              <span className="flex justify-between gap-2"><b>{q.name}</b><span className="tabular-nums text-muted-foreground">{q.score}</span></span>
              <span className="mt-1 block h-1.5 rounded-full bg-muted"><span className="block h-1.5 rounded-full" style={{ width: `${q.score}%`, background: q.id === top.id && !empty ? RED : BLUE }} /></span>
              {q.why.length > 0 && <span className="mt-1 block text-xs text-muted-foreground">{q.why.join('; ')}</span>}
            </button>
          ))}
          {empty ? <Verdict tone="info" title="Paint first">Mark at least one area or clue.</Verdict> : <Verdict tone={D.id === 'dm' || D.id === 'lupus' ? 'warn' : 'info'} title={D.name}><b>{D.key}</b> {D.next}</Verdict>}
          <p className="text-xs text-muted-foreground">The number is a teaching score, not a probability. Two diseases can share a face.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. hs-stage ───────────── */
type HsKind = keyof HsCount;
interface Mark { id: number; k: HsKind; x: number; y: number }
const HK: { id: HsKind; name: string; w: string }[] = [{ id: 'nodules', name: 'Nodule', w: 'x 1' }, { id: 'abscesses', name: 'Abscess', w: 'x 2' }, { id: 'tunnels', name: 'Draining tunnel', w: 'x 4' }, { id: 'scars', name: 'Scar', w: 'x 0' }];
const SPOT: [number, number][] = [[62, 52], [120, 40], [178, 58], [90, 88], [150, 92], [204, 96], [40, 96], [118, 70], [66, 122], [178, 124], [120, 118], [206, 36], [34, 36], [150, 60]];
let nextId = 1;
const place = (c: HsCount): Mark[] => { let i = 0; return HK.flatMap((h) => Array.from({ length: c[h.id] }, () => { const [x, y] = SPOT[i % SPOT.length]; const j = Math.floor(i / SPOT.length) * 9; i++; return { id: nextId++, k: h.id, x: x + j, y: y + j }; })); };
const tally = (m: Mark[]): HsCount => ({ nodules: m.filter((q) => q.k === 'nodules').length, abscesses: m.filter((q) => q.k === 'abscesses').length, tunnels: m.filter((q) => q.k === 'tunnels').length, scars: m.filter((q) => q.k === 'scars').length });
const Z = (nodules: number, abscesses: number, tunnels: number, scars: number): HsCount => ({ nodules, abscesses, tunnels, scars });
const HSP: { l: string; v: { a: HsCount; b: HsCount; j: boolean } }[] = [
  { l: 'Third lump', v: { a: Z(2, 1, 0, 0), b: Z(1, 0, 0, 0), j: false } },
  { l: 'Teen, Hurley II', v: { a: Z(4, 2, 1, 2), b: Z(2, 1, 1, 2), j: false } },
  { l: 'New tunnel trap', v: { a: Z(5, 1, 1, 1), b: Z(1, 0, 2, 2), j: false } },
  { l: 'Whole field', v: { a: Z(5, 3, 4, 2), b: Z(3, 1, 4, 2), j: true } },
];
function HsPatch({ marks, joined, onTap }: { marks: Mark[]; joined: boolean; onTap: (x: number, y: number) => void }) {
  const T = useTone(); const t = TONES[T]; const box = useRef<HTMLDivElement>(null);
  const click = (e: MouseEvent) => { const r = box.current?.getBoundingClientRect(); if (!r || r.width === 0) return; onTap(clamp(((e.clientX - r.left) / r.width) * 240, 12, 228), clamp(((e.clientY - r.top) / Math.max(1, r.height)) * 150, 12, 138)); };
  const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const [x, y] = SPOT[marks.length % SPOT.length]; onTap(x, y); } };
  const lesions: Lesion[] = [
    { k: 'macule', x: 120, y: 78, r: 58, hue: 'brown', s: marks.length ? 0.3 : 0.1, soft: true, irr: 0.35, aspect: 1.6, seed: 8 },
    ...marks.filter((m) => m.k === 'scars').map((m): Lesion => ({ k: 'keloid', x: m.x, y: m.y, r: 6, aspect: 3, rot: -14 + (m.id % 5) * 7, seed: m.id })),
    ...marks.filter((m) => m.k === 'nodules').map((m): Lesion => ({ k: 'nodule', x: m.x, y: m.y, r: 13, hue: T > 2 ? 'violet' : 'red', s: T > 2 ? 0.5 : 0.7, soft: true, seed: m.id })),
    ...marks.filter((m) => m.k === 'abscesses').map((m): Lesion => ({ k: 'nodule', x: m.x, y: m.y, r: 17, hue: T > 2 ? 'violet' : 'red', s: 0.75, flare: 0.35, seed: m.id })),
  ];
  const tun = marks.filter((m) => m.k === 'tunnels').sort((p, q) => p.x - q.x);
  return (
    <div ref={box} role="button" tabIndex={0} aria-label="Skin of a fold: tap to add the chosen lesion" onClick={click} onKeyDown={key} className="cursor-crosshair rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <SkinPatch lesions={lesions} title={`Skin of a fold with ${marks.length} lesions`} w={240} h={150} mm={120}>
        <g fill="none" stroke={t.line} strokeWidth={1.1} opacity={0.5}><path d="M8,70 C70,86 170,60 232,76" /><path d="M20,86 C80,100 160,76 226,92" /></g>
        {marks.filter((m) => m.k === 'abscesses').map((m) => <ellipse key={m.id} cx={m.x} cy={m.y - 1} rx={6} ry={5} fill="#efe7a6" stroke="#a89a45" strokeWidth={0.6} />)}
        {joined && tun.length > 1 && <path d={`M${tun.map((m) => `${m.x},${m.y}`).join(' L')}`} fill="none" stroke={lesionColor(T, 'violet', 0.6)} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" opacity={0.75} />}
        {tun.map((m) => <g key={m.id}><path d={`M${m.x - 19},${m.y + 4} C${m.x - 8},${m.y - 9} ${m.x + 6},${m.y + 10} ${m.x + 19},${m.y - 4}`} fill="none" stroke={lesionColor(T, 'red', 0.85)} strokeWidth={9} strokeLinecap="round" /><path d={`M${m.x - 17},${m.y + 1} C${m.x - 8},${m.y - 11} ${m.x + 6},${m.y + 7} ${m.x + 17},${m.y - 6}`} fill="none" stroke="#fff" strokeOpacity={0.25} strokeWidth={2} strokeLinecap="round" />{[-17, 17].map((d) => <g key={d}><ellipse cx={m.x + d} cy={m.y - d * 0.22} rx={3} ry={2.4} fill="#3b0f12" />{d > 0 && <path d={`M${m.x + d},${m.y - 2} q-3,6 0,9 q3,-3 0,-9`} fill="#d9c778" />}</g>)}</g>)}
        {marks.length > 0 && <g fill="#1c1310" stroke={mix(t.base, '#ffffff', 0.3)} strokeWidth={0.4}><circle cx={222} cy={124} r={2} /><circle cx={227} cy={126} r={2} /><circle cx={14} cy={20} r={1.8} /><circle cx={19} cy={20} r={1.8} /></g>}
      </SkinPatch>
    </div>
  );
}
function HsStage() {
  const [a, setA] = useState<Mark[]>(() => place(HSP[1].v.a)); const [b, setB] = useState<Mark[]>(() => place(HSP[1].v.b)); const [joined, setJ] = useState(false); const [when, setWhen] = useState<'a' | 'b'>('a'); const [tool, setTool] = useState<HsKind | 'erase'>('nodules'); const [name, setName] = useState(HSP[1].l);
  const cur = when === 'a' ? a : b, setCur = when === 'a' ? setA : setB; const A = tally(a), B = tally(b), C = tally(cur); const s = ihs4(C), band = ihs4Band(s), h = hurley(C, joined), r = hiscr(A, B);
  const add = (k: HsKind, x: number, y: number) => { if (cur.length < 24) setCur([...cur, { id: nextId++, k, x, y }]); setName(''); };
  const tap = (x: number, y: number) => { if (tool === 'erase') { const near = [...cur].sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0]; if (near) setCur(cur.filter((m) => m.id !== near.id)); setName(''); } else add(tool, x, y); };
  const drop = (k: HsKind) => { const last = [...cur].reverse().find((m) => m.k === k); if (last) setCur(cur.filter((m) => m.id !== last.id)); setName(''); };
  const bandCol = band === 'severe' ? RED : band === 'moderate' ? AMBER : GREEN;
  return (
    <Frame id="hs-stage" title="Stage, score and response in hidradenitis" sub="Pick a lesion, tap the skin of the fold. Build day 1, then week 16." src={['ac-ihs4', 'ac-msdhs', 'ac-hiscr']}>
      <Presets items={HSP} on={name} onPick={(v, l) => { setA(place(v.a)); setB(place(v.b)); setJ(v.j); setName(l); setWhen('a'); }} />
      <ToneBar className="mb-3" />
      <Segmented value={when} onChange={setWhen} options={[{ v: 'a', l: 'Day 1' }, { v: 'b', l: 'Week 16' }]} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <HsPatch marks={cur} joined={joined} onTap={tap} />
          <div className="flex flex-wrap gap-1.5">{HK.map((q) => <Chip key={q.id} on={tool === q.id} onClick={() => setTool(q.id)}>{q.name}</Chip>)}<Chip on={tool === 'erase'} onClick={() => setTool('erase')}>Erase</Chip></div>
          <p className="text-xs text-muted-foreground">The paired black dots are double comedones. A nodule and an abscess are at least 1 cm wide. A tunnel is a rope with openings that drain.</p>
          <Toggle label="Tunnels join and fill the whole area" on={joined} onChange={(v) => { setJ(v); setName(''); }} />
        </div>
        <div className="min-w-0 space-y-3">
          <table className="w-full text-sm"><tbody>
            {HK.map((q) => (
              <tr key={q.id} className="border-b"><td className="py-1.5">{q.name}</td><td className="text-muted-foreground">{q.w}</td>
                <td><span className="flex items-center justify-end gap-2"><button type="button" aria-label={`Remove one: ${q.name}`} onClick={() => drop(q.id)} className="h-7 w-7 rounded-lg border hover:bg-muted">-</button><span className="w-6 text-center font-bold tabular-nums">{C[q.id]}</span><button type="button" aria-label={`Add one: ${q.name}`} onClick={() => { const [x, y] = SPOT[cur.length % SPOT.length]; add(q.id, x, y); }} className="h-7 w-7 rounded-lg border hover:bg-muted">+</button></span></td></tr>
            ))}
          </tbody></table>
          <div className="grid grid-cols-2 gap-2"><Stat label="IHS4" value={s} tone={bandCol} /><Stat label="Hurley, this area" value={h === 0 ? 'none' : ['', 'I', 'II', 'III'][h]} /></div>
          <svg viewBox="0 0 300 34" className="h-auto w-full" role="img" aria-label={`IHS4 ${s} on a scale from 0 to 30`}><title>{`IHS4 ${s} on a scale from 0 to 30`}</title>{[[0, 3.5, GREEN, 'mild'], [3.5, 10.5, AMBER, 'moderate'], [10.5, 30, RED, 'severe']].map(([p, q, col, l]) => <g key={String(l)}><rect x={Number(p) * 10} width={(Number(q) - Number(p)) * 10} y={12} height={9} fill={String(col)} opacity={0.35} /><text x={((Number(p) + Number(q)) / 2) * 10} y={32} textAnchor="middle" fontSize={9} fill="currentColor">{String(l)}</text></g>)}<path d={`M${Math.min(30, s) * 10},11 l-5,-8 h10 Z`} fill="currentColor" /></svg>
          <p className="text-sm">{C.nodules} x 1 + {C.abscesses} x 2 + {C.tunnels} x 4 = <b>{s}</b>, {band === 'none' ? 'no active lesion' : band}. {h === 3 ? 'Hurley III: joined tunnels in the whole area.' : h === 2 ? 'Hurley II: tunnels or scars, still apart.' : h === 1 ? 'Hurley I: no tunnel, no scar. The best time to act.' : 'Scars alone keep the stage, not the score.'}</p>
          <Verdict tone={r.ok ? 'ok' : anCount(A) === 0 ? 'info' : 'warn'} title={r.ok ? `HiSCR50 reached${r.ok75 ? ', HiSCR75 too' : ''}` : 'HiSCR50 not reached'}>Nodules plus abscesses {anCount(A)} to {anCount(B)} ({r.pct >= 0 ? `down ${r.pct}` : `up ${-r.pct}`}%), abscesses {A.abscesses} to {B.abscesses}, draining tunnels {A.tunnels} to {B.tunnels}. {r.why}</Verdict>
          {ihs4(B) > 0 && r.ok && B.tunnels > 0 && <p className="text-sm text-muted-foreground">A responder can still have a draining tunnel. That is work for deroofing.</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. hs-ladder ───────────── */
const H0: HsIn = { stage: 2, female: true, age: 14, kg: 52, bad: [], prior: 'antibiotic' };
const HL: { l: string; v: HsIn }[] = [
  { l: 'Girl, 14, failed doxycycline', v: H0 }, { l: 'Woman, 24, first visit', v: { stage: 1, female: true, age: 24, kg: 82, bad: [], prior: 'none' } }, { l: 'Man, 34, with Crohn disease', v: { stage: 3, female: false, age: 34, kg: 90, bad: ['ibd'], prior: 'antibiotic' } }, { l: 'Woman, 41, heart failure', v: { stage: 3, female: true, age: 41, kg: 110, bad: ['hf'], prior: 'antibiotic' } }, { l: 'After two biologics', v: { stage: 3, female: false, age: 29, kg: 95, bad: [], prior: 'biologic' } },
];
const BADS: { id: HsBad; name: string }[] = [{ id: 'ibd', name: 'Crohn or colitis' }, { id: 'hf', name: 'Heart failure' }, { id: 'tb', name: 'Latent TB, untreated' }, { id: 'mood', name: 'Suicidal thoughts' }, { id: 'candida', name: 'Thrush again and again' }, { id: 'preg', name: 'Pregnant or trying' }];
const ST = { now: { l: 'fits now', c: GREEN }, next: { l: 'next', c: BLUE }, wait: { l: 'later', c: 'hsl(220 9% 55%)' }, avoid: { l: 'avoid', c: RED } };
function HsLadder() {
  const [x, setX] = useState<HsIn>(H0); const [name, setName] = useState(HL[0].l); const [open, setOpen] = useState<string>('ada');
  const rows = hsLadder(x); const sx = hsSurgery(x.stage); const order = { now: 0, next: 1, wait: 2, avoid: 3 }; const sorted = [...rows].sort((p, q) => order[p.state] - order[q.state]);
  const set = (p: Partial<HsIn>) => { setX({ ...x, ...p }); setName(''); };
  return (
    <Frame id="hs-ladder" title="The care ladder in hidradenitis" sub="Stage, age, weight and other diseases sort the drugs. Bars show who reached HiSCR50, drug against placebo, each from its own trial." src={['ac-hs26', 'ac-pioneer', 'ac-sunny', 'ac-beheard', 'ac-ada', 'ac-secuk']}>
      <Presets items={HL} on={name} onPick={(v, l) => { setX(v); setName(l); }} />
      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="min-w-0 space-y-3">
          <Segmented label="Hurley stage" value={String(x.stage)} onChange={(v) => set({ stage: Number(v) as 1 | 2 | 3 })} options={[{ v: '1', l: 'I' }, { v: '2', l: 'II' }, { v: '3', l: 'III' }]} />
          <Segmented label="Tried so far" value={x.prior} onChange={(v) => set({ prior: v })} options={[{ v: 'none', l: 'Nothing' }, { v: 'antibiotic', l: 'Antibiotic' }, { v: 'biologic', l: 'Biologic' }]} />
          <Slider label="Age" value={x.age} min={6} max={75} unit=" y" onChange={(v) => set({ age: v })} />
          <Slider label="Weight" value={x.kg} min={20} max={180} unit=" kg" onChange={(v) => set({ kg: v })} />
          <Toggle label="Female" on={x.female} onChange={(v) => set({ female: v, ...(v ? {} : { bad: x.bad.filter((q) => q !== 'preg') }) })} />
          <div className="flex flex-wrap gap-1.5">{BADS.filter((q) => q.id !== 'preg' || (x.female && x.age >= 11)).map((q) => <Chip key={q.id} on={x.bad.includes(q.id)} onClick={() => set({ bad: flip(x.bad, q.id) })}>{q.name}</Chip>)}</div>
          <Verdict tone={sx.tone} title={sx.title}>{sx.body}</Verdict>
          <div className="text-sm"><b>With every step:</b><Bullets items={['Ask for pain, 0 to 10, and treat it.', 'HbA1c, PHQ-2, bowel and joint questions.', 'Foam dressings, soft net, no tape on sore skin.', 'Offer help with smoking and weight. Never as a condition.']} /></div>
        </div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          {sorted.map((q) => (
            <div key={q.id} className={cn('rounded-xl border p-2.5 text-sm', q.state === 'avoid' && 'opacity-75')}>
              <button type="button" aria-expanded={open === q.id} onClick={() => setOpen(open === q.id ? '' : q.id)} className="flex w-full items-center justify-between gap-2 text-left"><b>{q.name}</b><span className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold text-white" style={{ background: ST[q.state].c }}>{ST[q.state].l}</span></button>
              {q.drug !== undefined && (
                <div className="mt-1.5 space-y-1 text-xs">
                  {([['drug', q.drug, VIOLET], ['placebo', q.placebo, 'hsl(220 9% 55%)']] as [string, number | undefined, string][]).filter((k) => k[1] !== undefined).map(([l, v, col]) => <div key={l} className="flex items-center gap-2"><span className="w-12 text-muted-foreground">{l}</span><span className="h-2.5 flex-1 rounded-full bg-muted"><span className="block h-2.5 rounded-full" style={{ width: `${v}%`, background: col }} /></span><span className="w-9 text-right tabular-nums">{v}%</span></div>)}
                </div>
              )}
              <p className="mt-1 text-muted-foreground">{q.why}</p>
              {open === q.id && <p className="mt-1"><b>Dose:</b> {q.dose}.{q.trial && ` Bars: ${q.trial}.`}</p>}
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Bars from different trials must not be compared with each other: placebo ran from 26 to 34%. Tap a name for the dose.</p>
          <Cite ids={['ac-hsabx', 'ac-hsafp', 'ac-bimlabel', 'ac-upa', 'ac-hsna19']} />
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_AC: Record<string, () => ReactElement> = {
  'pore-lab': () => <PoreLab />,
  'acne-grader': () => <AcneGrader />,
  'acne-age': () => <AcneAge />,
  'acne-plan': () => <AcnePlan />,
  'isotretinoin-planner': () => <IsoPlanner />,
  'irritation-calendar': () => <Calendar />,
  'rosacea-features': () => <RosaceaFeatures />,
  'red-face': () => <RedFace />,
  'hs-stage': () => <HsStage />,
  'hs-ladder': () => <HsLadder />,
};
