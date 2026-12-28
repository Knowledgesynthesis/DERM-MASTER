import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in derm-work/verified-nb.md. Rules from copyrighted guidance are restated in our own words and cited. */
const SOURCES: Source[] = [
  { id: 'nb-aafp24', label: 'Snyder KAM and others. Newborn skin: part I. Common rashes and skin changes. Am Fam Physician 2024', year: 2024, url: 'https://www.aafp.org/pubs/afp/issues/2024/0300/newborn-skin-rashes-skin-changes.html', note: 'its table was not in the page served' },
  { id: 'nb-aafpbirth', label: 'Snyder KAM and others. Newborn skin: part II. Birthmarks. Am Fam Physician 2024', year: 2024, url: 'https://www.aafp.org/pubs/afp/issues/2024/0300/newborn-skin-birthmarks.html' },
  { id: 'nb-aafp08', label: "O'Connor NR and others. Newborn skin: part I. Common rashes. Am Fam Physician 2008", year: 2008, url: 'https://www.aafp.org/pubs/afp/issues/2008/0101/p47.html' },
  { id: 'nb-reginatto', label: 'de Araujo T, Schachner L. Benign vesicopustular eruptions in the neonate. An Bras Dermatol 2006', year: 2006, url: 'https://scielo.br/j/abd/a/ygXxrS5yDRfjMkbBDYG3sJf/?lang=en' },
  { id: 'nb-thai19', label: 'Techasatian L and others. Neonatal birthmarks: a prospective survey in 1000 neonates. Glob Pediatr Health 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6442070' },
  { id: 'nb-acne13', label: 'Eichenfield LF and others. Evidence-based recommendations for the diagnosis and treatment of pediatric acne. Pediatrics 2013', year: 2013, url: 'https://pubmed.ncbi.nlm.nih.gov/23637225/', note: 'read in a university teaching copy' },
  { id: 'nb-who22', label: 'WHO recommendations on maternal and newborn care for a positive postnatal experience, 2022', year: 2022, url: 'https://bigg-rec.bvsalud.org/en/recommendations/bed9f16c6190ea4937736656008c329971ffaa6d', note: 'recommendations read one by one in the PAHO/WHO database' },
  { id: 'nb-umbil21', label: 'Management of umbilical granuloma in infants. Aust J Gen Pract 2021', year: 2021, url: 'https://www1.racgp.org.au/ajgp/2021/august/management-of-umbilical-granuloma-in-infants' },
  { id: 'nb-bili23', label: 'Neonatal hyperbilirubinemia: evaluation and treatment. Am Fam Physician 2023', year: 2023, url: 'https://aafp.org/pubs/afp/issues/2023/0500/neonatal-hyperbilirubinemia.html' },
  { id: 'nb-rutter79', label: 'Rutter N, Hull D. Water loss from the skin of term and preterm babies. Arch Dis Child 1979', year: 1979, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1545609', note: 'abstract' },
  { id: 'nb-agren', label: 'Ågren J and others. Transepidermal water loss in extremely preterm infants. Pediatr Res 1997', year: 1997, url: 'https://www.nature.com/articles/pr19972439' },
  { id: 'nb-periviable', label: 'Mishra U and others. Thermoregulation, incubator humidity, and skincare practices in ultra-low birth weight infants. World J Pediatr 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11269412' },
  { id: 'nb-rchhumid', label: "Royal Children's Hospital Melbourne: Environmental humidity for premature neonates", year: 2025, url: 'https://www.rch.org.au/rchcpg/hospital_clinical_guideline_index/Environmental_humidity_for_premature_neonates/' },
  { id: 'nb-rchskin', label: "Royal Children's Hospital Melbourne: Neonatal and infant skin care", year: 2025, url: 'https://www.rch.org.au/rchcpg/hospital_clinical_guideline_index/neonatal___infant_skin_care/' },
  { id: 'nb-cochrane21', label: 'Cleminson J, McGuire W. Topical emollient for preventing infection in preterm infants. Cochrane Database Syst Rev 2021', year: 2021, url: 'https://www.cochrane.org/evidence/CD001150_topical-emollient-preventing-infection-preterm-infants', note: 'summary page' },
  { id: 'nb-chloraprep', label: 'FDA label: ChloraPrep (chlorhexidine 2% and isopropyl alcohol 70%)', year: 2014, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2014/020832Orig1s034,%20021555Orig1s019lbl.pdf' },
  { id: 'nb-emla', label: 'FDA label: EMLA cream (lidocaine 2.5% and prilocaine 2.5%)', year: 2018, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2018/019941s021lbl.pdf' },
  { id: 'nb-jhhsv', label: "Johns Hopkins All Children's Hospital: Neonatal herpes simplex pathway, June 2025", year: 2025, url: 'https://www.hopkinsmedicine.org/-/media/files/allchildrens/clinical-pathways/nicu-neonatal-herpes-simplex-simplex-infection-evaluation-and-management-clinical-pathway-06-10-2025.pdf' },
  { id: 'nb-pinninti', label: 'Harris JB, Holmes AP. Neonatal herpes simplex viral infections and acyclovir: an update. J Pediatr Pharmacol Ther 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5410863' },
  { id: 'nb-acylabel', label: 'DailyMed: Acyclovir oral suspension 200 mg/5 mL', year: 2025, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=37761c4f-4378-472e-a41b-6a1d40575cb7' },
  { id: 'nb-cdcsyph', label: 'CDC STI Treatment Guidelines: Congenital syphilis', year: 2021, url: 'https://www.cdc.gov/std/treatment-guidelines/congenital-syphilis.htm' },
  { id: 'nb-ccc17', label: 'Kaufman DA and others. Congenital cutaneous candidiasis: prompt systemic treatment is associated with improved outcomes in neonates. Clin Infect Dis 2017', year: 2017, url: 'https://pubmed.ncbi.nlm.nih.gov/28158439/', note: 'abstract' },
  { id: 'nb-varizig', label: 'CDC. Updated recommendations for use of VariZIG. MMWR 2013', year: 2013, url: 'https://www.cdc.gov/mmwr/preview/mmwrhtml/mm6228a4.htm' },
  { id: 'nb-listeria', label: 'MSD Manual Professional: Neonatal listeriosis', year: 2025, url: 'https://www.msdmanuals.com/professional/pediatrics/infections-in-neonates/neonatal-listeriosis' },
  { id: 'nb-ip', label: 'NHS England GeNotes: Incontinentia pigmenti', year: 2024, url: 'https://www.genomicseducation.hee.nhs.uk/genotes/knowledge-hub/incontinentia-pigmenti/' },
  { id: 'nb-nle', label: 'Sukumaran S and others. Cutaneous neonatal lupus erythematosus: a case report. Cureus 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8933254' },
  { id: 'nb-pg14', label: 'Huilaja L and others. Gestational pemphigoid. Orphanet J Rare Dis 2014', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4154519' },
  { id: 'nb-muffin19', label: 'Shah VH and others. Blueberry muffin baby with cytomegalovirus hepatitis. Indian Dermatol Online J 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6536056' },
  { id: 'nb-muffin25', label: 'Gunadi JW and others. Pathophysiological insights and diagnostic challenges associated with blueberry muffin baby. World Acad Sci J 2026', year: 2026, url: 'https://www.spandidos-publications.com/10.3892/wasj.2025.417/download' },
  { id: 'nb-cdccmv', label: 'CDC: Laboratory testing for CMV and congenital CMV', year: 2024, url: 'https://cdc.gov/cytomegalovirus/php/laboratories/index.html' },
  { id: 'nb-neuroblast', label: 'Kumar M and others. Blueberry muffin baby: an unusual presentation of infantile neuroblastoma. Indian J Med Paediatr Oncol 2018', year: 2018, url: 'https://www.ijmpo.org/assets/articles/2018/pdf/ijmpo.ijmpo_183_17.pdf' },
  { id: 'nb-diapersp', label: 'StatPearls: Diaper dermatitis', year: 2024, url: 'https://www.ncbi.nlm.nih.gov/books/NBK559067/' },
  { id: 'nb-diaper14', label: 'Gagnon AL and others. A review of diaper dermatitis: clinical features, diagnosis, and management. Consultant 2014', year: 2014, url: 'https://www.consultant360.com/articles/review-diaper-dermatitis-clinical-features-diagnosis-and-management' },
  { id: 'nb-diaperspectrum', label: 'Contemporary Pediatrics: Looking at the spectrum of diaper dermatitis', year: 2018, url: 'https://www.contemporarypediatrics.com/view/looking-at-the-spectrum-of-diaper-dermatitis' },
  { id: 'nb-perianal', label: 'Perianal streptococcal dermatitis. Am Fam Physician 2000', year: 2000, url: 'https://www.aafp.org/pubs/afp/issues/2000/0115/p391.html' },
  { id: 'nb-zincsp', label: 'StatPearls: Acrodermatitis enteropathica', year: 2024, url: 'https://www.ncbi.nlm.nih.gov/books/NBK441835/' },
  { id: 'nb-lch14', label: 'Simko SJ and others. Differentiating skin-limited and multisystem Langerhans cell histiocytosis. J Pediatr 2014', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4254414' },
  { id: 'nb-lotrisone', label: 'FDA label: Lotrisone cream (clotrimazole 1% and betamethasone dipropionate 0.05%)', year: 2018, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2018/018827s049lbl.pdf' },
  { id: 'nb-cmnatlas', label: 'An atlas of lumps and bumps, part 41: Congenital melanocytic nevi. University of Calgary copy, Consultant', year: 2024, url: 'https://cumming.ucalgary.ca/sites/default/files/teams/82/communications/An%20atlas%20of%20lumps%20and%20bumps%20%5BPart%2041%5D%5BCongenital%20melanocytic%20nevi%5D.pdf', note: 'review; growth factors trace to Krengel 2013, not read in full' },
  { id: 'nb-cmndutch', label: 'Fledderus AC and others. Congenital melanocytic naevi. JEADV Clin Pract 2025', year: 2025, url: 'https://pure.eur.nl/ws/portalfiles/portal/204511735/Congenital_Melanocytic_Naevi.pdf' },
  { id: 'nb-kinsler17', label: 'Kinsler VA and others. Melanoma in congenital melanocytic naevi. Br J Dermatol 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5484991' },
  { id: 'nb-waelchli', label: 'Waelchli R and others. Classification of neurological abnormalities in children with congenital melanocytic naevus syndrome. Br J Dermatol 2015', year: 2015, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4737261' },
  { id: 'nb-nf21', label: 'Legius E and others. Revised diagnostic criteria for neurofibromatosis type 1 and Legius syndrome. Genet Med 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8354850' },
  { id: 'nb-cals', label: 'StatPearls: Café-au-lait macules', year: 2024, url: 'https://www.statpearls.com/point-of-care/18754' },
  { id: 'nb-calnf25', label: 'Santangelo A and others. Café-au-lait macules in neurofibromatosis type 1: birthmark or biomarker? Cancers 2025', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12071096/' },
  { id: 'nb-tsc', label: 'TSC Alliance: Diagnostic criteria for tuberous sclerosis complex', year: 2021, url: 'https://www.tscalliance.org/understanding-tsc/diagnosis-criteria/' },
  { id: 'nb-melano23', label: 'Romagnuolo M and others. Extensive and persistent dermal melanocytosis in a carrier of mucopolysaccharidosis type IIIC. Children 2023', year: 2023, url: 'https://www.mdpi.com/2227-9067/10/12/1920/html' },
  { id: 'nb-sebaceus21', label: 'Mitchell DC and others. A rare case of porocarcinoma and trichoblastoma arising in a nevus sebaceus. Case Rep Dermatol Med 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7946472', note: 'case report with review' },
  { id: 'nb-acc', label: 'StatPearls: Aplasia cutis congenita', year: 2024, url: 'https://www.ncbi.nlm.nih.gov/books/NBK535403/' },
  { id: 'nb-nasal', label: 'Van Wyhe RD and others. Midline craniofacial masses in children. Semin Plast Surg 2016', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5115923' },
  { id: 'nb-dimple19', label: 'Shields LBE and others. Importance of physical examination and imaging in the detection of tethered cord syndrome. Glob Pediatr Health 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6563391' },
  { id: 'nb-tags12', label: 'AAFP Clinical Inquiries: Preauricular skin lesions and renal imaging. Am Fam Physician 2012', year: 2012, url: 'https://www.aafp.org/pubs/afp/issues/2012/0515/p993.html' },
  { id: 'nb-scfn22', label: 'Frank L and others. Subcutaneous fat necrosis in newborns: systematic review of case reports. Mol Cell Pediatr 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9700527/' },
  { id: 'nb-scfn21', label: 'Chrysaidou K and others. Subcutaneous fat necrosis and hypercalcemia with nephrocalcinosis in infancy. Children 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8151818/' },
];

const Q = (topic: string, n: number, answer: number, src: string[], stem: string, choices: string[], why: string): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src });
const FC = (topic: string, rows: [string, string][]): Flashcard[] => rows.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
const fact = (title: string, src: string[], body: string, extra: Partial<Fact> = {}): Fact => ({ title, body, src, ...extra });
/** Rotates the choices so that the right one has no fixed place. */
const spread = (c: CaseFile, n: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const k = (i * 2 + n) % s.choices.length; return { ...s, choices: [...s.choices.slice(k), ...s.choices.slice(0, k)] }; }) });
const spreadAll = (list: CaseFile[]) => list.map(spread);
const NOT_CONFIRMED: string[] = [
  'Newborn skin: the table of the 2024 AAFP article was not in the page served; days, sites and smears come from the 2008 AAFP article and a 2006 review.',
  'Acne by age: the 2013 pediatric acne recommendations were read in a university teaching copy; only the abstract is on PubMed.',
  'Preterm skin: thickness in the drawing shows a trend. Only the water-loss figures are measured, in small groups of babies from 1979 and 1997.',
  'Neonatal herpes: the AAP report and the Red Book were not opened; doses, days and suppression come from the 2025 Johns Hopkins All Children\'s pathway and a 2017 open review.',
  'Neonatal varicella and the ampicillin plus gentamicin start for sepsis: treatment lines are common practice, checked only for VariZIG (CDC) and Listeria (MSD Manual).',
  'Incontinentia pigmenti: the advice to examine the retina within days is standard teaching; the page read names the retinal disease but gives no schedule.',
  'Neonatal lupus: figures come from one open case report with review.',
  'Perianal strep: the length of oral treatment (10 days) is usual practice for group A strep; the AAFP page gives the dose but no length for amoxicillin.',
  'Kawasaki disease: early perineal peeling is taught here as a pointer; its source is in the Kawasaki topic.',
  'Congenital nevus growth factors (1.7, 2.8, 3.3) trace to the 2013 consensus of Krengel and others; they were read in an open review.',
  'Subcutaneous fat necrosis: no source gives a fixed interval for calcium checks; the weekly to monthly plan here is a practical reading of the published timing.',
  'Nevus sebaceus: tumor rates of 10 to 21% come from removed lesions and overstate the risk; no prospective study exists.',
];

/* ─────────────────────────── 1. normal newborn skin ─────────────────────────── */
const NT = 'newborn-transient';
const T1: Topic = {
  id: NT, name: 'Normal newborn skin and passing rashes', short: 'Newborn skin', pillar: 'children', hue: 30, icon: 'Baby',
  oneLiner: 'Most newborn rashes pass on their own. Know the day, the place and the shape, and the few that must not be reassured.',
  bigIdeas: [
    'Three questions sort most rashes in the nursery: Is the baby well? What day is it? Do the lesions spare palms and soles?',
    'Erythema toxicum comes on day 2 with red blotches and eosinophils. Pustular melanosis is there at birth with no redness and neutrophils.',
    'On dark skin, redness reads as dusky violet, gray or simply darker skin. Look for the pustule, the scale and the shape, and use side light.',
    'Chart dermal melanocytosis on day 1 with size and site. It is the birthmark most often mistaken for a bruise.',
    'Below 30 weeks the skin is a leak, not a wall: water goes out, and germs, antiseptics and tape glue get in.',
    'Good skin care is mostly leaving things alone: vernix on, first bath after 24 hours, a dry cord, no soap.',
  ],
  tools: ['newborn-clock', 'preterm-skin'],
  facts: [
    fact('Words you need', ['nb-aafp08', 'nb-reginatto', 'nb-rchskin'], '- Vernix caseosa: the white, greasy coat of the term baby. Leave as much on as you can.\n- Lanugo: fine, soft fetal hair on back and shoulders, plentiful in preterm babies.\n- Milium: a pinhead cyst full of keratin, just under the surface.\n- Miliaria: sweat trapped by a blocked duct.\n- Cephalic pustulosis: small papules and pustules on a newborn face, also called neonatal acne.\n- Acrocyanosis: blue hands and feet with a pink tongue.\n- Periderm: the single cell layer that covers the fetus before a real epidermis forms.'),
    fact('Erythema toxicum', ['nb-aafp08', 'nb-reginatto', 'nb-thai19'], 'Blotchy macules 1 to 3 cm wide with a small papule or pustule in the center, on face, trunk, buttocks and upper limbs. Palms and soles stay clear.\n- When: usually day 2 or 3, possible from birth to 2 weeks; a crop fades in 5 to 7 days.\n- How often: 22% of 1,000 Thai newborns; older US estimates 40 to 70%.\n- Dark skin: the blotch is dusky violet or hard to see, so the tiny yellow pustule does the work.\n- Smear, only if in doubt: eosinophils and no organisms.\n- Treatment: none.'),
    fact('Transient neonatal pustular melanosis', ['nb-aafp08', 'nb-reginatto'], 'Pustules present at birth, 2 to 3 mm, on skin that is not red. They break within a day or two and leave a brown freckle with a white ring of scale (a collarette).\n- About 5% of Black newborns and under 1% of white newborns.\n- Chin, neck, forehead, back, buttocks; palms and soles can be involved.\n- Smear: neutrophils, few eosinophils, no organisms.\n- The freckles fade over 3 to 4 weeks, sometimes longer. No treatment, no antibiotics.'),
    fact('Milia and sebaceous hyperplasia', ['nb-aafp08', 'nb-aafp24', 'nb-thai19'], 'Milia are firm white 1 to 2 mm dots on nose, cheeks, chin and forehead, present at birth in 16.5 to 50% of babies. They drop out in the first month, a few in the second or third.\nSebaceous hyperplasia is a carpet of even yellow pinpoints at the pores of the nose (61% of Thai newborns), driven by the mother\'s androgens. Neither has redness, and neither is acne.'),
    fact('Miliaria: the depth of the block sets the look', ['nb-aafp08', 'nb-reginatto'], '- Crystallina: block in the stratum corneum. Clear dewdrops that wipe off, no redness, forehead and upper trunk.\n- Rubra: block in the living epidermis. Prickly 1 to 3 mm papules, not on hair follicles, usually after the second week; violet-brown or skin-colored bumps on dark skin.\n- Profunda: block near or in the dermis. Firm skin-colored papules, rare in babies.\nAll of them need the same thing: a cooler, less wrapped baby.'),
    fact('Newborn bumps on the face: four ages of acne', ['nb-acne13', 'nb-aafp08'], '- Birth to 6 weeks: neonatal cephalic pustulosis, up to 20%. Papules and pustules, no comedones, linked to Malassezia yeast. Water and time; ketoconazole 2% cream if there are many.\n- From about 6 weeks to 1 year: infantile acne. Boys more than girls, true blackheads, can scar. Treat with topical drugs; no work-up if growth and genitals are normal.\n- 1 to under 7 years: mid-childhood acne. Never normal: send to pediatric endocrinology.\n- 7 years and up: preadolescent acne, see [[acne]].'),
    fact('Color tricks of the circulation', ['nb-aafp08', 'nb-aafp24'], '- Cutis marmorata: a lacy red-blue or violet-brown net on trunk and limbs that clears on warming.\n- Harlequin color change: the lower half of the body turns dark red while the upper half pales, with a ruler-straight midline. Up to 10% of term babies, days 2 to 5, for 30 seconds to 20 minutes. It ends with crying or movement and has nothing to do with harlequin ichthyosis.\n- Acrocyanosis: blue hands and feet in the first day or two. Check the tongue: blue there is central cyanosis.'),
    fact('Flat marks to name on day 1', ['nb-thai19', 'nb-melano23', 'nb-aafpbirth'], '- Salmon patch (nevus simplex): blanching pink-red patch on glabella, eyelids or nape, 36% of Thai newborns. A one-sided patch on the forehead or upper lid belongs to [[vascular-malformations]].\n- Dermal melanocytosis: flat slate-blue patch over sacrum and buttocks, 67% of Thai newborns and most common in Asian and Black babies. No work-up. Write down size and site, because it looks like a bruise but does not turn yellow or green and does not hurt. See [[birthmarks]].'),
    fact('Jaundice on dark skin', ['nb-bili23'], 'The eye misses jaundice, and misses more of it on darker skin. Look at the sclerae and the gums, then measure.\n- Every baby born at 35 weeks or later: transcutaneous or serum bilirubin at 24 to 48 hours, or before discharge if that is sooner.\n- Yellow in the first 24 hours points to hemolysis: measure at once.', { updated: 'AAP 2022' }),
    fact('Care of the term baby', ['nb-who22', 'nb-rchskin'], '- First bath: not before 24 hours of age (WHO 2022, low-certainty evidence). About 5 minutes in water at 37 to 37.5 °C.\n- Cleanser, if any: pH 5.5 to 7, no perfume.\n- Cord: clean and dry.\n- Emollient: no routine use in healthy term babies. Peeling after 40 weeks needs nothing.\n- Sucking blister on a wrist or lip within reach of the mouth: petrolatum.', { updated: 'WHO 2022' }),
    fact('Umbilical granuloma: try table salt', ['nb-umbil21'], 'A moist, pink-red, painless lump after the cord falls. A pinch of table salt twice a day cleared more than 90% in five studies and 54 to 80% in two. Recipes differ: 2 days in UK practice, up to 7 days in trials.\nSilver nitrate also works but burns normal skin; ring the lump with petrolatum first.\nUrine or stool from the navel, or a lump that will not shrink, means a patent urachus or bowel duct: refer.', { varies: true }),
    fact('Preterm skin: the numbers', ['nb-rutter79', 'nb-agren', 'nb-periviable', 'nb-rchhumid'], 'Water loss through the skin, per m² each hour:\n- Term: about 6 g.\n- Under 30 weeks, days 1 to 4: about 32 g, and still raised at 2 weeks.\n- 25 weeks, day 1: 59 g, ten times term.\nHumidity slows it. Melbourne uses 80% for a week in babies born under 30 weeks, then 5 points less each day, off by day 15. Other units start at 60 to 95%. Too long delays the corneum and feeds microbes.', { varies: true }),
    fact('What not to put on preterm skin', ['nb-chloraprep', 'nb-rchskin', 'nb-emla', 'nb-cochrane21'], '- Chlorhexidine in alcohol burns, worst under 30 weeks and in the first 2 weeks. Small volume, no pooling, rinse off.\n- Film dressings and strong tape: not under 28 weeks. Leave tape on 24 hours, peel low and slow, silicone remover only.\n- Lidocaine-prilocaine: not for babies born under 37 weeks.\n- Olive and mustard oil: they weaken the barrier.\n- Other oils (sunflower, coconut): invasive infection RR 0.71 (95% CI 0.52 to 0.96) in pooled trials of preterm babies, low certainty, no effect on death. Creams did not help (RR 1.13, 0.97 to 1.31).', { varies: true }),
  ],
  traps: [
    'Reassuring a rash in a baby who is sleepy, cold, febrile or feeding badly. The baby outranks the rash.',
    'Calling pustules at birth "infection" in a well Black baby with collarettes and brown freckles, and starting a septic work-up.',
    'Judging bilirubin by eye.',
    'Mistaking dermal melanocytosis for a bruise, or missing a bruise because "it must be that". Chart it on day 1.',
    'Thick ointment on miliaria: it plugs more ducts.',
    'Treating a 3-year-old with "baby acne". Acne between 1 and 7 years needs an endocrine work-up.',
  ],
};
const Q1: Question[] = [
  Q(NT, 1, 2, ['nb-aafp08', 'nb-reginatto'], 'A 2-day-old term girl with light brown skin has blotchy macules 2 cm wide on chest and thighs, each with a pinpoint yellow pustule. Palms and soles are clear. She feeds well and is afebrile. What would a smear of a pustule show?', ['Gram-positive cocci in clusters', 'Multinucleated giant cells', 'Many eosinophils, no organisms', 'Neutrophils without any organisms', 'Yeast and pseudohyphae'], 'This is erythema toxicum: day 2, blotch with a central pustule, clear palms and soles. Eosinophils fill the pustule. Neutrophils without organisms fit pustular melanosis, which is present at birth without redness. Cocci mean staphylococcal infection and giant cells mean herpes, both unlikely in this pattern.'),
  Q(NT, 2, 0, ['nb-aafp08', 'nb-reginatto'], 'At birth a well term boy with dark brown skin has fragile 3 mm pustules on chin, neck and lower back. Others have opened, leaving dark freckles with a fine white ring. The skin between them is normal. What do you do?', ['Explain it and give no treatment', 'Blood culture and ampicillin', 'Acyclovir after an HSV PCR', 'Topical mupirocin for 5 days', 'KOH and topical nystatin'], 'Pustules at birth without redness, collarettes and brown freckles in a well baby are transient neonatal pustular melanosis, seen in about 5% of Black newborns. It clears by itself; the freckles take weeks. Staphylococcal blisters come after day 2, and herpes comes in groups on an inflamed base.'),
  Q(NT, 3, 3, ['nb-aafp08'], 'A nurse calls about a 3-day-old. Lying on his side, the lower half of his body went deep red and the upper half pale, with a sharp line down the middle. Ten minutes later he cried and it vanished. What is the best response?', ['Echocardiogram today', 'Refer to genetics for ichthyosis', 'Upper and lower limb saturations', 'Reassure and carry on', 'Blood culture and lactate'], 'Harlequin color change affects up to 10% of term babies between days 2 and 5, lasts 30 seconds to 20 minutes and ends with movement or crying. It shares only the name with harlequin ichthyosis, a severe scaling disease present at birth. A well baby needs no cardiac or sepsis work-up for it.'),
  Q(NT, 4, 1, ['nb-acne13'], 'A 3-year-old girl has had blackheads and papules on her cheeks for 4 months. Her growth has crossed two percentiles upward. What is the next step?', ['Ketoconazole 2% cream', 'Endocrine evaluation', 'Reassure, clears by age 4', 'Benzoyl peroxide only', 'Oral erythromycin'], 'Acne between 1 and under 7 years is mid-childhood acne and is never normal: it needs a search for androgens from adrenal glands or gonads, and fast growth makes that more urgent. Ketoconazole is for cephalic pustulosis in the first 6 weeks. Treating the skin alone would miss a tumor or adrenal hyperplasia.'),
  Q(NT, 5, 4, ['nb-chloraprep', 'nb-rchskin'], 'A baby born at 25 weeks needs an umbilical line on day 1. Which plan protects the skin best?', ['2% chlorhexidine in alcohol, left to dry in the flanks', 'Povidone-iodine scrub under an occlusive drape', 'Film dressing over the whole abdomen', 'Olive oil massage, then alcohol wipes', 'Minimal antiseptic, no pooling, then rinse with sterile water'], 'Skin under 30 weeks burns and absorbs. The smallest volume of antiseptic, no pooling and a sterile water rinse limit the injury. The US chlorhexidine label warns of burns in premature infants. Film dressings strip skin under 28 weeks, and olive oil weakens the barrier.'),
  Q(NT, 6, 1, ['nb-melano23', 'nb-aafpbirth'], 'A 2-month-old with brown skin comes to you with a flat, slate-blue, 6 cm patch over the sacrum. It is not tender and does not blanch. The newborn record says nothing about it. The rest of the exam is normal. What is the best step?', ['Skeletal survey today', 'Photograph, measure and chart it, look again', 'Coagulation studies', 'Skin biopsy', 'MRI of the spine'], 'Site, color, painlessness and age fit dermal melanocytosis, commonest in Asian and Black babies. Charting it with a photograph protects the family from a false alarm: a bruise changes color within days, this does not. It is not a marker of spinal disease and needs no biopsy. A skeletal survey is for unexplained injury.'),
  Q(NT, 7, 2, ['nb-bili23'], 'A 20-hour-old term boy with very dark skin looks "a normal color" to the team, but his gums look yellow when pressed. What next?', ['Recheck by eye at 48 hours', 'Sunlight at the window', 'Measure bilirubin now', 'Wait for the discharge screen', 'Stop breastfeeding for a day'], 'Jaundice is easy to miss on dark skin; gums and sclerae show it better. Yellow before 24 hours suggests hemolysis and needs a bilirubin level now, not at the routine 24 to 48 hour screen. Sunlight is not a treatment, and stopping the breast delays care without helping.'),
];
const F1 = FC(NT, [
  ['Erythema toxicum: smear, day, sites spared', 'Eosinophils; day 2 to 3 (birth to 2 weeks); spares palms and soles.'],
  ['Transient neonatal pustular melanosis in one line', 'Pustules at birth without redness, then collarettes and brown freckles; neutrophils; about 5% of Black newborns.'],
  ['Miliaria crystallina, rubra, profunda: level of the block', 'Stratum corneum; living epidermis; dermo-epidermal junction or dermis.'],
  ['Harlequin color change: days and duration', 'Days 2 to 5; 30 seconds to 20 minutes; stops with crying or movement.'],
  ['Neonatal cephalic pustulosis against infantile acne', 'Birth to 6 weeks, no comedones, clears alone. From about 6 weeks, comedones, can scar, treat.'],
  ['Acne at age 1 to under 7 years', 'Mid-childhood acne: refer for androgen excess work-up.'],
  ['First bath after birth (WHO 2022)', 'At least 24 hours after birth in a healthy term newborn.'],
  ['Skin water loss: term against 25 weeks on day 1', 'About 6 against 59 g per m² per hour.'],
  ['Periderm', 'The single cell layer covering the fetus before the epidermis matures; all there is at 22 to 24 weeks.'],
  ['Where to look for jaundice on dark skin', 'Sclerae and gums. Then measure TcB or TSB.'],
]);
const C1 = spreadAll([
  { id: `case-${NT}-1`, topic: NT, title: 'Pustules in the delivery room', setting: 'Well-baby nursery, 2 hours of age', src: ['nb-aafp08', 'nb-reginatto', 'nb-aafp24', 'nb-who22'], takeaway: 'Pustules at birth, no redness, collarettes and brown freckles in a well baby: pustular melanosis. Name it, chart it, leave it.',
    steps: [
      { prompt: 'A term boy with dark brown skin was born 2 hours ago. The nurse is worried about "infected spots": 2 to 3 mm pustules on chin, neck and lumbar skin, and brown freckles with a white scaly rim. What do you check first?', data: [{ label: 'Temperature', value: '36.8 °C' }, { label: 'Heart rate', value: '138/min' }, { label: 'Feeding', value: 'latched well' }], choices: [
        { text: 'How the baby looks and the mother\'s infection history', correct: true, feedback: 'Right. A well baby and a clean history (herpes, syphilis, fever, long rupture of membranes) carry most of the weight.' },
        { text: 'C-reactive protein and a blood culture, then decide', feedback: 'A CRP at 2 hours is hard to read and does not name a rash.' },
        { text: 'A swab for HSV PCR from every pustule', feedback: 'Herpes at birth is rare and its blisters are grouped on an inflamed base. History and exam come first.' }] },
      { prompt: 'The mother is well, syphilis test negative at delivery, no herpes. The skin around each pustule looks the same as the rest. Which finding best separates this from erythema toxicum?', choices: [
        { text: 'The pustules are only 2 to 3 mm across', feedback: 'Both are small.' },
        { text: 'No red or dusky blotch around them', correct: true, feedback: 'Yes. No inflamed base, present at birth, brown marks with collarettes. Erythema toxicum has blotches and starts around day 2.' },
        { text: 'They sit on the trunk', feedback: 'Both can sit on the trunk. Palms and soles would favor pustular melanosis.' }] },
      { prompt: 'The resident wants certainty and opens one pustule for a Wright stain. What do you expect?', choices: [
        { text: 'Sheets of eosinophils', feedback: 'That is erythema toxicum.' },
        { text: 'Gram-positive cocci in clusters', feedback: 'That would be staphylococcal pustulosis, which appears after day 2.' },
        { text: 'Neutrophils without organisms', correct: true, feedback: 'Right, with an occasional eosinophil.' }] },
      { prompt: 'The parents ask about the brown freckles and the first bath.', choices: [
        { text: 'The marks fade in weeks; bathe after 24 hours', correct: true, feedback: 'Yes. Freckles fade over 3 to 4 weeks, at times months. First bath at 24 hours or later.' },
        { text: 'The marks are permanent scars; bathe today', feedback: 'They are pigment, not scars, and the bath can wait.' },
        { text: 'The marks need hydroquinone 2% from week 6', feedback: 'Never needed here, and wrong for a baby.' }] },
    ] },
  { id: `case-${NT}-2`, topic: NT, title: '24 weeks, day 1: keep the water in', setting: 'NICU admission', src: ['nb-rutter79', 'nb-agren', 'nb-periviable', 'nb-rchhumid', 'nb-rchskin', 'nb-chloraprep'], takeaway: 'Under 30 weeks: humidity from the start with a stop date, minimal antiseptic rinsed off, gentle tape, water only.',
    steps: [
      { prompt: 'A girl born at 24 weeks, 620 g, is 3 hours old. Her skin is thin, shiny and gelatinous; veins show through. The sodium rises.', data: [{ label: 'Sodium', value: '151 mmol/L', flag: 'high' }, { label: 'Weight change', value: '-6%', flag: 'low' }, { label: 'Incubator humidity', value: '40%', flag: 'low' }], choices: [
        { text: 'Give more sodium with the fluids', feedback: 'She is losing water, not salt. More sodium makes it worse.' },
        { text: 'Raise the humidity and the free water', correct: true, feedback: 'Yes. Evaporation at 25 weeks was measured at 59 g per m² per hour, ten times term.' },
        { text: 'Rub petrolatum over the whole body twice a day', feedback: 'At 750 g or less, routine emollient has been linked with infection. Humidity is the first tool.' }] },
      { prompt: 'Which humidity plan fits the Melbourne guideline?', choices: [
        { text: '80% for 7 days, then 5 points down a day', correct: true, feedback: 'Right, off on day 15. Some centers start higher at this age. Sodium and temperature guide you.' },
        { text: '95% from birth until the day of discharge', feedback: 'Too long at high humidity delays the corneum and favors microbes.' },
        { text: '50% throughout', feedback: 'Too dry for the first week at this age.' }] },
      { prompt: 'She needs a central line. How do you prepare the skin?', choices: [
        { text: 'Generous chlorhexidine in alcohol, then a warm mattress', feedback: 'Pooled alcohol under a warm baby is how full-thickness burns happen.' },
        { text: 'No antiseptic at all', feedback: 'Line infection kills too. Use it sparingly.' },
        { text: 'Smallest volume, no pooling, rinse with sterile water', correct: true, feedback: 'Yes. The US label asks for care in premature babies; burns are likeliest under 30 weeks and in the first 2 weeks.' }] },
      { prompt: 'The line dressing must be changed the next morning. The film sticks hard.', choices: [
        { text: 'Pull straight up, quickly', feedback: 'This strips the epidermis.' },
        { text: 'Use the solvent remover from adult surgery', feedback: 'Solvents are absorbed and irritate.' },
        { text: 'Low and slow with water and paraffin', correct: true, feedback: 'Right. Better still: no film dressing under 28 weeks, and leave tape for at least 24 hours.' }] },
    ] },
]);

/* ─────────────────────────── 2. blisters, pustules, danger signs ─────────────────────────── */
const NB = 'newborn-blisters';
const T2: Topic = {
  id: NB, name: 'Blisters, pustules and danger signs', short: 'NB blisters', pillar: 'children', hue: 0, icon: 'Flame',
  oneLiner: 'A blister in the first six weeks is herpes until a PCR, or a very typical picture in a very well baby, says it is not.',
  bigIdeas: [
    'Look at the baby, then the shape, then the mother. Grouped blisters, an ill baby or a mother with first-episode herpes each earn acyclovir before results.',
    'A third of babies with herpes of the brain or many organs never show a blister. Clear skin does not rule it out.',
    'Palms and soles that blister or peel at birth: congenital syphilis first, then candidiasis and epidermolysis bullosa.',
    'Blisters in lines on limbs are incontinentia pigmenti. The eye exam is the urgent part.',
    'Blue-purple spots at birth are blood being made in the skin, or tumor. Soft and many: infection or anemia. Firm nodules: smear and biopsy.',
  ],
  tools: ['neonate-blister', 'hsv-dose', 'muffin-workup'],
  facts: [
    fact('Words you need', ['nb-reginatto', 'nb-muffin19', 'nb-jhhsv'], '- Vesicle: blister under 1 cm. Bulla: larger. Pustule: filled with neutrophils or eosinophils, infected or not.\n- SEM disease: herpes limited to skin, eyes and mouth.\n- Vertical transmission: from mother to baby, in the womb, at birth or after.\n- TORCH: toxoplasma, other (syphilis, varicella, parvovirus), rubella, CMV, herpes.\n- Dermal erythropoiesis: red cells made in the skin after birth, the usual tissue behind a blueberry muffin rash.\n- Collodion membrane: a tight, shiny film over the newborn, see [[ichthyosis]].'),
    fact('The three forms of neonatal herpes', ['nb-jhhsv', 'nb-pinninti'], '- Skin, eye, mouth: about 45%. Grouped 2 to 4 mm blisters on a red or dusky violet base, often on the scalp or the part that led at birth. Peak in weeks 2 and 3.\n- Brain: about 30%. Seizures, sleepiness, poor feeding, with or without blisters. Weeks 2 and 3.\n- Disseminated: about 25%. Looks like bacterial sepsis with liver failure and low platelets, in the first 2 weeks. Nearly 30% die in spite of treatment.\nOnset can be as late as 6 weeks. Frequency: 1 in 3,000 to 20,000 births.'),
    fact('Who catches herpes', ['nb-pinninti', 'nb-jhhsv'], 'The mother\'s first genital infection near delivery carries a 25 to 60% risk to the baby, because she has no antibody to pass on. A recurrence carries about 2%.\nMost mothers do not know they have it. A baby without signs, born to a mother with a first infection, gets swabs and blood PCR at about 24 hours and 10 days of IV acyclovir.'),
    fact('Herpes work-up, in order', ['nb-jhhsv'], '- Swabs for PCR: eyes, nose, mouth, rectum, and the base of an opened blister.\n- Blood HSV PCR (positive in any form, so it does not by itself mean disseminated).\n- CSF: cells, protein, HSV PCR. If negative and brain disease is likely, repeat in the first week.\n- ALT, CBC with platelets, creatinine.\nStart acyclovir once the samples are taken; do not wait for results, and do not wait for a difficult lumbar puncture.', { updated: 'Pathway 2025' }),
    fact('Acyclovir: dose and days', ['nb-jhhsv', 'nb-acylabel'], '- 20 mg/kg per dose IV every 8 hours (60 mg/kg a day). Below 30 weeks postmenstrual age: every 12 hours.\n- 14 days for skin, eye, mouth. 21 days for brain. At least 21 days for disseminated.\n- Brain disease: repeat the lumbar puncture near day 19 to 20. PCR still positive: 7 more days, then test again.\n- Then 300 mg/m² by mouth 3 times a day for 6 months, for every form. Suspension 200 mg/5 mL. Neutrophils at 2 and 4 weeks, then monthly.\n- On IV drug: fluids, creatinine and neutrophils weekly.', { updated: 'Pathway 2025' }),
    fact('Staphylococcus: bullous impetigo and scalded skin', ['nb-reginatto', 'nb-thai19'], 'Bullous impetigo: flaccid blisters in the diaper area and folds from day 2 or 3, leaving a moist disc with a rim of scale. The blister fluid grows staph. It hit 0.8% of babies in one nursery.\nScalded skin syndrome: tender skin, peeling around mouth and folds, skin slides when rubbed. The toxin comes from a distant site, so the blister is sterile: culture nose, eye, cord. On dark skin, tenderness and wrinkling show before the redness does. See [[impetigo-ssss]].'),
    fact('Candida at birth is not diaper candida', ['nb-ccc17', 'nb-reginatto'], 'Congenital candidiasis: papules, pustules and peeling over the whole body, palms and soles too, at birth or in the first days; the diaper area and mouth are often spared. In preterm babies it can look like a burn.\nTreat the NICU baby at the first sign with a systemic antifungal for at least 14 days: in 21 cases, late or short treatment and nystatin alone were followed by bloodstream spread, prompt treatment was not. Older reviews treated well term babies with a topical azole.', { updated: 'Since 2017', varies: true }),
    fact('Congenital syphilis on the skin', ['nb-cdcsyph', 'nb-aafp24'], 'Copper-red to brown flat papules, or blisters, on palms and soles that then peel; bloody or thick nasal discharge; big liver and spleen; a limb the baby will not move. On dark skin the papules are brown or gray with a scaly collar.\n- Blister fluid and nasal discharge are infectious: gloves.\n- Compare the baby\'s RPR or VDRL with the mother\'s: four times higher is proof. A lower titer does not exclude it.\n- Aqueous penicillin G 50,000 units/kg IV every 12 hours for the first 7 days of life, then every 8 hours, for 10 days; or procaine penicillin 50,000 units/kg IM daily for 10 days.\n- CSF, CBC and long-bone films. Titers every 2 to 3 months until nonreactive.'),
    fact('Varicella and Listeria', ['nb-varizig', 'nb-listeria'], 'Varicella: a mother whose rash starts 5 days before to 2 days after delivery gives the baby virus without antibody. VariZIG 125 IU per 10 kg (one vial for a newborn) as soon as possible, within 10 days. Hospitalized babies under 28 weeks or 1,000 g or less need it after any exposure.\nListeria: mother with a flu-like illness, preterm birth, septic baby with pale papules and pustules on the trunk. Ampicillin plus gentamicin, 14 days, 21 with meningitis. Death in 7 to 29%.'),
    fact('Blisters that are not infection', ['nb-ip', 'nb-pg14', 'nb-reginatto'], '- Incontinentia pigmenti: IKBKG gene, X-linked, nearly always girls. Blisters in lines and swirls, then warty, then brown, then pale streaks. Retina, brain and teeth can be hit.\n- Epidermolysis bullosa: tense blisters or raw skin where hands, tape or the birth canal rubbed, see [[epidermolysis-bullosa]].\n- Mother\'s antibodies: gestational pemphigoid blisters about 3% of babies and fades without treatment.\n- Mastocytosis: a brown patch that swells and blisters when rubbed.\n- Infantile acropustulosis: itchy crops on palms and soles; exclude scabies first.\n- AEC syndrome: raw eroded scalp with fused eyelids and cleft palate, see [[rare-genes]].'),
    fact('Neonatal lupus', ['nb-nle'], 'Rings and patches with fine scale on scalp, face and around the eyes ("raccoon"), at birth or in the first weeks, worse after light. On dark skin the rings are violet-brown and leave pale centers.\nThe mother\'s anti-SSA/Ro antibodies cause it; about half of the mothers have no symptoms. The skin clears by about 6 months. The heart may not: get an ECG the same day, plus CBC and liver enzymes. The risk in the next pregnancy is 17 to 25%.'),
    fact('Blueberry muffin baby', ['nb-muffin19', 'nb-muffin25', 'nb-cdccmv', 'nb-neuroblast'], 'Blue to magenta spots and bumps that do not blanch, on head, neck and trunk. On dark skin they are deep violet to black: feel for them.\n- Infection: CMV above all (about 5% of congenital CMV), rubella, toxoplasma, parvovirus. Urine or saliva PCR within 21 days of birth.\n- Blood: Rh or ABO hemolysis, spherocytosis, twin transfusion.\n- Tumor: neuroblastoma (firm, mobile, painless, bluish), leukemia, Langerhans cell histiocytosis.\nBlood-forming spots clear in 4 to 8 weeks. Firm, growing or unexplained: biopsy.'),
    fact('When the skin itself is the emergency', ['nb-reginatto', 'nb-jhhsv'], 'Act before you name it:\n- Raw or peeling skin over a wide area: warm, humid incubator, non-stick dressings, count the fluid loss, culture.\n- Armor-like plates with everted lids and lips (harlequin ichthyosis) or a tight shiny membrane (collodion): NICU, humidity, no active creams, see [[ichthyosis]].\n- Purple areas that spread within hours in a sick baby: sepsis with purpura, see [[fever-purpura]].'),
  ],
  traps: [
    'Waiting for the HSV PCR before the first dose of acyclovir.',
    'Relying on the mother\'s history: most mothers of babies with herpes report none.',
    'Culturing the blister in scalded skin syndrome. The bug is in the nose, eye, cord or groin.',
    'Giving nystatin to a preterm baby with a burn-like rash at birth. That is invasive candidiasis.',
    'Reading a baby\'s RPR alone. It means something only beside the mother\'s titer from the same week.',
    'Testing for CMV after 21 days and calling it congenital.',
  ],
};
const Q2: Question[] = [
  Q(NB, 1, 1, ['nb-jhhsv', 'nb-pinninti'], 'A 9-day-old term boy has five grouped 3 mm vesicles on a dusky base over the scalp where a monitor clip sat. He feeds well, temperature 36.9 °C. His mother denies herpes. What is the best plan?', ['Mupirocin and a recheck tomorrow', 'HSV swabs, blood and CSF PCR, ALT, acyclovir now', 'Tzanck smear, treat if positive', 'Oral acyclovir at home', 'Surface swabs only, then treat if a PCR comes back positive'], 'Grouped vesicles in the first 6 weeks are neonatal herpes until excluded, and untreated skin disease spreads to the brain. The full set (surface, blood, CSF, ALT) goes off and IV acyclovir starts at once. Most mothers have no history, a Tzanck smear misses cases, and oral drug does not reach treatment levels in a newborn.'),
  Q(NB, 2, 3, ['nb-jhhsv'], 'A 3.5 kg baby born at 39 weeks has HSV brain disease. CSF PCR on day 20 of acyclovir 70 mg IV every 8 hours is still positive. What do you do?', ['Stop and start oral suppression', 'Double the dose for 3 days, then repeat the CSF', 'Change to foscarnet at once', 'Go on 7 more days, then repeat the CSF', 'Stop if the EEG is normal'], 'Brain disease gets 21 days, with a repeat lumbar puncture near day 19 to 20. A positive PCR adds 7 days and a new test, weekly until negative. The dose (20 mg/kg) is right. Oral suppression only starts after the virus has cleared from the CSF.'),
  Q(NB, 3, 0, ['nb-cdcsyph', 'nb-aafp24'], 'A baby girl with dark brown skin, born at 35 weeks, has flaccid blisters and gray-brown peeling plaques on palms and soles, thick bloody nasal discharge and a liver edge at 5 cm. The mother had no prenatal care. Which treatment is right?', ['Penicillin G 50,000 units/kg IV every 12 h, 10-day course', 'Benzathine penicillin once, IM', 'Ceftriaxone 50 mg/kg IV once a day, 7-day course', 'Acyclovir for 21 days', 'Fluconazole for 14 days'], 'Palmoplantar blisters, snuffles and a big liver are early congenital syphilis. An abnormal exam means proven or highly probable disease: IV penicillin G every 12 hours in the first week of life, every 8 hours after that, 10 days in all, with CSF, CBC and long-bone films. A single benzathine dose is only for babies with a normal exam. The blister fluid is infectious.'),
  Q(NB, 4, 2, ['nb-ip'], 'A 4-day-old girl has yellow vesicles in lines and swirls along one leg and flank. She is well. White cell count shows 28% eosinophils. HSV PCR is negative. Which referral cannot wait?', ['Cardiology', 'Nephrology', 'Ophthalmology', 'Dentistry', 'Plastic surgery'], 'Blisters along Blaschko lines with eosinophilia in a girl are incontinentia pigmenti (IKBKG). Abnormal vessels grow at the edge of the retina and can detach it, so the eye exam comes within days. Teeth and brain are also involved, but teeth can wait. The skin needs no treatment.'),
  Q(NB, 5, 4, ['nb-ccc17'], 'A boy born at 26 weeks, 850 g, has a diffuse red, peeling, burn-like rash with pustules at 6 hours of age. The placenta showed yeast on the cord. What is the best treatment?', ['Nystatin cream to all areas', 'Clotrimazole twice daily for 7 days', 'Watch and culture', 'Oral nystatin with a thick barrier ointment', 'Systemic antifungal for at least 14 days'], 'Congenital cutaneous candidiasis is an invasive infection, most of all under 1,000 g. In a series of 21 babies, delayed treatment, courses under 10 days and nystatin alone were followed by candidemia; prompt systemic treatment for 14 days or more was not. Topical therapy alone belongs to diaper candidiasis in a well baby.'),
  Q(NB, 6, 1, ['nb-nle'], 'A 4-week-old girl has ring-shaped, violet-brown, finely scaly patches around the eyes and on the scalp after a sunny week. Her mother is healthy. Which test is most urgent?', ['KOH of the scale', 'ECG', 'Skin biopsy', 'Serum zinc', 'Chest film'], 'Annular scaly rash around the eyes in the first weeks is neonatal lupus from maternal anti-SSA/Ro; about half of the mothers have no symptoms. The skin fades by about 6 months, but heart block can be permanent, so the ECG comes first. KOH would fit tinea, which is rare at this age and does not favor sun-exposed skin.'),
  Q(NB, 7, 2, ['nb-muffin19', 'nb-cdccmv'], 'A 2-day-old, small for dates, has many soft blue-purple 4 to 8 mm spots, a big spleen and platelets of 45,000/µL. Which single test is most likely to give the cause, and by when?', ['Skin biopsy, any time', 'Urine catecholamines and ultrasound, by 1 month', 'CMV PCR in urine or saliva, by day 21', 'Bone marrow, by day 7', 'Anti-SSA/Ro, by day 14'], 'Soft blueberry muffin spots with growth restriction, big spleen and low platelets point to congenital CMV. PCR of saliva or urine proves it only within 3 weeks of birth, because a later positive can be infection after birth. Catecholamines and marrow come in when nodules are firm or blasts are seen.'),
];
const F2 = FC(NB, [
  ['Neonatal HSV: shares of the three forms', 'Skin-eye-mouth about 45%, brain about 30%, disseminated about 25%.'],
  ['Acyclovir dose for neonatal HSV', '20 mg/kg IV every 8 h (every 12 h below 30 weeks postmenstrual age).'],
  ['Days of IV acyclovir', '14 skin-eye-mouth; 21 brain; at least 21 disseminated; 10 exposed after a first maternal infection.'],
  ['Suppression after neonatal HSV', '300 mg/m² by mouth 3 times a day for 6 months; neutrophils at 2 and 4 weeks, then monthly.'],
  ['HSV risk to the baby: first infection against recurrence', '25 to 60% against about 2%.'],
  ['Blisters on palms and soles at birth', 'Congenital syphilis first; also congenital candidiasis, epidermolysis bullosa.'],
  ['VariZIG window for newborns', 'Mother\'s rash from 5 days before to 2 days after delivery; 125 IU per 10 kg within 10 days.'],
  ['Congenital cutaneous candidiasis in the NICU', 'Systemic antifungal at the first sign, at least 14 days.'],
  ['Blueberry muffin rash', 'Blue-magenta, non-blanching spots; blood formation in the dermis, or tumor.'],
  ['Neonatal lupus: first test', 'ECG for heart block.'],
]);
const C2 = spreadAll([
  { id: `case-${NB}-1`, topic: NB, title: 'Three small blisters', setting: 'Pediatric clinic, day 11', src: ['nb-jhhsv', 'nb-pinninti', 'nb-acylabel'], takeaway: 'Grouped vesicles in a newborn: full work-up and IV acyclovir today, 14 days if only skin, then 6 months by mouth.',
    steps: [
      { prompt: 'An 11-day-old girl with medium brown skin has a cluster of vesicles on the buttock. The base looks dusky violet, not red. She was breech at term. Feeding and temperature are normal.', data: [{ label: 'Weight', value: '3.6 kg' }, { label: 'Temperature', value: '37.0 °C' }, { label: 'Mother', value: 'no known herpes' }], choices: [
        { text: 'Call it a diaper rash and give zinc oxide', feedback: 'Irritant rash does not make grouped vesicles.' },
        { text: 'Admit and treat as neonatal herpes', correct: true, feedback: 'Yes. Grouped vesicles on the presenting part in week 2 are typical, and most mothers report no history.' },
        { text: 'Bullous impetigo: oral cephalexin', feedback: 'Impetigo is flaccid and larger. Culture for it, but do not let it delay acyclovir.' }] },
      { prompt: 'Which samples do you take before the first dose?', choices: [
        { text: 'A swab of one vesicle, and the rest only if it is positive', feedback: 'It proves herpes but not its extent, and extent sets the days.' },
        { text: 'Maternal serology', feedback: 'It does not change today\'s decision.' },
        { text: 'Surface and lesion swabs, blood and CSF PCR, ALT, CBC', correct: true, feedback: 'Right. Eyes, nose, mouth, rectum and the blister base, plus blood and CSF.' }] },
      { prompt: 'She weighs 3.6 kg, postmenstrual age 41 weeks. What do you write?', choices: [
        { text: 'Acyclovir 72 mg IV every 8 hours', correct: true, feedback: '20 mg/kg x 3.6 kg = 72 mg. Every 12 hours is only for babies under 30 weeks postmenstrual age.' },
        { text: 'Acyclovir 36 mg IV every 8 hours', feedback: 'That is 10 mg/kg, half the neonatal dose.' },
        { text: 'Acyclovir 72 mg IV every 24 hours', feedback: 'Far too seldom for a term baby with normal kidneys.' }] },
      { prompt: 'Lesion PCR is positive for HSV-2. CSF PCR, ALT and platelets are normal, blood PCR is positive. She stays well. How long?', data: [{ label: 'CSF HSV PCR', value: 'negative' }, { label: 'Blood HSV PCR', value: 'positive', flag: 'high' }, { label: 'ALT', value: '24 U/L' }], choices: [
        { text: '21 days, since the blood is positive', feedback: 'Virus in blood is seen in every form. Without organ signs it is not disseminated disease.' },
        { text: '7 days, then stop', feedback: 'Too short: relapse in the brain is the risk.' },
        { text: '14 days IV', correct: true, feedback: 'Yes: skin, eye, mouth disease.' }] },
      { prompt: 'Day 14. The drug stops today. What next?', choices: [
        { text: 'Nothing unless blisters return', feedback: 'Suppression improves development and cuts recurrences.' },
        { text: 'Acyclovir 300 mg/m² by mouth 3 times a day, 6 months', correct: true, feedback: 'Right: about 66 mg (1.7 mL of 200 mg/5 mL) now, adjusted monthly, with neutrophil counts at 2 and 4 weeks, then monthly.' },
        { text: 'Acyclovir 5% cream to any new blister, for 6 months', feedback: 'It does not protect the brain.' }] },
    ] },
  { id: `case-${NB}-2`, topic: NB, title: 'Peeling palms', setting: 'Delivery room, 34 weeks', src: ['nb-cdcsyph', 'nb-aafp24'], takeaway: 'Palms and soles, snuffles and a large liver at birth: gloves, titers side by side, CSF and bones, penicillin for 10 days.',
    steps: [
      { prompt: 'A boy with very dark skin is born at 34 weeks. Palms and soles show flaccid blisters and gray, peeling plaques. His nose runs with bloodstained mucus. What is your first act?', choices: [
        { text: 'Gloves on, then examine', correct: true, feedback: 'Yes. Blister fluid and nasal discharge are full of treponemes.' },
        { text: 'Lance the blisters and dress them', feedback: 'Not without gloves and samples; fluid is needed for PCR or darkfield.' },
        { text: 'Send HSV PCR only', feedback: 'Send it, but grouped small vesicles would fit herpes better.' }] },
      { prompt: 'The mother\'s RPR at delivery is 1:32. The baby\'s is 1:16.', data: [{ label: 'Mother RPR', value: '1:32', flag: 'high' }, { label: 'Baby RPR', value: '1:16', flag: 'high' }, { label: 'Liver', value: '5 cm below ribs', flag: 'high' }, { label: 'Platelets', value: '61,000/µL', flag: 'low' }], choices: [
        { text: 'Lower than hers, so infection is excluded', feedback: 'A titer below four times the mother\'s never excludes it.' },
        { text: 'Repeat in 3 months, treat if it rises', feedback: 'He is sick now.' },
        { text: 'The exam alone makes it highly probable', correct: true, feedback: 'Right. An abnormal exam is enough for scenario 1 in the CDC scheme.' }] },
      { prompt: 'Which tests complete the work-up?', choices: [
        { text: 'CSF VDRL, cells, protein; CBC; long-bone films', correct: true, feedback: 'Yes, plus liver tests, eye exam and hearing as the picture asks.' },
        { text: 'Treponemal IgG in the baby and a skin biopsy', feedback: 'It crosses the placenta and tells you about the mother.' },
        { text: 'Chest film and blood culture', feedback: 'Fine for a sick preterm baby, but they do not stage syphilis.' }] },
      { prompt: 'He is 1 day old and weighs 2.1 kg. Which order is right?', choices: [
        { text: 'Benzathine penicillin 105,000 units IM once', feedback: 'Only for babies with a normal exam.' },
        { text: 'Penicillin G 105,000 units IV every 12 hours', correct: true, feedback: '50,000 units/kg x 2.1 kg. From day 8 of life every 8 hours, 10 days in all.' },
        { text: 'Ampicillin and gentamicin for 10 days', feedback: 'Reasonable for sepsis on day 1, but it is not the regimen for syphilis.' }] },
      { prompt: 'He goes home on day 12. What follow-up?', choices: [
        { text: 'One RPR at 12 months, with the well-child labs', feedback: 'Too late to catch failure.' },
        { text: 'RPR every 2 to 3 months until nonreactive', correct: true, feedback: 'Yes, with the same test each time. Treat the mother and her partners as well.' },
        { text: 'No further tests', feedback: 'Titers prove cure.' }] },
    ] },
]);

/* ─────────────────────────── 3. diaper dermatitis ─────────────────────────── */
const DR = 'diaper-rash';
const T3: Topic = {
  id: DR, name: 'Diaper dermatitis', short: 'Diaper rash', pillar: 'children', hue: 20, icon: 'Shield',
  oneLiner: 'Look into the folds. Clean folds mean irritation, bright folds with satellites mean yeast, and a rash that ignores both treatments needs a test.',
  bigIdeas: [
    'The folds split the diagnosis. Skin that touches the wet diaper is irritant; the depth of the fold is yeast, seborrhea or psoriasis.',
    'Wetness, urine turned alkaline and stool enzymes do the damage. Less contact and a thick barrier are the treatment; the drug is an extra.',
    'After three days most rashes carry Candida. Add an azole when satellites show or barrier care fails.',
    'Weak steroid, few days: hydrocortisone 1%. Clotrimazole with betamethasone has no place in a diaper at any age.',
    'Always look elsewhere: mouth, hands, scalp, ears, nails. Zinc deficiency, histiocytosis and psoriasis are found there.',
    'Four weeks in spite of right treatment, purple dots, or a sick child ends the guessing.',
  ],
  tools: ['diaper-reader', 'red-flag-diaper'],
  facts: [
    fact('Words you need', ['nb-diaper14', 'nb-diapersp'], '- Convexities: buttocks, lower belly, inner thighs, the parts that press on the diaper.\n- Folds (intertriginous skin): groin creases and the cleft.\n- Satellites: small papules or pustules beyond the main edge.\n- Collarette: a ring of peeling scale left by a broken pustule.\n- Jacquet dermatitis: punched-out erosions with raised edges, the severe end of irritant rash.\n- Granuloma gluteale: firm violet-brown lumps after long irritation and strong steroid.\n- Napkin psoriasis: psoriasis that starts in the diaper area.'),
    fact('Why it happens', ['nb-diaper14', 'nb-diapersp'], 'Wet skin rubs and swells. Stool enzymes (ureases) split urea to ammonia, the pH rises, and the alkaline mix switches on stool proteases and lipases that digest the barrier. Diarrhea and antibiotics speed it up.\nAbout a quarter of infants have it at any time, around half at some time, with a peak at 9 to 12 months.'),
    fact('Irritant diaper dermatitis', ['nb-diaper14', 'nb-diapersp'], 'Shiny, ill-defined patches on the convexities. The folds are spared. On light skin red; on dark skin dusky violet, gray-brown or just darker and glazed, with pale or dark patches that stay for weeks after healing.\nSevere: erosions, then Jacquet ulcers.'),
    fact('Candida', ['nb-diapersp', 'nb-diaper14', 'nb-reginatto'], 'Bright, moist plaque that fills the folds, with a scaly rim and satellite papules and pustules. Often after antibiotics, with thrush. 40 to 75% of rashes older than 3 days carry C. albicans.\n- Clotrimazole 1%, miconazole or ketoconazole cream twice daily for 7 to 10 days, or nystatin at each change.\n- Paste goes on top of the antifungal.\n- Treat thrush too. KOH only if in doubt.'),
    fact('Care in five letters: ABCDE', ['nb-diaper14', 'nb-rchskin'], '- Air: diaper off for some minutes several times a day.\n- Barrier: thick zinc oxide or petrolatum at every change; wipe off the stool, not the paste.\n- Cleanse: water and a soft cloth; no perfume, no scrubbing.\n- Diaper: superabsorbent disposable, changed every 3 to 4 hours and at once after stool.\n- Educate: show how thick the paste should be, and say when to come back (3 days, or any blister, fever or bleeding).'),
    fact('Steroid: which, how long', ['nb-diaper14', 'nb-diapersp', 'nb-lotrisone'], 'Only for inflamed rash that has not settled in 2 to 3 days. Hydrocortisone 0.5 to 1% ointment twice daily for up to a week; one review allows 1% for 2 weeks. The diaper is an occlusive dressing: it raises absorption.\nNever clotrimazole-betamethasone. The label says not for diaper dermatitis and not under 17 years; 17 of 43 teenagers (39.5%) using it for tinea pedis had adrenal suppression.', { varies: true }),
    fact('Seborrheic dermatitis and psoriasis in the folds', ['nb-diaperspectrum', 'nb-diaper14'], '- Seborrheic: starts at 3 weeks to 3 months. Salmon-pink, greasy, not itchy, with cradle cap and neck and armpit folds. On dark skin the folds go pale. Emollient, short hydrocortisone 1% with or without an azole.\n- Psoriasis: 6 to 18 months. Sharp edge, bright, little scale in the damp fold, scaly plaques elsewhere, family history. Resists hydrocortisone 1%; hydrocortisone 2.5% or desonide 0.05% under review. See [[psoriasis]].'),
    fact('Perianal strep', ['nb-perianal'], 'A sharp, bright ring 2 to 3 cm around the anus in a child of 6 months to 10 years: pain on stooling, streaks of blood, withholding, no fever. On dark skin look for the sharp edge, moist surface and tenderness.\nRapid strep test or culture (tell the lab it is for group A strep). Amoxicillin 40 mg/kg a day in 3 doses, usually for 10 days, with or without mupirocin 2% three times daily. It relapses in up to 39%.'),
    fact('Staph and allergy', ['nb-diaper14', 'nb-reginatto'], '- Bullous impetigo: flaccid blisters that leave a moist disc with a collarette. Culture. Few lesions: mupirocin 2%. Newborn, many lesions or unwell: systemic drug, and an HSV PCR under 6 weeks of age.\n- Allergic contact dermatitis: a holster pattern on hips and leg edges (rubber, glue, dyes) or a rash that spreads to the cleft and hands with wipes (preservatives). Change the brand, use water, patch test if it returns. See [[contact-dermatitis]].'),
    fact('Zinc deficiency', ['nb-zincsp'], 'Crusted, eroded, sharply cut plaques around mouth, anus, hands and feet, with hair loss, diarrhea and misery. The upper lip is often spared.\n- Inherited (acrodermatitis enteropathica, SLC39A4): shows when breast milk stops.\n- Acquired: preterm babies, low-zinc breast milk, malabsorption.\nFasting zinc under 70 mcg/dL supports it; a low alkaline phosphatase helps; a normal zinc does not exclude it. Elemental zinc 3 mg/kg a day: better within days, lifelong if inherited.'),
    fact('Langerhans cell histiocytosis', ['nb-lch14', 'nb-diaper14'], 'Looks like stubborn seborrheic dermatitis: brown to purple crusted papules with pinpoint bleeding in groin folds, scalp and behind the ears, sometimes a draining ear or big nodes. On dark skin the papules can be pale.\nBiopsy (CD1a, CD207), then stage every child: of 35 sent as skin-only, 14 (40%) had multisystem disease. True skin-only disease: 100% alive at 3 years.'),
    fact('Jacquet and granuloma gluteale', ['nb-diaper14', 'nb-diaperspectrum'], '- Jacquet: well-cut ulcers with raised edges on convex skin, with chronic diarrhea, incontinence or rare changes. Keep dry, thick barrier, low-potency steroid; exclude herpes.\n- Granuloma gluteale: painless violet or red-brown nodules, 0.5 to 4 cm, after strong fluorinated steroid. Stop the steroid. It flattens by itself.'),
    fact('When to stop guessing', ['nb-lch14', 'nb-zincsp', 'nb-jhhsv'], '- Blisters under 6 weeks of age: HSV and staph.\n- Purple dots or bleeding crusts: biopsy, CBC.\n- Mouth and hands too: zinc.\n- Fever for 5 days with peeling: [[kawasaki-misc]].\n- Bruises, burns with a straight edge, or a story that does not fit: child protection.\n- No better after 4 weeks of right care: biopsy or dermatology.'),
  ],
  traps: [
    'Prescribing clotrimazole-betamethasone "for both". It is a potent steroid under an occlusive diaper.',
    'Missing the folds because nobody opened them.',
    'Scrubbing the paste off at each change. Clean the stool, top up the paste.',
    'Calling a draining ear, scalp crusts and a groin rash three separate problems.',
    'Treating a sharp painful perianal ring as yeast for weeks. Swab for strep.',
    'Reading pale patches on a dark-skinned baby after a rash as vitiligo or fungus. They are lost pigment that returns.',
  ],
};
const Q3: Question[] = [
  Q(DR, 1, 0, ['nb-diaper14', 'nb-diapersp'], 'A 10-month-old with 3 days of loose stools has shiny, dusky red-brown skin over buttocks and lower belly. The groin creases are clean. What is the best treatment?', ['Change often, thick zinc oxide each time', 'Clotrimazole twice daily for 10 days', 'Clotrimazole-betamethasone for 5 days', 'Oral cephalexin for 7 days', 'Desonide 0.05% twice daily for 2 weeks'], 'Convex skin with clean folds after diarrhea is irritant dermatitis. Less contact time and a thick barrier are the treatment. An azole is for satellites or bright folds. The betamethasone product is ruled out by its own label, and cephalexin treats a bacterial picture that is not here.'),
  Q(DR, 2, 3, ['nb-diapersp', 'nb-diaper14'], 'A 9-month-old on day 6 of amoxicillin has a moist, bright plaque that fills the groin folds, with pustules beyond the edge and white patches in the mouth. What do you prescribe?', ['Hydrocortisone 2.5% for 2 weeks', 'Mupirocin 2% for 10 days', 'Oral fluconazole for 6 weeks', 'Topical azole twice daily 7 to 10 days, plus oral nystatin', 'Zinc oxide alone at each change, with a review after 4 weeks'], 'Folds, satellites, recent antibiotic and thrush make candidiasis. A topical azole for 7 to 10 days clears the skin, and the mouth needs its own treatment or the rash returns. Steroid alone feeds the yeast. Barrier paste helps but goes on top of the antifungal, not instead of it.'),
  Q(DR, 3, 1, ['nb-lch14'], 'An 8-month-old boy with dark brown skin has had a "diaper rash" for 7 weeks in spite of nystatin and hydrocortisone. You see brown crusted papules with pinpoint purple dots in the groin folds and scalp, and one ear drains. What is next?', ['Ketoconazole shampoo', 'Skin biopsy with CD1a and CD207', 'Oral terbinafine', 'Patch testing', 'Serum zinc, then wait for the result'], 'Crusted papules with petechiae in folds and scalp plus a draining ear suggest Langerhans cell histiocytosis. Biopsy proves it, and every child is then staged: 40% of those sent as skin-only in one series had more. Seborrheic dermatitis does not bleed. Zinc deficiency would sit around the mouth, hands and feet.'),
  Q(DR, 4, 2, ['nb-zincsp'], 'A 5-month-old girl, weaned to formula 3 weeks ago, has crusted sharp plaques around mouth, anus and fingers, thinning hair and diarrhea. Zinc is 38 mcg/dL. What do you give?', ['Fluconazole 6 mg/kg a day', 'Biotin 10 mg a day only', 'Elemental zinc 3 mg/kg a day', 'Prednisolone 1 mg/kg a day for 5 days', 'Zinc oxide paste alone'], 'The mouth, anus and hands pattern after weaning is acrodermatitis enteropathica, from SLC39A4 variants that block zinc uptake. Oral elemental zinc at 3 mg/kg a day turns it within days, and is lifelong. Zinc oxide on the skin does not treat the deficiency. Biotin deficiency looks alike, but the zinc level answers it here.'),
  Q(DR, 5, 4, ['nb-perianal'], 'A 4-year-old holds back stool because it hurts. There is a sharp-edged, moist, tender ring 3 cm around the anus and a streak of blood on the paper. No satellites. Two antifungal creams failed. What confirms the diagnosis?', ['Morning tape test for pinworm', 'KOH preparation', 'Punch biopsy', 'Colonoscopy', 'Rapid strep test of the skin'], 'Sharp, tender perianal redness with painful stooling is perianal streptococcal dermatitis, and a rapid strep test or culture of the area confirms it. Treat with oral amoxicillin and check again, since up to 39% relapse. Yeast has satellites and would have answered. Pinworm itches at night without a bright ring.'),
  Q(DR, 6, 1, ['nb-lotrisone', 'nb-diaper14'], 'A mother has used clotrimazole-betamethasone cream under the diaper of her 7-month-old for 6 weeks. There are now three firm violet-brown 1 cm nodules on the buttocks. What is the best advice?', ['Raise the frequency to 3 times a day', 'Stop it; the nodules flatten over weeks to months', 'Excise the nodules', 'Switch to clobetasol for 1 week, then taper to nothing', 'Inject triamcinolone'], 'Violet-brown nodules on convex skin after a strong fluorinated steroid under occlusion are granuloma gluteale infantum. Stopping the steroid is the treatment. This product is labeled not for diaper dermatitis and not under 17 years. After 6 weeks of a potent steroid, think about adrenal suppression as well. Biopsy if they grow.'),
  Q(DR, 7, 2, ['nb-diaper14'], 'A 14-month-old has itchy patches only where the elastic side bands touch the hips and at the leg edges, two weeks after a change of diaper brand. The center and folds are clear. Best first step?', ['Swab for Staphylococcus', 'Nystatin at each change', 'Stop that brand', 'Biopsy the edge', 'Oral antihistamine'], 'A holster pattern at hips and leg edges is allergic contact dermatitis to rubber, glue or dye. Removing the diaper brand is both test and treatment; patch testing follows if it returns. Yeast lives in the folds and irritant rash on wet convex skin, and both areas are clear here.'),
];
const F3 = FC(DR, [
  ['Irritant or candida: the one question', 'Are the folds involved? Spared: irritant. Filled, with satellites: candida.'],
  ['Azole for candida diaper rash: how long', 'Twice daily for 7 to 10 days.'],
  ['Share of rashes over 3 days old that carry C. albicans', '40 to 75%.'],
  ['ABCDE of diaper care', 'Air, Barrier, Cleanse gently, Diaper changes, Educate.'],
  ['Strongest steroid for simple diaper dermatitis', 'Hydrocortisone 1%, twice daily, up to a week (14 days at most).'],
  ['Why no clotrimazole-betamethasone', 'Potent steroid under occlusion; label: not for diaper dermatitis, not under 17 years.'],
  ['Perianal strep: test and drug', 'Rapid strep test or culture; amoxicillin 40 mg/kg a day in 3 doses.'],
  ['Zinc deficiency: sites and dose', 'Mouth, anus, hands, feet; elemental zinc 3 mg/kg a day.'],
  ['LCH: markers on biopsy', 'CD1a and CD207 (langerin).'],
  ['Granuloma gluteale infantum', 'Violet-brown nodules on convex skin after strong steroid; stop it and wait.'],
]);
const C3 = spreadAll([
  { id: `case-${DR}-1`, topic: DR, title: 'Five weeks of "yeast"', setting: 'Pediatric clinic, 8 months old', src: ['nb-lch14', 'nb-diaper14', 'nb-diapersp'], takeaway: 'Petechiae, crusts in folds and scalp, and a draining ear: biopsy. Then stage every child, even when only the skin seems involved.',
    steps: [
      { prompt: 'A boy with dark brown skin has a rash in the groin folds for 5 weeks. Nystatin, clotrimazole and hydrocortisone did nothing. What do you do before you write another cream?', choices: [
        { text: 'Undress him and check scalp, ears, mouth, nodes, liver', correct: true, feedback: 'Yes. The answer is usually outside the diaper.' },
        { text: 'Double the clotrimazole and see him again in 2 weeks', feedback: 'A right azole works within days.' },
        { text: 'Ask for a different diaper brand', feedback: 'Allergy sits at the side bands and spares the folds.' }] },
      { prompt: 'The scalp has greasy crusts. In the folds there are brown papules, some pale, with 1 mm purple dots that do not blanch. The left ear has drained for a month.', data: [{ label: 'Hemoglobin', value: '9.8 g/dL', flag: 'low' }, { label: 'Platelets', value: '142,000/µL', flag: 'low' }, { label: 'Liver', value: '3 cm below ribs', flag: 'high' }], choices: [
        { text: 'Seborrheic dermatitis with secondary yeast', feedback: 'Greasy scalp yes, purple dots and a draining ear no.' },
        { text: 'Langerhans cell histiocytosis', correct: true, feedback: 'Right. Bleeding papules in seborrheic sites, ear and liver.' },
        { text: 'Zinc deficiency', feedback: 'That sits around mouth, hands and anus.' }] },
      { prompt: 'Which test proves it fastest?', choices: [
        { text: 'Skull film and skeletal survey', feedback: 'It may show a hole but not the cell.' },
        { text: 'Bone marrow', feedback: 'Part of staging when blood counts fall, not the first proof.' },
        { text: 'Skin punch with CD1a and CD207', correct: true, feedback: 'Yes. One 3 to 4 mm punch of a fresh papule.' }] },
      { prompt: 'The biopsy is positive. His mother asks if it is "only skin".', choices: [
        { text: 'Yes, he can be watched', feedback: 'He already has anemia, a big liver and an ear lesion.' },
        { text: 'We do not know until blood, bones and abdomen are checked', correct: true, feedback: 'Right. In one series 14 of 35 children sent as skin-only had multisystem disease. Oncology this week.' },
        { text: 'No, by definition it is already in every organ by now', feedback: 'Skin-only disease exists and does well: all alive at 3 years in that series.' }] },
    ] },
  { id: `case-${DR}-2`, topic: DR, title: 'From wet to yeast', setting: 'Telehealth, then office, 11 months old', src: ['nb-diaper14', 'nb-diapersp', 'nb-lotrisone', 'nb-rchskin'], takeaway: 'Barrier first. Folds and satellites: azole 7 to 10 days. Weak steroid for days, never the betamethasone mix.',
    steps: [
      { prompt: 'An 11-month-old girl with light skin has had diarrhea for 2 days and a shiny red rash on the buttocks. The folds are clear on video. What do you advise?', choices: [
        { text: 'Change at once after stool, thick paste, no wipes', correct: true, feedback: 'Yes: every 3 to 4 hours and after each stool. Wipe off stool, not paste.' },
        { text: 'Leftover clotrimazole-betamethasone, thin layer, 5 days', feedback: 'A potent steroid under a diaper; the label rules it out.' },
        { text: 'Cornstarch powder', feedback: 'Powder cakes in the folds and can be inhaled.' }] },
      { prompt: 'Five days later she comes in. The rash has filled the folds, with small pustules beyond the edge.', data: [{ label: 'Temperature', value: '36.9 °C' }, { label: 'Days of rash', value: '7' }, { label: 'Mouth', value: 'white patches', flag: 'high' }], choices: [
        { text: 'Irritant rash, more paste only', feedback: 'Folds and satellites say more.' },
        { text: 'Candida on top of irritant rash', correct: true, feedback: 'Right, with thrush. 40 to 75% of rashes over 3 days carry it.' },
        { text: 'Bullous impetigo from staphylococci', feedback: 'That leaves flaccid blisters and collarettes, not satellite pustules.' }] },
      { prompt: 'What do you write?', choices: [
        { text: 'Mupirocin 2% ointment 3 times a day for 10 days', feedback: 'It does not touch yeast.' },
        { text: 'Miconazole or clotrimazole twice daily 7 to 10 days', correct: true, feedback: 'Yes, under the paste, and oral nystatin for the mouth.' },
        { text: 'Oral griseofulvin', feedback: 'It does not work on Candida.' }] },
      { prompt: 'The skin is very inflamed and she cries at each change. Can you add a steroid?', choices: [
        { text: 'Hydrocortisone 1% twice daily for some days', correct: true, feedback: 'Yes, up to a week, together with the azole.' },
        { text: 'Triamcinolone 0.1% twice daily for 2 weeks', feedback: 'Too strong under occlusion.' },
        { text: 'None is ever allowed', feedback: 'A weak one for a few days helps and is safe.' }] },
      { prompt: 'It clears in 8 days and is back 3 weeks later with another antibiotic course. The parents ask how to prevent it.', choices: [
        { text: 'Clotrimazole every day until toilet trained', feedback: 'No need. Treat episodes.' },
        { text: 'Paste at every change while on antibiotics', correct: true, feedback: 'Right. Barrier early, look in the mouth, start the azole at the first satellites.' },
        { text: 'Cloth diapers', feedback: 'Superabsorbent disposables keep the skin drier.' }] },
    ] },
]);

/* ─────────────────────────── 4. birthmarks ─────────────────────────── */
const BM = 'birthmarks';
const T4: Topic = {
  id: BM, name: 'Birthmarks: brown, white, yellow and missing', short: 'Birthmarks', pillar: 'children', hue: 265, icon: 'Baby',
  oneLiner: 'Measure it, count it, and look at the midline. Size and number set the risk of a dark nevus; a mark on the midline can have a door behind it.',
  bigIdeas: [
    'Measure every brown mark at the first exam. A congenital nevus grows with the child: head x 1.7, trunk and arm x 2.8, leg x 3.3.',
    'Number beats size for the brain: more than one congenital nevus earns an MRI in the first months, one alone does not.',
    'Six or more café-au-lait spots over 5 mm before puberty is one NF1 criterion. It takes two, or one with an affected parent.',
    'Never cut, probe or biopsy a midline lump on scalp, nose or spine before imaging.',
    'Most marks need a ruler, a photo and time. Few need surgery, and hardly any need it now.',
  ],
  tools: ['cmn-projector', 'cal-counter', 'midline-map'],
  facts: [
    fact('Words you need', ['nb-cmndutch', 'nb-acc', 'nb-sebaceus21', 'nb-cals'], '- Congenital melanocytic nevus (CMN): a mole present at birth or in the first weeks.\n- Projected adult size (PAS): the largest diameter it will have in the grown body.\n- Satellites: small extra nevi around or far from the main one.\n- Café-au-lait macule: a flat, even, milk-coffee-brown patch with a clear edge.\n- Nevus spilus: a light brown patch with darker dots.\n- Nevus sebaceus: a hairless yellow-orange plaque of scalp or face.\n- Epidermal nevus: a warty line along Blaschko lines.\n- Aplasia cutis: skin missing at birth.\n- Hair collar: a ring of long dark hair around a scalp defect.\n- Mosaicism: a gene change in only part of the body\'s cells.'),
    fact('Dermal melanocytosis', ['nb-melano23', 'nb-thai19', 'nb-aafpbirth'], 'Melanocytes left deep in the dermis: the depth makes brown pigment look blue. Flat, slate-blue to blue-black, over sacrum and buttocks. 67% of Thai newborns; most common in Asian and Black babies. Most fade in early childhood.\nNo work-up. Think of lysosomal disease (Hurler, GM1 gangliosidosis) when patches are very wide, cover trunk and limbs, and persist or spread, above all with coarse features, big liver, or slow development.'),
    fact('Congenital melanocytic nevus: size', ['nb-cmndutch', 'nb-cmnatlas'], 'About 1 to 2% of newborns have a small or medium one; giant nevi are 1 in 20,000 to 500,000.\nUse the adult size: small under 1.5 cm; medium 1.5 to 20 cm; large over 20 to 40 cm; giant over 40 cm.\nMultiply the size at birth: head 1.7, trunk and arm 2.8, leg 3.3. An 8 cm nevus on the back becomes 22.4 cm: large.\nSatellites: S1 under 20, S2 20 to 50, S3 over 50.', { updated: 'Classes 2013 and 2025' }),
    fact('Melanoma risk in congenital nevi', ['nb-kinsler17', 'nb-cmnatlas'], 'UK cohort, birth to 16 years:\n- One nevus of any size: 0 of 82.\n- Several, largest under 60 cm: 3 of 199 (1%).\n- Several, largest over 60 cm or none dominant: 7 of 88 (8%).\n- By first MRI: normal 1 to 2%, abnormal 12%.\nLifetime risk of a small or medium nevus: under 1%. In children with many nevi, melanoma starts in the brain and spine at least as often as in the skin.'),
    fact('MRI for congenital nevi', ['nb-waelchli', 'nb-cmndutch', 'nb-aafpbirth'], 'Neurocutaneous melanosis: melanocytes in brain or meninges, from the same early NRAS change. 21% of children with several nevi had an abnormal scan.\n- UK: more than one CMN at birth, scan in the first 6 months, before myelin hides melanin.\n- Netherlands: large plus satellites, or three or more medium nevi, scan before 3 months, without anesthesia.\n- US primary care: refer any nevus with adult size over 20 cm and any child with several.\nSeizures, a growing head or delay: scan with contrast at any age.', { varies: true, updated: '2024 to 2025' }),
    fact('Living with a congenital nevus', ['nb-cmndutch', 'nb-kinsler17'], 'Sun cover, photographs with a ruler, and fingers: feel the whole surface at each visit. A new firm lump, bleeding or a deep nodule needs biopsy; lumps in the first year are often benign proliferations, but the pathologist decides.\nRemoval has not been shown to prevent melanoma. It is for appearance, function or a nevus that cannot be watched. Laser and shaving are often followed by return of pigment.'),
    fact('Café-au-lait spots: count and size', ['nb-nf21', 'nb-cals', 'nb-calnf25'], '- One spot: 18% of Black and 0.3% of white newborns; 27% and 13% at school age. Normal.\n- Six or more, over 5 mm before puberty or over 15 mm after it: one NF1 criterion. Two criteria make the diagnosis, or one with an affected parent.\n- Under 29 months with more than six: 80% had NF1 in one study.\n- Spots and freckles only: could be Legius syndrome (SPRED1). Gene test.\n- A large spot with early puberty or bone disease: McCune-Albright.\nFewer than six in a baby: look again at 12 and 18 months. More in [[neurocutaneous]].', { updated: 'Criteria 2021' }),
    fact('White marks', ['nb-tsc'], '- Nevus depigmentosus: one pale (not chalk-white) patch or streak, stable for life, on one side. Harmless.\n- Hypomelanotic macules: ash-leaf or thumbprint patches. Three or more of at least 5 mm count as one major criterion for tuberous sclerosis; two major make it definite. Use a Wood lamp on light skin; on dark skin they show in daylight.\n- Piebaldism: white forelock and chalk-white patches from birth.\nCompare [[vitiligo]], which comes later and is chalk-white.'),
    fact('Epidermal and sebaceous nevi', ['nb-sebaceus21'], 'Epidermal nevus: brown warty lines, thicker with age. Wide ones deserve a look at eyes, brain and bones.\nNevus sebaceus: 0.3% of newborns, a smooth hairless yellow-pink patch on the scalp that turns bumpy at puberty. On dark skin it is yellow-brown. Reported tumors in 10 to 21% of removed lesions, over 90% of them benign (trichoblastoma, syringocystadenoma papilliferum); basal cell carcinoma is rare in children.\nRoutine early removal is no longer advised: watch, and remove for looks, symptoms or a new lump.', { varies: true }),
    fact('Aplasia cutis congenita', ['nb-acc'], '1 to 3 in 10,000 births. A sharply cut raw, thin or scarred oval on the scalp, 70 to 90% near the vertex, usually single. It heals over weeks to months with a hairless scar.\n- Hair collar, vascular stain or a lump: think of a gap in the skull. MRI or ultrasound before anyone touches it.\n- Over 4 cm: more often a bone and dura defect; bleeding from the sagittal sinus and infection are the threats. Surgery team early.\n- Ask about methimazole in pregnancy. Limb defects suggest Adams-Oliver syndrome.\nIt is not a birth injury; write that in the chart.'),
    fact('Nose and midline scalp lumps', ['nb-nasal'], '1 in 20,000 to 40,000 births.\n- Dermoid: a pit or lump anywhere from glabella to nose tip. A hair in the pit is diagnostic. The tract can reach the dura.\n- Glioma: firm, does not swell with crying; 70% have no link to the brain.\n- Encephalocele: soft, bluish, swells with crying or pressure on the neck veins (Furstenberg sign).\nFine-cut CT and MRI first. No needle, no biopsy.'),
    fact('Dimples and marks over the spine', ['nb-dimple19', 'nb-aafpbirth'], 'Simple pit: midline, inside the cleft, under 5 mm wide, under 2.5 cm from the anus, nothing beside it. No scan.\nAny other dimple, a fatty lump, hair tuft, hemangioma, tag, sinus or two marks together: image.\n- Up to 3 months: ultrasound.\n- 3 to 6 months: a well baby can wait for MRI near 6 months.\n- Over 6 months, or a strong marker with a normal ultrasound: MRI.\nAbout 80% of children with a tethered cord have a midline skin mark. In a referred series 21% of ultrasounds were abnormal.'),
    fact('Tags, extra nipples and fat necrosis', ['nb-tags12', 'nb-scfn22', 'nb-scfn21'], '- Ear tag or pit alone: the usual hearing screen, no kidney ultrasound unless there are other malformations.\n- Extra nipple: small brown spot with a dimple on the milk line. Leave it.\n- Subcutaneous fat necrosis: firm, red-violet or deep brown lumps on back, buttocks, shoulders and cheeks in the first days, after asphyxia, cooling or in big babies. Gone within 6 months. Calcium was high in 46% of 320 reported cases, on median 10 days after the lumps and as late as 270 days. Check calcium now, again weekly to monthly, until 6 months after the lumps are gone. Stop vitamin D if it rises.', { varies: true }),
  ],
  traps: [
    'Classifying a nevus by its size today. Multiply first.',
    'Telling parents a single congenital nevus needs a brain MRI, or that many small ones do not.',
    'Diagnosing NF1 on six small spots under 5 mm, or excluding it at 6 months because there are only four.',
    'Probing a dermal sinus with a cotton swab.',
    'Biopsying or cauterizing a scalp lesion with a hair collar.',
    'Checking calcium once in fat necrosis and stopping. It often rises when the lumps are shrinking.',
  ],
};
const Q4: Question[] = [
  Q(BM, 1, 3, ['nb-cmndutch', 'nb-cmnatlas'], 'A newborn has one even dark brown nevus, 8 cm across, on the back. What size class will it have in adult life?', ['Small', 'Medium, 8 cm', 'Medium, 14 cm', 'Large, about 22 cm', 'Giant, about 45 cm'], 'Trunk nevi grow by a factor of 2.8: 8 x 2.8 = 22.4 cm, which is large (over 20 cm). Reading the class from the size at birth would call it medium and miss the referral. The factor of 1.7, which gives about 14 cm, belongs to the head.'),
  Q(BM, 2, 1, ['nb-waelchli', 'nb-kinsler17'], 'Which newborn most needs an MRI of brain and spine in the first months?', ['One 6 cm nevus on the thigh, hairy and slightly raised', 'A 12 cm back nevus with nine small ones elsewhere', 'One 2 cm nevus on the scalp', 'A 10 cm slate-blue sacral patch', 'One 3 cm café-au-lait spot'], 'Several congenital nevi signal an early NRAS change that can reach the brain; 21% of such children had an abnormal scan, and an abnormal scan raises the melanoma rate to 12%. Early timing matters because myelin later hides melanin. One nevus alone, dermal melanocytosis and a single café-au-lait spot need no scan.'),
  Q(BM, 3, 4, ['nb-nf21'], 'An 18-month-old girl with light brown skin has eight even brown macules of 7 to 20 mm on trunk and legs. No freckles, normal growth, parents unaffected. What can you say today?', ['She has NF1', 'She does not have NF1', 'She has Legius syndrome', 'Nothing: spots count only after puberty', 'One criterion met; eye exam and gene test'], 'Six or more spots over 5 mm before puberty is one criterion, and two are needed when no parent is affected. The chance of NF1 is still high at this age, so an eye exam and gene test, or yearly checks, are right. Legius syndrome looks the same on the skin and only the SPRED1 test separates it. After puberty the size limit goes up to 15 mm.'),
  Q(BM, 4, 0, ['nb-acc'], 'A newborn has a 1.5 cm smooth, hairless, membrane-covered oval at the vertex with a ring of long, coarse black hair around it. What comes first?', ['MRI of the head', 'Punch biopsy', 'Silver nitrate', 'Excision at 2 weeks', 'Viral culture'], 'A hair collar around a scalp defect marks a possible neural tube remnant or skull gap. Imaging comes before any instrument, since a biopsy could open the dura or the sagittal sinus. Herpes from a scalp electrode comes days after birth as grouped blisters, not as a membrane-covered oval at birth.'),
  Q(BM, 5, 2, ['nb-dimple19'], 'At a 3-week visit you see a midline pit 3 mm wide, deep in the gluteal cleft, 1.5 cm from the anus. No hair, no stain, normal legs. What do you do?', ['Spinal ultrasound this week', 'MRI at 6 months', 'Reassure, no imaging', 'Probe the depth gently', 'Refer to neurosurgery'], 'All conditions of a simple coccygeal pit are met: midline, in the cleft, under 5 mm, under 2.5 cm from the anus, nothing beside it. No scan is needed. One failed condition would lead to ultrasound before 3 months. Probing can carry bacteria into a tract and is never right.'),
  Q(BM, 6, 1, ['nb-scfn22', 'nb-scfn21'], 'A term boy with brown skin, cooled for 72 hours after asphyxia, has firm, deep violet-brown, tender lumps over shoulders and buttocks on day 8. Calcium today is normal. What is the plan?', ['No further tests', 'Repeat calcium over the next months', 'Oral clindamycin', 'Incise and drain', 'Vitamin D 1,000 IU daily for 3 months'], 'This is subcutaneous fat necrosis of the newborn. High calcium follows the lumps by a median of 10 days and has been seen as late as 270 days, so one normal value proves nothing; checks go on until 6 months after the lumps are gone. Extra vitamin D would push the calcium up. There is no abscess to drain.'),
  Q(BM, 7, 3, ['nb-sebaceus21'], 'Parents ask to have a 2 cm yellow-pink hairless plaque on the scalp of their 9-month-old cut out "so it does not turn into cancer". It is a nevus sebaceus. What do you tell them?', ['Remove it before age 1', 'It always becomes basal cell carcinoma', 'It will vanish by school age', 'Watch it; most later growths are benign', 'Freeze it with liquid nitrogen in two sessions'], 'Tumors were found in 10 to 21% of removed lesions, a figure that overstates the true rate, and more than 90% were benign. Carcinoma in childhood is rare, so routine early removal is no longer advised. The plaque stays and thickens at puberty; removal for looks or a new lump can wait until the child can take part in the choice.'),
];
const F4 = FC(BM, [
  ['Growth factors of a congenital nevus', 'Head 1.7; trunk and arm 2.8; leg 3.3.'],
  ['Adult size classes of a congenital nevus', 'Small under 1.5 cm; medium 1.5 to 20; large over 20 to 40; giant over 40 cm.'],
  ['Melanoma by age 16: one nevus, several, several with one over 60 cm', '0 of 82; 1%; 8%.'],
  ['When to scan a baby with congenital nevi', 'More than one nevus at birth: MRI in the first 6 months.'],
  ['Café-au-lait criterion for NF1', 'Six or more, over 5 mm before puberty, over 15 mm after.'],
  ['Hair collar sign', 'Ring of long dark hair around a scalp defect: image for a skull or brain defect.'],
  ['Simple coccygeal pit', 'Midline, in the cleft, under 5 mm wide, under 2.5 cm from the anus, no other mark.'],
  ['Hair growing from a pit on the nose', 'Nasal dermoid sinus: CT and MRI before surgery.'],
  ['Subcutaneous fat necrosis: what to follow', 'Calcium, until 6 months after the lumps are gone.'],
  ['Hypomelanotic macules in tuberous sclerosis', 'Three or more, each at least 5 mm: one major criterion.'],
]);
const C4 = spreadAll([
  { id: `case-${BM}-1`, topic: BM, title: 'A dark patch and nine dots', setting: 'Newborn exam, day 2', src: ['nb-cmndutch', 'nb-cmnatlas', 'nb-kinsler17', 'nb-waelchli'], takeaway: 'Multiply, count, scan early when there is more than one, and feel the nevus at every visit.',
    steps: [
      { prompt: 'A term girl with dark brown skin has a black-brown, slightly raised, hairy plaque 16 cm long on the lower back, and nine smaller nevi of 3 to 9 mm on trunk and limbs. What size do you write for adult life?', choices: [
        { text: '16 cm, medium', feedback: 'That is today\'s size.' },
        { text: 'About 45 cm, giant', correct: true, feedback: '16 x 2.8 = 44.8 cm. Over 40 cm is giant; satellites class S1.' },
        { text: 'About 27 cm, which is large', feedback: '1.7 is the factor for the head.' }] },
      { prompt: 'She is well, the neurologic exam is normal. Is an MRI needed?', choices: [
        { text: 'Only if she has a seizure', feedback: 'Melanin shows best before myelin forms. Waiting loses the window.' },
        { text: 'Yes, brain and spine in the first months', correct: true, feedback: 'Right. Several nevi: 21% had an abnormal scan. Before 3 months a feed and wrap often does without anesthesia.' },
        { text: 'No, since nevi of the skin do not affect the brain', feedback: 'They share an early NRAS change with cells in brain and meninges.' }] },
      { prompt: 'The MRI is normal. The parents ask about melanoma.', data: [{ label: 'MRI brain and spine', value: 'normal' }, { label: 'Adult size', value: '45 cm' }, { label: 'Satellites', value: '9' }], choices: [
        { text: 'About 1 to 2% in childhood', correct: true, feedback: 'Yes: 1% with several nevi under 60 cm, and 1 to 2% with a normal scan.' },
        { text: 'About 50%', feedback: 'Far too high, and a common fear from old texts.' },
        { text: 'Zero, because the scan is normal', feedback: 'Low, not zero. One child in the UK group with a normal scan later had a brain melanoma.' }] },
      { prompt: 'They want the whole plaque removed at once to prevent cancer.', choices: [
        { text: 'Agree and book it: surgery before age 1 removes the risk', feedback: 'No study shows that. Melanoma may start in the brain or in deep tissue.' },
        { text: 'Discuss surgery for looks and function, without a promise', correct: true, feedback: 'Right. Staged excision is a choice about scars and appearance.' },
        { text: 'Offer laser as the safer cure', feedback: 'Pigment often returns and it makes follow-up harder.' }] },
      { prompt: 'At 5 months you feel a new firm 1 cm lump within the plaque.', choices: [
        { text: 'Photograph it with a ruler and recheck in 6 months', feedback: 'Too slow for a new firm lump.' },
        { text: 'Biopsy, read by a pathologist who knows CMN', correct: true, feedback: 'Yes. Most are benign proliferations at this age, but the slide has to say so.' },
        { text: 'Liquid nitrogen', feedback: 'It destroys the evidence.' }] },
    ] },
  { id: `case-${BM}-2`, topic: BM, title: 'The blackhead on the nose', setting: 'Clinic, 14 months old', src: ['nb-nasal'], takeaway: 'A pit on the midline of the nose, above all with a hair in it, is a dermoid sinus. Scan first, surgeon second, no squeezing.',
    steps: [
      { prompt: 'A 14-month-old boy with medium brown skin has a "blackhead" on the bridge of the nose since birth. It has been swollen twice. Two fine hairs stick out of it. What is it?', choices: [
        { text: 'Infantile acne with a comedone', feedback: 'Acne makes many lesions on the cheeks, not one midline pit from birth.' },
        { text: 'Nasal dermoid sinus', correct: true, feedback: 'Yes. Hair from a midline pit is diagnostic.' },
        { text: 'Insect bite', feedback: 'Not since birth.' }] },
      { prompt: 'What do you do in the clinic?', choices: [
        { text: 'Squeeze out the plug and culture it', feedback: 'This can push bacteria along a tract toward the dura.' },
        { text: 'Leave it alone and order imaging', correct: true, feedback: 'Right.' },
        { text: 'Punch excision under local', feedback: 'The tract may run through the skull base.' }] },
      { prompt: 'Which imaging?', choices: [
        { text: 'Nasal X-ray in two planes, then a sinus CT', feedback: 'It cannot show the tract.' },
        { text: 'Ultrasound only', feedback: 'It misses the skull base.' },
        { text: 'Fine-cut CT of the skull base and MRI', correct: true, feedback: 'Yes: CT for the bone, MRI for the tract and brain.' }] },
      { prompt: 'The scan shows a tract to the skull base. While he waits for surgery he comes with fever, neck stiffness and a red swollen nose.', data: [{ label: 'Temperature', value: '39.4 °C', flag: 'high' }, { label: 'Heart rate', value: '172/min', flag: 'high' }, { label: 'White cells', value: '24,000/µL', flag: 'high' }], choices: [
        { text: 'Oral cephalexin and a clinic review in 2 days', feedback: 'He may have meningitis.' },
        { text: 'Treat as meningitis now, call neurosurgery', correct: true, feedback: 'Right: cultures and IV antibiotics that cover staph and skin flora, then imaging again.' },
        { text: 'Lance the nose in the emergency room', feedback: 'Drainage belongs in the operating room with a surgeon who has seen the scan.' }] },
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
