import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in derm-work/verified-ub.md. Rules from copyrighted guidance are restated in our own words and cited. */
const SOURCES: Source[] = [
  { id: 'ub-gl26', label: 'Zuberbier T and others. The international guideline for the definition, classification, diagnosis and management of urticaria. Allergy 2026', year: 2026, url: 'https://doi.org/10.1111/all.70210', note: 'summary via HCPLive, 6 February 2026' },
  { id: 'ub-us26', label: 'Chu DK and others. Chronic urticaria guidelines: AAAAI/ACAAI Joint Task Force. Ann Allergy Asthma Immunol 2026', year: 2026, url: 'https://doi.org/10.1016/j.anai.2026.11.022', note: 'summary via Dermatology Times, 3 December 2026' },
  { id: 'ub-evid26', label: 'EuroGuiDerm urticaria guideline 2026: evidence report', year: 2026, url: 'https://www.guidelines.edf.one/uploads/attachments/cmljd7o9i1mhnrwjrff1pbari-urticaria-evidence-report.pdf' },
  { id: 'ub-aafp26', label: 'Acute and chronic urticaria: evaluation and treatment. Am Fam Physician 2026', year: 2026, url: 'https://www.aafp.org/afp/2026/0300/urticaria', note: 'the open part of the page' },
  { id: 'ub-aafp17', label: 'Schaefer P. Acute and chronic urticaria: evaluation and treatment. Am Fam Physician 2017', year: 2017, url: 'https://aafp.org/afp/2017/0601/p717.html' },
  { id: 'ub-uas7', label: 'Hollis K and others. Comparison of urticaria activity score over 7 days values from once-daily and twice-daily versions. Am J Clin Dermatol 2018', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5978890' },
  { id: 'ub-uct', label: 'Armstrong AW and others. Chronic spontaneous urticaria: how to measure it and the need to define treatment success. Dermatol Ther 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10366057' },
  { id: 'ub-cindu', label: 'Magerl M and others. The definition, diagnostic testing, and management of chronic inducible urticarias. Allergy 2016', year: 2016, url: 'https://www.guidelines.edf.one//uploads/attachments/cl263ytfx00q2lajn2tdx0rvq-urticaria-cindu-2016-gl.pdf' },
  { id: 'ub-cetlabel', label: 'DailyMed: Cetirizine hydrochloride oral solution', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=365cbabe-535b-4c34-852b-6cd63782e3e5' },
  { id: 'ub-xolair', label: 'FDA label: Xolair (omalizumab)', year: 2024, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/103976s5245lbl.pdf' },
  { id: 'ub-asteria', label: 'Saini SS and others. Efficacy and safety of omalizumab in chronic idiopathic urticaria (ASTERIA I). J Invest Dermatol 2015', year: 2015, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4269803' },
  { id: 'ub-dupixent', label: 'FDA label: Dupixent (dupilumab)', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/761055s075lbl.pdf' },
  { id: 'ub-cupid', label: 'Casale TB and others. Dupilumab in patients with chronic spontaneous urticaria: LIBERTY-CSU CUPID. JAMA Dermatol 2026', year: 2026, url: 'https://doi.org/10.1001/jamadermatol.2025.6023' },
  { id: 'ub-rhapsido', label: 'DailyMed: Rhapsido (remibrutinib) tablets', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e5e89bff-6ced-4165-acc5-fb13136b3a3d' },
  { id: 'ub-uv', label: 'Smets K and others. Correct approach in urticarial vasculitis made early diagnosis of lupus nephritis possible. J Med Case Rep 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9394059', note: 'case report with review' },
  { id: 'ub-autoinf', label: 'Bonnekoh H and others. Chronic recurrent wheals: if not chronic spontaneous urticaria, what else? Allergol Select 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9835205' },
  { id: 'ub-annular', label: 'Acute annular urticaria in a child: case report with comparison table', year: 2012, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3505924', note: 'case report with review' },
  { id: 'ub-ana23', label: 'Anaphylaxis in practice: a guide to the 2023 US practice parameter update', year: 2023, url: 'https://www.aaaai.org/Aaaai/media/Media-Library-PDFs/Allergist%20Resources/Statements%20and%20Practice%20Parameters/Anaphylaxis-in-Practice-2023.pdf' },
  { id: 'ub-cc', label: 'Cleveland Clinic: Anaphylaxis, highlights from the practice parameter update', year: 2022, url: 'https://consultqd.clevelandclinic.org/anaphylaxis-highlights-from-the-practice-parameter-update', note: 'summary of the 2020 US practice parameter' },
  { id: 'ub-anacrit', label: 'Calvani M and others. Food allergy: an updated review. Acta Biomed 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8023067', note: 'carries the table of anaphylaxis criteria' },
  { id: 'ub-phx', label: "Phoenix Children's: Anaphylaxis clinical pathway", year: 2024, url: 'https://phoenixchildrens.org/sites/default/files/2025-11/anaphylaxis-clinical-pathway.pdf' },
  { id: 'ub-epipen', label: 'FDA label: EpiPen and EpiPen Jr', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/019430Orig1s120lbl.pdf' },
  { id: 'ub-auviq', label: 'Drugs.com: Auvi-Q dosage', year: 2026, url: 'https://drugs.com/dosage/auvi-q.html', note: 'summary of the label' },
  { id: 'ub-neffy', label: 'FDA label: neffy (epinephrine nasal spray)', year: 2025, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/214697s003lbl.pdf' },
  { id: 'ub-neffy26', label: 'Epocrates: FDA removes age requirement for neffy', year: 2026, url: 'https://epocrates.com/online/article/fda-removes-age-requirement-for-neffy-in-anaphylaxis-treatment', note: 'news of the March 2026 label change' },
  { id: 'ub-wao25', label: 'The 2025 WAO guidelines for the classification, diagnosis, and treatment of hereditary angioedema. World Allergy Organ J 2026', year: 2026, url: 'https://doi.org/10.1016/j.waojou.2026.101335', note: 'abstract only' },
  { id: 'ub-haeped', label: 'Farkas H and others. International guideline on the diagnosis and management of pediatric patients with hereditary angioedema. Allergy 2026', year: 2026, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13466006' },
  { id: 'ub-uichae', label: 'University of Illinois Chicago Drug Information: New drugs for hereditary angioedema, October 2025', year: 2025, url: 'https://dig.pharmacy.uic.edu/faqs/2025-2/october-2025-faqs/what-new-drugs-are-available-for-the-management-of-hereditary-angioedema/' },
  { id: 'ub-beropeds', label: 'HCPLive: FDA approves oral berotralstat for children aged 2 to 11 years with HAE', year: 2025, url: 'https://www.hcplive.com/view/fda-approves-oral-berotralstat-children-aged-2-11-years-hae', note: 'news report' },
  { id: 'ub-haeprev', label: 'Gobert D and others. A nationwide study of acquired C1-inhibitor deficiency in France. Medicine 2016', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5370791' },
  { id: 'ub-aae', label: 'Bork K and others. Angioedema due to acquired C1-inhibitor deficiency. Orphanet J Rare Dis 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6417199' },
  { id: 'ub-cmaj', label: 'ACE inhibitors are the leading cause of drug-induced angioedema. CMAJ 2021', year: 2021, url: 'https://www.cmaj.ca/content/193/20/E735' },
  { id: 'ub-icat', label: 'Straka BT and others. Effect of bradykinin receptor antagonism on ACE inhibitor-associated angioedema. J Allergy Clin Immunol 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5705179' },
  { id: 'ub-wustl', label: 'Washington University Emergency Medicine Journal Club: ACE inhibitor angioedema, February 2025', year: 2025, url: 'https://emergencymedicine.wustl.edu/pharmacologic-management-of-ace-inhibitor-angioedema/', note: 'review of the trials' },
  { id: 'ub-s2k26', label: 'AWMF S2k guideline: pemphigus vulgaris, pemphigus foliaceus and bullous pemphigoid, April 2026 (German)', year: 2026, url: 'https://register.awmf.org/assets/guidelines/013-071l_S2k_Diagnostik-Therapie-Pemphigus-vulgaris-foliaceaus-bullloeses-Pemphigioids_2026-04.pdf' },
  { id: 'ub-rituxan', label: 'DailyMed: Rituxan (rituximab)', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b172773b-3905-4a1c-ad95-bab4b6126563' },
  { id: 'ub-ritux3', label: 'Joly P and others. First-line rituximab combined with short-term prednisone versus prednisone alone for pemphigus (Ritux 3). Lancet 2017', year: 2017, url: 'https://doi.org/10.1016/S0140-6736(17)30070-3', note: 'abstract' },
  { id: 'ub-ritux7', label: 'Seven-year follow-up of first-line rituximab in pemphigus (Ritux 3). JAMA Dermatol 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10809134' },
  { id: 'ub-pemphix', label: 'AJMC: Rituximab is superior to mycophenolate mofetil in pemphigus vulgaris (PEMPHIX, 2021)', year: 2021, url: 'https://ajmc.com/view/trial-finds-rituximab-is-superior-to-mycophenolate-mofetil-in-treating-pemphigus-vulgaris', note: 'report of the trial' },
  { id: 'ub-dsgcomp', label: 'Amagai M, Stanley JR. Desmoglein as a target in skin disease and beyond. J Invest Dermatol 2012', year: 2012, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3279627' },
  { id: 'ub-pemrev', label: 'Malik AM and others. An updated review of pemphigus diseases. Medicina 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8540565' },
  { id: 'ub-neopv', label: 'Neonatal pemphigus vulgaris: case report and review. PMC6074178', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6074178', note: 'case report with review' },
  { id: 'ub-msdpv', label: 'MSD Manual Professional: Pemphigus vulgaris', year: 2026, url: 'https://msdmanuals.com/professional/dermatologic-disorders/bullous-diseases/pemphigus-vulgaris' },
  { id: 'ub-fdnik', label: 'Uzun S, Durdu M. The specificity and sensitivity of Nikolskiy sign in the diagnosis of pemphigus. J Am Acad Dermatol 2006', year: 2006, url: 'https://www.qxmd.com/r/16488290', note: 'abstract' },
  { id: 'ub-nonwhite', label: 'Tamazian S and others. Autoimmune bullous disease in skin of color: a case series. JAAD Case Rep 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7591544' },
  { id: 'ub-difrev', label: 'Direct and indirect immunofluorescence in autoimmune blistering diseases. Front Med 2018', year: 2018, url: 'https://frontiersin.org/journals/medicine/articles/10.3389/fmed.2018.00296/full' },
  { id: 'ub-fddif', label: 'JCAD: Pearls from the dermatopathologist: direct immunofluorescence', year: 2020, url: 'https://jcadonline.com/pearls-dermatopathologist-direct-immunofluorescence/' },
  { id: 'ub-meijer', label: 'Meijer JM and others. Assessment of diagnostic strategy for early recognition of bullous and nonbullous variants of pemphigoid. JAMA Dermatol 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6439538' },
  { id: 'ub-msdbp', label: 'MSD Manual Professional: Bullous pemphigoid', year: 2026, url: 'https://www.msdmanuals.com/professional/dermatologic-disorders/bullous-diseases/bullous-pemphigoid' },
  { id: 'ub-bprev', label: 'Huttelmaier J and others. Comorbidity in bullous pemphigoid: update and clinical implications. Front Immunol 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10346857' },
  { id: 'ub-dpp4', label: 'Lee SG and others. Association of dipeptidyl peptidase 4 inhibitor use with risk of bullous pemphigoid in patients with diabetes. JAMA Dermatol 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6439542' },
  { id: 'ub-socbp', label: 'MDedge: Dyspigmentation common in patients with skin of color and bullous pemphigoid, 2021', year: 2021, url: 'https://mdedge.com/content/dyspigmentation-common-soc-patients-bullous-pemphigoid', note: 'report of a meeting abstract' },
  { id: 'ub-joly02', label: 'Joly P and others. A comparison of oral and topical corticosteroids in patients with bullous pemphigoid. N Engl J Med 2002', year: 2002, url: 'https://doi.org/10.1056/NEJMoa011592', note: 'abstract' },
  { id: 'ub-joly09', label: 'Joly P and others. A comparison of two regimens of topical corticosteroids in bullous pemphigoid. J Invest Dermatol 2009', year: 2009, url: 'https://doi.org/10.1038/jid.2008.412', note: 'abstract' },
  { id: 'ub-blister', label: 'Williams HC and others. Doxycycline versus prednisolone as an initial treatment strategy for bullous pemphigoid (BLISTER). Lancet 2017', year: 2017, url: 'https://doi.org/10.1016/S0140-6736(17)30560-3' },
  { id: 'ub-adept', label: 'AJMC: FDA expands dupilumab approval to bullous pemphigoid (LIBERTY-BP ADEPT), June 2025', year: 2025, url: 'https://www.ajmc.com/view/fda-expands-dupilumab-approval-as-first-new-biologic-for-bullous-pemphigoid', note: 'report of the trial' },
  { id: 'ub-infbp', label: 'Schwieger-Briel A and others. Bullous pemphigoid in infants: characteristics, diagnosis and treatment. Orphanet J Rare Dis 2014', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4302581' },
  { id: 'ub-gest', label: 'Huilaja L and others. Gestational pemphigoid. Orphanet J Rare Dis 2014', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4154519' },
  { id: 'ub-mmp', label: 'Schmidt E and others. European guidelines (S3) on diagnosis and management of mucous membrane pemphigoid, part II. J Eur Acad Dermatol Venereol 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8518905' },
  { id: 'ub-eba', label: 'Koga H and others. Epidermolysis bullosa acquisita: the 2019 update. Front Med 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6335340' },
  { id: 'ub-ligapeds', label: 'Linear immunoglobulin A bullous dermatosis in children. Front Pediatr 2022', year: 2022, url: 'https://doi.org/10.3389/fped.2022.937528' },
  { id: 'ub-vanco', label: 'Wu Z and others. Vancomycin-induced linear IgA bullous dermatosis. Pharmacology 2026', year: 2026, url: 'https://doi.org/10.1159/000552120', note: 'abstract only' },
  { id: 'ub-dh21', label: 'Reunala T and others. Dermatitis herpetiformis: an update on diagnosis and management. Am J Clin Dermatol 2021', year: 2021, url: 'https://link.springer.com/content/pdf/10.1007/s40257-020-00584-2.pdf' },
  { id: 'ub-dapsone', label: 'DailyMed: Dapsone tablets', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7d317576-5edd-4c27-a00d-68b5944c04a8' },
];

const Q = (topic: string, n: number, answer: number, src: string[], stem: string, choices: string[], why: string): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src });
const FC = (topic: string, rows: [string, string][]): Flashcard[] => rows.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
const fact = (title: string, src: string[], body: string, extra: Partial<Fact> = {}): Fact => ({ title, body, src, ...extra });
/** Rotates the choices so that the right one has no fixed place. */
const spreadAll = (list: CaseFile[]): CaseFile[] => list.map((c, n) => ({ ...c, steps: c.steps.map((s, i) => { const k = (i * 2 + n) % s.choices.length; return { ...s, choices: [...s.choices.slice(k), ...s.choices.slice(0, k)] }; }) }));
const NOT_CONFIRMED: string[] = [
  'Urticaria guidelines of 2026 (international and US): only news summaries were open. The steps match in both; strengths and exact wording were not read.',
  'Up-dosing antihistamines in children under 12: the guideline extends the adult ladder with caution; no label supports it and no pediatric maximum was found.',
  'Anaphylaxis: the 2023 US practice parameter was read through its practice guide, the 2020 one through a Cleveland Clinic summary. The criteria table comes from an open review.',
  'WAO 2025 hereditary angioedema guideline: abstract only. Child doses and ages come from the open 2026 pediatric guideline.',
  'Berotralstat at 2 to 11 years: approval confirmed from a news report; the weight-based doses were not in it.',
  'Dupilumab in pemphigoid: trial numbers come from a report that gives two analyses (20 against 4%, and the FDA analysis 18.3 against 6.1%); the published paper was not opened.',
  'PEMPHIX (rituximab against mycophenolate): numbers from a detailed news report of the trial.',
  'The German S2k guideline of April 2026 covers pemphigus and pemphigoid; a few passages (relapse rules, Pneumocystis) were beyond the part that could be read. European guidelines of 2020 and 2022 were not open.',
  'Vancomycin and linear IgA: abstract of the 2026 series only.',
  'Herpes swab of pemphigus erosions, bone protection with steroid, and the advice on epinephrine devices in cold urticaria are usual practice, not taken from a page read here.',
  'Drawings marked as models (desmoglein amounts, swelling curves, dapsone and diet curves, ranking bars) show direction, not measurements.',
];

/* ─────────────────────────── 1. urticaria ─────────────────────────── */
const UR = 'urticaria';
const T1: Topic = {
  id: UR, name: 'Urticaria', short: 'Urticaria', pillar: 'reaction', hue: 350, icon: 'Waves',
  oneLiner: 'A wheal lives less than a day. Time one, and you know whether it is hives. Then count weeks, not allergens.',
  bigIdeas: [
    'The definition is a clock: each wheal itches, moves and is gone within 24 hours, leaving normal skin.',
    'Under 6 weeks is acute and needs no tests. Over 6 weeks is chronic, and allergy is almost never the cause.',
    'On dark skin, feel for the edge and use side light. The flush may not show; the swelling and the itch do.',
    'If it stays, burns or bruises, biopsy it. If it comes with fever and never itches, think autoinflammatory.',
    'One ladder: antihistamine daily, up to four times the dose, then omalizumab, dupilumab or remibrutinib. Long-term steroid is not on it.',
    'Hives plus breathing trouble, low pressure or lasting vomiting is anaphylaxis: epinephrine, not cetirizine.',
  ],
  tools: ['wheal-clock', 'uas7-lab', 'trigger-bench'],
  facts: [
    fact('Words you need', ['ub-gl26', 'ub-aafp26', 'ub-cindu'], '- Wheal (hive): a raised, itchy swelling of the upper dermis with a flush around it, gone in 30 minutes to 24 hours.\n- Angioedema: deeper swelling that tingles or feels tight, up to 72 hours.\n- Acute urticaria: up to 6 weeks. Chronic: longer, on most days.\n- Chronic spontaneous urticaria (CSU): no outside trigger. Chronic inducible urticaria: one reproducible physical trigger.\n- Dermographism: a wheal where the skin is stroked.\n- UAS7: seven-day score of wheals and itch, 0 to 42. UCT: four questions on control, 0 to 16.'),
    fact('One mechanism, many triggers', ['ub-aafp26', 'ub-gl26'], 'Mast cells in the skin release histamine and other mediators. Histamine opens small vessels (the wheal), widens vessels nearby through nerve reflexes (the flare) and fires itch fibers. IgE to a food or drug is only one way to set them off; in chronic disease autoantibodies against IgE or its receptor are the main suspects, not something the patient ate.'),
    fact('How it looks on light and dark skin', ['ub-aafp26'], 'Pink to red plaques with a paler center on light skin, from a few millimeters to many centimeters, round, ringed or map-like.\nOn brown and dark skin the redness and the pallor may be faint: look for skin-colored or slightly darker raised plaques, tilt a light, and run a finger over the edge. Scratch a line to show dermographism. True hives leave no pigment; a brown mark afterwards is a warning sign, not a feature of skin color.'),
    fact('Acute urticaria: causes and tests', ['ub-gl26', 'ub-aafp26', 'ub-aafp17'], '- Viral infection is the commonest cause in children, often blamed on the antibiotic given for it.\n- Foods and stings: within minutes to 2 hours, and every time.\n- Drugs: penicillins; NSAIDs and opioids also act without IgE. See [[drug-rash]].\n- Many cases: no cause found.\nNo routine tests. Test for allergy only when the story names one suspect. About 1 person in 5 has hives once in life.', { updated: 'Guideline 2026' }),
    fact('Ring hives in a toddler: urticaria multiforme', ['ub-annular'], 'A well child, 4 months to 4 years, with rings whose centers look bruised, puffy face, hands or feet, and low fever at most. It scares everyone and is called erythema multiforme.\n- Each ring is gone within 24 hours; the attack ends in 2 to 12 days.\n- No blisters, no raw mouth.\n- Stop antibiotics that are not needed, give an antihistamine; steroid only if that fails.\nLesions that stay for days with fever and swollen joints: serum sickness-like reaction ([[drug-rash]]). Fixed targets: [[em-rime]].'),
    fact('Chronic urticaria: the work-up that is enough', ['ub-gl26', 'ub-aafp26', 'ub-us26'], '- Everyone: history, a photograph, blood count, CRP or ESR.\n- Specialist care: total IgE and anti-thyroid peroxidase IgG. The AAFP list adds TSH.\n- One trigger in the story: provoke it, no blood tests.\n- No food panels, no broad allergy testing, no hunt for hidden infection without a clue.\nAsk about NSAIDs: they worsen the disease in some patients.', { varies: true, updated: 'Guidelines 2026' }),
    fact('Inducible forms: test and threshold', ['ub-cindu'], 'Stop antihistamines 3 days before.\n- Dermographism: stroke under 36 g/mm², wheal within 10 minutes.\n- Cold: ice in a bag 5 minutes, read at 10. A wheal after 3 minutes or less means active disease.\n- Heat: 44 °C for 5 minutes.\n- Delayed pressure: 7 kg on a 3 cm strap 15 minutes, read at 6 hours.\n- Solar: UVA 6 J/cm², UVB 60 mJ/cm², read at 10 minutes.\n- Cholinergic: exercise to sweating, tiny 1 to 3 mm wheals.\n- Aquagenic: wet cloth at 35 to 37 °C for up to 40 minutes.'),
    fact('Measure it: UAS7 and UCT', ['ub-uas7', 'ub-uct'], 'UAS7 adds wheals (0 none, 1 under 20, 2 up to 50, 3 more) and itch (0 to 3) each day for a week.\n- 0 free, 1 to 6 well controlled, 7 to 15 mild, 16 to 27 moderate, 28 to 42 severe.\nUCT asks four questions about the last 4 weeks: 16 complete, 12 to 15 good, under 12 not controlled. UCT decides whether to step up; UAS7 shows how bad it is. Swelling needs its own score.'),
    fact('Step 1 and 2: antihistamine doses', ['ub-cetlabel', 'ub-phx', 'ub-gl26', 'ub-us26'], 'Second-generation drug every day, not as needed. Cetirizine by mouth:\n- 6 to 23 months: 2.5 mg daily (from 12 months at most 2.5 mg every 12 hours)\n- 2 to 5 years: 2.5 mg, at most 5 mg a day\n- 6 years and up: 5 to 10 mg a day\nNot enough: raise the same drug up to four times (adult 40 mg cetirizine a day). That is off label, and gains fade beyond double. Do not add H2 blockers or montelukast by routine, and do not mix antihistamines.', { updated: 'Guidelines 2026' }),
    fact('Step 3: targeted drugs', ['ub-xolair', 'ub-asteria', 'ub-evid26', 'ub-dupixent', 'ub-cupid', 'ub-rhapsido', 'ub-us26'], '- Omalizumab, 12 years and up: 300 mg every 4 weeks, no IgE or weight needed. Hive-free at week 12: 36 against 9%.\n- Dupilumab, 12 years and up: 600 then 300 mg every 2 weeks; age 12 to 17 at 30 to under 60 kg 400 then 200 mg. UAS7 fell 4.7 points more than placebo (95% CI 0.7 to 8.7).\n- Remibrutinib, adults: 25 mg twice daily. Hive-free at week 12: 31 and 28 against 11 and 7%. Bruising and bleeding 9 against 2%.\n- Then ciclosporin.\nThe US guideline does not ask for long months of high-dose antihistamine first.', { varies: true, updated: 'Dupilumab April 2025, remibrutinib September 2025' }),
    fact('Steroid, and what not to do', ['ub-us26', 'ub-aafp17', 'ub-gl26'], 'A short course has one use: a severe flare. US guideline: fewer than 7 days with a stop date. AAFP: prednisone 0.5 to 1 mg/kg a day for 3 to 10 days in severe acute hives.\nNever as maintenance: the hives return with every taper. Sedating antihistamines (diphenhydramine, hydroxyzine) dull school and driving and work no better.', { varies: true }),
    fact('When it is not hives', ['ub-uv', 'ub-aafp17', 'ub-autoinf'], '- Urticarial vasculitis: over 24 hours, burns, leaves bruise or brown mark. Biopsy a lesion under 24 hours old, C3, C4, C1q, urinalysis. Low complement goes with lupus in 54%, normal in 2%.\n- Cryopyrin disease (CAPS): from early childhood, burning wheals with fever, high CRP, red eyes, hearing loss.\n- Schnitzler syndrome: age 50 to 60, fever, bone pain, monoclonal protein.\nThe last two ignore antihistamine and omalizumab and answer to interleukin-1 blockers.\n- A brown spot that wheals when rubbed: mastocytosis ([[child-bumps]]).'),
    fact('How long it lasts', ['ub-aafp17'], 'Children with chronic urticaria: 18% clear at 1 year, 54% at 3 years, 68% at 5 years.\nAdults: 35% symptom-free within 1 year. Spontaneous disease leaves sooner than physical disease (48 against 16% within 3 years).\nTell the family three things: it is not contagious, it is rarely an allergy, and the pills control it until it leaves by itself.'),
  ],
  traps: [
    'Calling every raised rash hives without asking how long one lesion stays.',
    'Labeling a child penicillin-allergic for a viral rash that came during amoxicillin.',
    'Ordering a food panel for chronic hives. False positives start diets, not cures.',
    'Taking cetirizine "when it itches". The ladder counts only with daily use.',
    'Missing hives on dark skin because nothing is red.',
    'Repeating steroid bursts instead of stepping up.',
  ],
};
const Q1: Question[] = [
  Q(UR, 1, 2, ['ub-uv', 'ub-aafp17'], 'A 35-year-old woman with dark brown skin has raised plaques that burn more than they itch. She drew round one with a pen; 40 hours later it is still inside the line, dusky, and older ones have left brown marks. What is the next step?', ['Raise cetirizine to 40 mg a day and review', 'Food-specific IgE panel', 'Biopsy of a fresh lesion, C3, C4', 'Omalizumab 300 mg', 'Reassure and see her in 6 weeks'], 'Wheals beyond 24 hours that burn and leave pigment point to urticarial vasculitis. Biopsy a lesion under 24 hours old and check complement, since low complement often travels with lupus. More antihistamine or omalizumab would treat hives she does not have, and food IgE has no place here.'),
  Q(UR, 2, 0, ['ub-annular'], 'A 2-year-old boy with light brown skin has had rings with bruise-like centers since yesterday, puffy hands and a temperature of 38.0 °C. He plays. Rings seen this morning are gone by the afternoon. The mouth is normal. Best plan?', ['Cetirizine, explain the course', 'Admit for erythema multiforme major', 'Prednisolone 2 mg/kg for 10 days', 'Echocardiogram and aspirin', 'Skin biopsy with immunofluorescence'], 'Rings that vanish within a day, acral swelling and a well toddler are acute annular urticaria (urticaria multiforme). It needs an antihistamine and the removal of unneeded drugs. Erythema multiforme lesions stay fixed for days. Kawasaki disease needs 5 days of fever, and a biopsy adds nothing.'),
  Q(UR, 3, 3, ['ub-gl26', 'ub-us26', 'ub-xolair'], 'A 14-year-old girl (52 kg) has had daily hives for 5 months. On cetirizine 10 mg, then 20 mg twice daily, her UAS7 is 30. Blood count and CRP are normal. What do you add?', ['Montelukast 5 mg', 'Famotidine twice daily', 'Prednisone 10 mg a day', 'Omalizumab every 4 weeks', 'A 4-week strict elimination diet'], 'Severe disease despite four times the dose calls for a targeted drug. Omalizumab is labeled from 12 years at 150 or 300 mg every 4 weeks, whatever the IgE or weight. H2 blockers and montelukast are no longer routine add-ons, daily steroid is recommended against, and diets do not treat spontaneous urticaria.'),
  Q(UR, 4, 1, ['ub-cindu'], 'An ice cube test is negative at 5 minutes in a teenager whose hands swell in the cold. He took loratadine this morning. What explains the result best?', ['Cold urticaria is excluded by one test', 'The antihistamine hid the wheal', 'It should be read at 6 hours', 'The test needs 44 °C water', 'He has cholinergic urticaria'], 'An antihistamine on board hides the wheal; stop it at least 3 days before provocation. The reading time for cold is 10 minutes after the ice, while 6 hours belongs to delayed pressure. Heat at 44 °C tests heat urticaria. His story still fits cold urticaria, so repeat the test.'),
  Q(UR, 5, 4, ['ub-uas7'], 'A man records 20 to 50 wheals and an itch that bothers him but does not wake him, every day for a week. What is his UAS7 and band?', ['14, mild', '14, moderate', '21, moderate', '28, moderate', '28, severe'], 'Wheals 20 to 50 score 2 and bothersome itch scores 2, so 4 a day and 28 over 7 days. The severe band is 28 to 42; moderate stops at 27. A score of 14 would mean 1 plus 1 a day.'),
  Q(UR, 6, 2, ['ub-gl26', 'ub-aafp26'], 'A healthy 6-year-old has had itchy, moving hives for 3 days after a cold. He breathes well and drinks. The parents ask for allergy tests. What do you advise?', ['Food IgE panel today', 'Total IgE and tryptase', 'No tests; daily cetirizine', 'Blood count, CRP and thyroid antibodies', 'Patch testing in 2 weeks'], 'Acute urticaria after a viral illness needs no routine tests. Daily second-generation antihistamine carries him through. Blood count with CRP belongs to chronic disease beyond 6 weeks, and patch tests look for contact allergy, a different mechanism.'),
  Q(UR, 7, 1, ['ub-autoinf'], 'A 3-year-old has had burning, barely itchy wheals since infancy, with fevers, red eyes and a CRP that never falls. Antihistamines at four times the dose did nothing. Which drug class fits?', ['Anti-IgE antibody', 'Interleukin-1 blocker', 'BTK inhibitor', 'Leukotriene blocker', 'Interleukin-4 receptor antibody'], 'Onset in infancy, fever, eye disease and constant inflammation point to cryopyrin-associated periodic syndrome. Interleukin-1 drives it, so anakinra or canakinumab works. Anti-IgE treats mast cell urticaria and is without effect here.'),
];
const F1 = FC(UR, [
  ['Wheal: definition by time', 'Itchy dermal swelling that is gone in 30 minutes to 24 hours and leaves normal skin.'],
  ['Acute against chronic urticaria', 'Up to 6 weeks against more than 6 weeks.'],
  ['UAS7 bands', '0 free, 1-6 well controlled, 7-15 mild, 16-27 moderate, 28-42 severe.'],
  ['UCT cut-off for good control', '12 of 16 or more; 16 is complete control.'],
  ['Basic tests in chronic spontaneous urticaria', 'Blood count plus CRP or ESR. No food panel.'],
  ['Dermographism test: force that counts', 'Itchy wheal within 10 minutes at under 36 g/mm².'],
  ['Delayed pressure urticaria: test and reading time', '7 kg on a shoulder strap for 15 minutes, read at about 6 hours.'],
  ['Omalizumab in urticaria: age and dose', '12 years and up, 300 mg every 4 weeks, no IgE or weight needed.'],
  ['Remibrutinib in urticaria', 'BTK inhibitor, adults, 25 mg twice daily; bruising and bleeding, stop 3 to 7 days around surgery.'],
  ['Three clues to urticarial vasculitis', 'Over 24 hours, burns, leaves a bruise or brown mark.'],
]);
const C1 = spreadAll([
  { id: `case-${UR}-1`, topic: UR, title: 'Rings on a toddler', setting: 'Emergency department, evening', takeaway: 'Ask how long one ring stays. Under a day, with a clean mouth, it is hives, however bruised the center looks.', src: ['ub-annular', 'ub-cetlabel', 'ub-gl26', 'ub-aafp17'],
    steps: [
      { prompt: 'Amara, 20 months, 11 kg, very dark skin. Since this morning she has had raised rings on trunk and thighs, some with a dusky center, and puffy feet. She is on day 5 of amoxicillin for an ear infection. What do you ask first?', data: [{ label: 'Temperature', value: '38.1 °C', flag: 'high' }, { label: 'Heart rate', value: '128/min' }, { label: 'Mouth and eyes', value: 'normal' }], choices: [
        { text: 'Is a ring you saw this morning still at the same place?', correct: true, feedback: 'Yes. The life of one lesion decides between hives and the rest. The father shows a photo: the morning rings are gone.' },
        { text: 'Has she eaten nuts, egg, fish or shellfish at any time in the last week?', feedback: 'A food reaction comes within 2 hours, not after days.' },
        { text: 'Does anyone at home have psoriasis or eczema?', feedback: 'It will not separate the causes of a one-day-old rash.' }] },
      { prompt: 'Each ring fades within hours. What is it?', choices: [
        { text: 'Erythema multiforme', feedback: 'Its targets stay fixed for days, mostly on hands and feet.' },
        { text: 'Acute annular urticaria', correct: true, feedback: 'Right. Moving rings, swollen feet, well child.' },
        { text: 'Serum sickness-like reaction', feedback: 'Those lesions last days, with sore joints and higher fever.' },
        { text: 'Meningococcal purpura', feedback: 'Purpura does not blanch or vanish in hours. She is well.' }] },
      { prompt: 'Her redness is hard to see. How do you confirm that they are wheals?', choices: [
        { text: 'Punch biopsy of the newest ring under local anesthetic', feedback: 'Not needed when the course is this clear.' },
        { text: 'Side light, a finger, a pressed glass', correct: true, feedback: 'The edge is raised, the ring blanches, the dusk does not stay under the glass.' },
        { text: 'Wood lamp in a dark room', feedback: 'It shows pigment and some infections, not swelling.' }] },
      { prompt: 'Treatment?', choices: [
        { text: 'Cetirizine 2.5 mg once a day', correct: true, feedback: 'The label dose at 12 to 23 months; it may go to 2.5 mg every 12 hours.' },
        { text: 'Diphenhydramine 25 mg every 4 hours', feedback: 'Sedating, and too much for 11 kg.' },
        { text: 'Prednisolone for 10 days', feedback: 'Kept for the rare child who stays miserable despite antihistamine.' }] },
      { prompt: 'And the amoxicillin?', choices: [
        { text: 'Finish it, then write "penicillin anaphylaxis" in the chart', feedback: 'She had no anaphylaxis. That label will follow her for life.' },
        { text: 'Stop if not needed, challenge later', correct: true, feedback: 'Virus and drug cannot be told apart today. Most such children tolerate amoxicillin when tested: see drug rash.' },
        { text: 'Change to ceftriaxone and test IgE to all beta-lactams now', feedback: 'Testing in the acute phase misleads and most children need none.' }] },
    ] },
  { id: `case-${UR}-2`, topic: UR, title: 'Five months of hives', setting: 'Dermatology clinic', takeaway: 'Score, step, score again. Tests and diets do not move UAS7; the ladder does.', src: ['ub-gl26', 'ub-us26', 'ub-uas7', 'ub-rhapsido', 'ub-xolair'],
    steps: [
      { prompt: 'Rosa, 29, brown skin, 5 months of daily itchy wheals that move and fade by evening. She takes cetirizine 10 mg on bad days and has cut out milk, wheat and tomatoes. What do you order?', data: [{ label: 'One wheal lasts', value: '6 to 10 hours' }, { label: 'Fever, joints, marks', value: 'none' }, { label: 'Drugs', value: 'ibuprofen for headaches' }], choices: [
        { text: 'Blood count and CRP', correct: true, feedback: 'Enough for typical chronic spontaneous urticaria.' },
        { text: 'IgE to 60 foods', feedback: 'It finds sensitization, not the cause, and keeps the diet going.' },
        { text: 'ANA, stool parasites, H. pylori, tumor markers', feedback: 'None is useful without a clue in the history.' }] },
      { prompt: 'Both are normal. Her diary gives 2 for wheals and 3 for itch every day. UAS7?', choices: [
        { text: '15, mild', feedback: 'That would be about 2 points a day.' },
        { text: '35, severe', correct: true, feedback: '5 times 7. Severe starts at 28.' },
        { text: '25, moderate', feedback: 'Check the sum: 5 a day for 7 days.' }] },
      { prompt: 'First change?', choices: [
        { text: 'Daily cetirizine, no ibuprofen, normal food', correct: true, feedback: 'She has never had step 1. NSAIDs can worsen the disease, and the diet has done nothing in 5 months.' },
        { text: 'Prednisone 20 mg a day until she is clear, then taper', feedback: 'It works, until the taper. Not a plan.' },
        { text: 'Omalizumab today', feedback: 'She has not yet taken an antihistamine every day.' }] },
      { prompt: 'Two weeks of 10 mg a day: UAS7 29. Three weeks at 20 mg twice daily: UAS7 24, sleepy. UCT 6.', data: [{ label: 'UAS7', value: '24', flag: 'high' }, { label: 'UCT', value: '6 of 16', flag: 'low' }], choices: [
        { text: 'Go to 80 mg a day', feedback: 'Above four times is not recommended.' },
        { text: 'Add famotidine and montelukast to the tablets', feedback: 'No longer routine: little gain.' },
        { text: 'Add omalizumab 300 mg every 4 weeks', correct: true, feedback: 'First choice worldwide after antihistamines. Dupilumab and remibrutinib are the labeled alternatives.' }] },
      { prompt: 'After four doses she still scores 22 and would like tablets. Surgery for a hernia is booked in 2 weeks. What about remibrutinib?', choices: [
        { text: 'Start now, add it to omalizumab', feedback: 'Guidelines switch between targeted drugs, they do not stack them, and the bleeding risk meets the surgeon.' },
        { text: 'Switch, but only after the surgery', correct: true, feedback: 'BTK inhibitors impair platelets. Mucocutaneous bleeding was 9 against 2%. Update live vaccines before you start.' },
        { text: 'Never, it is only for lymphoma', feedback: 'It has been labeled for chronic spontaneous urticaria in adults since September 2025.' }] },
    ] },
]);

/* ─────────────────────────── 2. angioedema and anaphylaxis ─────────────────────────── */
const AN = 'angioedema';
const T2: Topic = {
  id: AN, name: 'Angioedema and anaphylaxis', short: 'Angioedema', pillar: 'reaction', hue: 330, icon: 'Wind',
  oneLiner: 'Two kinds of swelling look the same. Epinephrine saves one of them; the other needs a different drug and an earlier tube.',
  bigIdeas: [
    'Hives with the swelling: histamine. No hives, slow, painful, days long: think bradykinin.',
    'Anaphylaxis is a bedside call. Epinephrine 0.01 mg/kg into the outer thigh comes before the drip, the antihistamine and the phone call to allergy.',
    'Ask every swollen face one question: do you take an ACE inhibitor? It can start in the first week or after years.',
    'Low C4 with low C1 inhibitor function is hereditary until C1q says otherwise. Test before the next attack, not during a crisis alone.',
    'Belly attacks in a child with a swollen hand now and then are hereditary angioedema until tested.',
    'Bradykinin swelling ignores epinephrine, antihistamine and steroid. Give the right drug, and watch the voice.',
  ],
  tools: ['swelling-split', 'epi-dose', 'complement-reader'],
  facts: [
    fact('Words you need', ['ub-haeped', 'ub-wao25', 'ub-ana23'], '- Angioedema: swelling of the deep dermis, fat or mucosa, without pitting, that comes and goes.\n- Anaphylaxis: a sudden allergic reaction of the whole body that can kill through airway, breathing or circulation.\n- Bradykinin: a small peptide that opens vessels through the B2 receptor.\n- C1 inhibitor: the plasma protein that brakes factor XII, kallikrein and the first step of complement.\n- HAE: hereditary angioedema. On-demand treatment stops an attack; prophylaxis prevents it.\n- Biphasic reaction: a second wave hours after recovery with no new exposure.'),
    fact('Two roads to the same lip', ['ub-haeped', 'ub-aafp26'], 'Histamine road: IgE or a direct trigger opens the mast cell. Itch and wheals in most, full size within hours, gone in a day or so, answers to epinephrine and antihistamine.\nBradykinin road: kallikrein cuts bradykinin loose, or ACE no longer breaks it down. No wheals, no itch, tight and sore, peaks at 12 to 24 hours, lasts 1 to 5 days, and does not answer to epinephrine, antihistamine or steroid.'),
    fact('Dark skin and swollen faces', ['ub-cmaj', 'ub-icat', 'ub-aafp26'], 'Flush and hives may not show on dark skin, so a missing "redness" does not prove bradykinin. Feel for wheals on the trunk and ask about itch.\nBlack patients have about five times the risk of ACE inhibitor angioedema. Compare the lips with a recent photograph: the patient sees a change before you do.'),
    fact('Anaphylaxis: when to call it', ['ub-anacrit', 'ub-cc', 'ub-ana23'], 'Any one of three, starting within minutes to hours:\n- A: skin or mucosa plus breathing trouble or low pressure.\n- B: two or more of skin, breathing, low pressure, lasting gut symptoms after a likely allergen.\n- C: low pressure after a known allergen, even with normal skin.\nLow systolic: under 70 mmHg in infants, under 70 + 2 x age from 1 to 10 years, under 90 from 11 years.\nBabies cannot say it: rubbing the tongue, sudden crying, floppiness, vomiting after a new food.'),
    fact('Epinephrine: the dose', ['ub-ana23', 'ub-phx', 'ub-cc'], '0.01 mg/kg of 1 mg/mL into the outer mid-thigh, at most 0.3 mg in a child and 0.5 mg in an adult. So 0.01 mL/kg.\n- Repeat every 5 minutes as needed.\n- After 3 doses: infusion 0.01 to 0.2 mcg/kg/min.\n- Lay flat; crystalloid 20 mL/kg for low pressure; oxygen.\n- On a beta-blocker and not responding: glucagon 0.02 to 0.03 mg/kg IV, at most 1 mg, slowly (child pathway).\nThere is no absolute contraindication. Under the skin or into the arm is slower.'),
    fact('Which device', ['ub-epipen', 'ub-auviq', 'ub-ana23', 'ub-neffy', 'ub-neffy26'], '- 0.1 mg: 7.5 to under 15 kg (Auvi-Q).\n- 0.15 mg: 15 to under 30 kg on the label. US experts change to 0.3 mg at 25 kg.\n- 0.3 mg: 30 kg and up.\n- Nasal spray (neffy): 1 mg at 15 to under 30 kg, 2 mg from 30 kg. The age limit of 4 years was dropped in March 2026. Second dose after 5 minutes: new device, same nostril. Avoid with polyps or an old nasal fracture.\nAlways two devices, one plan, one practice shot with a trainer.', { varies: true, updated: 'neffy label March 2026' }),
    fact('After the epinephrine', ['ub-cc', 'ub-phx', 'ub-ana23'], '- Antihistamine helps the itch, steroid helps an asthma attack. Neither treats anaphylaxis or prevents a second wave.\n- Biphasic reactions: 1 to 20%, up to 72 hours; likelier after a severe start, more than one dose or late epinephrine.\n- Watch 1 hour once symptom-free and low risk, 6 hours or more if not.\n- Tryptase within 2 hours of onset and again when well.\n- 911 is not needed after every home dose: only if it does not clear at once and fully, returns, was severe, or there is no second dose at hand.', { updated: 'US parameter 2023' }),
    fact('Hereditary angioedema: who and how', ['ub-haeped', 'ub-haeprev', 'ub-wao25'], 'About 1 in 10,000 to 50,000, mostly dominant, first attacks usually before 18.\n- Hands, feet, face, genitals: swelling 1 to 5 days.\n- Bowel wall: cramps, vomiting, fluid in the belly. It looks like appendicitis and ends in a needless operation.\n- Throat: usually after age 11, and it can kill.\n- A flat map-like rash (erythema marginatum) heralds attacks in 42 to 58% of children and gets called hives.\nTriggers: estrogen pills, ACE inhibitors, dental work, infection, stress, minor knocks.', { updated: 'Guidelines 2025 and 2026' }),
    fact('Read the four tests', ['ub-haeped', 'ub-wao25', 'ub-aae'], '- Type 1: C4 low, C1 inhibitor level low, function low, C1q normal.\n- Type 2: C4 low, level normal or high, function low, C1q normal.\n- Acquired: C4, function and C1q low. Mean age at onset 56; look for a monoclonal protein (48%) or lymphoma (27%).\n- HAE with normal C1 inhibitor: all normal, family history, no answer to antihistamine; gene test (F12 and others).\nConfirm on a second sample. Newborns have 60 to 70% of adult levels: repeat after the first birthday. WAO 2025 puts the functional test first and no longer splits types 1 and 2.', { varies: true, updated: 'WAO 2025' }),
    fact('HAE attack: drugs and ages', ['ub-haeped', 'ub-uichae'], 'Treat every attack early, at home if possible.\n- Plasma C1 inhibitor 20 IU/kg IV: any age.\n- Recombinant C1 inhibitor 50 IU/kg IV, at most 4,200 IU: 13 years and up in the US, 2 years in the EU.\n- Icatibant 30 mg SC: adults in the US; EU from 2 years, 10 to 30 mg by weight.\n- Ecallantide 30 mg SC: 12 years and up, given by staff because of anaphylaxis.\n- Sebetralstat 300 or 600 mg by mouth: 12 years and up. Relief at a median of 1.6 to 1.8 hours against 6.7.\nThroat involved: treat, then hospital, even if it improves.', { varies: true, updated: 'Sebetralstat 2025' }),
    fact('HAE prevention: drugs and ages', ['ub-haeped', 'ub-uichae', 'ub-beropeds', 'ub-wao25'], 'The goal is no attacks and a normal life.\n- Lanadelumab SC from 2 years: 150 mg every 4 weeks (2 to 5), every 2 weeks (6 to 11), 300 mg every 2 weeks (12 up).\n- C1 inhibitor from 6 years: 60 IU/kg SC or a fixed dose IV every 3 to 4 days.\n- Berotralstat by mouth: 150 mg daily from 12 years; from 2 years since December 2025.\n- Garadacimab from 12: 400, then 200 mg SC monthly, 87% fewer attacks.\n- Donidalorsen from 12: 80 mg SC every 4 or 8 weeks, 81 or 55% fewer.\nBefore surgery, dental work or intubation: C1 inhibitor within 6 hours before.', { updated: 'New drugs 2025' }),
    fact('ACE inhibitor swelling', ['ub-cmaj', 'ub-icat', 'ub-wustl'], '0.1 to 0.7% of users in 5 years; one in ten within the first month, others after years. Face, lips, tongue, often one-sided at first.\n- Stop the drug for life. Swelling clears in 48 to 72 hours, yet over 40% have another episode, mostly in the first month.\n- An ARB does not raise the risk again.\n- About a third need intensive care and one in ten a tube: decide early, with the best operator.\n- Icatibant: no benefit over placebo in a double-blind trial. Tranexamic acid and plasma: small uncontrolled series only.', { varies: true }),
  ],
  traps: [
    'Giving diphenhydramine and steroid first and epinephrine "if it gets worse".',
    'Waiting for hives. One criterion for anaphylaxis needs no skin signs at all.',
    'Measuring only the C1 inhibitor level: type 2 has a normal one.',
    'Restarting an ACE inhibitor because the swelling came after 3 years "so it cannot be the pill".',
    'Prescribing an estrogen pill to a girl with HAE.',
    'Sending the family home with one auto-injector and no trainer.',
  ],
};
const Q2: Question[] = [
  Q(AN, 1, 3, ['ub-ana23', 'ub-phx'], 'A 4-year-old boy (16 kg) with brown skin vomits, wheezes and has raised plaques on his trunk 10 minutes after cashews. Which order comes first?', ['Diphenhydramine 16 mg IV', 'Methylprednisolone 32 mg IV', 'Albuterol 2.5 mg by nebulizer', 'Epinephrine 0.16 mg IM', 'Saline 320 mL over 10 minutes'], 'Skin plus breathing is anaphylaxis. Epinephrine 0.01 mg/kg IM is 0.16 mg. Albuterol helps the wheeze afterwards, fluid treats low pressure, and antihistamine and steroid treat neither the airway nor the circulation.'),
  Q(AN, 2, 1, ['ub-haeped'], 'A 9-year-old girl has had three attacks of severe belly pain with vomiting in a year; ultrasound showed free fluid and a thick bowel wall, and the pain left in 2 days. Last month one hand was swollen, not itchy, for 3 days. Which test is most useful?', ['Tissue transglutaminase IgA with total IgA', 'C4 and C1 inhibitor function', 'Food-specific IgE panel', 'Stool calprotectin', 'Serum tryptase'], 'Recurrent colic with bowel edema plus a painless hand swelling without wheals is hereditary angioedema until tested. C4 with C1 inhibitor level and function gives the answer, repeated once to confirm. Celiac disease and bowel inflammation do not swell hands for 3 days, and tryptase looks at mast cells.'),
  Q(AN, 3, 0, ['ub-cmaj', 'ub-icat'], 'A 61-year-old Black man on lisinopril for 4 years wakes with a swollen tongue. No hives, no itch. His voice is muffled. Epinephrine and methylprednisolone have not helped. What next?', ['Early awake intubation', 'Icatibant, then discharge home', 'Second dose of steroid', 'Switch to enalapril', 'C4 level, then decide'], 'This is ACE inhibitor angioedema with a threatened airway, and about one in ten needs a tube. The muffled voice says now, with the most skilled operator. Icatibant did no better than placebo in a double-blind trial. Another ACE inhibitor is the same drug class, and C4 would not change tonight.'),
  Q(AN, 4, 4, ['ub-haeped', 'ub-wao25'], 'C4 is low, C1 inhibitor level 140% of normal, function 25%, C1q normal, confirmed twice, in a 17-year-old. What is the diagnosis?', ['Acquired C1 inhibitor deficiency', 'HAE type 1', 'HAE with normal C1 inhibitor', 'ACE inhibitor angioedema', 'HAE type 2'], 'Plenty of protein that does not work is type 2. In type 1 the level is low as well. C1q is low in the acquired form, and in HAE with normal C1 inhibitor all four values are normal.'),
  Q(AN, 5, 2, ['ub-ana23', 'ub-epipen'], 'A 7-year-old with peanut anaphylaxis weighs 26 kg. The label and US expert advice differ. What do the experts prefer?', ['0.1 mg auto-injector', '0.15 mg until 30 kg', '0.3 mg from 25 kg', 'Oral cetirizine first', 'Vial and syringe at home'], 'The label gives 0.15 mg from 15 to under 30 kg, which is only 0.006 mg/kg at 26 kg. Experts change to 0.3 mg at 25 kg to avoid too small a dose. A vial at home is slow and invites errors, and cetirizine is not a rescue drug.'),
  Q(AN, 6, 1, ['ub-cc'], 'After one dose of epinephrine a 30-year-old with a mild sting reaction is well. She asks whether prednisone will stop a relapse tonight. Best answer?', ['Yes, prednisone 50 mg a day for 3 days', 'No, stay an hour and carry two', 'Yes, with an H2 blocker', 'Relapse never occurs after one dose', 'Admit everyone for 24 hours'], 'Neither steroid nor antihistamine prevents biphasic reactions, which follow 1 to 20% of cases within 72 hours. With one dose, a mild start and full recovery, an hour of observation is reasonable. Longer watching is for severe reactions or repeated doses.'),
  Q(AN, 7, 3, ['ub-haeped', 'ub-uichae'], 'A 15-year-old with HAE type 1 wants a tablet to carry for attacks. Which one is labeled at her age?', ['Berotralstat', 'Lanadelumab', 'Garadacimab', 'Sebetralstat', 'Icatibant'], 'Sebetralstat is an oral kallikrein blocker for attacks from 12 years. Berotralstat is also oral but prevents attacks. Lanadelumab and garadacimab are preventive injections, and icatibant is an injection labeled in the US for adults.'),
];
const F2 = FC(AN, [
  ['Epinephrine in anaphylaxis', '0.01 mg/kg IM of 1 mg/mL into the outer mid-thigh; maximum 0.3 mg child, 0.5 mg adult; repeat after 5 minutes.'],
  ['Low systolic pressure at age 1 to 10 years', 'Under 70 + 2 x age in years.'],
  ['Auto-injector by weight (label)', '0.1 mg 7.5 to under 15 kg; 0.15 mg 15 to under 30 kg; 0.3 mg from 30 kg (experts: from 25 kg).'],
  ['neffy doses', '1 mg from 15 to under 30 kg, 2 mg from 30 kg; no age limit since March 2026.'],
  ['HAE type 1 against type 2', 'Both: low C4 and low function. Level low in type 1, normal or high in type 2.'],
  ['Which test points to acquired C1 inhibitor deficiency?', 'Low C1q, usually with onset after 40 and a monoclonal protein or lymphoma.'],
  ['Bradykinin swelling: four clues', 'No wheals, no itch, peaks at 12 to 24 hours and lasts days, no answer to epinephrine or antihistamine.'],
  ['On-demand drug labeled at any age in HAE', 'Plasma-derived C1 inhibitor 20 IU/kg IV.'],
  ['ACE inhibitor angioedema: after stopping', 'Clears in 48 to 72 hours; over 40% recur, mostly in the first month; an ARB is allowed.'],
  ['Do steroids prevent a biphasic reaction?', 'No. Neither do antihistamines.'],
]);
const C2 = spreadAll([
  { id: `case-${AN}-1`, topic: AN, title: 'Birthday cake', setting: 'Community emergency department', takeaway: 'Name it, inject it, lay her flat. Everything else can wait 5 minutes.', src: ['ub-ana23', 'ub-phx', 'ub-anacrit', 'ub-cc', 'ub-epipen'],
    steps: [
      { prompt: 'Nia, 8, 27 kg, very dark skin, known walnut allergy. Fifteen minutes after cake she is hoarse, coughs and has vomited three times. Her mother sees nothing on the skin.', data: [{ label: 'Heart rate', value: '148/min', flag: 'high' }, { label: 'Blood pressure', value: '92/50 mmHg' }, { label: 'SpO2', value: '94%', flag: 'low' }, { label: 'Breathing', value: 'hoarse, wheeze' }], choices: [
        { text: 'Anaphylaxis: two systems involved', correct: true, feedback: 'Breathing and gut after walnut. No rash is needed, and side light later shows wheals on her back.' },
        { text: 'Viral croup with vomiting: dexamethasone', feedback: 'Croup does not start 15 minutes after walnut.' },
        { text: 'Not anaphylaxis, because skin and blood pressure are normal', feedback: 'Pressure falls late in children. Two systems are enough.' }] },
      { prompt: 'Dose and route?', choices: [
        { text: '0.27 mg IM, outer mid-thigh', correct: true, feedback: '0.01 mg/kg, 0.27 mL of 1 mg/mL. A 0.3 mg auto-injector is fine too at 27 kg by US expert advice.' },
        { text: '0.27 mg IV push', feedback: 'IV push at this dose can cause arrhythmia. IM first.' },
        { text: '2.7 mL of 1 mg/mL IM', feedback: 'Ten times too much. Say mg and mL aloud.' },
        { text: '0.15 mg subcutaneous, upper arm', feedback: 'Too little, too slow.' }] },
      { prompt: 'Five minutes later she is still hoarse and wheezing, 82/44 mmHg.', data: [{ label: 'Blood pressure', value: '82/44 mmHg', flag: 'low' }, { label: 'Limit for low at 8 years', value: '86 mmHg' }], choices: [
        { text: 'Wait another 15 minutes for the first dose to work', feedback: 'The repeat interval is 5 minutes.' },
        { text: 'Second IM dose, flat, saline 540 mL, albuterol', correct: true, feedback: 'Repeat now, 20 mL/kg fluid, albuterol as an extra.' },
        { text: 'Hydrocortisone 100 mg IV and famotidine 20 mg IV, then reassess', feedback: 'Neither opens an airway.' }] },
      { prompt: 'She is well 20 minutes later. How long do you watch her?', choices: [
        { text: '1 hour', feedback: 'That is for one dose, mild start and no risk factor.' },
        { text: 'At least 6 hours', correct: true, feedback: 'Two doses and airway signs make a second wave likelier.' },
        { text: 'She can go now with cetirizine', feedback: 'Second waves come up to 72 hours later, most often after severe starts.' }] },
      { prompt: 'Discharge?', choices: [
        { text: 'Two 0.3 mg auto-injectors, plan, trainer, allergist', correct: true, feedback: 'The label gives 0.15 mg up to 30 kg; experts change at 25 kg. School needs a set as well.' },
        { text: 'One device, prednisone and famotidine for 5 days, clinic visit', feedback: 'One device is not enough, and steroid prevents nothing.' },
        { text: 'A list of foods to avoid', feedback: 'Avoidance fails sooner or later. She needs the rescue drug.' }] },
    ] },
  { id: `case-${AN}-2`, topic: AN, title: 'The appendix was normal', setting: 'Pediatric ward', takeaway: 'Belly attacks plus painless swelling equals C4 and C1 inhibitor function.', src: ['ub-haeped', 'ub-wao25', 'ub-uichae', 'ub-beropeds'],
    steps: [
      { prompt: 'Mateo, 12, 41 kg, brown skin. Day 1 after removal of a normal appendix. It was his fourth attack of cramps in a year. His left hand swells every few months. His father "swells too" and an aunt choked to death at 30.', data: [{ label: 'CRP', value: '4 mg/L' }, { label: 'Ultrasound', value: 'free fluid, thick bowel wall', flag: 'high' }], choices: [
        { text: 'Functional abdominal pain', feedback: 'Free fluid and a dead aunt say no.' },
        { text: 'Hereditary angioedema', correct: true, feedback: 'Bowel edema, hand swelling without hives, and a family death.' },
        { text: 'IgA vasculitis', feedback: 'It has purpura and does not return for years with normal skin.' }] },
      { prompt: 'Which blood tests?', choices: [
        { text: 'C1 inhibitor level alone, as the screening test', feedback: 'It misses type 2.' },
        { text: 'C4, C1 inhibitor level and function', correct: true, feedback: 'All three, then repeat to confirm.' },
        { text: 'Total IgE and a food panel', feedback: 'This is not mast cell disease.' }] },
      { prompt: 'C4 6 mg/dL (low), level 25%, function 20%. Tonight his lip and tongue begin to swell.', data: [{ label: 'C4', value: '6 mg/dL', flag: 'low' }, { label: 'C1 inhibitor function', value: '20%', flag: 'low' }, { label: 'Voice', value: 'changing', flag: 'high' }], choices: [
        { text: 'Epinephrine, cetirizine, wait', feedback: 'Bradykinin does not answer to them.' },
        { text: 'Plasma-derived C1 inhibitor 820 IU IV and airway team', correct: true, feedback: '20 IU/kg x 41 kg. Labeled at any age. Stay until the voice is normal.' },
        { text: 'Dexamethasone 10 mg IV every 6 hours and nebulized epinephrine', feedback: 'Steroid does nothing here.' }] },
      { prompt: 'It settles. Which prevention could he get at 12?', choices: [
        { text: 'Only danazol', feedback: 'Androgens are second line, with too many side effects at his age.' },
        { text: 'Lanadelumab, among several', correct: true, feedback: 'C1 inhibitor, berotralstat and garadacimab are first line from 12 too. He chooses between needle and capsule.' },
        { text: 'None before 18', feedback: 'Lanadelumab is labeled from 2 years.' }] },
      { prompt: 'Who else needs a test?', choices: [
        { text: 'No one, because the family history is already known', feedback: 'Untested relatives die of the first throat attack.' },
        { text: 'Father, siblings, later his children', correct: true, feedback: 'Dominant inheritance: half are affected. Babies are retested after the first birthday.' },
        { text: 'Only relatives with symptoms', feedback: 'The first attack can be in the throat.' }] },
    ] },
]);

/* ─────────────────────────── 3. pemphigus ─────────────────────────── */
const PV = 'pemphigus';
const T3: Topic = {
  id: PV, name: 'Pemphigus', short: 'Pemphigus', pillar: 'reaction', hue: 215, icon: 'Layers',
  oneLiner: 'Antibodies unglue the cells of the epidermis. Which glue they hit decides whether the mouth, the skin or both fall apart.',
  bigIdeas: [
    'Pemphigus splits inside the epidermis, so blisters are loose and gone by the time you look. Expect erosions and crusts.',
    'Desmoglein 3 alone: mouth. Both: mouth and skin. Desmoglein 1 alone: skin only, high and scaly.',
    'Mouth ulcers that last over 2 to 3 weeks without a cause need a biopsy with immunofluorescence, not another antifungal.',
    'Two punches beside a blister: one in formalin, one in Michel medium.',
    'Rituximab with a short prednisone taper is first-line for moderate and severe disease. Long steroid alone is history.',
    'Untreated, more than three in four died. Today infection under treatment is the main danger.',
  ],
  tools: ['dsg-lab', 'blister-reader', 'pemphigus-care'],
  facts: [
    fact('Words you need', ['ub-dsgcomp', 'ub-msdpv', 'ub-s2k26'], '- Desmosome: the rivet between two keratinocytes. Desmogleins 1 and 3 (Dsg1, Dsg3) are its sticky part.\n- Acantholysis: keratinocytes letting go of each other.\n- Nikolsky sign: rubbing skin beside a blister slides the epidermis off.\n- Asboe-Hansen sign: pressure on a blister pushes it wider.\n- DIF: direct immunofluorescence, antibody seen in the patient\'s own skin. IIF: antibody in serum, shown on test tissue. ELISA: its amount.\n- PDAI: activity score of pemphigus, up to 15 is mild.'),
    fact('The compensation theory', ['ub-dsgcomp', 'ub-neopv'], 'Dsg1 is strongest near the surface of the skin, Dsg3 near the bottom. The mouth has plenty of Dsg3 and little Dsg1. Where one is blocked the other holds, if it is there.\n- Dsg3 blocked: skin holds, mouth tears.\n- Dsg1 blocked: only the top of the skin tears.\n- Both blocked: everything tears just above the basal cells.\nNewborn skin has Dsg3 in every layer. The toxin of Staphylococcus aureus cuts Dsg1 and copies foliaceus: [[impetigo-ssss]].'),
    fact('Pemphigus vulgaris: how it looks', ['ub-msdpv', 'ub-pemrev', 'ub-nonwhite'], 'Usually age 50 to 60. The mouth is often first and may be the only site for months: ragged, painful erosions on cheeks, gums and palate, then loose blisters and raw patches on scalp, face, chest, folds. It hurts more than it itches.\nOn dark skin the raw base looks deep pink to violet, the rim gray-brown, and healed areas stay dark for months to over a year. Healing leaves pigment, not scars.\nAlso look at eyes, nose, throat, esophagus and genitals.'),
    fact('Pemphigus foliaceus and fogo selvagem', ['ub-dsgcomp', 'ub-pemrev', 'ub-s2k26'], 'Dsg1 only. Scaly, moist crusts like cornflakes on scalp, face, chest and upper back; the mouth is clean. It is mistaken for seborrheic dermatitis, impetigo or lupus, and can spread to the whole skin.\nFogo selvagem is the endemic form in rural Brazil, tied to black fly bites; it takes children and young adults too.\nOn dark skin expect gray scale on brown to violet patches.'),
    fact('The rare relatives', ['ub-pemrev', 'ub-difrev'], '- Paraneoplastic: raw bloody lips and mouth, mixed rash, with non-Hodgkin lymphoma, chronic lymphocytic leukemia, Castleman disease or thymoma. Antibodies to plakins glow on rat bladder. Lungs fail (bronchiolitis obliterans); 75 to 90% die.\n- IgA pemphigus: itchy rings of pustules, IgA against desmocollin 1 or desmogleins, milder.\n- Drug-induced: penicillamine, captopril and other thiols; foliaceus four times as often as vulgaris. Stop the drug.'),
    fact('Children and newborns', ['ub-neopv', 'ub-pemrev'], 'Pemphigus is rare in children, but it happens, vulgaris and foliaceus alike; dosing is by weight and rituximab is off label.\nNeonatal pemphigus: antibody crosses the placenta from a mother with vulgaris. Loose blisters and erosions at birth, no fever, gone in 2 to 3 weeks with gentle care. The mother\'s titer does not predict it. Mothers with foliaceus rarely have an affected baby. First exclude herpes and staph: [[newborn-blisters]].'),
    fact('Bedside signs', ['ub-fdnik', 'ub-msdpv'], 'Rub normal-looking skin firmly beside a lesion. In pemphigus the top slides off.\n- Skin far from a blister: finds 38% of cases, but is almost never wrong (specificity 100%).\n- At the edge of an erosion: finds 69%, specificity 94%.\nA negative sign excludes nothing. A positive one also occurs in SJS/TEN and scalded skin, where the patient is sick.'),
    fact('How to prove it', ['ub-s2k26', 'ub-fddif', 'ub-difrev'], '- Punch 1: edge of a fresh blister, in formalin. Split above the basal cells (vulgaris) or under the corneum (foliaceus).\n- Punch 2: 4 mm of skin or mucosa within 1 cm of a blister, in Michel medium or saline. IgG and C3 outline the cells like chicken wire. Formalin ruins it in minutes.\n- Blood: IIF on monkey esophagus, ELISA for Dsg3 (97% of vulgaris) and Dsg1 (96% of foliaceus, about half of vulgaris).\nThe Dsg level follows the disease and helps to steer treatment.', { updated: 'S2k 2026' }),
    fact('First-line treatment', ['ub-s2k26', 'ub-rituxan', 'ub-ritux3'], 'Moderate to severe (PDAI over 15):\n- Rituximab 1,000 mg IV on day 0 and 14, 500 mg at month 12, then every 6 months or by course.\n- Prednisone 0.5 to 1 mg/kg a day, down to zero over 3 to 6 months.\nMild:\n- Prednisolone 1.0 to 1.5 mg/kg a day plus azathioprine 2 to 2.5 mg/kg (TPMT first) or mycophenolate 1 g twice daily.\n- Foliaceus: dapsone 1 to 1.5 mg/kg (G6PD first) instead.\n- One small patch: strong steroid cream.\nThe US label covers adults with moderate to severe vulgaris.', { varies: true, updated: 'S2k 2026' }),
    fact('What the trials showed', ['ub-ritux3', 'ub-ritux7', 'ub-pemphix'], '- Ritux 3 (90 new patients): clear and off treatment at 2 years in 89% with rituximab plus short prednisone, 34% with prednisone alone; 55 points more (95% CI 38 to 72). Severe side effects were half as many.\n- After 7 years 72% against 35% were still free of disease without steroid.\n- PEMPHIX (rituximab against mycophenolate): lasting remission at week 52 in 40 against 10%; 31 points more (95% CI 15 to 45).'),
    fact('Before and during rituximab', ['ub-rituxan', 'ub-s2k26'], '- Hepatitis B surface antigen and core antibody in everyone, first.\n- Vaccines: non-live at least 4 weeks before (label), 2 to 4 weeks before if the disease presses. No live vaccines.\n- Methylprednisolone 100 mg IV 30 minutes before each infusion, acetaminophen, antihistamine.\n- Think about Pneumocystis prophylaxis while steroid runs too.\n- Relapse: 1,000 mg once. Never sooner than 16 weeks after the last infusion.\nResistant disease: IVIG 2 g/kg every 4 to 6 weeks, immunoadsorption.'),
    fact('Skin and mouth care, and the finish line', ['ub-s2k26', 'ub-ritux7'], '- Erosions: antiseptic wash, non-stick dressings, no tape on skin. Swab for bacteria, and for herpes when the pain jumps.\n- Mouth: soft food, topical anesthetic before meals, steroid rinse, dentist.\n- Steroid: glucose, pressure, bones, eyes.\nDisease control: no new lesions and the old ones begin to heal. End of consolidation: nothing new for 2 weeks and 80% healed; then taper.\nAt month 36 a raised Dsg level predicted relapse (83%); a low one predicted peace (94%).'),
  ],
  traps: [
    'Treating mouth erosions as thrush or cold sores for months.',
    'Biopsy of the erosion itself: no roof, no answer. Take the edge and the skin beside it.',
    'Calling the crusts of foliaceus seborrheic dermatitis or impetigo that "does not respond".',
    'One punch, in formalin, and a message from the lab that immunofluorescence is impossible.',
    'Starting rituximab without hepatitis B tests.',
    'Raising prednisone for a painful flare that is really herpes on the erosions.',
  ],
};
const Q3: Question[] = [
  Q(PV, 1, 1, ['ub-dsgcomp', 'ub-msdpv'], 'A 48-year-old woman with brown skin has had painful erosions of cheeks and gums for 5 months. Her skin is clear. ELISA: Dsg3 strongly positive, Dsg1 negative. Why is the skin spared?', ['Dsg3 is absent from skin', 'Dsg1 holds the skin together', 'The antibody is IgA', 'Oral trauma alone causes it', 'The disease is mucous membrane pemphigoid'], 'In skin Dsg1 stands in for the blocked Dsg3; the mouth has too little Dsg1 to do so. Skin does have Dsg3, in the lower layers. If antibodies to Dsg1 appear, the skin will blister too. Mucous membrane pemphigoid splits under the epidermis and has other targets.'),
  Q(PV, 2, 3, ['ub-pemrev', 'ub-dsgcomp', 'ub-s2k26'], 'A 55-year-old man with dark skin has moist scale-crusts on scalp, face and upper back that did not clear with ketoconazole. Rubbing beside a patch slides the surface off. The mouth is normal. Which result fits?', ['Linear IgG at the junction, roof', 'Granular IgA in the papillae', 'IgG between cells, Dsg3 only', 'IgG between cells, Dsg1 only', 'Negative immunofluorescence'], 'Crusts in seborrheic areas, a positive Nikolsky sign and a clean mouth describe pemphigus foliaceus: IgG between the cells, against Dsg1. Dsg3 alone would give mouth disease with clear skin. Linear IgG belongs to pemphigoid, granular IgA to dermatitis herpetiformis.'),
  Q(PV, 3, 0, ['ub-fddif', 'ub-s2k26'], 'Which pair of samples gives the diagnosis in suspected pemphigus?', ['Blister edge in formalin, nearby skin in Michel', 'Blister floor in formalin, blister roof in Michel medium', 'Two punches of an erosion in formalin', 'Skin far from any blister, both in Michel medium', 'Blister fluid culture and Tzanck smear'], 'Histology needs the edge of a fresh blister in formalin. Immunofluorescence needs perilesional skin within 1 cm, in Michel medium or saline, since formalin destroys the antibody. An erosion has lost its epidermis, and inside a blister the deposits are eaten away.'),
  Q(PV, 4, 2, ['ub-ritux3', 'ub-rituxan', 'ub-s2k26'], 'A 44-year-old with new pemphigus vulgaris has a PDAI of 40. Hepatitis B tests are negative. Which plan has the best evidence?', ['Prednisone 1.5 mg/kg for 18 months', 'Dapsone 100 mg a day', 'Rituximab with short prednisone', 'Doxycycline 200 mg a day', 'IVIG alone every month'], 'In Ritux 3, 89% on rituximab with a short taper were clear and off treatment at 2 years, against 34% on prednisone alone. Dapsone helps foliaceus and IgA disease, doxycycline is for pemphigoid, and IVIG is for resistant disease or when infection forbids other drugs.'),
  Q(PV, 5, 4, ['ub-pemrev', 'ub-difrev'], 'A 63-year-old man with chronic lymphocytic leukemia has bloody crusts on both lips, a raw tongue and flat violet papules on the palms. IgG lies between cells and along the junction. What do you add to prove it?', ['Anti-TG2 IgA', 'HLA-B27', 'Dsg1 ELISA alone', 'Skin culture for Candida', 'Serum on rat bladder'], 'A lymphoid tumor with severe stomatitis and a mixed rash is paraneoplastic pemphigus. Its antibodies to plakins light up rat bladder, which ordinary pemphigus does not. Dsg1 alone would not separate it. Watch the lungs: bronchiolitis obliterans is a leading cause of death.'),
  Q(PV, 6, 1, ['ub-neopv'], 'A mother with active mucocutaneous pemphigus vulgaris delivers a term boy with four loose blisters and two erosions. He is afebrile and feeds well; herpes PCR and cultures are negative. What do you tell her?', ['He has lifelong pemphigus like you', 'It should heal within weeks', 'He needs rituximab', 'She must not breastfeed again', 'It is epidermolysis bullosa'], 'Her IgG crossed the placenta. Newborn skin leans on Dsg3 in every layer and blisters like a mouth, then heals in 2 to 3 weeks as the antibody fades. He makes none himself, so no immunosuppression is needed. Infection had to be excluded first.'),
  Q(PV, 7, 3, ['ub-rituxan'], 'Two weeks before the first rituximab infusion the results arrive: HBsAg negative, anti-HBc positive. What now?', ['Go ahead, HBsAg is negative', 'Give live zoster vaccine', 'Halve the rituximab dose', 'HBV DNA first, no infusion yet', 'Give hepatitis B immune globulin first'], 'Core antibody marks past infection that rituximab can reactivate, with liver failure. Measure HBV DNA and plan antiviral cover with a liver specialist first. A lower dose does not remove the risk, and live vaccines are not given before or during rituximab.'),
];
const F3 = FC(PV, [
  ['Dsg3 only, Dsg1 only, both', 'Mucosal vulgaris; foliaceus; mucocutaneous vulgaris.'],
  ['Level of the split: vulgaris against foliaceus', 'Just above the basal cells against just under the stratum corneum.'],
  ['DIF in pemphigus', 'IgG and C3 between the cells, like chicken wire.'],
  ['Nikolsky sign: how good?', 'Beside a lesion 69% sensitive and 94% specific; on distant skin 38% and 100%.'],
  ['Where and how to take the DIF punch', '4 mm within 1 cm of a blister, in Michel medium or saline, never formalin.'],
  ['Rituximab in pemphigus vulgaris (label)', '1,000 mg on day 0 and 14, 500 mg at month 12, then every 6 months; relapse 1,000 mg.'],
  ['Ritux 3 in one line', 'Clear and off treatment at 2 years: 89% rituximab plus short prednisone, 34% prednisone alone.'],
  ['Paraneoplastic pemphigus: tumor, antigen, killer', 'Lymphoid tumors, Castleman, thymoma; plakins (rat bladder); bronchiolitis obliterans.'],
  ['Neonatal pemphigus', 'Maternal IgG in a baby of a mother with vulgaris; heals in 2 to 3 weeks.'],
  ['Drugs that cause pemphigus', 'Penicillamine, captopril and other thiols; mostly a foliaceus picture.'],
]);
const C3 = spreadAll([
  { id: `case-${PV}-1`, topic: PV, title: 'Five months of "thrush"', setting: 'Dermatology clinic', takeaway: 'Mouth erosions that outlast treatment need perilesional immunofluorescence. Then rituximab, after hepatitis B and vaccines.', src: ['ub-s2k26', 'ub-rituxan', 'ub-ritux3', 'ub-fddif', 'ub-msdpv'],
    steps: [
      { prompt: 'Priya, 42, 58 kg, brown skin. Painful mouth erosions for 5 months, three courses of fluconazole and one of acyclovir. For 2 weeks, loose blisters on scalp and chest that break within a day, with violet-pink raw skin.', data: [{ label: 'Weight loss', value: '6 kg', flag: 'high' }, { label: 'Nikolsky at the edge', value: 'positive', flag: 'high' }, { label: 'Temperature', value: '36.9 °C' }], choices: [
        { text: 'Pemphigus vulgaris', correct: true, feedback: 'Mouth first, loose painful blisters, Nikolsky positive.' },
        { text: 'Bullous pemphigoid', feedback: 'Tense, itchy, older, and the mouth is usually spared.' },
        { text: 'Erythema multiforme', feedback: 'It does not run on for 5 months without a break.' }] },
      { prompt: 'Which samples do you take?', choices: [
        { text: 'One punch from the center of an erosion, sent in formalin', feedback: 'No epidermis left to read.' },
        { text: 'Blister edge, skin beside it, serum', correct: true, feedback: 'Edge in formalin for histology, nearby skin in Michel medium for DIF, serum for the Dsg ELISA.' },
        { text: 'Swab for Candida and wait', feedback: 'She has waited 5 months.' }] },
      { prompt: 'Suprabasal split, IgG net, Dsg3 180 and Dsg1 95 U/mL, PDAI 42. HBsAg and anti-HBc negative.', data: [{ label: 'Anti-Dsg3', value: '180 U/mL', flag: 'high' }, { label: 'Anti-Dsg1', value: '95 U/mL', flag: 'high' }, { label: 'PDAI', value: '42', flag: 'high' }], choices: [
        { text: 'Rituximab twice plus prednisone 60 mg', correct: true, feedback: '1 mg/kg to start, down to zero over about 6 months.' },
        { text: 'Prednisone 90 mg a day for a year', feedback: 'One in three clear at 2 years, with twice the severe side effects.' },
        { text: 'Clobetasol gel for mouth and skin, review in 3 months', feedback: 'Far too little for this extent.' }] },
      { prompt: 'She has not had her influenza, pneumococcal or recombinant zoster vaccines.', choices: [
        { text: 'Non-live ones now, infuse in 2 to 4 weeks', correct: true, feedback: 'The label asks for 4 weeks. The German guideline accepts 2 to 4 when the disease presses.' },
        { text: 'Skip vaccines, they cannot work', feedback: 'They work now. After rituximab they hardly will.' },
        { text: 'Give them today together with MMR and varicella', feedback: 'Live vaccines are out before and during treatment.' }] },
      { prompt: 'Week 5: no new blisters for 10 days, then sudden sharp pain with punched-out spots on old erosions.', data: [{ label: 'Prednisone', value: '50 mg a day' }, { label: 'Temperature', value: '37.8 °C', flag: 'high' }], choices: [
        { text: 'Relapse: put prednisone back up to 90 mg a day', feedback: 'It would feed the likely cause.' },
        { text: 'Herpes PCR swab and start an antiviral', correct: true, feedback: 'Herpes on erosions copies a flare. It came back positive.' },
        { text: 'Third rituximab infusion', feedback: 'Too early (16 weeks), and not the problem.' }] },
    ] },
  { id: `case-${PV}-2`, topic: PV, title: 'Impetigo that would not leave', setting: 'Pediatric clinic', takeaway: 'Crusts that last months with a clean mouth and a positive Nikolsky are foliaceus, even at 11.', src: ['ub-pemrev', 'ub-dsgcomp', 'ub-s2k26', 'ub-nonwhite'],
    steps: [
      { prompt: 'Kofi, 11, 36 kg, very dark skin. Three months of crusts on scalp, cheeks and upper back. Two courses of cephalexin and mupirocin changed nothing. Patches are gray-brown and moist beneath the scale.', data: [{ label: 'Mouth, eyes', value: 'normal' }, { label: 'Fever', value: 'none' }, { label: 'Swab', value: 'S. aureus, light growth' }], choices: [
        { text: 'A third antibiotic for resistant staph', feedback: 'Staph lives on any crust. Two good courses were enough.' },
        { text: 'Rub beside a patch and biopsy', correct: true, feedback: 'The surface slides off. That is not impetigo of 3 months.' },
        { text: 'Selenium sulfide for seborrheic dermatitis', feedback: 'Moist crusts and a sliding epidermis do not fit.' }] },
      { prompt: 'Histology: split under the stratum corneum with loose cells. DIF: IgG between cells. Which ELISA pattern?', choices: [
        { text: 'Dsg1 only', correct: true, feedback: 'Foliaceus. Dsg3 holds his mouth and the lower skin.' },
        { text: 'Dsg3 only', feedback: 'That gives mouth disease with clear skin.' },
        { text: 'BP180 positive', feedback: 'That antibody lies at the junction, not between cells.' }] },
      { prompt: 'He takes no drugs. Which test before dapsone?', choices: [
        { text: 'TPMT activity', feedback: 'For azathioprine.' },
        { text: 'G6PD, with a blood count', correct: true, feedback: 'Every patient drops hemoglobin on dapsone; G6PD deficiency makes it dangerous, and it is common with African ancestry.' },
        { text: 'HLA-B*58:01', feedback: 'For allopurinol.' }] },
      { prompt: 'G6PD is normal. What do you start?', choices: [
        { text: 'Prednisolone 36 mg and dapsone', correct: true, feedback: '1 mg/kg with a fast taper as dapsone takes over. Rituximab, off label at 11, is next if this fails.' },
        { text: 'Isotretinoin 20 mg a day', feedback: 'No role here.' },
        { text: 'Amoxicillin-clavulanate for 6 weeks', feedback: 'There is no infection to treat.' }] },
      { prompt: 'Two months later he is clear, but dark patches remain. His mother fears the drug is not working.', choices: [
        { text: 'Raise dapsone until the color is even', feedback: 'The color is not disease.' },
        { text: 'Hydroquinone 4% for the whole back', feedback: 'Not over large areas of a child\'s skin.' },
        { text: 'Pigment after inflammation: it fades over months', correct: true, feedback: 'No new crusts, no scale, no sliding skin. In dark skin it may take over a year. Sun cover helps.' }] },
    ] },
]);

/* ─────────────────────────── 4. pemphigoid, DH, linear IgA ─────────────────────────── */
const BP = 'pemphigoid';
const T4: Topic = {
  id: BP, name: 'Pemphigoid, dermatitis herpetiformis and linear IgA', short: 'Pemphigoid', pillar: 'reaction', hue: 190, icon: 'Droplets',
  oneLiner: 'The split is under the epidermis, so the roof is thick and the blister tense. Which antibody, and where it sits, names the disease.',
  bigIdeas: [
    'Itch that lasts in an old person is pemphigoid until immunofluorescence says no. One in five never blisters.',
    'Always read the drug list: gliptins and checkpoint inhibitors start it. Ask about stroke, dementia and Parkinson disease.',
    'Strong steroid cream over the whole body keeps more old people alive than prednisone 1 mg/kg.',
    'Linear IgG on the roof of split skin is pemphigoid; on the floor, look for acquired epidermolysis bullosa or a cancer.',
    'Grouped, scratched papules on elbows, knees and buttocks are celiac disease in the skin.',
    'A preschool child with blisters in rings has linear IgA disease. An adult on vancomycin can have it too.',
  ],
  tools: ['dif-lab', 'bp-care', 'dh-gluten'],
  facts: [
    fact('Words you need', ['ub-difrev', 'ub-eba', 'ub-ligapeds'], '- Hemidesmosome: the rivet that ties the basal cell to the basement membrane. BP180 (type XVII collagen) and BP230 are parts of it.\n- NC16A: the piece of BP180 just outside the cell, hit in pemphigoid.\n- Type VII collagen: the anchoring fiber below the membrane.\n- Salt-split skin: healthy skin opened with salt. Antibody on the roof or on the floor tells which target.\n- BPDAI: activity score of pemphigoid.\n- Epidermal transglutaminase (TG3): the target of IgA in dermatitis herpetiformis.'),
    fact('Bullous pemphigoid: how it looks', ['ub-msdbp', 'ub-bprev', 'ub-meijer', 'ub-socbp', 'ub-nonwhite'], 'Mean age 78. Fierce itch first, for weeks to years, with eczema-like or hive-like plaques; then tense blisters, often on trunk, thighs and folds. The mouth is usually spared, the Nikolsky sign negative.\n- 22% never blister: only itch, scratch marks, nodules.\n- Dark skin: redness was recorded in 14% of patients with skin of color and 36% of white patients; plaques look purple-brown. Pigment change is frequent (54 against 10%), so treat early.'),
    fact('Triggers and company', ['ub-dpp4', 'ub-bprev', 'ub-msdbp'], '- Gliptins, odds ratio: vildagliptin 1.8, sitagliptin 1.7, linagliptin 1.6. Stop and swap.\n- Checkpoint inhibitors, sometimes months in: see [[drug-rash]].\n- Also reported: diuretics, some antibiotics, trauma, radiation.\n- Neurologic disease in 26 to 56% against 9 to 21% of controls: stroke, dementia, Parkinson disease, multiple sclerosis.\n- One-year mortality 27% in Europe, 15% in the US: age, frailty and treatment together.'),
    fact('How to prove it', ['ub-meijer', 'ub-s2k26', 'ub-fddif'], 'Two of three:\n- itch or mainly skin blisters\n- linear IgG or C3 along the junction in a biopsy within 1 cm of a blister (finds 88%)\n- serum IgG on the roof of salt-split skin (finds 77%, almost never wrong)\nELISA for BP180 NC16A finds 70 to 87% and follows activity; add BP230 if it is negative. About one serum in ten escapes all kits. Histology: split under the epidermis with eosinophils.\nOver 65 with itch for months and no cause: take the biopsy without waiting for a blister.', { updated: 'S2k 2026' }),
    fact('Treatment with doses', ['ub-s2k26', 'ub-joly02', 'ub-joly09', 'ub-blister', 'ub-dupixent'], 'Extent: under 10% of the skin mild, 10 to 30% moderate, over 30% severe.\n- Clobetasol cream over the body, 10 to 40 g a day, tapered over 4 months or more.\n- Doxycycline 200 mg a day, with cream on the worst areas.\n- Prednisone 0.5 mg/kg a day, not 1.\n- Dupilumab 600 mg, then 300 mg every 2 weeks, with a steroid taper (label: adults).\n- Then methotrexate up to 20 mg a week, dapsone, azathioprine, omalizumab.\nNeedle large blisters, keep the roof.', { varies: true, updated: 'Dupilumab June 2025' }),
    fact('What the trials showed', ['ub-joly02', 'ub-joly09', 'ub-blister', 'ub-adept'], '- Extensive disease, clobetasol 40 g a day against prednisone 1 mg/kg: alive at 1 year 76 against 58%, severe complications 29 against 54%.\n- 10 to 30 g a day over 4 months controlled 98% and cut the total steroid by 70%.\n- Doxycycline against prednisolone 0.5 mg/kg: 3 blisters or fewer at 6 weeks 74 against 91%; severe drug events in a year 18 against 36%.\n- Dupilumab against placebo, both with a taper: lasting remission at week 36 18 against 6% (FDA analysis), itch relief 38 against 11%.'),
    fact('Pemphigoid in babies and in pregnancy', ['ub-infbp', 'ub-gest', 'ub-s2k26'], '- Infants: mean start 4.5 months. Tense blisters on hands and feet in all, mouth in 15%. Steroid cream, or prednisolone 0.5 to 1 mg/kg a day. Nearly all are cured; 15% relapse. Mimic: scabies.\n- Gestational pemphigoid: itch and hive-like plaques that begin at the navel in the second or third trimester, blisters later, flare at birth, return in later pregnancies. Early birth in 16 to 34%; 3% of newborns blister for a short time. Other itch of pregnancy: obgyn-master.vercel.app.'),
    fact('Mucous membrane pemphigoid', ['ub-mmp'], 'Mouth (raw, peeling gums), eyes, nose, throat, genitals; it scars. The eye goes blind through bands between lid and eyeball.\n- BP180 in 70%, laminin 332 in 10 to 25%. Of patients with laminin 332, 25 to 30% have a cancer: search.\n- Mouth and skin only: dapsone, methotrexate or doxycycline, steroid rinse.\n- Eye, throat, esophagus, genitals: dapsone plus cyclophosphamide or oral steroid, rituximab. Ophthalmology within days.\nHalf of pure eye disease has negative antibody tests.'),
    fact('Acquired epidermolysis bullosa and bullous lupus', ['ub-eba', 'ub-difrev'], 'Both have antibodies to type VII collagen, so IgG sits on the floor of split skin.\n- EBA: tense blisters over knuckles, elbows, knees after knocks, with scars, milia, lost nails (56%); a pemphigoid look-alike in 27%. Crohn disease in about 25%. Stubborn: steroid, colchicine, dapsone, IVIG, rituximab.\n- Bullous lupus: sudden tense blisters in a patient with lupus, neutrophils, full lupus band. Dapsone works fast. See [[cutaneous-lupus]].\nInherited disease from birth: [[epidermolysis-bullosa]].'),
    fact('Linear IgA disease', ['ub-ligapeds', 'ub-vanco', 'ub-difrev'], '- Children: peak at 4 to 5 years. Tense blisters around older ones, a crown of jewels, on lower belly, thighs, around the mouth. Mouth or eyes involved in 8 to 74% depending on the series.\n- Adults: often a drug, vancomycin first; median 9 days after the start (range 0.5 to 20). It can look like TEN. Stop it.\n- DIF: a line of IgA.\n- Dapsone from 0.5 mg/kg a day, up to 2; G6PD first. Prednisolone 0.5 mg/kg for a short bridge.\n- About 14 months long; 64% of children are free, usually within 2 years.'),
    fact('Dermatitis herpetiformis', ['ub-dh21', 'ub-difrev'], 'Celiac disease of the skin. Fierce burning itch, grouped papules and tiny blisters, scratched off before you see them, on elbows, knees, buttocks, scalp. Mean age 50, but children get it (about 4%).\n- DIF beside a lesion: IgA grains in the papillae, missed in 5%.\n- Blood: tissue transglutaminase IgA (up to 86%). HLA-DQ2 or DQ8 in nearly all.\n- Three in four have flat villi, most without gut trouble. Skin DIF proves it; no bowel biopsy needed.\n- Check iron, thyroid, family. Bowel lymphoma risk is highest in the first 5 years.'),
    fact('Dapsone and gluten', ['ub-dh21', 'ub-dapsone'], '- Gluten-free for life: treats gut and skin, but relief takes weeks to months and full clearing about 2 years.\n- Dapsone: relief within days. Adults 25 to 50 mg a day, up to 100; children 0.5 mg/kg.\n- G6PD first. Nearly everyone loses 1 to 2 g/dL of hemoglobin. Blood count weekly for a month, monthly for 6, then every 6 months.\n- Blue-gray lips with a low oximeter: methemoglobin. Fever and sore throat in the first months: agranulocytosis.\n- Dapsone does nothing for the gut. Kelp, iodine and NSAIDs (indomethacin) can flare the skin.'),
  ],
  traps: [
    'Permethrin, antihistamine and creams for a year of itch in an 80-year-old, without one biopsy.',
    'Prednisone 1 mg/kg by reflex. In the trial it cost lives.',
    'Stopping at "linear IgG": without split skin you miss the floor, and with it laminin 332 and cancer.',
    'Biopsy of a scratched papule in dermatitis herpetiformis. Take normal-looking skin beside it.',
    'Starting the gluten-free diet before drawing celiac blood tests.',
    'Dapsone without G6PD.',
  ],
};
const Q4: Question[] = [
  Q(BP, 1, 2, ['ub-meijer', 'ub-msdbp', 'ub-dpp4'], 'An 82-year-old man with dark brown skin has itched for 9 months. Permethrin twice and moisturizers failed. He has scratch marks and a few purple-brown, hive-like plaques, no blisters. He takes linagliptin. What is the best next step?', ['Third permethrin course for the home', 'Patch testing', 'Biopsy for immunofluorescence', 'Gabapentin and review in 3 months', 'Prednisone 60 mg a day'], 'Long itch in old age with plaques and a gliptin is pemphigoid until proved otherwise, and one in five never blisters. Direct immunofluorescence finds 88%. On dark skin the plaques look purple-brown, not red. Prednisone before the biopsy hides the answer.'),
  Q(BP, 2, 0, ['ub-joly02', 'ub-joly09'], 'A frail 86-year-old in a nursing home has tense blisters over 35% of the skin. Staff can apply cream twice a day. Which start gives the best survival?', ['Clobetasol cream all over', 'Prednisone 1 mg/kg by mouth a day', 'Azathioprine alone', 'Hydrocortisone 1% cream', 'Rituximab 1 g twice'], 'In extensive disease, clobetasol 40 g a day kept 76% alive at a year against 58% on prednisone 1 mg/kg, with fewer severe complications. Hydrocortisone is far too weak, azathioprine is slow and only an add-on, and rituximab is for refractory disease.'),
  Q(BP, 3, 4, ['ub-eba', 'ub-difrev'], 'A 39-year-old woman with brown skin and Crohn disease gets tense blisters over knuckles and knees after knocks, healing with scars and milia. IgG is linear at the junction and lies on the floor of split skin. Which target?', ['BP180', 'Desmoglein 1', 'Epidermal transglutaminase', 'BP230', 'Type VII collagen'], 'Trauma sites, scars, milia, Crohn disease and floor binding are acquired epidermolysis bullosa, with IgG against type VII collagen. BP180 and BP230 stay on the roof. Desmoglein antibodies lie between cells, and transglutaminase IgA is granular.'),
  Q(BP, 4, 1, ['ub-ligapeds'], 'A well 4-year-old boy with light brown skin has tense blisters arranged in rings around older crusts on lower belly and thighs. Bacterial cultures are negative. What will immunofluorescence show?', ['IgG between the cells', 'A line of IgA at the junction', 'IgA grains in the papillae', 'A granular band of all classes', 'No deposits'], 'Blisters around blisters in a preschool child are linear IgA disease. Granular IgA in the papillae is dermatitis herpetiformis, with grouped scratched papules rather than large blisters. IgG between cells is pemphigus, and no deposits would fit bullous impetigo, but cultures and pattern speak against it.'),
  Q(BP, 5, 3, ['ub-dh21', 'ub-dapsone'], 'A 28-year-old with dermatitis herpetiformis starts dapsone and a gluten-free diet. After 4 days the itch is gone and she asks to drop the diet. What do you say?', ['Yes, dapsone alone is enough', 'Yes, if her gut is quiet', 'Stop dapsone today instead', 'No, the bowel needs it', 'Diet for 6 months only'], 'Dapsone quiets the skin within days but does nothing for the villi, iron or lymphoma risk. The diet takes months to act and about 2 years to clear the skin, and is for life. Stopping dapsone now would bring the itch back within days.'),
  Q(BP, 6, 2, ['ub-vanco', 'ub-difrev'], 'Ten days after starting vancomycin a 66-year-old has tense blisters and a target-like rash on trunk and arms. DIF shows a line of IgA. Best move?', ['Continue vancomycin with cetirizine', 'IVIG for TEN', 'Change the antibiotic', 'Lifelong dapsone', 'Gluten-free diet'], 'Vancomycin is the leading cause of drug-induced linear IgA disease, at a median of 9 days. Changing the antibiotic is the treatment, with a short course of dapsone or steroid if needed. It can copy TEN, but the IgA line separates them. Gluten has no role here.'),
  Q(BP, 7, 1, ['ub-mmp'], 'A 70-year-old has raw gums, hoarseness and scarring conjunctivitis. Serum IgG binds the floor of split skin and recognizes laminin 332. What does this result add?', ['It rules out eye damage', 'A search for cancer', 'It proves celiac disease', 'Dapsone is forbidden', 'It predicts mild disease'], 'A quarter to nearly a third of patients with laminin 332 antibodies have a cancer, so look for one. Eye and throat disease count as severe and need ophthalmology and combined treatment now. Dapsone remains a base drug if G6PD is normal.'),
];
const F4 = FC(BP, [
  ['Bullous pemphigoid: targets and split-skin side', 'BP180 (NC16A) and BP230; roof.'],
  ['Share of pemphigoid without blisters', 'About 22%: itch, plaques, scratch marks only.'],
  ['Two-of-three rule for pemphigoid', 'Itch or skin blisters; linear IgG or C3 on DIF; serum IgG on the roof of split skin.'],
  ['Gliptins and pemphigoid', 'Odds ratios about 1.6 to 1.8; stop and change.'],
  ['Clobetasol against prednisone 1 mg/kg in extensive pemphigoid', 'Alive at 1 year 76 against 58%.'],
  ['BLISTER trial', 'Doxycycline controls fewer (74 against 91% at 6 weeks), harms half as many (18 against 36%).'],
  ['Floor of split skin: three targets', 'Type VII collagen, laminin 332, p200.'],
  ['Linear IgA disease in children: age, look, drug', '4 to 5 years; crown of jewels; dapsone after G6PD.'],
  ['Dermatitis herpetiformis: DIF and target', 'IgA grains in the papillae; epidermal transglutaminase.'],
  ['Dapsone: blood count schedule', 'Weekly for 1 month, monthly for 6 months, then every 6 months; expect a fall of 1 to 2 g/dL.'],
]);
const C4 = spreadAll([
  { id: `case-${BP}-1`, topic: BP, title: 'Crown of jewels', setting: 'Pediatric dermatology', takeaway: 'Rings of tense blisters in a preschooler: DIF, G6PD, dapsone. Most are free of it within 2 years.', src: ['ub-ligapeds', 'ub-dapsone', 'ub-fddif'],
    steps: [
      { prompt: 'Zuri, 4, 16 kg, dark brown skin. Three weeks of itchy blisters on lower belly, inner thighs and around the mouth, new ones ringing old crusts. Two antibiotics did not help. She is well.', data: [{ label: 'Blisters', value: 'tense, 5 to 12 mm, in rings' }, { label: 'Nikolsky', value: 'negative' }, { label: 'Cultures', value: 'negative' }], choices: [
        { text: 'Bullous impetigo', feedback: 'Floppy blisters, fewer, and gone with antibiotics.' },
        { text: 'Linear IgA disease', correct: true, feedback: 'Tense, ringed, lower trunk, preschool age.' },
        { text: 'Epidermolysis bullosa', feedback: 'It starts at birth or in infancy at sites of friction.' }] },
      { prompt: 'How do you prove it?', choices: [
        { text: 'Punch beside a blister for DIF', correct: true, feedback: 'Within 1 cm of a new blister, in Michel medium or saline. A line of IgA appears.' },
        { text: 'Total IgA and IgG levels in serum', feedback: 'It is usually normal and proves nothing.' },
        { text: 'Trial of prednisolone', feedback: 'Many rashes improve; none is named that way.' }] },
      { prompt: 'Before dapsone?', choices: [
        { text: 'G6PD and a blood count', correct: true, feedback: 'Both normal: hemoglobin 12.1 g/dL.' },
        { text: 'Bowel biopsy', feedback: 'Linear IgA disease is not celiac disease.' },
        { text: 'Eye pressure', feedback: 'Look at the eyes for inflammation, but pressure is not the point.' }] },
      { prompt: 'Starting dose?', choices: [
        { text: '8 mg a day', correct: true, feedback: '0.5 mg/kg. Raise step by step, at most 2 mg/kg a day.' },
        { text: '50 mg a day', feedback: 'The adult dose, 3 mg/kg for her.' },
        { text: '2 mg/kg twice daily', feedback: 'Double the ceiling.' }] },
      { prompt: 'Week 3, 16 mg a day: skin clear. The oximeter reads 90%, she runs around, lips slightly gray.', data: [{ label: 'SpO2', value: '90%', flag: 'low' }, { label: 'Hemoglobin', value: '10.9 g/dL', flag: 'low' }, { label: 'Lungs', value: 'clear' }], choices: [
        { text: 'Chest film and antibiotics for a silent pneumonia', feedback: 'Clear lungs and no cough.' },
        { text: 'Co-oximetry, and hold dapsone', correct: true, feedback: 'The usual oximeter misreads methemoglobin. She has no distress, so holding the drug is enough.' },
        { text: 'Oxygen until it reads 100%', feedback: 'The reading will not change with oxygen.' }] },
      { prompt: 'Her parents ask how long this lasts.', choices: [
        { text: 'For life', feedback: 'Not in most children.' },
        { text: 'About 1 to 2 years', correct: true, feedback: 'Mean 14 months; 64% are free, usually within 2 years. Eye check while it is active.' },
        { text: 'Two weeks more', feedback: 'It needs months of control.' }] },
    ] },
  { id: `case-${BP}-2`, topic: BP, title: 'A year of itch', setting: 'Nursing home visit', takeaway: 'Old, itchy, new pill: biopsy early. Then choose the treatment the person can live with.', src: ['ub-meijer', 'ub-dpp4', 'ub-joly02', 'ub-blister', 'ub-dupixent', 'ub-s2k26'],
    steps: [
      { prompt: 'Mr. Okoye, 84, 70 kg, very dark skin, stroke 3 years ago, diabetes. A year of itch. Today 20 tense blisters on thighs and belly over purple-brown plaques. Pills: metformin, sitagliptin, aspirin.', data: [{ label: 'Skin involved', value: '20%', flag: 'high' }, { label: 'Mouth', value: 'normal' }, { label: 'HbA1c', value: '8.4%', flag: 'high' }], choices: [
        { text: 'Biopsy for DIF, serum for BP180', correct: true, feedback: 'Linear IgG and C3; BP180 140 U/mL.' },
        { text: 'Scabies treatment for the whole home', feedback: 'No burrows, and tense blisters point elsewhere. Scrape once and move on.' },
        { text: 'Zoster antiviral', feedback: 'Both sides, no dermatome, a year long.' }] },
      { prompt: 'Which pill do you change?', choices: [
        { text: 'Aspirin', feedback: 'He needs it after the stroke.' },
        { text: 'Sitagliptin', correct: true, feedback: 'Odds of pemphigoid 1.7 times higher. Replace it with another class.' },
        { text: 'None, a year is too late', feedback: 'Stopping still helps control.' }] },
      { prompt: 'Nobody can cream his whole body every day. What do you start?', choices: [
        { text: 'Prednisone 70 mg a day with a proton pump inhibitor', feedback: '1 mg/kg: the arm with more deaths, and a sugar crisis.' },
        { text: 'Doxycycline, clobetasol on the worst areas', correct: true, feedback: '200 mg a day. Fewer controlled at 6 weeks than with prednisolone, but half the severe harm over a year.' },
        { text: 'Cetirizine and emollient', feedback: 'It does not stop the antibody.' }] },
      { prompt: 'Week 6: still 15 blisters and no sleep.', choices: [
        { text: 'Dupilumab plus prednisone 35 mg, tapering', correct: true, feedback: '600 mg, then 300 mg every 2 weeks: on label since June 2025. Prednisone 0.5 mg/kg for a short bridge, with a glucose plan.' },
        { text: 'Prednisone 105 mg a day', feedback: 'More dose, more death.' },
        { text: 'Rituximab tomorrow, and stop everything else', feedback: 'Later, if the rest fails.' }] },
      { prompt: 'Large blisters on the heels?', choices: [
        { text: 'Cut the roofs off and leave open', feedback: 'Raw skin hurts and gets infected.' },
        { text: 'Needle, leave the roof, offload', correct: true, feedback: 'The roof is the best dressing he has.' },
        { text: 'Leave them alone until they burst', feedback: 'Under pressure they spread.' }] },
    ] },
]);

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [T1, T2, T3, T4],
  questions: [...Q1, ...Q2, ...Q3, ...Q4],
  flashcards: [...F1, ...F2, ...F3, ...F4],
  cases: [...C1, ...C2, ...C3, ...C4],
  notConfirmed: NOT_CONFIRMED,
};
