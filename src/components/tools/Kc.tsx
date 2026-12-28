/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Cite } from '@/components/ui/Cite';
import { Plot } from '@/components/ui/Plot';
import { LesionMark, SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { FaceMap } from '@/components/skin/FaceMap';
import { FACE_NAME } from '@/lib/face';
import { TONES, blob, clampTone, lesionColor, mix, rng, scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  AJCC_RATE, AK, BCC_REC, BWH_RATE, FACE_ZONE, HOURS, KELOID_REC, NCCN_RATE, TUMORS, ZONE_LIMIT, ajcc8, akFieldRisk, akReaction, avoided, bccFit, bccRisk, breadLoaf, bsaOf, bwh, bwhFactors, clamp, diskArea, firstCut, keloidPlan, mfB, mfStage, mfT, mohsArea, nccn, newTumor, nextCut, nnt,
  rankOdd, reach, readEdge, rootDepth, sccMargin, shieldEffect, tacMg, tumorLeft,
  type AkId, type BccIn, type BccPatient, type BccTx, type BccType, type Cut, type Host, type KIn, type KSite, type Look, type MfIn, type OHost, type OSite, type OddIn, type Pace, type SccIn, type Shield, type Tumor, type Zone,
} from '@/lib/clinical/kc';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 45%)';
const BLUE = 'hsl(212 75% 50%)';
const VIOLET = 'hsl(275 55% 52%)';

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
const useTone = () => clampTone(useProgress((s) => s.tone));

/* ───────────── the dermatoscope: one round field, drawn from numbers ───────────── */
type Field = 'sk' | 'dpn' | 'df' | 'angioma' | 'pg' | 'sebhyp' | 'bcc' | 'bccpig' | 'bowen' | 'scc' | 'ka' | 'ak' | 'melanoma' | 'cyst' | 'plain' | 'keloid' | 'cnh';
/** A vessel that splits and splits again, with crisp edges. */
function tree(x: number, y: number, a: number, len: number, w: number, R: () => number): { d: string; w: number }[] {
  if (w < 0.5 || len < 5) return [];
  const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; const m = a + (R() - 0.5) * 0.9;
  return [{ d: `M${x.toFixed(1)},${y.toFixed(1)} Q${(x + Math.cos(m) * len * 0.55).toFixed(1)},${(y + Math.sin(m) * len * 0.55).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`, w }, ...tree(x2, y2, a - 0.35 - R() * 0.45, len * 0.68, w * 0.62, R), ...tree(x2, y2, a + 0.3 + R() * 0.5, len * 0.62, w * 0.58, R)];
}
function Scope({ f, title, className }: { f: Field; title: string; className?: string }) {
  const T = useTone(); const t = TONES[T]; const c = (h: Parameters<typeof lesionColor>[1], k = 0.75) => lesionColor(T, h, k);
  const id = `kcs-${f}`; const R = rng(f.length * 131 + f.charCodeAt(0) * 7 + f.charCodeAt(f.length - 1));
  const red = c('red', 0.95), brown = c('brown', 0.8), white = mix(t.base, '#ffffff', 0.78);
  const net = (r0: number, r1: number, col: string, step: number, w: number, wob = 0) => { const out: ReactNode[] = []; for (let y = -96; y <= 96; y += step) for (let x = -96; x <= 96; x += step) { const X = 100 + x + ((Math.round((y + 96) / step) % 2) * step) / 2, Y = 100 + y; const d = Math.hypot(X - 100, Y - 100); const q = wob ? R() : 0.5; if (d > r0 && d < r1) out.push(<circle key={`${x}|${y}`} cx={X} cy={Y} r={step * 0.46 + (q - 0.5) * wob} fill="none" stroke={col} strokeWidth={w * (0.5 + q)} opacity={clamp(1.25 - (d - r0) / Math.max(1, r1 - r0), 0.15, 0.9)} />); } return <g>{out}</g>; };
  const trees = (list: [number, number, number, number, number][]) => <g fill="none" stroke={red} strokeLinecap="round">{list.flatMap(([x, y, a, l, w], k) => tree(x, y, a, l, w, R).map((p, i) => <path key={`${k}-${i}`} d={p.d} strokeWidth={p.w} />))}</g>;
  const dots = (n: number, seed: number, r0: number, r1: number, fill: string, o = 0.95, box = 52) => <g>{scatter(n, seed, { x: 100 - box, y: 100 - box, w: box * 2, h: box * 2 }, r0, r1, 2).map((p) => <circle key={`${seed}${p.seed}`} cx={p.x} cy={p.y} r={p.r} fill={fill} opacity={o} />)}</g>;
  const pic: Record<Field, () => ReactNode> = {
    sk: () => <><path d={blob(100, 100, 70, 0.28, 5, 1.05, 18)} fill={brown} /><path d={blob(94, 96, 50, 0.4, 8, 1.1)} fill={c('brown', 1)} opacity={0.45} />{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${46 + i * 6},${62 + i * 18} q24,${-10 + i * 5} 46,2 t${46 - i * 4},${i % 2 ? 8 : -6}`} fill="none" stroke={c('black', 0.8)} strokeWidth={2.2} opacity={0.55} />)}{dots(11, 21, 2.6, 4.6, c('black', 0.95))}{dots(12, 77, 1.8, 3.4, '#fff3d2')}</>,
    dpn: () => <><path d={blob(100, 100, 46, 0.22, 9, 1, 14)} fill={c('brown', 1)} />{[0, 1, 2, 3].map((i) => <path key={i} d={`M${68 + i * 3},${78 + i * 14} q16,-9 32,0 t28,-2`} fill="none" stroke={c('black', 1)} strokeWidth={3} opacity={0.6} />)}{dots(4, 31, 2, 3.4, c('black', 1), 1, 28)}</>,
    df: () => <><circle cx={100} cy={100} r={66} fill={c('brown', 0.3)} opacity={0.6} filter={`url(#${id}b)`} />{net(26, 68, brown, 8.5, 1.1)}<path d={blob(100, 100, 28, 0.35, 3)} fill={white} filter={`url(#${id}b)`} /><path d="M82,92 l34,14 M88,112 l28,-20 M96,84 l8,36" stroke="#fff" strokeWidth={2} opacity={0.7} /></>,
    angioma: () => <>{scatter(26, 5, { x: 44, y: 44, w: 112, h: 112 }, 9, 15, -2).map((p, i) => <path key={p.seed} d={blob(p.x, p.y, p.r, 0.12, i + 2)} fill={i % 5 === 0 ? mix('#4b0f45', t.base, 0.05) : mix('#b3122a', t.base, 0.08)} stroke={mix(t.base, '#ffffff', 0.3)} strokeWidth={1.6} />)}</>,
    pg: () => <><circle cx={100} cy={100} r={62} fill={mix('#c8303a', t.base, 0.12)} /><circle cx={100} cy={100} r={64} fill="none" stroke={white} strokeWidth={9} strokeDasharray="70 5" /><path d="M58,80 C80,92 90,70 138,84 M60,122 C92,110 104,134 140,116 M96,42 C92,80 110,100 100,160" fill="none" stroke="#fff" strokeWidth={5} opacity={0.75} /><path d={blob(122, 130, 13, 0.5, 4)} fill="#4a0d12" /></>,
    sebhyp: () => <>{scatter(16, 8, { x: 52, y: 52, w: 96, h: 96 }, 9, 13, -1).map((p, i) => <path key={p.seed} d={blob(p.x, p.y, p.r, 0.15, i + 3)} fill={mix('#fbe7b0', t.base, 0.12)} stroke={c('yellow', 0.7)} strokeWidth={0.8} />)}<circle cx={100} cy={100} r={5} fill={c('brown', 0.9)} />{Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283; return <path key={i} d={`M${100 + Math.cos(a) * 68},${100 + Math.sin(a) * 68} Q${100 + Math.cos(a + 0.35) * 48},${100 + Math.sin(a + 0.35) * 48} ${100 + Math.cos(a + 0.15) * 38},${100 + Math.sin(a + 0.15) * 38}`} fill="none" stroke={red} strokeWidth={1.7} />; })}</>,
    bcc: () => <><path d={blob(100, 100, 74, 0.12, 4)} fill={mix(c('red', 0.35), '#ffffff', 0.28)} /><path d={blob(116, 112, 38, 0.4, 7)} fill="#fff" opacity={0.28} />{trees([[36, 74, 0.35, 34, 5.4], [160, 60, 2.4, 30, 4.6], [120, 168, -1.8, 30, 4.4]])}<path d={blob(82, 128, 12, 0.5, 9)} fill="#7a1b1e" stroke="#d08b2e" strokeWidth={2} /></>,
    bccpig: () => <><path d={blob(100, 100, 74, 0.16, 6)} fill={mix(t.base, '#ffffff', 0.22)} />{([[74, 78, 17], [112, 70, 12], [128, 108, 19], [88, 122, 14], [108, 146, 9]] as const).map(([x, y, r], i) => <path key={i} d={blob(x, y, r, 0.2, i + 4, 1.25)} fill={mix(c('blue', 1), '#1d2a44', 0.25)} />)}{([[42, 104, 180], [60, 146, 130], [158, 74, -30]] as const).map(([x, y, a]) => <g key={a} transform={`translate(${x} ${y}) rotate(${a})`} fill={c('brown', 1)}>{[-24, 0, 24].map((q) => <ellipse key={q} cx={11} cy={q * 0.5} rx={12} ry={4.4} transform={`rotate(${q} 0 0)`} />)}</g>)}{trees([[150, 150, -2.4, 26, 3.2]])}</>,
    bowen: () => <><path d={blob(100, 100, 76, 0.2, 5)} fill={c('red', 0.4)} />{([[78, 78], [122, 92], [90, 126]] as const).map(([x, y], k) => scatter(12, k + 3, { x: x - 24, y: y - 20, w: 48, h: 40 }, 3.2, 4.4, 0.5).map((p) => <path key={`${k}${p.seed}`} d={`M${p.x - p.r},${p.y} a${p.r},${p.r} 0 1 1 ${p.r},${p.r} a${p.r * 0.6},${p.r * 0.6} 0 1 1 ${p.r * 0.5},${-p.r * 0.9}`} fill="none" stroke={red} strokeWidth={1.5} />))}{scatter(9, 41, { x: 40, y: 40, w: 120, h: 120 }, 5, 10, 4).map((p, i) => <path key={p.seed} d={blob(p.x, p.y, p.r, 0.7, i + 2, 1.4, 7)} fill={mix(t.scale, '#f1dca0', 0.25)} opacity={0.75} />)}</>,
    scc: () => <><path d={blob(100, 100, 76, 0.22, 8)} fill={c('red', 0.45)} /><path d={blob(114, 90, 36, 0.4, 3)} fill={white} opacity={0.85} />{scatter(12, 15, { x: 44, y: 60, w: 100, h: 96 }, 6, 8.5, 2).map((p) => <g key={p.seed}><circle cx={p.x} cy={p.y} r={p.r} fill={mix('#e9c679', t.base, 0.2)} stroke="#fff" strokeWidth={3.2} /></g>)}<path d={blob(118, 86, 20, 0.5, 9)} fill="#dcae55" stroke="#8a5a1e" strokeWidth={1.5} />{([[70, 70], [138, 130], [96, 140], [128, 72]] as const).map(([x, y], i) => <path key={i} d={blob(x, y, 4.5, 0.6, i + 2)} fill="#3d0a0e" />)}{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${46 + i * 9},${150 - i * 4} q3,-14 8,-13 t2,13`} fill="none" stroke={red} strokeWidth={1.7} />)}</>,
    ka: () => <><circle cx={100} cy={100} r={74} fill={c('red', 0.4)} /><circle cx={100} cy={100} r={52} fill={white} opacity={0.75} />{Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 360; return <path key={i} transform={`rotate(${a} 100 100)`} d="M97,34 q0,20 3,20 t3,-20" fill="none" stroke={red} strokeWidth={1.8} />; })}<path d={blob(100, 100, 34, 0.25, 6)} fill="#c98f3a" stroke="#6b3b12" strokeWidth={2} /><path d={blob(94, 94, 16, 0.5, 3)} fill="#8a5a1e" opacity={0.8} /></>,
    ak: () => <><rect width={200} height={200} fill={c('red', 0.5)} opacity={0.85} />{scatter(38, 4, { x: 10, y: 10, w: 180, h: 180 }, 7, 9, 3).map((p) => <g key={p.seed}><circle cx={p.x} cy={p.y} r={p.r} fill={mix(t.base, '#ffffff', 0.65)} /><circle cx={p.x} cy={p.y} r={p.r * 0.48} fill={mix('#e3b85e', t.base, 0.2)} /></g>)}<path d={blob(76, 118, 18, 0.7, 5, 1.6, 8)} fill={t.scale} opacity={0.75} /></>,
    melanoma: () => <><path d={blob(96, 104, 70, 0.6, 12, 1.05)} fill={c('brown', 0.9)} />{net(6, 62, c('black', 0.95), 11, 2.2, 5)}<path d={blob(122, 84, 27, 0.5, 4)} fill={mix('#5d7396', '#ffffff', 0.35)} opacity={0.85} filter={`url(#${id}b)`} /><path d={blob(72, 126, 22, 0.5, 7)} fill={c('black', 1)} />{Array.from({ length: 7 }, (_, i) => <path key={i} transform={`rotate(${120 + i * 12} 96 104)`} d="M96,38 v-14" stroke={c('black', 1)} strokeWidth={5} strokeLinecap="round" />)}{dots(9, 61, 1.6, 3, '#0d0808', 1, 50)}</>,
    cyst: () => <><circle cx={100} cy={100} r={72} fill={mix(t.base, '#fff2cf', 0.45)} filter={`url(#${id}b)`} />{trees([[30, 100, 0.6, 26, 1.8]])}<circle cx={100} cy={100} r={9} fill={c('yellow', 0.7)} /><circle cx={100} cy={100} r={5} fill="#1c1310" /></>,
    plain: () => <circle cx={100} cy={100} r={70} fill={c('skin', 1)} opacity={0.4} filter={`url(#${id}b)`} />,
    keloid: () => <><path d={blob(100, 100, 78, 0.25, 6)} fill={mix(c('violet', 0.35), '#ffffff', 0.12)} /><path d={blob(90, 86, 40, 0.3, 3)} fill="#fff" opacity={0.2} />{trees([[28, 120, -0.3, 30, 2.6], [170, 90, 2.9, 30, 2.4]])}</>,
    cnh: () => <><circle cx={100} cy={100} r={64} fill={c('red', 0.4)} />{Array.from({ length: 10 }, (_, i) => <ellipse key={i} cx={100} cy={62} rx={8} ry={18} transform={`rotate(${i * 36} 100 100)`} fill={i % 2 ? white : c('red', 0.6)} opacity={0.8} />)}<path d={blob(100, 100, 17, 0.4, 3)} fill="#a5702b" stroke="#5a3210" strokeWidth={2} /></>,
  };
  return (
    <svg viewBox="0 0 200 200" className={cn('mx-auto h-auto w-full max-w-[260px]', className)} role="img" aria-label={title}>
      <title>{title}</title>
      <defs><clipPath id={`${id}c`}><circle cx={100} cy={100} r={94} /></clipPath><filter id={`${id}b`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6" /></filter></defs>
      <circle cx={100} cy={100} r={99} fill="#15171c" />
      <g clipPath={`url(#${id}c)`}><rect width={200} height={200} fill={mix(t.base, '#ffffff', 0.12)} />{pic[f]()}</g>
      <g stroke="#fff" strokeWidth={1} opacity={0.7}>{Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${60 + i * 8},190 v${i % 5 === 0 ? -8 : -4}`} />)}</g>
    </svg>
  );
}

/* ───────────── 1. bump-bench ───────────── */
type Exam = 'press' | 'pinch' | 'move' | 'light' | 'scope';
interface Bump {
  id: string; name: string; who: string; mm: number; top: Lesion[]; f: Field; site?: 'scalp';
  /** side view: height, half width, depth of the lump (0 surface, 1 dermis, 2 fat), what it does */
  side: { h: number; w: number; deep: 0 | 1 | 2; stalk?: boolean; dip?: boolean; soft?: boolean; pore?: boolean };
  say: Record<Exam, string>; do: string; mimics: string[]; src: string[];
}
const N = (x: number, y: number, r: number, o: Partial<Lesion> = {}): Lesion => ({ k: 'nodule', x, y, r, irr: 0.08, seed: 3, ...o });
const BUMPS: Bump[] = [
  { id: 'sk', name: 'Seborrheic keratosis', who: 'Man, 66. A waxy spot on the back that catches on his shirt.', mm: 40, f: 'sk', top: [N(120, 74, 44, { k: 'plaque', hue: 'brown', s: 0.8, irr: 0.3, scale: 'greasy', aspect: 1.2 }), N(38, 34, 13, { k: 'plaque', hue: 'brown', s: 0.6, irr: 0.3, seed: 8, scale: 'greasy' })], side: { h: 12, w: 40, deep: 0 }, say: { press: 'Firm, warty, greasy. Bits flake off.', pinch: 'No dimple.', move: 'Slides with the skin: it sits on top of it.', light: 'No glow.', scope: 'Sharp edge, dark plugs (comedo-like openings), white dots (milia-like cysts), grooves.' }, do: 'Leave it. If it rubs: light freeze or curette. Dark skin pays with a pale mark. Send any that will not fit the pattern to pathology.', mimics: ['melanoma', 'bccpig', 'dpn'], src: ['kc-skderm', 'kc-aafpbenign'] },
  { id: 'dpn', name: 'Dermatosis papulosa nigra', who: 'Woman, 34, dark brown skin. Small dark bumps on both cheeks since her teens, like her mother.', mm: 30, f: 'dpn', top: scatter(14, 12, { x: 20, y: 12, w: 200, h: 110 }, 5, 10, 12).map((p) => N(p.x, p.y, p.r, { k: 'papule', hue: 'black', s: 0.75, seed: p.seed, irr: 0.15 })), side: { h: 9, w: 12, deep: 0 }, say: { press: 'Soft to firm, smooth.', pinch: 'No dimple.', move: 'Moves with the skin.', light: 'No glow.', scope: 'Like a small seborrheic keratosis: ridges and grooves, few plugs.' }, do: 'Harmless; best left. If removal is wanted, test one spot first: pigment change, scar and keloid are the price.', mimics: ['sk', 'mole', 'wart'], src: ['kc-dpn'] },
  { id: 'cherry', name: 'Cherry angioma', who: 'Woman, 52. A bright dot on the abdomen, one of many.', mm: 12, f: 'angioma', top: [N(120, 72, 34, { k: 'papule', hue: 'red', s: 1 })], side: { h: 14, w: 20, deep: 0, soft: true }, say: { press: 'Soft. Pales in part under firm pressure.', pinch: 'No dimple.', move: 'Moves with the skin.', light: 'Red glow at the rim only.', scope: 'Round red to violet lakes with pale walls. No other structure.' }, do: 'Nothing. Laser or light cautery if wanted. One that is black or bleeding and shows no lakes needs a biopsy.', mimics: ['pg', 'melanoma', 'bcc'], src: ['kc-aafpbenign'] },
  { id: 'df', name: 'Dermatofibroma', who: 'Woman, 38. A hard brown button on the shin for 3 years, after a bite.', mm: 22, f: 'df', top: [N(120, 74, 44, { k: 'macule', hue: 'brown', s: 0.45, soft: true }), N(120, 74, 30, { k: 'papule', hue: 'brown', s: 0.7 })], side: { h: 5, w: 26, deep: 1, dip: true }, say: { press: 'Hard as a button set in the skin.', pinch: 'The center sinks: the dimple sign.', move: 'Skin and lump move as one over the fat.', light: 'No glow.', scope: 'White center, fine brown network around it. A third show this classic pair.' }, do: 'Leave it. A scar replaces a dot. Biopsy when it passes 2 cm, keeps growing or lost its symmetry: think DFSP.', mimics: ['dfsp', 'mole', 'keloid'], src: ['kc-dfderm', 'kc-aafpbenign'] },
  { id: 'cyst', name: 'Epidermoid cyst', who: 'Man, 41. A round lump on the back that once let out white paste with a bad smell.', mm: 50, f: 'cyst', top: [N(120, 74, 48, { hue: 'skin', s: 1 }), { k: 'open', x: 122, y: 72, r: 5 }], side: { h: 18, w: 34, deep: 1, pore: true }, say: { press: 'Firm, smooth, gives like dough.', pinch: 'No dimple, but the skin is tied at the pore.', move: 'Slides over the fat, tethered at one point.', light: 'No glow: it holds keratin.', scope: 'A dark pore on a pale yellow dome.' }, do: 'Leave it or take the whole wall out when quiet. Drain only if it fluctuates; no routine antibiotic.', mimics: ['lipoma', 'abscess', 'df'], src: ['kc-cyst'] },
  { id: 'lipoma', name: 'Lipoma', who: 'Man, 49. A soft lump on the forearm, 4 cm, the same for years.', mm: 90, f: 'plain', top: [N(120, 74, 52, { hue: 'skin', s: 0.6, soft: true, aspect: 1.25 })], side: { h: 14, w: 52, deep: 2, soft: true }, say: { press: 'Soft, like dough; springs back.', pinch: 'Lobes slip away under the fingers.', move: 'Skin slides freely over it: it lies in the fat.', light: 'No clear glow.', scope: 'Normal skin.' }, do: 'Leave it. Image and biopsy if over 10 cm, in the thigh, deep to muscle or growing fast.', mimics: ['cyst', 'liposarcoma', 'neurofibroma'], src: ['kc-aafpbenign'] },
  { id: 'tag', name: 'Skin tag', who: 'Woman, 55, type 2 diabetes. Soft bits around the neck.', mm: 26, f: 'plain', top: [N(76, 60, 15, { k: 'papule', hue: 'skin', s: 1, aspect: 0.8 }), N(130, 82, 19, { k: 'papule', hue: 'brown', s: 0.5, aspect: 0.75 }), N(176, 44, 11, { k: 'papule', hue: 'skin', s: 1 })], side: { h: 22, w: 9, deep: 0, stalk: true, soft: true }, say: { press: 'Soft and floppy.', pinch: 'Lifts on a thin stalk.', move: 'Swings on its stalk.', light: 'No clear glow.', scope: 'Skin-colored lobes, nothing else.' }, do: 'Leave it, snip it or freeze it. Weight and glucose are worth a look.', mimics: ['neurofibroma', 'wart', 'mole'], src: ['kc-aafpbenign'] },
  { id: 'pg', name: 'Pyogenic granuloma', who: 'Boy, 9, brown skin. A bump on the finger grew in 3 weeks and soaks a bandage with blood.', mm: 18, f: 'pg', top: [N(120, 72, 32, { hue: 'red', s: 1 }), { k: 'crust', x: 130, y: 82, r: 9, hue: 'red', irr: 0.4 }], side: { h: 24, w: 15, deep: 0, stalk: true, soft: true }, say: { press: 'Soft, and it bleeds.', pinch: 'Narrow neck.', move: 'Moves with the skin.', light: 'Red throughout.', scope: 'Even red, a white collar, white rail lines.' }, do: 'Shave, burn the base, and always send it: melanoma without pigment looks the same.', mimics: ['amelanotic', 'cherry', 'wart'], src: ['kc-pgderm', 'kc-aafpbenign'] },
  { id: 'sebhyp', name: 'Sebaceous hyperplasia', who: 'Man, 63, kidney transplant. Yellow bumps on the forehead for years.', mm: 14, f: 'sebhyp', top: [N(84, 66, 24, { k: 'umbilicated', hue: 'yellow', s: 0.5 }), N(166, 88, 18, { k: 'umbilicated', hue: 'yellow', s: 0.45, seed: 9 })], side: { h: 8, w: 20, deep: 1, soft: true, pore: true }, say: { press: 'Soft; a bead of oil may come out of the dent.', pinch: 'Central dent stays.', move: 'Moves with the skin.', light: 'No glow.', scope: 'Yellow lobes round a pore. Vessels run between the lobes and stop short of the middle.' }, do: 'Leave it. Vessels that branch across the middle mean basal cell carcinoma: biopsy.', mimics: ['bcc', 'mollus', 'cyst'], src: ['kc-aafpbenign'] },
  { id: 'keloid', name: 'Keloid', who: 'Girl, 15, dark brown skin. Itchy lump on the earlobe that outgrew a piercing over 8 months.', mm: 40, f: 'keloid', top: [N(120, 74, 44, { k: 'keloid', aspect: 1.25 })], side: { h: 24, w: 32, deep: 1 }, say: { press: 'Hard, rubbery, tender.', pinch: 'No dimple.', move: 'Skin and lump are one.', light: 'No glow.', scope: 'Shiny, no pores, a few vessels.' }, do: 'Triamcinolone 10 to 40 mg/mL into it every 4 to 6 weeks. Never excision alone.', mimics: ['hts', 'dfsp', 'cyst'], src: ['kc-keloid09'] },
  { id: 'cnh', name: 'Chondrodermatitis of the ear', who: 'Woman, 71. A crusted bump on the rim of the ear. It hurts so much she cannot sleep on that side.', mm: 16, f: 'cnh', top: [N(120, 72, 28, { k: 'papule', hue: 'red', s: 0.5 }), { k: 'crust', x: 120, y: 72, r: 11 }], side: { h: 10, w: 16, deep: 1 }, say: { press: 'Exquisitely tender: the clue.', pinch: 'Firm.', move: 'Fixed to the cartilage.', light: 'No glow.', scope: 'Central crust with white and pink petals.' }, do: 'Take the pressure off: a pillow with a hole. Up to 87% settle. Biopsy if it does not: squamous cell carcinoma sits here too.', mimics: ['scc', 'ak', 'bcc'], src: ['kc-cnh'] },
  { id: 'bcc', name: 'Basal cell carcinoma', who: 'Woman, 68, light skin. A shiny bump beside the nose; it scabs, heals and scabs again.', mm: 16, f: 'bcc', top: [N(120, 72, 32, { k: 'pearly', hue: 'red', s: 0.35 }), { k: 'ulcer', x: 126, y: 78, r: 7, hue: 'red' }], side: { h: 9, w: 22, deep: 1 }, say: { press: 'Firm; the rim stays shiny when stretched.', pinch: 'No dimple.', move: 'Moves with the skin.', light: 'Pearly rim glows a little.', scope: 'Thick vessels that branch like a tree and cross the middle; a small ulcer.' }, do: 'Biopsy, then plan by site and type.', mimics: ['sebhyp', 'mole', 'cherry'], src: ['kc-bccderm', 'kc-aafpkc'] },
  { id: 'ka', name: 'Keratoacanthoma', who: 'Man, 74, light brown skin. A volcano on the forearm that rose in 5 weeks.', mm: 30, f: 'ka', top: [N(120, 72, 42, { hue: 'red', s: 0.5 }), { k: 'crust', x: 120, y: 70, r: 17, irr: 0.35 }], side: { h: 26, w: 30, deep: 1, pore: true }, say: { press: 'Firm with a horny plug.', pinch: 'No dimple.', move: 'Moves over the fat.', light: 'No glow.', scope: 'Central horn, a white zone, looped vessels around it.' }, do: 'Excise like a squamous cell carcinoma. Do not wait for it to melt away.', mimics: ['scc', 'cyst', 'wart'], src: ['kc-aafpbenign', 'kc-dnscope'] },
];
const NAMES: Record<string, string> = { ...Object.fromEntries(BUMPS.map((b) => [b.id, b.name])), melanoma: 'Melanoma', bccpig: 'Pigmented basal cell carcinoma', mole: 'Mole', wart: 'Wart', dfsp: 'Dermatofibrosarcoma', abscess: 'Abscess', liposarcoma: 'Liposarcoma', neurofibroma: 'Neurofibroma', amelanotic: 'Melanoma without pigment', mollus: 'Molluscum', hts: 'Hypertrophic scar', scc: 'Squamous cell carcinoma', ak: 'Actinic keratosis' };
const EXAMS: { v: Exam; l: string }[] = [{ v: 'press', l: 'Press' }, { v: 'pinch', l: 'Pinch' }, { v: 'move', l: 'Move it' }, { v: 'light', l: 'Shine a light' }, { v: 'scope', l: 'Dermatoscope' }];

function SideView({ b, exam }: { b: Bump; exam: Exam | null }) {
  const T = useTone(); const t = TONES[T]; const s = b.side; const lump = lesionColor(T, b.top[0]?.hue ?? 'skin', 0.75);
  const press = exam === 'press', pinch = exam === 'pinch', move = exam === 'move', light = exam === 'light';
  const h = press ? s.h * (s.soft ? 0.35 : 0.85) : pinch && s.dip ? -7 : s.h; const top = 62; const W2 = pinch ? s.w * 0.82 : s.w; const cx = 150;
  const skinShift = move && s.deep === 2 ? 14 : 0; const lumpShift = move && s.deep !== 2 ? 14 : 0; const hx = cx + (s.deep === 2 ? 0 : lumpShift);
  const surf = `M0,${top} L${hx - W2 * 1.5},${top} C${hx - W2 * 0.9},${top} ${hx - W2 * 0.9},${top - h} ${hx},${top - h} C${hx + W2 * 0.9},${top - h} ${hx + W2 * 0.9},${top} ${hx + W2 * 1.5},${top} L300,${top}`;
  const ly = s.deep === 0 ? top - Math.max(2, h) * 0.45 : s.deep === 1 ? top + 14 - Math.max(0, h) * 0.4 : top + 54;
  const label = `Side view. ${exam ? b.say[exam] : 'Choose an examination.'}`;
  return (
    <svg viewBox="0 0 300 150" className="h-auto w-full rounded-xl border" role="img" aria-label={label}>
      <title>{label}</title>
      <rect width={300} height={150} fill={mix('#f1c9cb', t.base, 0.25)} />
      <path d={`${surf} L300,0 L0,0 Z`} fill="hsl(var(--card))" />
      <rect y={104} width={300} height={46} fill="#f8e6b6" />{Array.from({ length: 15 }, (_, i) => <circle key={i} cx={i * 21 + 6} cy={120 + (i % 2) * 14} r={9} fill="#fdf3d4" stroke="#dfc27a" strokeWidth={0.7} />)}
      {s.stalk ? <><path d={`M${hx - 4},${top + 2} V${top - h * 0.5} M${hx + 4},${top + 2} V${top - h * 0.5}`} stroke={lump} strokeWidth={3} /><ellipse cx={hx + (move ? 6 : 0)} cy={top - h * 0.7} rx={W2 * 1.1} ry={Math.max(4, h * 0.5)} fill={lump} stroke={t.line} /></>
        : <ellipse cx={cx + lumpShift} cy={ly} rx={W2 * (press && s.soft ? 1.15 : 1)} ry={s.deep === 0 ? Math.max(4, Math.abs(h) * 0.5) : s.deep === 1 ? 20 : 18} fill={s.deep === 2 ? '#f3d27a' : s.pore ? mix('#f8ecc8', lump, 0.25) : lump} stroke={mix(t.line, '#000000', 0.2)} strokeWidth={1.2} opacity={light ? 0.75 : 0.95} />}
      <path d={surf} fill="none" stroke={t.base} strokeWidth={7} transform={`translate(${skinShift} 3)`} /><path d={surf} fill="none" stroke={t.line} strokeWidth={1.2} transform={`translate(${skinShift} 0)`} />
      {s.pore && <path d={`M${hx + skinShift},${top - h - 1} v14`} stroke="#1c1310" strokeWidth={3} />}
      <g className="text-foreground" stroke="currentColor" fill="currentColor" strokeWidth={2}>
        {press && <path d={`M${hx},${top - s.h - 34} v22 m-5,-6 l5,7 l5,-7`} fill="none" />}
        {pinch && <><path d={`M${hx - W2 * 1.5 - 34},${top - 10} h26 m-7,-5 l8,5 l-8,5`} fill="none" /><path d={`M${hx + W2 * 1.5 + 34},${top - 10} h-26 m7,-5 l-8,5 l8,5`} fill="none" /></>}
        {move && <path d={`M${cx - 26},14 h52 m-8,-5 l9,5 l-9,5`} fill="none" />}
      </g>
      {light && <g><path d={`M20,${ly} L${cx - W2},${ly - 16} V${ly + 16} Z`} fill="#ffd84a" opacity={0.5} /><rect x={4} y={ly - 5} width={18} height={10} rx={2} fill="#444" /></g>}
      <g className="text-foreground" fontSize={9} fill="currentColor"><text x={6} y={top + 26} fill="#5a2a2e">dermis</text><text x={6} y={146} fill="#5a3e12">fat</text></g>
    </svg>
  );
}
function BumpBench() {
  const [round, setRound] = useState(0); const [seen, setSeen] = useState<Exam[]>([]); const [exam, setExam] = useState<Exam | null>(null); const [pick, setPick] = useState<string | null>(null); const [score, setScore] = useState({ right: 0, all: 0, exams: 0 });
  const order = useMemo(() => { const deck = Math.floor(round / BUMPS.length); const R = rng(deck * 97 + 5); return BUMPS.map((b, i) => ({ i, k: deck === 0 && b.id === 'df' ? -1 : R() })).sort((a, b) => a.k - b.k).map((x) => x.i); }, [round]);
  const b = BUMPS[order[round % BUMPS.length] ?? 0];
  const choices = useMemo(() => { const R = rng(round * 31 + 3); return [b.id, ...b.mimics].map((id) => ({ id, k: R() })).sort((x, y) => x.k - y.k).map((x) => x.id); }, [b, round]);
  const go = (v: Exam) => { setExam(v); if (!seen.includes(v)) setSeen([...seen, v]); };
  const answer = (id: string) => { if (pick) return; setPick(id); setScore({ right: score.right + (id === b.id ? 1 : 0), all: score.all + 1, exams: score.exams + seen.length }); };
  return (
    <Frame id="bump-bench" title="The bump bench" sub="Press, pinch, move, light up and look through the dermatoscope. Then name it. New bumps without end." src={['kc-aafpbenign', 'kc-dfderm', 'kc-pgderm', 'kc-skderm']}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm"><span className="font-medium">{b.who}</span><span className="text-xs text-muted-foreground">{score.right} of {score.all} right{score.all > 0 && `, ${(score.exams / score.all).toFixed(1)} exams each`}</span></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <SkinPatch lesions={b.top} mm={b.mm} title={`Close-up: ${b.who}`} w={240} h={150} />
        {exam === 'scope' ? <Scope f={b.f} title={`Through the dermatoscope: ${b.say.scope}`} className="max-w-[190px]" /> : <SideView b={b} exam={exam} />}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Examinations">{EXAMS.map((e) => <button key={e.v} type="button" aria-pressed={exam === e.v} onClick={() => go(e.v)} className={cn('rounded-xl border px-3 py-1.5 text-sm font-medium transition hover:border-primary', exam === e.v && 'border-primary bg-primary/10', seen.includes(e.v) && 'border-emerald-500/60')}>{e.l}</button>)}</div>
      <ul className="mt-2 space-y-0.5 text-sm" aria-live="polite">{seen.map((e) => <li key={e}><b>{EXAMS.find((x) => x.v === e)?.l}:</b> {b.say[e]}</li>)}{seen.length === 0 && <li className="text-muted-foreground">Examine first. A good examiner names most bumps in two moves.</li>}</ul>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">{choices.map((id) => <button key={id} type="button" disabled={!!pick} onClick={() => answer(id)} className={cn('rounded-xl border p-2 text-left text-sm font-medium transition hover:border-primary', pick && id === b.id && 'ring-2 ring-emerald-500', pick === id && id !== b.id && 'ring-2 ring-rose-500')}>{NAMES[id] ?? id}</button>)}</div>
      {pick && <div className="mt-3 space-y-2"><Verdict tone={pick === b.id ? 'ok' : 'warn'} title={`${pick === b.id ? 'Right' : 'It is'}: ${b.name}`}><p>{b.say.scope}</p><p className="mt-1"><b>Do:</b> {b.do}</p></Verdict><div className="flex items-center justify-between gap-2"><Cite ids={b.src} /><Button onClick={() => { setRound(round + 1); setPick(null); setSeen([]); setExam(null); }}>Next bump</Button></div></div>}
      <ToneBar className="mt-3" />
    </Frame>
  );
}

/* ───────────── 2. keloid-plan ───────────── */
const K0: KIn = { site: 'earlobe', cm: 2, age: 15, dark: true, months: 8, spread: true, failed: false };
function KeloidPlan() {
  const [k, setK] = useState<KIn>(K0); const [ml, setMl] = useState(0.4); const [conc, setConc] = useState(20); const set = (p: Partial<KIn>) => setK({ ...k, ...p }); const p = keloidPlan(k);
  const r = 14 + k.cm * 6;
  return (
    <Frame id="keloid-plan" title="Keloid planner" sub="Site, size, age and tone in; steroid strength, combination and relapse rates out." src={['kc-keloid09', 'kc-keloid24', 'kc-keloid26', 'kc-tacfu', 'kc-keloidrt']}>
      <Presets items={[{ l: 'Earlobe, girl 15', v: K0 }, { l: 'Chest, man 28', v: { site: 'chest', cm: 5, age: 28, dark: true, months: 30, spread: true, failed: true } }, { l: 'Burn scar, boy 6', v: { site: 'limb', cm: 4, age: 6, dark: false, months: 2, spread: false, failed: false } }] satisfies { l: string; v: KIn }[]} onPick={setK} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Segmented<KSite> label="Where" value={k.site} onChange={(site) => set({ site })} options={[{ v: 'earlobe', l: 'Earlobe' }, { v: 'chest', l: 'Chest' }, { v: 'shoulder', l: 'Shoulder' }, { v: 'jaw', l: 'Jaw' }, { v: 'limb', l: 'Limb' }]} />
          <Slider label="Longest width" value={k.cm} min={0.5} max={10} step={0.5} unit=" cm" onChange={(cm) => set({ cm })} />
          <Slider label="Age" value={k.age} min={2} max={80} unit=" years" onChange={(age) => set({ age })} />
          <Slider label="Months since the wound" value={k.months} min={1} max={60} onChange={(months) => set({ months })} />
          <Toggle label="Grown past the edge of the wound" hint="This, not the size, makes it a keloid" on={k.spread} onChange={(spread) => set({ spread })} />
          <Toggle label="Brown or dark skin" on={k.dark} onChange={(dark) => set({ dark })} />
          <Toggle label="Steroid injections failed" on={k.failed} onChange={(failed) => set({ failed })} />
        </div>
        <div className="space-y-3">
          <SkinPatch title={`${p.name}, ${k.cm} cm. The dashed line is the first wound.`} mm={120} lesions={[k.spread ? { k: 'keloid', x: 120, y: 74, r: Math.min(62, r), aspect: 1.3, seed: 4, irr: 0.2 } : { k: 'plaque', x: 120, y: 74, r: Math.min(46, r * 0.8), aspect: 1.5, hue: 'red', s: 0.5, irr: 0.05 }]}><ellipse cx={120} cy={74} rx={k.spread ? Math.min(40, r * 0.7) : Math.min(72, r * 1.25)} ry={k.spread ? Math.min(24, r * 0.4) : Math.min(50, r * 0.86)} fill="none" stroke="#fff" strokeDasharray="4 3" strokeWidth={1.5} /></SkinPatch>
          <Verdict tone={k.spread ? 'warn' : 'info'} title={`${p.name}, ${p.tension} tension`}>{k.spread ? k.months < 3 ? 'It already crosses the wound edge. Keloids usually show at 3 months or later: look again at the history.' : 'It crossed the wound edge and will not shrink by itself.' : 'It stays inside the wound. This kind starts within a month and can settle alone.'}</Verdict>
        </div>
      </div>
      <ol className="mt-3 space-y-2">{p.steps.map((s, i) => <li key={s.title} className="rounded-xl bg-muted/60 p-2.5 text-sm"><b>{i + 1}. {s.title}.</b> {s.body} <Cite ids={s.src} /></li>)}</ol>
      <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-sm"><b>Avoid</b><Bullets items={p.avoid} /></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><Slider label="Volume in the syringe" value={ml} min={0.1} max={2} step={0.1} unit=" mL" onChange={setMl} /><Slider label="Triamcinolone" value={conc} min={10} max={40} step={5} unit=" mg/mL" onChange={setConc} /><Stat label="Dose given" value={`${tacMg(ml, conc)} mg`} /></div>
      <h4 className="mt-4 text-sm font-semibold">How often a keloid returns after it is cut out</h4>
      <Plot w={360} h={170} x={[0, 100]} y={[0, 5]} xTicks={[0, 25, 50, 75, 100]} xLabel="percent that return (range across reviews)" title="Keloid recurrence after excision by second treatment" pad={{ l: 126, r: 12, t: 8, b: 34 }}>{(sx, sy) => KELOID_REC.map((q, i) => <g key={q.name}><rect x={sx(q.lo)} width={Math.max(4, sx(q.hi) - sx(q.lo))} y={sy(5 - i) + 6} height={12} rx={4} fill={i === 0 ? RED : i === 3 ? GREEN : BLUE} /><text x={120} y={sy(5 - i) + 16} textAnchor="end" fontSize={10} fill="currentColor">{q.name}</text></g>)}</Plot>
      <p className="text-xs text-muted-foreground">Different studies, sites and follow-up: compare the size of the gap, not the decimals. Site tension predicted relapse better than radiation dose.</p>
      <ToneBar className="mt-3" />
    </Frame>
  );
}

/* ───────────── 3. sk-or-worse ───────────── */
type Bin = 'sk' | 'benign' | 'cut';
const FIELDS: { f: Field; who: string; bin: Bin; why: string; name: string }[] = [
  { f: 'sk', who: 'Man, 70. Waxy brown plaque on the back.', bin: 'sk', name: 'Seborrheic keratosis', why: 'Sharp edge, dark plugs, white dots and grooves. In 203 lesions, plugs showed in 144 and white dots in 135.' },
  { f: 'melanoma', who: 'Woman, 58. "Another age spot" on the calf, darker this year.', bin: 'cut', name: 'Melanoma', why: 'Two halves that do not match, a coarse uneven net, a blue-white veil and streaks at one side. No plugs, no white dots.' },
  { f: 'bccpig', who: 'Man, 61, dark brown skin. A black shiny bump on the cheek.', bin: 'cut', name: 'Pigmented basal cell carcinoma', why: 'Blue-gray egg shapes and leaf shapes, no net. More than half of basal cell carcinomas in Black patients carry pigment.' },
  { f: 'df', who: 'Woman, 33. Hard button on the thigh.', bin: 'benign', name: 'Dermatofibroma', why: 'White scar-like center with a fine even net around it. Pinch it: it dimples.' },
  { f: 'sebhyp', who: 'Man, 59. Yellow bump on the forehead.', bin: 'benign', name: 'Sebaceous hyperplasia', why: 'Yellow lobes round a pore; vessels stay between lobes and never cross the middle.' },
  { f: 'bcc', who: 'Woman, 64. Shiny bump on the forehead.', bin: 'cut', name: 'Basal cell carcinoma', why: 'Vessels branch from thick to thin and cross the middle, and there is an ulcer.' },
  { f: 'bowen', who: 'Woman, 72. Scaly flat plaque on the shin for 2 years.', bin: 'cut', name: 'Squamous cell carcinoma in situ (Bowen)', why: 'Coiled vessels in clusters under scale: 89% sensitive, 98% specific in one series.' },
  { f: 'angioma', who: 'Man, 47. Dark dot on the chest, worried about melanoma.', bin: 'benign', name: 'Cherry angioma', why: 'Only red and violet lakes with pale walls. A clot turns one lake black.' },
  { f: 'scc', who: 'Man, 77, transplant. Crusted lump on the scalp.', bin: 'cut', name: 'Invasive squamous cell carcinoma', why: 'White circles round the follicles, white areas, keratin and blood spots.' },
  { f: 'dpn', who: 'Woman, 29, very dark skin. Many small bumps on the cheeks.', bin: 'sk', name: 'Dermatosis papulosa nigra', why: 'A small seborrheic keratosis by structure. Leave them.' },
  { f: 'ak', who: 'Man, 69. Rough patch on the bald scalp.', bin: 'cut', name: 'Actinic keratosis', why: 'Strawberry look: pink net between pale-ringed yellow pores. Not cancer yet, but it needs treatment, and a biopsy if thick, tender or growing.' },
  { f: 'pg', who: 'Teenager, 14. Bleeding red bump on the lip.', bin: 'cut', name: 'Pyogenic granuloma', why: 'Benign, but only pathology can say so: the red area with a white collar fits, and melanoma without pigment can copy it.' },
];
const BINS: { id: Bin; l: string; h: string }[] = [{ id: 'sk', l: 'Seborrheic keratosis', h: 'leave it' }, { id: 'benign', l: 'Another benign bump', h: 'leave it' }, { id: 'cut', l: 'Treat or biopsy', h: 'do not leave it' }];
function SkOrWorse() {
  const [i, setI] = useState(0); const [pick, setPick] = useState<Bin | null>(null); const [ok, setOk] = useState(0); const it = FIELDS[i % FIELDS.length]; const tot = i + (pick ? 1 : 0);
  return (
    <Frame id="sk-or-worse" title="Waxy spot or worse?" sub="Twelve dermatoscope fields. Decide: leave it, or do not leave it." src={['kc-skderm', 'kc-dfderm', 'kc-bowenderm', 'kc-bccderm', 'kc-dnscope']}>
      <div className="mb-2 flex justify-between text-xs text-muted-foreground"><span>Field {(i % FIELDS.length) + 1} of {FIELDS.length}</span><span>{ok} of {tot} right</span></div>
      <div className="grid items-center gap-4 sm:grid-cols-2">
        <Scope f={it.f} title={`Dermatoscope field. ${it.who}`} />
        <div className="space-y-2"><p className="font-medium">{it.who}</p>
          {BINS.map((b) => <button key={b.id} type="button" disabled={!!pick} onClick={() => { if (pick) return; setPick(b.id); if (b.id === it.bin) setOk(ok + 1); }} className={cn('block w-full rounded-xl border p-2.5 text-left text-sm transition hover:border-primary', pick && b.id === it.bin && 'ring-2 ring-emerald-500', pick === b.id && b.id !== it.bin && 'ring-2 ring-rose-500')}><b>{b.l}</b> <span className="text-muted-foreground">({b.h})</span></button>)}</div>
      </div>
      {pick && <div className="mt-3"><Verdict tone={pick === it.bin ? 'ok' : it.bin === 'cut' ? 'stop' : 'warn'} title={it.name}>{it.why}</Verdict><div className="mt-2 flex justify-end"><Button onClick={() => { setI(i + 1); setPick(null); }}>Next field</Button></div></div>}
      <p className="mt-3 text-xs text-muted-foreground">Rule: two or more seborrheic features and nothing else means leave it. One odd structure outvotes them all.</p>
      <ToneBar className="mt-2" />
    </Frame>
  );
}

/* ───────────── 4. scc-stage ───────────── */
const SCC0: SccIn = { cm: 2.4, depthMm: 5, beyondFat: false, grade: 'moderate', nerve: 'none', bone: 'none', site: 'head', suppressed: false, recurrent: false, fuzzy: false, scar: false, fast: false, symptoms: false, desmo: false, lvi: false };
const SCC_CASES: { l: string; v: SccIn }[] = [
  { l: 'Small, forearm', v: { ...SCC0, cm: 1.1, depthMm: 2, grade: 'well', site: 'trunk' } },
  { l: 'Ear, farmer', v: SCC0 },
  { l: 'Scalp, transplant', v: { ...SCC0, cm: 3.2, depthMm: 8, grade: 'poor', nerve: 'large', suppressed: true, fast: true } },
  { l: 'Old burn scar, leg', v: { ...SCC0, cm: 4.5, depthMm: 9, beyondFat: true, grade: 'moderate', site: 'special', scar: true } },
];
function SccCut({ s }: { s: SccIn }) {
  const T = useTone(); const t = TONES[T]; const half = clamp(s.cm, 0.2, 8) * 19; const cx = 170;
  const deep = s.bone !== 'none' ? (s.bone === 'minor' ? 163 : 178) : s.beyondFat ? Math.max(134, 34 + s.depthMm * 9) : Math.min(120, 34 + s.depthMm * 9); const floor = Math.min(188, deep);
  const nests = scatter(s.grade === 'poor' ? 26 : 12, 5, { x: cx - half * 0.7, y: 40, w: Math.max(10, half * 1.4), h: Math.max(10, floor - 50) }, 3, 6, 1);
  const label = `Cross-section: tumor ${s.cm} cm wide and ${s.depthMm} mm deep`;
  return (
    <svg viewBox="0 -12 340 212" className="h-auto w-full rounded-xl border" role="img" aria-label={label}>
      <title>{label}</title>
      <rect y={-12} width={340} height={212} fill="hsl(var(--card))" /><rect y={28} width={340} height={7} fill={t.base} /><rect y={35} width={340} height={22} fill="#f1c9cb" /><rect y={57} width={340} height={70} fill="#f8e6b6" />
      {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={(i % 17) * 21 + (i > 16 ? 14 : 4)} cy={i > 16 ? 108 : 78} r={12} fill="#fdf3d4" stroke="#dfc27a" strokeWidth={0.7} />)}
      <rect y={127} width={340} height={30} fill="#b9565b" /><path d="M0,127 h340" stroke="#fff" strokeWidth={2} />{[134, 141, 148].map((y) => <path key={y} d={`M0,${y} h340`} stroke="#8f3b41" strokeWidth={0.8} />)}
      <rect y={157} width={340} height={43} fill="#efe6d2" /><path d="M0,159 h340" stroke="#c9b98f" strokeWidth={5} />
      <path d={`M${cx - half},30 Q${cx - half * 0.6},${14} ${cx},${12} T${cx + half},30 C${cx + half * 1.02},${30 + (floor - 30) * 0.5} ${cx + half * 0.5},${floor} ${cx},${floor} S${cx - half * 1.02},${30 + (floor - 30) * 0.5} ${cx - half},30Z`} fill={s.grade === 'poor' ? '#7b4a86' : s.grade === 'moderate' ? '#a5688f' : '#c4839b'} opacity={0.88} stroke={s.fuzzy ? 'none' : '#5b2a58'} strokeWidth={1.4} strokeDasharray={s.desmo ? '4 3' : undefined} />
      {nests.map((p) => s.grade === 'poor' ? <circle key={p.seed} cx={p.x} cy={p.y} r={2.4} fill="#351a45" /> : <g key={p.seed}><circle cx={p.x} cy={p.y} r={p.r} fill="#f0b7b0" /><circle cx={p.x} cy={p.y} r={p.r * 0.5} fill="#e58a7d" /></g>)}
      {s.nerve !== 'none' && <g><path d={`M8,${s.nerve === 'large' ? 100 : 48} C90,${s.nerve === 'large' ? 90 : 44} 120,${s.nerve === 'large' ? 112 : 54} ${cx + 10},${s.nerve === 'large' ? 98 : 50}`} fill="none" stroke="#f0c93f" strokeWidth={s.nerve === 'large' ? 10 : 4} strokeLinecap="round" /><path d={`M60,${s.nerve === 'large' ? 95 : 46} C100,${s.nerve === 'large' ? 94 : 46} 120,${s.nerve === 'large' ? 112 : 54} ${cx},${s.nerve === 'large' ? 99 : 50}`} fill="none" stroke="#5b2a58" strokeWidth={s.nerve === 'large' ? 4 : 1.6} strokeDasharray="6 4" /></g>}
      {s.lvi && <g><ellipse cx={cx + half * 0.5 + 24} cy={88} rx={13} ry={8} fill="#f6b4b0" stroke="#b3383c" strokeWidth={2} /><circle cx={cx + half * 0.5 + 24} cy={88} r={4} fill="#5b2a58" /></g>}
      <g fontSize={9} fill="#33231c"><text x={4} y={50}>dermis</text><text x={4} y={72}>fat</text><text x={4} y={145} fill="#fff">muscle</text><text x={4} y={178}>bone</text></g>
      <g stroke="currentColor" className="text-foreground"><path d={`M${cx - half},3 v4 h${half * 2} v-4`} fill="none" /><text x={cx} y={-1} textAnchor="middle" fontSize={9} fill="currentColor" stroke="none">{`${s.cm} cm`}</text></g>
    </svg>
  );
}
function Rates({ r, max = 100 }: { r: [number, number, number] | null; max?: number }) {
  if (!r) return <p className="text-xs text-muted-foreground">Too few such tumors in the cohort to give a rate.</p>;
  return <div className="space-y-1">{(['Comes back in place', 'Reaches a node', 'Dies of it'] as const).map((l, i) => <div key={l} className="text-xs"><div className="flex justify-between"><span>{l}</span><b className="tabular-nums">{r[i]}%</b></div><div className="h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full" style={{ width: `${Math.min(100, (r[i] / max) * 100)}%`, background: [AMBER, VIOLET, RED][i] }} /></div></div>)}</div>;
}
function SccStage() {
  const [s, setS] = useState<SccIn>(SCC0); const set = (p: Partial<SccIn>) => setS({ ...s, ...p });
  const B = bwh(s), A = ajcc8(s), G = nccn(s); const f = bwhFactors(s); const tone = G.g === 'low' ? 'ok' : G.g === 'high' ? 'warn' : 'stop';
  return (
    <Frame id="scc-stage" title="Stage this squamous cell carcinoma" sub="Build the tumor. Three systems read it side by side, with what happened to people like this." src={['kc-ruiz', 'kc-nccnval', 'kc-aadscc', 'kc-brodland']}>
      <Presets items={SCC_CASES} onPick={setS} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <SccCut s={s} />
          <Slider label="Width" value={s.cm} min={0.3} max={8} step={0.1} unit=" cm" onChange={(cm) => set({ cm })} />
          <Slider label="Depth" value={s.depthMm} min={0.5} max={15} step={0.5} unit=" mm" onChange={(depthMm) => set({ depthMm })} />
          <Segmented<SccIn['grade']> label="Differentiation" value={s.grade} onChange={(grade) => set({ grade })} options={[{ v: 'well', l: 'Well' }, { v: 'moderate', l: 'Moderate' }, { v: 'poor', l: 'Poor' }]} />
          <Segmented<SccIn['nerve']> label="Nerve" value={s.nerve} onChange={(nerve) => set({ nerve })} options={[{ v: 'none', l: 'None' }, { v: 'small', l: 'Under 0.1 mm' }, { v: 'large', l: '0.1 mm or more' }]} />
          <Segmented<SccIn['bone']> label="Bone" value={s.bone} onChange={(bone) => set({ bone })} options={[{ v: 'none', l: 'None' }, { v: 'minor', l: 'Eroded' }, { v: 'marrow', l: 'Marrow' }, { v: 'skull', l: 'Skull base' }]} />
        </div>
        <div className="space-y-2">
          <Segmented<SccIn['site']> label="Site" value={s.site} onChange={(site) => set({ site })} options={[{ v: 'trunk', l: 'Trunk, limb' }, { v: 'head', l: 'Head, neck' }, { v: 'special', l: 'Hand, foot, shin, anogenital' }]} />
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {([['beyondFat', 'Beyond the fat'], ['suppressed', 'Immune suppressed'], ['scar', 'Old scar or radiation'], ['recurrent', 'Came back'], ['fuzzy', 'Edge hard to see'], ['fast', 'Growing fast'], ['symptoms', 'Numb, tingling, weak'], ['desmo', 'Desmoplastic'], ['lvi', 'In a vessel']] as [keyof SccIn, string][]).map(([k, l]) => <Toggle key={k} label={l} on={Boolean(s[k])} onChange={(v) => set({ [k]: v })} />)}
          </div>
        </div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-3" aria-live="polite">
        <div className="rounded-xl border p-3"><div className="text-xs text-muted-foreground">Brigham and Women's</div><div className="text-2xl font-bold">{B}</div><p className="mb-2 text-xs">{s.bone !== 'none' ? 'Bone puts it at T3.' : f.length ? `${f.length} of 4 factors: ${f.join('; ')}.` : 'None of the 4 factors.'}</p><Rates r={BWH_RATE[B]} /><p className="mt-1 text-[11px] text-muted-foreground">10-year rates{B === 'T3' ? ', from 5 tumors' : ''}</p></div>
        <div className="rounded-xl border p-3"><div className="text-xs text-muted-foreground">AJCC 8 (head and neck)</div><div className="text-2xl font-bold">{s.site === 'head' ? A.t : 'Not used'}</div>{s.site === 'head' ? <><p className="mb-2 text-xs">{A.why}.</p><Rates r={AJCC_RATE[A.t]} /><p className="mt-1 text-[11px] text-muted-foreground">10-year rates{A.t === 'T4b' ? ', from 2 tumors' : ''}</p></> : <p className="text-xs">The eighth edition stages head and neck tumors only. Use Brigham and NCCN here.</p>}</div>
        <div className="rounded-xl border p-3"><div className="text-xs text-muted-foreground">NCCN risk group</div><div className="text-2xl font-bold capitalize">{G.g}</div><p className="mb-2 text-xs">{G.why.join('; ')}.</p><Rates r={NCCN_RATE[G.g]} max={20} /><p className="mt-1 text-[11px] text-muted-foreground">5-year rates, 10,196 tumors; bars run to 20%</p></div>
      </div>
      <div className="mt-3"><Verdict tone={tone} title={G.g === 'low' ? `Excise with ${sccMargin(s)} mm (range 4 to 6 mm)` : G.g === 'high' ? 'Mohs, or excision with every edge read before closing' : 'Mohs or full edge check, nodes imaged, tumor board'}>
        {G.g === 'low' ? 'Into the mid fat, with pathology of the edge. Curettage is an option away from hair. No cream: topical drugs are not for invasive tumor.' : G.g === 'high' ? 'If plain excision is all you have, take at least 6 mm and wait with flaps until the edge is read. Feel the nodes.' : 'Radiation after surgery for large nerves or nodes. Adjuvant cemiplimab after surgery and radiation when relapse risk is high (FDA, October 2025). If surgery would maim, ask about cemiplimab or cosibelimab.'}
        <p className="mt-1"><b>Follow-up:</b> skin and node check at least once a year for everyone{G.g === 'low' ? '.' : ', more often in the first two years.'}{s.suppressed ? ' Transplant recipients with carcinoma: every 1 to 6 months by number and risk; ask the transplant team about less immune suppression.' : ''}</p>
      </Verdict></div>
      {G.g !== 'low' && (B === 'T1' || B === 'T2a') && <p className="mt-2 text-sm text-muted-foreground">Why they disagree: NCCN counts site, host and history. Brigham counts only four things in the tumor. NCCN chooses the operation; Brigham predicts nodes better.</p>}
    </Frame>
  );
}

/* ───────────── 5. ak-field ───────────── */
const AK_SPOTS = scatter(9, 14, { x: 22, y: 16, w: 196, h: 104 }, 7, 13, 6);
const AK_BUDS = scatter(12, 41, { x: 14, y: 12, w: 212, h: 114 }, 4, 8, 4);
function AkField() {
  const [id, setId] = useState<AkId>('fu'); const [day, setDay] = useState(14); const [n, setN] = useState(12); const a = AK.find((x) => x.id === id) ?? AK[0]; const max = a.healed + 14; const d = Math.min(day, max); const k = akReaction(id, d); const field = id !== 'cryo';
  const done = d >= a.healed; const keep = Math.round((AK_SPOTS.length * (100 - a.pct)) / 100);
  const lesions: Lesion[] = [
    ...(field && k > 0.05 ? [{ k: 'macule', x: 120, y: 70, r: 66, aspect: 1.65, hue: 'red', s: 0.25 + k * 0.6, soft: true, irr: 0.12, seed: 2 } as Lesion] : []),
    ...(field && k > 0.2 ? AK_BUDS.map((p): Lesion => ({ k: k > 0.6 ? 'erosion' : 'macule', x: p.x, y: p.y, r: p.r * (0.5 + k * 0.6), hue: 'red', s: 0.8, irr: 0.4, seed: p.seed })) : []),
    ...AK_SPOTS.filter((_, i) => !done || i < keep).map((p): Lesion => k > 0.55 ? { k: 'crust', x: p.x, y: p.y, r: p.r * (0.7 + k * 0.5), hue: 'red', irr: 0.4, seed: p.seed } : { k: 'plaque', x: p.x, y: p.y, r: p.r * (done ? 0.7 : 1), hue: 'red', s: 0.35 + k * 0.4, irr: 0.35, seed: p.seed, scale: 'keratotic' }),
  ];
  return (
    <Frame id="ak-field" title="Treat the field, live through it" sub="Choose a treatment, move the day, and see what the patient sees in the mirror." src={['kc-jansen', 'kc-calcfu', 'kc-tirb', 'kc-aadak']}>
      <div className="flex flex-wrap gap-1.5">{AK.map((x) => <button key={x.id} type="button" aria-pressed={id === x.id} onClick={() => { setId(x.id); setDay(Math.min(day, x.healed + 14)); }} className={cn('rounded-xl border px-2.5 py-1.5 text-xs font-medium transition hover:border-primary sm:text-sm', id === x.id && 'border-primary bg-primary/10')}>{x.name}</button>)}</div>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <SkinPatch lesions={lesions} site="skin" mm={100} title={`${a.name}, day ${d}: reaction ${Math.round(k * 100)} of 100`} w={240} h={150} />
          <Slider label="Day" value={d} min={0} max={max} onChange={setDay} hint={d <= a.days ? 'On treatment' : done ? 'Healed' : 'Treatment over, still healing'} />
          <ToneBar />
        </div>
        <div className="space-y-3">
          <Plot w={360} h={170} x={[0, max]} y={[0, 1]} xLabel="day" yLabel="skin reaction" xTicks={[0, Math.round(max / 2), max]} title={`Reaction over time with ${a.name}`}>{(sx, sy) => <><rect x={sx(0)} y={sy(1)} width={Math.max(2, sx(a.days) - sx(0))} height={sy(0) - sy(1)} fill={BLUE} opacity={0.15} /><path d={pathOf(a.curve.map(([x, y]) => [x, y] as [number, number]), sx, sy)} fill="none" stroke={RED} strokeWidth={2.5} /><circle cx={sx(d)} cy={sy(k)} r={5} fill={RED} stroke="#fff" /></>}</Plot>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm"><dt className="text-muted-foreground">How</dt><dd>{a.how}</dd><dt className="text-muted-foreground">Area</dt><dd>{a.area}</dd><dt className="text-muted-foreground">Result</dt><dd>{a.result} <Cite ids={a.src} /></dd><dt className="text-muted-foreground">Watch</dt><dd>{a.watch}</dd></dl>
        </div>
      </div>
      <div className="mt-3 space-y-1">{AK.map((x) => <button key={x.id} type="button" onClick={() => { setId(x.id); setDay(Math.min(day, x.healed + 14)); }} className="grid w-full grid-cols-[8.5rem_1fr_3rem] items-center gap-2 text-left text-xs"><span className={cn('truncate', x.id === id && 'font-semibold')}>{x.name}</span><span className="h-3 rounded-full bg-muted"><span className="block h-3 rounded-full" style={{ width: `${x.pct}%`, background: x.id === id ? 'hsl(var(--primary))' : 'hsl(220 9% 62%)' }} /></span><span className="tabular-nums">{x.pct}%</span></button>)}<p className="text-xs text-muted-foreground">{`Selected bar counts: ${a.pctOf}. Only fluorouracil, imiquimod and photodynamic therapy ran against each other in one trial; the others used other yardsticks.`}</p></div>
      <div className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_auto_auto]"><Slider label="Spots on this scalp" value={n} min={1} max={60} onChange={setN} /><Stat label="Any turns to carcinoma, 1 year" value={`${akFieldRisk(n, 1)}%`} /><Stat label="4 years" value={`${akFieldRisk(n, 4)}%`} /></div>
      <p className="mt-1 text-xs text-muted-foreground">{`1 − (1 − risk per spot)^spots, with 0.60% at 1 year and 2.57% at 4 years from the VA cohort: older men who had already had skin cancer. Others run lower risks. The skin reaction is a teaching curve between the treatment days and healing.`}</p>
    </Frame>
  );
}

/* ───────────── 6. prevention-odds ───────────── */
const SHIELDS: { v: Shield; l: string; how: string; src: string[] }[] = [
  { v: 'sunscreen', l: 'Daily sunscreen', how: 'SPF 15 or more to head, neck, arms and hands every morning', src: ['kc-nambour'] },
  { v: 'nicotinamide', l: 'Nicotinamide', how: '500 mg twice a day', src: ['kc-ontrac', 'kc-ontrans', 'kc-niava', 'kc-4py'] },
  { v: 'acitretin', l: 'Acitretin', how: '30 mg a day; never in anyone who may become pregnant', src: ['kc-acit'] },
];
function PreventionOdds() {
  const [d, setD] = useState<Shield>('nicotinamide'); const [host, setHost] = useState<Host>('usual'); const [scc, setScc] = useState(2); const [bcc, setBcc] = useState(2);
  const S = shieldEffect(d, host, 'scc'), B = shieldEffect(d, host, 'bcc'); const m = SHIELDS.find((x) => x.v === d) ?? SHIELDS[0]; const save = avoided(scc, S.rr) + avoided(bcc, B.rr); const total = scc + bcc;
  const row = (l: string, n: number, e: typeof S) => <div className="rounded-xl border p-3" key={l}><div className="flex items-baseline justify-between text-sm"><b>{l}</b><span className="tabular-nums">{n} a year to {(n * e.rr).toFixed(1)}</span></div>
    <svg viewBox="0 0 300 46" className="mt-1 h-auto w-full" role="img" aria-label={`${l}: rate ratio ${e.rr.toFixed(2)}`}><title>{`${l}: rate ratio ${e.rr.toFixed(2)}`}</title>{[0, 0.5, 1, 1.5].map((v) => <g key={v} className="text-muted-foreground"><path d={`M${20 + v * 170},6 v22`} stroke="currentColor" strokeOpacity={v === 1 ? 0.8 : 0.2} strokeDasharray={v === 1 ? undefined : '3 3'} /><text x={20 + v * 170} y={42} fontSize={10} textAnchor="middle" fill="currentColor">{v}</text></g>)}{e.known && <path d={`M${20 + e.lo * 170},17 H${20 + e.hi * 170}`} stroke={BLUE} strokeWidth={3} />}<circle cx={20 + e.rr * 170} cy={17} r={6} fill={e.known ? BLUE : 'hsl(220 9% 62%)'} /></svg><p className="text-xs text-muted-foreground">{e.note}</p></div>;
  return (
    <Frame id="prevention-odds" title="What prevention buys" sub="Set how many cancers this person makes a year. See how many each measure removes." src={m.src}>
      <Presets items={[{ l: 'Gardener, 70, two a year', v: { h: 'usual' as Host, s: 1, b: 1, d: 'nicotinamide' as Shield } }, { l: 'Kidney transplant, five a year', v: { h: 'transplant' as Host, s: 5, b: 0, d: 'acitretin' as Shield } }, { l: 'Outdoor worker, none yet', v: { h: 'usual' as Host, s: 0, b: 0, d: 'sunscreen' as Shield } }]} onPick={(v) => { setHost(v.h); setScc(v.s); setBcc(v.b); setD(v.d); }} />
      <div className="grid gap-3 sm:grid-cols-2"><Segmented<Shield> label="Measure" value={d} onChange={setD} options={SHIELDS.map(({ v, l }) => ({ v, l }))} /><Segmented<Host> label="Person" value={host} onChange={setHost} options={[{ v: 'usual', l: 'Own immune system' }, { v: 'transplant', l: 'Organ transplant' }]} /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Slider label="Squamous cell carcinomas a year" value={scc} min={0} max={12} onChange={setScc} /><Slider label="Basal cell carcinomas a year" value={bcc} min={0} max={12} onChange={setBcc} /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{row('Squamous', scc, S)}{row('Basal', bcc, B)}</div>
      <div className="mt-3"><Verdict tone={save > 0 ? 'ok' : total === 0 ? 'info' : 'warn'} title={total === 0 ? 'No cancers a year: nothing to subtract' : save > 0 ? `About ${save.toFixed(1)} fewer cancers a year out of ${total}` : 'No benefit shown for this person'}>{m.l}: {m.how}. {d === 'sunscreen' ? 'In the trial 139 adults had to use it for 4.5 years to avoid one squamous tumor; a high-risk person gains far more.' : d === 'nicotinamide' ? 'Benefit stopped with the drug. A US veteran cohort (33,822 people) saw 14% less skin cancer, 54% less when begun after the first one. Breakdown products of excess niacin were linked to heart events in 2024: an association, not a trial. The American guideline of 2018 found the evidence insufficient.' : `In the trial 2 of 19 on acitretin and 9 of 19 on placebo had a new tumor: treat ${nnt(900 / 19, 200 / 19).toFixed(1)} people for 6 months to spare one. Cancers return when it stops.`}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 7. h-zone ───────────── */
type Off = 'face' | 'scalpneck' | 'body' | 'acral' | 'shin';
const OFF_ZONE: Record<Exclude<Off, 'face'>, Zone> = { scalpneck: 'M', body: 'L', acral: 'H', shin: 'M' };
const ZONE_TXT: Record<Zone, string> = { H: 'High: mask area, hands, feet, genitals', M: 'Middle: cheeks, forehead, scalp, neck, shins', L: 'Low: trunk and limbs' };
const TYPES: { v: BccType; l: string }[] = [{ v: 'nodular', l: 'Nodular' }, { v: 'superficial', l: 'Superficial' }, { v: 'infiltrative', l: 'Infiltrative' }, { v: 'morpheaform', l: 'Morpheaform' }, { v: 'micronodular', l: 'Micronodular' }];
function HZone() {
  const [r, setR] = useState('cheek'); const [off, setOff] = useState<Off>('face'); const [show, setShow] = useState(true); const [b, setB] = useState<Omit<BccIn, 'zone'>>({ mm: 8, type: 'nodular', fuzzy: false, recurrent: false, suppressed: false, radiated: false }); const [m, setM] = useState(4);
  const zone: Zone = off === 'face' ? FACE_ZONE[r] ?? 'M' : OFF_ZONE[off]; const k = bccRisk({ ...b, zone }); const set = (p: Partial<typeof b>) => setB({ ...b, ...p }); const fib = b.type === 'morpheaform' || b.type === 'infiltrative'; const left = tumorLeft(m, fib);
  const marks = show ? Object.fromEntries(Object.entries(FACE_ZONE).map(([id, z]) => [id, z === 'H' ? 0.85 : 0.01])) : {};
  return (
    <Frame id="h-zone" title="The H zone" sub="Tap where the tumor sits. Site, size and type decide the operation." src={['kc-aafpkc', 'kc-breuninger', 'kc-wolf']}>
      <Presets items={[{ l: '6 mm, wing of nose', v: { r: 'nosetip', o: 'face' as Off, mm: 6, t: 'nodular' as BccType } }, { l: '9 mm, forehead', v: { r: 'forehead', o: 'face' as Off, mm: 9, t: 'nodular' as BccType } }, { l: '15 mm, back', v: { r: 'cheek', o: 'body' as Off, mm: 15, t: 'superficial' as BccType } }]} onPick={(v) => { setR(v.r); setOff(v.o); set({ mm: v.mm, type: v.t }); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div><FaceMap title="Risk zones of the face. The colored area is the H zone." marks={marks} chosen={off === 'face' ? [r] : []} onPick={(id) => { setR(id); setOff('face'); }} />
          <p className="mt-1 text-center text-sm font-medium">{off === 'face' ? FACE_NAME[r] ?? r : { scalpneck: 'scalp or neck', body: 'trunk or limb', acral: 'hand, foot or genital skin', shin: 'shin' }[off]}: zone {zone}</p>
          <Toggle label="Show the zones" hint="Colored = H zone, plain skin = M zone" on={show} onChange={setShow} /><ToneBar className="mt-2" /></div>
        <div className="space-y-3">
          <Segmented<Off> label="Or off the face" value={off} onChange={setOff} options={[{ v: 'face', l: 'Face' }, { v: 'scalpneck', l: 'Scalp, neck' }, { v: 'body', l: 'Trunk, limb' }, { v: 'acral', l: 'Hand, foot' }, { v: 'shin', l: 'Shin' }]} />
          <Slider label="Diameter" value={b.mm} min={2} max={40} unit=" mm" onChange={(mm) => set({ mm })} hint={`${ZONE_TXT[zone]}. ${zone === 'H' ? 'High risk at any size.' : `High risk from ${ZONE_LIMIT[zone]} mm.`}`} />
          <Segmented<BccType> label="Growth pattern on biopsy" value={b.type} onChange={(type) => set({ type })} options={TYPES} />
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2"><Toggle label="Edge hard to see" on={b.fuzzy} onChange={(fuzzy) => set({ fuzzy })} /><Toggle label="Came back" on={b.recurrent} onChange={(recurrent) => set({ recurrent })} /><Toggle label="Immune suppressed" on={b.suppressed} onChange={(suppressed) => set({ suppressed })} /><Toggle label="Old radiation field" on={b.radiated} onChange={(radiated) => set({ radiated })} /></div>
          <Verdict tone={k.high ? 'stop' : 'ok'} title={k.high ? 'High risk: Mohs, or excision with the whole edge read first' : 'Low risk: excise with 4 mm'}>{k.why.join('; ')}. {k.high ? 'A 4 mm margin was tested only on small, sharp, untreated tumors.' : 'For a sharp tumor under 2 cm, 4 mm clears more than 95%.'}</Verdict>
        </div>
      </div>
      <div className="mt-4 grid items-center gap-3 sm:grid-cols-2"><div className="space-y-2"><Slider label="Cut this far beyond the edge" value={m} min={2} max={5} step={0.5} unit=" mm" onChange={setM} /><Stat label={`Tumor still at the edge${fib ? ' (scar-forming type, 10 to 20 mm)' : ' (up to 10 mm)'}`} value={`${left.toFixed(0)}%`} tone={left > 15 ? RED : left > 8 ? AMBER : GREEN} /></div>
        <Plot w={340} h={160} x={[2, 5]} y={[0, 50]} xTicks={[2, 3, 4, 5]} yTicks={[0, 25, 50]} xLabel="margin, mm" yLabel="tumor left, %" title="Tumor left at the margin by width, Breuninger 1991">{(sx, sy) => <><path d={pathOf([2, 3, 5].map((x) => [x, tumorLeft(x, false)] as [number, number]), sx, sy)} fill="none" stroke={GREEN} strokeWidth={fib ? 1.5 : 3} /><path d={pathOf([2, 3, 5].map((x) => [x, tumorLeft(x, true)] as [number, number]), sx, sy)} fill="none" stroke={RED} strokeWidth={fib ? 3 : 1.5} strokeDasharray="6 3" /><circle cx={sx(m)} cy={sy(left)} r={5} fill={fib ? RED : GREEN} stroke="#fff" /></>}</Plot></div>
      <p className="text-xs text-muted-foreground">Solid green: tumors up to 10 mm. Dashed red: scar-forming tumors of 10 to 20 mm. Measured at 2, 3 and 5 mm in 2,016 tumors; straight lines between. The 95% figure for 4 mm comes from another study, which took only sharp tumors.</p>
    </Frame>
  );
}

/* ───────────── 8. mohs-sim ───────────── */
const TAU = Math.PI * 2; const INKS = ['#2f6fd0', '#1f9d55', '#d23a3a', '#111418'];
const pol = (c: number, r: number, th: number): [number, number] => [c + Math.sin(th) * r, c - Math.cos(th) * r];
const wedge = (c: number, r0: number, r1: number, i: number) => { const a = ((i - 0.5) / HOURS) * TAU, b = ((i + 0.5) / HOURS) * TAU; const [x1, y1] = pol(c, r1, a), [x2, y2] = pol(c, r1, b), [x3, y3] = pol(c, r0, b), [x4, y4] = pol(c, r0, a); return `M${x1.toFixed(1)},${y1.toFixed(1)} A${r1},${r1} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)} L${x3.toFixed(1)},${y3.toFixed(1)} A${r0},${r0} 0 0 0 ${x4.toFixed(1)},${y4.toFixed(1)}Z`; };
const hourName = (i: number) => (i === 0 ? '12' : String(i));
function MohsSim() {
  const T = useTone(); const t = TONES[T];
  const [seed, setSeed] = useState(0); const [ix, setIx] = useState(1); const [cut, setCut] = useState<Cut | null>(null); const [marks, setMarks] = useState<number[]>([]); const [done, setDone] = useState(false); const [peek, setPeek] = useState(false); const [note, setNote] = useState(''); const [margin, setMargin] = useState(4); const [gap, setGap] = useState(3); const [hour, setHour] = useState(8);
  const tumor: Tumor = useMemo(() => (seed > 0 ? newTumor(seed) : TUMORS[ix] ?? TUMORS[0]), [seed, ix]);
  const edge = cut ? readEdge(tumor, cut) : []; const pos = edge.flatMap((e, i) => (e === 'clear' ? [] : [i])); const see = peek || done;
  const reset = () => { setCut(null); setMarks([]); setDone(false); setPeek(false); setNote(''); };
  const S = 118 / Math.max(13, tumor.r + Math.max(margin, ...(cut?.side ?? [2])) + 2); const C = 130; const bl = breadLoaf(tumor, margin, gap);
  const vis = tumor.r * S; const outline = (f: (th: number) => number) => `M${Array.from({ length: 121 }, (_, i) => pol(C, f((i / 120) * TAU) * S, (i / 120) * TAU).map((v) => v.toFixed(1)).join(',')).join(' L')}Z`;
  const toggle = (i: number) => setMarks(marks.includes(i) ? marks.filter((x) => x !== i) : [...marks, i]);
  const back = () => { if (!cut || !marks.length) return; const missed = pos.filter((i) => !marks.includes(i)), extra = marks.filter((i) => !pos.includes(i)); setNote(missed.length ? `You missed tumor at ${missed.map(hourName).join(', ')} o'clock. It is still there: read again.` : extra.length ? `Tumor all marked, but ${extra.map(hourName).join(', ')} o'clock was clean: healthy skin lost.` : 'Exactly the positive edge, and no healthy skin lost.'); setCut(nextCut(cut, marks)); setMarks([]); };
  const close = () => { setDone(true); setMarks([]); setNote(pos.length ? `You closed over tumor at ${pos.map(hourName).join(', ')} o'clock. It will come back under a flap.` : 'Clear all the way round and underneath. Close the wound.'); };
  const th = (hour / HOURS) * TAU, op = th + Math.PI; const sx = 9; const secD = (a: number) => rootDepth(tumor, a) * 13; const X0 = 170; const yS = 30;
  return (
    <Frame id="mohs-sim" title="Be the Mohs surgeon" sub="The tumor runs further than you can see. Take a layer, read the whole edge, go back only where tumor remains." src={['kc-mohssp', 'kc-breadloaf', 'kc-nccnval', 'kc-vanloo']}>
      <Presets items={TUMORS.map((x, i) => ({ l: x.name, v: i }))} onPick={(i) => { setSeed(0); setIx(i); reset(); }} on={seed > 0 ? undefined : tumor.name} />
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-sm font-medium">On the skin{cut ? `, after layer ${cut.layers}` : ''}</div>
          <svg viewBox="0 0 260 260" className="h-auto w-full rounded-xl" role="img" aria-label={`Tumor seen from above, ${(tumor.r * 2).toFixed(0)} mm wide`}>
            <title>{`Tumor seen from above, ${(tumor.r * 2).toFixed(0)} mm wide`}</title>
            <defs><radialGradient id="kcmohi" cx="0.33" cy="0.28" r="0.6"><stop offset="0" stopColor="#fff" stopOpacity="0.6" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient><radialGradient id="kcmolo" cx="0.42" cy="0.38" r="0.65"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></radialGradient><filter id="kcmobl"><feGaussianBlur stdDeviation="2" /></filter></defs>
            <rect width={260} height={260} fill={t.base} />
            {cut ? cut.side.map((m, i) => <path key={i} d={wedge(C, 0.1, (tumor.r + m) * S, i)} fill="#a8403d" stroke="#8a2f2d" strokeWidth={0.5} />) : <LesionMark l={{ k: 'pearly', x: C, y: C, r: vis, irr: 0.02, hue: 'red', s: 0.3 }} tone={T} g="kcmo" i={0} />}
            {cut && cut.side.map((m, i) => { const a = ((i - 0.5) / HOURS) * TAU, b = ((i + 0.5) / HOURS) * TAU, R = (tumor.r + m) * S; const [x1, y1] = pol(C, R, a), [x2, y2] = pol(C, R, b); return <path key={i} d={`M${x1.toFixed(1)},${y1.toFixed(1)} A${R},${R} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)}`} stroke={INKS[Math.floor(((i + 1.5) % HOURS) / 3) % 4]} strokeWidth={4} fill="none" />; })}
            {see && <path d={outline((a) => tumor.r + reach(tumor, a))} fill="#5b2a8c" opacity={0.4} stroke="#fff" strokeWidth={1.2} strokeDasharray="4 3" />}
            {cut && <circle cx={C} cy={C} r={vis} fill="none" stroke="#fff" strokeWidth={1} strokeDasharray="2 3" />}
            {done && <><circle cx={C} cy={C} r={(tumor.r + margin) * S} fill="none" stroke="#ffe14d" strokeWidth={2.5} />{bl.xs.map((x) => { const R = (tumor.r + margin) * S; const q = x * S; const h = Math.sqrt(Math.max(0, R * R - q * q)); return <path key={x} d={`M${C + q},${C - h} V${C + h}`} stroke="#ffe14d" strokeWidth={1} opacity={0.85} />; })}</>}
            {Array.from({ length: HOURS }, (_, i) => { const [x, y] = pol(C, 123, (i / HOURS) * TAU); return <text key={i} x={x} y={y + 3} fontSize={9} textAnchor="middle" fill={T > 2 ? '#fff' : '#3a241b'}>{hourName(i)}</text>; })}
            <g><rect x={6} y={240} width={5 * S + 40} height={14} rx={3} fill="#000" opacity={0.5} /><path d={`M10,244 v5 h${5 * S} v-5`} stroke="#fff" fill="none" /><text x={14 + 5 * S} y={251} fontSize={8} fill="#fff">5 mm</text></g>
          </svg>
        </div>
        <div>
          <div className="mb-1 text-sm font-medium">{cut ? 'The map: tap every hour that holds tumor' : 'The map comes after the first layer'}</div>
          <svg viewBox="0 0 260 260" className="h-auto w-full rounded-xl border" role="group" aria-label="Map of the stained edge, twelve hours">
            <title>Map of the stained edge, twelve hours</title>
            {Array.from({ length: HOURS }, (_, i) => { const e = edge[i]; const on = marks.includes(i); const [x, y] = pol(C, 98, (i / HOURS) * TAU), [dx, dy] = pol(C, 60, (i / HOURS) * TAU), [lx, ly] = pol(C, 123, (i / HOURS) * TAU); const fol = (i * 5 + ix + seed) % 4 === 1; const act = Boolean(cut) && !done;
              return <g key={i} {...(act ? { ...pressable(() => toggle(i)), 'aria-pressed': on, 'aria-label': `${hourName(i)} o'clock`, className: 'cursor-pointer outline-none focus-visible:opacity-80' } : {})}>
                <path d={wedge(C, 40, 113, i)} fill={cut ? '#f6cbd8' : 'hsl(var(--muted))'} stroke={on ? 'hsl(var(--primary))' : '#fff'} strokeWidth={on ? 4 : 1.5} />
                {cut && <path d={wedge(C, 78, 80, i)} fill="#c98aa3" />}
                {(e === 'side' || e === 'both') && scatter(7, i + 3, { x: x - 15, y: y - 13, w: 30, h: 26 }, 2.5, 5, 0).map((p) => <path key={p.seed} d={blob(p.x, p.y, p.r, 0.5, p.seed % 90)} fill="#33246e" />)}
                {(e === 'deep' || e === 'both') && scatter(5, i + 9, { x: dx - 11, y: dy - 10, w: 22, h: 20 }, 2.2, 4, 0).map((p) => <path key={p.seed} d={blob(p.x, p.y, p.r, 0.5, p.seed % 90)} fill="#33246e" />)}
                {cut && fol && e === 'clear' && <g><circle cx={x} cy={y} r={6} fill="#7a5fb0" /><circle cx={x} cy={y} r={3.4} fill="#f4dbe6" /><circle cx={x} cy={y} r={1.5} fill="#2a130c" /></g>}
                <path d={wedge(C, 113, 116, i)} fill={INKS[Math.floor(((i + 1.5) % HOURS) / 3) % 4]} /><text x={lx} y={ly + 3} fontSize={9} textAnchor="middle" className="text-foreground" fill="currentColor">{hourName(i)}</text>
              </g>; })}
            <text x={C} y={C - 2} fontSize={9} textAnchor="middle" className="text-muted-foreground" fill="currentColor">outer ring: skin edge</text><text x={C} y={C + 10} fontSize={9} textAnchor="middle" className="text-muted-foreground" fill="currentColor">inner ring: base</text>
          </svg>
          <p className="text-xs text-muted-foreground">Dark, ragged islands are tumor. A neat ring with a pale center is a hair follicle: normal.</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {!cut && <Button onClick={() => { setCut(firstCut()); setNote('Layer 1: 2 mm all round, beveled at 45 degrees so that edge and base lie flat on one slide.'); }}>Take layer 1</Button>}
        {cut && !done && <><Button disabled={!marks.length || cut.layers > 6} onClick={back}>Go back at {marks.length || 'no'} hour{marks.length === 1 ? '' : 's'}</Button><Button variant="outline" onClick={close}>All clear: close</Button></>}
        <Button variant="outline" onClick={() => { setSeed(seed + 1); reset(); }}>New hidden tumor</Button><Button variant="ghost" onClick={reset}><RotateCcw className="h-4 w-4" /> Restart</Button>
        <Button variant="ghost" aria-pressed={peek} onClick={() => setPeek(!peek)}><Eye className="h-4 w-4" /> {peek ? 'Hide' : 'Peek at'} the roots</Button>
      </div>
      {note && <div className="mt-3"><Verdict tone={done ? (pos.length ? 'stop' : 'ok') : note.startsWith('You missed') ? 'stop' : 'info'} title={done ? (pos.length ? 'Closed too early' : `Clear in ${cut?.layers ?? 1} layer${cut?.layers === 1 ? '' : 's'}`) : `Layer ${cut?.layers ?? 1}`}>{note}</Verdict></div>}
      {see && <div className="mt-4 grid items-center gap-3 md:grid-cols-2"><svg viewBox="0 0 340 130" className="h-auto w-full rounded-xl border" role="img" aria-label={`Section from ${hourName(hour)} o'clock to the opposite side`}><title>{`Section from ${hourName(hour)} o'clock to the opposite side`}</title><rect width={340} height={130} fill="hsl(var(--card))" /><rect y={yS} width={340} height={5} fill={t.base} /><rect y={yS + 5} width={340} height={40} fill="#f1c9cb" /><rect y={yS + 45} width={340} height={60} fill="#f8e6b6" />
        <path d={`M${X0 - (tumor.r + reach(tumor, op)) * sx},${yS + 8} Q${X0 - tumor.r * sx},${yS + 4 + secD(op)} ${X0},${yS + tumor.depth * 13} Q${X0 + tumor.r * sx},${yS + 4 + secD(th)} ${X0 + (tumor.r + reach(tumor, th)) * sx},${yS + 8} L${X0 + tumor.r * sx},${yS} Q${X0},${yS - 16} ${X0 - tumor.r * sx},${yS}Z`} fill="#5b2a8c" opacity={0.75} />
        {cut && <path d={`M${X0 - (tumor.r + cut.side[(hour + 6) % HOURS]) * sx - 8},${yS - 8} L${X0 - (tumor.r + cut.side[(hour + 6) % HOURS]) * sx + 10},${yS + cut.deep[(hour + 6) % HOURS] * 13} L${X0},${yS + Math.min(cut.deep[(hour + 6) % HOURS], cut.deep[hour % HOURS]) * 13} L${X0 + (tumor.r + cut.side[hour % HOURS]) * sx - 10},${yS + cut.deep[hour % HOURS] * 13} L${X0 + (tumor.r + cut.side[hour % HOURS]) * sx + 8},${yS - 8}`} fill="none" stroke={RED} strokeWidth={2.5} />}
        <g fontSize={9} fill="#33231c"><text x={4} y={yS + 22}>dermis</text><text x={4} y={yS + 62}>fat</text></g><text x={336} y={14} textAnchor="end" fontSize={10} fill="currentColor" className="text-foreground">{`${hourName(hour)} o'clock`}</text></svg>
        <div><Slider label="Slice through the hour" value={hour === 0 ? 12 : hour} min={1} max={12} onChange={(v) => setHour(v % 12)} /><p className="mt-1 text-xs text-muted-foreground">Purple: tumor. Line: your cut.</p></div></div>}
      {done && cut && <div className="mt-4 rounded-xl border p-3">
        <h4 className="font-semibold">Same tumor, plain excision (yellow circle)</h4>
        <div className="mt-2 grid gap-3 sm:grid-cols-2"><Slider label="Margin" value={margin} min={2} max={10} unit=" mm" onChange={setMargin} /><Slider label="Lab slices every" value={gap} min={1} max={6} unit=" mm" onChange={setGap} /></div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Your wound" value={`${(mohsArea(tumor, cut) / 100).toFixed(1)} cm²`} /><Stat label="Plain excision" value={`${(diskArea(tumor, margin) / 100).toFixed(1)} cm²`} /><Stat label="Edge seen, Mohs" value="near 100%" tone={GREEN} /><Stat label={`Edge seen, ${bl.slices} slices`} value={`${bl.seenPct}%`} tone={RED} /></div>
        <div className="mt-3"><Verdict tone={!bl.left ? 'ok' : bl.found ? 'warn' : 'stop'} title={!bl.left ? 'Clean at this margin' : bl.found ? 'Tumor left, and a slice shows it: re-excise' : 'Tumor left, and the report says clear'}>{!bl.left ? 'A wide enough circle removes it, at the price of healthy skin on every other side.' : bl.found ? 'One of the slices crossed the root.' : 'The root passes between two slices. This is how a "clear" report comes back years later. In a trial of 553 tumors, bread-loaf slices found outgrowths in 21.9% and full edge reading in 42.6%.'}</Verdict></div>
        <p className="mt-2 text-xs text-muted-foreground">Edge seen by slicing = section thickness (0.005 mm) ÷ distance between slices. Published estimates: under 2%.</p></div>}
      <ToneBar className="mt-3" />
    </Frame>
  );
}

/* ───────────── 9. bcc-options ───────────── */
const PATIENTS: { v: BccPatient; l: string }[] = [{ v: 'fit', l: 'Healthy adult' }, { v: 'frail', l: 'Frail, 88' }, { v: 'gorlin', l: 'Gorlin syndrome' }, { v: 'pregnant', l: 'Pregnant' }, { v: 'child', l: 'Child' }];
const BCC_LOOK: Record<BccType, Lesion[]> = {
  nodular: [{ k: 'pearly', x: 120, y: 74, r: 34, hue: 'red', s: 0.35 }, { k: 'ulcer', x: 128, y: 80, r: 8 }],
  superficial: [{ k: 'plaque', x: 120, y: 74, r: 42, hue: 'red', s: 0.45, irr: 0.25, aspect: 1.3, scale: 'fine' }, ...Array.from({ length: 14 }, (_, i): Lesion => ({ k: 'papule', x: 120 + Math.cos((i / 14) * 6.283) * 53, y: 74 + Math.sin((i / 14) * 6.283) * 41, r: 3, hue: 'red', s: 0.4, seed: i }))],
  infiltrative: [{ k: 'plaque', x: 120, y: 74, r: 40, hue: 'red', s: 0.28, soft: true, irr: 0.4, aspect: 1.2 }, { k: 'vessels', x: 120, y: 74, r: 36, hue: 'red' }, { k: 'crust', x: 108, y: 68, r: 7 }],
  morpheaform: [{ k: 'scar', x: 120, y: 74, r: 42, hue: 'white', s: 0.4, soft: true, irr: 0.35, aspect: 1.25 }, { k: 'vessels', x: 120, y: 74, r: 40, hue: 'red' }],
  micronodular: [{ k: 'plaque', x: 120, y: 74, r: 38, hue: 'red', s: 0.3, irr: 0.3 }, ...scatter(16, 6, { x: 84, y: 40, w: 72, h: 68 }, 4, 6, 1).map((p): Lesion => ({ k: 'pearly', x: p.x, y: p.y, r: p.r, hue: 'red', s: 0.3, seed: p.seed }))],
};
function BccOptions() {
  const [type, setType] = useState<BccType>('superficial'); const [zone, setZone] = useState<Zone>('L'); const [mm, setMm] = useState(14); const [p, setP] = useState<BccPatient>('fit'); const [rec, setRec] = useState(false); const [open, setOpen] = useState<BccTx>('imiquimod');
  const k = bccRisk({ zone, mm, type, fuzzy: false, recurrent: rec, suppressed: false, radiated: false });
  const rows = (Object.keys(BCC_REC) as BccTx[]).map((tx) => ({ tx, ...BCC_REC[tx], fit: bccFit(tx, type, k.high, zone, mm, p) })).sort((a, b) => ({ yes: 0, maybe: 1, no: 2 })[a.fit.ok] - ({ yes: 0, maybe: 1, no: 2 })[b.fit.ok] || a.pct - b.pct); const cur = rows.find((r) => r.tx === open) ?? rows[0];
  const col = { yes: GREEN, maybe: AMBER, no: 'hsl(220 9% 62%)' };
  return (
    <Frame id="bcc-options" title="Pick a treatment for this basal cell carcinoma" sub="Recurrence for every option, and who may have it." src={['kc-nma', 'kc-sins', 'kc-vanloo', 'kc-imiqlabel', 'kc-fulabel']}>
      <Presets items={[{ l: 'Back, superficial', v: { t: 'superficial' as BccType, z: 'L' as Zone, m: 14, p: 'fit' as BccPatient, r: false } }, { l: 'Nose, came back', v: { t: 'infiltrative' as BccType, z: 'H' as Zone, m: 9, p: 'fit' as BccPatient, r: true } }, { l: 'Gorlin, trunk', v: { t: 'nodular' as BccType, z: 'L' as Zone, m: 8, p: 'gorlin' as BccPatient, r: false } }]} onPick={(v) => { setType(v.t); setZone(v.z); setMm(v.m); setP(v.p); setRec(v.r); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3"><SkinPatch lesions={BCC_LOOK[type]} mm={Math.max(10, mm * 2.6)} title={`${type} basal cell carcinoma, ${mm} mm`} /><ToneBar /><Segmented<BccType> label="Type" value={type} onChange={setType} options={TYPES} /></div>
        <div className="space-y-3"><Segmented<Zone> label="Zone" value={zone} onChange={setZone} options={[{ v: 'L', l: 'L trunk, limb' }, { v: 'M', l: 'M cheek, scalp' }, { v: 'H', l: 'H mask, hand' }]} /><Slider label="Diameter" value={mm} min={3} max={40} unit=" mm" onChange={setMm} /><Segmented<BccPatient> label="Person" value={p} onChange={setP} options={PATIENTS} /><Toggle label="Came back after treatment" on={rec} onChange={setRec} />
          <Verdict tone={k.high ? 'stop' : 'ok'} title={k.high ? 'High risk' : 'Low risk'}>{k.why.join('; ')}.{k.high ? ' The bars come from low-risk tumors: expect worse here from anything that does not check the edge.' : ''}</Verdict></div>
      </div>
      <div className="mt-4 space-y-1.5">{rows.map((r) => <button key={r.tx} type="button" aria-pressed={cur.tx === r.tx} onClick={() => setOpen(r.tx)} className={cn('grid w-full grid-cols-[8.5rem_1fr_5.5rem] items-center gap-2 rounded-lg px-2 py-1 text-left text-xs sm:grid-cols-[13rem_1fr_7rem] sm:text-sm', cur.tx === r.tx && 'bg-muted')}><span className="font-medium">{r.name}</span><span className="h-3 rounded-full bg-muted-foreground/15"><span className="block h-3 rounded-full" style={{ width: `${(r.pct / 25) * 100}%`, background: col[r.fit.ok] }} /></span><span className="tabular-nums">{r.pct}% {r.fit.ok === 'yes' ? 'fits' : r.fit.ok === 'maybe' ? 'possible' : 'no'}</span></button>)}</div>
      <div className="mt-2 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite"><b>{cur.name}:</b> {cur.fit.why} {cur.tx === 'mohs' || cur.tx === 'excision' ? 'Facial tumors at 10 years: Mohs 4.4% against excision 12.2% for first tumors (could be chance, p = 0.10), 3.9% against 13.5% for recurrent ones (p = 0.02).' : cur.tx === 'imiquimod' ? 'SINS at 5 years: success 82.5% against 97.7% with excision.' : ''}</div>
      <p className="mt-2 text-xs text-muted-foreground">Estimated recurrence in low-risk tumors, network meta-analysis of randomized trials, 2018. Intervals are wide, most of all for radiation and curettage.</p>
      {p === 'child' && <p className="mt-2 text-sm">A child with a basal cell carcinoma needs a reason: Gorlin syndrome, xeroderma pigmentosum, a nevus sebaceus, or past radiation. 70% of 124 children and young adults with keratinocyte cancer had one.</p>}
    </Frame>
  );
}

/* ───────────── 10. odd-lesion ───────────── */
const LOOKS: { v: Look; l: string }[] = [{ v: 'plaque', l: 'Firm slow plaque with knobs' }, { v: 'violet', l: 'Violet or pink shiny dome' }, { v: 'bruise', l: 'Bruise that spreads' }, { v: 'eczema', l: 'Scaly patch that creams do not clear' }, { v: 'yellow', l: 'Yellow nodule, lashes lost' }, { v: 'ulcer', l: 'Raw or bleeding nodule' }, { v: 'pale', l: 'Pale patches with fine scale' }];
const OSITES: { v: OSite; l: string }[] = [{ v: 'scalp', l: 'Scalp' }, { v: 'face', l: 'Face, ear, neck' }, { v: 'eyelid', l: 'Eyelid' }, { v: 'trunk', l: 'Trunk, shoulder' }, { v: 'covered', l: 'Buttocks, covered skin' }, { v: 'groin', l: 'Groin fold' }, { v: 'leg', l: 'Leg, arm' }];
const HOSTS: { v: OHost; l: string }[] = [{ v: 'old', l: 'Over 65' }, { v: 'adult', l: '20 to 65' }, { v: 'child', l: 'Child or teen' }, { v: 'hiv', l: 'HIV' }, { v: 'cancer', l: 'Known inner cancer' }, { v: 'lymph', l: 'Swollen or radiated area' }];
const ODD_PIC: Record<Look, { l: Lesion[]; mm: number; say: string }> = {
  plaque: { mm: 90, l: [{ k: 'plaque', x: 120, y: 76, r: 46, hue: 'brown', s: 0.5, irr: 0.3, aspect: 1.3 }, { k: 'nodule', x: 96, y: 66, r: 16, hue: 'violet', s: 0.45, seed: 4 }, { k: 'nodule', x: 140, y: 84, r: 20, hue: 'violet', s: 0.4, seed: 9 }, { k: 'nodule', x: 124, y: 54, r: 10, hue: 'brown', s: 0.5, seed: 12 }], say: 'A hard plate fixed to the skin with knobs rising from it. Skin-colored to violet-brown; on dark skin often just darker and hard.' },
  violet: { mm: 40, l: [{ k: 'nodule', x: 120, y: 74, r: 42, hue: 'violet', s: 0.62, irr: 0.06 }, { k: 'vessels', x: 118, y: 72, r: 28, hue: 'red' }], say: 'A smooth, shiny, painless dome. Pink to violet on light skin, deep plum or skin-colored on dark skin.' },
  bruise: { mm: 100, l: [{ k: 'macule', x: 118, y: 76, r: 58, hue: 'violet', s: 0.4, soft: true, irr: 0.5, aspect: 1.4, seed: 6 }, { k: 'purpura', x: 104, y: 70, r: 30, hue: 'violet', s: 0.7, irr: 0.6, seed: 8, aspect: 1.3 }, { k: 'nodule', x: 134, y: 86, r: 13, hue: 'violet', s: 0.9 }], say: 'A purple stain with no clean edge that widens week by week, then grows lumps that bleed. On dark skin nearly black: feel for swelling.' },
  eczema: { mm: 80, l: [{ k: 'plaque', x: 120, y: 74, r: 46, hue: 'red', s: 0.5, irr: 0.35, aspect: 1.35, scale: 'fine', seed: 5 }, { k: 'erosion', x: 100, y: 66, r: 12, irr: 0.5 }, { k: 'erosion', x: 146, y: 86, r: 9, irr: 0.5, seed: 5 }], say: 'One sharp-edged scaly plaque with small raw areas, on one side only. On dark skin red-brown to gray, with white wet scale.' },
  yellow: { mm: 24, l: [{ k: 'nodule', x: 120, y: 78, r: 34, hue: 'yellow', s: 0.55, irr: 0.12 }, { k: 'vessels', x: 122, y: 78, r: 26, hue: 'red' }, ...[30, 48, 66, 84, 166, 184, 202].map((x): Lesion => ({ k: 'hair', x, y: 40, r: 18, rot: -80 }))], say: 'A firm yellow lump in the lid that "keeps coming back" after drainage, with a gap in the lashes.' },
  ulcer: { mm: 40, l: [{ k: 'nodule', x: 120, y: 74, r: 38, hue: 'red', s: 0.7 }, { k: 'ulcer', x: 122, y: 74, r: 19, hue: 'red' }], say: 'A fast dome with a raw or crusted top on sun-damaged skin.' },
  pale: { mm: 160, l: [{ k: 'macule', x: 70, y: 50, r: 30, hue: 'pale', s: 0.75, soft: true, irr: 0.35, aspect: 1.3 }, { k: 'macule', x: 158, y: 74, r: 36, hue: 'pale', s: 0.75, soft: true, irr: 0.4, seed: 9, aspect: 1.2 }, { k: 'plaque', x: 82, y: 106, r: 15, hue: 'pale', s: 0.6, irr: 0.3, seed: 14, scale: 'fine', soft: true }], say: 'Pale, faintly scaly, a little wrinkled patches. Not chalk white. The usual early form in dark-skinned children.' },
};
const ODD_CASES: { l: string; v: OddIn }[] = [
  { l: 'Slow plaque, shoulder', v: { look: 'plaque', site: 'trunk', pace: 'years', host: 'adult' } }, { l: 'Violet dome, cheek', v: { look: 'violet', site: 'face', pace: 'weeks', host: 'old' } }, { l: 'Bruise, old scalp', v: { look: 'bruise', site: 'scalp', pace: 'months', host: 'old' } }, { l: 'Itchy groin patch', v: { look: 'eczema', site: 'groin', pace: 'years', host: 'old' } }, { l: 'Eyelid nodule', v: { look: 'yellow', site: 'eyelid', pace: 'months', host: 'old' } }, { l: 'Pale patches, girl 10', v: { look: 'pale', site: 'covered', pace: 'years', host: 'child' } }, { l: 'Lump after breast cancer', v: { look: 'plaque', site: 'trunk', pace: 'weeks', host: 'cancer' } },
];
function OddLesion() {
  const [o, setO] = useState<OddIn>(ODD_CASES[0].v); const [guess, setGuess] = useState<string | null>(null); const [sel, setSel] = useState<string | null>(null);
  const set = (p: Partial<OddIn>) => { setO({ ...o, ...p }); setGuess(null); setSel(null); }; const list = rankOdd(o); const top = list[0]; const cur = list.find((x) => x.d.id === sel) ?? top; const pic = ODD_PIC[o.look]; const four = [...list.slice(0, 4)].sort((a, b) => a.d.name.localeCompare(b.d.name));
  return (
    <Frame id="odd-lesion" title="The odd lesion" sub="Look, place, pace, person: four clues pull the rare cancers apart. Commit first, then see the ranking and the biopsy that answers." src={['kc-aeiou', 'kc-dfsp', 'kc-angio', 'kc-empd', 'kc-sebca', 'kc-afx']}>
      <Presets items={ODD_CASES} onPick={(v) => { setO(v); setGuess(null); setSel(null); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><SkinPatch lesions={pic.l} mm={pic.mm} site={o.site === 'scalp' && o.host !== 'old' ? 'scalp' : 'skin'} title={pic.say} /><p className="text-sm text-muted-foreground">{pic.say}</p><ToneBar /></div>
        <div className="space-y-2.5 text-sm">
          {([['Look', LOOKS, o.look, (v: string) => set({ look: v as Look })], ['Place', OSITES, o.site, (v: string) => set({ site: v as OSite })], ['Person', HOSTS, o.host, (v: string) => set({ host: v as OHost })]] as [string, { v: string; l: string }[], string, (v: string) => void][]).map(([l, items, val, fn]) => <div key={l}><div className="mb-1 font-medium">{l}</div><div className="flex flex-wrap gap-1.5">{items.map((x) => <button key={x.v} type="button" aria-pressed={val === x.v} onClick={() => fn(x.v)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition hover:border-primary', val === x.v && 'border-primary bg-primary/10')}>{x.l}</button>)}</div></div>)}
          <Segmented<Pace> label="Pace" value={o.pace} onChange={(pace) => set({ pace })} options={[{ v: 'weeks', l: 'Weeks' }, { v: 'months', l: 'Months' }, { v: 'years', l: 'Years' }]} />
        </div>
      </div>
      {!guess ? <div className="mt-4"><div className="mb-2 font-medium">Your first diagnosis?</div><div className="grid gap-2 sm:grid-cols-2">{four.map((x) => <button key={x.d.id} type="button" onClick={() => setGuess(x.d.id)} className="rounded-xl border p-2.5 text-left text-sm font-medium transition hover:border-primary">{x.d.name}</button>)}</div></div>
        : <div className="mt-4 space-y-3" aria-live="polite">
          <Verdict tone={guess === top.d.id ? 'ok' : 'warn'} title={`${guess === top.d.id ? 'Agreed' : 'The clues point elsewhere'}: ${top.d.name}`}>{top.why.length ? `Matched on ${top.why.join(', ')}.` : 'Weak match on every clue: biopsy decides.'}{top.pts - list[1].pts < 3 ? ` ${list[1].d.name} is close behind.` : ''}</Verdict>
          <div className="space-y-1">{list.slice(0, 5).map((x) => <button key={x.d.id} type="button" aria-pressed={cur.d.id === x.d.id} onClick={() => setSel(x.d.id)} className={cn('grid w-full grid-cols-[1fr_5rem] items-center gap-2 rounded-lg px-2 py-1 text-left text-sm sm:grid-cols-[17rem_1fr]', cur.d.id === x.d.id && 'bg-muted')}><span>{x.d.name}</span><span className="h-3 rounded-full bg-muted-foreground/15"><span className="block h-3 rounded-full bg-primary" style={{ width: `${Math.min(100, (x.pts / 13) * 100)}%` }} /></span></button>)}</div>
          <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>{cur.d.name}</b><p className="mt-1"><b>Biopsy:</b> {cur.d.biopsy}</p><p className="mt-1"><b>Then:</b> {cur.d.next}</p><Cite ids={cur.d.src} className="mt-1" /></div>
          <Button variant="outline" onClick={() => { setGuess(null); setSel(null); }}>Guess again</Button>
        </div>}
      <p className="mt-2 text-xs text-muted-foreground">Points are a teaching aid (look up to 4, place 4, pace 3, person 5), not a validated score. Melanoma and squamous cell carcinoma are commoner than everything on this list and belong on every requisition.</p>
    </Frame>
  );
}

/* ───────────── 11. mf-stage ───────────── */
const MF_CASES: { l: string; v: { m: string[]; p: boolean; t: boolean; n: 0 | 1 | 2 | 3; s: number; o: boolean } }[] = [
  { l: 'Girl, 11, pale patches', v: { m: ['buttocks'], p: false, t: false, n: 0, s: 40, o: false } }, { l: 'Man, 58, plaques', v: { m: ['buttocks', 'lowerBack', 'abdomen', 'thighF'], p: true, t: false, n: 0, s: 60, o: false } }, { l: 'Woman, 66, a tumor', v: { m: ['chest', 'upperBack', 'thighB'], p: true, t: true, n: 1, s: 90, o: false } },
  { l: 'Man, 71, red all over', v: { m: ['scalp', 'forehead', 'cheeks', 'neck', 'chest', 'abdomen', 'armF', 'forearmF', 'thighF', 'shin', 'scalpB', 'nape', 'upperBack', 'lowerBack', 'buttocks', 'armB', 'forearmB', 'thighB', 'calf'], p: false, t: false, n: 1, s: 1800, o: false } },
];
const MF_TX: Record<string, { t: string; b: string }> = {
  early: { t: 'Treat the skin', b: 'Strong topical steroid (82 to 94% respond, 25 to 63% clear) or narrowband UVB (54 to 91% clear). Then chlormethine or bexarotene gel. Local radiation for a stubborn plaque. Early chemotherapy adds harm and no survival.' },
  tumor: { t: 'Radiation to the tumors, plus a systemic drug if they multiply', b: 'Skin treatment goes on. Systemic choices: bexarotene, romidepsin, brentuximab vedotin when CD30 is present, mogamulizumab.' },
  red: { t: 'Lymphoma clinic: drugs that calm the blood and the skin', b: 'Extracorporeal photopheresis, bexarotene, mogamulizumab. Treat itch and Staphylococcus.' },
  late: { t: 'Systemic treatment now', b: 'Mogamulizumab after one systemic drug: 7.7 against 3.1 months without progression (hazard ratio 0.53). Discuss donor stem cells in fit people.' },
};
const MF_MISS = [{ k: 'steroid', l: 'Steroid cream until today', fix: 'Stop skin treatment for 2 to 4 weeks first: steroid strips the lymphocytes out of the epidermis.' }, { k: 'single', l: 'One small punch', fix: 'Take two or more broad shaves or punches from different patches: early lesions differ from spot to spot.' }, { k: 'thin', l: 'Sampled the newest faint spot', fix: 'Sample the oldest, thickest, unscratched patch.' }, { k: 'clone', l: 'No gene rearrangement test', fix: 'Ask for T-cell receptor clonality. The same clone at two sites supports the diagnosis.' }];
function MfStage() {
  const [m, setM] = useState<string[]>(MF_CASES[1].v.m); const [plaque, setPlaque] = useState(true); const [tumor, setTumor] = useState(false); const [node, setNode] = useState<0 | 1 | 2 | 3>(0); const [sez, setSez] = useState(60); const [organ, setOrgan] = useState(false); const [miss, setMiss] = useState<string[]>(['steroid', 'single']);
  const bsa = bsaOf(m); const x: MfIn = { bsa, plaque, tumor, node, sezary: sez, organ }; const st = mfStage(x); const T = mfT(x); const key = ['IA', 'IB', 'IIA'].includes(st) ? 'early' : st === 'IIB' ? 'tumor' : st.startsWith('III') ? 'red' : 'late'; const kid = bsa > 0 && bsa < 10 && !plaque && !tumor;
  const look: Lesion[] = tumor ? [{ k: 'plaque', x: 110, y: 74, r: 48, hue: 'red', s: 0.55, irr: 0.3, aspect: 1.3, scale: 'fine' }, { k: 'nodule', x: 150, y: 66, r: 25, hue: 'violet', s: 0.7 }, { k: 'ulcer', x: 152, y: 66, r: 9 }] : plaque ? [{ k: 'plaque', x: 84, y: 62, r: 34, hue: 'red', s: 0.6, irr: 0.35, aspect: 1.35, scale: 'fine' }, { k: 'plaque', x: 172, y: 92, r: 26, hue: 'red', s: 0.6, irr: 0.35, seed: 8, scale: 'fine' }] : kid ? ODD_PIC.pale.l : [{ k: 'macule', x: 80, y: 60, r: 38, hue: 'red', s: 0.45, irr: 0.35, aspect: 1.3, soft: true }, { k: 'macule', x: 174, y: 88, r: 28, hue: 'red', s: 0.4, irr: 0.35, seed: 7, soft: true }];
  return (
    <Frame id="mf-stage" title="Stage mycosis fungoides" sub="Paint the skin, add nodes and blood. The stage and the first treatment follow." src={['kc-mftnm', 'kc-mfpdq', 'kc-mfskin', 'kc-mavoric']}>
      <Presets items={MF_CASES} onPick={(v) => { setM(v.m); setPlaque(v.p); setTumor(v.t); setNode(v.n); setSez(v.s); setOrgan(v.o); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div><BodyMap title="Tap regions with patches or plaques" marks={Object.fromEntries(m.map((id) => [id, 0.8]))} chosen={m} onPick={(id) => setM(m.includes(id) ? m.filter((y) => y !== id) : [...m, id])} /><div className="mt-1 flex justify-center"><Button variant="ghost" onClick={() => setM([])}>Clear the skin</Button></div><ToneBar /></div>
        <div className="space-y-3">
          <SkinPatch lesions={look} mm={120} title={tumor ? 'Tumor on a scaly plaque' : plaque ? 'Thin scaly plaques' : kid ? 'Pale patches' : 'Flat scaly patches'} />
          <div className="grid gap-1.5 sm:grid-cols-2"><Toggle label="Plaques you can feel" on={plaque} onChange={setPlaque} /><Toggle label="A tumor, 1 cm or more" on={tumor} onChange={setTumor} /></div>
          <Segmented label="Lymph nodes" value={String(node)} onChange={(v) => setNode(Number(v) as 0 | 1 | 2 | 3)} options={[{ v: '0', l: 'Normal' }, { v: '1', l: 'N1' }, { v: '2', l: 'N2' }, { v: '3', l: 'N3 replaced' }]} />
          <Slider label="Sézary cells in blood" value={sez} min={0} max={5000} step={10} unit="/µL" onChange={setSez} hint={`${mfB(sez)}: B0 under 250, B2 from 1,000`} />
          <Toggle label="Inner organ involved" on={organ} onChange={setOrgan} />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Skin painted" value={`${bsa}%`} /><Stat label="Skin stage" value={bsa === 0 && !tumor ? 'none' : T} /><Stat label="Blood" value={mfB(sez)} /><Stat label="Stage" value={bsa === 0 && !tumor ? 'none' : st} tone={key === 'early' ? GREEN : key === 'late' ? RED : AMBER} /></div>
      <div className="mt-3">{bsa === 0 && !tumor ? <Verdict tone="info" title="Paint some skin first">Tap the regions with patches.</Verdict> : <Verdict tone={key === 'early' ? 'ok' : key === 'late' ? 'stop' : 'warn'} title={MF_TX[key].t}>{MF_TX[key].b} {st === 'IA' ? 'Median survival at IA passes 20 years.' : key === 'red' || key === 'late' ? 'Median survival in stage III and IV is about 5 years, in Sézary syndrome about 4.' : ''}{kid ? ' Child with pale patches: narrowband UVB is the usual first choice.' : ''}</Verdict>}</div>
      <h4 className="mt-4 text-sm font-semibold">The biopsy said "dermatitis". What went wrong?</h4>
      <div className="mt-1 grid gap-1.5 sm:grid-cols-2">{MF_MISS.map((q) => <Toggle key={q.k} label={q.l} on={miss.includes(q.k)} onChange={(v) => setMiss(v ? [...miss, q.k] : miss.filter((y) => y !== q.k))} />)}</div>
      <div className="mt-2" aria-live="polite">{miss.length ? <Bullets items={MF_MISS.filter((q) => miss.includes(q.k)).map((q) => q.fix)} /> : <p className="text-sm">A fair biopsy. If the rash persists, repeat in 3 to 6 months: early disease often needs several.</p>}</div>
    </Frame>
  );
}

/* ───────────── 12. ks-types ───────────── */
type Ks = 'classic' | 'endemic' | 'iatrogenic' | 'epidemic';
const KS: Record<Ks, { l: string; who: string; marks: string[]; pace: string; first: string; more: string }> = {
  classic: { l: 'Classic', who: 'Older men of Mediterranean, eastern European or Middle Eastern origin; 10 to 15 men for each woman.', marks: ['shin', 'ankle', 'foot', 'sole', 'calf'], pace: 'Slow, over 10 years or more, with leg swelling.', first: 'Watch, compress, or treat single spots: radiation, freezing, excision.', more: 'Liposomal doxorubicin or a taxane when it spreads or the leg swells.' },
  endemic: { l: 'Endemic', who: 'People in sub-Saharan Africa without HIV: adults with leg nodules, and young children with swollen nodes and few or no skin spots.', marks: ['shin', 'ankle', 'foot', 'sole', 'calf', 'neck', 'groin'], pace: 'Slow in adults; fast in children, in the nodes.', first: 'HIV test, node biopsy in a child; a short wait can cost a life.', more: 'Chemotherapy for the childhood node form.' },
  iatrogenic: { l: 'Transplant or drugs', who: 'Organ recipients (about 200 times the usual risk) and others on immune suppression.', marks: ['shin', 'calf', 'chest', 'forearmF'], pace: 'Months after transplant.', first: 'Lower the immune suppression with the transplant team; switch to sirolimus.', more: 'Watch the graft. Chemotherapy if it does not shrink.' },
  epidemic: { l: 'With HIV', who: 'People with HIV, mostly with low CD4 counts, but it also appears on treatment.', marks: ['midface', 'cheeks', 'chest', 'upperBack', 'lowerBack', 'shin', 'thighF', 'sole', 'chin'], pace: 'Weeks to months; mouth, gut and lung may join.', first: 'Start antiretroviral treatment. Skin-only disease (T0) often regresses with that alone.', more: 'Liposomal doxorubicin (45 to 60% respond) or pomalidomide (71% in the trial). No prednisone: it feeds this tumor.' },
};
function KsTypes() {
  const [k, setK] = useState<Ks>('epidemic'); const [bad, setBad] = useState(false); const [stage, setStage] = useState<'patch' | 'plaque' | 'nodule'>('plaque'); const c = KS[k];
  const base = scatter(7, 22, { x: 16, y: 10, w: 206, h: 112 }, 9, 17, 10);
  const l: Lesion[] = base.map((p, i) => ({ k: stage === 'patch' ? 'macule' : stage === 'plaque' || i % 3 ? 'plaque' : 'nodule', x: p.x, y: p.y, r: p.r, aspect: 1.7, rot: -28, hue: 'violet', s: stage === 'patch' ? 0.45 : 0.72, irr: 0.18, seed: p.seed }));
  return (
    <Frame id="ks-types" title="Four kinds of Kaposi sarcoma" sub="Same virus (HHV-8), same spindle cells. The person decides the treatment." src={['kc-kspdq']}>
      <Segmented<Ks> label="Who is in front of you?" value={k} onChange={setK} options={(Object.keys(KS) as Ks[]).map((v) => ({ v, l: KS[v].l }))} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div><BodyMap title={`Usual sites, ${c.l}`} hue="violet" marks={Object.fromEntries(c.marks.map((x) => [x, 0.85]))} /></div>
        <div className="space-y-3">
          <Segmented<typeof stage> label="Stage of the spot" value={stage} onChange={setStage} options={[{ v: 'patch', l: 'Patch' }, { v: 'plaque', l: 'Plaque' }, { v: 'nodule', l: 'Nodule' }]} />
          <SkinPatch lesions={l} mm={110} title={`Kaposi sarcoma, ${stage} stage: ovals along the skin lines`} /><p className="text-sm text-muted-foreground">Ovals that follow the skin lines, violet-pink on light skin, brown to blue-black on dark skin. They do not blanch and do not hurt.</p><ToneBar />
          <dl className="grid grid-cols-[4rem_1fr] gap-x-2 gap-y-1 text-sm"><dt className="text-muted-foreground">Who</dt><dd>{c.who}</dd><dt className="text-muted-foreground">Pace</dt><dd>{c.pace}</dd></dl>
          <Toggle label="Swelling, ulcer, mouth spread, gut or lung" hint="T1, high tumor burden" on={bad} onChange={setBad} />
        </div>
      </div>
      <div className="mt-3"><Verdict tone={bad ? 'stop' : 'ok'} title={bad ? 'High burden: add systemic treatment' : 'First step'}>{c.first} {bad ? c.more : ''}</Verdict></div>
      <ul className="mt-2 list-disc pl-5 text-sm"><li>Punch biopsy with an HHV-8 stain for every first case.</li><li>HIV test for everyone, whatever the type looks like.</li><li>Look at the palate and feel the nodes; ask about blood in stool and cough.</li></ul>
    </Frame>
  );
}

export const TOOLS_KC: Record<string, () => ReactElement> = {
  'bump-bench': () => <BumpBench />,
  'keloid-plan': () => <KeloidPlan />,
  'sk-or-worse': () => <SkOrWorse />,
  'scc-stage': () => <SccStage />,
  'ak-field': () => <AkField />,
  'prevention-odds': () => <PreventionOdds />,
  'h-zone': () => <HZone />,
  'mohs-sim': () => <MohsSim />,
  'bcc-options': () => <BccOptions />,
  'mf-stage': () => <MfStage />,
  'odd-lesion': () => <OddLesion />,
  'ks-types': () => <KsTypes />,
};
