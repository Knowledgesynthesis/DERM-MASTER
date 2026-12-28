/* eslint-disable react-refresh/only-export-components */
import { useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { SkinSection } from '@/components/skin/Section';
import { REGION_NAME, type Age } from '@/lib/body';
import { TONES, blob, clampTone, lesionColor, mix, rng, scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  DELPHI, FOOT_CHECK, HIV_SIGNS, ICBD, PARACELSUS, abi, clamp, compression, delphi, evraHealed, footRisk, gvhdGrade, gvhdSkin, healShare, hivSigns, icbd, igavBiopsy, igavMeets, igavPred, itchTests, kidneySeen,
  paracelsus, pathergyMm, pathergyRead, pgDose, pickDressing, purpuraCall, rankUlcers, tbi, ulcerWidth, venousOdds, visitDays, zincMg, zincSulfateMg,
  type DressIn, type ItchIn, type Lack, type PurpuraIn, type UlcerId, type UlcerIn,
} from '@/lib/clinical/sy';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 45%)';
const VIOLET = 'hsl(275 55% 52%)';
const BLUE = 'hsl(212 75% 50%)';

function Presets<T>({ items, onPick, on }: { items: { l: string; v: T }[]; onPick: (v: T, l: string) => void; on?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v, p.l)} className={cn('rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5', on === p.l && 'border-primary bg-primary/10')}>{p.l}</button>)}
    </div>
  );
}
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
const Row = ({ k, children }: { k: string; children: ReactNode }) => <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0"><span className="text-xs font-semibold text-muted-foreground">{k}</span><span className="min-w-0">{children}</span></div>;
const pressable = (fn: () => void, label: string) => ({ role: 'button', tabIndex: 0, 'aria-label': label, onClick: fn, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });
const useTone = () => clampTone(useProgress((s) => s.tone));
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => <button type="button" aria-pressed={on} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition', on ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted')}>{children}</button>;
const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
const shuffled = <T,>(a: T[], seed: number): T[] => { const R = rng(seed * 97 + 5); R(); const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

/* ───────────── drawings shared by the vessel tools (240 x 150 patch) ───────────── */
const BOX = { x: 6, y: 6, w: 228, h: 122 };
const dots = (n: number, seed: number, r0: number, r1: number, l: Omit<Lesion, 'x' | 'y' | 'r'>, gap = 2): Lesion[] => scatter(n, seed, BOX, r0, r1, gap).map((p) => ({ ...l, x: p.x, y: p.y, r: p.r, seed: p.seed }));
const palpable: Lesion[] = scatter(26, 8, BOX, 4, 10, 2).flatMap((p): Lesion[] => [{ k: 'papule', x: p.x, y: p.y, r: p.r, seed: p.seed, hue: 'violet', s: 0.8, irr: 0.25, flare: 0.25 }]);

/** The livedo net: whole soft rings, or broken thick ones. */
function Net({ broken }: { broken: boolean }) {
  const T = useTone(); const R = 24; const out: { d: string; k: string; w: number }[] = []; const seen = new Set<string>();
  const jig = (x: number, y: number) => { const r = rng(Math.round(x * 7.3 + y * 131.7) + 900); r(); const j = broken ? 9 : 4; return [x + (r() - 0.5) * j * 2, y + (r() - 0.5) * j * 2]; };
  for (let row = -1; row < 6; row++) for (let col = -1; col < 7; col++) {
    const cx = col * R * 1.732 + (row % 2 ? R * 0.866 : 0), cy = row * R * 1.5;
    for (let k = 0; k < 6; k++) {
      const p = [k, k + 1].map((q) => { const a = (Math.PI / 3) * q + Math.PI / 6; return [Math.round(cx + R * Math.cos(a)), Math.round(cy + R * Math.sin(a))]; });
      const mx = Math.round((p[0][0] + p[1][0]) / 4), my = Math.round((p[0][1] + p[1][1]) / 4); const key = `${mx}|${my}`; if (seen.has(key)) continue; seen.add(key);
      const r = rng(mx * 53 + my * 17 + 400); r(); if (broken && r() < 0.36) continue;
      const a = jig(p[0][0], p[0][1]), b = jig(p[1][0], p[1][1]); const c = [(a[0] + b[0]) / 2 + (r() - 0.5) * 9, (a[1] + b[1]) / 2 + (r() - 0.5) * 9];
      out.push({ k: key, w: broken ? 6 + r() * 5 : 5, d: `M${a[0].toFixed(1)},${a[1].toFixed(1)} Q${c[0].toFixed(1)},${c[1].toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}` });
    }
  }
  return <g fill="none" stroke={lesionColor(T, 'violet', broken ? 0.62 : 0.4)} strokeLinecap="round" opacity={broken ? 0.8 : 0.6}>{out.map((e) => <path key={e.k} d={e.d} strokeWidth={e.w} />)}</g>;
}
/** Purpura with angular branches and a dead center. */
function Retiform({ cx = 118, cy = 66, size = 1 }: { cx?: number; cy?: number; size?: number }) {
  const T = useTone(); const R = rng(77); const arms: string[] = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283 + R() * 0.5; let x = cx + Math.cos(a) * 14 * size, y = cy + Math.sin(a) * 11 * size; let d = `M${x.toFixed(1)},${y.toFixed(1)}`; for (let s = 0; s < 3; s++) { const t = a + (R() - 0.5) * 1.5; x += Math.cos(t) * (11 + R() * 9) * size * 1.25; y += Math.sin(t) * (7 + R() * 7) * size; d += ` L${x.toFixed(1)},${y.toFixed(1)}`; if (s === 1) { const u = a + (R() > 0.5 ? 1.1 : -1.1); d += ` L${(x + Math.cos(u) * 14 * size).toFixed(1)},${(y + Math.sin(u) * 12 * size).toFixed(1)} L${x.toFixed(1)},${y.toFixed(1)}`; } } arms.push(d); }
  return <g fill="none" strokeLinejoin="miter" strokeLinecap="butt"><g stroke={lesionColor(T, 'red', 0.55)} strokeWidth={14 * size} opacity={0.5}>{arms.map((d) => <path key={d} d={d} />)}</g><g stroke={lesionColor(T, 'violet', 0.9)} strokeWidth={7.5 * size}>{arms.map((d) => <path key={d} d={d} />)}</g><path d={blob(cx, cy, 20 * size, 0.6, 5, 1.3)} fill={lesionColor(T, 'violet', 1)} /><path d={blob(cx, cy, 12 * size, 0.7, 9, 1.3)} fill="#120a0c" /></g>;
}

/* ───────────── 1. vessel-size ───────────── */
type Size = 'cap' | 'small' | 'medium' | 'large'; type Mech = 'leak' | 'inflamed' | 'blocked';
interface Sign { name: string; look: string; dark: string; who: string[]; test: string; punch: 0 | 1 | 2; punchText: string; mm: number; l: Lesion[]; extra?: 'net' | 'broken' | 'ret' }
const SIGNS: Record<Size, Record<Mech, Sign>> = {
  cap: {
    leak: { name: 'Petechiae', look: 'Pinpoint, flat, does not fade on pressure.', dark: 'Tiny near-black dots. Look at palate, conjunctiva and palms.', who: ['low platelets', 'cough, vomiting, tight cuff', 'scurvy (around follicles)', 'early sepsis'], test: 'Platelet count, then clotting tests.', punch: 0, punchText: 'No biopsy: a blood count answers it.', mm: 40, l: dots(90, 5, 1.6, 3, { k: 'purpura', hue: 'violet', s: 0.8 }, 3) },
    inflamed: { name: 'Pepper-spot purpura (capillaritis)', look: 'Rust patches on the shins sprinkled with fresh red dots. No symptoms.', dark: 'Dark brown to gray patches; the dots are easy to miss.', who: ['pigmented purpuric dermatosis', 'drug', 'rarely early cutaneous T-cell lymphoma'], test: 'Platelets once. Biopsy if it lasts, itches or thickens.', punch: 1, punchText: '4 mm punch into the dermis if in doubt.', mm: 60, l: [{ k: 'macule', x: 82, y: 58, r: 36, hue: 'brown', s: 0.5, soft: true, irr: 0.5, seed: 4, aspect: 1.3 }, { k: 'macule', x: 170, y: 88, r: 28, hue: 'brown', s: 0.5, soft: true, irr: 0.5, seed: 9, aspect: 1.3 }, ...scatter(46, 12, { x: 34, y: 24, w: 176, h: 96 }, 1.2, 2.2, 3).map((p): Lesion => ({ k: 'purpura', x: p.x, y: p.y, r: p.r, hue: 'red', s: 0.9, seed: p.seed }))] },
    blocked: { name: 'Purple fingertips, pinhead infarcts', look: 'Dusky, tender tips of toes and fingers; tiny black dots.', dark: 'Look at the nail bed and pulp, where the color shows.', who: ['thrombotic microangiopathy', 'DIC', 'cold agglutinins', 'type I cryoglobulins', 'septic emboli'], test: 'Smear for schistocytes, platelets, LDH, creatinine, blood cultures.', punch: 0, punchText: 'Do not cut a fingertip. Biopsy a lesion elsewhere if there is one.', mm: 40, l: [{ k: 'macule', x: 120, y: 66, r: 58, hue: 'violet', s: 0.6, soft: true, irr: 0.3, seed: 2, aspect: 1.3 }, ...scatter(14, 9, { x: 60, y: 24, w: 120, h: 86 }, 2, 5, 5).map((p): Lesion => ({ k: 'purpura', x: p.x, y: p.y, r: p.r, hue: 'black', s: 0.95, seed: p.seed, irr: 0.4 }))] },
  },
  small: {
    leak: { name: 'Flat bruise (ecchymosis)', look: 'Flat, 1 cm or more, irregular, no pain.', dark: 'Deep brown-violet; swelling and tenderness help.', who: ['sun- or steroid-thinned skin', 'blood thinners', 'injury, also inflicted', 'clotting factor defects'], test: 'History, then platelets, PT, aPTT.', punch: 0, punchText: 'No biopsy.', mm: 90, l: [{ k: 'purpura', x: 78, y: 52, r: 30, hue: 'violet', s: 0.65, irr: 0.7, seed: 4, aspect: 1.4 }, { k: 'purpura', x: 170, y: 88, r: 22, hue: 'violet', s: 0.55, irr: 0.8, seed: 8, aspect: 1.5 }] },
    inflamed: { name: 'Palpable purpura', look: 'Raised 2 to 10 mm purple bumps on legs and buttocks, in crops of one age.', dark: 'Near-black bumps without a visible halo. Run a finger over them.', who: ['IgA vasculitis', 'drug or infection', 'ANCA vasculitis', 'mixed cryoglobulins', 'lupus, Sjögren'], test: 'Urinalysis with microscopy and creatinine, today.', punch: 1, punchText: '4 mm punch of a spot under 48 hours old, plus a fresh one for immunofluorescence.', mm: 60, l: palpable },
    blocked: { name: 'Branching (retiform) purpura', look: 'Angular purple branches around a black center. Very painful.', dark: 'Black-violet with little halo; the branching edge is the clue.', who: ['antiphospholipid syndrome', 'warfarin necrosis', 'levamisole-cut cocaine', 'DIC', 'type I cryoglobulins'], test: 'Platelets, clotting, antiphospholipid antibodies, cryoglobulins, ANCA.', punch: 2, punchText: 'Deep punch of the purple rim, into fat.', mm: 90, l: [], extra: 'ret' },
  },
  medium: {
    leak: { name: 'Deep, firm hematoma', look: 'Tense, painful swelling, the color comes days later.', dark: 'Swelling and pain come first; color may never show.', who: ['injury', 'hemophilia', 'blood thinners'], test: 'Hemoglobin, PT, aPTT; ultrasound.', punch: 0, punchText: 'Never punch a hematoma.', mm: 120, l: [{ k: 'nodule', x: 120, y: 66, r: 46, hue: 'blue', s: 0.45, soft: true, irr: 0.2, seed: 4, aspect: 1.4 }, { k: 'macule', x: 150, y: 92, r: 34, hue: 'yellow', s: 0.3, soft: true, irr: 0.5, seed: 9, aspect: 1.5 }] },
    inflamed: { name: 'Nodules and a broken net', look: 'Tender lumps along an artery, livedo racemosa, punched-out ulcers.', dark: 'The net is brown-violet and faint: use side light, and feel for the lumps.', who: ['polyarteritis nodosa', 'deficiency of ADA2 (child with stroke)', 'granulomatosis with polyangiitis', 'nodular vasculitis on the calves'], test: 'ANCA, hepatitis B, blood pressure, nerve exam, ADA2 in the young.', punch: 2, punchText: 'Wedge or deep punch into fat, two samples: pale ring center and nodule.', mm: 120, l: [{ k: 'nodule', x: 74, y: 50, r: 13, hue: 'red', s: 0.6, seed: 4, soft: true }, { k: 'nodule', x: 112, y: 76, r: 15, hue: 'red', s: 0.65, seed: 7, soft: true }, { k: 'nodule', x: 158, y: 92, r: 12, hue: 'violet', s: 0.6, seed: 9, soft: true }, { k: 'ulcer', x: 196, y: 48, r: 10, hue: 'violet', s: 0.8, irr: 0.1, seed: 12 }], extra: 'broken' },
    blocked: { name: 'Hard violet plaques that turn black', look: 'Rock-hard, very painful plaques in fat of thigh or belly, then leathery scabs.', dark: 'Black-brown plaques; hardness and pain lead you.', who: ['calciphylaxis in dialysis', 'cholesterol emboli after an angiogram', 'antiphospholipid syndrome'], test: 'Calcium, phosphate, PTH, creatinine; warfarin on the list?', punch: 2, punchText: 'Classic picture: no biopsy, the cut may ulcerate. In doubt: deep, at the edge.', mm: 150, l: [{ k: 'plaque', x: 118, y: 66, r: 48, hue: 'violet', s: 0.55, irr: 0.5, seed: 3, aspect: 1.5 }], extra: 'ret' },
  },
  large: {
    leak: { name: 'Not a skin disease', look: 'A torn large artery shows as shock. Color over flank or navel comes late.', dark: 'Vital signs, not color.', who: ['trauma', 'ruptured aneurysm'], test: 'CT angiography, blood.', punch: 0, punchText: 'No biopsy.', mm: 150, l: [{ k: 'macule', x: 120, y: 70, r: 50, hue: 'blue', s: 0.35, soft: true, irr: 0.4, seed: 3, aspect: 1.6 }] },
    inflamed: { name: 'Quiet skin, missing pulse', look: 'No purpura. Tender scalp artery, at times a dead patch of scalp; uneven arm pressures.', dark: 'The same: feel, do not look.', who: ['giant cell arteritis over 50', 'Takayasu arteritis in the young', 'Kawasaki disease (medium arteries of the heart)'], test: 'ESR, CRP, ultrasound of the temporal and armpit arteries.', punch: 0, punchText: 'Skin biopsy is useless. Temporal artery biopsy or ultrasound.', mm: 150, l: [] },
    blocked: { name: 'Cold, pale limb; dry black toe', look: 'Shiny hairless skin, dry punched-out ulcers, a sharp line between live and dead.', dark: 'Ashen or gray pallor. Compare temperature with your hand.', who: ['atherosclerosis', 'embolus', 'thromboangiitis obliterans in smokers'], test: 'Pulses, ABI, toe pressure. Vascular surgeon.', punch: 0, punchText: 'No biopsy on a limb without flow.', mm: 90, l: [{ k: 'macule', x: 108, y: 66, r: 66, hue: 'pale', s: 0.7, soft: true, seed: 2, aspect: 1.5 }, { k: 'purpura', x: 186, y: 66, r: 34, hue: 'black', s: 0.98, irr: 0.25, seed: 5 }] },
  },
};
const SIZE_NAME: Record<Size, string> = { cap: 'Capillary', small: 'Small vessel', medium: 'Medium artery', large: 'Large artery' };
const MECH_NAME: Record<Mech, string> = { leak: 'Leaks', inflamed: 'Inflamed', blocked: 'Blocked' };
const SPOT: Record<Size, [number, number, number][]> = { cap: Array.from({ length: 11 }, (_, i) => [24 + i * 31, 36, 5]), small: [[70, 95, 9], [180, 88, 9], [290, 96, 9], [125, 55, 8], [235, 55, 8]], medium: [[180, 178, 13], [146, 146, 11], [216, 146, 11]], large: [[92, 238, 15], [262, 238, 15]] };

function VesselMap({ size, mech, punch, onPick }: { size: Size; mech: Mech; punch: 0 | 1 | 2; onPick: (s: Size) => void }) {
  const T = useTone(); const t = TONES[T]; const op = (s: Size) => (s === size ? 1 : 0.32); const R = rng(size.length * 31 + mech.length);
  const art = '#c8323b', ven = '#4a66b0';
  return (
    <svg viewBox="0 0 360 256" className="h-auto w-full rounded-xl" role="group" aria-label="Vessels of the skin from capillary to artery. Tap a vessel.">
      <title>{`Skin vessels in cross-section: ${SIZE_NAME[size]}, ${MECH_NAME[mech].toLowerCase()}`}</title>
      <rect width={360} height={256} fill="#f4d3d0" /><rect width={360} height={30} fill={mix(t.base, '#c98aa0', 0.15)} /><path d="M0,30 Q15,40 30,30 T60,30 T90,30 T120,30 T150,30 T180,30 T210,30 T240,30 T270,30 T300,30 T330,30 T360,30 V0 H0Z" fill={mix(t.base, '#b86a92', 0.2)} /><rect width={360} height={7} fill={mix(t.base, '#ffffff', 0.3)} />
      <rect y={150} width={360} height={66} fill="#f8e6b6" />{Array.from({ length: 34 }, (_, i) => <circle key={i} cx={(i % 17) * 22 + (i > 16 ? 11 : 0)} cy={i > 16 ? 202 : 166} r={12} fill="#fdf3d4" stroke="#e0c684" strokeWidth={0.7} />)}
      <rect y={214} width={360} height={5} fill="#e9e2d8" /><rect y={219} width={360} height={37} fill="#b5595b" />
      <g fill="none" strokeLinecap="round" pointerEvents="none">
        <g opacity={op('cap')}>{Array.from({ length: 11 }, (_, i) => { const x = 24 + i * 31; return <g key={i}><path d={`M${x - 3},52 V38 Q${x},30 ${x + 3},38`} stroke={art} strokeWidth={size === 'cap' ? 2.6 : 1.4} /><path d={`M${x + 3},38 V58`} stroke={ven} strokeWidth={size === 'cap' ? 2.6 : 1.4} /></g>; })}</g>
        <g opacity={op('small')} strokeWidth={size === 'small' ? 5 : 3}><path d="M4,52 H356" stroke={art} strokeWidth={size === 'small' ? 4 : 2.4} /><path d="M4,60 H356" stroke={ven} strokeWidth={size === 'small' ? 4 : 2.4} />{[70, 180, 290].map((x) => <g key={x}><path d={`M${x},140 q8,-22 0,-44 t0,-42`} stroke={art} /><path d={`M${x + 9},146 q8,-24 0,-46 t0,-40`} stroke={ven} /></g>)}</g>
        <g opacity={op('medium')}><path d="M20,140 H340" stroke={art} strokeWidth={size === 'medium' ? 8 : 5} /><path d="M20,150 H340" stroke={ven} strokeWidth={size === 'medium' ? 8 : 5} /><path d="M176,232 C172,205 186,180 176,142" stroke={art} strokeWidth={size === 'medium' ? 10 : 6} /><path d="M190,232 C186,205 200,180 190,152" stroke={ven} strokeWidth={size === 'medium' ? 10 : 6} /></g>
        <g opacity={op('large')}><path d="M0,238 H360" stroke={art} strokeWidth={size === 'large' ? 20 : 14} /><path d="M0,238 H360" stroke="#f3aeb0" strokeWidth={size === 'large' ? 9 : 6} opacity={0.7} /></g>
        {SPOT[size].map(([x, y, r], i) => (
          <g key={`${size}${i}`}>
            {mech === 'inflamed' && <><circle cx={x} cy={y} r={r * 1.7} fill="#ffd24d" opacity={0.35} />{Array.from({ length: size === 'cap' ? 6 : 14 }, (_, k) => { const a = R() * 6.283, d = r * (0.7 + R() * 1); return <circle key={k} cx={x + Math.cos(a) * d} cy={y + Math.sin(a) * d} r={size === 'cap' ? 1.3 : 2} fill="#4a2a78" />; })}</>}
            {mech === 'blocked' && <path d={blob(x, y, r * 0.95, 0.35, i + 3)} fill="#2a0d12" stroke="#f3c9a0" strokeWidth={1.2} />}
            {mech === 'leak' && Array.from({ length: size === 'cap' ? 6 : 18 }, (_, k) => { const a = R() * 6.283, d = r * (0.4 + R() * 2.1); return <ellipse key={k} cx={x + Math.cos(a) * d} cy={y + Math.sin(a) * d * 0.8} rx={2} ry={1.4} fill="#a3121f" />; })}
          </g>
        ))}
      </g>
      {punch > 0 && <g pointerEvents="none"><path d={`M118,0 V${punch === 1 ? 116 : 212} H232 V0`} fill="#fff" fillOpacity={0.12} stroke="#111" strokeWidth={1.8} strokeDasharray="5 4" /><rect x={236} y={punch === 1 ? 102 : 194} width={64} height={15} rx={3} fill="#111" opacity={0.75} /><text x={241} y={punch === 1 ? 113 : 205} fontSize={10} fill="#fff">{punch === 1 ? '4 mm punch' : 'deep biopsy'}</text></g>}
      {([['cap', 26, 24], ['small', 50, 84], ['medium', 134, 80], ['large', 219, 37]] as [Size, number, number][]).map(([s, y, h]) => <rect key={s} x={0} y={y} width={360} height={h} fill="transparent" className="cursor-pointer outline-none focus-visible:stroke-primary" strokeWidth={2} {...pressable(() => onPick(s), SIZE_NAME[s])}><title>{SIZE_NAME[s]}</title></rect>)}
      <g fontSize={9} fill="#3a1418" pointerEvents="none"><text x={5} y={19}>epidermis</text><text x={5} y={84}>dermis</text><text x={5} y={186}>fat</text><text x={5} y={253} fill="#fff">below the fascia</text></g>
    </svg>
  );
}
function VesselSize() {
  const [size, setSize] = useState<Size>('small'); const [mech, setMech] = useState<Mech>('inflamed'); const s = SIGNS[size][mech];
  return (
    <Frame id="vessel-size" title="From vessel to rash" sub="Tap a vessel, then make it leak, inflame or block. The skin answers." src={['sy-cutvasc', 'sy-livedo', 'sy-retiform', 'sy-chcc18', 'sy-calci25', 'sy-dada2']}>
      <Presets on={s.name} items={([['small', 'inflamed'], ['small', 'blocked'], ['medium', 'inflamed'], ['medium', 'blocked'], ['cap', 'leak']] as [Size, Mech][]).map(([a, b]) => ({ l: SIGNS[a][b].name, v: [a, b] as [Size, Mech] }))} onPick={([a, b]) => { setSize(a); setMech(b); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <VesselMap size={size} mech={mech} punch={s.punch} onPick={setSize} />
          <Segmented label="Which vessel?" value={size} onChange={setSize} options={(Object.keys(SIZE_NAME) as Size[]).map((v) => ({ v, l: SIZE_NAME[v] }))} />
          <Segmented label="What goes wrong?" value={mech} onChange={setMech} options={(Object.keys(MECH_NAME) as Mech[]).map((v) => ({ v, l: MECH_NAME[v] }))} />
        </div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          <SkinPatch lesions={s.extra === 'broken' ? [] : s.l} mm={s.mm} h={150} title={`Skin over the vessel: ${s.name}`}>
            {s.extra === 'broken' && <Net broken />}{s.extra === 'ret' && <Retiform size={size === 'medium' ? 0.8 : 1} />}
          </SkinPatch>
          {s.extra === 'broken' && <SkinPatch lesions={s.l} mm={s.mm} h={132} title="Nodules and a punched-out ulcer along the same artery" />}
          <ToneBar />
          <h4 className="text-base font-semibold">{s.name}</h4>
          <Row k="Look">{s.look}</Row><Row k="On dark skin">{s.dark}</Row><Row k="Think of">{s.who.join('; ')}</Row><Row k="First test">{s.test}</Row><Row k="Biopsy">{s.punchText}</Row>
        </div>
      </div>
      <details className="mt-3 rounded-xl bg-muted/50 p-3 text-sm"><summary className="cursor-pointer font-medium">Compare the two nets</summary><div className="mt-2 grid grid-cols-2 gap-3"><div><SkinPatch lesions={[]} mm={120} title="Livedo reticularis: whole rings"><Net broken={false} /></SkinPatch><p className="mt-1 text-xs"><b>Reticularis.</b> Whole soft rings. Warm the leg and they go. Usually harmless.</p></div><div><SkinPatch lesions={[]} mm={120} title="Livedo racemosa: broken rings"><Net broken /></SkinPatch><p className="mt-1 text-xs"><b>Racemosa.</b> Broken thick rings that stay. An artery is narrowed.</p></div></div></details>
    </Frame>
  );
}

/* ───────────── 2. purpura-path ───────────── */
const PP: { l: string; v: PurpuraIn }[] = [
  { l: 'Boy, 6, raised spots', v: { form: 'palpable', fever: false, ill: false, platelets: 380, clotting: false, age: 6 } },
  { l: 'Girl, 3, ill for 6 hours', v: { form: 'flat', fever: true, ill: true, platelets: 90, clotting: true, age: 3 } },
  { l: 'Man, 44, count 12', v: { form: 'flat', fever: false, ill: false, platelets: 12, clotting: false, age: 44 } },
  { l: 'Day 4 of warfarin', v: { form: 'retiform', fever: false, ill: false, platelets: 210, clotting: true, age: 62 } },
  { l: 'Woman, 55, crops on shins', v: { form: 'palpable', fever: false, ill: false, platelets: 260, clotting: false, age: 55 } },
];
function PurpuraPath() {
  const [q, setQ] = useState<PurpuraIn>(PP[0].v); const [on, setOn] = useState(PP[0].l); const set = (p: Partial<PurpuraIn>) => { setQ({ ...q, ...p }); setOn(''); }; const r = purpuraCall(q);
  return (
    <Frame id="purpura-path" title="Purple spots: what now?" sub="Press, feel, look at the edge, then read two numbers." src={['sy-cutvasc', 'sy-retiform', 'sy-warf', 'sy-ankara']}>
      <Presets items={PP} on={on} onPick={(v, l) => { setQ(v); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch mm={q.form === 'retiform' ? 90 : 60} title={`Purpura, ${q.form}`} lesions={q.form === 'palpable' ? palpable : q.form === 'flat' ? dots(q.platelets < 50 ? 110 : 50, 6, 1.2, q.ill ? 7 : 2.8, { k: 'purpura', hue: 'violet', s: 0.8, irr: 0.35 }, 2) : []}>{q.form === 'retiform' && <Retiform />}</SkinPatch><ToneBar />
          <Segmented label="What do you see and feel?" value={q.form} onChange={(form) => set({ form })} options={[{ v: 'flat', l: 'Flat' }, { v: 'palpable', l: 'Raised' }, { v: 'retiform', l: 'Branching' }]} />
          <Slider label="Age" value={q.age} min={0} max={90} unit=" y" onChange={(age) => set({ age })} />
          <Slider label="Platelets" value={q.platelets} min={2} max={500} unit=" x10⁹/L" onChange={(platelets) => set({ platelets })} hint="normal 150 to 400" />
          <div className="grid gap-2 sm:grid-cols-3"><Toggle label="Fever" on={q.fever} onChange={(fever) => set({ fever })} /><Toggle label="Looks ill" on={q.ill} onChange={(ill) => set({ ill })} /><Toggle label="Clotting off" on={q.clotting} onChange={(clotting) => set({ clotting })} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={r.tone} title={r.title}>{r.why}</Verdict>
          <div><h4 className="mb-1 text-sm font-semibold">Do, in this order</h4><ol className="list-decimal space-y-1 pl-5 text-sm">{r.now.map((x) => <li key={x}>{x}</li>)}</ol></div>
          <div><h4 className="mb-1 text-sm font-semibold">Think of</h4><div className="flex flex-wrap gap-1.5">{r.think.map((x) => <span key={x} className="rounded-full bg-muted px-2.5 py-1 text-xs">{x}</span>)}</div></div>
          {r.pointer && <p className="text-sm text-muted-foreground">{r.pointer}.</p>}
          <p className="text-xs text-muted-foreground">Order of the rules: ill first, then clotting, then platelets, then shape. Change one switch to see which rule fired.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. hsp-followup ───────────── */
function HspFollowup() {
  const [day, setDay] = useState(21); const [kg, setKg] = useState(22); const [adult, setAdult] = useState(false); const [upcr, setUpcr] = useState(0.1); const [weeks, setWeeks] = useState(1); const [egfr, setEgfr] = useState(110);
  const [f, setF] = useState(['purpura', 'joints']); const [on, setOn] = useState('');
  const b = igavBiopsy({ adult, upcr, weeks, egfr }); const kidney = upcr >= 0.2 || egfr < (adult ? 60 : 90); const met = igavMeets({ purpura: f.includes('purpura'), belly: f.includes('belly'), joints: f.includes('joints'), kidney: f.includes('kidney') || kidney, biopsy: f.includes('biopsy') }); const p = igavPred(kg); const next = visitDays.find((v) => v > day);
  return (
    <Frame id="hsp-followup" title="IgA vasculitis: the next six months" sub="The rash is the easy part. Move the day and the urine result." src={['sy-ankara', 'sy-ipna', 'sy-kdigo25', 'sy-afpigav', 'sy-uk24']}>
      <Presets on={on} items={[{ l: 'Child, clean urine', v: [21, 22, 0, 0.1, 1, 110] }, { l: 'Child, protein for 3 weeks', v: [40, 26, 0, 1.4, 3, 105] }, { l: 'Child, nephrotic', v: [30, 30, 0, 3.2, 1, 80] }, { l: 'Adult, 0.8 for 6 weeks', v: [60, 78, 1, 0.8, 6, 82] }]} onPick={([d, k, a, u, w, e], l) => { setDay(d); setKg(k); setAdult(a === 1); setUpcr(u); setWeeks(w); setEgfr(e); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div><div className="mb-1 text-sm font-medium">Is it IgA vasculitis? (2010 criteria)</div><div className="flex flex-wrap gap-1.5">{[['purpura', 'Purpura, mostly legs, platelets normal'], ['belly', 'Diffuse belly pain'], ['joints', 'Arthritis or joint pain'], ['kidney', 'Blood or protein in urine'], ['biopsy', 'IgA on biopsy']].map(([id, l]) => <Chip key={id} on={f.includes(id)} onClick={() => setF(flip(f, id))}>{l}</Chip>)}</div><p className="mt-1.5 text-sm" aria-live="polite">{met ? <b style={{ color: GREEN }}>Criteria met: the purpura plus at least one other.</b> : f.includes('purpura') ? 'Purpura alone is not enough: one more feature is needed.' : 'Leg purpura is mandatory.'}</p></div>
          <Plot x={[0, 180]} y={[0, 100]} xTicks={[0, 30, 60, 90, 120, 150, 180]} yTicks={[0, 25, 50, 75, 100]} xLabel="Days since the rash began" yLabel="Kidney disease seen, %" title="Share of kidney involvement that has appeared, with monthly visits">
            {(sx, sy) => <g><path d={pathOf(Array.from({ length: 91 }, (_, i) => [i * 2, kidneySeen(i * 2)]), sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2.5} />{[[42, 91], [180, 97]].map(([d, v]) => <g key={d}><circle cx={sx(d)} cy={sy(v)} r={4} fill={VIOLET} /><text x={sx(d) - 4} y={sy(v) + 15} textAnchor="end" fontSize={10} fill="currentColor">{`${v}%`}</text></g>)}{visitDays.map((v) => <g key={v}><path d={`M${sx(v)},${sy(0) - 9} l5,9 h-10z`} fill={v <= day ? GREEN : 'none'} stroke={GREEN} strokeWidth={1.4} /></g>)}<line x1={sx(day)} x2={sx(day)} y1={sy(100)} y2={sy(0)} stroke={RED} strokeWidth={1.6} strokeDasharray="4 3" /></g>}
          </Plot>
          <p className="text-xs text-muted-foreground">Violet dots are published; the line between them is drawn. Green triangles: urine and blood pressure, at least monthly.</p>
          <Slider label="Day of illness" value={day} min={0} max={180} onChange={(v) => { setDay(v); setOn(''); }} />
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented value={adult ? 'adult' : 'child'} onChange={(v) => { setAdult(v === 'adult'); setOn(''); }} options={[{ v: 'child', l: 'Child' }, { v: 'adult', l: 'Adult' }]} />
          <Slider label="Urine protein to creatinine" value={upcr} min={0} max={5} step={0.1} unit=" mg/mg" onChange={(v) => { setUpcr(v); setOn(''); }} hint="normal under 0.2" />
          <Slider label="Protein has lasted" value={weeks} min={0} max={16} unit=" weeks" onChange={(v) => { setWeeks(v); setOn(''); }} />
          <Slider label="eGFR" value={egfr} min={15} max={140} unit=" mL/min/1.73 m²" onChange={(v) => { setEgfr(v); setOn(''); }} />
          <Slider label="Weight" value={kg} min={8} max={110} unit=" kg" onChange={(v) => { setKg(v); setOn(''); }} />
          <Verdict tone={b.tone} title={b.title}>{b.why}</Verdict>
          <Row k="Next visit">{kidney ? 'Monthly for 6 months, every 3 months for 6 more, then twice a year for at least 5 years.' : next ? `About day ${next}: urine dipstick, ratio if positive, blood pressure.` : 'Month 6 reached with clean urine: stop routine tests. Come back for new purpura.'}</Row>
          <Row k="Joints, skin">Rest and acetaminophen. No steroid.</Row>
          <Row k="Severe gut or testis">Prednisone {p[0] === p[1] ? `${p[0]}` : `${p[0]} to ${p[1]}`} mg a day (1 to 2 mg/kg, maximum 60) for 1 to 2 weeks. Colic or blood: ultrasound first.</Row>
          <Row k="Kidneys">{kidney ? 'Proven nephritis: nephrology decides on steroid and a renin-angiotensin blocker.' : 'Do not give steroids as protection. They do not work for that.'}</Row>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. pg-score ───────────── */
const PGP: { l: string; v: string[]; say: string }[] = [
  { l: 'Colitis, fast ulcer', v: ['prog', 'excl', 'rim', 'pain', 'under', 'sys', 'histo', 'irreg', 'trauma'], say: 'Meets both sets. Treat now, and do not debride.' },
  { l: 'Vein ulcer', v: ['irreg', 'histo'], say: 'Slow, sloping, over the inner ankle with a brown stain. Measure the ABI and compress.' },
  { l: 'ANCA vasculitis', v: ['prog', 'rim', 'pain', 'histo', 'resp', 'irreg'], say: 'Scores high and is not pyoderma gangrenosum. Kidney, lung and ANCA tell them apart.' },
  { l: 'Self-made wound', v: ['irreg', 'trauma', 'pain'], say: 'Straight or geometric edges within reach of the dominant hand; heals under a sealed dressing.' },
  { l: 'After breast surgery', v: ['prog', 'excl', 'rim', 'pain', 'trauma', 'histo', 'under'], say: '"Wound infection" that grows after each debridement, cultures clean, nipple spared.' },
];
function PgScore() {
  const [s, setS] = useState<string[]>(PGP[0].v); const [on, setOn] = useState(PGP[0].l); const [plan, setPlan] = useState<'none' | 'calm' | 'cut'>('none'); const [wk, setWk] = useState(0); const [kg, setKg] = useState(70); const T = useTone();
  const has = (i: string) => s.includes(i); const pts = paracelsus(s); const d = delphi(s); const say = PGP.find((x) => x.l === on)?.say; const w = ulcerWidth(wk, plan); const r = w; const cx = 120, cy = 72; const irr = has('irreg') ? 0.55 : 0.1;
  const rim = has('rim') ? lesionColor(T, 'violet', 0.85) : lesionColor(T, 'brown', 0.35);
  const minor = d.list.filter((x) => x.on).map((x) => x.label); const manual = ['pustule', 'multi', 'scar'];
  return (
    <Frame id="pg-score" title="Is it pyoderma gangrenosum?" sub="Build the ulcer, count both scores, then see what the knife does." src={['sy-paracel', 'sy-delphi18', 'sy-pgcrit', 'sy-pgrev', 'sy-stopgap']}>
      <Presets items={PGP} on={on} onPick={(v, l) => { setS(v); setOn(l); setWk(0); setPlan('none'); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={has('rim') ? [{ k: 'macule', x: cx, y: cy, r: Math.min(70, r * 1.35), hue: 'red', s: 0.55, soft: true, irr, seed: 21, aspect: 1.2 }] : []} mm={120} title={`Drawn ulcer, ${w} mm wide at week ${wk}`}>
            <path d={blob(cx, cy, r * 1.15, irr, 21, 1.2)} fill={rim} /><path d={blob(cx, cy, r * 0.96, irr, 21, 1.2)} fill="#5d1a1e" /><path d={blob(cx + 1.5, cy + 2, r * (has('under') ? 0.86 : 0.93), irr * 1.1, 21, 1.2)} fill="#a5423c" /><path d={blob(cx - r * 0.2, cy + r * 0.12, r * 0.42, 0.7, 9, 1.4)} fill="#dcc583" opacity={0.85} /><path d={blob(cx + r * 0.42, cy - r * 0.25, r * 0.2, 0.7, 14, 1.2)} fill="#dcc583" opacity={0.7} />
            {has('under') && <g><path d={blob(cx, cy, r * 1.07, irr, 21, 1.2)} fill="none" stroke="#fff" strokeOpacity={0.6} strokeWidth={1} strokeDasharray="3 3" /><path d={`M${cx + r * 0.55},${cy + r * 0.3} L${Math.min(232, cx + r * 1.75)},${Math.min(132, cy + r * 0.8)}`} stroke="#cfd6de" strokeWidth={2.6} strokeLinecap="round" /></g>}
            {has('resp') && <g stroke="#f7d9d0" strokeWidth={1.4} opacity={0.75}>{[0, 1, 2, 3, 4].map((k) => { const a = (k / 5) * 6.283; return <path key={k} d={`M${cx + Math.cos(a) * r * 1.05},${cy + Math.sin(a) * r * 0.9} L${cx + Math.cos(a) * r * 0.6},${cy + Math.sin(a) * r * 0.5}`} />; })}</g>}
          </SkinPatch>
          <p className="text-xs text-muted-foreground">{has('under') ? 'The gray probe slides under the rim up to the dashed line. ' : ''}{T > 2 ? 'On this skin the rim is slate to black-violet and the erythema around it is faint.' : 'The rim is dusky violet with erythema around it.'}</p><ToneBar />
          <Segmented label="Now treat it" value={plan} onChange={(v) => { setPlan(v); if (wk === 0) setWk(4); }} options={[{ v: 'none', l: 'Nothing' }, { v: 'cut', l: 'Debride the edge' }, { v: 'calm', l: 'Immunosuppress' }]} />
          <Slider label="Week" value={wk} min={0} max={12} onChange={setWk} />
          <Verdict tone={plan === 'cut' && wk > 0 ? 'stop' : plan === 'calm' ? 'ok' : 'info'} title={`${w} mm across (30 mm at the start)`}>{plan === 'cut' && wk > 0 ? 'The cut is an injury, and the injury calls more neutrophils. Every debridement of an inflamed rim enlarges the ulcer. Teaching model.' : plan === 'calm' ? 'The violet fades first, then thin strings of new skin cross the floor. In STOP GAP 47% had healed at 6 months on either drug. Teaching model.' : 'Left alone, the rim keeps moving. Teaching model.'}</Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          {say && <p className="rounded-xl bg-muted/60 p-2.5 text-sm"><b>{on}.</b> {say}</p>}
          <div className="space-y-1">{PARACELSUS.map((i) => <button key={i.id} type="button" aria-pressed={has(i.id)} onClick={() => { setS(flip(s, i.id)); setOn(''); }} className={cn('flex w-full items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-sm transition', has(i.id) ? 'border-primary bg-primary/10' : 'hover:bg-muted')}><span className="flex h-6 w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white" style={{ background: has(i.id) ? VIOLET : 'hsl(220 9% 60%)' }}>{i.pts}</span><span className="min-w-0"><b className="font-medium">{i.label}</b>{i.hint && <span className="text-xs text-muted-foreground"> {i.hint}</span>}</span></button>)}</div>
          <div><div className="mb-1 text-xs font-medium text-muted-foreground">Only in the Delphi list</div><div className="flex flex-wrap gap-1.5">{DELPHI.filter((x) => manual.includes(x.id)).map((x) => <Chip key={x.id} on={has(x.id)} onClick={() => { setS(flip(s, x.id)); setOn(''); }}>{x.label}</Chip>)}</div></div>
          <div className="grid grid-cols-2 gap-2"><Stat label="PARACELSUS (10 or more of 20)" value={pts} tone={pts >= 10 ? VIOLET : undefined} /><Stat label="Delphi minor (4 or more of 8)" value={`${d.minor}${d.major ? ' + biopsy' : ', no biopsy'}`} tone={d.met ? VIOLET : undefined} /></div>
          <Verdict tone={!has('excl') ? 'stop' : d.met && pts >= 10 ? 'ok' : pts >= 10 || d.met ? 'warn' : 'info'} title={!has('excl') ? 'Mimics not excluded: no score counts yet' : d.met && pts >= 10 ? 'Both sets agree: treat as pyoderma gangrenosum' : pts >= 10 || d.met ? 'The sets disagree: get what is missing' : 'Unlikely: look for another cause'}>
            {!has('excl') ? 'Tissue culture (bacteria, mycobacteria, fungi), herpes PCR, pulses with ABI, ANCA, antiphospholipid antibodies, biopsy for cancer. In one cohort 95% of other ulcers also reached 10 PARACELSUS points.' : <>Delphi points present: {minor.length ? minor.join('; ') : 'none'}.{!d.major && ' It needs an edge biopsy with neutrophils.'}</>}
          </Verdict>
          <Slider label="Weight" value={kg} min={20} max={150} unit=" kg" onChange={setKg} />
          <p className="text-sm">Trial doses at this weight: prednisolone <b>{pgDose(kg).pred} mg</b> a day (0.75 mg/kg, maximum 75) or ciclosporin <b>{pgDose(kg).cyc} mg</b> a day (4 mg/kg, maximum 400). Bowel disease: infliximab <b>{Math.round(kg * 5)} mg</b> (5 mg/kg).</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. pathergy-clock ───────────── */
function PathergyClock() {
  const [h, setH] = useState(0); const [who, setWho] = useState<'pos' | 'neg'>('pos'); const [s, setS] = useState(['oral', 'genital', 'skin']); const mm = pathergyMm(h, who === 'pos'); const read = pathergyRead(h, who === 'pos'); const total = icbd(s) + (h >= 48 && who === 'pos' && !s.includes('path') ? 1 : 0); const T = useTone();
  const l: Lesion[] = h === 0 ? [] : [...(who === 'pos' ? [{ k: 'macule', x: 120, y: 68, r: mm * 9, hue: 'red', s: 0.6, soft: true, irr: 0.15, seed: 3 } as Lesion, { k: 'papule', x: 120, y: 68, r: mm * 5, hue: 'red', s: 0.75, irr: 0.08, seed: 4 } as Lesion] : mm > 0 ? [{ k: 'macule', x: 120, y: 68, r: 4 + mm * 8, hue: 'red', s: 0.4, soft: true, seed: 3 } as Lesion] : []), ...(who === 'pos' && h >= 30 ? [{ k: 'pustule', x: 120, y: 68, r: 3 + (Math.min(h, 48) - 30) * 0.4, seed: 5 } as Lesion] : []), { k: 'purpura', x: 120, y: 68, r: 1.6, hue: 'black', s: 0.9, seed: 7 }];
  return (
    <Frame id="pathergy-clock" title="The needle test, hour by hour" sub="Prick the forearm, wait two days, then score the patient." src={['sy-behchild', 'sy-behcrit', 'sy-behrx', 'sy-apremi']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={l} mm={24} title={`Forearm ${h} hours after the needle: ${mm} mm`}>{h < 2 && <g><path d="M120,68 L196,18" stroke="#c3cbd4" strokeWidth={3.2} strokeLinecap="round" /><path d="M120,68 L196,18" stroke="#fff" strokeWidth={0.9} /><rect x={190} y={2} width={34} height={14} rx={2} fill="#e8b84a" transform="rotate(-33 196 16)" /></g>}</SkinPatch><ToneBar />
          <Segmented value={who} onChange={setWho} options={[{ v: 'pos', l: 'Reactive patient' }, { v: 'neg', l: 'Ordinary skin' }]} />
          <Slider label="Hours after the needle" value={h} min={0} max={72} onChange={setH} />
          <Button variant="outline" onClick={() => setH(48)}><Eye className="h-4 w-4" /> Read at 48 hours</Button>
          <Verdict tone={read === 'early' ? 'info' : read === 'pos' ? 'warn' : 'ok'} title={read === 'early' ? 'Too early to read' : read === 'pos' ? `Positive: ${mm} mm papule${h >= 30 ? ' with a pustule' : ''}` : 'Negative: only the prick mark'}>{read === 'early' ? 'Any prick makes a small bump on day 1.' : read === 'pos' ? `Neutrophils answered a needle as if it were a germ.${T > 2 ? ' On this skin the halo is violet-brown: feel the papule.' : ''} Also seen in pyoderma gangrenosum and Sweet syndrome.` : 'This excludes nothing. Many patients in northern Europe and the US never react.'}</Verdict>
          <p className="text-xs text-muted-foreground">Method: 20-gauge needle, oblique, hairless forearm, two or more pricks, read at 48 hours. The growth between is drawn, not measured.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="text-sm font-medium">International criteria for Behçet disease: tap what is present</div>
          <div className="grid gap-1.5 sm:grid-cols-2">{ICBD.map((i) => <button key={i.id} type="button" aria-pressed={s.includes(i.id)} onClick={() => setS(flip(s, i.id))} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-sm transition', s.includes(i.id) ? 'border-primary bg-primary/10' : 'hover:bg-muted')}><b>{i.pts}</b> · {i.label}{i.hint && <span className="block text-xs text-muted-foreground">{i.hint}</span>}</button>)}</div>
          <Stat label="ICBD points (4 classify)" value={total} tone={total >= 4 ? VIOLET : undefined} />
          <Verdict tone={s.includes('eye') || s.includes('neuro') || s.includes('vasc') ? 'stop' : total >= 4 ? 'warn' : 'info'} title={total >= 4 ? 'Classifies as Behçet disease' : `${4 - total} more point${4 - total === 1 ? '' : 's'} needed`}>
            {s.includes('eye') ? 'Eye disease: ophthalmology today. Azathioprine 2.5 mg/kg a day with a TNF inhibitor or interferon saves sight. ' : ''}{s.includes('vasc') ? 'Vessel disease: immunosuppress first; anticoagulation alone does not stop these clots. ' : ''}{s.includes('neuro') ? 'Nerve signs: MRI and neurology now. ' : ''}{!s.some((x) => ['eye', 'vasc', 'neuro'].includes(x)) && (total >= 4 ? 'Skin and mouth only: topical steroid and colchicine; apremilast 30 mg twice a day for adults with mouth ulcers. Book an eye exam anyway.' : 'Look for other causes of mouth ulcers: iron, B12, celiac and Crohn disease, herpes, HIV.')}
          </Verdict>
          {!s.includes('oral') && <p className="text-sm">The older ISG criteria need mouth ulcers at least three times a year. Without them they cannot be met.</p>}
          <Button variant="outline" onClick={() => { setS([]); setH(0); }}><RotateCcw className="h-4 w-4" /> Clear</Button>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. clue-board ───────────── */
type Sys = 'liver' | 'kidney' | 'gland' | 'food' | 'cancer' | 'immune' | 'vessel';
const SYS: Record<Sys, [string, string]> = { liver: ['Liver', 'hsl(42 85% 42%)'], kidney: ['Kidney', 'hsl(205 70% 45%)'], gland: ['Glands and lipids', 'hsl(265 55% 55%)'], food: ['Nutrition', 'hsl(130 50% 36%)'], cancer: ['Cancer', 'hsl(345 70% 47%)'], immune: ['Immune', 'hsl(20 80% 46%)'], vessel: ['Vessels', 'hsl(310 45% 45%)'] };
interface Clue { id: string; at: string; sys: Sys; sign: string; dis: string; test: string; dark: string; mm: number; l: Lesion[]; net?: boolean; art?: 'nail' | 'crease' }
const some = (n: number, seed: number, r0: number, r1: number, l: Omit<Lesion, 'x' | 'y' | 'r'>, gap = 3) => dots(n, seed, r0, r1, l, gap);
const plaqueAt = (x: number, y: number, r: number, l: Partial<Lesion>): Lesion => ({ k: 'plaque', x, y, r, irr: 0.35, seed: Math.round(x + y), ...l });
const CLUES: Clue[] = [
  { id: 'xanthelasma', at: 'midface', sys: 'gland', sign: 'Soft yellow plaques at the inner eyelids', dis: 'Xanthelasma', test: 'Fasting lipid panel. Nearly half have a lipid disorder.', dark: 'Yellow to orange-brown; stretch the lid to see it.', mm: 40, l: [plaqueAt(80, 66, 24, { hue: 'yellow', s: 0.75, aspect: 1.7 }), plaqueAt(170, 62, 18, { hue: 'yellow', s: 0.7, aspect: 1.7 })] },
  { id: 'spider', at: 'chest', sys: 'liver', sign: 'Red spots with thin legs that fill from the center after pressure', dis: 'Spider angiomas of cirrhosis', test: 'Liver tests, platelets, INR, ultrasound. A few are normal in children and pregnancy.', dark: 'Hard to see: press with a glass slide and watch the refill.', mm: 50, l: [[60, 40, 20], [150, 60, 25], [205, 104, 16], [90, 104, 17]].map(([x, y, r], i) => ({ k: 'spider', x, y, r, seed: i + 3 })) },
  { id: 'palms', at: 'palm', sys: 'liver', sign: 'Flushed heel and edge of the palms, pale center', dis: 'Palmar erythema of liver disease', test: 'Liver tests; also thyroid, pregnancy and rheumatoid arthritis.', dark: 'Palms carry little pigment, so it shows here on every tone.', mm: 90, l: [{ k: 'macule', x: 60, y: 96, r: 42, hue: 'red', s: 0.6, soft: true, irr: 0.4, seed: 3, aspect: 1.2 }, { k: 'macule', x: 186, y: 90, r: 38, hue: 'red', s: 0.6, soft: true, irr: 0.4, seed: 8 }] },
  { id: 'pct', at: 'handB', sys: 'liver', sign: 'Fragile skin, blisters, scabs and milia on the backs of the hands', dis: 'Porphyria cutanea tarda', test: 'Urine porphyrins, ferritin, hepatitis C, HIV.', dark: 'Dark, thick scars and spots dominate.', mm: 70, l: [{ k: 'bulla', x: 70, y: 50, r: 17, seed: 4 }, { k: 'erosion', x: 140, y: 84, r: 15, seed: 5, irr: 0.3 }, { k: 'crust', x: 192, y: 48, r: 12, seed: 6, irr: 0.3 }, ...some(8, 8, 2, 3, { k: 'closed' }, 16), { k: 'scar', x: 60, y: 104, r: 14, seed: 9 }] },
  { id: 'uremic', at: 'upperBack', sys: 'kidney', sign: 'Scratch lines and dark nodules around a clean center of the back', dis: 'Itch of chronic kidney disease', test: 'Creatinine, urea, calcium, phosphate, PTH.', dark: 'Nodules turn nearly black, scratch marks heal pale or dark.', mm: 120, l: [...some(6, 14, 4, 7, { k: 'nodule', hue: 'brown', s: 0.8 }, 20), ...[20, 50, 80, 170, 200].map((x, i): Lesion => ({ k: 'excoriation', x, y: 30 + i * 18, r: 16, rot: 60 + i * 9, seed: i + 2 }))] },
  { id: 'calci', at: 'thighF', sys: 'kidney', sign: 'Rock-hard, agonizing violet plaques that turn black, on dialysis', dis: 'Calciphylaxis', test: 'Calcium, phosphate, PTH. Stop warfarin and vitamin D.', dark: 'Black-brown; hardness and pain give it away.', mm: 150, l: [plaqueAt(110, 66, 44, { hue: 'violet', s: 0.6, irr: 0.6, aspect: 1.5 }), { k: 'purpura', x: 116, y: 68, r: 24, hue: 'black', s: 0.95, irr: 0.7, seed: 5, aspect: 1.5 }] },
  { id: 'nails', at: 'wrist', sys: 'kidney', sign: 'Nails white at the base and brown at the tip', dis: 'Half-and-half nails of kidney disease', test: 'Creatinine and urinalysis.', dark: 'The brown half can look like ordinary nail pigment: the straight border is the clue.', mm: 30, l: [], art: 'nail' },
  { id: 'acanth', at: 'nape', sys: 'gland', sign: 'Velvety dark thickening of the folds', dis: 'Acanthosis nigricans of insulin resistance', test: 'A1C, lipids, ALT, blood pressure.', dark: 'Almost black. Feel the velvet; it does not wash off.', mm: 90, l: [{ k: 'lichenified', x: 120, y: 64, r: 58, hue: 'brown', s: 1, seed: 3, irr: 0.25, aspect: 1.7 }, { k: 'macule', x: 120, y: 64, r: 44, hue: 'brown', s: 0.8, soft: true, seed: 4, irr: 0.3, aspect: 1.8 }, { k: 'lichenified', x: 120, y: 64, r: 44, hue: 'black', s: 0.6, seed: 5, irr: 0.3, aspect: 1.8 }] },
  { id: 'eruptive', at: 'buttocks', sys: 'gland', sign: 'A crop of 1 to 4 mm yellow-red firm bumps', dis: 'Eruptive xanthomas: very high triglycerides', test: 'Triglycerides and glucose today; lipase with belly pain.', dark: 'Brown bumps with a yellow heart: stretch the skin.', mm: 50, l: some(38, 17, 5, 9, { k: 'papule', hue: 'yellow', s: 0.8, flare: 0.35 }, 3) },
  { id: 'dermopathy', at: 'shin', sys: 'gland', sign: 'Small brown, slightly sunken spots on both shins', dis: 'Diabetic dermopathy', test: 'A1C; check retina, kidney and nerves.', dark: 'Dark brown to black spots.', mm: 90, l: some(15, 23, 6, 12, { k: 'macule', hue: 'brown', s: 0.65, irr: 0.25 }, 8) },
  { id: 'myx', at: 'shin', sys: 'gland', sign: 'Firm orange-peel plaques on the shins that do not pit', dis: 'Thyroid dermopathy (Graves disease)', test: 'TSH, TSH-receptor antibodies, eye exam.', dark: 'Violet-brown to gray. Press: no pit.', mm: 110, l: [plaqueAt(110, 66, 50, { hue: 'violet', s: 0.4, aspect: 1.5 }), ...scatter(42, 7, { x: 48, y: 26, w: 128, h: 84 }, 1.2, 1.8, 7).map((p): Lesion => ({ k: 'purpura', x: p.x, y: p.y, r: p.r, hue: 'brown', s: 0.8, seed: p.seed }))] },
  { id: 'addison', at: 'palm', sys: 'gland', sign: 'Palm creases, scars and gums grow darker', dis: 'Addison disease', test: 'Morning cortisol with ACTH; sodium, potassium. Sick: hydrocortisone first.', dark: 'Dark creases can be normal. New dark creases, scars and gum patches are not.', mm: 90, l: [], art: 'crease' },
  { id: 'scleredema', at: 'upperBack', sys: 'gland', sign: 'Wood-hard, thick upper back and neck', dis: 'Scleredema of diabetes', test: 'A1C; serum electrophoresis; recent streptococcus in a child.', dark: 'No color change: pinch it, the skin does not lift.', mm: 200, l: [{ k: 'plaque', x: 120, y: 66, r: 56, hue: 'pale', s: 0.5, soft: true, seed: 3, irr: 0.15, aspect: 1.7 }] },
  { id: 'bulla', at: 'foot', sys: 'gland', sign: 'Painless tense blisters on the feet overnight, calm skin around', dis: 'Diabetic bullae', test: 'A1C; biopsy with immunofluorescence if they recur.', dark: 'Clear or blood-stained; leaves a dark mark.', mm: 80, l: [{ k: 'bulla', x: 82, y: 60, r: 32, seed: 4, aspect: 1.2 }, { k: 'bulla', x: 172, y: 82, r: 21, seed: 8 }] },
  { id: 'nme', at: 'groin', sys: 'cancer', sign: 'Eroded, crusted rings that spread through the groin, with weight loss', dis: 'Glucagonoma (necrolytic migratory erythema)', test: 'Glucagon over 1,000 pg/mL, then pancreas CT.', dark: 'Dark brown crusted arcs with raw edges.', mm: 150, l: [{ k: 'ring', x: 80, y: 60, r: 42, hue: 'red', s: 0.75, irr: 0.45, seed: 4, scale: 'collarette' }, { k: 'ring', x: 168, y: 74, r: 45, hue: 'red', s: 0.75, irr: 0.5, seed: 9, scale: 'collarette' }, { k: 'erosion', x: 122, y: 40, r: 13, irr: 0.5, seed: 5 }, { k: 'crust', x: 128, y: 100, r: 12, irr: 0.5, seed: 7 }] },
  { id: 'zinc', at: 'chin', sys: 'food', sign: 'Sharp, crusted plaques around mouth, anus, hands and feet', dis: 'Zinc deficiency', test: 'Plasma zinc, alkaline phosphatase. Start zinc the same day.', dark: 'Violet-brown to black crusted plaques; new skin underneath is pale.', mm: 60, l: [plaqueAt(78, 66, 40, { hue: 'red', s: 0.75, irr: 0.45, scale: 'honey', aspect: 1.2 }), plaqueAt(178, 74, 33, { hue: 'red', s: 0.75, irr: 0.45, scale: 'keratotic' })] },
  { id: 'pellagra', at: 'neck', sys: 'food', sign: 'A dark, scaly collar where the sun reaches', dis: 'Pellagra: niacin deficiency', test: 'Clinical; ask about alcohol and isoniazid. Nicotinamide 100 mg three times a day.', dark: 'Blackened, cracked, varnished skin with a sharp edge.', mm: 150, l: [{ k: 'plaque', x: 120, y: 66, r: 40, hue: 'brown', s: 0.9, seed: 3, irr: 0.12, aspect: 2.8, scale: 'keratotic' }] },
  { id: 'scurvy', at: 'thighF', sys: 'food', sign: 'Blood dots around follicles with corkscrew hairs', dis: 'Scurvy', test: 'Plasma vitamin C under 0.2 mg/dL; treat at once.', dark: 'Dark dots; the coiled hair under a dermatoscope settles it.', mm: 24, l: scatter(17, 31, BOX, 8, 11, 8).flatMap((p): Lesion[] => [{ k: 'purpura', x: p.x, y: p.y, r: p.r, hue: 'violet', s: 0.75, irr: 0.2, seed: p.seed }, { k: 'papule', x: p.x, y: p.y, r: 3.5, hue: 'brown', s: 0.5, seed: p.seed }]) },
  { id: 'kwash', at: 'ankle', sys: 'food', sign: 'Puffy feet, shiny dark skin that peels like old paint', dis: 'Kwashiorkor: protein deficiency', test: 'Weight, arm circumference, albumin, glucose. Refeed slowly.', dark: 'Black glossy sheets lift and leave pale skin.', mm: 100, l: [plaqueAt(70, 56, 34, { hue: 'black', s: 0.6, irr: 0.6, aspect: 1.3 }), plaqueAt(160, 86, 38, { hue: 'black', s: 0.6, irr: 0.6, aspect: 1.3 }), { k: 'macule', x: 150, y: 40, r: 18, hue: 'pale', s: 0.9, irr: 0.6, seed: 5 }, { k: 'macule', x: 84, y: 104, r: 16, hue: 'pale', s: 0.9, irr: 0.6, seed: 8 }] },
  { id: 'malig', at: 'axilla', sys: 'cancer', sign: 'Velvety folds that appear within weeks, with warty lips and palms and weight loss', dis: 'Malignant acanthosis: stomach cancer', test: 'Gastroscopy and CT. Skin comes first in 58%.', dark: 'Same as benign: speed, mouth and weight loss separate them.', mm: 90, l: [{ k: 'lichenified', x: 120, y: 66, r: 58, hue: 'black', s: 0.9, seed: 3, irr: 0.3, aspect: 1.6 }, ...scatter(22, 19, { x: 40, y: 20, w: 160, h: 92 }, 4, 8, 4).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, hue: 'brown', s: 0.9, irr: 0.4, seed: p.seed }))] },
  { id: 'leser', at: 'lowerBack', sys: 'cancer', sign: 'Dozens of waxy brown keratoses in a few weeks, itchy', dis: 'Leser-Trélat sign: possible adenocarcinoma', test: 'Age-appropriate cancer screening plus endoscopy. The link is debated.', dark: 'Dark brown to black, stuck-on.', mm: 120, l: some(24, 37, 5, 12, { k: 'plaque', hue: 'brown', s: 0.85, irr: 0.25, scale: 'greasy' }, 4) },
  { id: 'gyratum', at: 'abdomen', sys: 'cancer', sign: 'Wood-grain bands that move about 1 cm a day', dis: 'Erythema gyratum repens: cancer in 82%, lung first', test: 'Chest CT, then a full search.', dark: 'Brown-violet parallel lines with fine scale.', mm: 200, l: [58, 45, 32, 19].map((r, i): Lesion => ({ k: 'ring', x: 112 + i * 4, y: 66, r, hue: 'red', s: 0.7, irr: 0.32, seed: 6, aspect: 1.6 })) },
  { id: 'bazex', at: 'foot', sys: 'cancer', sign: 'Violet scaling of ears, nose, fingers and toes', dis: 'Bazex syndrome: throat or gullet cancer in 80%', test: 'Endoscopy of the upper airway and gullet.', dark: 'Dark gray-violet, thick scale; looks like psoriasis that fails treatment.', mm: 70, l: [plaqueAt(76, 66, 36, { hue: 'violet', s: 0.6, scale: 'fine' }), plaqueAt(172, 70, 34, { hue: 'violet', s: 0.6, scale: 'fine' })] },
  { id: 'ichthy', at: 'calf', sys: 'cancer', sign: 'Fish scales that start in adult life', dis: 'Acquired ichthyosis: lymphoma, HIV or sarcoidosis', test: 'CBC, LDH, HIV, chest film, nodes.', dark: 'Gray, plate-like scale stands out.', mm: 60, l: Array.from({ length: 40 }, (_, i): Lesion => ({ k: 'plaque', x: 16 + (i % 8) * 30 + (Math.floor(i / 8) % 2 ? 14 : 0), y: 14 + Math.floor(i / 8) * 26, r: 12, hue: 'gray', s: 0.4, irr: 0.35, seed: i + 2, aspect: 1.1 })) },
  { id: 'sweet', at: 'armB', sys: 'cancer', sign: 'Tender, juicy violet plaques with fever', dis: 'Sweet syndrome: infection, drug or myeloid leukemia', test: 'CBC with smear, biopsy, CRP.', dark: 'Firm, deep violet to dark brown; looks wet, is solid.', mm: 100, l: [plaqueAt(74, 52, 30, { hue: 'violet', s: 0.6, irr: 0.3 }), plaqueAt(166, 82, 36, { hue: 'violet', s: 0.6, irr: 0.35 }), ...scatter(18, 6, { x: 134, y: 50, w: 66, h: 60 }, 3, 5, 2).map((p): Lesion => ({ k: 'papule', x: p.x, y: p.y, r: p.r, hue: 'red', s: 0.6, seed: p.seed }))] },
  { id: 'eosf', at: 'forehead', sys: 'immune', sign: 'Very itchy follicular bumps on face, neck and upper trunk', dis: 'HIV with CD4 under 250: eosinophilic folliculitis', test: 'HIV test and CD4 count.', dark: 'Dark, scratched papules that leave black marks.', mm: 70, l: some(26, 41, 4, 6.5, { k: 'papule', hue: 'red', s: 0.65, flare: 0.4 }, 7) },
  { id: 'bacang', at: 'armF', sys: 'immune', sign: 'Red-purple lumps that bleed at a touch, with fever', dis: 'HIV with CD4 under 100: bacillary angiomatosis', test: 'Biopsy with silver stain; Bartonella PCR. Main mimic: Kaposi sarcoma.', dark: 'Dark violet to black domes with a collar of scale.', mm: 60, l: [{ k: 'nodule', x: 66, y: 56, r: 20, hue: 'red', s: 0.95, seed: 3, scale: 'collarette' }, { k: 'nodule', x: 146, y: 80, r: 25, hue: 'red', s: 0.95, seed: 6 }, { k: 'papule', x: 202, y: 40, r: 9, hue: 'red', s: 0.95, seed: 9 }] },
  { id: 'gvhd', at: 'sole', sys: 'immune', sign: 'Sore, itchy spots on palms, soles and ears 3 weeks after a transplant', dis: 'Acute graft-versus-host disease', test: 'Skin area, bilirubin, stool volume: MAGIC stage.', dark: 'Dusky violet-brown spots; the soles show it best.', mm: 90, l: some(44, 47, 4, 8, { k: 'macule', hue: 'red', s: 0.6, irr: 0.3 }, 2) },
  { id: 'racemosa', at: 'knee', sys: 'vessel', sign: 'A broken violet net that stays when warm', dis: 'Livedo racemosa: antiphospholipid syndrome, polyarteritis', test: 'Antiphospholipid antibodies, deep biopsy; ADA2 in a child with stroke.', dark: 'Faint brown-violet: use side light.', mm: 150, l: [], net: true },
  { id: 'cryo', at: 'calf', sys: 'vessel', sign: 'Crops of raised purple spots on the legs after standing in the cold', dis: 'Mixed cryoglobulins: hepatitis C', test: 'Cryoglobulins (tube at 37 °C), C4, rheumatoid factor, hepatitis C.', dark: 'Near-black bumps, dark stains from old crops.', mm: 70, l: palpable },
];
const ORDER = shuffled(CLUES, 4);
function ClueArt({ art }: { art: 'nail' | 'crease' }) {
  const T = useTone(); const t = TONES[T];
  if (art === 'crease') return <g fill="none" strokeLinecap="round">{['M30,34 C80,30 130,44 206,26', 'M26,64 C90,48 150,74 214,70', 'M34,60 C60,96 74,112 78,134', 'M150,8 q8,22 2,40'].map((d) => <g key={d}><path d={d} stroke={lesionColor(T, 'brown', 0.45)} strokeWidth={9} opacity={0.6} /><path d={d} stroke={lesionColor(T, 'brown', 1)} strokeWidth={3.4} /></g>)}</g>;
  const nail = 'M62,28 C100,20 158,18 176,34 C186,50 186,86 176,102 C158,116 100,114 62,106 C54,84 54,50 62,28Z';
  return <g><path d="M0,14 C60,6 170,0 204,20 C228,44 228,92 204,116 C170,134 60,128 0,122Z" fill={mix(t.base, '#ffffff', 0.06)} stroke={t.line} strokeWidth={1} /><path d={nail} fill="#f3ebe3" stroke={t.line} strokeWidth={1.2} /><path d="M124,20 C150,20 170,26 176,34 C186,50 186,86 176,102 C170,110 150,114 124,113Z" fill={mix('#9a5a3c', '#3c1c12', T / 9)} opacity={0.85} /><path d="M178,36 C186,52 186,84 178,100 L186,96 C192,80 192,54 186,40Z" fill="#fbf6ee" stroke={t.line} strokeWidth={0.6} /><text x={90} y={72} fontSize={9} textAnchor="middle" fill="#4a3a32">white</text><text x={150} y={72} fontSize={9} textAnchor="middle" fill="#fff">brown</text></g>;
}
function ClueBoard() {
  const [mode, setMode] = useState<'find' | 'quiz' | 'count'>('find'); const [at, setAt] = useState('shin'); const [open, setOpen] = useState('dermopathy'); const [seen, setSeen] = useState<string[]>(['dermopathy']); const [n, setN] = useState(0); const [ans, setAns] = useState<string | null>(null); const [sc, setSc] = useState([0, 0]);
  const [cd4, setCd4] = useState(180); const [bsa, setBsa] = useState(35); const [peel, setPeel] = useState(0); const [organ, setOrgan] = useState<'none' | 'one' | 'two' | 'four'>('none');
  const here = CLUES.filter((c) => c.at === at); const c = here.find((x) => x.id === open) ?? here[0]; const q = ORDER[n % ORDER.length]; const others = shuffled(CLUES.filter((x) => x.id !== q.id), n + 7); const opts = shuffled([q, ...others.slice(0, 3)], n + 11);
  const show = (id: string) => { setOpen(id); setSeen((s) => (s.includes(id) ? s : [...s, id])); };
  const pick = (id: string) => { setAt(id); const f = CLUES.find((x) => x.at === id); if (f) show(f.id); };
  const marks = Object.fromEntries(CLUES.map((x) => [x.at, CLUES.filter((y) => y.at === x.at).every((y) => seen.includes(y.id)) ? 0.35 : 0.8]));
  const stage = gvhdSkin(bsa, peel); const o = { none: 0, one: 1, two: 2, four: 4 }[organ]; const grade = gvhdGrade(stage, o, 0); const hs = hivSigns(cd4);
  const patch = (x: Clue, t: string) => <SkinPatch lesions={x.l} mm={x.mm} h={136} title={t} site={x.at === 'palm' || x.at === 'sole' ? 'palm' : 'skin'}>{x.net && <Net broken />}{x.art && <ClueArt art={x.art} />}</SkinPatch>;
  const card = (x: Clue) => <div className="fade-in"><div className="mb-1 flex flex-wrap items-center gap-2"><span className="rounded-full px-2 py-0.5 text-xs font-semibold text-white" style={{ background: SYS[x.sys][1] }}>{SYS[x.sys][0]}</span><h4 className="font-semibold">{x.dis}</h4></div><Row k="Sign">{x.sign}.</Row><Row k="On dark skin">{x.dark}</Row><Row k="First test">{x.test}</Row></div>;
  return (
    <Frame id="clue-board" title="Thirty clues on one body" sub="Tap a colored region to open the sign. Then test yourself." src={['sy-msdskin', 'sy-paraneo', 'sy-diab', 'sy-hiv', 'sy-magic', 'sy-zinc', 'sy-xanth', 'sy-tmyx', 'sy-ckd']}>
      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"><Segmented value={mode} onChange={setMode} options={[{ v: 'find', l: 'Find them' }, { v: 'quiz', l: 'Name it' }, { v: 'count', l: 'HIV and GVHD by number' }]} /><ToneBar /></div>
      {mode === 'find' && <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0"><BodyMap title="Body chart with hidden signs" marks={marks} hue="orange" onPick={pick} chosen={[at]} /><p className="mt-1 text-center text-sm" aria-live="polite">{seen.length} of {CLUES.length} opened</p></div>
        <div className="min-w-0 space-y-2">
          <div className="text-sm font-medium">{REGION_NAME[at]}</div>
          {here.length > 1 && <div className="flex flex-wrap gap-1.5">{here.map((x, i) => <Chip key={x.id} on={x.id === c?.id} onClick={() => show(x.id)}>{`Sign ${i + 1}`}</Chip>)}</div>}
          {c ? <>{patch(c, c.sign)}{card(c)}</> : <p className="rounded-xl bg-muted/60 p-3 text-sm">No clue hidden here. The colored regions hold them.</p>}
        </div>
      </div>}
      {mode === 'quiz' && <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">{patch(q, ans ? q.dis : 'Sign to name')}<p className="text-sm"><b>{REGION_NAME[q.at]}.</b> {q.sign}.</p></div>
        <div className="min-w-0 space-y-3">
          <div className="grid gap-1.5">{opts.map((x) => <button key={x.id} type="button" disabled={!!ans} onClick={() => { setAns(x.id); setSc(([a, b]) => [a + (x.id === q.id ? 1 : 0), b + 1]); }} className={cn('rounded-xl border px-3 py-2 text-left text-sm transition', !ans && 'hover:bg-muted', ans && x.id === q.id && 'ring-2 ring-emerald-500', ans === x.id && x.id !== q.id && 'ring-2 ring-rose-500')}>{x.dis}</button>)}</div>
          {ans && <><Verdict tone={ans === q.id ? 'ok' : 'warn'} title={ans === q.id ? 'Right' : `It is: ${q.dis}`} />{card(q)}</>}
          <div className="flex items-center justify-between text-xs text-muted-foreground"><span>{sc[0]} of {sc[1]} right</span><Button variant="outline" onClick={() => { setN(n + 1); setAns(null); }}>{ans ? 'Next' : 'Skip'}</Button></div>
        </div>
      </div>}
      {mode === 'count' && <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3"><h4 className="font-semibold">HIV: what this CD4 count lets in</h4><Slider label="CD4 count" value={cd4} min={0} max={600} step={10} unit="/µL" onChange={setCd4} />
          <div className="space-y-1" aria-live="polite">{HIV_SIGNS.map((x) => { const on = hs.includes(x); return <div key={x.sign} className={cn('rounded-xl border px-3 py-1.5 text-sm', on ? 'border-rose-500/60 bg-rose-500/10' : 'opacity-60')}><b>{on ? 'Expect: ' : 'Unlikely: '}{x.sign}</b> <span className="text-xs text-muted-foreground">under {x.below} · {x.note}</span></div>; })}</div>
          <p className="text-xs text-muted-foreground">At any count: zoster, seborrheic dermatitis, psoriasis flare, drug rash. A severe one earns an HIV test.</p></div>
        <div className="min-w-0 space-y-3"><h4 className="font-semibold">Acute graft-versus-host disease: MAGIC</h4><Slider label="Body surface with rash" value={bsa} min={0} max={100} unit="%" onChange={setBsa} hint="one patient palm with fingers is about 1%" /><Slider label="Blisters and peeling" value={peel} min={0} max={50} unit="%" onChange={setPeel} />
          <Segmented label="Worst stage of liver or gut" value={organ} onChange={setOrgan} options={[{ v: 'none', l: '0' }, { v: 'one', l: '1' }, { v: 'two', l: '2 to 3' }, { v: 'four', l: '4' }]} />
          <div className="grid grid-cols-2 gap-2"><Stat label="Skin stage" value={stage} /><Stat label="Overall grade" value={grade === 0 ? '0' : ['I', 'II', 'III', 'IV'][grade - 1]} tone={grade >= 3 ? RED : grade === 2 ? AMBER : undefined} /></div>
          <Verdict tone={grade >= 3 ? 'stop' : grade === 2 ? 'warn' : grade === 1 ? 'info' : 'ok'} title={grade === 0 ? 'No acute disease' : grade === 1 ? 'Skin only, limited: strong topical steroid, watch daily' : 'Systemic steroid; transplant team today'}>{grade >= 2 ? 'No response within days counts as steroid-refractory: ruxolitinib 5 mg twice a day is approved from age 12.' : 'Stage 1: under 25%. Stage 2: 25 to 50%. Stage 3: over 50%. Stage 4: over 50% with blisters and peeling over 5%.'}</Verdict></div>
      </div>}
    </Frame>
  );
}

/* ───────────── 7. itch-workup ───────────── */
const I0: ItchIn = { rash: 'scratch', weeks: 14, age: 52, where: 'all', water: false, jaundice: false, dialysis: false, bsym: false, hivRisk: false, opioid: false, pregnant: false };
const IP: { l: string; v: ItchIn; }[] = [{ l: 'No clue yet', v: I0 }, { l: 'Sweats and a node', v: { ...I0, age: 29, bsym: true, weeks: 16 } }, { l: 'After every shower', v: { ...I0, age: 61, water: true, weeks: 40 } }, { l: 'Palms, night, dark urine', v: { ...I0, age: 47, jaundice: true, weeks: 8 } }, { l: 'On dialysis', v: { ...I0, age: 58, dialysis: true, weeks: 60 } }, { l: 'One spot on the back', v: { ...I0, where: 'patch', weeks: 80 } }];
const SHARE = [['Primary biliary cholangitis', 80, 100], ['Polycythemia vera', 50, 60], ['Hodgkin lymphoma', 30, 40], ['Dialysis, right now', 25, 25], ['Non-Hodgkin lymphoma', 15, 50]] as const;
function ItchWorkup() {
  const [q, setQ] = useState<ItchIn>(I0); const [on, setOn] = useState('No clue yet'); const set = (p: Partial<ItchIn>) => { setQ({ ...q, ...p }); setOn(''); }; const r = itchTests(q);
  const rx = q.rash === 'primary' ? 'Treat the named rash.' : q.where === 'patch' ? 'Capsaicin 0.025 to 0.075% or a numbing cream; then gabapentin 300 to 900 mg a day.' : q.jaundice ? 'Cholestyramine 4 to 16 g a day, apart from other drugs; then rifampin 150 to 300 mg twice a day with liver tests; sertraline 50 to 100 mg.' : q.dialysis ? 'Emollient, better dialysis, gabapentin 100 to 300 mg AFTER each session (never the usual three times a day), narrow-band UVB; difelikefalin 0.5 mcg/kg if available.' : q.water ? 'Low-dose aspirin if polycythemia is confirmed, cooler water, pat dry, narrow-band UVB.' : q.bsym ? 'Mirtazapine 7.5 to 30 mg at night. No steroid before the node biopsy.' : 'Thick emollient twice a day, lukewarm water, menthol lotion, short nails; mirtazapine or gabapentin at night if tests are clean.';
  return (
    <Frame id="itch-workup" title="Itch without a rash" sub="Set the story and get the tests in order, with what each one finds." src={['sy-afpitch', 'sy-euitch', 'sy-itchrx', 'sy-difel', 'sy-msdskin']}>
      <Presets items={IP} on={on} onPick={(v, l) => { setQ(v); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch mm={140} title="Scratched skin" lesions={q.rash === 'none' ? [] : q.rash === 'scratch' ? [...some(7, 14, 3.5, 7, { k: 'nodule', hue: 'brown', s: 0.8 }, 18), ...[24, 60, 96, 150, 206].map((x, i): Lesion => ({ k: 'excoriation', x, y: 28 + ((i * 37) % 92), r: 18, rot: 40 + i * 17, seed: i + 2 }))] : [{ k: 'wheal', x: 62, y: 50, r: 20, seed: 3, irr: 0.4 }, plaqueAt(164, 76, 30, { hue: 'red', s: 0.6, scale: 'silvery' })]} /><ToneBar />
          <Segmented label="What is on the skin?" value={q.rash} onChange={(rash) => set({ rash })} options={[{ v: 'none', l: 'Nothing' }, { v: 'scratch', l: 'Only scratch marks' }, { v: 'primary', l: 'A real rash' }]} />
          <Segmented label="Where does it itch?" value={q.where} onChange={(where) => set({ where })} options={[{ v: 'all', l: 'All over' }, { v: 'patch', l: 'One patch' }]} />
          <Slider label="For how long" value={q.weeks} min={1} max={104} unit=" weeks" onChange={(weeks) => set({ weeks })} hint="chronic from 6 weeks" />
          <Slider label="Age" value={q.age} min={1} max={95} unit=" y" onChange={(age) => set({ age, ...(age < 12 || age > 55 ? { pregnant: false } : {}) })} />
          <div className="flex flex-wrap gap-1.5">{([['jaundice', 'Dark urine or pale stool'], ['bsym', 'Sweats, fever, weight loss, node'], ['water', 'After warm water'], ['dialysis', 'Kidney failure'], ['hivRisk', 'HIV risk or never tested'], ['opioid', 'Opioid or new drug'], ['pregnant', 'Pregnant']] as [keyof ItchIn, string][]).filter(([k]) => k !== 'pregnant' || (q.age >= 12 && q.age <= 55)).map(([k, l]) => <Chip key={k} on={q[k] === true} onClick={() => set({ [k]: !q[k] })}>{l}</Chip>)}</div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={r.tone} title={r.title}>{r.why}</Verdict>
          {r.tests.length > 0 && <ol className="space-y-1">{r.tests.map((t, i) => <li key={t.test} className="flex gap-2 rounded-xl border px-2.5 py-1.5 text-sm"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: t.first ? BLUE : 'hsl(220 9% 55%)' }}>{i + 1}</span><span className="min-w-0"><b className="font-medium">{t.test}</b><span className="block text-xs text-muted-foreground">finds {t.finds}{t.first ? '' : ' · second round'}</span></span></li>)}</ol>}
          <Row k="Relief now">{rx}</Row>
          <div><div className="mb-1 text-sm font-medium">How often these patients itch</div><svg viewBox="0 0 360 112" className="h-auto w-full" role="img" aria-label="Share of patients who itch, by disease"><title>Share of patients who itch, by disease</title>{SHARE.map(([l, a, b], i) => <g key={l} transform={`translate(0 ${i * 21})`} fontSize={10}><text x={0} y={13} fill="currentColor">{l}</text><rect x={150} y={3} width={(a / 100) * 160} height={13} rx={3} fill={BLUE} /><rect x={150 + (a / 100) * 160} y={3} width={((b - a) / 100) * 160} height={13} fill={BLUE} opacity={0.35} /><text x={316} y={13} fill="currentColor">{i === 0 || i === 4 ? `${a}-${b}%` : i === 3 ? '25%' : `>${a}%`}</text></g>)}</svg></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. deficiency-lab ───────────── */
const LACK: Record<Lack, { name: string; marks: Record<string, number>; why: string; key: string; l: Lesion[]; mm: number; hue: 'red' | 'brown' | 'violet' | 'black' }> = {
  zinc: { name: 'Zinc', marks: { chin: 1, groin: 1, buttocks: 0.6, palm: 0.6, handB: 0.8, foot: 0.7, sole: 0.4 }, why: 'Fast-dividing skin around the openings and on the ends of the limbs fails first.', key: 'Low zinc, low alkaline phosphatase. The full triad (rash, hair loss, diarrhea) is present in only 21%.', l: CLUES.find((c) => c.id === 'zinc')!.l, mm: 60, hue: 'red' },
  niacin: { name: 'Niacin', marks: { neck: 1, nape: 0.9, handB: 1, forearmB: 0.9, foot: 0.8, cheeks: 0.4, midface: 0.4 }, why: 'Skin without NAD cannot repair sun damage, so the rash draws the sleeve and the collar.', key: 'Dermatitis, diarrhea, dementia. Clinical diagnosis; the answer to treatment proves it.', l: CLUES.find((c) => c.id === 'pellagra')!.l, mm: 150, hue: 'brown' },
  vitc: { name: 'Vitamin C', marks: { thighF: 0.7, shin: 1, calf: 0.9, armB: 0.3, thighB: 0.5 }, why: 'Collagen without vitamin C is weak: vessels around the follicles burst where standing pressure is highest.', key: 'Coiled hairs, bleeding gums, bone pain. Plasma vitamin C under 0.2 mg/dL (11 µmol/L).', l: CLUES.find((c) => c.id === 'scurvy')!.l, mm: 24, hue: 'violet' },
  protein: { name: 'Protein', marks: { foot: 1, ankle: 1, shin: 0.7, groin: 0.7, buttocks: 0.8, thighB: 0.6, elbow: 0.4 }, why: 'Low protein lets water leave the vessels, and the thin skin over the swelling cracks and peels.', key: 'Pitting of both feet is enough to call the malnutrition severe. Check glucose and temperature first.', l: CLUES.find((c) => c.id === 'kwash')!.l, mm: 100, hue: 'black' },
};
const LP: { l: string; lack: Lack; kg: number; age: Age; adult: boolean; story: string }[] = [
  { l: 'Baby, 7 months', lack: 'zinc', kg: 7.5, age: 'infant', adult: false, story: 'Dark brown skin. Weaned 5 weeks ago. Raw crusted skin around mouth and anus, thin hair, seven stools a day.' },
  { l: 'Boy, 6, eats crackers', lack: 'vitc', kg: 20, age: 'child', adult: false, story: 'Light brown skin, autism. Will not walk for 2 weeks. Purple swollen gums; dots around the hairs of the legs.' },
  { l: 'Man, 53, alcohol', lack: 'niacin', kg: 62, age: 'adult', adult: true, story: 'Very dark skin. Black, cracked skin on the backs of the hands and a collar on the neck. Diarrhea, confused.' },
  { l: 'Toddler on rice drink', lack: 'protein', kg: 9, age: 'infant', adult: false, story: 'Brown skin. "Milk allergy", so only rice drink for months. Puffy feet, peeling dark skin, pale brittle hair, will not play.' },
];
function DeficiencyLab() {
  const [n, setN] = useState(0); const p = LP[n]; const [lack, setLack] = useState<Lack | null>(null); const [kg, setKg] = useState(p.kg); const [day, setDay] = useState(0);
  const ok = lack === p.lack; const x = LACK[p.lack]; const h = ok ? healShare(p.lack, day) : 0; const z = zincMg(kg); const fade = 1 - h;
  const dose: Record<Lack, string> = { zinc: `Elemental zinc ${z} mg a day (3 mg/kg), which is about ${zincSulfateMg(z)} mg of zinc sulfate. Lifelong if hereditary, until recovery if from diet or gut disease. Check copper: zinc blocks it.`, niacin: 'Nicotinamide 100 mg by mouth three times a day, child or adult, until healed, with a protein-rich diet and the other B vitamins. Nicotinamide does not flush; nicotinic acid does.', vitc: p.adult ? 'Vitamin C 500 to 1,000 mg a day for 1 to 2 weeks, then a normal diet.' : 'Vitamin C 100 mg three times a day for at least 1 week, then 100 mg a day until well. Pain eases in 2 to 5 days.', protein: `Severe malnutrition: admit. Treat low sugar and cold first, feed small amounts often (F-75 milk for 1 to 7 days), then more. Amoxicillin ${Math.min(1000, Math.round(50 * kg))} mg twice a day (50 mg/kg) for 5 to 7 days. No fast fluids, no diuretic for the edema.` };
  return (
    <Frame id="deficiency-lab" title="What is missing from the plate?" sub="Read the map, name the nutrient, give the dose, watch it heal." src={['sy-zinc', 'sy-pellagra', 'sy-vitc', 'sy-scurvych', 'sy-sam']}>
      <Presets items={LP.map((v, i) => ({ l: v.l, v: i }))} on={p.l} onPick={(i) => { setN(i); setLack(null); setKg(LP[i].kg); setDay(0); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <p className="text-sm">{p.story}</p>
          <div className="grid grid-cols-2 items-center gap-3"><BodyMap age={p.age} title="Where the rash sits" marks={Object.fromEntries(Object.entries(x.marks).map(([k, v]) => [k, v * fade > 0.12 ? v * fade : 0]))} hue={x.hue} /><SkinPatch lesions={fade < 0.12 ? [] : x.l.map((q) => ({ ...q, r: q.r * (0.45 + 0.55 * fade), s: (q.s ?? 0.75) * (0.3 + 0.7 * fade), ...(fade < 0.6 ? { scale: undefined } : {}) }))} mm={x.mm} h={150} title={`Close-up, day ${day} of treatment`} /></div><ToneBar />
          {ok && <><Slider label="Day of treatment" value={day} min={0} max={42} onChange={setDay} /><p className="text-xs text-muted-foreground">{p.lack === 'zinc' ? 'Published: about 81% of those with a recorded time had healed by 4 weeks.' : p.lack === 'vitc' ? 'Published: better in 2 to 5 days, clear in 1 to 2 weeks.' : 'Speed drawn as a teaching model.'} Pigment change can outlast the cure.</p></>}
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Which nutrient?" value={lack ?? ('' as Lack)} onChange={(v) => { setLack(v); setDay(0); }} options={(Object.keys(LACK) as Lack[]).map((v) => ({ v, l: LACK[v].name }))} />
          {lack === null ? <p className="rounded-xl bg-muted/60 p-3 text-sm">Openings and fingertips, sun-exposed skin, hair follicles of the leg, or swollen feet?</p> : ok ? <><Verdict tone="ok" title={`Right: ${x.name.toLowerCase()} deficiency`}>{x.why}</Verdict><Row k="Proof">{x.key}</Row>{(p.lack === 'zinc' || p.lack === 'protein') && <Slider label="Weight" value={kg} min={3} max={30} step={0.5} unit=" kg" onChange={setKg} />}<Row k="Treat">{dose[p.lack]}</Row><Row k="Ask why">{p.lack === 'zinc' ? 'Hereditary (SLC39A4), low zinc in the mother\'s milk, prematurity, Crohn disease, cystic fibrosis, zinc-free tube or vein feeding.' : p.lack === 'niacin' ? 'Alcohol, isoniazid, carcinoid tumor, anorexia, maize-only diet.' : p.lack === 'vitc' ? 'Selective eating (41% of 77 reported children had autism), alcohol, dialysis, bowel surgery.' : 'Plant drinks in place of milk, neglect, poverty, chronic disease. Take it as a safeguarding question, without blame.'}</Row></>
            : <Verdict tone="warn" title={`Not ${LACK[lack].name.toLowerCase()}`}>{LACK[lack].why} Compare that with the map: it does not match this patient.</Verdict>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. ulcer-finder ───────────── */
const U_NAME: Record<UlcerId, string> = { venous: 'Venous ulcer', arterial: 'Arterial ulcer', neuro: 'Neuropathic (diabetic) ulcer', pressure: 'Pressure injury', pg: 'Pyoderma gangrenosum', vasc: 'Vasculitis ulcer', cancer: 'Cancer in the wound' };
const U_NEXT: Record<UlcerId, string> = { venous: 'ABI, then 30 to 40 mm Hg compression if 0.8 or more; duplex and early vein ablation.', arterial: 'ABI and toe pressure, vascular surgeon now. No compression, no debridement of dry skin.', neuro: 'Monofilament, probe to bone, X-ray, toe pressure. Knee-high device that stays on; trim the callus.', pressure: 'Take the load off, stage it, turn every 2 to 3 hours, feed.', pg: 'Edge biopsy and tissue culture, then immunosuppression. No debridement.', vasc: 'Urinalysis today, deep edge biopsy, ANCA, cryoglobulins.', cancer: 'Biopsy several places on edge and base.' };
const UP: { l: string; v: UlcerIn }[] = [{ l: 'Inner ankle, wet', v: { site: 'gaiter', edge: 'slope', pain: 'ache', pulse: true, floor: 'gran' } }, { l: 'Toe, night pain', v: { site: 'toes', edge: 'punched', pain: 'night', pulse: false, floor: 'pale' } }, { l: 'Sole, no pain', v: { site: 'sole', edge: 'callus', pain: 'none', pulse: true, floor: 'gran' } }, { l: 'Heel in bed', v: { site: 'bone', edge: 'punched', pain: 'ache', pulse: true, floor: 'necrotic' } }, { l: 'Shin, growing fast', v: { site: 'shin', edge: 'under', pain: 'severe', pulse: true, floor: 'slough' } }, { l: 'Old burn scar', v: { site: 'shin', edge: 'rolled', pain: 'none', pulse: true, floor: 'gran' } }];
function UlcerArt({ q }: { q: UlcerIn }) {
  const T = useTone(); const t = TONES[T]; const cx = 120, cy = 70, R = 34; const irr = q.edge === 'slope' ? 0.55 : q.edge === 'under' ? 0.6 : q.edge === 'rolled' ? 0.35 : 0.06; const a = q.edge === 'slope' ? 1.5 : 1.15;
  const floor = { gran: '#b8433e', pale: '#cfa79b', slough: '#c9b36a', necrotic: '#1d1412' }[q.floor]; const p = (r: number, s = 6) => blob(cx, cy, r, irr, s, a);
  const bg: Lesion[] = q.site === 'gaiter' ? [{ k: 'macule', x: 120, y: 70, r: 66, hue: 'brown', s: 0.6, soft: true, irr: 0.4, seed: 4, aspect: 1.6 }, { k: 'scar', x: 214, y: 34, r: 14, irr: 0.5, seed: 8 }] : !q.pulse ? [{ k: 'macule', x: 120, y: 70, r: 70, hue: 'pale', s: 0.7, soft: true, seed: 4, aspect: 1.5 }] : [];
  return (
    <SkinPatch lesions={bg} mm={90} site={q.site === 'sole' ? 'palm' : 'skin'} title={`Drawn ulcer: ${q.edge} edge, ${q.floor} floor`}>
      {q.edge === 'callus' && <><path d={p(R * 1.55)} fill={mix(t.base, '#e6c57e', 0.55)} stroke={t.line} strokeWidth={0.6} /><path d={p(R * 1.32)} fill="none" stroke="#fff3cf" strokeWidth={3} opacity={0.7} /></>}
      {q.edge === 'under' && <path d={p(R * 1.24)} fill={lesionColor(T, 'violet', 0.85)} />}
      {q.edge === 'slope' && <path d={p(R * 1.18)} fill={lesionColor(T, 'red', 0.45)} />}
      {q.edge === 'rolled' && <><path d={p(R * 1.32)} fill={lesionColor(T, 'red', 0.4)} stroke="#000" strokeOpacity={0.3} />{Array.from({ length: 13 }, (_, i) => { const g = (i / 13) * 6.283; return <circle key={i} cx={cx + Math.cos(g) * R * 1.3} cy={cy + Math.sin(g) * R * 1.12} r={5 + (i % 3) * 1.6} fill={mix(lesionColor(T, 'red', 0.5), '#ffe0d6', 0.25)} stroke="#000" strokeOpacity={0.25} />; })}</>}
      <path d={p(R)} fill={floor} stroke={q.edge === 'punched' ? '#2b1210' : 'none'} strokeWidth={3} />
      {q.floor === 'gran' && Array.from({ length: 22 }, (_, i) => { const g = i * 2.4, d = Math.sqrt(i / 22) * R * 0.8; return <circle key={i} cx={cx + Math.cos(g) * d * a} cy={cy + Math.sin(g) * d} r={2.8} fill="#d8655d" opacity={0.8} />; })}
      {q.floor === 'slough' && <path d={blob(cx + 6, cy + 5, R * 0.45, 0.7, 12, 1.4)} fill="#a5423c" opacity={0.8} />}
      {q.floor === 'necrotic' && <path d={`M${cx - 20},${cy - 8} l16,10 l-6,13 M${cx + 4},${cy - 14} l10,14 l14,2`} stroke="#5c4a40" strokeWidth={1.6} fill="none" />}
      {q.site === 'gaiter' && <g opacity={0.5}>{[0, 1, 2].map((i) => <ellipse key={i} cx={70 + i * 46} cy={118} rx={12} ry={3.5} fill="#fff" opacity={0.35} />)}</g>}
    </SkinPatch>
  );
}
function UlcerFinder() {
  const [q, setQ] = useState<UlcerIn>(UP[0].v); const [on, setOn] = useState(UP[0].l); const [f, setF] = useState({ lops: true, pad: false, deform: false, past: false }); const set = (p: Partial<UlcerIn>) => { setQ({ ...q, ...p }); setOn(''); }; const rank = rankUlcers(q); const top = rank[0]; const close = rank[1].score >= top.score - 10; const fr = footRisk(f.lops, f.pad, f.deform, f.past);
  return (
    <Frame id="ulcer-finder" title="Which ulcer is this?" sub="Place, edge, pain, pulse, floor. The drawing follows your answers." src={['sy-legtypes', 'sy-afpvlu', 'sy-iwgdf', 'sy-marjolin', 'sy-pgrev']}>
      <Presets items={UP} on={on} onPick={(v, l) => { setQ(v); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3"><UlcerArt q={q} /><ToneBar />
          <Segmented label="Place" value={q.site} onChange={(site) => set({ site })} options={[{ v: 'gaiter', l: 'Ankle' }, { v: 'shin', l: 'Shin' }, { v: 'toes', l: 'Toes' }, { v: 'sole', l: 'Sole' }, { v: 'bone', l: 'Heel, sacrum' }]} />
          <Segmented label="Edge" value={q.edge} onChange={(edge) => set({ edge })} options={[{ v: 'slope', l: 'Sloping' }, { v: 'punched', l: 'Punched-out' }, { v: 'callus', l: 'Callus' }, { v: 'under', l: 'Undermined' }, { v: 'rolled', l: 'Heaped' }]} />
          <Segmented label="Pain" value={q.pain} onChange={(pain) => set({ pain })} options={[{ v: 'none', l: 'None' }, { v: 'ache', l: 'Aches' }, { v: 'night', l: 'At night, leg up' }, { v: 'severe', l: 'Severe' }]} />
          <Segmented label="Floor" value={q.floor} onChange={(floor) => set({ floor })} options={[{ v: 'gran', l: 'Bumpy, moist' }, { v: 'pale', l: 'Pale, dry' }, { v: 'slough', l: 'Yellow' }, { v: 'necrotic', l: 'Black' }]} />
          <Toggle label="Foot pulses felt" on={q.pulse} onChange={(pulse) => set({ pulse })} />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={!q.pulse || ['cancer', 'pg', 'vasc'].includes(top.id) ? 'warn' : 'ok'} title={`${close ? 'Closest' : 'Best match'}: ${U_NAME[top.id]}`}>{U_NEXT[top.id]}{close && ` Not far behind: ${U_NAME[rank[1].id].toLowerCase()}. Mixed causes are common.`}{!q.pulse && top.id !== 'arterial' && ' No pulse: arterial disease comes with it until ABI and toe pressure say no.'}</Verdict>
          <div className="space-y-1.5">{rank.slice(0, 5).map((r) => <div key={r.id}><div className="flex justify-between text-sm"><span>{U_NAME[r.id]}</span><span className="text-xs text-muted-foreground">{r.hit.length ? r.hit.join(', ') : 'nothing fits'}</span></div><div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full" style={{ width: `${r.score}%`, background: r.id === top.id ? VIOLET : 'hsl(220 9% 60%)' }} /></div></div>)}</div>
          <p className="text-xs text-muted-foreground">Bars show how many of your answers fit the textbook picture, not a probability.</p>
          <div className="rounded-xl border p-3"><div className="mb-2 text-sm font-semibold">Diabetes? Grade the foot (IWGDF 2023)</div><div className="flex flex-wrap gap-1.5">{([['lops', 'Misses the monofilament'], ['pad', 'Arterial disease'], ['deform', 'Deformity'], ['past', 'Past ulcer, amputation or kidney failure']] as [keyof typeof f, string][]).map(([k, l]) => <Chip key={k} on={f[k]} onClick={() => setF({ ...f, [k]: !f[k] })}>{l}</Chip>)}</div><p className="mt-2 text-sm" aria-live="polite">Risk <b>{fr}</b>: foot check {FOOT_CHECK[fr]}.</p></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. compression-gate ───────────── */
const CP: { l: string; v: [number, number, number, number, number, boolean, boolean] }[] = [{ l: 'Vein ulcer', v: [146, 140, 138, 142, 104, false, false] }, { l: 'Mixed', v: [84, 78, 120, 130, 52, false, false] }, { l: 'Dialysis, stiff arteries', v: [212, 205, 138, 140, 44, false, false] }, { l: 'Critical', v: [52, 46, 140, 136, 22, false, false] }, { l: 'Short of breath', v: [130, 128, 124, 120, 92, true, false] }];
function CompressionGate() {
  const [v, setV] = useState(CP[0].v); const [on, setOn] = useState(CP[0].l); const [wk, setWk] = useState(8); const [cm, setCm] = useState(6); const [mo, setMo] = useState(5); const [dp, pt, ar, al, toe, hf, inf] = v; const set = (i: number, x: number | boolean) => { const n = [...v] as typeof v; (n as (number | boolean)[])[i] = x; setV(n); setOn(''); };
  const A = abi(dp, pt, ar, al), B = tbi(toe, ar, al); const r = compression({ abi: A, ankle: Math.max(dp, pt), toe, tbi: B, hf, infected: inf }); const max = r.mm[1]; const odds = venousOdds(cm, mo); const pos = 20 + (clamp(A, 0, 1.6) / 1.6) * 320; const T = useTone(); const t = TONES[T];
  return (
    <Frame id="compression-gate" title="How hard may you squeeze?" sub="Enter the Doppler pressures. The gate opens, half opens or stays shut." src={['sy-comp21', 'sy-comp25', 'sy-pad25', 'sy-iwgdf', 'sy-evra', 'sy-margolis']}>
      <Presets items={CP} on={on} onPick={(x, l) => { setV(x); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Ankle: dorsalis pedis" value={dp} min={20} max={260} unit=" mm Hg" onChange={(x) => set(0, x)} /><Slider label="Ankle: posterior tibial" value={pt} min={20} max={260} unit=" mm Hg" onChange={(x) => set(1, x)} />
          <div className="grid gap-3 sm:grid-cols-2"><Slider label="Right arm" value={ar} min={70} max={220} unit=" mm Hg" onChange={(x) => set(2, x)} /><Slider label="Left arm" value={al} min={70} max={220} unit=" mm Hg" onChange={(x) => set(3, x)} /></div>
          <Slider label="Big toe" value={toe} min={0} max={200} unit=" mm Hg" onChange={(x) => set(4, x)} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Decompensated heart failure" on={hf} onChange={(x) => set(5, x)} /><Toggle label="Infected wound" on={inf} onChange={(x) => set(6, x)} /></div>
          <p className="rounded-xl bg-muted/60 p-2.5 text-sm tabular-nums" aria-live="polite">ABI = {Math.max(dp, pt)} / {Math.max(ar, al)} = <b>{A.toFixed(2)}</b> · toe index = {toe} / {Math.max(ar, al)} = <b>{B.toFixed(2)}</b></p>
          <svg viewBox="0 0 360 58" className="h-auto w-full" role="img" aria-label={`ABI ${A.toFixed(2)} on the compression scale`}><title>{`ABI ${A.toFixed(2)} on the compression scale`}</title>{([[0, 0.5, RED, 'none'], [0.5, 0.8, AMBER, 'under 30'], [0.8, 1.3, GREEN, '30 to 40'], [1.3, 1.6, VIOLET, 'toe first']] as [number, number, string, string][]).map(([a, b, c, l]) => <g key={l}><rect x={20 + (a / 1.6) * 320} y={18} width={((b - a) / 1.6) * 320} height={18} fill={c} opacity={0.85} /><text x={20 + ((a + b) / 3.2) * 320} y={31} fontSize={10} textAnchor="middle" fill="#fff" fontWeight={700}>{l}</text><text x={20 + (a / 1.6) * 320} y={50} fontSize={10} textAnchor="middle" fill="currentColor">{a}</text></g>)}<path d={`M${pos},17 l-6,-11 h12z`} fill="currentColor" /></svg>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={r.tone} title={r.title}>{r.why}</Verdict><Bullets items={r.next} />
          <svg viewBox="0 0 360 176" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label={max === 0 ? 'Leg without a bandage' : `Leg with a bandage, ${max} mm Hg at the ankle`}><title>{max === 0 ? 'Leg without a bandage' : `Leg with a bandage, ${max} mm Hg at the ankle`}</title>
            <path d="M70,4 C64,50 84,104 92,136 C92,148 84,156 86,164 H196 C202,152 170,146 146,136 C146,104 168,50 158,4Z" fill={t.base} stroke={t.line} />
            {max > 0 && Array.from({ length: 11 }, (_, i) => { const k = i / 10; const y = 18 + i * 11.6; const xl = 69 + (k < 0.4 ? k * 10 : 4 + (k - 0.4) * 32), xr = 160 - (k < 0.4 ? k * 4 : 2 + (k - 0.4) * 22); return <path key={i} d={`M${xl},${y + 5} L${xr},${y - 3} L${xr - 1},${y + 9} L${xl + 1},${y + 17}Z`} fill={mix('#f3ead8', '#b98d55', (max / 40) * (0.25 + 0.75 * k))} stroke="#8a6a43" strokeWidth={0.7} />; })}
            {max === 0 && <g><path d="M52,44 L180,122 M180,44 L52,122" stroke={RED} strokeWidth={5} opacity={0.75} strokeLinecap="round" /></g>}
            <g fontSize={12} fill="currentColor"><text x={210} y={36}>{max === 0 ? 'No bandage' : `knee: about ${Math.round(max * 0.5)} mm Hg`}</text>{max > 0 && <text x={210} y={128} fontWeight={700}>{`ankle: ${r.mm[0]} to ${max} mm Hg`}</text>}{max > 0 && <path d="M200,42 V120 m-4,-8 l4,8 l4,-8" stroke="currentColor" fill="none" />}{max > 0 && <text x={210} y={82} fontSize={10}>pressure falls upward,</text>}{max > 0 && <text x={210} y={95} fontSize={10}>so blood is pushed up</text>}</g>
          </svg>
          <p className="text-xs text-muted-foreground">Laplace: same tension on a thinner limb gives more pressure. Pad a skinny ankle, and pad the shin bone.</p>
        </div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0"><h4 className="text-sm font-semibold">EVRA: treat the vein early</h4>
          <Plot h={200} x={[0, 24]} y={[0, 100]} xTicks={[0, 4, 8, 12, 16, 20, 24]} yTicks={[0, 25, 50, 75, 100]} xLabel="Weeks" yLabel="Healed, %" title="Healing with early and deferred vein ablation">{(sx, sy) => <g>{([[true, GREEN], [false, BLUE]] as [boolean, string][]).map(([e, c]) => <g key={String(e)}><path d={pathOf(Array.from({ length: 49 }, (_, i) => [i / 2, evraHealed(i / 2, e)]), sx, sy)} fill="none" stroke={c} strokeWidth={2.5} strokeDasharray={e ? undefined : '6 4'} /><circle cx={sx(e ? 8 : 82 / 7)} cy={sy(50)} r={4} fill={c} /><circle cx={sx(24)} cy={sy(e ? 85.6 : 76.3)} r={4} fill={c} /></g>)}<line x1={sx(wk)} x2={sx(wk)} y1={sy(100)} y2={sy(0)} stroke="currentColor" strokeDasharray="3 3" /></g>}</Plot>
          <Slider label="Week" value={wk} min={0} max={24} onChange={setWk} /><p className="text-sm">Healed: early <b style={{ color: GREEN }}>{evraHealed(wk, true).toFixed(0)}%</b>, deferred <b style={{ color: BLUE }}>{evraHealed(wk, false).toFixed(0)}%</b>. <span className="text-xs text-muted-foreground">Dots are published (medians 56 and 82 days; 85.6% and 76.3% at 24 weeks); lines are fitted through them.</span></p></div>
        <div className="min-w-0 space-y-3"><h4 className="text-sm font-semibold">Will this vein ulcer heal in 24 weeks?</h4><Slider label="Area" value={cm} min={1} max={40} unit=" cm²" onChange={setCm} /><Slider label="Age of the ulcer" value={mo} min={1} max={36} unit=" months" onChange={setMo} />
          <Verdict tone={odds === 81 ? 'ok' : odds === 22 ? 'stop' : 'warn'} title={odds === null ? 'In between: no published figure used here' : `About ${odds}% heal with compression`}>{odds === 81 ? 'Small and new. Re-measure at 4 weeks: an area that has not fallen changes the plan.' : odds === 22 ? 'Large and old. Refer now for vein treatment, biopsy and advanced therapy; do not wait for week 24.' : 'One bad sign, size or age. Refer if it is not clearly smaller at 4 weeks.'}</Verdict></div>
      </div>
    </Frame>
  );
}

/* ───────────── 11. pressure-stage ───────────── */
type Pi = '1' | '2' | '3' | '4' | 'u' | 'd';
const PI: Record<Pi, { name: string; rule: string; see: string; dark: string; act: string }> = {
  '1': { name: 'Stage 1', rule: 'Intact skin, color stays when pressed', see: 'A patch over bone that does not blanch, warmer or cooler, firmer or boggier than its surroundings.', dark: 'No erythema: look for a darker, violet or gray patch in side light, and trust temperature, firmness and pain.', act: 'Off-load now. It can reverse within days.' },
  '2': { name: 'Stage 2', rule: 'Part of the skin thickness is lost', see: 'Shallow pink, moist wound or a clear blister. No slough, no scab.', dark: 'The raw floor is pink on every tone; the rim is darker.', act: 'Foam or hydrocolloid. Not the same as urine-burned skin, which is wide, shallow and in the folds.' },
  '3': { name: 'Stage 3', rule: 'Full skin loss, fat in view', see: 'A crater; slough may be there but does not hide the floor. Rims may be undermined.', dark: 'Same floor. The halo hides infection: feel warmth.', act: 'Fill loosely, special mattress, protein; surgeon if it stalls.' },
  '4': { name: 'Stage 4', rule: 'Muscle, tendon or bone in view or felt', see: 'A deep crater, often tunnels. Bone you can touch is infected until shown otherwise.', dark: 'Same floor.', act: 'Surgical review, look for bone infection. Months to heal.' },
  u: { name: 'Unstageable', rule: 'Full loss, floor hidden', see: 'Black scab or yellow slough covers the depth. Under it lies stage 3 or 4.', dark: 'A black scab on dark skin is easy to miss: touch it, it is hard and dry.', act: 'Debride unless it is a dry, stable heel or the limb has no flow.' },
  d: { name: 'Deep tissue injury', rule: 'Intact skin, deep purple that does not blanch', see: 'Maroon to purple, or a blood blister. The dead tissue lies next to the bone; the skin follows in 2 to 3 days.', dark: 'A deeper, blue-black, boggy patch. Pain and temperature change come before color.', act: 'Off-load totally and warn the family: it may open to stage 4 despite good care.' },
};
const DEPTH: Record<Pi, number> = { '1': 0, '2': 82, '3': 205, '4': 229, u: 205, d: 0 };
const piPatch: Record<Pi, Lesion[]> = {
  '1': [{ k: 'macule', x: 120, y: 66, r: 42, hue: 'red', s: 0.65, soft: true, irr: 0.15, seed: 4, aspect: 1.25 }],
  '2': [{ k: 'macule', x: 120, y: 66, r: 44, hue: 'red', s: 0.45, soft: true, seed: 4, aspect: 1.25 }, { k: 'erosion', x: 120, y: 66, r: 27, irr: 0.25, seed: 5, aspect: 1.25 }],
  '3': [{ k: 'macule', x: 120, y: 66, r: 54, hue: 'violet', s: 0.4, soft: true, seed: 4, aspect: 1.25 }, { k: 'ulcer', x: 120, y: 66, r: 38, hue: 'violet', s: 0.6, irr: 0.2, seed: 5, aspect: 1.25 }],
  '4': [{ k: 'macule', x: 120, y: 66, r: 60, hue: 'violet', s: 0.5, soft: true, seed: 4, aspect: 1.25 }, { k: 'ulcer', x: 120, y: 66, r: 44, hue: 'violet', s: 0.7, irr: 0.25, seed: 5, aspect: 1.25 }, { k: 'plaque', x: 124, y: 70, r: 13, hue: 'white', s: 0.95, irr: 0.2, seed: 8, aspect: 1.5 }],
  u: [{ k: 'macule', x: 120, y: 66, r: 54, hue: 'violet', s: 0.4, soft: true, seed: 4, aspect: 1.25 }, { k: 'crust', x: 104, y: 64, r: 34, hue: 'black', s: 1, irr: 0.3, seed: 5, aspect: 1.1 }, { k: 'crust', x: 148, y: 72, r: 20, hue: 'yellow', s: 0.8, irr: 0.4, seed: 9 }],
  d: [{ k: 'macule', x: 120, y: 66, r: 46, hue: 'violet', s: 0.95, soft: true, irr: 0.25, seed: 4, aspect: 1.25 }, { k: 'bulla', x: 134, y: 72, r: 14, hue: 'violet', seed: 7 }],
};
function PressureStage() {
  const [st, setSt] = useState<Pi>('1'); const [mode, setMode] = useState<'learn' | 'quiz'>('learn'); const [n, setN] = useState(0); const [ans, setAns] = useState<Pi | null>(null); const [press, setPress] = useState(false); const [every, setEvery] = useState(3); const [turn, setTurn] = useState(0); const T = useTone();
  const seq: Pi[] = ['3', '1', 'u', '2', 'd', '4']; const cur = mode === 'quiz' ? seq[n % seq.length] : st; const x = PI[cur]; const y = DEPTH[cur]; const hide = mode === 'quiz' && !ans; const slots = Math.floor(24 / every); const pos = ['left side, 30° tilt', 'back, head 30° or less', 'right side, 30° tilt', 'back, heels floating'][turn % 4]; const tilt = [-30, 0, 30, 0][turn % 4];
  return (
    <Frame id="pressure-stage" title="How deep does it go?" sub="Stage by what you can see. Change the tone and find stage 1 again." src={['sy-pimsd', 'sy-piskin', 'sy-pi26']}>
      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"><Segmented value={mode} onChange={(m) => { setMode(m); setAns(null); setPress(false); }} options={[{ v: 'learn', l: 'Learn the stages' }, { v: 'quiz', l: 'Stage it yourself' }]} /><ToneBar /></div>
      {mode === 'learn' && <div className="mb-3"><Segmented value={st} onChange={(v) => { setSt(v); setPress(false); }} options={(['1', '2', '3', '4', 'u', 'd'] as Pi[]).map((v) => ({ v, l: PI[v].name.replace('Deep tissue injury', 'Deep tissue') }))} /></div>}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={cur === '1' && T > 2 ? [{ ...piPatch['1'][0], hue: 'violet', s: T > 4 ? 0.42 : 0.5 }] : piPatch[cur]} mm={cur === '3' || cur === '4' || cur === 'u' ? 110 : 90} title={hide ? 'Pressure injury to stage' : `${x.name} from above`}>{press && <g><ellipse cx={120} cy={66} rx={22} ry={18} fill="#fff" opacity={0.18} stroke="#fff" strokeWidth={2} /><text x={150} y={34} fontSize={11} fill="#fff" stroke="#000" strokeWidth={2.4} paintOrder="stroke">pressed 3 seconds: color stays</text></g>}</SkinPatch>
          {!hide && <div className="fade-in"><SkinSection title={`${x.name} in cross-section`} dilated={cur === '1'} infiltrate={cur === '1' ? 'perivascular' : 'none'}>
            <g><rect x={0} y={228} width={268} height={12} fill="#ece4d3" stroke="#b7a98c" /><rect x={0} y={217} width={268} height={11} fill="#a8494c" /><text x={5} y={238} fontSize={8} fill="#4a3d28">bone</text><text x={5} y={226} fontSize={8} fill="#fff">muscle</text>
              {y > 0 && <><path d={`M${134 - 30 - y * 0.24},30 C${100},60 ${108},${y} 134,${y} S${168},60 ${134 + 30 + y * 0.24},30Z`} fill="hsl(var(--card))" stroke="#7a2a2a" strokeWidth={2.4} />{cur === '3' && <path d="M116,178 Q134,214 152,178" fill="none" stroke="#c9b36a" strokeWidth={4} />}{cur === 'u' && <path d="M66,30 C100,50 170,50 202,30 L190,56 C160,86 108,86 78,56Z" fill="#17100e" stroke="#54443a" />}{cur === 'u' && <path d="M84,64 C110,90 158,90 184,64 C170,130 150,200 134,202 C118,200 98,130 84,64Z" fill="#cbb567" />}</>}
              {cur === 'd' && <><path d={blob(134, 206, 24, 0.4, 5, 2.4)} fill="#3c0f2a" opacity={0.85} /><path d={blob(134, 172, 16, 0.5, 8, 2)} fill="#5e1a3c" opacity={0.6} /><text x={134} y={209} textAnchor="middle" fontSize={9} fill="#fff">dies here first</text></>}</g>
          </SkinSection></div>}
          {(cur === '1' || cur === 'd') && <Button variant="outline" onClick={() => setPress(!press)}>{press ? 'Let go' : 'Press for 3 seconds'}</Button>}
        </div>
        <div className="min-w-0 space-y-3">
          {mode === 'quiz' && <><div className="grid grid-cols-2 gap-1.5">{(Object.keys(PI) as Pi[]).map((k) => <button key={k} type="button" disabled={!!ans} onClick={() => setAns(k)} className={cn('rounded-xl border px-3 py-2 text-left text-sm transition', !ans && 'hover:bg-muted', ans && k === cur && 'ring-2 ring-emerald-500', ans === k && k !== cur && 'ring-2 ring-rose-500')}>{PI[k].name}</button>)}</div><div className="flex justify-end"><Button variant="outline" onClick={() => { setN(n + 1); setAns(null); setPress(false); }}>{ans ? 'Next' : 'Skip'}</Button></div></>}
          {!hide && <><Verdict tone={cur === '1' ? 'warn' : cur === '2' ? 'info' : 'stop'} title={`${x.name}: ${x.rule.toLowerCase()}`}>{x.see}</Verdict><Row k={T > 2 ? 'On this skin' : 'On dark skin'}>{x.dark}</Row><Row k="Do">{x.act}</Row></>}
          <div className="rounded-xl border p-3"><div className="mb-2 text-sm font-semibold">Turn clock</div><Segmented value={String(every) as '2' | '3' | '6'} onChange={(v) => { setEvery(Number(v)); setTurn(0); }} options={[{ v: '2', l: 'Every 2 h' }, { v: '3', l: 'Every 3 h' }, { v: '6', l: 'Every 6 h' }]} />
            <svg viewBox="0 0 360 120" className="mt-2 h-auto w-full" role="img" aria-label={`Position ${turn + 1}: ${pos}`}><title>{`Position ${turn + 1}: ${pos}`}</title><circle cx={58} cy={60} r={46} fill="none" stroke="currentColor" strokeOpacity={0.3} strokeWidth={2} />{Array.from({ length: slots }, (_, i) => { const a = (i / slots) * 6.283 - 1.571; return <circle key={i} cx={58 + Math.cos(a) * 46} cy={60 + Math.sin(a) * 46} r={i === turn % slots ? 7 : 4} fill={i === turn % slots ? VIOLET : 'currentColor'} fillOpacity={i === turn % slots ? 1 : 0.4} />; })}<text x={58} y={64} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">{`${String((turn * every) % 24).padStart(2, '0')}:00`}</text>
              <rect x={150} y={88} width={190} height={14} rx={4} fill={BLUE} opacity={0.35} />{tilt !== 0 && <path d={tilt < 0 ? 'M292,88 L312,88 L300,60Z' : 'M198,88 L178,88 L190,60Z'} fill={AMBER} opacity={0.8} />}<g transform={`rotate(${tilt} 245 66)`}><rect x={200} y={50} width={90} height={32} rx={15} fill={TONES[T].base} stroke={TONES[T].line} /><circle cx={245} cy={82} r={4} fill={RED} /><circle cx={204} cy={74} r={3} fill={RED} opacity={0.6} /><circle cx={286} cy={74} r={3} fill={RED} opacity={0.6} /></g><text x={245} y={20} textAnchor="middle" fontSize={11} fill="currentColor">{pos}</text><text x={245} y={114} textAnchor="middle" fontSize={9} fill="currentColor">cut through the pelvis: dots are sacrum and hip bones</text></svg>
            <div className="mt-2 flex items-center justify-between gap-2"><Button variant="outline" onClick={() => setTurn((turn + 1) % (slots * 4))}><RotateCcw className="h-4 w-4" /> Turn</Button><span className="text-xs text-muted-foreground">{every === 6 ? 'No longer advised as routine (2025 guideline).' : 'Accepted at high risk, on a good foam surface.'} Never flat on the hip at 90°.</span></div></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 12. dressing-picker ───────────── */
const DP: { l: string; v: DressIn }[] = [{ l: 'Vein ulcer, soaking', v: { wet: 'wet', deep: false, infection: 0, eschar: false, ischemic: false } }, { l: 'Deep sacral crater', v: { wet: 'wet', deep: true, infection: 1, eschar: false, ischemic: false } }, { l: 'Dry black heel, no pulse', v: { wet: 'dry', deep: false, infection: 0, eschar: true, ischemic: true } }, { l: 'Skin graft site, dry', v: { wet: 'dry', deep: false, infection: 0, eschar: false, ischemic: false } }, { l: 'Spreading warmth, fever', v: { wet: 'some', deep: true, infection: 3, eschar: false, ischemic: false } }];
const INF = ['None', 'Local', 'Spreading', 'Fever, sepsis'];
function DressingPicker() {
  const [q, setQ] = useState<DressIn>(DP[0].v); const [on, setOn] = useState(DP[0].l); const set = (p: Partial<DressIn>) => { setQ({ ...q, ...p }); setOn(''); }; const r = pickDressing(q); const T = useTone(); const t = TONES[T]; const d = q.deep ? 74 : 26; const drops = { dry: 0, some: 5, wet: 14 }[q.wet]; const R = rng(5); const leave = q.eschar && q.ischemic;
  return (
    <Frame id="dressing-picker" title="Dress it by the fluid" sub="How wet, how deep, how infected: the layers build themselves." src={['sy-pimsd', 'sy-iwii', 'sy-afpvlu']}>
      <Presets items={DP} on={on} onPick={(v, l) => { setQ(v); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 170" className="h-auto w-full rounded-xl bg-muted/40" role="img" aria-label={`Wound in cross-section with ${r.primary}`}><title>{`Wound in cross-section with ${r.primary}`}</title>
            <rect y={56} width={360} height={114} fill="#f1c9cb" /><rect y={120} width={360} height={50} fill="#f8e6b6" /><rect y={56} width={360} height={12} fill={t.base} />
            {q.infection > 0 && <path d={`M${70 - q.infection * 18},56 C90,${90 + d} 270,${90 + d} ${290 + q.infection * 18},56Z`} fill={lesionColor(T, 'red', 0.75)} opacity={0.5} />}
            <path d={`M100,54 C118,${56 + d * 1.25} 242,${56 + d * 1.25} 260,54Z`} fill="#a5423c" stroke="#6e1f22" strokeWidth={2} />
            {q.eschar && <path d="M98,52 C130,66 230,66 262,52 L254,66 C220,80 140,80 106,66Z" fill="#17100e" />}
            {!leave && q.deep && <path d={`M108,54 C124,${54 + d * 1.05} 236,${54 + d * 1.05} 252,54Z`} fill={q.wet === 'wet' ? '#d9e3c4' : '#c8dcec'} opacity={0.92} stroke="#6b8a5a" strokeDasharray="5 4" />}
            {Array.from({ length: drops }, (_, i) => <path key={i} d={`M${118 + R() * 124},${58 + R() * d * 0.5} q-4,7 0,9 q4,-2 0,-9`} fill="#d8a93a" stroke="#8d6a17" strokeWidth={0.5} />)}
            {!leave && !q.deep && <rect x={92} y={42} width={176} height={11} rx={4} fill={q.wet === 'dry' ? '#a8d4e8' : q.wet === 'some' ? '#e8c9a0' : '#d9e3c4'} stroke="#555" strokeWidth={0.6} />}
            <rect x={leave ? 88 : 74} y={26} width={leave ? 184 : 212} height={13} rx={5} fill="#f4efe6" stroke="#8a7f6f" strokeWidth={0.8} />
            <g fontSize={10} fill="currentColor"><text x={8} y={18}>{`Outer layer: ${r.cover}`}</text></g><g fontSize={9} fill="#3a1418"><text x={6} y={84}>dermis</text><text x={6} y={148}>fat</text></g>
          </svg><ToneBar />
          <Segmented label="Fluid" value={q.wet} onChange={(wet) => set({ wet })} options={[{ v: 'dry', l: 'Dry' }, { v: 'some', l: 'Moist' }, { v: 'wet', l: 'Soaks the bandage' }]} />
          <Segmented label="Infection" value={String(q.infection)} onChange={(v) => set({ infection: Number(v) as 0 | 1 | 2 | 3 })} options={INF.map((l, i) => ({ v: String(i), l }))} />
          <div className="grid gap-2 sm:grid-cols-3"><Toggle label="Deep" on={q.deep} onChange={(deep) => set({ deep })} /><Toggle label="Black scab" on={q.eschar} onChange={(eschar) => set({ eschar })} /><Toggle label="Poor flow" on={q.ischemic} onChange={(ischemic) => set({ ischemic })} /></div>
        </div>
        <div className="min-w-0 space-y-3"><Verdict tone={q.infection >= 2 ? 'stop' : r.tone} title={r.primary}>{r.why}</Verdict><Row k="Cover">{r.cover}</Row><Row k="Change">{r.change}</Row><div><div className="mb-1 text-sm font-semibold">Also</div><Bullets items={r.notes} /></div>
          <Row k="On dark skin">Infection may show no erythema. Feel warmth with the back of the hand, compare both sides, and ask about new pain.</Row>
          <Row k="Never">Tight packing, wet-to-dry gauze on clean living tissue, or sharp debridement of a violet, undermined edge (pyoderma gangrenosum).</Row></div>
      </div>
    </Frame>
  );
}

export const TOOLS_SY: Record<string, () => ReactElement> = {
  'vessel-size': () => <VesselSize />,
  'purpura-path': () => <PurpuraPath />,
  'hsp-followup': () => <HspFollowup />,
  'pg-score': () => <PgScore />,
  'pathergy-clock': () => <PathergyClock />,
  'clue-board': () => <ClueBoard />,
  'itch-workup': () => <ItchWorkup />,
  'deficiency-lab': () => <DeficiencyLab />,
  'ulcer-finder': () => <UlcerFinder />,
  'compression-gate': () => <CompressionGate />,
  'pressure-stage': () => <PressureStage />,
  'dressing-picker': () => <DressingPicker />,
};
