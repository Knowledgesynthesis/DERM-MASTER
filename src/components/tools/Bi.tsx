/* eslint-disable react-refresh/only-export-components */
import { useState, type ReactElement, type ReactNode } from 'react';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { SkinPatch, ToneBar, line, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { FaceMap } from '@/components/skin/FaceMap';
import { SkinSection } from '@/components/skin/Section';
import { TONES, blob, clampTone, cluster, lesionColor, mix, rng, scatter } from '@/lib/skin';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  EM_SPEED, FOL_CLUES, FOL_NAME, RMSF_DEATHS, TOX_LINE, ULCERS, amoxLymeMg, bitePlan, cellulitisPlan, clamp, doxyMg, edge, emDiameter, glue, impetigoPlan, isAdult, rankFollicle, rankUlcer,
  rmsfMarks, rmsfPlatelets, rmsfRisk, rmsfSodium, rprSteps, splitOf, syphStage, tickPlan, titer, toxin, treponemal,
  type BiteIn, type CellIn, type CellSite, type Expo, type FolId, type ImpIn, type Kidney, type PlanLine, type Site, type SplitDisease, type SyphStage, type TickIn, type UlcerId,
} from '@/lib/clinical/bi';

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
function Rx({ lines }: { lines: PlanLine[] }) {
  return (
    <div className="space-y-2">
      {lines.map((l) => (
        <div key={l.drug} className="rounded-xl border p-3 text-sm"><div className="font-semibold">{l.drug}</div><div className="text-base font-bold tabular-nums">{l.dose}</div>{l.note && <div className="text-xs text-muted-foreground">{l.note}</div>}</div>
      ))}
    </div>
  );
}
function Chips({ items, on, flip, label }: { items: { id: string; label: string }[]; on: string[]; flip: (id: string) => void; label?: string }) {
  return (
    <div>
      {label && <div className="mb-1 text-xs font-semibold text-muted-foreground">{label}</div>}
      <div className="flex flex-wrap gap-1.5">{items.map((c) => <button key={c.id} type="button" aria-pressed={on.includes(c.id)} onClick={() => flip(c.id)} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on.includes(c.id) ? 'border-primary bg-primary/10 font-medium' : 'hover:bg-muted')}>{c.label}</button>)}</div>
    </div>
  );
}
const flipIn = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
const BOX = { x: 6, y: 6, w: 228, h: 128 };
const spots = (n: number, seed: number, r0: number, r1: number, l: Omit<Lesion, 'x' | 'y' | 'r'>, gap = 2): Lesion[] => scatter(n, seed, BOX, r0, r1, gap).map((p) => ({ ...l, x: p.x, y: p.y, r: p.r, seed: p.seed }));

/* ───────────── 1. ssss-lab ───────────── */
const SPLIT: Record<SplitDisease, { l: string; name: string; why: string; clue: string; next: string; fill: 'clear' | 'neutrophils' | 'acantholytic' }> = {
  none: { l: 'Healthy', name: 'Healthy skin: both glues in place', why: 'Skin holds its upper layers with desmoglein 1 and its lower layers with both. The mouth relies on desmoglein 3 all the way up.', clue: 'Rubbing moves nothing.', next: 'Pick a disease and watch which bar disappears.', fill: 'clear' },
  ssss: { l: 'Scalded skin', name: 'Staphylococcal scalded skin syndrome', why: 'Toxin from a distant focus arrives by blood and cuts desmoglein 1 everywhere. High up nothing else holds, so the skin tears under the granular layer.', clue: 'Fever, tender dusky skin, thin peel from the folds, crusted furrows around the mouth. Clean mouth.', next: 'Admit. Culture nose, throat, eyes, pus. Cefazolin 25 mg/kg every 8 hours. No steroid.', fill: 'clear' },
  impetigo: { l: 'Bullous impetigo', name: 'Bullous impetigo', why: 'The same toxin and the same split, only where the staph sits. That is why it is a patch and the child is well.', clue: 'Loose blisters of 1 to 3 cm, cloudy fluid with staph in it, a collar of scale.', next: 'Few patches: mupirocin for 5 days. Many: cephalexin by mouth.', fill: 'neutrophils' },
  pf: { l: 'Pemphigus foliaceus', name: 'Pemphigus foliaceus', why: 'An antibody blocks desmoglein 1. Same level, same clean mouth, but slow and for months.', clue: 'Cornflake crusts on scalp, face, chest and upper back of an adult. No fever.', next: 'Biopsy with immunofluorescence and desmoglein antibodies.', fill: 'acantholytic' },
  pv: { l: 'Pemphigus vulgaris', name: 'Pemphigus vulgaris', why: 'Antibody against desmoglein 3 (often also 1) lets go of the lowest layer, first in the mouth.', clue: 'Painful mouth erosions for weeks, then loose blisters.', next: 'Biopsy with immunofluorescence, then rituximab and steroid.', fill: 'acantholytic' },
  ten: { l: 'SJS/TEN', name: 'SJS/TEN', why: 'No glue is cut. The whole epidermis dies and lifts off the dermis, so both skin and mouth are raw.', clue: 'A drug begun 4 to 28 days ago, dusky painful skin, raw lips, eyes and genitals.', next: 'Stop the drug, burn unit, eye doctor today.', fill: 'clear' },
};
const LOOK: Record<SplitDisease, Lesion[]> = {
  none: [],
  ssss: [{ k: 'macule', x: 120, y: 70, r: 78, hue: 'red', s: 0.5, soft: true, irr: 0.3, seed: 4, aspect: 1.5 }, { k: 'flaccid', x: 74, y: 58, r: 40, irr: 0.35, seed: 8, aspect: 1.35 }, { k: 'erosion', x: 168, y: 84, r: 36, irr: 0.4, seed: 12, aspect: 1.35, s: 0.4 }],
  impetigo: [{ k: 'flaccid', x: 70, y: 56, r: 23, irr: 0.15, seed: 3, aspect: 1.15 }, { k: 'plaque', x: 146, y: 88, r: 21, hue: 'red', s: 0.45, irr: 0.18, seed: 9, scale: 'collarette' }, { k: 'flaccid', x: 184, y: 40, r: 13, irr: 0.15, seed: 6 }],
  pf: spots(12, 41, 9, 16, { k: 'plaque', hue: 'red', s: 0.55, irr: 0.3, scale: 'greasy' }),
  pv: [{ k: 'flaccid', x: 66, y: 54, r: 24, irr: 0.12, seed: 3 }, { k: 'erosion', x: 150, y: 66, r: 34, irr: 0.35, seed: 7, aspect: 1.2 }, { k: 'flaccid', x: 206, y: 106, r: 15, irr: 0.12, seed: 9 }],
  ten: [...spots(16, 45, 8, 15, { k: 'atypicaltarget', irr: 0.35 }, 0.5), { k: 'flaccid', x: 78, y: 62, r: 30, irr: 0.2, seed: 4, aspect: 1.35 }, { k: 'erosion', x: 168, y: 84, r: 34, irr: 0.4, seed: 8, aspect: 1.35 }],
};
const MOUTHLOOK: Record<SplitDisease, Lesion[]> = { none: [], ssss: [], impetigo: [], pf: [], pv: [{ k: 'erosion', x: 92, y: 66, r: 30, irr: 0.4, seed: 7, aspect: 1.4 }, { k: 'erosion', x: 184, y: 96, r: 18, irr: 0.4, seed: 4 }], ten: [{ k: 'erosion', x: 110, y: 70, r: 48, irr: 0.4, seed: 7, aspect: 1.7 }, { k: 'crust', x: 196, y: 44, r: 16, hue: 'black', s: 0.8, irr: 0.4, seed: 5 }] };
const KID: { v: Kidney; l: string; t: string }[] = [
  { v: 'newborn', l: 'Newborn', t: 'The young kidney clears the toxin slowly and there is no antibody yet.' }, { v: 'child', l: 'Child', t: 'A small focus can still win under about 6 years, before antibodies are common.' },
  { v: 'adult', l: 'Healthy adult', t: 'Good kidneys and antibodies: the same focus gives only a boil or bullous impetigo.' }, { v: 'failure', l: 'Kidney failure', t: 'The toxin stays. Most adults with scalded skin have staph in the blood, and up to 60% die.' },
];
function SsssLab() {
  const [d, setD] = useState<SplitDisease>('ssss');
  const [site, setSite] = useState<Site>('skin');
  const [k, setK] = useState<Kidney>('newborn');
  const [stop, setStop] = useState(24);
  const G = glue(d, site); const split = splitOf(d, site); const S = SPLIT[d];
  const pts = Array.from({ length: 73 }, (_, i): [number, number] => [i * 2, Math.min(60, toxin(i * 2, k, stop))]);
  const above = pts.filter(([, v]) => v > TOX_LINE).length * 2;
  const level = { subcorneal: 'under the granular layer', suprabasal: 'just above the basal layer', junction: 'between epidermis and dermis' };
  return (
    <Frame id="ssss-lab" title="Which glue is cut, and where does it tear?" sub="Choose a disease, then switch between skin and mouth." src={['bi-ssss24', 'bi-ssss21', 'bi-vandy26']}>
      <ToneBar />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Disease" value={d} onChange={setD} options={(Object.keys(SPLIT) as SplitDisease[]).map((v) => ({ v, l: SPLIT[v].l }))} />
          <Segmented label="Look at" value={site} onChange={setSite} options={[{ v: 'skin', l: 'Skin' }, { v: 'mouth', l: 'Mouth lining' }]} />
          <SkinSection title={`${S.name}, ${site}: ${split ? `split ${level[split]}` : 'no split'}`} corneum={site === 'mouth' ? 0.3 : 1} split={split} splitSize={0.75} fill={S.fill} infiltrate={d === 'none' || d === 'ten' ? 'none' : 'perivascular'} />
          <div className="space-y-2 rounded-xl border p-3 text-xs">
            <div className="font-semibold">Glue left in each layer ({site})</div>
            {G.map((g) => (
              <div key={g.layer}>
                <div className="flex justify-between"><span>{g.layer}</span><span className="font-semibold" style={{ color: g.torn ? RED : GREEN }}>{g.torn ? 'tears' : 'holds'}</span></div>
                {([['desmoglein 1', g.d1, BLUE], ['desmoglein 3', g.d3, AMBER]] as [string, number, string][]).map(([n, v, c]) => <div key={n} className="mt-0.5 flex items-center gap-2"><span className="w-20 shrink-0 text-muted-foreground">{n}</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full transition-all" style={{ width: `${Math.round(clamp(v, 0, 1) * 100)}%`, background: c }} /></span></div>)}
              </div>
            ))}
            <p className="text-muted-foreground">Bar lengths are drawn to show the pattern, not measured.</p>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <SkinPatch title={`${S.name} at the bedside, ${site}`} lesions={site === 'mouth' ? MOUTHLOOK[d] : LOOK[d]} site={site === 'mouth' ? 'mucosa' : 'skin'} mm={d === 'ssss' || d === 'ten' ? 200 : 100} />
          <Verdict tone={d === 'none' ? 'ok' : split ? 'stop' : 'info'} title={`${S.name}: ${split ? `tears ${level[split]}` : site === 'mouth' && d !== 'none' ? 'the mouth holds' : 'nothing tears'}`}>
            <p>{split || d === 'none' ? S.why : 'Desmoglein 3 is untouched and carries the mouth by itself. This one look separates scalded skin from SJS/TEN.'}</p>
            <p className="mt-1"><b>Bedside:</b> {S.clue}</p><p className="mt-1"><b>Next:</b> {S.next}</p>
          </Verdict>
          <div className="rounded-xl border p-3">
            <div className="mb-2 text-sm font-semibold">Why newborns and kidney failure?</div>
            <Segmented label="Who carries the staph focus" value={k} onChange={setK} options={KID.map(({ v, l }) => ({ v, l }))} />
            <div className="mt-2"><Slider label="Antibiotic starts after" value={stop} min={6} max={120} step={6} unit=" h" onChange={setStop} /></div>
            <Plot x={[0, 144]} y={[0, 60]} h={190} xLabel="hours since the focus began" yLabel="toxin in blood" xTicks={[0, 24, 48, 72, 96, 120, 144]} yTicks={[]} title="Toxin in blood over time, drawn">
              {(sx, sy) => <><rect x={sx(0)} y={sy(60)} width={sx(144) - sx(0)} height={sy(TOX_LINE) - sy(60)} fill={RED} opacity={0.08} /><line x1={sx(0)} x2={sx(144)} y1={sy(TOX_LINE)} y2={sy(TOX_LINE)} stroke={RED} strokeDasharray="5 3" /><text x={sx(142)} y={sy(TOX_LINE) - 4} textAnchor="end" fontSize={9} fill={RED}>skin peels above this line</text><line x1={sx(stop)} x2={sx(stop)} y1={sy(0)} y2={sy(56)} stroke={GREEN} strokeWidth={1.5} /><text x={sx(stop) + (stop > 90 ? -4 : 4)} y={sy(54)} textAnchor={stop > 90 ? 'end' : 'start'} fontSize={9} fill={GREEN}>antibiotic</text><path d={pathOf(pts, sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2.5} /></>}
            </Plot>
            <p className="text-sm" aria-live="polite">{KID.find((x) => x.v === k)?.t} {above > 0 ? `In this drawing the skin is exposed for about ${above} hours; the antibiotic stops the source, the kidney clears the rest.` : 'In this drawing the level never reaches the peeling line.'}</p>
            <p className="mt-1 text-xs text-muted-foreground">Drawn curves: direction only, no measured levels.</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. impetigo-care ───────────── */
const IMP0: ImpIn = { kind: 'crust', spots: 3, outbreak: false, mrsa: false, failed: false, age: 4, kg: 17, allergy: false };
const impLook = (i: ImpIn): Lesion[] => {
  const n = Math.round(clamp(i.spots, 1, 30));
  if (i.kind === 'ecthyma') return spots(Math.min(n, 7), 12, 13, 19, { k: 'ulcer', irr: 0.2, hue: 'violet', s: 0.6 }, 8).flatMap((l, j) => (j % 2 ? [l] : [l, { ...l, k: 'crust' as const, r: l.r * 0.72, hue: 'brown' as const, s: 0.8 }]));
  if (i.kind === 'blister') return spots(Math.min(n, 16), 33, 9, 16, { k: 'flaccid', irr: 0.15 }, 3).map((l, j) => (j % 3 === 1 ? { ...l, k: 'plaque' as const, hue: 'red' as const, s: 0.45, scale: 'collarette' as const } : l));
  return spots(Math.min(n, 26), 21, 6, 13, { k: 'plaque', hue: 'red', s: 0.6, irr: 0.35, scale: 'honey', flare: 0.35 }, 3);
};
function ImpetigoCare() {
  const [i, setI] = useState<ImpIn>(IMP0); const [on, setOn] = useState<string>('3 crusts, age 4');
  const set = (p: Partial<ImpIn>) => { setI((x) => ({ ...x, ...p })); setOn(''); };
  const o = impetigoPlan(i);
  return (
    <Frame id="impetigo-care" title="Impetigo: ointment or pill?" sub="Count patches, name the form, get drug, dose and days." src={['bi-idsa14', 'bi-afpimp26', 'bi-afpimp14', 'bi-vandy26']}>
      <Presets<ImpIn> on={on} onPick={(v, l) => { setI(v); setOn(l); }} items={[{ l: '3 crusts, age 4', v: IMP0 }, { l: 'Wrestling team', v: { ...IMP0, spots: 12, outbreak: true, age: 15, kg: 62 } }, { l: 'Blisters, 9 months', v: { ...IMP0, kind: 'blister', spots: 8, age: 0.75, kg: 9 } }, { l: 'Shin ulcers, MRSA', v: { ...IMP0, kind: 'ecthyma', spots: 3, mrsa: true, age: 34, kg: 80 } }]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Form" value={i.kind} onChange={(kind) => set({ kind })} options={[{ v: 'crust', l: 'Honey crusts' }, { v: 'blister', l: 'Loose blisters' }, { v: 'ecthyma', l: 'Ulcer under crust' }]} />
          <Slider label="Number of patches" value={i.spots} min={1} max={30} onChange={(v) => set({ spots: v })} />
          <Slider label="Age" value={i.age} min={0} max={80} step={i.age < 2 ? 0.25 : 1} unit={i.age === 1 ? ' year' : ' years'} onChange={(v) => set({ age: v })} />
          <Slider label="Weight" value={i.kg} min={3} max={120} unit=" kg" onChange={(v) => set({ kg: v })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Outbreak at home, school, team" on={i.outbreak} onChange={(v) => set({ outbreak: v })} />
            <Toggle label="MRSA grown or likely" on={i.mrsa} onChange={(v) => set({ mrsa: v })} />
            <Toggle label="No gain after 3 to 5 days of ointment" on={i.failed} onChange={(v) => set({ failed: v })} />
            <Toggle label="Severe penicillin allergy" on={i.allergy} onChange={(v) => set({ allergy: v })} />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <ToneBar />
          <SkinPatch title={`Impetigo, ${i.spots} patches`} lesions={impLook(i)} mm={120} />
          <Verdict tone={o.sick ? 'stop' : o.route === 'oral' ? 'warn' : 'ok'} title={o.sick ? 'Under 2 months: examine the whole baby today, ask pediatrics' : o.route === 'oral' ? `By mouth, ${o.days} days (some hospitals 5)` : `Ointment, ${o.days} days`}><Bullets items={o.why} /></Verdict>
          <Rx lines={o.lines} />
          <Bullets items={['School or daycare 12 to 24 hours after the first dose, sores covered.', i.kind === 'ecthyma' ? 'Swab under the crust. It will leave a scar.' : 'Crusts and blisters heal without scars; pale or dark marks last for weeks.', 'Dark urine or a puffy face in the next weeks: urine and blood pressure the same day.']} />
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. follicle-finder ───────────── */
const pores = (n: number, seed: number, r0: number, r1: number, k: Lesion['k'], hue: Lesion['hue'], hairs = true): Lesion[] => spots(n, seed, r0, r1, { k, hue, s: 0.7, irr: 0.1 }, 7).flatMap((l) => [{ ...l, k: 'macule' as const, hue: 'red' as const, r: l.r * 1.6, s: 0.5, soft: true }, l, ...(hairs ? [{ k: 'hair' as const, x: l.x, y: l.y, r: 9 }] : [])]);
const FOL: Record<FolId, { l: Lesion[]; mm: number; look: string; do: string }> = {
  staph: { l: pores(12, 8, 3, 4.6, 'pustule', undefined), mm: 60, look: 'Yellow pustules pierced by a hair, scattered, on scalp, beard, buttocks or thighs.', do: 'Benzoyl peroxide 5% wash for 5 to 7 days, or mupirocin or clindamycin on the skin. Cephalexin if it is extensive.' },
  furuncle: { l: [{ k: 'macule', x: 120, y: 70, r: 50, hue: 'red', s: 0.55, soft: true, seed: 3 }, { k: 'nodule', x: 120, y: 70, r: 28, hue: 'red', s: 0.75, seed: 4 }, { k: 'pustule', x: 120, y: 66, r: 7, seed: 5 }], mm: 60, look: 'One hot, tender lump with a yellow head. Several joined together: carbuncle.', do: 'Warm soaks if small, cut and drain when soft. Culture. Over 1 cm: add TMP-SMX or clindamycin.' },
  hottub: { l: pores(20, 17, 4, 6.5, 'papule', 'red', false).flatMap((l, j) => (l.k === 'papule' && j % 4 === 1 ? [l, { ...l, k: 'pustule' as const, r: 2.2 }] : [l])), mm: 80, look: 'Itchy papules and pustules under the swimsuit, 6 hours to 5 days after the water.', do: 'Nothing in healthy people. Have the tub cleaned. Fever or weak defenses: cover Pseudomonas.' },
  malassezia: { l: pores(46, 29, 2.2, 2.7, 'papule', 'red', false).flatMap((l, j) => (l.k === 'papule' && j % 4 === 1 ? [l, { ...l, k: 'pustule' as const, r: 1.2 }] : [l])), mm: 80, look: 'Many small, same-sized, itchy bumps on back, chest and upper arms. No comedones.', do: 'KOH. Stop the antibiotic. Itraconazole 200 mg daily for 1 to 2 weeks (adult), or a ketoconazole wash.' },
  gramneg: { l: [...pores(18, 37, 2.6, 4.4, 'pustule', undefined, false), { k: 'open', x: 40, y: 30, r: 2.6 }, { k: 'open', x: 200, y: 112, r: 2.6 }], mm: 60, look: 'Acne that suddenly fills with pustules around nose and mouth after months of tetracycline.', do: 'Culture the pus and the nose. Stop the antibiotic. Isotretinoin 0.5 to 1 mg/kg daily for 4 to 5 months.' },
  eosino: { l: spots(15, 51, 5, 8, { k: 'papule', hue: 'red', s: 0.55, irr: 0.15, flare: 0.4 }, 6).flatMap((l, j) => (j % 4 === 0 ? [l, { k: 'excoriation' as const, x: l.x, y: l.y, r: 13, rot: 30 + j * 20 }] : [l])), mm: 80, look: 'Hive-like follicular bumps on scalp, face, neck and upper chest with fierce itch.', do: 'HIV test and CD4 count (under 250 in most). Antiretroviral therapy; topical steroid and antihistamine meanwhile.' },
  pfb: { l: spots(16, 63, 4, 6, { k: 'papule', hue: 'brown', s: 0.6 }, 7).flatMap((l) => [l, { k: 'hair' as const, x: l.x - 3, y: l.y + 2, r: 9, rot: 10 }]), mm: 50, look: 'Firm bumps on the shaved beard or neck; the hair tip curves back into the skin.', do: 'Stop shaving for about 12 weeks, then clippers that leave 1 mm. Benzoyl peroxide with clindamycin. 1064 nm Nd:YAG laser for lasting relief on dark skin.' },
};
function FollicleFinder() {
  const [on, setOn] = useState<string[]>(['itch', 'same', 'back', 'abx']);
  const R = rankFollicle(on); const none = R[0].score === 0; const top = R[0]; const f = FOL[top.id]; const close = !none && R[1].score >= top.score * 0.75;
  return (
    <Frame id="follicle-finder" title="Pustules on hairs: who is guilty?" sub="Tap every clue. The list reorders and shows what it looks like." src={['bi-follic', 'bi-malass', 'bi-gramneg', 'bi-eosin', 'bi-pfb']}>
      <Presets items={[{ l: 'Itchy teen on doxycycline', v: ['itch', 'same', 'back', 'abx'] }, { l: 'After the hotel spa', v: ['tub', 'suit', 'itch'] }, { l: 'Razor bumps', v: ['shave'] }, { l: 'CD4 90', v: ['hiv', 'itch', 'face'] }]} onPick={(v) => setOn(v)} />
      <Chips items={FOL_CLUES} on={on} flip={(id) => setOn(flipIn(on, id))} />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5" aria-live="polite">
          {R.map((r) => <div key={r.id} className="text-sm"><div className="flex justify-between"><span className={cn(r.id === top.id && !none && 'font-semibold')}>{FOL_NAME[r.id]}</span><span className="tabular-nums text-muted-foreground">{r.score}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full transition-all" style={{ width: `${r.share}%`, background: r.id === top.id ? VIOLET : 'hsl(220 9% 60%)' }} /></div></div>)}
          <p className="text-xs text-muted-foreground">Points are a teaching weight for each clue, not a validated score.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <ToneBar />
          {none ? <Verdict tone="info" title="No clue yet">Tap what you see and hear. With nothing special, staph is the usual cause.</Verdict> : <>
            <SkinPatch title={FOL_NAME[top.id]} lesions={f.l} mm={f.mm} />
            <Verdict tone={close ? 'warn' : 'ok'} title={close ? `${FOL_NAME[top.id]}, or ${FOL_NAME[R[1].id]}` : FOL_NAME[top.id]}><p>{f.look}</p><p className="mt-1"><b>Do:</b> {f.do}</p>{close && <p className="mt-1">Two causes are close: take a KOH smear and a bacterial culture of a fresh pustule.</p>}</Verdict></>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. cellulitis-engine ───────────── */
/** Lower leg and foot, or forearm and hand, made of plain shapes. The patch grows or shrinks against the pen line. */
function LimbDraw({ inp, day, scale }: { inp: CellIn; day: number; scale: number }) {
  const T = clampTone(useProgress((s) => s.tone)); const t = TONES[T]; const hand = inp.site !== 'leg';
  const cx = inp.site === 'finger' ? 252 : inp.site === 'hand' ? 205 : 128; const cy = inp.site === 'finger' ? 45 : 75; const R = inp.site === 'finger' ? 11 : inp.big ? 34 : 22; const asp = inp.site === 'finger' ? 1.3 : inp.big ? 1.9 : 1.5;
  const c = lesionColor(T, inp.deep ? 'violet' : 'red', 0.7); const r = R * clamp(scale, 0.1, 2);
  return (
    <svg viewBox="0 0 320 156" className="h-auto w-full rounded-xl border bg-muted/30" role="img" aria-label={`Limb with a pen line. Day ${day}: the area is ${Math.round(scale * 100)}% of the marked width.`}>
      <title>{`Limb on day ${day}`}</title>
      <defs><filter id="bi-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2" /></filter><clipPath id="bi-limb">{hand ? <g><rect x={-20} y={50} width={196} height={52} rx={18} /><rect x={160} y={42} width={72} height={66} rx={18} />{[0, 1, 2, 3].map((k) => <rect key={k} x={222} y={42 + k * 17} width={56 - Math.abs(k - 1) * 7} height={14} rx={7} />)}<rect x={168} y={96} width={62} height={17} rx={8} transform="rotate(24 170 100)" /></g> : <path d="M-10,36 C40,22 90,26 140,44 C180,56 214,58 238,54 C252,50 262,58 262,70 L268,138 C268,150 240,150 236,140 L226,104 C190,104 150,110 100,122 C60,130 20,126 -10,118Z" />}</clipPath></defs>
      <g clipPath="url(#bi-limb)">
        <rect width={320} height={156} fill={t.base} />
        <path d={blob(cx, cy, r * 1.12, 0.2, 7, asp)} fill={c} opacity={0.55} filter="url(#bi-blur)" />
        <path d={blob(cx, cy, r, 0.22, 7, asp)} fill={c} opacity={0.75} filter="url(#bi-blur)" />
        <path d={blob(cx - r * 0.4, cy - r * 0.35, r * 0.35, 0.3, 3, 2)} fill="#fff" opacity={0.28} filter="url(#bi-blur)" />
        {inp.pus && inp.site !== 'finger' && <><circle cx={cx} cy={cy} r={R * 0.42 * clamp(scale, 0.3, 1.3)} fill={mix(c, '#000000', 0.12)} /><circle cx={cx - 2} cy={cy - 2} r={R * 0.17 * clamp(scale, 0.3, 1.3)} fill="#f1e3a0" /></>}
        {inp.site === 'finger' && <><rect x={264} y={42} width={10} height={9} rx={3} fill="#f7e3da" stroke={t.line} strokeWidth={0.5} /><ellipse cx={262} cy={47} rx={2.6} ry={4.5} fill="#f1e3a0" /></>}
        {inp.deep && <g>{[[-18, 4, 9], [12, -8, 7], [24, 10, 6]].map(([dx, dy, q]) => <ellipse key={dx} cx={cx + dx} cy={cy + dy} rx={q * 1.3} ry={q} fill="#3a1224" opacity={0.85} stroke="#e8d3da" strokeWidth={0.8} />)}</g>}
        {inp.expo === 'bite' && inp.site !== 'finger' && [[-7, -4], [6, -5], [-5, 7], [7, 6]].map(([dx, dy]) => <circle key={`${dx}${dy}`} cx={cx + dx} cy={cy + dy} r={1.9} fill="#3d0f12" />)}
        {inp.expo === 'tub' && scatter(16, 5, { x: cx - R * asp, y: cy - R, w: 2 * R * asp, h: 2 * R }, 1.6, 2.4, 3).map((p) => <circle key={p.seed} cx={p.x} cy={p.y} r={p.r} fill="#f1e3a0" stroke={c} />)}
      </g>
      <path d={blob(cx, cy, R, 0.22, 7, asp)} fill="none" stroke={T > 3 ? '#ffffff' : '#1d2f6f'} strokeWidth={1.8} strokeDasharray="5 3" />
      <text x={6} y={150} fontSize={10} className="fill-current text-muted-foreground">dashes: pen line on day 0</text>
    </svg>
  );
}
const CELL0: CellIn = { pus: false, big: false, sirs: 0, deep: false, host: 'well', expo: 'none', site: 'leg', orbit: false, age: 44, kg: 80, allergy: false };
const CASES_C: { l: string; v: CellIn }[] = [
  { l: 'Plain leg', v: CELL0 }, { l: 'Child with a boil', v: { ...CELL0, pus: true, age: 6, kg: 20 } }, { l: 'Fever 38.6', v: { ...CELL0, big: true, sirs: 2, age: 66, kg: 74 } },
  { l: 'Cat bite, hand', v: { ...CELL0, expo: 'bite', site: 'hand', age: 30, kg: 65 } }, { l: 'Oyster cut, cirrhosis', v: { ...CELL0, expo: 'salt', host: 'liver', sirs: 2, age: 58, kg: 82 } },
  { l: 'Swollen eyelid, age 7', v: { ...CELL0, site: 'eyelid', orbit: true, sirs: 1, age: 7, kg: 23 } }, { l: 'Pain out of proportion', v: { ...CELL0, deep: true, sirs: 3, age: 50 } },
];
function CellulitisEngine() {
  const [i, setI] = useState<CellIn>(CELL0); const [on, setOn] = useState('Plain leg'); const [day, setDay] = useState(1); const [course, setCourse] = useState<'usual' | 'slow' | 'fail'>('usual');
  const set = (p: Partial<CellIn>) => { setI((x) => ({ ...x, ...p })); setOn(''); };
  const o = cellulitisPlan(i); const e = edge(day, course); const eye = i.site === 'eyelid';
  const say = course === 'fail' ? (day >= 3 ? 'Still wider on day 3 or later: look for pus with ultrasound, ask again about water, bites and pain, and doubt the diagnosis.' : day >= 1 ? 'Wider. If pain grows, fever starts or skin turns dusky, act now. Otherwise it could still be the first-day spread.' : 'Mark the edge, write the hour.')
    : day < 1 ? 'Mark the edge of heat and firmness, write the hour, raise the limb.' : e > 1.01 ? 'Over the line on the right drug: the toxins outlast the germs. Pain and fever tell you more than the line.' : day < 5 ? 'Behind the line. Carry on.' : course === 'usual' ? 'Clearly better on day 5: stop. Flaking and a darker stain are healing.' : 'Better, but late: go on to day 7 and look again.';
  return (
    <Frame id="cellulitis-engine" title="Cellulitis engine: germ, drug, dose, bed" sub="Change one finding at a time and watch the plan move." src={['bi-idsa14', 'bi-vandy26', 'bi-moran17', 'bi-daum17', 'bi-vibrio', 'bi-cpsorbit', 'bi-response']}>
      <Presets items={CASES_C} on={on} onPick={(v, l) => { setI(v); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented<CellSite> label="Site" value={i.site} onChange={(site) => set({ site })} options={[{ v: 'leg', l: 'Leg, trunk' }, { v: 'hand', l: 'Hand' }, { v: 'finger', l: 'Nail fold' }, { v: 'eyelid', l: 'Eyelid' }]} />
          <Segmented<Expo> label="What came before" value={i.expo} onChange={(expo) => set({ expo })} options={[{ v: 'none', l: 'Nothing' }, { v: 'bite', l: 'Bite' }, { v: 'salt', l: 'Sea water' }, { v: 'fresh', l: 'Lake' }, { v: 'tub', l: 'Hot tub' }, { v: 'needle', l: 'Needle' }]} />
          <Segmented label="Defenses" value={i.host} onChange={(host) => set({ host })} options={[{ v: 'well', l: 'Healthy' }, { v: 'weak', l: 'Weak immunity' }, { v: 'liver', l: 'Liver disease' }]} />
          <Slider label="SIRS signs" value={i.sirs} min={0} max={4} onChange={(v) => set({ sirs: v })} hint="Over 38 or under 36 °C; heart rate over 90; breaths over 24; white cells over 12,000 or under 4,000. Use age limits in children." />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Pus or a soft lump" on={i.pus} onChange={(v) => set({ pus: v })} />
            <Toggle label="Large area" on={i.big} onChange={(v) => set({ big: v })} />
            <Toggle label="Pain beyond the look, numb, dusky or crackling" on={i.deep} onChange={(v) => set({ deep: v })} />
            <Toggle label="Severe penicillin allergy" on={i.allergy} onChange={(v) => set({ allergy: v })} />
            {eye && <Toggle label="Eye hurts to move, is stuck, bulges or sees badly" on={i.orbit} onChange={(v) => set({ orbit: v })} />}
          </div>
          <div className="grid grid-cols-2 gap-3"><Slider label="Age" value={i.age} min={0} max={90} step={i.age < 1 ? 0.1 : 1} unit=" y" onChange={(v) => set({ age: Math.round(v * 10) / 10 })} /><Slider label="Weight" value={i.kg} min={3} max={140} unit=" kg" onChange={(v) => set({ kg: v })} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          <ToneBar />
          {eye ? <FaceMap title="Swollen eyelids on one side of the chart" marks={{ upperlid: 1, lowerlid: 0.7 }} className="mx-auto max-w-[220px]" /> : <LimbDraw inp={i} day={day} scale={e} />}
          {eye ? <p className="text-xs text-muted-foreground">The chart marks both sides; the infection is on one. Open the lids and test movement, vision and color.</p> : (
            <div className="rounded-xl border p-3">
              <Segmented label="On the right drug, this patient is" value={course} onChange={setCourse} options={[{ v: 'usual', l: 'Usual' }, { v: 'slow', l: 'Slow' }, { v: 'fail', l: 'Failing' }]} />
              <div className="mt-2"><Slider label="Day of treatment" value={day} min={0} max={7} step={0.5} onChange={setDay} /></div>
              <p className="mt-1 text-sm" aria-live="polite">{say}</p>
              <p className="text-xs text-muted-foreground">Measured: spread stopped within a day in 55% (116 of 211), response by day 3 in 90%.</p>
            </div>
          )}
          <Verdict tone={o.tone} title={o.name}><p className="font-medium">{o.place}</p><Bullets items={o.why} /></Verdict>
          <Rx lines={o.lines} />
          <div className="grid grid-cols-2 gap-2 text-sm"><div className="rounded-xl bg-muted/60 p-2"><div className="text-xs text-muted-foreground">How long</div>{o.days}</div><div className="rounded-xl bg-muted/60 p-2"><div className="text-xs text-muted-foreground">Look again</div>{o.recheck}</div></div>
          <p className="text-sm"><b>Likely germs:</b> {o.bugs.join('; ')}.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. pocus-skin ───────────── */
type Scan = 'normal' | 'cobble' | 'abscess' | 'glass' | 'gas';
const SCANS: Record<Scan, { l: string; see: string; next: string }> = {
  normal: { l: 'Normal skin', see: 'Bright skin line, dark fat lobules with thin bright strands, a bright fascia line, striped muscle.', next: 'Always scan the other side first to learn this patient\'s normal.' },
  cobble: { l: 'Cobblestones', see: 'Dark fluid runs between bright fat lobules like mortar between stones. Thick, bright skin. No pocket.', next: 'Cellulitis if it is hot and tender. Heart failure and lymphedema give the same picture. No cut: there is nothing to drain.' },
  abscess: { l: 'Abscess', see: 'A round dark pocket, brighter tissue behind it, debris that swirls on pressure, no flow on color.', next: 'Measure in two planes and note the depth, check for a vessel beside it, then drain at the shallowest point.' },
  glass: { l: 'Glass or wood', see: 'A short bright line with a clean dark shadow behind it, in a small dark halo.', next: 'Mark both ends on the skin before you numb it. X-ray shows glass and metal, but not wood.' },
  gas: { l: 'Gas', see: 'Bright irregular dots with a dirty gray shadow and fluid along the fascia. The deep planes vanish behind it.', next: 'Necrotizing infection until a surgeon has looked. It is a late sign: a scan without gas rules nothing out.' },
};
const ORDER: Scan[] = ['cobble', 'gas', 'normal', 'abscess', 'glass'];
const SPECK = (() => { const R = rng(77); return Array.from({ length: 520 }, () => ({ x: R() * 300, y: R() * 220, r: 0.5 + R() * 1.1, o: 0.05 + R() * 0.2 })); })();
function ScanField({ s, press, labels }: { s: Scan; press: number; labels: boolean }) {
  const q = clamp(press, 0, 1); const skin = s === 'cobble' ? 30 : 20; const fas = 150 - q * 14; const ah = 34 - q * 11, aw = 58 + q * 13, ay = 88 - q * 8;
  // cobblestones: lobules packed in rows with thin dark seams of fluid between them
  const rows = 5; const rh = (fas - skin - 6) / rows; const J = rng(31);
  const lob = s === 'cobble' ? Array.from({ length: rows * 9 }, (_, k) => { const row = Math.floor(k / 9), c = k % 9; return { seed: k + 1, x: c * 38 + (row % 2 ? 19 : 0) - 6 + (J() - 0.5) * 6, y: skin + 4 + rh * (row + 0.5) + (J() - 0.5) * 3, r: rh / 1.95 + J() * 1.6 }; })
    : scatter(30, 12, { x: -10, y: skin + 4, w: 320, h: fas - skin - 10 }, 10, 17, 0.5);
  return (
    <svg viewBox="0 0 300 220" className="h-auto w-full rounded-xl" role="img" aria-label={labels ? `Ultrasound field: ${SCANS[s].l}` : 'Ultrasound field to name'}>
      <title>{labels ? SCANS[s].l : 'Which picture is this?'}</title>
      <defs><filter id="bi-us" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.5" /></filter><filter id="bi-us3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" /></filter><clipPath id="bi-field"><rect width={300} height={220} /></clipPath></defs>
      <g clipPath="url(#bi-field)">
        <rect width={300} height={220} fill="#0b0c0e" />
        <rect y={skin} width={300} height={fas - skin} fill={s === 'cobble' ? '#08090b' : '#34373b'} />
        <g filter="url(#bi-us)">{lob.map((l) => <ellipse key={l.seed} cx={l.x} cy={l.y} rx={l.r * (s === 'cobble' ? 1.32 : 1.45)} ry={l.r * 0.82} fill={s === 'cobble' ? '#8b9096' : '#2a2d31'} stroke={s === 'cobble' ? '#c3c8cd' : '#6d7278'} strokeWidth={s === 'cobble' ? 1.4 : 1} />)}</g>
        <rect y={fas} width={300} height={220 - fas} fill="#1d1f22" />
        {Array.from({ length: 9 }, (_, k) => <path key={k} d={`M0,${fas + 12 + k * 8} q75,${k % 2 ? 5 : -4} 150,0 t150,0`} stroke="#7e848a" strokeWidth={0.9} opacity={0.6} fill="none" />)}
        <path d={`M0,${fas} q75,-3 150,0 t150,0`} stroke="#e8ecef" strokeWidth={3} fill="none" filter="url(#bi-us)" />
        <rect width={300} height={skin} fill="#a9afb5" /><rect width={300} height={3} fill="#f3f5f6" />
        {s === 'abscess' && <g><rect x={150 - aw * 0.85} y={ay} width={aw * 1.7} height={220 - ay} fill="#dfe4e8" opacity={0.3} filter="url(#bi-us3)" /><ellipse cx={150} cy={ay} rx={aw} ry={ah} fill="#08090a" stroke="#b9bfc5" strokeWidth={2.4} filter="url(#bi-us)" />{Array.from({ length: 26 }, (_, k) => { const a = k * 2.4 + q * 2.6; const d = Math.sqrt((k + 1) / 27) * 0.82; return <circle key={k} cx={150 + Math.cos(a) * d * aw} cy={ay + Math.sin(a) * d * ah} r={1.3 + (k % 3) * 0.7} fill="#8f969d" opacity={0.65} />; })}</g>}
        {s === 'glass' && <g><ellipse cx={148} cy={82} rx={31} ry={10} fill="#0a0b0d" opacity={0.85} filter="url(#bi-us)" /><path d="M124,84 L172,80 L180,220 L116,220Z" fill="#020303" opacity={0.86} filter="url(#bi-us)" /><path d="M124,84 L172,80" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" /></g>}
        {s === 'gas' && <g><path d={`M0,${fas - 9} q75,-5 150,0 t150,-2 L300,${fas} L0,${fas}Z`} fill="#050607" />{[[70, 96], [92, 88], [116, 100], [140, 90], [166, 98], [190, 86], [214, 97]].map(([x, y]) => <g key={x}><path d={`M${x - 11},${y + q * 3} L${x + 11},${y + q * 3} L${x + 16},220 L${x - 16},220Z`} fill="#6c7177" opacity={0.48} filter="url(#bi-us3)" /><path d={`M${x - 9},${y + q * 3} q5,-5 9,0 t9,1`} stroke="#ffffff" strokeWidth={4} fill="none" strokeLinecap="round" /></g>)}</g>}
        {SPECK.map((p, k) => <circle key={k} cx={p.x} cy={p.y} r={p.r} fill="#fff" opacity={p.o} />)}
      </g>
      {[1, 2, 3].map((cm) => <g key={cm}><path d={`M292,${cm * 60} h8`} stroke="#fff" /><text x={288} y={cm * 60 + 3} fontSize={9} fill="#fff" textAnchor="end">{cm} cm</text></g>)}
      {labels && <g fontSize={10} fill="#ffe08a" fontWeight={600}><text x={6} y={15} fill="#111">skin</text><text x={6} y={skin + 15}>fat</text><text x={6} y={fas - 5}>fascia</text><text x={6} y={fas + 32}>muscle</text>{s === 'abscess' && <><text x={150} y={ay + 3} textAnchor="middle">pus</text><text x={150} y={ay + ah + 20} textAnchor="middle">brighter behind</text></>}{s === 'glass' && <><text x={150} y={70} textAnchor="middle">glass</text><text x={150} y={130} textAnchor="middle">shadow</text></>}{s === 'gas' && <><text x={140} y={76} textAnchor="middle">gas</text><text x={140} y={130} textAnchor="middle">dirty shadow</text></>}{s === 'cobble' && <g><rect x={88} y={fas + 6} width={124} height={15} rx={4} fill="#000" opacity={0.7} /><text x={150} y={fas + 17} textAnchor="middle">dark seams: fluid</text></g>}</g>}
    </svg>
  );
}
function PocusSkin() {
  const [mode, setMode] = useState<'learn' | 'quiz'>('learn'); const [s, setS] = useState<Scan>('abscess'); const [press, setPress] = useState(0); const [n, setN] = useState(0); const [pick, setPick] = useState<Scan | null>(null); const [right, setRight] = useState(0);
  const quiz = mode === 'quiz'; const cur = quiz ? ORDER[n % ORDER.length] : s; const S = SCANS[cur];
  return (
    <Frame id="pocus-skin" title="Put the probe on it" sub="Generated ultrasound fields, linear probe, 3.5 cm deep. Press to see what moves." src={['bi-uslook', 'bi-aliem', 'bi-usmeta']}>
      <Segmented value={mode} onChange={(m) => { setMode(m); setPick(null); setN(0); setRight(0); }} options={[{ v: 'learn', l: 'Learn' }, { v: 'quiz', l: 'Name the picture' }]} label="Mode" />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3"><ScanField s={cur} press={press} labels={!quiz || !!pick} /><Slider label="Press with the probe" value={Math.round(press * 100)} min={0} max={100} step={5} unit="%" onChange={(v) => setPress(v / 100)} hint={cur === 'abscess' && (!quiz || pick) ? 'The pocket flattens and its contents swirl: liquid.' : 'Look for anything that flattens, swirls or stays rigid.'} /></div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Pictures">{(Object.keys(SCANS) as Scan[]).map((k) => <button key={k} type="button" aria-pressed={quiz ? pick === k : s === k} disabled={quiz && !!pick} onClick={() => { if (!quiz) setS(k); else { setPick(k); if (k === cur) setRight((r) => r + 1); } }} className={cn('rounded-xl border px-3 py-2 text-left text-sm transition hover:border-primary', !quiz && s === k && 'border-primary bg-primary/10 font-semibold', quiz && pick && k === cur && 'ring-2 ring-emerald-500', quiz && pick === k && k !== cur && 'ring-2 ring-rose-500')}>{SCANS[k].l}</button>)}</div>
          {quiz && !pick ? <Verdict tone="info" title={`Picture ${(n % ORDER.length) + 1} of ${ORDER.length}: what is it?`}>Ask in order: skin, fat, pocket, shadow, fascia.</Verdict> : <Verdict tone={quiz ? (pick === cur ? 'ok' : 'warn') : cur === 'gas' ? 'stop' : 'info'} title={quiz ? `${pick === cur ? 'Right' : 'No'}: ${S.l}` : S.l}><p>{S.see}</p><p className="mt-1"><b>Next:</b> {S.next}</p></Verdict>}
          {quiz && pick && <button type="button" onClick={() => { if (n + 1 >= ORDER.length) { setN(0); setRight(0); } else setN(n + 1); setPick(null); setPress(0); }} className="rounded-xl border px-3 py-1.5 text-sm font-medium hover:border-primary">{n + 1 >= ORDER.length ? `${right} of ${ORDER.length} right. Again` : 'Next picture'}</button>}
          <div className="grid grid-cols-2 gap-2"><Stat label="Finds an abscess (sensitivity)" value="94.6%" /><Stat label="No false pocket (specificity)" value="85.4%" /></div>
          <p className="text-xs text-muted-foreground">In children 89.9 and 79.9%. Scanning changed care for the better in 10.3% and for the worse in 0.7%.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. bite-planner ───────────── */
const BITE0: BiteIn = { by: 'dog', wound: 'tear', site: 'face', hours: 2, weak: false, infected: false, age: 5, kg: 18, allergy: false, tet: 'full', tetYears: 1, seen: true };
const BITES: { l: string; v: BiteIn }[] = [
  { l: 'Child, dog, cheek', v: BITE0 }, { l: 'Cat, knuckle', v: { ...BITE0, by: 'cat', wound: 'puncture', site: 'hand', hours: 3, age: 30, kg: 65, tetYears: 7 } },
  { l: 'Fist fight', v: { ...BITE0, by: 'human', site: 'hand', hours: 30, infected: true, age: 24, kg: 82, tetYears: 6 } }, { l: 'Bat at camp', v: { ...BITE0, by: 'wild', wound: 'puncture', site: 'other', hours: 9, age: 11, kg: 38, seen: false } },
];
const Card = ({ t, tone, children }: { t: string; tone: string; children: ReactNode }) => <div className="rounded-xl border-l-4 bg-muted/40 p-3 text-sm" style={{ borderLeftColor: tone }}><div className="font-semibold">{t}</div>{children}</div>;
function BitePlanner() {
  const [i, setI] = useState<BiteIn>(BITE0); const [on, setOn] = useState('Child, dog, cheek');
  const set = (p: Partial<BiteIn>) => { setI((x) => ({ ...x, ...p })); setOn(''); };
  const o = bitePlan(i);
  const at: Record<string, number> = i.site === 'hand' ? { handB: 1 } : { forearmB: 1 };
  return (
    <Frame id="bite-planner" title="Bite planner" sub="Whose tooth, where, how deep, how long ago. Six answers at once." src={['bi-bites23', 'bi-bites14', 'bi-closure18', 'bi-human', 'bi-idsa14', 'bi-vandy26']}>
      <Presets items={BITES} on={on} onPick={(v, l) => { setI(v); setOn(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Bitten by" value={i.by} onChange={(by) => set({ by })} options={[{ v: 'dog', l: 'Dog' }, { v: 'cat', l: 'Cat' }, { v: 'human', l: 'Person' }, { v: 'wild', l: 'Bat, raccoon, fox' }]} />
          <Segmented label="Wound" value={i.wound} onChange={(wound) => set({ wound })} options={[{ v: 'scrape', l: 'Scrape' }, { v: 'puncture', l: 'Puncture' }, { v: 'tear', l: 'Tear' }, { v: 'crush', l: 'Crushed' }]} />
          <Segmented label="Where" value={i.site} onChange={(site) => set({ site })} options={[{ v: 'face', l: 'Face' }, { v: 'hand', l: 'Hand' }, { v: 'other', l: 'Elsewhere' }]} />
          <Slider label="Hours since the bite" value={i.hours} min={0} max={72} unit=" h" onChange={(v) => set({ hours: v })} />
          <div className="grid grid-cols-2 gap-3"><Slider label="Age" value={i.age} min={0} max={90} unit=" y" onChange={(v) => set({ age: v })} /><Slider label="Weight" value={i.kg} min={5} max={130} unit=" kg" onChange={(v) => set({ kg: v })} /></div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Already infected" on={i.infected} onChange={(v) => set({ infected: v })} />
            <Toggle label="No spleen, liver disease or weak immunity" on={i.weak} onChange={(v) => set({ weak: v })} />
            <Toggle label="Severe penicillin allergy" on={i.allergy} onChange={(v) => set({ allergy: v })} />
            {(i.by === 'dog' || i.by === 'cat') && <Toggle label="Animal known, well, can be watched" on={i.seen} onChange={(v) => set({ seen: v })} />}
          </div>
          <Segmented label="Tetanus doses in life" value={i.tet} onChange={(tet) => set({ tet })} options={[{ v: 'full', l: '3 or more' }, { v: 'under3', l: 'Under 3 or unknown' }]} />
          {i.tet === 'full' && <Slider label="Last tetanus dose" value={i.tetYears} min={0} max={30} unit=" years ago" onChange={(v) => set({ tetYears: v })} />}
        </div>
        <div className="min-w-0 space-y-2.5" aria-live="polite">
          <ToneBar />
          {i.site === 'face' ? <FaceMap title="Bite on the face" marks={{ cheek: 0.9 }} className="mx-auto max-w-[150px]" /> : <BodyMap title={`Bite on the ${i.site === 'hand' ? 'hand' : 'forearm'}`} marks={at} views={['back']} age={i.age < 2 ? 'infant' : i.age < 13 ? 'child' : 'adult'} className="max-w-[120px]" />}
          <Card t="1. Clean" tone={BLUE}>Numb it, wash with plenty of tap water or saline under pressure, look for a tooth, move every joint. Fresh bite: no swab.</Card>
          <Card t="2. Close?" tone={o.closeOk ? GREEN : AMBER}>{o.close}</Card>
          <Card t={`3. Antibiotic: ${o.abx === 'none' ? 'not needed' : o.abx === 'prevent' ? 'yes, to prevent' : 'yes, to treat'}`} tone={o.abx === 'none' ? GREEN : o.abx === 'prevent' ? AMBER : RED}>
            {o.line ? <><div className="font-bold">{o.line.drug}, {o.line.dose}, {o.days}</div>{o.line.note && <div className="text-xs text-muted-foreground">{o.line.note}</div>}</> : 'Shallow or low-risk dog bite in a healthy person: washing is the treatment.'}
            {o.abxWhy.length > 0 && <div className="text-xs text-muted-foreground">Reasons: {o.abxWhy.join('; ')}.</div>}
          </Card>
          <Card t="4. Tetanus" tone={BLUE}>{o.tetanus}</Card>
          <Card t="5. Rabies" tone={i.by === 'wild' ? RED : BLUE}>{o.rabies}</Card>
          {o.extra.length > 0 && <Card t="6. Do not miss" tone={RED}><Bullets items={o.extra} /></Card>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. em-expander ───────────── */
type EmStyle = 'plain' | 'clear' | 'bull';
function EmExpander() {
  const T = clampTone(useProgress((s) => s.tone));
  const [tab, setTab] = useState<'rash' | 'tick'>('rash');
  const [bite, setBite] = useState(12); const [lag, setLag] = useState(7); const [speed, setSpeed] = useState<keyof typeof EM_SPEED>('usual'); const [style, setStyle] = useState<EmStyle>('plain'); const [age, setAge] = useState(9); const [kg, setKg] = useState(30);
  const [t, setT] = useState<TickIn>({ tick: 'ixodes', endemic: true, attached: 48, removed: 24, kg: 30 });
  const rd = bite - lag; const cm = rd > 0 ? emDiameter(rd, EM_SPEED[speed]) : 0; const r = Math.max(cm > 0 ? 2 : 0, (cm * 10 * 0.8) / 2);
  const col = lesionColor(T, 'red', 0.62); const p = tickPlan(t);
  const dose = isAdult(age) ? 'Doxycycline 100 mg twice a day for 10 days' : `Doxycycline ${doxyMg(kg)} mg twice a day for 10 days`;
  const pts = Array.from({ length: 31 }, (_, d): [number, number] => [d, d > lag ? emDiameter(d - lag, EM_SPEED[speed]) : 0]);
  return (
    <Frame id="em-expander" title="Erythema migrans: watch it grow" sub="Move the days since the bite. Then try the other tab: a tick that just came off." src={['bi-emphoto', 'bi-emreview', 'bi-cdclyme', 'bi-lymesero', 'bi-lyme20']}>
      <Segmented value={tab} onChange={setTab} options={[{ v: 'rash', l: 'A patch has come' }, { v: 'tick', l: 'Only a tick bite' }]} label="What do you see?" />
      {tab === 'rash' ? (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-3">
            <Slider label="Days since the bite" value={bite} min={0} max={30} onChange={setBite} />
            <Slider label="First seen on day" value={lag} min={3} max={25} onChange={setLag} hint="3 to 30 days after the bite, mean 7" />
            <Segmented label="Speed" value={speed} onChange={setSpeed} options={[{ v: 'slow', l: 'Slow' }, { v: 'usual', l: 'Median' }, { v: 'fast', l: 'Fast' }]} />
            <Segmented label="Look" value={style} onChange={setStyle} options={[{ v: 'plain', l: 'Even color' }, { v: 'clear', l: 'Clear center' }, { v: 'bull', l: 'Bull\'s eye' }]} />
            <p className="text-sm">{style === 'plain' ? 'The usual American form.' : style === 'clear' ? 'Central clearing: 19% in US endemic areas, 79% in Europe.' : 'The poster picture: 2 of 35 (6%) in a series from Maryland and Delaware.'}</p>
            <Plot x={[0, 30]} y={[0, 30]} h={170} xLabel="days since the bite" yLabel="width, cm" xTicks={[0, 5, 10, 15, 20, 25, 30]} yTicks={[0, 5, 10, 20, 30]} title="Width of the patch over time">
              {(sx, sy) => <><line x1={sx(0)} x2={sx(30)} y1={sy(5)} y2={sy(5)} stroke={AMBER} strokeDasharray="4 3" /><path d={pathOf(pts, sx, sy)} fill="none" stroke={RED} strokeWidth={2.4} /><circle cx={sx(bite)} cy={sy(cm)} r={4.5} fill={RED} /></>}
            </Plot>
            <p className="text-xs text-muted-foreground">A straight line through one published point: median 9 cm (middle half 7 to 15 cm) at 5.5 days.</p>
          </div>
          <div className="min-w-0 space-y-3">
            <ToneBar />
            <SkinPatch title={`Erythema migrans ${cm} cm wide on day ${bite}`} lesions={[]} w={240} h={190} mm={300}>
              <defs><filter id="bi-em"><feGaussianBlur stdDeviation="1.6" /></filter></defs>
              {r > 0 && style === 'plain' && <path d={blob(120, 90, r, 0.1, 4, 1.12)} fill={col} opacity={0.9} filter="url(#bi-em)" />}
              {r > 0 && style !== 'plain' && <path d={blob(120, 90, r * 0.82, 0.1, 4, 1.12)} fill={col} fillOpacity={0.18} stroke={col} strokeWidth={r * 0.34} filter="url(#bi-em)" />}
              {r > 0 && style === 'bull' && <path d={blob(120, 90, r * 0.26, 0.15, 6, 1.1)} fill={col} filter="url(#bi-em)" />}
              <circle cx={120} cy={90} r={1.3} fill="#3d0f12" />
            </SkinPatch>
            <div className="grid grid-cols-3 gap-2"><Stat label="Width now" value={`${cm} cm`} /><Stat label="Blood test positive now" value="25%" /><Stat label="Weeks later" value="55%" /></div>
            <Verdict tone={cm >= 5 ? 'warn' : 'info'} title={rd <= 0 ? 'Nothing yet: watch the site for 30 days' : cm < 5 ? 'Under 5 cm: could still be a bite reaction' : 'Typical: treat today, send no test'}>
              {rd <= 0 ? 'The germ needs days to spread in the skin.' : cm < 5 ? 'Draw the edge and look again in 1 to 2 days. A reaction to saliva comes within a day or two, itches and shrinks.' : <><p className="font-semibold">{dose}</p><p>Or amoxicillin {isAdult(age) ? 500 : amoxLymeMg(kg)} mg 3 times a day for 14 days. A negative blood test would not change this.</p></>}
              {T > 3 && cm > 0 && <p className="mt-1">On this tone it reads as a violet or brown shadow. Feel for warmth, light it from the side, ask how fast it grew.</p>}
            </Verdict>
            <div className="grid grid-cols-2 gap-3"><Slider label="Age" value={age} min={1} max={85} unit=" y" onChange={setAge} /><Slider label="Weight" value={kg} min={8} max={120} unit=" kg" onChange={setKg} /></div>
          </div>
        </div>
      ) : (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <Segmented label="Tick" value={t.tick} onChange={(tick) => setT({ ...t, tick })} options={[{ v: 'ixodes', l: 'Blacklegged (Ixodes)' }, { v: 'other', l: 'Lone star, dog tick' }, { v: 'unknown', l: 'Not known' }]} />
            <Toggle label="Highly endemic area" hint="Northeast, mid-Atlantic, upper Midwest. Not Florida." on={t.endemic} onChange={(v) => setT({ ...t, endemic: v })} />
            <Slider label="Attached for" value={t.attached} min={1} max={120} unit=" h" onChange={(v) => setT({ ...t, attached: v })} />
            <Slider label="Removed" value={t.removed} min={0} max={120} unit=" h ago" onChange={(v) => setT({ ...t, removed: v })} />
            <Slider label="Weight" value={t.kg} min={5} max={120} unit=" kg" onChange={(v) => setT({ ...t, kg: v })} />
          </div>
          <Verdict tone={p.give ? 'warn' : 'ok'} title={p.give ? `One dose of doxycycline: ${p.mg} mg` : 'No drug: watch the site for 30 days'}>
            {p.give ? <p>4.4 mg/kg, 200 mg at most. All conditions are met: Ixodes, endemic area, 36 hours or more attached, within 72 hours of removal.</p> : <Bullets items={p.no.map((x) => `Because ${x}.`)} />}
            <p className="mt-1">No test of the tick or the person. Fever or a growing patch: come back the same day. No drug prevents spotted fever.</p>
          </Verdict>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 8. rmsf-clock ───────────── */
const RDAY = ['', 'Fever, headache, belly pain. No rash. It looks like any summer virus.', 'Still no rash in most. Calves hurt, he vomits.', 'First pink macules at wrists and ankles. Under half have a rash by now.', 'Macules on wrists, ankles and forearms, moving toward the trunk; they pale on pressure.', 'Palms and soles join in. The first dots no longer pale: petechiae.', 'Petechiae on many sites. Vessels leak: low sodium, swelling, low pressure.', 'Confusion, breathing trouble, kidney injury may follow.', 'Necrosis of fingers, toes or ears; shock.', 'Second week: organ failure.'];
function RmsfClock() {
  const [day, setDay] = useState(4); const [start, setStart] = useState(4); const [kg, setKg] = useState(20);
  const risk = rmsfRisk(start); const late = day >= 5; const n = day < 2.5 ? 0 : Math.round(8 + (day - 2) * 9);
  const les: Lesion[] = spots(n, 88, 2.4, 4.4, { k: 'macule', hue: 'red', s: 0.55, irr: 0.2 }, 4).flatMap((l, j) => (late && j % 3 !== 0 ? [l, { ...l, k: 'purpura' as const, hue: 'violet' as const, r: Math.min(3.6, l.r * (0.4 + (day - 5) * 0.12)), s: 0.9 }] : [l]));
  return (
    <Frame id="rmsf-clock" title="Rocky Mountain spotted fever: the clock" sub="Slide the day of illness, then slide the day doxycycline starts." src={['bi-tickmmwr', 'bi-arizona', 'bi-cdcrmsf']}>
      <ToneBar />
      <div className="mt-3"><Slider label="Day of illness (day 1 is the first day of fever)" value={day} min={1} max={9} onChange={setDay} accent={day <= 5 ? undefined : RED} /></div>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Verdict tone={day <= 5 ? 'warn' : 'stop'} title={`Day ${day}`}>{RDAY[day]}</Verdict>
          <BodyMap title={`Rash of spotted fever on day ${day}: from wrists and ankles inward`} marks={rmsfMarks(day)} age="child" hue={late ? 'violet' : 'red'} />
          <p className="text-center text-xs text-muted-foreground">From the wrists and ankles inward, then palms and soles.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <SkinPatch title={`Skin of the wrist on day ${day}`} lesions={les} mm={100} />
          <p className="text-sm">{day < 3 ? 'Nothing to see yet. Treat on fever, headache, season and place.' : late ? 'The violet dots stay under glass: blood has left the vessels. This is late.' : 'Macules of 1 to 5 mm that vanish under glass. On dark skin use side light and look at palms and soles.'}</p>
          <div className="grid grid-cols-2 gap-2"><Stat label="Platelets /µL (drawn)" value={`${rmsfPlatelets(day)},000`} tone={rmsfPlatelets(day) < 150 ? RED : undefined} /><Stat label="Sodium mmol/L (drawn)" value={rmsfSodium(day)} tone={rmsfSodium(day) < 135 ? RED : undefined} /></div>
          <p className="text-xs text-muted-foreground">Counted in Arizona: platelets under 130,000 in 93% of deaths and 21% of survivors.</p>
        </div>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <Slider label="Doxycycline starts on day" value={start} min={1} max={9} onChange={setStart} />
        <Plot x={[0.4, 9.6]} y={[0, 60]} h={190} xLabel="day of illness doxycycline started" yLabel="died, %" xTicks={[1, 2, 3, 4, 5, 6, 7, 8, 9]} yTicks={[0, 20, 40, 60]} title="Deaths by the day doxycycline started, Arizona 2002 to 2011">
          {(sx, sy) => <>{RMSF_DEATHS.map(([d, m], k) => { const v = (100 * d) / m; return <g key={k}><rect x={sx(k + 1) - 11} width={22} y={sy(Math.max(v, 0.8))} height={sy(0) - sy(Math.max(v, 0.8))} rx={2} fill={v > 0 ? RED : GREEN} opacity={k + 1 === start ? 1 : 0.45} /><text x={sx(k + 1)} y={sy(Math.max(v, 0.8)) - 4} textAnchor="middle" fontSize={9} className="fill-current">{d}/{m}</text></g>; })}</>}
        </Plot>
        <Verdict tone={start <= 5 ? 'ok' : 'stop'} title={start <= 5 ? 'Days 1 to 5: nobody of 41 died' : `Day ${start}: ${risk.deaths} of ${risk.n} died (${risk.pct}%)`}>{start <= 5 ? 'Start on suspicion. The first blood test is usually negative, so it cannot decide.' : 'Small groups, but the step after day 5 has shown up in every series. Start at once even now.'}</Verdict>
        <div className="mt-3 grid gap-3 sm:grid-cols-2"><Slider label="Weight" value={kg} min={5} max={100} unit=" kg" onChange={setKg} hint="Under 45 kg: 2.2 mg/kg per dose. From 45 kg: 100 mg." /><Stat label="Doxycycline, twice a day, by mouth or IV" value={`${doxyMg(kg)} mg`} tone={GREEN} /></div>
        <p className="mt-2 text-sm">Until 3 days after the fever ends, at least 5 to 7 days in all. Any age: short courses do not stain teeth.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 9. treponeme-stages ───────────── */
const STAGE: Record<SyphStage, { l: string; skin: string; do: string; marks: Record<string, number>; hue: 'red' | 'brown' | 'violet'; les: Lesion[]; mm: number }> = {
  incubation: { l: 'Incubation', skin: 'Nothing to see. The chancre comes 10 to 90 days after contact, on average at 3 weeks.', do: 'Known contact in the last 90 days: treat now, whatever the blood says.', marks: {}, hue: 'red', les: [], mm: 60 },
  primary: { l: 'Primary: chancre', skin: 'One firm, clean, painless ulcer with a rolled edge, and firm painless nodes. On genitals, lip, anus or finger.', do: 'RPR reactive in only 49 to 76%, treponemal test in 95%. Typical ulcer: treat now, repeat the blood in 2 to 4 weeks.', marks: { groin: 1 }, hue: 'red', les: [{ k: 'nodule', x: 120, y: 70, r: 40, hue: 'red', s: 0.45, seed: 3 }, { k: 'erosion', x: 120, y: 70, r: 25, irr: 0.06, seed: 5 }], mm: 30 },
  gap: { l: 'Between', skin: 'The chancre heals alone after 3 to 6 weeks. He thinks it is over.', do: 'Both tests are positive now. This is the easy moment to find it.', marks: {}, hue: 'red', les: [{ k: 'macule', x: 120, y: 70, r: 22, hue: 'brown', s: 0.4, soft: true, seed: 5 }], mm: 30 },
  secondary: { l: 'Secondary', skin: 'Even copper to violet papules with a thin collar of scale on trunk, palms and soles; mucous patches, moist pale plaques in folds, moth-eaten hair, nodes everywhere.', do: 'RPR 91 to 100%, treponemal 100%. Ask about eyes, ears, headache. HIV test.', marks: { palm: 1, sole: 1, chest: 0.6, abdomen: 0.6, upperBack: 0.65, lowerBack: 0.6, armF: 0.45, armB: 0.45, forearmF: 0.5, forearmB: 0.5, thighF: 0.4, thighB: 0.4, chin: 0.5, scalpB: 0.35, groin: 0.6 }, hue: 'brown', les: spots(20, 14, 5, 9, { k: 'plaque', hue: 'orange', s: 0.62, irr: 0.12, scale: 'collarette' }, 5), mm: 80 },
  latent: { l: 'Latent', skin: 'No signs. The spots may come back in the first year, which counts as early latent.', do: 'Under 1 year: one injection. Later or unknown: one a week for 3 weeks.', marks: {}, hue: 'red', les: [], mm: 80 },
  tertiary: { l: 'Late', skin: 'In up to a third of the untreated, years later: a gumma, a painless lump that breaks down; aorta and brain.', do: 'RPR may have faded; the treponemal test finds it. Look at the spinal fluid if nerves are involved.', marks: { shin: 0.8, forehead: 0.4 }, hue: 'violet', les: [{ k: 'plaque', x: 110, y: 72, r: 46, hue: 'violet', s: 0.55, irr: 0.3, seed: 4, aspect: 1.2 }, { k: 'ulcer', x: 112, y: 72, r: 24, irr: 0.2, seed: 6, hue: 'violet' }], mm: 80 },
};
function TreponemeStages() {
  const [w, setW] = useState(12); const [tx, setTx] = useState(false); const [at, setAt] = useState(14);
  const treat = tx ? at : -1; const treated = tx && w > at; const st = syphStage(w); const S = STAGE[st];
  const pts = Array.from({ length: 101 }, (_, i): [number, number] => [i, rprSteps(i, treat)]); const tp = Array.from({ length: 101 }, (_, i): [number, number] => [i, treponemal(i) * 9]);
  const now = rprSteps(w, treat); const fall = treated ? rprSteps(at) - now : 0; const early = tx && at < 3.5;
  return (
    <Frame id="treponeme-stages" title="Syphilis week by week" sub="Skin above, blood below. Give penicillin and watch which line falls." src={['bi-syph20', 'bi-syph12', 'bi-syphskin', 'bi-syphlab', 'bi-syphcdc']}>
      <ToneBar />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Weeks since contact" value={w} min={0} max={100} onChange={setW} hint="Stages overlap in life; this is one common course." />
          <Presets items={[{ l: 'Chancre', v: 5 }, { l: 'Palms and soles', v: 14 }, { l: 'Silent', v: 40 }, { l: 'Late', v: 90 }]} onPick={(v) => { setW(v); setTx(false); }} />
          {treated ? <Verdict tone="ok" title="After penicillin: no lesions">The spots fade over days to weeks and may leave dark or pale marks.</Verdict> : <Verdict tone={st === 'incubation' || st === 'gap' || st === 'latent' ? 'info' : 'warn'} title={S.l}><p>{S.skin}</p><p className="mt-1"><b>Do:</b> {S.do}</p></Verdict>}
          <BodyMap title={`${treated ? 'Healed' : S.l}: where the skin shows it`} marks={treated ? {} : S.marks} hue={S.hue} className="max-w-[260px]" />
        </div>
        <div className="min-w-0 space-y-3">
          <SkinPatch title={treated ? 'Healed skin' : `${S.l}: close-up`} lesions={treated ? [] : S.les} mm={S.mm} site={st === 'secondary' && !treated ? 'palm' : 'skin'} />
          <Plot x={[0, 100]} y={[0, 9]} xLabel="weeks since contact" yLabel="RPR titer" xTicks={[0, 20, 40, 60, 80, 100]} yTicks={[]} title="RPR and treponemal test over time, drawn">
            {(sx, sy) => <>{[1, 3, 5, 7].map((k) => <g key={k}><line x1={sx(0)} x2={sx(100)} y1={sy(k)} y2={sy(k)} stroke="currentColor" strokeOpacity={0.12} /><text x={sx(0) - 3} y={sy(k) + 3} textAnchor="end" fontSize={9} className="fill-current text-muted-foreground">{titer(k)}</text></g>)}<path d={pathOf(tp, sx, sy)} fill="none" stroke={BLUE} strokeWidth={2} strokeDasharray="6 3" /><path d={pathOf(pts, sx, sy)} fill="none" stroke={RED} strokeWidth={2.5} />{tx && <><line x1={sx(at)} x2={sx(at)} y1={sy(0)} y2={sy(9)} stroke={GREEN} /><text x={sx(at) + 3} y={sy(0.4)} fontSize={9} fill={GREEN}>penicillin</text></>}<circle cx={sx(w)} cy={sy(now)} r={4.5} fill={RED} /><text x={sx(98)} y={sy(8.2)} textAnchor="end" fontSize={9} fill={BLUE}>treponemal: on or off, stays on</text></>}
          </Plot>
          <Toggle label="Give benzathine penicillin G" hint="2.4 million units IM; child 50,000 units/kg" on={tx} onChange={setTx} />
          {tx && <Slider label="Penicillin in week" value={at} min={1} max={90} onChange={setAt} />}
          <div className="grid grid-cols-2 gap-2"><Stat label="RPR now" value={titer(now)} /><Stat label="Treponemal now" value={treponemal(w) >= 0.5 ? 'positive' : 'negative'} /></div>
          {treated && <Verdict tone={fall >= 2 ? 'ok' : 'info'} title={early ? 'Treated before the blood turned' : `Down ${fall.toFixed(1)} dilution steps`}>{early ? 'With treatment this early the tests may never turn positive. The drawing cannot show that well; in life compare serum at 6 and 12 months.' : fall >= 2 ? 'Two steps are fourfold, for example 1:64 to 1:16: a good response.' : 'Two steps (fourfold) within 12 months is the goal. Same test, same lab.'}</Verdict>}
          <p className="text-xs text-muted-foreground">Curves are drawn from the usual course. A treponemal test stays positive for life and says nothing about activity.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. ulcer-travel ───────────── */
const UCLUES: { g: string; items: { id: string; label: string }[] }[] = [
  { g: 'Where', items: [{ id: 'americas', label: 'Mexico to South America' }, { id: 'mideast', label: 'Middle East, North Africa' }, { id: 'africa', label: 'West or Central Africa' }, { id: 'asia', label: 'South or Southeast Asia' }, { id: 'australia', label: 'Southeast Australia' }] },
  { g: 'What touched the skin', items: [{ id: 'fish', label: 'Fish tank, fish bone' }, { id: 'thorn', label: 'Rose thorn, moss, wood' }, { id: 'sandfly', label: 'Evening bites, sand flies' }, { id: 'swamp', label: 'Slow or standing water' }, { id: 'cat', label: 'Cat scratch' }, { id: 'tick', label: 'Tick' }, { id: 'rabbit', label: 'Skinned a rabbit' }, { id: 'armadillo', label: 'Armadillo' }, { id: 'hides', label: 'Hides, livestock' }, { id: 'sex', label: 'New sexual contact' }, { id: 'tbhx', label: 'Tuberculosis, past or at home' }] },
  { g: 'What it looks like', items: [{ id: 'raised', label: 'Raised rim, like a volcano' }, { id: 'undermined', label: 'Probe slides under the edge' }, { id: 'indurated', label: 'Firm, clean base' }, { id: 'eschar', label: 'Black scab' }, { id: 'nodule', label: 'Nodule or warty plaque' }, { id: 'line', label: 'Nodules in a line' }, { id: 'node', label: 'Big tender node' }, { id: 'numb', label: 'No feeling in it' }, { id: 'hand', label: 'On hand or finger' }] },
  { g: 'Pain and time', items: [{ id: 'nopain', label: 'Painless' }, { id: 'pain', label: 'Painful' }, { id: 'days', label: 'Days' }, { id: 'weeks', label: 'Weeks' }, { id: 'months', label: 'Months' }] },
];
const CLUE_L = Object.fromEntries(UCLUES.flatMap((g) => g.items.map((x) => [x.id, x.label])));
const nod = (n: number): Lesion[] => line(n, 70, 100, 214, 30, { k: 'nodule', r: 9, hue: 'violet', s: 0.6, seed: 5 });
const ULOOK: Record<UlcerId, Lesion[]> = {
  leish: [{ k: 'nodule', x: 120, y: 70, r: 42, hue: 'red', s: 0.6, seed: 4 }, { k: 'ulcer', x: 120, y: 70, r: 25, irr: 0.12, seed: 6, hue: 'brown' }],
  marinum: [{ k: 'plaque', x: 66, y: 104, r: 21, hue: 'violet', s: 0.6, irr: 0.3, seed: 8, scale: 'keratotic' }, ...nod(4).slice(1)],
  buruli: [{ k: 'macule', x: 120, y: 70, r: 56, hue: 'violet', s: 0.4, soft: true, seed: 3, aspect: 1.3 }, { k: 'ulcer', x: 120, y: 70, r: 38, irr: 0.35, seed: 9, aspect: 1.35, hue: 'black', s: 0.35 }],
  sporo: [{ k: 'ulcer', x: 66, y: 102, r: 14, irr: 0.25, seed: 4 }, ...nod(5).slice(1)],
  tb: [{ k: 'plaque', x: 118, y: 70, r: 50, hue: 'orange', s: 0.7, irr: 0.45, seed: 11, aspect: 1.3, scale: 'fine' }, { k: 'atrophy', x: 112, y: 72, r: 18, irr: 0.4, seed: 3 }],
  syph: [{ k: 'nodule', x: 120, y: 70, r: 36, hue: 'red', s: 0.45, seed: 3 }, { k: 'erosion', x: 120, y: 70, r: 23, irr: 0.06, seed: 5 }],
  leprosy: [{ k: 'macule', x: 120, y: 70, r: 50, hue: 'pale', s: 0.85, irr: 0.15, seed: 6, aspect: 1.25 }, { k: 'ring', x: 120, y: 70, r: 52, hue: 'orange', s: 0.45, irr: 0.15, seed: 6, aspect: 1.25 }],
  anthrax: [{ k: 'macule', x: 120, y: 70, r: 62, hue: 'red', s: 0.4, soft: true, seed: 3 }, ...cluster(9, 6, 120, 70, 36, 3, 5).map((p): Lesion => ({ k: 'vesicle', x: p.x, y: p.y, r: p.r })), { k: 'crust', x: 120, y: 70, r: 25, hue: 'black', s: 0.95, irr: 0.2, seed: 5 }],
  tularemia: [{ k: 'ulcer', x: 76, y: 92, r: 18, irr: 0.25, seed: 4, flare: 0.6 }, { k: 'nodule', x: 188, y: 40, r: 26, hue: 'red', s: 0.4, seed: 7, soft: true }],
  catscratch: [{ k: 'papule', x: 60, y: 104, r: 7, hue: 'red', seed: 3 }, { k: 'excoriation', x: 78, y: 96, r: 26, rot: -30 }, { k: 'nodule', x: 184, y: 44, r: 28, hue: 'red', s: 0.4, seed: 7, soft: true }],
};
function UlcerTravel() {
  const [on, setOn] = useState<string[]>(['americas', 'raised', 'nopain', 'weeks']);
  const R = rankUlcer(on); const none = R[0].score === 0; const top = R[0]; const u = ULCERS[top.id]; const max = Math.max(1, top.score);
  return (
    <Frame id="ulcer-travel" title="The sore that will not heal" sub="Tap the story and the look. The list ranks itself and says how to prove it." src={['bi-leish', 'bi-marinum', 'bi-buruli', 'bi-skintb', 'bi-hrsa25', 'bi-tular', 'bi-anthrax', 'bi-catscr']}>
      <Presets items={[{ l: 'Student back from Peru', v: ['americas', 'raised', 'nopain', 'weeks'] }, { l: 'Aquarium keeper', v: ['fish', 'line', 'nodule', 'hand', 'weeks'] }, { l: 'Child from Ghana', v: ['africa', 'swamp', 'undermined', 'nopain', 'months'] }, { l: 'Rose gardener', v: ['thorn', 'line', 'weeks'] }, { l: 'Florida, no feeling', v: ['numb', 'armadillo', 'months'] }]} onPick={(v) => setOn(v)} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">{UCLUES.map((g) => <Chips key={g.g} label={g.g} items={g.items} on={on} flip={(id) => setOn(flipIn(on, id))} />)}{on.length > 0 && <button type="button" onClick={() => setOn([])} className="rounded-xl border px-3 py-1.5 text-sm hover:border-primary">Clear all</button>}</div>
        <div className="min-w-0 space-y-3">
          <ToneBar />
          {none ? <Verdict tone="info" title="Tap a clue to start">Any sore that stays over 3 weeks needs a biopsy for histology and cultures (bacteria, fungi, mycobacteria). Skin cancer and pyoderma gangrenosum sit on the same list.</Verdict> : <>
            <SkinPatch title={`${u.name}, close-up`} lesions={ULOOK[top.id]} mm={top.id === 'buruli' || top.id === 'leprosy' ? 100 : 60} />
            <Verdict tone="warn" title={u.name}><p>{u.look}</p><p className="mt-1"><b>Prove it:</b> {u.test}</p><p className="mt-1"><b>Treat:</b> {u.treat}</p></Verdict>
            <div className="space-y-1.5" aria-live="polite">{R.filter((x) => x.score > 0).slice(0, 4).map((x) => <div key={x.id} className="text-sm"><div className="flex justify-between"><span className={cn(x.id === top.id && 'font-semibold')}>{x.name}</span><span className="tabular-nums text-muted-foreground">{x.score}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${Math.round((100 * x.score) / max)}%`, background: x.id === top.id ? VIOLET : 'hsl(220 9% 60%)' }} /></div>{x.hits.length > 0 && <div className="text-xs text-muted-foreground">{x.hits.map((h) => CLUE_L[h] ?? h).join(', ')}</div>}</div>)}</div>
            <p className="text-xs text-muted-foreground">Points are teaching weights, not a validated score. In every sore over 3 weeks think of skin cancer too, and biopsy.</p></>}
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_BI: Record<string, () => ReactElement> = {
  'ssss-lab': () => <SsssLab />,
  'impetigo-care': () => <ImpetigoCare />,
  'follicle-finder': () => <FollicleFinder />,
  'cellulitis-engine': () => <CellulitisEngine />,
  'pocus-skin': () => <PocusSkin />,
  'bite-planner': () => <BitePlanner />,
  'em-expander': () => <EmExpander />,
  'rmsf-clock': () => <RmsfClock />,
  'treponeme-stages': () => <TreponemeStages />,
  'ulcer-travel': () => <UlcerTravel />,
};
