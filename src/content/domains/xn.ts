import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in derm-work/verified-xn.md. */
const CDC = 'https://www.cdc.gov';
const PMC = 'https://pmc.ncbi.nlm.nih.gov/articles';
const SOURCES: Source[] = [
  { id: 'xn-pinkmeasles', label: 'CDC Pink Book, chapter 13: Measles', year: 2024, url: `${CDC}/pinkbook/hcp/table-of-contents/chapter-13-measles.html` },
  { id: 'xn-survmeasles', label: 'CDC Manual for the Surveillance of Vaccine-Preventable Diseases, chapter 7: Measles', year: 2025, url: `${CDC}/surv-manual/php/table-of-contents/chapter-7-measles.html` },
  { id: 'xn-cdcmeasles', label: 'CDC: Clinical overview of measles', year: 2026, url: `${CDC}/measles/hcp/clinical-overview/index.html` },
  { id: 'xn-cdcmeasles26', label: 'CDC: Measles prevention and treatment overview, May 2026', year: 2026, url: 'https://cdc.gov/measles/media/pdfs/2026/05/measles-prevention-and-treatment-overview.pdf' },
  { id: 'xn-usmeasles', label: 'CDC: Measles cases and outbreaks, data to December 17, 2026', year: 2026, url: `${CDC}/measles/data-research/` },
  { id: 'xn-cdcig', label: 'CDC: Immune globulin for measles post-exposure prophylaxis', year: 2025, url: `${CDC}/measles/downloads/measles-immune-globulin-post-exposure-prophylaxis.pdf` },
  { id: 'xn-jhumeasles', label: 'Johns Hopkins Bloomberg School of Public Health: Skin assessment guidance, measles', year: 2024, url: 'https://publichealth.jhu.edu/sites/default/files/2024-07/skin-assessment-guidancemeasles7-1124.pdf' },
  { id: 'xn-nhsrash', label: 'NHS: Rashes in babies and children', year: 2025, url: 'https://www.nhs.uk/conditions/rashes-babies-and-children/' },
  { id: 'xn-cdcrubella', label: 'CDC: Clinical overview of rubella', year: 2025, url: `${CDC}/rubella/hcp/clinical-overview/index.html` },
  { id: 'xn-pinkrubella', label: 'CDC Pink Book, chapter 20: Rubella', year: 2024, url: `${CDC}/pinkbook/hcp/table-of-contents/chapter-20-rubella.html` },
  { id: 'xn-crs', label: 'CDC surveillance manual, chapter 15: Congenital rubella syndrome', year: 2024, url: `${CDC}/vaccines/pubs/surv-manual/chpt15-crs.html` },
  { id: 'xn-scarlet', label: 'CDC: Clinical guidance for scarlet fever', year: 2025, url: 'https://cdc.gov/group-a-strep/hcp/clinical-guidance/scarlet-fever.html' },
  { id: 'xn-nhsscarlet', label: 'NHS: Scarlet fever', year: 2025, url: 'https://www.nhs.uk/conditions/scarlet-fever/' },
  { id: 'xn-idsa25', label: 'IDSA guideline: Group A streptococcal pharyngitis, risk assessment using clinical scoring systems, October 2025', year: 2025, url: 'https://www.guidelinecentral.com/guideline/4968342/', note: 'summary page' },
  { id: 'xn-roseola', label: 'MSD Manual Professional: Roseola infantum', year: 2025, url: 'https://www.msdmanuals.com/professional/pediatrics/viral-exanthems-in-infants-and-children/roseola-infantum' },
  { id: 'xn-racgp', label: 'Clinical features of viral exanthems. Aust J Gen Pract 2021', year: 2021, url: 'https://www1.racgp.org.au/ajgp/2021/april/clinical-features-of-viral-exanthems' },
  { id: 'xn-hanparvo', label: 'CDC Health Alert 514: Increase in human parvovirus B19 activity in the United States', year: 2024, url: `${CDC}/han/2024/han00514.html` },
  { id: 'xn-cdcparvo', label: 'CDC infection control in health care personnel: Parvovirus B19', year: 2025, url: `${CDC}/infection-control/hcp/healthcare-personnel-epidemiology-control/parvovirus.html` },
  { id: 'xn-monorash', label: 'Kano Y. Rash after amoxicillin in infectious mononucleosis. Cleve Clin J Med 2025', year: 2025, url: 'https://www.ccjm.org/content/92/6/335.full.txt' },
  { id: 'xn-ebvlab', label: 'CDC: Laboratory testing for Epstein-Barr virus', year: 2024, url: `${CDC}/epstein-barr/php/laboratories/index.html` },
  { id: 'xn-atypical12', label: 'Chuh A and others. Atypical exanthems associated with viral infections. Infect Dis Rep 2012', year: 2012, url: `${PMC}/PMC3892651` },
  { id: 'xn-lateral', label: 'DermNet: Laterothoracic exanthem', year: 2024, url: 'https://dermnetnz.org/topics/laterothoracic-exanthem' },
  { id: 'xn-fourth', label: 'Life in the Fast Lane: Fourth disease', year: 2023, url: 'https://litfl.com/fourth-disease/', note: 'medical history page' },
  { id: 'xn-cdcvzv', label: 'CDC: Clinical features of chickenpox', year: 2024, url: `${CDC}/chickenpox/hcp/clinical-signs/index.html` },
  { id: 'xn-pinkvzv', label: 'CDC Pink Book, chapter 22: Varicella', year: 2024, url: `${CDC}/vaccines/pubs/pinkbook/varicella.html` },
  { id: 'xn-survvzv', label: 'CDC surveillance manual, chapter 17: Varicella', year: 2025, url: `${CDC}/surv-manual/php/table-of-contents/chapter-17-varicella.html` },
  { id: 'xn-cdcvzvrisk', label: 'CDC: Clinical guidance for people at risk for severe varicella', year: 2024, url: `${CDC}/chickenpox/hcp/clinical-guidance/` },
  { id: 'xn-cdcvzvcare', label: 'CDC: Chickenpox prevention and treatment', year: 2024, url: `${CDC}/Chickenpox/about/prevention-treatment.html` },
  { id: 'xn-varizig', label: 'CDC. Updated recommendations for use of VariZIG. MMWR 2013', year: 2013, url: `${CDC}/mmwr/preview/mmwrhtml/mm6228a4.htm` },
  { id: 'xn-vzigdose', label: 'Immunize.org: Dose of VariZIG', year: 2025, url: 'https://immunize.org/ask-experts/what-is-the-recommended-dosage-of-varizig' },
  { id: 'xn-acyoral', label: 'DailyMed: Acyclovir oral suspension', year: 2025, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=37761c4f-4378-472e-a41b-6a1d40575cb7' },
  { id: 'xn-acyiv', label: 'DailyMed: Acyclovir sodium injection', year: 2025, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=69a98000-adef-4323-89a7-09e035a257d4' },
  { id: 'xn-cdczoster', label: 'CDC infection control in health care personnel: Varicella-zoster virus', year: 2025, url: `${CDC}/infection-control/hcp/healthcare-personnel-epidemiology-control/varicella.html` },
  { id: 'xn-mathes', label: 'Mathes EF and others. Eczema coxsackium and unusual cutaneous findings in an enterovirus outbreak. Pediatrics 2013', year: 2013, url: `${PMC}/PMC4074616` },
  { id: 'xn-cdchfmd', label: 'CDC: Hand, foot and mouth disease, symptoms and complications', year: 2024, url: `${CDC}/hand-foot-mouth/signs-symptoms/index.html` },
  { id: 'xn-hfmdschool', label: 'CDC: About hand, foot and mouth disease', year: 2024, url: `${CDC}/hand-foot-mouth/about/index.html` },
  { id: 'xn-msdhfmd', label: 'MSD Manual Professional: Hand, foot and mouth disease', year: 2025, url: 'https://www.msdmanuals.com/professional/infectious-diseases/enteroviruses/hand-foot-and-mouth-disease-hfmd' },
  { id: 'xn-cdcmpox', label: 'CDC: Clinical signs and symptoms of mpox', year: 2026, url: `${CDC}/monkeypox/hcp/clinical-signs/index.html` },
  { id: 'xn-hanmpox', label: 'CDC Health Alert 535: Increasing domestic transmission of clade Ib virus', year: 2026, url: `${CDC}/han/php/notices/han00535.html` },
  { id: 'xn-mpoxvax', label: 'CDC: Mpox vaccine in the United States, September 2026', year: 2026, url: `${CDC}/monkeypox/hcp/vaccine-considerations/index.html` },
  { id: 'xn-smallpox', label: 'CDC: Evaluating patients for smallpox, rash illness protocol', year: 2024, url: `${CDC}/smallpox/hcp/diagnosis-testing/evaluating-patients-rash-illness-protocol.html` },
  { id: 'xn-niceeh', label: 'NICE quality standard 44: Treatment of eczema herpeticum', year: 2013, url: 'https://nice.org.uk/guidance/QS44/chapter/quality-statement-7-treatment-of-eczema-herpeticum' },
  { id: 'xn-aha24', label: 'Jone PN and others. Update on diagnosis and management of Kawasaki disease (American Heart Association). Circulation 2024', year: 2024, url: 'https://kdfoundation.org/wp-content/uploads/2024/11/jone-et-al-2024-update-on-diagnosis-and-management-of-kawasaki-disease-a-scientific-statement-from-the-american-heart.pdf' },
  { id: 'xn-aha17t', label: 'American Heart Association 2017 criteria for Kawasaki disease, table 1 of PMC5803562', year: 2017, url: `${PMC}/PMC5803562/table/T1`, note: 'reprint of the criteria' },
  { id: 'xn-aafpkd', label: 'Kawasaki disease and MIS-C: an overview and comparison. Am Fam Physician 2021', year: 2021, url: 'https://www.aafp.org/pubs/afp/issues/2021/0900/p244.html' },
  { id: 'xn-chopkd', label: "Children's Hospital of Philadelphia: Incomplete Kawasaki disease pathway", year: 2025, url: 'https://www.chop.edu/clinical-pathway/kawasaki-disease-incomplete-kawasaki-disease-incomplete-kd' },
  { id: 'xn-nchkd', label: "Nationwide Children's Hospital: Kawasaki disease clinical pathway", year: 2025, url: 'https://www.nationwidechildrens.org/-/media/nch/for-medical-professionals/clinical-pathways/ip-kawasaki-disease-clinical-pathway.pdf' },
  { id: 'xn-rchkd', label: "Royal Children's Hospital Melbourne: Kawasaki disease", year: 2025, url: 'https://www.rch.org.au/clinicalguide/guideline_index/kawasaki_disease' },
  { id: 'xn-adenokd', label: 'Human adenovirus infection in Kawasaki disease: a confounding bystander? Clin Infect Dis 2013', year: 2013, url: `${PMC}/PMC3732045` },
  { id: 'xn-kdblack', label: 'Black Health: Kawasaki disease on black skin', year: 2025, url: 'https://www.blackhealth.org/on-black-skin/kawasaki-disease/', note: 'health education page, no author named' },
  { id: 'xn-kdrace', label: 'Kawasaki disease and clinical outcome disparities among Black children. J Pediatr 2021', year: 2021, url: `${PMC}/PMC7513890` },
  { id: 'xn-bcg', label: 'Peng Y and others. Age-related differences in clinical characteristics of Kawasaki disease. Braz J Med Biol Res 2021', year: 2021, url: `${PMC}/PMC7812906` },
  { id: 'xn-kdrev', label: 'Lee W and others. Kawasaki disease: beyond the classic diagnostic features. Medicina 2022', year: 2022, url: `${PMC}/PMC9227912` },
  { id: 'xn-kdmas', label: 'Macrophage activation syndrome in Kawasaki disease: systematic review, 2025', year: 2025, url: `${PMC}/PMC11941350` },
  { id: 'xn-cdcmisc', label: 'CDC: MIS-C surveillance case definition, 2023', year: 2023, url: `${CDC}/mis/hcp/case-definition-reporting/` },
  { id: 'xn-acrmisc', label: 'Henderson LA and others. American College of Rheumatology guidance for MIS-C, version 3. Arthritis Rheumatol 2022', year: 2022, url: `${PMC}/PMC9011620/` },
  { id: 'xn-tss', label: 'CDC case definition: Toxic shock syndrome (other than streptococcal), 2011', year: 2011, url: 'https://ndc.services.cdc.gov/case-definitions/toxic-shock-syndrome-2011/' },
];
/** choices[0] is the right one; pos is where it ends up. */
const Q = (topic: string, n: number, pos: number, src: string[], stem: string, choices: string[], why: string): Question => ({ id: `${topic}-${n}`, topic, stem, choices: [...choices.slice(1, pos + 1), choices[0], ...choices.slice(pos + 1)], answer: pos, why, src });
const FC = (topic: string, rows: [string, string][]): Flashcard[] => rows.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
const fact = (title: string, src: string[], body: string, extra: Partial<Fact> = {}): Fact => ({ title, body, src, ...extra });
/** Rotates the choices so that the right one has no fixed place. */
const spreadAll = (list: CaseFile[]) => list.map((c, n): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const k = (i * 2 + n) % s.choices.length; return { ...s, choices: [...s.choices.slice(k), ...s.choices.slice(0, k)] }; }) }));
const NOT_CONFIRMED: string[] = [
  'Fever curves and day-by-day rash maps in the rash clock follow the published order and day ranges; the exact shape between those points is drawn, not measured.',
  'Gloves and socks syndrome: the days a patient stays contagious are an estimate, because fever and rash come together; the review read gives no figure.',
  'School return after a post-exposure measles or varicella vaccine is decided by the local health department; no single national rule was found in the pages read.',
  'The 2025 IDSA strep update was read as a summary page; its first part covers scoring only, so drug doses come from CDC.',
  'VariZIG dose by weight was read at Immunize.org, not in the package insert.',
  'Congenital rubella: percent risk by week is not in the CDC pages read, so only the order of risk is given.',
  'Kawasaki disease on dark skin: the description comes from a health education page and from one US cohort; no guideline read describes the signs by skin tone.',
  'The American Heart Association 2017 statement was not reopened in full; criteria and the incomplete pathway come from a reprinted table, an AAFP review and two hospital pathways.',
  'The rash reader and the look-alike finder use teaching weights set from the sources. They are not validated scores.',
];

/* ─────────────────────────── 1. exanthems ─────────────────────────── */
const EX = 'exanthems';
const T1: Topic = {
  id: EX, name: 'Red rashes of childhood', short: 'Exanthems', pillar: 'infection', hue: 0, icon: 'Thermometer',
  oneLiner: 'Five questions name most childhood rashes: what came before, where it began, what it feels like, what the mouth shows, and who is vaccinated.',
  bigIdeas: [
    'The order tells more than the spots. Measles walks down from the hairline, scarlet fever out from the trunk, roseola arrives when the fever leaves.',
    'Measles is back. If a child has fever, cough, wet red eyes and a rash, isolate first and take the history second.',
    'On brown and black skin the color may not show. Feel for papules or sandpaper, use side light, and look in the mouth and at the eyes.',
    'By the time fifth disease and most drug rashes are visible, the child is no danger to others. With measles and rubella the danger starts days before.',
    'After every exanthem ask who is pregnant, who is a baby and who has a weak immune system. They carry the risk, not the child in front of you.',
    'A few rashes last weeks and mean nothing bad: Gianotti-Crosti and the one-sided laterothoracic exanthem. Say "weeks" on day 1.',
  ],
  tools: ['exanthem-clock', 'rash-reader', 'measles-pep'],
  facts: [
    fact('Words you need', ['xn-pinkmeasles', 'xn-racgp', 'xn-scarlet'], '- Exanthem: a rash that comes with an illness of the whole body. Enanthem: its partner on the mucosa.\n- Morbilliform: like measles, flat and raised spots that merge.\n- Prodrome: the days of illness before the rash. Incubation: from contact to the first symptom.\n- Koplik spots: gray-white grains on a red cheek lining.\n- Pastia lines: darker lines of tiny dots in the folds.\n- Circumoral pallor: a pale ring around the mouth.\n- Reticulate: in a net, like lace.\n- Post-exposure prophylaxis: treatment after contact, before illness.'),
    fact('The numbered diseases', ['xn-fourth'], 'Around 1900 doctors numbered the childhood rashes:\n- First: measles\n- Second: scarlet fever\n- Third: rubella\n- Fourth: Filatov-Dukes disease, dropped; most cases were rubella or scarlet fever\n- Fifth: erythema infectiosum\n- Sixth: roseola\nOnly "fifth" is still in daily use.'),
    fact('Measles: the picture', ['xn-pinkmeasles', 'xn-cdcmeasles', 'xn-jhumeasles', 'xn-nhsrash'], '- Contact to cough 11 to 12 days, to rash 14 days (7 to 21).\n- Prodrome 2 to 4 days: fever climbing in steps to 39.4 to 40.6 °C (103 to 105 °F), cough, runny nose, red watery eyes. Koplik spots 1 to 2 days before the rash.\n- Rash from the hairline to face and neck, then trunk, then limbs. Spots merge on the upper body. It fades from the head down.\n- Light skin: red, then coppery brown. Dark skin: macules can be invisible, but the papules can be felt.\n- Contagious from 4 days before to 4 days after the rash starts.'),
    fact('Measles: what it does, and what to do', ['xn-cdcmeasles', 'xn-cdcmeasles26', 'xn-survmeasles'], 'Pneumonia, ear infection and diarrhea are common. Encephalitis 1 in 1,000; death 1 to 3 in 1,000 children; SSPE, a fatal brain disease, 7 to 10 years later. Highest risk: under 5, over 20, pregnant, immunocompromised.\n- Now: mask, airborne room, N95, phone public health.\n- Test: throat or nasopharyngeal swab for RT-PCR (best in the first 3 days, positive up to 10), plus urine; IgM, often negative before day 3.\n- Vitamin A by mouth today and tomorrow: 50,000 IU under 6 months, 100,000 IU at 6 to 11 months, 200,000 IU from 12 months.\n- Home through day 4 after the rash starts.', { updated: 'CDC May 2026' }),
    fact('Measles in the United States, 2026', ['xn-usmeasles', 'xn-cdcmeasles26'], '9,210 confirmed cases and 22 deaths by December 17, 2026, against 2,289 cases in all of 2025. 96% belonged to outbreaks. Spread went on for more than 12 months, so the country lost its elimination status in 2026.\nTwo MMR doses protect 97%. Infants of 6 to 11 months get an extra early dose before travel abroad, or in an outbreak if the health department says so. That dose does not count toward the two routine ones.', { updated: 'December 2026' }),
    fact('Measles contact: 72 hours and 6 days', ['xn-survmeasles', 'xn-cdcig'], '- MMR within 72 hours of first contact: anyone from 6 months without immunity who may have a live vaccine.\n- Immune globulin within 6 days: infants, pregnant people without immunity, severe immune failure.\n- Muscle dose 0.5 mL/kg, maximum 15 mL, for contacts under 30 kg. By vein 400 mg/kg if pregnant, severely immunocompromised or 30 kg and over.\n- Watch 21 days, 28 after immune globulin.\n- MMR later: 6 months after the muscle dose, 8 months after the vein dose.', { varies: true }),
    fact('Rash after the MMR vaccine', ['xn-pinkmeasles'], 'Vaccine virus grows, so a mild copy can follow. Fever of 39.4 °C or more in 5 to 15% of children without immunity, usually day 7 to 12. A short rash in about 5%, usually day 7 to 10. The child is well, and no other vaccine is held back. If there was a real contact as well, ask for a PCR that separates vaccine virus from wild virus.'),
    fact('Rubella', ['xn-cdcrubella', 'xn-pinkrubella', 'xn-crs'], 'Incubation 17 days (12 to 23). Fine pink spots start on the face, cover the body within 24 hours, do not merge and go in about 3 days. On dark skin they may not show at all: feel for tender nodes behind the ears and on the occiput. Up to half of infections have no symptoms. Up to 70% of adult women get sore joints.\n- Contagious 7 days before to 7 days after the rash. Isolate 7 days.\n- PCR and serology, because the eye is unreliable.\n- In pregnancy: highest fetal risk in the first 12 weeks, rare harm from week 20. Congenital rubella means deafness, cataract and heart defects, and the baby sheds virus for up to a year.'),
    fact('Scarlet fever', ['xn-scarlet', 'xn-nhsscarlet', 'xn-idsa25'], 'Strep throat with a toxin rash. Incubation 2 to 5 days. Fine blanching bumps, rough as sandpaper, start on the trunk; folds darken; palms and soles are spared; the skin peels after about a week. The tongue is first white with red dots, then bare and red. On dark skin trust the fingertips.\n- Amoxicillin 50 mg/kg once a day, maximum 1,000 mg, 10 days. Or penicillin V 250 mg 2 or 3 times a day in children, 10 days. Or one injection of benzathine penicillin G: 600,000 units under 27 kg, 1.2 million from 27 kg.\n- Allergy: cephalexin 20 mg/kg twice a day (maximum 500 mg a dose) unless the reaction was immediate; clindamycin; azithromycin 5 days.\n- School when afebrile and 12 to 24 hours into treatment (UK: 24 hours).', { varies: true }),
    fact('Roseola and fifth disease', ['xn-roseola', 'xn-racgp', 'xn-hanparvo', 'xn-cdcparvo'], '- Roseola (HHV-6): 6 months to 3 years. 39.5 to 40.5 °C for 3 to 7 days in a child who looks fairly well, then the fever drops and rose spots cover the trunk for hours to 2 days. Febrile seizures happen in the hot phase.\n- Fifth disease (parvovirus B19): 4 to 10 years. Mild fever, then a week later slapped cheeks that spare nose and mouth, then a lacy rash on the limbs 1 to 4 days after. No longer contagious once the cheeks are red, so school is fine.\nOn dark skin the slapped cheek is a dusky or darker, slightly swollen patch.'),
    fact('Parvovirus: the people to worry about', ['xn-hanparvo', 'xn-cdcparvo'], '- Pregnancy: about half of adults are immune by age 20 and over 70% by 40. If infected, fetal loss or other harm in 5 to 10%, highest at weeks 9 to 20. Test IgM and IgG after contact.\n- Sickle cell disease and other hemolytic anemia: red cell production stops for about a week (aplastic crisis). These patients are contagious when you meet them.\n- Immune failure: chronic anemia.\n- Risk after contact: about 50% at home, 20 to 50% in a school outbreak.\nCDC warned of a rise in 2024.', { updated: 'CDC alert 2024' }),
    fact('Epstein-Barr virus and amoxicillin', ['xn-monorash', 'xn-ebvlab'], 'A copper-red, itchy, merging rash 7 to 10 days after the antibiotic starts, clear within about a week. Old teaching says 95%; recent studies find 15 to 33%, about the same as with other antibiotics. The virus alters the immune response for a time, so this is not proof of penicillin allergy. Write "rash with mono on amoxicillin, reassess" and see [[drug-rash]].\nThe Monospot is often negative in young children; use VCA IgM and EBNA antibodies.', { updated: 'Review 2025' }),
    fact('Three odd ones that look alarming', ['xn-atypical12', 'xn-racgp', 'xn-lateral'], '- Gianotti-Crosti: age 1 to 6. Even, flat-topped papules 1 to 10 mm on cheeks, buttocks and outer limbs; trunk spared. Lasts 2 to 12 weeks. Most have no hepatitis.\n- Unilateral laterothoracic exanthem: age 1 to 5. Starts in one armpit or groin, spreads down that side, itches. About 5 weeks, at most 3 months.\n- Gloves and socks: swollen hands and feet with purple dots, a sharp edge at wrist and ankle, sore mouth. Usually parvovirus. Clears in 1 to 2 weeks.'),
  ],
  traps: [
    'Looking for "red" on dark skin, seeing nothing, and sending a child with measles back to the waiting room.',
    'Sending only IgM on the first day of the rash. It can be negative until day 3; the swab is the test.',
    'Keeping a child with slapped cheeks out of school. The contagious days are over.',
    'Labeling a teenager with mono "allergic to penicillin" for life.',
    'Forgetting to ask the parent of a child with fifth disease or rubella whether anyone is pregnant.',
    'Giving MMR to a pregnant or severely immunocompromised contact. They need immune globulin.',
  ],
};
const Q1: Question[] = [
  Q(EX, 1, 2, ['xn-pinkmeasles', 'xn-jhumeasles'], 'A 3-year-old boy with very dark skin has had 4 days of fever, cough and watery red eyes. Today his face and neck feel bumpy, but you see no color change. White grains dot the inside of his cheek. He is unvaccinated. What is the first step?', ['Move him to an airborne isolation room', 'Do a rapid strep test and wait for it', 'Send IgM today and see him again in the clinic in 2 days', 'Start amoxicillin for otitis', 'Reassure: roseola'], 'Fever, cough, conjunctivitis, a papular rash that begins at the head, and Koplik spots mean measles. On dark skin macules can be invisible, but papules are felt. Isolation comes before any test. IgM is often negative this early, and roseola begins on the trunk after the fever has gone.'),
  Q(EX, 2, 0, ['xn-survmeasles', 'xn-cdcig'], 'An 8-month-old, 8 kg, sat in a clinic with a measles patient 96 hours ago. The child is well. What do you give?', ['Immune globulin 4 mL into muscle', 'MMR vaccine today', 'Vitamin A 100,000 IU by mouth today', 'Immune globulin 3.2 g by vein', 'Nothing before symptoms'], 'After 72 hours the vaccine no longer protects against this contact, but immune globulin works up to 6 days. The dose is 0.5 mL/kg = 4 mL. The vein dose is for pregnancy, severe immune failure or 30 kg and over. Vitamin A treats measles and does not prevent it.'),
  Q(EX, 3, 3, ['xn-roseola'], 'A 10-month-old girl with light brown skin had 40.2 °C for 4 days and one short febrile seizure. The fever stopped this morning and faint pink-brown spots cover her chest and belly. She is playing. What is next?', ['No tests and no treatment', 'Lumbar puncture and blood culture', 'Amoxicillin for 10 days', 'Echocardiogram', 'Immune globulin 2 g/kg'], 'High fever that ends as a trunk rash appears is roseola, and a well child needs nothing. Kawasaki fever does not stop by itself on day 4 with a playing child. Strep is rare under 1 year and gives a sandpaper rash with fever still present.'),
  Q(EX, 4, 1, ['xn-hanparvo', 'xn-cdcparvo'], 'A kindergarten teacher, 14 weeks pregnant, calls. A pupil came in today with bright "slapped" cheeks and a lacy rash. Which answer is right?', ['Test her for parvovirus IgG and IgM', 'She is safe: the second trimester carries no risk', 'Exclude the pupil for 7 days', 'Give her immune globulin today', 'Give her MMR vaccine'], 'The pupil was contagious days ago, so excluding him now protects no one. Fetal loss or harm follows 5 to 10% of maternal infections, with the highest risk at 9 to 20 weeks, so week 14 is inside it. IgG shows whether she was already immune. No vaccine or immune globulin exists for routine use here.'),
  Q(EX, 5, 4, ['xn-scarlet', 'xn-nhsscarlet'], 'A 6-year-old girl with dark brown skin, 22 kg, has fever, a sore throat and a red tongue with large papillae. Her belly feels like sandpaper and the elbow creases are darker. The rapid strep test is positive. Which prescription is right?', ['Amoxicillin 1,000 mg once a day, 10 days', 'Amoxicillin 550 mg once a day, 10 days', 'Azithromycin 250 mg once a day for 3 days only', 'Cephalexin 250 mg once a day, 10 days', 'Amoxicillin 1,100 mg once a day, 5 days'], 'Scarlet fever is treated like strep throat: 50 mg/kg would be 1,100 mg, so the maximum of 1,000 mg applies, for 10 days. 25 mg/kg is a dose given twice a day, not once. Five days is too short for amoxicillin in the US guidance, and azithromycin is kept for penicillin allergy.'),
  Q(EX, 6, 2, ['xn-monorash', 'xn-ebvlab'], 'A 16-year-old took amoxicillin for a "strep throat" with large coated tonsils. On day 8 an itchy, merging copper-red rash covers his trunk and limbs. He has large neck nodes and a big spleen. Mucosae are normal. What do you write in the allergy field?', ['Rash with suspected mono; reassess later', 'Penicillin: anaphylaxis', 'Penicillin allergy, avoid all beta-lactams', 'Nothing at all', 'Allergy to all antibiotics'], 'Mono changes the immune response for a while, and 15 to 33% of patients get this rash with an aminopenicillin. It is not a lasting IgE allergy in most, so a precise note beats a label, but leaving the field empty loses the event. He should stop the drug and have EBV antibodies tested.'),
  Q(EX, 7, 1, ['xn-atypical12', 'xn-racgp'], 'A 2-year-old with medium brown skin has had an even crop of firm, flat-topped, 3 to 5 mm brown papules on the cheeks, buttocks and outer arms for 10 days. The trunk is clear. He is well, vaccinated against hepatitis B, and has no jaundice. What do you tell his parents?', ['It is harmless and may last 2 to 3 months', 'It will be gone within 3 days without any mark', 'He needs a liver biopsy', 'He must stay out of day care', 'It is scabies: treat the family'], 'Even papules on cheeks, buttocks and outer limbs with a clear trunk are Gianotti-Crosti syndrome, which lasts 2 to 12 weeks. The rash is not contagious. Scabies itches at night, shows burrows and favors wrists and finger webs. A vaccinated child without jaundice needs no liver work-up.'),
];
const F1 = FC(EX, [
  ['Exanthem and enanthem', 'Rash on the skin with a general illness; the matching change on the mucosa.'],
  ['Measles: contagious days', '4 days before to 4 days after the rash starts.'],
  ['Koplik spots', 'Gray-white grains on a red cheek lining, 1 to 2 days before the measles rash.'],
  ['Measles contact: two windows', 'MMR within 72 hours; immune globulin within 6 days.'],
  ['Measles immune globulin doses', '0.5 mL/kg into muscle (maximum 15 mL) under 30 kg; 400 mg/kg by vein if pregnant, severely immunocompromised or heavier.'],
  ['Vitamin A in measles', '50,000 IU under 6 months, 100,000 IU at 6 to 11 months, 200,000 IU from 12 months; today and tomorrow.'],
  ['Fever stops, trunk rash starts', 'Roseola (HHV-6).'],
  ['Slapped cheeks, then lace', 'Fifth disease, parvovirus B19; not contagious once the rash shows.'],
  ['Parvovirus in pregnancy', 'Fetal loss or harm 5 to 10%, highest risk at weeks 9 to 20.'],
  ['Scarlet fever on dark skin', 'Feel for sandpaper; look for dark fold lines and a strawberry tongue.'],
]);
const C1 = spreadAll([
  { id: `case-${EX}-1`, topic: EX, title: 'The bumpy face in the waiting room', setting: 'Pediatric clinic, Florida, January', src: ['xn-pinkmeasles', 'xn-survmeasles', 'xn-cdcmeasles', 'xn-cdcig', 'xn-jhumeasles'], takeaway: 'Isolate on suspicion, swab for PCR, give vitamin A by age, and count hours for every contact: 72 for vaccine, 6 days for immune globulin.',
    steps: [
      { prompt: 'A 15-month-old girl with dark brown skin has been in the waiting room for 20 minutes. Fever for 4 days, cough, runny nose, wet red eyes. The nurse writes "no rash seen".', data: [{ label: 'Temperature', value: '40.1 °C', flag: 'high' }, { label: 'MMR', value: 'none' }, { label: 'Weight', value: '10 kg' }], choices: [
        { text: 'Mask her, move her to a closed room, then examine', correct: true, feedback: 'Yes. Cough, coryza and conjunctivitis with high fever in an unvaccinated child is enough.' },
        { text: 'Leave her in the queue, because without a rash it is not measles', feedback: 'The prodrome is contagious, and "no rash seen" on dark skin is not "no rash".' },
        { text: 'Rapid flu test at the front desk', feedback: 'The test may be useful later, but it is done among the other children.' }] },
      { prompt: 'In side light her forehead and neck are full of small raised spots that you feel better than you see. Inside the cheek: white grains on a red base. Which sample today?', choices: [
        { text: 'Nasopharyngeal swab and urine for RT-PCR, blood for IgM', correct: true, feedback: 'PCR is most sensitive in the first 3 days of the rash.' },
        { text: 'IgM alone now, and a swab only if the IgM is positive', feedback: 'Often negative before day 3 of the rash.' },
        { text: 'No test: treat as roseola', feedback: 'Roseola begins on the trunk after the fever has gone.' }] },
      { prompt: 'She drinks and breathes well. Which drug do you give?', choices: [
        { text: 'Vitamin A 200,000 IU today and tomorrow', correct: true, feedback: 'The dose from 12 months of age, given by a clinician.' },
        { text: 'Vitamin A 50,000 IU every day for a month', feedback: 'That is the single dose for a baby under 6 months; a month of it is toxic.' },
        { text: 'MMR vaccine', feedback: 'She already has the disease.' }] },
      { prompt: 'Her brother is 4 months old and weighs 6.4 kg. She has had the rash for 1 day, so his first contact was about 5 days ago; the health department counts his first exposure as 110 hours ago. What does he need?', choices: [
        { text: 'Immune globulin 3.2 mL into muscle', correct: true, feedback: '0.5 mL/kg x 6.4 kg, still inside the 6 days.' },
        { text: 'MMR vaccine now, and again at 12 months', feedback: 'Too young: 6 months is the lower limit, and 72 hours have passed.' },
        { text: 'Vitamin A as prevention', feedback: 'It does not prevent measles.' }] },
      { prompt: 'When may the girl go back to day care?', choices: [
        { text: 'On day 5 after the rash began', correct: true, feedback: 'She is contagious through day 4.' },
        { text: 'As soon as the fever is gone', feedback: 'The rule is counted from the rash, not from the fever.' },
        { text: 'After the brown marks have faded', feedback: 'Marks can last weeks on dark skin and carry no virus.' }] },
    ] },
  { id: `case-${EX}-2`, topic: EX, title: 'Pale and tired in week 2', setting: 'Emergency department', src: ['xn-hanparvo', 'xn-cdcparvo'], takeaway: 'Parvovirus is harmless to most children. In sickle cell disease it stops red cell production, and in pregnancy it can harm the fetus.',
    steps: [
      { prompt: 'A 7-year-old boy with sickle cell disease and dark brown skin is pale and breathless. He had a mild fever last week. His sister came home from school with "slapped" cheeks 3 days ago.', data: [{ label: 'Hemoglobin', value: '4.6 g/dL (usual 8.2)', flag: 'low' }, { label: 'Reticulocytes', value: '0.3%', flag: 'low' }, { label: 'Platelets', value: '240,000/µL' }], choices: [
        { text: 'Aplastic crisis from parvovirus B19', correct: true, feedback: 'Falling hemoglobin with almost no reticulocytes, and a contact at home.' },
        { text: 'Hemolytic crisis', feedback: 'Then the reticulocytes would be high.' },
        { text: 'Splenic sequestration after the infection', feedback: 'The spleen would be large, and reticulocytes would rise.' }] },
      { prompt: 'What do you do first?', choices: [
        { text: 'Transfuse red cells slowly', correct: true, feedback: 'He needs a bridge until the marrow restarts in about a week.' },
        { text: 'Oral iron', feedback: 'Iron is not the problem.' },
        { text: 'High-dose steroid for one week', feedback: 'It has no role here.' }] },
      { prompt: 'Which room?', choices: [
        { text: 'Single room with droplet precautions', correct: true, feedback: 'Unlike his sister he is still contagious: from before the symptoms to at least a week after.' },
        { text: 'Shared bay: parvovirus is over once a rash appears', feedback: 'True for the slapped cheek, not for aplastic crisis.' },
        { text: 'Airborne negative-pressure room for 21 days', feedback: 'That is for measles or chickenpox.' }] },
      { prompt: 'His mother says she is 12 weeks pregnant.', choices: [
        { text: 'Send parvovirus IgG and IgM', correct: true, feedback: 'IgG alone means immune. New IgM means fetal follow-up with obstetrics.' },
        { text: 'Tell her that the risk ended at 8 weeks', feedback: 'Weeks 9 to 20 carry the highest risk.' },
        { text: 'Give her a parvovirus vaccine', feedback: 'There is none.' }] },
    ] },
]);

/* ─────────────────────────── 2. vesicle-exanthems ─────────────────────────── */
const VE = 'vesicle-exanthems';
const T2: Topic = {
  id: VE, name: 'Chickenpox, hand-foot-mouth and mpox', short: 'Blister rash', pillar: 'infection', hue: 25, icon: 'Droplets',
  oneLiner: 'Press one blister and compare it with its neighbors: thin or deep, mixed stages or one stage, trunk or hands, tells you which virus.',
  bigIdeas: [
    'Mixed stages on the trunk is chickenpox. One stage, deep and firm, is a poxvirus. Oval and gray on palms is hand, foot and mouth disease.',
    'A vaccinated child can still get chickenpox: fewer than 50 spots, mostly papules, often taken for insect bites.',
    'Healthy children under 13 need no acyclovir. Teenagers, pregnant people and anyone with weak immunity do, fast.',
    'VariZIG has a 10-day window and the vaccine a 5-day one. Ask on which day the contact was.',
    'Coxsackievirus A6 breaks the old rules: face, trunk, big blisters, and old eczema covered in erosions. Peeling and lost nails weeks later are normal.',
    'Clade Ib mpox now spreads inside the United States. A few firm, dented, painful spots deserve a swab at any age.',
  ],
  tools: ['vesicle-board', 'varicella-planner', 'hfm-map'],
  facts: [
    fact('Words you need', ['xn-cdcvzv', 'xn-survvzv', 'xn-mathes', 'xn-cdczoster'], '- Vesicle: a blister with clear fluid up to 1 cm. Pustule: the same with pus.\n- Crop: a batch of new spots that appear together.\n- Umbilicated: with a dent in the center.\n- Breakthrough varicella: wild chickenpox more than 42 days after the vaccine.\n- VariZIG: antibody against varicella-zoster virus.\n- Eczema coxsackium: enterovirus blisters crowded on old eczema.\n- Onychomadesis: painless shedding of a nail from its base.\n- Disseminated zoster: spots outside the first dermatome and its neighbors.'),
    fact('Chickenpox: the picture', ['xn-pinkvzv', 'xn-cdcvzv', 'xn-survvzv', 'xn-nhsrash'], 'Incubation 14 to 16 days (10 to 21). 250 to 500 itchy spots in 2 to 4 crops, first on chest, back and face, then everywhere, scalp and mouth too. Each runs from macule to papule to thin blister to crust, so all stages sit side by side. The illness lasts 4 to 7 days.\n- Light skin: a clear drop on a pink halo.\n- Dark skin: the halo is dusky or missing; spots can be darker than or the same color as the skin, and leave dark or pale marks for months.\n- Contagious 1 to 2 days before the rash until every spot is crusted.'),
    fact('Breakthrough and vaccine rash', ['xn-cdcvzv', 'xn-survvzv'], '- Breakthrough: fewer than 50 spots, more papules than blisters, little fever. But 25 to 30% of one-dose cases look like full disease. Still contagious: home until no new spot for 24 hours. PCR of a scab or a scraped papule proves it.\n- Vaccine rash: 4 to 6% get about 5 spots, 5 to 26 days after the dose.\nTwo doses are given at 12 to 15 months and 4 to 6 years.'),
    fact('When chickenpox turns bad', ['xn-cdcvzv', 'xn-cdcvzvcare', 'xn-pinkvzv'], '- Skin first: group A strep or staph in a scratched spot, up to necrotizing fasciitis ([[necrotizing-toxic]]). Pain out of proportion, or fever that returns.\n- Pneumonia, mostly in adults and in pregnancy.\n- Cerebellar ataxia, encephalitis, bleeding.\n- No aspirin: Reye syndrome. Avoid ibuprofen if you can: it has been linked to severe skin infection.\n- Admission: 1 to 2 per 1,000 healthy children.\nSend back for fever over 38.9 °C or beyond 4 days, hot tender skin, confusion, unsteady walking, or trouble breathing.'),
    fact('Acyclovir: who, when, how much', ['xn-cdcvzvrisk', 'xn-acyoral', 'xn-acyiv'], '- No: healthy children of 12 or younger with typical disease.\n- By mouth, within 24 hours of the first spot: over 12 years, chronic skin or lung disease, long-term salicylates, short or inhaled steroid courses; some add the second case in a house and pregnant patients. 20 mg/kg (maximum 800 mg) 4 times a day for 5 days; over 40 kg, 800 mg.\n- By vein: immune failure, pneumonia, encephalitis, hepatitis, low platelets. 10 mg/kg from 12 years, 20 mg/kg under 12, every 8 hours for 7 days, each over 1 hour with good hydration.\nThe label has no proof of benefit for tablets started after 24 hours.'),
    fact('Contact with chickenpox', ['xn-survvzv', 'xn-varizig', 'xn-vzigdose', 'xn-cdcvzvrisk'], '- Healthy and not immune, 12 months or older: vaccine within 5 days, best within 3.\n- Cannot have the vaccine and at high risk: VariZIG into muscle, ideally within 96 hours, up to day 10. 125 IU per 10 kg, 62.5 IU up to 2 kg, maximum 625 IU.\n- Who: immune failure, pregnancy without immunity, newborns in the danger window, hospital preterms (from 28 weeks if the mother is not immune; under 28 weeks or up to 1,000 g always).\n- Home on days 8 to 21; to day 28 after VariZIG.\n- Varicella vaccine at least 5 months after VariZIG.'),
    fact('Pregnancy and the newborn', ['xn-survvzv', 'xn-cdcvzvrisk', 'xn-pinkvzv'], '- Early pregnancy: congenital varicella syndrome (skin scars, small limb, eye and brain damage) in 0.4 to 2.0% of infections in the first or early second trimester.\n- Around birth: if the mother\'s rash starts from 5 days before to 2 days after delivery, the virus crosses and her antibody has not. Up to 30% of these babies died in the past; about 7% now, with VariZIG and intensive care.\n- The mother herself: pneumonia. Breathlessness means a hospital bed and acyclovir by vein.\nOther newborn blisters: [[newborn-blisters]].'),
    fact('Hand, foot and mouth disease', ['xn-cdchfmd', 'xn-msdhfmd', 'xn-hfmdschool'], 'Enteroviruses (coxsackievirus A16, A6, enterovirus A71). Fever 3 to 5 days after infection, then mouth ulcers and oval gray blisters on palms and soles, papules on the buttocks. Mostly under 5. Over in 7 to 10 days.\n- The danger is thirst. Cold drinks and acetaminophen or ibuprofen.\n- Enterovirus A71 can cause meningitis, encephalitis or limb weakness.\n- Day care is allowed with no fever, no constant drooling and a child who can join in.\nOn dark skin the halo is brown to violet, and palms show the blisters best.'),
    fact('Coxsackievirus A6: the atypical kind', ['xn-mathes'], '80 children in the 2011 to 2012 US outbreak:\n- blisters or erosions 99%, over more than 10% of the skin in 61%\n- palms and soles 84%, face 79%, buttocks or groin 76%, trunk 56%\n- crowded on old eczema 55%; like Gianotti-Crosti 37%; purple dots 17%\n- palms and soles peeled in 52% after 1 to 3 weeks; nails changed in 24% after 4 to 6 weeks\nEnterovirus PCR of blister fluid separates it from herpes. If you cannot tell on the first day, treat for herpes.'),
    fact('The lost nail', ['xn-mathes', 'xn-cdchfmd'], 'Four to six weeks later a groove crosses several nails and the old plate lifts off without pain. A normal nail is already underneath. No drug, no fungal culture. Outbreak studies tie it to the virus; CDC still says that the cause is not proven.', { varies: true }),
    fact('Eczema herpeticum: do not miss it', ['xn-niceeh', 'xn-mathes'], 'Herpes simplex in eczema skin: painful clusters, then punched-out erosions 1 to 3 mm, all the same size, with fever and a listless child. Start acyclovir at once, before the PCR result. Spots near an eye need an eye doctor the same day. Coxsackium looks alike but adds palms, soles, mouth and a day-care outbreak. More in [[atopic-dermatitis]].'),
    fact('Mpox in 2026', ['xn-cdcmpox', 'xn-hanmpox', 'xn-mpoxvax'], 'Incubation 3 to 17 days. Fever and large nodes, or straight to spots: genital, anal, mouth, face, hands. Macule, papule, vesicle (1 to 2 days each), pustule 5 to 7 days, scabs for 1 to 2 weeks. Firm, deep, round, often dented, in one stage per area. Contagious until scabs are off and new skin has formed.\n- Clade Ib: over 360 US cases in 31 states and Puerto Rico since November 2024, over 300 of them since June 2026, now spreading without travel.\n- Swab lesions for orthopoxvirus PCR with clade. Isolate.\n- Tecovirimat did not speed healing in trials.\n- JYNNEOS: 2 doses under the skin, 28 days apart; under 18 by emergency authorization. After contact: within 4 days, up to 14.', { updated: 'CDC alert 2026' }),
    fact('Smallpox against chickenpox: why stages matter', ['xn-smallpox'], 'Smallpox was last caught in nature in 1977, but its three major criteria still teach the eye:\n- fever of 38.3 °C or more for 1 to 4 days before the rash\n- deep, firm, round, well-defined spots\n- all spots on any one body part in the same stage\nChickenpox has little prodrome, thin blisters, mixed stages within 24 hours, more on the trunk, and rarely palms or soles.'),
  ],
  traps: [
    'Calling a rash "not chickenpox, she is vaccinated". Breakthrough disease has papules, few blisters, and still spreads.',
    'Giving aspirin for the fever of chickenpox, or missing invasive strep because "it is only chickenpox".',
    'Letting day 10 pass while waiting for a titer in a leukemia patient who sat beside a case.',
    'Treating atypical hand, foot and mouth disease as herpes for a week, or herpes as hand, foot and mouth disease for a day.',
    'Culturing nails for fungus when they shed a month after a fever.',
    'Asking adults with firm genital spots about syphilis only. Swab for mpox too, and test for both.',
  ],
};
const Q2: Question[] = [
  Q(VE, 1, 3, ['xn-cdcvzv', 'xn-survvzv'], 'A 5-year-old boy with brown skin had one varicella vaccine dose. He has 25 itchy papules on the trunk, two with a tiny blister, and no fever. A classmate had chickenpox 2 weeks ago. What is right?', ['He is contagious until 24 hours without new spots', 'He is immune, so these are insect bites', 'He needs VariZIG', 'He must have acyclovir by vein', 'He can stay in class, because papules do not spread virus'], 'Fewer than 50 spots, mostly papules, after vaccination is breakthrough varicella. It spreads, and because crusts may never form, the end point is 24 hours without new spots. VariZIG prevents and does not treat, and a healthy child needs no intravenous drug.'),
  Q(VE, 2, 1, ['xn-survvzv', 'xn-varizig', 'xn-vzigdose'], 'A baby is born at term, 3.2 kg. The mother broke out in chickenpox yesterday, one day before the birth. The baby looks well. What do you give?', ['VariZIG 125 IU into muscle', 'Nothing: mother\'s antibody protects', 'Varicella vaccine', 'VariZIG 625 IU into muscle', 'Oral acyclovir for 5 days'], 'A maternal rash from 5 days before to 2 days after birth means that virus crossed without antibody. The dose is 125 IU from 2.1 to 10 kg; 625 IU is the maximum for large adults. The vaccine is for 12 months and older, and tablets are not used at this age.'),
  Q(VE, 3, 0, ['xn-cdcvzvrisk', 'xn-acyoral'], 'A healthy 8-year-old girl, 26 kg, woke with 60 spots in all stages on the trunk. Temperature 38.2 °C. She drinks and plays. What do you prescribe?', ['Acetaminophen and itch relief only', 'Acyclovir 520 mg 4 times a day', 'Aspirin for the fever', 'Acyclovir 260 mg by vein', 'Cephalexin for 7 days to prevent skin infection'], 'Healthy children of 12 or younger with typical chickenpox do not need an antiviral. 520 mg would be the correct dose if she had, for example, chronic lung disease. Aspirin is banned because of Reye syndrome, and preventive antibiotics have no role.'),
  Q(VE, 4, 4, ['xn-cdcvzvrisk', 'xn-acyiv'], 'A 9-year-old boy with leukemia and very dark skin, 28 kg, has 30 fresh blisters since last night. He looks well and the chest film is clear. What is the best treatment?', ['Acyclovir 560 mg by vein every 8 hours', 'Acyclovir 560 mg by mouth 4 times a day', 'VariZIG 375 IU alone', 'Varicella vaccine', 'Wait: treat if he coughs'], 'Immune failure means intravenous acyclovir at once: 20 mg/kg under 12 years, every 8 hours for 7 days, over 1 hour with fluids. VariZIG works only before the illness. Waiting for lung signs is waiting for the complication that kills.'),
  Q(VE, 5, 2, ['xn-mathes', 'xn-cdchfmd'], 'A 2-year-old had a fever with blisters around the mouth and on hands and feet 5 weeks ago. Now several fingernails show a groove and one is lifting off. It does not hurt. What is next?', ['Reassure: new nails are already growing', 'Terbinafine for 12 weeks', 'Nail clippings for fungal culture, then an antifungal', 'Zinc level and hair analysis', 'Skeletal survey'], 'Painless shedding of several nails 4 to 6 weeks after hand, foot and mouth disease is onychomadesis, and it heals alone. In the A6 outbreak 24% had nail changes. Fungus rarely hits many nails of a toddler at once, and it thickens a nail before it lifts.'),
  Q(VE, 6, 3, ['xn-cdcmpox', 'xn-hanmpox'], 'A 28-year-old man with dark brown skin has 5 painful, firm, dented pustules, all alike, on the genital skin and lip, and large groin nodes. No travel. Which test do you send first?', ['Swab of lesions for orthopoxvirus PCR with clade', 'Tzanck smear alone', 'Skin biopsy with immunofluorescence for vasculitis', 'Varicella IgG', 'No test: no travel, no mpox'], 'Few deep, umbilicated spots in one stage with large nodes are mpox. Clade Ib spreads in the United States without travel since August 2026, so travel is no filter. Test for syphilis, HIV, gonorrhea and chlamydia on the same visit. Varicella IgG shows only past infection.'),
  Q(VE, 7, 1, ['xn-survvzv', 'xn-varizig'], 'A pregnant woman without immunity, 24 weeks, shared a car with her nephew 6 days ago. He now has chickenpox. She is well. What is right?', ['VariZIG today, then watch to day 28', 'Varicella vaccine today', 'VariZIG is useless after 96 hours', 'Nothing: week 24 is safe for mother and child', 'Acyclovir by vein for 7 days'], 'VariZIG is best within 96 hours but may be given up to day 10. It protects her above all from pneumonia, and it can delay the rash, so she is watched for 28 days. The live vaccine is not given in pregnancy; intravenous acyclovir treats complications.'),
];
const F2 = FC(VE, [
  ['Chickenpox incubation', '14 to 16 days, range 10 to 21.'],
  ['Chickenpox: contagious until', 'All spots are crusted; without crusts, 24 hours with no new spot.'],
  ['Breakthrough varicella', 'Wild virus more than 42 days after vaccine: fewer than 50 spots, mostly papules.'],
  ['VariZIG: window and dose', 'Up to day 10, ideally 96 hours; 125 IU per 10 kg, 62.5 IU up to 2 kg, maximum 625 IU.'],
  ['Newborn danger window', 'Mother\'s chickenpox rash from 5 days before to 2 days after birth.'],
  ['Oral acyclovir for chickenpox', '20 mg/kg (maximum 800 mg) 4 times a day for 5 days, started within 24 hours.'],
  ['Eczema coxsackium', 'Coxsackievirus A6 blisters and erosions crowded on old eczema; 55% in the US outbreak.'],
  ['Onychomadesis', 'Painless nail shedding 4 to 6 weeks after hand, foot and mouth disease.'],
  ['Mpox lesion in five words', 'Firm, deep, round, dented, same-stage.'],
  ['Three major criteria of smallpox', 'High fever 1 to 4 days before; deep firm round spots; same stage on one body part.'],
]);
const C2 = spreadAll([
  { id: `case-${VE}-1`, topic: VE, title: 'Blisters on the eczema', setting: 'Urgent care, late summer', src: ['xn-mathes', 'xn-niceeh', 'xn-cdchfmd', 'xn-hfmdschool'], takeaway: 'Erosions on eczema are herpes until you have looked at palms, soles, mouth and the PCR. Later peeling and nail loss are part of coxsackievirus A6.',
    steps: [
      { prompt: 'A 20-month-old boy with brown skin and eczema has a fever since yesterday. Today both elbow creases are crowded with blisters and small raw spots on a dusky base.', data: [{ label: 'Temperature', value: '39.2 °C', flag: 'high' }, { label: 'Weight', value: '11 kg' }], choices: [
        { text: 'Look at palms, soles, mouth and eyes before naming it', correct: true, feedback: 'Two viruses do this. The other sites separate them.' },
        { text: 'Double the topical steroid', feedback: 'A flare does not come with fever and blisters.' },
        { text: 'Bleach baths, a moisturizer, and review in one week', feedback: 'If this is herpes, a day matters.' }] },
      { prompt: 'You find oval gray blisters on both palms, ulcers on the tongue, and crusted spots around the mouth. Two children at day care have the same. The eyes are clear.', choices: [
        { text: 'Most likely eczema coxsackium; send HSV and enterovirus PCR', correct: true, feedback: 'Palms, mouth and an outbreak favor coxsackievirus A6. The swab settles it.' },
        { text: 'Chickenpox, since both have blisters and fever at this age', feedback: 'It spares palms and starts on the trunk with crops.' },
        { text: 'Scabies with infection', feedback: 'It does not start overnight with fever.' }] },
      { prompt: 'PCR takes until tomorrow. He is irritable, and you cannot exclude herpes. What do you do tonight?', choices: [
        { text: 'Start acyclovir and stop it if the HSV PCR is negative', correct: true, feedback: 'One day of acyclovir costs little; a day of untreated herpes in eczema costs more.' },
        { text: 'Wait for the result without treatment, whatever happens', feedback: 'Acceptable only if you are sure, and you are not.' },
        { text: 'Oral prednisolone', feedback: 'It can help the herpes virus spread.' }] },
      { prompt: 'HSV negative, enterovirus positive. He drinks poorly and has had one wet diaper since morning.', choices: [
        { text: 'Pain relief before drinks, small cold sips, recheck today', correct: true, feedback: 'Thirst is the main danger. Restart his moisturizer and steroid once the raw spots close.' },
        { text: 'Continue acyclovir for 10 days', feedback: 'It does nothing against enteroviruses.' },
        { text: 'Oral antibiotic for the mouth ulcers and the crusted spots', feedback: 'They are viral.' }] },
      { prompt: 'His mother calls 5 weeks later: two thumbnails are coming off.', choices: [
        { text: 'Normal after this virus; trim the loose edge', correct: true, feedback: 'The new nail is already there.' },
        { text: 'Start an antifungal', feedback: 'Several nails at once after a fever is not fungus.' },
        { text: 'Test for thyroid disease and iron deficiency', feedback: 'Not needed in a well child with this story.' }] },
    ] },
  { id: `case-${VE}-2`, topic: VE, title: 'Contact on the oncology ward', setting: 'Pediatric hospital', src: ['xn-survvzv', 'xn-varizig', 'xn-vzigdose', 'xn-cdcvzvrisk', 'xn-acyiv'], takeaway: 'Count the days, give VariZIG up to day 10, isolate from day 8 to day 28, and treat the first spot by vein.',
    steps: [
      { prompt: 'A 6-year-old girl with leukemia and dark skin shared the playroom 5 days ago with a visitor who has chickenpox today. She has no written vaccine or disease. She is well.', data: [{ label: 'Weight', value: '20 kg' }, { label: 'Absolute lymphocytes', value: '300/µL', flag: 'low' }], choices: [
        { text: 'VariZIG today', correct: true, feedback: 'Day 5 is past the ideal 96 hours but inside the 10 days.' },
        { text: 'Varicella vaccine today', feedback: 'A live vaccine is unsafe in this child.' },
        { text: 'Too late: watch only', feedback: 'The window was widened from 96 hours to 10 days in the 2013 CDC update.' }] },
      { prompt: 'Which dose?', choices: [
        { text: '250 IU into muscle', correct: true, feedback: '125 IU for each 10 kg.' },
        { text: '625 IU into muscle', feedback: 'That is the maximum, for people over 40 kg.' },
        { text: '62.5 IU into muscle', feedback: 'That is for babies up to 2 kg.' }] },
      { prompt: 'When must she be in an airborne room if she stays in the hospital?', choices: [
        { text: 'From day 8 to day 28 after the contact', correct: true, feedback: 'VariZIG can lengthen the incubation by a week.' },
        { text: 'From day 1 to day 7', feedback: 'She cannot be contagious so early.' },
        { text: 'Only once spots appear', feedback: 'She would be contagious 1 to 2 days before.' }] },
      { prompt: 'On day 19 she has four papules and one blister on the chest. No fever.', data: [{ label: 'SpO₂', value: '98%' }, { label: 'Creatinine', value: '0.4 mg/dL' }], choices: [
        { text: 'Acyclovir 400 mg by vein every 8 hours', correct: true, feedback: '20 mg/kg under 12 years, over 1 hour, with fluids; watch creatinine, ALT and breathing.' },
        { text: 'Acyclovir 400 mg by mouth 4 times a day', feedback: 'Right milligrams, wrong route for a child without lymphocytes.' },
        { text: 'A second VariZIG dose', feedback: 'Antibody does not treat disease that has started.' }] },
    ] },
]);

/* ─────────────────────────── 3. kawasaki-misc ─────────────────────────── */
const KD = 'kawasaki-misc';
const T3: Topic = {
  id: KD, name: 'Kawasaki disease and MIS-C', short: 'Kawasaki', pillar: 'infection', hue: 345, icon: 'HeartPulse',
  oneLiner: 'Fever that will not go, plus red eyes, cracked lips, rash, swollen hands and one neck node: treat before day 10 to save the coronary arteries.',
  bigIdeas: [
    'Kawasaki disease is counted, not seen: days of fever and five signs, including signs that have already gone.',
    'The youngest show the fewest signs and lose the most. An infant under 6 months with 7 days of fever needs CRP, ESR and an echocardiogram.',
    'On dark skin the rash is dusky and easy to miss. Red eyes, cracked lips and swollen hands look the same on everyone.',
    'IVIG 2 g/kg before day 10 cuts coronary damage from about 1 in 4 to about 1 in 20.',
    'Children under 6 months, or with a coronary Z score of 2.5 or more, get a second drug from the start.',
    'Older child, belly pain, low blood pressure, low platelets and COVID weeks ago: think MIS-C.',
  ],
  tools: ['kawasaki-criteria', 'kd-or-else', 'coronary-z'],
  facts: [
    fact('Words you need', ['xn-aha24', 'xn-aafpkd', 'xn-cdcmisc'], '- Kawasaki disease: inflammation of medium arteries of unknown cause in young children.\n- Coronary aneurysm: a stretched, weak stretch of a heart artery.\n- Z score: how many standard deviations an artery is wider than in children of the same body size.\n- IVIG: pooled antibody given by vein.\n- IVIG resistance: fever 36 hours or more after the end of the infusion.\n- Limbus: the edge of the iris. Kawasaki leaves a white ring there.\n- MIS-C: multisystem inflammatory syndrome in children, weeks after COVID.\n- Macrophage activation syndrome: runaway inflammation with very high ferritin and falling blood counts.'),
    fact('Complete Kawasaki disease', ['xn-aha17t', 'xn-aha24', 'xn-aafpkd'], 'Fever for 5 days or more and at least 4 of 5 signs. With 4 or more signs, day 4 is enough.\n- Eyes: both red, no discharge, clear ring at the limbus\n- Mouth: red cracked lips, strawberry tongue, red throat\n- Rash: any form except blisters, often worst in the groin\n- Hands and feet: red and swollen; peeling from the nail edge in week 2 to 3\n- Neck node: over 1.5 cm, usually one side\nAgainst it: mouth ulcers, pus on the tonsils, sticky or one-sided red eye, blisters.'),
    fact('The signs on brown and black skin', ['xn-kdblack', 'xn-kdrace'], 'The rash looks darker, violet or dusky; palms may only swell. Lean on what does not depend on color: red sclera, split and bleeding lips, tight swollen hands, peeling fingertips, the node.\nIn an Alabama cohort (177 Black and 192 white children) a rash was written down in 58% against 72%. Black children answered IVIG less often (86.6 against 95.6%), stayed longer, and more kept coronary changes at the second follow-up (14.5 against 6.3%).'),
    fact('Clues that are not criteria', ['xn-rchkd', 'xn-bcg', 'xn-kdrev', 'xn-aafpkd'], '- Peeling in the groin while the fever is still on\n- Misery beyond any other fever\n- A red, hard BCG scar: 43.5% under 1 year, 6.3% at 1 to 5 years, none later (one Chinese cohort)\n- Uveitis on the slit lamp: 29% in one series\n- Sore joints, more in older children\n- Pus cells but no bacteria in the urine\n- Beau lines, grooves across the nails, months later'),
    fact('Incomplete Kawasaki disease', ['xn-aafpkd', 'xn-chopkd', 'xn-aha24'], 'Start here with 5 days of fever and 2 or 3 signs, or an infant with 7 days of fever and no explanation.\n- CRP under 3.0 mg/dL and ESR under 40: examine daily, repeat if fever goes on.\n- CRP 3.0 or more, or ESR 40 or more: treat if 3 of 6 are present: anemia for age, platelets 450,000 or more after day 7, albumin 3.0 g/dL or less, high ALT, white cells 15,000 or more, 10 or more white cells per field in urine.\n- Or treat if the echo is positive: LAD or right coronary Z of 2.5 or more, an aneurysm, or 3 lesser changes.\n- Under 6 months: often only fever and a cross baby, and the highest rate of aneurysms. Of those with a normal first echo, 18% reached a Z of 2.5 within 8 weeks, so repeat it.\nSome hospitals start the pathway on day 4.', { varies: true }),
    fact('First treatment', ['xn-aha24', 'xn-nchkd', 'xn-rchkd'], '- IVIG 2 g/kg once over 8 to 12 hours, before day 10, later too if inflammation goes on. Many hospitals cap at 100 g.\n- Aspirin 30 to 50 mg/kg a day in 4 doses until afebrile (some centers 80 to 100), then 3 to 5 mg/kg once a day, maximum 81 mg. Melbourne gives 5 mg/kg from the start: higher doses have not improved the arteries.\n- Hemolysis follows IVIG in about 1%, mostly in blood groups other than O: check hemoglobin if the child turns pale.\n- ESR stays high after IVIG. Follow CRP.', { varies: true, updated: 'AHA 2024' }),
    fact('High risk and resistant disease', ['xn-aha24', 'xn-aafpkd'], 'High risk: under 6 months, or a Z score of 2.5 or more on the first echo. Add from the start:\n- prednisolone 2 mg/kg a day in 3 doses (maximum 60 mg) for 5 days, then taper, or\n- infliximab 10 mg/kg once over 2 hours.\nResistance: fever 36 hours or more after IVIG ends, or fever that returns. Options: second IVIG, steroid, infliximab, cyclosporine 5 mg/kg a day, anakinra. No trial has compared all of them head to head.', { updated: 'AHA 2024' }),
    fact('Z score to treatment', ['xn-aha24'], '- Under 2: normal. Low-dose aspirin 6 weeks.\n- 2 to under 2.5: dilation. The same, stop if normal at 6 weeks.\n- 2.5 to under 5: small aneurysm. Aspirin goes on.\n- 5 to under 10 and under 8 mm: medium. Aspirin plus clopidogrel.\n- 10 or more, or 8 mm or more: giant. Aspirin plus warfarin, low-molecular-weight heparin or a direct oral anticoagulant.\nEcho at diagnosis, 1 to 2 weeks and 4 to 6 weeks; within a week if the Z is 2.5 or more.', { updated: 'AHA 2024' }),
    fact('Vaccines, aspirin and Reye', ['xn-aha24', 'xn-nchkd', 'xn-rchkd', 'xn-pinkvzv'], '- MMR and varicella vaccine: wait 11 months after IVIG, because its antibody blocks them. In a measles outbreak give the dose now and repeat it after 11 months.\n- Inactivated vaccines: on time. Flu shot in season, because flu plus aspirin can cause Reye syndrome.\n- No ibuprofen while on low-dose aspirin.\n- After varicella vaccine, the maker advises no salicylate for 6 weeks.'),
    fact('Shock and macrophage activation', ['xn-aha24', 'xn-kdmas', 'xn-tss'], '- Kawasaki shock syndrome: rare, low blood pressure with or without a weak heart. Often first treated as sepsis or toxic shock ([[necrotizing-toxic]]).\n- Macrophage activation syndrome: 0.9 to 1.9%. Fever goes on, spleen and liver grow, platelets fall (median 88,000), ferritin climbs (median 2,376 ng/mL). 11 of 176 reported children died. Steroids, cyclosporine or anakinra with hematology.\nLow platelets in "Kawasaki disease" are a warning, not a comfort.', { updated: 'Review 2025' }),
    fact('MIS-C: definition', ['xn-cdcmisc', 'xn-acrmisc'], 'Under 21, fever of 38.0 °C or more, in the hospital, CRP 3.0 mg/dL or more, and at least 2 of 5: heart (ejection fraction under 55%, coronary change, troponin), skin and mucosa, shock, gut, blood (platelets under 150,000 or lymphocytes under 1,000). Plus evidence of COVID within 60 days, and no better diagnosis. A final diagnosis of Kawasaki disease excludes it.\nTreatment: IVIG 2 g/kg by ideal weight, maximum 100 g, with methylprednisolone 1 to 2 mg/kg a day; low-dose aspirin unless platelets are 80,000 or less. Check heart function before the IVIG volume.', { updated: 'CDC 2023' }),
    fact('Kawasaki or MIS-C?', ['xn-aafpkd', 'xn-acrmisc'], '- Age: about 3 years, against 7 to 9.\n- Gut: some, against about 80%.\n- Shock and weak heart: rare, against common.\n- Platelets: high after week 1, against low. Lymphocytes: normal, against low.\n- Coronary aneurysms: more in Kawasaki disease.\n- Ancestry: more in East Asian children, against more in Black and Hispanic children.\nBoth get IVIG, so treatment does not wait for the name.'),
    fact('A positive virus test does not end the search', ['xn-adenokd', 'xn-rchkd', 'xn-nchkd'], 'About a third of children with Kawasaki disease carry a respiratory virus. Adenovirus was found in 10 of 77 (13%), and in 5 of 20 with incomplete disease. True adenovirus disease has tears or pus, often one eye first, and coated tonsils. If the signs add up to Kawasaki, treat.'),
  ],
  traps: [
    'Striking a sign off the list because it is gone today. Ask, look at phone photos, and count it.',
    'Waiting for day 5 with four clear signs, or for the echocardiogram before giving IVIG.',
    'Blaming the red lips and rash on the antibiotic given on day 3.',
    'Trusting a normal first echocardiogram in a 3-month-old.',
    'Giving MMR at the 12-month visit, 4 months after IVIG.',
    'Rushing in 2 g/kg of IVIG when the heart is already weak. Echo first, then slowly.',
  ],
};
const Q3: Question[] = [
  Q(KD, 1, 1, ['xn-aha24', 'xn-aha17t'], 'A 2-year-old girl with very dark skin has had a fever for 4 days. Both eyes are red without discharge, her lips are split, her hands are tight and swollen, and dusky patches cover the groin. No node. What now?', ['Treat as Kawasaki disease today', 'Wait for day 5, then decide', 'Wait for a neck node', 'Give amoxicillin for scarlet fever', 'Biopsy the rash'], 'Four principal signs with 4 days of fever are enough. The node is not required. Scarlet fever does not cause red eyes or swollen hands, and biopsy does not help. The groin patches are the rash as it looks on dark skin.'),
  Q(KD, 2, 3, ['xn-aafpkd', 'xn-chopkd', 'xn-aha24'], 'A 4-month-old boy has had 8 days of fever. Cultures are sterile. He had a rash for one day. CRP 12 mg/dL, ESR 80 mm/h, hemoglobin low for age, platelets 620,000/µL, urine 25 white cells per field with no growth. What is next?', ['IVIG and an echocardiogram now', 'Stop: he has only one sign', 'A second course of antibiotics', 'Recheck in a week', 'Bone marrow examination'], 'An infant with 7 days of unexplained fever enters the incomplete pathway even without signs. CRP and ESR are high and 3 of 6 supporting labs are present (anemia, platelets after day 7, sterile pyuria), so he is treated. Under 6 months he is also high risk, so a second drug is added.'),
  Q(KD, 3, 0, ['xn-aha24', 'xn-nchkd'], 'A 3-year-old, 15 kg, has complete Kawasaki disease on day 6. Coronary arteries are normal. Which first dose of IVIG is right?', ['30 g once over 8 to 12 hours', '6 g a day for 5 days, 2 hours each', '15 g once over 2 hours', '30 g pushed over 30 minutes', '7.5 g once over 12 hours'], 'The dose is 2 g/kg as one infusion over 8 to 12 hours: 30 g here. A course split over days is not the standard of care. A push over minutes or 2 hours loads the heart with fluid, and 7.5 g is only 0.5 g/kg.'),
  Q(KD, 4, 4, ['xn-aha24'], 'A 5-year-old boy with brown skin got IVIG and aspirin for Kawasaki disease. The infusion ended 40 hours ago. His temperature is 38.9 °C again and no other cause is found. What does this mean?', ['IVIG resistance: add a second treatment', 'A normal reaction to IVIG', 'Aspirin poisoning', 'Allergy to IVIG, which must never be repeated', 'Proof of a bacterial infection'], 'Fever 36 hours or more after the end of IVIG defines resistance and raises the risk of aneurysm. Options are a second IVIG dose, a steroid or infliximab. Infusion fever comes in the first 36 hours, which is why the count starts at the end of the drip.'),
  Q(KD, 5, 2, ['xn-cdcmisc', 'xn-acrmisc', 'xn-aafpkd'], 'A 9-year-old Black boy has had 4 days of fever, belly pain, vomiting, red eyes and cold hands. Blood pressure 76/40 mmHg, platelets 110,000/µL, lymphocytes 600/µL, CRP 24 mg/dL, troponin raised. The family had COVID 5 weeks ago. Which first treatment fits?', ['IVIG with a steroid, after checking heart function', 'High-dose aspirin alone until platelets normalize', 'Appendectomy', 'A second MMR dose', 'Clopidogrel and discharge'], 'Low platelets, low lymphocytes, gut signs, shock and heart injury weeks after COVID are MIS-C. IVIG 2 g/kg plus methylprednisolone 1 to 2 mg/kg a day is first line, and echo comes first because of the fluid volume. Antibiotics run until septic and toxic shock are excluded.'),
  Q(KD, 6, 1, ['xn-aha24'], 'Six weeks after Kawasaki disease, a girl\'s left anterior descending artery measures 5.1 mm with a Z score of 7.2. Which treatment matches?', ['Low-dose aspirin and clopidogrel', 'No drug: stop aspirin', 'Aspirin and warfarin', 'High-dose aspirin', 'Clopidogrel for 6 weeks, no aspirin'], 'A Z of 5 to under 10 with a width under 8 mm is a medium aneurysm, treated with two antiplatelet drugs. Anticoagulation starts at a Z of 10 or 8 mm. Stopping aspirin at 6 weeks is right only when the arteries are normal.'),
  Q(KD, 7, 3, ['xn-aha24', 'xn-nchkd'], 'A boy had IVIG for Kawasaki disease at 9 months. He comes for his 12-month visit. There is no measles outbreak. What about MMR and varicella vaccine?', ['Give both 11 months after the IVIG', 'Give both today', 'Never give live vaccines to him', 'Give them once aspirin is stopped', 'Give MMR today and varicella later'], 'Antibody in 2 g/kg of IVIG blocks live vaccines for about 11 months, so he gets them at about 20 months. Inactivated vaccines stay on time. With real measles exposure the dose is given now and repeated after 11 months.'),
];
const F3 = FC(KD, [
  ['Five signs of Kawasaki disease', 'Red eyes without discharge, lips and tongue, rash, hands and feet, neck node over 1.5 cm.'],
  ['Complete Kawasaki disease', '5 days of fever with 4 of 5 signs; day 4 is enough with 4 or more.'],
  ['Who enters the incomplete pathway', '5 days of fever with 2 or 3 signs, or an infant with 7 days of unexplained fever.'],
  ['Six supporting labs', 'Anemia, platelets 450,000 or more after day 7, albumin 3.0 or less, ALT up, white cells 15,000 or more, 10 or more white cells per field in urine.'],
  ['IVIG dose', '2 g/kg once over 8 to 12 hours, before day 10.'],
  ['IVIG resistance', 'Fever 36 hours or more after the infusion ends.'],
  ['High risk at diagnosis (AHA 2024)', 'Under 6 months, or coronary Z score of 2.5 or more: add a steroid or infliximab.'],
  ['Giant aneurysm', 'Z score of 10 or more, or 8 mm or more: aspirin plus anticoagulation.'],
  ['Live vaccines after IVIG 2 g/kg', '11 months.'],
  ['MIS-C against Kawasaki', 'Older child, gut signs, shock, low platelets and lymphocytes, COVID within 60 days.'],
]);
const C3 = spreadAll([
  { id: `case-${KD}-1`, topic: KD, title: 'Seven days, one sign', setting: 'Community emergency department', src: ['xn-aafpkd', 'xn-chopkd', 'xn-aha24', 'xn-nchkd'], takeaway: 'Under 6 months, count days and labs, not signs. Echo early, treat with IVIG plus a second drug, and echo again even if the first was normal.',
    steps: [
      { prompt: 'A 3-month-old girl with dark brown skin has had fever for 7 days and cries when held. Two courses of antibiotics did nothing. Her mother has a phone photo of red eyes on day 3; today they are clear.', data: [{ label: 'Temperature', value: '39.4 °C', flag: 'high' }, { label: 'Weight', value: '5.5 kg' }, { label: 'Blood and urine culture', value: 'no growth' }], choices: [
        { text: 'Kawasaki work-up: CRP, ESR, blood, urine', correct: true, feedback: 'Seven days of fever in an infant is the entry ticket, and the red eyes on the photo count.' },
        { text: 'Not Kawasaki disease, because she has only one sign', feedback: 'Infants under 6 months are the ones who show too few signs.' },
        { text: 'A third antibiotic', feedback: 'Two sterile cultures and 7 days say to look elsewhere.' }] },
      { prompt: 'The blood is back.', data: [{ label: 'CRP', value: '9.8 mg/dL', flag: 'high' }, { label: 'ESR', value: '76 mm/h', flag: 'high' }, { label: 'Hemoglobin', value: '8.4 g/dL', flag: 'low' }, { label: 'White cells', value: '19,200/µL', flag: 'high' }, { label: 'Albumin', value: '2.7 g/dL', flag: 'low' }, { label: 'Platelets', value: '410,000/µL' }], choices: [
        { text: 'Three supporting labs: treat, and get the echo now', correct: true, feedback: 'Anemia, white cells and albumin. The platelets are not needed.' },
        { text: 'Platelets are normal, so Kawasaki disease is excluded', feedback: 'They rise in week 2.' },
        { text: 'Repeat the blood tests in a week', feedback: 'That would be day 14, after the window.' }] },
      { prompt: 'Echo: left anterior descending artery Z score 2.7. Which plan?', choices: [
        { text: 'IVIG 11 g and aspirin, plus a steroid', correct: true, feedback: 'High risk twice over: age under 6 months and Z of 2.5 or more.' },
        { text: 'IVIG 11 g alone', feedback: 'The 2024 statement asks for more in high-risk children.' },
        { text: 'Aspirin alone, and repeat the echo in 6 weeks', feedback: 'It does not protect the arteries.' }] },
      { prompt: 'She is afebrile 48 hours after the infusion. When is the next echo?', choices: [
        { text: 'Within 1 week', correct: true, feedback: 'The Z is 2.5 or more, and arteries can widen quickly in small infants.' },
        { text: 'In 6 weeks', feedback: 'Fine only for normal arteries at low risk.' },
        { text: 'None if she stays afebrile', feedback: 'Aneurysms cause no fever.' }] },
      { prompt: 'Her parents ask about her vaccines.', choices: [
        { text: 'Inactivated ones on time; MMR and varicella 11 months after IVIG', correct: true, feedback: 'And flu vaccine from 6 months of age, since she is on aspirin.' },
        { text: 'Stop all vaccines for a year', feedback: 'That leaves her open to pertussis and pneumococcus.' },
        { text: 'MMR at 12 months as usual', feedback: 'IVIG antibody would neutralize it.' }] },
    ] },
  { id: `case-${KD}-2`, topic: KD, title: 'Not the appendix', setting: 'Children\'s hospital, 6 weeks after a COVID wave', src: ['xn-cdcmisc', 'xn-acrmisc', 'xn-aafpkd', 'xn-tss'], takeaway: 'Fever, gut pain, red eyes, low platelets and a weak heart weeks after COVID: MIS-C. Support the heart, cover toxic shock, then IVIG with a steroid.',
    steps: [
      { prompt: 'A 10-year-old boy with black skin has had 4 days of fever and belly pain. The surgeon finds a soft belly. You see red eyes without discharge, dry cracked lips, and faint violet patches on the trunk in side light.', data: [{ label: 'Blood pressure', value: '78/42 mmHg', flag: 'low' }, { label: 'Heart rate', value: '148/min', flag: 'high' }, { label: 'Temperature', value: '39.6 °C', flag: 'high' }], choices: [
        { text: 'Resuscitate, culture, antibiotics, echo', correct: true, feedback: 'Name later. Toxic shock and sepsis are covered until excluded.' },
        { text: 'Send him for a CT scan of the belly first', feedback: 'He is in shock and his belly is soft.' },
        { text: 'Oral fluids and home', feedback: 'His blood pressure is far too low for 10 years.' }] },
      { prompt: 'Results arrive. Which diagnosis fits best?', data: [{ label: 'Platelets', value: '98,000/µL', flag: 'low' }, { label: 'Lymphocytes', value: '520/µL', flag: 'low' }, { label: 'CRP', value: '28 mg/dL', flag: 'high' }, { label: 'Troponin', value: '6 times the limit', flag: 'high' }, { label: 'Ejection fraction', value: '42%', flag: 'low' }, { label: 'COVID antibody', value: 'positive', flag: 'high' }], choices: [
        { text: 'MIS-C', correct: true, feedback: 'Heart, blood, gut, mucosa and shock, with COVID weeks ago.' },
        { text: 'Kawasaki disease', feedback: 'Age 10, low platelets and a weak heart speak against it.' },
        { text: 'Scarlet fever', feedback: 'It does not lower the ejection fraction.' }] },
      { prompt: 'He weighs 34 kg, his ideal weight. How do you give the IVIG?', choices: [
        { text: '68 g in all, split over 2 days, with methylprednisolone', correct: true, feedback: '2 g/kg can be divided when the heart is weak. The steroid is part of first-line treatment.' },
        { text: '68 g over 2 hours, with a fluid bolus before it', feedback: 'That volume at that speed can tip him into lung edema.' },
        { text: 'No IVIG until the antibody test is repeated', feedback: 'He meets the definition; delay costs heart muscle.' }] },
      { prompt: 'Aspirin?', choices: [
        { text: 'Yes, 81 mg a day, since platelets are over 80,000/µL', correct: true, feedback: '3 to 5 mg/kg with a maximum of 81 mg, until platelets and arteries are normal at 4 weeks or later.' },
        { text: 'Yes, 80 mg/kg a day in 4 doses until he is afebrile', feedback: 'High doses have no place in MIS-C.' },
        { text: 'No, never in MIS-C', feedback: 'Withhold it at 80,000 or less, or with bleeding.' }] },
    ] },
]);

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [T1, T2, T3],
  questions: [...Q1, ...Q2, ...Q3],
  flashcards: [...F1, ...F2, ...F3],
  cases: [...C1, ...C2, ...C3],
  notConfirmed: NOT_CONFIRMED,
};
