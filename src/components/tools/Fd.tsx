/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BodyMap } from '@/components/skin/BodyMap';
import { SkinPatch, ToneBar, line, type Lesion, type LesionKind } from '@/components/skin/Patch';
import { SkinSection, LAYER_NAME, type LayerId, type SectionProps } from '@/components/skin/Section';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { REGION_NAME, type Age } from '@/lib/body';
import { TONES, clampTone, cluster, lesionColor, mix, rng, scatter, type Hue } from '@/lib/skin';
import { useProgress } from '@/store/progress';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Sorter, type SortItem } from './Kit';
import {
  AGE_BANDS, ATLAS, STAGE_TEXT, afterTest, agedEpidermis, cellAt, clamp, fieldWidth, handShare, magnification, nameLesion, ninesPercent, paintedPercent, punchVolume, rankAtlas, sentence, turnoversIn,
  type AgeBand, type AtlasAge, type LesionIn,
} from '@/lib/clinical/fd';

/* ───────────── shared bits ───────────── */

function Chips<T extends string>({ label, items, value, onPick }: { label: string; items: { v: T; l: string }[]; value?: T; onPick: (v: T) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs" role="group" aria-label={label}>
      <span className="text-muted-foreground">{label}</span>
      {items.map((p) => (
        <button key={p.v} type="button" aria-pressed={value === p.v} onClick={() => onPick(p.v)}
          className={cn('rounded-full border px-2.5 py-1 font-medium transition hover:border-primary', value === p.v && 'border-primary bg-primary/10')}>{p.l}</button>
      ))}
    </div>
  );
}
function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span><span className="min-w-0">{children}</span>
    </div>
  );
}
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
/** Shuffle a copy with a seed. */
function shuffle<T>(a: T[], seed: number) {
  const R = rng(seed); const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/* ───────────── 1. layer-explorer ───────────── */

const SITES = [
  { v: 'back', l: 'Back', p: { corneum: 1, epidermis: 1, rete: 1 }, hair: true, sweat: true, say: 'Ordinary hair-bearing skin. Average epidermis over all sites: about 100 μm, the thickness of a sheet of paper.' },
  { v: 'lid', l: 'Eyelid', p: { corneum: 0.4, epidermis: 0.6, rete: 0.4 }, hair: true, sweat: false, say: 'Among the thinnest skin of the body, with loose dermis and almost no fat. It swells early and lets drugs through, so weak steroids are enough.' },
  { v: 'palm', l: 'Palm or sole', p: { corneum: 4, epidermis: 2, rete: 2 }, hair: false, sweat: true, say: 'The corneum is most of the thickness (sole epidermis about 600 μm). No hair and no sebaceous glands. Blisters stay tense and scale is thick.' },
  { v: 'preterm', l: 'Preterm baby', p: { corneum: 0.2, epidermis: 0.5, rete: 0.2 }, hair: false, sweat: false, say: 'Hardly any corneum before 34 weeks: water and heat leave, drugs and antiseptics enter. The barrier catches up over the first 2 to 3 weeks after birth.' },
  { v: 'old', l: 'Age 80', p: { corneum: 1, epidermis: Number(agedEpidermis(80).toFixed(2)), rete: 0.3 }, hair: true, sweat: true, say: 'Epidermis about a third thinner than at 20 and a flat junction, so a light knock shears the skin. Fewer melanocytes: 8 to 20% lost each decade.' },
];
type Overlay = Pick<SectionProps, 'corneum' | 'parakeratosis' | 'spongiosis' | 'split' | 'splitSize' | 'fill' | 'infiltrate' | 'dilated' | 'melanin' | 'rete' | 'epidermis'>;
const LAYERS: Record<LayerId, { what: string; key: string; show: string; put: Overlay; sick: [string, string][] }> = {
  corneum: { what: '20 to 30 layers of dead, flat cells in a lipid mortar of about 50% ceramides, 25% cholesterol and 15% free fatty acids. Surface pH 4.5 to 5.5.', key: 'Keratin, filaggrin, ceramides, corneodesmosomes', show: 'Ichthyosis: cells are not shed', put: { corneum: 3.6 }, sick: [['ichthyosis', 'ichthyosis'], ['tinea', 'tinea, which lives only here'], ['tinea', 'pityriasis versicolor yeast']] },
  granular: { what: '3 to 5 layers. Cells empty lipid between themselves and lose the nucleus. Tight junctions make the second seal.', key: 'Profilaggrin, loricrin, lamellar bodies, desmoglein 1', show: 'Bullous impetigo: toxin cuts desmoglein 1', put: { split: 'subcorneal', fill: 'neutrophils', splitSize: 0.8 }, sick: [['impetigo-ssss', 'impetigo and scalded skin'], ['pemphigus', 'pemphigus foliaceus']] },
  spinous: { what: '8 to 10 layers held by desmosomes, the spines of the name. Langerhans cells sit here and carry antigen to the lymph node.', key: 'Keratins 1 and 10, desmoglein 1 and 3, Langerhans cells', show: 'Eczema: water between the cells', put: { spongiosis: 0.9, infiltrate: 'perivascular', dilated: true }, sick: [['atopic-dermatitis', 'eczema'], ['psoriasis', 'psoriasis'], ['warts-molluscum', 'warts and molluscum']] },
  basal: { what: 'One layer of dividing cells. A melanocyte sits between them and feeds about 40 keratinocytes. Merkel cells sense light touch.', key: 'Keratins 5 and 14, integrin α6β4, melanocytes', show: 'Vitiligo: the melanocytes are gone', put: { melanin: 0 }, sick: [['vitiligo', 'vitiligo'], ['bcc', 'basal cell carcinoma'], ['epidermolysis-bullosa', 'epidermolysis bullosa simplex'], ['pemphigus', 'pemphigus vulgaris, just above']] },
  papillary: { what: 'Loose fine collagen with the capillary loops that make erythema, the itch nerves and touch corpuscles.', key: 'Type VII collagen fibrils, capillary loops, mast cells', show: 'Bullous pemphigoid: the roof lifts off here', put: { split: 'junction', splitSize: 0.9, infiltrate: 'perivascular' }, sick: [['pemphigoid', 'pemphigoid and dermatitis herpetiformis'], ['urticaria', 'urticaria'], ['photo', 'sun damage']] },
  reticular: { what: 'Thick bundles of type I collagen with elastin. It gives strength and holds the hair roots, sweat glands and larger vessels.', key: 'Type I and III collagen, elastin, hyaluronan', show: 'Granuloma: a deep lump, smooth on top', put: { infiltrate: 'nodular' }, sick: [['granulomas-nodosum', 'granuloma annulare and sarcoid'], ['scleroderma', 'morphea'], ['cellulitis', 'cellulitis']] },
  fat: { what: 'Fat lobules divided by fibrous walls that carry the vessels. Stores energy, cushions, insulates.', key: 'Septa, lobules, deep vessels', show: 'Erythema nodosum: inflamed walls between the lobules', put: { infiltrate: 'septal' }, sick: [['granulomas-nodosum', 'erythema nodosum'], ['cellulitis', 'cellulitis and fasciitis below it']] },
};
const SICK_FIX: Record<string, string> = { photo: 'light-rashes' };

function LayerExplorer() {
  const [site, setSite] = useState('back'); const S = SITES.find((s) => s.v === site) ?? SITES[0];
  const [v, setV] = useState({ corneum: 1, epidermis: 1, rete: 1, melanin: 1 });
  const [layer, setLayer] = useState<LayerId>('spinous'); const [sick, setSick] = useState(false);
  const L = LAYERS[layer];
  const pick = (id: string) => { const n = SITES.find((s) => s.v === id) ?? SITES[0]; setSite(n.v); setV((o) => ({ ...o, ...n.p })); };
  const um = Math.round(100 * v.epidermis * 0.82 + 18 * v.corneum);
  return (
    <Frame id="layer-explorer" title="Skin, layer by layer" sub="Tap a layer in the drawing. Change the site or the sliders, then put a disease in the layer." src={['fd-hist', 'fd-lintzeri', 'fd-xu', 'fd-lipids']}>
      <Chips label="Site" items={SITES.map((s) => ({ v: s.v, l: s.l }))} value={site} onPick={pick} />
      <ToneBar className="my-3" />
      <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0">
          <SkinSection title={`Skin in cross-section, ${LAYER_NAME[layer]} selected`} corneum={v.corneum} epidermis={v.epidermis} rete={v.rete} melanin={v.melanin} hair={S.hair} sweat={S.sweat} highlight={layer} onPick={setLayer} {...(sick ? L.put : {})} />
          <p className="mt-2 text-sm text-muted-foreground">{S.say}</p>
        </div>
        <div className="space-y-2">
          <Slider label="Corneum" value={v.corneum} min={0.2} max={4} step={0.1} unit="×" onChange={(x) => setV({ ...v, corneum: x })} />
          <Slider label="Living epidermis" value={v.epidermis} min={0.3} max={2.4} step={0.1} unit="×" onChange={(x) => setV({ ...v, epidermis: x })} hint={`Together about ${um} μm on this drawing's scale`} />
          <Slider label="Rete ridges" value={v.rete} min={0} max={2.4} step={0.1} unit="×" onChange={(x) => setV({ ...v, rete: x })} hint="Folds that lock epidermis and dermis together" />
          <Slider label="Melanin" value={v.melanin} min={0} max={2} step={0.1} unit="×" onChange={(x) => setV({ ...v, melanin: x })} hint="More pigment, same number of melanocytes" />
        </div>
      </div>
      <div className="mt-3 rounded-xl border p-3" aria-live="polite">
        <div className="text-base font-semibold first-letter:uppercase">{LAYER_NAME[layer]}</div>
        <Row k="What it is">{L.what}</Row>
        <Row k="Made of">{L.key}</Row>
        <Row k="Goes wrong in">{L.sick.map(([id, t], i) => <span key={t}>{i > 0 && ', '}<Go id={SICK_FIX[id] ?? id}>{t}</Go></span>)}</Row>
        <div className="mt-2"><Toggle label={L.show} on={sick} onChange={setSick} hint="Draw it in the section above" /></div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. keratinocyte-clock ───────────── */

function CellColumn({ day, total, name, thick, para }: { day: number; total: number; name: string; thick: number; para: boolean }) {
  const top = 40, base = 206; const H = (base - top) * thick; const y0 = base; const cornH = H * 0.24;
  const yOf = (h: number) => (h < 0.5 ? y0 - (h / 0.5) * (H - cornH) : y0 - (H - cornH) - ((h - 0.5) / 0.5) * cornH);
  const cyc = day % total; const c = cellAt(cyc, total); const label = STAGE_TEXT[c.stage].name;
  const live = [0.02, 0.1, 0.18, 0.26, 0.34, 0.42];
  return (
    <svg viewBox="0 0 170 236" className="h-auto w-full" role="img" aria-label={`${name}: marked cell in the ${label.toLowerCase()}`}>
      <title>{`${name}: marked cell in the ${label.toLowerCase()}`}</title>
      <rect x={10} y={y0} width={150} height={20} rx={3} fill="hsl(350 55% 82%)" />
      <text x={85} y={y0 + 14} textAnchor="middle" fontSize={9} fill="#5a2030">dermis</text>
      <path d={`M10,${y0} H160`} stroke="hsl(265 50% 50%)" strokeWidth={2} />
      {live.map((h, r) => Array.from({ length: 6 }, (_, k) => {
        const flat = Math.min(1, h / 0.42); const step = ((H - cornH) / 6) * 0.42;
        return <g key={`${r}-${k}`}><ellipse cx={22 + k * 25 + (r % 2) * 6} cy={yOf(h) - step} rx={9 + flat * 3} ry={Math.max(2.4, step * (1 - flat * 0.45))} fill={r === 5 ? 'hsl(318 38% 62%)' : 'hsl(335 55% 80%)'} stroke="hsl(330 35% 50%)" strokeWidth={0.6} /><ellipse cx={22 + k * 25 + (r % 2) * 6} cy={yOf(h) - step} rx={3} ry={2 - flat} fill="hsl(285 40% 35%)" /></g>;
      }))}
      {Array.from({ length: 5 }, (_, r) => { const y = y0 - (H - cornH) - (r + 0.5) * (cornH / 5); return <g key={r}><path d={`M12,${y} q18,-3 36,0 t36,0 t36,0 t38,0`} fill="none" stroke="hsl(24 45% 62%)" strokeWidth={2.4} opacity={0.85} />{para && [30, 66, 102, 138].map((x) => <ellipse key={x} cx={x + r * 3} cy={y} rx={4} ry={1.2} fill="hsl(285 40% 35%)" />)}</g>; })}
      <g transform={`translate(${96 + (c.height > 0.9 ? (c.height - 0.9) * 120 : 0)} ${yOf(c.height) - 5})`}><ellipse rx={12} ry={c.stage === 'corneum' || c.stage === 'shed' ? 3 : 7} fill="hsl(205 85% 55%)" stroke="#fff" strokeWidth={1.4} />{(c.stage === 'basal' || c.stage === 'spinous' || para) && <ellipse rx={3.4} ry={c.stage === 'corneum' ? 1.3 : 2.6} fill="hsl(225 70% 25%)" />}</g>
      <text x={85} y={14} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">{name}</text>
      <text x={85} y={28} textAnchor="middle" fontSize={10} fill="currentColor" className="text-muted-foreground">{label}</text>
    </svg>
  );
}
function KeratinocyteClock() {
  const [day, setDay] = useState(6); const [total, setTotal] = useState(4); const [run, setRun] = useState(false);
  useEffect(() => {
    if (!run) return undefined;
    let id = 0; let last = 0;
    const tick = (t: number) => {
      if (last && !document.hidden) { const dt = Math.min(0.1, (t - last) / 1000); setDay((d) => (d + dt * 2.2 >= 28 ? 0 : d + dt * 2.2)); }
      last = t; id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [run]);
  const fast = total <= 10; const n = cellAt(day, 28); const gone = Math.floor(turnoversIn(day, total));
  return (
    <Frame id="keratinocyte-clock" title="The keratinocyte clock" sub="Follow one marked cell from the basement membrane to the surface, in normal skin and in a fast plaque." src={['fd-msdps', 'fd-bnid', 'fd-hist']}>
      <div className="grid grid-cols-2 gap-2">
        <CellColumn day={day} total={28} name="Normal, 28 days" thick={0.72} para={false} />
        <CellColumn day={day} total={total} name={`This skin, ${total} days`} thick={fast ? 1 : 0.72} para={fast} />
      </div>
      <div className="mt-2 flex items-center gap-3">
        <Button variant="outline" onClick={() => setRun(!run)} aria-label={run ? 'Pause' : 'Play'}>{run ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{run ? 'Pause' : 'Play'}</Button>
        <div className="flex-1"><Slider label="Day" value={Number(day.toFixed(1))} min={0} max={28} step={0.1} onChange={(d) => { setRun(false); setDay(d); }} /></div>
      </div>
      <div className="mt-2"><Slider label="Turnover on the right" value={total} min={3} max={40} unit=" days" onChange={setTotal} hint="Psoriasis 3 to 5 days, normal about 28, longer in old skin" /></div>
      <div className="mt-3"><Verdict tone={fast ? 'warn' : 'info'} title={`Day ${day.toFixed(0)}: ${STAGE_TEXT[n.stage].name.toLowerCase()} on the left, ${gone} full ${gone === 1 ? 'turnover' : 'turnovers'} done on the right`}>
        <p>{STAGE_TEXT[n.stage].does}</p>
        <p className="mt-1">{fast ? 'At this speed the cell reaches the surface with its nucleus still inside (parakeratosis) and without a finished lipid seal: silvery scale that lifts, a thick epidermis and a leaking barrier.' : 'Slow enough to finish: the nucleus is gone, the lipid is laid down, and cells leave one at a time so nobody sees scale.'}</p>
      </Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground">What it means for a patient: a drug that slows growth needs at least one normal turnover, about four weeks, before you judge it. Pigment lying in the epidermis leaves with the cells. Pigment that has dropped into the dermis does not.</p>
    </Frame>
  );
}

/* ───────────── 3. anchor-lab ───────────── */

type Mol = 'dsg1' | 'dsg3' | 'krt' | 'plec' | 'itg' | 'bp180' | 'lam' | 'col7' | 'tgm3';
const MOLS: { v: Mol; l: string; y: number; job: string; gene?: [string, string, string]; ab?: [string, string, string]; split: SectionProps['split']; glow: SectionProps['glow']; roof: string }[] = [
  { v: 'dsg1', l: 'Desmoglein 1', y: 42, job: 'Desmosome glue of the upper epidermis.', ab: ['Pemphigus foliaceus', 'pemphigus', 'Staphylococcal toxin cuts the same molecule in bullous impetigo and scalded skin.'], split: 'subcorneal', glow: 'intercellular', roof: 'Thin roof of corneum: crusts and scale more than blisters, mouth clean' },
  { v: 'dsg3', l: 'Desmoglein 3', y: 78, job: 'Desmosome glue of the lower epidermis and of mucosa.', ab: ['Pemphigus vulgaris', 'pemphigus', 'Mouth first when only desmoglein 3 is hit, mouth and skin when desmoglein 1 is hit too.'], split: 'suprabasal', glow: 'intercellular', roof: 'Soft roof a few cells thick: flaccid blisters that break, painful erosions' },
  { v: 'krt', l: 'Keratins 5 and 14', y: 104, job: 'The cable inside the basal cell that carries the load.', gene: ['EB simplex', 'epidermolysis-bullosa', 'KRT5 or KRT14, usually dominant. The basal cell itself tears.'], split: 'suprabasal', glow: 'none', roof: 'Blisters on hands and feet after friction, heal without scars' },
  { v: 'plec', l: 'Plectin and BP230', y: 124, job: 'Hook the keratin cable to the plate of the hemidesmosome.', gene: ['EB simplex (PLEC, DST)', 'epidermolysis-bullosa', 'PLEC can bring muscular dystrophy.'], ab: ['Bullous pemphigoid, part of the antibodies', 'pemphigoid', 'BP230 antibodies travel with BP180 antibodies.'], split: 'junction', glow: 'linear', roof: 'Whole epidermis in the roof: tense' },
  { v: 'itg', l: 'Integrin α6β4', y: 146, job: 'Crosses the cell membrane and grips laminin 332 outside.', gene: ['Junctional EB with pyloric atresia', 'epidermolysis-bullosa', 'ITGA6 or ITGB4: blisters at birth and a blocked stomach outlet.'], split: 'junction', glow: 'none', roof: 'Whole epidermis in the roof' },
  { v: 'bp180', l: 'BP180 (type XVII collagen)', y: 146, job: 'Second membrane-crossing bolt, reaching through the lamina lucida.', gene: ['Junctional EB, intermediate', 'epidermolysis-bullosa', 'COL17A1: blisters, poor enamel, hair loss.'], ab: ['Bullous pemphigoid', 'pemphigoid', 'Also pemphigoid gestationis and linear IgA disease.'], split: 'junction', glow: 'linear', roof: 'Tense blisters on itchy, urticated skin' },
  { v: 'lam', l: 'Laminin 332', y: 170, job: 'Anchoring filament: ties integrin and BP180 to the lamina densa and to type VII collagen.', gene: ['Junctional EB, severe', 'epidermolysis-bullosa', 'LAMA3, LAMB3 or LAMC2, with no laminin 332 left: raw skin from birth.'], ab: ['Mucous membrane pemphigoid', 'pemphigoid', 'Laminin 332 antibodies: look for a cancer.'], split: 'junction', glow: 'linear', roof: 'Mouth and eyes, scars' },
  { v: 'col7', l: 'Type VII collagen', y: 200, job: 'Anchoring fibrils: loops from the lamina densa that hook dermal collagen.', gene: ['Dystrophic EB', 'epidermolysis-bullosa', 'COL7A1 only. Scars, milia, lost nails, fused fingers, later squamous cell carcinoma.'], ab: ['Epidermolysis bullosa acquisita', 'pemphigoid', 'Antibody on the floor of salt-split skin with a u-shaped serration.'], split: 'sublamina', glow: 'linear', roof: 'The split is under the membrane, so it scars' },
  { v: 'tgm3', l: 'Papillary tips (IgA)', y: 206, job: 'No bolt is missing here. IgA against transglutaminase 3 lands in the papillae and calls neutrophils.', ab: ['Dermatitis herpetiformis', 'pemphigoid', 'The skin side of celiac disease.'], split: 'junction', glow: 'granular', roof: 'Small, grouped, scratched off before you see them' },
];
function AnchorLab() {
  const [m, setM] = useState<Mol>('col7'); const M = MOLS.find((x) => x.v === m) ?? MOLS[0];
  const [how, setHow] = useState<'gene' | 'ab'>('gene'); const [off, setOff] = useState(true);
  const mode = M[how] ? how : M.gene ? 'gene' : 'ab'; const D = M[mode];
  const cut = M.split === 'subcorneal' ? 34 : M.split === 'suprabasal' ? (m === 'krt' ? 122 : 88) : M.split === 'sublamina' ? 188 : 158;
  const up = (y: number) => (off && y < cut ? -20 : 0);
  const on = (v: Mol) => (v === m ? (off ? 0.12 : 1) : 0.95);
  const xs = [48, 118, 188]; const stroke = (v: Mol) => (v === m ? 3.4 : 2);
  const g = (v: Mol, y: number, node: ReactNode) => <g transform={`translate(0 ${up(y)})`} opacity={on(v)}>{node}</g>;
  return (
    <Frame id="anchor-lab" title="Anchor lab: what holds skin together" sub="Pick a molecule and take it away, by a gene fault or by an antibody. The skin opens where that molecule sat." src={['fd-ebreview', 'fd-dej', 'fd-dif18', 'fd-msdpv']}>
      <Chips label="Remove" items={MOLS.map((x) => ({ v: x.v, l: x.l }))} value={m} onPick={(v) => { setM(v); setOff(true); }} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="-4 -24 330 262" className="h-auto w-full rounded-xl border bg-card" role="img" aria-label={`Junction molecules. ${M.l} ${off ? 'removed' : 'in place'}`}>
            <title>{`Junction molecules. ${M.l} ${off ? 'removed' : 'in place'}`}</title>
            <g transform={`translate(0 ${up(10)})`}><rect x={4} y={4} width={230} height={26} rx={4} fill="hsl(28 45% 80%)" /><text x={120} y={21} textAnchor="middle" fontSize={10} fill="#5b3a20">corneum</text></g>
            <g transform={`translate(0 ${up(50)})`}>{[0, 1, 2].map((i) => <rect key={i} x={6 + i * 76} y={38} width={70} height={18} rx={7} fill="hsl(318 40% 84%)" stroke="hsl(320 35% 55%)" />)}</g>
            {g('dsg1', 33, <>{[30, 60, 106, 136, 182, 212].map((x) => <path key={x} d={`M${x},30 V38`} stroke="hsl(200 85% 42%)" strokeWidth={stroke('dsg1')} />)}{[79, 155].map((x) => <path key={x} d={`M${x - 3},47 H${x + 3}`} stroke="hsl(200 85% 42%)" strokeWidth={stroke('dsg1')} />)}</>)}
            <g transform={`translate(0 ${up(70)})`}>{[0, 1, 2].map((i) => <rect key={i} x={6 + i * 76} y={62} width={70} height={22} rx={8} fill="hsl(330 52% 86%)" stroke="hsl(330 35% 55%)" />)}</g>
            {g('dsg3', 86, <>{[30, 60, 106, 136, 182, 212].map((x) => <path key={x} d={`M${x},84 V92`} stroke="hsl(160 75% 32%)" strokeWidth={stroke('dsg3')} />)}</>)}
            <g transform={`translate(0 ${up(98)})`}>{[0, 1, 2].map((i) => <path key={i} d={`M${6 + i * 76},122 V98 Q${6 + i * 76},92 ${14 + i * 76},92 H${68 + i * 76} Q${76 + i * 76},92 ${76 + i * 76},98 V122 Z`} fill="hsl(340 58% 82%)" stroke="hsl(330 35% 50%)" />)}</g>
            <g transform={`translate(0 ${up(130)})`}>{[0, 1, 2].map((i) => <path key={i} d={`M${6 + i * 76},122 V138 H${76 + i * 76} V122 Z`} fill="hsl(340 58% 82%)" stroke="hsl(330 35% 50%)" />)}</g>
            {g('krt', 107, xs.map((x) => <path key={x} d={`M${x - 26},112 q12,-12 24,2 M${x - 18},118 q10,-6 18,2 M${x + 20},110 q-10,-4 -18,8`} fill="none" stroke="hsl(262 60% 45%)" strokeWidth={stroke('krt')} />))}
            {g('plec', 125, xs.map((x) => <path key={x} d={`M${x - 10},126 L${x - 7},138 M${x},122 V138 M${x + 10},126 L${x + 7},138`} stroke="hsl(24 85% 45%)" strokeWidth={stroke('plec')} />))}
            {g('itg', 146, xs.map((x) => <path key={x} d={`M${x - 7},136 V157`} stroke="hsl(210 85% 45%)" strokeWidth={stroke('itg') + 1} />))}
            {g('bp180', 146, xs.map((x) => <path key={x} d={`M${x + 7},136 V160 q3,5 -3,7`} fill="none" stroke="hsl(350 78% 48%)" strokeWidth={stroke('bp180') + 1} />))}
            {g('lam', 165, xs.map((x) => <path key={x} d={`M${x - 14},176 L${x},159 L${x + 14},176 M${x},159 V177`} fill="none" stroke="hsl(45 90% 40%)" strokeWidth={stroke('lam')} />))}
            <g transform={`translate(0 ${up(180)})`}><rect x={4} y={176} width={230} height={9} fill="hsl(265 40% 62%)" /></g>
            {g('col7', 192, [30, 70, 118, 162, 206].map((x) => <path key={x} d={`M${x - 9},185 q0,26 9,26 t9,-26`} fill="none" stroke="hsl(142 62% 32%)" strokeWidth={stroke('col7')} />))}
            {[0, 1, 2, 3].map((i) => <path key={i} d={`M4,${207 + i * 8} q58,-10 116,0 t114,0`} fill="none" stroke="hsl(350 45% 70%)" strokeWidth={4} opacity={0.8} />)}
            {m === 'tgm3' && [30, 70, 118, 162, 206].map((x) => <circle key={x} cx={x} cy={198} r={off ? 5 : 2} fill="hsl(100 80% 45%)" />)}
            {off && <g><rect x={4} y={cut - 20} width={230} height={20} fill="hsl(190 85% 60% / .35)" /><text x={119} y={cut - 6} textAnchor="middle" fontSize={10} fontWeight={700} fill="currentColor">split</text></g>}
            {([[21, 'corneum'], [74, 'upper cells'], [116, 'basal cell'], [162, 'lamina lucida'], [184, 'lamina densa'], [212, 'papillary dermis']] as [number, string][]).map(([y, t]) => <text key={t} x={241} y={y + up(y - 4)} fontSize={9.5} fill="currentColor" className="text-muted-foreground">{t}</text>)}
          </svg>
          <p className="mt-1 text-xs text-muted-foreground">Heights are not to scale: the lamina lucida and densa together are under a tenth of a micrometer.</p>
        </div>
        <div className="space-y-3">
          <Toggle label={`${M.l}: ${off ? 'removed' : 'in place'}`} on={off} onChange={setOff} />
          {M.gene && M.ab && <Segmented label="Removed by" value={mode} options={[{ v: 'gene', l: 'Gene fault (from birth)' }, { v: 'ab', l: 'Antibody (acquired)' }]} onChange={setHow} />}
          <div className="rounded-xl border p-3" aria-live="polite">
            <Row k="Its job">{M.job}</Row>
            {D && <Row k={mode === 'gene' ? 'Gene fault' : 'Antibody'}><Go id={D[1]}>{D[0]}</Go>. {D[2]}</Row>}
            <Row k="Looks like">{M.roof}.</Row>
          </div>
          <SkinSection title={`${D?.[0] ?? M.l}: blister in cross-section`} split={off ? M.split : undefined} splitSize={0.8} fill={m === 'dsg3' ? 'acantholytic' : m === 'dsg1' || m === 'tgm3' ? 'neutrophils' : 'clear'} labels={false} />
          {off && mode === 'ab' && M.glow !== 'none' && <div><SkinSection title={`Direct immunofluorescence: ${M.glow}`} glow={M.glow} labels={false} /><p className="mt-1 text-xs text-muted-foreground">Direct immunofluorescence: {M.glow === 'linear' ? 'a line along the junction (IgG and C3)' : M.glow === 'granular' ? 'grains of IgA in the papillary tips' : 'a net between the cells (IgG)'}.</p></div>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. lesion-builder ───────────── */

type BHue = 'red' | 'violet' | 'brown' | 'skin' | 'white' | 'yellow';
type Surf = 'none' | 'silvery' | 'fine' | 'greasy' | 'keratotic' | 'honey';
type Edge = 'sharp' | 'soft' | 'uneven';
const SURF: Record<Surf, string> = { none: 'smooth', silvery: 'covered with thick silvery scale', fine: 'covered with fine scale', greasy: 'covered with greasy yellow scale', keratotic: 'rough and warty', honey: 'covered with honey-colored crust' };
const EDGE: Record<Edge, string> = { sharp: 'sharply edged', soft: 'poorly defined', uneven: 'irregularly edged' };
/** What a color is called on this tone. */
const colorWord = (h: BHue, tone: number) => (h === 'red' ? (tone >= 4 ? 'violet-brown (erythema on dark skin)' : tone === 3 ? 'dusky red-brown (erythema)' : 'pink to red') : h === 'violet' ? (tone >= 4 ? 'dark purple to near-black' : 'violet') : h === 'brown' ? (tone >= 4 ? 'dark brown' : 'brown') : h === 'white' ? 'paler than the skin around it' : h === 'yellow' ? 'yellow' : 'skin-colored');
interface Build { raised: LesionIn['raised']; fill: LesionIn['fill']; mm: number; deep: boolean; hue: BHue; surf: Surf; edge: Edge; site: string }
const BUILDS: { l: string; v: Build; dx: string }[] = [
  { l: 'Psoriasis', dx: 'psoriasis', v: { raised: 'raised', fill: 'solid', mm: 40, deep: false, hue: 'red', surf: 'silvery', edge: 'sharp', site: 'elbow' } },
  { l: 'Café-au-lait spot', dx: 'a café-au-lait macule', v: { raised: 'flat', fill: 'solid', mm: 25, deep: false, hue: 'brown', surf: 'none', edge: 'sharp', site: 'trunk' } },
  { l: 'Tense blister', dx: 'bullous pemphigoid or a burn', v: { raised: 'raised', fill: 'clear', mm: 20, deep: false, hue: 'red', surf: 'none', edge: 'sharp', site: 'thigh' } },
  { l: 'Wheal', dx: 'urticaria', v: { raised: 'raised', fill: 'edema', mm: 30, deep: false, hue: 'red', surf: 'none', edge: 'sharp', site: 'trunk' } },
  { l: '7 mm bump', dx: 'a common papule (or a nodule in older books)', v: { raised: 'raised', fill: 'solid', mm: 7, deep: false, hue: 'violet', surf: 'none', edge: 'sharp', site: 'wrist' } },
];
function LesionBuilder() {
  const [b, setB] = useState<Build>(BUILDS[0].v); const tone = clampTone(useProgress((s) => s.tone));
  const put = (p: Partial<Build>) => setB((o) => ({ ...o, ...p }));
  const fluid = b.raised === 'raised' && (b.fill === 'clear' || b.fill === 'pus'); const open = b.raised === 'sunken';
  const fill: LesionIn['fill'] = b.raised === 'raised' ? b.fill : b.raised === 'flat' && b.fill === 'blood' ? 'blood' : 'solid';
  const N = nameLesion({ raised: b.raised, fill, mm: b.mm, deep: b.deep });
  const kind: LesionKind = open ? (b.deep ? 'ulcer' : 'erosion') : b.raised === 'flat' ? (fill === 'blood' ? 'purpura' : 'macule') : fill === 'edema' ? 'wheal' : fill === 'pus' ? 'pustule' : fill === 'clear' ? (b.mm > 10 ? 'bulla' : 'vesicle') : b.deep && b.mm > 10 ? 'nodule' : b.mm > 10 ? 'plaque' : 'papule';
  const wide = b.mm > 12 ? 120 : 30; const k = 240 / wide;
  const canScale = !fluid && !open && fill !== 'edema';
  const lesion: Lesion = { k: kind, x: 120, y: 80, r: Math.max(1.5, (b.mm / 2) * k), hue: fill === 'blood' ? 'violet' : b.hue, s: 0.8, irr: b.edge === 'uneven' ? 0.5 : 0.12, soft: b.edge === 'soft', seed: 7, scale: canScale && b.surf !== 'none' ? b.surf : undefined, flare: b.fill === 'pus' && b.raised === 'raised' ? 0.4 : undefined };
  const sec: Partial<SectionProps> = open ? { epidermis: 0.3, corneum: 0.2, rete: b.deep ? 0 : 0.6, infiltrate: b.deep ? 'nodular' : 'perivascular' }
    : b.raised === 'flat' ? (fill === 'blood' ? {} : { melanin: b.hue === 'brown' ? 2 : b.hue === 'white' ? 0 : undefined, dilated: b.hue === 'red', infiltrate: b.hue === 'red' ? 'perivascular' : 'none' })
      : fill === 'clear' ? { split: 'junction', splitSize: b.mm > 10 ? 1 : 0.5 } : fill === 'pus' ? { split: 'subcorneal', splitSize: 0.7, fill: 'neutrophils' }
        : fill === 'edema' ? { dilated: true, infiltrate: 'perivascular' } : fill === 'blood' ? { infiltrate: 'perivascular', dilated: true }
          : b.deep ? { infiltrate: 'nodular' } : { epidermis: b.surf === 'keratotic' ? 2.2 : b.surf === 'none' ? 1.2 : 1.9, corneum: b.surf === 'none' ? 1 : b.surf === 'fine' ? 1.6 : 2.8, rete: b.surf === 'silvery' ? 2 : 1.2, parakeratosis: b.surf === 'silvery' || b.surf === 'greasy', infiltrate: b.hue === 'violet' && b.surf === 'none' ? 'band' : 'perivascular', dilated: b.hue === 'red' };
  const surface = canScale ? SURF[b.surf] : open ? (b.deep ? 'with a raw dermal floor' : 'moist') : fluid ? (fill === 'pus' ? 'filled with pus' : 'filled with clear fluid') : 'smooth, without scale';
  const color = fill === 'blood' ? 'non-blanching purple' : fluid ? 'tense' : colorWord(b.hue, tone);
  const text = sentence({ mm: b.mm, edge: EDGE[b.edge], color, surface, name: N.name, site: b.site });
  return (
    <Frame id="lesion-builder" title="Build a lesion, get its name" sub="Set what your eye and finger tell you. The skin, its cross-section, the name and the sentence follow." src={['fd-bja', 'fd-dermnet', 'fd-msdlesion']}>
      <Chips label="Try" items={BUILDS.map((x) => ({ v: x.l, l: x.l }))} onPick={(l) => { const f = BUILDS.find((x) => x.l === l); if (f) setB(f.v); }} />
      <ToneBar className="my-3" />
      <div className="grid gap-3 sm:grid-cols-2">
        <SkinPatch lesions={[lesion]} mm={wide} title={`${N.name}, ${b.mm} mm, seen from above`} />
        <SkinSection title={`${N.name} in cross-section`} labels={false} {...sec}>
          {fill === 'blood' && Array.from({ length: 40 }, (_, i) => <ellipse key={i} cx={110 + ((i * 37) % 140)} cy={96 + ((i * 13) % 26)} rx={2.4} ry={1.6} fill="#b01e2a" pointerEvents="none" />)}
          {fill === 'edema' && b.raised === 'raised' && Array.from({ length: 34 }, (_, i) => <ellipse key={i} cx={20 + ((i * 53) % 320)} cy={102 + ((i * 17) % 60)} rx={9} ry={3} fill="#ffffff" opacity={0.5} pointerEvents="none" />)}
        </SkinSection>
      </div>
      <div className="mt-3 rounded-xl border-2 border-primary/50 p-3" aria-live="polite">
        <div className="text-xl font-bold first-letter:uppercase">{N.name}</div>
        <p className="text-sm text-muted-foreground">{N.why}{N.other && ` In texts that cut at 0.5 cm this is a ${N.other}: write the size and nobody can misread you.`}</p>
        <p className="mt-2 text-sm font-medium">{text}</p>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented label="Finger: is it raised?" value={b.raised} options={[{ v: 'flat', l: 'Flat' }, { v: 'raised', l: 'Raised' }, { v: 'sunken', l: 'Lost skin' }]} onChange={(raised) => put({ raised })} />
        {b.raised === 'raised' ? <Segmented label="What fills it?" value={b.fill} options={[{ v: 'solid', l: 'Solid' }, { v: 'clear', l: 'Clear' }, { v: 'pus', l: 'Pus' }, { v: 'blood', l: 'Blood' }, { v: 'edema', l: 'Edema' }]} onChange={(f) => put({ fill: f })} />
          : b.raised === 'flat' ? <Segmented label="Press: does it blanch?" value={b.fill === 'blood' ? 'no' : 'yes'} options={[{ v: 'yes', l: 'Yes, or only pigment' }, { v: 'no', l: 'No: blood' }]} onChange={(x) => put({ fill: x === 'no' ? 'blood' : 'solid' })} />
            : <p className="self-end text-sm text-muted-foreground">Epidermis only, or into the dermis? Use the depth switch.</p>}
        <Slider label="Size" value={b.mm} min={1} max={100} unit=" mm" onChange={(mm) => put({ mm })} hint="ILDS cuts at 10 mm, older US texts at 5 mm" />
        <Toggle label={b.raised === 'sunken' ? 'Reaches the dermis' : 'Deep: you can grasp it'} on={b.deep} onChange={(deep) => put({ deep })} hint="Decides nodule or plaque, ulcer or erosion" />
        <Segmented label="Color" value={b.hue} options={[{ v: 'red', l: 'Erythema' }, { v: 'violet', l: 'Violet' }, { v: 'brown', l: 'Brown' }, { v: 'white', l: 'Pale' }, { v: 'yellow', l: 'Yellow' }, { v: 'skin', l: 'Skin' }]} onChange={(hue) => put({ hue })} />
        <Segmented label="Edge" value={b.edge} options={[{ v: 'sharp', l: 'Sharp' }, { v: 'soft', l: 'Fades out' }, { v: 'uneven', l: 'Irregular' }]} onChange={(edge) => put({ edge })} />
      </div>
      {canScale && <div className="mt-3"><Segmented label="Surface" value={b.surf} options={[{ v: 'none', l: 'Smooth' }, { v: 'silvery', l: 'Silvery' }, { v: 'fine', l: 'Fine' }, { v: 'greasy', l: 'Greasy' }, { v: 'keratotic', l: 'Warty' }, { v: 'honey', l: 'Honey crust' }]} onChange={(surf) => put({ surf })} /></div>}
    </Frame>
  );
}

/* ───────────── 5. name-that-lesion ───────────── */

const TERMS: { id: string; touch: string; key: string; near: string[]; make: (R: () => number, sd: number) => { lesions: Lesion[]; mm: number; site?: 'skin' | 'palm' } }[] = [
  { id: 'macule', touch: 'Flat. Finger feels nothing. 6 mm.', key: 'Flat color change up to 1 cm.', near: ['patch', 'papule', 'petechiae', 'plaque'], make: (R, sd) => ({ mm: 40, lesions: scatter(5, sd, { x: 20, y: 15, w: 200, h: 125 }, 14, 19, 8).map((p) => ({ k: 'macule' as const, x: p.x, y: p.y, r: p.r, seed: p.seed, hue: (R() > 0.4 ? 'brown' : 'red') as Hue })) }) },
  { id: 'patch', touch: 'Flat. 4 cm across.', key: 'Flat color change over 1 cm.', near: ['macule', 'plaque', 'atrophy', 'wheal'], make: (R, sd) => ({ mm: 100, lesions: [{ k: 'macule', x: 120, y: 78, r: 50, seed: sd, irr: 0.25, hue: R() > 0.5 ? 'white' : 'brown', aspect: 1.2 }] }) },
  { id: 'papule', touch: 'Raised and solid. 5 mm.', key: 'Solid, raised, up to 1 cm.', near: ['macule', 'pustule', 'plaque', 'vesicle'], make: (R, sd) => ({ mm: 40, lesions: scatter(8, sd, { x: 15, y: 12, w: 210, h: 128 }, 11, 16, 6).map((p) => ({ k: 'papule' as const, x: p.x, y: p.y, r: p.r, seed: p.seed, hue: (R() > 0.3 ? 'red' : 'skin') as Hue })) }) },
  { id: 'plaque', touch: 'Raised, flat-topped, solid. 5 cm.', key: 'Solid, over 1 cm, wider than high.', near: ['patch', 'nodule', 'wheal', 'papule'], make: (R, sd) => ({ mm: 100, lesions: [{ k: 'plaque', x: 120, y: 78, r: 56, seed: sd, scale: R() > 0.4 ? 'silvery' : 'fine', aspect: 1.15 }] }) },
  { id: 'nodule', touch: 'A firm lump you can grasp, 25 mm, deep.', key: 'Solid, over 1 cm, bulk in dermis or fat.', near: ['papule', 'plaque', 'bulla', 'wheal'], make: (R, sd) => ({ mm: 80, lesions: [{ k: 'nodule', x: 115 + R() * 15, y: 78, r: 38, seed: sd, soft: R() > 0.5 }] }) },
  { id: 'wheal', touch: 'Raised, soft, no scale. It was elsewhere yesterday.', key: 'Dermal edema that moves within 24 hours.', near: ['plaque', 'patch', 'nodule', 'bulla'], make: (_, sd) => ({ mm: 100, lesions: scatter(3, sd, { x: 15, y: 12, w: 210, h: 132 }, 24, 36, 6).map((p) => ({ k: 'wheal' as const, x: p.x, y: p.y, r: p.r, seed: p.seed, irr: 0.25, aspect: 1.1 })) }) },
  { id: 'vesicle', touch: 'Raised, clear fluid inside. 4 mm.', key: 'Clear fluid, up to 1 cm.', near: ['bulla', 'pustule', 'papule', 'erosion'], make: (_, sd) => ({ mm: 30, lesions: [{ k: 'macule', x: 120, y: 80, r: 62, soft: true, s: 0.5, seed: sd }, ...cluster(9, sd, 120, 78, 48, 10, 15).map((p) => ({ k: 'vesicle' as const, x: p.x, y: p.y, r: p.r, seed: p.seed }))] }) },
  { id: 'bulla', touch: 'Raised, clear fluid inside. 25 mm, tense.', key: 'Clear fluid, over 1 cm.', near: ['vesicle', 'nodule', 'wheal', 'pustule'], make: (_, sd) => ({ mm: 80, lesions: [{ k: 'bulla', x: 96, y: 74, r: 38, seed: sd, flare: 0.25 }, { k: 'bulla', x: 180, y: 104, r: 23, seed: sd + 3 }] }) },
  { id: 'pustule', touch: 'Raised, yellow-white pus. 3 mm.', key: 'Full of neutrophils, sterile or infected.', near: ['vesicle', 'papule', 'crust', 'comedo'], make: (_, sd) => ({ mm: 30, lesions: scatter(8, sd, { x: 15, y: 12, w: 210, h: 128 }, 9, 13, 8).map((p) => ({ k: 'pustule' as const, x: p.x, y: p.y, r: p.r, seed: p.seed, flare: 0.5 })) }) },
  { id: 'petechiae', touch: 'Flat, pinpoint. Do not blanch under glass.', key: 'Blood outside the vessels, up to 2 or 3 mm.', near: ['macule', 'papule', 'comedo', 'excoriation'], make: (_, sd) => ({ mm: 40, lesions: scatter(46, sd, { x: 8, y: 6, w: 224, h: 146 }, 3, 6.5, 3).map((p) => ({ k: 'purpura' as const, x: p.x, y: p.y, r: p.r, seed: p.seed })) }) },
  { id: 'erosion', touch: 'Moist, shallow. Epidermis lost, dermis whole.', key: 'Loss of epidermis only. No scar.', near: ['ulcer', 'crust', 'excoriation', 'patch'], make: (_, sd) => ({ mm: 60, lesions: [{ k: 'erosion', x: 118, y: 78, r: 40, seed: sd, irr: 0.25, aspect: 1.2 }] }) },
  { id: 'ulcer', touch: 'A hole with a floor. Reaches the dermis.', key: 'Epidermis and dermis lost. Heals with a scar.', near: ['erosion', 'crust', 'nodule', 'atrophy'], make: (_, sd) => ({ mm: 60, lesions: [{ k: 'ulcer', x: 120, y: 78, r: 42, seed: sd, irr: 0.2 }] }) },
  { id: 'crust', touch: 'Dried fluid stuck on top, lifts off to a wet base.', key: 'Dried serum, blood or pus.', near: ['ulcer', 'plaque', 'pustule', 'erosion'], make: (_, sd) => ({ mm: 60, lesions: scatter(3, sd, { x: 25, y: 15, w: 190, h: 125 }, 20, 32, 6).map((p) => ({ k: 'crust' as const, x: p.x, y: p.y, r: p.r, seed: p.seed, irr: 0.3 })) }) },
  { id: 'lichenification', touch: 'Thick, leathery, skin lines deep and wide.', key: 'Thick skin with loud markings from rubbing.', near: ['plaque', 'patch', 'atrophy', 'excoriation'], make: (_, sd) => ({ mm: 80, lesions: [{ k: 'lichenified', x: 120, y: 80, r: 62, seed: sd, irr: 0.3, aspect: 1.4 }] }) },
  { id: 'excoriation', touch: 'Straight scratch lines with specks of blood.', key: 'Epidermis scratched off, in lines.', near: ['burrow', 'erosion', 'crust', 'petechiae'], make: (R, sd) => ({ mm: 100, lesions: Array.from({ length: 5 }, (_, i) => ({ k: 'excoriation' as const, x: 95 + i * 13, y: 42 + i * 18, r: 46, rot: -18 + R() * 10, seed: sd + i })) }) },
  { id: 'burrow', touch: 'A thin wavy line, 6 mm, a dot at one end.', key: 'Tunnel of a mite in the corneum.', near: ['excoriation', 'vesicle', 'papule', 'petechiae'], make: (R, sd) => ({ mm: 25, site: 'palm', lesions: [{ k: 'burrow', x: 105, y: 72, r: 34, rot: R() * 50 - 25, seed: sd }, { k: 'burrow', x: 165, y: 116, r: 26, rot: R() * 90, seed: sd + 1 }, { k: 'vesicle', x: 60, y: 118, r: 8, seed: sd }] }) },
  { id: 'comedo', touch: 'A plugged follicle, 2 mm. Dark top open, pale top closed.', key: 'Keratin plug in a follicle: the mark of acne.', near: ['pustule', 'petechiae', 'papule', 'macule'], make: (R, sd) => ({ mm: 25, lesions: scatter(13, sd, { x: 12, y: 10, w: 216, h: 130 }, 7, 10, 7).map((p) => ({ k: (R() > 0.45 ? 'open' : 'closed') as LesionKind, x: p.x, y: p.y, r: p.r, seed: p.seed })) }) },
  { id: 'atrophy', touch: 'Thin, sunken, wrinkles like cigarette paper.', key: 'Thin skin: epidermis, dermis or both.', near: ['patch', 'lichenification', 'macule', 'ulcer'], make: (_, sd) => ({ mm: 80, lesions: [{ k: 'atrophy', x: 120, y: 80, r: 52, seed: sd, irr: 0.2, aspect: 1.3 }, { k: 'vessels', x: 100, y: 70, r: 20, seed: sd }] }) },
];
function NameThatLesion() {
  const [n, setN] = useState(1); const [pick, setPick] = useState<string | null>(null); const [touch, setTouch] = useState(false);
  const [log, setLog] = useState<Record<string, [number, number]>>({});
  const q = useMemo(() => {
    const sd = n * 7919 + 13; const R = rng(sd); const round = shuffle(TERMS.map((_, i) => i), Math.floor((n - 1) / TERMS.length) * 101 + 5);
    const t = TERMS[round[(n - 1) % TERMS.length]]; const tone = Math.floor(R() * 6) % 6;
    return { t, tone, pic: t.make(R, sd % 100000), opts: shuffle([t.id, ...shuffle(t.near, sd + 1).slice(0, 3)], sd + 2) };
  }, [n]);
  const right = Object.values(log).reduce((a, v) => a + v[0], 0); const done = Object.values(log).reduce((a, v) => a + v[1], 0);
  const weak = Object.entries(log).filter(([, v]) => v[0] < v[1]).map(([k]) => k);
  const choose = (o: string) => { if (pick) return; setPick(o); setLog((l) => { const v = l[q.t.id] ?? [0, 0]; return { ...l, [q.t.id]: [v[0] + (o === q.t.id ? 1 : 0), v[1] + 1] }; }); };
  const wrong = pick && pick !== q.t.id ? TERMS.find((x) => x.id === pick) : undefined;
  return (
    <Frame id="name-that-lesion" title="Name that lesion" sub="Endless generated patches on all six tones. Look first, touch if you must." src={['fd-dermnet', 'fd-msdlesion']}>
      <div className="mb-2 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span>Patch {n}, skin tone {TONES[q.tone].name}</span><span>{right} of {done} right</span></div>
      <SkinPatch lesions={q.pic.lesions} mm={q.pic.mm} site={q.pic.site} tone={q.tone} title={pick ? q.t.id : 'Lesion to name'} className="mx-auto max-w-md" />
      <div className="mt-2 text-sm" aria-live="polite">{touch || pick ? <p className="rounded-xl bg-muted/60 p-2"><b>Touch:</b> {q.t.touch}</p> : <Button variant="soft" onClick={() => setTouch(true)}>Touch it</Button>}</div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {q.opts.map((o) => <button key={o} type="button" disabled={!!pick} onClick={() => choose(o)} className={cn('rounded-xl border p-2 text-sm font-medium capitalize transition', !pick && 'hover:border-primary', pick && o === q.t.id && 'ring-2 ring-emerald-500', pick === o && o !== q.t.id && 'ring-2 ring-rose-500')}>{o}</button>)}
      </div>
      {pick && <div className="mt-3 space-y-2"><Verdict tone={wrong ? 'warn' : 'ok'} title={wrong ? `This is ${q.t.id === 'petechiae' ? 'petechiae' : `a case of ${q.t.id}`}` : 'Right'}>
        <p>{q.t.key}</p>{wrong && <p className="mt-1">You chose {wrong.id}: {wrong.key.charAt(0).toLowerCase() + wrong.key.slice(1)}</p>}</Verdict>
        <div className="flex justify-end"><Button onClick={() => { setN(n + 1); setPick(null); setTouch(false); }}>Next patch <ArrowRight className="h-4 w-4" /></Button></div></div>}
      {weak.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Missed so far: {weak.join(', ')}.</p>}
    </Frame>
  );
}

/* ───────────── 6. pattern-gallery ───────────── */

interface Pat { id: string; name: string; mm: number; means: string; dx: [string, string][]; trap: string; lesions: Lesion[]; paths?: { d: string; w: number; hue: Hue }[]; site?: 'palm' }
const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => { const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)].map((v) => v.toFixed(1)).join(','); return `M${p(a0)} A${r},${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} 1 ${p(a1)}`; };
const PATS: Pat[] = [
  { id: 'annular', name: 'Annular', mm: 60, means: 'A ring: an active edge that moves outward and a center that has settled.', dx: [['tinea', 'tinea (scale on the edge)'], ['granulomas-nodosum', 'granuloma annulare (smooth, no scale)'], ['tick-spirochete-myco', 'erythema migrans (over 5 cm, flat)'], ['cutaneous-lupus', 'subacute lupus']], trap: 'Scale decides. Ring with scale: scrape it. Ring without scale: not tinea.', lesions: [{ k: 'ring', x: 90, y: 74, r: 50, scale: 'leading', seed: 4 }, { k: 'ring', x: 192, y: 116, r: 24, scale: 'leading', seed: 9 }] },
  { id: 'arcuate', name: 'Arcuate', mm: 100, means: 'An arc, part of a ring that never closed or has broken.', dx: [['urticaria', 'urticaria'], ['tinea', 'treated tinea'], ['rare-skin-cancers', 'mycosis fungoides']], trap: 'Same causes as annular. Look for the missing part of the ring.', lesions: [], paths: [{ d: arc(100, 90, 52, 170, 330), w: 11, hue: 'red' }, { d: arc(176, 108, 34, 200, 20), w: 9, hue: 'red' }] },
  { id: 'polycyclic', name: 'Polycyclic', mm: 100, means: 'Rings that grew into each other: scalloped edge of several arcs.', dx: [['urticaria', 'urticaria'], ['tinea', 'tinea'], ['cutaneous-lupus', 'subacute lupus'], ['psoriasis', 'psoriasis']], trap: 'In a child who looks well with dusky centers it is still hives if every arc moves within a day.', lesions: [], paths: [{ d: `${arc(84, 66, 34, 60, 330)} ${arc(142, 62, 33, 215, 60)} ${arc(120, 108, 34, 0, 190)}`, w: 9, hue: 'red' }] },
  { id: 'serpiginous', name: 'Serpiginous', mm: 60, means: 'Snake-like: something creeps, or a ring edge has broken up.', dx: [['infestations', 'cutaneous larva migrans'], ['infestations', 'scabies burrow (only millimeters long)']], trap: 'A larva track grows day by day. A burrow stays put.', lesions: [], paths: [{ d: 'M28,122 q18,-46 44,-22 t40,-18 t36,-26 t44,14 t22,-34', w: 6, hue: 'red' }] },
  { id: 'linear', name: 'Linear', mm: 80, means: 'A line comes from outside (a plant, a scratch) or runs along a vessel.', dx: [['contact-dermatitis', 'poison ivy'], ['warts-molluscum', 'warts or psoriasis in a scratch (Koebner)'], ['tick-spirochete-myco', 'nodules up a limb: sporotrichoid spread']], trap: 'A straight line with sharp corners is the world outside. Biology draws curves.', lesions: [...line(9, 38, 44, 200, 78, { k: 'vesicle', r: 6.5, seed: 5, flare: 0.5 }), ...line(6, 70, 112, 180, 128, { k: 'vesicle', r: 6, seed: 15, flare: 0.5 })] },
  { id: 'blaschkoid', name: 'Blaschkoid', mm: 200, means: 'Whorls and S-curves of one cell clone: the skin has been a mosaic since the embryo.', dx: [['rare-genes', 'incontinentia pigmenti'], ['birthmarks', 'epidermal nevus'], ['pityriasis-lichen', 'lichen striatus']], trap: 'Zoster follows a nerve and stops at the midline as a band. Blaschko lines curl.', lesions: [], paths: [{ d: 'M14,38 C60,20 90,60 130,42 S200,20 228,46', w: 6, hue: 'brown' }, { d: 'M14,78 C64,58 88,104 134,84 S204,60 228,88', w: 7, hue: 'brown' }, { d: 'M14,120 C60,100 92,146 138,124 S204,104 228,130', w: 6, hue: 'brown' }] },
  { id: 'dermatomal', name: 'Dermatomal', mm: 200, means: 'The field of one spinal nerve, on one side.', dx: [['herpes-zoster', 'herpes zoster']], trap: 'Pain can come days before the rash. Vesicles in more than two neighboring dermatomes or across the midline need a work-up for spread.', lesions: [{ k: 'plaque', x: 120, y: 80, r: 24, aspect: 4, soft: true, s: 0.5, seed: 3 }, ...[42, 84, 128, 176].flatMap((x, i) => cluster(7, 20 + i * 9, x, 78 + (i % 2) * 8, 15, 3.4, 5).map((p) => ({ k: 'vesicle' as const, x: p.x, y: p.y, r: p.r, seed: p.seed })))] },
  { id: 'grouped', name: 'Grouped (herpetiform)', mm: 40, means: 'A tight bunch of the same lesion on one base.', dx: [['herpes-zoster', 'herpes simplex and zoster'], ['pemphigoid', 'dermatitis herpetiformis'], ['infestations', 'insect bites, in a row or trio']], trap: 'Dermatitis herpetiformis is named for the pattern. No virus is involved.', lesions: [{ k: 'macule', x: 120, y: 80, r: 58, soft: true, s: 0.55, seed: 8 }, ...cluster(12, 33, 120, 80, 44, 7, 11).map((p) => ({ k: 'vesicle' as const, x: p.x, y: p.y, r: p.r, seed: p.seed }))] },
  { id: 'reticulate', name: 'Reticulate', mm: 150, means: 'A net. Usually the vessels show, or the pigment around them.', dx: [['systemic-signs', 'livedo reticularis'], ['exanthems', 'fifth disease (lace on the arms)'], ['newborn-transient', 'cutis marmorata of a cold newborn']], trap: 'Rewarm the skin. A net that goes is normal. One that stays, or is broken into arcs, needs a vessel or clotting work-up.', lesions: [], paths: [{ d: 'M0,44 Q30,20 60,44 T120,44 T180,44 T240,44 M0,96 Q30,122 60,96 T120,96 T180,96 T240,96 M0,44 Q-12,70 0,96 M60,44 Q46,70 60,96 M120,44 Q134,70 120,96 M180,44 Q166,70 180,96 M30,30 V0 M90,56 Q96,28 88,0 M150,30 V0 M210,56 V0 M30,110 V160 M90,84 Q84,120 92,160 M150,110 V160 M210,84 V160', w: 5, hue: 'violet' }] },
  { id: 'targetoid', name: 'Targetoid', mm: 60, means: 'Rings inside rings. Three zones with a dusky center make a typical target.', dx: [['em-rime', 'erythema multiforme'], ['sjs-ten', 'flat two-zone lesions: SJS or TEN'], ['drug-rash', 'fixed drug eruption']], trap: 'No pattern proves a disease. Count the rings, feel the edge, look at the limbs.', lesions: [{ k: 'target', x: 74, y: 62, r: 32, seed: 3 }, { k: 'target', x: 160, y: 56, r: 24, seed: 8 }, { k: 'target', x: 132, y: 116, r: 28, seed: 12 }] },
  { id: 'follicular', name: 'Follicular', mm: 40, means: 'Every dot sits on a hair, evenly spaced.', dx: [['child-bumps', 'keratosis pilaris'], ['atopic-dermatitis', 'atopic dermatitis in dark skin'], ['impetigo-ssss', 'folliculitis']], trap: 'Same distance between all dots means follicles. Side light shows it best.', lesions: Array.from({ length: 24 }, (_, i) => ({ k: 'papule' as const, x: 22 + (i % 6) * 39 + (Math.floor(i / 6) % 2) * 14, y: 24 + Math.floor(i / 6) * 37, r: 6, seed: i + 2, hue: 'skin' as Hue, scale: 'fine' as const })) },
  { id: 'nummular', name: 'Nummular (discoid)', mm: 100, means: 'Coin: round and filled, with no clear center.', dx: [['other-eczema', 'nummular eczema'], ['psoriasis', 'psoriasis'], ['cutaneous-lupus', 'discoid lupus']], trap: 'Often treated as tinea for months. Tinea clears in the center, coins do not.', lesions: [{ k: 'plaque', x: 76, y: 66, r: 32, scale: 'fine', seed: 5 }, { k: 'plaque', x: 164, y: 92, r: 38, scale: 'fine', seed: 6 }] },
  { id: 'geometric', name: 'Geometric', mm: 100, means: 'Corners and straight edges: an object touched the skin.', dx: [['contact-dermatitis', 'patch, buckle or tape contact dermatitis'], ['burns-erythroderma', 'burn by an object']], trap: 'In a child a mark with the shape of an object, on covered skin, with a story that does not fit is a reason to think of abuse.', lesions: [] },
];
function PatternGallery() {
  const [id, setId] = useState('annular'); const [quiz, setQuiz] = useState(false); const [n, setN] = useState(1); const [ans, setAns] = useState<string | null>(null);
  const tone = clampTone(useProgress((s) => s.tone));
  const P = quiz ? PATS[shuffle(PATS.map((_, i) => i), 41 + Math.floor((n - 1) / PATS.length))[(n - 1) % PATS.length]] : PATS.find((p) => p.id === id) ?? PATS[0];
  const opts = useMemo(() => shuffle([P.id, ...shuffle(PATS.filter((x) => x.id !== P.id).map((x) => x.id), n + 3).slice(0, 3)], n * 17), [P.id, n]);
  const nameOf = (x: string) => PATS.find((p) => p.id === x)?.name ?? x; const show = !quiz || !!ans;
  return (
    <Frame id="pattern-gallery" title="Shapes and what draws them" sub="Configuration is the shape of one lesion or the way many stand together. Each shape has a cause." src={['fd-dermnet', 'fd-msdlesion', 'fd-aafp2', 'fd-mosaic']}>
      <div className="mb-2"><Segmented value={quiz ? 'q' : 'b'} options={[{ v: 'b', l: 'Browse' }, { v: 'q', l: 'Quiz me' }]} onChange={(v) => { setQuiz(v === 'q'); setAns(null); }} /></div>
      {!quiz && <Chips label="Shape" items={PATS.map((p) => ({ v: p.id, l: p.name }))} value={id} onPick={setId} />}
      <ToneBar className="my-3" />
      <div className="grid gap-4 sm:grid-cols-2">
        <SkinPatch lesions={P.lesions} mm={P.mm} title={show ? `${P.name} pattern` : 'Pattern to name'}>
          {P.paths?.map((p) => <g key={p.d}><path d={p.d} fill="none" stroke="#000" strokeOpacity={0.14} strokeWidth={p.w} strokeLinecap="round" transform="translate(1.5 2)" /><path d={p.d} fill="none" stroke={lesionColor(tone, p.hue, 0.8)} strokeWidth={p.w} strokeLinecap="round" strokeLinejoin="round" /></g>)}
          {P.id === 'geometric' && <g><rect x={62} y={36} width={112} height={76} fill={lesionColor(tone, 'red', 0.75)} /><rect x={86} y={56} width={64} height={36} fill={lesionColor(tone, 'red', 0.25)} />{scatter(16, 6, { x: 64, y: 38, w: 108, h: 18 }, 2, 3.4, 1).map((p) => <circle key={p.seed} cx={p.x} cy={p.y} r={p.r} fill={mix(TONES[tone].base, '#fff3cf', 0.6)} />)}</g>}
        </SkinPatch>
        <div aria-live="polite">
          {!show ? <div className="grid gap-2">{opts.map((o) => <button key={o} type="button" onClick={() => setAns(o)} className="rounded-xl border p-2 text-sm font-medium hover:border-primary">{nameOf(o)}</button>)}</div> : <>
            {quiz && <p className={cn('mb-1 font-semibold', ans === P.id ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>{ans === P.id ? 'Right' : `You said ${nameOf(ans ?? '')}`}</p>}
            <div className="text-lg font-semibold">{P.name}</div>
            <p className="text-sm">{P.means}</p>
            <ul className="mt-2 list-disc pl-5 text-sm">{P.dx.map(([t, l]) => <li key={l}><Go id={t}>{l}</Go></li>)}</ul>
            <p className="mt-2 rounded-xl bg-muted/60 p-2 text-sm"><b>Trap:</b> {P.trap}</p>
            {quiz && <Button className="mt-2" onClick={() => { setN(n + 1); setAns(null); }}>Next <ArrowRight className="h-4 w-4" /></Button>}
          </>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. tone-lab ───────────── */

interface Rash { id: string; name: string; go: string; mm: number; light: string; dark: string; stays: string; miss: string; make: (s: number, tone: number) => Lesion[] }
const spots = (n: number, seed: number, r0: number, r1: number, l: (p: { x: number; y: number; r: number; seed: number }) => Lesion) => scatter(n, seed, { x: 8, y: 8, w: 224, h: 140 }, r0, r1, 4).map(l);
const RASHES: Rash[] = [
  { id: 'ps', name: 'Plaque psoriasis', go: 'psoriasis', mm: 120, light: 'Salmon-pink plaque, silver-white scale.', dark: 'Violet, dark brown or gray plaque, gray scale. Often thicker and wider at first visit.', stays: 'Sharp edge, thick scale, elbows, knees, scalp.', miss: 'Severity scores count redness, so they read low on dark skin.', make: (s) => [{ k: 'plaque', x: 92, y: 74, r: 46, seed: 4, scale: 'silvery', s: 0.35 + 0.6 * s, aspect: 1.15 }, { k: 'plaque', x: 190, y: 112, r: 25, seed: 8, scale: 'silvery', s: 0.35 + 0.6 * s }] },
  { id: 'ad', name: 'Atopic dermatitis', go: 'atopic-dermatitis', mm: 100, light: 'Pink, poorly defined, scaly patches in the folds.', dark: 'Violet, ashen gray or dark brown. Follicular papules and thick lichenified skin, often on the outer side of the limbs.', stays: 'Itch, scratch marks, dry skin around it.', miss: 'Looks like "just dry, dark skin". Ask about sleep and itch, and feel the texture.', make: (s, t) => [{ k: 'lichenified', x: 122, y: 80, r: 54, seed: 5, irr: 0.25, hue: t > 2 ? 'brown' : 'red', s: 0.35 + 0.6 * s, aspect: 1.4, scale: 'fine' }, ...spots(t > 2 ? 26 : 9, 12, 3, 5, (p) => ({ k: 'papule', x: p.x, y: p.y, r: p.r, seed: p.seed, s: 0.3 + 0.5 * s })), { k: 'excoriation', x: 130, y: 70, r: 26, rot: -22, seed: 3 }] },
  { id: 'cell', name: 'Cellulitis', go: 'cellulitis', mm: 200, light: 'Spreading bright red, shiny skin.', dark: 'Dusky violet-brown or simply darker, taut and shiny. Color may be almost absent.', stays: 'Heat, swelling, tenderness, one side only.', miss: 'Compare with the other leg by touch, and mark the edge of the warmth, not of the color.', make: (s) => [{ k: 'macule', x: 126, y: 82, r: 62, soft: true, irr: 0.3, seed: 9, s: 0.3 + 0.55 * s, aspect: 1.45 }, { k: 'macule', x: 120, y: 80, r: 40, soft: true, irr: 0.25, seed: 11, s: 0.4 + 0.55 * s, aspect: 1.4 }] },
  { id: 'em', name: 'Erythema migrans', go: 'tick-spirochete-myco', mm: 160, light: 'Pink to red ring or even red oval, over 5 cm.', dark: 'A bruise-like or faint brown oval, the ring hard to see.', stays: 'Over 5 cm, flat, grows over days, no itch, no scale.', miss: 'In Medicare data 34% of Black and 9% of White patients already had nerve disease at diagnosis.', make: (s) => [{ k: 'macule', x: 120, y: 80, r: 60, seed: 3, s: 0.15 + 0.3 * s, aspect: 1.2, soft: true }, { k: 'ring', x: 120, y: 80, r: 62, seed: 3, s: 0.2 + 0.6 * s, aspect: 1.2 }, { k: 'macule', x: 120, y: 80, r: 8, seed: 6, s: 0.8 }] },
  { id: 'urt', name: 'Urticaria', go: 'urticaria', mm: 120, light: 'Pale or pink wheals in a red flare.', dark: 'Raised, skin-colored or slightly darker wheals. The flare may not show.', stays: 'Soft swelling, no scale, gone from that spot within a day.', miss: 'Light from the side shows the edge. Ask for the patient\'s own photo.', make: (s) => spots(4, 21, 22, 34, (p) => ({ k: 'wheal', x: p.x, y: p.y, r: p.r, seed: p.seed, irr: 0.25, s, aspect: 1.1 })) },
  { id: 'morb', name: 'Morbilliform rash', go: 'drug-rash', mm: 100, light: 'Red macules and papules, merging on the trunk.', dark: 'Darker brown to violet fine papules: felt sooner than seen.', stays: 'Trunk first, both sides, starting 1 to 4 weeks after a new drug.', miss: 'Run the palm over the back: a new sandpaper feel is the rash.', make: (s) => spots(60, 31, 4, 8, (p) => ({ k: p.seed % 3 ? 'macule' : 'papule', x: p.x, y: p.y, r: p.r, seed: p.seed, irr: 0.25, s: 0.25 + 0.6 * s })) },
  { id: 'tin', name: 'Tinea corporis', go: 'tinea', mm: 80, light: 'Red ring with fine scale on the edge.', dark: 'Brown to violet ring, scale white to gray, center often darker for months.', stays: 'Scale at the leading edge. KOH works the same on every tone.', miss: 'The dark center is old pigment, not active fungus.', make: (s, t) => [{ k: 'ring', x: 118, y: 80, r: 54, seed: 6, scale: 'leading', s: 0.35 + 0.6 * s }, ...(t > 2 ? [{ k: 'macule', x: 118, y: 80, r: 34, hue: 'brown', s: 0.3 + 0.3 * s, soft: true, seed: 4 } as Lesion] : [])] },
  { id: 'target', name: 'Erythema multiforme', go: 'em-rime', mm: 60, light: 'Red outer ring, pale middle ring, dusky center.', dark: 'Dark brown to purple rings. The pale ring stands out less, the raised edge more.', stays: 'Three zones, raised edge, hands and outer limbs.', miss: 'Tilt the light and count the zones by relief.', make: () => [{ k: 'target', x: 74, y: 64, r: 34, seed: 3 }, { k: 'target', x: 162, y: 58, r: 26, seed: 8 }, { k: 'target', x: 132, y: 118, r: 30, seed: 12 }] },
  { id: 'purp', name: 'Purpura', go: 'fever-purpura', mm: 60, light: 'Bright red to purple dots that do not fade.', dark: 'Near-black dots, easily lost. Look at palms, soles, inside of the mouth and inner eyelids.', stays: 'Does not blanch. Raised in vasculitis.', miss: 'Fever with non-blanching spots is an emergency on every tone.', make: (s) => spots(34, 44, 3, 9, (p) => ({ k: 'purpura', x: p.x, y: p.y, r: p.r, seed: p.seed, irr: 0.3, s: 0.45 + 0.5 * s })) },
  { id: 'vit', name: 'Vitiligo', go: 'vitiligo', mm: 120, light: 'Milk-white patch, easily missed before a tan.', dark: 'Milk-white patch, visible across the room.', stays: 'Sharp edge, no scale, bright under Wood lamp.', miss: 'On very light skin use the Wood lamp. On dark skin tell it from pale, scaly, only lighter pityriasis alba.', make: (s) => [{ k: 'macule', x: 98, y: 72, r: 44, hue: 'white', irr: 0.3, seed: 14, s: 0.4 + 0.6 * s, aspect: 1.2 }, { k: 'macule', x: 186, y: 116, r: 24, hue: 'white', irr: 0.25, seed: 3, s: 0.4 + 0.6 * s }] },
];
function ToneLab() {
  const [id, setId] = useState('ps'); const [s, setS] = useState(70); const [quiz, setQuiz] = useState(false); const [n, setN] = useState(1); const [ans, setAns] = useState<string | null>(null); const [gray, setGray] = useState(false);
  const R = quiz ? RASHES[shuffle(RASHES.map((_, i) => i), 7 + Math.floor((n - 1) / RASHES.length))[(n - 1) % RASHES.length]] : RASHES.find((r) => r.id === id) ?? RASHES[0];
  const opts = useMemo(() => shuffle([R.id, ...shuffle(RASHES.filter((x) => x.id !== R.id).map((x) => x.id), n + 9).slice(0, 3)], n * 23 + 1), [R.id, n]);
  const show = !quiz || !!ans; const quizTone = (n * 5 + 3) % 6; const nm = (x: string | null) => RASHES.find((r) => r.id === x)?.name ?? '';
  return (
    <Frame id="tone-lab" title="One rash, six skin tones" sub="The disease does not change. The color you see does. Learn which signs you can lean on." src={['fd-adsoc', 'fd-pssoc', 'fd-msdlesion', 'fd-lyme21', 'fd-nhs']}>
      <div className="mb-3"><Segmented value={quiz ? 'q' : 'b'} options={[{ v: 'b', l: 'All six tones' }, { v: 'q', l: 'Quiz: one tone' }]} onChange={(v) => { setQuiz(v === 'q'); setAns(null); }} /></div>
      {!quiz && <Chips label="Rash" items={RASHES.map((r) => ({ v: r.id, l: r.name }))} value={id} onPick={setId} />}
      <div className={cn('mt-3 grid gap-2', quiz && !ans ? 'mx-auto max-w-md grid-cols-1' : 'grid-cols-2 sm:grid-cols-3')} style={gray ? { filter: 'grayscale(1)' } : undefined}>
        {(quiz && !ans ? [quizTone] : [0, 1, 2, 3, 4, 5]).map((t) => (
          <figure key={t}><SkinPatch lesions={R.make(s / 100, t)} tone={t} mm={R.mm} title={show ? `${R.name} on ${TONES[t].name} skin` : `Rash on ${TONES[t].name} skin`} /><figcaption className="mt-0.5 text-center text-xs text-muted-foreground">{TONES[t].name}</figcaption></figure>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Strength of the inflammation" value={s} min={0} max={100} step={5} unit="%" onChange={setS} hint="Watch how much must happen before the darkest skin shows a color change" />
        <Toggle label="Take the color away" on={gray} onChange={setGray} hint="What is left is what works on every tone: edge, scale, relief, grouping" />
      </div>
      <div className="mt-3" aria-live="polite">
        {!show ? <div className="grid grid-cols-2 gap-2">{opts.map((o) => <button key={o} type="button" onClick={() => setAns(o)} className="rounded-xl border p-2 text-sm font-medium hover:border-primary">{nm(o)}</button>)}</div>
          : <div className="rounded-xl border p-3">
            <div className="font-semibold">{quiz && (ans === R.id ? 'Right: ' : `Not ${nm(ans).toLowerCase()}: `)}<Go id={R.go}>{R.name}</Go></div>
            <Row k="Light skin">{R.light}</Row><Row k="Dark skin">{R.dark}</Row><Row k="What stays">{R.stays}</Row><Row k="Missed when">{R.miss}</Row>
            {quiz && <Button className="mt-2" onClick={() => { setN(n + 1); setAns(null); }}>Next <ArrowRight className="h-4 w-4" /></Button>}
          </div>}
      </div>
    </Frame>
  );
}

/* ───────────── 8. blanch-test ───────────── */

const GLASS: { id: string; name: string; fade: number; mm: number; why: string; next: string; go: string; make: (k: number, tone: number) => Lesion[] }[] = [
  { id: 'exan', name: 'Viral exanthem', fade: 0.95, mm: 60, go: 'exanthems', why: 'The blood is still inside wide vessels, so pressure empties them.', next: 'Blanching does not make a sick child well: meningococcal rash can start as one that blanches. Look again within hours.', make: (k) => spots(28, 5, 6, 12, (p) => ({ k: 'macule', x: p.x, y: p.y, r: p.r, seed: p.seed, irr: 0.25, s: 0.75 * k })) },
  { id: 'pet', name: 'Petechiae', fade: 0, mm: 40, go: 'fever-purpura', why: 'Red cells have left the vessel. Glass cannot push them back.', next: 'With fever: sepsis until shown otherwise. Without: count platelets.', make: () => spots(40, 8, 2.5, 5.5, (p) => ({ k: 'purpura', x: p.x, y: p.y, r: p.r, seed: p.seed })) },
  { id: 'vasc', name: 'Palpable purpura', fade: 0.25, mm: 60, go: 'vasculitis', why: 'Leaked blood stays. Only the inflamed rim around it fades a little.', next: 'Urine test for blood and protein, kidney function, drug and infection history.', make: (k) => spots(14, 13, 7, 14, (p) => ({ k: 'purpura', x: p.x, y: p.y, r: p.r, seed: p.seed, flare: 0.35 * k + 0.02, irr: 0.25 })) },
  { id: 'spider', name: 'Spider angioma', fade: 1, mm: 30, go: 'systemic-signs', why: 'One central arteriole feeds the legs. Press on the center and all legs empty, then refill from the middle.', next: 'A few in a healthy child or in pregnancy are common. Many, with palm erythema: liver.', make: (k) => [{ k: 'spider', x: 120, y: 80, r: Math.max(4, 58 * k), seed: 5 }] },
  { id: 'port', name: 'Port-wine stain', fade: 0.6, mm: 100, go: 'vascular-malformations', why: 'Dilated capillaries empty, but slowly and not fully.', next: 'Site decides the work-up, above all the forehead and upper lid.', make: (k) => [{ k: 'macule', x: 120, y: 80, r: 56, hue: 'violet', s: 0.65 * k, irr: 0.3, seed: 4, aspect: 1.3 }] },
  { id: 'sarc', name: 'Sarcoid papules', fade: 0.7, mm: 40, go: 'granulomas-nodosum', why: 'Glass clears the blood and a yellow-brown color stays: the granuloma itself ("apple jelly"). Harder to see on dark skin.', next: 'Biopsy. Lupus vulgaris (skin tuberculosis) looks the same under glass.', make: (k) => spots(8, 17, 11, 17, (p) => ({ k: 'papule', x: p.x, y: p.y, r: p.r, seed: p.seed, hue: k < 0.6 ? 'yellow' : 'red', s: 0.7 })) },
  { id: 'pih', name: 'Dark spots after acne', fade: 0, mm: 60, go: 'dark-spots', why: 'This is melanin. It does not blanch, and it is not blood either.', next: 'A sign that does not blanch is blood or pigment. Age, color and site tell which.', make: () => spots(9, 23, 7, 13, (p) => ({ k: 'macule', x: p.x, y: p.y, r: p.r, seed: p.seed, hue: 'brown', soft: true, s: 0.8 })) },
];
function BlanchTest() {
  const [id, setId] = useState('exan'); const [press, setPress] = useState(0); const [guess, setGuess] = useState<string | null>(null);
  const G = GLASS.find((g) => g.id === id) ?? GLASS[0]; const tone = clampTone(useProgress((s) => s.tone));
  const k = 1 - (press / 100) * G.fade; const truth = G.fade >= 0.55 ? 'yes' : 'no'; const done = !!guess && press >= 80;
  return (
    <Frame id="blanch-test" title="Press the glass" sub="Diascopy: a clear slide or the side of a drinking glass, pressed until the skin around it pales." src={['fd-nhs', 'fd-blood', 'fd-npiap']}>
      <Chips label="Lesion" items={GLASS.map((g) => ({ v: g.id, l: g.name }))} value={id} onPick={(v) => { setId(v); setPress(0); setGuess(null); }} />
      <ToneBar className="my-3" />
      <div className="grid gap-4 sm:grid-cols-2">
        <SkinPatch lesions={G.make(k, tone)} mm={G.mm} title={`${G.name} under ${press ? `glass pressed at ${press}%` : 'no pressure'}`}>
          {press > 0 && <g pointerEvents="none"><circle cx={120} cy={80} r={74} fill="#dff3ff" opacity={0.05 + (press / 100) * 0.16} /><circle cx={120} cy={80} r={74} fill="none" stroke="#e8f7ff" strokeWidth={4} opacity={0.75} /><path d="M66,52 Q88,22 124,18" stroke="#fff" strokeWidth={4} fill="none" opacity={0.6} strokeLinecap="round" /></g>}
        </SkinPatch>
        <div className="space-y-3">
          <Segmented label="Your guess: will it blanch?" value={guess ?? ''} options={[{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }]} onChange={setGuess} />
          <Slider label="Pressure on the glass" value={press} min={0} max={100} step={5} unit="%" onChange={setPress} hint={guess ? 'Press to at least 80%' : 'Guess first, then press'} />
          <div aria-live="polite">{done && <Verdict tone={guess === truth ? 'ok' : 'warn'} title={truth === 'yes' ? (G.fade > 0.9 ? 'It blanches' : 'It blanches in part') : 'It does not blanch'}><p>{G.why}</p><p className="mt-1">{G.next} <Go id={G.go}>More</Go></p></Verdict>}</div>
        </div>
      </div>
      <p className="mt-3 rounded-xl bg-muted/60 p-2 text-sm"><b>{tone >= 4 ? 'On this tone' : 'On dark skin'}:</b> blanching is hard to see because the erythema was hard to see. Test where there is little pigment: palms, soles, inside of the mouth, whites of the eyes, inner eyelids. For a pressure injury compare warmth and firmness with the skin next to it.</p>
    </Frame>
  );
}

/* ───────────── 9. normal-or-not ───────────── */

const VARIANTS: SortItem[] = [
  { text: 'A 24-year-old Black woman has a straight line down the front of each upper arm where darker outer skin meets lighter inner skin. It has been there for years.', bucket: 'normal', why: 'Futcher (Voigt) line, a pigmentary demarcation line. Eight types are described, all without symptoms.' },
  { text: 'A 52-year-old Black man has thin, even brown lines along several fingernails. Both thumbs and three fingers have them.', bucket: 'normal', why: 'Longitudinal melanonychia in several nails. Almost all Black patients have it by age 50.' },
  { text: 'One new brown-black band on the thumbnail of a 60-year-old Black woman. In 6 months it went from 2 to 5 mm and the cuticle is now dark.', bucket: 'disease', why: 'One nail, growing, pigment on the nail fold: nail matrix biopsy for melanoma.' },
  { text: 'Dark creases on both palms of a well 30-year-old with brown skin, unchanged since childhood.', bucket: 'normal', why: 'Palm creases are often darker in darker skin.' },
  { text: 'A teenager has new darkening of palm creases, gums and scars, with weight loss, salt craving and dizziness on standing.', bucket: 'disease', why: 'New and spreading pigment with these symptoms is primary adrenal insufficiency. Measure morning cortisol and ACTH now.' },
  { text: 'Patchy brown pigment on the gums of a healthy 8-year-old Black girl, on both sides and present for years.', bucket: 'normal', why: 'Physiologic gum pigment: symmetrical, stable, no swelling.' },
  { text: 'A slate-gray flat patch over the sacrum of a newborn with brown skin.', bucket: 'normal', why: 'Dermal melanocytosis. Record size and site on the first day so nobody takes it for a bruise later.' },
  { text: 'A pregnant Black woman notices a sharp line down the back of both thighs and calves, darker outside and lighter inside.', bucket: 'normal', why: 'Type B demarcation line. It appears in about 14% of Black women during pregnancy.' },
  { text: 'Yellow tint only at the outer corners of the whites of the eyes in a 70-year-old Black man. Palms and the underside of the tongue are not yellow.', bucket: 'normal', why: 'Fat and pigment in the conjunctiva. In jaundice the whole sclera, the palate and the area under the tongue turn yellow.' },
  { text: 'A dark, firm, warm area over the sacrum of a bed-bound patient with very dark skin. It does not blanch and feels different from the skin beside it.', bucket: 'disease', why: 'Stage 1 pressure injury, or deep tissue injury if purple or maroon. Take the weight off today.' },
  { text: 'Velvety dark thickening around the neck of an 11-year-old boy with obesity.', bucket: 'disease', why: 'Acanthosis nigricans, not dirt. Check for insulin resistance.' },
  { text: 'A dark, irregular, 9 mm patch on the heel of a 58-year-old Black man. It was not there two years ago.', bucket: 'disease', why: 'Acral melanoma until biopsy says otherwise. Soles and nails are the typical sites in dark skin.' },
];
function NormalOrNot() {
  return <Sorter id="normal-or-not" title="Normal variant or disease?" sub="Pigment has its own anatomy. Ask four things: how many, how even, since when, what else." src={['fd-pdl', 'fd-melanonychia', 'fd-icterus', 'fd-npiap']} items={VARIANTS} buckets={[{ id: 'normal', label: 'Normal variant', hue: 150, hint: 'Name it, write it down, no test' }, { id: 'disease', label: 'Act on it', hue: 350, hint: 'Test, treat or biopsy' }]} />;
}

/* ───────────── 10. body-atlas ───────────── */

const list = (a: string[]) => a.map((x) => REGION_NAME[x] ?? x).join(', ');
function BodyAtlas() {
  const [mode, setMode] = useState<'sites' | 'disease'>('sites'); const [age, setAge] = useState<AtlasAge>('adult');
  const [picked, setPicked] = useState<string[]>(['elbow', 'knee', 'scalp']); const [id, setId] = useState('ad');
  const ranked = useMemo(() => rankAtlas(picked, age).slice(0, 6), [picked, age]);
  const [open, setOpen] = useState<string | null>(null); const shown = ranked.find((r) => r.item.id === open);
  const D = ATLAS.find((a) => a.id === id) ?? ATLAS[0]; const map = D.ages[age]; const ages = (['infant', 'child', 'adult'] as AtlasAge[]).filter((a) => D.ages[a]);
  const toggle = (r: string) => { setOpen(null); setPicked((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r])); };
  return (
    <Frame id="body-atlas" title="Body atlas: site makes the short list" sub={`Pick sites and rank ${ATLAS.length} diseases, or pick a disease and see its map move with age.`} src={['fd-aafp1', 'fd-aafp2', 'fd-aapad', 'fd-airborne']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented value={mode} options={[{ v: 'sites', l: 'Sites to disease' }, { v: 'disease', l: 'Disease to sites' }]} onChange={(m) => setMode(m)} />
        <Segmented value={age} options={[{ v: 'infant', l: 'Infant' }, { v: 'child', l: 'Child' }, { v: 'adult', l: 'Adult' }]} onChange={(a) => { setAge(a); setOpen(null); }} />
      </div>
      <ToneBar className="my-3" />
      {mode === 'sites' ? <>
        <Chips label="Try" items={[{ v: 'palm sole', l: 'Palms and soles' }, { v: 'antecubital popliteal nape', l: 'Folds' }, { v: 'elbow knee scalp', l: 'Outer side' }, { v: 'cheeks forehead forearmB handB', l: 'Light-exposed' }, { v: 'axilla groin', l: 'Skin on skin' }, { v: 'wrist ankle', l: 'Wrists and ankles' }]} onPick={(v) => { setPicked(v.split(' ')); setOpen(null); }} />
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div className="min-w-0"><BodyMap age={age} title="Tap every site that is involved" chosen={picked} marks={Object.fromEntries(picked.map((p) => [p, 0.8]))} onPick={toggle} />
            <div className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>{picked.length ? list(picked) : 'Nothing picked yet'}</span><button type="button" onClick={() => setPicked([])} className="shrink-0 rounded-full border px-2 py-0.5">Clear</button></div></div>
          <div aria-live="polite" className="space-y-1.5">
            {ranked.length === 0 && <Verdict tone="info" title={picked.length ? 'No disease in this atlas starts there at this age' : 'Tap the chart'}>{picked.length ? 'Try another age or add a site.' : 'Each tap changes the ranking.'}</Verdict>}
            {ranked.map((r) => (
              <button key={r.item.id} type="button" aria-expanded={open === r.item.id} onClick={() => setOpen(open === r.item.id ? null : r.item.id)} className="block w-full rounded-xl border p-2 text-left text-sm transition hover:border-primary">
                <span className="flex items-center justify-between gap-2"><b>{r.item.name}</b><span className="tabular-nums text-xs text-muted-foreground">fit {r.score}</span></span>
                <span className="mt-1 block h-1.5 rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${r.score}%` }} /></span>
                {open === r.item.id && <span className="mt-1.5 block text-xs">{r.item.why}{r.miss.length > 0 && <> <b>Also look at:</b> {list(r.miss)}.</>}{r.against.length > 0 && <> <b>Against it:</b> {list(r.against)} usually spared.</>}</span>}
              </button>
            ))}
            {shown && <p className="text-xs"><Go id={shown.item.topic}>Open the topic of {shown.item.name.toLowerCase()}</Go></p>}
            {ranked.length > 0 && <p className="text-xs text-muted-foreground">Fit is only the match of the map. How common a disease is, its shape and its speed come next.</p>}
          </div>
        </div>
      </> : <>
        <Chips label="Disease" items={ATLAS.map((a) => ({ v: a.id, l: a.name }))} value={id} onPick={(v) => { setId(v); const it = ATLAS.find((a) => a.id === v); if (it && !it.ages[age]) setAge((['child', 'adult', 'infant'] as AtlasAge[]).find((a) => it.ages[a]) ?? 'adult'); }} />
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <BodyMap age={age} title={`${D.name}, ${age}`} marks={map ?? {}} hue={D.hue ?? 'red'} />
          <div aria-live="polite">{map ? <div className="rounded-xl border p-3"><div className="font-semibold"><Go id={D.topic}>{D.name}</Go></div><p className="mt-1 text-sm">{D.why}</p>{D.note && <p className="mt-1 text-sm text-muted-foreground">{D.note}</p>}
            <Row k="Typical">{list(Object.keys(map).filter((x) => map[x] === 1))}</Row>{Object.values(map).some((x) => x < 1) && <Row k="Often too">{list(Object.keys(map).filter((x) => map[x] < 1))}</Row>}{D.spared && <Row k="Spared">{list(D.spared)}</Row>}</div>
            : <Verdict tone="info" title={`${D.name} is not mapped for this age`}>Choose {ages.join(' or ')}.</Verdict>}</div>
        </div>
      </>}
    </Frame>
  );
}

/* ───────────── 11. dermatome-blaschko ───────────── */

type Lines = 'derm' | 'bla' | 'clv';
const LEVELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'L1'];
const MARKS: Record<string, string> = { T4: 'nipple line', T6: 'lower end of the breastbone', T10: 'navel', L1: 'groin crease' };
const TW = 120, T0 = 14, TS = 13.4; // half trunk 60 wide, 12 bands
const yL = (i: number) => T0 + i * TS;
/** Paths on one view; s = -1 left of the picture, 1 right. Origin at the midline. */
const dermBand = (i: number, back: boolean, s: number) => { const a = yL(i), b = yL(i + 1); const d = back ? 7 : -3; return `M0,${a} Q${s * 34},${a + d * 0.3} ${s * 58},${a + d} L${s * 58},${b + d} Q${s * 34},${b + d * 0.3} 0,${b} Z`; };
const blaLine = (i: number, back: boolean, s: number) => { const y = T0 + 12 + i * 20; return back ? `M0,${y + 20} C${s * 10},${y - 6} ${s * 34},${y - 14} ${s * 58},${y + 8}` : `M0,${y + 10} C${s * 16},${y + 20} ${s * 22},${y - 16} ${s * 38},${y - 6} S${s * 50},${y + 16} ${s * 58},${y + 4}`; };
const clvLine = (i: number, back: boolean, s: number) => { const y = T0 + 4 + i * 20; return back ? `M0,${y} Q${s * 30},${y + 6} ${s * 58},${y + 20}` : `M0,${y + 16} Q${s * 30},${y + 14} ${s * 58},${y + 2}`; };
const pointOn = (kind: Lines, i: number, back: boolean, s: number, u: number): [number, number] => {
  const bez = (p0: number[], p1: number[], p2: number[], p3: number[], t: number): [number, number] => { const q = 1 - t; const f = (k: number) => q ** 3 * p0[k] + 3 * q * q * t * p1[k] + 3 * q * t * t * p2[k] + t ** 3 * p3[k]; return [f(0), f(1)]; };
  if (kind === 'derm') { const y = yL(i + 0.5); return [s * 58 * u, y + (back ? 7 : -3) * u * u]; }
  if (kind === 'clv') { const y = T0 + 4 + i * 20; const [a, b, c] = back ? [y, y + 6, y + 20] : [y + 16, y + 14, y + 2]; const q = 1 - u; return [2 * q * u * s * 30 + u * u * s * 58, q * q * a + 2 * q * u * b + u * u * c]; }
  const y = T0 + 12 + i * 20;
  if (back) return bez([0, y + 20], [s * 10, y - 6], [s * 34, y - 14], [s * 58, y + 8], u);
  return u < 0.6 ? bez([0, y + 10], [s * 16, y + 20], [s * 22, y - 16], [s * 38, y - 6], u / 0.6) : bez([s * 38, y - 6], [s * 54, y + 4], [s * 50, y + 16], [s * 58, y + 4], (u - 0.6) / 0.4);
};
const FOLLOW: { id: string; name: string; kind: Lines; go: string; hue: Hue; k: LesionKind; r: number; why: string }[] = [
  { id: 'zos', name: 'Herpes zoster', kind: 'derm', go: 'herpes-zoster', hue: 'red', k: 'vesicle', r: 2.4, why: 'Virus travels down one sensory nerve: a band on one side that stops at the midline, front and back at the same level.' },
  { id: 'ip', name: 'Incontinentia pigmenti', kind: 'bla', go: 'rare-genes', hue: 'brown', k: 'macule', r: 2.6, why: 'In girls half of the cells have the faulty X active. Blisters, then warty, then brown whorls in the lines those clones took in the embryo.' },
  { id: 'en', name: 'Epidermal nevus', kind: 'bla', go: 'birthmarks', hue: 'brown', k: 'papule', r: 2.4, why: 'One mutated skin clone: warty streaks from birth or early childhood along Blaschko lines.' },
  { id: 'ls', name: 'Lichen striatus', kind: 'bla', go: 'pityriasis-lichen', hue: 'red', k: 'papule', r: 1.9, why: 'A child gets a line of small papules within weeks. It fades by itself, leaving a pale streak on dark skin for months.' },
  { id: 'pr', name: 'Pityriasis rosea', kind: 'clv', go: 'pityriasis-lichen', hue: 'red', k: 'plaque', r: 3.8, why: 'Ovals lie along the cleavage lines: a tree pattern on the back, on both sides.' },
];
const LINE_TEXT: Record<Lines, [string, string]> = {
  derm: ['Dermatomes', 'Skin served by one spinal nerve. Bands on one side, stop at the midline, neighbors overlap.'],
  bla: ['Blaschko lines', 'Paths of skin cells in the embryo. V on the back, S or whorl on the flank, straight on the limbs. They follow no nerve and no vessel.'],
  clv: ['Cleavage lines', 'Direction of the collagen bundles. Cuts along them gape least. Pityriasis rosea lines up with them.'],
};
function DermatomeBlaschko() {
  const [kind, setKind] = useState<Lines>('derm'); const [lev, setLev] = useState(4); const [side, setSide] = useState<'l' | 'r'>('r'); const [dis, setDis] = useState('zos');
  const tone = clampTone(useProgress((s) => s.tone)); const T = TONES[tone];
  const F = FOLLOW.find((f) => f.id === dis); const on = F && F.kind === kind ? F : undefined; const both = on?.id === 'pr';
  const nLines = kind === 'derm' ? 12 : 7; const L = Math.min(lev, nLines - 1); const s = side === 'r' ? 1 : -1;
  const draw = (back: boolean) => {
    const S = back ? -s : s; const out: ReactElement[] = [];
    for (const q of [-1, 1]) for (let i = 0; i < nLines; i++) {
      const hit = i === L && q === S; const d = kind === 'derm' ? dermBand(i, back, q) : kind === 'bla' ? blaLine(i, back, q) : clvLine(i, back, q);
      const label = kind === 'derm' ? `${LEVELS[i]} ${back ? 'back' : 'front'}` : `line ${i + 1} ${back ? 'back' : 'front'}`;
      const tap = () => { setLev(i); setSide((back ? -q : q) === 1 ? 'r' : 'l'); };
      out.push(<path key={`${q}-${i}`} d={d} role="button" tabIndex={0} aria-label={label} aria-pressed={hit} onClick={tap} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } }} className="cursor-pointer outline-none focus-visible:stroke-[3px]"
        fill={kind === 'derm' ? (hit ? 'hsl(var(--primary) / .45)' : i % 2 ? 'hsl(210 80% 60% / .16)' : 'none') : 'none'} stroke={hit ? 'hsl(var(--primary))' : T.line} strokeWidth={kind === 'derm' ? 0.6 : hit ? 3 : 1.6} pointerEvents={kind === 'derm' ? 'all' : 'stroke'} />);
    }
    if (on) {
      const R = rng(on.id.length * 31 + L * 7 + (back ? 3 : 1)); const rows = both ? [0, 1, 2, 3, 4, 5, 6] : [L]; const sides = both ? [-1, 1] : [S];
      for (const i of rows) for (const q of sides) for (let n = 0; n < (both ? 3 : 15); n++) {
        const u = both ? 0.2 + n * 0.3 + R() * 0.1 : (n + 0.5 + R() * 0.4) / 16; const [x, y] = pointOn(kind, i, back, q, clamp(u, 0.02, 0.98)); const j = on.id === 'zos' ? 4.2 : 1.6; const X = x + (R() - 0.5) * j, Y = y + (R() - 0.5) * j;
        const slope = both ? (back ? 1 : -0.7) * q * 18 : 0;
        out.push(on.k === 'vesicle' ? <circle key={`s${i}${q}${n}`} cx={X} cy={Y} r={on.r} fill={mix(T.base, '#fff0c4', 0.55)} stroke={lesionColor(tone, 'red', 0.9)} strokeWidth={1.2} pointerEvents="none" /> : <ellipse key={`s${i}${q}${n}`} cx={X} cy={Y} rx={on.r * (both ? 1.5 : 1.15)} ry={on.r * (both ? 0.8 : 1)} transform={slope ? `rotate(${slope} ${X} ${Y})` : undefined} fill={lesionColor(tone, on.hue, 0.85)} pointerEvents="none" />);
      }
    }
    return out;
  };
  return (
    <Frame id="dermatome-blaschko" title="Nerve line, clone line or cleavage line?" sub="The same trunk chart under three maps. Tap a band or a line, or put a disease on it." src={['fd-derma', 'fd-mosaic', 'fd-aafp1']}>
      <Segmented value={kind} options={[{ v: 'derm', l: 'Dermatomes' }, { v: 'bla', l: 'Blaschko' }, { v: 'clv', l: 'Cleavage' }]} onChange={(k) => { setKind(k); setDis(FOLLOW.find((f) => f.kind === k)?.id ?? 'zos'); }} />
      <div className="mt-3"><Chips label="Disease" items={FOLLOW.map((f) => ({ v: f.id, l: f.name }))} value={dis} onPick={(v) => { const f = FOLLOW.find((x) => x.id === v); setDis(v); if (f) setKind(f.kind); }} /></div>
      <ToneBar className="my-3" />
      <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <svg viewBox="0 0 290 208" className="h-auto w-full" role="group" aria-label={`Trunk chart with ${LINE_TEXT[kind][0].toLowerCase()}`}>
          <title>{`Trunk chart with ${LINE_TEXT[kind][0].toLowerCase()}`}</title>
          {[false, true].map((back) => (
            <g key={String(back)} transform={`translate(${back ? 218 : 72} 0)`}>
              <rect x={-TW / 2} y={6} width={TW} height={182} rx={20} fill={T.base} stroke={T.line} />
              {draw(back)}
              <path d="M0,8 V186" stroke={T.line} strokeDasharray="3 3" strokeWidth={0.8} pointerEvents="none" />
              <text x={0} y={202} textAnchor="middle" fontSize={10} fill="currentColor" className="text-muted-foreground">{back ? 'back' : 'front'}</text>
            </g>
          ))}
          <text x={72 - TW / 2 - 4} y={100} fontSize={8} textAnchor="middle" fill="currentColor" className="text-muted-foreground" transform={`rotate(-90 ${72 - TW / 2 - 4} 100)`}>patient&apos;s right</text>
        </svg>
        <div className="space-y-2" aria-live="polite">
          <div className="rounded-xl border p-3 text-sm"><b>{LINE_TEXT[kind][0]}.</b> {LINE_TEXT[kind][1]}{kind === 'derm' && <p className="mt-1"><b>{LEVELS[L]}</b>{MARKS[LEVELS[L]] ? `: ${MARKS[LEVELS[L]]}` : ''}, on the patient&apos;s {side === 'r' ? 'left' : 'right'}.</p>}</div>
          {on && <Verdict tone="info" title={on.name}><p>{on.why} <Go id={on.go}>Topic</Go></p></Verdict>}
          <p className="text-xs text-muted-foreground">Quick test: straight band at one level, stops at the midline: nerve. Curls, V at the spine: clone. Ovals on both sides, slanting like branches: cleavage lines. The chart is a simplified drawing: borders differ between people.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 12. bsa-tool ───────────── */

const BSA_PRESETS: { l: string; age: AgeBand; p: Record<string, number> }[] = [
  { l: 'Toddler, scald on chest and arm', age: '1-4', p: { chest: 1, armF: 0.5, forearmF: 0.5, chin: 1 } },
  { l: 'Adult, elbows, knees, scalp', age: '15+', p: { elbow: 1, knee: 1, scalp: 0.5, scalpB: 0.5 } },
  { l: 'Infant, face and shins', age: '0', p: { cheeks: 1, forehead: 0.5, shin: 1, forearmB: 0.5 } },
];
function BsaTool() {
  const [age, setAge] = useState<AgeBand>('15+'); const [brush, setBrush] = useState<'1' | '0.5' | '0'>('1'); const [paint, setPaint] = useState<Record<string, number>>(BSA_PRESETS[1].p);
  const child = age !== '15+'; const fig: Age = age === '0' ? 'infant' : child ? 'child' : 'adult';
  const pct = paintedPercent(paint, age); const nines = ninesPercent(paint, age); const hands = pct / handShare(child); const swap = paintedPercent(paint, '15+');
  const tap = (id: string) => setPaint((p) => { const v = Number(brush); const q = { ...p }; if (v === 0 || p[id] === v) delete q[id]; else q[id] = v; return q; });
  return (
    <Frame id="bsa-tool" title="How much skin? Paint it" sub="Percent of body surface by Lund and Browder, by the rule of nines and by hands, live and by age." src={['fd-lund', 'fd-nines', 'fd-palm']}>
      <Chips label="Try" items={BSA_PRESETS.map((x) => ({ v: x.l, l: x.l }))} onPick={(l) => { const f = BSA_PRESETS.find((x) => x.l === l); if (f) { setAge(f.age); setPaint(f.p); } }} />
      <ToneBar className="my-3" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><BodyMap age={fig} marks={paint} title="Tap a region to paint it" onPick={tap} />
          <div className="mt-2 flex items-end gap-2"><div className="flex-1"><Segmented label="Brush" value={brush} options={[{ v: '1', l: 'Whole region' }, { v: '0.5', l: 'Half of it' }, { v: '0', l: 'Erase' }]} onChange={setBrush} /></div><Button variant="outline" onClick={() => setPaint({})} aria-label="Clear the chart"><RotateCcw className="h-4 w-4" /></Button></div>
          <p className="mt-1 text-xs text-muted-foreground">Left and right are painted together: for one side only use &quot;half&quot;.</p></div>
        <div className="space-y-3">
          <Segmented label="Age in years" value={age} options={AGE_BANDS} onChange={setAge} />
          <div className="grid grid-cols-3 gap-2" aria-live="polite"><Stat label="Lund and Browder" value={`${pct.toFixed(1)}%`} /><Stat label="Rule of nines" value={`${nines.toFixed(1)}%`} /><Stat label="Own hands" value={hands.toFixed(1)} /></div>
          <Verdict tone={child && Math.abs(pct - swap) >= 1.5 ? 'warn' : 'info'} title={child ? `The adult chart would say ${swap.toFixed(1)}%` : 'Adult: head 9, each arm 9, each leg 18, front 18, back 18, genital area 1'}>
            <p>{child ? 'A baby carries 19% of the surface on the head and 14% on each leg. An adult has 9% and 19%. Use the chart for the age.' : 'The rule of nines gives a fast first number. It cannot count half a region well.'}</p>
            <p className="mt-1">One hand of the patient, fingers closed and included, is about 1%: measured {handShare(child)}% in {child ? 'children' : 'adults'}. The palm without fingers is half of that.</p>
          </Verdict>
          <p className="text-xs text-muted-foreground">Formula: sum of region percent times painted share. The part totals come from the chart, and the split of a part into smaller map regions is ours. In burns count blistered or deeper skin only, not plain erythema: <Go id="burns-erythroderma">burns</Go>. In a rash count everything involved.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 13. scope-bench ───────────── */

type Draw = (R: () => number) => ReactNode;
const jit = (R: () => number, k: number) => (R() - 0.5) * k;
const cells = (R: () => number, op = 0.5, nuc = false) => <g fill="none" stroke="#8d9aa0" strokeWidth={1.1} opacity={op}>{Array.from({ length: 81 }, (_, i) => { const x = -110 + (i % 9) * 56 + (Math.floor(i / 9) % 2) * 26 + jit(R, 10), y = -110 + Math.floor(i / 9) * 52 + jit(R, 10); const p = Array.from({ length: 6 }, (__, k) => { const a = (k / 6) * 6.283 + 0.4; return `${(x + Math.cos(a) * (30 + jit(R, 7))).toFixed(1)},${(y + Math.sin(a) * (28 + jit(R, 7))).toFixed(1)}`; }).join(' '); return <g key={i}><polygon points={p} fill="#dfe6e4" fillOpacity={0.35} />{nuc && <circle cx={x} cy={y} r={5} fill="#8a6fb0" stroke="none" />}</g>; })}</g>;
function hypha(R: () => number, x: number, y: number, a: number, n: number, key: string, depth = 0): ReactElement[] {
  let d = `M${x.toFixed(1)},${y.toFixed(1)}`; const sep: ReactElement[] = []; const kids: ReactElement[] = []; let A = a;
  for (let i = 0; i < n; i++) { A += jit(R, 0.5); x += Math.cos(A) * 24; y += Math.sin(A) * 24; d += ` L${x.toFixed(1)},${y.toFixed(1)}`; const px = Math.cos(A + 1.571) * 3, py = Math.sin(A + 1.571) * 3; sep.push(<path key={`${key}s${i}`} d={`M${(x - px).toFixed(1)},${(y - py).toFixed(1)} L${(x + px).toFixed(1)},${(y + py).toFixed(1)}`} stroke="#3e6b5b" strokeWidth={1.2} />); if (depth < 1 && i > 1 && R() > 0.72) kids.push(...hypha(R, x, y, A + (R() > 0.5 ? 0.8 : -0.8), Math.ceil(n / 2), `${key}k${i}`, depth + 1)); }
  return [<path key={`${key}a`} d={d} fill="none" stroke="#3e6b5b" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />, <path key={`${key}b`} d={d} fill="none" stroke="#e9f4ee" strokeWidth={4.6} strokeLinejoin="round" strokeLinecap="round" />, ...sep, ...kids];
}
const yeast = (R: () => number, x: number, y: number, r: number, key: string, bud: boolean) => <g key={key} fill="#eaf4ef" stroke="#3e6b5b" strokeWidth={1.4}><ellipse cx={x} cy={y} rx={r} ry={r * 0.9} />{bud && <circle cx={x + r * 1.3} cy={y - r * 0.5 + jit(R, 4)} r={r * 0.55} />}</g>;
const FIELDS: { id: string; name: string; prep: string; key: string; next: string; go: string; near: string[]; draw: Draw }[] = [
  { id: 'derm', name: 'Dermatophyte hyphae', prep: 'KOH, scale from the edge', go: 'tinea', key: 'Long threads of even width with cross-walls and branches. They run straight across cell borders.', next: 'Treat as tinea. A culture is worth it for scalp and nail.', near: ['art', 'cand', 'mal'], draw: (R) => <>{cells(R)}{Array.from({ length: 6 }, (_, i) => hypha(R, -60 + i * 58, 20 + R() * 180, jit(R, 2.4), 9, `h${i}`))}</> },
  { id: 'cand', name: 'Candida', prep: 'KOH, scale or pustule', go: 'yeast', key: 'Oval budding yeasts beside pseudohyphae: chains pinched in at each joint like sausages.', next: 'Fits a moist fold with satellite pustules. Dry the fold and use a topical azole or nystatin.', near: ['derm', 'mal', 'art'], draw: (R) => <>{cells(R)}{Array.from({ length: 5 }, (_, i) => { let x = -40 + i * 70, y = 10 + R() * 150, a = 0.3 + R(); return <g key={i} fill="#eaf4ef" stroke="#3e6b5b" strokeWidth={1.4}>{Array.from({ length: 7 }, (__, k) => { a += jit(R, 0.4); x += Math.cos(a) * 20; y += Math.sin(a) * 20; return <ellipse key={k} cx={x} cy={y} rx={10.5} ry={3.4} transform={`rotate(${(a * 57.3).toFixed(0)} ${x} ${y})`} />; })}</g>; })}{Array.from({ length: 34 }, (_, i) => yeast(R, -80 + R() * 380, -80 + R() * 380, 4.6, `y${i}`, R() > 0.35))}</> },
  { id: 'mal', name: 'Malassezia', prep: 'KOH, fine scale from the chest', go: 'yeast', key: 'Short curved rods with clusters of round yeasts: "spaghetti and meatballs".', next: 'Pityriasis versicolor. Color takes months to return after the yeast is dead.', near: ['cand', 'derm', 'moll'], draw: (R) => <>{cells(R)}{Array.from({ length: 8 }, (_, i) => { const x = -70 + (i % 4) * 120 + jit(R, 40), y = -20 + Math.floor(i / 4) * 160 + jit(R, 60); return <g key={i}>{Array.from({ length: 13 }, (__, k) => yeast(R, x + jit(R, 46), y + jit(R, 46), 5.4, `m${i}-${k}`, false))}{Array.from({ length: 9 }, (__, k) => { const X = x + jit(R, 100), Y = y + jit(R, 90), a = R() * 6.28; return <path key={k} d={`M${X},${Y} q${Math.cos(a) * 9 + 4},${Math.sin(a) * 9 - 4} ${Math.cos(a) * 20},${Math.sin(a) * 20}`} fill="none" stroke="#3e6b5b" strokeWidth={4.4} strokeLinecap="round" />; })}</g>; })}</> },
  { id: 'art', name: 'Artifact, no fungus', prep: 'KOH, scale', go: 'tinea', key: 'Lines that follow the cell borders (mosaic), a clothing fiber without cross-walls, and bubbles with thick black rims.', next: 'Warm the slide, wait and look again. No thread that crosses cells means no proof of tinea.', near: ['derm', 'cand', 'norm'], draw: (R) => <>{cells(R, 1)}<path d={`M-40,${40 + R() * 60} C60,${-20 + R() * 40} 120,200 190,${90 + R() * 40} S280,40 300,120`} fill="none" stroke="#5f7fa8" strokeWidth={9} opacity={0.7} />{Array.from({ length: 11 }, (_, i) => <circle key={i} cx={-20 + R() * 280} cy={-20 + R() * 280} r={6 + R() * 12} fill="#f7fbfb" stroke="#1d2a2c" strokeWidth={3.4} />)}</> },
  { id: 'norm', name: 'Normal keratinocytes', prep: 'KOH, scale', go: 'skin-structure', key: 'Flat clear polygons without nuclei. Nothing crosses them.', next: 'Negative is not proof. Scrape again from the edge, more scale, if the story fits tinea.', near: ['art', 'derm', 'acan'], draw: (R) => cells(R, 0.9) },
  { id: 'mite', name: 'Scabies mite, eggs, droppings', prep: 'Mineral oil, burrow scraped', go: 'infestations', key: 'One of the three is enough: round mite with stubby legs, smooth oval eggs, brown pellets.', next: 'Treat the patient and everyone in the household the same day. A clean slide does not rule it out.', near: ['moll', 'art', 'cand'], draw: (R) => <>{cells(R, 0.35)}<g transform={`translate(${105 + jit(R, 30)} ${100 + jit(R, 24)}) rotate(${R() * 360})`}><g stroke="#5a4326" strokeWidth={4} strokeLinecap="round">{[-1, 1].map((q) => [[-26, 30], [-10, 40], [14, 38], [28, 26]].map(([x, y]) => <path key={`${q}${x}`} d={`M${x},${q * 22} L${x * 1.25},${q * y}`} />))}</g><ellipse rx={42} ry={32} fill="#d9bd84" stroke="#5a4326" strokeWidth={2} />{[-22, -8, 6, 20].map((x) => <path key={x} d={`M${x},-24 q5,24 0,48`} fill="none" stroke="#8a6b3c" strokeWidth={1} />)}<ellipse cx={-42} cy={0} rx={9} ry={8} fill="#c9a765" stroke="#5a4326" /></g>{[[30, 40], [176, 176], [200, 60]].map(([x, y]) => <ellipse key={x} cx={x + jit(R, 16)} cy={y + jit(R, 16)} rx={19} ry={11} fill="#f5ecd2" stroke="#7a6237" strokeWidth={1.6} />)}{Array.from({ length: 12 }, (_, i) => <ellipse key={i} cx={34 + R() * 60} cy={140 + R() * 40} rx={4} ry={2.6} fill="#6b3f1a" />)}</> },
  { id: 'tz', name: 'Multinucleated giant cells', prep: 'Tzanck smear, blister floor, Giemsa', go: 'herpes-zoster', key: 'Huge cells with many nuclei pressed into each other. Herpes simplex or varicella-zoster: the smear cannot tell which.', next: 'Send PCR for the type. Start antiviral treatment on the picture when it matters.', near: ['acan', 'moll', 'norm'], draw: (R) => <><rect x={-120} y={-120} width={460} height={460} fill="#f3e9f3" />{Array.from({ length: 16 }, (_, i) => { const x = -80 + (i % 4) * 120 + jit(R, 40), y = -70 + Math.floor(i / 4) * 112 + jit(R, 36); const n = (i + Math.floor(i / 4)) % 2 ? 7 : 1; const r = n > 1 ? 44 : 20; return <g key={i}><circle cx={x} cy={y} r={r} fill="#b9c4ea" stroke="#7d86bd" />{Array.from({ length: n }, (__, k) => <ellipse key={k} cx={x + (n > 1 ? Math.cos(k * 0.9) * 19 : 0)} cy={y + (n > 1 ? Math.sin(k * 0.9) * 19 : 0)} rx={n > 1 ? 12.5 : 8} ry={n > 1 ? 10.5 : 8} fill="#8c6bb5" stroke="#5b3f86" strokeWidth={1.6} />)}</g>; })}</> },
  { id: 'acan', name: 'Acantholytic cells', prep: 'Tzanck smear, blister floor, Giemsa', go: 'pemphigus', key: 'Single round cells that let go of each other: one big central nucleus with a pale halo.', next: 'Pemphigus: biopsy for histology and a second one beside the blister for immunofluorescence.', near: ['tz', 'moll', 'norm'], draw: (R) => <><rect x={-120} y={-120} width={460} height={460} fill="#f3e9f3" />{Array.from({ length: 42 }, (_, i) => { const x = -100 + (i % 7) * 70 + jit(R, 26), y = -90 + Math.floor(i / 7) * 74 + jit(R, 24); return <g key={i}><circle cx={x} cy={y} r={21} fill="#9fb0e0" stroke="#6470b0" strokeWidth={2} /><circle cx={x} cy={y} r={13.5} fill="#e3e6f7" /><circle cx={x} cy={y} r={10} fill="#8c6bb5" /></g>; })}</> },
  { id: 'moll', name: 'Molluscum bodies', prep: 'Squeezed core, KOH', go: 'warts-molluscum', key: 'Smooth, glassy ovals packed like eggs, larger than any cell around them, no nucleus and no buds.', next: 'Diagnosis made. Most children need no treatment.', near: ['mal', 'tz', 'mite'], draw: (R) => <>{cells(R, 0.35)}{Array.from({ length: 56 }, (_, i) => { const x = -100 + (i % 7) * 62 + jit(R, 20), y = -110 + Math.floor(i / 7) * 58 + jit(R, 18); return <g key={i}><ellipse cx={x} cy={y} rx={21} ry={17} fill="#e8d5c4" stroke="#9a7458" strokeWidth={1.6} /><ellipse cx={x - 6} cy={y - 6} rx={6} ry={3.4} fill="#fff" opacity={0.7} /></g>; })}</> },
  { id: 'endo', name: 'Endothrix hair', prep: 'KOH, plucked or broken scalp hair', go: 'tinea', key: 'Spores packed inside the shaft like a sack of marbles, wall of the hair whole.', next: 'Trichophyton tonsurans, the leading US cause of tinea capitis. No Wood lamp glow. Needs an oral drug.', near: ['ecto', 'derm', 'art'], draw: (R) => <g transform={`rotate(${jit(R, 50)} 110 110)`}>{[70, 150].map((y) => <g key={y}><rect x={-120} y={y - 24} width={460} height={48} fill="#a9794a" stroke="#5b3a1c" strokeWidth={2.4} />{Array.from({ length: 120 }, (_, i) => <circle key={i} cx={-114 + (i % 40) * 11.4 + jit(R, 3)} cy={y - 14 + Math.floor(i / 40) * 14 + jit(R, 4)} r={5} fill="#f0e2c8" stroke="#6d4a26" strokeWidth={1} />)}</g>)}</g> },
  { id: 'ecto', name: 'Ectothrix hair', prep: 'KOH, plucked or broken scalp hair', go: 'tinea', key: 'Small spores in a sleeve around the shaft. The hair inside is dark and clear of spores.', next: 'Microsporum, often from a kitten or puppy. Glows blue-green under Wood lamp.', near: ['endo', 'derm', 'mal'], draw: (R) => <g transform={`rotate(${jit(R, 50)} 110 110)`}>{[70, 158].map((y) => <g key={y}><rect x={-120} y={y - 15} width={460} height={30} fill="#7a5230" stroke="#4a2f16" strokeWidth={2} />{Array.from({ length: 190 }, (_, i) => { const s = i % 2 ? 1 : -1; return <circle key={i} cx={-116 + R() * 450} cy={y + s * (17 + R() * 11)} r={3} fill="#eaf4ef" stroke="#3e6b5b" strokeWidth={0.9} />; })}</g>)}</g> },
];
const TESTS_AT_BENCH = [
  { v: 'koh', l: 'KOH, foot', sens: 0.733, spec: 0.425, say: 'Tinea pedis, 460 patients, against clinical judgment at 6 weeks' },
  { v: 'scr', l: 'Scabies scraping', sens: 0.46, spec: 1, say: '125 patients with suspected scabies' },
  { v: 'dsc', l: 'Scabies dermoscopy', sens: 0.83, spec: 0.46, say: 'Same 125 patients' },
  { v: 'tz', l: 'Tzanck smear', sens: 0.769, spec: 1, say: 'Herpes simplex and zoster, 98 patients, against PCR' },
];
function ScopeBench() {
  const [n, setN] = useState(1); const [focus, setFocus] = useState(10); const [obj, setObj] = useState<'10' | '40'>('10'); const [ans, setAns] = useState<string | null>(null); const [score, setScore] = useState(0);
  const [test, setTest] = useState('scr'); const [pre, setPre] = useState(60);
  const q = useMemo(() => { const F = FIELDS[shuffle(FIELDS.map((_, i) => i), 3 + Math.floor((n - 1) / FIELDS.length) * 19)[(n - 1) % FIELDS.length]]; const R = rng(n * 4001 + 77); const best = 30 + Math.round(R() * 50); return { F, best, pic: F.draw(R), opts: shuffle([F.id, ...F.near], n * 29 + 4) }; }, [n]);
  const blur = Math.min(7, Math.abs(focus - q.best) / 7); const sharp = blur < 0.6; const nameOf = (id: string) => FIELDS.find((f) => f.id === id)?.name ?? id;
  const O = Number(obj); const B = TESTS_AT_BENCH.find((t) => t.v === test) ?? TESTS_AT_BENCH[0]; const miss = FIELDS.find((f) => f.id === ans);
  return (
    <Frame id="scope-bench" title="At the microscope" sub="A new generated slide each time. Bring it into focus, then name it." src={['fd-kohtech', 'fd-koh10', 'fd-walter11', 'fd-tzanck07']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 220 220" className="mx-auto h-auto w-full max-w-sm" role="img" aria-label={ans ? q.F.name : `Slide ${n}: ${q.F.prep}`}>
            <title>{ans ? q.F.name : `Slide ${n}: ${q.F.prep}`}</title>
            <defs><clipPath id="fd-scope"><circle cx={110} cy={110} r={102} /></clipPath><filter id="fd-focus" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={blur} /></filter></defs>
            <circle cx={110} cy={110} r={109} fill="#0b0d0f" />
            <g clipPath="url(#fd-scope)"><rect width={220} height={220} fill="#eef3ec" /><g filter="url(#fd-focus)"><g transform={O === 40 ? 'translate(110 110) scale(1.25) translate(-110 -110)' : 'translate(110 110) scale(.52) translate(-110 -110)'}>{q.pic}</g></g></g>
          </svg>
          <Slider label="Focus" value={focus} min={0} max={100} onChange={setFocus} hint={sharp ? 'Sharp' : focus < q.best ? 'Turn up' : 'Turn down'} />
          <div className="mt-2"><Segmented label="Objective" value={obj} options={[{ v: '10', l: '10×: scan' }, { v: '40', l: '40×: confirm' }]} onChange={setObj} /></div>
          <p className="mt-1 text-xs text-muted-foreground">With a 10× eyepiece: {magnification(10, O)}× and a field about {fieldWidth(20, O)} mm wide (field number 20). Zoom in the drawing is compressed.</p>
        </div>
        <div aria-live="polite">
          <div className="mb-2 flex justify-between text-xs text-muted-foreground"><span>Slide {n}</span><span>{score} right</span></div>
          <p className="rounded-xl bg-muted/60 p-2 text-sm"><b>Prepared as:</b> {q.F.prep}</p>
          <div className="mt-2 grid gap-2">{q.opts.map((o) => <button key={o} type="button" disabled={!!ans} onClick={() => { setAns(o); if (o === q.F.id) setScore((x) => x + 1); }} className={cn('rounded-xl border p-2 text-left text-sm font-medium transition', !ans && 'hover:border-primary', ans && o === q.F.id && 'ring-2 ring-emerald-500', ans === o && o !== q.F.id && 'ring-2 ring-rose-500')}>{nameOf(o)}</button>)}</div>
          {ans && <div className="mt-3 space-y-2"><Verdict tone={ans === q.F.id ? 'ok' : 'warn'} title={q.F.name}><p>{q.F.key}</p>{ans !== q.F.id && miss && <p className="mt-1">{miss.name} would show: {miss.key.charAt(0).toLowerCase() + miss.key.slice(1)}</p>}<p className="mt-1"><b>Next:</b> {q.F.next} <Go id={q.F.go}>Topic</Go></p></Verdict>
            <Button onClick={() => { setN(n + 1); setAns(null); setFocus((q.best + 47) % 100); }}>Next slide <ArrowRight className="h-4 w-4" /></Button></div>}
        </div>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="font-semibold">What a negative slide is worth</div>
        <div className="mt-2 grid gap-3 sm:grid-cols-2"><Segmented value={test} options={TESTS_AT_BENCH.map((t) => ({ v: t.v, l: t.l }))} onChange={setTest} /><Slider label="Chance before the test" value={pre} min={5} max={95} step={5} unit="%" onChange={setPre} /></div>
        <div className="mt-2 grid grid-cols-2 gap-2"><Stat label="If positive" value={`${Math.round(afterTest(pre / 100, B.sens, B.spec, true) * 100)}%`} /><Stat label="If negative" value={`${Math.round(afterTest(pre / 100, B.sens, B.spec, false) * 100)}%`} /></div>
        <p className="mt-2 text-xs text-muted-foreground">Sensitivity {Math.round(B.sens * 100)}%, specificity {Math.round(B.spec * 100)}%. {B.say}.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 14. biopsy-picker ───────────── */

type Spot = 'center' | 'edge' | 'near' | 'far';
const SPOT: Record<Spot, { l: string; x: number; y: number }> = { center: { l: 'Center of the lesion', x: 92, y: 80 }, edge: { l: 'Edge, half in half out', x: 137, y: 80 }, near: { l: 'Normal-looking skin 2 to 4 mm from it', x: 159, y: 62 }, far: { l: 'Normal skin far away', x: 222, y: 128 } };
interface Bx { id: string; name: string; go: string; lesion: Lesion; tech: string; depth: 'shave' | 'scoop' | 'punch' | 'excision'; he: Partial<Record<Spot, string>>; best: Spot; dif?: { best: Spot; why: string; see: string }; trap: string }
const BX: Bx[] = [
  { id: 'bp', name: 'Bullous pemphigoid', go: 'pemphigoid', lesion: { k: 'bulla', x: 92, y: 80, r: 44, seed: 4, flare: 0.2 }, tech: '4 mm punch or a small ellipse over the edge of a fresh small blister', depth: 'punch', best: 'edge', he: { edge: 'The roof stays attached on the intact side, so the level of the split can be read.', center: 'The roof falls off and the level is lost.' }, dif: { best: 'near', why: 'Antibodies are whole in skin beside the blister. In the blister they are digested.', see: 'line of IgG and C3 along the junction' }, trap: 'A lower-leg specimen gives more false-negative immunofluorescence. Use the trunk or arm.' },
  { id: 'pv', name: 'Pemphigus', go: 'pemphigus', lesion: { k: 'flaccid', x: 92, y: 80, r: 44, seed: 6 }, tech: 'Punch or shave over the edge of an early erosion or blister', depth: 'punch', best: 'edge', he: { edge: 'Shows the split just above the basal cells.', center: 'An erosion center has no epidermis to read.' }, dif: { best: 'near', why: 'IgG between the cells is present in skin that looks normal.', see: 'net of IgG between the cells' }, trap: 'Two minutes in formalin destroy the immunofluorescence. Never let the second piece touch the first jar.' },
  { id: 'dh', name: 'Dermatitis herpetiformis', go: 'pemphigoid', lesion: { k: 'papule', x: 92, y: 80, r: 24, seed: 8, flare: 0.6 }, tech: 'Punch of an unscratched vesicle or papule', depth: 'punch', best: 'center', he: { center: 'Neutrophils in the papillary tips.', edge: 'Possible. A whole small lesion is better.' }, dif: { best: 'near', why: 'Normal skin 1 to 3 mm from a blister. In the lesion neutrophils clear the IgA.', see: 'grains of IgA in the papillary tips' }, trap: 'Take blood before a gluten-free diet starts: the antibodies clear on it. IgA in the skin fades much more slowly.' },
  { id: 'vasc', name: 'Small-vessel vasculitis', go: 'vasculitis', lesion: { k: 'purpura', x: 92, y: 80, r: 30, seed: 5, irr: 0.25 }, tech: '4 mm punch through the center of a fresh palpable spot', depth: 'punch', best: 'center', he: { center: 'The inflamed venules sit under the middle of the spot.', edge: 'Fewer vessels, more misses.' }, dif: { best: 'center', why: 'Lesional, and new: immune complexes are cleared within days.', see: 'IgA, or IgM and C3, in vessel walls' }, trap: 'Age of the spot decides. Circle a new one with a pen and take it the next day.' },
  { id: 'dle', name: 'Discoid lupus', go: 'cutaneous-lupus', lesion: { k: 'plaque', x: 92, y: 80, r: 44, seed: 9, scale: 'keratotic' }, tech: '4 mm punch of an established, active part', depth: 'punch', best: 'center', he: { center: 'Active, not scarred skin shows the interface change and deep infiltrate.', edge: 'The active border also works.' }, dif: { best: 'center', why: 'Lesional and old: deposits show best after 6 months.', see: 'granular band at the junction' }, trap: 'Burnt-out white scar has nothing left to read.' },
  { id: 'en', name: 'Erythema nodosum (panniculitis)', go: 'granulomas-nodosum', lesion: { k: 'nodule', x: 92, y: 80, r: 42, seed: 11, soft: true }, tech: 'Deep incision or ellipse that brings up fat', depth: 'excision', best: 'center', he: { center: 'The septa between the fat lobules carry the diagnosis.', edge: 'Less inflamed fat.' }, trap: 'A small punch leaves the fat in the wound. Add tissue for culture when infection is possible.' },
  { id: 'mm', name: 'Suspected melanoma', go: 'melanoma', lesion: { k: 'macule', x: 92, y: 80, r: 34, hue: 'black', irr: 0.45, seed: 15, s: 0.8 }, tech: 'The whole lesion: narrow excision, or a deep scoop below its base, with 1 to 3 mm around it', depth: 'scoop', best: 'edge', he: { edge: 'Take it all, with a narrow rim: edge to edge and below the base.', center: 'A piece from the middle can miss the invasive part and the true thickness.' }, trap: 'A superficial shave cuts through the depth, and depth sets the treatment.' },
  { id: 'bcc', name: 'Suspected basal cell carcinoma', go: 'bcc', lesion: { k: 'pearly', x: 92, y: 80, r: 34, seed: 7 }, tech: 'Shave or 3 to 4 mm punch', depth: 'shave', best: 'center', he: { center: 'Solid tumor, outside the crust or ulcer.', edge: 'The rolled border works well too.' }, trap: 'The middle of an ulcerated one is only crust and slough.' },
  { id: 'rash', name: 'Scaly rash, eczema or psoriasis?', go: 'psoriasis', lesion: { k: 'plaque', x: 92, y: 80, r: 46, seed: 3, scale: 'silvery' }, tech: '4 mm punch of a mature, untreated plaque', depth: 'punch', best: 'center', he: { center: 'A well-developed plaque that nobody treated for 2 weeks.', edge: 'Usable, less typical.' }, trap: 'Topical steroid erases the pattern. Avoid scratched, infected and lower-leg skin when you can.' },
];
const DEPTHS: Record<Bx['depth'], { l: string; d: string; note: string }> = {
  shave: { l: 'Superficial shave', d: 'M70,34 Q134,108 198,34 Z', note: 'Under 1 mm: epidermis and upper dermis. No stitch.' },
  scoop: { l: 'Deep scoop (saucerization)', d: 'M50,34 Q134,240 218,34 Z', note: '1 to 4 mm: down to the middle or deep dermis.' },
  punch: { l: 'Punch', d: 'M104,34 H164 V214 H104 Z', note: 'Full thickness to the fat, a column as wide as the blade.' },
  excision: { l: 'Deep ellipse', d: 'M60,34 H208 L168,238 H100 Z', note: 'Down through the fat.' },
};
function BiopsyPicker() {
  const [id, setId] = useState('bp'); const [goal, setGoal] = useState<'he' | 'dif'>('he'); const [spot, setSpot] = useState<Spot | null>(null); const [hours, setHours] = useState(18); const [mm, setMm] = useState(4);
  const X = BX.find((b) => b.id === id) ?? BX[0]; const g = goal === 'dif' && !X.dif ? 'he' : goal;
  const good = g === 'dif' ? X.dif?.best : X.best; const ok = spot === good; const D = DEPTHS[X.depth];
  const text = !spot ? '' : g === 'dif' ? (ok ? X.dif?.why ?? '' : spot === 'far' ? 'Too far from the disease. Deposits thin out and a negative result means nothing.' : `Not here. ${X.dif?.why ?? ''}`) : X.he[spot] ?? (spot === 'near' ? 'Beside the lesion there is nothing to read with ordinary stains.' : 'Normal skin answers no question.');
  const old = id === 'vasc' && g === 'dif' ? (hours <= 24 ? 'Under 24 hours: ideal.' : hours <= 48 ? '24 to 48 hours: still accepted by many labs.' : 'Over 48 hours: false negatives rise. Find a newer spot.') : '';
  return (
    <Frame id="biopsy-picker" title="Where do you cut?" sub="Choose the suspected disease and the question, then tap the spot." src={['fd-bx11', 'fd-elston', 'fd-jcaddif', 'fd-ucdif']}>
      <Chips label="Suspected" items={BX.map((b) => ({ v: b.id, l: b.name }))} value={id} onPick={(v) => { setId(v); setSpot(null); }} />
      <ToneBar className="my-3" />
      <div className="mb-3"><Segmented value={g} options={[{ v: 'he', l: 'Piece for histology' }, ...(X.dif ? [{ v: 'dif' as const, l: 'Piece for immunofluorescence' }] : [])]} onChange={(v) => { setGoal(v); setSpot(null); }} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <SkinPatch lesions={[X.lesion]} mm={40} title={`${X.name}: choose a biopsy spot`} h={160} w={260}>
            {(Object.keys(SPOT) as Spot[]).map((s) => { const p = SPOT[s]; const small = X.lesion.r < 40 && (s === 'edge' || s === 'near'); const x = small ? X.lesion.x + X.lesion.r + (s === 'near' ? 20 : 1) : p.x; const act = () => setSpot(s); return <g key={s} role="button" tabIndex={0} aria-label={p.l} aria-pressed={spot === s} onClick={act} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } }} className="cursor-pointer outline-none"><circle cx={x} cy={p.y} r={13} fill={spot === s ? (ok ? 'hsl(150 70% 42% / .55)' : 'hsl(350 75% 50% / .55)') : 'hsl(210 90% 60% / .18)'} stroke="#fff" strokeWidth={2} strokeDasharray={spot === s ? undefined : '4 3'} /><text x={x} y={p.y + 3.5} textAnchor="middle" fontSize={10} fontWeight={700} fill="#fff" stroke="#000" strokeWidth={0.4} paintOrder="stroke">{Object.keys(SPOT).indexOf(s) + 1}</text></g>; })}
          </SkinPatch>
          <div className="mt-2 grid grid-cols-2 gap-1.5">{(Object.keys(SPOT) as Spot[]).map((s, i) => <button key={s} type="button" aria-pressed={spot === s} onClick={() => setSpot(s)} className={cn('rounded-lg border px-2 py-1 text-left text-xs', spot === s && 'border-primary bg-primary/10')}>{i + 1}. {SPOT[s].l}</button>)}</div>
          {id === 'vasc' && <div className="mt-3"><Slider label="Age of the spot" value={hours} min={6} max={120} step={6} unit=" h" onChange={setHours} hint={old || 'Matters most for the immunofluorescence piece'} /></div>}
        </div>
        <div className="space-y-3">
          <div aria-live="polite">{spot ? <Verdict tone={ok && !(id === 'vasc' && g === 'dif' && hours > 48) ? 'ok' : 'warn'} title={ok ? 'Good spot' : 'Wrong spot for this question'}><p>{text}</p>{old && <p className="mt-1">{old}</p>}{ok && g === 'dif' && X.dif && <p className="mt-1">Expect: {X.dif.see}.</p>}</Verdict> : <Verdict tone="info" title="Tap one of the four spots">Each answer says why.</Verdict>}</div>
          <SkinSection title={`${D.l} in cross-section`}><path d={D.d} fill="hsl(200 90% 50% / .22)" stroke="hsl(205 90% 45%)" strokeWidth={2.4} strokeDasharray="6 4" pointerEvents="none" /></SkinSection>
          <div className="rounded-xl border p-3"><Row k="Technique">{X.tech}</Row><Row k="Depth"><b>{D.l}.</b> {D.note}</Row><Row k="Goes into">{g === 'dif' ? 'Michel or Zeus medium: 2 weeks at room temperature. Saline gauze only if the lab takes it within 24 to 48 hours. Never formalin.' : '10% formalin, one jar per piece.'}</Row><Row k="Trap">{X.trap} <Go id={X.go}>Topic</Go></Row></div>
        </div>
      </div>
      <div className="mt-3 grid items-center gap-3 rounded-xl border p-3 sm:grid-cols-2">
        <Slider label="Punch diameter" value={mm} min={2} max={8} unit=" mm" onChange={setMm} hint={mm <= 4 ? 'Up to 4 mm: may heal open or take one stitch' : 'Over 4 mm: close it'} />
        <p className="text-sm">A {mm} mm punch, 5 mm deep, holds <b>{punchVolume(mm, 5).toFixed(0)} mm³</b> of tissue: {(punchVolume(mm, 5) / punchVolume(3, 5)).toFixed(1)} times a 3 mm punch. Volume = π × (diameter ÷ 2)² × depth. Stitches out: face 3 to 5 days, scalp and arms 7 to 10, trunk and legs 10 to 14, palms and soles 14 to 21.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 15. woods-lamp ───────────── */

const GLOWS: { id: string; name: string; go: string; color: string; glow: number; word: string; why: string; lit: Lesion[]; site?: 'scalp' }[] = [
  { id: 'ery', name: 'Erythrasma', go: 'yeast', color: '#ff5a4d', glow: 1, word: 'Coral red', why: 'Porphyrin of Corynebacterium minutissimum. Tinea and Candida of the same fold do not glow. A shower washes it off.', lit: [{ k: 'macule', x: 120, y: 82, r: 54, hue: 'brown', irr: 0.25, seed: 4, aspect: 1.4, scale: 'fine', s: 0.6 }] },
  { id: 'mic', name: 'Tinea capitis, Microsporum', go: 'tinea', color: '#5ff0d0', glow: 1, word: 'Blue-green', why: 'Pteridine in the hair shaft. Only the infected hairs glow, not the scale.', site: 'scalp', lit: [{ k: 'macule', x: 120, y: 80, r: 48, s: 0.35, scale: 'fine', seed: 6 }] },
  { id: 'ton', name: 'Tinea capitis, T. tonsurans', go: 'tinea', color: '#26303f', glow: 0, word: 'No glow', why: 'The leading cause in the US does not fluoresce. A dark lamp never rules out tinea capitis: send hair for KOH and culture.', site: 'scalp', lit: [{ k: 'macule', x: 120, y: 80, r: 48, s: 0.35, scale: 'fine', seed: 6 }] },
  { id: 'pse', name: 'Pseudomonas', go: 'impetigo-ssss', color: '#7dff5e', glow: 0.95, word: 'Green', why: 'Pyoverdine. Useful for a burn, a web space or a green nail.', lit: [{ k: 'erosion', x: 120, y: 80, r: 46, seed: 7, irr: 0.25 }] },
  { id: 'pv', name: 'Pityriasis versicolor', go: 'yeast', color: '#f5c34a', glow: 0.7, word: 'Yellow-orange', why: 'Shows how far it spreads. The glow is weak and often missing.', lit: spots(9, 21, 9, 18, (p) => ({ k: 'macule', x: p.x, y: p.y, r: p.r, seed: p.seed, hue: 'white', s: 0.45, scale: 'fine' })) },
  { id: 'vit', name: 'Vitiligo', go: 'vitiligo', color: '#dff1ff', glow: 1, word: 'Bright blue-white, sharp edge', why: 'No melanin, so the light reaches the collagen, which glows. Finds patches you cannot see on very light skin.', lit: [{ k: 'macule', x: 120, y: 80, r: 50, hue: 'white', irr: 0.3, seed: 14, s: 0.9, aspect: 1.2 }] },
  { id: 'ash', name: 'Ash leaf macule', go: 'neurocutaneous', color: '#a9c6e8', glow: 0.5, word: 'Pale, clearer than in daylight, less bright than vitiligo', why: 'Less melanin, not none. Use the lamp on every infant with spasms.', lit: [{ k: 'macule', x: 120, y: 80, r: 32, hue: 'pale', irr: 0.2, seed: 2, s: 0.7, aspect: 1.8 }] },
  { id: 'mel', name: 'Melasma, pigment in the epidermis', go: 'dark-spots', color: '#05060a', glow: 0, word: 'Darker, sharper contrast', why: 'Melanin near the surface absorbs the light. Pigment in the dermis does not get darker. The split is less reliable on very dark skin.', lit: [{ k: 'macule', x: 120, y: 80, r: 50, hue: 'brown', irr: 0.45, seed: 9, s: 0.6, aspect: 1.4, soft: true }] },
  { id: 'lint', name: 'Lint, soap, ointment', go: 'bedside-tests', color: '#b9dcff', glow: 0.9, word: 'Blue-white specks and smears', why: 'The commonest false positive. Detergent brighteners, lint, ointment and highlighter glow. Look with the eye first and wipe.', lit: [] },
];
function WoodsLamp() {
  const [id, setId] = useState('ery'); const [lamp, setLamp] = useState(true); const [dark, setDark] = useState(true); const [washed, setWashed] = useState(false); const [quiz, setQuiz] = useState(false); const [n, setN] = useState(1); const [ans, setAns] = useState<string | null>(null);
  const G = quiz ? GLOWS[shuffle(GLOWS.map((_, i) => i), 11 + Math.floor((n - 1) / GLOWS.length))[(n - 1) % GLOWS.length]] : GLOWS.find((x) => x.id === id) ?? GLOWS[0];
  const opts = useMemo(() => shuffle([G.id, ...shuffle(GLOWS.filter((x) => x.id !== G.id).map((x) => x.id), n + 5).slice(0, 3)], n * 13), [G.id, n]);
  const k = lamp ? G.glow * (dark ? 1 : 0.25) * (washed && G.id === 'ery' ? 0.15 : 1) : 0; const nm = (x: string | null) => GLOWS.find((g) => g.id === x)?.name ?? ''; const show = !quiz || !!ans;
  const bits = useMemo(() => { const R = rng(19); return Array.from({ length: 26 }, () => ({ x: 14 + R() * 212, y: 12 + R() * 134, a: R() * 180, l: 5 + R() * 12 })); }, []);
  return (
    <Frame id="woods-lamp" title="Wood lamp in a dark room" sub="Long-wave ultraviolet, peak 365 nm, held 4 to 5 inches (10 to 13 cm) from the skin after a minute of warm-up." src={['fd-wood', 'fd-pih']}>
      <div className="mb-3"><Segmented value={quiz ? 'q' : 'b'} options={[{ v: 'b', l: 'Browse' }, { v: 'q', l: 'Quiz me' }]} onChange={(v) => { setQuiz(v === 'q'); setAns(null); setLamp(true); setDark(true); setWashed(false); }} /></div>
      {!quiz && <Chips label="Finding" items={GLOWS.map((g) => ({ v: g.id, l: g.name }))} value={id} onPick={setId} />}
      <ToneBar className="my-3" />
      <div className="grid gap-4 sm:grid-cols-2">
        <SkinPatch lesions={G.lit} site={G.site ?? 'skin'} title={`${show ? G.name : 'Finding'} ${lamp ? 'under the lamp' : 'in daylight'}`}>
          {(lamp || dark) && <rect width={240} height={160} fill={lamp ? '#0d0a33' : '#000'} opacity={lamp ? (dark ? 0.86 : 0.3) : 0.8} />}
          {lamp && G.id === 'mel' && <path d="M58,84 C70,40 110,58 130,40 S190,58 186,92 S150,128 120,112 S66,122 58,84 Z" fill={G.color} opacity={dark ? 0.75 : 0.35} />}
          {k > 0 && <g opacity={k}>
            {G.id === 'mic' ? bits.slice(0, 18).map((b, i) => <path key={i} d={`M${72 + (b.x % 96)},${42 + (b.y % 72)} l4,-9`} stroke={G.color} strokeWidth={2.2} strokeLinecap="round" />)
              : G.id === 'lint' ? <>{bits.map((b, i) => <path key={i} d={`M${b.x},${b.y} q${b.l / 2},${-b.l / 2} ${b.l},${b.l / 4}`} transform={`rotate(${b.a} ${b.x} ${b.y})`} stroke={G.color} strokeWidth={1.4} fill="none" />)}<path d="M150,30 q30,20 12,60 q-6,14 -26,2 q16,-28 14,-62" fill={G.color} opacity={0.35} /></>
                : G.lit.map((l, i) => <ellipse key={i} cx={l.x} cy={l.y} rx={l.r * (l.aspect ?? 1)} ry={l.r} fill={G.color} stroke={G.color} strokeWidth={G.id === 'vit' ? 0 : 5} strokeOpacity={0.35} opacity={0.85} />)}
          </g>}
        </SkinPatch>
        <div className="space-y-2">
          <Toggle label="Lamp on" on={lamp} onChange={setLamp} />
          <Toggle label="Room dark, eyes used to it" on={dark} onChange={setDark} hint="In a lit room most of the glow is lost" />
          <Toggle label="Area washed this morning" on={washed} onChange={setWashed} hint="Porphyrins rinse off" />
          <div aria-live="polite">{show ? <Verdict tone={quiz && ans !== G.id ? 'warn' : 'info'} title={`${quiz ? (ans === G.id ? 'Right: ' : `Not ${nm(ans)}: `) : ''}${G.name}. ${G.word}`}><p>{G.why} <Go id={G.go}>Topic</Go></p></Verdict> : <div className="grid gap-1.5">{opts.map((o) => <button key={o} type="button" onClick={() => setAns(o)} className="rounded-xl border p-2 text-left text-sm font-medium hover:border-primary">{nm(o)}</button>)}</div>}</div>
          {quiz && ans && <Button onClick={() => { setN(n + 1); setAns(null); }}>Next <ArrowRight className="h-4 w-4" /></Button>}
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_FD: Record<string, () => ReactElement> = {
  'layer-explorer': () => <LayerExplorer />,
  'keratinocyte-clock': () => <KeratinocyteClock />,
  'anchor-lab': () => <AnchorLab />,
  'lesion-builder': () => <LesionBuilder />,
  'name-that-lesion': () => <NameThatLesion />,
  'pattern-gallery': () => <PatternGallery />,
  'tone-lab': () => <ToneLab />,
  'blanch-test': () => <BlanchTest />,
  'normal-or-not': () => <NormalOrNot />,
  'body-atlas': () => <BodyAtlas />,
  'dermatome-blaschko': () => <DermatomeBlaschko />,
  'bsa-tool': () => <BsaTool />,
  'scope-bench': () => <ScopeBench />,
  'biopsy-picker': () => <BiopsyPicker />,
  'woods-lamp': () => <WoodsLamp />,
};
