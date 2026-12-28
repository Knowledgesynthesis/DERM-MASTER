/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { FaceMap } from '@/components/skin/FaceMap';
import { SkinSection, type SectionProps } from '@/components/skin/Section';
import { FACE_NAME } from '@/lib/face';
import type { Age } from '@/lib/body';
import { TONES, blob, clampTone, lesionColor, mix, rng, scatter, type Hue } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  EN_NAME, MRSS_SITES, PAN_NAME, SLE_DOMAINS, bsa, clamp, cleRisk, dmCancer, enRank, enStage, enTests, fastTrack, hcqPlan, heartBlockRisk, morpheaPlan, mrss, mtxMorphea, nailfold, panName, raynaud, sleScore, sscScore,
  type DmAb, type DmIn, type EnCause, type EnIn, type HcqIn, type MorpheaIn, type MrssSite, type NailPattern, type Nailfold, type PanClue, type PanId, type PanSite, type RayIn, type SleItem, type SscIn,
} from '@/lib/clinical/ct';

const RED = 'hsl(350 72% 48%)', GREEN = 'hsl(150 60% 36%)', AMBER = 'hsl(38 92% 45%)', VIOLET = 'hsl(285 55% 52%)', BLUE = 'hsl(212 75% 50%)';

function Presets<T>({ items, onPick, on }: { items: { l: string; v: T }[]; onPick: (v: T, l: string) => void; on?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v, p.l)} className={cn('rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5', on === p.l && 'border-primary bg-primary/10')}>{p.l}</button>)}
    </div>
  );
}
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
const pressable = (fn: () => void) => ({ role: 'button', tabIndex: 0, onClick: fn, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => <button type="button" aria-pressed={on} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-sm transition', on ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted')}>{children}</button>;
const Row = ({ k, children }: { k: string; children: ReactNode }) => <div className="grid gap-0.5 border-t py-1.5 text-sm sm:grid-cols-[8.5rem_minmax(0,1fr)]"><span className="font-medium">{k}</span><span className="min-w-0 text-muted-foreground">{children}</span></div>;
function Bar({ label, lo, hi, text, color }: { label: string; lo: number; hi: number; text: string; color: string }) {
  return (
    <div className="text-sm">
      <div className="flex justify-between gap-2"><span className="font-medium">{label}</span><span className="text-right text-xs text-muted-foreground">{text}</span></div>
      <div className="relative mt-0.5 h-2.5 overflow-hidden rounded-full bg-muted"><div className="absolute inset-y-0 rounded-full transition-all" style={{ left: 0, width: `${clamp(lo, 1, 100)}%`, background: color }} />{hi > lo && <div className="absolute inset-y-0 transition-all" style={{ left: `${clamp(lo, 0, 100)}%`, width: `${clamp(hi - lo, 0, 100)}%`, background: color, opacity: 0.35 }} />}</div>
    </div>
  );
}
function Points({ rows, tone }: { rows: { label: string; pts: number; note?: string }[]; tone: string }) {
  return <div className="space-y-1">{rows.map((r) => <div key={r.label} className="flex items-center gap-2 text-sm"><span className="flex h-6 w-9 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white" style={{ background: r.pts > 0 ? tone : 'hsl(220 9% 62%)' }}>{r.pts > 0 ? `+${r.pts}` : 0}</span><span className="min-w-0"><span className="font-medium">{r.label}</span>{r.note && <span className="text-xs text-muted-foreground"> ({r.note})</span>}</span></div>)}</div>;
}
/** Fixed shuffle: same seed, same order. */
function shuffled<T>(list: T[], seed: number): T[] { const R = rng(seed * 101 + 7); const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const BOX = { x: 4, y: 4, w: 232, h: 126 };

/* ───────────── a flat drawing of the back (or palm) of one hand, 200 x 230 ───────────── */
interface HandProps { title: string; palm?: boolean; puffy?: boolean; tight?: boolean; prox?: boolean; ulcer?: boolean; pits?: boolean; telang?: boolean; nail?: boolean; gottron?: number; creases?: boolean; mechanic?: boolean; phase?: { hue: Hue; s: number; cut: number }; className?: string }
const FINGERS = [{ x: 52, top: 58, w: 21 }, { x: 78, top: 32, w: 22 }, { x: 105, top: 24, w: 22 }, { x: 132, top: 38, w: 21 }];
function HandChart({ title, palm, puffy, tight, prox, ulcer, pits, telang, nail, gottron = 0, creases, mechanic, phase, className }: HandProps) {
  const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T]; const base = palm ? mix(t.base, '#f2cdb6', 0.15 + T * 0.09) : t.base; const k = puffy ? 1.24 : tight ? 0.88 : 1;
  const vio = lesionColor(T, 'violet', 0.62), red = lesionColor(T, 'red', 0.85); const R = 128; const shine = '#ffffff';
  const joints = (f: (typeof FINGERS)[number]) => [f.top + (R - f.top) * 0.33, f.top + (R - f.top) * 0.62, R + 4];
  return (
    <svg viewBox="0 0 200 230" className={cn('mx-auto h-auto w-full max-w-[230px]', className)} role="img" aria-label={title}>
      <title>{title}</title>
      <rect x={66} y={186} width={70} height={44} fill={base} stroke={t.line} strokeWidth={0.8} />
      <rect x={42} y={116} width={118} height={84} rx={24} fill={base} stroke={t.line} strokeWidth={0.8} />
      <rect x={140} y={120} width={24} height={72} rx={12} transform="rotate(30 152 180)" fill={base} stroke={t.line} strokeWidth={0.8} />
      {prox && <rect x={44} y={118} width={114} height={80} rx={22} fill={shine} opacity={T > 3 ? 0.2 : 0.4} />}
      {prox && [0, 1, 2, 3].map((i) => <path key={i} d={`M${58 + i * 24},130 L${52 + i * 26},190`} stroke={shine} strokeWidth={5} opacity={0.22} strokeLinecap="round" />)}
      {FINGERS.map((f, i) => {
        const w = f.w * k, x = f.x - (w - f.w) / 2, h = R - f.top + 14; const j = joints(f);
        return (
          <g key={f.x}>
            <rect x={x} y={f.top} width={w} height={h} rx={w / 2} fill={base} stroke={t.line} strokeWidth={0.8} />
            {phase && phase.s > 0.02 && <path d={`M${x},${f.top + h * phase.cut} V${f.top + w / 2} A${w / 2},${w / 2} 0 0 1 ${x + w},${f.top + w / 2} V${f.top + h * phase.cut} Z`} fill={lesionColor(T, phase.hue, phase.s)} />}
            {(puffy || tight) && <rect x={x + w * 0.18} y={f.top + 8} width={w * (tight ? 0.24 : 0.34)} height={h - 24} rx={3} fill={shine} opacity={tight ? 0.5 : 0.28} />}
            {!palm && <rect x={f.x + 4} y={f.top + 3} width={f.w - 8} height={13} rx={4.5} fill={mix(base, '#ffffff', 0.45)} stroke={t.line} strokeWidth={0.6} />}
            {!palm && nail && <><path d={`M${f.x + 3},${f.top + 16} q${(f.w - 6) / 2},6 ${f.w - 6},0`} stroke={red} strokeWidth={3.4} fill="none" />{[0, 1, 2].map((q) => <path key={q} d={`M${f.x + 5 + q * 4.6},${f.top + 24} v-4 a1.4,1.4 0 0 1 2.8,0 v4`} stroke={red} strokeWidth={0.9} fill="none" />)}</>}
            {!palm && gottron > 0 && j.map((y, q) => <path key={q} d={blob(f.x + f.w / 2, y, 6.6 * (0.7 + gottron * 0.3), 0.25, i * 3 + q + 1, 1.15)} fill={vio} stroke={t.scale} strokeWidth={0.8} strokeDasharray="2 2" />)}
            {palm && [0, 1].map((q) => <path key={q} d={`M${x + 2},${j[q]} h${w - 4}`} stroke={t.line} strokeWidth={0.8} />)}
            {palm && creases && [0, 1].map((q) => <path key={q} d={blob(f.x + f.w / 2 + (q ? 2 : -2), j[q], 5, 0.3, i * 5 + q + 1, 1.25)} fill={vio} stroke="#fff8ec" strokeWidth={0.9} />)}
            {ulcer && (i === 1 || i === 2) && <><circle cx={f.x + f.w / 2} cy={f.top + (palm ? 9 : 5)} r={5.4} fill="#6e1f22" /><circle cx={f.x + f.w / 2} cy={f.top + (palm ? 9 : 5)} r={2.8} fill="#d9c07a" /></>}
            {pits && <><circle cx={f.x + f.w * 0.35} cy={f.top + 6} r={1.6} fill={mix(t.line, '#000000', 0.4)} /><circle cx={f.x + f.w * 0.66} cy={f.top + 9} r={1.3} fill={mix(t.line, '#000000', 0.4)} /></>}
            {telang && <><circle cx={f.x + f.w * 0.5} cy={j[1] - 10} r={2.1} fill={lesionColor(T, 'red', 1)} /><circle cx={f.x + f.w * 0.3} cy={j[1] + 12} r={1.6} fill={lesionColor(T, 'red', 1)} /></>}
          </g>
        );
      })}
      {telang && [[70, 160], [104, 172], [130, 154]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={2.4} fill={lesionColor(T, 'red', 1)} />)}
      {palm && <path d="M50,146 Q90,130 150,140 M52,166 Q96,150 140,176" stroke={t.line} strokeWidth={1} fill="none" />}
      {mechanic && <g stroke="#fff6e6" strokeWidth={1.3} fill="none"><path d="M133,44 l5,3 M133,54 l6,2 M133,64 l5,3 M133,76 l6,2 M134,88 l5,3" /><path d="M158,150 l5,4 M163,141 l5,4 M168,132 l5,4" /></g>}
    </svg>
  );
}

/* ───────────── 1. lupus-forms ───────────── */
type FormId = 'acute' | 'subacute' | 'discoid' | 'tumid' | 'profundus' | 'chilblain' | 'neonatal';
interface LupusForm { id: FormId; name: string; one: string; mm: number; site?: 'palm'; l: Lesion[]; body: Record<string, number>; age?: Age; sec: Partial<SectionProps>; dif: string; glow: SectionProps['glow']; dust?: boolean; dark: string; ab: string; sle: { lo: number; hi: number; text: string }; scar: string; look: string; next: string }
const ringAt = (x: number, y: number, r: number, seed: number): Lesion[] => [{ k: 'ring', x, y, r, hue: 'red', s: 0.72, irr: 0.28, seed, scale: 'collarette' }];
const FORMS: LupusForm[] = [
  { id: 'acute', name: 'Acute (malar)', mm: 80, one: 'Flat to slightly raised erythema over both cheeks and the bridge of the nose, folds beside the nose spared, for hours to weeks.', l: [{ k: 'macule', x: 120, y: 66, r: 54, hue: 'red', s: 0.55, soft: true, irr: 0.35, seed: 4, aspect: 1.6 }, ...scatter(34, 8, { x: 40, y: 22, w: 160, h: 88 }, 3, 6, 1).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, hue: 'red', s: 0.62, seed: p.seed })), { k: 'plaque', x: 92, y: 62, r: 16, hue: 'red', s: 0.5, soft: true, scale: 'fine', seed: 9, aspect: 1.5 }], body: { cheeks: 1, midface: 0.8, chest: 0.4, neck: 0.3, forearmB: 0.4, handB: 0.35 }, sec: { rete: 0.7, epidermis: 0.85, infiltrate: 'perivascular', dilated: true }, glow: 'granular', dif: 'Granular IgG, IgM and C3 along the junction (lupus band).', dark: 'Dusky violet to dark brown, easily missed. Look for warmth, slight swelling and the clean fold beside the nose.', ab: 'ANA in about 95%; look for anti-dsDNA and low complement, which travel with kidney disease.', sle: { lo: 30, hi: 50, text: 'seen in 30 to 50% of people with SLE' }, scar: 'No scar. Pigment change can last months.', look: 'Backs of the hands: lupus takes the skin between the knuckles.', next: 'Work up for SLE today: urine protein, creatinine, blood count, C3, C4, anti-dsDNA.' },
  { id: 'subacute', name: 'Subacute (rings)', mm: 120, one: 'Scaly rings or psoriasis-like plaques on upper back, shoulders, V of the neck and outer arms, face mostly spared.', l: [...ringAt(62, 54, 32, 3), ...ringAt(120, 72, 38, 7), ...ringAt(176, 46, 28, 12), ...ringAt(190, 100, 22, 18), ...ringAt(66, 108, 17, 22)], body: { upperBack: 1, chest: 0.7, neck: 0.6, armB: 0.8, forearmB: 0.5 }, sec: { rete: 0.4, epidermis: 0.8, infiltrate: 'band', dilated: true }, glow: 'granular', dust: true, dif: 'Fine dust-like IgG over the keratinocytes: specific for anti-Ro, not sensitive.', dark: 'Violet-brown rings with fine scale; pale or brown patches stay after they clear.', ab: 'Anti-Ro (SSA) in about 70%, ANA in 70 to 80%.', sle: { lo: 10, hi: 50, text: 'up to 50% meet SLE criteria, organ disease in under 10%' }, scar: 'No scar, but pale patches.', look: 'The drug list. Up to one third are drug-induced: proton-pump inhibitor, thiazide, calcium channel blocker, TNF inhibitor.', next: 'Stop a suspect drug, test anti-Ro, and tell a woman who may become pregnant what anti-Ro means.' },
  { id: 'discoid', name: 'Discoid', mm: 60, one: 'Coin-shaped plaques with stuck-on scale, plugged follicles, a dark active rim and a pale, thin center on scalp, face and ear bowls.', l: [{ k: 'plaque', x: 96, y: 66, r: 44, hue: 'violet', s: 0.6, irr: 0.18, seed: 5, aspect: 1.2 }, { k: 'atrophy', x: 96, y: 66, r: 27, seed: 8, irr: 0.3, aspect: 1.2 }, { k: 'macule', x: 98, y: 64, r: 18, hue: 'white', s: 0.7, seed: 4, irr: 0.4, soft: true }, { k: 'plaque', x: 196, y: 44, r: 20, hue: 'red', s: 0.7, seed: 11, scale: 'keratotic' }, ...scatter(16, 31, { x: 62, y: 34, w: 72, h: 66 }, 1.4, 2.2, 5).map((p): Lesion => ({ k: 'open', x: p.x, y: p.y, r: p.r, seed: p.seed })), { k: 'plaque', x: 186, y: 100, r: 12, hue: 'violet', s: 0.6, seed: 17, scale: 'keratotic' }], body: { scalp: 1, cheeks: 0.8, forehead: 0.5, midface: 0.6, chin: 0.4 }, sec: { corneum: 2.6, epidermis: 0.55, rete: 0.15, infiltrate: 'nodular', hair: true }, glow: 'granular', dif: 'Granular immunoglobulin or complement at the junction in 50 to 90% of lesions; take an established one.', dark: 'A white center with a dark brown rim. In one cohort 99% of Black patients had pigment change and 79% scarring hair loss.', ab: 'ANA in about half, usually low. High titers (1:320 or more) raise the odds of SLE.', sle: { lo: 25, hi: 30, text: 'SLE follows in about 25% of adults and 30% of children' }, scar: 'Yes, for good. Hair does not grow back through a scar.', look: 'Conchal bowls of both ears and the whole scalp, under braids and wigs too.', next: 'Potent steroid on the lesion now and hydroxychloroquine early: every month of activity costs skin and hair.' },
  { id: 'tumid', name: 'Tumid', mm: 80, one: 'Smooth, juicy, dome-like plaques on sun-exposed face and trunk. No scale, no plugs, no scar.', l: [{ k: 'nodule', x: 80, y: 60, r: 33, hue: 'red', s: 0.62, irr: 0.18, seed: 3, aspect: 1.25 }, { k: 'nodule', x: 170, y: 52, r: 24, hue: 'red', s: 0.62, irr: 0.2, seed: 8 }, { k: 'nodule', x: 150, y: 106, r: 17, hue: 'red', s: 0.55, irr: 0.2, seed: 14 }], body: { cheeks: 0.8, forehead: 0.4, chest: 0.6, upperBack: 0.7, armB: 0.6 }, sec: { infiltrate: 'perivascular', dilated: true }, glow: 'none', dif: 'Usually negative.', dark: 'Smooth violet-brown swellings: feel them, the surface looks normal.', ab: 'ANA is often absent.', sle: { lo: 3, hi: 3, text: 'rarely with SLE; no reliable rate' }, scar: 'None.', look: 'Mucin in the biopsy. Close mimics: lymphocytic infiltrate of Jessner, polymorphous light eruption, lymphoma.', next: 'Biopsy once, sun protection, antimalarial.' },
  { id: 'profundus', name: 'Profundus', mm: 100, one: 'Deep, firm, sore lumps in the fat of cheek, upper arm, shoulder and buttock that heal as dents.', l: [{ k: 'nodule', x: 76, y: 64, r: 32, hue: 'red', s: 0.35, soft: true, irr: 0.25, seed: 3, aspect: 1.2 }, { k: 'atrophy', x: 172, y: 72, r: 34, seed: 7, irr: 0.25, aspect: 1.25 }, { k: 'macule', x: 176, y: 76, r: 20, hue: 'brown', s: 0.35, soft: true, seed: 9, aspect: 1.2 }], body: { cheeks: 0.7, armB: 1, armF: 0.6, buttocks: 0.8, thighB: 0.5, upperBack: 0.5 }, sec: { infiltrate: 'lobular' }, glow: 'none', dif: 'Often a lupus band if the skin above is involved.', dark: 'The skin on top may look normal or darker. Run a flat hand over it to find the dent.', ab: 'ANA varies.', sle: { lo: 3, hi: 3, text: 'half also have discoid lesions; SLE rate not settled' }, scar: 'Loss of fat, for good.', look: 'Lymphoid follicles in the fat. A main mimic is a T-cell lymphoma of the fat: ask for clonality if fever or low counts.', next: 'Deep wedge biopsy, antimalarial, no injections into the dent.' },
  { id: 'chilblain', name: 'Chilblain', mm: 50, site: 'palm', one: 'Itchy or painful dusky lumps on toes, fingers, ears and nose in cold, damp weather, lasting after the cold ends.', l: [{ k: 'nodule', x: 70, y: 56, r: 21, hue: 'violet', s: 0.6, seed: 4, aspect: 1.2 }, { k: 'nodule', x: 128, y: 82, r: 24, hue: 'violet', s: 0.65, seed: 9, aspect: 1.15 }, { k: 'nodule', x: 184, y: 54, r: 18, hue: 'violet', s: 0.55, seed: 13 }, { k: 'erosion', x: 128, y: 82, r: 7, seed: 5 }], body: { palm: 0.7, handB: 0.7, foot: 1, sole: 0.6, midface: 0.4 }, sec: { infiltrate: 'perivascular', epidermis: 0.9 }, glow: 'granular', dif: 'Positive in some; helps tell it from plain chilblains.', dark: 'Dark violet to near black lumps, swelling more visible than color.', ab: 'Often anti-Ro. Test ANA, cryoglobulins and cold agglutinins.', sle: { lo: 20, hi: 20, text: 'about 20% develop features of SLE' }, scar: 'Can ulcerate and scar.', look: 'In a small child with chilblains from infancy think of an interferon disease (a pointer to genetics).', next: 'Warmth first. If topicals and antimalarials fail, pentoxifylline, a PDE5 inhibitor or a calcium channel blocker (ACR 2025).' },
  { id: 'neonatal', name: 'Neonatal', mm: 70, age: 'infant', one: 'Rings and discs around the eyes and on scalp and face in the first 3 months, brought out by light, from the mother\'s anti-Ro.', l: [...ringAt(72, 58, 27, 5), ...ringAt(130, 86, 24, 9), ...ringAt(180, 48, 22, 15)], body: { forehead: 1, cheeks: 0.8, midface: 0.6, scalp: 0.7, chest: 0.25 }, sec: { rete: 0.6, epidermis: 0.9, infiltrate: 'perivascular' }, glow: 'granular', dif: 'Granular IgG at the junction, passed on by the mother. Biopsy is seldom needed.', dark: 'Pale rings with a darker edge; "raccoon" darkening round the eyes. Often taken for tinea.', ab: 'Anti-Ro, anti-La or anti-U1RNP in mother and baby. Half of the mothers feel well.', sle: { lo: 0, hi: 0, text: 'not SLE in the baby; the mother needs follow-up' }, scar: 'Fades in 6 to 12 months; thin vessels or pale marks can stay.', look: 'An ECG today, blood count and liver tests.', next: 'Shade, a mild topical steroid, and a plan for the next pregnancy.' },
];

function LupusForms() {
  const [id, setId] = useState<FormId>('discoid'); const [dif, setDif] = useState(false); const [years, setYears] = useState(10); const [mode, setMode] = useState<'learn' | 'quiz'>('learn');
  const [n, setN] = useState(0); const [ans, setAns] = useState<FormId | null>(null); const [score, setScore] = useState([0, 0]); const [prior, setPrior] = useState(false); const [hcq, setHcq] = useState(false);
  const order = useMemo(() => shuffled(FORMS, 3 + Math.floor(n / FORMS.length)), [n]); const q = order[n % FORMS.length]; const f = mode === 'quiz' ? q : FORMS.find((x) => x.id === id) ?? FORMS[0]; const hide = mode === 'quiz' && !ans;
  return (
    <Frame id="lupus-forms" title="Seven faces of lupus in the skin" sub="Choose a form and see the plaque, the biopsy, the glow under the microscope and what it says about the rest of the body." src={['ct-cle23', 'ct-dle25', 'ct-dleblack', 'ct-dle24', 'ct-panped', 'ct-nledn']}>
      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"><Segmented value={mode} onChange={(v) => { setMode(v); setAns(null); }} options={[{ v: 'learn', l: 'Explore' }, { v: 'quiz', l: 'Name the form' }]} /><ToneBar /></div>
      {mode === 'learn' && <div className="mb-3 flex flex-wrap gap-1.5">{FORMS.map((x) => <Chip key={x.id} on={x.id === id} onClick={() => setId(x.id)}>{x.name}</Chip>)}</div>}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={f.l} mm={f.mm} h={136} site={f.site} title={hide ? 'Unnamed lupus lesion' : `${f.name} lupus lesion`} />
          <p className="text-sm">{hide ? 'Look at edge, surface and center, then at the chart.' : f.one}</p>
          <SkinSection {...f.sec} glow={dif ? f.glow : 'none'} title={dif ? 'Direct immunofluorescence of the lesion' : 'Biopsy of the lesion'}>
            {dif && f.dust && <g pointerEvents="none">{scatter(120, 5, { x: 2, y: 46, w: 262, h: 34 }, 0.6, 1, 0.5).map((p) => <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r={p.r} fill="#5dff9b" opacity={0.8} />)}</g>}
          </SkinSection>
          <Toggle label="Immunofluorescence" on={dif} onChange={setDif} hint={hide ? 'dark field with anti-IgG' : f.dif} />
        </div>
        <div className="min-w-0 space-y-3">
          <BodyMap marks={f.body} age={f.age ?? 'adult'} hue={f.id === 'chilblain' ? 'violet' : 'red'} title={hide ? 'Where the lesions sit' : `Usual sites of ${f.name} lupus`} className="max-w-[270px]" />
          {mode === 'quiz' && (
            <div>
              <div className="mb-1 text-xs text-muted-foreground">{score[0]} of {score[1]} right</div>
              <div className="flex flex-wrap gap-1.5">{FORMS.map((x) => <button key={x.id} type="button" disabled={!!ans} onClick={() => { setAns(x.id); setScore(([a, b]) => [a + (x.id === q.id ? 1 : 0), b + 1]); }} className={cn('rounded-xl border px-2.5 py-1.5 text-sm transition', !ans && 'hover:bg-muted', ans && x.id === q.id && 'border-emerald-500 bg-emerald-500/15 font-semibold', ans === x.id && x.id !== q.id && 'border-rose-500 bg-rose-500/15')}>{x.name}</button>)}</div>
              {ans && <div className="mt-2 flex justify-end"><Button onClick={() => { setN(n + 1); setAns(null); }}>Next lesion</Button></div>}
            </div>
          )}
          {!hide && (
            <div className="fade-in" aria-live="polite">
              {f.sle.hi > 0 && <Bar label="Link with systemic lupus" lo={f.sle.lo} hi={f.sle.hi} text={f.sle.text} color={RED} />}
              <div className="mt-2"><Row k="On dark skin">{f.dark}</Row><Row k="Antibodies">{f.ab}</Row><Row k="Scar">{f.scar}</Row><Row k="Do not miss">{f.look}</Row><Row k="First step">{f.next}</Row></div>
            </div>
          )}
        </div>
      </div>
      <div className="mt-4 grid gap-4 border-t pt-3 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="text-sm font-medium">Lupus of the skin only, any form: how many get SLE later?</div>
          <Plot h={190} x={[0, 25]} y={[0, 30]} xTicks={[0, 5, 10, 15, 20, 25]} yTicks={[0, 10, 20, 30]} xLabel="years since the skin diagnosis" yLabel="with SLE, %" title="Progression from skin lupus to SLE">
            {(sx, sy) => <><path d={pathOf([0, 5, 10, 15, 20, 25].map((y): [number, number] => [y, cleRisk(y)]), sx, sy)} fill="none" stroke={RED} strokeWidth={2.4} /><circle cx={sx(years)} cy={sy(cleRisk(years))} r={5} fill={RED} /></>}
          </Plot>
          <Slider label="Years" value={years} min={0} max={25} onChange={setYears} hint={`${Math.round(cleRisk(years))}% have SLE by then: re-examine, urine and blood count every year`} accent={RED} />
        </div>
        <div className="min-w-0 space-y-2">
          <div className="text-sm font-medium">Anti-Ro positive and pregnant: complete heart block in the baby</div>
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Earlier affected child" on={prior} onChange={setPrior} /><Toggle label="Hydroxychloroquine by week 10" on={hcq} onChange={setHcq} hint="400 mg a day in the trial" /></div>
          <svg viewBox="0 0 300 128" className="h-auto w-full" role="img" aria-label={`About ${heartBlockRisk(prior, hcq)} of 100 babies`}><title>{`About ${heartBlockRisk(prior, hcq)} of 100 babies`}</title>{Array.from({ length: 100 }, (_, i) => { const hit = i < Math.round(heartBlockRisk(prior, hcq)); return <circle key={i} cx={10 + (i % 20) * 14.6} cy={14 + Math.floor(i / 20) * 24} r={hit ? 6.2 : 4.6} fill={hit ? RED : 'currentColor'} opacity={hit ? 1 : 0.18} />; })}</svg>
          <p className="text-sm"><b>{heartBlockRisk(prior, hcq)} in 100.</b> {prior ? (hcq ? 'The PATCH trial: 7.4% recurred against 18% in earlier series, with no placebo group.' : 'After one affected child the risk is about nine times higher.') : 'First pregnancy with anti-Ro. No trial shows how much hydroxychloroquine lowers this 2%; ACR still advises it.'} Most blocks start in weeks 18 to 24, so fetal heart scans run from week 16 to 26.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. sle-score ───────────── */
const SLE_PRE: { l: string; v: { ana: boolean; on: SleItem[]; t: string } }[] = [
  { l: 'Girl, 14, malar rash', v: { ana: true, on: ['acle', 'ulcers', 'joints', 'c3andc4', 'dsdna'], t: 'Brown skin. Dusky cheeks after the beach, sore knees and fingers, mouth ulcers.' } },
  { l: 'Man, 50, discoid scalp', v: { ana: true, on: ['scle'], t: 'Dark brown skin. Scarring plaques on scalp and ears for 3 years, feels well.' } },
  { l: 'Woman, 34, rings', v: { ana: true, on: ['scle', 'joints'], t: 'Light skin. Scaly rings on the back, anti-Ro positive, swollen wrists.' } },
  { l: 'Woman, 28, ANA negative', v: { ana: false, on: ['acle', 'joints'], t: 'Flushed cheeks, sore joints, ANA below 1:80 twice.' } },
];
function SleScore() {
  const [on, setOn] = useState<SleItem[]>(SLE_PRE[0].v.on); const [ana, setAna] = useState(true); const [who, setWho] = useState(SLE_PRE[0].l); const s = sleScore(ana, on); const note = SLE_PRE.find((p) => p.l === who)?.v.t;
  const flip = (id: SleItem) => { setWho(''); setOn(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]); };
  return (
    <Frame id="sle-score" title="Does it add up to SLE?" sub="2019 EULAR/ACR classification: ANA opens the door, ten weighted points go through it." src={['ct-sle19']}>
      <Presets items={SLE_PRE} on={who} onPick={(v, l) => { setOn(v.on); setAna(v.ana); setWho(l); }} />
      {note && <p className="mb-3 text-sm">{note}</p>}
      <Toggle label="ANA 1:80 or higher, at least once" on={ana} onChange={(v) => { setAna(v); setWho(''); }} hint="Without it, stop: the criteria do not apply" />
      <div className={cn('mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]', !ana && 'opacity-60')}>
        <div className="min-w-0 space-y-2">
          {SLE_DOMAINS.map((d) => { const r = s.rows.find((x) => x.id === d.id); return (
            <div key={d.id} className="rounded-xl border p-2">
              <div className="mb-1 flex justify-between text-xs"><span className="font-semibold">{d.name}{d.clinical ? '' : ' (blood test)'}</span><span className="tabular-nums">{r?.pts ?? 0}{r && r.dropped > 0 ? ' · highest only' : ''}</span></div>
              <div className="flex flex-wrap gap-1.5">{d.items.map((i) => <Chip key={i.id} on={on.includes(i.id)} onClick={() => flip(i.id)}>{i.label} <span className="text-xs text-muted-foreground">{i.pts}</span></Chip>)}</div>
            </div>
          ); })}
        </div>
        <div className="min-w-0 space-y-3">
          <div className="relative rounded-xl bg-muted/60 p-3"><div className="text-xs text-muted-foreground">Total, threshold 10</div><div className="text-3xl font-bold tabular-nums">{s.total}</div><div className="relative mt-2 h-3 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full transition-all" style={{ width: `${(Math.min(s.total, 30) / 30) * 100}%`, background: s.meets ? RED : AMBER }} /><div className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: '33.3%' }} /></div></div>
          <Verdict tone={s.meets ? 'stop' : !ana ? 'info' : 'warn'} title={s.meets ? 'Meets the classification' : !ana ? 'ANA negative: not classifiable' : !s.clinical ? 'Needs at least one clinical item' : `${10 - Math.min(9, s.total)} points short`}>
            {s.meets ? 'Now look for silent organ disease: urine protein to creatinine, blood pressure, blood count, complement.' : !ana ? 'A true ANA-negative SLE is rare. Look again at rosacea, dermatomyositis, viral rash and drug eruption.' : 'The person can still have lupus and still needs treatment for the skin. Skin alone reaches 6 at most.'}
          </Verdict>
          <Bullets items={['Count an item only if nothing else explains it better.', 'Items may come at different times, years apart.', 'Skin: only the highest one counts, so malar rash plus ulcers is 6, not 8.', 'Sensitivity 96.1%, specificity 93.4%. Made to select patients for studies; a clinician, not a score, makes the diagnosis.']} />
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. hcq-dose ───────────── */
const HCQ_PRE: { l: string; v: HcqIn }[] = [
  { l: 'Woman, 60 kg', v: { kg: 60, egfr: 95, years: 2, startAge: 30, tamoxifen: false, macula: false } }, { l: 'Teen, 42 kg', v: { kg: 42, egfr: 110, years: 0, startAge: 14, tamoxifen: false, macula: false } },
  { l: 'Man, 105 kg', v: { kg: 105, egfr: 80, years: 7, startAge: 40, tamoxifen: false, macula: false } }, { l: 'Kidney disease, 55 kg', v: { kg: 55, egfr: 38, years: 1, startAge: 52, tamoxifen: false, macula: false } },
];
function HcqDose() {
  const [i, setI] = useState<HcqIn>(HCQ_PRE[0].v); const set = (p: Partial<HcqIn>) => setI((q) => ({ ...q, ...p })); const p = hcqPlan(i); const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return (
    <Frame id="hcq-dose" title="Hydroxychloroquine: tablets and eyes" sub="At most 5 mg per kg of real weight a day as an average, spread over the week in 200 mg tablets." src={['ct-acr25', 'ct-aao25', 'ct-hcqlabel']}>
      <Presets items={HCQ_PRE} onPick={(v) => setI(v)} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Real weight" value={i.kg} min={15} max={160} unit=" kg" onChange={(v) => set({ kg: v })} />
          <Slider label="eGFR" value={i.egfr} min={10} max={120} unit=" mL/min" onChange={(v) => set({ egfr: v })} hint="counted as kidney disease under 60" />
          <Slider label="Years on the drug" value={i.years} min={0} max={25} onChange={(v) => set({ years: v })} />
          <Slider label="Age at the first tablet" value={i.startAge} min={5} max={80} onChange={(v) => set({ startAge: v })} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Takes tamoxifen" on={i.tamoxifen} onChange={(v) => set({ tamoxifen: v })} /><Toggle label="Macular disease" on={i.macula} onChange={(v) => set({ macula: v })} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><Stat label="Ceiling a day" value={`${Math.round(p.limit)} mg`} /><Stat label="200 mg tablets a week" value={p.perWeek} tone={VIOLET} /><Stat label="Average given" value={`${p.perKg.toFixed(1)} mg/kg`} /></div>
          <p className="text-xs text-muted-foreground">5 mg/kg x {i.kg} kg = {Math.round(p.byWeight)} mg{p.capped ? ', held at the label maximum of 400 mg' : ''}. Times 7, divided by 200, rounded down.</p>
          <div className="grid grid-cols-7 gap-1" role="img" aria-label={`Week plan: ${p.days.map((d, k) => `${names[k]} ${d}`).join(', ')}`}>{p.days.map((d, k) => <div key={names[k]} className="rounded-lg border p-1 text-center text-xs"><div>{names[k]}</div><div className="flex h-9 flex-col items-center justify-center gap-0.5">{Array.from({ length: d }, (_, q) => <span key={q} className="h-3 w-6 rounded-full" style={{ background: VIOLET }} />)}{d === 0 && <span className="text-muted-foreground">0</span>}</div></div>)}</div>
          {p.tooSmall && <Verdict tone="warn" title="Under 31 kg: no whole tablet fits">The label says do not crush or divide. A pharmacy-made liquid is the usual way. Lupus in children is outside the US label, yet it is standard care.</Verdict>}
          <svg viewBox="0 0 360 66" className="h-auto w-full" role="img" aria-label="Eye check calendar"><title>{`Eye checks: baseline, then yearly from year ${p.yearlyFrom}`}</title><line x1={14} x2={346} y1={34} y2={34} stroke="currentColor" strokeOpacity={0.4} />{Array.from({ length: 26 }, (_, y) => { const due = y === 0 || y >= p.yearlyFrom; return <g key={y}><circle cx={14 + y * 13.2} cy={34} r={due ? 4.6 : 1.8} fill={due ? (y === 0 ? BLUE : GREEN) : 'currentColor'} opacity={due ? 1 : 0.35} />{y % 5 === 0 && <text x={14 + y * 13.2} y={52} fontSize={9} textAnchor="middle" fill="currentColor">{y}</text>}</g>; })}<path d={`M${14 + i.years * 13.2},14 v12`} stroke={RED} strokeWidth={2} /><text x={clamp(14 + i.years * 13.2, 20, 336)} y={11} fontSize={9} textAnchor="middle" fill={RED}>now</text><text x={180} y={63} fontSize={9} textAnchor="middle" fill="currentColor">years on the drug</text></svg>
          <Verdict tone={p.eyeDue ? 'warn' : 'ok'} title={p.risk.length ? `Eye check every year from the start: ${p.risk.join(', ')}` : 'Baseline eye exam now, then every year from year 5'}>Baseline: fundus exam, OCT and widefield autofluorescence. Visual fields now only confirm a finding (AAO, October 2025). Retinopathy: {p.riskText}. {i.egfr < 60 ? 'Low kidney function raises the blood level: the label says a lower dose may be needed.' : 'The damage does not heal, so catch it before symptoms.'}</Verdict>
          <p className="text-xs text-muted-foreground">Ask about long QT, low potassium, diabetes drugs (low glucose), G6PD deficiency and psoriasis. Allow 2 to 3 months before you call it a failure.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. malar-or-not ───────────── */
type FaceDx = 'lupus' | 'rosacea' | 'seb' | 'dm' | 'slap' | 'atopic';
const FACE_DX: Record<FaceDx, string> = { lupus: 'Malar lupus', rosacea: 'Rosacea', seb: 'Seborrheic dermatitis', dm: 'Dermatomyositis', slap: 'Fifth disease', atopic: 'Atopic dermatitis' };
interface FaceCase { dx: FaceDx; who: string; marks: Record<string, number>; hue: Hue; dots?: [number, number][]; exam: Record<'surface' | 'fold' | 'hands' | 'time', string>; why: string }
const FACE_CASES: FaceCase[] = [
  { dx: 'lupus', who: 'Girl, 15, dark brown skin. Dusky cheeks since a beach week, tired.', marks: { cheek: 0.9, nosebridge: 0.8, nosetip: 0.3 }, hue: 'red', exam: { surface: 'Smooth, slightly raised, a little fine scale. No pustules, no blackheads.', fold: 'The fold beside the nose is clean: less light reaches it.', hands: 'Dark patches between the knuckles; knuckles spared. Two swollen finger joints.', time: 'Ten days, without a break.' }, why: 'Both cheeks and the bridge, fold spared, no pustules, skin between the knuckles. Next: urine, blood count, C3, C4, anti-dsDNA.' },
  { dx: 'rosacea', who: 'Woman, 44, light skin. Face burns after wine and hot soup.', marks: { cheek: 0.85, nosetip: 0.9, nosebridge: 0.4, chin: 0.6, glabella: 0.5 }, hue: 'red', dots: [[66, 122], [74, 136], [134, 124], [128, 140], [96, 128], [108, 132], [92, 184], [106, 188]], exam: { surface: 'Fine vessels, papules and pustules, no blackheads.', fold: 'Redness runs into the fold and over the tip of the nose.', hands: 'Normal.', time: 'Comes and goes over years, with flushing.' }, why: 'Pustules, nose tip, flushing with triggers. See rosacea in the acne pillar.' },
  { dx: 'seb', who: 'Man, 30, brown skin. Pale, flaky patches by the nose.', marks: { fold: 1, glabella: 0.8, hairline: 0.5, nosetip: 0.4 }, hue: 'pale', exam: { surface: 'Greasy, yellowish flakes that wipe off.', fold: 'The fold is the worst place.', hands: 'Normal.', time: 'Waxes and wanes, worse in winter and stress.' }, why: 'Fold, brows and hairline with greasy scale. On darker skin it is often paler than the skin around it.' },
  { dx: 'dm', who: 'Woman, 57, very dark skin. Itchy scalp, cannot lift her arms to braid her hair.', marks: { upperlid: 1, cheek: 0.8, fold: 0.8, nosebridge: 0.6, forehead: 0.5, hairline: 0.6 }, hue: 'violet', exam: { surface: 'Dusky, slightly swollen eyelids; pale and dark specks on the cheeks.', fold: 'The fold is taken too.', hands: 'Flat dark papules right on the knuckles, ragged cuticles.', time: 'Three months, getting worse.' }, why: 'Eyelids, fold and knuckles are all involved: that is dermatomyositis, not lupus. Next: CK, aldolase, antibodies, lung function and chest CT, cancer plan.' },
  { dx: 'slap', who: 'Boy, 6, light brown skin. Bright cheeks since yesterday, plays normally.', marks: { cheek: 1 }, hue: 'red', exam: { surface: 'Hot, even color, sharp toward the nose. No scale.', fold: 'Spared, and pale round the mouth.', hands: 'Lacy net on the upper arms.', time: 'One day, after a mild cold.' }, why: 'Slapped cheeks, then a lace pattern on the arms. Parvovirus B19 clears by itself: see the exanthems page.' },
  { dx: 'atopic', who: 'Girl, 9 months, brown skin. Scratches her cheeks raw.', marks: { cheek: 0.9, forehead: 0.6, chin: 0.6, jaw: 0.4 }, hue: 'red', exam: { surface: 'Rough, weeping, scratched, with small follicular bumps.', fold: 'Middle of the face spared; the nose looks normal.', hands: 'Outer arms and shins are rough too.', time: 'On and off since 3 months of age.' }, why: 'Itch, weeping cheeks and rough outer limbs in an infant. The spared nose is typical.' },
];
function MalarOrNot() {
  const [n, setN] = useState(0); const [seen, setSeen] = useState<string[]>([]); const [ans, setAns] = useState<FaceDx | null>(null); const [score, setScore] = useState([0, 0]); const [spot, setSpot] = useState<string | null>(null);
  const order = useMemo(() => shuffled(FACE_CASES, 5 + Math.floor(n / FACE_CASES.length)), [n]); const c = order[n % FACE_CASES.length]; const T = clampTone(useProgress((s) => s.tone));
  const EX: { k: keyof FaceCase['exam']; l: string }[] = [{ k: 'surface', l: 'Look closely at the surface' }, { k: 'fold', l: 'Check the fold beside the nose' }, { k: 'hands', l: 'Look at the hands' }, { k: 'time', l: 'Ask about time' }];
  const next = () => { setN(n + 1); setSeen([]); setAns(null); setSpot(null); };
  return (
    <Frame id="malar-or-not" title="Malar rash or something else?" sub="Six red, violet or pale faces. Examine with as few steps as you can, then name it." src={['ct-cle23', 'ct-dmguide24', 'ct-dmdark']}>
      <ToneBar className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0"><FaceMap marks={c.marks} hue={c.hue} title="Face with a rash" onPick={setSpot} chosen={spot ? [spot] : []}><g pointerEvents="none">{(c.dots ?? []).map(([x, y]) => <g key={`${x}-${y}`}><circle cx={x} cy={y} r={3.4} fill={lesionColor(T, 'red', 1)} /><circle cx={x} cy={y} r={1.5} fill="#f4ecc0" /></g>)}</g></FaceMap>
          <p className="mt-1 text-center text-xs text-muted-foreground" aria-live="polite">{spot ? `${FACE_NAME[spot]}: ${(c.marks[spot] ?? 0) > 0 ? 'affected' : 'spared'}` : 'Tap the face to read a region'}</p></div>
        <div className="min-w-0 space-y-3">
          <p className="text-sm font-medium">{c.who}</p>
          <div className="space-y-1.5">{EX.map((e) => seen.includes(e.k) || ans ? <div key={e.k} className="rounded-xl bg-muted/60 p-2 text-sm"><b>{e.l}.</b> {c.exam[e.k]}</div> : <button key={e.k} type="button" onClick={() => setSeen([...seen, e.k])} className="block w-full rounded-xl border p-2 text-left text-sm hover:border-primary">{e.l}</button>)}</div>
          <div className="flex flex-wrap gap-1.5">{(Object.keys(FACE_DX) as FaceDx[]).map((d) => <button key={d} type="button" disabled={!!ans} onClick={() => { setAns(d); setScore(([a, b]) => [a + (d === c.dx ? 1 : 0), b + 1]); }} className={cn('rounded-xl border px-2.5 py-1.5 text-sm transition', !ans && 'hover:bg-muted', ans && d === c.dx && 'border-emerald-500 bg-emerald-500/15 font-semibold', ans === d && d !== c.dx && 'border-rose-500 bg-rose-500/15')}>{FACE_DX[d]}</button>)}</div>
          {ans && <Verdict tone={ans === c.dx ? 'ok' : 'warn'} title={`${ans === c.dx ? 'Right' : 'Not quite'}: ${FACE_DX[c.dx]}${ans === c.dx && seen.length < 3 ? `, with ${seen.length} exam step${seen.length === 1 ? '' : 's'}` : ''}`}>{c.why}</Verdict>}
          <div className="flex items-center justify-between text-xs text-muted-foreground"><span>{score[0]} of {score[1]} right</span><Button variant="outline" onClick={next}>{ans ? 'Next face' : 'Skip'}</Button></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. dm-antibody ───────────── */
interface AbInfo { id: DmAb; name: string; freq: string; kid: string; body: Record<string, number>; face: Record<string, number>; hand: Partial<HandProps>; muscle: [number, string]; lung: [number, string]; cancer: [number, string]; signs: string[]; act: string }
const ABS: AbInfo[] = [
  { id: 'mi2', name: 'Mi-2', freq: '11 to 59% of adults, by region', kid: '4 to 10% of children', body: { neck: 1, chest: 0.9, upperBack: 1, nape: 0.9, elbow: 0.7, knee: 0.6, cheeks: 0.6 }, face: { upperlid: 1, cheek: 0.5, forehead: 0.4 }, hand: { gottron: 1, nail: true }, muscle: [4, 'high CK, clear weakness, answers well to treatment'], lung: [1, 'lower risk'], cancer: [1, 'intermediate factor in the guideline'], signs: ['Classic picture: heliotrope, Gottron papules, shawl and V sign', 'Ragged cuticles with red nailfolds'], act: 'Treat the muscle early; the outlook is good.' },
  { id: 'tif1', name: 'TIF1-γ', freq: '7 to 31% of adults', kid: '16 to 35% of children', body: { chest: 1, neck: 1, upperBack: 1, nape: 1, armB: 0.8, thighF: 0.5, thighB: 0.5, scalp: 0.8, scalpB: 0.8, elbow: 0.8 }, face: { upperlid: 1, cheek: 0.8, forehead: 0.8, fold: 0.6 }, hand: { gottron: 1, nail: true }, muscle: [2, 'often mild or absent, but swallowing can fail'], lung: [1, 'about 18%'], cancer: [4, 'about 30% within 3 years; pooled 41% (36 to 45)'], signs: ['Widespread skin disease', 'Pale thin patches full of fine vessels ("red on white")', 'Oval patch on the hard palate', 'Thick scale on the palms'], act: 'Adult: search for cancer now and again for 3 years. Child: no link with cancer.' },
  { id: 'nxp2', name: 'NXP2', freq: '1 to 17% of adults', kid: '15 to 25% of children', body: { armB: 0.7, armF: 0.6, forearmB: 0.8, forearmF: 0.6, thighF: 0.6, elbow: 1, knee: 1, buttocks: 0.5 }, face: { upperlid: 0.8, cheek: 0.3 }, hand: { gottron: 0.6, nail: true }, muscle: [4, 'severe weakness, painful, trouble swallowing'], lung: [1, 'uncommon'], cancer: [3, 'high-risk factor in adults'], signs: ['Calcium lumps in the skin (calcinosis), above all in children', 'Swollen limbs', 'Few skin signs in some'], act: 'Feel elbows, knees and buttocks for calcium. Test the swallow.' },
  { id: 'mda5', name: 'MDA5', freq: '7 to 48% of adults, highest in Asia', kid: '7% in the UK and US, 30% in Japan', body: { palm: 1, handB: 0.8, elbow: 0.9, scalp: 0.6, foot: 0.3, chest: 0.4 }, face: { upperlid: 0.8, cheek: 0.7, vermilion: 0.3 }, hand: { creases: true, ulcer: true, palm: true }, muscle: [1, 'little or none (amyopathic)'], lung: [4, '42 to 100%, can be fatal within weeks'], cancer: [1, 'intermediate factor only'], signs: ['Punched-out ulcers over knuckles and elbows (up to 82%)', 'Sore dusky papules in the palm creases', 'Hair loss, mouth sores, fever, joint pain'], act: 'Lung function and chest CT this week, ferritin, oxygen on walking. Call rheumatology and lung specialists the same day.' },
  { id: 'sae', name: 'SAE', freq: 'about 6%', kid: 'rare', body: { upperBack: 1, chest: 1, neck: 0.8, nape: 0.8, armB: 0.8, thighF: 0.6, abdomen: 0.5, lowerBack: 0.5 }, face: { upperlid: 1, cheek: 0.8, forehead: 0.6 }, hand: { gottron: 0.8, nail: true }, muscle: [3, 'skin first, muscle and swallowing later'], lung: [2, '42% of 46 reported'], cancer: [2, '21% of 46 reported'], signs: ['Widespread rash, sometimes erythroderma', '"Angel wings": clear skin over the shoulder blades'], act: 'Ask about swallowing at every visit.' },
  { id: 'jo1', name: 'Jo-1 (synthetase)', freq: 'a neighbor disease: antisynthetase syndrome', kid: 'rare', body: { palm: 0.6, handB: 0.5, elbow: 0.3 }, face: { upperlid: 0.2 }, hand: { mechanic: true, nail: true }, muscle: [3, 'common'], lung: [4, 'the leading problem'], cancer: [0, 'low-risk factor'], signs: ['Mechanic\'s hands: cracked, scaly sides of thumb and fingers', 'Raynaud, arthritis, fever'], act: 'Lung function and chest CT; think of it when the rash is slight.' },
];
const Dots = ({ n, label, text, color }: { n: number; label: string; text: string; color: string }) => <div className="grid grid-cols-[4.2rem_4.8rem_minmax(0,1fr)] items-center gap-2 text-sm"><span className="font-medium">{label}</span><span className="flex gap-1" role="img" aria-label={`${n} of 4`}>{[1, 2, 3, 4].map((k) => <span key={k} className="h-3.5 w-3.5 rounded-full border" style={{ background: k <= n ? color : 'transparent', borderColor: color }} />)}</span><span className="text-xs text-muted-foreground">{text}</span></div>;
function DmAntibody() {
  const [id, setId] = useState<DmAb>('tif1'); const [child, setChild] = useState(false); const [f, setF] = useState({ over40: true, dysphagia: false, ulcer: false, persistent: false, amyopathic: false, male: false });
  const a = ABS.find((x) => x.id === id) ?? ABS[0]; const c = dmCancer({ ...f, ab: id } as DmIn); const set = (k: keyof typeof f) => (v: boolean) => setF((p) => ({ ...p, [k]: v }));
  const basic = 'Basic: history and full exam, blood count, liver tests, ESR and CRP, protein electrophoresis with light chains, urinalysis, chest film.'; const plus = 'Enhanced: CT of neck, chest, abdomen and pelvis; cervical smear, mammogram, PSA, CA-125 with pelvic ultrasound, stool blood, each where it applies.';
  return (
    <Frame id="dm-antibody" title="One antibody, one patient" sub="The antibody predicts what the skin shows, whether lung or muscle suffers, and how hard to look for cancer." src={['ct-dmab24', 'ct-dmab19', 'ct-dmguide24', 'ct-imacs23', 'ct-jdm24']}>
      <div className="mb-3 flex flex-wrap gap-1.5">{ABS.map((x) => <Chip key={x.id} on={x.id === id} onClick={() => setId(x.id)}>{x.name}</Chip>)}</div>
      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"><Segmented value={child ? 'child' : 'adult'} onChange={(v) => setChild(v === 'child')} options={[{ v: 'adult', l: 'Adult' }, { v: 'child', l: 'Child' }]} /><ToneBar /></div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="min-w-0">
          <BodyMap marks={a.body} hue="violet" age={child ? 'child' : 'adult'} title={`Where ${a.name} dermatomyositis shows`} className="max-w-[290px]" />
          <div className="mt-2 grid grid-cols-2 gap-2"><FaceMap marks={a.face} hue="violet" title={`Face in ${a.name} dermatomyositis`} className="max-w-[170px]" /><HandChart {...a.hand} title={`Hand in ${a.name} dermatomyositis`} className="max-w-[160px]" /></div>
          <p className="mt-1 text-center text-xs text-muted-foreground">{a.hand.palm ? 'Palm view: dusky papules in the creases' : 'Back of the hand'}. On dark skin these areas read violet-gray, dark brown or pale, more often than red.</p>
        </div>
        <div className="min-w-0 space-y-3" aria-live="polite">
          <p className="text-sm text-muted-foreground">{child ? a.kid : a.freq}</p>
          <Dots n={a.muscle[0]} label="Muscle" text={a.muscle[1]} color={BLUE} /><Dots n={a.lung[0]} label="Lung" text={a.lung[1]} color={AMBER} /><Dots n={child ? 0 : a.cancer[0]} label="Cancer" text={child ? 'not linked with cancer in children' : a.cancer[1]} color={RED} />
          <Bullets items={a.signs} />
          <Verdict tone={id === 'mda5' ? 'stop' : 'info'} title="What it changes">{a.act}</Verdict>
          <div className="rounded-xl border p-3 text-sm"><b>For every patient:</b> strength of hip and shoulder, swallowing, CK, aldolase, AST, ALT, LDH; lung function plus high-resolution chest CT at diagnosis (a plain film misses early disease); nailfold look; full antibody panel.</div>
          {child ? <Verdict tone="ok" title="Child: no cancer panel">Look for calcium lumps, skin ulcers, swelling, voice change, belly pain or blood in the stool. Ulcers, trouble swallowing or gut bleeding mean severe vessel disease: admit.</Verdict> : (
            <div className="rounded-xl border p-3">
              <div className="mb-2 text-sm font-semibold">Cancer plan (IMACS 2023)</div>
              <div className="flex flex-wrap gap-1.5">{([['over40', 'Over 40 at onset'], ['dysphagia', 'Trouble swallowing'], ['ulcer', 'Skin necrosis or ulcer'], ['persistent', 'Active despite treatment'], ['amyopathic', 'No muscle disease'], ['male', 'Male']] as [keyof typeof f, string][]).map(([k, l]) => <Chip key={k} on={f[k]} onClick={() => set(k)(!f[k])}>{l}</Chip>)}</div>
              <div className="mt-2"><Verdict tone={c.group === 'high' ? 'stop' : c.group === 'moderate' ? 'warn' : 'ok'} title={`${c.group[0].toUpperCase()}${c.group.slice(1)} risk`}>
                <div>High-risk factors: {c.high.join(', ') || 'none'}. Intermediate: {c.mid.join(', ') || 'none'}.</div>
                <div className="mt-1">{basic}</div>{c.group !== 'standard' && <div className="mt-1">{plus}</div>}
                <div className="mt-1 font-medium">{c.group === 'high' ? 'Both now, then the basic set every year for 3 years.' : c.group === 'moderate' ? 'Both sets once, now.' : 'Basic set once, now.'}{c.pet ? ' One PET-CT may replace the first round here.' : ''}</div>
              </Verdict></div>
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. nailfold ───────────── */
const NAIL: Record<NailPattern, { name: string; text: string }> = {
  normal: { name: 'Normal', text: 'Even hairpins side by side, 7 or more per mm, no wide loops. Fits primary Raynaud.' },
  early: { name: 'Scleroderma, early', text: 'A few giant loops and a few bleeds among well-kept capillaries. Even one giant loop is abnormal.' },
  active: { name: 'Scleroderma, active', text: 'Many giants, many bleeds, and loops start to go missing.' },
  late: { name: 'Scleroderma, late', text: 'Bare areas without vessels, few giants, bushy new vessels.' },
  dm: { name: 'Dermatomyositis type', text: 'Loss of loops with many branched, bushy ones and bleeds. It overlaps with scleroderma: the patient decides, not the picture.' },
};
function NailPicture({ d, marks, title }: { d: Nailfold; marks: boolean; title: string }) {
  const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T]; const K = 172; const base = 142; const blood = mix('#a11d2c', t.base, T > 3 ? 0.22 : 0.05); const bleed = mix('#4a1014', t.base, 0.08);
  return (
    <svg viewBox="0 0 360 196" className="h-auto w-full rounded-xl" role="img" aria-label={title}>
      <title>{title}</title>
      <rect width={360} height={196} fill={mix(t.base, '#f0b9a6', 0.35)} />
      <path d="M0,0 H360 V26 Q180,46 0,26 Z" fill={mix(t.base, '#ffffff', 0.55)} stroke={t.line} strokeWidth={0.8} /><path d="M0,30 Q180,50 360,30" stroke={mix(t.base, '#ffffff', 0.6)} strokeWidth={5} fill="none" opacity={0.7} />
      {d.bleeds.map((b, i) => <path key={i} d={blob(8 + b.x * K, 40 + b.y * 70, b.r * K, 0.4, i + 2, 1.4)} fill={bleed} />)}
      {d.loops.map((l, i) => {
        const x = 8 + l.x * K, w = Math.max(1.8, (l.limb / 1000) * K), h = l.height * K, sep = w * 1.15 + (l.kind === 'giant' ? 3 : 2.2), top = base - h; const R = rng(l.seed);
        return (
          <g key={i} transform={`rotate(${l.tilt.toFixed(1)} ${x.toFixed(1)} ${base})`} fill="none" stroke={blood} strokeLinecap="round" strokeLinejoin="round">
            <path d={`M${x - sep / 2},${base} V${top + sep / 2} A${sep / 2},${sep / 2} 0 0 1 ${x + sep / 2},${top + sep / 2} V${base}`} strokeWidth={w} />
            {l.kind === 'bushy' && Array.from({ length: 6 }, (_, k) => { const y = top + 4 + (k * h) / 7, s = k % 2 ? 1 : -1; return <path key={k} d={`M${x + (s * sep) / 2},${y + 6} q${s * (5 + R() * 5)},${-2 - R() * 4} ${s * (8 + R() * 6)},${-9 - R() * 6}`} strokeWidth={1.7} />; })}
            {marks && l.kind === 'giant' && <circle cx={x} cy={top - 9} r={4} fill={AMBER} stroke="none" />}{marks && l.kind === 'bushy' && <rect x={x - 3.6} y={top - 13} width={7.2} height={7.2} fill={BLUE} stroke="none" />}
          </g>
        );
      })}
      {[0, 1, 2, 3, 4, 5].map((k) => <path key={k} d={`M0,${156 + k * 7} q90,${-6} 180,0 t180,0`} stroke={blood} strokeWidth={0.9} opacity={0.35} fill="none" />)}
      <g><rect x={6} y={176} width={K + 38} height={15} rx={3} fill="#000000" opacity={0.5} /><path d={`M10,181 v5 h${K} v-5`} stroke="#ffffff" fill="none" /><text x={14 + K} y={188} fontSize={9} fill="#ffffff">1 mm</text></g>
    </svg>
  );
}
function NailfoldTool() {
  const [seed, setSeed] = useState(4); const [mode, setMode] = useState<'learn' | 'quiz'>('learn'); const [pick, setPick] = useState<NailPattern>('early'); const [ans, setAns] = useState<NailPattern | null>(null); const [score, setScore] = useState([0, 0]);
  const keys = Object.keys(NAIL) as NailPattern[]; const p = mode === 'quiz' ? shuffled(keys, 11 + Math.floor(seed / 5))[seed % 5] : pick; const d = useMemo(() => nailfold(p, seed), [p, seed]); const show = mode === 'learn' || !!ans; const ft = fastTrack(d.density, d.giants, d.bushy);
  return (
    <Frame id="nailfold" title="Read the nailfold" sub="Drawn to scale from numbers: a fresh finger every time. A drop of oil and a dermatoscope show the same at the bedside." src={['ct-capstage22', 'ct-capfast24']}>
      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"><Segmented value={mode} onChange={(v) => { setMode(v); setAns(null); }} options={[{ v: 'learn', l: 'Explore' }, { v: 'quiz', l: 'Test me' }]} /><ToneBar /></div>
      <NailPicture d={d} marks={show} title={show ? `Nailfold, ${NAIL[p].name}` : 'Nailfold to read'} />
      <p className="mt-1 text-xs text-muted-foreground">Nail at the top, skin below. {show ? 'Orange dot: giant loop, one limb wider than 50 µm. Blue square: bushy loop.' : 'Count loops along 1 mm, look for wide ones, bleeds and gaps.'} Vessels are harder to see on dark skin: more light, more oil.</p>
      <div className="mt-3 flex flex-wrap gap-1.5">{keys.map((k) => <button key={k} type="button" disabled={mode === 'quiz' && !!ans} onClick={() => { if (mode === 'learn') setPick(k); else { setAns(k); setScore(([a, b]) => [a + (k === p ? 1 : 0), b + 1]); } }} className={cn('rounded-xl border px-2.5 py-1.5 text-sm transition hover:bg-muted', mode === 'learn' && k === pick && 'border-primary bg-primary/10 font-semibold', ans && k === p && 'border-emerald-500 bg-emerald-500/15 font-semibold', ans === k && k !== p && 'border-rose-500 bg-rose-500/15')}>{NAIL[k].name}</button>)}</div>
      {show && <div className="fade-in mt-3 grid gap-3 lg:grid-cols-2"><div className="grid grid-cols-3 gap-2"><Stat label="Loops per mm" value={d.density.toFixed(1)} tone={d.density >= 7 ? GREEN : RED} /><Stat label="Giants in 2 mm" value={d.giants} tone={d.giants ? RED : GREEN} /><Stat label="Bleeds" value={d.bleeds.length} tone={d.bleeds.length ? AMBER : GREEN} /></div>
        <Verdict tone={ft === 'scleroderma' ? 'warn' : 'ok'} title={NAIL[p].name}>{NAIL[p].text} <span className="block pt-1">Fast-track rule: {d.giants > 0 ? 'a giant loop is present, so this is a scleroderma-type pattern.' : ft === 'scleroderma' ? '3 loops per mm or fewer with abnormal shapes: scleroderma-type pattern.' : '7 or more loops per mm without giants: not a scleroderma-type pattern.'}</span></Verdict></div>}
      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground"><span>{mode === 'quiz' ? `${score[0]} of ${score[1]} right` : ''}</span><Button variant="outline" onClick={() => { setSeed(seed + 1); setAns(null); }}><RotateCcw className="h-4 w-4" /> New finger</Button></div>
    </Frame>
  );
}

/* ───────────── 7. raynaud-path ───────────── */
const RAY_PRE: { l: string; v: RayIn }[] = [
  { l: 'Girl, 16, cold hands', v: { onset: 14, ulcer: false, puffy: false, caps: false, ana: false, ssc: false } }, { l: 'Woman, 48, new attacks', v: { onset: 48, ulcer: false, puffy: true, caps: true, ana: true, ssc: true } },
  { l: 'Woman, 33, ANA only', v: { onset: 25, ulcer: false, puffy: false, caps: false, ana: true, ssc: false } }, { l: 'Man, 55, fingertip sore', v: { onset: 54, ulcer: true, puffy: false, caps: true, ana: false, ssc: false } },
];
const phaseAt = (m: number): { hue: Hue; s: number; cut: number; name: string; why: string } => m < 4 ? { hue: 'skin', s: 0, cut: 0.6, name: 'Before', why: 'Normal color.' } : m < 16 ? { hue: 'white', s: Math.min(0.85, (m - 3) * 0.2), cut: 0.62, name: 'White', why: 'The finger arteries shut. Sharp edge, numb, cold. On dark skin the tip looks ash-pale or gray.' } : m < 28 ? { hue: 'blue', s: Math.min(0.75, (m - 14) * 0.2), cut: 0.66, name: 'Blue', why: 'Slow blood gives up its oxygen. On dark skin: slate gray to black, so look at the nail beds.' } : m < 42 ? { hue: 'red', s: Math.min(0.75, (m - 26) * 0.2) * (m > 36 ? (43 - m) / 7 : 1), cut: 0.72, name: 'Red', why: 'Arteries reopen: warm, throbbing, tingling. On dark skin: darker and warm rather than red.' } : { hue: 'skin', s: 0, cut: 0.6, name: 'Over', why: 'Back to normal. In scleroderma attacks run longer and hurt more.' };
function RaynaudPath() {
  const [i, setI] = useState<RayIn>(RAY_PRE[1].v); const [m, setM] = useState(8); const [run, setRun] = useState(false); const r = raynaud(i); const ph = phaseAt(m); const set = (p: Partial<RayIn>) => setI((q) => ({ ...q, ...p }));
  useEffect(() => { if (!run) return; const id = window.setInterval(() => { if (!document.hidden) setM((v) => (v >= 45 ? 0 : v + 1)); }, 260); return () => window.clearInterval(id); }, [run]);
  return (
    <Frame id="raynaud-path" title="Raynaud: harmless or a warning?" sub="Run one attack on any skin tone, then sort the person in front of you." src={['ct-vedoss21', 'ct-capfast24', 'ct-eular23ssc']}>
      <Presets items={RAY_PRE} onPick={(v) => setI(v)} /><ToneBar className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <HandChart title={`Hand during an attack, minute ${m}: ${ph.name}`} phase={ph} puffy={i.puffy} ulcer={i.ulcer} nail={i.caps} />
          <div className="flex items-center gap-2"><Button variant="outline" onClick={() => setRun(!run)}>{run ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{run ? 'Pause' : 'Play'}</Button><div className="min-w-0 flex-1"><Slider label="Minute" value={m} min={0} max={45} onChange={(v) => { setRun(false); setM(v); }} /></div></div>
          <p className="text-sm"><b>{ph.name}.</b> {ph.why}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Age at the first attack" value={i.onset} min={8} max={75} onChange={(v) => set({ onset: v })} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Finger ulcer or pits" on={i.ulcer} onChange={(v) => set({ ulcer: v })} /><Toggle label="Puffy fingers" on={i.puffy} onChange={(v) => set({ puffy: v })} /><Toggle label="Abnormal nailfold" on={i.caps} onChange={(v) => set({ caps: v })} /><Toggle label="ANA positive" on={i.ana || i.ssc} onChange={(v) => set({ ana: v, ssc: v && i.ssc })} /><Toggle label="Scleroderma antibody" on={i.ssc} onChange={(v) => set({ ssc: v, ana: v || i.ana })} hint="centromere, Scl-70, RNA pol III" /></div>
          <Verdict tone={r.kind === 'primary' ? 'ok' : r.kind === 'watch' ? 'warn' : 'stop'} title={r.kind === 'primary' ? 'Primary Raynaud' : r.kind === 'watch' ? 'Not settled: watch' : 'Secondary: look for scleroderma'}>
            {r.kind === 'primary' ? 'Both hands, no sores, clean nailfold, ANA negative. Keep the whole body warm, stop nicotine, stop or change vasoconstrictors. If it still hurts: nifedipine.' : r.kind === 'watch' ? `Because of: ${r.red.join(', ')}. Repeat nailfold and exam every year and test the three scleroderma antibodies.` : `Because of: ${r.red.join(', ')}. Send antibodies, lung function and echocardiogram, measure blood pressure, refer to rheumatology.`}
          </Verdict>
          <Bar label="Scleroderma within 5 years" lo={r.five} hi={r.five} text={`about ${r.five}% in the VEDOSS clinics`} color={r.five > 60 ? RED : AMBER} />
          <p className="text-xs text-muted-foreground">VEDOSS followed people already sent to scleroderma centers (254 with 5-year data, 52% progressed). A teenager in primary care starts from a far lower risk.</p>
          <p className="text-sm">Treatment order (EULAR 2023): nifedipine or a relative, then a PDE5 inhibitor, then IV iloprost for severe attacks. Ulcers: PDE5 inhibitor or iloprost; bosentan to prevent new ones.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. ssc-criteria ───────────── */
const SITE_NAME: Record<MrssSite, string> = { face: 'face', chest: 'front of chest', abdomen: 'abdomen', fingersR: 'right fingers', fingersL: 'left fingers', handR: 'right hand', handL: 'left hand', forearmR: 'right forearm', forearmL: 'left forearm', armR: 'right upper arm', armL: 'left upper arm', thighR: 'right thigh', thighL: 'left thigh', legR: 'right lower leg', legL: 'left lower leg', footR: 'right foot', footL: 'left foot' };
const SITE_BOX: Record<MrssSite, [number, number, number, number]> = { face: [84, 6, 32, 38], chest: [70, 50, 60, 40], abdomen: [73, 92, 54, 42], armR: [44, 52, 20, 44], armL: [136, 52, 20, 44], forearmR: [36, 98, 19, 44], forearmL: [145, 98, 19, 44], handR: [32, 144, 20, 18], handL: [148, 144, 20, 18], fingersR: [30, 164, 22, 22], fingersL: [148, 164, 22, 22], thighR: [70, 138, 27, 50], thighL: [103, 138, 27, 50], legR: [72, 190, 23, 46], legL: [105, 190, 23, 46], footR: [66, 238, 29, 14], footL: [105, 238, 29, 14] };
const SSC_PRE: { l: string; v: SscIn; m: Partial<Record<MrssSite, number>> }[] = [
  { l: 'Limited, centromere', v: { proximal: false, fingers: 4, tips: 3, telang: true, nail: true, lung: false, raynaud: true, ab: true }, m: { fingersR: 2, fingersL: 2, handR: 1, handL: 1, face: 1 } },
  { l: 'Diffuse, RNA pol III', v: { proximal: true, fingers: 4, tips: 0, telang: false, nail: true, lung: false, raynaud: true, ab: true }, m: { fingersR: 3, fingersL: 3, handR: 3, handL: 3, forearmR: 2, forearmL: 2, armR: 1, armL: 1, chest: 1, face: 1, thighR: 1, thighL: 1 } },
  { l: 'Very early', v: { proximal: false, fingers: 2, tips: 0, telang: false, nail: true, lung: false, raynaud: true, ab: false }, m: {} },
];
function SscCriteria() {
  const [i, setI] = useState<SscIn>(SSC_PRE[0].v); const [m, setM] = useState<Partial<Record<MrssSite, number>>>(SSC_PRE[0].m); const [last, setLast] = useState<MrssSite>('fingersR'); const [who, setWho] = useState(SSC_PRE[0].l); const s = sscScore(i); const sk = mrss(m); const T = clampTone(useProgress((q) => q.tone)); const set = (p: Partial<SscIn>) => { setWho(''); setI((q) => ({ ...q, ...p })); };
  const tap = (k: MrssSite) => { setLast(k); setWho(''); setM((q) => ({ ...q, [k]: ((q[k] ?? 0) + 1) % 4 })); };
  return (
    <Frame id="ssc-criteria" title="Is it systemic sclerosis, and how much skin?" sub="2013 ACR/EULAR points on the hand, then the 17-site pinch score on the body." src={['ct-ssc13', 'ct-mrss17', 'ct-sscab23']}>
      <Presets items={SSC_PRE.map((p) => ({ l: p.l, v: p }))} on={who} onPick={(p) => { setI(p.v); setM(p.m); setWho(p.l); }} /><ToneBar className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <HandChart title="Hand with the chosen findings" prox={i.proximal} puffy={i.fingers === 2 && !i.proximal} tight={i.fingers === 4 || i.proximal} ulcer={i.tips === 2} pits={i.tips === 3} telang={i.telang} nail={i.nail} />
          <Toggle label="Thick skin of both hands past the knuckles" on={i.proximal} onChange={(v) => set({ proximal: v })} hint="9 points: enough alone" />
          <Segmented label="Fingers" value={String(i.fingers) as '0' | '2' | '4'} onChange={(v) => set({ fingers: Number(v) as 0 | 2 | 4 })} options={[{ v: '0', l: 'Normal' }, { v: '2', l: 'Puffy' }, { v: '4', l: 'Tight to the PIP or beyond' }]} />
          <Segmented label="Fingertips" value={String(i.tips) as '0' | '2' | '3'} onChange={(v) => set({ tips: Number(v) as 0 | 2 | 3 })} options={[{ v: '0', l: 'Normal' }, { v: '2', l: 'Ulcer' }, { v: '3', l: 'Pitting scar' }]} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Telangiectasia" on={i.telang} onChange={(v) => set({ telang: v })} /><Toggle label="Abnormal nailfold" on={i.nail} onChange={(v) => set({ nail: v })} /><Toggle label="Lung fibrosis or PAH" on={i.lung} onChange={(v) => set({ lung: v })} /><Toggle label="Raynaud" on={i.raynaud} onChange={(v) => set({ raynaud: v })} /><Toggle label="Scleroderma antibody" on={i.ab} onChange={(v) => set({ ab: v })} /></div>
          <Points rows={s.rows} tone={VIOLET} />
          <Verdict tone={s.meets ? 'stop' : 'warn'} title={`${s.total} {s.total === 1 ? 'point' : 'points'}: ${s.meets ? 'classified as systemic sclerosis' : `below 9`}`}>{s.meets ? 'Set the antibody, the skin type and the organs to watch.' : 'Early disease often scores under 9. Raynaud with an antibody or a bad nailfold still needs yearly follow-up.'} Not for people whose skin spares the fingers or who have a better explanation (morphea, fasciitis, scleredema, gadolinium, graft-versus-host).</Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="text-sm font-medium">Pinch test: tap a site to go 0, 1, 2, 3</div>
          <svg viewBox="0 0 200 256" className="mx-auto h-auto w-full max-w-[260px]" role="group" aria-label={`Skin score ${sk.total} of 51`}>
            <title>{`Skin score ${sk.total} of 51`}</title>
            {MRSS_SITES.map((k) => { const [x, y, w, h] = SITE_BOX[k]; const v = m[k] ?? 0; return <g key={k} {...pressable(() => tap(k))} aria-label={`${SITE_NAME[k]}, score ${v}`} className="cursor-pointer outline-none focus-visible:stroke-[3px]" stroke={last === k ? 'hsl(var(--primary))' : TONES[T].line} strokeWidth={last === k ? 2 : 0.8}><rect x={x} y={y} width={w} height={h} rx={k === 'face' ? 16 : 5} fill={mix(TONES[T].base, T > 3 ? '#fbe6d4' : '#7a4a68', v * 0.24)} /><text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={(T > 3) === v < 2 ? '#ffffff' : '#1a1010'} stroke="none">{v}</text></g>; })}
          </svg>
          <p className="text-center text-xs text-muted-foreground" aria-live="polite">{SITE_NAME[last]}: {['normal, folds easily', '1, mild: folds easily, a little thick', '2, moderate: hard to fold, no wrinkles', '3, severe: cannot be folded'][m[last] ?? 0]}</p>
          <div className="grid grid-cols-2 gap-2"><Stat label="Skin score (mRSS)" value={`${sk.total} / 51`} /><Stat label="Type by skin" value={sk.type === 'none' ? 'no thick skin' : sk.type} tone={sk.type === 'diffuse' ? RED : undefined} /></div>
          <Verdict tone={sk.type === 'diffuse' ? 'stop' : 'info'} title={sk.type === 'diffuse' ? 'Diffuse: upper arms, thighs or trunk are thick' : sk.type === 'limited' ? 'Limited: only below elbows and knees, or the face' : 'No thick skin yet'}>{sk.type === 'diffuse' ? 'The first years are the dangerous ones: home blood pressure, kidney function, lung CT, echo. Steroid at 15 mg prednisone a day or more is linked with renal crisis.' : 'Raynaud often comes years before. Watch for pulmonary arterial hypertension with a yearly echo and lung function.'}</Verdict>
          <div className="overflow-x-auto rounded-xl border"><table className="w-full text-left text-xs"><thead className="bg-muted/60"><tr><th className="p-2">Antibody</th><th className="p-2">Skin</th><th className="p-2">Watch</th></tr></thead><tbody>{[['Centromere', 'limited', 'pulmonary arterial hypertension'], ['Scl-70 (topoisomerase I)', 'diffuse', 'lung fibrosis'], ['RNA polymerase III', 'diffuse', 'renal crisis (33%), cancer'], ['U3-RNP', 'diffuse', 'PAH, muscle'], ['PM-Scl', 'limited', 'muscle']].map((r) => <tr key={r[0]} className="border-t">{r.map((c) => <td key={c} className="p-2">{c}</td>)}</tr>)}</tbody></table></div>
          <p className="text-xs text-muted-foreground">A change of 4 points or more is usually real. Score by feel: shine or color is not thickness.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. morphea-map ───────────── */
const MOR: { v: MorpheaIn['type']; l: string; share: string; text: string; lesions: Lesion[]; body: Record<string, number> }[] = [
  { v: 'plaque', l: 'Plaque', share: '26% of children', text: 'One or a few oval, firm, ivory plaques with a dusky violet rim while active.', lesions: [{ k: 'macule', x: 116, y: 68, r: 46, hue: 'violet', s: 0.45, soft: true, seed: 3, aspect: 1.45 }, { k: 'scar', x: 116, y: 68, r: 37, hue: 'white', s: 0.72, seed: 3, aspect: 1.45 }], body: { abdomen: 0.8, lowerBack: 0.4 } },
  { v: 'generalized', l: 'Generalized', share: '7% of children', text: 'Many plaques over several body regions, running together. Fingers stay free, unlike systemic sclerosis.', lesions: [[52, 40, 21], [120, 34, 17], [186, 52, 23], [84, 98, 23], [160, 106, 18]].flatMap(([x, y, r], k): Lesion[] => [{ k: 'macule', x, y, r: r + 6, hue: 'violet', s: 0.42, soft: true, seed: k + 3, aspect: 1.3 }, { k: 'scar', x, y, r, hue: k % 2 ? 'brown' : 'white', s: k % 2 ? 0.45 : 0.7, seed: k + 3, aspect: 1.3 }]), body: { abdomen: 1, chest: 0.8, lowerBack: 1, upperBack: 0.7, thighF: 0.7, thighB: 0.6, buttocks: 0.6 } },
  { v: 'limb', l: 'Linear, arm or leg', share: 'linear forms: 65% of children', text: 'A band down one limb. It ties down joints, and the limb grows shorter and thinner.', lesions: [{ k: 'macule', x: 120, y: 66, r: 25, hue: 'violet', s: 0.45, soft: true, seed: 5, aspect: 4.6, rot: -6 }, { k: 'scar', x: 120, y: 66, r: 17, hue: 'white', s: 0.65, seed: 5, aspect: 5.6, rot: -6 }, { k: 'macule', x: 170, y: 60, r: 12, hue: 'brown', s: 0.5, soft: true, seed: 9, aspect: 3, rot: -6 }], body: { thighF: 0.9, knee: 1, shin: 0.9 } },
  { v: 'face', l: 'Linear, face or scalp', share: 'eye disease in 14%', text: '"En coup de sabre": a groove from brow to scalp with hair loss. With wasting of half the face it overlaps Parry-Romberg.', lesions: [{ k: 'atrophy', x: 120, y: 68, r: 16, seed: 5, aspect: 6, rot: 82 }, { k: 'macule', x: 134, y: 68, r: 7, hue: 'brown', s: 0.5, soft: true, seed: 9, aspect: 8, rot: 82 }], body: { forehead: 1, scalp: 0.8 } },
  { v: 'deep', l: 'Deep', share: '2% of children', text: 'Fat, fascia and muscle bound down, dimpled surface, little color. Pansclerotic disease of childhood can ulcerate and cripple.', lesions: [{ k: 'plaque', x: 120, y: 68, r: 48, hue: 'brown', s: 0.25, soft: true, seed: 5, aspect: 1.6 }, ...scatter(22, 9, { x: 50, y: 28, w: 140, h: 82 }, 3, 5, 6).map((p): Lesion => ({ k: 'atrophy', x: p.x, y: p.y, r: p.r, seed: p.seed }))], body: { thighF: 1, thighB: 1, buttocks: 0.6, shin: 0.6 } },
];
function MorpheaMap() {
  const [i, setI] = useState<MorpheaIn>({ type: 'limb', child: true, joint: true, active: true }); const [kg, setKg] = useState(28); const [cm, setCm] = useState(130); const T = MOR.find((x) => x.v === i.type) ?? MOR[0]; const p = morpheaPlan(i); const mg = mtxMorphea(cm, kg); const set = (q: Partial<MorpheaIn>) => setI((o) => ({ ...o, ...q }));
  return (
    <Frame id="morphea-map" title="Morphea: what to scan, when to treat hard" sub="Type, depth, joint and face decide. The skin may soften by itself; a bound joint or a groove does not." src={['ct-share19', 'ct-zulian06', 'ct-jlseye07', 'ct-ecds21']}>
      <div className="mb-3 flex flex-wrap gap-1.5">{MOR.map((x) => <Chip key={x.v} on={x.v === i.type} onClick={() => set({ type: x.v })}>{x.l}</Chip>)}</div><ToneBar className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <SkinPatch lesions={T.lesions} mm={i.type === 'face' ? 90 : 150} h={136} title={`${T.l} morphea`} />
          <p className="text-sm"><b>{T.l}</b> ({T.share}). {T.text}</p><p className="text-xs text-muted-foreground">Active: violet or dusky rim, warm, growing. Burnt out: ivory, brown or pale, thin. On dark skin the rim is gray-violet and the center very pale or dark brown.</p>
          <BodyMap marks={T.body} hue="violet" age={i.child ? 'child' : 'adult'} title={`Site of ${T.l} morphea`} className="max-w-[250px]" />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid gap-2 sm:grid-cols-3"><Toggle label="Child" on={i.child} onChange={(v) => set({ child: v })} /><Toggle label="Over a joint" on={i.joint} onChange={(v) => set({ joint: v })} /><Toggle label="Active" on={i.active} onChange={(v) => set({ active: v })} /></div>
          <Verdict tone={p.systemic ? 'stop' : i.active ? 'info' : 'ok'} title={p.systemic ? 'Methotrexate plus a short steroid course' : i.active ? 'Treat the skin' : 'No active disease: watch and move'}>
            {p.systemic ? (i.child ? 'Methotrexate 15 mg/m² once a week by mouth or under the skin, with prednisone 1 to 2 mg/kg a day for 2 to 3 months, then tapered, or IV methylprednisolone pulses (30 mg/kg). At least 12 months after it works. Mycophenolate if methotrexate fails.' : 'Weekly methotrexate, with a short steroid bridge while the edge is still spreading; phototherapy (UVA1, NB-UVB or PUVA) if it stays in the skin.') : i.active ? 'Potent topical steroid or tacrolimus to the rim, medium-dose UVA1 where offered; imiquimod has been used in children.' : 'Physiotherapy for tight joints. Fat grafting or surgery for a groove only after years of quiet. Relapse is common: check twice a year.'}
          </Verdict>
          {p.systemic && i.child && <div className="rounded-xl border p-3"><Slider label="Weight" value={kg} min={8} max={80} unit=" kg" onChange={setKg} /><Slider label="Height" value={cm} min={70} max={185} unit=" cm" onChange={setCm} /><div className="mt-2 grid grid-cols-2 gap-2"><Stat label="Body surface" value={`${bsa(cm, kg).toFixed(2)} m²`} /><Stat label="Methotrexate once a WEEK" value={`${mg} mg`} tone={RED} /></div><p className="mt-1 text-xs text-muted-foreground">√(height x weight / 3600) x 15 mg. Most protocols stop at 25 mg. Folic acid, blood count, liver tests; no pregnancy. Write the weekday on the prescription.</p></div>}
          <div><div className="mb-1 text-sm font-medium">Check</div><Bullets items={p.scans} /></div>
          {i.type === 'face' && <p className="text-sm text-muted-foreground">In 14 London children with this form, 9 had neurologic signs, 6 seizures and 7 an abnormal MRI. Usual quoted share: about 20% with brain changes.</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. en-cause ───────────── */
const EN0: EnIn = { child: false, throat: false, ankles: false, cough: false, diarrhea: 'none', drug: false, pregnant: false, tbRisk: false, region: 'none' };
interface EnFlags { ulcer: boolean; calf: boolean; single: boolean; weeks: boolean }
const F0: EnFlags = { ulcer: false, calf: false, single: false, weeks: false };
const EN_PRE: { l: string; v: { i: EnIn; f: EnFlags; t: string } }[] = [
  { l: 'Boy, 9, sore throat', v: { i: { ...EN0, child: true, throat: true }, f: F0, t: 'Brown skin. Six sore, warm, violet-brown lumps on both shins, sore throat 2 weeks ago.' } },
  { l: 'Woman, 34, ankles', v: { i: { ...EN0, ankles: true, cough: true }, f: F0, t: 'Light skin. Fever, both ankles swollen, bright tender lumps on the shins.' } },
  { l: 'Girl, 16, loose stools', v: { i: { ...EN0, child: true, diarrhea: 'long' }, f: F0, t: 'Dark brown skin. Three months of diarrhea and weight loss, now shin lumps.' } },
  { l: 'Man, 41, Arizona', v: { i: { ...EN0, cough: true, region: 'southwest' }, f: F0, t: 'Dry cough and night sweats since a building job near Phoenix.' } },
  { l: 'Woman, 52, open sores', v: { i: { ...EN0, tbRisk: true }, f: { ulcer: true, calf: true, single: false, weeks: true }, t: 'Dark brown skin. Dusky lumps on both calves for 5 months; two have opened.' } },
];
const EN_WHY: Record<EnCause, string> = { idio: 'up to 55% of adults, 23 to 55% of children', strep: 'lumps 2 to 3 weeks after the throat; 22 to 48% of children', sarcoid: 'hilar nodes, ankles, fever; 11 to 25% of adults', ibd: 'tracks bowel activity; 1 to 4% of adults', drug: 'sulfonamides, oral contraceptives, iodides, bromides', preg: '2 to 5%, and it can return with the pill', tb: '4.5 to 20% of children in older series', gut: 'Yersinia, Salmonella, Campylobacter', fungal: 'often a sign that the body is controlling it' };
const EN_SPOTS: [number, number, number, number][] = [[62, 48, 27, 0], [134, 84, 31, 0], [196, 46, 23, 0], [92, 106, 18, 2], [180, 108, 20, 3]];
function EnCause_() {
  const [i, setI] = useState<EnIn>(EN_PRE[0].v.i); const [f, setF] = useState<EnFlags>(F0); const [who, setWho] = useState(EN_PRE[0].l); const [w, setW] = useState(0.5); const [crops, setCrops] = useState(true); const T = clampTone(useProgress((s) => s.tone));
  const set = (p: Partial<EnIn>) => { setWho(''); setI((q) => ({ ...q, ...p })); }; const rank = enRank(i).slice(0, 5); const max = rank[0]?.w ?? 1; const st = enStage(w); const flags = [f.ulcer ? 'it ulcerates' : '', f.calf ? 'it sits on the calves' : '', f.single ? 'one leg only' : '', f.weeks ? 'the same lump lasts past 6 weeks' : ''].filter(Boolean); const note = EN_PRE.find((p) => p.l === who)?.v.t;
  const lesions = EN_SPOTS.flatMap(([x, y, r, late], k): Lesion[] => { const age = crops ? w - late : w; if (age < 0 || (!crops && late > 0)) return []; const s = enStage(age); const q = { x, y, seed: k * 7 + 3, irr: 0.22, aspect: 1.15, soft: true }; return [
    ...(s.brown > 0.03 ? [{ ...q, k: 'macule' as const, r: r * 1.02, hue: 'brown' as Hue, s: s.brown }] : []), ...(s.yellow > 0.03 ? [{ ...q, k: 'macule' as const, r: r * 1.1, hue: 'yellow' as Hue, s: s.yellow * 0.75 }] : []), ...(s.violet > 0.03 ? [{ ...q, k: 'macule' as const, r: r * 0.86, hue: 'violet' as Hue, s: s.violet * 0.8 }] : []),
    ...(s.lump > 0.08 ? [{ ...q, k: 'nodule' as const, r: r * (0.55 + 0.45 * s.lump), hue: (s.violet > s.red ? 'violet' : 'red') as Hue, s: Math.max(0.3, Math.max(s.red, s.violet) * 0.85) }] : [])]; });
  const strip = Array.from({ length: 33 }, (_, k) => k / 4); const col = (v: number) => { const s = enStage(v); let c = TONES[T].base; c = mix(c, lesionColor(T, 'brown', 1), s.brown); c = mix(c, lesionColor(T, 'yellow', 1), s.yellow * 0.7); c = mix(c, lesionColor(T, 'violet', 1), s.violet * 0.8); return mix(c, lesionColor(T, 'red', 1), s.red); };
  return (
    <Frame id="en-cause" title="Erythema nodosum: watch it, then find the cause" sub="Move the weeks and see the bruise colors, then rank the causes for this patient." src={['ct-en07', 'ct-enkids22', 'ct-enmsd', 'ct-pcds', 'ct-nv25']}>
      <Presets items={EN_PRE} on={who} onPick={(v, l) => { setI(v.i); setF(v.f); setWho(l); }} />
      {note && <p className="mb-3 text-sm">{note}</p>}<ToneBar className="mb-3" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={lesions} mm={130} h={136} title={`Shin at week ${w}: ${st.name}`} />
          <Slider label="Week since the first lump" value={w} min={0} max={8} step={0.25} onChange={setW} accent={VIOLET} />
          <svg viewBox="0 0 330 42" className="h-auto w-full" role="img" aria-label="Color of one lump over 8 weeks"><title>Color of one lump over 8 weeks</title>{strip.map((v, k) => <rect key={v} x={k * 10} y={4} width={10.5} height={20} fill={col(v)} />)}<path d={`M${5 + w * 40},0 v28`} stroke="currentColor" strokeWidth={2} />{[0, 2, 4, 6, 8].map((v) => <text key={v} x={v === 0 ? 1 : 5 + v * 40} y={39} fontSize={9.5} textAnchor={v === 0 ? 'start' : v === 8 ? 'end' : 'middle'} fill="currentColor">{v} wk</text>)}</svg>
          <Verdict tone="info" title={`Week ${w}: ${st.name}`}>One lump lasts about 2 weeks, new crops can come for up to 6 weeks, and the stain is gone in 1 to 2 months. It never opens and never scars. {T > 3 ? 'On this tone the early lump is violet-brown: heat, tenderness and touch find it.' : 'The bruise stage (erythema contusiformis) is nearly diagnostic.'}</Verdict>
          <Toggle label="New crops at weeks 2 and 3" on={crops} onChange={setCrops} hint="old and new lumps side by side" />
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented value={i.child ? 'child' : 'adult'} onChange={(v) => set({ child: v === 'child', pregnant: v === 'child' ? false : i.pregnant })} options={[{ v: 'adult', l: 'Adult' }, { v: 'child', l: 'Child' }]} />
          <div className="flex flex-wrap gap-1.5"><Chip on={i.throat} onClick={() => set({ throat: !i.throat })}>Sore throat 2 to 3 weeks ago</Chip><Chip on={i.ankles} onClick={() => set({ ankles: !i.ankles })}>Swollen ankles</Chip><Chip on={i.cough} onClick={() => set({ cough: !i.cough })}>Cough</Chip><Chip on={i.drug} onClick={() => set({ drug: !i.drug })}>New drug or the pill</Chip>{!i.child && <Chip on={i.pregnant} onClick={() => set({ pregnant: !i.pregnant })}>Pregnant</Chip>}<Chip on={i.tbRisk} onClick={() => set({ tbRisk: !i.tbRisk })}>TB contact or country</Chip></div>
          <Segmented label="Diarrhea" value={i.diarrhea} onChange={(v) => set({ diarrhea: v })} options={[{ v: 'none', l: 'None' }, { v: 'short', l: 'Days' }, { v: 'long', l: 'Months' }]} />
          <Segmented label="Lived or traveled" value={i.region} onChange={(v) => set({ region: v })} options={[{ v: 'none', l: 'Neither' }, { v: 'southwest', l: 'US Southwest' }, { v: 'midwest', l: 'Ohio, Mississippi valleys' }]} />
          <div><div className="mb-1 text-sm font-medium">Does it break the rules?</div><div className="flex flex-wrap gap-1.5"><Chip on={f.ulcer} onClick={() => setF({ ...f, ulcer: !f.ulcer })}>Ulcer</Chip><Chip on={f.calf} onClick={() => setF({ ...f, calf: !f.calf })}>Calves</Chip><Chip on={f.single} onClick={() => setF({ ...f, single: !f.single })}>One leg</Chip><Chip on={f.weeks} onClick={() => setF({ ...f, weeks: !f.weeks })}>Same lump over 6 weeks</Chip></div></div>
          {flags.length > 0 ? <Verdict tone="stop" title="Not typical: biopsy deep, to the fat">Because {flags.join(', ')}. {f.single && !f.calf && !f.ulcer ? 'One warm leg: cellulitis, a clot or a bite first.' : 'Think of nodular vasculitis (calves, ulcers; test for tuberculosis), polyarteritis, pancreatic panniculitis, lymphoma.'} Send part of the wedge for bacterial, fungal and mycobacterial culture.</Verdict> : (
            <div aria-live="polite"><div className="mb-1 text-sm font-medium">Order of likelihood here</div><ol className="space-y-1.5">{rank.map((r, k) => <li key={r.id} className="text-sm"><div className="flex justify-between gap-2"><span className={cn(k === 0 && 'font-semibold')}>{k + 1}. {EN_NAME[r.id]}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full transition-all" style={{ width: `${clamp((r.w / max) * 100, 2, 100)}%`, background: k === 0 ? RED : VIOLET }} /></div><div className="text-xs text-muted-foreground">{EN_WHY[r.id]}</div></li>)}</ol><p className="mt-1 text-xs text-muted-foreground">Bars rank, they are not percentages. The start follows published shares; each clue then moves it.</p></div>
          )}
          <div><div className="mb-1 text-sm font-medium">Smallest useful work-up</div><Bullets items={enTests(i)} /></div>
          <p className="text-sm"><b>Treat:</b> the cause, rest, raised legs, compression, naproxen or ibuprofen (not in Crohn disease). Stubborn: potassium iodide 300 to 900 mg a day in 3 doses, not in pregnancy or thyroid disease. Prednisone only after infection is excluded.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 11. panniculitis-lab ───────────── */
const PAN: Record<PanId, { site: PanSite; vas: boolean; clue: PanClue; where: string; who: string; next: string }> = {
  en: { site: 'septal', vas: false, clue: 'miescher', where: 'both shins', who: 'Sore lumps that turn into bruises and never open.', next: 'Look for the cause; no more biopsies.' },
  nv: { site: 'lobular', vas: true, clue: 'none', where: 'calves', who: 'Women in midlife with dusky calf lumps; 8% ulcerate in a Zurich series, half relapse.', next: 'Interferon-gamma release assay: positive in 22 of 37 tested. Treat tuberculosis if found; compression, steroid, potassium iodide.' },
  lupus: { site: 'lobular', vas: false, clue: 'lymphoid', where: 'face, upper arms, shoulders', who: 'Dents after deep sore lumps.', next: 'Antimalarial; exclude T-cell lymphoma.' },
  pancreas: { site: 'lobular', vas: false, clue: 'ghost', where: 'lower legs, near joints', who: 'Fever, sore joints, lumps that leak oil; belly pain may be absent.', next: 'Lipase now, then image the pancreas (pancreatitis or cancer).' },
  a1at: { site: 'lobular', vas: false, clue: 'neutro', where: 'places of trauma: trunk, buttocks, thighs', who: 'Looks like cellulitis that fails antibiotics, with oily ulcers.', next: 'Alpha-1 antitrypsin level and type; augmentation or dapsone.' },
  needle: { site: 'lobular', vas: false, clue: 'needles', where: 'back, buttocks, cheeks', who: 'Term newborn in the first days, or a child 1 to 10 days after a sudden steroid stop.', next: 'Newborn: serum calcium, again over months. See the birthmarks page.' },
  lds: { site: 'lobular', vas: false, clue: 'membrane', where: 'inner side above the ankle', who: 'Venous disease and obesity; acute form mimics cellulitis, late form is a bottle-shaped leg.', next: 'Avoid the biopsy if you can: it heals badly. Compression and venous care.' },
  cold: { site: 'lobular', vas: false, clue: 'none', where: 'cheeks and chin', who: 'Toddler, 48 to 72 hours after an ice pop or snow.', next: 'Nothing. It clears in weeks.' },
  pan: { site: 'septal', vas: true, clue: 'none', where: 'legs, along vessels', who: 'Net-like discoloration, nodules, nerve pain; or a cord along a vein.', next: 'Look for systemic vasculitis; see the vasculitis page.' },
  open: { site: 'lobular', vas: true, clue: 'neutro', where: 'anywhere', who: 'A mixed picture: infection, factitial injury or lymphoma can look like this.', next: 'Second wedge with cultures and stains.' },
};
const CLUES: { v: PanClue; l: string }[] = [{ v: 'none', l: 'No special clue' }, { v: 'miescher', l: 'Small radial granulomas' }, { v: 'lymphoid', l: 'Lymphoid follicles' }, { v: 'ghost', l: 'Ghost fat cells, calcium' }, { v: 'needles', l: 'Needle clefts' }, { v: 'neutro', l: 'Sheets of neutrophils' }, { v: 'membrane', l: 'Lacy pink membranes' }];
const LOBES: [number, number, number, number][] = [[62, 52, 54, 42], [180, 48, 56, 40], [298, 52, 54, 42], [62, 150, 54, 42], [180, 152, 56, 42], [298, 150, 54, 42]];
function FatField({ site, vas, clue }: { site: PanSite; vas: boolean; clue: PanClue }) {
  const cells = useMemo(() => { const R = rng(23); const out: { x: number; y: number }[] = []; for (let k = 0; k < 340 && out.length < 230; k++) { if (site === 'septal') { const v = R() < 0.55; out.push(v ? { x: [121, 239][Math.floor(R() * 2)] + (R() - 0.5) * 17, y: 10 + R() * 182 } : { x: 8 + R() * 344, y: 101 + (R() - 0.5) * 17 }); } else { const L = LOBES[Math.floor(R() * 6)]; const a = R() * 6.283, d = Math.sqrt(R()) * 0.9; out.push({ x: L[0] + Math.cos(a) * L[2] * d, y: L[1] + Math.sin(a) * L[3] * d }); } } return out; }, [site]);
  const cellCol = clue === 'neutro' ? '#7a2b8c' : '#4a2a78';
  return (
    <svg viewBox="0 0 360 204" className="h-auto w-full rounded-xl" role="img" aria-label={`Fat under the microscope: ${site}${vas ? ', with vasculitis' : ''}`}>
      <title>{`Fat under the microscope: mostly ${site}${vas ? ', with vasculitis' : ', no vasculitis'}`}</title>
      <rect width={360} height={204} fill={site === 'septal' ? '#eab0b9' : '#f1c9cb'} />
      {LOBES.map(([x, y, a, b], L) => <g key={L}><path d={blob(x, y, b, 0.14, L + 2, a / b)} fill="#f8e6b6" stroke="#dba7a9" strokeWidth={1} />{Array.from({ length: 24 }, (_, k) => { const cx = x - a * 0.76 + (k % 6) * a * 0.3 + (Math.floor(k / 6) % 2) * a * 0.13, cy = y - b * 0.66 + Math.floor(k / 6) * b * 0.44; if (((cx - x) / a) ** 2 + ((cy - y) / b) ** 2 > 0.7) return null; const ghost = clue === 'ghost' && k % 3 !== 1; return <g key={k}><circle cx={cx} cy={cy} r={8} fill={ghost ? '#f5dfe3' : '#fdf6de'} stroke={ghost ? '#a77' : '#dfc27a'} strokeWidth={ghost ? 2.2 : 0.8} />{ghost && k % 4 === 0 && <circle cx={cx} cy={cy} r={3.6} fill="#5a3f8f" opacity={0.7} />}{clue === 'needles' && k % 2 === 0 && [0, 1, 2, 3].map((q) => <path key={q} d={`M${cx},${cy} l${Math.cos(q * 1.57 + k) * 6.6},${Math.sin(q * 1.57 + k) * 6.6}`} stroke="#7b5a46" strokeWidth={0.9} />)}{clue === 'membrane' && k % 3 === 0 && <path d={`M${cx - 8},${cy} q3,-7 5,-1 t5,0 t5,-1`} stroke="#c23d6b" strokeWidth={2} fill="none" />}</g>; })}</g>)}
      {cells.map((c, k) => <circle key={k} cx={c.x} cy={c.y} r={clue === 'neutro' ? 1.7 : 2.1} fill={cellCol} opacity={0.85} />)}
      {clue === 'miescher' && [[121, 40], [239, 150], [170, 101]].map(([x, y]) => <g key={x}>{Array.from({ length: 9 }, (_, k) => <ellipse key={k} cx={x + Math.cos(k * 0.698) * 7} cy={y + Math.sin(k * 0.698) * 7} rx={4.2} ry={1.9} transform={`rotate(${k * 40} ${x + Math.cos(k * 0.698) * 7} ${y + Math.sin(k * 0.698) * 7})`} fill="#9b5aa0" />)}<path d={`M${x - 3},${y} h6`} stroke="#fff" strokeWidth={1.6} /></g>)}
      {clue === 'lymphoid' && [[62, 60], [298, 146]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r={19} fill="#4a2a78" opacity={0.9} /><circle cx={x} cy={y} r={9} fill="#a98cc7" /></g>)}
      {[[121, 101], [239, 101]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r={11} fill={vas ? '#b3202c' : '#f6b4b0'} stroke={vas ? '#5a0f16' : '#b3383c'} strokeWidth={vas ? 4 : 3} strokeDasharray={vas ? '5 3' : undefined} />{vas && Array.from({ length: 14 }, (_, k) => <circle key={k} cx={x + Math.cos(k * 0.449) * (10 + (k % 3) * 2.4)} cy={y + Math.sin(k * 0.449) * (10 + (k % 3) * 2.4)} r={1.9} fill="#2a1250" />)}</g>)}
    </svg>
  );
}
function PanniculitisLab() {
  const [site, setSite] = useState<PanSite>('septal'); const [vas, setVas] = useState(false); const [clue, setClue] = useState<PanClue>('miescher'); const [mode, setMode] = useState<'build' | 'quiz'>('build'); const [n, setN] = useState(0); const [ans, setAns] = useState<PanId | null>(null); const [score, setScore] = useState([0, 0]);
  const list: PanId[] = ['en', 'nv', 'lupus', 'pancreas', 'a1at', 'needle', 'lds', 'pan']; const q = shuffled(list, 9 + Math.floor(n / list.length))[n % list.length]; const built = panName(site, vas, clue); const id = mode === 'quiz' ? q : built; const show = mode === 'build' || !!ans; const P = PAN[id]; const pic = mode === 'quiz' ? P : { site, vas, clue };
  return (
    <Frame id="panniculitis-lab" title="Fat under the microscope" sub="Two questions name most panniculitis: walls or lobules, and is a vessel destroyed? One clue does the rest." src={['ct-panped', 'ct-pandermnet', 'ct-nv25', 'ct-pcds']}>
      <Segmented value={mode} onChange={(v) => { setMode(v); setAns(null); }} options={[{ v: 'build', l: 'Build the slide' }, { v: 'quiz', l: 'Read the slide' }]} />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2"><FatField site={pic.site} vas={pic.vas} clue={pic.clue} /><p className="text-xs text-muted-foreground">Yellow: lobules of fat cells. Pink walls between them: septa. Dots: inflammation. Circles in the walls: vessels, broken and dark when there is vasculitis.</p><SkinSection infiltrate={pic.site} title={`Where it sits in the skin: ${pic.site} inflammation of the fat`} highlight="fat" /></div>
        <div className="min-w-0 space-y-3">
          {mode === 'build' ? <><Segmented label="Most inflammation in the" value={site} onChange={setSite} options={[{ v: 'septal', l: 'walls (septal)' }, { v: 'lobular', l: 'lobules (lobular)' }]} /><Toggle label="Vasculitis" on={vas} onChange={setVas} hint="fibrin and neutrophils in a vessel wall" /><div><div className="mb-1 text-sm font-medium">Special clue</div><div className="flex flex-wrap gap-1.5">{CLUES.map((c) => <Chip key={c.v} on={c.v === clue} onClick={() => setClue(c.v)}>{c.l}</Chip>)}</div></div></>
            : <div className="flex flex-wrap gap-1.5">{list.map((k) => <button key={k} type="button" disabled={!!ans} onClick={() => { setAns(k); setScore(([a, b]) => [a + (k === q ? 1 : 0), b + 1]); }} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-sm transition', !ans && 'hover:bg-muted', ans && k === q && 'border-emerald-500 bg-emerald-500/15 font-semibold', ans === k && k !== q && 'border-rose-500 bg-rose-500/15')}>{PAN_NAME[k]}</button>)}</div>}
          {show && <div aria-live="polite" className="fade-in"><Verdict tone={mode === 'quiz' && ans !== q ? 'warn' : 'info'} title={PAN_NAME[id]}>{P.site === 'septal' ? 'Septal' : 'Lobular'}, {P.vas ? 'with' : 'without'} vasculitis{P.clue !== 'none' ? `, ${CLUES.find((c) => c.v === P.clue)?.l.toLowerCase()}` : ''}.</Verdict><div className="mt-2"><Row k="Where">{P.where}</Row><Row k="Who">{P.who}</Row><Row k="Next">{P.next}</Row></div></div>}
          {mode === 'quiz' && <div className="flex items-center justify-between text-xs text-muted-foreground"><span>{score[0]} of {score[1]} right</span><Button variant="outline" onClick={() => { setN(n + 1); setAns(null); }}>{ans ? 'Next slide' : 'Skip'}</Button></div>}
          <p className="text-xs text-muted-foreground">A 4 mm punch stops at the top of the fat. Ask for a deep incisional wedge, half in formalin and half for culture.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 12. granuloma-finder ───────────── */
type GrId = 'ga' | 'nl' | 'pernio' | 'sarc' | 'rn' | 'fb' | 'crohn' | 'subga' | 'tinea';
interface Gr { id: GrId; name: string; surface: 'smooth' | 'scale' | 'open'; shape: 'ring' | 'plaque' | 'bump' | 'crack'; site: 'hands' | 'shins' | 'nose' | 'mark' | 'fold' | 'elbow' | 'trunk'; who: string; mm: number; l: Lesion[]; dark: string; why: string; next: string }
const beads = (cx: number, cy: number, r: number, n: number, hue: Hue, s: number): Lesion[] => Array.from({ length: n }, (_, k) => ({ k: 'papule', x: cx + Math.cos((k / n) * 6.283) * r * 1.12, y: cy + Math.sin((k / n) * 6.283) * r, r: 5.4 + (k % 3) * 0.7, hue, s, seed: k + 2 }));
const GRS: Gr[] = [
  { id: 'ga', name: 'Granuloma annulare', surface: 'smooth', shape: 'ring', site: 'hands', who: 'Girl, 8, brown skin. Rings on the back of the hand for 4 months, no itch. Clotrimazole did nothing.', mm: 60, l: [{ k: 'macule', x: 88, y: 68, r: 36, hue: 'brown', s: 0.12, soft: true, seed: 3 }, ...beads(88, 68, 40, 22, 'red', 0.4), ...beads(186, 62, 25, 15, 'red', 0.4)], dark: 'Skin-colored, violet or brown beads; the center may be darker.', why: 'A ring of firm beads with a smooth top. No scale means no fungus.', next: 'Wait: more than half clear in 2 years, about 40% of children relapse. To treat: strong topical steroid, or triamcinolone 2.5 to 5 mg/mL into the rim. Ten or more lesions: check glucose and lipids.' },
  { id: 'tinea', name: 'Tinea (the mimic)', surface: 'scale', shape: 'ring', site: 'trunk', who: 'Boy, 10, dark brown skin, new kitten. One itchy ring, growing for 2 weeks.', mm: 60, l: [{ k: 'ring', x: 120, y: 68, r: 50, hue: 'red', s: 0.6, seed: 4, irr: 0.2, scale: 'leading' }, ...scatter(16, 6, { x: 84, y: 34, w: 72, h: 68 }, 1.5, 3, 3).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, hue: 'red', s: 0.5, seed: p.seed }))], dark: 'Dark brown to gray ring with white scale at the outer edge.', why: 'Scale on the leading edge: scrape it.', next: 'KOH, then a topical antifungal; see the tinea page.' },
  { id: 'nl', name: 'Necrobiosis lipoidica', surface: 'smooth', shape: 'plaque', site: 'shins', who: 'Woman, 29, light brown skin, type 1 diabetes. Shiny patch on each shin for 2 years.', mm: 110, l: [{ k: 'macule', x: 118, y: 66, r: 52, hue: 'violet', s: 0.55, soft: true, seed: 3, irr: 0.3, aspect: 1.5 }, { k: 'atrophy', x: 118, y: 66, r: 42, seed: 3, irr: 0.3, aspect: 1.5 }, { k: 'macule', x: 118, y: 66, r: 34, hue: 'yellow', s: 0.6, soft: true, seed: 5, irr: 0.35, aspect: 1.5 }, { k: 'vessels', x: 98, y: 60, r: 26, seed: 5 }, { k: 'vessels', x: 146, y: 74, r: 24, seed: 9 }], dark: 'Yellow is muted; look for the shine, the dent and the dark brown rim.', why: 'Yellow, thin, shiny center with visible vessels and a dusky rim on the shin.', next: 'Test for diabetes (11 to 65% have it). Protect from knocks: it ulcerates. Strong topical steroid to the rim. A lump or sore that will not heal: biopsy for squamous cell carcinoma.' },
  { id: 'pernio', name: 'Lupus pernio (sarcoidosis)', surface: 'smooth', shape: 'plaque', site: 'nose', who: 'Woman, 51, very dark skin. Violet, shiny swelling of the nose tip for a year, blocked nose.', mm: 45, l: [{ k: 'nodule', x: 116, y: 62, r: 44, hue: 'violet', s: 0.62, irr: 0.25, seed: 3, aspect: 1.2 }, { k: 'nodule', x: 78, y: 92, r: 18, hue: 'violet', s: 0.6, seed: 8 }, { k: 'nodule', x: 162, y: 90, r: 20, hue: 'violet', s: 0.6, seed: 12 }], dark: 'Deep violet to black-brown, swollen and shiny; often called rosacea at first.', why: 'Firm violet plaque on the nose tip, cheeks or ears that does not change with heat or wine.', next: 'Biopsy, chest film, lung function, calcium, creatinine, alkaline phosphatase, blood count, ECG, slit lamp, and an ENT look inside the nose. It scars: treat early (methotrexate, infliximab or adalimumab).' },
  { id: 'sarc', name: 'Sarcoid papules', surface: 'smooth', shape: 'bump', site: 'nose', who: 'Man, 36, dark brown skin. Small firm bumps around the nose, eyes and mouth; short of breath on stairs.', mm: 60, l: scatter(20, 44, BOX, 6, 10, 5).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, hue: 'brown', s: 0.4, seed: p.seed })), dark: 'Skin-colored, brown or violet bumps, or pale flat patches. Pressed under glass: yellow-brown specks.', why: 'Clustered, smooth, firm bumps at the nostrils, lids and lips, with a lung symptom.', next: 'Punch biopsy: naked granulomas with negative stains for mycobacteria and fungi. Then the organ screen.' },
  { id: 'rn', name: 'Rheumatoid nodule', surface: 'smooth', shape: 'bump', site: 'elbow', who: 'Man, 63, light skin, joint disease for 15 years. Painless lumps below both elbows.', mm: 80, l: [{ k: 'nodule', x: 96, y: 70, r: 34, hue: 'skin', s: 0.6, seed: 4 }, { k: 'nodule', x: 168, y: 56, r: 22, hue: 'skin', s: 0.6, seed: 9 }], dark: 'Skin-colored on every tone.', why: 'Firm, deep, over a pressure point, with positive rheumatoid factor.', next: 'Leave it unless it hurts or breaks. Fast growth after starting methotrexate is known.' },
  { id: 'subga', name: 'Deep granuloma annulare of childhood', surface: 'smooth', shape: 'bump', site: 'shins', who: 'Boy, 4, brown skin, well. Hard, painless, fixed lump on the shin for 2 months, no injury.', mm: 60, l: [{ k: 'nodule', x: 112, y: 68, r: 36, hue: 'skin', s: 0.7, seed: 4, irr: 0.2 }, { k: 'nodule', x: 174, y: 78, r: 17, hue: 'skin', s: 0.7, seed: 11 }], dark: 'Skin-colored on every tone.', why: 'Age 2 to 5, shin, scalp or hand, normal joints. It looks like a rheumatoid nodule, and the child is healthy.', next: 'Ultrasound or a small biopsy if in doubt, no arthritis work-up, wait for it to go.' },
  { id: 'fb', name: 'Foreign body or tattoo granuloma', surface: 'smooth', shape: 'bump', site: 'mark', who: 'Woman, 27, light skin. Itchy firm lumps only in the red ink of a 1-year-old tattoo.', mm: 60, l: [{ k: 'streak', x: 120, y: 48, r: 90, hue: 'black', s: 0.75, rot: -4, seed: 3 }, { k: 'streak', x: 120, y: 92, r: 86, hue: 'red', s: 1, rot: 4, seed: 6 }, ...[60, 92, 122, 156, 186].map((x, k): Lesion => ({ k: 'papule', x, y: 89 + (k % 2) * 6, r: 9 + (k % 3), hue: 'red', s: 0.95, seed: k + 5 }))], dark: 'Color hides it: feel along the ink.', why: 'Lumps stay inside one ink color or one old wound.', next: 'Polarize the biopsy for foreign material. Bumps in a tattoo or scar can also be the first sign of sarcoidosis: chest film.' },
  { id: 'crohn', name: 'Metastatic Crohn disease', surface: 'open', shape: 'crack', site: 'fold', who: 'Teenager, 15, brown skin, poor growth and belly pain. Swollen skin with straight, knife-like cracks in the groin fold.', mm: 80, l: [{ k: 'macule', x: 120, y: 68, r: 48, hue: 'violet', s: 0.5, soft: true, seed: 3, aspect: 1.7 }, ...[[86, 52, -14], [128, 70, -10], [162, 88, -16]].map(([x, y, rot], k): Lesion => ({ k: 'erosion', x, y, r: 6, aspect: 6, rot, seed: k + 4 }))], dark: 'Violet-brown swelling; the raw cracks are easy to see.', why: 'Linear fissures in a fold with swelling, away from the bowel. Skin can lead the gut disease.', next: 'Biopsy, fecal calprotectin, pediatric gastroenterology. Metronidazole, then a TNF inhibitor.' },
];
function GranulomaFinder() {
  const [mode, setMode] = useState<'quiz' | 'filter'>('quiz'); const [n, setN] = useState(0); const [ans, setAns] = useState<GrId | null>(null); const [score, setScore] = useState([0, 0]); const [touch, setTouch] = useState(false);
  const [sf, setSf] = useState<'any' | Gr['surface']>('smooth'); const [sh, setSh] = useState<'any' | Gr['shape']>('ring'); const [open, setOpen] = useState<GrId>('ga');
  const c = shuffled(GRS, 2 + Math.floor(n / GRS.length))[n % GRS.length]; const opts = useMemo(() => { const others = shuffled(GRS.filter((g) => g.id !== c.id), n + 3); const near = [...others.filter((g) => g.shape === c.shape || g.site === c.site), ...others]; return shuffled([c, ...new Set(near)].slice(0, 5), n + 8); }, [c, n]);
  const fits = GRS.filter((g) => (sf === 'any' || g.surface === sf) && (sh === 'any' || g.shape === sh)); const g = fits.find((x) => x.id === open) ?? fits[0];
  const card = (q: Gr) => <div className="fade-in"><Row k="Why">{q.why}</Row><Row k="On dark skin">{q.dark}</Row><Row k="Next">{q.next}</Row></div>;
  return (
    <Frame id="granuloma-finder" title="Which granuloma is this?" sub="Ring, shin, nose, scar or fold: surface and place name it before the biopsy does." src={['ct-ga06', 'ct-gaassoc21', 'ct-nl20', 'ct-sarc22', 'ct-ats20', 'ct-gatx21']}>
      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"><Segmented value={mode} onChange={setMode} options={[{ v: 'quiz', l: 'Name it' }, { v: 'filter', l: 'Search by look' }]} /><ToneBar /></div>
      {mode === 'quiz' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-2"><SkinPatch lesions={c.l} mm={c.mm} h={136} title={ans ? c.name : 'Lesion to name'} /><p className="text-sm">{c.who}</p>{touch || ans ? <p className="rounded-xl bg-muted/60 p-2 text-sm">{c.surface === 'scale' ? 'Your nail lifts fine scale at the outer edge.' : c.surface === 'open' ? 'Moist, split skin, sore edges, firm swelling around.' : 'Smooth and firm. Nothing flakes when you scratch it.'}</p> : <Button variant="outline" onClick={() => setTouch(true)}>Feel and scratch the surface</Button>}</div>
          <div className="min-w-0 space-y-3">
            <div className="grid gap-1.5">{opts.map((o) => <button key={o.id} type="button" disabled={!!ans} onClick={() => { setAns(o.id); setScore(([a, b]) => [a + (o.id === c.id ? 1 : 0), b + 1]); }} className={cn('rounded-xl border px-3 py-2 text-left text-sm transition', !ans && 'hover:bg-muted', ans && o.id === c.id && 'border-emerald-500 bg-emerald-500/15 font-semibold', ans === o.id && o.id !== c.id && 'border-rose-500 bg-rose-500/15')}>{o.name}</button>)}</div>
            {ans && <><Verdict tone={ans === c.id ? 'ok' : 'warn'} title={`${ans === c.id ? 'Right' : 'It is'}: ${c.name}`} />{card(c)}</>}
            <div className="flex items-center justify-between text-xs text-muted-foreground"><span>{score[0]} of {score[1]} right</span><Button variant="outline" onClick={() => { setN(n + 1); setAns(null); setTouch(false); }}>{ans ? 'Next' : 'Skip'}</Button></div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <Segmented label="Surface" value={sf} onChange={setSf} options={[{ v: 'any', l: 'Any' }, { v: 'smooth', l: 'Smooth' }, { v: 'scale', l: 'Scaly' }, { v: 'open', l: 'Raw' }]} />
          <Segmented label="Shape" value={sh} onChange={setSh} options={[{ v: 'any', l: 'Any' }, { v: 'ring', l: 'Ring' }, { v: 'plaque', l: 'Plaque' }, { v: 'bump', l: 'Bump' }, { v: 'crack', l: 'Crack' }]} />
          {g ? <><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{fits.map((x) => <button key={x.id} type="button" aria-pressed={x.id === g.id} onClick={() => setOpen(x.id)} className={cn('rounded-xl border p-1.5 text-left text-xs transition', x.id === g.id ? 'border-primary bg-primary/10' : 'hover:bg-muted')}><SkinPatch lesions={x.l} h={136} title={x.name} /><span className="mt-1 block font-medium">{x.name}</span></button>)}</div><div aria-live="polite"><div className="font-semibold">{g.name}</div>{card(g)}</div></> : <p className="text-sm text-muted-foreground">No granuloma here fits that pair. Change one of the two.</p>}
        </div>
      )}
    </Frame>
  );
}

export const TOOLS_CT: Record<string, () => ReactElement> = {
  'lupus-forms': () => <LupusForms />,
  'sle-score': () => <SleScore />,
  'hcq-dose': () => <HcqDose />,
  'malar-or-not': () => <MalarOrNot />,
  'dm-antibody': () => <DmAntibody />,
  'nailfold': () => <NailfoldTool />,
  'raynaud-path': () => <RaynaudPath />,
  'ssc-criteria': () => <SscCriteria />,
  'morphea-map': () => <MorpheaMap />,
  'en-cause': () => <EnCause_ />,
  'panniculitis-lab': () => <PanniculitisLab />,
  'granuloma-finder': () => <GranulomaFinder />,
};
