/* eslint-disable react-refresh/only-export-components */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointer, type ReactElement, type ReactNode } from 'react';
import { Shuffle, Timer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Cite } from '@/components/ui/Cite';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar } from '@/components/skin/Patch';
import { SkinSection } from '@/components/skin/Section';
import { TONES, blob, clampTone, lesionColor, mix, rng, scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  GROWTH, N_TEXT, PLAIN, SURV, T_LIST, T_TEXT, braaff, clamp, clinicalStage, depthAfter, depthColor, makeBack, marginCm, marginText, moleAt, nodeAdvice, sample, sevenPoint, stageThree, stepOne, survival, tCategory, tenth, threePoint, tumorDepth,
  type Acral, type BackMole, type MoleStyle, type N, type OddKind, type Pt, type Spec, type T, type Tech,
} from '@/lib/clinical/mm';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 45%)';
const BLUE = 'hsl(212 75% 50%)';
const useTone = () => clampTone(useProgress((s) => s.tone));
const press = (fn: () => void) => ({ role: 'button', tabIndex: 0, onClick: fn, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });

function Chips<V extends string>({ items, on, onPick, label = 'Try:' }: { items: { v: V; l: string }[]; on?: V; onPick: (v: V) => void; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      {items.map((p) => <button key={p.v} type="button" aria-pressed={on === p.v} onClick={() => onPick(p.v)} className={cn('rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5', on === p.v && 'border-primary bg-primary/10')}>{p.l}</button>)}
    </div>
  );
}
function Points({ title, rows, total, note }: { title: string; rows: Pt[]; total: number; note: string }) {
  return (
    <div className="rounded-xl border p-3">
      <div className="mb-1 flex items-baseline justify-between text-sm"><b>{title}</b><span className="text-lg font-bold tabular-nums">{total}</span></div>
      {rows.map((r) => <div key={r.label} className={cn('flex items-center gap-2 text-xs', !r.on && 'text-muted-foreground')}><span className="w-6 rounded text-center font-bold text-white" style={{ background: r.on ? RED : 'hsl(220 9% 62%)' }}>{r.on ? `+${r.pts}` : 0}</span>{r.label}</div>)}
      <div className="mt-1 text-xs text-muted-foreground">{note}</div>
    </div>
  );
}

/* ───────────── the dermatoscope field ───────────── */
/** Hexagon mesh of a pigment network. jitter 0 = even, 1 = broken. */
function mesh(seed: number, cell: number, jitter: number) {
  const thin: string[] = [], mid: string[] = [], thick: string[] = [];
  const h = (x: number, y: number, k: number) => { const v = Math.sin(Math.round(x * 2) * 12.9898 + Math.round(y * 2) * 78.233 + seed * 3.7 + k * 41.3) * 43758.5453; return v - Math.floor(v); };
  const dx = cell * Math.sqrt(3), dy = cell * 1.5; const n = Math.ceil(90 / dy);
  for (let r = -n; r <= n; r++) for (let c = -n; c <= n; c++) {
    const cx = 120 + c * dx + (Math.abs(r) % 2 ? dx / 2 : 0), cy = 120 + r * dy;
    if (Math.hypot(cx - 120, cy - 120) > 96) continue;
    const v = [0, 1, 2, 3].map((k) => { const a = ((30 + 60 * k) * Math.PI) / 180; const x = cx + Math.cos(a) * cell, y = cy + Math.sin(a) * cell; return [x + (h(x, y, 1) - 0.5) * cell * 1.3 * jitter, y + (h(x, y, 2) - 0.5) * cell * 1.3 * jitter]; });
    for (let k = 0; k < 3; k++) {
      const q = h(cx + k * 5, cy, 3); if (jitter > 0.2 && q < 0.16) continue;
      const d = `M${v[k][0].toFixed(1)},${v[k][1].toFixed(1)}L${v[k + 1][0].toFixed(1)},${v[k + 1][1].toFixed(1)}`;
      (jitter < 0.2 ? mid : q < 0.45 ? thin : q < 0.75 ? mid : thick).push(d);
    }
  }
  return [thin.join(''), mid.join(''), thick.join('')];
}
/** Tree-like vessel: trunk with finer and finer branches. */
function tree(seed: number, x: number, y: number, a: number, len: number, w: number, out: { d: string; w: number }[] = [], R = rng(seed)) {
  if (len < 7 || out.length > 40) return out;
  const b = a + (R() - 0.5) * 0.5; const x2 = x + Math.cos(b) * len, y2 = y + Math.sin(b) * len;
  out.push({ d: `M${x.toFixed(1)},${y.toFixed(1)}Q${(x + Math.cos(a + 0.3) * len * 0.5).toFixed(1)},${(y + Math.sin(a + 0.3) * len * 0.5).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`, w });
  tree(seed, x2, y2, b + 0.35 + R() * 0.4, len * 0.72, w * 0.62, out, R); tree(seed, x2, y2, b - 0.35 - R() * 0.4, len * 0.68, w * 0.58, out, R);
  return out;
}
/** Small spiral: a coiled (glomerular) vessel. */
const coil = (x: number, y: number, a: number) => `M${Array.from({ length: 22 }, (_, k) => `${(x + Math.cos(a + k * 0.62) * (0.7 + k * 0.24)).toFixed(1)},${(y + Math.sin(a + k * 0.62) * (0.7 + k * 0.24)).toFixed(1)}`).join('L')}`;
const inRing = (seed: number, n: number, r0: number, r1: number, a0 = 0, a1 = 6.283) => { const R = rng(seed + 7); return Array.from({ length: n }, (_, i) => { const a = a0 + ((i + R() * 0.7) / n) * (a1 - a0); const d = r0 + R() * (r1 - r0); return { x: 120 + Math.cos(a) * d, y: 120 + Math.sin(a) * d, a, q: R() }; }); };

function DermField({ spec: s, seed = 3, title, className, acral }: { spec: Spec; seed?: number; title: string; className?: string; acral?: boolean }) {
  const tn = useTone(); const t = TONES[tn]; const g = `d${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const brown = lesionColor(tn, 'brown', 0.62), dark = mix(t.hues.brown, '#1a0d08', 0.55), red = lesionColor(tn, 'red', 1);
  const base = s.homog === 'blue' ? '#46659a' : s.homog === 'pink' ? mix(lesionColor(tn, 'red', 0.35), '#ffd9d2', tn > 3 ? 0.12 : 0.25) : s.lagoon ? lesionColor(tn, 'red', 0.45) : s.net === 'none' ? brown : mix(t.base, brown, 0.55);
  const irr = s.asym ? 0.62 : 0.1; const outline = blob(120, 120, 80, irr, seed, s.asym ? 1.12 : 1, s.asym ? 9 : 14);
  const net = useMemo(() => (s.net === 'none' ? null : mesh(seed, s.net === 'regular' ? 7.2 : 8.4, s.net === 'regular' ? 0.06 : 0.75)), [s.net, seed]);
  const vess = useMemo(() => (s.vessel === 'arbor' ? [...tree(seed + 4, 52, 88, 0.35, 42, 4), ...tree(seed + 9, 186, 150, 3.5, 34, 3.2)] : []), [s.vessel, seed]);
  const even = scatter(s.glob === 'regular' ? 70 : 0, seed + 2, { x: 48, y: 48, w: 144, h: 144 }, 3, 4, 5).filter((p) => Math.hypot(p.x - 120, p.y - 120) < 68);
  const odd = s.glob === 'irregular' ? [...inRing(seed + 3, 16, 38, 74, 3.4, 5.6), ...inRing(seed + 5, 6, 10, 60)] : [];
  const rays = s.streak === 'even' ? inRing(1, 26, 70, 70).map((p, i) => ({ ...p, a: (i / 26) * 6.283 })) : s.streak === 'uneven' ? inRing(seed, 9, 66, 74, 0.2, 1.5) : [];
  const grid = scatter(26, seed + 13, { x: 56, y: 56, w: 128, h: 128 }, 3, 5, 9).filter((p) => Math.hypot(p.x - 120, p.y - 120) < 70);
  const hue = s.homog === 'blue' ? '#2f4a7a' : dark;
  return (
    <svg viewBox="0 0 240 240" className={cn('mx-auto h-auto w-full max-w-[330px]', className)} role="img" aria-label={title}>
      <title>{title}</title>
      <defs>
        <clipPath id={`${g}f`}><circle cx={120} cy={120} r={112} /></clipPath><clipPath id={`${g}l`}><path d={outline} /></clipPath>
        <filter id={`${g}b`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7" /></filter><filter id={`${g}s`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2" /></filter>
        <radialGradient id={`${g}m`}><stop offset="0.62" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity={s.net === 'regular' ? 0.05 : 0.75} /></radialGradient><mask id={`${g}k`}><circle cx={120} cy={120} r={96} fill={`url(#${g}m)`} /></mask>
        <radialGradient id={`${g}v`}><stop offset="0.8" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.35" /></radialGradient>
      </defs>
      <circle cx={120} cy={120} r={117} fill="#15181c" />
      <g clipPath={`url(#${g}f)`}>
        <rect width={240} height={240} fill={t.base} />
        {acral && Array.from({ length: 16 }, (_, i) => <path key={i} d={`M0,${i * 16 - 4} q60,-14 120,0 t120,0`} fill="none" stroke={t.line} strokeWidth={1.4} opacity={0.4} />)}
        <path d={outline} fill={base} filter={`url(#${g}s)`} />
        {rays.map((p, i) => { const L = s.streak === 'even' ? 26 : 16 + p.q * 18; const x1 = 120 + Math.cos(p.a) * 66, y1 = 120 + Math.sin(p.a) * 66, x2 = 120 + Math.cos(p.a) * (66 + L), y2 = 120 + Math.sin(p.a) * (66 + L); return <g key={i}><path d={`M${x1},${y1}L${x2},${y2}`} stroke={hue} strokeWidth={s.streak === 'even' ? 3.4 : 2.4 + p.q * 3} strokeLinecap="round" /><circle cx={x2} cy={y2} r={s.streak === 'even' ? 3 : 2 + p.q * 2.6} fill={hue} /></g>; })}
        <g clipPath={`url(#${g}l)`}>
          {s.streak === 'even' && <circle cx={120} cy={120} r={66} fill={dark} opacity={0.75} filter={`url(#${g}s)`} />}
          {net && <g mask={`url(#${g}k)`} fill="none" strokeLinecap="round" stroke={s.net === 'regular' ? mix(dark, brown, 0.35) : dark}><path d={net[0]} strokeWidth={1} /><path d={net[1]} strokeWidth={s.net === 'regular' ? 1.7 : 2.2} /><path d={net[2]} strokeWidth={4.2} stroke={mix(dark, '#2a2a30', 0.6)} /></g>}
          {s.blotch === 'even' && <circle cx={120} cy={120} r={30} fill={mix(dark, '#000000', 0.35)} opacity={0.9} filter={`url(#${g}s)`} />}
          {s.blotch === 'uneven' && <path d={blob(158, 138, 25, 0.8, seed + 8)} fill="#140d0c" opacity={0.95} filter={`url(#${g}s)`} />}
          {s.regress && <g><path d={blob(84, 140, 31, 0.6, seed + 6)} fill={mix('#fdf3ea', t.base, 0.2)} opacity={0.85} filter={`url(#${g}s)`} />{scatter(46, seed + 21, { x: 54, y: 110, w: 62, h: 62 }, 0.8, 1.3, 1.5).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#6f7f95" />)}</g>}
          {even.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={dark} opacity={0.85} />)}
          {odd.map((p, i) => <path key={i} d={blob(p.x, p.y, 1.6 + p.q * 4.6, 0.4, i + 2)} fill={mix(dark, '#000000', 0.3)} />)}
          {s.lagoon && scatter(20, seed + 31, { x: 46, y: 46, w: 148, h: 148 }, 9, 17, 3).map((p, i) => <path key={i} d={blob(p.x, p.y, p.r, 0.22, p.seed)} fill={i % 4 === 1 ? '#4c1638' : i % 3 ? '#9c1f30' : '#741b3a'} stroke={mix('#f6d8d2', t.base, 0.3)} strokeWidth={1.4} />)}
          {s.patch && <path d={blob(120, 120, 33, 0.4, seed + 4)} fill={mix('#fff6ee', t.base, 0.18)} opacity={0.93} filter={`url(#${g}s)`} />}
          {s.veil && <g><path d={blob(104, 96, 36, 0.5, seed + 9, 1.25)} fill="#3f5f94" opacity={0.85} filter={`url(#${g}b)`} /><path d={blob(98, 90, 26, 0.5, seed + 10, 1.3)} fill="#cfdcee" opacity={0.55} filter={`url(#${g}b)`} /></g>}
          {s.leaf && [0.9, 2.6, 4.4].map((a, i) => { const x = 120 + Math.cos(a) * 60, y = 120 + Math.sin(a) * 60; return <g key={i} fill={i % 2 ? '#4c5a72' : '#5b4a44'} opacity={0.95}>{[-0.7, 0, 0.7].map((o) => <ellipse key={o} cx={x + Math.cos(a + o) * 9} cy={y + Math.sin(a + o) * 9} rx={11} ry={4.6} transform={`rotate(${((a + o) * 180) / Math.PI} ${x + Math.cos(a + o) * 9} ${y + Math.sin(a + o) * 9})`} />)}</g>; })}
          {s.leaf && <path d={blob(128, 104, 13, 0.25, seed + 2, 1.4)} fill="#566783" opacity={0.85} />}
          {s.comedo && grid.slice(0, 12).map((p, i) => <path key={i} d={blob(p.x, p.y, p.r * 1.2, 0.35, i + 4)} fill="#241712" stroke="#6b4a30" strokeWidth={1.2} />)}
          {s.milia && grid.slice(s.comedo ? 12 : 0, 24).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r * 0.8} fill="#fff7e2" opacity={0.95} filter={`url(#${g}s)`} />)}
          {s.circles && grid.slice(0, 13).map((p, i) => <g key={i}><circle cx={p.x} cy={p.y} r={6.5} fill="#e2b25a" stroke="#fff8ee" strokeWidth={3} /></g>)}
          {vess.map((v, i) => <path key={i} d={v.d} fill="none" stroke={mix('#c2182f', '#5a0a1e', tn > 3 ? 0.35 : 0)} strokeWidth={v.w} strokeLinecap="round" />)}
          {s.vessel === 'comma' && grid.slice(0, 12).map((p, i) => <path key={i} d={`M${p.x},${p.y} q8,-5 11,5`} fill="none" stroke={red} strokeWidth={2.6} strokeLinecap="round" transform={`rotate(${(p.seed % 9) * 9} ${p.x} ${p.y})`} />)}
          {s.vessel === 'dotted' && scatter(80, seed + 41, { x: 50, y: 50, w: 140, h: 140 }, 1.3, 1.8, 6).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={red} />)}
          {s.vessel === 'looped' && inRing(seed + 1, 20, 50, 72).map((p, i) => <g key={i} transform={`rotate(${(p.a * 180) / Math.PI + 90} ${p.x} ${p.y})`}><path d={`M${p.x - 3},${p.y + 8} V${p.y - 4} Q${p.x},${p.y - 10} ${p.x + 3},${p.y - 4} V${p.y + 8}`} fill="none" stroke="#fff3ea" strokeWidth={6} opacity={0.7} /><path d={`M${p.x - 2.6},${p.y + 8} V${p.y - 4} Q${p.x},${p.y - 9} ${p.x + 2.6},${p.y - 4} V${p.y + 8}`} fill="none" stroke={red} strokeWidth={1.7} /></g>)}
          {s.vessel === 'coiled' && inRing(seed + 1, 26, 12, 70).map((p, i) => <path key={i} d={coil(p.x, p.y, p.a)} fill="none" stroke={red} strokeWidth={1.4} />)}
          {s.vessel === 'mixed' && <g><path d={blob(142, 104, 28, 0.6, seed + 3)} fill="#e88f96" opacity={0.55} filter={`url(#${g}b)`} />{inRing(seed + 1, 10, 8, 62).map((p, i) => <path key={i} d={`M${p.x},${p.y} q${4 + p.q * 5},${-7 + p.q * 5} 9,-1 t${7 + p.q * 5},${p.q * 6}`} fill="none" stroke={red} strokeWidth={1 + p.q * 2} strokeLinecap="round" />)}{scatter(26, seed + 44, { x: 60, y: 60, w: 110, h: 110 }, 1.2, 2, 6).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={red} />)}</g>}
        </g>
        <circle cx={120} cy={120} r={113} fill={`url(#${g}v)`} />
        {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${60 + i * 12},232 v${i % 5 ? -5 : -10}`} stroke="#fff" strokeWidth={1} opacity={0.85} />)}
      </g>
      <text x={120} y={218} textAnchor="middle" fontSize={8} fill="#fff" opacity={0.9}>1 mm marks</text>
    </svg>
  );
}

/* ───────────── skin in depth, to scale in mm ───────────── */
const DS = { w: 360, h: 250, top: 34, L: 8, R: 276 };
function DepthSection({ depth, max = 6, ulcer, title, raise = 0, pink, children, onDepth, svgRef, hideTumor }: { depth: number; max?: number; ulcer?: boolean; title: string; raise?: number; pink?: boolean; children?: (sy: (mm: number) => number, sx: (q: number) => number) => ReactNode; onDepth?: (mm: number) => void; svgRef?: React.RefObject<SVGSVGElement>; hideTumor?: boolean }) {
  const tn = useTone(); const t = TONES[tn]; const g = `z${useId().replace(/[^a-zA-Z0-9]/g, '')}`; const drag = useRef(false);
  const own = useRef<SVGSVGElement>(null); const ref = svgRef ?? own;
  const k = (DS.h - DS.top - 14) / max; const sy = (mm: number) => DS.top + mm * k; const sx = (q: number) => 52 + q * 180;
  const pts = Array.from({ length: 41 }, (_, i) => i / 40);
  const top = (q: number) => DS.top - raise * Math.sin(Math.PI * q) * 16;
  const tumor = `M${pts.map((q) => `${sx(q).toFixed(1)},${top(q).toFixed(1)}`).join('L')}L${[...pts].reverse().map((q) => `${sx(q).toFixed(1)},${(sy(Math.max(0.07, tumorDepth(q, depth))) + (depth < 0.05 ? 0 : 1)).toFixed(1)}`).join('L')}Z`;
  const cells = scatter(150, 5, { x: 52, y: DS.top - 14, w: 180, h: DS.h - DS.top }, 1.5, 2.4, 1.2);
  const at = (e: RPointer) => { if (!onDepth || !ref.current) return; const b = ref.current.getBoundingClientRect(); if (b.height < 1) return; onDepth(tenth(clamp(((((e.clientY - b.top) / b.height) * DS.h) - DS.top) / k, 0, max))); };
  return (
    <svg ref={ref} viewBox={`0 0 ${DS.w} ${DS.h}`} className={cn('h-auto w-full select-none rounded-xl', onDepth && 'cursor-ns-resize touch-none')} role="img" aria-label={title}
      onPointerDown={onDepth ? (e) => { drag.current = true; at(e); } : undefined} onPointerMove={onDepth ? (e) => { if (drag.current) at(e); } : undefined} onPointerUp={() => { drag.current = false; }} onPointerLeave={() => { drag.current = false; }}>
      <title>{title}</title>
      <defs><clipPath id={`${g}t`}><path d={tumor} /></clipPath></defs>
      <rect x={DS.L} y={DS.top} width={DS.R - DS.L} height={DS.h - DS.top} fill="#f1c9cb" /><rect x={DS.L} y={DS.top} width={DS.R - DS.L} height={Math.max(6, 0.3 * k)} fill="#f7dcdc" />
      <rect x={DS.L} y={Math.min(DS.h, sy(2.5))} width={DS.R - DS.L} height={Math.max(0, DS.h - sy(2.5))} fill="#f8e6b6" />
      {max > 2.6 && Array.from({ length: 24 }, (_, i) => { const y = sy(2.5) + 12 + (i > 11 ? 22 : 0); return y < DS.h - 4 && i !== 23 ? <circle key={i} cx={20 + (i % 12) * 22 + (i > 11 ? 11 : 0)} cy={y} r={10} fill="#fdf3d4" stroke="#dfc27a" strokeWidth={0.8} /> : null; })}
      {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M${12 + ((i * 53) % 230)},${sy(0.4) + (i % 6) * Math.min(18, (2 * k) / 6)} q12,-5 24,0`} fill="none" stroke="#d99aa3" strokeWidth={1.4} opacity={0.6} />)}
      <rect x={DS.L} y={DS.top - 3} width={DS.R - DS.L} height={7} fill={mix('#c983a3', '#3a1d14', 0.12 + tn * 0.13)} /><rect x={DS.L} y={DS.top - 5} width={DS.R - DS.L} height={2.4} fill={mix('#f3d8c8', t.base, 0.3)} />
      {!hideTumor && <g><path d={tumor} fill={pink ? '#d58c9c' : '#6d4660'} opacity={0.92} /><g clipPath={`url(#${g}t)`}>{cells.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={c.r} fill={pink ? '#8d3458' : i % 3 ? '#33182c' : '#2a130c'} />)}</g>
        {ulcer && <path d={`M${sx(0.52)},${top(0.52) - 5} L${sx(0.6)},${DS.top + 9} L${sx(0.78)},${DS.top + 9} L${sx(0.86)},${top(0.86) - 5}Z`} fill="#f0d9a2" stroke="#a83a35" strokeWidth={1.4} />}</g>}
      <g className="text-foreground" fontSize={9.5}>{Array.from({ length: Math.floor(max) + 1 }, (_, i) => <g key={i}><path d={`M${DS.R},${sy(i)} h7`} stroke="currentColor" /><text x={DS.R + 10} y={sy(i) + 3} fill="currentColor">{i}</text></g>)}{Array.from({ length: Math.floor(max * 5) + 1 }, (_, i) => <path key={i} d={`M${DS.R},${sy(i / 5)} h4`} stroke="currentColor" strokeWidth={0.6} />)}<text x={DS.R + 22} y={sy(0) + 3} fill="currentColor">mm</text></g>
      {children?.(sy, sx)}
    </svg>
  );
}

/* ───────────── moles drawn from above ───────────── */
function MoleTop({ m, tone, show }: { m: BackMole; tone: number; show?: boolean }) {
  const b = lesionColor(tone, 'brown', 0.72), d = mix(lesionColor(tone, 'brown', 1), '#140a06', 0.35), p = lesionColor(tone, 'red', tone > 3 ? 0.4 : 0.32);
  const { x, y, r, seed } = m; const o = blob(x, y, r, 0.12, seed, 1.08);
  const body = m.odd === 'dark' ? <><path d={blob(x, y, r, 0.6, seed, 1.15, 9)} fill={mix(d, '#000000', 0.4)} /><path d={blob(x + 2, y + 1, r * 0.45, 0.6, seed + 3)} fill="#33425e" /></>
    : m.odd === 'pinkbump' ? <><path d={blob(x + 0.8, y + 1.3, r, 0.08, seed)} fill="#000" opacity={0.3} /><path d={blob(x, y, r, 0.08, seed)} fill={mix(lesionColor(tone, 'red', 0.62), '#ff9aa0', tone > 3 ? 0.25 : 0.1)} /><ellipse cx={x - r * 0.3} cy={y - r * 0.35} rx={r * 0.3} ry={r * 0.18} fill="#fff" opacity={0.7} /></>
      : m.odd === 'gray' ? <><path d={blob(x, y, r, 0.55, seed, 1.2, 9)} fill={b} /><path d={blob(x - r * 0.35, y, r * 0.55, 0.6, seed + 2)} fill="#8895a8" /><path d={blob(x + r * 0.4, y + r * 0.2, r * 0.34, 0.5, seed + 4)} fill={mix('#fff2e6', TONES[tone].base, 0.3)} /></>
        : m.odd === 'big' ? <><path d={blob(x, y, r, 0.6, seed, 1.25, 8)} fill={b} /><path d={blob(x + r * 0.3, y - r * 0.2, r * 0.5, 0.6, seed + 6)} fill={d} /><path d={blob(x - r * 0.4, y + r * 0.3, r * 0.3, 0.6, seed + 8)} fill={p} /></>
          : m.odd === 'tinyblack' ? <path d={blob(x, y, r, 0.25, seed)} fill="#0d0606" stroke={tone > 4 ? '#6b7da0' : 'none'} strokeWidth={0.5} />
            : m.style === 'solid' ? <path d={o} fill={b} /> : m.style === 'eclipse' ? <><path d={o} fill={d} /><path d={blob(x, y, r * 0.64, 0.12, seed + 1)} fill={mix(b, TONES[tone].base, 0.45)} /></>
              : m.style === 'cockade' ? <><path d={o} fill={mix(b, TONES[tone].base, 0.3)} /><path d={blob(x, y, r * 0.7, 0.1, seed + 1)} fill={mix(TONES[tone].base, b, 0.25)} /><path d={blob(x, y, r * 0.42, 0.1, seed + 2)} fill={d} /></>
                : m.style === 'pink' ? <path d={o} fill={p} /> : <><path d={o} fill={mix(b, TONES[tone].base, 0.4)} /><path d={blob(x, y, r * 0.55, 0.15, seed + 1)} fill={d} /></>;
  return <g>{body}{show && <circle cx={x} cy={y} r={r + 7} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="5 3" />}</g>;
}

/* ───────────── 1. mole-life ───────────── */
type MKind = 'ordinary' | 'halo' | 'spitz' | 'reed' | 'blue' | 'spilus';
const MK: Record<MKind, { l: string; text: string; act: string }> = {
  ordinary: { l: 'Ordinary', text: 'Melanocyte nests start at the junction, drop into the dermis and lose pigment. The flat dark spot of a teenager is the soft pale bump of a grandparent.', act: 'New moles are normal in a child and unusual after middle age. Judge change against the other moles.' },
  halo: { l: 'Halo', text: 'T cells attack the nests. A white ring forms, the mole turns pink, vanishes, and the color returns over years. Mean onset 15 years, usually on the upper back.', act: 'An even ring around an ordinary mole in a teenager: watch. Look at the rest of the skin for vitiligo. An uneven ring, an odd center or a new halo in an older adult: full skin exam and biopsy of the center if it looks wrong.' },
  spitz: { l: 'Spitz', text: 'A firm pink or red-brown dome in a child, often on the face or a leg, that grew over months. On dark skin it is brown to violet-brown.', act: 'Under 12 years, flat or slightly raised and symmetric: watch until it stops changing. Nodular or asymmetric at any age, or any after 12: excise.' },
  reed: { l: 'Reed', text: 'The black cousin of Spitz: a small, flat, very dark, even spot, often on a limb. The dermatoscope shows a starburst.', act: 'The same rule as Spitz. After 12 years a starburst is excised because melanoma can copy it.' },
  blue: { l: 'Blue', text: 'Pigment sits deep in the dermis, and short light waves scatter back: steel blue to blue-black, smooth, under 1 cm, on the face, hands or feet.', act: 'Stable for years and one even blue: leave it. New, growing or patchy: excise.' },
  spilus: { l: 'Spilus', text: 'A tan patch from the first year of life with darker dots that appear on it over the years.', act: 'Check the dots like any other mole. Biopsy the one dot that differs.' },
};
function MoleLife() {
  const tn = useTone(); const t = TONES[tn]; const [age, setAge] = useState(16); const [kind, setKind] = useState<MKind>('ordinary'); const [stage, setStage] = useState(1);
  const m = moleAt(age); const b = lesionColor(tn, 'brown', 0.9);
  const color = kind === 'halo' ? [b, lesionColor(tn, 'red', 0.45), 'none', 'none'][stage - 1] : mix(TONES[tn].base, mix(b, lesionColor(tn, 'red', 0.4), 1 - m.pigment), 0.35 + 0.65 * m.pigment);
  const r = 8 + 20 * m.size; const nests = Array.from({ length: 15 }, (_, i) => ({ x: 82 + (i % 5) * 26 + (i > 9 ? 12 : 0), row: Math.floor(i / 5) }));
  const drop = kind === 'blue' ? 1 : kind === 'ordinary' ? m.drop : kind === 'spilus' || kind === 'reed' ? 0 : 0.45; const alive = kind === 'ordinary' ? m.size : kind === 'halo' ? [1, 0.6, 0, 0][stage - 1] : 1;
  const name = { none: 'Not there yet', junctional: 'Junctional: flat, dark', compound: 'Compound: raised, brown', dermal: 'Dermal: dome, pale', fading: 'Fading' }[m.stage];
  return (
    <Frame id="mole-life" title="The life of a mole" sub="Move the years. The nests drop, the bump rises, the color goes." src={['mm-dermnet', 'mm-nevchild', 'mm-halo17', 'mm-lallas18']}>
      <div className="mb-3 space-y-2"><Segmented value={kind} onChange={setKind} options={(Object.keys(MK) as MKind[]).map((v) => ({ v, l: MK[v].l }))} /><ToneBar /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <SkinPatch lesions={[]} mm={20} title={`${MK[kind].l} nevus seen from above`}>
            {kind === 'ordinary' && m.size > 0.02 && <g>{m.raise > 0.1 && <ellipse cx={120 + 3 * m.raise} cy={80 + 6 * m.raise} rx={r * 1.05} ry={r} fill="#000" opacity={0.25 * m.raise} />}<path d={blob(120, 80, r, 0.1, 3)} fill={color} />{m.raise > 0.1 && <ellipse cx={120 - r * 0.3} cy={80 - r * 0.35} rx={r * 0.35} ry={r * 0.2} fill="#fff" opacity={0.45 * m.raise} />}{age > 28 && age < 80 && [0, 1].map((i) => <path key={i} d={`M${114 + i * 9},78 q4,-14 ${12 + i * 5},-20`} stroke="#1d1310" fill="none" strokeWidth={0.8} />)}</g>}
            {kind === 'halo' && <g>{stage < 4 && <path d={blob(120, 80, 44, 0.12, 6)} fill={mix('#fff4ea', t.base, 0.12)} opacity={0.95} />}{stage < 3 && <path d={blob(120, 80, 18, 0.1, 4)} fill={color} />}</g>}
            {kind === 'spitz' && <g><path d={blob(123, 86, 34, 0.05, 2)} fill="#000" opacity={0.25} /><path d={blob(120, 80, 34, 0.05, 2)} fill={mix(lesionColor(tn, 'red', 0.55), lesionColor(tn, 'brown', 0.7), tn / 8)} /><ellipse cx={108} cy={66} rx={12} ry={6} fill="#fff" opacity={0.6} /></g>}
            {kind === 'reed' && <path d={blob(120, 80, 26, 0.12, 5, 1, 20)} fill={mix(lesionColor(tn, 'black', 1), '#000000', 0.2)} />}
            {kind === 'blue' && <g><path d={blob(122, 84, 30, 0.05, 2)} fill="#000" opacity={0.2} /><path d={blob(120, 80, 30, 0.05, 2)} fill={mix('#3a527e', lesionColor(tn, 'blue', 1), 0.5)} /><ellipse cx={110} cy={68} rx={9} ry={5} fill="#fff" opacity={0.4} /></g>}
            {kind === 'spilus' && <g><path d={blob(120, 78, 62, 0.35, 8, 1.4)} fill={lesionColor(tn, 'brown', 0.28)} />{scatter(16, 9, { x: 50, y: 30, w: 140, h: 96 }, 2, 5, 6).map((p, i) => <path key={i} d={blob(p.x, p.y, p.r, 0.2, p.seed)} fill={b} />)}</g>}
          </SkinPatch>
          {kind === 'ordinary' && <><Slider label="Age" value={age} min={0} max={90} unit=" y" onChange={setAge} /><Chips items={[['5', 'Child, 5'], ['14', 'Teen, 14'], ['30', 'Adult, 30'], ['55', 'Age 55'], ['82', 'Age 82']].map(([v, l]) => ({ v, l }))} on={String(age)} onPick={(v) => setAge(Number(v))} /></>}
          {kind === 'halo' && <Slider label="Stage of the halo" value={stage} min={1} max={4} onChange={setStage} hint={['ring around a brown mole', 'the mole turns pink', 'only the white spot is left', 'color comes back'][stage - 1]} />}
        </div>
        <div className="min-w-0 space-y-2">
          <SkinSection title={`Nests of ${MK[kind].l.toLowerCase()} nevus cells in the skin`} infiltrate={kind === 'halo' && stage < 3 ? 'band' : 'none'} epidermis={kind === 'spitz' ? 1.3 : 1}>
            {alive > 0.02 && nests.map((n, i) => { const y = clamp(88 + n.row * 15 * (0.3 + drop) + drop * 46 + (kind === 'blue' ? 18 : 0), 84, 190); return <g key={i} opacity={clamp(alive * 1.4, 0, 1)}>{[0, 1, 2, 3, 4].map((q) => <circle key={q} cx={n.x + Math.cos(q * 1.26) * 4} cy={y + Math.sin(q * 1.26) * 4} r={3} fill={kind === 'blue' ? '#2c2a4d' : mix('#c98ba4', '#3a1c10', kind === 'ordinary' ? m.pigment * 0.85 : kind === 'spitz' ? 0.35 : 0.8)} stroke="#4a2440" strokeWidth={0.4} />)}</g>; })}
          </SkinSection>
          {kind === 'ordinary' && <Plot h={150} x={[0, 90]} y={[0, 1]} xTicks={[0, 15, 30, 45, 60, 75, 90]} xLabel="age, years (a scheme, not measured data)" title="Size, height and color of one mole over life">{(sx, sy) => <g fill="none" strokeWidth={2.2}>{([['size', BLUE], ['raise', GREEN], ['pigment', AMBER]] as const).map(([k, c]) => <path key={k} d={pathOf(Array.from({ length: 46 }, (_, i) => [i * 2, k === 'pigment' ? moleAt(i * 2).pigment * (i * 2 > 5 ? 1 : 0) : moleAt(i * 2)[k]] as [number, number]), sx, sy)} stroke={c} />)}<line x1={sx(age)} x2={sx(age)} y1={sy(0)} y2={sy(1)} stroke={RED} strokeDasharray="4 3" /><g stroke="none" fontSize={10}><text x={sx(24)} y={sy(0.86)} fill={BLUE}>size</text><text x={sx(48)} y={sy(0.45)} fill={GREEN}>height</text><text x={sx(68)} y={sy(0.55)} fill={AMBER}>color</text></g></g>}</Plot>}
        </div>
      </div>
      <div className="mt-3"><Verdict tone="info" title={kind === 'ordinary' ? name : `${MK[kind].l} nevus${kind === 'halo' ? `, stage ${stage}` : ''}`}>{MK[kind].text} {kind === 'ordinary' && age >= 11 && age <= 14 ? 'In a school study, 75% of children gained new back moles between 11 and 14, and 28% lost at least one. ' : ''}<b>{MK[kind].act}</b></Verdict></div>
    </Frame>
  );
}

/* ───────────── 2. ugly-duckling ───────────── */
const STYLE: Record<MoleStyle, string> = { solid: 'solid brown', eclipse: 'eclipse (pale center, dark rim)', cockade: 'cockade (target rings)', twotone: 'fried egg (dark center, tan rim)', pink: 'solid pink' };
const ODD: Record<OddKind, string> = { dark: 'It is black with a blue spot and a ragged edge. No other mole here is black.', pinkbump: 'It is a pink, shiny bump among flat brown moles. Amelanotic and nodular melanomas look like this and score nothing on color.', gray: 'It holds gray and white areas: melanin in the dermis and scar, the marks of regression.', big: 'It is about twice as wide as its neighbors, with three colors and a notched edge.', tinyblack: 'It is only about 2.5 mm wide, but jet black. Small size does not clear a mole that differs from all its neighbors.' };
function UglyDuckling() {
  const tn = useTone(); const [seed, setSeed] = useState(4); const [pick, setPick] = useState<number | null>(null); const [score, setScore] = useState([0, 0]); const [timed, setTimed] = useState(false); const [left, setLeft] = useState(20);
  const B = useMemo(() => makeBack(seed), [seed]); const done = pick !== null; const right = pick === B.odd;
  const choose = (i: number) => { if (done) return; setPick(i); setScore(([a, n]) => [a + (i === B.odd ? 1 : 0), n + 1]); };
  useEffect(() => { if (!timed || done) return; const id = window.setInterval(() => { if (!document.hidden) setLeft((v) => Math.max(0, v - 1)); }, 1000); return () => window.clearInterval(id); }, [timed, done, seed]);
  useEffect(() => { if (timed && left === 0 && !done) { setPick(-2); setScore(([a, n]) => [a, n + 1]); } }, [timed, left, done]);
  const next = () => { setSeed((s) => s + 1); setPick(null); setLeft(20); };
  const odd = B.odd >= 0 ? B.moles[B.odd] : null;
  return (
    <Frame id="ugly-duckling" title="Find the ugly duckling" sub="Every back has its own style of mole. Learn the family first, then tap the one that does not belong. Some backs have none." src={['mm-ugly08', 'mm-dermnet']}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><ToneBar /><span className="text-sm font-semibold tabular-nums">{score[0]} / {score[1]} right</span></div>
      <SkinPatch lesions={[]} w={360} h={260} mm={180} title={`Patch of upper back with ${B.moles.length} moles`}>
        {B.moles.map((m, i) => (
          <g key={i} {...press(() => choose(i))} aria-label={`Mole ${i + 1}`} className="cursor-pointer outline-none [&:focus-visible>circle.hit]:stroke-white">
            <circle className="hit" cx={m.x} cy={m.y} r={13} fill="transparent" stroke="transparent" strokeWidth={1.5} /><MoleTop m={m} tone={tn} show={done && i === B.odd} />{done && pick === i && !right && <path d={`M${m.x - 9},${m.y - 9}l18,18m0,-18l-18,18`} stroke={AMBER} strokeWidth={2} />}
          </g>
        ))}
      </SkinPatch>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => choose(-1)} disabled={done}>No odd one here</Button><Button onClick={next}><Shuffle className="h-4 w-4" /> Next back</Button>
        <Button variant="soft" onClick={() => { setTimed(!timed); setLeft(20); }}><Timer className="h-4 w-4" /> {timed ? `${left} s, tap to stop the clock` : '20-second clock'}</Button>
      </div>
      {done && <div className="mt-3"><Verdict tone={right ? 'ok' : 'warn'} title={pick === -2 ? 'Time is up' : right ? (odd ? 'Found it' : 'Right: this back is clear') : odd ? 'Not that one: see the dashed ring' : 'This back had no odd mole'}>The family here: {B.styles.map((s) => STYLE[s]).join(' and ')}. {odd?.odd ? `${ODD[odd.odd]} It goes under the dermatoscope and, unless that clears it, to biopsy.` : 'Every mole fits the family. Nothing to biopsy on this patch.'}</Verdict></div>}
      <p className="mt-3 text-sm text-muted-foreground">In the 2008 test on overview photographs of backs, all 5 melanomas and only 3 of 140 benign moles stood out to at least two thirds of the readers. Sensitivity was 90% for the whole group and 85% for staff who were not clinicians. <Cite ids={['mm-ugly08']} /></p>
    </Frame>
  );
}

/* ───────────── 3. atypical-report ───────────── */
type Grade = 'mild' | 'moderate' | 'severe'; type Marg = 'clear' | 'positive'; type Rest = 'none' | 'pigment';
function AtypicalReport() {
  const [g, setG] = useState<Grade>('moderate'); const [m, setM] = useState<Marg>('positive'); const [r, setR] = useState<Rest>('none');
  const out = g === 'severe'
    ? m === 'clear' ? { tone: 'ok' as const, t: 'Clear margins: no second cut', b: 'A high-grade nevus that is already out with clear margins needs no re-excision. Skin exams go on, because the person carries the risk.' } : { tone: 'stop' as const, t: 'Take the rest out', b: 'Complete excision is advised for high grade. The pathologist is saying that melanoma in situ is close. If the report cannot exclude it, treat it as in situ with a 0.5 to 1 cm margin and ask for an expert second read.' }
    : r === 'pigment' ? { tone: 'warn' as const, t: 'Pigment is still there: excise what is left', b: 'The studies that support watching only counted moles with no visible pigment left. Remaining pigment was not sampled, so the grade may be too low.' }
      : m === 'clear' ? { tone: 'ok' as const, t: 'Done', b: 'No further surgery. Judge the person: number of moles, atypical moles, family history.' }
        : g === 'moderate' ? { tone: 'ok' as const, t: 'Watching is reasonable', b: 'In 467 moderately dysplastic nevi with positive microscopic margins and no pigment left, none became a melanoma at the site over a mean of 6.9 years. But 22.8% of those patients had a melanoma somewhere else. Many still re-excise: agree on it with the patient.' } : { tone: 'ok' as const, t: 'Watch', b: 'Mild atypia with no pigment left needs no re-excision. Look again at the scar at the next skin exam.' };
  return (
    <Frame id="atypical-report" title="The report says dysplastic" sub="Three facts decide the next step: the grade, the margin and what you can still see." src={['mm-kim18', 'mm-who21']}>
      <div className="grid gap-3 md:grid-cols-3">
        <Segmented label="Grade in the report" value={g} onChange={setG} options={[{ v: 'mild', l: 'mild' }, { v: 'moderate', l: 'moderate' }, { v: 'severe', l: 'severe / high' }]} />
        <Segmented label="Microscopic margin" value={m} onChange={setM} options={[{ v: 'clear', l: 'clear' }, { v: 'positive', l: 'positive' }]} />
        <Segmented label="On the skin now" value={r} onChange={setR} options={[{ v: 'none', l: 'scar only' }, { v: 'pigment', l: 'pigment left' }]} />
      </div>
      <svg viewBox="0 0 360 110" className="my-3 h-auto w-full rounded-xl border" role="img" aria-label={`Biopsy specimen with ${m} margin`}>
        <title>{`Specimen edge to edge: nests ${m === 'positive' ? 'reach the cut edge' : 'stop before the edge'}`}</title>
        <path d="M60,30 H300 L276,92 H84Z" fill="#f1c9cb" /><path d="M60,30 H300 L296,42 H64Z" fill="#c983a3" /><path d="M60,30 L84,92 H276 L300,30" fill="none" stroke="#1d6fb8" strokeWidth={3} strokeDasharray="6 3" />
        {Array.from({ length: m === 'positive' ? 17 : 11 }, (_, i) => { const x = (m === 'positive' ? 72 : 118) + i * 13; const R = g === 'mild' ? 3 : g === 'moderate' ? 4 : 5.4; return <g key={i}><circle cx={x} cy={45 + (i % 3) * 3} r={R + (g === 'severe' ? (i % 4) : 0)} fill="#4a1f35" /><circle cx={x + 1} cy={45 + (i % 3) * 3} r={R * 0.4} fill={g === 'severe' ? '#ff9fb8' : '#8c5a78'} /></g>; })}
        <text x={180} y={106} textAnchor="middle" fontSize={9.5} fill="currentColor">dashed line: inked cut edge</text>
      </svg>
      <Verdict tone={out.tone} title={out.t}>{out.b}</Verdict>
      <p className="mt-2 text-sm text-muted-foreground">The WHO 2018 classes use two grades, low and high, set by the worst nucleus. Many US reports still write mild, moderate and severe. An atypical mole is a marker of the person&apos;s risk far more than a future melanoma.</p>
    </Frame>
  );
}

/* ───────────── 4. dermoscope ───────────── */
interface Dx { id: string; name: string; bad: boolean; spec: Partial<Spec>; opt?: (keyof Spec)[]; clue: string; act: string }
const DX: Dx[] = [
  { id: 'junctional', name: 'Junctional nevus', bad: false, spec: { net: 'regular' }, clue: 'One even brown honeycomb that thins toward the edge. One pattern, one color.', act: 'Leave it.' },
  { id: 'globular', name: 'Globular nevus of childhood', bad: false, spec: { glob: 'regular' }, clue: 'Even brown globules all over. In a child this is the commonest pattern: 58% at age 3 to 10.', act: 'Leave it. After 75 only 8% of moles look like this, so a new growing one in an older adult needs a second look.' },
  { id: 'dermal', name: 'Dermal nevus', bad: false, spec: { vessel: 'comma', homog: 'pink' }, clue: 'Short, thick, curved comma vessels in a soft, skin-colored bump that wobbles under the glass.', act: 'Leave it.' },
  { id: 'blue', name: 'Blue nevus', bad: false, spec: { homog: 'blue' }, clue: 'One even steel blue with no structure at all: deep dermal melanin.', act: 'Leave it if it has been the same for years. New or changing blue: excise, because a nodular or metastatic melanoma can be blue too.' },
  { id: 'reed', name: 'Reed nevus (starburst)', bad: false, spec: { streak: 'even', net: 'none' }, clue: 'Streaks and bulbs at equal distances around the whole edge: a starburst.', act: 'Flat and symmetric under 12 years: follow until it is stable. After 12, or asymmetric or nodular: excise.' },
  { id: 'ssm', name: 'Superficial spreading melanoma', bad: true, spec: { asym: true, net: 'atypical', glob: 'irregular', streak: 'uneven', veil: true, blotch: 'uneven' }, opt: ['glob', 'streak', 'blotch'], clue: 'A broken, thick and thin network, structures heaped on one side, streaks in one sector and a blue-white veil.', act: 'Excise with a 1 to 3 mm margin, now.' },
  { id: 'regressing', name: 'Melanoma with regression', bad: true, spec: { asym: true, net: 'atypical', regress: true, glob: 'irregular' }, opt: ['glob'], clue: 'White scar-like area with blue-gray peppering: melanin eaten by macrophages in the dermis.', act: 'Excise. Regression can hide the true depth.' },
  { id: 'nodular', name: 'Nodular melanoma', bad: true, spec: { asym: true, veil: true, blotch: 'uneven', vessel: 'mixed' }, clue: 'Blue and black together in a raised lump, with mixed vessels. The network is gone, so the usual criteria miss many: 43.6% found by them, 78.2% by the blue-black rule.', act: 'Excise now. It grows about 0.5 mm deeper each month.' },
  { id: 'amelanotic', name: 'Amelanotic melanoma', bad: true, spec: { asym: true, homog: 'pink', vessel: 'mixed' }, clue: 'Pink with mixed vessels: dots, bent lines and milky red areas. No pigment to help you.', act: 'Excise. A pink growing bump you cannot name goes to pathology.' },
  { id: 'sk', name: 'Seborrheic keratosis', bad: false, spec: { milia: true, comedo: true }, clue: 'White milia-like cysts and dark comedo-like openings in a stuck-on plaque.', act: 'Leave it. Look for a network or veil first: they outrank the cysts.' },
  { id: 'bcc', name: 'Basal cell carcinoma', bad: true, spec: { leaf: true, vessel: 'arbor', homog: 'pink', asym: true }, clue: 'Leaf-like areas, blue-gray nests and sharp tree-like vessels, with no network.', act: 'Biopsy, then treat by type and site: see the basal cell topic.' },
  { id: 'angioma', name: 'Hemangioma', bad: false, spec: { lagoon: true }, clue: 'Sharply edged red to purple lagoons with pale walls between them.', act: 'Leave it. A network, a veil or mixed vessels as well: excise.' },
  { id: 'df', name: 'Dermatofibroma', bad: false, spec: { patch: true, net: 'regular' }, clue: 'A white scar-like center with a fine network around it. It dimples when you pinch it.', act: 'Leave it. The full picture shows in about one in three; an odd pattern goes to biopsy.' },
  { id: 'scc', name: 'Squamous cell carcinoma', bad: true, spec: { circles: true, vessel: 'looped', homog: 'pink' }, clue: 'White circles around yellow keratin plugs, with looped vessels in white halos. White circles are 94% specific.', act: 'Biopsy to the dermis.' },
  { id: 'bowen', name: 'Bowen disease (SCC in situ)', bad: true, spec: { vessel: 'coiled', homog: 'pink' }, clue: 'Small coiled (glomerular) vessels in groups on a scaly pink patch.', act: 'Biopsy.' },
];
const BY = Object.fromEntries(DX.map((d) => [d.id, d]));
const fromDx = (d: Dx, seed: number): Spec => { const s: Spec = { ...PLAIN, ...d.spec }; if (d.opt?.length) { const k = d.opt[seed % d.opt.length]; return { ...s, [k]: PLAIN[k] }; } return s; };
const PARTS: { k: keyof Spec; l: string; o: { v: string; l: string }[] }[] = [
  { k: 'net', l: 'Network', o: [{ v: 'none', l: 'none' }, { v: 'regular', l: 'even' }, { v: 'atypical', l: 'atypical' }] }, { k: 'glob', l: 'Dots and globules', o: [{ v: 'none', l: 'none' }, { v: 'regular', l: 'even' }, { v: 'irregular', l: 'uneven' }] },
  { k: 'streak', l: 'Streaks', o: [{ v: 'none', l: 'none' }, { v: 'even', l: 'all around' }, { v: 'uneven', l: 'one side' }] }, { k: 'blotch', l: 'Blotch', o: [{ v: 'none', l: 'none' }, { v: 'even', l: 'central' }, { v: 'uneven', l: 'off center' }] },
  { k: 'vessel', l: 'Vessels', o: [{ v: 'none', l: 'none' }, { v: 'comma', l: 'comma' }, { v: 'dotted', l: 'dots' }, { v: 'arbor', l: 'tree' }, { v: 'looped', l: 'loops' }, { v: 'coiled', l: 'coils' }, { v: 'mixed', l: 'mixed' }] }, { k: 'homog', l: 'Ground color', o: [{ v: 'brown', l: 'brown' }, { v: 'pink', l: 'pink' }, { v: 'blue', l: 'blue' }] },
];
const FLAGS: { k: keyof Spec; l: string }[] = [{ k: 'asym', l: 'Asymmetry' }, { k: 'veil', l: 'Blue-white veil' }, { k: 'regress', l: 'Regression' }, { k: 'milia', l: 'Milia-like cysts' }, { k: 'comedo', l: 'Comedo-like openings' }, { k: 'leaf', l: 'Leaf-like areas' }, { k: 'lagoon', l: 'Red lagoons' }, { k: 'patch', l: 'Central white patch' }, { k: 'circles', l: 'White circles' }];
function Scores({ s }: { s: Spec }) {
  const a = threePoint(s), b = sevenPoint(s), f = stepOne(s);
  const non = !['melanocytic', 'none'].includes(f.family);
  return (
    <div className="space-y-2" aria-live="polite">
      <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>Step 1, which family?</b> {f.why}</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Points title="3-point checklist" rows={a.rows} total={a.total} note={a.positive ? '2 or 3: suspicious, refer or biopsy.' : '0 or 1: not suspicious on this list.'} />
        <Points title="7-point checklist" rows={b.rows} total={b.total} note={non ? 'Made for melanocytic lesions: step 1 points elsewhere, so do not lean on this total.' : b.total >= 3 ? '3 or more: excise.' : b.total >= 1 ? 'Below the old cut-off of 3, but the revised rule excises from 1.' : '0: no criterion present.'} />
      </div>
    </div>
  );
}
function Dermoscope() {
  const [mode, setMode] = useState<'name' | 'build'>('name'); const [n, setN] = useState(0); const [pick, setPick] = useState<string | null>(null); const [score, setScore] = useState([0, 0]);
  const [s, setS] = useState<Spec>({ ...PLAIN, ...BY.ssm.spec }); const [from, setFrom] = useState('ssm');
  const q = useMemo(() => { const R = rng(n * 7703 + 21); R(); R(); const d = DX[(n * 7 + Math.floor(R() * 3) * 5) % DX.length]; const others = DX.filter((x) => x.id !== d.id); const set = [d]; while (set.length < 4) { const c = others[Math.floor(R() * others.length)]; if (!set.includes(c)) set.push(c); } return { d, spec: fromDx(d, n), seed: 3 + (n % 40), opts: set.map((x) => ({ x, k: R() })).sort((a, b) => a.k - b.k).map((o) => o.x) }; }, [n]);
  const answer = (id: string) => { if (pick) return; setPick(id); setScore(([a, b]) => [a + (id === q.d.id ? 1 : 0), b + 1]); };
  return (
    <Frame id="dermoscope" title="Down the dermatoscope" sub="Name an endless run of drawn lesions, or build your own and watch the checklists score it." src={['mm-3point', 'mm-7point', 'mm-7rev', 'mm-aafpderm', 'mm-jaoa', 'mm-blueblack', 'mm-wolner', 'mm-df08']}>
      <div className="mb-3 space-y-2"><Segmented value={mode} onChange={setMode} options={[{ v: 'name', l: 'Name it' }, { v: 'build', l: 'Build it' }]} /><ToneBar /></div>
      {mode === 'name' ? (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <DermField spec={q.spec} seed={q.seed} title={pick ? q.d.name : 'A lesion under the dermatoscope: name it'} />
          <div className="min-w-0 space-y-2">
            <div className="flex justify-between text-sm"><span className="font-medium">Structures first, then the name.</span><span className="font-semibold tabular-nums">{score[0]} / {score[1]}</span></div>
            <div className="grid gap-2 sm:grid-cols-2">{q.opts.map((o) => <button key={o.id} type="button" disabled={!!pick} onClick={() => answer(o.id)} className={cn('rounded-xl border p-2.5 text-left text-sm font-medium transition', !pick && 'hover:border-primary', pick && o.id === q.d.id && 'border-emerald-500 bg-emerald-500/10', pick === o.id && o.id !== q.d.id && 'border-rose-500 bg-rose-500/10')}>{o.name}</button>)}</div>
            {pick && <Verdict tone={pick === q.d.id ? 'ok' : q.d.bad && !BY[pick].bad ? 'stop' : 'warn'} title={pick === q.d.id ? `Yes: ${q.d.name}` : `${q.d.name}, not ${BY[pick].name.charAt(0).toLowerCase()}${BY[pick].name.slice(1)}${q.d.bad && !BY[pick].bad ? ': a cancer was called benign' : ''}`}>{q.d.clue} <b>{q.d.act}</b></Verdict>}
            <Button onClick={() => { setN(n + 1); setPick(null); }}><Shuffle className="h-4 w-4" /> {pick ? 'Next lesion' : 'Skip'}</Button>
          </div>
          {pick && <div className="md:col-span-2"><Scores s={q.spec} /></div>}
        </div>
      ) : (
        <div className="space-y-3">
          <Chips label="Start from:" items={DX.map((d) => ({ v: d.id, l: d.name.replace(/ \(.*/, '') }))} on={from} onPick={(v) => { setFrom(v); setS({ ...PLAIN, ...BY[v].spec }); }} />
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="min-w-0"><DermField spec={s} seed={5} title="The lesion you built" /></div>
            <div className="min-w-0 space-y-2">
              {PARTS.map((p) => <Segmented key={p.k} label={p.l} value={String(s[p.k])} options={p.o} onChange={(v) => { setFrom(''); setS({ ...s, [p.k]: v } as Spec); }} />)}
              <div className="flex flex-wrap gap-1.5">{FLAGS.map((f) => <button key={f.k} type="button" aria-pressed={!!s[f.k]} onClick={() => { setFrom(''); setS({ ...s, [f.k]: !s[f.k] } as Spec); }} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', s[f.k] ? 'border-primary bg-primary/15' : 'hover:bg-muted')}>{s[f.k] ? '✓ ' : ''}{f.l}</button>)}</div>
              {from && <p className="text-sm"><b>{BY[from].name}.</b> {BY[from].clue}</p>}
            </div>
          </div>
          <Scores s={s} />
        </div>
      )}
      <p className="mt-3 text-sm text-muted-foreground">Checklists find melanoma in learners&apos; hands at the price of many extra biopsies: the 3-point list caught 96.3% with a specificity of 32.8% in non-experts, the 7-point list 95% and 75% at a cut-off of 3.</p>
    </Frame>
  );
}

/* ───────────── 5. acral-ridge ───────────── */
type AP = 'furrow' | 'lattice' | 'fibrillar' | 'ridge' | 'chaos';
const AP_LIST: { id: AP; l: string; a: Acral; text: string }[] = [
  { id: 'furrow', l: 'Parallel furrow', a: { blotch: false, ridge: false, asymS: false, asymC: false, furrow: true, fibrillar: false }, text: 'Thin brown lines in the furrows, the narrow grooves without pores. A benign nevus. Furrow or lattice: 98.3% of such lesions were nevi.' },
  { id: 'lattice', l: 'Lattice', a: { blotch: false, ridge: false, asymS: false, asymC: false, furrow: true, fibrillar: false }, text: 'Furrow lines joined by crossbars over the ridges, often in the arch. Benign, a variant of the furrow pattern.' },
  { id: 'fibrillar', l: 'Fibrillar', a: { blotch: false, ridge: false, asymS: false, asymC: false, furrow: false, fibrillar: true }, text: 'Fine slanted filaments of one length across the ridges, where body weight pushes the skin sideways. Seen in 10 to 20% of nevi on the sole. Benign when even.' },
  { id: 'ridge', l: 'Parallel ridge', a: { blotch: false, ridge: true, asymS: false, asymC: true, furrow: false, fibrillar: false }, text: 'Wide bands on the ridges, the broad strips that carry the white dots of sweat pores. 99% specific for melanoma, in situ included.' },
  { id: 'chaos', l: 'Irregular diffuse', a: { blotch: true, ridge: false, asymS: true, asymC: true, furrow: false, fibrillar: false }, text: 'Patches of several browns, gray and black that ignore the lines. About a third of acral melanomas show no ridge pattern: this is what they look like.' },
];
const FY = (x: number, i: number) => i * 24 + 8 + Math.sin((x / 240) * 6.283) * 7;
function AcralField({ p, mm, title, vein }: { p: AP; mm: number; title: string; vein: boolean }) {
  const tn = useTone(); const t = TONES[tn]; const g = `a${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const skin = mix(t.base, '#f2cdb6', 0.15 + tn * 0.09); const b = mix(lesionColor(tn, 'brown', 1), '#2a140a', 0.25); const r = 20 + mm * 6.4;
  const curve = (i: number, off = 0) => `M${Array.from({ length: 25 }, (_, k) => `${k * 10},${(FY(k * 10, i) + off).toFixed(1)}`).join('L')}`;
  const rows = Array.from({ length: 11 }, (_, i) => i);
  return (
    <svg viewBox="0 0 240 240" className="mx-auto h-auto w-full max-w-[320px]" role="img" aria-label={title}>
      <title>{title}</title>
      <defs><clipPath id={`${g}f`}><circle cx={120} cy={120} r={112} /></clipPath><clipPath id={`${g}l`}><path d={blob(120, 120, r, p === 'chaos' || p === 'ridge' ? 0.4 : 0.1, 7, 1.1)} /></clipPath><filter id={`${g}b`}><feGaussianBlur stdDeviation="2.4" /></filter></defs>
      <circle cx={120} cy={120} r={117} fill="#15181c" />
      <g clipPath={`url(#${g}f)`}>
        <rect width={240} height={240} fill={skin} />
        {rows.map((i) => <path key={i} d={curve(i)} fill="none" stroke={t.line} strokeWidth={3} opacity={0.32} />)}
        <g clipPath={`url(#${g}l)`}>
          {p === 'furrow' && rows.map((i) => <path key={i} d={curve(i)} fill="none" stroke={b} strokeWidth={3.6} />)}
          {p === 'lattice' && rows.map((i) => <g key={i} stroke={b} fill="none"><path d={curve(i)} strokeWidth={3.4} />{Array.from({ length: 9 }, (_, k) => { const x = 14 + k * 27 + (i % 2) * 12; return <path key={k} d={`M${x},${FY(x, i)}V${FY(x, i) + 24}`} strokeWidth={2.4} />; })}</g>)}
          {p === 'fibrillar' && rows.map((i) => <g key={i} stroke={b} strokeWidth={1.3}>{Array.from({ length: 60 }, (_, k) => { const x = k * 4; return <path key={k} d={`M${x},${FY(x, i) - 1}l9,17`} opacity={0.9} />; })}</g>)}
          {p === 'ridge' && rows.map((i) => <g key={i} fill="none"><path d={curve(i, 12)} stroke={b} strokeWidth={17} opacity={i % 3 ? 0.9 : 0.62} />{i % 3 === 1 && <path d={curve(i, 12)} stroke="#120a08" strokeWidth={14} strokeDasharray="38 60" opacity={0.7} />}</g>)}
          {p === 'chaos' && <g filter={`url(#${g}b)`}><path d={blob(110, 116, 84, 0.6, 3)} fill={b} opacity={0.55} /><path d={blob(80, 90, 40, 0.8, 5)} fill="#1a100d" opacity={0.85} /><path d={blob(152, 140, 38, 0.8, 9)} fill="#66718a" opacity={0.75} /><path d={blob(120, 168, 26, 0.8, 11)} fill={b} /></g>}
        </g>
        {rows.flatMap((i) => Array.from({ length: 11 }, (_, k) => { const x = 8 + k * 23 + (i % 2) * 10; return <circle key={`${i}-${k}`} cx={x} cy={FY(x, i) + 12} r={2.1} fill="#fffaf2" opacity={0.95} />; }))}
        {vein && <g fontSize={9.5} fontWeight={700}><rect x={74} y={12} width={92} height={28} rx={4} fill="#000" opacity={0.6} /><text x={120} y={23} textAnchor="middle" fill="#fff">wide = ridge, pores</text><text x={120} y={35} textAnchor="middle" fill="#fff">thin = furrow</text></g>}
      </g>
    </svg>
  );
}
function AcralRidge() {
  const [p, setP] = useState<AP>('furrow'); const [mm, setMm] = useState(6); const [hide, setHide] = useState(false); const [guess, setGuess] = useState<AP | null>(null); const [vein, setVein] = useState(true); const [n, setN] = useState(1);
  const it = AP_LIST.find((x) => x.id === p) ?? AP_LIST[0]; const sc = braaff(it.a); const open = !hide || guess !== null; const benign = sc < 1;
  const deal = () => { const k = (n * 3 + 1) % 5; setN(n + 1); setP(AP_LIST[(k + (n % 4)) % 5].id); setMm(4 + ((n * 5) % 8)); setHide(true); setGuess(null); setVein(false); };
  return (
    <Frame id="acral-ridge" title="Palm and sole: furrow or ridge?" sub="Find the white pores first. They sit on the ridges. Then ask where the brown is." src={['mm-saida04', 'mm-acral18', 'mm-braaff24']}>
      <div className="mb-3 space-y-2"><ToneBar />{!hide && <Segmented value={p} onChange={setP} options={AP_LIST.map((x) => ({ v: x.id, l: x.l }))} />}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <AcralField p={p} mm={mm} vein={vein} title={open ? `${it.l} pattern on the sole` : 'Pigment on the sole: name the pattern'} />
        <div className="min-w-0 space-y-3">
          <Slider label="Width of the spot" value={mm} min={3} max={14} unit=" mm" onChange={setMm} />
          <Toggle label="Show the labels" on={vein} onChange={setVein} />
          {hide && <div className="grid grid-cols-2 gap-2">{AP_LIST.map((x) => <button key={x.id} type="button" disabled={guess !== null} onClick={() => setGuess(x.id)} className={cn('rounded-xl border p-2 text-sm', guess !== null && x.id === p && 'border-emerald-500 bg-emerald-500/10', guess === x.id && x.id !== p && 'border-rose-500 bg-rose-500/10')}>{x.l}</button>)}</div>}
          {open && <Verdict tone={benign ? 'ok' : 'stop'} title={`${it.l}: BRAAFF ${sc}${benign ? ', below 1' : ', 1 or more means melanoma until proven otherwise'}`}>{it.text} {benign ? mm > 7 ? 'Typical benign pattern: no biopsy for size alone.' : 'No follow-up needed for a typical pattern.' : mm > 7 ? 'Over 7 mm as well: biopsy now.' : p === 'ridge' ? 'Ridge pattern: biopsy at any size.' : 'Up to 7 mm: biopsy, or look again in 3 to 6 months if the patient can return.'}</Verdict>}
          <div className="flex flex-wrap gap-2"><Button onClick={deal}><Shuffle className="h-4 w-4" /> Test me</Button>{hide && <Button variant="outline" onClick={() => { setHide(false); setGuess(null); setVein(true); }}>Back to the patterns</Button>}</div>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">BRAAFF: irregular blotch +1, ridge pattern +3, asymmetry of structures +1, asymmetry of colors +1, furrow pattern -1, fibrillar pattern -1. In a 2024 validation it found 92.5% of acral melanomas with a specificity of 65.0%.</p>
    </Frame>
  );
}

/* ───────────── 6. color-depth ───────────── */
type Ink = 'melanin' | 'blood' | 'keratin' | 'collagen';
function ColorDepth() {
  const [d, setD] = useState(0.1); const [ink, setInk] = useState<Ink>('melanin'); const tn = useTone(); const t = TONES[tn];
  const c = depthColor(d); const y = 44 + (d / 1.5) * 170;
  const other: Record<Exclude<Ink, 'melanin'>, { hex: string; name: string; text: string }> = { blood: { hex: d < 0.2 ? '#7a1420' : '#a51f36', name: 'red, purple or black', text: 'Flowing blood is red to purple in lagoons and vessels. Clotted or dried blood turns black. Press the glass lightly, or the vessels empty and vanish.' }, keratin: { hex: '#ddb250', name: 'yellow', text: 'Keratin plugs and fat look yellow: comedo-like openings, crusts, sebaceous glands.' }, collagen: { hex: '#fbf4ec', name: 'white', text: 'Scar and thick collagen look white: dermatofibroma, regression, and shiny white lines that show only in polarized light.' } };
  const show = ink === 'melanin' ? c : other[ink];
  return (
    <Frame id="color-depth" title="Color tells depth" sub="Push the pigment down and watch it turn from black to blue. Same melanin, different depth." src={['mm-colors', 'mm-jaoa']}>
      <div className="mb-3 space-y-2"><Segmented value={ink} onChange={setInk} options={[{ v: 'melanin', l: 'Melanin' }, { v: 'blood', l: 'Blood' }, { v: 'keratin', l: 'Keratin' }, { v: 'collagen', l: 'Collagen' }]} /><ToneBar /></div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <svg viewBox="0 0 360 236" className="h-auto w-full rounded-xl" role="img" aria-label={`Pigment ${d.toFixed(2)} mm deep looks ${show.name}`}>
          <title>{`Pigment at ${d.toFixed(2)} mm looks ${show.name}`}</title>
          <rect width={360} height={236} fill="#0f1420" /><rect y={40} width={360} height={196} fill="#f1c9cb" /><rect y={40} width={360} height={5} fill={mix('#f3d8c8', t.base, 0.4)} /><rect y={45} width={360} height={16} fill="#dfa3bb" /><rect y={58} width={360} height={4} fill={mix('#b86a92', '#3a1d14', 0.1 + tn * 0.13)} /><rect y={62} width={360} height={26} fill="#f7dcdc" />
          <g fontSize={9.5} fill="#3a1d2c"><text x={8} y={56}>epidermis (drawn thicker)</text><text x={8} y={78}>papillary dermis</text><text x={8} y={130}>reticular dermis</text></g>
          <ellipse cx={210} cy={Math.max(43, y)} rx={46} ry={ink === 'melanin' && d < 0.14 ? 4 : 9} fill={ink === 'melanin' ? '#2a130c' : show.hex} stroke="#fff" strokeOpacity={0.4} />
          {([['#ff5a5a', 'red', 1.5], ['#59d27a', 'green', 0.8], ['#5b9dff', 'blue', 0.45]] as const).map(([col, n, reach], i) => { const x = 168 + i * 34; const stop = 44 + (Math.min(reach, 1.5) / 1.5) * 170; const hit = stop >= y; return <g key={n}><path d={`M${x},4 V${Math.min(stop, y)}`} stroke={col} strokeWidth={3} opacity={0.9} />{!hit && <path d={`M${x},${stop} q14,4 16,-10 V8`} stroke={col} strokeWidth={3} fill="none" strokeDasharray="5 3" />}<text x={x - 8} y={14} fontSize={9} fill={col}>{n}</text></g>; })}
          <path d={`M290,${Math.max(43, y)} h24`} stroke="#3a1d2c" /><text x={318} y={Math.max(43, y) + 3} fontSize={10} fill="#3a1d2c">{d.toFixed(2)}</text>
        </svg>
        <div className="min-w-0 space-y-3">
          <div className="flex items-center gap-3 rounded-xl border p-3"><span className="h-16 w-16 shrink-0 rounded-full border-4 border-zinc-900" style={{ background: show.hex }} /><div><div className="text-xs text-muted-foreground">through the glass</div><div className="text-lg font-bold">{show.name}</div>{ink === 'melanin' && <div className="text-xs">{c.where}</div>}</div></div>
          <Slider label="Depth of the pigment" value={d} min={0} max={1.5} step={0.01} unit=" mm" onChange={setD} />
          <Chips items={[{ v: '0.02', l: 'top: black' }, { v: '0.1', l: 'junction: brown' }, { v: '0.22', l: 'papillary: gray' }, { v: '0.9', l: 'deep: blue' }]} on={String(d)} onPick={(v) => { setInk('melanin'); setD(Number(v)); }} />
        </div>
      </div>
      <div className="mt-3"><Verdict tone="info" title={ink === 'melanin' ? 'Why deep melanin looks blue' : show.name}>{ink === 'melanin' ? d >= 0.35 ? 'Red light travels down and is swallowed by the pigment. Blue light scatters back before it gets there (dashed), so your eye receives blue. A blue nevus, a deep melanoma and a tattoo follow the same rule.' : 'All three colors reach the pigment and are absorbed: it looks brown or black. Gray in a flat lesion means melanin has dropped into the papillary dermis: regression or early invasion.' : other[ink].text}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 7. melanoma-look ───────────── */
type Sub = 'ssm' | 'lmm' | 'nodular' | 'amel' | 'acral' | 'child';
interface Look { asym: number; border: number; colors: number; d0: number; dv: number; rate: number; raised: number; pink?: boolean; site: string; spec: Partial<Spec>; story: string }
const LOOK: Record<Sub, Look & { l: string }> = {
  ssm: { l: 'Superficial spreading', asym: 0.7, border: 0.6, colors: 4, d0: 4, dv: 0.45, rate: GROWTH.ssm, raised: 0.15, site: 'back of a man, leg of a woman', spec: BY.ssm.spec, story: 'About 70% of melanomas. It spreads sideways first, so there is time to see the edge and the colors.' },
  lmm: { l: 'Lentigo maligna', asym: 0.6, border: 0.6, colors: 3, d0: 7, dv: 0.4, rate: GROWTH.lmm, raised: 0, site: 'cheek of an older person with sun damage', spec: { asym: true, regress: true, glob: 'irregular' }, story: 'A flat, slowly widening stain on the face. Under the glass: gray dots, half-rings around the follicles, then rhomboids.' },
  nodular: { l: 'Nodular', asym: 0.1, border: 0.1, colors: 1, d0: 3, dv: 0.5, rate: GROWTH.nodular, raised: 1, site: 'trunk, head or neck', spec: BY.nodular.spec, story: 'Even, round, one color, firm, and it deepens four times as fast. About 5% by type.' },
  amel: { l: 'Amelanotic', asym: 0.1, border: 0.1, colors: 1, d0: 3, dv: 0.45, rate: GROWTH.nodular, raised: 0.9, pink: true, site: 'anywhere, also the sole and the nail', spec: BY.amelanotic.spec, story: 'Pink and shiny. It passes for a pyogenic granuloma, a wart or a scar, and it is found late.' },
  acral: { l: 'Acral lentiginous', asym: 0.6, border: 0.6, colors: 3, d0: 6, dv: 0.5, rate: GROWTH.ssm, raised: 0.1, site: 'sole, palm or nail', spec: { asym: true, blotch: 'uneven', veil: true }, story: '0.7% of melanomas in White people and 13.3% in Black people. Sunlight plays little part. Take the shoes and socks off.' },
  child: { l: 'In a child', asym: 0.05, border: 0.05, colors: 1, d0: 3, dv: 0.5, rate: GROWTH.nodular, raised: 0.9, pink: true, site: 'face, trunk or limb', spec: { homog: 'pink', vessel: 'dotted' }, story: 'Pink or skin-colored, one color, a bump that bleeds. 60% of melanomas under age 11 lacked the usual ABCDE signs.' },
};
function MelanomaLook() {
  const tn = useTone(); const t = TONES[tn]; const [k, setK] = useState<Sub>('ssm'); const [m, setM] = useState(9); const [a, setA] = useState(0.7); const [bd, setBd] = useState(0.6); const [n, setN] = useState(4); const [ul, setUl] = useState(false);
  const L = LOOK[k]; const load = (v: Sub) => { setK(v); const q = LOOK[v]; setA(q.asym); setBd(q.border); setN(q.colors); setM(v === 'nodular' || v === 'amel' || v === 'child' ? 5 : 9); setUl(false); };
  const diam = tenth(L.d0 + L.dv * m); const depth = Math.max(0.1, depthAfter(L.rate, m)); const tc = tCategory(depth, ul);
  const u = 6, r = clamp((diam / 2) * u, 6, 66); const o = blob(120, 80, r, 0.05 + bd * 0.9, 11, 1 + a * 0.4, bd > 0.3 ? 9 : 16);
  const main = L.pink ? mix(lesionColor(tn, 'red', 0.6), '#ff9aa6', tn > 3 ? 0.22 : 0.1) : L.raised > 0.8 ? '#1c1a28' : lesionColor(tn, 'brown', 0.95);
  const spots = [{ c: '#150c0a', x: 0.35, y: -0.15, q: 0.45 }, { c: mix('#5b6d8c', t.base, 0.1), x: -0.35, y: 0.25, q: 0.42 }, { c: lesionColor(tn, 'red', 0.7), x: 0.15, y: 0.5, q: 0.34 }, { c: mix('#fff3e8', t.base, 0.2), x: -0.5, y: -0.35, q: 0.28 }].slice(0, Math.max(0, n - 1));
  const letters = [{ l: 'A', on: a > 0.35, w: 'asymmetry' }, { l: 'B', on: bd > 0.35, w: 'border' }, { l: 'C', on: n >= 3, w: 'color' }, { l: 'D', on: diam > 6, w: 'over 6 mm' }, { l: 'E', on: m >= 1, w: 'evolving' }]; const abcd = letters.slice(0, 4).filter((x) => x.on).length;
  const efg = L.raised > 0.5 && m > 1;
  return (
    <Frame id="melanoma-look" title="How melanoma looks, and what the letters miss" sub="Pick a type, move the months, change the shape. Skin, dermatoscope and depth move together." src={['mm-abcde04', 'mm-efg', 'mm-cordoro', 'mm-growth', 'mm-msd', 'mm-racial', 'mm-amelan']}>
      <div className="mb-3 space-y-2"><Segmented value={k} onChange={load} options={(Object.keys(LOOK) as Sub[]).map((v) => ({ v, l: LOOK[v].l }))} /><ToneBar /></div>
      <p className="mb-2 text-sm"><b>{L.l}: {L.site}.</b> {L.story}</p>
      <div className="grid gap-3 md:grid-cols-3">
        <div className="min-w-0"><SkinPatch lesions={[]} mm={40} site={k === 'acral' ? 'palm' : 'skin'} title={`${L.l} melanoma, ${diam} mm wide after ${m} months`}>
          {k === 'lmm' && scatter(8, 6, { x: 6, y: 8, w: 226, h: 128 }, 3, 7, 20).filter((p) => Math.hypot(p.x - 120, p.y - 80) > r * 1.6).map((p, i) => <path key={i} d={blob(p.x, p.y, p.r, 0.3, p.seed)} fill={lesionColor(tn, 'brown', 0.35)} />)}
          {L.raised > 0.5 && <ellipse cx={123} cy={80 + r * 0.22} rx={r * 1.05} ry={r} fill="#000" opacity={0.28} />}
          <clipPath id="mm-look-clip"><path d={o} /></clipPath><path d={o} fill={main} /><g clipPath="url(#mm-look-clip)">{spots.map((s, i) => <path key={i} d={blob(120 + s.x * r, 80 + s.y * r, r * s.q, 0.6, i + 5)} fill={s.c} opacity={0.88} />)}</g>
          {L.raised > 0.5 && <><ellipse cx={120 - r * 0.3} cy={80 - r * 0.38} rx={r * 0.34} ry={r * 0.18} fill="#fff" opacity={0.45} />{L.pink && <path d={blob(120, 80, r * 0.96, 0.05, 4)} fill="none" stroke={mix(t.base, t.line, 0.4)} strokeWidth={2} strokeDasharray="7 4" />}</>}
          {ul && <path d={blob(120 + r * 0.1, 80, r * 0.42, 0.5, 8)} fill="#7a1b1f" stroke="#d2a24a" strokeWidth={2} />}
        </SkinPatch><div className="mt-1 text-center text-xs text-muted-foreground">on the skin: {diam} mm</div></div>
        <div className="min-w-0"><DermField spec={{ ...PLAIN, ...L.spec, asym: a > 0.35 }} seed={9} acral={k === 'acral'} title={`${L.l} melanoma under the dermatoscope`} className="max-w-[210px]" /><div className="text-center text-xs text-muted-foreground">under the dermatoscope</div></div>
        <div className="min-w-0"><DepthSection depth={Math.min(depth, 6)} max={6} raise={L.raised} pink={L.pink} ulcer={ul} title={`Melanoma ${depth} mm deep`} /><div className="mt-1 text-center text-xs text-muted-foreground">depth: {depth} mm, {tc}</div></div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Months since it began" value={m} min={0} max={24} onChange={setM} hint={k === 'acral' ? 'No growth rate was measured for acral type: drawn like superficial spreading.' : `Median rate: ${L.rate} mm deeper each month.`} />
        <Slider label="Colors" value={n} min={1} max={5} onChange={setN} /><Slider label="Asymmetry" value={a} min={0} max={1} step={0.05} onChange={setA} /><Slider label="Ragged border" value={bd} min={0} max={1} step={0.05} onChange={setBd} />
        <Toggle label="Bleeding, ulcer or crust" on={ul} onChange={setUl} />
      </div>
      <div className="my-3 flex flex-wrap gap-2" aria-live="polite">
        {letters.map((x) => <span key={x.l} className={cn('rounded-xl border px-3 py-1.5 text-sm', x.on ? 'border-rose-500 bg-rose-500/15 font-semibold' : 'text-muted-foreground')}>{x.l} <span className="text-xs">{x.w}{x.on ? '' : ': silent'}</span></span>)}
        {efg && <span className="rounded-xl border border-violet-500 bg-violet-500/15 px-3 py-1.5 text-sm font-semibold">EFG <span className="text-xs">elevated, firm, growing over 1 month</span></span>}
      </div>
      <Verdict tone="stop" title={abcd === 0 ? 'A, B, C and D are silent, and this is melanoma' : abcd < 3 ? 'Few letters, still melanoma' : 'The textbook picture'}>
        {abcd === 0 ? 'Only the history (it is new, it changes) and the firm bump give it away.' : 'The letters help the public notice a spot. They are not a score: do not count them to decide who is safe.'} {efg ? 'Elevated, firm and growing for more than a month: excise now, do not photograph and wait. ' : ''}{k === 'child' ? 'For children use the second alphabet: Amelanotic, Bleeding or Bump, Color uniform, De novo and any Diameter. ' : ''}At the median rate {depth <= 1 ? 'it is still thin: this is the time to find it.' : `it has reached ${depth} mm (${T_TEXT[tc]}).`} Next step in every case: complete biopsy.
      </Verdict>
    </Frame>
  );
}

/* ───────────── 8. risk-factors ───────────── */
interface Risk { l: string; vs: string; rr: number; ci?: [number, number]; g: 'moles' | 'skin' | 'sun' | 'family'; why: string; src: string }
const RISKS: Risk[] = [
  { l: '101 to 120 moles', vs: 'under 15', rr: 6.89, ci: [4.63, 10.25], g: 'moles', why: 'The count of moles is the strongest thing you can see. It sums up genes and childhood sun.', src: 'mm-gan1' },
  { l: '5 atypical moles', vs: 'none', rr: 6.36, ci: [3.8, 10.33], g: 'moles', why: 'Atypical moles mark the person. Most of their melanomas still start on clear skin.', src: 'mm-gan1' },
  { l: 'Red hair', vs: 'dark hair', rr: 3.64, g: 'skin', why: 'Variants of the melanocortin receptor make red-yellow pheomelanin, a poor sunscreen.', src: 'mm-gan3' },
  { l: 'Many freckles', vs: 'few', rr: 2.1, g: 'skin', why: 'Freckles show both a sensitive skin and the sun it has had.', src: 'mm-gan3' },
  { l: 'Always burns, never tans', vs: 'type IV', rr: 2.09, g: 'skin', why: 'Phototype I against IV. The type is defined by burning and tanning, not by color.', src: 'mm-gan3' },
  { l: 'First sunbed before 35', vs: 'never', rr: 1.87, ci: [1.41, 2.48], g: 'sun', why: 'Earlier use, higher risk. Any use at any age: 1.20 (1.08 to 1.34).', src: 'mm-sunbed' },
  { l: 'Parent, sibling or child with melanoma', vs: 'none', rr: 1.74, ci: [1.41, 2.14], g: 'family', why: 'Shared genes and shared sun. Three affected relatives on one side: genetic counseling.', src: 'mm-gan3' },
  { l: 'Blue eyes', vs: 'dark eyes', rr: 1.47, g: 'skin', why: 'A small effect that travels with skin type and hair.', src: 'mm-gan3' },
];
type Grp = 'white' | 'hisp' | 'black';
const LIFE: Record<Grp, { l: string; n: number; text: string }> = {
  white: { l: 'White', n: 30, text: '1 in 33 in a lifetime (30 of these 1,000 people).' }, hisp: { l: 'Hispanic', n: 5, text: '1 in 200 in a lifetime (5 of 1,000).' },
  black: { l: 'Black', n: 1, text: '1 in 1,000 in a lifetime. But 51% are still localized at diagnosis against 77% in White people, and more of them sit on the sole, palm or nail.' },
};
function RiskFactors() {
  const [sel, setSel] = useState(0); const [g, setG] = useState<Grp>('white'); const [f, setF] = useState<'all' | Risk['g']>('all');
  const list = RISKS.filter((r) => f === 'all' || r.g === f); const cur = list[clamp(sel, 0, list.length - 1)] ?? RISKS[0]; const px = (v: number) => 150 + (Math.log(clamp(v, 0.8, 12) / 0.8) / Math.log(15)) * 196; const H = list.length * 27 + 34;
  return (
    <Frame id="risk-factors" title="What raises the risk, and by how much" sub="Relative risks from pooled studies. Tap a row. They describe groups: do not multiply them into a score for one person." src={['mm-gan1', 'mm-gan3', 'mm-sunbed', 'mm-acs26', 'mm-racial']}>
      <Segmented value={f} onChange={(v) => { setF(v); setSel(0); }} options={[{ v: 'all', l: 'all' }, { v: 'moles', l: 'moles' }, { v: 'skin', l: 'skin and hair' }, { v: 'sun', l: 'sunbeds' }, { v: 'family', l: 'family' }]} />
      <svg viewBox={`0 0 360 ${H}`} className="mt-3 h-auto w-full" role="group" aria-label="Relative risk of melanoma, log scale">
        <title>Relative risk of melanoma with 95% confidence intervals where stated</title>
        {[1, 2, 4, 8].map((v) => <g key={v} className="text-muted-foreground"><line x1={px(v)} x2={px(v)} y1={4} y2={H - 22} stroke="currentColor" strokeOpacity={v === 1 ? 0.7 : 0.18} /><text x={px(v)} y={H - 9} textAnchor="middle" fontSize={9.5} fill="currentColor">{v}</text></g>)}
        {list.map((r, i) => { const y = 8 + i * 27; const on = r === cur; return (
          <g key={r.l} {...press(() => setSel(i))} aria-label={`${r.l}: relative risk ${r.rr}`} className="cursor-pointer outline-none focus-visible:underline">
            <rect x={0} y={y - 4} width={360} height={26} rx={5} fill="currentColor" opacity={on ? 0.1 : 0} /><text x={4} y={y + 12} fontSize={9.5} fontWeight={on ? 700 : 400} fill="currentColor">{r.l.length > 27 ? 'First-degree relative' : r.l}</text>
            <rect x={px(1)} y={y + 2} width={px(r.rr) - px(1)} height={13} rx={3} fill={RED} opacity={on ? 0.95 : 0.6} />{r.ci && <path d={`M${px(r.ci[0])},${y + 8.5}H${px(r.ci[1])}M${px(r.ci[0])},${y + 4}v9M${px(r.ci[1])},${y + 4}v9`} stroke="currentColor" strokeWidth={1.3} fill="none" />}
          </g>); })}
      </svg>
      <div className="rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite"><b>{cur.l} against {cur.vs}: {cur.rr}{cur.ci ? ` (95% CI ${cur.ci[0]} to ${cur.ci[1]})` : ''}.</b> {cur.why} <Cite ids={[cur.src]} /></div>
      <h4 className="mt-4 text-sm font-semibold">The starting risk: 1,000 people, one lifetime (US, 2026)</h4>
      <div className="mt-1"><Segmented value={g} onChange={setG} options={(Object.keys(LIFE) as Grp[]).map((v) => ({ v, l: LIFE[v].l }))} /></div>
      <svg viewBox="0 0 360 146" className="mt-2 h-auto w-full text-muted-foreground" role="img" aria-label={LIFE[g].text}><title>{LIFE[g].text}</title>{Array.from({ length: 1000 }, (_, i) => { const hot = i < LIFE[g].n; return <circle key={i} cx={4 + (i % 50) * 7.15} cy={4 + Math.floor(i / 50) * 7.15} r={hot ? 3 : 1.7} fill={hot ? RED : 'currentColor'} opacity={hot ? 1 : 0.35} />; })}</svg>
      <p className="mt-1 text-sm">{LIFE[g].text} <span className="text-muted-foreground">The relative risks above come mostly from people of European descent. Nobody has shown that they hold for acral melanoma.</span></p>
    </Frame>
  );
}

/* ───────────── 9. biopsy-the-mole ───────────── */
const TECH: Record<Tech, { l: string; ok: string }> = {
  excision: { l: 'Narrow excision', ok: 'The whole lesion with 1 to 3 mm of normal skin, down to fat. The pathologist sees every part and the true depth.' },
  saucer: { l: 'Deep scoop', ok: 'A saucer into the reticular dermis. A fair choice for a flat lesion if the scoop goes under and around all of it.' },
  shave: { l: 'Thin shave', ok: 'A tangential cut through the top. Quick, and the wrong tool: if the base is cut through, the true thickness is lost for good.' },
  punch: { l: 'Punch of one part', ok: 'A small core. You see only what is under the punch. In a series of 2,470 melanomas, misdiagnosis was far more likely after a punch than after excision (odds ratio 16.6).' },
};
function BiopsyTheMole() {
  const [tech, setTech] = useState<Tech>('punch'); const [d, setD] = useState(2.4); const [pos, setPos] = useState(0.25);
  const r = sample(tech, d, pos); const seen = tCategory(r.read, false), real = tCategory(r.truth, false); const wrong = seen !== real; const lost = r.truth > r.read;
  return (
    <Frame id="biopsy-the-mole" title="Biopsy the suspicious mole" sub="Choose the cut. See what reaches the microscope, and what the report will say." src={['mm-aad18', 'mm-ng10']}>
      <Segmented value={tech} onChange={setTech} options={(Object.keys(TECH) as Tech[]).map((v) => ({ v, l: TECH[v].l }))} />
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <DepthSection depth={d} max={5} title={`${TECH[tech].l} through a melanoma ${d} mm deep`}>
          {(sy, sx) => { const y0 = sy(0) - 8; const box = tech === 'punch' ? [sx(clamp(pos - 0.13, 0, 1)), sx(clamp(pos + 0.13, 0, 1))] : [sx(0) - 14, sx(1) + 14]; const y1 = tech === 'shave' ? sy(0.7) : tech === 'saucer' ? sy(2.5) : sy(tech === 'punch' ? 4 : 3.4); const path = tech === 'saucer' || tech === 'shave' ? `M${box[0]},${y0} Q${(box[0] + box[1]) / 2},${y1 * 2 - y0} ${box[1]},${y0}` : `M${box[0]},${y0}V${y1}H${box[1]}V${y0}`; return <g><path d={tech === 'shave' ? `M${box[0]},${y0}V${sy(0)}L${box[0] + 12},${y1}H${box[1] - 12}L${box[1]},${sy(0)}V${y0}` : tech === 'saucer' ? `M${box[0]},${y0}V${sy(0)}Q${box[0] + 8},${y1} ${box[0] + 60},${y1}H${box[1] - 60}Q${box[1] - 8},${y1} ${box[1]},${sy(0)}V${y0}` : path} fill={BLUE} fillOpacity={0.2} stroke={BLUE} strokeWidth={2.4} strokeDasharray="7 3" /></g>; }}
        </DepthSection>
        <div className="min-w-0 space-y-3">
          <Slider label="True depth of the melanoma" value={d} min={0.3} max={4.8} step={0.1} unit=" mm" onChange={setD} />
          {tech === 'punch' && <Slider label="Where the punch lands" value={pos} min={0.05} max={0.95} step={0.05} onChange={setPos} hint="0 is the left edge. The deepest part sits to the right of center." />}
          <div className="grid grid-cols-2 gap-2"><Stat label="Report says" value={`${r.cut ? 'at least ' : ''}${r.read} mm`} tone={lost ? RED : GREEN} /><Stat label="Truth" value={`${r.truth} mm`} /></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={wrong ? 'stop' : lost ? 'warn' : 'ok'} title={wrong ? `Understaged: ${seen} in the report, ${real} in the skin` : lost ? `Same category (${real}), but the depth is wrong` : `Staged right: ${real}`}>{TECH[tech].ok} {wrong ? `The plan changes: margin ${marginText(seen)} instead of ${marginText(real)}, and node biopsy advice "${nodeAdvice(seen).advice.split('.')[0].toLowerCase()}" instead of "${nodeAdvice(real).advice.split('.')[0].toLowerCase()}".` : ''}</Verdict></div>
      <p className="mt-3 text-sm text-muted-foreground">A partial sample is acceptable on the face, palm, sole, ear or nail, for a very large lesion, or when suspicion is low: take the darkest, most raised or most odd part, and say on the form that it is partial. If the sample does not fit what you saw, take the rest. Tattoo or photograph the site first. The cuts are drawn as 0.7 mm for the shave and 2.5 mm for the scoop.</p>
    </Frame>
  );
}

/* ───────────── 10. breslow-lab ───────────── */
function BreslowLab() {
  const [d, setD] = useState(1.2); const [u, setU] = useState(false); const tn = useTone();
  const tc = tCategory(d, u); const nd = nodeAdvice(tc); const [lo, hi] = marginCm(tc); const sv = survival(tc); const lesion = 1;
  const k = 24; const bars = T_LIST.filter((x) => x !== 'Tis');
  return (
    <Frame id="breslow-lab" title="Breslow lab" sub="Drag up or down on the skin to set the depth. One number decides the stage, the margin and the node talk." src={['mm-ajcc8', 'mm-aad18', 'mm-margins', 'mm-slntable', 'mm-hayes']}>
      <div className="mb-3 space-y-2"><ToneBar /><Chips items={[{ v: '0', l: 'in situ' }, { v: '0.5', l: '0.5 mm' }, { v: '0.8', l: '0.8 mm' }, { v: '1.6', l: '1.6 mm' }, { v: '3', l: '3 mm' }, { v: '5.2', l: '5.2 mm' }]} on={String(d)} onPick={(v) => { setD(Number(v)); if (v === '0') setU(false); }} /></div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <DepthSection depth={d} max={6} ulcer={u && d > 0} raise={ramp01(d)} title={`Melanoma ${d} mm deep${u ? ' with an ulcer' : ''}`} onDepth={setD}>
            {(sy, sx) => <g pointerEvents="none">{[0.8, 1, 2, 4].map((v) => <path key={v} d={`M${DS.L},${sy(v)}H${DS.R}`} stroke="#3a1d2c" strokeWidth={0.8} strokeDasharray="3 4" opacity={0.65} />)}{[['T1a', 0.4], ['T2', 1.5], ['T3', 3], ['T4', 5]].map(([l, v]) => <text key={l} x={12} y={sy(Number(v)) + 4} fontSize={11} fontWeight={700} fill="#3a1d2c" opacity={0.75}>{l}</text>)}<path d={`M${sx(0.68)},${sy(0) - (u ? -9 : 2)} V${sy(d)}`} stroke="#ffe14d" strokeWidth={2.4} /><path d={`M${sx(0.68) - 9},${sy(d)}h18M${sx(0.68) - 6},${sy(0) - (u ? -9 : 2)}h12`} stroke="#ffe14d" strokeWidth={2.4} /><text x={sx(0.68) + 12} y={sy(d) + 12} fontSize={12} fontWeight={700} fill="#3a1d2c">{d} mm</text></g>}
          </DepthSection>
          <Slider label="Breslow thickness" value={d} min={0} max={6} step={0.1} unit=" mm" onChange={setD} hint={u ? 'With an ulcer, measure from the base of the ulcer.' : 'From the top of the granular layer to the deepest tumor cell.'} />
          <Toggle label="Ulcer under the microscope" on={u && d > 0} onChange={(v) => setU(d > 0 && v)} hint="the epidermis over the tumor is gone" />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2"><Stat label="T category" value={tc} tone={RED} /><Stat label="Clinical stage, no spread seen" value={clinicalStage(tc)} /></div>
          <div className="rounded-xl border p-3"><div className="text-sm font-semibold">Margin: {marginText(tc)} on every side</div>
            <svg viewBox="0 0 240 120" className="mt-1 h-auto w-full rounded-lg" role="img" aria-label={`Lesion 1 cm wide with a margin of ${marginText(tc)}`}><title>{`Skin seen from above, margin ${marginText(tc)}`}</title><rect width={240} height={120} fill={TONES[tn].base} />{hi > lo && <circle cx={120} cy={60} r={(lesion / 2 + hi) * k * 0.92} fill="none" stroke={BLUE} strokeWidth={2} strokeDasharray="4 4" />}<circle cx={120} cy={60} r={(lesion / 2 + lo) * k * 0.92} fill={BLUE} fillOpacity={0.12} stroke={BLUE} strokeWidth={2.2} /><path d={blob(120, 60, (lesion / 2) * k * 0.92, 0.4, 5)} fill={lesionColor(tn, 'black', 0.95)} /><path d={`M8,110h${k * 0.92}`} stroke="#fff" strokeWidth={3} /><text x={36} y={113} fontSize={9} fill="#fff" stroke="#000" strokeWidth={2.4} paintOrder="stroke">1 cm</text></svg>
            <p className="text-xs text-muted-foreground">A spot 1 cm wide leaves a defect {lesion + 2 * lo}{hi > lo ? ` to ${lesion + 2 * hi}` : ''} cm wide. Go down to, but not through, the muscle fascia.</p></div>
          <Verdict tone={nd.tone} title={`Sentinel node: ${nd.band} positive`}>{nd.advice}</Verdict>
        </div>
      </div>
      <h4 className="mt-4 text-sm font-semibold">Death from melanoma avoided, nodes negative: {sv.text}</h4>
      <div className="mt-1 grid grid-cols-8 gap-1" aria-hidden>
        {bars.map((x) => { const s = SURV[x]; return <div key={x} className="text-center text-[10px]"><div className="relative mx-auto h-24 w-full max-w-[34px] overflow-hidden rounded bg-muted">{s ? <><div className="absolute bottom-0 w-1/2" style={{ height: `${s[0]}%`, background: x === tc ? RED : BLUE, opacity: 0.55 }} /><div className="absolute bottom-0 right-0 w-1/2" style={{ height: `${s[1]}%`, background: x === tc ? RED : BLUE }} /></> : <div className="flex h-full items-center justify-center text-muted-foreground">?</div>}</div><b className={x === tc ? 'text-primary' : ''}>{x}</b><br />{s ? s[1] : ''}</div>; })}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Left bar 5 years, right bar and number 10 years. T2a, T3b and T4a are printed only inside a picture in the AJCC paper, so they are left blank here. Note that ulceration counts for more than depth across one step: T2b does worse than T3a at 5 years.</p>
    </Frame>
  );
}
const ramp01 = (d: number) => clamp((d - 0.8) / 3, 0, 1);

/* ───────────── 11. node-decision ───────────── */
type Act = 'watch' | 'cut';
const ADV = [{ k: 'young', l: 'Young age' }, { k: 'lvi', l: 'Lymphovascular invasion' }, { k: 'mito', l: 'Many mitoses' }, { k: 'deep', l: 'Deep margin positive near 0.8 mm' }];
function NodeDecision() {
  const [t, setT] = useState<T>('T2a'); const [adv, setAdv] = useState<string[]>([]); const [res, setRes] = useState<'none' | 'neg' | 'pos'>('none'); const [n, setN] = useState<N>('N1a'); const [act, setAct] = useState<Act>('watch');
  const a = nodeAdvice(t); const st = t === 'Tis' ? null : stageThree(t, n); const flip = t === 'T1a' && adv.length > 0;
  return (
    <Frame id="node-decision" title="The sentinel node: whom, and what then" sub="Choose the primary, decide on the biopsy, then act on the result." src={['mm-slntable', 'mm-aad18', 'mm-mslt1', 'mm-mslt2', 'mm-stage3']}>
      <Segmented label="The primary" value={t} onChange={(v) => { setT(v); if (v === 'Tis') setRes('none'); }} options={T_LIST.map((x) => ({ v: x, l: x }))} />
      <p className="mt-1 text-xs text-muted-foreground">{t}: {T_TEXT[t]}.</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 250 134" className="h-auto w-full text-muted-foreground" role="img" aria-label={`Of 100 people with ${t}, ${a.band} have a positive node`}><title>{`Of 100 people with ${t}: ${a.band} have a positive sentinel node`}</title>{Array.from({ length: 100 }, (_, i) => { const sure = i < a.lo, may = i < Math.min(a.hi, 30); return <circle key={i} cx={8 + (i % 20) * 12.3} cy={10 + Math.floor(i / 20) * 13} r={4.6} fill={sure ? RED : may ? AMBER : 'currentColor'} opacity={sure ? 1 : may ? 0.8 : 0.25} />; })}<text x={8} y={88} fontSize={10} fill="currentColor">{`Of 100 people: ${a.band} positive`}</text><text x={8} y={104} fontSize={9} fill="currentColor">full color: at least this many</text><text x={8} y={118} fontSize={9} fill="currentColor">amber: possible range{a.hi > 30 ? ', more in thick tumors' : ''}</text></svg>
          {t === 'T1a' && <div className="flex flex-wrap gap-1.5">{ADV.map((x) => <button key={x.k} type="button" aria-pressed={adv.includes(x.k)} onClick={() => setAdv(adv.includes(x.k) ? adv.filter((q) => q !== x.k) : [...adv, x.k])} className={cn('rounded-full border px-2.5 py-1 text-xs', adv.includes(x.k) ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted')}>{adv.includes(x.k) ? '✓ ' : ''}{x.l}</button>)}</div>}
        </div>
        <div className="min-w-0 space-y-2">
          <Verdict tone={flip ? 'warn' : a.tone} title={flip ? 'T1a with adverse features: may be considered' : t === 'Tis' || t === 'T1a' ? 'No node biopsy' : t === 'T1b' ? 'Talk about it' : 'Offer it'}>{a.advice} The gain is staging and access to drugs. In MSLT-I the biopsy did not lengthen survival overall. At 1.2 to 3.5 mm, 10-year melanoma survival was 62.1% with a positive node and 85.1% with a negative one.</Verdict>
          {t !== 'Tis' && <Segmented label="Result" value={res} onChange={setRes} options={[{ v: 'none', l: 'not done' }, { v: 'neg', l: 'negative' }, { v: 'pos', l: 'positive' }]} />}
        </div>
      </div>
      {res === 'neg' && t !== 'Tis' && <div className="mt-3"><Verdict tone="ok" title={`Pathologic stage ${t === 'T1b' ? 'IA' : clinicalStage(t)}`}>{t === 'T1b' ? 'A negative node moves T1b from clinical IB to pathologic IA. ' : ''}{t === 'T3b' || t === 'T4a' || t === 'T4b' ? 'IIB and IIC: offer a talk about one year of anti-PD-1, because the risk matches stage III.' : 'No drug treatment. Skin and node checks.'}</Verdict></div>}
      {res === 'pos' && st && (
        <div className="mt-3 space-y-3 rounded-xl border p-3">
          <label className="block text-sm font-medium">Nodes and satellites<select value={n} onChange={(e) => setN(e.target.value as N)} className="mt-1 w-full rounded-xl border bg-background px-3 py-2 text-sm">{(Object.keys(N_TEXT) as N[]).map((x) => <option key={x} value={x}>{`${x}: ${N_TEXT[x]}`}</option>)}</select></label>
          <div className="grid grid-cols-2 gap-2"><Stat label="Pathologic stage" value={st} tone={RED} /><Stat label="5-year melanoma survival" value={st === 'IIIA' ? '93%' : st === 'IIID' ? '32%' : 'between 93 and 32%'} /></div>
          <Segmented label="Remove the rest of the nodes?" value={act} onChange={setAct} options={[{ v: 'watch', l: 'Ultrasound watch' }, { v: 'cut', l: 'Full dissection' }]} />
          {n.endsWith('a') ? <Verdict tone={act === 'watch' ? 'ok' : 'warn'} title={act === 'watch' ? 'Standard since MSLT-II' : 'More harm, no longer life'}>{act === 'watch' ? 'Three-year melanoma survival was 86% with watching and 86% with dissection. Lymphedema: 6.3%. Watch the basin with ultrasound, and talk about a year of adjuvant treatment.' : 'Lymphedema rose to 24.1% from 6.3% with the same melanoma survival (86% and 86% at 3 years). Dissection clears regional disease a little better and adds staging detail. Keep it for special cases.'}</Verdict> : <Verdict tone="stop" title="Nodes you can feel or see, or satellites, are another disease">MSLT-II studied only nodes found by sentinel biopsy. For resectable stage III that you can feel or see, start with immunotherapy before surgery. See the treatment table below.</Verdict>}
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 12. melanoma-lines ───────────── */
type Set = 'early' | 'iib' | 'res' | 'occult' | 'met' | 'uveal';
interface Line { name: string; dose: string; bar?: { l: string; a: number; b: number; al: string; bl: string }; text: string; src: string; tag?: string; braf?: boolean; later?: boolean }
const SETS: Record<Set, { l: string; who: string; lines: Line[]; key: string }> = {
  early: { l: '0 to IIA', who: 'In situ, or up to 2 mm with an ulcer, or up to 4 mm without', key: 'Surgery alone. No drug, no routine scan, no routine blood test.', lines: [{ name: 'Wide excision', dose: '0.5 to 2 cm by thickness', text: 'Over 2 mm, a 1 cm margin gave more melanoma deaths than 3 cm (hazard ratio 1.24, 1.01 to 1.53). MelMarT-II, which compares 1 cm with 2 cm, had not reported when we checked.', src: 'mm-hayes' }] },
  iib: { l: 'IIB, IIC', who: 'Thick or ulcerated primary, nodes clear', key: 'Anti-PD-1 for a year halves recurrence roughly. We found no proven gain in survival so far, and hormone gland damage can be for life: the patient weighs it.', lines: [
    { name: 'Pembrolizumab', dose: '200 mg (from age 12: 2 mg/kg, max 200 mg) every 3 weeks, up to 17 doses', text: 'KEYNOTE-716: hazard ratio for recurrence or death 0.61 (0.45 to 0.82) against placebo.', src: 'mm-kn716' },
    { name: 'Nivolumab', dose: '480 mg every 4 weeks for up to 1 year (from age 12; under 40 kg: 6 mg/kg)', bar: { l: 'Free of recurrence at 1 year', a: 89, b: 79.4, al: 'nivolumab', bl: 'placebo' }, text: 'CheckMate 76K: hazard ratio 0.42 (0.30 to 0.59).', src: 'mm-cm76k' }] },
  res: { l: 'III, nodes felt', who: 'Resectable stage III that you can feel or see', key: 'Drug first, then surgery. The tumor in place teaches the T cells, and the specimen tells you who can stop.', lines: [
    { name: 'Ipilimumab + nivolumab, 2 doses, then surgery', dose: '80 mg + 240 mg every 3 weeks, twice', bar: { l: 'Event-free at 2 years', a: 77.3, b: 55.7, al: 'before surgery', bl: 'nivolumab after' }, text: 'NADINA (n = 423): hazard ratio 0.40 (0.28 to 0.57). 59% had a major response, and those patients needed nothing more after surgery. Severe drug reactions: 29.7% against 14.7%.', src: 'mm-nadina' },
    { name: 'Pembrolizumab before and after surgery', dose: '18 doses in all, the first 3 before surgery', bar: { l: 'Event-free at 2 years', a: 72, b: 49, al: 'split', bl: 'all after' }, text: 'SWOG S1801: the same drug and the same number of doses, only the timing differed.', src: 'mm-esmo25' }] },
  occult: { l: 'III, occult', who: 'Positive sentinel node, resected', key: 'One year of adjuvant treatment, or watching for a low-risk IIIA. With a BRAF V600 mutation the choice is immunotherapy or tablets.', lines: [
    { name: 'Nivolumab or pembrolizumab', dose: '1 year', text: 'Both are labeled from age 12 for resected stage III.', src: 'mm-nivolbl' },
    { name: 'Dabrafenib + trametinib', dose: '150 mg twice a day + 2 mg a day for 12 months', bar: { l: 'Free of relapse at 10 years', a: 48, b: 32, al: 'tablets', bl: 'placebo' }, text: 'COMBI-AD final: hazard ratio for relapse 0.52 (0.43 to 0.63); for death 0.80 (0.62 to 1.01), not significant.', src: 'mm-combiad', braf: true },
    { name: 'mRNA vaccine (intismeran) + pembrolizumab', dose: 'trial', tag: 'not approved', text: 'INTerpath-001 (n = 1,137): hazard ratio 0.58 (0.45 to 0.75) against pembrolizumab alone. The FDA decides by June 28, 2027.', src: 'mm-intis' }] },
  met: { l: 'Unresectable, IV', who: 'Cannot be cut out, or distant spread', key: 'Immunotherapy first, also with a BRAF mutation. Tablets come second, or first when the tumor threatens life within weeks.', lines: [
    { name: 'Nivolumab + ipilimumab', dose: '1 mg/kg + 3 mg/kg every 3 weeks, 4 doses, then nivolumab', bar: { l: 'Alive at 10 years', a: 43, b: 19, al: 'both', bl: 'ipilimumab' }, text: 'CheckMate 067: 43% with both, 37% with nivolumab, 19% with ipilimumab. The most toxic choice.', src: 'mm-cm067' },
    { name: 'Nivolumab + relatlimab', dose: '480 mg + 160 mg every 4 weeks (from age 12 and 40 kg)', bar: { l: 'Median months without progression', a: 10.1, b: 4.6, al: 'both', bl: 'nivolumab' }, text: 'RELATIVITY-047: hazard ratio 0.75. Severe reactions 18.9% against 9.7%.', src: 'mm-rel047' },
    { name: 'BRAF + MEK inhibitor', dose: 'dabrafenib 150 mg twice a day + trametinib 2 mg a day', bar: { l: 'Alive at 2 years by order', a: 71.8, b: 51.5, al: 'immuno first', bl: 'tablets first' }, text: 'DREAMseq: start with immunotherapy. Tablets work fast, but resistance comes: 34% alive at 5 years.', src: 'mm-dreamseq', braf: true },
    { name: 'Lifileucel (the patient\u2019s own tumor T cells)', dose: 'one infusion after chemotherapy, then interleukin-2', text: 'After anti-PD-1 (and a BRAF drug if mutated): response in 31.5% of 73 (21.1 to 43.4). Boxed warning.', src: 'mm-lifi', later: true },
    { name: 'RP1 (an engineered herpes virus) + nivolumab', dose: 'injected into the tumor', tag: 'accelerated approval, August 2026', text: 'After anti-PD-1: response in 32.9% of 140.', src: 'mm-rp1', later: true }] },
  uveal: { l: 'Eye (uveal)', who: 'Metastatic melanoma of the eye', key: 'A different disease: hardly any BRAF mutations and weak answers to checkpoint drugs. Test the tissue type HLA-A*02:01.', lines: [{ name: 'Tebentafusp', dose: 'weekly infusion, only with HLA-A*02:01', bar: { l: 'Median survival, months', a: 21.6, b: 16.9, al: 'tebentafusp', bl: 'usual care' }, text: 'Hazard ratio for death 0.68. It bridges T cells to the pigment protein gp100, so rash is common.', src: 'mm-tebe' }] },
};
const TOX = [['Hypothyroid', 17], ['Rash', 9], ['Colitis', 7], ['Hepatitis', 6], ['Adrenal failure', 4.2], ['Pneumonitis', 3.7], ['Hypophysitis', 2.5], ['Myocarditis', 1.7]] as const;
function MelanomaLines() {
  const [s, setS] = useState<Set>('met'); const [braf, setBraf] = useState(true); const [prior, setPrior] = useState(false); const S = SETS[s];
  const lines = S.lines.filter((l) => (braf || !l.braf) && (s !== 'met' || (prior ? l.later || l.braf : !l.later)));
  return (
    <Frame id="melanoma-lines" title="Which treatment, at which stage" sub="Pick the stage. Each option shows its dose, its trial and what the numbers were." src={['mm-kn716', 'mm-cm76k', 'mm-nadina', 'mm-esmo25', 'mm-combiad', 'mm-cm067', 'mm-rel047', 'mm-dreamseq', 'mm-lifi', 'mm-rp1', 'mm-intis', 'mm-tebe', 'mm-opdualag', 'mm-nivolbl']}>
      <Segmented value={s} onChange={setS} options={(Object.keys(SETS) as Set[]).map((v) => ({ v, l: SETS[v].l }))} />
      <div className="my-3 grid gap-2 sm:grid-cols-2">{(s === 'met' || s === 'occult') && <Toggle label="BRAF V600 mutation" on={braf} onChange={setBraf} hint="BRAF is altered in about half of skin melanomas" />}{s === 'met' && <Toggle label="Grew on anti-PD-1 already" on={prior} onChange={setPrior} />}</div>
      <Verdict tone="info" title={S.who}>{prior && s === 'met' ? 'After anti-PD-1: tablets if BRAF is mutated, the patient\u2019s own T cells, an injected virus, ipilimumab-based treatment if not yet used, or a trial.' : S.key}</Verdict>
      <div className="mt-3 space-y-2">
        {lines.map((l) => { const top = l.bar ? Math.max(l.bar.a, l.bar.b, l.bar.a <= 30 ? 1 : 100) : 1; return (
          <div key={l.name} className="rounded-xl border p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><b className="text-sm">{l.name}</b>{l.tag && <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-semibold">{l.tag}</span>}</div>
            <div className="text-xs text-muted-foreground">{l.dose}</div>
            {l.bar && <div className="my-2 space-y-1 text-xs"><div className="font-medium">{l.bar.l}</div>{([[l.bar.al, l.bar.a, GREEN], [l.bar.bl, l.bar.b, 'hsl(220 9% 55%)']] as const).map(([n, v, c]) => <div key={n} className="flex items-center gap-2"><span className="w-24 shrink-0">{n}</span><span className="h-3 flex-1 overflow-hidden rounded bg-muted"><span className="block h-full rounded" style={{ width: `${(v / top) * 100}%`, background: c }} /></span><span className="w-10 text-right font-semibold tabular-nums">{v}{l.bar && l.bar.a > 30 ? '%' : ''}</span></div>)}</div>}
            <p className="text-sm">{l.text} <Cite ids={[l.src]} /></p>
          </div>); })}
      </div>
      {(s === 'met' || s === 'iib' || s === 'occult' || s === 'res') && <div className="mt-3 rounded-xl bg-muted/60 p-3"><div className="mb-1 text-sm font-semibold">What checkpoint drugs do to healthy organs (nivolumab + relatlimab, 355 patients)</div>{TOX.map(([n, v]) => <div key={n} className="flex items-center gap-2 text-xs"><span className="w-24 shrink-0">{n}</span><span className="h-2.5 rounded" style={{ width: `${(v / 17) * 50}%`, background: AMBER }} /><span className="tabular-nums">{v}%</span></div>)}<p className="mt-1 text-xs text-muted-foreground">New diarrhea, breathlessness, headache with tiredness, or chest pain on these drugs is the drug until shown otherwise. Fatigue: check TSH, free T4 and morning cortisol.</p></div>}
    </Frame>
  );
}

export const TOOLS_MM: Record<string, () => ReactElement> = {
  'mole-life': () => <MoleLife />,
  'ugly-duckling': () => <UglyDuckling />,
  'atypical-report': () => <AtypicalReport />,
  'dermoscope': () => <Dermoscope />,
  'acral-ridge': () => <AcralRidge />,
  'color-depth': () => <ColorDepth />,
  'melanoma-look': () => <MelanomaLook />,
  'risk-factors': () => <RiskFactors />,
  'biopsy-the-mole': () => <BiopsyTheMole />,
  'breslow-lab': () => <BreslowLab />,
  'node-decision': () => <NodeDecision />,
  'melanoma-lines': () => <MelanomaLines />,
};
