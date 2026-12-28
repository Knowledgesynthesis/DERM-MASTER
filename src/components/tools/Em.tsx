/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Eye, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Cite } from '@/components/ui/Cite';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { BodyMap } from '@/components/skin/BodyMap';
import { SkinSection } from '@/components/skin/Section';
import { BODY_H, BODY_W, REGION_NAME, regions, type Shape, type View } from '@/lib/body';
import { TONES, blob, clampTone, lesionColor, mix, rng, scatter, type Hue } from '@/lib/skin';
import { cn } from '@/lib/utils';
import { useProgress } from '@/store/progress';
import { Frame, Stat } from './Frame';
import {
  CLUES, DANGERS, LB, LEVEL_NAME, SIGNS, burnArea, burnFluid, ceftriaxone, clamp, fasciaAt, isolation, lbShare, losses, lrinec, normals, petechiae, postTest, prophylaxis, rankCauses, rankDangers, referral, shuffle, staphTss, strepTss, surgeryDeaths, titrate, vitals,
  type BurnKind, type BurnPaint, type Clue, type Depth, type IsoIn, type LbBand, type Level, type LrinecIn, type PetIn, type Sign, type StaphIn, type VitalSpec,
} from '@/lib/clinical/em';

const RED = 'hsl(350 72% 48%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(38 92% 45%)';
const BLUE = 'hsl(212 75% 50%)';
const VIOLET = 'hsl(275 55% 52%)';
const useTone = () => clampTone(useProgress((s) => s.tone));
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
const pressable = (fn: () => void) => ({ role: 'button', tabIndex: 0, onClick: fn, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted')}>{children}</button>;
}

/* ───────────── rashes on a 240 x 150 patch ───────────── */
const BOX = { x: 4, y: 4, w: 232, h: 126 };
const spots = (n: number, seed: number, r0: number, r1: number, l: Omit<Lesion, 'x' | 'y' | 'r'>, gap = 1, box = BOX): Lesion[] => scatter(n, seed, box, r0, r1, gap).map((p) => ({ ...l, x: p.x, y: p.y, r: p.r, seed: p.seed }));
const sheet = (hue: Hue, s: number, seed = 5): Lesion => ({ k: 'macule', x: 120, y: 74, r: 104, hue, s, soft: true, irr: 0.15, seed, aspect: 1.5 });
const RASH = {
  mening: [...spots(36, 3, 1.4, 2.4, { k: 'purpura', hue: 'violet', s: 0.9 }, 6), ...spots(7, 41, 7, 16, { k: 'purpura', hue: 'violet', s: 0.95, irr: 0.7 }, 6)],
  cough: spots(46, 8, 0.9, 1.7, { k: 'purpura', hue: 'red', s: 0.95 }, 6),
  rmsf: [...spots(34, 12, 3, 5.5, { k: 'macule', hue: 'red', s: 0.55, soft: true }, 5), ...spots(20, 60, 1.2, 2, { k: 'purpura', hue: 'violet', s: 0.9 }, 8)],
  itp: [...spots(40, 19, 1.2, 2, { k: 'purpura', hue: 'violet', s: 0.9 }, 6), { k: 'macule', x: 176, y: 88, r: 24, hue: 'blue', s: 0.55, soft: true, irr: 0.5, seed: 9, aspect: 1.3 }, { k: 'macule', x: 62, y: 52, r: 18, hue: 'violet', s: 0.5, soft: true, irr: 0.5, seed: 4 }] as Lesion[],
  iga: [...spots(30, 23, 3, 7, { k: 'papule', hue: 'violet', s: 0.85, irr: 0.25 }, 4), ...spots(14, 81, 1.4, 2.2, { k: 'purpura', hue: 'violet', s: 0.9 }, 4)],
  nf: [{ k: 'macule', x: 122, y: 74, r: 62, hue: 'red', s: 0.35, soft: true, irr: 0.4, seed: 6, aspect: 1.5 }, { k: 'macule', x: 128, y: 78, r: 26, hue: 'gray', s: 0.7, soft: true, irr: 0.5, seed: 11, aspect: 1.4 }, { k: 'bulla', x: 146, y: 70, r: 12, hue: 'violet', seed: 3 }, { k: 'bulla', x: 112, y: 88, r: 8, hue: 'violet', seed: 7 }] as Lesion[],
  sjs: [...spots(22, 45, 7, 13, { k: 'atypicaltarget', irr: 0.35 }, 0.5), { k: 'flaccid', x: 84, y: 70, r: 20, seed: 3, aspect: 1.3 }, { k: 'erosion', x: 176, y: 88, r: 21, seed: 9, irr: 0.35, aspect: 1.2 }] as Lesion[],
  hives: [{ k: 'wheal', x: 58, y: 48, r: 28, irr: 0.45, seed: 3, aspect: 1.25 }, { k: 'wheal', x: 150, y: 42, r: 22, irr: 0.5, seed: 8 }, { k: 'wheal', x: 190, y: 96, r: 27, irr: 0.5, seed: 14, aspect: 1.2 }, { k: 'wheal', x: 104, y: 104, r: 19, irr: 0.4, seed: 22 }] as Lesion[],
  ssss: [sheet('red', 0.45), { k: 'flaccid', x: 74, y: 56, r: 24, seed: 4, aspect: 1.4 }, { k: 'erosion', x: 164, y: 92, r: 24, seed: 9, irr: 0.35, aspect: 1.4 }] as Lesion[],
  tss: [sheet('red', 0.6), ...spots(40, 5, 0.9, 1.6, { k: 'papule', hue: 'red', s: 0.75 }, 7)],
  dress: [sheet('red', 0.4), ...spots(60, 21, 3, 7, { k: 'plaque', hue: 'red', s: 0.7, irr: 0.35 }, 0.5)],
  eh: [{ k: 'macule', x: 120, y: 72, r: 62, hue: 'red', s: 0.4, soft: true, irr: 0.4, seed: 5, aspect: 1.5 }, ...spots(30, 71, 4.5, 6, { k: 'ulcer', hue: 'red', s: 0.7, irr: 0.08 }, 1.5)] as Lesion[],
  hsvnb: [{ k: 'macule', x: 112, y: 72, r: 34, hue: 'red', s: 0.45, soft: true, irr: 0.4, seed: 5, aspect: 1.2 }, ...spots(9, 31, 5, 8, { k: 'vesicle' }, 0.8, { x: 82, y: 44, w: 62, h: 58 })] as Lesion[],
  kd: [sheet('red', 0.22), ...spots(44, 91, 4, 9, { k: 'macule', hue: 'red', s: 0.6, irr: 0.4 }, 1)],
  erythro: [sheet('red', 0.62), ...spots(34, 14, 6, 11, { k: 'macule', hue: 'red', s: 0.6, scale: 'fine', irr: 0.4 }, 0.5)],
  rosea: [{ k: 'plaque', x: 58, y: 60, r: 26, hue: 'red', s: 0.42, scale: 'collarette', irr: 0.12, seed: 5, aspect: 1.2, rot: 28 }, ...spots(15, 52, 6, 10, { k: 'plaque', hue: 'red', s: 0.42, scale: 'collarette', irr: 0.12, aspect: 1.6, rot: 28 }, 7, { x: 92, y: 6, w: 140, h: 120 })] as Lesion[],
  viral: [...spots(80, 33, 2.4, 5, { k: 'macule', hue: 'red', s: 0.45, irr: 0.25 }, 1.5)],
  eg: [{ k: 'macule', x: 120, y: 72, r: 46, hue: 'red', s: 0.6, soft: true, irr: 0.2, seed: 5 }, { k: 'plaque', x: 120, y: 72, r: 28, hue: 'violet', s: 0.8, irr: 0.15, seed: 6 }, { k: 'crust', x: 120, y: 72, r: 17, hue: 'black', s: 0.95, irr: 0.25, seed: 8 }] as Lesion[],
  ring: [{ k: 'ring', x: 118, y: 72, r: 46, hue: 'red', s: 0.62, irr: 0.18, seed: 5, scale: 'leading' }] as Lesion[],
} satisfies Record<string, Lesion[]>;
type RashId = keyof typeof RASH;

/* ═════════════ rash-er ═════════════ */
interface Door {
  id: string; rash: RashId; mm: number; who: string; ages: [number, number]; unit: 'y' | 'd'; body: 'infant' | 'child' | 'adult'; story: string; level: Level; name: string; wrong: string[];
  acts: string[]; not: [string, string][]; clue: string; dark: string; vit: VitalSpec; marks: Record<string, number>; hue?: Hue; to: string; toName: string;
}
const ILL: VitalSpec = { hr: [165, 185], sbp: [64, 72], t: [39, 40.4], crt: [4, 6] };
const ILLA: VitalSpec = { hr: [122, 142], sbp: [74, 86], t: [38.7, 40], crt: [4, 6] };
const OKC: VitalSpec = { hr: [92, 112], sbp: [96, 108], t: [36.6, 37.3], crt: [1, 2] };
const OKA: VitalSpec = { hr: [66, 86], sbp: [114, 132], t: [36.5, 37.2], crt: [1, 2] };
const ALL = { chest: 0.8, abdomen: 0.8, armF: 0.7, forearmF: 0.6, thighF: 0.7, shin: 0.5, upperBack: 0.9, lowerBack: 0.8, armB: 0.7, thighB: 0.6 };
const FULL = Object.fromEntries(Object.keys(REGION_NAME).map((k) => [k, 0.8]));
const DOORS: Door[] = [
  { id: 'mening', rash: 'mening', mm: 60, who: 'child', ages: [2, 6], unit: 'y', body: 'child', story: 'Fever since breakfast. Now floppy, cold hands, sore legs. Spots appeared an hour ago and are growing.', level: 'now', name: 'Meningococcal sepsis', wrong: ['IgA vasculitis', 'Immune thrombocytopenia', 'Viral rash with cough petechiae'], acts: ['Ceftriaxone now, IV or into bone', 'Fluid bolus and early vasopressor', 'Droplet mask for the first 24 hours'], not: [['CT of the head first', 'Imaging and lumbar puncture wait until the child is stable.'], ['Wait for the culture', 'Antibiotics belong within the first hour.'], ['Prednisone by mouth', 'Steroids treat neither the bacteria nor the shock.']], clue: 'Purpura over 2 mm that spreads, with shock.', dark: 'On dark skin the spots are near black. Look at palms, soles, gums and the inner eyelid.', vit: ILL, marks: { thighF: 0.9, shin: 1, abdomen: 0.6, thighB: 0.8, calf: 0.9, buttocks: 0.7, forearmF: 0.5 }, hue: 'violet', to: 'fever-purpura', toName: 'Fever with purpura' },
  { id: 'nf', rash: 'nf', mm: 200, who: 'adult with diabetes', ages: [48, 72], unit: 'y', body: 'adult', story: 'Scratched a shin two days ago. Pain is 10 out of 10, far beyond the patch. The leg is hard to the touch well outside the color change.', level: 'now', name: 'Necrotizing soft tissue infection', wrong: ['Cellulitis', 'Deep vein thrombosis', 'Stasis dermatitis'], acts: ['Surgeon to the bedside now', 'Vancomycin plus piperacillin-tazobactam plus clindamycin', 'Mark the edge and the time'], not: [['MRI before calling anyone', 'Imaging must not hold up the operating room.'], ['Cephalexin and review in two days', 'Two days is longer than most of these patients have.'], ['Send home as LRINEC is 4', 'A low score misses about a third of cases.']], clue: 'Pain out of proportion, woody swelling past the color, gray center, bloody blisters.', dark: 'On dark skin the flush may be missed. Hardness, heat, pain and a gray or black patch lead.', vit: ILLA, marks: { shin: 1, ankle: 0.6 }, to: 'necrotizing-toxic', toName: 'Necrotizing infection' },
  { id: 'sjs', rash: 'sjs', mm: 120, who: 'adult', ages: [24, 58], unit: 'y', body: 'adult', story: 'Started lamotrigine 3 weeks ago. Sore eyes and lips for two days, now skin that hurts to touch and slides off beside a blister.', level: 'now', name: 'SJS or TEN', wrong: ['Erythema multiforme', 'Morbilliform drug rash', 'Bullous impetigo'], acts: ['Stop the drug and write it as an allergy', 'Burn center or ICU transfer', 'Eye doctor today'], not: [['Tape down the loose skin', 'Tape strips more skin. Use nonstick dressings and wraps.'], ['Halve the lamotrigine dose', 'Every further tablet harms: stop it.'], ['Broad antibiotics in case', 'Treat proven infection, not raw skin alone.']], clue: 'Painful dusky spots on the trunk, two raw mucosae, a new drug.', dark: 'The dusky centers read gray to black. Detached skin shows a pink, wet floor on every tone.', vit: { hr: [108, 124], sbp: [98, 110], t: [38.4, 39.3], crt: [2, 3] }, marks: { ...ALL, chin: 1, midface: 0.7 }, hue: 'violet', to: 'sjs-ten', toName: 'SJS and TEN' },
  { id: 'anaph', rash: 'hives', mm: 120, who: 'child', ages: [4, 9], unit: 'y', body: 'child', story: 'Ate a cashew cookie 15 minutes ago. Itchy wheals, vomited twice, voice is hoarse and the chest wheezes.', level: 'now', name: 'Anaphylaxis', wrong: ['Simple urticaria', 'Serum sickness-like reaction', 'Panic attack'], acts: ['Epinephrine 0.01 mg/kg into the outer thigh', 'Lie flat, legs up, oxygen', 'Second dose ready in 5 minutes'], not: [['Cetirizine first, epinephrine if worse', 'Antihistamines treat itch, not airway or pressure.'], ['Wait for the blood pressure to fall', 'Airway signs with skin signs are enough.'], ['Walk to the treatment room', 'Standing can empty the heart. Keep the child lying down.']], clue: 'Wheals plus airway plus gut, minutes after food.', dark: 'Wheals on dark skin are raised and skin colored. Feel for the edge.', vit: { hr: [148, 166], sbp: [76, 84], t: [36.5, 37], crt: [3, 4] }, marks: { ...ALL, neck: 0.6, cheeks: 0.7 }, to: 'angioedema', toName: 'Angioedema and anaphylaxis' },
  { id: 'ssss', rash: 'ssss', mm: 120, who: 'toddler', ages: [1, 3], unit: 'y', body: 'infant', story: 'Runny nose, then screams when picked up. Crusts around the mouth, sore folds, skin wrinkles and peels at the neck. The inside of the mouth is normal.', level: 'now', name: 'Staphylococcal scalded skin syndrome', wrong: ['SJS or TEN', 'Kawasaki disease', 'Contact dermatitis'], acts: ['IV anti-staphylococcal antibiotic', 'Fluids and pain relief', 'Nonstick covers, no tape'], not: [['Prednisolone', 'Steroids do not help a toxin rash and feed the infection.'], ['Skin graft consult', 'The split is high in the epidermis and heals without scars.'], ['Culture the blister fluid only', 'The toxin comes from elsewhere: swab nose, throat, navel or a wound.']], clue: 'Tender sheets, folds first, clean mucosa.', dark: 'Erythema can be faint on dark skin. Tenderness, wrinkling and wet peeling show it.', vit: { hr: [150, 168], sbp: [82, 92], t: [38.3, 39.2], crt: [2, 3] }, marks: { neck: 1, chin: 0.9, axilla: 1, groin: 1, chest: 0.6, abdomen: 0.5, buttocks: 0.8 }, to: 'impetigo-ssss', toName: 'Impetigo and SSSS' },
  { id: 'tss', rash: 'tss', mm: 120, who: 'teenager', ages: [13, 18], unit: 'y', body: 'adult', story: 'Third day of her period. Vomiting, muscle pain and dizzy on standing. The whole trunk looks sunburned; the eyes are bloodshot.', level: 'now', name: 'Staphylococcal toxic shock', wrong: ['Scarlet fever', 'Sunburn with heat illness', 'Kawasaki disease'], acts: ['Remove the tampon or any packing', 'Fluids, then a vasopressor if pressure stays low', 'Anti-staphylococcal drug plus clindamycin'], not: [['Send home with fluids by mouth', 'Low pressure with a sunburn rash is shock.'], ['Wait for the palms to peel', 'Peeling comes 1 to 2 weeks later.'], ['Wait for a positive blood culture', 'The diagnosis rests on signs, not on a culture.']], clue: 'Diffuse sunburn-like erythema, fever and low pressure, with a tampon in place.', dark: 'A diffuse rash on dark skin can show only as warmth and a deeper or grayer tone. Check palms and conjunctivae.', vit: { hr: [128, 146], sbp: [70, 82], t: [39.1, 40.2], crt: [3, 5] }, marks: { ...ALL, palm: 0.7, neck: 0.6 }, to: 'necrotizing-toxic', toName: 'Toxic shock' },
  { id: 'rmsf', rash: 'rmsf', mm: 60, who: 'child', ages: [5, 11], unit: 'y', body: 'child', story: 'July in the Carolinas. Four days of fever, headache and belly pain. Spots began on wrists and ankles and are moving inward. No one saw a tick.', level: 'now', name: 'Rocky Mountain spotted fever', wrong: ['Hand, foot and mouth disease', 'Parvovirus', 'Measles'], acts: ['Doxycycline 2.2 mg/kg twice a day, today', 'Sodium, platelets, liver enzymes', 'Admit if vomiting or drowsy'], not: [['Wait for the serology', 'Antibody appears in the second week. Death comes earlier.'], ['Amoxicillin because of the age', 'Doxycycline is first choice at any age.'], ['Rule it out: no tick seen', 'Many patients recall no bite.']], clue: 'Fever first, then spots from wrists and ankles, in tick season.', dark: 'Early pink spots are easy to miss on dark skin. Look at palms, soles and wrists in good light.', vit: { hr: [126, 140], sbp: [92, 100], t: [39.2, 40.2], crt: [2, 3] }, marks: { wrist: 1, ankle: 1, palm: 0.8, sole: 0.8, forearmF: 0.6, shin: 0.6, calf: 0.4 }, to: 'tick-spirochete-myco', toName: 'Tick-borne infection' },
  { id: 'hsvnb', rash: 'hsvnb', mm: 40, who: 'newborn', ages: [8, 16], unit: 'd', body: 'infant', story: 'Sleepier since yesterday and feeding half as much. A small group of blisters on the scalp where a monitor sat at birth.', level: 'now', name: 'Neonatal herpes', wrong: ['Erythema toxicum', 'Pustular melanosis', 'Sucking blister'], acts: ['HSV PCR of blister, eyes, mouth, blood and spinal fluid', 'Acyclovir IV before results', 'Admit with sepsis antibiotics'], not: [['Topical mupirocin and review', 'A cream leaves the brain and liver untreated.'], ['Wait: the mother has no history of herpes', 'Most mothers of infected babies know of no herpes.'], ['Reassure: rashes are common at this age', 'Not grouped vesicles in a sleepy baby.']], clue: 'Grouped vesicles in a baby who feeds badly.', dark: 'The base can look brown or gray. The clear, grouped tops are the clue.', vit: { hr: [168, 182], sbp: [56, 64], t: [35.6, 36.2], crt: [3, 4] }, marks: { scalpB: 0.9, scalp: 0.5 }, to: 'newborn-blisters', toName: 'Newborn blisters' },
  { id: 'eg', rash: 'eg', mm: 60, who: 'child on chemotherapy', ages: [4, 12], unit: 'y', body: 'child', story: 'Ten days after chemotherapy. Fever for 2 hours. One purple spot in the groin fold turned black in the middle since morning.', level: 'now', name: 'Ecthyma gangrenosum', wrong: ['Insect bite', 'Impetigo', 'Fixed drug eruption'], acts: ['Antipseudomonal drug within 1 hour', 'Blood cultures from line and vein', 'Biopsy with tissue culture'], not: [['Topical antibiotic', 'The spot is a sign of bacteria in the blood.'], ['Wait for the neutrophil count', 'Treat as neutropenic until the count is back.'], ['Review in clinic tomorrow', 'Febrile neutropenia is an hour, not a day.']], clue: 'One dusky spot with a black center in a neutropenic child.', dark: 'The halo reads violet-brown; the black center is dry and sunken.', vit: { hr: [140, 156], sbp: [80, 90], t: [38.6, 39.8], crt: [3, 4] }, marks: { groin: 0.9 }, hue: 'violet', to: 'systemic-signs', toName: 'Skin signs of systemic disease' },
  { id: 'dress', rash: 'dress', mm: 120, who: 'adult', ages: [30, 62], unit: 'y', body: 'adult', story: 'Allopurinol for 5 weeks. Fever, puffy face, big neck nodes and a rash from the chest down. Drinks, walks, talks.', level: 'today', name: 'DRESS', wrong: ['Viral exanthem', 'SJS or TEN', 'Angioedema'], acts: ['Stop allopurinol today', 'Eosinophils, liver, creatinine, troponin', 'Admit or see again within a day'], not: [['Finish the gout course', 'The drug is the cause.'], ['Epinephrine', 'Face swelling over days with nodes and rash is not anaphylaxis.'], ['Treat as a viral rash, no tests', 'Liver, kidney and heart decide how dangerous this is.']], clue: 'Two to eight weeks into the drug, swollen face, nodes.', dark: 'Facial swelling and scale show better than erythema on dark skin.', vit: { hr: [92, 104], sbp: [112, 124], t: [38.3, 39.1], crt: [1, 2] }, marks: { ...ALL, cheeks: 1, forehead: 0.8 }, to: 'dress-agep', toName: 'DRESS and AGEP' },
  { id: 'eh', rash: 'eh', mm: 60, who: 'child with eczema', ages: [2, 8], unit: 'y', body: 'child', story: 'Eczema since infancy. Since yesterday the cheeks are covered in small round sores, all the same size, and they hurt instead of itch. Drinks well.', level: 'today', name: 'Eczema herpeticum', wrong: ['Eczema flare', 'Impetigo alone', 'Hand, foot and mouth disease'], acts: ['Acyclovir today, before the PCR', 'Eye check if near the eyelids', 'Swab for HSV and for bacteria'], not: [['Stronger steroid only', 'The flare is a virus on top of eczema.'], ['Clinic next week', 'It can spread to eye and blood within days.'], ['Cephalexin alone', 'Bacteria may be there too, but the punched-out sores are HSV.']], clue: 'Same-sized punched-out sores that hurt, on eczema.', dark: 'The holes look dark or hemorrhagic; the eczema around them is violet-gray and thick.', vit: { hr: [112, 124], sbp: [96, 106], t: [38, 38.7], crt: [1, 2] }, marks: { cheeks: 1, chin: 0.8, neck: 0.7, antecubital: 0.6 }, to: 'vesicle-exanthems', toName: 'Vesicle rashes' },
  { id: 'kd', rash: 'kd', mm: 120, who: 'toddler', ages: [1, 4], unit: 'y', body: 'child', story: 'Fifth day of fever at 39 °C or more. Red eyes without pus, cracked lips, swollen hands, one big neck node. Very cross.', level: 'today', name: 'Kawasaki disease', wrong: ['Measles', 'Adenovirus', 'Scarlet fever'], acts: ['Echocardiogram', 'CRP, albumin, liver enzyme, platelets, urine', 'IVIG and aspirin within 10 days of fever'], not: [['Antibiotics and review in a week', 'Coronary damage starts while you wait.'], ['Wait until the fingers peel', 'Peeling comes in week 2 to 3, too late.'], ['Isolate for measles and stop there', 'No cough, no spreading face-down rash; and the clock runs for the heart.']], clue: 'Five days of fever plus eyes, lips, hands, node, rash.', dark: 'The rash may be faint on dark skin. Lips, conjunctivae and swollen hands carry the diagnosis.', vit: { hr: [138, 150], sbp: [88, 98], t: [39, 40], crt: [1, 2] }, marks: { ...ALL, palm: 0.9, foot: 0.7, chin: 0.7 }, to: 'kawasaki-misc', toName: 'Kawasaki and MIS-C' },
  { id: 'erythro', rash: 'erythro', mm: 120, who: 'adult', ages: [50, 74], unit: 'y', body: 'adult', story: 'Psoriasis for 20 years. Prednisone for a chest infection stopped last week. Now shivering, scaly from head to foot, ankles swollen. Pressure is fine.', level: 'today', name: 'Erythroderma from psoriasis', wrong: ['Sunburn', 'Cellulitis of both legs', 'Dry skin'], acts: ['Admit: warm room, bland ointment', 'Electrolytes, albumin, temperature chart', 'Mid-strength steroid ointment, no oral steroid'], not: [['Another prednisone course', 'Stopping oral steroid is what set this off.'], ['Coal tar and light today', 'Both can burn unstable psoriasis.'], ['Cooling blanket', 'The skin is already losing heat.']], clue: 'Over 90% of the skin, a rebound after steroid.', dark: 'Dark skin looks deep violet, gray or dark brown, with fine scale. Warmth and scale are the signs.', vit: { hr: [102, 114], sbp: [108, 120], t: [35.6, 36.2], crt: [2, 2] }, marks: FULL, to: 'burns-erythroderma', toName: 'Burns and erythroderma' },
  { id: 'iga', rash: 'iga', mm: 60, who: 'child', ages: [4, 10], unit: 'y', body: 'child', story: 'Cold two weeks ago. Raised purple bumps on legs and buttocks, sore ankles, some belly pain. Plays between bouts. No fever.', level: 'today', name: 'IgA vasculitis', wrong: ['Meningococcal sepsis', 'Inflicted bruising', 'Insect bites'], acts: ['Urine dipstick and blood pressure', 'Platelet count to rule out a low one', 'Plan weekly urine checks'], not: [['Ceftriaxone and lumbar puncture', 'A well, afebrile child with raised leg purpura is not septic.'], ['No follow-up needed', 'The kidney can join in weeks later.'], ['Skin biopsy in every child', 'The picture is enough in a typical child.']], clue: 'Raised purpura below the waist in a well child.', dark: 'The bumps are dark violet to black. Feel them: they are raised.', vit: OKC, marks: { shin: 1, calf: 1, buttocks: 0.9, thighB: 0.7, ankle: 0.7 }, hue: 'violet', to: 'vasculitis', toName: 'Vasculitis' },
  { id: 'itp', rash: 'itp', mm: 60, who: 'child', ages: [2, 6], unit: 'y', body: 'child', story: 'Woke up covered in pinpoint spots and bruises. A cold two weeks ago. Eats, runs, no fever, no big nodes or spleen.', level: 'today', name: 'Immune thrombocytopenia', wrong: ['Meningococcal sepsis', 'IgA vasculitis', 'Scurvy'], acts: ['Blood count and smear today', 'Look in the mouth for blood blisters', 'No ibuprofen or aspirin'], not: [['Platelet transfusion now', 'Only for serious bleeding: the antibodies clear them.'], ['Ceftriaxone', 'Afebrile and well: infection is not the cause.'], ['Come back if it persists', 'The count and smear must exclude leukemia today.']], clue: 'Flat petechiae and bruises in a well, afebrile child.', dark: 'Look at the palate and the conjunctivae, and at the shins in side light.', vit: OKC, marks: { shin: 0.9, chest: 0.6, forearmF: 0.6, abdomen: 0.5, calf: 0.7 }, hue: 'violet', to: 'fever-purpura', toName: 'Fever with purpura' },
  { id: 'cough', rash: 'cough', mm: 40, who: 'child', ages: [2, 5], unit: 'y', body: 'child', story: 'Three days of hard coughing with two vomits today. Pinpoint spots on eyelids and neck only. Temperature is up. Runs round the room.', level: 'today', name: 'Petechiae from coughing', wrong: ['Meningococcal sepsis', 'Leukemia', 'Rocky Mountain spotted fever'], acts: ['Undress and check every fold and the legs', 'Ring the spots with a pen', 'Observe about 4 hours before home'], not: [['Send home from the door', 'Watch first: early sepsis can look well.'], ['Lumbar puncture', 'A well child with spots only above the nipple line does not need one.'], ['CT of the chest', 'It answers no question here.']], clue: 'Only above the nipple line, pinpoint, with a cause, in a well child.', dark: 'Pull the lower lid down: conjunctival petechiae are visible on every tone.', vit: { hr: [112, 124], sbp: [94, 104], t: [38.1, 38.5], crt: [1, 2] }, marks: { cheeks: 0.7, forehead: 0.5, neck: 0.8 }, to: 'fever-purpura', toName: 'Fever with purpura' },
  { id: 'rosea', rash: 'rosea', mm: 120, who: 'teenager', ages: [13, 19], unit: 'y', body: 'adult', story: 'One oval scaly patch two weeks ago, then dozens of smaller ones on the trunk, slanting down like fir branches. Itches a little.', level: 'clinic', name: 'Pityriasis rosea', wrong: ['Secondary syphilis with fever', 'Tinea on the whole body', 'Drug eruption with fever'], acts: ['Explain: 6 to 8 weeks, no scars', 'Syphilis test if sexually active or palms involved', 'Emollient, mild steroid for itch'], not: [['Oral prednisone', 'It clears by itself.'], ['Isolate from school', 'No need to stay home.'], ['Terbinafine for 4 weeks', 'Scale from this rash is not fungus.']], clue: 'Herald patch, then ovals along the skin lines.', dark: 'Often papular, brown to violet, sometimes on face and folds, and leaves dark marks for months.', vit: OKA, marks: { chest: 0.7, abdomen: 0.6, upperBack: 0.8, lowerBack: 0.6 }, to: 'exanthems', toName: 'Childhood exanthems' },
  { id: 'viral', rash: 'viral', mm: 120, who: 'infant', ages: [1, 2], unit: 'y', body: 'infant', story: 'Three days of high fever that stopped last night. This morning pale pink spots on the trunk. Smiling, drinking.', level: 'clinic', name: 'Roseola or another viral rash', wrong: ['Measles', 'Kawasaki disease', 'Drug allergy'], acts: ['Explain: gone in a few days', 'Fluids and comfort', 'Say what would bring them back'], not: [['Amoxicillin', 'A virus.'], ['Blood culture', 'Fever gone, child well.'], ['Label a drug allergy', 'A rash that starts when fever ends is the virus, not the drug.']], clue: 'Rash arrives as fever leaves, in a well infant.', dark: 'Spots can be brown or barely visible: look from the side.', vit: { hr: [108, 126], sbp: [88, 98], t: [36.6, 37.2], crt: [1, 2] }, marks: { chest: 0.6, abdomen: 0.6, upperBack: 0.7, neck: 0.4 }, to: 'exanthems', toName: 'Childhood exanthems' },
  { id: 'hives', rash: 'hives', mm: 120, who: 'adult', ages: [20, 45], unit: 'y', body: 'adult', story: 'Itchy welts for 5 days that move within hours. Breathing, voice, stomach and pressure are normal.', level: 'clinic', name: 'Acute urticaria', wrong: ['Anaphylaxis', 'Urticarial vasculitis', 'Erythema multiforme'], acts: ['Second-generation antihistamine', 'Explain the anaphylaxis signs', 'No blood tests'], not: [['Epinephrine now', 'Skin alone is not anaphylaxis.'], ['Broad allergy panel', 'It rarely finds the cause of a 5-day attack.'], ['Weeks of prednisone', 'The antihistamine is the treatment.']], clue: 'Wheals that move within a day, and nothing else.', dark: 'Skin-colored swelling with little flush. Draw a ring round one and look again tomorrow.', vit: OKA, marks: { chest: 0.6, armF: 0.6, thighF: 0.6, upperBack: 0.6 }, to: 'urticaria', toName: 'Urticaria' },
  { id: 'ring', rash: 'ring', mm: 60, who: 'child', ages: [5, 12], unit: 'y', body: 'child', story: 'Itchy ring on the forearm for two weeks, growing at the edge and clear in the middle. New kitten at home.', level: 'clinic', name: 'Tinea corporis', wrong: ['Erythema migrans', 'Cellulitis', 'Psoriasis'], acts: ['KOH scraping from the edge', 'Terbinafine or an azole cream past the edge', 'Have the kitten checked'], not: [['Steroid cream', 'It hides the ring and feeds the fungus.'], ['Doxycycline', 'Scale at the edge argues against Lyme disease.'], ['Emergency visit', 'Well child, one patch.']], clue: 'Scale at the moving edge.', dark: 'The edge is violet-brown or gray with pale scale.', vit: OKC, marks: { forearmF: 0.8 }, to: 'tinea', toName: 'Tinea' },
];

function VitalStrip({ v, years }: { v: ReturnType<typeof vitals>; years: number }) {
  const n = normals(years);
  const items: [string, string, boolean][] = [['Temp', `${v.t.toFixed(1)} °C`, v.t >= 38 || v.t < 36.3], ['Pulse', `${v.hr}`, v.hr > n.hr], ['Systolic', `${v.sbp} mmHg`, v.sbp < n.sbp], ['Refill', `${v.crt} s`, v.crt > 2]];
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {items.map(([l, x, bad]) => <div key={l} className={cn('rounded-lg px-2 py-1.5 text-center', bad ? 'bg-rose-500/15' : 'bg-muted/60')}><div className="text-[10px] text-muted-foreground">{l}{bad ? ' !' : ''}</div><div className="text-sm font-bold tabular-nums">{x}</div></div>)}
    </div>
  );
}
function RashEr() {
  const [seed, setSeed] = useState(4); const [k, setK] = useState(0);
  const [lvl, setLvl] = useState<Level | null>(null); const [nm, setNm] = useState<string | null>(null); const [acts, setActs] = useState<string[]>([]); const [done, setDone] = useState(false);
  const [pts, setPts] = useState({ got: 0, of: 0 }); const [six, setSix] = useState(false);
  const order = useMemo(() => shuffle(DOORS.length, seed), [seed]);
  const d = DOORS[order[k % DOORS.length]] ?? DOORS[0]; const cs = seed * 31 + k;
  const R = rng(cs + 9); const age = Math.round(d.ages[0] + R() * (d.ages[1] - d.ages[0])); const years = d.unit === 'd' ? 0.03 : age; const v = vitals(d.vit, cs);
  const names = useMemo(() => { const all = [d.name, ...d.wrong]; return shuffle(all.length, cs + 5).map((i) => all[i]); }, [d, cs]);
  const list = useMemo(() => { const all = [...d.acts, ...d.not.map((x) => x[0])]; return shuffle(all.length, cs + 11).map((i) => all[i]); }, [d, cs]);
  const add = (ok: number, of: number) => setPts((p) => ({ got: p.got + ok, of: p.of + of }));
  const pickLevel = (l: Level) => { if (lvl) return; setLvl(l); add(l === d.level ? 1 : 0, 1); };
  const pickName = (n: string) => { if (nm) return; setNm(n); add(n === d.name ? 1 : 0, 1); };
  const act = (a: string) => { if (done) return; setActs((s) => (s.includes(a) ? s.filter((x) => x !== a) : s.length < 3 ? [...s, a] : s)); };
  const check = () => { if (done || acts.length < 3) return; setDone(true); add(acts.filter((a) => d.acts.includes(a)).length, 3); };
  const next = () => { setLvl(null); setNm(null); setActs([]); setDone(false); setSix(false); if (k + 1 >= DOORS.length) { setK(0); setSeed(seed + 1); } else setK(k + 1); };
  const over = lvl && lvl !== d.level ? (['clinic', 'today', 'now'].indexOf(lvl) < ['clinic', 'today', 'now'].indexOf(d.level) ? 'Too slow. ' : 'Faster than needed. ') : 'Right speed. ';
  return (
    <Frame id="rash-er" title="At the door: how fast, what, and which three things" sub="A new patient every time. Read the vital signs before the skin." src={['em-aafp10', 'em-nice', 'em-sscped']}>
      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground"><span>Patient {k + 1} of {DOORS.length} in this shift</span><span>{pts.got} of {pts.of} {pts.of === 1 ? 'point' : 'points'}</span></div>
      <div className="grid gap-4 md:grid-cols-[1.25fr_1fr]">
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border p-3 text-sm"><span className="font-semibold">{d.unit === 'd' ? `${age}-day-old ${d.who}` : `${age}-year-old ${d.who}`}. </span>{d.story}</div>
          <VitalStrip v={v} years={years} />
          <SkinPatch lesions={RASH[d.rash]} mm={d.mm} h={150} title="Close-up of the rash of this patient" />
          <ToneBar />
        </div>
        <div className="min-w-0"><BodyMap age={d.body} marks={d.marks} hue={d.hue ?? 'red'} title="Where the rash sits" /></div>
      </div>
      <div className="mt-4">
        <div className="mb-1 text-sm font-medium">1. How fast?</div>
        <div className="grid grid-cols-3 gap-2">{(['now', 'today', 'clinic'] as Level[]).map((l) => <button key={l} type="button" onClick={() => pickLevel(l)} disabled={!!lvl} className={cn('rounded-xl border px-2 py-2 text-sm font-semibold transition', !lvl && 'hover:border-primary', lvl && l === d.level && 'ring-2 ring-emerald-500', lvl === l && l !== d.level && 'ring-2 ring-rose-500')}>{LEVEL_NAME[l]}</button>)}</div>
      </div>
      {lvl && (
        <div className="fade-in mt-3 space-y-3">
          <p className="text-sm" aria-live="polite"><b>{over}</b>{d.clue}</p>
          <div><div className="mb-1 text-sm font-medium">2. Name it</div><div className="grid gap-2 sm:grid-cols-2">{names.map((n) => <button key={n} type="button" disabled={!!nm} onClick={() => pickName(n)} className={cn('rounded-xl border px-3 py-2 text-left text-sm transition', !nm && 'hover:border-primary', nm && n === d.name && 'ring-2 ring-emerald-500', nm === n && n !== d.name && 'ring-2 ring-rose-500')}>{n}</button>)}</div></div>
        </div>
      )}
      {nm && (
        <div className="fade-in mt-3">
          <div className="mb-1 text-sm font-medium">3. Your first three actions ({acts.length} of 3)</div>
          <div className="grid gap-2 sm:grid-cols-2">{list.map((a) => { const on = acts.includes(a), ok = d.acts.includes(a); return <button key={a} type="button" aria-pressed={on} disabled={done} onClick={() => act(a)} className={cn('rounded-xl border px-3 py-2 text-left text-sm transition', on && !done && 'border-primary bg-primary/15', done && ok && 'ring-2 ring-emerald-500', done && on && !ok && 'ring-2 ring-rose-500')}>{a}{done && !ok && <span className="mt-0.5 block text-xs text-muted-foreground">{d.not.find((x) => x[0] === a)?.[1]}</span>}</button>; })}</div>
          {!done && <Button className="mt-2" onClick={check} disabled={acts.length < 3}>Check</Button>}
        </div>
      )}
      {done && (
        <div className="fade-in mt-3 space-y-3">
          <Verdict tone={d.level === 'now' ? 'stop' : d.level === 'today' ? 'warn' : 'ok'} title={`${d.name}: ${LEVEL_NAME[d.level].toLowerCase()}`}>{d.dark} Full story: <Go id={d.to}>{d.toName}</Go>.</Verdict>
          {six && <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{TONES.map((t, i) => <figure key={t.id} className="min-w-0"><SkinPatch lesions={RASH[d.rash]} tone={i} h={150} title={`The same rash on ${t.name} skin`} /><figcaption className="mt-0.5 text-center text-[10px] text-muted-foreground">{t.name}</figcaption></figure>)}</div>}
          <div className="flex flex-wrap gap-2"><Button onClick={next}>Next patient</Button><Button variant="outline" onClick={() => setSix(!six)}><Eye className="h-4 w-4" /> {six ? 'Hide six tones' : 'See it on six tones'}</Button></div>
        </div>
      )}
    </Frame>
  );
}

/* ═════════════ danger-signs ═════════════ */
const SIGN_RASH: Record<Sign, { r: RashId; mm: number }> = { pain: { r: 'nf', mm: 200 }, purple: { r: 'mening', mm: 60 }, blister: { r: 'sjs', mm: 120 }, mucosa: { r: 'sjs', mm: 120 }, red90: { r: 'erythro', mm: 120 }, shock: { r: 'tss', mm: 120 }, breath: { r: 'hives', mm: 120 }, palms: { r: 'rmsf', mm: 60 }, face: { r: 'dress', mm: 120 }, drug: { r: 'dress', mm: 120 }, punched: { r: 'eh', mm: 60 }, immuno: { r: 'eg', mm: 60 }, newborn: { r: 'hsvnb', mm: 40 }, travel: { r: 'rmsf', mm: 60 } };
function DangerSigns() {
  const [on, setOn] = useState<Sign[]>(['mucosa', 'pain']); const [last, setLast] = useState<Sign>('mucosa');
  const flip = (s: Sign) => { setLast(s); setOn((o) => (o.includes(s) ? o.filter((x) => x !== s) : [...o, s])); };
  const rank = rankDangers(on).slice(0, 5); const top = rank[0]?.s ?? 1; const cur = SIGNS.find((s) => s.id === last) ?? SIGNS[0]; const pic = SIGN_RASH[last];
  return (
    <Frame id="danger-signs" title="Which danger does this sign point to?" sub="Tap every sign you find. The list re-ranks and says what to do first." src={['em-aafp10', 'em-nice', 'em-yellow', 'em-fn']}>
      <Presets items={[{ l: 'Sore skin, raw lips, new drug', v: ['pain', 'mucosa', 'drug', 'blister'] as Sign[] }, { l: 'Purple and in shock', v: ['purple', 'shock'] as Sign[] }, { l: 'Leg pain, faint patch', v: ['pain', 'shock'] as Sign[] }, { l: 'Clear', v: [] as Sign[] }]} onPick={(v) => { setOn(v); if (v[0]) setLast(v[0]); }} />
      <div className="flex flex-wrap gap-1.5">{SIGNS.map((s) => <Chip key={s.id} on={on.includes(s.id)} onClick={() => flip(s.id)}>{s.l}</Chip>)}</div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2"><SkinPatch lesions={RASH[pic.r]} mm={pic.mm} h={150} title={`Example rash for the sign: ${cur.l}`} /><p className="text-sm"><b>{cur.l}.</b> {cur.look}</p><ToneBar /></div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          {rank.length === 0 && <p className="text-sm text-muted-foreground">{on.length ? 'One weak sign alone points nowhere yet. Undress the patient, press the skin, look at eyes, mouth, palms and soles.' : 'Tap a sign to begin.'}</p>}
          {rank.map(({ d, s, why }, i) => (
            <div key={d.id} className="rounded-xl border p-2.5 text-sm">
              <div className="flex items-baseline justify-between gap-2"><span className="font-semibold">{i + 1}. {d.to ? <Go id={d.to}>{d.name}</Go> : d.name}</span><span className="shrink-0 text-xs text-muted-foreground">{why.length} sign{why.length === 1 ? '' : 's'}</span></div>
              <div className="my-1 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full" style={{ width: `${(s / top) * 100}%`, background: i === 0 ? RED : AMBER }} /></div>
              <div className="text-muted-foreground">{d.first}</div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">The bars rank how many of your signs fit each of {DANGERS.length} emergencies. They are not probabilities.</p>
    </Frame>
  );
}

/* ═════════════ isolation-picker ═════════════ */
function IsolationPicker() {
  const [q, setQ] = useState<IsoIn>({ rash: 'petechial', vhf: false, localized: false, cough: true, gas: false }); const o = isolation(q); const tone = useTone(); const skin = TONES[tone].base;
  const set = (p: Partial<IsoIn>) => setQ({ ...q, ...p });
  const names = [o.airborne && 'Airborne', o.droplet && 'Droplet', o.contact && 'Contact', o.eye && 'Eye and face cover'].filter(Boolean) as string[];
  const gear: [string, boolean][] = [['Closed door, negative pressure', o.airborne], [o.airborne ? 'N95 respirator' : 'Surgical mask', o.airborne || o.droplet], ['Gown and gloves', o.contact], ['Face shield', o.eye || o.droplet], ['Hand hygiene', true]];
  return (
    <Frame id="isolation-picker" title="Mask, gown or closed door?" sub="Pick the rash. The staff member dresses for the CDC syndrome table, before anyone knows the germ." src={['em-iso']}>
      <Segmented label="What you see" value={q.rash} onChange={(rash) => set({ rash })} options={[{ v: 'petechial', l: 'Fever and purple spots' }, { v: 'vesicular', l: 'Blisters' }, { v: 'maculopapular', l: 'Fever and flat spots' }, { v: 'wound', l: 'Draining wound' }]} />
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          {q.rash === 'petechial' && <Toggle label="Back from a viral hemorrhagic fever area within 10 days" on={q.vhf} onChange={(vhf) => set({ vhf })} />}
          {q.rash === 'vesicular' && <Toggle label="Herpes simplex, or shingles in one dermatome, healthy host" on={q.localized} onChange={(localized) => set({ localized })} />}
          {q.rash === 'maculopapular' && <Toggle label="Cough, runny nose, sore eyes" on={q.cough} onChange={(cough) => set({ cough })} />}
          {q.rash === 'wound' && <Toggle label="Invasive group A strep suspected" on={q.gas} onChange={(gas) => set({ gas })} />}
          <Verdict tone={o.airborne ? 'stop' : names.length ? 'warn' : 'ok'} title={names.length ? `${names.join(' + ')} precautions` : 'Standard precautions'}>{o.why} Until {o.until}.</Verdict>
          <ul className="space-y-1 text-sm">{gear.map(([l, on]) => <li key={l} className={cn('flex items-center gap-2', !on && 'text-muted-foreground line-through')}><span aria-hidden className={cn('inline-block h-3 w-3 rounded-full border', on && 'bg-primary')} />{l}</li>)}</ul>
        </div>
        <svg viewBox="0 0 240 200" className="h-auto w-full rounded-xl border" role="img" aria-label="Staff member at the room door">
          <title>{`Staff member dressed for ${names.length ? names.join(' and ') : 'standard'} precautions`}</title>
          <rect x={0} y={170} width={240} height={30} className="fill-muted" />
          <rect x={128} y={26} width={86} height={144} rx={3} fill={o.airborne ? 'hsl(212 60% 50% / .35)' : 'none'} stroke="currentColor" strokeWidth={3} className="text-muted-foreground" />
          {o.airborne ? <g stroke={BLUE} strokeWidth={2.5} fill="none">{[58, 92, 126].map((y) => <path key={y} d={`M118,${y} h34 m-7,-5 l7,5 l-7,5`} />)}<text x={171} y={48} textAnchor="middle" fontSize={11} stroke="none" fill="currentColor">door shut</text></g> : <text textAnchor="middle" fontSize={11} fill="currentColor"><tspan x={171} y={94}>door may</tspan><tspan x={171} y={108}>stay open</tspan></text>}
          <rect x={40} y={82} width={44} height={62} rx={10} fill={o.contact ? 'hsl(48 90% 62%)' : 'hsl(212 40% 60%)'} stroke="currentColor" strokeWidth={1} />
          <rect x={46} y={142} width={13} height={30} rx={3} fill="hsl(212 25% 40%)" /><rect x={65} y={142} width={13} height={30} rx={3} fill="hsl(212 25% 40%)" />
          <rect x={26} y={86} width={13} height={44} rx={6} fill={o.contact ? 'hsl(48 90% 62%)' : 'hsl(212 40% 60%)'} /><rect x={85} y={86} width={13} height={44} rx={6} fill={o.contact ? 'hsl(48 90% 62%)' : 'hsl(212 40% 60%)'} />
          {[32.5, 91.5].map((x) => <circle key={x} cx={x} cy={134} r={7.5} fill={o.contact ? 'hsl(265 60% 65%)' : skin} />)}
          <circle cx={62} cy={58} r={21} fill={skin} stroke="currentColor" strokeWidth={0.8} />
          <circle cx={54} cy={54} r={2} fill="#1d1310" /><circle cx={70} cy={54} r={2} fill="#1d1310" />
          {(o.airborne || o.droplet) && <path d={o.airborne ? 'M46,60 Q62,48 78,60 Q80,76 62,78 Q44,76 46,60Z' : 'M45,62 H79 V72 Q62,82 45,72Z'} fill={o.airborne ? '#f7f4ee' : 'hsl(200 70% 75%)'} stroke="#7a7a7a" strokeWidth={0.8} />}
          {(o.eye || o.droplet) && <path d="M40,44 H84 V74 Q62,92 40,74Z" fill="hsl(200 80% 70% / .28)" stroke="hsl(200 60% 50%)" strokeWidth={1} />}
          <text x={62} y={192} textAnchor="middle" fontSize={10} fill="currentColor">you, before you go in</text>
        </svg>
      </div>
    </Frame>
  );
}
/* ═════════════ petechiae-path ═════════════ */
const PET0: PetIn = { ill: false, dist: 'below', size: 1.5, spreading: false, refill: 2, temp: 38.7, crp: 14, wbc: 12, hours: 1, cough: false };
const STUDIES: { l: string; pct: number; n: string }[] = [{ l: 'UK and Ireland emergency rooms, 2017 to 2019', pct: 1, n: '19 of 1,329' }, { l: 'Nottingham, 1990s, before the vaccines', pct: 11, n: '24 of 218' }, { l: 'NBL cohort', pct: 23, n: '145 of 625' }];
function PetechiaePath() {
  const [q, setQ] = useState<PetIn>(PET0); const [glass, setGlass] = useState(false); const [base, setBase] = useState(0);
  const set = (p: Partial<PetIn>) => setQ((s) => ({ ...s, ...p })); const r = petechiae(q);
  const rad = clamp(q.size * 2, 1.2, 30); const big = q.size > 2; const n = Math.round(clamp(44 - q.size * 1.8, 8, 44) + (q.spreading ? 14 : 0));
  const les: Lesion[] = [...(glass ? [] : [{ k: 'macule', x: 120, y: 74, r: 88, hue: 'red', s: 0.3, soft: true, irr: 0.3, seed: 4, aspect: 1.4 } as Lesion]), ...spots(Math.round(n * 0.7), 17, 1, Math.min(2, rad), { k: 'purpura', hue: q.size > 2 ? 'violet' : 'red', s: 0.95 }, 5), ...spots(big ? Math.max(4, Math.round(n * 0.25)) : Math.round(n * 0.3), 52, rad * 0.7, rad, { k: 'purpura', hue: big ? 'violet' : 'red', s: 0.95, irr: big ? 0.6 : 0.15 }, 6)];
  const marks: Record<string, number> = q.dist === 'svc' ? { cheeks: 0.8, forehead: 0.6, neck: 0.9, upperBack: 0.15 } : { chest: 0.4, abdomen: 0.7, thighF: 0.9, shin: 0.9, calf: 0.8, buttocks: 0.6, forearmF: 0.5 };
  const st = STUDIES[base]; const after = postTest(st.pct, 83, 88, big);
  const plan = { treat: ['Ceftriaxone now, blood culture on the way in, no wait for tests or lumbar puncture', 'Fluids and a second line if refill is slow; call intensive care early', 'Droplet mask for 24 hours; ring the spots'], observe: ['Blood count, CRP, culture, clotting; senior review', 'Ring every spot, look again each hour, at least 4 hours', 'Any doubt, any new spot over 2 mm, any drift in how the child looks: treat'], home: ['Home with a written list: new spots, sleepy, cold hands, sore legs', 'Show the parents the glass test and the color to look for on their child', 'Review by phone or in person the next day'] }[r.level];
  return (
    <Frame id="petechiae-path" title="Fever and spots: treat, watch or home?" sub="Set the child in front of you. Every line names the study or rule behind it." src={['em-pic', 'em-mandl', 'em-wells', 'em-ggc', 'em-nice']}>
      <Presets items={[{ l: 'Cough, spots on the face', v: { ...PET0, dist: 'svc' as const, size: 1, temp: 38.1, crp: 4, wbc: 9, hours: 2, cough: true } }, { l: 'Well, spots on the legs', v: PET0 }, { l: 'Watched 4 hours, tests clean', v: { ...PET0, crp: 4, wbc: 9, hours: 4 } }, { l: 'Cold hands, purple blotches', v: { ...PET0, ill: true, size: 9, spreading: true, refill: 5, temp: 39.8, crp: 96, wbc: 3.4 } }]} onPick={(v) => { setQ(v); setGlass(false); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={les} mm={60} h={150} title={`Spots up to ${q.size} mm${glass ? ', seen through a glass pressed on the skin' : ''}`}>
            {glass && <g><rect x={18} y={10} width={204} height={122} rx={16} fill="#fff" opacity={0.2} stroke="#ffffff" strokeWidth={2} /><path d="M40,22 L96,22 L56,120 L34,120Z" fill="#fff" opacity={0.18} /></g>}
          </SkinPatch>
          <div className="flex flex-wrap items-center gap-2"><Button variant="soft" onClick={() => setGlass(!glass)}>{glass ? 'Lift the glass' : 'Press with a glass'}</Button><span className="text-xs text-muted-foreground">{glass ? 'The flush empties. The spots stay: blood has left the vessels.' : 'Flush and spots look alike until you press.'}</span></div>
          <ToneBar />
          <BodyMap age="child" marks={marks} hue={big ? 'violet' : 'red'} title={q.dist === 'svc' ? 'Spots only above the nipple line' : 'Spots below the nipple line too'} className="max-w-[240px]" />
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Where are the spots?" value={q.dist} onChange={(dist) => set({ dist })} options={[{ v: 'svc', l: 'Only above the nipple line' }, { v: 'below', l: 'Below it too' }]} />
          <Slider label="Largest spot" value={q.size} min={0.5} max={15} step={0.5} unit=" mm" onChange={(size) => set({ size })} hint={q.size <= 2 ? 'Petechia: up to 2 mm' : q.size <= 10 ? 'Purpura: over 2 mm' : 'Ecchymosis: over 1 cm'} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Looks ill" on={q.ill} onChange={(ill) => set({ ill })} hint="limp, gray, too quiet, inconsolable" /><Toggle label="Spreading now" on={q.spreading} onChange={(spreading) => set({ spreading })} /><Toggle label="Hard cough or vomiting" on={q.cough} onChange={(cough) => set({ cough })} /></div>
          <div className="grid gap-3 sm:grid-cols-2"><Slider label="Capillary refill" value={q.refill} min={1} max={7} unit=" s" onChange={(refill) => set({ refill })} /><Slider label="Temperature" value={q.temp} min={37} max={41} step={0.1} unit=" °C" onChange={(temp) => set({ temp })} /><Slider label="CRP" value={q.crp} min={0} max={250} unit=" mg/L" onChange={(crp) => set({ crp })} /><Slider label="White cells" value={q.wbc} min={1} max={35} step={0.1} unit=" ×10³/µL" onChange={(wbc) => set({ wbc })} /></div>
          <Slider label="Hours watched" value={q.hours} min={0} max={8} unit=" h" onChange={(hours) => set({ hours })} />
        </div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Verdict tone={r.level === 'treat' ? 'stop' : r.level === 'observe' ? 'warn' : 'ok'} title={r.level === 'treat' ? 'Treat as meningococcal sepsis now' : r.level === 'observe' ? 'Test, ring the spots and watch' : 'Home, with a clear way back'}><Bullets items={plan} /></Verdict>
        <ul className="space-y-1.5 text-sm">{r.reasons.map((x) => <li key={x.t} className="flex gap-2"><span aria-hidden className="mt-1.5 h-2.5 w-2.5 shrink-0" style={{ background: x.bad ? RED : GREEN, borderRadius: x.bad ? 0 : 9 }} /><span>{x.bad ? 'Against: ' : 'For home: '}{x.t} <Cite ids={[x.src]} /></span></li>)}</ul>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="text-sm font-semibold">Why old studies sound scarier: the base rate</div>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">{STUDIES.map((s, i) => <Chip key={s.l} on={i === base} onClick={() => setBase(i)}>{s.l}<span className="block text-xs text-muted-foreground">{s.n} had meningococcal disease</span></Chip>)}</div>
        <div className="mt-3 space-y-2 text-sm">{([['Before you look', st.pct, BLUE], [big ? 'After seeing purpura over 2 mm' : 'After seeing none over 2 mm', after, big ? RED : GREEN]] as [string, number, string][]).map(([l, p, c]) => <div key={l}><div className="flex justify-between"><span>{l}</span><b className="tabular-nums">{p.toFixed(1)}%</b></div><div className="h-2.5 rounded-full bg-muted"><div className="h-2.5 rounded-full transition-all" style={{ width: `${clamp(p, 0.5, 100)}%`, background: c }} /></div></div>)}</div>
        <p className="mt-2 text-xs text-muted-foreground">Sensitivity 83% and specificity 88% for purpura, carried from Nottingham to each setting. In 2020 most children with fever and spots had a virus, yet even {Math.round(postTest(1, 83, 88))}% is far too high to send a child with purpura home.</p>
      </div>
    </Frame>
  );
}

/* ═════════════ ceftriaxone-now ═════════════ */
const CONTACTS: { l: string; yes: boolean; why: string }[] = [
  { l: 'Sister who shares the home', yes: true, why: 'Household contact in the 7 days before the first symptom.' },
  { l: 'Child in the same daycare room', yes: true, why: 'Child care contacts count as close contacts.' },
  { l: 'Boyfriend, kissed yesterday', yes: true, why: 'Direct contact with saliva.' },
  { l: 'Doctor who intubated without a mask', yes: true, why: 'Airway work without a mask means exposure to secretions.' },
  { l: 'Nurse who gave the IV drug, no airway work', yes: false, why: 'No contact with secretions.' },
  { l: 'Classmate across the school hall', yes: false, why: 'Casual contact does not need a drug.' },
  { l: 'Seat neighbor on a 9-hour flight', yes: true, why: 'Next seat on a flight of more than 8 hours.' },
];
function CeftriaxoneNow() {
  const [months, setMonths] = useState(30); const [kg, setKg] = useState(13); const [min, setMin] = useState(12); const [who, setWho] = useState(0);
  const years = months / 12; const days = months === 0 ? 14 : 999; const c = ceftriaxone(kg, years, days); const p = prophylaxis(kg, months === 0 ? 0.03 : years); const ct = CONTACTS[who];
  const ageL = months === 0 ? 'newborn (28 days or younger)' : months < 24 ? `${months} months` : `${Math.floor(years)} years`;
  return (
    <Frame id="ceftriaxone-now" title="First dose and the contacts" sub="Weight in, milligrams out. Then decide who else needs a drug." src={['em-ceftriaxone', 'em-nice', 'em-cdcmen']}>
      <Presets items={[{ l: 'Toddler, 13 kg', v: [30, 13] }, { l: 'Teenager, 58 kg', v: [192, 58] }, { l: 'Baby of 4 months, 6.5 kg', v: [4, 6.5] }, { l: 'Newborn, 3.5 kg', v: [0, 3.5] }]} onPick={([a, w]) => { setMonths(a); setKg(w); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Age" value={months} min={0} max={480} step={1} unit=" months" onChange={setMonths} hint={ageL} />
          <Slider label="Weight" value={kg} min={2} max={120} step={0.5} unit=" kg" onChange={setKg} />
          <Slider label="Minutes since arrival" value={min} min={0} max={90} unit=" min" onChange={setMin} accent={min > 60 ? RED : min > 30 ? AMBER : GREEN} hint={min > 60 ? 'Past the hour. Give it now.' : `${60 - min} minutes left of the first hour`} />
        </div>
        <div className="space-y-3">
          {c.text === 'newborn' ? <Verdict tone="stop" title="Not ceftriaxone in this age group">It pushes bilirubin off albumin and forms crystals with IV calcium. The label bars it in jaundiced newborns and with any IV calcium at 28 days or younger. Use the newborn sepsis protocol of your unit, and add acyclovir if there is any vesicle: <Go id="newborn-blisters">newborn blisters</Go>.</Verdict>
            : <><div className="grid grid-cols-2 gap-2"><Stat label="First dose, IV or into bone" value={`${c.mg.toLocaleString('en-US')} mg`} tone={RED} /><Stat label="Then" value={c.text === 'adult' ? '2 g every 12 h' : '100 mg/kg/day'} /></div>
              <Verdict tone="info" title={c.text === 'adult' ? 'Adult dose: 2 g every 12 hours' : `100 mg/kg × ${kg} kg = ${Math.round(kg * 100).toLocaleString('en-US')} mg`}>{c.text === 'adult' ? 'From about 40 kg this tool uses the adult dose, 4 g a day at most.' : 'Once a day or split every 12 hours, 4 g a day at most.'} NICE stops at 5 days in a patient who has recovered. No vein within minutes: use bone, or muscle.</Verdict></>}
        </div>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="text-sm font-semibold">Who gets a protective drug?</div>
        <div className="mt-2 flex flex-wrap gap-1.5">{CONTACTS.map((x, i) => <Chip key={x.l} on={i === who} onClick={() => setWho(i)}>{x.l}</Chip>)}</div>
        <div className="mt-3"><Verdict tone={ct.yes ? 'warn' : 'ok'} title={ct.yes ? 'Yes, as soon as possible' : 'No drug'}>{ct.why} {ct.yes ? 'Little use later than 14 days after the patient fell ill.' : 'Explain the warning signs instead.'}</Verdict></div>
        <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[420px] text-left text-sm"><caption className="mb-1 text-left text-xs text-muted-foreground">Doses for a contact of the age and weight set above</caption><thead><tr className="text-xs text-muted-foreground"><th className="py-1 pr-2 font-medium">Drug</th><th className="pr-2 font-medium">Dose here</th><th className="font-medium">Remember</th></tr></thead><tbody>
          {[['Ceftriaxone, muscle', `${p.ceftriaxone} mg once`, 'First choice in pregnancy'], ['Rifampin, mouth', `${p.rifampin} mg every 12 h for 2 days`, `${p.rifPerKg} mg/kg, 600 mg at most. Orange tears, weaker birth control pill`], ['Ciprofloxacin, mouth', `${p.cipro} mg once`, 'Not where 2 or more resistant cases make up 20% of cases in 12 months'], ['Azithromycin, mouth', `${p.azithro} mg once`, 'The stand-in where ciprofloxacin fails']].map((x) => <tr key={x[0]} className="border-t align-top"><td className="py-1.5 pr-2 font-medium">{x[0]}</td><td className="pr-2 tabular-nums">{x[1]}</td><td className="text-muted-foreground">{x[2]}</td></tr>)}
        </tbody></table></div>
      </div>
    </Frame>
  );
}

/* ═════════════ nec-fasc-plane ═════════════ */
function FasciaDrawing({ h, finger }: { h: number; finger: boolean }) {
  const s = fasciaAt(h); const tone = useTone(); const t = TONES[tone]; const W = 360, c = 150; const half = 145 * s.deep; const wave = (x: number, y: number, a = 2) => y + Math.sin(x / 23) * a;
  const strip = (x0: number, x1: number, y0: number, y1: number, a = 2) => { const xs = Array.from({ length: 25 }, (_, i) => x0 + ((x1 - x0) * i) / 24); return `M${xs.map((x) => `${x.toFixed(1)},${wave(x, y0, a).toFixed(1)}`).join(' L')} L${[...xs].reverse().map((x) => `${x.toFixed(1)},${wave(x, y1, a).toFixed(1)}`).join(' L')}Z`; };
  const layers: [string, number, number, string][] = [['epidermis', 40, 50, t.base], ['dermis', 50, 84, '#f1c9cb'], ['fat', 84, 142, '#f8e6b6'], ['fascia', 142, 154, '#e8e4ee'], ['muscle', 154, 206, '#b5484a']];
  const pink = 145 * s.pink, dusk = 145 * s.dusk, dead = 145 * s.dead; const germs = scatter(Math.round(18 + 60 * s.deep), 7, { x: Math.max(4, c - half), y: 139, w: Math.min(292, half * 2), h: 18 }, 1, 1.7, 0.4);
  return (
    <svg viewBox={`0 0 ${W} 222`} className="h-auto w-full rounded-xl border" role="img" aria-label="Skin to muscle in cross-section">
      <title>{`Cross-section at ${h} hours: death along the fascia is wider than the change in the skin`}</title>
      <defs><clipPath id="em-tissue"><rect x={0} y={0} width={304} height={222} /></clipPath></defs>
      <g clipPath="url(#em-tissue)">
      {layers.map(([id, a, b, col]) => <path key={id} d={strip(0, 304, a, b)} fill={col} />)}
      {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={10 + (i % 17) * 20 + (i > 16 ? 10 : 0)} cy={i > 16 ? 126 : 102} r={10} fill="#fdf3d4" stroke="#dfc27a" strokeWidth={0.7} />)}
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${i * 32 - 6},${168 + (i % 2) * 16} q18,-6 40,0`} stroke="#8e2f33" strokeWidth={2} fill="none" opacity={0.6} />)}
      <path d={strip(c - half, c + half, 139, 157)} fill="#6d6a3e" opacity={0.85} />
      <path d={strip(c - half * 0.7, c + half * 0.7, 120, 142)} fill="#8a7d4a" opacity={0.32} />
      {germs.map((g, i) => <circle key={i} cx={g.x} cy={g.y} r={g.r} fill="#2f2350" />)}
      {pink > 0 && <path d={strip(c - pink, c + pink, 40, 84)} fill={lesionColor(tone, 'red', 0.8)} opacity={0.4} />}
      {dusk > 0 && <path d={strip(c - dusk, c + dusk, 40, 84)} fill={lesionColor(tone, 'violet', 0.9)} opacity={0.6} />}
      {dead > 0 && <path d={strip(c - dead, c + dead, 40, 90)} fill="#1c1513" opacity={0.85} />}
      {[34, 92, 150, 208, 266].map((x) => { const clot = Math.abs(x - c) < half * 0.92; return <g key={x}><path d={`M${x},142 C${x + 8},120 ${x - 8},100 ${x},62`} stroke={clot ? '#241015' : '#c8484a'} strokeWidth={3} fill="none" strokeDasharray={clot ? '5 2' : undefined} />{clot && <circle cx={x} cy={128} r={4.4} fill="#241015" />}</g>; })}
      {s.bullae && [c - 22, c + 20].map((x, i) => <path key={x} d={`M${x - 13 - i * 2},41 q${13 + i * 2},-26 ${26 + i * 4},0Z`} fill={h > 36 ? '#5a1028' : '#e9c98a'} stroke="#7a4a3a" strokeWidth={0.8} opacity={0.92} />)}
      {s.crepitus && Array.from({ length: 9 }, (_, i) => <circle key={i} cx={c - 60 + i * 15} cy={112 + (i % 3) * 9} r={3} fill="#fff" stroke="#888" strokeWidth={0.6} />)}
      {finger && <g><path d={`M${c - 9},38 L${c - 9},140 M${c + 11},38 L${c + 11},140`} stroke="#fff" strokeWidth={1.5} /><rect x={c - 8} y={4} width={18} height={140} rx={9} fill={mix(t.base, '#ffffff', 0.15)} stroke="#444" strokeWidth={1} /><path d={`M${c - 40},148 h-26 m0,0 l7,-4 m-7,4 l7,4 M${c + 42},148 h26 m0,0 l-7,-4 m7,4 l-7,4`} stroke="#fff" strokeWidth={2.4} fill="none" /></g>}
      </g>
      <g fontSize={10.5} fill="currentColor">{layers.map(([id, a, b]) => <text key={id} x={308} y={(a + b) / 2 + 3}>{id}</text>)}</g>
      <path d={`M${c - half},214 h${half * 2} M${c - half},210 v8 M${c + half},210 v8`} stroke={RED} strokeWidth={2} fill="none" />
      <path d={`M${c - pink},30 h${pink * 2} M${c - pink},26 v8 M${c + pink},26 v8`} stroke={BLUE} strokeWidth={2} fill="none" />
    </svg>
  );
}
function NecFascPlane() {
  const [h, setH] = useState(10); const [under, setUnder] = useState(false); const [finger, setFinger] = useState(false); const [op, setOp] = useState(8);
  const s = fasciaAt(h); const d = surgeryDeaths(op);
  const les: Lesion[] = [{ k: 'macule', x: 120, y: 74, r: 8 + 62 * s.pink, hue: 'red', s: 0.42, soft: true, irr: 0.35, seed: 6, aspect: 1.35 },
    ...(s.dusk > 0 ? [{ k: 'macule', x: 122, y: 75, r: 62 * s.dusk, hue: 'gray', s: 0.75, soft: true, irr: 0.5, seed: 11, aspect: 1.3 } as Lesion] : []),
    ...(s.bullae ? [{ k: 'bulla', x: 108, y: 66, r: 8, hue: h > 36 ? 'violet' : 'yellow', seed: 3 } as Lesion, { k: 'bulla', x: 136, y: 84, r: 11, hue: h > 36 ? 'violet' : 'yellow', seed: 7 } as Lesion] : []),
    ...(s.dead > 0 ? [{ k: 'macule', x: 122, y: 75, r: Math.max(1, 62 * s.dead), hue: 'black', s: 0.9, irr: 0.6, seed: 15, aspect: 1.3 } as Lesion] : [])];
  const stage = h < 24 ? ['Early', 'Pain far beyond the skin. Mild swelling and warmth, looks like cellulitis. This is the moment to operate.'] : h < 48 ? ['Middle', 'Dusky skin and blisters. Pulse up, pressure slipping. Pain begins to give way to numbness as nerves die.'] : ['Late', 'Blood-filled blisters, black skin, gas you can feel, numbness, shock.'];
  return (
    <Frame id="nec-fasc-plane" title="What the fascia knows and the skin does not" sub="Move the clock. Red bar: dead fascia. Blue bar: skin that looks abnormal." src={['em-cdcnf', 'em-puvanendran', 'em-china25', 'em-psnet', 'em-surgtime']}>
      <Slider label="Hours since the pain began" value={h} min={0} max={72} unit=" h" onChange={setH} accent={h < 24 ? AMBER : RED} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <FasciaDrawing h={h} finger={finger} />
          <div className="flex flex-wrap gap-2"><Button variant="soft" onClick={() => setFinger(!finger)}>{finger ? 'Close the wound' : 'Finger test'}</Button></div>
          {finger && <Verdict tone="stop" title="Positive: the finger glides along the fascia">A 2 cm cut under local anesthetic. No bleeding, thin gray "dishwater" fluid, fat that parts from fascia with no resistance. Healthy tissue holds and bleeds.</Verdict>}
        </div>
        <div className="min-w-0 space-y-2">
          <SkinPatch lesions={les} mm={300} h={150} title={`The skin from above at ${h} hours`}>{under && <path d={blob(120, 74, 20 + 60 * s.deep, 0.35, 5, 1.35)} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="6 4" />}</SkinPatch>
          <Toggle label="Draw the dead fascia on the skin" on={under} onChange={setUnder} />
          <ToneBar />
          <div className="grid grid-cols-3 gap-2"><Stat label="Pain" value={`${Math.round(s.pain)}/10`} tone={s.numb ? AMBER : RED} /><Stat label="Feeling" value={s.numb ? 'numb' : 'intact'} /><Stat label="Crepitus" value={s.crepitus ? 'yes' : 'no'} /></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={h < 24 ? 'warn' : 'stop'} title={`${stage[0]} stage`}>{stage[1]} On dark skin the first flush may not show: trust pain, hardness, heat and swelling beyond any edge.</Verdict></div>
      <div className="mt-4 rounded-xl border p-3">
        <Slider label="Hours from arrival to the operating room" value={op} min={1} max={24} unit=" h" onChange={setOp} accent={op < 6 ? GREEN : op < 12 ? AMBER : RED} />
        <div className="mt-2 grid grid-cols-10 gap-1" role="img" aria-label={`About ${d.pct} of 100 patients die`}>{Array.from({ length: 100 }, (_, i) => <span key={i} className="h-2.5 rounded-sm" style={{ background: i < d.pct ? RED : 'hsl(150 40% 45% / .45)' }} />)}</div>
        <p className="mt-2 text-sm"><b>{d.pct} of 100 die</b> when surgery starts {op < 6 ? 'within 6 hours' : op < 12 ? 'within 12 hours' : 'after 12 hours'}. Pooled studies: 19% against 32% at the 6-hour cut, 19% against 34% at the 12-hour cut. Sicker patients may also reach surgery at different times, so part of the gap is not caused by the wait.</p>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Schematic clock. CDC dates dusky skin and blisters to 24 to 48 hours in strep disease. Mixed infections can take 2 to 4 days. Width of spread is drawn to show the idea, not measured.</p>
    </Frame>
  );
}

/* ═════════════ tss-criteria ═════════════ */
const STAPH_SYS = ['Vomiting or diarrhea at onset', 'Severe muscle pain or creatine kinase over 2 times normal', 'Beefy red vagina, mouth or eyes', 'Creatinine or urea over 2 times normal, or pus cells without infection', 'Bilirubin, AST or ALT over 2 times normal', 'Platelets under 100,000', 'Confused, no focal signs'];
const STREP_SYS = ['Creatinine 2 mg/dL or more, or twice the baseline', 'Platelets 100,000 or fewer, or DIC', 'Liver tests twice normal or more', 'Acute respiratory distress syndrome', 'Diffuse macular rash that may peel', 'Dead tissue: fasciitis, myositis, gangrene'];
function TssCriteria() {
  const [kind, setKind] = useState<'staph' | 'strep'>('staph'); const [q, setQ] = useState<Omit<StaphIn, 'systems'>>({ fever: true, rash: true, bp: true, peel: false, excluded: true }); const [ss, setSs] = useState<number[]>([0, 1, 2]);
  const [bp, setBp] = useState(true); const [org, setOrg] = useState<number[]>([0, 5]); const [site, setSite] = useState<'none' | 'open' | 'sterile'>('sterile');
  const a = staphTss({ ...q, systems: ss.length }), b = strepTss({ bp, organs: org.length, site }); const flip = (l: number[], i: number) => (l.includes(i) ? l.filter((x) => x !== i) : [...l, i]);
  const ROW: [string, string, string][] = [['Typical start', 'Tampon, nasal pack, burn, surgical wound, small abscess', 'Wound, chickenpox, birth, blunt bruise, often no door found'], ['Leading sign', 'Sunburn-like erythema, then peeling at 1 to 2 weeks', 'Severe limb pain; a rash is one option of six'], ['Culture', 'Not needed for the diagnosis', 'Group A strep from blood or deep tissue confirms it'], ['Course', 'Can return: up to 60% of menstrual cases with continued tampon use', 'Pressure falls 24 to 48 hours after the first symptom; deaths can pass 30%, fewer in children'], ['Contacts', 'No drug', 'Drug offered if someone at home is 65 or older or at risk']];
  return (
    <Frame id="tss-criteria" title="Toxic shock: count the criteria" sub="Case definitions count cases. Treat on suspicion, before the count is full." src={['em-tss11', 'em-stss10', 'em-cdcstss']}>
      <Segmented value={kind} onChange={setKind} options={[{ v: 'staph', l: 'Staphylococcal' }, { v: 'strep', l: 'Streptococcal' }]} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          {kind === 'staph' ? <>
            <Toggle label="Fever 38.9 °C (102 °F) or more" on={q.fever} onChange={(fever) => setQ({ ...q, fever })} /><Toggle label="Diffuse macular erythroderma" on={q.rash} onChange={(rash) => setQ({ ...q, rash })} hint="on dark skin: a deeper or grayer tone, warmth, red eyes and palms" /><Toggle label="Systolic 90 mmHg or less" on={q.bp} onChange={(v) => setQ({ ...q, bp: v })} hint="under 16 years: below the 5th centile" /><Toggle label="Peeling 1 to 2 weeks later" on={q.peel} onChange={(peel) => setQ({ ...q, peel })} hint="palms and soles above all" />
            <div className="text-sm font-medium">Organ systems: {ss.length} of 7 (3 needed)</div><div className="grid gap-1.5">{STAPH_SYS.map((x, i) => <Chip key={x} on={ss.includes(i)} onClick={() => setSs(flip(ss, i))}>{x}</Chip>)}</div>
            <Toggle label="RMSF, leptospirosis, measles and other cultures negative" on={q.excluded} onChange={(excluded) => setQ({ ...q, excluded })} /></>
            : <><Toggle label="Systolic 90 mmHg or less (child: below the 5th centile)" on={bp} onChange={setBp} /><div className="text-sm font-medium">Organs: {org.length} of 6 (2 needed)</div><div className="grid gap-1.5">{STREP_SYS.map((x, i) => <Chip key={x} on={org.includes(i)} onClick={() => setOrg(flip(org, i))}>{x}</Chip>)}</div>
              <Segmented label="Group A strep grown from" value={site} onChange={setSite} options={[{ v: 'none', l: 'nowhere yet' }, { v: 'open', l: 'throat or wound' }, { v: 'sterile', l: 'blood or deep tissue' }]} /></>}
        </div>
        <div className="space-y-3">
          {kind === 'staph' ? <Verdict tone={a.cls === 'no' ? 'warn' : 'stop'} title={a.cls === 'confirmed' ? 'Confirmed case: 5 of 5' : a.cls === 'probable' ? 'Probable case: 4 of 5' : a.cls === 'open' ? `${a.met} of 5, look-alikes still open` : `${a.met} of 5: not a case yet`}>{a.cls === 'no' || a.cls === 'open' ? 'If the patient is in shock with this rash, treat as toxic shock now.' : a.cls === 'probable' && !q.peel ? 'On day 1 no one can have five: peeling comes later. Treatment does not wait for it.' : 'Find and remove the source. A menstrual case can come back: no tampons.'}</Verdict>
            : <Verdict tone={b.cls === 'no' ? 'warn' : 'stop'} title={b.cls === 'confirmed' ? 'Confirmed case' : b.cls === 'probable' ? 'Probable case' : b.cls === 'clinical' ? 'Clinical picture complete, no germ yet' : 'Definition not met'}>{b.cls === 'no' ? 'Low pressure and 2 organs are needed within 48 hours. Severe limb pain with fever is enough to act on.' : 'Penicillin plus clindamycin or linezolid, IVIG to be discussed, and a surgeon to look for the source.'}</Verdict>}
          <Verdict tone="info" title="Do now"><Bullets items={['Take out tampon or packing; open and wash every wound', 'Balanced fluid, then a vasopressor', 'Vancomycin plus an anti-staph beta-lactam until the germ is known, plus clindamycin or linezolid to stop toxin production', 'Surgeon if there is pain, swelling or pus']} /></Verdict>
          <div className="overflow-x-auto"><table className="w-full min-w-[340px] text-left text-xs"><thead><tr><th className="py-1 pr-2" /><th className="pr-2 font-semibold">Staph</th><th className="font-semibold">Strep</th></tr></thead><tbody>{ROW.map((r) => <tr key={r[0]} className="border-t align-top"><td className="py-1.5 pr-2 font-medium">{r[0]}</td><td className={cn('pr-2', kind === 'staph' && 'font-medium')}>{r[1]}</td><td className={cn(kind === 'strep' && 'font-medium')}>{r[2]}</td></tr>)}</tbody></table></div>
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ lrinec-limits ═════════════ */
const LR0: LrinecIn = { crp: 90, wbc: 16, hb: 13, na: 137, cr: 1, glu: 150 };
function LrinecLimits() {
  const [q, setQ] = useState<LrinecIn>(LR0); const [pre, setPre] = useState(30); const { rows, total } = lrinec(q); const pos = total >= 6; const set = (p: Partial<LrinecIn>) => setQ({ ...q, ...p });
  const post = postTest(pre, 68.2, 84.8, pos); const TESTS: [string, number, number][] = [['Fever', 46, 77], ['Low blood pressure', 21, 97.7], ['Bloody blisters', 25.2, 95.8], ['Gas on x-ray', 48.9, 94], ['LRINEC 6 or more', 68.2, 84.8], ['LRINEC 8 or more', 40.8, 94.9], ['CT', 88.5, 93.3]];
  return (
    <Frame id="lrinec-limits" title="LRINEC: a score that must not reassure you" sub="Enter the bloods, then see how many real cases score low." src={['em-lrinec04', 'em-lrinectab', 'em-fernando']}>
      <Presets items={[{ l: 'Real case, hour 12', v: LR0 }, { l: 'Real case, day 3', v: { crp: 310, wbc: 27, hb: 10.2, na: 129, cr: 2.4, glu: 260 } }, { l: 'Bad cellulitis', v: { crp: 180, wbc: 17, hb: 13, na: 136, cr: 1, glu: 140 } }]} onPick={setQ} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2.5">
          <Slider label="CRP" value={q.crp} min={0} max={400} step={5} unit=" mg/L" onChange={(crp) => set({ crp })} /><Slider label="White cells" value={q.wbc} min={2} max={40} step={0.5} unit=" ×10³/µL" onChange={(wbc) => set({ wbc })} /><Slider label="Hemoglobin" value={q.hb} min={6} max={18} step={0.1} unit=" g/dL" onChange={(hb) => set({ hb })} /><Slider label="Sodium" value={q.na} min={118} max={148} unit=" mmol/L" onChange={(na) => set({ na })} /><Slider label="Creatinine" value={q.cr} min={0.3} max={6} step={0.1} unit=" mg/dL" onChange={(cr) => set({ cr })} /><Slider label="Glucose" value={q.glu} min={60} max={500} step={10} unit=" mg/dL" onChange={(glu) => set({ glu })} />
        </div>
        <div className="space-y-3">
          <div className="space-y-1">{rows.map((r) => <div key={r.label} className="flex items-center gap-2 text-sm"><span className="flex h-6 w-9 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white" style={{ background: r.pts ? RED : 'hsl(220 9% 55%)' }}>{r.pts ? `+${r.pts}` : 0}</span><span>{r.label}</span></div>)}</div>
          <Stat label="Score (0 to 13)" value={`${total}${pos ? ', at or above the cut-off of 6' : ', below the cut-off of 6'}`} tone={pos ? RED : AMBER} />
          <Slider label="Your suspicion before the bloods" value={pre} min={1} max={90} unit="%" onChange={setPre} />
          <Verdict tone="stop" title={`Chance after the score: ${post.toFixed(0)}%`}>{pos ? 'High score: call the surgeon if you have not already.' : post < 5 ? 'Low, because you hardly suspected it to begin with. The score added little.' : `Still ${post.toFixed(0)} in 100. A low score does not stand down the surgeon.`}</Verdict>
        </div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div><div className="mb-1 text-sm font-semibold">100 patients who truly have it</div><div className="grid grid-cols-10 gap-1" role="img" aria-label="68 of 100 true cases score 6 or more, 32 score below">{Array.from({ length: 100 }, (_, i) => <span key={i} className={cn('h-3 rounded-sm', i >= 68 && 'border-2')} style={{ background: i < 68 ? VIOLET : 'transparent', borderColor: RED }} />)}</div><p className="mt-1.5 text-xs text-muted-foreground">Filled: 68 score 6 or more. Open boxes: 32 score lower and would be missed.</p></div>
        <div><div className="mb-1 text-sm font-semibold">How often each sign is there (sensitivity)</div><div className="space-y-1">{TESTS.map(([l, se, sp]) => <div key={l} className="text-xs"><div className="flex justify-between"><span>{l}</span><span className="tabular-nums text-muted-foreground">{se}% present, {sp}% specific</span></div><div className="h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full" style={{ width: `${se}%`, background: se > 80 ? GREEN : AMBER }} /></div></div>)}</div></div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Meta-analysis of 23 studies, 5,982 patients. The first study of the score had 314 patients and promised a negative predictive value of 96%; later groups did not reach it.</p>
    </Frame>
  );
}
/* ═════════════ burn-lab ═════════════ */
const DEPTH: Record<Depth, { l: string; hue: Hue; s: number; dash?: string; w: number }> = { superficial: { l: 'Superficial', hue: 'red', s: 0.35, w: 0.6 }, partial: { l: 'Superficial partial', hue: 'red', s: 0.75, w: 1.2 }, deep: { l: 'Deep partial', hue: 'violet', s: 0.65, dash: '3 2', w: 1.4 }, full: { l: 'Full thickness', hue: 'white', s: 0.95, dash: '1 2', w: 1.8 } };
const drawShape = (s: Shape) => { const transform = s.rot ? `rotate(${s.rot[0]} ${s.rot[1]} ${s.rot[2]})` : undefined; return s.t === 'r' ? <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} transform={transform} /> : <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} transform={transform} />; };
/** Body chart in which every drawn shape is its own button, so left and right are painted apart. */
function BurnMap({ band, paint, onPick }: { band: LbBand; paint: BurnPaint; onPick: (c: string) => void }) {
  const tone = useTone(); const t = TONES[tone]; const share = lbShare(band); const views: View[] = ['front', 'back'];
  return (
    <svg viewBox={`0 0 ${BODY_W * 2} ${BODY_H + 12}`} className="mx-auto h-auto w-full max-w-[380px]" role="group" aria-label="Body chart: tap a part to burn or clear it">
      <title>{`Lund-Browder chart, ${LB[band].name}`}</title>
      {views.map((v, i) => (
        <g key={v} transform={`translate(${i * BODY_W} 0)`}>
          {regions(LB[band].body, v).flatMap((r) => r.shapes.map((sh, j) => { const cell = `${r.id}:${j}`; const d = paint[cell]; const m = d ? DEPTH[d] : null;
            const side = r.shapes.length > 1 ? (j === 0 ? (v === 'front' ? 'right ' : 'left ') : v === 'front' ? 'left ' : 'right ') : '';
            return <g key={cell} {...pressable(() => onPick(cell))} aria-label={`${side}${REGION_NAME[r.id]}, ${(share[r.id] ?? 0).toFixed(1)}%${m ? `, ${m.l}` : ''}`} className="cursor-pointer outline-none focus-visible:stroke-[3px]" fill={m ? lesionColor(tone, m.hue, m.s) : t.base} stroke={d === 'full' ? '#111' : d ? '#fff' : t.line} strokeWidth={m?.w ?? 0.6} strokeDasharray={m?.dash}><title>{`${side}${REGION_NAME[r.id]}, ${(share[r.id] ?? 0).toFixed(1)}%`}</title>{drawShape(sh)}</g>; }))}
          <text x={BODY_W / 2} y={BODY_H + 9} textAnchor="middle" fontSize={9} className="fill-current text-muted-foreground">{v}</text>
        </g>
      ))}
    </svg>
  );
}
const BAND_AGE: Record<LbBand, { y: number; kg: number; lo: number; hi: number }> = { under1: { y: 0.5, kg: 8, lo: 3, hi: 13 }, y1: { y: 3, kg: 14, lo: 8, hi: 25 }, y5: { y: 7, kg: 24, lo: 14, hi: 50 }, y10: { y: 12, kg: 42, lo: 22, hi: 90 }, y15: { y: 15, kg: 58, lo: 35, hi: 120 }, adult: { y: 40, kg: 75, lo: 40, hi: 160 } };
const SCALD: BurnPaint = { 'chin:0': 'superficial', 'neck:0': 'partial', 'chest:0': 'partial', 'abdomen:0': 'partial', 'armF:0': 'partial', 'antecubital:0': 'deep', 'forearmF:0': 'partial', 'armF:1': 'superficial', 'thighF:0': 'partial', 'thighF:1': 'partial' };
const FIRE: BurnPaint = { 'cheeks:0': 'partial', 'cheeks:1': 'partial', 'midface:0': 'partial', 'chin:0': 'partial', 'neck:0': 'deep', 'chest:0': 'full', 'abdomen:0': 'deep', 'armF:0': 'deep', 'armF:1': 'deep', 'forearmF:0': 'full', 'forearmF:1': 'deep', 'palm:0': 'deep', 'palm:1': 'partial', 'armB:0': 'deep', 'armB:1': 'deep', 'forearmB:0': 'deep', 'forearmB:1': 'deep', 'handB:0': 'full', 'handB:1': 'deep' };
function BurnLab() {
  const [band, setBand] = useState<LbBand>('y1'); const [paint, setPaint] = useState<BurnPaint>(SCALD); const [brush, setBrush] = useState<Depth | 'off'>('partial');
  const [kg, setKg] = useState(14); const [h, setH] = useState(1); const [kind, setKind] = useState<BurnKind>('thermal'); const [volt, setVolt] = useState(true); const [inh, setInh] = useState(false); const [chem, setChem] = useState(false); const [urine, setUrine] = useState(8);
  const lim = BAND_AGE[band]; const area = burnArea(paint, band); const f = burnFluid(kg, lim.y, area.counted, h, kind); const cells = Object.keys(paint); const ref = referral({ area, cells, paint, years: lim.y, kg, kind, inhalation: inh, chemical: chem, highVolt: volt });
  const go = (b: LbBand, p?: BurnPaint, w?: number) => { setBand(b); setKg(w ?? BAND_AGE[b].kg); if (p) setPaint(p); };
  const pick = (c: string) => setPaint((p) => { const n = { ...p }; if (brush === 'off' || n[c] === brush) delete n[c]; else n[c] = brush; return n; });
  const t = titrate(f.now, urine, f.urineLow, f.urineHigh); const uMax = Math.max(60, f.urineHigh * 3); const u = clamp(urine, 0, uMax); const top = Math.max(100, Math.ceil((f.first * 1.25) / 50) * 50);
  return (
    <Frame id="burn-lab" title="Burn lab: paint it, count it, run the fluid" sub="Every part carries its Lund-Browder share for the age. Superficial burns are drawn but not counted." src={['em-lundped', 'em-lundadult', 'em-abaresus', 'em-jhach', 'em-abarefer', 'em-alaska']}>
      <Presets items={[{ l: 'Toddler, pulled-down hot tea', v: 0 }, { l: 'House fire, adult', v: 1 }, { l: 'High-voltage line, adult', v: 2 }, { l: 'Clear', v: 3 }]} onPick={(i) => { setInh(i === 1); setChem(false); setKind(i === 2 ? 'electrical' : 'thermal'); if (i === 0) { go('y1', SCALD, 14); setH(1); setUrine(8); } if (i === 1) { go('adult', FIRE, 80); setH(2); setUrine(25); } if (i === 2) { go('adult', { 'palm:0': 'full', 'forearmF:0': 'deep', 'sole:1': 'full' }, 75); setH(1); setVolt(true); setUrine(40); } if (i === 3) setPaint({}); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Age" value={band} onChange={(b) => go(b)} options={(Object.keys(LB) as LbBand[]).map((b) => ({ v: b, l: LB[b].name }))} />
          <Segmented label="Brush: depth" value={brush} onChange={setBrush} options={[...(Object.keys(DEPTH) as Depth[]).map((d) => ({ v: d as Depth | 'off', l: DEPTH[d].l })), { v: 'off' as const, l: 'Erase' }]} />
          <BurnMap band={band} paint={paint} onPick={pick} />
          <ToneBar />
          <p className="text-xs text-muted-foreground">Head {LB[band].head}%, one thigh {LB[band].thigh}%, one lower leg {LB[band].leg}% at this age. For scattered burns use the patient's own palm with fingers, about 1%.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2"><Stat label="Counted area" value={`${area.counted}%`} tone={area.counted >= 20 ? RED : area.counted >= 10 ? AMBER : GREEN} /><Stat label="Superficial, not counted" value={`${area.superficial}%`} /></div>
          <div className="flex h-4 overflow-hidden rounded-full bg-muted" role="img" aria-label={`Partial ${area.partial}%, deep ${area.deep}%, full ${area.full}%`}>{([['partial', RED], ['deep', VIOLET], ['full', 'hsl(var(--foreground))']] as ['partial' | 'deep' | 'full', string][]).map(([d, c]) => <span key={d} style={{ width: `${clamp(area[d], 0, 100)}%`, background: c }} />)}</div>
          <Slider label="Weight" value={kg} min={lim.lo} max={lim.hi} unit=" kg" onChange={setKg} />
          <Slider label="Hours since the burn" value={h} min={0} max={24} unit=" h" onChange={setH} hint="The clock starts at the burn, not at your door." />
          <Segmented label="Cause" value={kind} onChange={setKind} options={[{ v: 'thermal', l: 'Heat' }, { v: 'electrical', l: 'Electrical' }]} />
          <div className="grid gap-2 sm:grid-cols-2">{kind === 'electrical' && <Toggle label="1,000 volts or more, or lightning" on={volt} onChange={setVolt} />}<Toggle label="Smoke inhalation suspected" on={inh} onChange={setInh} hint="soot, hoarse, closed room" /><Toggle label="Chemical" on={chem} onChange={setChem} /></div>
        </div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          {f.needed ? <>
            <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>{f.rate} mL × {kg} kg × {area.counted}% = {f.total.toLocaleString('en-US')} mL</b> of lactated Ringer in the first 24 hours: half in 8 hours, half in the next 16.</div>
            <div className="grid grid-cols-2 gap-2"><Stat label={h < 8 ? 'Rate now' : 'Rate now (after hour 8)'} value={`${f.now} mL/h`} tone={BLUE} /><Stat label="Urine target" value={f.urineLow === f.urineHigh ? `${f.urineLow} mL/h` : `${f.urineLow} to ${f.urineHigh} mL/h`} /></div>
            <Plot h={170} x={[0, 24]} y={[0, top]} xTicks={[0, 8, 16, 24]} yTicks={[0, Math.round(top / 2), top]} xLabel="hours since the burn" yLabel="mL per hour" title="Planned fluid rate over 24 hours">{(sx, sy) => <g><path d={`M${sx(0)},${sy(0)} L${sx(0)},${sy(f.first)} L${sx(8)},${sy(f.first)} L${sx(8)},${sy(f.second)} L${sx(24)},${sy(f.second)} L${sx(24)},${sy(0)}Z`} fill={BLUE} opacity={0.25} /><path d={`M${sx(0)},${sy(f.first)} H${sx(8)} V${sy(f.second)} H${sx(24)}`} fill="none" stroke={BLUE} strokeWidth={2.5} /><line x1={sx(h)} x2={sx(h)} y1={sy(top)} y2={sy(0)} stroke={RED} strokeWidth={1.5} strokeDasharray="4 3" /><circle cx={sx(h)} cy={sy(f.now)} r={4.5} fill={RED} /></g>}</Plot>
            {f.maintenance > 0 && <p className="text-sm">Under 30 kg: add <b>{f.maintenance} mL/h</b> of lactated Ringer with 5% dextrose as maintenance. Small livers run out of sugar.</p>}
            {f.behind > 0 && <p className="text-sm text-muted-foreground">Up to {f.behind.toLocaleString('en-US')} mL were due before now. Do not chase them with a bolus unless the pressure is low: set the rate and let the urine lead.</p>}
          </> : <Verdict tone="ok" title={`${area.counted}%: no fluid formula`}>Formal resuscitation starts at 20% in both the adult guideline and the Johns Hopkins children's pathway. Give drinks or maintenance fluid and treat pain.</Verdict>}
        </div>
        <div className="min-w-0 space-y-3">
          {f.needed && <div className="space-y-2 rounded-xl border p-3"><Slider label="Urine in the last hour" value={u} min={0} max={uMax} unit=" mL" onChange={setUrine} /><Verdict tone={t.dir === 'hold' ? 'ok' : 'warn'} title={t.dir === 'up' ? `Go up 10% to ${t.rate} mL/h` : t.dir === 'down' ? `Come down 10% to ${t.rate} mL/h` : `Stay at ${t.rate} mL/h`}>{t.dir === 'up' ? 'Check the catheter first. If the rate keeps climbing, call the burn center about albumin.' : t.dir === 'down' ? 'More urine than needed is fluid creep: swelling of limbs, belly, lungs and eyes.' : 'On target. Look again in an hour.'}</Verdict></div>}
          <Verdict tone={ref.now.length ? 'stop' : ref.call.length ? 'warn' : 'ok'} title={ref.now.length ? 'Burn center: transfer' : ref.call.length ? 'Burn center: phone call' : 'No referral criterion met'}>{ref.now.length + ref.call.length > 0 ? <Bullets items={[...ref.now, ...ref.call]} /> : 'Clean, cover, treat pain, look again in 24 to 72 hours.'}</Verdict>
          {inh && <Verdict tone="stop" title="Smoke: airway and gas">100% oxygen until carboxyhemoglobin is under 10%. Intubate for stridor. Soot plus coma, low pressure or high lactate: hydroxocobalamin 5 g (child 70 mg/kg) over 15 minutes.</Verdict>}
          {chem && <Verdict tone="stop" title="Chemical: off, then water">Brush off dry powder first. Then run water, often 30 minutes to 2 hours, until skin pH is normal. Hydrofluoric acid: calcium gluconate gel, ECG, calcium.</Verdict>}
          {kind === 'electrical' && <Verdict tone="warn" title="Electrical: the skin shows the smallest part">ECG for everyone. Monitor 24 hours after high voltage, fainting, chest pain or an abnormal ECG. Dark urine is muscle pigment. Feel every compartment each hour.</Verdict>}
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ burn-depth ═════════════ */
interface DepthInfo { l: string; look: string; dark: string; refill: string; feel: string; heal: string; plan: string; cut: number }
const DEPTHS: DepthInfo[] = [
  { l: 'Superficial', look: 'Dry flush, no blister, like sunburn.', dark: 'Little color change on dark skin: warm, tender, slightly darker.', refill: 'Empties and refills at once', feel: 'Sore', heal: '3 to 6 days, no scar', plan: 'Cool, moisturize, ibuprofen or acetaminophen. Do not count it.', cut: 62 },
  { l: 'Superficial partial', look: 'Wet, pink, blisters, weeps.', dark: 'The floor of the open blister is pink on every tone.', refill: 'Empties and refills at once', feel: 'Hurts most, even in moving air', heal: 'Mostly under 3 weeks, pigment change more than scar', plan: 'Clean, nonstick or silver foam dressing left on, pain relief, review in 24 to 72 hours.', cut: 92 },
  { l: 'Deep partial', look: 'Mottled pale and dark cherry, drier, blisters torn.', dark: 'Patchy white and dusky floor where the brown surface has gone.', refill: 'Slow or absent', feel: 'Pressure only, pinprick dull', heal: 'Over 3 weeks, scars, tightens', plan: 'Burn center: grafting is likely.', cut: 150 },
  { l: 'Full thickness', look: 'White, waxy, gray, brown or charred. Dry leather.', dark: 'White or tan leather stands out on dark skin; char can hide. Feel it.', refill: 'None', feel: 'None', heal: 'Does not heal by itself unless tiny', plan: 'Burn center today. A ring of it round a limb or chest needs release.', cut: 206 },
];
function BurnDepth() {
  const [i, setI] = useState(1); const [press, setPress] = useState(false); const [pin, setPin] = useState(false); const [quiz, setQuiz] = useState(false); const [seed, setSeed] = useState(3); const [guess, setGuess] = useState<number | null>(null); const tone = useTone();
  const hidden = shuffle(4, seed)[0] ?? 1; const n = quiz ? hidden : i; const d = DEPTHS[n]; const show = !quiz || guess !== null;
  const blanch = press && n < 2; const base: Lesion[] = n === 0 ? [{ k: 'macule', x: 120, y: 74, r: 58, hue: 'red', s: blanch ? 0.08 : 0.55, soft: true, irr: 0.25, seed: 5, aspect: 1.4 }]
    : n === 1 ? [{ k: 'macule', x: 120, y: 74, r: 60, hue: 'red', s: 0.35, soft: true, irr: 0.25, seed: 5, aspect: 1.4 }, { k: 'erosion', x: 134, y: 82, r: 38, irr: 0.35, seed: 8, aspect: 1.3 }, { k: 'bulla', x: 74, y: 56, r: 20, seed: 4 }, { k: 'bulla', x: 176, y: 44, r: 12, seed: 9 }]
      : n === 2 ? [{ k: 'macule', x: 120, y: 74, r: 60, hue: 'red', s: 0.4, soft: true, irr: 0.25, seed: 5, aspect: 1.4 }, ...[[100, 66, 34], [150, 84, 30]].map(([x, y, r], k) => ({ k: 'plaque', x, y, r, hue: 'violet', s: 0.6, irr: 0.45, seed: 12 + k, aspect: 1.2 }) as Lesion), ...spots(16, 77, 5, 11, { k: 'macule', hue: 'white', s: 0.75, irr: 0.5 }, 2, { x: 62, y: 38, w: 122, h: 74 })]
        : [{ k: 'macule', x: 120, y: 74, r: 62, hue: 'red', s: 0.4, soft: true, irr: 0.25, seed: 5, aspect: 1.4 }, { k: 'scar', x: 120, y: 74, r: 48, hue: 'white', s: 0.92, irr: 0.35, seed: 8, aspect: 1.4 }, { k: 'macule', x: 146, y: 82, r: 18, hue: 'brown', s: 0.8, irr: 0.7, seed: 21, aspect: 1.5 }, { k: 'macule', x: 88, y: 60, r: 10, hue: 'black', s: 0.8, irr: 0.7, seed: 30 }];
  const next = () => { setGuess(null); setSeed(seed + 1); setPress(false); setPin(false); };
  return (
    <Frame id="burn-depth" title="How deep is it? Press, prick, look" sub="Three bedside tests tell depth better than color, above all on dark skin." src={['em-aafpburn', 'em-aci', 'em-cooling']}>
      <Segmented value={quiz ? 'quiz' : 'learn'} onChange={(v) => { setQuiz(v === 'quiz'); setGuess(null); setPress(false); setPin(false); }} options={[{ v: 'learn', l: 'Compare depths' }, { v: 'quiz', l: 'Mystery burn' }]} />
      {!quiz && <div className="mt-3"><Segmented label="Depth" value={String(i)} onChange={(v) => { setI(Number(v)); setPress(false); setPin(false); }} options={DEPTHS.map((x, k) => ({ v: String(k), l: x.l }))} /></div>}
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <SkinPatch lesions={base} mm={120} h={150} title={show ? `${d.l} burn` : 'Burn of unknown depth'}>{press && <g><circle cx={134} cy={82} r={17} fill={n < 2 ? mix(TONES[tone].base, '#fff2ea', 0.6) : 'none'} opacity={0.85} stroke="#fff" strokeWidth={1.5} strokeDasharray="4 3" /></g>}{pin && <path d="M100,30 L112,70" stroke="#e5e7eb" strokeWidth={2.5} strokeLinecap="round" />}</SkinPatch>
          <div className="flex flex-wrap gap-2"><Button variant="soft" onClick={() => setPress(!press)}>{press ? 'Let go' : 'Press the wound'}</Button><Button variant="soft" onClick={() => setPin(!pin)}>{pin ? 'Take the pin away' : 'Touch with a pin'}</Button></div>
          <div className="min-h-[2.5rem] text-sm" aria-live="polite">{press && <p><b>Refill:</b> {d.refill}.</p>}{pin && <p><b>Feeling:</b> {d.feel}.</p>}</div>
          <ToneBar />
        </div>
        <div className="min-w-0 space-y-3">
          {show ? <>
            <SkinSection title={`Skin section: ${d.l} burn`} split={n === 1 ? 'junction' : undefined} splitSize={0.6} infiltrate="none" dilated={n < 2} hair><path d={`M0,0 H268 V${d.cut} Q200,${d.cut + 7} 134,${d.cut} T0,${d.cut}Z`} fill="#3b1a10" opacity={0.42} /><path d={`M0,${d.cut} Q67,${d.cut - 7} 134,${d.cut} T268,${d.cut}`} stroke={RED} strokeWidth={2} strokeDasharray="6 4" fill="none" /></SkinSection>
            <Verdict tone={n === 0 ? 'ok' : n === 1 ? 'info' : n === 2 ? 'warn' : 'stop'} title={d.l}>{d.look} {d.dark}</Verdict>
            <div className="grid grid-cols-2 gap-2 text-sm"><div className="rounded-xl bg-muted/60 p-2.5"><b>Heals:</b> {d.heal}.</div><div className="rounded-xl bg-muted/60 p-2.5"><b>Do:</b> {d.plan}</div></div>
          </> : <p className="text-sm text-muted-foreground">Press it, prick it, then name the depth. The dermis is where feeling and hair roots live: what survives there decides healing.</p>}
          {quiz && <div className="grid grid-cols-2 gap-2">{DEPTHS.map((x, k) => <button key={x.l} type="button" disabled={guess !== null} onClick={() => setGuess(k)} className={cn('rounded-xl border px-3 py-2 text-left text-sm', guess !== null && k === hidden && 'ring-2 ring-emerald-500', guess === k && k !== hidden && 'ring-2 ring-rose-500')}>{x.l}</button>)}</div>}
          {quiz && guess !== null && <Button onClick={next}><RotateCcw className="h-4 w-4" /> Another burn</Button>}
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Depth declares itself over days: look again at 24 to 72 hours. Cooling with 20 minutes of running water inside 3 hours cut grafting in 2,495 children (odds ratio 0.6).</p>
    </Frame>
  );
}

/* ═════════════ erythroderma-care ═════════════ */
const SHARE_ADULT: [string, number][] = [['Other eczema', 20.7], ['Psoriasis', 16.8], ['No cause found', 16.8], ['Sézary syndrome', 12.3], ['Drug', 12.3], ['Atopic dermatitis', 8.7], ['Other', 6.8], ['Mycosis fungoides', 5.5]];
const SHARE_BABY: [string, number][] = [['Ichthyosis', 40], ['Immune deficiency', 35], ['Ectodermal dysplasia', 5], ['Infection (SSSS)', 5], ['Metabolic', 3]];
const ORDERS: [string, boolean, string][] = [
  ['Warm, humid room and warm blankets', true, 'Vessels are open everywhere and heat pours out. Shivering is the clue.'], ['Bland ointment over the whole body, several times a day', true, 'It rebuilds the barrier and slows water loss.'], ['Mid-strength steroid ointment', true, 'Calms the skin while you look for the cause.'], ['Fluid balance, electrolytes, albumin every day', true, 'Water, salt and protein leave through the skin.'], ['Stop every drug that is not essential', true, 'About 1 in 8 adults with erythroderma has a drug cause.'], ['Culture if hot, cold or worse', true, 'Most deaths are from sepsis, and fever may be absent.'],
  ['Oral prednisone for all', false, 'In psoriasis, stopping it can bring rebound and pustules. Use it only for a drug or eczema cause you have named.'], ['Large-area strong steroid under wraps', false, 'Open skin drinks it in: adrenal suppression.'], ['Cold bath for the burning skin', false, 'It drops the temperature further.'],
];
function ErythrodermaCare() {
  const [bsa, setBsa] = useState(92); const [kind, setKind] = useState<'psoriasis' | 'eczema'>('psoriasis'); const [on, setOn] = useState<Clue[]>(['plaques', 'nails']); const [who, setWho] = useState<'adult' | 'baby'>('adult'); const [ord, setOrd] = useState<string[]>([]);
  const L = losses(bsa, kind); const rank = rankCauses(on).slice(0, 4); const top = rank[0]?.s ?? 1; const share = who === 'adult' ? SHARE_ADULT : SHARE_BABY; const k = bsa / 100; const tone = useTone();
  const les: Lesion[] = [{ k: 'macule', x: 120, y: 74, r: clamp(30 + 80 * k, 20, 110), hue: 'red', s: 0.62, soft: true, irr: 0.2, seed: 5, aspect: 1.5 }, ...spots(Math.round(34 * k), 14, 6, 11, { k: 'macule', hue: 'red', s: 0.6, scale: 'fine', irr: 0.4 }, 0.5), ...(on.includes('pustules') ? spots(60, 31, 1.5, 2.3, { k: 'pustule' }, 2.5) : [])];
  const flip = (c: Clue) => setOn((o) => (o.includes(c) ? o.filter((x) => x !== c) : [...o, c]));
  return (
    <Frame id="erythroderma-care" title="Erythroderma: what leaks, why, and the first orders" sub="Turn up the area, tap the clues, then write the orders." src={['em-erysp', 'em-ery26', 'em-erybaby', 'em-speso']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <SkinPatch lesions={les} mm={120} h={150} title={`Scaly erythema, ${bsa}% of the body`} /><ToneBar />
          <Slider label="Skin involved" value={bsa} min={10} max={100} unit="%" onChange={setBsa} accent={bsa >= 80 ? RED : AMBER} hint={bsa >= 90 ? 'Erythroderma: over 90%' : bsa >= 80 ? 'Many units already act at 80%' : 'Not yet erythroderma'} />
          <Segmented label="Skin disease underneath" value={kind} onChange={setKind} options={[{ v: 'psoriasis', l: 'Psoriasis' }, { v: 'eczema', l: 'Eczema or drug' }]} />
          <svg viewBox="0 0 300 118" className="h-auto w-full rounded-xl border" role="img" aria-label="Heat, water and protein leaving the skin"><title>{`Losses at ${bsa}% of the skin`}</title>
            <rect x={0} y={84} width={300} height={34} fill={lesionColor(tone, 'red', 0.25 + 0.55 * k)} />
            {([['heat', RED, 50, L.heat], ['water, salt', BLUE, 150, L.water], ['protein', AMBER, 250, L.protein / 30]] as [string, string, number, number][]).map(([l, c, x, v]) => <g key={l}>{[-26, 0, 26].map((dx) => <path key={dx} d={`M${x + dx},84 q-6,${-10 - 14 * v} 0,${-14 - 22 * v} t0,${-8 - 20 * v} m-4,6 l4,-6 l4,6`} fill="none" stroke={c} strokeWidth={1 + 3 * v} strokeLinecap="round" />)}<text x={x} y={105} textAnchor="middle" fontSize={11} fontWeight={600} fill={tone > 2 ? '#fff' : '#1a1a1a'}>{l}</text></g>)}
          </svg>
          <p className="text-sm">Protein need up by about <b>{L.protein}%</b> at this area (up to 30% in psoriasis, 15% in eczema and drug causes). Skin blood flow climbs, the heart works harder, ankles swell.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="text-sm font-medium">Clues to the cause</div>
          <div className="flex flex-wrap gap-1.5">{CLUES.map((c) => <Chip key={c.id} on={on.includes(c.id)} onClick={() => flip(c.id)}>{c.l}</Chip>)}</div>
          <div className="space-y-2" aria-live="polite">{rank.length === 0 && <p className="text-sm text-muted-foreground">No clue yet: biopsy two sites, and again later if the first is only "eczema-like".</p>}{rank.map(({ c, s }, i) => <div key={c.id} className="rounded-xl border p-2.5 text-sm"><div className="font-semibold">{c.to ? <Go id={c.to}>{c.name}</Go> : c.name}</div><div className="my-1 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full" style={{ width: `${(s / top) * 100}%`, background: i ? AMBER : RED }} /></div><div className="text-muted-foreground">{c.test}</div></div>)}</div>
        </div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div><Segmented label="How often is it what?" value={who} onChange={setWho} options={[{ v: 'adult', l: '309 adults, São Paulo' }, { v: 'baby', l: '74 newborns' }]} /><div className="mt-2 space-y-1">{share.map(([l, p]) => <div key={l} className="text-xs"><div className="flex justify-between"><span>{l}</span><span className="tabular-nums">{p}%</span></div><div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full" style={{ width: `${(p / 42) * 100}%`, background: VIOLET }} /></div></div>)}</div><p className="mt-1 text-xs text-muted-foreground">{who === 'adult' ? '9.1% died, most from sepsis.' : '23% died. A baby born this way needs an immune work-up in the first days.'}</p></div>
        <div><div className="mb-1 text-sm font-medium">First orders: tap the ones you would write</div><div className="grid gap-1.5">{ORDERS.map(([l, ok, why]) => { const p = ord.includes(l); return <button key={l} type="button" aria-pressed={p} onClick={() => setOrd((o) => (o.includes(l) ? o.filter((x) => x !== l) : [...o, l]))} className={cn('rounded-xl border px-3 py-2 text-left text-sm', p && (ok ? 'border-emerald-500 bg-emerald-500/10' : 'border-rose-500 bg-rose-500/10'))}>{l}{p && <span className="mt-0.5 block text-xs text-muted-foreground">{ok ? 'Yes. ' : 'No. '}{why}</span>}</button>; })}</div></div>
      </div>
    </Frame>
  );
}
export const TOOLS_EM: Record<string, () => ReactElement> = {
  'rash-er': () => <RashEr />,
  'danger-signs': () => <DangerSigns />,
  'isolation-picker': () => <IsolationPicker />,
  'petechiae-path': () => <PetechiaePath />,
  'ceftriaxone-now': () => <CeftriaxoneNow />,
  'nec-fasc-plane': () => <NecFascPlane />,
  'tss-criteria': () => <TssCriteria />,
  'lrinec-limits': () => <LrinecLimits />,
  'burn-lab': () => <BurnLab />,
  'burn-depth': () => <BurnDepth />,
  'erythroderma-care': () => <ErythrodermaCare />,
};
