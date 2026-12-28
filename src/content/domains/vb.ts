import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in derm-work/verified-vb.md. Rules from copyrighted guidance are restated in our own words and cited. */
const SOURCES: Source[] = [
  { id: 'vb-aap19', label: 'Management of infantile hemangiomas: guideline from the AAP. Practice guidelines, Am Fam Physician 2019', year: 2019, url: 'https://www.aafp.org/pubs/afp/issues/2019/0801/p186.html', note: 'AAFP summary of the AAP 2019 guideline' },
  { id: 'vb-aapnews', label: 'AAP HealthyChildren: Preventing problems from baby birthmark', year: 2019, url: 'https://www.healthychildren.org/English/news/Pages/Preventing-Problems-From-Baby-Birthmark.aspx' },
  { id: 'vb-hemangeol', label: 'FDA label: Hemangeol (propranolol hydrochloride) oral solution, 08/2026', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/205410Orig1s007lbl.pdf' },
  { id: 'vb-ema', label: 'EMA product information: Hemangiol (propranolol) oral solution', year: 2025, url: 'https://www.ema.europa.eu/documents/product-information/hemangiol-epar-product-information_sl-0.pdf' },
  { id: 'vb-generic', label: 'DailyMed: Propranolol hydrochloride oral solution, 20 and 40 mg per 5 mL', year: 2025, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8fe0a04c-bf5b-4ba0-9df6-58c27f24b52e' },
  { id: 'vb-issva', label: 'ISSVA classification of vascular anomalies and glossary, 2025', year: 2025, url: 'https://www.issva.org/UserFiles/file/ISSVAClassificationSchemaandGlossary_combined_v1.pdf' },
  { id: 'vb-tollefson', label: 'Tollefson MM, Frieden IJ. Early growth of infantile hemangiomas: what parents’ photographs tell us. Pediatrics 2012', year: 2012, url: 'https://pubmed.ncbi.nlm.nih.gov/22826568/', note: 'abstract; 30 infants' },
  { id: 'vb-chang', label: 'Chang LC and others. Growth characteristics of infantile hemangiomas: implications for management. Pediatrics 2008', year: 2008, url: 'https://doi.org/10.1542/peds.2007-2767', note: 'abstract' },
  { id: 'vb-baselga', label: 'Baselga E and others. Risk factors for degree and type of sequelae after involution of untreated hemangiomas of infancy. JAMA Dermatol 2016', year: 2016, url: 'https://doi.org/10.1001/jamadermatol.2016.2905', note: 'abstract' },
  { id: 'vb-haggstrom', label: 'Haggstrom AN and others. Prospective study of infantile hemangiomas: clinical characteristics predicting complications and treatment. Pediatrics 2006', year: 2006, url: 'https://doi.org/10.1542/peds.2006-0413', note: 'abstract' },
  { id: 'vb-tone', label: 'Early infantile hemangioma diagnosis is key in skin of color. Cutis and Federal Practitioner 2025', year: 2025, url: 'https://mdedge.com/content/early-infantile-hemangioma-diagnosis-key-skin-color' },
  { id: 'vb-phace', label: 'Consensus-derived diagnosis and care recommendations for PHACE syndrome. J Pediatr 2016', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6599593/' },
  { id: 'vb-lumbar', label: 'Delphi consensus on diagnostic criteria for LUMBAR syndrome, 2024', year: 2024, url: 'https://pure.psu.edu/en/publications/delphi-consensus-on-diagnostic-criteria-for-lumbar-syndrome/', note: 'abstract' },
  { id: 'vb-beard', label: 'Infantile hemangioma: clinical review, including airway disease. Pediatric Health Med Ther 2018', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5774589' },
  { id: 'vb-horii', label: 'Horii KA and others. Prospective study of the frequency of hepatic hemangiomas in infants with multiple cutaneous infantile hemangiomas. Pediatr Dermatol 2011', year: 2011, url: 'https://doi.org/10.1111/j.1525-1470.2011.01420.x', note: 'abstract' },
  { id: 'vb-liver', label: 'Hepatic hemangiomas in infants screened for skin hemangiomas: multicenter cohort. Br J Dermatol 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8432140' },
  { id: 'vb-thyroid', label: 'Consumptive hypothyroidism from liver hemangiomas: report and review. Clin Case Rep 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5457989', note: 'case report with review' },
  { id: 'vb-timolol', label: 'Topical timolol against placebo in early infantile hemangioma: randomized trial. JAMA Dermatol 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8027942' },
  { id: 'vb-atenolol', label: 'Ji Y and others. Oral atenolol against propranolol for infantile hemangioma: randomized trial. JAMA Otolaryngol Head Neck Surg 2021', year: 2021, url: 'https://pubmed.ncbi.nlm.nih.gov/33856430/', note: 'abstract' },
  { id: 'vb-nadolol', label: 'Pope E and others. Oral nadolol against propranolol for infantile hemangioma: noninferiority trial. JAMA Pediatr 2022', year: 2022, url: 'https://doi.org/10.1001/jamapediatrics.2021.4565', note: 'abstract' },
  { id: 'vb-dosing', label: 'Propranolol for infantile hemangioma: comparison of US, UK and European guidance. JAAD Int 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8361929' },
  { id: 'vb-monitor', label: 'Infantile hemangiomas: outpatient start of propranolol. Am Fam Physician 2016', year: 2016, url: 'https://www.aafp.org/afp/2016/0315/p526' },
  { id: 'vb-rebound', label: 'Shah SD and others. Rebound growth of infantile hemangiomas after propranolol therapy. Pediatrics 2016', year: 2016, url: 'https://doi.org/10.1542/peds.2015-1754', note: 'abstract' },
  { id: 'vb-ulcer', label: 'Chamlin SL and others. Multicenter prospective study of ulcerated hemangiomas. J Pediatr 2007', year: 2007, url: 'https://pubmed.ncbi.nlm.nih.gov/18035154/', note: 'abstract' },
  { id: 'vb-ulcertx', label: 'Ulcerated infantile hemangiomas: clinical features and response to treatment. JAMA Dermatol 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8014192' },
  { id: 'vb-rich', label: 'Congenital hemangiomas: review for the head and neck pathologist. Head Neck Pathol 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8010067' },
  { id: 'vb-birth24', label: 'Newborn skin: part II. Birthmarks. Am Fam Physician 2024', year: 2024, url: 'https://www.aafp.org/pubs/afp/issues/2024/0300/newborn-skin-birthmarks.html' },
  { id: 'vb-birth08', label: 'Newborn skin: part II. Birthmarks. Am Fam Physician 2008', year: 2008, url: 'https://www.aafp.org/pubs/afp/issues/2008/0101/p56.html' },
  { id: 'vb-simplex', label: 'DermNet: Naevus simplex', year: 2024, url: 'https://dermnetnz.org/topics/naevus-simplex' },
  { id: 'vb-gnaq', label: 'Shirley MD and others. Sturge-Weber syndrome and port-wine stains caused by somatic mutation in GNAQ. N Engl J Med 2013', year: 2013, url: 'https://pubmed.ncbi.nlm.nih.gov/23656586/', note: 'abstract' },
  { id: 'vb-pwb', label: 'Sabeti S and others. Consensus statement for the management and treatment of port-wine birthmarks in Sturge-Weber syndrome. JAMA Dermatol 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8547264/' },
  { id: 'vb-sws', label: 'Consensus statement for the management and treatment of Sturge-Weber syndrome. Pediatr Neurol 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9107097' },
  { id: 'vb-waelchli', label: 'Waelchli R and others. New vascular classification of port-wine stains: improving prediction of Sturge-Weber risk. Br J Dermatol 2014', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4284033' },
  { id: 'vb-presym', label: 'Retrospective analysis of presymptomatic treatment in Sturge-Weber syndrome. Ann Child Neurol Soc 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11090403' },
  { id: 'vb-pdl', label: 'Pulsed dye laser for port-wine stains started in the first year of life: 197 infants. JAMA Dermatol 2019', year: 2019, url: 'https://doi.org/10.1001/jamadermatol.2018.5249', note: 'corrected abstract' },
  { id: 'vb-cmavm', label: 'GeneReviews: Capillary malformation-arteriovenous malformation syndrome', year: 2024, url: 'https://www.ncbi.nlm.nih.gov/books/NBK52764/' },
  { id: 'vb-kts', label: 'Klippel-Trenaunay and Parkes Weber syndromes: review. Children 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10453504/' },
  { id: 'vb-alpelisib', label: 'FDA label: Vijoice (alpelisib), 07/2025', year: 2025, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/215039s003%2C218466s001lbl.pdf' },
  { id: 'vb-ddimer', label: 'Coagulation in venous malformations of children: review. Children 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8074292' },
  { id: 'vb-vm', label: 'Venous malformations: diagnosis and treatment. Front Surg 2025', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12106367' },
  { id: 'vb-lm', label: 'Sclerotherapy and surgery for head and neck lymphatic malformations in children: meta-analysis. Eur Arch Otorhinolaryngol 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11393230' },
  { id: 'vb-qtorin', label: 'Company release: FDA accepts the application for topical rapamycin 3.9% gel, October 28, 2026', year: 2026, url: 'https://finviz.com/news/409863/palvella-announces-fda-acceptance-and-priority-review-of-qtorin-rapamycin-nda-february-28-2027-pdufa-target-action-date-set', note: 'company press release, not a peer-reviewed paper' },
  { id: 'vb-sirolimus', label: 'Adams DM and others. Efficacy and safety of sirolimus in the treatment of complicated vascular anomalies. Pediatrics 2016', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4732362/' },
  { id: 'vb-avm', label: 'Arteriovenous malformations in children: review with the Schobinger stages. Children 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11119901/' },
  { id: 'vb-trametinib', label: 'Trametinib for early-stage arteriovenous malformations: single-arm trial', year: 2025, url: 'https://www.em-consulte.com/article/1769683/', note: 'abstract' },
  { id: 'vb-khe', label: 'Ji Y and others. Sirolimus plus prednisolone against sirolimus alone in kaposiform hemangioendothelioma with Kasabach-Merritt phenomenon. Blood 2022', year: 2022, url: 'https://pubmed.ncbi.nlm.nih.gov/35030255/', note: 'abstract' },
  { id: 'vb-khe12', label: 'Croteau SE and others. Kaposiform hemangioendothelioma: atypical features and risks of Kasabach-Merritt phenomenon in 107 referrals. J Pediatr 2013', year: 2013, url: 'https://pubmed.ncbi.nlm.nih.gov/22871490/', note: 'abstract' },
  { id: 'vb-kmp', label: 'Kasabach-Merritt phenomenon: classic presentation and management options. Clin Med Insights Blood Disord 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5428202' },
  { id: 'vb-masto23', label: 'Cutaneous mastocytosis in childhood (in German). Dermatologie 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10169881' },
  { id: 'vb-masto21', label: 'Pediatric mastocytosis: recognition and management. Int J Mol Sci 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7961542' },
  { id: 'vb-darier', label: 'Pediatric mastocytosis: Darier sign and tryptase. Mediterr J Hematol Infect Dis 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8577558' },
  { id: 'vb-nsaid', label: 'Tolerance of NSAIDs in children with mastocytosis. Clin Transl Allergy 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8967266' },
  { id: 'vb-nsaidad', label: 'Drug hypersensitivity in adults with mastocytosis. Front Allergy 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9760711' },
  { id: 'vb-ayvakit', label: 'DailyMed: Ayvakit (avapritinib), 10/2026', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=645c887c-8cd4-4623-8da9-ac223d71a8b9' },
  { id: 'vb-epi', label: "Phoenix Children's: Anaphylaxis clinical pathway, 2025", year: 2025, url: 'https://phoenixchildrens.org/sites/default/files/2025-11/anaphylaxis-clinical-pathway.pdf' },
  { id: 'vb-pilo', label: 'Pilomatricoma in 165 children. Arch Craniofac Surg 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7644346' },
  { id: 'vb-dermoid', label: 'Dermoid cysts of the scalp and forehead: which reach the skull. Plast Reconstr Surg 2020', year: 2020, url: 'https://doi.org/10.1097/PRS.0000000000006655', note: 'abstract' },
  { id: 'vb-dermoid23', label: 'Craniofacial dermoid cysts in children: imaging and surgery. J Craniofac Surg 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10597412' },
  { id: 'vb-jxg', label: 'StatPearls: Juvenile xanthogranuloma', year: 2024, url: 'https://statpearls.com/point-of-care/31438' },
  { id: 'vb-jxgnf', label: 'Juvenile xanthogranulomas and cancer risk in neurofibromatosis type 1: matched study, 2017', year: 2017, url: 'https://pubmed.ncbi.nlm.nih.gov/28189268', note: 'abstract' },
  { id: 'vb-pg91', label: 'Patrice SJ and others. Pyogenic granuloma (lobular capillary hemangioma): 178 children. Pediatr Dermatol 1991', year: 1991, url: 'https://pubmed.ncbi.nlm.nih.gov/1792196/', note: 'abstract' },
  { id: 'vb-pgpool', label: 'Pyogenic granuloma: pooled recurrence after surgery, 1162 lesions. J Plast Reconstr Aesthet Surg 2011', year: 2011, url: 'https://doi.org/10.1016/j.bjps.2010.12.021', note: 'abstract' },
  { id: 'vb-pgtim', label: 'Timolol 0.5% against placebo for pyogenic granuloma. J Cosmet Dermatol 2021', year: 2021, url: 'https://doi.org/10.1111/jocd.13800', note: 'abstract; 20 patients' },
  { id: 'vb-spitz', label: 'Spitz tumors in 595 patients under 20 years, Boston. Br J Dermatol 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6531374' },
  { id: 'vb-ids', label: 'Lallas A and others. Update on dermoscopy of Spitz/Reed naevi and management guidelines by the International Dermoscopy Society. Br J Dermatol 2017', year: 2017, url: 'https://doi.org/10.1111/bjd.15339', note: 'abstract' },
  { id: 'vb-idf', label: 'Infantile digital fibroma: case and review, 2018', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5950536/' },
  { id: 'vb-myofib', label: 'Infantile myofibromatosis: diagnosis and surveillance. Fam Cancer 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8484085' },
  { id: 'vb-ctn', label: 'DermNet: Connective tissue naevi', year: 2024, url: 'https://dermnetnz.org/topics/connective-tissue-naevi' },
  { id: 'vb-lch', label: 'Simko SJ and others. Differentiating skin-limited and multisystem Langerhans cell histiocytosis. J Pediatr 2014', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4254414' },
  { id: 'vb-lchcs', label: 'Congenital self-healing Langerhans cell histiocytosis: case and review. JAAD Case Rep 2025', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12547769', note: 'case report with review' },
  { id: 'vb-stm', label: 'Soft tissue masses: evaluation and treatment. Am Fam Physician 2022', year: 2022, url: 'https://www.aafp.org/pubs/afp/issues/2022/0600/p602.html' },
  { id: 'vb-sarcoma', label: 'Clinical presentation of childhood soft tissue sarcomas: systematic review, 2462 children, 2024', year: 2024, url: 'https://www.cclg.org.uk/sites/default/files/2025-07/clinical-presentation-soft-tissue-sarcomas-children-systematic-review-2024.pdf' },
  { id: 'vb-rms', label: 'MSD Manual Professional: Rhabdomyosarcoma', year: 2025, url: 'https://www.msdmanuals.com/professional/pediatrics/pediatric-cancers/rhabdomyosarcoma' },
  { id: 'vb-neurobl', label: 'MSD Manual Professional: Neuroblastoma', year: 2025, url: 'https://www.msdmanuals.com/professional/oncology/pediatric-cancers/neuroblastoma' },
  { id: 'vb-neck', label: 'Head and neck masses in children. Am Fam Physician 2026', year: 2026, url: 'https://www.aafp.org/afp/2026/1200/head-neck-masses-children' },
  { id: 'vb-scabies', label: 'MSD Manual Professional: Scabies', year: 2025, url: 'https://www.msdmanuals.com/professional/dermatologic-disorders/parasitic-skin-infections/scabies' },
  { id: 'vb-keloid', label: 'Management of keloids and hypertrophic scars. Am Fam Physician 2009', year: 2009, url: 'https://www.aafp.org/pubs/afp/issues/2009/0801/p253' },
  { id: 'vb-hht', label: 'Hereditary hemorrhagic telangiectasia: diagnosis and management. Am Fam Physician 2010', year: 2010, url: 'https://aafp.org/pubs/afp/issues/2010/1001/p785.pdf' },
  { id: 'vb-at', label: 'MSD Manual Professional: Ataxia-telangiectasia', year: 2025, url: 'https://www.msdmanuals.com/professional/immunology-allergic-disorders/immunodeficiency-disorders/ataxia-telangiectasia' },
  { id: 'vb-maffucci', label: 'MedlinePlus Genetics: Maffucci syndrome', year: 2024, url: 'https://medlineplus.gov/genetics/condition/maffucci-syndrome' },
  { id: 'vb-brbn', label: 'Blue rubber bleb nevus syndrome: case and review. BMJ Case Rep 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6936403', note: 'case report with review' },
];

const Q = (topic: string, n: number, answer: number, src: string[], stem: string, choices: string[], why: string): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src });
const FC = (topic: string, rows: [string, string][]): Flashcard[] => rows.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
const fact = (title: string, src: string[], body: string, extra: Partial<Fact> = {}): Fact => ({ title, body, src, ...extra });
/** Rotates the choices so that the right one has no fixed place. */
const spread = (c: CaseFile, n: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const k = (i * 2 + n) % s.choices.length; return { ...s, choices: [...s.choices.slice(k), ...s.choices.slice(0, k)] }; }) });
const spreadAll = (list: CaseFile[]) => list.map(spread);

/* ─────────────────────────── 1. hemangioma ─────────────────────────── */
const IH = 'hemangioma';
const T1: Topic = {
  id: IH, name: 'Infantile hemangioma', short: 'Hemangioma', pillar: 'children', hue: 350, icon: 'Heart',
  oneLiner: 'A benign tumor that is nearly invisible at birth, does its damage before month 5, and responds to a beta-blocker: the first visit belongs in week 4.',
  bigIdeas: [
    'Growth is fastest between 5.5 and 7.5 weeks and 80% of the size is reached by 3 months, while the average first specialist visit is at 5 months. Refer early.',
    'Site and size set the risk, not the look: eye, lip, nose, ear, beard area, folds, large face, large lower back, five or more.',
    'Propranolol 2 to 3 mg/kg/day works in most infants, and low glucose from a missed feed is the danger to teach every parent.',
    'Large or segmental on the head means PHACE until the scans say otherwise; on the lower body it means LUMBAR.',
    'Involution is not disappearance: more than half of untreated hemangiomas leave vessels, loose skin or fatty tissue.',
    'On dark skin a superficial hemangioma looks dark red to violet and a deep one may show no color at all: use touch, warmth and the history of growth.',
  ],
  tools: ['hemangioma-growth', 'ih-risk', 'propranolol-planner'],
  facts: [
    fact('Words you need', ['vb-issva', 'vb-tollefson'], '- Vascular tumor: cells multiply, so it grows out of step with the child.\n- Infantile hemangioma (IH): the commonest one; its vessels carry the marker GLUT1, which no malformation has.\n- Precursor: what is there at birth, a pale patch, a few fine vessels or a bruise-like spot. 65% had one in a photograph study of 30 infants.\n- Proliferation, plateau, involution: growth, rest, shrinking.\n- Localized: grows from one point. Segmental: covers a territory like a map. Multifocal: many small ones.\n- Congenital hemangioma: a different tumor, full size at birth, GLUT1 negative.'),
    fact('How it looks on each skin tone', ['vb-tone', 'vb-aap19'], '- Superficial: bright red, lobed plaque like a strawberry on light skin; dark red to violet papule or plaque on brown and black skin.\n- Deep: a warm, rubbery lump under normal skin, blue on light skin, often skin-colored on dark skin.\n- Mixed: both.\nBlack infants admitted with a hemangioma in the US were 1.8 years old on average at the first admission, White infants 1.0 year. Press, feel for warmth, and ask for photographs from week 1.'),
    fact('Who gets one', ['vb-tone', 'vb-birth08', 'vb-aapnews'], '- 4 to 5% of US infants.\n- More often girls, preterm babies and birth weight under 1000 g.\n- Most sit on the head or neck.\nA bright mark that is already full size on day 1 is not an infantile hemangioma: see [[vascular-malformations]].'),
    fact('The growth clock', ['vb-tollefson', 'vb-chang', 'vb-aapnews'], '- Weeks 0 to 4: precursor, small change.\n- Weeks 5.5 to 7.5: fastest growth.\n- Month 3: 80% of final size on average.\n- Month 5: most growth is over. Deep ones start and stop later.\nThe usual first specialist visit is at 5 months, when the stretching is done. A high-risk site should be seen by 1 month of age.'),
    fact('What is left behind', ['vb-baselga'], 'Untreated hemangiomas finish shrinking at a mean of 3.5 years. Of 184 followed, 54.9% left a lasting change: fine vessels in 84%, fatty tissue in 47%, thin loose skin in 33%. A steep, step-like border raises the odds 3.4 times. "It will go away" is half true; say what stays.'),
    fact('High-risk list (AAP 2019)', ['vb-aap19', 'vb-haggstrom', 'vb-beard'], '- Function: around the eye (vision), lip and mouth (feeding), beard area (airway; over 60% have a second one below the vocal cords).\n- Ulcers: lip, neck, axilla, diaper area.\n- Scar or lost shape: nose tip, ear, over 2 cm on face or scalp, breast area of a girl, over 2 cm or over 2 mm thick on neck, trunk or limb.\n- Hidden disease: segmental or over 5 cm on face or scalp (PHACE), over 5 cm on the lower back or perineum (LUMBAR), 5 or more anywhere (liver).\nSegmental hemangiomas have 11 times the complications of localized ones.'),
    fact('PHACE', ['vb-phace'], 'Posterior fossa defects, Hemangioma, Arterial anomalies, Cardiac and aortic defects, Eye anomalies.\n- Definite: head or scalp hemangioma over 5 cm plus 1 major or 2 minor criteria. Possible: plus 1 minor.\n- 31% of infants with a facial hemangioma of 22 cm² or more met criteria.\n- Tests: MRI and MRA of head, neck and aortic arch, echocardiogram, eye exam.\n- Propranolol only after the vessels are seen, unless life or sight is at stake: 3 doses a day, slower steps, lowest working dose.'),
    fact('LUMBAR (also called PELVIS or SACRAL)', ['vb-lumbar', 'vb-aap19'], 'A segmental or patterned hemangioma of the lower body plus defects under it: Lower-body hemangioma, Urogenital defects and ulcers, Myelopathy (tethered cord), Bony defects, Anorectal and Arterial defects, Renal defects. Image spine, kidneys and bladder. The Delphi group published criteria in 2024.', { updated: 'Criteria 2024' }),
    fact('Five on the skin, look at the liver', ['vb-horii', 'vb-liver', 'vb-thyroid'], 'In a US study 24 of 151 infants (16%) with 5 or more had liver hemangiomas and none with fewer did. In a later cohort a third of the infants with liver lesions had fewer than 5 on the skin, and under 1% needed treatment for heart failure or thyroid failure.\n- 5 or more: one liver ultrasound.\n- Many or diffuse liver lesions: TSH and free T4 at once. The tumor makes type 3 deiodinase, which breaks down thyroid hormone (consumptive hypothyroidism). Treat with propranolol plus levothyroxine.', { varies: true }),
    fact('Propranolol: who, how much, how long', ['vb-hemangeol', 'vb-aap19', 'vb-dosing'], '- Label (08/2026): start at 5 weeks to 5 months corrected age. 0.6 mg/kg twice daily in week 1 (0.15 mL/kg), 1.1 in week 2 (0.3 mL/kg), then 1.7 mg/kg twice daily (0.4 mL/kg), 9 hours apart, for 6 months.\n- AAP: 2 to 3 mg/kg/day, for at least 6 months, often to 12 months of age.\n- UK: start at 1 mg/kg/day in 3 doses, target 2, to 12 months.\nAt 3.4 mg/kg/day 61 of 101 infants (60%) were clear or nearly clear at week 24, against 2 of 55 (4%) on placebo.', { varies: true, updated: 'Label 2026' }),
    fact('Salt, base and three bottles', ['vb-ema', 'vb-hemangeol', 'vb-generic'], 'Hemangeol holds 4.28 mg of propranolol hydrochloride per mL, which is 3.75 mg of base. So the trial dose "3 mg/kg/day" (base) and the label dose "3.4 mg/kg/day" (salt) are the same. Generic solutions hold 4 or 8 mg of the salt per mL. Write mg, mL and mg per mL on every prescription: a switch from 4 to 8 mg/mL doubles the dose.'),
    fact('Before and during treatment', ['vb-hemangeol', 'vb-monitor', 'vb-dosing'], '- Do not start: corrected age under 5 weeks, under 2 kg, asthma or past bronchospasm, heart rate under 80, systolic pressure under 50 mmHg, heart block above first degree, decompensated heart failure.\n- Listen to heart and lungs and take pulse and pressure. An ECG only for an abnormal rate or rhythm, or a family history of heart block.\n- Watch pulse and pressure for 2 hours after the first dose and each large step.\n- Skip a dose when the baby is not feeding, vomits, or wheezes. Never double the next one.\n- Common: poor sleep (16% against 6% on placebo), bronchitis, cold hands, diarrhea.'),
    fact('Other drugs', ['vb-atenolol', 'vb-nadolol', 'vb-timolol', 'vb-aap19'], '- Atenolol against propranolol, 377 infants: response 92.5% against 93.7%, with fewer adverse events (44% against 70%).\n- Nadolol against propranolol, 71 infants: not inferior, and faster.\n- Timolol 0.5% drops: AAP accepts them for thin, superficial lesions. A trial in 69 infants aged 10 to 60 days found no clear gain: 42% against 36% cleared (OR 1.33, 95% CI 0.45 to 3.89).\n- Laser and surgery are for what is left, or for an ulcer that does not heal.', { varies: true }),
    fact('Ulcers', ['vb-ulcer', 'vb-ulcertx'], '16% of 1096 children had one, at a median age of 4 months; 41% of those bled and 16% were infected. A gray-white patch on a young, tense hemangioma is the first sign. Clean, dress with a nonstick barrier, treat pain, and start propranolol at 1 mg/kg/day or less, because higher doses can slow healing. Median time to heal: 13.7 weeks.'),
    fact('Stopping, and the rebound', ['vb-rebound'], 'After propranolol 231 of 912 (25%) grew back. Stopping before 9 months of age had 2.4 times the odds of stopping at 12 to 15 months; a deep part 3.3 times. Tell the family to send a photograph if it swells, and restart if it does.'),
    fact('Congenital hemangiomas: RICH and NICH', ['vb-rich', 'vb-issva'], 'Full size at birth, violet, with fine vessels and a pale rim. RICH involutes fast: 90% of it by 3 months, nearly all by 14 months. NICH never does. PICH shrinks part of the way. A large RICH can strain the heart and lower platelets for a while. They carry GNAQ or GNA11 mutations, are GLUT1 negative, and do not answer to propranolol.', { updated: 'ISSVA 2025' }),
  ],
  traps: [
    'Watching a hemangioma on the nose tip or lip "because they all go away": the shape is lost by month 5.',
    'Booking the first specialist visit at 4 months. The window is weeks 4 to 8.',
    'Starting propranolol for a large facial plaque without looking at the arteries of the neck and brain.',
    'Letting a sick, fasting baby have the dose: low glucose can come as sleepiness, sweating or a seizure.',
    'Calling noisy breathing "croup" in a 2-month-old with a hemangioma on the chin.',
    'Missing it on dark skin because it is not bright red.',
  ],
};
const Q1: Question[] = [
  Q(IH, 1, 3, ['vb-tollefson', 'vb-chang', 'vb-aap19'], 'A 4-week-old girl has a flat pink patch with fine vessels on the tip of the nose. It was barely visible at birth. Her mother asks when to have it looked at.', ['At 6 months, if it is still there', 'At the 2-month visit, together with the vaccines', 'At 1 year, once it stops growing', 'This week, by a hemangioma specialist', 'Only if it bleeds or ulcerates'], 'The nose tip is a high-risk site and growth is fastest between 5.5 and 7.5 weeks, so she must be seen before that. At 2 months the fast growth has already happened. Waiting for bleeding or for the first birthday means treating a deformed nose instead of preventing one.'),
  Q(IH, 2, 1, ['vb-beard', 'vb-aap19'], 'A 9-week-old boy with dark brown skin has violet papules over the chin, both jaw angles and the lower lip. For 3 days he has had a barking cough and noise on breathing in and out. Temperature is 98.4 °F.', ['Dexamethasone for viral croup', 'Urgent airway endoscopy by ENT', 'Chest film and azithromycin', 'Timolol drops to the chin and a review in a week', 'Thickened feeds for reflux'], 'A beard-pattern hemangioma goes with a subglottic one in over 60%, and noise in both phases means a fixed narrowing. Croup is rare at 9 weeks and steroid may improve the noise for a few days and hide the cause. Drops on the skin do nothing for the airway.'),
  Q(IH, 3, 0, ['vb-phace'], 'A 5-week-old girl has a violet-red plaque of 7 cm that covers the left forehead, temple and upper lid. She feeds well and has no murmur. What comes before the first dose of propranolol?', ['MRI and MRA of head, neck and arch', 'Liver ultrasound and thyroid tests', 'Skin biopsy with GLUT1 staining', 'Platelets, fibrinogen and D-dimer', 'Coagulation tests and a CT of the head'], 'A segmental facial hemangioma over 5 cm needs PHACE screening, and narrow brain arteries change how propranolol is given. She also needs an echocardiogram and an eye exam. Liver imaging is for 5 or more hemangiomas. The look is typical, so biopsy adds nothing, and low platelets belong to kaposiform hemangioendothelioma.'),
  Q(IH, 4, 2, ['vb-hemangeol', 'vb-ema'], 'A 5-month-old on propranolol for a cheek hemangioma has had vomiting and three refused bottles since last night. He is alert, heart rate 124. The morning dose is due.', ['Give half of the dose now', 'Give it and add juice after', 'Skip it until he feeds again', 'Give it by rectum instead', 'Skip it, then double tonight'], 'Without feeds a beta-blocker blocks the release of glucose from the liver and hides the warning signs, so the dose is skipped and restarted with normal feeds. Half a dose carries the same risk. Doubling the next dose is never right.'),
  Q(IH, 5, 4, ['vb-horii', 'vb-thyroid'], 'A 7-week-old has nine dome-shaped 4 mm dark red papules on trunk and limbs, each new since week 2. She feeds slowly and the liver is felt 4 cm below the ribs. Which result explains the slow feeding best?', ['High calcium and low phosphate', 'Low platelets with low fibrinogen', 'High ammonia and low glucose', 'Low cortisol and high potassium', 'High TSH with low free T4'], 'Nine skin hemangiomas and a big liver suggest many liver hemangiomas, which make a deiodinase that destroys thyroid hormone. The hypothyroidism is severe and needs high levothyroxine doses together with propranolol. Low platelets with low fibrinogen belong to kaposiform hemangioendothelioma, not to infantile hemangioma.'),
  Q(IH, 6, 1, ['vb-ulcertx', 'vb-ulcer'], 'A 4-month-old has a 3 cm hemangioma in the diaper area with a painful 1 cm ulcer. There is no fever or pus. What is the best plan today?', ['Oral cephalexin and review in 2 weeks', 'Barrier dressing, pain relief, propranolol 1 mg/kg/day', 'Propranolol at 3 mg/kg/day from the first dose', 'Excision under general anesthesia within this week', 'Timolol drops into the ulcer twice daily'], 'Wound care and pain relief are the base, and propranolol is started low, at 1 mg/kg/day or less, since high starting doses can slow the healing of an ulcer. Antibiotics are for the 16% with infection. Timolol on raw skin is absorbed into the blood. Surgery is for the rare ulcer that will not close.'),
  Q(IH, 7, 3, ['vb-rich', 'vb-issva'], 'A term boy is born with a 5 cm violet, warm, dome-shaped mass on the thigh, coarse vessels on top and a pale rim. At 10 weeks it is half the size, with loose skin in the middle. What is it?', ['Infantile hemangioma', 'Arteriovenous malformation of the thigh', 'Infantile fibrosarcoma', 'Rapidly involuting congenital hemangioma', 'Kaposiform hemangioendothelioma with low platelets'], 'Full size at birth with a pale rim, then fast shrinkage, is a RICH; 90% of the involution is over by 3 months. An infantile hemangioma would be growing at 10 weeks. Malformations do not shrink. Fibrosarcoma is the diagnosis to fear when a mass present at birth grows, and that needs a biopsy.'),
];
const F1 = FC(IH, [
  ['Marker that proves an infantile hemangioma under the microscope', 'GLUT1. Congenital hemangiomas and all malformations are negative.'],
  ['When does an infantile hemangioma grow fastest?', 'Between 5.5 and 7.5 weeks of age; 80% of the size is reached by 3 months.'],
  ['Segmental hemangioma', 'One that covers a territory of skin instead of growing from a point. 11 times the complications, and the one to screen for PHACE or LUMBAR.'],
  ['PHACE', 'Posterior fossa, Hemangioma over 5 cm on head or scalp, Arterial, Cardiac and aortic, Eye. MRI and MRA, echo, eye exam.'],
  ['How many skin hemangiomas call for a liver ultrasound?', 'Five or more (16% had liver lesions in the US study).'],
  ['Hemangeol steps', '0.6, then 1.1, then 1.7 mg/kg twice daily at weekly steps, 9 hours apart, for 6 months.'],
  ['When do parents skip a propranolol dose?', 'Not feeding, vomiting, wheezing. Never double the next dose.'],
  ['Contraindications to starting propranolol in an infant', 'Corrected age under 5 weeks, under 2 kg, asthma or bronchospasm, heart rate under 80, systolic under 50, heart block above first degree, decompensated heart failure.'],
  ['RICH against NICH', 'Both full size at birth and GLUT1 negative. RICH is nearly gone by 14 months, NICH stays.'],
  ['How often does a hemangioma grow back after propranolol?', 'In 25%; more with a deep part or when stopped before 9 months of age.'],
]);
const C1 = spreadAll([
  { id: 'case-hemangioma-1', topic: IH, title: 'The spot on the lid', setting: 'Pediatric clinic, girl of 4 weeks', src: ['vb-aap19', 'vb-hemangeol', 'vb-tone', 'vb-rebound', 'vb-tollefson'], takeaway: 'Eye, week 4, girl: treat before the fast growth. Teach the feeding rule, and stop late.',
    steps: [
      { prompt: 'A girl with dark brown skin, born at 39 weeks, has a dusky violet patch of 8 mm on the right upper lid. It was a "scratch" at birth and is now slightly raised and warm. What is it most likely?', data: [{ label: 'Weight', value: '4.1 kg' }, { label: 'Heart rate', value: '146/min' }], choices: [
        { text: 'Infantile hemangioma', correct: true, feedback: 'A precursor that thickens and turns violet at week 4 is typical. On dark skin the color is dark red to violet.' },
        { text: 'Salmon patch of the eyelid', feedback: 'A salmon patch is flat, blanches, and fades. This one is rising.' },
        { text: 'Port-wine stain of the lid', feedback: 'It would be flat and stay in step with the child. Growth within weeks argues against it.' },
        { text: 'Bruise from the delivery', feedback: 'A bruise is gone by 2 to 3 weeks.' }] },
      { prompt: 'The lid still opens. What is the danger here?', choices: [
        { text: 'The iris turns glaucomatous within days', feedback: 'Glaucoma belongs to port-wine stains of the lid and forehead.' },
        { text: 'Lost vision from a bent or covered eye', correct: true, feedback: 'Pressure bends the cornea and a closed lid blocks the image. Either teaches the brain to ignore the eye (amblyopia).' },
        { text: 'Spread of the tumor to the brain', feedback: 'Hemangiomas do not spread. A large facial one can go with artery defects.' },
        { text: 'Skin cancer in later childhood', feedback: 'There is no such risk.' }] },
      { prompt: 'What do you arrange?', choices: [
        { text: 'A photograph and a visit at 3 months', feedback: 'By then 80% of the growth has happened.' },
        { text: 'An MRI of the orbits under anesthesia', feedback: 'A small, typical lid lesion needs an eye exam and treatment. Imaging is for deep or odd ones.' },
        { text: 'Specialist and eye doctor this week', correct: true, feedback: 'Treatment can then begin at 5 weeks, as fast growth starts.' },
        { text: 'Steroid injection into the upper lid', feedback: 'Injection near the eye can block the retinal artery. Oral propranolol replaced it.' }] },
      { prompt: 'At 5 weeks she weighs 4.4 kg. The team starts Hemangeol (4.28 mg/mL) at 0.15 mL/kg twice daily. What volume is one dose?', choices: [
        { text: '0.3 mL', feedback: 'That would be right for 2 kg.' },
        { text: '0.7 mL', correct: true, feedback: '4.4 kg x 0.15 mL/kg = 0.66, rounded to 0.7 mL. Watch pulse and pressure for 2 hours.' },
        { text: '1.8 mL', feedback: 'That is the full dose of week 3 (0.4 mL/kg).' },
        { text: '6.6 mL', feedback: 'Ten times too much: always check the decimal point aloud.' }] },
      { prompt: 'At 9 months the lid is flat with a few fine vessels. Her father wants to stop. What do you say?', choices: [
        { text: 'Stop now: 6 months of treatment is over', feedback: 'Possible by the label, yet ending before 9 to 12 months of age raises the odds of regrowth.' },
        { text: 'Go on until the second birthday', feedback: 'Rarely needed; most stop at 12 to 15 months of age.' },
        { text: 'Go on to 12 months, adjust to weight', correct: true, feedback: 'Regrowth is least when treatment ends at 12 to 15 months of age.' },
        { text: 'Halve the dose and add a steroid', feedback: 'There is no reason for a steroid.' }] },
    ] },
  { id: 'case-hemangioma-2', topic: IH, title: 'Sleepy on a Sunday', setting: 'Emergency department, boy of 6 months', src: ['vb-hemangeol', 'vb-ema', 'vb-dosing', 'vb-generic'], takeaway: 'A drowsy infant on propranolol has low glucose until the meter says no. Check the bottle strength too.',
    steps: [
      { prompt: 'A 6-month-old with light brown skin takes propranolol for a 6 cm hemangioma of the cheek. He has had diarrhea for 2 days and took one bottle since last evening. He is limp and sweaty. First test?', data: [{ label: 'Heart rate', value: '92/min', flag: 'low' }, { label: 'Respiratory rate', value: '34/min' }, { label: 'Temperature', value: '97.2 °F' }], choices: [
        { text: 'Bedside glucose', correct: true, feedback: 'The one test that changes the next minute. The fast heart that should warn you is blocked by the drug.' },
        { text: 'Head CT', feedback: 'Later, if he stays drowsy with a normal glucose.' },
        { text: 'Propranolol level', feedback: 'It takes days and changes nothing.' },
        { text: 'Lumbar puncture', feedback: 'Not before glucose and circulation are dealt with.' }] },
      { prompt: 'Glucose is 31 mg/dL (1.7 mmol/L). What do you give?', data: [{ label: 'Glucose', value: '31 mg/dL', flag: 'low' }], choices: [
        { text: 'A bottle of formula by mouth', feedback: 'He is too limp to swallow safely.' },
        { text: 'Intravenous dextrose now', correct: true, feedback: 'Bolus, recheck in minutes, then a glucose infusion until he feeds.' },
        { text: 'Atropine for the slow heart', feedback: 'The rate of 92 is not the emergency.' },
        { text: 'Normal saline 20 mL/kg alone', feedback: 'He may need fluid, but glucose comes first.' }] },
      { prompt: 'He wakes up. His mother gives 2 mL twice daily, as written. The new bottle says 40 mg/5 mL; the last one said 20 mg/5 mL. What happened?', data: [{ label: 'Weight', value: '7.5 kg' }], choices: [
        { text: 'The same dose in a new flavor', feedback: 'The number of mg per mL doubled.' },
        { text: 'Half the dose: not the cause', feedback: 'It is the other way round.' },
        { text: 'Double the dose: 8 mg/mL, not 4', correct: true, feedback: '2 mL of 8 mg/mL is 16 mg, 2.1 mg/kg per dose instead of 1.1.' },
        { text: 'Ten times the dose from a typo', feedback: 'That would be 80 mg in 2 mL. The change here is twofold.' }] },
      { prompt: 'He feeds normally the next day. What do you do about the hemangioma?', choices: [
        { text: 'Restart at the right dose with a sick-day plan', correct: true, feedback: 'Rule: no feeding, no dose. Write mg, mL and mg/mL on the prescription.' },
        { text: 'Never give a beta-blocker again', feedback: 'The cause was a dispensing change plus fasting, both preventable.' },
        { text: 'Change to oral prednisolone for 3 months', feedback: 'Second line, with more harm.' },
        { text: 'Operate this week instead', feedback: 'A growing-phase lesion of 6 cm on the cheek is a poor field for surgery.' }] },
    ] },
]);

/* ─────────────────────────── 2. vascular-malformations ─────────────────────────── */
const VM = 'vascular-malformations';
const T2: Topic = {
  id: VM, name: 'Port-wine stains and other malformations', short: 'Malformations', pillar: 'children', hue: 320, icon: 'Droplets',
  oneLiner: 'Badly built vessels that are there at birth, grow with the child and never shrink. Name the vessel, feel the flow, and look at the forehead.',
  bigIdeas: [
    'Ask one question first: does it grow by itself (tumor) or with the child (malformation)?',
    'Then feel it: flat, empties, cystic or pulsing. Doppler splits fast flow (arteries) from slow flow (capillaries, veins, lymph).',
    'A port-wine stain that touches the forehead carries the risk of Sturge-Weber syndrome. A stain on the cheek alone does not.',
    'Laser works best in the first year of life. It lightens, it seldom erases.',
    'One mutation in one cell line explains most: GNAQ in port-wine stains, PIK3CA in venous, lymphatic and overgrowth, RAS genes in arteriovenous ones. That is why targeted drugs now exist.',
    'Bruised, hard and growing with low platelets is kaposiform hemangioendothelioma, a tumor and an emergency.',
  ],
  tools: ['sturge-weber-map', 'tumor-or-malformation', 'syndrome-links'],
  facts: [
    fact('Words you need', ['vb-issva', 'vb-birth08'], '- Malformation: vessels built wrong before birth. Cells do not multiply.\n- Capillary malformation: flat pink to purple stain. Port-wine stain (nevus flammeus) is the common type, 0.3% of newborns.\n- Venous, lymphatic: slow flow. Arteriovenous malformation (AVM): artery joins vein with no capillaries between, fast flow. Fistula: a single such joint.\n- Mosaic: the mutation is only in some cells, so it is not inherited.\n- Phlebolith: a calcified clot in a slow vein, a hard bead.\n- Doppler: ultrasound that hears the flow.'),
    fact('What changed in the 2025 names', ['vb-issva'], 'ISSVA 2025 sorts malformations by flow (fast or slow) and drops the words "simple" and "combined". Port-wine capillary malformation is the formal name. A new group holds lesions that are part tumor, part malformation (PUVA: potentially unique vascular anomalies). The genes are listed beside each entity.', { updated: 'ISSVA 2025' }),
    fact('Salmon patch or port-wine stain', ['vb-simplex', 'vb-birth08', 'vb-pwb'], '- Salmon patch (nevus simplex): midline, patchy edge, pink, brighter when crying. About 40% of White newborns, fewer seen on darker skin. Lids and forehead clear in 1 to 2 years; the nape keeps it in half.\n- Port-wine stain: to one side, often sharp at the midline, pink at birth, then darker and thicker with the years. It never fades.\nOn dark skin a port-wine stain is a violet-brown or gray-red patch: press it with glass and compare both sides in daylight.'),
    fact('Gene behind the stain', ['vb-gnaq'], 'One change in GNAQ (R183Q) was found in 23 of 26 people (88%) with Sturge-Weber syndrome and in 12 of 13 (92%) with a port-wine stain alone. The earlier in the embryo the change strikes, the more tissue carries it: skin only, or skin, eye and brain. The parents’ next child has no raised risk.'),
    fact('Sturge-Weber syndrome', ['vb-sws', 'vb-waelchli', 'vb-pwb'], 'Port-wine stain of the forehead, extra vessels on the brain surface (leptomeningeal angioma) and in the eye (glaucoma). 1 in 20,000 to 50,000 births.\n- Seizures in 75 to 80%, mostly in year 1.\n- Glaucoma in 30 to 50%, often before 3 years.\n- Later: weakness of one side, visual field loss, migraine, learning trouble.'),
    fact('Forehead rule', ['vb-waelchli', 'vb-pwb'], 'Forehead here means everything from the midline to a line between the outer corner of the eye and the top of the ear, upper lid included. In a London referral cohort of 192 children: seizures in 36 of 111 with a forehead stain against 0 of 33 without, glaucoma in 45 of 92 against 0 of 15, abnormal MRI in 69 of 94 against 0 of 4. Older series put the risk of the syndrome at 7 to 28% for a stain in the V1 area. The pattern follows how the face forms, not the branches of the trigeminal nerve.'),
    fact('Tests, and where experts differ', ['vb-sws', 'vb-waelchli', 'vb-presym'], '- Eyes: exam with pressure in the first days to months, repeated through childhood.\n- Neurology: before a seizure, not after.\n- MRI in a well newborn: the 2021 US consensus advises no routine scan (it can miss early disease); a fast scan without sedation is an option. The London group scans with contrast within 3 months.\n- Treatment before the first seizure: in 92 children with brain involvement, 15 of 32 (47%) on aspirin, a seizure drug or both were seizure-free at 2 years against 7 of 60 (12%) without. Retrospective, so a trial is still needed.', { varies: true, updated: 'Updated 2024' }),
    fact('Laser', ['vb-pdl', 'vb-pwb', 'vb-birth24'], 'Pulsed dye laser heats the blood in the small vessels. Start in year 1, in the office, without general anesthesia.\n- 197 infants, mean 9.8 sessions: 26% cleared fully, another 41% by 76 to 99%. No scars.\n- Most need 8 to 10 sessions or more, and some color comes back over years.\n- Dark skin: melanin takes up part of the light, so use moderate energy, less overlap and more cooling. Results on types V and VI are thinly studied; say so.\n- Sirolimus cream added to laser has shown no steady gain.'),
    fact('Venous malformation', ['vb-vm', 'vb-ddimer'], 'Blue, soft, empties under the finger, swells when it hangs or the child cries. Morning pain and hard beads mean clots.\n- Ultrasound first; MRI with fat-suppressed T2 for extent.\n- D-dimer was raised in 39% of children: clotting goes on inside. Low fibrinogen as well means severe localized coagulopathy: call hematology before any operation.\n- Compression, then sclerotherapy (an irritant into the vein); surgery for small ones; sirolimus when large.'),
    fact('Lymphatic malformation', ['vb-lm', 'vb-sirolimus', 'vb-qtorin'], '- Macrocystic: soft neck or armpit swelling that glows with a flashlight. Sclerotherapy halves it or better in 86%.\n- Microcystic: clusters like frog spawn, clear or blood-filled, that ooze; 68%.\n- Sudden swelling with a cold: bleeding or infection inside. Airway first if it is on the floor of the mouth.\n- Oral sirolimus (0.8 mg/m² twice daily, trough 10 to 15 ng/mL) gave a partial response in 47 of 57 with complicated anomalies, none complete; 27% had serious marrow effects.\n- Rapamycin 3.9% gel for microcystic disease: FDA accepted the application, decision due February 28, 2027. Not approved today.', { updated: 'Pending 2027' }),
    fact('Arteriovenous malformation', ['vb-avm', 'vb-trametinib'], 'Schobinger stages: I warm pink stain, Doppler shunt; II larger, pulsing, bruit; III ulcer, bleeding, pain; IV heart failure. It steps up at puberty, in pregnancy and after an injury.\n- Never tie the feeding artery or remove part of it: the rest recruits new vessels.\n- Embolize, then remove it whole, in a vascular anomalies team.\n- Trametinib (off label): in 26 patients with early AVM, one arm only, peak flow velocity fell 74%.', { updated: '2025 trial' }),
    fact('CM-AVM: count the small ovals', ['vb-cmavm'], 'Many small pink to tan ovals, some with a pale halo, more each year, and a parent with the same: RASA1 or EPHB4, inherited (dominant). A fast-flow lesion in 24% with RASA1 (10% inside the skull) and 18% with EPHB4. Send genetics; the vascular team decides on MRI of brain and spine.'),
    fact('Pinpoint vessels that mean more', ['vb-hht', 'vb-at'], '- Hereditary hemorrhagic telangiectasia: nosebleeds, red dots on lips and fingertips, an arteriovenous malformation in an organ, an affected parent, brother or sister. Three of the four make the diagnosis; children often do not meet it yet, so test the gene. Brain MRI at diagnosis and a contrast echocardiogram for the lungs.\n- Ataxia-telangiectasia: unsteady child, vessels on the white of the eye and the ears from 4 to 6 years, high alpha-fetoprotein. Radiation damages these children.'),
    fact('Overgrowth', ['vb-kts', 'vb-alpelisib'], '- Klippel-Trenaunay: two of three of capillary stain, abnormal veins, overgrown limb. Slow flow, PIK3CA, mosaic. Watch leg length, clots and bleeding.\n- Parkes Weber: the same look but fast flow, warm limb, heart strain; RASA1.\n- Alpelisib (Vijoice): FDA accelerated approval for severe PIK3CA overgrowth from age 2, 50 mg once daily in children. 10 of 37 (27%) responded on imaging.', { updated: 'Label 2025' }),
    fact('Kaposiform hemangioendothelioma and Kasabach-Merritt', ['vb-khe12', 'vb-kmp', 'vb-khe'], 'A tumor of early infancy (93% in year 1): firm, bruise-like, ill-defined; tufted angioma is its small sister. 71% of 107 referred children developed the Kasabach-Merritt phenomenon: the tumor traps platelets (3,000 to 60,000/µL) and burns fibrinogen. 11% have no skin sign.\n- Platelets only for active bleeding or surgery: they feed the clot. No heparin.\n- Sirolimus plus prednisolone gave a lasting platelet response in 35 of 37, sirolimus alone in 24 of 36.\nInfantile hemangioma never does this.'),
  ],
  traps: [
    'Calling every red birthmark a "hemangioma" and waiting for it to shrink.',
    'Reading the trigeminal map: a stain on the temple above the eye-to-ear line counts as forehead, the nose alone does not.',
    'Trusting a normal newborn MRI to rule out Sturge-Weber syndrome.',
    'Giving platelets for a low count in Kasabach-Merritt phenomenon without bleeding.',
    'Removing a warm "port-wine stain" in the office: feel for a thrill first.',
    'Lancing a tense blue neck swelling after a cold: it is a bled-into lymphatic cyst.',
  ],
};
const Q2: Question[] = [
  Q(VM, 1, 4, ['vb-waelchli', 'vb-pwb'], 'A newborn has a flat dusky-pink patch over the right temple, above the line from the outer eye corner to the top of the ear, and on the right cheek. Which statement is right?', ['Low risk, as the temple is V2', 'Low risk, as no mark is on the nose', 'High risk only if both sides are marked', 'The risk depends on the size of the cheek part', 'High risk, as the temple counts as forehead'], 'The embryologic forehead runs down to the line from the outer canthus to the top of the ear, so this child needs an eye exam and neurology. The nerve map would call the temple V2 and miss it. Both sides raise the risk further but one is enough, and the cheek adds nothing.'),
  Q(VM, 2, 0, ['vb-simplex', 'vb-birth08'], 'A 3-day-old has a pink, ill-defined patch in the middle of the forehead, on both upper lids and on the nape. It deepens when she cries and pales on pressure. What do you tell the parents?', ['The face clears in 1 to 2 years; the nape may stay', 'She needs a neurology visit before she goes home today', 'Pulsed dye laser should start this month', 'MRI with contrast by 3 months of age', 'It will thicken and darken with age'], 'A midline, patchy, blanching mark on lids and nape is a salmon patch, which needs nothing. A port-wine stain lies to one side with a sharp edge; it is the one that darkens, gets laser and, on the forehead, eye and brain follow-up.'),
  Q(VM, 3, 2, ['vb-kmp', 'vb-khe'], 'A 6-week-old boy with brown skin has a hard, purple, swollen thigh that doubled in 4 days. Platelets are 9,000/µL, fibrinogen 80 mg/dL. He is not bleeding. What is the best treatment?', ['Platelet transfusion, then an open biopsy', 'Propranolol 3 mg/kg/day by mouth', 'Sirolimus together with prednisolone', 'Heparin infusion with plasma', 'Vancomycin for a deep infection'], 'This is kaposiform hemangioendothelioma with Kasabach-Merritt phenomenon; the pair raised platelets in 35 of 37 infants against 24 of 36 with sirolimus alone. Platelets are trapped and swell the tumor, so they are kept for bleeding or surgery. Heparin is contraindicated, and propranolol is for infantile hemangioma.'),
  Q(VM, 4, 1, ['vb-vm', 'vb-ddimer'], 'A 10-year-old has a soft blue lump on the forearm since birth. It empties on pressure and fills when the arm hangs. There are two hard beads inside, and it aches in the morning. What are the beads?', ['Calcified lymph nodes', 'Old clots that calcified', 'Hair and keratin debris', 'Deposits of uric acid', 'Fragments of a splinter'], 'Phleboliths, clots that calcified in slow blood, prove a venous malformation. Morning ache means clotting goes on, and D-dimer is often raised. Check fibrinogen before any operation. Hair and keratin sit in a dermoid, which does not empty.'),
  Q(VM, 5, 3, ['vb-avm'], 'A 13-year-old girl has had a pink patch on the ear since birth, once called a port-wine stain. In the last year the ear has grown, feels warm and throbs. Doppler shows arterial flow in the veins. What must be avoided?', ['Embolization in a vascular center', 'MRI with MR angiography', 'A gene test on tissue from the ear', 'Tying off the feeding artery', 'Compression of the area at night'], 'This is a stage II arteriovenous malformation at puberty. Ligation or partial removal lowers pressure only briefly and new feeders open, so it comes back larger and harder to reach. MRI and planned embolization with complete removal are the right path.'),
  Q(VM, 6, 0, ['vb-cmavm'], 'A 4-year-old boy has 11 pink-tan ovals of 5 to 20 mm, several with a pale halo. New ones come each year. His father has six. What is the next step?', ['RASA1 and EPHB4 gene test', 'NF1 gene test and eye exam', 'Tryptase and a KIT test', 'TSC1 and TSC2 gene test', 'Reassurance and yearly photographs'], 'Multiple small capillary stains with halos in two generations are CM-AVM. About one in four with RASA1 has a fast-flow lesion, 10% inside the skull. NF1 spots are brown and do not blanch. Mast cell spots welt on rubbing.'),
  Q(VM, 7, 1, ['vb-lm'], 'A 3-year-old with a known soft, see-through swelling on the side of the neck has a cold. Overnight it became tense, blue and tender. She breathes easily and swallows. What happened?', ['It turned into a malignant tumor', 'Blood or infection filled the cysts', 'A salivary stone blocked the duct below', 'The carotid artery has torn', 'The thyroid gland has bled'], 'A lymphatic malformation swells with bleeding or infection during a cold. Ultrasound shows fluid levels; treat pain and infection, and watch the airway. Do not open it. Later, large cysts respond to sclerotherapy (86% shrink by half or more).'),
];
const F2 = FC(VM, [
  ['Tumor against malformation', 'Tumor: cells multiply, grows out of step. Malformation: vessels built wrong, grows with the child, never shrinks.'],
  ['Which malformations are fast flow?', 'Arteriovenous malformation, arteriovenous fistula, and the syndromes with them: CM-AVM and Parkes Weber.'],
  ['Forehead border for Sturge-Weber risk', 'From the midline to the line joining the outer canthus and the top of the ear, with the upper lid.'],
  ['Gene of port-wine stain and Sturge-Weber syndrome', 'GNAQ R183Q, mosaic: 92% of stains and 88% of the syndrome in the first report.'],
  ['When do Sturge-Weber seizures start?', 'Mostly in the first year; 75 to 80% have them.'],
  ['How many laser sessions for a port-wine stain?', 'Usually 8 to 10 or more, best begun in year 1. About 1 in 4 infants cleared fully.'],
  ['Sign of a venous malformation', 'Blue, soft, empties under the finger, fills when it hangs. Hard beads are phleboliths.'],
  ['Kasabach-Merritt phenomenon', 'Platelets trapped and fibrinogen used up in kaposiform hemangioendothelioma or tufted angioma. Sirolimus plus steroid; platelets only for bleeding.'],
  ['Schobinger stages', 'I quiet, II expanding, III tissue destruction, IV heart failure.'],
  ['Klippel-Trenaunay against Parkes Weber', 'Klippel-Trenaunay: slow flow, PIK3CA. Parkes Weber: fast flow, warm limb, RASA1.'],
]);
const C2 = spreadAll([
  { id: 'case-vascular-malformations-1', topic: VM, title: 'The stain on day 1', setting: 'Newborn nursery, term boy', src: ['vb-waelchli', 'vb-sws', 'vb-pwb', 'vb-presym', 'vb-pdl'], takeaway: 'Forehead stain: eyes in days, neurology before a seizure, laser in year 1.',
    steps: [
      { prompt: 'A term boy with medium brown skin has a flat, sharp-edged, violet-brown patch on the left forehead, upper lid and cheek. It stops at the midline and pales on pressure. Name it.', choices: [
        { text: 'Port-wine stain', correct: true, feedback: 'Flat at birth, one side, sharp at the midline.' },
        { text: 'Dermal melanocytosis', feedback: 'Slate gray, does not blanch.' },
        { text: 'Hemangioma precursor', feedback: 'Possible for a pale, mottled patch; it would rise within weeks. A large, even, sharp patch at birth fits a port-wine stain.' },
        { text: 'Salmon patch', feedback: 'Midline with a patchy edge.' }] },
      { prompt: 'What does the site tell you?', choices: [
        { text: 'No risk, since it covers one side only', feedback: 'One side is enough.' },
        { text: 'Risk to brain and eye on the left', correct: true, feedback: 'Any forehead part, upper lid included, is the best predictor.' },
        { text: 'Risk to the liver and the thyroid', feedback: 'That is for five or more hemangiomas.' },
        { text: 'Risk to the aorta and the sternum', feedback: 'That is PHACE, which goes with a hemangioma.' }] },
      { prompt: 'Which test cannot wait for the 2-month visit?', choices: [
        { text: 'Exam of both eyes with pressure', correct: true, feedback: 'Glaucoma can be there at birth: a large, cloudy, tearing eye. Pressure harms the nerve silently.' },
        { text: 'EEG with sleep recording', feedback: 'Useful in follow-up by neurology, not urgent in a well newborn.' },
        { text: 'Head CT without contrast', feedback: 'Radiation and it misses early disease; calcium shows late.' },
        { text: 'Skin biopsy for the GNAQ gene', feedback: 'It does not tell whether the brain is involved.' }] },
      { prompt: 'His mother asks for a brain scan today. What is an honest answer?', choices: [
        { text: 'A normal scan now proves he is safe', feedback: 'Early scans can miss it.' },
        { text: 'No child with this mark needs a scan', feedback: 'Symptoms always do, and some centers scan by 3 months.' },
        { text: 'Experts differ; neurology decides with you', correct: true, feedback: 'The US consensus does not scan well newborns routinely; London scans by 3 months. Early treatment data make the question live.' },
        { text: 'It must be done before he leaves', feedback: 'He is well. The eye exam comes first.' }] },
      { prompt: 'At 5 months he has 4 minutes of jerking of the right arm with a fixed gaze. What now?', data: [{ label: 'Temperature', value: '98.6 °F' }, { label: 'Glucose', value: '88 mg/dL' }], choices: [
        { text: 'Fever advice and review in a week', feedback: 'There is no fever, and focal seizures are never simple febrile ones.' },
        { text: 'Admit: seizure plan, contrast MRI, neurology', correct: true, feedback: 'Left brain, right arm: this is Sturge-Weber syndrome. Seizures in clusters injure the brain, so parents leave with a rescue drug and a plan.' },
        { text: 'Stop laser: it triggered the seizure', feedback: 'Laser does not cause it, and can go on with neurology’s agreement.' },
        { text: 'Lumbar puncture and discharge', feedback: 'It answers another question and discharge is unsafe.' }] },
    ] },
  { id: 'case-vascular-malformations-2', topic: VM, title: 'The bruise that grows', setting: 'Emergency department, girl of 5 weeks', src: ['vb-kmp', 'vb-khe', 'vb-khe12', 'vb-sirolimus'], takeaway: 'Hard, purple, growing and few platelets: kaposiform hemangioendothelioma. Hold the platelets, call the vascular team, sirolimus plus steroid.',
    steps: [
      { prompt: 'A girl with very dark skin has a firm, warm, purple-black swelling of the left shoulder, 7 cm, ill-defined. It was a "birth bruise" and has grown for a week. Child protection has been called for a bruise. What do you do first?', data: [{ label: 'Heart rate', value: '168/min', flag: 'high' }, { label: 'Weight', value: '4.0 kg' }], choices: [
        { text: 'Skeletal survey before any blood', feedback: 'A bruise in a baby deserves that thought, but this mass is woody and growing. The count comes first.' },
        { text: 'Blood count, fibrinogen, D-dimer', correct: true, feedback: 'A hard bruise that grows is a platelet question until answered.' },
        { text: 'Incision and drainage of the mass', feedback: 'It would bleed badly.' },
        { text: 'Propranolol trial for 1 week', feedback: 'An infantile hemangioma is not woody and purple-black.' }] },
      { prompt: 'Platelets 14,000/µL, fibrinogen 70 mg/dL, D-dimer very high. No bleeding, line in place. Which order do you stop?', data: [{ label: 'Platelets', value: '14,000/µL', flag: 'low' }, { label: 'Fibrinogen', value: '70 mg/dL', flag: 'low' }], choices: [
        { text: 'MRI of the shoulder and chest', feedback: 'Needed: it shows depth and chest spread.' },
        { text: 'Cryoprecipitate before a central line', feedback: 'Reasonable below 100 mg/dL before a procedure.' },
        { text: 'Platelets, because the count is low', correct: true, feedback: 'They are trapped at once, swell the tumor and worsen it. Keep them for active bleeding or surgery.' },
        { text: 'A call to the vascular anomalies team', feedback: 'That is the most useful call of the day.' }] },
      { prompt: 'MRI: an infiltrating mass through skin, fat and muscle, bright on T2, no mass in the chest. What treatment has the best trial result?', choices: [
        { text: 'Sirolimus alone from day 1', feedback: 'Good, 24 of 36 had a lasting platelet response.' },
        { text: 'Sirolimus plus prednisolone', correct: true, feedback: '35 of 37 had a lasting response at week 4, a difference of 28 points.' },
        { text: 'Embolization of all feeders', feedback: 'For life-threatening bleeding when drugs fail.' },
        { text: 'Radiotherapy to the shoulder', feedback: 'Growth damage and later cancer; no longer first line.' }] },
      { prompt: 'Two weeks later platelets are 210,000/µL. What needs watching on sirolimus?', choices: [
        { text: 'Trough level, blood count, lipids, infection', correct: true, feedback: 'In the phase 2 study 27% had serious marrow effects. Prophylaxis against Pneumocystis and a rule for live vaccines belong in the plan.' },
        { text: 'Only the size of the mass by eye', feedback: 'The drug lowers defenses; the level drifts as the baby grows.' },
        { text: 'Weekly bone marrow examinations', feedback: 'A blood count does the job.' },
        { text: 'Daily glucose before every dose', feedback: 'That is the worry with propranolol.' }] },
    ] },
]);

/* ─────────────────────────── 3. child-bumps ─────────────────────────── */
const CB = 'child-bumps';
const T3: Topic = {
  id: CB, name: 'Lumps and spots of childhood', short: 'Child bumps', pillar: 'children', hue: 40, icon: 'ScanSearch',
  oneLiner: 'Most lumps in children are harmless and named by touch, color and place. Size, depth and speed pick out the few that are not.',
  bigIdeas: [
    'Use your fingers: rock-hard and tilting is pilomatricoma, welting on rubbing is mastocytoma, raw and bleeding is pyogenic granuloma.',
    'Place matters: outer brow and midline mean dermoid, the side of a finger means digital fibroma.',
    'Never cut, needle or punch a midline lump of nose, forehead or scalp before imaging: it may lead to the brain.',
    'Painless does not reassure: only 6% of childhood soft tissue sarcomas hurt.',
    'Deep, 5 cm or more, or growing within weeks: MRI and a planned biopsy at a cancer center.',
    'Every lump you remove goes to pathology.',
  ],
  tools: ['lump-finder', 'darier-lab', 'bump-sorter'],
  facts: [
    fact('Words you need', ['vb-darier', 'vb-jxg', 'vb-pilo', 'vb-neck'], '- Darier sign: a lesion swells and itches within 15 to 30 minutes of gentle rubbing.\n- Mastocytoma: one or a few tan plaques full of mast cells. Mastocytosis: many, or in organs too.\n- Tryptase: enzyme released by mast cells, a blood measure of how many there are.\n- Xanthogranuloma: a dome of fat-laden histiocytes.\n- Pilomatricoma: a calcified lump from hair matrix.\n- Dermoid: a cyst of trapped skin along a line where the face or skull closed.\n- Punctum: the dark pore of an epidermoid cyst.\n- Tethered: fixed to what lies beneath.'),
    fact('Pilomatricoma', ['vb-pilo'], 'Hard as a stone, angular, blue or skin-colored; press one edge and the other rises. In 165 children the median age was 4 years, 93% were under 10, 84% sat on head or neck, and 1.2% came back after excision. Skin over it stretches into a tent with facets. 8% had several: with a family history think of myotonic dystrophy, Gardner or Turner syndrome.'),
    fact('Dermoid cyst', ['vb-dermoid', 'vb-dermoid23'], 'There from birth, firm, slow, normal skin on top; classically at the outer end of the eyebrow. Image before surgery (MRI, or CT for bone) when it sits on the midline of the nose, on the temple or on the scalp: frontal, temporal and occipital ones reach the skull at least as often as midline ones. A pit or a tuft of hair on the nose with a lump is a sinus until imaging says no.'),
    fact('Epidermoid cyst and lipoma', ['vb-stm', 'vb-pilo'], '- Epidermoid cyst: dome with a punctum, moves with the skin, rare before puberty. Many before puberty: ask for bowel polyps and jaw or skull bumps (Gardner syndrome).\n- Lipoma: soft, slips under the finger. Ultrasound when unsure. Over the lower spine, scan the spine first; a fast-growing fatty lump in a toddler may be a lipoblastoma.'),
    fact('Juvenile xanthogranuloma', ['vb-jxg', 'vb-jxgnf'], 'Dome of 2 mm to 2 cm, pink to brown, then yellow-orange. On dark skin the yellow is easier to see when you stretch the skin. 75% start in the first year; face, neck and upper trunk. Clears in 3 to 6 years, sometimes leaving a flat mark.\n- Eye: iris bleeding in a small share; look at the eyes in children under 2 years or with many lesions.\n- With NF1: older reports gave a 20- to 32-fold risk of juvenile myelomonocytic leukemia; a matched study of 739 children with NF1 found no raised cancer risk. Know the signs (pallor, big spleen, bruises); a blood count when they appear.', { varies: true }),
    fact('Mast cell disease in the skin', ['vb-masto21', 'vb-masto23', 'vb-darier'], '- Mastocytoma (about 20%): 1 to 3 tan, leathery plaques.\n- Maculopapular: many brown spots and plaques. Large and varied ones usually clear around puberty; small and uniform ones often stay.\n- Diffuse (5 to 13%): thick, doughy skin all over, blisters, flushing, low blood pressure.\nA quarter are there at birth, over 70% start by 6 months. On dark skin spots are dark brown and the welt is felt rather than seen.'),
    fact('Darier sign and tryptase', ['vb-darier', 'vb-masto21'], 'Stroke one lesion about 5 times with a tongue depressor and wait. Swelling proves mast cells. Do not do it in diffuse disease or on a large nodule: it can cause flushing and collapse.\n- Tryptase: normal under 11.5 ng/mL. Above 20 is one minor criterion for systemic disease, not a diagnosis; in children a high value mostly mirrors the amount of skin involved.\n- Bone marrow only with a large liver or spleen, big nodes or an abnormal count.'),
    fact('Triggers: fear less, know which', ['vb-masto21', 'vb-nsaid', 'vb-nsaidad'], '- Well shown: friction, heat, sudden temperature change.\n- Often listed, seldom real: NSAIDs. 79 of 87 children (91%) tolerated them and all tolerated acetaminophen. Unknown tolerance: give the first dose under watch.\n- Opioids, muscle relaxants and contrast: serious reactions are rare. Tell the anesthetist; do not cancel surgery.\n- Vaccines are given as scheduled, one visit at a time if skin is widely involved.\nA blanket ban list harms more children than mast cells do.', { varies: true }),
    fact('Treatment of mast cell disease', ['vb-masto21', 'vb-masto23', 'vb-epi', 'vb-ayvakit'], '- H1 antihistamine such as cetirizine: 2.5 mg under 2 years, 2.5 to 5 mg at 2 to 5 years, 5 to 10 mg after.\n- Strong steroid cream for an itchy mastocytoma, short courses.\n- Auto-injector for past anaphylaxis, extensive blistering skin or high tryptase: 0.15 mg from 7.5 to 25 kg, 0.3 mg above. Anaphylaxis came in 1 to 9% of children, 35 to 50% of adults.\n- Mastocytomas clear at about 10% a year.\n- Avapritinib is for adults only.', { updated: 'Label 2026' }),
    fact('Pyogenic granuloma', ['vb-pg91', 'vb-pgpool', 'vb-pgtim'], 'Not infected and no granuloma: a lobular capillary hemangioma. A raw red bead with a scale collar that bleeds for minutes. Mean age 6.7 years, 62% on head or neck.\n- Excision: 0 of 149 came back. Shave with cautery: 43.5% of 23. A pooled series gave 2.9% after excision.\n- Timolol 0.5% twice daily for 2 months cleared 6 of 10 against 0 of 10: an option for a small one on the face.\nSend it to pathology: an amelanotic melanoma can look the same.'),
    fact('Spitz nevus', ['vb-spitz', 'vb-ids'], 'Smooth pink dome or a black star-shaped spot, appearing within months; median age 7 years, a quarter on the face. In 622 lesions of 595 patients under 20, 3 were spitzoid melanoma (0.5%), and 0.8% recurred. Dermoscopy cannot separate every Spitz nevus from a melanoma.\n- Asymmetric, ulcerated, growing, or from age 12 on: remove whole, no shave.\n- Small, flat, symmetric, in a young child: follow every 3 to 6 months until stable.\nDermoscopy itself: [[dermoscopy]].', { varies: true }),
    fact('Fibrous lumps', ['vb-idf', 'vb-myofib', 'vb-ctn', 'vb-keloid'], '- Infantile digital fibroma: pink dome on finger or toe in year 1, spares thumb and great toe. Recurs in 61 to 74% after surgery; it shrinks by itself in 1 to 5 years.\n- Myofibroma: rubbery purple nodule. Solitary in 50 to 74%. With several, scan the body: organ disease can kill.\n- Connective tissue nevus: pebbly plaque. Over the lower back think tuberous sclerosis ([[neurocutaneous]]).\n- Keloid: grows past the wound, 15 to 20 times more common in dark skin, peak age 10 to 20. Triamcinolone 10 to 40 mg/mL every 4 to 6 weeks; excision alone recurs in 50 to 100%.'),
    fact('Langerhans cell histiocytosis', ['vb-lch', 'vb-lchcs'], 'Think of it when "cradle cap" or a "diaper rash" bleeds, has purple dots, sits deep in the folds and ignores treatment. Biopsy: CD1a and CD207 positive.\n- 40% of infants referred as skin-only had disease in other organs.\n- Blood count, liver tests, skeletal survey, ultrasound of the belly; ask about thirst (diabetes insipidus) and ear discharge.\n- Red-brown nodules at birth that crust and clear in months can still be followed by organ disease: keep watching.'),
    fact('When a lump is dangerous', ['vb-stm', 'vb-sarcoma', 'vb-rms', 'vb-neurobl', 'vb-neck'], '- 5 cm or more, deep, or fast: MRI, then biopsy planned by the surgeon who will operate. 10% of cancers are under 5 cm.\n- A "hematoma" that lasts beyond a month needs imaging.\n- Rhabdomyosarcoma: firm, painless; 35 to 40% on head and neck; peaks near age 2 and in teenage boys.\n- Neuroblastoma: blue, firm nodules in an infant, or bruised-looking eyelids. Urine catecholamines, up in at least 90%.\n- Neck: node of 2 cm or more, or any node above the collarbone. No steroids before the diagnosis.'),
    fact('Bumps that stay after bites, and pointers', ['vb-scabies'], 'Scabies leaves brown-red nodules of 5 to 20 mm in armpits, groin and on the buttocks in 7 to 10% of cases; they itch for months after the mites are dead. That is not failed treatment: see [[infestations]].\nSmooth skin-colored ring on the back of the hand or foot: granuloma annulare, [[granulomas-nodosum]]. Umbilicated pearls: molluscum, [[warts-molluscum]]. White stones that crumble: calcium, think of [[dermatomyositis]].'),
  ],
  traps: [
    'Punching a "cyst" on the bridge of the nose in the office.',
    'Throwing away a "pyogenic granuloma" without pathology.',
    'Rubbing the skin of a baby with blisters and thick, doughy skin to look for the Darier sign.',
    'Handing a family a long list of forbidden drugs and foods for one mastocytoma.',
    'Being calmed because a growing lump does not hurt.',
    'Treating diaper "candida" with purple dots for the fourth time instead of taking a biopsy.',
  ],
};
const Q3: Question[] = [
  Q(CB, 1, 2, ['vb-pilo'], 'A 5-year-old girl with brown skin has a 12 mm blue-gray lump on the cheek that has grown slowly for a year. It is rock-hard and angular, and when one side is pressed the other tips up. What is the treatment?', ['Incision and drainage', 'Oral propranolol for 6 months', 'Excision with its capsule', 'MRI of the brain and then excision', 'Topical retinoid at night'], 'Rock-hard, angular and tilting (the teeter-totter sign) is a pilomatricoma, a calcified tumor of hair matrix; removed whole, about 1% return. Nothing drains from it. A deep hemangioma is soft and warm. The cheek is not a line of fusion, so brain imaging adds nothing.'),
  Q(CB, 2, 0, ['vb-dermoid', 'vb-dermoid23'], 'A 14-month-old has had a firm 8 mm lump on the bridge of the nose since birth, with a tiny pit that holds one hair. It is not warm or red. What next?', ['MRI before any procedure', 'Punch biopsy of the pit', 'Needle aspiration in clinic', 'Warm compresses and review', 'Oral antibiotics for 10 days'], 'A midline nasal lump with a pit and a hair is a dermoid sinus, which can run through the skull base. Any needle or punch risks meningitis or a leak of spinal fluid. Antibiotics treat an infected one, not this.'),
  Q(CB, 3, 4, ['vb-darier', 'vb-masto21'], 'A 7-month-old boy has one tan, leathery 2 cm plaque on the back. After his mother dried him it swelled and blistered at the edge. He is well and has no other lesions. Which plan fits?', ['Bone marrow biopsy and KIT test', 'Two auto-injectors and no vaccines', 'Avapritinib at a low daily dose', 'Excision under general anesthesia this month', 'Avoid rubbing; cetirizine if it itches'], 'A single mastocytoma in a well infant is a skin-only disease that fades over years. Marrow tests are for organ signs, auto-injectors for extensive skin, past anaphylaxis or high tryptase, and vaccines go ahead. Avapritinib is for adults.'),
  Q(CB, 4, 1, ['vb-pg91'], 'A 6-year-old has a 6 mm raw red bead on the lower lip that came 3 weeks ago and has bled for 20 minutes twice. Which treatment has the lowest recurrence?', ['Silver nitrate at each visit', 'Full excision with a suture', 'Shave removal and cautery of the base', 'Mupirocin for 7 days', 'Cryotherapy, two cycles'], 'In 178 children none of 149 excised pyogenic granulomas came back, against 43.5% of 23 after shave and cautery or cautery alone. It is not an infection, so mupirocin is useless. Whatever the method, the tissue goes to pathology.'),
  Q(CB, 5, 3, ['vb-sarcoma', 'vb-stm', 'vb-rms'], 'A 3-year-old boy with dark skin has a firm lump deep in the forearm. It was 2 cm a month ago and is now 4 cm. It does not hurt and the skin is normal. His parents recall a fall. What now?', ['Review in 3 months for a deep hematoma', 'Excision in the office for diagnosis', 'Oral cephalexin for an abscess', 'MRI and cancer center this week', 'Intralesional steroid injection'], 'Deep, firm and doubling in a month needs an MRI and a planned biopsy, even under 5 cm: 10% of soft tissue cancers are smaller. Pain is present in only 6% of childhood sarcomas, and a remembered fall is common and misleading. An unplanned excision spreads tumor and costs function.'),
  Q(CB, 6, 2, ['vb-lch', 'vb-lchcs'], 'A 9-month-old has had scaly yellow-brown papules with pinpoint purple dots on scalp, behind the ears and deep in the groin for 3 months. Ketoconazole and nystatin failed. What gives the diagnosis?', ['Bacterial culture of the groin', 'Zinc and alkaline phosphatase', 'Skin biopsy with CD1a stain', 'KOH and fungal culture', 'Patch test to the diaper'], 'Purpura inside a "seborrheic" rash that resists treatment is Langerhans cell histiocytosis; CD1a and CD207 prove it. Then look for organ disease, found in 40% of infants referred as skin-only. Zinc deficiency gives sharp, eroded plaques around mouth and anus without purpura.'),
  Q(CB, 7, 0, ['vb-idf'], 'A 10-month-old has a smooth, firm, pink 7 mm dome on the side of the third toe. The toe moves freely. Biopsy shows spindle cells with small pink inclusions. What do you advise?', ['Watch: it shrinks over 1 to 5 years', 'Wide excision with a skin graft in the first year', 'Amputation of the end of the toe', 'Methotrexate injections each month', 'Chest CT for spread to the lung'], 'Infantile digital fibroma never spreads and regresses by itself, while 61 to 74% come back after surgery. Operate only when a joint is pulled out of line. Chest imaging is for sarcoma, not for this.'),
];
const F3 = FC(CB, [
  ['Teeter-totter sign', 'Press one edge of a rock-hard lump and the other rises: pilomatricoma.'],
  ['Darier sign', 'Welt and itch within 15 to 30 minutes of rubbing a lesion: mast cells. Not tested in diffuse disease.'],
  ['Tryptase cutoffs', 'Normal under 11.5 ng/mL. Above 20 is one minor criterion for systemic mastocytosis.'],
  ['Which lumps need imaging before surgery?', 'Midline nose, forehead or scalp, temple and other scalp lumps (dermoids), anything over the lower spine, and anything deep, 5 cm or more, or fast.'],
  ['Juvenile xanthogranuloma', 'Yellow-orange dome, 75% in the first year, gone in 3 to 6 years. Check the eyes under age 2 or with many.'],
  ['Pyogenic granuloma', 'Lobular capillary hemangioma: raw bleeding bead with a collar of scale. Excise, send to pathology.'],
  ['Spitz nevus: when to remove', 'Asymmetric, ulcerated, changing, or from about age 12. Small, flat, symmetric in a young child: follow.'],
  ['Skin clue to Langerhans cell histiocytosis', 'Seborrheic-looking scale with purpura in folds and scalp that does not respond. CD1a, CD207.'],
  ['How often is a childhood soft tissue sarcoma painful?', 'In 6%. A lump without pain is the usual story.'],
  ['Blue firm nodules in an infant', 'Neuroblastoma, leukemia, or blood formation in the skin. Urine catecholamines and blood count, plus a biopsy.'],
]);
const C3 = spreadAll([
  { id: 'case-child-bumps-1', topic: CB, title: 'Spots that swell', setting: 'Clinic, girl of 11 months', src: ['vb-masto21', 'vb-darier', 'vb-nsaid', 'vb-epi', 'vb-masto23'], takeaway: 'Stroke one lesion, take one tryptase, and give a short, honest trigger list.',
    steps: [
      { prompt: 'A girl with dark brown skin has 25 oval, dark brown, slightly raised plaques of 1 to 3 cm on trunk and thighs, first seen at 4 months. Some puff up after a bath. What do you do in the room?', choices: [
        { text: 'Stroke one plaque and wait', correct: true, feedback: 'About five strokes. Within minutes it is raised and itchy; on her skin you feel the edge better than you see it.' },
        { text: 'Scrape one for a KOH test', feedback: 'There is no scale to scrape.' },
        { text: 'Count them as café-au-lait spots', feedback: 'Those are flat and never swell.' },
        { text: 'Rub the whole back firmly', feedback: 'One lesion is enough; rubbing many can cause flushing.' }] },
      { prompt: 'The plaque welts. She grows well, belly soft, no flushing. Which blood tests are useful?', choices: [
        { text: 'None at all, now or later', feedback: 'With many lesions a baseline helps to choose who needs an auto-injector.' },
        { text: 'Tryptase and a blood count', correct: true, feedback: 'A baseline when well. High values in children mostly mirror the skin load.' },
        { text: 'Total IgE and a food panel', feedback: 'This is not an allergy. A panel gives false alarms.' },
        { text: 'Bone marrow with KIT testing', feedback: 'Only for large liver or spleen, big nodes or odd counts.' }] },
      { prompt: 'Tryptase is 7 ng/mL, the count is normal. She is due for MMR and varicella vaccines. What do you say?', data: [{ label: 'Tryptase', value: '7 ng/mL' }], choices: [
        { text: 'Give them on time', correct: true, feedback: 'Children with skin-only disease follow the normal schedule.' },
        { text: 'Leave out live vaccines', feedback: 'She has no immune defect.' },
        { text: 'Wait until the spots clear', feedback: 'That could be ten years.' },
        { text: 'Give steroid tablets before', feedback: 'Not needed at this risk.' }] },
      { prompt: 'Her father read that ibuprofen is forbidden. What is true?', choices: [
        { text: 'It must never be given', feedback: '91% of children with mastocytosis tolerated NSAIDs.' },
        { text: 'It is safe in every child', feedback: '7 of 87 reacted, 2 with anaphylaxis.' },
        { text: 'Most tolerate it; first dose watched', correct: true, feedback: 'If she never had it, give the first dose under observation. Acetaminophen was tolerated by all.' },
        { text: 'Only aspirin is a safe choice', feedback: 'Aspirin is avoided in children because of Reye syndrome.' }] },
      { prompt: 'What outlook do you give?', choices: [
        { text: 'It turns into leukemia in most', feedback: 'That is very rare in childhood skin disease.' },
        { text: 'Lifelong and getting worse', feedback: 'That fits small, uniform lesions in adults better.' },
        { text: 'Large mixed spots fade by puberty', correct: true, feedback: 'Large, varied plaques do best. Small, uniform ones tend to stay.' },
        { text: 'It is gone within three months', feedback: 'It takes years.' }] },
    ] },
  { id: 'case-child-bumps-2', topic: CB, title: 'A bump under the eyebrow, and another', setting: 'Family clinic, two brothers', src: ['vb-dermoid', 'vb-stm', 'vb-sarcoma', 'vb-rms', 'vb-neck'], takeaway: 'Same clinic, same word "lump": place and history separate the dermoid from the sarcoma.',
    steps: [
      { prompt: 'The 9-month-old has a firm 1 cm lump at the outer end of the left brow, there since birth, same size, normal light brown skin over it. Best name?', choices: [
        { text: 'Pilomatricoma', feedback: 'Rock-hard and later, median age 4 years.' },
        { text: 'Dermoid cyst', correct: true, feedback: 'Outer brow, from birth, stable: skin trapped in the suture line.' },
        { text: 'Deep hemangioma', feedback: 'It would have grown from week 3 and be warm and compressible.' },
        { text: 'Lymph node', feedback: 'There is none in the brow.' }] },
      { prompt: 'His parents ask whether it can stay. What do you say?', choices: [
        { text: 'Needle it to drain the fluid', feedback: 'It holds keratin and hair. Needling inflames it.' },
        { text: 'Remove tonight as an emergency', feedback: 'There is no hurry.' },
        { text: 'Planned removal, whole, by a surgeon', correct: true, feedback: 'It grows slowly and can rupture. Outer-brow ones are the lower-risk site; image if fixed, large, or nearer the temple or midline.' },
        { text: 'Propranolol to shrink it first', feedback: 'It is a cyst, not a vessel tumor.' }] },
      { prompt: 'The 13-year-old brother then shows a firm, painless lump deep in the calf, 6 cm, new since the fall. "Pulled muscle," he says. Which feature alone calls for an MRI?', data: [{ label: 'Size', value: '6 cm', flag: 'high' }], choices: [
        { text: 'It does not hurt', feedback: 'That neither worries nor reassures.' },
        { text: 'He plays football', feedback: 'It explains nothing.' },
        { text: 'Normal color of the skin above', feedback: 'Deep tumors do not change the skin.' },
        { text: 'Deep and over 5 cm', correct: true, feedback: 'Either one is enough. Growth within weeks is a third reason.' }] },
      { prompt: 'MRI shows a solid mass in the muscle that takes up contrast. Who takes the biopsy?', choices: [
        { text: 'You, with a punch, today', feedback: 'It will not reach and it soils the field.' },
        { text: 'The surgeon who will remove it', correct: true, feedback: 'The track of the needle is planned so that it is removed with the tumor.' },
        { text: 'Any radiologist, the first free slot', feedback: 'A wrong track can cost the limb-sparing operation.' },
        { text: 'Nobody: remove the mass at once', feedback: 'Unplanned excision leaves tumor behind.' }] },
    ] },
]);
const NOT_CONFIRMED: string[] = [
  'The AAP hemangioma guideline (Pediatrics 2019) was read through the AAFP summary and AAP news pages. That summary prints "hyperthyroidism" beside liver hemangiomas; the disease is consumptive hypothyroidism, as the liver paper states.',
  'Read as abstracts only: Tollefson 2012, Chang 2008, Haggstrom 2006, Baselga 2016, Horii 2011, the atenolol and nadolol trials, the rebound study, the 2007 ulcer study, the LUMBAR 2024 criteria, the GNAQ paper, the infant laser series, the trametinib trial, the two kaposiform hemangioendothelioma papers, the pyogenic granuloma series and the dermoscopy guidance for Spitz nevi.',
  'The growth curve of the hemangioma tool is a model fitted to three published points (fastest at 5.5 to 7.5 weeks, 80% at 3 months, shrinkage complete at a mean of 3.5 years). The later start of deep lesions and the speed of shrinking on propranolol are schematic.',
  'Spine ultrasound before about 3 months of age and MRI later for a lower-body hemangioma is common practice; no source read here states the age limit.',
  'Screening the eyes of children under 2 years with juvenile xanthogranuloma, the removal of Spitz nevi from about age 12, and the warning about steroid injection near the eye are common teaching, not checked in a primary source here.',
  'The link of multiple epidermoid cysts before puberty with Gardner syndrome, the spine scan before surgery on a lower-back lipoma, and lipoblastoma in toddlers are general teaching without a primary source read here.',
  'Vaccination on schedule and early warning of the anesthetist in childhood mastocytosis come from review articles, not from a trial.',
  'The propranolol planner sends infants under 8 weeks corrected age or under 3.5 kg to hospital for the first dose. That is common consensus practice; the exact cutoffs were not seen in a source opened here.',
  'The fading of the painted stain per laser session and the height of the mast cell welt over time are schematic.',
  'Rapamycin 3.9% gel: status and dates come from company releases of August and October 2026.',
];

export const DOMAIN: Domain = {
  sources: SOURCES, topics: [T1, T2, T3], questions: [...Q1, ...Q2, ...Q3], flashcards: [...F1, ...F2, ...F3], cases: [...C1, ...C2, ...C3], notConfirmed: NOT_CONFIRMED,
};
