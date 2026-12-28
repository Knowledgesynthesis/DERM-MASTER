import { useEffect } from 'react';
import { Cite } from '@/components/ui/Cite';
import { TOOLS } from '@/components/tools';
import { useProgress } from '@/store/progress';

interface F { name: string; formula: string; example: string; note?: string }
const GROUPS: { title: string; src: string[]; items: F[] }[] = [
  { title: 'How much skin', src: ['fd-palm', 'ps-dermnetpasi', 'ec-easiguide', 'hn-salt20', 'pg-vasi'], items: [
    { name: 'Body surface from the hand', formula: "number of the patient's own hands (palm with fingers) x 1%", example: 'Seven hands of eczema: about 7%', note: 'The palm without the fingers is about half of that.' },
    { name: 'PASI', formula: 'sum over head 0.1, arms 0.2, trunk 0.3, legs 0.4 of: weight x area grade (0 to 6) x (erythema + thickness + scale, 0 to 4 each)', example: 'Regions of 0.8 + 3.2 + 3.6 + 10.8 = 18.4', note: 'Highest score 72. PASI 75 means 75% lower than at the start: from 18.4 to 4.6 or less.' },
    { name: 'EASI', formula: 'the same regions x area grade (0 to 6) x (erythema + thickness + scratching + lichenification, 0 to 3 each)', example: 'Trunk with area grade 3 and signs 2 + 2 + 1 + 0: 0.3 x 3 x 5 = 4.5', note: 'Below 8 years the head counts 0.2 and the legs 0.3. Highest score 72.' },
    { name: 'SALT', formula: 'top x 0.40 + back x 0.24 + left side x 0.18 + right side x 0.18 (percent bald in each view)', example: '50, 25, 10 and 20%: 20 + 6 + 1.8 + 3.6 = 31.4' },
    { name: 'VASI', formula: 'sum of (hand units x share of pigment lost)', example: '4 units at 75% + 2 units at 50% = 4' },
  ] },
  { title: 'Counting severity', src: ['ub-uas7', 'ac-ihs4', 'ac-hiscr', 'dr-scorten00'], items: [
    { name: 'UAS7', formula: 'sum of 7 days of (wheals 0 to 3 + itch 0 to 3)', example: 'Seven days at 2 + 2: 28', note: '28 and more is severe, 6 or less is well controlled.' },
    { name: 'IHS4', formula: 'nodules x 1 + abscesses x 2 + draining tunnels x 4', example: '4 nodules, 2 abscesses, 1 tunnel: 4 + 4 + 4 = 12, severe', note: '3 or less mild, 4 to 10 moderate, 11 or more severe.' },
    { name: 'HiSCR50', formula: 'abscesses + inflamed nodules at least 50% fewer, with no more abscesses and no more tunnels than at the start', example: '8 to 4 with no new tunnel: met. 8 to 2 with one new tunnel: not met' },
  ] },
  { title: 'Creams, light and small surgery', src: ['tx-ftu', 'tx-ftuleaf', 'tx-spf12', 'tx-aaaaibleach', 'tx-xylolabel', 'tx-aafpfusi'], items: [
    { name: 'Fingertip units to grams', formula: 'FTU x 0.5 g x times a day x days', example: '2 FTU twice a day for 14 days: 28 g, so prescribe a 30 g tube', note: 'One adult fingertip unit covers two adult hands, about 2% of the skin.' },
    { name: 'What sunscreen stops', formula: 'share of burning rays blocked = 1 - 1 / SPF', example: 'SPF 15: 93%. SPF 30: 97%. SPF 50: 98%', note: 'Measured at 2 mg/cm2. Most people put on half of that or less.' },
    { name: 'Bleach bath', formula: 'final % = mL of bleach x its % / mL of water', example: '120 mL of 6% in 151 L (40 gallons): 0.005%' },
    { name: 'Lidocaine', formula: '1% = 10 mg/mL; mL allowed = weight x mg/kg limit / (10 x percent)', example: '60 kg adult, 1% without epinephrine at 4.5 mg/kg: 270 mg, 27 mL', note: 'Label ceiling 300 mg plain, 500 mg (7 mg/kg) with epinephrine. Stay lower in small children.' },
    { name: 'Elliptical excision', formula: 'length = 3 x (lesion + 2 x margin)', example: '6 mm lesion with 2 mm margins: 30 mm long, 10 mm wide', note: 'At 3 to 1 the tips are about 37 degrees.' },
  ] },
  { title: 'Emergencies', src: ['em-abaresus', 'em-jhach', 'ub-ana23', 'em-nice', 'sy-comp21'], items: [
    { name: 'Burn fluid, adult', formula: '2 mL x kg x % burned (superficial burn not counted) in 24 hours, half in the first 8 hours from the burn', example: '70 kg, 30%: 4,200 mL; 2,100 mL in the first 8 hours, about 260 mL an hour', note: 'Children 3 mL, plus maintenance with dextrose under 30 kg. Then follow the urine.' },
    { name: 'Epinephrine in anaphylaxis', formula: '0.01 mg/kg into the outer thigh, 1 mg/mL', example: '18 kg: 0.18 mg = 0.18 mL', note: 'At most 0.3 mg in a child, 0.5 mg in an adult. Repeat after 5 minutes if needed.' },
    { name: 'Ceftriaxone for purpura with fever', formula: '100 mg/kg, 4 g at most', example: '14 kg: 1,400 mg' },
    { name: 'Ankle-brachial index', formula: 'higher ankle pressure of that leg / higher arm pressure', example: '84 / 130 = 0.65: reduced compression, with vascular advice', note: '0.8 to 1.3 allows full compression. 0.5 or less: none.' },
  ] },
  { title: 'Doses for children', src: ['nb-jhhsv', 'vb-hemangeol', 'bi-cdcrmsf', 'vf-tcped', 'ac-isolabel'], items: [
    { name: 'Acyclovir, newborn herpes', formula: '20 mg/kg per dose IV every 8 hours', example: '3.5 kg: 70 mg every 8 hours', note: '14 days for skin, eye and mouth; 21 days for brain or disseminated disease.' },
    { name: 'Propranolol, hemangioma', formula: 'mL per dose = weight x mg/kg / 4.28 mg/mL', example: '5 kg at 1.7 mg/kg: 8.5 mg = 2.0 mL twice a day, with a feed' },
    { name: 'Doxycycline', formula: '2.2 mg/kg per dose twice a day, 100 mg at most', example: '20 kg: 44 mg twice a day' },
    { name: 'Griseofulvin, microsize', formula: '20 to 25 mg/kg a day, 1 g at most', example: '18 kg: 360 to 450 mg a day with fatty food' },
    { name: 'Isotretinoin course', formula: 'days = target total (mg/kg) x weight / daily mg', example: '60 kg, 120 mg/kg in total, 40 mg a day: 180 days' },
  ] },
  { title: 'Reading time from the skin', src: ['hn-growth10', 'mm-ajcc8'], items: [
    { name: 'Date a groove in the nail', formula: 'months = distance from the fold (mm) / 3.47 for a fingernail or 1.62 for a toenail', example: '7 mm on a fingernail: 2 months ago, and add the 2 to 3 weeks it hides under the fold' },
    { name: 'Breslow thickness to T', formula: 'round to one decimal: up to 1.0 mm T1, over 1.0 to 2.0 T2, over 2.0 to 4.0 T3, over 4.0 T4', example: '0.75 mm rounds to 0.8: T1b. 1.04 mm rounds to 1.0: still T1b', note: 'Below 0.8 mm without an ulcer is T1a. From T2 on, a means no ulcer and b means ulcer.' },
  ] },
];

const CALCS: string[] = ['bsa-tool', 'burn-lab', 'ftu-planner', 'bleach-bath', 'sunscreen-math', 'lidocaine-dose', 'pasi-lab', 'easi-lab', 'uas7-lab', 'hs-stage', 'salt-lab', 'vasi-lab', 'epi-dose', 'ceftriaxone-now', 'hsv-dose', 'propranolol-planner', 'antiviral-dose', 'capitis-dose', 'isotretinoin-planner', 'hcq-dose', 'scorten-lab', 'regiscar', 'sle-score', 'kawasaki-criteria', 'cmn-projector', 'compression-gate', 'breslow-lab', 'scc-stage', 'beau-dater'];

export default function Formulas() {
  const visit = useProgress((s) => s.visit);
  useEffect(() => visit('formulas'), [visit]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Formulas</h1>
        <p className="mt-1 text-muted-foreground">The arithmetic of the skin clinic, the emergency room and the newborn ward, each with a worked example. The calculators from across the site are collected at the bottom.</p>
      </div>
      {GROUPS.map((g) => (
        <section key={g.title}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{g.title}</h2><Cite ids={g.src} /></div>
          <div className="overflow-hidden rounded-2xl border">
            {g.items.map((f) => (
              <div key={f.name} className="grid gap-1 border-b p-3 last:border-b-0 sm:grid-cols-[11rem_1fr]">
                <div className="text-sm font-semibold">{f.name}</div>
                <div className="space-y-0.5 text-sm">
                  <code className="block rounded bg-muted px-2 py-1 font-mono text-[13px]">{f.formula}</code>
                  <div className="text-muted-foreground">e.g. {f.example}</div>
                  {f.note && <div className="text-xs text-muted-foreground">{f.note}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Calculators</h2>
        {CALCS.map((k) => <div key={k}>{TOOLS[k]?.()}</div>)}
      </section>
    </div>
  );
}
